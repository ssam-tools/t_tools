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
  if(!CRM && !window.TT_MEMO && !document.querySelector('script[src*="shared/memo.js"]')){ var mms = document.createElement("script"); mms.src = BASE + "shared/memo.js?v=" + (TT.VERSION || ""); mms.onload = function(){ redraw(); }; document.head.appendChild(mms); }   // v2.80 내 메모
  if(!CRM && !window.TT_RAILCT && !document.querySelector('script[src*="shared/railct.js"]')){ var rcs = document.createElement("script"); rcs.src = BASE + "shared/railct.js?v=" + (TT.VERSION || ""); document.head.appendChild(rcs); }   // v2.191 왼쪽 메뉴 연락처 찾기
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
    if(id === "council") return {ic: "📥", t: "파일 2개 여기로", s: "나이스 출결상황 · 졸업·진급 양식", drop: 1};
    if(id === "photo") return {ic: "📥", t: "반 사진 여기로", s: "명렬표 순서대로 이름이 붙어요", drop: 1};
    if(!hasRoster() && id !== "roster" && tool("roster")) return {ic: "👥", t: "명렬표부터 넣기", s: "나이스 학생 명단 파일을 여기로 끌어와도 돼요", href: BASE + tool("roster").href};
    if((id === "book" || id === "journal" || id === "timetable") && TT.timetable && TT.timetable.has && !TT.timetable.has() && tool("timetable") && id !== "timetable") return {ic: "🕘", t: "내 시간표 넣기", s: "컴시간 화면을 붙여 넣기", href: BASE + tool("timetable").href};
    if(id === "group"){ try{ var Ga = TT.store.get("tt_group_v2", null), u0 = (TT.store.get("tt_ui_v1", {}) || {}).last || {}, gid = u0.group || (TT.roster.load() || {}).home, gc = Ga && Ga.c && Ga.c[gid] && Ga.c[gid].cur, wk = gc ? Math.floor((Date.now() - gc.at) / 6048e5) : -1;
      if(gc && wk >= 4) return {ic: "🧩", t: "모둠을 정한 지 " + wk + "주", s: "단원이 바뀌었다면 새로 짤 때예요", href: ""}; if(!gc) return {ic: "📥", t: "성적일람표 여기로", s: "고르게·수준별 편성에 (저장 안 함)", drop: 1}; }catch(e){} }   // v2.77
    if((id === "class" || id === "book") && TT.groups){ try{ var u1 = (TT.store.get("tt_ui_v1", {}) || {}).last || {}, cid = u1.class || (TT.roster.load() || {}).home, g1 = cid && TT.store.get("tt_group_v2", null), c1 = g1 && g1.c && g1.c[cid] && g1.c[cid].cur;
      if(c1 && Date.now() - c1.at > 42 * 864e5 && tool("group")) return {ic: "🧩", t: "새 모둠 짤 때예요", s: "지금 모둠을 정한 지 " + Math.floor((Date.now() - c1.at) / 6048e5) + "주", href: BASE + tool("group").href}; }catch(e){} }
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
  /* v2.75 📥 제출함: 아직 안 낸 취합(마감 가까운 순) — 제출함 화면이 이 기기에 남긴 목록을 읽음, 첫 화면에서만 2시간마다 새로 받음 */
  function ibox(){ var o = TT.store.get("tt_inbox_v1", null); return o && o.cache && Array.isArray(o.cache.items) ? o.cache.items.filter(function(x){ return !x.done; }) : []; }
  function inbox(){
    var L = ibox().sort(function(a, b){ return (a.due || "9") < (b.due || "9") ? -1 : 1; }); if(!L.length || !tool("inbox")) return null;
    var x = L[0], td = ymd(new Date()), n = x.due ? Math.round((new Date(x.due + "T00:00:00") - new Date(td + "T00:00:00")) / 86400000) : null;
    return {ic: "📮", t: x.title + " 내기", s: "제출함 · " + (n == null ? "마감 없음" : n < 0 ? "마감 지남" : n === 0 ? "오늘 마감" : "D-" + n) + (L.length > 1 ? " · 그 밖에 " + (L.length - 1) + "개" : ""), href: BASE + tool("inbox").href, k: n != null && n <= 0 ? "late" : "todo"};
  }
  function inboxSync(){
    if(CRM || /\/apps\//.test(location.pathname)) return;               // 첫 화면만 (도구 화면은 바깥 접속을 막아 둠)
    var B = TT.store.get("tt_board_v1", null) || {}, o = TT.store.get("tt_inbox_v1", null) || {};
    if(!B.url || !/^https:\/\/script\.google\.com\//.test(B.url)) return;
    if(o.cache && Date.now() - (o.cache.at || 0) < 2 * 3600e3) return;
    var me = o.me || (TT.school.load() || {}).teacher || ""; if(!me) return;
    fetch(B.url, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify({pw: B.pw, action: "sblist", name: me, own: Object.keys(o.keys || {})})})
      .then(function(r){ return r.json(); }).then(function(r){
        if(!r || !r.ok) return;
        var o2 = TT.store.get("tt_inbox_v1", null) || {}; o2.cache = {at: Date.now(), items: (r.items || []).filter(function(x){ return x.forMe && !x.closed; }).map(function(x){ return {id: x.id, title: x.title, due: x.due, kind: x.kind, done: !!x.mine}; })};
        TT.store.set("tt_inbox_v1", o2); redraw();
      }).catch(function(){});
  }
  setTimeout(inboxSync, 4000);
  /* v2.88 🛠️ 부탁함 (PLAN_부탁함 5단계) — 첫 화면만 30분마다: 내 부탁 상태(열쇠가 있는 것만) · 담당자 목록(하루) · 내가 담당이면 나에게 온 부탁 수
     이 기기 tt_ask_v1: cache(내 부탁) · seen(확인한 완료) · staff{at, list} · desk{at, part, n, urg} */
  function askPost(B, o){ return fetch(B.url, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify(Object.assign({pw: B.pw}, o))}).then(function(r){ return r.json(); }).then(function(r){ if(!r || !r.ok) throw new Error(r && r.error || "오류"); return r; }); }
  function askMe(o){ var ib = TT.store.get("tt_inbox_v1", null) || {}; return o.me || ib.me || (TT.school.load() || {}).teacher || ""; }
  function askSync(force){
    if(CRM || /\/apps\//.test(location.pathname)) return;
    var B = TT.store.get("tt_board_v1", null) || {}, o = TT.store.get("tt_ask_v1", null) || {};
    if(!B.url || !/^https:\/\/script\.google\.com\//.test(B.url) || !tool("ask")) return;
    if(!force && o.sync && Date.now() - o.sync < 30 * 60000) return;
    o.sync = Date.now(); TT.store.set("tt_ask_v1", o);
    var own = Object.keys(o.keys || {}).map(function(id){ return {id: id, key: o.keys[id]}; }), me = askMe(o), J = [];
    if(own.length) J.push(askPost(B, {action: "askmine", own: own}).then(function(r){
      var o2 = TT.store.get("tt_ask_v1", null) || {};
      if(!Array.isArray(o2.seen)) o2.seen = (o2.cache && o2.cache.items || []).filter(function(x){ return x.st === "완료"; }).map(function(x){ return x.id; });   // 처음: 이미 끝난 것은 본 것으로
      (r.gone || []).forEach(function(id){ if(o2.keys) delete o2.keys[id]; });
      o2.cache = {at: Date.now(), items: (r.items || []).map(function(x){ return {id: x.id, place: x.place, text: String(x.text || "").slice(0, 40), st: x.st, part: x.part, due: x.due, urg: x.urg}; })};
      TT.store.set("tt_ask_v1", o2);
    }).catch(function(){}));
    if(me) J.push((o.staff && Date.now() - (o.staff.at || 0) < 864e5 ? Promise.resolve({staff: o.staff.list}) : askPost(B, {action: "askstaff"}).then(function(r){ var o3 = TT.store.get("tt_ask_v1", null) || {}; o3.staff = {at: Date.now(), list: r.staff || []}; TT.store.set("tt_ask_v1", o3); return r; }))
      .then(function(r){
        var mine = (r.staff || []).filter(function(x){ return x.name === me; }).map(function(x){ return x.part; });
        if(!mine.length){ var o4 = TT.store.get("tt_ask_v1", null) || {}; if(o4.desk){ delete o4.desk; TT.store.set("tt_ask_v1", o4); } return; }
        return askPost(B, {action: "askall", part: mine.length === 1 ? mine[0] : ""}).then(function(a){
          var L = (a.items || []).filter(function(x){ return x.st !== "완료" && mine.indexOf(x.part) >= 0; }), o5 = TT.store.get("tt_ask_v1", null) || {};
          o5.desk = {at: Date.now(), part: mine.join("·"), n: L.length, urg: L.filter(function(x){ return x.urg === "급함"; }).length, newN: L.filter(function(x){ return x.st === "접수"; }).length};
          TT.store.set("tt_ask_v1", o5);
        });
      }).catch(function(){}));
    if(J.length) Promise.all(J).then(function(){ redraw(); try{ window.dispatchEvent(new Event("tt-home-change")); }catch(e){} });
  }
  setTimeout(askSync, 5500);
  /* v2.245 상담 예약 (PLAN_상담예약) — 첫 화면만 10분마다: 내가 연 상담 예약마다 서버에서 신청 목록을 받아 '확인할 신청 수 · 오늘 상담'만 이 기기 tt_bookbrief_v1 에 적어 둠
     서버에는 번호·시간·주제·상태뿐 (이름은 이 기기 명렬표에서만 짝지음). 교실 칠판에는 보내지 않음 · 교실 기기(공용)에서는 쓰지 않음. */
  function bookSync(force){
    if(CRM || /\/apps\//.test(location.pathname)) return;
    var B = TT.store.get("tt_board_v1", null) || {}, bk = TT.store.get("tt_book_v1", null) || {}, o = TT.store.get("tt_bookbrief_v1", null) || {};
    var ids = Object.keys(bk.b || {}).map(function(c){ return {c: c, id: bk.b[c].id, key: bk.b[c].key}; }).filter(function(x){ return x.id && x.key; });
    if(!ids.length){ if(o.at){ TT.store.set("tt_bookbrief_v1", {}); } return; }
    if(!B.url || !/^https:\/\/script\.google\.com\//.test(B.url) || !tool("booking")) return;
    if(!force && o.at && Date.now() - o.at < 10 * 60000) return;
    o.at = Date.now(); TT.store.set("tt_bookbrief_v1", o);
    var td = ymd(new Date());
    Promise.all(ids.map(function(x){ return askPost(B, {action: "book", op: "list", id: x.id, key: x.key}).then(function(r){ return {c: x.c, rows: r.rows || []}; }).catch(function(){ return null; }); })).then(function(R){
      if(R.every(function(r){ return !r; })) return;
      var o2 = {at: Date.now(), wait: 0, today: []};
      R.forEach(function(r){ if(!r) return; r.rows.forEach(function(x){
        var d = String(x.s || "").slice(0, 10); if(d < td) return;
        if(x.st === "wait") o2.wait++;
        if(d === td && x.st !== "no") o2.today.push({t: x.t, tm: String(x.s).slice(11, 16), st: x.st, c: r.c});
      }); });
      o2.today.sort(function(a, b){ return a.tm < b.tm ? -1 : 1; });
      TT.store.set("tt_bookbrief_v1", o2); redraw(); try{ window.dispatchEvent(new Event("tt-home-change")); }catch(e){}
    });
  }
  setTimeout(bookSync, 6500);
  /* 홈 브리핑이 쓰는 칩: 확인할 신청 · 오늘 상담 (남은 것만) */
  function bookInfo(){
    if(CRM || !tool("booking")) return null;
    var o = TT.store.get("tt_bookbrief_v1", null) || {}; if(!o.at || Date.now() - o.at > 36e5 * 3) return null;
    var now = new Date(), hm = pad(now.getHours()) + ":" + pad(now.getMinutes()), L = (o.today || []).filter(function(x){ return x.tm >= hm || x.st === "wait"; });
    if(!o.wait && !L.length) return null;
    return {wait: o.wait || 0, today: L};
  }
  /* 홈 브리핑이 쓰는 한 줄: 새로 끝난 내 부탁 · 진행 중 수 · 나에게 온 부탁 */
  function askInfo(){
    if(CRM || !tool("ask")) return null;
    var o = TT.store.get("tt_ask_v1", null) || {}, I = o.cache && o.cache.items || [], seen = Array.isArray(o.seen) ? o.seen : [];
    var done = I.filter(function(x){ return x.st === "완료" && seen.indexOf(x.id) < 0; }), open = I.filter(function(x){ return x.st !== "완료"; }).length, d = o.desk && o.desk.n ? o.desk : null;
    if(!done.length && !open && !d) return null;
    return {done: done, open: open, desk: d};
  }
  function items(tips, opt){
    var L = [], s = step(), t = opt && opt.urgent ? null : todos(), ib = inbox();      // 급한 할 일은 쌤비가 이미 말함 → 주머니에는 빼고
    if(s) L.push(s);
    if(ib && ib.k === "late") L.push(ib);
    if(t) L.push(t);
    if(ib && ib.k !== "late") L.push(ib);
    var aq = askInfo();                                                   // v2.88 나에게 온 부탁 · ✔ 끝난 내 부탁
    if(aq && aq.desk) L.push({ic: "🧰", t: "나에게 온 부탁 " + aq.desk.n + "개", s: aq.desk.part + (aq.desk.urg ? " · 🔥 급함 " + aq.desk.urg : aq.desk.newN ? " · 새로 " + aq.desk.newN : ""), href: BASE + "apps/ask/desk.html", k: aq.desk.urg ? "late" : "todo"});
    if(aq && aq.done.length) L.push({ic: "✔", t: (aq.done[0].place ? aq.done[0].place + " " : "") + aq.done[0].text + " 끝났어요", s: "부탁함" + (aq.done.length > 1 ? " · 그 밖에 " + (aq.done.length - 1) + "개" : ""), href: BASE + tool("ask").href, k: "todo"});
    var du = TT.notes && TT.notes.dueInfo ? TT.notes.dueInfo() : null;   // 생기부 마감: 일주일 안이면 앞쪽에
    if(du){ var di = {ic: "📑", t: "기록 적은 학생 " + du.few + "명 · " + du.dday, s: "생기부 " + du.cls.name + " " + TT.notes.area(du.area) + " · 확정까지 " + du.left + "명" + (du.nx && du.left === 0 ? " · 나이스에 넣을 글 " + du.nx + "명" : "") + " (마감일: " + du.date + ")", href: BASE + "apps/record/#tab=due", k: du.days <= 7 ? "late" : "todo"}; if(du.days <= 7) L.splice(s ? 1 : 0, 0, di); else L.push(di); }
    var mo = memoItem(); if(mo) L.push(mo);
    (tips || []).forEach(function(n){ L.push({ic: n.k === "quote" ? "💬" : n.k === "info" ? "💡" : "📌", t: (n.ev ? n.ev + " · " : "") + n.t, s: n.tag, href: n.href || "", k: n.k}); });
    return L;
  }
  /* v2.80 📝 내 메모: 맨 아래 띠의 [📝 메모 n]은 늘 보이고, 자리가 남으면 가장 최근(📌 먼저) 메모 한 줄도 — 누르면 메모장 */
  function memoItem(){
    var M = window.TT_MEMO; if(!M || M.room) return null;
    var x = M.list()[0]; if(!x) return null;
    return {ic: x.pin ? "📌" : x.au ? "🎙️" : "💡", t: M.first(x.t) || "소리 메모", s: "📝 최근 메모 · " + M.when(x.at), memo: 1, k: "memo"};
  }
  function memoBtn(){
    var M = window.TT_MEMO; if(!M || M.room) return "";
    var n = M.list().length;
    return '<button type="button" class="pkm" data-pkmemo title="내 메모 ' + n + '개 — 누르면 메모장 · 검색창에 - 하고 적으면 바로 메모"><i class=tti data-ic=pencil></i><span>메모' + (n ? " <b>" + n + "</b>" : "") + "</span></button>";
  }
  function fat(){ var n = window.TT_MEMO && !TT_MEMO.room ? TT_MEMO.list().length : 0; return n >= 30 ? 1.3 : n >= 15 ? 1.2 : n >= 6 ? 1.12 : n >= 1 ? 1.05 : 1; }   // 메모가 쌓일수록 주머니가 불룩
  window.addEventListener("tt-memo-change", function(){ redraw(); });
  /* v2.254 학년부 전달 빠른 입력 (담당 열쇠가 있는 기기에서만): 왼쪽 단추 · Alt+G · 검색창 "학년: …" · 휴대폰 홈·[추가] → 같은 창(shared/gnote.js quick) */
  function gnCan(){ return !CRM && !TT.classroom && (!!(TT.store.get("tt_gnote_v1", null) || {}).code || !!(window.TT_DEMO && TT_DEMO.on)); }
  function gnOpen(t){
    if(!gnCan()) return false;
    var cs = document.querySelector('meta[http-equiv="Content-Security-Policy"]'), gt = tool("gnote");
    if(gt && cs && /connect-src/.test(cs.content) && cs.content.indexOf("script.google.com") < 0 && !(window.TT_DEMO && TT_DEMO.on)){ try{ if(t) sessionStorage.setItem("tt_gnote_draft", t); }catch(e){} location.href = BASE + gt.href; return true; }   // 업무판에 보낼 수 없게 막힌 화면(연결 제한)에서는 학년부 전달 화면으로
    if(window.TT_GNOTE){ TT_GNOTE.quick(t || ""); return true; }
    var s = document.createElement("script"); s.src = BASE + "shared/gnote.js?v=" + (TT.VERSION || ""); s.onload = function(){ TT_GNOTE.quick(t || ""); }; s.onerror = function(){ var g = tool("gnote"); if(g) location.href = BASE + g.href; }; document.head.appendChild(s); return true;
  }
  window.TT_GNQ = {can: gnCan, open: gnOpen};
  document.addEventListener("click", function(e){ if(e.target.closest && e.target.closest("[data-gnquick]")){ e.preventDefault(); gnOpen(""); } });
  document.addEventListener("keydown", function(e){ if(e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.code === "KeyG" && gnCan()){ e.preventDefault(); gnOpen(""); } });
  var dragOn = false;
  /* v2.75 주머니 크게: 메뉴 아래 남는 자리를 채움 — 자리만큼 항목을 더 보여 주고, 모자라면 뒤에서부터 숨김(fit)
     숨기는 순서: 4~6번째 항목 → 3번째 → 머리글 → 2번째 → 파일 놓는 띠 (첫 항목은 늘 보임) */
  function html(tips, opt){
    if(CRM) return "";
    if(dragOn) return '<div class="sbNote sbPk drop" data-pkdrop aria-label="쌤비 주머니 — 파일 놓는 곳"><b><i class=tti data-ic=inbox></i>여기 놓으세요</b><small>쌤비가 알아보고 맞는 도구에 넣어요</small></div>';
    if(pend) return pendHTML();
    if(document.documentElement.hasAttribute("data-stage")){   // v2.138 시간표 무대: 주머니는 파일 던지기 + 메모 개수 통로만 (나머지는 가운데 브리핑이 맡음) · v2.151 PC 넓은 화면은 홈·수업·우리 반·학생·학교·자료실·설정 모두 같게
      last = []; var A = window.TT_SBART, nm0 = window.TT_MEMO && !TT_MEMO.room ? TT_MEMO.list().length : 0;
      return '<div class="sbNote sbPk stgPk" data-pkdrop aria-label="쌤비 주머니">'
        + '<button type="button" class="pkd pkd1" data-pkpick title="파일을 끌어다 놓거나 눌러서 고르기 — 쌤비가 맞는 도구에 넣어요"><span class="pki">' + (A ? A.icon("inbox", 20) : "") + '</span><b>파일 던지기</b><small>끌어다 놓기</small></button>'   // v2.191 한 줄로 (끌어 올 때만 크게) — 아래 연락처 찾기 자리
        + (window.TT_MEMO ? '<button type="button" class="pkm" data-pkmemo title="내 메모 ' + nm0 + '개 — 누르면 메모장"><span class="pki">' + (A ? A.icon("pencil", 18) : "") + '</span><span>메모</span><b>' + nm0 + "</b></button>" : "")
        + (gnCan() ? '<button type="button" class="pkm" data-gnquick data-ttk="Alt+G" title="학년부 전달 적기 (Alt+G) — 담임 선생님과 교실 칠판에"><span class="pki">' + (A ? A.icon("megaphone", 18) : "") + "</span><span>학년부 전달</span></button>" : "")   // v2.254
        + '<div class="sbCtfSlot" data-ctslot></div>' + "</div>";
    }
    last = items(tips, opt).slice(0, 6);
    var n = last.filter(function(x){ return x.k !== "quote" && x.k !== "info" && x.k !== "tip" && x.k !== "memo"; }).length, fz = fat();
    return '<div class="sbNote sbPk full" data-pkdrop aria-label="쌤비 주머니">'
      + '<div class="pkh" data-pri="11"><b><span class="pkbag" style="--fat:' + fz + '"' + (fz > 1 ? ' title="메모가 쌓여 불룩해졌어요"' : "") + '><i class=tti data-ic=suitcase></i></span> 쌤비 주머니</b>' + (n ? '<em title="챙길 것">' + n + "</em>" : "") + "</div>"
      + last.map(function(x, i){
        var tip = esc(x.t + (x.s ? " · " + x.s : ""));
        return '<button type="button" class="pk' + (i ? " p2" : " p1") + (x.k ? " k-" + x.k : "") + '" data-pk="' + i + '"' + (i ? ' data-pri="' + (i === 1 ? 10 : 10 + i) + '"' : "") + ' title="' + tip + '"><i>' + x.ic + "</i><span><b>" + esc(x.t) + "</b>" + (x.s ? "<small>" + esc(x.s) + "</small>" : "") + "</span></button>";
      }).join("")
      + (gnCan() ? '<div class="pkf" data-pri="8"><button type="button" class="pkm" data-gnquick data-ttk="Alt+G" title="학년부 전달 적기 (Alt+G)"><i class=tti data-ic=megaphone></i><span>학년부 전달 적기</span></button></div>' : "")
      + '<div class="pkf" data-pri="9">' + memoBtn() + '<button type="button" class="pkd" data-pkpick title="파일을 끌어다 놓거나 눌러서 고르기 — 쌤비가 맞는 도구에 넣어요"><i class=tti data-ic=inbox></i><span>' + (memoBtn() ? "파일 던지기" : "파일은 여기로 던지기") + "</span></button></div>"
      + '<div class="sbCtfSlot" data-ctslot data-pri="8"></div>'
      + "</div>";
  }
  function fit(){
    if(window.TT_RAILCT) try{ TT_RAILCT.mount(); }catch(e){}   // v2.191 다시 그린 자리에 연락처 찾기 칸 끼우기
    Array.prototype.forEach.call(document.querySelectorAll("#sbRail .sbPk.full"), function(p){
      var box = p.parentNode; if(!box || !box.offsetParent) return;
      var E = Array.prototype.slice.call(p.querySelectorAll("[data-pri]")).sort(function(a, b){ return b.getAttribute("data-pri") - a.getAttribute("data-pri"); });
      E.forEach(function(e){ e.classList.remove("off"); }); p.classList.remove("lite");
      var room = box.clientHeight, i = 0;
      while(p.offsetHeight > room + 1 && i < E.length){ E[i].classList.add("off"); i++; }
      if(p.offsetHeight > room + 1) p.classList.add("lite");
    });
  }
  window.addEventListener("resize", function(){ clearTimeout(fit.t); fit.t = setTimeout(fit, 200); });
  function redraw(){ if(window.TT_SBAR && TT_SBAR.redrawNote) TT_SBAR.redrawNote(); }
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("#sbRail [data-pk]"); if(b){
      e.preventDefault(); var x = last[+b.getAttribute("data-pk")]; if(!x) return;
      if(x.drop){ TT.ui.toast("파일을 쌤비 주머니로 끌어다 놓으세요 — 알맞은 곳에 넣어 드려요"); return; }
      if(x.memo){ if(window.TT_MEMO) TT_MEMO.open(); return; }
      if(x.href) location.href = x.href; else if(x.s) TT.ui.toast(x.t + " · " + x.s);
      return;
    }
    if(e.target.closest && e.target.closest("#sbRail [data-pkmemo]")){ e.preventDefault(); if(window.TT_MEMO) TT_MEMO.open(); return; }
    var pk = e.target.closest && e.target.closest("#sbRail [data-pkpick]"); if(pk){
      e.preventDefault(); var inp = document.createElement("input"); inp.type = "file"; inp.multiple = true;
      inp.onchange = function(){ if(inp.files && inp.files.length) route(inp.files); }; inp.click(); return;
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
      TT.ui.toast("" + no + "번 " + AN[k] + " 저장", function(){ var G3 = TT.store.get("tt_guide_v1", null); if(!G3) return; var T3 = (G3.att = G3.att || {})[td] = G3.att[td] || {}; if(before) T3[no] = before; else delete T3[no]; TT.store.set("tt_guide_v1", G3); window.dispatchEvent(new Event("tt-home-change")); });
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
        TT.ui.toast("" + nm(x.s.name) + " 기록 저장 · " + TT.notes.area(area), function(){ TT.notes.remove(r.id); });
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
  /* v2.88 🛠️ 부탁 칩 (PLAN_부탁함 5단계): "3-3 형광등 나갔어요" → 부탁함에 위치·내용·담당·급한 정도를 채워서 열기 (보내기는 부탁함에서 한 번) */
  var ASK_RE = /나갔|고장|안\s*돼|안\s*되|안\s*나와|안\s*나요|안\s*켜|고쳐|수리|교체|막혔|막힘|새요|샌다|누수|깨졌|부서|망가|떨어졌|헐거|삐걱|흔들려/;
  function askGuess(t){
    var s = t.replace(/^부탁\s*[:：]?\s*/, "").trim(), place = "", m;
    if((m = s.match(/^(\d)\s*[-–]\s*(\d{1,2})\s*(반|교실)?\s*/))){ place = m[1] + "-" + m[2] + " 교실"; s = s.slice(m[0].length); }
    else if((m = s.match(/^((?:본관|별관|신관|후관)?\s*\d?층?\s*[가-힣A-Za-z0-9]{0,8}(?:실|관|층|화장실|복도|계단|강당|체육관|도서관|운동장|현관|교무실|행정실|급식소|식당))\s+/))){ place = m[1].trim(); s = s.slice(m[0].length); }
    var part = /전자\s*칠판|칠판\s*소리|컴퓨터|노트북|인터넷|와이파이|wifi|프린터|프로젝터|모니터|티비|TV|스피커|마이크|방송|태블릿|크롬북|로그인|계정/i.test(s) ? "정보부"
      : /물품|구입|구매|비품|복사\s*용지|토너|예산|결재|지출|주문/.test(s) ? "행정실"
      : /형광등|전등|불이|조명|문|창문|커튼|블라인드|수도|변기|세면대|에어컨|난방|히터|선풍기|책상|의자|사물함|벽|천장|바닥|못|열쇠|자물쇠|청소|쓰레기|페인트/.test(s) ? "주무관" : "";
    var due = parseDate(t), urg = /급해|급함|급합|당장|지금\s*바로|빨리/.test(t) ? "급함" : due ? "기한까지" : "모아서";
    if(urg !== "모아서") s = s.replace(/\s*(다음\s?주|이번\s?주)?\s*(오늘|내일|모레|[월화수목금토일]요일|\d{1,2}\s?[\/.]\s?\d{1,2}|\d{1,2}월\s?\d{1,2}일|\d{1,2}일)\s*까지/, " ").replace(/\s*(급해요|급합니다|급함|당장|지금\s*바로|빨리)\s*[!.]*/g, " ");   // 날짜·급함 말은 '언제까지'로 옮김
    return {place: place, text: s.replace(/\s+/g, " ").trim().slice(0, 300), part: part, urg: urg, due: urg === "기한까지" ? due : ""};
  }
  function askRow(t){
    var ask = /^부탁\s*[:：]/.test(t);
    if(!ask && !ASK_RE.test(t)) return null;
    var at = tool("ask"); if(!at || !at.href) return null;
    var g = askGuess(t); if(g.text.length < 2) return null;
    var how = g.urg === "급함" ? "🔥 급함" : g.urg === "기한까지" ? "📅 " + dLabel(g.due) + "까지" : "🧺 모아서";
    return {ic: "🛠️", tx: "부탁함에 남기기 · <b>" + esc((g.place ? g.place + " · " : "") + g.text.slice(0, 50)) + "</b>", sub: (g.part ? g.part + " · " : "") + how + " · 누르면 부탁함에서 확인하고 [부탁하기]", ask: 1, go: function(){
      try{ sessionStorage.setItem("tt_ask_draft", JSON.stringify(g)); }catch(e){}
      after();
      if(hereId() === "ask" && window.TT_ASK_DRAFT) window.TT_ASK_DRAFT(); else location.href = BASE + at.href;
    }};
  }
  /* v2.253 "학년: 내일 3교시 체육관 집합" → 학년부 전달 화면에 채워서 열기 (담당 열쇠가 있는 선생님만) */
  function gnRow(t){
    var m = /^학년\s*(?:부)?\s*(?:전달)?\s*[:：]\s*(.+)$/.exec(t), at = tool("gnote"); if(!m || !at || !gnCan()) return null;
    return {ic: "<i class=tti data-ic=megaphone></i>", tx: "학년부 전달 · <b>" + esc(m[1].slice(0, 50)) + "</b>", sub: "담임 선생님과 교실 칠판에 · 누르면 채워진 창이 바로 떠요. [보내기]만 누르세요", ask: 1, gn: 1, go: function(){
      after(); gnOpen(m[1]); }};
  }
  function rec(q){
    if(CRM) return [];
    var t = String(q || "").trim().replace(/\s+/g, " ");
    var gr = gnRow(t); if(gr) return [gr];
    if(/^(-|메모\s*[:：])/.test(t)){ var mr = window.TT_MEMO && TT_MEMO.rowFor(t); return mr ? [mr] : []; }   // v2.80 "- 생각" → 바로 메모
    var cb = window.TT_CBOARD ? TT_CBOARD.rows(t) : [];                       // v2.82 교실 칠판에 · 칠판 긴급 (PLAN_교실화면)
    if(cb.length && /^(긴급|칠판\s*긴급|칠판|알림장|교실\s*칠판|우리\s*반\s*칠판)\s*[:：]/.test(t)) return cb;
    if(t.length < 3 || /^[+:]/.test(t) || /^(종례|할\s*일|todo|소식)\s*[:：]/i.test(t)) return cb;
    var ak = askRow(t); if(ak && /^부탁\s*[:：]/.test(t)) return [ak];               // v2.88 '부탁:'으로 쓰면 부탁만
    var a = attRow(t); if(a) return [a];
    var s = stuRows(t); if(s.length) return s;
    var d = todoRow(t); return (ak ? [ak] : []).concat(d ? [d] : [], cb);
  }
  /* 홈 큰 검색창: 업무판 찾기(TT_FIND.rows)가 할 일·학생 기록·종례는 이미 '입력'으로 보여 주므로, 없는 것(출결·상담 일지)만 맨 위에 */
  function wrapFind(){
    if(!window.TT_FIND || !TT_FIND.rows || TT_FIND.__pk) return;
    var o = TT_FIND.rows;
    TT_FIND.rows = function(q){ var t0 = String(q || "").trim(); if(/^(-|메모\s*[:：])/.test(t0)){ var m0 = window.TT_MEMO && TT_MEMO.rowFor(t0); return m0 ? [{h: "입력"}, m0] : []; }
      var g0 = gnRow(t0); if(g0) return [{h: "입력"}, {ic: g0.ic, tx: g0.tx, sub: g0.sub, go: g0.go}];   // v2.254 "학년: …"은 학년부 전달만
      // v2.80 "- 생각" · "메모: …" → 메모만
      var R = memoRows(t0, o.apply(this, arguments) || []), has = function(w){ return R.some(function(r){ return r && r.tx && String(r.tx).indexOf(w) >= 0; }); }, X = rec(q), x = X.filter(function(r){ return r.ic === "🧭" ? !has("출결") : r.ic === "🗣️" ? !has("상담 일지") : r.ic === "🛠️"; }), cb = X.filter(function(r){ return r.ic === "🏫" || r.ic === "📢"; }).map(function(r){ return {ic: r.ic, tx: r.tx, sub: r.sub, go: r.go}; });
      if(cb.length){ if(/^(긴급|칠판\s*긴급|칠판|알림장|교실\s*칠판|우리\s*반\s*칠판)\s*[:：]/.test(t0)) R = cb.concat(R); else { var ih = -1; for(var z = 0; z < R.length; z++){ if(R[z] && R[z].h === "입력"){ ih = z; break; } } if(ih < 0) R = R.concat([{h: "🖥️ 교실 칠판"}], cb); else { var e2 = ih + 1; while(e2 < R.length && !R[e2].h) e2++; R = R.slice(0, e2).concat(cb, R.slice(e2)); } } }   // v2.82 칠판 칩: '칠판:'으로 쓰면 맨 위, 아니면 '입력' 칸 끝
      return x.length ? x.map(function(r){ return {ic: r.ic, tx: r.tx, sub: r.sub, go: r.go}; }).concat(R) : R; };
    TT_FIND.__pk = 1;
  }
  /* v2.80 홈 검색: '입력' 칸에 💡 메모 — 날짜·할 일 말이 없으면 메모가 맨 앞(Enter = 메모), 있으면 할 일 다음 · 맞는 메모는 '📝 내 메모'로 찾기 */
  function memoRows(t, R){
    var M = window.TT_MEMO; if(!M || M.room || CRM || t.length < 2) return R;
    var row = M.rowFor(t), H = M.hits(t), i = -1;
    R = R.slice();
    for(var k = 0; k < R.length; k++){ if(R[k] && R[k].h === "입력"){ i = k; break; } }
    if(row && /^(할\s*일|todo|종례|조회|소식)\s*[:：]/i.test(t)) row = null;   // v2.132 "할 일:"·"종례:"을 직접 쓰면 메모 칸을 끼우지 않음 (전엔 메모가 맨 앞에 와서 "할 일:"이 글에 붙은 채 메모로 저장됨)
    if(row){
      var clear = /까지|마감|제출|챙기|보내기|올리기|해야|회의|연락/.test(t) || (window.TT_FIND && TT_FIND.parseDate && (TT_FIND.parseDate(t) || {}).date);
      if(i < 0) R.push({h: "입력"}, row);
      else R.splice(i + (clear ? 2 : 1), 0, row);
    }
    if(H.length){ var j = -1; for(var z = 0; z < R.length; z++){ if(R[z] && R[z].h === "입력"){ j = z; break; } } var G = [{h: "📝 내 메모"}].concat(H); if(j === 0){ var e = 1; while(e < R.length && !R[e].h) e++; R.splice.apply(R, [e, 0].concat(G)); } else if(j > 0) R.splice.apply(R, [j, 0].concat(G)); else R = R.concat(G); }
    return R;
  }
  wrapFind(); window.addEventListener("load", wrapFind); setTimeout(wrapFind, 1500);

  /* ── ③ 파일 던지기 ── */
  var ROUTES = [
    {id: "advisor", re: /일람표|성적\s*일람/, nm: "진학 추천 · 성적 넣기"},
    {id: "group", nm: "모둠 편성 · 성적"},                                // v2.77 모둠 편성 화면에서 던진 일람표는 그 화면으로
    {id: "bonus", re: /수상\s*경력|창의적\s*체험|창체|가산점/, nm: "가산점 계산"},
    {id: "council", re: /출결\s*상황|심의회/, nm: "졸업·진급 자료"},   // v2.190 출결상황 파일 + 졸업·진급 양식 (v2.191.4 이름 바꿈, 파일 감지는 양식 제목의 '심의회' 그대로)
    {id: "roster", re: /명렬|학적|학생\s*명단|명단/, nm: "명렬표"},
    {id: "train", re: /이수증|연수/, nm: "의무연수 이수증"},
    {id: "inbox", nm: "제출함에 내기"},
    {id: "room", re: /게시물|생활\s*규칙|일과\s*운영|급식\s*표|칠판|안내문|공지/, nm: "교실 칠판 게시판"},   // v2.83 PDF·그림 → 칠판 게시판 (PLAN_교실화면 3단계)
    {id: "ask", re: /고장|수리|부탁|파손|누수/, nm: "부탁함 사진"},   // v2.88 고장 사진 → 부탁함 새 부탁에 (PLAN_부탁함 5단계)
    {id: "photo", img: 1, nm: "사진 파일명"},
    {id: "merge", any: 1, nm: "파일 합치기"}
  ];
  function RT(id){ return ROUTES.filter(function(r){ return r.id === id; })[0]; }
  function okRoute(r){ var t = tool(r.id); return t && t.ready && t.href && (typeof ttToolShown !== "function" || ttToolShown(t) || hereId() === r.id); }
  function byName(f){ var n = f.name || ""; for(var i = 0; i < ROUTES.length; i++){ var r = ROUTES[i]; if(r.re && r.re.test(n) && (r.id !== "room" || /\.(pdf|png|jpe?g|webp)$/i.test(n)) && (r.id !== "ask" || /^image\//.test(f.type || ""))) return r; } return /^image\//.test(f.type || "") ? RT("photo") : null; }
  async function byContent(f){
    if(!/\.(xlsx|xls|csv|html?|txt)$/i.test(f.name || "") || f.size > 15e6) return null;
    try{
      var rows = /\.(csv|txt)$/i.test(f.name) ? String(await f.text()).split(/\r?\n/).slice(0, 25).map(function(l){ return [l]; }) : await TT.file.toRows(f, {firstSheet: true});
      var txt = (rows || []).slice(0, 25).map(function(r){ return (r || []).join(" "); }).join(" ");
      if(/일람표/.test(txt)) return RT("advisor");
      if(/수상\s*경력|수상명|창의적\s*체험|가산점/.test(txt)) return RT("bonus");
      if(/수업\s*일수/.test(txt) && /결석/.test(txt)) return RT("council");
      if(/성\s*명/.test(txt) && /(성별|생년월일|번호)/.test(txt) && !/점수|원점수|평균/.test(txt)) return RT("roster");
    }catch(e){}
    return null;
  }
  async function route(files){
    var L = Array.prototype.slice.call(files || []); if(!L.length) return;
    TT.ui.toast("파일을 살펴보는 중…");
    var R = [];
    for(var i = 0; i < L.length; i++){ var r = byName(L[i]) || await byContent(L[i]); R.push(r); }
    if(hereId() === "group") R = R.map(function(r){ return r && r.id === "advisor" ? RT("group") : r; });   // v2.77
    var ids = R.map(function(r){ return r ? r.id : ""; }), one = ids.every(function(x){ return x && x === ids[0]; }) ? R[0] : null;
    if(!one && ids.every(function(x){ return x === "bonus" || x === "" ; }) && ids.indexOf("bonus") >= 0 && L.length <= 3) one = RT("bonus");   // 가산점 양식은 이름이 제각각
    if(!one && ids.indexOf("council") >= 0 && L.length <= 2 && L.every(function(f, i){ return ids[i] === "council" || /\.hwpx$/i.test(f.name || ""); })) one = RT("council");   // 심의회 양식(.hwpx)은 이름이 제각각
    if(!one && L.length > 1 && L.every(function(f){ return /\.(pdf|hwpx|xlsx)$/i.test(f.name || ""); }) && ids.every(function(x){ return !x; })) one = RT("merge");   // 모르는 문서 여러 개 → 합치기
    var ibF = L.length === 1 && okRoute(RT("inbox")) && ibox().some(function(x){ return x.kind === "file"; });
    if(hereId() === "ask" && L.length === 1 && /^image\//.test(L[0].type || "")) return send(L, RT("ask"));   // v2.88 부탁함 화면에서 던진 사진은 바로 새 부탁에
    var askQ = one && one.id === "photo" && L.length === 1 && hereId() !== "photo" && okRoute(RT("ask"));          // 사진 한 장: 파일명 정리인지 고장 사진인지 고르기
    if(one && okRoute(one) && !askQ && !(ibF && (one.id === "photo" || one.id === "merge"))) return send(L, one);   // 사진·모르는 문서 하나 + 안 낸 파일 취합 → 고르기(제출함 먼저)
    var xl = L.some(function(f){ return /\.(xlsx|xls|csv|html?)$/i.test(f.name || ""); }), pdf = L.some(function(f){ return /\.pdf$/i.test(f.name || ""); }), img = L.some(function(f){ return /^image\//.test(f.type || ""); });
    var cbOk = !!(window.TT_CBOARD && TT_CBOARD.room && TT_CBOARD.room());
    var hwpx = L.some(function(f){ return /\.hwpx$/i.test(f.name || ""); });
    var fit = {advisor: xl, bonus: xl, council: xl || hwpx, roster: xl, train: pdf || img, photo: img, ask: img && L.length === 1, merge: 1, room: cbOk && L.length === 1 && (pdf || img), inbox: L.length === 1 && ibox().some(function(x){ return x.kind === "file"; })};
    var O = ROUTES.filter(function(r){ return okRoute(r) && r.id !== "merge" && (ids.indexOf(r.id) >= 0 || fit[r.id]); }).sort(function(a, b){ return (b.id === "inbox") - (a.id === "inbox"); }).slice(0, 3);   // 안 낸 파일 취합이 있으면 '제출함에 내기'를 맨 앞에 (한 번 눌러 확인)
    if(okRoute(RT("merge"))) O.push(RT("merge"));
    pend = {files: L, opts: O};
    redraw();
  }
  var pend = null;
  function pendHTML(){
    return '<div class="sbNote sbPk ask" aria-label="파일을 어디에 쓸까요"><span class="ah"><b><i class=tti data-ic=clip></i>' + esc(pend.files.length > 1 ? pend.files.length + "개 파일" : pend.files[0].name) + '</b><button type="button" data-pkr="x" class="x" title="그만두기" aria-label="그만두기">✕</button></span><small>어디에 쓸까요?</small><span class="pkc">'
      + pend.opts.map(function(r){ var t = tool(r.id); return '<button type="button" data-pkr="' + r.id + '" title="' + esc(r.nm) + '">' + (t ? (window.ttIconHtml ? ttIconHtml(t, 15) : "") + esc(t.short || r.nm) : esc(r.nm)) + "</button>"; }).join("") + "</span></div>";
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
        setTimeout(function(){ if(deliver(v.files)) TT.ui.toast("쌤비가 파일 " + v.files.length + "개를 넣었어요"); }, 350);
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

  window.TT_POCKET = {html: html, rec: rec, route: route, fit: fit, drag: function(){ return dragOn; }, ask: askInfo, askSync: askSync, book: bookInfo, bookSync: bookSync};
})();
