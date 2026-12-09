(() => {
  "use strict";
  const POOL = ["😎", "🤩", "🥳", "😜", "🤠", "👻", "🤖", "👽", "🐸", "🦄", "🐼", "🐵", "🍕", "🍩", "⚽", "🎸", "🚀", "💎", "🌈", "🔥"];
  const grid = document.getElementById("grid"), targetEl = document.getElementById("target");
  let level = 1, n, target, lives, score, caught, need, timeLeft, running = false, tickT, spawnT, frozen = 0, total = 0, cells = [], lastT;

  AK.bar({ title: "Emoji Blitz", stats: [["lvl", "⭐ Lv", 1], ["caught", "🎯", "0/10"], ["lives", "", "❤️❤️❤️"], ["score", "💎", 0]] });
  const cfg = () => ({ n: level < 3 ? 3 : level < 6 ? 4 : 5, need: 8 + level * 2, show: Math.max(520, 1300 - level * 75), spawn: Math.max(330, 900 - level * 55), decoy: Math.min(.35 + level * .05, .75), time: 30 });

  function startLevel() {
    const c = cfg(); n = c.n; need = c.need; caught = 0; lives = 3; timeLeft = c.time * 1000; frozen = 0;
    grid.style.setProperty("--n", n); grid.style.setProperty("--fs", (n === 3 ? 17 : n === 4 ? 12.5 : 9.5) + "cqw"); grid.style.gridTemplateRows = `repeat(${n}, 1fr)`;
    grid.innerHTML = ""; cells = [];
    for (let i = 0; i < n * n; i++) { const el = document.createElement("button"); el.className = "cell"; el.dataset.i = i; grid.appendChild(el); cells.push({ el, e: null, until: 0 }); }
    newTarget(); running = true; lastT = performance.now(); hud();
    clearInterval(tickT); tickT = setInterval(tick, 50); spawnT = 0;
    AK.toast(`Level ${level} · catch ${need}!`);
  }
  function newTarget() {
    const old = target; do { target = AK.pick(POOL); } while (target === old);
    targetEl.textContent = target; targetEl.classList.remove("swap"); void targetEl.offsetWidth; targetEl.classList.add("swap");
  }
  function tick() {
    if (!running) return;
    const now = performance.now(), dt = now - lastT; lastT = now;
    if (frozen > 0) { frozen -= dt; grid.classList.toggle("frozen", frozen > 0); } else timeLeft -= dt;
    spawnT -= dt;
    cells.forEach(c => { if (c.e && now > c.until && frozen <= 0) { c.e = null; c.el.innerHTML = ""; } });
    if (spawnT <= 0) { spawn(); spawnT = cfg().spawn * (frozen > 0 ? 2 : 1); }
    hud();
    if (timeLeft <= 0) end(false, "⏰ Time's up!");
  }
  function spawn() {
    const free = cells.filter(c => !c.e); if (!free.length) return;
    const c = AK.pick(free), r = Math.random(), conf = cfg();
    let e;
    if (r < .05 && level >= 2) e = "❄️";
    else if (r < .1) e = "⏰";
    else if (Math.random() < conf.decoy) { do { e = AK.pick(POOL); } while (e === target); }
    else e = target;
    c.e = e; c.until = performance.now() + conf.show * (e === target ? 1 : 1.3);
    c.el.innerHTML = `<span>${e}</span>`;
  }
  function tap(i) {
    if (!running) return;
    const c = cells[i]; if (!c.e) { AK.beep(200, .02); return; }
    const e = c.e; c.e = null;
    const r = c.el.getBoundingClientRect();
    if (e === target) {
      caught++; const pts = 10 + level * 2; score += pts; total += pts;
      flash(c, "good"); AK.beep(700 + caught * 20, .06, "triangle"); AK.float(r.left + r.width / 2, r.top, `+${pts}`, "#4ade80");
      if (level >= 4 && caught % 5 === 0 && caught < need) { newTarget(); AK.toast("🔄 New target!", 900); AK.beep(1000, .1); }
      if (caught >= need) return end(true);
    } else if (e === "❄️") { frozen = 3000; flash(c, "good"); AK.toast("❄️ Time frozen!", 900); AK.beep(1300, .15, "triangle"); }
    else if (e === "⏰") { timeLeft += 3000; flash(c, "good"); AK.float(r.left + r.width / 2, r.top, "+3s", "#93c5fd"); AK.beep(1100, .1, "triangle"); }
    else { lives--; flash(c, "bad"); AK.buzz(); AK.shake(grid); if (lives <= 0) return end(false, "💔 Too many wrong emojis!"); }
    c.el.innerHTML = ""; hud(true);
  }
  function flash(c, cls) { c.el.classList.add(cls); setTimeout(() => c.el.classList.remove(cls), 220); }
  function end(won, why) {
    running = false; clearInterval(tickT);
    AK.best("emoji", total);
    if (won) {
      const stars = lives === 3 ? 3 : lives === 2 ? 2 : 1;
      AK.chord(); AK.confetti(70); AK.award(8 + level * 4 + stars * 3, `level ${level}`);
      AK.show({ icon: "🎯", title: `Level ${level} cleared!`, stars, html: `${Math.ceil(timeLeft / 1000)}s left · score <b>${total}</b>${level === 2 || level === 5 ? "<br>Next: bigger grid!" : ""}`, buttons: [{ label: `▶ Level ${level + 1}`, onClick: () => { level++; startLevel(); } }] });
    } else {
      AK.chord(false);
      AK.show({ icon: "😵", title: why, html: `Level ${level} · caught ${caught}/${need} · best <b>${AK.getBest("emoji")}</b>`, buttons: [{ label: "↻ Retry level", onClick: startLevel }, { label: "⏮ Start over", ghost: true, onClick: () => { level = 1; total = 0; startLevel(); } }] });
    }
  }
  function hud(b) {
    AK.set("lvl", level); AK.set("caught", `${caught}/${need}`, b); AK.set("lives", "❤️".repeat(Math.max(lives, 0)) || "0"); AK.set("score", total);
    document.getElementById("timeBar").style.width = Math.max(0, Math.min(100, timeLeft / 300)) + "%";
  }
  grid.addEventListener("pointerdown", e => { const el = e.target.closest(".cell"); if (el) { e.preventDefault(); tap(+el.dataset.i); } });
  AK.onHide(() => { if (running) { running = false; AK.show({ icon: "⏸", title: "Paused", buttons: [{ label: "▶ Resume", onClick: () => { running = true; lastT = performance.now(); } }] }); } });
  score = 0; level = 1; caught = 0; need = cfg().need; lives = 3; timeLeft = 30000; hud();
  grid.style.setProperty("--n", 3);
  AK.show({ icon: "😎", title: "Emoji Blitz Catcher", html: "Tap only the target emoji before it disappears. Wrong taps cost a heart. Grids get bigger, emojis faster, and from level 4 the target keeps changing!", buttons: [{ label: "▶ Play", onClick: startLevel }] });
})();
