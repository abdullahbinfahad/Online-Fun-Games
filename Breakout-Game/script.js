(() => {
  "use strict";
  // Level maps: digit = hits (1-3), # = unbreakable, . = empty, * = power-up brick
  const MAPS = [
    ["1111111111", "1111111111", "2222222222", "1111111111"],
    ["..111111..", ".12222221.", "1223333221", ".12222221.", "..111111.."],
    ["1.1.1.1.1.", ".2.2.2.2.2", "1.1*1.1.1.", ".2.2.2*2.2", "3333333333"],
    ["##..11..##", "1111111111", "2222**2222", "1111111111", "##..11..##"],
    ["3........3", "23......32", "123....321", "1*23..32*1", "1123333211"],
    ["1111111111", "#22222222#", "1*333333*1", "#22222222#", "1111111111"],
    ["..3....3..", ".333..333.", "3*333333*3", "3333333333", ".33.##.33.", "..#....#.."],
    ["2#2#2#2#2#", "1111111111", "#2#2#2#2#2", "1111**1111", "3333333333"],
    ["*1111111*1", "2222222222", "3333333333", "##########", "..........", "3333333333", "2222222222"],
    ["3333333333", "3#3#3#3#3#", "3333**3333", "#3#3#3#3#3", "3333333333", "2222222222"]
  ];
  const COLORS = { 1: ["#22d3ee", "#3b82f6"], 2: ["#a78bfa", "#7c3aed"], 3: ["#f472b6", "#db2777"], "#": ["#94a3b8", "#475569"] };
  const POWERS = [["wide", "🟦"], ["multi", "⚪"], ["slow", "🐢"], ["life", "❤️"], ["fire", "🔥"]];
  const cv = document.getElementById("cv"), ctx = cv.getContext("2d"), stage = document.getElementById("stage");
  let W = 450, H = 600, level = 1, lives, score, bricks, balls, paddle, drops = [], parts = [], running = false, paused = false, stuck, timers, combo, raf, last;

  AK.bar({ title: "Breakout", stats: [["lvl", "⭐ Lv", 1], ["lives", "❤️", 3], ["score", "💎", 0], ["best", "🏆", AK.getBest("breakout")]], pause: () => togglePause() });

  function resize() { const r = AK.fit(cv, ctx); W = r.w; H = r.h; if (paddle) { paddle.y = H - 34; } layoutBricks(); }
  window.addEventListener("resize", resize);

  function layoutBricks() {
    if (!bricks) return;
    const cols = 10, pad = W * .02, bw = (W - pad * 2) / cols, bh = Math.max(14, H * .035);
    bricks.forEach(b => { b.x = pad + b.c * bw + 2; b.y = H * .1 + b.r * (bh + 4); b.w = bw - 4; b.h = bh; });
  }
  function loadLevel() {
    bricks = [];
    MAPS[(level - 1) % MAPS.length].forEach((row, r) => [...row].forEach((ch, c) => {
      if (ch === ".") return;
      const hp = ch === "#" ? Infinity : ch === "*" ? 1 : +ch;
      bricks.push({ r, c, hp, max: hp, power: ch === "*" || (ch !== "#" && Math.random() < .07), type: ch === "#" ? "#" : ch === "*" ? 1 : +ch });
    }));
    layoutBricks();
    resetBall();
    drops = []; timers = { wide: 0, slow: 0, fire: 0 }; combo = 0;
  }
  function resetBall() {
    paddle = { x: W / 2, y: H - 34, w: W * .2, h: 12 };
    balls = [{ x: W / 2, y: H - 46, vx: 0, vy: 0, r: 7 }];
    stuck = true;
  }
  const baseSpeed = () => H * (.0105 + level * .0006);
  function launch() {
    if (!stuck || !running || paused) return;
    stuck = false; const a = -Math.PI / 2 + AK.rand(-.4, .4), s = baseSpeed();
    balls.forEach(b => { b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s; });
    AK.beep(700, .06);
  }
  function newGame() { level = 1; lives = 3; score = 0; start(); }
  function start() { loadLevel(); running = true; paused = false; hud(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); AK.toast(`Level ${level}`); }

  function loop(t) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min((t - last) / 16.67, 2.5); last = t;
    if (running && !paused) update(dt);
    draw();
  }
  function update(dt) {
    for (const k in timers) if (timers[k] > 0) timers[k] -= dt * 16.67;
    const pw = W * (timers.wide > 0 ? .3 : .2); paddle.w += (pw - paddle.w) * .2;
    paddle.x = Math.max(paddle.w / 2, Math.min(W - paddle.w / 2, paddle.x));
    const speedK = timers.slow > 0 ? .65 : 1;
    if (stuck) { balls[0].x = paddle.x; balls[0].y = paddle.y - balls[0].r - 1; }
    for (const b of balls) {
      if (stuck) break;
      const steps = 3;
      for (let s = 0; s < steps; s++) {
        b.x += b.vx * dt * speedK / steps; b.y += b.vy * dt * speedK / steps;
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); AK.beep(400, .02); }
        if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx); AK.beep(400, .02); }
        if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy); AK.beep(400, .02); }
        // paddle
        if (b.vy > 0 && b.y + b.r >= paddle.y && b.y + b.r <= paddle.y + paddle.h + 8 && Math.abs(b.x - paddle.x) <= paddle.w / 2 + b.r) {
          const rel = (b.x - paddle.x) / (paddle.w / 2), a = -Math.PI / 2 + rel * 1.05, sp = Math.hypot(b.vx, b.vy) * 1.005;
          b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.y = paddle.y - b.r; combo = 0;
          AK.beep(520, .04, "triangle");
        }
        // bricks
        for (const k of bricks) {
          if (k.hp <= 0) continue;
          const cx = Math.max(k.x, Math.min(b.x, k.x + k.w)), cy = Math.max(k.y, Math.min(b.y, k.y + k.h));
          const dx = b.x - cx, dy = b.y - cy;
          if (dx * dx + dy * dy > b.r * b.r) continue;
          const fire = timers.fire > 0 && k.hp !== Infinity;
          if (!fire) { if (Math.abs(dx) > Math.abs(dy)) b.vx = Math.sign(dx || -b.vx) * Math.abs(b.vx); else b.vy = Math.sign(dy || -b.vy) * Math.abs(b.vy); }
          hit(k, fire);
          if (!fire) break;
        }
      }
    }
    balls = balls.filter(b => b.y < H + 30);
    if (!balls.length) loseLife();
    // drops
    for (const d of drops) {
      d.y += H * .005 * dt;
      if (d.y > paddle.y - 10 && d.y < paddle.y + 20 && Math.abs(d.x - paddle.x) < paddle.w / 2 + 12) { d.got = true; power(d.p); }
    }
    drops = drops.filter(d => !d.got && d.y < H + 20);
    parts = (parts || []).filter(p => (p.l -= .03 * dt) > 0);
    parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += .15 * dt; });
    if (bricks.every(k => k.hp <= 0 || k.hp === Infinity)) levelClear();
  }
  function hit(k, fire) {
    if (k.hp === Infinity) { AK.beep(200, .03); return; }
    k.hp = fire ? 0 : k.hp - 1;
    if (k.hp <= 0) {
      combo++; const pts = 10 * k.max * Math.min(combo, 8); score += pts;
      for (let i = 0; i < 10; i++) parts.push({ x: k.x + k.w / 2, y: k.y + k.h / 2, vx: AK.rand(-3, 3), vy: AK.rand(-3, 1), l: 1, c: COLORS[k.type][0] });
      if (k.power) { const p = AK.pick(POWERS); drops.push({ x: k.x + k.w / 2, y: k.y, p: p[0], e: p[1] }); }
      AK.beep(600 + combo * 40, .05, "square", .035);
      hud(true);
    } else AK.beep(350, .04, "triangle");
  }
  function power(p) {
    AK.beep(1100, .12, "triangle");
    if (p === "wide") { timers.wide = 12000; AK.toast("🟦 Wide paddle!"); }
    if (p === "slow") { timers.slow = 9000; AK.toast("🐢 Slow-mo!"); }
    if (p === "fire") { timers.fire = 6000; AK.toast("🔥 Fireball!"); }
    if (p === "life") { lives = Math.min(lives + 1, 6); AK.toast("❤️ Extra life!"); hud(); }
    if (p === "multi") {
      AK.toast("⚪ Multi-ball!");
      const add = [];
      balls.slice(0, 3).forEach(b => { for (const da of [-.35, .35]) { const a = Math.atan2(b.vy, b.vx) + da, s = Math.hypot(b.vx, b.vy) || baseSpeed(); add.push({ x: b.x, y: b.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: b.r }); } });
      if (!stuck) balls.push(...add);
    }
  }
  function loseLife() {
    lives--; AK.buzz(); AK.shake(stage); hud();
    if (lives <= 0) {
      running = false;
      const b = AK.best("breakout", score);
      AK.award(score / 60, "breakout");
      return AK.show({ icon: "💔", title: b.isNew ? "New high score!" : "Game over", html: `Level <b>${level}</b> · Score <b>${score}</b> · Best <b>${b.best}</b>`, buttons: [{ label: "↻ Play again", onClick: newGame }, ...(level > 1 ? [{ label: `↺ Retry level ${level}`, ghost: true, onClick: () => { lives = 3; start(); } }] : [])] });
    }
    resetBall(); timers = { wide: 0, slow: 0, fire: 0 }; drops = [];
  }
  function levelClear() {
    running = false; const bonus = lives * 100; score += bonus; hud();
    AK.confetti(); AK.chord(); AK.award(12 + level * 6, `level ${level}`);
    AK.best("breakout", score);
    if (level >= MAPS.length) return AK.show({ icon: "👑", title: "You cleared all 10 levels!", html: `Final score <b>${score}</b>`, buttons: [{ label: "↻ Play again", onClick: newGame }] });
    AK.show({ icon: "🧱", title: `Level ${level} cleared!`, html: `Lives bonus +${bonus} · Score <b>${score}</b>`, buttons: [{ label: `▶ Level ${level + 1}`, onClick: () => { level++; start(); } }] });
  }
  function togglePause() {
    if (!running) return; paused = !paused; AK.setPauseIcon(paused);
    if (paused) AK.show({ icon: "⏸", title: "Paused", buttons: [{ label: "▶ Resume", onClick: togglePause }, { label: "↻ Restart", ghost: true, onClick: newGame }] }); else AK.hide();
  }
  function hud(b) { AK.set("lvl", level); AK.set("lives", lives); AK.set("score", score, b); AK.set("best", Math.max(AK.getBest("breakout"), score)); }

  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    if (!bricks) return;
    for (const k of bricks) {
      if (k.hp <= 0) continue;
      const [a, b] = COLORS[k.type], g = ctx.createLinearGradient(k.x, k.y, k.x, k.y + k.h);
      g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g;
      ctx.globalAlpha = k.hp === Infinity ? 1 : .45 + .55 * (k.hp / k.max);
      rr(k.x, k.y, k.w, k.h, 5); ctx.fill(); ctx.globalAlpha = 1;
      if (k.power) { ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.beginPath(); ctx.arc(k.x + k.w / 2, k.y + k.h / 2, 3, 0, 7); ctx.fill(); }
    }
    ctx.font = "22px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff"; drops.forEach(d => ctx.fillText(d.e, d.x, d.y));
    parts.forEach(p => { ctx.globalAlpha = p.l; ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 4, 4); }); ctx.globalAlpha = 1;
    // paddle
    const pg = ctx.createLinearGradient(paddle.x - paddle.w / 2, 0, paddle.x + paddle.w / 2, 0);
    pg.addColorStop(0, "#22d3ee"); pg.addColorStop(1, "#f472b6"); ctx.fillStyle = pg;
    ctx.shadowColor = "#22d3ee"; ctx.shadowBlur = 16; rr(paddle.x - paddle.w / 2, paddle.y, paddle.w, paddle.h, 6); ctx.fill(); ctx.shadowBlur = 0;
    // balls
    for (const b of balls) {
      ctx.fillStyle = timers.fire > 0 ? "#fb923c" : "#fff"; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    }
    if (stuck && running) { ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.font = "600 15px system-ui"; ctx.fillText("Tap / click / Space to launch", W / 2, H * .62); }
    let y = H - 10; ctx.font = "13px system-ui"; ctx.textAlign = "left";
    [["wide", "🟦"], ["slow", "🐢"], ["fire", "🔥"]].forEach(([k, e], i) => { if (timers[k] > 0) ctx.fillText(`${e} ${Math.ceil(timers[k] / 1000)}s`, 8 + i * 64, y); });
  }

  // input
  const setX = (clientX) => { const r = cv.getBoundingClientRect(); paddle.x = (clientX - r.left) / r.width * W; };
  cv.addEventListener("pointermove", e => { if (paddle) setX(e.clientX); });
  cv.addEventListener("pointerdown", e => { if (paddle) setX(e.clientX); launch(); });
  const keys = {};
  document.addEventListener("keydown", e => {
    keys[e.key] = true;
    if (e.key === " ") { e.preventDefault(); stuck ? launch() : togglePause(); }
    if (e.key === "p" || e.key === "Escape") togglePause();
  });
  document.addEventListener("keyup", e => keys[e.key] = false);
  setInterval(() => { if (!paddle || paused) return; if (keys.ArrowLeft || keys.a) paddle.x -= W * .025; if (keys.ArrowRight || keys.d) paddle.x += W * .025; }, 16);
  AK.onHide(() => { if (running && !paused) togglePause(); });

  resize(); level = 1; lives = 3; score = 0; loadLevel(); draw(); hud();
  AK.show({ icon: "🧱", title: "Laser Breakout", html: "10 levels · tough bricks take several hits · grey bricks are unbreakable · catch falling power-ups!", buttons: [{ label: "▶ Play", onClick: newGame }] });
})();
