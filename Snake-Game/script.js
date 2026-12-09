(() => {
  "use strict";
  const N = 20;                      // grid size (N x N)
  const FOOD_PER_LEVEL = 5;
  const MAX_LEVEL = 10;
  const SPEEDS = { easy: 170, normal: 130, hard: 95 };   // ms per step at level 1

  const cv = document.getElementById("board");
  const ctx = cv.getContext("2d");
  const $ = (id) => document.getElementById(id);
  const overlay = $("overlay"), toastEl = $("toast");

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  };
  let diff = store.get("snake.diff", "normal");
  let mode = store.get("snake.mode", "walls");

  let snake, dir, queue, food, bonus, walls, score, level, eaten, running, paused, over, timer, lastStep, particles;

  const bestKey = () => `snake.best.${diff}.${mode}`;
  const key = (x, y) => x + "," + y;

  // ---------- canvas sizing (crisp on retina) ----------
  let cell = 30;
  function resize() {
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(r.width * dpr);
    cv.height = Math.round(r.height * dpr);
    cell = cv.width / N;
    draw();
  }
  window.addEventListener("resize", resize);

  // ---------- helpers ----------
  function freeCell(avoidAhead) {
    const occ = new Set(snake.map(s => key(s.x, s.y)));
    walls.forEach(w => occ.add(w));
    if (food) occ.add(key(food.x, food.y));
    if (bonus) occ.add(key(bonus.x, bonus.y));
    if (avoidAhead) {                    // keep a safe lane in front of the head
      const h = snake[0];
      for (let i = 1; i <= 4; i++) occ.add(key((h.x + dir.x * i + N) % N, (h.y + dir.y * i + N) % N));
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) occ.add(key(h.x + dx, h.y + dy));
    }
    const free = [];
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if (!occ.has(key(x, y))) free.push({ x, y });
    return free.length ? free[Math.floor(Math.random() * free.length)] : null;
  }
  function addWalls(level) {
    // From level 3 on, every level adds a short wall segment (never on/near the snake).
    if (level < 3) return;
    const len = Math.min(2 + Math.floor(level / 3), 5);
    for (let tries = 0; tries < 60; tries++) {
      const start = freeCell(true); if (!start) return;
      const horiz = Math.random() < .5, seg = [];
      let ok = true;
      for (let i = 0; i < len; i++) {
        const x = start.x + (horiz ? i : 0), y = start.y + (horiz ? 0 : i);
        if (x >= N || y >= N) { ok = false; break; }
        const k = key(x, y), h = snake[0];
        if (walls.has(k) || snake.some(s => s.x === x && s.y === y) || (food && food.x === x && food.y === y) || (Math.abs(h.x - x) + Math.abs(h.y - y) < 4)) { ok = false; break; }
        seg.push(k);
      }
      if (ok) { seg.forEach(k => walls.add(k)); return; }
    }
  }
  const stepMs = () => Math.max(55, SPEEDS[diff] - (level - 1) * 8);

  // ---------- game flow ----------
  function reset() {
    const m = Math.floor(N / 2);
    snake = [{ x: m, y: m }, { x: m - 1, y: m }, { x: m - 2, y: m }];
    dir = { x: 1, y: 0 }; queue = [];
    walls = new Set(); food = null; bonus = null; particles = [];
    score = 0; level = 1; eaten = 0; over = false; paused = false;
    food = freeCell(true);
    hud();
  }
  function start() {
    reset();
    overlay.classList.remove("show");
    running = true; lastStep = performance.now();
    cancelAnimationFrame(timer); timer = requestAnimationFrame(loop);
    beep(520, .08);
  }
  function loop(t) {
    timer = requestAnimationFrame(loop);
    if (paused || over) { draw(); return; }
    if (t - lastStep >= stepMs()) { lastStep = t; step(); }
    draw(t);
  }
  function step() {
    if (queue.length) dir = queue.shift();
    const h = snake[0];
    let nx = h.x + dir.x, ny = h.y + dir.y;
    if (mode === "wrap") { nx = (nx + N) % N; ny = (ny + N) % N; }
    if (nx < 0 || ny < 0 || nx >= N || ny >= N) return die();
    if (walls.has(key(nx, ny))) return die();
    const willEat = food && nx === food.x && ny === food.y;
    // the tail moves away this step unless we eat, so it is a legal square
    const body = willEat ? snake : snake.slice(0, -1);
    if (body.some(s => s.x === nx && s.y === ny)) return die();

    snake.unshift({ x: nx, y: ny });
    if (willEat) {
      score += 1; eaten += 1; burst(nx, ny, "#ff4d6d"); beep(760 + (eaten % 5) * 60, .06);
      food = freeCell(false);
      if (!bonus && Math.random() < .22) bonus = Object.assign(freeCell(false) || { x: -1, y: -1 }, { ttl: 45 });
      if (eaten % FOOD_PER_LEVEL === 0 && level < MAX_LEVEL) levelUp();
      if (!food) return win();
    } else {
      snake.pop();
    }
    if (bonus) {
      if (nx === bonus.x && ny === bonus.y) {
        score += 5; burst(nx, ny, "#facc15", 22); beep(1046, .12, "triangle"); toast("✨ +5 Golden!"); bonus = null;
      } else if (--bonus.ttl <= 0) bonus = null;
    }
    hud();
  }
  function levelUp() {
    level++;
    if (window.AK) AK.award(5 + level * 3, `snake level ${level}`);
    addWalls(level);
    toast(level >= 3 ? `⭐ Level ${level}! New walls!` : `⭐ Level ${level}! Faster!`);
    [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, .1, "triangle"), i * 90));
  }
  function die() {
    over = true; running = false;
    beep(160, .35, "sawtooth");
    if (navigator.vibrate) navigator.vibrate(120);
    const best = store.get(bestKey(), 0), isBest = score > best;
    if (window.AK) AK.award(score / 2, "snake");
    if (isBest) store.set(bestKey(), score);
    hud();
    showOverlay(isBest && score > 0 ? "🏆 New Record!" : "💥 Game Over",
      `Score <b>${score}</b> · Level <b>${level}</b>${isBest ? "" : ` · Best <b>${best}</b>`}`, "🔁 Play again");
  }
  function win() {
    over = true; running = false;
    store.set(bestKey(), Math.max(score, store.get(bestKey(), 0)));
    showOverlay("👑 You filled the board!", `Incredible! Score <b>${score}</b>`, "🔁 Play again");
  }
  function showOverlay(title, html, btn) {
    $("ovTitle").textContent = title;
    $("ovText").innerHTML = html;
    $("startBtn").textContent = btn;
    overlay.classList.add("show");
  }
  function togglePause() {
    if (!running || over) return;
    paused = !paused;
    $("pauseBtn").textContent = paused ? "▶" : "⏸";
    if (paused) toast("⏸ Paused"); else { lastStep = performance.now(); }
  }

  // ---------- input ----------
  const DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  function turn(name) {
    if (!running || paused) return;
    const nd = DIRS[name]; if (!nd) return;
    const last = queue.length ? queue[queue.length - 1] : dir;
    if (nd.x === -last.x && nd.y === -last.y) return;   // no instant reverse
    if (nd.x === last.x && nd.y === last.y) return;
    if (queue.length < 3) queue.push(nd);
  }
  const KEYS = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right" };
  document.addEventListener("keydown", (e) => {
    if (KEYS[e.key]) { e.preventDefault(); turn(KEYS[e.key]); }
    else if (e.key === " " || e.key === "p" || e.key === "P") {
      e.preventDefault();
      if (!running) { if (overlay.classList.contains("show")) start(); } else togglePause();
    } else if (e.key === "Enter" && !running) start();
  });
  document.querySelectorAll(".controls button").forEach(b => {
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); turn(b.dataset.dir); });
  });
  // swipe anywhere on the board
  let sx = 0, sy = 0, swiping = false;
  const wrap = document.querySelector(".board-wrap");
  wrap.addEventListener("touchstart", (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; swiping = true; }, { passive: true });
  wrap.addEventListener("touchmove", (e) => {
    if (!swiping) return;
    const t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 24) {
      turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
      sx = t.clientX; sy = t.clientY;
    }
    if (running) e.preventDefault();
  }, { passive: false });
  wrap.addEventListener("touchend", () => { swiping = false; });

  $("pauseBtn").addEventListener("click", togglePause);
  $("startBtn").addEventListener("click", start);
  document.addEventListener("visibilitychange", () => { if (document.hidden && running && !paused) togglePause(); });

  function bindSeg(id, get, set) {
    const seg = $(id);
    const paint = () => seg.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === get()));
    seg.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; set(b.dataset.v); paint(); hud(); beep(600, .04); });
    paint();
  }
  bindSeg("diffSeg", () => diff, v => { diff = v; store.set("snake.diff", v); });
  bindSeg("modeSeg", () => mode, v => { mode = v; store.set("snake.mode", v); });

  // ---------- HUD / FX ----------
  function hud() {
    $("score").textContent = score;
    $("level").textContent = level;
    $("best").textContent = Math.max(store.get(bestKey(), 0), score);
    $("progress").style.width = (level >= MAX_LEVEL ? 100 : (eaten % FOOD_PER_LEVEL) / FOOD_PER_LEVEL * 100) + "%";
  }
  let tt;
  function toast(msg) { toastEl.textContent = msg; toastEl.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove("show"), 1400); }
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
  function burst(x, y, color, n = 12) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = Math.random() * .25 + .08;
      particles.push({ x: x + .5, y: y + .5, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, color });
    }
  }

  // ---------- drawing ----------
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); ctx.fill(); }
  function draw(t = performance.now()) {
    const c = cell;
    ctx.clearRect(0, 0, cv.width, cv.height);
    // checker
    ctx.fillStyle = "rgba(255,255,255,0.035)";
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if ((x + y) % 2 === 0) ctx.fillRect(x * c, y * c, c, c);
    if (mode === "walls") { ctx.strokeStyle = "rgba(244,114,182,.55)"; ctx.lineWidth = Math.max(2, c * .08); ctx.strokeRect(0, 0, cv.width, cv.height); }
    if (!snake) return;
    // walls
    ctx.fillStyle = "#64748b";
    walls.forEach(k => { const [x, y] = k.split(",").map(Number); rr(x * c + 1, y * c + 1, c - 2, c - 2, c * .2); });
    // food (pulsing)
    const pulse = 1 + Math.sin(t / 160) * .08;
    if (food) {
      ctx.shadowColor = "#ff4d6d"; ctx.shadowBlur = c * .6;
      ctx.fillStyle = "#ff4d6d"; ctx.beginPath(); ctx.arc((food.x + .5) * c, (food.y + .5) * c, c * .36 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
    if (bonus) {
      ctx.globalAlpha = bonus.ttl < 12 ? (Math.sin(t / 60) > 0 ? 1 : .3) : 1;
      ctx.font = `${c * .9}px system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("⭐", (bonus.x + .5) * c, (bonus.y + .55) * c);
      ctx.globalAlpha = 1;
    }
    // snake body with gradient
    const L = snake.length;
    snake.forEach((s, i) => {
      const hue = (170 + i * 6 + level * 12) % 360;
      ctx.fillStyle = `hsl(${hue} 90% ${i === 0 ? 65 : 58}%)`;
      const pad = i === 0 ? 1 : 2 + Math.min(i / L * 3, 3);
      rr(s.x * c + pad, s.y * c + pad, c - pad * 2, c - pad * 2, c * .32);
    });
    // eyes
    const h = snake[0], ex = dir.x, ey = dir.y;
    ctx.fillStyle = "#0b0820";
    [[-1], [1]].forEach(([side]) => {
      const px = (h.x + .5 + ex * .18 + (ey ? side * .2 : 0)) * c, py = (h.y + .5 + ey * .18 + (ex ? side * .2 : 0)) * c;
      ctx.beginPath(); ctx.arc(px, py, c * .09, 0, Math.PI * 2); ctx.fill();
    });
    // particles
    particles = particles.filter(p => (p.life -= .04) > 0);
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      ctx.globalAlpha = p.life; ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x * c, p.y * c, c * .12, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  reset();
  resize();
  hud();
})();
