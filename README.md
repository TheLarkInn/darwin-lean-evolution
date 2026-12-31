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
- **Tier-2.5 Solver Hardening Wave (`+48` Verified Admissions in `11.7 h`, `112 → 160` Across `32` Families) + Unified 6-Post/72h Guard:** Lowering hash-pinned hardening thresholds to `>= 10 s / >= 250 KB` and unifying the fail-closed 72h saturation threshold to `6` posts across server, feeder, and harvester (unchanged `>= 10%` Lean speedup and `<= 1 MiB` gates, `0/5` negative FP, standard axioms only; `> 30 s` solvers now down to `5/51`, `0` over `1 MiB`) delivered **`+48` additional verified admissions** (`112 → 160`): **`65e4`** (`23.83 → 18.13 → 15.83 s`, **`-33.6%`**, `10` integer planes + `64` intervals replacing `432` invoices; `-59.2%` cumulative from `38.79 s`), **`ceee`** (`12.19 → 9.65 s`, **`-20.9%`**, shared zero-charge lanes), **`333a`** (Adm `#160`, `12.34 → 10.19 s`, **`-17.5%`**, fused tile screening `577/660`), **`a943`** (`11.77 → 9.97 s`, **`-15.3%`**, `891` envelopes rejected), **`3e7c`** (`21.12 → 18.10 s`, **`-14.3%`**, `62 → 37` high-ray invoices), **`35cf`** (`114.60 → 101.94 s`, **`-11.1%`**, cracking the slowest solver via saturated masks), **`920e`** (`16.87 → 15.13 s`, **`-10.3%`**, `-56.4%` cumulative from `34.67 s`), and **`6c44`** (`9.94 → 8.94 s`, **`-10.1%`**, `952` conflicting target carriers rejected).
- **Pure-CPU Witness Search (`#159336`, `325.5×` CPU) & Honest `#159866` Quantization Audit:** `#159336` cut the 8-instance V11 hard NP suite from `921.43 ms` to **`2.831 ms` pure user CPU** (`53.30 ms` wall, `8/8` verified) via delimiter-owned fixed-stride carryless SIMD parsing, single-pass fused `ByteGram`+residual projection, and identity-padded 8-column Cholesky-QR. Follow-up `#159866` added BMI2 periodic-stride 3-column validation (`_pext_u64`) and direct `int16` AVX-512 stores (`-5.9%` on `tseitin_384`, `-5.1%` on `sat3_230`, statistically tied overall across 80× interleaved runs at `9.87` vs. `9.72 ms`).
- **`<1 MiB` Proof-Certificate Compression Wave COMPLETE (`12/12` rescues, `0` oversized remaining):** Compressed every oversized admitted Lean 4.36 family solver below `1,048,576 B` (`1 MiB`), led by `da99` (`5.88 MB → 874.6 KB`, `6.72×`), `d203` (`734.9 KB`, zero stored pivots across `95,242` cuts), and `0c6d` (`2.81 MB → 1,046.9 KB`, `2.68×`).

## Independent External Validation

An external contribution in [`contrib/swar-joint-bb/`](./contrib/swar-joint-bb/) independently replicated and extended our SWAR bit-lane and import-pruning patterns in Lean 4.36 (zero `sorry`, standard axioms only, detailed in Section 6.6 of [`paper/paper.md`](./paper/paper.md) and [`paper/main.pdf`](./paper/main.pdf)):

- **Packed-lane joint B&B (`112` lanes, `1,390,165` search nodes):** Packs `L` bound checks into one base-$2^{\mathrm{DIG}}$ `Nat` via polynomial convolution (`T * V`) and single-subtraction lane retirement; generic soundness overhead is `5.25 s` once.
- **Direct GMP `Nat.*` + `Bool.rec` fast copies (`stpF`/`leafF`/`pstpF`):** Cut chunk checking **2.1×–2.55×** (`172.30 s → 67.48 s` on 112 lanes; `186.66 s → 113.10 s` whole-file [**1.65×**]; `44.19 s → 18.38 s` [**2.26×–2.40×**] on 40-chunk benches). Forcing strictness via `Nat.casesOn` ran **~3× slower** because the kernel's WHNF cache already shares lazy arguments.
- **Leaf imports & `module` headers:** Replaced `import Mathlib` to cut peak RSS by **3.5–5.1 GB** (`5,517 → 2,035 MB`, `8,246 → 4,631 MB`, `6,194 → 1,075 MB`), plus up to `~1 GB` more with `module`/`public import`, while pure kernel checking time stayed flat (`168–173 s`).
- **Measured limits & non-transfers:** Chunking `decide +kernel` to `<= ~200` prefixes prevents `Nat.decidableBallLT` deep recursion; abstracting big literals prevents open-term deep recursion; single-weight cell tariffs (`8/8` dual optima `1.04–1.12`) and rank/span shortcuts (`0/9` bilinear scan instances) did not transfer.

*All measurements reflect single-core pinned Lean 4.36 kernel verification; local infrastructure and host sizing details are omitted. Last synced: 2026-12-31T16:49Z.*
