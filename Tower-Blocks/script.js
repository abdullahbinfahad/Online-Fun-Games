(() => {
  "use strict";
  const ZONES = [
    ["🌳 Ground", "#7dd3fc", "#e0f2fe"], ["☁️ Clouds", "#38bdf8", "#bae6fd"], ["🌅 Sunset", "#f97316", "#fde68a"],
    ["🌆 Dusk", "#7c3aed", "#f472b6"], ["🌙 Night", "#1e1b4b", "#4338ca"], ["🚀 Space", "#020617", "#1e1b4b"], ["🌌 Galaxy", "#000", "#581c87"]
  ];
  const BH = 26, BASE = 180;
  const cv = document.getElementById("cv"), ctx = cv.getContext("2d"), stage = document.getElementById("stage");
  let W, H, stack, cur, debris, combo, score, running = false, cam = 0, speed, raf, last, flash = 0, zone = 0;

  AK.bar({ title: "Sky Tower", stats: [["floors", "🏢", 0], ["combo", "✨", 0], ["zone", "", ZONES[0][0]], ["best", "🏆", AK.getBest("tower")]] });
  function resize() { const r = AK.fit(cv, ctx); W = r.w; H = r.h; }
  window.addEventListener("resize", resize);
  const hue = i => (200 + i * 9) % 360;

  function start() {
    stack = [{ x: 0, z: 0, w: BASE, d: BASE, y: 0, c: hue(0) }];
    debris = []; combo = 0; score = 0; cam = 0; speed = 2.4; zone = 0;
    spawn(); running = true; hud(); paintZone();
    last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function spawn() {
    const top = stack[stack.length - 1], axis = stack.length % 2 ? "x" : "z";
    cur = Object.assign({}, top, { y: top.y + BH, axis, dir: 1, c: hue(stack.length) });
    cur[axis] = -200;
  }
  function loop(t) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min((t - last) / 16.67, 2.5); last = t;
    if (running && cur) {
      cur[cur.axis] += speed * cur.dir * dt;
      if (Math.abs(cur[cur.axis]) > 260) { cur[cur.axis] = 260 * Math.sign(cur[cur.axis]); cur.dir *= -1; }
    }
    debris.forEach(d => { d.vy += .5 * dt; d.y -= d.vy * dt; d.rot += d.vr * dt; });
    debris = debris.filter(d => d.y > cam - 900);
    const targetCam = Math.max(0, stack.length * BH - H * .35);
    cam += (targetCam - cam) * .08;
    if (flash > 0) flash -= .05 * dt;
    draw();
  }
  function drop() {
    if (!running) return;
    const top = stack[stack.length - 1], ax = cur.axis, size = ax === "x" ? "w" : "d";
    const delta = cur[ax] - top[ax], overlap = cur[size] - Math.abs(delta);
    if (overlap <= 0) {
      debris.push(Object.assign({}, cur, { vy: 0, rot: 0, vr: .02 * Math.sign(delta) }));
      cur = null; return over();
    }
    if (Math.abs(delta) < 5) {
      cur[ax] = top[ax]; combo++; flash = 1;
      if (combo >= 3) { cur[size] = Math.min(BASE, cur[size] + 8); }
      AK.beep(500 + Math.min(combo, 12) * 70, .12, "triangle");
      if (combo >= 3) AK.toast(combo >= 8 ? `🌟 PERFECT x${combo}!!` : `✨ Perfect x${combo}`, 800);
      score += 2 + combo;
    } else {
      combo = 0;
      // chopped piece
      const piece = Object.assign({}, cur, { vy: 0, rot: 0, vr: .01 * Math.sign(delta) });
      piece[size] = Math.abs(delta);
      piece[ax] = delta > 0 ? cur[ax] + overlap / 2 + 0 : cur[ax] - overlap / 2;
      piece[ax] = delta > 0 ? top[ax] + top[size] / 2 + Math.abs(delta) / 2 : top[ax] - top[size] / 2 - Math.abs(delta) / 2;
      debris.push(piece);
      cur[size] = overlap; cur[ax] = top[ax] + delta / 2;
      AK.beep(300, .06, "square", .03);
      score += 1;
    }
    delete cur.dir; stack.push(cur);
    const floors = stack.length - 1;
    speed = Math.min(2.4 + floors * .09, 7.5);
    const nz = Math.min(Math.floor(floors / 10), ZONES.length - 1);
    if (nz > zone) { zone = nz; paintZone(); AK.chord(); AK.toast(`Entering ${ZONES[zone][0]}!`, 1800); AK.award(10 + zone * 5, ZONES[zone][0]); }
    hud(); spawn();
  }
  function over() {
    running = false; AK.buzz();
    const floors = stack.length - 1, b = AK.best("tower", floors);
    AK.award(floors * 1.5, "tower");
    setTimeout(() => AK.show({ icon: "🏗️", title: b.isNew ? "New record tower!" : "Tower complete", html: `<b>${floors}</b> floors · reached ${ZONES[zone][0]} · best <b>${b.best}</b>`, buttons: [{ label: "↻ Build again", onClick: start }] }), 700);
    hud();
  }
  function paintZone() { const z = ZONES[zone]; stage.style.background = `linear-gradient(180deg, ${z[1]}, ${z[2]})`; }
  function hud() { const f = stack ? stack.length - 1 : 0; AK.set("floors", f, true); AK.set("combo", combo); AK.set("zone", ZONES[zone][0]); AK.set("best", Math.max(AK.getBest("tower"), f)); }

  // isometric drawing
  const K = () => Math.min(W, H) / 520;
  function proj(x, y, z) { const k = K(); return [W / 2 + (x - z) * .866 * k, H * .62 + ((x + z) * .5 - (y - cam)) * k]; }
  function box(b, alpha = 1) {
    const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2, y0 = b.y, y1 = b.y + BH;
    const P = (x, y, z) => proj(x, y, z);
    const face = (pts, l) => { ctx.fillStyle = `hsla(${b.c}, 70%, ${l}%, ${alpha})`; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); };
    face([P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], 66);   // top
    face([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], 50);   // front-left (z1)
    face([P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0)], 40);   // front-right (x1)
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    if (zone >= 4) { ctx.fillStyle = "rgba(255,255,255,.7)"; for (let i = 0; i < 40; i++) { const x = (i * 97) % W, y = (i * 53 + cam * .2) % H; ctx.fillRect(x, y, 1.5, 1.5); } }
    if (!stack) return;
    const from = Math.max(0, stack.length - 40);
    for (let i = from; i < stack.length; i++) box(stack[i]);
    if (flash > 0 && stack.length > 1) { const t = stack[stack.length - 1]; ctx.globalCompositeOperation = "lighter"; box(Object.assign({}, t, { c: 60 }), flash * .5); ctx.globalCompositeOperation = "source-over"; }
    if (cur) box(cur);
    debris.forEach(d => box(d, .9));
    ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.font = `800 ${Math.round(H * .09)}px system-ui`; ctx.textAlign = "center";
    ctx.fillText(stack.length - 1, W / 2, H * .14);
  }
  stage.addEventListener("pointerdown", e => { e.preventDefault(); if (!AK.isShown()) drop(); });
  document.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (!AK.isShown()) drop(); } });
  resize(); hud();
  AK.show({ icon: "🏗️", title: "Sky Tower Builder", html: "Stack blocks as high as you can! Every 10 floors you reach a new zone — from the ground all the way to the galaxy. Perfect drops build combos and grow your block back.", buttons: [{ label: "▶ Build", onClick: start }] });
})();
