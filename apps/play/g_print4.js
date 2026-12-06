/* 🖨 학습지 만들기 4단계 (v2.121) — 도형·확률 새 출력물 3종
   🧩 펜토미노 채우기 · 🧱 쌓기나무 · 🎲 확률 실험
   · g_nono.js 의 출력 창(K.PRINT)에 종류만 더합니다. 문제는 K.rnd(회차 번호 시드)로만 만듭니다.
   · 펜토미노: 판을 만든 조각 세트로 '채우는 방법이 정말 하나뿐인지' 끝까지 세어 확인합니다(하나가 아니면 한두 조각을 미리 놓아 줘서 하나로 맞춤).
   · 쌓기나무: 위에서 본 수 → 개수·앞·옆 모양 / 앞·옆 모양 → 최대·최소 개수(공식으로 계산, 같은 값을 따로 다시 확인).
   · 확률 실험: 경우의 수를 모두 나열해 세어 이론 확률을 구하고, 직접 던져 보는 기록표를 붙입니다.
   · 학생 정보는 다루지 않습니다. */
(function(){
  "use strict";
  if(!K.PRINT || !K.PRINT.into) return;
  var KINDS = K.PRINT.kinds, ri = K.ri, pick = K.pick, shuffle = K.shuffle, rnd = K.rnd;
  function gcd(a, b){ a = Math.abs(a); b = Math.abs(b); while(b){ var t = a % b; a = b; b = t; } return a || 1; }
  function txt(x, y, s, f, ex){ return '<text x="' + (+x.toFixed(2)) + '" y="' + (+y.toFixed(2)) + '" font-size="' + (+f.toFixed(2)) + '" text-anchor="middle"' + (ex || "") + ">" + s + "</text>"; }
  function svgOpen(W, H){ return '<svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid meet" font-family="sans-serif" font-weight="700">'; }
  function esc(s){ return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  function wrap(s, maxEm){   // 한글은 1em, 그 밖은 0.58em로 어림해 줄바꿈
    var words = s.split(" "), lines = [], cur = "", w = 0;
    function wd(t){ var e = 0; for(var i = 0; i < t.length; i++) e += t.charCodeAt(i) > 255 ? 1 : .58; return e; }
    words.forEach(function(x){ var xw = wd(x) + .3; if(cur && w + xw > maxEm){ lines.push(cur); cur = x; w = xw; } else { cur = cur ? cur + " " + x : x; w += xw; } });
    if(cur) lines.push(cur); return lines;
  }

  /* ================= 🧩 펜토미노 채우기 =================
     판(굵은 선 안)을 아래 조각들로 빈틈없이 채워요. 조각은 돌리거나 뒤집어도 되고, 한 번씩만 써요. */
  var PENT = {
    F: [[0, 1], [0, 2], [1, 0], [1, 1], [2, 1]], I: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], L: [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1]],
    N: [[0, 1], [1, 1], [2, 0], [2, 1], [3, 0]], P: [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0]], T: [[0, 0], [0, 1], [0, 2], [1, 1], [2, 1]],
    U: [[0, 0], [0, 2], [1, 0], [1, 1], [1, 2]], V: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], W: [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]],
    X: [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]], Y: [[0, 1], [1, 0], [1, 1], [2, 1], [3, 1]], Z: [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2]]
  };
  var PN = "FILNPTUVWXYZ".split("");
  function normCells(cs){   // 왼쪽 위로 옮기고 차례대로 정렬
    var mr = Math.min.apply(null, cs.map(function(c){ return c[0]; })), mc = Math.min.apply(null, cs.map(function(c){ return c[1]; }));
    return cs.map(function(c){ return [c[0] - mr, c[1] - mc]; }).sort(function(a, b){ return a[0] - b[0] || a[1] - b[1]; });
  }
  var ORI = {};   // 조각 → 서로 다른 놓는 모양들(돌리기·뒤집기)
  PN.forEach(function(n){
    var seen = {}, list = [];
    for(var f = 0; f < 2; f++){
      var cs = PENT[n].map(function(c){ return [c[0], f ? -c[1] : c[1]]; });
      for(var r = 0; r < 4; r++){
        var o = normCells(cs), k = o.join(";"); if(!seen[k]){ seen[k] = 1; list.push(o); }
        cs = cs.map(function(c){ return [c[1], -c[0]]; });   // 90도 돌리기
      }
    }
    ORI[n] = list;
  });
  /* 조각을 놓는 방법 모두 세기: 칸 집합 region(키 "r,c"), 쓸 조각 이름들. limit까지만 */
  function tile(region, names, limit, wantSol){
    var cells = Object.keys(region).map(function(k){ var p = k.split(","); return [+p[0], +p[1]]; }).sort(function(a, b){ return a[0] - b[0] || a[1] - b[1]; });
    var filled = {}, usedP = {}, n = 0, sol = [], cur = [];
    function go(i){
      if(n >= limit) return;
      while(i < cells.length && filled[cells[i][0] + "," + cells[i][1]]) i++;
      if(i === cells.length){ n++; if(wantSol && sol.length < limit) sol.push(cur.slice()); return; }
      var r0 = cells[i][0], c0 = cells[i][1];
      for(var pi = 0; pi < names.length; pi++){
        if(usedP[pi]) continue;
        var ors = ORI[names[pi]];
        for(var oi = 0; oi < ors.length; oi++){
          var o = ors[oi], dr = r0 - o[0][0], dc = c0 - o[0][1], ok = true, ks = [];
          for(var q = 0; q < 5; q++){ var k = (o[q][0] + dr) + "," + (o[q][1] + dc); if(!region[k] || filled[k]){ ok = false; break; } ks.push(k); }
          if(!ok) continue;
          ks.forEach(function(k){ filled[k] = 1; }); usedP[pi] = 1; cur.push([names[pi], ks]);
          go(i + 1);
          cur.pop(); usedP[pi] = 0; ks.forEach(function(k){ delete filled[k]; });
        }
      }
    }
    go(0);
    return wantSol ? {n: n, sol: sol} : n;
  }
  function hasHole(region){
    var ks = Object.keys(region).map(function(k){ var p = k.split(","); return [+p[0], +p[1]]; }), r0 = Math.min.apply(null, ks.map(function(c){ return c[0]; })) - 1, r1 = Math.max.apply(null, ks.map(function(c){ return c[0]; })) + 1,
        c0 = Math.min.apply(null, ks.map(function(c){ return c[1]; })) - 1, c1 = Math.max.apply(null, ks.map(function(c){ return c[1]; })) + 1, seen = {}, st = [[r0, c0]], n = 0;
    seen[r0 + "," + c0] = 1;
    while(st.length){ var q = st.pop(); n++; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function(d){ var r = q[0] + d[0], c = q[1] + d[1], k = r + "," + c; if(r < r0 || r > r1 || c < c0 || c > c1 || seen[k] || region[k]) return; seen[k] = 1; st.push([r, c]); }); }
    return n + ks.length !== (r1 - r0 + 1) * (c1 - c0 + 1);
  }
  var PCNT = [3, 4, 5, 6, 7], PBOX = [[6, 5], [6, 6], [7, 6], [7, 7], [8, 7]], PGIV = [2, 2, 1, 1, 0];
  var PEASY = "ILPTUVWXY".split("");
  function makePent(lv, used){
    var np = PCNT[lv - 1], box = PBOX[lv - 1];
    for(var tries = 0; tries < 600; tries++){
      var pool = lv <= 2 ? PEASY : PN, names = shuffle(pool.slice()).slice(0, np), region = {}, placed = [], ok = true;
      for(var pi = 0; pi < np && ok; pi++){
        var cand = [], ors = ORI[names[pi]];
        if(pi === 0){ var o0 = pick(ors); cand.push(o0.map(function(c){ return [c[0] + 4, c[1] + 4]; })); }
        else {
          var neigh = {}; Object.keys(region).forEach(function(k){ var p = k.split(","), r = +p[0], c = +p[1]; [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]].forEach(function(q){ var kk = q[0] + "," + q[1]; if(!region[kk]) neigh[kk] = q; }); });
          var nk = shuffle(Object.keys(neigh)).slice(0, 12);
          nk.forEach(function(kk){ ors.forEach(function(o){ o.forEach(function(anchor){
            var dr = neigh[kk][0] - anchor[0], dc = neigh[kk][1] - anchor[1], cs = o.map(function(c){ return [c[0] + dr, c[1] + dc]; });
            if(cs.every(function(c){ return !region[c[0] + "," + c[1]]; })) cand.push(cs); }); }); });
        }
        var best = null, bestS = 1e9;
        shuffle(cand).slice(0, 40).forEach(function(cs){
          var all = Object.keys(region).map(function(k){ var p = k.split(","); return [+p[0], +p[1]]; }).concat(cs), rs = all.map(function(c){ return c[0]; }), cc = all.map(function(c){ return c[1]; });
          var H = Math.max.apply(null, rs) - Math.min.apply(null, rs) + 1, W = Math.max.apply(null, cc) - Math.min.apply(null, cc) + 1;
          if(Math.max(H, W) > Math.max(box[0], box[1]) || Math.min(H, W) > Math.min(box[0], box[1])) return;
          var s = H * W + rnd(5); if(s < bestS){ bestS = s; best = cs; } });
        if(!best){ ok = false; break; }
        best.forEach(function(c){ region[c[0] + "," + c[1]] = 1; }); placed.push([names[pi], best.map(function(c){ return c[0] + "," + c[1]; })]);
      }
      if(!ok) continue;
      if(hasHole(region)) continue;   // 판 안에 구멍(둘러싸인 빈 칸)이 있으면 헷갈리니 쓰지 않음
      // 한 조각 정도는 놓여 있는 것으로 시작해도 하나로 정해지는지 확인
      var givens = [], rest = names.slice(), reg = {};
      Object.keys(region).forEach(function(k){ reg[k] = 1; });
      var cnt = tile(reg, rest, 2);
      var order = shuffle(placed.slice());
      while(cnt !== 1 && givens.length < PGIV[lv - 1] && cnt > 1){
        var g = order.shift(); if(!g) break;
        givens.push(g); g[1].forEach(function(k){ delete reg[k]; }); rest = rest.filter(function(n){ return n !== g[0]; });
        cnt = tile(reg, rest, 2);
      }
      if(cnt !== 1) continue;
      var key = "pn" + Object.keys(region).sort().join("|") + names.slice().sort().join(""); if(used[key]) continue; used[key] = 1;
      var all2 = Object.keys(region).map(function(k){ var p = k.split(","); return [+p[0], +p[1]]; }), r0 = Math.min.apply(null, all2.map(function(c){ return c[0]; })), c0 = Math.min.apply(null, all2.map(function(c){ return c[1]; }));
      function sh(k){ var p = k.split(","); return (+p[0] - r0) + "," + (+p[1] - c0); }
      var sol = tile(reg, rest, 1, true).sol[0].map(function(x){ return [x[0], x[1].map(sh)]; }), gv = givens.map(function(x){ return [x[0], x[1].map(sh)]; }), cells = Object.keys(region).map(sh);
      return {kind: "pent", cells: cells, names: names, givens: gv, sol: sol, rest: rest, n: cells.length / 5};
    }
    return null;
  }
  function pentSVG(P, ans){
    var W = 190, cs = P.cells.map(function(k){ var p = k.split(","); return [+p[0], +p[1]]; }), bh = Math.max.apply(null, cs.map(function(c){ return c[0]; })) + 1, bw = Math.max.apply(null, cs.map(function(c){ return c[1]; })) + 1, u = Math.min(13, 100 / bh, 104 / bw), pu = 7.2;
    var oc = {}, ox = 6, oy = 6, s = "", who = {};
    P.cells.forEach(function(k){ oc[k] = 1; });
    P.givens.forEach(function(g){ g[1].forEach(function(k){ who[k] = g[0]; }); });
    if(ans) P.sol.forEach(function(g){ g[1].forEach(function(k){ who[k] = g[0]; }); });
    var H = Math.max(bh * u + 14, 1);
    P.cells.forEach(function(k){
      var p = k.split(","), r = +p[0], c = +p[1], x = ox + c * u, y = oy + r * u, isG = P.givens.some(function(g){ return g[1].indexOf(k) >= 0; });
      s += '<rect x="' + x + '" y="' + y + '" width="' + u + '" height="' + u + '" fill="' + (isG ? "#d9d9d9" : "#fff") + '" stroke="#555" stroke-width=".4"/>';
      if(who[k]) s += txt(x + u / 2, y + u / 2 + 2.3, who[k], 6.2, ' font-weight="800" fill="' + (isG ? "#222" : "#111") + '"');
    });
    // 굵은 선: 판의 바깥, (정답일 때) 조각 사이, 처음 놓인 조각 둘레
    var grp = {}; if(ans) P.sol.forEach(function(g, i){ g[1].forEach(function(k){ grp[k] = "s" + i; }); });
    P.givens.forEach(function(g, i){ g[1].forEach(function(k){ grp[k] = "g" + i; }); });
    P.cells.forEach(function(k){
      var p = k.split(","), r = +p[0], c = +p[1], x = ox + c * u, y = oy + r * u;
      [[r - 1, c, x, y, x + u, y], [r + 1, c, x, y + u, x + u, y + u], [r, c - 1, x, y, x, y + u], [r, c + 1, x + u, y, x + u, y + u]].forEach(function(e){
        var nk = e[0] + "," + e[1], out = !oc[nk];
        if(out || (grp[k] && grp[nk] !== grp[k]) || (!grp[k] && grp[nk] && grp[nk][0] === "g"))
          s += '<path d="M' + e[2] + " " + e[3] + "L" + e[4] + " " + e[5] + '" stroke="#000" stroke-width="' + (out ? 1.8 : 1.4) + '" stroke-linecap="square"/>'; });
    });
    // 조각 목록
    var px = ox + bw * u + 16, py = 10, rowH = 0, x0 = px, list = ans ? [] : P.rest;
    if(!ans){
      s += '<text x="' + px + '" y="5.4" font-size="4.2" font-weight="800">쓸 조각 (돌리거나 뒤집어도 돼요)</text>';
      list.forEach(function(n){
        var o = ORI[n][0], w = Math.max.apply(null, o.map(function(c){ return c[1]; })) + 1, h = Math.max.apply(null, o.map(function(c){ return c[0]; })) + 1;
        if(px + w * pu > W - 2){ px = x0; py += rowH + 7; rowH = 0; }
        o.forEach(function(c){ s += '<rect x="' + (px + c[1] * pu) + '" y="' + (py + c[0] * pu) + '" width="' + pu + '" height="' + pu + '" fill="#fff" stroke="#000" stroke-width="1"/>'; });
        s += txt(px + w * pu / 2, py + h * pu + 4.8, n, 4.6, ' font-weight="800"');
        px += w * pu + 6; rowH = Math.max(rowH, h * pu);
      });
      H = Math.max(H, py + rowH + 9);
    }
    return svgOpen(ans ? Math.max(bw * u + 12, 40) : W, ans ? bh * u + 12 : H) + s + "</svg>";
  }
  KINDS.pent = {name: "펜토미노 채우기", how: "굵은 선 안을 오른쪽 조각들로 빈틈없이 채워요. 조각은 돌리거나 뒤집어도 되고, 한 번씩만 써요. 칸마다 조각 이름(알파벳)을 써 넣어요.", grade: false,
    label: function(lv){ return "조각 " + PCNT[lv - 1] + "개"; },
    cap: function(){ return 2; }, most: function(){ return 60; },
    make: function(lv, used){ return makePent(lv, used); },
    svg: pentSVG,
    foot: function(P){ return P.givens.length ? "회색 칸은 이미 놓인 조각이에요(" + P.givens.map(function(g){ return g[0]; }).join("·") + "). 나머지 조각 " + P.rest.length + "개를 모두 써요." : "조각 " + P.names.length + "개를 모두 한 번씩 써요."; },
    ansCap: function(P){ return "조각 " + P.names.slice().sort().join("·"); }};

  /* ================= 🧱 쌓기나무 =================
     ★1~2: 위에서 본 모양(칸의 수 = 쌓은 개수)을 보고 개수·앞·옆 모양 답하기.
     ★3~5: 앞·옆에서 본 모양만 보고 쌓기나무가 가장 많을 때·가장 적을 때의 개수 구하기. */
  var KSPEC = [{t: 1, r: 3, c: 3, h: 3}, {t: 1, r: 3, c: 4, h: 4}, {t: 2, r: 3, c: 3, h: 3}, {t: 2, r: 4, c: 4, h: 4}, {t: 2, r: 5, c: 5, h: 5}];
  function views(H){ // H[r][c]: r=0 뒤, r=끝 앞. 앞에서 본 모양(열마다 높이), 오른쪽 옆(앞줄이 왼쪽)
    var R = H.length, C = H[0].length, f = [], s = [], r, c;
    for(c = 0; c < C; c++){ var m = 0; for(r = 0; r < R; r++) m = Math.max(m, H[r][c]); f.push(m); }
    for(r = R - 1; r >= 0; r--){ var m2 = 0; for(c = 0; c < C; c++) m2 = Math.max(m2, H[r][c]); s.push(m2); }
    return {f: f, s: s};
  }
  function total(H){ var t = 0; H.forEach(function(row){ row.forEach(function(v){ t += v; }); }); return t; }
  /* 앞·옆 모양만 알 때의 최대·최소 (빈 자리는 있어도 되고, 공중에 뜨지 않음) */
  function maxMin(f, s){   // s: 오른쪽 옆에서 본 모양(앞줄이 왼쪽)
    var mx = 0, nf = {}, ns = {}, mn = 0;
    f.forEach(function(a){ mn += a; nf[a] = (nf[a] || 0) + 1; }); s.forEach(function(b){ mn += b; ns[b] = (ns[b] || 0) + 1; });
    f.forEach(function(a){ s.forEach(function(b){ mx += Math.min(a, b); }); });
    Object.keys(nf).forEach(function(v){ if(ns[v]) mn -= v * Math.min(nf[v], ns[v]); });
    return {max: mx, min: mn};
  }
  function maxArr(f, s){ var R = s.length, H = []; for(var i = 0; i < R; i++){ H.push(f.map(function(a){ return Math.min(a, s[i]); })); } return H; }   // 줄 i = 오른쪽 옆 모양의 i번째(앞줄부터)
  function minArr(f, s){   // 최소를 이루는 쌓기 하나 만들기 (맞는지 다시 확인해서 실패하면 null)
    var C = f.length, R = s.length, target = maxMin(f, s).min;
    for(var t = 0; t < 80; t++){
      var H = []; for(var i = 0; i < R; i++){ H.push(f.map(function(){ return 0; })); }
      var colDone = {}, rowDone = {}, cs = shuffle(f.map(function(_, i){ return i; })), rs = shuffle(s.map(function(_, i){ return i; }));
      cs.forEach(function(c){ if(colDone[c]) return; var r = rs.filter(function(r){ return !rowDone[r] && s[r] === f[c]; })[0]; if(r != null){ H[r][c] = f[c]; colDone[c] = 1; rowDone[r] = 1; } });
      var ok = true;
      cs.forEach(function(c){ if(colDone[c]) return; var rr = shuffle(s.map(function(_, i){ return i; })).filter(function(r){ return s[r] >= f[c] && !H[r][c]; }); var r = rr.filter(function(r){ return !rowDone[r] || true; })[0]; if(r == null){ ok = false; return; } H[r][c] = Math.max(H[r][c], f[c]); colDone[c] = 1; });
      rs.forEach(function(r){ if(rowDone[r]) return; var cc = shuffle(f.map(function(_, i){ return i; })).filter(function(c){ return f[c] >= s[r] && !H[r][c]; }); var c = cc[0]; if(c == null){ ok = false; return; } H[r][c] = s[r]; rowDone[r] = 1; });
      if(!ok) continue;
      var vw = views(H.slice().reverse());   // views 는 위쪽 줄이 뒤라서 뒤집어 넣음
      var okf = vw.f.every(function(v, i){ return v === f[i]; }), oks = vw.s.every(function(v, i){ return v === s[i]; });
      if(okf && oks && total(H) === target) return H;
    }
    return null;
  }
  function makeCubes(lv, used){
    var sp = KSPEC[lv - 1];
    for(var tries = 0; tries < 400; tries++){
      if(sp.t === 1){
        var H = [], any = 0, mxh = 0;
        for(var r = 0; r < sp.r; r++){ var row = []; for(var c = 0; c < sp.c; c++){ var v = rnd(5) === 0 ? 0 : ri(1, sp.h); row.push(v); mxh = Math.max(mxh, v); any += v ? 1 : 0; } H.push(row); }
        if(any < sp.r * sp.c - 3 || mxh < sp.h || H.some(function(row){ return !row.some(function(v){ return v; }); }) || H[0].map(function(_, c){ return H.some(function(row){ return row[c]; }); }).some(function(b){ return !b; })) continue;
        var key = "cb" + H.join("|"); if(used[key]) continue; used[key] = 1;
        var vw = views(H);
        return {kind: "cube", t: 1, H: H, f: vw.f, s: vw.s, total: total(H), hmax: sp.h};
      } else {
        var f = [], s = [], i; for(i = 0; i < sp.c; i++) f.push(ri(1, sp.h)); for(i = 0; i < sp.r; i++) s.push(ri(1, sp.h));
        if(Math.max.apply(null, f) !== Math.max.apply(null, s)) continue;
        if(Math.max.apply(null, f) < sp.h - (lv === 5 ? 0 : 1)) continue;
        var mm = maxMin(f, s); if(mm.max - mm.min < 2) continue;
        var key2 = "cb2" + f.join("") + "|" + s.join(""); if(used[key2]) continue;
        var hmin = minArr(f, s); if(!hmin) continue; used[key2] = 1;
        return {kind: "cube", t: 2, f: f, s: s, max: mm.max, min: mm.min, Hmax: maxArr(f, s).reverse(), Hmin: hmin.slice().reverse(), hmax: sp.h};
      }
    }
    return null;
  }
  /* 등각 그림: H[r][c], r=0이 뒤, 끝 줄이 앞. 앞면은 왼쪽, 오른쪽 면은 오른쪽에 보임. 반환 {svg(조각), w, h} (k=1칸 크기 기준) */
  function isoParts(H, k, ox, oy){
    var R = H.length, C = H[0].length, cubes = [], r, c, z;
    for(r = 0; r < R; r++) for(c = 0; c < C; c++) for(z = 0; z < H[r][c]; z++) cubes.push([c, r, z]);   // x=c, f=r
    cubes.sort(function(a, b){ return (a[0] + a[1]) - (b[0] + b[1]) || a[2] - b[2]; });
    var a = .866 * k, b = .5 * k;
    function P(x, f, zz){ return [ox + (x - f) * a, oy + (x + f) * b - zz * k]; }
    function poly(pts, fill){ return '<path d="M' + pts.map(function(p){ return p[0].toFixed(2) + " " + p[1].toFixed(2); }).join("L") + 'Z" fill="' + fill + '" stroke="#000" stroke-width="' + Math.max(.35, k * .06).toFixed(2) + '" stroke-linejoin="round"/>'; }
    var s = "", xs = [], ys = [];
    cubes.forEach(function(q){
      var x = q[0], f = q[1], zz = q[2];
      var top = [P(x, f, zz + 1), P(x + 1, f, zz + 1), P(x + 1, f + 1, zz + 1), P(x, f + 1, zz + 1)],
          fr = [P(x, f + 1, zz), P(x + 1, f + 1, zz), P(x + 1, f + 1, zz + 1), P(x, f + 1, zz + 1)],
          rt = [P(x + 1, f, zz), P(x + 1, f + 1, zz), P(x + 1, f + 1, zz + 1), P(x + 1, f, zz + 1)];
      s += poly(top, "#fff") + poly(fr, "#cfcfcf") + poly(rt, "#8f8f8f");
      top.concat(fr, rt).forEach(function(p){ xs.push(p[0]); ys.push(p[1]); });
    });
    return {svg: s, x0: Math.min.apply(null, xs), x1: Math.max.apply(null, xs), y0: Math.min.apply(null, ys), y1: Math.max.apply(null, ys)};
  }
  function isoFit(H, boxW, boxH){   // 상자 안에 꼭 맞게 그린 등각 그림(그룹)
    var t = isoParts(H, 10, 0, 0), k = Math.min(boxW / (t.x1 - t.x0), boxH / (t.y1 - t.y0)) * 10;
    k = Math.min(k, 9);
    var q = isoParts(H, k, 0, 0), w = q.x1 - q.x0, h = q.y1 - q.y0, dx = (boxW - w) / 2 - q.x0, dy = (boxH - h) / 2 - q.y0;
    return '<g transform="translate(' + dx.toFixed(2) + " " + dy.toFixed(2) + ')">' + q.svg + "</g>";
  }
  function viewGrid(vals, hmax, cs, fillOn){   // 칸 그리드(아래가 바닥). vals[i] 높이만큼 칠함(fillOn일 때)
    var s = "", n = vals.length, i, z;
    for(i = 0; i < n; i++) for(z = 0; z < hmax; z++){
      var on = fillOn && z < vals[i];
      s += '<rect x="' + (i * cs) + '" y="' + ((hmax - 1 - z) * cs) + '" width="' + cs + '" height="' + cs + '" fill="' + (on ? "#8f8f8f" : "#fff") + '" stroke="#000" stroke-width=".55"/>';
    }
    return s;
  }
  function cubeSVG(P, ans){
    var W = 190, s = "", cs, hm = P.hmax;
    if(P.t === 1){
      // 왼쪽: 쌓은 그림 / 오른쪽: 위에서 본 모양(수) / 아래: 앞·옆 모양 칸 + 개수
      var R = P.H.length, C = P.H[0].length, tcs = 11;
      s += '<g transform="translate(2 4)">' + isoFit(P.H, 92, 56) + "</g>";
      s += '<text x="48" y="64" font-size="4" text-anchor="middle" font-weight="800">쌓아 놓은 모양</text>';
      var tx = 118;
      s += '<text x="' + (tx + C * tcs / 2) + '" y="6" font-size="4.2" text-anchor="middle" font-weight="800">위에서 본 모양 (쌓은 개수)</text>';
      for(var r = 0; r < R; r++) for(var c = 0; c < C; c++){
        s += '<rect x="' + (tx + c * tcs) + '" y="' + (9 + r * tcs) + '" width="' + tcs + '" height="' + tcs + '" fill="' + (P.H[r][c] ? "#fff" : "#e6e6e6") + '" stroke="#000" stroke-width=".7"/>';
        if(P.H[r][c]) s += txt(tx + c * tcs + tcs / 2, 9 + r * tcs + tcs / 2 + 2.4, String(P.H[r][c]), 6.4);
      }
      s += '<text x="' + (tx + C * tcs / 2) + '" y="' + (9 + R * tcs + 5) + '" font-size="3.8" text-anchor="middle" font-weight="600">(아래쪽이 앞)</text>';
      cs = 8.4; var by = 80;
      s += '<g transform="translate(6 ' + (by + 4) + ')">' + viewGrid(P.f, hm, cs, ans) + "</g>";
      s += '<text x="' + (6 + P.f.length * cs / 2) + '" y="' + (by + 2) + '" font-size="3.8" text-anchor="middle" font-weight="800">앞에서 본 모양</text>';
      var sx = 6 + P.f.length * cs + 24;
      s += '<g transform="translate(' + sx + " " + (by + 4) + ')">' + viewGrid(P.s, hm, cs, ans) + "</g>";
      s += '<text x="' + (sx + P.s.length * cs / 2) + '" y="' + (by + 2) + '" font-size="4" text-anchor="middle" font-weight="800">오른쪽 옆에서 본 모양</text>';
      var ax = sx + P.s.length * cs + 14;
      s += '<text x="' + ax + '" y="' + (by + 14) + '" font-size="5" font-weight="800">쌓기나무는 모두</text>';
      s += ans ? '<text x="' + (ax + 52) + '" y="' + (by + 14) + '" font-size="6" font-weight="800">' + P.total + "개</text>" : '<path d="M' + (ax + 44) + " " + (by + 14.5) + "H" + (ax + 62) + '" stroke="#000" stroke-width=".6"/><text x="' + (ax + 64) + '" y="' + (by + 14) + '" font-size="5" font-weight="800">개</text>';
      return svgOpen(W, by + 4 + hm * cs + 3) + s + "</svg>";
    }
    // t === 2
    cs = Math.min(11, 92 / Math.max(P.f.length + P.s.length, hm * 2 - 2));
    var gy = 10;
    s += '<text x="' + (4 + P.f.length * cs / 2) + '" y="6.5" font-size="4.4" text-anchor="middle" font-weight="800">앞에서 본 모양</text>';
    s += '<g transform="translate(4 ' + gy + ')">' + viewGrid(P.f, hm, cs, true) + "</g>";
    var sx2 = 4 + P.f.length * cs + 18;
    s += '<text x="' + (sx2 + P.s.length * cs / 2) + '" y="6.5" font-size="4.4" text-anchor="middle" font-weight="800">오른쪽 옆에서 본 모양</text>';
    s += '<g transform="translate(' + sx2 + " " + gy + ')">' + viewGrid(P.s, hm, cs, true) + "</g>";
    var qx = sx2 + P.s.length * cs + 14, bw = W - qx - 2;
    wrap("쌓기나무를 놓는 판은 가로 " + P.f.length + "칸 × 세로 " + P.s.length + "칸이에요. 빈 자리가 있어도 되고, 쌓기나무는 공중에 뜨지 않아요.", Math.max(10, bw / 4.2)).forEach(function(t, i){ s += '<text x="' + qx + '" y="' + (gy + 5 + i * 5.2) + '" font-size="3.9" font-weight="600">' + esc(t) + "</text>"; });
    var yb = gy + hm * cs + 11;
    if(!ans){
      s += '<text x="6" y="' + yb + '" font-size="5" font-weight="800">① 가장 많이 쌓을 때:  ________ 개</text><text x="6" y="' + (yb + 11) + '" font-size="5" font-weight="800">② 가장 적게 쌓을 때:  ________ 개</text>';
      return svgOpen(W, yb + 14) + s + "</svg>";
    }
    s += '<text x="6" y="' + yb + '" font-size="5" font-weight="800">① 가장 많이: ' + P.max + "개   ② 가장 적게: " + P.min + "개</text>";
    var iy = yb + 4;
    s += '<g transform="translate(2 ' + iy + ')">' + isoFit(P.Hmax, 88, 60) + '</g><g transform="translate(98 ' + iy + ')">' + isoFit(P.Hmin, 88, 60) + "</g>";
    s += '<text x="46" y="' + (iy + 66) + '" font-size="3.8" text-anchor="middle" font-weight="600">가장 많을 때의 한 가지</text><text x="142" y="' + (iy + 66) + '" font-size="3.8" text-anchor="middle" font-weight="600">가장 적을 때의 한 가지</text>';
    return svgOpen(W, iy + 70) + s + "</svg>";
  }
  KINDS.cube = {name: "쌓기나무", how: "쌓기나무를 쌓아 만든 모양을 위·앞·옆에서 본 모양으로 나타내요. 보이는 모양을 보고 알맞게 답해 보세요.", grade: false,
    label: function(lv){ return ["위에서 본 수 3×3", "위에서 본 수 3×4", "앞·옆 → 최대·최소 3×3", "앞·옆 → 최대·최소 4×4", "앞·옆 → 최대·최소 5×5"][lv - 1]; },
    cap: function(lv){ return lv <= 2 ? 2 : 2; }, most: function(){ return 60; },
    make: function(lv, used){ return makeCubes(lv, used); },
    svg: cubeSVG,
    foot: function(P){ return P.t === 1 ? "앞에서 본 모양과 오른쪽 옆에서 본 모양을 색칠하고, 쌓기나무의 수를 구해요." : "앞과 옆에서 본 모양이 같은 쌓기 방법은 여러 가지예요."; },
    ansCap: function(P){ return P.t === 1 ? "모두 " + P.total + "개" : "최대 " + P.max + "개 · 최소 " + P.min + "개"; }};

  /* ================= 🎲 확률 실험 =================
     이론 확률(경우의 수 세기)을 먼저 구하고, 직접 던져 기록한 상대도수와 비교해요. */
  function enumSpace(sp){
    var out = [], i;
    if(sp.t === "coin"){ var n = sp.n; for(i = 0; i < (1 << n); i++){ var a = []; for(var j = 0; j < n; j++) a.push((i >> j) & 1); out.push(a); } }
    else if(sp.t === "dice"){ var arr = [[]]; for(i = 0; i < sp.n; i++){ var nx = []; arr.forEach(function(p){ for(var d = 1; d <= 6; d++) nx.push(p.concat([d])); }); arr = nx; } out = arr; }
    else if(sp.t === "bag"){   // 구슬에 번호를 붙여 두 번 꺼내는 순서쌍 (색: 0 빨강, 1 파랑)
      var balls = []; for(i = 0; i < sp.red; i++) balls.push(0); for(i = 0; i < sp.blue; i++) balls.push(1);
      balls.forEach(function(x, p){ balls.forEach(function(y, q){ if(sp.rep || p !== q) out.push([x, y]); }); });
    }
    return out;
  }
  function isPrime(n){ if(n < 2) return false; for(var d = 2; d * d <= n; d++) if(n % d === 0) return false; return true; }
  function sum(a){ return a.reduce(function(x, y){ return x + y; }, 0); }
  var EVT = {   // 사건: 판정 함수와 말
    even: {f: function(o){ return o[0] % 2 === 0; }, tx: function(){ return "짝수의 눈이 나올"; }},
    odd3: {f: function(o){ return o[0] % 2 === 1; }, tx: function(){ return "홀수의 눈이 나올"; }},
    mult: {f: function(o, e){ return o[0] % e.k === 0; }, tx: function(e){ return e.k + "의 배수의 눈이 나올"; }},
    ge: {f: function(o, e){ return o[0] >= e.k; }, tx: function(e){ return e.k + " 이상의 눈이 나올"; }},
    le: {f: function(o, e){ return o[0] <= e.k; }, tx: function(e){ return e.k + " 이하의 눈이 나올"; }},
    prime: {f: function(o){ return isPrime(o[0]); }, tx: function(){ return "소수의 눈이 나올"; }},
    divof: {f: function(o, e){ return e.k % o[0] === 0; }, tx: function(e){ return e.k + "의 약수의 눈이 나올"; }},
    multOrEven: {f: function(o, e){ return o[0] % e.k === 0 || o[0] % 2 === 0; }, tx: function(e){ return e.k + "의 배수이거나 짝수인 눈이 나올"; }},
    notMult: {f: function(o, e){ return o[0] % e.k !== 0; }, tx: function(e){ return e.k + "의 배수가 아닌 눈이 나올"; }},
    allH: {f: function(o){ return o.every(function(x){ return x === 1; }); }, tx: function(){ return "모두 앞면이 나올"; }},
    allT: {f: function(o){ return o.every(function(x){ return x === 0; }); }, tx: function(){ return "모두 뒷면이 나올"; }},
    diffFace: {f: function(o){ return o[0] !== o[1]; }, tx: function(){ return "서로 다른 면이 나올"; }},
    sameFace: {f: function(o){ return o[0] === o[1]; }, tx: function(){ return "같은 면이 나올"; }},
    atLeastH: {f: function(o, e){ return sum(o) >= e.k; }, tx: function(e){ return "앞면이 적어도 " + e.k + "개 나올"; }},
    exactH: {f: function(o, e){ return sum(o) === e.k; }, tx: function(e){ return "앞면이 꼭 " + e.k + "개 나올"; }},
    atLeastT: {f: function(o, e){ return o.length - sum(o) >= e.k; }, tx: function(e){ return "뒷면이 적어도 " + e.k + "개 나올"; }},
    sumEq: {f: function(o, e){ return sum(o) === e.k; }, tx: function(e){ return "나온 눈의 합이 " + e.k + "이 될"; }},
    sumGe: {f: function(o, e){ return sum(o) >= e.k; }, tx: function(e){ return "나온 눈의 합이 " + e.k + " 이상이 될"; }},
    sumLe: {f: function(o, e){ return sum(o) <= e.k; }, tx: function(e){ return "나온 눈의 합이 " + e.k + " 이하가 될"; }},
    sumPrime: {f: function(o){ return isPrime(sum(o)); }, tx: function(){ return "나온 눈의 합이 소수가 될"; }},
    sumMult: {f: function(o, e){ return sum(o) % e.k === 0; }, tx: function(e){ return "나온 눈의 합이 " + e.k + "의 배수가 될"; }},
    sumEven: {f: function(o){ return sum(o) % 2 === 0; }, tx: function(){ return "나온 눈의 합이 짝수가 될"; }},
    same: {f: function(o){ return o[0] === o[1]; }, tx: function(){ return "두 눈이 서로 같을"; }},
    diffEq: {f: function(o, e){ return Math.abs(o[0] - o[1]) === e.k; }, tx: function(e){ return "두 눈의 차가 " + e.k + "이 될"; }},
    prodEven: {f: function(o){ return (o[0] * o[1]) % 2 === 0; }, tx: function(){ return "두 눈의 곱이 짝수가 될"; }},
    prodOdd: {f: function(o){ return (o[0] * o[1]) % 2 === 1; }, tx: function(){ return "두 눈의 곱이 홀수가 될"; }},
    prodGe: {f: function(o, e){ return o[0] * o[1] >= e.k; }, tx: function(e){ return "두 눈의 곱이 " + e.k + " 이상이 될"; }},
    prodEq: {f: function(o, e){ return o[0] * o[1] === e.k; }, tx: function(e){ return "두 눈의 곱이 " + e.k + "이 될"; }},
    atLeast6: {f: function(o){ return o.some(function(x){ return x === 6; }); }, tx: function(){ return "6의 눈이 적어도 한 번 나올"; }},
    allDiff3: {f: function(o){ return o[0] !== o[1] && o[1] !== o[2] && o[0] !== o[2]; }, tx: function(){ return "세 눈이 모두 다를"; }},
    bothRed: {f: function(o){ return o[0] === 0 && o[1] === 0; }, tx: function(){ return "두 개 모두 빨간 구슬이 나올"; }},
    sameColor: {f: function(o){ return o[0] === o[1]; }, tx: function(){ return "두 구슬의 색이 같을"; }},
    diffColor: {f: function(o){ return o[0] !== o[1]; }, tx: function(){ return "두 구슬의 색이 다를"; }},
    atLeastRed: {f: function(o){ return o[0] === 0 || o[1] === 0; }, tx: function(){ return "빨간 구슬이 적어도 한 개 나올"; }}
  };
  function probOf(P){
    var sp = enumSpace(P.sp), E = EVT[P.ev.t], a = sp.filter(function(o){ return E.f(o, P.ev); }).length, b = sp.length, g = gcd(a, b);
    return {a: a, b: b, num: a / g, den: b / g};
  }
  function setupText(sp){
    if(sp.t === "coin") return sp.n === 1 ? "동전 1개를 던질 때" : "서로 다른 동전 " + sp.n + "개를 동시에 던질 때";
    if(sp.t === "dice") return sp.n === 1 ? "주사위 1개를 던질 때" : "서로 다른 주사위 " + sp.n + "개를 동시에 던질 때";
    return "빨간 구슬 " + sp.red + "개와 파란 구슬 " + sp.blue + "개가 든 주머니에서 구슬을 한 개씩 두 번 꺼낼 때(" + (sp.rep ? "꺼낸 구슬을 도로 넣고" : "꺼낸 구슬을 도로 넣지 않고") + ")";
  }
  var D1 = {t: "dice", n: 1}, D2 = {t: "dice", n: 2}, D3 = {t: "dice", n: 3}, C1 = {t: "coin", n: 1}, C2 = {t: "coin", n: 2}, C3 = {t: "coin", n: 3};
  function bag(r, b, rep){ return {t: "bag", red: r, blue: b, rep: rep}; }
  var PTAB = [   // ★별 문제 틀: [공간, 사건]
    function(){ return pick([[D1, {t: "even"}], [D1, {t: "odd3"}], [D1, {t: "mult", k: pick([2, 3, 4, 5, 6])}], [D1, {t: "ge", k: ri(2, 6)}], [D1, {t: "le", k: ri(1, 5)}], [D1, {t: "prime"}], [D1, {t: "divof", k: pick([4, 6, 8, 10, 12])}]] ); },
    function(){ return pick([[C2, {t: "allH"}], [C2, {t: "diffFace"}], [C2, {t: "atLeastH", k: 1}], [C2, {t: "atLeastT", k: 1}], [C2, {t: "sameFace"}], [D1, {t: "multOrEven", k: 3}], [D1, {t: "multOrEven", k: 5}], [D1, {t: "notMult", k: pick([2, 3, 4])}], [C2, {t: "exactH", k: 1}]]); },
    function(){ return pick([[D2, {t: "sumEq", k: ri(3, 11)}], [D2, {t: "same"}], [D2, {t: "prodEven"}], [D2, {t: "prodOdd"}], [D2, {t: "sumGe", k: ri(8, 11)}], [D2, {t: "sumLe", k: ri(3, 5)}], [D2, {t: "sumEq", k: pick([5, 6, 7, 8, 9])}], [D2, {t: "sumEven"}]]); },
    function(){ return pick([[C3, {t: "exactH", k: ri(1, 2)}], [C3, {t: "allH"}], [C3, {t: "atLeastT", k: 1}], [C3, {t: "atLeastH", k: 2}], [D2, {t: "diffEq", k: ri(1, 4)}], [D2, {t: "prodGe", k: ri(12, 25)}], [D2, {t: "prodEq", k: pick([6, 12, 4, 8, 9])}], [D2, {t: "sumMult", k: pick([3, 4, 5])}], [bag(ri(2, 4), ri(2, 4), true), {t: pick(["bothRed", "sameColor", "diffColor", "atLeastRed"])}]]); },
    function(){ return pick([[bag(ri(2, 5), ri(2, 5), false), {t: pick(["bothRed", "sameColor", "diffColor", "atLeastRed"])}], [D2, {t: "sumPrime"}], [D3, {t: "atLeast6"}], [D3, {t: "allDiff3"}], [D3, {t: "sumEq", k: ri(5, 9)}], [D3, {t: "sumEven"}], [D3, {t: "sumGe", k: ri(14, 16)}], [C3, {t: "atLeastH", k: 1}]]); }
  ];
  var PN_ = [24, 24, 36, 40, 40];   // 직접 던지는 횟수(★별)
  function makeProb(lv, used){
    for(var t = 0; t < 200; t++){
      var q = PTAB[lv - 1](), P = {kind: "prob", sp: q[0], ev: q[1], lv: lv, N: PN_[lv - 1]}, pr = probOf(P);
      if(pr.a === 0 || pr.a === pr.b) continue;
      if(lv >= 3 && pr.den <= 2 && !rnd(2)) continue;
      var key = "pb" + JSON.stringify(q); if(used[key]) continue; used[key] = 1;
      P.pr = pr; P.expected = P.N * pr.a / pr.b; return P;
    }
    return null;
  }
  function fracTxt(pr){ return pr.den === 1 ? String(pr.num) : pr.num + "/" + pr.den; }
  function probAns(P){
    var W = 100, s = "", E = EVT[P.ev.t], y = 6, dice2 = P.sp.t === "dice" && P.sp.n === 2;
    wrap(setupText(P.sp) + " " + E.tx(P.ev) + " 확률", 22).forEach(function(t){ s += '<text x="2" y="' + y + '" font-size="4.6" font-weight="700">' + esc(t) + "</text>"; y += 5.6; });
    y += 2;
    var rows = ["① 전체 경우의 수: " + P.pr.b + "가지", "② 사건이 일어나는 경우: " + P.pr.a + "가지", "③ 확률 = " + P.pr.a + "/" + P.pr.b + (P.pr.den !== P.pr.b ? " = " + fracTxt(P.pr) : "")];
    rows.forEach(function(t, i){ s += '<text x="2" y="' + y + '" font-size="' + (i === 2 ? 6 : 5) + '" font-weight="800">' + esc(t) + "</text>"; y += i === 2 ? 7.5 : 6.6; });
    wrap(P.N + "번 하면 이론상 약 " + (+P.expected.toFixed(1)) + "번 (" + fracTxt(P.pr) + " × " + P.N + "), 상대도수는 약 " + (+(P.pr.a / P.pr.b).toFixed(3)) + " 에 가까워져요.", 23).forEach(function(t){ s += '<text x="2" y="' + y + '" font-size="4.3" font-weight="600">' + esc(t) + "</text>"; y += 5.2; });
    if(dice2){
      var cs = 6.2, tx = 6, top = y + 6;
      s += '<text x="' + (tx + 3.5 * cs) + '" y="' + (top - 4) + '" font-size="3.4" text-anchor="middle" font-weight="600">첫째 주사위 →  (칠한 칸이 사건)</text>';
      for(var i = 0; i < 6; i++){
        s += txt(tx + (i + 1.5) * cs, top - .2, String(i + 1), 3.6) + txt(tx + .5 * cs, top + (i + 1) * cs - 1.6, String(i + 1), 3.6);
        for(var j = 0; j < 6; j++) s += '<rect x="' + (tx + (j + 1) * cs) + '" y="' + (top + i * cs + .8) + '" width="' + cs + '" height="' + cs + '" fill="' + (E.f([j + 1, i + 1], P.ev) ? "#8f8f8f" : "#fff") + '" stroke="#000" stroke-width=".5"/>';
      }
      y = top + 6 * cs + 3;
    }
    return svgOpen(W, y + 1) + s + "</svg>";
  }
  function probSVG(P, ans){
    if(ans) return probAns(P);
    var W = 190, s = "", E = EVT[P.ev.t], y = 7, dice2 = P.sp.t === "dice" && P.sp.n === 2;
    s += '<text x="3" y="' + y + '" font-size="4.8" font-weight="700">' + esc(setupText(P.sp)) + "</text>"; y += 8;
    wrap(E.tx(P.ev) + " 확률을 구하세요.", dice2 ? 26 : 36).forEach(function(t){ s += '<text x="3" y="' + y + '" font-size="6" font-weight="800">' + esc(t) + "</text>"; y += 7.4; });
    var ty = y + 1;
    if(dice2){   // 6×6 표 (가로: 첫째 주사위, 세로: 둘째 주사위)
      var cs = 7, tx = 140, top = 12;
      s += '<text x="' + (tx + 3.5 * cs) + '" y="' + (top - 7.6) + '" font-size="3.6" text-anchor="middle" font-weight="600">첫째 주사위 →</text><text x="' + (tx + .5 * cs) + '" y="' + (top - 3.2) + '" font-size="3.2" text-anchor="middle" font-weight="600">둘째↓</text>';
      for(var i = 0; i < 6; i++){
        s += txt(tx + (i + 1.5) * cs, top - .3, String(i + 1), 3.8) + txt(tx + .5 * cs, top + (i + 1) * cs - 1.8, String(i + 1), 3.8);
        for(var j = 0; j < 6; j++) s += '<rect x="' + (tx + (j + 1) * cs) + '" y="' + (top + i * cs + .8) + '" width="' + cs + '" height="' + cs + '" fill="#fff" stroke="#000" stroke-width=".5"/>';
      }
    }
    s += '<text x="3" y="' + (ty + 4) + '" font-size="5" font-weight="800">① 전체 경우의 수  ______ 가지</text>';
    s += '<text x="3" y="' + (ty + 13) + '" font-size="5" font-weight="800">② 사건이 일어나는 경우  ______ 가지</text>';
    s += '<text x="3" y="' + (ty + 22) + '" font-size="5" font-weight="800">③ 이론 확률 = ____ ÷ ____ = ________</text>';
    y = Math.max(ty + 30, dice2 ? 64 : 0);
    s += '<text x="3" y="' + y + '" font-size="4.8" font-weight="800">직접 해 보기: ' + P.N + "번 해서, 사건이 일어났으면 ●, 아니면 ○ 로 칠해요.</text>"; y += 3.4;
    var per = 20;
    for(var n = 0; n < P.N; n++){ var cx = 6 + (n % per) * 9 + 3, cy = y + Math.floor(n / per) * 8.4 + 4;
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="3" fill="#fff" stroke="#000" stroke-width=".6"/>'; }
    y += Math.ceil(P.N / per) * 8.4 + 5;
    s += '<text x="3" y="' + y + '" font-size="4.8" font-weight="800">일어난 횟수 ______ 번 → 상대도수 ______ ÷ ' + P.N + " = ________ (소수)</text>"; y += 8.6;
    s += '<text x="3" y="' + y + '" font-size="4.8" font-weight="800">이론 확률 ③ 과 비교: 같은가요? 가까운가요? ______________________</text>'; y += 3;
    return svgOpen(W, y + 2) + s + "</svg>";
  }
  KINDS.prob = {name: "확률 실험", how: "먼저 경우의 수를 세어 이론 확률을 구하고, 직접 해 본 결과(상대도수)와 비교해 보세요. 횟수가 많아질수록 이론 확률에 가까워져요.", grade: false,
    label: function(lv){ return ["주사위·동전 1개", "동전 2개·사건 합치기", "주사위 2개", "동전 3개·구슬", "구슬 꺼내기·세 주사위"][lv - 1]; },
    cap: function(){ return 2; }, most: function(){ return 40; },
    make: function(lv, used){ return makeProb(lv, used); },
    svg: probSVG,
    foot: function(P){ return P.sp.t === "dice" ? "주사위·동전이 없으면 이웃과 나누어 던지거나 쌤 노트 놀이터의 주사위로 해도 돼요." : "동전·주사위가 없으면 쌤 노트 놀이터의 주사위·동전 놀이로 해도 돼요."; },
    ansCap: function(P){ return fracTxt(P.pr); }};

  KINDS.cube.ansPer = 4;
  K.PRINT.into("shape", "pent", "🧩"); K.PRINT.into("shape", "cube", "🧱"); K.PRINT.into("shape", "prob", "🎲");
  K.PRINT4 = {ORI: ORI, PENT: PENT, tile: tile, views: views, maxMin: maxMin, probOf: probOf, enumSpace: enumSpace, EVT: EVT};
})();
