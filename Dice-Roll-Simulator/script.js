(() => {
  "use strict";
  const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  const ROT = { 1: [0, 0], 6: [0, 180], 2: [0, -90], 5: [0, 90], 3: [-90, 0], 4: [90, 0] };
  // Pig opponents: goal and how much they risk before holding
  const CPUS = [["🐣 Chicken Charlie", 50, 12], ["🐷 Piggy Pam", 50, 18], ["🦊 Foxy Felix", 75, 20], ["🐉 Dragon Dee", 100, 22], ["👑 The Dice King", 100, 0]];
  const $ = id => document.getElementById(id);
  let mode = AK.store.get("dice.mode", "pig"), nDice = 2, stage = Math.min(AK.store.get("dice.stage", 1), CPUS.length);
  let sYou, sCpu, turnPts, cpuTurn, busy, over, spins = [];

  AK.bar({ title: "Dice King", stats: [["stage", "🏟️", `${stage}/5`], ["wins", "👑", AK.store.get("dice.wins", 0)], ["rolls", "🎲", 0]] });
  AK.seg($("modeSeg"), [["pig", "🐷 Pig Challenge"], ["free", "🎲 Free Roll"]], mode, v => { mode = v; AK.store.set("dice.mode", v); setup(); });

  function dieHTML() { return `<div class="die">${[1, 2, 3, 4, 5, 6].map(n => `<div class="face f${n} ${n === 1 ? "one" : ""}">${Array.from({ length: 9 }, (_, i) => PIPS[n].includes(i + 1) ? "<i></i>" : "<span></span>").join("")}</div>`).join("")}</div>`; }
  function setTray(k) { $("tray").innerHTML = Array.from({ length: k }, dieHTML).join(""); spins = Array(k).fill(0).map(() => [0, 0]); }
  function rollDice(k) {
    const vals = Array.from({ length: k }, () => 1 + Math.floor(Math.random() * 6));
    [...$("tray").children].forEach((d, i) => {
      d.classList.remove("bust");
      spins[i][0] += 720 + 360 * Math.floor(Math.random() * 2); spins[i][1] += 720 + 360 * Math.floor(Math.random() * 2);
      const [rx, ry] = ROT[vals[i]];
      d.style.transform = `rotateX(${spins[i][0] + rx}deg) rotateY(${spins[i][1] + ry}deg)`;
    });
    for (let i = 0; i < 6; i++) setTimeout(() => AK.beep(200 + Math.random() * 300, .03, "square", .03), i * 110);
    const r = AK.store.get("dice.rolls", 0) + 1; AK.store.set("dice.rolls", r); AK.set("rolls", r);
    return vals;
  }
  function setup() {
    const pig = mode === "pig";
    $("pig").hidden = !pig; $("pigBtns").hidden = !pig; $("freeBtns").hidden = pig;
    $("help").textContent = pig ? "Pig: roll as often as you like — every roll adds to your turn total, but a 1 wipes it out! Hold to bank your points. First to the goal wins." : "Roll up to 6 dice — great for board games!";
    if (pig) newGame(); else { setTray(nDice); $("sum").textContent = ""; $("nDice").textContent = `${nDice} dice`; }
  }
  function newGame() {
    sYou = 0; sCpu = 0; turnPts = 0; cpuTurn = false; busy = false; over = false;
    setTray(1); $("sum").textContent = `vs ${CPUS[stage - 1][0]}`;
    $("cpuName").textContent = CPUS[stage - 1][0].toUpperCase(); $("goalPts").textContent = CPUS[stage - 1][1];
    AK.set("stage", `${stage}/5`); paint();
  }
  function paint() {
    const goal = CPUS[stage - 1][1];
    $("sYou").textContent = sYou; $("sCpu").textContent = sCpu; $("turnPts").textContent = turnPts;
    $("mYou").style.width = Math.min(100, sYou / goal * 100) + "%"; $("mCpu").style.width = Math.min(100, sCpu / goal * 100) + "%";
    $("pYou").classList.toggle("active", !cpuTurn && !over); $("pCpu").classList.toggle("active", cpuTurn && !over);
    $("rollBtn").disabled = $("holdBtn").disabled = cpuTurn || busy || over;
  }
  function roll() {
    if (busy || over) return;
    busy = true; paint();
    const [v] = rollDice(1);
    setTimeout(() => {
      busy = false;
      if (v === 1) {
        $("tray").firstChild.classList.add("bust"); AK.buzz();
        $("sum").textContent = `${cpuTurn ? "CPU" : "You"} rolled a 1 — lost ${turnPts} points! 🐷`;
        turnPts = 0; endTurn();
      } else {
        turnPts += v; $("sum").textContent = `Rolled ${v}!`; AK.beep(500 + v * 60, .06, "triangle");
        const goal = CPUS[stage - 1][1];
        if ((cpuTurn ? sCpu : sYou) + turnPts >= goal) return hold();
        paint(); if (cpuTurn) cpuThink();
      }
    }, 1000);
  }
  function hold() {
    if (over) return;
    if (cpuTurn) sCpu += turnPts; else sYou += turnPts;
    if (turnPts) { $("sum").textContent = `${cpuTurn ? "CPU" : "You"} banked ${turnPts}!`; AK.beep(800, .08, "triangle"); }
    turnPts = 0;
    const goal = CPUS[stage - 1][1];
    if (sYou >= goal || sCpu >= goal) return end(sYou >= goal);
    endTurn();
  }
  function endTurn() { cpuTurn = !cpuTurn; paint(); if (cpuTurn) setTimeout(cpuThink, 900); }
  function cpuThink() {
    if (over || !cpuTurn) return;
    const [, goal, risk] = CPUS[stage - 1];
    let limit = risk;
    if (!risk) { // optimal-ish strategy: hold at 21 + adjust to the score gap
      limit = 21 + Math.round((sYou - sCpu) / 8); limit = Math.max(12, Math.min(limit, 30));
      if (sYou >= goal - 20) limit = goal - sCpu; // you're close: go for it
    }
    if (turnPts >= limit || sCpu + turnPts >= goal) { setTimeout(hold, 500); }
    else setTimeout(roll, 600);
  }
  function end(youWon) {
    over = true; paint();
    if (youWon) {
      const w = AK.store.get("dice.wins", 0) + 1; AK.store.set("dice.wins", w); AK.set("wins", w, true);
      AK.store.set("dice.stage", Math.min(Math.max(AK.store.get("dice.stage", 1), stage + 1), CPUS.length));
      AK.chord(); AK.confetti(); AK.award(8 + stage * 7, `beat ${CPUS[stage - 1][0]}`);
      if (stage === CPUS.length) return AK.show({ icon: "👑", title: "You dethroned the Dice King!", html: `${sYou} : ${sCpu}`, buttons: [{ label: "↻ Rematch", onClick: newGame }] });
      AK.show({ icon: "🏆", title: "You win!", html: `${sYou} : ${sCpu} vs ${CPUS[stage - 1][0]}<br>Next: <b>${CPUS[stage][0]}</b> (first to ${CPUS[stage][1]})`, buttons: [{ label: "▶ Next opponent", onClick: () => { stage++; newGame(); } }, { label: "↻ Rematch", ghost: true, onClick: newGame }] });
    } else {
      AK.chord(false);
      AK.show({ icon: "🐷", title: `${CPUS[stage - 1][0]} wins`, html: `${sYou} : ${sCpu}. Tip: holding around 20 points per turn is a strong strategy.`, buttons: [{ label: "↻ Rematch", onClick: newGame }] });
    }
  }
  $("rollBtn").onclick = () => { if (!cpuTurn) roll(); };
  $("holdBtn").onclick = () => { if (!cpuTurn && !busy && turnPts > 0) hold(); else if (!turnPts) AK.toast("Roll at least once first!"); };
  $("minus").onclick = () => { nDice = Math.max(1, nDice - 1); setTray(nDice); $("nDice").textContent = `${nDice} ${nDice === 1 ? "die" : "dice"}`; $("sum").textContent = ""; };
  $("plus").onclick = () => { nDice = Math.min(6, nDice + 1); setTray(nDice); $("nDice").textContent = `${nDice} dice`; $("sum").textContent = ""; };
  $("freeRoll").onclick = () => {
    const vals = rollDice(nDice);
    setTimeout(() => { $("sum").textContent = nDice > 1 ? `${vals.join(" + ")} = ${vals.reduce((a, b) => a + b, 0)}` : `You rolled ${vals[0]}`; if (new Set(vals).size === 1 && nDice > 1) { AK.toast("🎉 All the same!"); AK.chord(); } }, 1000);
  };
  document.addEventListener("keydown", e => { if (AK.isShown()) return; if (e.key === "r" || e.key === " ") { e.preventDefault(); mode === "pig" ? $("rollBtn").click() : $("freeRoll").click(); } if (e.key === "h") $("holdBtn").click(); });
  AK.set("rolls", AK.store.get("dice.rolls", 0));
  setup();
})();
