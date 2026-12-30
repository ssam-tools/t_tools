/* 쌤 노트 v2.80 · 📝 내 메모 (떠오른 생각·짧은 글을 빠르게 적어 두는 메모장)
   원칙: 적는 곳을 새로 만들지 않습니다 — 검색창에 적고 Enter(맨 앞 '-'는 바로 메모) · 휴대폰 홈 '말로 기록' → 메모.
         꺼내 보는 곳만 더합니다 — PC 쌤비 주머니 '메모' 칸 · 휴대폰 찾기 탭 '이번 주 일정' 아래 · 검색창 찾기.
   자료: 글 = tt_memo_v1 (이 기기 + 내 기기 동기화·전체 백업에 함께, 교실 기기로는 가지 않음)
         소리 = 이 기기 안(IndexedDB 'tt_memo_au')에만 — 동기화·백업에 들어가지 않고 어디로도 보내지 않음. 한 번에 1분까지.
   교실 기기(공용)에서는 메모가 보이지도, 적히지도 않습니다.
   쓰는 법: TT_MEMO.add(글) · open([id]) · record() · list() · find(q) · rowFor(q) */
(function(){
  "use strict";
  if(!window.TT || window.TT_MEMO) return;
  var KEY = "tt_memo_v1", TRASH_DAYS = 30, MAX_SEC = 60, DOW = "일월화수목금토";
  var ROOM = !!TT.classroom || (function(){ try{ return localStorage.getItem("ttv_device") === "classroom"; }catch(e){ return false; } })();
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function uid(){ return "o" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function when(t){
    var d = new Date(t), n = new Date(), a = new Date(n.getFullYear(), n.getMonth(), n.getDate()), b = new Date(d.getFullYear(), d.getMonth(), d.getDate()), k = Math.round((a - b) / 864e5);
    var hm = d.getHours() + ":" + pad(d.getMinutes());
    return k === 0 ? "오늘 " + hm : k === 1 ? "어제 " + hm : k < 7 ? DOW[d.getDay()] + "요일" : (d.getMonth() + 1) + "/" + d.getDate() + (d.getFullYear() !== n.getFullYear() ? "/" + String(d.getFullYear()).slice(2) : "");
  }
  function first(t){ return String(t || "").split("\n")[0].trim(); }

  /* ── 자료 ── */
  function load(){
    var d = TT.store.get(KEY, null); d = d && Array.isArray(d.items) ? d : {items: []};
    var cut = Date.now() - TRASH_DAYS * 864e5, gone = d.items.filter(function(x){ return x.del && x.del < cut; });
    if(gone.length){ d.items = d.items.filter(function(x){ return !(x.del && x.del < cut); }); gone.forEach(function(x){ if(x.au) au.del(x.id); }); TT.store.set(KEY, d); }
    return d;
  }
  function save(d, why){ var ok = TT.store.set(KEY, d); window.dispatchEvent(new CustomEvent("tt-memo-change", {detail: why || ""})); return ok; }
  function live(){ return load().items.filter(function(x){ return !x.del; }).sort(function(a, b){ return (!!b.pin - !!a.pin) || (b.at - a.at); }); }
  function get(id){ return load().items.filter(function(x){ return x.id === id; })[0] || null; }
  function edit(id, fn, why){ var d = load(), x = d.items.filter(function(y){ return y.id === id; })[0]; if(!x) return null; fn(x); x.up = Date.now(); save(d, why); return x; }
  function add(text, opt){
    if(ROOM) return null;
    text = String(text || "").replace(/\r/g, "").trim().slice(0, 2000); opt = opt || {};
    if(!text && !opt.au) return null;
    var d = load(), x = {id: opt.id || uid(), t: text, at: Date.now(), up: Date.now(), pin: false};
    if(opt.au) x.au = 1;
    if(opt.sec) x.sec = opt.sec;
    d.items.push(x); if(!save(d, "add")) return null;
    try{ if(TT.joy && TT.joy.count) TT.joy.count("memo"); }catch(e){}
    return x;
  }
  function remove(id){ return edit(id, function(x){ x.del = Date.now(); }, "del"); }
  function restore(id){ return edit(id, function(x){ delete x.del; }, "restore"); }
  function purge(id){ var d = load(), x = d.items.filter(function(y){ return y.id === id; })[0]; d.items = d.items.filter(function(y){ return y.id !== id; }); save(d, "purge"); if(x && x.au) au.del(id); }
  function find(q, n){
    q = String(q || "").replace(/\s/g, "").toLowerCase(); if(q.length < 2) return [];
    return live().filter(function(x){ return String(x.t || "").replace(/\s/g, "").toLowerCase().indexOf(q) >= 0; }).slice(0, n || 3);
  }
  function toTodo(id){
    var x = get(id); if(!x) return;
    var t = first(x.t).slice(0, 120) || "메모에서 옮긴 할 일", date = "";
    try{ if(window.TT_FIND && TT_FIND.parseDate){ var p = TT_FIND.parseDate(t); if(p && p.date){ date = p.date; t = (p.rest || t).trim() || t; } } }catch(e){}
    var M = TT.store.get("tt_mytodo_v1", null); M = M && Array.isArray(M.items) ? M : {items: []};
    var it = {id: "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: t, date: date, done: false, created: Date.now(), from: "memo"};
    M.items.push(it); if(!TT.store.set("tt_mytodo_v1", M)){ TT.ui.toast("저장하지 못했어요"); return; }
    window.dispatchEvent(new CustomEvent("tt-mytodo-change", {detail: "memo"}));
    remove(id);
    TT.ui.toast("내 할 일로 보냈어요" + (date ? " · " + (+date.slice(5, 7)) + "/" + (+date.slice(8)) : "") + " (메모는 휴지통에)", function(){
      var M2 = TT.store.get("tt_mytodo_v1", null); if(M2 && M2.items){ M2.items = M2.items.filter(function(z){ return z.id !== it.id; }); TT.store.set("tt_mytodo_v1", M2); window.dispatchEvent(new CustomEvent("tt-mytodo-change", {detail: "memo"})); }
      restore(id); paint();
    });
  }

  /* ── 소리 (이 기기 안에만) ── */
  var au = (function(){
    var DBN = "tt_memo_au", dbp = null;
    function db(){ if(!window.indexedDB) return Promise.reject(new Error("no idb")); if(dbp) return dbp; dbp = new Promise(function(ok, no){ var r = indexedDB.open(DBN, 1); r.onupgradeneeded = function(){ r.result.createObjectStore("a"); }; r.onsuccess = function(){ ok(r.result); }; r.onerror = function(){ dbp = null; no(r.error); }; }); return dbp; }
    function tx(mode, fn){ return db().then(function(d){ return new Promise(function(ok, no){ var t = d.transaction("a", mode), r = fn(t.objectStore("a")); t.oncomplete = function(){ ok(r && r.result); }; t.onerror = function(){ no(t.error); }; }); }); }
    return {
      put: function(id, blob){ return tx("readwrite", function(s){ return s.put(blob, id); }); },
      get: function(id){ return tx("readonly", function(s){ return s.get(id); }); },
      del: function(id){ return tx("readwrite", function(s){ return s.delete(id); }).catch(function(){}); }
    };
  })();

  /* ── 메모장 화면 ── */
  var css = ".ttm{border:0;border-radius:18px;padding:14px 16px 12px;width:min(860px,96vw);height:min(640px,calc(100vh - 24px));box-sizing:border-box;box-shadow:0 12px 44px rgba(0,0,0,.28);background:var(--t-card,#fff);color:var(--t-ink,#1d2733);font:14px/1.5 var(--t-font,'Malgun Gothic','Apple SD Gothic Neo','Noto Sans KR',system-ui,sans-serif)}"
    + ".ttm[open]{display:flex;flex-direction:column;gap:8px}.ttm::backdrop{background:rgba(20,30,45,.45)}"
    + ".ttm .mh{display:flex;align-items:center;gap:8px}.ttm .mh b{font-size:17px}.ttm .mh .n{font-size:12.5px;color:var(--t-sub,#5b6773)}"
    + ".ttm .lock{font-size:11.5px;font-weight:700;color:var(--t-sub,#5b6773);background:var(--t-chip,#eceff3);border-radius:999px;padding:1px 8px}"
    + ".ttm .sp{flex:1}.ttm .ib{font:inherit;font-size:13px;border:1px solid var(--t-line,#dde3ea);background:var(--t-card,#fff);color:var(--t-ink,#1d2733);border-radius:10px;padding:5px 10px;cursor:pointer}"
    + ".ttm .ib.x{border:0;font-size:18px;padding:2px 8px;color:var(--t-sub,#5b6773)}.ttm .ib[aria-pressed=true]{background:var(--t-accent-soft,#e9f2fc);border-color:var(--t-accent,#2f6fb5);color:var(--t-accent,#2f6fb5);font-weight:700}"
    + ".ttm .mi{display:flex;gap:6px;align-items:flex-end}.ttm .mi textarea{flex:1;min-width:0;font:inherit;font-size:15px;line-height:1.45;border:1.5px solid var(--t-line,#dde3ea);border-radius:12px;padding:8px 11px;background:var(--t-field,#fbfcfd);color:var(--t-ink,#1d2733);resize:none;height:42px;min-height:0;max-height:120px;box-sizing:border-box;overflow:hidden}"
    + ".ttm .mi textarea:focus{outline:0;border-color:var(--t-accent,#2f6fb5)}"
    + ".ttm .mi button{flex:none;height:42px;min-width:42px;font:inherit;font-size:14px;font-weight:700;border:1.5px solid var(--t-line,#dde3ea);background:var(--t-card,#fff);color:var(--t-ink,#1d2733);border-radius:12px;padding:0 12px;cursor:pointer}"
    + ".ttm .mi button.p{background:var(--t-accent,#2f6fb5);border-color:var(--t-accent,#2f6fb5);color:var(--t-on,#fff)}.ttm .mi .mic{font-size:18px;padding:0}"
    + ".ttm .mr{display:flex;align-items:center;gap:10px;border-radius:12px;padding:8px 12px;background:var(--t-danger-soft,#fdeceb);color:var(--t-ink,#1d2733)}"
    + ".ttm .mr .dot{width:10px;height:10px;border-radius:50%;background:var(--t-danger,#b3261e);flex:none;animation:ttmBlink 1s infinite}@keyframes ttmBlink{50%{opacity:.25}}"
    + ".ttm .mr .tm{font-weight:800;font-variant-numeric:tabular-nums;flex:none}.ttm .mr .lv{flex:1;min-width:0;font-size:13.5px;color:var(--t-sub,#5b6773);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
    + ".ttm .mr button{font:inherit;font-weight:800;border:0;border-radius:10px;padding:6px 12px;background:var(--t-danger,#b3261e);color:#fff;cursor:pointer;flex:none}"
    + ".ttm .mq{font:inherit;font-size:13.5px;border:1px solid var(--t-line,#dde3ea);border-radius:10px;padding:5px 10px;background:var(--t-field,#fbfcfd);color:var(--t-ink,#1d2733);width:200px;max-width:45%}"
    + ".ttm .ml{list-style:none;margin:0;padding:2px;flex:1 1 auto;min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px;align-content:start}"
    + ".ttm .ml li{position:relative;display:flex;flex-direction:column;gap:4px;border:1px solid var(--t-line,#dde3ea);border-radius:14px;padding:9px 11px 7px;background:var(--t-card,#fff);min-height:84px;box-sizing:border-box}"
    + ".ttm .ml li.pin{border-color:var(--t-accent,#2f6fb5);background:var(--t-accent-soft,#e9f2fc)}.ttm .ml li.on{box-shadow:0 0 0 2px var(--t-accent,#2f6fb5)}"
    + ".ttm .ml .tx{flex:1;white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere;cursor:text;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden;font-size:14px}"
    + ".ttm .ml .tx.au0{color:var(--t-sub,#5b6773);font-style:italic}"
    + ".ttm .ml textarea{font:inherit;font-size:14px;width:100%;box-sizing:border-box;min-height:84px;border:1.5px solid var(--t-accent,#2f6fb5);border-radius:10px;padding:6px 8px;resize:vertical;background:var(--t-field,#fbfcfd);color:var(--t-ink,#1d2733)}"
    + ".ttm .ml .ft{display:flex;align-items:center;gap:2px;font-size:11.5px;color:var(--t-sub,#5b6773)}.ttm .ml .ft .d{flex:1;white-space:nowrap}"
    + ".ttm .ml .ft button{font:inherit;font-size:12px;border:0;background:transparent;color:var(--t-sub,#5b6773);border-radius:8px;padding:3px 6px;cursor:pointer;white-space:nowrap}"
    + ".ttm .ml .ft button:hover{background:var(--t-chip,#eceff3);color:var(--t-ink,#1d2733)}.ttm .ml .ft button.pn[aria-pressed=true]{color:var(--t-accent,#2f6fb5)}"
    + ".ttm .ml .ft button.dx:hover{background:var(--t-danger-soft,#fdeceb);color:var(--t-danger,#b3261e)}"
    + ".ttm .ml audio{width:100%;height:32px}"
    + ".ttm .none{grid-column:1/-1;text-align:center;color:var(--t-sub,#5b6773);padding:34px 10px;border:1.5px dashed var(--t-line,#dde3ea);border-radius:14px;font-size:14px;line-height:1.7}"
    + ".ttm .mfoot{font-size:11.5px;color:var(--t-sub,#5b6773);display:flex;gap:10px;flex-wrap:wrap}.ttm .mfoot b{color:var(--t-ink,#1d2733)}"
    + "@media (max-width:600px){.ttm{width:100vw;max-width:100vw;height:calc(100dvh - 10px);margin:auto 0 0;border-radius:18px 18px 0 0;padding:12px 12px 10px}.ttm .ml{grid-template-columns:1fr}.ttm .mq{width:auto;flex:1;max-width:none}.ttm .lock{display:none}.ttm .mfoot{display:none}}";
  var dlg = null, mode = "list", sel = "", q = "", editing = "";
  function ensure(){
    if(dlg) return dlg;
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    dlg = document.createElement("dialog"); dlg.className = "ttm"; dlg.setAttribute("aria-label", "내 메모");
    dlg.innerHTML = '<div class="mh"><b><i class=tti data-ic=pencil></i>내 메모</b><span class="n"></span><span class="lock" title="이 기기와 내 기기 동기화에만 — 교실 기기·다른 선생님에게는 보이지 않아요"><i class=tti data-ic=lock></i>나만 보기</span><span class="sp"></span>'
      + '<input class="mq" type="search" placeholder="메모 찾기" aria-label="메모 찾기"><button type="button" class="ib" data-m="trash" aria-pressed="false"><i class=tti data-ic=trash></i><span></span></button><button type="button" class="ib x" data-m="x" title="닫기 (Esc)" aria-label="닫기">✕</button></div>'
      + '<form class="mi" autocomplete="off"><textarea placeholder="떠오른 생각을 적고 Enter (줄 바꿈은 Shift+Enter)" aria-label="새 메모" maxlength="2000"></textarea>'
      + '<button type="button" class="mic" data-m="rec" title="말로 메모 — 받아쓴 글과 소리를 함께 남겨요 (1분까지)" aria-label="말로 메모"><i class=tti data-ic=mic></i></button><button class="p" type="submit">남기기</button></form>'
      + '<div class="mr" hidden><span class="dot"></span><span class="tm">0:00</span><span class="lv">말씀하세요…</span><button type="button" data-m="stop">■ 멈추고 남기기</button></div>'
      + '<ul class="ml"></ul>'
      + '<div class="mfoot"><span><i class=tti data-ic=bolt></i>어디서나 검색창에 <b>- 생각</b> 하고 Enter면 바로 메모</span><span><i class=tti data-ic=pin></i>고정 · 할 일로 보내기</span><span><i class=tti data-ic=lock></i>소리는 이 기기에만 · 지운 메모는 ' + TRASH_DAYS + '일 동안 휴지통에</span></div>';
    document.body.appendChild(dlg);
    var ta = dlg.querySelector(".mi textarea");
    function grow(){ ta.style.height = "42px"; ta.style.height = Math.min(120, ta.scrollHeight + 2) + "px"; }
    ta.addEventListener("input", grow);
    ta.addEventListener("keydown", function(e){ if(e.key === "Enter" && !e.shiftKey && !e.isComposing){ e.preventDefault(); dlg.querySelector(".mi").requestSubmit ? dlg.querySelector(".mi").requestSubmit() : submit(); } });
    function submit(){ var v = ta.value.trim(); if(!v) return; var x = add(v); if(!x){ TT.ui.toast("저장하지 못했어요"); return; } ta.value = ""; grow(); mode = "list"; q = ""; dlg.querySelector(".mq").value = ""; sel = x.id; paint(); ta.focus(); }
    dlg.querySelector(".mi").addEventListener("submit", function(e){ e.preventDefault(); submit(); });
    dlg.querySelector(".mq").addEventListener("input", function(e){ q = e.target.value.trim(); paint(); });
    dlg.addEventListener("click", function(e){
      if(e.target === dlg){ dlg.close(); return; }
      var b = e.target.closest("[data-m]"); if(!b){ var tx = e.target.closest(".tx"); if(tx && mode === "list"){ editing = tx.closest("li").getAttribute("data-id"); paint(); } return; }
      var m = b.getAttribute("data-m"), li = b.closest("li"), id = li && li.getAttribute("data-id");
      if(m === "x") dlg.close();
      else if(m === "trash"){ mode = mode === "trash" ? "list" : "trash"; editing = ""; paint(); }
      else if(m === "rec") rec.start();
      else if(m === "stop") rec.stop();
      else if(m === "pin"){ edit(id, function(x){ x.pin = !x.pin; }, "pin"); paint(); }
      else if(m === "todo") { toTodo(id); paint(); }
      else if(m === "del"){ remove(id); paint(); TT.ui.toast("🗑️ 휴지통으로 옮겼어요", function(){ restore(id); paint(); }); }
      else if(m === "back"){ restore(id); paint(); TT.ui.toast("메모를 되살렸어요"); }
      else if(m === "gone"){ TT.ui.confirm("아주 지우기", "이 메모를 휴지통에서도 지울까요? 되돌릴 수 없어요.", "아주 지우기", function(){ purge(id); paint(); }); }
      else if(m === "play") playAu(id, li);
      else if(m === "save" || m === "cancel"){ if(m === "save") saveEdit(li); editing = ""; paint(); }
    });
    dlg.addEventListener("keydown", function(e){
      var t = e.target; if(t.tagName !== "TEXTAREA" || !t.closest(".ml")) return;
      if(e.key === "Escape"){ e.preventDefault(); editing = ""; paint(); }
      else if(e.key === "Enter" && (e.ctrlKey || e.metaKey)){ e.preventDefault(); saveEdit(t.closest("li")); editing = ""; paint(); }
    });
    dlg.addEventListener("close", function(){ rec.stop(true); editing = ""; window.dispatchEvent(new CustomEvent("tt-memo-change", {detail: "close"})); });
    return dlg;
  }
  function saveEdit(li){
    var t = li && li.querySelector("textarea"); if(!t) return;
    var id = li.getAttribute("data-id"), v = t.value.replace(/\r/g, "").trim().slice(0, 2000), x = get(id);
    if(!x || v === (x.t || "")) return;
    if(!v && !x.au){ remove(id); TT.ui.toast("빈 메모는 휴지통으로", function(){ restore(id); paint(); }); return; }
    edit(id, function(y){ y.t = v; }, "edit");
  }
  var urls = [];
  function playAu(id, li){
    au.get(id).then(function(b){
      if(!b){ TT.ui.toast("소리는 녹음한 기기에만 있어요"); return; }
      var u = URL.createObjectURL(b); urls.push(u);
      var ft = li.querySelector(".ft"), a = document.createElement("audio"); a.controls = true; a.src = u; ft.parentNode.insertBefore(a, ft);
      var pb = li.querySelector('[data-m="play"]'); if(pb) pb.remove();
      a.play().catch(function(){});
    }).catch(function(){ TT.ui.toast("소리를 열지 못했어요"); });
  }
  function card(x){
    var on = x.id === sel, ed = x.id === editing && mode === "list";
    var body = ed ? '<textarea aria-label="메모 고치기">' + esc(x.t || "") + "</textarea>"
      : '<div class="tx' + (x.t ? "" : " au0") + '" title="눌러서 고치기">' + (x.t ? esc(x.t) : "소리 메모 (받아쓴 글 없음)") + "</div>";
    var ft = '<div class="ft"><span class="d">' + (x.au ? "🎙️ " : "") + esc(when(mode === "trash" ? x.del : x.at)) + (mode === "trash" ? " 지움" : "") + "</span>";
    if(mode === "trash") ft += '<button type="button" data-m="back">↩ 되살리기</button><button type="button" class="dx" data-m="gone">아주 지우기</button>';
    else if(ed) ft += '<button type="button" data-m="cancel">그만</button><button type="button" data-m="save"><b>저장</b> (Ctrl+Enter)</button>';
    else ft += (x.au ? '<button type="button" data-m="play" title="녹음 듣기">▶ 듣기</button>' : "")
      + '<button type="button" class="pn" data-m="pin" aria-pressed="' + !!x.pin + '" title="' + (x.pin ? "고정 풀기" : "맨 앞에 고정") + '"><i class=tti data-ic=pin></i></button>'
      + '<button type="button" data-m="todo" title="내 할 일로 보내기 (날짜 말이 있으면 날짜도)"><i class=tti data-ic=check></i>할 일로</button>'
      + '<button type="button" class="dx" data-m="del" title="지우기 (휴지통 ' + TRASH_DAYS + '일)">✕</button>';
    return '<li data-id="' + esc(x.id) + '" class="' + (x.pin && mode !== "trash" ? "pin" : "") + (on ? " on" : "") + '">' + body + ft + "</div></li>";
  }
  function paint(){
    if(!dlg || !dlg.open) return;
    var d = load(), L = d.items.filter(function(x){ return !x.del; }), T = d.items.filter(function(x){ return x.del; }).sort(function(a, b){ return b.del - a.del; });
    if(mode === "trash" && !T.length) mode = "list";
    var V = mode === "trash" ? T : live();
    if(q){ var qq = q.replace(/\s/g, "").toLowerCase(); V = V.filter(function(x){ return String(x.t || "").replace(/\s/g, "").toLowerCase().indexOf(qq) >= 0; }); }
    dlg.querySelector(".mh .n").textContent = mode === "trash" ? "휴지통 " + T.length + "개" : L.length + "개";
    var tb = dlg.querySelector('[data-m="trash"]'); tb.hidden = !T.length; tb.setAttribute("aria-pressed", mode === "trash"); tb.querySelector("span").textContent = T.length; tb.title = mode === "trash" ? "메모로 돌아가기" : "휴지통 (" + TRASH_DAYS + "일 뒤 저절로 지워짐)";
    dlg.querySelector(".mq").hidden = L.length < 6 && !q;
    dlg.querySelector(".mi").hidden = mode === "trash";
    var ul = dlg.querySelector(".ml");
    ul.innerHTML = V.length ? V.map(card).join("") : '<li class="none">' + (q ? "‘" + esc(q) + "’ 메모가 없어요." : mode === "trash" ? "휴지통이 비어 있어요." : "💡 떠오른 생각을 위에 적거나 🎙️ 로 말해 두세요.<br><small>검색창에 <b>- 생각</b> 하고 Enter만 눌러도 여기에 모여요.</small>") + "</li>";
    if(editing){ var t = ul.querySelector("textarea"); if(t){ t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }
    var on = ul.querySelector("li.on"); if(on) on.scrollIntoView({block: "nearest"});
    urls.forEach(function(u){ try{ URL.revokeObjectURL(u); }catch(e){} }); urls = [];
  }
  function open(id){
    if(ROOM){ TT.ui.toast("교실 기기에서는 메모를 쓰지 않아요 — 내 PC·휴대폰에서 열어 주세요"); return; }
    ensure(); mode = "list"; editing = ""; q = ""; sel = id || ""; dlg.querySelector(".mq").value = "";
    var ta = dlg.querySelector(".mi textarea"), PH = typeof ttIsPhone === "function" && ttIsPhone();
    ta.placeholder = PH ? "떠오른 생각 적기 · 말로" : "떠오른 생각을 적고 Enter (줄 바꿈은 Shift+Enter)"; if(!ta.value) ta.style.height = "42px";
    if(!dlg.open) dlg.showModal();
    paint();
    if(!id && !(typeof ttIsPhone === "function" && ttIsPhone())) setTimeout(function(){ var t = dlg.querySelector(".mi textarea"); if(t) t.focus(); }, 30);
  }

  /* ── 말로 메모: 받아쓰기(TTVoice) + 소리(MediaRecorder, 이 기기에만) · 1분 ── */
  function needVoice(cb){
    if(window.TTVoice) return cb();
    var s = document.createElement("script"); s.src = (TT.BASE || "./") + "shared/voice.js?v=" + (TT.VERSION || ""); s.onload = function(){ cb(); }; s.onerror = function(){ cb(); }; document.head.appendChild(s);
  }
  var rec = (function(){
    var on = false, mr = null, stream = null, chunks = [], eng = null, t0 = 0, tick = 0, text = "", sec = 0;
    function bar(){ return dlg && dlg.querySelector(".mr"); }
    function show(v){ var b = bar(); if(b) b.hidden = !v; var f = dlg && dlg.querySelector(".mi"); if(f) f.hidden = v || mode === "trash"; }
    function upd(lv){
      var b = bar(); if(!b) return; sec = Math.min(MAX_SEC, Math.floor((Date.now() - t0) / 1000));
      b.querySelector(".tm").textContent = Math.floor(sec / 60) + ":" + pad(sec % 60) + " / 1:00";
      if(lv != null) b.querySelector(".lv").textContent = lv || "말씀하세요…";
      if(Date.now() - t0 >= MAX_SEC * 1000) stop();
    }
    function start(){
      if(on || ROOM) return;
      ensure(); if(!dlg.open) open();
      needVoice(function(){
        var V = window.TTVoice, canSR = V && V.supported, canMR = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
        if(!canSR && !canMR){ TT.ui.toast("이 브라우저는 말로 메모를 받지 못해요 — 키보드의 음성 입력으로 적어 주세요"); return; }
        on = true; text = ""; chunks = []; t0 = Date.now(); show(true); upd("");
        clearInterval(tick); tick = setInterval(function(){ upd(null); }, 500);
        function sr(){
          if(!canSR || !on) return;
          eng = V.create({continuous: true, wakeLock: true,
            onText: function(full, interim){ text = full; upd(((full || "") + " " + (interim || "")).trim()); },
            onError: function(c, m){ if(!canMR || !mr) { TT.ui.toast(m || "받아쓰지 못했어요"); stop(true); } },
            onEnd: function(full){ if(full) text = full; }});
          try{ eng.start(); }catch(e){}
        }
        if(canMR){
          navigator.mediaDevices.getUserMedia({audio: true}).then(function(s){
            if(!on){ s.getTracks().forEach(function(t){ t.stop(); }); return; }
            stream = s;
            try{ mr = new MediaRecorder(s); mr.ondataavailable = function(e){ if(e.data && e.data.size) chunks.push(e.data); }; mr.start(1000); }catch(e){ mr = null; }
            sr();
          }).catch(function(){ mr = null; if(!canSR){ TT.ui.toast("마이크를 쓸 수 없어요 — 브라우저의 마이크 허용을 확인해 주세요"); stop(true); return; } sr(); });
        } else sr();
      });
    }
    function stop(cancel){
      if(!on) return; on = false; clearInterval(tick); show(false);
      try{ if(eng){ text = eng.text() || text; eng.stop(); } }catch(e){} eng = null;
      var m = mr, s = stream; mr = null; stream = null;
      function finish(blob){
        if(s) s.getTracks().forEach(function(t){ t.stop(); });
        if(cancel) return;
        var t = String(text || "").trim();
        if(!t && !(blob && blob.size > 2000)){ TT.ui.toast("들린 말이 없어 남기지 않았어요"); return; }
        var id = uid(), x = add(t, {id: id, au: !!(blob && blob.size > 2000), sec: sec});
        if(!x){ TT.ui.toast("저장하지 못했어요"); return; }
        if(x.au) au.put(id, blob).catch(function(){ edit(id, function(y){ delete y.au; }, "au"); TT.ui.toast("소리는 저장하지 못하고 글만 남겼어요"); });
        sel = id; paint(); TT.ui.toast("말로 메모를 남겼어요" + (x.au ? " · 소리는 이 기기에만" : ""));
      }
      if(m && m.state !== "inactive"){ m.onstop = function(){ finish(chunks.length ? new Blob(chunks, {type: chunks[0].type || "audio/webm"}) : null); }; try{ m.stop(); }catch(e){ finish(null); } }
      else finish(null);
    }
    return {start: start, stop: stop, on: function(){ return on; }};
  })();

  /* ── 검색창에서 쓰는 줄 (shared/pocket.js · shared/sbbar.js) ── */
  function after(){ try{ if(window.TT_SBAR && TT_SBAR.clearSearch) TT_SBAR.clearSearch(); }catch(e){} window.dispatchEvent(new Event("tt-home-change")); }
  function rowFor(text){
    if(ROOM) return null;
    var t = String(text || "").trim().replace(/^-\s*/, "").replace(/^메모\s*[:：]\s*/, "").trim(); if(t.length < 2) return null;
    return {kd: "memo", ic: "📝", tx: "메모로 남기기 · <b>" + esc(t.slice(0, 60)) + "</b>", sub: "📝 내 메모 · 누르면 저장 (맨 앞에 - 를 쓰면 바로)", memo: 1, go: function(){
      var x = add(t); if(!x){ TT.ui.toast("저장하지 못했어요"); return; }
      TT.ui.toast("메모로 남겼어요 · " + live().length + "개", function(){ purge(x.id); });
      after();
    }};
  }
  function hitRows(qq){
    if(ROOM) return [];
    return find(qq, 3).map(function(x){ return {ic: "📝", tx: esc(first(x.t).slice(0, 60) || "🎙️ 소리 메모"), sub: "내 메모 · " + when(x.at), go: function(){ open(x.id); }}; });
  }

  window.addEventListener("tt-memo-change", function(e){ if(e.detail !== "close" && dlg && dlg.open && !editing) paint(); });
  window.addEventListener("storage", function(e){ if(e.key && e.key.indexOf(KEY) >= 0 && dlg && dlg.open && !editing) paint(); });   // 동기화로 다른 기기 메모가 들어올 때

  window.TT_MEMO = {add: add, open: open, record: function(){ open(); rec.start(); }, list: live, find: find, rowFor: rowFor, hits: hitRows, first: first, when: when, room: ROOM};
  window.dispatchEvent(new Event("tt-memo-ready"));
  if(/[?&]memo=1/.test(location.search)){ var go = function(){ setTimeout(function(){ open(); }, 300); }; if(document.readyState === "complete") go(); else window.addEventListener("load", go); }
})();
