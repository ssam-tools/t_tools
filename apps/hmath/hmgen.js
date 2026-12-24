/* 🔢 고1 수학 미리 보기 · 숫자 바꿔 연습 — 소단원마다 유형 3~4개, 누를 때마다 새 숫자로 문제를 만듭니다.
   HMGEN["c1.poly.op"] = [{n:"유형 이름", f(R) → {p 문제, a 정답, w [틀린 보기 후보], s [풀이], z 검사용 식}}]  · R(a, b): a~b 정수
   HMGEN.make(열쇠, 번호, 씨앗) → {n, p, ch 보기 4개, ok, s, z}  같은 씨앗이면 같은 문제.
   검사: node tools/verify/dump_hmgen.js … && check_hmgen.py (sympy로 따로 다시 풂). 적는 법은 study0.js. jidangmath가 Claude와 함께 제작 */
(function(){
  "use strict";
  function m(v){ return String(v).replace("-", "−"); }
  /* 수 뒤의 토씨: 읽을 때 받침이 있으면(0·1·3·6·7·8) 을·과, 로 앞은 0·3·6만 으로 */
  function jo(v, a, b){ return "013678".indexOf(String(v).slice(-1)) >= 0 ? a : b; }
  function eul(v){ return m(v) + jo(v, " 을", " 를"); }
  function ro(v){ return m(v) + ("036".indexOf(String(v).slice(-1)) >= 0 ? " 으로" : " 로"); }
  function xro(a){ return xa(-a) + ro(a).replace(m(a), ""); }
  function pr(v){ return v < 0 ? "(" + m(v) + ")" : String(v); }
  function sg(v){ return v < 0 ? "− " + -v : "+ " + v; }
  function xa(a){ return "x " + sg(a); }                       /* x + a */
  /* 계수 → 식 (높은 차수부터) */
  function P(c, v){ v = v || "x"; var n = c.length - 1, h = ""; c.forEach(function(k, i){ if(!k) return; var d = n - i, t = d ? v + (d > 1 ? "^" + d : "") : "", b = Math.abs(k), u = (b === 1 && d ? "" : b) + t; h += h ? (k < 0 ? " − " : " + ") + u : (k < 0 ? "−" : "") + u; }); return h || "0"; }
  function E(c){ var n = c.length - 1; return "(" + c.map(function(k, i){ return "(" + k + ")*x**" + (n - i); }).join("+") + ")"; }   /* 검사용 */
  function mul(p, q){ var r = []; p.forEach(function(a, i){ q.forEach(function(b, j){ r[i + j] = (r[i + j] || 0) + a * b; }); }); return r; }
  function at(c, x){ return c.reduce(function(s, k){ return s * x + k; }, 0); }
  function syn(c, a){ var r = [c[0]], i; for(i = 1; i < c.length; i++) r.push(c[i] + r[i - 1] * a); return {q: r.slice(0, -1), r: r[r.length - 1]}; }
  function nz(R, a, b){ var v; do v = R(a, b); while(!v); return v; }
  function two(R, a, b){ var p = nz(R, a, b), q; do q = nz(R, a, b); while(q === p); return p < q ? [p, q] : [q, p]; }
  function fact(n){ return n < 2 ? 1 : n * fact(n - 1); }
  function nPr(n, r){ return fact(n) / fact(n - r); }
  function nCr(n, r){ return nPr(n, r) / fact(r); }
  function nums(a, more){ return more.concat([a + 1, a - 1, a + 2, a - 2, a + 3]).map(m); }
  function cn(a, b){ var t = Math.abs(b) === 1 ? "i" : Math.abs(b) + "i"; return !b ? m(a) : !a ? (b < 0 ? "−" : "") + t : m(a) + (b < 0 ? " − " : " + ") + t; }
  function M(A){ return "[[" + A.map(function(r){ return r.map(m).join(" "); }).join(";") + "]]"; }
  function ME(A){ return "Matrix(" + JSON.stringify(A) + ")"; }
  function mm(A, B){ return A.map(function(r){ return B[0].map(function(_, j){ return r.reduce(function(s, v, k){ return s + v * B[k][j]; }, 0); }); }); }
  function rm(R, a, b){ return [[R(a, b), R(a, b)], [R(a, b), R(a, b)]]; }
  function rootsT(a){ return a.map(function(v){ return "x = " + m(v); }).join(" 또는 "); }

  function pt(a, b){ return "(" + m(a) + ", " + m(b) + ")"; }
  function rt(n){ var a = 1, k; for(k = 2; k * k <= n; k++) while(n % (k * k) === 0){ n /= k * k; a *= k; } return n === 1 ? String(a) : (a > 1 ? a : "") + "√{" + n + "}"; }   /* √n 간단히 */
  function srt(L){ return L.slice().sort(function(a, b){ return a - b; }); }
  function St(L){ return L.length ? "{" + srt(L).join(", ") + "}" : "∅"; }
  function zs(t){ return t.replace(/ [+−] 0(?=\D|$)/g, ""); }                       /* '+ 0' 지우기 */

  var G = {
    "c1.poly.op": [
      {n: "전개하기", f: function(R){ var a = nz(R, -4, 4), b = nz(R, -4, 4), c = nz(R, -5, 5), r = mul([1, a], [1, b, c]);
        return {p: "(" + xa(a) + ")(" + P([1, b, c]) + ") 을 전개하세요.", a: P(r), w: [P([1, a + b, c - a * b, a * c]), P([1, b - a, a * b + c, a * c]), P([1, a + b, a * b + c, -a * c]), P([1, a + b, c, a * c]), P([1, a + b + 1, a * b + c, a * c])],
          s: ["x를 곱하면 " + P([1, b, c, 0]), eul(a) + " 곱하면 " + P([a, a * b, a * c]), "동류항끼리 더해요"], z: "expand((x+(" + a + "))*" + E([1, b, c]) + ")"}; }},
      {n: "곱셈공식의 변형", f: function(R){ var s = nz(R, -6, 6), p = nz(R, -6, 6), c = R(0, 1), A = c ? s * s * s - 3 * p * s : s * s - 2 * p;
        return {p: "x + y = " + m(s) + ", xy = " + m(p) + " 일 때, " + (c ? "x^3 + y^3" : "x^2 + y^2") + " 의 값을 구하세요.", a: m(A), w: nums(A, c ? [s * s * s, s * s * s + 3 * p * s, s * s * s - 3 * p] : [s * s, s * s + 2 * p, s * s - p]),
          s: c ? ["x^3 + y^3 = (x + y)^3 − 3xy(x + y)", pr(s) + "^3 − 3 × " + pr(p) + " × " + pr(s) + " = " + m(A)] : ["x^2 + y^2 = (x + y)^2 − 2xy", pr(s) + "^2 − 2 × " + pr(p) + " = " + m(A)],
          z: "simplify(sum(r**" + (c ? 3 : 2) + " for r in solve(x**2-(" + s + ")*x+(" + p + "),x)))*(2 if (" + s + ")**2==4*(" + p + ") else 1)"}; }},
      {n: "다항식의 나눗셈", f: function(R){ var a = nz(R, -3, 3), q = [R(1, 2), R(-3, 3), nz(R, -4, 4)], r = nz(R, -6, 6), f = mul([1, -a], q); f[3] += r;
        function t(Q, k){ return "몫 " + P(Q) + ", 나머지 " + m(k); }
        return {p: "(" + P(f) + ") ÷ (" + xa(-a) + ") 의 몫과 나머지를 구하세요.", a: t(q, r), w: [t(q, -r), t([q[0], q[1], -q[2]], r), t([q[0], q[1] + 1, q[2]], r), t([q[0], q[1], q[2] + 1], r + 1)],
          s: ["계수는 " + f.map(m).join(", ") + " · 왼쪽에 " + eul(a) + " 두고 조립제법을 써요", "아래 줄은 " + q.concat([r]).map(m).join(", ") + " → 맨 끝이 나머지예요"], z: "[quo(" + E(f) + ",x-(" + a + "),x),rem(" + E(f) + ",x-(" + a + "),x)]", o: 1}; }}
    ],
    "c1.poly.rem": [
      {n: "나머지 구하기", f: function(R){ var a = nz(R, -3, 3), f = [R(1, 2), R(-3, 3), R(-5, 5), nz(R, -6, 6)], A = at(f, a);
        return {p: P(f) + jo(f[3], " 을 ", " 를 ") + xro(a) + " 나눈 나머지를 구하세요.", a: m(A), w: nums(A, [at(f, -a), f[3], -A]), s: [xa(-a) + " = 0 이 되는 x = " + eul(a) + " 넣어요", "값을 계산하면 " + m(A)], z: "rem(" + E(f) + ",x-(" + a + "),x)"}; }},
      {n: "나누어떨어질 조건", f: function(R){ var a = nz(R, -3, 3), k = nz(R, -6, 6), c = -(a * a * a + k * a); if(!c){ k += k > 0 ? 1 : -1; c = -(a * a * a + k * a); }
        return {p: "x^3 + kx " + sg(c) + jo(c, " 이 ", " 가 ") + xro(a) + " 나누어떨어질 때, k의 값을 구하세요.", a: m(k), w: nums(k, [-k, c, k + a]), s: ["x = " + eul(a) + " 넣으면 0이에요", P([a, a * a * a], "k").replace(/ [+−] \d+$/, "") + " " + sg(a * a * a) + " " + sg(c) + " = 0", "k = " + m(k)], z: "solve(rem(x**3+k*x+(" + c + "),x-(" + a + "),x),k)[0]"}; }},
      {n: "항등식의 계수", f: function(R){ var r = nz(R, -3, 3), a = nz(R, -5, 5), b = nz(R, -6, 6), f = [1, a - r, b - a * r]; function t(u, v){ return "a = " + m(u) + ", b = " + m(v); }
        return {p: P(f) + " = (" + xa(-r) + ")(x + a) + b 가 x에 대한 항등식일 때, a, b의 값을 구하세요.", a: t(a, b), w: [t(-a, b), t(a, -b), t(a + r, b), t(b, a), t(a + 1, b), t(a, b + 1)], s: ["x = " + eul(r) + " 넣으면 b = " + m(b), "x의 계수를 비교하면 a " + sg(-r) + " = " + m(a - r) + " → a = " + m(a)], z: "und(" + E(f) + "-((x-(" + r + "))*(x+a)+b),[a,b])", o: 1}; }}
    ],
    "c1.poly.fac": [
      {n: "세제곱 공식", f: function(R){ var k = R(1, 3), b = R(1, 5), s = R(0, 1) ? 1 : -1; if(k === b) b++; if(k > 1 && b % k === 0) b++;
        function t(u, v, w){ return "(" + P([k, u]) + ")(" + P([k * k, v, w]) + ")"; }
        return {p: P([k * k * k, 0, 0, s * b * b * b]) + jo(b * b * b, " 을", " 를") + " 인수분해하세요.", a: t(s * b, -s * k * b, b * b), w: [t(s * b, s * k * b, b * b), t(-s * b, s * k * b, b * b), t(s * b, -2 * s * k * b, b * b)], s: ["(" + P([k, 0]) + ")^3 " + (s > 0 ? "+" : "−") + " " + b + "^3 으로 봐요", "앞 괄호의 부호와 가운데 부호가 반대예요"], z: "factor(" + E([k * k * k, 0, 0, s * b * b * b]) + ")"}; }},
      {n: "x^4 과 x^2 만 있는 식", f: function(R){ var q = two(R, 1, 5), a = q[0], b = q[1]; function t(u, v){ return "(x + " + u + ")(x − " + u + ")(x + " + v + ")(x − " + v + ")"; }
        return {p: P([1, 0, -(a * a + b * b), 0, a * a * b * b]) + jo(a * a * b * b, " 을", " 를") + " 인수분해하세요.", a: t(a, b), w: ["(x^2 + " + a * a + ")(x^2 + " + b * b + ")", "(x + " + a + ")^2(x − " + b + ")^2", "(x^2 + " + a * a + ")(x^2 − " + b * b + ")", t(a, b + 1)], s: ["x^2 = t → t^2 − " + (a * a + b * b) + "t + " + a * a * b * b + " = (t − " + a * a + ")(t − " + b * b + ")", "x^2 − " + a * a + jo(a * a, " 과", " 와") + " x^2 − " + b * b + jo(b * b, " 을", " 를") + " 각각 합차로 쪼개요"], z: "factor(" + E([1, 0, -(a * a + b * b), 0, a * a * b * b]) + ")"}; }},
      {n: "삼차식의 인수분해", f: function(R){ var a = R(0, 1) ? 1 : -1, q; do q = two(R, -4, 4); while(q[0] === a || q[1] === a); var f = mul(mul([1, -a], [1, -q[0]]), [1, -q[1]]); function t(u, v, w){ return "(" + xa(-u) + ")(" + xa(-v) + ")(" + xa(-w) + ")"; }
        return {p: P(f) + jo(f[3], " 을", " 를") + " 인수분해하세요.", a: t(a, q[0], q[1]), w: [t(-a, -q[0], -q[1]), t(a, -q[0], q[1]), t(a, q[0], -q[1]), t(-a, q[0], q[1]), t(a, q[0], q[1] + 1), t(a, q[0] - 1, q[1])], s: ["x = " + eul(a) + " 넣으면 0이니까 " + xa(-a) + jo(a, " 이", " 가") + " 인수예요", "조립제법으로 나누면 몫은 " + P(syn(f, a).q), "이차식을 한 번 더 인수분해해요"], z: "factor(" + E(f) + ")"}; }}
    ],
    "c1.eq.cx": [
      {n: "복소수의 곱셈", f: function(R){ var a = nz(R, -4, 4), b = nz(R, -4, 4), c = nz(R, -4, 4), d; do d = nz(R, -4, 4); while(a * d + b * c === 0); var u = a * c - b * d, v = a * d + b * c;
        return {p: "(" + cn(a, b) + ")(" + cn(c, d) + ") 를 계산하세요.", a: cn(u, v), w: [cn(a * c + b * d, v), cn(u, a * d - b * c), cn(a * c, b * d), cn(u, -v), cn(-u, v), cn(u + 1, v)], s: ["전개하면 " + m(a * c) + " " + sg(v) + "i " + sg(b * d) + "i^2", "i^2 = −1 이니까 실수부분은 " + m(a * c) + " " + sg(-b * d) + " = " + m(u)], z: "expand((" + a + "+(" + b + ")*I)*(" + c + "+(" + d + ")*I))"}; }},
      {n: "i의 거듭제곱", f: function(R){ var n = R(5, 60), V = ["1", "i", "−1", "−i"], r = n % 4; return {p: "i^{" + n + "} 의 값을 구하세요.", a: V[r], w: V.filter(function(v, j){ return j !== r; }), s: ["네 번마다 되풀이돼요. " + n + " = 4 × " + Math.floor(n / 4) + " + " + r, "i^" + r + " = " + V[r]], z: "I**" + n}; }},
      {n: "근과 계수의 관계", f: function(R){ var s = nz(R, -6, 6), p = nz(R, -6, 6), A = s * s - 2 * p; if(s * s === 4 * p) p = -p, A = s * s - 2 * p;
        return {p: "이차방정식 " + P([1, -s, p]) + " = 0 의 두 근을 α, β라고 할 때, α^2 + β^2 의 값을 구하세요.", a: m(A), w: nums(A, [s * s, s * s + 2 * p, s * s - p]), s: ["α + β = " + m(s) + ", αβ = " + m(p), "(α + β)^2 − 2αβ = " + s * s + " " + sg(-2 * p) + " = " + m(A)], z: "simplify(sum(r**2 for r in root(" + E([1, -s, p]) + ")))"}; }},
      {n: "중근을 가질 조건", f: function(R){ var b = nz(R, -7, 7), A = b * b; return {p: "이차방정식 x^2 " + (b < 0 ? "− " : "+ ") + 2 * Math.abs(b) + "x + k = 0 이 중근을 가질 때, k의 값을 구하세요.", a: m(A), w: nums(A, [2 * Math.abs(b), 4 * A, -A]), s: ["{{D|4}} = " + pr(b) + "^2 − k = 0", "k = " + A], z: "solve(discriminant(x**2+2*(" + b + ")*x+k,x),k)[0]"}; }}
    ],
    "c1.eq.qf": [
      {n: "범위가 있는 최대·최소", f: function(R){ var p = R(-2, 3), q = R(-4, 4), l = R(-4, 3), h = l + R(2, 4), s = R(0, 2) ? 1 : -1, f = function(x){ return s * (x - p) * (x - p) + q; }, e = [f(l), f(h)], inn = l <= p && p <= h, V = inn ? e.concat([q]) : e, X = Math.max.apply(null, V), N = Math.min.apply(null, V), c = [s, -2 * s * p, s * p * p + q];
        function t(a, b){ return "최댓값 " + m(a) + ", 최솟값 " + m(b); }
        return {p: m(l) + " ≤ x ≤ " + m(h) + " 에서 y = " + P(c) + " 의 최댓값과 최솟값을 구하세요.", a: t(X, N), w: [s > 0 ? t(X, q) : t(q, N), t(Math.max(e[0], e[1]), Math.min(e[0], e[1])), t(X + 1, N), t(X, N - 1), t(X + 2, N + 1), t(X + 1, N - 1)].filter(function(v, i){ return i > 1 || v !== t(X, N); }),
          s: ["꼭짓점은 x = " + m(p) + " 이고 범위 " + (inn ? "안" : "밖") + "에 있어요", "양 끝값: x = " + m(l) + " 이면 " + m(e[0]) + ", x = " + m(h) + " 이면 " + m(e[1]) + (inn ? " · 꼭짓점의 값 " + m(q) : "")], z: "mnx(" + E(c) + "," + l + "," + h + ")[::-1]", o: 1}; }},
      {n: "직선과 접할 조건", f: function(R){ var h = nz(R, -4, 4), b = R(-3, 3), mm_ = b - 2 * h, A = -h * h;   /* x²+bx = mx+k → x²+2hx−k=0 */ if(!mm_) { b += 1; mm_ = b - 2 * h; }
        return {p: "y = " + P([1, b, 0]) + " 의 그래프와 직선 y = " + (Math.abs(mm_) === 1 ? (mm_ < 0 ? "−" : "") : m(mm_)) + "x + k 가 접할 때, k의 값을 구하세요.", a: m(A), w: nums(A, [h * h, -4 * h * h, 2 * h]), s: ["두 식을 같다고 놓고 정리하면 " + P([1, 2 * h, 0]) + " − k = 0", "{{D|4}} = " + h * h + " + k = 0"], z: "solve(discriminant(x**2+(" + b + ")*x-(" + mm_ + ")*x-k,x),k)[0]"}; }},
      {n: "x축과의 교점", f: function(R){ var q = two(R, -6, 6); return {p: "y = " + P(mul([1, -q[0]], [1, -q[1]])) + " 의 그래프가 x축과 만나는 점의 x좌표를 구하세요.", a: rootsT(q), w: [rootsT([-q[1], -q[0]]), rootsT([q[0], -q[1]]), rootsT([-q[0], q[1]]), rootsT([q[0], q[1] + 1]), rootsT([q[0] - 1, q[1]]), rootsT([q[0] - 1, q[1] + 1])], s: ["y = 0 으로 두고 인수분해해요", "(" + xa(-q[0]) + ")(" + xa(-q[1]) + ") = 0"], z: "root(" + E(mul([1, -q[0]], [1, -q[1]])) + ")"}; }}
    ],
    "c1.eq.etc": [
      {n: "이차부등식", f: function(R){ var q = two(R, -6, 6), a = q[0], b = q[1], o = R(0, 3), op = ["<", "≤", ">", "≥"][o], e = o % 2; function i(u, v){ return m(u) + (e ? " ≤ x ≤ " : " < x < ") + m(v); } function out(u, v){ return "x " + (e ? "≤ " : "< ") + m(u) + " 또는 x " + (e ? "≥ " : "> ") + m(v); }
        return {p: P(mul([1, -a], [1, -b])) + " " + op + " 0 을 푸세요.", a: o < 2 ? i(a, b) : out(a, b), w: [o < 2 ? out(a, b) : i(a, b)].concat(a + b ? [i(-b, -a), out(-b, -a)] : [i(a - 1, b + 1), out(a - 1, b + 1)]).concat([i(a, b + 1)]), s: ["(" + xa(-a) + ")(" + xa(-b) + ") " + op + " 0", "그래프가 x축보다 " + (o < 2 ? "아래인 곳은 " + m(a) + jo(a, " 과 ", " 와 ") + m(b) + " 사이" : "위인 곳은 양쪽 바깥") + "예요"], z: "ineq(" + E(mul([1, -a], [1, -b])) + ["<", "<=", ">", ">="][o] + "0)"}; }},
      {n: "절댓값이 있는 부등식", f: function(R){ var a = nz(R, -5, 5), b = R(1, 6), g = R(0, 1), l = a - b, h = a + b; function i(u, v){ return m(u) + " < x < " + m(v); } function out(u, v){ return "x < " + m(u) + " 또는 x > " + m(v); }
        return {p: "|" + xa(-a) + "| " + (g ? ">" : "<") + " " + eul(b) + " 푸세요.", a: g ? out(l, h) : i(l, h), w: [g ? i(l, h) : out(l, h), i(-h, -l), out(-h, -l), i(-b, b), out(-b, b)], s: ["x와 " + m(a) + " 사이의 거리가 " + b + "보다 " + (g ? "먼" : "가까운") + " 곳이에요", m(a) + " − " + b + " = " + m(l) + ", " + m(a) + " + " + b + " = " + m(h)], z: "ineq(Abs(x-(" + a + "))" + (g ? ">" : "<") + b + ")"}; }},
      {n: "삼차방정식", f: function(R){ var a = R(0, 1) ? 1 : -1, q; do q = two(R, -4, 4); while(q[0] === a || q[1] === a); var r = [a, q[0], q[1]].sort(function(u, v){ return u - v; }), f = mul(mul([1, -a], [1, -q[0]]), [1, -q[1]]); function t(l){ return rootsT(l.slice().sort(function(u, v){ return u - v; })); }
        return {p: P(f) + " = 0 을 푸세요.", a: t(r), w: [t(r.map(function(v){ return -v; })), t([-a, q[0], q[1]]), t([a, -q[0], q[1]]), t([a, q[0], -q[1]]), t([a, q[0] - 1, q[1]]), t([a, q[0], q[1] + 1])], s: ["x = " + eul(a) + " 넣으면 0이에요", "조립제법으로 나누면 몫은 " + P(syn(f, a).q), "(" + xa(-q[0]) + ")(" + xa(-q[1]) + ") = 0 까지 풀어요"], z: "root(" + E(f) + ")"}; }}
    ],
    "c1.cnt.rule": [
      {n: "약수의 개수", f: function(R){ var p = [[2, 3], [2, 5], [3, 5], [2, 7]][R(0, 3)], a = R(1, 4), b = R(1, 2), n = Math.pow(p[0], a) * Math.pow(p[1], b), A = (a + 1) * (b + 1); return {p: n + "의 약수의 개수를 구하세요.", a: A + "개", w: nums(A, [a * b, a + b, a + b + 2]).filter(function(v){ return v.charAt(0) !== "−" && v !== "0"; }).map(function(v){ return v + "개"; }), s: [n + " = " + p[0] + "^" + a + " × " + p[1] + "^" + b, "(" + a + " + 1)(" + b + " + 1) = " + A], z: "len(divisors(" + n + "))"}; }},
      {n: "배수의 개수", f: function(R){ var N = R(2, 6) * 10, q = [[2, 3], [2, 5], [3, 4], [3, 5], [4, 5]][R(0, 4)], a = q[0], b = q[1], u = Math.floor(N / a), v = Math.floor(N / b), w = Math.floor(N / (a * b)), A = u + v - w; return {p: "1부터 " + N + "까지의 자연수 중에서 " + a + "의 배수 또는 " + b + "의 배수의 개수를 구하세요.", a: A + "개", w: nums(A, [u + v, w, u * v]).filter(function(t){ return t !== "0" && t.charAt(0) !== "−"; }).map(function(t){ return t + "개"; }), s: [a + "의 배수 " + u + "개, " + b + "의 배수 " + v + "개", "겹치는 " + a * b + "의 배수 " + w + "개를 한 번 빼요"], z: "sum(1 for v in range(1," + (N + 1) + ") if v%" + a + "==0 or v%" + b + "==0)"}; }},
      {n: "주사위 두 개", f: function(R){ var q, c = function(s){ return s < 8 ? s - 1 : 13 - s; }; do q = [R(2, 12), R(2, 12)]; while(q[0] >= q[1]); var A = c(q[0]) + c(q[1]); return {p: "서로 다른 주사위 두 개를 던질 때, 눈의 합이 " + q[0] + " 또는 " + q[1] + "인 경우의 수를 구하세요.", a: A + "가지", w: nums(A, [c(q[0]) * c(q[1]), Math.max(c(q[0]), c(q[1]))]).filter(function(t){ return t !== "0" && t.charAt(0) !== "−"; }).map(function(t){ return t + "가지"; }), s: ["합이 " + q[0] + ": " + c(q[0]) + "가지, 합이 " + q[1] + ": " + c(q[1]) + "가지", "동시에 일어날 수 없으니 더해요"], z: "sum(1 for u,v in product(range(1,7),repeat=2) if u+v in (" + q + "))"}; }}
    ],
    "c1.cnt.perm": [
      {n: "순열과 조합의 값", f: function(R){ var n = R(4, 9), r = R(2, 3), c = R(0, 1), A = c ? nCr(n, r) : nPr(n, r); return {p: "_{" + n + "}" + (c ? "C" : "P") + "_{" + r + "} 의 값을 구하세요.", a: m(A), w: nums(A, [c ? nPr(n, r) : nCr(n, r), n * r, Math.pow(n, r)]), s: c ? ["_{" + n + "}P_{" + r + "} = " + nPr(n, r) + " 을 " + r + "! = " + ro(fact(r)) + " 나눠요"] : [n + "부터 하나씩 줄여 " + r + "개를 곱해요"], z: "len(list(" + (c ? "combinations" : "permutations") + "(range(" + n + ")," + r + ")))"}; }},
      {n: "순열일까, 조합일까", f: function(R){ var n = R(5, 9), c = R(0, 1), A = c ? nCr(n, 2) : nPr(n, 2); return {p: n + "명 중에서 " + (c ? ["청소 당번 2명을", "대회에 함께 나갈 2명을"] : ["회장과 부회장을 한 명씩", "이어달리기 첫째 주자와 둘째 주자를"])[R(0, 1)] + " 뽑는 방법의 수를 구하세요.", a: A + "가지", w: nums(A, [c ? nPr(n, 2) : nCr(n, 2), 2 * n, n * n]).map(function(t){ return t + "가지"; }), s: [c ? "둘의 자리를 바꿔도 같은 경우 → 조합" : "둘의 자리를 바꾸면 다른 경우 → 순열", c ? "(" + n + " × " + (n - 1) + ") ÷ 2" : n + " × " + (n - 1)], z: "len(list(" + (c ? "combinations" : "permutations") + "(range(" + n + "),2)))"}; }},
      {n: "이웃하게 세우기", f: function(R){ var n = R(4, 6), c = R(0, 1), t = 2 * fact(n - 1), A = c ? fact(n) - t : t; return {p: n + "명이 일렬로 설 때, 특정한 두 사람이 " + (c ? "이웃하지 않는" : "이웃하는") + " 경우의 수를 구하세요.", a: A + "가지", w: [c ? t : fact(n) - t, fact(n), fact(n - 1), 2 * fact(n - 2), A + 12].map(function(v){ return v + "가지"; }), s: ["두 사람을 묶으면 " + (n - 1) + "! × 2 = " + t].concat(c ? ["전체 " + n + "! = " + fact(n) + " 에서 빼요"] : []), z: "len([p for p in permutations(range(" + n + ")) if (abs(p.index(0)-p.index(1))==1)==" + (c ? "False" : "True") + "])"}; }}
    ],
    "c1.mat.mx": [
      {n: "덧셈과 실수배", f: function(R){ var A = rm(R, -4, 5), B = rm(R, -4, 5), k = R(2, 3), s = R(0, 1) ? 1 : -1; B[0][0] = B[0][0] || 2; B[1][1] = B[1][1] || 3; function f(u, v){ return A.map(function(r, i){ return r.map(function(a, j){ return u * a + v * B[i][j]; }); }); }
        var T = f(k, s), U = T.map(function(r){ return r.slice(); }); U[1][0] += 2;
        return {p: "A = " + M(A) + ", B = " + M(B) + " 일 때, " + k + "A " + (s > 0 ? "+" : "−") + " B 를 구하세요.", a: M(T), w: [M(f(k, -s)), M(f(1, s)), M(f(k, s * k)), M(U)], s: [k + "A = " + M(f(k, 0)), "같은 자리끼리 " + (s > 0 ? "더해요" : "빼요")], z: k + "*" + ME(A) + "+(" + s + ")*" + ME(B)}; }},
      {n: "행렬의 곱셈", f: function(R){ var A = rm(R, -2, 4), B = rm(R, -2, 4); A[0][1] = A[0][1] || 1; B[1][0] = B[1][0] || 2; var T = mm(A, B), h = A.map(function(r, i){ return r.map(function(a, j){ return a * B[i][j]; }); }), U = T.map(function(r){ return r.slice(); }), V = T.map(function(r){ return r.slice(); }); U[0][1] += 1; V[1][0] -= 2;
        return {p: M(A) + M(B) + " 를 계산하세요.", a: M(T), w: [M(mm(B, A)), M(h), M(U), M(V), M([[T[0][0], T[1][0]], [T[0][1], T[1][1]]])], s: ["1행: " + [0, 1].map(function(j){ return A[0].map(function(a, k){ return pr(a) + "×" + pr(B[k][j]); }).join(" + ") + " = " + m(T[0][j]); }).join(", "), "2행: " + [0, 1].map(function(j){ return A[1].map(function(a, k){ return pr(a) + "×" + pr(B[k][j]); }).join(" + ") + " = " + m(T[1][j]); }).join(", ")], z: ME(A) + "*" + ME(B)}; }},
      {n: "행렬의 거듭제곱", f: function(R){ var A = [[nz(R, -2, 3), nz(R, -3, 3)], [R(-1, 2), nz(R, -2, 3)]], T = mm(A, A), h = A.map(function(r){ return r.map(function(v){ return v * v; }); }), d = A.map(function(r){ return r.map(function(v){ return 2 * v; }); }), U = T.map(function(r){ return r.slice(); }), V = T.map(function(r){ return r.slice(); }); U[0][0] += 1; V[1][1] -= 1;
        return {p: "A = " + M(A) + " 일 때, A^2 을 구하세요.", a: M(T), w: [M(h), M(d), M(U), M(V)], s: ["각 성분을 제곱하는 것이 아니라 A를 두 번 곱해요", M(A) + M(A) + " = " + M(T)], z: ME(A) + "**2"}; }}
    ],
    /* ── 공통수학2 ── */
    "c2.geo.pt": [
      {n: "두 점 사이의 거리", f: function(R){ var a = R(-5, 5), b = R(-5, 5), u = nz(R, -6, 6), v = nz(R, -6, 6), n = u * u + v * v, U = Math.abs(u), V = Math.abs(v);
        return {p: "두 점 A" + pt(a, b) + ", B" + pt(a + u, b + v) + " 사이의 거리를 구하세요.", a: rt(n), w: [String(U + V), rt(n + 3), rt(4 * n), String(n)], s: ["가로 차이 " + U + ", 세로 차이 " + V, "√{" + U + "^2 + " + V + "^2} = √{" + n + "}" + (rt(n) === "√{" + n + "}" ? "" : " = " + rt(n))], z: "dist((" + a + "," + b + "),(" + (a + u) + "," + (b + v) + "))"}; }},
      {n: "내분점", f: function(R){ var m_ = R(1, 3), n = R(1, 3), a = R(-5, 4), b = R(-5, 4), u = nz(R, -2, 2), v = nz(R, -2, 2), k = m_ + n, c = a + k * u, d = b + k * v; if(m_ === n){ n = m_ + 1; k = m_ + n; c = a + k * u; d = b + k * v; }
        return {p: "두 점 A" + pt(a, b) + ", B" + pt(c, d) + " 에 대하여 선분 AB를 " + m_ + " : " + ro(n) + " 내분하는 점의 좌표를 구하세요.", a: pt(a + m_ * u, b + m_ * v), w: [pt(a + n * u, b + n * v), pt(a + m_ * u, b + n * v), pt(a + (m_ + 1) * u, b + (m_ + 1) * v), pt(a + m_ * u + 1, b + m_ * v)],
          s: ["A에서 B까지 x는 " + m(k * u) + ", y는 " + m(k * v) + "만큼 가요. 그중 {{" + m_ + "|" + k + "}} 만큼만 가면 돼요", "x = {{" + m_ + " × " + pr(c) + " + " + n + " × " + pr(a) + "|" + k + "}} = " + m(a + m_ * u) + ", y = {{" + m_ + " × " + pr(d) + " + " + n + " × " + pr(b) + "|" + k + "}} = " + m(b + m_ * v)], z: "[inr((" + a + "," + b + "),(" + c + "," + d + ")," + m_ + "," + n + ")]"}; }},
      {n: "무게중심", f: function(R){ var g = R(-3, 4), h = R(-3, 4), a = R(-5, 5), b = R(-5, 5), c = R(-5, 5), d = R(-5, 5), e = 3 * g - a - c, f = 3 * h - b - d; if(e === a && f === b || e === c && f === d || a === c && b === d || (c - a) * (f - b) === (e - a) * (d - b)){ a = g - 1; b = h - 1; c = g + 2; d = h - 1; e = g - 1; f = h + 2; }
        return {p: "세 점 A" + pt(a, b) + ", B" + pt(c, d) + ", C" + pt(e, f) + " 를 꼭짓점으로 하는 삼각형 ABC의 무게중심의 좌표를 구하세요.", a: pt(g, h), w: [pt(3 * g, 3 * h), pt(h, g), pt(g + 1, h), pt(g, h - 1), pt(g - 1, h + 1)], s: ["x좌표의 합 " + m(3 * g) + jo(3 * g, "을", "를") + " 3으로 나누면 " + m(g), "y좌표의 합 " + m(3 * h) + jo(3 * h, "을", "를") + " 3으로 나누면 " + m(h)], z: "[(Rational(" + (a + c + e) + ",3),Rational(" + (b + d + f) + ",3))]"}; }}
    ],
    "c2.geo.line": [
      {n: "두 점을 지나는 직선", f: function(R){ var k = nz(R, -4, 4), a = R(-3, 3), b = R(-5, 5), u = R(1, 4), c = b - k * a, y = function(p, q){ return "y = " + P([p, q]); };
        return {p: "두 점 " + pt(a, b) + ", " + pt(a + u, b + k * u) + " 를 지나는 직선의 방정식을 구하세요.", a: y(k, c), w: [y(-k, c), y(k, -c), y(k, c + 1), y(k, b), y(k + 1 || 5, c)], s: ["기울기 = {{" + m(b + k * u) + " − " + pr(b) + "|" + m(a + u) + " − " + pr(a) + "}} = " + m(k), "y " + sg(-b) + " = " + m(k) + "(x " + sg(-a) + ") → " + y(k, c)].map(zs), z: "thru((" + a + "," + b + "),Rational(" + k * u + "," + u + "))"}; }},
      {n: "수직인 직선", f: function(R){ var k = nz(R, -4, 4), t = nz(R, -2, 2), px = k * t, py = R(-4, 4), c = R(-5, 5), b = py + t;   /* 기울기 −1/k */
        function y(n, d, q){ return "y = " + (n * d < 0 ? "−" : "") + (Math.abs(d) === 1 ? (Math.abs(n) === 1 ? "" : Math.abs(n)) : "{{" + Math.abs(n) + "|" + Math.abs(d) + "}}") + "x" + (q ? " " + sg(q) : ""); }
        return {p: "점 " + pt(px, py) + " 를 지나고 직선 y = " + P([k, c]) + " 에 수직인 직선의 방정식을 구하세요.", a: y(-1, k, b), w: [y(1, k, py - t), y(k, 1, py - k * px), y(-k, 1, py + k * px), y(-1, k, b + 1), y(-1, k, b - 1)], s: ["수직이면 기울기의 곱이 −1 → 새 기울기는 " + (Math.abs(k) === 1 ? m(-k) : (k > 0 ? "−" : "") + "{{1|" + Math.abs(k) + "}}"), "x = " + m(px) + " 일 때 y = " + m(py) + " 가 되게 y절편을 맞추면 " + m(b)], z: "thru((" + px + "," + py + "),Rational(-1," + k + "))"}; }},
      {n: "점과 직선 사이의 거리", f: function(R){ var T = [[3, 4], [4, 3], [3, -4], [4, -3], [5, 12], [12, -5]][R(0, 5)], h = Math.sqrt(T[0] * T[0] + T[1] * T[1]), a = nz(R, -4, 4), b = nz(R, -4, 4), d = R(1, 5), s = R(0, 1) ? 1 : -1, v = T[0] * a + T[1] * b, c = s * h * d - v;
        var e = T[0] + "x " + sg(T[1]) + "y" + (c ? " " + sg(c) : "");
        return {p: "점 " + pt(a, b) + " 와 직선 " + e + " = 0 사이의 거리를 구하세요.", a: String(d), w: [String(h * d), "{{" + h * d + "|" + (Math.abs(T[0]) + Math.abs(T[1])) + "}}", String(d + 1), String(d + 2)], s: ["점의 좌표를 넣으면 |" + m(T[0] * a) + " " + sg(T[1] * b) + (c ? " " + sg(c) : "") + "| = " + h * d, "√{" + T[0] + "^2 + " + pr(T[1]) + "^2} = " + h + " 으로 나누면 " + d], z: "pl((" + a + "," + b + ")," + T[0] + "*x+(" + T[1] + ")*y+(" + c + "))"}; }}
    ],
    "c2.geo.circ": [
      {n: "중심과 반지름", f: function(R){ var a = nz(R, -5, 5), b = nz(R, -5, 5), r = R(2, 6), c = a * a + b * b - r * r; function t(u, v, w){ return "중심 " + pt(u, v) + ", 반지름 " + w; }
        return {p: "원 x^2 + y^2 " + sg(-2 * a) + "x " + sg(-2 * b) + "y" + (c ? " " + sg(c) : "") + " = 0 의 중심과 반지름을 구하세요.", a: t(a, b, r), w: [t(-a, -b, r), t(a, b, r * r), t(2 * a, 2 * b, r), t(-a, b, r)], s: ["(" + xa(-a) + ")^2 + (y " + sg(-b) + ")^2 꼴로 묶어요", "오른쪽은 " + a * a + " + " + b * b + " " + sg(-c) + " = " + r * r + " = " + r + "^2"].map(zs), z: "circ(x**2+y**2+(" + -2 * a + ")*x+(" + -2 * b + ")*y+(" + c + "))", o: 1}; }},
      {n: "원 위의 점에서 그은 접선", f: function(R){ var T = [[3, 4], [1, 2], [2, 3], [1, 3], [1, 4], [2, 5], [3, 5]][R(0, 6)], w = R(0, 1), a = T[w] * (R(0, 1) ? 1 : -1), b = T[1 - w] * (R(0, 1) ? 1 : -1), n = a * a + b * b;
        function L(u, v, k){ var q = Math.abs(v); return (u < 0 ? "−" : "") + (Math.abs(u) === 1 ? "" : Math.abs(u)) + "x " + (v < 0 ? "− " : "+ ") + (q === 1 ? "" : q) + "y = " + k; }
        return {p: "원 x^2 + y^2 = " + n + " 위의 점 " + pt(a, b) + " 에서의 접선의 방정식을 구하세요.", a: L(a, b, n), w: [L(b, a, n), L(a, -b, n), L(b, -a, n), L(a, b, n + 5)], s: ["x^2, y^2 에서 하나씩만 좌표로 바꿔요", "a = " + m(a) + ", b = " + m(b) + " → ax + by = " + n], z: "tan(x**2+y**2-" + n + ",(" + a + "," + b + "))"}; }},
      {n: "직선이 원에 접할 조건", f: function(R){ var r = R(1, 5), T = [[3, 4], [4, 3], [3, -4], [4, -3]][R(0, 3)], A = 5 * r; function t(u){ return "k = " + m(-u) + " 또는 k = " + u; }
        return {p: "원 x^2 + y^2 = " + r * r + jo(r * r, " 과", " 와") + " 직선 " + T[0] + "x " + sg(T[1]) + "y = k 가 접할 때, k의 값을 모두 구하세요.", a: t(A), w: [t(r), t(5 * r * r), t(7 * r), t(A + 5)], s: ["중심에서 직선까지의 거리는 |k| ÷ 5 이고, 이것이 반지름 " + r + jo(r, "과", "와") + " 같아야 해요", "|k| = " + A], z: "solve(pl((0,0)," + T[0] + "*x+(" + T[1] + ")*y-k)**2-" + r * r + ",k)"}; }}
    ],
    "c2.geo.mv": [
      {n: "점의 이동", f: function(R){ var a = nz(R, -6, 6), b = nz(R, -6, 6), u = nz(R, -5, 5), v = nz(R, -5, 5), c = a + u, d = b + v;
        return {p: "점 " + pt(a, b) + " 를 x축의 방향으로 " + m(u) + "만큼, y축의 방향으로 " + m(v) + "만큼 평행이동한 점의 좌표를 구하세요.", a: pt(c, d), w: [pt(a - u, b - v), pt(c, b - v), pt(a - u, d), pt(a + v, b + u)], s: ["점은 그대로 더해요", "(" + m(a) + " " + sg(u) + ", " + m(b) + " " + sg(v) + ") = " + pt(c, d)], z: "[(" + a + "+(" + u + ")," + b + "+(" + v + "))]"}; }},
      {n: "원의 평행이동", f: function(R){ var a = R(-3, 3), b = R(-3, 3), u = nz(R, -5, 5), v = nz(R, -5, 5), r = R(1, 5), n = r * r; function sx(t, z){ return t ? "(" + z + " " + sg(-t) + ")^2" : z + "^2"; } function C(p, q){ return sx(p, "x") + " + " + sx(q, "y") + " = " + n; }
        return {p: "원 " + C(a, b) + jo(n, " 을", " 를") + " x축의 방향으로 " + m(u) + "만큼, y축의 방향으로 " + m(v) + "만큼 평행이동한 원의 방정식을 구하세요.", a: C(a + u, b + v), w: [C(a - u, b - v), C(a + u, b - v), C(a - u, b + v), C(a + u + 1, b + v)], s: ["중심 " + pt(a, b) + " 가 " + pt(a + u, b + v) + " 로 옮겨 가요", "반지름은 그대로예요"], z: "mv((x-(" + a + "))**2+(y-(" + b + "))**2-" + n + "," + u + "," + v + ")"}; }},
      {n: "직선의 대칭이동", f: function(R){ var k = nz(R, -5, 5), c = nz(R, -6, 6), w = R(0, 2), y = function(p, q){ return "y = " + P([p, q]); }, A = [y(-k, -c), y(-k, c), y(k, -c)], N = ["x축", "y축", "원점"], h = ["y 대신 −y", "x 대신 −x", "x 대신 −x, y 대신 −y"], z = ["x:x,y:-y", "x:-x,y:y", "x:-x,y:-y"];
        return {p: "직선 " + y(k, c) + jo(c, " 을", " 를") + " " + N[w] + "에 대하여 대칭이동한 직선의 방정식을 구하세요.", a: A[w], w: A.filter(function(v, i){ return i !== w; }).concat([y(k, c)]), s: [h[w] + "를 넣어요", "y에 대하여 정리하면 " + A[w]], z: "solve((y-(" + k + "*x+(" + c + "))).subs({" + z[w] + "},simultaneous=True),y)[0]"}; }}
    ],
    "c2.set.st": [
      {n: "부분집합의 개수", f: function(R){ var n = R(3, 6), s = R(1, 4), d = R(1, 3), L = [], i, c = R(0, 1), e; for(i = 0; i < n; i++) L.push(s + i * d); e = L[R(0, n - 1)]; var A = Math.pow(2, c ? n - 1 : n);
        return {p: "집합 " + St(L) + " 의 부분집합" + (c ? " 가운데 " + e + jo(e, "을", "를") + " 반드시 원소로 가지는 것의" : "의") + " 개수를 구하세요.", a: A + "개", w: [2 * A, A / 2, 2 * n, A - 1, n * n].map(function(v){ return v + "개"; }), s: c ? [e + jo(e, "은", "는") + " 이미 정해졌으니 나머지 " + (n - 1) + "개만 고르면 돼요", "2^" + (n - 1) + " = " + A] : ["원소마다 넣는다·안 넣는다 2가지", "2^" + n + " = " + A], z: "len([t for t in pset([" + L + "])" + (c ? " if " + e + " in t" : "") + "])"}; }},
      {n: "집합의 연산", f: function(R){ var c = [], a = [], b = [], n, i; for(n = 1; n <= 9; n++){ i = R(0, 3); if(i) [c, a, b][i - 1].push(n); } [c, a, b].forEach(function(L, j){ if(!L.length) L.push(10 + j); }); var A = c.concat(a), B = c.concat(b), o = R(0, 3), V = [c, A.concat(b), a, b].map(St), N = ["A ∩ B", "A ∪ B", "A − B", "B − A"];
        return {p: "A = " + St(A) + ", B = " + St(B) + " 일 때, " + N[o] + " 를 구하세요.", a: V[o], w: V.filter(function(v, i){ return i !== o; }), s: ["양쪽에 다 있는 수는 " + srt(c).join(", "), ["그 수만 모으면 돼요", "모두 모으고 겹치는 수는 한 번만 써요", "A에서 그 수를 빼요", "B에서 그 수를 빼요"][o]], z: "FiniteSet(*(set([" + (o === 3 ? B : A) + "])" + "&|--".charAt(o) + "set([" + (o === 3 ? A : B) + "])))"}; }},
      {n: "합집합의 원소의 개수", f: function(R){ var c = R(2, 6), a = c + R(3, 12), b = c + R(3, 12), u = a + b - c, w = R(0, 1), A = w ? c : u; if(a === b) b++, u++, A = w ? c : u;
        return {p: "n(A) = " + a + ", n(B) = " + b + ", n(A " + (w ? "∪" : "∩") + " B) = " + (w ? u : c) + " 일 때, n(A " + (w ? "∩" : "∪") + " B) 의 값을 구하세요.", a: String(A), w: w ? [String(a + b), String(u - a), String(u - b), String(c + 1), String(c + 2)] : [String(a + b), String(a + b + c), String(a + b - 2 * c), String(u + 1)], s: ["n(A ∪ B) = n(A) + n(B) − n(A ∩ B)", w ? a + " + " + b + " − " + u + " = " + c : a + " + " + b + " − " + c + " = " + u], z: w ? "solve(" + a + "+" + b + "-x-" + u + ",x)" : "len(set(range(" + a + "))|set(range(" + (a - c) + "," + (a - c + b) + ")))"}; }}
    ],
    "c2.set.prop": [
      {n: "진리집합 구하기", f: function(R){ var N = R(9, 12), k = R(2, 4), t = R(0, 2), d = [6, 8, 10, 12].filter(function(v){ return v <= N; }), g = d[R(0, d.length - 1)], ne = R(0, 1), U = [], i; for(i = 1; i <= N; i++) U.push(i);
        var e = t === 0 ? "n%" + k + "==0" : t === 1 ? g + "%n==0" : "n>" + (k + 3), q = [function(n){ return n % k === 0; }, function(n){ return g % n === 0; }, function(n){ return n > k + 3; }][t], T = U.filter(q), F = U.filter(function(n){ return !q(n); }), A = ne ? F : T, W = ["x는 " + k + "의 배수이다", "x는 " + g + "의 약수이다", "x > " + (k + 3)][t];
        return {p: "전체집합이 {1, 2, 3, …, " + N + "} 일 때, 조건 ‘" + W + "’" + (ne ? "의 부정" : "") + "의 진리집합을 구하세요.", a: St(A), w: [St(ne ? T : F), St(A.slice(1)), St(A.slice(0, -1)), St(A.slice(0, -2))], s: ne ? ["먼저 조건이 참인 수를 찾으면 " + T.join(", "), "부정의 진리집합은 나머지 전부예요"] : ["1부터 " + N + "까지 하나씩 넣어 참이 되는 수를 모아요"], z: "FiniteSet(*[n for n in range(1," + (N + 1) + ") if " + (ne ? "not (" + e + ")" : e) + "])"}; }},
      {n: "참이 되게 하는 값", f: function(R){ var l = R(-5, 2), h = l + R(2, 6), w = R(0, 1), A = w ? h : l;
        return {p: "명제 ‘" + m(l) + " ≤ x ≤ " + m(h) + " 이면 " + (w ? "x ≤ a" : "x ≥ a") + " 이다’가 참이 되게 하는 실수 a의 " + (w ? "최솟값" : "최댓값") + "을 구하세요.", a: m(A), w: nums(A, [w ? l : h, w ? h + 1 : l - 1]), s: ["앞 조건의 진리집합이 뒤 조건의 진리집합 안에 쏙 들어가야 해요", "수직선에 그리면 a는 " + (w ? "오른쪽 끝 " + m(h) + " 보다 작아질 수 없어요" : "왼쪽 끝 " + m(l) + " 보다 커질 수 없어요")], z: (w ? "min" : "max") + "(t for t in range(-20,21) if Interval(" + l + "," + h + ").is_subset(" + (w ? "Interval(-oo,t)" : "Interval(t,oo)") + "))"}; }},
      {n: "산술평균과 기하평균", f: function(R){ var T = [[1, 4], [1, 9], [4, 1], [4, 9], [9, 1], [9, 4], [1, 16], [2, 8], [3, 12], [1, 25], [2, 18], [16, 1]][R(0, 11)], a = T[0], b = T[1], s = Math.sqrt(a * b), A = 2 * s;
        return {p: "x > 0 일 때, " + (a === 1 ? "" : a) + "x + {{" + b + "|x}} 의 최솟값을 구하세요.", a: String(A), w: [s, a + b, a * b, 2 * A, A + 1, A - 1].map(String), s: ["둘 다 양수이니 (두 수의 합) ≥ 2√{(두 수의 곱)}", "곱은 " + a + " × " + b + " = " + a * b + " → 2 × " + s + " = " + A], z: "[(" + a + "*x+" + b + "/x).subs(x,t) for t in solve(diff(" + a + "*x+" + b + "/x,x),x) if t>0]"}; }}
    ],
    "c2.fn.f": [
      {n: "합성함수의 값", f: function(R){ var a = nz(R, -3, 4), b = nz(R, -5, 5), c = nz(R, -5, 5), k = R(-3, 3), w = R(0, 1), f = function(x){ return a * x + b; }, g = function(x){ return x * x + c; }, i = w ? g(k) : f(k), A = w ? f(i) : g(i), B = w ? g(f(k)) : f(g(k));
        return {p: "f(x) = " + P([a, b]) + ", g(x) = " + P([1, 0, c]) + " 일 때, " + (w ? "(f ∘ g)" : "(g ∘ f)") + "(" + m(k) + ") 의 값을 구하세요.", a: m(A), w: nums(A, [B, f(k) * g(k), f(k) + g(k)]), s: ["안쪽부터: " + (w ? "g" : "f") + "(" + m(k) + ") = " + m(i), "그 값을 " + (w ? "f" : "g") + "에 넣으면 " + m(A)], z: w ? "(" + a + "*x+(" + b + ")).subs(x,(x**2+(" + c + ")).subs(x," + k + "))" : "(x**2+(" + c + ")).subs(x,(" + a + "*x+(" + b + ")).subs(x," + k + "))"}; }},
      {n: "합성함수의 식", f: function(R){ var a = nz(R, -4, 4), b = nz(R, -5, 5), c = R(2, 4) * (R(0, 1) ? 1 : -1), d = nz(R, -5, 5); if(a === 1) a = 5; var A = P([a * c, b * c + d]);
        return {p: "f(x) = " + P([a, b]) + ", g(x) = " + P([c, d]) + " 일 때, (g ∘ f)(x) 를 구하세요.", a: A, w: [P([a * c, a * d + b]), P([a * c, b * d]), P([a + c, b + d]), P([a * c, b * c - d]), P([a * c, b * c + d + 1])], s: ["f(x) = " + P([a, b]) + jo(b, "을", "를") + " g의 x 자리에 통째로 넣어요", m(c) + "(" + P([a, b]) + ") " + sg(d) + " = " + A], z: "expand((" + c + "*x+(" + d + ")).subs(x," + a + "*x+(" + b + ")))"}; }},
      {n: "역함수 구하기", f: function(R){ var a = R(2, 5) * (R(0, 1) ? 1 : -1), t = nz(R, -4, 4), b = a * t, F = (a < 0 ? "−" : "") + "{{1|" + Math.abs(a) + "}}x"; function i(h, q){ return "f^{−1}(x) = " + h + " " + sg(q); }
        return {p: "f(x) = " + P([a, b]) + " 의 역함수를 구하세요.", a: i(F, -t), w: [i(F, t), i(F, -b), "f^{−1}(x) = " + P([-a, -b]), i(F, -t + 1 || 7)], s: ["x = " + P([a, b], "y") + " 로 x와 y의 자리를 바꿔요", (a < 0 ? "−" : "") + Math.abs(a) + "y = x " + sg(-b) + " → 양변을 " + ro(a) + " 나눠요"], z: "inv(" + a + "*x+(" + b + "))"}; }}
    ],
    "c2.fn.rat": [
      {n: "점근선 찾기", f: function(R){ var q = two(R, -5, 5), w = R(0, 1), p, r, k = nz(R, -5, 5), c; if(w) q.reverse(); p = q[0]; r = q[1]; c = k - r * p; if(!c){ k++; if(!k) k = 1; c = k - r * p; } var F = R(0, 1) && c; function t(u, v){ return "x = " + m(u) + ", y = " + m(v); }
        return {p: "y = " + (F ? "{{" + P([r, c]) + "|" + xa(-p) + "}}" : (k < 0 ? "−" : "") + "{{" + Math.abs(k) + "|" + xa(-p) + "}} " + sg(r)) + " 의 그래프의 점근선의 방정식을 구하세요.", a: t(p, r), w: [t(-p, r), t(r, p), t(p, -r), t(-p, -r), t(p, r + 1)], s: ["분모가 0이 되는 x = " + m(p), F ? "x가 아주 커지면 {{" + P([r, 0]) + "|x}} 에 가까워져서 y = " + m(r) : "분수 부분이 0에 가까워지면 y = " + m(r)], z: "[nz((" + r + "*x+(" + c + "))/(x-(" + p + "))),limit((" + r + "*x+(" + c + "))/(x-(" + p + ")),x,oo)]", o: 1}; }},
      {n: "유리함수의 식 구하기", f: function(R){ var q = two(R, -4, 4), p = q[0], r = q[1], d = nz(R, -3, 3), e = nz(R, -3, 3), k = d * e; function t(K, u, v){ return "y = " + (K < 0 ? "−" : "") + "{{" + Math.abs(K) + "|" + xa(-u) + "}} " + sg(v); }
        return {p: "점근선이 x = " + m(p) + ", y = " + m(r) + " 이고 점 " + pt(p + d, r + e) + " 를 지나는 유리함수의 식을 구하세요.", a: t(k, p, r), w: [t(k, -p, r), t(-k, p, r), t(k, p, -r), t(k, -p, -r)], s: ["점근선에서 y = {{k|" + xa(-p) + "}} " + sg(r) + jo(r, " 을", " 를") + " 세워요", "점을 넣으면 " + m(e) + " = {{k|" + m(d) + "}} → k = " + m(k)], z: "solve((x-(" + p + "))*(y-(" + r + "))-solve(k/(" + d + ")-(" + e + "),k)[0],y)[0]"}; }},
      {n: "무리함수의 정의역과 치역", f: function(R){ var q = two(R, -5, 5), w = R(0, 1), a = R(1, 3), p, r; if(R(0, 1)) q.reverse(); p = q[0]; r = q[1]; function t(u, v, s){ return "정의역 x " + (s ? "≤" : "≥") + " " + m(u) + ", 치역 y ≥ " + m(v); }
        return {p: "y = √{" + (w ? (a === 1 ? "−" : "−" + a) + "x " + sg(a * p) : P([a, -a * p])) + "} " + sg(r) + " 의 정의역과 치역을 구하세요.", a: t(p, r, w), w: [t(p, r, !w), t(-p, r, w), t(r, p, w), t(p, -r, w)], s: ["√ 안이 0 이상이어야 하니 " + (w ? "x ≤ " : "x ≥ ") + m(p), "√ 의 값은 0부터 시작하니 y ≥ " + m(r)], z: "[ineq(" + (w ? -a : a) + "*x+(" + (w ? a * p : -a * p) + ")>=0),Interval(" + r + ",oo)]", o: 1}; }}
    ]
  };
  function rng(seed){ var t = seed >>> 0; return function(){ t = (t + 0x6D2B79F5) >>> 0; var r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
  /* "(2, 3) 를" → "(2, 3) 을": 숫자를 읽을 때의 받침에 맞춤 (^지수는 그대로) */
  function josa(t){ return t.replace(/(^|[^\^\d])(\d+)(\)?) ([을를이가과와])(?= )/g, function(z, c, n, e, h){ return c + n + e + " " + ("을를".indexOf(h) >= 0 ? jo(n, "을", "를") : "이가".indexOf(h) >= 0 ? jo(n, "이", "가") : jo(n, "과", "와")); }); }
  window.HMGEN = {list: function(k){ return (G[k] || []).map(function(g){ return HMT(g.n); }); }, keys: Object.keys(G),
    make: function(k, i, seed){
      var r = rng(seed), R = function(a, b){ return a + Math.floor(r() * (b - a + 1)); }, g = G[k][i], q = g.f(R), w = [], j, t;
      q.w.forEach(function(v){ var t2 = v.split(" 또는 "); if(v !== q.a && w.indexOf(v) < 0 && t2[0] !== t2[1] && (t2[2] == null || t2[1] !== t2[2])) w.push(v); });
      w = w.slice(0, 3); var ch = w.concat([q.a]);
      for(j = 3; j > 0; j--){ t = R(0, j); var x = ch[j]; ch[j] = ch[t]; ch[t] = x; }
      return {n: HMT(g.n), p: HMT(josa(q.p)), ch: ch.map(function(c){ return HMT(c); }), ok: ch.indexOf(q.a), s: HMT(q.s.map(josa)), z: q.z, o: q.o || 0};
    }};
})();
