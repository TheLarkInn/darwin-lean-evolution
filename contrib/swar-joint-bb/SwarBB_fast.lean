import SwarLane

-- # SwarBB_fast: generic soundness of the packed (SWAR) joint branch-and-bound, with fast kernel defs
--
-- The search: rows `0 .. NR-1` are decided in order (include or exclude), state
-- `T` = packed set of live columns (column `j` at bit `DIG * j`), `V` = packed column totals of the
-- rows not excluded (all lanes), `act` = one guard bit per lane still above its cap.
-- At a node: prune `T = 0`; prune `T ∩ B1 = ∅` (strong closure prune: the closure would force the
-- forbidden row `rf`); retire every lane whose bound (digit `s l + n - 1` of `T * V`) is `≤ K l`
-- (`act - (act &&& (GK - (T * V &&& LM)))`); stop when no lane is left; include row `k` unless `fb`;
-- exclude row `k` only if `T` meets it (forced inclusion).
--
-- `stp`, `pstp` and `leaf` (section 1) are the readable search functions the proofs reason about.
-- An instance file has the kernel evaluate their fast copies `stpF`, `pstpF` and `leafF` (section 9),
-- which are proved equal to them and take Nat literals only. The soundness lemmas take a configuration
-- `c : Cfg NR n` (row masks, packed row literals, caps) and one bundle `Good` of global side
-- conditions, all decidable.
--
-- Main results: `step_sound`, `pstep_sound`, `pend_sound`, `leaf_sound` (one instance per unrolled
-- level, each with one `decide +kernel` side condition `hBC` and `hPk := rfl`), `init_inv`,
-- `root_sound`: if the unrolled search returns true on every prefix `b < 2^D`, then for every lane
-- `l < L` every pool box `S` (closed, nonempty column set, `rf ∉ S`, plus whatever `fb` forbids) has
-- `val l S ≤ K l`. `upto_zero` and `upto_step` join chunk theorems over arbitrary ranges.
-- `step_soundF`, `leaf_soundF` and `pstep_soundF` (section 9) are the same theorems for the fast defs.

namespace Swar

open Finset

-- ## 1. The packed search (what the kernel runs)

def go (fb : Bool) (Bk Ck Pk : ℕ) (next : ℕ → ℕ → ℕ → Bool) (T V a : ℕ) : Bool :=
  a == 0 || ((fb || next (T &&& Ck) V a) && (T &&& Bk == 0 || next T (V - Pk) a))

def stp (B1 GK LM : ℕ) (fb : Bool) (Bk Ck Pk : ℕ) (next : ℕ → ℕ → ℕ → Bool) (T V act : ℕ) :
    Bool :=
  T == 0 || T &&& B1 == 0 || go fb Bk Ck Pk next T V (act - (act &&& (GK - (T * V &&& LM))))

def leaf (B1 GK LM : ℕ) (T V act : ℕ) : Bool :=
  T == 0 || T &&& B1 == 0 || act - (act &&& (GK - (T * V &&& LM))) == 0

def pstp (fb : Bool) (Bk Ck Pk : ℕ) (next : ℕ → ℕ → ℕ → ℕ → Bool) (b T V act : ℕ) : Bool :=
  if b % 2 = 0 then (fb || next (b / 2) (T &&& Ck) V act)
  else (T &&& Bk == 0 || next (b / 2) T (V - Pk) act)

-- ## 2. Kernel-friendly sums for side conditions

def dsum (B : ℕ) : ℕ → ℕ → ℕ
  | 0, _ => 0
  | k + 1, x => x % B + dsum B k (x / B)

def rsum (f : ℕ → ℕ) : ℕ → ℕ
  | 0 => 0
  | k + 1 => rsum f k + f k

theorem dsum_eq (B : ℕ) : ∀ k x, dsum B k x = ∑ d ∈ range k, x / B ^ d % B
  | 0, x => by simp [dsum]
  | k + 1, x => by
    rw [dsum, dsum_eq B k (x / B), sum_range_succ']
    simp only [pow_zero, Nat.div_one]
    rw [add_comm]
    congr 1
    apply sum_congr rfl
    intro d _
    rw [pow_succ', Nat.div_div_eq_div_mul]

theorem rsum_eq (f : ℕ → ℕ) : ∀ N, rsum f N = ∑ i ∈ range N, f i
  | 0 => by simp [rsum]
  | N + 1 => by rw [rsum, rsum_eq f N, sum_range_succ]

theorem pack_eq_rsum (f : ℕ → ℕ) (o w L : ℕ) :
    pack f o w L = rsum (fun l => f l * 2 ^ (o + w * l)) L := by
  rw [rsum_eq]; rfl

-- ## 3. Joining chunk theorems

theorem upto_zero (P : ℕ → Prop) : ∀ b < 0, P b := fun b hb => absurd hb (Nat.not_lt_zero b)

theorem upto_step {P : ℕ → Prop} {o : ℕ} (h : ∀ b < o, P b) {m : ℕ} (hc : ∀ b < m, P (b + o)) :
    ∀ b < o + m, P b := by
  intro b hb
  by_cases hbo : b < o
  · exact h b hbo
  · have h1 := hc (b - o) (by omega)
    rwa [Nat.sub_add_cancel (by omega)] at h1

-- ## 4. Configuration

-- `NR` rows, `n` columns. Lane `l`, row `i`, column `j` weight = digit `s l + n - 1 - j` (base
-- `2^DIG`) of the packed row literal `PAf i`. `msk i` has bit `j` set iff column `j` is forbidden for
-- row `i`.
structure Cfg (NR n : ℕ) where
  DIG : ℕ
  s : ℕ
  L : ℕ
  msk : ℕ → ℕ
  PAf : ℕ → ℕ
  K : ℕ → ℕ

namespace Cfg

variable {NR n : ℕ} (c : Cfg NR n)

def q (l i j : ℕ) : ℕ := c.PAf i / (2 ^ c.DIG) ^ (c.s * l + (n - 1 - j)) % 2 ^ c.DIG

def cls (S : Finset (Fin NR)) : Finset (Fin n) :=
  univ.filter fun j : Fin n => ∀ i ∈ S, (c.msk i.val).testBit j.val = false

def Closed (S : Finset (Fin NR)) : Prop := ∀ i : Fin NR, c.cls S ⊆ c.cls {i} → i ∈ S

instance (S : Finset (Fin NR)) : Decidable (c.Closed S) := by unfold Closed; infer_instance

-- weight of box `S` in lane `l`
def val (l : ℕ) (S : Finset (Fin NR)) : ℕ := ∑ i ∈ S, ∑ j ∈ c.cls S, c.q l i.val j.val

def tot (l : ℕ) : ℕ := ∑ i : Fin NR, ∑ j : Fin n, c.q l i.val j.val

-- guard bit of lane `l`
def gp (l : ℕ) : ℕ := c.DIG * (n - 1) + c.DIG * c.s * l + c.DIG

-- Global side conditions (all decidable; see `htot_of_fast`, `pack_eq_rsum`).
structure Good (B1 GK LM : ℕ) (rf : Fin NR) : Prop where
  hn : 2 ≤ n
  hs : n ≤ c.s
  hD : 1 ≤ c.DIG
  hPA : ∀ i < NR, c.PAf i < (2 ^ c.DIG) ^ (c.s * c.L)
  hgap : ∀ i < NR, ∀ l < c.L, ∀ d < c.s - n,
    c.PAf i / (2 ^ c.DIG) ^ (c.s * l + n + d) % 2 ^ c.DIG = 0
  htot : ∀ l < c.L, 4 * n * c.tot l < 2 ^ c.DIG
  hK : ∀ l < c.L, c.K l < 2 ^ c.DIG
  hGK : GK = pack (fun l => 2 ^ c.DIG + c.K l) (c.DIG * (n - 1)) (c.DIG * c.s) c.L
  hLM : LM = pack (fun _ => 2 ^ c.DIG - 1) (c.DIG * (n - 1)) (c.DIG * c.s) c.L
  hB1 : ∀ j : Fin n, B1.testBit (c.DIG * j.val) = (c.msk rf.val).testBit j.val

theorem tot_fast (l : ℕ) :
    c.tot l = rsum (fun i => dsum (2 ^ c.DIG) n (c.PAf i / (2 ^ c.DIG) ^ (c.s * l))) NR := by
  rw [rsum_eq]
  unfold tot
  rw [Fin.sum_univ_eq_sum_range (fun i => ∑ j : Fin n, c.q l i j.val) NR]
  apply sum_congr rfl
  intro i _
  rw [dsum_eq]
  rw [Fin.sum_univ_eq_sum_range (fun j => c.q l i j) n]
  rw [← sum_range_reflect]
  apply sum_congr rfl
  intro d hd
  have hd' := mem_range.mp hd
  unfold q
  rw [show n - 1 - (n - 1 - d) = d by omega, pow_add, Nat.div_div_eq_div_mul]

theorem htot_of_fast
    (h : ∀ l < c.L, 4 * n * rsum (fun i => dsum (2 ^ c.DIG) n (c.PAf i / (2 ^ c.DIG) ^ (c.s * l))) NR
      < 2 ^ c.DIG) : ∀ l < c.L, 4 * n * c.tot l < 2 ^ c.DIG :=
  fun l hl => by rw [c.tot_fast]; exact h l hl

-- ## 5. Invariant

def Aligned (T : ℕ) : Prop := ∀ m, T.testBit m = true → m % c.DIG = 0 ∧ m < c.DIG * n

-- rows not excluded at depth `k`
def R (k : ℕ) (S : Finset (Fin NR)) : Finset (Fin NR) :=
  univ.filter fun i : Fin NR => i ∈ S ∨ k ≤ i.val

def Inv (k : ℕ) (S : Finset (Fin NR)) (T V act : ℕ) : Prop :=
  c.Aligned T ∧ (∀ j ∈ c.cls S, T.testBit (c.DIG * j.val) = true) ∧
  V = ∑ i ∈ R k S, c.PAf i.val ∧
  (∀ l < c.L, act.testBit (c.gp l) = false → c.val l S ≤ c.K l)

def Sound (P : Finset (Fin NR) → Prop) (k : ℕ) (f : ℕ → ℕ → ℕ → Bool) : Prop :=
  ∀ S T V act, P S → c.Inv k S T V act → f T V act = true → ∀ l < c.L, c.val l S ≤ c.K l

def SoundP (P : Finset (Fin NR) → Prop) (D k : ℕ) (g : ℕ → ℕ → ℕ → ℕ → Bool) : Prop :=
  ∀ S T V act, P S → c.Inv k S T V act → (∀ b < 2 ^ (D - k), g b T V act = true) →
    ∀ l < c.L, c.val l S ≤ c.K l

-- ## 6. Bound

theorem bin_expand : ∀ (N x : ℕ), x < 2 ^ N →
    x = ∑ m ∈ range N, if x.testBit m then 2 ^ m else 0 := by
  intro N
  induction N with
  | zero => intro x hx; simp at hx; subst hx; simp
  | succ N ih =>
    intro x hx
    rw [Finset.sum_range_succ']
    have h2 : x / 2 < 2 ^ N := by
      rw [Nat.div_lt_iff_lt_mul (by norm_num)]; rw [pow_succ] at hx; exact hx
    have key : ∑ m ∈ range N, (if x.testBit (m + 1) then 2 ^ (m + 1) else 0) = 2 * (x / 2) := by
      conv_rhs => rw [ih (x / 2) h2]
      rw [Finset.mul_sum]
      apply Finset.sum_congr rfl
      intro m _
      rw [Nat.testBit_add_one]
      split_ifs <;> ring
    rw [key, Nat.testBit_zero]
    rcases Nat.mod_two_eq_zero_or_one x with h | h <;> simp [h] <;> omega

theorem aligned_expand (hD : 0 < c.DIG) (T : ℕ) (h : c.Aligned T) :
    T = ∑ j : Fin n, (if T.testBit (c.DIG * j.val) then 1 else 0) * (2 ^ c.DIG) ^ j.val := by
  have hlt : T < 2 ^ (c.DIG * n) := by
    apply Nat.lt_pow_two_of_testBit
    intro i hi
    cases hc : T.testBit i
    · rfl
    · have := (h i hc).2; omega
  have e1 : ∀ j : Fin n, (if T.testBit (c.DIG * j.val) then 1 else 0) * (2 ^ c.DIG) ^ j.val =
      (fun m => if T.testBit m then 2 ^ m else 0) (c.DIG * j.val) := by
    intro j; simp only; split_ifs
    · rw [one_mul, pow_mul]
    · rw [zero_mul]
  rw [Finset.sum_congr rfl (fun j _ => e1 j)]
  rw [Fin.sum_univ_eq_sum_range (fun x => (fun m => if T.testBit m then 2 ^ m else 0) (c.DIG * x)) n]
  rw [← Finset.sum_image (s := range n) (g := fun x => c.DIG * x)
      (f := fun m => if T.testBit m then 2 ^ m else 0)
      (by intro x _ y _ hxy; exact Nat.eq_of_mul_eq_mul_left hD hxy)]
  conv_lhs => rw [bin_expand (c.DIG * n) T hlt]
  symm
  apply Finset.sum_subset
  · intro m hm
    simp only [mem_image, mem_range] at hm ⊢
    obtain ⟨x, hx, rfl⟩ := hm
    exact Nat.mul_lt_mul_of_pos_left hx hD
  · intro m _ hnot
    cases hc : T.testBit m
    · simp
    · exfalso; apply hnot
      have h1 := h m hc
      simp only [mem_image, mem_range]
      refine ⟨m / c.DIG, ?_, Nat.mul_div_cancel' (Nat.dvd_of_mod_eq_zero h1.1)⟩
      rw [Nat.div_lt_iff_lt_mul hD, Nat.mul_comm]
      exact h1.2

theorem aligned_of (x : ℕ) (h1 : x < 2 ^ (c.DIG * n))
    (h2 : ∀ m < c.DIG * n, x.testBit m = true → m % c.DIG = 0) : c.Aligned x := by
  intro m hm
  by_cases hlt : m < c.DIG * n
  · exact ⟨h2 m hlt hm, hlt⟩
  · exfalso
    have : x.testBit m = false :=
      Nat.testBit_lt_two_pow (lt_of_lt_of_le h1 (Nat.pow_le_pow_right (by norm_num) (by omega)))
    rw [this] at hm; exact Bool.noConfusion hm

-- Lane `l`'s bound (digit `s l + n - 1` of `T * V`) is at least the weight of every box of the
-- subtree.
theorem ub_lane {B1 GK LM : ℕ} {rf : Fin NR} (hg : c.Good B1 GK LM rf) {k : ℕ}
    {S : Finset (Fin NR)} {T V act : ℕ} (h : c.Inv k S T V act) {l : ℕ} (hl : l < c.L) :
    c.val l S ≤ T * V / (2 ^ c.DIG) ^ (c.s * l + (n - 1)) % 2 ^ c.DIG := by
  obtain ⟨hal, hcov, hV, -⟩ := h
  have hD : 0 < c.DIG := hg.hD
  have hB : 0 < 2 ^ c.DIG := by positivity
  have hT := c.aligned_expand hD T hal
  let col : ℕ → Fin n → ℕ := fun l' j => ∑ i ∈ R k S, c.q l' i.val j.val
  have hV' : V = ∑ l' ∈ range c.L, ∑ j : Fin n,
      col l' j * (2 ^ c.DIG) ^ (c.s * l' + (n - 1 - j.val)) := by
    rw [hV]
    have hrow : ∀ i : Fin NR, c.PAf i.val = ∑ l' ∈ range c.L, ∑ j : Fin n,
        c.q l' i.val j.val * (2 ^ c.DIG) ^ (c.s * l' + (n - 1 - j.val)) :=
      fun i => lanes_expand hB hg.hs (c.PAf i.val) (hg.hPA i.val i.isLt) (hg.hgap i.val i.isLt)
    rw [Finset.sum_congr rfl (fun i _ => hrow i), Finset.sum_comm]
    apply Finset.sum_congr rfl
    intro l' _
    rw [Finset.sum_comm]
    apply Finset.sum_congr rfl
    intro j _
    rw [Finset.sum_mul]
  have hcb : ∀ l' < c.L, 4 * n * ∑ j : Fin n, col l' j < 2 ^ c.DIG := by
    intro l' hl'
    have h1 : ∑ j : Fin n, col l' j ≤ c.tot l' := by
      simp only [col]
      rw [Finset.sum_comm]
      exact Finset.sum_le_sum_of_subset (Finset.subset_univ _)
    exact lt_of_le_of_lt (Nat.mul_le_mul_left _ h1) (hg.htot l' hl')
  have key : T * V / (2 ^ c.DIG) ^ (c.s * l + (n - 1)) % 2 ^ c.DIG =
      ∑ j : Fin n, (if T.testBit (c.DIG * j.val) then 1 else 0) * col l j := by
    conv_lhs => rw [hT, hV']
    exact conv_lane hB hg.hn hg.hs _ (fun j => by split_ifs <;> simp) col hcb hl
  rw [key]
  have hSR : S ⊆ R k S := by intro i hi; simp [R, hi]
  calc c.val l S = ∑ j ∈ c.cls S, ∑ i ∈ S, c.q l i.val j.val := by unfold val; rw [Finset.sum_comm]
    _ ≤ ∑ j ∈ c.cls S, col l j :=
        Finset.sum_le_sum (fun j _ => Finset.sum_le_sum_of_subset hSR)
    _ = ∑ j ∈ c.cls S, (if T.testBit (c.DIG * j.val) then 1 else 0) * col l j := by
        apply Finset.sum_congr rfl; intro j hj; rw [hcov j hj]; simp
    _ ≤ ∑ j : Fin n, (if T.testBit (c.DIG * j.val) then 1 else 0) * col l j :=
        Finset.sum_le_sum_of_subset (Finset.subset_univ _)

-- ## 7. One level

theorem ts_ne_zero {k : ℕ} {S : Finset (Fin NR)} {T V act : ℕ} (h : c.Inv k S T V act)
    (hne : (c.cls S).Nonempty) : T ≠ 0 := by
  obtain ⟨j, hj⟩ := hne
  have := h.2.1 j hj
  intro h0; rw [h0, Nat.zero_testBit] at this; exact Bool.noConfusion this

-- Closure step: if `T` (which covers the columns of `S`) avoids row `i`'s forbidden columns,
-- then `cls S ⊆ cls {i}`. Used for the strong prune and for forced inclusion.
theorem cls_sub_of_and_zero {S : Finset (Fin NR)} {T X : ℕ}
    (hcov : ∀ j ∈ c.cls S, T.testBit (c.DIG * j.val) = true) (i : Fin NR)
    (hX : ∀ j : Fin n, X.testBit (c.DIG * j.val) = (c.msk i.val).testBit j.val)
    (h0 : T &&& X = 0) : c.cls S ⊆ c.cls {i} := by
  intro j hj
  have h3 := hcov j hj
  have h4 : (T &&& X).testBit (c.DIG * j.val) = false := by rw [h0]; exact Nat.zero_testBit _
  rw [Nat.testBit_and, h3, hX j, Bool.true_and] at h4
  simp only [cls, mem_filter, mem_univ, true_and, mem_singleton, forall_eq]
  exact h4

theorem act_ret {B1 GK LM : ℕ} {rf : Fin NR} (hg : c.Good B1 GK LM rf) {k : ℕ}
    {S : Finset (Fin NR)} {T V act : ℕ} (h : c.Inv k S T V act) :
    ∀ l < c.L, (act - (act &&& (GK - (T * V &&& LM)))).testBit (c.gp l) = false →
      c.val l S ≤ c.K l := by
  intro l hl hb
  have hD := hg.hD
  have hDw : c.DIG < c.DIG * c.s := by
    calc c.DIG = c.DIG * 1 := (mul_one _).symm
      _ < c.DIG * c.s := Nat.mul_lt_mul_of_pos_left (by have := hg.hn; have := hg.hs; omega) hD
  have e := retire_lane (o := c.DIG * (n - 1)) (w := c.DIG * c.s) hDw hg.hK hg.hGK hg.hLM
    (T * V) act hl
  have hgp : c.gp l = c.DIG * (n - 1) + c.DIG * c.s * l + c.DIG := rfl
  rw [← hgp] at e
  rw [e] at hb
  have hdig : (2 : ℕ) ^ (c.DIG * (n - 1) + c.DIG * c.s * l) =
      (2 ^ c.DIG) ^ (c.s * l + (n - 1)) := by
    rw [← pow_mul]; congr 1; ring
  cases ha : act.testBit (c.gp l)
  · exact h.2.2.2 l hl ha
  · have hb' : T * V / 2 ^ (c.DIG * (n - 1) + c.DIG * c.s * l) % 2 ^ c.DIG ≤ c.K l := by
      simpa [ha] using hb
    rw [hdig] at hb'
    exact le_trans (c.ub_lane hg h hl) hb'

theorem inv_incl {k : ℕ} (hk : k < NR) {S : Finset (Fin NR)} {T V act a Ck : ℕ}
    (hCk : ∀ j : Fin n, Ck.testBit (c.DIG * j.val) = !(c.msk k).testBit j.val)
    (h : c.Inv k S T V act) (hkS : (⟨k, hk⟩ : Fin NR) ∈ S)
    (ha : ∀ l < c.L, a.testBit (c.gp l) = false → c.val l S ≤ c.K l) :
    c.Inv (k + 1) S (T &&& Ck) V a := by
  obtain ⟨hal, hcov, hV, -⟩ := h
  refine ⟨?_, ?_, ?_, ha⟩
  · intro m hm
    rw [Nat.testBit_and, Bool.and_eq_true] at hm
    exact hal m hm.1
  · intro j hj
    have hb : (c.msk k).testBit j.val = false := by
      have := (Finset.mem_filter.mp hj).2 ⟨k, hk⟩ hkS
      simpa using this
    rw [Nat.testBit_and, hcov j hj, hCk j, hb]
    rfl
  · rw [hV]
    congr 1
    ext i
    simp only [R, mem_filter, mem_univ, true_and]
    constructor
    · rintro (h | h)
      · exact Or.inl h
      · by_cases hik : i.val = k
        · left
          have : i = ⟨k, hk⟩ := Fin.ext hik
          rw [this]; exact hkS
        · right; omega
    · rintro (h | h)
      · exact Or.inl h
      · right; omega

theorem inv_excl {k : ℕ} (hk : k < NR) {S : Finset (Fin NR)} {T V act a : ℕ}
    (h : c.Inv k S T V act) (hkS : (⟨k, hk⟩ : Fin NR) ∉ S)
    (ha : ∀ l < c.L, a.testBit (c.gp l) = false → c.val l S ≤ c.K l) :
    c.Inv (k + 1) S T (V - c.PAf k) a := by
  obtain ⟨hal, hcov, hV, -⟩ := h
  refine ⟨hal, hcov, ?_, ha⟩
  have hR : R k S = insert ⟨k, hk⟩ (R (k + 1) S) := by
    ext i
    simp only [R, mem_filter, mem_univ, true_and, mem_insert]
    constructor
    · rintro (h | h)
      · right; exact Or.inl h
      · by_cases hik : i.val = k
        · left; exact Fin.ext hik
        · right; right; omega
    · rintro (h | h | h)
      · right; subst h; exact le_refl k
      · left; exact h
      · right; omega
  have hnot : (⟨k, hk⟩ : Fin NR) ∉ R (k + 1) S := by
    simp only [R, mem_filter, mem_univ, true_and, not_or]
    exact ⟨hkS, by simp⟩
  rw [hV, hR, Finset.sum_insert hnot]
  exact Nat.add_sub_cancel_left _ _

theorem step_sound {B1 GK LM : ℕ} {rf : Fin NR} (hg : c.Good B1 GK LM rf)
    {P : Finset (Fin NR) → Prop} (hP : ∀ S, P S → c.Closed S ∧ (c.cls S).Nonempty ∧ rf ∉ S)
    (k : ℕ) (hk : k < NR) (fb : Bool) (Bk Ck Pk : ℕ) (next : ℕ → ℕ → ℕ → Bool)
    (hBC : ∀ j : Fin n, Bk.testBit (c.DIG * j.val) = (c.msk k).testBit j.val ∧
      Ck.testBit (c.DIG * j.val) = !(c.msk k).testBit j.val)
    (hPk : c.PAf k = Pk)
    (hfb : fb = true → ∀ S, P S → (⟨k, hk⟩ : Fin NR) ∉ S)
    (hnext : c.Sound P (k + 1) next) :
    c.Sound P k (stp B1 GK LM fb Bk Ck Pk next) := by
  intro S T V act hS hI hf
  obtain ⟨hcl, hne, hrf⟩ := hP S hS
  unfold stp go at hf
  simp only [Bool.or_eq_true, Bool.and_eq_true, beq_iff_eq] at hf
  have hret := c.act_ret hg hI
  rcases hf with (hf | hf) | hf | ⟨h1, h2⟩
  · exact absurd hf (c.ts_ne_zero hI hne)
  · exact absurd (hcl rf (c.cls_sub_of_and_zero hI.2.1 rf hg.hB1 hf)) hrf
  · intro l hl
    apply hret l hl
    rw [hf]; exact Nat.zero_testBit _
  · by_cases hkS : (⟨k, hk⟩ : Fin NR) ∈ S
    · rcases h1 with h1 | h1
      · exact absurd hkS (hfb h1 S hS)
      · exact hnext S _ _ _ hS (c.inv_incl hk (fun j => (hBC j).2) hI hkS hret) h1
    · rcases h2 with h2 | h2
      · exact absurd (hcl ⟨k, hk⟩
          (c.cls_sub_of_and_zero hI.2.1 ⟨k, hk⟩ (fun j => (hBC j).1) h2)) hkS
      · rw [← hPk] at h2
        exact hnext S _ _ _ hS (c.inv_excl hk hI hkS hret) h2

theorem leaf_sound {B1 GK LM : ℕ} {rf : Fin NR} (hg : c.Good B1 GK LM rf)
    {P : Finset (Fin NR) → Prop} (hP : ∀ S, P S → c.Closed S ∧ (c.cls S).Nonempty ∧ rf ∉ S)
    (k : ℕ) : c.Sound P k (leaf B1 GK LM) := by
  intro S T V act hS hI hf
  obtain ⟨hcl, hne, hrf⟩ := hP S hS
  unfold leaf at hf
  simp only [Bool.or_eq_true, beq_iff_eq] at hf
  rcases hf with (hf | hf) | hf
  · exact absurd hf (c.ts_ne_zero hI hne)
  · exact absurd (hcl rf (c.cls_sub_of_and_zero hI.2.1 rf hg.hB1 hf)) hrf
  · intro l hl
    apply c.act_ret hg hI l hl
    rw [hf]; exact Nat.zero_testBit _

theorem pstep_sound {P : Finset (Fin NR) → Prop} (hcl : ∀ S, P S → c.Closed S)
    (D k : ℕ) (hk : k < NR) (hkD : k < D) (fb : Bool) (Bk Ck Pk : ℕ)
    (next : ℕ → ℕ → ℕ → ℕ → Bool)
    (hBC : ∀ j : Fin n, Bk.testBit (c.DIG * j.val) = (c.msk k).testBit j.val ∧
      Ck.testBit (c.DIG * j.val) = !(c.msk k).testBit j.val)
    (hPk : c.PAf k = Pk)
    (hfb : fb = true → ∀ S, P S → (⟨k, hk⟩ : Fin NR) ∉ S)
    (hnext : c.SoundP P D (k + 1) next) :
    c.SoundP P D k (pstp fb Bk Ck Pk next) := by
  intro S T V act hS hI hall
  have hpow : 2 ^ (D - k) = 2 * 2 ^ (D - (k + 1)) := by
    rw [show D - k = (D - (k + 1)) + 1 by omega, pow_succ]; ring
  by_cases hkS : (⟨k, hk⟩ : Fin NR) ∈ S
  · apply hnext S _ _ _ hS (c.inv_incl hk (fun j => (hBC j).2) hI hkS hI.2.2.2)
    intro b hb
    have h1 := hall (2 * b) (by rw [hpow]; omega)
    unfold pstp at h1
    have hev : 2 * b % 2 = 0 := by omega
    simp only [hev, ↓reduceIte, Bool.or_eq_true] at h1
    rw [show 2 * b / 2 = b by omega] at h1
    rcases h1 with h1 | h1
    · exact absurd hkS (hfb h1 S hS)
    · exact h1
  · apply hnext S _ _ _ hS (c.inv_excl hk hI hkS hI.2.2.2)
    intro b hb
    have h1 := hall (2 * b + 1) (by rw [hpow]; omega)
    unfold pstp at h1
    have hodd : ¬ ((2 * b + 1) % 2 = 0) := by omega
    simp only [hodd, ↓reduceIte, Bool.or_eq_true, beq_iff_eq] at h1
    rw [show (2 * b + 1) / 2 = b by omega, ← hPk] at h1
    rcases h1 with h1 | h1
    · exact absurd (hcl S hS ⟨k, hk⟩
        (c.cls_sub_of_and_zero hI.2.1 ⟨k, hk⟩ (fun j => (hBC j).1) h1)) hkS
    · exact h1

theorem pend_sound {P : Finset (Fin NR) → Prop} (D : ℕ) (f : ℕ → ℕ → ℕ → Bool)
    (hf : c.Sound P D f) : c.SoundP P D D (fun _ T V act => f T V act) := by
  intro S T V act hS hI hall
  exact hf S T V act hS hI (hall 0 (by simp))

-- ## 8. Root

theorem init_inv {T0 V0 A0 : ℕ} (S : Finset (Fin NR)) (hT0a : c.Aligned T0)
    (hT0 : ∀ j ∈ c.cls S, T0.testBit (c.DIG * j.val) = true)
    (hV0 : V0 = ∑ i : Fin NR, c.PAf i.val) (hA0 : ∀ l < c.L, A0.testBit (c.gp l) = true) :
    c.Inv 0 S T0 V0 A0 := by
  refine ⟨hT0a, hT0, ?_, ?_⟩
  · have : R 0 S = univ := by ext i; simp [R]
    rw [this]; exact hV0
  · intro l hl h
    rw [hA0 l hl] at h
    exact Bool.noConfusion h

theorem root_sound {P : Finset (Fin NR) → Prop} {D : ℕ} {g0 : ℕ → ℕ → ℕ → ℕ → Bool}
    {T0 V0 A0 : ℕ} (hp : c.SoundP P D 0 g0) (hinit : ∀ S, P S → c.Inv 0 S T0 V0 A0)
    (hall : ∀ b < 2 ^ D, g0 b T0 V0 A0 = true) :
    ∀ S, P S → ∀ l < c.L, c.val l S ≤ c.K l :=
  fun S hS => hp S T0 V0 A0 hS (hinit S hS) (fun b hb => hall b (by simpa using hb))

end Cfg

-- ## 9. Fast kernel versions
-- The same search with the kernel's GMP-backed Nat primitives (`Nat.beq/land/sub/mul/div/mod`) and `Bool.rec`
-- in place of `==`, `&&&`, `-`, `*`, `||`, `&&`, `if`: the kernel then skips the typeclass-instance unfolding
-- (measured speedups are in the README). Arguments stay lazy: forcing them with `Nat.casesOn` was 3x slower
-- in a related search.
-- Each fast def is proved equal to the readable one (`*F_eq`); the soundness theorems are restated for them
-- (`*_soundF`), so an instance file only swaps `leaf/stp/pstp` for `leafF/stpF/pstpF` and the lemma names.

noncomputable def bcF {α : Sort _} (b : Bool) (t f : α) : α := Bool.rec f t b
noncomputable def bandF (x y : Bool) : Bool := Bool.rec false y x
noncomputable def borF (x y : Bool) : Bool := Bool.rec y true x

noncomputable def goF (fb : Bool) (Bk Ck Pk : ℕ) (next : ℕ → ℕ → ℕ → Bool) (T V a : ℕ) : Bool :=
  borF (Nat.beq a 0)
    (bandF (borF fb (next (Nat.land T Ck) V a)) (borF (Nat.beq (Nat.land T Bk) 0) (next T (Nat.sub V Pk) a)))

noncomputable def retF (GK LM T V act : ℕ) : ℕ :=
  Nat.sub act (Nat.land act (Nat.sub GK (Nat.land (Nat.mul T V) LM)))

noncomputable def stpF (B1 GK LM : ℕ) (fb : Bool) (Bk Ck Pk : ℕ) (next : ℕ → ℕ → ℕ → Bool) (T V act : ℕ) :
    Bool :=
  borF (borF (Nat.beq T 0) (Nat.beq (Nat.land T B1) 0)) (goF fb Bk Ck Pk next T V (retF GK LM T V act))

noncomputable def leafF (B1 GK LM : ℕ) (T V act : ℕ) : Bool :=
  borF (borF (Nat.beq T 0) (Nat.beq (Nat.land T B1) 0)) (Nat.beq (retF GK LM T V act) 0)

noncomputable def pstpF (fb : Bool) (Bk Ck Pk : ℕ) (next : ℕ → ℕ → ℕ → ℕ → Bool) (b T V act : ℕ) : Bool :=
  bcF (Nat.beq (Nat.mod b 2) 0) (borF fb (next (Nat.div b 2) (Nat.land T Ck) V act))
    (borF (Nat.beq (Nat.land T Bk) 0) (next (Nat.div b 2) T (Nat.sub V Pk) act))

theorem bcF_eq {α : Sort _} (b : Bool) (t f : α) : bcF b t f = cond b t f := by cases b <;> rfl
theorem bandF_eq (x y : Bool) : bandF x y = (x && y) := by cases x <;> rfl
theorem borF_eq (x y : Bool) : borF x y = (x || y) := by cases x <;> rfl
theorem nbeqF_eq (a b : ℕ) : Nat.beq a b = (a == b) := by
  by_cases h : a = b
  · subst h; rw [Nat.beq_refl, beq_self_eq_true]
  · rw [beq_false_of_ne h]
    cases e : Nat.beq a b
    · rfl
    · exact absurd (Nat.eq_of_beq_eq_true e) h

theorem goF_eq (fb : Bool) (Bk Ck Pk : ℕ) (next : ℕ → ℕ → ℕ → Bool) (T V a : ℕ) :
    goF fb Bk Ck Pk next T V a = go fb Bk Ck Pk next T V a := by
  unfold goF go; simp only [borF_eq, bandF_eq, nbeqF_eq]; rfl

theorem stpF_eq (B1 GK LM : ℕ) (fb : Bool) (Bk Ck Pk : ℕ) (next : ℕ → ℕ → ℕ → Bool) (T V act : ℕ) :
    stpF B1 GK LM fb Bk Ck Pk next T V act = stp B1 GK LM fb Bk Ck Pk next T V act := by
  unfold stpF stp retF; simp only [borF_eq, nbeqF_eq, goF_eq]; rfl

theorem leafF_eq (B1 GK LM : ℕ) (T V act : ℕ) : leafF B1 GK LM T V act = leaf B1 GK LM T V act := by
  unfold leafF leaf retF; simp only [borF_eq, nbeqF_eq]; rfl

theorem pstpF_eq (fb : Bool) (Bk Ck Pk : ℕ) (next : ℕ → ℕ → ℕ → ℕ → Bool) (b T V act : ℕ) :
    pstpF fb Bk Ck Pk next b T V act = pstp fb Bk Ck Pk next b T V act := by
  unfold pstpF pstp; simp only [bcF_eq, borF_eq, nbeqF_eq]
  by_cases h : b % 2 = 0
  · have h' : (Nat.mod b 2 == 0) = true := beq_iff_eq.mpr h
    rw [h']; simp only [h, ↓reduceIte, Bool.cond_true]; rfl
  · have h' : (Nat.mod b 2 == 0) = false := beq_false_of_ne h
    rw [h']; simp only [h, ↓reduceIte, Bool.cond_false]; rfl

theorem stpF_fun (B1 GK LM : ℕ) (fb : Bool) (Bk Ck Pk : ℕ) (next : ℕ → ℕ → ℕ → Bool) :
    stpF B1 GK LM fb Bk Ck Pk next = stp B1 GK LM fb Bk Ck Pk next := by
  funext T V act; exact stpF_eq _ _ _ _ _ _ _ _ _ _ _
theorem leafF_fun (B1 GK LM : ℕ) : leafF B1 GK LM = leaf B1 GK LM := by
  funext T V act; exact leafF_eq _ _ _ _ _ _
theorem pstpF_fun (fb : Bool) (Bk Ck Pk : ℕ) (next : ℕ → ℕ → ℕ → ℕ → Bool) :
    pstpF fb Bk Ck Pk next = pstp fb Bk Ck Pk next := by
  funext b T V act; exact pstpF_eq _ _ _ _ _ _ _ _ _

namespace Cfg

variable {NR n : ℕ} (c : Cfg NR n)

theorem step_soundF {B1 GK LM : ℕ} {rf : Fin NR} (hg : c.Good B1 GK LM rf)
    {P : Finset (Fin NR) → Prop} (hP : ∀ S, P S → c.Closed S ∧ (c.cls S).Nonempty ∧ rf ∉ S)
    (k : ℕ) (hk : k < NR) (fb : Bool) (Bk Ck Pk : ℕ) (next : ℕ → ℕ → ℕ → Bool)
    (hBC : ∀ j : Fin n, Bk.testBit (c.DIG * j.val) = (c.msk k).testBit j.val ∧
      Ck.testBit (c.DIG * j.val) = !(c.msk k).testBit j.val)
    (hPk : c.PAf k = Pk)
    (hfb : fb = true → ∀ S, P S → (⟨k, hk⟩ : Fin NR) ∉ S)
    (hnext : c.Sound P (k + 1) next) :
    c.Sound P k (stpF B1 GK LM fb Bk Ck Pk next) := by
  rw [stpF_fun]; exact c.step_sound hg hP k hk fb Bk Ck Pk next hBC hPk hfb hnext

theorem leaf_soundF {B1 GK LM : ℕ} {rf : Fin NR} (hg : c.Good B1 GK LM rf)
    {P : Finset (Fin NR) → Prop} (hP : ∀ S, P S → c.Closed S ∧ (c.cls S).Nonempty ∧ rf ∉ S)
    (k : ℕ) : c.Sound P k (leafF B1 GK LM) := by
  rw [leafF_fun]; exact c.leaf_sound hg hP k

theorem pstep_soundF {P : Finset (Fin NR) → Prop} (hcl : ∀ S, P S → c.Closed S)
    (D k : ℕ) (hk : k < NR) (hkD : k < D) (fb : Bool) (Bk Ck Pk : ℕ)
    (next : ℕ → ℕ → ℕ → ℕ → Bool)
    (hBC : ∀ j : Fin n, Bk.testBit (c.DIG * j.val) = (c.msk k).testBit j.val ∧
      Ck.testBit (c.DIG * j.val) = !(c.msk k).testBit j.val)
    (hPk : c.PAf k = Pk)
    (hfb : fb = true → ∀ S, P S → (⟨k, hk⟩ : Fin NR) ∉ S)
    (hnext : c.SoundP P D (k + 1) next) :
    c.SoundP P D k (pstpF fb Bk Ck Pk next) := by
  rw [pstpF_fun]; exact c.pstep_sound hcl D k hk hkD fb Bk Ck Pk next hBC hPk hfb hnext

end Cfg

end Swar
