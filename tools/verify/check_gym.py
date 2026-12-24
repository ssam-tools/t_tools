#!/usr/bin/env python3
"""🏋️ 공부 Gym 수학 생성기 점검 2/2 — dump_gym.js 가 저장한 문제를 문제 글(q + ask)만 읽고 따로 풀어 대조합니다.
 확인: ① 정답 값 ② 객관식 보기(정답 하나·중복 없음) ③ 기약분수 ④ 풀이(e)가 비어 있지 않은지
 쓰는 법: python3 -I tools/verify/check_gym.py /tmp/gym_dump.json [결과 JSON]   (sympy 필요)
 풀이 함수가 없는 유형은 '미등록'으로 표시됩니다(새 유형을 만들면 SOLVERS 에 같은 이름으로 더하세요)."""
import json, re, sys, math, itertools, collections
import sympy as sp
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application, rationalize

TR = standard_transformations + (implicit_multiplication_application, rationalize)
x, y, a, b = sp.symbols('x y a b'); k = sp.Symbol('k')
LOC = {'x': x, 'y': y, 'a': a, 'b': b, 'k': k, 'pi': sp.pi, 'sqrt': sp.sqrt}
R_ = sp.Rational

def pe(s):
    s = s.replace('−', '-').replace('×', '*').replace('÷', '/').replace('²', '**2').replace('π', 'pi').replace('{', '(').replace('}', ')')
    s = re.sub(r'√\s*\(', 'sqrt(', s); s = re.sub(r'√\s*(\d+)', r'sqrt(\1)', s); s = s.replace('^', '**')
    return parse_expr(s, local_dict=LOC, transformations=TR)

def nums(s): return [R_(v.replace('−', '-')) for v in re.findall(r'−?\d+(?:\.\d+)?', s)]
def N0(s): return R_(s.replace('−', '-'))
def same(p, q_): return sp.simplify(p - q_) == 0

class Skip(Exception): pass

def whole(o): return o['q'] + ' ‖ ' + (o.get('ask') or '')

# ---------------- 풀이 함수: o → 기대값(sympy) 또는 기대 글자 ----------------
def box_solve(eq_text):
    """'L = R' 에서 □ 하나를 정수로 채워 양변이 같아지는 값(유일해야 함) — 숫자로 먼저 거르고 정확히 다시 확인"""
    L, R = [t.strip() for t in eq_text.split('=')]
    sols = []
    for v in range(-30, 101):
        try:
            dl = pe(L.replace('□', '(%d)' % v)) - pe(R.replace('□', '(%d)' % v))
            if abs(complex(dl.subs({x: R_(137, 100), y: R_(53, 100), a: R_(117, 100), b: R_(71, 100)}).evalf())) > 1e-9: continue
            if sp.simplify(dl) == 0: sols.append(v)
        except Exception: pass
    if len(sols) != 1: raise Exception('□ 해가 %s' % sols)
    return sols[0]

def s_box(o):
    m = re.match(r'(.*=.*?)(?: 일 때|\s*$)', o['q']); return box_solve(o['q'].split(' 일 때')[0].split(' 가 ')[0])

def s_prime(o): return box_solve(o['q'])
def s_ndiv(o): return sp.divisor_count(int(nums(o['q'])[0]))
def s_gcd(o): v = [int(t) for t in nums(o['q'].split('의')[0])]; return math.gcd(*v)
def s_lcm(o): v = [int(t) for t in nums(o['q'].split('의')[0])]; return sp.ilcm(*v)
def s_arith(o): return sp.nsimplify(pe(o['q']))
def s_fracpm(o): return sp.nsimplify(pe(o['q']))
def s_subst(o):
    m = re.match(r'x = (−?\d+) 일 때, (.*?) 의 값', o['q']); return pe(m.group(2)).subs(x, N0(m.group(1)))
def s_lincoef(o):
    m = re.search(r'\? (.*?) → (.*)$', o['q']); p = sp.Poly(sp.expand(pe(m.group(1))), x); return p.coeff_monomial(x) if 'x의 계수' in m.group(2) else p.coeff_monomial(1)
def s_polyadd(o):
    m = re.match(r'(.*) 에서 (x\^?2?)의 계수', o['q']); e = sp.expand(pe(m.group(1)))
    return sp.Poly(e, x).coeff_monomial(x ** 2 if '2' in m.group(2) else x)

def decode_rep(txt):
    """0.3̇5̇ / 0.1̇42857̇ / 0.12̇ 같은 순환소수 → (정수부, 비순환, 순환마디)"""
    m = re.match(r'(\d+)\.(.*)', txt); ip, body = m.group(1), m.group(2)
    seq = re.findall(r'(\d)(\u0307?)', body)
    idx = [i for i, (_, d) in enumerate(seq) if d]
    s, e = idx[0], idx[-1]
    return int(ip), ''.join(d for d, _ in seq[:s]), ''.join(d for d, _ in seq[s:e + 1])
def rep_val(txt):
    ip, pre, cyc = decode_rep(txt)
    return R_(ip) + (R_(int(pre or '0'), 10 ** len(pre)) if pre else 0) + R_(int(cyc), (10 ** len(cyc) - 1) * 10 ** len(pre))
def s_rep(o): return rep_val(re.match(r'(\S+)', o['q']).group(1))
def s_finite(o):
    n, d = [int(t) for t in re.match(r'(\d+)/(\d+)', o['q']).groups()]; d //= math.gcd(n, d)
    while d % 2 == 0: d //= 2
    while d % 5 == 0: d //= 5
    return 'O' if d == 1 else 'X'
def s_repdigit(o):
    ip, pre, cyc = decode_rep(re.match(r'(\S+)', o['q']).group(1)); n = int(re.search(r'(\d+)번째', o['q']).group(1))
    dig = pre + cyc * 200; return int(dig[n - 1])

def s_sqrt1(o): return sp.nsimplify(pe(o['q']))
def s_lineq(o):
    L, R = [t.strip() for t in o['q'].split('=')]; sol = sp.solve(sp.Eq(pe(L), pe(R)), x)
    if len(sol) != 1: raise Exception('해가 하나가 아님')
    return sol[0]
def s_ineq_mc(o):
    m = re.match(r'(.*?) (≥|≤|>|<) (.*)$', o['q']); ops = {'≥': lambda p, q_: p >= q_, '≤': lambda p, q_: p <= q_, '>': lambda p, q_: p > q_, '<': lambda p, q_: p < q_}
    Le, Re = pe(m.group(1)), pe(m.group(3)); op = ops[m.group(2)]; good = []
    for c in o['c']:
        mm = re.fullmatch(r'x (≥|≤|>|<) (−?\d+(?:/\d+)?)', c); kk = pe(mm.group(2)); ok = True
        for pt in [kk - 3, kk - R_(1, 7), kk, kk + R_(1, 7), kk + 3]:
            if bool(op(Le.subs(x, pt), Re.subs(x, pt))) != bool(ops[mm.group(1)](pt, kk)): ok = False
        if ok: good.append(c)
    if len(good) != 1: raise Exception('맞는 보기가 %d개' % len(good))
    return good[0]
def s_ineq_nat(o):
    m = re.match(r'(.*?) (≥|≤|>|<) (.*)$', o['q']); ops = {'≥': lambda p, q_: p >= q_, '≤': lambda p, q_: p <= q_, '>': lambda p, q_: p > q_, '<': lambda p, q_: p < q_}
    Le, Re = pe(m.group(1)), pe(m.group(3)); return sum(1 for v in range(1, 200) if ops[m.group(2)](Le.subs(x, v), Re.subs(x, v)))
def s_sys(o):
    p = [t.strip() for t in re.split(r',\s+', o['q'].strip())]; eqs = [sp.Eq(pe(t.split('=')[0]), pe(t.split('=')[1])) for t in p]
    s = sp.solve(eqs, [x, y], dict=True)
    if len(s) != 1: raise Exception('해가 하나가 아님')
    return s[0][x] if 'x의 값' in o['ask'] else s[0][y]
def s_quad_big(o):
    L, R = [t.strip() for t in o['q'].split('=')]; r = sp.solve(sp.Eq(pe(L), pe(R)), x)
    if len(r) != 2 or not all(v.is_rational for v in r): raise Exception('근 이상 %s' % r)
    return max(r)
def s_disc(o):
    L, R = [t.strip() for t in o['q'].split('=')]; p = sp.Poly(pe(L) - pe(R), x).all_coeffs(); D = p[1] ** 2 - 4 * p[0] * p[2]
    return '서로 다른 두 근' if D > 0 else '중근 (한 근)' if D == 0 else '근이 없다'
def s_propa(o):
    m = re.search(r'\((−?\d+), (−?\d+)\)', o['q']); px, py = N0(m.group(1)), N0(m.group(2)); return py / px if 'y = ax' in o['q'] else px * py
def s_quadrant(o):
    px, py = [N0(v) for v in re.search(r'\((−?\d+), (−?\d+)\)', o['q']).groups()]
    return '제%d사분면' % (1 if px > 0 and py > 0 else 2 if px < 0 < py else 3 if px < 0 and py < 0 else 4)
def s_slope(o):
    f = pe(o['q'].replace('y =', '').strip()); p = sp.Poly(f, x); m_, c = p.coeff_monomial(x), p.coeff_monomial(1)
    return m_ if '기울기' in o['ask'] else c if 'y절편' in o['ask'] else -c / m_
def s_slope2(o):
    (x1, y1), (x2, y2) = [[N0(v) for v in g] for g in re.findall(r'\((−?\d+), (−?\d+)\)', o['q'])]; return (y2 - y1) / (x2 - x1)
def s_vertex(o):
    f = pe(o['q'].replace('y =', '').strip()); p = sp.Poly(sp.expand(f), x); A, B, C = p.all_coeffs(); vx = R_(-B, 2 * A) if False else -B / (2 * A); vy = f.subs(x, vx)
    if '좌표' in o['ask']: return vx if 'x좌표' in o['ask'] else vy
    ok = ('최솟값' in o['ask']) == (A > 0)
    if not ok: raise Exception('최대/최소 말 불일치')
    return vy
def s_pyth(o):
    n = [int(v) for v in nums(o['q'])]
    return sp.sqrt(n[0] ** 2 + n[1] ** 2) if '두 변이' in o['q'] else sp.sqrt(n[0] ** 2 - n[1] ** 2)

# ---------------- 2차 묶음: 도형·자료·문장제 ----------------
def tri_vals(o):
    BC, AC, AB = [N0(re.search(k + r' = (\d+)', o['q']).group(1)) for k in ('BC', 'AC', 'AB')]
    if BC ** 2 + AC ** 2 != AB ** 2: raise Exception('피타고라스와 어긋남')
    return BC, AC, AB
def s_trig(o):
    if 'BC =' in o['q']:
        BC, AC, AB = tri_vals(o); f = re.match(r'(sin|cos|tan) A', o['ask']).group(1)
        return {'sin': BC / AB, 'cos': AC / AB, 'tan': BC / AC}[f]
    e = re.sub(r'(sin|cos|tan) (\d+)°', r'\1(\2*pi/180)', o['q']); return sp.simplify(parse_expr(e.replace('×', '*').replace('÷', '/'), local_dict=LOC, transformations=TR))
def s_cases(o):
    q = o['q']; n0 = lambda: int(nums(q)[0])
    if '동전' in q: return 2 ** n0()
    if '눈의 합이' in q: s_ = int(nums(q)[-1]); return sum(1 for i in range(1, 7) for j in range(1, 7) if i + j == s_)
    if '한 줄로' in q: return math.factorial(n0())
    if '회장' in q: n = n0(); return n * (n - 1)
    if '대표' in q: n = n0(); return n * (n - 1) // 2
    raise Exception('유형 못 읽음')
def s_prob(o):
    q = o['q']
    if '일어나지 않을' in q: p_ = re.search(r'확률이 (\d+)/(\d+)', q).groups(); return 1 - R_(int(p_[0]), int(p_[1]))
    if '공' in q:
        m = re.findall(r'(빨간|파란|흰|검은) 공 (\d+)개', q); d_ = {c: int(v) for c, v in m}; tgt = re.search(r'(빨간|파란|흰|검은) 공일', q).group(1)
        return R_(d_[tgt], sum(d_.values()))
    if '주사위 2개' in q:
        sm = int(re.search(r'합이 (\d+)', q).group(1)); return R_(sum(1 for i in range(1, 7) for j in range(1, 7) if i + j == sm), 36)
    if '주사위 1개' in q:
        m = re.search(r'(\d) (이상|이하)', q); t_ = int(m.group(1)); return R_(len([d_ for d_ in range(1, 7) if (d_ >= t_ if m.group(2) == '이상' else d_ <= t_)]), 6)
    raise Exception('유형 못 읽음')
def s_stats(o):
    v = [N0(t) for t in re.findall(r'−?\d+', o['q'].split(':')[-1])]; n = len(v); ask = o['ask']
    if '평균' in ask: return sum(v) / n
    if '중앙값' in ask: s_ = sorted(v); return s_[n // 2] if n % 2 else (s_[n // 2 - 1] + s_[n // 2]) / 2
    if '최빈값' in ask:
        c = collections.Counter(v); mx = max(c.values()); md = [kk for kk, vv in c.items() if vv == mx]
        if len(md) != 1: raise Exception('최빈값이 둘 이상 %s' % md)
        return md[0]
    m = sum(v) / n; var = sum((t - m) ** 2 for t in v) / n
    return var if '분산' in ask else sp.sqrt(var)
def s_simil(o):
    a_, b_ = [int(t) for t in re.search(r'(\d+) : (\d+)', o['q']).groups()]; v = N0(re.search(r'(?:넓이가|한 변이|부피가) (\d+)', o['q']).group(1)); ask = o['ask']
    big = '큰' in ask; r = R_(b_, a_) if big else R_(a_, b_)
    k_ = 2 if ('넓이' in ask) else 3 if '부피' in ask else 1
    given_big = ('큰 삼각형의 넓이가' in o['q'])
    if '작은 삼각형의 넓이는' in ask: r = R_(a_, b_)
    return v * r ** k_
def s_polyang(o):
    q, ask = o['q'], o['ask']
    if '정' in q and '한 내각' in ask: n = int(nums(q)[0]); return R_(180 * (n - 2), n)
    if '꼭지각' in q: return (180 - N0(nums(q)[0])) / 2 if False else (180 - int(nums(q)[0])) / 2
    if '내각의 크기의 합' in ask: return 180 * (int(nums(q)[0]) - 2)
    if '외각' in ask: a1, a2 = [int(t) for t in nums(q)[:2]]; return a1 + a2
    raise Exception('유형 못 읽음')
def s_circle(o):
    q = o['q']
    if '중심각의 크기가' in q: return int(nums(q)[0]) / 2
    if '현' in q: r, dd = [int(t) for t in nums(q)[:2]]; return 2 * sp.sqrt(r * r - dd * dd)
    if '같은 호' in q: return int(nums(q)[0])
    raise Exception('유형 못 읽음')
def s_linword(o):
    q, ask = o['q'], o['ask']
    if '어떤 수' in q:
        m = re.search(r'(\d+)배에서 (\d+)을 빼면, 그 수의 (\d+)?배?에?\s*(\d+)?', q); ns = [int(t) for t in re.findall(r'\d+', q)]
        m1, c1 = ns[0], ns[1]
        if '배에' in q.split('그 수')[1]: m2, c2 = ns[2], ns[3]
        else: m2, c2 = 1, ns[2]
        sol = sp.solve(sp.Eq(m1 * x - c1, m2 * x + c2), x); return sol[0]
    f, s_ = [int(t) for t in nums(q)[:2]]; mult = int(nums(ask)[0]); sol = sp.solve(sp.Eq(f + x, mult * (s_ + x)), x); return sol[0]
def s_coefx(o):
    m = re.match(r'x = (−?\d+) (?:이|가) 일차방정식 (.*?) = (.*?) 의 해', o['q']); return sp.solve(sp.Eq(pe(m.group(2)).subs(x, N0(m.group(1))), pe(m.group(3))), a)[0]
def s_ineqword(o):
    price, box, tot = [int(t) for t in nums(o['q'])[:3]]; return max(n for n in range(0, 500) if price * n + box <= tot)
def s_sysword(o):
    q = o['q']
    if '닭' in q: tot, legs = [int(t) for t in nums(q)[:2]]; sol = sp.solve([x + y - tot, 2 * x + 4 * y - legs], [x, y]); return sol[x] if '닭' in o['ask'] else sol[y]
    n = [int(t) for t in nums(q)]; sol = sp.solve([n[0] * x + n[1] * y - n[2], n[3] * x + n[4] * y - n[5]], [x, y]); return sol[x] if '사과' in o['ask'] else sol[y]
def s_syscoef(o):
    m = re.search(r'연립방정식 (.*?),\s+(.*?) 의 해가 x = (−?\d+), y = (−?\d+)', o['q']); sub = {x: N0(m.group(3)), y: N0(m.group(4))}
    e1 = pe(m.group(1).split('=')[0]).subs(sub) - pe(m.group(1).split('=')[1]); e2 = pe(m.group(2).split('=')[0]).subs(sub) - pe(m.group(2).split('=')[1])
    sa = sp.solve(e1, a)[0] if e1.has(a) else sp.solve(e2, a)[0]; sb = sp.solve(e2, b)[0] if e2.has(b) else sp.solve(e1, b)[0]; return sa + sb
def s_propread(o):
    m = re.search(r'\((−?\d+), (−?\d+)\)', o['q']); px, py = N0(m.group(1)), N0(m.group(2)); xv = N0(re.search(r'x = (−?\d+) 일 때', o['ask']).group(1))
    return (py / px) * xv if '정비례' in o['q'] else (px * py) / xv
def s_xint(o): f = pe(o['q'].split('y =')[1].split('의 그래프')[0]); return sp.solve(f, x)[0]
def s_tank(o): h0 = int(re.search(r'높이 (\d+)cm', o['q']).group(1)); v_ = int(re.search(r'(\d+)cm씩', o['q']).group(1)); tgt = int(nums(o['ask'])[0]); return R_(tgt - h0, v_)
def s_yint(o): f = pe(o['q'].split('y =')[1].split('의 그래프')[0]); return f.subs(x, 0)
def s_dist(o): (x1, y1), (x2, y2) = [[N0(t) for t in g] for g in re.findall(r'\((−?\d+), (−?\d+)\)', o['q'])]; return sp.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2)
def s_ladder(o): L, d_ = [int(t) for t in nums(o['q'])[:2]]; return sp.sqrt(L * L - d_ * d_)
def s_trigword(o): d_ = int(nums(o['q'])[0]); fr_ = re.search(r'tan A = (\d+)/(\d+)', o['q']); return d_ * R_(int(fr_.group(1)), int(fr_.group(2)))
def s_trigfig(o):
    AB = int(re.search(r'AB = (\d+)', o['q']).group(1)); m = re.search(r'(sin|cos) A = (\d+)/(\d+)', o['q']); v = R_(int(m.group(2)), int(m.group(3)))
    if m.group(1) == 'sin': BC = AB * v; AC = sp.sqrt(AB ** 2 - BC ** 2)
    else: AC = AB * v; BC = sp.sqrt(AB ** 2 - AC ** 2)
    return BC if 'BC' in o['ask'] else AC
def s_atleast(o):
    q, ask = o['q'], o['ask']
    if '공' in q: m = re.search(r'흰 공 (\d+)개, 검은 공 (\d+)개', q); return R_(int(m.group(1)), int(m.group(1)) + int(m.group(2)))
    if '동전' in q: return 1 - R_(1, 2 ** int(nums(q)[0]))
    if '주사위' in q: return 1 - R_(1, 4)
    raise Exception('유형 못 읽음')
def s_medmode(o): return s_stats({'q': o['q'].split(':')[-1], 'ask': o['ask']})
def s_avgword(o): n, m1, m2 = [int(t) for t in nums(o['q'])[:3]]; return m2 * (n + 1) - m1 * n
def pts(o): return [(N0(a_), N0(b_)) for a_, b_ in re.findall(r'\((−?\d+), (−?\d+)\)', o['q'].split('\n')[-1] if '\n' in o['q'] else o['q'])]
def s_scatter(o):
    P = pts(o); ask = o['ask']
    if '두 점수가 같은' in ask: return sum(1 for a_, b_ in P if a_ == b_)
    if '합이' in ask: t_ = int(nums(ask)[0]); return sum(1 for a_, b_ in P if a_ + b_ >= t_)
    if '높은 학생' in ask: return sum(1 for a_, b_ in P if a_ > b_)
    t_ = int(nums(ask)[0]); return sum(1 for a_, b_ in P if abs(a_ - b_) >= t_)
def s_corr(o):
    P = pts(o); n = len(P); mx = sum(p[0] for p in P) / n; my = sum(p[1] for p in P) / n
    c = sum((p[0] - mx) * (p[1] - my) for p in P); sx = sum((p[0] - mx) ** 2 for p in P); sy = sum((p[1] - my) ** 2 for p in P); r = float(c) / math.sqrt(float(sx * sy))
    return '양의 상관관계' if r > .8 else '음의 상관관계' if r < -.8 else '상관관계가 없다' if abs(r) < .5 else '__모호__ r=%.2f' % r
def s_congcond(o):
    cs = re.findall(r'(∠[ABCDEF]|[ABCDEF]{2}) = (∠[ABCDEF]|[ABCDEF]{2})', o['q']); side = [c_ for c_ in cs if not c_[0].startswith('∠')]; ang = [c_ for c_ in cs if c_[0].startswith('∠')]
    if len(side) == 3: return 'SSS 합동'
    if len(side) == 2 and len(ang) == 1:
        s_set = {c_[0] for c_ in side}; ang_v = ang[0][0][1]; inc = {'A': {'AB', 'CA', 'BA', 'AC'}, 'B': {'AB', 'BC', 'BA', 'CB'}, 'C': {'BC', 'CA', 'CB', 'AC'}}[ang_v]
        return 'SAS 합동' if s_set <= inc else '합동이라고 할 수 없다'
    if len(side) == 1 and len(ang) == 2:
        sv = side[0][0]; angs = {c_[0][1] for c_ in ang}; return 'ASA 합동' if set(sv) == angs or set(sv[::-1]) == angs else 'AAS 합동'
    return '합동이라고 할 수 없다'
def s_cong(o):
    q = o['q']
    if '대응각' in o['tag']:
        a1, a2 = [int(t) for t in nums(q)[:2]]; m = re.search(r'∠([EF]) 의', o['ask']).group(1)
        d_ = {'D': a1, 'E': a2, 'F': 180 - a1 - a2}; return d_[m]
    ab, bc, ca = [int(t) for t in nums(q)[:3]]; return {'EF': bc, 'FD': ca, 'DE': ab}[re.search(r'([DEF]{2}) 의', o['ask']).group(1)]
def s_isos(o):
    q = o['q']; ang = int(nums(q)[0]); apex = '∠A' in q
    if apex: return (180 - ang) / 2 if '∠B' in o['ask'] else None
    return 180 - 2 * ang if '∠A' in o['ask'] else ang
def s_para(o): a_ = int(nums(o['q'])[0]); return 180 - a_ if '∠B' in o['ask'] else a_
def s_inscr(o): v = int(nums(o['q'])[0]); return v * 2 if '중심각 ∠AOB 의' in o['ask'] else v / 2 if False else (v / 2 if '원주각 ∠APB 의' in o['ask'] else v * 2)
def s_tang(o): r, po = [int(t) for t in nums(o['q'])[:2]]; return sp.sqrt(po * po - r * r)
def vol_box(o):
    q = o['q']; n = [int(t) for t in nums(q)]
    if '원기둥' in q: return n[0] ** 2 * n[1]
    if '원뿔' in q: return R_(n[0] ** 2 * n[1], 3)
    if '구의 부피' in q or '부피는' in q and '구' in q: return R_(4 * n[0] ** 3, 3)
    if '겉넓이' in q: return 4 * n[0] ** 2
    raise Exception('유형 못 읽음')
def s_rot(o):
    q = o['q']; n = [int(t) for t in nums(q)[:2]]
    if '직사각형' in q:
        w, h = n; ax_ = '세로' in q.split('을')[1] if '을' in q else True
        r_, hh = (w, h) if '세로 변을 축' in q else (h, w); return r_ * r_ * hh
    if '직각삼각형' in q:
        r_, h_ = n; return R_(r_ * r_ * h_, 3) if '높이 변을 축' in q else R_(h_ * h_ * r_, 3)
    raise Exception('유형 못 읽음')
def s_sphere(o): r = int(nums(o['q'])[0]); return R_(4 * r ** 3, 3) if '부피' in o['q'] else 4 * r ** 2
def s_cuboid(o): w, d_, h = [int(t) for t in nums(o['q'])[:3]]; return 2 * (w * d_ + d_ * h + w * h)
def s_reldeg(o):
    q, ask = o['q'], o['ask']
    if '전체 도수가' in q: return nums(q)[0] * nums(q)[1]
    f, rr = nums(q)[0], nums(q)[1]; return f / rr
def s_stem(o):
    rows = [r_ for r_ in o['q'].split('\n') if '|' in r_ and not r_.startswith('학생')]; vals = []
    for r_ in rows:
        st, lf = r_.split('|', 1); vals += [int(st.strip()) * 10 + int(t) for t in lf.split()]
    ask = o['ask']
    if '전체 학생' in ask: return len(vals)
    if '차는' in ask: return max(vals) - min(vals)
    t_ = int(nums(ask)[0]); return sum(1 for v in vals if v >= t_)
def s_freq(o):
    rows = re.findall(r'(\d+) 이상 ~ (\d+) 미만 : (\d+)', o['q']); ask = o['ask']
    if '전체' in ask: return sum(int(r_[2]) for r_ in rows)
    if '이상인 학생' in ask: t_ = int(nums(ask)[0]); return sum(int(r_[2]) for r_ in rows if int(r_[0]) >= t_)
    best = max(rows, key=lambda r_: int(r_[2])); return R_(int(best[0]) + int(best[1]), 2)
def s_commonfac(o):
    m = re.match(r'x\^2 \+ ax \+ (\d+) 와 x\^2 \+ bx (−|\+) (\d+)', o['q']); p1 = int(m.group(1)); p2 = int(m.group(3)) * (-1 if m.group(2) == '−' else 1); sols = []
    for c in range(1, 100):
        if (c * c + p1) % c == 0 and (c * c + p2) % c == 0:
            aa, bb = R_(c * c + p1, c), R_(c * c + p2, c)
            if aa > 0 and bb > 0 and aa.q == 1 and bb.q == 1: sols.append(aa + bb + c)
    if len(sols) != 1: raise Exception('해가 %s' % sols)
    return sols[0]
def s_repnth(o):
    n_, d_ = [int(t) for t in re.match(r'(\d+)/(\d+)', o['q']).groups()]; k_ = int(re.search(r'아래 (\d+)번째', o['ask']).group(1)); r_ = n_ % d_
    for _ in range(k_): r_ *= 10; dig = r_ // d_; r_ %= d_
    return dig
def s_devvar(o):
    dv = [N0(t) for t in re.findall(r'−?\d+', o['q'].split('편차가')[1].split('k')[0])]; kv = -sum(dv); allv = dv + [kv]; return sum(t * t for t in allv) / 5
def s_twodice(o):
    ask = o['ask']; P = [(i, j) for i in range(1, 7) for j in range(1, 7)]
    if '곱이 홀수' in ask: c = sum(1 for i, j in P if i * j % 2)
    elif '배수' in ask: m_ = int(nums(ask)[0]); c = sum(1 for i, j in P if (i + j) % m_ == 0)
    elif '차가' in ask: m_ = int(nums(ask)[0]); c = sum(1 for i, j in P if abs(i - j) == m_)
    elif '곱이' in ask: m_ = int(nums(ask)[0]); c = sum(1 for i, j in P if i * j == m_)
    elif '합이' in ask and '이상' in ask: m_ = int(nums(ask)[0]); c = sum(1 for i, j in P if i + j >= m_)
    elif '합이' in ask and '이하' in ask: m_ = int(nums(ask)[0]); c = sum(1 for i, j in P if i + j <= m_)
    elif '합이 소수' in ask: c = sum(1 for i, j in P if sp.isprime(i + j))
    elif '합이 짝수' in ask: c = sum(1 for i, j in P if (i + j) % 2 == 0)
    elif '곱이 짝수' in ask: c = sum(1 for i, j in P if i * j % 2 == 0)
    elif '같' in ask: c = sum(1 for i, j in P if i == j)
    else: raise Exception('유형 못 읽음')
    return R_(c, 36)
def s_ballwater(o):
    m = re.search(r'밑면의 반지름이 (\d+) cm.*?반지름 (\d+) cm인 구.*?높이가 (\d+) cm', o['q']); R0, r_, h = [int(t) for t in m.groups()]
    rise = R_(4 * r_ ** 3, 3 * R0 ** 2); x0 = h - rise
    if h < 2 * r_: raise Exception('구가 완전히 잠기지 않음')
    return x0
def s_cuboiddiv(o):
    m = re.search(r'부피가 (\d+)이고 a \+ b \+ c 가 (\d+)의 배수', o['q']); V, M = int(m.group(1)), int(m.group(2)); sols = set()
    for p_ in range(1, V + 1):
        if V % p_: continue
        for q_ in range(p_, V + 1):
            if (V // p_) % q_: continue
            r_ = V // p_ // q_
            if r_ >= q_ and (p_ + q_ + r_) % M == 0: sols.add((p_, q_, r_))
    if len(sols) != 1: raise Exception('조건 만족 직육면체가 %s' % sols)
    p_, q_, r_ = list(sols)[0]; return 2 * (p_ * q_ + q_ * r_ + p_ * r_)
def s_centroid(o): return R_(int(nums(o['q'])[-1]), 3)   # AG:AM=2:1, GD∥BC → GD = BC/3

def s_mulform(o):
    m = re.match(r'(.*?) = x\^2 \+ □x \+ △ 일 때 (□|△)는', o['q']); P = sp.Poly(sp.expand(pe(m.group(1))), x); return P.coeff_monomial(x) if m.group(2) == '□' else P.coeff_monomial(1)
def s_sqexp(o):
    m = re.match(r'(.*?) 을 전개할 때 x의 계수', o['q']); return sp.Poly(sp.expand(pe(m.group(1))), x).coeff_monomial(x)
def s_mksq(o):
    q = o['q'].split(' 가 ')[0]; sols = []
    for v in range(-60, 101):
        e = sp.expand(pe(q.replace('□', '(%d)' % v)))
        if sp.Poly(e, x).degree() == 2 and sp.discriminant(e, x) == 0 and ('양수' not in o['q'] or v > 0): sols.append(v)
    if len(sols) != 1: raise Exception('□ 해가 %s' % sols)
    return sols[0]

HUMAN = {'문자식 세우기'}   # 말로 된 식 세우기: 보기가 말에서 나온 식과 같은지는 사람이 확인

SOLVERS = {
 '소인수분해': s_prime, '약수의 개수': s_ndiv, '최대공약수': s_gcd, '최소공배수': s_lcm, '정수 덧셈·뺄셈': s_arith, '정수 곱셈': s_arith,
 '거듭제곱 부호': s_arith, '혼합 계산': s_arith, '분수 덧셈·뺄셈': s_fracpm, '식의 값': s_subst, '일차식 계산': s_lincoef,
 '순환소수 → 분수': s_rep, '유한소수 판별': s_finite, '순환마디 자리': s_repdigit, '지수법칙': s_prime, '거듭제곱의 거듭제곱': s_prime,
 '단항식 곱셈·나눗셈': s_prime, '다항식 덧셈·뺄셈': s_polyadd, '제곱근': s_sqrt1, '근호 간단히': s_prime, '근호 곱셈': s_sqrt1,
 '분모의 유리화': s_prime, '근호 덧셈·뺄셈': s_prime, '인수분해': s_prime, '합차 인수분해': s_prime,
 '곱셈공식 수 계산': s_arith, '인수분해 이용 계산': s_arith, '일차방정식': s_lineq, '괄호 일차방정식': s_lineq,
 '일차부등식 풀기': s_ineq_mc, '부등식 자연수 해': s_ineq_nat, '연립방정식': s_sys, '이차방정식 풀기': s_quad_big, '제곱근 이용 풀이': s_quad_big,
 '근의 개수': s_disc, '정비례·반비례': s_propa, '사분면': s_quadrant, '기울기·절편': s_slope, '두 점 기울기': s_slope2,
 '이차함수 꼭짓점': s_vertex, '이차함수 최대·최소': s_vertex, '피타고라스': s_pyth,
 '삼각비': s_trig, '경우의 수': s_cases, '확률': s_prob, '대푯값': s_stats, '분산·표준편차': s_stats, '닮음비': s_simil, '삼각형·다각형 각': s_polyang, '원의 성질': s_circle,
 '일차방정식 문장제': s_linword, '해로 계수 찾기 · 적용': s_coefx, '부등식 문장제': s_ineqword, '연립방정식 문장제': s_sysword, '연립방정식 해로 계수 찾기 · 적용': s_syscoef,
 '정비례 그래프 읽기': s_propread, '반비례 그래프 읽기': s_propread, '일차함수 x절편 · 그래프': s_xint, '일차함수 문장제': s_tank, '이차함수 y절편 · 그래프': s_yint,
 '두 점 사이 거리 · 도형': s_dist, '피타고라스 문장제': s_ladder, '삼각비 문장제 · 높이': s_trigword, '삼각비 도형 · 변의 길이': s_trigfig, '확률 문장제 · 적어도': s_atleast,
 '중앙값·최빈값 · 자료': s_medmode, '평균 문장제': s_avgword, '산점도 읽기 · 그래프': s_scatter, '산점도 점수 차 · 그래프': s_scatter, '상관관계 판단 · 그래프': s_corr,
 '합동 조건 고르기 · 도형': s_congcond, '합동 도형 · 대응변': s_cong, '합동 도형 · 대응각': s_cong, '닮음 넓이비 · 도형': s_simil, '닮음 부피비 · 도형': s_simil,
 '이등변삼각형 각 · 도형': s_isos, '평행사변형 각 · 도형': s_para, '원주각·중심각 · 도형': s_inscr, '접선의 길이 · 도형': s_tang,
 '원기둥 부피 · 도형': vol_box, '원뿔 부피 · 도형': vol_box, '회전체 부피 · 도형': s_rot, '구의 부피·겉넓이 · 도형': s_sphere, '직육면체 겉넓이 · 도형': s_cuboid,
 '상대도수 · 자료': s_reldeg, '줄기와 잎 그림 · 자료': s_stem, '도수분포표 읽기 · 자료': s_freq, '공통인 인수 · 적용': s_commonfac, '순환소수의 자리 숫자 · 적용': s_repnth,
 '편차와 분산 · 자료': s_devvar, '두 주사위 확률 · 적용': s_twodice, '구를 넣은 물의 높이 · 도형': s_ballwater, '직육면체와 약수 · 적용': s_cuboiddiv, '곱셈공식 전개': s_mulform, '완전제곱 전개': s_sqexp, '완전제곱식 만들기': s_mksq, '무게중심과 평행선 · 도형': s_centroid,
}

def main():
    d = json.load(open(sys.argv[1])); out = sys.argv[2] if len(sys.argv) > 2 else None
    res = collections.defaultdict(lambda: {'n': 0, 'bad': 0, 'fails': []}); unreg = set()
    for o in d['items']:
        r = res[o['tag']]; r['n'] += 1; msgs = []
        # 공통 검사
        if o.get('c'):
            if not (isinstance(o.get('a'), int) and 0 <= o['a'] < len(o['c'])): msgs.append('정답 번호가 보기 밖')
            if len(set(o['c'])) != len(o['c']): msgs.append('보기가 겹침')
        if o.get('fr') and not (o['fr'][1] >= 1 and math.gcd(abs(o['fr'][0]), o['fr'][1]) == 1): msgs.append('기약분수 아님 %s' % o['fr'])
        if not (o.get('e') or '').strip(): msgs.append('풀이 없음')
        if re.search(r'NaN|undefined|Infinity|null', o['q'] + (o.get('ask') or '')): msgs.append('글자 이상')
        f = SOLVERS.get(o['tag'])
        if o['tag'] in HUMAN: unreg.add(o['tag'])
        elif not f: unreg.add(o['tag'])
        elif f:
            try:
                exp = f(o)
                if o.get('n') is not None: got = R_(o['n']).limit_denominator(10 ** 6) if isinstance(o['n'], float) else sp.Integer(o['n'])
                elif o.get('fr'): got = R_(o['fr'][0], o['fr'][1])
                else: got = o['c'][o['a']]
                if isinstance(exp, str) or isinstance(got, str):
                    if str(exp) != str(got): msgs.append('다시 푼 값 %s ≠ 앱 정답 %s' % (exp, got))
                elif not same(sp.nsimplify(exp), got): msgs.append('다시 푼 값 %s ≠ 앱 정답 %s' % (sp.nsimplify(exp), got))
            except Skip: pass
            except Exception as e: msgs.append('점검 코드가 못 읽음(%s: %s)' % (type(e).__name__, str(e)[:70]))
        if msgs:
            r['bad'] += 1
            if len(r['fails']) < 3: r['fails'].append({'q': whole(o)[:150], 'why': msgs[0][:120]})
    # 개념 연결·한 문제 깊게(고정 문항): 형식만 검사 — 내용은 사람이 확인(PLAN_종합점검 1-3)
    fixed_bad = []
    for grp in ('concept', 'deep'):
        for it in d.get(grp, []):
            c_ = it.get('c') or []
            if len(set(c_)) != len(c_): fixed_bad.append((it['id'], '보기가 겹침'))
            if not (0 <= it.get('a', 0) < len(c_)): fixed_bad.append((it['id'], '정답 번호가 보기 밖'))
            if grp == 'deep' and len(c_) != 5: fixed_bad.append((it['id'], '보기가 5개가 아님'))
            if not (it.get('e') or '').strip(): fixed_bad.append((it['id'], '풀이 없음'))
    print('고정 문항 %d개(개념 연결 %d · 한 문제 깊게 %d) 형식 이상 %d %s' % (len(d.get('concept', [])) + len(d.get('deep', [])), len(d.get('concept', [])), len(d.get('deep', [])), len(fixed_bad), fixed_bad[:5]))
    tot = sum(v['n'] for v in res.values()); bad = sum(v['bad'] for v in res.values())
    for kx, v in sorted(res.items()):
        if v['bad'] or kx in unreg:
            print('%-22s 문제 %4d 실패 %4d %s' % (kx, v['n'], v['bad'], '미등록' if kx in unreg else ''))
            for fl in v['fails'][:2]: print('     ✗', fl['q'], '::', fl['why'])
    print('유형 %d · 미등록 %d · 문제 %d · 실패 %d · 앱 오류 %d' % (len(res), len(unreg), tot, bad, len(d.get('errs', []))))
    if out: json.dump({kx: v for kx, v in res.items()}, open(out, 'w'), ensure_ascii=False, indent=1)
main()
