/* 쌤 노트 v2.72 · 🦉 내 쌤 노트 (홈·설정 왼쪽 위)
   제목 표시줄에 늘 '쌤 노트'가 있으므로, 화면 안의 로고·'쌤 노트' 글자·환영 문구 자리는 "내 것"을 보여 줍니다.
   ① 내 쌤비 (옷장에서 고른 깃털 색) — 누르면 옷장
   ② 애칭 (불리고 싶은 이름, 12자) — 비워 두면 내 이름(학기초 세팅), 그것도 없으면 '내 쌤 노트'
   ③ 나만의 한 줄 (30자) — 비워 두면 안 보임. 교실 기기(공용)에서는 숨길 수 있음(기본: 숨김)
   PC는 그 자리에서 바로 적고 고침(Enter 저장 · Esc 취소), 휴대폰은 작은 창에서 두 칸을 함께.
   저장: tt_me_v1 {nick, line, roomShow, at} — 이 기기 + 내 기기 연결(동기화) · 전체 백업에 함께. 학교 공용 세팅·업무판에는 올라가지 않음. */
(function(){
  "use strict";
  if(window.TT_ME) return;
  var KEY = "tt_me_v1", NICK_MAX = 12, LINE_MAX = 30;
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); }
  function T(){ return window.TT || null; }
  function get(){
    var o = null;
    try{ o = T() && T().store ? T().store.get(KEY, null) : JSON.parse(localStorage.getItem(KEY) || "null"); }catch(e){}
    o = o && typeof o === "object" ? o : {};
    return {nick: String(o.nick || "").slice(0, NICK_MAX), line: String(o.line || "").slice(0, LINE_MAX), roomShow: !!o.roomShow, at: o.at || 0};
  }
  function set(p){
    var o = get(); for(var k in p) if(Object.prototype.hasOwnProperty.call(p, k)) o[k] = p[k];
    o.nick = String(o.nick || "").replace(/\s+/g, " ").trim().slice(0, NICK_MAX);
    o.line = String(o.line || "").replace(/\s+/g, " ").trim().slice(0, LINE_MAX);
    o.at = Date.now();
    try{ if(T() && T().store) T().store.set(KEY, o); else localStorage.setItem(KEY, JSON.stringify(o)); }catch(e){}
    paint();
    try{ document.dispatchEvent(new CustomEvent("tt-me")); }catch(e){}
  }
  function room(){ var t = T(); if(t && t.classroom) return t.classroom; try{ return localStorage.getItem("ttv_device") === "classroom" ? {} : null; }catch(e){ return null; } }
  function myName(){
    var r = room(); if(r && r.name) return r.name;                     // 교실 기기: 수업을 연 선생님
    var s = {}; try{ s = (T() && T().school && T().school.load ? T().school.load() : {}) || {}; }catch(e){}
    return String(s.teacher || "").trim();
  }
  function nick(){ var o = get(); return o.nick || myName() || "내 쌤 노트"; }
  function lineShown(){ var o = get(); if(!o.line) return ""; return room() && !o.roomShow ? "" : o.line; }
  function canEdit(){ return !room(); }                                 // 교실 기기에서는 보기만 (고치기는 내 기기에서)
  function owl(size){ var A = window.TT_SBART; return A && A.svg ? A.svg({size: size}) : ""; }

  /* ── PC 왼쪽 위 칸 (sbbar.js homeRail 이 부름) ── */
  function railHTML(){
    var o = get(), ed = canEdit(), ln = lineShown();
    return '<div class="meHd' + (ln ? "" : " noLine") + '">'
      + '<button type="button" class="meOwl" data-me-owl title="' + (ed ? "쌤비 옷장 — 깃털 색 바꾸기" : "쌤비") + '" aria-label="쌤비 옷장 열기">' + owl(38) + "</button>"
      + '<span class="meTx">'
      + (ed ? '<button type="button" class="meNick" data-me-nick title="눌러서 애칭 바꾸기 (비우면 내 이름)">' + esc(nick()) + "</button>" : '<b class="meNick">' + esc(nick()) + "</b>")
      + (ln ? (ed ? '<button type="button" class="meLine" data-me-line title="눌러서 나만의 한 줄 고치기">' + esc(ln) + "</button>" : '<span class="meLine">' + esc(ln) + "</span>")
            : ed ? '<button type="button" class="meLine add" data-me-line title="나만의 한 줄 적기">＋ 나만의 한 줄</button>' : "")
      + "</span></div>";
  }
  /* 그 자리에서 바로 고치기 */
  function inlineEdit(which, host){
    if(!canEdit()) return;
    var hd = host.closest(".meHd"); if(!hd || hd.classList.contains("editing")) return;
    var o = get(), isNick = which === "nick";
    hd.classList.add("editing", isNick ? "edNick" : "edLine");
    var wrap = document.createElement("span"); wrap.className = "meEd";
    var inp = document.createElement("input");
    inp.type = "text"; inp.maxLength = isNick ? NICK_MAX : LINE_MAX; inp.value = isNick ? o.nick : o.line;
    inp.placeholder = isNick ? (myName() ? myName() + " (비우면 이름)" : "불리고 싶은 애칭") : "예: 천천히, 끝까지";
    inp.setAttribute("aria-label", isNick ? "애칭 (" + NICK_MAX + "자까지)" : "나만의 한 줄 (" + LINE_MAX + "자까지)");
    inp.setAttribute("enterkeyhint", "done"); inp.autocomplete = "off"; inp.spellcheck = false;
    wrap.appendChild(inp);
    var rm = null;
    if(!isNick){
      rm = document.createElement("button"); rm.type = "button"; rm.className = "meRoom" + (o.roomShow ? "" : " on");
      var rmLbl = function(){ var hide = rm.classList.contains("on"); rm.textContent = hide ? "🏫 숨김" : "🏫 보임"; rm.title = hide ? "교실 화면(공용 기기)에서는 숨겨요 — 누르면 보이게" : "교실 화면(공용 기기)에서도 보여요 — 누르면 숨기기"; rm.setAttribute("aria-pressed", hide ? "true" : "false"); };
      rmLbl();
      rm.addEventListener("mousedown", function(e){ e.preventDefault(); });   // 입력 칸에서 커서가 빠지지 않게
      rm.addEventListener("click", function(e){ e.preventDefault(); e.stopPropagation(); rm.classList.toggle("on"); rmLbl(); inp.focus(); });
      wrap.appendChild(rm);
    }
    var cnt = document.createElement("small"); cnt.className = "meCnt"; wrap.appendChild(cnt);
    function count(){ cnt.textContent = inp.value.length + "/" + inp.maxLength; }
    count(); inp.addEventListener("input", count);
    host.replaceWith(wrap);
    var done = false;
    function finish(save){
      if(done) return; done = true;
      hd.classList.remove("editing", "edNick", "edLine");               // 다시 그릴 수 있게
      if(save){ var p = {}; p[isNick ? "nick" : "line"] = inp.value; if(rm) p.roomShow = !rm.classList.contains("on"); set(p);
        var t = T(); if(t && t.ui && t.ui.toast) t.ui.toast(isNick ? (inp.value.trim() ? "🦉 이제 '" + inp.value.trim() + "'(이)라고 부를게요" : "애칭을 비웠어요 — 이름으로 보여요") : (inp.value.trim() ? "나만의 한 줄을 적었어요" : "나만의 한 줄을 비웠어요")); }
      else paint();
    }
    inp.addEventListener("keydown", function(e){
      if(e.isComposing) return;
      if(e.key === "Enter"){ e.preventDefault(); finish(true); }
      else if(e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); finish(false); }
    });
    inp.addEventListener("blur", function(){ setTimeout(function(){ finish(true); }, 0); });
    inp.focus(); try{ inp.setSelectionRange(inp.value.length, inp.value.length); }catch(e){}
  }
  function editing(){ return !!document.querySelector(".meHd.editing"); }

  /* ── 휴대폰·좁은 화면: 맨 위 줄 왼쪽에 작은 쌤비 + 애칭, 그 아래 나만의 한 줄 (sbbar.js 가 자리를 만듦) ── */
  function chipHTML(){
    return '<button type="button" class="meChip" data-me-open title="' + (canEdit() ? "애칭 · 나만의 한 줄 고치기" : "") + '">' + owl(22) + "<b>" + esc(nick()) + "</b></button>";
  }
  function mobLineHTML(){ var ln = lineShown(); return ln ? '<div class="meMobLine" data-me-open>' + esc(ln) + "</div>" : ""; }

  /* ── 작은 창: 휴대폰 · 꾸미기 메뉴 (두 칸을 함께) ── */
  function openDlg(){
    if(!canEdit()){ var t0 = T(); if(t0 && t0.ui) t0.ui.toast("애칭·한 줄은 내 기기(교무실 PC·휴대폰)에서 고쳐요"); return; }
    var o = get(), d = document.getElementById("meDlg");
    if(d) d.remove();
    d = document.createElement("dialog"); d.id = "meDlg"; d.setAttribute("aria-label", "내 쌤 노트");
    d.innerHTML = '<form method="dialog"><div class="mdH">' + owl(52) + '<div><b>내 쌤 노트</b><small>홈 왼쪽 위에 보이는 나만의 이름표예요</small></div></div>'
      + '<label class="mdF"><span>애칭 <em>' + NICK_MAX + '자</em></span><input name="nick" type="text" maxlength="' + NICK_MAX + '" autocomplete="off" placeholder="' + esc(myName() ? myName() + " (비우면 이름)" : "불리고 싶은 애칭") + '" value="' + esc(o.nick) + '"></label>'
      + '<label class="mdF"><span>나만의 한 줄 <em>' + LINE_MAX + '자 · 비우면 안 보여요</em></span><input name="line" type="text" maxlength="' + LINE_MAX + '" autocomplete="off" placeholder="예: 천천히, 끝까지" value="' + esc(o.line) + '"></label>'
      + '<label class="mdC"><input name="room" type="checkbox"' + (o.roomShow ? "" : " checked") + '> 교실 화면(공용 기기)에서는 한 줄 숨기기</label>'
      + '<div class="mdA"><button type="button" class="mdOwl" data-me-coat><i class=tti data-ic=owl></i>깃털 색</button><span></span><button type="button" value="cancel" data-x>닫기</button><button type="submit" value="ok" class="ok">저장</button></div></form>';
    document.body.appendChild(d);
    var f = d.querySelector("form");
    d.querySelector("[data-x]").onclick = function(){ d.close(); };
    d.querySelector("[data-me-coat]").onclick = function(){ d.close(); coatDlg(); };
    f.addEventListener("submit", function(e){ e.preventDefault(); set({nick: f.nick.value, line: f.line.value, roomShow: !f.room.checked}); d.close(); var t = T(); if(t && t.ui) t.ui.toast("🦉 저장했어요"); });
    d.addEventListener("click", function(e){ if(e.target === d) d.close(); });
    d.addEventListener("close", function(){ d.remove(); });
    if(d.showModal) d.showModal(); else d.setAttribute("open", "");
  }
  /* 쌤비 옷장 (sbart.js 의 고르기 칸을 그대로) */
  function coatDlg(){
    var A = window.TT_SBART; if(!A || !A.coatPicker) return;
    if(!canEdit()) return;
    var d = document.getElementById("sbCoatDlg"); if(d) d.remove();
    d = document.createElement("dialog"); d.id = "sbCoatDlg"; d.setAttribute("aria-label", "쌤비 옷장");
    d.innerHTML = "<h2><i class=tti data-ic=owl></i>쌤비 옷장</h2><p>깃털 색만 바뀌고, 소품·표정은 그대로예요.</p>" + A.coatPicker()
      + '<div class="acts"><span>배지를 모으면 특별한 색이 열려요</span><button type="button" data-ok>다 골랐어요</button></div>';
    document.body.appendChild(d);
    d.addEventListener("click", function(e){ if(e.target === d || (e.target.closest && e.target.closest("[data-ok]"))) d.close(); });
    d.addEventListener("close", function(){ d.remove(); });
    if(d.showModal) d.showModal(); else d.setAttribute("open", "");
  }

  /* 다시 그리기 */
  function paint(){
    Array.prototype.forEach.call(document.querySelectorAll("#sbRail .meHd"), function(hd){
      if(hd.classList.contains("editing") && document.activeElement && hd.contains(document.activeElement)) return;
      var tmp = document.createElement("div"); tmp.innerHTML = railHTML(); hd.replaceWith(tmp.firstChild);
    });
    Array.prototype.forEach.call(document.querySelectorAll(".meChip"), function(c){ var tmp = document.createElement("div"); tmp.innerHTML = chipHTML(); c.replaceWith(tmp.firstChild); });
    var hero = document.getElementById("sbHero"), ml = hero && hero.querySelector(".meMobSlot");
    if(ml) ml.innerHTML = mobLineHTML();
  }

  document.addEventListener("click", function(e){
    var t = e.target; if(!t || !t.closest) return;
    var b;
    if((b = t.closest("[data-me-nick]"))){ e.preventDefault(); e.stopPropagation(); inlineEdit("nick", b); return; }
    if((b = t.closest("[data-me-line]"))){ e.preventDefault(); e.stopPropagation(); inlineEdit("line", b); return; }
    if(t.closest("[data-me-owl]")){ e.preventDefault(); e.stopPropagation(); coatDlg(); return; }
    if(t.closest("[data-me-open]")){ e.preventDefault(); e.stopPropagation(); openDlg(); return; }
  }, true);
  window.addEventListener("storage", function(e){ if(e.key === KEY) paint(); });
  document.addEventListener("tt-coat", function(){ /* 깃털 색은 CSS 변수라 다시 그리지 않아도 바뀜 */ });

  /* 모양 */
  var CSS = ""
    + "#sbRail.hm .meHd{display:flex;align-items:center;gap:8px;height:44px;flex:none;padding:0 2px;min-width:0}"
    + "#sbRail.hm .meOwl{flex:none;width:42px;height:44px;border:0;background:none;padding:0;cursor:pointer;border-radius:12px;display:flex;align-items:center;justify-content:center;transition:transform .15s}"
    + "#sbRail.hm .meOwl:hover{transform:rotate(-6deg) scale(1.06)}#sbRail.hm .meOwl:focus-visible{outline:2px solid var(--t-accent);outline-offset:1px}"
    + "#sbRail.hm .meOwl svg{display:block;width:40px;height:40px}"
    + "#sbRail.hm .meTx{display:flex;flex-direction:column;justify-content:center;min-width:0;flex:1;gap:1px}"
    + "#sbRail.hm .meNick,#sbRail.hm .meLine{align-self:flex-start;font:inherit;border:0;background:none;padding:1px 4px;margin:0 0 0 -4px;text-align:left;color:var(--t-ink);border-radius:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;box-sizing:border-box}"
    + "#sbRail.hm .meNick{font-size:16px;font-weight:800;letter-spacing:-.3px;line-height:1.25}"
    + "#sbRail.hm .meLine{font-size:12px;color:var(--t-sub);line-height:1.3}"
    + "#sbRail.hm button.meNick,#sbRail.hm button.meLine{cursor:text}"
    + "#sbRail.hm button.meNick:hover,#sbRail.hm button.meLine:hover{background:var(--t-chip)}"
    + "#sbRail.hm .meLine.add{color:var(--t-faint);opacity:0;transition:opacity .15s}"
    + "#sbRail.hm .meHd.noLine .meTx{position:relative}#sbRail.hm .meHd.noLine .meLine.add{position:absolute;left:4px;top:calc(100% - 1px)}"
    + "#sbRail.hm .meHd:hover .meLine.add,#sbRail.hm .meLine.add:focus-visible{opacity:1}"
    + "#sbRail.hm .meEd{display:flex;align-items:center;gap:3px;min-width:0;position:relative}"
    + "#sbRail.hm .meEd input{flex:1;min-width:0;font:inherit;border:1.5px solid var(--t-accent);border-radius:7px;padding:2px 6px;background:var(--t-card);color:var(--t-ink);outline:none;box-shadow:0 0 0 3px var(--t-accent-soft)}"
    + "#sbRail.hm .edNick .meEd input{font-size:14.5px;font-weight:800}#sbRail.hm .edLine .meEd input{font-size:12px}"
    + "#sbRail.hm .meRoom{flex:none;font:inherit;font-size:10.5px;border:1px solid var(--t-line);background:var(--t-card);color:var(--t-sub);border-radius:6px;padding:2px 3px;cursor:pointer;white-space:nowrap}"
    + "#sbRail.hm .meRoom.on{background:var(--t-accent-soft);color:var(--t-accent);border-color:transparent}"
    + "#sbRail.hm .meCnt{position:absolute;right:2px;top:-13px;font-size:9.5px;color:var(--t-faint);pointer-events:none}"
    + "html.sbMini #sbRail.hm .meTx{display:none}html.sbMini #sbRail.hm .meHd{justify-content:center}"
    + ".meChip,.meMobLine{display:none}"
    + "@media (max-width:899px),(max-height:459px){"
    + "  #sbHero .top .sp:has(.meChip){display:flex;align-items:flex-end;line-height:1.2}"   // v2.79.2 애칭과 날짜의 글자 아래선을 맞춤(아래 정렬)
    + "  #sbHero .top .sp:has(.meChip) .meChip{align-items:flex-end;line-height:1.2;min-height:0!important;height:auto}#sbHero .top .sp:has(.meChip) .meChip svg{margin-bottom:-1px}"
    + "  #sbHero .top:has(.meChip) > .fav,#sbHero .top:has(.meChip) > details.more{position:relative;top:4px}"
    + "  #sbHero .top:has(.meChip) > .fav,#sbHero .top:has(.meChip) > details.more > summary{width:36px!important;height:36px!important;min-width:36px!important;min-height:36px!important;padding:0!important}#sbHero .top:has(.meChip) > details.more{margin-left:-6px!important;display:flex!important;align-items:center;height:36px;line-height:1}"
    + "  #sbHero .top:has(.meChip) > details.more > summary{font-size:0!important;position:relative;color:var(--t-sub)}#sbHero .top:has(.meChip) > details.more > summary::before{content:'';position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px 0 0 -2px;border-radius:50%;background:currentColor;box-shadow:-7px 0 0 currentColor,7px 0 0 currentColor}"   // v2.79.6 ⋯ 를 글꼴과 상관없이 칸 한가운데 점 세 개로   // v2.79.6 ☆ · ⋯ 사이를 좁게   // v2.79.5 ☆ · ⋯ 도 이름·날짜 글자 높이에 맞춤
    + "  #sbHero .top .sp:has(.meChip) > .lg,#sbHero .top .sp:has(.meChip) > .st{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
    + "  #sbHero .top .meChip{display:inline-flex;align-items:center;gap:4px;font:inherit;border:0;background:none;padding:0 6px 0 0;margin:0 4px 0 -2px;color:var(--t-ink);cursor:pointer;vertical-align:middle;max-width:46vw;min-width:0}"
    + "  #sbHero .top .meChip svg{width:22px;height:22px;flex:none}"
    + "  #sbHero .top .meChip b{font-size:14px;font-weight:800;letter-spacing:-.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
    + "  #sbHero .meMobLine{display:block;font-size:12.5px;color:var(--t-sub);text-align:center;margin:-2px 12px 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}"
    + "}"
    + "#meDlg{border:0;border-radius:20px;padding:18px 18px 14px;width:min(400px,92vw);box-shadow:0 14px 44px rgba(0,0,0,.28);background:var(--t-card,#fff);color:var(--t-ink,#1d2733);font-family:var(--t-font,inherit)}"
    + "#meDlg::backdrop{background:rgba(20,30,45,.45)}"
    + "#meDlg .mdH{display:flex;align-items:center;gap:10px;margin-bottom:12px}#meDlg .mdH svg{flex:none}#meDlg .mdH b{display:block;font-size:18px}#meDlg .mdH small{font-size:12.5px;color:var(--t-sub,#5b6773)}"
    + "#meDlg .mdF{display:block;margin-bottom:10px}#meDlg .mdF span{display:block;font-size:13px;font-weight:700;margin-bottom:4px}#meDlg .mdF em{font-style:normal;font-weight:400;color:var(--t-faint,#9aa5b1);font-size:11.5px;margin-left:4px}"
    + "#meDlg .mdF input{width:100%;box-sizing:border-box;font:inherit;font-size:16px;border:1.5px solid var(--t-line,#dde3ea);border-radius:10px;padding:9px 11px;background:var(--t-card,#fff);color:var(--t-ink,#1d2733)}"
    + "#meDlg .mdF input:focus{outline:none;border-color:var(--t-accent,#2f6fb5);box-shadow:0 0 0 3px var(--t-accent-soft,#e6f0fa)}"
    + "#meDlg .mdC{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--t-sub,#5b6773);margin:2px 0 12px}#meDlg .mdC input{width:17px;height:17px;accent-color:var(--t-accent,#2f6fb5)}"
    + "#meDlg .mdA{display:flex;align-items:center;gap:6px}#meDlg .mdA span{flex:1}"
    + "#meDlg .mdA button{font:inherit;font-size:14px;border:1px solid var(--t-line,#dde3ea);background:var(--t-card,#fff);color:var(--t-ink,#1d2733);border-radius:10px;padding:8px 13px;cursor:pointer}"
    + "#meDlg .mdA .ok{border:0;background:var(--t-accent,#2f6fb5);color:#fff;font-weight:700;padding:8px 18px}";
  function css(){ if(document.getElementById("meCss") || !document.head) return; var s = document.createElement("style"); s.id = "meCss"; s.textContent = CSS; document.head.appendChild(s); }
  if(document.head) css(); else document.addEventListener("DOMContentLoaded", css);

  window.TT_ME = {get: get, set: set, nick: nick, line: lineShown, railHTML: railHTML, chipHTML: chipHTML, mobLineHTML: mobLineHTML, open: openDlg, coat: coatDlg, editing: editing, paint: paint};
})();
