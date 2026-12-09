(() => {
  "use strict";
  const board = document.getElementById("board"), turnEl = document.getElementById("turn");
  let mode = AK.store.get("ttt.mode", "ai"), diff = AK.store.get("ttt.diff", "hard"), n = AK.store.get("ttt.n", 3);
  let cells, turn, over, starter = "X", score = AK.store.get("ttt.score", { X: 0, O: 0, D: 0 }), lines, need;

  AK.bar({ title: "Tic-Tac-Toe", stats: [["x", "❌", score.X], ["d", "🤝", score.D], ["o", "⭕", score.O]] });
  AK.seg(document.getElementById("modeSeg"), [["ai", "🤖 vs Computer"], ["pvp", "👥 2 Players"]], mode, v => { mode = v; AK.store.set("ttt.mode", v); paintDiff(); newRound(); });
  const diffEl = document.getElementById("diffSeg");
  AK.seg(diffEl, [["easy", "😊 Easy"], ["medium", "🤔 Medium"], ["hard", "🧠 Unbeatable"]], diff, v => { diff = v; AK.store.set("ttt.diff", v); newRound(); });
  AK.seg(document.getElementById("sizeSeg"), [["3", "3×3"], ["4", "4×4"]], String(n), v => { n = +v; AK.store.set("ttt.n", n); newRound(); });
  function paintDiff() { diffEl.style.display = mode === "ai" ? "" : "none"; }

  function buildLines() {
    need = n; lines = [];
    for (let r = 0; r < n; r++) { lines.push([...Array(n)].map((_, c) => r * n + c)); lines.push([...Array(n)].map((_, c) => c * n + r)); }
    lines.push([...Array(n)].map((_, i) => i * n + i)); lines.push([...Array(n)].map((_, i) => i * n + (n - 1 - i)));
  }
  function newRound() {
    buildLines();
    cells = Array(n * n).fill(null); over = false; turn = starter;
    board.style.setProperty("--n", n); board.style.setProperty("--fs", n === 3 ? "20cqw" : "14cqw");
    board.innerHTML = cells.map((_, i) => `<button class="sq" data-i="${i}" aria-label="Square ${i + 1}"></button>`).join("");
    paintTurn();
    if (mode === "ai" && turn === "O") setTimeout(aiMove, 450);
  }
  function winner(b) {
    for (const L of lines) { const v = b[L[0]]; if (v && L.every(i => b[i] === v)) return { v, L }; }
    return b.every(Boolean) ? { v: "D" } : null;
  }
  function place(i) {
    if (over || cells[i]) return;
    cells[i] = turn;
    const sq = board.children[i]; sq.classList.add(turn); sq.innerHTML = `<span>${turn}</span>`;
    AK.beep(turn === "X" ? 620 : 480, .07, "triangle");
    const w = winner(cells);
    if (w) return end(w);
    turn = turn === "X" ? "O" : "X"; paintTurn();
    if (mode === "ai" && turn === "O") setTimeout(aiMove, 380);
  }
  function paintTurn() {
    turnEl.className = "turn glass " + turn.toLowerCase();
    turnEl.textContent = mode === "ai" ? (turn === "X" ? "Your turn (X)" : "🤖 Computer is thinking…") : `Player ${turn}'s turn`;
  }
  function end(w) {
    over = true;
    if (w.L) w.L.forEach(i => board.children[i].classList.add("win"));
    score[w.v]++; AK.store.set("ttt.score", score);
    AK.set("x", score.X, w.v === "X"); AK.set("o", score.O, w.v === "O"); AK.set("d", score.D, w.v === "D");
    starter = starter === "X" ? "O" : "X";
    let title, icon;
    if (w.v === "D") { title = "It's a draw!"; icon = "🤝"; AK.beep(400, .2); }
    else if (mode === "ai") {
      if (w.v === "X") { title = "You win!"; icon = "🏆"; AK.chord(); AK.confetti(); AK.award({ easy: 5, medium: 12, hard: 30 }[diff] + (n === 4 ? 10 : 0), "beat the computer"); }
      else { title = "Computer wins"; icon = "🤖"; AK.chord(false); }
    } else { title = `Player ${w.v} wins!`; icon = "🏆"; AK.chord(); AK.confetti(80); }
    turnEl.textContent = title;
    setTimeout(() => AK.show({ icon, title, html: `Score — ❌ ${score.X} · 🤝 ${score.D} · ⭕ ${score.O}<br>${starter === "X" ? (mode === "ai" ? "You" : "X") : (mode === "ai" ? "Computer" : "O")} starts next round.`, buttons: [{ label: "▶ Next round", onClick: newRound }] }), 900);
  }

  // ---------- AI ----------
  function aiMove() {
    if (over) return;
    const free = cells.map((v, i) => v ? -1 : i).filter(i => i >= 0);
    let move;
    const r = Math.random();
    if (diff === "easy" && r < .75) move = AK.pick(free);
    else if (diff === "medium" && r < .3) move = AK.pick(free);
    else move = best();
    place(move);
  }
  function best() {
    const free = cells.map((v, i) => v ? -1 : i).filter(i => i >= 0);
    // instant win / block first (fast for 4×4)
    for (const p of ["O", "X"]) for (const i of free) { cells[i] = p; const w = winner(cells); cells[i] = null; if (w && w.v === p) return i; }
    const maxDepth = n === 3 ? 9 : free.length > 12 ? 3 : free.length > 9 ? 4 : 6;
    let bestScore = -Infinity, bestMoves = [];
    for (const i of order(free)) {
      cells[i] = "O";
      const s = minimax(false, 1, maxDepth, -Infinity, Infinity);
      cells[i] = null;
      if (s > bestScore) { bestScore = s; bestMoves = [i]; } else if (s === bestScore) bestMoves.push(i);
    }
    return AK.pick(bestMoves);
  }
  function order(free) { const c = (n - 1) / 2; return free.slice().sort((a, b) => dist(a, c) - dist(b, c)); }
  function dist(i, c) { return Math.abs(Math.floor(i / n) - c) + Math.abs(i % n - c); }
  function heuristic() {
    let s = 0;
    for (const L of lines) {
      const o = L.filter(i => cells[i] === "O").length, x = L.filter(i => cells[i] === "X").length;
      if (!x && o) s += o * o; if (!o && x) s -= x * x;
    }
    return s;
  }
  function minimax(isO, depth, maxDepth, a, b) {
    const w = winner(cells);
    if (w) return w.v === "O" ? 100 - depth : w.v === "X" ? depth - 100 : 0;
    if (depth >= maxDepth) return heuristic();
    const free = cells.map((v, i) => v ? -1 : i).filter(i => i >= 0);
    if (isO) {
      let v = -Infinity;
      for (const i of free) { cells[i] = "O"; v = Math.max(v, minimax(false, depth + 1, maxDepth, a, b)); cells[i] = null; a = Math.max(a, v); if (b <= a) break; }
      return v;
    }
    let v = Infinity;
    for (const i of free) { cells[i] = "X"; v = Math.min(v, minimax(true, depth + 1, maxDepth, a, b)); cells[i] = null; b = Math.min(b, v); if (b <= a) break; }
    return v;
  }

  board.addEventListener("click", e => {
    const sq = e.target.closest(".sq"); if (!sq) return;
    if (mode === "ai" && turn === "O") return;
    place(+sq.dataset.i);
  });
  document.getElementById("resetBtn").onclick = () => { score = { X: 0, O: 0, D: 0 }; AK.store.set("ttt.score", score); AK.set("x", 0); AK.set("o", 0); AK.set("d", 0); AK.toast("Score reset"); };
  paintDiff(); newRound();
})();
