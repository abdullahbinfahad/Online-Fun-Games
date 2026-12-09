(() => {
  "use strict";
  const ARROWS = 5;
  // level: target distance (0-1 of width), height variance, wind range, moving speed, target radius, score needed
  const LEVELS = [
    { d: .55, wind: 0, move: 0, rad: .085, need: 25 }, { d: .65, wind: 1, move: 0, rad: .08, need: 28 },
    { d: .75, wind: 2, move: 0, rad: .075, need: 30 }, { d: .7, wind: 1, move: .4, rad: .075, need: 30 },
    { d: .8, wind: 3, move: 0, rad: .07, need: 32 }, { d: .78, wind: 2, move: .7, rad: .07, need: 32 },
    { d: .85, wind: 4, move: .5, rad: .065, need: 34 }, { d: .86, wind: 3, move: 1, rad: .062, need: 35 },
    { d: .88, wind: 5, move: .8, rad: .06, need: 36 }, { d: .9, wind: 6, move: 1.2, rad: .055, need: 38 }
  ];
  const cv = document.getElementById("cv"), ctx = cv.getContext("2d");
  let W, H, level = 1, arrows, lvlScore, total, wind, target, arrow, stuckArrows, aim = null, running = false, raf, last, tTime = 0, clouds = [];

  AK.bar({ title: "Archery", stats: [["lvl", "⭐ Lv", 1], ["arrows", "🏹", ARROWS], ["pts", "🎯", "0/25"], ["total", "💎", 0]] });
  function resize() { const r = AK.fit(cv, ctx); W = r.w; H = r.h; }
  window.addEventListener("resize", resize);
  const L = () => LEVELS[level - 1];
  const ground = () => H * .62 + (H * .38) * .35;
  const bow = () => ({ x: W * .1, y: H * .55 });

  function startLevel() {
    arrows = ARROWS; lvlScore = 0; stuckArrows = []; arrow = null;
    wind = L().wind ? +(AK.rand(-L().wind, L().wind)).toFixed(1) : 0;
    target = { x: W * L().d, baseY: H * AK.rand(.35, .55), y: 0, r: Math.min(W, H) * L().rad * 1.4, phase: Math.random() * 6 };
    clouds = [...Array(4)].map(() => ({ x: Math.random() * W, y: AK.rand(.05, .3) * H, s: AK.rand(.6, 1.3) }));
    running = true; hud();
    AK.toast(`Level ${level} · need ${L().need} pts${wind ? ` · wind ${wind > 0 ? "→" : "←"} ${Math.abs(wind)}` : ""}`, 2200);
  }
  function loop(t) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min((t - (last || t)) / 16.67, 2.5); last = t; tTime += dt;
    if (target) target.y = target.baseY + (L().move ? Math.sin(tTime * .03 * L().move + target.phase) * H * .16 : 0);
    clouds.forEach(c => { c.x += (.2 + wind * .15) * dt; if (c.x > W + 80) c.x = -80; if (c.x < -80) c.x = W + 80; });
    if (arrow) step(dt);
    draw();
  }
  function step(dt) {
    const g = W * .0006, wa = wind * W * .00003, sub = 4;
    for (let i = 0; i < sub; i++) {
      arrow.vy += g * dt / sub; arrow.vx += wa * dt / sub;
      arrow.x += arrow.vx * dt / sub; arrow.y += arrow.vy * dt / sub;
      // hit target? the face is a vertical ellipse at target.x
      if (arrow.x >= target.x - 4 && arrow.prevX < target.x - 4 + 1e9 && Math.abs(arrow.x - target.x) < 8) {
        const dy = Math.abs(arrow.y - target.y);
        if (dy <= target.r) {
          const ring = Math.min(9, Math.floor(dy / target.r * 10)), pts = 10 - ring;
          return land(pts, dy);
        }
      }
      arrow.prevX = arrow.x;
      if (arrow.y > ground() || arrow.x > W + 30 || arrow.x < -30) return land(0);
    }
  }
  function land(pts) {
    stuckArrows.push({ x: arrow.x, y: arrow.y, a: Math.atan2(arrow.vy, arrow.vx), onTarget: pts > 0, off: arrow.y - target.y });
    arrow = null; arrows--;
    if (pts) {
      lvlScore += pts; total += pts;
      const r = cv.getBoundingClientRect();
      AK.float(r.left + target.x / W * r.width, r.top + (target.y / H) * r.height, pts === 10 ? "🎯 BULLSEYE +10" : `+${pts}`, pts >= 8 ? "#fde047" : "#fff");
      AK.beep(pts === 10 ? 1200 : 500 + pts * 50, .1, "triangle");
      if (pts === 10) AK.vibrate(40);
    } else { AK.beep(180, .1); AK.toast("Miss!", 800); }
    hud(true);
    if (arrows <= 0) setTimeout(endLevel, 700);
  }
  function endLevel() {
    running = false;
    const ok = lvlScore >= L().need;
    const stars = lvlScore >= L().need + 12 ? 3 : lvlScore >= L().need + 6 ? 2 : ok ? 1 : 0;
    AK.best("archery", total);
    if (ok) {
      AK.chord(); if (stars === 3) AK.confetti(); AK.award(8 + level * 4 + stars * 3, `level ${level}`);
      AK.store.set("archery.unlocked", Math.max(AK.store.get("archery.unlocked", 1), Math.min(level + 1, LEVELS.length)));
      if (level === LEVELS.length) return AK.show({ icon: "👑", title: "Master archer!", stars, html: `All 10 levels done · total <b>${total}</b>`, buttons: [{ label: "↻ Play again", onClick: () => { level = 1; total = 0; startLevel(); } }] });
      AK.show({ icon: "🏹", title: `Level ${level} cleared!`, stars, html: `${lvlScore} pts (needed ${L().need}). Next: farther${LEVELS[level].move ? ", moving target" : ""}${LEVELS[level].wind > L().wind ? ", stronger wind" : ""}.`, buttons: [{ label: `▶ Level ${level + 1}`, onClick: () => { level++; startLevel(); } }, { label: "↻ Replay", ghost: true, onClick: () => { total -= lvlScore; startLevel(); } }] });
    } else {
      AK.chord(false);
      AK.show({ icon: "😬", title: "Not enough points", html: `${lvlScore} of ${L().need} needed. Aim for the yellow centre!`, buttons: [{ label: "↻ Retry level", onClick: () => { total -= lvlScore; startLevel(); } }] });
    }
  }
  function hud(b) { AK.set("lvl", level); AK.set("arrows", arrows); AK.set("pts", `${lvlScore}/${L().need}`, b); AK.set("total", total); }

  // aiming
  function pos(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
  cv.addEventListener("pointerdown", e => { if (!running || arrow || arrows <= 0) return; cv.setPointerCapture(e.pointerId); aim = { s: pos(e), c: pos(e) }; });
  cv.addEventListener("pointermove", e => { if (aim) aim.c = pos(e); });
  const release = () => {
    if (!aim) return;
    const { dx, dy, power } = pull(); aim = null;
    if (power < .08) return;
    const b = bow(), sp = W * .028 * power;
    const a = Math.atan2(dy, dx);
    arrow = { x: b.x, y: b.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, prevX: b.x };
    AK.beep(300, .12, "sawtooth", .03);
  };
  cv.addEventListener("pointerup", release); cv.addEventListener("pointercancel", () => aim = null);
  function pull() {
    // direction is opposite to the drag (pull back to shoot forward)
    let dx = aim.s.x - aim.c.x, dy = aim.s.y - aim.c.y;
    const len = Math.hypot(dx, dy), max = Math.min(W, H) * .4;
    const power = Math.min(len / max, 1);
    if (dx < 1) dx = 1;
    return { dx, dy, power };
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,.85)";
    clouds.forEach(c => { ctx.beginPath(); ctx.ellipse(c.x, c.y, 40 * c.s, 14 * c.s, 0, 0, 7); ctx.ellipse(c.x + 20 * c.s, c.y - 8 * c.s, 26 * c.s, 14 * c.s, 0, 0, 7); ctx.fill(); });
    if (!target) return;
    // target stand + face
    ctx.fillStyle = "#78350f"; ctx.fillRect(target.x - 3, target.y, 6, ground() - target.y);
    const rings = ["#fff", "#fff", "#111", "#111", "#3b82f6", "#3b82f6", "#ef4444", "#ef4444", "#facc15", "#facc15"];
    for (let i = 0; i < 10; i++) { ctx.fillStyle = rings[i]; ctx.beginPath(); ctx.ellipse(target.x, target.y, target.r * .28 * (1 - i / 10), target.r * (1 - i / 10), 0, 0, 7); ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.stroke(); }
    // stuck arrows
    stuckArrows.forEach(s => drawArrow(s.x, s.onTarget ? target.y + s.off : s.y, s.a, .9));
    // bow
    const b = bow();
    ctx.strokeStyle = "#92400e"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(b.x, b.y, H * .09, -1.2, 1.2); ctx.stroke();
    let ang = 0, pw = 0;
    if (aim) { const p = pull(); ang = Math.atan2(p.dy, p.dx); pw = p.power; }
    const tip = H * .09, back = pw * H * .07;
    ctx.strokeStyle = "#e5e7eb"; ctx.lineWidth = 1.5; ctx.beginPath();
    ctx.moveTo(b.x + Math.cos(-1.2) * tip, b.y + Math.sin(-1.2) * tip); ctx.lineTo(b.x - back * Math.cos(ang), b.y - back * Math.sin(ang)); ctx.lineTo(b.x + Math.cos(1.2) * tip, b.y + Math.sin(1.2) * tip); ctx.stroke();
    if (aim) {
      drawArrow(b.x - back * Math.cos(ang) + Math.cos(ang) * 40, b.y - back * Math.sin(ang) + Math.sin(ang) * 40, ang, 1);
      // trajectory preview (first part only)
      let x = b.x, y = b.y, sp = W * .028 * pw, vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp;
      ctx.fillStyle = "rgba(255,255,255,.75)";
      for (let i = 0; i < 26; i++) { for (let k = 0; k < 2; k++) { vy += W * .0006; vx += wind * W * .00003; x += vx; y += vy; } if (i % 2 === 0) { ctx.beginPath(); ctx.arc(x, y, 2.5, 0, 7); ctx.fill(); } }
      ctx.fillStyle = "#fff"; ctx.font = "700 14px system-ui"; ctx.textAlign = "left"; ctx.fillText(`Power ${Math.round(pw * 100)}%`, b.x - 20, b.y + H * .14);
    } else if (!arrow && arrows > 0 && running) drawArrow(b.x + 30, b.y, 0, 1);
    if (arrow) drawArrow(arrow.x, arrow.y, Math.atan2(arrow.vy, arrow.vx), 1);
    // wind flag
    ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(W - 120, 10, 110, 34, 17) : ctx.rect(W - 120, 10, 110, 34); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "600 14px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(wind ? `🌬️ ${wind > 0 ? "→" : "←"} ${Math.abs(wind)}` : "🌬️ calm", W - 65, 27);
  }
  function drawArrow(x, y, a, alpha) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.globalAlpha = alpha;
    ctx.strokeStyle = "#78350f"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-42, 0); ctx.lineTo(0, 0); ctx.stroke();
    ctx.fillStyle = "#475569"; ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(-6, -5); ctx.lineTo(-6, 5); ctx.fill();
    ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.moveTo(-42, 0); ctx.lineTo(-50, -6); ctx.lineTo(-36, 0); ctx.lineTo(-50, 6); ctx.fill();
    ctx.restore();
  }
  resize(); total = 0; raf = requestAnimationFrame(loop);
  const un = AK.store.get("archery.unlocked", 1);
  AK.show({ icon: "🏹", title: "Laser Archery", html: `10 levels · 5 arrows each · score enough points to advance. Farther targets, moving targets and wind make it harder!`,
    buttons: [{ label: "▶ Start level 1", onClick: () => { level = 1; startLevel(); } }, ...(un > 1 ? [{ label: `⏩ Continue at level ${un}`, ghost: true, onClick: () => { level = un; startLevel(); } }] : [])] });
})();
