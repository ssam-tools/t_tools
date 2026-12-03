/* ⬛ 네모네모로직 + 🖨 퍼즐 출력물(스도쿠 · 계산 스도쿠 · 네모네모로직, 난이도 ★1~★5)
   · 네모네모로직은 '한 줄씩 따지기'만으로 끝까지 풀리는 문제만 냅니다(그래서 답이 하나이고 찍지 않아도 됩니다).
   · 출력물에는 학생 정보가 저장되지 않습니다(반·번호·이름은 종이에 손으로 적는 빈 칸). */
(function(){
  "use strict";
  var h = K.h, btn = K.btn, ri = K.ri;
  var LV = ["입문", "기초", "보통", "심화", "도전"];
  var NSIZE = [5, 8, 10, 12, 15];

  /* ---------- 네모네모로직 만들기 ---------- */
  var PICS = {
    5: [["하트", ".#.#.|#####|#####|.###.|..#.."], ["집", "..#..|.###.|#####|##.##|##.##"], ["위 화살표", "..#..|.###.|#.#.#|..#..|..#.."], ["컵", "####.|#####|####.|.##..|####."], ["나무", "..#..|.###.|#####|..#..|.###."], ["더하기", ".###.|.###.|#####|.###.|.###."]],
    10: [["하트", ".##....##.|####..####|##########|##########|##########|.########.|..######..|...####...|....##....|.........."],
         ["집", "....##....|...####...|..######..|.########.|##########|.########.|.#..##..#.|.#..##..#.|.####..##.|.####..##."],
         ["나무", "....##....|...####...|..######..|.########.|..######..|.########.|##########|....##....|....##....|..######.."],
         ["우산", "....##....|..######..|.########.|##########|##########|....##....|....##....|....##....|.##.##....|..####...."],
         ["로켓", "....##....|...####...|..######..|..##..##..|..##..##..|..######..|..######..|.########.|##########|##..##..##"],
         ["파이(π)", ".#########|##########|#.##..##..|..##..##..|..##..##..|..##..##..|..##..##..|.###..##..|.##...####|##.....###"],
         ["버섯", "...####...|..######..|.########.|##########|##########|..######..|...####...|...####...|...####...|..######.."],
         ["물고기", "..........|...####...|..######.#|.#.#######|##########|##########|.########.|..######.#|...####...|.........."],
         ["왕관", "..........|#...##...#|##..##..##|###.##.###|##########|##########|##########|.########.|##########|##########"],
         ["음표", "....######|....######|....#....#|....#....#|....#....#|....#....#|.####..###|##### ####|####..####|.##....##."],
         ["돛단배", ".....#....|....##....|...###....|..####....|.#####....|######....|.....#....|##########|.########.|..######.."]]
  };
  function clue(a){ var out = [], n = 0; a.forEach(function(v){ if(v === 1) n++; else if(n){ out.push(n); n = 0; } }); if(n) out.push(n); return out.length ? out : [0]; }
  /* 한 줄 풀기: line(0 모름 · 1 칠함 · 2 빈칸)에서 확실한 칸을 채워 돌려줌. 불가능하면 null */
  function solveLine(line, cl){
    var n = line.length, c = cl[0] === 0 ? [] : cl, memo = {}, canF = [], canE = [];
    function go(i, k){
      var key = i * 32 + k; if(memo[key] !== undefined) return memo[key];
      var ok = false;
      if(i >= n) ok = k === c.length;
      else {
        if(line[i] !== 1 && go(i + 1, k)){ canE[i] = 1; ok = true; }
        if(k < c.length){
          var e = i + c[k], fit = e <= n;
          for(var j = i; fit && j < e; j++) if(line[j] === 2) fit = false;
          if(fit && e < n && line[e] === 1) fit = false;
          if(fit && go(e < n ? e + 1 : e, k + 1)){ for(var m = i; m < e; m++) canF[m] = 1; if(e < n) canE[e] = 1; ok = true; }
        }
      }
      return (memo[key] = ok);
    }
    if(!go(0, 0)) return null;
    return line.map(function(v, i){ return v || (canF[i] && !canE[i] ? 1 : canE[i] && !canF[i] ? 2 : 0); });
  }
  function lineSolvable(rows, cols){
    var n = rows.length, g = rows.map(function(){ return cols.map(function(){ return 0; }); }), changed = true;
    while(changed){
      changed = false;
      for(var d = 0; d < 2; d++) for(var i = 0; i < n; i++){
        var line = d ? g.map(function(r){ return r[i]; }) : g[i].slice(), res = solveLine(line, d ? cols[i] : rows[i]);
        if(!res) return false;
        for(var j = 0; j < n; j++) if(res[j] !== line[j]){ if(d) g[j][i] = res[j]; else g[i][j] = res[j]; changed = true; }
      }
    }
    return g.every(function(r){ return r.every(function(v){ return v; }); });
  }
  function fromSol(sol, name){
    var rows = sol.map(clue), cols = sol[0].map(function(_, c){ return clue(sol.map(function(r){ return r[c]; })); });
    return lineSolvable(rows, cols) ? {n: sol.length, sol: sol, rows: rows, cols: cols, name: name || ""} : null;
  }
  function randomSol(n){
    var half = Math.ceil(n / 2), sol = [], p = n <= 5 ? 56 : n <= 10 ? 58 : 60;
    for(var r = 0; r < n; r++){ var row = new Array(n); for(var c = 0; c < half; c++){ var v = (r && ri(1, 100) <= 30) ? sol[r - 1][c] : (ri(1, 100) <= p ? 1 : 0); row[c] = row[n - 1 - c] = v; } sol.push(row); }
    return sol;
  }
  function key(P){ return P.sol.map(function(r){ return r.join(""); }).join("/"); }
  /* used: 이번에 이미 낸 문제 · 그림 문제(5·10칸)를 절반쯤 섞음 */
  function makeNono(lv, used){
    var n = NSIZE[lv - 1]; used = used || {};
    var pics = (PICS[n] || []).map(function(x){ return fromSol(x[1].split("|").map(function(s){ return s.split("").map(function(ch){ return ch === "#" ? 1 : 0; }); }), x[0]); }).filter(function(P){ return P && !used[key(P)]; });
    if(pics.length && ri(0, 1)){ var Q = K.pick(pics); used[key(Q)] = 1; return Q; }
    for(var t = 0; t < 3000; t++){
      var s = randomSol(n); if(s.some(function(r){ return r.every(function(v){ return !v; }); })) continue;
      var P = fromSol(s); if(P && !used[key(P)]){ used[key(P)] = 1; return P; }
    }
    return pics[0] || null;
  }

  /* ---------- 그림(SVG): 화면과 종이에 같이 씀 ---------- */
  function nonoSVG(P, cur, opt){
    opt = opt || {};
    var n = P.n, U = 10, wl = Math.max.apply(null, P.rows.map(function(a){ return a.length; })), hl = Math.max.apply(null, P.cols.map(function(a){ return a.length; }));
    var L = wl * 7 + 4, T = hl * 8 + 4, W = L + n * U + 1, H = T + n * U + 1, s = '<svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid meet" font-family="sans-serif" font-weight="700">';
    var done = function(a, cl){ return cur && !opt.answer && clue(a).join() === cl.join(); };
    for(var r = 0; r < n; r++){ var fr = done(r < n && cur ? cur[r].map(function(v){ return v === 1 ? 1 : 0; }) : [], P.rows[r]) ? "#a8b3be" : "#1d2733";
      P.rows[r].forEach(function(v, i){ s += '<text x="' + (L - 3.5 - (P.rows[r].length - 1 - i) * 7) + '" y="' + (T + r * U + 7.4) + '" font-size="6.4" text-anchor="middle" fill="' + fr + '">' + v + "</text>"; }); }
    for(var c = 0; c < n; c++){ var fc = done(cur ? cur.map(function(x){ return x[c] === 1 ? 1 : 0; }) : [], P.cols[c]) ? "#a8b3be" : "#1d2733";
      P.cols[c].forEach(function(v, i){ s += '<text x="' + (L + c * U + 5) + '" y="' + (T - 3 - (P.cols[c].length - 1 - i) * 8) + '" font-size="6.4" text-anchor="middle" fill="' + fc + '">' + v + "</text>"; }); }
    for(var y = 0; y < n; y++) for(var x = 0; x < n; x++){
      var px = L + x * U, py = T + y * U, v = opt.answer ? P.sol[y][x] : cur ? cur[y][x] : 0;
      s += '<rect data-r="' + y + '" data-c="' + x + '" x="' + px + '" y="' + py + '" width="10" height="10" fill="' + (v === 1 ? "#2d3a48" : "#fff") + '"/>';
      if(v === 2) s += '<path d="M' + (px + 2.8) + " " + (py + 2.8) + "l4.4 4.4m0-4.4l-4.4 4.4" + '" stroke="#d64545" stroke-width="1" pointer-events="none"/>';
    }
    for(var k = 0; k <= n; k++){ var bold = k % 5 === 0 || k === n, w = bold ? 0.9 : 0.3, col = bold ? "#1d2733" : "#8a96a3";
      s += '<path d="M1 ' + (T + k * U) + "H" + (L + n * U) + "M" + (L + k * U) + " 1V" + (T + n * U) + '" stroke="' + col + '" stroke-width="' + w + '" fill="none" pointer-events="none"/>'; }
    return s + "</svg>";
  }
  function sudokuSVG(P, ans){
    var n = P.n, U = 20, W = n * U + 4, s = '<svg viewBox="0 0 ' + W + " " + W + '" preserveAspectRatio="xMidYMid meet" font-family="sans-serif" font-weight="700">';
    var line = function(d, bold){ s += '<path d="' + d + '" stroke="' + (bold ? "#111" : "#8a96a3") + '" stroke-width="' + (bold ? 1.8 : 0.6) + '" stroke-linecap="square" fill="none"/>'; };
    var thin = "", thick = "M2 2H" + (W - 2) + "V" + (W - 2) + "H2Z";
    for(var r = 0; r < n; r++) for(var c = 0; c < n; c++){
      var x = 2 + c * U, y = 2 + r * U, id = r * n + c;
      if(r){ var b = P.cages ? P.own[id - n] !== P.own[id] : r % P.box[0] === 0, d = "M" + x + " " + y + "h" + U; if(b) thick += d; else thin += d; }
      if(c){ var b2 = P.cages ? P.own[id - 1] !== P.own[id] : c % P.box[1] === 0, d2 = "M" + x + " " + y + "v" + U; if(b2) thick += d2; else thin += d2; }
      var v = ans ? P.sol[r][c] : P.puz[r][c];
      if(v) s += '<text x="' + (x + U / 2) + '" y="' + (y + (P.cages ? 16 : 14.5)) + '" font-size="' + (P.cages ? 10.5 : 12.5) + '" text-anchor="middle">' + v + "</text>";
      if(P.cages){ var cg = P.cages[P.own[id]], f = cg.cells.slice().sort(function(a, b){ return a[0] - b[0] || a[1] - b[1]; })[0]; if(f[0] === r && f[1] === c) s += '<text x="' + (x + 1.6) + '" y="' + (y + 6.4) + '" font-size="5.8">' + cg.t + cg.op + "</text>"; }
    }
    if(thin) line(thin, false); line(thick, true);
    return s + "</svg>";
  }

  /* ---------- 🖨 퍼즐 출력물 ---------- */
  var KINDS = {
    sudoku: {name: "스도쿠", how: "가로줄·세로줄·굵은 칸마다 숫자가 한 번씩 들어가요.",
      spec: [[4, 1], [6, 1], [9, 1], [9, 2], [9, 3]],
      label: function(lv){ var s = this.spec[lv - 1]; return s[0] + "×" + s[0]; },
      cap: function(){ return 6; },
      make: function(lv){ var s = this.spec[lv - 1]; return K.SUDOKU.make(s[0], s[1]); },
      svg: sudokuSVG},
    ken: {name: "계산 스도쿠", how: "가로·세로에 숫자가 한 번씩. 굵은 묶음의 수를 계산하면 왼쪽 위 수가 돼요(− ÷ 는 큰 수에서).",
      spec: [3, 4, 4, 5, 6],
      label: function(lv){ var n = this.spec[lv - 1]; return n + "×" + n; },
      cap: function(){ return 6; },
      make: function(lv){ var n = this.spec[lv - 1], P = null; for(var i = 0; i < 5 && !P; i++) P = K.SUDOKU.ken(n); return P; },
      svg: sudokuSVG},
    nono: {name: "네모네모로직", how: "숫자는 그 줄에서 이어서 칠할 칸 수예요. 숫자가 여럿이면 묶음 사이를 한 칸 이상 띄워요.",
      label: function(lv){ return NSIZE[lv - 1] + "×" + NSIZE[lv - 1]; },
      cap: function(lv){ return lv === 1 ? 6 : lv <= 3 ? 4 : 2; },
      make: function(lv, used){ return makeNono(lv, used); },
      svg: function(P, ans){ return nonoSVG(P, null, {answer: ans}); }}
  };
  /* 쪽마다의 난이도: 'mix'면 ★1 → ★5로 올라감 */
  function pageLevels(lv, pages){ var a = []; for(var i = 0; i < pages; i++) a.push(lv === "mix" ? (pages === 1 ? 1 : 1 + Math.round(i * 4 / (pages - 1))) : lv); return a; }
  var GRID = {1: [1, 1], 2: [1, 2], 4: [2, 2], 6: [2, 3]};
  function sheetHTML(title, how, items, per, answer){
    var g = GRID[per], hh = answer ? 255 : 238, ch = Math.floor(hh / g[1]) - 2;
    var s = '<section class="ps"><div class="ph"><b>' + title + "</b>" + (answer ? "" : "<span>___학년 ___반 ___번 이름 __________</span>") + "</div>" + (how ? '<p class="how">' + how + "</p>" : "") + '<div class="pgd" style="grid-template-columns:repeat(' + g[0] + ',1fr);grid-auto-rows:' + ch + 'mm">';
    items.forEach(function(it){ s += '<figure><figcaption>' + it.cap + "</figcaption>" + it.svg + "</figure>"; });
    return s + "</div></section>";
  }
  var cssDone = false;
  function out(html){
    if(!cssDone){ cssDone = true; K.css("#pzprt{display:none}@media print{@page{size:A4 portrait;margin:10mm}html,body{height:auto!important;overflow:visible!important;display:block!important;background:#fff!important;padding:0!important;min-height:0!important}body>*:not(#pzprt){display:none!important}#pzprt{display:block!important;color:#000}#pzprt .ps{width:188mm;margin:0 auto;break-after:page;page-break-after:always;overflow:hidden}#pzprt .ps:last-child{break-after:auto;page-break-after:auto}#pzprt .ph{display:flex;justify-content:space-between;align-items:baseline;gap:6mm;border-bottom:2px solid #000;padding-bottom:2mm}#pzprt .ph b{font-size:15pt}#pzprt .ph span{font-size:10.5pt}#pzprt .how{font-size:9.5pt;margin:2mm 0}#pzprt .pgd{display:grid;gap:2mm 6mm;margin-top:2mm}#pzprt figure{margin:0;display:flex;flex-direction:column;min-width:0;min-height:0}#pzprt figcaption{font-size:9.5pt;font-weight:700;text-align:center;margin-bottom:1mm}#pzprt svg{flex:1;min-height:0;width:100%;height:100%;-webkit-print-color-adjust:exact;print-color-adjust:exact}}"); }
    var p = document.getElementById("pzprt"); if(!p){ p = h("div"); p.id = "pzprt"; document.body.appendChild(p); }
    p.innerHTML = html; setTimeout(function(){ window.print(); }, 60);
  }
  function build(o, progress, done){
    var kd = KINDS[o.kind], lvs = pageLevels(o.lv, o.pages), pages = [], answers = [], used = {}, no = 0, i = 0;
    (function next(){
      if(i >= lvs.length){
        var html = pages.join("");
        if(o.ans) for(var a = 0; a < answers.length; a += 6) html += sheetHTML(kd.name + " 정답", "", answers.slice(a, a + 6), 6, true);
        return done(html);
      }
      var lv = lvs[i], per = Math.min(o.per, kd.cap(lv)), items = [];
      progress(i + 1, lvs.length);
      setTimeout(function(){
        for(var j = 0; j < per; j++){
          var P = kd.make(lv, used); if(!P) continue; no++;
          var cap = no + "번 · " + "★★★★★".slice(0, lv) + " " + LV[lv - 1] + " (" + kd.label(lv) + ")";
          items.push({cap: cap, svg: kd.svg(P, false)});
          answers.push({cap: no + "번" + (P.name ? " · " + P.name : ""), svg: kd.svg(P, true)});
        }
        pages.push(sheetHTML("🧩 " + kd.name, kd.how, items, per, false)); i++; next();
      }, 30);
    })();
  }
  /* cur: {P} 지금 화면의 문제 (있으면 '이 문제만' 단추) */
  function openPrint(kind, lv, cur){
    var o = K.pref("pzp") || {per: 2, pages: 1, ans: true};
    o.kind = kind || o.kind || "sudoku"; o.lv = lv || o.lv || 2;
    var d = h("dialog", "pzdlg"), f = h("div"); d.appendChild(f); document.body.appendChild(d);
    f.appendChild(h("h2", "", "🖨 퍼즐 출력물 만들기"));
    function row(label){ var r = h("div", "pzr"); r.appendChild(h("span", "l", label)); var b = h("div", "pzo"); r.appendChild(b); f.appendChild(r); return b; }
    var rk = row("퍼즐"), rl = row("난이도"), rp = row("한 장에"), rn = row("장 수"), ra = row("정답지"), info = h("p", "pzi"), foot = h("div", "pzf");
    f.appendChild(info); f.appendChild(foot);
    function chips(box, list, val, set){ box.innerHTML = ""; list.forEach(function(x){ var b = h("button", "", x[1]); b.type = "button"; b.setAttribute("aria-pressed", String(x[0] === val)); if(x[2]) b.disabled = true; b.onclick = function(){ set(x[0]); draw(); }; box.appendChild(b); }); }
    function draw(){
      var kd = KINDS[o.kind], cap = o.lv === "mix" ? 6 : kd.cap(o.lv);
      if(o.per > cap) o.per = cap;
      chips(rk, [["sudoku", "🔲 스도쿠"], ["ken", "➗ 계산 스도쿠"], ["nono", "⬛ 네모네모로직"]], o.kind, function(v){ o.kind = v; });
      chips(rl, LV.map(function(n, i){ return [i + 1, "★" + (i + 1) + " " + n]; }).concat([["mix", "📶 단계별"]]), o.lv, function(v){ o.lv = v; if(v === "mix" && o.pages < 5) o.pages = 5; });
      chips(rp, [1, 2, 4, 6].map(function(n){ return [n, n + "문제", n > cap]; }), o.per, function(v){ o.per = v; });
      chips(rn, [1, 2, 3, 5, 10].map(function(n){ return [n, n + "장"]; }), o.pages, function(v){ o.pages = v; });
      chips(ra, [[true, "뒤에 붙이기"], [false, "빼기"]], o.ans, function(v){ o.ans = v; });
      var total = 0; pageLevels(o.lv, o.pages).forEach(function(l){ total += Math.min(o.per, kd.cap(l)); });
      info.textContent = "A4 문제지 " + o.pages + "장 · " + total + "문제" + (o.ans ? " + 정답지 " + Math.ceil(total / 6) + "장" : "") + " · " + (o.lv === "mix" ? "★1부터 ★5까지 점점 어렵게" : "크기 " + kd.label(o.lv)) + ". 학생 수만큼은 인쇄 창의 '매수'에서 정해요.";
    }
    foot.appendChild(btn("닫기", "", function(){ d.close(); }));
    if(cur) foot.appendChild(btn("지금 화면 문제만", "", function(){ var kd = KINDS[cur.kind]; d.close(); out(sheetHTML("🧩 " + kd.name, kd.how, [{cap: cur.P.n + "×" + cur.P.n, svg: kd.svg(cur.P, false)}], 1, false) + (o.ans ? sheetHTML(kd.name + " 정답", "", [{cap: cur.P.name || "정답", svg: kd.svg(cur.P, true)}], 6, true) : "")); }));
    var go = btn("🖨 만들어 인쇄", "primary", function(){ K.pref("pzp", o); go.disabled = true; build(o, function(i, n){ go.textContent = "만드는 중 " + i + "/" + n; }, function(html){ if(!d.open) return; d.close(); out(html); }); });
    foot.appendChild(go);
    d.addEventListener("close", function(){ d.remove(); }); draw(); d.showModal();
  }
  K.PRINT = {open: openPrint};
  K.NONO = {make: makeNono, solvable: fromSol, pics: PICS};

  /* ---------- ⬛ 네모네모로직 놀이 ---------- */
  K.css([
    ".nn{flex:1;min-width:0;height:100%;display:flex;gap:16px;padding:12px;align-items:center;justify-content:center}",
    ".nnb{flex:1;min-width:0;height:100%;max-width:900px;display:flex}",
    ".nnb svg{width:100%;height:100%;touch-action:none;user-select:none;cursor:pointer}",
    ".nns{display:flex;flex-direction:column;gap:10px;align-items:center;width:170px}",
    ".nns .seg{flex-direction:column;width:100%}",
    "@media (max-width:760px){.nn{flex-direction:column;height:auto;padding:6px}.nnb{width:100%;height:auto;flex:none}.nnb svg{height:auto;max-height:62vh}.nns{width:100%}.nns .seg{flex-direction:row;justify-content:center}}",
    "dialog.pzdlg{width:min(640px,94vw)}",
    ".pzr{display:flex;gap:10px;align-items:flex-start;margin-top:10px}.pzr .l{flex:none;width:52px;font-weight:800;font-size:13.5px;padding-top:7px}",
    ".pzo{display:flex;flex-wrap:wrap;gap:6px}",
    ".pzo button{font:inherit;font-size:13.5px;font-weight:700;border:1px solid var(--line);background:#fff;color:var(--ink);border-radius:999px;padding:6px 12px;cursor:pointer}",
    ".pzo button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:#fff}.pzo button:disabled{opacity:.3;cursor:default}",
    "dialog p.pzi{margin-top:12px;background:#fff8e1;border-radius:10px;padding:8px 12px;color:var(--ink)}",
    ".pzf{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:12px}"
  ].join("\n"));
  var NN = null;
  K.game({id: "nono", icon: "⬛", cat: "puzzle", name: "네모네모로직", desc: "가장자리 숫자만큼 칸을 칠해 숨은 그림을 찾아요. ★1~★5 · 인쇄도 돼요.", mount: function(el, ctl){
    var lv = K.pref("nnLv") || 1, mode = 1;
    var ls = h("select"); ls.setAttribute("aria-label", "난이도"); LV.forEach(function(n, i){ var x = h("option", "", "★" + (i + 1) + " " + n + " " + NSIZE[i] + "×" + NSIZE[i]); x.value = i + 1; ls.appendChild(x); }); ls.value = lv; ls.onchange = function(){ lv = +ls.value; K.pref("nnLv", lv); fresh(); };
    ctl.appendChild(ls); ctl.appendChild(btn("🖨 출력물", "", function(){ openPrint("nono", lv, NN && {kind: "nono", P: NN}); })); ctl.appendChild(btn("🔄 새 문제", "primary", fresh));
    var wrap = h("div", "nn"), board = h("div", "nnb"), side = h("div", "nns"), seg = h("div", "seg"), msg = h("div", "hint");
    [[1, "⬛ 칠하기"], [2, "✕ 빈칸 표시"]].forEach(function(m){ var b = h("button", "", m[1]); b.type = "button"; b.setAttribute("aria-pressed", String(m[0] === mode)); b.onclick = function(){ mode = m[0]; Array.prototype.forEach.call(seg.children, function(x){ x.setAttribute("aria-pressed", String(x === b)); }); }; seg.appendChild(b); });
    side.appendChild(seg); side.appendChild(btn("💡 한 칸 도움", "", hint)); side.appendChild(btn("↺ 다시", "", function(){ if(!NN) return; NN.cur = blank(NN.n); NN.done = false; draw(); })); side.appendChild(msg);
    wrap.appendChild(board); wrap.appendChild(side); el.appendChild(wrap);
    function blank(n){ return Array.from({length: n}, function(){ return new Array(n).fill(0); }); }
    function fresh(){ msg.textContent = "만드는 중…"; var mine = lv; setTimeout(function(){ var used = {}; if(NN) used[key(NN)] = 1; var P = makeNono(mine, used); if(!P){ msg.textContent = "다시 눌러 주세요"; return; } NN = P; NN.lv = mine; NN.cur = blank(P.n); NN.done = false; K.S.whoosh(); draw(); }, 20); }
    function draw(){ board.innerHTML = nonoSVG(NN, NN.cur); msg.textContent = NN.done ? "🎉 완성!" + (NN.name ? " " + NN.name : "") : "누르거나 끌어서 칠해요. 오른쪽 단추(마우스)는 ✕"; }
    function check(){ if(NN.done) return; var ok = NN.cur.every(function(row, r){ return clue(row.map(function(v){ return v === 1 ? 1 : 0; })).join() === NN.rows[r].join(); }) && NN.cols.every(function(cl, c){ return clue(NN.cur.map(function(x){ return x[c] === 1 ? 1 : 0; })).join() === cl.join(); }); if(ok){ NN.done = true; draw(); K.S.win(); K.fireworks(4); K.big("🎉 완성!", NN.name || NN.n + "×" + NN.n + " 네모네모로직", "#2e9d5b", 2200); } }
    var paint = null;
    function at(e){ var t = document.elementFromPoint(e.clientX, e.clientY); return t && board.contains(t) && t.dataset && t.dataset.r != null ? [+t.dataset.r, +t.dataset.c] : null; }
    function set(p){ if(NN.cur[p[0]][p[1]] === paint) return; NN.cur[p[0]][p[1]] = paint; K.S.click(); draw(); check(); }
    board.addEventListener("pointerdown", function(e){ if(!NN || NN.done) return; var p = at(e); if(!p) return; e.preventDefault(); if(e.target.releasePointerCapture) try{ e.target.releasePointerCapture(e.pointerId); }catch(x){} var m = e.button === 2 ? 2 : mode; paint = NN.cur[p[0]][p[1]] === m ? 0 : m; set(p); });
    board.addEventListener("contextmenu", function(e){ e.preventDefault(); });
    function move(e){ if(paint === null || !NN || NN.done) return; var p = at(e); if(p) set(p); }
    function up(){ paint = null; }
    document.addEventListener("pointermove", move); document.addEventListener("pointerup", up); document.addEventListener("pointercancel", up);
    function hint(){ if(!NN || NN.done) return; var list = []; NN.sol.forEach(function(row, r){ row.forEach(function(v, c){ if(NN.cur[r][c] !== (v ? 1 : 2) && !(v === 0 && NN.cur[r][c] === 0)) list.push([r, c]); }); }); if(!list.length) return; var x = K.pick(list); NN.cur[x[0]][x[1]] = NN.sol[x[0]][x[1]] ? 1 : 2; K.S.pop(); draw(); check(); }
    if(NN && NN.lv === lv) draw(); else fresh();
    return function(){ document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", up); document.removeEventListener("pointercancel", up); };
  }});
  /* 목록에서 스도쿠 바로 다음 자리에 */
  var me = K.games.pop(), at = K.games.map(function(g){ return g.id; }).indexOf("sudoku");
  K.games.splice(at + 1, 0, me);
})();
