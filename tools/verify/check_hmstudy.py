#!/usr/bin/env python3
"""📐 고1 수학 노트 학생용 자료 점검 — dump_hmstudy.js 가 내보낸 문제를 앱 코드와 따로 다시 풉니다.
 확인: ① 답 식(at) = 문제를 다시 푼 값(z)  ② 화면에 보이는 답(ans)·보기(ch[ok])의 글을 읽어도 같은 값  ③ 4지선다는 정답이 하나뿐
       ④ 문제·힌트·풀이 칸이 비지 않음 ⑤ 영상 칸 형식(11글자 번호·공식 채널 표기) — --online 이면 유튜브 oEmbed 로 영상이 실제로 있고 채널이 맞는지도 봄
 쓰는 법: node tools/verify/dump_hmstudy.js /tmp/hmstudy.json && python3 -I tools/verify/check_hmstudy.py /tmp/hmstudy.json [--online]   (sympy 필요)"""
import json, re, sys
import sympy as sp
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application

TR = standard_transformations + (implicit_multiplication_application,)
x, y, a, b = sp.symbols('x y a b')
NS = {'x': x, 'y': y, 'a': a, 'b': b, 'expand': sp.expand, 'cancel': sp.cancel, 'quo': sp.quo, 'rem': sp.rem, 'factor': sp.factor,
      'Rational': sp.Rational, 'sqrt': sp.sqrt, 'I': sp.I, 'simplify': sp.simplify}

def txt(h):
    s = re.sub(r'<sup>(.*?)</sup>', r'**(\1)', h)
    s = re.sub(r'<[^>]+>', '', s).replace('−', '-').replace('×', '*').replace('·', '*').replace('÷', '/')
    return s.strip()

def val(s):
    return parse_expr(txt(s) if '<' in s or '−' in s else s, local_dict=NS, transformations=TR)

bad = []
def err(k, i, m): bad.append(f'{k} #{i}: {m}')

def same(u, v):
    return sp.simplify(sp.expand(u - v)) == 0

def solve_z(z):
    return [eval(e, {}, NS) for e in (z if isinstance(z, list) else [z])]

def check_prob(k, i, p, kind):
    for f in ('p', 'at', 'z'):
        if f not in p: return err(k, i, f'{f} 칸 없음')
    if kind == 'drill':
        for f in ('h', 's', 'ans'):
            if not p.get(f): err(k, i, f'{f} 칸 비어 있음')
    ats = p['at'] if isinstance(p['at'], list) else [p['at']]
    zs = solve_z(p['z'])
    if len(ats) != len(zs): return err(k, i, 'at 와 z 개수가 다름')
    for u, v in zip(ats, zs):
        if not same(sp.sympify(u, locals=NS), sp.sympify(v)): err(k, i, f'답 불일치: at={u} 다시 푼 값={v}')
    # 화면에 보이는 답 글 읽기
    if kind == 'drill':
        ans = p['ans']
        m = re.match(r'몫\s*(.+?),\s*나머지\s*(.+)$', ans)
        shown = [m.group(1), m.group(2)] if m else [ans]
        if len(shown) != len(ats): err(k, i, '화면 답 개수가 at 와 다름')
        else:
            for sh, u in zip(shown, ats):
                try:
                    if not same(val(sh), sp.sympify(u, locals=NS)): err(k, i, f'화면 답 "{sh}" ≠ {u}')
                except Exception as e: err(k, i, f'화면 답 읽기 실패 "{sh}": {e}')
    else:
        ch, ok = p['ch'], p['ok']
        if len(ch) != 4 or not (0 <= ok < 4): return err(k, i, '보기는 4개, ok 는 0~3')
        hit = []
        for j, c in enumerate(ch):
            try:
                if same(val(c), sp.sympify(ats[0], locals=NS)): hit.append(j)
            except Exception as e: err(k, i, f'보기 {j} 읽기 실패 "{c}": {e}')
        if hit != [ok]: err(k, i, f'정답 보기가 {ok} 하나여야 하는데 {hit}')
        if not p.get('why'): err(k, i, 'why 비어 있음')

def main():
    D = json.load(open(sys.argv[1]))
    online = '--online' in sys.argv
    n = 0
    for k, t in D.items():
        for sec in ('pre', 'check'):
            for i, p in enumerate(t.get(sec, [])): check_prob(k, f'{sec}{i+1}', p, sec); n += 1
        for i, p in enumerate(t.get('drill', [])): check_prob(k, f'drill{i+1}', p, 'drill'); n += 1
        if len(t.get('pre', [])) != 2: err(k, 'pre', '먼저 확인은 2문제')
        if len(t.get('check', [])) != 3: err(k, 'check', '스스로 확인은 3문제')
        if len(t.get('drill', [])) != 8: err(k, 'drill', '기본 문제는 8문제')
        if not t.get('learn'): err(k, 'learn', '개념 카드 없음')
        seen = set()
        for v in t.get('vid', []):
            if not re.fullmatch(r'[\w-]{11}', v.get('id', '')): err(k, 'vid', f'영상 번호 형식 {v.get("id")}')
            if v.get('id') in seen: err(k, 'vid', f'영상 중복 {v.get("id")}')
            seen.add(v.get('id'))
            if v.get('by') not in ('EBSi', 'EBS 수학', 'EBS'): err(k, 'vid', f'공식 EBS 채널만: {v.get("by")}')
            if online:
                import urllib.request, urllib.parse
                u = 'https://www.youtube.com/oembed?format=json&url=' + urllib.parse.quote('https://www.youtube.com/watch?v=' + v['id'], safe='')
                try:
                    j = json.load(urllib.request.urlopen(u, timeout=20))
                    if 'EBS' not in j.get('author_name', ''): err(k, 'vid', f'{v["id"]} 채널이 EBS 아님: {j.get("author_name")}')
                except Exception as e: err(k, 'vid', f'{v["id"]} 영상을 못 찾음: {e}')
    print(f'소단원 {len(D)}개, 문제 {n}개 검사')
    for m in bad: print('✗', m)
    print('통과' if not bad else f'오류 {len(bad)}건')
    sys.exit(1 if bad else 0)
main()
