/* 쌤 노트 · 덜어내기 (PLAN_덜어내기, v2.90.0) — 치우기 · ⭐ · 중요도 3단계를 홈·달력·휴대폰이 함께 씁니다.
   - 원본(학사일정·업무판·출결 기록)은 지우지 않고 '내 화면에서만' 치웁니다. 내 할 일·연간 업무는 각 메뉴에서 완료 처리합니다.
   - tt_hide_v1 = {v:1, h:{열쇠: {at, day, ids, n}}, s:{열쇠: 때}} — 보관함 동기화·백업에 함께 갑니다.
     열쇠와 ids 는 글자를 줄인 값(해시)·번호뿐이라 학생 이름·일정 글이 저장되지 않습니다.
   - 묶음 알림은 새 건이 생기면, 시험·마감 일정은 전날에 한 번 다시 나타납니다. */
(function(){
  "use strict";
  if(!window.TT || window.TT_FOCUS) return;
  var KEY = "tt_hide_v1", DUE = /마감|제출|시험|고사|평가|까지/;
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function ymd(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function today(){ return ymd(new Date()); }
  function diff(a, b){ var p = String(a).split("-"), q = String(b).split("-"); return Math.round((new Date(+p[0], p[1] - 1, +p[2]) - new Date(+q[0], q[1] - 1, +q[2])) / 86400000); }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function hash(s){ var h = 2166136261; s = String(s); for(var i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  /* 일정 열쇠: 시작 날짜 + 제목(앞의 [부서] 꼬리표·빈칸은 무시) → 홈·달력·휴대폰에서 같은 일정은 같은 열쇠 */
  function evKey(d, t){ return "ev|" + d + "|" + hash(String(t || "").replace(/^\s*\[[^\]]*\]\s*/, "").replace(/\s+/g, "")); }
  function load(){ var o = TT.store.get(KEY, null); o = o && typeof o === "object" ? o : {}; o.v = 1; o.h = o.h || {}; o.s = o.s || {}; return o; }
  function save(o){
    var td = today(), old = Date.now() - 200 * 86400000;
    Object.keys(o.h).forEach(function(k){ var d = k.indexOf("ev|") === 0 ? k.split("|")[1] : ""; if(d ? diff(td, d) > 60 : o.h[k].at < old) delete o.h[k]; });
    Object.keys(o.s).forEach(function(k){ var d = k.indexOf("ev|") === 0 ? k.split("|")[1] : ""; if(d && diff(td, d) > 60) delete o.s[k]; });
    TT.store.set(KEY, o);
  }
  function changed(){ window.dispatchEvent(new Event("tt-home-change")); window.dispatchEvent(new Event("tt-focus-change")); }
  /* info: {ids: [..], n: 수, d: "YYYY-MM-DD", again: 전날 다시 보이기} */
  function hidden(key, info, o){
    var r = (o || load()).h[key]; if(!r) return false; info = info || {};
    if(info.ids){ var had = r.ids || []; if(info.ids.some(function(x){ return had.indexOf(hash(x)) < 0; })) return false; }
    else if(info.n != null && r.n != null && info.n > r.n) return false;
    if(info.d && info.again){ var left = diff(info.d, today()); if(left >= 0 && left <= 1 && diff(info.d, r.day) > 1) return false; }
    return true;
  }
  function hide(key, info, quiet){
    var o = load(), prev = o.h[key]; info = info || {};
    o.h[key] = {at: Date.now(), day: today()};
    if(info.ids) o.h[key].ids = info.ids.map(hash);
    if(info.n != null) o.h[key].n = info.n;
    save(o); changed();
    function undo(){ var o2 = load(); if(prev) o2.h[key] = prev; else delete o2.h[key]; save(o2); changed(); }
    if(!quiet) TT.ui.toast("치웠어요 🧹", undo);
    return undo;
  }
  function show(key){ var o = load(); delete o.h[key]; save(o); changed(); }
  function starred(key, o){ return !!(o || load()).s[key]; }
  function star(key){ var o = load(); if(o.s[key]) delete o.s[key]; else{ o.s[key] = Date.now(); delete o.h[key]; } save(o); changed(); }
  /* 중요도: "now"(오늘·지남·급함) · "soon"(3일 안·마감/시험 낱말·업무판 중요·⭐) · "ref"(다른 학년·지난 일정) · "" */
  function level(x){
    if(x.dim) return "ref";
    var left = x.d ? diff(x.d, today()) : null;
    if(x.now || left === 0) return "now";
    if(left != null && left < 0) return "ref";
    if(x.star || x.imp || (left != null && left <= 3) || DUE.test(x.t || "")) return "soon";
    return "";
  }
  /* 치운 것 모아 보기: 지금도 있는 항목 가운데 치운 것만 (각 화면이 목록을 내어 줌) */
  var P = [];
  function provide(fn){ P.push(fn); }
  function list(){
    var seen = {}, out = [];
    P.forEach(function(fn){ try{ fn().forEach(function(x){ if(!seen[x.key]){ seen[x.key] = 1; out.push(x); } }); }catch(e){} });
    return out;
  }
  var dlg = null;
  function open(){
    if(!dlg){
      dlg = document.createElement("dialog"); dlg.className = "fcDlg"; dlg.setAttribute("aria-label", "치운 것"); document.body.appendChild(dlg);
      dlg.addEventListener("click", function(e){
        if(e.target === dlg || e.target.closest("[data-fx]")){ dlg.close(); return; }
        var b = e.target.closest("[data-fs]"); if(b){ show(b.getAttribute("data-fs")); draw(); return; }
        if(e.target.closest("[data-fall]")){ list().forEach(function(x){ show(x.key); }); dlg.close(); }
      });
    }
    draw(); if(!dlg.open) dlg.showModal();
  }
  function draw(){
    var L = list();
    dlg.innerHTML = '<div class="fcHd"><b><i class=tti data-ic=broom></i>치운 것 ' + L.length + '</b><button type="button" data-fx aria-label="닫기">✕</button></div>'
      + (L.length ? '<ul>' + L.map(function(x){ return "<li><span>" + esc(x.label) + (x.sub ? "<small>" + esc(x.sub) + "</small>" : "") + '</span><button type="button" data-fs="' + esc(x.key) + '">되살리기</button></li>'; }).join("") + "</ul>"
        + '<div class="fcFt"><button type="button" data-fall>모두 되살리기</button></div>' : '<p>치운 것이 없어요.</p>')
      + '<small class="fcNote">원본은 지우지 않았어요. 새 건이 생기거나 시험·마감 전날에는 다시 보여요.</small>';
  }
  var css = document.createElement("style");
  css.textContent = ".fcDlg{border:0;border-radius:16px;padding:14px 16px;width:min(440px,94vw);max-height:80vh;box-shadow:0 18px 50px rgba(20,40,70,.28);background:var(--t-card,#fff);color:var(--t-ink,#1f2a37)}"
    + ".fcDlg::backdrop{background:rgba(20,30,45,.35)}.fcHd{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}"
    + ".fcDlg button{font:inherit;font-size:13px;border:1px solid var(--t-line,#dde3ea);background:var(--t-card,#fff);color:inherit;border-radius:9px;padding:5px 10px;cursor:pointer}"
    + ".fcDlg ul{list-style:none;margin:0;padding:0;max-height:52vh;overflow:auto}.fcDlg li{display:flex;gap:10px;align-items:center;padding:7px 0;border-top:1px solid var(--t-line,#eef1f4);font-size:14px}"
    + ".fcDlg li span{flex:1;min-width:0}.fcDlg li small{display:block;font-size:12px;color:var(--t-sub,#5b6775)}.fcFt{text-align:right;margin-top:8px}.fcNote{display:block;margin-top:8px;font-size:12px;color:var(--t-sub,#5b6775)}"
    /* 동그라미(치우기) · ⭐ */
    + ".fcCk{flex:none;width:17px;height:17px;min-width:17px;min-height:0;box-sizing:border-box;border-radius:50%;border:1.8px solid #C9C4B9;background:var(--t-card,#fff);padding:0;cursor:pointer;position:relative}"
    + ".fcCk::before{content:'';position:absolute;inset:-7px}.fcCk:hover{border-color:var(--t-accent,#2f6fb3)}"
    + ".fcCk:hover::after{content:'';position:absolute;left:4.5px;top:1.5px;width:4px;height:8px;border:solid var(--t-accent,#2f6fb3);border-width:0 2px 2px 0;transform:rotate(45deg)}"
    + ".fcSt{flex:none;border:0;background:transparent;padding:0 2px;font:inherit;font-size:14px;line-height:1;cursor:pointer;color:#C9C4B9}.fcSt.on{color:#E8A600}"
    + ".fcMore{border:0;background:transparent;font:inherit;font-size:12px;color:var(--t-sub,#5b6775);cursor:pointer;padding:3px 6px;border-radius:8px}.fcMore:hover{background:var(--t-chip,#f1eee8)}"
    /* 달력 아래 목록 */
    + "#sbSide .sdL .li.fc{display:flex;align-items:center;gap:6px;padding:1px 0}#sbSide .sdL .li.fc::before{display:none}"
    + "#sbSide .sdL .li.fc .tx{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;color:inherit;margin:0}"
    + "#sbSide .sdL .li.fc .dt0{flex:none;margin:0;font-size:12px;min-width:30px;border-left:3px solid var(--t-accent,#2f6fb3);padding-left:4px}"
    + "#sbSide .sdL .li.fc.k-off .dt0{border-color:#D9483B}#sbSide .sdL .li.fc.k-sch .dt0{border-color:#E08A1E}#sbSide .sdL .li.fc.k-me .dt0{border-color:#2E9D5B}"
    + "#sbSide .sdL .li.fc .fcSt:not(.on){visibility:hidden}#sbSide .sdL .li.fc:hover .fcSt,#sbSide .sdL .li.fc:focus-within .fcSt{visibility:visible}"
    + "@media (hover:none){#sbSide .sdL .li.fc .fcSt:not(.on){visibility:visible}}"
    + "#sbSide .sdL .li.fc.lv-now{font-weight:800}#sbSide .sdL .li.fc.lv-now .dt0{background:#C93A2B;color:#fff;border-color:#C93A2B;border-radius:5px;padding:0 4px;font-weight:800}"
    + "#sbSide .sdL .li.fc.lv-soon{font-weight:700}#sbSide .sdL .li.fc.lv-soon .dt0{color:var(--t-accent,#2f6fb3);font-weight:800}"
    + "#sbSide .sdL .li.fc.lv-ref,#sbSide .sdL .li.fc.gone{color:var(--t-faint,#8a95a1)}#sbSide .sdL .li.fc.gone .tx{text-decoration:line-through}"
    /* 홈 '오늘 할 일' */
    + "html[data-ui] .sbRow.lv-now .tx b{font-weight:800;color:var(--t-ink,#1f2a37)}html[data-ui] .sbRow.lv-now .n{background:#C93A2B;color:#fff;border-radius:999px;padding:2px 9px;min-width:0;font-weight:800}"
    + "html[data-ui] .sbRow.lv-soon .tx b{font-weight:700;color:var(--t-ink,#1f2a37)}html[data-ui] .sbRow.lv-soon .n{color:var(--t-accent,#2f6fb3);font-size:14px;font-weight:800}"
    + "html[data-ui] .sbRow.lv-ref .tx b{font-weight:400;color:var(--t-faint,#8a95a1)}"
    + "html[data-ui] .sbRow .fcSt:not(.on){opacity:0}html[data-ui] .sbRow:hover .fcSt,html[data-ui] .sbRow .fcSt:focus-visible{opacity:1}@media (hover:none){html[data-ui] .sbRow .fcSt:not(.on){opacity:1}}"
    /* 휴대폰 찾기 '이번 주 일정' */
    + "html.mob .mobF .fev .r{align-items:center}html.mob .mobF .fev .r.lv-now span{font-weight:800}html.mob .mobF .fev .r.lv-now small{color:#C93A2B;font-weight:800}"
    + "html.mob .mobF .fev .r.lv-soon span{font-weight:700}html.mob .mobF .fev .r.lv-soon small{color:var(--t-accent,#2f6fb3);font-weight:800}"
    + "html.mob .mobF .fev .r .fcCk{flex:none;width:21px!important;height:21px!important;min-width:21px!important;min-height:0!important;padding:0!important;border-radius:50%!important;align-self:center}";
  document.head.appendChild(css);
  window.TT_FOCUS = {hash: hash, evKey: evKey, hidden: hidden, hide: hide, show: show, starred: starred, star: star, level: level, diff: diff, provide: provide, list: list, open: open};
})();
