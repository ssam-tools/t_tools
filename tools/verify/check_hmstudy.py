#!/usr/bin/env python3
"""📐 고1 수학 노트 학생용 자료 점검 — dump_hmstudy.js 가 내보낸 문제를 앱 코드와 따로 다시 풉니다.
 확인: ① 답 식(at) = 문제를 다시 푼 값(z)  ② 화면에 보이는 답(ans)·보기(ch[ok])의 글을 읽어도 같은 값  ③ 4지선다는 정답이 하나뿐(글로 된 보기는 at "#번호")
       ④ 문제·힌트·풀이 칸이 비지 않음 ⑤ 인수분해 답(fz)은 끝까지 쪼갰는지, 개념 카드의 '따라 풀기' 답과 카드에 쓴 등식(ck)
       ⑥ 영상 칸 형식 — --online 이면 유튜브 oEmbed 로 영상이 실제로 있고 EBS 공식 채널 주소가 맞는지도 봄(이름만 비슷한 채널은 걸러짐)
 쓰는 법: node tools/verify/dump_hmstudy.js /tmp/hmstudy.json && python3 -I tools/verify/check_hmstudy.py /tmp/hmstudy.json [--online]   (sympy 필요)"""
import itertools, json, re, sys, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
import sympy as sp
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application

TR = standard_transformations + (implicit_multiplication_application,)
x, y, a, b, c, k = sp.symbols('x y a b c k')
CH = {'EBSi': '@EBS_i', 'EBSMath': '@EBS_Math', 'EBS 수학의 답': '@EBSLearning'}   # 영상 표기 → 공식 채널 주소
# ── 다시 푸는 데 쓰는 도구 (자료의 z 칸에서 부름) ──
def _pts(e): return sp.Poly(sp.expand(e), x)
def und(e, vs):                       # x에 대한 항등식 e = 0 의 계수
    sol = sp.solve(_pts(e).coeffs(), vs, dict=True)[0]; return [sol[v] for v in vs]
def root(e): return sorted(sp.roots(_pts(e)), key=lambda r: (sp.re(r).evalf(), sp.im(r).evalf()))
def rroot(e): return [r for r in root(e) if r.is_real]
def ineq(*rels):                      # 여러 부등식의 공통 해
    v = sorted(set().union(*[q.free_symbols for q in rels]), key=str)[0]
    s = sp.S.Reals
    for q in rels: s = s.intersect(sp.solve_univariate_inequality(q, v, relational=False, domain=sp.S.Reals) if not q.has(sp.Abs)
                                   else sp.solveset(q.subs(v, _r), _r, sp.S.Reals))
    return s
def mnx(f, lo=-sp.oo, hi=sp.oo):      # (최솟값, 최댓값)
    d = sp.Interval(lo, hi); g = f.subs(x, _r)
    return sp.minimum(g, _r, d), sp.maximum(g, _r, d)
def sysol(es): return [sp.Tuple(s[x], s[y]) for s in sp.solve(es, [x, y], dict=True)]
def pick(bs):                         # 보기 중 참인 것이 하나일 때 그 번호
    hit = [i for i, v in enumerate(bs) if v]; assert len(hit) == 1, f'참인 보기 {hit}'; return f'#{hit[0]}'
def mxtrue():                         # 행렬 성질 네 가지를 작은 행렬로 모두 대 봄
    M = [sp.Matrix(2, 2, t) for t in itertools.product((0, 1), repeat=4)]; O = sp.zeros(2, 2)
    T = [lambda A, B: A*B == B*A, lambda A, B: (A+B)**2 == A**2+2*A*B+B**2, lambda A, B: A*B != O or A == O or B == O, lambda A, B: A+B == B+A]
    return pick([all(t(A, B) for A in M for B in M) for t in T])
_r = sp.Symbol('r', real=True)
NS = {'x': x, 'y': y, 'a': a, 'b': b, 'c': c, 'k': k, 'i': sp.I, 'nPr': sp.ff}
for _n in 'expand cancel quo rem factor Rational sqrt I simplify solve diff discriminant interpolate factorint divisors factorial binomial Matrix zeros Abs'.split(): NS[_n] = getattr(sp, _n)
for _f in (und, root, rroot, ineq, mnx, sysol, pick, mxtrue, itertools.product, itertools.permutations, itertools.combinations): NS[_f.__name__] = _f
PY = dict(NS)                         # z·ck 를 계산할 때의 이름

def txt(h):
    s = re.sub(r'<span class="hmsMx">(.*?</i></span>)</span>', lambda m: 'Matrix([' + ','.join('[' + ','.join(re.findall(r'<i>(.*?)</i>', q)) + ']' for q in m[1].split('</span><span>')) + '])', h)
    s = re.sub(r'<span class="hmsRt">(.*?)</span>', r'sqrt(\1)', s)          # 분수 안의 근호 먼저
    s = re.sub(r'<span class="hmsFr"><i>(.*?)</i><i>(.*?)</i></span>', r'((\1)/(\2))', s)
    s = re.sub(r'√(\d+)', r'sqrt(\1)', s)
    s = re.sub(r'<sup>(.*?)</sup>', r'**(\1)', s)
    s = re.sub(r'<[^>]+>', '', s).replace('&lt;', '<').replace('&gt;', '>')
    s = s.replace('−', '-').replace('×', '*').replace('·', '*').replace('÷', '/').replace('≤', '<=').replace('≥', '>=')
    return s.strip()

def val(s): return parse_expr(txt(s), local_dict=NS, transformations=TR)

def rng(s):                           # "-1 < x <= 3 or x > 5" → 집합
    out = sp.S.EmptySet
    for part in re.split(r'\s*(?:또는|or)\s*', s):
        q = re.split(r'(<=|>=|<|>)', part); t = sp.S.Reals
        for u, op, v in zip(q[0::2], q[1::2], q[2::2]):
            u, v = val(u), val(v)
            if v.is_number: lo, hi = (v, None) if op[0] == '>' else (None, v)
            else: lo, hi = (u, None) if op[0] == '<' else (None, u)
            o = len(op) == 1
            t = t.intersect(sp.Interval(lo, sp.oo, o, True) if hi is None else sp.Interval(-sp.oo, hi, True, o))
        out = out.union(t)
    return out

def shown(s):                         # 화면 글 → 값 여러 개
    s = txt(s)
    if re.search('[<>]', s): return [rng(s)]
    s = re.sub(r'^.*일 때\s*', '', s)
    s = re.sub(r'(최댓값|최솟값|몫|나머지)\s+', '', s)
    s = re.sub(r'(?<=\d)\s*(가지|개|명|경기)$', '', s)
    parts, dep, cur = [], 0, ''
    for ch in re.sub(r'\s*또는\s*', ', ', s) + ',':
        dep += ch in '(['; dep -= ch in ')]'
        if ch == ',' and not dep: parts.append(cur.strip()); cur = ''
        else: cur += ch
    out = []
    for q in parts:
        q = re.sub(r'^[a-z]\s*=\s*', '', q)
        for t in ([q.replace('±', '+'), q.replace('±', '-')] if '±' in q else [q]):
            out.append(sp.Tuple(*[val(u) for u in t[1:-1].split(',')]) if re.fullmatch(r'\([^()]*,[^()]*\)', t) else val(t))
    return out

def atv(u):                           # 자료의 at 칸
    if u.startswith('#'): return u
    if re.search('[<>]', u): return rng(u)
    return sp.sympify(eval(u, PY))

bad = []
def err(k, i, m): bad.append(f'{k} #{i}: {m}')

def same(u, v):
    if isinstance(u, str) or isinstance(v, str): return u == v
    if isinstance(u, sp.Set) or isinstance(v, sp.Set): return isinstance(u, sp.Set) and isinstance(v, sp.Set) and u == v
    if isinstance(u, sp.Tuple) or isinstance(v, sp.Tuple): return isinstance(u, sp.Tuple) and isinstance(v, sp.Tuple) and len(u) == len(v) and all(map(same, u, v))
    if isinstance(u, sp.MatrixBase) or isinstance(v, sp.MatrixBase):
        return isinstance(u, sp.MatrixBase) and isinstance(v, sp.MatrixBase) and u.shape == v.shape and sp.simplify(u - v) == sp.zeros(*u.shape)
    return sp.simplify(sp.expand(u - v)) == 0

def same_all(U, V, anyorder):         # 근처럼 순서가 없는 답은 짝을 지어 비교
    if len(U) != len(V): return False
    if not anyorder: return all(map(same, U, V))
    V = list(V)
    for u in U:
        h = next((n for n, v in enumerate(V) if same(u, v)), None)
        if h is None: return False
        V.pop(h)
    return True

def cnt_fac(e):                       # 곱으로 쓴 식의 인수 개수(상수 제외, 거듭제곱은 여러 번)
    n = 0
    for f in sp.Mul.make_args(e):
        q, m = f.as_base_exp()
        if q.free_symbols: n += int(m)
    return n

def check_prob(k, i, p, kind):
    for f in ('p', 'at', 'z'):
        if f not in p: return err(k, i, f'{f} 칸 없음')
    if kind == 'drill':
        for f in (('h', 's', 'ans') if 'tr' not in i else ('s', 'ans')):
            if not p.get(f): err(k, i, f'{f} 칸 비어 있음')
    ats = [atv(u) for u in (p['at'] if isinstance(p['at'], list) else [p['at']])]
    free = isinstance(p['z'], str) and isinstance(p['at'], list)      # 근 목록: 순서 없음
    zs = [eval(e, PY) for e in (p['z'] if isinstance(p['z'], list) else [p['z']])]
    if free: zs = list(zs[0])
    zs = [v if isinstance(v, (str, sp.Set, sp.MatrixBase)) else sp.sympify(v) for v in zs]
    if not same_all(ats, zs, free): err(k, i, f'답 불일치: at={p["at"]} 다시 푼 값={zs}')
    if p.get('fz') and cnt_fac(ats[0]) != sum(m for _, m in sp.factor_list(sp.expand(ats[0]))[1]): err(k, i, '끝까지 인수분해되지 않음')
    # 화면에 보이는 답 글 읽기
    if kind == 'drill':
        try:
            if not same_all(shown(p['ans']), ats, free): err(k, i, f'화면 답 "{txt(p["ans"])}" ≠ {p["at"]}')
        except Exception as e: err(k, i, f'화면 답 읽기 실패 "{txt(p["ans"])}": {e}')
    else:
        ch, ok = p['ch'], p['ok']
        if len(ch) != 4 or not (0 <= ok < 4): return err(k, i, '보기는 4개, ok 는 0~3')
        if len(set(ch)) != 4: err(k, i, '같은 보기가 있음')
        if isinstance(ats[0], str): hit = [int(ats[0][1:])]           # 글로 된 보기: 번호로 견줌
        else:
            hit = []
            for j, q in enumerate(ch):
                try:
                    if same_all(shown(q), ats, free): hit.append(j)
                except Exception as e:
                    if '±' not in q: err(k, i, f'보기 {j} 읽기 실패 "{txt(q)}": {e}')
        if hit != [ok]: err(k, i, f'정답 보기가 {ok} 하나여야 하는데 {hit}')
        if not p.get('why'): err(k, i, 'why 비어 있음')

def main():
    D = json.load(open(sys.argv[1]))
    online = '--online' in sys.argv
    n = eqs = 0; jobs = []
    for k, t in D.items():
        for sec in ('pre', 'check'):
            for i, p in enumerate(t.get(sec, [])): check_prob(k, f'{sec}{i+1}', p, sec); n += 1
        for i, p in enumerate(t.get('drill', [])): check_prob(k, f'drill{i+1}', p, 'drill'); n += 1
        if len(t.get('pre', [])) != 2: err(k, 'pre', '먼저 확인은 2문제')
        if len(t.get('check', [])) != 3: err(k, 'check', '스스로 확인은 3문제')
        if len(t.get('drill', [])) != 8: err(k, 'drill', '기본 문제는 8문제')
        if not t.get('learn'): err(k, 'learn', '개념 카드 없음')
        for i, c in enumerate(t.get('learn', [])):
            if not (c.get('t') and c.get('say') and c.get('b')): err(k, f'card{i+1}', '제목·요지·설명 중 빈 칸')
            if 'tr' in c: check_prob(k, f'card{i+1}.tr', c['tr'], 'drill'); n += 1
            for u, v in c.get('ck', []):
                eqs += 1
                if not same(*[w if isinstance(w, sp.MatrixBase) else sp.sympify(w) for w in (eval(u, PY), eval(v, PY))]): err(k, f'card{i+1}', f'등식이 틀림: {u} ≠ {v}')
        vids = [p['v'] for p in t.get('pre', []) if p.get('v')] + [v for c in t.get('learn', []) for v in c.get('v', [])] + t.get('vid', [])
        seen = set()
        for v in vids:
            if not re.fullmatch(r'[\w-]{11}', v.get('id', '')): err(k, 'vid', f'영상 번호 형식 {v.get("id")}'); continue
            if v['id'] in seen: err(k, 'vid', f'영상 중복 {v["id"]}')
            seen.add(v['id'])
            if v.get('by') not in CH: err(k, 'vid', f'공식 EBS 채널만: {v.get("by")}'); continue
            if online: jobs.append((k, v))
    def look(kv):
        k, v = kv
        u = 'https://www.youtube.com/oembed?format=json&url=' + urllib.parse.quote('https://www.youtube.com/watch?v=' + v['id'], safe='')
        try:
            j = json.load(urllib.request.urlopen(u, timeout=20))
            if j.get('author_url', '').rsplit('/', 1)[-1] != CH[v['by']]: return k, f'{v["id"]} 채널 다름: {j.get("author_url")}'
        except Exception as e: return k, f'{v["id"]} 영상을 못 찾음: {e}'
    with ThreadPoolExecutor(8) as ex:
        for m in ex.map(look, jobs):
            if m: err(m[0], 'vid', m[1])
    print(f'소단원 {len(D)}개, 문제 {n}개, 등식 {eqs}개, 영상 {len(jobs)}개(온라인) 검사')
    for m in bad: print('✗', m)
    print('통과' if not bad else f'오류 {len(bad)}건')
    sys.exit(1 if bad else 0)
if __name__ == "__main__": main()
