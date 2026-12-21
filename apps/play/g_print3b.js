/* 🖨 학습지 만들기 3단계 나머지 (v2.120) — 새 퍼즐 3종
   🕵️ 복면산 · 🧭 연산 미로 · 🔐 시저 암호
   · g_nono.js 의 출력 창(K.PRINT)에 종류만 더합니다. 문제는 K.rnd(회차 번호 시드)로만 만듭니다.
   · 복면산: 글자 → 숫자 짝이 정말 하나뿐인지 끝까지 세어 확인한 문제만 냅니다(힌트 글자를 주어서라도 하나로 맞춤).
   · 연산 미로: '값이 ○인 칸만 지나는 길'이 출발→도착 하나뿐인지 모든 길을 세어 확인합니다.
   · 시저 암호: 규칙대로 풀면 원래 글자가 하나로 정해지는 암호(일차식 암호는 26으로 나눈 나머지가 서로 다른 a만 씀).
   · 학생 정보는 다루지 않습니다. */
(function(){
  "use strict";
  if(!K.PRINT || !K.PRINT.into) return;
  var KINDS = K.PRINT.kinds, ri = K.ri, pick = K.pick, shuffle = K.shuffle, rnd = K.rnd;
  function ms(n){ return n < 0 ? "−" + (-n) : String(n); }
  function gcd(a, b){ a = Math.abs(a); b = Math.abs(b); while(b){ var t = a % b; a = b; b = t; } return a || 1; }
  function txt(x, y, s, f, ex){ return '<text x="' + (+x.toFixed(2)) + '" y="' + (+y.toFixed(2)) + '" font-size="' + (+f.toFixed(2)) + '" text-anchor="middle"' + (ex || "") + ">" + s + "</text>"; }
  function fit(s, w, f0){ return Math.min(f0, w / (0.58 * Math.max(1, s.length))); }
  function svgOpen(W, H){ return '<svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid meet" font-family="sans-serif" font-weight="700">'; }
  function esc(s){ return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }

  /* ================= 🕵️ 복면산 =================
     같은 글자는 같은 수, 다른 글자는 다른 수. 맨 앞 글자는 0이 아님. 덧셈·뺄셈·곱셈의 세로셈. */
  var LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ";   // I·L·O는 1·0과 헷갈려서 뺌
  function leadSet(ws){ var o = {}; ws.forEach(function(w){ o[w[0]] = 1; }); return o; }
  /* 덧셈 add[0]+add[1]+… = tot 의 풀이 수(limit까지만 셈). given: 이미 알려 준 글자→수 */
  function cntAdd(add, tot, given, limit){
    var L = tot.length, lead = leadSet(add.concat([tot])), asg = {}, used = {}, n = 0, i;
    for(i = 0; i < add.length; i++) if(add[i].length > L) return 0;
    Object.keys(given).forEach(function(c){ asg[c] = given[c]; used[given[c]] = c; });
    function col(ci, carry){
      if(n >= limit) return;
      if(ci === L){ if(!carry) n++; return; }
      var ls = [];
      add.concat([tot]).forEach(function(w){ var c = w[w.length - 1 - ci]; if(c && asg[c] == null && ls.indexOf(c) < 0) ls.push(c); });
      (function place(k){
        if(n >= limit) return;
        if(k === ls.length){
          var s = carry; add.forEach(function(w){ var c = w[w.length - 1 - ci]; if(c) s += asg[c]; });
          if(s % 10 === asg[tot[L - 1 - ci]]) col(ci + 1, Math.floor(s / 10));
          return;
        }
        for(var d = lead[ls[k]] ? 1 : 0; d <= 9; d++){ if(used[d] != null) continue; asg[ls[k]] = d; used[d] = ls[k]; place(k + 1); delete asg[ls[k]]; delete used[d]; }
      })(0);
    }
    col(0, 0); return n;
  }
  /* 곱셈 A×B=C */
  function cntMul(A, B, C, given, limit){
    var lead = leadSet([A, B, C]), asg = {}, used = {}, n = 0, ls = [];
    Object.keys(given).forEach(function(c){ asg[c] = given[c]; used[given[c]] = c; });
    (A + B).split("").forEach(function(c){ if(asg[c] == null && ls.indexOf(c) < 0) ls.push(c); });
    function num(w){ var v = 0; for(var i = 0; i < w.length; i++) v = v * 10 + asg[w[i]]; return v; }
    (function place(k){
      if(n >= limit) return;
      if(k === ls.length){
        var ps = String(num(A) * num(B)); if(ps.length !== C.length) return;
        var add = [], ok = true;
        for(var j = 0; j < C.length && ok; j++){ var c = C[j], d = +ps[j];
          if(asg[c] != null){ if(asg[c] !== d) ok = false; }
          else if(used[d] != null) ok = false;
          else { asg[c] = d; used[d] = c; add.push(c); } }
        if(ok) n++;
        add.forEach(function(c){ delete used[asg[c]]; delete asg[c]; });
        return;
      }
      for(var d = lead[ls[k]] ? 1 : 0; d <= 9; d++){ if(used[d] != null) continue; asg[ls[k]] = d; used[d] = ls[k]; place(k + 1); delete asg[ls[k]]; delete used[d]; }
    })(0);
    return n;
  }
  function cntEq(eq, given, limit){
    if(eq.op === "+") return cntAdd(eq.ws, eq.res, given, limit);
    if(eq.op === "−") return cntAdd([eq.ws[1], eq.res], eq.ws[0], given, limit);
    return cntMul(eq.ws[0], eq.ws[1], eq.res, given, limit);
  }
  /* 수 식 → 글자 식 */
  function lettered(op, nums, resN){
    var all = nums.concat([resN]).join("").split("").filter(function(c, i, a){ return a.indexOf(c) === i; }), ls = shuffle(LETTERS.split("")), mp = {};
    all.forEach(function(d, i){ mp[d] = ls[i]; });
    function w(n){ return String(n).split("").map(function(d){ return mp[d]; }).join(""); }
    var map = {}; Object.keys(mp).forEach(function(d){ map[mp[d]] = +d; });
    return {op: op, ws: nums.map(w), res: w(resN), nums: nums, resN: resN, map: map};
  }
  function numOf(len, pool){ var s = "", i; for(i = 0; i < len; i++){ var d; do d = pick(pool); while(!i && !d); s += d; } return +s; }
  /* ★별 문제 모양: op, 수 자릿수, 쓸 수 있는 숫자 가짓수(작을수록 같은 글자가 자주 나와 풀기 쉬움), 힌트 글자 수 한도 */
  var CSPEC = [
    {kinds: [{op: "+", lens: [2, 2]}], pool: [4, 5], hints: 2},
    {kinds: [{op: "+", lens: [3, 2]}, {op: "+", lens: [3, 3]}], pool: [5, 6], hints: 1},
    {kinds: [{op: "+", lens: [3, 3]}, {op: "−", lens: [3, 3]}, {op: "−", lens: [4, 3]}], pool: [5, 7], hints: 1},
    {kinds: [{op: "+", lens: [3, 3, 3]}, {op: "×", lens: [2, 1]}, {op: "×", lens: [3, 1]}], pool: [5, 7], hints: 1},
    {kinds: [{op: "+", lens: [4, 4]}, {op: "×", lens: [3, 2]}, {op: "+", lens: [4, 3, 3]}], pool: [7, 9], hints: 0}
  ];
  /* 유명한 글자 셈: 하나뿐인 풀이인지 처음 쓸 때 직접 세어 보고, 아니면 쓰지 않음 */
  var WORDS = [["+", "SEND", "MORE", "MONEY"], ["+", "CROSS", "ROADS", "DANGER"], ["+", "EAT", "THAT", "APPLE"], ["+", "FORTY", "TEN", "TEN", "SIXTY"], ["+", "WRONG", "WRONG", "RIGHT"], ["+", "DONALD", "GERALD", "ROBERT"], ["+", "BASE", "BALL", "GAMES"], ["+", "NO", "GUN", "NO", "HUNT"], ["+", "TWO", "TWO", "FOUR"], ["+", "SO", "MANY", "MORE", "MONEY"]];
  var WOK = null;
  function wordOK(){
    if(WOK) return WOK; WOK = [];
    WORDS.forEach(function(w){ var ws = w.slice(1, -1), res = w[w.length - 1], bad = ws.concat([res]).join("").split("").filter(function(c, i, a){ return a.indexOf(c) === i; }).length > 10;
      if(!bad && cntAdd(ws, res, {}, 2) === 1) WOK.push({op: "+", ws: ws, res: res, map: null, words: true}); });
    return WOK;
  }
  function solveMap(eq){   // 답(글자→수) 하나를 찾아 돌려줌
    var ls = (eq.ws.join("") + eq.res).split("").filter(function(c, i, a){ return a.indexOf(c) === i; }), asg = {}, used = {}, lead = leadSet(eq.ws.concat([eq.res])), found = null;
    (function place(k){
      if(found) return;
      if(k === ls.length){ function v(w){ var x = 0; for(var i = 0; i < w.length; i++) x = x * 10 + asg[w[i]]; return x; }
        var a = eq.ws.map(v), r = v(eq.res), ok = eq.op === "+" ? a.reduce(function(s, x){ return s + x; }, 0) === r : eq.op === "−" ? a[0] - a[1] === r : a[0] * a[1] === r;
        if(ok) found = JSON.parse(JSON.stringify(asg)); return; }
      for(var d = lead[ls[k]] ? 1 : 0; d <= 9; d++){ if(used[d]) continue; asg[ls[k]] = d; used[d] = 1; place(k + 1); delete asg[ls[k]]; delete used[d]; }
    })(0);
    return found;
  }
  function makeCrypt(lv, used){
    var sp = CSPEC[lv - 1], tries, eq, hints, key;
    if(lv >= 4 && rnd(3) === 0){
      var wl = wordOK().filter(function(w){ return !used["cr" + w.ws.join("+") + w.res]; });
      if(wl.length){ eq = pick(wl); key = "cr" + eq.ws.join("+") + eq.res; used[key] = 1; eq = {op: "+", ws: eq.ws, res: eq.res, map: solveMap(eq), words: true}; return crPuzzle(eq, [], lv); }
    }
    for(tries = 0; tries < 700; tries++){
      var kd = pick(sp.kinds), pool = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, ri(sp.pool[0], sp.pool[1])), nums = [], resN;
      if(kd.op === "+"){ nums = kd.lens.map(function(l){ return numOf(l, pool); }); resN = nums.reduce(function(s, x){ return s + x; }, 0); if(String(resN).length > kd.lens[0] + 1) continue; }
      else if(kd.op === "−"){ var b = numOf(kd.lens[1], pool), c = numOf(kd.lens[0] === kd.lens[1] ? kd.lens[1] : kd.lens[0] - 1, pool), a2 = b + c; if(String(a2).length !== kd.lens[0]) continue; nums = [a2, b]; resN = c; }
      else { nums = kd.lens.map(function(l){ return numOf(l, pool); }); resN = nums[0] * nums[1]; }
      var E = lettered(kd.op, nums, resN), all = Object.keys(E.map);
      if(all.length < 4 || all.length > 10) continue;
      key = "cr" + E.ws.join("+") + E.res; if(used[key]) continue;
      if(cntEq(E, {}, 2) === 1){ used[key] = 1; return crPuzzle(E, [], lv); }
      if(sp.hints){
        var ord = shuffle(all), given = {}, hl = [], ok = false;
        for(var h = 0; h < sp.hints && !ok; h++){ given[ord[h]] = E.map[ord[h]]; hl.push(ord[h]); var c2 = cntEq(E, given, 2); if(c2 === 1) ok = true; else if(c2 === 0) break; }
        if(ok){ used[key] = 1; return crPuzzle(E, hl, lv); }
      }
    }
    return null;
  }
  function crPuzzle(E, hl, lv){ return {kind: "crypt", op: E.op, ws: E.ws, res: E.res, map: E.map, hints: hl, words: !!E.words}; }
  function cryptSVG(P, ans){
    var rows = P.ws.slice(), cw = 11, rh = 14, mx = Math.max(P.res.length, Math.max.apply(null, P.ws.map(function(w){ return w.length; }))), W = (mx + 2) * cw + 6, H = (rows.length + 1) * rh + 8 + (ans ? 14 : 0), s = svgOpen(W, H);
    function sh(w){ return ans ? w.split("").map(function(c){ return P.map[c]; }).join("") : w; }
    function row(w, y){ var t = sh(w); for(var j = 0; j < t.length; j++) s += txt(W - 4 - cw / 2 - (t.length - 1 - j) * cw, y, t[j], 10.5); }
    rows.forEach(function(w, i){ row(w, 4 + (i + 1) * rh - 3); });
    var opY = 4 + rows.length * rh - 3; s += txt(6, opY, P.op, 10.5);
    var ly = 4 + rows.length * rh + 1; s += '<path d="M2 ' + ly + "H" + (W - 2) + '" stroke="#111" stroke-width="1.2"/>';
    row(P.res, ly + rh - 2);
    if(ans){ var ks = Object.keys(P.map).sort(), t2 = ks.map(function(c){ return c + "=" + P.map[c]; }).join("  "); s += txt(W / 2, H - 3, t2, fit(t2, W - 4, 6.4), ' font-weight="600"'); }
    return s + "</svg>";
  }
  KINDS.crypt = {name: "복면산", how: "같은 글자는 같은 수, 다른 글자는 다른 수예요. 글자 대신 알맞은 수를 넣어 셈을 맞춰요. (맨 앞 글자는 0이 아니에요)", grade: false,
    label: function(lv){ return ["두 자리 덧셈", "세 자리 덧셈", "덧셈·뺄셈", "곱셈·세 수", "큰 수·곱셈"][lv - 1]; },
    cap: function(){ return 6; }, most: function(){ return 60; },
    make: function(lv, used){ return makeCrypt(lv, used); },
    svg: cryptSVG,
    foot: function(P){ return P.hints.length ? "힌트: " + P.hints.map(function(c){ return c + " = " + P.map[c]; }).join(" , ") : "힌트 없음 · 글자 " + Object.keys(P.map).length + "개"; },
    ansCap: function(P){ return "글자 " + Object.keys(P.map).length + "개 · 답은 하나뿐"; }};

  /* ================= 🧭 연산 미로 =================
     칸마다 식이 적혀 있어요. 값이 정해진 수인 칸만 밟고 출발 → 도착(위·아래·왼쪽·오른쪽으로 한 칸씩).
     그 칸들로 이어지는 길은 하나뿐이고, 막다른 길이 몇 개 섞여 있어요. */
  var MDIM = [[4, 4], [5, 5], [5, 5], [6, 6], [7, 7]], MBR = [1, 0, 2, 3, 5], MMIN = [7, 11, 13, 17, 23];
  function nbr(i, w, h){ var x = i % w, y = (i - x) / w, r = []; if(x > 0) r.push(i - 1); if(x < w - 1) r.push(i + 1); if(y > 0) r.push(i - w); if(y < h - 1) r.push(i + w); return r; }
  function inducedPath(w, h, minLen){
    var goal = w * h - 1, path = [0], on = {0: 1}, budget = 5000, found = null;
    function go(){
      var cur = path[path.length - 1];
      if(cur === goal){ if(path.length >= minLen){ found = path.slice(); return true; } return false; }
      if(--budget < 0) return false;
      var o = shuffle(nbr(cur, w, h));
      for(var k = 0; k < o.length; k++){ var c = o[k];
        if(on[c] || nbr(c, w, h).some(function(d){ return d !== cur && on[d]; })) continue;
        path.push(c); on[c] = 1; if(go()) return true; path.pop(); delete on[c]; }
      return false;
    }
    go(); return found;
  }
  function countPaths(T, w, h, limit){   // 출발→도착 단순 경로 수
    var goal = w * h - 1, seen = {}, n = 0;
    (function go(c){ if(n >= limit) return; if(c === goal){ n++; return; } seen[c] = 1; nbr(c, w, h).forEach(function(d){ if(T[d] && !seen[d]) go(d); }); delete seen[c]; })(0);
    return n;
  }
  function divs(n){ var r = []; n = Math.abs(n); for(var d = 1; d <= n; d++) if(n % d === 0) r.push(d); return r; }
  /* ---- 값이 v인 식 만들기 (학년별) ---- */
  function first(c){ var o = shuffle(c); for(var i = 0; i < o.length; i++){ var r = o[i](); if(r) return r; } return null; }
  function ex0(v, lv){
    var c = [
      function(){ if(v < 2) return null; var x = ri(1, v - 1); return x + " + " + (v - x); },
      function(){ var y = ri(1, 20); return (v + y) + " − " + y; },
      function(){ var f = divs(v).filter(function(d){ return d > 1 && d < v; }); if(!f.length) return null; var d = pick(f); return d + " × " + (v / d); },
      function(){ var y = ri(2, 9); return v * y > 99 ? null : (v * y) + " ÷ " + y; }];
    if(lv >= 3){
      c.push(function(){ var x = ri(2, 9), y = ri(2, 9), z = v - x * y; if(z === 0 || Math.abs(z) > 20) return null; return x + " × " + y + (z > 0 ? " + " + z : " − " + (-z)); });
      c.push(function(){ var y = ri(2, 9), z = ri(2, 9), x = v - y * z; return x < 1 || x > 30 ? null : x + " + " + y + " × " + z; });
    }
    if(lv >= 4) c.push(function(){ var z = ri(2, 6); if(v % z || v / z < 2) return null; var x = ri(1, v / z - 1); return "(" + x + " + " + (v / z - x) + ") × " + z; });
    if(lv >= 5) c.push(function(){ var x = ri(2, 9), z = v - x * x; return z < 1 || z > 30 ? null : x + "² + " + z; });
    return first(c) || v + " + 0";
  }
  function f1(x){ return x < 0 ? "−" + (-x) : String(x); }
  function fp(x){ return x < 0 ? "(−" + (-x) + ")" : String(x); }
  function sgn(){ return rnd(2) ? 1 : -1; }
  function ex1(v, lv){
    var c = [
      function(){ var x = ri(-15, 15), y = v - x; return !x || !y ? null : f1(x) + " + " + fp(y); },
      function(){ var y = ri(-12, 12), x = v + y; return !x || !y ? null : f1(x) + " − " + fp(y); },
      function(){ if(!v) return null; var d = pick(divs(v)), x = sgn() * d, y = v / x; return fp(x) + " × " + fp(y); },
      function(){ var y = sgn() * ri(2, 9), x = v * y; return !v || Math.abs(x) > 90 ? null : fp(x) + " ÷ " + fp(y); }];
    if(lv >= 3) c.push(function(){ var x = sgn() * ri(2, 7), y = sgn() * ri(2, 6), z = v - x * y; return !z || Math.abs(z) > 20 ? null : fp(x) + " × " + fp(y) + " + " + fp(z); });
    if(lv >= 4) c.push(function(){ var z = sgn() * ri(2, 5); if(!v || v % z) return null; var s = v / z, x = ri(-9, 9), y = s - x; return !x || !y ? null : "(" + f1(x) + " + " + fp(y) + ") × " + fp(z); });
    if(lv >= 5) c.push(function(){ var x = ri(2, 6), y = v - x * x; return !y || Math.abs(y) > 30 ? null : "(−" + x + ")² + " + fp(y); });
    return first(c) || f1(v) + " + 0";
  }
  /* 분수: [분자, 분모] */
  function fr(n, d){ if(d < 0){ n = -n; d = -d; } var g = gcd(n, d); return [n / g, d / g]; }
  function fadd(a, b){ return fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]); }
  function fneg(a){ return [-a[0], a[1]]; }
  function fmul(a, b){ return fr(a[0] * b[0], a[1] * b[1]); }
  function finv(a){ return a[0] ? fr(a[1], a[0]) : null; }
  function fnice(a){ return a && a[0] !== 0 && a[1] <= 12 && Math.abs(a[0]) <= 24; }
  function fs(a, par){ var t = a[1] === 1 ? String(Math.abs(a[0])) : Math.abs(a[0]) + "/" + a[1]; return a[0] < 0 ? (par ? "(−" + t + ")" : "−" + t) : t; }
  function fkey(a){ return a[0] + "/" + a[1]; }
  var FPOOL = null;
  function fpool(){ if(FPOOL) return FPOOL; FPOOL = []; [2, 3, 4, 5, 6, 8].forEach(function(q){ for(var p = 1; p <= 2 * q; p++) if(gcd(p, q) === 1){ FPOOL.push([p, q]); FPOOL.push([-p, q]); } }); for(var n = 1; n <= 6; n++){ FPOOL.push([n, 1]); FPOOL.push([-n, 1]); } return FPOOL; }
  function ex2(T, lv){
    var P = fpool(), c = [
      function(){ var a = pick(P), b = fadd(T, fneg(a)); return fnice(b) ? fs(a) + " + " + fs(b, 1) : null; },
      function(){ var a = pick(P), b = fadd(a, fneg(T)); return fnice(b) ? fs(a) + " − " + fs(b, 1) : null; },
      function(){ var a = pick(P), b = fmul(T, finv(a)); return fnice(b) ? fs(a, 1) + " × " + fs(b, 1) : null; },
      function(){ var a = pick(P), b = finv(T) && fmul(a, finv(T)); return fnice(b) ? fs(a, 1) + " ÷ " + fs(b, 1) : null; }];
    if(lv >= 3){
      c.push(function(){ var a = pick(P), b = pick(P), z = fadd(T, fneg(fmul(a, b))); return fnice(z) ? fs(a, 1) + " × " + fs(b, 1) + " + " + fs(z, 1) : null; });
      c.push(function(){ var a = pick(P), b = pick(P), z = fadd(fadd(a, b), fneg(T)); return fnice(z) ? fs(a) + " + " + fs(b, 1) + " − " + fs(z, 1) : null; });
    }
    if(lv >= 4) c.push(function(){ var a = pick(P), b = pick(P), s = fadd(a, b), z = finv(T) && fmul(s, finv(T)); return fnice(z) && fnice(s) ? "(" + fs(a) + " + " + fs(b, 1) + ") ÷ " + fs(z, 1) : null; });
    var best = null;
    for(var t = 0; t < 60; t++){ var r = first(c); if(r && (!best || r.length < best.length)) best = r; if(best && best.length <= 15) break; }
    return best || fs(T) + " + 0";
  }
  /* 제곱근: t√R */
  function cs(a, R){ return (a === 1 ? "" : a) + "√" + R; }
  function ex3(t, R, lv){
    var c = [
      function(){ return t * t * R <= 300 ? "√" + (t * t * R) : null; },
      function(){ if(t < 2) return null; var a = ri(1, t - 1); return cs(a, R) + " + " + cs(t - a, R); }];
    if(lv >= 2) c.push(function(){ var b = ri(1, 4), a = t + b; return a * a * R <= 300 ? (rnd(2) ? "√" + (a * a * R) : cs(a, R)) + " − " + (rnd(2) ? cs(b, R) : "√" + (b * b * R)) : null; });
    if(lv >= 3){
      c.push(function(){ var N = t * t * R, f = divs(N).filter(function(d){ return d >= 2 && N / d >= 2 && d <= N / d && N / d <= 60; }); if(!f.length) return null; var p = pick(f); return "√" + p + " × √" + (N / p); });
      c.push(function(){ var q = ri(2, 4), N = t * t * R * q; return N <= 300 ? "√" + N + " ÷ √" + q : null; });
    }
    if(lv >= 4){
      c.push(function(){ return t * R <= 45 && R > 1 ? (t * R) + " ÷ √" + R : null; });
      c.push(function(){ var f = divs(t).filter(function(d){ return d < t; }); if(!f.length) return null; var a = pick(f), b = t / a; return a * a * R <= 300 ? (a === 1 ? "√" + R : "√" + (a * a * R)) + " × " + b : null; });
    }
    return first(c) || cs(t, R);
  }
  /* 학년별 '값' 만들기: target(), decoy(T), expr(v) → {key, s} */
  function mazeKit(g, lv){
    if(g === 0){ var T0 = ri(8, 60); return {T: T0, label: String(T0), key: function(v){ return String(v); },
      expr: function(v){ return ex0(v, lv); }, dec: function(){ var v; do v = T0 + pick([-10, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 10]); while(v < 1 || v === T0); return v; }}; }
    if(g === 1){ var T1; do T1 = ri(-30, 30); while(Math.abs(T1) < 3); return {T: T1, label: ms(T1), key: function(v){ return String(v); },
      expr: function(v){ return ex1(v, lv); }, dec: function(){ var v; do v = T1 + pick([-10, -7, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 7, 10]); while(v === T1 || Math.abs(v) > 40); return v; }}; }
    if(g === 2){ var T2, qq = ri(2, 6), pp; do { pp = sgn() * ri(1, 3 * qq); T2 = fr(pp, qq); } while(T2[1] === 1 || !fnice(T2));
      return {T: T2, label: fs(T2), key: fkey, expr: function(v){ return ex2(v, lv); },
        dec: function(){ var v; do v = fadd(T2, pick([[1, 2], [-1, 2], [1, 3], [-1, 3], [1, 4], [-1, 4], [1, 6], [-1, 6], [2, 3], [-2, 3], [1, 1], [-1, 1], [1, 5], [-1, 5]])); while(!fnice(v) || fkey(v) === fkey(T2)); return v; }}; }
    var R = pick([2, 3, 5]), t0 = ri(2, 9), T3 = {t: t0, R: R};
    return {T: T3, label: cs(t0, R), key: function(v){ return v.t + "|" + v.R; }, expr: function(v){ return ex3(v.t, v.R, lv); },
      dec: function(){ var v; do { var R2 = rnd(4) ? R : pick([2, 3, 5].filter(function(x){ return x !== R; })); v = {t: ri(1, 11), R: R2}; } while(v.t === t0 && v.R === R); return v; }};
  }
  function makeMaze(lv, used, g){
    var D = MDIM[lv - 1], w = D[0], h = D[1];
    for(var tries = 0; tries < 300; tries++){
      var path = inducedPath(w, h, MMIN[lv - 1]); if(!path) continue;
      var T = {}; path.forEach(function(c){ T[c] = 1; });
      for(var b = 0; b < MBR[lv - 1]; b++){
        var p = pick(path), cur = p, len = ri(1, 3);
        for(var s = 0; s < len; s++){
          var cand = shuffle(nbr(cur, w, h)).filter(function(c){ return !T[c] && !nbr(c, w, h).some(function(d){ return d !== cur && T[d]; }); });
          if(!cand.length) break; T[cand[0]] = 1; cur = cand[0];
        }
      }
      if(countPaths(T, w, h, 2) !== 1) continue;
      var kit = mazeKit(g, lv), cells = [], keys = [];
      for(var i = 0; i < w * h; i++){ var isT = !!T[i], v = isT ? kit.T : kit.dec(); cells.push(kit.expr(v)); keys.push(isT ? "T" : kit.key(v)); }
      var sig = "mz" + g + "|" + kit.label + "|" + path.join(","); if(used[sig]) continue; used[sig] = 1;
      return {kind: "maze", g: g, w: w, h: h, cells: cells, path: path, on: T, label: kit.label};
    }
    return null;
  }
  function mazeSVG(P, ans){
    var cw = P.g === 2 ? 36 : P.w >= 6 ? 30 : 32, rh = P.w >= 7 ? 13 : 15, W = P.w * cw + 2, H = P.h * rh + 12, oy = 6, s = svgOpen(W, H), idx = {};
    P.path.forEach(function(c, i){ idx[c] = i + 1; });
    s += '<text x="2" y="4.4" font-size="4" font-weight="800">▼ 출발</text><text x="' + (W - 2) + '" y="' + (H - 1.6) + '" font-size="4" font-weight="800" text-anchor="end">도착 ▲</text>';
    for(var i = 0; i < P.w * P.h; i++){
      var x = 1 + (i % P.w) * cw, y = oy + Math.floor(i / P.w) * rh, onp = ans && idx[i], f = fit(P.cells[i], cw - 4, 6.4);
      s += '<rect x="' + x + '" y="' + y + '" width="' + cw + '" height="' + rh + '" fill="' + (onp ? "#d4d4d4" : "#fff") + '" stroke="#111" stroke-width="' + (onp ? 1.4 : .8) + '"/>';
      s += txt(x + cw / 2, y + rh / 2 + f * .34 + .4, esc(P.cells[i]), f);
      if(onp) s += '<text x="' + (x + cw - 1.4) + '" y="' + (y + 3.6) + '" font-size="3.2" text-anchor="end" font-weight="600">' + idx[i] + "</text>";
    }
    return s + "</svg>";
  }
  KINDS.maze = {name: "연산 미로", how: "칸마다 식이 적혀 있어요. 계산한 값이 길 안내 수와 같은 칸만 밟고, 출발에서 도착까지 위·아래·왼쪽·오른쪽으로 한 칸씩 가요.", grade: true,
    hows: {1: "칸마다 정수 식이 적혀 있어요. 계산한 값이 길 안내 수와 같은 칸만 밟고, 출발에서 도착까지 위·아래·왼쪽·오른쪽으로 한 칸씩 가요.", 2: "칸마다 유리수(분수) 식이 적혀 있어요. 계산한 값이 길 안내 수와 같은 칸만 밟고, 출발에서 도착까지 위·아래·왼쪽·오른쪽으로 한 칸씩 가요.", 3: "칸마다 제곱근 식이 적혀 있어요. 간단히 한 값이 길 안내 수와 같은 칸만 밟고, 출발에서 도착까지 위·아래·왼쪽·오른쪽으로 한 칸씩 가요."},
    label: function(lv){ return ["4×4", "5×5", "5×5 막다른 길", "6×6 막다른 길", "7×7 막다른 길"][lv - 1]; },
    cap: function(lv){ return lv <= 2 ? 4 : 2; }, most: function(){ return 60; },
    make: function(lv, used, g){ return makeMaze(lv, used, g); },
    svg: mazeSVG,
    foot: function(P){ return "길 안내: 값이 <b>" + esc(P.label) + "</b> 인 칸만 지나가요."; },
    ansCap: function(P){ return "지나는 칸 " + P.path.length + "개 (번호 차례)"; }};

  /* ================= 🔐 시저 암호 =================
     암호문을 규칙대로 풀어 숨은 영어 단어·문장(수학 용어)을 찾아요. A=0, B=1, …, Z=25. */
  var MSG = [
    ["PRIME", "ANGLE", "RADIUS", "SQUARE", "CIRCLE", "VOLUME", "NUMBER", "GRAPH", "SLOPE", "RATIO", "MEDIAN", "DIGIT", "INTEGER", "FACTOR", "VERTEX", "DEGREE"],
    ["PRIME NUMBER", "RIGHT ANGLE", "SQUARE ROOT", "EVEN NUMBER", "ODD NUMBER", "PERFECT SQUARE", "COMMON FACTOR", "NEGATIVE NUMBER", "LINEAR FUNCTION", "PARALLEL LINES", "SURFACE AREA", "SAMPLE SPACE", "ABSOLUTE VALUE", "RATIONAL NUMBER", "COMMON MULTIPLE", "DECIMAL POINT"],
    ["MATH IS FUN", "ZERO IS AN EVEN NUMBER", "ONE IS NOT PRIME", "EVERY SQUARE IS A RECTANGLE", "TWO IS THE ONLY EVEN PRIME", "A TRIANGLE HAS THREE SIDES", "A CIRCLE HAS NO CORNERS", "NINE IS A PERFECT SQUARE", "TEN HAS FOUR FACTORS", "THE DIAMETER IS TWICE THE RADIUS", "A LINE NEVER ENDS", "A RHOMBUS HAS FOUR EQUAL SIDES", "ZERO TIMES ANY NUMBER IS ZERO", "DIVIDING BY ZERO IS NOT ALLOWED", "NEGATIVE TIMES NEGATIVE IS POSITIVE", "PI IS NOT A FRACTION"],
    ["THE HYPOTENUSE IS THE LONGEST SIDE", "A PRIME NUMBER HAS EXACTLY TWO FACTORS", "THE MEAN IS THE SUM DIVIDED BY THE COUNT", "A STRAIGHT ANGLE MEASURES ONE HUNDRED EIGHTY DEGREES", "THE AREA OF A RECTANGLE IS LENGTH TIMES WIDTH", "PI IS THE RATIO OF CIRCUMFERENCE TO DIAMETER", "A SQUARE HAS FOUR EQUAL SIDES AND FOUR RIGHT ANGLES", "THE MEDIAN IS THE MIDDLE VALUE OF ORDERED DATA", "EVERY INTEGER IS A RATIONAL NUMBER", "PARALLEL LINES NEVER MEET", "THE SUM OF TWO EVEN NUMBERS IS EVEN", "THE SQUARE ROOT OF SIXTEEN IS FOUR", "A NEGATIVE NUMBER IS LESS THAN ZERO"],
    ["THE ANGLES OF A TRIANGLE ADD UP TO ONE HUNDRED EIGHTY DEGREES", "THE PRODUCT OF TWO NEGATIVE NUMBERS IS A POSITIVE NUMBER", "EVERY POSITIVE NUMBER HAS EXACTLY TWO SQUARE ROOTS", "THE SQUARE ROOT OF TWO IS NOT A FRACTION OF INTEGERS", "A QUADRATIC EQUATION HAS AT MOST TWO REAL SOLUTIONS", "THE DIAGONALS OF A RECTANGLE ARE EQUAL IN LENGTH", "THE GRAPH OF A LINEAR FUNCTION IS A STRAIGHT LINE", "THE CIRCUMFERENCE OF A CIRCLE EQUALS PI TIMES THE DIAMETER", "A PERFECT SQUARE HAS AN ODD NUMBER OF FACTORS", "THE SLOPE OF A HORIZONTAL LINE IS ZERO"]
  ];
  var CMAX = [4, 7, 10, 14, 19];   // ★별 쓰는 옮김 크기(절댓값) 한도
  var CA = [[1], [3], [3, 5, 7], [5, 7, 9, 11, 15], [7, 9, 11, 15, 17, 19, 21]];   // 일차식 암호의 a (26과 서로소)
  function shift(s, k){ return s.replace(/[A-Z]/g, function(ch){ return String.fromCharCode(65 + (ch.charCodeAt(0) - 65 + k % 26 + 26) % 26); }); }
  function affine(s, a, b){ return s.replace(/[A-Z]/g, function(ch){ return String.fromCharCode(65 + (a * (ch.charCodeAt(0) - 65) + b) % 26); }); }
  function kExpr(k, lv){
    var c = [function(){ return "√" + (k * k); },
      function(){ var f = divs(k * k).filter(function(d){ return d >= 2 && d <= k; }); if(!f.length) return null; var a = pick(f); return "√" + a + " × √" + (k * k / a); }];
    if(lv >= 3){
      c.push(function(){ var b = ri(1, 6), a = k + b; return "(√" + a + " + √" + b + ") × (√" + a + " − √" + b + ")"; });
      c.push(function(){ var q = ri(2, 4); return "√" + (k * k * q) + " ÷ √" + q; });
    }
    return first(c) || "√" + (k * k);
  }
  function makeCaesar(lv, used, g){
    var list = MSG[lv - 1].filter(function(m){ return !used["cz" + m]; });
    if(!list.length) return null;
    var plain = pick(list), M = CMAX[lv - 1], P = {kind: "caesar", g: g, plain: plain, lv: lv}, k, a, b;
    used["cz" + plain] = 1;
    if(g === 0){ k = ri(1, M); P.k = k; P.rule = "암호 규칙: 원래 글자를 " + k + "칸 뒤로 보냈어요. (Z 다음은 A)"; P.cipher = shift(plain, k); P.key = "키 " + k + " (" + k + "칸 앞으로 되돌리기)"; }
    else if(g === 1){
      do { a = ri(-M, M); b = ri(-M, M); } while(!a || !b || ((a + b) % 26 + 26) % 26 === 0 || Math.abs(a + b) < 2);
      P.rule = "암호 규칙: 원래 글자를 먼저 " + (a > 0 ? "+" : "−") + Math.abs(a) + "칸, 이어서 " + (b > 0 ? "+" : "−") + Math.abs(b) + "칸 옮겼어요. (+는 뒤로, −는 앞으로, Z 다음은 A)";
      P.cipher = shift(shift(plain, a), b); P.key = "(" + ms(a) + ") + (" + ms(b) + ") = " + ms(a + b) + "칸"; P.k = a + b;
    } else if(g === 2){
      a = pick(CA[lv - 1]); b = ri(1, 25);
      P.rule = "암호 규칙: 글자 번호 x(A=0, B=1, …, Z=25)를 y = " + (a === 1 ? "" : a) + "x + " + b + " 를 26으로 나눈 나머지로 바꿨어요. y번 글자가 암호문이에요."; P.a = a; P.b = b;
      P.cipher = affine(plain, a, b); P.key = "y = " + (a === 1 ? "" : a) + "x + " + b; P.table = true;
    } else {
      k = ri(2, Math.min(25, M + 5)); P.k = k; P.expr = kExpr(k, lv);
      P.rule = "암호 규칙: 원래 글자를 k칸 뒤로 보냈어요. (Z 다음은 A)  k = " + P.expr; P.cipher = shift(plain, k); P.key = "k = " + k;
    }
    if(lv === 5){ P.cipher = P.cipher.replace(/ /g, ""); P.nospace = true; }
    return P;
  }
  function wrapRule(s, maxEm, fs0){   // 한글은 1em, 그 밖은 0.58em로 어림해 줄바꿈
    var words = s.split(" "), lines = [], cur = "", w = 0;
    function wd(t){ var e = 0; for(var i = 0; i < t.length; i++) e += t.charCodeAt(i) > 255 ? 1 : .58; return e; }
    words.forEach(function(x){ var xw = wd(x) + .3; if(cur && w + xw > maxEm){ lines.push(cur); cur = x; w = xw; } else { cur = cur ? cur + " " + x : x; w += xw; } });
    if(cur) lines.push(cur); return lines;
  }
  function cipherLines(P){
    var cols = 22, ci = P.cipher, pl = P.nospace ? P.plain.replace(/ /g, "") : P.plain, L = [], i;
    if(P.nospace){ for(i = 0; i < ci.length; i += cols) L.push([ci.slice(i, i + cols), pl.slice(i, i + cols)]); return L; }
    var cw = ci.split(" "), pw = pl.split(" "), cl = "", plx = "";
    cw.forEach(function(w, j){ if(cl && cl.length + 1 + w.length > cols){ L.push([cl, plx]); cl = ""; plx = ""; } cl += (cl ? " " : "") + w; plx += (plx ? " " : "") + pw[j]; });
    if(cl) L.push([cl, plx]); return L;
  }
  function caesarSVG(P, ans){
    var W = 190, cw = 8.4, lines = cipherLines(P), s = "", y = 0;
    if(!ans){
      var rl = wrapRule(P.rule, 41, 4.6); rl.forEach(function(t, i){ s += '<text x="2" y="' + (6 + i * 6.4) + '" font-size="4.6" font-weight="700">' + esc(t) + "</text>"; });
      y = 6 + rl.length * 6.4 + 1;
      var tw = 6.9, x0 = (W - 26 * tw) / 2;
      for(var j = 0; j < 26; j++){ var x = x0 + j * tw;
        s += '<rect x="' + x + '" y="' + y + '" width="' + tw + '" height="6.4" fill="#eee" stroke="#111" stroke-width=".5"/>' + txt(x + tw / 2, y + 4.7, String.fromCharCode(65 + j), 4.6);
        s += '<rect x="' + x + '" y="' + (y + 6.4) + '" width="' + tw + '" height="6" fill="#fff" stroke="#111" stroke-width=".5"/>' + txt(x + tw / 2, y + 6.4 + 4.4, String(j), 3.9, ' font-weight="600"');
        if(P.table) s += '<rect x="' + x + '" y="' + (y + 12.4) + '" width="' + tw + '" height="6.6" fill="#fff" stroke="#111" stroke-width=".5"/>'; }
      if(P.table) s += '<text x="' + (x0 - 1) + '" y="' + (y + 16.8) + '" font-size="4" text-anchor="end" font-weight="800">y</text>';
      y += (P.table ? 19 : 12.4) + 5;
    } else y = 1;
    lines.forEach(function(ln){
      var c = ln[0], p = ln[1], x0 = (W - c.length * cw) / 2;
      for(var i = 0; i < c.length; i++){ if(c[i] === " ") continue; var cx = x0 + i * cw + cw / 2;
        s += txt(cx, y + 7, c[i], 6.6);
        if(ans) s += txt(cx, y + 15.2, p[i], 6.6, ' font-weight="800"');
        s += '<path d="M' + (cx - cw / 2 + .9) + " " + (y + 16.4) + "H" + (cx + cw / 2 - .9) + '" stroke="#111" stroke-width=".6"/>'; }
      y += 18.5;
    });
    return svgOpen(W, y + 1) + s + "</svg>";
  }
  KINDS.caesar = {name: "시저 암호", how: "암호문의 글자를 규칙대로 풀어, 글자 밑 줄에 원래 글자를 써요. 숨은 말은 수학 용어가 들어간 영어예요.", grade: true,
    hows: {1: "글자를 두 번 옮겼어요. 옮긴 수를 더해서 되돌릴 칸 수를 구한 뒤, 글자 밑 줄에 원래 글자를 써요. 숨은 말은 영어예요.", 2: "일차식으로 만든 암호예요. 표의 y 칸을 채우면 암호문 글자가 몇 번 글자의 짝인지 알 수 있어요. 숨은 말은 영어예요.", 3: "옮긴 칸 수 k가 제곱근 식으로 적혀 있어요. 식을 계산해 k를 구한 뒤 풀어요. 숨은 말은 영어예요."},
    label: function(lv){ return ["단어 하나", "단어 둘", "짧은 문장", "긴 문장", "띄어쓰기 없음"][lv - 1]; },
    cap: function(){ return 2; }, most: function(lv){ return MSG[lv - 1].length; },
    make: function(lv, used, g){ return makeCaesar(lv, used, g); },
    svg: caesarSVG,
    foot: function(P){ return P.nospace ? "띄어쓰기를 직접 나눠 보세요 · 숨은 말: ______________________" : "숨은 말: ______________________"; },
    ansCap: function(P){ return P.plain + " · " + P.key; }};

  K.css("@media (max-width:400px){dialog.pzdlg .pzo button{padding:4px 6px!important;font-size:12px!important}dialog.pzdlg .pzo{gap:4px}dialog.pzdlg .pzr{margin-top:4px!important}dialog.pzdlg{padding-top:8px!important;padding-bottom:10px!important}dialog.pzdlg h2{margin:2px 0 6px!important;font-size:17px}dialog.pzdlg p.pzi{margin:6px 0 4px!important;padding:6px 10px!important;font-size:12.5px}dialog.pzdlg .pzo .pzc button{padding:0!important}}");
  K.PRINT.groups.push(["code", "🔐 암호", []]);
  KINDS.maze.ansPer = 2;   // 정답 쪽은 길이 보이게 쪽당 2개(6개면 글씨 3pt)
  K.PRINT.into("logic", "crypt", "🕵️"); K.PRINT.into("logic", "maze", "🧭"); K.PRINT.into("code", "caesar", "🔐");
  K.PRINT3b = {cntAdd: cntAdd, cntMul: cntMul, cntEq: cntEq, countPaths: countPaths, shift: shift, affine: affine, MSG: MSG};
})();
