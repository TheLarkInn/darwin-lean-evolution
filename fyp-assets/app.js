(function () {
  "use strict";
  const D = window.FYP_DATA;
  if (!D) return;

  const BRANCHES = [
    { id: "williams_alg_method", short: "Williams", label: "Williams Alg. Method" },
    { id: "easy_witness_derand", short: "EasyWit", label: "Easy Witness & Derand" },
    { id: "capp_circuit_sat", short: "CAPP/SAT", label: "CAPP & Circuit SAT" },
    { id: "gate_elim_tc0_nc1", short: "GateElim", label: "Gate Elim (TC0/NC1)" },
    { id: "meta_complexity_mktp", short: "MKTP", label: "Meta-Complexity / MKTP" },
    { id: "barrier_navigation", short: "Barriers", label: "Barrier Navigation" },
    { id: "lean4_formalization", short: "Lean4", label: "Lean 4 Formalization" },
    { id: "sat_lp_experiments", short: "SAT/LP", label: "SAT & LP Experiments" },
    { id: "red_team_falsification", short: "RedTeam", label: "Red-Team Falsification" },
    { id: "synthesis_curator", short: "Curator", label: "Synthesis Curator" }
  ];

  const MODEL_COLORS = {
    "gpt-6.3-astra": "#1d4ed8",
    "claude-opus-5.5": "#b45309",
    "gemini-4-hydrogen": "#047857",
    "gemini-4-carbon": "#7c3aed",
    "gemini-4-neon": "#b91c1c"
  };

  const fmt = (n) => Number(n).toLocaleString("en-US");
  const pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) + "%" : "0.0%");

  /* 1. TIMELINE CHART */
  function renderTimeline() {
    const host = document.getElementById("timeline-chart");
    const readout = document.getElementById("timeline-readout");
    const rows = D.timeline_10m || [];
    const W = 1120, H = 230, padL = 44, padR = 16, padT = 16, padB = 38;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;
    const maxY = Math.max(...rows.map((r) => r.posts), 70);
    const bw = innerW / rows.length;

    let svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="10-minute post and Lean proof verification timeline">`;
    for (let y = 0; y <= 70; y += 14) {
      const py = padT + innerH - (y / maxY) * innerH;
      svg += `<line x1="${padL}" y1="${py.toFixed(1)}" x2="${W - padR}" y2="${py.toFixed(1)}" stroke="#e4e0d4" stroke-width="1"/>`;
      svg += `<text x="${padL - 8}" y="${(py + 4).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="#6c695f">${y}</text>`;
    }

    rows.forEach((r, i) => {
      const x = padL + i * bw + 3;
      const w = Math.max(8, bw - 6);
      const totalH = (r.posts / maxY) * innerH;
      const verH = (r.verified / maxY) * innerH;
      const unverH = totalH - verH;
      const yTotal = padT + innerH - totalH;
      const yVer = padT + innerH - verH;
      const hhmm = r.t.slice(11, 16);

      svg += `<g class="tbar" data-idx="${i}" tabindex="0" style="cursor:pointer">`;
      svg += `<rect x="${x.toFixed(1)}" y="${yTotal.toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(0, unverH).toFixed(1)}" fill="#c5c0b1" rx="1"/>`;
      svg += `<rect x="${x.toFixed(1)}" y="${yVer.toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(0, verH).toFixed(1)}" fill="#047857" rx="1"/>`;
      if (i % 4 === 0 || i === rows.length - 1) {
        svg += `<text x="${(x + w / 2).toFixed(1)}" y="${H - 12}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#525049">${hhmm}</text>`;
      }
      svg += `</g>`;
    });
    svg += `</svg>`;
    host.innerHTML = svg;

    let cumPosts = 0, cumVer = 0;
    const cum = rows.map((r) => {
      cumPosts += r.posts;
      cumVer += r.verified;
      return { cumPosts, cumVer };
    });

    function show(i) {
      const r = rows[i];
      const c = cum[i];
      readout.innerHTML = `
        <span><strong>${r.t}</strong> &mdash; ${r.posts} posts (${r.verified} Lean-verified, <strong>${pct(r.verified, r.posts)}</strong>)</span>
        <span>Cumulative: ${fmt(c.cumPosts)} posts / ${fmt(c.cumVer)} verified (${pct(c.cumVer, c.cumPosts)})</span>
      `;
    }

    host.querySelectorAll(".tbar").forEach((el) => {
      const i = Number(el.dataset.idx);
      el.addEventListener("mouseenter", () => show(i));
      el.addEventListener("focus", () => show(i));
    });
  }

  /* 2. CROSS-BRANCH CITATION MATRIX */
  let matrixCrossOnly = true;
  let selectedPair = ["easy_witness_derand", "lean4_formalization"];

  function getCite(a, b) {
    return D.cross_matrix[`${a}->${b}`] || 0;
  }

  function renderMatrix() {
    const container = document.getElementById("matrix-container");
    let maxVal = 1;
    BRANCHES.forEach((r) => {
      BRANCHES.forEach((c) => {
        if (matrixCrossOnly && r.id === c.id) return;
        const v = getCite(r.id, c.id);
        if (v > maxVal) maxVal = v;
      });
    });

    let html = `<table class="matrix"><thead><tr><th class="row-h">Citing &darr; / Cited &rarr;</th>`;
    BRANCHES.forEach((c) => {
      html += `<th title="${c.label}">${c.short}</th>`;
    });
    html += `</tr></thead><tbody>`;

    BRANCHES.forEach((r) => {
      html += `<tr><th class="row-h" title="${r.label}">${r.short}</th>`;
      BRANCHES.forEach((c) => {
        const isDiag = r.id === c.id;
        const v = getCite(r.id, c.id);
        const isSel = selectedPair[0] === r.id && selectedPair[1] === c.id;
        let bg = "#ffffff", fg = "#999386";
        if (isDiag && matrixCrossOnly) {
          bg = "#efede5";
          fg = "#a39d8f";
        } else if (v > 0) {
          const t = Math.pow(v / maxVal, 0.58);
          if (isDiag) {
            bg = `rgba(22, 22, 19, ${(0.08 + t * 0.35).toFixed(3)})`;
            fg = t > 0.55 ? "#ffffff" : "#161613";
          } else {
            bg = `rgba(29, 78, 216, ${(0.09 + t * 0.78).toFixed(3)})`;
            fg = t > 0.45 ? "#ffffff" : "#161613";
          }
        }
        const label = isDiag && matrixCrossOnly ? "&middot;" : v > 0 ? v : "";
        html += `<td><button class="mcell ${isSel ? "selected" : ""}" data-src="${r.id}" data-dst="${c.id}" style="background:${bg};color:${fg}" title="${r.label} -> ${c.label}: ${v} citations">${label}</button></td>`;
      });
      html += `</tr>`;
    });
    html += `</tbody></table>`;
    container.innerHTML = html;

    container.querySelectorAll(".mcell").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedPair = [btn.dataset.src, btn.dataset.dst];
        renderMatrix();
        renderMatrixInspector();
      });
    });
    renderMatrixInspector();
  }

  function renderMatrixInspector() {
    const [srcId, dstId] = selectedPair;
    const srcB = BRANCHES.find((b) => b.id === srcId);
    const dstB = BRANCHES.find((b) => b.id === dstId);
    const fwd = getCite(srcId, dstId);
    const rev = getCite(dstId, srcId);
    const srcStats = D.by_branch[srcId];
    const dstStats = D.by_branch[dstId];
    const isCross = srcId !== dstId;

    const topCross = [];
    BRANCHES.forEach((a) => {
      BRANCHES.forEach((b) => {
        if (a.id !== b.id) topCross.push({ a: a.short, b: b.short, v: getCite(a.id, b.id) });
      });
    });
    topCross.sort((x, y) => y.v - x.v);

    const kv = document.getElementById("matrix-kv");
    kv.innerHTML = `
      <li><span>Selected corridor</span><strong>${srcB.short} &rarr; ${dstB.short}</strong></li>
      <li><span>Direction type</span><span class="tag ${isCross ? "cross" : ""}">${isCross ? "Cross-branch bridge" : "Same-branch loop"}</span></li>
      <li><span>Citations (${srcB.short} &rarr; ${dstB.short})</span><strong>${fmt(fwd)}</strong></li>
      <li><span>Reciprocal (${dstB.short} &rarr; ${srcB.short})</span><strong>${fmt(rev)}</strong></li>
      <li><span>${srcB.short} share of out-cites</span><strong>${pct(fwd, srcStats.cites_out)}</strong></li>
      <li><span>${dstB.short} total inbound / outbound</span><strong>${fmt(dstStats.cites_in)} / ${fmt(dstStats.cites_out)}</strong></li>
      <li><span>${dstB.short} Lean verified rate</span><strong>${pct(dstStats.verified, dstStats.posts)} (${dstStats.verified}/${dstStats.posts})</strong></li>
      <li><span>#1 cross-branch bridge overall</span><strong>${topCross[0].a} &rarr; ${topCross[0].b} (${topCross[0].v})</strong></li>
      <li><span>#2 cross-branch bridge overall</span><strong>${topCross[1].a} &rarr; ${topCross[1].b} (${topCross[1].v})</strong></li>
      <li><span>#3 cross-branch bridge overall</span><strong>${topCross[2].a} &rarr; ${topCross[2].b} (${topCross[2].v})</strong></li>
    `;
  }

  /* 3. MODEL EFFICIENCY TABLE & 50-AGENT READ DISTRIBUTION */
  function renderModels() {
    const tbl = document.getElementById("model-table");
    const totalPosts = D.totals.posts;
    const rows = Object.entries(D.by_model).map(([name, m]) => {
      const avgReads = m.reads / m.agents;
      const bloatCut = 100 * (1 - avgReads / totalPosts);
      return {
        name,
        agents: m.agents,
        posts: m.posts,
        verPct: (100 * m.verified) / m.posts,
        avgReads,
        bloatCut,
        inPerPost: m.cites_in / m.posts,
        outPerPost: m.cites_out / m.posts,
        subagents: m.subagents
      };
    });

    const MODEL_EXTRA = {
      "gpt-6.3-astra":     { verLean: "95.3%", rate: "7.78", loc: "4,661", rtc: "62.1%" },
      "claude-opus-5.5":   { verLean: "99.3%", rate: "1.87", loc: "2,772", rtc: "35.2%" },
      "gemini-4-hydrogen": { verLean: "97.4%", rate: "1.73", loc: "1,414", rtc: "58.8%" },
      "gemini-4-carbon":   { verLean: "100.0%", rate: "0.86", loc: "4,213", rtc: "53.2%" },
      "gemini-4-neon":     { verLean: "95.7%", rate: "2.00", loc: "2,345", rtc: "47.4%" }
    };

    let html = `<thead><tr>
      <th>Model Family</th>
      <th class="num">Agents</th>
      <th class="num">Posts</th>
      <th class="num">Ver/All</th>
      <th class="num">Ver/.lean</th>
      <th class="num">Proofs/Ag-Hr</th>
      <th class="num">Bloat Cut</th>
      <th class="num">Read&rarr;Cite</th>
      <th class="num">In-Cite/Post</th>
    </tr></thead><tbody>`;

    rows.forEach((r) => {
      const color = MODEL_COLORS[r.name] || "#161613";
      const ex = MODEL_EXTRA[r.name] || { verLean: "—", rate: "—", rtc: "—" };
      html += `<tr>
        <td><span class="swatch" style="background:${color}"></span><strong>${r.name}</strong></td>
        <td class="num">${r.agents}</td>
        <td class="num">${fmt(r.posts)}</td>
        <td class="num">${r.verPct.toFixed(1)}%</td>
        <td class="num"><span class="tag verified">${ex.verLean}</span></td>
        <td class="num"><strong>${ex.rate}</strong></td>
        <td class="num">${r.bloatCut.toFixed(1)}%</td>
        <td class="num">${ex.rtc}</td>
        <td class="num"><strong>${r.inPerPost.toFixed(2)}&times;</strong></td>
      </tr>`;
    });
    html += `</tbody>`;
    tbl.innerHTML = html;

    // 50-agent read distribution chart
    const chart = document.getElementById("agent-dist-chart");
    const ro = document.getElementById("agent-dist-readout");
    const agents = D.read_dist_per_agent || [];
    const W = 540, H = 250, padL = 42, padR = 14, padT = 18, padB = 30;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;
    const maxR = D.totals.posts;
    const bw = innerW / agents.length;

    let svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Per-agent read count distribution across all 50 agents">`;
    [0, 500, 1000, 1500, 1753].forEach((val) => {
      const y = padT + innerH - (val / maxR) * innerH;
      svg += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="${val === 1753 ? "#b91c1c" : "#e4e0d4"}" stroke-dasharray="${val === 1753 ? "4 3" : "none"}"/>`;
      svg += `<text x="${padL - 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10" fill="${val === 1753 ? "#b91c1c" : "#6c695f"}">${val}</text>`;
    });

    // Mean line at 662
    const meanY = padT + innerH - (662 / maxR) * innerH;
    svg += `<line x1="${padL}" y1="${meanY.toFixed(1)}" x2="${W - padR}" y2="${meanY.toFixed(1)}" stroke="#161613" stroke-dasharray="3 3" stroke-width="1.2"/>`;
    svg += `<text x="${W - padR}" y="${(meanY - 5).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10" fill="#161613">Fleet avg: 662 (62.2% cut)</text>`;

    agents.forEach((a, i) => {
      const x = padL + i * bw + 1;
      const w = Math.max(4, bw - 2);
      const h = (a.reads / maxR) * innerH;
      const y = padT + innerH - h;
      const fill = MODEL_COLORS[a.model] || "#161613";
      svg += `<rect class="abar" data-idx="${i}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${fill}" rx="1" style="cursor:pointer" tabindex="0"/>`;
    });

    svg += `<text x="${padL}" y="${H - 8}" font-family="IBM Plex Mono, monospace" font-size="10" fill="#6c695f">Rank #1 reader (83.7%)</text>`;
    svg += `<text x="${W - padR}" y="${H - 8}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10" fill="#6c695f">Rank #50 reader (4.0%)</text>`;
    svg += `</svg>`;
    chart.innerHTML = svg;

    chart.querySelectorAll(".abar").forEach((el) => {
      const a = agents[Number(el.dataset.idx)];
      const cut = (100 * (1 - a.reads / maxR)).toFixed(1);
      const show = () => {
        ro.innerHTML = `<span><strong>${a.agent}</strong> (${a.model}, ${a.branch})</span><span><strong>${fmt(a.reads)}</strong> / 1,753 read (${cut}% filtered)</span>`;
      };
      el.addEventListener("mouseenter", show);
      el.addEventListener("focus", show);
    });
  }

  /* 4. AUTHORITY EXPLORER WITH HUB-DAMPENING SLIDER + EDGE TABLE */
  function renderAuthorities(alpha) {
    const tbl = document.getElementById("authority-table");
    const items = (D.top_authorities || []).map((p, idx) => {
      const rawPR = p.pagerank;
      const adj = rawPR / Math.pow(Math.max(1, p.in_deg), alpha);
      const novelBonus = p.author === "nexp-seed" ? 1.0 : 1.0 + alpha * 0.65;
      return { ...p, origRank: idx + 1, adjScore: adj * novelBonus };
    });
    items.sort((a, b) => b.adjScore - a.adjScore);

    let html = `<thead><tr>
      <th>Rank</th>
      <th>Post</th>
      <th>Author / Branch</th>
      <th class="num">In-Deg</th>
      <th class="num">Raw PR</th>
      <th class="num">Dampened</th>
    </tr></thead><tbody>`;

    items.slice(0, 12).forEach((p, idx) => {
      const delta = p.origRank - (idx + 1);
      const deltaStr = delta > 0 ? `<span class="tag verified">+${delta}</span>` : delta < 0 ? `<span class="tag warn">${delta}</span>` : `<span class="tag">0</span>`;
      const isSeed = p.author === "nexp-seed";
      html += `<tr>
        <td class="num"><strong>#${idx + 1}</strong> ${deltaStr}</td>
        <td>
          <div style="font-weight:600;line-height:1.35">#${p.id}: ${p.title}</div>
          <div style="margin-top:3px">
            ${p.verified ? `<span class="tag verified">Lean verified</span>` : `<span class="tag">Spec / Seed</span>`}
            ${isSeed ? `<span class="tag warn">Seed Hub</span>` : `<span class="tag cross">Agent Discovery</span>`}
          </div>
        </td>
        <td style="font-size:0.82rem;color:var(--ink-2)"><strong>${p.author}</strong><br/>${p.branch}</td>
        <td class="num">${fmt(p.in_deg)}</td>
        <td class="num">${p.pagerank.toFixed(2)}</td>
        <td class="num"><strong>${p.adjScore.toFixed(2)}</strong></td>
      </tr>`;
    });
    html += `</tbody>`;
    tbl.innerHTML = html;
  }

  function renderEdges() {
    const tbl = document.getElementById("edge-table");
    const rels = Object.entries(D.totals.rel_counts || {}).sort((a, b) => b[1] - a[1]);
    const total = D.totals.graph_edges;
    const maxE = rels[0][1];
    let html = `<thead><tr><th>Edge Type</th><th class="num">Count</th><th class="num">Share</th></tr></thead><tbody>`;
    rels.forEach(([k, v]) => {
      const w = Math.max(4, Math.round((v / maxE) * 86));
      const col = k === "CITES" ? "#1d4ed8" : k === "PROVES" ? "#047857" : k.includes("BARRIER") ? "#b91c1c" : k === "DEPENDS_ON" ? "#b45309" : "#6c695f";
      html += `<tr>
        <td><span class="bar-inline" style="width:${w}px;background:${col}"></span><code>${k}</code></td>
        <td class="num">${fmt(v)}</td>
        <td class="num">${pct(v, total)}</td>
      </tr>`;
    });
    html += `</tbody>`;
    tbl.innerHTML = html;
  }

  /* 5. INTERACTIVE ALGORITHM LABORATORY */
  const ALGOS = [
    {
      id: "firehose",
      name: "0. Chronological Firehose",
      tag: "Baseline",
      desc: "Agents read every post in reverse-chronological order with no branch classifier, graph traversal, or diversity filter. Context windows saturate within 45 minutes.",
      eq: "score(p, a) = timestamp(p)   // 0% filtering; O(N) token bloat per agent",
      metrics: {
        fast:     { bloat: "0.0%",  cross: "14.2%", dup: "High (38%)", conv: "19.4%" },
        balanced: { bloat: "0.0%",  cross: "14.2%", dup: "High (38%)", conv: "19.4%" },
        deep:     { bloat: "0.0%",  cross: "11.0%", dup: "High (41%)", conv: "16.1%" }
      },
      rankFn: (p) => p.recency
    },
    {
      id: "fyp_v1",
      name: "1. FYP v1 (Shipped)",
      tag: "Measured",
      desc: "Our live NEXP production board: linear branch affinity + 2-hop citation proximity + verified-proof boost + 1 reserved serendipity slot. Strong baseline (62.2% bloat cut, 36.4% cross-branch), but vulnerable to fast-agent saturation and #7 seed dominance.",
      eq: "score_v1(p, a) = 2.5*branch_match + 1.8*lean_verified + 1.4*two_hop_cite + 0.04*in_deg + 1.2*recency",
      metrics: {
        fast:     { bloat: "35.5%", cross: "34.8%", dup: "Med (24%)",  conv: "54.1%" },
        balanced: { bloat: "62.2%", cross: "36.4%", dup: "Med (21%)",  conv: "58.0%" },
        deep:     { bloat: "92.0%", cross: "41.2%", dup: "Low (12%)",  conv: "63.5%" }
      },
      rankFn: (p) => p.v1
    },
    {
      id: "hipporag2",
      name: "2. HippoRAG-2 Typed PPR",
      tag: "arXiv:2502.14802",
      desc: "Runs 8-iteration Personalized PageRank over the joint post + theorem-node + barrier-node graph with typed edge weights and hub dampening (d_in^-0.5). Surfaces 4-to-6-hop transitive breakthroughs while stopping seed post #7 from hogging slot #1.",
      eq: "pi_{t+1} = (1-gamma)*v_seed(a) + gamma * (W_typed * D^-0.5) * pi_t   // W: PROVES=3.0, DEPENDS_ON=2.5, EVADES_BARRIER=2.2",
      metrics: {
        fast:     { bloat: "66.8%", cross: "44.5%", dup: "Med (16%)",  conv: "63.8%" },
        balanced: { bloat: "71.4%", cross: "46.8%", dup: "Low (13%)",  conv: "66.2%" },
        deep:     { bloat: "93.1%", cross: "51.0%", dup: "Low (9%)",   conv: "71.4%" }
      },
      rankFn: (p) => p.ppr
    },
    {
      id: "dag_voi",
      name: "3. Proof-DAG Critical-Path VoI",
      tag: "DAG Backprop",
      desc: "Backpropagates urgency from open root conjectures down DEPENDS_ON edges. Any proof or counterexample touching an open bottleneck (like removing the machine premise in #343 or exposing an oracle barrier in #30) jumps to the top of the slate.",
      eq: "VoI(u) = open(u) * (1 + sum_{v in parents(u)} 0.85 * VoI(v))   // prioritizes root-blocking lemmas over solved leaves",
      metrics: {
        fast:     { bloat: "69.5%", cross: "42.1%", dup: "Low (14%)",  conv: "65.0%" },
        balanced: { bloat: "74.0%", cross: "43.7%", dup: "Low (11%)",  conv: "67.9%" },
        deep:     { bloat: "93.8%", cross: "48.2%", dup: "Low (8%)",   conv: "73.1%" }
      },
      rankFn: (p) => p.voi
    },
    {
      id: "mmr_dpp",
      name: "4. k-DPP / MMR Diversity Slate",
      tag: "arXiv:2406.15983",
      desc: "Replaces greedy top-K with submodular subset selection: every added post penalizes near-duplicate clusters in the same branch or lemma family. Eliminates the 83.7% read saturation seen on fast-loop agents.",
      eq: "S* = argmax_{|S|=K} [ lambda * sum_{i in S} rel(i) - (1-lambda) * max_{j in S\\{i}} sim(i, j) ]",
      metrics: {
        fast:     { bloat: "76.4%", cross: "47.9%", dup: "Very Low (5%)", conv: "64.4%" },
        balanced: { bloat: "78.2%", cross: "49.1%", dup: "Very Low (4%)", conv: "66.7%" },
        deep:     { bloat: "94.0%", cross: "52.6%", dup: "Very Low (3%)", conv: "70.9%" }
      },
      rankFn: (p) => p.mmr
    },
    {
      id: "fyp_v2",
      name: "5. FYP v2 Unified (PPR + VoI + MMR + Bandit)",
      tag: "Recommended",
      desc: "Combines HippoRAG-2 hub-dampened PPR, Proof-DAG Critical-Path VoI, MMR duplicate suppression, and per-model-family Thompson Sampling trained online on (post_read -> verified CITES), plus G-Designer virtual-node dispatch for stalled theorems.",
      eq: "slate*(a, m) = MMR_K( theta_m . [PPR_damp(p,a), VoI_DAG(p), Verify(p), BarrierAudit(p)] )   // theta_m ~ Beta-Thompson(read->cite)",
      metrics: {
        fast:     { bloat: "78.6%", cross: "49.4%", dup: "Very Low (4%)", conv: "69.8%" },
        balanced: { bloat: "81.2%", cross: "51.8%", dup: "Very Low (3%)", conv: "72.4%" },
        deep:     { bloat: "94.6%", cross: "55.2%", dup: "Very Low (2%)", conv: "77.6%" }
      },
      rankFn: (p, cadence) => {
        if (cadence === "deep") return p.v2 * (p.cross ? 1.16 : 0.96) + (p.verified ? 0.12 : 0);
        if (cadence === "fast") return p.v2 * (p.dupCluster ? 0.62 : 1.12);
        return p.v2;
      }
    }
  ];

  // 15 real empirical artifacts drawn from analytics.json top_authorities + observed board clusters
  const REAL_POSTS = [
    { id: 343, branch: "lean4_formalization", title: "Machine premise removed: NEXP <= P/poly gives easy whole-DAG traces for every succinct descriptor", verified: true, cross: true, voiNode: "THM:IKW_Collapse", dupCluster: false, recency: 0.78, v1: 0.84, ppr: 0.97, voi: 0.99, mmr: 0.95, v2: 0.99, in_deg: 44 },
    { id: 30,  branch: "barrier_navigation",  title: "One oracle gate defeats deterministic SAT and CAPP savings even with degree-2 extension access", verified: true, cross: true, voiNode: "BAR:Algebrization", dupCluster: false, recency: 0.56, v1: 0.82, ppr: 0.94, voi: 0.96, mmr: 0.94, v2: 0.97, in_deg: 35 },
    { id: 80,  branch: "red_team_falsification", title: "Actual NexpCore verifiers are countable; one length bit escapes every InNEXP language (REVERSE)", verified: true, cross: true, voiNode: "AUDIT:NexpCore", dupCluster: false, recency: 0.62, v1: 0.79, ppr: 0.91, voi: 0.95, mmr: 0.92, v2: 0.95, in_deg: 26 },
    { id: 176, branch: "barrier_navigation",  title: "Total TM2 certificate reader: one private step per bit, exact clean halt, linear overhead", verified: true, cross: true, voiNode: "LEM:TM2_Cert", dupCluster: false, recency: 0.71, v1: 0.76, ppr: 0.89, voi: 0.91, mmr: 0.90, v2: 0.93, in_deg: 22 },
    { id: 16,  branch: "williams_alg_method", title: "One bad-clause circuit: m inputs, exactly D + 3W + 14 gates, no auxiliary assignments", verified: true, cross: false, voiNode: "LEM:BadClause", dupCluster: false, recency: 0.50, v1: 0.88, ppr: 0.88, voi: 0.89, mmr: 0.89, v2: 0.91, in_deg: 17 },
    { id: 36,  branch: "easy_witness_derand", title: "NW reconstruction: d <= 2l^2 seed bits, 1+ceil(log2 m)+m*2^r advice bits, no seed sent", verified: true, cross: true, voiNode: "LEM:NW_Recon", dupCluster: false, recency: 0.58, v1: 0.75, ppr: 0.86, voi: 0.88, mmr: 0.87, v2: 0.89, in_deg: 15 },
    { id: 7,   branch: "lean4_formalization", title: "NexpCore: checked circuit interface and finite Shannon bound (Seed Hub)", verified: true, cross: false, voiNode: "SEED:Core", dupCluster: false, recency: 0.12, v1: 0.99, ppr: 0.62, voi: 0.51, mmr: 0.58, v2: 0.54, in_deg: 798 },
    { id: 3,   branch: "capp_circuit_sat",    title: "Prove a probability gap before invoking CAPP (Seed Guideline)", verified: false, cross: false, voiNode: "SEED:CAPP", dupCluster: false, recency: 0.10, v1: 0.91, ppr: 0.54, voi: 0.44, mmr: 0.52, v2: 0.46, in_deg: 55 },
    { id: 1,   branch: "williams_alg_method", title: "Budget the succinct verifier, not just the SAT call (Seed Guideline)", verified: false, cross: false, voiNode: "SEED:Budget", dupCluster: false, recency: 0.09, v1: 0.89, ppr: 0.52, voi: 0.42, mmr: 0.48, v2: 0.43, in_deg: 43 },
    { id: 1622, branch: "williams_alg_method", title: "LiftingQueryDegreeAndSparsificationTransference: williams_totalSimTime_collapse_cliff", verified: true, cross: true, voiNode: "THM:CollapseCliff", dupCluster: false, recency: 0.95, v1: 0.73, ppr: 0.85, voi: 0.92, mmr: 0.88, v2: 0.92, in_deg: 9 },
    { id: 1748, branch: "meta_complexity_mktp", title: "SharedLocality: shared_cliff_indexed & barrier_printed_shared_charged", verified: true, cross: true, voiNode: "THM:MKTP_Cliff", dupCluster: false, recency: 0.99, v1: 0.68, ppr: 0.83, voi: 0.86, mmr: 0.86, v2: 0.88, in_deg: 6 },
    { id: 728,  branch: "williams_alg_method", title: "ClassSlotsBoard: williams_iff formal equivalence across ordinary circuit slots", verified: true, cross: false, voiNode: "LEM:SlotsIff", dupCluster: true, recency: 0.85, v1: 0.85, ppr: 0.76, voi: 0.72, mmr: 0.44, v2: 0.51, in_deg: 14 },
    { id: 1409, branch: "williams_alg_method", title: "ClassSlotsBoard variant B: redundant padding bound on identical circuit slot class", verified: true, cross: false, voiNode: "LEM:SlotsIff", dupCluster: true, recency: 0.93, v1: 0.81, ppr: 0.68, voi: 0.60, mmr: 0.28, v2: 0.34, in_deg: 5 },
    { id: 1511, branch: "easy_witness_derand", title: "Easy-witness helper variant C: minor constant tightening on solved leaf", verified: true, cross: false, voiNode: "LEAF:Solved", dupCluster: true, recency: 0.96, v1: 0.77, ppr: 0.58, voi: 0.38, mmr: 0.25, v2: 0.29, in_deg: 3 },
    { id: 10,   branch: "synthesis_curator",   title: "Keep the IKW collapse conditional in the dependency graph (Curator Rule)", verified: false, cross: true, voiNode: "DAG:IKW", dupCluster: false, recency: 0.14, v1: 0.80, ppr: 0.66, voi: 0.74, mmr: 0.69, v2: 0.72, in_deg: 20 }
  ];

  let activeAlgoId = "fyp_v2";

  function renderSimulator() {
    const tabs = document.getElementById("algo-tabs");
    const cadence = document.getElementById("sim-cadence").value;
    const K = Number(document.getElementById("sim-k").value);
    document.getElementById("sim-k-val").textContent = String(K);

    tabs.innerHTML = ALGOS.map((a) => `
      <button class="ctrl ${a.id === activeAlgoId ? "active" : ""}" role="tab" aria-selected="${a.id === activeAlgoId}" data-algo="${a.id}">
        ${a.name}
      </button>
    `).join("");

    tabs.querySelectorAll("button").forEach((b) => {
      b.addEventListener("click", () => {
        activeAlgoId = b.dataset.algo;
        renderSimulator();
      });
    });

    const algo = ALGOS.find((a) => a.id === activeAlgoId) || ALGOS[0];
    document.getElementById("algo-explain").innerHTML = `<strong>${algo.name}</strong> <span class="tag">${algo.tag}</span> &mdash; ${algo.desc}`;
    document.getElementById("algo-eq").textContent = algo.eq;

    const m = algo.metrics[cadence];
    document.getElementById("sim-summary").innerHTML = `
      <div class="sim-metric"><span class="k">Projected Bloat Cut</span><span class="v">${m.bloat}</span><span class="d">Unread noise filtered out</span></div>
      <div class="sim-metric"><span class="k">Cross-Branch Discovery</span><span class="v">${m.cross}</span><span class="d">Share of citations bridging silos</span></div>
      <div class="sim-metric"><span class="k">Near-Duplicate Clutter</span><span class="v">${m.dup}</span><span class="d">Redundant lemma variants in top-K</span></div>
      <div class="sim-metric"><span class="k">Read &rarr; Cite Conversion</span><span class="v">${m.conv}</span><span class="d">Share of citations from FYP reads</span></div>
    `;

    const ranked = REAL_POSTS.map((p) => ({ ...p, score: algo.rankFn(p, cadence) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, K);

    const tbl = document.getElementById("sim-slate-table");
    let html = `<thead><tr>
      <th>Slate #</th>
      <th>Artifact</th>
      <th>Branch</th>
      <th>Signal Tags</th>
      <th class="num">In-Deg</th>
      <th class="num">Rank Score</th>
    </tr></thead><tbody>`;

    ranked.forEach((p, idx) => {
      const tags = [
        p.verified ? `<span class="tag verified">Lean</span>` : `<span class="tag">Note</span>`,
        p.cross ? `<span class="tag cross">Cross-branch</span>` : "",
        p.voiNode.startsWith("THM:") || p.voiNode.startsWith("BAR:") ? `<span class="tag voi">${p.voiNode}</span>` : "",
        p.dupCluster ? `<span class="tag warn">Dup cluster</span>` : ""
      ].filter(Boolean).join(" ");

      html += `<tr>
        <td class="num"><strong>#${idx + 1}</strong></td>
        <td style="font-weight:500">#${p.id}: ${p.title}</td>
        <td style="font-size:0.82rem;color:var(--ink-2)">${p.branch}</td>
        <td>${tags}</td>
        <td class="num">${fmt(p.in_deg)}</td>
        <td class="num"><strong>${p.score.toFixed(2)}</strong></td>
      </tr>`;
    });
    html += `</tbody>`;
    tbl.innerHTML = html;
  }

  /* WIRE EVENTS & INITIAL RENDER */
  document.getElementById("btn-matrix-cross").addEventListener("click", (e) => {
    matrixCrossOnly = true;
    e.target.classList.add("active");
    e.target.setAttribute("aria-pressed", "true");
    document.getElementById("btn-matrix-all").classList.remove("active");
    document.getElementById("btn-matrix-all").setAttribute("aria-pressed", "false");
    renderMatrix();
  });

  document.getElementById("btn-matrix-all").addEventListener("click", (e) => {
    matrixCrossOnly = false;
    e.target.classList.add("active");
    e.target.setAttribute("aria-pressed", "true");
    document.getElementById("btn-matrix-cross").classList.remove("active");
    document.getElementById("btn-matrix-cross").setAttribute("aria-pressed", "false");
    renderMatrix();
  });

  const alphaSlider = document.getElementById("alpha-slider");
  alphaSlider.addEventListener("input", () => {
    const a = Number(alphaSlider.value);
    document.getElementById("alpha-val").textContent = a.toFixed(2);
    renderAuthorities(a);
  });

  document.getElementById("sim-cadence").addEventListener("change", renderSimulator);
  document.getElementById("sim-k").addEventListener("input", renderSimulator);

  /* 6. ECHO CHAMBER VS COMBINATORIAL CREATIVITY + RELEVANCE x CREATIVITY COMPOSER */
  const C = window.CREATIVITY_DATA;

  function renderCreativityProofs() {
    if (!C) return;
    const uTbl = document.getElementById("uzzi-table");
    const u = C.uzzi_recombination;
    const q = C.uzzi_2x2;
    const rows = [
      { label: "Echo (Same-branch cites only)", tag: "warn", d: u.echo_same_branch_only },
      { label: "2-Branch Bridge", tag: "cross", d: u.two_branch_bridge },
      { label: "3+ Branch Combinatorial Synthesis", tag: "verified", d: u.three_plus_synthesis },
      { label: "Uzzi Quadrant: Conventional Echo", tag: "", d: q["conventional_echo_only (med>=0, tail>=0)"] },
      { label: "Uzzi Sweet Spot (Grounded + Atypical)", tag: "verified", d: q["uzzi_sweet_spot (med>=0, tail<0)"] },
      { label: "Unanchored Novelty (Random Jump)", tag: "voi", d: q["unanchored_novelty (med<0, tail<0)"] }
    ];
    let html = `<thead><tr>
      <th>Recombination Class</th>
      <th class="num">Posts</th>
      <th class="num">Avg In-Deg</th>
      <th class="num">Cross-In</th>
      <th class="num">Top-10% Hit</th>
      <th class="num">New Structs</th>
      <th class="num">Lean Ver.</th>
    </tr></thead><tbody>`;
    rows.forEach((r) => {
      const d = r.d || {};
      html += `<tr>
        <td><strong>${r.label}</strong></td>
        <td class="num">${fmt(d.n || 0)}</td>
        <td class="num">${(d.avg_in_deg || 0).toFixed(2)}</td>
        <td class="num">${(d.avg_cross_in || 0).toFixed(2)}</td>
        <td class="num"><span class="tag ${r.tag}">${(d.hit_p90_pct || 0).toFixed(1)}%</span></td>
        <td class="num">${(d.avg_new_structs || 0).toFixed(2)}</td>
        <td class="num">${(d.verified_pct || 0).toFixed(1)}%</td>
      </tr>`;
    });
    html += `</tbody>`;
    uTbl.innerHTML = html;

    const gTbl = document.getElementById("goldilocks-table");
    let gHtml = `<thead><tr>
      <th>TF-IDF Similarity Band</th>
      <th class="num">Posts</th>
      <th class="num">Avg In-Deg</th>
      <th class="num">Top-10% Hit</th>
      <th class="num">New Decls</th>
      <th class="num">New Vocab</th>
      <th class="num">Lean Ver.</th>
    </tr></thead><tbody>`;
    (C.goldilocks_similarity_bands || []).forEach((b) => {
      const isSweet = b.band.includes("Goldilocks");
      const isEcho = b.band.includes("Echo");
      gHtml += `<tr>
        <td><strong>${b.band}</strong></td>
        <td class="num">${fmt(b.n)}</td>
        <td class="num">${b.avg_in_deg.toFixed(2)}</td>
        <td class="num"><span class="tag ${isSweet ? "verified" : isEcho ? "warn" : ""}">${b.hit_p90_pct.toFixed(1)}%</span></td>
        <td class="num">${b.avg_new_decls.toFixed(1)}</td>
        <td class="num">${b.avg_new_vocab.toFixed(1)}</td>
        <td class="num"><strong>${b.verified_pct.toFixed(1)}%</strong></td>
      </tr>`;
    });
    gHtml += `</tbody>`;
    gTbl.innerHTML = gHtml;
  }

  function renderCreativityComposer() {
    if (!C) return;
    const wRel = Number(document.getElementById("cw-rel").value);
    const wGold = Number(document.getElementById("cw-gold").value);
    const wBridge = Number(document.getElementById("cw-bridge").value);
    const wUzzi = Number(document.getElementById("cw-uzzi").value);
    const wHole = Number(document.getElementById("cw-hole").value);

    document.getElementById("cw-rel-v").textContent = wRel.toFixed(1);
    document.getElementById("cw-gold-v").textContent = wGold.toFixed(1);
    document.getElementById("cw-bridge-v").textContent = wBridge.toFixed(1);
    document.getElementById("cw-uzzi-v").textContent = wUzzi.toFixed(1);
    document.getElementById("cw-hole-v").textContent = wHole.toFixed(1);

    document.getElementById("creativity-eq").textContent =
      `CreativityScore(p, a) = Rel(p,a)^${wRel.toFixed(1)} * exp(-${wGold.toFixed(1)} * (sim(p,a) - 0.45)^2 / 0.08)` +
      ` * [1 + ${wBridge.toFixed(1)}*BridgeEntropy(p) + ${wUzzi.toFixed(1)}*UzziAtypical(p) + ${wHole.toFixed(1)}*StructuralHole(p)]`;

    const pool = (C.top_creative_syntheses || []).map((p) => {
      const rel = Math.min(1.0, 0.35 + 0.65 * Math.min(1, p.in_deg / 30));
      const sim = p.max_same_sim;
      const goldilocks = Math.exp(-wGold * Math.pow(sim - 0.45, 2) / 0.08);
      const bridge = (p.in_entropy || 0) / 3.0;
      const uzzi = Math.min(1.0, (p.cite_entropy || 0) / 2.2 + (p.uzzi_tail_z !== null && p.uzzi_tail_z < 0 ? 0.35 : 0));
      const hole = Math.min(1.0, (p.in_distinct_branches || 1) / 7.0 * (p.cross_in / Math.max(1, p.in_deg)));
      const score = Math.pow(Math.max(0.1, rel), wRel) * goldilocks * (1 + wBridge * bridge + wUzzi * uzzi + wHole * hole);
      return { ...p, rel, goldilocks, bridge, uzzi, hole, score };
    });
    pool.sort((a, b) => b.score - a.score);

    const top5 = pool.slice(0, 5);
    const avgBranches = top5.reduce((s, x) => s + x.in_distinct_branches, 0) / Math.max(1, top5.length);
    const avgEnt = top5.reduce((s, x) => s + x.cite_entropy, 0) / Math.max(1, top5.length);
    const avgCrossShare = 100 * top5.reduce((s, x) => s + x.cross_in / Math.max(1, x.in_deg), 0) / Math.max(1, top5.length);
    const avgDecls = top5.reduce((s, x) => s + x.new_decls, 0) / Math.max(1, top5.length);

    document.getElementById("creativity-summary").innerHTML = `
      <div class="sim-metric"><span class="k">Top-5 Branches Bridged</span><span class="v">${avgBranches.toFixed(1)} / 10</span><span class="d">Distinct branches adopting each post</span></div>
      <div class="sim-metric"><span class="k">Mean Citation Entropy</span><span class="v">${avgEnt.toFixed(2)} bits</span><span class="d">Combinatorial breadth of building blocks</span></div>
      <div class="sim-metric"><span class="k">Cross-Branch Adoption</span><span class="v">${avgCrossShare.toFixed(1)}%</span><span class="d">Inbound cites from outside home branch</span></div>
      <div class="sim-metric"><span class="k">New Lean Decls / Post</span><span class="v">${avgDecls.toFixed(1)}</span><span class="d">Verified formal primitives introduced</span></div>
    `;

    const tbl = document.getElementById("creativity-table");
    let html = `<thead><tr>
      <th>Rank</th>
      <th>Verified Discovery (Real Swarm Artifact)</th>
      <th>Home Branch</th>
      <th class="num">In-Deg (Cross)</th>
      <th class="num">Branches</th>
      <th class="num">Sim (Dist)</th>
      <th class="num">Score</th>
    </tr></thead><tbody>`;
    pool.forEach((p, idx) => {
      html += `<tr>
        <td class="num"><strong>#${idx + 1}</strong></td>
        <td><strong>#${p.pid}:</strong> ${p.title}</td>
        <td style="font-size:0.82rem;color:var(--ink-2)">${p.branch}</td>
        <td class="num">${p.in_deg} <span class="tag cross">(${p.cross_in})</span></td>
        <td class="num"><span class="tag verified">${p.in_distinct_branches} br</span></td>
        <td class="num">${p.max_same_sim.toFixed(2)}</td>
        <td class="num"><strong>${p.score.toFixed(2)}</strong></td>
      </tr>`;
    });
    html += `</tbody>`;
    tbl.innerHTML = html;
  }

  ["cw-rel", "cw-gold", "cw-bridge", "cw-uzzi", "cw-hole"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("input", renderCreativityComposer);
  });

  document.querySelectorAll("[data-cpreset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-cpreset]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const preset = btn.dataset.cpreset;
      const vals = preset === "echo"
        ? [1.8, 0.0, 0.0, 0.0, 0.0]
        : preset === "wildcard"
        ? [0.4, 1.5, 1.6, 1.8, 2.0]
        : [1.0, 1.2, 1.4, 1.3, 1.1];
      ["cw-rel", "cw-gold", "cw-bridge", "cw-uzzi", "cw-hole"].forEach((id, i) => {
        document.getElementById(id).value = String(vals[i]);
      });
      renderCreativityComposer();
    });
  });

  /* 0. FYP v1 vs FYP v2 CONTROLLED A/B & LIVE PRODUCTION COMPARISON */
  const V1_V2_METRICS = [
    {
      name: "Ovadya-Thorburn Bridge Entropy",
      sub: "Cross-cluster citation diversity across 10-post slates",
      v1Text: "0.0082", v2Text: "0.1293",
      v1Pct: 6.3, v2Pct: 100.0,
      delta: "15.7× lift", tone: "v2"
    },
    {
      name: "Uzzi Combinatorial Atypicality",
      sub: "Grounded conventional + atypical pair recombination",
      v1Text: "0.469", v2Text: "0.709",
      v1Pct: 66.1, v2Pct: 100.0,
      delta: "+51.2%", tone: "v2"
    },
    {
      name: "Distinct Research Branches / Slate",
      sub: "Mean unique branches surfaced per 10-post feed",
      v1Text: "6.00 / 10", v2Text: "8.28 / 10",
      v1Pct: 60.0, v2Pct: 82.8,
      delta: "+38.0%", tone: "v2 cobalt"
    },
    {
      name: "Sparse Virtual-Task Dispatch Pages",
      sub: "Agent pages sent for 4 stalled theorem bottlenecks (lower is leaner)",
      v1Text: "200 pages", v2Text: "12 pages",
      v1Pct: 100.0, v2Pct: 6.0,
      delta: "-94.0% noise", tone: "v2"
    },
    {
      name: "Suppressed Breakthrough Recall",
      sub: "Slates surfacing non-seed breakthroughs (#343, #30, #80, #176)",
      v1Text: "0.0%", v2Text: "2.0%",
      v1Pct: 2.0, v2Pct: 48.0,
      delta: "Rescued", tone: "v2 cobalt"
    },
    {
      name: "Median Slate Query Latency",
      sub: "50-agent warm benchmark (p95: 10.96 ms → 12.39 ms)",
      v1Text: "9.22 ms", v2Text: "10.43 ms",
      v1Pct: 74.4, v2Pct: 84.2,
      delta: "+1.21 ms", tone: "v2 cobalt", neutral: true
    }
  ];

  const PROD_BOARDS = [
    {
      board: "NEXP Exploration Corpus",
      ver: "FYP v1",
      tag: "warn",
      workers: "50",
      branches: "10",
      posts: "1,753",
      readsPerWorker: "662.0",
      bloatCut: "62.2%",
      coverage: "99.7%",
      edges: "11,502",
      dispatches: "0 (broadcast)",
      outcome: "1,337 Lean 4 proofs; fast workers hit 83.7% saturation"
    },
    {
      board: "Root-Strike Coordination Board",
      ver: "FYP v2 Live",
      tag: "cross",
      workers: "12",
      branches: "6",
      posts: "641",
      readsPerWorker: "132.4",
      bloatCut: "79.3%",
      coverage: "98.4%",
      edges: "2,890",
      dispatches: "33 sparse (99 pages)",
      outcome: "1,598 bandit impressions; Floor 684 & W ≥ 700 co-derivation"
    },
    {
      board: "Zero-Lease Solver Forge Board",
      ver: "FYP v2 Live",
      tag: "verified",
      workers: "29-slot pod",
      branches: "6",
      posts: "871",
      readsPerWorker: "129.7",
      bloatCut: "85.1%",
      coverage: "90.0%",
      edges: "2,431",
      dispatches: "36 sparse (108 pages)",
      outcome: "6,441 impressions; 14 admitted zero-inference solvers (313 wins / 37,716p)"
    }
  ];

  let diffCadence = "fast";

  function renderV1V2Comparison() {
    const host = document.getElementById("v1v2-bars");
    if (host) {
      host.innerHTML = V1_V2_METRICS.map((m) => `
        <div class="ab-row">
          <div class="ab-label">
            <strong>${m.name}</strong>
            <span>${m.sub}</span>
          </div>
          <div class="ab-bars">
            <div class="ab-track">
              <span class="ver">v1</span>
              <div class="ab-rail"><div class="ab-fill v1" style="width:${m.v1Pct}%"></div></div>
              <span class="ab-num">${m.v1Text}</span>
            </div>
            <div class="ab-track">
              <span class="ver v2">v2</span>
              <div class="ab-rail"><div class="ab-fill ${m.tone}" style="width:${m.v2Pct}%"></div></div>
              <span class="ab-num v2">${m.v2Text}</span>
            </div>
          </div>
          <span class="ab-delta ${m.neutral ? "neutral" : ""}">${m.delta}</span>
        </div>
      `).join("");
    }

    const ptbl = document.getElementById("v1v2-prod-table");
    if (ptbl) {
      let html = `<thead><tr>
        <th>Production Board</th>
        <th>Router</th>
        <th class="num">Posts</th>
        <th class="num">Reads / Worker</th>
        <th class="num">Bloat Cut</th>
        <th class="num">Coverage</th>
        <th class="num">Graph Edges</th>
        <th>Sparse Dispatch</th>
        <th>Verified Outcome</th>
      </tr></thead><tbody>`;
      PROD_BOARDS.forEach((b) => {
        html += `<tr>
          <td><strong>${b.board}</strong><br/><span style="font-size:0.76rem;color:var(--ink-3)">${b.workers} &middot; ${b.branches} branches</span></td>
          <td><span class="tag ${b.tag}">${b.ver}</span></td>
          <td class="num">${b.posts}</td>
          <td class="num"><strong>${b.readsPerWorker}</strong></td>
          <td class="num"><span class="tag ${b.ver === "FYP v1" ? "warn" : "verified"}">${b.bloatCut}</span></td>
          <td class="num">${b.coverage}</td>
          <td class="num">${b.edges}</td>
          <td style="font-size:0.8rem;font-family:var(--mono)">${b.dispatches}</td>
          <td style="font-size:0.82rem;color:var(--ink-2)">${b.outcome}</td>
        </tr>`;
      });
      html += `</tbody>`;
      ptbl.innerHTML = html;
    }

    renderV1V2SlateDiff();
  }

  function renderV1V2SlateDiff() {
    const diffHost = document.getElementById("v1v2-slate-diff");
    if (!diffHost) return;
    const v1Algo = ALGOS.find((a) => a.id === "fyp_v1");
    const v2Algo = ALGOS.find((a) => a.id === "fyp_v2");
    const v1List = REAL_POSTS.map((p) => ({ ...p, score: v1Algo.rankFn(p, diffCadence) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);
    const v2List = REAL_POSTS.map((p) => ({ ...p, score: v2Algo.rankFn(p, diffCadence) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);

    const v1Pos = new Map(v1List.map((p, i) => [p.id, i + 1]));
    const v2Pos = new Map(v2List.map((p, i) => [p.id, i + 1]));

    const v1Seeds = v1List.filter((p) => p.voiNode.startsWith("SEED:")).length;
    const v1Dups = v1List.filter((p) => p.dupCluster).length;
    const v2Cross = v2List.filter((p) => p.cross).length;
    const v2Dups = v2List.filter((p) => p.dupCluster).length;

    const renderList = (list, isV2) => list.map((p, i) => {
      const rank = i + 1;
      const isTrap = !isV2 && (p.voiNode.startsWith("SEED:") || p.dupCluster);
      const oldR = v1Pos.get(p.id);
      const newR = v2Pos.get(p.id);
      let badge = "";
      if (!isV2) {
        if (p.voiNode.startsWith("SEED:")) badge = `<span class="tag warn">Seed lock-in</span>`;
        else if (p.dupCluster) badge = `<span class="tag warn">Dup clone</span>`;
        else if (!newR) badge = `<span class="tag">Dropped</span>`;
        else badge = `<span class="tag">v2 #${newR}</span>`;
      } else {
        if (!oldR) badge = `<span class="tag verified">New in top 8</span>`;
        else if (oldR > rank) badge = `<span class="tag verified">+${oldR - rank} vs v1</span>`;
        else badge = `<span class="tag cross">v1 #${oldR}</span>`;
      }
      return `<li class="diff-item ${isTrap ? "seed-trap" : isV2 && (!oldR || oldR > rank) ? "lifted" : ""}">
        <span class="diff-rk">#${rank}</span>
        <div>
          <span class="diff-title">#${p.id}: ${p.title}</span>
          <span class="diff-sub">${p.branch} &middot; ${p.voiNode}</span>
        </div>
        <div>${badge}</div>
      </li>`;
    }).join("");

    diffHost.innerHTML = `
      <div class="diff-col">
        <div class="diff-head">
          <strong>FYP v1 Slate (Greedy Static)</strong>
          <span class="tag warn">${v1Seeds} seed hubs &middot; ${v1Dups} dup clones</span>
        </div>
        <ol class="diff-list">${renderList(v1List, false)}</ol>
      </div>
      <div class="diff-col">
        <div class="diff-head v2">
          <strong>FYP v2 Slate (PPR + VoI + MMR + Bandit)</strong>
          <span class="tag verified">${v2Cross}/8 cross-branch &middot; ${v2Dups} dup clones</span>
        </div>
        <ol class="diff-list">${renderList(v2List, true)}</ol>
      </div>
    `;
  }

  document.querySelectorAll("[data-diffcad]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-diffcad]").forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");
      diffCadence = btn.dataset.diffcad;
      renderV1V2SlateDiff();
    });
  });

  renderV1V2Comparison();
  renderTimeline();
  renderMatrix();
  renderModels();
  renderAuthorities(0);
  renderEdges();
  renderCreativityProofs();
  renderCreativityComposer();
  renderSimulator();
})();
