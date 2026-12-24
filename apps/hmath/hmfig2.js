/* 📐 고1 수학 미리 보기 · 만지는 그림 2 — hmfig.js 뒤에 읽혀 HMFIG 에 더합니다. 자료에서는 fig: ["이름"] 또는 fig: [["이름", 값]] 으로 부릅니다.
   다항식: idn 항등식 넣어 보기 · remf 나머지=f(a) · facp 인수 찾기 · syn 조립제법 · cdiff a³−b³ 자르기 · flow 한 단계씩 풀이
   방정식: ispin i 곱하기=돌리기 · para 포물선과 x축 · lineq 포물선과 직선 · rng 범위 있는 최대최소 · qineq 이차부등식 · numl 공통 범위 · absd 절댓값=거리
   경우의 수: pair 짝짓기 · dice 주사위 표 · divs 약수 표 · lineup 줄 세우기 · combo 뽑기   행렬: mxpos 성분 · mxmul 곱셈 한 칸씩
   HMFIG.hook.이름() 은 단원 첫 장의 그림(누르지 않는 그림). jidangmath가 Claude와 함께 제작 */
(function(){
  "use strict";
  var F = window.HMFIG, INK = "#2B2111", OR = "#E07000", GR = "#2E8B57", RD = "#C8452F", BL = "#2F6FB5", YE = "#FFDB7A";
  function on(el, fn){ el.onclick = function(e){ var b = e.target.closest("[data-hmf]"); if(b && el.contains(b)) fn(b.getAttribute("data-hmf"), b); }; }
  function msg(t, ok){ return '<p class="hmfMsg' + (ok ? " ok" : "") + '" aria-live="polite">' + t + "</p>"; }
  function again(){ return '<button class="hmfBtn" data-hmf="again">↺ 다시 해 보기</button>'; }
  function row(h){ return '<div class="hmfRow">' + h + "</div>"; }
  function chip(k, t, o){ o = o || {}; return '<button class="hmfChip" data-hmf="' + k + '"' + (o.on != null ? ' aria-pressed="' + !!o.on + '"' : "") + (o.off ? " disabled" : "") + (o.bg ? ' style="background:' + o.bg + '"' : "") + ">" + t + "</button>"; }
  function sup(n){ return "<sup>" + n + "</sup>"; }
  function mi(n){ return String(n).replace("-", "−"); }
  function sg(n){ return n < 0 ? "− " + -n : "+ " + n; }
  function par(n){ return n < 0 ? "(" + mi(n) + ")" : String(n); }
  /* 막대(슬라이더)는 다시 그리지 않아야 끊기지 않으므로 그림·글 칸을 따로 둡니다 */
  function slide(el, name, a, b, st, v, fn){
    el.innerHTML = '<div class="hmfCv"></div><label class="hmfSl">' + name + ' <input type="range" min="' + a + '" max="' + b + '" step="' + st + '" value="' + v + '" aria-label="' + name + ' 바꾸기"></label><div class="hmfOut"></div>';
    var cv = el.querySelector(".hmfCv"), out = el.querySelector(".hmfOut"), r = el.querySelector("input");
    r.oninput = function(){ fn(+r.value, cv, out); }; fn(v, cv, out);
  }
  /* 좌표평면 */
  function plane(x0, x1, y0, y1, label){
    var W = 320, H = 230, X = function(x){ return +((x - x0) / (x1 - x0) * W).toFixed(1); }, Y = function(y){ return +(H - (y - y0) / (y1 - y0) * H).toFixed(1); }, h = "", i;
    for(i = Math.ceil(x0); i <= x1; i++) h += '<line x1="' + X(i) + '" x2="' + X(i) + '" y1="' + (Y(0) - 3) + '" y2="' + (Y(0) + 3) + '" stroke="' + INK + '"/>' + (i > x0 && i < x1 && i ? '<text x="' + X(i) + '" y="' + (Y(0) + 16) + '" text-anchor="middle" font-size="11" fill="#7A6A4F">' + mi(i) + "</text>" : "");
    var base = '<line x1="0" x2="' + W + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="' + INK + '" stroke-width="1.3"/><line x1="' + X(0) + '" x2="' + X(0) + '" y1="0" y2="' + H + '" stroke="' + INK + '" stroke-width="1.3"/>' + h;
    return {X: X, Y: Y, W: W, H: H,
      curve: function(f, a, b, c, w, d){ var p = [], n = 80, k, x; for(k = 0; k <= n; k++){ x = a + (b - a) * k / n; p.push(X(x) + "," + Y(f(x))); } return '<polyline fill="none" stroke="' + c + '" stroke-width="' + (w || 3) + '"' + (d ? ' stroke-dasharray="4 5"' : "") + ' points="' + p.join(" ") + '"/>'; },
      dot: function(x, y, c, o){ return '<circle cx="' + X(x) + '" cy="' + Y(y) + '" r="5.5" fill="' + (o ? "#fff" : c) + '" stroke="' + c + '" stroke-width="2.5"/>'; },
      seg: function(a, b, c){ return '<line x1="' + X(a) + '" x2="' + X(b) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="' + c + '" stroke-width="7" stroke-linecap="butt" opacity=".75"/>'; },
      text: function(x, y, t, c, an){ return '<text x="' + X(x) + '" y="' + Y(y) + '" font-size="14" font-weight="800" stroke="#FFFBEB" stroke-width="4" paint-order="stroke" fill="' + (c || INK) + '" text-anchor="' + (an || "middle") + '">' + t + "</text>"; },
      svg: function(c){ return '<svg class="hmfPl" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + label + '">' + base + c + "</svg>"; }};
  }

  /* ── 다항식 ── */
  function idn(el){
    var seen = [], N = [-2, -1, 0, 1, 2, 3];
    function draw(){
      el.innerHTML = '<table class="hmfTb"><tr><th>x</th><th>2x + 1 = 5</th><th>2(x + 1) = 2x + 2</th></tr>' + (seen.length ? seen : [null]).map(function(x){ return x === null ? '<tr><td>?</td><td></td><td></td></tr>' : "<tr><td>" + mi(x) + "</td><td>" + mi(2 * x + 1) + (x === 2 ? " = 5 ⭕" : " ≠ 5 ✕") + "</td><td>" + mi(2 * (x + 1)) + " = " + mi(2 * x + 2) + " ⭕</td></tr>"; }).join("") + "</table>"
        + row(N.map(function(n){ return chip(n, mi(n), {off: seen.indexOf(n) >= 0}); }).join(""))
        + msg(seen.length < 4 ? "x에 넣을 수를 눌러 보세요. (4개 넘게 넣어 보기)" : "왼쪽은 <b>x = 2 에서만</b> 참 → 방정식, 오른쪽은 <b>무엇을 넣어도</b> 참 → 항등식", seen.length >= 4) + (seen.length ? again() : "");
    }
    on(el, function(a){ if(a === "again") seen = []; else seen.push(+a); draw(); }); draw();
  }
  function rf(x){ return x * x * x - 2 * x + 3; }
  function remfSvg(a){
    var p = plane(-3, 4, -4, 27, "y=f(x) 그래프에서 x=a 일 때의 높이가 나머지");
    return p.svg(p.curve(rf, -2.5, 3.1, OR) + '<line x1="' + p.X(a) + '" x2="' + p.X(a) + '" y1="' + p.Y(0) + '" y2="' + p.Y(rf(a)) + '" stroke="' + GR + '" stroke-width="4"/>' + p.dot(a, rf(a), GR) + p.text(a + (a > 2 ? -.3 : .3), rf(a) + 1.6, "f(" + mi(a) + ") = " + mi(rf(a)), GR, a > 2 ? "end" : "start"));
  }
  function remf(el){
    slide(el, "a", -2, 3, 1, 2, function(a, cv, out){
      var q = a * a - 2;
      cv.innerHTML = remfSvg(a);
      out.innerHTML = msg("f(x) = x" + sup(3) + " − 2x + 3 을 <b>x " + (a < 0 ? "+ " + -a : "− " + a) + "</b> 로 나누면<br>f(x) = (x " + (a < 0 ? "+ " + -a : "− " + a) + ")(x" + sup(2) + (a ? " " + (a < 0 ? "− " : "+ ") + (Math.abs(a) === 1 ? "" : Math.abs(a)) + "x" : "") + " " + sg(q) + ") + <b>" + mi(rf(a)) + "</b><br>나머지와 초록 막대의 높이 f(" + mi(a) + ") 이 늘 같아요.", true);
    });
  }
  function pol(c){ var n = c.length - 1, h = ""; c.forEach(function(k, i){ if(!k) return; var d = n - i, v = d ? "x" + (d > 1 ? sup(d) : "") : "", m = Math.abs(k), t = (m === 1 && d ? "" : m) + v; h += h ? (k < 0 ? " − " : " + ") + t : (k < 0 ? "−" : "") + t; }); return h || "0"; }
  function facp(el, o){
    var tried = {}, n = o.c.length - 1;
    function f(v){ return o.c.reduce(function(s, k){ return s * v + k; }, 0); }
    function draw(last){
      var hit = o.cand.filter(function(v){ return tried[v] && f(v) === 0; }), done = hit.length === n;
      el.innerHTML = '<div class="hmfBig">f(x) = ' + pol(o.c) + "</div>" + row(o.cand.map(function(v){ return chip(v, mi(v) + (tried[v] ? '<small>' + mi(f(v)) + "</small>" : ""), {off: false, bg: tried[v] ? (f(v) ? "#EFE9DC" : "#CFEBD6") : ""}); }).join(""))
        + msg(done ? "모두 찾았어요! <b>f(x) = " + hit.map(function(v){ return "(x " + (v < 0 ? "+ " + -v : "− " + v) + ")"; }).join("") + "</b>" : last == null ? "f(x) 를 0으로 만드는 수를 찾아 눌러 보세요. 모두 " + n + "개 있어요." : f(last) ? "f(" + mi(last) + ") = " + mi(f(last)) + " 이라서 나누어떨어지지 않아요." : "f(" + mi(last) + ") = 0! <b>x " + (last < 0 ? "+ " + -last : "− " + last) + "</b> 이 인수예요. (" + hit.length + " / " + n + ")", done || (last != null && !f(last))) + (done ? again() : "");
    }
    on(el, function(a){ if(a === "again"){ tried = {}; draw(); } else { tried[a] = 1; draw(+a); } }); draw();
  }
  function syn(el, o){
    o = o || {c: [2, -3, 1, 5], a: 2};
    var n = o.c.length, up = [null], dn = [o.c[0]], at = 0, i;
    for(i = 1; i < n; i++){ up[i] = dn[i - 1] * o.a; dn[i] = o.c[i] + up[i]; }
    var last = 2 * n - 1;   /* 1: 첫 수 내리기, 그 뒤 곱하기·더하기 번갈아 */
    function draw(){
      var m;
      if(at === 0) m = pol(o.c) + " 를 x − " + o.a + " 로 나눠요. 계수만 적고, 왼쪽에 " + o.a + " 를 써요.";
      else if(at === 1) m = "첫 계수 " + mi(o.c[0]) + " 는 그대로 내려요.";
      else if(at % 2 === 0) m = "곱하기: " + o.a + " × " + par(dn[at / 2 - 1]) + " = " + mi(up[at / 2]) + " 를 다음 칸에 써요.";
      else { i = (at - 1) / 2; m = "더하기: " + mi(o.c[i]) + " + " + par(up[i]) + " = " + mi(dn[i]); }
      if(at === last) m += "<br><b>몫 " + pol(dn.slice(0, n - 1)) + ", 나머지 " + mi(dn[n - 1]) + "</b>";
      function td(v, s, x){ return '<td class="' + (x || "") + (s === at && at ? " new" : "") + '">' + (s <= at && v != null ? mi(v) : "&nbsp;") + "</td>"; }
      el.innerHTML = '<table class="hmfSyn"><tr><th>' + o.a + "</th>" + o.c.map(function(v){ return td(v, 0); }).join("") + "</tr><tr><th></th>" + up.map(function(v, j){ return td(v, 2 * j); }).join("") + '</tr><tr class="ln"><th></th>' + dn.map(function(v, j){ return td(v, 2 * j + 1, j === n - 1 ? "rm" : ""); }).join("") + "</tr></table>" + msg(m, at === last)
        + row('<button class="hmfBtn" data-hmf="-1"' + (at ? "" : " disabled") + '>◀ 한 칸 전</button><button class="hmfBtn go" data-hmf="1"' + (at < last ? "" : " disabled") + ">다음 한 칸 ▶</button>");
    }
    on(el, function(a){ at = Math.max(0, Math.min(last, at + +a)); draw(); }); draw();
  }
  function flow(el, L){
    var at = 1;
    function draw(){
      el.innerHTML = '<ol class="hmfFlow">' + L.map(function(t, i){ return "<li" + (i < at ? (i === at - 1 && at > 1 ? ' class="new"' : "") : ' class="hid" aria-hidden="true"') + ">" + t + "</li>"; }).join("") + "</ol>"
        + row('<button class="hmfBtn" data-hmf="-1"' + (at > 1 ? "" : " disabled") + '>◀ 이전</button><button class="hmfBtn go" data-hmf="1"' + (at < L.length ? "" : " disabled") + ">다음 단계 ▶</button>");
    }
    on(el, function(a){ at = Math.max(1, Math.min(L.length, at + +a)); draw(); }); draw();
  }
  function cdiffSvg(g, small){
    var a = 110, b = 62, d = a - b, c = Math.cos(Math.PI / 6);
    function pt(x, y, z){ return (150 + (x - y) * c).toFixed(1) + "," + (150 + (x + y) * .5 - z).toFixed(1); }
    function box(o, C){ var x = o[0], y = o[2], z = o[4], X = o[1], Y = o[3], Z = o[5];
      return '<g stroke="' + INK + '" stroke-width="1.2" stroke-linejoin="round"><polygon fill="' + C[0] + '" points="' + [pt(x, y, Z), pt(X, y, Z), pt(X, Y, Z), pt(x, Y, Z)].join(" ") + '"/><polygon fill="' + C[1] + '" points="' + [pt(x, Y, z), pt(X, Y, z), pt(X, Y, Z), pt(x, Y, Z)].join(" ") + '"/><polygon fill="' + C[2] + '" points="' + [pt(X, y, z), pt(X, Y, z), pt(X, Y, Z), pt(X, y, Z)].join(" ") + '"/></g>'; }
    return '<svg viewBox="0 -35 300 350" role="img" aria-label="큰 정육면체에서 작은 정육면체를 떼어 낸 그림">'
      + box([0, a, 0, a, -g, d - g], ["#F39A3D", "#E07F1C", "#C96A0C"]) + box([-g, d - g, 0, a, d, a], ["#FFDB7A", "#F7C64B", "#E3AE2C"]) + box([d, a, -g, d - g, d, a], ["#A9DDB8", "#86CB9A", "#66B37D"])
      + (small ? "" : box([d, a, d, a, d, a], ["#F5AFA0", "#EB8E7B", "#D9725D"])) + "</svg>";
  }
  function cdiff(el){
    var off = false, g = 0;
    el.innerHTML = '<div class="hmfCube"></div><label class="hmfSl">붙이기 <input type="range" min="0" max="34" value="0" aria-label="조각 벌리기"> 벌리기</label><div class="hmfRow"></div><div class="hmfOut"></div>';
    function draw(){
      el.querySelector(".hmfCube").innerHTML = cdiffSvg(g, off);
      el.querySelector(".hmfRow").innerHTML = chip("s", off ? "b" + sup(3) + " 다시 붙이기" : "b" + sup(3) + " 떼어 내기", {bg: "#F5AFA0"});
      el.querySelector(".hmfOut").innerHTML = msg(!off ? "한 모서리가 a 인 정육면체예요. 분홍색 작은 정육면체(b" + sup(3) + ")를 떼어 내 보세요." : g < 15 ? "남은 부피는 a" + sup(3) + " − b" + sup(3) + ". 이제 막대를 밀어 벌려 보세요." : "세 판의 두께는 모두 a − b, 넓이는 a" + sup(2) + "(주황), ab(노랑), b" + sup(2) + "(초록)<br><b>a" + sup(3) + " − b" + sup(3) + " = (a − b)(a" + sup(2) + " + ab + b" + sup(2) + ")</b>", off && g >= 15);
    }
    el.querySelector("input").oninput = function(){ g = +this.value; draw(); };
    on(el, function(){ off = !off; draw(); }); draw();
  }

  /* ── 방정식과 부등식 ── */
  function ispinSvg(n){
    var P = [[1, 0, "1"], [0, 1, "i"], [-1, 0, "−1"], [0, -1, "−i"]], k = n % 4, R = 78, c = 130, h = "";
    h += '<line x1="12" x2="248" y1="130" y2="130" stroke="' + INK + '"/><line y1="12" y2="248" x1="130" x2="130" stroke="' + INK + '"/><circle cx="130" cy="130" r="' + R + '" fill="none" stroke="#D9C79E" stroke-width="2" stroke-dasharray="5 5"/>';
    if(n) h += '<path d="M ' + (c + R * P[(k + 3) % 4][0]) + " " + (c - R * P[(k + 3) % 4][1]) + " A " + R + " " + R + " 0 0 0 " + (c + R * P[k][0]) + " " + (c - R * P[k][1]) + '" fill="none" stroke="' + OR + '" stroke-width="6"/>';
    P.forEach(function(p, j){ var X = c + R * p[0], Y = c - R * p[1]; h += '<circle cx="' + X + '" cy="' + Y + '" r="' + (j === k ? 21 : 15) + '" fill="' + (j === k ? OR : "#fff") + '" stroke="' + INK + '" stroke-width="1.5"/><text x="' + X + '" y="' + (Y + 6) + '" text-anchor="middle" font-size="' + (j === k ? 19 : 15) + '" font-weight="800" fill="' + (j === k ? "#fff" : INK) + '">' + p[2] + "</text>"; });
    return '<svg class="hmfPl" style="max-width:250px" viewBox="0 0 260 260" role="img" aria-label="i를 곱할 때마다 90도 도는 그림">' + h + "</svg>";
  }
  function ispin(el){
    var n = 0, V = ["1", "i", "−1", "−i"];
    function draw(){
      el.innerHTML = ispinSvg(n) + row(chip("x", "× i") + (n ? again() : ""))
        + msg(n === 0 ? "지금은 1. i 를 곱해 보세요." : n === 2 ? "두 번 돌면 정반대인 −1. 그래서 <b>i" + sup(2) + " = −1</b> 이에요." : n < 4 ? "i" + sup(n) + " = " + V[n % 4] : "i" + sup(n) + " = " + V[n % 4] + " · 네 번마다 제자리! " + n + " = 4 × " + Math.floor(n / 4) + (n % 4 ? " + " + n % 4 : ""), n >= 2);
    }
    on(el, function(a){ n = a === "again" ? 0 : n + 1; draw(); }); draw();
  }
  function paraSvg(k){
    var p = plane(-2, 6, -5, 9, "이차함수의 그래프와 x축"), D = 4 - k, r = D >= 0 ? Math.sqrt(D) : 0;
    return p.svg(p.curve(function(x){ return x * x - 4 * x + k; }, -1.2, 5.2, OR) + (D > 0 ? p.dot(2 - r, 0, GR) + p.dot(2 + r, 0, GR) : D === 0 ? p.dot(2, 0, GR) : ""));
  }
  function para(el){
    slide(el, "k", 0, 7, 1, 3, function(k, cv, out){
      var D = 16 - 4 * k; cv.innerHTML = paraSvg(k);
      out.innerHTML = msg("y = x" + sup(2) + " − 4x" + (k ? " + " + k : "") + "<br>x" + sup(2) + " − 4x" + (k ? " + " + k : "") + " = 0 의 D = 16 − " + 4 * k + " = <b>" + mi(D) + "</b><br>" + (D > 0 ? "D > 0 → x축과 두 점에서 만나요. 실근 2개" : D === 0 ? "D = 0 → x축에 딱 닿아요(접한다). 중근 x = 2" : "D < 0 → x축과 만나지 않아요. 실근 없음(서로 다른 두 허근)").replace("<", "&lt;"), true);
    });
  }
  function lineq(el){
    slide(el, "k", -4, 2, .25, 1, function(k, cv, out){
      var p = plane(-3, 5, -5, 7, "포물선과 직선"), D = 9 + 4 * k, r = D >= 0 ? Math.sqrt(D) : 0;
      cv.innerHTML = p.svg(p.curve(function(x){ return x * x - 2 * x; }, -1.9, 3.9, OR) + p.curve(function(x){ return x + k; }, -3, 5, BL) + (D < 0 ? "" : [(3 - r) / 2].concat(D ? [(3 + r) / 2] : []).map(function(x){ return p.dot(x, x + k, GR); }).join("")));
      out.innerHTML = msg("y = x" + sup(2) + " − 2x 와 y = x " + sg(k) + "<br>두 식을 같다고 놓으면 x" + sup(2) + " − 3x " + sg(-k) + " = 0, D = <b>" + mi(D) + "</b><br>" + (D > 0 ? "D &gt; 0 → 두 점에서 만나요" : D === 0 ? "D = 0 → 한 점에서 만나요(접한다)" : "D &lt; 0 → 만나지 않아요"), true);
    });
  }
  function rng(el){
    slide(el, "범위 옮기기", -2, 4, 1, -1, function(a, cv, out){
      var b = a + 3, f = function(x){ return (x - 2) * (x - 2) + 1; }, p = plane(-3, 8, -5, 27, "범위가 정해진 이차함수"), inn = a <= 2 && 2 <= b, mn = inn ? 1 : Math.min(f(a), f(b)), mx = Math.max(f(a), f(b)), xm = f(a) >= f(b) ? a : b, xn = inn ? 2 : f(a) < f(b) ? a : b;
      cv.innerHTML = p.svg(p.seg(a, b, YE) + p.curve(f, -2.9, 6.9, "#D9C79E", 2, 1) + p.curve(f, a, b, OR, 4) + p.dot(xn, mn, BL) + p.dot(xm, mx, RD));
      out.innerHTML = msg("y = (x − 2)" + sup(2) + " + 1, 범위 " + mi(a) + " ≤ x ≤ " + mi(b) + "<br><b style=\"color:" + RD + '">최댓값 ' + mx + "</b> (x = " + mi(xm) + ") · <b style=\"color:" + BL + '">최솟값 ' + mn + "</b> (x = " + mi(xn) + ")<br>" + (inn ? "꼭짓점 x = 2 가 범위 안에 있어서 최솟값은 꼭짓점에서 나와요." : "꼭짓점 x = 2 가 범위 밖이라 최대·최소가 모두 양 끝에서 나와요."), true);
    });
  }
  function qiSvg(t, s){
    var c = [-3, 1, 3][t], f = function(x){ return x * x - 2 * x + c; }, p = plane(-3, 5, -5, 9, "이차부등식과 그래프"), up = s === ">" || s === "≥", eq = s === "≥" || s === "≤", h = "", G = up ? RD : BL;
    if(t === 0) h = up ? p.seg(-3, -1, G) + p.seg(3, 5, G) : p.seg(-1, 3, G);
    else if(up) h = p.seg(-3, 5, G);
    h += p.curve(f, -1.9, 3.9, OR);
    if(t === 0) h += p.dot(-1, 0, G, !eq) + p.dot(3, 0, G, !eq);
    if(t === 1 && (s === ">" || s === "≤")) h += p.dot(1, 0, G, s === ">");
    return p.svg(h);
  }
  function qineq(el){
    var t = 0, s = ">", E = ["x" + sup(2) + " − 2x − 3", "x" + sup(2) + " − 2x + 1", "x" + sup(2) + " − 2x + 3"], N = ["두 점에서 만남", "접함", "안 만남"];
    var A = [{">": "x &lt; −1 또는 x &gt; 3", "≥": "x ≤ −1 또는 x ≥ 3", "<": "−1 &lt; x &lt; 3", "≤": "−1 ≤ x ≤ 3"}, {">": "x ≠ 1 인 모든 실수", "≥": "모든 실수", "<": "해가 없음", "≤": "x = 1"}, {">": "모든 실수", "≥": "모든 실수", "<": "해가 없음", "≤": "해가 없음"}];
    function draw(){
      el.innerHTML = row(N.map(function(n, i){ return chip("t" + i, n, {on: i === t}); }).join("")) + '<div class="hmfCv">' + qiSvg(t, s) + "</div>" + row([">", "≥", "<", "≤"].map(function(v){ return chip("s" + v, (v === "<" ? "&lt;" : v === ">" ? "&gt;" : v) + " 0", {on: v === s}); }).join(""))
        + msg("<b>" + E[t] + " " + s.replace("<", "&lt;").replace(">", "&gt;") + " 0</b><br>포물선이 x축보다 " + (s === ">" || s === "≥" ? "<b>위</b>" : "<b>아래</b>") + "에 있는 x" + (s === "≥" || s === "≤" ? "(만나는 점 포함)" : "") + "를 찾아요.<br>해: <b>" + A[t][s] + "</b>", true);
    }
    on(el, function(a){ if(a.charAt(0) === "t") t = +a.charAt(1); else s = a.charAt(1); draw(); }); draw();
  }
  function line(x0, x1, L){   /* 수직선: L = [{a,b,c 색,y 높이,ao,bo 빈 점}] */
    var W = 320, X = function(x){ return +((x - x0) / (x1 - x0) * W).toFixed(1); }, h = '<line x1="0" x2="320" y1="78" y2="78" stroke="' + INK + '" stroke-width="1.5"/>', i;
    for(i = Math.ceil(x0); i <= x1; i++) h += '<line x1="' + X(i) + '" x2="' + X(i) + '" y1="74" y2="82" stroke="' + INK + '"/>' + (i > x0 && i < x1 ? '<text x="' + X(i) + '" y="98" text-anchor="middle" font-size="12" fill="' + INK + '">' + mi(i) + "</text>" : "");
    L.forEach(function(s){
      var l = s.a == null ? 0 : X(s.a), r = s.b == null ? W : X(s.b); if(l > r) return;
      h += '<rect x="' + l + '" y="' + s.y + '" width="' + (r - l) + '" height="' + (78 - s.y) + '" fill="' + s.c + '" opacity="' + (s.o || .22) + '"/><path d="M' + (s.a == null ? "" : l + " 78 L") + l + " " + s.y + " L" + r + " " + s.y + (s.b == null ? "" : " L" + r + " 78") + '" fill="none" stroke="' + s.c + '" stroke-width="2.5"/>';
      [[s.a, s.ao], [s.b, s.bo]].forEach(function(q){ if(q[0] != null) h += '<circle cx="' + X(q[0]) + '" cy="78" r="5.5" stroke="' + s.c + '" stroke-width="2.5" fill="' + (q[1] ? "#fff" : s.c) + '"/>'; });
    });
    return '<svg class="hmfPl" viewBox="0 0 320 106" role="img" aria-label="수직선 그림">' + h + "</svg>";
  }
  function numl(el){
    el.innerHTML = '<div class="hmfCv"></div><label class="hmfSl">x &gt; p <input type="range" min="-3" max="5" value="-1" aria-label="p 바꾸기"></label><label class="hmfSl">x ≤ q <input type="range" min="-3" max="5" value="3" aria-label="q 바꾸기"></label><div class="hmfOut"></div>';
    var I = el.querySelectorAll("input");
    function draw(){
      var p = +I[0].value, q = +I[1].value;
      el.querySelector(".hmfCv").innerHTML = line(-4, 6, [{a: p, c: OR, y: 22, ao: 1}, {b: q, c: BL, y: 44}]);
      el.querySelector(".hmfOut").innerHTML = msg("주황 x &gt; " + mi(p) + " 와 파랑 x ≤ " + mi(q) + " 가 <b>겹치는 곳</b>이 해예요.<br>" + (p < q ? "해: <b>" + mi(p) + " &lt; x ≤ " + mi(q) + "</b>" : p === q ? "x = " + mi(p) + " 에서 한쪽이 빈 점(○)이라 겹치지 않아요. <b>해가 없음</b>" : "겹치는 곳이 없어요. <b>해가 없음</b>"), p < q);
    }
    I[0].oninput = I[1].oninput = draw; draw();
  }
  function absd(el){
    var s = "<";
    function draw(){
      el.innerHTML = line(-4, 8, s === "<" ? [{a: -1, b: 5, c: BL, y: 34, ao: 1, bo: 1}] : [{b: -1, c: RD, y: 34, bo: 1}, {a: 5, c: RD, y: 34, ao: 1}]).replace("</svg>", '<circle cx="160" cy="78" r="6" fill="' + OR + '"/><text x="160" y="66" text-anchor="middle" font-size="12" font-weight="800" fill="' + OR + '">기준 2</text><text x="160" y="18" text-anchor="middle" font-size="13" font-weight="800">← 거리 3 · 거리 3 →</text></svg>')
        + row(chip("<", "|x − 2| &lt; 3", {on: s === "<"}) + chip(">", "|x − 2| &gt; 3", {on: s === ">"}))
        + msg(s === "<" ? "2에서 떨어진 거리가 3보다 <b>가까운</b> 곳: <b>−1 &lt; x &lt; 5</b>" : "2에서 떨어진 거리가 3보다 <b>먼</b> 곳: <b>x &lt; −1 또는 x &gt; 5</b>", true);
    }
    on(el, function(a){ s = a; draw(); }); draw();
  }

  /* ── 경우의 수 ── */
  function pairSvg(got){
    var A = ["김밥", "라면", "우동"], B = ["물", "주스"], h = "";
    A.forEach(function(t, i){ var y = 45 + i * 80; B.forEach(function(u, j){ var y2 = y - 20 + j * 40, k = i + "" + j, o = !got || got[k];
      h += '<g data-hmf="' + k + '" style="cursor:pointer"' + (got ? ' tabindex="0" role="button" aria-label="' + t + "와 " + u + '"' : "") + '><rect x="110" y="' + (y2 - 19) + '" width="180" height="38" fill="transparent"/><line x1="82" y1="' + y + '" x2="200" y2="' + y2 + '" stroke="' + (o ? OR : "#D9C79E") + '" stroke-width="' + (o ? 4 : 2) + '"/><rect x="200" y="' + (y2 - 15) + '" width="70" height="30" rx="9" fill="' + (o ? "#A9DDB8" : "#fff") + '" stroke="' + INK + '"/><text x="235" y="' + (y2 + 5) + '" text-anchor="middle" font-size="15" font-weight="700">' + u + "</text></g>"; });
      h += '<rect x="14" y="' + (y - 18) + '" width="70" height="36" rx="10" fill="' + YE + '" stroke="' + INK + '"/><text x="49" y="' + (y + 6) + '" text-anchor="middle" font-size="16" font-weight="800">' + t + "</text>"; });
    return '<svg class="hmfPl" style="max-width:290px" viewBox="0 0 300 250" role="group" aria-label="수형도">' + h + "</svg>";
  }
  function pair(el){
    var got = {};
    function draw(){ var n = Object.keys(got).length;
      el.innerHTML = pairSvg(got) + msg(n < 6 ? "음식 하나와 음료 하나를 골라요. 오른쪽 음료를 눌러 가지를 이어 보세요. <b>" + n + "가지</b>" : "음식 3가지마다 음료 2가지씩 이어져서 <b>3 × 2 = 6(가지)</b>. 이것이 곱의 법칙이에요.", n === 6) + (n === 6 ? again() : ""); }
    on(el, function(a){ if(a === "again") got = {}; else got[a] = 1; draw(); });
    el.onkeydown = function(e){ var g = e.target.closest("g[data-hmf]"); if(g && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); g.dispatchEvent(new MouseEvent("click", {bubbles: true})); } };
    draw();
  }
  function dice(el){
    var S = {}, R = {a: ["합이 5", "#FFDB7A", function(i, j){ return i + j === 5; }], b: ["합이 8", "#A9DDB8", function(i, j){ return i + j === 8; }], c: ["두 눈이 같다", "#F5AFA0", function(i, j){ return i === j; }]};
    function draw(){
      var on_ = Object.keys(S).filter(function(k){ return S[k]; }), n = 0, two = 0, h = "", i, j;
      h = "<tr><th></th>" + [1, 2, 3, 4, 5, 6].map(function(v){ return "<th>" + v + "</th>"; }).join("") + "</tr>";
      for(i = 1; i < 7; i++){ h += "<tr><th>" + i + "</th>"; for(j = 1; j < 7; j++){ var m = on_.filter(function(k){ return R[k][2](i, j); }); if(m.length) n++; if(m.length > 1) two++; h += '<td style="background:' + (m.length > 1 ? "linear-gradient(135deg," + R[m[0]][1] + " 50%," + R[m[1]][1] + " 50%)" : m.length ? R[m[0]][1] : "#fff") + '">' + (i + j) + "</td>"; } h += "</tr>"; }
      var c = on_.map(function(k){ return {a: 4, b: 5, c: 6}[k]; });
      el.innerHTML = '<table class="hmfDice">' + h + "</table>" + row(["a", "b", "c"].map(function(k){ return chip(k, R[k][0], {on: S[k], bg: R[k][1]}); }).join(""))
        + msg(!on_.length ? "주사위 두 개의 눈의 합을 적은 표예요. 아래 조건을 눌러 칠해 보세요. 두 개를 함께 눌러도 돼요." : on_.length === 1 ? R[on_[0]][0] + ": " + n + "가지" : c.join(" + ") + (two ? " − " + two + " (두 번 센 칸)" : "") + " = <b>" + n + "가지</b><br>" + (two ? "겹치는 칸 (4, 4) 를 두 번 셌으니 한 번 빼야 해요." : "겹치는 칸이 없으니 그대로 더해요."), on_.length > 1);
    }
    on(el, function(a){ S[a] = !S[a]; draw(); }); draw();
  }
  function divs(el){
    var P = [1, 2, 4, 8], Q = [1, 3, 9], seen = {};
    function draw(){ var n = Object.keys(seen).length;
      el.innerHTML = '<table class="hmfGrid"><tr><th>×</th>' + P.map(function(p, i){ return "<th>2" + sup(i) + "</th>"; }).join("") + "</tr>" + Q.map(function(q, i){ return "<tr><th>3" + sup(i) + "</th>" + P.map(function(p, j){ var k = i + "" + j; return '<td><button data-hmf="' + k + '" class="' + (seen[k] ? "on t" : "") + '" aria-label="' + (seen[k] ? "" : "눌러서 곱하기") + '">' + (seen[k] ? p * q : "?") + "</button></td>"; }).join("") + "</tr>"; }).join("") + "</table>"
        + msg(n < 12 ? "72 = 2" + sup(3) + " × 3" + sup(2) + " 이에요. 2를 몇 개, 3을 몇 개 쓸지 정하면 약수가 하나 나와요. 칸을 눌러 보세요. " + n + " / 12" : "2를 고르는 방법 4가지(0~3개) × 3을 고르는 방법 3가지(0~2개) = <b>약수 12개</b>", n === 12) + row((n && n < 12 ? '<button class="hmfBtn" data-hmf="all">모두 열기</button>' : "") + (n ? again() : "")); }
    on(el, function(a){ if(a === "again") seen = {}; else if(a === "all") Q.forEach(function(q, i){ P.forEach(function(p, j){ seen[i + "" + j] = 1; }); }); else seen[a] = 1; draw(); }); draw();
  }
  var PC = {"가": "#F39A3D", "나": "#FFDB7A", "다": "#A9DDB8", "라": "#F5AFA0", "마": "#A8CBEF"}, PN = ["가", "나", "다", "라", "마"];
  function lineup(el){
    var got = [];
    function draw(){ var n = got.length;
      el.innerHTML = '<div class="hmfSlots">' + ["회장", "부회장", "총무"].map(function(t, i){ return "<div><small>" + t + '</small><span style="' + (got[i] ? "background:" + PC[got[i]] : "") + '">' + (got[i] || "?") + "</span><b>" + (i <= n ? 5 - i + "명 중" : "&nbsp;") + "</b></div>"; }).join("<i>×</i>") + "</div>"
        + row(PN.map(function(p){ return chip(p, p, {off: got.indexOf(p) >= 0 || n === 3, bg: PC[p]}); }).join(""))
        + msg(n === 0 ? "다섯 명 중 회장이 될 사람을 눌러 보세요. 고를 수 있는 사람은 5명." : n < 3 ? "이미 뽑힌 사람은 다시 못 뽑아요. 이제 " + (5 - n) + "명 중에서 골라요." : "<b>5 × 4 × 3 = 60(가지)</b> · 자리가 다르니 순서가 바뀌면 다른 경우예요.", n === 3) + (n ? again() : ""); }
    on(el, function(a){ if(a === "again") got = []; else got.push(a); draw(); }); draw();
  }
  function perm3(a){ return [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(function(p){ return p.map(function(i){ return a[i]; }); }); }
  function tok(p){ return '<span class="hmfTok" style="background:' + PC[p] + '">' + p + "</span>"; }
  function combo(el){
    var got = [], teams = {};
    function draw(){ var n = Object.keys(teams).length, full = got.length === 3;
      el.innerHTML = row(PN.map(function(p){ return chip(p, p, {on: got.indexOf(p) >= 0, off: full && got.indexOf(p) < 0, bg: PC[p]}); }).join(""))
        + (full ? '<div class="hmfOrd">' + perm3(got.slice().sort()).map(function(o){ return "<div>" + o.map(tok).join("") + "</div>"; }).join("") + "</div>" : "")
        + msg(!full ? "청소 당번 3명을 골라 보세요. 이번에는 자리가 없고 누가 뽑히는지만 중요해요. 찾은 팀 " + n + " / 10" : "줄 세우면 3! = 6가지로 보이지만 <b>모두 같은 팀 1개</b>예요. 그래서 60 ÷ 6 = <b>10가지</b><br>찾은 팀 " + n + " / 10", full) + (full ? '<button class="hmfBtn" data-hmf="next">다른 팀 고르기</button>' : ""); }
    on(el, function(a){ if(a === "next") got = []; else { var i = got.indexOf(a); if(i >= 0) got.splice(i, 1); else if(got.length < 3) got.push(a); if(got.length === 3) teams[got.slice().sort().join("")] = 1; } draw(); }); draw();
  }

  /* ── 행렬 ── */
  function mt(M, cls){ return '<div class="hmfMx">' + M.map(function(r, i){ return "<div>" + r.map(function(v, j){ return '<span class="' + (cls ? cls(i, j) : "") + '">' + (v === null ? "?" : mi(v)) + "</span>"; }).join("") + "</div>"; }).join("") + "</div>"; }
  function mxpos(el){
    var M = [[12, 7, 9], [8, 15, 4]], R = ["1반", "2반"], C = ["빵", "우유", "과자"], s = null;
    function draw(){
      el.innerHTML = '<table class="hmfDice hmfPos"><tr><th></th>' + C.map(function(c, j){ return "<th" + (s && s[1] === j ? ' class="cc"' : "") + ">" + c + "</th>"; }).join("") + "</tr>" + M.map(function(r, i){ return "<tr><th" + (s && s[0] === i ? ' class="rr"' : "") + ">" + R[i] + "</th>" + r.map(function(v, j){ return '<td><button data-hmf="' + i + j + '" class="' + (s ? (s[0] === i && s[1] === j ? "me" : s[0] === i ? "rr" : s[1] === j ? "cc" : "") : "") + '">' + v + "</button></td>"; }).join("") + "</tr>"; }).join("") + "</table>"
        + msg(s ? "<b>" + (s[0] + 1) + "번째 가로줄(행), " + (s[1] + 1) + "번째 세로줄(열)</b> → a<sub>" + (s[0] + 1) + (s[1] + 1) + "</sub> = " + M[s[0]][s[1]] + "<br>" + R[s[0]] + "이 산 " + C[s[1]] + "의 개수예요." : "두 반이 매점에서 산 물건의 개수예요. 수를 눌러 자리 이름을 알아보세요.", !!s);
    }
    on(el, function(a){ s = [+a.charAt(0), +a.charAt(1)]; draw(); }); draw();
  }
  function mxmul(el){
    var A = [[1, 2], [3, 4]], B = [[5, 6], [7, 8]], at = 0;
    function draw(){
      var i = at ? (at - 1) >> 1 : -1, j = at ? (at - 1) % 2 : -1, P = [0, 1].map(function(p){ return [0, 1].map(function(q){ return p * 2 + q < at ? A[p][0] * B[0][q] + A[p][1] * B[1][q] : null; }); });
      el.innerHTML = '<div class="hmfEq">' + mt(A, function(p){ return p === i ? "rr" : ""; }) + mt(B, function(p, q){ return q === j ? "cc" : ""; }) + "<b>=</b>" + mt(P, function(p, q){ return p === i && q === j ? "me" : ""; }) + "</div>"
        + msg(at ? (i + 1) + "행 × " + (j + 1) + "열: " + A[i][0] + " × " + B[0][j] + " + " + A[i][1] + " × " + B[1][j] + " = <b>" + P[i][j] + "</b>" + (at === 4 ? "<br>완성! 앞 행렬은 가로로, 뒤 행렬은 세로로 읽어요." : "") : "앞 행렬은 <b>가로줄(행)</b>, 뒤 행렬은 <b>세로줄(열)</b>을 골라 차례로 곱해서 더해요.", at === 4)
        + row('<button class="hmfBtn" data-hmf="-1"' + (at ? "" : " disabled") + '>◀ 한 칸 전</button><button class="hmfBtn go" data-hmf="1"' + (at < 4 ? "" : " disabled") + ">다음 한 칸 ▶</button>");
    }
    on(el, function(a){ at = Math.max(0, Math.min(4, at + +a)); draw(); }); draw();
  }

  function peopleSvg(){ return '<svg class="hmfPl" viewBox="0 0 300 190" role="img" aria-label="다섯 명이 줄을 선 그림">' + PN.map(function(p, i){ var x = 34 + i * 58, y = 62 + (i % 2) * 8; return '<g stroke="' + INK + '" stroke-width="1.5"><path d="M' + (x - 24) + " " + (y + 88) + " v-30 q0 -26 24 -26 q24 0 24 26 v30 z" + '" fill="' + PC[p] + '"/><circle cx="' + x + '" cy="' + y + '" r="21" fill="#FFF3DC"/></g><text x="' + x + '" y="' + (y + 74) + '" text-anchor="middle" font-size="19" font-weight="800">' + p + "</text><circle cx=\"" + (x - 7) + '" cy="' + y + '" r="2.4"/><circle cx="' + (x + 7) + '" cy="' + y + '" r="2.4"/><path d="M' + (x - 6) + " " + (y + 8) + ' q6 6 12 0" fill="none" stroke="' + INK + '" stroke-width="1.8"/>'; }).join("") + "</svg>"; }
  function mxHook(){ var M = [[12, 7, 9], [8, 15, 4]], C = [YE, "#A9DDB8", "#F5AFA0"]; return '<svg class="hmfPl" viewBox="0 0 280 170" role="img" aria-label="수를 가로세로로 늘어놓은 행렬">' + M.map(function(r, i){ return r.map(function(v, j){ return '<rect x="' + (32 + j * 74) + '" y="' + (18 + i * 70) + '" width="66" height="62" rx="12" fill="' + C[j] + '" stroke="' + INK + '" stroke-width="1.5"/><text x="' + (65 + j * 74) + '" y="' + (57 + i * 70) + '" text-anchor="middle" font-size="25" font-weight="800">' + v + "</text>"; }).join(""); }).join("") + '<path d="M22 8 q-18 77 0 154 M258 8 q18 77 0 154" fill="none" stroke="' + INK + '" stroke-width="3.5" stroke-linecap="round"/></svg>'; }

  var add = {idn: idn, remf: remf, facp: facp, syn: syn, flow: flow, cdiff: cdiff, ispin: ispin, para: para, lineq: lineq, rng: rng, qineq: qineq, numl: numl, absd: absd, pair: pair, dice: dice, divs: divs, lineup: lineup, combo: combo, mxpos: mxpos, mxmul: mxmul};
  Object.keys(add).forEach(function(k){ F[k] = add[k]; });
  F.kit = {on: on, msg: msg, again: again, row: row, chip: chip, sup: sup, mi: mi, sg: sg, par: par, C: {INK: INK, OR: OR, GR: GR, RD: RD, BL: BL, YE: YE}};   /* hmfig3.js 에서 함께 씀 */
  F.hook = {cube: function(){ return F.cubeSvg(26, ""); }, remf: function(){ return remfSvg(2); }, cdiff: function(){ return cdiffSvg(16, true); }, ispin: function(){ return ispinSvg(1); }, para: function(){ return paraSvg(0); }, qineq: function(){ return qiSvg(0, "<"); }, pair: function(){ return pairSvg(); }, lineup: peopleSvg, mx: mxHook};
})();
