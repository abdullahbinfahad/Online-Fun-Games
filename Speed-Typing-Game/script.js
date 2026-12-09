(() => {
  "use strict";
  const LISTS = {
    easy: "the and you that was for are with his they one have this from had not but what all were when can said there use each which she how their will other about out many then them these some her would make like him into time has look two more write see number way could people than first water been call who oil its now find long down day did get come made may part over new sound take only little work know place year live back give most very after thing our just name good sentence man think say great where help through much before line right too mean old any same tell boy follow came want show also around form three small set put end does another well large must big even such because turn here why ask went men read need land different home us move try kind hand picture again change off play spell air away animal house point page letter mother answer found study still learn should world".split(" "),
    medium: "about above across action active actually address admit adult affect after again against agency agent agree ahead allow almost alone along already although always amazing among amount animal another answer anyone anything appear apply approach area argue around arrive article artist assume attack attention audience author available avoid balance baseball beautiful because become before begin behavior behind believe benefit better between beyond billion budget build business camera campaign cancer capital career carry catch cause center central century certain challenge chance change character charge choice church citizen class clear close coach collection college color common community company compare computer concern condition consider contain continue control country couple course create crime culture current customer daughter decade decide defense degree democrat describe design despite detail determine develop difference difficult dinner direction discover discuss disease doctor dream during early economy education effect effort eight either election energy enjoy enough entire environment especially evening event everybody evidence exactly example explain family famous father feeling figure finally financial finger finish flower foreign forget forward freedom friend future garden general generation glass government great ground group growth guess happen happy health hearing heart heavy history holiday hospital hotel however hundred husband idea image imagine important improve include increase indicate industry information inside instead interest interview investment island itself journey kitchen knowledge language large later laugh lawyer leader learn letter level light listen little local machine magazine maintain major manage market material matter maybe measure media medical meeting member memory mention message method middle million minute mission modern moment money morning mother movement music myself nation natural nature nearly necessary network never newspaper nothing notice number object obviously official often operation opportunity option order organization outside owner painting paper parent particular partner party patient pattern peace people perform perhaps period person phone physical picture piece place planet player point police policy popular position positive possible power practice prepare present president pressure pretty prevent price probably problem process produce product professor program project property protect prove provide public purpose quality question quickly quite radio raise range rather reach ready reality realize really reason receive recent recognize record reduce reflect region relate remain remember remove report represent require research resource respond result return reveal river road rock role room rule safe scene school science score season second section security seem sense series serious serve service seven several shake share short shoulder simple simply single sister situation skill small smile social society soldier somebody someone something sometimes source south space speak special specific speech spend sport spring staff stage standard start state station stay step still stock story strategy street strong student study stuff style subject success suddenly suffer suggest summer support surface system table teacher technology television tell temperature tend term test thank theory thing think thousand threat through throughout ticket together tonight total tough toward town trade traditional training travel treat tree trial trip trouble true truth try turn type under understand unit until upon usually value various very victim view violence visit voice vote wait walk wall want watch water weapon wear weather week weight welcome west western whatever wheel whether which while white whole window winter wish within without woman wonder word work worker world worry write writer wrong yard yeah year yellow young yourself".split(" "),
    hard: "accommodate acknowledgment acquaintance algorithm ambiguous archaeology asynchronous bureaucracy camouflage catastrophe chrysanthemum conscientious connoisseur deterministic dilemma encyclopedia entrepreneur exaggerate extraordinary fluorescent government guarantee hierarchy hypothesis idiosyncrasy immediately incompatible infrastructure jeopardize kaleidoscope labyrinth maintenance mediterranean millennium miscellaneous mischievous necessary neighbourhood occurrence onomatopoeia parliament perseverance phenomenon pneumonia possession privilege pronunciation questionnaire quintessential recommend rendezvous rhythm sacrilegious silhouette sovereignty surveillance synchronize temperamental thermodynamics threshold unnecessary vacuum vengeance whimsical xylophone yacht zealous".split(" ")
  };
  const textEl = document.getElementById("text"), inp = document.getElementById("inp");
  let mode = AK.store.get("st.mode", "medium"), dur = AK.store.get("st.dur", 30), level = AK.store.get("st.level", 1);
  let words, idx, results, started, t0, timer, correctChars, totalChars, finished;
  const targetWpm = () => 15 + level * 5;

  AK.bar({ title: "Speed Typing", stats: [["wpm", "⚡", 0], ["acc", "🎯", "100%"], ["lvl", "🪜 Lv", level], ["best", "🏆", AK.getBest(`st.${mode}.${dur}`)]] });
  AK.seg(document.getElementById("modeSeg"), [["easy", "😊 Easy"], ["medium", "🙂 Medium"], ["hard", "🤯 Hard"]], mode, v => { mode = v; AK.store.set("st.mode", v); reset(); });
  AK.seg(document.getElementById("timeSeg"), [["15", "15s"], ["30", "30s"], ["60", "60s"]], String(dur), v => { dur = +v; AK.store.set("st.dur", dur); reset(); });

  function reset() {
    clearInterval(timer);
    words = Array.from({ length: 200 }, () => AK.pick(LISTS[mode]));
    idx = 0; results = []; started = false; finished = false; correctChars = 0; totalChars = 0;
    textEl.innerHTML = words.map((w, i) => `<span class="wd${i === 0 ? " cur" : ""}">${w}</span> `).join("");
    textEl.scrollTop = 0;
    inp.value = ""; inp.disabled = false;
    document.getElementById("goal").innerHTML = `🪜 Challenge level ${level}: reach <b>${targetWpm()} WPM</b> with 90%+ accuracy`;
    document.getElementById("timeBar").style.width = "100%";
    hud();
  }
  function hud() {
    const mins = started ? Math.max((performance.now() - t0) / 60000, 1 / 60) : 0;
    const wpm = mins ? Math.round(correctChars / 5 / mins) : 0;
    const acc = totalChars ? Math.round(correctChars / totalChars * 100) : 100;
    AK.set("wpm", wpm); AK.set("acc", acc + "%"); AK.set("lvl", level); AK.set("best", AK.getBest(`st.${mode}.${dur}`));
    if (started) document.getElementById("timeBar").style.width = Math.max(0, 100 - (performance.now() - t0) / (dur * 10)) + "%";
    return { wpm, acc };
  }
  function startTimer() {
    started = true; t0 = performance.now();
    timer = setInterval(() => { hud(); if (performance.now() - t0 >= dur * 1000) finish(); }, 200);
  }
  inp.addEventListener("input", () => {
    if (finished) return;
    if (!started && inp.value.trim()) startTimer();
    const v = inp.value;
    if (v.endsWith(" ")) return commit(v.trim());
    const cur = textEl.children[idx];
    cur.classList.toggle("bad", !words[idx].startsWith(v));
  });
  inp.addEventListener("keydown", e => { if (e.key === "Escape") reset(); if (e.key === "Enter") { e.preventDefault(); commit(inp.value.trim()); } });
  function commit(v) {
    if (!v) { inp.value = ""; return; }
    const ok = v === words[idx], el = textEl.children[idx];
    el.classList.remove("cur", "bad"); el.classList.add(ok ? "ok" : "no");
    totalChars += Math.max(v.length, words[idx].length) + 1;
    if (ok) correctChars += words[idx].length + 1;
    AK.beep(ok ? 640 : 200, .03, ok ? "triangle" : "square", .03);
    idx++; inp.value = "";
    const next = textEl.children[idx]; next.classList.add("cur");
    // keep the current word on the second visible line
    if (next.offsetTop - textEl.scrollTop > next.offsetHeight * 2) textEl.scrollTop = next.offsetTop - next.offsetHeight * 1.2;
    hud();
  }
  function finish() {
    clearInterval(timer); finished = true; inp.disabled = true; inp.blur();
    const mins = dur / 60, wpm = Math.round(correctChars / 5 / mins), acc = totalChars ? Math.round(correctChars / totalChars * 100) : 0;
    const b = AK.best(`st.${mode}.${dur}`, wpm);
    const passed = wpm >= targetWpm() && acc >= 90;
    const stars = wpm >= targetWpm() + 15 && acc >= 97 ? 3 : wpm >= targetWpm() + 7 ? 2 : passed ? 1 : 0;
    if (passed) { level++; AK.store.set("st.level", level); AK.chord(); AK.confetti(80); AK.award(10 + level * 3 + stars * 3, "typing challenge"); }
    else AK.award(wpm / 4, "typing practice");
    AK.show({ icon: passed ? "🏆" : "⌨️", title: passed ? `Challenge passed! Level ${level} unlocked` : b.isNew ? "New personal best!" : "Time!", stars: passed ? stars : null,
      opts: `<div class="res"><div><b>${wpm}</b><small>WPM</small></div><div><b>${acc}%</b><small>accuracy</small></div><div><b>${results.length || idx}</b><small>words</small></div></div>`,
      html: passed ? `Next target: <b>${targetWpm()} WPM</b>` : `Target was ${targetWpm()} WPM with 90% accuracy. Best ${mode} ${dur}s: <b>${b.best} WPM</b>`,
      buttons: [{ label: "↻ Go again", onClick: () => { reset(); inp.focus(); } }] });
    hud();
  }
  textEl.addEventListener("click", () => inp.focus());
  reset(); setTimeout(() => inp.focus(), 100);
})();
