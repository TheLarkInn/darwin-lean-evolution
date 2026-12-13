/-!
# Example 01 — Zero-Mathlib `Init` Fast-Path (Wheel Graph W5 Non-3-Colorability)

Pattern discovered during evolutionary proof engineering (Claude Opus 5.5 champion pattern):
When a theorem statement mentions only core types (`Nat`, `List`, `Fin`), dropping
`import Mathlib` completely cuts single-core `lean -j 1` CPU time by up to ~40× and
drops peak RSS from multi-gigabyte Mathlib floors to Lean's bare ~100–460 MB floor.

Verify standalone:
  lean 01_zero_mathlib_prelude.lean
-/

namespace DarwinExamples.ZeroMathlib

private abbrev ℕ := Nat

/-- One tiny 81-case kernel-decidable forcing lemma over `Fin 3`. -/
private theorem force_eq :
    ∀ a x y z : Fin 3,
      x ≠ a → y ≠ a → x ≠ y → z ≠ a → y ≠ z → z = x := by
  decide

/-- The 5-wheel graph W5 (hub `0`, 5-cycle `1-3-5-2-4-1`) has no proper 3-coloring.
    Uses zero Mathlib imports and only Lean's standard core axioms. -/
theorem w5_not_3_colorable :
    ∀ (E : List (ℕ × ℕ)),
      E = [(0, 1), (0, 2), (0, 3), (0, 4), (0, 5),
           (1, 3), (1, 4), (2, 4), (2, 5), (3, 5)] →
      ¬ ∃ col : ℕ → Fin 3, ∀ e ∈ E, col e.1 ≠ col e.2 := by
  intro E hE ⟨col, h⟩
  subst hE
  have h01 : col 0 ≠ col 1 := h (0, 1) (.head _)
  have h02 : col 0 ≠ col 2 := h (0, 2) (.tail _ (.head _))
  have h03 : col 0 ≠ col 3 := h (0, 3) (.tail _ (.tail _ (.head _)))
  have h04 : col 0 ≠ col 4 := h (0, 4) (.tail _ (.tail _ (.tail _ (.head _))))
  have h05 : col 0 ≠ col 5 := h (0, 5) (.tail _ (.tail _ (.tail _ (.tail _ (.head _)))))
  have h13 : col 1 ≠ col 3 := h (1, 3) (.tail _ (.tail _ (.tail _ (.tail _ (.tail _ (.head _))))))
  have h14 : col 1 ≠ col 4 := h (1, 4) (.tail _ (.tail _ (.tail _ (.tail _ (.tail _ (.tail _ (.head _)))))))
  have h24 : col 2 ≠ col 4 := h (2, 4) (.tail _ (.tail _ (.tail _ (.tail _ (.tail _ (.tail _ (.tail _ (.head _))))))))
  have h25 : col 2 ≠ col 5 := h (2, 5) (.tail _ (.tail _ (.tail _ (.tail _ (.tail _ (.tail _ (.tail _ (.tail _ (.head _)))))))))
  have h35 : col 3 ≠ col 5 := h (3, 5) (.tail _ (.tail _ (.tail _ (.tail _ (.tail _ (.tail _ (.tail _ (.tail _ (.tail _ (.head _))))))))))
  have c5_eq_c1 : col 5 = col 1 := force_eq _ _ _ _ h01.symm h03.symm h13 h05.symm h35
  have c2_eq_c3 : col 2 = col 3 := force_eq _ _ _ _ h03.symm h05.symm h35 h02.symm h25.symm
  have c4_eq_c1 : col 4 = col 1 := by
    have h42 : col 2 ≠ col 4 := h24
    have h52 : col 5 ≠ col 2 := h25.symm
    exact force_eq _ _ _ _ h01.symm h02.symm (c5_eq_c1 ▸ h52) h04.symm h42
  exact h14 c4_eq_c1.symm

#print axioms w5_not_3_colorable

end DarwinExamples.ZeroMathlib
