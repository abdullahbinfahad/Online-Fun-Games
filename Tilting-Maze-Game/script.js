(() => {
  "use strict";
  const cv = document.getElementById("cv"), ctx = cv.getContext("2d"), stage = document.getElementById("stage"), stageEl = stage;
  let W, H, ox = 0, oy = 0, level = 1, n, nr, walls, cell, ball, stars, holes, goal, got, running = false, t0, raf, last, input = { x: 0, y: 0 }, tilt = null, drag = null, trail = [];
  const keys = {};

  AK.bar({ title: "Neon Labyrinth", stats: [["lvl", "⭐ Lv", 1], ["stars", "🌟", "0/3"], ["time", "⏱", "0:00"]] });
  function resize() { const r = AK.fit(cv, ctx); W = r.w; H = r.h; cell = Math.min(W / n, H / nr); ox = (W - cell * n) / 2; oy = (H - cell * nr) / 2; }
  window.addEventListener("resize", () => { if (n) resize(); });

  function genMaze(rows, cols) {
    // recursive backtracker; walls[r][c] = {t,r,b,l}
    const m = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ t: 1, r: 1, b: 1, l: 1, v: 0 })));
    const st = [[0, 0]]; m[0][0].v = 1;
    while (st.length) {
      const [r, c] = st[st.length - 1];
      const nb = [[r - 1, c, "t", "b"], [r + 1, c, "b", "t"], [r, c - 1, "l", "r"], [r, c + 1, "r", "l"]].filter(([rr, cc]) => rr >= 0 && cc >= 0 && rr < rows && cc < cols && !m[rr][cc].v);
      if (!nb.length) { st.pop(); continue; }
      const [rr, cc, a, b] = AK.pick(nb);
      m[r][c][a] = 0; m[rr][cc][b] = 0; m[rr][cc].v = 1; st.push([rr, cc]);
    }
    // open a few extra passages on bigger mazes so there are multiple routes
    for (let i = 0; i < Math.max(rows, cols); i++) { const r = Math.floor(Math.random() * (rows - 1)), c = Math.floor(Math.random() * cols); m[r][c].b = 0; m[r + 1][c].t = 0; }
    return m;
  }
  function startLevel() {
    // the maze takes the shape of the screen: the short side gets 5+level cells, the long side more
    { const r = stageEl.getBoundingClientRect(), base = Math.min(5 + level, 16), ar = r.width / Math.max(1, r.height);
      if (ar >= 1) { nr = base; n = Math.max(base, Math.round(base * ar)); } else { n = base; nr = Math.max(base, Math.round(base / ar)); }
      n = Math.min(n, 28); nr = Math.min(nr, 28); }
    resize();
    walls = genMaze(nr, n);
    ball = { x: .5, y: .5, vx: 0, vy: 0, r: .26 };
    goal = { r: nr - 1, c: n - 1 };
    const free = []; for (let r = 0; r < nr; r++) for (let c = 0; c < n; c++) if ((r + c) > 2 && !(r === nr - 1 && c === n - 1)) free.push([r, c]);
    AK.shuffle(free);
    stars = free.slice(0, 3).map(([r, c]) => ({ r, c, got: false }));
    // holes never go on the shortest route to the flag, so every maze stays solvable
    const route = pathCells();
    holes = level >= 3 ? free.slice(3).filter(([r, c]) => !route.has(r * n + c)).slice(0, Math.min(level - 2, 8)).map(([r, c]) => ({ r, c })) : [];
    got = 0; trail = []; t0 = performance.now(); running = true; hud();
    last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    AK.toast(`Level ${level} · ${n}×${nr}${holes.length ? ` · ${holes.length} holes!` : ""}`);
  }
  function pathCells() {
    const prev = new Map([[0, -1]]), q = [0];
    while (q.length) {
      const k = q.shift(), r = Math.floor(k / n), c = k % n, w = walls[r][c];
      for (const [ok, rr, cc] of [[!w.t, r - 1, c], [!w.b, r + 1, c], [!w.l, r, c - 1], [!w.r, r, c + 1]]) {
        const kk = rr * n + cc; if (ok && rr >= 0 && cc >= 0 && rr < nr && cc < n && !prev.has(kk)) { prev.set(kk, k); q.push(kk); }
      }
    }
    const set = new Set(); let k = (nr - 1) * n + (n - 1);
    while (k !== -1 && k !== undefined) { set.add(k); k = prev.get(k); }
    return set;
  }
  function loop(t) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min((t - last) / 16.67, 2.5); last = t;
    if (running) { update(dt); if (Math.floor(t / 500) !== Math.floor((t - 16) / 500)) hud(); }
    draw();
  }
  function update(dt) {
    let ax = 0, ay = 0;
    if (keys.ArrowLeft || keys.a) ax -= 1; if (keys.ArrowRight || keys.d) ax += 1;
    if (keys.ArrowUp || keys.w) ay -= 1; if (keys.ArrowDown || keys.s) ay += 1;
    if (drag) { ax += drag.x; ay += drag.y; }
    if (tilt) { ax += tilt.x; ay += tilt.y; }
    const acc = .012;
    ball.vx += ax * acc * dt; ball.vy += ay * acc * dt;
    ball.vx *= Math.pow(.94, dt); ball.vy *= Math.pow(.94, dt);
    const maxV = .22; const sp = Math.hypot(ball.vx, ball.vy); if (sp > maxV) { ball.vx *= maxV / sp; ball.vy *= maxV / sp; }
    const steps = 4;
    for (let s = 0; s < steps; s++) { ball.x += ball.vx * dt / steps; ball.y += ball.vy * dt / steps; collide(); }
    trail.push([ball.x, ball.y]); if (trail.length > 14) trail.shift();
    const r = Math.floor(ball.y), c = Math.floor(ball.x);
    for (const s of stars) if (!s.got && Math.hypot(ball.x - (s.c + .5), ball.y - (s.r + .5)) < .45) { s.got = true; got++; AK.beep(1000 + got * 150, .1, "triangle"); hud(); }
    for (const h of holes) if (Math.hypot(ball.x - (h.c + .5), ball.y - (h.r + .5)) < .3) {
      AK.buzz(); AK.shake(stage); AK.toast("🕳️ Oops! Back to start"); ball = { x: .5, y: .5, vx: 0, vy: 0, r: .26 }; trail = []; return;
    }
    if (r === goal.r && c === goal.c && Math.hypot(ball.x - (c + .5), ball.y - (r + .5)) < .4) win();
  }
  function collide() {
    const r0 = Math.floor(ball.y), c0 = Math.floor(ball.x), R = ball.r;
    for (let r = r0 - 1; r <= r0 + 1; r++) for (let c = c0 - 1; c <= c0 + 1; c++) {
      if (r < 0 || c < 0 || r >= nr || c >= n) continue;
      const w = walls[r][c], segs = [];
      if (w.t) segs.push([c, r, c + 1, r]); if (w.b) segs.push([c, r + 1, c + 1, r + 1]);
      if (w.l) segs.push([c, r, c, r + 1]); if (w.r) segs.push([c + 1, r, c + 1, r + 1]);
      for (const [x1, y1, x2, y2] of segs) {
        const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy;
        let t = ((ball.x - x1) * dx + (ball.y - y1) * dy) / l; t = Math.max(0, Math.min(1, t));
        const px = x1 + t * dx, py = y1 + t * dy, ex = ball.x - px, ey = ball.y - py, d = Math.hypot(ex, ey);
        if (d < R && d > 1e-6) {
          const nx = ex / d, ny = ey / d;
          ball.x = px + nx * R; ball.y = py + ny * R;
          const vn = ball.vx * nx + ball.vy * ny;
          if (vn < 0) { ball.vx -= 1.35 * vn * nx; ball.vy -= 1.35 * vn * ny; if (vn < -.08) AK.beep(180, .03, "triangle", .03); }
        }
      }
    }
    ball.x = Math.max(R, Math.min(n - R, ball.x)); ball.y = Math.max(R, Math.min(nr - R, ball.y));
  }
  function win() {
    running = false;
    const ms = performance.now() - t0, par = n * nr * 160;
    const stars3 = got === 3 && ms < par ? 3 : got >= 2 || ms < par ? 2 : 1;
    AK.chord(); AK.confetti(stars3 * 40); AK.award(8 + level * 5 + got * 3, `maze ${level}`);
    AK.store.set("maze.unlocked", Math.max(AK.store.get("maze.unlocked", 1), level + 1));
    AK.show({ icon: "🏁", title: `Level ${level} escaped!`, stars: stars3, html: `Time <b>${AK.fmtTime(ms)}</b> · stars collected <b>${got}/3</b>`, buttons: [{ label: `▶ Level ${level + 1}`, onClick: () => { level++; startLevel(); } }, { label: "↻ Replay", ghost: true, onClick: startLevel }] });
  }
  function hud() { AK.set("lvl", level); AK.set("stars", `${got || 0}/3`); AK.set("time", AK.fmtTime(running ? performance.now() - t0 : 0)); }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    if (!walls) return;
    const k = cell;
    ctx.save(); ctx.translate(ox, oy);
    // goal, stars, holes
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `${k * .62}px system-ui`; ctx.fillStyle = "rgba(74,222,128,.25)";
    ctx.fillRect(goal.c * k, goal.r * k, k, k);
    ctx.fillStyle = "#fff"; ctx.fillText("🏁", (goal.c + .5) * k, (goal.r + .55) * k);
    holes.forEach(h => { const g = ctx.createRadialGradient((h.c + .5) * k, (h.r + .5) * k, 1, (h.c + .5) * k, (h.r + .5) * k, k * .36); g.addColorStop(0, "#000"); g.addColorStop(1, "rgba(0,0,0,.2)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc((h.c + .5) * k, (h.r + .5) * k, k * .34, 0, 7); ctx.fill(); });
    ctx.fillStyle = "#fff"; stars.forEach(s => { if (!s.got) ctx.fillText("⭐", (s.c + .5) * k, (s.r + .55) * k); });
    // walls
    ctx.strokeStyle = "#5eead4"; ctx.lineWidth = Math.max(2, k * .1); ctx.lineCap = "round"; ctx.shadowColor = "#5eead4"; ctx.shadowBlur = 8;
    ctx.beginPath();
    for (let r = 0; r < nr; r++) for (let c = 0; c < n; c++) {
      const w = walls[r][c];
      if (w.t) { ctx.moveTo(c * k, r * k); ctx.lineTo((c + 1) * k, r * k); }
      if (w.l) { ctx.moveTo(c * k, r * k); ctx.lineTo(c * k, (r + 1) * k); }
      if (r === nr - 1 && w.b) { ctx.moveTo(c * k, (r + 1) * k); ctx.lineTo((c + 1) * k, (r + 1) * k); }
      if (c === n - 1 && w.r) { ctx.moveTo((c + 1) * k, r * k); ctx.lineTo((c + 1) * k, (r + 1) * k); }
    }
    ctx.stroke(); ctx.shadowBlur = 0;
    trail.forEach(([x, y], i) => { ctx.globalAlpha = i / trail.length * .35; ctx.fillStyle = "#f0abfc"; ctx.beginPath(); ctx.arc(x * k, y * k, ball.r * k * i / trail.length, 0, 7); ctx.fill(); });
    ctx.globalAlpha = 1;
    const g = ctx.createRadialGradient((ball.x - .08) * k, (ball.y - .08) * k, 1, ball.x * k, ball.y * k, ball.r * k);
    g.addColorStop(0, "#fff"); g.addColorStop(1, "#d946ef"); ctx.fillStyle = g; ctx.shadowColor = "#d946ef"; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(ball.x * k, ball.y * k, ball.r * k, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    ctx.restore();
    if (drag) { ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(drag.sx, drag.sy, 36, 0, 7); ctx.stroke(); ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.beginPath(); ctx.arc(drag.sx + drag.x * 36, drag.sy + drag.y * 36, 14, 0, 7); ctx.fill(); }
  }
  // input
  document.addEventListener("keydown", e => { if (/Arrow/.test(e.key)) e.preventDefault(); keys[e.key] = true; });
  document.addEventListener("keyup", e => keys[e.key] = false);
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  cv.addEventListener("pointerdown", e => { cv.setPointerCapture(e.pointerId); const [x, y] = pos(e); drag = { sx: x, sy: y, x: 0, y: 0 }; });
  cv.addEventListener("pointermove", e => { if (!drag) return; const [x, y] = pos(e); let dx = (x - drag.sx) / 36, dy = (y - drag.sy) / 36; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } drag.x = dx; drag.y = dy; });
  const end = () => drag = null; cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
  const tiltBtn = document.getElementById("tiltBtn");
  if (!("DeviceOrientationEvent" in window) || !matchMedia("(pointer: coarse)").matches) tiltBtn.style.display = "none";
  tiltBtn.onclick = async () => {
    try { if (typeof DeviceOrientationEvent.requestPermission === "function") { const p = await DeviceOrientationEvent.requestPermission(); if (p !== "granted") return AK.toast("Tilt permission denied"); } } catch (e) { return AK.toast("Tilt not available"); }
    window.addEventListener("deviceorientation", ev => { if (ev.gamma == null) return; tilt = { x: Math.max(-1, Math.min(1, ev.gamma / 25)), y: Math.max(-1, Math.min(1, (ev.beta - 20) / 25)) }; });
    tiltBtn.textContent = "📱 Tilt ON"; AK.toast("Tilt your phone to roll!");
  };
  document.getElementById("restartBtn").onclick = () => startLevel();
  const un = AK.store.get("maze.unlocked", 1);
  n = 6; nr = 6; resize();
  AK.show({ icon: "🌀", title: "Neon Labyrinth", html: "Every level is a brand-new random maze that grows bigger. From level 3, watch out for holes!", buttons: [{ label: "▶ Level 1", onClick: () => { level = 1; startLevel(); } }, ...(un > 1 ? [{ label: `⏩ Continue at level ${un}`, ghost: true, onClick: () => { level = un; startLevel(); } }] : [])] });
})();
