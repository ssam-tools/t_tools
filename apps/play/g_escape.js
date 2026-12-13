/* 🔐 방탈출 (v2.186) — 행사 꾸러미 밖에서 따로 인쇄 · 난이도(계단식 ★1~5) · 학년 · 모둠별 다른 번호 · 풀이 재확인
   · 퍼즐 5개를 풀어 얻은 열쇠 숫자 5개 = 자물쇠 번호. 열쇠는 '풀이가 하나뿐인 퍼즐의 비어 있던 칸'에서만 읽어요.
   · 학년을 고르면 퍼즐 칸의 수가 정수·유리수·√ 로 바뀌므로 열쇠는 '쓰는 수 목록에서 몇 번째(1~9)'로 읽어요(퍼즐별 규칙은 keyOf).
   · 모든 퍼즐은 만든 뒤 selfCheck 로 다시 계산해 보고, 틀리면 그 퍼즐만 다시 만들어요(틀린 채로는 인쇄되지 않아요).
   · 같은 설정 + 같은 회차 번호 = 같은 문제·정답. 모둠이 여럿이면 회차를 1씩 올려 모둠마다 다른 세트를 만들어요.
   · 학생 정보는 저장하지 않아요. 이름·모둠은 종이에 손으로 적는 빈칸이에요. */
(function(){
  "use strict";
  if(!K.PRINT || !K.PRINT.sheet || !K.PRINT.kinds) return;
  var P0 = K.PRINT, KINDS = P0.kinds, h = K.h, btn = K.btn, pick = K.pick;
  var CIR = "①②③④⑤⑥⑦⑧";
  var RAMPS = [[1, 1, 2, 2, 2], [2, 2, 3, 3, 3], [3, 3, 4, 4, 4], [4, 4, 5, 5, 5]];   // 쉬움 · 보통 · 도전 · 최상 : 열쇠 ①~⑤ 의 ★
  var RNAME = ["쉬움", "보통", "도전", "최상"];
  var KEYKINDS = ["magic", "sudoku", "crypt", "ken", "pyramid"];

  function esc(s){ return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  function gradesOf(kd){ return !kd.grade ? [0] : kd.grades || [0, 1, 2, 3]; }
  function gradeFor(kind, g){
    var kd = KINDS[kind], al = gradesOf(kd);
    if(!kd.grade) return 0;
    if(g === "mix"){ var cand = al.filter(function(x){ return x; }); return cand.length ? pick(cand) : 0; }
    return al.indexOf(g) >= 0 ? g : al[al.length - 1];
  }
  function ord(r, c){ return "위에서 " + (r + 1) + "째 줄, 왼쪽에서 " + (c + 1) + "째 칸"; }
  var LISTASK = "의 수가 '쓰는 수' 목록(작은 것부터 왼쪽에서 오른쪽)에서 몇 번째인지";

  /* 열쇠 숫자 {d: 0~9, ask: 문장}: 풀이가 하나뿐인 퍼즐의 정답에서 비어 있던 칸을 읽습니다. */
  function keyOf(kind, P, g){
    var cells = [], r, c, x;
    if(kind === "sudoku" || kind === "ken"){
      for(r = 0; r < P.n; r++) for(c = 0; c < P.n; c++) if(!P.puz[r][c]) cells.push([r, c]);
      x = pick(cells);
      return {at: x, d: P.sol[x[0]][x[1]], ask: "다 채운 뒤 " + ord(x[0], x[1]) + (g ? LISTASK : "의 수")};
    }
    if(kind === "magic"){
      for(r = 0; r < 3; r++) for(c = 0; c < 3; c++) if(!P.given[r * 3 + c]) cells.push([r, c]);
      x = pick(cells);
      if(g) return {at: x, d: P.sq[x[0]][x[1]] % 10, ask: "다 채운 뒤 " + ord(x[0], x[1]) + "의 수가, 쓰는 수 9개를 작은 것부터 늘어놓을 때 몇 번째인지"};
      return {at: x, d: parseInt(P.ans(P.sq[x[0]][x[1]]), 10) % 10, ask: "다 채운 뒤 " + ord(x[0], x[1]) + "의 수(두 자리면 일의 자리)"};
    }
    if(kind === "crypt"){
      var ls = Object.keys(P.map).filter(function(L){ return P.hints.indexOf(L) < 0; }).sort(), L = pick(ls);
      return {at: L, d: P.map[L], ask: "글자 " + L + " 가 나타내는 수"};
    }
    for(r = 0; r < P.n; r++) for(c = 0; c <= r; c++) if(!P.given[r + "-" + c]) cells.push([r, c]);
    x = pick(cells);
    var v = P.val[x[0]][x[1]], at = "다 채운 뒤 위에서 " + (x[0] + 1) + "층 왼쪽에서 " + (x[1] + 1) + "째 칸의 ";
    if(g === 2) return {at: x, d: Math.abs(v[1]) % 10, ask: at + "상수항(음수면 절댓값)의 일의 자리"};
    if(g === 3) return {at: x, d: Math.abs(v[0]) % 10, ask: at + "수에서 √2 가 없는 부분(음수면 절댓값)의 일의 자리"};
    if(g === 1) return {at: x, d: Math.abs(v[0]) % 10, ask: at + "수(음수면 절댓값)의 일의 자리"};
    return {at: x, d: v[0] % 10, ask: at + "수(두 자리면 일의 자리)"};
  }

  /* 풀이 재확인: 만들어진 퍼즐의 정답을 처음부터 다시 계산해 봅니다. 맞으면 true */
  function latinOK(sol, n, box){
    var r, c, i, seen;
    for(r = 0; r < n; r++){ seen = {}; for(c = 0; c < n; c++) seen[sol[r][c]] = 1; if(Object.keys(seen).length !== n) return false; }
    for(c = 0; c < n; c++){ seen = {}; for(r = 0; r < n; r++) seen[sol[r][c]] = 1; if(Object.keys(seen).length !== n) return false; }
    if(box) for(r = 0; r < n; r += box[0]) for(c = 0; c < n; c += box[1]){ seen = {}; for(i = 0; i < n; i++) seen[sol[r + Math.floor(i / box[1])][c + i % box[1]]] = 1; if(Object.keys(seen).length !== n) return false; }
    return true;
  }
  function selfCheck(kind, P){
    var r, c, i;
    if(kind === "sudoku" || kind === "ken"){
      if(!latinOK(P.sol, P.n, P.cages ? null : P.box)) return false;
      for(r = 0; r < P.n; r++) for(c = 0; c < P.n; c++) if(P.puz[r][c] && P.puz[r][c] !== P.sol[r][c]) return false;
      if(P.cages && !P.g) return P.cages.every(function(cg){
        var v = cg.cells.map(function(x){ return P.sol[x[0]][x[1]]; });
        if(cg.op === "") return v[0] === cg.t;
        if(cg.op === "+") return v.reduce(function(a, b){ return a + b; }, 0) === cg.t;
        if(cg.op === "×") return v.reduce(function(a, b){ return a * b; }, 1) === cg.t;
        if(cg.op === "−") return Math.abs(v[0] - v[1]) === cg.t;
        return Math.max(v[0], v[1]) === cg.t * Math.min(v[0], v[1]);
      });
      return true;
    }
    if(kind === "magic"){
      var q = P.sq, S = q[0][0] + q[0][1] + q[0][2], seen = {};
      for(r = 0; r < 3; r++){ if(q[r][0] + q[r][1] + q[r][2] !== S || q[0][r] + q[1][r] + q[2][r] !== S) return false; for(c = 0; c < 3; c++) seen[q[r][c]] = 1; }
      return S === 15 && q[0][0] + q[1][1] + q[2][2] === S && q[0][2] + q[1][1] + q[2][0] === S && Object.keys(seen).length === 9;
    }
    if(kind === "crypt"){
      var used = {}, ks = Object.keys(P.map);
      for(i = 0; i < ks.length; i++){ var dg = P.map[ks[i]]; if(used[dg] || dg < 0 || dg > 9) return false; used[dg] = 1; }
      function num(w){ var t = 0; for(i = 0; i < w.length; i++) t = t * 10 + P.map[w[i]]; return t; }
      var words = P.ws.concat([P.res]);
      for(i = 0; i < words.length; i++) if(words[i].length > 1 && P.map[words[i][0]] === 0) return false;
      var a = P.ws.map(num), res = num(P.res);
      return P.op === "+" ? a.reduce(function(s, x){ return s + x; }, 0) === res : P.op === "−" ? a[0] - a[1] === res : a[0] * a[1] === res;
    }
    if(kind === "pyramid"){
      for(r = 0; r < P.n - 1; r++) for(c = 0; c <= r; c++){ var u = P.val[r][c], l = P.val[r + 1][c], m = P.val[r + 1][c + 1]; if(u[0] !== l[0] + m[0] || u[1] !== l[1] + m[1]) return false; }
      return true;
    }
    return true;
  }

  function lockSVG(code, n){
    n = n || 5; var cw = 22, W = 12 + n * cw, H = 44, s = '<svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid meet" font-family="sans-serif" font-weight="700">';
    for(var i = 0; i < n; i++){ var x = 6 + i * cw; s += '<rect x="' + x + '" y="18" width="18" height="20" fill="#fff" stroke="#000" stroke-width="1.2"/><text x="' + (x + 9) + '" y="13" font-size="6.5" text-anchor="middle">' + CIR[i] + "</text>"; if(code) s += '<text x="' + (x + 9) + '" y="33" font-size="14" text-anchor="middle">' + code[i] + "</text>"; }
    return s + "</svg>";
  }

  /* 한 세트(모둠 한 곳)의 문제 5개 + 자물쇠 */
  function oneSet(opt, base){
    var ramp = RAMPS[opt.ramp] || RAMPS[1], kinds = opt.kinds || KEYKINDS, G = K.mkrng(base * 1009 + 4242), items = [], answers = [], code = "";
    K.setSeed(G);
    try {
      kinds.forEach(function(kind, i){
        var kd = KINDS[kind], lv = ramp[i % ramp.length], g = gradeFor(kind, opt.grade), P = null, key = null;
        for(var t = 0; t < 14 && !P; t++){
          var Q = kd.make(lv, {}, g, true);
          if(Q && selfCheck(kind, Q)){ P = Q; key = keyOf(kind, Q, g); if(!(key.d >= 0 && key.d <= 9 && key.d === Math.floor(key.d))){ P = null; } }
        }
        if(!P) throw new Error("방탈출 퍼즐 만들기 실패 " + kind);
        code += key.d;
        var foot = "열쇠 " + CIR[i] + " = " + key.ask, extra = kd.foot ? kd.foot(P) : (P.syms ? "쓰는 수: " + P.syms.slice(1).join(" , ") : "");
        if(extra) foot = extra + " · " + foot;
        items.push({cap: "열쇠 " + CIR[i] + " · " + kd.name + " ★" + lv + (g ? " · 중" + g : ""), svg: kd.svg(P, false), foot: foot, lim: fitLim(kd.cap(lv))});
        answers.push({cap: "열쇠 " + CIR[i] + " = " + key.d + " · " + kd.name + " ★" + lv, svg: kd.svg(P, true), foot: key.ask,
          meta: {kind: kind, lv: lv, g: g, d: key.d, at: key.at, P: P}});
      });
    } finally { K.setSeed(null); }
    return {items: items, answers: answers, code: code};
  }

  /* 퍼즐 종류마다 '쪽당 최대 개수(cap)'가 있는데, 방탈출은 쪽당 6칸 틀에서 4까지 줄이지 않고 2쪽으로 넘어가는 것만 막아요(4 → 6 칸 틀로 시험해 글씨 확인). */
  function fitLim(c){ return c >= 4 ? 6 : c; }
  function allow(m){ return m >= 6 ? 6 : m >= 4 ? 4 : m >= 2 ? 2 : 1; }
  /* 퍼즐이 커지면 한 쪽에 들어가는 개수가 줄어요(퍼즐마다 cap). 쪽마다 칸 수는 가장 작은 cap 에 맞춰요. */
  function paginate(lims){
    var pages = [], cur = [], mn = 6;
    lims.forEach(function(lim, i){
      var m = Math.min(mn, lim);
      if(cur.length && cur.length + 1 > allow(m)){ pages.push({idx: cur, per: allow(mn)}); cur = []; m = lim; }
      cur.push(i); mn = m;
    });
    if(cur.length) pages.push({idx: cur, per: allow(mn)});
    return pages;
  }
  function limsOf(opt){
    var ramp = RAMPS[opt.ramp] || RAMPS[1], kinds = opt.kinds || KEYKINDS;
    return kinds.map(function(k, i){ return fitLim(KINDS[k].cap(ramp[i % ramp.length])); }).concat([6]);   // 마지막은 자물쇠 칸
  }
  function pageCount(opt){ var g = opt.groups || 1, n = paginate(limsOf(opt)).length * g; if(opt.ans){ n += Math.ceil(((opt.kinds || KEYKINDS).length + 1) / 6) * g + (g > 1 ? 1 : 0); } return n; }

  function make(opt){
    var groups = opt.groups || 1, base0 = opt.seed || K.ri(1000, 9999), cr = opt.credit ? P0.credit : "", qh = "", sets = [], codes = [];
    var how = "수학 도서관에 갇혔어요! 퍼즐 " + (opt.kinds || KEYKINDS).length + "개를 풀고 열쇠 숫자를 하나씩 얻어, 자물쇠 번호(" + (opt.kinds || KEYKINDS).length + "자리)로 문을 열고 탈출하세요. 모둠 친구들과 나눠 풀어도 좋아요.";
    for(var gi = 0; gi < groups; gi++){
      var base = (base0 + gi - 1) % 9999 + 1, S = oneSet(opt, base), title = "🔐 수학 방탈출" + (groups > 1 ? " · 모둠 " + (gi + 1) : "");
      sets.push({base: base, S: S}); codes.push(S.code);
      var all = S.items.concat([{cap: "🔐 자물쇠 번호", svg: lockSVG(null, S.items.length), foot: "열쇠 숫자를 ①~" + CIR[S.items.length - 1] + " 순서로 적어 선생님께 말해요!", lim: 6}]);
      var pgs = paginate(all.map(function(x){ return x.lim; }));
      pgs.forEach(function(pg, pi){
        qh += P0.sheet(title + (pgs.length > 1 ? " (" + (pi + 1) + "/" + pgs.length + ")" : ""), pi === 0 ? how : "", pg.idx.map(function(i){ return all[i]; }), pg.per, false,
          ["회차 " + base + "-E" + (pgs.length > 1 ? "-" + (pi + 1) : ""), cr]);
      });
    }
    var ah = "";
    if(opt.ans){
      if(groups > 1){
        var tb = '<table class="gt"><tr><th>모둠</th><th>회차 번호</th><th>자물쇠 번호</th><th>맞힌 시각</th></tr>';
        sets.forEach(function(s, i){ tb += "<tr><td>" + (i + 1) + "모둠</td><td>" + s.base + "-E</td><td><b>" + s.S.code + "</b></td><td></td></tr>"; });
        ah += '<section class="ps"><div class="ph"><b>🔐 방탈출 · 모둠별 자물쇠 번호표 (교사용)</b><span></span></div><p class="how">모둠마다 문제가 달라요. 학생이 말한 번호를 이 표와 맞춰 보세요. 풀이 과정은 다음 쪽부터 있어요.</p>' + tb + '</table><p class="pf"><span>회차 ' + base0 + "~" + sets[sets.length - 1].base + "</span><span>" + cr + "</span></p></section>";
      }
      sets.forEach(function(s, i){
        var ai = s.S.answers.concat([{cap: "🔐 자물쇠 번호 " + s.S.code, svg: lockSVG(s.S.code, s.S.items.length), foot: ""}]);
        for(var a = 0; a < ai.length; a += 6) ah += P0.sheet("🔐 방탈출 정답 · 자물쇠 번호 " + s.S.code + (groups > 1 ? " · 모둠 " + (i + 1) : ""), "", ai.slice(a, a + 6), 6, true, ["회차 " + s.base + "-E 정답", cr]);
      });
    }
    return {html: qh, ansHtml: ah, codes: codes, code: codes[0], sets: sets, pages: pageCount(opt)};
  }

  /* ---------- 화면: 🔐 방탈출 ---------- */
  function openEscape(){
    var o = K.pref("pzesc") || {};
    if(o.grade === undefined) o.grade = 0; if(o.ramp === undefined) o.ramp = 1; if(!o.groups) o.groups = 1; if(o.ans === undefined) o.ans = true; if(o.credit === undefined) o.credit = true;
    var seedTxt = "", d = h("dialog", "pzdlg"), f = h("div"); d.appendChild(f); document.body.appendChild(d);
    f.appendChild(h("h2", "", "🔐 수학 방탈출"));
    function row(label){ var r = h("div", "pzr"); r.appendChild(h("span", "l", label)); var b = h("div", "pzo"); r.appendChild(b); f.appendChild(r); return b; }
    var rg = row("학년"), rl = row("난이도"), rm = row("모둠"), ro = row("더하기"), info = h("p", "pzi"), ft = h("div", "pzf");
    f.appendChild(info); f.appendChild(ft);
    function chips(box, list, val, set){ box.innerHTML = ""; list.forEach(function(x){ var b = h("button", "", x[1]); b.type = "button"; b.setAttribute("aria-pressed", String(x[0] === val)); if(x[2]) b.title = x[2]; b.onclick = function(){ set(x[0]); draw(); }; box.appendChild(b); }); }
    function draw(){
      chips(rg, [[0, "기본"], [1, "중1"], [2, "중2"], [3, "중3"], ["mix", "🔀 섞어서"]], o.grade, function(v){ o.grade = v; });
      chips(rl, RNAME.map(function(n, i){ return [i, n, "열쇠 ①~⑤ ★" + RAMPS[i].join("·")]; }), o.ramp, function(v){ o.ramp = v; });
      chips(rm, [1, 4, 6, 8].map(function(n){ return [n, n === 1 ? "한 세트" : n + "모둠"]; }), o.groups, function(v){ o.groups = v; });
      ro.innerHTML = "";
      [["교사용 정답", "ans"], ["제작자 표기", "credit"]].forEach(function(t){ var b = h("button", "", (o[t[1]] ? "✓ " : "") + t[0]); b.type = "button"; b.setAttribute("aria-pressed", String(!!o[t[1]])); b.onclick = function(){ o[t[1]] = !o[t[1]]; draw(); }; ro.appendChild(b); });
      var opt = {ramp: o.ramp, groups: o.groups, ans: o.ans};
      info.textContent = (o.grade === 0 ? "기본 숫자" : o.grade === "mix" ? "중1~3 섞어서" : "중" + o.grade) + " · 열쇠 ①~⑤ ★" + RAMPS[o.ramp].join("·") + "으로 갈수록 어려워져요 · 모두 약 " + pageCount(opt) + "쪽" +
        (o.groups > 1 ? ". 모둠마다 문제와 자물쇠 번호가 달라요(교사용에 번호표)." : ". 모둠이 여럿이면 모둠 수를 골라 문제를 다르게 만드세요.") + " 회차 번호가 쪽마다 찍혀요.";
    }
    ft.appendChild(h("label", "pzs", "회차 번호 "));
    var si = h("input"); si.type = "text"; si.inputMode = "numeric"; si.maxLength = 4; si.placeholder = "자동"; si.setAttribute("aria-label", "회차 번호");
    si.oninput = function(){ si.value = si.value.replace(/\D/g, "").slice(0, 4); seedTxt = si.value; }; ft.lastChild.appendChild(si);
    ft.appendChild(btn("닫기", "", function(){ d.close(); }));
    var go = btn("🖨 만들어 인쇄", "primary", function(){
      K.pref("pzesc", o); go.disabled = true; go.textContent = "만드는 중…";
      setTimeout(function(){
        var r; try { r = make({grade: o.grade, ramp: o.ramp, groups: o.groups, ans: o.ans, credit: o.credit, seed: seedTxt ? Math.max(1, +seedTxt) : 0}); } catch(e){ go.disabled = false; go.textContent = "다시 눌러 주세요"; return; }
        if(!d.open) return; d.close(); P0.out(r.html + r.ansHtml);
      }, 30);
    });
    ft.appendChild(go);
    d.addEventListener("close", function(){ d.remove(); }); draw(); d.showModal();
  }

  P0.escape = {make: make, keyOf: keyOf, selfCheck: selfCheck, lockSVG: lockSVG, RAMPS: RAMPS, RNAME: RNAME, KEYKINDS: KEYKINDS, paginate: paginate, pageCount: pageCount, open: openEscape};
  P0.esc = openEscape;
})();
