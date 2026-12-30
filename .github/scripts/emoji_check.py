#!/usr/bin/env python3
"""선생님 화면에 이모지(그림 문자)가 새로 늘지 않게 지키는 점검.
기준: 화면 장식(단추·칩·머리줄·메뉴)은 TT_SBART.icon 선 아이콘. 사용자가 적은 글 속 이모지만 허용.
- 파일별로 '지금 개수'를 .github/emoji_baseline.json 과 견주어, 늘었으면 실패합니다(줄어드는 건 환영).
- 어쩔 수 없이 필요한 줄(사용자 글·인쇄물 문구 등)은 줄 끝에 `emoji-ok` 를 적으면 셈에서 빠집니다.
- 다 줄였으면: python3 .github/scripts/emoji_check.py --update  (기준표를 낮춤. 올릴 때는 쓰지 않기)
- 제외: 학생 프로그램·놀이터·교실 칠판(결정 대기)·history·downloads·안내서
"""
import json, os, re, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
BASE = os.path.join(ROOT, ".github", "emoji_baseline.json")
EMO = re.compile("[\U0001F300-\U0001FAFF\u2600-\u2604\u2607-\u26FF\u2705\u274C\u274E\u2728\u2753-\u2757\u2795-\u2797\u2B50\u2B1B\u2B1C\u231A\u231B\u23E9-\u23FF\u2764]")
SKIP_DIR = ("history", "downloads", ".git", ".github", "node_modules", "assets", "board",
            "apps/gym", "apps/kread", "apps/mstudy", "apps/hmath", "apps/play", "apps/room", "apps/guide",
            "apps/mguide/data.js", "apps/escape", "apps/voice", "g", "h1", "p", "sing", "ssambi", "brief")
def skipped(rel):
    return any(rel == s or rel.startswith(s + "/") for s in SKIP_DIR)
def scan():
    out = {}
    for d, ds, fs in os.walk(ROOT):
        rel_d = os.path.relpath(d, ROOT).replace(os.sep, "/")
        ds[:] = [x for x in ds if not skipped((rel_d + "/" + x).lstrip("./"))]
        for f in fs:
            if not f.endswith((".js", ".html", ".css")): continue
            rel = ((rel_d + "/" if rel_d != "." else "") + f)
            if skipped(rel): continue
            try: lines = open(os.path.join(d, f), encoding="utf8").read().split("\n")
            except Exception: continue
            n = sum(len(EMO.findall(l)) for l in lines if "emoji-ok" not in l)
            if n: out[rel] = n
    return out
if __name__ == "__main__":
    now = scan()
    if "--update" in sys.argv:
        old = json.load(open(BASE)) if os.path.exists(BASE) else {}
        new = {k: (v if k not in old else min(v, old[k])) for k, v in now.items()} if "--init" not in sys.argv else now
        json.dump(dict(sorted(new.items())), open(BASE, "w"), ensure_ascii=False, indent=0); print("기준표 갱신", sum(new.values()), "개"); sys.exit(0)
    base = json.load(open(BASE)) if os.path.exists(BASE) else {}
    bad = [(k, base.get(k, 0), v) for k, v in now.items() if v > base.get(k, 0)]
    if bad:
        print("이모지가 늘었어요 — 화면 장식은 TT_SBART.icon 선 아이콘으로 쓰세요 (스킬 ssam-note-ui-style 5번):")
        for k, b, v in bad: print(f"  {k}: {b} → {v}")
        print("사용자 글·인쇄물 문구라 꼭 필요하면 그 줄 끝에 emoji-ok 를 적어요.")
        sys.exit(1)
    print("이모지 점검 통과 · 남은 옛 이모지", sum(now.values()), "개 (기준표", sum(base.values()), ")")
