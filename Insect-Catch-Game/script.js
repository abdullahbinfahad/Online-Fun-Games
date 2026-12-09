(() => {
  "use strict";
  const BUGS = ["🪰", "🦟", "🕷️", "🐞", "🐝", "🦗", "🐜", "🪲"];
  const stage = document.getElementById("stage"), swarm = document.getElementById("swarm");
  let bugE = AK.store.get("bug.pick", "🐞"), level = 1, bugs = [], caught, need, cap, timeLeft, total, running = false, sprays, armed = false, raf, last, combo = 0, lastCatch = 0, W, H;

  AK.bar({ title: "Bug Zapper", stats: [["lvl", "⭐ Lv", 1], ["caught", "🎯", "0/10"], ["swarm", "🐛", "0/20"], ["total", "💎", 0]] });
  const cfg = () => ({ need: 8 + level * 4, cap: 16 + level * 3, time: 30, speed: .8 + level * .18, size: Math.max(34, 56 - level * 2) });

  function size() { const r = stage.getBoundingClientRect(); W = r.width; H = r.height; }
  window.addEventListener("resize", size);
  function startLevel() {
    size(); swarm.innerHTML = ""; bugs = [];
    const c = cfg(); need = c.need; cap = c.cap; timeLeft = c.time * 1000; caught = 0; sprays = 1; armed = false; combo = 0;
    for (let i = 0; i < 3; i++) addBug();
    running = true; hud(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    AK.toast(`Level ${level} · catch ${need} in ${c.time}s`);
  }
  function addBug(x, y) {
    const c = cfg(), gold = Math.random() < .07;
    const el = document.createElement("div");
    el.className = "bug" + (gold ? " gold" : ""); el.textContent = gold ? "🦋" : bugE;
    el.style.setProperty("--s", c.size + "px");
    swarm.appendChild(el);
    const a = Math.random() * Math.PI * 2, sp = c.speed * AK.rand(.7, 1.3) * (gold ? 1.5 : 1);
    const b = { el, x: x ?? AK.rand(30, W - 30), y: y ?? AK.rand(30, H - 30), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, gold, turn: 0, size: c.size };
    bugs.push(b); return b;
  }
  function loop(t) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min((t - last) / 16.67, 2.5); last = t;
    if (!running) return;
    timeLeft -= dt * 16.67;
    for (const b of bugs) {
      if ((b.turn -= dt) <= 0) { const a = Math.atan2(b.vy, b.vx) + AK.rand(-1.2, 1.2), sp = Math.hypot(b.vx, b.vy); b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.turn = AK.rand(20, 70); }
      b.x += b.vx * dt; b.y += b.vy * dt;
      const m = b.size / 2;
      if (b.x < m || b.x > W - m) { b.vx *= -1; b.x = Math.max(m, Math.min(W - m, b.x)); }
      if (b.y < m || b.y > H - m) { b.vy *= -1; b.y = Math.max(m, Math.min(H - m, b.y)); }
      b.el.style.transform = `translate(${b.x}px, ${b.y}px) rotate(${Math.atan2(b.vy, b.vx) + Math.PI / 2}rad)`;
    }
    if (Math.floor(timeLeft / 250) !== Math.floor((timeLeft + dt * 16.67) / 250)) hud();
    if (timeLeft <= 0) end(false, "⏰ Time's up!");
  }
  function catchBug(b, viaSpray) {
    if (b.dead) return;
    b.dead = true; b.el.classList.add("caught"); setTimeout(() => b.el.remove(), 260);
    bugs = bugs.filter(x => x !== b);
    const now = performance.now(); combo = now - lastCatch < 700 ? combo + 1 : 1; lastCatch = now;
    const pts = (b.gold ? 5 : 1) * (combo >= 4 ? 2 : 1);
    caught += b.gold ? 3 : 1; total += pts;
    const r = stage.getBoundingClientRect();
    AK.float(r.left + b.x, r.top + b.y, b.gold ? "🦋 +3" : combo >= 4 ? `+${pts} 🔥` : `+${pts}`, b.gold ? "#fde047" : "#fff");
    AK.beep(600 + Math.min(combo, 10) * 60, .05, "triangle");
    if (b.gold) { timeLeft += 3000; AK.toast("🦋 Golden! +3s", 900); }
    if (!viaSpray) { addBug(b.x, b.y); addBug(b.x, b.y); }
    hud(true);
    if (caught >= need) return end(true);
    if (bugs.length >= cap) end(false, "🐛 The swarm took over!");
  }
  function end(won, why) {
    if (!running) return; running = false;
    AK.best("bugs", total);
    if (won) {
      const stars = timeLeft > 15000 ? 3 : timeLeft > 7000 ? 2 : 1;
      AK.chord(); AK.confetti(60); AK.award(8 + level * 5 + stars * 3, `level ${level}`);
      AK.show({ icon: "🧤", title: `Level ${level} cleared!`, stars, html: `Caught ${caught} with ${Math.ceil(timeLeft / 1000)}s to spare. Next: faster bugs, more to catch!`, buttons: [{ label: `▶ Level ${level + 1}`, onClick: () => { level++; startLevel(); } }, { label: "🐞 Change bug", ghost: true, onClick: pickBug }] });
    } else {
      AK.chord(false); AK.shake(stage);
      AK.show({ icon: "😵", title: why, html: `Level ${level} · caught ${caught}/${need} · score <b>${total}</b>`, buttons: [{ label: "↻ Retry level", onClick: startLevel }, { label: "⏮ Start over", ghost: true, onClick: () => { level = 1; total = 0; startLevel(); } }] });
    }
  }
  function hud(b) {
    AK.set("lvl", level); AK.set("caught", `${caught || 0}/${need || cfg().need}`, b); AK.set("swarm", `${bugs.length}/${cap || cfg().cap}`); AK.set("total", total || 0);
    document.getElementById("timeBar").style.width = Math.max(0, timeLeft / (cfg().time * 1000) * 100) + "%";
    document.getElementById("sprayN").textContent = sprays ?? 1;
  }
  stage.addEventListener("pointerdown", e => {
    if (!running) return;
    const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (armed) {
      armed = false; stage.classList.remove("armed");
      const R = Math.min(W, H) * .22, ring = document.createElement("div");
      ring.className = "spray-ring"; Object.assign(ring.style, { left: x - R + "px", top: y - R + "px", width: R * 2 + "px", height: R * 2 + "px" });
      stage.appendChild(ring); setTimeout(() => ring.remove(), 500);
      AK.beep(300, .3, "sawtooth", .03);
      bugs.filter(b => Math.hypot(b.x - x, b.y - y) < R).forEach(b => running && catchBug(b, true));
      return;
    }
    // generous hit area for fingers
    let best = null, bd = Infinity;
    for (const b of bugs) { const d = Math.hypot(b.x - x, b.y - y); if (d < b.size * .75 && d < bd) { bd = d; best = b; } }
    if (best) catchBug(best); else { combo = 0; AK.beep(200, .03); }
  });
  document.getElementById("sprayBtn").onclick = () => {
    if (!running) return; if (!sprays) return AK.toast("No spray left this level");
    sprays--; armed = true; stage.classList.add("armed"); AK.toast("🧴 Tap where to spray!"); hud();
  };
  function pickBug() {
    AK.show({ icon: "🔍", title: "Pick your bug", opts: `<div class="pick">${BUGS.map(b => `<button data-b="${b}">${b}</button>`).join("")}</div>`, buttons: [],
      onRender: ov => ov.querySelectorAll("[data-b]").forEach(btn => btn.onclick = () => { bugE = btn.dataset.b; AK.store.set("bug.pick", bugE); AK.hide(); startLevel(); }) });
  }
  total = 0; size(); hud();
  AK.show({ icon: "🐞", title: "Bug Zapper Pro", html: "Catch enough bugs before time runs out. But careful — every bug you catch brings two friends! Grab 🦋 for bonus time, use 🧴 spray to clear a crowd.", buttons: [{ label: "🔍 Pick bug & play", onClick: pickBug }, { label: `▶ Play with ${bugE}`, ghost: true, onClick: startLevel }] });
})();
