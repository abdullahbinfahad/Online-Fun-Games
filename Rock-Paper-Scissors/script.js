(() => {
  "use strict";
  const MODES = {
    classic: { moves: [["rock", "✊"], ["paper", "✋"], ["scissors", "✌️"]], beats: { rock: ["scissors"], paper: ["rock"], scissors: ["paper"] } },
    spock: { moves: [["rock", "✊"], ["paper", "✋"], ["scissors", "✌️"], ["lizard", "🦎"], ["spock", "🖖"]], beats: { rock: ["scissors", "lizard"], paper: ["rock", "spock"], scissors: ["paper", "lizard"], lizard: ["spock", "paper"], spock: ["scissors", "rock"] } }
  };
  const VERBS = { "rock>scissors": "crushes", "rock>lizard": "crushes", "paper>rock": "covers", "paper>spock": "disproves", "scissors>paper": "cuts", "scissors>lizard": "decapitates", "lizard>spock": "poisons", "lizard>paper": "eats", "spock>scissors": "smashes", "spock>rock": "vaporizes" };
  // opponents get smarter: random → repeats → copies you → beats your last → learns your patterns
  const CPUS = [["🎲 Lucky Larry", "random"], ["🪨 Stubborn Steve", "sticky"], ["🦜 Copycat Kate", "copy"], ["🧠 Counter Carl", "counter"], ["🔮 Mind Reader", "markov"]];
  const TO_WIN = 3;
  let mode = AK.store.get("rps.mode", "classic"), stage = Math.min(AK.store.get("rps.stage", 1), CPUS.length), you, cpu, hist = [], lastCpu, busy = false;
  const $ = id => document.getElementById(id);
  const M = () => MODES[mode];

  AK.bar({ title: "RPS Royale", stats: [["cpu", "", ""], ["stage", "🏟️", "1/5"], ["wins", "🏆", AK.store.get("rps.wins", 0)]] });
  AK.seg($("modeSeg"), [["classic", "✊✋✌️ Classic"], ["spock", "🦎🖖 + Lizard Spock"]], mode, v => { mode = v; AK.store.set("rps.mode", v); buildMoves(); newMatch(); });
  function buildMoves() {
    const ms = M().moves;
    $("moves").style.setProperty("--n", ms.length);
    $("moves").innerHTML = ms.map(([k, e]) => `<button data-m="${k}" aria-label="${k}">${e}<small>${k.toUpperCase()}</small></button>`).join("");
    $("rules").textContent = mode === "classic" ? "Rock crushes scissors · scissors cut paper · paper covers rock. First to 3 wins the match!"
      : "Scissors cut paper · paper covers rock · rock crushes lizard · lizard poisons Spock · Spock smashes scissors · scissors decapitate lizard · lizard eats paper · paper disproves Spock · Spock vaporizes rock · rock crushes scissors.";
  }
  function newMatch() { you = 0; cpu = 0; hist = []; lastCpu = null; paint(); $("result").textContent = `Match vs ${CPUS[stage - 1][0]} — first to ${TO_WIN}!`; $("result").className = "result"; }
  function paint() {
    const p = (n) => Array.from({ length: TO_WIN }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("");
    $("youP").innerHTML = p(you); $("cpuP").innerHTML = p(cpu); $("cpuName").textContent = CPUS[stage - 1][0].toUpperCase();
    AK.set("cpu", CPUS[stage - 1][0]); AK.set("stage", `${stage}/${CPUS.length}`);
  }
  const keys = () => M().moves.map(m => m[0]);
  const counterTo = (m) => keys().filter(k => M().beats[k].includes(m));
  function cpuPick() {
    const style = CPUS[stage - 1][1], ks = keys(), last = hist[hist.length - 1];
    const rnd = () => AK.pick(ks);
    if (style === "random" || !last) return rnd();
    if (style === "sticky") return Math.random() < .6 && lastCpu ? lastCpu : rnd();
    if (style === "copy") return Math.random() < .7 ? last : rnd();
    if (style === "counter") return Math.random() < .75 ? AK.pick(counterTo(last)) : rnd();
    // markov: what do you usually play after your last move?
    const next = {}; for (let i = 1; i < hist.length; i++) if (hist[i - 1] === last) next[hist[i]] = (next[hist[i]] || 0) + 1;
    const freq = {}; hist.forEach(h => freq[h] = (freq[h] || 0) + 1);
    const pool = Object.keys(next).length ? next : freq;
    const guess = Object.entries(pool).sort((a, b) => b[1] - a[1])[0][0];
    return Math.random() < .85 ? AK.pick(counterTo(guess)) : rnd();
  }
  function play(m) {
    if (busy) return; busy = true;
    const c = cpuPick(); hist.push(m); lastCpu = c;
    const emo = k => M().moves.find(x => x[0] === k)[1];
    $("you").textContent = "✊"; $("cpu").textContent = "✊"; $("you").className = "hand shake"; $("cpu").className = "hand cpu shake";
    $("moves").querySelectorAll("button").forEach(b => b.disabled = true);
    $("result").textContent = "Rock… paper… scissors…"; $("result").className = "result";
    [0, 300, 600].forEach(t => setTimeout(() => AK.beep(300, .05), t));
    setTimeout(() => {
      $("you").textContent = emo(m); $("cpu").textContent = emo(c); $("you").className = "hand"; $("cpu").className = "hand cpu";
      let r;
      if (m === c) { r = "d"; $("result").textContent = `Draw — both ${m}!`; AK.beep(440, .1); }
      else if (M().beats[m].includes(c)) { r = "w"; you++; $("result").textContent = `${cap(m)} ${VERBS[m + ">" + c]} ${c}! You score`; $("you").classList.add("win"); AK.beep(880, .12, "triangle"); }
      else { r = "l"; cpu++; $("result").textContent = `${cap(c)} ${VERBS[c + ">" + m]} ${m}. CPU scores`; $("cpu").classList.add("win"); AK.beep(220, .15); }
      $("result").className = "result " + r; paint();
      $("moves").querySelectorAll("button").forEach(b => b.disabled = false); busy = false;
      if (you >= TO_WIN || cpu >= TO_WIN) setTimeout(matchEnd, 700);
    }, 950);
  }
  const cap = s => s[0].toUpperCase() + s.slice(1);
  function matchEnd() {
    if (you > cpu) {
      const w = AK.store.get("rps.wins", 0) + 1; AK.store.set("rps.wins", w); AK.set("wins", w, true);
      AK.chord(); AK.confetti(80); AK.award(8 + stage * 6, `beat ${CPUS[stage - 1][0]}`);
      const unlocked = Math.min(Math.max(AK.store.get("rps.stage", 1), stage + 1), CPUS.length); AK.store.set("rps.stage", unlocked);
      if (stage === CPUS.length) return AK.show({ icon: "👑", title: "You beat the Mind Reader!", html: `${you} : ${cpu} — you're the RPS Royale champion!`, buttons: [{ label: "↻ Rematch", onClick: newMatch }, { label: "⏮ Back to stage 1", ghost: true, onClick: () => { stage = 1; newMatch(); } }] });
      AK.show({ icon: "🏆", title: "Match won!", html: `${you} : ${cpu} vs ${CPUS[stage - 1][0]}<br>Next opponent: <b>${CPUS[stage][0]}</b>`, buttons: [{ label: "▶ Next opponent", onClick: () => { stage++; newMatch(); } }, { label: "↻ Rematch", ghost: true, onClick: newMatch }] });
    } else {
      AK.chord(false);
      AK.show({ icon: "🤖", title: `${CPUS[stage - 1][0]} wins`, html: `${you} : ${cpu}. ${stage >= 3 ? "This one watches what you do — try to be unpredictable!" : "Try again!"}`, buttons: [{ label: "↻ Rematch", onClick: newMatch }] });
    }
  }
  $("moves").addEventListener("click", e => { const b = e.target.closest("button"); if (b) play(b.dataset.m); });
  document.addEventListener("keydown", e => { if (AK.isShown()) return; const i = +e.key - 1; const k = keys()[i]; if (k) play(k); });
  buildMoves(); newMatch();
})();
