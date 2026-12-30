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

- **Tier-2 Solver Speedup & Headroom Wave (`+19` Verified Admissions, `92 → 111`):** Hash-pinned Tier-2 speedup prioritization (strictly below `fresh > compression`, unchanged `>=10%` Lean speedup and `<=1 MiB` gates, `0/5` negative FP, standard axioms only) stacked multi-round gains across 11 families: **`382a`** (`-53.2%`, `36.07 → 16.88 s`, `950 → 654 KB`), **`920e`** (`-51.3%`, `34.67 → 16.87 s`, `323 → 219 KB` via bounded descending-partition scans & forced-ray tariffs pruning `24/27` sheets), **`01df`** (`-45.0%`, `31.56 → 17.35 s`, `1,028 → 702 KB` via interleaved 6-bit dual-lane pricing), **`fa78`** (`-40.8%`, `18.20 → 10.76 s`, `1,016 → 348 KB` [`2.92×` smaller] via single-terminal paired ledgers), **`65e4`** (`-38.6%`, `38.79 → 23.83 s`, `371 → 192 KB` via direct five-slot charges), **`ccad`** (`-29.6%`, `33.77 → 23.79 s`, `146 KB` via outer-pick `Nat.rec` specialization), **`ceee`** (`-24.5%`, `16.14 → 12.19 s`, `492 KB` via split-half 5-bit spare-lane fee encoding), and **`da99`** (`-23.1%`, `25.10 → 19.29 s`).
- **Pure-CPU Witness Search (`#159336`, `325.5×` CPU) & Honest `#159866` Quantization Audit:** `#159336` cut the 8-instance hard NP suite from `921.43 ms` to **`2.831 ms` pure user CPU** (`53.30 ms` wall, `8/8` verified; `#159401` `2.968 ms`, `#159543` `3.046 ms`) via delimiter-owned fixed-stride carryless SIMD parsing, single-pass fused `ByteGram`+residual projection, and identity-padded 8-column Cholesky-QR. Follow-up `#159866` added BMI2 periodic-stride 3-column validation (`_pext_u64`) and direct `int16` AVX-512 stores; while single-shot scoring printed `1.181 ms`, an independent **80-repeat interleaved aggregate-`rusage` audit** proved that `2.4×` jump was Linux `~1 ms` `getrusage` tick quantization (`7/8` instances snapping to `0.0 ms`), while confirming genuine **`-5.9%` CPU on `tseitin_384`** (`1.384 → 1.303 ms`) and **`-5.1%` CPU on `sat3_230`** (`1.524 → 1.447 ms`) with the 8-instance total statistically tied (`9.87` vs. `9.72 ms`).
- **`<1 MiB` Proof-Certificate Compression Wave COMPLETE (`12/12` rescues, `0` oversized remaining):** Compressed every oversized admitted Lean 4.36 family solver below `1,048,576 B` (`1 MiB`), led by `da99` (`5.88 MB → 874.6 KB`, `6.72×`), `d203` (`734.9 KB`, zero stored pivots across `95,242` cuts), and `0c6d` (`2.81 MB → 1,046.9 KB`, `2.68×`).

## Independent External Validation

An external contribution in [`contrib/swar-joint-bb/`](./contrib/swar-joint-bb/) independently replicated and extended our SWAR bit-lane and import-pruning patterns in Lean 4.36 (zero `sorry`, standard axioms only, detailed in Section 6.6 of [`paper/paper.md`](./paper/paper.md) and [`paper/main.pdf`](./paper/main.pdf)):

- **Packed-lane joint B&B (`112` lanes, `1,390,165` search nodes):** Packs `L` bound checks into one base-$2^{\mathrm{DIG}}$ `Nat` via polynomial convolution (`T * V`) and single-subtraction lane retirement; generic soundness overhead is `5.25 s` once.
- **Direct GMP `Nat.*` + `Bool.rec` fast copies (`stpF`/`leafF`/`pstpF`):** Cut chunk checking **2.1×–2.55×** (`172.30 s → 67.48 s` on 112 lanes; `186.66 s → 113.10 s` whole-file [**1.65×**]; `44.19 s → 18.38 s` [**2.26×–2.40×**] on 40-chunk benches). Forcing strictness via `Nat.casesOn` ran **~3× slower** because the kernel's WHNF cache already shares lazy arguments.
- **Leaf imports & `module` headers:** Replaced `import Mathlib` to cut peak RSS by **3.5–5.1 GB** (`5,517 → 2,035 MB`, `8,246 → 4,631 MB`, `6,194 → 1,075 MB`), plus up to `~1 GB` more with `module`/`public import`, while pure kernel checking time stayed flat (`168–173 s`).
- **Measured limits & non-transfers:** Chunking `decide +kernel` to `<= ~200` prefixes prevents `Nat.decidableBallLT` deep recursion; abstracting big literals prevents open-term deep recursion; single-weight cell tariffs (`8/8` dual optima `1.04–1.12`) and rank/span shortcuts (`0/9` bilinear scan instances) did not transfer.

*All measurements reflect single-core pinned Lean 4.36 kernel verification; local infrastructure and host sizing details are omitted. Last synced: 2026-12-30T16:33Z.*
