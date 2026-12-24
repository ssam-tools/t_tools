/* 🖨 학습지 만들기 3단계 (v2.119) — 새 퍼즐 3종
   🎴 24 만들기 · 4️⃣ 4개의 4 · ✏️ 한붓그리기
   · g_nono.js 의 출력 창(K.PRINT)에 종류만 더합니다. 문제는 K.rnd(회차 번호 시드)로만 만듭니다.
   · 24 만들기·4개의 4는 답(식)이 여러 개일 수 있는 문제라, '답이 있는지'를 끝까지 계산해 확인하고 정답지에는 풀이 예시를 적습니다.
     24 만들기의 난이도(★)는 서로 다른 풀이 식의 수와 '중간에 분수가 꼭 나와야 하는지'로 정합니다.
   · 한붓그리기는 '홀수 점(이어진 선이 홀수 개인 점)이 0개 또는 2개면 된다'로 판단이 하나로 정해지고, 정답지에 그리는 순서 예시를 적습니다.
   · 학생 정보는 다루지 않습니다. */
(function(){
  "use strict";
  if(!K.PRINT || !K.PRINT.into) return;
  var KINDS = K.PRINT.kinds, ri = K.ri, pick = K.pick, shuffle = K.shuffle, rnd = K.rnd;

  /* ---------- 정확한 수: 분수 a + b√R (R은 문제마다 하나, 보통 b = 0) ---------- */
  function gcd(a, b){ a = Math.abs(a); b = Math.abs(b); while(b){ var t = a % b; a = b; b = t; } return a || 1; }
  function fr(n, d){ if(d < 0){ n = -n; d = -d; } var g = gcd(n, d); return [n / g, d / g]; }
  function fa(x, y){ return fr(x[0] * y[1] + y[0] * x[1], x[1] * y[1]); }
  function fm(x, y){ return fr(x[0] * y[0], x[1] * y[1]); }
  var Z = [0, 1];
  function E(a, b){ return {a: a, b: b || Z}; }
  function eAdd(x, y){ return E(fa(x.a, y.a), fa(x.b, y.b)); }
  function eNeg(x){ return E([-x.a[0], x.a[1]], [-x.b[0], x.b[1]]); }
  function eMul(x, y, R){ return E(fa(fm(x.a, y.a), fm(fm(x.b, y.b), [R, 1])), fa(fm(x.a, y.b), fm(x.b, y.a))); }
  function eZero(x){ return !x.a[0] && !x.b[0]; }
  function eInv(x, R){ var n = fa(fm(x.a, x.a), fm(fm(x.b, x.b), [-R, 1])); if(!n[0]) return null; var iv = [n[1], n[0]]; return E(fm(x.a, iv), fm([-x.b[0], x.b[1]], iv)); }
  function big(x){ return Math.abs(x.a[0]) > 1e6 || x.a[1] > 1e6 || Math.abs(x.b[0]) > 1e6 || x.b[1] > 1e6; }
  function isInt(x){ return !x.b[0] && x.a[1] === 1; }
  function key(x){ return x.a.join("/") + "|" + x.b.join("/"); }
  function ms(n){ return n < 0 ? "−" + (-n) : String(n); }
  function fs(f){ return f[1] === 1 ? ms(f[0]) : ms(f[0]) + "/" + f[1]; }
  function txt(x, y, s, f, ex){ return '<text x="' + (+x.toFixed(2)) + '" y="' + (+y.toFixed(2)) + '" font-size="' + (+f.toFixed(2)) + '" text-anchor="middle"' + (ex || "") + ">" + s + "</text>"; }
  function fit(s, w, f0){ return Math.min(f0, w / (0.58 * Math.max(1, s.length))); }
  function svgOpen(W, H){ return '<svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid meet" font-family="sans-serif" font-weight="700">'; }
  /* 식 이어 붙이기: p = 우선순위(수 3, ×÷ 2, +− 1). 필요한 괄호만 */
  function wrapL(x, p){ return x.p < p ? "(" + x.s + ")" : x.s; }
  function wrapR(x, p, strict){ return x.p < p || (strict && x.p === p) ? "(" + x.s + ")" : x.s; }
  function join(x, op, y){ var p = op === "+" || op === "−" ? 1 : 2; return {s: wrapL(x, p) + " " + op + " " + wrapR(y, p, op === "−" || op === "÷"), p: p}; }

  /* ================= 🎴 24 만들기 ================= */
  /* 카드 4장으로 만들 수 있는 모든 식을 끝까지 계산: 24가 되는 서로 다른 식, 중간에 정수가 아닌 수를 거치지 않는 식이 있는지 */
  function solve24(cards, R, target){
    var T = E([target, 1]), found = {}, easy = false;
    (function go(L){
      if(L.length === 1){ var x = L[0]; if(!x.v.b[0] && x.v.a[0] === T.a[0] && x.v.a[1] === 1){ found[x.s] = 1; if(!x.frac) easy = true; } return; }
      for(var i = 0; i < L.length; i++) for(var j = i + 1; j < L.length; j++){
        var A = L[i], B = L[j], rest = L.filter(function(_, k){ return k !== i && k !== j; }), outs = [];
        outs.push([eAdd(A.v, B.v), join(A, "+", B)]);
        outs.push([eAdd(A.v, eNeg(B.v)), join(A, "−", B)], [eAdd(B.v, eNeg(A.v)), join(B, "−", A)]);
        outs.push([eMul(A.v, B.v, R), join(A, "×", B)]);
        var ib = eInv(B.v, R), ia = eInv(A.v, R);
        if(ib) outs.push([eMul(A.v, ib, R), join(A, "÷", B)]); if(ia) outs.push([eMul(B.v, ia, R), join(B, "÷", A)]);
        outs.forEach(function(o){ if(big(o[0])) return; var v = o[0]; go(rest.concat([{v: v, s: o[1].s, p: o[1].p, frac: A.frac || B.frac || !isInt(v)}])); });
      }
    })(cards.map(function(c){ return {v: c.v, s: c.s, p: 3, frac: false}; }));
    var list = Object.keys(found).sort(function(a, b){ return a.length - b.length || (a < b ? -1 : 1); });
    return {n: list.length, list: list, easy: easy};
  }
  function card(v, s){ return {v: v, s: s}; }
  function nat(n){ return card(E([n, 1]), n < 0 ? "(" + ms(n) + ")" : String(n)); }
  /* 학년별 카드 4장 */
  /* 1~13 카드 중 '중간에 분수가 꼭 나와야' 24가 되는 16가지 (위 solve24로 모두 계산해 찾은 목록 · 만들 때 다시 확인) */
  var HARD24 = ["1-3-4-6", "1-4-5-6", "1-5-5-5", "1-6-6-8", "1-8-12-12", "2-2-11-11", "2-2-13-13", "2-3-5-12", "2-4-10-10", "2-5-5-10", "2-7-7-10", "3-3-7-7", "3-3-8-8", "4-4-7-7", "5-5-7-11", "5-7-7-11"];
  function deal24(g, lv){
    if(g === 0 && lv === 5){ var hd = shuffle(pick(HARD24).split("-").map(Number)); return {R: 1, c: hd.map(nat), lab: hd.map(String)}; }
    if(g === 1 && lv === 5){   // ★5: 분수를 거쳐야 하는 카드(위 16가지)에 음수 표시를 1~2장 붙임 (만들 때 다시 확인)
      var hn = shuffle(pick(HARD24).split("-").map(Number)).map(function(v){ return rnd(3) === 0 ? -v : v; });
      if(hn.every(function(v){ return v > 0; })) hn[rnd(4)] *= -1;
      return {R: 1, c: hn.map(nat), lab: hn.map(ms)};
    }
    if(g === 1){ var a = []; for(var i = 0; i < 4; i++){ var n = ri(1, 9) * (i < 2 || rnd(3) === 0 ? -1 : 1); a.push(n); } return {R: 1, c: shuffle(a).map(nat), lab: shuffle(a).map(ms)}; }
    if(g === 2){ var F = pick([[1, 2], [1, 3], [2, 3], [3, 2], [1, 4], [3, 4], [5, 2]]), cs = [card(E(F), "(" + fs(F) + ")")], lab = [fs(F)];
      var k = lv >= 4 ? 2 : 1; if(k === 2){ var F2 = pick([[1, 2], [1, 3], [3, 2], [2, 3]]); cs.push(card(E(F2), "(" + fs(F2) + ")")); lab.push(fs(F2)); }
      while(cs.length < 4){ var m = ri(1, 9); cs.push(nat(m)); lab.push(String(m)); } return {R: 1, c: cs, lab: lab}; }
    if(g === 3){ var R = pick([2, 3]), p = ri(1, 3), q = ri(1, 3); if(p === q) q = p === 3 ? 1 : p + 1;
      var s1 = "√" + (R * p * p), s2 = "√" + (R * q * q), c3 = [card(E(Z, [p, 1]), s1), card(E(Z, [q, 1]), s2)], l3 = [s1, s2];
      while(c3.length < 4){ var m3 = ri(1, 9); c3.push(nat(m3)); l3.push(String(m3)); } return {R: R, c: c3, lab: l3}; }
    var b = []; for(var j = 0; j < 4; j++) b.push(ri(1, lv >= 4 ? 13 : 9)); return {R: 1, c: b.map(nat), lab: b.map(String)};
  }
  /* ★: 풀이 식이 많을수록 쉬움. ★5(기본·중1)는 중간에 분수가 꼭 나오는 카드 */
  /* 단계 조건에서 얼마나 벗어났는지(0 = 딱 맞음). 300번 안에 딱 맞는 카드를 못 찾으면 가장 가까운 카드를 씀 */
  function miss24(lv, S, g){
    if(!S.n) return 1e9;
    if(lv === 5 && g !== 3) return g <= 1 ? (S.easy ? 1000 : 0) : Math.max(0, S.n - 4);
    if(lv === 5 && g === 3) return Math.abs(S.n - 1);
    var band = (g === 3 ? [[20, 1e9], [10, 19], [5, 9], [2, 4]] : [[40, 1e9], [16, 39], [6, 15], [1, 5]])[lv - 1];
    return ((g >= 2 || S.easy) ? 0 : 1000) + (S.n < band[0] ? band[0] - S.n : S.n > band[1] ? S.n - band[1] : 0);   // 중2·3은 카드에 분수·√가 있어 '분수 없이'는 따지지 않음
  }
  function fits24(lv, S, g){ return miss24(lv, S, g) === 0; }
  var C24 = {};   // 같은 카드는 다시 계산하지 않음
  function make24(lv, used, g){
    var best = null;
    for(var t = 0; t < 300; t++){
      var D = deal24(g, lv), k = "24|" + D.lab.slice().sort().join(","); if(used[k]) continue;
      var ck = D.R + "|" + D.c.map(function(c){ return c.s; }).sort().join(","), S = C24[ck] || (C24[ck] = solve24(D.c, D.R, 24)); if(!S.n) continue;
      var miss = miss24(lv, S, g);
      if(!best || miss < best.miss) best = {D: D, S: S, k: k, miss: miss};
      if(miss === 0) break;
    }
    if(!best) return null; used[best.k] = 1;
    return {kind: "make24", lab: best.D.lab, sol: best.S.list[0], nsol: best.S.n};
  }
  function cards24(P){ var W = 4 * 27 + 3 * 4, s = ""; P.lab.forEach(function(l, i){ var x = 2 + i * 31; s += '<rect x="' + x + '" y="2" width="27" height="34" rx="4" fill="#fff" stroke="#111" stroke-width="1.3"/>' + txt(x + 13.5, 24, l, fit(l, 23, 15)); }); return {s: s, W: W + 4}; }
  KINDS.make24 = {name: "24 만들기", how: "카드 4장의 수를 한 번씩 모두 써서 +, −, ×, ÷와 괄호로 24를 만들어요.", grade: true,
    hows: {3: "카드 4장을 한 번씩 모두 써서 +, −, ×, ÷와 괄호로 24를 만들어요. √끼리 곱하면 어떻게 될까요?"},
    label: function(lv){ return ["풀이 많음", "풀이 여럿", "풀이 몇 개", "풀이 적음", "분수를 거쳐야"][lv - 1]; },
    cap: function(){ return 6; }, most: function(){ return 60; },
    make: function(lv, used, g){ return make24(lv, used, g); },
    svg: function(P, ans){ var c = cards24(P), H = ans ? 56 : 58, s = svgOpen(c.W, H) + c.s;
      if(ans) s += txt(c.W / 2, 50, P.sol + " = 24", fit(P.sol + " = 24", c.W - 4, 8.5));
      else s += '<path d="M4 54H' + (c.W - 18) + '" stroke="#111" stroke-width=".6"/>' + txt(c.W - 9, 54, "= 24", 6.5);
      return s + "</svg>"; },
    ansCap: function(P){ return P.nsol > 1 ? "풀이 예시 (다른 풀이도 맞아요)" : "풀이가 이것 하나예요"; }};

  /* ================= 4️⃣ 4개의 4 =================
     4를 꼭 네 번 써서 목표 수를 만들어요. 학년마다 쓸 수 있는 것이 늘어요.
     기본: + − × ÷ ( ) · 44처럼 이어 쓰기 / 중1: + 거듭제곱, 목표에 음수 / 중2: + 소수 .4 · 순환소수 .4̇(=4/9) / 중3: + 제곱근 √
     1개~4개로 만들 수 있는 모든 수를 짧은 식부터 모아 두고(끝까지 계산), 목표마다 가장 짧은 식을 정답 예시로 씁니다. */
  var FOUR = {};
  function fourTable(g){
    if(FOUR[g]) return FOUR[g];
    var S = [null, {}, {}, {}, {}];
    /* 같은 수를 만드는 식이 여럿이면 짧고 기본 셈만 쓴 식을 남김(√·거듭제곱·소수는 덜 쓰는 쪽) */
    function cost(s){ return s.length + 4 * ((s.match(/√/g) || []).length + (s.match(/⁴|\^/g) || []).length) + 2 * (s.match(/\.4/g) || []).length; }
    function put(k, v, s, p){ if(big(v) || v.b[0]) return; var kk = key(v), o = S[k][kk]; if(!o || cost(s) < cost(o.s)) S[k][kk] = {v: v, s: s, p: p}; }
    function sqrtOf(f){ if(f[0] < 0) return null; var a = Math.round(Math.sqrt(f[0])), b = Math.round(Math.sqrt(f[1])); return a * a === f[0] && b * b === f[1] ? [a, b] : null; }
    put(1, E([4, 1]), "4", 3); put(2, E([44, 1]), "44", 3); put(3, E([444, 1]), "444", 3); put(4, E([4444, 1]), "4444", 3);
    if(g >= 2){ put(1, E([2, 5]), ".4", 3); put(1, E([4, 9]), ".4̇", 3); put(2, E([22, 5]), "4.4", 3); }
    for(var k = 1; k <= 4; k++){
      for(var a = 1; a < k; a++){ var b = k - a;
        Object.keys(S[a]).forEach(function(ka){ var A = S[a][ka]; Object.keys(S[b]).forEach(function(kb){ var B = S[b][kb];
          if(a <= b){ var o = join(A, "+", B); put(k, eAdd(A.v, B.v), o.s, o.p); var m = join(A, "×", B); put(k, eMul(A.v, B.v, 1), m.s, m.p); }
          var d = join(A, "−", B); put(k, eAdd(A.v, eNeg(B.v)), d.s, d.p);
          var iv = eInv(B.v, 1); if(iv){ var q = join(A, "÷", B); put(k, eMul(A.v, iv, 1), q.s, q.p); }
          if(g >= 1 && B.v.a[1] === 1 && B.v.a[0] >= 2 && B.v.a[0] <= 4 && b === 1 && Math.abs(A.v.a[0]) <= 50 && !/[√⁴^]/.test(A.s)){   // 거듭제곱(지수는 4 하나로 만든 2~4)
            var pv = E([1, 1]); for(var e = 0; e < B.v.a[0]; e++) pv = eMul(pv, A.v, 1);
            var sup = {"4": "⁴", "√4": "^(√4)"}[B.s] || "^(" + B.s + ")"; put(k, pv, (A.p < 3 || A.s.indexOf("−") === 0 ? "(" + A.s + ")" : A.s) + sup, 3);
          }
        }); });
      }
      if(g >= 3) Object.keys(S[k]).forEach(function(kk){ var X = S[k][kk], r = sqrtOf(X.v.a); if(r && !/[√⁴^]/.test(X.s) && !(r[0] === X.v.a[0] && r[1] === X.v.a[1])) put(k, E(r), "√" + (X.p < 3 ? "(" + X.s + ")" : X.s), 3); });
    }
    return (FOUR[g] = S[4]);
  }
  function fourAns(g, t){ var o = fourTable(g)[key(E([t, 1]))]; return o ? o.s : null; }
  var FBAND = [[0, 9], [10, 20], [21, 40], [41, 70], [71, 120]];
  function makeFours(lv, used, g){
    var B = FBAND[lv - 1], pool = [];
    for(var t = B[0]; t <= B[1]; t++){ if(fourAns(g, t) && !used["f4" + t]) pool.push(t); if(g >= 1 && t > 0 && t <= 20 && lv <= 2 && fourAns(g, -t) && !used["f4" + (-t)]) pool.push(-t); }
    if(pool.length < 3) return null;
    if(pool.length > 5 && pool.length < 8) pool = shuffle(pool).slice(0, Math.ceil(pool.length / 2));   // 남은 것이 적으면 두 묶음으로 나눔
    var pk = shuffle(pool).slice(0, 5).sort(function(a, b){ return Math.abs(a) - Math.abs(b) || a - b; });
    pk.forEach(function(t){ used["f4" + t] = 1; });
    return {kind: "fours", g: g, ts: pk, ans: pk.map(function(t){ return fourAns(g, t); })};
  }
  var TOOLS = ["+ − × ÷ ( ) · 44처럼 이어 쓰기", "+ 거듭제곱(예: 4⁴)", "+ 소수 .4 · 4.4, 순환소수 .4̇(=4/9)", "+ 제곱근(예: √4)"];
  function toolsOf(g){ return TOOLS.slice(0, (g || 0) + 1).join(" "); }
  KINDS.fours = {name: "4개의 4", how: "4를 꼭 네 번 써서 오른쪽 수를 만들어요. 쓸 수 있는 것은 아래에 적혀 있어요.", grade: true,
    label: function(lv){ var b = FBAND[lv - 1]; return b[0] + "~" + b[1]; },
    cap: function(){ return 4; },
    most: function(lv, g){ var B = FBAND[lv - 1], n = 0, gg = g === "mix" || g == null ? 0 : g; for(var t = B[0]; t <= B[1]; t++){ if(fourAns(gg, t)) n++; if(gg >= 1 && t > 0 && t <= 20 && lv <= 2 && fourAns(gg, -t)) n++; } return Math.max(1, Math.floor(n / 5) + (n % 5 >= 3 ? 1 : 0)); },
    make: function(lv, used, g){ return makeFours(lv, used, g); },
    svg: function(P, ans){ var n = P.ts.length, H = n * 16 + 4, W = 150, s = svgOpen(W, H);
      P.ts.forEach(function(t, i){ var y = 4 + i * 16;
        if(ans){ var e = P.ans[i] + " = " + ms(t); s += '<text x="4" y="' + (y + 10) + '" font-size="' + fit(e, W - 8, 8.5).toFixed(2) + '">' + e + "</text>"; return; }
        s += '<text x="4" y="' + (y + 10) + '" font-size="7" fill="#9aa4ae" font-weight="400">4  4  4  4</text><path d="M4 ' + (y + 13) + "H" + (W - 30) + '" stroke="#111" stroke-width=".5"/>' + '<text x="' + (W - 26) + '" y="' + (y + 11) + '" font-size="9">= ' + ms(t) + "</text>"; });
      return s + "</svg>"; },
    foot: function(P){ return "쓸 수 있는 것: " + toolsOf(P.g); }};

  /* ================= ✏️ 한붓그리기 =================
     격자 위의 점을 선으로 이은 그림. 연필을 떼지 않고 모든 선을 한 번씩만 지나게 그릴 수 있을까?
     이어진 그림에서 홀수 점이 0개 또는 2개일 때만 된다(오일러). 정답지에는 그리는 순서(선마다 번호)를 적습니다. */
  var EG = [[3, 2, 0], [3, 3, 0], [3, 3, 1], [4, 3, 1], [4, 4, 1]];   // [가로 점, 세로 점, 대각선 씀]
  var ABC = "ABCDEFGHIJKLMNOP";
  function makeEuler(lv, used){
    var c = EG[lv - 1], w = c[0], hh = c[1], want = rnd(3) ? "yes" : "no";
    for(var t = 0; t < 3000; t++){
      var cand = [], E2 = [];
      for(var y = 0; y < hh; y++) for(var x = 0; x < w; x++){ var i = y * w + x; if(x < w - 1) cand.push([i, i + 1]); if(y < hh - 1) cand.push([i, i + w]); }
      if(c[2]) for(var y2 = 0; y2 < hh - 1; y2++) for(var x2 = 0; x2 < w - 1; x2++){ if(rnd(3)) continue; var a = y2 * w + x2; cand.push(rnd(2) ? [a, a + w + 1] : [a + 1, a + w]); }   // 한 칸에 대각선은 하나만(선이 엇갈리지 않게)
      var keep = 0.55 + lv * 0.06; cand.forEach(function(e){ if(K.rnd(1000) / 1000 < keep) E2.push(e); });
      var deg = {}, adj = {}; E2.forEach(function(e){ deg[e[0]] = (deg[e[0]] || 0) + 1; deg[e[1]] = (deg[e[1]] || 0) + 1; (adj[e[0]] = adj[e[0]] || []).push(e[1]); (adj[e[1]] = adj[e[1]] || []).push(e[0]); });
      var vs = Object.keys(deg).map(Number); if(vs.length < w * hh - 1) continue;
      var seen = {}, st = [vs[0]]; seen[vs[0]] = 1; while(st.length){ var u = st.pop(); adj[u].forEach(function(v){ if(!seen[v]){ seen[v] = 1; st.push(v); } }); }
      if(Object.keys(seen).length !== vs.length) continue;                         // 하나로 이어진 그림만
      var odd = vs.filter(function(v){ return deg[v] % 2; }), ok = odd.length <= 2;
      if((want === "yes") !== ok) continue;
      if(ok && odd.length === 0 && lv >= 3 && rnd(2)) continue;                   // 어려운 단계는 홀수 점 2개짜리를 더 많이
      var k = "eu" + E2.map(function(e){ return e.join("-"); }).sort().join(","); if(used[k]) continue; used[k] = 1;
      var names = {}; vs.sort(function(a, b){ return a - b; }).forEach(function(v, n){ names[v] = ABC[n]; });
      var path = ok ? euPath(E2, odd.length ? odd[0] : vs[0]) : null;
      return {kind: "euler", w: w, h: hh, edges: E2, vs: vs, names: names, odd: odd, ok: ok, path: path, name: ok ? "된다" : "안 된다"};
    }
    return null;
  }
  /* 히어홀저: 모든 선을 한 번씩 지나는 길 (점 차례) */
  function euPath(edges, s){
    var adj = {}, usedE = edges.map(function(){ return false; });
    edges.forEach(function(e, i){ (adj[e[0]] = adj[e[0]] || []).push([e[1], i]); (adj[e[1]] = adj[e[1]] || []).push([e[0], i]); });
    var stack = [s], out = [];
    while(stack.length){ var u = stack[stack.length - 1], nx = (adj[u] || []).filter(function(x){ return !usedE[x[1]]; })[0];
      if(nx){ usedE[nx[1]] = true; stack.push(nx[0]); } else out.push(stack.pop()); }
    return out.reverse();
  }
  function eulerSVG(P, ans){
    var U = 30, M = 8, W = (P.w - 1) * U + 2 * M, H = (P.h - 1) * U + 2 * M, s = svgOpen(W, H);
    function pt(i){ return [M + (i % P.w) * U, M + Math.floor(i / P.w) * U]; }
    P.edges.forEach(function(e){ var a = pt(e[0]), b = pt(e[1]); s += '<path d="M' + a[0] + " " + a[1] + "L" + b[0] + " " + b[1] + '" stroke="#111" stroke-width="1.6"/>'; });
    if(ans && P.path) for(var k = 0; k + 1 < P.path.length; k++){ var a2 = pt(P.path[k]), b2 = pt(P.path[k + 1]), mx = (a2[0] * 0.55 + b2[0] * 0.45), my = (a2[1] * 0.55 + b2[1] * 0.45);
      s += '<circle cx="' + mx + '" cy="' + my + '" r="3.6" fill="#fff" stroke="#111" stroke-width=".5"/>' + txt(mx, my + 1.6, String(k + 1), k + 1 >= 10 ? 3.6 : 4.4); }
    P.vs.forEach(function(v){ var p = pt(v), od = ans && P.odd.indexOf(v) >= 0;
      s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (od ? 2.8 : 2) + '" fill="' + (od ? "#fff" : "#111") + '" stroke="#111" stroke-width="1.2"/>';
      s += txt(p[0] - 4.2, p[1] - 3, P.names[v], 5, ' font-weight="800" stroke="#fff" stroke-width="1.6" paint-order="stroke"'); });
    return s + "</svg>";
  }
  KINDS.euler = {name: "한붓그리기", how: "연필을 떼지 않고, 모든 선을 한 번씩만 지나서 그릴 수 있을까요? 점마다 이어진 선의 수를 세어 보세요.", grade: false,
    label: function(lv){ var c = EG[lv - 1]; return "점 " + c[0] * c[1] + "개" + (c[2] ? "·대각선" : ""); },
    cap: function(){ return 6; }, most: function(){ return 40; },
    make: function(lv, used){ return makeEuler(lv, used); }, svg: eulerSVG,
    foot: function(){ return "된다 / 안 된다 · 시작할 점: ____ · 홀수 점: ______"; },
    ansCap: function(P){ return P.ok ? (P.odd.length ? "홀수 점 " + P.odd.map(function(v){ return P.names[v]; }).join("·") + " → " + P.names[P.path[0]] + "에서 시작, 번호 차례로" : "홀수 점 없음 → 아무 점에서나 시작, 예: 번호 차례로") : "홀수 점 " + P.odd.length + "개(○ 표시) → 안 돼요"; }};

  K.PRINT.into("num", "make24", "🎴"); K.PRINT.into("num", "fours", "4️⃣"); K.PRINT.into("shape", "euler", "✏️");
  K.PRINT3 = {solve24: solve24, fourTable: fourTable, euPath: euPath};
})();
