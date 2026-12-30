"""쌤 노트 안내서 저절로 맞추기 (PLAN_수업정비 1단계, v2.76.0) — jidangmath가 Claude와 함께 제작
올릴 때마다 (history.yml 안에서):
  1) 점검: 설명서 쪽의 [바로 열기] 주소가 아직 있는지, 메뉴에 있는데 설명 쪽이 없는 도구는 무엇인지 → Actions 요약에 표로
  2) version.json 에 "big"(큰 변화)이 있으면: 설명서 그림(apps/guide/shots/*.webp)을 견본 모드(?demo=1, 가짜 학교)로 다시 찍음
     - 빈 화면·오류 화면이면 바꾸지 않음(예전 그림 그대로)
     - 많이 달라진 그림은 요약에 '번호 위치 확인' 목록으로 (그림 위 ① ② 번호는 사람이 확인)
메뉴 지도·새로 바뀐 것 쪽은 화면이 열릴 때 shared/tools.js · history/ 에서 저절로 그려지므로 여기서 할 일이 없습니다.
실제 학생·교사 정보는 쓰지 않습니다(견본 모드만)."""
import json, os, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
SHOTS = ROOT / "apps/guide/shots"
SUMMARY = []

def say(s=""):
    print(s); SUMMARY.append(s)

# ---------- 1) 점검 ----------
def tools():
    out = []
    for f in [ROOT / "shared/tools.js", *sorted((ROOT / "subjects").glob("*.js"))]:
        for m in re.finditer(r'\{id:"([a-z0-9]+)"([^\n]*)', f.read_text(encoding="utf-8")):
            line = m.group(2); h = re.search(r'href:"([^"]+)"', line); nm = re.search(r'\bname:"([^"]+)"', line)
            if h: out.append({"id": m.group(1), "href": h.group(1), "name": nm.group(1) if nm else m.group(1),
                              "hidden": "noRail:true" in line or ' in:"' in line})
    return out

def check():
    pages = (ROOT / "apps/guide/pages.js").read_text(encoding="utf-8")
    opens = [o for blk in re.findall(r'open: \[(.*?)\]\]', pages) for o in re.findall(r'\["[^"]+", "([^"]+)"', blk + "]")]
    dead = sorted({o for o in opens if not o.startswith("http") and not (ROOT / o.split("?")[0].split("#")[0]).exists()})
    T = tools(); bases = {o.split("?")[0].split("#")[0] for o in opens}
    nopage = [t for t in T if not t["hidden"] and t["href"] not in bases]
    say("## 📘 안내서 점검")
    say(f"- 설명서 [바로 열기] 주소 {len(set(opens))}개 · **없어진 주소 {len(dead)}개**" + ("" if not dead else ": " + ", ".join(dead)))
    say(f"- 메뉴 지도에는 저절로 나오지만 따로 설명 쪽이 없는 도구 {len(nopage)}개: " + ", ".join(t["name"] for t in nopage))
    return dead

# ---------- 2) 큰 변화 때 설명서 그림 다시 찍기 ----------
PC = {"home": "index.html", "timetable": "apps/timetable/", "book": "apps/book/", "journal": "apps/journal/", "group": "apps/group/", "mlab": "apps/mlab/#center", "mguide": "apps/mguide/#push.ladder",
      "tardy": "apps/tardy/", "report": "apps/tardy/?tab=report", "stucard": "apps/stucard/", "counsel": "apps/tardy/?tab=counsel",
      "voice": "apps/voice/", "record": "apps/record/", "school": "apps/school/", "lib": "apps/lib/", "settings": "index.html#settings",
      "lunch": "apps/lunch/", "gnote": "apps/gnote/", "vote": "apps/short/?tab=assign", "mgen": "apps/mgen/",
      "concept": "apps/concept/", "roster": "apps/roster/", "council": "apps/council/", "bonus": "apps/bonus/", "advisor": "apps/advisor/", "inbox": "apps/inbox/", "ai": "apps/ai/",
      "a-admin": "apps/admin/", "a-setup": "apps/setup/?make"}
ACT = {"mgen": "(function(){var t=document.querySelector('#types input,#types button,#types label');if(t)t.click();var s=document.getElementById('pgsel');s.value='6';s.dispatchEvent(new Event('change'));})()",
       "group": "document.getElementById('make').click(); setTimeout(function(){ document.getElementById('save').click(); }, 300)"}   # 그림 찍기 전에 누를 것
PHONE = {"m-home": "index.html", "m-tardy": "apps/tardy/"}

import datetime
CLOCK = datetime.datetime(2026, 12, 1, 10, 52, tzinfo=datetime.timezone(datetime.timedelta(hours=9)))
def shoot():
    from playwright.sync_api import sync_playwright
    from PIL import Image, ImageChops, ImageStat
    changed, kept = [], []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--allow-file-access-from-files"])
        for name, url, phone in [(k, v, False) for k, v in PC.items()] + [(k, v, True) for k, v in PHONE.items()]:
            old = SHOTS / (name + ".webp")
            if not old.exists() and name != "group": continue
            try:
                ctx = b.new_context(viewport={"width": 390, "height": 844} if phone else {"width": 1440, "height": 900},
                                    device_scale_factor=1.5 if phone else 1, locale="ko-KR", timezone_id="Asia/Seoul")
                pg = ctx.new_page()
                try: pg.clock.install(time=CLOCK)      # 설명서 그림은 늘 같은 때(학기 중 화요일 3교시)로 — 새벽에 올려도 수업 중 화면이 찍히게
                except Exception: pass
                path, _, rest = url.partition("?"); h = ""
                if "#" in path: path, h = path.split("#", 1); h = "#" + h
                if "#" in rest: rest, h = rest.split("#", 1); h = "#" + h
                full = (ROOT / path).resolve()
                if full.is_dir(): full = full / "index.html"
                pg.goto(full.as_uri() + "?demo=1" + ("&" + rest if rest else "") + h, wait_until="load", timeout=30000)
                pg.wait_for_timeout(3500)
                if name in ACT: pg.evaluate(ACT[name]); pg.wait_for_timeout(1200)
                pg.keyboard.press("Escape"); pg.add_style_tag(content="#tt-toast{display:none!important}"); pg.wait_for_timeout(300)
                tmp = SHOTS / (name + ".png"); pg.screenshot(path=str(tmp)); ctx.close()
                im = Image.open(tmp).convert("RGB"); tmp.unlink()
                if max(ImageStat.Stat(im.convert("L")).stddev) < 12:      # 거의 빈 화면 → 바꾸지 않음
                    kept.append(name + "(빈 화면)"); continue
                diff = 0.0
                if old.exists():
                    o = Image.open(old).convert("RGB").resize(im.size)
                    diff = sum(ImageStat.Stat(ImageChops.difference(o, im)).mean) / 3
                if old.exists() and diff < 1.0: continue                  # 거의 같음 → 그대로
                im.save(old, "WEBP", quality=82, method=6)
                changed.append(f"{name} (차이 {diff:.1f})")
            except Exception as e:
                kept.append(f"{name}(실패: {str(e)[:60]})")
        b.close()
    say("## 🖼️ 설명서 그림 (큰 변화라서 다시 찍음)")
    say("- 바뀐 그림: " + (", ".join(changed) or "없음") + " — 그림 위 번호(①②) 위치를 한 번 확인해 주세요")
    if kept: say("- 예전 그림 그대로: " + ", ".join(kept))

if __name__ == "__main__":
    check()
    v = json.loads((ROOT / "version.json").read_text(encoding="utf-8"))
    done = ROOT / "apps/guide/shots/.done"
    last = done.read_text().strip() if done.exists() else ""
    if v.get("big") and last != v.get("v"):
        shoot(); done.write_text(v.get("v", ""))
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f: f.write("\n".join(SUMMARY) + "\n")
