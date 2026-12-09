(() => {
  "use strict";
  const HOLES = 9, MAX_LEVEL = 10, LEVEL_TIME = 20;
  const $ = (id) => document.getElementById(id);
  const game = $("game"), overlay = $("overlay");

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  };

  // Build holes
  const holes = [];
  for (let i = 0; i < HOLES; i++) {
    const h = document.createElement("button");
    h.className = "hole"; h.setAttribute("aria-label", "Hole " + (i + 1));
    h.innerHTML = '<span class="mole"></span>';
    h.dataset.i = i;
    game.appendChild(h);
    holes.push({ el: h, mole: h.firstChild, type: null, until: 0 });
  }

  // Level tuning
  const cfg = (lv) => ({
    target: 6 + lv * 3,                                   // 9 … 36
    upTime: Math.max(430, 1150 - (lv - 1) * 80),          // ms a mole stays up
    spawn: Math.max(330, 900 - (lv - 1) * 62),            // ms between spawns
    maxUp: lv < 3 ? 1 : lv < 6 ? 2 : 3,                   // moles up at once
    bomb: lv < 2 ? 0 : Math.min(.06 + lv * .018, .24),
    gold: .07,
    clock: lv < 2 ? 0 : .05
  });

  let level, lives, score, total, timeLeft, combo, lastHit, running, paused, lastT, spawnAcc, raf;

  function newGame() { level = 1; lives = 3; total = 0; startLevel(); }
  function startLevel() {
    score = 0; combo = 1; lastHit = 0; timeLeft = LEVEL_TIME * 1000; spawnAcc = 0;
    holes.forEach(clearHole);
    overlay.classList.remove("show");
    running = true; paused = false; $("pauseBtn").textContent = "⏸";
    lastT = performance.now();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
    hud(); beep(520, .1);
  }
  function tick(t) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(t - lastT, 100); lastT = t;
    if (!running || paused) return;
    timeLeft -= dt;
    const c = cfg(level);
    // retract expired moles
    holes.forEach(h => { if (h.type && t > h.until) { if (h.type === "mole" || h.type === "gold") breakCombo(); clearHole(h); } });
    spawnAcc += dt;
    if (spawnAcc >= c.spawn) { spawnAcc = 0; spawn(t, c); }
    if (timeLeft <= 0) { timeLeft = 0; endLevel(false); }
    hud();
  }
  function spawn(t, c) {
    const upCount = holes.filter(h => h.type).length;
    if (upCount >= c.maxUp) return;
    const free = holes.filter(h => !h.type && !h.cool);
    if (!free.length) return;
    const h = free[Math.floor(Math.random() * free.length)];
    const r = Math.random();
    h.type = r < c.bomb ? "bomb" : r < c.bomb + c.gold ? "gold" : r < c.bomb + c.gold + c.clock ? "clock" : "mole";
    h.mole.textContent = { mole: "🐹", gold: "🌟", bomb: "💣", clock: "⏰" }[h.type];
    h.until = t + c.upTime * (h.type === "gold" ? .75 : h.type === "bomb" ? 1.3 : 1);
    h.el.classList.add("up");
  }
  function clearHole(h) {
    h.type = null; h.el.classList.remove("up");
    h.cool = true; setTimeout(() => { h.cool = false; }, 160);   // brief pause before a hole reuses
  }

  function whack(h, x, y) {
    if (!running || paused) return;
    if (!h.type) { breakCombo(); return; }
    const type = h.type;
    h.el.classList.remove("hit"); void h.el.offsetWidth; h.el.classList.add("hit");
    clearHole(h);
    if (type === "bomb") {
      lives--; breakCombo(); beep(140, .3, "sawtooth");
      h.el.classList.add("bad"); setTimeout(() => h.el.classList.remove("bad"), 320);
      float(x, y, "💥 -1 ❤️", "#f87171");
      if (navigator.vibrate) navigator.vibrate([60, 40, 60]);
      hud();
      if (lives <= 0) return gameOver();
      return;
    }
    const now = performance.now();
    combo = now - lastHit < 1200 ? Math.min(combo + 1, 5) : 1;
    lastHit = now;
    if (type === "clock") { timeLeft += 3000; float(x, y, "+3s ⏰", "#93c5fd"); beep(990, .1, "triangle"); }
    else {
      const pts = (type === "gold" ? 5 : 1) * (combo >= 3 ? 2 : 1);
      score += pts; total += pts;
      float(x, y, (type === "gold" ? "🌟 +" : "+") + pts + (combo >= 3 ? " 🔥" : ""), type === "gold" ? "#fde047" : "#fff");
      beep(type === "gold" ? 1200 : 600 + combo * 80, .07, type === "gold" ? "triangle" : "square");
    }
    const cb = $("combo"); cb.classList.add("bump"); setTimeout(() => cb.classList.remove("bump"), 150);
    hud();
    if (score >= cfg(level).target) endLevel(true);
  }
  function breakCombo() { combo = 1; }

  function endLevel(cleared) {
    running = false;
    holes.forEach(clearHole);
    if (cleared) {
      const bonus = Math.ceil(timeLeft / 1000);
      total += bonus;
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, .12, "triangle"), i * 90));
      saveBest();
      if (window.AK) AK.award(8 + level * 4, `mole level ${level}`);
      if (level >= MAX_LEVEL) return show("👑 You beat all 10 levels!", `Final score <b>${total}</b>. You are the Mole Master!`, "🔁 Play again", newGame, false);
      level++;
      show(`✅ Level ${level - 1} cleared!`, `Time bonus +${bonus}. Total <b>${total}</b>.<br>Next: hit <b>${cfg(level).target}</b> — moles get faster${level === 2 ? " and 💣 bombs appear" : ""}!`, `▶ Level ${level}`, startLevel, true);
    } else {
      lives--;
      beep(200, .3, "sawtooth");
      hud();
      if (lives <= 0) return gameOver();
      show("⏰ Time's up!", `You needed ${cfg(level).target}, got ${score}. You lost a ❤️ — ${lives} left. Try level ${level} again!`, `↻ Retry Level ${level}`, startLevel, true);
    }
  }
  function gameOver() {
    running = false; holes.forEach(clearHole);
    const isBest = saveBest();
    show(isBest ? "🏆 New Best!" : "💀 Game Over", `You reached level <b>${level}</b> with <b>${total}</b> points.`, "🔁 Play again", newGame, false);
  }
  function saveBest() {
    const best = store.get("mole.best", 0);
    if (total > best) { store.set("mole.best", total); hud(); return true; }
    return false;
  }
  let nextAction = newGame;
  function show(title, html, btn, action, canRestart) {
    $("ovTitle").textContent = title;
    $("ovText").innerHTML = html;
    $("startBtn").textContent = btn;
    $("restartBtn").hidden = !canRestart;
    nextAction = action;
    overlay.classList.add("show");
    hud();
  }
  $("startBtn").addEventListener("click", () => nextAction());
  $("restartBtn").addEventListener("click", newGame);

  function togglePause() {
    if (!running) return;
    paused = !paused;
    $("pauseBtn").textContent = paused ? "▶" : "⏸";
    lastT = performance.now();
    game.style.opacity = paused ? .4 : 1;
  }
  $("pauseBtn").addEventListener("click", togglePause);
  document.addEventListener("keydown", (e) => {
    if (e.key === " " || e.key === "p") { e.preventDefault(); if (running) togglePause(); else if (overlay.classList.contains("show")) nextAction(); }
    const n = parseInt(e.key, 10);                 // number keys 1-9 whack holes (numpad layout)
    if (n >= 1 && n <= 9 && running) {
      const map = [6, 7, 8, 3, 4, 5, 0, 1, 2];
      const h = holes[map[n - 1]], r = h.el.getBoundingClientRect();
      whack(h, r.left + r.width / 2, r.top);
    }
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden && running && !paused) togglePause(); });

  game.addEventListener("pointerdown", (e) => {
    const el = e.target.closest(".hole"); if (!el) return;
    e.preventDefault();
    whack(holes[+el.dataset.i], e.clientX, e.clientY);
  });

  function hud() {
    $("level").textContent = level;
    $("score").textContent = score;
    $("target").textContent = cfg(level).target;
    $("lives").textContent = Math.max(lives, 0);
    $("time").textContent = Math.ceil(timeLeft / 1000);
    $("timebar").style.transform = `scaleX(${Math.max(0, Math.min(1, timeLeft / (LEVEL_TIME * 1000)))})`;
    $("combo").textContent = "Combo x" + combo + (combo >= 3 ? " 🔥" : "");
    $("best").textContent = Math.max(store.get("mole.best", 0), total);
  }
  function float(x, y, txt, color) {
    const f = document.createElement("div");
    f.className = "float"; f.textContent = txt; f.style.color = color;
    f.style.left = (x - 20) + "px"; f.style.top = (y - 30) + "px";
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 700);
  }
  let ac;
  function beep(f, d, type = "sine") {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.05, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + d);
      o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d);
    } catch (e) { }
  }

  level = 1; lives = 3; score = 0; total = 0; timeLeft = LEVEL_TIME * 1000; combo = 1;
  hud();
})();
