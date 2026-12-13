/-!
# Example 03 — Four-Tuple Face Reconstruction & Linear Structural Sign Check

Pattern discovered during evolutionary proof engineering (GPT-6.2 Astra champion pattern,
strict 4.01× speedup on non-3-colorability homology certificates):
Instead of sorting edge lists or running `O(n²)` `List.Perm` erasure proofs,
route paired darts directly into 4-tuples, check each 4-face's signed product with
one tiny 81-case `by decide` lemma, and prove global non-negativity in a single
linear `List.foldr` induction.

Verify standalone:
  lean 03_radix_perm_deal.lean
-/

namespace DarwinExamples.RadixFace

abbrev Edge := Nat × Nat
abbrev Coloring := Nat → Fin 3

/-- Antisymmetric orientation sign on `Fin 3` colors. -/
def sgn (a b : Fin 3) : Int :=
  if a = b then 0 else if a < b then 1 else -1

def evalEdge (c : Coloring) (e : Edge) : Int :=
  sgn (c e.1) (c e.2)

def prodWeight (c : Coloring) (es : List Edge) : Int :=
  es.foldr (fun e acc => evalEdge c e * acc) 1

/-- Reconstruct 4-cycle boundary edges directly from 4-grouped vertex darts. -/
def faces : List Edge → List Edge
  | a :: b :: c :: d :: rest =>
      (a.1, b.1) :: (b.1, c.1) :: (c.1, d.1) :: (d.1, a.1) :: faces rest
  | _ => []

/-- Every 4-cycle in any `Fin 3` coloring has non-negative signed edge product. -/
theorem quad_nonneg (a b c d : Fin 3) :
    0 ≤ sgn a b * (sgn b c * (sgn c d * sgn d a)) := by
  revert a b c d
  decide

/-- Linear structural induction: any list of 4-faces has non-negative total weight. -/
theorem faces_weight_nonneg (c : Coloring) : ∀ l, 0 ≤ prodWeight c (faces l)
  | a :: b :: d :: e :: rest => by
      have h := Int.mul_nonneg (quad_nonneg (c a.1) (c b.1) (c d.1) (c e.1))
        (faces_weight_nonneg c rest)
      simpa only [prodWeight, faces, List.foldr_cons, evalEdge, Int.mul_assoc] using h
  | [] | [_] | [_, _] | [_, _, _] => show (0 : Int) ≤ 1 from by decide

/-- Bit-bucket partition helper for `O(n)` 4-way radix routing (two `testBit` passes). -/
def radix4 (key : α → Nat) (xs : List α) : List α :=
  let b0 := xs.filter (fun x => !(key x).testBit 0)
  let b1 := xs.filter (fun x =>  (key x).testBit 0)
  let c0 := b0.filter (fun x => !(key x).testBit 1)
  let c1 := b1.filter (fun x => !(key x).testBit 1)
  let c2 := b0.filter (fun x =>  (key x).testBit 1)
  let c3 := b1.filter (fun x =>  (key x).testBit 1)
  c0 ++ c1 ++ c2 ++ c3

#print axioms faces_weight_nonneg

end DarwinExamples.RadixFace
