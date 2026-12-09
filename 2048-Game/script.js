(() => {
  "use strict";
  const COLORS = { 2: "#64748b", 4: "#78716c", 8: "#f97316", 16: "#ef4444", 32: "#ec4899", 64: "#d946ef", 128: "#8b5cf6", 256: "#6366f1", 512: "#3b82f6", 1024: "#06b6d4", 2048: "#facc15", 4096: "#22c55e", 8192: "#14b8a6" };
  const boardEl = document.getElementById("board"), tilesEl = document.getElementById("tiles"), cellsEl = document.getElementById("cells");
  let n = AK.store.get("2048.size", 4);
  let grid, score, undoStack, undos, won, idc = 0, maxTile, awarded;

  AK.bar({ title: "2048 Infinity", stats: [["score", "⭐", 0], ["best", "🏆", 0], ["max", "🔝", 2]] });
  AK.seg(document.getElementById("sizeSeg"), [["4", "4×4"], ["5", "5×5"], ["6", "6×6"]], String(n), v => { n = +v; AK.store.set("2048.size", n); start(); });

  function start() {
    boardEl.style.setProperty("--n", n);
    boardEl.style.setProperty("--fs", (n === 4 ? 9.5 : n === 5 ? 7.4 : 6) + "cqw");
    cellsEl.innerHTML = "<div></div>".repeat(n * n);
    grid = Array.from({ length: n }, () => Array(n).fill(null));
    score = 0; undoStack = []; undos = 3; won = false; maxTile = 2; awarded = AK.store.get("2048.awarded." + n, 64);
    add(); add(); render(); hud();
  }
  function empties() { const e = []; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!grid[r][c]) e.push([r, c]); return e; }
  function add() { const e = empties(); if (!e.length) return; const [r, c] = AK.pick(e); grid[r][c] = { id: ++idc, v: Math.random() < .9 ? 2 : 4, isNew: true }; }
  function snapshot() { return { g: grid.map(row => row.map(t => t && { id: t.id, v: t.v })), s: score }; }

  function move(dir) {
    if (AK.isShown()) return;
    const before = snapshot();
    let moved = false, gained = 0;
    grid.forEach(row => row.forEach(t => { if (t) { t.isNew = false; t.merged = false; } }));
    for (let i = 0; i < n; i++) {
      // collect the line in move order
      const line = [];
      for (let j = 0; j < n; j++) {
        const [r, c] = dir === "left" ? [i, j] : dir === "right" ? [i, n - 1 - j] : dir === "up" ? [j, i] : [n - 1 - j, i];
        line.push([r, c]);
      }
      const tiles = line.map(([r, c]) => grid[r][c]).filter(Boolean);
      const out = [];
      for (let k = 0; k < tiles.length; k++) {
        if (k + 1 < tiles.length && tiles[k].v === tiles[k + 1].v) {
          const t = { id: tiles[k].id, v: tiles[k].v * 2, merged: true, gone: tiles[k + 1].id };
          gained += t.v; out.push(t); k++;
        } else out.push(tiles[k]);
      }
      line.forEach(([r, c], j) => {
        const t = out[j] || null;
        if ((grid[r][c] && grid[r][c].id) !== (t && t.id) || (t && t.merged)) moved = true;
        grid[r][c] = t;
      });
    }
    if (!moved) return;
    undoStack.push(before); if (undoStack.length > 20) undoStack.shift();
    score += gained;
    if (gained) AK.beep(300 + Math.log2(gained) * 60, .07, "triangle"); else AK.beep(220, .03);
    add(); render(true); hud(gained);
    checkMilestones();
    if (!canMove()) setTimeout(over, 350);
  }
  function canMove() {
    if (empties().length) return true;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const v = grid[r][c].v;
      if ((c + 1 < n && grid[r][c + 1].v === v) || (r + 1 < n && grid[r + 1][c].v === v)) return true;
    }
    return false;
  }
  function checkMilestones() {
    let m = 0; grid.forEach(row => row.forEach(t => { if (t && t.v > m) m = t.v; }));
    if (m > maxTile) {
      maxTile = m;
      if (m >= 128 && m > awarded) { awarded = m; AK.store.set("2048.awarded." + n, m); AK.award(Math.log2(m) * 4, `reached ${m}`); }
      if (m >= 256) AK.toast(`🔥 ${m} tile!`);
    }
    if (m >= 2048 && !won) {
      won = true; AK.confetti(); AK.chord();
      AK.show({ icon: "🏆", title: "You made 2048!", html: `Score <b>${score}</b>. Keep going for 4096 and beyond?`, buttons: [{ label: "▶ Keep going" }, { label: "↻ New game", ghost: true, onClick: start }] });
    }
  }
  function over() {
    const b = AK.best("2048." + n, score);
    AK.chord(false);
    AK.show({ icon: b.isNew ? "🏆" : "🧱", title: b.isNew ? "New best score!" : "No moves left", html: `Score <b>${score}</b> · Biggest tile <b>${maxTile}</b> · Best <b>${b.best}</b>`,
      buttons: [{ label: "↻ Play again", onClick: start }, ...(undos > 0 && undoStack.length ? [{ label: `↶ Undo last move (${undos} left)`, ghost: true, onClick: undo }] : [])] });
    hud();
  }
  function undo() {
    if (!undos || !undoStack.length) { AK.toast(undos ? "Nothing to undo" : "No undos left"); return; }
    const s = undoStack.pop(); undos--;
    grid = s.g.map(row => row.map(t => t && { id: t.id, v: t.v })); score = s.s;
    render(); hud(); AK.beep(440, .06);
  }
  function hud(gained) {
    AK.set("score", score, !!gained); AK.set("best", Math.max(AK.getBest("2048." + n), score)); AK.set("max", maxTile);
    document.getElementById("undoN").textContent = undos;
    const goal = Math.max(128, maxTile * 2), prev = goal / 2;
    document.getElementById("goal").textContent = goal;
    document.getElementById("goalBar").style.width = Math.min(100, (Math.log2(maxTile) - 1) / (Math.log2(goal) - 1) * 100) + "%";
  }
  const els = new Map();
  function render() {
    const seen = new Set();
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const t = grid[r][c]; if (!t) continue;
      seen.add(t.id);
      let el = els.get(t.id);
      if (!el) { el = document.createElement("div"); el.className = "tile"; el.innerHTML = "<span></span>"; tilesEl.appendChild(el); els.set(t.id, el); }
      el.style.transform = `translate(calc(${c} * (100% + var(--gap))), calc(${r} * (100% + var(--gap))))`;
      el.firstChild.textContent = t.v;
      el.style.background = COLORS[t.v] || "#0f172a";
      el.style.setProperty("--k", t.v >= 1024 ? .72 : t.v >= 128 ? .85 : 1);
      el.classList.toggle("new", !!t.isNew); el.classList.toggle("merged", !!t.merged);
      if (t.merged) { el.firstChild.style.animation = "none"; void el.offsetWidth; el.firstChild.style.animation = ""; }
    }
    for (const [id, el] of els) if (!seen.has(id)) { el.remove(); els.delete(id); }
  }

  document.addEventListener("keydown", e => {
    const k = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", a: "left", d: "right", w: "up", s: "down" }[e.key];
    if (k) { e.preventDefault(); move(k); }
    if ((e.key === "z" && (e.ctrlKey || e.metaKey)) || e.key === "u") undo();
  });
  let sx, sy, tracking = false;
  boardEl.addEventListener("pointerdown", e => { sx = e.clientX; sy = e.clientY; tracking = true; });
  boardEl.addEventListener("pointerup", e => {
    if (!tracking) return; tracking = false;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
  });
  boardEl.addEventListener("pointercancel", () => tracking = false);
  boardEl.addEventListener("touchmove", e => e.preventDefault(), { passive: false });
  document.getElementById("undoBtn").onclick = undo;
  document.getElementById("newBtn").onclick = () => AK.show({ icon: "↻", title: "Start a new game?", html: "Your current board will be lost.", buttons: [{ label: "Yes, new game", onClick: start }, { label: "Cancel", ghost: true }] });
  start();
})();
