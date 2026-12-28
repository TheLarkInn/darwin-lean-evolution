# Packed-lane (SWAR) joint branch-and-bound in Lean 4: library and benchmarks

This folder holds a reusable Lean library for one proof pattern we used on large finite certificates in OpenGoat
`pnp` work, with measured kernel benchmarks and some Lean pitfalls we ran into. It builds on the SWAR bit-lane idea
in `examples/02_swar_nat_bitlanes.lean`: many independent bound checks are packed into one `Nat`, so the kernel's
GMP arithmetic checks all of them at once, and the library proves once, in general, that this packed search is
sound.

- `SwarLane.lean`: general `Nat` lemmas for packed lanes. Nothing in it is decided by evaluation.
- `SwarBB_fast.lean`: the packed search, its soundness proof, and fast copies of the search functions for the
  kernel (section 9).

Both files were checked with Lean 4.36.0 and Mathlib: 0 errors, 0 warnings, no `sorry`. Instance files built on them print `#print axioms` = `[propext, Classical.choice,
Quot.sound]`.

## The problem it solves

You have `NR` rows, `n` columns and `L` weight tables ("lanes"). Each row `i` forbids some columns (`msk i`). For a
row set `S`, `cls S` is the set of columns allowed by every row of `S`, and `S` is closed if it already holds every row
that allows all of `cls S`. The weight of `S` in lane `l` is

```
val l S = Σ_{i ∈ S} Σ_{j ∈ cls S} q l i j
```

The goal is a kernel-checked bound `val l S ≤ K l` for every lane `l < L` and every closed `S` in a pool (closed,
`cls S` nonempty, one fixed row `rf ∉ S`, plus optional rows that the pool excludes). Checking each lane on its own
repeats the same tree walk `L` times. The joint search walks the row tree once for all lanes:

- `T` is the packed set of live columns (column `j` at bit `DIG * j`).
- `V` packs the column totals of the rows not yet excluded, for all lanes at once. Lane `l`'s upper bound for the
  whole subtree is one base-`2^DIG` digit of the product `T * V` (`conv_lane`).
- `act` holds one guard bit per lane that is still above its cap. One subtraction, `act - (act &&& (GK - (T * V &&&
  LM)))`, retires every lane whose bound is now `≤ K l`, with no borrow between lanes (`guard_lane`,
  `retire_lane`).
- The walk stops as soon as no lane is left. It prunes `T = 0` and `T &&& B1 = 0` (the closure would force row
  `rf`), and it excludes a row only if `T` meets it (otherwise closure forces the row in).

## What the library proves

`SwarLane.lean` (namespace `Swar`):

- `pack f o w L = Σ_{l<L} f l * 2^(o + w*l)` and its field lemmas: `testBit_pack_at`, `pack_digit`, `pack_sub`
  (field-wise subtraction without borrow), `pack_add_lane` (lane-wise addition without overflow).
- `and_mask`, `guard_lane`, `retire_lane`: the guard bit of lane `l` in `GK - (x &&& LM)` is set iff lane `l`'s digit
  of `x` is `≤ K l`.
- `digits_expand`, `lanes_expand`: a packed literal with zero gap digits is the sum of its lanes.
- `conv_lane`: for a 0/1 column vector `t` and lane weights `c` with `4 * n * Σ_j c l j < B`, digit `s*l + (n-1)` of
  `(Σ_j t j B^j) * (Σ_l Σ_j c l j B^(s*l + n-1-j))` is exactly `Σ_j t j * c l j`. It holds for any stride `s ≥ n`,
  so lanes may overlap in the product.

`SwarBB_fast.lean`:

- The search functions `stp` (one level), `leaf` and `pstp` (one level of a prefix-indexed top part, so the tree can
  be split into chunk theorems over prefixes `b`).
- `Cfg NR n` (fields `DIG s L msk PAf K`). Weights are read from the packed row literals: `q l i j` is digit
  `s*l + (n-1-j)` of `PAf i`, so the row-literal side condition is `rfl`.
- `Good B1 GK LM rf`: one bundle of global side conditions, each checkable by `decide +kernel` on literals
  (`htot_of_fast` and `pack_eq_rsum` give kernel-friendly forms).
- The invariant `Inv`, and `step_sound`, `leaf_sound`, `pstep_sound`, `pend_sound`, `init_inv`, `upto_step` and

```lean
theorem root_sound (hp : c.SoundP P D 0 g0) (hinit : ∀ S, P S → c.Inv 0 S T0 V0 A0)
    (hall : ∀ b < 2 ^ D, g0 b T0 V0 A0 = true) :
    ∀ S, P S → ∀ l < c.L, c.val l S ≤ c.K l
```

- Section 9: `stpF`, `leafF`, `pstpF`, written with `Nat.beq/land/sub/mul/div/mod` and `Bool.rec` instead of
  `==`, `&&&`, `-`, `*`, `||`, `&&`, `if`. Each is proved equal to the readable version (`stpF_eq`, ...), and
  `step_soundF`, `leaf_soundF`, `pstep_soundF` take the same hypotheses as the original theorems.

## Using it

`SwarBB_fast.lean` starts with `import SwarLane`. Put both files in a Lake project that depends on Mathlib, or, for
a single standalone file, paste the body of `SwarLane.lean` and then the body of `SwarBB_fast.lean` below one
`import Mathlib`. Then an instance file is all literals plus `decide +kernel`:

1. `def cfg : Swar.Cfg NR n` with the packed row literals `PAf i`, masks `msk i` and caps `K l`, and the literals
   `B1 LM GK T0 V0 A0`.
2. Level functions from the bottom up, as `noncomputable def`s (the fast defs are noncomputable; the kernel still
   evaluates them): `f_NR := leafF B1 GK LM`, `f_i := stpF B1 GK LM fb_i Bk_i Ck_i P_i f_(i+1)` for the lower levels,
   then `g_D := fun _ T V act => f_D T V act` and `g_i := pstpF fb_i Bk_i Ck_i P_i g_(i+1)` for the top `D` levels.
3. `theorem good : cfg.Good B1 GK LM rf` (most fields by `decide +kernel`).
4. The soundness chain, one line per level: `leaf_soundF`, then `step_soundF ... (by decide +kernel) rfl ...` (the
   only per-level kernel check is the mask side condition `hBC`; `hPk` is `rfl`), then `pend_sound` and
   `pstep_soundF` for the top levels.
5. `init` from `init_inv` (`aligned_of` and `decide +kernel` on `T0`, `V0`, `A0`).
6. Chunk theorems `∀ b < m_j, g_0 (b + o_j) T0 V0 A0 = true := by decide +kernel` over contiguous prefix ranges,
   joined with `upto_zero` / `upto_step` (any ranges work).
7. `root_sound` gives the bound for every lane and every pool set.

Conditions to check per instance: `2 ≤ n ≤ s`, `1 ≤ DIG`, `4 * n * tot l < 2^DIG` and `K l < 2^DIG` for every lane,
and row literals below `(2^DIG)^(s*L)` with zero gap digits. Increase `DIG` if a lane total or cap fails the
inequalities above.

## Measured results

All numbers come from our own runs. Times are wall-clock of single `lean` runs unless marked, so expect a few
percent of noise.

### Fast kernel definitions

Using direct `Nat` operations bypasses typeclass dispatch for overloaded operators such as `+` and `&&&`. The fast
definitions also use `Bool.rec` for Boolean control flow. The benchmarks measure the combined change; we did not
isolate the time spent unfolding instances.

| Benchmark | Readable defs | Raw `Nat.*` / `Bool.rec` defs | Speedup |
|---|---:|---:|---:|
| Tree-search chunks of one certificate, 8-chunk bench | 56.3 s | 26.4 s | 2.1x |
| `SwarBB` instance, 112 lanes, 274 chunk theorems, 1,390,165 search nodes: chunk section | 172.30 s | 67.48 s | 2.55x |
| Same instance, whole file | 186.66 s | 113.10 s | 1.65x |
| Same instance, 40 of the chunks (203,506 nodes) on a second, busier machine: chunk section | 44.19 s | 18.38 s | 2.40x |
| Same 40-chunk benchmark files on the second machine, whole-file wall time | 72 s | 45 s | 1.6x |

- Peak memory was roughly unchanged (6,682 MB before, 6,656 MB after, 112-lane instance).
- An independent rerun of the second-machine bench gave 2.26x on the chunk section.
- The 112-lane "before" run was made the day before the "after" run.
- Forcing arguments strictly through `Nat.casesOn` made the walk about **3x slower**. The kernel's whnf cache already
  shares the lazy argument terms.
- Nest `Bool.rec`-based `band` the same way the spec's `&&` nests. Then one `simp only [band_eq, ...]` proves the
  fast def equal to the readable one.

### Soundness overhead is small

On the 112-lane instance (readable defs), the general part costs about 5.25 s: library 1.76 s, `good` 2.96 s, the
soundness chain over all levels 0.20 s, `init` 0.33 s. Proving the 274 chunk theorems and joining them with
`upto_step` took 172.30 s in total. The final theorem took about 0.01 s. Parsing the literals took 6.25 s.

### Kernel "deep recursion" on open terms

A `(kernel) deep recursion detected` error that shows up only after roughly 200-280 s of kernel time came from a proof
that made the kernel evaluate a big-literal function on an open term. Two cases we hit:

- `simp only [...]` over a list sum whose terms were `f (x &&& y)`, where `f x = x * ONES / P % 2^k` with large literals.
  The kernel tries to unfold `Nat.mul` against the literal with `x` still a variable.
- `decide_eq_false` / `of_decide_eq_true` on `decide (a < b)` over `ℤ` with big open terms inside.

Elaboration is fine in both cases; only the kernel blows up, and each failed attempt costs minutes. What fixed it:
state such lemmas generically (an abstract `g : ℕ → ℕ → ℕ`, then instantiate), and put the integer comparison behind
a one-line wrapper (`def ltB (a b : ℤ) : Bool := decide (a < b)`) with its soundness lemma proved once on variables.
To find the culprit quickly, split big proofs into small named lemmas and compile a prefix of the file to an `.olean`
so each test takes seconds.

### Other `decide +kernel` pitfalls

- A `∀ b < 4096, ...` chunk theorem hit kernel deep recursion in `Nat.decidableBallLT`. At most about 200 prefixes
  per chunk theorem (about 6,000 search nodes each) worked.
- `List.getD` is slow in the kernel: a cross-check against a flat 750-element list took 11.5 s. Nested lists or one
  literal per row are much faster.

### A 1 MiB file-size cap

The hub accepts at most 1,048,576 bytes per Lean file. Packed tables are most of that size.

- One certificate that needed 194 lanes did not fit. Better table generation cut it to 154 lanes, and the file came
  to 965,246 bytes.
- `eval%` packing (Mathlib's `Mathlib.Tactic.Eval`): `def P : Nat := eval% decode "<compact text>"` runs the decoder at
  elaboration time and stores the raw literal, so the kernel never decodes. We estimated 114-124 kB of compact text
  for the 154-lane tables, which take about 638 kB as hex literals. In a separate synthetic probe (a random Nat
  from 100,000 characters of base-64 text), `eval%` produced a raw `Nat` literal and two `decide +kernel` tests on it
  passed with no axioms. We did not round-trip the real tables, and hub acceptance of `eval%` is untested.

### Leaf imports instead of `import Mathlib`

We replaced `import Mathlib` with the specific Mathlib modules a file needs and compared three files: a small one
(1.4 KB), a heavy `decide +kernel` file (130 KB) and the 112-lane-style timing file.

| File | Peak RSS, `import Mathlib` | Peak RSS, leaf imports | Wall time |
|---|---:|---:|---|
| small | 5,517 MB | 2,035 MB | 2.99 s → 1.08 s |
| heavy | 8,246 MB | 4,631 MB | 51.54 s → 48.82 s |
| timing file (needs no imports at all) | 6,194 MB | 1,075 MB | 205.31 s → 174.18 s |

- Memory dropped by 3.5 to 5.1 GB. A Lean `module` header with `public import` saved up to about 1 GB more (down
  to -5.3 GB) with no further time gain.
- The time saved is mostly the cost of loading Mathlib, not a percentage: in the hub's local checker the small file
  went from 63 s (warm) to 23 s and the heavy file from 138 s to 124 s. On the timing file, the profiler's kernel
  type-checking time stayed at 168-173 s across the variants.
- `#min_imports` found the main module but missed tactic modules (`interval_cases`, `field_simp`, `positivity`
  extensions, `linarith`). The heavy file needed two fix rounds.
- The hub's verdict on our first leaf-import submission is still pending in its judging queue.

### Approaches that did not transfer

- **Tariff / discharging LP certificates** (one cell-weight tariff plus area and row/column degree terms, the
  style of some forge tails) on a family of cover rows: across 8 cases, the numerical LP optima ranged from about 1.04
  to 1.12, where a certificate needs < 1. Exact rational dual witnesses put all 8 above 1, which rules out
  certificates of this form.
- **Rank / span shortcuts** for bilinear "scan" layout tasks: 0 of 9 sampled tasks gave a uniform exclusion. For
  each one, an explicit integer construction passed every cut condition and every single-letter test, so a rank
  argument from those conditions alone cannot close it.

## AG25 cover family: status

As of 2026-12-28 06:46 UTC, 31 of our hand-ins on the AG25 cover family are queued in the hub's judging line. At
least 11 earlier AG25 hand-ins already have checker verdicts (8 proved, 3 passed), and none of our hand-ins has a
failed verdict. The techniques above came out of these builds: packed-lane branch-and-bound with the
soundness library, exact certificates checked by `decide +kernel`, fast kernel definitions, and chunked
`decide +kernel` theorems joined with `upto_step`.
