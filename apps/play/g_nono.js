/* ⬛ 네모네모로직 + 🖨 퍼즐 출력물(스도쿠 · 계산 스도쿠 · 네모네모로직, 난이도 ★1~★5 · v2.118부터 다른 퍼즐 5종은 g_print2.js)
   · 정답은 모두 이름 있는 그림(g_nonopics.js)이고 힌트 한 줄이 붙습니다.
   · 네모네모로직은 '한 줄씩 따지기'만으로 끝까지 풀리는 문제만 냅니다(그래서 답이 하나이고 찍지 않아도 됩니다).
   · 출력물에는 학생 정보가 저장되지 않습니다(반·번호·이름은 종이에 손으로 적는 빈 칸). */
(function(){
  "use strict";
  var h = K.h, btn = K.btn, ri = K.ri;
  var LV = ["입문", "기초", "보통", "심화", "도전"];
  var NSIZE = [5, 8, 10, 12, 15];

  /* ---------- 네모네모로직 문제 고르기 (그림: g_nonopics.js) ---------- */
  var PICS = K.NPICS;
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
  function parse(x){ var P = fromSol(x[2].split("|").map(function(r){ return r.split("").map(function(ch){ return ch === "#" ? 1 : 0; }); }), x[0]); if(P) P.hint = x[1]; return P; }
  /* used: 이번에 이미 고른 그림은 빼고, 최근에 낸 것은 뒤로 미룸. 남은 그림이 없으면 null */
  function makeNono(lv, used, noMem){
    var n = NSIZE[lv - 1]; used = used || {};
    var seen = noMem ? {} : K.pref("nnSeen") || {}, old = seen[n] || [];
    var left = PICS[n].filter(function(x){ return !used[n + x[0]]; }); if(!left.length) return null;
    var other = left.filter(function(x){ return !used[x[0]]; }); if(other.length) left = other;   // 크기가 달라도 같은 그림은 한 번의 출력에서 되도록 피함
    var fresh = left.filter(function(x){ return old.indexOf(x[0]) < 0; }); if(!fresh.length){ old = []; fresh = left; }
    var x = K.pick(fresh); used[n + x[0]] = 1; used[x[0]] = 1; old.push(x[0]); if(!noMem){ seen[n] = old.slice(-(PICS[n].length - 1)); K.pref("nnSeen", seen); }
    return parse(x);
  }
  function pool(lv){ return PICS[NSIZE[lv - 1]].length; }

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
      if(v){ var lb = P.syms ? P.syms[v] : String(v), f0 = P.cages ? 10.5 : 12.5, fz = Math.min(f0, 17 / (0.62 * lb.length));
        s += '<text x="' + (x + U / 2) + '" y="' + (y + (P.cages ? 16 : 14.5)) + '" font-size="' + (+fz.toFixed(2)) + '" text-anchor="middle">' + lb + "</text>"; }
      if(P.cages){ var cg = P.cages[P.own[id]], f = cg.cells.slice().sort(function(a, b){ return a[0] - b[0] || a[1] - b[1]; })[0];
        if(f[0] === r && f[1] === c){ var lt = cg.ts != null ? cg.ts : String(cg.t); if(cg.ts != null && /.[+\u2212]/.test(lt)) lt = "(" + lt + ")"; lt += cg.op;
          s += '<text x="' + (x + 1.6) + '" y="' + (y + 6.4) + '" font-size="' + (+Math.min(5.8, 19 / (0.56 * lt.replace(/[()]/g, "").length + 0.7 * (lt.length - lt.replace(/[()]/g, "").length))).toFixed(2)) + '">' + lt + "</text>"; } }
    }
    if(thin) line(thin, false); line(thick, true);
    return s + "</svg>";
  }

  /* ---------- 🖨 학습지 만들기(퍼즐 출력물): 학년 · 난이도 ★ · 회차 번호 ---------- */
  var GR = [[0, "기본", "1~n 숫자"], [1, "중1", "정수"], [2, "중2", "유리수"], [3, "중3", "제곱근"]];
  function gname(g){ return g ? "중" + g : ""; }
  /* v2.118 퍼즐마다 고를 수 있는 학년 (grades 가 없으면 전부) · 퍼즐 묶음 탭 */
  function grades(kd){ return !kd.grade ? [] : kd.grades || [0, 1, 2, 3]; }
  var GROUPS = [["num", "🔢 숫자", ["ken"]], ["logic", "🧠 논리", ["sudoku", "nono"]], ["shape", "📐 도형", []]];
  var KICON = {sudoku: "🔲", ken: "➗", nono: "⬛"};
  function groupOf(k){ for(var i = 0; i < GROUPS.length; i++) if(GROUPS[i][2].indexOf(k) >= 0) return GROUPS[i][0]; return GROUPS[0][0]; }
  var KINDS = {
    sudoku: {name: "스도쿠", how: "가로줄·세로줄·굵은 칸마다 같은 수가 한 번씩 들어가요.", grade: true,
      spec: [[4, 1], [6, 1], [9, 1], [9, 2], [9, 3]],
      label: function(lv){ var s = this.spec[lv - 1]; return s[0] + "×" + s[0]; },
      cap: function(){ return 6; },
      make: function(lv, used, g, noMem, free){ var s = this.spec[lv - 1]; return K.SUDOKU.make(s[0], s[1], g, free && s[0] !== 4); },
      svg: sudokuSVG},
    ken: {name: "계산 스도쿠", how: "가로·세로에 같은 수가 한 번씩. 굵은 묶음의 수를 계산하면 왼쪽 위 수가 돼요(− ÷ 는 큰 수에서).", grade: true,
      spec: [3, 4, 4, 5, 6],
      label: function(lv){ var n = this.spec[lv - 1]; return n + "×" + n; },
      cap: function(lv){ return lv <= 3 ? 6 : lv === 4 ? 4 : 2; },
      make: function(lv, used, g){ var n = this.spec[lv - 1], P = null; for(var i = 0; i < 5 && !P; i++) P = K.SUDOKU.ken(n, g); return P; },
      svg: sudokuSVG},
    nono: {name: "네모네모로직", how: "숫자는 그 줄에서 이어서 칠할 칸 수예요. 숫자가 여럿이면 묶음 사이를 한 칸 이상 띄워요.", grade: false,
      label: function(lv){ return NSIZE[lv - 1] + "×" + NSIZE[lv - 1]; },
      cap: function(lv){ return lv === 1 ? 6 : lv <= 3 ? 4 : 2; },
      most: pool,
      make: function(lv, used, g, noMem){ return makeNono(lv, used, noMem); },
      svg: function(P, ans){ return nonoSVG(P, null, {answer: ans}); }}
  };
  /* 쪽 나누기: 쪽마다 난이도 목록. 'mix'는 고른 개수만큼 쉬운 것부터 담고, 큰 문제가 있는 쪽은 자동으로 적게 */
  function most(kd, lv, g){ return kd.most ? kd.most(lv, g) : 20; }
  function plan(o){
    var kd = KINDS[o.kind], list = [], pages = [], pg = [];
    if(o.lv !== "mix"){
      var per = Math.min(o.per, kd.cap(o.lv)), total = Math.min(per * o.pages, most(kd, o.lv, o.grade));
      for(var i = 0; i < total; i++) list.push(o.lv);
    } else o.mix.forEach(function(c, i){ for(var j = 0; j < Math.min(c, most(kd, i + 1, o.grade)); j++) list.push(i + 1); });
    list.forEach(function(l){ var lim = Math.min.apply(null, pg.concat(l).map(function(x){ return kd.cap(x); }).concat(o.per)); if(pg.length && pg.length + 1 > lim){ pages.push(pg); pg = []; } pg.push(l); });
    if(pg.length) pages.push(pg);
    return pages;
  }
  var GRID = {1: [1, 1], 2: [1, 2], 4: [2, 2], 6: [2, 3]};
  /* tag: 쪽 아래 한 줄(회차 번호 · 제작자). 학생 정보는 없고, 이름·반 칸은 빈칸으로 인쇄 */
  function sheetHTML(title, how, items, per, answer, tag){
    var g = GRID[per], hh = answer ? 247 : 230, ch = Math.floor(hh / g[1]) - 2;
    var s = '<section class="ps"><div class="ph"><b>' + title + "</b>" + (answer ? "" : "<span>___학년 ___반 ___번 이름 __________</span>") + "</div>" + (how ? '<p class="how">' + how + "</p>" : "") + '<div class="pgd" style="grid-template-columns:repeat(' + g[0] + ',1fr);grid-auto-rows:' + ch + 'mm">';
    items.forEach(function(it){ s += '<figure><figcaption>' + it.cap + "</figcaption>" + it.svg + (it.foot ? '<p class="ft">' + it.foot + "</p>" : "") + "</figure>"; });
    s += "</div>";
    if(tag) s += '<p class="pf"><span>' + tag[0] + "</span><span>" + (tag[1] || "") + "</span></p>";
    return s + "</section>";
  }
  var cssDone = false;
  function out(html){
    if(!cssDone){ cssDone = true; K.css("#pzprt{display:none}@media print{@page{size:A4 portrait;margin:10mm}html,body{height:auto!important;overflow:visible!important;display:block!important;background:#fff!important;padding:0!important;min-height:0!important}body>*:not(#pzprt){display:none!important}#pzprt{display:block!important;color:#000}#pzprt .ps{width:188mm;margin:0 auto;break-after:page;page-break-after:always;overflow:hidden}#pzprt .ps:last-child{break-after:auto;page-break-after:auto}#pzprt .ph{display:flex;justify-content:space-between;align-items:baseline;gap:6mm;border-bottom:2px solid #000;padding-bottom:2mm}#pzprt .ph b{font-size:15pt}#pzprt .ph span{font-size:10.5pt}#pzprt .how{font-size:9.5pt;margin:2mm 0}#pzprt .pgd{display:grid;gap:2mm 6mm;margin-top:2mm}#pzprt figure{margin:0;display:flex;flex-direction:column;min-width:0;min-height:0}#pzprt figcaption{font-size:9.5pt;font-weight:700;text-align:center;margin-bottom:1mm}#pzprt .ft{font-size:9pt;text-align:center;margin:1mm 0 0}#pzprt .pf{display:flex;justify-content:space-between;font-size:8pt;margin:1.5mm 0 0;color:#222}#pzprt svg{flex:1;min-height:0;width:100%;height:100%;-webkit-print-color-adjust:exact;print-color-adjust:exact}}"); }
    var p = document.getElementById("pzprt"); if(!p){ p = h("div"); p.id = "pzprt"; document.body.appendChild(p); }
    p.innerHTML = html; setTimeout(function(){ window.print(); }, 60);
  }
  function figure(kind, P, cap, o){
    var f = {cap: cap, svg: KINDS[kind].svg(P, false)};
    if(KINDS[kind].foot) f.foot = KINDS[kind].foot(P, o);
    else if(kind === "nono") f.foot = (o.hint ? "힌트: " + P.hint + " · " : "") + "내가 찾은 그림: ________";
    else if(P.syms) f.foot = "쓰는 수: " + P.syms.slice(1).join(" , ");
    return f;
  }
  var CREDIT = "jidangmath가 Claude와 함께 제작";
  /* 회차 번호(1~9999): 같은 설정·같은 번호면 같은 문제·같은 정답. 쪽마다 번호-쪽 으로 인쇄 */
  function build(o, progress, done){
    var kd = KINDS[o.kind]; if(kd.grade && o.grade !== "mix" && grades(kd).indexOf(o.grade) < 0) o.grade = grades(kd).slice(-1)[0];
    var plans = plan(o), pages = [], answers = [], used = {}, no = 0, i = 0, base = o.seed || K.ri(1000, 9999), cr = o.credit ? CREDIT : "";
    (function next(){
      if(i >= plans.length){
        var html = pages.join("");
        if(o.ans) for(var a = 0, ap = kd.ansPer || 6; a < answers.length; a += ap) html += sheetHTML((o.preAns || "") + kd.name + " 정답" + (kd.grade && o.grade ? " · " + (o.grade === "mix" ? "중1~3" : gname(o.grade)) : ""), "", answers.slice(a, a + ap), ap, true, ["회차 " + base + " 정답 " + (a / ap + 1), cr]);
        return done(html, base);
      }
      progress(i + 1, plans.length);
      setTimeout(function(){
        var items = [], lvs = plans[i];
        K.setSeed(K.mkrng(base * 1009 + i * 7919 + 17));
        try {
          lvs.forEach(function(lv){
            var g = !kd.grade ? 0 : o.grade === "mix" ? K.pick(grades(kd).filter(function(x){ return x; })) : o.grade, P = kd.make(lv, used, g, true, o.free); if(!P) return; no++;
            items.push(figure(o.kind, P, no + "번 · " + "★★★★★".slice(0, lv) + " " + LV[lv - 1] + " (" + kd.label(lv) + ")" + (P.g ? " · " + gname(P.g) : "") + (P.free ? " · 일반 판" : ""), o));
            answers.push({cap: no + "번" + (P.name ? " · 정답: " + P.name : "") + (kd.ansCap ? " · " + kd.ansCap(P) : ""), svg: kd.svg(P, true)});
          });
        } finally { K.setSeed(null); }
        var per = lvs.length === 3 ? 4 : lvs.length === 5 ? 6 : lvs.length;
        if(o.lv !== "mix") per = Math.min(o.per, kd.cap(o.lv));
        var gt = kd.grade && o.grade ? " · " + (o.grade === "mix" ? "중1~3" : gname(o.grade)) : "";
        pages.push(sheetHTML((o.pre || "🧩 ") + kd.name + gt, ((kd.hows && kd.hows[o.grade]) || kd.how) + (o.howAdd || ""), items, per, false, ["회차 " + base + "-" + (i + 1), cr])); i++; next();
      }, 30);
    })();
  }
  /* cur: {P} 지금 화면의 문제 (있으면 '이 문제만' 단추) */
  function openPrint(kind, lv, cur, free){
    var o = K.pref("pzp") || {per: 2, pages: 1, ans: true};
    if(!o.mix) o.mix = [2, 0, 2, 0, 1]; if(o.hint === undefined) o.hint = true; if(o.credit === undefined) o.credit = true; if(o.grade === undefined) o.grade = 0; if(free !== undefined) o.free = free;
    o.kind = kind || o.kind || "sudoku"; o.lv = lv || o.lv || 2; if(!KINDS[o.kind]) o.kind = "sudoku";
    var seedTxt = "";
    var d = h("dialog", "pzdlg"), f = h("div"); d.appendChild(f); document.body.appendChild(d);
    f.appendChild(h("h2", "", "🖨 학습지 만들기"));
    function row(label){ var r = h("div", "pzr"); r.appendChild(h("span", "l", label)); var b = h("div", "pzo"); r.appendChild(b); f.appendChild(r); return b; }
    var rk = row("퍼즐"), rg = row("학년"), rl = row("난이도"), rm = row("문제 수"), ramt = row("분량"), rp = h("div", "pzo"), rn = h("div", "pzo"), ro = row("더하기"), info = h("p", "pzi"), foot = h("div", "pzf");
    ramt.appendChild(rp); ramt.appendChild(rn);
    f.appendChild(info); f.appendChild(foot);
    function chips(box, list, val, set){ box.innerHTML = ""; list.forEach(function(x){ var b = h("button", "", x[1]); b.type = "button"; b.setAttribute("aria-pressed", String(x[0] === val)); if(x[2]) b.disabled = true; if(x[3]) b.title = x[3]; b.onclick = function(){ set(x[0]); draw(); }; box.appendChild(b); }); }
    function tog(box, label, val, set){ var b = h("button", "", (val ? "✓ " : "") + label); b.type = "button"; b.setAttribute("aria-pressed", String(!!val)); b.onclick = function(){ set(!val); draw(); }; box.appendChild(b); }
    function counters(kd){
      rm.innerHTML = "";
      LV.forEach(function(nm, i){
        var max = Math.min(12, most(kd, i + 1, o.grade)); if(o.mix[i] > max) o.mix[i] = max;
        var box = h("div", "pzc" + (o.mix[i] ? " on" : "")); box.appendChild(h("span", "", "★" + (i + 1) + " " + nm)); box.appendChild(h("small", "", kd.label(i + 1)));
        var line = h("div"), m = h("button", "", "−"), p = h("button", "", "+"); m.type = p.type = "button"; m.disabled = o.mix[i] <= 0; p.disabled = o.mix[i] >= max; m.setAttribute("aria-label", nm + " 줄이기"); p.setAttribute("aria-label", nm + " 늘리기");
        m.onclick = function(){ o.mix[i]--; draw(); }; p.onclick = function(){ o.mix[i]++; draw(); };
        line.appendChild(m); line.appendChild(h("b", "", String(o.mix[i]))); line.appendChild(p); box.appendChild(line); rm.appendChild(box);
      });
    }
    function draw(){
      var kd = KINDS[o.kind], mix = o.lv === "mix", cap = mix ? 6 : kd.cap(o.lv);
      var per = Math.min(o.per, cap);
      var al = grades(kd), alN = al.filter(function(x){ return x; });
      if(kd.grade && (o.grade === "mix" ? alN.length < 2 : al.indexOf(o.grade) < 0)) o.grade = al[al.length - 1];
      rk.innerHTML = ""; var tabs = h("div", "pzt"), kc = h("div", "pzo"), grp = groupOf(o.kind); rk.appendChild(tabs); rk.appendChild(kc);
      GROUPS.forEach(function(G){ if(!G[2].length) return; var b = h("button", "", G[1]); b.type = "button"; b.setAttribute("aria-pressed", String(G[0] === grp)); b.onclick = function(){ if(G[0] !== grp){ o.kind = G[2][0]; draw(); } }; tabs.appendChild(b); });
      GROUPS.filter(function(G){ return G[0] === grp; })[0][2].forEach(function(k){ var b = h("button", "", KICON[k] + " " + KINDS[k].name); b.type = "button"; b.setAttribute("aria-pressed", String(k === o.kind)); b.onclick = function(){ o.kind = k; draw(); }; kc.appendChild(b); });
      chips(rg, GR.map(function(x){ return [x[0], x[0] ? x[1] + " " + x[2] : x[1], al.indexOf(x[0]) < 0, x[2]]; }).concat([["mix", "🔀 섞어서", alN.length < 2, "중1~중3 문제를 섞어요"]]), kd.grade ? o.grade : -1, function(v){ o.grade = v; });
      chips(rl, LV.map(function(n, i){ return [i + 1, "★" + (i + 1) + " " + n]; }).concat([["mix", "🔀 섞어서"]]), o.lv, function(v){ o.lv = v; });
      rm.parentNode.hidden = !mix; rn.hidden = mix; if(mix) counters(kd);
      chips(rp, [1, 2, 4, 6].map(function(n){ return [n, n + "문제", n > cap]; }), per, function(v){ o.per = v; });
      chips(rn, [1, 2, 3, 5, 10].map(function(n){ return [n, n + "장"]; }), o.pages, function(v){ o.pages = v; });
      ro.innerHTML = ""; tog(ro, "정답지", o.ans, function(v){ o.ans = v; });
      if(o.kind === "sudoku" && o.lv !== 1) tog(ro, "일반 판", o.free, function(v){ o.free = v; });
      if(o.kind === "nono") tog(ro, "힌트", o.hint, function(v){ o.hint = v; });
      tog(ro, "제작자 표기", o.credit, function(v){ o.credit = v; });
      var pl = plan(o), total = 0; pl.forEach(function(p){ total += p.length; });
      var short = !mix && total < Math.min(o.per, cap) * o.pages;
      var gtxt = !kd.grade ? "학년 구분 없음" : o.grade === "mix" && alN.length < 3 ? alN.map(gname).join("·") + " 섞어서" : o.grade === "mix" ? "중1~3 섞어서" : o.grade ? gname(o.grade) + " " + GR[o.grade][2] : "기본 숫자";
      info.textContent = !total ? "난이도별 + 단추로 문제 수를 골라 주세요." : gtxt + " · " + (mix ? "★ 섞어서" : "★" + o.lv + " " + LV[o.lv - 1] + " " + kd.label(o.lv)) + " · 문제지 " + pl.length + "장 · " + total + "문제" + (o.ans ? " + 정답지 " + Math.ceil(total / 6) + "장" : "") + (short ? " (이 난이도 그림은 " + total + "개까지)" : "") + ". 쪽마다 회차 번호가 찍혀요.";
      go.disabled = !total;
    }
    foot.appendChild(h("label", "pzs", "회차 번호 "));
    var si = h("input"); si.type = "text"; si.inputMode = "numeric"; si.maxLength = 4; si.placeholder = "자동"; si.title = "같은 설정에 같은 번호(1~9999)를 넣으면 같은 문제·정답이 나와요"; si.setAttribute("aria-label", "회차 번호");
    si.oninput = function(){ si.value = si.value.replace(/\D/g, "").slice(0, 4); seedTxt = si.value; };
    foot.lastChild.appendChild(si);
    foot.appendChild(btn("닫기", "", function(){ d.close(); }));
    if(cur) foot.appendChild(btn("지금 화면 문제만", "", function(){ var kd = KINDS[cur.kind]; d.close(); out(sheetHTML("🧩 " + kd.name, kd.how, [figure(cur.kind, cur.P, cur.P.n + "×" + cur.P.n, o)], 1, false, ["", o.credit ? CREDIT : ""]) + (o.ans ? sheetHTML(kd.name + " 정답", "", [{cap: cur.P.name ? "정답: " + cur.P.name : "정답", svg: kd.svg(cur.P, true)}], 6, true, ["", o.credit ? CREDIT : ""]) : "")); }));
    var go = btn("🖨 만들어 인쇄", "primary", function(){ var so = {}, k; for(k in o) so[k] = o[k]; K.pref("pzp", so); var oo = {}; for(k in o) oo[k] = o[k]; oo.seed = seedTxt ? Math.max(1, +seedTxt) : 0; go.disabled = true; build(oo, function(i, n){ go.textContent = "만드는 중 " + i + "/" + n; }, function(html){ if(!d.open) return; d.close(); out(html); }); });
    foot.appendChild(go);
    if(K.PRINT.write) foot.insertBefore(btn("✍️ 글씨 연습", "", function(){ var so = {}, k; for(k in o) so[k] = o[k]; K.pref("pzp", so); d.close(); K.PRINT.write(); }), foot.firstChild.nextSibling);
    if(K.PRINT.esc) foot.insertBefore(btn("🔐 방탈출·묶음", "", function(){ var so = {}, k; for(k in o) so[k] = o[k]; K.pref("pzp", so); d.close(); K.PRINT.esc(); }), foot.firstChild.nextSibling);
    if(K.PRINT.event) foot.insertBefore(btn("📦 행사 꾸러미", "", function(){ var so = {}, k; for(k in o) so[k] = o[k]; K.pref("pzp", so); d.close(); K.PRINT.event(); }), foot.firstChild.nextSibling);
    d.addEventListener("close", function(){ d.remove(); }); draw(); d.showModal();
  }
  K.PRINT = {open: openPrint, build: build, plan: plan, kinds: KINDS, out: out, groups: GROUPS, icons: KICON, sheet: sheetHTML, figure: figure, credit: CREDIT, gname: gname, LV: LV};   // 다른 파일(g_print2·3)이 종류·묶음을 더함

  K.NONO = {make: makeNono, solvable: fromSol, pics: PICS};

  /* ---------- ⬛ 네모네모로직 놀이 ---------- */
  K.css([
    ".nn{flex:1;min-width:0;height:100%;display:flex;gap:16px;padding:12px;align-items:center;justify-content:center}",
    ".nnb{flex:1;min-width:0;height:100%;max-width:900px;display:flex}",
    ".nnb svg{width:100%;height:100%;touch-action:none;user-select:none;cursor:pointer}",
    ".nns{display:flex;flex-direction:column;gap:10px;align-items:center;width:170px}",
    ".nns .seg{flex-direction:column;width:100%}",
    ".nnh{display:block;font-size:15px;color:var(--ink);background:#fff8e1;border-radius:10px;padding:6px 10px;margin-bottom:6px}",
    "@media (max-width:760px){.nn{flex-direction:column;height:auto;padding:6px}.nnb{width:100%;height:auto;flex:none}.nnb svg{height:auto;max-height:62vh}.nns{width:100%}.nns .seg{flex-direction:row;justify-content:center}}",
    "dialog.pzdlg{width:min(660px,94vw);max-height:96vh;padding:16px 20px}",
    ".pzr[hidden],.pzo[hidden]{display:none}",
    ".pzo:has(>.pzo){gap:6px 14px}.pzo .pzo{gap:6px}",
    ".pzs{margin-right:auto;font-size:13px;font-weight:800;display:flex;align-items:center;gap:6px;white-space:nowrap}dialog .pzs input{width:72px!important;flex:none;font:inherit;font-size:14px;font-weight:700;padding:5px 8px;border:1px solid var(--line);border-radius:10px;text-align:center}",
    ".pzc{border:1px solid var(--line);border-radius:12px;padding:4px 6px;text-align:center;min-width:88px;font-size:12.5px;font-weight:800}.pzc.on{border-color:var(--accent);background:#eef5fd}.pzc small{display:block;font-size:11px;color:var(--sub)}.pzc div{display:flex;gap:6px;justify-content:center;align-items:center;margin-top:2px}.pzc b{min-width:18px;font-size:16px}",
    ".pzo .pzc button{width:28px;height:26px;padding:0;border-radius:8px;font-size:15px}",
    "@media (max-width:480px){dialog.pzdlg{padding:12px 14px}.pzr{margin-top:7px!important;gap:6px}.pzr .l{width:44px}.pzo button{padding:5px 9px!important;font-size:13px!important}.pzo{gap:5px}.pzt button{padding:3px 7px 4px!important}}",
    "@media (max-height:760px){.pzr{margin-top:6px!important}.pzo button{padding:4px 11px}dialog p.pzi{margin-top:8px}}",
    ".pzr{display:flex;gap:10px;align-items:flex-start;margin-top:10px}.pzr .l{flex:none;width:52px;font-weight:800;font-size:13.5px;padding-top:7px}",
    ".pzo{display:flex;flex-wrap:wrap;gap:6px}",
    ".pzt{display:flex;gap:2px;margin-bottom:6px;border-bottom:2px solid var(--line);width:100%}.pzo .pzt button{font:inherit;font-size:13px;font-weight:800;border:0;background:none;color:var(--sub);border-radius:0;padding:4px 10px 5px;margin-bottom:-2px;border-bottom:3px solid transparent;cursor:pointer}.pzo .pzt button[aria-pressed=true]{background:none;color:var(--accent);border-color:transparent;border-bottom-color:var(--accent)}",
    ".pzr>.pzo:has(>.pzt){flex-direction:column;flex-wrap:nowrap;gap:0;flex:1;min-width:0}",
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
    function fresh(){ msg.textContent = "만드는 중…"; var mine = lv; setTimeout(function(){ var used = {}; if(NN) used[NN.n + NN.name] = 1; var P = makeNono(mine, used); if(!P){ msg.textContent = "다시 눌러 주세요"; return; } NN = P; NN.lv = mine; NN.cur = blank(P.n); NN.done = false; K.S.whoosh(); draw(); }, 20); }
    function draw(){ board.innerHTML = nonoSVG(NN, NN.cur); msg.innerHTML = ""; msg.appendChild(h("b", "nnh", NN.done ? "🎉 정답: " + NN.name : "💭 힌트: " + NN.hint)); msg.appendChild(h("div", "", NN.done ? "새 문제에 도전해 봐요!" : "누르거나 끌어서 칠해요. 오른쪽 단추(마우스)는 ✕")); }
    function check(){ if(NN.done) return; var ok = NN.cur.every(function(row, r){ return clue(row.map(function(v){ return v === 1 ? 1 : 0; })).join() === NN.rows[r].join(); }) && NN.cols.every(function(cl, c){ return clue(NN.cur.map(function(x){ return x[c] === 1 ? 1 : 0; })).join() === cl.join(); }); if(ok){ NN.done = true; draw(); K.S.win(); K.fireworks(4); K.big("🎉 " + NN.name + "!", NN.n + "×" + NN.n + " 네모네모로직 완성", "#2e9d5b", 2200); } }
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
