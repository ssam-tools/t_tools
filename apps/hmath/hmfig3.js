/* 📐 고1 수학 미리 보기 · 만지는 그림 3 (공통수학2) — hmfig2.js 뒤에 읽혀 HMFIG 에 더합니다.
   도형의 방정식: dist 두 점 사이의 거리 · inner 내분점 · gcen 무게중심 · ptsl 한 점과 기울기 · perp 수직=90° 돌리기 · foot 점과 직선 사이의 거리
                 circp 원의 방정식 · cirl 원과 직선 · tang 접선 · mv 평행이동 · refl 대칭이동
   집합과 명제: subs 부분집합 · venn 벤 다이어그램 · cntv 원소의 개수 · pqv 명제와 진리집합 · amgm 산술·기하평균
   함수: fmap 화살표 · comp 합성함수 · invf 역함수 · hyp 유리함수 · sqf0·sqf 무리함수
   jidangmath가 Claude와 함께 제작 */
(function(){
  "use strict";
  var F = window.HMFIG, K = F.kit, on = K.on, msg = K.msg, row = K.row, chip = K.chip, mi = K.mi, sg = K.sg, C = K.C, again = K.again;
  var SQ = K.sup(2);
  function fr(a, b){ return '<span class="hmsFr"><i>' + a + "</i><i>" + b + "</i></span>"; }
  function rt(v){ return '<span class="hmsRt">' + v + "</span>"; }
  function gcd(a, b){ a = Math.abs(a); b = Math.abs(b); while(b){ var t = a % b; a = b; b = t; } return a || 1; }
  function q(n, d){ var g = gcd(n, d); n /= g; d /= g; if(d < 0){ n = -n; d = -d; } return d === 1 ? mi(n) : (n < 0 ? "−" : "") + fr(Math.abs(n), d); }      /* 기약분수 */
  function sq(n){ var a = 1, k; for(k = 2; k * k <= n; k++) while(n % (k * k) === 0){ n /= k * k; a *= k; } return n === 1 ? String(a) : (a > 1 ? a : "") + rt(n); }   /* √n 간단히 */
  function xm(a, v){ v = v || "x"; return !a ? v : v + (a > 0 ? " − " + a : " + " + -a); }                       /* x − a */
  function xms(a, v){ return !a ? (v || "x") + SQ : "(" + xm(a, v) + ")" + SQ; }
  /* 막대 여러 개: [[이름, 최소, 최대, 간격, 처음]] */
  function slides(el, L, fn, pre){
    el.innerHTML = (pre || "") + '<div class="hmfCv"></div>' + L.map(function(s){ return '<label class="hmfSl">' + s[0] + ' <input type="range" min="' + s[1] + '" max="' + s[2] + '" step="' + s[3] + '" value="' + s[4] + '" aria-label="' + String(s[0]).replace(/<[^>]+>/g, "") + ' 바꾸기"></label>'; }).join("") + '<div class="hmfOut"></div>';
    var I = [].slice.call(el.querySelectorAll("input")), cv = el.querySelector(".hmfCv"), out = el.querySelector(".hmfOut");
    function go(){ fn(I.map(function(i){ return +i.value; }), cv, out); }
    I.forEach(function(i){ i.oninput = go; }); go(); return go;
  }
  /* 가로세로 한 칸의 길이가 같은 모눈 좌표평면 */
  function grid(x0, x1, y0, y1, label){
    var W = 320, u = W / (x1 - x0), H = +(u * (y1 - y0)).toFixed(1), h = "", i;
    function X(x){ return +((x - x0) * u).toFixed(1); } function Y(y){ return +((y1 - y) * u).toFixed(1); }
    for(i = Math.ceil(x0); i <= x1; i++) h += '<line x1="' + X(i) + '" x2="' + X(i) + '" y1="0" y2="' + H + '" stroke="#EADFC2" stroke-width="1"/>';
    for(i = Math.ceil(y0); i <= y1; i++) h += '<line x1="0" x2="' + W + '" y1="' + Y(i) + '" y2="' + Y(i) + '" stroke="#EADFC2" stroke-width="1"/>';
    if(y0 <= 0 && y1 >= 0) h += '<line x1="0" x2="' + W + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="' + C.INK + '" stroke-width="1.4"/>';
    if(x0 <= 0 && x1 >= 0) h += '<line y1="0" y2="' + H + '" x1="' + X(0) + '" x2="' + X(0) + '" stroke="' + C.INK + '" stroke-width="1.4"/>';
    var step = x1 - x0 > 14 ? 5 : 2;
    for(i = Math.ceil(x0); i <= x1; i++) if(i && i % step === 0 && i > x0 && i < x1 && y0 < 0) h += '<text x="' + X(i) + '" y="' + (Y(0) + 12) + '" text-anchor="middle" font-size="10" fill="#8A7A5C">' + mi(i) + "</text>";
    for(i = Math.ceil(y0); i <= y1; i++) if(i && i % step === 0 && i > y0 && i < y1 && x0 < 0) h += '<text x="' + (X(0) - 4) + '" y="' + (Y(i) + 4) + '" text-anchor="end" font-size="10" fill="#8A7A5C">' + mi(i) + "</text>";
    return {X: X, Y: Y, u: u,
      ln: function(a, b, c, d, col, w, dash){ return '<line x1="' + X(a) + '" y1="' + Y(b) + '" x2="' + X(c) + '" y2="' + Y(d) + '" stroke="' + col + '" stroke-width="' + (w || 3) + '"' + (dash ? ' stroke-dasharray="5 5"' : "") + ' stroke-linecap="round"/>'; },
      fn: function(f, a, b, col, w, dash){ var p = [], k, x, y, out = "", n = 160; for(k = 0; k <= n; k++){ x = a + (b - a) * k / n; y = f(x); if(isFinite(y) && y > y0 - 3 && y < y1 + 3) p.push(X(x) + "," + Y(y)); else { if(p.length > 1) out += pl(p); p = []; } } if(p.length > 1) out += pl(p); function pl(p){ return '<polyline fill="none" stroke="' + col + '" stroke-width="' + (w || 3) + '"' + (dash ? ' stroke-dasharray="4 5"' : "") + ' points="' + p.join(" ") + '"/>'; } return out; },
      pt: function(x, y, col, o){ return '<circle cx="' + X(x) + '" cy="' + Y(y) + '" r="5.5" fill="' + (o ? "#fff" : col) + '" stroke="' + (o ? col : "#fff") + '" stroke-width="' + (o ? 2.5 : 1.5) + '"/>'; },
      ci: function(x, y, r, col, w, dash, fill){ return '<circle cx="' + X(x) + '" cy="' + Y(y) + '" r="' + (r * u).toFixed(1) + '" fill="' + (fill || "none") + '" stroke="' + col + '" stroke-width="' + (w || 3) + '"' + (dash ? ' stroke-dasharray="5 5"' : "") + "/>"; },
      tx: function(x, y, t, col, an, dx, dy){ return '<text x="' + (X(x) + (dx || 0)) + '" y="' + (Y(y) + (dy || 0)) + '" font-size="14" font-weight="800" stroke="#FFFBEB" stroke-width="4" paint-order="stroke" fill="' + (col || C.INK) + '" text-anchor="' + (an || "middle") + '">' + t + "</text>"; },
      po: function(P, fill, col){ return '<polygon points="' + P.map(function(p){ return X(p[0]) + "," + Y(p[1]); }).join(" ") + '" fill="' + fill + '" stroke="' + (col || C.INK) + '" stroke-width="2" stroke-linejoin="round"/>'; },
      svg: function(c){ return '<svg class="hmfPl" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + label + '">' + h + c + "</svg>"; }};
  }
  function P(a, b){ return "(" + mi(a) + ", " + mi(b) + ")"; }

  /* ── 도형의 방정식 ── */
  function distSvg(x, y){
    var g = grid(-5, 8, -4, 8, "두 점과 직각삼각형"), h = "";
    if(x !== 1 && y !== 2) h += g.po([[1, 2], [x, 2], [x, y]], "rgba(255,219,122,.55)", "none");
    h += g.ln(1, 2, x, 2, C.GR, 4) + g.ln(x, 2, x, y, C.BL, 4) + g.ln(1, 2, x, y, C.OR, 4);
    if(x !== 1) h += g.tx((1 + x) / 2, 2, Math.abs(x - 1), C.GR, "middle", 0, y >= 2 ? 17 : -7);
    if(y !== 2) h += g.tx(x, (2 + y) / 2, Math.abs(y - 2), C.BL, x >= 1 ? "start" : "end", x >= 1 ? 7 : -7, 5);
    return g.svg(h + g.pt(1, 2, C.INK) + g.pt(x, y, C.OR) + g.tx(1, 2, "A", C.INK, "middle", x >= 1 ? -12 : 12, 5) + g.tx(x, y, "B", C.OR, "middle", 0, y >= 2 ? -10 : 20));
  }
  function dist(el){
    slides(el, [["B의 x좌표", -4, 7, 1, 4], ["B의 y좌표", -3, 7, 1, 6]], function(v, cv, out){
      var a = Math.abs(v[0] - 1), b = Math.abs(v[1] - 2), n = a * a + b * b, s = Math.sqrt(n);
      cv.innerHTML = distSvg(v[0], v[1]);
      out.innerHTML = msg("A(1, 2), B" + P(v[0], v[1]) + "<br>가로 " + a + "칸, 세로 " + b + "칸 → " + (n ? "AB = " + rt(a + SQ + " + " + b + SQ) + " = " + rt(n) + (sq(n) === rt(n) ? "" : " = <b>" + sq(n) + "</b>") + (s % 1 ? "" : " (딱 떨어져요!)") : "두 점이 겹쳤어요. 거리는 0"), n > 0);
    });
  }
  function inner(el){
    slides(el, [["m", 1, 5, 1, 2], ["n", 1, 5, 1, 1]], function(v, cv, out){
      var m = v[0], n = v[1], s = m + n, A = [1, 1], B = [7, 4], px = A[0] + 6 * m / s, py = A[1] + 3 * m / s, g = grid(-1, 9, -1, 6, "선분을 m 대 n으로 나누는 점"), h = g.ln(1, 1, 7, 4, C.INK, 2), i, t, u;
      h += g.ln(1, 1, px, py, C.OR, 6) + g.ln(px, py, 7, 4, C.BL, 6);
      for(i = 1; i < s; i++){ t = 1 + 6 * i / s; u = 1 + 3 * i / s; h += g.ln(t - .08, u + .16, t + .08, u - .16, C.INK, 2); }
      cv.innerHTML = g.svg(h + g.pt(1, 1, C.INK) + g.pt(7, 4, C.INK) + g.pt(px, py, C.RD) + g.tx(1, 1, "A(1, 1)", C.INK, "middle", 0, 22) + g.tx(7, 4, "B(7, 4)", C.INK, "middle", 0, -12) + g.tx(px, py, "P", C.RD, "middle", -8, -12) + g.tx((1 + px) / 2, (1 + py) / 2, m, C.OR, "middle", 9, 20) + g.tx((7 + px) / 2, (4 + py) / 2, n, C.BL, "middle", 9, 20));
      out.innerHTML = msg("전체를 " + s + "칸으로 나누고 A에서 " + m + "칸 갔어요.<br>x좌표: " + fr(m + " × 7 + " + n + " × 1", s) + " = <b>" + q(m * 7 + n, s) + "</b> · y좌표: " + fr(m + " × 4 + " + n + " × 1", s) + " = <b>" + q(m * 4 + n, s) + "</b>" + (m === n ? "<br>m = n 이면 한가운데, 중점이에요." : ""), true);
    });
  }
  function gcen(el){
    var at = 0;
    slides(el, [["A의 x좌표", -3, 6, 1, 1], ["A의 y좌표", 2, 7, 1, 7]], function(v, cv, out){
      var A = v, B = [-3, -1], D = [5, 0], g = grid(-5, 8, -3, 8, "삼각형의 세 중선과 무게중심"), M = [(B[0] + D[0]) / 2, (B[1] + D[1]) / 2], G = [(A[0] + 2) / 3, (A[1] - 1) / 3];
      function md(p, a, b){ return g.ln(p[0], p[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, "#B9A679", 2); }
      cv.innerHTML = g.svg(g.po([A, B, D], "rgba(169,221,184,.5)") + md(B, A, D) + md(D, A, B) + g.ln(A[0], A[1], G[0], G[1], C.OR, 5) + g.ln(G[0], G[1], M[0], M[1], C.BL, 5) + g.tx((A[0] + G[0]) / 2, (A[1] + G[1]) / 2, "2", C.OR, "start", 8, 0) + g.tx((M[0] + G[0]) / 2, (M[1] + G[1]) / 2, "1", C.BL, "start", 8, 6) + g.pt(G[0], G[1], C.RD) + g.tx(A[0], A[1], "A", C.INK, "middle", 0, A[1] > 7 ? 0 : -8) + g.tx(B[0], B[1], "B", C.INK, "middle", 0, 18) + g.tx(D[0], D[1], "C", C.INK, "middle", 6, 18) + g.tx(G[0], G[1], "G", C.RD, "end", -9, 5));
      out.innerHTML = msg("A" + P(A[0], A[1]) + ", B(−3, −1), C(5, 0)<br>G = (" + fr(mi(A[0]) + " − 3 + 5", 3) + ", " + fr(A[1] + " − 1 + 0", 3) + ") = <b>(" + q(A[0] + 2, 3) + ", " + q(A[1] - 1, 3) + ")</b><br>A를 옮겨도 세 중선은 늘 한 점에서 만나요.", true);
    });
  }
  function ptsl(el){
    slides(el, [["기울기 m", -4, 4, .5, 2]], function(v, cv, out){
      var m = v[0], b = 3 - m, g = grid(-6, 7, -4, 8, "점 (1, 3)을 지나는 직선"), d = m * 2, ms = q(m * 2, 2), t = Math.abs(m) === 1 ? (m < 0 ? "−" : "") : ms;
      cv.innerHTML = g.svg(g.fn(function(x){ return m * x + b; }, -6, 7, C.OR) + (m ? g.ln(1, 3, 2, 3, C.GR, 4) + g.ln(2, 3, 2, 3 + m, C.BL, 4) + g.tx(1.5, 3, "1", C.GR, "middle", 0, m > 0 ? 16 : -6) + g.tx(2, 3 + m / 2, d % 2 ? mi(m) : mi(m), C.BL, "start", 6, 5) : "") + g.pt(0, b, C.GR) + g.pt(1, 3, C.RD) + g.tx(1, 3, "(1, 3)", C.RD, "end", -10, -6));
      var bs = q(6 - d, 2);
      out.innerHTML = msg("y − 3 = " + ms + (m ? "" : " ") + "(x − 1) → <b>y = " + (m ? t + "x " + (b ? (b < 0 ? "− " + bs.replace("−", "") : "+ " + bs) : "") : "3") + "</b><br>기울기를 바꿔도 직선은 늘 점 (1, 3) 을 축으로 돌아요.", true);
    });
  }
  function perpSvg(a, b, big){
    var g = grid(-5, 5, -4.5, 4.5, "직각으로 만나는 두 직선"), m = b / a, h = "", col2 = C.BL;
    h += g.fn(function(x){ return m * x; }, -5, 5, C.OR) + g.fn(function(x){ return -x / m; }, -5, 5, col2);
    h += g.po([[0, 0], [a, 0], [a, b]], "rgba(243,154,61,.35)", C.OR) + g.po([[0, 0], [0, a], [-b, a]], "rgba(47,111,181,.25)", C.BL);
    if(!big) h += g.tx(a / 2, 0, a, C.OR, "middle", 0, b > 0 ? 17 : -6) + g.tx(a, b / 2, mi(b), C.OR, "start", 6, 5) + g.tx(0, a / 2, a, C.BL, b > 0 ? "start" : "end", b > 0 ? 6 : -6, 5) + g.tx(-b / 2, a, mi(-b), C.BL, "middle", 0, -7);
    var s = .45, k = Math.sqrt(a * a + b * b), u = [a / k * s, b / k * s], w = [-b / k * s, a / k * s];
    return g.svg(h + '<polyline fill="none" stroke="' + C.INK + '" stroke-width="2" points="' + [[u[0], u[1]], [u[0] + w[0], u[1] + w[1]], [w[0], w[1]]].map(function(p){ return g.X(p[0]) + "," + g.Y(p[1]); }).join(" ") + '"/>');
  }
  function perp(el){
    var L = [[1, 2], [1, 3], [3, 2], [2, 1], [1, -2], [3, -1]], c = 0;
    function draw(){
      var a = L[c][0], b = L[c][1];
      el.innerHTML = '<div class="hmfCv">' + perpSvg(a, b) + "</div>" + row(L.map(function(v, i){ return chip(i, q(v[1], v[0]), {on: i === c}); }).join(""))
        + msg("주황 계단(가로 " + a + ", 세로 " + mi(b) + ")을 90° 돌리면 파랑 계단(가로 " + mi(-b) + ", 세로 " + a + ")이 돼요.<br>기울기 " + q(b, a) + " 과 " + q(-a, b) + " → 곱하면 <b>−1</b>", true);
    }
    on(el, function(k){ c = +k; draw(); }); draw();
  }
  function foot(el){
    slides(el, [["점 Q 옮기기", -3, 3, .5, 2.5]], function(v, cv, out){
      /* 직선 3x + 4y − 5 = 0 (점 (3, −1) 에서 (−4, 3) 방향), 점 P(4, 7): |12 + 28 − 5| / 5 = 7, 수선의 발 (−1/5, 7/5) */
      var t = v[0], Q = [-.2 + t * 1.6, 1.4 - t * 1.2], d = Math.sqrt(49 + 4 * t * t), z = t === 0, g = grid(-7, 8, -3, 8, "점과 직선 사이의 거리");
      var h = g.fn(function(x){ return (5 - 3 * x) / 4; }, -7, 8, C.INK, 3) + g.ln(4, 7, -.2, 1.4, "#B9A679", 2, 1) + g.ln(4, 7, Q[0], Q[1], z ? C.GR : C.OR, 4) + g.pt(4, 7, C.RD) + g.pt(Q[0], Q[1], z ? C.GR : C.OR) + g.tx(4, 7, "P(4, 7)", C.RD, "start", 9, 5) + g.tx(Q[0], Q[1], "Q", z ? C.GR : C.OR, "middle", -4, 20);
      if(z) h += '<polyline fill="none" stroke="' + C.INK + '" stroke-width="2" points="' + [[-.2 + .3, 1.4 + .4], [-.2 + .3 + .4, 1.4 + .4 - .3], [-.2 + .4, 1.4 - .3]].map(function(p){ return g.X(p[0]) + "," + g.Y(p[1]); }).join(" ") + '"/>';
      cv.innerHTML = g.svg(h);
      out.innerHTML = msg("직선 3x + 4y − 5 = 0 위에서 Q를 움직여요.<br>PQ " + (z ? "= <b>7</b> — 직각으로 만날 때 가장 짧아요!<br>공식으로도 " + fr("|3 × 4 + 4 × 7 − 5|", rt("3" + SQ + " + 4" + SQ)) + " = " + fr(35, 5) + " = 7" : "≈ <b>" + d.toFixed(2) + "</b> · 더 짧은 곳을 찾아보세요."), z);
    });
  }
  function circpSvg(d, small){
    var g = grid(-5, 9, -5, 7, "원 위의 점과 중심까지의 거리"), r = d * Math.PI / 180, x = 2 + 5 * Math.cos(r), y = 1 + 5 * Math.sin(r), h = g.ci(2, 1, 5, C.OR, 3.5);
    h += g.po([[2, 1], [x, 1], [x, y]], "rgba(255,219,122,.55)", "none") + g.ln(2, 1, x, 1, C.GR, 4) + g.ln(x, 1, x, y, C.BL, 4) + g.ln(2, 1, x, y, C.INK, 3) + g.tx((2 + x) / 2, (1 + y) / 2, "5", C.INK, "middle", x >= 2 ? -9 : 9, -5);
    return g.svg(h + g.pt(2, 1, C.INK) + g.pt(x, y, C.RD) + (small ? "" : g.tx(2, 1, "(2, 1)", C.INK, "middle", 0, y >= 1 ? 20 : -10) + g.tx(x, y, "(x, y)", C.RD, "middle", 0, y >= 1 ? -11 : 21)));
  }
  function circp(el){
    slides(el, [["점 돌리기", 0, 350, 10, 50]], function(v, cv, out){
      var r = v[0] * Math.PI / 180, a = 5 * Math.cos(r), b = 5 * Math.sin(r);
      cv.innerHTML = circpSvg(v[0]);
      out.innerHTML = msg("가로 x − 2 ≈ " + mi(+a.toFixed(1)) + ", 세로 y − 1 ≈ " + mi(+b.toFixed(1)) + "<br>어디로 돌려도 (가로)" + SQ + " + (세로)" + SQ + " = 5" + SQ + "<br>→ <b>(x − 2)" + SQ + " + (y − 1)" + SQ + " = 25</b>", true);
    });
  }
  function cirl(el){
    slides(el, [["직선 옮기기", 0, 6, .5, 1.5]], function(v, cv, out){
      /* 원 x²+y²=9, 직선 3x+4y=5d → 거리 d */
      var d = v[0], g = grid(-7, 7, -5, 5.5, "원과 직선의 위치 관계"), h = g.ci(0, 0, 3, C.OR, 3.5), k = 5 * d, w = d < 3 ? Math.sqrt(9 - d * d) : 0, f = [.6 * d, .8 * d], col = d < 3 ? C.GR : d === 3 ? C.RD : "#8A7A5C";
      h += g.fn(function(x){ return (k - 3 * x) / 4; }, -7, 7, col) + (d ? g.ln(0, 0, f[0], f[1], C.BL, 4) + g.tx(f[0] / 2, f[1] / 2, "d", C.BL, "end", -8, 0) : "") + g.pt(0, 0, C.INK);
      if(d < 3) h += g.pt(f[0] - .8 * w, f[1] + .6 * w, C.GR) + g.pt(f[0] + .8 * w, f[1] - .6 * w, C.GR); else if(d === 3) h += g.pt(f[0], f[1], C.RD);
      cv.innerHTML = g.svg(h);
      out.innerHTML = msg("원 x" + SQ + " + y" + SQ + " = 9 (반지름 r = 3), 직선 3x + 4y = " + k + "<br>d = " + fr("|−" + k + "|", 5) + " = <b>" + d + "</b><br>" + (d < 3 ? "d &lt; r → <b>서로 다른 두 점</b>에서 만나요." : d === 3 ? "d = r → <b>딱 한 점</b>에서 만나요(접한다)." : "d &gt; r → <b>만나지 않아요.</b>"), true);
    });
  }
  function tang(el){
    var L = [[3, 4], [4, 3], [-3, 4], [4, -3], [0, 5], [5, 0]], c = 0;
    function draw(){
      var a = L[c][0], b = L[c][1], g = grid(-9, 9, -6.5, 8, "원 위의 점에서 그은 접선"), k = .1, h = g.ci(0, 0, 5, C.OR, 3.5);
      h += b ? g.fn(function(x){ return (25 - a * x) / b; }, -9, 9, C.BL) : g.ln(5, -6.5, 5, 8, C.BL);
      h += g.ln(0, 0, a, b, C.GR, 4) + '<polyline fill="none" stroke="' + C.INK + '" stroke-width="2" points="' + [[a - b * k * 1.6, b + a * k * 1.6], [a - b * k * 1.6 - a * k * 1.6, b + a * k * 1.6 - b * k * 1.6], [a - a * k * 1.6, b - b * k * 1.6]].map(function(p){ return g.X(p[0]) + "," + g.Y(p[1]); }).join(" ") + '"/>' + g.pt(0, 0, C.INK) + g.pt(a, b, C.RD);
      function tm(n, v){ return Math.abs(n) === 1 ? v : Math.abs(n) + v; }
      el.innerHTML = '<div class="hmfCv">' + g.svg(h) + "</div>" + row(L.map(function(p, i){ return chip(i, P(p[0], p[1]), {on: i === c}); }).join(""))
        + msg(a && b ? "반지름의 기울기 " + q(b, a) + " → 접선의 기울기 " + q(-a, b) + "<br>접선: <b>" + (a < 0 ? "−" : "") + tm(a, "x") + (b < 0 ? " − " : " + ") + tm(b, "y") + " = 25</b>" : "반지름이 " + (a ? "가로" : "세로") + "로 놓여서 접선은 " + (a ? "세로" : "가로") + "로 서요.<br>공식: " + (a ? "5x + 0y = 25 → <b>x = 5</b>" : "0x + 5y = 25 → <b>y = 5</b>"), true);
    }
    on(el, function(k){ c = +k; draw(); }); draw();
  }
  function mvSvg(t, a, b, lab){
    var g = grid(-7, 8, -5, 7, "평행이동한 도형"), h = "";
    if(t === 0) h = g.pt(1, 2, C.INK) + g.tx(1, 2, "(1, 2)", C.INK, "end", -9, 5) + g.ln(1, 2, 1 + a, 2, C.GR, 3) + g.ln(1 + a, 2, 1 + a, 2 + b, C.BL, 3) + g.pt(1 + a, 2 + b, C.RD) + g.tx(1 + a, 2 + b, P(1 + a, 2 + b), C.RD, a > 3 ? "end" : "start", a > 3 ? -9 : 9, b < 0 ? 18 : -8);
    if(t === 1) h = g.ci(0, 0, 2, "#B9A679", 3, 1) + g.ci(a, b, 2, C.OR, 3.5, 0, "rgba(255,219,122,.4)") + g.ln(0, 0, a, b, C.BL, 2) + g.pt(0, 0, "#8A7A5C") + g.pt(a, b, C.RD);
    if(t === 2) h = g.fn(function(x){ return 2 * x; }, -7, 8, "#B9A679", 3, 1) + g.fn(function(x){ return 2 * (x - a) + b; }, -7, 8, C.OR) + g.ln(0, 0, a, b, C.BL, 2) + g.pt(0, 0, "#8A7A5C") + g.pt(a, b, C.RD);
    if(t === 3) h = g.fn(function(x){ return x * x; }, -3.2, 3.2, "#B9A679", 3, 1) + g.fn(function(x){ return (x - a) * (x - a) + b; }, a - 4, a + 4, C.OR) + g.ln(0, 0, a, b, C.BL, 2) + g.pt(0, 0, "#8A7A5C") + g.pt(a, b, C.RD);
    return g.svg(h);
  }
  function mv(el, o){
    var t = (o || {k: 1}).k, go, N = ["", "원", "직선", "포물선"];
    function fnc(v, cv, out){
      var a = v[0], b = v[1], w = (a ? (a > 0 ? "오른쪽" : "왼쪽") + "으로 " + Math.abs(a) : "") + (a && b ? ", " : "") + (b ? (b > 0 ? "위" : "아래") + "로 " + Math.abs(b) : "") || "제자리";
      cv.innerHTML = mvSvg(t, a, b);
      var c = b - 2 * a;
      out.innerHTML = msg(t === 0 ? w + " → (1 " + sg(a) + ", 2 " + sg(b) + ") = <b>" + P(1 + a, 2 + b) + "</b>" : w + " 옮겼어요. x 대신 " + xm(a) + ", y 대신 " + xm(b, "y") + "<br>"
        + (t === 1 ? "x" + SQ + " + y" + SQ + " = 4 → <b>" + xms(a) + " + " + xms(b, "y") + " = 4</b>" : t === 2 ? "y = 2x → " + xm(b, "y") + " = 2" + (a ? "(" + xm(a) + ")" : "x") + " → <b>y = 2x" + (c ? " " + sg(c) : "") + "</b>" + (!c && a ? "<br>기울기대로 옮겨서 제자리로 왔어요!" : "") : "y = x" + SQ + " → " + xm(b, "y") + " = " + xms(a) + " → <b>y = " + xms(a) + (b ? " " + sg(b) : "") + "</b>"), true);
    }
    go = slides(el, [["x축의 방향으로 a", -4, 5, 1, 3], ["y축의 방향으로 b", -4, 4, 1, 1]], fnc, t ? '<div class="hmfRow">' + [1, 2, 3].map(function(i){ return chip(i, N[i], {on: i === t}); }).join("") + "</div>" : "");
    if(t) on(el, function(k){ t = +k; el.querySelectorAll("[data-hmf]").forEach(function(b){ b.setAttribute("aria-pressed", b.getAttribute("data-hmf") === k); }); go(); });
  }
  function refl(el){
    var L = {x: ["x축", function(p){ return [p[0], -p[1]]; }, "(x, y) → (x, −y) : <b>y의 부호</b>만 바뀌어요."], y: ["y축", function(p){ return [-p[0], p[1]]; }, "(x, y) → (−x, y) : <b>x의 부호</b>만 바뀌어요."], o: ["원점", function(p){ return [-p[0], -p[1]]; }, "(x, y) → (−x, −y) : <b>부호가 모두</b> 바뀌어요. 180° 돌린 것과 같아요."], d: ["직선 y = x", function(p){ return [p[1], p[0]]; }, "(x, y) → (y, x) : <b>자리를 서로</b> 바꿔요."]}, c = "x", T = [[2, 1], [5, 1], [5, 3]];
    function draw(){
      var g = grid(-7, 7, -5.5, 5.5, "대칭이동한 삼각형"), f = L[c][1], R = T.map(f), h = "";
      h += c === "x" ? g.ln(-7, 0, 7, 0, C.GR, 5) : c === "y" ? g.ln(0, -5.5, 0, 5.5, C.GR, 5) : c === "d" ? g.ln(-5.5, -5.5, 5.5, 5.5, C.GR, 4) : g.pt(0, 0, C.GR);
      T.forEach(function(p, i){ h += g.ln(p[0], p[1], R[i][0], R[i][1], "#B9A679", 1.5, 1); });
      h += g.po(T, "rgba(255,219,122,.8)") + g.po(R, "rgba(168,203,239,.8)") + g.pt(5, 3, C.OR) + g.pt(R[2][0], R[2][1], C.BL) + g.tx(5, 3, "(5, 3)", C.OR, "middle", 6, -9) + g.tx(R[2][0], R[2][1], P(R[2][0], R[2][1]), C.BL, "middle", 0, R[2][1] > 0 ? -9 : 20);
      el.innerHTML = '<div class="hmfCv">' + g.svg(h) + "</div>" + row(Object.keys(L).map(function(k){ return chip(k, L[k][0], {on: k === c}); }).join("")) + msg("초록색이 거울이에요. (5, 3) → " + P(R[2][0], R[2][1]) + "<br>" + L[c][2], true);
    }
    on(el, function(k){ c = k; draw(); }); draw();
  }

  /* ── 집합과 명제 ── */
  function subs(el){
    var N = ["치즈", "버섯", "햄"], E = ["#FFDB7A", "#D9C3A5", "#F5AFA0"], s = [0, 0, 0], got = {};
    function nm(k){ var a = N.filter(function(n, i){ return k.charAt(i) === "1"; }); return a.length ? "{" + a.join(", ") + "}" : "∅"; }
    function draw(){
      var k = s.join(""), n; got[k] = 1; n = Object.keys(got).length;
      el.innerHTML = row(N.map(function(t, i){ return chip(i, (s[i] ? "✓ " : "") + t + "<small>" + (s[i] ? "넣음" : "안 넣음") + "</small>", {on: !!s[i], bg: s[i] ? E[i] : ""}); }).join(""))
        + '<div class="hmfSet">' + ["000", "100", "010", "001", "110", "101", "011", "111"].map(function(j){ return '<span class="' + (j === k ? "now" : "") + '">' + (got[j] ? nm(j) : "?") + "</span>"; }).join("") + "</div>"
        + msg(n < 8 ? "토핑을 넣었다 뺐다 하며 모든 경우를 찾아보세요. <b>" + n + " / 8</b>" : "토핑마다 2가지씩 골라서 2 × 2 × 2 = 2" + K.sup(3) + " = <b>8개</b>. ∅(아무것도 안 넣음)와 전체도 부분집합이에요.", n === 8);
    }
    on(el, function(a){ s[+a] = s[+a] ? 0 : 1; draw(); }); draw();
  }
  /* 두 원으로 된 벤 다이어그램. f = 칠할 곳 [A만, 둘 다, B만, 바깥], n = 곳마다 적을 원소 */
  var vid = 0;
  function vennSvg(f, n, A, B){   /* A·B: 이름을 길게 쓸 때(전체집합 U 없음) */
    var id = "hmv" + (++vid), a = '<circle cx="122" cy="98" r="66"', b = '<circle cx="198" cy="98" r="66"', W = "#fff", Y = "#FFCF5C";
    function fill(o){ return o ? Y : W; }
    function put(L, pos){ return (L || []).map(function(t, i){ return pos[i] ? '<text x="' + pos[i][0] + '" y="' + pos[i][1] + '" text-anchor="middle" font-size="17" font-weight="800" fill="' + C.INK + '">' + t + "</text>" : ""; }).join(""); }
    return '<svg class="hmfPl" viewBox="0 0 320 196" role="img" aria-label="벤 다이어그램"><defs><clipPath id="' + id + '">' + a + "/></clipPath></defs>"
      + '<rect x="4" y="4" width="312" height="188" rx="14" fill="' + fill(f[3]) + '" stroke="' + C.INK + '" stroke-width="2"/>' + a + ' fill="' + fill(f[0]) + '"/>' + b + ' fill="' + fill(f[2]) + '"/><g clip-path="url(#' + id + ')">' + b + ' fill="' + fill(f[1]) + '"/></g>'
      + a + ' fill="none" stroke="' + C.OR + '" stroke-width="3"/>' + b + ' fill="none" stroke="' + C.BL + '" stroke-width="3"/>'
      + '<text x="' + (A ? 58 : 66) + '" y="' + (A ? 32 : 46) + '" font-size="17" font-weight="800" fill="' + C.OR + '" text-anchor="middle">' + (A || "A") + '</text><text x="' + (B ? 262 : 254) + '" y="' + (B ? 32 : 46) + '" font-size="17" font-weight="800" fill="' + C.BL + '" text-anchor="middle">' + (B || "B") + '</text>' + (A ? "" : '<text x="22" y="30" font-size="15" font-weight="800">U</text>')
      + put(n[0], [[92, 88], [92, 118], [76, 104]]) + put(n[1], [[150, 88], [172, 88], [150, 116], [172, 116]]) + put(n[2], [[228, 88], [228, 118], [246, 104]]) + put(n[3], [[34, 176], [70, 182], [286, 176], [250, 182], [160, 184]]) + "</svg>";
  }
  function venn(el, o){
    var N = [["4", "12"], ["1", "2", "3", "6"], ["9", "18"], ["5", "7", "8", "10", "11"]], de = o && o.m === "de";
    var O = de ? [["(A ∪ B)<sup>C</sup>", [0, 0, 0, 1]], ["A<sup>C</sup> ∩ B<sup>C</sup>", [0, 0, 0, 1]], ["(A ∩ B)<sup>C</sup>", [1, 0, 1, 1]], ["A<sup>C</sup> ∪ B<sup>C</sup>", [1, 0, 1, 1]], ["A − B", [1, 0, 0, 0]], ["A ∩ B<sup>C</sup>", [1, 0, 0, 0]]]
      : [["A", [1, 1, 0, 0]], ["B", [0, 1, 1, 0]], ["A ∪ B", [1, 1, 1, 0]], ["A ∩ B", [0, 1, 0, 0]]], c = de ? 0 : 3;
    var W = de ? ["합집합의 바깥", "A의 바깥과 B의 바깥이 겹치는 곳 — <b>(A ∪ B)<sup>C</sup> 와 똑같아요</b>", "겹치는 곳만 빼고 전부", "A의 바깥이거나 B의 바깥 — <b>(A ∩ B)<sup>C</sup> 와 똑같아요</b>", "A에서 B와 겹치는 곳을 뺀 것", "A이면서 B의 바깥 — <b>A − B 와 똑같아요</b>"] : ["12의 약수", "18의 약수", "12의 약수이거나 18의 약수 — 겹치는 수는 한 번만 써요", "12의 약수이면서 18의 약수 — <b>공약수</b>예요"];
    function draw(){
      var f = O[c][1], L = []; f.forEach(function(v, i){ if(v) L = L.concat(N[i]); }); L.sort(function(a, b){ return a - b; });
      el.innerHTML = '<div class="hmfCv">' + vennSvg(f, N) + "</div>" + row(O.map(function(v, i){ return chip(i, v[0], {on: i === c}); }).join("")) + msg(W[c] + "<br><b>" + O[c][0] + " = {" + L.join(", ") + "}</b>" + (de ? "" : "<br><small>A = 12의 약수, B = 18의 약수, U = {1, 2, …, 12, 18}</small>"), true);
    }
    on(el, function(k){ c = +k; draw(); }); draw();
  }
  function cntv(el){
    slides(el, [["둘 다인 학생 수", 0, 10, 1, 4]], function(v, cv, out){
      var k = v[0], a = 10, b = 12;
      cv.innerHTML = vennSvg([1, 1, 1, 0], [[a - k], [], [b - k], []], "안경 10", "동생 12").replace("</svg>", '<text x="160" y="104" text-anchor="middle" font-size="20" font-weight="800" fill="' + C.RD + '">' + k + "</text></svg>");
      out.innerHTML = msg("그냥 더하면 10 + 12 = 22. 가운데 <b>" + k + "명</b>을 두 번 셌어요.<br>n(A ∪ B) = 10 + 12 − " + k + " = <b>" + (22 - k) + "명</b>" + (k === 0 ? "<br>겹치지 않으면(서로소) 그냥 더하면 돼요." : k === 10 ? "<br>안경 쓴 학생이 모두 동생이 있어요. A ⊂ B 인 경우예요." : ""), true);
    });
  }
  function pqvSvg(bad, side){
    /* P = 4의 배수 ⊂ Q = 2의 배수, 1~12 */
    var P4 = [4, 8, 12], Q2 = [2, 6, 10], O = [1, 3, 5, 7, 9, 11], h = "", pos = {4: [140, 84], 8: [180, 84], 12: [160, 110], 2: [88, 74], 6: [232, 80], 10: [160, 166], 1: [28, 60], 3: [28, 110], 5: [34, 160], 7: [292, 60], 9: [292, 110], 11: [286, 160]};
    h += '<rect x="4" y="4" width="312" height="188" rx="14" fill="' + (side === "nq" ? "#FFE7A8" : "#fff") + '" stroke="' + C.INK + '" stroke-width="2"/><ellipse cx="160" cy="98" rx="108" ry="80" fill="' + (side === "q" ? "#FFE7A8" : side === "nq" || !side ? "#EAF2FB" : "#EAF2FB") + '" stroke="' + C.BL + '" stroke-width="3"/><ellipse cx="160" cy="98" rx="58" ry="50" fill="' + (side === "p" || side === "q" ? "#FFE7A8" : "#FCEBD6") + '" stroke="' + C.OR + '" stroke-width="3"/>';
    P4.concat(Q2, O).forEach(function(n){ var b = bad.indexOf(n) >= 0; h += (b ? '<circle cx="' + pos[n][0] + '" cy="' + (pos[n][1] - 6) + '" r="14" fill="' + C.RD + '"/>' : "") + '<text x="' + pos[n][0] + '" y="' + pos[n][1] + '" text-anchor="middle" font-size="17" font-weight="800" fill="' + (b ? "#fff" : C.INK) + '">' + n + "</text>"; });
    return '<svg class="hmfPl" viewBox="0 0 320 196" role="img" aria-label="4의 배수의 집합이 2의 배수의 집합 안에 들어 있는 그림">' + h + '<text x="160" y="140" text-anchor="middle" font-size="13" font-weight="800" fill="' + C.OR + '">P 4의 배수</text><text x="160" y="36" text-anchor="middle" font-size="13" font-weight="800" fill="' + C.BL + '">Q 2의 배수</text></svg>';
  }
  function pqv(el, o){
    var c = o && o.t === 2 ? 1 : 0, sc = o && o.t === 3, D = [["p → q", "4의 배수이면 2의 배수이다", "p", [], "노란 곳(P)이 모두 Q 안에 있어요. <b>참</b>"], ["역 q → p", "2의 배수이면 4의 배수이다", "q", [2, 6, 10], "빨간 수는 2의 배수인데 4의 배수가 아니에요(반례). <b>거짓</b>"], ["대우 ~q → ~p", "2의 배수가 아니면 4의 배수가 아니다", "nq", [], "노란 곳(Q의 바깥)은 모두 P의 바깥이기도 해요. <b>참</b>"]];
    if(sc) D = [["p이면 q?", "4의 배수이면 2의 배수인가?", "p", [], "그래요. 4의 배수인 것만으로 <b>충분</b>해요. → p는 q이기 위한 <b>충분조건</b>"], ["q이면 p?", "2의 배수이면 4의 배수인가?", "q", [2, 6, 10], "아니에요. 2, 6, 10 이 반례예요. 하지만 4의 배수가 되려면 2의 배수인 것이 <b>필요</b>해요. → q는 p이기 위한 <b>필요조건</b>"]];
    if(sc) c = 0;
    function draw(){ el.innerHTML = '<div class="hmfCv">' + pqvSvg(D[c][3], D[c][2]) + "</div>" + row(D.map(function(d, i){ return chip(i, d[0], {on: i === c}); }).join("")) + msg("“" + D[c][1] + "”<br>" + D[c][4], true); }
    on(el, function(k){ c = +k; draw(); }); draw();
  }
  function amgm(el){
    slides(el, [["가로 a", 1, 9, 1, 2]], function(v, cv, out){
      /* 지름 a+b=10 인 반원: 반지름 = 산술평균 5, 수선의 길이 = √(ab) */
      var a = v[0], b = 10 - a, s = Math.sqrt(a * b), g = grid(-1, 11, -1.6, 6, "반원 속의 산술평균과 기하평균"), h = "";
      h += '<path d="M' + g.X(0) + " " + g.Y(0) + " A" + 5 * g.u + " " + 5 * g.u + " 0 0 1 " + g.X(10) + " " + g.Y(0) + '" fill="rgba(255,219,122,.35)" stroke="' + C.INK + '" stroke-width="2"/>' + g.ln(0, 0, a, 0, C.OR, 6) + g.ln(a, 0, 10, 0, C.BL, 6) + g.ln(5, 0, 5, 5, C.GR, 3, 1) + g.ln(a, 0, a, s, C.RD, 5) + g.tx(a / 2, 0, "a = " + a, C.OR, "middle", 0, 22) + g.tx(a + b / 2, 0, "b = " + b, C.BL, "middle", 0, 22) + (a === 5 ? "" : g.tx(5, 5, "5", C.GR, "middle", 0, -7)) + g.tx(a, s, "√(ab)", C.RD, a < 5 ? "end" : "start", a < 5 ? -6 : 6, -4);
      cv.innerHTML = g.svg(h);
      out.innerHTML = msg("a + b = 10 인 직사각형의 넓이 ab = <b>" + a * b + "</b><br>초록 점선(반지름) " + fr("a + b", 2) + " = 5, 빨간 막대 " + rt("ab") + (s % 1 ? " ≈ " + s.toFixed(2) : " = " + s) + "<br>" + (a === 5 ? "<b>a = b 일 때 둘이 같아지고, 넓이가 25로 가장 커요.</b>" : "빨간 막대는 반지름보다 길 수 없어요. a를 움직여 가장 길게 만들어 보세요."), a === 5);
    });
  }

  /* ── 함수 ── */
  var XN = ["1", "2", "3"], YN = ["가", "나", "다"], FC = [C.OR, C.GR, C.BL];
  function fmapSvg(M, sel){
    var h = '<ellipse cx="70" cy="110" rx="46" ry="96" fill="#FCEBD6" stroke="' + C.OR + '" stroke-width="2.5"/><ellipse cx="250" cy="110" rx="46" ry="96" fill="#EAF2FB" stroke="' + C.BL + '" stroke-width="2.5"/><text x="70" y="34" text-anchor="middle" font-size="15" font-weight="800" fill="' + C.OR + '">X</text><text x="250" y="34" text-anchor="middle" font-size="15" font-weight="800" fill="' + C.BL + '">Y</text>';
    M.forEach(function(L, i){ L.forEach(function(j){ var y = 62 + i * 52, z = 62 + j * 52, a = Math.atan2(z - y, 142), ex = 231, ey = z - 0; h += '<line x1="90" y1="' + y + '" x2="' + (ex - 9 * Math.cos(a)) + '" y2="' + (ey - 9 * Math.sin(a)) + '" stroke="' + FC[i] + '" stroke-width="4"/><polygon points="0,0 -13,-7 -13,7" fill="' + FC[i] + '" transform="translate(' + ex + " " + ey + ") rotate(" + (a * 180 / Math.PI).toFixed(1) + ')"/>'; }); });
    function dot(x, y, t, k, o, col){ return '<g' + (k ? ' data-hmf="' + k + '" tabindex="0" role="button" aria-label="' + t + '" style="cursor:pointer"' : "") + '><circle cx="' + x + '" cy="' + y + '" r="22" fill="transparent"/><circle cx="' + x + '" cy="' + y + '" r="17" fill="' + (o ? "#FFDB7A" : "#fff") + '" stroke="' + (col || C.INK) + '" stroke-width="' + (o ? 3 : 2) + '"/><text x="' + x + '" y="' + (y + 6) + '" text-anchor="middle" font-size="16" font-weight="800" fill="' + C.INK + '">' + t + "</text></g>"; }
    XN.forEach(function(t, i){ h += dot(70, 62 + i * 52, t, sel == null ? "" : "x" + i, sel === i, FC[i]); });
    YN.forEach(function(t, i){ h += dot(250, 62 + i * 52, t, sel == null ? "" : "y" + i, M.some(function(L){ return L.indexOf(i) >= 0; })); });
    return '<svg class="hmfPl" viewBox="0 0 320 220" role="group" aria-label="집합 X에서 집합 Y로 가는 화살표 그림">' + h + "</svg>";
  }
  function fmap(el, o){
    var one = o && o.m === "one", M = one ? [[0], [1], [1]] : [[0], [], []], sel = one ? 2 : 1;
    function draw(){
      var none = [], many = [], hit = {}, f, inj, sur;
      M.forEach(function(L, i){ if(!L.length) none.push(XN[i]); if(L.length > 1) many.push(XN[i]); L.forEach(function(j){ hit[j] = (hit[j] || 0) + 1; }); });
      f = !none.length && !many.length; sur = Object.keys(hit).length === 3; inj = f && Object.keys(hit).every(function(k){ return hit[k] === 1; });
      var R = YN.filter(function(y, j){ return hit[j]; }).join(", ");
      el.innerHTML = fmapSvg(M, sel) + msg(many.length ? "<b>함수가 아니에요.</b> " + many.join(", ") + "에서 화살표가 두 개 이상 나갔어요." : none.length ? "아직 함수가 아니에요. " + none.join(", ") + "에서 나가는 화살표가 없어요." : inj && sur ? "<b>일대일대응!</b> 겹치는 곳도 빈 곳도 없어요. 화살표를 거꾸로 돌려도 함수예요." : "<b>함수예요.</b> 치역은 {" + R + "}" + (one ? "<br>하지만 한곳에 화살표가 모여서 일대일함수는 아니에요. 고쳐 보세요." : ""), f && (!one || inj))
        + '<p class="hmfMsg" style="font-size:14px;color:var(--sub)">왼쪽 수를 고르고 오른쪽 글자를 누르면 화살표가 생겨요. 한 번 더 누르면 지워져요. 지금 고른 수: <b>' + XN[sel] + "</b></p>" + row(again());
    }
    on(el, function(a){ if(a === "again") M = [[], [], []]; else if(a.charAt(0) === "x") sel = +a.charAt(1); else { var j = +a.charAt(1), i = M[sel].indexOf(j); if(i >= 0) M[sel].splice(i, 1); else M[sel].push(j); } draw(); });
    el.onkeydown = function(e){ var g = e.target.closest("g[data-hmf]"); if(g && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); var k = g.getAttribute("data-hmf"); g.dispatchEvent(new MouseEvent("click", {bubbles: true})); var n = el.querySelector('g[data-hmf="' + k + '"]'); if(n) n.focus(); } };
    draw();
  }
  function comp(el){
    var c = 0, x = 3, F1 = ["2배 하기", "f(x) = 2x", function(v){ return 2 * v; }, "#FCEBD6", C.OR, "f"], G1 = ["3 더하기", "g(x) = x + 3", function(v){ return v + 3; }, "#DDF1E3", C.GR, "g"];
    function draw(){
      var a = c ? G1 : F1, b = c ? F1 : G1, m = a[2](x), y = b[2](m);
      function box(t){ return '<div class="hmfMc" style="background:' + t[3] + ";border-color:" + t[4] + '"><b style="color:' + t[4] + '">' + t[5] + "</b>" + t[0] + "<small>" + t[1] + "</small></div>"; }
      el.innerHTML = '<div class="hmfPipe"><span class="hmfNo">' + mi(x) + "</span><i>→</i>" + box(a) + '<i>→</i><span class="hmfNo">' + mi(m) + "</span><i>→</i>" + box(b) + '<i>→</i><span class="hmfNo me">' + mi(y) + "</span></div>"
        + row(chip("-", "− 1") + chip("+", "+ 1") + chip("s", "🔀 순서 바꾸기", {bg: "#FFDB7A"}))
        + msg((c ? "g를 먼저: <b>(f ∘ g)(" + mi(x) + ") = f(g(" + mi(x) + ")) = f(" + mi(m) + ") = " + mi(y) + "</b><br>식으로는 2(x + 3) = 2x + 6" : "f를 먼저: <b>(g ∘ f)(" + mi(x) + ") = g(f(" + mi(x) + ")) = g(" + mi(m) + ") = " + mi(y) + "</b><br>식으로는 2x + 3"), true);
    }
    on(el, function(k){ if(k === "s") c = 1 - c; else x = Math.max(-5, Math.min(9, x + (k === "+" ? 1 : -1))); draw(); }); draw();
  }
  function invf(el){
    slides(el, [["x", -3, 3, 1, 2]], function(v, cv, out){
      var a = v[0], b = 2 * a + 1, g = grid(-7, 8, -5.5, 7.5, "함수와 역함수의 그래프");
      cv.innerHTML = g.svg(g.fn(function(x){ return x; }, -7, 8, "#B9A679", 2, 1) + g.fn(function(x){ return 2 * x + 1; }, -7, 8, C.OR) + g.fn(function(x){ return (x - 1) / 2; }, -7, 8, C.BL) + g.ln(a, b, b, a, "#8A7A5C", 1.5, 1) + g.pt(a, b, C.OR) + g.pt(b, a, C.BL) + g.tx(5.4, 6.8, "y = x", "#8A7A5C") + g.tx(a, b, P(a, b), C.OR, "end", -9, 0) + g.tx(b, a, P(b, a), C.BL, b > 5 ? "end" : "start", b > 5 ? 0 : 9, b > 5 ? 20 : 14));
      out.innerHTML = msg("f(x) = 2x + 1 : " + mi(a) + " 을 넣으면 " + mi(b) + '<br><span style="color:' + C.BL + '">f<sup>−1</sup>(x) = ' + fr("x − 1", 2) + "</span> : " + mi(b) + " 을 넣으면 다시 " + mi(a) + (a === b ? "<br>f와 f<sup>−1</sup> 이 만나는 점은 직선 y = x 위에 있어요." : "<br>두 점은 직선 y = x 를 거울로 마주 봐요."), true);
    });
  }
  function hypSvg(k, p, r, small){
    var g = grid(-7, 8, -5.5, 6.5, "유리함수의 그래프와 점근선"), f = function(x){ return k / (x - p) + r; }, e = .02, h = "";
    if(!small) h += g.ln(p, -5.5, p, 6.5, C.RD, 2, 1) + g.ln(-7, r, 8, r, C.RD, 2, 1);
    return g.svg(h + g.fn(f, -7, p - e, C.OR) + g.fn(f, p + e, 8, C.OR) + (p || r ? g.pt(p, r, C.RD) : ""));
  }
  function hyp(el, o){
    var only = o && o.m === "k";
    slides(el, only ? [["k", -6, 6, 1, 6]] : [["p (가로로)", -3, 4, 1, 3], ["q (세로로)", -2, 3, 1, 1]], function(v, cv, out){
      if(only){ var k = v[0];
        cv.innerHTML = k ? hypSvg(k, 0, 0) : grid(-7, 8, -5.5, 6.5, "좌표평면").svg("");
        out.innerHTML = msg(k ? "<b>y = " + (k < 0 ? "−" : "") + fr(Math.abs(k), "x") + "</b> · " + (k > 0 ? "제1사분면과 제3사분면" : "제2사분면과 제4사분면") + "<br>x = 1, 10, 100 이면 y = " + mi(k) + ", " + mi(k / 10) + ", " + mi(k / 100) + " … 0에 가까워지지만 닿지는 않아요." : "k = 0 이면 y = 0 이라서 이런 곡선이 되지 않아요. k는 0이 아니어야 해요.", !!k);
      } else { var p = v[0], r = v[1];
        cv.innerHTML = hypSvg(2, p, r);
        out.innerHTML = msg("<b>y = " + fr(2, xm(p)) + (r ? " " + sg(r) : "") + "</b><br>빨간 점선이 점근선이에요: x = " + mi(p) + ", y = " + mi(r) + "<br>정의역은 x ≠ " + mi(p) + ", 치역은 y ≠ " + mi(r) + " 인 모든 실수", true); }
    });
  }
  function sqf0(el){
    slides(el, [["x", 0, 9, 1, 4]], function(v, cv, out){
      var a = v[0], s = Math.sqrt(a), g = grid(-2, 10, -1.5, 9.5, "무리함수와 이차함수의 그래프");
      cv.innerHTML = g.svg(g.fn(function(x){ return x; }, -2, 10, "#B9A679", 2, 1) + g.fn(function(x){ return x * x; }, 0, 3.2, C.BL, 3) + g.fn(Math.sqrt, 0, 10, C.OR, 4) + g.ln(a, 0, a, s, C.GR, 3) + g.ln(a, s, s, a, "#8A7A5C", 1.5, 1) + g.pt(s, a, C.BL) + g.pt(a, s, C.OR) + g.tx(8.6, 3.6, "y = √x", C.OR) + g.tx(3.1, 7.2, "y = x²", C.BL, "start"));
      out.innerHTML = msg("x = " + a + " 이면 y = " + (sq(a) === rt(a) && a ? rt(a) + " ≈ " + s.toFixed(2) : s) + "<br>파란 곡선 y = x" + SQ + " (x ≥ 0) 을 직선 y = x 로 접으면 주황 곡선이 돼요. <b>서로 역함수</b>예요.", true);
    });
  }
  function sqf(el){
    var n = 1, go;
    go = slides(el, [["p", -4, 4, 1, 2], ["q", -3, 3, 1, 1]], function(v, cv, out){
      var p = v[0], r = v[1], g = grid(-7, 8, -4.5, 7, "평행이동한 무리함수의 그래프"), f = function(x){ return Math.sqrt(Math.max(0, n * (x - p))) + r; };
      cv.innerHTML = g.svg((n > 0 ? g.fn(function(x){ return Math.sqrt(x); }, 0, 8, "#B9A679", 2, 1) + g.fn(f, p, 8, C.OR, 4) : g.fn(function(x){ return Math.sqrt(-x + 1e-9); }, -7, 0, "#B9A679", 2, 1) + g.fn(f, -7, p, C.OR, 4)) + g.pt(p, r, C.RD) + g.tx(p, r, "출발 " + P(p, r), C.RD, "middle", 0, 21));
      out.innerHTML = msg("<b>y = " + rt(n > 0 ? xm(p) : p ? "−(" + xm(p) + ")" : "−x") + (r ? " " + sg(r) : "") + "</b><br>정의역 {x | x " + (n > 0 ? "≥ " : "≤ ") + mi(p) + "}, 치역 {y | y ≥ " + mi(r) + "}", true);
    }, '<div class="hmfRow">' + chip("1", "오른쪽으로 √(x − p)", {on: true}) + chip("-1", "왼쪽으로 √(−(x − p))", {on: false}) + "</div>");
    on(el, function(k){ n = +k; el.querySelectorAll("[data-hmf]").forEach(function(b){ b.setAttribute("aria-pressed", b.getAttribute("data-hmf") === k); }); go(); });
  }

  var add = {dist: dist, inner: inner, gcen: gcen, ptsl: ptsl, perp: perp, foot: foot, circp: circp, cirl: cirl, tang: tang, mv: mv, refl: refl, subs: subs, venn: venn, cntv: cntv, pqv: pqv, amgm: amgm, fmap: fmap, comp: comp, invf: invf, hyp: hyp, sqf0: sqf0, sqf: sqf};
  Object.keys(add).forEach(function(k){ F[k] = add[k]; });
  var hk = {dist: function(){ return distSvg(4, 6); }, perp: function(){ return perpSvg(1, 2, true); }, circp: function(){ return circpSvg(50, true); }, mv: function(){ return mvSvg(1, 3, 2); }, venn: function(){ return vennSvg([0, 1, 0, 0], [[], [], [], []]); }, pqv: function(){ return pqvSvg([], "p"); }, fmap: function(){ return fmapSvg([[0], [1], [2]], null); }, hyp: function(){ return hypSvg(4, 0, 0, true); }};
  Object.keys(hk).forEach(function(k){ F.hook[k] = hk[k]; });
})();
