(() => {
  "use strict";
  const WORDS = {
    animals: { label: "🐾 Animals", w: ["ELEPHANT", "GIRAFFE", "KANGAROO", "PENGUIN", "DOLPHIN", "CHEETAH", "OCTOPUS", "BUTTERFLY", "CROCODILE", "HEDGEHOG", "FLAMINGO", "SQUIRREL", "TORTOISE", "PANTHER", "JELLYFISH", "HAMSTER", "RHINOCEROS", "CHAMELEON", "PEACOCK", "WALRUS"] },
    countries: { label: "🌍 Countries", w: ["PAKISTAN", "BRAZIL", "CANADA", "JAPAN", "EGYPT", "GERMANY", "AUSTRALIA", "ARGENTINA", "INDONESIA", "MOROCCO", "NORWAY", "PORTUGAL", "THAILAND", "MEXICO", "TURKEY", "SWITZERLAND", "NEW ZEALAND", "SAUDI ARABIA", "SOUTH KOREA", "BANGLADESH"] },
    food: { label: "🍔 Food", w: ["PIZZA", "SPAGHETTI", "PANCAKE", "BURRITO", "CHOCOLATE", "AVOCADO", "SANDWICH", "STRAWBERRY", "CUPCAKE", "BISCUIT", "LASAGNA", "PINEAPPLE", "DUMPLING", "BROCCOLI", "CROISSANT", "BIRYANI", "ICE CREAM", "FRENCH FRIES", "WATERMELON", "POPCORN"] },
    science: { label: "🔬 Science", w: ["GRAVITY", "MOLECULE", "OXYGEN", "PLANET", "TELESCOPE", "ELECTRON", "VOLCANO", "MAGNET", "PHOTOSYNTHESIS", "ASTRONAUT", "DINOSAUR", "SKELETON", "HYDROGEN", "ECLIPSE", "BACTERIA", "MICROSCOPE", "THERMOMETER", "EARTHQUAKE", "GALAXY", "NEUTRON"] },
    tech: { label: "💻 Tech", w: ["KEYBOARD", "JAVASCRIPT", "INTERNET", "ALGORITHM", "BROWSER", "DATABASE", "PASSWORD", "SMARTPHONE", "PROCESSOR", "BLUETOOTH", "SOFTWARE", "WEBSITE", "ROBOT", "PIXEL", "DOWNLOAD", "COMPILER", "FIREWALL", "SPREADSHEET", "HEADPHONES", "WIRELESS"] }
  };
  const MAX = 6;
  let cat = AK.store.get("hang.cat", "animals"), word, guessed, wrong, score = 0, streak = 0, done = false, hinted;
  const kb = document.getElementById("kb"), wordEl = document.getElementById("word"), parts = [...document.querySelectorAll("#man .p")], svg = document.getElementById("svg");

  AK.bar({ title: "Hangman", stats: [["streak", "🔥", 0], ["score", "💎", 0], ["best", "🏆", AK.getBest("hang.streak")]] });
  AK.seg(document.getElementById("catSeg"), Object.entries(WORDS).map(([k, v]) => [k, v.label]), cat, v => { cat = v; AK.store.set("hang.cat", v); newWord(); });
  kb.innerHTML = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map(l => `<button data-l="${l}">${l}</button>`).join("");

  function newWord() {
    const used = AK.store.get("hang.used." + cat, []);
    let pool = WORDS[cat].w.filter(w => !used.includes(w));
    if (!pool.length) { pool = WORDS[cat].w; AK.store.set("hang.used." + cat, []); }
    word = AK.pick(pool); AK.store.set("hang.used." + cat, [...AK.store.get("hang.used." + cat, []), word]);
    guessed = new Set(); wrong = 0; done = false; hinted = 0;
    kb.querySelectorAll("button").forEach(b => { b.className = ""; b.disabled = false; });
    svg.classList.remove("dead", "saved");
    document.getElementById("cat").textContent = `${WORDS[cat].label} · ${word.replace(/ /g, "").length} letters${word.includes(" ") ? " · 2 words" : ""}`;
    paint();
  }
  function paint() {
    wordEl.innerHTML = [...word].map(ch => ch === " " ? `<span class="gap"></span>` : `<span class="${guessed.has(ch) ? "show" : done ? "miss" : ""}">${guessed.has(ch) || done ? ch : ""}</span>`).join("");
    parts.forEach((p, i) => p.classList.toggle("on", i < wrong));
    document.getElementById("lives").textContent = "❤️".repeat(MAX - wrong) + "🖤".repeat(wrong);
    AK.set("streak", streak); AK.set("score", score, true);
  }
  function guess(l) {
    if (done || guessed.has(l) || !/^[A-Z]$/.test(l)) return;
    const b = kb.querySelector(`[data-l="${l}"]`);
    if (word.includes(l)) {
      guessed.add(l); b.classList.add("ok"); score += 5 * [...word].filter(c => c === l).length;
      AK.beep(700, .06, "triangle");
    } else {
      guessed.add(l); b.classList.add("no"); wrong++; score = Math.max(0, score - 2);
      AK.beep(200, .1); AK.vibrate(40); AK.shake(wordEl);
    }
    b.disabled = true;
    check(); paint();
  }
  function check() {
    const letters = [...new Set(word.replace(/ /g, ""))];
    if (letters.every(c => guessed.has(c))) {
      done = true; streak++; const bonus = (MAX - wrong) * 10 + streak * 5; score += bonus;
      svg.classList.add("saved"); AK.chord(); if (streak % 5 === 0) AK.confetti();
      AK.best("hang.streak", streak); AK.set("best", AK.getBest("hang.streak"));
      AK.award(6 + (MAX - wrong) * 2 + Math.min(streak, 10), "word solved");
      setTimeout(() => AK.show({ icon: "🎉", title: "You saved him!", html: `<b>${word}</b><br>+${bonus} pts · streak <b>${streak}</b> 🔥`, buttons: [{ label: "▶ Next word", onClick: newWord }] }), 600);
    } else if (wrong >= MAX) {
      done = true; svg.classList.add("dead"); AK.chord(false);
      const lost = streak; streak = 0;
      setTimeout(() => AK.show({ icon: "💀", title: "Out of lives!", html: `The word was <b>${word}</b>.${lost ? ` Your ${lost}-word streak ended.` : ""}`, buttons: [{ label: "↻ New word", onClick: newWord }] }), 700);
    }
  }
  function hint() {
    if (done) return;
    if (hinted >= 2) return AK.toast("Max 2 hints per word");
    const left = [...new Set(word.replace(/ /g, ""))].filter(c => !guessed.has(c));
    if (left.length <= 1) return AK.toast("You can do this one! 💪");
    hinted++; score = Math.max(0, score - 20);
    const l = AK.pick(left); AK.toast(`💡 Contains "${l}"`); guess(l);
  }
  kb.addEventListener("click", e => { const b = e.target.closest("button"); if (b) guess(b.dataset.l); });
  document.addEventListener("keydown", e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (AK.isShown()) return; guess(e.key.toUpperCase()); });
  document.getElementById("hintBtn").onclick = hint;
  newWord();
})();
