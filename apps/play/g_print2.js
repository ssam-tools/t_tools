/* 🖨 학습지 만들기 2단계 (v2.118) — 놀이터에 있는 퍼즐 5종을 출력물에 더합니다.
   🪄 마방진 · 🔺 수 피라미드 · ➕ 카쿠로 미니 · 🔥 성냥개비 식 · 📍 좌표 점 잇기
   · g_nono.js 의 출력 창(K.PRINT)에 종류(KINDS)만 더합니다. 출력 창·쪽 나누기·회차 번호는 그대로 씁니다.
   · 문제는 모두 K.rnd(회차 번호 시드)로만 만들어서 같은 번호면 같은 문제·정답이 나옵니다.
   · 문제마다 정답이 하나뿐인지 확인한 뒤에 냅니다(마방진·피라미드: 식의 개수, 카쿠로: 끝까지 세어 보기, 성냥개비: 모든 옮기기 시험).
   · 학생 정보는 다루지 않습니다. */
(function(){
  "use strict";
  if(!K.PRINT) return;
  var KINDS = K.PRINT.kinds, ri = K.ri, pick = K.pick, shuffle = K.shuffle, rnd = K.rnd;
  var LVN = ["입문", "기초", "보통", "심화", "도전"];

  /* ---------- 수 적기 도우미 ---------- */
  function ms(x){ return x < 0 ? "−" + (-x) : String(x); }
  function gcd(a, b){ a = Math.abs(a); b = Math.abs(b); while(b){ var t = a % b; a = b; b = t; } return a || 1; }
  function frs(n, d){ if(d < 0){ n = -n; d = -d; } var g = gcd(n, d); n /= g; d /= g; return d === 1 ? ms(n) : ms(n) + "/" + d; }
  /* a·(문자) + b 꼴: sym "x"는 2x−3, "√2"는 3+2√2 처럼 */
  function coef(a, sym){ return a === 1 ? sym : a === -1 ? "−" + sym : ms(a) + sym; }
  function lin(a, b, sym){
    if(!a) return ms(b);
    if(sym === "x"){ var s = coef(a, "x"); return b ? s + (b < 0 ? "−" + (-b) : "+" + b) : s; }
    if(!b) return coef(a, sym);
    return ms(b) + (a < 0 ? "−" + (a === -1 ? "" : -a) + sym : "+" + (a === 1 ? "" : a) + sym);
  }
  function txt(x, y, s, fs, extra){ return '<text x="' + (+x.toFixed(2)) + '" y="' + (+y.toFixed(2)) + '" font-size="' + (+fs.toFixed(2)) + '" text-anchor="middle"' + (extra || "") + ">" + s + "</text>"; }
  function fit(s, w, f0){ return Math.min(f0, w / (0.6 * Math.max(1, s.length))); }
  function svgOpen(W, H){ return '<svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid meet" font-family="sans-serif" font-weight="700">'; }

  /* ================= 🪄 마방진 =================
     3×3 마방진은 낙서(1~9)를 돌리고 뒤집은 8가지뿐이고, 그 수들을 ×k + c 해도 마방진입니다.
     ★1~3: '쓰는 수' 목록을 주므로 주어진 칸과 맞는 방향이 하나뿐인지 8가지를 모두 대어 봅니다.
     ★4~5: 목록 없이 칸만 → 모든 3×3 마방진은 (가운데 c, a, b) 세 값으로 정해지므로, 주어진 3칸으로 세 값이 하나로 정해지는지(식 3개가 독립) 봅니다. */
  var LOSHU = [[2, 7, 6], [9, 5, 1], [4, 3, 8]];
  function orients(){ var out = [], g = LOSHU; for(var f = 0; f < 2; f++){ for(var t = 0; t < 4; t++){ out.push(g); g = g[0].map(function(_, c){ return g.map(function(r){ return r[c]; }).reverse(); }); } g = LOSHU.map(function(r){ return r.slice().reverse(); }); } return out; }
  var ORI = orients();
  var MCO = [[[1, 1, 0], [1, -1, -1], [1, 0, 1]], [[1, -1, 1], [1, 0, 0], [1, 1, -1]], [[1, 0, -1], [1, 1, 1], [1, -1, 0]]];   // 칸 = c·p + a·q + b·r 의 (p, q, r)
  function det3(m){ return m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]); }
  /* 학년별 수: k(1~9) → 칸에 적을 글자 [문제용, 정답용] */
  function magicMap(g){
    if(g === 1){ var s = pick([1, 2, 3]), c = ri(-3, 3); return {lab: function(k){ return ms(s * (k - 5) + c); }, sum: ms(3 * c), ex: "정수"}; }
    if(g === 2){ var d = pick([2, 3, 4]), c2 = ri(-3, 3);          // (k − 5 + c)/d : −1/2, 1/3, 3/4 … 같은 크기의 분수
      return {lab: function(k){ return frs(k - 5 + c2, d); }, sum: frs(3 * c2, d), ex: "유리수"}; }
    if(g === 3){ var r = pick([2, 3]), st = 1;                         // √2, √8, √18 … (k√r 를 √(r·k²) 로 적음, 가장 큰 수 √243)
      return {lab: function(k){ var m = st * k; return "√" + (r * m * m); }, ans: function(k){ var m = st * k; return (m === 1 ? "" : m) + "√" + r; }, sum: (15 * st) + "√" + r, ex: "제곱근"}; }
    var off = pick([0, 0, 1, 2, 10]); return {lab: function(k){ return String(k + off); }, sum: String(15 + 3 * off), ex: ""};
  }
  function makeMagic(lv, used, g){
    for(var t = 0; t < 200; t++){
      var oi = rnd(8), sq = ORI[oi], M = magicMap(g), cells = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]), giv;
      if(lv <= 3){
        giv = cells.slice(0, [4, 3, 2][lv - 1]);
        var match = ORI.filter(function(o){ return giv.every(function(i){ return o[Math.floor(i / 3)][i % 3] === sq[Math.floor(i / 3)][i % 3]; }); }).length;
        if(match !== 1) continue;
      } else {
        giv = cells.slice(0, 3);
        var hasC = giv.indexOf(4) >= 0; if((lv === 4) !== hasC) continue;
        if(det3(giv.map(function(i){ return MCO[Math.floor(i / 3)][i % 3]; })) === 0) continue;
      }
      var key = oi + "|" + giv.slice().sort().join(""); if(used["mg" + key]) continue; used["mg" + key] = 1;
      var gv = {}; giv.forEach(function(i){ gv[i] = 1; });
      var vals = [1, 2, 3, 4, 5, 6, 7, 8, 9];
      return {kind: "magic", g: g, sq: sq, given: gv, lab: M.lab, ans: M.ans || M.lab, sum: M.sum, list: lv <= 3 ? vals.map(M.lab) : null, showSum: lv === 1};
    }
    return null;
  }
  function magicSVG(P, ans){
    var U = 30, W = 3 * U + 4, s = svgOpen(W, W);
    for(var r = 0; r < 3; r++) for(var c = 0; c < 3; c++){
      var i = r * 3 + c, k = P.sq[r][c], x = 2 + c * U, y = 2 + r * U, show = ans || P.given[i];
      s += '<rect x="' + x + '" y="' + y + '" width="' + U + '" height="' + U + '" fill="' + (P.given[i] && ans ? "#e9ecef" : "#fff") + '" stroke="#111" stroke-width="1.4"/>';
      if(show){ var lb = ans ? P.ans(k) : P.lab(k); s += txt(x + U / 2, y + U / 2 + 4.5, lb, fit(lb, U - 4, 13)); }
    }
    return s + "</svg>";
  }
  KINDS.magic = {name: "마방진", how: "가로·세로·대각선, 세 수의 합이 모두 같도록 빈칸을 채워요.", grade: true,
    label: function(lv){ return ["4칸 줌·합 알려 줌", "3칸 줌", "2칸 줌", "목록 없이 3칸", "가운데 없이 3칸"][lv - 1]; },
    cap: function(){ return 6; }, most: function(){ return 60; },
    make: function(lv, used, g){ return makeMagic(lv, used, g); }, svg: magicSVG,
    foot: function(P){ return P.list ? "쓰는 수: " + P.list.join(" , ") + (P.showSum ? " · 한 줄의 합: " + P.sum : "") : "쓰는 수 목록이 없어요. 한 줄의 합도 직접 구해요!"; },
    ansCap: function(P){ return "한 줄의 합 " + P.sum; }};

  /* ================= 🔺 수 피라미드 =================
     칸 = 맨 아래 수들의 이항계수 합. 주어진 칸들의 계수 행렬의 계수가 층 수와 같으면 맨 아래(=모든 칸)가 하나로 정해집니다. */
  var PYR = [[4, 3], [4, 1], [5, 1], [5, 0], [6, 0]];   // [층, 더 주는 칸]
  function binom(a, b){ var x = 1; for(var i = 1; i <= b; i++) x = x * (a - b + i) / i; return x; }
  function prank(rows, n){ var M = rows.map(function(r){ return r.slice(); }), rk = 0; for(var col = 0; col < n && rk < M.length; col++){ var p = -1; for(var i = rk; i < M.length; i++) if(Math.abs(M[i][col]) > 1e-9){ p = i; break; } if(p < 0) continue; var t = M[p]; M[p] = M[rk]; M[rk] = t; for(i = 0; i < M.length; i++) if(i !== rk){ var f = M[i][col] / M[rk][col]; for(var j = 0; j < n; j++) M[i][j] -= f * M[rk][j]; } rk++; } return rk; }
  function pyrStr(v, g){ return g === 2 ? lin(v[0], v[1], "x") : g === 3 ? lin(v[1], v[0], "√2") : ms(v[0]); }
  function makePyr(lv, used, g){
    var n = PYR[lv - 1][0], need = n + PYR[lv - 1][1], bot = [];
    for(var i = 0; i < n; i++){
      if(g === 2) bot.push([pick([-1, 0, 1, 1, 2]), ri(-5, 6)]);          // ax + b
      else if(g === 3) bot.push([ri(-3, 4), pick([-1, 0, 1, 1, 2])]);     // a + b√2
      else if(g === 1) bot.push([ri(-9, 9) || 1, 0]);
      else bot.push([ri(1, lv >= 4 ? 15 : 9), 0]);
    }
    var val = []; val[n - 1] = bot;
    for(var r = n - 2; r >= 0; r--){ val[r] = []; for(var c = 0; c <= r; c++) val[r][c] = [val[r + 1][c][0] + val[r + 1][c + 1][0], val[r + 1][c][1] + val[r + 1][c + 1][1]]; }
    var cells = []; for(r = 0; r < n; r++) for(c = 0; c <= r; c++) cells.push([r, c]);
    function co(r, c){ var v = []; for(var j = 0; j < n; j++) v.push(0); var k = n - 1 - r; for(var t = 0; t <= k; t++) v[c + t] = binom(k, t); return v; }
    for(var tries = 0; tries < 400; tries++){
      var pool = shuffle(cells).filter(function(x){ return lv < 5 || x[0] < n - 1 || rnd(4) === 0; }), gl = pool.slice(0, need);
      if(gl.length < need || prank(gl.map(function(x){ return co(x[0], x[1]); }), n) !== n) continue;
      var gv = {}; gl.forEach(function(x){ gv[x[0] + "-" + x[1]] = 1; });
      return {kind: "pyramid", g: g, n: n, val: val, given: gv, str: function(v){ return pyrStr(v, g); }};
    }
    return null;
  }
  function pyrSVG(P, ans){
    var n = P.n, U = 24, H = 16, W = n * U + 4, s = svgOpen(W, n * H + 4);
    for(var r = 0; r < n; r++) for(var c = 0; c <= r; c++){
      var x = 2 + (n - 1 - r) * U / 2 + c * U, y = 2 + r * H, g = P.given[r + "-" + c];
      s += '<rect x="' + x + '" y="' + y + '" width="' + U + '" height="' + H + '" fill="' + (g && ans ? "#e9ecef" : "#fff") + '" stroke="#111" stroke-width="1.1"/>';
      if(g || ans){ var lb = P.str(P.val[r][c]); s += txt(x + U / 2, y + H / 2 + 3.3, lb, fit(lb, U - 3, 9.5)); }
    }
    return s + "</svg>";
  }
  KINDS.pyramid = {name: "수 피라미드", how: "아래 두 칸을 더하면 바로 위 칸이 돼요. 빈칸을 모두 채워요.", grade: true,
    label: function(lv){ return PYR[lv - 1][0] + "층" + (lv === 5 ? " 최소 힌트" : ""); },
    cap: function(lv){ return lv <= 2 ? 6 : lv <= 4 ? 4 : 2; }, most: function(){ return 60; },
    make: function(lv, used, g){ return makePyr(lv, used, g); }, svg: pyrSVG,
    foot: function(P){ return P.g === 2 ? "칸에 x가 들어간 식을 써요 (동류항끼리 더하기)" : P.g === 3 ? "√2가 있는 수끼리, 없는 수끼리 더해요" : ""; }};

  /* ================= ➕ 카쿠로 미니 =================
     n×n 칸, 줄마다 서로 다른 수, 가로·세로 줄의 합이 주어짐. 끝까지 세어 답이 하나뿐일 때까지 칸을 더 주고, 필요 없는 칸은 다시 뺍니다. */
  var KKS = [[3, 1], [3, 0], [4, 1], [4, 0], [5, 0]];   // [크기, 덤으로 더 주는 칸]
  function kkCount(n, D, rs, cs, fix, limit){
    var g = [], rowU = [], colU = [], rRem = rs.slice(), cRem = cs.slice(), rLeft = [], cLeft = [], cnt = 0;
    for(var r = 0; r < n; r++){ g.push([]); rowU.push({}); rLeft.push(0); }
    for(var c = 0; c < n; c++){ colU.push({}); cLeft.push(0); }
    for(r = 0; r < n; r++) for(c = 0; c < n; c++){ var v = fix[r * n + c]; g[r][c] = v; if(v != null){ rowU[r][v] = 1; colU[c][v] = 1; rRem[r] -= v; cRem[c] -= v; } else { rLeft[r]++; cLeft[c]++; } }
    var S = D.slice().sort(function(a, b){ return a - b; }), lo = [0], hi = [0];
    for(var k = 1; k <= n; k++){ lo[k] = lo[k - 1] + S[k - 1]; hi[k] = hi[k - 1] + S[S.length - k]; }
    function ok(rem, left){ return rem >= lo[left] && rem <= hi[left]; }
    for(r = 0; r < n; r++) if(!ok(rRem[r], rLeft[r])) return 0;
    for(c = 0; c < n; c++) if(!ok(cRem[c], cLeft[c])) return 0;
    (function go(i){
      if(cnt >= limit) return;
      if(i === n * n){ cnt++; return; }
      var r = Math.floor(i / n), c = i % n; if(g[r][c] != null) return go(i + 1);
      for(var j = 0; j < S.length && cnt < limit; j++){
        var d = S[j]; if(rowU[r][d] || colU[c][d]) continue;
        rRem[r] -= d; cRem[c] -= d; rLeft[r]--; cLeft[c]--;
        if(ok(rRem[r], rLeft[r]) && ok(cRem[c], cLeft[c])){ rowU[r][d] = colU[c][d] = 1; g[r][c] = d; go(i + 1); g[r][c] = null; rowU[r][d] = colU[c][d] = 0; }
        rRem[r] += d; cRem[c] += d; rLeft[r]++; cLeft[c]++;
      }
    })(0);
    return cnt;
  }
  function makeKakuro(lv, used, g){
    var n = KKS[lv - 1][0], D = g === 1 ? [-4, -3, -2, -1, 0, 1, 2, 3, 4] : [1, 2, 3, 4, 5, 6, 7, 8, 9];
    for(var t = 0; t < 30; t++){
      var sol = [];
      (function fill(){ for(var r = 0; r < n; r++){ sol[r] = []; } var ok = (function go(i){ if(i === n * n) return true; var r = Math.floor(i / n), c = i % n, O = shuffle(D); for(var k = 0; k < O.length; k++){ var d = O[k], bad = false; for(var j = 0; j < c; j++) if(sol[r][j] === d) bad = true; for(j = 0; j < r; j++) if(sol[j][c] === d) bad = true; if(bad) continue; sol[r][c] = d; if(go(i + 1)) return true; } return false; })(0); return ok; })();
      var rs = sol.map(function(r){ return r.reduce(function(a, b){ return a + b; }, 0); }), cs = [];
      for(var c = 0; c < n; c++){ var s = 0; for(var r = 0; r < n; r++) s += sol[r][c]; cs.push(s); }
      var order = shuffle(Array.from({length: n * n}, function(_, i){ return i; })), fix = {}, gi = [];
      for(var k = 0; k < order.length && kkCount(n, D, rs, cs, fix, 2) !== 1; k++){ var id = order[k]; fix[id] = sol[Math.floor(id / n)][id % n]; gi.push(id); }
      if(kkCount(n, D, rs, cs, fix, 2) !== 1) continue;
      shuffle(gi).forEach(function(id){ var v = fix[id]; delete fix[id]; if(kkCount(n, D, rs, cs, fix, 2) !== 1) fix[id] = v; });   // 없어도 되는 칸은 빼기
      var extra = KKS[lv - 1][1]; for(k = 0; k < order.length && extra > 0; k++){ if(fix[order[k]] == null){ fix[order[k]] = sol[Math.floor(order[k] / n)][order[k] % n]; extra--; } }
      if(kkCount(n, D, rs, cs, fix, 2) !== 1) continue;
      var key = "kk" + JSON.stringify(sol); if(used[key]) continue; used[key] = 1;
      return {kind: "kakuro", g: g, n: n, sol: sol, rs: rs, cs: cs, fix: fix, D: D};
    }
    return null;
  }
  function kkSVG(P, ans){
    var n = P.n, U = 22, W = (n + 1) * U + 4, s = svgOpen(W, W);
    s += '<rect x="2" y="2" width="' + U + '" height="' + U + '" fill="#fff" stroke="#111" stroke-width="1"/><path d="M2 2l' + U + " " + U + '" stroke="#111" stroke-width=".8"/>';
    s += txt(2 + U * 0.72, 2 + U * 0.38, "↓", 7) + txt(2 + U * 0.3, 2 + U * 0.85, "→", 7);
    for(var c = 0; c < n; c++){ var x = 2 + (c + 1) * U; s += '<rect x="' + x + '" y="2" width="' + U + '" height="' + U + '" fill="#d0d5db" stroke="#111" stroke-width="1"/>' + txt(x + U / 2, 2 + U / 2 + 3.8, ms(P.cs[c]), fit(ms(P.cs[c]), U - 4, 10.5)); }
    for(var r = 0; r < n; r++){
      var y = 2 + (r + 1) * U; s += '<rect x="2" y="' + y + '" width="' + U + '" height="' + U + '" fill="#d0d5db" stroke="#111" stroke-width="1"/>' + txt(2 + U / 2, y + U / 2 + 3.8, ms(P.rs[r]), fit(ms(P.rs[r]), U - 4, 10.5));
      for(c = 0; c < n; c++){ var x2 = 2 + (c + 1) * U, f = P.fix[r * n + c] != null;
        s += '<rect x="' + x2 + '" y="' + y + '" width="' + U + '" height="' + U + '" fill="' + (f && ans ? "#e9ecef" : "#fff") + '" stroke="#111" stroke-width="1"/>';
        if(f || ans) s += txt(x2 + U / 2, y + U / 2 + 4.2, ms(P.sol[r][c]), 11.5); }
    }
    return s + "</svg>";
  }
  KINDS.kakuro = {name: "카쿠로 미니", how: "회색 칸의 수는 그 줄(→ 가로, ↓ 세로)의 합이에요. 한 줄에 같은 수는 한 번만 써요.", grade: true, grades: [0, 1],
    label: function(lv){ var k = KKS[lv - 1]; return k[0] + "×" + k[0] + (k[1] ? " 덤 칸" : ""); },
    cap: function(lv){ return 6; }, most: function(){ return 60; },
    make: function(lv, used, g){ return makeKakuro(lv, used, g); }, svg: kkSVG,
    foot: function(P){ return "쓰는 수: " + P.D.map(ms).join(" , "); }};

  /* ================= 🔥 성냥개비 식 =================
     A ○ B = C (A·C는 한두 자리). 성냥 하나를 옮겨 만들 수 있는 '맞는 식'이 딱 하나인 문제만 냅니다. */
  var DG = {0: "abcdef", 1: "bc", 2: "abdeg", 3: "abcdg", 4: "bcfg", 5: "acdfg", 6: "acdefg", 7: "abc", 8: "abcdefg", 9: "abcdfg"}, SEGS = "abcdefg", OPS = {"+": "hv", "−": "h"};
  function norm(x){ return x.split("").sort().join(""); }
  var DGR = {}, OPR = {}; Object.keys(DG).forEach(function(d){ DGR[norm(DG[d])] = +d; }); Object.keys(OPS).forEach(function(o){ OPR[norm(OPS[o])] = o; });
  /* 모양: 토큰 목록 [{t:'d'|'o', s:성냥 글자}], eqAt: '=' 앞 토큰 수 */
  function shapeOf(a, op, b, c){ var T = []; String(a).split("").forEach(function(d){ T.push({t: "d", s: DG[d]}); }); T.push({t: "o", s: OPS[op]}); String(b).split("").forEach(function(d){ T.push({t: "d", s: DG[d]}); }); var eq = T.length; String(c).split("").forEach(function(d){ T.push({t: "d", s: DG[d]}); }); return {T: T, eq: eq}; }
  function read(T, eq){
    var sy = T.map(function(x){ return x.t === "o" ? OPR[norm(x.s)] : DGR[norm(x.s)]; }); if(sy.some(function(v){ return v == null; })) return null;
    var oi = -1; T.forEach(function(x, i){ if(x.t === "o") oi = i; });
    function num(a, b){ var d = sy.slice(a, b); if(!d.length || (d.length > 1 && d[0] === 0)) return null; return +d.join(""); }
    var A = num(0, oi), B = num(oi + 1, eq), C = num(eq, T.length); if(A == null || B == null || C == null) return null;
    return {ok: (sy[oi] === "+" ? A + B : A - B) === C, text: A + " " + sy[oi] + " " + B + " = " + C};
  }
  function moves(T){
    var out = [];
    T.forEach(function(from, i){ from.s.split("").forEach(function(s){
      var rem = from.s.replace(s, "");
      T.forEach(function(to, j){ var base = i === j ? rem : to.s, pool = to.t === "o" ? "hv" : SEGS;
        pool.split("").forEach(function(t){ if(base.indexOf(t) >= 0 || (i === j && t === s)) return; var N = T.map(function(x){ return {t: x.t, s: x.s}; }); N[i].s = rem; N[j].s = base + t; out.push({T: N, from: [i, s], to: [j, t]}); });
      });
    }); });
    return out;
  }
  function makeMatch(lv, used){
    for(var tries = 0; tries < 400; tries++){
      var op = lv === 1 ? "+" : pick(["+", "−"]), a, b = ri(0, 9), c;
      if(lv === 5) a = ri(10, 39); else a = ri(0, 9);
      c = op === "+" ? a + b : a - b; if(c < 0) continue;
      if(lv <= 2 && c >= 10) continue; if((lv === 3 || lv === 4) && c < 10 && rnd(2)) continue;
      var sh = shapeOf(a, op, b, c), eq = sh.eq;
      var wrong = moves(sh.T).filter(function(m){ var x = read(m.T, eq); return x && !x.ok; }); if(!wrong.length) continue;
      var W = pick(wrong).T, fixes = moves(W).filter(function(m){ var x = read(m.T, eq); return x && x.ok; });
      var seen = {}; fixes = fixes.filter(function(m){ var k = m.T.map(function(x){ return norm(x.s); }).join("|"); if(seen[k]) return false; seen[k] = 1; return true; });
      if(fixes.length !== 1) continue;                                       // 고치는 방법이 딱 하나
      var F = fixes[0], cross = (F.from[0] < eq) !== (F.to[0] < eq);
      if(lv === 4 && !cross) continue;
      var key = "mt" + W.map(function(x){ return norm(x.s); }).join("|"); if(used[key]) continue; used[key] = 1;
      return {kind: "match", T: W, A: F.T, from: F.from, to: F.to, eq: eq, name: read(F.T, eq).text};
    }
    return null;
  }
  var POS = {a: [0, 0, 1], b: [1, 0, 0], c: [1, 1, 0], d: [0, 2, 1], e: [0, 1, 0], f: [0, 0, 0], g: [0, 1, 1]};
  function matchSVG(P, ans){
    var T = ans ? P.A : P.T, L = 40, x = 10, parts = "";
    function stick(sx, sy, hz, mode){
      var r = hz ? [sx + 5, sy - 3.3, L - 10, 6.6] : [sx - 3.3, sy + 5, 6.6, L - 10], hd = hz ? [sx + L - 8.5, sy] : [sx, sy + 8.5];
      if(mode === "ghost") return '<rect x="' + r[0] + '" y="' + r[1] + '" width="' + r[2] + '" height="' + r[3] + '" rx="2" fill="none" stroke="#555" stroke-width="1" stroke-dasharray="3 2"/>';
      return '<rect x="' + r[0] + '" y="' + r[1] + '" width="' + r[2] + '" height="' + r[3] + '" rx="2" fill="' + (mode === "moved" ? "#111" : "#fff") + '" stroke="#111" stroke-width="1.3"/><circle cx="' + hd[0] + '" cy="' + hd[1] + '" r="3.6" fill="#111"/>';
    }
    T.forEach(function(tk, i){
      if(i === P.eq){ parts += '<rect x="' + (x + 4) + '" y="' + (L - 9) + '" width="30" height="5" fill="#111"/><rect x="' + (x + 4) + '" y="' + (L + 4) + '" width="30" height="5" fill="#111"/>'; x += 50; }
      if(tk.t === "o"){ var cx = x + 20, cy = L;
        "hv".split("").forEach(function(s){ var has = tk.s.indexOf(s) >= 0, mv = ans && P.to[0] === i && P.to[1] === s, gh = ans && P.from[0] === i && P.from[1] === s;
          var sx = s === "h" ? cx - 20 : cx, sy = s === "h" ? cy : cy - 20; if(has) parts += stick(sx, sy, s === "h", mv ? "moved" : ""); else if(gh) parts += stick(sx, sy, s === "h", "ghost"); });
        x += 56; return; }
      SEGS.split("").forEach(function(s){ var p = POS[s], sx = x + p[0] * L, sy = 6 + p[1] * L, has = tk.s.indexOf(s) >= 0, mv = ans && P.to[0] === i && P.to[1] === s, gh = ans && P.from[0] === i && P.from[1] === s;
        if(has) parts += stick(sx, sy, !!p[2], mv ? "moved" : ""); else if(gh) parts += stick(sx, sy, !!p[2], "ghost"); });
      x += 62;
    });
    return svgOpen(x, 2 * L + 14) + parts + "</svg>";
  }
  var MTL = ["한 자리 덧셈", "한 자리 ±", "두 자리 답", "= 건너 옮기기", "두 자리 수"];
  KINDS.match = {name: "성냥개비 식", how: "틀린 식이에요. 성냥개비 딱 1개만 옮겨서 맞는 식을 만들어요. (＋를 −로 바꾸거나 숫자 모양을 바꿔도 돼요)", grade: false,
    label: function(lv){ return MTL[lv - 1]; },
    cap: function(){ return 6; }, most: function(){ return 40; },
    make: function(lv, used){ return makeMatch(lv, used); }, svg: matchSVG,
    foot: function(){ return "맞는 식: ______________________"; },
    ansCap: function(P){ return "검은 개비를 점선 자리에서 옮겨요"; }};

  /* ================= 📍 좌표 점 잇기 =================
     번호 차례로 점을 이으면 그림이 나와요. 학년: 기본 1사분면 · 중1 네 사분면(음수) · 중2 일차함수 식에서 좌표 구하기 · 중3 이차함수 식에서 좌표 구하기.
     그림은 0~10 칸 안의 정수 좌표로 그려 두었고, 문제마다 좌우 뒤집기·옮기기를 합니다. */
  var PICS = [
    ["집", [[[2, 1], [8, 1], [8, 6], [5, 9], [2, 6], [2, 1]]]],
    ["번개", [[[6, 10], [2, 5], [5, 5], [3, 0], [8, 6], [5, 6], [7, 10], [6, 10]]]],
    ["왕관", [[[1, 2], [9, 2], [10, 8], [7, 5], [5, 9], [3, 5], [0, 8], [1, 2]]]],
    ["화살표", [[[1, 4], [6, 4], [6, 2], [9, 5], [6, 8], [6, 6], [1, 6], [1, 4]]]],
    ["보석", [[[3, 8], [7, 8], [9, 6], [5, 1], [1, 6], [3, 8]], [[1, 6], [9, 6]]]],
    ["연필", [[[1, 4], [7, 4], [10, 5], [7, 6], [1, 6], [1, 4]], [[7, 4], [7, 6]]]],
    ["별", [[[5, 10], [6, 7], [9, 7], [7, 5], [8, 2], [5, 4], [2, 2], [3, 5], [1, 7], [4, 7], [5, 10]]]],
    ["하트", [[[5, 2], [1, 6], [1, 8], [2, 9], [4, 9], [5, 8], [6, 9], [8, 9], [9, 8], [9, 6], [5, 2]]]],
    ["물고기", [[[9, 5], [7, 7], [4, 7], [2, 5], [0, 7], [0, 3], [2, 5], [4, 3], [7, 3], [9, 5]]]],
    ["로켓", [[[5, 10], [7, 7], [7, 3], [9, 1], [6, 2], [4, 2], [1, 1], [3, 3], [3, 7], [5, 10]]]],
    ["돛단배", [[[1, 4], [9, 4], [7, 2], [3, 2], [1, 4]], [[5, 4], [5, 10], [8, 5], [5, 5]]]],
    ["고양이", [[[2, 1], [8, 1], [9, 4], [9, 9], [7, 7], [3, 7], [1, 9], [1, 4], [2, 1]]]],
    ["비행접시", [[[0, 4], [2, 6], [8, 6], [10, 4], [8, 2], [2, 2], [0, 4]], [[3, 6], [4, 8], [6, 8], [7, 6]]]],
    ["나무", [[[5, 10], [8, 7], [6, 7], [9, 4], [6, 4], [6, 1], [4, 1], [4, 4], [1, 4], [4, 7], [2, 7], [5, 10]]]],
    ["우산", [[[0, 5], [2, 8], [5, 9], [8, 8], [10, 5], [7, 6], [5, 5], [3, 6], [0, 5]], [[5, 5], [5, 1], [4, 0], [3, 1]]]],
    ["자동차", [[[0, 2], [0, 5], [2, 5], [3, 8], [7, 8], [8, 5], [10, 5], [10, 2], [0, 2]], [[3, 5], [4, 7], [6, 7], [7, 5], [3, 5]]]],
    ["로봇", [[[2, 1], [2, 5], [8, 5], [8, 1], [2, 1]], [[3, 5], [3, 9], [7, 9], [7, 5]], [[5, 9], [5, 10]], [[2, 4], [0, 2]], [[8, 4], [10, 2]]]],
    ["강아지", [[[1, 9], [3, 10], [7, 10], [9, 9], [9, 6], [7, 7], [7, 4], [6, 2], [4, 2], [3, 4], [3, 7], [1, 6], [1, 9]], [[4, 4], [5, 3], [6, 4]]]],
    ["나비", [[[5, 7], [2, 10], [0, 8], [1, 5], [5, 5], [1, 4], [0, 2], [2, 0], [5, 3]], [[5, 7], [8, 10], [10, 8], [9, 5], [5, 5], [9, 4], [10, 2], [8, 0], [5, 3]], [[5, 2], [5, 8]]]],
    ["성", [[[1, 1], [1, 8], [2, 8], [2, 7], [3, 7], [3, 8], [4, 8], [4, 6], [6, 6], [6, 8], [7, 8], [7, 7], [8, 7], [8, 8], [9, 8], [9, 1], [6, 1], [6, 3], [4, 3], [4, 1], [1, 1]]]],
    ["깃발 꽂은 성", [[[1, 1], [1, 6], [2, 6], [2, 5], [3, 5], [3, 6], [4, 6], [4, 5], [6, 5], [6, 6], [7, 6], [7, 5], [8, 5], [8, 6], [9, 6], [9, 1], [6, 1], [6, 3], [4, 3], [4, 1], [1, 1]], [[5, 5], [5, 10], [8, 9], [5, 8]]]],
    ["더듬이 나비", [[[5, 7], [2, 10], [0, 8], [1, 5], [5, 5], [1, 4], [0, 2], [2, 0], [5, 3]], [[5, 7], [8, 10], [10, 8], [9, 5], [5, 5], [9, 4], [10, 2], [8, 0], [5, 3]], [[5, 2], [5, 8]], [[5, 8], [4, 10]], [[5, 8], [6, 10]]]]
  ];
  function npts(p){ return p[1].reduce(function(a, s){ return a + s.length; }, 0); }
  var DLV = [[0, 8], [9, 11], [12, 15], [16, 22], [23, 99]];
  function dotPool(lv){ return PICS.filter(function(p){ var n = npts(p); return n >= DLV[lv - 1][0] && n <= DLV[lv - 1][1]; }); }
  /* 점 하나의 단서(학년별). 돌려줌: {t: 글, chk: 단서만으로 다시 계산한 [x, y]} */
  function clueFor(x, y, g, lv){
    if(g === 2){
      var a = pick([-3, -2, -1, 1, 2, 3]), b = y - a * x, f = "y=" + lin(a, b, "x");
      if(lv >= 3 && rnd(2)) return {t: f + " 위, y=" + ms(y), chk: [(y - b) / a, y]};
      return {t: f + " 위, x=" + ms(x), chk: [x, a * x + b]};
    }
    if(g === 3){
      var s = pick([1, -1]), p = lv >= 3 ? x - pick([-2, -1, 1, 2]) : 0, q = y - s * (x - p) * (x - p);
      var sq = p === 0 ? "x²" : "(x" + (p > 0 ? "−" + p : "+" + (-p)) + ")²", f2 = "y=" + (s < 0 ? "−" : "") + sq + (q ? (q < 0 ? "−" + (-q) : "+" + q) : "");
      return {t: f2 + " 위, x=" + ms(x), chk: [x, s * (x - p) * (x - p) + q]};
    }
    return {t: "(" + ms(x) + ", " + ms(y) + ")", chk: [x, y]};
  }
  function makeDots(lv, used, g){
    var pool = dotPool(lv), left = pool.filter(function(p){ return !used["dt" + p[0]]; }); if(!left.length) return null;
    var pc = pick(left); used["dt" + pc[0]] = 1;
    var flip = rnd(2) === 1, dx = g ? -5 + ri(-1, 1) : 0, dy = g ? -5 + ri(-1, 1) : 0, R = g ? [-6, 6] : [0, 10];
    var strokes = pc[1].map(function(st){ return st.map(function(p){ return [(flip ? 10 - p[0] : p[0]) + dx, p[1] + dy]; }); });
    var pts = [], no = 0;
    strokes.forEach(function(st, si){ st.forEach(function(p, k){ no++; var cl = clueFor(p[0], p[1], g, lv); pts.push({no: no, x: p[0], y: p[1], t: cl.t, chk: cl.chk, start: k === 0 && si > 0}); }); });
    if(!pts.every(function(p){ return p.chk[0] === p.x && p.chk[1] === p.y; })) return null;   // 단서로 다시 계산해 같은지 확인
    return {kind: "dots", g: g, name: pc[0], strokes: strokes, pts: pts, R: R};
  }
  function gridSVG(P, ox, oy, G, ans){
    var R = P.R, n = R[1] - R[0], u = G / n, s = "", X = function(v){ return ox + (v - R[0]) * u; }, Y = function(v){ return oy + G - (v - R[0]) * u; };
    for(var k = 0; k <= n; k++){ var v = R[0] + k; s += '<path d="M' + X(v) + " " + oy + "V" + (oy + G) + "M" + ox + " " + Y(v) + "H" + (ox + G) + '" stroke="#9aa4ae" stroke-width=".35"/>'; }
    var zx = R[0] <= 0 ? X(0) : ox, zy = R[0] <= 0 ? Y(0) : oy + G;
    s += '<path d="M' + (ox - 2) + " " + zy + "H" + (ox + G + 3) + "M" + zx + " " + (oy + G + 2) + "V" + (oy - 3) + '" stroke="#111" stroke-width=".9"/>';
    s += txt(ox + G + 3, zy - 1.5, "x", 4.2, ' font-style="italic"') + txt(zx + 3, oy - 1, "y", 4.2, ' font-style="italic"');
    var tf = Math.min(4.4, Math.max(3.1, u * 0.7));
    for(k = 0; k <= n; k++){ var w = R[0] + k; if(w === 0 && R[0] < 0){ s += txt(zx - 2.4, zy + 4.6, "O", tf); continue; }
      s += txt(X(w), zy + 4.6, ms(w), tf) + (w ? txt(zx - 2.8, Y(w) + 1.4, ms(w), tf) : ""); }
    if(ans){
      P.strokes.forEach(function(st){ s += '<path d="M' + st.map(function(p){ return X(p[0]) + " " + Y(p[1]); }).join("L") + '" fill="none" stroke="#111" stroke-width="1.3" stroke-linejoin="round"/>'; });
      P.pts.forEach(function(p){ s += '<circle cx="' + X(p.x) + '" cy="' + Y(p.y) + '" r=".9" fill="#111"/>'; });
    }
    return s;
  }
  function dotsSVG(P, ans){
    var G = 100, M = 7;
    return svgOpen(G + 2 * M, G + 2 * M) + gridSVG(P, M, M, G, ans) + "</svg>";
  }
  /* 점 목록은 그림 아래 여러 단으로 (그래서 좌표평면을 크게 뽑을 수 있음) */
  function dotsList(P){
    var long = P.g >= 2, n = P.pts.length, cls = long ? (n > 14 ? "dl l3" : "dl l2") : "dl";
    return '<span class="' + cls + '">' + P.pts.map(function(p){ return (p.start ? '<i class="sep">✏ 연필 떼고 새로 시작</i>' : "") + "<i><b>" + p.no + "</b> " + p.t + "</i>"; }).join("") + "</span>나타난 그림: ____________";
  }
  K.css("@media print{#pzprt .dl{display:block;columns:4;column-gap:5mm;text-align:left;font-weight:400;margin:0 0 1.5mm}#pzprt .dl.l2{columns:2}#pzprt .dl.l3{columns:3;font-size:8.5pt}#pzprt .dl i{display:block;font-style:normal;break-inside:avoid;line-height:1.35}#pzprt .dl i.sep{font-size:8pt;color:#333}#pzprt .dl b{font-weight:900;display:inline-block;min-width:1.4em}}");
  KINDS.dots = {name: "좌표 점 잇기", how: "점을 찍고 번호 차례로 선을 이어요. 무엇이 나타날까요?", grade: true,
    hows: {2: "식에 x(또는 y)를 넣어 좌표를 구하고, 점을 찍어 번호 차례로 이어요.", 3: "이차함수 식에 x를 넣어 y를 구하고, 점을 찍어 번호 차례로 이어요."},
    label: function(lv){ var d = DLV[lv - 1]; return "점 " + (lv === 5 ? d[0] + "개 이상" : d[0] ? d[0] + "~" + d[1] + "개" : d[1] + "개 이하"); },
    cap: function(){ return 2; }, most: function(lv){ return dotPool(lv).length; },
    make: function(lv, used, g){ return makeDots(lv, used, g); }, svg: dotsSVG,
    foot: dotsList};

  /* 출력 창 묶음 탭에 넣기 */
  var GR = K.PRINT.groups, IC = K.PRINT.icons;
  function into(g, k, icon){ GR.filter(function(x){ return x[0] === g; })[0][2].push(k); IC[k] = icon; }
  KINDS.dots.ansPer = 4;   // 정답 쪽 글씨가 6pt 아래로 안 내려가게
  into("num", "magic", "🪄"); into("num", "pyramid", "🔺"); into("num", "kakuro", "➕"); into("logic", "match", "🔥"); into("shape", "dots", "📍");
  K.PRINT.into = into;
  /* 시험용: 바깥(점검 스크립트)에서 부를 수 있게 */
  K.PRINT2 = {kkCount: kkCount, read: read, moves: moves, PICS: PICS, MCO: MCO, det3: det3, ORI: ORI};
})();
