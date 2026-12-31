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

- **V12 Multi-Word Pure-CPU NP Frontier & Paired `>= 5.0%` Champion Gate (`#160529`):** After an independent 80-repeat timing audit (and `295/335` [`88.1%`] of 24h V11 evaluations) proved single-shot sub-2 ms suites hit Linux's `~1 ms` `getrusage` tick floor, we graduated witness-search evolution to an 8-instance multi-word (`n > 64`) pure-CPU suite (`ag2_11_70`, `ag2_13_78`, `c4_free_92`, `c4_free_98`, `dual_340x520`, `dual_400x610`, `tseitin_12000`, `sat3_330`; `3×` fresh relabelings = `24/24` verified). A 240-run paired canary on `#159336` logged **`0/240` zero-CPU ticks** (`min 2.05 ms`, `mean 1,022.4 ms`, empirical `p95 = 2.98%` noise), grounding a **paired interleaved `>= 5.0%` head-to-head champion gate** on identical fresh permutations (`Gen-0 #160529`, `1,073.9 ms` mean pass).
- **Tier-2 Solver Speedup & Headroom Wave (`+20` Verified Admissions, `92 → 112`) + Atomic 72h Saturation Guard:** Hash-pinned Tier-2 speedup prioritization (strictly below `fresh > compression`, unchanged `>=10%` Lean speedup and `<=1 MiB` gates, `0/5` negative FP, standard axioms only) stacked multi-round gains across 11+ families — including **`382a`** (`-53.2%`, `36.07 → 16.88 s`), **`920e`** (`-51.3%`, `34.67 → 16.87 s`), **`01df`** (`-45.0%`, `31.56 → 17.35 s`), **`fa78`** (`-40.8%`, `18.20 → 10.76 s`, `2.92×` smaller), **`65e4`** (`-38.6%`, `38.79 → 23.83 s`), **`5718`** (`-36.8%`, `40.16 → 31.57 → 25.4 s`, Adm `#112`), **`ccad`** (`-29.6%`), **`ceee`** (`-24.5%`), and **`da99`** (`-23.1%`) — now expanded to `>=10 s / >=250 KB` with an atomic fail-closed 72h saturated-dispatch guard suppressing `144/day` redundant dispatches.
- **Pure-CPU Witness Search (`#159336`, `325.5×` CPU) & Honest `#159866` Quantization Audit:** `#159336` cut the 8-instance V11 hard NP suite from `921.43 ms` to **`2.831 ms` pure user CPU** (`53.30 ms` wall, `8/8` verified) via delimiter-owned fixed-stride carryless SIMD parsing, single-pass fused `ByteGram`+residual projection, and identity-padded 8-column Cholesky-QR. Follow-up `#159866` added BMI2 periodic-stride 3-column validation (`_pext_u64`) and direct `int16` AVX-512 stores (`-5.9%` on `tseitin_384`, `-5.1%` on `sat3_230`, statistically tied overall across 80× interleaved runs at `9.87` vs. `9.72 ms`).
- **`<1 MiB` Proof-Certificate Compression Wave COMPLETE (`12/12` rescues, `0` oversized remaining):** Compressed every oversized admitted Lean 4.36 family solver below `1,048,576 B` (`1 MiB`), led by `da99` (`5.88 MB → 874.6 KB`, `6.72×`), `d203` (`734.9 KB`, zero stored pivots across `95,242` cuts), and `0c6d` (`2.81 MB → 1,046.9 KB`, `2.68×`).

## Independent External Validation

An external contribution in [`contrib/swar-joint-bb/`](./contrib/swar-joint-bb/) independently replicated and extended our SWAR bit-lane and import-pruning patterns in Lean 4.36 (zero `sorry`, standard axioms only, detailed in Section 6.6 of [`paper/paper.md`](./paper/paper.md) and [`paper/main.pdf`](./paper/main.pdf)):

- **Packed-lane joint B&B (`112` lanes, `1,390,165` search nodes):** Packs `L` bound checks into one base-$2^{\mathrm{DIG}}$ `Nat` via polynomial convolution (`T * V`) and single-subtraction lane retirement; generic soundness overhead is `5.25 s` once.
- **Direct GMP `Nat.*` + `Bool.rec` fast copies (`stpF`/`leafF`/`pstpF`):** Cut chunk checking **2.1×–2.55×** (`172.30 s → 67.48 s` on 112 lanes; `186.66 s → 113.10 s` whole-file [**1.65×**]; `44.19 s → 18.38 s` [**2.26×–2.40×**] on 40-chunk benches). Forcing strictness via `Nat.casesOn` ran **~3× slower** because the kernel's WHNF cache already shares lazy arguments.
- **Leaf imports & `module` headers:** Replaced `import Mathlib` to cut peak RSS by **3.5–5.1 GB** (`5,517 → 2,035 MB`, `8,246 → 4,631 MB`, `6,194 → 1,075 MB`), plus up to `~1 GB` more with `module`/`public import`, while pure kernel checking time stayed flat (`168–173 s`).
- **Measured limits & non-transfers:** Chunking `decide +kernel` to `<= ~200` prefixes prevents `Nat.decidableBallLT` deep recursion; abstracting big literals prevents open-term deep recursion; single-weight cell tariffs (`8/8` dual optima `1.04–1.12`) and rank/span shortcuts (`0/9` bilinear scan instances) did not transfer.

*All measurements reflect single-core pinned Lean 4.36 kernel verification; local infrastructure and host sizing details are omitted. Last synced: 2026-12-31T05:12Z.*
