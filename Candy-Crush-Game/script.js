(() => {
  "use strict";
  const N = 8, TYPES = ["🍬", "🍭", "🍩", "🍪", "🧁", "🍫"];
  const LEVELS = Array.from({ length: 15 }, (_, i) => ({ target: 500 + (i + 1) * 220, moves: 20 + Math.floor((i + 1) / 2), types: i < 3 ? 5 : 6 }));
  const boardEl = document.getElementById("board"); const inner = document.createElement("div"); inner.className = "inner"; boardEl.appendChild(inner);
  let lvl = 1, grid, score, moves, busy = false, sel = null, idc = 0, hintT, shuffles, ended;
  const els = new Map();
  const prog = AK.store.get("candy.prog", { unlocked: 1, stars: {} });

  AK.bar({ title: "Candy Crush", stats: [["lvl", "⭐ Lv", 1], ["moves", "👆", 0], ["score", "🍬", 0]] });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const cfg = () => LEVELS[lvl - 1];
  const newC = (t) => ({ id: ++idc, t: t ?? Math.floor(Math.random() * cfg().types), sp: null });

  function startLevel(n) {
    lvl = n; score = 0; moves = cfg().moves; shuffles = 1; ended = false; sel = null;
    inner.innerHTML = ""; els.clear();
    do {
      grid = Array.from({ length: N }, () => Array(N).fill(null));
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        let t; do { t = Math.floor(Math.random() * cfg().types); } while ((c >= 2 && grid[r][c - 1].t === t && grid[r][c - 2].t === t) || (r >= 2 && grid[r - 1][c].t === t && grid[r - 2][c].t === t));
        grid[r][c] = newC(t);
      }
    } while (!hasMove());
    render(true); hud(); idleHint();
  }
  function render(drop) {
    const seen = new Set();
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const x = grid[r][c]; if (!x) continue; seen.add(x.id);
      let el = els.get(x.id);
      if (!el) {
        el = document.createElement("div"); el.className = "c"; el.innerHTML = "<span></span>";
        el.style.transition = "none"; el.style.transform = `translate(${c * 100}%, ${(drop ? -N + r - 1 : -1 - (x.fall || 0)) * 100}%)`;
        inner.appendChild(el); els.set(x.id, el);
        void el.offsetWidth; el.style.transition = "";
      }
      el.dataset.r = r; el.dataset.c = c;
      el.style.transform = `translate(${c * 100}%, ${r * 100}%)`;
      el.firstChild.innerHTML = (x.sp === "b" ? "🌈" : TYPES[x.t]) + (x.sp === "w" ? "<i>💥</i>" : x.sp === "h" || x.sp === "v" ? "<i>⚡</i>" : "");
      el.className = "c" + (x.sp ? " sp-" + x.sp : "") + (sel && sel.r === r && sel.c === c ? " sel" : "");
    }
    for (const [id, el] of els) if (!seen.has(id)) { el.classList.add("gone"); els.delete(id); setTimeout(() => el.remove(), 220); }
  }
  // ---------- matching ----------
  function findRuns() {
    const runs = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N;) {
      const t = grid[r][c] && grid[r][c].sp !== "b" ? grid[r][c].t : -1; let e = c + 1;
      while (t >= 0 && e < N && grid[r][e] && grid[r][e].sp !== "b" && grid[r][e].t === t) e++;
      if (t >= 0 && e - c >= 3) runs.push({ dir: "h", cells: [...Array(e - c)].map((_, k) => [r, c + k]) });
      c = e;
    }
    for (let c = 0; c < N; c++) for (let r = 0; r < N;) {
      const t = grid[r][c] && grid[r][c].sp !== "b" ? grid[r][c].t : -1; let e = r + 1;
      while (t >= 0 && e < N && grid[e][c] && grid[e][c].sp !== "b" && grid[e][c].t === t) e++;
      if (t >= 0 && e - r >= 3) runs.push({ dir: "v", cells: [...Array(e - r)].map((_, k) => [r + k, c]) });
      r = e;
    }
    return runs;
  }
  function hasMove() {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      if (grid[r][c].sp === "b") return true;
      for (const [dr, dc] of [[0, 1], [1, 0]]) {
        const r2 = r + dr, c2 = c + dc; if (r2 >= N || c2 >= N) continue;
        swapCells(r, c, r2, c2); const ok = findRuns().length > 0; swapCells(r, c, r2, c2);
        if (ok) return [[r, c], [r2, c2]];
      }
    }
    return false;
  }
  const swapCells = (r1, c1, r2, c2) => { const t = grid[r1][c1]; grid[r1][c1] = grid[r2][c2]; grid[r2][c2] = t; };

  // ---------- resolving ----------
  async function resolve(swapPos) {
    let chain = 0;
    for (;;) {
      const runs = findRuns(); if (!runs.length) break;
      chain++;
      const kill = new Set(), make = [];
      const key = (r, c) => r * N + c;
      // specials: intersections -> wrapped, 5-run -> rainbow, 4-run -> striped
      const count = new Map();
      runs.forEach(run => run.cells.forEach(([r, c]) => { kill.add(key(r, c)); count.set(key(r, c), (count.get(key(r, c)) || 0) + 1); }));
      const used = new Set();
      runs.forEach(run => {
        const inSwap = swapPos && run.cells.find(([r, c]) => swapPos.some(p => p[0] === r && p[1] === c));
        const at = inSwap || run.cells[Math.floor(run.cells.length / 2)];
        const k = key(at[0], at[1]);
        const t = grid[at[0]][at[1]].t;
        if (run.cells.length >= 5) { if (!used.has(k)) { make.push({ at, t, sp: "b" }); used.add(k); } }
        else {
          const cross = run.cells.find(([r, c]) => count.get(key(r, c)) > 1);
          if (cross) { const kk = key(cross[0], cross[1]); if (!used.has(kk)) { make.push({ at: cross, t, sp: "w" }); used.add(kk); } }
          else if (run.cells.length === 4 && !used.has(k)) { make.push({ at, t, sp: run.dir === "h" ? "v" : "h" }); used.add(k); }
        }
      });
      const cleared = explode(kill, make.map(m => key(m.at[0], m.at[1])));
      gain(cleared * 10 * chain + make.length * 40, chain);
      make.forEach(m => { grid[m.at[0]][m.at[1]] = Object.assign(newC(m.t), { sp: m.sp }); });
      if (make.length) AK.beep(1000, .12, "triangle");
      render(); await sleep(230);
      gravity(); render(); await sleep(260);
      swapPos = null;
    }
    if (chain >= 3) { AK.toast(chain >= 5 ? "🍭 SWEET!!" : chain >= 4 ? "🍬 Delicious!" : "😋 Tasty!"); }
  }
  /** clears a set of cell keys, chaining specials. keepKeys are cells that will receive a new special. Returns count. */
  function explode(kill, keepKeys = []) {
    const queue = [...kill], done = new Set();
    while (queue.length) {
      const k = queue.pop(); if (done.has(k)) continue; done.add(k);
      const r = Math.floor(k / N), c = k % N, x = grid[r][c]; if (!x) continue;
      if (x.sp === "h") for (let cc = 0; cc < N; cc++) queue.push(r * N + cc);
      if (x.sp === "v") for (let rr = 0; rr < N; rr++) queue.push(rr * N + c);
      if (x.sp === "w") for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < N && cc >= 0 && cc < N) queue.push(rr * N + cc); }
      if (x.sp === "b") { const t = AK.pick(grid.flat().filter(y => y && y.sp !== "b")).t; grid.flat().forEach((y, i) => { if (y && y.t === t) queue.push(i); }); }
    }
    let n = 0;
    done.forEach(k => { const r = Math.floor(k / N), c = k % N; if (grid[r][c]) { n++; grid[r][c] = null; } });
    AK.beep(500 + Math.min(n, 20) * 25, .07, "triangle");
    return n;
  }
  function gravity() {
    for (let c = 0; c < N; c++) {
      let w = N - 1;
      for (let r = N - 1; r >= 0; r--) if (grid[r][c]) { const x = grid[r][c]; grid[r][c] = null; grid[w][c] = x; w--; }
      let k = 0;
      for (let r = w; r >= 0; r--) { grid[r][c] = newC(); grid[r][c].fall = k++; }
    }
  }
  function gain(p, chain) {
    score += p; hud(true);
    if (p > 0 && chain > 1) { const r = boardEl.getBoundingClientRect(); AK.float(r.left + r.width / 2, r.top + r.height / 2, `+${p} x${chain}`, "#fde047"); }
  }

  // ---------- player moves ----------
  async function trySwap(a, b) {
    if (busy || ended || moves <= 0) return;
    if (Math.abs(a.r - b.r) + Math.abs(a.c - b.c) !== 1) return;
    busy = true; sel = null; clearHint();
    const A = grid[a.r][a.c], B = grid[b.r][b.c];
    swapCells(a.r, a.c, b.r, b.c); render(); await sleep(200);
    if (A.sp === "b" || B.sp === "b") {
      moves--;
      const other = A.sp === "b" ? B : A, kill = new Set();
      if (A.sp === "b" && B.sp === "b") grid.flat().forEach((_, i) => kill.add(i));
      else { grid.flat().forEach((y, i) => { if (y && y.t === other.t) kill.add(i); }); grid.flat().forEach((y, i) => { if (y && y.sp === "b" && y !== other) kill.add(i); }); }
      AK.beep(1200, .2, "triangle");
      gain(explode(kill) * 15, 1); render(); await sleep(230); gravity(); render(); await sleep(260);
      await resolve(null);
    } else if (findRuns().length) {
      moves--; await resolve([[a.r, a.c], [b.r, b.c]]);
    } else {
      AK.beep(200, .08); swapCells(a.r, a.c, b.r, b.c); render(); await sleep(200);
    }
    if (!hasMove()) { AK.toast("No moves — shuffling!"); await sleep(400); doShuffle(true); await sleep(300); }
    busy = false; hud(); check(); idleHint();
  }
  function doShuffle(free) {
    if (!free) { if (!shuffles || busy) return AK.toast(shuffles ? "Wait…" : "No shuffles left"); shuffles--; }
    const all = grid.flat();
    do { AK.shuffle(all); for (let i = 0; i < all.length; i++) grid[Math.floor(i / N)][i % N] = all[i]; } while (findRuns().length || !hasMove());
    render(); hud(); AK.beep(700, .1);
  }
  function check() {
    const t = cfg().target;
    if (score >= t && !ended) {
      ended = true;
      const bonus = moves * 60; score += bonus;
      const stars = score >= t * 2 ? 3 : score >= t * 1.5 ? 2 : 1;
      prog.stars[lvl] = Math.max(prog.stars[lvl] || 0, stars); prog.unlocked = Math.max(prog.unlocked, Math.min(lvl + 1, LEVELS.length)); AK.store.set("candy.prog", prog);
      hud(); AK.confetti(); AK.chord(); AK.award(10 + lvl * 4 + stars * 4, `level ${lvl}`);
      AK.show({ icon: "🍭", title: `Level ${lvl} complete!`, stars, html: `Score <b>${score}</b>${moves ? ` (incl. +${bonus} for ${moves} spare moves)` : ""}`,
        buttons: [...(lvl < LEVELS.length ? [{ label: `▶ Level ${lvl + 1}`, onClick: () => startLevel(lvl + 1) }] : [{ label: "🏆 You beat every level!", onClick: showMap }]), { label: "↻ Replay", ghost: true, onClick: () => startLevel(lvl) }, { label: "🗺️ Level map", ghost: true, onClick: showMap }] });
    } else if (moves <= 0 && !ended) {
      ended = true; AK.chord(false);
      AK.show({ icon: "😢", title: "Out of moves", html: `You scored <b>${score}</b> of <b>${t}</b>. So close!`, buttons: [{ label: "↻ Try again", onClick: () => startLevel(lvl) }, { label: "🗺️ Level map", ghost: true, onClick: showMap }] });
    }
  }
  function hud(bump) {
    const t = cfg().target;
    AK.set("lvl", lvl); AK.set("moves", moves, true); AK.set("score", score, bump);
    document.getElementById("target").textContent = t;
    document.getElementById("prog").style.width = Math.min(100, score / (t * 2) * 100) + "%";
    const s = score >= t * 2 ? 3 : score >= t * 1.5 ? 2 : score >= t ? 1 : 0;
    document.getElementById("stars").textContent = "⭐".repeat(s) + "☆".repeat(3 - s);
    document.getElementById("shufN").textContent = shuffles;
  }
  function showMap() {
    AK.show({ icon: "🗺️", title: "Candy Levels", opts: `<div class="lvls">${LEVELS.map((_, i) => `<button data-l="${i + 1}" ${i + 1 > prog.unlocked ? "disabled" : ""}>${i + 1 > prog.unlocked ? "🔒" : i + 1}<small>${"⭐".repeat(prog.stars[i + 1] || 0) || "&nbsp;"}</small></button>`).join("")}</div>`,
      buttons: [{ label: "Close", ghost: true }], onRender: ov => ov.querySelectorAll("[data-l]").forEach(b => b.onclick = () => { AK.hide(); startLevel(+b.dataset.l); }) });
  }
  let hintEl = null;
  function clearHint() { clearTimeout(hintT); if (hintEl) hintEl.forEach(e => e && e.classList.remove("hint")); hintEl = null; }
  function idleHint() {
    clearHint();
    hintT = setTimeout(() => { const m = hasMove(); if (!m || busy) return; hintEl = m.map(([r, c]) => els.get(grid[r][c].id)); hintEl.forEach(e => e && e.classList.add("hint")); }, 6000);
  }

  // input: tap-tap or swipe
  let down = null;
  inner.addEventListener("pointerdown", e => {
    const el = e.target.closest(".c"); if (!el || busy) return;
    down = { r: +el.dataset.r, c: +el.dataset.c, x: e.clientX, y: e.clientY, swiped: false };
  });
  inner.addEventListener("pointermove", e => {
    if (!down || down.swiped) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 18) {
      down.swiped = true;
      const t = Math.abs(dx) > Math.abs(dy) ? { r: down.r, c: down.c + Math.sign(dx) } : { r: down.r + Math.sign(dy), c: down.c };
      if (t.r >= 0 && t.r < N && t.c >= 0 && t.c < N) trySwap({ r: down.r, c: down.c }, t);
    }
  });
  inner.addEventListener("pointerup", () => {
    if (!down || down.swiped) { down = null; return; }
    const p = { r: down.r, c: down.c }; down = null;
    if (sel && Math.abs(sel.r - p.r) + Math.abs(sel.c - p.c) === 1) return trySwap(sel, p);
    sel = sel && sel.r === p.r && sel.c === p.c ? null : p; AK.beep(600, .03); render();
  });
  document.getElementById("mapBtn").onclick = showMap;
  document.getElementById("shuffleBtn").onclick = () => doShuffle(false);
  window.__candy = { grid: () => grid, trySwap, hasMove };
  startLevel(Math.min(prog.unlocked, LEVELS.length));
  if (prog.unlocked > 1) showMap();
})();
