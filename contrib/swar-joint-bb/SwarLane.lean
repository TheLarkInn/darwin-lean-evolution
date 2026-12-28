import Mathlib

-- # SwarLane: packed lanes of base-`2^DIG` digits
--
-- General `Nat` lemmas behind the packed (SWAR) joint branch-and-bound. Nothing here is decided by
-- evaluation; everything is parametric in the lane count `L`, the digit width `DIG`, the lane stride
-- (`w` bits for fields, `s` digits for the multiply), the number of columns `n` and the guard digit.
--
-- 1. `testBit_sub_and`: `act - (act &&& y)` clears exactly the bits of `y` (the retire step).
-- 2. `pack f o w L = ∑ l < L, f l * 2 ^ (o + w * l)`: fields at stride `w`. Field extraction
-- (`testBit_pack_at`), bounds (`pack_lt`), field-wise subtraction without borrow (`pack_sub`).
-- 3. `and_mask`: `x &&& LM` keeps the low `DIG` bits of every field (lane extraction).
-- 4. `guard_lane` and `retire_lane`: lane `l`'s guard bit of `GK - (x &&& LM)` is set iff lane `l`'s digit
-- of `x` is `≤ K l`, with no borrow between lanes.
-- 5. `digits_expand`, `lanes_expand`: base-`B` digit expansion and its regrouping into lanes (the packed
-- row literals).
-- 6. `conv_lane`: lane-wise multiply. For `T = ∑ t_j B^j` (`t_j ≤ 1`) and
-- `V = ∑_l ∑_j c_{l,j} B^(s l + n - 1 - j)` with stride `s ≥ n` (so lanes may overlap in the product:
-- stride `s = n` is allowed) and `4 n ∑_j c_{l,j} < B` for every lane, digit `s l + n - 1` of `T * V`
-- is exactly `∑_j t_j c_{l,j}`.

namespace Swar

open Finset

-- ## 1. Clearing bits

theorem add_eq_or_of_and_eq_zero : ∀ (x y : ℕ), x &&& y = 0 → x + y = x ||| y := by
  intro x
  induction x using Nat.strong_induction_on with
  | _ x ih =>
    intro y h
    rcases Nat.eq_zero_or_pos x with hx | hx
    · subst hx; simp
    · have h2 : x / 2 &&& y / 2 = 0 := by rw [← Nat.and_div_two, h, Nat.zero_div]
      have ih' := ih (x / 2) (Nat.div_lt_self hx (by norm_num)) (y / 2) h2
      have hm : ¬ (x % 2 = 1 ∧ y % 2 = 1) := by
        intro hc
        have h3 : (x &&& y) % 2 = 1 := Nat.and_mod_two_eq_one.mpr hc
        rw [h] at h3
        simp at h3
      have e1 : x ||| y = (x ||| y) % 2 + 2 * ((x ||| y) / 2) := (Nat.mod_add_div _ _).symm
      rw [Nat.or_mod_two, Nat.or_div_two, ← ih'] at e1
      rw [e1]
      rcases Nat.mod_two_eq_zero_or_one x with hx2 | hx2 <;>
        rcases Nat.mod_two_eq_zero_or_one y with hy2 | hy2 <;>
        simp [hx2, hy2] at hm ⊢ <;> omega

-- The retire step: `act - (act &&& y)` is `act` with the bits of `y` cleared.
theorem testBit_sub_and (a y m : ℕ) :
    (a - (a &&& y)).testBit m = (a.testBit m && !y.testBit m) := by
  have hdisj : (a ^^^ (a &&& y)) &&& (a &&& y) = 0 := by
    apply Nat.eq_of_testBit_eq
    intro i
    simp only [Nat.testBit_and, Nat.testBit_xor, Nat.zero_testBit]
    cases a.testBit i <;> cases y.testBit i <;> rfl
  have hsum : (a ^^^ (a &&& y)) + (a &&& y) = a := by
    rw [add_eq_or_of_and_eq_zero _ _ hdisj]
    apply Nat.eq_of_testBit_eq
    intro i
    simp only [Nat.testBit_or, Nat.testBit_and, Nat.testBit_xor]
    cases a.testBit i <;> cases y.testBit i <;> rfl
  have e : a - (a &&& y) = a ^^^ (a &&& y) := by omega
  rw [e, Nat.testBit_xor, Nat.testBit_and]
  cases a.testBit m <;> cases y.testBit m <;> rfl

-- ## 2. Packed fields

-- `L` fields `f 0, ..., f (L - 1)` at bit offsets `o + w * l`.
def pack (f : ℕ → ℕ) (o w L : ℕ) : ℕ := ∑ l ∈ range L, f l * 2 ^ (o + w * l)

theorem pack_succ (f : ℕ → ℕ) (o w L : ℕ) :
    pack f o w (L + 1) = 2 ^ (o + w * L) * f L + pack f o w L := by
  unfold pack
  rw [sum_range_succ]
  ring

theorem pack_lt {f : ℕ → ℕ} {o w L : ℕ} (hf : ∀ l < L, f l < 2 ^ w) :
    pack f o w L < 2 ^ (o + w * L) := by
  induction L with
  | zero => simp [pack]
  | succ L ih =>
    rw [pack_succ]
    have h1 := ih (fun l hl => hf l (by omega))
    have h2 : f L + 1 ≤ 2 ^ w := hf L (by omega)
    calc 2 ^ (o + w * L) * f L + pack f o w L < 2 ^ (o + w * L) * f L + 2 ^ (o + w * L) := by
          omega
      _ = 2 ^ (o + w * L) * (f L + 1) := by ring
      _ ≤ 2 ^ (o + w * L) * 2 ^ w := Nat.mul_le_mul_left _ h2
      _ = 2 ^ (o + w * (L + 1)) := by rw [← pow_add]; congr 1; ring

theorem pack_eq_mul (f : ℕ → ℕ) (o w L : ℕ) : pack f o w L = 2 ^ o * pack f 0 w L := by
  unfold pack
  rw [mul_sum]
  apply sum_congr rfl
  intro l _
  rw [zero_add, pow_add]
  ring

theorem testBit_pack_lt_o {f : ℕ → ℕ} {o w L m : ℕ} (hm : m < o) :
    (pack f o w L).testBit m = false := by
  rw [pack_eq_mul, Nat.testBit_two_pow_mul]
  simp [show ¬ (m ≥ o) by omega]

theorem testBit_pack_ge {f : ℕ → ℕ} {o w L m : ℕ} (hf : ∀ l < L, f l < 2 ^ w)
    (hm : o + w * L ≤ m) : (pack f o w L).testBit m = false :=
  Nat.testBit_lt_two_pow (lt_of_lt_of_le (pack_lt hf) (Nat.pow_le_pow_right (by norm_num) hm))

-- Field extraction.
theorem testBit_pack_at {f : ℕ → ℕ} {o w L : ℕ} (hf : ∀ l < L, f l < 2 ^ w) {l b : ℕ}
    (hl : l < L) (hb : b < w) : (pack f o w L).testBit (o + w * l + b) = (f l).testBit b := by
  induction L with
  | zero => omega
  | succ L ih =>
    rw [pack_succ, Nat.testBit_two_pow_mul_add _ (pack_lt (fun l hl => hf l (by omega)))]
    by_cases hlL : l < L
    · have h3 := Nat.mul_le_mul_left w (show l + 1 ≤ L by omega)
      rw [Nat.mul_add, Nat.mul_one] at h3
      have h4 : o + w * l + b < o + w * L := by omega
      simp only [h4, ↓reduceIte]
      exact ih (fun l hl => hf l (by omega)) hlL
    · have hlL' : l = L := by omega
      subst hlL'
      have h4 : ¬ (o + w * l + b < o + w * l) := by omega
      simp only [h4, ↓reduceIte]
      congr 1
      omega

-- Field-wise subtraction without borrow.
theorem pack_sub {f g : ℕ → ℕ} {o w L : ℕ} (h : ∀ l < L, g l ≤ f l) :
    pack f o w L - pack g o w L = pack (fun l => f l - g l) o w L := by
  unfold pack
  rw [← Finset.sum_tsub_distrib (range L)
    (fun l hl => Nat.mul_le_mul_right _ (h l (Finset.mem_range.mp hl)))]
  exact Finset.sum_congr rfl (fun l _ => (Nat.sub_mul _ _ _).symm)

-- Field extraction by shift and mod.
theorem pack_digit {f : ℕ → ℕ} {o w L : ℕ} (hf : ∀ l < L, f l < 2 ^ w) {l : ℕ} (hl : l < L) :
    pack f o w L / 2 ^ (o + w * l) % 2 ^ w = f l := by
  apply Nat.eq_of_testBit_eq
  intro b
  rw [Nat.testBit_mod_two_pow, Nat.testBit_div_two_pow]
  by_cases hb : b < w
  · simp only [hb, decide_true, Bool.true_and]
    rw [show b + (o + w * l) = o + w * l + b by omega]
    exact testBit_pack_at hf hl hb
  · simp only [hb, decide_false, Bool.false_and]
    exact (Nat.testBit_lt_two_pow
      (lt_of_lt_of_le (hf l hl) (Nat.pow_le_pow_right (by norm_num) (by omega)))).symm

-- Field-wise addition.
theorem pack_add (f g : ℕ → ℕ) (o w L : ℕ) :
    pack f o w L + pack g o w L = pack (fun l => f l + g l) o w L := by
  unfold pack
  rw [← Finset.sum_add_distrib]
  exact Finset.sum_congr rfl (fun l _ => (Nat.add_mul _ _ _).symm)

-- Lane-wise addition without overflow: if every lane sum fits in `w` bits, lane `l` of the
-- packed sum is the plain sum of the two lane values.
theorem pack_add_lane {f g : ℕ → ℕ} {o w L : ℕ} (hfg : ∀ l < L, f l + g l < 2 ^ w) {l : ℕ}
    (hl : l < L) : (pack f o w L + pack g o w L) / 2 ^ (o + w * l) % 2 ^ w = f l + g l := by
  rw [pack_add]
  exact pack_digit hfg hl

-- ## 3. Lane extraction by mask

theorem and_mask {DIG o w L : ℕ} (hD : DIG ≤ w) (hw : 0 < w) (x : ℕ) :
    x &&& pack (fun _ => 2 ^ DIG - 1) o w L =
      pack (fun l => x / 2 ^ (o + w * l) % 2 ^ DIG) o w L := by
  have hDw : 2 ^ DIG ≤ 2 ^ w := Nat.pow_le_pow_right (by norm_num) hD
  have hf1 : ∀ l < L, (fun _ => 2 ^ DIG - 1) l < 2 ^ w := fun l _ => by
    have := Nat.one_le_two_pow (n := DIG)
    simp only
    omega
  have hf2 : ∀ l < L, (fun l => x / 2 ^ (o + w * l) % 2 ^ DIG) l < 2 ^ w := fun l _ =>
    lt_of_lt_of_le (Nat.mod_lt _ (by positivity)) hDw
  apply Nat.eq_of_testBit_eq
  intro m
  rw [Nat.testBit_and]
  by_cases hmo : m < o
  · rw [testBit_pack_lt_o hmo, testBit_pack_lt_o hmo, Bool.and_false]
  by_cases hmL : o + w * L ≤ m
  · rw [testBit_pack_ge hf1 hmL, testBit_pack_ge hf2 hmL, Bool.and_false]
  obtain ⟨l, b, hb, hm⟩ : ∃ l b, b < w ∧ m = o + w * l + b :=
    ⟨(m - o) / w, (m - o) % w, Nat.mod_lt _ hw, by have := Nat.div_add_mod (m - o) w; omega⟩
  have hl : l < L := by
    by_contra hc
    have := Nat.mul_le_mul_left w (Nat.le_of_not_lt hc)
    omega
  subst hm
  rw [testBit_pack_at hf1 hl hb, testBit_pack_at hf2 hl hb]
  simp only [Nat.testBit_two_pow_sub_one, Nat.testBit_mod_two_pow, Nat.testBit_div_two_pow]
  rw [show b + (o + w * l) = o + w * l + b by omega, Bool.and_comm]

-- ## 4. Guard bits

theorem guard_bit {DIG K d : ℕ} (hK : K < 2 ^ DIG) (hd : d < 2 ^ DIG) :
    (2 ^ DIG + K - d).testBit DIG = decide (d ≤ K) := by
  by_cases h : d ≤ K
  · rw [show 2 ^ DIG + K - d = 2 ^ DIG + (K - d) by omega, Nat.testBit_two_pow_add_eq,
      Nat.testBit_lt_two_pow (by omega : K - d < 2 ^ DIG)]
    simp [h]
  · rw [Nat.testBit_lt_two_pow (by omega : 2 ^ DIG + K - d < 2 ^ DIG)]
    simp [h]

-- All lanes at once: lane `l`'s guard bit (bit `DIG` of field `l`) of `GK - (x &&& LM)` is set iff
-- lane `l`'s digit of `x` is `≤ K l`. Each field `2^DIG + K l - x_l` lies in `[1, 2^(DIG+1))`, so no
-- borrow crosses lanes.
theorem guard_lane {DIG o w L : ℕ} (hD : DIG < w) {K : ℕ → ℕ} (hK : ∀ l < L, K l < 2 ^ DIG)
    (x : ℕ) {l : ℕ} (hl : l < L) :
    (pack (fun l => 2 ^ DIG + K l) o w L - (x &&& pack (fun _ => 2 ^ DIG - 1) o w L)).testBit
        (o + w * l + DIG) = decide (x / 2 ^ (o + w * l) % 2 ^ DIG ≤ K l) := by
  have hw : 0 < w := by omega
  have hd : ∀ l, x / 2 ^ (o + w * l) % 2 ^ DIG < 2 ^ DIG := fun l => Nat.mod_lt _ (by positivity)
  rw [and_mask (le_of_lt hD) hw,
    pack_sub (fun l _ => le_trans (le_of_lt (hd l)) (Nat.le_add_right _ _))]
  have hf : ∀ l < L, (fun l => 2 ^ DIG + K l - x / 2 ^ (o + w * l) % 2 ^ DIG) l < 2 ^ w := by
    intro l hl
    have h1 : 2 ^ (DIG + 1) ≤ 2 ^ w := Nat.pow_le_pow_right (by norm_num) hD
    have h2 := hK l hl
    rw [pow_succ] at h1
    simp only
    omega
  rw [testBit_pack_at hf hl hD]
  exact guard_bit (hK l hl) (hd l)

-- The packed retire step for lane `l`.
theorem retire_lane {DIG o w L : ℕ} (hD : DIG < w) {K : ℕ → ℕ} (hK : ∀ l < L, K l < 2 ^ DIG)
    {GK LM : ℕ} (hGK : GK = pack (fun l => 2 ^ DIG + K l) o w L)
    (hLM : LM = pack (fun _ => 2 ^ DIG - 1) o w L) (x act : ℕ) {l : ℕ} (hl : l < L) :
    (act - (act &&& (GK - (x &&& LM)))).testBit (o + w * l + DIG) =
      (act.testBit (o + w * l + DIG) && !decide (x / 2 ^ (o + w * l) % 2 ^ DIG ≤ K l)) := by
  rw [testBit_sub_and, hGK, hLM, guard_lane hD hK x hl]

-- ## 5. Base-`B` digits and lanes

theorem digits_expand {B : ℕ} (hB : 0 < B) : ∀ (N x : ℕ), x < B ^ N →
    x = ∑ p ∈ range N, x / B ^ p % B * B ^ p := by
  intro N
  induction N with
  | zero => intro x hx; simp at hx; simp [hx]
  | succ N ih =>
    intro x hx
    rw [sum_range_succ']
    have hx' : x / B < B ^ N := by
      rw [Nat.div_lt_iff_lt_mul hB]
      rw [pow_succ] at hx
      exact hx
    have key : ∑ p ∈ range N, x / B ^ (p + 1) % B * B ^ (p + 1) = B * (x / B) := by
      conv_rhs => rw [ih (x / B) hx']
      rw [mul_sum]
      apply sum_congr rfl
      intro p _
      rw [pow_succ', ← Nat.div_div_eq_div_mul]
      ring
    rw [key]
    simp only [pow_zero, Nat.div_one, mul_one]
    exact (Nat.div_add_mod x B).symm

theorem sum_range_mul_eq {M : Type*} [AddCommMonoid M] (f : ℕ → M) (s : ℕ) :
    ∀ L, ∑ p ∈ range (s * L), f p = ∑ l ∈ range L, ∑ d ∈ range s, f (s * l + d) := by
  intro L
  induction L with
  | zero => simp
  | succ L ih => rw [Nat.mul_succ, sum_range_add, ih, sum_range_succ]

-- A packed row literal regrouped into lanes of `s` digits, column `j` at digit `n - 1 - j` of its
-- lane, the `s - n` top digits of each lane zero.
theorem lanes_expand {B s n L : ℕ} (hB : 0 < B) (hns : n ≤ s) (x : ℕ) (hx : x < B ^ (s * L))
    (hgap : ∀ l < L, ∀ d < s - n, x / B ^ (s * l + n + d) % B = 0) :
    x = ∑ l ∈ range L, ∑ j : Fin n,
      x / B ^ (s * l + (n - 1 - j.val)) % B * B ^ (s * l + (n - 1 - j.val)) := by
  obtain ⟨g, rfl⟩ : ∃ g, s = n + g := ⟨s - n, by omega⟩
  rw [Nat.add_sub_cancel_left] at hgap
  conv_lhs => rw [digits_expand hB ((n + g) * L) x hx, sum_range_mul_eq _ (n + g) L]
  apply sum_congr rfl
  intro l hl
  rw [sum_range_add]
  have hz : ∑ d ∈ range g,
      x / B ^ ((n + g) * l + (n + d)) % B * B ^ ((n + g) * l + (n + d)) = 0 := by
    apply sum_eq_zero
    intro d hd
    have h1 := hgap l (mem_range.mp hl) d (mem_range.mp hd)
    rw [show (n + g) * l + (n + d) = (n + g) * l + n + d by ring, h1, zero_mul]
  rw [hz, add_zero]
  rw [Fin.sum_univ_eq_sum_range
    (fun j => x / B ^ ((n + g) * l + (n - 1 - j)) % B * B ^ ((n + g) * l + (n - 1 - j))) n]
  exact (sum_range_reflect (fun d => x / B ^ ((n + g) * l + d) % B * B ^ ((n + g) * l + d)) n).symm

-- ## 6. Lane-wise multiply (multi-lane `conv`)

-- One lane: `T * V_l = lo + B^(n-1) * (∑ t_j c_j + B * hi)` with a bound on the low part.
theorem lane_split {B n : ℕ} (hB : 0 < B) (hn : 2 ≤ n) (t c : Fin n → ℕ) (ht : ∀ j, t j ≤ 1) :
    ∃ lo hi, (∑ j : Fin n, t j * B ^ j.val) * (∑ l : Fin n, c l * B ^ (n - 1 - l.val)) =
      lo + B ^ (n - 1) * (∑ j : Fin n, t j * c j + B * hi) ∧
      lo ≤ n * (∑ j : Fin n, c j) * B ^ (n - 2) := by
  let lo : Fin n → Fin n → ℕ := fun j l =>
    if j.val < l.val then t j * c l * B ^ (j.val + (n - 1) - l.val) else 0
  let dg : Fin n → Fin n → ℕ := fun j l => if j = l then t j * c l else 0
  let hi : Fin n → Fin n → ℕ := fun j l =>
    if l.val < j.val then t j * c l * B ^ (j.val - l.val - 1) else 0
  have hpt : ∀ j l : Fin n, t j * B ^ j.val * (c l * B ^ (n - 1 - l.val)) =
      lo j l + B ^ (n - 1) * (dg j l + B * hi j l) := by
    intro j l
    have hl := l.isLt
    have hj := j.isLt
    rcases lt_trichotomy j.val l.val with h | h | h
    · have hne : j ≠ l := fun e => by rw [e] at h; exact lt_irrefl _ h
      have h3 : ¬ l.val < j.val := by omega
      simp only [lo, dg, hi, h, hne, h3, ↓reduceIte]
      rw [show j.val + (n - 1) - l.val = j.val + (n - 1 - l.val) by omega, pow_add]
      ring
    · have he : j = l := Fin.ext h
      subst he
      simp only [lo, dg, hi, lt_irrefl, ↓reduceIte]
      calc t j * B ^ j.val * (c j * B ^ (n - 1 - j.val))
          = t j * c j * (B ^ j.val * B ^ (n - 1 - j.val)) := by ring
        _ = 0 + B ^ (n - 1) * (t j * c j + B * 0) := by
            rw [← pow_add, show j.val + (n - 1 - j.val) = n - 1 by omega]
            ring
    · have hne : j ≠ l := fun e => by rw [e] at h; exact lt_irrefl _ h
      have h3 : ¬ j.val < l.val := by omega
      simp only [lo, dg, hi, h, hne, h3, ↓reduceIte]
      have e : B ^ j.val * B ^ (n - 1 - l.val) = B ^ (n - 1) * (B * B ^ (j.val - l.val - 1)) := by
        rw [← pow_add, ← pow_succ', ← pow_add]
        congr 1
        omega
      calc t j * B ^ j.val * (c l * B ^ (n - 1 - l.val))
          = t j * c l * (B ^ j.val * B ^ (n - 1 - l.val)) := by ring
        _ = 0 + B ^ (n - 1) * (0 + B * (t j * c l * B ^ (j.val - l.val - 1))) := by rw [e]; ring
  have hsum : (∑ j : Fin n, t j * B ^ j.val) * (∑ l : Fin n, c l * B ^ (n - 1 - l.val)) =
      (∑ j, ∑ l, lo j l) + B ^ (n - 1) * ((∑ j, ∑ l, dg j l) + B * ∑ j, ∑ l, hi j l) := by
    rw [Finset.sum_mul_sum]
    simp_rw [hpt]
    simp only [Finset.sum_add_distrib, Finset.mul_sum, mul_add]
  have hdg : ∑ j, ∑ l, dg j l = ∑ j : Fin n, t j * c j := by
    apply Finset.sum_congr rfl
    intro j _
    simp [dg]
  refine ⟨∑ j, ∑ l, lo j l, ∑ j, ∑ l, hi j l, by rw [hsum, hdg], ?_⟩
  have hle : ∀ j l, lo j l ≤ c l * B ^ (n - 2) := by
    intro j l
    simp only [lo]
    split_ifs with h
    · have hl := l.isLt
      calc t j * c l * B ^ (j.val + (n - 1) - l.val) ≤ 1 * c l * B ^ (n - 2) :=
            Nat.mul_le_mul (Nat.mul_le_mul_right _ (ht j)) (Nat.pow_le_pow_right hB (by omega))
        _ = c l * B ^ (n - 2) := by ring
    · exact Nat.zero_le _
  calc ∑ j, ∑ l, lo j l ≤ ∑ _j : Fin n, ∑ l : Fin n, c l * B ^ (n - 2) :=
        Finset.sum_le_sum (fun j _ => Finset.sum_le_sum (fun l _ => hle j l))
    _ = n * (∑ j : Fin n, c j) * B ^ (n - 2) := by
        rw [Finset.sum_const, Finset.card_univ, Fintype.card_fin, smul_eq_mul, ← Finset.sum_mul]
        ring

theorem lane_prod_le {B n : ℕ} (hB : 0 < B) (t c : Fin n → ℕ) (ht : ∀ j, t j ≤ 1) :
    (∑ j : Fin n, t j * B ^ j.val) * (∑ l : Fin n, c l * B ^ (n - 1 - l.val)) ≤
      n * (∑ j : Fin n, c j) * B ^ (2 * n - 2) := by
  rw [Finset.sum_mul_sum]
  calc ∑ j : Fin n, ∑ l : Fin n, t j * B ^ j.val * (c l * B ^ (n - 1 - l.val))
      ≤ ∑ _j : Fin n, ∑ l : Fin n, c l * B ^ (2 * n - 2) := by
        apply Finset.sum_le_sum
        intro j _
        apply Finset.sum_le_sum
        intro l _
        have hj := j.isLt
        calc t j * B ^ j.val * (c l * B ^ (n - 1 - l.val))
            = t j * c l * (B ^ j.val * B ^ (n - 1 - l.val)) := by ring
          _ ≤ 1 * c l * B ^ (2 * n - 2) := by
            apply Nat.mul_le_mul (Nat.mul_le_mul_right _ (ht j))
            rw [← pow_add]
            exact Nat.pow_le_pow_right hB (by omega)
          _ = c l * B ^ (2 * n - 2) := by ring
    _ = n * (∑ j : Fin n, c j) * B ^ (2 * n - 2) := by
        rw [Finset.sum_const, Finset.card_univ, Fintype.card_fin, smul_eq_mul, ← Finset.sum_mul]
        ring

-- The lanes below `m` stay below digit `s m + n - 1` (with room for the low part of lane `m`).
theorem lower_lt {B n s : ℕ} (hB : 0 < B) (hn : 2 ≤ n) (hs : n ≤ s) (X tot : ℕ → ℕ)
    (hX : ∀ l, X l ≤ n * tot l * B ^ (2 * n - 2)) :
    ∀ m, (∀ l < m, 4 * n * tot l < B) →
      2 * ∑ l ∈ range m, X l * B ^ (s * l) < B ^ (s * m + (n - 1)) := by
  intro m
  induction m with
  | zero => intro _; simp; positivity
  | succ m ih =>
    intro hm
    have ih' := ih (fun l hl => hm l (by omega))
    have htm := hm m (by omega)
    rw [sum_range_succ]
    have e1 : B ^ (s * m + (n - 1)) ≤ B ^ (s * m + s + n - 2) :=
      Nat.pow_le_pow_right hB (by omega)
    have e2 : B ^ (2 * n - 2) * B ^ (s * m) ≤ B ^ (s * m + s + n - 2) := by
      rw [← pow_add]
      exact Nat.pow_le_pow_right hB (by omega)
    have e3 : B ^ (s * (m + 1) + (n - 1)) = B * B ^ (s * m + s + n - 2) := by
      rw [← pow_succ', Nat.mul_succ]
      congr 1
      omega
    have h1 : 2 * (X m * B ^ (s * m)) ≤ 2 * n * tot m * B ^ (s * m + s + n - 2) := by
      calc 2 * (X m * B ^ (s * m)) ≤ 2 * (n * tot m * B ^ (2 * n - 2) * B ^ (s * m)) :=
            Nat.mul_le_mul_left _ (Nat.mul_le_mul_right _ (hX m))
        _ = 2 * n * tot m * (B ^ (2 * n - 2) * B ^ (s * m)) := by ring
        _ ≤ 2 * n * tot m * B ^ (s * m + s + n - 2) := Nat.mul_le_mul_left _ e2
    have h2 : B ^ (s * m + s + n - 2) + 2 * n * tot m * B ^ (s * m + s + n - 2) ≤
        B * B ^ (s * m + s + n - 2) := by
      have h4 : 4 * n * tot m = 2 * (2 * n * tot m) := by ring
      have h5 : 1 + 2 * n * tot m ≤ B := by omega
      calc B ^ (s * m + s + n - 2) + 2 * n * tot m * B ^ (s * m + s + n - 2)
          = (1 + 2 * n * tot m) * B ^ (s * m + s + n - 2) := by ring
        _ ≤ B * B ^ (s * m + s + n - 2) := Nat.mul_le_mul_right _ h5
    rw [e3]
    omega

-- **Lane-wise multiply.** Digit `s l + n - 1` of `T * V` is lane `l`'s weighted column sum, for any
-- stride `s ≥ n` (lanes may overlap in the product), provided `4 n ∑_j c_{l,j} < B` on every lane.
theorem conv_lane {B n s L : ℕ} (hB : 0 < B) (hn : 2 ≤ n) (hs : n ≤ s)
    (t : Fin n → ℕ) (ht : ∀ j, t j ≤ 1) (c : ℕ → Fin n → ℕ)
    (hc : ∀ l < L, 4 * n * ∑ j : Fin n, c l j < B) {l : ℕ} (hl : l < L) :
    (∑ j : Fin n, t j * B ^ j.val) *
        (∑ l' ∈ range L, ∑ j : Fin n, c l' j * B ^ (s * l' + (n - 1 - j.val)))
      / B ^ (s * l + (n - 1)) % B = ∑ j : Fin n, t j * c l j := by
  set T := ∑ j : Fin n, t j * B ^ j.val with hT
  let X : ℕ → ℕ := fun l' => T * ∑ j : Fin n, c l' j * B ^ (n - 1 - j.val)
  have hTV : T * (∑ l' ∈ range L, ∑ j : Fin n, c l' j * B ^ (s * l' + (n - 1 - j.val))) =
      ∑ l' ∈ range L, X l' * B ^ (s * l') := by
    rw [mul_sum]
    apply sum_congr rfl
    intro l' _
    have e : ∑ j : Fin n, c l' j * B ^ (s * l' + (n - 1 - j.val)) =
        (∑ j : Fin n, c l' j * B ^ (n - 1 - j.val)) * B ^ (s * l') := by
      rw [sum_mul]
      apply sum_congr rfl
      intro j _
      rw [pow_add]
      ring
    rw [e]
    simp only [X]
    ring
  have hsplit : ∑ l' ∈ range L, X l' * B ^ (s * l') =
      ∑ l' ∈ range l, X l' * B ^ (s * l') + X l * B ^ (s * l) +
        B ^ (s * l + (n - 1)) * (B * (B ^ (s - n) *
          ∑ i ∈ range (L - (l + 1)), X (l + 1 + i) * B ^ (s * i))) := by
    have hL : L = (l + 1) + (L - (l + 1)) := by omega
    conv_lhs => rw [hL, sum_range_add, sum_range_succ]
    congr 1
    rw [mul_sum, mul_sum, mul_sum]
    apply sum_congr rfl
    intro i _
    have e : s * (l + 1 + i) = s * l + (n - 1) + 1 + (s - n) + s * i := by
      rw [Nat.mul_add, Nat.mul_add, Nat.mul_one]
      omega
    rw [e, pow_add, pow_add, pow_add, pow_one]
    ring
  obtain ⟨lo, hi, hXl, hlo⟩ := lane_split hB hn t (c l) ht
  have hX : ∀ l', X l' ≤ n * (∑ j : Fin n, c l' j) * B ^ (2 * n - 2) :=
    fun l' => lane_prod_le hB t (c l') ht
  have hA := lower_lt hB hn hs X (fun l' => ∑ j : Fin n, c l' j) hX l (fun l' hl' => hc l' (by omega))
  have htl := hc l hl
  set A := ∑ l' ∈ range l, X l' * B ^ (s * l') with hAdef
  set dg := ∑ j : Fin n, t j * c l j with hdg
  set Z := B ^ (s - n) * ∑ i ∈ range (L - (l + 1)), X (l + 1 + i) * B ^ (s * i)
  set tl := ∑ j : Fin n, c l j with htl_def
  have hPos : 0 < B ^ (s * l + (n - 1)) := by positivity
  have hdec : T * (∑ l' ∈ range L, ∑ j : Fin n, c l' j * B ^ (s * l' + (n - 1 - j.val))) =
      (A + lo * B ^ (s * l)) + B ^ (s * l + (n - 1)) * (dg + B * (hi + Z)) := by
    rw [hTV, hsplit]
    have hXl' : X l = lo + B ^ (n - 1) * (dg + B * hi) := hXl
    rw [hXl']
    have e : B ^ (s * l + (n - 1)) = B ^ (n - 1) * B ^ (s * l) := by rw [← pow_add]; ring_nf
    rw [e]
    ring
  have hlow : A + lo * B ^ (s * l) < B ^ (s * l + (n - 1)) := by
    have e1 : 2 * (lo * B ^ (s * l)) ≤ 2 * n * tl * B ^ (s * l + (n - 2)) := by
      calc 2 * (lo * B ^ (s * l)) ≤ 2 * (n * tl * B ^ (n - 2) * B ^ (s * l)) :=
            Nat.mul_le_mul_left _ (Nat.mul_le_mul_right _ hlo)
        _ = 2 * n * tl * B ^ (s * l + (n - 2)) := by rw [pow_add]; ring
    have e2 : 2 * n * tl * B ^ (s * l + (n - 2)) ≤ B ^ (s * l + (n - 1)) := by
      have h4 : 4 * n * tl = 2 * (2 * n * tl) := by ring
      have h5 : 2 * n * tl ≤ B := by omega
      calc 2 * n * tl * B ^ (s * l + (n - 2)) ≤ B * B ^ (s * l + (n - 2)) :=
            Nat.mul_le_mul_right _ h5
        _ = B ^ (s * l + (n - 1)) := by
            rw [← pow_succ']
            congr 1
            omega
    omega
  have hdglt : dg < B := by
    have h1 : dg ≤ tl := by
      apply Finset.sum_le_sum
      intro j _
      calc t j * c l j ≤ 1 * c l j := Nat.mul_le_mul_right _ (ht j)
        _ = c l j := one_mul _
    have h4 : 4 * n * tl = 4 * n * tl := rfl
    have h5 : tl ≤ 4 * n * tl := by
      calc tl = 1 * tl := (one_mul _).symm
        _ ≤ 4 * n * tl := Nat.mul_le_mul_right _ (by omega)
    omega
  rw [hdec, Nat.add_mul_div_left _ _ hPos, Nat.div_eq_of_lt hlow, zero_add,
    Nat.add_mul_mod_self_left, Nat.mod_eq_of_lt hdglt]

end Swar
