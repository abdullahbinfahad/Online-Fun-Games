/* DJ Fahad Zone — shared game kit. Exposes window.AK */
(function () {
  "use strict";
  const AK = {};
  const HUB = "djfz.v1";

  // ---------- storage (never throws) ----------
  AK.store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  };
  /** Save a best score. Returns {best, isNew}. lower=true for times. */
  AK.best = function (key, value, lower) {
    const k = "ak.best." + key, old = AK.store.get(k, null);
    const isNew = old === null || (lower ? value < old : value > old);
    if (isNew) AK.store.set(k, value);
    return { best: isNew ? value : old, isNew: isNew && value !== 0 };
  };
  AK.getBest = (key, d = 0) => AK.store.get("ak.best." + key, d);

  // ---------- sound ----------
  let ac = null;
  AK.soundOn = function () { const h = AK.store.get(HUB, {}); return h.sound !== false; };
  AK.setSound = function (on) { const h = AK.store.get(HUB, {}); h.sound = on; AK.store.set(HUB, h); };
  AK.beep = function (f = 600, d = .08, type = "sine", vol = .05) {
    if (!AK.soundOn()) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(vol, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + d);
      o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d + .02);
    } catch (e) { }
  };
  AK.chord = (up = true) => (up ? [523, 659, 784, 1046] : [392, 330, 262, 196]).forEach((f, i) => setTimeout(() => AK.beep(f, .14, "triangle"), i * 85));
  AK.buzz = () => { AK.beep(150, .28, "sawtooth", .05); AK.vibrate(90); };
  AK.vibrate = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { } };

  // ---------- XP sync with the homepage profile ----------
  AK.game = document.documentElement.dataset.game || location.pathname.split("/").filter(Boolean).slice(-1)[0] || "game";
  AK.award = function (xp, why) {
    xp = Math.round(xp); if (xp <= 0) return;
    const h = AK.store.get(HUB, {});
    h.xp = (h.xp || 0) + xp;
    AK.store.set(HUB, h);
    setTimeout(() => AK.toast(`✨ +${xp} XP${why ? " · " + why : ""}`), 350);
  };

  // ---------- toast / float / confetti ----------
  let toastEl, tt;
  AK.toast = function (msg, ms = 1500) {
    if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "ak-toast"; document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add("show");
    clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove("show"), ms);
  };
  AK.float = function (x, y, text, color = "#fff") {
    const f = document.createElement("div");
    f.className = "ak-float"; f.textContent = text; f.style.color = color;
    f.style.left = (x - 24) + "px"; f.style.top = (y - 34) + "px";
    document.body.appendChild(f); setTimeout(() => f.remove(), 850);
  };
  let cv, cx, parts = [], raf = 0;
  AK.confetti = function (n = 150) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!cv) { cv = document.createElement("canvas"); cv.id = "ak-confetti"; document.body.appendChild(cv); cx = cv.getContext("2d"); }
    cv.width = innerWidth; cv.height = innerHeight;
    const cols = ["#facc15", "#f472b6", "#22d3ee", "#a78bfa", "#4ade80", "#fb923c"];
    for (let i = 0; i < n; i++) parts.push({ x: innerWidth / 2, y: innerHeight * .35, vx: (Math.random() - .5) * 16, vy: -Math.random() * 14 - 4, s: Math.random() * 7 + 4, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: cols[i % 6], l: 140 });
    if (!raf) tick();
  };
  function tick() {
    cx.clearRect(0, 0, cv.width, cv.height);
    parts = parts.filter(p => p.l-- > 0 && p.y < cv.height + 30);
    for (const p of parts) { p.vy += .35; p.x += p.vx; p.y += p.vy; p.r += p.vr; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); cx.restore(); }
    raf = parts.length ? requestAnimationFrame(tick) : (cx.clearRect(0, 0, cv.width, cv.height), 0);
  }
  AK.shake = function (el) { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); };

  // ---------- real fullscreen (PC + Android; iPhone Safari has no page fullscreen) ----------
  const de = document.documentElement;
  const fsOK = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  AK.toggleFullscreen = function () {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else { const p = (de.requestFullscreen || de.webkitRequestFullscreen).call(de); if (p && p.catch) p.catch(() => { }); }
    } catch (e) { }
  };
  const fsIcon = () => { const b = document.getElementById("ak-fs"); if (b) b.textContent = (document.fullscreenElement || document.webkitFullscreenElement) ? "🗗" : "⛶"; };
  document.addEventListener("fullscreenchange", () => { fsIcon(); AK.refit(); window.dispatchEvent(new Event("resize")); });
  document.addEventListener("webkitfullscreenchange", () => { fsIcon(); AK.refit(); window.dispatchEvent(new Event("resize")); });

  // ---------- fit boards to the free space ----------
  /** Every .fitbox > .fit element is sized to the largest box of its data-aspect (w/h) that fits. */
  AK.refit = function () {
    document.querySelectorAll(".fitbox").forEach(box => {
      const el = box.firstElementChild; if (!el) return;
      const a = parseFloat(el.dataset.aspect || "1") || 1;
      const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
      const w = Math.floor(Math.min(W, H * a)), h = Math.floor(w / a);
      el.style.width = w + "px"; el.style.height = h + "px";
    });
  };
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => AK.refit()); const watch = () => document.querySelectorAll(".fitbox").forEach(b => ro.observe(b)); if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watch); else watch(); }
  window.addEventListener("resize", () => AK.refit());
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => AK.refit()); else setTimeout(() => AK.refit(), 0);

  // ---------- top bar ----------
  /**
   * AK.bar({title, stats:[[id, icon, initial]], pause: fn|null, el})
   * Renders: back button · title/stats · sound · pause
   */
  AK.bar = function (o) {
    const el = o.el || document.getElementById("bar");
    el.className = "bar";
    el.innerHTML = `<a class="rbtn" href="../" aria-label="Back to all games" title="All games">←</a>
      <div class="grow">${o.stats && o.stats.length ? `<div class="stats">${o.stats.map(([id, icon, v]) => `<span class="pill" id="st-${id}">${icon} <b>${v}</b></span>`).join("")}</div>` : `<div class="title">${o.title || ""}</div>`}</div>
      ${fsOK ? `<button class="rbtn" id="ak-fs" aria-label="Full screen" title="Full screen">⛶</button>` : ""}
      <button class="rbtn" id="ak-sound" aria-label="Sound on or off">${AK.soundOn() ? "🔊" : "🔇"}</button>
      ${o.pause ? `<button class="rbtn" id="ak-pause" aria-label="Pause">⏸</button>` : ""}`;
    el.querySelector("#ak-sound").onclick = (e) => { AK.setSound(!AK.soundOn()); e.currentTarget.textContent = AK.soundOn() ? "🔊" : "🔇"; AK.beep(880); };
    if (o.pause) el.querySelector("#ak-pause").onclick = o.pause;
    if (fsOK) el.querySelector("#ak-fs").onclick = AK.toggleFullscreen;
    if (o.title) document.title = o.title;
  };
  AK.set = function (id, v, bump) {
    const p = document.getElementById("st-" + id); if (!p) return;
    const b = p.querySelector("b"); if (b.textContent === String(v)) return;
    b.textContent = v;
    if (bump) { p.classList.remove("hot"); void p.offsetWidth; p.classList.add("hot"); }
  };
  AK.setPauseIcon = (paused) => { const b = document.getElementById("ak-pause"); if (b) b.textContent = paused ? "▶" : "⏸"; };

  // ---------- overlay ----------
  let ov;
  /**
   * AK.show({icon, title, html, opts (html string), buttons:[{label, ghost, onClick, keep}], stars})
   */
  AK.show = function (o) {
    if (!ov) { ov = document.createElement("div"); ov.className = "overlay"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); document.body.appendChild(ov); }
    ov.innerHTML = `<div class="panel">
      ${o.icon ? `<div class="big">${o.icon}</div>` : ""}
      ${o.title ? `<h2>${o.title}</h2>` : ""}
      ${o.stars != null ? `<div class="stars">${"⭐".repeat(o.stars)}${"☆".repeat(3 - o.stars)}</div>` : ""}
      ${o.html ? `<p>${o.html}</p>` : ""}
      ${o.opts ? `<div class="opts">${o.opts}</div>` : ""}
      <div class="acts">${(o.buttons || []).map((b, i) => `<button class="btn block ${b.ghost ? "ghost" : ""}" data-i="${i}">${b.label}</button>`).join("")}</div>
    </div>`;
    ov.querySelectorAll("[data-i]").forEach(btn => btn.onclick = () => {
      const b = o.buttons[+btn.dataset.i];
      if (!b.keep) AK.hide();
      AK.beep(660, .06);
      b.onClick && b.onClick();
    });
    ov.classList.add("show");
    if (o.onRender) o.onRender(ov);
    const first = ov.querySelector(".acts .btn"); if (first) setTimeout(() => first.focus({ preventScroll: true }), 50);
    return ov;
  };
  AK.hide = () => ov && ov.classList.remove("show");
  AK.isShown = () => !!ov && ov.classList.contains("show");

  // ---------- segmented chooser ----------
  /** AK.seg(container, [[value,label],...], current, onChange) */
  AK.seg = function (el, items, cur, onChange) {
    el.classList.add("seg");
    el.innerHTML = items.map(([v, l]) => `<button type="button" data-v="${v}" class="${v === cur ? "on" : ""}">${l}</button>`).join("");
    el.onclick = (e) => {
      const b = e.target.closest("button"); if (!b) return;
      el.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
      AK.beep(600, .04); onChange(b.dataset.v);
    };
  };
  /** Builds a labelled seg row inside an AK.show() panel. Call from onRender. */
  AK.segHTML = (id, label) => `<label>${label}</label><div id="${id}"></div>`;

  // ---------- canvas helper ----------
  /** Sizes a canvas's backing store to its CSS size × DPR. Returns {w, h, dpr} in CSS px. */
  AK.fit = function (canvas, ctx) {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w: r.width, h: r.height, dpr };
  };
  AK.onHide = function (fn) { document.addEventListener("visibilitychange", () => { if (document.hidden) fn(); }); window.addEventListener("blur", fn); };
  AK.shuffle = function (a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  AK.rand = (a, b) => a + Math.random() * (b - a);
  AK.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  AK.fmtTime = (ms) => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

  window.AK = AK;
})();
