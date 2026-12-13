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
    if(kind === "kakuro"){
      for(r = 0; r < P.n; r++) for(c = 0; c < P.n; c++) if(P.fix[r * P.n + c] == null) cells.push([r, c]);
      x = pick(cells);
      return {at: x, d: Math.abs(P.sol[x[0]][x[1]]), ask: "다 채운 뒤 " + ord(x[0], x[1]) + "의 수" + (g ? "(음수이면 절댓값)" : "")};
    }
    if(kind === "maze") return {at: null, d: P.path.length % 10, ask: "길이 지나는 칸의 수(출발·도착 칸 포함, 두 자리면 일의 자리)"};
    if(kind === "nono"){
      for(r = 0; r < P.n; r++){ var f0 = P.sol[r].indexOf(1); if(f0 >= 0) cells.push([r, f0]); }
      x = pick(cells);
      return {at: x, d: (x[1] + 1) % 10, ask: "그림이 나타난 뒤 위에서 " + (x[0] + 1) + "째 줄에서 맨 왼쪽으로 칠한 칸이 왼쪽에서 몇 번째 칸인지(두 자리면 일의 자리)"};
    }
    for(r = 0; r < P.n; r++) for(c = 0; c <= r; c++) if(!P.given[r + "-" + c]) cells.push([r, c]);
    x = pick(cells);
    var v = P.val[x[0]][x[1]], at = "다 채운 뒤 위에서 " + (x[0] + 1) + "층 왼쪽에서 " + (x[1] + 1) + "째 칸의 ";
    if(g === 2) return {at: x, d: Math.abs(v[1]) % 10, ask: at + "상수항(음수면 절댓값)의 일의 자리"};
    if(g === 3) return {at: x, d: Math.abs(v[0]) % 10, ask: at + "수에서 √2 가 없는 부분(음수면 절댓값)의 일의 자리"};
    if(g === 1) return {at: x, d: Math.abs(v[0]) % 10, ask: at + "수(음수면 절댓값)의 일의 자리"};
    return {at: x, d: v[0] % 10, ask: at + "수(두 자리면 일의 자리)"};
  }

  /* 이야기 꾸밈(문제는 같고 글만 바뀜) */
  var THEMES = [
    {name: "📚 수학 도서관", story: "수학 도서관에 갇혔어요!", door: "자물쇠 번호", end: "문을 열고 탈출하세요."},
    {name: "🚀 우주선", story: "우주선 출입문이 고장 났어요!", door: "비밀번호", end: "출입문을 열고 탈출하세요."},
    {name: "🏝 보물섬", story: "보물섬에서 잠긴 보물 상자를 찾았어요!", door: "상자 자물쇠 번호", end: "상자를 열고 보물을 찾으세요."}
  ];
  /* 마지막 문: 자물쇠 번호를 열쇠 그대로 쓰지 않고 한 번 더 계산해요(칸마다 규칙). 난이도가 오르면 규칙이 다양해져요. */
  function lastRules(n, ramp, G){
    var T = ramp <= 0 ? ["id", "sum"] : ramp === 1 ? ["id", "sum", "diff"] : ["id", "sum", "diff", "prod"], out = [];
    for(var j = 0; j < n; j++){
      var t = T[Math.floor(G() * T.length)], a = Math.floor(G() * n), b = (a + 1 + Math.floor(G() * (n - 1))) % n;
      out.push(t === "id" ? {t: "id", a: j} : {t: t, a: a, b: b});
    }
    return out;
  }
  function applyRules(rules, keys){
    return rules.map(function(r){
      return r.t === "id" ? keys[r.a] : r.t === "sum" ? (keys[r.a] + keys[r.b]) % 10 : r.t === "diff" ? Math.abs(keys[r.a] - keys[r.b]) : (keys[r.a] * keys[r.b]) % 10;
    });
  }
  function ruleText(r, j){
    var q = function(i){ return "열쇠 " + CIR[i]; };
    return CIR[j] + "칸 = " + (r.t === "id" ? q(r.a) : r.t === "sum" ? q(r.a) + " + " + q(r.b) + "(일의 자리)" : r.t === "diff" ? q(r.a) + " − " + q(r.b) + "(큰 수에서 작은 수를 빼요)" : q(r.a) + " × " + q(r.b) + "(일의 자리)");
  }
  /* 힌트 카드: 열쇠 칸이 아닌 다른 빈칸을 하나씩 알려 줘요(막힌 모둠에게 잘라서 주기). {txt} 배열 */
  function hintsOf(kind, P, g, key, num){
    var out = [], cells = [], r, c, k, lab;
    function pickCells(list, n){ var a = K.shuffle(list.slice()); return a.slice(0, n); }
    if(kind === "sudoku" || kind === "ken"){
      for(r = 0; r < P.n; r++) for(c = 0; c < P.n; c++) if(!P.puz[r][c] && !(r === key.at[0] && c === key.at[1])) cells.push([r, c]);
      pickCells(cells, 2).forEach(function(x){ var v = P.sol[x[0]][x[1]]; out.push({txt: ord(x[0], x[1]) + "의 수는 " + (P.syms ? P.syms[v] : v) + " 이에요.", r: x[0], c: x[1], v: v}); });
    } else if(kind === "magic"){
      for(r = 0; r < 3; r++) for(c = 0; c < 3; c++) if(!P.given[r * 3 + c] && !(r === key.at[0] && c === key.at[1])) cells.push([r, c]);
      pickCells(cells, 2).forEach(function(x){ var v = P.sq[x[0]][x[1]]; out.push({txt: ord(x[0], x[1]) + "의 수는 " + P.ans(v) + " 이에요.", r: x[0], c: x[1], v: v}); });
    } else if(kind === "crypt"){
      var ls = Object.keys(P.map).filter(function(L){ return P.hints.indexOf(L) < 0 && L !== key.at; }).sort();
      pickCells(ls, 2).forEach(function(L){ out.push({txt: "글자 " + L + " 는 " + P.map[L] + " 이에요.", L: L, v: P.map[L]}); });
    } else if(kind === "pyramid"){
      for(r = 0; r < P.n; r++) for(c = 0; c <= r; c++) if(!P.given[r + "-" + c] && !(r === key.at[0] && c === key.at[1])) cells.push([r, c]);
      pickCells(cells, 2).forEach(function(x){ out.push({txt: "위에서 " + (x[0] + 1) + "층 왼쪽에서 " + (x[1] + 1) + "째 칸의 수는 " + P.str(P.val[x[0]][x[1]]) + " 이에요.", r: x[0], c: x[1], v: P.val[x[0]][x[1]]}); });
    } else if(kind === "kakuro"){
      for(r = 0; r < P.n; r++) for(c = 0; c < P.n; c++) if(P.fix[r * P.n + c] == null && !(r === key.at[0] && c === key.at[1])) cells.push([r, c]);
      pickCells(cells, 2).forEach(function(x){ var v = P.sol[x[0]][x[1]]; out.push({txt: ord(x[0], x[1]) + "의 수는 " + (v < 0 ? "−" + (-v) : v) + " 이에요.", r: x[0], c: x[1], v: v}); });
    } else if(kind === "maze"){
      var dir = function(a, b){ return b === a + 1 ? "오른쪽" : b === a - 1 ? "왼쪽" : b > a ? "아래" : "위"; }, L2 = P.path.length;
      out.push({txt: "출발 칸 다음 칸은 출발 칸의 " + dir(P.path[0], P.path[1]) + "에 있어요.", v: P.path[1]});
      out.push({txt: "도착 칸 바로 앞 칸은 도착 칸의 " + dir(P.path[L2 - 1], P.path[L2 - 2]) + "에 있어요.", v: P.path[L2 - 2]});
    } else if(kind === "nono"){
      var rows = []; for(r = 0; r < P.n; r++) if(P.sol[r].indexOf(1) >= 0 && r !== key.at[0]) rows.push(r);
      pickCells(rows, 2).forEach(function(r2){ out.push({txt: "위에서 " + (r2 + 1) + "째 줄에서 맨 왼쪽으로 칠한 칸은 왼쪽에서 " + (P.sol[r2].indexOf(1) + 1) + "째 칸이에요.", r: r2, v: P.sol[r2].indexOf(1)}); });
    }
    return out;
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
    if(kind === "kakuro"){
      for(r = 0; r < P.n; r++){
        var rs = 0, cs = 0, ru = {}, cu = {};
        for(c = 0; c < P.n; c++){ rs += P.sol[r][c]; cs += P.sol[c][r]; ru[P.sol[r][c]] = 1; cu[P.sol[c][r]] = 1; }
        if(rs !== P.rs[r] || cs !== P.cs[r] || Object.keys(ru).length !== P.n || Object.keys(cu).length !== P.n) return false;
      }
      return Object.keys(P.fix).every(function(id){ return P.sol[Math.floor(id / P.n)][id % P.n] === P.fix[id]; });
    }
    if(kind === "maze"){
      var last = P.w * P.h - 1;
      if(P.path[0] !== 0 || P.path[P.path.length - 1] !== last) return false;
      for(i = 0; i < P.path.length; i++){ if(!P.on[P.path[i]]) return false; if(i && Math.abs(P.path[i] - P.path[i - 1]) !== 1 && Math.abs(P.path[i] - P.path[i - 1]) !== P.w) return false; }
      return true;
    }
    if(kind === "nono"){
      var runs = function(a){ var o = [], k = 0; a.forEach(function(v){ if(v === 1) k++; else if(k){ o.push(k); k = 0; } }); if(k) o.push(k); return o.length ? o : [0]; };
      for(r = 0; r < P.n; r++){ if(runs(P.sol[r]).join() !== P.rows[r].join() || runs(P.sol.map(function(q){ return q[r]; })).join() !== P.cols[r].join()) return false; }
      return true;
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

  /* 한 세트(모둠 한 곳): 퍼즐들 + (방탈출이면) 열쇠·자물쇠. 별(★)은 퍼즐 순서대로 계단식(ramp 5칸을 퍼즐 수에 맞춰 늘림) */
  function starOf(ramp, i, N){ return ramp[Math.min(4, Math.floor(i * 5 / N))]; }
  function plan(opt){
    var kinds = opt.kinds || KEYKINDS, list = [], per = opt.mode === "pack" ? Math.max(1, opt.per || 1) : 1;
    kinds.forEach(function(k){ for(var j = 0; j < per; j++) list.push(k); });
    return list;
  }
  function gradeEsc(kind, g){ return kind === "kakuro" && g === "mix" ? pick([0, 1]) : gradeFor(kind, g); }
  /* 퍼즐이 커지면 한 쪽에 들어가는 개수가 줄어요(퍼즐마다 cap). 방탈출의 기본 5종은 쪽당 6칸 틀에서 4까지 줄이지 않고 2쪽으로 넘어가는 것만 막아요(글씨는 PDF로 확인). */
  var BIG = {magic: 1, sudoku: 1, crypt: 1, ken: 1, pyramid: 1};
  function lim(kind, c){ return BIG[kind] && c >= 4 ? 6 : c; }
  function oneSet(opt, base){
    var ramp = RAMPS[opt.ramp] || RAMPS[1], list = plan(opt), N = list.length, pack = opt.mode === "pack", G = K.mkrng(base * 1009 + 4242), items = [], answers = [], code = "", used = {}, hints = [], rule = null, keyDigits = null;
    K.setSeed(G);
    try {
      list.forEach(function(kind, i){
        var kd = KINDS[kind], lv = starOf(ramp, i, N), g = gradeEsc(kind, opt.grade), P = null, key = null;
        for(var t = 0; t < 14 && !P; t++){
          var Q = kd.make(lv, used, g, true);
          if(Q && selfCheck(kind, Q)){ P = Q; if(!pack){ key = keyOf(kind, Q, g); if(!(key.d >= 0 && key.d <= 9 && key.d === Math.floor(key.d))) P = null; } }
        }
        if(!P) throw new Error("퍼즐 만들기 실패 " + kind);
        if(pack){
          var fg = P0.figure(kind, P, (i + 1) + "번 · " + kd.name + " ★" + lv + " (" + kd.label(lv) + ")" + (P.g ? " · 중" + P.g : ""), {hint: true});
          fg.lim = lim(kind, kd.cap(lv)); items.push(fg);
          answers.push({cap: (i + 1) + "번" + (P.name ? " · 정답: " + P.name : "") + (kd.ansCap ? " · " + kd.ansCap(P) : ""), svg: kd.svg(P, true), meta: {kind: kind, lv: lv, g: g, P: P}});
          return;
        }
        code += key.d;
        var foot = "열쇠 " + CIR[i] + " = " + key.ask, extra = kd.foot ? kd.foot(P) : (P.syms ? "쓰는 수: " + P.syms.slice(1).join(" , ") : "");
        if(extra) foot = extra + " · " + foot;
        items.push({cap: "열쇠 " + CIR[i] + " · " + kd.name + " ★" + lv + (g ? " · 중" + g : ""), svg: kd.svg(P, false), foot: foot, lim: lim(kind, kd.cap(lv))});
        var hs = opt.hints ? hintsOf(kind, P, g, key) : [];
        hints.push({name: kd.name, no: i, list: hs});
        answers.push({cap: "열쇠 " + CIR[i] + " = " + key.d + " · " + kd.name + " ★" + lv, svg: kd.svg(P, true), foot: key.ask,
          meta: {kind: kind, lv: lv, g: g, d: key.d, at: key.at, P: P, hints: hs}});
      });
      if(!pack && opt.last){
        var rg = K.mkrng(base * 733 + 91), keys = code.split("").map(Number), rules = lastRules(keys.length, opt.ramp, rg);
        rule = rules; keyDigits = keys; code = applyRules(rules, keys).join("");
      }
    } finally { K.setSeed(null); }
    return {items: items, answers: answers, code: code, hints: hints, rules: rule, keys: keyDigits};
  }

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
    var ramp = RAMPS[opt.ramp] || RAMPS[1], list = plan(opt), N = list.length;
    var l = list.map(function(k, i){ return lim(k, KINDS[k].cap(starOf(ramp, i, N))); });
    return opt.mode === "pack" ? l : l.concat([6]);   // 방탈출은 마지막에 자물쇠 칸
  }
  function pageCount(opt){
    var g = opt.groups || 1, n = paginate(limsOf(opt)).length * g, N = plan(opt).length;
    if(opt.hints && opt.mode !== "pack") n += g;
    if(opt.ans){ n += Math.ceil((N + (opt.mode === "pack" ? 0 : 1)) / 6) * g + (g > 1 && opt.mode !== "pack" ? 1 : 0); }
    return n;
  }

  function hintPage(S, base, no, cr){
    var cards = "";
    S.hints.forEach(function(h2){ h2.list.forEach(function(x){ cards += '<div class="esh"><b>💡 힌트 · 열쇠 ' + CIR[h2.no] + " · " + esc(h2.name) + "</b><p>" + esc(x.txt) + "</p></div>"; }); });
    return '<section class="ps"><div class="ph"><b>💡 힌트 카드' + (no ? " · 모둠 " + no : "") + '</b><span>선을 따라 잘라 막힌 모둠에게 주세요</span></div><div class="eshg">' + cards + '</div><p class="pf"><span>회차 ' + base + "-E 힌트</span><span>" + cr + "</span></p></section>";
  }
  function make(opt){
    var pack = opt.mode === "pack", groups = opt.groups || 1, base0 = opt.seed || K.ri(1000, 9999), cr = opt.credit ? P0.credit : "", qh = "", sets = [], codes = [], NK = plan(opt).length, tg = pack ? "P" : "E";
    var th = THEMES[opt.theme] || THEMES[0], hh = "";
    var how = pack ? "여러 가지 퍼즐을 한 번에 풀어 봐요. 뒤로 갈수록 어려워져요(★이 늘어요). 막히면 건너뛰고 다른 퍼즐부터 풀어도 좋아요."
      : th.story + " 퍼즐 " + NK + "개를 풀고 열쇠 숫자를 하나씩 얻어, " + th.door + "(" + NK + "자리)로 " + th.end + (opt.last ? " 열쇠 숫자는 아래 규칙으로 한 번 더 계산해야 해요." : "") + " 모둠 친구들과 나눠 풀어도 좋아요.";
    for(var gi = 0; gi < groups; gi++){
      var base = (base0 + gi - 1) % 9999 + 1, S = oneSet(opt, base), title = (pack ? "🧩 퍼즐 묶음" : "🔐 수학 방탈출") + (groups > 1 ? " · " + (pack ? "묶음 " : "모둠 ") + (gi + 1) : "");
      sets.push({base: base, S: S}); codes.push(S.code);
      var lockFoot = S.rules ? S.rules.map(ruleText).join(" · ") : "열쇠 숫자를 ①~" + CIR[S.items.length - 1] + " 순서로 적어 선생님께 말해요!";
      var all = pack ? S.items : S.items.concat([{cap: "🔐 " + th.door, svg: lockSVG(null, S.items.length), foot: lockFoot, lim: 6}]);
      if(opt.hints && !pack) hh += hintPage(S, base, groups > 1 ? gi + 1 : 0, cr);
      var pgs = paginate(all.map(function(x){ return x.lim; }));
      pgs.forEach(function(pg, pi){
        qh += P0.sheet(title + (pgs.length > 1 ? " (" + (pi + 1) + "/" + pgs.length + ")" : ""), pi === 0 ? how : "", pg.idx.map(function(i){ return all[i]; }), pg.per, false,
          ["회차 " + base + "-" + tg + (pgs.length > 1 ? "-" + (pi + 1) : ""), cr]);
      });
    }
    var ah = "";
    if(opt.ans){
      if(groups > 1 && !pack){
        var tb = '<table class="gt"><tr><th>모둠</th><th>회차 번호</th><th>자물쇠 번호</th><th>맞힌 시각</th></tr>';
        sets.forEach(function(s, i){ tb += "<tr><td>" + (i + 1) + "모둠</td><td>" + s.base + "-E</td><td><b>" + s.S.code + "</b></td><td></td></tr>"; });
        ah += '<section class="ps"><div class="ph"><b>🔐 방탈출 · 모둠별 자물쇠 번호표 (교사용)</b><span></span></div><p class="how">모둠마다 문제가 달라요. 학생이 말한 번호를 이 표와 맞춰 보세요. 풀이 과정은 다음 쪽부터 있어요.</p>' + tb + '</table><p class="pf"><span>회차 ' + base0 + "~" + sets[sets.length - 1].base + "</span><span>" + cr + "</span></p></section>";
      }
      sets.forEach(function(s, i){
        var ai = pack ? s.S.answers : s.S.answers.concat([{cap: "🔐 " + th.door + " " + s.S.code, svg: lockSVG(s.S.code, s.S.items.length), foot: s.S.rules ? s.S.rules.map(ruleText).join(" · ") : ""}]);
        for(var a = 0; a < ai.length; a += 6) ah += P0.sheet((pack ? "🧩 퍼즐 묶음 정답" : "🔐 방탈출 정답 · 자물쇠 번호 " + s.S.code) + (groups > 1 ? " · " + (pack ? "묶음 " : "모둠 ") + (i + 1) : ""), "", ai.slice(a, a + 6), 6, true, ["회차 " + s.base + "-" + tg + " 정답", cr]);
      });
    }
    return {html: qh + hh, ansHtml: ah, codes: codes, code: codes[0], sets: sets, pages: pageCount(opt)};
  }

  /* ---------- 화면: 🔐 방탈출 ---------- */
  var ESCKINDS = ["magic", "sudoku", "crypt", "ken", "pyramid", "kakuro", "maze", "nono"];
  function allKinds(){ return Object.keys(KINDS); }
  function openEscape(mode0){
    var o = K.pref("pzesc") || {};
    if(o.grade === undefined) o.grade = 0; if(o.ramp === undefined) o.ramp = 1; if(!o.groups) o.groups = 1; if(o.ans === undefined) o.ans = true; if(o.credit === undefined) o.credit = true;
    o.mode = mode0 || o.mode || "escape"; if(!o.per) o.per = 1; if(!o.theme) o.theme = 0;
    o.kE = (o.kE || KEYKINDS).filter(function(k){ return ESCKINDS.indexOf(k) >= 0; }); if(o.kE.length < 3) o.kE = KEYKINDS.slice();
    o.kP = (o.kP || ["sudoku", "magic", "pyramid", "maze", "make24"]).filter(function(k){ return KINDS[k]; }); if(!o.kP.length) o.kP = ["sudoku"];
    var seedTxt = "", d = h("dialog", "pzdlg"), f = h("div"); d.appendChild(f); document.body.appendChild(d);
    var title = h("h2", ""); f.appendChild(title);
    function row(label){ var r = h("div", "pzr"); r.appendChild(h("span", "l", label)); var b = h("div", "pzo"); r.appendChild(b); f.appendChild(r); return b; }
    var rmo = row("방식"), rk = row("퍼즐"), rg = row("학년"), rl = row("난이도"), rm = row("모둠"), rth = row("이야기"), ro = row("더하기"), info = h("p", "pzi"), ft = h("div", "pzf");
    f.appendChild(info); f.appendChild(ft);
    function chips(box, list, val, set){ box.innerHTML = ""; list.forEach(function(x){ var b = h("button", "", x[1]); b.type = "button"; b.setAttribute("aria-pressed", String(x[0] === val)); if(x[2]) b.title = x[2]; b.onclick = function(){ set(x[0]); draw(); }; box.appendChild(b); }); }
    function cur(){ var pack = o.mode === "pack"; return {pack: pack, key: pack ? "kP" : "kE", list: pack ? allKinds() : ESCKINDS, min: pack ? 1 : 3, max: pack ? 8 : 6}; }
    function optNow(){ var c = cur(); return {theme: o.theme, hints: !!o.hints && o.mode !== "pack", last: !!o.last && o.mode !== "pack", mode: o.mode, kinds: c.list.filter(function(k){ return o[c.key].indexOf(k) >= 0; }), per: o.per, grade: o.grade, ramp: o.ramp, groups: o.groups, ans: o.ans, credit: o.credit}; }
    function draw(){
      var c = cur(), pack = c.pack;
      title.textContent = pack ? "🧩 퍼즐 묶음" : "🔐 수학 방탈출";
      chips(rmo, [["escape", "🔐 방탈출"], ["pack", "🧩 퍼즐 묶음"]], o.mode, function(v){ o.mode = v; });
      rk.innerHTML = "";
      c.list.forEach(function(k){
        var on = o[c.key].indexOf(k) >= 0, b = h("button", "", (on ? "✓ " : "") + (P0.icons[k] || "") + " " + KINDS[k].name); b.type = "button"; b.setAttribute("aria-pressed", String(on));
        b.onclick = function(){ var a = o[c.key]; if(on){ if(a.length > c.min) a.splice(a.indexOf(k), 1); } else if(a.length < c.max) a.push(k); draw(); }; rk.appendChild(b);
      });
      chips(rg, [[0, "기본"], [1, "중1"], [2, "중2"], [3, "중3"], ["mix", "🔀 섞어서"]], o.grade, function(v){ o.grade = v; });
      chips(rl, RNAME.map(function(n, i){ return [i, n, "★" + RAMPS[i].join("·")]; }), o.ramp, function(v){ o.ramp = v; });
      rm.previousSibling.textContent = pack ? "분량" : "모둠";
      rm.innerHTML = "";
      var rb = h("div", "pzo"); rm.appendChild(rb);
      chips(rb, [1, 4, 6, 8].map(function(n){ return [n, n === 1 ? (pack ? "한 묶음" : "한 세트") : n + (pack ? "묶음" : "모둠")]; }), o.groups, function(v){ o.groups = v; });
      if(pack){ var rp = h("div", "pzo"); rm.appendChild(rp); chips(rp, [1, 2].map(function(n){ return [n, "종류마다 " + n + "문제"]; }), o.per, function(v){ o.per = v; }); }
      rth.parentNode.hidden = pack;
      chips(rth, THEMES.map(function(t, i){ return [i, t.name]; }), o.theme, function(v){ o.theme = v; });
      ro.innerHTML = "";
      [["교사용 정답", "ans"]].concat(pack ? [] : [["💡 힌트 카드", "hints"], ["🔢 마지막 문", "last"]], [["제작자 표기", "credit"]]).forEach(function(t){ var b = h("button", "", (o[t[1]] ? "✓ " : "") + t[0]); b.type = "button"; b.setAttribute("aria-pressed", String(!!o[t[1]])); b.onclick = function(){ o[t[1]] = !o[t[1]]; draw(); }; ro.appendChild(b); });
      var op = optNow(), n = op.kinds.length * (pack ? o.per : 1);
      info.textContent = (o.grade === 0 ? "기본 숫자" : o.grade === "mix" ? "중1~3 섞어서" : "중" + o.grade) + " · 퍼즐 " + n + "개가 ★" + RAMPS[o.ramp][0] + "에서 ★" + RAMPS[o.ramp][4] + "으로 갈수록 어려워져요 · 모두 약 " + pageCount(op) + "쪽" +
        (o.groups > 1 ? ". " + (pack ? "묶음마다 문제가 달라요." : "모둠마다 문제와 자물쇠 번호가 달라요(교사용에 번호표).") : "") + " 회차 번호가 쪽마다 찍혀요.";
    }
    ft.appendChild(h("label", "pzs", "회차 번호 "));
    var si = h("input"); si.type = "text"; si.inputMode = "numeric"; si.maxLength = 4; si.placeholder = "자동"; si.setAttribute("aria-label", "회차 번호");
    si.oninput = function(){ si.value = si.value.replace(/\D/g, "").slice(0, 4); seedTxt = si.value; }; ft.lastChild.appendChild(si);
    ft.appendChild(btn("닫기", "", function(){ d.close(); }));
    var go = btn("🖨 만들어 인쇄", "primary", function(){
      K.pref("pzesc", o); go.disabled = true; go.textContent = "만드는 중…";
      setTimeout(function(){
        var r, op = optNow(); op.seed = seedTxt ? Math.max(1, +seedTxt) : 0;
        try { r = make(op); } catch(e){ go.disabled = false; go.textContent = "다시 눌러 주세요"; return; }
        if(!d.open) return; d.close(); P0.out(r.html + r.ansHtml);
      }, 30);
    });
    ft.appendChild(go);
    d.addEventListener("close", function(){ d.remove(); }); draw(); d.showModal();
  }

  K.css("@media print{#pzprt .eshg{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:44mm;gap:4mm}#pzprt .esh{border:.5mm dashed #000;border-radius:2mm;padding:3mm 4mm;overflow:hidden}#pzprt .esh b{font-size:10.5pt;display:block;border-bottom:.3mm solid #000;padding-bottom:1mm}#pzprt .esh p{font-size:13pt;margin:4mm 0 0;line-height:1.6}}");
  P0.escape = {make: make, keyOf: keyOf, selfCheck: selfCheck, lockSVG: lockSVG, THEMES: THEMES, lastRules: lastRules, applyRules: applyRules, RAMPS: RAMPS, RNAME: RNAME, KEYKINDS: KEYKINDS, ESCKINDS: ESCKINDS, paginate: paginate, pageCount: pageCount, open: openEscape};
  P0.esc = openEscape;
  P0.pack = function(){ openEscape("pack"); };
})();
