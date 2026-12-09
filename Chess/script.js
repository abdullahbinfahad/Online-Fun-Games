(() => {
  "use strict";
  // ---------- engine ----------
  const VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
  const PST = {
    P: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
    N: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
    B: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
    R: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
    Q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
    K: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20]
  };
  const KN = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
  const KG = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  const DIAG = [[-1,-1],[-1,1],[1,-1],[1,1]], ORTH = [[-1,0],[1,0],[0,-1],[0,1]];
  const col = p => p && p[0], typ = p => p && p[1];
  const opp = c => c === "w" ? "b" : "w";
  const on = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

  function initial() {
    const b = Array(64).fill(null), back = "RNBQKBNR";
    for (let c = 0; c < 8; c++) { b[c] = "b" + back[c]; b[8 + c] = "bP"; b[48 + c] = "wP"; b[56 + c] = "w" + back[c]; }
    return { b, turn: "w", cs: { wK: true, wQ: true, bK: true, bQ: true }, ep: -1, half: 0 };
  }
  function attacked(b, sq, by) {
    const r = sq >> 3, c = sq & 7;
    const pr = by === "w" ? r + 1 : r - 1;
    for (const dc of [-1, 1]) if (on(pr, c + dc) && b[pr * 8 + c + dc] === by + "P") return true;
    for (const [dr, dc] of KN) if (on(r + dr, c + dc) && b[(r + dr) * 8 + c + dc] === by + "N") return true;
    for (const [dr, dc] of KG) if (on(r + dr, c + dc) && b[(r + dr) * 8 + c + dc] === by + "K") return true;
    for (const [dirs, ts] of [[DIAG, "BQ"], [ORTH, "RQ"]]) for (const [dr, dc] of dirs) {
      let rr = r + dr, cc = c + dc;
      while (on(rr, cc)) { const p = b[rr * 8 + cc]; if (p) { if (p[0] === by && ts.includes(p[1])) return true; break; } rr += dr; cc += dc; }
    }
    return false;
  }
  const kingSq = (b, c) => b.indexOf(c + "K");
  const inCheck = (s, c) => attacked(s.b, kingSq(s.b, c), opp(c));

  function pseudo(s) {
    const b = s.b, me = s.turn, ms = [];
    const add = (f, t, extra) => ms.push(Object.assign({ f, t, cap: b[t] }, extra));
    for (let sq = 0; sq < 64; sq++) {
      const p = b[sq]; if (!p || p[0] !== me) continue;
      const r = sq >> 3, c = sq & 7, t = p[1];
      if (t === "P") {
        const d = me === "w" ? -1 : 1, start = me === "w" ? 6 : 1, last = me === "w" ? 0 : 7;
        const pushP = (to, extra) => { if ((to >> 3) === last) "QRBN".split("").forEach(pp => add(sq, to, Object.assign({ promo: pp }, extra))); else add(sq, to, extra); };
        if (on(r + d, c) && !b[(r + d) * 8 + c]) {
          pushP((r + d) * 8 + c);
          if (r === start && !b[(r + 2 * d) * 8 + c]) add(sq, (r + 2 * d) * 8 + c, { dbl: true });
        }
        for (const dc of [-1, 1]) {
          if (!on(r + d, c + dc)) continue;
          const to = (r + d) * 8 + c + dc;
          if (b[to] && b[to][0] !== me) pushP(to);
          else if (to === s.ep) add(sq, to, { ep: true, cap: opp(me) + "P" });
        }
      } else if (t === "N" || t === "K") {
        for (const [dr, dc] of (t === "N" ? KN : KG)) {
          if (!on(r + dr, c + dc)) continue;
          const to = (r + dr) * 8 + c + dc;
          if (!b[to] || b[to][0] !== me) add(sq, to);
        }
        if (t === "K") {
          const home = me === "w" ? 60 : 4, them = opp(me);
          if (sq === home && !attacked(b, sq, them)) {
            if (s.cs[me + "K"] && !b[sq + 1] && !b[sq + 2] && b[sq + 3] === me + "R" && !attacked(b, sq + 1, them) && !attacked(b, sq + 2, them)) add(sq, sq + 2, { castle: "K" });
            if (s.cs[me + "Q"] && !b[sq - 1] && !b[sq - 2] && !b[sq - 3] && b[sq - 4] === me + "R" && !attacked(b, sq - 1, them) && !attacked(b, sq - 2, them)) add(sq, sq - 2, { castle: "Q" });
          }
        }
      } else {
        const dirs = t === "B" ? DIAG : t === "R" ? ORTH : DIAG.concat(ORTH);
        for (const [dr, dc] of dirs) {
          let rr = r + dr, cc = c + dc;
          while (on(rr, cc)) { const to = rr * 8 + cc; if (b[to]) { if (b[to][0] !== me) add(sq, to); break; } add(sq, to); rr += dr; cc += dc; }
        }
      }
    }
    return ms;
  }
  function make(s, m) {
    const b = s.b.slice(), me = s.turn, p = b[m.f];
    b[m.t] = m.promo ? me + m.promo : p; b[m.f] = null;
    if (m.ep) b[m.t + (me === "w" ? 8 : -8)] = null;
    if (m.castle === "K") { b[m.t - 1] = b[m.t + 1]; b[m.t + 1] = null; }
    if (m.castle === "Q") { b[m.t + 1] = b[m.t - 2]; b[m.t - 2] = null; }
    const cs = Object.assign({}, s.cs);
    if (p[1] === "K") { cs[me + "K"] = cs[me + "Q"] = false; }
    for (const [sq, k] of [[63, "wK"], [56, "wQ"], [7, "bK"], [0, "bQ"]]) if (m.f === sq || m.t === sq) cs[k] = false;
    return { b, turn: opp(me), cs, ep: m.dbl ? (m.f + m.t) / 2 : -1, half: (p[1] === "P" || m.cap) ? 0 : s.half + 1 };
  }
  function legal(s) { return pseudo(s).filter(m => !inCheck(make(s, m), s.turn)); }
  function evaluate(s) {
    let v = 0, bishops = { w: 0, b: 0 };
    for (let sq = 0; sq < 64; sq++) {
      const p = s.b[sq]; if (!p) continue;
      const i = p[0] === "w" ? sq : (7 - (sq >> 3)) * 8 + (sq & 7);
      const x = VAL[p[1]] + PST[p[1]][i];
      v += p[0] === "w" ? x : -x;
      if (p[1] === "B") bishops[p[0]]++;
    }
    if (bishops.w >= 2) v += 30; if (bishops.b >= 2) v -= 30;
    return s.turn === "w" ? v : -v;
  }
  const order = ms => ms.sort((a, b) => ((b.cap ? VAL[b.cap[1]] * 10 - VAL[s0(b)] : 0) + (b.promo ? 800 : 0)) - ((a.cap ? VAL[a.cap[1]] * 10 - VAL[s0(a)] : 0) + (a.promo ? 800 : 0)));
  let curBoard; const s0 = m => typ(curBoard[m.f]) || "P";
  let nodes = 0;
  function quiesce(s, a, b, qd) {
    const stand = evaluate(s);
    if (stand >= b) return b; if (stand > a) a = stand;
    if (qd === 0) return a;
    curBoard = s.b;
    const caps = order(pseudo(s).filter(m => m.cap));
    for (const m of caps) {
      const ns = make(s, m); if (inCheck(ns, s.turn)) continue;
      nodes++;
      const v = -quiesce(ns, -b, -a, qd - 1);
      if (v >= b) return b; if (v > a) a = v;
    }
    return a;
  }
  function negamax(s, d, a, b, ply, q) {
    if (d === 0) return q ? quiesce(s, a, b, 4) : evaluate(s);
    curBoard = s.b;
    const ms = order(legal(s));
    if (!ms.length) return inCheck(s, s.turn) ? -100000 + ply : 0;
    for (const m of ms) {
      nodes++;
      const v = -negamax(make(s, m), d - 1, -b, -a, ply + 1, q);
      if (v >= b) return b; if (v > a) a = v;
    }
    return a;
  }
  function bestMove(s, depth, q, noise) {
    curBoard = s.b;
    const ms = order(legal(s)); let best = null, bestV = -Infinity;
    for (const m of ms) {
      // with noise, search every root move with a full window so pruned bounds can't win by luck
      const v = -negamax(make(s, m), depth - 1, -Infinity, noise ? Infinity : -bestV, 1, q) + (noise ? Math.random() * noise : 0);
      if (v > bestV) { bestV = v; best = m; }
    }
    return best;
  }

  // ---------- UI ----------
  const boardEl = document.getElementById("board"), statusEl = document.getElementById("status");
  const NAME = { P: "pawn", N: "knight", B: "bishop", R: "rook", Q: "queen", K: "king" };
  const img = p => `assets/${p[0] === "w" ? "white" : "black"}_${NAME[p[1]]}.png`;
  const sqName = i => "abcdefgh"[i & 7] + (8 - (i >> 3));
  let mode = AK.store.get("chess.mode", "ai"), diff = AK.store.get("chess.diff", "medium");
  let S, hist, sel = -1, targets = [], last = null, flipped = false, over = false, human = "w", thinking = false, hintMove = null, sanList = [];

  AK.bar({ title: "Chess", stats: [["you", "🧑", "White"], ["lvl", "🤖", "Medium"], ["wins", "🏆", AK.store.get("chess.wins", 0)]] });
  AK.seg(document.getElementById("modeSeg"), [["ai", "🤖 vs CPU"], ["pvp", "👥 2 Players"]], mode, v => { mode = v; AK.store.set("chess.mode", v); diffEl.style.display = v === "ai" ? "" : "none"; newGame(); });
  const diffEl = document.getElementById("diffSeg");
  AK.seg(diffEl, [["easy", "😊 Easy"], ["medium", "🤔 Medium"], ["hard", "🧠 Hard"]], diff, v => { diff = v; AK.store.set("chess.diff", v); AK.set("lvl", v[0].toUpperCase() + v.slice(1)); });
  diffEl.style.display = mode === "ai" ? "" : "none";
  AK.set("lvl", diff[0].toUpperCase() + diff.slice(1));

  function newGame(asColor) {
    S = initial(); hist = []; sanList = []; sel = -1; targets = []; last = null; over = false; hintMove = null; thinking = false;
    human = asColor || "w"; flipped = mode === "ai" && human === "b";
    AK.set("you", mode === "ai" ? (human === "w" ? "White" : "Black") : "2P");
    render();
    if (mode === "ai" && S.turn !== human) cpu();
  }
  function render() {
    const moves = legal(S);
    const chk = inCheck(S, S.turn) ? kingSq(S.b, S.turn) : -1;
    let html = "";
    for (let k = 0; k < 64; k++) {
      const i = flipped ? 63 - k : k, r = i >> 3, c = i & 7, p = S.b[i];
      const cls = ["sq", (r + c) % 2 ? "d" : "l"];
      if (i === sel) cls.push("sel");
      if (last && (i === last.f || i === last.t)) cls.push("last");
      if (hintMove && (i === hintMove.f || i === hintMove.t)) cls.push("hint");
      if (i === chk) cls.push("chk");
      if (targets.some(m => m.t === i)) cls.push(p || targets.find(m => m.t === i).ep ? "cap" : "dot");
      const fileLbl = (flipped ? r === 0 : r === 7) ? `<span class="co f">${"abcdefgh"[c]}</span>` : "";
      const rankLbl = (flipped ? c === 7 : c === 0) ? `<span class="co r">${8 - r}</span>` : "";
      html += `<div class="${cls.join(" ")}" data-i="${i}">${p ? `<img src="${img(p)}" alt="${p[0] === "w" ? "White" : "Black"} ${NAME[p[1]]}" draggable="false">` : ""}${fileLbl}${rankLbl}</div>`;
    }
    boardEl.innerHTML = html;
    // captured + material
    const start = { P: 8, N: 2, B: 2, R: 2, Q: 1 }, have = { w: {}, b: {} };
    S.b.forEach(p => { if (p) have[p[0]][p[1]] = (have[p[0]][p[1]] || 0) + 1; });
    const capsOf = c => "QRBNP".split("").flatMap(t => Array(Math.max(0, start[t] - (have[c][t] || 0))).fill(c + t));
    const mat = c => Object.entries(have[c]).reduce((a, [t, n]) => a + VAL[t] * n, 0);
    const diffM = Math.round((mat("w") - mat("b")) / 100);
    const top = flipped ? "w" : "b", bot = opp(top);
    // pieces the bottom player has captured = top colour's missing pieces
    const capHTML = (lost, adv) => lost.map(p => `<img src="${img(p)}" alt="">`).join("") + (adv > 0 ? `<b>+${adv}</b>` : "");
    document.getElementById("capBot").innerHTML = capHTML(capsOf(top), bot === "w" ? diffM : -diffM);
    document.getElementById("capTop").innerHTML = capHTML(capsOf(bot), top === "w" ? diffM : -diffM);
    document.getElementById("moves").innerHTML = sanList.map((m, i) => i % 2 ? "" : `<span><b>${i / 2 + 1}.</b> ${m} ${sanList[i + 1] || ""}</span>`).join("");
    document.getElementById("moves").scrollTop = 1e6;
    // status
    let st;
    if (!moves.length) st = chk >= 0 ? `Checkmate! ${S.turn === "w" ? "Black" : "White"} wins` : "Stalemate — draw";
    else if (insufficient()) st = "Draw — insufficient material";
    else if (S.half >= 100) st = "Draw — 50-move rule";
    else st = (thinking ? "🤖 Thinking… " : "") + (S.turn === "w" ? "White" : "Black") + " to move" + (chk >= 0 ? " — CHECK!" : "");
    statusEl.textContent = st; statusEl.classList.toggle("check", chk >= 0);
    if (!over && (!moves.length || insufficient() || S.half >= 100)) finish(!moves.length && chk >= 0 ? opp(S.turn) : "draw", st);
  }
  function insufficient() {
    const ps = S.b.filter(p => p && p[1] !== "K");
    return ps.length === 0 || (ps.length === 1 && "NB".includes(ps[0][1]));
  }
  function finish(winner, msg) {
    over = true;
    setTimeout(() => {
      let icon = "🤝", title = msg;
      if (winner !== "draw") {
        if (mode === "ai") {
          if (winner === human) { icon = "👑"; title = "Checkmate — you win!"; AK.confetti(); AK.chord(); AK.award({ easy: 40, medium: 90, hard: 200 }[diff], "chess victory"); const w = AK.store.get("chess.wins", 0) + 1; AK.store.set("chess.wins", w); AK.set("wins", w, true); }
          else { icon = "🤖"; title = "Checkmate — CPU wins"; AK.chord(false); }
        } else { icon = "👑"; AK.confetti(); AK.chord(); }
      }
      AK.show({ icon, title, html: `${sanList.length} half-moves played.`, buttons: [{ label: "♔ Play as White", onClick: () => newGame("w") }, ...(mode === "ai" ? [{ label: "♚ Play as Black", ghost: true, onClick: () => newGame("b") }] : []), { label: "Review board", ghost: true }] });
    }, 600);
  }
  function san(s, m, all) {
    const p = s.b[m.f];
    if (m.castle) return m.castle === "K" ? "O-O" : "O-O-O";
    let out = p[1] === "P" ? (m.cap ? "abcdefgh"[m.f & 7] : "") : p[1];
    if (p[1] !== "P") {
      const others = all.filter(o => o.t === m.t && o.f !== m.f && s.b[o.f] === p);
      if (others.length) out += others.some(o => (o.f & 7) === (m.f & 7)) ? "" + (8 - (m.f >> 3)) : "abcdefgh"[m.f & 7];
    }
    out += (m.cap ? "x" : "") + sqName(m.t) + (m.promo ? "=" + m.promo : "");
    const ns = make(s, m);
    if (inCheck(ns, ns.turn)) out += legal(ns).length ? "+" : "#";
    return out;
  }
  function play(m) {
    const all = legal(S);
    sanList.push(san(S, m, all));
    hist.push(S);
    const capture = !!m.cap;
    S = make(S, m); last = m; sel = -1; targets = []; hintMove = null;
    if (inCheck(S, S.turn)) AK.beep(880, .15, "square", .04);
    else AK.beep(capture ? 300 : 520, capture ? .12 : .06, capture ? "sawtooth" : "triangle", .04);
    render();
    if (!over && mode === "ai" && S.turn !== human) cpu();
  }
  function cpu() {
    thinking = true; render();
    setTimeout(() => {
      const cfg = { easy: [1, false, 120], medium: [2, true, 6], hard: [3, true, 0] }[diff];
      const m = bestMove(S, ...cfg);
      thinking = false;
      if (m && !over) play(m); else render();
    }, 250);
  }
  function click(i) {
    if (over || thinking) return;
    if (mode === "ai" && S.turn !== human) return;
    const p = S.b[i];
    const tm = targets.filter(m => m.t === i);
    if (tm.length) {
      if (tm.length > 1) return promote(tm);   // promotion choices
      return play(tm[0]);
    }
    if (p && p[0] === S.turn) {
      sel = i; targets = legal(S).filter(m => m.f === i);
      AK.beep(700, .03);
    } else { sel = -1; targets = []; }
    render();
  }
  function promote(opts) {
    AK.show({ title: "Promote pawn to…", opts: `<div class="promo">${"QRBN".split("").map(t => `<button data-p="${t}"><img src="${img(S.turn + t)}" alt="${NAME[t]}"></button>`).join("")}</div>`, buttons: [{ label: "Cancel", ghost: true }],
      onRender: ov => ov.querySelectorAll("[data-p]").forEach(b => b.onclick = () => { AK.hide(); play(opts.find(m => m.promo === b.dataset.p)); }) });
  }
  boardEl.addEventListener("click", e => { const sq = e.target.closest(".sq"); if (sq) click(+sq.dataset.i); });
  document.getElementById("undoBtn").onclick = () => {
    if (thinking || !hist.length) return;
    if (mode === "ai") { do { S = hist.pop(); sanList.pop(); } while (hist.length && S.turn !== human); }
    else { S = hist.pop(); sanList.pop(); }
    over = false; last = null; sel = -1; targets = []; hintMove = null; render(); AK.beep(400, .05);
    if (mode === "ai" && S.turn !== human) cpu();
  };
  document.getElementById("hintBtn").onclick = () => {
    if (over || thinking) return;
    if (mode === "ai" && S.turn !== human) return;
    statusEl.textContent = "💡 Thinking of a good move…";
    setTimeout(() => { hintMove = bestMove(S, 2, true, 0); render(); AK.beep(990, .08, "triangle"); }, 30);
  };
  document.getElementById("flipBtn").onclick = () => { flipped = !flipped; render(); };
  document.getElementById("newBtn").onclick = () => AK.show({ icon: "♟️", title: "New game", html: mode === "ai" ? "Choose your side:" : "Start a fresh 2-player game?", buttons: mode === "ai" ? [{ label: "♔ Play White", onClick: () => newGame("w") }, { label: "♚ Play Black", onClick: () => newGame("b") }, { label: "Cancel", ghost: true }] : [{ label: "▶ Start", onClick: () => newGame("w") }, { label: "Cancel", ghost: true }] });
  window.__chess = { legal: () => legal(S), perft: (d, s = initial()) => { const f = (s, d) => d === 0 ? 1 : legal(s).reduce((a, m) => a + f(make(s, m), d - 1), 0); return f(s, d); } };
  newGame("w");
})();
