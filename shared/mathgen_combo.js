/* 종합형 문항 틀 (MC) — 중학교 개념 여러 개를 엮은 '기초 + 심화' 문제를 숫자만 바꿔 만들고 정답·풀이를 함께 냅니다.
   · 같은 씨앗(seed)이면 언제 만들어도 같은 문제 → 학습지를 다시 인쇄해도 정답지가 맞음
   · 답을 먼저 정하고 거꾸로 숫자를 만든 뒤, 정수·간단한 값이 나오게 합니다(안 맞으면 숫자를 다시 뽑음)
   · 기초(b): 개념 2개를 엮은 한 문제 / 기본(d): 개념 3개 이상, (1)(2)(3)(4) 소문항이 길을 안내 / 심화(x): 안내 없이 한 질문, 힌트 2개와 '한 걸음 더'
   · 문항: {q, a, s, c(엮은 개념), parts:[{q, a, s}](기본만), h·w·wa(심화만: 힌트 2개·한 걸음 더·예시 답), nt(교사 안내), t(정답 글자)}   ※ 정답 검사: tools/verify/{dump,check}_combo.* */
var MC = (function(){
  "use strict";
  var rng = MG.rng;
  function ri(R, a, b){ return a + Math.floor(R() * (b - a + 1)); }
  function nz(R, a, b){ var x = 0, g = 0; while(x === 0 && g++ < 50) x = ri(R, a, b); return x || 1; }
  function pick(R, arr){ return arr[Math.floor(R() * arr.length)]; }
  function gcd(a, b){ a = Math.abs(a); b = Math.abs(b); while(b){ var t = a % b; a = b; b = t; } return a; }
  function sg(n){ return String(n).replace("-", "−"); }
  function sup(x, n){ return n === 1 ? x : x + "<sup>" + n + "</sup>"; }
  function rt(n){ return '√<span style="text-decoration:overline">' + n + "</span>"; }
  function frac(n, d){ if(d < 0){ n = -n; d = -d; } var g = gcd(n, d) || 1; n /= g; d /= g; return d === 1 ? sg(n) : (n < 0 ? "−" : "") + Math.abs(n) + "/" + d; }
  function simp(n){ var k = 1, m = n; for(var f = 2; f * f <= m; f++) while(m % (f * f) === 0){ m /= f * f; k *= f; } return [k, m]; }
  function rtk(k, m){ var s = simp(m); k *= s[0]; m = s[1]; return m === 1 ? sg(k) : (k === 1 ? "" : sg(k)) + rt(m); }
  function poly(cs, v){
    var deg = cs.length - 1, out = "";
    cs.forEach(function(c, i){ var p = deg - i; if(!c) return; var abs = Math.abs(c), term = p === 0 ? String(abs) : (abs === 1 ? "" : abs) + (p === 1 ? v : sup(v, p));
      out += (out ? (c < 0 ? " − " : " + ") : (c < 0 ? "−" : "")) + term; });
    return out || "0";
  }
  function pt(x, y){ return "(" + sg(x) + ", " + sg(y) + ")"; }
  function tx(h){ return String(h).replace(/<span[^>]*>(.*?)<\/span>/g, "$1").replace(/<sup>(.*?)<\/sup>/g, "^$1").replace(/<[^>]+>/g, ""); }
  function tr(fn){ for(var i = 0; i < 600; i++){ var o = fn(); if(o) return o; } throw new Error("틀 만들기 실패"); }
  function xm(k){ return k >= 0 ? "(x − " + k + ")" : "(x + " + (-k) + ")"; }
  function lin2(a, b, c){ return (a === 1 ? "" : a) + "x + " + (b === 1 ? "" : b) + "y = " + c; }
  function fact(n){ var o = [], p = 2; while(n > 1){ var e = 0; while(n % p === 0){ n /= p; e++; } if(e) o.push(sup(p, e)); p++; } return o.join(" × "); }
  var TRI = [[3, 4, 5], [5, 12, 13], [8, 15, 17]];

  var T = [];
  /* add(id, 학년, 'b' 기초|'d' 기본|'x' 심화, 단원(MG.U 이름), 엮은 개념 글자, 만드는 함수) */
  function add(id, g, lv, un, c, f){ T.push({id: id, g: g, lv: lv, un: un, c: c, f: f}); }

  /* ───────── 중3 기초 ───────── */
  add("b3a", 3, "b", ["제곱근", "인수분해"], ["제곱근", "곱셈공식·인수분해"], function(R){
    var p = ri(R, 1, 4), m = pick(R, [2, 3, 5, 6, 7]), c = nz(R, -6, 6), v = m - p * p + c;
    return {q: "x = " + p + " + " + rt(m) + " 일 때, " + poly([1, -2 * p, c], "x") + " 의 값을 구하시오.", a: sg(v),
      s: "x − " + p + " = " + rt(m) + " 의 양변을 제곱하면 " + sup("(x − " + p + ")", 2) + " = " + m + ", " + sup("x", 2) + " − " + 2 * p + "x = " + sg(m - p * p) + " 이므로 " + sg(m - p * p) + " + " + (c < 0 ? "(" + sg(c) + ")" : c) + " = " + sg(v)};
  });
  add("b3b", 3, "b", ["이차방정식", "인수분해"], ["이차방정식", "인수분해"], function(R){
    return tr(function(){ var r = nz(R, -6, 6), s = nz(R, -6, 6); if(r === s) return null; var c = r * s, k = -(r + s);
      return {q: "이차방정식 " + sup("x", 2) + " + kx " + (c < 0 ? "− " : "+ ") + Math.abs(c) + " = 0 의 한 근이 " + sg(r) + " 일 때, 상수 k 의 값과 다른 한 근을 구하시오.",
        a: "k = " + sg(k) + ", 다른 한 근 " + sg(s), s: "x = " + sg(r) + " 을 대입하면 k = " + sg(k) + ". " + sup("x", 2) + " " + (k < 0 ? "− " : "+ ") + (Math.abs(k) === 1 ? "" : Math.abs(k)) + "x " + (c < 0 ? "− " : "+ ") + Math.abs(c) + " = (x " + (r > 0 ? "− " : "+ ") + Math.abs(r) + ")(x " + (s > 0 ? "− " : "+ ") + Math.abs(s) + ") = 0"}; });
  });
  add("b3c", 3, "b", ["삼각비", "인수분해"], ["삼각비", "피타고라스 정리", "삼각형의 넓이"], function(R){
    var t = pick(R, TRI), k = ri(R, 1, 3), sw = R() < .5, a = sw ? t[1] : t[0], b = sw ? t[0] : t[1], c = t[2];
    return {q: "∠C = 90°인 직각삼각형 ABC에서 AB = " + c * k + " cm, sin A = " + a + "/" + c + " 일 때, △ABC의 넓이를 구하시오.", a: a * b * k * k / 2 + " cm²",
      s: "BC = " + a * k + " cm, 피타고라스 정리로 AC = " + b * k + " cm, 넓이 = ½ × " + a * k + " × " + b * k + " = " + a * b * k * k / 2};
  });
  add("b3d", 3, "b", ["이차함수"], ["이차함수 꼭짓점꼴", "일차방정식"], function(R){
    return tr(function(){ var a = nz(R, -3, 3), p = nz(R, -3, 3), q = nz(R, -5, 5), m = ri(R, -4, 4); if(m === p) return null; var n = a * (m - p) * (m - p) + q, yi = a * p * p + q;
      return {q: "이차함수 y = a" + sup(xm(p), 2) + " " + (q < 0 ? "− " : "+ ") + Math.abs(q) + " 의 그래프가 점 " + pt(m, n) + " 을 지날 때, 상수 a 의 값과 y절편을 구하시오.",
        a: "a = " + sg(a) + ", y절편 " + sg(yi), s: "x = " + sg(m) + ", y = " + sg(n) + " 을 대입: " + sg(n) + " = a × " + (m - p) * (m - p) + " " + (q < 0 ? "− " : "+ ") + Math.abs(q) + " → a = " + sg(a) + ". x = 0 이면 y = " + sg(a) + " × " + p * p + " " + (q < 0 ? "− " : "+ ") + Math.abs(q) + " = " + sg(yi)}; });
  });
  add("b3e", 3, "b", ["이차방정식", "다항식의 곱셈"], ["이차방정식 활용", "곱셈공식"], function(R){
    var n = ri(R, 2, 25), N = n * n + (n + 1) * (n + 1), K = n * (n + 1);
    return {q: "연속하는 두 자연수의 제곱의 합이 " + N + " 일 때, 두 자연수를 구하시오.", a: n + ", " + (n + 1),
      s: "작은 수를 n 이라 하면 " + sup("n", 2) + " + " + sup("(n + 1)", 2) + " = " + N + " → " + sup("n", 2) + " + n − " + K + " = 0 → (n − " + n + ")(n + " + (n + 1) + ") = 0, n 은 자연수이므로 n = " + n};
  });
  add("b3f", 3, "b", ["제곱근", "다항식의 곱셈"], ["제곱근 계산", "곱셈공식 변형"], function(R){
    return tr(function(){ var a = pick(R, [2, 3, 5, 6, 7, 10, 11]), b = pick(R, [2, 3, 5, 6, 7, 10, 11]); if(a <= b) return null; var v = a + 3 * b;
      return {q: "x = " + rt(a) + " + " + rt(b) + ", y = " + rt(a) + " − " + rt(b) + " 일 때, " + sup("x", 2) + " + " + sup("y", 2) + " − xy 의 값을 구하시오.", a: String(v),
        s: sup("x", 2) + " + " + sup("y", 2) + " = 2(" + a + " + " + b + ") = " + 2 * (a + b) + ", xy = " + a + " − " + b + " = " + (a - b) + " 이므로 " + 2 * (a + b) + " − " + (a - b) + " = " + v}; });
  });
  var TV = [["sin 30°", 1, 2], ["cos 60°", 1, 2], ["tan 45°", 1, 1], ["sin 90°", 1, 1], ["cos 0°", 1, 1], ["cos 90°", 0, 1], ["sin 45° × cos 45°", 1, 2], ["sin 60° × cos 30°", 3, 4], ["tan 30° × tan 60°", 1, 1]];
  add("b3g", 3, "b", ["삼각비"], ["특수각의 삼각비", "분수의 계산"], function(R){
    return tr(function(){ var x = pick(R, TV), y = pick(R, TV); if(x === y) return null; var plus = R() < .5, n = x[1] * y[2] + (plus ? 1 : -1) * y[1] * x[2], d = x[2] * y[2];
      return {q: x[0] + (plus ? " + " : " − ") + y[0] + " 의 값을 구하시오.", a: frac(n, d), s: x[0] + " = " + frac(x[1], x[2]) + ", " + y[0] + " = " + frac(y[1], y[2]) + " 이므로 " + frac(x[1], x[2]) + (plus ? " + " : " − ") + frac(y[1], y[2]) + " = " + frac(n, d)}; });
  });
  add("b3h", 3, "b", ["이차함수", "이차방정식"], ["이차함수", "이차방정식의 중근"], function(R){
    var p = pick(R, [-7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7]);
    return {q: "이차함수 y = " + sup("x", 2) + " " + (p > 0 ? "− " : "+ ") + (Math.abs(2 * p)) + "x + k 의 그래프가 x축과 한 점에서 만날 때, 상수 k 의 값과 꼭짓점의 좌표를 구하시오.",
      a: "k = " + p * p + ", 꼭짓점 " + pt(p, 0), s: "x축과 한 점에서 만나면 " + sup("x", 2) + " " + (p > 0 ? "− " : "+ ") + Math.abs(2 * p) + "x + k = 0 이 중근을 가지므로 완전제곱식 " + sup(xm(p), 2) + ", k = " + p * p + ", 꼭짓점 " + pt(p, 0)};
  });
  add("b3i", 3, "b", ["통계"], ["평균", "일차방정식", "분산"], function(R){
    return tr(function(){ var v = [ri(R, 1, 12), ri(R, 1, 12), ri(R, 1, 12), ri(R, 1, 12)], x = ri(R, 1, 12), all = v.concat([x]), S = all.reduce(function(a, b){ return a + b; }, 0); if(S % 5) return null;
      var m = S / 5, ss = all.reduce(function(a, b){ return a + (b - m) * (b - m); }, 0); if(ss % 5) return null;
      return {q: "다섯 개의 변량 " + v.join(", ") + ", x 의 평균이 " + m + " 일 때, x 의 값과 분산을 구하시오.", a: "x = " + x + ", 분산 " + ss / 5,
        s: "(" + v.join(" + ") + " + x) ÷ 5 = " + m + " → x = " + x + ". 편차의 제곱의 합 = " + ss + ", 분산 = " + ss + " ÷ 5 = " + ss / 5}; });
  });
  add("b3j", 3, "b", ["이차함수", "이차방정식"], ["이차함수", "일차함수", "이차방정식"], function(R){
    return tr(function(){ var b = ri(R, -4, 4), c = ri(R, -5, 5), r = ri(R, -4, 3), s = ri(R, r + 1, 4), m = b + r + s, n = c - r * s; if(!m) return null;
      return {q: "이차함수 y = " + poly([1, b, c], "x") + " 의 그래프와 직선 y = " + poly([m, n], "x") + " 의 두 교점의 좌표를 구하시오.", a: pt(r, m * r + n) + ", " + pt(s, m * s + n),
        s: sup("x", 2) + " " + (b - m < 0 ? "− " : "+ ") + (Math.abs(b - m) === 1 ? "" : Math.abs(b - m)) + "x " + ((c - n) < 0 ? "− " : "+ ") + Math.abs(c - n) + " = 0 → " + "(x " + (r > 0 ? "− " : "+ ") + Math.abs(r) + ")(x " + (s > 0 ? "− " : "+ ") + Math.abs(s) + ") = 0, x = " + sg(r) + ", " + sg(s) + " 을 직선의 식에 대입"}; });
  });

  /* ───────── 중3 심화 ───────── */
  add("d3a", 3, "d", ["이차함수", "이차방정식", "삼각비"], ["이차함수", "이차방정식", "삼각비", "피타고라스 정리", "제곱근"], function(R){
    var p = ri(R, -2, 3), d = ri(R, 1, 3), e = ri(R, 1, 2), fy = e * e + 2 * d * e, S = d * fy, A = p - d, B = p + d, tx0 = p + d + e;
    return {q: "이차함수 y = " + poly([1, -2 * p, p * p - d * d], "x") + " 의 그래프가 x축과 만나는 두 점을 A, B (A의 x좌표가 더 작다), 꼭짓점을 V라 하자.",
      parts: [
        {q: "점 A, B, V의 좌표를 구하시오.", a: "A" + pt(A, 0) + ", B" + pt(B, 0) + ", V" + pt(p, -d * d), s: "y = " + sup(xm(p), 2) + " − " + d * d + " = (x " + (A > 0 ? "− " : "+ ") + Math.abs(A) + ")(x " + (B > 0 ? "− " : "+ ") + Math.abs(B) + ")"},
        {q: "△ABV의 넓이를 구하시오.", a: String(d * d * d), s: "AB = " + 2 * d + ", 높이 = " + d * d + " → ½ × " + 2 * d + " × " + d * d + " = " + d * d * d},
        {q: "이 그래프 위의 점 P(P의 x좌표는 점 B의 x좌표보다 크다)에 대하여 △ABP의 넓이가 " + S + " 일 때, 점 P의 좌표를 구하시오.", a: pt(tx0, fy),
          s: "P의 y좌표를 h 라 하면 ½ × " + 2 * d + " × h = " + S + " → h = " + fy + ". " + sup(xm(p), 2) + " − " + d * d + " = " + fy + " → x = " + sg(tx0) + " (x > " + B + ")"},
        {q: "tan∠PAB의 값과 선분 AP의 길이를 구하시오.", a: "tan∠PAB = " + e + ", AP = " + rtk(2 * d + e, 1 + e * e),
          s: "A에서 P까지 가로 " + (2 * d + e) + ", 세로 " + fy + " → tan = " + fy + "/" + (2 * d + e) + " = " + e + ", AP = " + rtk(2 * d + e, 1 + e * e)}]};
  });
  add("d3b", 3, "d", ["이차방정식", "삼각비", "인수분해"], ["이차방정식 활용", "피타고라스 정리", "삼각비", "삼각형의 넓이"], function(R){
    var t = pick(R, [[3, 4, 5, 1], [3, 4, 5, 2], [5, 12, 13, 1], [8, 15, 17, 1], [20, 21, 29, 1]]), a = t[0] * t[3], b = t[1] * t[3], c = t[2] * t[3], d = b - a, Z = a * b;
    return {q: "∠C = 90°인 직각삼각형 ABC에서 AC = x cm, BC = (x + " + d + ") cm, AB = " + c + " cm 이다.",
      parts: [
        {q: "피타고라스 정리를 이용하여 x 에 대한 이차방정식을 세우고, x 의 값을 구하시오.", a: "x = " + a, s: sup("x", 2) + " + " + sup("(x + " + d + ")", 2) + " = " + c * c + " → " + poly([1, d, -Z], "x") + " = 0 → (x − " + a + ")(x + " + b + ") = 0, x > 0 이므로 x = " + a},
        {q: "sin A, cos A, tan A 의 값을 각각 구하시오.", a: "sin A = " + frac(b, c) + ", cos A = " + frac(a, c) + ", tan A = " + frac(b, a), s: "AC = " + a + ", BC = " + b + ", AB = " + c},
        {q: "△ABC의 넓이를 구하시오.", a: a * b / 2 + " cm²", s: "½ × " + a + " × " + b + " = " + a * b / 2},
        {q: "점 C에서 AB에 내린 수선의 발을 H라 할 때, CH의 길이를 구하시오.", a: frac(a * b, c) + " cm", s: "넓이 " + a * b / 2 + " = ½ × " + c + " × CH → CH = " + frac(a * b, c)}]};
  });
  add("d3c", 3, "d", ["이차방정식", "인수분해"], ["이차방정식 활용", "인수분해", "넓이"], function(R){
    var x0 = ri(R, 1, 4), p = ri(R, x0 + 3, x0 + 9), q = ri(R, x0 + 2, x0 + 8), A = (p - x0) * (q - x0), o = p + q - x0;
    return {q: "가로의 길이가 " + p + " m, 세로의 길이가 " + q + " m인 직사각형 모양의 꽃밭에 가로, 세로 방향으로 폭이 x m인 길을 각각 한 줄씩 십자 모양으로 내었더니 길을 뺀 꽃밭의 넓이가 " + A + " m² 가 되었다.",
      parts: [
        {q: "x 에 대한 이차방정식을 " + sup("x", 2) + " + bx + c = 0 꼴로 나타내시오.", a: poly([1, -(p + q), p * q - A], "x") + " = 0", s: "(" + p + " − x)(" + q + " − x) = " + A + " 를 전개하여 정리"},
        {q: "인수분해를 이용하여 길의 폭 x 를 구하시오.", a: x0 + " m", s: "(x − " + x0 + ")(x − " + o + ") = 0 → x = " + x0 + " 또는 " + o},
        {q: "길의 넓이를 구하시오.", a: (p * q - A) + " m²", s: p + " × " + q + " − " + A + " = " + (p * q - A)},
        {q: "이차방정식의 두 근 중 문제의 답으로 알맞지 않은 것과 그 까닭을 쓰시오.", a: "x = " + o + " (꽃밭의 가로, 세로보다 길 수 없다)", s: "길의 폭은 꽃밭의 가로, 세로 길이보다 작아야 한다"}]};
  });
  add("d3d", 3, "d", ["제곱근", "다항식의 곱셈"], ["제곱근", "곱셈공식", "분모의 유리화"], function(R){
    return tr(function(){ var a = pick(R, [2, 3, 5, 6, 7, 10]), b = pick(R, [2, 3, 5, 6, 7, 10]); if(a <= b) return null;
      return {q: "x = " + rt(a) + " + " + rt(b) + ", y = " + rt(a) + " − " + rt(b) + " 이다.",
        parts: [
          {q: "x + y 와 xy 의 값을 구하시오.", a: "x + y = " + rtk(2, a) + ", xy = " + (a - b), s: "x + y = 2" + rt(a) + ", xy = " + sup(rt(a), 2) + " − " + sup(rt(b), 2) + " = " + (a - b)},
          {q: sup("x", 2) + " + " + sup("y", 2) + " 의 값을 구하시오.", a: String(2 * (a + b)), s: sup("(x + y)", 2) + " − 2xy = " + 4 * a + " − " + 2 * (a - b) + " = " + 2 * (a + b)},
          {q: sup("x", 2) + " − " + sup("y", 2) + " 의 값을 구하시오.", a: rtk(4, a * b), s: "(x + y)(x − y) = 2" + rt(a) + " × 2" + rt(b) + " = " + rtk(4, a * b)},
          {q: "y/x + x/y 의 값을 구하시오.", a: frac(2 * (a + b), a - b), s: "(" + sup("x", 2) + " + " + sup("y", 2) + ")/xy = " + 2 * (a + b) + "/" + (a - b) + " = " + frac(2 * (a + b), a - b)}]}; });
  });
  add("d3e", 3, "d", ["이차함수", "이차방정식"], ["이차함수의 최댓값", "이차방정식 활용", "직사각형의 넓이"], function(R){
    return tr(function(){ var L = pick(R, [20, 24, 28, 32, 36, 40]), h = L / 2, x0 = ri(R, 2, h / 2 - 1), A = x0 * (h - x0), M = h / 2;
      return {q: "길이가 " + L + " cm인 철사를 모두 사용하여 가로의 길이가 x cm인 직사각형을 만든다. (0 < x < " + h + ")",
        parts: [
          {q: "세로의 길이와 직사각형의 넓이 S 를 x 에 대한 식으로 나타내시오.", a: "세로 " + (h) + " − x, S = −" + sup("x", 2) + " + " + h + "x", s: "둘레가 " + L + " 이므로 가로 + 세로 = " + h},
          {q: "S 의 최댓값과 그때의 x 의 값을 구하시오.", a: "x = " + M + " 일 때 최댓값 " + M * M, s: "S = −" + sup(xm(M), 2) + " + " + M * M + " 이므로 꼭짓점 " + pt(M, M * M)},
          {q: "넓이가 " + A + " cm² 가 되는 x 의 값을 모두 구하시오.", a: x0 + ", " + (h - x0), s: "−" + sup("x", 2) + " + " + h + "x = " + A + " → (x − " + x0 + ")(x − " + (h - x0) + ") = 0"},
          {q: "넓이가 최대일 때의 직사각형은 어떤 도형인지 쓰고, 한 변의 길이를 구하시오.", a: "정사각형, 한 변 " + M + " cm", s: "x = " + M + " 이면 세로도 " + (h - M)}], nt: "이차함수의 최댓값은 2015 개정(2026학년도 중3까지)에서는 고1 내용입니다. ‘꼭짓점에서 y의 값이 가장 크다’로 안내해 주세요."}; });
  });
  add("d3f", 3, "d", ["이차함수", "이차방정식", "제곱근"], ["이차함수", "일차함수", "이차방정식", "피타고라스 정리", "제곱근"], function(R){
    return tr(function(){ var b = pick(R, [-4, -2, 0, 2, 4]), c = ri(R, -5, 5), r = ri(R, -3, 3), s = ri(R, r + 1, 4), m = b + r + s, n = c - r * s; if(!m) return null;
      var vx = -b / 2, vy = c - b * b / 4, gap = Math.abs(vy - (m * vx + n)); if(!gap) return null;
      var w = s - r, k = simp(1 + m * m);
      return {q: "이차함수 y = " + poly([1, b, c], "x") + " 의 그래프와 직선 y = " + poly([m, n], "x") + " 가 만나는 두 점을 A, B (A의 x좌표가 더 작다), 이차함수의 꼭짓점을 V라 하자.",
        parts: [
          {q: "두 점 A, B의 좌표를 구하시오.", a: "A" + pt(r, m * r + n) + ", B" + pt(s, m * s + n), s: "두 식을 연립: " + poly([1, b - m, c - n], "x") + " = 0 → (x " + (r > 0 ? "− " : "+ ") + Math.abs(r) + ")(x " + (s > 0 ? "− " : "+ ") + Math.abs(s) + ") = 0"},
          {q: "선분 AB의 길이를 구하시오.", a: rtk(w, 1 + m * m), s: "가로 " + w + ", 세로 " + Math.abs(m) * w + " → 피타고라스 정리 " + sup(w, 2) + "(1 + " + m * m + ") = " + w * w * (1 + m * m)},
          {q: "꼭짓점 V의 좌표를 구하시오.", a: pt(vx, vy), s: "y = " + sup(xm(vx), 2) + " " + (vy < 0 ? "− " : "+ ") + Math.abs(vy)},
          {q: "△ABV의 넓이를 구하시오.", a: frac(w * gap, 2), s: "V에서 직선 AB까지 세로 방향 거리 " + gap + " 를 이용: ½ × " + w + " × " + gap + " = " + frac(w * gap, 2)}]}; });
  });

  /* ───────── 중2 기초 ───────── */
  add("b2a", 2, "b", ["연립방정식", "일차함수"], ["일차함수의 그래프", "연립방정식"], function(R){
    return tr(function(){ var X = ri(R, -4, 5), Y = ri(R, -4, 5), m = nz(R, -3, 3), a = ri(R, 1, 3), b = ri(R, 1, 2); if(a + b * m === 0) return null; var n = Y - m * X, c = a * X + b * Y;
      return {q: "두 직선 y = " + poly([m, n], "x") + ", " + lin2(a, b, c) + " 의 교점의 좌표를 구하시오.", a: pt(X, Y), s: "y = " + poly([m, n], "x") + " 를 " + lin2(a, b, c) + " 에 대입하여 x = " + sg(X) + ", y = " + sg(Y)}; });
  });
  add("b2b", 2, "b", ["부등식", "확률"], ["일차부등식", "약수", "확률"], function(R){
    return tr(function(){ var m = ri(R, 6, 12), a = ri(R, 1, 3), b = ri(R, 1, 5), N = pick(R, [6, 8, 10, 12, 15, 16, 18, 20, 24]), t = ri(R, 0, a - 1), c = a * m - b + t, cnt = 0, i;
      if(c <= 0) return null; for(i = 1; i <= m; i++) if(N % i === 0) cnt++; if(!cnt) return null;
      return {q: "일차부등식 " + (a === 1 ? "" : a) + "x − " + b + " ≤ " + c + " 를 만족하는 자연수 x 중 하나를 임의로 뽑을 때, 그 수가 " + N + " 의 약수일 확률을 구하시오.", a: frac(cnt, m),
        s: "부등식을 풀면 x ≤ " + Math.floor((c + b) / a) + " 이므로 자연수 x 는 1~" + m + " 의 " + m + "개 중 " + N + " 의 약수는 " + cnt + "개 → " + frac(cnt, m)}; });
  });
  add("b2c", 2, "b", ["식의 계산", "연립방정식"], ["지수법칙", "연립방정식"], function(R){
    return tr(function(){ var m = ri(R, 3, 9), n = ri(R, 1, m - 1);
      return {q: "a ≠ 0 일 때, " + sup("a", "m") + " × " + sup("a", "n") + " = " + sup("a", m + n) + ", " + sup("a", "m") + " ÷ " + sup("a", "n") + " = " + sup("a", m - n) + " 이다. 자연수 m, n 의 값과 m × n 의 값을 구하시오.", a: "m = " + m + ", n = " + n + ", m × n = " + m * n,
        s: "지수법칙에서 m + n = " + (m + n) + ", m − n = " + (m - n) + " 을 연립하면 m = " + m + ", n = " + n}; });
  });
  add("b2d", 2, "b", ["피타고라스"], ["피타고라스 정리", "삼각형의 넓이"], function(R){
    var t = pick(R, TRI), k = ri(R, 1, 3), sw = R() < .5, a = (sw ? t[1] : t[0]) * k, b = (sw ? t[0] : t[1]) * k, c = t[2] * k;
    return {q: "직각을 낀 두 변의 길이가 " + a + " cm, " + b + " cm 인 직각삼각형에서 빗변에 내린 수선의 길이를 구하시오.", a: frac(a * b, c) + " cm",
      s: "빗변 = " + c + " cm, 넓이 " + a * b / 2 + " = ½ × " + c + " × (수선의 길이) → " + frac(a * b, c)};
  });
  add("b2e", 2, "b", ["닮음"], ["도형의 닮음", "비례식"], function(R){
    return tr(function(){ var m = ri(R, 1, 5), n = ri(R, 1, 5); if(m === n || gcd(m, n) !== 1) return null; var L = m * ri(R, 2, 6), S = m * m * ri(R, 1, 4);
      return {q: "닮음비가 " + m + " : " + n + " 인 두 삼각형 △ABC ∽ △DEF 에서 △ABC의 둘레가 " + L + " cm, 넓이가 " + S + " cm² 일 때, △DEF의 둘레와 넓이를 구하시오.", a: "둘레 " + L * n / m + " cm, 넓이 " + S * n * n / (m * m) + " cm²",
        s: "둘레의 비 = " + m + " : " + n + ", 넓이의 비 = " + m * m + " : " + n * n}; });
  });
  add("b2f", 2, "b", ["확률", "일차함수"], ["확률", "일차방정식의 해"], function(R){
    return tr(function(){ var a = ri(R, 1, 3), m = ri(R, 4, 16), cnt = 0, x, y; for(x = 1; x <= 6; x++) for(y = 1; y <= 6; y++) if(x + a * y === m) cnt++; if(!cnt) return null;
      return {q: "두 개의 주사위를 동시에 던져서 나온 눈의 수를 각각 x, y 라 할 때, 일차방정식 x + " + (a === 1 ? "" : a) + "y = " + m + " 을 만족할 확률을 구하시오.", a: frac(cnt, 36), s: "모든 경우 36가지 중 x + " + (a === 1 ? "" : a) + "y = " + m + " 인 (x, y) 는 " + cnt + "가지 → " + frac(cnt, 36)}; });
  });
  add("b2g", 2, "b", ["일차함수"], ["일차함수의 그래프", "삼각형의 넓이"], function(R){
    var a = pick(R, [-3, -2, -1, 1, 2, 3]), t = nz(R, -5, 5), b = a * t;
    return {q: "일차함수 y = " + poly([a, b], "x") + " 의 그래프가 x축, y축과 만나는 점을 각각 A, B 라 할 때, x절편, y절편과 원점 O에 대하여 △OAB의 넓이를 구하시오.", a: "x절편 " + sg(-t) + ", y절편 " + sg(b) + ", 넓이 " + frac(Math.abs(a) * t * t, 2),
      s: "y = 0 이면 x = " + sg(-t) + ", x = 0 이면 y = " + sg(b) + " → ½ × " + Math.abs(t) + " × " + Math.abs(b) + " = " + frac(Math.abs(a) * t * t, 2)};
  });
  add("b2h", 2, "b", ["연립방정식"], ["연립방정식 활용", "일차방정식"], function(R){
    var x = ri(R, 3, 15), y = ri(R, 2, 12);
    return {q: "닭과 토끼가 모두 " + (x + y) + " 마리 있고, 다리의 수의 합은 " + (2 * x + 4 * y) + " 개이다. 닭과 토끼는 각각 몇 마리인지 구하시오.", a: "닭 " + x + " 마리, 토끼 " + y + " 마리",
      s: "닭 x 마리, 토끼 y 마리: x + y = " + (x + y) + ", 2x + 4y = " + (2 * x + 4 * y) + " → y = " + y + ", x = " + x};
  });
  add("b2i", 2, "b", ["일차함수", "부등식"], ["일차함수", "부등식의 성질"], function(R){
    return tr(function(){ var a = pick(R, [-4, -3, -2, -1, 1, 2, 3, 4]), b = nz(R, -6, 6), m = ri(R, -5, 2), n = ri(R, m + 2, 6), y1 = a * m + b, y2 = a * n + b;
      return {q: "일차함수 y = " + poly([a, b], "x") + " 에서 x 의 값의 범위가 " + sg(m) + " ≤ x ≤ " + sg(n) + " 일 때, y 의 최댓값과 최솟값을 구하시오.", a: "최댓값 " + sg(Math.max(y1, y2)) + ", 최솟값 " + sg(Math.min(y1, y2)),
        s: "x = " + sg(m) + " 일 때 y = " + sg(y1) + ", x = " + sg(n) + " 일 때 y = " + sg(y2) + (a < 0 ? " (기울기가 음수이므로 x가 클수록 y는 작아진다)" : "")}; });
  });
  add("b2j", 2, "b", ["삼각형·사각형"], ["이등변삼각형의 성질", "일차방정식"], function(R){
    return tr(function(){ var x0 = ri(R, 5, 20), a = ri(R, 1, 3), b = ri(R, -10, 10), c = ri(R, 1, 2), r = 180 - a * x0 - b; if(r % 2) return null; var d = r / 2 - c * x0, A = a * x0 + b, B = c * x0 + d; if(A < 20 || A > 150 || B < 15) return null;
      return {q: "이등변삼각형 ABC에서 AB = AC, ∠A = (" + poly([a, b], "x") + ")°, ∠B = (" + poly([c, d], "x") + ")° 일 때, x 의 값과 ∠A의 크기를 구하시오.", a: "x = " + x0 + ", ∠A = " + A + "°",
        s: "∠B = ∠C 이므로 ∠A + 2∠B = 180° → (" + poly([a, b], "x") + ") + 2(" + poly([c, d], "x") + ") = 180, x = " + x0}; });
  });

  /* ───────── 중2 심화 ───────── */
  add("d2a", 2, "d", ["일차함수", "피타고라스"], ["일차함수의 그래프", "삼각형의 넓이", "피타고라스 정리"], function(R){
    var a = ri(R, 1, 3), t = ri(R, 1, 3), xP = ri(R, 1, 4), yP = a * t, b = a * (t + xP), u = t + xP, S = u * yP / 2;
    return {q: "직선 l : y = " + poly([-a, b], "x") + " 가 x축, y축과 만나는 점을 각각 A, B 라 하고, 원점을 O 라 하자.",
      parts: [
        {q: "점 A, B의 좌표를 구하시오.", a: "A" + pt(u, 0) + ", B" + pt(0, b), s: "y = 0 이면 x = " + u + ", x = 0 이면 y = " + b},
        {q: "△OAB의 넓이를 구하시오.", a: frac(u * b, 2), s: "½ × " + u + " × " + b + " = " + frac(u * b, 2)},
        {q: "직선 l 위의 제1사분면의 점 P에 대하여 △OAP의 넓이가 " + frac(2 * S, 2) + " 일 때, 점 P의 좌표를 구하시오.", a: pt(xP, yP), s: "P의 y좌표를 h 라 하면 ½ × " + u + " × h = " + frac(2 * S, 2) + " → h = " + yP + ", " + yP + " = " + poly([-a, b], "x") + " → x = " + xP},
        {q: "선분 OP를 한 변으로 하는 정사각형의 넓이를 구하시오.", a: String(xP * xP + yP * yP), s: "피타고라스 정리 " + sup("OP", 2) + " = " + sup(xP, 2) + " + " + sup(yP, 2) + " = " + (xP * xP + yP * yP)}]};
  });
  add("d2b", 2, "d", ["연립방정식", "일차함수"], ["연립방정식", "일차함수의 그래프", "삼각형의 넓이"], function(R){
    return tr(function(){ var m1 = nz(R, -3, 3), m2 = nz(R, -3, 3), A = ri(R, -6, 6), B = ri(R, -6, 6); if(m1 === m2 || A === B) return null;
      var Xn = m1 * A - m2 * B, Xd = m1 - m2; if(Xn % Xd) return null; var X = Xn / Xd, Y = m1 * (X - A); if(!X || !Y || Y % m2) return null; var n1 = -m1 * A, n2 = -m2 * B, w = Math.abs(A - B);
      return {q: "두 직선 l : y = " + poly([m1, n1], "x") + ", m : y = " + poly([m2, n2], "x") + " 가 점 P에서 만난다.",
        parts: [
          {q: "연립방정식을 풀어 점 P의 좌표를 구하시오.", a: pt(X, Y), s: "두 식의 y 를 같게 놓으면 " + poly([m1, n1], "x") + " = " + poly([m2, n2], "x") + " → x = " + sg(X) + ", y = " + sg(Y)},
          {q: "두 직선 l, m 이 x축과 만나는 점을 각각 A, B 라 할 때, 두 점의 좌표를 구하시오.", a: "A" + pt(A, 0) + ", B" + pt(B, 0), s: "y = 0 을 각각 대입"},
          {q: "△PAB의 넓이를 구하시오.", a: frac(w * Math.abs(Y), 2), s: "AB = " + w + ", 높이 = |P의 y좌표| = " + Math.abs(Y) + " → ½ × " + w + " × " + Math.abs(Y)},
          {q: "두 직선 l, m 과 y축으로 둘러싸인 삼각형의 넓이를 구하시오.", a: frac(Math.abs(n1 - n2) * Math.abs(X), 2), s: "y절편이 " + sg(n1) + ", " + sg(n2) + " 이므로 밑변 " + Math.abs(n1 - n2) + ", 높이 |P의 x좌표| = " + Math.abs(X)}]}; });
  });
  add("d2c", 2, "d", ["피타고라스", "닮음"], ["피타고라스 정리", "닮음", "삼각형의 넓이"], function(R){
    var t = pick(R, [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [6, 8, 10]]), a = t[0], b = t[1], c = t[2];
    return {q: "∠A = 90°인 직각삼각형 ABC에서 AB = " + a + " cm, AC = " + b + " cm 이다. 점 A에서 BC에 내린 수선의 발을 H 라 하자.",
      parts: [
        {q: "BC의 길이를 구하시오.", a: c + " cm", s: "피타고라스 정리 " + sup(a, 2) + " + " + sup(b, 2) + " = " + c * c},
        {q: "AH의 길이를 구하시오.", a: frac(a * b, c) + " cm", s: "넓이 " + a * b / 2 + " = ½ × " + c + " × AH"},
        {q: "△ABC ∽ △HBA 임을 이용하여 BH의 길이를 구하시오.", a: frac(a * a, c) + " cm", s: "AB : HB = BC : BA → " + sup(a, 2) + " = BH × " + c},
        {q: "△ABH의 넓이를 구하시오.", a: frac(a * a * a * b, 2 * c * c) + " cm²", s: "½ × BH × AH = ½ × " + frac(a * a, c) + " × " + frac(a * b, c)}]};
  });
  add("d2d", 2, "d", ["연립방정식", "부등식"], ["연립방정식 활용", "일차부등식"], function(R){
    return tr(function(){ var a = pick(R, [300, 400, 500]), b = pick(R, [600, 700, 800, 900]), x = ri(R, 3, 9), y = ri(R, 2, 8), N = x + y, P = a * x + b * y, M = ri(R, N + 4, N + 10), y2 = ri(R, 1, M - 1), Q = a * (M - y2) + b * y2 + ri(R, 0, b - a - 1), pay = a * (M - y2) + b * y2;
      return {q: "사과 한 개의 값은 " + a + " 원, 배 한 개의 값은 " + b + " 원이다. 사과와 배를 합하여 " + N + " 개를 샀더니 " + P + " 원이었다.",
        parts: [
          {q: "산 사과와 배의 개수를 각각 구하시오.", a: "사과 " + x + " 개, 배 " + y + " 개", s: "사과 x 개, 배 y 개: x + y = " + N + ", " + a + "x + " + b + "y = " + P},
          {q: "같은 값으로 사과와 배를 합하여 " + M + " 개를 사려고 한다. 금액이 " + Q + " 원 이하가 되게 하려면 배를 최대 몇 개까지 살 수 있는지 구하시오.", a: y2 + " 개", s: "배 y 개: " + b + "y + " + a + "(" + M + " − y) ≤ " + Q + " → y ≤ " + frac(Q - a * M, b - a) + ", 자연수 y 의 최댓값 " + y2},
          {q: "그때 지불해야 하는 금액을 구하시오.", a: pay + " 원", s: b + " × " + y2 + " + " + a + " × " + (M - y2) + " = " + pay},
          {q: "그때 남는 돈을 구하시오.", a: (Q - pay) + " 원", s: Q + " − " + pay}]}; });
  });
  add("d2e", 2, "d", ["확률", "일차함수"], ["경우의 수", "확률", "일차함수의 그래프"], function(R){
    var s = ri(R, 5, 9), k = ri(R, 1, 3), c1 = 0, c2 = 0, c3 = 0, c4 = 0, a, b;
    for(a = 1; a <= 6; a++) for(b = 1; b <= 6; b++){ var i1 = a + b === s, i2 = b === k * a; if(i1) c1++; if(i2) c2++; if(a + b < s) c3++; if(i1 || i2) c4++; }
    var kl = k === 1 ? "y = x" : "y = " + k + "x";
    return {q: "두 개의 주사위를 던져 나온 눈의 수를 각각 a, b 라 하고, 순서쌍 (a, b) 를 좌표평면 위의 점으로 생각한다.",
      parts: [
        {q: "점 (a, b) 가 직선 y = −x + " + s + " 위에 있을 확률을 구하시오.", a: frac(c1, 36), s: "a + b = " + s + " 인 경우는 " + c1 + "가지"},
        {q: "점 (a, b) 가 직선 " + kl + " 위에 있을 확률을 구하시오.", a: frac(c2, 36), s: "b = " + (k === 1 ? "" : k) + "a 인 경우는 " + c2 + "가지"},
        {q: "점 (a, b) 가 직선 y = −x + " + s + " 보다 아래쪽에 있을 확률을 구하시오.", a: frac(c3, 36), s: "a + b < " + s + " 인 경우는 " + c3 + "가지"},
        {q: "점 (a, b) 가 두 직선 y = −x + " + s + ", " + kl + " 중 적어도 하나 위에 있을 확률을 구하시오.", a: frac(c4, 36), s: "합의 법칙(겹치는 경우 빼기): " + c4 + "가지"}]};
  });
  add("d2f", 2, "d", ["일차함수", "닮음"], ["일차함수의 그래프", "도형의 닮음", "삼각형의 넓이"], function(R){
    var m = ri(R, 1, 3), u = ri(R, 3, 8), p = ri(R, 1, u - 1), w = u - p, g = gcd(u, w);
    return {q: "직선 y = " + poly([-m, m * u], "x") + " 가 x축, y축과 만나는 점을 각각 A, B 라 하고, x축 위의 점 P(" + p + ", 0) 을 지나고 y축에 평행한 직선이 직선 AB와 만나는 점을 Q 라 하자.",
      parts: [
        {q: "점 A, B의 좌표를 구하시오.", a: "A" + pt(u, 0) + ", B" + pt(0, m * u), s: "y = 0, x = 0 을 각각 대입"},
        {q: "점 Q의 좌표를 구하시오.", a: pt(p, m * w), s: "x = " + p + " 를 대입하면 y = " + sg(-m) + " × " + p + " + " + m * u + " = " + m * w},
        {q: "△AOB ∽ △APQ 일 때, 닮음비 OA : PA 와 넓이의 비를 가장 간단한 자연수의 비로 나타내시오.", a: "닮음비 " + u / g + " : " + w / g + ", 넓이의 비 " + (u / g) * (u / g) + " : " + (w / g) * (w / g), s: "OA = " + u + ", PA = " + w + ", 넓이의 비는 닮음비의 제곱"},
        {q: "△APQ의 넓이를 구하시오.", a: frac(m * w * w, 2), s: "½ × " + w + " × " + m * w}]};
  });

  /* ───────── 중1 기초 ───────── */
  var GP = [[24, 36], [12, 18], [36, 48], [20, 30], [18, 27], [48, 72], [28, 42], [30, 45], [16, 40], [54, 72]];
  add("b1a", 1, "b", ["소인수분해", "일차방정식"], ["최대공약수", "일차방정식"], function(R){
    var pr = pick(R, GP), g = gcd(pr[0], pr[1]), x0 = nz(R, -5, 8), c = ri(R, 1, 9), D = g * x0 - c;
    return {q: pr[0] + " 과 " + pr[1] + " 의 최대공약수를 g 라 할 때, 일차방정식 gx − " + c + " = " + sg(D) + " 을 푸시오.", a: "x = " + sg(x0), s: "최대공약수 g = " + g + ", " + g + "x − " + c + " = " + sg(D) + " → x = " + sg(x0)};
  });
  add("b1b", 1, "b", ["좌표·그래프", "문자와 식"], ["정비례", "식의 값"], function(R){
    return tr(function(){ var a = pick(R, [-5, -4, -3, -2, 2, 3, 4, 5]), x1 = pick(R, [-4, -3, -2, -1, 1, 2, 3, 4]), x2 = pick(R, [-6, -5, -3, -2, 1, 2, 3, 5, 6]); if(x1 === x2) return null;
      return {q: "y 가 x 에 정비례하고, x = " + sg(x1) + " 일 때 y = " + sg(a * x1) + " 이다. x = " + sg(x2) + " 일 때, y 의 값을 구하시오.", a: sg(a * x2), s: "y = ax 에 대입하면 a = " + sg(a) + ", y = " + sg(a) + "x, x = " + sg(x2) + " 일 때 y = " + sg(a * x2)}; });
  });
  add("b1c", 1, "b", ["원·부채꼴", "일차방정식"], ["부채꼴의 호의 길이", "일차방정식"], function(R){
    return tr(function(){ var r = pick(R, [3, 6, 9, 12, 15, 18]), th = pick(R, [40, 60, 72, 90, 100, 120, 135, 144, 150, 180]); if((r * th) % 180) return null; var L = r * th / 180;
      return {q: "반지름의 길이가 " + r + " cm 이고 호의 길이가 " + L + "π cm 인 부채꼴의 중심각의 크기를 구하시오.", a: th + "°", s: "중심각을 x° 라 하면 2π × " + r + " × x/360 = " + L + "π → x = " + th}; });
  });
  add("b1d", 1, "b", ["문자와 식", "정수·유리수"], ["식의 값", "정수의 계산"], function(R){
    var al = nz(R, -4, 4), be = nz(R, -4, 4), ga = nz(R, -5, 5), va = nz(R, -4, 4), vb = nz(R, -4, 4), v = al * va * va + be * va * vb + ga * vb;
    function tm(c, s, first){ var ab = Math.abs(c), body = (ab === 1 ? "" : ab) + s; return (first ? (c < 0 ? "−" : "") : (c < 0 ? " − " : " + ")) + body; }
    return {q: "a = " + sg(va) + ", b = " + sg(vb) + " 일 때, " + tm(al, "a²", true) + tm(be, "ab") + tm(ga, "b") + " 의 값을 구하시오.", a: sg(v),
      s: "a, b 에 값을 대입하면 " + sg(al * va * va) + " + " + (be * va * vb < 0 ? "(" + sg(be * va * vb) + ")" : be * va * vb) + " + " + (ga * vb < 0 ? "(" + sg(ga * vb) + ")" : ga * vb) + " = " + sg(v)};
  });
  add("b1e", 1, "b", ["평면도형", "일차방정식"], ["다각형의 내각의 합", "대각선의 수"], function(R){
    var n = ri(R, 5, 20);
    return {q: "내각의 크기의 합이 " + 180 * (n - 2) + "° 인 다각형은 몇 각형인지 구하고, 그 다각형의 대각선의 총 개수를 구하시오.", a: n + "각형, 대각선 " + n * (n - 3) / 2 + " 개", s: "180°×(n − 2) = " + 180 * (n - 2) + " → n = " + n + ", 대각선 " + n + " × " + (n - 3) + " ÷ 2 = " + n * (n - 3) / 2};
  });
  add("b1f", 1, "b", ["자료", "일차방정식"], ["평균", "중앙값", "일차방정식"], function(R){
    return tr(function(){ var v = [ri(R, 3, 20), ri(R, 3, 20), ri(R, 3, 20), ri(R, 3, 20)], m = ri(R, 8, 16), sum = v.reduce(function(a, b){ return a + b; }, 0), x = 5 * m - sum; if(x < 1 || x > 25) return null;
      var all = v.concat([x]).sort(function(a, b){ return a - b; });
      return {q: "다섯 개의 변량 " + v.join(", ") + ", x 의 평균이 " + m + " 일 때, x 의 값과 중앙값을 구하시오.", a: "x = " + x + ", 중앙값 " + all[2], s: "(" + sum + " + x) ÷ 5 = " + m + " → x = " + x + ". 크기순: " + all.join(", ") + " → 가운데 값 " + all[2]}; });
  });
  add("b1g", 1, "b", ["소인수분해"], ["소인수분해", "제곱수"], function(R){
    return tr(function(){ var ps = [2, 3, 5, 7], N = 1, E = {}, k = 1, i; for(i = 0; i < 3; i++){ var p = pick(R, ps); if(E[p]) continue; E[p] = ri(R, 1, 3); N *= Math.pow(p, E[p]); } if(N > 600 || N < 12) return null;
      var odd = Object.keys(E).filter(function(p){ return E[p] % 2; }); if(!odd.length) return null; odd.forEach(function(p){ k *= +p; });
      var keys = Object.keys(E).map(Number).sort(function(a, b){ return a - b; }), fs = keys.map(function(p){ return sup(p, E[p]); }).join(" × ");
      return {q: N + " 에 가능한 한 작은 자연수 k 를 곱하여 어떤 자연수의 제곱이 되게 하려 한다. " + N + " 을 소인수분해하고, k 의 값을 구하시오.", a: N + " = " + fs + ", k = " + k, s: "지수가 홀수인 소인수의 곱 " + odd.join(" × ") + " = " + k}; });
  });
  add("b1h", 1, "b", ["좌표·그래프"], ["반비례", "좌표평면"], function(R){
    return tr(function(){ var p = nz(R, -4, 4), q = nz(R, -4, 4), a = p * q, r = pick(R, [-6, -4, -3, -2, -1, 1, 2, 3, 4, 6]); if(a % r || Math.abs(a) < 2 || r === p) return null;
      return {q: "반비례 관계 y = a/x 의 그래프가 점 " + pt(p, q) + " 를 지날 때, 상수 a 의 값과 x = " + sg(r) + " 일 때의 y 의 값을 구하시오.", a: "a = " + sg(a) + ", y = " + sg(a / r), s: "a = xy = " + sg(p) + " × " + (q < 0 ? "(" + sg(q) + ")" : q) + " = " + sg(a) + ", y = " + sg(a) + " ÷ " + (r < 0 ? "(" + sg(r) + ")" : r) + " = " + sg(a / r)}; });
  });
  add("b1i", 1, "b", ["문자와 식", "일차방정식"], ["문자와 식", "일차방정식", "거듭제곱"], function(R){
    var n = ri(R, 4, 40);
    return {q: "연속하는 세 자연수의 합이 " + (3 * n + 3) + " 일 때, 세 수 중 가장 큰 수의 제곱을 구하시오.", a: String((n + 2) * (n + 2)), s: "가장 작은 수를 x 라 하면 x + (x + 1) + (x + 2) = " + (3 * n + 3) + " → x = " + n + ", 가장 큰 수 " + (n + 2) + " 의 제곱 = " + (n + 2) * (n + 2)};
  });
  add("b1j", 1, "b", ["입체도형", "일차방정식"], ["원기둥의 부피·겉넓이", "일차방정식"], function(R){
    var r = ri(R, 2, 6), h = ri(R, 3, 10);
    return {q: "밑면의 반지름의 길이가 " + r + " cm 인 원기둥의 부피가 " + r * r * h + "π cm³ 일 때, 원기둥의 높이와 겉넓이를 구하시오.", a: "높이 " + h + " cm, 겉넓이 " + 2 * r * (r + h) + "π cm²", s: "π × " + r * r + " × h = " + r * r * h + "π → h = " + h + ". 겉넓이 = 2 × π × " + r * r + " + 2π × " + r + " × " + h + " = " + 2 * r * (r + h) + "π"};
  });

  /* ───────── 중1 심화 ───────── */
  add("d1a", 1, "d", ["일차방정식", "문자와 식"], ["일차방정식 활용(속력)", "분수가 있는 방정식", "평균 속력"], function(R){
    return tr(function(){ var pr = pick(R, [[3, 6], [4, 8], [2, 6], [4, 6], [5, 10], [3, 9], [4, 12]]), a = pr[0], b = pr[1], i = ri(R, 1, 3), j = ri(R, 1, 3), x0 = a * i, y0 = b * j, D = x0 + y0, T = i + j;
      return {q: "민수가 " + D + " km 떨어진 곳까지 처음에는 시속 " + a + " km 로 걸어가고, 나머지는 시속 " + b + " km 로 자전거를 타고 가서 모두 " + T + " 시간이 걸렸다.",
        parts: [
          {q: "걸어간 거리를 x km 라 하고 일차방정식을 세워 x 의 값을 구하시오.", a: x0 + " km", s: "x/" + a + " + (" + D + " − x)/" + b + " = " + T + " → 양변에 " + a * b / gcd(a, b) + " 를 곱하여 풀면 x = " + x0},
          {q: "걸어간 시간은 몇 분인지 구하시오.", a: 60 * i + " 분", s: x0 + " ÷ " + a + " = " + i + " 시간"},
          {q: "자전거를 타고 간 거리를 구하시오.", a: y0 + " km", s: D + " − " + x0},
          {q: "전체 이동에서의 평균 속력(시속)을 구하시오.", a: frac(D, T) + " km", s: D + " ÷ " + T + " = " + frac(D, T)}]}; });
  });
  var GB = [[12, 18], [24, 36], [36, 48], [48, 72], [60, 84], [54, 72], [30, 45], [40, 60], [45, 75], [72, 108], [42, 70], [56, 84]];
  add("d1b", 1, "d", ["소인수분해"], ["소인수분해", "최대공약수", "최소공배수"], function(R){
    var pr = pick(R, GB), a = pr[0], b = pr[1], g = gcd(a, b), l = a * b / g;
    return {q: "두 자연수 " + a + ", " + b + " 에 대하여 다음 물음에 답하시오.",
      parts: [
        {q: a + " 과 " + b + " 을 각각 소인수분해하시오.", a: a + " = " + fact(a) + ", " + b + " = " + fact(b), s: "소수로 나누어 가며 구한다"},
        {q: "두 수의 최대공약수와 최소공배수를 구하시오.", a: "최대공약수 " + g + ", 최소공배수 " + l, s: "공통인 소인수의 지수 중 작은 것의 곱 = 최대공약수, 큰 것의 곱 = 최소공배수"},
        {q: "가로 " + a + " cm, 세로 " + b + " cm 인 직사각형 모양의 종이를 겹치지 않게 빈틈없이 같은 정사각형으로 자르려 한다. 가장 큰 정사각형의 한 변의 길이와 그때 만들어지는 정사각형의 개수를 구하시오.", a: "한 변 " + g + " cm, " + (a / g) * (b / g) + " 개", s: "한 변은 두 수의 최대공약수 " + g + ", 개수 " + a / g + " × " + b / g},
        {q: "톱니가 각각 " + a + " 개, " + b + " 개인 두 톱니바퀴가 맞물려 돌고 있다. 처음 맞물린 자리에서 다시 맞물리려면 톱니가 " + a + " 개인 톱니바퀴는 최소 몇 바퀴 돌아야 하는지 구하시오.", a: l / a + " 바퀴", s: "최소공배수 " + l + " ÷ " + a}]};
  });
  add("d1c", 1, "d", ["좌표·그래프"], ["정비례", "반비례", "좌표평면", "삼각형의 넓이"], function(R){
    return tr(function(){ var a = ri(R, 1, 3), p = ri(R, 1, 4), q = a * p, b = p * q, dv = []; for(var i = 1; i <= b; i++) if(b % i === 0 && i !== p) dv.push(i); if(!dv.length) return null; var r = pick(R, dv);
      return {q: "정비례 관계 y = ax 의 그래프와 반비례 관계 y = b/x 의 그래프가 제1사분면 위의 점 P" + pt(p, q) + " 에서 만난다. (a, b 는 상수)",
        parts: [
          {q: "상수 a, b 의 값을 구하시오.", a: "a = " + a + ", b = " + b, s: "정비례 y = ax 에 점 P 대입: a = " + q + "/" + p + ". 반비례 b = xy = " + p + " × " + q},
          {q: "반비례 관계 y = b/x 의 그래프 위의 점 중 x좌표가 " + r + " 인 점 Q의 좌표를 구하시오.", a: pt(r, b / r), s: "y = " + b + "/" + r},
          {q: "점 P에서 x축에 내린 수선의 발을 H 라 할 때, △OPH의 넓이를 구하시오.", a: frac(p * q, 2), s: "밑변 OH = " + p + ", 높이 PH = " + q},
          {q: "x = " + r + " 일 때, 두 그래프의 y좌표의 차를 구하시오.", a: String(Math.abs(a * r - b / r)), s: "|" + a * r + " − " + b / r + "|"}]}; });
  });
  add("d1d", 1, "d", ["입체도형"], ["구의 부피", "원기둥의 부피", "원뿔의 부피", "비"], function(R){
    var r = pick(R, [3, 6, 9, 12]), sv = 4 * r * r * r / 3, cy = 2 * r * r * r, co = 2 * r * r * r / 3;
    return {q: "반지름의 길이가 " + r + " cm 인 구, 밑면의 반지름의 길이가 " + r + " cm 이고 높이가 " + 2 * r + " cm 인 원기둥과 원뿔이 있다.",
      parts: [
        {q: "구의 부피를 구하시오.", a: sv + "π cm³", s: "4/3 × π × " + sup(r, 3) + " = " + sv + "π"},
        {q: "원기둥의 부피를 구하시오.", a: cy + "π cm³", s: "π × " + sup(r, 2) + " × " + 2 * r + " = " + cy + "π"},
        {q: "원뿔의 부피를 구하시오.", a: co + "π cm³", s: "1/3 × π × " + sup(r, 2) + " × " + 2 * r + " = " + co + "π"},
        {q: "원뿔, 구, 원기둥의 부피의 비를 가장 간단한 자연수의 비로 나타내시오.", a: "1 : 2 : 3", s: co + " : " + sv + " : " + cy + " = 1 : 2 : 3"}]};
  });
  add("d1e", 1, "d", ["원·부채꼴", "입체도형"], ["부채꼴의 호의 길이·넓이", "원뿔의 겉넓이"], function(R){
    var pr = pick(R, [[12, 120], [9, 120], [15, 144], [10, 72], [8, 90], [12, 90], [18, 60], [20, 72], [24, 150]]), r = pr[0], th = pr[1], rb = r * th / 360;
    return {q: "반지름의 길이가 " + r + " cm, 중심각의 크기가 " + th + "° 인 부채꼴이 있다.",
      parts: [
        {q: "부채꼴의 호의 길이를 구하시오.", a: 2 * rb + "π cm", s: "2π × " + r + " × " + th + "/360 = " + 2 * rb + "π"},
        {q: "부채꼴의 넓이를 구하시오.", a: r * rb + "π cm²", s: "π × " + sup(r, 2) + " × " + th + "/360 = " + r * rb + "π"},
        {q: "이 부채꼴을 옆면으로 하는 원뿔을 만들 때, 원뿔의 밑면의 반지름의 길이를 구하시오.", a: rb + " cm", s: "부채꼴의 호의 길이 = 밑면의 둘레 → 2π × (반지름) = " + 2 * rb + "π"},
        {q: "이 원뿔의 겉넓이를 구하시오.", a: rb * (rb + r) + "π cm²", s: "옆넓이(부채꼴의 넓이) " + r * rb + "π + 밑넓이 " + rb * rb + "π"}]};
  });
  add("d1f", 1, "d", ["문자와 식", "일차방정식"], ["문자와 식", "일차방정식 활용", "정수의 계산"], function(R){
    return tr(function(){ var b = ri(R, 8, 15), k = ri(R, 2, 4), x0 = ri(R, 3, 12), a = k * (b + x0) - x0, x2 = ri(R, x0 + 2, x0 + 12), L = a + b + 2 * x2; if(a - b < 20 || a > 56) return null;
      return {q: "현재 아버지의 나이는 " + a + " 세, 아들의 나이는 " + b + " 세이다.",
        parts: [
          {q: "x 년 후 아버지의 나이가 아들의 나이의 " + k + " 배가 된다고 할 때, x 의 값을 구하시오.", a: x0 + " 년", s: (a) + " + x = " + k + "(" + b + " + x) → x = " + x0},
          {q: "그때 아버지와 아들의 나이를 각각 구하시오.", a: "아버지 " + (a + x0) + " 세, 아들 " + (b + x0) + " 세", s: a + " + " + x0 + ", " + b + " + " + x0},
          {q: "두 사람의 나이의 합이 " + L + " 세가 되는 때는 지금부터 몇 년 후인지 구하시오.", a: x2 + " 년 후", s: "(" + a + " + x) + (" + b + " + x) = " + L + " → x = " + x2},
          {q: "아버지와 아들의 나이의 차는 해가 지나도 변하지 않음을 위의 값을 이용하여 확인하고, 그 값을 구하시오.", a: (a - b) + " 세", s: a + " − " + b + " = " + (a + x0) + " − " + (b + x0)}]}; });
  });

  /* ═════════ 심화(x): 안내 소문항 없이 한 질문 — 풀이 전략을 스스로 찾기 ═════════
     h = [힌트1, 힌트2] (QR에서 차례로 열림), w = 한 걸음 더(까닭·조건 바꾸기), wa = 그 예시 답
     계산은 가볍게, 생각할 거리는 많게. 정답은 check_combo.py 가 '모두 찾아 보기'로 다시 확인합니다. */
  var DV = function(n){ var o = []; for(var i = 1; i <= n; i++) if(n % i === 0) o.push(i); return o; };

  /* ───────── 중3 심화 ───────── */
  add("x3a", 3, "x", ["인수분해", "이차방정식"], ["이차방정식", "인수분해", "약수"], function(R){
    var K = pick(R, [18, 24, 28, 30, 32, 36, 40, 42, 45, 48, 50, 54, 60, 72]), P = DV(K).filter(function(a){ return a * a <= K; }).map(function(a){ return [a, K / a]; }).reverse(), ns = P.map(function(p){ return p[0] + p[1]; });
    return {q: "x 에 대한 이차방정식 " + sup("x", 2) + " − nx + " + K + " = 0 의 두 근이 모두 자연수일 때, 가능한 n 의 값을 모두 구하시오. (단, 중근도 두 근으로 본다.)", a: ns.join(", "),
      h: ["두 근을 a, b 라 하면 이차방정식의 왼쪽은 (x − a)(x − b) 로 인수분해돼요. 전개해서 비교해 보세요.", "ab = " + K + " 인 자연수 a, b 의 짝을 빠짐없이 찾고, 그때마다 n = a + b 를 구해요."],
      s: "(x − a)(x − b) = " + sup("x", 2) + " − (a + b)x + ab 이므로 ab = " + K + ", n = a + b. 짝 " + P.map(function(p){ return "(" + p.join(", ") + ")"; }).join(", ") + " → n = " + ns.join(", "),
      w: "n 의 값이 가장 작을 때의 두 근을 구하고, 곱이 일정한 두 수의 합은 언제 작아지는지 설명해 보자.", wa: "두 근 " + P[0].join(", ") + ". 곱이 일정하면 두 수의 차가 작을수록 합이 작다."};
  });
  add("x3b", 3, "x", ["이차함수", "이차방정식"], ["이차함수", "일차함수", "이차방정식", "삼각형의 넓이"], function(R){
    return tr(function(){ var r = ri(R, -4, 2), s = r + ri(R, 2, 6), m = r + s, n = -r * s; if(!m || s > 5) return null; var w = s - r;
      return {q: "이차함수 y = " + sup("x", 2) + " 의 그래프와 직선 y = " + poly([m, n], "x") + " 의 두 교점을 A, B 라 하자. 점 P 가 이 포물선 위에서 A 와 B 사이를 움직일 때, △ABP 의 넓이가 가장 클 때의 점 P 의 좌표와 그때의 넓이를 구하시오.",
        a: "P(" + frac(m, 2) + ", " + frac(m * m, 4) + "), 넓이 " + frac(w * w * w, 8), nt: "이차함수의 최댓값은 2015 개정(2026학년도 중3까지)에서는 고1 내용입니다. ‘꼭짓점에서 y의 값이 가장 크다’로 안내해 주세요.",
        h: ["점 P 를 지나고 y축에 평행한 직선이 직선 AB 와 만나는 점을 Q 라 해 보세요. △ABP 는 선분 PQ 를 밑변으로 하는 두 삼각형으로 나뉘어요.", "넓이 = ½ × PQ × (A 와 B 의 x좌표의 차) 이므로 PQ 가 가장 길 때를 찾으면 돼요. PQ 의 길이를 완전제곱식으로 고쳐 보세요."],
        s: "교점의 x좌표는 " + sg(r) + ", " + sg(s) + ". P 의 x좌표를 t 라 하면 PQ = " + poly([m, n], "t") + " − " + sup("t", 2) + " = −" + (m > 0 ? "(t − " + frac(m, 2) + ")" : "(t + " + frac(-m, 2) + ")") + "<sup>2</sup> + " + frac(w * w, 4) + ". t = " + frac(m, 2) + " 일 때 PQ = " + frac(w * w, 4) + ", 넓이 = ½ × " + frac(w * w, 4) + " × " + w + " = " + frac(w * w * w, 8),
        w: "넓이가 가장 클 때 점 P 의 x좌표는 두 점 A, B 의 x좌표와 어떤 관계인지 써 보자.", wa: "두 점 A, B 의 x좌표의 평균(한가운데)이다."}; });
  });
  add("x3c", 3, "x", ["제곱근", "다항식의 곱셈", "인수분해"], ["제곱근", "인수분해", "약수", "연립방정식"], function(R){
    var K = pick(R, [21, 24, 32, 33, 35, 39, 40, 45, 48, 51, 55, 56, 57, 60, 63, 72, 75, 80]), P = DV(K).filter(function(a){ return a * a < K && (K / a - a) % 2 === 0; }).map(function(a){ return [a, K / a]; }).reverse(), ns = P.map(function(p){ return (p[1] - p[0]) / 2; });
    return {q: '√<span style="display:inline-block;border-top:1px solid;line-height:1.25">' + sup("n", 2) + " + " + K + "</span>" + josa(K + " 이").replace(/^\d+/, "") + " 자연수가 되도록 하는 자연수 n 의 값을 모두 구하시오.", a: ns.join(", "),
      h: ["근호 전체를 자연수 m 으로 놓고 양변을 제곱해 보세요. " + sup("m", 2) + " − " + sup("n", 2) + " 은 어떻게 인수분해될까요?", "(m + n)(m − n) = " + K + " 이에요. 곱이 " + K + " 인 두 자연수의 짝마다 연립방정식을 풀고, n 이 자연수인 것만 골라요."],
      s: "(m − n)(m + n) = " + K + " 에서 두 수는 모두 홀수이거나 모두 짝수. (m − n, m + n) = " + P.map(function(p){ return "(" + p.join(", ") + ")"; }).join(", ") + " → n = " + ns.join(", "),
      w: K + " 대신 홀수인 소수 p 를 넣으면 n 의 값은 몇 개일까? 까닭도 써 보자.", wa: "1개. p 의 약수는 1과 p 뿐이라 m − n = 1, m + n = p 만 가능하고 n = (p − 1)/2 이다."};
  });
  add("x3d", 3, "x", ["삼각비"], ["접은 도형의 합동", "피타고라스 정리", "일차방정식", "삼각비"], function(R){
    var t = pick(R, [[8, 6, 10], [4, 3, 5], [3, 4, 5], [6, 8, 10], [12, 5, 13], [5, 12, 13], [15, 8, 17], [12, 9, 15], [9, 12, 15], [12, 16, 20], [16, 12, 20]]), a = t[0], b = t[1], h = t[2], c = h - b, xn = a * a + c * c, xd = 2 * a;
    return {q: "AB = " + a + " cm, AD = " + h + " cm 인 직사각형 ABCD 모양의 종이를, 변 CD 위의 점 E 에 대하여 선분 AE 를 접는 선으로 하여 접었더니 꼭짓점 D 가 변 BC 위의 점 F 에 놓였다. 선분 DE 의 길이와 tan∠DAE 의 값을 구하시오.",
      a: "DE = " + frac(xn, xd) + " cm, tan∠DAE = " + frac(xn, xd * h),
      h: ["그림을 그리고 접어서 겹치는 변에 같은 표시를 해 보세요. AF = AD, FE = DE 예요.", "직각삼각형 ABF 에서 BF 를, 이어서 FC 를 구해요. DE = x 라 하면 직각삼각형 ECF 의 세 변을 모두 x 로 나타낼 수 있어요."],
      s: "AF = " + h + " 이므로 BF = " + b + ", FC = " + c + ". DE = FE = x, EC = " + a + " − x 에서 " + sup("x", 2) + " = " + sup("(" + a + " − x)", 2) + " + " + sup(c, 2) + " → x = " + frac(xn, xd) + ". ∠D = 90° 이므로 tan∠DAE = DE/AD = " + frac(xn, xd * h),
      w: "∠BAF 와 ∠CFE 의 크기가 같은 까닭을 설명해 보자.", wa: "∠AFE = 90° 이므로 ∠AFB + ∠CFE = 90°, 직각삼각형 ABF 에서 ∠AFB + ∠BAF = 90° 이다."};
  });
  add("x3e", 3, "x", ["다항식의 곱셈", "이차방정식"], ["이차방정식의 근", "곱셈공식의 변형"], function(R){
    var pl = R() < .5, k = pl ? ri(R, 3, 6) : ri(R, 1, 5), s2 = pl ? k * k - 2 : k * k + 2, s4 = s2 * s2 - 2, op = pl ? " + " : " − ";
    return {q: "이차방정식 " + sup("x", 2) + " − " + (k === 1 ? "" : k) + "x " + (pl ? "+" : "−") + " 1 = 0 의 한 근을 α 라 할 때, " + sup("α", 4) + " + 1/" + sup("α", 4) + " 의 값을 구하시오.", a: String(s4),
      h: ["α 를 직접 구하지 않아도 돼요. x = α 를 대입하고 양변을 α 로 나누어 보세요. (α 는 0이 아니에요.)", "α" + op + "1/α = " + k + " 의 양변을 제곱하면 " + sup("α", 2) + " + 1/" + sup("α", 2) + " 의 값이 나와요. 한 번 더 제곱해 보세요."],
      s: "α" + op + "1/α = " + k + ". 제곱하면 " + sup("α", 2) + " + 1/" + sup("α", 2) + " = " + k * k + (pl ? " − " : " + ") + "2 = " + s2 + ". 다시 제곱하면 " + sup("α", 4) + " + 1/" + sup("α", 4) + " = " + s2 * s2 + " − 2 = " + s4,
      w: "이차방정식의 다른 한 근을 α 로 놓아도 답이 같은 까닭을 설명해 보자.", wa: "α 가 어느 근이든 α" + op + "1/α = " + k + " 가 성립하고, 답은 이 식만으로 구해지기 때문이다."};
  });
  add("x3f", 3, "x", ["이차방정식"], ["이차방정식 활용", "움직이는 점", "해의 조건"], function(R){
    return tr(function(){ var t1 = ri(R, 2, 6), t2 = ri(R, t1 + 2, 12), a = t1 + t2, S0 = t1 * t2, b = ri(R, 2 * t1 + 1, 2 * t2 - 1); if(b === a) return null;
      return {q: "AB = " + a + " cm, BC = " + b + " cm 인 직사각형 ABCD 에서 점 P 는 A 를 출발하여 변 AB 를 따라 B 쪽으로 매초 1 cm 의 속력으로, 점 Q 는 B 를 출발하여 변 BC 를 따라 C 쪽으로 매초 2 cm 의 속력으로 동시에 움직인다. 어느 한 점이 변의 끝에 도착하면 두 점은 모두 멈춘다. △PBQ 의 넓이가 " + S0 + " cm² 가 되는 것은 출발한 지 몇 초 후인지 구하시오.", a: t1 + "초 후",
        h: ["t 초 후의 선분 PB 와 BQ 의 길이를 각각 t 로 나타내 보세요. P 는 B 에 가까워지고, Q 는 B 에서 멀어져요.", "이차방정식의 해가 두 개 나와도 모두 답인 것은 아니에요. 두 점이 언제 멈추는지 확인해 보세요."],
        s: "PB = " + a + " − t, BQ = 2t 이므로 ½ × 2t(" + a + " − t) = " + S0 + " → " + poly([1, -a, S0], "t") + " = 0 → (t − " + t1 + ")(t − " + t2 + ") = 0. Q 가 C 에 도착하는 때가 " + frac(b, 2) + "초 후이므로 t = " + t1,
        w: "이차방정식의 다른 한 근은 왜 답이 될 수 없는지 설명해 보자.", wa: "t = " + t2 + " 이면 BQ = " + 2 * t2 + " cm 로 BC = " + b + " cm 보다 길다. 두 점은 그 전에 이미 멈췄다."}; });
  });

  /* ───────── 중2 심화 ───────── */
  add("x2a", 2, "x", ["일차함수", "피타고라스"], ["대칭이동한 점", "일차함수의 식", "피타고라스 정리"], function(R){
    return tr(function(){ var t = pick(R, [[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17]]), y1 = ri(R, 1, t[1] - 1), y2 = t[1] - y1, x1 = ri(R, -3, 3), x2 = x1 + t[0]; if(y1 === y2) return null; var pn = x1 * t[1] + t[0] * y1;
      return {q: "두 점 A" + pt(x1, y1) + ", B" + pt(x2, y2) + " 와 x축 위를 움직이는 점 P 가 있다. AP + PB 의 값이 가장 작을 때의 점 P 의 좌표와 그때의 AP + PB 의 값을 구하시오.", a: "P(" + frac(pn, t[1]) + ", 0), 최솟값 " + t[2],
        h: ["A 와 B 가 x축을 사이에 두고 서로 반대쪽에 있다면 가장 짧은 길은 무엇일까요? A 를 x축 아래로 옮겨도 AP 의 길이가 그대로인 점을 찾아보세요.", "x축에 대하여 A 와 대칭인 점 A'" + pt(x1, -y1) + " 을 잡으면 AP = A'P 예요. A', P, B 가 한 직선 위에 있을 때가 가장 짧아요."],
        s: "A'" + pt(x1, -y1) + " 이라 하면 AP + PB = A'P + PB ≥ A'B. 가로 " + t[0] + ", 세로 " + t[1] + " 이므로 A'B = " + t[2] + ". 직선 A'B 의 기울기는 " + frac(t[1], t[0]) + " 이고 y = 0 일 때 x = " + frac(pn, t[1]),
        w: "점 P 가 다른 곳에 있으면 AP + PB 가 더 길어지는 까닭을 삼각형을 이용해 설명해 보자.", wa: "A', P, B 가 삼각형을 이루고, 삼각형의 두 변의 길이의 합은 나머지 한 변 A'B 보다 길다."}; });
  });
  add("x2b", 2, "x", ["연립방정식"], ["연립방정식", "약수", "해의 조건"], function(R){
    return tr(function(){ var D = pick(R, [12, 16, 18, 20, 24, 28, 30, 36]), B = ri(R, 4, 13), xs = DV(D).filter(function(v){ return v < B; }).reverse(); if(xs.length < 3 || xs.length > 6) return null; var ks = xs.map(function(v){ return D / v + 1; });
      return {q: "연립방정식 { kx + y = " + (D + B) + ", x + y = " + B + " } 의 해 x, y 가 모두 자연수가 되도록 하는 자연수 k 의 값을 모두 구하시오.", a: ks.join(", "),
        h: ["두 식을 변끼리 빼서 y 를 없애 보세요. x 와 k 사이에 어떤 관계가 생기나요?", "(k − 1)x = " + D + " 이므로 x 는 " + D + " 의 약수예요. y 도 자연수가 되려면 x 는 얼마보다 작아야 할까요?"],
        s: "빼면 (k − 1)x = " + D + ", y = " + B + " − x ≥ 1 이므로 x 는 " + B + " 보다 작은 " + D + " 의 약수. x = " + xs.join(", ") + " → k = " + ks.join(", "),
        w: "k = 1 이면 이 연립방정식의 해는 어떻게 될까? 두 직선의 위치 관계로 설명해 보자.", wa: "두 직선의 기울기가 같고 y절편이 달라 서로 평행하므로 만나지 않는다. 해가 없다."}; });
  });
  add("x2c", 2, "x", ["부등식"], ["일차부등식", "해의 개수", "미지수의 범위"], function(R){
    var q0 = ri(R, 1, 3), d = ri(R, 2, 4), c = ri(R, 1, 9), m = ri(R, 3, 7), lo = d * m - c, hi = d * (m + 1) - c;
    return {q: "일차부등식 " + (q0 + d) + "x − " + c + " ≤ " + (q0 === 1 ? "" : q0) + "x + a 를 만족하는 자연수 x 가 정확히 " + m + "개일 때, 상수 a 의 값의 범위를 구하시오.", a: sg(lo) + " ≤ a < " + sg(hi),
      h: ["먼저 a 를 숫자처럼 생각하고 x 에 대하여 풀어 보세요.", "자연수 해가 1부터 " + m + "까지예요. 수직선에 그려 보면 경계는 " + m + " 과 " + (m + 1) + " 사이 어디에 있어야 할까요? 양 끝은 직접 넣어서 확인해요."],
      s: d + "x ≤ a + " + c + " → x ≤ (a + " + c + ")/" + d + ". 자연수 해가 1, …, " + m + " 뿐이려면 " + m + " ≤ (a + " + c + ")/" + d + " < " + (m + 1) + " → " + sg(lo) + " ≤ a < " + sg(hi),
      w: "a 의 범위의 양 끝 중 한쪽에만 등호가 붙는 까닭을 설명해 보자.", wa: "a = " + sg(lo) + " 이면 x ≤ " + m + " 이라 " + m + "개로 맞지만, a = " + sg(hi) + " 이면 x ≤ " + (m + 1) + " 이라 " + (m + 1) + "개가 된다."};
  });
  add("x2d", 2, "x", ["삼각형·사각형", "닮음"], ["평행사변형의 성질", "도형의 닮음", "높이가 같은 삼각형의 넓이"], function(R){
    return tr(function(){ var m = ri(R, 1, 4), n = ri(R, 1, 4); if(gcd(m, n) !== 1) return null; var u = m + n, k = ri(R, 1, 3), S0 = 2 * (m + u) * u * k, abf = m * u * k, bef = m * m * k, ans = S0 / 2 - bef; if(S0 > 200) return null;
      return {q: "평행사변형 ABCD 의 변 BC 위에 BE : EC = " + m + " : " + n + " 인 점 E 를 잡고, 선분 AE 와 대각선 BD 의 교점을 F 라 하자. 평행사변형 ABCD 의 넓이가 " + S0 + " cm² 일 때, 사각형 FECD 의 넓이를 구하시오.", a: ans + " cm²",
        h: ["AD 와 BC 는 평행해요. 닮은 두 삼각형을 찾고 닮음비를 구해 보세요.", "△BEF ∽ △DAF 이고 닮음비는 " + m + " : " + u + " 예요. 사각형 FECD = △BCD − △BEF 로 생각해 보세요."],
        s: "AD = BC 이므로 BE : DA = " + m + " : " + u + " = BF : DF = EF : AF. △ABD = " + S0 / 2 + " 이므로 △ABF = " + S0 / 2 + " × " + frac(m, m + u) + " = " + abf + ", △BEF = " + abf + " × " + frac(m, u) + " = " + bef + ". △BCD − △BEF = " + S0 / 2 + " − " + bef + " = " + ans,
        w: "점 E 가 변 BC 를 따라 점 C 에 가까워지면 점 F 는 대각선 BD 의 어느 점에 가까워질까? 까닭도 써 보자.", wa: "BD 의 중점. E 가 C 에 오면 AE 는 대각선 AC 가 되고, 평행사변형의 두 대각선은 서로를 이등분한다."}; });
  });
  add("x2e", 2, "x", ["일차함수", "확률"], ["일차함수의 그래프", "삼각형의 넓이", "약수", "확률"], function(R){
    var N = pick(R, [4, 6, 8, 10, 12, 18]), K = N * N / 2, c = 0, L = []; for(var a = 1; a <= 6; a++) for(var b = 1; b <= 6; b++) if(K % (a * b) === 0) c++;
    DV(K).forEach(function(d){ for(var a = 1; a <= 6; a++) if(d % a === 0 && d / a <= 6){ L.push(d); break; } });
    return {q: "한 개의 주사위를 두 번 던져 첫 번째에 나온 눈의 수를 a, 두 번째에 나온 눈의 수를 b 라 하자. 직선 ax + by = " + N + " 와 x축, y축으로 둘러싸인 삼각형의 넓이가 자연수가 될 확률을 구하시오.", a: frac(c, 36),
      h: ["직선이 x축, y축과 만나는 점을 a, b 로 나타내고 넓이를 식으로 써 보세요.", "넓이 = " + K + "/(ab) 예요. ab 가 " + K + " 의 약수가 되는 (a, b) 를 표로 빠짐없이 세어 보세요."],
      s: "x절편 " + N + "/a, y절편 " + N + "/b 이므로 넓이 = ½ × " + N + "/a × " + N + "/b = " + K + "/(ab). ab 가 " + K + " 의 약수(주사위로 만들 수 있는 것은 " + L.join(", ") + ")인 경우는 " + c + "가지 → " + frac(c, 36),
      w: "a 와 b 의 값을 서로 바꾸어도 삼각형의 넓이가 같은 까닭을 설명해 보자.", wa: "넓이 " + K + "/(ab) 는 두 수의 곱에만 달려 있다. 그래프로 보면 x절편과 y절편이 서로 바뀐 합동인 삼각형이다."};
  });
  add("x2f", 2, "x", ["순환소수"], ["순환소수", "규칙 찾기", "나눗셈의 나머지"], function(R){
    var D = pick(R, [7, 13, 27, 37, 41]), k = ri(R, 1, D - 1), N = ri(R, 50, 100), g = gcd(k, D); if(g > 1){ k = 1; }
    var ds = "", r = k; do{ r *= 10; ds += Math.floor(r / D); r %= D; } while(r !== k); var p = ds.length, sum = function(s){ return s.split("").reduce(function(a, c){ return a + +c; }, 0); }, full = Math.floor(N / p), re = N % p, one = sum(ds), dg = ds[(N - 1) % p], tot = full * one + sum(ds.slice(0, re));
    return {q: "분수 " + k + "/" + D + " 를 소수로 나타낼 때, 소수점 아래 " + N + "번째 자리의 숫자와 소수점 아래 첫째 자리부터 " + N + "번째 자리까지의 모든 숫자의 합을 구하시오.", a: N + "번째 자리의 숫자 " + dg + ", 합 " + tot,
      h: ["직접 나누어 순환마디를 찾아보세요. 숫자가 몇 개씩 되풀이되나요?", "순환마디의 숫자가 " + p + "개예요. " + N + " 을 " + p + " 로 나눈 몫은 순환마디가 몇 번 되풀이되는지를, 나머지는 그다음 몇 개가 더 있는지를 알려 줘요."],
      s: "순환마디 " + ds + " (숫자 " + p + "개, 합 " + one + "). " + N + " = " + p + " × " + full + (re ? " + " + re : "") + " 이므로 " + N + "번째 숫자는 순환마디의 앞에서 " + (re || p) + "번째 숫자 " + dg + ". 합 = " + one + " × " + full + (re ? " + " + (re > 1 ? "(" + ds.slice(0, re).split("").join(" + ") + ")" : dg) : "") + " = " + tot,
      w: D + " 로 나눌 때 나누어떨어지지 않으면 반드시 숫자가 되풀이되는 까닭을 ‘나머지’를 이용해 설명해 보자.", wa: "나머지는 1부터 " + (D - 1) + "까지의 수뿐이라 언젠가 같은 나머지가 다시 나오고, 그때부터 같은 나눗셈이 되풀이된다."};
  });

  /* ───────── 중1 심화 ───────── */
  add("x1a", 1, "x", ["소인수분해"], ["소인수분해", "약수의 개수", "경우 나누기"], function(R){
    var t = pick(R, [[6, 50], [6, 60], [6, 70], [6, 80], [6, 100], [8, 60], [8, 70], [8, 80], [8, 100]]), m = t[0], N = t[1], L = []; for(var i = 1; i <= N; i++) if(DV(i).length === m) L.push(i);
    return {q: N + " 이하의 자연수 중에서 약수의 개수가 " + m + "개인 수를 모두 구하고, 모두 몇 개인지 쓰시오.", a: L.join(", ") + " → " + L.length + "개",
      h: ["약수의 개수는 소인수의 지수에 1을 더한 수들의 곱이에요. 곱해서 " + m + " 이 되는 경우를 모두 나누어 보세요.", m === 6 ? "6 = 6 × 1 = 3 × 2 이므로 " + sup("p", 5) + " 꼴이거나 " + sup("p", 2) + " × q 꼴이에요. (p, q 는 서로 다른 소수)" : "8 = 8 × 1 = 4 × 2 = 2 × 2 × 2 이므로 " + sup("p", 7) + ", " + sup("p", 3) + " × q, p × q × r 꼴이에요. (p, q, r 는 서로 다른 소수)"],
      s: (m === 6 ? sup("p", 5) + " 꼴과 " + sup("p", 2) + " × q 꼴" : sup("p", 7) + " 꼴(" + N + " 이하에는 없음), " + sup("p", 3) + " × q 꼴, p × q × r 꼴") + "을 차례로 찾는다: " + L.map(function(n){ return n + " = " + fact(n); }).join(", "),
      w: "약수의 개수가 홀수인 자연수는 어떤 특징이 있을까? 까닭도 써 보자.", wa: "어떤 자연수의 제곱인 수이다. 약수는 곱해서 그 수가 되는 것끼리 둘씩 짝을 짓는데, 제곱인 수만 자기 자신과 짝이 되는 약수가 하나 있다."};
  });
  add("x1b", 1, "x", ["소인수분해", "문자와 식"], ["문자와 식", "약수", "규칙 찾기"], function(R){
    var N = pick(R, [15, 18, 21, 27, 30, 33, 35, 39, 42, 45, 50, 54, 60, 63, 70, 75, 81, 90]), W = [];
    for(var k = 2; k * (k + 1) / 2 <= N; k++){ var a2 = N - k * (k - 1) / 2; if(a2 % k === 0) W.push([a2 / k, a2 / k + k - 1, k]); }
    return {q: N + " 을 연속하는 두 개 이상의 자연수의 합으로 나타내는 방법을 모두 찾으시오. (예: 9 = 4 + 5 = 2 + 3 + 4)", a: W.map(function(w){ return w[2] === 2 ? w[0] + " + " + w[1] : w[2] === 3 ? w[0] + " + " + (w[0] + 1) + " + " + w[1] : w[0] + " + " + (w[0] + 1) + " + … + " + w[1]; }).join(", ") + " → " + W.length + "가지",
      h: ["연속하는 자연수의 개수를 2개, 3개, 4개, …로 나누어 생각해 보세요. 가장 작은 수를 a 라 하면 합은 어떤 식이 되나요?", "k개이면 합은 k × (가장 작은 수 + 가장 큰 수) ÷ 2 예요. 그래서 k 와 (가장 작은 수 + 가장 큰 수)는 곱해서 " + 2 * N + " 이 되는 두 수예요."],
      s: "가장 작은 수를 a 라 하고 개수를 늘려 가며 확인한다. " + W.map(function(w){ return w[2] + "개일 때 " + w[2] + "a + " + w[2] * (w[2] - 1) / 2 + " = " + N + " → a = " + w[0]; }).join(", ") + ". 다른 개수일 때는 a 가 자연수가 되지 않는다.",
      w: "16 은 연속하는 두 개 이상의 자연수의 합으로 나타낼 수 있을까? 까닭도 써 보자.", wa: "나타낼 수 없다. 개수와 (가장 작은 수 + 가장 큰 수)는 하나가 짝수이면 다른 하나는 홀수인데, 곱이 32 이고 둘 다 1보다 큰 짝 중에는 홀수가 없다."};
  });
  add("x1c", 1, "x", ["일차방정식"], ["일차방정식 활용", "각의 크기", "시계"], function(R){
    var op = R() < .4, h = op ? pick(R, [1, 2, 3, 4, 7, 8, 9, 10]) : ri(R, 1, 10), up = op ? (h < 6 ? 180 : -180) : 0, num = 60 * h + 2 * up;
    return {q: h + "시와 " + (h + 1) + "시 사이에 시계의 시침과 분침이 " + (op ? "서로 반대 방향으로 일직선을 이루는" : "완전히 겹치는") + " 시각은 " + h + "시 몇 분인지 구하시오. (분은 분수로 나타낸다.)", a: h + "시 " + frac(num, 11) + "분",
      h: ["1분 동안 시침과 분침은 각각 몇 도씩 움직일까요? 시침도 조금씩 움직인다는 점을 잊지 마세요.", h + "시 x 분에 12시 방향에서 잰 각은 시침이 " + 30 * h + " + 0.5x (도), 분침이 6x (도)예요." + (op ? " 두 각의 차가 180도가 되어야 해요." : " 두 각이 같아야 해요.")],
      s: (op ? (h < 6 ? "6x = " + 30 * h + " + 0.5x + 180" : "6x + 180 = " + 30 * h + " + 0.5x") : "6x = " + 30 * h + " + 0.5x") + " → 5.5x = " + (30 * h + up) + " → x = " + frac(num, 11),
      w: "낮 12시부터 밤 12시가 되기 바로 전까지 시침과 분침은 모두 몇 번 겹칠까? (낮 12시도 센다.)", wa: "11번. 12시간 동안 분침은 12바퀴, 시침은 1바퀴를 돌아 분침이 시침을 11번 따라잡는다. (11시와 12시 사이에는 겹치지 않는다.)"};
  });
  add("x1d", 1, "x", ["소인수분해", "좌표·그래프"], ["반비례", "약수", "좌표평면"], function(R){
    var K = pick(R, [12, 15, 18, 20, 24, 28, 30, 32, 40, 42, 45, 48, 54, 56, 60]), D = DV(K), b = D.filter(function(a){ return a * a <= K; }).pop();
    return {q: "반비례 관계 y = " + K + "/x 의 그래프 위의 점 중에서 x좌표와 y좌표가 모두 정수인 점은 몇 개인지 구하시오. 또, 이 중 제1사분면 위의 점 P 에서 x축, y축에 내린 수선의 발을 각각 A, B 라 할 때, 직사각형 OAPB 의 둘레의 길이가 가장 작은 값을 구하시오. (O 는 원점)", a: 2 * D.length + "개, 둘레 " + 2 * (b + K / b),
      h: ["x × y = " + K + " 이에요. 양의 정수뿐 아니라 음의 정수도 생각해 보세요.", "제1사분면에서 직사각형의 가로와 세로는 곱이 " + K + " 인 두 자연수예요. 짝을 모두 써 놓고 둘레를 비교해 보세요."],
      s: K + " 의 약수가 " + D.length + "개이므로 제1사분면에 " + D.length + "개, 제3사분면에 " + D.length + "개로 모두 " + 2 * D.length + "개. 둘레는 가로와 세로의 차가 가장 작은 " + b + " 과 " + K / b + " 일 때 2 × (" + b + " + " + K / b + ") = " + 2 * (b + K / b),
      w: "점 P 가 그래프를 따라 움직여도 직사각형 OAPB 의 넓이가 변하지 않는 까닭을 써 보자.", wa: "넓이 = (x좌표) × (y좌표) 이고, 그래프 위의 점은 언제나 xy = " + K + " 이다."};
  });
  add("x1e", 1, "x", ["평면도형"], ["정다각형의 내각", "한 점에 모인 각", "이등변삼각형"], function(R){
    var t = pick(R, [[4, 5], [4, 6], [4, 8], [4, 9], [4, 10], [4, 12], [5, 6], [5, 9], [5, 10], [6, 9], [6, 10], [6, 12]]), a = t[0], b = t[1], ia = 180 - 360 / a, ib = 180 - 360 / b, th = 360 - ia - ib, z = (180 - th) / 2, n = 360 / (180 - th), ok = n === Math.floor(n), nm = function(k){ return k === 4 ? "정사각형" : ({5: "정오각형", 6: "정육각형", 8: "정팔각형", 9: "정구각형", 10: "정십각형", 12: "정십이각형"})[k]; };
    return {q: "한 변의 길이가 같은 " + nm(a) + "과 " + nm(b) + "이 변 AB 를 함께 쓰며 서로 바깥쪽에 붙어 있다. 꼭짓점 A 에서 만나는 다른 변을 " + nm(a) + "에서는 AC, " + nm(b) + "에서는 AD 라 할 때, ∠ACD 의 크기를 구하시오.", a: z + "°",
      h: ["그림을 그려 보세요. 점 A 에는 두 정다각형의 내각과 ∠CAD 가 모여 360°를 이뤄요.", "두 정다각형의 한 변의 길이가 같으니 AC = AD 예요. △ACD 는 어떤 삼각형일까요?"],
      s: "내각은 각각 " + ia + "°, " + ib + "° 이므로 ∠CAD = 360° − " + ia + "° − " + ib + "° = " + th + "°. AC = AD 이므로 ∠ACD = (180° − " + th + "°) ÷ 2 = " + z + "°",
      w: "∠CAD 자리에 다른 정다각형 하나를 끼워 점 A 둘레를 빈틈없이 채울 수 있을까? 있다면 어떤 정다각형인지, 없다면 까닭을 써 보자.", wa: ok ? "있다. 한 내각이 " + th + "° 이면 한 외각이 " + (180 - th) + "° 이고 360 ÷ " + (180 - th) + " = " + n + " 이므로 정" + n + "각형이다." : "없다. 한 내각이 " + th + "° 이면 한 외각이 " + (180 - th) + "° 인데 360 은 " + (180 - th) + " 로 나누어떨어지지 않는다."};
  });
  add("x1f", 1, "x", ["원·부채꼴"], ["부채꼴의 넓이", "움직이는 범위", "나누어 생각하기"], function(R){
    return tr(function(){ var a = ri(R, 2, 6), b = ri(R, a + 1, 10), L = ri(R, b + 1, a + b), q4 = 3 * L * L + (L - a) * (L - a) + (L - b) * (L - b); if(q4 % 4) return null;
      return {q: "가로의 길이가 " + b + " m, 세로의 길이가 " + a + " m 인 직사각형 모양의 창고가 넓은 풀밭 한가운데에 있다. 창고의 한 꼭짓점의 바깥쪽에 길이가 " + L + " m 인 끈으로 양 한 마리를 묶어 놓았다. 양이 움직일 수 있는 풀밭의 최대 넓이를 구하시오. (단, 끈의 매듭과 양의 크기는 생각하지 않고, 양은 창고 안으로 들어갈 수 없다.)", a: q4 / 4 + "π m²",
        h: ["위에서 내려다본 그림을 그려 보세요. 끈이 창고 벽에 걸리지 않는 동안 양은 원의 몇 분의 몇만큼 돌 수 있나요?", "끈이 창고의 모퉁이에 걸리면 그 꼭짓점이 새 중심이 되고, 반지름은 벽의 길이만큼 짧아져요. 모두 세 부채꼴이에요."],
        s: "반지름 " + L + " m, 중심각 270° 인 부채꼴과 반지름이 각각 " + (L - b) + " m, " + (L - a) + " m 이고 중심각이 90° 인 두 부채꼴의 넓이의 합: π × " + L * L + " × ¾ + π × " + (L - b) * (L - b) + " × ¼ + π × " + (L - a) * (L - a) + " × ¼ = " + q4 / 4 + "π",
        w: "끈의 길이가 " + (a + b) + " m 보다 길어지면 같은 방법으로 구할 수 없는 까닭을 써 보자.", wa: "작은 두 부채꼴이 창고 뒤쪽에서 겹치므로, 그냥 더하면 겹친 부분을 두 번 세게 된다."}; });
  });

  var BY = {}; T.forEach(function(t){ BY[t.id] = t; });
  function type(id){ return BY[id] || null; }
  /* 숫자 뒤 조사 바로잡기: 읽는 소리의 끝 받침으로 고름 ("48 를" → "48 을") */
  var JP = {"을": "을를", "를": "을를", "이": "이가", "가": "이가", "은": "은는", "는": "은는", "과": "과와", "와": "과와"};
  function josa(h){
    if(!h) return h;
    return String(h).replace(/(\d)(\)?)( ?)(을|를|이|가|은|는|과|와|으로|로)(?=[ ,.)]|$)/g, function(all, d, c, sp, j){
      var b = "013678".indexOf(d) >= 0;
      if(j === "으로" || j === "로") return d + c + sp + (b && d !== "1" && d !== "7" && d !== "8" ? "으로" : "로");
      return d + c + sp + JP[j].charAt(b ? 0 : 1);
    });
  }
  /* 문항 하나: 틀 id + 씨앗 */
  function make(id, seed){
    var t = BY[id]; if(!t) return null; var o = t.f(rng("mc|" + id + "|" + seed));
    ["q", "s", "w", "wa", "nt"].forEach(function(k){ if(o[k]) o[k] = josa(o[k]); });
    if(o.h) o.h = o.h.map(josa);
    if(o.parts) o.parts.forEach(function(p){ p.q = josa(p.q); p.s = josa(p.s); p.t = tx(p.a); });
    o.id = id; o.g = t.g; o.lv = t.lv; o.c = t.c; o.un = t.un; o.t = tx(o.a || "");
    return o;
  }
  /* 학습지: g 학년, ui 단원 번호(-1 = 학년 전체), nb 기초 수, nd 기본 수, seed, nx 심화 수 → {basic, deep(기본), top(심화), low(앞 학년·되풀이 틀로 채운 수)}
     old = true: v2.215 까지 인쇄한 학습지의 QR (모자라면 같은 학년 아무 틀로 채우던 방식 그대로 — 고치지 말 것) */
  function sheet(g, ui, nb, nd, seed, nx, old){
    var R = rng("mcs|" + g + "|" + ui + "|" + seed), U = MG.units(g), un = ui >= 0 && U[ui] ? U[ui].k : null, idx = {}, low = 0;
    U.forEach(function(u, i){ idx[u.k] = i; });
    function shuf(R, a){ for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(R() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
    function draw(R, lv, n){
      var all = T.filter(function(t){ return t.g === g && t.lv === lv; }), can = un == null ? all : all.filter(function(t){ return t.un.every(function(k){ return idx[k] <= ui; }); });
      var P = old && !can.length ? all : can;
      /* 단원 중심 틀을 먼저 → 앞 단원 틀 */
      var head = P.filter(function(t){ return un != null && t.un.indexOf(un) >= 0; }), tail = P.filter(function(t){ return head.indexOf(t) < 0; });
      var order = shuf(R, head.slice()).concat(shuf(R, tail)), own = order.length;
      if(old){ if(order.length < n) order = order.concat(shuf(R, all.filter(function(t){ return order.indexOf(t) < 0; }))); own = 99; }
      else if(own < n){   /* 아직 안 배운 단원은 넣지 않음: 앞 학년 틀 → 그래도 모자라면 같은 틀을 다른 숫자로 */
        for(var pg = g - 1; pg >= 1; pg--) order = order.concat(shuf(R, T.filter(function(t){ return t.g === pg && t.lv === lv; })));
        if(own) for(var k = 0; k < 12; k++) order = order.concat(order.slice(0, own));
      }
      var seen = {}, out = [];
      for(var i = 0; i < order.length && out.length < n; i++){
        var o = make(order[i].id, seed + "|" + i), key = o.q + (o.parts || []).map(function(p){ return p.q; }).join("");
        if(!seen[key]){ seen[key] = 1; if(i >= own) low++; out.push(o); }
      }
      return out;
    }
    /* 단계마다 난수를 따로 → 같은 숫자 번호면 구성을 바꿔도(기초+기본 ↔ 기본+심화) 기본 문제가 그대로 */
    function rs(lv){ return old ? R : rng("mc" + lv + "|" + g + "|" + ui + "|" + seed); }
    return {basic: draw(rs("b"), "b", nb), deep: draw(rs("d"), "d", nd), top: nx ? draw(rs("x"), "x", nx) : [], low: low};
  }
  return {T: T, type: type, make: make, sheet: sheet, tx: tx, josa: josa};
})();
