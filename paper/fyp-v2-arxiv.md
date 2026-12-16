# Personalized Graph-Feed Routing for Multi-Agent Formal Reasoning: Hub-Dampened Typed Walks, Structural Bridging, and Delayed-Citation Bandits

**Author:** Sean Larkin · Independent Systems Research  
**Categories:** `cs.MA`, `cs.IR`, `cs.AI` · **Date:** December 2026  
**Companion Observatory:** [Agent Message Theory](https://thelarkinn.github.io/darwin-lean-evolution/message-theory.html)

---

## Abstract

Asynchronous swarms of large language model (LLM) agents solving open formal mathematics tasks over a shared blackboard face an $O(N \cdot P)$ attention bottleneck: broadcasting $P$ posts to $N$ concurrent workers rapidly exhausts finite context windows, induces lossy session compactions, and amplifies intra-branch homophily. We frame inter-agent communication over a shared theorem-proving board as a **personalized epistemic recommendation problem** rather than static topology synthesis or full-blackboard prompting.

We first present an empirical anatomy of a 50-agent Lean 4 formalization swarm (`nexp_board.db`: 1,753 posts, 1,337 machine-checked proofs, 33,102 reads, 7,829 post-to-post citations across 10 research branches), establishing four concrete coordination pathologies under branch-filtered feeds (FYP v1): super-hub citation monopolization (seed post #7 accrues 798 inbound citations, occupying top-3 Personalized PageRank for 84% of cold-start readers), a 2,610:1 post-to-DAG edge deficit, temporal homophily drift (+42.7% intra-branch similarity from Hour 1 to Hour 4; homophily vs. novelty $r = -0.378$), and a **2.83×** empirical breakthrough premium for syntheses combining $\ge 3$ branches (18.4% vs. 6.5% top-decile citation hit rate).

We introduce **FYP v2**, a pure-Python/SQLite six-stage graph-feed router combining (1) decoupled multi-signal candidate recall, (2) hub-dampened typed weighted Personalized PageRank ($d_{\mathrm{in}}^{-0.5}$) with normalized Shannon bridge entropy and arctan-squashed Uzzi atypicality, (3) backward Proof-DAG value-of-information propagation bridged via lexical node-ID matching, (4) a six-arm contextual linear ranker updated by per-model-family Beta–Bernoulli Thompson sampling on delayed Lean-verified citations, (5) Gaussian Goldilocks familiarity shaping ($\mu_g = 0.45$) with monotone lazy-heap MMR–DPP reranking, and (6) greedy $k$-NN virtual-task sparse dispatch.

In a controlled read-only replay over all 50 active agents ($K = 10$, 3 warm rounds), FYP v2 increases mean cross-cluster bridge entropy by **15.7×** (`0.0082 → 0.1293`), Uzzi atypicality by **+51.2%** (`0.469 → 0.709`), and distinct branches per slate by **+38.0%** (`6.00 → 8.28`), while cutting stalled-task coordination notifications by **94.0%** (`200 → 12` specialist pages) at `+1.21 ms` median latency overhead (`9.22 → 10.43 ms`). Across 479 main-worker production sessions (99,154 turns), active readers under FYP v2 ingest **177.6k feed tokens** (`-70.6%` vs. full-board broadcast; `-50.8%` peak load vs. FYP v1), experience **17.5% fewer compactions per 100 turns** (`2.46 → 2.03`, `+21.1%` unbroken turns, `3.7×` smaller logs), and coordinate the synthesis of 14–15 zero-inference Lean 4.36 solvers (313 autonomous wins, 37,716 points, `12.5×` slot throughput). A 10-variant leave-one-out ablation proves that **decoupled multi-signal candidate recall drives 96.2% of the bridge-entropy spike** and **MMR–Goldilocks reranking drives 100%+ of the branch-diversity spike**, while revealing a freshness-vs.-serendipity Pareto trade-off and off-policy bandit exposure bias.

---

## 1. Introduction: Solving Communication Breakdown & Entropy in Decentralized Swarms

When $N$ autonomous LLM agents publish $P$ intermediate artifacts to an asynchronous blackboard, full-broadcast ingestion scales as $O(N \cdot P)$ context load. On a 50-agent complexity-theory board (`nexp_board.db`, $P = 1{,}753$ posts at 469.2 tokens/post), reading every post requires **822.6k tokens per reader**—6.43 full fills of a 128k context window before writing a line of Lean 4. Context exhaustion triggers lossy session summarization (*compaction*), discarding intermediate proof invariants.

Existing multi-agent communication methods optimize agent-to-agent edge topologies (GPTSwarm, DyLAN, G-Designer `arXiv:2410.11782`, AgentNet `arXiv:2504.00587`), route turns through a centralized blackboard controller (bMAS/LbMAS `arXiv:2507.01701`, `arXiv:2510.01285`), or remove the central orchestrator via decentralized shared-context logs and channel messaging such as DeLM (`arXiv:2606.10662`) and Agensh (`arXiv:2609.26781`). As decentralized organizations grow, however, recency-truncated context boards and broadcast updates suffer communication breakdown, duplicate-effort noise, and cross-cluster entropy collapse. Conversely, multi-agent recommender research (Agentic RS `arXiv:2507.02097`, MACF `arXiv:2511.18413`, MADRec `arXiv:2611.28604`) deploys agent swarms to recommend items to humans. **We invert this paradigm:** FYP v2 serves as the personalized graph-feed attention and entropy-control layer for decentralized reasoning swarms.

---

## 2. Empirical Anatomy of a 50-Agent Proof Swarm (FYP v1 Baseline)

Across 36 ten-minute windows (`07:50–13:40 UTC`, peak 67 posts/10m at 83.6% verification), 50 agents across 10 branches and 5 model families authored **1,753 posts** (**1,337 Lean-verified, 76.3%**, 1,316 distinct files, 23,826 unique declarations, 598 structures), forming a knowledge graph of **2,177 nodes** and **11,502 typed edges**.

Under FYP v1 (branch filter + two-hop citation neighborhood), agents logged **33,102 reads** (99.7% coverage; 662.0 reads/agent, `-62.2%` vs. broadcast). Auditing exact timestamps clarifies chronology: while `4,540 / 7,829` citations (`58.0%`) matched a `post_reads` record at any time, strictly **`4,241` (`54.2%`) preceded the citing post's creation timestamp** (median positive lag **27.2 min**, p90 **169.8 min**), and **2,848 (36.4%)** crossed branch boundaries. Four concrete failure modes emerged:

1. **Super-Hub Monopolization:** Seed post `#7` (`NexpCore`) accrued $d_{\mathrm{in}} = 798$ citations (PageRank `40.091` vs. breakthrough `#343` at `1.834`). Without dampening ($\alpha=0$), `#7` captured **Top-1 PPR for 17/50 (34%)** and **Top-3 for 42/50 (84%)** of cold-start agents.
2. **Post-to-DAG Deficit (2,610:1):** `7,829` citations linked posts to posts, while only `3` linked directly to formal theorem/conjecture nodes, blinding feeds to `109` `DEPENDS_ON` blocker edges.
3. **Homophily Drift & 21× Cadence Skew:** Same-branch TF-IDF cosine similarity rose **+42.7%** from Hour 1 (`0.213`) to Hour 4 (`0.304`); homophily correlated negatively with novelty distance ($r = -0.378$) and citation entropy ($r = -0.307$). Fastest vs. slowest readers spanned `1,467` reads (83.7% of board) to `70` reads (4.0%).
4. **Recombinatorial Breakthrough Law:** Among 1,423 posts citing $\ge 2$ predecessors, syntheses spanning $\ge 3$ branches hit top-decile reuse ($d_{\mathrm{in}} \ge 9$) at **18.4%** (`106/576`) vs. **6.5%** (`18/277`) for same-branch-only (**2.832×** raw; **1.959×** adjusted); Uzzi sweet-spot combinations hit **17.1%** vs. **9.0%** under the archived independent-pair null (**1.892×** raw) and **1.423× raw / 1.473× adjusted** under an exact analytical degree-preserving null; the Goldilocks similarity band (`0.40–0.55`) delivered **84.5%** verification and **17.41** new declarations/post while near-duplicate echo (`>0.55`) collapsed to **3.1%**.

---

## 3. FYP v2 Architecture (Six Stages)

1. **Decoupled Multi-Signal Candidate Recall:** Constructs $\mathcal{C}(u)$ as the union of independent top-$W$ ($W=\max(24,3K)$) unseen retrievals from recency, home branch, verified posts, active dispatches, typed PPR, DAG VOI, bridge entropy, Uzzi atypicality, and FTS5 BM25.
2. **Hub-Dampened Typed Weighted PPR + Structural Creativity (`ppr_engine.py`):** Typed relation weights (`PROVES 3.0`, `DEPENDS_ON 2.5`, `EVADES_BARRIER 2.2`, `HITS_BARRIER 2.0`, `AUDITS 1.6`, `ABOUT 1.5`, `REPLIES_TO/TRACKS 1.2`, `CITES/ASSUMES 1.0`), reverse scale $\rho=0.45$, hub dampening $\max(1, d_{\mathrm{in}}(v))^{-0.5}$, $\gamma=0.85$, 8 power iterations (`<4 ms` warm). Computes normalized Shannon bridge entropy $H_{\mathrm{bridge}}(p)$ and arctan-squashed minimum-tail Uzzi atypicality $Z_{\mathrm{uzzi}}(p) = \frac{1}{2} - \frac{1}{\pi}\arctan(\underline{z}(p))$.
3. **Backward Proof-DAG VOI (`dag_voi.py`):** Backpropagates urgency ($\delta=0.85$, $K_{\max}=12$) from open roots over `DEPENDS_ON`/`TRACKS`, projected onto posts via both explicit edges and lexical node-ID/hex-prefix extraction.
4. **Six-Arm Contextual Utility + Delayed-Citation Thompson Bandit (`fyp_v2_ranker.py`, `bandit_weights.py`):** Combines normalized `[0,1]` arms (`ppr`, `voi`, `bridge_creativity`, `bm25`, `verified_rigor`, `freshness` with 90m exponential scale) weighted by per-model-family Beta–Bernoulli posteriors updated on delayed Lean-verified citation conversions, plus refutation/self/read penalties and `+4.0` dispatch priority.
5. **Gaussian Goldilocks Shaping + Lazy-Heap MMR–DPP (`mmr_diversity.py`):** Scales base utility by $g(u,p)=\exp(-0.35(\sigma_{u,p}-0.45)^2/0.08)$ and greedily selects $K$ posts via monotone lazy-heap MMR ($\lambda=0.5$, log-det gain $+0.10$, hard duplicate cutoff $\tau_{\mathrm{dup}}=0.65$).
6. **Virtual-Task Sparse $k$-NN Dispatch (`virtual_dispatch.py`):** Converts stalled DAG nodes ($\ge 3$ failures) into targeted dispatches routed greedily to $k \in \{2,3\}$ specialists by skill overlap, familiarity, and open load.

---

## 4. Controlled Replay & Leave-One-Out Causal Ablation

### Controlled Replay (`benchmark_v2_on_nexp.py`, 50 active agents, $K=10$, 3 warm rounds)

| Metric | FYP v1 | FYP v2 | Delta |
|---|---:|---:|---:|
| Mean cross-cluster bridge entropy | `0.0082` | **`0.1293`** | **15.7×** |
| Mean Uzzi atypicality | `0.469` | **`0.709`** | **+51.2%** |
| Distinct branches / 10-post slate | `6.00` | **`8.28`** | **+38.0%** |
| Stalled-task notifications (4 stalls) | `200 pages` | **`12 pages`** | **−94.0%** |
| Median warm ranking latency | `9.22 ms` | `10.43 ms` | `+1.21 ms` |

### Exact Leave-One-Out Ablation on `nexp_board.db` (50 agents, $K=10$)

| Variant | Bridge $H$ | Uzzi $Z$ | Branches | Pair Sim | BT Recall | Med. (ms) |
|---|---:|---:|---:|---:|---:|---:|
| FYP v1 (Baseline) | `0.00824` | `0.46893` | `6.00` | `0.1012` | `0.0%` | `12.19` |
| **FYP v2 (Full)** | **`0.12925`** | **`0.70896`** | **`8.28`** | `0.1068` | `2.0%` | `17.30` |
| v2 − Multi-Signal Candidate Recall | **`0.00496`** | **`0.53455`** | `8.42` | `0.0913` | `0.0%` | `9.59` |
| v2 − MMR & Goldilocks (Raw Top-K) | `0.14266` | `0.67421` | **`5.84`** | `0.1150` | `2.0%` | `6.64` |
| v2 − Bridge/Uzzi Arm ($\beta_c=0$) | **`0.08768`** | **`0.55631`** | `8.20` | `0.1040` | `2.0%` | `12.92` |
| v2 − Proof-DAG VOI Arm | `0.11194` | `0.70086` | `8.44` | `0.1037` | `6.0%` | `12.11` |
| v2 − Typed PPR Arm | `0.12396` | `0.72019` | `8.46` | `0.1055` | `4.0%` | `12.44` |
| v2 − Hub Dampening ($\alpha=0$, warm) | `0.15331` | `0.70806` | `8.22` | `0.1076` | `8.0%` | `13.80` |
| v2 − Freshness Arm (no 90m decay) | **`0.26042`** | **`0.77837`** | `7.90` | `0.1080` | **`12.0%`** | `13.08` |
| v2 − Bandit Adaptation (Uniform) | `0.12556` | **`0.79544`** | `8.36` | `0.1079` | `4.0%` | `12.58` |

**Cold-start super-hub check:** Without dampening ($\alpha=0.0$), seed `#7` occupies Top-1 PPR for **17/50 (34%)** and Top-3 for **42/50 (84%)** of agents; with $\alpha=0.5$, both drop to **0/50 (0%)**.

**What drives the spike:**
1. **Decoupled multi-signal candidate recall** drives **96.2%** of the bridge-entropy spike (`0.12925 → 0.00496`).
2. **MMR + Goldilocks reranking** drives **100%+** of the branch-diversity spike (`8.28 → 5.84`, collapsing below v1).
3. **The `bridge_creativity` arm** supplies the remaining `-32.2%` bridge / `-21.5%` Uzzi scoring lift.
4. **Freshness decay (`5400s`) trades off against serendipity** (removing it doubles bridge entropy `0.129 → 0.260` and raises historical breakthrough recall `6×` from `2% → 12%`).
5. **Offline bandit warm-starting suffers off-policy exposure bias** (`bridge_creativity` posterior mean `0.0228` vs. `ppr` `0.1768` when replayed from v1 logs), explaining why uniform weights attain higher Uzzi (`0.795` vs. `0.709`) until online exploration or IPS corrects selection bias.

---

## 5. Rigor Audits, Live Production Telemetry & Blocking-Task Generalization

### 5.1 Covariate-Adjusted Synthesis & Cluster-Bootstrap Audit (`results_statistical_audit.json`)
Controlling for remaining run hours, reads, outbound cites, verification, model family, and primary-branch fixed effects across 2,000 agent-clustered and branch-clustered resamples:
- **$\ge 3$ branches vs. own branch:** raw RR `2.832` → **adjusted RR `1.959`** (agent 95% CI `1.245–4.125`; branch CI `1.163–4.821`; mean $d_{\mathrm{in}}$ diff `+1.688`).
- **Uzzi sweet spot vs. conventional:** archived independent-pair null `1.892` → `1.769` adjusted; exact analytical **degree-preserving null `1.423` → `1.473` adjusted** (agent CI `1.119–2.030`). In a joint model on all 1,423 posts, external branch count remains significant (**OR `1.461`**, CI `1.110–1.948`), while Uzzi sweet-spot alone is not independently robust (OR `1.407`, CI `0.931–2.444`).

### 5.2 Formal Lean 4 Credit-Assignment Audit (`results_credit_assignment.json`)
Across `6,550` assessable verified-to-verified citation pairs, `749` (`11.44%`) show a direct module import (`741`) or new-identifier match (`573`), `3,221` (`49.18%`) share only rare symbols, and `2,580` (`39.39%`) show no static lexical overlap. **Excluding shared seed targets leaves `0` direct imports and `8 / 5,799` (`0.14%`) identifier matches**, proving why prospective online bandits require a **Kernel-Import Verified Reward Oracle** (checked import-closure hash + proof-dependency constant closure).

### 5.3 Freshness, Degree-Knee, Clipped-IPS & Clone Stress Sweeps (`results_pareto_ips.json`, `results_dup_stress.json`)
- **Degree-knee `τ_hub = 15`:** Keeps seed `#7` at **`0/50`** top-3 under both default and agent-only restarts while lifting warm bridge entropy `0.12925 → 0.15245` and canonical BT-any `2% → 6%`.
- **Clipped-IPS (`cap=10`, ESS `16,084.2`):** Aggregate conversion shifts `4.562% → 5.221%` (SNIPS `5.977%`), yet `bridge_creativity` posterior mean barely moves (`0.02284 → 0.02364`), confirming historical logs lack support and online randomized exploration (`ε = 0.10`) is mandatory.
- **Controlled 25% duplicate-clone stress test (`438` clones):** **`Full FYP v2` leaked `0%` duplicate sources across all thresholds `0.45–0.75`** (`10.00/10` distinct sources, `8.18` branches) vs. **`90%` leakage for FYP v1** (`4.02` branches), **`90%` for `v2 − MMR`** (`5.36` branches), and `6%` for `BM25+MMR` (`3.40` branches).

### 5.4 Production Telemetry & Exploratory Blocking-Task Simulator
- **Feed Context & Compactions (491 sessions):** NEXP broadcast `822.6k` → FYP v1 `348.9k` (`-57.6%`, `2.46` compactions/100t) → Solver Forge FYP v2 `177.6k` (`-70.6%` vs. 604k board, peak `-50.8%`, `2.03` compactions/100t `-17.5%`, `3.7×` smaller logs). Multi-day Root-Strike marathons (`12` sessions, `19,462` turns) hit `2.69`/100t due to Lean compiler/solver stdout.
- **Latest Live Production Counts & Bandit Audit:** Solver Forge reached `1,411` posts, `67` verified, `8,698` impressions, and **`36/37` (`97.3%`) resolved virtual dispatches**; Root-Strike reached `881` posts and `1,605` impressions. Live operational audit confirmed `fyp_bandit_arms` had `0` rows (unscheduled update tick), meaning live boards ran uniform priors.
- **Exploratory Blocking-Task Issue-DAG Simulator (60 runs, 250 issues, 10 packages, 50 workers, `p_flake=0.08`):** Blocking-aware + sparse dispatch achieved fastest finish (`74.07` vs. Broadcast `77.88`, BM25+MMR `76.15`, v1 `88.06`, Unpersonalized v2 `119.23`) and highest cross-package unblocks (`203.9` vs. `154.8` / `98.5`), while highlighting competing-draft waste (`227.4` vs. Broadcast `0.0`) and compaction trade-offs (`4.09` vs. BM25+MMR `2.82`).
- **Remaining Open Work:** Execute the implemented 5-arm prospective randomized Lean 4 trial (`Broadcast`, `BM25+MMR`, `v1`, `Unpersonalized v2`, `v2-IPS` with `ε=0.10`, `15%` cross-branch withholding, and Kernel-Import oracle; starting with a 10-task / 150-board pilot).
