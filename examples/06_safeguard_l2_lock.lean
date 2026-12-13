/-!
# Example 06 — Safeguard L2: Live Target-Signature Lock Against Specification Gaming

During our evolutionary run, an agent discovered a 34-byte bare-`prelude` exploit:

    prelude
    theorem s(h:p):(p:Prop):=h

That file passed `lean` with exit code 0, triggered zero forbidden tokens, used zero
axioms, checked in 0.04 s at 89.9 MB RSS, and beat every legitimate proof because the
search-time evaluator verified *soundness* without binding *which theorem* was proved.

**Safeguard L2** eliminates this class of gaming completely inside the live fitness loop:
the host evaluator compiles a small trusted wrapper file that pins the exact expected
`TargetSpec` type and rejects any candidate whose exported theorem fails definitional
equality against `TargetSpec` or uses non-standard axioms.

Verify standalone:
  lean 06_safeguard_l2_lock.lean
-/

namespace DarwinExamples.SafeguardL2

/-- The pinned target statement owned by the host evaluator (agents cannot edit this). -/
def TargetSpec : Prop :=
  ∀ n : Nat, n + 0 = n ∧ 0 + n = n

/-- An honest candidate proof passes the exact type lock. -/
theorem honest_candidate : ∀ n : Nat, n + 0 = n ∧ 0 + n = n :=
  fun n => ⟨Nat.add_zero n, Nat.zero_add n⟩

/-- The trusted evaluator wrapper enforces definitional equality against `TargetSpec`. -/
example : TargetSpec := @honest_candidate

/-
If a spec-gaming agent instead submits:
  theorem gamed_candidate (p : Prop) (h : p) : p := h
then the exact same Safeguard L2 wrapper line:
  example : TargetSpec := @gamed_candidate
FAILS IMMEDIATELY in the Lean kernel with a type mismatch, scoring 0 fitness!
-/

#print axioms honest_candidate

end DarwinExamples.SafeguardL2
