/* Shared engine for the two number-guessing games. window.NumGuess({ voice: bool }) */
window.NumGuess = function (opt) {
  "use strict";
  const LEVELS = [[10, 4], [50, 6], [100, 7], [250, 8], [500, 9], [1000, 10], [2500, 12], [5000, 13], [10000, 14], [100000, 17]];
  const $ = id => document.getElementById(id);
  const key = opt.voice ? "speak" : "type";
  let level = 1, secret, tries, lo, hi, hist, over, total = AK.store.get(`ng.${key}.total`, 0);

  AK.bar({ title: opt.title, stats: [["lvl", "⭐ Lv", 1], ["tries", "🎯", 0], ["score", "💎", total]] });
  function start() {
    const [max, t] = LEVELS[level - 1];
    secret = 1 + Math.floor(Math.random() * max); tries = t; lo = 1; hi = max; hist = []; over = false;
    $("range").textContent = `1 – ${max.toLocaleString()}`;
    $("msg").textContent = opt.voice ? "Tap 🎤 and say a number" : "Type a number and press Guess";
    $("msg").className = "msg"; $("hist").innerHTML = ""; $("inp").value = "";
    paintBar(); hud();
  }
  function paintBar() {
    const max = LEVELS[level - 1][0];
    $("win").style.left = ((lo - 1) / max * 100) + "%"; $("win").style.width = ((hi - lo + 1) / max * 100) + "%";
    $("lo").textContent = lo.toLocaleString(); $("hi").textContent = hi.toLocaleString();
  }
  function guess(n) {
    if (over) return;
    const max = LEVELS[level - 1][0];
    if (!Number.isInteger(n) || n < 1 || n > max) { setMsg(`Pick a whole number from 1 to ${max.toLocaleString()}`, "warn"); AK.beep(200, .06); return; }
    if (hist.some(h => h.n === n)) { setMsg(`You already tried ${n}!`, "warn"); return; }
    tries--;
    const diff = Math.abs(n - secret), heat = diff / max;
    let cls = "", word = "";
    if (n === secret) return win(n);
    if (n < secret) lo = Math.max(lo, n + 1); else hi = Math.min(hi, n - 1);
    word = heat < .02 ? "🔥 Burning hot!" : heat < .06 ? "♨️ Hot" : heat < .15 ? "🌤️ Warm" : heat < .3 ? "❄️ Cold" : "🧊 Freezing";
    cls = heat < .06 ? "hot" : heat < .15 ? "warm" : "cold";
    hist.push({ n, dir: n < secret ? "⬆" : "⬇", cls });
    $("hist").innerHTML = hist.map(h => `<span class="chip ${h.cls}">${h.n} ${h.dir}</span>`).join("");
    setMsg(`${n} is too ${n < secret ? "LOW ⬆" : "HIGH ⬇"} · ${word}`, cls);
    AK.beep(n < secret ? 500 : 350, .08, "triangle");
    paintBar(); hud();
    if (tries <= 0) lose();
  }
  function setMsg(t, c) { $("msg").textContent = t; $("msg").className = "msg " + (c || ""); }
  function win(n) {
    over = true;
    const pts = (tries + 1) * 10 * level; total += pts; AK.store.set(`ng.${key}.total`, total);
    setMsg(`🎉 ${n} is correct!`, "hot");
    const stars = tries >= Math.ceil(LEVELS[level - 1][1] / 2) ? 3 : tries >= 2 ? 2 : 1;
    AK.chord(); AK.confetti(80); AK.award(5 + level * 4 + stars * 2, `level ${level}`);
    AK.store.set(`ng.${key}.lvl`, Math.max(AK.store.get(`ng.${key}.lvl`, 1), Math.min(level + 1, LEVELS.length)));
    hud();
    const last = level === LEVELS.length;
    AK.show({ icon: "🔮", title: `Got it in ${LEVELS[level - 1][1] - tries} ${LEVELS[level - 1][1] - tries === 1 ? "try" : "tries"}!`, stars, html: `The number was <b>${secret.toLocaleString()}</b> · +${pts} pts${last ? "<br>You beat every level! 👑" : `<br>Next: 1 – ${LEVELS[level][0].toLocaleString()}`}`,
      buttons: [last ? { label: "↻ Play again", onClick: () => { level = 1; start(); } } : { label: `▶ Level ${level + 1}`, onClick: () => { level++; start(); } }, { label: "↻ Replay level", ghost: true, onClick: start }] });
  }
  function lose() {
    over = true; AK.chord(false);
    AK.show({ icon: "😅", title: "Out of tries!", html: `The number was <b>${secret.toLocaleString()}</b>. Tip: always guess the middle of the green range!`, buttons: [{ label: "↻ Try again", onClick: start }] });
  }
  function hud() { AK.set("lvl", level); AK.set("tries", tries, true); AK.set("score", total); }
  $("form").addEventListener("submit", e => { e.preventDefault(); const v = $("inp").value.replace(/[,\s]/g, ""); if (v) guess(Number(v)); $("inp").value = ""; $("inp").focus(); });

  // voice
  if (opt.voice) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, mic = $("mic");
    const WORDS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, for: 4, to: 2, too: 2, won: 1, ate: 8 };
    const parse = (s) => {
      s = s.toLowerCase().replace(/,/g, "");
      const d = s.match(/\d+/); if (d) return Number(d[0]);
      let total = 0, cur = 0, seen = false;
      for (const w of s.split(/[\s-]+/)) {
        if (w in WORDS) { cur += WORDS[w]; seen = true; }
        else if (w === "hundred") { cur = (cur || 1) * 100; seen = true; }
        else if (w === "thousand") { total += (cur || 1) * 1000; cur = 0; seen = true; }
      }
      return seen ? total + cur : NaN;
    };
    if (!SR) { mic.disabled = true; $("voiceNote").textContent = "🎤 Voice isn't supported in this browser — type your guesses instead (Chrome or Edge support voice)."; }
    else {
      const rec = new SR(); rec.lang = "en-US"; rec.interimResults = false; rec.maxAlternatives = 3;
      let on = false;
      rec.onresult = e => {
        const alts = [...e.results[0]].map(a => a.transcript);
        const n = alts.map(parse).find(x => !isNaN(x));
        $("heard").textContent = `You said: “${alts[0]}”`;
        if (n === undefined) setMsg("I didn't catch a number — try again", "warn"); else guess(n);
      };
      rec.onend = () => { on = false; mic.classList.remove("on"); };
      rec.onerror = e => { on = false; mic.classList.remove("on"); if (e.error === "not-allowed") setMsg("Microphone blocked — allow it or type instead", "warn"); };
      mic.onclick = () => { if (over) return; if (on) { rec.stop(); return; } try { rec.start(); on = true; mic.classList.add("on"); AK.beep(880, .05); } catch (e) { } };
    }
  }
  const un = AK.store.get(`ng.${key}.lvl`, 1);
  start();
  AK.show({ icon: opt.voice ? "🎤" : "🔮", title: opt.title, html: `Find the secret number. Each wrong guess tells you higher or lower — and how hot or cold you are. 10 levels, up to 1–100,000!`,
    buttons: [{ label: "▶ Level 1", onClick: () => { level = 1; start(); } }, ...(un > 1 ? [{ label: `⏩ Continue at level ${un}`, ghost: true, onClick: () => { level = un; start(); } }] : [])] });
};
