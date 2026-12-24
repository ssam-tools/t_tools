#!/usr/bin/env python3
"""🧩 종합형 문항 점검 2/2 — dump_combo.js 가 저장한 문제를 앱 코드와 따로, 문제 글만 읽고 다시 풉니다.
 확인: ① 소문항·정답 = 다시 푼 값 ② 글자 깨짐(NaN·−0·1x 등) ③ 엮은 단원이 그 학년 단원인지 ④ 같은 씨앗이 같은 문제인지(dump 단계) ⑤ 서로 다른 문제가 충분히 나오는지
 쓰는 법: python3 -I tools/verify/check_combo.py /tmp/combo_dump.json [결과 JSON]   (sympy 필요: pip install sympy)
 새 틀(id)을 mathgen_combo.js 에 더하면 아래 SOLVERS 에 같은 id 로 풀이 함수를 더하세요(없으면 '미등록'으로 막힙니다)."""
import json, re, sys, math, itertools, collections
from fractions import Fraction as Fr
import sympy as sp
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application

TR = standard_transformations + (implicit_multiplication_application,)
x, y = sp.symbols('x y')
LOC = {'x': x, 'y': y, 'pi': sp.pi, 'sqrt': sp.sqrt}

def norm(s):
    s = re.sub(r'<span[^>]*>(.*?)</span>', r'\1', s)
    s = re.sub(r'<sup>(.*?)</sup>', r'^\1', s)
    s = re.sub(r'<[^>]+>', '', s)
    s = s.replace('−', '-').replace('×', '*').replace('÷', '/').replace('²', '^2').replace('³', '^3')
    return s

def j1(s):
    """숫자 뒤 조사를 한 꼴로(을·이·은·과) — 앱이 읽는 소리에 맞춰 바꾸므로"""
    M = {'를': '을', '가': '이', '는': '은', '와': '과', '로': '으로'}
    return re.sub(r'(\d\)?)( ?)(를|가|는|와|로)(?=[ ,.)]|$)', lambda m: m[1] + m[2] + M[m[3]], norm(s))

def pe(s):
    s = norm(s).replace('^', '**').replace('π', 'pi')
    s = re.sub(r'√\s*\(', 'sqrt(', s)
    s = re.sub(r'√\s*(\d+)', r'sqrt(\1)', s)
    return parse_expr(s, local_dict=LOC, transformations=TR)

def R(n, d=1): return sp.Rational(n, d)
def I(s): return int(s)

TOK = re.compile(r'-?\d+\s*/\s*\d+|-?\d*√\d+|-?\d+(?:\.\d+)?')
def avals(t):
    out = []
    for m in TOK.findall(re.sub(r'(?<![A-Za-z])(c?m)\^\d', r'\1', norm(t))):
        m = m.replace(' ', '')
        if '√' in m:
            k, r = m.split('√'); k = -1 if k == '-' else (1 if k == '' else int(k)); out.append(k * sp.sqrt(int(r)))
        elif '/' in m:
            a, b = m.split('/'); out.append(R(int(a), int(b)))
        else:
            out.append(sp.Rational(m))
    return out

def same(got, exp):
    if len(got) != len(exp): return False
    return all(sp.simplify(sp.nsimplify(a) - sp.nsimplify(b)) == 0 for a, b in zip(got, exp))

def squarefree_ok(t):
    for m in re.findall(r'√(\d+)', norm(t)):
        n = int(m)
        if any(n % (f * f) == 0 for f in range(2, int(n ** .5) + 1)): return False
    return True

def parse_factor(s):
    """'2^3 × 3^2' → 값과 소인수 목록(소수인지·오름차순 확인용)"""
    v = 1; ps = []
    for p, e in re.findall(r'(\d+)(?:\^(\d+))?', norm(s).replace('*', ' ')):
        e = int(e) if e else 1; v *= int(p) ** e; ps.append(int(p))
    return v, ps

def poly_of(s):
    return sp.expand(pe(s))

def line_pts(r):
    return None

def tri(a, b, c):
    return abs(sp.Rational(1, 2) * ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])))

def pts_in(t):
    """(x, y) 순서쌍 목록"""
    return [(avals(m[0])[0], avals(m[1])[0]) for m in re.findall(r'\(([^(),]+),\s*([^(),]+)\)', norm(t))]

S = {}
def solver(*ids):
    def d(f):
        for i in ids: S[i] = f
        return f
    return d

# ───── 중3 기초 ─────
@solver('b3a')
def _(q, parts):
    n = norm(q); m = re.match(r'x = (\d+) \+ √(\d+) 일 때, (.+?) 의 값', n); X = int(m[1]) + sp.sqrt(int(m[2]))
    return [[sp.simplify(sp.expand(pe(m[3]).subs(x, X)))]]

@solver('b3b')
def _(q, parts):
    n = norm(q); m = re.search(r'x\^2 \+ kx ([+-]) (\d+) = 0 의 한 근이 (-?\d+)', n); c = int(m[2]) * (1 if m[1] == '+' else -1); r = int(m[3])
    k = -(r * r + c) // r; roots = sp.solve(x ** 2 + k * x + c, x); other = [z for z in roots if z != r][0]
    assert k * r == -(r * r + c); return [[k, other]]

@solver('b3c')
def _(q, parts):
    n = norm(q); m = re.search(r'AB = (\d+) cm, sin A = (\d+)/(\d+)', n); AB = int(m[1]); BC = R(AB * int(m[2]), int(m[3])); AC = sp.sqrt(AB ** 2 - BC ** 2)
    return [[BC * AC / 2]]

@solver('b3d')
def _(q, parts):
    n = norm(q); m = re.search(r'y = a\(x ([+-]) (\d+)\)\^2 ([+-]) (\d+) 의 그래프가 점 \((-?\d+), (-?\d+)\)', n)
    p = -int(m[2]) if m[1] == '+' else int(m[2]); qq = int(m[4]) * (1 if m[3] == '+' else -1); mm, nn = int(m[5]), int(m[6]); a = R(nn - qq, (mm - p) ** 2)
    return [[a, a * p * p + qq]]

@solver('b3e')
def _(q, parts):
    N = int(re.search(r'합이 (\d+) 일', norm(q))[1]); sol = [k for k in range(1, 200) if k * k + (k + 1) ** 2 == N]; assert len(sol) == 1
    return [[sol[0], sol[0] + 1]]

@solver('b3f')
def _(q, parts):
    m = re.match(r'x = √(\d+) \+ √(\d+), y = √(\d+) - √(\d+) 일 때', norm(q)); a, b = int(m[1]), int(m[2]); X = sp.sqrt(a) + sp.sqrt(b); Y = sp.sqrt(a) - sp.sqrt(b)
    return [[sp.simplify(sp.expand(X ** 2 + Y ** 2 - X * Y))]]

@solver('b3g')
def _(q, parts):
    e = norm(q).split(' 의 값')[0]; e = re.sub(r'(sin|cos|tan) (\d+)°', lambda m: 'sp.%s(sp.pi*%s/180)' % (m[1], m[2]), e)
    e = e.replace('^', '**'); v = sp.nsimplify(sp.simplify(eval(e, {'sp': sp}))); return [[v]]

@solver('b3h')
def _(q, parts):
    m = re.search(r'y = x\^2 ([+-]) (\d+)x \+ k', norm(q)); b = int(m[2]) * (1 if m[1] == '+' else -1)
    return [[R(b * b, 4), R(-b, 2), 0]]

@solver('b3i')
def _(q, parts):
    m = re.search(r'변량 ([\d, ]+), x 의 평균이 (\d+)', norm(q)); v = [int(z) for z in m[1].replace(' ', '').split(',') if z]; mean = int(m[2]); X = 5 * mean - sum(v)
    allv = v + [X]; var = R(sum((z - mean) ** 2 for z in allv), 5); return [[X, var]]

@solver('b3j')
def _(q, parts):
    m = re.match(r'이차함수 y = (.+?) 의 그래프와 직선 y = (.+?) 의 두 교점', norm(q)); f, g = pe(m[1]), pe(m[2]); xs = sorted(sp.solve(sp.Eq(f, g), x)); out = []
    for z in xs: out += [z, g.subs(x, z)]
    return [out]

# ───── 중3 심화 ─────
@solver('d3a')
def _(q, parts):
    f = pe(re.search(r'y = (.+?) 의 그래프', norm(q))[1]); r1, r2 = sorted(sp.solve(f, x)); V = (sp.Rational(-sp.Poly(f).all_coeffs()[1], 2), None); vx = V[0]; vy = f.subs(x, vx)
    area = sp.Rational(1, 2) * (r2 - r1) * abs(vy); S0 = int(re.search(r'넓이가 (\d+) 일 때', parts[2]['q'])[1]); h = R(2 * S0) / (r2 - r1)
    ts = [z for z in sp.solve(f - h, x) if z > r2]; assert len(ts) == 1; t = ts[0]
    return [[r1, 0, r2, 0, vx, vy], [area], [t, h], [h / (t - r1), sp.sqrt((t - r1) ** 2 + h ** 2)]]

@solver('d3b')
def _(q, parts):
    m = re.search(r'AC = x cm, BC = \(x \+ (\d+)\) cm, AB = (\d+) cm', norm(q)); d, c = int(m[1]), int(m[2]); X = [z for z in sp.solve(x ** 2 + (x + d) ** 2 - c ** 2, x) if z > 0][0]
    a, b = X, X + d; return [[a], [b / c, a / c, b / a], [a * b / 2], [a * b / c]]

@solver('d3c')
def _(q, parts):
    m = re.search(r'가로의 길이가 (\d+) m, 세로의 길이가 (\d+) m.*넓이가 (\d+) m', norm(q)); p, qq, A = map(int, m.groups())
    sols = sorted(sp.solve((p - x) * (qq - x) - A, x)); good = [z for z in sols if 0 < z < min(p, qq)]; assert len(good) == 1
    eq = parts[0]['a']; lhs = pe(norm(eq).split('=')[0]); assert sp.expand(lhs - sp.expand((p - x) * (qq - x) - A)) == 0, 'eq'
    return [None, [good[0]], [p * qq - A], [[z for z in sols if z not in good][0]]]

@solver('d3d')
def _(q, parts):
    m = re.match(r'x = √(\d+) \+ √(\d+), y = √(\d+) - √(\d+)', norm(q)); a, b = int(m[1]), int(m[2]); X = sp.sqrt(a) + sp.sqrt(b); Y = sp.sqrt(a) - sp.sqrt(b)
    for p in parts:
        assert squarefree_ok(p['t']), 'not simplified'
    return [[sp.simplify(X + Y), sp.simplify(sp.expand(X * Y))], [sp.expand(X ** 2 + Y ** 2)], [sp.simplify(sp.expand(X ** 2 - Y ** 2))], [sp.nsimplify(sp.simplify((Y / X + X / Y)))]]

@solver('d3e')
def _(q, parts):
    L = int(re.search(r'길이가 (\d+) cm인 철사', norm(q))[1]); h = R(L, 2); A = int(re.search(r'넓이가 (\d+) cm', parts[2]['q'])[1]); sols = sorted(sp.solve(x * (h - x) - A, x)); assert all(0 < z < h for z in sols)
    rhs = pe(norm(parts[0]['a']).split('S =')[1]); assert sp.expand(rhs - x * (h - x)) == 0, 'S식'; assert str(int(h)) in parts[0]['a']
    return [None, [h / 2, (h / 2) ** 2], sols, [h / 2]]

@solver('d3f')
def _(q, parts):
    m = re.match(r'이차함수 y = (.+?) 의 그래프와 직선 y = (.+?) [이가] 만나는', norm(q)); f, g = pe(m[1]), pe(m[2]); r1, r2 = sorted(sp.solve(sp.Eq(f, g), x)); A = (r1, g.subs(x, r1)); B = (r2, g.subs(x, r2))
    c = sp.Poly(f).all_coeffs(); vx = sp.Rational(-c[1], 2); V = (vx, f.subs(x, vx))
    return [[A[0], A[1], B[0], B[1]], [sp.sqrt((B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2)], [V[0], V[1]], [tri(A, B, V)]]

# ───── 중2 ─────
@solver('b2a')
def _(q, parts):
    m = re.match(r'두 직선 y = (.+?), (.+?) 의 교점', norm(q)); e1 = pe(m[1]); lhs, rhs = m[2].split('='); e2 = pe(lhs) - pe(rhs)
    s = sp.solve([y - e1, e2], [x, y], dict=True); assert len(s) == 1; return [[s[0][x], s[0][y]]]

@solver('b2b')
def _(q, parts):
    n = norm(q); m = re.search(r'일차부등식 (\d*)x - (\d+) ≤ (\d+) .* (\d+) 의 약수', n); a = int(m[1] or 1); b, c, N = int(m[2]), int(m[3]), int(m[4])
    sol = [k for k in range(1, 2000) if a * k - b <= c]; cnt = sum(1 for k in sol if N % k == 0); return [[R(cnt, len(sol))]]

@solver('b2c')
def _(q, parts):
    m = re.search(r'a\^m \* a\^n = a\^(\d+), a\^m / a\^n = (?:a\^(\d+)|(a))', norm(q)); Ssum, D = int(m[1]), int(m[2] or 1); sol = [(a, b) for a in range(1, 40) for b in range(1, 40) if a + b == Ssum and a - b == D]; assert len(sol) == 1
    return [[sol[0][0], sol[0][1], sol[0][0] * sol[0][1]]]

@solver('b2d')
def _(q, parts):
    a, b = map(int, re.search(r'두 변의 길이가 (\d+) cm, (\d+) cm', norm(q)).groups()); return [[R(a * b) / sp.sqrt(a * a + b * b)]]

@solver('b2e')
def _(q, parts):
    m = re.search(r'닮음비가 (\d+) : (\d+) .*둘레가 (\d+) cm, 넓이가 (\d+) cm', norm(q)); a, b, L, S0 = map(int, m.groups()); return [[R(L * b, a), R(S0 * b * b, a * a)]]

@solver('b2f')
def _(q, parts):
    m = re.search(r'x \+ (\d*)y = (\d+) 을', norm(q)); a = int(m[1] or 1); mm = int(m[2]); cnt = sum(1 for i in range(1, 7) for j in range(1, 7) if i + a * j == mm); return [[R(cnt, 36)]]

@solver('b2g')
def _(q, parts):
    f = pe(re.search(r'y = (.+?) 의 그래프', norm(q))[1]); c = sp.Poly(f).all_coeffs(); a, b = c[0], c[1]; xi = -b / a; return [[xi, b, abs(xi * b) / 2]]

@solver('b2h')
def _(q, parts):
    m = re.search(r'모두 (\d+) 마리.*합은 (\d+) 개', norm(q)); N, L = int(m[1]), int(m[2]); s = sp.solve([x + y - N, 2 * x + 4 * y - L], [x, y]); return [[s[x], s[y]]]

@solver('b2i')
def _(q, parts):
    m = re.search(r'y = (.+?) 에서 x 의 값의 범위가 (-?\d+) ≤ x ≤ (-?\d+)', norm(q)); f = pe(m[1]); v = [f.subs(x, int(m[2])), f.subs(x, int(m[3]))]; return [[max(v), min(v)]]

@solver('b2j')
def _(q, parts):
    m = re.search(r'∠A = \((.+?)\)°, ∠B = \((.+?)\)°', norm(q)); A, B = pe(m[1]), pe(m[2]); X = sp.solve(A + 2 * B - 180, x)[0]; return [[X, A.subs(x, X)]]

@solver('d2a')
def _(q, parts):
    f = pe(re.search(r'y = (.+?) [이가] x축', norm(q))[1]); c = sp.Poly(f).all_coeffs(); a, b = -c[0], c[1]; u = b / a
    S0 = pe(re.search(r'넓이가 (.+?) 일 때', norm(parts[2]['q']))[1]); h = 2 * S0 / u; px = (b - h) / a; assert px > 0 and h > 0
    return [[u, 0, 0, b], [u * b / 2], [px, h], [px ** 2 + h ** 2]]

@solver('d2b')
def _(q, parts):
    m = re.match(r'두 직선 l : y = (.+?), m : y = (.+?) [이가] ', norm(q)); f1, f2 = pe(m[1]), pe(m[2]); s = sp.solve([y - f1, y - f2], [x, y]); X, Y = s[x], s[y]
    A = sp.solve(f1, x)[0]; B = sp.solve(f2, x)[0]; n1, n2 = f1.subs(x, 0), f2.subs(x, 0)
    return [[X, Y], [A, 0, B, 0], [abs(A - B) * abs(Y) / 2], [abs(n1 - n2) * abs(X) / 2]]

@solver('d2c')
def _(q, parts):
    a, b = map(int, re.search(r'AB = (\d+) cm, AC = (\d+) cm', norm(q)).groups()); A = sp.Matrix([0, 0]); B = sp.Matrix([a, 0]); C = sp.Matrix([0, b]); t = sp.symbols('t')
    H = B + t * (C - B); tt = sp.solve(((H - A).T * (C - B))[0], t)[0]; H = B + tt * (C - B); AH = sp.sqrt((H - A).dot(H - A)); BH = sp.sqrt((H - B).dot(H - B)); BC = sp.sqrt((C - B).dot(C - B))
    return [[BC], [AH], [BH], [BH * AH / 2]]

@solver('d2d')
def _(q, parts):
    m = re.search(r'사과 한 개의 값은 (\d+) 원, 배 한 개의 값은 (\d+) 원이다. 사과와 배를 합하여 (\d+) 개를 샀더니 (\d+) 원', norm(q)); a, b, N, P = map(int, m.groups())
    s = sp.solve([x + y - N, a * x + b * y - P], [x, y]); m2 = re.search(r'합하여 (\d+) 개를 사려고.*금액이 (\d+) 원 이하', norm(parts[1]['q'])); M, Q = int(m2[1]), int(m2[2])
    ym = max(k for k in range(0, M + 1) if b * k + a * (M - k) <= Q); pay = b * ym + a * (M - ym); return [[s[x], s[y]], [ym], [pay], [Q - pay]]

@solver('d2e')
def _(q, parts):
    s = int(re.search(r'y = -x \+ (\d+) 위', norm(parts[0]['q']))[1]); ln = re.search(r'직선 (y = x|y = (\d)x) 위', norm(parts[1]['q'])); k = int(ln[2]) if ln[2] else 1
    pr = [(a, b) for a in range(1, 7) for b in range(1, 7)]
    c1 = sum(1 for a, b in pr if a + b == s); c2 = sum(1 for a, b in pr if b == k * a); c3 = sum(1 for a, b in pr if a + b < s); c4 = sum(1 for a, b in pr if a + b == s or b == k * a)
    return [[R(c1, 36)], [R(c2, 36)], [R(c3, 36)], [R(c4, 36)]]

@solver('d2f')
def _(q, parts):
    n = norm(q); f = pe(re.search(r'직선 y = (.+?) [이가] x축', n)[1]); p = int(re.search(r'P\((\d+), 0\)', n)[1]); c = sp.Poly(f).all_coeffs(); m_, nn = -c[0], c[1]; u = nn / m_; Q = (p, f.subs(x, p))
    OA, PA = u, u - p; g = math.gcd(int(OA), int(PA)); return [[u, 0, 0, nn], [Q[0], Q[1]], [OA / g, PA / g, (OA / g) ** 2, (PA / g) ** 2], [PA * Q[1] / 2]]

# ───── 중1 ─────
@solver('b1a')
def _(q, parts):
    m = re.match(r'(\d+) 과 (\d+) 의 최대공약수를 g 라 할 때, 일차방정식 gx - (\d+) = (-?\d+)', norm(q)); g = math.gcd(int(m[1]), int(m[2])); return [[sp.solve(g * x - int(m[3]) - int(m[4]), x)[0]]]

@solver('b1b')
def _(q, parts):
    m = re.search(r'x = (-?\d+) 일 때 y = (-?\d+) 이다. x = (-?\d+) 일 때', norm(q)); return [[R(int(m[2]), int(m[1])) * int(m[3])]]

@solver('b1c')
def _(q, parts):
    m = re.search(r'반지름의 길이가 (\d+) cm 이고 호의 길이가 (\d+)π cm', norm(q)); th = sp.solve(2 * int(m[1]) * x / 360 - int(m[2]), x)[0]; return [[th]]

@solver('b1d')
def _(q, parts):
    m = re.match(r'a = (-?\d+), b = (-?\d+) 일 때, (.+?) 의 값', norm(q)); a, b = sp.symbols('a b'); e = parse_expr(m[3].replace('^', '**'), local_dict={'a': a, 'b': b}, transformations=TR)
    return [[e.subs({a: int(m[1]), b: int(m[2])})]]

@solver('b1e')
def _(q, parts):
    S0 = int(re.search(r'합이 (\d+)°', norm(q))[1]); n = S0 // 180 + 2; assert 180 * (n - 2) == S0; return [[n, n * (n - 3) // 2]]

@solver('b1f')
def _(q, parts):
    m = re.search(r'변량 ([\d, ]+), x 의 평균이 (\d+)', norm(q)); v = [int(z) for z in m[1].replace(' ', '').split(',') if z]; X = 5 * int(m[2]) - sum(v); return [[X, sorted(v + [X])[2]]]

@solver('b1g')
def _(q, parts):
    N = int(re.match(r'(\d+) 에 가능한', norm(q))[1]); k = next(k for k in range(1, 100000) if math.isqrt(N * k) ** 2 == N * k)
    a = norm(parts_a(parts, q)); return [[k]]

def parts_a(parts, q): return ''

@solver('b1h')
def _(q, parts):
    m = re.search(r'점 \((-?\d+), (-?\d+)\) 을 지날 때.*x = (-?\d+) 일', norm(q)); a = int(m[1]) * int(m[2]); return [[a, R(a, int(m[3]))]]

@solver('b1i')
def _(q, parts):
    S0 = int(re.search(r'합이 (\d+) 일', norm(q))[1]); n = sp.solve(3 * x + 3 - S0, x)[0]; return [[(n + 2) ** 2]]

@solver('b1j')
def _(q, parts):
    m = re.search(r'반지름의 길이가 (\d+) cm 인 원기둥의 부피가 (\d+)π', norm(q)); r, V = int(m[1]), int(m[2]); h = R(V, r * r); return [[h, 2 * r * r + 2 * r * h]]

@solver('d1a')
def _(q, parts):
    m = re.search(r'(\d+) km 떨어진 곳까지 처음에는 시속 (\d+) km 로.*시속 (\d+) km 로.*모두 (\d+) 시간', norm(q)); D, a, b, T = map(int, m.groups()); X = sp.solve(x / a + (D - x) / b - T, x)[0]
    return [[X], [X / a * 60], [D - X], [R(D, T)]]

@solver('d1b')
def _(q, parts):
    a, b = map(int, re.search(r'두 자연수 (\d+), (\d+) 에', norm(q)).groups()); g = math.gcd(a, b); l = a * b // g
    for z, v in ((0, a), (1, b)):
        pass
    return [None, [g, l], [g, (a // g) * (b // g)], [l // a]]

@solver('d1c')
def _(q, parts):
    n = norm(q); p, qq = map(int, re.search(r'P\((\d+), (\d+)\)', n).groups()); a = R(qq, p); b = p * qq; r = int(re.search(r'x좌표가 (\d+) 인', norm(parts[1]['q']))[1]); return [[a, b], [r, R(b, r)], [R(p * qq, 2)], [abs(a * r - R(b, r))]]

@solver('d1d')
def _(q, parts):
    r = int(re.search(r'반지름의 길이가 (\d+) cm 인 구', norm(q))[1]); h = int(re.search(r'높이가 (\d+) cm', norm(q))[1]); sv = R(4, 3) * r ** 3; cy = r * r * h; co = R(1, 3) * r * r * h; g = sp.gcd(sp.gcd(co, sv), cy)
    return [[sv], [cy], [co], [co / g, sv / g, cy / g]]

@solver('d1e')
def _(q, parts):
    r, th = map(int, re.search(r'반지름의 길이가 (\d+) cm, 중심각의 크기가 (\d+)°', norm(q)).groups()); arc = R(2 * r * th, 360); area = R(r * r * th, 360); rb = arc / 2; return [[arc], [area], [rb], [rb * rb + area]]

@solver('d1f')
def _(q, parts):
    a, b = map(int, re.search(r'아버지의 나이는 (\d+) 세, 아들의 나이는 (\d+) 세', norm(q)).groups()); k = int(re.search(r'아들의 나이의 (\d+) 배', norm(parts[0]['q']))[1]); X = sp.solve(a + x - k * (b + x), x)[0]
    L = int(re.search(r'합이 (\d+) 세', norm(parts[2]['q']))[1]); X2 = sp.solve(a + b + 2 * x - L, x)[0]; return [[X], [a + X, b + X], [X2], [a - b]]

# ───── 심화(x): '모두 찾아 보기'로 푸는 다른 방법 ─────
def divs(n): return [i for i in range(1, n + 1) if n % i == 0]

@solver('x3a')
def _(q, parts):
    K = int(re.search(r'- nx \+ (\d+) = 0', q)[1]); out = []
    for n in range(1, K + 5):
        D = n * n - 4 * K
        if D < 0 or math.isqrt(D) ** 2 != D: continue
        r = math.isqrt(D)
        if (n - r) % 2 == 0 and n - r > 0: out.append(n)
    return [out]

@solver('x3b')
def _(q, parts):
    g = pe(re.search(r'직선 y = (.+?) 의 두 교점', q)[1]); r, s = sorted(sp.solve(x ** 2 - g, x)); A = (r, r * r); B = (s, s * s); best = None
    for i in range(1, 240):
        t = r + (s - r) * R(i, 240); v = tri(A, B, (t, t * t))
        if best is None or v > best[0]: best = (v, t)
    return [[best[1], best[1] ** 2, best[0]]]

@solver('x3c')
def _(q, parts):
    K = int(re.search(r'n\^2 \+ (\d+)', q)[1]); return [[n for n in range(1, K + 1) if math.isqrt(n * n + K) ** 2 == n * n + K]]

@solver('x3d')
def _(q, parts):
    a, h = map(int, re.search(r'AB = (\d+) cm, AD = (\d+) cm', q).groups())
    # A(0,a) B(0,0) C(h,0) D(h,a): F(f,0) 는 AE 에 대한 D 의 대칭점 → E(h,e) 를 좌표로 구함
    f = sp.sqrt(h * h - a * a); e = sp.symbols('e'); E = sp.solve((a - e) ** 2 - ((h - f) ** 2 + e ** 2), e)[0]; assert 0 < E < a
    return [[a - E, (a - E) / h]]

@solver('x3e')
def _(q, parts):
    f = pe(re.search(r'이차방정식 (.+?) = 0', q)[1]); vs = [sp.nsimplify(sp.radsimp(sp.expand(z ** 4) + sp.radsimp(1 / sp.expand(z ** 4)))) for z in sp.solve(f, x)]
    vs = [sp.simplify(sp.expand(v)) for v in vs]; assert len(vs) == 2 and vs[0] == vs[1]; return [[vs[0]]]

@solver('x3f')
def _(q, parts):
    a, b = map(int, re.search(r'AB = (\d+) cm, BC = (\d+) cm', q).groups()); S0 = int(re.search(r'넓이가 (\d+) cm', q)[1]); stop = min(R(a), R(b, 2))
    sol = [t for t in sp.solve((a - x) * 2 * x / 2 - S0, x) if 0 < t <= stop]; assert len(sol) == 1; return [sol]

@solver('x2a')
def _(q, parts):
    A, B = pts_in(q)[:2]; f = lambda p: math.hypot(p - A[0], A[1]) + math.hypot(p - B[0], B[1]); lo, hi = float(A[0]), float(B[0])
    for _i in range(200):
        u, v = lo + (hi - lo) / 3, hi - (hi - lo) / 3
        if f(u) < f(v): hi = v
        else: lo = u
    p = R(Fr(lo).limit_denominator(60).numerator, Fr(lo).limit_denominator(60).denominator); assert abs(float(p) - lo) < 1e-5
    return [[p, 0, sp.sqrt((p - A[0]) ** 2 + A[1] ** 2) + sp.sqrt((p - B[0]) ** 2 + B[1] ** 2)]]

@solver('x2b')
def _(q, parts):
    A, B = map(int, re.search(r'kx \+ y = (\d+), x \+ y = (\d+)', q).groups()); return [[k for k in range(1, A + 2) if any(k * i + (B - i) == A for i in range(1, B))]]

@solver('x2c')
def _(q, parts):
    m = re.search(r'일차부등식 (\d+)x - (\d+) ≤ (\d*)x \+ a .*정확히 (\d+) ?개', q); p, c, r, n = int(m[1]), int(m[2]), int(m[3] or 1), int(m[4])
    ok = [R(t, 4) for t in range(-200, 400) if sum(1 for k in range(1, 300) if p * k - c <= r * k + R(t, 4)) == n]; return [[ok[0], ok[-1] + R(1, 4)]]

@solver('x2d')
def _(q, parts):
    m, n, S0 = map(int, re.search(r'BE : EC = (\d+) : (\d+) .*넓이가 (\d+) cm', q).groups())
    # 좌표: B(0,0) C(1,0) A(1/3,S) D(4/3,S)
    B, C, A, D = (R(0), R(0)), (R(1), R(0)), (R(1, 3), R(S0)), (R(4, 3), R(S0)); E = (R(m, m + n), R(0)); s, t = sp.symbols('s t')
    z = sp.solve([A[0] + s * (E[0] - A[0]) - t * D[0], A[1] + s * (E[1] - A[1]) - t * D[1]], [s, t]); F = (z[t] * D[0], z[t] * D[1]); P = [F, E, C, D]
    return [[abs(sum(P[i][0] * P[(i + 1) % 4][1] - P[(i + 1) % 4][0] * P[i][1] for i in range(4))) / 2]]

@solver('x2e')
def _(q, parts):
    N = int(re.search(r'ax \+ by = (\d+)', q)[1]); c = sum(1 for a in range(1, 7) for b in range(1, 7) if (Fr(N, a) * Fr(N, b) / 2).denominator == 1); return [[R(c, 36)]]

@solver('x2f')
def _(q, parts):
    k, D = map(int, re.search(r'분수 (\d+)/(\d+)', q).groups()); N = int(re.search(r'소수점 아래 (\d+) ?번째', q)[1]); ds = str(10 ** N * k // D).zfill(N); return [[N, int(ds[N - 1]), sum(map(int, ds))]]

@solver('x1a')
def _(q, parts):
    N = int(re.match(r'(\d+) 이하', q)[1]); m = int(re.search(r'개수가 (\d+) ?개인', q)[1]); L = [i for i in range(1, N + 1) if len(divs(i)) == m]; return [L + [len(L)]]

@solver('x1b')
def _(q, parts):
    N = int(re.match(r'(\d+) ', q)[1]); W = []
    for k in range(2, N):
        for a in range(1, N):
            if sum(range(a, a + k)) == N: W.append((k, a))
    out = []
    for k, a in W: out += [a, a + 1] if k == 2 else [a, a + 1, a + 2] if k == 3 else [a, a + 1, a + k - 1]
    return [out + [len(W)]]

@solver('x1c')
def _(q, parts):
    h = int(re.match(r'(\d+)시', q)[1]); want = 180 if '반대' in q else 0
    sol = [R(i, 11) for i in range(1, 660) if (R(6 * i, 11) - 30 * h - R(i, 22)) % 360 == want]; assert len(sol) == 1; return [[h, sol[0]]]

@solver('x1d')
def _(q, parts):
    K = int(re.search(r'y = (\d+)/x', q)[1]); P = [(i, j) for i in range(-K, K + 1) if i for j in [Fr(K, i)] if j.denominator == 1]; return [[len(P), min(2 * (i + int(j)) for i, j in P if i > 0)]]

@solver('x1e')
def _(q, parts):
    nm = {'정사각형': 4, '정오각형': 5, '정육각형': 6, '정팔각형': 8, '정구각형': 9, '정십각형': 10, '정십이각형': 12}; a, b = [nm[z] for z in re.findall(r'정[사오육팔구십이]+각형', q)[:2]]
    # 좌표로: A(0,0) B(1,0), 정a각형은 위쪽, 정b각형은 아래쪽
    ia, ib = math.pi * (a - 2) / a, math.pi * (b - 2) / b; C = (math.cos(ia), math.sin(ia)); D = (math.cos(ib), -math.sin(ib)); u = (-C[0], -C[1]); v = (D[0] - C[0], D[1] - C[1])
    ang = math.degrees(math.acos((u[0] * v[0] + u[1] * v[1]) / math.hypot(*v))); z = R(round(ang * 2), 2); assert abs(float(z) - ang) < 1e-6; return [[z]]

GOAT = {}
@solver('x1f')
def _(q, parts):
    b, a, L = map(int, re.search(r'가로의 길이가 (\d+) m, 세로의 길이가 (\d+) m .*길이가 (\d+) m 인 끈', q).groups())
    v = R(3, 4) * L ** 2 + R(1, 4) * (L - a) ** 2 + R(1, 4) * (L - b) ** 2
    if (a, b, L) not in GOAT:   # 격자로 직접 재기: 창고를 피해 가는 가장 짧은 길 ≤ 끈
        n = 0; st = L / 150
        for i in range(-150, 150):
            for j in range(-150, 150):
                X, Y = (i + .5) * st, (j + .5) * st
                if 0 < X < b and 0 < Y < a: continue
                if X <= 0 or Y <= 0: d = math.hypot(X, Y)
                else: d = min([a + math.hypot(X, Y - a)] if Y >= a else [9e9]) if X < b else min(b + math.hypot(X - b, Y), a + math.hypot(X, Y - a) if Y >= a else 9e9)
                n += d <= L
        GOAT[(a, b, L)] = n * st * st / math.pi
    assert abs(GOAT[(a, b, L)] - float(v)) < .01 * float(v), '격자 넓이 %s' % GOAT[(a, b, L)]
    return [[v]]

def check_top(it, errs):
    """힌트·한 걸음 더가 모두 있는지, 숫자에 따라 달라지는 '한 걸음 더' 답이 맞는지"""
    if len(it['h']) != 2 or not all(it['h']) or not it['w'] or not it['wa'] or not it['s']: errs.append('힌트·한 걸음 더 빠짐')
    wa = norm(it['wa'])
    if it['id'] == 'x3a':
        K = int(re.search(r'\+ (\d+) = 0', norm(it['q']))[1]); a, b = map(int, re.match(r'두 근 (\d+), (\d+)', wa).groups())
        if a * b != K or a + b != min(d + K // d for d in divs(K)): errs.append('한 걸음 더')
    if it['id'] == 'x1e':
        z = avals(it['t'])[0]; th = 180 - 2 * z; fit = [n for n in range(3, 400) if R(180 * (n - 2), n) == th]
        if bool(fit) != wa.startswith('있다') or (fit and '정%d각형' % fit[0] not in wa): errs.append('한 걸음 더')
    if it['id'] == 'x2c':
        lo, hi = avals(it['t']); w = [int(z) for z in re.findall(r'a = (-?\d+)', wa)]
        if w != [lo, hi]: errs.append('한 걸음 더')

def check_special(it, errs):
    """식 글자로 답이 나오는 부분(소인수분해 등)"""
    i, ps = it['id'], it['parts']
    if i == 'b1g':
        N = int(re.match(r'(\d+) 에 가능한', norm(it['q']))[1]); fac = norm(it['t']).split('=')[1].split(',')[0]; v, pr = parse_factor(fac)
        if v != N or any(not sp.isprime(p) for p in pr) or pr != sorted(pr): errs.append('소인수분해 꼴')
        k = int(re.search(r'k = (\d+)', norm(it['t']))[1])
        if not any(math.isqrt(N * k) ** 2 == N * k for _ in [0]): errs.append('k')
    if i == 'd1b':
        a, b = map(int, re.search(r'두 자연수 (\d+), (\d+) 에', norm(it['q'])).groups()); t = norm(ps[0]['t']); pa, pb = [s.split('=')[1] for s in t.split(', ')]
        for s, N in ((pa, a), (pb, b)):
            v, pr = parse_factor(s)
            if v != N or any(not sp.isprime(p) for p in pr) or pr != sorted(pr): errs.append('소인수분해 꼴')

def main():
    D = json.load(open(sys.argv[1])); items, errs0, units = D['items'], D['errs'], D['units']
    bad = collections.Counter(); samples = {}; seen = collections.defaultdict(set); unreg = set(); n = 0
    def fail(it, why):
        bad[it['id']] += 1; samples.setdefault(it['id'], []).append((it['seed'], why, norm(it['q'])[:100]))
    for e in errs0: bad[e['id']] += 1; samples.setdefault(e['id'], []).append((e['seed'], e['err'], ''))
    for it in items:
        n += 1; seen[it['id']].add(it['q'] + '|'.join(p['q'] for p in it['parts']))
        if it['id'] not in S: unreg.add(it['id']); continue
        txt = norm(it['q'] + ' ' + it['a'] + ' ' + ' '.join(p['q'] + ' ' + p['a'] + ' ' + p['s'] for p in it['parts']) + ' ' + it['s'] + ' ' + ' '.join(it['h']) + ' ' + it['w'] + ' ' + it['wa'])
        if re.search(r'NaN|undefined|Infinity|-0(?![\d.])|(?<![\d.\w])1[xyab](?![a-zA-Z가-힣])|[+-] [+-] ', txt): fail(it, '글자 깨짐'); continue
        if any(u not in units[str(it['g'])] for u in it['un']): fail(it, '단원 이름이 그 학년에 없음'); continue
        if it['lv'] == 'd' and not (3 <= len(it['parts']) <= 4): fail(it, '소문항 수'); continue
        if it['lv'] in 'bx' and (it['parts'] or not it['a']): fail(it, '기초 형식'); continue
        try:
            exp = S[it['id']](j1(it['q']), [dict(p, q=j1(p['q'])) for p in it['parts']])
            if it['lv'] in 'bx':
                got = [avals(it['t'])]
            else:
                got = [avals(p['t']) for p in it['parts']]
            errs = []
            if it['lv'] == 'x': check_top(it, errs)
            if it['id'] == 'b1g' or it['id'] == 'd1b': check_special(it, errs)
            if it['id'] == 'b1g': got = [[sp.nsimplify(int(re.search(r'k = (\d+)', norm(it['t']))[1]))]]
            if it['id'] == 'd1b': got = [None] + got[1:]
            if len(got) != len(exp): errs.append('소문항 수')
            else:
                for gi, (g_, e_) in enumerate(zip(got, exp)):
                    if g_ is None or e_ is None: continue
                    if it['id'] == 'd3c' and gi == 3: g_ = g_[:1]
                    if not same(g_, e_): errs.append('답 달라요 (소문항 %d): 앱 %s ≠ 다시 푼 %s' % (gi + 1, g_, e_))
            for p in ([{'t': it['t']}] if it['lv'] in 'bx' else it['parts']):
                if not squarefree_ok(p['t']): errs.append('근호 간단히 안 됨')
            if errs: fail(it, '; '.join(errs))
        except Exception as ex:
            fail(it, '풀이 오류 %r' % ex)
    thin = {i: len(v) for i, v in seen.items() if len(v) < 4}
    print('문제 %d개 · 틀 %d개 · 오류 %d건 · 미등록 %s · 서로 다른 문제 4개 미만 %s' % (n, len(seen), sum(bad.values()), sorted(unreg), thin))
    for i, L in samples.items(): print(' ', i, bad[i], L[:3])
    if len(sys.argv) > 2: json.dump({'n': n, 'bad': dict(bad), 'unreg': sorted(unreg), 'thin': thin}, open(sys.argv[2], 'w'), ensure_ascii=False)
    sys.exit(1 if bad or unreg or thin else 0)

main()
