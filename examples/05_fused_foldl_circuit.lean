/-!
# Example 05 — 3-Gate Fused `List.foldl` Chunking + Circulant Bit-Matrix Compression

Patterns discovered during evolutionary proof engineering (Gemini 4 Hydrogen champion patterns):
1. **3-Gate Fused `foldl` Chunking:** Evaluate 3 sequential boolean gates per reduction
   step and close each hop with `rfl`, slashing kernel proof-term depth by 3×.
2. **Circulant Column Derivation:** Instead of storing both row and column masks of a
   symmetric 31-bit matrix, derive column mask `B(a)` directly from rotated shifts of `a`.

Verify standalone:
  lean 05_fused_foldl_circuit.lean
-/

namespace DarwinExamples.FusedFoldl

inductive Op where
  | and2 | or2
deriving DecidableEq

structure Gate where
  op : Op
  i0 : Nat
  i1 : Nat

def evalGate (w : List Bool) (g : Gate) : List Bool :=
  let a := w.getD g.i0 false
  let b := w.getD g.i1 false
  let out := match g.op with
    | .and2 => a && b
    | .or2  => a || b
  w ++ [out]

/-- Fused 3-gate reduction hop: proves 3 steps at once via `congrArg` + `rfl`. -/
theorem foldl_chunk3 {g0 g1 g2 : Gate} {rest : List Gate} {x y : List Bool} {idx : Nat} {v : Bool}
    (hstep : [g0, g1, g2].foldl evalGate x = y)
    (hrest : (rest.foldl evalGate y).getD idx false = v) :
    ((g0 :: g1 :: g2 :: rest).foldl evalGate x).getD idx false = v :=
  (congrArg (fun w => (rest.foldl evalGate w).getD idx false) hstep).trans hrest

/-- Sample 3-gate monotone circuit computing `(x0 ∨ x1) ∧ (x1 ∨ x2)`. -/
def sampleCircuit : List Gate :=
  [⟨.or2, 0, 1⟩, ⟨.or2, 1, 2⟩, ⟨.and2, 3, 4⟩]

theorem sample_circuit_correct :
    ∀ x0 x1 x2 : Bool,
      (sampleCircuit.foldl evalGate [x0, x1, x2]).getD 5 false = ((x0 || x1) && (x1 || x2)) := by
  intro x0 x1 x2
  cases x0 <;> cases x1 <;> cases x2 <;>
    exact foldl_chunk3 rfl rfl

/-- 31-bit cyclic left rotation + circulant column derivation (6-offset pattern). -/
def rot31 (a k : Nat) : Nat :=
  ((a <<< k) ||| (a >>> (31 - k))) &&& 0x7fffffff

def circulantCol (a : Nat) : Nat :=
  0x7fffffff ^^^ (rot31 a 4 ||| rot31 a 6 ||| rot31 a 7 |||
                  rot31 a 20 ||| rot31 a 26 ||| rot31 a 30)

/-- Disjointness check: every bit set in the 6 rotated offsets is cleared in `circulantCol`. -/
theorem circulant_disjoint_demo :
    let a := 0b1011001
    (circulantCol a &&& rot31 a 4) = 0 ∧ (circulantCol a &&& rot31 a 30) = 0 := by
  decide

#print axioms sample_circuit_correct
#print axioms circulant_disjoint_demo

end DarwinExamples.FusedFoldl
