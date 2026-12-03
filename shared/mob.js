/* 쌤 노트 v2.56 · 📱 휴대폰 화면 (PLAN_모바일)
   휴대폰의 할 일은 두 가지: ① 언제 어디서나 적기 ② 학교 정보 빠르게 찾기. 휴대성 · 아주 간단하게.
   - 아래 탭 3칸: 🏠 홈 · 🔎 찾기(#find) · ☰ 전체(#all) — 첫 화면(index.html)에서만
   - v2.59 홈 = 할 것(브리핑 · 6칸 · 오늘 할 일) / 찾기 = 볼 것(오늘 내 수업 · 급식 · 이번 주 일정 + 바로가기 칩, 적으면 검색 결과)
   - 도구 화면: 위쪽 쌤비·검색창·메뉴 줄 대신 얇은 한 줄 [‹ 도구 이름 ……… 🔎] — 뒤로 가면 원래 탭으로
   - 홈 6칸은 shared/sbhome.js(phQuick)가 그리고, 누르면 여기서 처리합니다.
   - 오늘 · 학사일정 · 선생님 시간표는 아래에서 올라오는 판으로 (이 기기에 있는 자료만 읽음, 어디로도 보내지 않음)
   - PC(폭 761px 이상)·교실 기기·예전 화면에서는 아무것도 하지 않습니다. */
(function(){
  "use strict";
  if(!window.TT || window.TT_MOB || TT.classroom || window.TT_STUDENT || window.top !== window) return;
  var R = document.documentElement, BASE = TT.BASE || "./", HOME = !/\/apps\//.test(location.pathname), ART = window.TT_SBART;
  var DOW = "일월화수목금토";
  function ph(){ return typeof ttIsPhone === "function" && ttIsPhone() && R.getAttribute("data-ui") === "ssambi"; }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function icon(n, s){ return ART && ART.icon ? ART.icon(n, s || 22) : ""; }
  function tIcon(id, e, s){ return ART && ART.toolIcon ? ART.toolIcon(id, e, s || 22) : esc(e); }
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function ymd(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function md(s){ var a = String(s).split("-"), d = new Date(+a[0], +a[1] - 1, +a[2]); return (+a[1]) + "/" + (+a[2]) + "(" + DOW[d.getDay()] + ")"; }
  function homeroom(){ return typeof ttMenuShown !== "function" || ttMenuShown("homeroom"); }
  function room(){ try{ return localStorage.getItem("ttv_device") === "classroom"; }catch(e){ return false; } }

  /* ── 아래에서 올라오는 판 (오늘 · 학사일정 · 선생님 시간표) ── */
  var sh = null;
  function sheet(title, body){
    if(!sh){
      sh = document.createElement("dialog"); sh.className = "mobSh"; sh.setAttribute("aria-label", "정보");
      sh.addEventListener("click", function(e){ if(e.target === sh || (e.target.closest && e.target.closest("[data-mx]"))) sh.close(); });
      document.body.appendChild(sh);
    }
    sh.innerHTML = '<div class="shHd"><b>' + title + '</b><button type="button" data-mx aria-label="닫기">✕</button></div><div class="shBd">' + body + "</div>";
    if(!sh.open) sh.showModal();
    return sh.querySelector(".shBd");
  }
  function cal(){ var C = TT.store.get("tt_calendar_v1", null); return C && Array.isArray(C.events) ? C.events : []; }

  /* ── v2.61 학사일정 정리는 공통 규칙(TT.cal, shared/tt.js)으로 — PC와 같은 결과, 보여 주는 모양만 휴대폰용 ── */
  var K = TT.cal;
  function addD(s, n){ var a = s.split("-"); return ymd(new Date(+a[0], +a[1] - 1, +a[2] + n)); }
  function group(E){ return K.group(E); }
  function myGrades(){ return K.grades(); }
  function otherGrade(t, G){ return K.other(t, G); }
  function catOf(e){ return K.cat(e); }
  var CATS = K.CATS;
  function dDiff(a, b){ return K.dday(a, b); }
  function when(g, td){ return K.when(g, {today: td}); }
  /* 한 줄: [색 점] 일정 [D-day / 진행 중 / 다른 학년]  날짜 */
  function evRow(g, td, G, dateFirst){
    var now = g.d <= td && g.to >= td, oth = otherGrade(g.t, G), n = dDiff(td, g.d), tag = "";
    if(now && g.d !== g.to) tag = "<em>진행 중</em>";
    else if(!now && !oth && n > 0 && n <= 60 && K.big(g.t)) tag = "<em>D-" + n + "</em>";
    if(oth) tag += '<em class="og">다른 학년</em>';
    var c = catOf(g), dt = "<small>" + when(g, td) + "</small>";
    return '<div class="r ev' + (now ? " on" : "") + (oth ? " dim" : "") + (g.to < td ? " past" : "") + '"' + (g.d !== g.to ? ' title="' + esc(md(g.d) + " ~ " + md(g.to)) + '"' : "") + ">"
      + (dateFirst ? dt : "") + '<b class="cd c-' + c + '" aria-hidden="true"></b><span>' + esc(g.t) + tag + "</span>" + (dateFirst ? "" : dt) + "</div>";
  }
  function evList(L, td, G, months){
    var h = "", lm = "";
    L.forEach(function(g){ var m = +g.d.slice(5, 7); if(months && m + "" !== lm){ lm = m + ""; h += '<div class="r mh">' + m + "월</div>"; } h += evRow(g, td, G); });
    return '<div class="ls">' + h + "</div>";
  }
  function allTT(){ var A = TT.store.get("tt_alltt_v1", null); return A && Array.isArray(A.teachers) && Array.isArray(A.periods) ? A : null; }
  function cls(s){ var c = +s.cls; return c > 100 ? Math.floor(c / 100) + "-" + (c % 100) : String(s.cls || s.code || ""); }
  function none(t, a){ return '<p class="no">' + t + (a ? " " + a : "") + "</p>"; }

  function todayHTML(){
    var d = new Date(), td = ymd(d), m = d.getHours() * 60 + d.getMinutes(), h = "";
    var T = []; try{ T = TT.timetable.day(); }catch(e){}
    h += "<h4>🕘 내 수업</h4>";
    h += T.length ? '<div class="ls">' + T.map(function(s){ var on = m >= s.start && m < s.end; return '<div class="r' + (on ? " on" : "") + '"><i>' + s.n + "</i><span>" + esc(cls(s)) + " " + esc(s.subj || "") + (s.chg ? " <em>교체</em>" : "") + "</span><small>" + esc(s.t) + "</small></div>"; }).join("") + "</div>"
      : none(TT.timetable.has() ? "오늘은 수업이 없어요." : "내 시간표가 아직 없어요.");
    h += '<h4>🍚 급식</h4><div class="ml">' + (window.TTMeal ? "불러오는 중…" : "급식은 학교 설정 뒤에 보여요.") + "</div>";
    var E = K.list(td).slice(0, 5);
    h += "<h4>📅 다가오는 일정</h4>" + (E.length ? evList(E, td, myGrades(), false) : none("학사일정이 아직 없어요."));
    return h;
  }
  function openToday(){
    var bd = sheet("📅 오늘 · " + (new Date().getMonth() + 1) + "/" + new Date().getDate() + "(" + DOW[new Date().getDay()] + ")", todayHTML());
    if(window.TTMeal && TTMeal.day) TTMeal.day(new Date(), function(v){
      var el = bd.querySelector(".ml"); if(!el) return;
      el.innerHTML = v && v.raw ? esc(TTMeal.dishes(v.raw, false).join(", ")) + (v.cal ? " <small>" + esc(v.cal) + "</small>" : "") : "오늘 급식 정보가 없어요.";
    });
  }
  function openCal(){
    /* v2.60 오늘부터 · 같은 일정 한 줄 · 기간 묶기 · 달 머리줄 · 지난 일정은 접어 둠 */
    var td = ymd(new Date()), G = myGrades(), A = K.list(addD(td, -45));
    var F = A.filter(function(g){ return g.to >= td; }).slice(0, 40), P = A.filter(function(g){ return g.to < td && g.to >= addD(td, -45); });
    var leg = '<div class="evLeg">' + CATS.map(function(c){ return '<span><b class="cd c-' + c[0] + '"></b>' + c[1] + "</span>"; }).join("") + "</div>";
    function body(past){
      if(!F.length && !P.length) return none("학사일정이 아직 없어요.", "PC에서 학교 세팅을 받으면 여기에도 보여요.");
      return leg + (P.length ? '<button type="button" class="other evPast" data-past="' + (past ? 0 : 1) + '">' + (past ? "지난 일정 접기 ▴" : "지난 일정 " + P.length + "개 보기 ▾") + "</button>" : "")
        + (past && P.length ? '<div class="evPastL">' + evList(P, td, G, true) + "</div>" : "")
        + (F.length ? evList(F, td, G, true) : none("앞으로 남은 일정이 없어요."));
    }
    var bd = sheet("🏫 학사일정", body(false));
    bd.addEventListener("click", function(e){ var b = e.target.closest && e.target.closest("[data-past]"); if(b) bd.innerHTML = body(b.getAttribute("data-past") === "1"); });
  }
  function openTT(name){
    var A = allTT();
    if(!A){ sheet("🕘 선생님 시간표", none("전체 선생님 시간표가 아직 없어요.", "학기초 세팅에서 컴시간 엑셀을 넣으면 보여요.")); return; }
    var L = A.teachers.map(function(t){ return t.name; }).filter(Boolean).sort();
    function draw(n){
      var t = A.teachers.filter(function(x){ return x.name === n; })[0], d = new Date(), w = d.getDay(), m = d.getHours() * 60 + d.getMinutes();
      var h = '<input class="pick" type="search" placeholder="선생님 이름 (적으면 바로 좁혀져요)" value="' + esc(n || "") + '" aria-label="선생님 이름">';
      if(!t){ var F = L.filter(function(x){ return !n || x.indexOf(n) >= 0; });
        return h + (F.length ? '<div class="chips">' + F.map(function(x){ return '<button type="button" data-tn="' + esc(x) + '">' + esc(x) + "</button>"; }).join("") + "</div>" : none("그 이름의 선생님이 시간표에 없어요.")); }
      h = h.replace('class="pick"', 'class="pick" data-on="1"') + '<button type="button" class="other" data-tn="">← 다른 선생님</button>';
      if(w < 1 || w > 5) return h + none("오늘은 수업이 없는 날이에요.");
      h += '<div class="ls">' + A.periods.map(function(p){
        var s = t.slots && t.slots[w + "-" + p.n], a = String(p.t || "").split(":"), st = (+a[0]) * 60 + (+a[1]), on = m >= st && m < st + 45;
        return '<div class="r' + (on ? " on" : "") + (s ? "" : " off") + '"><i>' + p.n + "</i><span>" + (s ? esc(cls(s)) + " " + esc(s.subj || "") : "빈 시간") + "</span><small>" + esc(p.t || "") + "</small></div>";
      }).join("") + "</div>";
      return h;
    }
    var bd = sheet("🕘 선생님 시간표 · 오늘", draw(name || ""));
    function redraw(n, keep){ bd.innerHTML = draw(n); var p = bd.querySelector(".pick"); if(keep && p){ p.focus(); try{ p.setSelectionRange(p.value.length, p.value.length); }catch(x){} } }
    bd.addEventListener("input", function(e){ if(e.target.classList.contains("pick") && !e.isComposing) redraw(e.target.value.trim(), true); });
    bd.addEventListener("compositionend", function(e){ if(e.target.classList.contains("pick")) redraw(e.target.value.trim(), true); });
    bd.addEventListener("click", function(e){ var b = e.target.closest("[data-tn]"); if(b) redraw(b.getAttribute("data-tn"), false); });
  }

  /* ── 탭 3칸 ── */
  var TABS = [["write", "home", "홈", ""], ["find", "search", "찾기", "#find"], ["all", "list", "전체", "#all"]];
  function view(){ var h = (location.hash || "").replace(/^#/, ""); return h === "find" || h === "all" ? h : "write"; }
  function navHTML(){
    var v = view();
    return TABS.map(function(t){ return '<a href="' + esc(BASE + t[3]) + '" data-mt="' + t[0] + '"' + (t[0] === v ? ' class="on" aria-current="page"' : "") + "><span>" + icon(t[1], 22) + "</span><b>" + t[2] + "</b></a>"; }).join("");
  }
  /* v2.59 찾기: 많이 보는 것 먼저 — 오늘 내 수업 · 급식 · 이번 주 일정 + 바로가기 칩 (적기 시작하면 검색 결과가 그 자리에) */
  function boardWeek(td, end){
    var S = window.TT_SBSIDE; if(!S || !S.board) return [];
    var d = new Date(), L = []; try{ L = S.board(d); var e2 = new Date(end); if(e2.getMonth() !== d.getMonth()) L = L.concat(S.board(e2)); }catch(e){}
    return L.filter(function(x){ return x.d >= td && x.d <= end; });
  }
  var wk = [];
  function findHTML(){
    var d = new Date(), td = ymd(d), m = d.getHours() * 60 + d.getMinutes(), h = '<div class="mobF">';
    /* ① 오늘 내 수업 */
    var T = []; try{ T = TT.timetable.day(); }catch(e){}
    var cur = T.filter(function(s){ return m >= s.start && m < s.end; })[0], nx = T.filter(function(s){ return s.start > m; })[0];
    var tag = cur ? "지금 " + cur.n + "교시" : nx ? "다음 " + nx.n + "교시 · " + (nx.start - m >= 60 ? Math.floor((nx.start - m) / 60) + "시간 " : "") + ((nx.start - m) % 60) + "분 뒤" : T.length ? "오늘 수업 끝 👏" : "";
    h += '<section class="fc"><h4>' + icon("clock", 16) + " 오늘 내 수업" + (tag ? "<small>" + tag + "</small>" : "") + "</h4>";
    h += T.length ? '<div class="ftt">' + T.map(function(s){ var on = s === cur, past = m >= s.end;
        return '<div class="p' + (on ? " on" : "") + (past ? " past" : "") + '"><i>' + s.n + "</i><b>" + esc(cls(s)) + "</b>" + (s.chg ? "<em>교체</em>" : "") + "</div>"; }).join("") + "</div>"
      : none(TT.timetable.has() ? "오늘은 수업이 없어요." : "내 시간표가 아직 없어요.");
    h += "</section>";
    /* ② 오늘 급식 */
    h += '<section class="fc"><h4>' + icon("meal", 16) + ' 오늘 급식</h4><div class="ml">' + (window.TTMeal ? "불러오는 중…" : "급식은 학교 설정 뒤에 보여요.") + "</div></section>";
    /* ③ 이번 주 일정 (학사일정 + 학교 업무판, 오늘부터 7일) */
    var e7 = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 6), end = ymd(e7), G7 = myGrades();
    /* v2.60 학사일정 + 업무판을 한 번에 정리 (같은 날 같은 내용 한 줄 · 이어지는 날은 기간) */
    var E = group(cal().filter(function(e){ return e.d >= addD(td, -40) && e.d <= end; }).concat(boardWeek(td, end))).filter(function(g){ return g.to >= td; });
    /* v2.90 (PLAN_덜어내기) 치운 일정은 빼고, 동그라미로 치우기 · 중요도 표시 */
    var F0 = window.TT_FOCUS, nGone = 0;
    if(F0) E = E.filter(function(g){ var hid = F0.hidden(F0.evKey(g.d, g.t), {d: g.d, again: /마감|제출|시험|고사|평가/.test(g.t)}); if(hid) nGone++; return !hid; });
    wk = E;
    function fRow(g, i){
      var row = evRow(g, td, G7, true); if(!F0) return row;
      var k = F0.evKey(g.d, g.t), lv = F0.level({d: g.d <= td && g.to >= td ? td : g.d, t: g.t, dim: otherGrade(g.t, G7), star: F0.starred(k)});
      return row.replace('class="r ev', 'class="r lv-' + lv + ' ev').replace(">", '><button type="button" class="fcCk" data-fmk="' + i + '" aria-label="' + esc(g.t) + ' 치우기"></button>');
    }
    h += '<section class="fc"><h4>' + icon("calendar", 16) + " 이번 주 일정" + (E.length > 4 ? '<button type="button" data-mf="cal">더 보기 ›</button>' : "") + "</h4>";
    h += E.length ? '<div class="fev">' + E.slice(0, 4).map(fRow).join("") + "</div>"
      : none(nGone ? "깔끔해요! 🦉" : "이번 주 일정이 없어요.");
    if(nGone) h += '<button type="button" class="fcMore" data-fmgone>🧹 치운 것 ' + nGone + "</button>";
    h += "</section>";
    /* v2.80 ④ 📝 내 메모 — 📌 고정 먼저 + 최근, 최대 3줄 · 없으면 칸을 숨김 (적는 곳은 홈 '말로 기록' · 검색창 '- 생각') */
    if(!room()){
      var MO = (TT.store.get("tt_memo_v1", null) || {}).items || [];
      MO = MO.filter(function(x){ return x && !x.del; }).sort(function(a, b){ return (!!b.pin - !!a.pin) || (b.at - a.at); });
      if(MO.length) h += '<section class="fc fmo"><h4>' + icon("pencil", 16) + ' 내 메모<button type="button" data-mf="memo">전체 ' + MO.length + ' ›</button></h4><div class="fml">'
        + MO.slice(0, 3).map(function(x){ var t = String(x.t || "").split("\n")[0].trim();
            return '<button type="button" data-mmo="' + esc(x.id) + '">' + (x.pin ? "<i>📌</i>" : x.au ? "<i>🎙️</i>" : "") + "<b>" + esc(t || "소리 메모") + "</b><small>" + esc(window.TT_MEMO ? TT_MEMO.when(x.at) : md(ymd(new Date(x.at)))) + "</small></button>"; }).join("") + "</div></section>";
    }
    /* ④ 바로가기 */
    var C = [["ext", "phone", "내선번호"], room() ? null : ["safe", "safe", "금고"], ["board", "list", "업무판"], room() ? null : ["ask", "wrench", "부탁함"], ["cal", "school", "학사일정"],
             ["lib", "lib", "자료실"], ["card", "idcard", "학생 카드"], ["tt", "clock", "선생님 시간표"]].filter(Boolean);
    h += '<nav class="fch" aria-label="학교 정보 바로가기">' + C.map(function(x){ var bd = ""; if(x[0] === "ask" && window.TT_POCKET && TT_POCKET.ask){ var aq = TT_POCKET.ask(); if(aq) bd = aq.desk ? aq.desk.n : aq.done.length ? "✔" : ""; }   // v2.88 나에게 온 부탁 수 · 끝난 부탁
      return '<button type="button" data-mf="' + x[0] + '">' + icon(x[1], 16) + "<b>" + x[2] + "</b>" + (bd !== "" ? '<em class="bd">' + bd + "</em>" : "") + "</button>"; }).join("") + "</nav>";
    return h + "</div>";
  }
  function fillMeal(){
    if(!box || !window.TTMeal || !TTMeal.day) return;
    TTMeal.day(new Date(), function(v){
      var el = box.querySelector(".mobF .ml"); if(!el) return;
      el.innerHTML = v && v.raw ? esc(TTMeal.dishes(v.raw, false).join(" · ")) + (v.cal ? " <small>" + esc(v.cal) + "</small>" : "") : "오늘은 급식이 없어요.";
    });
  }
  /* 전체: 휴대폰에서 쓰는 도구 목록 + 설정 */
  function allHTML(){
    var M = (typeof TT_MENUS !== "undefined" ? TT_MENUS : []).filter(function(m){ return m.id !== "home" && m.id !== "settings" && (typeof ttMenuShown !== "function" || ttMenuShown(m.id)); });
    var h = M.map(function(m){
      var L = (typeof TT_TOOLS !== "undefined" ? TT_TOOLS : []).filter(function(t){ return t.menu === m.id && t.ready && t.href && !t.in && (typeof ttToolShown !== "function" || ttToolShown(t)); });
      if(!L.length) return "";
      return '<section><h3>' + esc(m.name) + '</h3><div class="g">' + L.map(function(t){ return '<a href="' + esc(BASE + t.href) + '"><span>' + tIcon(t.id, t.icon, 20) + "</span><b>" + esc(t.short || t.name) + "</b></a>"; }).join("") + "</div></section>";
    }).join("");
    h += '<section><h3>설정</h3><div class="g">'
      + [["start", "🧳", "시작 세팅"], ["look", "🎨", "꾸미기"], ["help", "❓", "도움·의견"]].map(function(x){ return '<button type="button" data-mh="' + x[0] + '"><span>' + tIcon(null, x[1], 20) + "</span><b>" + x[2] + "</b></button>"; }).join("") + "</div></section>";
    return h;
  }
  var nav = null, box = null;
  function drawHome(){
    if(!HOME) return;
    var on = ph(); R.classList.toggle("mob", on);
    if(!on){ if(nav) nav.hidden = true; if(box) box.hidden = true; R.removeAttribute("data-mv"); return; }
    if(!nav){ nav = document.createElement("nav"); nav.id = "mobNav"; nav.setAttribute("aria-label", "휴대폰 메뉴"); document.body.appendChild(nav); }
    nav.hidden = false; nav.innerHTML = navHTML();
    var v = view(); R.setAttribute("data-mv", v);
    if(!box){ box = document.createElement("div"); box.id = "mobView"; var hero = document.getElementById("sbHero"); (hero && hero.parentNode ? hero.parentNode : document.body).insertBefore(box, hero ? hero.nextSibling : null); }
    box.hidden = v === "write";
    box.innerHTML = v === "find" ? findHTML() : v === "all" ? allHTML() : "";
    if(v === "find") fillMeal();
    var q = document.getElementById("sbQ2");
    if(q){ q.placeholder = v === "find" ? "선생님 · 내선 · 일정 · 학생 · 문서 찾기" : "적기 · 찾기 — 예: 3번 지각, + 내일 회의"; }
  }

  /* ── 도구 화면: 얇은 머리줄 ── */
  var head = null;
  function here(){
    var m = location.pathname.match(/\/apps\/([^\/]+)\//), id = m ? m[1] : "";
    if(id === "sguide") id = /[?&]tab=counsel/.test(location.search) ? "counsel" : "gquick";
    if(id === "school") id = "schoolhub";
    return typeof ttTool === "function" ? ttTool(id) : null;
  }
  function from(){ try{ return sessionStorage.getItem("mob_from") || ""; }catch(e){ return ""; } }
  function drawTool(){
    if(HOME) return;
    var on = ph(); R.classList.toggle("mob", on);
    if(!on){ if(head) head.hidden = true; return; }
    var t = here(), ttl = document.title.split("·")[0].trim();
    if(!head){ head = document.createElement("div"); head.id = "mobHead"; head.setAttribute("role", "navigation"); head.setAttribute("aria-label", "도구 머리줄"); document.body.insertBefore(head, document.body.firstChild); }
    head.hidden = false;
    var back = BASE + (from() === "find" ? "#find" : from() === "all" ? "#all" : "");
    head.innerHTML = '<a class="bk" href="' + esc(back) + '" aria-label="뒤로">‹</a><b>' + (t ? tIcon(t.id, t.icon, 18) + " " + esc(t.short || t.name) : esc(ttl)) + "</b>"
      + '<a class="fd" href="' + esc(BASE + "#find") + '" aria-label="찾기">' + icon("search", 20) + "</a>";
  }

  /* v2.57 도구 안쪽: PC에서만 쓰는 단추(인쇄 · 크게 띄우기 · 단축키)는 휴대폰에서 숨김 — 화면이 다시 그려져도 */
  var PCB = /^\W{0,3}\s*(인쇄|인쇄용|크게 보기|크게 띄우기|전체 화면|단축키)/;
  function tidy(){
    if(HOME || !ph()) return;
    Array.prototype.forEach.call(document.querySelectorAll("button:not(.mobHide),a.btn:not(.mobHide)"), function(b){
      if(b.closest("#mobHead,.mobSh,dialog")) return;
      var t = (b.textContent || "").trim(); if(t && t.length < 16 && PCB.test(t)) b.classList.add("mobHide");
    });
  }
  var tT = 0;
  if(!HOME) new MutationObserver(function(){ clearTimeout(tT); tT = setTimeout(tidy, 120); }).observe(document.documentElement, {childList: true, subtree: true});

  /* ── 누르기 ── */
  document.addEventListener("click", function(e){
    if(!ph()) return;
    var a = e.target.closest("[data-mq],[data-mf],[data-mh],[data-mt],[data-mmo],#mobView a[href],#mobHead .bk");
    if(!a) return;
    if(a.matches("#mobHead .bk")){                                       // 뒤로: 쌤 노트 안에서 왔으면 브라우저 뒤로, 아니면 원래 탭
      if(document.referrer && document.referrer.indexOf(location.origin) === 0 && history.length > 1){ e.preventDefault(); history.back(); }
      return;
    }
    if(a.dataset.mt){                                                    // 탭
      try{ sessionStorage.setItem("mob_from", a.dataset.mt); }catch(x){}
      if(HOME){ e.preventDefault(); var h = a.dataset.mt === "write" ? "" : a.dataset.mt; if(view() !== a.dataset.mt){ if(h) location.hash = h; else history.pushState(null, "", location.pathname + location.search); } drawHome(); window.scrollTo(0, 0); }
      return;
    }
    try{ sessionStorage.setItem("mob_from", view()); }catch(x){}
    if(a.dataset.mq){ e.preventDefault(); write(a.dataset.mq); return; }
    if(a.dataset.mh){ e.preventDefault(); if(window.TT_HUB) TT_HUB.open(a.dataset.mh); return; }
    if(a.dataset.mmo || a.dataset.mf === "memo"){ e.preventDefault(); if(window.TT_MEMO) TT_MEMO.open(a.dataset.mmo || ""); else TT.ui.toast("메모장을 여는 중이에요 — 잠시 뒤 다시 눌러 주세요"); return; }   // v2.80
    var f = a.dataset.mf; if(!f) return;
    e.preventDefault();
    var go = {ext: "apps/school/?tab=ext", board: "apps/school/?tab=board", safe: "apps/school/?tab=safe", lib: "apps/lib/", card: "apps/stucard/", ask: "apps/ask/"}[f];
    if(go){ location.href = BASE + go; return; }
    if(f === "today") openToday(); else if(f === "cal") openCal(); else if(f === "tt") openTT("");
  });
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("[data-fmk],[data-fmgone]"); if(!b || !window.TT_FOCUS) return;
    e.preventDefault();
    if(b.hasAttribute("data-fmgone")){ TT_FOCUS.open(); return; }
    var g = wk[+b.getAttribute("data-fmk")]; if(g) TT_FOCUS.hide(TT_FOCUS.evKey(g.d, g.t), {d: g.d});
  });
  window.addEventListener("tt-focus-change", function(){ if(HOME) drawHome(); });
  /* 홈 6칸 */
  function write(k){
    if(k === "help"){ if(window.TT_HUB) TT_HUB.open("help"); return; }
    if(k === "att"){ if(window.TT_QUICK && TT_QUICK.att) TT_QUICK.att(); else location.href = BASE + "apps/tardy/"; return; }
    if(k === "memo"){ if(TT.notes && TT.notes.quick) TT.notes.quick({src: "휴대폰 적기"}); return; }
    if(k === "todo"){ if(window.TT_FIND && TT_FIND.open) TT_FIND.open("할 일: "); return; }   // 홈 '오늘 할 일 + 적기'와 같은 창
    var go = {guide: "apps/sguide/?tab=guide", counsel: "apps/sguide/?tab=counsel", jrn: "apps/journal/", voice: "apps/voice/", remote: "apps/remote/", stuprog: "apps/stuprog/"}[k];
    if(go) location.href = BASE + go;
  }

  /* 찾기 탭: 적는 대로 바로 찾기 (Enter 없이) */
  var qT = 0;
  document.addEventListener("input", function(e){
    if(!HOME || !ph() || view() !== "find" || !e.target || e.target.id !== "sbQ2" || e.isComposing) return;
    clearTimeout(qT); var v = e.target.value.trim();
    qT = setTimeout(function(){ var h = window.TT_SBHOME; if(h && h.search && v.length >= 1) h.search(v); }, 250);
  });
  function draw(){ if(HOME) drawHome(); else { drawTool(); tidy(); } }
  window.addEventListener("hashchange", function(){ if(HOME) drawHome(); });
  window.addEventListener("tt-board", function(){ if(HOME && ph() && view() === "find") drawHome(); });
  window.addEventListener("tt-memo-change", function(){ if(HOME && ph() && view() === "find" && !(document.activeElement && document.activeElement.id === "sbQ2")) drawHome(); });   // v2.80 메모를 고치면 찾기 탭도   // 업무판 일정이 늦게 오면 다시
  setInterval(function(){ if(HOME && ph() && view() === "find" && !document.hidden && !(document.activeElement && document.activeElement.id === "sbQ2")) drawHome(); }, 60000);   // 지금 교시 · 남은 분
  window.addEventListener("popstate", function(){ if(HOME) drawHome(); });
  try{ window.matchMedia("(max-width:760px)").addEventListener("change", draw); }catch(e){}
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", draw); else draw();
  window.addEventListener("load", draw);
  window.TT_MOB = {open: function(k, a){ if(k === "today") openToday(); else if(k === "cal") openCal(); else if(k === "tt") openTT(a || ""); }, draw: draw, on: ph};
})();
