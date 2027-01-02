# Evolutionary Proof Engineering in Lean 4

Interactive public research observatory, animated breakthrough story, full preprint paper, kernel-verified Lean 4 proof examples, and reusable Swarm Handoff blueprint.

- **Live Evolution Hub:** https://thelarkinn.github.io/darwin-lean-evolution/
- **Forged Solvers & 6-Act Technique Theatre:** https://thelarkinn.github.io/darwin-lean-evolution/solvers.html
- **Proof Evolution Scrubber (Per-Iteration Code Diffs):** https://thelarkinn.github.io/darwin-lean-evolution/scrubber.html
- **Cinematic Breakthrough Story:** https://thelarkinn.github.io/darwin-lean-evolution/cinematic.html
- **Agent Message Theory (FYP v1 vs. FYP v2 Research):** https://thelarkinn.github.io/darwin-lean-evolution/message-theory.html
- **Live Chamber Report:** https://thelarkinn.github.io/darwin-lean-evolution/report.html
- **Lean 4 Proofs & Examples (`lean -j 1` verified):** https://thelarkinn.github.io/darwin-lean-evolution/proofs.html
- **Swarm Handoff Blueprint:** https://thelarkinn.github.io/darwin-lean-evolution/handoff.html
- **Full Paper (PDF / Markdown / LaTeX):** [`paper/main.pdf`](./paper/main.pdf) · [`paper/paper.md`](./paper/paper.md) · [`paper/main.tex`](./paper/main.tex)

## Repository Contents

- `index.html` — Interactive research hub (scaling curves, Pareto epoch-budget explorer, 6-model specialization breakdown across Astra 6.3 Max, Astra 6.2, Opus, Neon, Hydrogen, and MAI Code 2, strict same-theorem single-core benchmark ledger, Safeguard L2 specification-gaming audit).
- `cinematic.html` — Animated visual story of the evolutionary runs and kernel optimizations.
- `report.html` — Live evolution chamber telemetry summary and novel solver showcase.
- `proofs.html` & `examples/*.lean` — Six standalone, zero-dependency Lean 4.36 proof examples (each verified with `lean -j 1` in under 0.7 s, standard axioms only).
- `handoff.html` & `SWARM-HANDOFF.md` — Actionable tactics, optimal 20–50 epoch budget rules, Safeguard L2 evaluator contract, and drop-in prompt block for external Lean 4 proof swarms.
- `paper/` — Complete sanitized preprint (`main.pdf`, `main.tex`, `paper.md`, `references.bib`).
- `contrib/swar-joint-bb/` — Independent external Lean 4.36 packed-lane SWAR joint branch-and-bound library (`SwarLane.lean`, `SwarBB_fast.lean`) and kernel benchmarks.

## Recent Highlights

- **V12 Multi-Word (`n > 64`) Pure-CPU NP Frontier (`#160845`: `39.13×` Paired ABBA / `41.39×` `50×` Standalone):** Across `446` V12 programs (`31` promoted champions, `4` clean 100-epoch rotations) under a paired interleaved `>= 5.0%` champion gate, **`#160845`** introduced `ImplicitProjector` (AVX-512 VNNI packed INT8 Cholesky-QR Douglas–Rachford reflection + `16×16` register-tile triangular inversion + common-denominator lattice repair & exact overflow-checked certification), `WordDegrees` (64-lane single-register byte-degree tracker), `Fold` (in-place degree-3 claw folding), `build_contact` (pairwise byte incidence contact matrix), and `peel_complement` (nibble-packed core peeling). An independent **`20×` ABBA interleaved paired benchmark (`160/160` verified witnesses each, `1/160` zero tick)** measured Gen-0 `#160529` **`1,114.01 → 28.47 ms/pass` (`39.13×` CPU)**, and a **`50×` standalone run (`400/400` witnesses)** measured **`26.91 ms/pass` (`41.39×`)** — led by `ag2_13_78` (`723.65 → 5.80 ms`, **`124.8×`**), `sat3_330` (`149.36 → 2.73 ms`, **`54.8×`**), `c4_free_98` (`82.88 → 2.68 ms`, **`30.9×`**), and `dual_400x610` (`77.49 → 4.13 ms`, **`18.8×`**). We explicitly rejected the live `3×` score of `9.20 ms` (`116×`) for publication because `75%` of fast `3×` runs hit Linux's `1 ms` `getrusage` tick floor.
- **Tier-2.5 & Tier-3 Solver Hardening Wave (`+61` Verified Admissions, `112 → 173` Across `37` Families, Including `+8` Tier-3 Admissions in `98` Min):** Lowering hash-pinned hardening thresholds from `10 s / 250 KB` to `5 s / 100 KB` (unchanged `>= 10%` Lean speedup and `<= 1 MiB` gates, `0/5` negative FP, standard axioms only; `> 30 s` solvers at `5/51`, `0` over `1 MiB`) with a unified fail-closed `6`-post/`72 h` saturation guard delivered **`+61` verified admissions (`112 → 173`)**: **`0bf8`** invented monotone sparse-pivot erasure cover (`5.61 → 4.07 s`, **`-27.4%`**, `16.78M → 6.09–7.34M` subsets, `#4` fastest) and a second agent transferred it live 34 minutes later to **`e78d`** (`6.51 → 5.05 → 4.25 s`, **`-34.8%`**, `#6` fastest); **`b11d`** stacked spaced-bit base-32 `mod 31` exact popcount + incremental rank-prefix folding (`8.31 → 5.84 → 5.14 s`, **`-38.2%`**, `67.3 → 48.7 KB`); **`4261`** (53-win workhorse) halved stripe checks `64 → 32` via support-sorted sparse-high polynomials (`5.62 → 4.64 s`, **`-17.5%`**); **`60383`** hit `4.21 s` (**`-32.2%`**, `#5` fastest) while rejecting `159 + 456` nested-envelope conflicts; **`156a`** replaced layout search with two residue cuts (`14.48 → 9.38 s`, **`-35.3%`**, **`-47.7%`** bytes, `144` polarity conflicts rejected); **`ccad`** cut `18.39 → 13.33 s` (**`-27.5%`**, common-bit buckets + single-line Gram sums, `351` alias conflicts rejected); **`333a`** pushed to `8.88 s` (**`-63.0%`** cumulative from `23.98 s`); and earlier Tier-2.5 leaders **`65e4`** (`-33.6%` to `15.83 s`), **`ceee`** (`-20.9%` to `9.65 s`), **`a943`** (`-15.3%`), **`3e7c`** (`-14.3%`), and **`35cf`** (`114.60 → 101.94 s`) rounded out the wave.
- **Pure-CPU Witness Search (`#159336`, `325.5×` CPU) & Honest `#159866` Quantization Audit:** `#159336` cut the 8-instance V11 hard NP suite from `921.43 ms` to **`2.831 ms` pure user CPU** (`53.30 ms` wall, `8/8` verified) via delimiter-owned fixed-stride carryless SIMD parsing, single-pass fused `ByteGram`+residual projection, and identity-padded 8-column Cholesky-QR. Follow-up `#159866` added BMI2 periodic-stride 3-column validation (`_pext_u64`) and direct `int16` AVX-512 stores (`-5.9%` on `tseitin_384`, `-5.1%` on `sat3_230`, statistically tied overall across 80× interleaved runs at `9.87` vs. `9.72 ms`).
- **`<1 MiB` Proof-Certificate Compression Wave COMPLETE (`12/12` rescues, `0` oversized remaining):** Compressed every oversized admitted Lean 4.36 family solver below `1,048,576 B` (`1 MiB`), led by `da99` (`5.88 MB → 874.6 KB`, `6.72×`), `d203` (`734.9 KB`, zero stored pivots across `95,242` cuts), and `0c6d` (`2.81 MB → 1,046.9 KB`, `2.68×`).

## Independent External Validation

An external contribution in [`contrib/swar-joint-bb/`](./contrib/swar-joint-bb/) independently replicated and extended our SWAR bit-lane and import-pruning patterns in Lean 4.36 (zero `sorry`, standard axioms only, detailed in Section 6.6 of [`paper/paper.md`](./paper/paper.md) and [`paper/main.pdf`](./paper/main.pdf)):

- **Packed-lane joint B&B (`112` lanes, `1,390,165` search nodes):** Packs `L` bound checks into one base-$2^{\mathrm{DIG}}$ `Nat` via polynomial convolution (`T * V`) and single-subtraction lane retirement; generic soundness overhead is `5.25 s` once.
- **Direct GMP `Nat.*` + `Bool.rec` fast copies (`stpF`/`leafF`/`pstpF`):** Cut chunk checking **2.1×–2.55×** (`172.30 s → 67.48 s` on 112 lanes; `186.66 s → 113.10 s` whole-file [**1.65×**]; `44.19 s → 18.38 s` [**2.26×–2.40×**] on 40-chunk benches). Forcing strictness via `Nat.casesOn` ran **~3× slower** because the kernel's WHNF cache already shares lazy arguments.
- **Leaf imports & `module` headers:** Replaced `import Mathlib` to cut peak RSS by **3.5–5.1 GB** (`5,517 → 2,035 MB`, `8,246 → 4,631 MB`, `6,194 → 1,075 MB`), plus up to `~1 GB` more with `module`/`public import`, while pure kernel checking time stayed flat (`168–173 s`).
- **Measured limits & non-transfers:** Chunking `decide +kernel` to `<= ~200` prefixes prevents `Nat.decidableBallLT` deep recursion; abstracting big literals prevents open-term deep recursion; single-weight cell tariffs (`8/8` dual optima `1.04–1.12`) and rank/span shortcuts (`0/9` bilinear scan instances) did not transfer.

*All measurements reflect single-core pinned Lean 4.36 kernel verification; local infrastructure and host sizing details are omitted. Last synced: 2027-01-02T17:45Z.*
