(() => {
  "use strict";
  const FRUITS = [["🍉", "#ef4444"], ["🍊", "#f97316"], ["🍎", "#dc2626"], ["🍋", "#facc15"], ["🍍", "#eab308"], ["🥝", "#84cc16"], ["🍑", "#fb923c"], ["🍇", "#a855f7"], ["🍓", "#e11d48"], ["🥥", "#e7e5e4"]];
  const cv = document.getElementById("cv"), ctx = cv.getContext("2d"), stage = document.getElementById("stage");
  let W, H, mode = "classic", items = [], halves = [], splats = [], trail = [], score, lives, level, running = false, paused = false, spawnT, raf, last, timeLeft, frenzy = 0, swipeHits = [], swipeT;

  AK.bar({ title: "Fruit Ninja", stats: [["score", "🍉", 0], ["lives", "", "❤️❤️❤️"], ["lvl", "⭐ Lv", 1], ["best", "🏆", 0]], pause: () => togglePause() });
  function resize() { const r = AK.fit(cv, ctx); W = r.w; H = r.h; }
  window.addEventListener("resize", resize);

  function start(m) {
    mode = m; items = []; halves = []; splats = []; trail = []; score = 0; lives = 3; level = 1; spawnT = 600; timeLeft = 60000; frenzy = 0;
    running = true; paused = false; hud(); last = performance.now();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function spawnWave() {
    const n = Math.min(1 + Math.floor(Math.random() * (1 + level * .6)), 6);
    for (let i = 0; i < n; i++) setTimeout(() => running && spawn(), i * 140);
    spawnT = Math.max(550, 1500 - level * 90) * (frenzy > 0 ? .35 : 1);
  }
  function spawn(type) {
    const bombP = mode === "zen" ? 0 : Math.min(.08 + level * .02, .25);
    const r = Math.random();
    type = type || (r < bombP ? "bomb" : r < bombP + .04 ? "gold" : r < bombP + .06 && mode === "classic" ? "frenzy" : "fruit");
    const f = AK.pick(FRUITS), x = AK.rand(W * .15, W * .85);
    const vy = -Math.sqrt(2 * (H * .0006) * H * AK.rand(.6, .9)) ;
    items.push({ type, e: type === "bomb" ? "💣" : type === "gold" ? "🌟" : type === "frenzy" ? "🍌" : f[0], c: type === "gold" ? "#facc15" : f[1], x, y: H + 30, vx: (W / 2 - x) * AK.rand(.002, .006), vy, rot: 0, vr: AK.rand(-.08, .08), r: Math.min(W, H) * .065 });
  }
  function loop(t) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min((t - last) / 16.67, 2.5); last = t;
    if (running && !paused) update(dt);
    draw();
  }
  function update(dt) {
    const g = H * .0006;
    spawnT -= dt * 16.67; if (spawnT <= 0) spawnWave();
    if (frenzy > 0) frenzy -= dt * 16.67;
    if (mode === "zen") { timeLeft -= dt * 16.67; if (timeLeft <= 0) { timeLeft = 0; return gameOver("⏰ Time's up!"); } }
    for (const it of items) {
      it.vy += g * dt; it.x += it.vx * dt; it.y += it.vy * dt; it.rot += it.vr * dt;
      if (it.y > H + 60 && it.vy > 0) {
        it.dead = true;
        if (it.type === "fruit" && mode === "classic") { lives--; AK.beep(200, .1); hud(); AK.shake(stage); if (lives <= 0) return gameOver("Too many fruits dropped!"); }
      }
    }
    items = items.filter(i => !i.dead);
    halves.forEach(h => { h.vy += g * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += h.vr * dt; });
    halves = halves.filter(h => h.y < H + 80);
    splats.forEach(s => s.l -= .006 * dt); splats = splats.filter(s => s.l > 0);
    const now = performance.now(); trail = trail.filter(p => now - p.t < 140);
    const newLevel = 1 + Math.floor(score / 40);
    if (newLevel > level) { level = newLevel; AK.toast(`⭐ Level ${level}!`); AK.beep(900, .1, "triangle"); hud(); }
  }
  function slice(a, b) {
    for (const it of items) {
      if (it.dead) continue;
      if (segDist(it.x, it.y, a.x, a.y, b.x, b.y) > it.r) continue;
      it.dead = true;
      if (it.type === "bomb") {
        AK.buzz(); AK.shake(stage);
        for (let i = 0; i < 30; i++) splats.push({ x: it.x + AK.rand(-60, 60), y: it.y + AK.rand(-60, 60), r: AK.rand(4, 14), c: "#111", l: .6 });
        if (mode === "classic") { lives = 0; hud(); return gameOver("💥 You sliced a bomb!"); }
        continue;
      }
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      for (const s of [-1, 1]) halves.push({ e: it.e, x: it.x, y: it.y, vx: it.vx + Math.cos(ang + Math.PI / 2) * 2 * s, vy: it.vy * .3 - 2, rot: it.rot, vr: .1 * s, r: it.r, side: s, ang });
      for (let i = 0; i < 10; i++) splats.push({ x: it.x + AK.rand(-it.r, it.r), y: it.y + AK.rand(-it.r, it.r), r: AK.rand(3, 10), c: it.c, l: 1 });
      const pts = it.type === "gold" ? 5 : 1;
      score += pts; swipeHits.push(it);
      if (it.type === "frenzy") { frenzy = 5000; AK.toast("🍌 FRUIT FRENZY!"); }
      AK.beep(500 + Math.random() * 300, .06, "triangle", .04);
      hud(true);
    }
  }
  function endSwipe() {
    if (swipeHits.length >= 3) {
      const bonus = swipeHits.length; score += bonus; hud(true);
      const r = cv.getBoundingClientRect(), last = swipeHits[swipeHits.length - 1];
      AK.float(r.left + last.x / W * r.width, r.top + last.y / H * r.height, `${swipeHits.length} FRUIT COMBO +${bonus}`, "#fde047");
      AK.beep(1200, .15, "triangle");
    }
    swipeHits = [];
  }
  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
    let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }
  function gameOver(why) {
    running = false;
    const b = AK.best("fruit." + mode, score);
    AK.award(score / 3, "fruit slicing");
    AK.chord(false);
    AK.show({ icon: "🍉", title: b.isNew ? "New best!" : "Game over", html: `${why}<br>Score <b>${score}</b> · Level <b>${level}</b> · Best <b>${b.best}</b>`, buttons: [{ label: "↻ Play Classic", onClick: () => start("classic") }, { label: "🧘 Zen mode (60s, no bombs)", ghost: true, onClick: () => start("zen") }] });
  }
  function togglePause() {
    if (!running) return; paused = !paused; AK.setPauseIcon(paused);
    if (paused) AK.show({ icon: "⏸", title: "Paused", buttons: [{ label: "▶ Resume", onClick: togglePause }] }); else { AK.hide(); last = performance.now(); }
  }
  function hud(b) {
    AK.set("score", score, b); AK.set("lvl", level);
    AK.set("lives", mode === "zen" ? `⏱ ${Math.ceil(timeLeft / 1000)}` : "❤️".repeat(Math.max(lives, 0)) || "0");
    AK.set("best", Math.max(AK.getBest("fruit." + mode), score));
  }
  setInterval(() => { if (running && !paused && mode === "zen") hud(); }, 500);
  function draw() {
    ctx.clearRect(0, 0, W, H);
    splats.forEach(s => { ctx.globalAlpha = s.l * .6; ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); });
    ctx.globalAlpha = 1; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff";
    if (!items) return;
    for (const it of items) {
      ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.rot); ctx.font = `${it.r * 2}px system-ui`;
      if (it.type === "bomb") { ctx.shadowColor = "#ef4444"; ctx.shadowBlur = 20; }
      if (it.type === "gold" || it.type === "frenzy") { ctx.shadowColor = "#facc15"; ctx.shadowBlur = 24; }
      ctx.fillText(it.e, 0, 0); ctx.restore();
    }
    for (const h of halves) {
      ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.rot);
      ctx.beginPath(); ctx.rect(h.side > 0 ? 0 : -h.r * 1.2, -h.r * 1.2, h.r * 1.2, h.r * 2.4); ctx.clip();
      ctx.font = `${h.r * 2}px system-ui`; ctx.fillText(h.e, 0, 0); ctx.restore();
    }
    if (trail.length > 1) {
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      for (let i = 1; i < trail.length; i++) {
        ctx.strokeStyle = `rgba(255,255,255,${i / trail.length})`; ctx.lineWidth = 2 + i * .8;
        ctx.beginPath(); ctx.moveTo(trail[i - 1].x, trail[i - 1].y); ctx.lineTo(trail[i].x, trail[i].y); ctx.stroke();
      }
    }
    if (frenzy > 0) { ctx.fillStyle = "rgba(250,204,21,.9)"; ctx.font = "800 20px system-ui"; ctx.fillText("🍌 FRENZY!", W / 2, 30); }
  }
  // swipe input
  let down = false;
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H, t: performance.now() }; };
  cv.addEventListener("pointerdown", e => { down = true; cv.setPointerCapture(e.pointerId); trail = [pos(e)]; });
  cv.addEventListener("pointermove", e => {
    const p = pos(e);
    if (!down) return;
    const prev = trail[trail.length - 1]; trail.push(p);
    if (prev && running && !paused) slice(prev, p);
    clearTimeout(swipeT); swipeT = setTimeout(endSwipe, 160);
  });
  const up = () => { down = false; endSwipe(); };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  document.addEventListener("keydown", e => { if (e.key === "p" || e.key === "Escape") togglePause(); });
  AK.onHide(() => { if (running && !paused) togglePause(); });
  resize(); raf = requestAnimationFrame(loop); hud();
  AK.show({ icon: "🍉", title: "Fruit Ninja Blitz", html: "Classic: 3 lives, don't drop fruit, never slice 💣. 🌟 = +5 · 🍌 = frenzy. Zen: 60 seconds, no bombs.", buttons: [{ label: "▶ Classic", onClick: () => start("classic") }, { label: "🧘 Zen (60s)", ghost: true, onClick: () => start("zen") }] });
})();
