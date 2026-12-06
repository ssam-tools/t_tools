#!/usr/bin/env python3
"""쌤 노트 소개 영상 3부작 · 2부 화면 찍기 (견본 모드·견본 교실 기기에서만)

  python3 shots2.py              → s2/*.jpg (1920×1080) 전부 새로 찍기
  python3 shots2.py login book   → 그 장면만 (login book tools group lab play end)
진짜 쌤 노트 화면을 ?demo=1(가짜 학교 '쌤비중학교'·가짜 선생님·학생은 번호만)로 열어 찍습니다.
교과서는 이 스크립트가 만든 '견본 교과서'(가짜 쪽, 이차방정식 6쪽)를 견본 모드 안에만 넣어서 씁니다.
가짜 시계: 2026-12-09 수요일 (장면마다 시각 지정). 필요한 것: python playwright · 크로미움.
비밀번호·초대 링크·QR·실제 이름은 어디에도 없습니다(숫자 6자리는 ●●●●●● 점으로만 보임).
"""
import sys, pathlib, base64, os
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
R = HERE.parents[2]
OUT = HERE / "s2"; OUT.mkdir(exist_ok=True)
TMP = pathlib.Path("/tmp/s2work"); TMP.mkdir(exist_ok=True)

DATE = """(function(){var R=Date,B=new R(2026,11,9,%d,%d,0).getTime(),S=R.now();function F(){var a=arguments;return a.length?new (Function.prototype.bind.apply(R,[null].concat([].slice.call(a))))():new R(B+(R.now()-S));}F.prototype=R.prototype;F.now=function(){return B+(R.now()-S);};F.parse=R.parse;F.UTC=R.UTC;window.Date=F;})();"""
# 교실 기기 잠금 화면에 보일 이름 목록(가짜 선생님)을 업무판 대신 돌려줌
INIT = """(function(){function w(){var o=window.fetch;window.fetch=function(u,i){try{var b=JSON.parse(i&&i.body||'{}');if(b.action==='rlist')return Promise.resolve(new Response(JSON.stringify({ok:true,school:'쌤비중학교',items:[{name:'김쌤비',h:'h1',salt:'s'},{name:'이다온',h:'h2',salt:'s'},{name:'박나래',h:'h3',salt:'s'},{name:'최하준',h:'h4',salt:'s'}]})));}catch(e){}return o.apply(window,arguments);};}
document.addEventListener('DOMContentLoaded',w);})();"""
HIDE = """()=>{document.querySelectorAll('div').forEach(d=>{if(d.children.length<=3&&/견본 모드 · 가짜 자료|🎬 견본/.test(d.textContent)&&d.textContent.length<40)d.style.display='none';});}"""


def url(path, q=""): return (R / path).as_uri() + q


def start(p, w=1920, h=1080, hm=(9, 5), dsf=1):
    b = p.chromium.launch(executable_path="/opt/pw-browsers/chromium", args=["--no-sandbox", "--allow-file-access-from-files", "--force-color-profile=srgb"])
    pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=dsf)
    pg.add_init_script(DATE % hm); pg.add_init_script(INIT)
    pg.on("console", lambda m: print("  [console]", m.text[:140]) if m.type == "error" and "TUNNEL" not in m.text else None)
    pg.on("pageerror", lambda e: print("  [pageerror]", str(e)[:140]))
    return b, pg


def classroom(pg, opened=True):
    """견본 모드로 한 번 열어 '교실 기기'로 정하고(이름+숫자 6자리로 여는 기기), 열린 상태(수업 중)로 만듦"""
    pg.goto(url("index.html", "?demo=1")); pg.wait_for_timeout(1200)
    pg.evaluate("""()=>{localStorage.setItem('ttv_device','classroom');localStorage.setItem('ttv_server',JSON.stringify({url:'https://script.google.com/macros/s/SSAMBI-DEMO/exec',pw:'demo'}));}""")
    if opened: pg.evaluate("()=>sessionStorage.setItem('ttv_session',JSON.stringify({k:'demo',last:Date.now(),name:'김쌤비'}))")


import json
POS = {}
def rec(pg, key, sel, nth=0):
    """그 요소의 가운데·크기를 기록 → s2/pos.json (영상에서 손가락 위치·강조 표시에 씀)"""
    try:
        r = pg.locator(sel).nth(nth).bounding_box()
        if r: POS[key] = [round(r["x"]), round(r["y"]), round(r["width"]), round(r["height"])]
    except Exception as e: print("  (pos 없음)", key)


def flush_pos():
    f = OUT / "pos.json"; old = {}
    if f.exists(): old = json.loads(f.read_text())
    old.update(POS); f.write_text(json.dumps(old, ensure_ascii=False, indent=0))


def shot(pg, name, hide=True, wait=300):
    if hide: pg.evaluate(HIDE)
    pg.wait_for_timeout(wait)
    pg.screenshot(path=str(OUT / (name + ".jpg")), type="jpeg", quality=90)
    print("  ", name)


# ── 견본 교과서(가짜 쪽) ──
def make_pdf():
    F = (R / "shared/fonts").as_uri()
    pages = []
    def pg(n, body, cls=""): pages.append('<section class="pg %s"><div class="bd">%s</div><div class="no">%d</div></section>' % (cls, body, n))
    pg(1, '<h1>중학교 수학 3</h1><p class="sub">견본 교과서 · 쌤 노트 소개 영상용 가짜 쪽</p><p class="sub2">실제 교과서가 아닙니다</p>', "cover")
    pg(2, '<h2>Ⅲ. 이차방정식</h2><h3>1. 이차방정식의 뜻</h3><p>등식의 모든 항을 좌변으로 옮겨 정리했을 때</p><div class="box">ax² + bx + c = 0 &nbsp;(a, b, c는 상수, <b>a ≠ 0</b>)</div><p>꼴이 되는 방정식을 <b>x에 대한 이차방정식</b>이라고 합니다.</p><p class="ex"><b>예</b> x² − 5x + 6 = 0 은 이차방정식이다.<br>x + 3 = 0 은 일차방정식이므로 이차방정식이 아니다.</p>')
    pg(3, '<h3>2. 인수분해를 이용한 풀이</h3><p>두 수 A, B에 대하여 <b>AB = 0</b> 이면 A = 0 또는 B = 0 입니다.</p><div class="box">(x − a)(x − b) = 0 &nbsp;⇒&nbsp; x = a 또는 x = b</div><p class="ex"><b>예제 1</b> x² − 5x + 6 = 0 을 풀어 보시오.<br>(x − 2)(x − 3) = 0<br>따라서 x = 2 또는 x = 3</p><p class="ex"><b>예제 2</b> x² − 9 = 0 을 풀어 보시오.<br>(x + 3)(x − 3) = 0<br>따라서 x = −3 또는 x = 3</p>')
    pg(4, '<h3>생각 열기</h3><p>x² − 5x + 6 = 0 에서 x = 2 를 넣으면 2² − 5·2 + 6 = 0 이 됩니다. x = 3 도 넣어 확인해 봅시다.</p><h3>문제</h3><ol><li>x² − 7x + 12 = 0</li><li>x² + 2x − 15 = 0</li><li>2x² − 8x = 0</li><li>x² − 16 = 0</li></ol>')
    pg(5, '<h3>3. 근의 공식</h3><p>이차방정식 ax² + bx + c = 0 (a ≠ 0)의 해는</p><div class="box">x = (−b ± √(b² − 4ac)) / 2a</div><p class="ex"><b>예</b> x² + 3x + 1 = 0 에서 a = 1, b = 3, c = 1<br>x = (−3 ± √5) / 2</p>')
    pg(6, '<h3>단원 마무리</h3><ol><li>이차방정식 x² − 4x − 5 = 0 의 해를 구하시오.</li><li>x² + 6x + 9 = 0 의 해는 몇 개인지 말하시오.</li></ol><p class="sub">풀이 과정을 말로 설명해 봅시다.</p>')
    html = '''<html><head><meta charset="utf-8"><style>
@font-face{font-family:D;src:url("%s/GowunDodum-Regular.ttf")}@font-face{font-family:J;src:url("%s/Jua-Regular.ttf")}
@page{size:210mm 280mm;margin:0}*{margin:0;box-sizing:border-box}body{font-family:D}
.pg{width:210mm;height:280mm;padding:24mm 20mm;position:relative;page-break-after:always;background:#fff;font-size:17pt;line-height:1.75;color:#222}
h1{font-family:J;font-size:44pt;margin-top:70mm;color:#1d4e89}h2{font-family:J;font-size:28pt;color:#1d4e89;margin-bottom:10mm}h3{font-family:J;font-size:19pt;margin:8mm 0 3mm;color:#0f6e56}
.sub{color:#555}.sub2{color:#b3261e}.box{border:2pt solid #1d4e89;background:#eef4fb;border-radius:8pt;padding:6mm;margin:5mm 0;font-size:19pt;text-align:center}.ex{background:#fff8e1;border-left:4pt solid #e0a526;padding:4mm 6mm;margin:5mm 0}
ol{padding-left:9mm}li{margin:3mm 0}.no{position:absolute;bottom:12mm;left:0;right:0;text-align:center;color:#888;font-size:13pt}.cover{text-align:center}.cover .no{display:none}
</style></head><body>%s</body></html>''' % (F, F, "".join(pages))
    (TMP / "fake.html").write_text(html, encoding="utf-8")
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/opt/pw-browsers/chromium", args=["--no-sandbox", "--allow-file-access-from-files"])
        q = b.new_page(); q.goto((TMP / "fake.html").as_uri()); q.wait_for_timeout(600)
        q.pdf(path=str(TMP / "fake.pdf"), prefer_css_page_size=True, print_background=True); b.close()


def put_book(pg):
    """견본 모드 안(IndexedDB 'sndemo_tt_book')에만 견본 교과서를 넣고, 쪽-단원표를 정함"""
    pg.goto(url("apps/book/index.html")); pg.wait_for_timeout(1500)
    b64 = base64.b64encode((TMP / "fake.pdf").read_bytes()).decode()
    pg.evaluate("""async (b64)=>{const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);const blob=new Blob([u],{type:'application/pdf'});
      await new Promise((res)=>{const r=indexedDB.open('tt_book',1);r.onupgradeneeded=()=>r.result.createObjectStore('pdf');r.onsuccess=()=>{const tx=r.result.transaction('pdf','readwrite');tx.objectStore('pdf').put({name:'견본 교과서.pdf',size:blob.size,blob:blob},3);tx.oncomplete=()=>res();};});}""", b64)
    pg.evaluate("""()=>{var s=JSON.parse(localStorage.getItem('tt_book_v1')||'{}');s.map=s.map||{};s.map[3]='2 이차방정식 QE';localStorage.setItem('tt_book_v1',JSON.stringify(s));}""")


# ── 장면 ──
def sc_login():
    with sync_playwright() as p:
        b, pg = start(p)
        pg.goto(url("index.html", "?demo=1")); pg.wait_for_timeout(1200)
        pg.evaluate("""()=>{localStorage.setItem('ttv_device','classroom');localStorage.setItem('ttv_server',JSON.stringify({url:'https://script.google.com/macros/s/SSAMBI-DEMO/exec',pw:'demo'}));}""")
        pg.goto(url("index.html")); pg.wait_for_timeout(2200)
        shot(pg, "a_names"); rec(pg, "name1", ".ttv-names button")
        pg.click(".ttv-names button >> nth=0"); pg.wait_for_timeout(500)
        for k in "0123456789": rec(pg, "key" + k, ".ttv-keys button[data-k='%s']" % k)
        shot(pg, "a_pin0")
        for i, k in enumerate("48203"):          # 숫자는 화면에 점(●)으로만 보임. 번호는 견본이며 저장되지 않음
            pg.click(".ttv-keys button[data-k='%s']" % k); pg.wait_for_timeout(80)
            if i in (1, 3): shot(pg, "a_pin%d" % (i + 1))
        pg.evaluate("()=>{var d=document.querySelectorAll('.ttv-dots i');d[5]&&(d[5].className='on');}")
        shot(pg, "a_pin6")
        b.close()
        b, pg = start(p)
        classroom(pg, True)
        pg.goto(url("index.html")); pg.wait_for_timeout(2600)
        shot(pg, "a_home"); rec(pg, "homeStart", "button:has-text('수업 시작')"); rec(pg, "pill", "button:has-text('수업 끝 · 잠그기')")
        b.close()


def sc_book():
    make_pdf()
    with sync_playwright() as p:
        b, pg = start(p)
        classroom(pg, True); put_book(pg)
        pg.goto(url("apps/book/index.html")); pg.wait_for_timeout(2500)
        shot(pg, "b_book")
        pg.goto(url("apps/book/index.html", "?lesson=1")); pg.wait_for_timeout(2500)
        shot(pg, "b_start"); rec(pg, "bStart", "text=수업 시작 (① 교과서)")
        pg.click("text=수업 시작 (① 교과서)"); pg.wait_for_timeout(2200)
        shot(pg, "b_lesson"); rec(pg, "lpen", "#lpen"); rec(pg, "lnext", "#lnext"); rec(pg, "lhand", "#lhand")
        pg.click("#lhand"); pg.wait_for_timeout(1000)
        shot(pg, "b_road")
        pg.click("#lhand"); pg.wait_for_timeout(500)
        pg.click("#lnext"); pg.wait_for_timeout(1500); shot(pg, "b_lesson3")
        pg.click("#lprev"); pg.wait_for_timeout(1200)
        # 판서
        pg.click("#lpen"); pg.wait_for_timeout(700)
        def stroke(pts):
            pg.mouse.move(*pts[0]); pg.mouse.down()
            for q in pts[1:]: pg.mouse.move(*q, steps=3)
            pg.mouse.up()
        import math
        box = [(654 + i * 30, 372) for i in range(21)] + [(1254, 372 + j * 17) for j in range(6)] + [(1254 - i * 30, 460) for i in range(21)] + [(654, 460 - j * 17) for j in range(6)]
        stroke(box); pg.wait_for_timeout(300); shot(pg, "b_pen1", wait=100)
        stroke([(900 + i * 14, 720 - int(40 * math.sin(i / 3))) for i in range(30)]); pg.wait_for_timeout(200)
        shot(pg, "b_pen2", wait=100)
        flush_pos()
        b.close()


def mask(pg):
    """모둠 화면: 학생 이름은 가리고 번호·역할만 남김 (공용 칠판 약속 — 학생 이름은 번호로만)"""
    pg.evaluate("""()=>{document.querySelectorAll('.mem').forEach(function(m){m.childNodes.forEach(function(n){if(n.nodeType===3)n.textContent='';});});
      document.querySelectorAll('b').forEach(function(b){if(/^\\d+$/.test(b.textContent.trim())&&b.nextElementSibling&&b.nextElementSibling.tagName==='SPAN')b.nextElementSibling.textContent='';});}""")


def sc_tools():
    with sync_playwright() as p:
        b, pg = start(p, hm=(9, 12))
        classroom(pg, True)
        pg.goto(url("apps/class/index.html")); pg.wait_for_timeout(2200)
        shot(pg, "t_pick0")
        for k, t in (("tabBoard", "🖍️ 칠판"), ("tabPick", "🎲 뽑기"), ("tabTimer", "⏱️ 타이머"), ("tabScore", "🏆 모둠 점수"), ("tabNoise", "🚦 소음")): rec(pg, k, "button:has-text('%s')" % t)
        rec(pg, "pickBtn", "button:has-text('🎲 뽑기')", 1)
        pg.click("button:has-text('🎲 뽑기') >> nth=1"); 
        pg.wait_for_timeout(450); shot(pg, "t_pick1", wait=0)
        pg.wait_for_timeout(2600); shot(pg, "t_pick2")
        pg.click("button:has-text('⏱️ 타이머')"); pg.wait_for_timeout(900); shot(pg, "t_timer0")
        pg.click("button:has-text('🏆 모둠 점수')"); pg.wait_for_timeout(900)
        pl = pg.locator("button:text-is('+')")
        for i, n in ((0, 3), (1, 2), (2, 4), (3, 1)):
            for _ in range(n):
                try: pl.nth(i).click(timeout=1500)
                except Exception: pass
        shot(pg, "t_score1")
        pg.click("button:has-text('🚦 소음')"); pg.wait_for_timeout(900); shot(pg, "t_noise0")
        flush_pos()
        b.close()


def sc_group():
    with sync_playwright() as p:
        b, pg = start(p, hm=(9, 20))
        classroom(pg, True)
        pg.goto(url("apps/group/index.html")); pg.wait_for_timeout(2200)
        shot(pg, "g_0")
        rec(pg, "gMake", "#make"); rec(pg, "gShow", "#show")
        pg.click("#make"); pg.wait_for_timeout(1200); mask(pg); shot(pg, "g_1"); rec(pg, "gShow", "#show")
        pg.click("#show"); pg.wait_for_timeout(1500); mask(pg); shot(pg, "g_2")
        flush_pos()
        b.close()


def sc_lab():
    with sync_playwright() as p:
        b, pg = start(p, hm=(9, 30))
        classroom(pg, True)
        pg.goto(url("apps/mlab/index.html")); pg.wait_for_timeout(2000)
        pg.click("text=정비례"); pg.wait_for_timeout(1200); shot(pg, "m_0"); rec(pg, "slA", "input[type=range]"); rec(pg, "slX", "input[type=range]", 1); rec(pg, "labInv", "text=반비례"); rec(pg, "labTri", "text=삼각형이 하나로")
        pg.locator("input[type=range]").first.fill("3"); pg.wait_for_timeout(500); shot(pg, "m_1")
        pg.click("text=반비례"); pg.wait_for_timeout(1200); shot(pg, "m_2")
        pg.click("text=삼각형이 하나로"); pg.wait_for_timeout(1200); shot(pg, "m_3")
        flush_pos()
        b.close()


def sc_play():
    with sync_playwright() as p:
        b, pg = start(p, hm=(9, 38))
        classroom(pg, True)
        pg.goto(url("apps/play/index.html")); pg.wait_for_timeout(2200); shot(pg, "p_home"); rec(pg, "pyr", "text=수 피라미드", 0); rec(pg, "plWs", "button:has-text('학습지 만들기')")
        pg.click("text=수 피라미드 >> nth=0"); pg.wait_for_timeout(1500); shot(pg, "p_game")
        flush_pos()
        b.close()


def sc_end():
    with sync_playwright() as p:
        b, pg = start(p, hm=(9, 36))
        classroom(pg, True)
        pg.goto(url("apps/class/index.html")); pg.wait_for_timeout(2200)
        pg.evaluate(HIDE); pg.click("button:has-text('수업 끝 · 잠그기')")
        pg.wait_for_timeout(1500)
        pg.goto(url("index.html")); pg.wait_for_timeout(2200); shot(pg, "e_lock")
        b.close()
        b, pg = start(p, hm=(9, 38))
        pg.goto(url("index.html", "?demo=1")); pg.wait_for_timeout(3200); shot(pg, "e_note"); rec(pg, "min1", "button:has-text('1분 기록')"); rec(pg, "noteHead", "text=방금 1교시")
        b.close()
        b, pg = start(p, 390, 844, dsf=2)
        pg.goto(url("apps/remote/index.html", "?demo=1")); pg.wait_for_timeout(2500)
        pg.evaluate("""()=>{document.querySelectorAll('div,p').forEach(function(d){if(/내 기기로 보관함에 연결/.test(d.textContent)&&d.children.length<8&&d.textContent.length<220)d.style.display='none';});}""")
        shot(pg, "r_phone"); rec(pg, "rNext", "button:has-text('▶')")
        flush_pos()
        b.close()


SCENES = {"lab": sc_lab, "play": sc_play, "end": sc_end, "login": sc_login, "book": sc_book, "tools": sc_tools, "group": sc_group}

if __name__ == "__main__":
    want = sys.argv[1:] or list(SCENES)
    for k in want:
        print("▶", k); SCENES[k]()
