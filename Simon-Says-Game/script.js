(() => {
  "use strict";
  const COLORS = [["#22c55e", 330], ["#ef4444", 262], ["#facc15", 392], ["#3b82f6", 523], ["#a855f7", 587], ["#f97316", 659]];
  const MODES = { classic: "🎵 Classic", strict: "💀 Strict", speed: "⚡ Speed", reverse: "🔁 Reverse" };
  const simon = document.getElementById("simon"), core = document.getElementById("core"), status = document.getElementById("status");
  let mode = AK.store.get("simon.mode", "classic"), nPads = AK.store.get("simon.pads", 4), seq = [], pos = 0, playing = false, accepting = false, pads = [], lives;

  AK.bar({ title: "Simon", stats: [["lvl", "⭐ Lv", 0], ["lives", "", "❤️❤️"], ["best", "🏆", 0]] });
  AK.seg(document.getElementById("modeSeg"), Object.entries(MODES), mode, v => { mode = v; AK.store.set("simon.mode", v); reset(); });
  AK.seg(document.getElementById("padSeg"), [["4", "4 pads"], ["6", "6 pads"]], String(nPads), v => { nPads = +v; AK.store.set("simon.pads", nPads); build(); reset(); });
  const bestKey = () => `simon.${mode}.${nPads}`;

  function build() {
    simon.querySelectorAll(".pad").forEach(p => p.remove()); pads = [];
    for (let i = 0; i < nPads; i++) {
      const a0 = i / nPads * Math.PI * 2 - Math.PI / 2, a1 = (i + 1) / nPads * Math.PI * 2 - Math.PI / 2, gap = .05;
      const pts = ["50% 50%"]; for (let k = 0; k <= 12; k++) { const a = a0 + gap + (a1 - a0 - 2 * gap) * k / 12; pts.push(`${50 + Math.cos(a) * 75}% ${50 + Math.sin(a) * 75}%`); }
      const el = document.createElement("button"); el.className = "pad"; el.setAttribute("aria-label", "Pad " + (i + 1));
      el.style.setProperty("--clip", `polygon(${pts.join(",")})`); el.style.setProperty("--c", COLORS[i][0]);
      el.dataset.i = i; simon.insertBefore(el, core); pads.push(el);
    }
  }
  function reset() { seq = []; playing = false; accepting = false; lives = mode === "strict" ? 1 : 2; core.innerHTML = "▶<small>START</small>"; status.textContent = mode === "reverse" ? "Repeat the pattern BACKWARDS!" : "Press start"; hud(); }
  function flash(i, ms) {
    const p = pads[i]; p.classList.add("lit"); AK.beep(COLORS[i][1], ms / 1000, "triangle", .08);
    setTimeout(() => p.classList.remove("lit"), ms);
  }
  const stepMs = () => mode === "speed" ? Math.max(170, 520 - seq.length * 28) : Math.max(260, 560 - seq.length * 12);
  async function playSeq() {
    accepting = false; playing = true; status.textContent = "👀 Watch…";
    await sleep(600);
    for (const i of seq) { flash(i, stepMs() * .75); await sleep(stepMs()); }
    playing = false; accepting = true; pos = 0;
    status.textContent = mode === "reverse" ? "🔁 Your turn — in reverse!" : "👆 Your turn!";
  }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  function nextRound() {
    seq.push(Math.floor(Math.random() * nPads));
    core.innerHTML = `${seq.length}<small>LEVEL</small>`; hud();
    if (seq.length > 1 && (seq.length - 1) % 5 === 0) { AK.toast(`🔥 ${seq.length - 1} in a row!`); AK.award(seq.length, "Simon streak"); }
    playSeq();
  }
  function press(i) {
    if (!accepting) return;
    const expected = mode === "reverse" ? seq[seq.length - 1 - pos] : seq[pos];
    flash(i, 220);
    if (i !== expected) return fail();
    pos++;
    if (pos === seq.length) { accepting = false; status.textContent = "✅ Nice!"; setTimeout(nextRound, 700); }
  }
  function fail() {
    accepting = false; lives--; AK.buzz(); AK.shake(simon); hud();
    if (lives > 0) { status.textContent = "❌ Oops — watch again!"; setTimeout(playSeq, 1000); return; }
    const lvl = seq.length - 1, b = AK.best(bestKey(), lvl);
    AK.award(lvl * 2, "Simon"); AK.chord(false);
    AK.show({ icon: b.isNew ? "🏆" : "🚦", title: b.isNew ? "New record!" : "Game over", html: `You remembered <b>${lvl}</b> step${lvl === 1 ? "" : "s"} in ${MODES[mode]} mode · best <b>${b.best}</b>`, buttons: [{ label: "↻ Play again", onClick: () => { reset(); start(); } }] });
    reset();
  }
  function start() { if (playing || accepting) return; seq = []; lives = mode === "strict" ? 1 : 2; AK.beep(600, .08); nextRound(); }
  function hud() { AK.set("lvl", Math.max(0, seq.length)); AK.set("lives", "❤️".repeat(Math.max(lives, 0)) || "💀"); AK.set("best", AK.getBest(bestKey())); }
  simon.addEventListener("pointerdown", e => { const p = e.target.closest(".pad"); if (p) { e.preventDefault(); press(+p.dataset.i); } });
  core.onclick = start;
  document.addEventListener("keydown", e => { if (AK.isShown()) return; const i = +e.key - 1; if (i >= 0 && i < nPads) press(i); if (e.key === " " || e.key === "Enter") { e.preventDefault(); start(); } });
  build(); reset();
})();
