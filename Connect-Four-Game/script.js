(() => {
  "use strict";
  const R = 6, C = 7;
  const board = document.getElementById("board"), turnEl = document.getElementById("turn");
  let mode = AK.store.get("c4.mode", "ai"), diff = AK.store.get("c4.diff", "medium");
  let g, turn, over, history, starter = "R", busy = false;
  const score = AK.store.get("c4.score", { R: 0, Y: 0, D: 0 });

  AK.bar({ title: "Connect 4", stats: [["r", "🔴", score.R], ["d", "🤝", score.D], ["y", "🟡", score.Y]] });
  AK.seg(document.getElementById("modeSeg"), [["ai", "🤖 vs CPU"], ["pvp", "👥 2 Players"]], mode, v => { mode = v; AK.store.set("c4.mode", v); diffEl.style.display = v === "ai" ? "" : "none"; newRound(); });
  const diffEl = document.getElementById("diffSeg");
  AK.seg(diffEl, [["easy", "😊 Easy"], ["medium", "🤔 Medium"], ["hard", "🧠 Hard"]], diff, v => { diff = v; AK.store.set("c4.diff", v); newRound(); });
  diffEl.style.display = mode === "ai" ? "" : "none";

  board.innerHTML = [...Array(C)].map((_, c) => `<div class="col" data-c="${c}" role="button" tabindex="0" aria-label="Column ${c + 1}">${[...Array(R)].map((_, r) => `<div class="slot"><div id="s${r}${c}"></div></div>`).join("")}</div>`).join("");

  function newRound() {
    g = Array.from({ length: R }, () => Array(C).fill(null)); history = []; over = false; turn = starter; busy = false;
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const s = document.getElementById(`s${r}${c}`); s.className = ""; }
    paint();
    if (mode === "ai" && turn === "Y") cpu();
  }
  const lowest = (b, c) => { for (let r = R - 1; r >= 0; r--) if (!b[r][c]) return r; return -1; };
  function drop(c) {
    if (over || busy) return false;
    const r = lowest(g, c); if (r < 0) { AK.beep(150, .05); return false; }
    g[r][c] = turn; history.push([r, c]);
    const s = document.getElementById(`s${r}${c}`);
    s.style.setProperty("--d", r + 1); s.style.setProperty("--t", (.18 + r * .05) + "s");
    s.className = turn;
    setTimeout(() => AK.beep(260 + r * 30, .06, "triangle"), (180 + r * 50));
    const line = winLine(g, r, c);
    if (line) { over = true; setTimeout(() => end(turn === "R" ? "R" : "Y", line), 450 + r * 50); return true; }
    if (g[0].every(Boolean)) { over = true; setTimeout(() => end("D"), 500); return true; }
    turn = turn === "R" ? "Y" : "R"; paint();
    if (mode === "ai" && turn === "Y") cpu();
    return true;
  }
  function winLine(b, r, c) {
    const p = b[r][c];
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const cells = [[r, c]];
      for (const s of [1, -1]) { let rr = r + dr * s, cc = c + dc * s; while (rr >= 0 && rr < R && cc >= 0 && cc < C && b[rr][cc] === p) { cells.push([rr, cc]); rr += dr * s; cc += dc * s; } }
      if (cells.length >= 4) return cells;
    }
    return null;
  }
  function end(w, line) {
    turn = w;
    score[w]++; AK.store.set("c4.score", score);
    AK.set("r", score.R, w === "R"); AK.set("y", score.Y, w === "Y"); AK.set("d", score.D, w === "D");
    if (line) line.forEach(([r, c]) => document.getElementById(`s${r}${c}`).classList.add("win"));
    starter = starter === "R" ? "Y" : "R";
    let title = w === "D" ? "Draw — board full!" : mode === "ai" ? (w === "R" ? "You win! 🏆" : "CPU wins 🤖") : (w === "R" ? "Red wins! 🏆" : "Yellow wins! 🏆");
    if (w === "R" && mode === "ai") { AK.confetti(); AK.chord(); AK.award({ easy: 8, medium: 20, hard: 45 }[diff], "beat the CPU"); }
    else if (w !== "D" && mode === "pvp") { AK.confetti(80); AK.chord(); }
    else AK.chord(false);
    turnEl.textContent = title;
    setTimeout(() => AK.show({ icon: w === "D" ? "🤝" : w === "R" ? "🔴" : "🟡", title, html: `🔴 ${score.R} · 🤝 ${score.D} · 🟡 ${score.Y}`, buttons: [{ label: "▶ Next round", onClick: newRound }] }), 1200);
  }
  function paint() {
    const who = mode === "ai" ? (turn === "R" ? "Your turn" : "🤖 CPU is thinking…") : (turn === "R" ? "Red's turn" : "Yellow's turn");
    turnEl.innerHTML = `<i class="${turn}"></i> ${who}`;
  }
  function undo() {
    if (busy || !history.length) return;
    const steps = mode === "ai" ? Math.min(2, history.length) : 1;
    if (over) return AK.toast("Round is over");
    for (let i = 0; i < steps; i++) {
      const [r, c] = history.pop(); g[r][c] = null; document.getElementById(`s${r}${c}`).className = "";
      turn = turn === "R" ? "Y" : "R";
    }
    if (mode === "ai" && turn === "Y") { turn = "R"; }
    paint(); AK.beep(400, .05);
  }

  // ---------- CPU: alpha-beta with window scoring ----------
  function cpu() {
    busy = true; paint();
    setTimeout(() => {
      const depth = { easy: 2, medium: 4, hard: 6 }[diff];
      let col;
      if (diff === "easy" && Math.random() < .35) { const ok = [...Array(C).keys()].filter(c => lowest(g, c) >= 0); col = AK.pick(ok); }
      else col = search(depth);
      busy = false; drop(col);
    }, 350);
  }
  const ORDER = [3, 2, 4, 1, 5, 0, 6];
  function evalWindow(w) {
    const y = w.filter(v => v === "Y").length, r = w.filter(v => v === "R").length, e = 4 - y - r;
    if (y === 4) return 1000; if (y === 3 && e === 1) return 6; if (y === 2 && e === 2) return 2;
    if (r === 3 && e === 1) return -8; if (r === 2 && e === 2) return -2;
    return 0;
  }
  function evaluate(b) {
    let s = 0;
    for (let r = 0; r < R; r++) { if (b[r][3] === "Y") s += 3; else if (b[r][3] === "R") s -= 3; }
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const er = r + dr * 3, ec = c + dc * 3; if (er < 0 || er >= R || ec < 0 || ec >= C) continue;
      s += evalWindow([0, 1, 2, 3].map(k => b[r + dr * k][c + dc * k]));
    }
    return s;
  }
  function search(depth) {
    let best = -Infinity, bestCols = [];
    for (const c of ORDER) {
      const r = lowest(g, c); if (r < 0) continue;
      g[r][c] = "Y";
      const v = winLine(g, r, c) ? 100000 : ab(depth - 1, -Infinity, Infinity, false);
      g[r][c] = null;
      if (v > best) { best = v; bestCols = [c]; } else if (v === best) bestCols.push(c);
    }
    return bestCols[0];
  }
  function ab(d, a, b, maxing) {
    if (d === 0) return evaluate(g);
    let any = false;
    if (maxing) {
      let v = -Infinity;
      for (const c of ORDER) { const r = lowest(g, c); if (r < 0) continue; any = true; g[r][c] = "Y"; const s = winLine(g, r, c) ? 100000 + d : ab(d - 1, a, b, false); g[r][c] = null; v = Math.max(v, s); a = Math.max(a, v); if (a >= b) break; }
      return any ? v : 0;
    }
    let v = Infinity;
    for (const c of ORDER) { const r = lowest(g, c); if (r < 0) continue; any = true; g[r][c] = "R"; const s = winLine(g, r, c) ? -100000 - d : ab(d - 1, a, b, true); g[r][c] = null; v = Math.min(v, s); b = Math.min(b, v); if (a >= b) break; }
    return any ? v : 0;
  }

  board.addEventListener("click", e => {
    const col = e.target.closest(".col"); if (!col) return;
    if (mode === "ai" && turn === "Y") return;
    drop(+col.dataset.c);
  });
  board.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const col = e.target.closest(".col"); if (col && !(mode === "ai" && turn === "Y")) drop(+col.dataset.c); } });
  document.addEventListener("keydown", e => { const n = +e.key; if (n >= 1 && n <= 7 && !(mode === "ai" && turn === "Y")) drop(n - 1); });
  document.getElementById("undoBtn").onclick = undo;
  document.getElementById("restartBtn").onclick = newRound;
  newRound();
})();
