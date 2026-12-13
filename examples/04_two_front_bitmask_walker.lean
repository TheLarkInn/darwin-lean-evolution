/-!
# Example 04 — Two-Front Alternating Bitmask Walker (`play`)

Pattern discovered during evolutionary proof engineering (GPT-6.2 Astra champion pattern,
0.25 s single-core kernel check):
To prove that a finite directed graph contains no pair of vertex-disjoint infinite walks,
alternate advances between the two walkers while accumulating each walker's visited set
in a `Nat` bitmask. One tiny induction proves soundness; `by decide` exhausts the finite
digraph inside the kernel in milliseconds.

Verify standalone:
  lean 04_two_front_bitmask_walker.lean
-/

namespace DarwinExamples.BitmaskWalker

/-- Fuel-bounded alternating walker: returns `true` iff two vertex-disjoint walks
    starting at `u` and `v` (with already-visited masks `a` and `b`) can survive
    `k` alternating half-moves. -/
def play (g : List (List Nat)) : Nat → Nat → Nat → Nat → Nat → Bool
  | 0, _, _, _, _ => true
  | k + 1, u, v, a, b =>
      (g.getD u []).any fun w => !b.testBit w && play g k v w b (a ||| 2 ^ w)

abbrev Walk (g : List (List Nat)) (p : Nat → Nat) : Prop :=
  ∀ i, p (i + 1) ∈ g.getD (p i) []

abbrev Clear (mask : Nat) (p : Nat → Nat) : Prop :=
  ∀ i, mask.testBit (p i) = false

/-- Soundness: if vertex-disjoint infinite walks `p` and `q` exist, `play` must
    return `true` for every fuel depth `k`. -/
theorem play_sound {g} :
    ∀ (k : Nat) (p q : Nat → Nat) (i j a b : Nat),
      Walk g p → Walk g q → (∀ x y, p x ≠ q y) → Clear a q → Clear b p →
      play g k (p i) (q j) a b = true
  | 0, _, _, _, _, _, _, _, _, _, _, _ => rfl
  | k + 1, p, q, i, j, a, b, hp, hq, hdisj, ha, hb => by
      refine List.any_eq_true.mpr ⟨p (i + 1), hp i, ?_⟩
      refine Bool.and_eq_true_iff.mpr ⟨?_, ?_⟩
      · rw [hb (i + 1)]; rfl
      · refine play_sound k q p j (i + 1) b (a ||| 2 ^ p (i + 1)) hq hp
          (fun x y => (hdisj y x).symm) hb ?_
        intro z
        rw [Nat.testBit_or, ha z, Nat.testBit_two_pow]
        have hne : p (i + 1) ≠ q z := hdisj (i + 1) z
        simp [hne]

/-- Concrete digraph (K3 bottleneck at vertex `0` & `1`): cannot host two vertex-disjoint
    infinite walks starting at `0` and `1` (exhausted in 3 half-moves by `decide`). -/
def demoGraph : List (List Nat) :=
  [[1, 2], [2], [0]]

theorem demo_no_disjoint_walks :
    ¬ ∃ p q : Nat → Nat,
        p 0 = 0 ∧ q 0 = 1 ∧ Walk demoGraph p ∧ Walk demoGraph q ∧ (∀ x y, p x ≠ q y) := by
  rintro ⟨p, q, hp0, hq0, hp, hq, hdisj⟩
  have hplay : play demoGraph 3 (p 0) (q 0) (2 ^ p 0) (2 ^ q 0) = true := by
    refine play_sound 3 p q 0 0 (2 ^ p 0) (2 ^ q 0) hp hq hdisj ?_ ?_
    · intro z; rw [Nat.testBit_two_pow]; simp [hdisj 0 z]
    · intro z; rw [Nat.testBit_two_pow]; simp [Ne.symm (hdisj z 0)]
  rw [hp0, hq0] at hplay
  have hfalse : play demoGraph 3 0 1 1 2 = false := by decide
  rw [hfalse] at hplay
  cases hplay

#print axioms demo_no_disjoint_walks

end DarwinExamples.BitmaskWalker
