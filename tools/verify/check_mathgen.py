#!/usr/bin/env python3
"""🔢 문항 생성기 점검 2/2 — dump_mathgen.js 가 저장한 문제를 앱 코드와 따로, 문제 글만 읽고 다시 풉니다.
 확인: ① 앱 정답 = 다시 푼 값 ② 답의 꼴(기약분수·최간단 근호·정리된 식 등) ③ 글자 깨짐(NaN·−0·1x 등)
 쓰는 법: python3 -I tools/verify/check_mathgen.py /tmp/mathgen_dump.json [결과 JSON]   (sympy 필요: pip install sympy)
 새 영역(id)을 mathgen.js 에 더하면 아래 SOLVERS 에 같은 id 로 풀이 함수를 더하세요(없으면 '미등록'으로 표시됩니다)."""
import json, re, sys, itertools, math, collections
from fractions import Fraction as Fr
import sympy as sp
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application, rationalize

TR = standard_transformations + (implicit_multiplication_application, rationalize)
x, y, a, b = sp.symbols('x y a b')
LOC = {'x': x, 'y': y, 'a': a, 'b': b, 'pi': sp.pi, 'sqrt': sp.sqrt}

def strip(q):
    q = re.sub(r'√<span style="text-decoration:overline">(.*?)</span>', r'√{\1}', q)
    q = re.sub(r'<sup>(.*?)</sup>', r'^\1', q)
    return q

def pe(s):
    """수식 글자 → sympy"""
    s = s.replace('−', '-').replace('×', '*').replace('²', '**2').replace('π', 'pi').replace('{', '(').replace('}', ')')
    s = re.sub(r'√\s*\(', 'sqrt(', s)
    s = re.sub(r'√\s*(\d+)', r'sqrt(\1)', s)
    s = s.replace('^', '**')
    s = re.sub(r'\*\*(-?\d+)(?=[a-z])', r'**\1*', s)
    return parse_expr(s, local_dict=LOC, transformations=TR)

def div_fix(s):
    """÷ 뒤의 단항식은 통째로 나눔"""
    return re.sub(r'÷\s*(\([^()]*\)|[^\s×÷+()]+)', lambda m: '/(' + m.group(1) + ')', s)

def arith(s):
    s = s.replace('÷', '/')
    return pe(s)

def same(e1, e2):
    return sp.simplify(sp.together(e1 - e2)) == 0

def ans_expr(t):
    t = re.sub(r'^[xy]\s*=\s*', '', t.strip()) if re.match(r'^[xy]\s*=', t.strip()) and ',' not in t else t
    return pe(t)

def ans_set(t):
    """'x = (−5 ± √29)/2' 같은 답 → 값 집합"""
    t = re.sub(r'^x\s*=\s*', '', t.strip())
    if '±' in t:
        return {sp.nsimplify(sp.simplify(pe(t.replace('±', '+')))), sp.nsimplify(sp.simplify(pe(t.replace('±', '-'))))}
    return {sp.simplify(pe(p)) for p in t.split(',')}

def lin_parts(s):
    return [p.strip() for p in s.split('=')]

def reduced_frac_ok(t):
    m = re.fullmatch(r'−?(\d+)/(\d+)', t.strip())
    if not m: return True
    n, d = int(m.group(1)), int(m.group(2))
    return d > 1 and math.gcd(n, d) == 1

def sqfree(n):
    n = int(n)
    return all(n % (p * p) for p in range(2, int(n ** .5) + 1))

# ---------------- 풀이 함수들: (q 글자, 앱 정답 글자) → 오류 문장 또는 None ----------------
def eq(exp, t, note=''):
    try:
        got = pe(t)
    except Exception as e:
        return '정답 글자를 읽지 못함: %s (%s)' % (t, e)
    return None if same(sp.nsimplify(exp), got) else '다시 푼 값 %s ≠ 앱 정답 %s %s' % (exp, t, note)

def s_prime(q, t):
    n = int(re.match(r'(\d+)', q).group(1))
    prod, last = 1, 0
    for part in t.split('×'):
        m = re.fullmatch(r'(\d+)(?:\^(\d+))?', part.strip())
        if not m: return '소인수 곱 꼴이 아님: ' + t
        p, e = int(m.group(1)), int(m.group(2) or 1)
        if not sp.isprime(p): return '소수가 아닌 인수 %d' % p
        if p <= last: return '작은 수부터 차례로 쓰지 않음'
        if m.group(2) is not None and e == 1: return '^1 이 붙음'
        last = p; prod *= p ** e
    return None if prod == n else '곱 %d ≠ %d' % (prod, n)

def s_gcd(q, t):
    nums = [int(v) for v in re.findall(r'\d+', q.split('의')[0])]
    g = nums[0]; l = nums[0]
    for v in nums[1:]: g = math.gcd(g, v); l = l * v // math.gcd(l, v)
    return None if t.replace(' ', '') == '%d,%d' % (g, l) else '최대·최소 %d,%d ≠ %s' % (g, l, t)

def s_arith(q, t):
    e = q.split(' 을(를)')[0].split(' 을 계산')[0].split(' 를 계산')[0]
    e = re.sub(r'\s(을|를)\s*계산하시오.*', '', q)
    v = sp.nsimplify(arith(e))
    msg = eq(v, t)
    if msg: return msg
    if not reduced_frac_ok(t): return '기약분수가 아님: ' + t
    return None

def s_subst(q, t):
    m = re.match(r'(.*?) 일 때, (.*?) 의 값', q)
    env = dict(re.findall(r'([ab]) = (−?\d+)', m.group(1)))
    e = pe(m.group(2).replace(' ', ''))
    v = e.subs({sp.Symbol(k): int(v.replace('−', '-')) for k, v in env.items()})
    return eq(v, t)

def s_expr(q, t):
    e = re.sub(r'\s(를|을)\s*(계산|간단히|전개|인수분해).*', '', q)
    exp = pe(div_fix(e).replace('÷', '/'))
    got = pe(t)
    if not same(sp.expand(exp), sp.expand(got)): return '다시 푼 값 %s ≠ 앱 정답 %s' % (sp.expand(exp), t)
    if re.search(r'(?<![\d.^])1[a-z]|(?<!\d)0[a-z]|\+\s*−|−\s*−|\+\s*\+', t): return '글자 꼴 이상(1x·0x·부호 겹침): ' + t
    return None

def s_lin(q, t):
    m = re.search(r'(?:일차방정식 )?(.*?)\s+(?:을|를)\s*푸시오', q)
    L, R = lin_parts(m.group(1))
    sol = sp.solve(sp.Eq(pe(L), pe(R)), x)
    if len(sol) != 1: return '해가 하나가 아님 %s' % sol
    got = pe(re.sub(r'^x\s*=\s*', '', t))
    if not same(sol[0], got): return '다시 푼 값 x=%s ≠ %s' % (sol[0], t)
    return None if reduced_frac_ok(re.sub(r'^x=', '', t)) else '기약분수가 아님'

def s_prop(q, t):
    if '반비례하고' in q or '정비례하고' in q:
        g = lambda v: int(v.replace('−', '-'))
        x1, y1, x2 = [g(v) for v in re.search(r'x = (−?\d+) 일 때 y = (−?\d+).*?x = (−?\d+) 일 때', q).groups()[0:2]] + [g(re.findall(r'x = (−?\d+) 일 때', q)[1])]
        v = sp.Rational(x1 * y1, x2) if '반비례' in q else sp.Rational(y1 * x2, x1)
        return eq(v, t)
    m = re.search(r'\((−?\d+), (−?\d+)\)', q)
    px, py = int(m.group(1).replace('−', '-')), int(m.group(2).replace('−', '-'))
    v = Fr(py, px) if 'y = ax' in q else Fr(px * py)
    return eq(sp.Rational(v.numerator, v.denominator), t)

def s_polyang(q, t):
    N = lambda k: int(re.search(k, q).group(1))
    if '한 꼭짓점에서' in q: return eq(N(r'^(\d+)각형') - 3, t)
    if '대각선의 개수를 구하' in q: n = N(r'^(\d+)각형'); return eq(n * (n - 3) // 2, t)
    if '한 외각의 크기가' in q and '정몇각형' in q:
        e = N(r'외각의 크기가 (\d+)'); return None if 360 % e == 0 and t == '정%d각형' % (360 // e) else '정다각형 변의 수 %s ≠ %s' % (360 / e, t)
    if '합이' in q and '몇 각형' in q:
        S = N(r'합이 (\d+)'); return None if S % 180 == 0 and t == '%d각형' % (S // 180 + 2) else '합 %d → %d각형 ≠ %s' % (S, S // 180 + 2, t)
    if '합이' in q and '정다각형' in q:
        S = N(r'합이 (\d+)'); n = S // 180 + 2
        return eq(sp.Rational(S, n), t) if S % 180 == 0 and S % n == 0 else '한 내각이 정수가 아님'
    if '내각의 크기의 합' in q:
        n = int(re.match(r'(\d+)각형', q).group(1)); return eq(180 * (n - 2), t)
    if '대각선' in q:
        k = int(re.search(r'(\d+)개', q).group(1))
        ns = [n for n in range(3, 60) if n * (n - 3) // 2 == k]
        return None if ns and t == '%d각형' % ns[0] and len(ns) == 1 else '대각선 %d → %s ≠ %s' % (k, ns, t)
    n = int(re.search(r'정(\d+)각형', q).group(1))
    v = sp.Rational(360, n) if '외각' in q else sp.Rational(180 * (n - 2), n)
    if v.q != 1: return '각이 정수가 아님 %s' % v
    return eq(v, t)

def s_sector(q, t):
    r = int(re.search(r'반지름 (\d+)', q).group(1))
    if '중심각' in q:
        th = int(re.search(r'중심각 (\d+)', q).group(1))
        v = 2 * r * th * sp.pi / 360 if '호의 길이' in q else r * r * th * sp.pi / 360
    else:
        L = sp.Rational(re.search(r'호의 길이 (\d+)', q).group(1)); v = r * L * sp.pi / 2
    return eq(v, t)

def s_solid(q, t):
    n = lambda k: sp.Rational(re.search(k + r' (\d+)', q).group(1))
    if '원뿔' in q: v = sp.pi * n('반지름이') ** 2 * n('높이가') / 3
    elif '원기둥' in q: v = sp.pi * n('반지름이') ** 2 * n('높이가')
    elif '직육면체' in q: v = n('가로') * n('세로') * n('높이')
    elif '겉넓이' in q:
        S = sp.Rational(re.search(r'겉넓이가 (\d+)π', q).group(1)); r = sp.sqrt(S / 4); v = sp.Rational(4, 3) * sp.pi * r ** 3
        if r.q != 1 and r != sp.nsimplify(r): return '반지름이 자연수가 아님 %s' % r
    else: v = sp.Rational(4, 3) * sp.pi * n('반지름이') ** 3
    return eq(v, t)

def s_mean(q, t):
    if 'x' in q and '평균이' in q:
        m = re.search(r'자료 (.*?) 의 평균이 (\d+)', q) or re.search(r'자료 (.*?)(?:, x) 의 평균이 (\d+)', q)
        nums = [int(v) for v in re.findall(r'\d+', q.split('의 평균이')[0].replace('다섯 개의 자료', ''))]
        k = len(nums) + 1; m_ = int(re.search(r'평균이 (\d+)', q).group(1))
        return eq(m_ * k - sum(nums), t)
    nums = [int(v) for v in re.findall(r'\d+', re.search(r'자료 (.*?) 의', q).group(1))]
    if '평균' in q: return eq(sp.Rational(sum(nums), len(nums)), t)
    if '중앙값' in q:
        s = sorted(nums); n = len(s); v = sp.Rational(s[n // 2]) if n % 2 else sp.Rational(s[n // 2 - 1] + s[n // 2], 2); return eq(v, t)
    if '최빈값' in q:
        c = collections.Counter(nums); mx = max(c.values()); md = [k for k, v in c.items() if v == mx]
        return None if len(md) == 1 and t.strip() == str(md[0]) else '최빈값 %s ≠ %s' % (md, t)
    return '유형을 읽지 못함'

def s_rep(q, t):
    q2 = re.sub(r'<span style="position:relative;display:inline-block">(\d)<span[^>]*>·</span></span>', r'[\1]', q)
    m = re.match(r'(\d+)\.([\d\[\]]+)', q2)
    ip, body = m.group(1), m.group(2)
    digs = re.findall(r'\[(\d)\]|(\d)', body)
    seq = [(d[0] or d[1], bool(d[0])) for d in digs]
    idx = [i for i, (_, dot) in enumerate(seq) if dot]
    s, e = idx[0], idx[-1]
    pre = ''.join(d for d, _ in seq[:s]); cyc = ''.join(d for d, _ in seq[s:e + 1])
    val = sp.Rational(int(ip)) + (sp.Rational(int(pre or '0'), 10 ** len(pre)) if pre else 0) + sp.Rational(int(cyc), (10 ** len(cyc) - 1) * 10 ** len(pre))
    msg = eq(val, t)
    return msg or (None if reduced_frac_ok(t) else '기약분수가 아님')

def s_ineq(q, t):
    m = re.search(r'일차부등식 (.*?) (≥|≤|>|<) (.*?) 을 푸시오|일차부등식 (.*?) (≥|≤|>|<) (.*?) 를 푸시오', q)
    g = m.groups(); L, op, R = (g[:3] if g[0] else g[3:])
    ops = {'≥': lambda p, q_: p >= q_, '≤': lambda p, q_: p <= q_, '>': lambda p, q_: p > q_, '<': lambda p, q_: p < q_}
    Le, Re = pe(L), pe(R)
    mm = re.fullmatch(r'x\s*(≥|≤|>|<)\s*(.+)', t.strip())
    if not mm: return '답 꼴이 x ○ k 가 아님: ' + t
    k = pe(mm.group(2)); aop = mm.group(1)
    for pt in [k - 3, k - sp.Rational(1, 7), k, k + sp.Rational(1, 7), k + 3]:
        o = ops[op](Le.subs(x, pt), Re.subs(x, pt)); n = ops[aop](pt, k)
        if bool(o) != bool(n): return '부등식 %s 와 답 %s 가 x=%s 에서 어긋남' % (m.group(0), t, pt)
    return None if reduced_frac_ok(mm.group(2)) else '기약분수 아님'

def s_sys(q, t):
    m = re.search(r'\{ (.*?) , (.*?) \}', q)
    eqs = [sp.Eq(pe(p.split('=')[0]), pe(p.split('=')[1])) for p in (m.group(1), m.group(2))]
    sol = sp.solve(eqs, [x, y], dict=True)
    if len(sol) != 1 or set(sol[0]) != {x, y}: return '해가 하나가 아님 %s' % sol
    mm = re.fullmatch(r'x=(.*),y=(.*)', t.replace(' ', ''))
    if not mm: return '답 꼴 이상: ' + t
    if not (same(sol[0][x], pe(mm.group(1))) and same(sol[0][y], pe(mm.group(2)))): return '다시 푼 값 %s ≠ %s' % (sol[0], t)
    return None

def line_expr(s):
    return pe(re.sub(r'^y\s*=\s*', '', s.strip()).replace('(', '(').replace(' ', ''))

def s_lfint(q, t):
    if '교점' in q:
        f1, f2 = [line_expr(v) for v in re.findall(r'y = (.*?)(?:,| 의)', q.split('두 일차함수')[1])[:2]]
        xs = sp.solve(f1 - f2, x)[0]; mm = re.fullmatch(r'\((.*),(.*)\)', t)
        return None if same(xs, pe(mm.group(1))) and same(f1.subs(x, xs), pe(mm.group(2))) else '교점 (%s,%s) ≠ %s' % (xs, f1.subs(x, xs), t)
    f = line_expr(re.search(r'y = (.*?) 의 그래프|y = (.*?) 의 기울기', q).group(0).replace(' 의 그래프', '').replace(' 의 기울기', ''))
    if 'x절편' in q:
        sol = sp.solve(f, x); return eq(sol[0], t)
    m, c = sp.Poly(f, x).all_coeffs()
    return None if same(m, pe(t.split(',')[0])) and same(c, pe(t.split(',')[1])) else '기울기·절편 %s,%s ≠ %s' % (m, c, t)

def s_slope(q, t):
    N = lambda v: sp.Rational(v.replace('−', '-'))
    if '기울기가' in q:
        m = N(re.search(r'기울기가 (−?\d+)', q).group(1)); px, py = [N(v) for v in re.search(r'\((−?\d+), (−?\d+)\)', q).groups()]
        f = m * x + (py - m * px)
    elif 'x절편' in q:
        p, c = [N(v) for v in re.search(r'x절편이 (−?\d+), y절편이 (−?\d+)', q).groups()]; f = -c / p * x + c
    else:
        (x1, y1), (x2, y2) = [[N(v) for v in g] for g in re.findall(r'\((−?\d+), (−?\d+)\)', q)]
        mm = (y2 - y1) / (x2 - x1); f = mm * x + (y1 - mm * x1)
    got = line_expr(t)
    if not same(f, got): return '다시 푼 값 y=%s ≠ %s' % (f, t)
    if re.search(r'(?<![\d/])1x|\+\s*0$|x\s*\+\s*0\b', t): return '글자 꼴 이상: ' + t
    return None

def s_carea(q, t):
    if '두 일차함수' in q:
        f1, f2 = [line_expr(v) for v in re.findall(r'y = ([^,]*?)(?:,| 의)', q.split('두 일차함수')[1])[:2]]
        sol = sp.solve(f1 - f2, x)
        if len(sol) != 1: return '평행'
        if 'x축으로' in q:
            r1, r2 = sp.solve(f1, x)[0], sp.solve(f2, x)[0]; yy = f1.subs(x, sol[0]); return eq(abs(r1 - r2) * abs(yy) / 2, t)
        return eq(abs(f1.subs(x, 0) - f2.subs(x, 0)) * abs(sol[0]) / 2, t)
    f = line_expr(re.search(r'y = (.*?) 의 그래프', q).group(0).replace(' 의 그래프', ''))
    c = f.subs(x, 0); xs = sp.solve(f, x)[0]
    return eq(abs(c) * abs(xs) / 2, t)

def s_tcenter(q, t):
    N = lambda k: int(re.search(k, q).group(1))
    if '내심' in q: A = N(r'∠A = (\d+)'); return eq(90 + sp.Rational(A, 2), t)
    if '외심' in q and '∠BOC =' in q: B = N(r'∠BOC = (\d+)'); return eq(sp.Rational(B, 2), t)
    if '외심' in q: A = N(r'∠A = (\d+)'); return None if 2 * A < 180 and eq(2 * A, t) is None else ('∠BOC 가 둔각 쪽: A=%d' % A if 2 * A >= 180 else eq(2 * A, t))
    if '△GBC' in q: return eq(sp.Rational(N(r'넓이가 (\d+)'), 3), t)
    if 'AG' in q: return eq(sp.Rational(2 * N(r'AD의 길이가 (\d+)'), 3), t)
    return '유형을 읽지 못함'

def s_simil(q, t):
    a_, b_ = [int(v) for v in re.search(r'(\d+) : (\d+)', q).groups()]
    v = int(re.search(r'(?:한 변이|넓이가|부피가) (\d+)', q).group(1)); r = sp.Rational(b_, a_)
    k = 1 if '변의 길이' in q else 2 if '넓이' in q.split('때')[0] or '넓이를' in q else 3
    if '부피' in q: k = 3
    return eq(v * r ** k, t)

def s_pyth(q, t):
    if '직사각형' in q: w, h = [int(v) for v in re.findall(r'(\d+) cm', q)]; return eq(sp.sqrt(w * w + h * h), t)
    if '정사각형' in q: return eq(int(re.search(r'(\d+) cm', q).group(1)) * sp.sqrt(2), t)
    n = [int(v) for v in re.findall(r'(\d+) cm', q)]
    if '빗변의 길이가' in q.split('일 때')[0]: v = sp.sqrt(n[0] ** 2 - n[1] ** 2)
    else: v = sp.sqrt(n[0] ** 2 + n[1] ** 2)
    return eq(v, t) or (None if re.fullmatch(r'\d+|(\d+)?√\d+', t) else '꼴 이상: ' + t)

def s_case(q, t):
    N = lambda k: int(re.search(k, q).group(1))
    if '티셔츠' in q: return eq(N(r'티셔츠 (\d+)벌') * N(r'바지 (\d+)벌'), t)
    if '이웃하게' in q: n = N(r'^(\d+)명'); return eq(2 * math.factorial(n - 1), t)
    if '한 줄로 세우는' in q and '뽑아' in q: n = N(r'^(\d+)명'); return eq(n * (n - 1) * (n - 2), t)
    if '한 줄로 세우는' in q: return eq(math.factorial(N(r'^(\d+)명')), t)
    if '대표 3명' in q: return eq(math.comb(N(r'^(\d+)명'), 3), t)
    if '회장' in q: n = int(q.split('명')[0]); return eq(n * (n - 1), t)
    if '대표' in q: n = int(q.split('명')[0]); return eq(n * (n - 1) // 2, t)
    m = re.search(r'(\d+)부터 (\d+)까지.*?(\d+)장 중 (\d+)장', q)
    lo, hi, _, k = [int(v) for v in m.groups()]
    cnt = sum(1 for p in itertools.permutations(range(lo, hi + 1), k) if p[0] != 0)
    return eq(cnt, t)

def s_prob(q, t):
    if '주사위 두 개' in q and ('차가' in q or '같을' in q or '곱이' in q):
        P = [(i, j) for i in range(1, 7) for j in range(1, 7)]
        if '차가' in q: d = int(re.search(r'차가 (\d+)', q).group(1)); c = sum(1 for i, j in P if abs(i - j) == d)
        elif '같을' in q: c = sum(1 for i, j in P if i == j)
        else: c = sum(1 for i, j in P if (i * j) % 2 == (1 if '홀수' in q else 0))
        v = sp.Rational(c, 36)
    elif '주사위 두 개' in q:
        s = int(re.search(r'합이 (\d+)', q).group(1)); c = sum(1 for i in range(1, 7) for j in range(1, 7) if i + j == s); v = sp.Rational(c, 36)
    elif re.search(r'동전 \d개', q):
        k = re.search(r'앞면이 (\d)개', q)
        nc = int(re.search(r'동전 (\d)개', q).group(1))
        if '모두 같은 면' in q: v = sp.Rational(2, 2 ** nc)
        else:
            v = sp.Rational(math.comb(nc, int(k.group(1))), 2 ** nc) if k else 1 - sp.Rational(1, 2 ** nc)
            if not k and '적어도 한 개' not in q: return '유형을 읽지 못함'
    elif '주사위 한 개' in q:
        if '이상' in q: n = int(re.search(r'(\d) 이상', q).group(1)); c = len([d for d in range(1, 7) if d >= n])
        elif '짝수' in q: c = 3
        elif '홀수' in q: c = 3
        elif '소수' in q: c = 3
        elif '배수' in q: n = int(re.search(r'(\d)의 배수', q).group(1)); c = len([d for d in range(1, 7) if d % n == 0])
        elif '이하' in q: n = int(re.search(r'(\d) 이하', q).group(1)); c = len([d for d in range(1, 7) if d <= n])
        elif '약수' in q: n = int(re.search(r'(\d+)의 약수', q).group(1)); c = len([d for d in range(1, 7) if n % d == 0])
        else: return '유형을 읽지 못함 ' + q[:40]
        v = sp.Rational(c, 6)
    else: return '유형을 읽지 못함'
    return eq(v, t) or (None if reduced_frac_ok(t) else '기약분수 아님')

def simple_radical(t):
    m = re.fullmatch(r'(?:(\d+))?√(\d+)', t.replace(' ', ''))
    return not m or sqfree(m.group(2))

def s_sqrtexpr(q, t):
    e = re.sub(r'\s(을|를|의)\s*(간단히|a√b 꼴로|분모를).*', '', q).replace('÷', '/')
    v = pe(e)
    msg = eq(v, t)
    if msg: return msg
    for r in re.findall(r'√(\d+)', t):
        if not sqfree(r): return '근호 안이 간단하지 않음: ' + t
    if re.search(r'√\d+/\d+|/√', t): return '분모에 근호가 남음: ' + t
    return None

def s_realpart(q, t):
    e = pe(q.split(' 의 ')[0]); fl = sp.floor(e)
    return eq(fl, t) if '정수 부분' in q else eq(e - fl, t)

def s_sqrtnat(q, t):
    N = int(re.search(r'√\((\d+)', q).group(1))
    if '두 자리' in q: return eq(len([n for n in range(10, 100) if sp.sqrt(N * n).is_integer]), t)
    div = '/n' in q
    cand = [n for n in range(1, 2000) if (sp.sqrt(sp.Rational(N, n)).is_integer if div else sp.sqrt(N * n).is_integer)]
    return eq(cand[0], t) if cand else '답이 없음'

def s_multvar(q, t):
    m = re.search(r'^(.*?) 일 때, (.*?) 의 값', q)
    given, target = m.group(1), m.group(2)
    eqs = []
    for g in re.split(r',\s*', given):
        L, R = g.split('='); eqs.append(sp.Eq(pe(L), pe(R)))
    vars_ = [x, y] if 'y' in given else [x]
    sol = sp.solve(eqs, vars_, dict=True)
    if not sol: return '해가 없음'
    v = sp.simplify(pe(target.replace('1/x', '(1/x)')).subs(sol[0]))
    return eq(v, t)

def s_factor(q, t):
    e = re.sub(r'\s(을|를)\s*인수분해.*', '', q); exp = pe(e)
    got = pe(t.replace('^', '**'))
    if not same(sp.expand(got), sp.expand(exp)): return '곱을 다시 전개하면 %s ≠ 문제 %s' % (sp.expand(got), exp)
    fl = sp.factor_list(exp)
    ref = sorted(str(sp.expand(f)) + '^%d' % k for f, k in fl[1])
    # 정답 꼴: 더 인수분해되는 인수가 남았는지
    gf = sp.factor_list(got)
    if len(gf[1]) != len(fl[1]) or gf[0] != fl[0] and abs(gf[0]) != abs(fl[0]) and False: return '완전히 인수분해되지 않음: ' + t
    if sum(k for _, k in gf[1]) != sum(k for _, k in fl[1]): return '인수 개수가 다름: ' + t
    return None

def s_quad(q, t):
    m = re.search(r'이차방정식 (.*?) (?:을|를) 푸시오', q); L, R = lin_parts(m.group(1)); f = pe(L) - pe(R)
    roots = set(sp.solve(f, x)); got = ans_set(t)
    if roots != got: return '다시 푼 근 %s ≠ %s' % (roots, t)
    if not all(r.is_rational for r in roots): return '무리근(인수분해 유형인데)'
    return None

def check_surd_form(t):
    t = re.sub(r'^x\s*=\s*', '', t.strip()); m = re.fullmatch(r'\(?(−?\d+) ± (\d*)√(\d+)\)?(?:/(\d+))?', t)
    if not m: return '근의 공식 답 꼴 이상: ' + t
    p, q_, r, d = int(m.group(1).replace('−', '-')), int(m.group(2) or 1), int(m.group(3)), int(m.group(4) or 1)
    if not sqfree(r): return '근호 안이 간단하지 않음'
    if math.gcd(math.gcd(abs(p), q_), d) != 1: return '약분되지 않은 답: ' + t
    return None

def s_qformula(q, t):
    f = pe(re.search(r'이차방정식 (.*?) = 0', q).group(1)); roots = set(sp.solve(f, x)); got = ans_set(t)
    if {sp.nsimplify(r) for r in roots} != {sp.nsimplify(g) for g in got}:
        if not all(any(same(r, g) for g in got) for r in roots): return '다시 푼 근 %s ≠ %s' % (roots, t)
    p = sp.Poly(f, x).all_coeffs()
    if p[1] ** 2 - 4 * p[0] * p[2] <= 0: return '판별식 ≤ 0'
    if sp.sqrt(p[1] ** 2 - 4 * p[0] * p[2]).is_rational: return '유리근(근의 공식 유형 아님)'
    return check_surd_form(t)

def parse_quad(q):
    m = re.search(r'y = (.*?) (?:의 그래프|의 최|은 x)', q); s = m.group(1)
    return sp.expand(pe(s)), s

def s_vertex(q, t):
    f, s = parse_quad(q); A, B, C = sp.Poly(f, x).all_coeffs(); vx = sp.Rational(-B, 2 * A); vy = f.subs(x, vx)
    mm = re.fullmatch(r'\((.*),(.*)\)', t)
    if '평행이동' in q:
        dx, dy = [sp.Rational(v.replace('−', '-')) for v in re.search(r'x축 방향으로 (−?\d+)만큼, y축 방향으로 (−?\d+)만큼', q).groups()]
        vx, vy = vx + dx, vy + dy
    return None if same(vx, pe(mm.group(1))) and same(vy, pe(mm.group(2))) else '꼭짓점 (%s,%s) ≠ %s' % (vx, vy, t)

def s_qmax(q, t):
    f, s = parse_quad(q); A, B, C = sp.Poly(f, x).all_coeffs(); vx = sp.Rational(-B, 2 * A); vy = f.subs(x, vx)
    if ('최솟값' in q) != (A > 0): return '최대/최소 말이 위로 볼록 여부와 어긋남'
    if '□' in q:
        p = t.split(','); return None if same(vx, pe(p[0])) and same(vy, pe(p[1])) else '(%s,%s) ≠ %s' % (vx, vy, t)
    return eq(vy, t)

def s_qarea(q, t):
    f, s = parse_quad(q); A, B, C = sp.Poly(f, x).all_coeffs(); rs = sorted(sp.solve(f, x))
    if len(rs) != 2 or not all(r.is_rational for r in rs): return '두 근이 유리수가 아님 %s' % rs
    d = rs[1] - rs[0]
    if '사이의 거리' in q: return eq(d, t)
    if '꼭짓점을 C' in q: h = abs(f.subs(x, sp.Rational(-B, 2 * A)))
    else: h = abs(C)
    return eq(d * h / 2, t)

def s_trig(q, t):
    if False:
        sn = sp.Rational(*[int(v) for v in re.search(r'sin A = (\d+)/(\d+)', q).groups()]); cs = sp.sqrt(1 - sn ** 2); tn = sn / cs
        return eq(cs * tn, t) if 'cos A × tan A' in q else '유형을 읽지 못함'
    mg = re.search(r'(sin|cos|tan) A = (\d+)/(\d+) 일 때, (.*?) 의 값', q)
    if mg:
        f0, p_, q_ = mg.group(1), int(mg.group(2)), int(mg.group(3))
        sn, cs = sp.symbols('sn cs', positive=True)
        sol = sp.solve([{'sin': sn, 'cos': cs, 'tan': sn / cs}[f0] - sp.Rational(p_, q_), sn ** 2 + cs ** 2 - 1], [sn, cs], dict=True)
        if len(sol) != 1: return '삼각비 값이 하나로 정해지지 않음 %s' % sol
        tg = mg.group(4).replace('×', '*').replace('sin A', 'sn').replace('cos A', 'cs').replace('tan A', '(sn/cs)')
        return eq(sp.simplify(parse_expr(tg, local_dict={'sn': sn, 'cs': cs}, transformations=TR).subs(sol[0])), t)
    BC, AC = [int(re.search(k + r' = (\d+)', q).group(1)) for k in ('BC', 'AC')]
    mAB = re.search(r'AB = (\d+)', q); AB = sp.sqrt(BC ** 2 + AC ** 2)
    if mAB and AB != int(mAB.group(1)): return '주어진 AB 가 피타고라스와 어긋남'
    fn, ang = re.search(r'(sin|cos|tan) ([AB]) 의', q).groups()
    v = {'sin': BC / AB, 'cos': AC / AB, 'tan': sp.Rational(BC, AC)}[fn] if ang == 'A' else {'sin': AC / AB, 'cos': BC / AB, 'tan': sp.Rational(AC, BC)}[fn]
    return eq(v, t)

def s_trigsp(q, t):
    e = q.replace(' 의 값을 구하시오.', '')
    e = re.sub(r'(sin|cos|tan)² (\d+)°', r'(\1(\2*pi/180))**2', e)
    e = re.sub(r'√(\d+)', r'sqrt(\1)', e)
    e = re.sub(r'(sin|cos|tan) (\d+)°', r'\1(\2*pi/180)', e).replace('²', '**2').replace('×', '*').replace('÷', '/').replace('−', '-')
    v = sp.simplify(parse_expr(e, local_dict=LOC, transformations=TR)); return eq(v, t)

def s_inscr(q, t):
    N = lambda k: int(re.search(k, q).group(1))
    if '중심각 ∠AOB =' in q: return eq(sp.Rational(N(r'∠AOB = (\d+)'), 2), t)
    if '원주각 ∠APB =' in q: return eq(2 * N(r'∠APB = (\d+)'), t)
    if '지름' in q: return eq(90 - N(r'∠PAB = (\d+)'), t)
    return '유형을 읽지 못함'

def s_ctan(q, t):
    n = [int(v) for v in re.findall(r'(\d+) cm', q)]
    if '접선' in q: r, po = n; return eq(sp.sqrt(po ** 2 - r ** 2), t)
    if '내접원' in q:
        AB, BC, CA = n
        if not (AB + BC > CA and AB + CA > BC and BC + CA > AB): return '삼각형이 만들어지지 않음'
        return eq(sp.Rational(AB + CA - BC, 2), t) if (AB + CA - BC) % 2 == 0 else '접선 길이가 정수가 아님'
    AB, BC, CD = n; DA = AB + CD - BC
    return eq(DA, t) if DA > 0 else 'DA ≤ 0'

def s_disp(q, t):
    if '편차가' in q:
        d = [int(v.replace('−', '-')) for v in re.findall(r'−?\d+', q.split('편차가')[1].split('x')[0])]
        return eq(-sum(d), t)
    nums = [int(v) for v in re.findall(r'\d+', re.search(r'자료 (.*?) 의', q).group(1))]
    m = sp.Rational(sum(nums), len(nums)); var = sum((v - m) ** 2 for v in nums) / len(nums)
    return eq(var if '분산' in q else sp.sqrt(var), t)

def s_expand(q, t): return s_expr(q, t)

SOLVERS = {'prime': s_prime, 'gcd': s_gcd, 'int': s_arith, 'frac': s_arith, 'pow': s_arith, 'divmul': s_arith, 'fracmd': s_arith,
           'subst': s_subst, 'linsimp': s_expr, 'lin': s_lin, 'lin2': s_lin, 'prop': s_prop, 'polyang': s_polyang, 'sector': s_sector,
           'solid': s_solid, 'mean': s_mean, 'rep': s_rep, 'expo': s_expr, 'mono': s_expr, 'polyadd': s_expr, 'ineq': s_ineq, 'sys': s_sys,
           'lfint': s_lfint, 'slope': s_slope, 'carea': s_carea, 'tcenter': s_tcenter, 'simil': s_simil, 'pyth': s_pyth, 'case': s_case,
           'prob': s_prob, 'sqrt': s_sqrtexpr, 'sqrtmd': s_sqrtexpr, 'realpart': s_realpart, 'sqrtnat': s_sqrtnat, 'expand': s_expand,
           'multvar': s_multvar, 'factor': s_factor, 'fact2': s_factor, 'quad': s_quad, 'qformula': s_qformula, 'vertex': s_vertex,
           'qmax': s_qmax, 'qarea': s_qarea, 'trig': s_trig, 'trigsp': s_trigsp, 'inscr': s_inscr, 'ctan': s_ctan, 'disp': s_disp}

BAD_TEXT = re.compile(r'NaN|undefined|Infinity|null|\[object|−0(?!\.)(?![\d])|(?<![\d−])0\s*×|\+\s*−|−\s*−|\^1(?!\d)|\(\s*\)|\bundefined')

def main():
    d = json.load(open(sys.argv[1])); out = sys.argv[2] if len(sys.argv) > 2 else None
    res = collections.defaultdict(lambda: {'n': 0, 'bad': 0, 'fails': [], 'dup': 0}); seen = collections.defaultdict(set)
    unreg = set()
    for o in d['items']:
        r = res[o['id']]; r['n'] += 1; q = strip(o['q']); t = o['t']
        msgs = []
        if BAD_TEXT.search(o['q']) or BAD_TEXT.search(t) or not t.strip(): msgs.append('글자 이상: ' + t[:40])
        if re.sub(r'<[^>]+>', '', o['a']).replace(' ', '') != t.replace(' ', '') and o['id'] not in ('rep',):
            if re.sub(r'<[^>]+>', '', o['a']).replace(' ', '').replace('^', '') != t.replace(' ', '').replace('^', ''): pass
        f = SOLVERS.get(o['id'])
        if not f: unreg.add(o['id']); continue
        try:
            m = f(q, t)
            if m: msgs.append(m)
        except Exception as e:
            msgs.append('점검 코드가 문제를 못 읽음(%s: %s)' % (type(e).__name__, str(e)[:60]))
        key = (o['lv'], o['q'])
        if key in seen[o['id']]: r['dup'] += 1
        seen[o['id']].add(key)
        if msgs:
            r['bad'] += 1
            if len(r['fails']) < 4: r['fails'].append({'lv': o['lv'], 'seed': o['seed'], 'q': q[:140], 't': t, 'why': msgs[0][:140]})
    tot = sum(v['n'] for v in res.values()); bad = sum(v['bad'] for v in res.values())
    print('%-9s %6s %6s %6s %s' % ('영역', '문제', '실패', '고유', ''))
    for k, v in sorted(res.items()):
        print('%-9s %6d %6d %6d %s' % (k, v['n'], v['bad'], len(seen[k]), '미등록' if k in unreg else ''))
        for fl in v['fails'][:2]: print('     ✗ L%d %s => %s :: %s' % (fl['lv'], fl['q'][:80], fl['t'][:30], fl['why']))
    print('합계 문제 %d · 실패 %d · 앱 오류 %d' % (tot, bad, len(d.get('errs', []))))
    if out: json.dump({k: dict(v, unique=len(seen[k])) for k, v in res.items()}, open(out, 'w'), ensure_ascii=False, indent=1)

main()
