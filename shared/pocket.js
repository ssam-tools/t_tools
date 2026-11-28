/* 쌤 노트 v2.74 · 👜 쌤비 주머니 + 검색창 한 줄 기록 + 파일 던지기 (PLAN_주머니.md)
   원칙: 글·말은 검색창으로, 파일은 주머니로 — 교사는 넣기만 하고 어디에 넣을지는 쌤비가 정합니다.
   ① 주머니(왼쪽 메뉴 맨 아래): 위 = 지금 가장 필요한 것 1개 / 아래 = 그다음 것. 쌤비 한마디(지금·다음 수업)와 겹치는 것은 넣지 않음.
   ② 검색창 기록 칩: "3번 지각" "김○○ 상담 …" "김○○ 발표 잘함" "금요일까지 명단 제출" → 찾기 결과 맨 위에 칩. 누르기(Enter) 전에는 저장하지 않음.
   ③ 파일 던지기: 파일 이름·내용으로 알아보고 맞는 도구로 옮겨 가 그대로 넣음. 임시 칸(IndexedDB)에 1분만 두고 지움.
   모든 분류·읽기는 이 기기 안에서만 하고 아무것도 보내지 않습니다. 교실 기기(공용)에서는 쓰지 않습니다. */
(function(){
  "use strict";
  if(!window.TT || window.TT_POCKET) return;
  var BASE = TT.BASE || "./", CRM = !!TT.classroom, DOW = "일월화수목금토";
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function ymd(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function addDays(d, n){ var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function tool(id){ return typeof TT_TOOLS === "undefined" ? null : TT_TOOLS.filter(function(t){ return t.id === id; })[0] || null; }
  function hereId(){ var m = location.pathname.match(/\/apps\/([^\/]+)\//); return m ? m[1] : ""; }
  function maskOn(){ var G = TT.store.get("tt_guide_v1", null); return !!(G && G.settings && G.settings.mask); }
  function nm(s){ var n = String(s || ""); return maskOn() && n ? n[0] + "○".repeat(Math.max(1, n.length - 1)) : n; }

  /* ── ① 주머니 ── */
  var last = [];
  function hasRoster(){ try{ return TT.roster.classes().some(function(c){ return (c.students || []).length; }); }catch(e){ return false; } }
  function step(){                                                       // 이 화면의 다음 단계 (자료가 없을 때만)
    var id = hereId(), m = new Date().getMonth() + 1;
    if(id === "advisor"){ var A = TT.store.get("tt_advisor_v1", null); if(!A || !(A.students || []).length) return {ic: "📥", t: "성적일람표 여기로", s: "나이스 → 성적 → 학급별일람표 엑셀", drop: 1}; }
    if(id === "bonus") return {ic: "📥", t: "파일 3개 여기로", s: "수상경력 · 창체 · 가산점 양식", drop: 1};
    if(id === "photo") return {ic: "📥", t: "반 사진 여기로", s: "명렬표 순서대로 이름이 붙어요", drop: 1};
    if(!hasRoster() && id !== "roster" && tool("roster")) return {ic: "👥", t: "명렬표부터 넣기", s: "나이스 학생 명단 파일을 여기로 끌어와도 돼요", href: BASE + tool("roster").href};
    if((id === "book" || id === "journal" || id === "timetable") && TT.timetable && TT.timetable.has && !TT.timetable.has() && tool("timetable") && id !== "timetable") return {ic: "🕘", t: "내 시간표 넣기", s: "컴시간 화면을 붙여 넣기", href: BASE + tool("timetable").href};
    if(id === "record" && (m === 11 || m === 12 || m === 1 || m === 7)) return {ic: "🔍", t: "나이스 기재 점검", s: "글자 수 · 빠진 학생을 한 번에", href: ""};
    return null;
  }
  function todos(){
    var M = TT.store.get("tt_mytodo_v1", null), td = ymd(new Date());
    var L = M && Array.isArray(M.items) ? M.items.filter(function(x){ return x && !x.done && x.date && x.date <= td; }) : [];
    if(!L.length) return null;
    L.sort(function(a, b){ return a.date < b.date ? -1 : 1; });
    var late = L.filter(function(x){ return x.date < td; }).length;
    return {ic: "✅", t: L[0].text, s: (L[0].date < td ? "지난 할 일" : "오늘까지") + (L.length > 1 ? " · 그 밖에 " + (L.length - 1) + "개" : ""), href: BASE, k: late ? "late" : "todo"};
  }
  function items(tips){
    var L = [], s = step(), t = todos();
    if(s) L.push(s);
    if(t) L.push(t);
    (tips || []).forEach(function(n){ L.push({ic: n.k === "quote" ? "💬" : n.k === "info" ? "💡" : "📌", t: (n.ev ? n.ev + " · " : "") + n.t, s: n.tag, href: n.href || "", k: n.k}); });
    return L;
  }
  var dragOn = false;
  function html(tips){
    if(CRM) return "";
    if(dragOn) return '<div class="sbNote sbPk drop" data-pkdrop aria-label="쌤비 주머니 — 파일 놓는 곳"><b>📥 여기 놓으세요</b><small>쌤비가 알아보고 맞는 도구에 넣어요</small></div>';
    if(pend) return pendHTML();
    last = items(tips).slice(0, 2);
    if(!last.length) return "";
    return '<div class="sbNote sbPk" data-pkdrop aria-label="쌤비 주머니">' + last.map(function(x, i){
      var tip = esc(x.t + (x.s ? " · " + x.s : ""));
      return '<button type="button" class="pk' + (i ? " p2" : " p1") + (x.k ? " k-" + x.k : "") + '" data-pk="' + i + '" title="' + tip + '"><i>' + x.ic + "</i><span><b>" + esc(x.t) + "</b>" + (i === 0 && x.s ? "<small>" + esc(x.s) + "</small>" : "") + "</span></button>";
    }).join("") + "</div>";
  }
  function redraw(){ if(window.TT_SBAR && TT_SBAR.redrawNote) TT_SBAR.redrawNote(); }
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("#sbRail [data-pk]"); if(b){
      e.preventDefault(); var x = last[+b.getAttribute("data-pk")]; if(!x) return;
      if(x.drop){ TT.ui.toast("📥 파일을 쌤비 주머니로 끌어다 놓으세요 — 알맞은 곳에 넣어 드려요"); return; }
      if(x.href) location.href = x.href; else if(x.s) TT.ui.toast(x.t + " · " + x.s);
      return;
    }
    var r = e.target.closest && e.target.closest("#sbRail [data-pkr]"); if(r){ e.preventDefault(); var k = r.getAttribute("data-pkr"); if(k === "x"){ pend = null; redraw(); return; } var f = pend && pend.files; pend = null; redraw(); if(f) send(f, ROUTES.filter(function(z){ return z.id === k; })[0]); }
  });

  /* ── ② 검색창 한 줄 기록 ── */
  var AK = {"지각": "L", "결석": "A", "병결": "A", "인정결": "R", "인정결석": "R"}, AN = {L: "지각", A: "결석", R: "인정결"};
  function students(){ var out = []; try{ TT.roster.classes().forEach(function(c){ (c.students || []).forEach(function(s){ if(s.name) out.push({c: c, s: s}); }); }); }catch(e){} return out; }
  function home(){ try{ return TT.roster.home(); }catch(e){ return null; } }
  function parseDate(txt){                                               // 업무판 찾기(today.js)와 같은 규칙
    var t0 = new Date(); t0.setHours(0, 0, 0, 0); var date = null, s = " " + txt + " ";
    function take(re, fn){ if(date) return; var m = s.match(re); if(!m) return; var r = fn(m); if(r){ date = r; s = s.replace(m[0], " "); } }
    function mk(mo, dd){ if(mo < 1 || mo > 12 || dd < 1 || dd > 31) return null; var x = new Date(t0.getFullYear(), mo - 1, dd); if(x < addDays(t0, -60)) x.setFullYear(x.getFullYear() + 1); return x; }
    take(/\s(오늘)(까지)?\s/, function(){ return t0; });
    take(/\s(내일)(까지)?\s/, function(){ return addDays(t0, 1); });
    take(/\s(모레)(까지)?\s/, function(){ return addDays(t0, 2); });
    take(/\s(다음\s?주|담주|이번\s?주)\s*([월화수목금토일])(요일)?(까지)?\s/, function(m){ var mon = addDays(t0, -((t0.getDay() + 6) % 7)); return addDays(mon, (/이번/.test(m[1]) ? 0 : 7) + (DOW.indexOf(m[2]) + 6) % 7); });
    take(/\s([월화수목금토일])요일(까지)?\s/, function(m){ return addDays(t0, (DOW.indexOf(m[1]) - t0.getDay() + 7) % 7); });
    take(/\s(\d{1,2})\s?[\/.]\s?(\d{1,2})\.?(까지)?\s/, function(m){ return mk(+m[1], +m[2]); });
    take(/\s(\d{1,2})월\s?(\d{1,2})일(까지)?\s/, function(m){ return mk(+m[1], +m[2]); });
    take(/\s(\d{1,2})일(까지)?\s/, function(m){ var x = new Date(t0.getFullYear(), t0.getMonth(), +m[1]); if(x < t0) x.setMonth(x.getMonth() + 1); return x; });
    return date ? ymd(date) : "";
  }
  function dLabel(ds){ var p = ds.split("-"), x = new Date(+p[0], p[1] - 1, +p[2]); return (+p[1]) + "/" + (+p[2]) + "(" + DOW[x.getDay()] + ")"; }
  function after(){ try{ if(window.TT_SBAR && TT_SBAR.clearSearch) TT_SBAR.clearSearch(); }catch(e){} window.dispatchEvent(new Event("tt-home-change")); }
  function attRow(t){
    var m = t.match(/^(\S+?)\s*(지각|결석|병결|인정결석|인정결)$/); if(!m) return null;
    var h = home(), G = TT.store.get("tt_guide_v1", null); if(!h || !(h.students || []).length || !G || typeof G !== "object") return null;
    var who = m[1].replace(/번$/, ""), S = h.students, k = AK[m[2]];
    var hit = /^\d{1,2}$/.test(who) ? S.filter(function(s){ return String(s.no) === String(+who); }) : S.filter(function(s){ return s.name === who; });
    if(hit.length !== 1) return null;
    var s0 = hit[0], no = String(s0.no), td = ymd(new Date()), had = ((G.att || {})[td] || {})[no];
    return {ic: "🧭", tx: "출결에 기록 · <b>" + esc(no + "번 " + nm(s0.name) + " " + AN[k]) + "</b>", sub: "오늘" + (had ? " · 이미 적힌 기록을 바꿔요" : "") + " · 누르면 저장", rec: 1, go: function(){
      var G2 = TT.store.get("tt_guide_v1", null) || {}; G2.att = G2.att || {}; var T = G2.att[td] = G2.att[td] || {};
      var before = T[no] ? JSON.parse(JSON.stringify(T[no])) : null;
      T[no] = k === "L" ? {t: "L"} : k === "A" ? {t: "A", k: "sick"} : {t: "A", k: "ok"};
      if(!TT.store.set("tt_guide_v1", G2)){ TT.ui.toast("저장하지 못했어요"); return; }
      TT.ui.toast("🧭 " + no + "번 " + AN[k] + " 저장", function(){ var G3 = TT.store.get("tt_guide_v1", null); if(!G3) return; var T3 = (G3.att = G3.att || {})[td] = G3.att[td] || {}; if(before) T3[no] = before; else delete T3[no]; TT.store.set("tt_guide_v1", G3); window.dispatchEvent(new Event("tt-home-change")); });
      after();
    }};
  }
  function stuRows(t){
    var W = t.split(/\s+/); if(W.length < 2) return [];
    var h = home(), A = students(), hits = [], rest = "";
    var w0 = W[0].replace(/번$/, "");
    if(/^\d{1,2}$/.test(w0) && /번$/.test(W[0]) && h){ (h.students || []).forEach(function(s){ if(String(s.no) === String(+w0)) hits.push({c: h, s: s}); }); }
    else hits = A.filter(function(x){ return x.s.name === W[0]; });
    if(!hits.length) return [];
    rest = W.slice(1).join(" ").trim(); if(rest.length < 2) return [];
    var rows = [];
    hits.slice(0, 2).forEach(function(x){
      var isHome = h && x.c.id === h.id, lab = nm(x.s.name) + (hits.length > 1 || !isHome ? " <small>" + esc(x.c.name || "") + " " + esc(x.s.no) + "번</small>" : "");
      if(/상담/.test(rest) && isHome && tool("tardy")) rows.push({ic: "🗣️", tx: "상담 일지에 쓰기 · <b>" + lab + "</b>", sub: "상담 일지가 열리고 적은 내용이 채워져요", rec: 1, go: function(){
        location.href = BASE + "apps/tardy/?tab=counsel&new=" + encodeURIComponent(x.s.no) + "&trig=" + encodeURIComponent(rest.slice(0, 200)); }});
      rows.push({ic: "📝", tx: "학생 기록에 메모 · <b>" + lab + "</b>", sub: esc(rest.slice(0, 40)) + " · 학생 카드·생기부 도우미에 모여요", rec: 1, go: function(){
        if(!TT.notes){ TT.ui.toast("저장하지 못했어요"); return; }
        var area = /진로|희망|꿈|진학/.test(rest) ? "career" : /동아리/.test(rest) ? "club" : /발표|질문|수업|과제|탐구|풀이/.test(rest) ? "subj" : /배려|봉사|친구|태도|청소|도움/.test(rest) ? "beh" : "etc";
        var r = TT.notes.add({k: TT.notes.key(x.c, x.s), n: x.s.name, text: rest, area: area, src: "찾기"});
        if(!r){ TT.ui.toast("저장하지 못했어요"); return; }
        TT.ui.toast("📝 " + nm(x.s.name) + " 기록 저장 · " + TT.notes.area(area), function(){ TT.notes.remove(r.id); });
        after();
      }});
    });
    return rows;
  }
  function todoRow(t){
    if(!/까지|마감|제출|챙기|보내기|올리기|준비|해야|하기$|회의|연락/.test(t) || t.length < 4) return null;
    var d = parseDate(t);
    return {ic: "✅", tx: "내 할 일에 넣기 · <b>" + esc(t.slice(0, 60)) + "</b>", sub: (d ? "날짜 " + dLabel(d) : "날짜 없음") + " · 누르면 저장", rec: 1, go: function(){
      var M = TT.store.get("tt_mytodo_v1", null); M = M && Array.isArray(M.items) ? M : {items: []};
      var it = {id: "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: t.slice(0, 120), date: d, done: false, created: Date.now()};
      M.items.push(it); TT.store.set("tt_mytodo_v1", M); window.dispatchEvent(new CustomEvent("tt-mytodo-change", {detail: "pocket"}));
      TT.ui.toast("✅ 내 할 일에 넣었어요" + (d ? " · " + dLabel(d) : ""), function(){ var M2 = TT.store.get("tt_mytodo_v1", null); if(!M2 || !M2.items) return; M2.items = M2.items.filter(function(z){ return z.id !== it.id; }); TT.store.set("tt_mytodo_v1", M2); window.dispatchEvent(new CustomEvent("tt-mytodo-change", {detail: "pocket"})); });
      after();
    }};
  }
  function rec(q){
    if(CRM) return [];
    var t = String(q || "").trim().replace(/\s+/g, " ");
    if(t.length < 3 || /^[+:]/.test(t) || /^(종례|할\s*일|todo|소식)\s*[:：]/i.test(t)) return [];
    var a = attRow(t); if(a) return [a];
    var s = stuRows(t); if(s.length) return s;
    var d = todoRow(t); return d ? [d] : [];
  }
  /* 홈 큰 검색창: 업무판 찾기(TT_FIND.rows)가 할 일·학생 기록·종례는 이미 '입력'으로 보여 주므로, 없는 것(출결·상담 일지)만 맨 위에 */
  function wrapFind(){
    if(!window.TT_FIND || !TT_FIND.rows || TT_FIND.__pk) return;
    var o = TT_FIND.rows;
    TT_FIND.rows = function(q){ var R = o.apply(this, arguments) || [], has = function(w){ return R.some(function(r){ return r && r.tx && String(r.tx).indexOf(w) >= 0; }); }, x = rec(q).filter(function(r){ return r.ic === "🧭" ? !has("출결") : r.ic === "🗣️" ? !has("상담 일지") : false; }); return x.length ? x.map(function(r){ return {ic: r.ic, tx: r.tx, sub: r.sub, go: r.go}; }).concat(R) : R; };
    TT_FIND.__pk = 1;
  }
  wrapFind(); window.addEventListener("load", wrapFind); setTimeout(wrapFind, 1500);

  /* ── ③ 파일 던지기 ── */
  var ROUTES = [
    {id: "advisor", re: /일람표|성적\s*일람/, nm: "진학 추천 · 성적 넣기"},
    {id: "bonus", re: /수상\s*경력|창의적\s*체험|창체|가산점/, nm: "가산점 계산"},
    {id: "roster", re: /명렬|학적|학생\s*명단|명단/, nm: "명렬표"},
    {id: "train", re: /이수증|연수/, nm: "의무연수 이수증"},
    {id: "photo", img: 1, nm: "사진 파일명"},
    {id: "merge", any: 1, nm: "파일 합치기"}
  ];
  function okRoute(r){ var t = tool(r.id); return t && t.ready && t.href && (typeof ttToolShown !== "function" || ttToolShown(t) || hereId() === r.id); }
  function byName(f){ var n = f.name || ""; for(var i = 0; i < ROUTES.length; i++){ var r = ROUTES[i]; if(r.re && r.re.test(n)) return r; } return /^image\//.test(f.type || "") ? ROUTES[4] : null; }
  async function byContent(f){
    if(!/\.(xlsx|xls|csv|html?|txt)$/i.test(f.name || "") || f.size > 15e6) return null;
    try{
      var rows = /\.(csv|txt)$/i.test(f.name) ? String(await f.text()).split(/\r?\n/).slice(0, 25).map(function(l){ return [l]; }) : await TT.file.toRows(f, {firstSheet: true});
      var txt = (rows || []).slice(0, 25).map(function(r){ return (r || []).join(" "); }).join(" ");
      if(/일람표/.test(txt)) return ROUTES[0];
      if(/수상\s*경력|수상명|창의적\s*체험|가산점/.test(txt)) return ROUTES[1];
      if(/성\s*명/.test(txt) && /(성별|생년월일|번호)/.test(txt) && !/점수|원점수|평균/.test(txt)) return ROUTES[2];
    }catch(e){}
    return null;
  }
  async function route(files){
    var L = Array.prototype.slice.call(files || []); if(!L.length) return;
    TT.ui.toast("🦉 파일을 살펴보는 중…");
    var R = [];
    for(var i = 0; i < L.length; i++){ var r = byName(L[i]) || await byContent(L[i]); R.push(r); }
    var ids = R.map(function(r){ return r ? r.id : ""; }), one = ids.every(function(x){ return x && x === ids[0]; }) ? R[0] : null;
    if(!one && ids.every(function(x){ return x === "bonus" || x === "" ; }) && ids.indexOf("bonus") >= 0 && L.length <= 3) one = ROUTES[1];   // 가산점 양식은 이름이 제각각
    if(!one && L.length > 1 && L.every(function(f){ return /\.(pdf|hwpx|xlsx)$/i.test(f.name || ""); }) && ids.every(function(x){ return !x; })) one = ROUTES[5];   // 모르는 문서 여러 개 → 합치기
    if(one && okRoute(one)) return send(L, one);
    var xl = L.some(function(f){ return /\.(xlsx|xls|csv|html?)$/i.test(f.name || ""); }), pdf = L.some(function(f){ return /\.pdf$/i.test(f.name || ""); }), img = L.some(function(f){ return /^image\//.test(f.type || ""); });
    var fit = {advisor: xl, bonus: xl, roster: xl, train: pdf || img, photo: img, merge: 1};
    var O = ROUTES.filter(function(r){ return okRoute(r) && r.id !== "merge" && (ids.indexOf(r.id) >= 0 || fit[r.id]); }).slice(0, 3);
    if(okRoute(ROUTES[5])) O.push(ROUTES[5]);
    pend = {files: L, opts: O};
    redraw();
  }
  var pend = null;
  function pendHTML(){
    return '<div class="sbNote sbPk ask" aria-label="파일을 어디에 쓸까요"><span class="ah"><b>📎 ' + esc(pend.files.length > 1 ? pend.files.length + "개 파일" : pend.files[0].name) + '</b><button type="button" data-pkr="x" class="x" title="그만두기" aria-label="그만두기">✕</button></span><small>어디에 쓸까요?</small><span class="pkc">'
      + pend.opts.map(function(r){ var t = tool(r.id); return '<button type="button" data-pkr="' + r.id + '" title="' + esc(r.nm) + '">' + (t ? t.icon + " " + esc(t.short || r.nm) : esc(r.nm)) + "</button>"; }).join("") + "</span></div>";
  }
  var DBN = "tt_pocket";
  function db(){ return new Promise(function(ok, no){ var r = indexedDB.open(DBN, 1); r.onupgradeneeded = function(){ r.result.createObjectStore("f"); }; r.onsuccess = function(){ ok(r.result); }; r.onerror = function(){ no(r.error); }; }); }
  function put(v){ return db().then(function(d){ return new Promise(function(ok, no){ var tx = d.transaction("f", "readwrite"); tx.objectStore("f").put(v, "drop"); tx.oncomplete = function(){ ok(); }; tx.onerror = function(){ no(tx.error); }; }); }); }
  function take(){ return db().then(function(d){ return new Promise(function(ok){ var tx = d.transaction("f", "readwrite"), st = tx.objectStore("f"), g = st.get("drop"); g.onsuccess = function(){ st.delete("drop"); ok(g.result || null); }; g.onerror = function(){ ok(null); }; }); }); }
  function deliver(files){
    if(typeof window.TT_POCKET_TAKE === "function"){ try{ window.TT_POCKET_TAKE(files); return true; }catch(e){ console.warn(e); } }
    try{
      var dt = new DataTransfer(); files.forEach(function(f){ dt.items.add(f); });
      var el = document.getElementById("drop") || document.body;
      el.dispatchEvent(new DragEvent("drop", {dataTransfer: dt, bubbles: true, cancelable: true}));
      return true;
    }catch(e){ console.warn(e); return false; }
  }
  function send(files, r){
    var t = tool(r.id); if(!t) return;
    if(hereId() === r.id){ deliver(files); TT.ui.toast("📥 " + r.nm + "에 넣었어요"); return; }
    put({files: files, id: r.id, at: Date.now()}).then(function(){ location.href = BASE + t.href + (t.href.indexOf("?") >= 0 ? "&" : "?") + "pocket=1"; })
      .catch(function(){ TT.ui.toast("이 브라우저에서는 옮기지 못했어요 · " + r.nm + " 화면에 직접 끌어다 놓아 주세요"); });
  }
  if(/[?&]pocket=1/.test(location.search) && window.indexedDB){              // 옮겨 온 화면: 파일을 그대로 넣기
    var arrive = function(){
      take().then(function(v){
        try{ history.replaceState(null, "", location.pathname + location.search.replace(/([?&])pocket=1&?/, "$1").replace(/[?&]$/, "") + location.hash); }catch(e){}
        if(!v || !v.files || Date.now() - v.at > 60000 || v.id !== hereId()) return;
        setTimeout(function(){ if(deliver(v.files)) TT.ui.toast("🦉 쌤비가 파일 " + v.files.length + "개를 넣었어요"); }, 350);
      }).catch(function(){});
    };
    if(document.readyState === "complete") arrive(); else window.addEventListener("load", arrive);
  }
  function hasFiles(e){ return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], "Files") >= 0; }
  var dT = 0;
  function setDrag(on){ if(dragOn === on) return; dragOn = on; document.documentElement.classList.toggle("pkDrag", on); redraw(); }
  if(!CRM && !(typeof ttIsPhone === "function" && ttIsPhone())){
    window.addEventListener("dragenter", function(e){ if(hasFiles(e) && document.getElementById("sbRail")){ clearTimeout(dT); setDrag(true); } });
    window.addEventListener("dragover", function(e){ if(!hasFiles(e) || !document.getElementById("sbRail")) return; clearTimeout(dT); dT = setTimeout(function(){ setDrag(false); }, 400); if(e.target.closest && e.target.closest("[data-pkdrop],#sbRail,#sbHero .srow")) e.preventDefault(); });
    document.addEventListener("drop", function(e){                       // 주머니·검색창에 놓으면 그 화면보다 먼저 받음
      if(!hasFiles(e) || !(e.target.closest && e.target.closest("[data-pkdrop],#sbRail,#sbHero .srow"))) return;
      e.preventDefault(); e.stopPropagation(); setDrag(false); route(e.dataTransfer.files);
    }, true);
    window.addEventListener("load", function(){                          // 화면이 받지 않는 곳에 놓아도 (그 화면이 받으면 그대로 둠)
      window.addEventListener("dragover", function(e){ if(hasFiles(e) && document.getElementById("sbRail")) e.preventDefault(); });
      window.addEventListener("drop", function(e){ setDrag(false); if(!hasFiles(e) || e.defaultPrevented || !document.getElementById("sbRail")) return; e.preventDefault(); route(e.dataTransfer.files); });
    });
    window.addEventListener("dragend", function(){ setDrag(false); });
  }

  window.TT_POCKET = {html: html, rec: rec, route: route, drag: function(){ return dragOn; }};
})();
