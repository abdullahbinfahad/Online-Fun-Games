(() => {
  "use strict";
  const DIFF = { easy: { r: 9, c: 9, m: 10, label: "🙂 Easy" }, medium: { r: 12, c: 12, m: 24, label: "😬 Medium" }, hard: { r: 16, c: 16, m: 40, label: "😈 Hard" } };
  const board = document.getElementById("board");
  let diff = AK.store.get("mine.diff", "easy");
  let R, C, M, cells, first, over, flags, opened, t0, timer, flagMode = false, hints;

  AK.bar({ title: "Minesweeper", stats: [["mines", "💣", 0], ["time", "⏱", "0:00"], ["best", "🏆", "–"]] });
  AK.seg(document.getElementById("diffSeg"), Object.entries(DIFF).map(([k, d]) => [k, d.label]), diff, v => { diff = v; AK.store.set("mine.diff", v); start(); });

  function start() {
    ({ r: R, c: C, m: M } = DIFF[diff]);
    board.style.setProperty("--c", C);
    board.style.setProperty("--fs", (52 / C).toFixed(2) + "cqw"); board.style.gridTemplateRows = `repeat(${R}, 1fr)`;
    cells = []; first = true; over = false; flags = 0; opened = 0; hints = 3;
    clearInterval(timer); t0 = 0;
    board.innerHTML = "";
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const el = document.createElement("button");
      el.className = "cell"; el.dataset.i = cells.length; el.setAttribute("aria-label", `Row ${r + 1} column ${c + 1}`);
      board.appendChild(el);
      cells.push({ r, c, el, mine: false, n: 0, open: false, flag: false });
    }
    hud();
  }
  const at = (r, c) => (r >= 0 && c >= 0 && r < R && c < C) ? cells[r * C + c] : null;
  const around = (x) => { const a = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (dr || dc) { const y = at(x.r + dr, x.c + dc); if (y) a.push(y); } return a; };

  function plant(safe) {
    // first click and its neighbours are always safe
    const banned = new Set([safe, ...around(safe)]);
    const pool = AK.shuffle(cells.filter(x => !banned.has(x)));
    pool.slice(0, M).forEach(x => x.mine = true);
    cells.forEach(x => x.n = around(x).filter(y => y.mine).length);
    t0 = Date.now();
    timer = setInterval(hud, 500);
  }
  function reveal(x) {
    if (x.open || x.flag) return;
    if (first) { first = false; plant(x); }
    if (x.mine) return lose(x);
    // flood fill
    const stack = [x];
    while (stack.length) {
      const y = stack.pop();
      if (y.open || y.flag) continue;
      y.open = true; opened++;
      y.el.classList.add("open"); y.el.classList.remove("hinted");
      if (y.n) { y.el.textContent = y.n; y.el.classList.add("n" + y.n); }
      else around(y).forEach(z => { if (!z.open && !z.mine) stack.push(z); });
    }
    AK.beep(520 + Math.random() * 200, .04, "triangle");
    if (opened === R * C - M) win();
  }
  function chord(x) {
    const nb = around(x);
    if (nb.filter(y => y.flag).length !== x.n) { AK.beep(200, .05); return; }
    nb.forEach(y => { if (!over) reveal(y); });
  }
  function toggleFlag(x) {
    if (x.open || over) return;
    x.flag = !x.flag; flags += x.flag ? 1 : -1;
    x.el.textContent = x.flag ? "🚩" : "";
    AK.beep(x.flag ? 880 : 440, .05); AK.vibrate(25); hud();
  }
  function act(x, flagging) {
    if (over) return;
    if (x.open) { if (x.n) chord(x); return; }
    if (flagging) toggleFlag(x); else reveal(x);
    hud();
  }
  function lose(hit) {
    over = true; clearInterval(timer);
    hit.el.classList.add("boom");
    cells.forEach((x, i) => {
      if (x.mine && !x.flag) setTimeout(() => { x.el.textContent = "💣"; x.el.classList.add("open"); }, 20 * (i % 25));
      if (!x.mine && x.flag) x.el.textContent = "❌";
    });
    AK.buzz(); AK.shake(board);
    setTimeout(() => AK.show({ icon: "💥", title: "Boom!", html: `You cleared <b>${Math.round(opened / (R * C - M) * 100)}%</b> of the field.`, buttons: [{ label: "↻ Try again", onClick: start }] }), 900);
  }
  function win() {
    over = true; clearInterval(timer);
    cells.forEach(x => { if (x.mine && !x.flag) { x.flag = true; x.el.textContent = "🚩"; } });
    const ms = Date.now() - t0, b = AK.best("mine." + diff, ms, true);
    const stars = hints === 3 ? 3 : hints >= 1 ? 2 : 1;
    AK.confetti(); AK.chord();
    AK.award({ easy: 25, medium: 50, hard: 100 }[diff] + stars * 5, "field cleared");
    AK.show({ icon: "😎", title: b.isNew ? "New record!" : "Field cleared!", stars, html: `Time <b>${AK.fmtTime(ms)}</b> · Best <b>${AK.fmtTime(b.best)}</b><br>Hints used: ${3 - hints}`,
      buttons: [{ label: "↻ Play again", onClick: start }, ...(diff !== "hard" ? [{ label: "⬆ Try a harder field", ghost: true, onClick: () => { diff = diff === "easy" ? "medium" : "hard"; AK.store.set("mine.diff", diff); AK.seg(document.getElementById("diffSeg"), Object.entries(DIFF).map(([k, d]) => [k, d.label]), diff, v => { diff = v; AK.store.set("mine.diff", v); start(); }); start(); } }] : [])] });
    hud();
  }
  function hint() {
    if (over) return;
    if (!hints) return AK.toast("No hints left");
    if (first) return AK.toast("Make your first dig — it's always safe!");
    const safe = cells.filter(x => !x.open && !x.mine && !x.flag);
    // prefer safe cells next to opened numbers (more useful)
    const good = safe.filter(x => around(x).some(y => y.open));
    const pick = AK.pick(good.length ? good : safe); if (!pick) return;
    hints--; pick.el.classList.add("hinted"); AK.beep(990, .1, "triangle"); AK.toast("💡 The green square is safe");
    hud();
  }
  function hud() {
    AK.set("mines", M - flags);
    AK.set("time", AK.fmtTime(t0 && !first ? Date.now() - t0 : 0));
    const b = AK.getBest("mine." + diff, null); AK.set("best", b ? AK.fmtTime(b) : "–");
    document.getElementById("hintN").textContent = hints;
    const mb = document.getElementById("modeBtn");
    mb.textContent = flagMode ? "🚩 Flag mode" : "⛏️ Dig mode"; mb.classList.toggle("flag", flagMode);
  }

  // input: tap, right click, long press
  let pressT, longFired = false;
  board.addEventListener("contextmenu", e => { e.preventDefault(); });
  board.addEventListener("pointerdown", e => {
    const el = e.target.closest(".cell"); if (!el) return;
    longFired = false;
    if (e.button === 2) { act(cells[+el.dataset.i], true); longFired = true; return; }
    clearTimeout(pressT);
    pressT = setTimeout(() => { longFired = true; act(cells[+el.dataset.i], !flagMode); }, 380);
  });
  board.addEventListener("pointerup", e => {
    clearTimeout(pressT);
    const el = e.target.closest(".cell"); if (!el || longFired || e.button === 2) return;
    act(cells[+el.dataset.i], flagMode);
  });
  board.addEventListener("pointerleave", () => clearTimeout(pressT));
  board.addEventListener("pointercancel", () => clearTimeout(pressT));
  board.addEventListener("keydown", e => {
    const el = e.target.closest(".cell"); if (!el) return;
    if (e.key === "f" || e.key === "F") act(cells[+el.dataset.i], true);
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(cells[+el.dataset.i], false); }
  });
  document.getElementById("modeBtn").onclick = () => { flagMode = !flagMode; hud(); };
  document.getElementById("hintBtn").onclick = hint;
  document.getElementById("newBtn").onclick = start;
  start();
})();
