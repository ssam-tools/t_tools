#!/usr/bin/env python3
"""쌤 노트 소개 영상 3부작 · 3부 화면 찍기 (견본 모드에서만, 교사 본인 기기 화면)

  python3 shots3.py              → s3/*.jpg (1920×1080) 전부 새로 찍기
  python3 shots3.py note att     → 그 장면만 (note att card voice tree write end)
진짜 쌤 노트 화면을 ?demo=1(가짜 학교 '쌤비중학교'·가짜 선생님·지어낸 학생)로 열어 찍습니다.
학생 이름은 모두 지우고 번호만 남깁니다(mask). 생기부 문장도 견본 기록에서 나온 가상 예시입니다.
가짜 시계: 2026-12-09 수요일. 필요한 것: python playwright · 크로미움.
"""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import shots2 as S
from playwright.sync_api import sync_playwright

S.OUT = pathlib.Path(__file__).resolve().parent / "s3"; S.OUT.mkdir(exist_ok=True)
url, shot, rec, flush_pos, start = S.url, S.shot, S.rec, S.flush_pos, S.start

# 학생 이름 지우기: 이름 글자를 DOM(글·title·aria-label)에서 없애거나 'N번'으로 바꿈
MASK = """(mode)=>{
  var names={};try{TT.roster.classes().forEach(function(c){c.students.forEach(function(s){if(s.name&&s.name.length>=2)names[s.name]=s.no;});});}catch(e){}
  var list=Object.keys(names).sort(function(a,b){return b.length-a.length;});if(!list.length)return 0;
  function fix(t){var o=t;list.forEach(function(n){if(o.indexOf(n)>=0)o=o.split(n).join(mode==='num'?names[n]+'번':'');});return o;}
  var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),a=[],n;while(n=w.nextNode())a.push(n);
  a.forEach(function(x){var f=fix(x.nodeValue);if(f!==x.nodeValue)x.nodeValue=f;});
  document.querySelectorAll('[title],[aria-label],[placeholder]').forEach(function(e){['title','aria-label','placeholder'].forEach(function(k){var v=e.getAttribute(k);if(v){var f=fix(v);if(f!==v)e.setAttribute(k,f);}});});
  return list.length;}"""
# 올빼미 말풍선·떠다니는 반짝이(축하 효과)는 찍을 때 숨김
CALM = """()=>{var s=document.createElement('style');s.textContent='.sbBub,.sbTip,.sbHello,[class*=confetti],[class*=spark],#tt-toast{display:none!important}';document.head.appendChild(s);}"""


def mk(pg, mode="none"): pg.evaluate(MASK, mode)
def sh(pg, name, mode="none", **kw):
    mk(pg, mode); shot(pg, name, **kw)


def demo(p, hm=(16, 40), w=1920, h=1080):
    b, pg = start(p, w, h, hm=hm)
    pg.goto(url("index.html", "?demo=1")); pg.wait_for_timeout(1500)
    return b, pg


def close_dlg(pg):
    pg.keyboard.press("Escape"); pg.wait_for_timeout(300)


# ── ① 1분 기록 · 수업 기록장 ──
def sc_note():
    with sync_playwright() as p:
        b, pg = start(p, hm=(9, 38))
        pg.goto(url("index.html", "?demo=1")); pg.wait_for_timeout(3200)
        sh(pg, "a_note"); rec(pg, "min1", "button:has-text('1분 기록')"); rec(pg, "noteHead", "text=방금 1교시")
        pg.click("button:has-text('1분 기록')"); pg.wait_for_timeout(900)
        sh(pg, "a_m1", wait=200)
        rec(pg, "m1stu", ".qr .stu button", 4); rec(pg, "m1stu2", ".qr .stu button", 8); rec(pg, "m1kw", ".qr [data-k=kws] button", 1); rec(pg, "m1kw2", ".qr [data-k=kws] button", 3); rec(pg, "m1save", ".qr [data-a=save]")
        pg.click(".qr .stu button >> nth=4"); pg.wait_for_timeout(300); sh(pg, "a_m2", wait=100)
        pg.click(".qr [data-k=kws] button >> nth=1"); pg.click(".qr [data-k=kws] button >> nth=3"); pg.wait_for_timeout(300)
        sh(pg, "a_m3", wait=100)
        rec(pg, "m1save", ".qr [data-a=save]")
        pg.click(".qr [data-a=save]"); pg.wait_for_timeout(500); sh(pg, "a_m4", wait=100)
        b.close()
        b, pg = demo(p)
        pg.goto(url("apps/journal/index.html")); pg.wait_for_timeout(2300)
        sh(pg, "a_jr0"); rec(pg, "jrTabs", "text=진도"); rec(pg, "jrRec", "button:has-text('기록')", 0)
        pg.click("button:has-text('진도')"); pg.wait_for_timeout(1300); sh(pg, "a_jr1")
        pg.click("button:has-text('기록') >> nth=0") if False else None
        flush_pos(); b.close()


# ── ② 출결 · 결석신고서 · 학생 카드 · 말로 기록 ──
def sc_att():
    with sync_playwright() as p:
        b, pg = demo(p)
        pg.goto(url("apps/tardy/index.html")); pg.wait_for_timeout(1800)
        sh(pg, "b_att"); rec(pg, "attTab", "button:has-text('결석신고서')")
        pg.click("button:has-text('결석신고서')"); pg.wait_for_timeout(1200)
        sh(pg, "b_form"); rec(pg, "formBtn", "button:has-text('결석신고서 작성')"); rec(pg, "formTitle", "text=병결·인정결은")
        flush_pos(); b.close()


def sc_card():
    with sync_playwright() as p:
        b, pg = demo(p)
        pg.goto(url("apps/stucard/index.html")); pg.wait_for_timeout(2000)
        sh(pg, "b_cards", "num"); rec(pg, "cardGrid", "text=이번 주 지각·결석")
        pg.click("text=이번 주 지각·결석"); pg.wait_for_timeout(500)
        sh(pg, "b_cards2", "num")
        flush_pos(); b.close()


def sc_voice():
    with sync_playwright() as p:
        b, pg = demo(p)
        pg.goto(url("apps/voice/index.html")); pg.wait_for_timeout(1800)
        sh(pg, "b_v1"); rec(pg, "vKind", "text=학생 상담"); rec(pg, "vPick", "#nPick"); rec(pg, "vWay", "text=붙여넣기·공유")
        pg.click("#nPick"); pg.wait_for_timeout(500)
        pg.click("dialog[open] button[data-n='7']"); pg.wait_for_timeout(400)
        pg.click("text=붙여넣기·공유"); pg.wait_for_timeout(300)
        if pg.locator("#agree").count(): pg.check("#agree")
        pg.wait_for_timeout(300); sh(pg, "b_v2"); rec(pg, "vStart", "#start")
        pg.click("#start"); pg.wait_for_timeout(600)
        pg.fill("#txt", "7번 학생과 아침 지각 이야기를 나눔. 밤늦게까지 휴대폰을 본다고 함. 어머니(010-0000-0000)와도 통화하기로 함. 알람을 두 개 맞추고 일주일 지켜보기로 약속함.")
        pg.wait_for_timeout(300); sh(pg, "b_v3"); rec(pg, "vTo3", "#to3")
        pg.click("#to3"); pg.wait_for_timeout(800)
        pg.evaluate("()=>{var d=document.getElementById('qv').closest('details');if(d)d.open=true;}"); pg.wait_for_timeout(300)
        sh(pg, "b_v4"); rec(pg, "vQv", "#qv")
        flush_pos(); b.close()


# ── ③ 생기부 도우미 ──
def rpage(p, hm=(16, 40)):
    b, pg = demo(p, hm)
    pg.goto(url("apps/record/index.html")); pg.wait_for_timeout(2300)
    pg.evaluate(CALM)
    return b, pg


def sc_tree():
    with sync_playwright() as p:
        b, pg = rpage(p)
        pg.goto(url("apps/record/index.html", "#tab=gather")); pg.wait_for_timeout(1500); pg.reload(); pg.wait_for_timeout(2200); pg.evaluate(CALM)
        sh(pg, "c_tree"); rec(pg, "tree", "#crown"); rec(pg, "treeMin1", "#min1"); rec(pg, "treeLegend", ".legend"); rec(pg, "leaf2", "#crown button", 1)
        flush_pos(); b.close()


def sc_write():
    with sync_playwright() as p:
        b, pg = rpage(p)
        pg.click("#stl button[data-i='1']"); pg.wait_for_timeout(500)
        sh(pg, "c_base"); rec(pg, "recs", "#recs"); rec(pg, "stu2", "#stl button[data-i='1']"); rec(pg, "pickBtn", "#pick")
        pg.click("#pick"); pg.wait_for_timeout(700); sh(pg, "c_pick", wait=100)
        rec(pg, "pickUse", "dialog[open] [data-a=swap]", 0)
        close_dlg(pg)
        # 은행
        rec(pg, "bank", "#bank")
        pg.click("#bank"); pg.wait_for_timeout(700)
        pg.click("text=질문·탐구"); pg.wait_for_timeout(500)
        sh(pg, "c_bank", wait=100)
        pg.locator(".pb .t").first.click(); pg.wait_for_timeout(600)
        if pg.locator("[data-b]").count(): pg.locator("[data-b]").first.fill("원주각이 같은 이유"); pg.wait_for_timeout(400)
        sh(pg, "c_fill", wait=100)
        close_dlg(pg); close_dlg(pg)
        # 초안 만들기(기록으로 이 기기 안에서 만든 글) → 빈칸이 남은 상태
        pg.click("#pick"); pg.wait_for_timeout(500); pg.click("dialog[open] [data-a=swap] >> nth=0"); pg.wait_for_timeout(700)
        good = pg.input_value("#draft")
        blank = good.replace("문제 해결 과정을", "[ ]을(를)")
        pg.fill("#draft", blank); pg.wait_for_timeout(900)
        sh(pg, "c_blank"); rec(pg, "warns", "#warns"); rec(pg, "copy", "#copy"); rec(pg, "bytes", "#byteTxt"); rec(pg, "draft", "#draft"); rec(pg, "meter", "#meter")
        pg.click("#copy"); pg.wait_for_timeout(700)
        sh(pg, "c_stop", wait=100); rec(pg, "stopOk", "dialog[open] [data-ok]"); rec(pg, "stopMsg", "dialog[open] p[style]"); rec(pg, "stopDlg", "dialog[open] form")
        close_dlg(pg)
        pg.fill("#draft", good + " 이를 바탕으로 수학적 의사소통 능력이 돋보임."); pg.wait_for_timeout(900)
        sh(pg, "c_good")
        pg.click("#copy"); pg.wait_for_timeout(700)
        sh(pg, "c_confirm", wait=100); rec(pg, "okBtn", "dialog[open] [data-ok]"); rec(pg, "confirmDlg", "dialog[open] form")
        pg.click("dialog[open] [data-ok]"); pg.wait_for_timeout(900)
        pg.evaluate("()=>document.querySelectorAll('.tt-toast,[class*=toast]').forEach(function(e){e.style.display='none';})")
        sh(pg, "c_done")
        # 글자 수 설정
        pg.evaluate("()=>document.getElementById('mSet').click()"); pg.wait_for_timeout(600)
        sh(pg, "c_set", wait=100); rec(pg, "setNote", "dialog[open] p", 0); rec(pg, "setLim", "dialog[open] .lim")
        pg.evaluate("()=>{var d=document.querySelector('dialog[open]');if(d)d.close();}"); pg.wait_for_timeout(400)
        # 나무(확정 열매)
        pg.evaluate("()=>document.getElementById('mTree').click()"); pg.wait_for_timeout(900)
        sh(pg, "c_tree2"); rec(pg, "fruit", "#crown button.ok")
        # 마감
        pg.evaluate("()=>document.getElementById('mDue').click()"); pg.wait_for_timeout(900)
        pg.evaluate("()=>{var i=document.getElementById('dueD');i.value='2026-12-12';i.dispatchEvent(new Event('change',{bubbles:true}));}")
        pg.wait_for_timeout(900); sh(pg, "c_due"); rec(pg, "dueBar", ".duebar"); rec(pg, "tiles", "#tiles")
        flush_pos(); b.close()


# ── ④ 퇴근 도장 ──
def sc_end():
    with sync_playwright() as p:
        b, pg = demo(p, hm=(16, 40))
        pg.goto(url("index.html")); pg.wait_for_timeout(2500); pg.evaluate(HIDE_DEMO) if False else None
        sh(pg, "d_home"); rec(pg, "stampBtn", "button:has-text('퇴근 도장')")
        pg.click("button:has-text('퇴근 도장')"); pg.wait_for_timeout(750)
        sh(pg, "d_stamp", wait=0)
        pg.wait_for_timeout(2300); sh(pg, "d_stamp2")
        flush_pos(); b.close()


SCENES = {"note": sc_note, "att": sc_att, "card": sc_card, "voice": sc_voice, "tree": sc_tree, "write": sc_write, "end": sc_end}

if __name__ == "__main__":
    for k in (sys.argv[1:] or list(SCENES)):
        print("▶", k); SCENES[k]()
