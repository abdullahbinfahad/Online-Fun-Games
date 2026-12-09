(() => {
  "use strict";
  const THEMES = {
    animals: { label: "🐶 Animals", e: "🐶🐱🐭🐹🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐔🐧🦄🐙🦋" },
    food: { label: "🍕 Food", e: "🍎🍌🍇🍓🍉🍒🍍🥝🍔🍕🌭🌮🍩🍪🎂🍦🍿🥨🧁🍫" },
    sport: { label: "⚽ Sports", e: "⚽🏀🏈⚾🎾🏐🏉🎱🏓🏸🥊🥋⛳🏹🎳🛹🏆🥇🎯🏒" },
    space: { label: "🚀 Space", e: "🚀🛸🌍🌙⭐🌟☀️🪐☄️🌌👽🛰️🌕🌑🔭👨‍🚀🌠💫🌞🌚" }
  };
  // level -> [pairs, columns]
  const LEVELS = [[3, 3], [4, 4], [6, 4], [8, 4], [10, 5], [12, 6], [15, 6], [18, 6]];
  const board = document.getElementById("board");
  let theme = AK.store.get("mem.theme", "animals");
  let level = 1, cards, open, lock, matched, moves, combo, score, t0, timer, peeks;

  AK.bar({ title: "Memory Matrix", stats: [["lvl", "⭐ Lv", 1], ["moves", "👆", 0], ["time", "⏱", "0:00"], ["score", "💎", 0]] });
  AK.seg(document.getElementById("themeSeg"), Object.entries(THEMES).map(([k, t]) => [k, t.label]), theme, v => { theme = v; AK.store.set("mem.theme", v); startLevel(); });

  function startLevel() {
    const [pairs, cols] = LEVELS[level - 1];
    const icons = AK.shuffle([...THEMES[theme].e.match(/\p{Extended_Pictographic}(‍\p{Extended_Pictographic}|️)*/gu)]).slice(0, pairs);
    const deck = AK.shuffle([...icons, ...icons]);
    board.style.setProperty("--c", cols);
    const rows = pairs * 2 / cols;
    board.style.setProperty("--fs", (48 / cols).toFixed(2) + "cqw");
    board.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
    board.dataset.aspect = ((cols * 3) / (rows * 4)).toFixed(3); AK.refit();
    board.innerHTML = "";
    cards = deck.map((e, i) => {
      const el = document.createElement("button");
      el.className = "card"; el.dataset.i = i; el.setAttribute("aria-label", "Hidden card");
      el.innerHTML = `<span class="b"></span><span class="f">${e}</span>`;
      board.appendChild(el);
      return { e, el, done: false };
    });
    open = []; lock = false; matched = 0; moves = 0; combo = 0; peeks = 1;
    clearInterval(timer); t0 = 0;
    hud();
    // quick preview at the start of each level
    lock = true;
    setTimeout(() => cards.forEach(c => c.el.classList.add("flip")), 150);
    setTimeout(() => { cards.forEach(c => c.el.classList.remove("flip")); lock = false; }, 900 + pairs * 70);
  }
  function flip(i) {
    const c = cards[i];
    if (lock || c.done || open.includes(c)) return;
    if (!t0) { t0 = Date.now(); timer = setInterval(hud, 500); }
    c.el.classList.add("flip"); c.el.setAttribute("aria-label", c.e);
    AK.beep(500, .04, "triangle");
    open.push(c);
    if (open.length < 2) return;
    moves++; lock = true;
    const [a, b] = open;
    if (a.e === b.e) {
      combo++; const pts = 10 * combo; score += pts;
      setTimeout(() => {
        a.done = b.done = true; a.el.classList.add("done"); b.el.classList.add("done");
        const r = b.el.getBoundingClientRect(); AK.float(r.left + r.width / 2, r.top, combo > 1 ? `+${pts} x${combo}🔥` : `+${pts}`, "#4ade80");
        AK.beep(700 + combo * 80, .1, "triangle");
        open = []; lock = false; matched++; hud(true);
        if (matched === cards.length / 2) setTimeout(levelDone, 500);
      }, 300);
    } else {
      combo = 0;
      setTimeout(() => { a.el.classList.add("wrong"); b.el.classList.add("wrong"); AK.beep(220, .08); }, 350);
      setTimeout(() => {
        a.el.classList.remove("flip", "wrong"); b.el.classList.remove("flip", "wrong");
        open = []; lock = false; hud();
      }, 900);
    }
    hud();
  }
  function levelDone() {
    clearInterval(timer);
    const pairs = cards.length / 2, ms = Date.now() - t0;
    const stars = moves <= pairs * 1.4 ? 3 : moves <= pairs * 2 ? 2 : 1;
    const bonus = Math.max(0, Math.round(pairs * 12 - ms / 1000)) * 2;
    score += bonus;
    AK.best("mem.score." + theme, score);
    const unlocked = Math.max(AK.store.get("mem.unlocked", 1), Math.min(level + 1, LEVELS.length));
    AK.store.set("mem.unlocked", unlocked);
    AK.award(8 + level * 4 + stars * 3, `level ${level}`);
    AK.chord(); if (stars === 3) AK.confetti(90);
    hud();
    if (level === LEVELS.length) {
      AK.confetti();
      return AK.show({ icon: "🧠", title: "Memory Master!", stars, html: `You beat all ${LEVELS.length} levels! Final score <b>${score}</b>.`, buttons: [{ label: "↻ Play again from level 1", onClick: () => { level = 1; score = 0; startLevel(); } }] });
    }
    AK.show({ icon: "🎉", title: `Level ${level} complete!`, stars, html: `${moves} moves · ${AK.fmtTime(ms)} · time bonus +${bonus}<br>Next level: <b>${LEVELS[level][0]} pairs</b>`,
      buttons: [{ label: `▶ Level ${level + 1}`, onClick: () => { level++; startLevel(); } }, { label: "↻ Replay this level", ghost: true, onClick: startLevel }] });
  }
  function peek() {
    if (!peeks || lock) return AK.toast(peeks ? "Wait a moment…" : "No peeks left this level");
    peeks--; lock = true; hud();
    const hidden = cards.filter(c => !c.done && !open.includes(c));
    hidden.forEach(c => c.el.classList.add("flip"));
    AK.beep(880, .08);
    setTimeout(() => { hidden.forEach(c => c.el.classList.remove("flip")); lock = false; }, 1300);
  }
  function hud(bump) {
    AK.set("lvl", level); AK.set("moves", moves); AK.set("score", score, bump);
    AK.set("time", AK.fmtTime(t0 ? Date.now() - t0 : 0));
    document.getElementById("peekN").textContent = peeks;
    document.getElementById("prog").style.width = (cards ? matched / (cards.length / 2) * 100 : 0) + "%";
  }
  board.addEventListener("click", e => { const el = e.target.closest(".card"); if (el) flip(+el.dataset.i); });
  document.getElementById("peekBtn").onclick = peek;
  score = 0;

  const unlocked = AK.store.get("mem.unlocked", 1);
  AK.show({ icon: "🃏", title: "Memory Matrix Pro", html: `8 levels from 3 to 18 pairs. Fewer moves = more stars. Matching pairs in a row builds a combo!`,
    buttons: [{ label: "▶ Start level 1", onClick: () => { level = 1; startLevel(); } },
      ...(unlocked > 1 ? [{ label: `⏩ Continue at level ${unlocked}`, ghost: true, onClick: () => { level = unlocked; startLevel(); } }] : [])] });
  level = 1; cards = null; hud();
})();
