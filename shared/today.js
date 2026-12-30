/* 쌤 노트 · 첫 화면 "오늘" 업무판 (PLAN.md)
   - 개편 5단계(v0.32): 홈 보드 — ① 지금 카드(다음 수업: 반·단원·지난 기록 + [수업 기록]·[자료 열기] + 오늘 1~7교시 줄)
     ② 오늘 챙길 것(챙길 일 · 종례 바구니 · 내 할 일을 한 목록으로, 메뉴 색 꼬리표, 적는 칸 하나 — "종례: …" / "할 일: …").
     예전 ③ 종례·할 일 칸과 오른쪽 내 할 일 칸은 ②로 합침(내 할 일 전체는 [전체]로 여는 창).
   - 5단계: 찾기·빠른 입력(Ctrl+K) — 학생 이름·도구 찾기, 한 줄 입력을 할 일 / 종례 바구니(tt_close_v1) / 학생 기록으로 나눔.
     종례 시간: 월·수·금 15:10, 화·목 16:05 (CLOSE_T, tt_ui_v1.home.close 로 바꿀 수 있음).
   - 4단계: 상황에 따라 바뀌기 — 시간대(조회 전 / 수업 / 수업 끝 / 빈 시간 / 종례 전 / 금요일 오후 주간 정리)에 맞는 칸을
     넓히고 내용을 바꿈 + 이달 추천 도구(tools.js 의 months, 시험 전 exam)를 아래 도구 단추에 표시.
   - 3단계: "다음 수업" — 지금/다음 교시 반의 지난 진도·이번 차시·메모, 수업 끝났는데 기록 없으면 "기록 안 함 → 진도 +1".
   - 2단계: "오늘 챙길 것" — 알림 칩을 목록+숫자 배지로, 학사일정 D-day, 이번 주 신경 쓸 학생 수(눌러야 이름).
   - 1단계: 화면 재배치. 위쪽에 오늘 칸 3개(다음 수업 / 오늘 챙길 것 / 종례·할 일) 자리를 만들고,
     주간 달력은 한 줄(이번 주)로 접어 두었다가 눌러서 2주로 펼칩니다.
   - 자료는 TT.store 로 읽기만 합니다. 어디로도 보내지 않습니다.
   - 첫 화면에는 학생 이름을 쓰지 않습니다(숫자만, 눌러야 이름).
   - 교실(화면 공유) 모드에서는 오늘 칸을 숨깁니다. */
(function(){
  "use strict";
  var TN = function(id, j, fb){ return typeof ttTool === "function" && ttTool(id) ? ttName(id, j) : fb; };
  var TP = function(id, j, fb){ var t = typeof ttTool === "function" && ttTool(id); return t ? ttJosa(t.name, j).slice(t.name.length) : fb; };   // 이름 뒤 조사만 (도구 이름은 shared/tools.js 한 곳에서 · 개편 0단계)
  var box = document.getElementById("today");
  var row = document.querySelector(".toprow");
  var UIKEY = "tt_ui_v1";

  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function ymd(d){ return d.getFullYear() + "-" + pad(d.getMonth()+1) + "-" + pad(d.getDate()); }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function ui(){ return TT.store.get(UIKEY, {}) || {}; }
  function setUi(k, v){ var u = ui(); u.home = u.home || {}; u.home[k] = v; TT.store.set(UIKEY, u); }

  /* 종례 시간 (요일 1=월 … 5=금): 월·수·금 6교시 끝, 화·목 7교시 끝 */
  var CLOSE_T = {1: "15:10", 2: "16:05", 3: "15:10", 4: "16:05", 5: "15:10"};
  function toMin(t){ var a = String(t).split(":"); return (+a[0]) * 60 + (+a[1]); }
  function closeMin(w){ var o = (ui().home || {}).close || {}; return toMin(o[w] || CLOSE_T[w] || "15:10"); }
  /* 종례 바구니 (tt_close_v1): 종례 때 전할 말. {items:[{id, text, date, done}]} — 이 기기에만 저장 */
  var BAG = "tt_close_v1";
  function bagLoad(){ var d = TT.store.get(BAG, null); d = d && Array.isArray(d.items) ? d : {items: []};
    var cut = ymd(new Date(Date.now() - 14 * 864e5)); d.items = d.items.filter(function(x){ return !x.done || x.date >= cut; }); return d; }
  function bagSave(d){ TT.store.set(BAG, d); }
  function nextSchool(d){ d = new Date(d); do{ d.setDate(d.getDate() + 1); }while(d.getDay() === 0 || d.getDay() === 6); return d; }
  function hrDay(){                                                   // v2.179 조회 전달사항: 오늘 조회가 아직이면 오늘, 아니면 다음 수업일
    var d = new Date(), w = d.getDay(), m = d.getHours() * 60 + d.getMinutes();
    return ymd(w >= 1 && w <= 5 && m <= 9 * 60 ? d : nextSchool(d));
  }
  function closeDay(){                                                // 지금 넣으면 전할 종례 날: 오늘 종례가 아직이면 오늘, 아니면 다음 수업일
    var d = new Date(), w = d.getDay(), m = d.getHours() * 60 + d.getMinutes();
    return ymd(w >= 1 && w <= 5 && m <= closeMin(w) + 20 ? d : nextSchool(d));
  }

  /* ── 주간 달력 접기/펼치기 (shared/board.js 가 그린 뒤 단추만 끼워 넣음) ── */
  var board = document.getElementById("board");
  function wk2(){ return !!(ui().home || {}).wk2; }
  function applyWk(){ if(row) row.classList.toggle("wk2", wk2()); }
  function addToggle(){
    if(!board || board.hidden) return;
    var bh = board.querySelector(".bh"); if(!bh || bh.querySelector(".wkTog")) return;
    var open = wk2(), lb = bh.querySelector("b");
    if(lb && !open && window.innerWidth > 760) lb.textContent = lb.textContent.replace(/ · (다음 주|그다음 주)$/, "");
    var b = document.createElement("button"); b.type = "button"; b.className = "bk wkTog";
    b.textContent = open ? "1주만 ▴" : "2주 보기 ▾"; b.title = open ? "이번 주만 한 줄로 접기" : "다음 주까지 펼쳐 보기";
    b.onclick = function(){
      setUi("wk2", !wk2()); applyWk();
      window.dispatchEvent(new Event("resize"));                     // board.js 가 다시 그리며 "+N건 더"를 맞춤
    };
    var sp = bh.querySelector(".sp"); bh.insertBefore(b, sp ? sp.nextSibling : null);
  }
  applyWk();
  if(board && window.MutationObserver) new MutationObserver(addToggle).observe(board, {childList: true});
  addToggle();

  if(!box) return;
  if(TT.classroom) box.hidden = true;   // v2.80.1 교실 기기: 예전 오늘 칸은 숨기고, 쌤비 홈(sbhome.js)이 쓸 TT_TODAY 는 만들어 둠 — 내 기기와 같은 화면

  /* ── 오늘 칸 3개 ── */
  function card(id, icon, title, href, body, badge, side){
    return '<section class="tdy" id="' + id + '"><div class="tdh">'
      + (href ? '<a href="' + href + '">' + icon + " " + title + "</a>" : "<b>" + icon + " " + title + "</b>")
      + (side || "") + (badge ? '<span class="tdn">' + badge + "</span>" : "") + "</div>"
      + '<div class="tdb">' + body + "</div></section>";
  }
  function hint(s){ return '<p class="tdx">' + s + "</p>"; }

  /* ① 다음 수업 (3단계) — 지금/다음 교시 반의 지난 진도·이번 차시·메모(수업 기록장 tt_journal_v1, 읽기만)
       + 수업이 끝났는데 기록이 없으면 "기록 안 함 → 진도 +1"(누르면 수업 기록장으로 이동해 '진행 완료'를 누름). */
  (function(){
    var st = document.createElement("style");
    st.textContent = ".tbig{display:flex;align-items:baseline;gap:8px;line-height:1.05;margin:2px 0 4px}"
      + ".tbig .ap{font-size:clamp(14px,2vh,18px);font-weight:700;color:var(--sub,var(--t-sub,#5b6773))}"
      + ".tbig .tclk{font-size:clamp(34px,6.4vh,58px);font-weight:800;letter-spacing:-.03em;font-variant-numeric:tabular-nums;font-family:var(--t-font-h,inherit)}"
      + ".tbig .tleft{margin-left:auto;font-size:clamp(13px,1.9vh,15.5px);font-weight:700;color:var(--accent,var(--t-accent,#2f6fb5));white-space:nowrap}.tbig .tleft b{font-size:1.45em}"
      + ".tbig.td8 b{font-size:clamp(24px,4.2vh,36px);font-weight:800;letter-spacing:-.02em;font-family:var(--t-font-h,inherit)}.tbig.td8 .dw{font-size:clamp(16px,2.6vh,22px);font-weight:800;color:var(--accent,var(--t-accent,#2f6fb5))}.tbig.td8 .dw.we{color:var(--danger,var(--t-danger,#b3261e))}"
      + ".tev{align-self:flex-start;font-size:clamp(12.5px,1.7vh,14px);font-weight:700;color:#6a3fa0;background:#f3ecfb;border-radius:8px;padding:2px 10px;margin-bottom:4px;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
      + ".tds{margin-left:auto;font-size:13px;font-weight:700;color:var(--sub,var(--t-sub,#5b6773))}.tds + .tdn{margin-left:6px}"
      + ".tdrd{display:flex;align-items:center;gap:8px;width:100%;border:2px solid var(--ok,var(--t-ok,#2e7d4f));background:var(--ok-soft,var(--t-ok-soft,#e3f3ea));border-radius:12px;padding:6px 10px;margin:2px 0 6px;font:inherit;text-align:left;cursor:pointer;color:var(--ink,var(--t-ink,#1d2733))}"
      + ".tdrd:hover{background:#d3ecdd}.tdrd .k{flex:none;background:var(--ok,var(--t-ok,#2e7d4f));color:var(--t-on,#fff);font-size:13px;font-weight:800;border-radius:999px;padding:2px 10px}"
      + ".tdrd .t{flex:1;min-width:0;font-size:clamp(13.5px,1.9vh,16px);font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tdrd .go{flex:none;font-size:14px;font-weight:800;color:var(--ok,var(--t-ok,#2e7d4f))}"
      + ".tdl .ls{color:var(--sub,var(--t-sub,#5b6775))}.tdl .ls b{color:var(--ink,var(--t-ink,#1f2a37));font-weight:700}"
      + "a.tdl{display:block;color:inherit;text-decoration:none}a.tdl:hover{text-decoration:underline}"
      + "a.tdl.miss{color:var(--danger,#c62828);font-weight:700}a.tdl.miss small{color:var(--danger,#c62828);font-weight:400;opacity:.8}";
    document.head.appendChild(st);
  })();
  function journal(){ var J = TT.store.get("tt_journal_v1", null); return J && typeof J === "object" ? J : null; }
  function lessonList(J, g){                                          // 차시 목록 (# 줄은 단원 이름)
    var raw = (J.cur || {})[g]; raw = Array.isArray(raw) ? raw.join("\n") : String(raw || "");
    var L = []; raw.split("\n").forEach(function(l){ l = l.trim(); if(l && l[0] !== "#") L.push(l); });
    return L;
  }
  /* 한 반의 진도: {last: 지난 차시, now: 이번(할) 차시, memo, done: 이 교시에 이미 진행 완료한 차시} */
  function progOf(J, s, td){
    if(!J || !s || !s.cls) return null;
    var c = +s.cls, L = lessonList(J, Math.floor(c / 100)), p = (J.prog || {})[c] || {}, n = Math.min(+p.n || 0, L.length);
    var tg = (J.taught || {})[td + "|" + s.n];
    if(tg && tg.kind === "done") return {done: L[tg.lesson] || "진행 완료", memo: p.memo || ""};
    if(tg && tg.kind === "skip") return {skip: tg.reason || "수업 없음", memo: p.memo || ""};
    return {last: n > 0 ? L[n - 1] : "", now: L[n] || (L.length ? "모든 차시 완료" : ""), memo: p.memo || "", nL: L.length};
  }
  function progLine(P){
    if(!P) return "";
    if(P.done) return '<div class="tdl ok"><i class=tti data-ic=check></i>진행 완료 · ' + esc(P.done) + "</div>";
    if(P.skip) return '<div class="tdl"><span class="ls">수업 없음 · ' + esc(P.skip) + "</span></div>";
    if(!P.nL) return hint('<a href="apps/journal/">' + TN("journal", "", "수업 기록장") + '</a>에 차시 목록을 넣으면 지난 진도가 나옵니다.');
    return '<div class="tdl"><span class="ls">' + (P.last ? "지난 " + esc(P.last) + " → " : "") + "이번 <b>" + esc(P.now) + "</b></span></div>";
  }
  function memoLine(P){ return P && P.memo ? '<div class="tdl"><span class="ls"><i class=tti data-ic=pencil></i>' + esc(P.memo.replace(/\s+/g, " ")) + "</span></div>" : ""; }
  /* 개편: 다음 수업 칸 맨 위에 지금 시각을 크게 + 다음 교시까지 남은 분 */
  function clockHead(cur, nx, weekday, m){
    var d = new Date(), H = d.getHours(), left = "";
    if(cur) left = cur.n + "교시 끝까지 <b>" + (cur.end - m) + "</b>분";
    else if(nx && nx.start - m <= 180) left = nx.n + "교시까지 <b>" + (nx.start - m) + "</b>분";
    else if(weekday && m < closeMin(d.getDay()) && m >= 480) left = "종례까지 <b>" + (closeMin(d.getDay()) - m) + "</b>분";
    return '<div class="tbig"><span class="ap">' + (H < 12 ? "오전" : "오후") + '</span><b class="tclk">' + ((H % 12) || 12) + ":" + pad(d.getMinutes()) + "</b>"
      + (left ? '<span class="tleft">' + left + "</span>" : "") + "</div>";
  }
  function closeTag(){ var w = new Date().getDay(); if(w < 1 || w > 5) return ""; var c = closeMin(w); return '<span class="tds">종례 ' + Math.floor(c / 60) + ":" + pad(c % 60) + "</span>"; }
  /* 개편 5단계: 지금 카드 — 다음(지금) 수업의 반 · 단원 · 지난 기록 + [수업 기록] · [자료 열기] + 오늘 1~7교시 줄 */
  function unitOf(J, cls, n){                                         // 수업 기록의 차시 목록에서 n번째 차시가 속한 단원(# 줄)
    var raw = (J && J.cur || {})[Math.floor(+cls / 100)]; raw = Array.isArray(raw) ? raw.join("\n") : String(raw || "");
    var u = "", k = 0, ls = raw.split("\n");
    for(var i = 0; i < ls.length; i++){ var l = ls[i].trim(); if(!l) continue; if(l[0] === "#"){ u = l.replace(/^#+\s*/, ""); continue; } if(k === n) return u; k++; }
    return u;
  }
  function clsName(s){ var c = +s.cls; return c > 100 ? Math.floor(c / 100) + "-" + (c % 100) : String(s.code || ""); }
  function strip(list, m, live, lab){                                 // 오늘 1~7교시 표시줄 (지난 · 지금 · 다음)
    var T = TT.timetable.load(), P = T ? T.periods.map(function(p){ return p.n; }) : [1, 2, 3, 4, 5, 6, 7], nx = live ? TT.timetable.next() : null;
    return '<a class="tpd" href="apps/timetable/" title="' + TN("timetable", "", "내 시간표") + ' 열기">' + (lab ? '<span class="tpl">' + lab + "</span>" : "") + P.map(function(n){
      var x = list.filter(function(y){ return y.n === n; })[0], c = !x ? " no" : live && m >= x.end ? " past" : live && m >= x.start ? " cur" : nx && nx.n === n ? " nx" : "";
      return '<span class="pc' + c + '"><i>' + n + "</i><b>" + (x ? esc(clsName(x)) : "·") + "</b></span>";
    }).join("") + "</a>";
  }
  function lesson(cid){
    cid = cid || "tdLesson";
    var TTT = TT.timetable;
    var d = new Date(), w = d.getDay(), weekday = w >= 1 && w <= 5, h = "", td = ymd(d), m = d.getHours() * 60 + d.getMinutes();
    var clk = '<span class="tds tck">' + (d.getHours() < 12 ? "오전 " : "오후 ") + ((d.getHours() % 12) || 12) + ":" + pad(d.getMinutes()) + "</span>";
    if(!TTT.has()) return card(cid, "🕘", "다음 수업", "", '<div class="tnone"><p>' + TN("timetable", "", "내 시간표") + TP("timetable", "를", "를") + " 넣으면 다음 수업의 <b>반 · 단원 · 지난 기록</b>이 여기에 나옵니다.</p>"
      + '<a class="tbtn p" href="apps/timetable/"><i class=tti data-ic=clock></i>시간표 넣기 →</a></div>' + strip([], m, false), "", clk + closeTag());
    var cur = weekday ? TTT.now() : null, nx = weekday ? TTT.next() : null, J = journal(), today = weekday ? TTT.day(d) : [];
    var miss = weekday && J ? today.filter(function(s){ return s.end <= m && !(J.taught || {})[td + "|" + s.n]; }) : [];
    var focus = cur || nx;
    function chg(s){ return s.chg ? ' <small title="수업 교체로 이번 주에만 바뀐 수업" class="chg"><i class=tti data-ic=refresh></i>바뀜</small>' : ""; }   // 14단계
    if(focus){
      var left = cur ? "끝까지 " + (cur.end - m) + "분" : (nx.start - m <= 180 ? (nx.start - m) + "분 뒤" : nx.t);
      h += '<div class="tgrid"><div class="tinfo">';   // 넓은 카드: 왼쪽 수업 정보 · 오른쪽 단추 세로(index.html .tgrid)
      h += '<div class="tnow"><span class="k' + (cur ? " on" : "") + '">' + (cur ? "● 지금" : "▶ 다음") + '</span><b class="cl">' + esc(clsName(focus)) + "</b>"
        + '<span class="pd">' + focus.n + "교시" + (focus.subj ? " · " + esc(focus.subj) : "") + chg(focus) + '</span><span class="lf">' + left + "</span></div>";
      var P = J ? progOf(J, focus, td) : null, B = TT.store.get("tt_book_v1", null), bl = B && B.last && B.last[+focus.cls];
      var un = P && P.nL ? unitOf(J, focus.cls, Math.min(+(((J.prog || {})[+focus.cls] || {}).n || 0), P.nL - 1)) : "";
      un = un || (bl && bl.u) || "";
      h += '<div class="tun"><span><i class=tti data-ic=open></i>단원</span> ' + (un ? "<b>" + esc(un) + "</b>" : '<span class="ls">' + (J ? "차시 목록에 # 단원 이름을 넣으면 나옵니다" : "수업 기록을 쓰면 나옵니다") + "</span>")
        + (bl ? ' <small class="ls">· p.' + bl.p + "</small>" : "") + "</div>";
      if(P && P.done) h += '<div class="tla ok"><i class=tti data-ic=check></i>이 교시 진행 완료 · ' + esc(P.done) + "</div>";
      else if(P && P.nL) h += '<div class="tla"><span class="ls">지난 기록</span> ' + (P.last ? esc(P.last) : "처음") + ' <span class="ls">→ 이번</span> <b>' + esc(P.now) + "</b></div>" + (P.memo ? '<div class="tla tmemo"><span class="ls"><i class=tti data-ic=pencil></i>' + esc(P.memo.replace(/\s+/g, " ")) + "</span></div>" : "");
      else h += '<div class="tla"><span class="ls">' + (J ? "수업 기록에 차시 목록을 넣으면 지난 기록이 나옵니다." : "수업 기록을 쓰면 지난 진도와 메모가 나옵니다.") + "</span></div>";
      var c0 = +focus.cls > 100 ? +focus.cls : 0;
      h += '</div><div class="tbtns">'   // 순서: 자료 열기 → ✏️ 수업 기록(초록)
        + (c0 && !TT.classroom ? '<a class="tbtn p" href="apps/book/?c=' + c0 + '" title="교과서 · 개념 정리 · 교과서 문제 · 도전 문제"><i class=tti data-ic=open></i>자료 열기' + (bl ? " <small>p." + bl.p + "부터</small>" : "") + "</a>" : "")
        + '<a class="tbtn rec" href="apps/journal/"><i class=tti data-ic=pencil></i>' + TN("journal", "", "수업 기록") + "</a></div></div>";
    }else{
      h += '<div class="tnone"><p>' + (weekday ? (today.length ? (miss.length ? "오늘 수업이 끝났어요. 기록을 확인해 주세요." : "✔ 오늘 수업 끝" + (J ? " · 기록 완료" : "")) : "오늘은 수업이 없습니다.") : "주말입니다. 아래는 월요일 수업이에요.") + "</p></div>";
    }
    if(miss.length){
      var f = miss[miss.length - 1];
      h += '<div class="tmiss"><a href="apps/journal/" title="' + TN("journal", "", "수업 기록") + '에서 확인하기"><i class=tti data-ic=pencil></i>' + f.n + "교시 " + esc(clsName(f)) + " 기록 안 함" + (miss.length > 1 ? " <small>외 " + (miss.length - 1) + "개</small>" : "") + "</a>"
        + (typeof TTFollow !== "undefined" ? '<button type="button" class="tdc" title="이번 차시를 진행 완료로 기록" onclick="TTFollow.plusOneNow(' + (+f.n) + ')">진도 +1</button>' : "") + "</div>";
    }
    var mon = new Date(d); if(!weekday) mon.setDate(d.getDate() + (w === 6 ? 2 : 1));
    h += strip(weekday ? today : TTT.day(mon), m, weekday, weekday ? "" : "월");
    return card(cid, "🕘", cur ? "지금 수업" : "다음 수업", "apps/journal/", h, miss.length ? "기록 " + miss.length : "", clk + closeTag());
  }

  /* ② 오늘 챙길 것 (2단계) — 예전 위쪽 알림 칩을 목록+숫자 배지로 옮기고,
       학사일정 D-day(시험·방학, 진도 부족 함께)와 "이번 주 신경 쓸 학생 N명"(눌러야 이름)을 더함. */
  (function(){                                                       // 이 칸에만 쓰는 모양
    var st = document.createElement("style");
    st.textContent = ".tdg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px 10px}"
      + ".tdk{display:flex;align-items:center;gap:4px;min-width:0;font:inherit;font-size:clamp(12.5px,1.65vh,14.5px);line-height:1.6;color:var(--ink,var(--t-ink,#1f2a37));text-decoration:none;background:none;border:0;padding:0;cursor:pointer;text-align:left}"
      + ".tdk .tt{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tdk:hover .tt{text-decoration:underline}"
      + ".tdk .n{flex:none;font-size:11.5px;font-weight:800;border-radius:999px;padding:0 7px;background:var(--star-soft,#fff3cc);color:var(--t-star-ink,#7a5a00)}"
      + ".tdk.hi .n{background:var(--danger-soft,#fde8e8);color:var(--danger,#c62828)}.tdk.dd .n{background:var(--accent-soft,var(--t-accent-soft,#e6f0fb));color:var(--accent,var(--t-accent,#2f6fb3))}"
      + "button.tdn{border:0;font-family:inherit;cursor:pointer}"
      + ".tdk.rd .n{background:var(--ok-soft,var(--t-ok-soft,#e3f3ea));color:var(--ok,var(--t-ok,#2e7d4f))}.tdk.rd .tt{font-weight:700}"
      + ".tdn.rd{background:var(--ok-soft,var(--t-ok-soft,#e3f3ea));color:var(--ok,var(--t-ok,#2e7d4f));margin-left:auto;margin-right:4px}"
      + ".tdpop{position:fixed;z-index:60;width:min(340px,92vw);max-height:60vh;overflow:auto;background:var(--card,#fff);border:1px solid var(--line,var(--t-line,#dde3ea));border-radius:12px;box-shadow:0 10px 28px rgba(30,60,100,.18);padding:10px 12px;font-size:13.5px;line-height:1.6}"
      + ".tdpop h4{font-size:14px;margin:0 0 4px}.tdpop .r{display:flex;gap:6px;padding:3px 0;border-top:1px solid var(--line,#eef1f4)}.tdpop .r:first-of-type{border-top:0}"
      + ".tdpop .r b{flex:none}.tdpop .r span{color:var(--sub,var(--t-sub,#5b6775))}.tdpop .r a{color:inherit;text-decoration:none;display:flex;gap:6px;flex:1}.tdpop .r a:hover{text-decoration:underline}"
      + ".tdpop .ft{margin-top:6px;font-size:12px;color:#8a95a1}.tdpop .ft a{color:var(--accent,var(--t-accent,#2f6fb3));font-weight:700}";
    document.head.appendChild(st);
  })();

  /* 작은 창: 눌렀을 때만 내용(학생 이름 등)을 보여 줌 */
  var popEl = null;
  function closePop(){ if(popEl){ popEl.remove(); popEl = null; } }
  function openPop(anchor, html){
    closePop();
    popEl = document.createElement("div"); popEl.className = "tdpop"; popEl.setAttribute("role", "dialog"); popEl.innerHTML = html;
    document.body.appendChild(popEl);
    var r = anchor.getBoundingClientRect(), w = popEl.offsetWidth, hgt = popEl.offsetHeight;
    var left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)), top = r.bottom + 4;
    if(top + hgt > window.innerHeight - 8) top = Math.max(8, r.top - hgt - 4);
    popEl.style.left = left + "px"; popEl.style.top = top + "px";
  }
  document.addEventListener("click", function(e){ if(popEl && !popEl.contains(e.target) && !e.target.closest("[data-pop]")) closePop(); });
  document.addEventListener("keydown", function(e){ if(e.key === "Escape") closePop(); });

  function dayDiff(a, b){ var p = a.split("-"), q = b.split("-"); return Math.round((new Date(+p[0], p[1]-1, +p[2]) - new Date(+q[0], q[1]-1, +q[2])) / 86400000); }
  function md(s){ return (+s.slice(5, 7)) + "/" + (+s.slice(8)); }

  var lastItems = [], lastStu = [], lastAuto = [];
  /* 챙길 일 모으기 → [{ic, t, n, href|pop, lv:"hi"|"mid"|"dd", tip}] (위쪽일수록 급함) */
  function collect(){
    var out = [], td = ymd(new Date()), stu = {};
    var home = TT.roster.home(), L = window.Logic;
    function mark(no, k){ var s = stu[no] = stu[no] || {}; s[k] = (s[k] || 0) + 1; }
    try{
      /* 생활지도(출결·상담·결석신고서) — 담임 반만 */
      var G = TT.store.get("tt_guide_v1", null);
      if(G && home && L){
        var T = G.att || {}, hol = G.holidays || {}, set = G.settings || {}, mon = L.weekStart(td), wk = L.weekDates(mon);
        L.cfg.countApproved = !!set.countApproved;
        var opt = {weekN: +set.weekN || 3, runN: +set.runN || 2}, needIds = [], repIds = [], need = 0, reps = 0, rep = G.reports || {};
        (home.students || []).forEach(function(s){
          var no = String(s.no), w = L.weekStatus(T, hol, no, mon, opt);
          if(w.level !== "ok"){
            var since = [mon].concat(w.runs.map(function(x){ return x.start; })).sort()[0];
            if(!(G.counsel || []).some(function(c){ return c.sid === no && c.date >= since; })){ need++; needIds.push(no + "|" + since); }
          }
          wk.forEach(function(d){ if(d > td) return; var r = T[d] && T[d][no]; if(!r) return;   // 이번 주 지각·결석
            if(r.t === "A") mark(no, "abs"); else if(L.isTardy(T, hol, no, d)) mark(no, "late"); });
          var cur = null;                                              // 결석신고서: 이어진 같은 구분 결석을 한 건으로
          Object.keys(T).filter(function(d){ var r = T[d][no]; return r && (r.t === "A" || (r.t === "L" && r.o)); }).sort().forEach(function(d){   // 병결·인정결·인정조퇴·인정지각
            var r0 = T[d][no], k = r0.t === "L" ? "late" : (r0.k === "ok" || r0.k === "early") ? r0.k : "sick";
            if(cur && cur.k === k && (k === "sick" || k === "ok") && L.nextSchoolDay(cur.end, hol) === d) cur.end = d;
            else{ cur = {k: k, start: d, end: d}; if(!rep[no + "|" + d]){ reps++; repIds.push(no + "|" + d); } }
          });
        });
        var fl = (G.counsel || []).filter(function(c){ return c.next && !c.done && c.next <= td; });
        fl.forEach(function(c){ if(c.sid != null) mark(String(c.sid), "follow"); });
        if(need) out.push({ic: "🗣️", t: "상담 필요", n: need + "명", href: "apps/tardy/", lv: "hi", tip: "무단지각 기준에 걸렸는데 상담일지가 없는 학생", hk: "sys|counsel", ids: needIds});
        if(fl.length) out.push({ic: "🔁", t: "상담 후속 확인", n: fl.length + "건", href: "apps/tardy/", lv: "mid", tip: "상담 후속 확인일이 된 학생", hk: "sys|follow", ids: fl.map(function(c){ return c.sid + "|" + c.next; })});
        var since30 = new Date(Date.now() - 30 * 86400000), s30 = ymd(since30), gc = {}, gw = {};   // 보완 2단계: 30일 안 같은 지도 3번 이상
        (G.gd || []).forEach(function(g){ if(g.date >= s30 && String(g.kind).indexOf("칭찬") < 0){ var k = g.sid + "|" + g.kind; gc[k] = (gc[k] || 0) + 1; if(gc[k] >= 3) gw[g.sid] = 1; } });
        var gn = Object.keys(gw).length;
        if(gn) out.push({ic: "⚡", t: "반복 지도 · 상담 권장", n: gn + "명", href: "apps/tardy/?tab=guide", lv: "mid", tip: "30일 안에 같은 지도를 3번 이상 받은 학생", hk: "sys|repeat", ids: Object.keys(gw)});
        try{ var cn = window.TT_CLEAN ? TT_CLEAN.count() : 0; if(cn) out.push({ic: "🧹", t: "청소 당번", n: cn + "명", href: "apps/duty/", lv: "mid", tip: "무단지각·고른 지도·마감 지난 미제출로 쌓인 청소 당번 (1인 1역에서 완료)", hk: "sys|clean", num: cn}); }catch(e){}
        if(reps) out.push({ic: "📄", t: "결석신고서", n: reps + "건", href: "apps/tardy/", lv: "mid", tip: "아직 만들지 않은 결석신고서", hk: "sys|report", ids: repIds});
      }
      /* 제출물: 마감이 지났는데 미제출이 남은 것 (담임 반 학생은 따로 표시) */
      var Sb = TT.store.get("tt_submit_v1", null), cl = TT.roster.classes(), over = 0, overIds = [];
      if(Sb && Array.isArray(Sb.items)) Sb.items.forEach(function(it){
        if(!it.due || it.due >= td) return;
        var c = cl.filter(function(x){ return x.id === it.cls; })[0]; if(!c) return;
        var mk = (Sb.m || {})[it.id] || {}, miss = c.students.filter(function(s){ return !mk[s.no]; });
        if(miss.length){ over++; overIds.push(String(it.id)); }
        if(home && c.id === home.id) miss.forEach(function(s){ mark(String(s.no), "sub"); });
      });
      if(over) out.push({ic: "📦", t: "미제출", n: over + "건", href: "apps/submit/", lv: "hi", tip: "마감이 지났는데 미제출 학생이 있는 제출물", hk: "sys|submit", ids: overIds});

      /* 학사일정 D-day: 다가오는 시험(진도 부족과 함께), 방학 */
      var ev = TT.cal.list(td).filter(function(e){ return e.d >= td; });   // v2.61 기간으로 묶은 일정 (시작일 기준 D-day)
      var Pc = TT.store.get("tt_mpace_v1", null), short = Pc && Pc.short > 0 && Pc.to && Pc.to >= td ? Pc.short : 0;
      var ex = ev.filter(function(e){ return e.k === "exam" && e.d >= td && dayDiff(e.d, td) <= 60; }).sort(function(a, b){ return a.d < b.d ? -1 : 1; })[0];
      if(ex){
        var dx = dayDiff(ex.d, td);
        out.push({ic: "📝", t: ex.t + (short ? " · 진도 부족 " + short + "반" : ""), n: dx ? "D-" + dx : "오늘",
          href: short ? "apps/journal/?tab=progress" : "", lv: short ? "hi" : "dd", tip: md(ex.d) + " " + ex.t + (short ? " — 시험 범위까지 남은 수업이 모자란 반이 있습니다" : ""), hk: TT_FOCUS.evKey(ex.d, ex.t), date: ex.d, again: true, num: short});
      }else if(short) out.push({ic: "⏳", t: "진도 부족", n: short + "반", href: "apps/journal/?tab=progress", lv: "hi", tip: "시험 범위까지 남은 수업이 모자란 반", hk: "sys|short", num: short});
      var vc = ev.filter(function(e){ return e.k === "off" && /방학/.test(e.t) && e.d >= td && dayDiff(e.d, td) <= 60; }).sort(function(a, b){ return a.d < b.d ? -1 : 1; })[0];
      if(vc){ var dv = dayDiff(vc.d, td); out.push({ic: "🏖️", t: vc.t, n: dv ? "D-" + dv : "오늘", href: "", lv: "dd", tip: md(vc.d) + " " + vc.t, hk: TT_FOCUS.evKey(vc.d, vc.t), date: vc.d}); }

      /* 우리 반 연락처 학년 마무리 (잠긴 저장분의 학년도 숫자만 봄) */
      try{ var CE = JSON.parse(localStorage.getItem("ttcls_v1") || "null"), nw = new Date(), sy0 = nw.getMonth() >= 2 ? nw.getFullYear() : nw.getFullYear() - 1;
        if(CE && CE.yr && (CE.yr < sy0 || (nw.getMonth() === 1 && nw.getDate() >= 10))) out.push({ic: "🧹", t: "연락처 학년 마무리", n: CE.yr < sy0 ? "지난 학년" : "2월", href: "apps/school/?tab=ext&sub=class", lv: "mid", tip: "우리 반 연락처·연락 기록·학년부장 나눔을 마무리해 주세요", hk: "sys|clsyear"}); }catch(e){}

      /* 연간 업무: 이번 달 남은 일 */
      var Yr = TT.store.get("tt_year_v1", null), t0 = new Date(), ay = t0.getMonth() >= 2 ? t0.getFullYear() : t0.getFullYear() - 1, cm = t0.getMonth() + 1;
      var ym = Yr && Array.isArray(Yr.items) ? Yr.items.filter(function(it){ return it.m === cm && !(Yr.done || {})[ay + "|" + it.id]; }).length : 0;
      if(ym) out.push({ic: "📆", t: TN("year", "", "연간 업무") + " 남음", n: ym + "건", href: "apps/year/", lv: "mid", tip: TN("year", "", "연간 업무") + ": 이번 달에 남은 일", hk: "sys|year", ids: Yr.items.filter(function(it){ return it.m === cm && !(Yr.done || {})[ay + "|" + it.id]; }).map(function(it){ return cm + "|" + it.id; })});
      var WG = TT.store.get("tt_workguide_v1", null), gl = WG && WG.cache && WG.cache[cm] || [];   // 업무 길잡이: 고른 업무의 이달 단계 (일정에 넣은 것은 위 '연간 업무'에서 셈)
      var gy = t0.getMonth() >= 2 ? t0.getFullYear() : t0.getFullYear() - 1, gk = gl.filter(function(x){ return !(WG.done || {})[gy + "|" + cm + "|" + x[0]] && !(WG.put || {})[gy + "|" + x[0]]; });
      if(gk.length) out.push({ic: "🧭", t: "이달 업무 흐름", n: gk.length + "건", href: "apps/year/?tab=guide&view=month", lv: "mid", tip: gk.slice(0, 5).map(function(x){ return x[1] + ": " + x[2]; }).join(" · "), hk: "sys|wguide", ids: gk.map(function(x){ return cm + "|" + x[0]; })});
    }catch(err){}
    try{   /* 보완 6단계: 같은 학년 반끼리 진도 차이 2차시 이상 */
      var JG = TT.store.get("tt_journal_v1", null);
      if(JG && JG.prog && JG.cur){
        var byG = {};
        Object.keys(JG.prog).forEach(function(c){ var g = Math.floor(+c / 100); var raw = JG.cur[g]; raw = Array.isArray(raw) ? raw.join("\n") : String(raw || "");
          var N = raw.split("\n").filter(function(l){ l = l.trim(); return l && l[0] !== "#"; }).length; if(!N) return;
          (byG[g] = byG[g] || []).push({c: +c, n: Math.min(+JG.prog[c].n || 0, N)}); });
        Object.keys(byG).forEach(function(g){ var L = byG[g]; if(L.length < 2) return;
          var mx = Math.max.apply(null, L.map(function(x){ return x.n; })), mn = Math.min.apply(null, L.map(function(x){ return x.n; }));
          if(mx - mn >= 2) out.push({ic: "⏳", t: g + "학년 진도 차이 (늦은 반 " + L.filter(function(x){ return x.n === mn; }).map(function(x){ return g + "-" + (x.c % 100); }).join("·") + ")", n: (mx - mn) + "차시", href: "apps/journal/?tab=progress", lv: "mid", tip: "같은 학년 반끼리 진도가 2차시 이상 벌어졌어요", hk: "sys|gap|" + g, num: mx - mn}); });
      }
    }catch(err){}

    /* 이번 주 신경 쓸 학생: 지각·결석 / 미제출 / 상담 후속 중 두 가지 이상 겹친 학생 */
    var names = {}; if(home) (home.students || []).forEach(function(s){ names[String(s.no)] = s.name; });
    lastStu = Object.keys(stu).filter(function(no){ var s = stu[no]; return names[no] != null && ((s.late || s.abs) ? 1 : 0) + (s.sub ? 1 : 0) + (s.follow ? 1 : 0) >= 2; })
      .sort(function(a, b){ return a - b; }).map(function(no){
        var s = stu[no], why = [];
        if(s.late || s.abs) why.push([s.late ? "지각 " + s.late : "", s.abs ? "결석 " + s.abs : ""].filter(Boolean).join("·"));
        if(s.sub) why.push("미제출 " + s.sub);
        if(s.follow) why.push("상담 후속");
        return {no: no, name: names[no], why: why.join(" / ")};
      });
    if(lastStu.length){ var wk0 = ymd(new Date(Date.now() - ((new Date().getDay() + 6) % 7) * 86400000)); out.unshift({ic: "👀", t: "이번 주 신경 쓸 학생", n: lastStu.length + "명", pop: "stu", lv: "hi", tip: "지각·결석, 미제출, 상담 후속이 겹친 학생 (눌러야 이름이 보입니다)", hk: "sys|stu", ids: lastStu.map(function(s){ return wk0 + "|" + s.no; })}); }
    lastGone = [];
    return sift(out);
  }
  /* v2.90 (PLAN_덜어내기) 치운 알림은 빼고, 치운 목록에 따로 모음 */
  var lastGone = [];
  function info(x){ return {ids: x.ids, n: x.num, d: x.date, again: x.again}; }
  function sift(L){
    return L.filter(function(x){
      if(!x.hk) x.hk = "sys|" + TT_FOCUS.hash(x.ic + x.t);
      if(!TT_FOCUS.hidden(x.hk, info(x))) return true;
      if(!lastGone.some(function(y){ return y.key === x.hk; })) lastGone.push({key: x.hk, label: x.ic + " " + x.t, sub: x.n});
      return false;
    });
  }
  TT_FOCUS.provide(function(){ homeData(); return lastGone; });

  function item(x, i){
    var inner = '<span class="tt">' + x.ic + " " + esc(x.t) + '</span><span class="n">' + esc(x.n) + "</span>";
    var cls = "tdk " + (x.lv || "mid"), tip = ' title="' + esc(x.tip || "") + '"';
    if(x.auto != null) return '<button type="button" class="' + cls + '" data-auto="' + x.auto + '"' + tip + ">" + inner + "</button>";   // 15단계 준비됨
    if(x.pop) return '<button type="button" class="' + cls + '" data-pop="' + x.pop + '"' + tip + ">" + inner + "</button>";
    if(x.href) return '<a class="' + cls + '" href="' + x.href + '"' + tip + ">" + inner + "</a>";
    return '<span class="' + cls + '"' + tip + " style=\"cursor:default\">" + inner + "</span>";
  }
  /* 개편 5단계: 오늘 챙길 것 = 챙길 일 + 종례 바구니 + 내 할 일 — 한 목록, 메뉴 색 꼬리표, 적는 칸 하나 */
  var MOF = {"⚡": "homeroom", "🗣️": "student", "🔁": "student", "📄": "homeroom", "📦": "homeroom", "👀": "homeroom", "🧭": "homeroom", "📝": "class", "⏳": "class", "✏️": "class", "🏖️": "school", "📆": "school", "📅": "school"};
  /* v2.170 휴대폰 찾기: 우리 반 학생이면 [연락] 단추 — 연락처 판(지문)에서 그 번호 학생·보호자 */
  function hrPhoneBtn(x){ try{ var h = TT.roster.home(); if(typeof ttIsPhone === "function" && ttIsPhone() && h && h.id === x.c.id && window.TT_STAGEM) return [["📞 연락", function(){ closeFind(); TT_STAGEM.contacts({no: x.s.no}); }]]; }catch(e){} return []; }
  var TAGN = {"class": "수업", homeroom: "우리 반", student: "학생", school: "학교", close: "종례", me: "할 일"};
  function tag(k){ var mn = k === "close" ? "homeroom" : k === "me" ? "" : k; return '<span class="tg' + (k === "me" ? " me" : "") + '"' + (mn ? ' data-menu="' + mn + '"' : "") + ">" + TAGN[k] + "</span>"; }
  function myTodos(){ var M = TT.store.get("tt_mytodo_v1", null); return M && Array.isArray(M.items) ? M.items.filter(function(x){ return !x.done; }) : []; }
  function check(md){
    var L = lastItems = collect(), k = md ? md.id : "", t = ymd(new Date()), tmr = ymd(nextSchool(new Date()));
    if(k === "morning" && TT.roster.home())                              // 조회 전에는 출결을 맨 위에
      L.unshift({ic: "🧭", t: "조회: 출결 확인", n: "지금", href: "apps/tardy/", lv: "hi", tip: "조회 시간 — 지각·결석을 " + TN("tardy", "", "출결·결석계") + "에 적어 두세요"});
    if((k === "free" && md.miss) || k === "week"){                      // 빈 시간·금요일 오후: 밀린 수업 기록
      var wm = k === "week" ? weekMiss() : md.miss;
      if(wm) L.push({ic: "✏️", t: (k === "week" ? "이번 주 " : "") + "기록 안 한 수업", n: wm + "개", href: "apps/journal/", lv: "hi", tip: TN("journal", "", "수업 기록") + "에 적어 주세요"});
    }
    if(k === "week"){ var nw = nextWeekEv(); if(nw) L.push({ic: "📅", t: "다음 주 " + nw.t, n: md2(nw.d), href: "", lv: "dd", tip: "다음 주 학사일정"}); }
    var evs = TT.cal.days(t, t).map(function(e){ return e.t + (e.from !== e.to ? " (" + TT.cal.when({d: e.from, to: e.to}, {dow: false}) + ")" : ""); });   // v2.61 같은 날 중복 없이
    var head = evs.length ? '<div class="tev" title="오늘 학사일정"><i class=tti data-ic=pin></i>' + esc(evs.join(" · ")) + "</div>" : "";
    var A = lastAuto = window.TTAuto ? TTAuto.ready() : [];               // 15단계 "준비됨" (shared/auto.js)
    var rd = A.length ? '<button type="button" class="tdrd" data-auto="' + (A.length === 1 ? 0 : "more") + '" title="쌤 노트가 준비해 둔 일 · 눌러서 확인 → 복사·인쇄·저장"><span class="k"><i class=tti data-ic=sparkle></i>준비됨 ' + A.length + '</span><span class="t">'
      + esc(A.slice(0, 3).map(function(x){ return x.o.name || x.r.name; }).join(" · ")) + (A.length > 3 ? " 외 " + (A.length - 3) : "") + '</span><span class="go">확인 ›</span></button>' : "";
    /* 한 목록: 급한 일 → 종례 바구니 → 지났거나 오늘인 할 일 → 보통 → 내일 할 일 → 일정(D-day) → 날짜 없는 할 일 */
    var cd = closeDay(), lim = k === "close" ? tmr : ymd(addDays(new Date(), 1));
    var BG = bagLoad().items.filter(function(x){ return !x.done && x.date <= (x.when === "hr" ? hrDay() : cd); });
    var MY = myTodos(), myNow = MY.filter(function(x){ return x.date && x.date <= t; }), mySoon = MY.filter(function(x){ return x.date && x.date > t && x.date <= lim; }),
        myNo = MY.filter(function(x){ return !x.date; }), myLater = MY.length - myNow.length - mySoon.length - myNo.length;
    function sortD(a, b){ return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }
    function rowC(x){
      var inner = x.ic + " " + esc(x.t), m = MOF[x.ic] || "school", tip = ' title="' + esc(x.tip || "") + '"';
      var body = x.pop ? '<button type="button" class="tx" data-pop="' + x.pop + '"' + tip + ">" + inner + "</button>" : x.href ? '<a class="tx" href="' + x.href + '"' + tip + ">" + inner + "</a>" : '<span class="tx"' + tip + ">" + inner + "</span>";
      return '<div class="ti ' + (x.lv || "mid") + '">' + tag(m) + body + '<span class="n">' + esc(x.n) + "</span></div>";
    }
    function rowB(x){ return '<div class="ti">' + tag("close") + '<span class="tx" title="종례 때 전할 말">' + (x.date < t ? "" : "") + esc(x.text) + (x.date > t ? ' <small>' + dLabel(x.date) + "</small>" : "") + '</span><button type="button" class="ck" data-cdone="' + esc(x.id) + '" title="전했어요">✓</button></div>'; }
    function rowM(x){
      var lb = !x.date ? "" : x.date < t ? '<span class="dt late">지남</span>' : x.date === t ? '<span class="dt today">오늘</span>' : '<span class="dt">' + (x.date === tmr ? "내일" : dLabel(x.date)) + "</span>";
      return '<div class="ti">' + tag("me") + '<span class="tx" title="내 할 일 (나만 보기)">' + esc(x.text) + "</span>" + lb + '<button type="button" class="ck" data-tdone="' + esc(x.id) + '" title="끝냈어요">✓</button></div>';
    }
    var hi = L.filter(function(x){ return x.lv === "hi"; }), mid = L.filter(function(x){ return x.lv !== "hi" && x.lv !== "dd"; }), dd = L.filter(function(x){ return x.lv === "dd"; });
    var rows = hi.map(rowC).concat(BG.sort(sortD).map(rowB), myNow.sort(sortD).map(rowM), mid.map(rowC), mySoon.sort(sortD).map(rowM), dd.map(rowC), myNo.map(rowM));
    var nU = hi.length + BG.length + myNow.length;
    var list = rows.length ? '<div class="tlist">' + rows.join("") + "</div>" : '<div class="tlist"><div class="tdl ok"><i class=tti data-ic=check></i>지금 챙길 일이 없습니다</div></div>';
    var inp = '<form class="tdin" autocomplete="off"><input id="tdInp" maxlength="120" placeholder="할 일 적고 Enter · &quot;종례: 가정통신문 회수&quot; · 날짜 말(내일, 11/20)도 됨" aria-label="할 일이나 종례 때 전할 말 적기"><button type="submit" title="넣기">＋</button></form>';
    var side = '<button type="button" class="tdn all" data-todo="all" title="내 할 일 전체 (끝낸 일·고치기)"><i class=tti data-ic=pencil></i>전체' + (myLater > 0 ? " +" + myLater : "") + "</button>";
    return card("tdCheck", "<i class=tti data-ic=list></i>", "오늘 챙길 것", "", head + rd + list + inp, nU ? "급한 일 " + nU : (rows.length ? rows.length + "건" : ""), side);
  }
  function weekMiss(){
    var d = new Date(), t = ymd(d), m = d.getHours() * 60 + d.getMinutes(), mon = new Date(d); mon.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    var J = journal(), G = TT.store.get("tt_guide_v1", null) || {}, hol = G.holidays || {}, C = TT.store.get("tt_calendar_v1", null), ev = C && Array.isArray(C.events) ? C.events : [], miss = 0;
    if(!J || !TT.timetable.has()) return 0;
    for(var i = 0; i < 5; i++){
      var x = new Date(mon); x.setDate(mon.getDate() + i); var ds = ymd(x);
      if(ds > t || hol[ds] || ev.some(function(e){ return e.k === "off" && e.d === ds; })) continue;
      TT.timetable.day(x).forEach(function(s){ if((ds < t || s.end <= m) && !(J.taught || {})[ds + "|" + s.n]) miss++; });
    }
    return miss;
  }
  function nextWeekEv(){
    var d = new Date(), mon = new Date(d); mon.setDate(d.getDate() - ((d.getDay() + 6) % 7) + 7); var fr = new Date(mon); fr.setDate(mon.getDate() + 4);
    var a = ymd(mon), b = ymd(fr);
    return TT.cal.list(a, b).filter(function(e){ return e.d >= a; })[0] || null;   // v2.61 기간으로 묶은 일정 (다음 주에 시작하는 것)
  }
  /* 적는 칸: "종례: …" → 종례 바구니(다음 종례), 그 밖("할 일: …" 포함) → 내 할 일. 날짜 말은 날짜로 */
  box.addEventListener("submit", function(e){
    if(!e.target.classList.contains("tdin")) return; e.preventDefault();
    var v = (document.getElementById("tdInp").value || "").trim(); if(!v) return;
    var cm = v.match(/^(종례|조회)\s*[:：]\s*/), tm = v.match(/^(할\s*일|todo)\s*[:：]\s*/i), rest = v.replace(cm ? cm[0] : tm ? tm[0] : "", ""), pd = parseDate(rest);
    keepInp = {v: "", focus: true};
    if(cm) addBag(pd.rest || rest, pd.date || (cm[1] === "조회" ? hrDay() : closeDay()), cm[1] === "조회" ? "hr" : "end"); else addTodo(pd.rest || rest, pd.date);
    render();
  });
  box.addEventListener("click", function(e){
    var b = e.target.closest("[data-tdone]");
    if(b){
      var id = b.dataset.tdone, M = TT.store.get("tt_mytodo_v1", null); if(!M || !Array.isArray(M.items)) return;
      M.items.forEach(function(x){ if(x.id === id){ x.done = true; x.doneAt = Date.now(); } }); TT.store.set("tt_mytodo_v1", M);
      window.dispatchEvent(new CustomEvent("tt-mytodo-change", {detail: "today"}));
      TT.ui.toast("끝냈습니다 ✔", function(){ var M2 = TT.store.get("tt_mytodo_v1", null); M2.items.forEach(function(x){ if(x.id === id){ x.done = false; x.doneAt = 0; } }); TT.store.set("tt_mytodo_v1", M2); window.dispatchEvent(new CustomEvent("tt-mytodo-change", {detail: "today"})); });
      return;
    }
    var a = e.target.closest("[data-todo]");
    if(a){ var dl = document.getElementById("dlgTodo"); if(dl){ window.dispatchEvent(new CustomEvent("tt-mytodo-change", {detail: "open"})); dl.showModal(); } }
  });
  var keepInp = null;
  box.addEventListener("click", function(e){
    var au = e.target.closest("[data-auto]");
    if(au && window.TTAuto){ closePop(); var v = au.dataset.auto; if(v === "more") TTAuto.list(); else if(lastAuto[+v]) TTAuto.open(lastAuto[+v]); return; }
    var b = e.target.closest("[data-pop]"); if(!b) return;
    if(popEl && popEl.dataset.k === b.dataset.pop){ closePop(); return; }
    if(b.dataset.pop === "stu"){
      openPop(b, "<h4><i class=tti data-ic=eye></i>이번 주 신경 쓸 학생 " + lastStu.length + "명</h4>"
        + lastStu.map(function(s){ return '<div class="r"><a href="apps/tardy/"><b>' + esc(s.no) + "번 " + esc(s.name) + "</b><span>" + esc(s.why) + "</span></a></div>"; }).join("")
        + '<div class="ft">지각·결석(이번 주), 미제출, 상담 후속 중 두 가지 이상 겹친 학생입니다. 이 기기 안에서만 계산합니다.</div>');
    }else{
      openPop(b, "<h4><i class=tti data-ic=list></i>오늘 챙길 것</h4>" + lastItems.map(function(x){
        var row = "<b>" + x.ic + " " + esc(x.t) + "</b><span>" + esc(x.n) + (x.tip ? " · " + esc(x.tip) : "") + "</span>";
        return '<div class="r">' + (x.href ? '<a href="' + x.href + '">' + row + "</a>" : row) + "</div>";
      }).join(""));
    }
    popEl.dataset.k = b.dataset.pop;
  });

  /* ③ 종례·할 일 — 오늘까지인 내 할 일 (종례 바구니는 5단계). 상황(4단계)에 따라 제목·내용이 바뀜 */
  function todoItems(){ var M = TT.store.get("tt_mytodo_v1", null); return M && Array.isArray(M.items) ? M.items.filter(function(x){ return !x.done && x.date; }) : []; }
  function todo(md){
    var t = ymd(new Date()), all = todoItems(), k = md ? md.id : "";
    if(k === "week") return weekly(all);
    var tmr = ymd(nextSchool(new Date()));                              // 종례 때는 다음 수업일 것까지
    var lim = k === "close" ? tmr : t;
    var L = all.filter(function(x){ return x.date <= lim; }).sort(function(a, b){ return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var h = "";
    if(k === "free" && md.miss) h += '<a class="tdl miss" href="apps/journal/"><i class=tti data-ic=pencil></i>밀린 수업 기록 ' + md.miss + "개</a>";
    var B = bagLoad().items.filter(function(x){ return !x.done && x.when !== "hr" && x.date <= t; }), room = h ? 2 : 3;
    if(k === "morning") B = [];                                         // 조회 전에는 할 일만
    var bs = B.slice(0, k === "close" ? room : Math.min(room, 2));
    h += bs.map(function(x){ return '<div class="tdl"><button type="button" class="tdc" data-cdone="' + esc(x.id) + '" title="전했어요 (지우기)">✓</button> ' + esc(x.text) + "</div>"; }).join("");
    room -= bs.length;
    h += L.slice(0, room).map(function(x){
      var lb = x.date < t ? ["late", "지남"] : x.date === t ? ["today", "오늘"] : ["", "내일"];
      return '<div class="tdl"><span class="dt ' + lb[0] + '">' + lb[1] + "</span> " + esc(x.text) + "</div>";
    }).join("");
    var more = Math.max(0, L.length - room) + (B.length - bs.length);
    if(more) h += '<div class="tdm">+' + more + "건 더" + (B.length > bs.length ? " · 종례 바구니는 Ctrl+K" : " · 오른쪽 내 할 일") + "</div>";
    if(!L.length && !h) h = hint(k === "morning" ? "조회 때 전할 말은 내 할 일에 오늘 날짜로 적어 두면 여기 모입니다."
      : k === "close" ? "종례 때 전할 말이 없습니다. Ctrl+K 에 \"종례: 가정통신문 회수\"처럼 적으면 여기 모입니다."
      : "오늘까지인 할 일이 없습니다. Ctrl+K 에 \"종례: …\"로 적으면 종례 때 전할 말이 모입니다.");
    var title = k === "morning" ? "조회·할 일" : k === "free" ? "빈 시간 · 할 일" : "종례·할 일";
    return card("tdTodo", "<i class=tti data-ic=megaphone></i>", title, "", h, L.length + B.length ? L.length + B.length + "건" : "");
  }
  box.addEventListener("click", function(e){
    var b = e.target.closest("[data-cdone]"); if(!b) return;
    var d = bagLoad(), id = b.dataset.cdone; d.items.forEach(function(x){ if(x.id === id) x.done = true; }); bagSave(d); render();
    TT.ui.toast("종례 바구니에서 뺐습니다.", function(){ var d2 = bagLoad(); d2.items.forEach(function(x){ if(x.id === id) x.done = false; }); bagSave(d2); render(); });
  });
  /* 금요일 오후: 이번 주 정리 — 기록 안 한 수업, 이번 주 남은 할 일, 다음 주 일정 */
  function weekly(all){
    var d = new Date(), t = ymd(d), m = d.getHours() * 60 + d.getMinutes(), mon = new Date(d); mon.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    var fri = new Date(mon); fri.setDate(mon.getDate() + 4); var nm = new Date(mon); nm.setDate(mon.getDate() + 7); var nf = new Date(mon); nf.setDate(mon.getDate() + 11);
    var J = journal(), G = TT.store.get("tt_guide_v1", null) || {}, hol = G.holidays || {}, C = TT.store.get("tt_calendar_v1", null), ev = C && Array.isArray(C.events) ? C.events : [];
    function off(ds){ return !!hol[ds] || ev.some(function(e){ return e.k === "off" && e.d === ds; }); }
    var miss = 0;
    if(J && TT.timetable.has()) for(var i = 0; i < 5; i++){
      var x = new Date(mon); x.setDate(mon.getDate() + i); var ds = ymd(x); if(ds > t || off(ds)) continue;
      TT.timetable.day(x).forEach(function(s){ if((ds < t || s.end <= m) && !(J.taught || {})[ds + "|" + s.n]) miss++; });
    }
    var left = all.filter(function(x){ return x.date <= ymd(fri); }).length, a = ymd(nm), b = ymd(nf);
    var nx = ev.filter(function(e){ return e.d >= a && e.d <= b; }).sort(function(p, q){ return p.d < q.d ? -1 : 1; });
    var nt = all.filter(function(x){ return x.date >= a && x.date <= b; }).length;
    var bg = bagLoad().items.filter(function(x){ return !x.done && x.when !== "hr" && x.date <= t; });
    var h = (bg.length ? '<div class="tdl"><button type="button" class="tdc" data-cdone="' + esc(bg[0].id) + '" title="전했어요 (지우기)">✓</button> ' + esc(bg[0].text) + (bg.length > 1 ? " <small>외 " + (bg.length - 1) + "건</small>" : "") + "</div>" : "")
      + (miss ? '<a class="tdl miss" href="apps/journal/"><i class=tti data-ic=pencil></i>이번 주 기록 안 한 수업 ' + miss + "개</a>" : (J ? '<div class="tdl ok"><i class=tti data-ic=check></i>이번 주 수업 기록 완료</div>' : hint('<a href="apps/journal/">' + TN("journal", "", "수업 기록장") + '</a>' + TP("journal", "을", "을") + ' 쓰면 이번 주 빠진 기록이 나옵니다.')))
      + '<div class="tdl"><span class="ls"><i class=tti data-ic=pencil></i>남은 할 일 <b>' + left + "건</b> · 다음 주 " + (nx.length ? "<b>" + esc(md2(nx[0].d) + " " + nx[0].t) + "</b>" + (nx.length > 1 ? " 외 " + (nx.length - 1) + "건" : "") : "학사일정 없음")
      + (nt ? " · 할 일 " + nt + "건" : "") + "</span></div>";
    if(bg.length && !miss && !J) h = h.replace(/<p class="tdx">[\s\S]*?<\/p>/, "");      // 칸이 좁으니 안내 문구는 뺌
    return card("tdTodo", "<i class=tti data-ic=calendar></i>", "주간 정리", "", h, miss ? "기록 " + miss : "");
  }
  function md2(s){ return (+s.slice(5, 7)) + "/" + (+s.slice(8)); }

  /* ── 4단계: 지금 상황 고르기 ──
     조회 전 → 수업 직전(10분)·중 → 종례(15분 전~20분 뒤) → 수업 끝(15분 안, 기록 없음) → 금요일 오후 → 빈 시간 → (그 밖: 표시 없음) */
  function mode(){
    var d = new Date(), w = d.getDay(), m = d.getHours() * 60 + d.getMinutes(), TTT = TT.timetable;
    if(w < 1 || w > 5) return null;
    var T = TTT.load(), P = T ? T.periods.map(function(p){ var a = String(p.t).split(":"); return (+a[0]) * 60 + (+a[1]); }).sort(function(a, b){ return a - b; }) : [];
    var first = P.length ? P[0] : 530, cl = closeMin(w);
    var td = ymd(d), J = journal(), today = TTT.day(d);
    var miss = J ? today.filter(function(s){ return s.end <= m && !(J.taught || {})[td + "|" + s.n]; }) : [];
    if(m >= 450 && m < first) return {id: "morning", label: "조회 전", card: "tdCheck"};
    var cur = TTT.now(), nx = TTT.next();
    if(cur || (nx && nx.start - m <= 10)) return {id: "lesson", label: cur ? "수업 중" : "곧 수업", card: "tdLesson"};
    if(m >= cl - 15 && m <= cl + 20) return {id: "close", label: m < cl ? "종례 전" : "종례", card: "tdCheck"};   // 종례가 수업 끝 알림보다 먼저
    if(miss.length && miss.some(function(s){ return m - s.end <= 15; })) return {id: "after", label: "수업 끝", card: "tdLesson"};
    if(w === 5 && m >= 780 && m <= cl + 120) return {id: "week", label: "금요일 오후", card: "tdCheck"};
    if(TTT.has() && m >= first && m < cl) return {id: "free", label: "빈 시간", card: "tdCheck", miss: miss.length};
    return null;
  }
  (function(){
    var st = document.createElement("style");
    st.textContent = "#today.f1{grid-template-columns:1.25fr 1fr}#today.f2{grid-template-columns:1fr 1.25fr}@media (max-width:760px){#today.f1,#today.f2{grid-template-columns:1fr}}"
      + ".tdy.tdf{box-shadow:0 0 0 2px var(--accent-soft,var(--t-accent-soft,#e6f0fb));background:linear-gradient(var(--accent-soft,#eef5fd),var(--card,#fff) 60%)}"
      + ".tdmode{font-size:11px;font-weight:800;color:var(--accent,var(--t-accent,#2f6fb3));background:var(--card,#fff);border:1px solid var(--accent,var(--t-accent,#2f6fb3));border-radius:999px;padding:0 7px;white-space:nowrap}"
      + ""
      + "#grid .tdRec{position:relative;outline:2px solid var(--star,#f2b705);outline-offset:-2px}"
      + "#grid a.tb.tdRec::after{content:attr(data-rec);position:absolute;top:2px;right:4px;font-size:10px;font-weight:800;color:var(--t-star-ink,#7a5a00);background:var(--star-soft,#fff3cc);border-radius:999px;padding:0 5px;line-height:1.5}"
      + "#grid a.tbs.tdRec{background:var(--star-soft,#fff3cc)}";
    document.head.appendChild(st);
  })();

  /* 이달 추천 도구: tools.js 의 months(이번 달), exam(시험 N일 전~시험 날) → 아래 도구 단추에 표시 */
  function recTools(){
    if(typeof TT_TOOLS === "undefined") return [];
    var d = new Date(), cm = d.getMonth() + 1, td = ymd(d), C = TT.store.get("tt_calendar_v1", null), ev = C && Array.isArray(C.events) ? C.events : [];
    var ex = ev.filter(function(e){ return e.k === "exam" && e.d >= td; }).map(function(e){ return dayDiff(e.d, td); }).sort(function(a, b){ return a - b; })[0];
    return TT_TOOLS.filter(function(t){ return t.ready && t.href && (typeof ttToolShown !== "function" || ttToolShown(t)) && ((t.months || []).indexOf(cm) >= 0 || (t.exam && ex != null && ex <= t.exam)); });
  }
  function markRec(){
    var g = document.getElementById("grid"); if(!g) return;
    var R = recTools(), ids = {}; R.forEach(function(t){ ids[t.href] = t; });
    Array.prototype.forEach.call(g.querySelectorAll("a.tb, a.tbs"), function(a){
      var t = ids[a.getAttribute("href")], on = !!t; if(a.classList.contains("tdRec") === on) return;
      a.classList.toggle("tdRec", on);
      if(on){ a.dataset.rec = t.exam && (t.months || []).indexOf(new Date().getMonth() + 1) < 0 ? "시험 전 추천" : "이달 추천"; a.dataset.tip0 = a.title; a.title = a.dataset.rec + " · " + a.title; }
      else if(a.dataset.tip0 != null) a.title = a.dataset.tip0;
    });
  }
  var gridEl = document.getElementById("grid");
  if(gridEl && window.MutationObserver) new MutationObserver(markRec).observe(gridEl, {childList: true});

  /* ── 5단계: 찾기·빠른 입력 (Ctrl+K, 위쪽 🔎 단추) ──
     학생 이름 → 학생 카드·학생 기록 / 도구 이름 → 열기 /
     한 줄 입력 → "종례: …" 는 종례 바구니, 날짜가 있으면 내 할 일, 학생 이름으로 시작하면 학생 기록.
     모두 이 기기 안에서만 찾고 저장합니다. */
  var DOW = "일월화수목금토";
  function addDays(d, n){ var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  /* 날짜 말 읽기 → {date:"YYYY-MM-DD", rest:"날짜 말을 뺀 글"} (없으면 date:"") */
  function parseDate(txt){
    var t0 = new Date(); t0.setHours(0, 0, 0, 0); var date = null, s = " " + txt + " ";
    function take(re, fn){ if(date) return; var m = s.match(re); if(!m) return; var r = fn(m); if(r){ date = r; s = s.replace(m[0], " "); } }
    take(/\s(오늘)(까지)?\s/, function(){ return t0; });
    take(/\s(내일)(까지)?\s/, function(){ return addDays(t0, 1); });
    take(/\s(모레)(까지)?\s/, function(){ return addDays(t0, 2); });
    take(/\s(다음\s?주|담주|이번\s?주|다다음\s?주)\s*([월화수목금토일])(요일)?(까지)?\s/, function(m){
      var mon = addDays(t0, -((t0.getDay() + 6) % 7)), wk = /다다음/.test(m[1]) ? 14 : /이번/.test(m[1]) ? 0 : 7;
      return addDays(mon, wk + (DOW.indexOf(m[2]) + 6) % 7);
    });
    take(/\s([월화수목금토일])요일(까지)?\s/, function(m){ var k = (DOW.indexOf(m[1]) - t0.getDay() + 7) % 7; return addDays(t0, k); });
    take(/\s(\d{1,2})\s?[\/.]\s?(\d{1,2})\.?(까지)?\s/, function(m){ return mkDate(+m[1], +m[2]); });
    take(/\s(\d{1,2})월\s?(\d{1,2})일(까지)?\s/, function(m){ return mkDate(+m[1], +m[2]); });
    take(/\s(\d{1,2})일(까지)?\s/, function(m){ var x = new Date(t0.getFullYear(), t0.getMonth(), +m[1]); if(x < t0) x.setMonth(x.getMonth() + 1); return x; });
    function mkDate(mo, dd){ if(mo < 1 || mo > 12 || dd < 1 || dd > 31) return null; var x = new Date(t0.getFullYear(), mo - 1, dd); if(x < addDays(t0, -60)) x.setFullYear(x.getFullYear() + 1); return x; }
    return {date: date ? ymd(date) : "", rest: s.replace(/\s+/g, " ").trim()};
  }
  function dLabel(ds){ if(!ds) return "날짜 없음"; var p = ds.split("-"), x = new Date(+p[0], p[1] - 1, +p[2]); return (+p[1]) + "/" + (+p[2]) + "(" + DOW[x.getDay()] + ")"; }
  function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  (function(){
    var st = document.createElement("style");
    st.textContent = ".tdc{border:1px solid var(--line,var(--t-line,#dde3ea));background:var(--card,#fff);border-radius:6px;font:inherit;font-size:11px;line-height:1.3;padding:0 4px;cursor:pointer;color:var(--ok,#2e7d32)}"
      + "#tdFind{border:0;border-radius:14px;padding:0;width:min(560px,94vw);box-shadow:0 18px 50px rgba(20,40,70,.28);background:var(--card,#fff);color:var(--ink,var(--t-ink,#1f2a37))}"
      + "#tdFind::backdrop{background:rgba(20,30,45,.35)}"
      + "#tdFind input{width:100%;box-sizing:border-box;border:0;border-bottom:1px solid var(--line,var(--t-line,#dde3ea));padding:14px 16px;font:inherit;font-size:17px;outline:none;background:transparent;color:inherit}"
      + "#tdFind .fl{max-height:min(52vh,420px);overflow:auto;padding:6px}"
      + "#tdFind .fr{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:9px;cursor:pointer;font-size:14.5px}"
      + "#tdFind .fr.on{background:var(--accent-soft,var(--t-accent-soft,#e6f0fb))}#tdFind .fr .ic{flex:none;width:1.5em;text-align:center}"
      + "#tdFind .fr .tx{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#tdFind .fr small{color:var(--sub,var(--t-sub,#5b6775))}"
      + "#tdFind .fr .sb{flex:none;border:1px solid var(--line,var(--t-line,#dde3ea));background:var(--card,#fff);border-radius:7px;font:inherit;font-size:12.5px;padding:2px 8px;cursor:pointer}"
      + "#tdFind .fh{font-size:11.5px;font-weight:800;color:#8a95a1;padding:6px 10px 2px}"
      + "#tdFind .ft{font-size:12px;color:#8a95a1;padding:8px 14px;border-top:1px solid var(--line,#eef1f4);line-height:1.6}#tdFind .ft b{color:var(--sub,var(--t-sub,#5b6775))}"
      + "#tdFind .bag .fr{cursor:default}";
    document.head.appendChild(st);
  })();

  var dlg = null, inp, list, rows = [], sel = 0, pasted = null;

  /* ── 16단계: 에듀파인 공문 · 쿨메신저 글을 붙여 넣으면 날짜와 할 일을 찾아 줌 ──
     공문: 접수 목록 줄(제목 · 처리기한)을 줄마다 → [공문] 할 일(마감일) → 마감 3일 전 "공문 마감" 준비됨 카드(auto.js doc-due)
     쿨메신저: 문장마다 날짜(11/20, 11월 20일, 다음 주 화요일, 내일 …)가 있으면 그 날 할 일로. 모두 이 기기 안에서만. */
  function findDates(t){
    var out = [], t0 = new Date(), Y = t0.getFullYear(), m, re;
    function push(y, mo, d, i){ if(mo < 1 || mo > 12 || d < 1 || d > 31) return; var x = new Date(y || Y, mo - 1, d); if(!y && x < addDays(t0, -60)) x.setFullYear(Y + 1); out.push({d: ymd(x), i: i}); }
    re = /(20\d{2})\s*[-.\/년]\s*(\d{1,2})\s*[-.\/월]\s*(\d{1,2})\s*일?\.?/g; while((m = re.exec(t))) push(+m[1], +m[2], +m[3], m.index);
    var t2 = t.replace(/(20\d{2})\s*[-.\/년]\s*(\d{1,2})\s*[-.\/월]\s*(\d{1,2})\s*일?\.?/g, function(x){ return x.replace(/\d/g, "#"); });
    re = /(^|[^\d#:])(\d{1,2})\s*월\s*(\d{1,2})\s*일/g; while((m = re.exec(t2))) push(0, +m[2], +m[3], m.index);
    re = /(^|[^\d#:.])(\d{1,2})\s*[\/.]\s*(\d{1,2})(?![\d:])\.?\s*(\([월화수목금토일]\))?/g; while((m = re.exec(t2))){ if(+m[2] <= 12) push(0, +m[2], +m[3], m.index); }
    if(!out.length){ var pd = parseDate(t.replace(/[,.!?]/g, " ")); if(pd.date) out.push({d: pd.date, i: 0}); }
    return out;
  }
  function cleanTitle(t){
    return t.replace(/(20\d{2})\s*[-.\/년]\s*\d{1,2}\s*[-.\/월]\s*\d{1,2}\s*일?\.?/g, " ").replace(/\d{1,2}\s*월\s*\d{1,2}\s*일\s*(\([월화수목금토일]\))?/g, " ").replace(/(^|\s)\d{1,2}\s*[\/.]\s*\d{1,2}\.?\s*(\([월화수목금토일]\))?/g, " ")
      .replace(/[가-힣A-Za-z]+-\d{3,}/g, " ").replace(/(처리\s*)?기한|마감\s*:?|접수\s*:?/g, " ").replace(/^[\s\-*·•※▶■□○●>]+/, "").replace(/\s{2,}/g, " ").trim().slice(0, 70);
  }
  function scanPaste(text){
    text = String(text).replace(/\r/g, "");
    var doc = /에듀파인|문서\s*번호|처리\s*기한|접수|기안|[가-힣]+-\d{3,}/.test(text) || text.split("\n").filter(function(l){ return l.split("\t").length >= 3; }).length >= 2;
    var td = ymd(new Date()), out = [], seen = {};
    var parts = doc ? text.split("\n") : text.split(/\n|(?<=[.!?])\s+|(?<=다\.)/);
    var subj = doc ? "" : cleanTitle((text.split("\n").filter(function(l){ return l.trim() && !findDates(l).length; })[0] || "").replace(/^\s*\[[^\]]*\]\s*/, "")).replace(/\s*안내\s*$/, "");
    parts.forEach(function(line){
      line = line.trim(); if(line.length < 4) return;
      var ds = findDates(line); if(!ds.length) return;
      var fut = ds.filter(function(x){ return x.d >= td; }).sort(function(a, b){ return a.d < b.d ? -1 : 1; });
      var dd = /기한|마감|까지/.test(line) ? (fut.length ? fut[fut.length - 1].d : ds[ds.length - 1].d) : (fut[0] || ds[0]).d;
      if(dd < ymd(addDays(new Date(), -1))) return;
      var title = doc ? cleanTitle(line.split("\t").sort(function(a, b){ return b.trim().length - a.trim().length; })[0] || line) : cleanTitle(line);
      var tm = /(\d{1,2}:\d{2})/.exec(line); if(tm && title.indexOf(tm[1]) < 0) title += " " + tm[1];
      title = title.replace(/^(까지|부터|에|은|는)\s*/, "").replace(/[.。]\s*$/, "").replace(/\s*(해\s*)?주시기\s*바랍니다$|\s*해\s*주세요$|\s*바랍니다$/, "");
      if(subj && title.indexOf(subj) < 0 && title.length < 40) title = title + " · " + subj;
      if(!title || seen[title + dd]) return; seen[title + dd] = 1;
      out.push({text: (doc ? "[공문] " : "") + title, date: dd, src: doc ? "공문" : "쿨메신저"});
    });
    return {doc: doc, items: out.slice(0, 12)};
  }
  function addMany(L){
    var M = TT.store.get("tt_mytodo_v1", null); M = M && Array.isArray(M.items) ? M : {items: []};
    L.forEach(function(x){ M.items.push({id: uid(), text: x.text.slice(0, 120), date: x.date, done: false, created: Date.now(), src: x.src}); });
    TT.store.set("tt_mytodo_v1", M); pasted = null;
    closeFind(); window.dispatchEvent(new CustomEvent("tt-mytodo-change", {detail: "paste"})); render();
    TT.ui.toast("📝 내 할 일에 " + L.length + "건 넣었습니다" + (L.some(function(x){ return x.src === "공문"; }) ? " · 공문은 마감 3일 전 '준비됨'으로 다시 알려 드려요." : "."));
  }
  function pasteRows(){
    var P = pasted, R = [{h: "붙여 넣은 " + (P.doc ? "공문" : "글") + "에서 찾은 할 일 " + P.items.length + "건"}];
    if(!P.items.length) return [{h: "붙여 넣은 글에서 날짜가 있는 할 일을 찾지 못했습니다"}];
    if(P.items.length > 1) R.push({ic: "✅", tx: "<b>모두 내 할 일에 넣기</b>", sub: P.items.length + "건", go: function(){ addMany(P.items); }});
    P.items.forEach(function(x){ R.push({ic: x.src === "공문" ? "🏛️" : "💬", tx: esc(x.text), sub: dLabel(x.date), go: function(){ addMany([x]); }}); });
    return R;
  }
  function students(){
    var out = []; try{ TT.roster.classes().forEach(function(c){ (c.students || []).forEach(function(s){ if(s.name) out.push({c: c, s: s}); }); }); }catch(e){}
    var h = TT.roster.home(); if(h) out.sort(function(a, b){ return (b.c.id === h.id) - (a.c.id === h.id); });
    return out;
  }
  /* 입력에 맞는 줄 만들기: [{h:머리글} | {ic, tx, sub, go:fn, btns:[[이름, fn]]}] */
  /* v2.153 설정 항목 찾기 — '글꼴'·'백업'·'나이스'처럼 적으면 결과 맨 위에 '설정'으로 나와 누르면 설정 화면의 그 칸으로 (shared/setpage.js goto) */
  var SETK = [
    ["hv", "첫 화면 보기", "화면과 쌤비", "오늘 한 해 홈 보기 방식 브리핑"], ["theme", "테마 색", "화면과 쌤비", "색 색깔 봄 여름 가을 겨울 계절 꾸미기"],
    ["font", "글꼴", "화면과 쌤비", "글씨 폰트 서체 글자 모양 꾸미기"], ["size", "글자 크기", "화면과 쌤비", "글씨 크기 크게 작게 확대"],
    ["cards", "홈에 보일 카드", "화면과 쌤비", "홈 카드 급식 날씨 메모 우리 반"], ["joy", "쌤비 재미 요소", "화면과 쌤비", "도장 소품 한마디 재미 끄기"],
    ["hid", "숨은 정보 말풍선", "화면과 쌤비", "말풍선 숨은 정보 끄기"], ["hiddenx", "치운 것 다시 보이기", "화면과 쌤비", "치운 덜어내기 숨긴 복원"],
    ["name", "학교 이름", "나와 우리 학교", "학교 이름 제목"], ["teacher", "선생님 이름", "나와 우리 학교", "내 이름 담임 이름 서명"],
    ["role", "맡은 일 (담임·교과만)", "나와 우리 학교", "담임 교과 교과만 우리 반 숨김"], ["pack", "교과 칸", "나와 우리 학교", "교과 팩 과목 수학 국어 내 교과"],
    ["neis", "나이스 인증키", "나와 우리 학교", "나이스 급식 인증 키 교체 시간표 학교 찾기"], ["board", "학교 업무판 연결", "나와 우리 학교", "업무판 주소 비밀번호 비번 초대 링크"],
    ["setup", "학교 세팅 받기·로고", "나와 우리 학교", "학기초 세팅 로고 명렬 학사일정"], ["close", "종례 시각", "나와 우리 학교", "종례 시간 종례 안내문 하교"],
    ["auto", "자동 준비", "쌤비가 미리 챙겨요", "자동 준비 미리 종례 안내문 미제출 공문 결석신고서 지각 상담 시험 켜기 끄기"], ["talk", "쌤비 이야기 종류", "쌤비가 미리 챙겨요", "쌤비 이야기 말풍선 응원 꿀팁 교육 소식 기념일"],
    ["backup", "백업 · 불러오기", "안전·기기", "백업 저장 불러오기 복원 파일 새 기기"], ["abk", "자동 백업", "안전·기기", "자동 백업 폴더 매일"],
    ["vault", "기기 연결", "안전·기기", "기기 연결 동기화 보관함 교무실 휴대폰 전자칠판"], ["install", "앱 설치·자동 열기", "안전·기기", "앱 설치 바탕화면 아이콘 자동 열기 시작프로그램"],
    ["ai", "내 AI 연결", "안전·기기", "내 AI 키 제미나이 gemini 문서 도우미"], ["news", "학교 소식 보내기", "안전·기기", "학교 소식 쌤비 말풍선 모든 선생님"],
    ["keys", "단축키 안내", "도움·관리", "단축키 키보드 알트"], ["newyear", "새 학년 시작", "도움·관리", "새 학년 학년말 정리 초기화"]
  ];
  function setRows(qq){
    var words = qq.toLowerCase().split(/\s+/).filter(Boolean); if(!words.length || qq.length < 2) return [];
    var SY = {"글씨": "글꼴", "비번": "비밀번호", "암호": "비밀번호", "저장": "백업"}; words = words.map(function(w){ return SY[w] || w; });
    return SETK.filter(function(x){ var hay = (x[1] + " " + x[3]).toLowerCase(); return words.every(function(w){ return hay.indexOf(w) >= 0 || (SY[w] && hay.indexOf(SY[w]) >= 0); }); }).slice(0, 4).map(function(x){
      return {ic: "⚙️", tx: esc(x[1]), sub: "설정 · " + x[2], go: function(){
        closeFind(); try{ sessionStorage.setItem("stp_go", x[0]); }catch(e){}
        if(window.TT_SETPAGE && TT_SETPAGE.on()){ if(document.querySelector(".stpRoot")){ TT_SETPAGE.goto(x[0]); try{ sessionStorage.removeItem("stp_go"); }catch(e){} } }
        else if(/\/apps\//.test(location.pathname)) location.href = (TT.BASE || "./") + "index.html#settings"; else location.hash = "#settings"; }};
    });
  }
  function build(q){
    if(pasted) return pasteRows();
    var R = [], qq = q.trim(), low = qq.toLowerCase(); if(!qq) return bagRows();
    var act = [], m0 = qq.match(/^종례\s*[:：]?\s*(.+)$/), mh = !m0 && qq.match(/^조회\s*[:：]\s*(.+)$/), m1 = !m0 && !mh && qq.match(/^할\s*일\s*[:：]\s*(.+)$/), m2 = !m0 && !mh && !m1 && qq.match(/^소식\s*[:：]\s*(.*)$/);
    if(mh){                                                            // v2.179 "조회: …" → 조회 전달사항
      var pdh = parseDate(mh[1]), ddh = pdh.date || hrDay();
      act.push({kd: "bag", ic: "📣", tx: "조회 전달사항에 넣기 · <b>" + esc(pdh.rest || mh[1]) + "</b>", sub: dLabel(ddh) + " 조회", go: function(){ addBag(pdh.rest || mh[1], ddh, "hr"); }});
      m0 = mh;
    }else if(m2){                                                            // v2.13 "소식: …" → 모든 선생님 쌤비에게 학교 소식
      act.push({ic: "📢", tx: "학교 소식 보내기 · <b>" + esc(m2[1] || "…") + "</b>", sub: "모든 선생님 쌤비 말풍선에", go: function(){ closeFind(); if(window.TT_TALK) TT_TALK.open("send", m2[1]); }});
      m0 = m2;
    }else if(m1){                                                            // 개편 9단계: "할 일: …" → 내 할 일
      var pd1 = parseDate(m1[1]);
      act.push({kd: "todo", ic: "✅", tx: "내 할 일에 넣기 · <b>" + esc(pd1.rest || m1[1]) + "</b>", sub: dLabel(pd1.date), go: function(){ addTodo(pd1.rest || m1[1], pd1.date); }});
      m0 = m1;                                                         // 아래 찾기는 건너뜀
    }else if(m0){
      var pd0 = parseDate(m0[1]), dd = pd0.date || closeDay();
      act.push({kd: "bag", ic: "📣", tx: "종례 바구니에 넣기 · <b>" + esc(pd0.rest || m0[1]) + "</b>", sub: dLabel(dd) + " 종례", go: function(){ addBag(pd0.rest || m0[1], dd); }});
    }else{
      var pd = parseDate(qq), first = qq.split(/\s+/)[0], ST = students();
      var who = ST.filter(function(x){ return x.s.name === first; })[0];
      if(qq.length >= 2){
        var todo = {kd: "todo", ic: "✅", tx: "내 할 일에 넣기 · <b>" + esc(pd.rest || qq) + "</b>", sub: dLabel(pd.date), go: function(){ addTodo(pd.rest || qq, pd.date); }};
        var rec = who && qq.length > first.length ? {ic: "✍️", tx: "학생 기록 · <b>" + esc(who.s.name) + "</b> " + esc(qq.slice(first.length).trim()), sub: esc(who.c.name),
          go: function(){ closeFind(); TT.notes.quick({cls: who.c.id, nos: [who.s.no], text: qq.slice(first.length).trim(), src: "첫 화면 빠른 입력"}); }} : null;
        if(rec && !pd.date) act.push(rec, todo); else { act.push(todo); if(rec) act.push(rec); }
        act.push({kd: "bag", ic: "📣", tx: "종례 바구니에 넣기 · <b>" + esc(pd.rest || qq) + "</b>", sub: dLabel(pd.date || closeDay()) + " 종례", go: function(){ addBag(pd.rest || qq, pd.date || closeDay()); }});
      }
    }
    var T = m0 ? [] : (typeof TT_TOOLS === "undefined" ? [] : TT_TOOLS).filter(function(t){
      return t.ready && t.href && (typeof ttToolShown !== "function" || ttToolShown(t)) && (t.name + " " + t.short + " " + (t.old || "") + " " + (t.aka || "") + " " + t.desc + " " + t.id).toLowerCase().indexOf(low) >= 0; }).slice(0, 5)
      .map(function(t){ return {ic: (window.ttIconHtml ? ttIconHtml(t, 16) : ""), tx: esc(t.name), sub: "도구", go: function(){ if(TT.noteTool) TT.noteTool(t.id); location.href = t.href; }}; });
    if(!m0 && typeof TTFill !== "undefined") T = T.concat(TTFill.all().filter(function(t){ return (t.n + " " + t.id).toLowerCase().indexOf(low) >= 0; }).slice(0, 3)   // 17단계: 문서 틀 바로 열기
      .map(function(t){ return {ic: t.ic || "📄", tx: esc(t.n) + " <small>자동 채움</small>", sub: "문서 틀", go: function(){ location.href = t.kind === "link" ? "apps/tardy/?tab=report" : "apps/ai/?f=" + encodeURIComponent(t.id); }}; }));
    var S = m0 ? [] : students().filter(function(x){ return x.s.name.indexOf(qq) >= 0 || (qq.length >= 3 && qq.indexOf(x.s.name + " ") === 0); }).slice(0, 6)
      .map(function(x){ return {ic: "🧑‍🎓", tx: "<b>" + esc(x.s.name) + "</b> <small>" + esc(x.c.name) + " " + esc(x.s.no) + "번</small>", go: function(){ closeFind(); openStudent(x.c, x.s); },
        btns: [["학생 카드", function(){ closeFind(); openStudent(x.c, x.s); }], ["✍️ 기록", function(){ closeFind(); TT.notes.quick({cls: x.c.id, nos: [x.s.no], src: "첫 화면 찾기"}); }]].concat(hrPhoneBtn(x))}; });
    /* 개편 9단계: 내선번호(학교 업무판 '내선번호' 시트, 이 기기에 하루 기억) · 학교 자료실 파일(이름·본문, 업무판으로 찾기) */
    var LD = window.TT_LIBD, E = [], D = [];
    if(!m0 && LD){
      var EX = LD.extCached();
      if(!EX.length && LD.connected() && !extTried){ extTried = true; LD.ext().then(function(){ if(dlg && dlg.open) draw(); window.dispatchEvent(new Event("tt-find-update")); }, function(){}); }
      E = EX.filter(function(x){ return (x.n + " " + x.d + " " + x.m).toLowerCase().indexOf(low) >= 0 || x.t === qq; }).slice(0, 5)
        .map(function(x){ return {ic: "📞", tx: "<b>" + esc(x.t) + "</b> " + esc(x.n) + " <small>" + esc(x.d) + "</small>", sub: "내선번호 · Enter 복사", go: function(){ copyText(x.t); TT.ui.toast("📞 " + x.n + " " + x.t + " — 번호를 복사했어요"); }}; });
      if(LD.connected() && qq.length >= 2){
        if(docQ !== qq){ docQ = qq; docHits = null; clearTimeout(docT); docT = setTimeout(function(){ var q0 = qq; LD.search(q0).then(function(H){ if(docQ !== q0) return; docHits = H; if(dlg && dlg.open) draw(); window.dispatchEvent(new Event("tt-find-update")); }, function(){ if(docQ === q0){ docHits = []; } }); }, 450); }
        D = (docHits || []).slice(0, 5).map(function(x){
          var btns = []; if(x.view) btns.push(["바로 보기", function(){ LD.view(x.view); }]); btns.push(["내려받기", function(){ LD.down(x.orig || x.id); }]);
          return {ic: "🗂️", tx: esc(x.name), sub: esc(x.cat) + (x.match === "내용" ? " · 본문" : ""), go: function(){ if(x.view) LD.view(x.view); else LD.down(x.orig || x.id); }, btns: btns};
        });
        if(!docHits) D = [{ic: "⏳", tx: "학교 자료실에서 찾는 중…", sub: "", go: function(){}}];
      }
    }
    /* v2.52 🔐 금고: 내용은 찾지 않고(잠겨 있음) 금고에서 찾을 수 있다는 줄만 — 교실 기기에서는 없음 */
    var K = (!m0 && !(TT.classroom || (function(){ try{ return localStorage.getItem("ttv_device") === "classroom"; }catch(e){ return false; } })()) && /비밀번호|비번|아이디|계정|와이파이|wi-?fi|와파|금고|프린터|복합기|출입|도어락|로그인|공유기/i.test(qq))
      ? [{ic: "🔐", tx: "학교 금고에서 찾기 · <b>" + esc(qq) + "</b>", sub: "공용 계정 · 보안 안내 (금고 문구로 열어요)", go: function(){ closeFind(); location.href = (TT.BASE || "./") + "apps/school/?tab=safe&q=" + encodeURIComponent(qq); }}] : [];
    /* v2.92 📇 교직원 휴대폰은 연락처 칸에서 (내용은 찾지 않음) */
    if(!m0 && !(TT.classroom || (function(){ try{ return localStorage.getItem("ttv_device") === "classroom"; }catch(e){ return false; } })()) && /연락처|휴대폰|핸드폰|폰번호/.test(qq))
      K.push({ic: "📇", tx: "연락처에서 열기 · <b>" + esc(qq) + "</b>", sub: "교직원 휴대폰 (금고 문구로 열어요)", go: function(){ closeFind(); location.href = (TT.BASE || "./") + "apps/school/?tab=ext&sub=staff"; }});
    var BR = !m0 && window.TT_BRIEF && !TT.classroom && /브리핑|텔레그램/.test(qq) ? [{ic: "🔔", tx: "브리핑 알림 설정", sub: "출근·퇴근 쌤비 브리핑 (텔레그램)", go: function(){ closeFind(); TT_BRIEF.open(); }}] : [];
    var actFirst = m0 || parseDate(qq).date || (!T.length && !S.length && !E.length && !(docHits || []).length) || /\s/.test(qq);   // 띄어 쓴 한 줄은 입력으로 먼저
    /* v2.56 📅 학사일정 · 🕘 선생님 시간표도 찾기 (이 기기에 있는 자료만) */
    var CE = [], TW = [];
    if(!m0 && qq.length >= 2){
      try{ var td0 = ymd(new Date()), q0 = qq.replace(/\s/g, "");   // v2.61 기간으로 묶은 일정 · 띄어쓰기 달라도 찾음
        CE = TT.cal.list().filter(function(e){ return String(e.t || "").replace(/\s/g, "").indexOf(q0) >= 0; }).sort(function(a, b){ return (a.to < td0) - (b.to < td0) || (a.d < b.d ? -1 : 1); }).slice(0, 4)
          .map(function(e){ return {ic: "📅", tx: esc(e.t), sub: TT.cal.when(e, {today: td0}), go: function(){ closeFind(); if(window.TT_MOB) TT_MOB.open("cal"); }}; }); }catch(x){}
      try{ var A0 = TT.store.get("tt_alltt_v1", null);
        TW = ((A0 && A0.teachers) || []).filter(function(t){ return t.name && String(t.name).indexOf(qq) >= 0; }).slice(0, 3)
          .map(function(t){ return {ic: "🕘", tx: esc(t.name) + " 선생님 시간표", sub: "오늘 수업 · 빈 시간", go: function(){ closeFind(); if(window.TT_MOB) TT_MOB.open("tt", t.name); }}; }); }catch(x){}
    }
    if((CE.length || TW.length) && !m0 && !parseDate(qq).date) actFirst = false;   // 찾은 정보가 있으면 정보 먼저
    /* v2.64 📘 설명서 쪽도 찾기 (apps/guide/pages.js · 처음 찾을 때 한 번 불러옴) — 누르면 그 쪽이 바로 열림 */
    var G = [];
    if(!m0 && qq.length >= 2){
      if(window.TT_MAN_FIND) G = TT_MAN_FIND(qq, 3).map(function(x){ return {ic: x.ic, tx: esc(x.t), sub: esc(x.sub), go: function(){ closeFind(); location.href = (TT.BASE || "./") + x.href; }}; });
      else if(!manTried){ manTried = true; var sc = document.createElement("script"); sc.src = (TT.BASE || "./") + "apps/guide/pages.js?v=" + (TT.VERSION || ""); sc.onload = function(){ if(dlg && dlg.open) draw(); window.dispatchEvent(new Event("tt-find-update")); }; document.head.appendChild(sc); }
    }
    /* v2.249 "수학과 회의 다음 주" → 회의 시간 찾기를 참석자·주까지 골라 열기 */
    var MT = [], mtT = !m0 && typeof ttTool === "function" ? ttTool("meeting") : null;
    if(mtT && /회의|협의회/.test(qq) && !/회의\s*록|회의\s*기록|\d\s?시/.test(qq)){
      var mtW = /다다음\s?주/.test(qq) ? "다다음 주" : /다음\s?주|담주/.test(qq) ? "다음 주" : "이번 주";
      MT = [{ic: (window.ttIconHtml ? ttIconHtml(mtT, 16) : ""), tx: "회의 시간 찾기 · <b>" + esc(qq) + "</b>", sub: "모두 비는 교시 · " + mtW, go: function(){ if(TT.noteTool) TT.noteTool("meeting"); closeFind(); location.href = (TT.BASE || "./") + "apps/meeting/?q=" + encodeURIComponent(qq); }}];
    }
    function grp(h, L){ if(L.length){ R.push({h: h}); R = R.concat(L); } }
    grp("회의 시간", MT);
    if(actFirst) grp("입력", act);
    grp("설정", (!m0 && !TT.classroom) ? setRows(qq) : []); grp("알림", BR); grp("내선번호", E); grp("선생님", TW); grp("학사일정", CE); grp("금고 · 연락처", K); grp("학생", S); grp("도구", T); grp("설명서", G); grp("학교 자료실", D);
    if(!actFirst) grp("입력", act);
    return R;
  }
  var extTried = false, docQ = "", docHits = null, docT = 0, manTried = false;
  function copyText(t){ try{ navigator.clipboard.writeText(t); }catch(e){} }
  function bagRows(){
    var t = ymd(new Date()), B = bagLoad().items.filter(function(x){ return !x.done; }).sort(function(a, b){ return a.date < b.date ? -1 : 1; });
    if(!B.length) return [];
    return [{h: "종례 바구니"}].concat(B.map(function(x){
      return {ic: x.date < t ? "⏰" : "📣", tx: esc(x.text), sub: dLabel(x.date), bag: 1, btns: [["✓ 전함", function(){ var d = bagLoad(); d.items.forEach(function(y){ if(y.id === x.id) y.done = true; }); bagSave(d); render(); draw(); }]]};
    }));
  }
  function addBag(text, date, when){                                  // when: "hr" 조회 · "end" 종례(기본) · "both" 둘 다
    text = String(text).trim().slice(0, 120); if(!text) return;
    var it = {id: uid(), text: text, date: date, done: false}; if(when === "hr" || when === "both") it.when = when;
    var d = bagLoad(); d.items.push(it); bagSave(d);
    closeFind(); render(); window.dispatchEvent(new Event("tt-home-change")); TT.ui.toast("📣 " + dLabel(date) + (when === "hr" ? " 조회" : when === "both" ? " 조회·종례" : " 종례") + " 전달사항에 넣었습니다.");
  }
  function addTodo(text, date){
    text = String(text).trim().slice(0, 120); if(!text) return;
    var M = TT.store.get("tt_mytodo_v1", null); M = M && Array.isArray(M.items) ? M : {items: []};
    M.items.push({id: uid(), text: text, date: date || "", done: false, created: Date.now()}); TT.store.set("tt_mytodo_v1", M);
    closeFind(); window.dispatchEvent(new CustomEvent("tt-mytodo-change", {detail: "find"}));
    TT.ui.toast("내 할 일에 넣었습니다 · " + dLabel(date));
  }
  function draw(){
    rows = build(inp.value); var pick = rows.filter(function(r){ return !r.h && !r.bag; });
    if(sel >= pick.length) sel = 0;
    var i = -1;
    list.innerHTML = rows.length ? rows.map(function(r, k){
      if(r.h) return '<div class="fh">' + r.h + "</div>";
      var on = !r.bag && ++i === sel;
      return '<div class="fr' + (on ? " on" : "") + '" data-i="' + k + '"><span class="ic">' + r.ic + '</span><span class="tx">' + r.tx + (r.sub ? " <small>· " + r.sub + "</small>" : "") + "</span>"
        + (r.btns || []).map(function(b, j){ return '<button type="button" class="sb" data-b="' + j + '">' + b[0] + "</button>"; }).join("") + "</div>";
    }).join("") : '<div class="fh">' + (inp.value.trim() ? "맞는 것이 없습니다" : "종례 바구니가 비어 있습니다") + "</div>";
    var on = list.querySelector(".fr.on"); if(on) on.scrollIntoView({block: "nearest"});
  }
  function openFind(q0){
    if(!dlg){
      dlg = document.createElement("dialog"); dlg.id = "tdFind";
      dlg.innerHTML = '<input type="text" placeholder="학생·도구·내선번호·자료 찾기, 또는 한 줄 입력 (종례: … / 할 일: …)" autocomplete="off" spellcheck="false" aria-label="찾기·빠른 입력">'
        + '<div class="fl"></div><div class="ft"><b>↑↓</b> 고르기 · <b>Enter</b> 실행 · <b>Esc</b> 닫기<br>'
        + '학생 → 학생 카드 · 도구 · 내선번호 · 학교 자료실 파일을 함께 찾음 · <b>종례:</b> → 종례 바구니 · <b>할 일:</b> 또는 날짜(내일·다음주 화·11/20) → 내 할 일 · 학생 이름으로 시작 → 학생 기록 · 공문·쿨메신저 글 붙여 넣기 → 할 일 찾기 · 학생 자료는 이 기기 안에서만</div>';
      document.body.appendChild(dlg);
      inp = dlg.querySelector("input"); list = dlg.querySelector(".fl");
      inp.addEventListener("input", function(){ pasted = null; sel = 0; draw(); });
      inp.addEventListener("paste", function(e){                     // 16단계: 여러 줄·긴 글은 할 일 찾기로
        var t = e.clipboardData && e.clipboardData.getData("text/plain"); if(!t || (t.indexOf("\n") < 0 && t.length < 60)) return;
        e.preventDefault(); pasted = scanPaste(t); inp.value = ""; inp.placeholder = "붙여 넣은 글 · 아래에서 고르세요 (글자를 치면 취소)"; sel = 0; draw();
      });
      inp.addEventListener("keydown", function(e){
        var pick = rows.filter(function(r){ return !r.h && !r.bag; });
        if(e.key === "ArrowDown"){ e.preventDefault(); sel = (sel + 1) % Math.max(1, pick.length); draw(); }
        else if(e.key === "ArrowUp"){ e.preventDefault(); sel = (sel - 1 + pick.length) % Math.max(1, pick.length); draw(); }
        else if(e.key === "Enter" && !e.isComposing){ e.preventDefault(); if(pick[sel]) pick[sel].go(); }
      });
      list.addEventListener("click", function(e){
        var fr = e.target.closest(".fr"); if(!fr) return; var r = rows[+fr.dataset.i]; if(!r) return;
        var b = e.target.closest("[data-b]"); if(b){ r.btns[+b.dataset.b][1](); return; }
        if(r.go) r.go();
      });
      dlg.addEventListener("click", function(e){ if(e.target === dlg) closeFind(); });
    }
    inp.value = typeof q0 === "string" ? q0 : ""; pasted = null; inp.placeholder = "학생·도구·내선번호·자료 찾기, 또는 한 줄 입력 (종례: … / 할 일: …)"; sel = 0; draw();
    if(!dlg.open) dlg.showModal(); inp.focus();
  }
  function closeFind(){ if(dlg && dlg.open) dlg.close(); }
  document.addEventListener("keydown", function(e){
    if((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === "k" || e.key === "K" || e.code === "KeyK")){ e.preventDefault(); if(dlg && dlg.open) closeFind(); else openFind(); }
  });
  var fBtn = document.getElementById("qFind");
  if(fBtn){ fBtn.hidden = false; fBtn.onclick = openFind; }
  window.TT_FIND = {open: openFind, parseDate: parseDate, rows: function(q){ pasted = null; return build(String(q || "")); }};   // rows: v2.2 쌤비 홈 검색창이 결과를 창 없이 그대로 보여 줄 때

  function render(){
    var md = null; try{ md = mode(); }catch(err){}
    var ie = document.getElementById("tdInp"), kv = keepInp || (ie ? {v: ie.value, focus: document.activeElement === ie} : null); keepInp = null;   // 적던 글 지키기 (1분마다 다시 그림)
    box.innerHTML = lesson() + check(md);
    if(kv){ var ie2 = document.getElementById("tdInp"); if(ie2){ ie2.value = kv.v; if(kv.focus) ie2.focus(); } }
    box.classList.remove("f1", "f2", "f3");
    if(md){
      var c = document.getElementById(md.card);
      if(c){ c.classList.add("tdf"); box.classList.add(md.card === "tdLesson" ? "f1" : "f2");
        var hd = c.querySelector(".tdh"), chip = document.createElement("span"); chip.className = "tdmode"; chip.textContent = "지금 · " + md.label;
        var a = hd.firstChild; hd.insertBefore(chip, a ? a.nextSibling : null); }
    }
    markRec();
    window.dispatchEvent(new Event("tt-today-render"));               // 다음 단계 기능이 이 신호로 칸을 채움
  }
  /* ── 개편 6단계: 메뉴 화면의 '지금' 카드 + 도구 타일의 상태 한 줄 ── */
  function attToday(){                                                 // 우리 반 오늘 출결 {abs, late, n} 또는 null
    var home = TT.roster.home(), G = TT.store.get("tt_guide_v1", null); if(!home) return null;
    var T = G && G.att ? G.att[ymd(new Date())] || {} : {}, a = 0, l = 0;
    Object.keys(T).forEach(function(no){ var r = T[no]; if(!r) return; if(r.t === "A") a++; else if(r.t) l++; });
    return {abs: a, late: l, n: (home.students || []).length, name: home.name};
  }
  function bagNow(){ var cd = closeDay(); return bagLoad().items.filter(function(x){ return !x.done && x.when !== "hr" && x.date <= cd; }); }
  function menuNow(id){
    var h = "", d = new Date(), t = ymd(d);
    if(id === "class") return lesson("mnLesson");
    if(id === "homeroom"){
      var A = attToday(), B = bagNow();
      h += '<div class="mng"><div class="mnc"><div class="mnk"><i class=tti data-ic=compass></i>오늘 출결</div>' + (A ? '<div class="mnv"><b>' + esc(A.name) + "</b> " + A.n + "명 · 결석 <b>" + A.abs + "</b> · 지각·조퇴 <b>" + A.late + '</b></div><a class="tbtn" href="apps/tardy/">출결 적기 →</a>'
        : '<div class="mnv ls">' + (typeof ttIsSubjectOnly === "function" && ttIsSubjectOnly() ? "교과만 맡은 설정입니다." : "명렬표에서 ★로 우리 반을 지정하면 나옵니다.") + '</div><a class="tbtn" href="apps/roster/">명렬표 →</a>') + "</div>"
        + '<div class="mnc"><div class="mnk"><i class=tti data-ic=megaphone></i>종례 때 전할 말 <small>' + dLabel(closeDay()) + "</small></div>"
        + (B.length ? '<div class="mnl">' + B.slice(0, 4).map(function(x){ return '<div class="ti">' + tag("close") + '<span class="tx">' + esc(x.text) + '</span><button type="button" class="ck" data-cdone="' + esc(x.id) + '" title="전했어요">✓</button></div>'; }).join("") + (B.length > 4 ? '<div class="tdm">+' + (B.length - 4) + "건 더</div>" : "") + "</div>" : '<div class="mnv ls">아직 없습니다.</div>')
        + '<form class="tdin mnbag" autocomplete="off"><input maxlength="120" placeholder="종례 때 전할 말 적고 Enter" aria-label="종례 때 전할 말"><button type="submit">＋</button></form></div></div>';
      return card("mnHome", "<i class=tti data-ic=sprout></i>", "오늘 우리 반", "", h);
    }
    if(id === "student"){
      h += '<div class="mnc"><div class="mnk"><i class=tti data-ic=search></i>학생 이름으로 찾기 → 학생 카드</div><input class="mnstu" type="search" placeholder="학생 이름 (두 글자부터)" aria-label="학생 이름" autocomplete="off"><div class="mnres"></div></div>';
      var cm = d.getMonth() + 1;
      if([6, 7, 11, 12].indexOf(cm) >= 0) h += '<div class="mnv"><span class="ls">생기부 시기 ·</span> <button type="button" class="tbtn sm" data-libq="기재요령"><i class=tti data-ic=doc></i>생활기록부 기재요령 찾기</button></div>';
      return card("mnStu", "<i class=tti data-ic=group></i>", "학생 찾기", "", h);
    }
    if(id === "school"){
      var C = TT.store.get("tt_board_cache_v1", null), its = C && C.data && Array.isArray(C.data.items) ? C.data.items : [], mon = new Date(d); mon.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      var MY = (TT.store.get("tt_mytodo_v1", null) || {}).items || [], Cal = TT.cal.days();   // v2.61 같은 날 중복 없이
      h += '<div class="mnweek">';
      for(var i = 0; i < 5; i++){
        var x = new Date(mon); x.setDate(mon.getDate() + i); var k = ymd(x);
        var n = its.filter(function(y){ return y.type === "item" && y.date === k; }).length, m2 = MY.filter(function(y){ return !y.done && y.date === k; }).length + Cal.filter(function(e){ return e.d === k; }).length;
        h += '<div class="mwd' + (k === t ? " today" : "") + (k < t ? " past" : "") + '"><b>' + "일월화수목금토".charAt(x.getDay()) + " " + x.getDate() + "</b><span>업무 " + n + "</span><span>내 일정 " + m2 + "</span></div>";
      }
      h += "</div>";
      var due = MY.filter(function(y){ return !y.done && y.date && y.date >= t; }).map(function(y){ return {d: y.date, t: y.text, ic: "📝"}; })
        .concat(Cal.filter(function(e){ return e.d >= t; }).map(function(e){ return {d: e.d, t: e.t, ic: "📌"}; })).sort(function(a, b){ return a.d < b.d ? -1 : 1; }).slice(0, 3);
      h += '<div class="mnv"><span class="ls">마감·일정</span> ' + (due.length ? due.map(function(y){ return y.ic + " " + esc(y.t) + ' <small class="ls">' + dLabel(y.d) + "</small>"; }).join(" · ") : '<span class="ls">없음</span>') + "</div>";
      var B0 = TT.store.get("tt_board_v1", null) || {};
      if(!B0.url) h += '<div class="mnv ls">학교 업무판을 연결하면 이번 주 업무가 나옵니다. <button type="button" class="tbtn sm" data-board="1">업무판 연결</button></div>';
      return card("mnSchool", "<i class=tti data-ic=school></i>", "이번 주 업무판 · 마감", B0.url || "", h);
    }
    return "";
  }
  /* 도구 타일 상태 한 줄 — 이 기기의 실제 자료로 (없으면 '처음 쓰기' 안내) */
  function status(id){
    var g = function(k){ return TT.store.get(k, null); }, t = ymd(new Date()), TTT = TT.timetable, U = (((g("tt_ui_v1") || {}).tools || {}).use || {})[id];
    var used = U && U.t ? (U.t === t ? "오늘 씀" : dayDiff(t, U.t) + "일 전 씀") : "";
    try{
      switch(id){
        case "timetable": if(!TTT.has()) return "⚠ 시간표를 넣어 주세요"; var tl = TTT.day(new Date()).length; return "오늘 " + tl + "시간 · 주 " + Object.keys(TTT.load().slots).length + "시간";
        case "journal": var J = journal(); if(!J) return "차시 목록을 넣고 시작"; var td2 = TTT.day(new Date()), m = new Date().getHours() * 60 + new Date().getMinutes(), done = td2.filter(function(s){ return (J.taught || {})[t + "|" + s.n]; }).length, past = td2.filter(function(s){ return s.end <= m; }).length;
          return td2.length ? "오늘 기록 " + done + "/" + td2.length + (past > done ? " · 밀림 " + (past - done) : "") : "오늘 수업 없음";
        case "book": var B = g("tt_book_v1"), L = B && B.last ? Object.keys(B.last) : []; if(!L.length) return "교과서 PDF를 넣어 쓰기"; var lc = L.sort(function(a, b){ return (B.last[b].d || "") < (B.last[a].d || "") ? -1 : 1; })[0];
          return L.length + "개 반 진도 · " + Math.floor(lc / 100) + "-" + (lc % 100) + " p." + B.last[lc].p;
        case "mpace": case "mblue": var P = g("tt_mpace_v1"), ev = ((g("tt_calendar_v1") || {}).events || []).filter(function(e){ return e.k === "exam" && e.d >= t; }).sort(function(a, b){ return a.d < b.d ? -1 : 1; })[0];
          if(id === "mpace" && P && P.short > 0 && P.to >= t) return "⚠ 진도 부족 " + P.short + "반"; return ev ? ev.t + " D-" + dayDiff(ev.d, t) : "학사일정에 시험을 넣으면 D-day";
        case "assess": var AS = g("tt_assess_v1"); return AS && AS.list && AS.list.length ? "평가 " + AS.list.length + "개" + (used ? " · " + used : "") : "채점 기준 만들기부터";
        case "roster": var R = TT.roster.load(), n = R.classes.reduce(function(a, c){ return a + c.students.length; }, 0), hm = TT.roster.home(R); return n ? R.classes.length + "개 반 " + n + "명" + (hm ? " · ★ " + hm.name : "") : "⚠ 나이스 명단을 넣어 주세요";
        case "tardy": var A = attToday(); return A ? "오늘 결석 " + A.abs + " · 지각·조퇴 " + A.late : "우리 반(★) 지정 후 사용";
        case "counsel": var G = g("tt_guide_v1"), fl = G && G.counsel ? G.counsel.filter(function(c){ return c.next && !c.done && c.next <= t; }).length : 0; return G && G.counsel && G.counsel.length ? "상담 " + G.counsel.length + "건" + (fl ? " · ⚠ 후속 " + fl : "") : "상담일지 쓰기";
        case "submit": var S = g("tt_submit_v1"), open = S && S.items ? S.items.filter(function(it){ return !it.due || it.due >= t; }).length : 0, over = lastItems.filter(function(x){ return x.ic === "📦"; })[0];
          return S && S.items && S.items.length ? "진행 " + open + "건" + (over ? " · 미제출 " + over.n : "") : "동의서·회신 체크";
        case "duty": var D = g("tt_duty_v1"), dc = D && D.c ? Object.keys(D.c).length : 0; return dc ? dc + "개 반 역할 돌리는 중" : "역할 정하기";
        case "record": var N = g("tt_notes_v1"), nr = N && N.recs ? N.recs.length : 0; return nr ? "모인 학생 기록 " + nr + "개" : "✍️ 학생 기록이 모이면 초안";
        case "year": var Y = g("tt_year_v1"), y0 = new Date(), ay = y0.getMonth() >= 2 ? y0.getFullYear() : y0.getFullYear() - 1, cm = y0.getMonth() + 1;
          var yl = Y && Y.items ? Y.items.filter(function(it){ return it.m === cm && !(Y.done || {})[ay + "|" + it.id]; }).length : 0; return Y && Y.items && Y.items.length ? "이달 남은 일 " + yl + "건" : "해마다 돌아오는 일 적기";
        case "lib": case "libd": var Bd = g("tt_board_v1") || {}; return Bd.url ? "학교 업무판 연결됨" + (used ? " · " + used : "") : "⚠ 학교 업무판 연결 필요";
        case "setup": var sc = TT.school.load(); return sc.name ? "학교 정보 들어감 · " + sc.name : "세팅 파일 불러오기";
        case "concept": case "play": case "class": case "group": case "photo": case "parent": case "mgen": case "mcheck": case "advisor": case "bonus": case "council": case "ai": case "train":
          return used || ({concept: "단원 25장 · 세부 개념 51개 · 도전 문제", play: "수학 게임·퍼즐 40여 가지", "class": "칠판 · 뽑기 · 타이머", group: "조건 맞춰 모둠·좌석", photo: "사진 이름·용량 정리", parent: "상황별 안내 문자", mgen: "숫자만 바꾼 문항·정답지", mcheck: "빠른 채점 · 보충", advisor: "성적 분석 · 고교 살펴보기", bonus: "가산점 양식 채우기", council: "개근·정근 양식 채우기", ai: "개인정보 가린 요청문 · 자동 채움", train: "이수증 한 번 내기"}[id]);
        case "inbox": var IB = g("tt_inbox_v1"), ibn = IB && IB.cache && IB.cache.items ? IB.cache.items.filter(function(x){ return !x.done; }).length : 0; return ibn ? "아직 낼 것 " + ibn + "개" : "이수증·서류·완료 확인 내고 모으기";
        case "ask": var AK = g("tt_ask_v1"), ako = AK && AK.cache && AK.cache.items ? AK.cache.items.filter(function(x){ return x.st !== "완료"; }).length : 0; return ako ? "진행 중인 부탁 " + ako + "개" : "고쳐 주세요 · 부탁해요 · 협조 구해요";
        case "merge": return "윈도우 PC 프로그램";
        case "stucard": var NN = g("tt_notes_v1"); return TT.roster.has() ? "기록 " + (NN && NN.recs ? NN.recs.length : 0) + "개 · 출결 · 상담 · 제출물 모아 보기" : "⚠ 명렬표가 필요해요";
        case "seat": var SE = null; try{ SE = JSON.parse(localStorage.getItem("snseat_v1") || "null"); }catch(e){} var hm2 = TT.roster.home(); return SE && SE.c && hm2 && SE.c[hm2.id] ? hm2.name + " 자리표 있음" : "명렬표로 자리표 만들기";
      }
    }catch(e){}
    return used || "";
  }
  /* 메뉴 화면 '지금' 카드 안의 동작: 종례 말 넣기 · 학생 찾기 */
  document.addEventListener("submit", function(e){
    if(!e.target.classList || !e.target.classList.contains("mnbag")) return; e.preventDefault();
    var i = e.target.querySelector("input"), v = i.value.trim(); if(!v) return; var pd = parseDate(v);
    addBag(pd.rest || v, pd.date || closeDay()); window.dispatchEvent(new Event("tt-menu-refresh"));
  });
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest(".mf [data-cdone]"); if(!b) return;
    var dd = bagLoad(); dd.items.forEach(function(x){ if(x.id === b.dataset.cdone) x.done = true; }); bagSave(dd); window.dispatchEvent(new Event("tt-menu-refresh")); TT.ui.toast("종례 바구니에서 뺐습니다.");
  });
  document.addEventListener("input", function(e){
    if(!e.target.classList || !e.target.classList.contains("mnstu")) return;
    var q = e.target.value.trim(), box2 = e.target.parentNode.querySelector(".mnres");
    if(q.length < 1){ box2.innerHTML = ""; return; }
    var L = students().filter(function(x){ return x.s.name.indexOf(q) >= 0; }).slice(0, 8);
    box2.innerHTML = L.length ? L.map(function(x, i){ return '<button type="button" class="mstu" data-i="' + i + '"><b>' + esc(x.s.name) + "</b> <small>" + esc(x.c.name) + " " + esc(x.s.no) + "번</small></button>"; }).join("") : '<span class="ls">맞는 학생이 없습니다</span>';
    box2.onclick = function(ev){ var k = ev.target.closest(".mstu"); if(!k) return; var x = L[+k.dataset.i]; openStudent(x.c, x.s); };
  });
  function openStudent(c, st){
    if(typeof ttTool === "function" && ttTool("stucard")) location.href = "apps/stucard/?c=" + encodeURIComponent(c.id) + "&no=" + encodeURIComponent(st.no);
    else TT.notes.card(c, st);
  }
  /* 쌤비(shared/ssambi.js) 오늘 브리핑용 — 읽기만 함 */
  function brief(){
    var d = new Date(), w = d.getDay(), wd = w >= 1 && w <= 5, TTT = TT.timetable, td = ymd(d);
    var L = wd && TTT.has() ? TTT.day(d).map(function(s){ return {n: s.n, c: clsName(s), start: s.start, end: s.end, chg: !!s.chg}; }) : [];
    var items = []; try{ items = collect().map(function(x){ return {ic: x.ic, t: x.t, n: x.n, href: x.href || "", lv: x.lv}; }); }catch(e){}
    var todos = myTodos(), due = todos.filter(function(x){ return x.date && x.date <= td; });
    return {weekday: wd, hasTT: TTT.has(), lessons: L, items: items, bag: bagNow().map(function(x){ return x.text; }), todo: todos.length, todoDue: due.map(function(x){ return x.text; }), att: attToday(), close: wd ? closeMin(w) : 0};
  }
  /* ── v2.0 쌤비 홈(shared/sbhome.js)용: 화면 없이 자료만 돌려줍니다 ──
     지금 카드·오늘 할 일을 업무판 첫 화면(lesson·check)과 같은 규칙, 같은 자료로 만듭니다. 학생 이름은 넣지 않습니다(숫자만). */
  function homeData(){
    var d = new Date(), w = d.getDay(), weekday = w >= 1 && w <= 5, td = ymd(d), m = d.getHours() * 60 + d.getMinutes(), TTT = TT.timetable;
    var now = {has: TTT.has(), weekday: weekday};
    if(now.has){
      var cur = weekday ? TTT.now() : null, nx = weekday ? TTT.next() : null, J = journal(), today = weekday ? TTT.day(d) : [];
      var miss = weekday && J ? today.filter(function(s){ return s.end <= m && !(J.taught || {})[td + "|" + s.n]; }) : [];
      var f = cur || nx;
      now.count = today.length;
      if(f){
        var P = J ? progOf(J, f, td) : null, B = TT.store.get("tt_book_v1", null), bl = B && B.last && B.last[+f.cls];
        var un = P && P.nL ? unitOf(J, f.cls, Math.min(+(((J.prog || {})[+f.cls] || {}).n || 0), P.nL - 1)) : "";
        var c0 = +f.cls > 100 ? +f.cls : 0;
        now.cur = !!cur; now.n = f.n; now.cls = clsName(f); now.subj = f.subj || ""; now.chg = !!f.chg; now.t = f.t; now.e = f.e;
        now.left = cur ? cur.end - m : nx.start - m;
        now.unit = un || (bl && bl.u) || ""; now.page = bl ? bl.p : "";
        now.prog = !P ? null : P.done ? {done: P.done} : P.skip ? {skip: P.skip} : P.nL ? {last: P.last || "", now: P.now} : null;
        now.memo = P && P.memo ? P.memo.replace(/\s+/g, " ") : "";
        now.book = c0 ? "apps/book/?c=" + c0 : "";   // v2.81.3 홈에서는 그 반 교과서 화면으로 (수업 모드는 교과서 화면의 [▶ 수업 모드]로)
      }
      if(miss.length){ var lm = miss[miss.length - 1], mp = null; try{ mp = progOf(J, lm, td); }catch(e){} now.miss = {n: lm.n, c: +lm.cls > 100 ? +lm.cls : 0, cls: clsName(lm), count: miss.length, end: lm.end, subj: lm.subj || "", now: mp && mp.now ? mp.now : ""}; }   // v2.44 브리핑: 방금 끝난 수업이면 쌤비가 진도를 물어봄
      now.list = today.map(function(s){ return {n: s.n, cls: clsName(s), c: +s.cls > 100 ? +s.cls : 0, start: s.start, end: s.end, chg: !!s.chg}; });
    }
    var md0 = null; try{ md0 = mode(); }catch(e){}
    var L = [], k = md0 ? md0.id : "", tmr = ymd(nextSchool(d));
    try{ L = collect(); }catch(e){}
    if(k === "morning" && TT.roster.home()) L.unshift({ic: "🧭", t: "조회: 출결 확인", n: "지금", href: "apps/tardy/", lv: "hi", tip: "조회 시간 — 지각·결석을 적어 두세요", hk: "sys|morning|" + td});
    if((k === "free" && md0.miss) || k === "week"){ var wm = k === "week" ? weekMiss() : md0.miss; if(wm) L.push({ic: "✏️", t: (k === "week" ? "이번 주 " : "") + "기록 안 한 수업", n: wm + "개", href: "apps/journal/", lv: "hi", tip: "수업 기록에 적어 주세요", hk: "sys|miss|" + k + "|" + td, num: wm}); }
    if(k === "week"){ var nw = nextWeekEv(); if(nw) L.push({ic: "📅", t: "다음 주 " + nw.t, n: md2(nw.d), href: "", lv: "dd", tip: "다음 주 학사일정", hk: TT_FOCUS.evKey(nw.d, nw.t), date: nw.d}); }
    L = lastItems = sift(L);
    var A = lastAuto = window.TTAuto ? TTAuto.ready() : [];
    var cd = closeDay(), lim = k === "close" ? tmr : ymd(addDays(d, 1));
    var BG = bagLoad().items.filter(function(x){ return !x.done && x.date <= (x.when === "hr" ? hrDay() : cd); });
    var MY = myTodos(), myNow = MY.filter(function(x){ return x.date && x.date <= td; }), mySoon = MY.filter(function(x){ return x.date && x.date > td && x.date <= lim; }), myNo = MY.filter(function(x){ return !x.date; });
    function sortD(a, b){ return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }
    function C(x){ var s = TT_FOCUS.starred(x.hk); return {kind: "item", ic: x.ic, t: x.t, n: x.n, lv: x.lv || "mid", menu: MOF[x.ic] || "school", href: x.href || "", pop: x.pop || "", tip: x.tip || "", hk: x.hk, hi: info(x), star: s,
      imp: TT_FOCUS.level({t: x.t, d: x.date, star: s, now: x.lv === "hi" && /^(오늘|지남|종례|지금|D-[01])$/.test(String(x.n))})}; }
    function Bg(x){ var w = x.when || "end"; return {imp: x.date <= td ? "now" : "soon", kind: "bag", id: x.id, when: w, date: x.date, ic: x.date < td ? "⏰" : "📣", t: x.text, n: x.date > td ? dLabel(x.date) : w === "hr" ? "조회" : "종례", lv: "hi", menu: "homeroom", tip: w === "hr" ? "조회 때 전할 말" : "종례 때 전할 말"}; }
    function My(x){ var s = TT_FOCUS.starred("todo|" + x.id); return {hk: "todo|" + x.id, star: s, imp: x.date && x.date <= td ? "now" : TT_FOCUS.level({t: x.text, d: x.date, star: s}), kind: "todo", id: x.id, ic: "📝", t: x.text, n: !x.date ? "" : x.date < td ? "지남" : x.date === td ? "오늘" : x.date === tmr ? "내일" : dLabel(x.date), lv: x.date && x.date <= td ? "hi" : "mid", menu: "", tip: "내 할 일 (나만 보기)"}; }
    function Au(x, i){ var s = TT_FOCUS.starred("auto|" + x.k); return {hk: "auto|" + x.k, hi: {}, star: s, imp: s ? "soon" : "", kind: "auto", i: i, ic: x.r.icon || "✨", t: (x.o && x.o.name) || x.r.name, n: (x.o && x.o.n) || "준비됨", lv: "rd", menu: "", tip: "쌤 노트가 준비해 둔 일 · 눌러서 확인 → 복사·인쇄·저장"}; }
    var hi = L.filter(function(x){ return x.lv === "hi"; }), mid = L.filter(function(x){ return x.lv !== "hi" && x.lv !== "dd"; }), dd = L.filter(function(x){ return x.lv === "dd"; });
    /* v2.12.3 내가 적은 일(내 할 일 · 종례 때 전할 말)을 맨 위에, 그 아래 쌤 노트가 저절로 챙긴 일 */
    function rank(x){ return x.imp === "now" ? 0 : x.imp === "soon" ? 1 : 2; }
    function byImp(a){ return a.map(function(x, i){ return [x, i]; }).sort(function(p, q){ return rank(p[0]) - rank(q[0]) || p[1] - q[1]; }).map(function(p){ return p[0]; }); }
    var AU = A.map(Au).filter(function(x){ if(!TT_FOCUS.hidden(x.hk)) return true; lastGone.push({key: x.hk, label: "" + x.t, sub: x.n}); return false; });
    /* v2.193.0 같은 일이 두 번 뜨지 않게: 쌤 노트가 준비해 둔 일(결석신고서 챙기기·시험 준비 점검)이 있으면 같은 원인의 알림은 빼고, 준비된 쪽을 짧은 일(10분 안에)로 */
    var auIds = {}; AU.forEach(function(x){ var id = String(x.hk).split("|")[1] || ""; auIds[id] = 1; if(id === "absence-doc" || id === "exam-prep") x.quick = true; });
    function dupe(x){ return (auIds["absence-doc"] && x.hk === "sys|report") || (auIds["exam-prep"] && x.ic === "📝" && x.lv === "dd" && /^D-\d+$|^오늘$/.test(String(x.n))); }
    hi = hi.filter(function(x){ return !dupe(x); }); mid = mid.filter(function(x){ return !dupe(x); }); dd = dd.filter(function(x){ return !dupe(x); });
    var tasks = byImp(myNow.sort(sortD).map(My).concat(BG.sort(sortD).map(Bg), mySoon.sort(sortD).map(My), myNo.map(My))).concat(byImp(hi.map(C).concat(AU, mid.map(C), dd.map(C))));
    var evs = TT.cal.days(td, td).map(function(e){ return e.t + (e.from !== e.to ? " (" + TT.cal.when({d: e.from, to: e.to}, {dow: false}) + ")" : ""); });   // v2.61 같은 날 중복 없이
    return {gone: lastGone.length, now: now, tasks: tasks, events: evs, mode: md0 ? md0.id : "", modeLabel: md0 ? md0.label : "", close: weekday ? closeMin(w) : 0, later: MY.length - myNow.length - mySoon.length - myNo.length};
  }
  function homeAct(x, anchor){
    if(!x) return;
    if(x.kind === "auto"){ if(window.TTAuto && lastAuto[x.i]) TTAuto.open(lastAuto[x.i]); return; }
    if(x.kind === "todo"){ var dl = document.getElementById("dlgTodo"); if(dl){ window.dispatchEvent(new CustomEvent("tt-mytodo-change", {detail: "open"})); dl.showModal(); } return; }
    if(x.pop === "stu" && anchor){
      openPop(anchor, "<h4><i class=tti data-ic=eye></i>이번 주 신경 쓸 학생 " + lastStu.length + "명</h4>"
        + lastStu.map(function(s){ return '<div class="r"><a href="apps/tardy/"><b>' + esc(s.no) + "번 " + esc(s.name) + "</b><span>" + esc(s.why) + "</span></a></div>"; }).join("")
        + '<div class="ft">지각·결석(이번 주), 미제출, 상담 후속 중 두 가지 이상 겹친 학생입니다. 이 기기 안에서만 계산합니다.</div>');
      popEl.dataset.k = "stu"; return;
    }
    if(x.href) location.href = x.href;
  }
  function homeDone(x){
    if(!x) return;
    if(x.kind === "item" || x.kind === "auto"){ TT_FOCUS.hide(x.hk, x.hi); render(); return; }
    if(x.kind === "autos"){ var U = (x.list || []).map(function(y){ return TT_FOCUS.hide(y.hk, {}, true); }); TT.ui.toast("치웠어요 🧹", function(){ U.reverse().forEach(function(u){ u(); }); }); return; }
    if(x.kind === "bag"){
      var d = bagLoad(); d.items.forEach(function(y){ if(y.id === x.id) y.done = true; }); bagSave(d); render(); window.dispatchEvent(new Event("tt-home-change"));
      TT.ui.toast("종례 바구니에서 뺐습니다.", function(){ var d2 = bagLoad(); d2.items.forEach(function(y){ if(y.id === x.id) y.done = false; }); bagSave(d2); render(); window.dispatchEvent(new Event("tt-home-change")); });
    }else if(x.kind === "todo"){
      var M = TT.store.get("tt_mytodo_v1", null); if(!M || !Array.isArray(M.items)) return;
      M.items.forEach(function(y){ if(y.id === x.id){ y.done = true; y.doneAt = Date.now(); } }); TT.store.set("tt_mytodo_v1", M);
      window.dispatchEvent(new CustomEvent("tt-mytodo-change", {detail: "today"}));
      TT.ui.toast("끝냈습니다 ✔", function(){ var M2 = TT.store.get("tt_mytodo_v1", null); M2.items.forEach(function(y){ if(y.id === x.id){ y.done = false; y.doneAt = 0; } }); TT.store.set("tt_mytodo_v1", M2); window.dispatchEvent(new CustomEvent("tt-mytodo-change", {detail: "today"})); });
    }
  }
  function homeAdd(v){                                                 // "종례: …" → 종례 바구니, 그 밖 → 내 할 일 (날짜 말은 날짜로)
    v = String(v || "").trim(); if(!v) return false;
    var cm = v.match(/^(종례|조회)\s*[:：]\s*/), tm = v.match(/^(할\s*일|todo)\s*[:：]\s*/i), rest = v.replace(cm ? cm[0] : tm ? tm[0] : "", ""), pd = parseDate(rest);
    if(cm) addBag(pd.rest || rest, pd.date || (cm[1] === "조회" ? hrDay() : closeDay()), cm[1] === "조회" ? "hr" : "end"); else addTodo(pd.rest || rest, pd.date);
    render(); window.dispatchEvent(new Event("tt-home-change")); return true;
  }
  function bagWhen(id, w){ var d = bagLoad(), it = d.items.filter(function(y){ return y.id === id; })[0]; if(!it) return; if(w === "hr" || w === "both") it.when = w; else delete it.when;
    if(w === "hr") it.date = hrDay(); else if(it.date < closeDay() && !it.done) it.date = closeDay(); bagSave(d); window.dispatchEvent(new Event("tt-home-change")); }
  window.TT_TODAY = {bagDay: function(d){ return bagLoad().items.filter(function(x){ return !x.done && x.date === d; }).map(function(x){ var w = x.when || "end"; return {kind: "bag", id: x.id, when: w, date: x.date, t: x.text, n: ""}; }); }, bagWhen: bagWhen, bagLate: function(){ var h = hrDay(); return bagLoad().items.filter(function(x){ return !x.done && x.date < h && x.when !== "hr" && x.when !== "both"; }); }, hrDay: hrDay, closeDay: closeDay, addBag: addBag, bag: function(t){ addBag(t, closeDay()); }, render: render, menuNow: menuNow, status: status, openStudent: openStudent, brief: brief, home: homeData, act: homeAct, done: homeDone, add: homeAdd};
  window.addEventListener("pageshow", render);
  window.addEventListener("tt-mytodo-change", render);
  window.addEventListener("tt-auto-change", render);
  window.addEventListener("storage", function(e){ if(!e.key || /^tt_(timetable|mytodo|guide|submit|calendar|year|mpace|journal|roster|close|auto)_v1$/.test(e.key)) render(); });
  (function tick(){ setTimeout(function(){ if(document.visibilityState === "visible") render(); tick(); }, 60500 - Date.now() % 60000); })();   // 분이 바뀔 때마다 (시각 표시)
  document.addEventListener("visibilitychange", function(){ if(document.visibilityState === "visible") render(); });
  render();
})();
