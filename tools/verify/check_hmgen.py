#!/usr/bin/env python3
"""🔢 숫자 바꿔 연습 점검 — 만든 문제를 sympy 로 따로 다시 풀어 정답 보기가 맞고, 정답이 하나뿐인지 봅니다(보기 글을 읽어 견줌).
 쓰는 법: node tools/verify/dump_hmgen.js /tmp/hmgen.json 60 && python3 tools/verify/check_hmgen.py /tmp/hmgen.json   (sympy 필요, check_hmstudy.py 의 도구를 함께 씀)"""
import json, os, sys
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check_hmstudy import PY, shown, same_all, sp, txt

def one(q):
    try:
        if len(q['ch']) != 4 or len(set(q['ch'])) != 4: return f"보기 {q['ch']}"
        if any(t in json.dumps([q['p'], q['ch'], q['s']], ensure_ascii=False) for t in ('undefined', 'NaN', '[[', '{{', '+ −', '+ 0 ')): return '글자 깨짐 ' + txt(q['p'])
        v = eval(q['z'], PY); v = list(v) if isinstance(v, (list, tuple)) else [v]
        v = [t if isinstance(t, (sp.Set, sp.MatrixBase)) else sp.sympify(t) for t in v]
        hit = [i for i, c in enumerate(q['ch']) if same_all(shown(c), v, not q['o'])]
        if hit != [q['ok']]: return f"정답 {q['ok']} 이어야 하는데 {hit}: {txt(q['p'])} | {[txt(c) for c in q['ch']]} | {v}"
    except Exception as e: return f"{type(e).__name__} {e}: {txt(q['p'])} | {q['z']}"

if __name__ == '__main__':
    D = json.load(open(sys.argv[1])); bad = {}
    with ProcessPoolExecutor() as ex:
        for q, r in zip(D, ex.map(one, D, chunksize=20)):
            if r: bad.setdefault(q['k'], []).append(r)
    print(f'문제 {len(D)}개 검사')
    for k, L in bad.items(): print('✗', k, len(L), '건 예:', *L[:2], sep='\n   ')
    print('통과' if not bad else '오류 있음'); sys.exit(1 if bad else 0)
