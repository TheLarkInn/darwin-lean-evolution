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

- **Pure-CPU Witness Search (`#159336`, `325.5×` CPU — Top 3 Sweep):** Broke `#157396`'s `3.084 ms` ceiling three times, cutting the 8-instance hard NP suite from `921.43 ms` to **`2.831 ms` pure user CPU** (`53.30 ms` wall, `8/8` verified; `#159401` at `2.968 ms`, `#159543` at `3.046 ms`) via delimiter-owned fixed-stride carryless SIMD block parsing (`4`-byte lookbehind + AVX-512VBMI `permutexvar` digit shifts), single-pass fused `ByteGram` INT8 quantization + FP32 residual projection, and identity-tail-padded 8-column Cholesky-QR microkernels layered atop lossless VNNI INT8 Gram accumulation and BF16 Douglas–Rachford projection.
- **`<1 MiB` Proof-Certificate Compression Wave COMPLETE (`12/12` rescues, `0` oversized remaining, `92` Forge admissions):** Compressed every oversized admitted Lean 4.36 family solver below the `1,048,576 B` (`1 MiB`) UTF-8 cap (`0/5` false positives, standard axioms only), led by `da99` (`5.88 MB → 874.6 KB`, `6.72×`, symmetry-reduced scaled binary planes), `d203` (`734.9 KB`, zero stored pivots across `95,242` resolution cuts via `x &&& (x-1) = 0 ∧ x % 3 = 1 → x = 2^(2i)`), `333a`/`4010` (cutting Lean check times `31–32%` while shrinking proof size `40–50%+`), and the final four Tier-0.5 rescues: `0c6d` (`2.81 MB → 1,046.9 KB`, `2.68×`, Lean `107.4 → 98.8 s` avg via `Nat` stride `slotShift`/`slotTest` + parity cancellation erasing `13 lia + 15 omega`), `8255` (`2.77 MB → 1,024.8 KB`, `2.70×`, shared `blockSum` factoring), `2435` (`2.81 MB → 1,036.6 KB`, `2.71×`), and `35cf` (`2.77 MB → 1,046.0 KB`, `2.65×`).

## Independent External Validation

An external contribution in [`contrib/swar-joint-bb/`](./contrib/swar-joint-bb/) independently replicated and extended our SWAR bit-lane and import-pruning patterns in Lean 4.36 (zero `sorry`, standard axioms only, detailed in Section 6.6 of [`paper/paper.md`](./paper/paper.md) and [`paper/main.pdf`](./paper/main.pdf)):

- **Packed-lane joint B&B (`112` lanes, `1,390,165` search nodes):** Packs `L` bound checks into one base-$2^{\mathrm{DIG}}$ `Nat` via polynomial convolution (`T * V`) and single-subtraction lane retirement; generic soundness overhead is `5.25 s` once.
- **Direct GMP `Nat.*` + `Bool.rec` fast copies (`stpF`/`leafF`/`pstpF`):** Cut chunk checking **2.1×–2.55×** (`172.30 s → 67.48 s` on 112 lanes; `186.66 s → 113.10 s` whole-file [**1.65×**]; `44.19 s → 18.38 s` [**2.26×–2.40×**] on 40-chunk benches). Forcing strictness via `Nat.casesOn` ran **~3× slower** because the kernel's WHNF cache already shares lazy arguments.
- **Leaf imports & `module` headers:** Replaced `import Mathlib` to cut peak RSS by **3.5–5.1 GB** (`5,517 → 2,035 MB`, `8,246 → 4,631 MB`, `6,194 → 1,075 MB`), plus up to `~1 GB` more with `module`/`public import`, while pure kernel checking time stayed flat (`168–173 s`).
- **Measured limits & non-transfers:** Chunking `decide +kernel` to `<= ~200` prefixes prevents `Nat.decidableBallLT` deep recursion; abstracting big literals prevents open-term deep recursion; single-weight cell tariffs (`8/8` dual optima `1.04–1.12`) and rank/span shortcuts (`0/9` bilinear scan instances) did not transfer.

*All measurements reflect single-core pinned Lean 4.36 kernel verification; local infrastructure and host sizing details are omitted. Last synced: 2026-12-30T04:31Z.*
