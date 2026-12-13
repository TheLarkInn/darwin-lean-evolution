/-!
# Example 02 — Carry-Free Guarded `Nat` SWAR Bit-Lanes

Pattern discovered during evolutionary proof engineering (GPT-6.2/6.3 Astra champion pattern):
Lean 4's kernel executes `Nat` arithmetic (`+`, `*`, `&&&`, `|||`, `^^^`, `<<<`, `>>>`)
in native GMP C. By packing `k`-bit lanes inside `(k + 1)`-bit fields separated by one
zero guard bit, parallel lane-wise broadcast, XOR comparison, and zero-lane detection
run simultaneously inside a single `Nat` without cross-lane carry bleed.

Verify standalone:
  lean 02_swar_nat_bitlanes.lean
-/

namespace DarwinExamples.SwarNat

/-- Pack a list of 16-bit values into guarded 17-bit lanes (stride = `2^17 = 131072`). -/
def pack17 (xs : List Nat) : Nat :=
  xs.foldr (fun x acc => 131072 * acc + (x &&& 65535)) 0

/-- Broadcast scalar `1` into the low bit of each of `n` 17-bit lanes:
    `u(n) = (131072^n - 1) / 131071`. -/
def laneOnes (n : Nat) : Nat :=
  131072 ^ n / 131071

/-- High guard-bit mask across `n` 17-bit lanes (`bit 16` of every lane). -/
def guardMask (n : Nat) : Nat :=
  laneOnes n * 65536

/-- Parallel SWAR membership check: returns `true` iff scalar `z` (`< 65536`) equals
    at least one 16-bit lane inside packed word `w` of length `n`.
    Adding `65535` to each non-zero 16-bit lane sets its guard bit (`65536`);
    a zero lane (exact match) leaves its guard bit `0`. -/
def swarHasMatch (n w z : Nat) : Bool :=
  let u := laneOnes n
  let m := guardMask n
  let diff := w ^^^ (u * (z &&& 65535))
  ((diff + u * 65535) &&& m) != m

/-- Kernel-checked equivalence on a 4-lane vector (`[17, 42, 857, 65535]`). -/
theorem swar_matches_list_demo :
    let xs := [17, 42, 857, 65535]
    let w := pack17 xs
    swarHasMatch xs.length w 857 = true ∧
    swarHasMatch xs.length w 42 = true ∧
    swarHasMatch xs.length w 999 = false := by
  decide

/-- Parallel bitwise-AND absorption check across all lanes in one GMP word. -/
def swarAnySubsumed (a b : List Nat) (z : Nat) : Bool :=
  let u := laneOnes b.length
  let m := guardMask b.length
  let w := pack17 b
  a.any fun x =>
    let op : Nat → Nat → Nat := bif Nat.ble z x then Nat.land else Nat.lor
    (op x z == z) && (((op (u * x) w ^^^ (u * z)) + u * 65535) &&& m != m)

theorem swar_subsumption_demo :
    swarAnySubsumed [0b1111, 0b0101] [0b0011, 0b1010] 0b0011 = true := by
  decide

#print axioms swar_matches_list_demo
#print axioms swar_subsumption_demo

end DarwinExamples.SwarNat
