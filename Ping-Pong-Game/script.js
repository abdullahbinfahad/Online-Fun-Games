(() => {
  "use strict";
  const CPUS = [
    { name: "Rookie Bot", speed: .42, err: 60, react: .35 },
    { name: "Pong Pal", speed: .55, err: 45, react: .45 },
    { name: "Spin Doctor", speed: .68, err: 32, react: .55 },
    { name: "Neon Ninja", speed: .82, err: 22, react: .68 },
    { name: "Table Titan", speed: .95, err: 14, react: .8 },
    { name: "PONG GOD", speed: 1.1, err: 8, react: .92 }
  ];
  const WIN = 7;
  const cv = document.getElementById("cv"), ctx = cv.getContext("2d"), stage = document.getElementById("stage");
  let W, H, stageN = Math.min(AK.store.get("pong.stage", 1), CPUS.length), me, cpu, ball, ps, cs, running = false, paused = false, serveT = 0, rally = 0, trail = [], raf, last, mode = "career", lastX = 0;

  AK.bar({ title: "Neon Pong", stats: [["cpu", "🤖", ""], ["score", "🏓", "0 : 0"], ["rally", "🔁", 0]], pause: () => togglePause() });
  let land = false, dpr = 1, sw = 0, sh = 0;
  // Game logic always runs in a tall "portrait" space. On wide screens the canvas is rotated 90°,
  // so you play left (you) vs right (CPU) and the field fills the whole screen.
  function resize() {
    const r = AK.fit(cv, ctx); dpr = r.dpr; sw = r.w; sh = r.h;
    land = r.w > r.h;
    if (land) { W = r.h; H = r.w; } else { W = r.w; H = r.h; }
    if (me) { me.y = H - 30; cpu.y = 30; me.w = cpu.w = W * .24; }
    if (ball && ball.y > H) ball.y = H / 2;
  }
  // draws text at a logical point without rotating the letters
  function upright(t, x, y) {
    if (!land) return ctx.fillText(t, x, y);
    ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillText(t, sw - y, x); ctx.restore();
  }
  function applyView() { if (land) ctx.setTransform(0, dpr, -dpr, 0, dpr * sw, 0); else ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  window.addEventListener("resize", resize);
  const C = () => CPUS[stageN - 1];

  function newMatch() {
    ps = 0; cs = 0;
    me = { x: W / 2, y: H - 30, w: W * .24, h: 12, vx: 0 };
    cpu = { x: W / 2, y: 30, w: W * .24, h: 12, target: W / 2 };
    serve(Math.random() < .5 ? 1 : -1);
    running = true; paused = false; hud(); last = performance.now();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function serve(dir) {
    ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, r: 8, spin: 0, sp: H * .009 };
    rally = 0; serveT = 900; trail = [];
    ball.dir = dir;
  }
  function loop(t) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min((t - last) / 16.67, 2.5); last = t;
    if (running && !paused) update(dt, t);
    draw();
  }
  function update(dt) {
    me.x = Math.max(me.w / 2, Math.min(W - me.w / 2, me.x));
    me.vx = me.vx * .8 + (me.x - lastX) * .2; lastX = me.x;
    if (serveT > 0) {
      serveT -= dt * 16.67;
      if (serveT <= 0) { const a = AK.rand(-.5, .5); ball.vx = Math.sin(a) * ball.sp; ball.vy = Math.cos(a) * ball.sp * ball.dir; AK.beep(600, .05); }
      return;
    }
    // cpu AI: predict landing x with some error, limited speed
    const c = C();
    if (ball.vy < 0) {
      let px = ball.x, py = ball.y, vx = ball.vx;
      const time = (py - cpu.y) / -ball.vy; px += vx * time;
      while (px < 0 || px > W) px = px < 0 ? -px : 2 * W - px;
      if (Math.random() < c.react * .1) cpu.target = px + AK.rand(-c.err, c.err);
    } else if (Math.random() < .02) cpu.target = W / 2 + AK.rand(-30, 30);
    const maxV = W * .012 * c.speed * dt;
    cpu.x += Math.max(-maxV, Math.min(maxV, cpu.target - cpu.x));
    cpu.x = Math.max(cpu.w / 2, Math.min(W - cpu.w / 2, cpu.x));
    // ball
    ball.vx += ball.spin * .02 * dt; ball.spin *= .99;
    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    trail.push([ball.x, ball.y]); if (trail.length > 12) trail.shift();
    if (ball.x < ball.r || ball.x > W - ball.r) { ball.x = Math.max(ball.r, Math.min(W - ball.r, ball.x)); ball.vx *= -1; ball.spin *= -.5; AK.beep(420, .03); }
    for (const [p, isMe] of [[me, true], [cpu, false]]) {
      const inY = isMe ? (ball.vy > 0 && ball.y + ball.r >= p.y && ball.y < p.y + p.h + 6) : (ball.vy < 0 && ball.y - ball.r <= p.y + p.h && ball.y > p.y - 6);
      if (inY && Math.abs(ball.x - p.x) <= p.w / 2 + ball.r) {
        rally++; hud();
        const rel = (ball.x - p.x) / (p.w / 2);
        const sp = Math.min(Math.hypot(ball.vx, ball.vy) * 1.05, H * .025);
        const a = rel * .95;
        ball.vx = Math.sin(a) * sp; ball.vy = Math.cos(a) * sp * (isMe ? -1 : 1);
        ball.y = isMe ? p.y - ball.r : p.y + p.h + ball.r;
        if (isMe) { ball.spin = Math.max(-3, Math.min(3, me.vx * .25)); if (Math.abs(ball.spin) > 1.2) AK.toast("🌀 Spin shot!", 700); }
        AK.beep(isMe ? 660 : 520, .05, "triangle"); AK.vibrate(isMe ? 15 : 0);
        if (rally > 0 && rally % 10 === 0) AK.toast(`🔥 ${rally}-hit rally!`);
      }
    }
    if (ball.y > H + 20) point(false);
    if (ball.y < -20) point(true);
  }
  function point(mine) {
    if (mine) { ps++; AK.beep(880, .12, "triangle"); AK.float(innerWidth / 2, innerHeight * .3, "+1 🎉", "#4ade80"); }
    else { cs++; AK.buzz(); AK.shake(stage); }
    hud();
    if (ps >= WIN || cs >= WIN) return matchOver();
    serve(mine ? -1 : 1);
  }
  function matchOver() {
    running = false;
    if (ps > cs) {
      AK.confetti(); AK.chord(); AK.award(15 + stageN * 10, `beat ${C().name}`);
      const unlocked = Math.min(Math.max(AK.store.get("pong.stage", 1), stageN + 1), CPUS.length); AK.store.set("pong.stage", unlocked);
      if (stageN === CPUS.length) return AK.show({ icon: "👑", title: "You beat the PONG GOD!", html: `Final ${ps} : ${cs}. You are the champion!`, buttons: [{ label: "↻ Rematch", onClick: newMatch }, { label: "Pick opponent", ghost: true, onClick: pickCpu }] });
      AK.show({ icon: "🏆", title: `You beat ${C().name}!`, html: `${ps} : ${cs} · Next up: <b>${CPUS[stageN].name}</b>`, buttons: [{ label: `▶ Face ${CPUS[stageN].name}`, onClick: () => { stageN++; newMatch(); } }, { label: "↻ Rematch", ghost: true, onClick: newMatch }] });
    } else {
      AK.chord(false);
      AK.show({ icon: "🤖", title: `${C().name} wins`, html: `${ps} : ${cs}. Try again — move your paddle as you hit to add spin!`, buttons: [{ label: "↻ Rematch", onClick: newMatch }, { label: "Pick opponent", ghost: true, onClick: pickCpu }] });
    }
  }
  function pickCpu() {
    const unlocked = AK.store.get("pong.stage", 1);
    AK.show({ icon: "🏓", title: "Choose your opponent", html: "Beat each bot to unlock the next.", buttons: CPUS.map((c, i) => ({ label: i < unlocked ? `${i + 1}. ${c.name}` : `🔒 ${c.name}`, ghost: i !== stageN - 1, onClick: () => { if (i < unlocked) { stageN = i + 1; newMatch(); } else pickCpu(); } })) });
  }
  function togglePause() {
    if (!running) return; paused = !paused; AK.setPauseIcon(paused);
    if (paused) AK.show({ icon: "⏸", title: "Paused", buttons: [{ label: "▶ Resume", onClick: togglePause }, { label: "Pick opponent", ghost: true, onClick: () => { paused = false; running = false; pickCpu(); } }] }); else AK.hide();
  }
  function hud() { AK.set("cpu", C().name); AK.set("score", `${ps} : ${cs}`, true); AK.set("rally", rally); }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function draw() {
    applyView();
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.setLineDash([10, 10]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "rgba(255,255,255,.07)"; ctx.font = `800 ${Math.min(W * .35, H * .16)}px system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    if (ps != null) { upright(cs, W / 2, H * .3); upright(ps, W / 2, H * .7); }
    if (!me) return;
    for (const [p, c] of [[me, "#22d3ee"], [cpu, "#f472b6"]]) { ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 18; rr(p.x - p.w / 2, p.y, p.w, p.h, 6); ctx.fill(); }
    ctx.shadowBlur = 0;
    trail.forEach(([x, y], i) => { ctx.globalAlpha = i / trail.length * .4; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, ball.r * i / trail.length, 0, 7); ctx.fill(); });
    ctx.globalAlpha = 1; ctx.fillStyle = Math.abs(ball.spin) > 1 ? "#fde047" : "#fff"; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    if (serveT > 0 && running) { ctx.fillStyle = "#fff"; ctx.font = "700 40px system-ui"; upright(Math.ceil(serveT / 300), W / 2 + (land ? 50 : 0), H / 2 - (land ? 0 : 40)); }
  }
  const setX = e => { const r = cv.getBoundingClientRect(); if (!me) return; me.x = land ? (e.clientY - r.top) / r.height * W : (e.clientX - r.left) / r.width * W; };
  cv.addEventListener("pointermove", setX);
  cv.addEventListener("pointerdown", setX);
  const keys = {};
  document.addEventListener("keydown", e => { keys[e.key] = true; if (/Arrow/.test(e.key)) e.preventDefault(); if (e.key === " " || e.key === "p") { e.preventDefault(); togglePause(); } });
  document.addEventListener("keyup", e => keys[e.key] = false);
  setInterval(() => { if (!me || paused) return; const neg = keys.ArrowLeft || keys.a || (land && (keys.ArrowUp || keys.w)), pos = keys.ArrowRight || keys.d || (land && (keys.ArrowDown || keys.s)); if (neg) me.x -= W * .03; if (pos) me.x += W * .03; }, 16);
  AK.onHide(() => { if (running && !paused) togglePause(); });
  resize(); hud(); draw();
  AK.show({ icon: "🏓", title: "Neon Pong Master", html: "Beat 6 bots, from Rookie Bot to the PONG GOD. Each win unlocks a tougher opponent.", buttons: [{ label: `▶ Play vs ${C().name}`, onClick: newMatch }, { label: "Pick opponent", ghost: true, onClick: pickCpu }] });
})();
