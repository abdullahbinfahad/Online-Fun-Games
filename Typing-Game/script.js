(() => {
  "use strict";
  const WORDS = [
    "cat sun run fun sky big red map cup box hat jam key log pen top win zoo fox owl bee ant egg ice".split(" "),
    "apple tiger music happy river cloud dance pizza robot green smile magic ocean candy laser ninja storm power".split(" "),
    "rocket planet garden purple monkey dragon castle silver jungle winter banana guitar wizard rainbow thunder".split(" "),
    "keyboard elephant fantastic mountain adventure chocolate dinosaur spaceship lightning butterfly volcano treasure".split(" "),
    "javascript astronomer microphone basketball strawberry incredible helicopter skyscraper television playground".split(" ")
  ];
  const stage = document.getElementById("stage"), inp = document.getElementById("inp");
  let words = [], score, lives, level, destroyed, running = false, spawnT, raf, last, frozen = 0, H, W;

  AK.bar({ title: "Typing Dojo", stats: [["lvl", "⭐ Lv", 1], ["score", "💎", 0], ["lives", "", "❤️❤️❤️"], ["best", "🏆", AK.getBest("dojo")]], pause: () => togglePause() });
  let paused = false;
  function size() { const r = stage.getBoundingClientRect(); W = r.width; H = r.height; }
  window.addEventListener("resize", size);

  function start() {
    words.forEach(w => w.el.remove()); words = [];
    score = 0; lives = 3; level = 1; destroyed = 0; spawnT = 500; frozen = 0; running = true; paused = false;
    size(); hud(); inp.value = ""; inp.focus();
    last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function spawn() {
    const tier = Math.min(WORDS.length - 1, Math.floor((level - 1) / 2) + (Math.random() < .3 ? 1 : 0));
    let text; do { text = AK.pick(WORDS[Math.min(tier, WORDS.length - 1)]); } while (words.some(w => w.text === text));
    const r = Math.random(), kind = r < .06 ? "star" : r < .1 && level > 1 ? "ice" : r < .13 && level > 2 ? "bomb" : "";
    const el = document.createElement("div");
    el.className = "w " + kind; stage.appendChild(el);
    const w = { text, el, kind, y: -30, x: 0, sp: (0.35 + level * .07) * AK.rand(.8, 1.2) };
    el.innerHTML = (kind === "star" ? "⭐ " : kind === "ice" ? "❄️ " : kind === "bomb" ? "💣 " : "") + text;
    w.x = AK.rand(8, Math.max(10, W - el.offsetWidth - 8));
    words.push(w);
  }
  function loop(t) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min((t - last) / 16.67, 2.5); last = t;
    if (!running || paused) return;
    spawnT -= dt * 16.67;
    if (spawnT <= 0) { spawn(); spawnT = Math.max(700, 2300 - level * 160) * AK.rand(.8, 1.2); }
    if (frozen > 0) { frozen -= dt * 16.67; stage.classList.toggle("frozen", frozen > 0); }
    for (const w of words) {
      if (frozen <= 0) w.y += w.sp * dt;
      w.el.style.transform = `translate(${w.x}px, ${w.y}px)`;
      if (w.y > H - 34) { w.dead = true; w.el.remove(); if (!w.kind || w.kind === "") { lives--; AK.buzz(); AK.shake(stage); hud(); if (lives <= 0) return over(); } }
    }
    words = words.filter(w => !w.dead);
    mark();
  }
  function mark() {
    const v = inp.value.trim().toLowerCase();
    let any = false;
    for (const w of words) {
      const hit = v && w.text.startsWith(v);
      if (hit) any = true;
      const base = (w.kind === "star" ? "⭐ " : w.kind === "ice" ? "❄️ " : w.kind === "bomb" ? "💣 " : "");
      const html = hit ? `${base}<b>${w.text.slice(0, v.length)}</b>${w.text.slice(v.length)}` : base + w.text;
      if (w.el.innerHTML !== html) w.el.innerHTML = html;
      w.el.classList.toggle("target", !!hit);
    }
    inp.classList.toggle("err", !!v && !any);
  }
  inp.addEventListener("input", () => {
    if (!running) return;
    const v = inp.value.trim().toLowerCase();
    const w = words.find(x => x.text === v);
    if (w) { kill(w); inp.value = ""; }
    else if (v && !words.some(x => x.text.startsWith(v))) AK.beep(160, .03);
    mark();
  });
  inp.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (inp.value.trim()) { AK.beep(180, .05); inp.value = ""; mark(); } } });
  function kill(w) {
    w.dead = true; w.el.classList.add("boom"); setTimeout(() => w.el.remove(), 300);
    words = words.filter(x => x !== w);
    let pts = w.text.length * (1 + Math.floor(level / 3));
    if (w.kind === "star") { pts *= 3; AK.toast("⭐ Triple points!", 800); }
    if (w.kind === "ice") { frozen = 4000; AK.toast("❄️ Frozen!", 800); }
    if (w.kind === "bomb") { AK.toast("💣 Boom! Screen cleared", 900); words.forEach(x => { x.dead = true; x.el.classList.add("boom"); setTimeout(() => x.el.remove(), 300); pts += x.text.length; }); words = []; }
    score += pts; destroyed++;
    const r = w.el.getBoundingClientRect(); AK.float(r.left + r.width / 2, r.top, `+${pts}`, "#4ade80");
    AK.beep(600 + Math.min(w.text.length, 12) * 40, .06, "triangle");
    const nl = 1 + Math.floor(destroyed / 10);
    if (nl > level) { level = nl; AK.chord(); AK.toast(`⭐ Level ${level}! Faster & longer words`); AK.award(5 + level * 3, `level ${level}`); }
    hud(true);
  }
  function over() {
    running = false; const b = AK.best("dojo", score);
    AK.award(score / 15, "typing"); AK.chord(false); inp.blur();
    AK.show({ icon: "🥋", title: b.isNew ? "New dojo record!" : "Game over", html: `Level <b>${level}</b> · ${destroyed} words · score <b>${score}</b> · best <b>${b.best}</b>`, buttons: [{ label: "↻ Train again", onClick: start }] });
  }
  function togglePause() {
    if (!running) return; paused = !paused; AK.setPauseIcon(paused);
    if (paused) AK.show({ icon: "⏸", title: "Paused", buttons: [{ label: "▶ Resume", onClick: () => { togglePause(); } }] }); else { AK.hide(); last = performance.now(); inp.focus(); }
  }
  function hud(b) { AK.set("lvl", level); AK.set("score", score, b); AK.set("lives", "❤️".repeat(Math.max(lives, 0)) || "💀"); AK.set("best", Math.max(AK.getBest("dojo"), score)); }
  stage.addEventListener("pointerdown", () => inp.focus());
  AK.onHide(() => { if (running && !paused) togglePause(); });
  size(); score = 0; lives = 3; level = 1; hud();
  AK.show({ icon: "⌨️", title: "Typing Dojo Master", html: "Words fall from the sky — type them before they land. Every 10 words you level up: faster drops and longer words. 3 lives.", buttons: [{ label: "▶ Start training", onClick: start }] });
})();
