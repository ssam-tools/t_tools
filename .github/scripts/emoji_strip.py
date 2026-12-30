#!/usr/bin/env python3
"""그림 글자를 선 아이콘으로 바꿀 수 없는 글(알림·문구·안내 문장)에서 '이모지 + 공백'만 지웁니다. 글은 그대로 남아요.
사용: python3 emoji_strip.py 파일...
건너뜀: 주석 줄 · 이모지만 있는 값("🧭") · 비교·검색·치환·저장 키로 쓰는 줄(.test( indexOf( replace( === MOF EMO ic: kind …) · emoji-ok 줄
"""
import re, sys
E1 = "[\U0001F300-\U0001FAFF\u2600-\u2604\u2607-\u26FF\u2705\u2728\u2B50\u2764\u23E9-\u23FF\u231A\u231B]"
EMO = re.compile(r"(?:%s)(?:\uFE0F|\u200d%s\uFE0F?)*" % (E1, E1))
rx = re.compile(r"(?<![\w\uAC00-\uD7A3])((?:%s)(?:\uFE0F|\u200d%s\uFE0F?)*)[ \u00a0]+(?=\S)" % (E1, E1))
KEEP = ("emoji-ok", ".test(", "indexOf(", "replace(", "===", "!==", " == ", "MOF", "EMO[", "EMO =", "ic:", "kind", "localStorage", "split(", "includes(", "startsWith(", "match(", "case \"", "'👍'", '"👍"', "SK_", "KINDS", "GK", "LIGHT", "HOW =", "HUBM", "data-e=")
tot = 0
for p in sys.argv[1:]:
    out = []; n = 0
    for line in open(p, encoding="utf8").read().split("\n"):
        s = line.strip()
        if s.startswith(("//", "/*", "*", "<!--")) or any(k in line for k in KEEP) or not EMO.search(line):
            out.append(line); continue
        new, m = rx.subn("", line)
        n += m; out.append(new)
    if n: open(p, "w", encoding="utf8").write("\n".join(out)); print(p, n); tot += n
print("합계", tot)
