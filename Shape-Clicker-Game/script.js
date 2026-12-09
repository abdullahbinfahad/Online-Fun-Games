(() => {
  "use strict";
  const COLORS = [["blue", "#3b82f6", "🟦"], ["red", "#ef4444", "🟥"], ["green", "#22c55e", "🟩"], ["yellow", "#facc15", "🟨"], ["purple", "#a855f7", "🟪"]];
  const SHAPES = ["circle", "square", "tri", "star", "diamond"];
  const ROUNDS = 10;
  const stage = document.getElementById("stage"), msg = document.getElementById("msg"), ruleEl = document.getElementById("rule"), timesEl = document.getElementById("times");
  let level = 1, round, times, misses, shapeEl, shownAt, waitT, hideT, rule, active = false, isTarget, total = 0;

  AK.bar({ title: "Shape Shifter", stats: [["lvl", "⭐ Lv", 1], ["round", "🔷", "0/10"], ["avg", "⚡", "–"], ["best", "🏆", fmtMs(AK.getBest("shape.react", 0))]] });
  function fmtMs(v) { return v ? Math.round(v) + "ms" : "–"; }
  const cfg = () => ({ size: Math.max(.07, .2 - level * .013), life: Math.max(450, 1500 - level * 110), decoys: level >= 3, maxAvg: Math.max(420, 750 - level * 30) });

  function startLevel() {
    round = 0; times = []; misses = 0; timesEl.innerHTML = "";
    const c = cfg();
    rule = c.decoys ? AK.pick(COLORS) : null;
    ruleEl.textContent = rule ? `Only click ${rule[2]} ${rule[0].toUpperCase()} shapes — let the others vanish!` : "Click every shape as fast as you can";
    ruleEl.style.background = rule ? rule[1] + "55" : "";
    hud(); next();
  }
  function next() {
    clearTimeout(waitT); clearTimeout(hideT);
    if (shapeEl) { shapeEl.remove(); shapeEl = null; }
    if (round >= ROUNDS) return levelEnd();
    active = false; msg.textContent = "Wait for it…";
    waitT = setTimeout(show, AK.rand(600, 2000));
  }
  function show() {
    msg.textContent = "";
    const c = cfg(), r = stage.getBoundingClientRect(), s = Math.min(r.width, r.height) * c.size * AK.rand(.8, 1.3);
    isTarget = !rule || Math.random() < .6;
    const col = isTarget ? (rule || AK.pick(COLORS)) : AK.pick(COLORS.filter(x => x !== rule));
    shapeEl = document.createElement("div");
    shapeEl.className = "shape " + AK.pick(SHAPES);
    Object.assign(shapeEl.style, { width: s + "px", height: s + "px", left: AK.rand(0, r.width - s) + "px", top: AK.rand(0, r.height - s) + "px", background: col[1] });
    shapeEl.style.setProperty("--c", col[1]);
    stage.appendChild(shapeEl);
    shownAt = performance.now(); active = true;
    hideT = setTimeout(() => {
      active = false;
      if (isTarget) { misses++; addTime("miss", "miss"); AK.beep(200, .1); }
      else { addTime("✓ skip", "fast"); AK.beep(800, .05, "triangle"); }
      round++; hud(); next();
    }, c.life * (isTarget ? 1 : .9));
  }
  function addTime(text, cls) { const s = document.createElement("span"); s.className = "t " + cls; s.textContent = text; timesEl.appendChild(s); }
  stage.addEventListener("pointerdown", e => {
    if (AK.isShown() || round >= ROUNDS) return;
    if (!active) {
      // clicked before the shape appeared
      if (!shapeEl) { clearTimeout(waitT); msg.textContent = "Too early! 🙈"; AK.beep(180, .08); misses++; addTime("early", "miss"); round++; hud(); setTimeout(next, 600); }
      return;
    }
    const hit = e.target === shapeEl;
    if (!hit) { AK.beep(220, .04); return; }
    clearTimeout(hideT); active = false;
    if (!isTarget) { misses++; addTime("wrong", "miss"); AK.buzz(); AK.shake(stage); }
    else {
      const ms = performance.now() - shownAt; times.push(ms);
      addTime(Math.round(ms) + "ms", ms < 400 ? "fast" : ms < 650 ? "" : "slow");
      AK.beep(ms < 400 ? 1100 : 750, .06, "triangle");
      AK.float(e.clientX, e.clientY, Math.round(ms) + "ms", ms < 400 ? "#4ade80" : "#fff");
      const b = AK.best("shape.react", ms, true); if (b.isNew) { AK.toast("⚡ New fastest click!"); }
    }
    round++; hud(); next();
  });
  function levelEnd() {
    const avg = times.length ? times.reduce((a, b) => a + b, 0) / times.length : 9999, c = cfg();
    const ok = misses <= 2 && avg <= c.maxAvg;
    msg.textContent = "";
    if (ok) {
      const stars = misses === 0 && avg < c.maxAvg * .75 ? 3 : misses <= 1 ? 2 : 1;
      total += Math.round(1000 - avg) + level * 50;
      AK.chord(); if (stars === 3) AK.confetti(); AK.award(6 + level * 4 + stars * 3, `level ${level}`);
      AK.show({ icon: "⚡", title: `Level ${level} passed!`, stars, html: `Average <b>${Math.round(avg)}ms</b> (needed ≤ ${c.maxAvg}) · misses <b>${misses}</b><br>Next: smaller, faster shapes${level + 1 >= 3 ? " + colour rules" : ""}.`, buttons: [{ label: `▶ Level ${level + 1}`, onClick: () => { level++; startLevel(); } }] });
    } else {
      AK.chord(false);
      AK.show({ icon: "🐢", title: "Not quite!", html: `Average <b>${times.length ? Math.round(avg) + "ms" : "–"}</b> (need ≤ ${c.maxAvg}ms) · misses <b>${misses}</b> (max 2)`, buttons: [{ label: "↻ Retry level", onClick: startLevel }] });
    }
  }
  function hud() {
    AK.set("lvl", level); AK.set("round", `${Math.min(round, ROUNDS)}/${ROUNDS}`);
    AK.set("avg", times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) + "ms" : "–");
    AK.set("best", fmtMs(AK.getBest("shape.react", 0)));
  }
  times = []; round = 0; hud(); msg.textContent = "Tap ▶ to start";
  AK.show({ icon: "🔷", title: "Shape Shifter Challenge", html: "Test your reflexes! Click each shape the moment it appears. Keep your average fast and miss at most 2 to pass. From level 3, only click the colour you're told to.", buttons: [{ label: "▶ Start", onClick: startLevel }] });
})();
