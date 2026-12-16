(function articleLayout() {
  "use strict";
  const links = document.getElementById("site-links");
  if ("popover" in links) {
    const narrow = matchMedia("(max-width: 1010px)");
    const update = () => {
      document.getElementById("site-menu").hidden = !narrow.matches;
      links.popover = narrow.matches ? "auto" : null;
    };
    narrow.addEventListener("change", update);
    update();
  }
  document.querySelectorAll("#context table").forEach(table => {
    const headings = table.tHead.rows[0].cells;
    table.querySelectorAll("td").forEach(cell => {
      cell.dataset.label = headings[cell.cellIndex].textContent;
    });
    table.classList.add("measurements");
  });
})();

(function swarmCinema() {
  "use strict";
  const theatre = document.getElementById("swarm-cinema");
  const canvas = document.getElementById("swarm-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const buttons = theatre.querySelectorAll("button[data-phase]");
  const playback = document.getElementById("playback");
  const caption = document.getElementById("cinema-caption");
  const hud = document.querySelectorAll("#phase-hud dd");
  if (!ctx) {
    theatre.querySelectorAll("button").forEach(button => { button.disabled = true; });
    caption.querySelector("strong").textContent = "Canvas is unavailable.";
    caption.querySelector("span").textContent = "Compare the three feeds in the tables below.";
    return;
  }

  const css = getComputedStyle(document.documentElement);
  const token = name => css.getPropertyValue(`--${name}`).trim();
  const [cyan, green, amber, rose, violet, white, light, muted, bg] =
    ["cyan", "emerald", "amber", "rose", "violet", "tx", "tx2", "tx3", "bg"].map(token);
  const [sans, serif, mono] = ["sans", "serif", "mono"].map(token);
  const phases = [
    {
      stats: ["822.6k tokens", "6.43×", null, null, null, null],
      captions: [
        ["Everyone gets everything.", "Each new post goes to every agent, even if it’s a copy."],
        ["The rings fill.", "Agents run out of room for code and have to summarize earlier work."],
        ["The next post comes in.", "The board alone would fill 6.43 windows. That’s a size estimate, not a count of resets."]
      ]
    },
    {
      stats: ["348.9k tokens", "2.73×", "2.46", "40.7", "0.0082", "200 pages"],
      captions: [
        ["Stay close to home.", "Read your team’s work and follow citations two steps out. That cuts 57.6% of the text."],
        ["One post bends the feed.", "Everyone links to #7. With 798 citations, it crowds out newer ideas."],
        ["Fast readers still fill up.", "The busiest reader saw 83.7% of the board, despite the filter."]
      ]
    },
    {
      stats: ["177.6k tokens", "1.39×", "2.03", "49.3", "0.1293", "12 pages (−94%)"],
      captions: [
        ["A fix crosses teams.", "Amber carries an idea to a neighbor. In the replay, bridging rose 15.7×."],
        ["A copy falls away.", "The feed spots a repeat and drops it before it takes another slot."],
        ["Only three people get the page.", "A proof stalls. Three specialists get a direct ping. The rest keep working."]
      ]
    }
  ];
  const posts = [
    { name: "Verified Proof", short: "Proof", note: "Checked by Lean", color: green,
      detail: "Lean checked the math. This is a result another agent can use." },
    { name: "Cross-Branch Insight", short: "Insight", note: "From another team", color: amber,
      detail: "A neighboring team may already have solved a piece of your task." },
    { name: "Stalled Blocker", short: "Stuck", note: "A request for help", color: violet,
      detail: "A missing step holds up the proof. Who should get the notification?" },
    { name: "Duplicate Clone", short: "Copy", note: "A near-repeat", color: rose,
      detail: "Different wording, same proof. Reading a second copy won’t help." },
    { name: "Celebrity Seed #7", short: "Seed #7", note: "798 citations", color: amber,
      detail: "An early reference everyone cites can crowd newer posts out of the feed." }
  ];
  const teams = ["Lean 4", "Circuits", "Witnesses", "Barriers", "Red team"];
  const paged = [0, 2, 4];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const tau = Math.PI * 2;
  const lerp = (a, b, t) => a + (b - a) * t;
  function ease(t) {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  }

  let phase = 2, time = 8.9, focus = -1;
  let playing = !reduced.matches, visible = true, frame = 0, last = 0;
  let width, height, canvasHeight, compact, narrow, start, end, lens, gap, middle, scale;
  let handoff;
  const layer = document.createElement("canvas");
  layer.className = "handoff";
  layer.setAttribute("aria-hidden", "true");
  canvas.after(layer);
  const glows = new Map();
  const traces = [];
  const row = i => middle + gap * (i - 2);
  const hubRadius = () => Math.min(49, (end - start) * .15);
  const selected = (post, team) => focus === post || (team != null && focus === team + 5);

  function label(text, x, y, color, size, face = sans, align = "left", weight = 600) {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${face}`;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y);
  }

  function dot(x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function glow(x, y, r, color, intensity) {
    if (!glows.has(color)) {
      const sprite = document.createElement("canvas");
      sprite.width = sprite.height = 128;
      const brush = sprite.getContext("2d");
      const halo = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
      halo.addColorStop(0, color);
      halo.addColorStop(1, color + "00");
      brush.fillStyle = halo;
      brush.fillRect(0, 0, 128, 128);
      glows.set(color, sprite);
    }
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha = alpha * intensity;
    ctx.drawImage(glows.get(color), x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = alpha;
  }

  function stroke(color, size, opacity = 1) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.globalAlpha *= opacity;
    ctx.stroke();
    ctx.restore();
  }

  function background() {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, canvasHeight);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const accent = [rose, amber, cyan][phase];
    glow(lens, middle, Math.min((end - start) * .44, 244), accent, .075);
    ctx.fillStyle = "#93a4b923";
    for (let x = start + 26; x < end - 12; x += 26) {
      for (let y = middle - 5 * 26; y < height - 12; y += 26) {
        if (y > 48) ctx.fillRect(x, y, 1, 1);
      }
    }
    const edge = compact ? 9 : 22;
    const size = compact ? 15 : 20;
    const top = compact ? 23 : 32;
    label(compact ? "Posts" : "Message board", edge, top, white, size, serif);
    label(compact ? "Teams" : "Specialist teams", width - edge, top, white, size, serif, "right");
    if (phase !== 2) {
      const key = phase === 0 ? "0.0% filtered" : "57.6% less text";
      label(key, width / 2, top, accent, compact ? 12 : 14, mono, "center", 700);
    } else {
      const names = compact ? ["Home", "Idea", "Page"] : ["Home feed", "Adjacent idea", "Specialist page"];
      const step = compact ? Math.min(64, (width - 94) / 3) : 145;
      [green, amber, violet].forEach((color, i) => {
        const x = width / 2 + (i - 1) * step;
        if (!compact) {
          ctx.beginPath();
          ctx.moveTo(x - 65, top);
          ctx.lineTo(x - 43, top);
          stroke(color, 2);
          dot(x - 43, top, 2.4, color);
        }
        label(names[i], compact ? x : x - 35, top, color, compact ? 11 : 13, sans, compact ? "center" : "left");
      });
    }
  }

  // The same sampled centerline drives the silk strands, traveling packets and hit tests.
  function ribbon(x0, x1, at, { post, team, color, seed, spread, strands = 12, packets = 3, speed = .25, alpha = 1, reject = false }) {
    const n = Math.max(26, Math.ceil((x1 - x0) / 8));
    const ys = new Float32Array(n + 1);
    const twist = new Float32Array(n + 1);
    const fold = new Float32Array(n + 1);
    const dx = (x1 - x0) / n;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      ys[i] = at(t);
      const envelope = spread * scale * Math.sin(Math.PI * t);
      twist[i] = envelope * (.68 + .75 * Math.sin(tau * t - time * .87 + seed));
      fold[i] = envelope * .8 * Math.cos(9 * t - time * .61 + seed);
    }
    if (alpha > .12) traces.push({ x0, x1, ys, post, team, spread });
    const hot = selected(post, team);
    const dim = focus !== -1 && focus !== 10 && !hot;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = alpha * (dim ? .18 : 1);
    let ink = color;
    if (reject) {
      ink = ctx.createLinearGradient(x0, 0, x1, 0);
      ink.addColorStop(0, color);
      ink.addColorStop(.61, color);
      ink.addColorStop(1, color + "00");
    }
    ctx.beginPath();
    ctx.moveTo(x0, ys[0]);
    for (let i = 1; i <= n; i++) ctx.lineTo(x0 + dx * i, ys[i]);
    stroke(ink, (spread + 12) * scale, .04);
    stroke(ink, 6 * scale, .09);
    stroke(ink, hot ? 2.5 : 1, hot ? .88 : .42);
    ctx.beginPath();
    for (let j = 0; j < strands; j++) {
      const v = 2 * j / (strands - 1) - 1;
      ctx.moveTo(x0, ys[0]);
      for (let i = 1; i <= n; i++) {
        ctx.lineTo(x0 + dx * i, ys[i] + v * twist[i] + (1 - v * v) * fold[i]);
      }
    }
    stroke(ink, .8, hot ? .45 : .24);

    for (let j = 0; j < packets; j++) {
      const t = (time * speed + seed * .37 + j / packets) % 1;
      const index = t * n;
      const i = Math.floor(index);
      const x = x0 + dx * index;
      const y = lerp(ys[i], ys[i + 1], index - i);
      ctx.save();
      ctx.globalAlpha *= ease(t * 14) * ease((1 - t) * (reject ? 2.8 : 15));
      const tail = Math.max(0, i - 5);
      const trail = ctx.createLinearGradient(x0 + tail * dx, 0, x, 0);
      trail.addColorStop(0, color + "00");
      trail.addColorStop(1, color);
      ctx.beginPath();
      ctx.moveTo(x0 + tail * dx, ys[tail]);
      for (let k = tail + 1; k <= i; k++) ctx.lineTo(x0 + k * dx, ys[k]);
      ctx.lineTo(x, y);
      stroke(trail, 2.2);
      glow(x, y, 10, color, .57);
      dot(x, y, compact ? 1.6 : 2.4, white);
      ctx.restore();
    }
    ctx.restore();
  }

  function wave(t, seed, amplitude, speed = 1) {
    const swell = Math.sin(tau * t - time * speed + seed);
    const ripple = Math.sin(tau * 1.86 * t + time * speed * .53 + seed);
    return scale * amplitude * Math.sin(Math.PI * t) * (swell + .33 * ripple);
  }

  function broadcast() {
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 5; j++) {
        const seed = i * 1.38 + j * 2.61;
        const path = t => lerp(row(i), row(j), ease(t)) + wave(t, seed, i === j ? 20 : 42, 1.85);
        ribbon(start, end, path, {
          post: i, team: j, color: (i + j) % 4 ? rose : amber, seed,
          spread: 13, strands: 4, packets: 3, speed: .45 + .06 * i, alpha: .76
        });
      }
    }
  }

  function branchFilter() {
    const radius = hubRadius();
    for (let i = 0; i < 5; i++) {
      const pull = (y, t) => lerp(y, middle, Math.pow(Math.sin(t * Math.PI), 5) * .73);
      const lane = t => pull(row(i), t) + wave(t, i * .84, 29, .84);
      ribbon(start, end, lane, { post: i, team: i, color: cyan, seed: i, spread: 18, packets: 5 });
      const orbit = t => pull(lerp(row(4), row(i), ease(t)), t) + wave(t, i * 1.4, 55, 1.1);
      ribbon(start, end, orbit, {
        post: 4, team: i, color: amber, seed: i + 3, spread: 11, strands: 7, alpha: .76
      });
    }
    glow(lens, middle, radius * 2.6, amber, .34);
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.ellipse(lens, middle, radius * (1.1 + i * .16), radius * .93, .28 * Math.sin(time * .75 + i * .55), 0, tau);
      stroke(amber, 1, .48 - i * .048);
    }
    dot(lens, middle, radius, "#1d1207");
    stroke(amber, 1.8);
    label("#7", lens, middle - (compact ? 0 : 10), amber, compact ? 19 : 31, mono, "center", 700);
    if (!compact) label("Celebrity Hub", lens, middle + 17, white, 12, sans, "center");
  }

  function smartFeed(page) {
    const half = Math.min(76, gap * 1.16);
    const waist = i => middle + (i - 2) * half * .17;
    glow(lens, middle, half * 1.75, cyan, .14);
    posts.forEach(({ color }, i) => {
      const reject = i === 3;
      const right = reject ? lens + half * .7 : lens;
      const path = t => {
        const y = lerp(row(i), waist(i), ease(t)) + wave(t, i * 1.1, 24, .72);
        return reject ? y + gap * 1.8 * ease((t - .57) / .43) : y;
      };
      ribbon(start, right, path, {
        post: i, color, seed: i, spread: i === 4 ? 6 : 16, reject, speed: .35,
        alpha: i === 4 ? .31 : i === 2 ? .38 + page * .62 : .93
      });
    });
    for (let i = 0; i < 5; i++) {
      const path = t => lerp(waist(i), row(i), ease(t)) + wave(t, i * .63, 41, .83);
      ribbon(lens, end, path, { post: 0, team: i, color: green, seed: i * 1.4, spread: 21, strands: 18 });
    }
    for (const i of [1, 3]) {
      const direction = i - 2;
      const arc = t => lerp(waist(2 - direction), row(i), ease(t)) +
        Math.sin(Math.PI * t) * gap * direction + wave(t, i + .4, 34, .67);
      ribbon(lens, end, arc, { post: 1, team: i, color: amber, seed: i, spread: 11, speed: .28 });
    }
    if (page > 0) {
      for (const i of paged) {
        const beam = t => lerp(middle, row(i), t) + wave(t, i, 12, 1.2);
        ribbon(lens, end, beam, {
          post: 2, team: i, color: violet, seed: i, spread: 4, strands: 5, speed: .62, packets: 2, alpha: page
        });
      }
    }
    // The refracting surface stays at the join as the two wave fields move independently.
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 17; i++) {
      const turn = i / 16;
      const angle = .24 * Math.sin(time * .55) + .42 * (turn - .5);
      const rx = half * (.11 + .27 * turn) * scale;
      ctx.beginPath();
      ctx.ellipse(lens, middle, rx, half * (1 - .14 * turn), angle, 0, tau);
      stroke(cyan, i === 0 || i === 16 ? 1.3 : .75, i % 8 ? .21 : .83);
    }
    glow(lens, middle, half * .75, cyan, .33);
    ctx.restore();
  }

  function emitters(page) {
    posts.forEach((post, i) => {
      const y = row(i);
      const x = compact ? 8 : 22;
      const r = compact ? 5 : 8;
      const color = post.color;
      const pulse = page && i === 2 ? 1 + Math.sin(time * 6) * .3 : 0;
      glow(start, y, (focus === i ? 32 : 19) + 10 * pulse, color, .34);
      ctx.beginPath();
      ctx.moveTo(start - r, y);
      ctx.lineTo(start, y - r);
      ctx.lineTo(start + r, y);
      ctx.lineTo(start, y + r);
      ctx.closePath();
      ctx.fillStyle = bg;
      ctx.fill();
      stroke(color, focus === i ? 3 : 1.6);
      dot(start, y, r * .38, color);
      label(compact ? post.short : post.name, x, narrow ? y : y - 8, focus === i ? color : white, compact ? 11 : narrow ? 13 : 15);
      if (!narrow) label(post.note, x, y + 12, muted, 13, sans, "left", 400);
    });
  }

  function clusters(page) {
    const step = compact ? 17 : narrow ? 23 : 30;
    const r = compact ? 6.5 : narrow ? 8.5 : 11;
    const nodes = [[0, 0], [step, -step / 2], [step, step / 2], [2 * step, 0]];
    teams.forEach((name, team) => {
      const y = row(team);
      const fast = phase === 1 && team === 0;
      const color = phase === 0 || fast ? rose : phase === 1 ? cyan : green;
      const clock = (time / 3.7 + team * .2) % 1;
      const reset = phase === 0 && clock < .2;
      const target = page > 0 && paged.includes(team);
      const textX = end + step * 2 + (narrow ? 17 : 26);
      ctx.beginPath();
      for (const i of [0, 1, 3, 2, 0]) ctx.lineTo(end + nodes[i][0], y + nodes[i][1]);
      stroke(color, 1.2, .46);
      nodes.forEach(([dx, dy], j) => {
        const x = end + dx;
        const cy = y + dy;
        const cycle = (clock + 1 - j * .025) % 1;
        let load = phase === 2 ? .39 : fast ? .88 : .62;
        load += .072 * Math.sin(time * 1.5 + j + team);
        if (phase === 0) {
          load = Math.min(1, cycle * 1.08);
          if (cycle < .19) {
            ctx.beginPath();
            ctx.arc(x, cy, r + cycle * 62, 0, tau);
            stroke(rose, 1.5, 1 - cycle / .19);
          }
        }
        const lock = target && j === 0;
        glow(x, cy, r * 1.8, lock ? violet : color, focus === team + 5 || lock ? .62 : .2);
        dot(x, cy, r, "#08111a");
        stroke(color, 1.5, .42);
        ctx.beginPath();
        ctx.arc(x, cy, r, -Math.PI / 2, tau * load - Math.PI / 2);
        stroke(color, compact ? 1.8 : 2.4);
        dot(x, cy, r * .3, lock ? violet : color);
        if (lock) {
          ctx.beginPath();
          ctx.arc(x, cy, r + 4.5, 0, tau);
          stroke(violet, 2, page);
        }
      });
      const status = reset ? "COMPACT" : fast ? "Fast loop · 83.7%" : target ? "1 specialist" : "";
      const tone = target ? violet : color;
      if (compact) {
        const short = reset ? "COMPACT" : fast ? "83.7%" : name;
        label(short, end + step, y + step + 7, reset || fast ? tone : light, 10.5, sans, "center");
      } else {
        const detail = fast && narrow ? "83.7%" : status;
        label(name, textX, y - (detail ? 9 : 0), focus === team + 5 ? color : white, narrow ? 13 : 15);
        if (detail) label(detail, textX, y + 11, tone, narrow ? 10.5 : 12, reset ? mono : sans);
      }
    });
  }

  function updateCaption() {
    let [headline, copy] = phases[phase].captions[Math.floor(time % 12 / 4)];
    let tone = "";
    if (focus >= 0 && focus < 5) {
      const post = posts[focus];
      headline = post.name;
      tone = post.color;
      copy = post.detail;
      if (focus === 2) copy = phase === 2 ? "One blocker pages three specialists. Violet rings mark the three recipients." : "A stuck task pings everyone, even agents who can’t fix it.";
      if (focus === 3 && phase === 2) copy = "The diversity filter (MMR) drops this near-copy to leave room for a fresh idea.";
      if (focus === 4 && phase === 2) copy = "A smaller boost for popular posts keeps #7 from taking every top slot.";
    } else if (focus === 10) {
      [headline, copy] = [
        ["No filter.", "Every post fans out to every team. Nothing gets held back."],
        ["#7 Celebrity Hub", "A reference with 798 citations pulls attention away from newer results."],
        ["The feed splits.", "Each team gets its own stream. Useful ideas can still cross the gaps."]
      ][phase];
    } else if (focus >= 5) {
      headline = `${teams[focus - 5]} team`;
      copy = [
        "Every agent reads the whole board. At a full ring, it summarizes and starts filling up again.",
        focus === 5 ? "The fastest reader saw 83.7% of posts, even with a branch filter." : "This team follows its own posts and two levels of citations.",
        "Agents get relevant updates without every repeat. Their green rings show room to work."
      ][phase];
    }
    const title = caption.querySelector("strong");
    if (title.textContent === headline && caption.querySelector("span").textContent === copy) return;
    title.textContent = headline;
    title.style.color = tone;
    caption.querySelector("span").textContent = copy;
  }

  function draw() {
    if (!width) return;
    traces.length = 0;
    const beat = time % 12;
    const page = phase !== 2 ? 0 : focus === 2 ? 1 : ease((beat - 7.8) * 1.8) * ease((12 - beat) * 1.5);
    background();
    if (phase === 0) broadcast();
    if (phase === 1) branchFilter();
    if (phase === 2) smartFeed(page);
    emitters(page);
    clusters(page);
    updateCaption();
  }

  function resize() {
    width = canvas.clientWidth;
    canvasHeight = canvas.clientHeight;
    height = canvasHeight - caption.offsetHeight;
    if (!width) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(canvasHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    compact = width < 760;
    narrow = width < 986;
    start = compact ? 62 : narrow ? 166 : 207;
    end = width - (compact ? 61 : narrow ? 146 : 209);
    lens = lerp(start, end, phase === 1 ? .5 : .44);
    const first = compact ? 54 : 80;
    gap = (height - first - (compact ? 36 : 48)) / 4;
    middle = first + gap * 2;
    scale = Math.min(1, (end - start) / 600, gap / 62);
    draw();
  }

  function tick(now) {
    const elapsed = last ? Math.min((now - last) / 1000, .08) : 0;
    last = now;
    time += elapsed;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function syncPlayback() {
    cancelAnimationFrame(frame);
    last = 0;
    const action = playing ? "Pause" : "Play";
    playback.classList.toggle("paused", !playing);
    playback.querySelector("span").textContent = action;
    playback.setAttribute("aria-label", `${action} animation`);
    if (playing && visible && !document.hidden) {
      frame = requestAnimationFrame(tick);
    } else {
      handoff?.cancel();
    }
  }

  // Wipe the outgoing field from board to readers, without moving the controls or captions.
  function sweep(next) {
    handoff?.cancel();
    if (!playing || reduced.matches || !visible || document.hidden) return;
    layer.width = canvas.width;
    layer.height = canvas.height;
    const snapshot = layer.getContext("2d");
    snapshot.drawImage(canvas, 0, 0);
    snapshot.setTransform(ctx.getTransform());
    const field = snapshot.createLinearGradient(start + 9, 0, end - 20, 0);
    field.addColorStop(0, "transparent");
    field.addColorStop(.08, "black");
    field.addColorStop(.92, "black");
    field.addColorStop(1, "transparent");
    snapshot.globalCompositeOperation = "destination-in";
    snapshot.fillStyle = field;
    snapshot.fillRect(0, compact ? 36 : 46, width, height);
    if (next === 1) {
      snapshot.globalCompositeOperation = "destination-out";
      snapshot.beginPath();
      snapshot.arc((start + end) / 2, middle, hubRadius() + 2, 0, tau);
      snapshot.fill();
    }
    handoff = layer.animate({ maskPosition: ["100% 0", "0% 0"] }, {
      duration: 460, easing: "cubic-bezier(.25,.75,.3,1)"
    });
    handoff.onfinish = handoff.oncancel = event => {
      if (event.target !== handoff) return;
      layer.width = layer.height = 1;
      handoff = null;
    };
  }

  buttons.forEach(button => button.addEventListener("click", () => {
    const next = Number(button.dataset.phase);
    if (phase === next) return;
    sweep(next);
    phase = next;
    focus = -1;
    time = [0, 4.1, 8.9][phase];
    lens = lerp(start, end, phase === 1 ? .5 : .44);
    theatre.dataset.phase = String(phase);
    buttons.forEach(b => b.setAttribute("aria-pressed", String(b === button)));
    hud.forEach((el, i) => {
      const value = phases[phase].stats[i];
      el.textContent = value ?? "Not measured";
      el.classList.toggle("unknown", !value);
    });
    draw();
  }));

  function inspect(index) {
    if (focus === index) return;
    focus = index;
    canvas.style.cursor = index === -1 ? "" : "pointer";
    caption.setAttribute("aria-live", index === -1 ? "off" : "polite");
    if (!playing || !visible) draw();
    else updateCaption();
  }

  function locate(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const i = Math.round((y - row(0)) / gap);
    if (i < 0 || i > 4) return -1;
    if (x <= start + 10) return i;
    if (x >= end - 10) return i + 5;
    if (phase && Math.abs(x - lens) < Math.min(45, (end - start) * .12) && Math.abs(y - middle) < gap) return 10;
    let best = -1, distance = Infinity;
    for (const { x0, x1, ys, post, team, spread } of traces) {
      if (x < x0 || x > x1) continue;
      const pos = Math.round((x - x0) / (x1 - x0) * (ys.length - 1));
      const delta = Math.abs(ys[pos] - y);
      if (delta < distance && delta < 9 + spread * scale) {
        best = phase === 1 && post !== 4 ? team + 5 : post;
        distance = delta;
      }
    }
    return best;
  }

  canvas.addEventListener("pointermove", event => {
    if (event.pointerType === "mouse") inspect(locate(event));
  });
  canvas.addEventListener("pointerleave", event => {
    if (event.pointerType === "mouse") inspect(-1);
  });
  canvas.addEventListener("click", event => inspect(locate(event)));
  canvas.addEventListener("blur", () => inspect(-1));
  canvas.addEventListener("keydown", event => {
    if (event.key === "Escape") inspect(-1);
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    inspect(focus < 0 ? (step > 0 ? 0 : 10) : (focus + step + 11) % 11);
  });
  playback.addEventListener("click", () => {
    playing = !playing;
    syncPlayback();
  });
  reduced.addEventListener("change", () => {
    playing = !reduced.matches;
    syncPlayback();
  });
  document.addEventListener("visibilitychange", syncPlayback);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  }).observe(canvas);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  observer.observe(caption);
  window.addEventListener("resize", resize);
  document.fonts.ready.then(resize);
  resize();
  syncPlayback();
})();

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
    "gpt-6.3-astra": "var(--cyan)",
    "claude-opus-5.5": "var(--amber)",
    "gemini-4-hydrogen": "var(--emerald)",
    "gemini-4-carbon": "var(--violet)",
    "gemini-4-neon": "var(--rose)"
  };

  const fmt = (n) => Number(n).toLocaleString("en-US");
  const pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) + "%" : "0.0%");
  const branchName = id => BRANCHES.find(b => b.id === id)?.label || id;
  const escapeText = s => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

  // One tab stop per chart. Arrow keys move through bars or across matrix cells.
  function chartKeys(elements, columns = 1) {
    let current = elements.find(el => el.classList.contains("selected")) || elements.find(el => !el.disabled);
    function select(el) {
      current.setAttribute("tabindex", "-1");
      el.setAttribute("tabindex", "0");
      current = el;
    }
    elements.forEach((el, i) => {
      el.setAttribute("tabindex", el === current ? "0" : "-1");
      el.addEventListener("focus", () => select(el));
      el.addEventListener("keydown", event => {
        const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[event.key];
        if (!step) return;
        event.preventDefault();
        let next = i + step;
        while (elements[next]?.disabled) next += step;
        elements[next]?.focus();
      });
    });
  }

  function bindBars(host, show) {
    const bars = [...host.querySelectorAll("[data-idx]")];
    chartKeys(bars);
    bars.forEach((el, i) => {
      ["mouseenter", "focus", "click"].forEach(event => el.addEventListener(event, () => show(i)));
    });
  }

  function renderTimeline() {
    const host = document.getElementById("timeline-chart");
    const readout = document.getElementById("timeline-readout");
    const rows = D.timeline_10m || [];
    const W = 1120, H = 230, padL = 44, padR = 16, padT = 16, padB = 38;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;
    const maxY = Math.max(...rows.map((r) => r.posts), 70);
    const bw = innerW / rows.length;

    let svg = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="10-minute post and Lean proof verification timeline">`;
    for (let y = 0; y <= 70; y += 14) {
      const py = padT + innerH - (y / maxY) * innerH;
      svg += `<line x1="${padL}" y1="${py}" x2="${W - padR}" y2="${py}" stroke-dasharray="1 5"/>`;
      svg += `<text x="${padL - 8}" y="${py + 4}" text-anchor="end">${y}</text>`;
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

      svg += `<g class="tbar" data-idx="${i}" role="img" aria-label="${hhmm} UTC: ${r.posts} posts, ${r.verified} verified">
        <rect x="${x}" y="${yTotal}" width="${w}" height="${unverH}" fill="var(--tx3)"/>
        <rect x="${x}" y="${yVer}" width="${w}" height="${verH}" fill="var(--emerald)"/>
      </g>`;
      if (i % 4 === 0 || i === rows.length - 1) {
        svg += `<text x="${x + w / 2}" y="${H - 12}" text-anchor="middle">${hhmm}</text>`;
      }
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

    bindBars(host, show);
  }

  let matrixCrossOnly = true;
  let selectedPair = ["easy_witness_derand", "lean4_formalization"];

  function getCite(a, b) {
    return D.cross_matrix[`${a}->${b}`] || 0;
  }

  function cellColors(t, diagonal) {
    const peak = diagonal ? [34, 255, 153] : [0, 240, 255];
    const rgb = [10, 15, 24].map((base, i) => Math.round(base + (peak[i] - base) * (.09 + .91 * t)));
    // Choose the higher-contrast foreground against the actual interpolated fill.
    const luminance = rgb.reduce((sum, value, i) => {
      const v = value / 255;
      return sum + [.2126, .7152, .0722][i] * (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    }, 0);
    return `background:rgb(${rgb.join(",")});color:${luminance > .179 ? "#000" : "#fff"}`;
  }

  function renderMatrix() {
    const container = document.getElementById("matrix-container");
    if (matrixCrossOnly && selectedPair[0] === selectedPair[1]) {
      selectedPair = ["easy_witness_derand", "lean4_formalization"];
    }
    let maxVal = 1;
    BRANCHES.forEach((r) => {
      BRANCHES.forEach((c) => {
        if (matrixCrossOnly && r.id === c.id) return;
        const v = getCite(r.id, c.id);
        if (v > maxVal) maxVal = v;
      });
    });

    let html = `<table class="matrix" aria-label="Citations from each row team to each column team"><thead><tr><th class="row-h">Cites →</th>`;
    BRANCHES.forEach((c) => {
      html += `<th scope="col" title="${c.label}">${c.short}</th>`;
    });
    html += `</tr></thead><tbody>`;

    BRANCHES.forEach((r) => {
      html += `<tr><th class="row-h" scope="row" title="${r.label}">${r.short}</th>`;
      BRANCHES.forEach((c) => {
        const isDiag = r.id === c.id;
        const v = getCite(r.id, c.id);
        const isSel = selectedPair[0] === r.id && selectedPair[1] === c.id;
        const hidden = isDiag && matrixCrossOnly;
        const style = hidden || !v ? "" : cellColors((v / maxVal) ** .58, isDiag);
        const title = `${r.label} to ${c.label}: ${hidden ? "hidden" : v + " citations"}`;
        html += `<td><button class="mcell ${isSel ? "selected" : ""}" data-src="${r.id}" data-dst="${c.id}"
          style="${style}" title="${title}" aria-label="${title}" aria-pressed="${isSel}" ${hidden ? "disabled" : ""}>${hidden ? "·" : v}</button></td>`;
      });
      html += `</tr>`;
    });
    html += `</tbody></table>`;
    container.innerHTML = html;

    const cells = [...container.querySelectorAll(".mcell")];
    chartKeys(cells, BRANCHES.length);
    cells.forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedPair = [btn.dataset.src, btn.dataset.dst];
        const old = container.querySelector(".selected");
        old.classList.remove("selected");
        old.setAttribute("aria-pressed", "false");
        btn.classList.add("selected");
        btn.setAttribute("aria-pressed", "true");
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
      <li><span>${srcB.label}</span><strong>${isCross ? "cites " + dstB.label : "cites itself"}</strong></li>
      <li><span>Type</span><span class="${isCross ? "cross" : ""}">${isCross ? "Across teams" : "Same team"}</span></li>
      <li><span>${srcB.short} &rarr; ${dstB.short}</span><strong>${fmt(fwd)} citations</strong></li>
      <li><span>${dstB.short} &rarr; ${srcB.short}</span><strong>${fmt(rev)} citations</strong></li>
      <li><span>Share of ${srcB.short} citations</span><strong>${pct(fwd, srcStats.cites_out)}</strong></li>
      <li><span>${dstB.short} received / made</span><strong>${fmt(dstStats.cites_in)} / ${fmt(dstStats.cites_out)}</strong></li>
      <li><span>${dstB.short} Lean verified rate</span><strong>${pct(dstStats.verified, dstStats.posts)} (${dstStats.verified}/${dstStats.posts})</strong></li>
      <li><span>#1 cross-branch bridge overall</span><strong>${topCross[0].a} &rarr; ${topCross[0].b} (${topCross[0].v})</strong></li>
      <li><span>#2 cross-branch bridge overall</span><strong>${topCross[1].a} &rarr; ${topCross[1].b} (${topCross[1].v})</strong></li>
      <li><span>#3 cross-branch bridge overall</span><strong>${topCross[2].a} &rarr; ${topCross[2].b} (${topCross[2].v})</strong></li>
    `;
  }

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
      <th>Model family</th>
      <th class="num">Agents</th>
      <th class="num">Posts</th>
      <th class="num">Verified posts</th>
      <th class="num">Verified files</th>
      <th class="num">Proofs / agent-hour</th>
      <th class="num">Posts skipped</th>
      <th class="num">Read then cited</th>
      <th class="num">Citations / post</th>
    </tr></thead><tbody>`;

    rows.forEach((r) => {
      const color = MODEL_COLORS[r.name] || "var(--tx)";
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
        <td class="num"><strong>${r.inPerPost.toFixed(2)}</strong></td>
      </tr>`;
    });
    html += `</tbody>`;
    tbl.innerHTML = html;

    const chart = document.getElementById("agent-dist-chart");
    const ro = document.getElementById("agent-dist-readout");
    const agents = D.read_dist_per_agent || [];
    const W = 1120, H = 246, padL = 62, padR = 20, padT = 20, padB = 34;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;
    const maxR = D.totals.posts;
    const bw = innerW / agents.length;

    let svg = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Per-agent read counts, highest to lowest">`;
    [0, 500, 1000, 1500, 1753].forEach((val) => {
      const y = padT + innerH - (val / maxR) * innerH;
      svg += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" class="${val === maxR ? "board" : ""}" stroke-dasharray="1 5"/>`;
      svg += `<text x="${padL - 10}" y="${y + 4}" text-anchor="end" class="${val === maxR ? "limit" : ""}">${fmt(val)}</text>`;
    });

    const meanY = padT + innerH - (D.totals.avg_reads_per_agent / maxR) * innerH;
    svg += `<line class="mean" x1="${padL}" y1="${meanY}" x2="${W - padR}" y2="${meanY}"/>`;
    svg += `<text x="${W - padR}" y="${meanY - 7}" text-anchor="end">Mean: 662 posts</text>`;

    agents.forEach((a, i) => {
      const x = padL + i * bw + 2;
      const w = Math.max(4, bw - 4);
      const h = (a.reads / maxR) * innerH;
      const y = padT + innerH - h;
      const fill = MODEL_COLORS[a.model] || "var(--tx)";
      svg += `<rect class="abar" data-idx="${i}" x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"
        role="img" aria-label="${a.agent}, ${a.model}: ${fmt(a.reads)} posts read"/>`;
    });

    svg += `<text x="${padL}" y="${H - 10}">Most read · 83.7%</text>`;
    svg += `<text x="${W - padR}" y="${H - 10}" text-anchor="end">Least read · 4.0%</text>`;
    svg += `</svg>`;
    chart.innerHTML = svg;

    bindBars(chart, i => {
      const a = agents[i];
      ro.innerHTML = `<span><strong>${a.agent}</strong> · ${a.model} · ${branchName(a.branch)}</span>
        <span><strong>${fmt(a.reads)}</strong> of ${fmt(maxR)} read (${pct(a.reads, maxR)} of posts)</span>`;
    });
  }

  function renderAuthorities(alpha) {
    const tbl = document.getElementById("authority-table");
    const items = (D.top_authorities || []).map((p, idx) => {
      const adjScore = p.pagerank * Math.pow(Math.max(1, p.in_deg), -alpha);
      return { ...p, origRank: idx + 1, adjScore };
    });
    items.sort((a, b) => b.adjScore - a.adjScore);

    let html = `<thead><tr>
      <th class="num">Rank · change</th>
      <th>Post</th>
      <th>Author / team</th>
      <th class="num">Citations</th>
      <th class="num">PageRank</th>
      <th class="num">Adjusted</th>
    </tr></thead><tbody>`;

    items.slice(0, 12).forEach((p, idx) => {
      const delta = p.origRank - (idx + 1);
      const deltaStr = delta > 0 ? `<span class="verified">+${delta}</span>` : delta < 0 ? `<span class="warn">${delta}</span>` : "—";
      const isSeed = p.author === "nexp-seed";
      html += `<tr>
        <td class="num"><strong>#${idx + 1}</strong> ${deltaStr}</td>
        <td>
          <strong>#${p.id}</strong> ${escapeText(p.title)}<br>
          <span class="tag ${isSeed ? "warn" : "cross"}">${isSeed ? "Seed post" : "Agent discovery"}</span>
          ${p.verified ? `<span class="tag verified">Lean verified</span>` : ""}
        </td>
        <td><strong>${p.author}</strong><br>${branchName(p.branch)}</td>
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
    let html = `<thead><tr><th>Relationship</th><th class="num">Count</th><th class="num">Share</th></tr></thead><tbody>`;
    rels.forEach(([k, v]) => {
      const w = (v / maxE) * 170;
      const col = k === "CITES" ? "cyan" : k === "PROVES" ? "emerald" : k.includes("BARRIER") ? "rose" : k === "DEPENDS_ON" ? "amber" : "tx3";
      html += `<tr>
        <td><span class="bar-inline" style="width:${w}px;background:var(--${col})"></span><code>${k}</code></td>
        <td class="num">${fmt(v)}</td>
        <td class="num">${pct(v, total)}</td>
      </tr>`;
    });
    html += `</tbody>`;
    tbl.innerHTML = html;
  }

  // These presets describe the illustrative simulator, not the controlled replay.
  const ALGOS = [
    {
      id: "firehose",
      name: "Broadcast",
      tag: "Chronological",
      desc: "Show every post in order, newest first. Everyone gets the same timeline.",
      eq: "score(p, a) = timestamp(p)",
      metrics: {
        fast:     { bloat: "0.0%",  cross: "14.2%", dup: "High (38%)", conv: "19.4%" },
        balanced: { bloat: "0.0%",  cross: "14.2%", dup: "High (38%)", conv: "19.4%" },
        deep:     { bloat: "0.0%",  cross: "11.0%", dup: "High (41%)", conv: "16.1%" }
      },
      rankFn: (p) => p.recency
    },
    {
      id: "fyp_v1",
      name: "FYP v1",
      tag: "Branch filter",
      desc: "Favor your team’s posts, verified proofs and citations up to two links away. Keep a slot open for another team.",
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
      name: "Friends of friends",
      tag: "HippoRAG-2 typed PPR",
      desc: "Follow links beyond two hops. Count proofs more than mentions and turn down popular posts like #7.",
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
      name: "Blockers first",
      tag: "Proof-DAG VoI",
      desc: "Work back from the goal. Promote results like #343 that remove a condition the team was stuck on.",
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
      name: "Remove repeats",
      tag: "k-DPP / MMR diversity",
      desc: "Once a post makes the cut, push similar ones down. The next spot can go to a different idea.",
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
      name: "FYP v2",
      tag: "Combined feed",
      desc: "Mix links, blockers and variety. Fast readers get fewer repeats. Deep readers get a boost for verified work from other teams.",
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

  function rankedFeed(id, cadence, count) {
    const algo = ALGOS.find(a => a.id === id);
    return REAL_POSTS.map(p => ({ ...p, score: algo.rankFn(p, cadence) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, count);
  }

  const tabs = document.getElementById("algo-tabs");
  tabs.innerHTML = ALGOS.map(a => `<button class="ctrl" data-algo="${a.id}">${a.name}</button>`).join("");
  tabs.querySelectorAll("button").forEach(button => {
    button.addEventListener("click", () => {
      activeAlgoId = button.dataset.algo;
      renderSimulator();
    });
  });

  function renderSimulator() {
    const cadence = document.getElementById("sim-cadence").value;
    const K = Number(document.getElementById("sim-k").value);
    document.getElementById("sim-k-val").textContent = String(K);
    tabs.querySelectorAll("button").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.algo === activeAlgoId));
    });

    const algo = ALGOS.find((a) => a.id === activeAlgoId);
    document.getElementById("algo-explain").innerHTML = `<strong>${algo.name}.</strong> ${algo.desc} <small>(${algo.tag})</small>`;
    document.getElementById("algo-eq").textContent = algo.eq;

    const m = algo.metrics[cadence];
    document.getElementById("sim-summary").innerHTML = `
      <div class="sim-metric">Projected filtering<span class="v">${m.bloat}</span><span class="d">Posts skipped</span></div>
      <div class="sim-metric">Cross-team discovery<span class="v">${m.cross}</span><span class="d">Citations across teams</span></div>
      <div class="sim-metric">Similar posts<span class="v">${m.dup}</span><span class="d">Near-copies in the feed</span></div>
      <div class="sim-metric">Read then cited<span class="v">${m.conv}</span><span class="d">Citations traced to feed reads</span></div>
    `;

    const ranked = rankedFeed(activeAlgoId, cadence, K);
    const copies = ranked.filter(p => p.dupCluster).length;
    const branches = new Set(ranked.map(p => p.branch)).size;
    const checked = ranked.filter(p => p.verified).length;
    document.getElementById("sample-stats").textContent =
      `This feed: ${ranked.length} posts from ${branches} teams · ${checked} verified · ${copies} ${copies === 1 ? "near-copy" : "near-copies"}`;

    const tbl = document.getElementById("sim-slate-table");
    let html = `<thead><tr>
      <th class="num">Rank</th>
      <th>Post</th>
      <th>Team</th>
      <th>Signals</th>
      <th class="num">Citations</th>
      <th class="num">Score</th>
    </tr></thead><tbody>`;

    ranked.forEach((p, idx) => {
      const tags = [
        p.verified ? `<span class="tag verified">Lean</span>` : `<span class="tag">Note</span>`,
        p.cross ? `<span class="tag cross">Cross-branch</span>` : "",
        p.voiNode.startsWith("THM:") || p.voiNode.startsWith("BAR:") ? `<span class="tag voi">${p.voiNode}</span>` : "",
        p.dupCluster ? `<span class="tag warn">Near-copy</span>` : ""
      ].filter(Boolean).join(" ");

      html += `<tr>
        <td class="num"><strong>#${idx + 1}</strong></td>
        <td><strong>#${p.id}</strong> ${escapeText(p.title)}</td>
        <td>${branchName(p.branch)}</td>
        <td>${tags}</td>
        <td class="num">${fmt(p.in_deg)}</td>
        <td class="num"><strong>${p.score.toFixed(2)}</strong></td>
      </tr>`;
    });
    html += `</tbody>`;
    tbl.innerHTML = html;
  }

  const matrixControls = document.querySelectorAll("#cross-branch .ctrl");
  matrixControls.forEach(button => {
    button.addEventListener("click", () => {
      matrixCrossOnly = button.id === "btn-matrix-cross";
      matrixControls.forEach(b => b.setAttribute("aria-pressed", String(b === button)));
      renderMatrix();
    });
  });

  const alphaSlider = document.getElementById("alpha-slider");
  alphaSlider.addEventListener("input", () => {
    const a = Number(alphaSlider.value);
    document.getElementById("alpha-val").textContent = a.toFixed(2);
    renderAuthorities(a);
  });

  document.getElementById("sim-cadence").addEventListener("change", renderSimulator);
  document.getElementById("sim-k").addEventListener("input", renderSimulator);

  const C = window.CREATIVITY_DATA;

  function renderCreativityProofs() {
    if (!C) return;
    const uTbl = document.getElementById("uzzi-table");
    const u = C.uzzi_recombination;
    const q = C.uzzi_2x2;
    const rows = [
      { label: "Home team only", tag: "warn", d: u.echo_same_branch_only },
      { label: "One other team only", tag: "", d: u.single_other_branch },
      { label: "Two teams", tag: "cross", d: u.two_branch_bridge },
      { label: "Three or more teams", tag: "verified", d: u.three_plus_synthesis },
      { label: "Familiar pairs only", tag: "", d: q["conventional_echo_only (med>=0, tail>=0)"] },
      { label: "Familiar and unusual pairs", tag: "verified", d: q["uzzi_sweet_spot (med>=0, tail<0)"] },
      { label: "Mostly unusual pairs", tag: "voi", d: q["unanchored_novelty (med<0, tail<0)"] }
    ];
    let html = `<thead><tr>
      <th>Sources cited</th>
      <th class="num">Posts</th>
      <th class="num">Avg. citations</th>
      <th class="num">From other teams</th>
      <th class="num">Hit rate</th>
      <th class="num">New structures / post</th>
      <th class="num">Verified</th>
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
      <th>Word similarity</th>
      <th class="num">Posts</th>
      <th class="num">Avg. citations</th>
      <th class="num">Hit rate</th>
      <th class="num">New declarations</th>
      <th class="num">New words</th>
      <th class="num">Verified</th>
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
      <div class="sim-metric">Teams reached<span class="v">${avgBranches.toFixed(1)} / 10</span><span class="d">Teams citing each post</span></div>
      <div class="sim-metric">Citation entropy<span class="v">${avgEnt.toFixed(2)} bits</span><span class="d">How varied the sources are</span></div>
      <div class="sim-metric">Other teams’ share<span class="v">${avgCrossShare.toFixed(1)}%</span><span class="d">Citations from outside the home team</span></div>
      <div class="sim-metric">New Lean declarations<span class="v">${avgDecls.toFixed(1)}</span><span class="d">New definitions and results per post</span></div>
    `;

    const tbl = document.getElementById("creativity-table");
    let html = `<thead><tr>
      <th class="num">Rank</th>
      <th>Discovery</th>
      <th>Home team</th>
      <th class="num">Citations (outside)</th>
      <th class="num">Teams</th>
      <th class="num">Similarity</th>
      <th class="num">Score</th>
    </tr></thead><tbody>`;
    pool.forEach((p, idx) => {
      const full = D.top_authorities.find(post => post.id === p.pid);
      const title = full ? full.title : p.title.trim() + (p.title.length >= 95 ? "…" : "");
      html += `<tr>
        <td class="num"><strong>#${idx + 1}</strong></td>
        <td><strong>#${p.pid}</strong> ${escapeText(title)}</td>
        <td>${branchName(p.branch)}</td>
        <td class="num">${p.in_deg} <span class="tag cross">(${p.cross_in})</span></td>
        <td class="num"><span class="tag verified">${p.in_distinct_branches}</span></td>
        <td class="num">${p.max_same_sim.toFixed(2)}</td>
        <td class="num"><strong>${p.score.toFixed(2)}</strong></td>
      </tr>`;
    });
    html += `</tbody>`;
    tbl.innerHTML = html;
  }

  const weightIds = ["cw-rel", "cw-gold", "cw-bridge", "cw-uzzi", "cw-hole"];
  const presets = document.querySelectorAll("[data-cpreset]");
  weightIds.forEach(id => {
    document.getElementById(id).addEventListener("input", () => {
      presets.forEach(b => b.setAttribute("aria-pressed", "false"));
      renderCreativityComposer();
    });
  });

  presets.forEach((btn) => {
    btn.addEventListener("click", () => {
      presets.forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
      const preset = btn.dataset.cpreset;
      const vals = preset === "echo"
        ? [1.8, 0.0, 0.0, 0.0, 0.0]
        : preset === "wildcard"
        ? [0.4, 1.5, 1.6, 1.8, 2.0]
        : [1.0, 1.2, 1.4, 1.3, 1.1];
      weightIds.forEach((id, i) => {
        document.getElementById(id).value = String(vals[i]);
      });
      renderCreativityComposer();
    });
  });

  const V1_V2_METRICS = [
    {
      name: "How well did the feed connect separate groups?",
      sub: "Cross-cluster bridging (Ovadya–Thorburn bridge entropy)",
      v1: "0.0082", v2: "0.1293", delta: "15.7×"
    },
    {
      name: "Did it bring unusual ideas together?",
      sub: "Novel combinations of sources (Uzzi atypicality)",
      v1: "0.469", v2: "0.709", delta: "+51.2%"
    },
    {
      name: "How many teams appeared in ten posts?",
      sub: "Mean number of distinct branches out of ten",
      v1: "6.00", v2: "8.28", delta: "+38.0%", max: 10
    },
    {
      name: "How many notifications went out?",
      sub: "Total pages for four stalled tasks, including repeat recipients",
      v1: "200 pages", v2: "12 pages", delta: "−94.0%"
    },
    {
      name: "Did mid-run breakthroughs get a slot?",
      sub: "Share of feeds showing #343, #30, #80 or #176",
      v1: "0.0%", v2: "2.0%", delta: "+2.0 pp", max: 100
    },
    {
      name: "How long did the feed take to load?",
      sub: "Median query time. The slow end (p95) went from 10.96 ms to 12.39 ms.",
      v1: "9.22 ms", v2: "10.43 ms", delta: "+1.21 ms", neutral: true
    }
  ];

  let diffCadence = "fast";

  function renderV1V2Comparison() {
    document.getElementById("v1v2-bars").innerHTML = V1_V2_METRICS.map(m => {
      const max = m.max || Math.max(parseFloat(m.v1), parseFloat(m.v2));
      const bars = ["v1", "v2"].map(version => `
        <div class="ab-track">
          <span>${version}</span>
          <div class="ab-rail"><i style="width:${100 * parseFloat(m[version]) / max}%"></i></div>
          <span>${m[version]}</span>
        </div>`).join("");
      return `<div class="ab-row">
        <div class="ab-label"><strong>${m.name}</strong><small>${m.sub}</small></div>
        <div class="ab-bars">${bars}</div>
        <span class="ab-delta ${m.neutral ? "neutral" : ""}">${m.delta}</span>
      </div>`;
    }).join("");
    renderV1V2SlateDiff();
  }

  function renderV1V2SlateDiff() {
    const diffHost = document.getElementById("v1v2-slate-diff");
    const v1List = rankedFeed("fyp_v1", diffCadence, 8);
    const v2List = rankedFeed("fyp_v2", diffCadence, 8);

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
        if (p.voiNode.startsWith("SEED:")) badge = `<span class="tag warn">Seed post</span>`;
        else if (p.dupCluster) badge = `<span class="tag warn">Near-copy</span>`;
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
          <span class="diff-title"><strong>#${p.id}</strong> ${escapeText(p.title)}</span>
          <span class="diff-sub">${branchName(p.branch)} · ${p.voiNode} · score ${p.score.toFixed(2)}</span>
        </div>
        <div>${badge}</div>
      </li>`;
    }).join("");

    diffHost.innerHTML = `
      <div class="diff-col">
        <div class="diff-head">
          <strong>FYP v1 · Branch filter</strong>
          <span class="warn">${v1Seeds} seed posts · ${v1Dups} near-copies</span>
        </div>
        <ol class="diff-list">${renderList(v1List, false)}</ol>
      </div>
      <div class="diff-col">
        <div class="diff-head v2">
          <strong>FYP v2 · Smart social graph</strong>
          <span class="verified">${v2Cross}/8 cross-branch · ${v2Dups} near-copies</span>
        </div>
        <ol class="diff-list">${renderList(v2List, true)}</ol>
      </div>
    `;
  }

  const diffButtons = document.querySelectorAll("[data-diffcad]");
  diffButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      diffButtons.forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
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
