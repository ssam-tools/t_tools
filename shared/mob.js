/* 쌤 노트 v2.56 · 📱 휴대폰 화면 (PLAN_모바일)
   휴대폰의 할 일은 두 가지: ① 언제 어디서나 적기 ② 학교 정보 빠르게 찾기. 휴대성 · 아주 간단하게.
   - 아래 탭 3칸: 홈 · 찾기(#find) · 전체(#all) — 첫 화면(index.html)에서만
   - v2.106 옆으로 밀면 탭이 바뀜(양 끝 순환) · 올라온 판은 아래로 밀어 닫기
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
      document.body.appendChild(sh); pullClose(sh);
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
  function when(g, td){ return K.when(g, {today: td === ymd(new Date()) ? td : ""}); }   // v2.202 고른 날 기준일 때는 "오늘" 대신 날짜
  /* 한 줄: [색 점] 일정 [D-day / 진행 중 / 다른 학년]  날짜 */
  function evRow(g, td, G, dateFirst){
    var sp = g.k === "bd" || g.k === "sch" || g.k === "off" ? K.dsplit(g.t) : null, dp = sp && sp.dp ? sp.dp : "", full = g.t;   // v2.133 업무판 부서는 내용 뒤 작은 칩으로
    if(dp) g = Object.assign({}, g, {t: sp.t});
    var now = g.d <= td && g.to >= td, oth = otherGrade(g.t, G), n = dDiff(td, g.d), tag = "";
    if(now && g.d !== g.to) tag = "<em>진행 중</em>";
    else if(!now && !oth && n > 0 && n <= 60 && K.big(g.t)) tag = "<em>D-" + n + "</em>";
    if(oth) tag += '<em class="og">다른 학년</em>';
    var c = catOf(g), dt = "<small>" + when(g, td) + "</small>";
    if(g.src === "ly:me") tag += '<em class="ly me">내</em>'; else if(g.src === "ly:gg"){ tag += '<em class="ly gg">구글</em>'; c = "gg"; }   // v2.116 층 이름표
    if(dateFirst === 0) dt = "";   // 판: 날짜는 머리줄에 한 번만
    return '<div class="r ev' + (now ? " on" : "") + (oth ? " dim" : "") + (g.to < td ? " past" : "") + '"' + (dp || g.d !== g.to ? ' title="' + esc((dp ? full + " " : "") + (g.d !== g.to ? md(g.d) + " ~ " + md(g.to) : "")) + '"' : "") + ">"
      + (dateFirst ? dt : "") + '<b class="cd c-' + c + '" aria-hidden="true"></b><span>' + esc(g.t) + tag + "</span>" + (dp ? '<em class="dp">' + esc(dp) + "</em>" : "") + (dateFirst ? "" : dt) + "</div>";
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
    h += "<h4><i class=tti data-ic=clock></i>내 수업</h4>";
    h += T.length ? '<div class="ls">' + T.map(function(s){ var on = m >= s.start && m < s.end; return '<div class="r' + (on ? " on" : "") + '"><i>' + s.n + "</i><span>" + esc(cls(s)) + " " + esc(s.subj || "") + (s.chg ? " <em>교체</em>" : "") + "</span><small>" + esc(s.t) + "</small></div>"; }).join("") + "</div>"
      : none(TT.timetable.has() ? "오늘은 수업이 없어요." : "내 시간표가 아직 없어요.");
    h += '<h4><i class=tti data-ic=meal></i>급식</h4><div class="ml">' + (window.TTMeal ? "불러오는 중…" : "급식은 학교 설정 뒤에 보여요.") + "</div>";
    var E = K.list(td).slice(0, 5);
    h += "<h4><i class=tti data-ic=calendar></i>다가오는 일정</h4>" + (E.length ? evList(E, td, myGrades(), false) : none("학사일정이 아직 없어요."));
    return h;
  }
  function openToday(){
    var bd = sheet("오늘 · " + (new Date().getMonth() + 1) + "/" + new Date().getDate() + "(" + DOW[new Date().getDay()] + ")", todayHTML());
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
    var bd = sheet("학사일정", body(false));
    bd.addEventListener("click", function(e){ var b = e.target.closest && e.target.closest("[data-past]"); if(b) bd.innerHTML = body(b.getAttribute("data-past") === "1"); });
  }
  function openClsTT(c){                                              // v2.135 반별 시간표 (PC 칸과 같은 자료: TT_SBSIDE.clsData)
    var D = window.TT_SBSIDE && TT_SBSIDE.clsData ? TT_SBSIDE.clsData(c) : {none: "no-tt"}, td = ymd(new Date());
    function top(on){ return '<div class="chips ttmode" role="group" aria-label="보기"><button type="button" data-ttm="t" aria-pressed="' + (on === "t") + '">선생님별</button><button type="button" data-ttm="c" aria-pressed="' + (on === "c") + '">반별</button></div>'; }
    var h = top("c");
    if(D.none) h += none(D.none === "no-tt" ? "전체 선생님 시간표가 아직 없어요." : "시간표에 반 번호가 없어요.", D.none === "no-tt" ? "학기초 세팅에서 컴시간 엑셀을 넣으면 보여요." : "");
    else{
      var mine = (D.hr && D.L.indexOf(D.hr) >= 0 ? [D.hr] : []).concat(D.my.filter(function(x){ return x !== D.hr; })).slice(0, 8);
      h += '<label class="pickR"><span>반</span><select data-ttc aria-label="반 고르기">' + D.L.map(function(x){ return '<option value="' + x + '"' + (x === D.c ? " selected" : "") + ">" + D.label(x) + "</option>"; }).join("") + "</select></label>";
      if(mine.length) h += '<div class="chips" role="group" aria-label="내 반">' + mine.map(function(x){ return '<button type="button" data-ttc="' + x + '" aria-pressed="' + (x === D.c) + '">' + D.label(x) + (x === D.hr ? " 담임" : "") + "</button>"; }).join("") + "</div>";
      h += '<table class="cwk"><thead><tr><th></th>';
      for(var i = 0; i < 5; i++){ var di = new Date(D.monD.getFullYear(), D.monD.getMonth(), D.monD.getDate() + i); h += "<th" + (ymd(di) === td ? ' class="td"' : "") + ">" + DOW[i + 1] + "<small>" + di.getDate() + "</small></th>"; }
      h += "</tr></thead><tbody>" + D.periods.map(function(p){
        var r = "<tr><th>" + p.n + "</th>";
        for(var j = 1; j <= 5; j++){ var x = D.out[j + "-" + p.n], di2 = new Date(D.monD.getFullYear(), D.monD.getMonth(), D.monD.getDate() + j - 1);
          r += "<td" + (ymd(di2) === td || (x && x.me) ? ' class="' + (ymd(di2) === td ? "td " : "") + (x && x.me ? "me" : "") + '"' : "") + ">" + (x ? esc(x.s) + "<small>" + esc(x.t) + "</small>" : "") + "</td>"; }
        return r + "</tr>"; }).join("") + "</tbody></table>";
    }
    var bd = sheet("반별 시간표", h);
    bd.onclick = function(e){ var m = e.target.closest && e.target.closest("[data-ttm]"); if(m && m.getAttribute("data-ttm") === "t"){ openTT(""); return; }
      var c2 = e.target.closest && e.target.closest("button[data-ttc]"); if(c2) openClsTT(+c2.getAttribute("data-ttc")); };
    bd.onchange = function(e){ if(e.target.matches && e.target.matches("select[data-ttc]")) openClsTT(+e.target.value); };
  }
  function openTT(name){
    var A = allTT();
    if(!A){ sheet("선생님 시간표", none("전체 선생님 시간표가 아직 없어요.", "학기초 세팅에서 컴시간 엑셀을 넣으면 보여요.")); return; }
    var L = A.teachers.map(function(t){ return t.name; }).filter(Boolean).sort();
    function draw(n){
      var t = A.teachers.filter(function(x){ return x.name === n; })[0], d = new Date(), w = d.getDay(), m = d.getHours() * 60 + d.getMinutes();
      var h = '<div class="chips ttmode" role="group" aria-label="보기"><button type="button" data-ttm="t" aria-pressed="true">선생님별</button><button type="button" data-ttm="c" aria-pressed="false">반별</button></div><input class="pick" type="search" placeholder="선생님 이름 (적으면 바로 좁혀져요)" value="' + esc(n || "") + '" aria-label="선생님 이름">';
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
    var bd = sheet("선생님 시간표 · 오늘", draw(name || ""));
    function redraw(n, keep){ bd.innerHTML = draw(n); var p = bd.querySelector(".pick"); if(keep && p){ p.focus(); try{ p.setSelectionRange(p.value.length, p.value.length); }catch(x){} } }
    bd.addEventListener("input", function(e){ if(e.target.classList.contains("pick") && !e.isComposing) redraw(e.target.value.trim(), true); });
    bd.addEventListener("compositionend", function(e){ if(e.target.classList.contains("pick")) redraw(e.target.value.trim(), true); });
    bd.addEventListener("click", function(e){ var m = e.target.closest("[data-ttm]"); if(m){ if(m.getAttribute("data-ttm") === "c") openClsTT(0); return; } var b = e.target.closest("[data-tn]"); if(b) redraw(b.getAttribute("data-tn"), false); });
  }

  /* ── 탭 3칸 ── */
  var TABS = [["write", "home", "홈", ""], ["find", "search", "찾기", "#find"], ["all", "list", "전체", "#all"]];
  function view(){ var h = (location.hash || "").replace(/^#/, ""); return h === "find" || h === "all" ? h : "write"; }
  function helpDot(){ var S = window.TT_SHORT; return !!(S && S.list("phone").indexOf("help") < 0 && S.dot("help")); }   // '도움·의견' 칸을 뺐으면 답 알림은 전체 탭에
  function plusOn(){ return !room() && !!window.TTQEvent; }                                     // v2.123 ＋ 일정 빠르게 넣기 (교실 기기 제외)
  function navHTML(){
    var v = view(), pl = plusOn();
    return TABS.map(function(t){
      var a = '<a href="' + esc(BASE + t[3]) + '" data-mt="' + t[0] + '"' + (t[0] === v ? ' class="on" aria-current="page"' : "") + "><span>" + icon(t[1], 22) + (t[0] === "all" && helpDot() ? '<i class="pdot" aria-label="보낸 의견에 답"></i>' : "") + "</span><b>" + t[2] + "</b></a>";
      return t[0] === "find" && pl ? a + '<button type="button" class="mobPlus" data-mplus aria-label="빠르게 추가" title="빠르게 추가 (일정 · 할 일 · 메모)"><span>' + icon("plus", 22) + '</span><b>추가</b></button>' : a;
    }).join("");
  }
  /* v2.123 ＋ 버튼: 아래에서 올라오는 판에 문장 입력 + 시간 + 층 칩 (PC 달력 아래 입력줄과 같은 규칙, TTQEvent.mount) */
  function quickAdd(date, todo){
    if(!plusOn()) return;
    var bd = sheet("빠르게 추가", '<div class="qaM"></div><p class="qaH">일정은 “금요일 3시 교직원회의”처럼 쓰면 날짜·시간을 읽어요. 이 기기에만 저장돼요.</p>');
    var qm0 = null; try{ qm0 = localStorage.getItem("tt_qev_mode"); if(todo) localStorage.setItem("tt_qev_mode", "todo"); else if(window.TT_STAGE && TT_STAGE.phoneBase && TT_STAGE.phoneBase() && TT_STAGE.mode && TT_STAGE.mode() === "les") localStorage.setItem("tt_qev_mode", "memo"); }catch(e){}   // v2.170 수업 중이면 ＋ 첫 칸이 메모
    TTQEvent.mount(bd.querySelector(".qaM"), {date: date || ymd(new Date()), todoDate: todo && date && date !== ymd(new Date()) ? date : "", onDone: function(){ if(sh && sh.open) sh.close(); if(ph()) drawHome(); }});
    try{ if(qm0 === null) localStorage.removeItem("tt_qev_mode"); else localStorage.setItem("tt_qev_mode", qm0); }catch(e){}
    /* v2.169 휴대폰이 편한 입력 빠른 길: 말로 · 지도 · 설문 · PDF (도구 목록에 있는 것만) */
    var QK = [["voice", "mic", "말로 기록", "말하면 나눠 저장"], ["gquick", "bolt", "지도 기록", "번호 눌러 바로"], ["short", "link", "설문 만들기", "30초 · QR로 바로"], ["pdf", "clip", "PDF 만들기", "한글·엑셀 → PDF"]].filter(function(x){ var t = typeof ttTool === "function" ? ttTool(x[0]) : null; return t && t.ready && t.href && (typeof ttToolShown !== "function" || ttToolShown(t)); });
    if(window.TT_STAGEM && TT_STAGEM.qrOk && TT_STAGEM.qrOk()) QK.push(["qr", "camera", "QR 읽기", "카메라로 바로"]);
    if(window.TT_GNQ && TT_GNQ.can()){   // v2.254 학년부 담당: 맨 위에 학년부 전달
      bd.insertAdjacentHTML("afterbegin", '<button type="button" class="qaGn"><span>' + icon("megaphone", 22) + "</span><b>학년부 전달</b><small>담임 선생님과 교실 칠판에</small></button>");
      bd.querySelector(".qaGn").onclick = function(){ if(sh && sh.open) sh.close(); TT_GNQ.open(""); };
    }
    if(QK.length) bd.insertAdjacentHTML("beforeend", '<div class="qaK" role="group" aria-label="빠른 길">' + QK.map(function(x){ var t = ttTool(x[0]); return '<a href="' + esc(BASE + t.href) + (x[0] === "short" ? "?new=poll" : "") + '"><span>' + icon(x[1], 24) + "</span><b>" + x[2] + "</b><small>" + x[3] + "</small></a>"; }).join("") + "</div>");
  }
  /* v2.59 찾기: 많이 보는 것 먼저 — 오늘 내 수업 · 급식 · 이번 주 일정 + 바로가기 칩 (적기 시작하면 검색 결과가 그 자리에) */
  function boardWeek(td, end){
    var S = window.TT_SBSIDE; if(!S || !S.board) return [];
    var d = new Date(), L = []; try{ L = S.board(d); var e2 = new Date(end); if(e2.getMonth() !== d.getMonth()) L = L.concat(S.board(e2)); }catch(e){}
    return L.filter(function(x){ return x.d >= td && x.d <= end; });
  }
  /* v2.116 (PLAN_일정층) 이번 주 일정에 🙋 내 일정(내 할 일·연간 업무) · 📅 구글을 층으로 더함 — src 에 층을 적어 묶은 뒤에도 알아봄 */
  function mineWeek(td, end){
    var L = [], y0 = new Date(), ay = y0.getMonth() >= 2 ? y0.getFullYear() : y0.getFullYear() - 1, have = {};
    try{
      var Mt = TT.store.get("tt_mytodo_v1", null); if(Mt && Array.isArray(Mt.items)) Mt.items.forEach(function(x){ if(x.date && !x.done && x.date >= td && x.date <= end) L.push({d: x.date, t: x.text, k: "evt", src: "ly:me"}); });
      var Yr = TT.store.get("tt_year_v1", null); if(Yr && Array.isArray(Yr.items)) Yr.items.forEach(function(it){ if(!it.d || (Yr.done || {})[ay + "|" + it.id]) return; var yy = it.m <= 2 ? ay + 1 : ay, dd = yy + "-" + pad(it.m) + "-" + pad(it.d); if(dd >= td && dd <= end) L.push({d: dd, t: it.title, k: "evt", src: "ly:me"}); });
    }catch(e){}
    L.forEach(function(x){ have[x.d + "|" + String(x.t).replace(/\s/g, "")] = 1; });
    if(window.TTLayers && TTLayers.hasGoogle()) TTLayers.googleItems().forEach(function(g){ if(g.d >= td && g.d <= end && !have[g.d + "|" + String(g.t).replace(/\s/g, "")]) L.push({d: g.d, t: g.t, k: "evt", src: "ly:gg"}); });
    return L.filter(function(x){ return !window.TTLayers || TTLayers.show(x.src === "ly:gg" ? "gg" : "me"); });
  }
  /* v2.123 이번 달 일정 + 달력 — 접었다 펴는 줄 (기본 접힘 · 화면이 길어지지 않게). 날짜를 누르면 그날 목록 + [＋ 이 날 일정] */
  var mo = {open: false, off: 0, pick: ""};
  function monthHTML(td){
    var S = window.TT_SBSIDE; if(!S || !S.month) return "";
    var t = new Date(), D = new Date(t.getFullYear(), t.getMonth() + mo.off, 1), L = [];
    try{ L = S.month(D); }catch(e){}
    var by = {}, mk0 = ymd(D).slice(0, 7), G = myGrades(), rank = {me: 0, gg: 0, off: 1, sch: 1, bd: 2};
    L.forEach(function(x){ var a = x.rg ? x.rg.d : x.d, z = x.rg ? x.rg.to : x.d; for(var c = a, g = 0; c <= z && g < 62; c = addD(c, 1), g++){ if(c.slice(0, 7) === mk0) (by[c] = by[c] || []).push(x); } });
    var rows, head, e7 = addD(td, 6);
    if(mo.open && mo.pick){ rows = (by[mo.pick] || []).slice(); head = md(mo.pick); }
    else{ rows = L.filter(function(x){ var z = x.rg ? x.rg.to : x.d; return mo.off === 0 ? z > e7 : true; }); head = mo.off < 0 ? "이 달 일정" : mo.off ? "이 달 할 일" : "이번 주 이후"; }   // 이번 달은 위 '이번 주 일정'과 겹치지 않게 그다음부터
    rows.sort(function(a, b){ return a.d < b.d ? -1 : a.d > b.d ? 1 : (rank[a.k] || 0) - (rank[b.k] || 0); });
    var mlabel = mo.off ? (D.getMonth() + 1) + "월" : "이번 달";
    var h = '<section class="fc fmon"><h4>' + icon("calendar", 16) + " " + mlabel + " 일정" + '<button type="button" data-mmo2="tog" aria-expanded="' + mo.open + '">' + (mo.open ? "달력 접기 ▴" : "달력 보기 ▾") + "</button></h4>";
    if(mo.open){
      h += '<div class="fmN"><button type="button" data-mmo2="-1" aria-label="이전 달">‹</button><b>' + D.getFullYear() + "년 " + (D.getMonth() + 1) + '월</b><button type="button" data-mmo2="1" aria-label="다음 달">›</button>' + (mo.off ? '<button type="button" class="tdb" data-mmo2="0">오늘</button>' : "") + "</div>";
      h += '<div class="fmG">' + DOW.split("").map(function(x, i){ return '<span class="hd' + (i === 0 ? " su" : i === 6 ? " sa" : "") + '">' + x + "</span>"; }).join("");
      for(var i = 0; i < D.getDay(); i++) h += "<span></span>";
      var last = new Date(D.getFullYear(), D.getMonth() + 1, 0).getDate();
      for(var dd = 1; dd <= last; dd++){
        var k = D.getFullYear() + "-" + pad(D.getMonth() + 1) + "-" + pad(dd), X = by[k] || [], kinds = {}; X.forEach(function(x){ kinds[x.k] = 1; });
        h += '<button type="button" class="d' + (k === td ? " td" : "") + (k === mo.pick ? " pk" : "") + (k < td ? " past" : "") + '" data-mmo2="d:' + k + '">' + dd + '<span class="dots">'
          + ["off", "sch", "bd", "me", "gg"].filter(function(q){ return kinds[q]; }).map(function(q){ return '<span class="dt k-' + q + '"></span>'; }).join("") + "</span></button>";
      }
      h += "</div>";
    }
    var cap = mo.open && mo.pick ? 20 : 5;
    h += '<div class="fmL">' + (mo.open ? '<div class="lh"><span>' + esc(head) + "</span>" + (mo.pick ? '<button type="button" data-mmo2="x" aria-label="날짜 선택 해제">✕</button>' : "") + "</div>" : "")
      + (rows.length ? '<div class="fev">' + rows.slice(0, cap).map(function(x){
          return evRow({d: x.rg ? x.rg.d : x.d, to: x.rg ? x.rg.to : x.d, t: x.t, k: x.k, src: x.k === "me" ? "ly:me" : x.k === "gg" ? "ly:gg" : ""}, td, G, true); }).join("") + "</div>"
          + (rows.length > cap ? '<button type="button" class="fcMore" data-mmo2="tog">+ ' + (rows.length - cap) + "개 더 — 달력에서 날짜별로 보기</button>" : "")
        : none(mo.open && mo.pick ? "이 날은 일정이 없어요." : mo.off === 0 ? "이번 주 이후 이번 달 일정이 없어요." : "일정이 없어요."))
      + (mo.open && plusOn() ? '<button type="button" class="fmAdd" data-mmo2="add">＋ ' + (mo.pick ? md(mo.pick) + " 일정 넣기" : "일정 넣기") + "</button>" : "") + "</div></section>";
    return h;
  }
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("[data-mmo2]"); if(!b || !HOME || !ph()) return;
    e.preventDefault(); var a = b.getAttribute("data-mmo2");
    if(a === "tog") mo.open = !mo.open; else if(a === "add"){ quickAdd(mo.pick || ""); return; }
    else if(a === "x") mo.pick = ""; else if(a === "0"){ mo.off = 0; mo.pick = ""; } else if(a === "1" || a === "-1"){ mo.off += +a; mo.pick = ""; }
    else if(a.indexOf("d:") === 0){ var k = a.slice(2); mo.pick = mo.pick === k ? "" : k; }
    drawHome();
  });
  /* v2.133 '이번 주 전체' 판: 오늘부터 7일의 학사일정 · 업무판 · 내 일정(구글)을 날짜별로 */
  var wf = "all";
  function weekSheetHTML(td){
    var end = addD(td, 6), G = myGrades(), F0 = window.TT_FOCUS, A = [], B = [], M = [];
    try{ A = cal().filter(function(e){ return e.d >= addD(td, -40) && e.d <= end; }); B = boardWeek(td, end); M = room() ? [] : mineWeek(td, end); }catch(e){}
    var src = wf === "sch" ? A : wf === "bd" ? B : wf === "me" ? M : A.concat(B, M);
    var E = group(src).filter(function(g){ return g.to >= td; });
    if(F0) E = E.filter(function(g){ return !F0.hidden(F0.evKey(g.d, g.t), {d: g.d, again: /마감|제출|시험|고사|평가/.test(g.t)}); });
    var L = [["all", "전체"], ["sch", "학사일정"], ["bd", "업무판"]].concat(room() ? [] : [["me", "내 일정"]]);
    var h = '<div class="wkChips" role="group" aria-label="보기 고르기">' + L.map(function(x){ return '<button type="button" data-wf="' + x[0] + '" aria-pressed="' + (wf === x[0]) + '">' + x[1] + "</button>"; }).join("") + "</div>";
    if(!E.length) return h + none(wf === "bd" ? "이번 주 업무판 일정이 없어요." : "이번 주 일정이 없어요.");
    var by = {}, ord = [];
    E.forEach(function(g){ var k = g.d <= td ? td : g.d; if(!by[k]){ by[k] = []; ord.push(k); } by[k].push(g); });
    ord.sort();
    h += '<div class="ls wkL">' + ord.map(function(k){
      return '<div class="r mh">' + (k === td ? "오늘 · " : "") + md(k) + "</div>" + by[k].map(function(g){ return evRow(g, td, G, 0); }).join(""); }).join("") + "</div>";
    return h + '<button type="button" class="other" data-wf="cal">학사일정 전체 보기 ›</button><p class="no wkHint">줄을 누르면 전체 글이 보여요.</p>';
  }
  function openWeek(){
    var td = ymd(new Date()), bd = sheet("이번 주 일정", weekSheetHTML(td));
    if(bd.__wk) return; bd.__wk = 1;
    bd.addEventListener("click", function(e){
      var b = e.target.closest && e.target.closest("[data-wf]");
      if(b){ var v = b.getAttribute("data-wf"); if(v === "cal"){ openCal(); return; } wf = v; bd.innerHTML = weekSheetHTML(td); return; }
      var r = e.target.closest && e.target.closest(".r.ev"); if(r) r.classList.toggle("wrap");
    });
  }
  var wk = [];
  /* v2.137 한눈에형 카드 켜고 끄기(이 기기만: sb_full_hide) · 우리 반 · 챙길 것 · 날씨 카드 */
  var CARDS = [["cls", "오늘 내 수업"], ["meal", "오늘 급식"], ["week", "이번 주 일정"], ["memo", "내 메모"], ["my", "우리 반"], ["care", "챙길 것"], ["wx", "날씨"]];
  function hiddenCards(){ try{ var v = localStorage.getItem("sb_full_hide"); if(v == null) return window.TT && TT.school && TT.school.homeHide ? TT.school.homeHide() : []; var a = JSON.parse(v); return Array.isArray(a) ? a : []; }catch(e){ return []; } }
  function extraCards(HID){
    var h = "", td = ymd(new Date()), wd = new Date().getDay(), wkDay = wd >= 1 && wd <= 5;
    /* 우리 반: 오늘 출결 숫자만(이름은 쓰지 않음) — 담임 반이 있고 생활지도 자료가 있을 때 */
    try{
      var home = TT.roster.home(), G = TT.store.get("tt_guide_v1", null);
      if(HID.indexOf("my") < 0 && home && (home.students || []).length && G && !room()){
        var T = (G.att || {})[td] || {}, ab = 0, lt = 0, ea = 0, any = Object.keys(T).length;
        (home.students || []).forEach(function(st){ var r = T[String(st.no)]; if(!r) return; if(r.t === "A") ab++; else if(r.t === "L") lt++; else ea++; });
        var body = !wkDay ? "오늘은 수업이 없는 날이에요." : any ? '<div class="fcn"><span><b>' + ab + "</b>결석</span><span><b>" + lt + "</b>지각</span><span><b>" + ea + "</b>그 밖</span></div>" : "오늘 출결을 아직 입력하지 않았어요.";
        h += '<section data-fc="my" class="fc' + (wkDay && !any ? " urg" : "") + '"><h4>' + icon("homeroom", 16) + " 우리 반 " + esc(home.name || "") + '<a class="fcGo" href="' + BASE + 'apps/tardy/">출결 ›</a></h4>' + (wkDay && !any ? '<p class="no">' + body + "</p>" : body.charAt(0) === "<" ? body : '<p class="no">' + body + "</p>") + "</section>";
      }
    }catch(e){}
    /* 챙길 것: 다가오는 D-day · 시험 · 부탁함 */
    try{
      if(HID.indexOf("care") < 0){
        var J = TT.joy && TT.joy.on && TT.joy.on() ? TT.joy : null, L = [], urg = false;
        var dd = J && J.dday ? J.dday() : null; if(dd) L.push('<div class="r"><small>D-' + dd.n + "</small><span>" + esc(dd.t) + "</span></div>");
        var ex = J && J.examSoon ? J.examSoon() : null; if(ex){ L.push('<div class="r"><small>D-' + ex.n + "</small><span>" + esc(ex.t) + "</span></div>"); if(ex.n <= 1) urg = true; }
        var aq = window.TT_POCKET && TT_POCKET.ask ? TT_POCKET.ask() : null; if(aq && aq.desk && aq.desk.n) L.push('<div class="r"><small>부탁함</small><span>나에게 온 부탁 ' + aq.desk.n + "건</span></div>");
        var bq = window.TT_POCKET && TT_POCKET.book ? TT_POCKET.book() : null; if(bq){ if(bq.wait) L.push('<div class="r"><small>상담</small><span>상담 신청 ' + bq.wait + "건 확인</span></div>"); if(bq.today.length) L.push('<div class="r"><small>상담</small><span>오늘 상담 ' + bq.today.length + "건 · " + esc(bq.today[0].tm) + "</span></div>"); }
        if(L.length) h += '<section data-fc="care" class="fc' + (urg ? " urg" : "") + '"><h4>' + icon("alarm", 16) + " 챙길 것</h4><div class=\"fev\">" + L.join("") + "</div></section>";
      }
    }catch(e){}
    /* 날씨 (이미 받아 둔 것만 · 없으면 칸을 숨김) */
    try{
      if(HID.indexOf("wx") < 0 && window.TT_WX && TT_WX.data){
        var D = TT_WX.data();
        if(D && isFinite(D.temp)) h += '<section data-fc="wx" class="fc"><h4>' + icon("sun", 16) + " 오늘 날씨<small>" + D.temp + "°</small></h4><div class=\"ml\">" + esc(D.now.tx) + " · 최저 " + D.min + "° / 최고 " + D.max + "°"
          + (D.raining ? " · 지금 비" : D.rain != null ? " · 비 소식" : "") + (D.dust ? " · 미세먼지 " + esc(D.dust[0]) : "") + "</div></section>";
      }
    }catch(e){}
    return h;
  }
  function quickRowHTML(){
    var C = [["ext", "phone", "연락처"], room() ? null : ["safe", "safe", "금고"], ["board", "list", "업무판"], room() ? null : ["ask", "wrench", "부탁함"], ["cal", "school", "학사일정"],
             ["lib", "lib", "자료실"], ["card", "idcard", "학생 카드"], ["tt", "clock", "선생님 시간표"]].filter(Boolean);
    return '<div class="fchH">자주 찾는 곳</div><nav class="fch" aria-label="자주 찾는 곳">' + C.map(function(x){ var bd = ""; if(x[0] === "ask" && window.TT_POCKET && TT_POCKET.ask){ var aq = TT_POCKET.ask(); if(aq) bd = aq.desk ? aq.desk.n : aq.done.length ? "✔" : ""; }   // v2.88 나에게 온 부탁 수 · 끝난 부탁
      return '<button type="button" data-mf="' + x[0] + '">' + icon(x[1], 16) + "<b>" + x[2] + "</b>" + (bd !== "" ? '<em class="bd">' + bd + "</em>" : "") + "</button>"; }).join("") + "</nav>";
  }
  function findHTML(o){
    o = o || {};
    var FH = o.pc || o.full, HID = FH ? hiddenCards() : []; if(o.hide) HID = HID.concat(o.hide);   // v2.150 보드: 칸마다 필요한 카드만
    var d = o.date && /^\d{4}-\d{2}-\d{2}$/.test(o.date) ? new Date(+o.date.slice(0, 4), +o.date.slice(5, 7) - 1, +o.date.slice(8, 10)) : new Date(), td = ymd(d), m = d.getHours() * 60 + d.getMinutes(), h = '<div class="mobF">';   // v2.202 o.date: 한 해 보드에서 고른 날부터 7일
    var NOWTAB = !o.pc && !o.full && !!(window.TT_STAGE && TT_STAGE.phoneBase && TT_STAGE.phoneBase());   // v2.169 '지금' 화면이 있으면 찾기에서 오늘 내 수업 카드는 뺌 · 자주 찾는 곳을 위로
    /* ① 오늘 내 수업 */
    var s0 = h.length;
    var T = []; try{ T = TT.timetable.day(); }catch(e){}
    var cur = T.filter(function(s){ return m >= s.start && m < s.end; })[0], nx = T.filter(function(s){ return s.start > m; })[0];
    var tag = cur ? "지금 " + cur.n + "교시" : nx ? "다음 " + nx.n + "교시 · " + (nx.start - m >= 60 ? Math.floor((nx.start - m) / 60) + "시간 " : "") + ((nx.start - m) % 60) + "분 뒤" : T.length ? "오늘 수업 끝 👏" : "";
    if(NOWTAB) h += quickRowHTML();
    h += '<section data-fc="cls" class="fc"><h4>' + icon("clock", 16) + " 오늘 내 수업" + (tag ? "<small>" + tag + "</small>" : "") + "</h4>";
    h += T.length ? '<div class="ftt">' + T.map(function(s){ var on = s === cur, past = m >= s.end;
        return '<div class="p' + (on ? " on" : "") + (past ? " past" : "") + '"><i>' + s.n + "</i><b>" + esc(cls(s)) + "</b>" + (s.chg ? "<em>교체</em>" : "") + "</div>"; }).join("") + "</div>"
      : none(TT.timetable.has() ? "오늘은 수업이 없어요." : "내 시간표가 아직 없어요.");
    h += "</section>";
    if(HID.indexOf("cls") >= 0 || NOWTAB) h = h.slice(0, s0);
    else if(cur || (nx && nx.start - m <= 10)) h = h.slice(0, s0) + h.slice(s0).replace('<section data-fc="cls" class="fc">', '<section data-fc="cls" class="fc urg">');   // 지금 수업 중이거나 10분 안에 시작이면 강조
    /* ② 오늘 급식 */
    if(HID.indexOf("meal") < 0) h += '<section data-fc="meal" class="fc"><h4>' + icon("meal", 16) + ' 오늘 급식</h4><div class="ml">' + (window.TTMeal ? "불러오는 중…" : "급식은 학교 설정 뒤에 보여요.") + "</div></section>";
    /* ③ 이번 주 일정 (학사일정 + 학교 업무판, 오늘부터 7일) */
    var e7 = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 6), end = ymd(e7), G7 = myGrades();
    /* v2.60 학사일정 + 업무판을 한 번에 정리 (같은 날 같은 내용 한 줄 · 이어지는 날은 기간) */
    var SCH = !window.TTLayers || TTLayers.show("sch");
    var E = group((SCH ? cal().filter(function(e){ return e.d >= addD(td, -40) && e.d <= end; }).concat(boardWeek(td, end)) : []).concat(room() ? [] : mineWeek(td, end))).filter(function(g){ return g.to >= td; });
    /* v2.90 (PLAN_덜어내기) 치운 일정은 빼고, 동그라미로 치우기 · 중요도 표시 */
    var F0 = window.TT_FOCUS, nGone = 0;
    if(F0) E = E.filter(function(g){ var hid = F0.hidden(F0.evKey(g.d, g.t), {d: g.d, again: /마감|제출|시험|고사|평가/.test(g.t)}); if(hid) nGone++; return !hid; });
    wk = E;
    function fRow(g, i){
      var row = evRow(g, td, G7, true); if(!F0) return row;
      var k = F0.evKey(g.d, g.t), lv = F0.level({d: g.d <= td && g.to >= td ? td : g.d, t: g.t, dim: otherGrade(g.t, G7), star: F0.starred(k)});
      return row.replace('class="r ev', 'class="r lv-' + lv + ' ev').replace(">", '><button type="button" class="fcCk" data-fmk="' + i + '" aria-label="' + esc(g.t) + ' 치우기"></button>');
    }
    s0 = h.length;
    var weekUrg = E.some(function(g){ return g.d <= td && g.to >= td && /마감|제출|시험|고사|평가/.test(g.t); });
    h += '<section data-fc="week" class="fc' + (weekUrg ? " urg" : "") + '"><h4>' + icon("calendar", 16) + " 이번 주 일정" + (E.length > 4 ? '<button type="button" data-mf="week">더 보기 ›</button>' : "") + "</h4>";
    if(window.TTLayers && !room()) h += TTLayers.chipsHTML();
    h += E.length ? '<div class="fev">' + E.slice(0, 4).map(fRow).join("") + "</div>"
      : none(nGone ? "깔끔해요! 🦉" : "이번 주 일정이 없어요.");
    if(nGone) h += '<button type="button" class="fcMore" data-fmgone><i class=tti data-ic=broom></i>치운 것 ' + nGone + "</button>";
    h += "</section>";
    if(HID.indexOf("week") >= 0) h = h.slice(0, s0);
    if(!o.pc) h += monthHTML(td);
    /* v2.80 ④ 📝 내 메모 — 📌 고정 먼저 + 최근, 최대 3줄 · 없으면 칸을 숨김 (적는 곳은 홈 '말로 기록' · 검색창 '- 생각') */
    if(!room()){
      var MO = (TT.store.get("tt_memo_v1", null) || {}).items || [];
      MO = MO.filter(function(x){ return x && !x.del; }).sort(function(a, b){ return (!!b.pin - !!a.pin) || (b.at - a.at); });
      if(MO.length && HID.indexOf("memo") < 0) h += '<section data-fc="memo" class="fc fmo"><h4>' + icon("pencil", 16) + ' 내 메모<button type="button" data-mf="memo">전체 ' + MO.length + ' ›</button></h4><div class="fml">'
        + MO.slice(0, 3).map(function(x){ var t = String(x.t || "").split("\n")[0].trim();
            return '<button type="button" data-mmo="' + esc(x.id) + '">' + (x.pin ? "<i><i class=tti data-ic=pin></i></i>" : x.au ? "<i><i class=tti data-ic=mic></i></i>" : "") + "<b>" + esc(t || "소리 메모") + "</b><small>" + esc(window.TT_MEMO ? TT_MEMO.when(x.at) : md(ymd(new Date(x.at)))) + "</small></button>"; }).join("") + "</div></section>";
    }
    if(FH) return h + extraCards(HID) + "</div>";
    /* ④ 바로가기 */
    if(!NOWTAB) h += quickRowHTML();
    return h + "</div>";
  }
  function fillMeal(root){
    root = root || box;
    if(!root || !window.TTMeal || !TTMeal.day) return;
    TTMeal.day(new Date(), function(v){
      var el = root.querySelector(".mobF .ml"); if(!el) return;
      el.innerHTML = v && v.raw ? esc(TTMeal.dishes(v.raw, false).join(" · ")) + (v.cal ? " <small>" + esc(v.cal) + "</small>" : "") : "오늘은 급식이 없어요.";
    });
  }
  /* 전체: 휴대폰에서 쓰는 도구 목록 + 설정 */
  /* v2.169 전체 탭: ① 맨 위 '지금 많이 쓰는 도구' 4칸(시간 따라) ② 우리 반 → 수업 → 학생 → 학교 순서 ③ 맨 아래 'PC에서 쓰는 도구'는 이름만 */
  var NOWSET = {pre: ["timetable", "schoolhub", "inbox", "ask"], hr: ["tardy", "parent", "submit", "roster"], les: ["journal", "remote", "stucard", "voice"], free: ["inbox", "ask", "schoolhub", "lib"], end: ["duty", "tardy", "room", "parent"], post: ["journal", "year", "short", "schoolhub"], off: ["timetable", "year", "schoolhub", "lib"]};
  var NOWLAB = {pre: "일과 전", hr: "조회", les: "수업", free: "공강·점심", end: "종례", post: "퇴근 후", off: "쉬는 날"};
  function nowToolsHTML(){
    var md = window.TT_STAGE && TT_STAGE.mode ? TT_STAGE.mode() : "off", L = (NOWSET[md] || NOWSET.off).map(function(id){ return typeof ttTool === "function" ? ttTool(id) : null; })
      .filter(function(t){ return t && t.ready && t.href && (typeof ttToolShown !== "function" || ttToolShown(t)); });
    if(!L.length) return "";
    return '<section class="mobNow"><h3>지금 많이 쓰는 도구 <small>' + NOWLAB[md] + ' · 자동</small></h3><div class="g">' + L.map(function(t){ return '<a href="' + esc(BASE + t.href) + '"><span>' + tIcon(t.id, t.icon, 20) + "</span><b>" + esc(t.short || t.name) + "</b></a>"; }).join("") + "</div></section>";
  }
  function pcToolsHTML(){
    var L = (typeof TT_TOOLS !== "undefined" ? TT_TOOLS : []).filter(function(t){ return t.pc && t.ready && t.href && !t.in && (typeof ttMenuShown !== "function" || ttMenuShown(t.menu)); });
    if(!L.length) return "";
    return '<details class="mobPc"><summary>' + icon("doc", 16) + " PC에서 쓰는 도구 " + L.length + '개 <small>이름만</small></summary><p>' + L.map(function(t){ return "<span>" + esc(t.short || t.name) + "</span>"; }).join("") + "</p><em>컴퓨터에서 열어 쓰는 도구예요. 휴대폰에서는 열지 않아요.</em></details>";
  }
  function allHTML(){
    var PRI = {homeroom: 0, "class": 1, student: 2, school: 3};
    var M = (typeof TT_MENUS !== "undefined" ? TT_MENUS : []).filter(function(m){ return m.id !== "home" && m.id !== "settings" && (typeof ttMenuShown !== "function" || ttMenuShown(m.id)); }).sort(function(a, b){ return (PRI[a.id] == null ? 9 : PRI[a.id]) - (PRI[b.id] == null ? 9 : PRI[b.id]); });
    var h = nowToolsHTML() + M.map(function(m){
      var L = (typeof TT_TOOLS !== "undefined" ? TT_TOOLS : []).filter(function(t){ return t.menu === m.id && t.ready && t.href && !t.in && (typeof ttToolShown !== "function" || ttToolShown(t)); });
      if(!L.length) return "";
      return '<section><h3>' + esc(m.name) + '</h3><div class="g">' + L.map(function(t){ return '<a href="' + esc(BASE + t.href) + '"><span>' + tIcon(t.id, t.icon, 20) + "</span><b>" + esc(t.short || t.name) + "</b></a>"; }).join("") + "</div></section>";
    }).join("");
    h += pcToolsHTML();
    h += '<section><h3>설정</h3><div class="g">'
      + [["short", "🧷", "바로가기"], ["start", "🧳", "시작 세팅"], ["look", "🎨", "꾸미기"], ["help", "❓", "도움·의견"]].map(function(x){ return '<button type="button" data-mh="' + x[0] + '"><span>' + tIcon(null, x[1], 20) + "</span><b>" + x[2] + "</b></button>"; }).join("") + "</div></section>";
    h += '<button type="button" class="mobCredit" data-mcredit title="제작 히스토리 보기">쌤 노트 v' + esc(TT.VERSION) + ' · 제작 jidangmath × Claude</button>';   // v2.127.2 버전·히스토리는 전체 맨 아래에만 (홈·찾기에서는 뺌)
    return h;
  }
  document.addEventListener("click", function(e){ var c = e.target.closest && e.target.closest("[data-mcredit]"); if(!c) return; e.preventDefault(); var cr = document.getElementById("sbCredit"); if(cr) cr.click(); });
  var nav = null, box = null;
  function drawHome(){
    if(!HOME) return;
    var on = ph(); R.classList.toggle("mob", on);
    if(!on){ if(nav) nav.hidden = true; if(box) box.hidden = true; R.removeAttribute("data-mv"); return; }
    if(!nav){ nav = document.createElement("nav"); nav.id = "mobNav"; nav.setAttribute("aria-label", "휴대폰 메뉴"); document.body.appendChild(nav); }
    nav.hidden = false; nav.innerHTML = navHTML();
    var v = view(); R.setAttribute("data-mv", v);
    var pl = plusOn(); nav.style.setProperty("--mn", pl ? 4 : 3);
    nav.style.setProperty("--mi", TABS.map(function(t){ return t[0]; }).indexOf(v) + (pl && v === "all" ? 1 : 0));   // ＋ 칸이 찾기 다음에 끼므로 전체는 한 칸 더   // v2.106 탭 표시가 미끄러져 따라감
    hintLater();
    if(!box){ box = document.createElement("div"); box.id = "mobView"; var hero = document.getElementById("sbHero"); (hero && hero.parentNode ? hero.parentNode : document.body).insertBefore(box, hero ? hero.nextSibling : null); }
    var fullW = v === "write" && R.getAttribute("data-hv") === "full";                  // v2.136 한눈에형: 홈 탭에도 찾기 탭의 카드를 이어 붙임
    box.hidden = v === "write" && !fullW;
    box.innerHTML = v === "find" ? findHTML() : fullW ? findHTML({pc: 0, full: 1}) : v === "all" ? allHTML() : "";
    if(v === "find" || fullW) fillMeal();
    var q = document.getElementById("sbQ2");
    if(q){ q.placeholder = v === "find" ? "선생님 · 내선 · 일정 · 학생 · 문서 찾기" : "적기 · 찾기 — 예: 3번 지각, + 내일 회의"; }
  }

  /* ── 도구 화면: 얇은 머리줄 ── */
  var head = null;
  function here(){
    var m = location.pathname.match(/\/apps\/([^\/]+)\//), id = m ? m[1] : "";
    if(id === "sguide") id = /[?&]tab=book/.test(location.search) ? "booking" : /[?&]tab=counsel/.test(location.search) ? "counsel" : "gquick";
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

  function goTab(id){
    var h = id === "write" ? "" : id;
    if(view() !== id){ if(h) location.hash = h; else history.pushState(null, "", location.pathname + location.search); }
    if(window.TT_STAGE && TT_STAGE.sync){ TT_STAGE.sync(); window.dispatchEvent(new Event("tt-home-change")); }   // v2.170 pushState 는 hashchange 가 없어서 홈으로 돌아와도 '지금' 화면이 안 켜지던 문제
    drawHome(); window.scrollTo(0, 0);
  }

  /* ── v2.106 옆으로 밀어 탭 바꾸기 (홈 ↔ 찾기 ↔ 전체, 양 끝은 순환) ──
     왼쪽으로 밀면 오른쪽 탭, 오른쪽으로 밀면 왼쪽 탭. 첫 화면의 세 탭에서만.
     입력칸 · 가로로 넘기는 영역 · 떠 있는 창에서는 하지 않고, 화면 맨 가장자리는 휴대폰의 '뒤로 가기'에 양보합니다. */
  var EDGE = 24, sw = null;
  function blocked(el){
    if(document.querySelector("dialog[open]")) return true;
    if(!el || !el.closest || el.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),dialog,[role="dialog"],canvas,[data-noswipe]')) return true;
    for(; el && el !== document.body && el !== R; el = el.parentElement){
      var c = getComputedStyle(el);
      if(c.position === "fixed" && el.id !== "mobNav") return true;
      if(/(auto|scroll)/.test(c.overflowX) && el.scrollWidth > el.clientWidth + 4) return true;
    }
    return false;
  }
  function slide(dir){
    var L = ["sbHero", "mobView", "sbHome"].map(function(i){ return document.getElementById(i); }).filter(function(e){ return e && e.offsetParent; });
    L.filter(function(e){ return !L.some(function(p){ return p !== e && p.contains(e); }); }).forEach(function(e){
      /* transform 은 쓰지 않습니다: transform 이 걸린 조상 안의 position:fixed(＋ 할 일 적기 줄)는 화면이 아니라 그 조상 기준이 되어 가운데로 떴다 내려옵니다. left+opacity 로만 움직입니다. */
      if(e.animate){
        var pos = getComputedStyle(e).position, keep = e.style.position;
        if(pos === "static") e.style.position = "relative";
        var an = e.animate([{left: (dir * 48) + "px", opacity: .25}, {left: "0px", opacity: 1}], {duration: 220, easing: "cubic-bezier(.2,.8,.3,1)"});
        var done = function(){ if(pos === "static") e.style.position = keep; };
        an.onfinish = done; an.oncancel = done;
      }
    });
  }
  function step(dir){
    var ids = TABS.map(function(t){ return t[0]; }), id = ids[(ids.indexOf(view()) + dir + ids.length) % ids.length];
    try{ sessionStorage.setItem("mob_from", id); }catch(x){}
    if(document.activeElement && document.activeElement.blur) document.activeElement.blur();
    goTab(id); if(!(window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches)) slide(dir);
    hintDone();
  }
  if(HOME){
    document.addEventListener("touchstart", function(e){
      sw = null; if(!ph() || e.touches.length !== 1) return;
      var p = e.touches[0]; if(p.clientX < EDGE || p.clientX > window.innerWidth - EDGE || blocked(e.target)) return;
      sw = {x: p.clientX, y: p.clientY, at: Date.now(), side: false};
    }, {passive: true});
    document.addEventListener("touchmove", function(e){
      if(!sw) return; if(e.touches.length !== 1){ sw = null; return; }
      var dx = e.touches[0].clientX - sw.x, dy = e.touches[0].clientY - sw.y;
      if(!sw.side){
        if(Math.abs(dy) > 12 && Math.abs(dy) >= Math.abs(dx)){ sw = null; return; }   // 위아래 스크롤
        if(Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.6) sw.side = true;
      }
      if(sw.side && e.cancelable) e.preventDefault();
    }, {passive: false});
    document.addEventListener("touchend", function(e){
      var s = sw; sw = null; if(!s || !s.side) return;
      var dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y, quick = Date.now() - s.at < 300;
      if(Math.abs(dx) < (quick ? 50 : 90) || Math.abs(dx) < Math.abs(dy) * 1.6) return;
      if(e.cancelable) e.preventDefault();                                             // 민 손가락이 '누르기'가 되지 않게
      step(dx < 0 ? 1 : -1);
    }, {passive: false});
    document.addEventListener("touchcancel", function(){ sw = null; }, {passive: true});
  }

  /* 처음 한 번만: 쌤비의 밀기 안내 */
  var HK = "tt_swipe_hint_v1", hint = null, hintT = 0;
  function seen(){ try{ return !!localStorage.getItem(HK); }catch(e){ return true; } }
  function hintDone(){ clearTimeout(hintT); try{ localStorage.setItem(HK, "1"); }catch(e){} if(hint){ hint.remove(); hint = null; } }
  function hintLater(){
    if(hint || hintT || seen()) return;
    hintT = setTimeout(function(){
      hintT = 0;
      if(!ph() || seen()) return;
      if(document.hidden || document.querySelector("dialog[open]")){ hintLater(); return; }   // 다른 창이 닫힌 뒤에
      hint = document.createElement("button"); hint.type = "button"; hint.id = "mobHint";
      hint.innerHTML = '<i aria-hidden="true"><i class=tti data-ic=owl></i></i><span><b>옆으로 밀어 보세요 ↔</b>홈 · 찾기 · 전체가 빙글 돌아요</span><em aria-hidden="true">✕</em>';
      hint.onclick = hintDone; document.body.appendChild(hint);
      hintT = setTimeout(hintDone, 9000);
    }, 1500);
  }

  /* 아래에서 올라온 판: 맨 위에서 아래로 밀면 닫힘 */
  function pullClose(d){
    var p = null;
    function back(){ d.style.transition = "transform .18s"; d.style.transform = ""; }
    d.addEventListener("touchstart", function(e){
      p = null; if(e.touches.length !== 1 || e.target.closest("input,textarea,select")) return;
      if(!e.target.closest(".shHd") && d.scrollTop > 0) return;
      p = {x: e.touches[0].clientX, y: e.touches[0].clientY, dy: 0, on: false}; d.style.transition = "none";
    }, {passive: true});
    d.addEventListener("touchmove", function(e){
      if(!p) return;
      var dx = e.touches[0].clientX - p.x, dy = e.touches[0].clientY - p.y;
      if(!p.on){ if(dy > 8 && dy > Math.abs(dx)) p.on = true; else if(dy < -8 || Math.abs(dx) > 12){ p = null; return; } else return; }
      p.dy = Math.max(0, dy); d.style.transform = "translateY(" + p.dy + "px)"; if(e.cancelable) e.preventDefault();
    }, {passive: false});
    function end(e){
      if(!p) return; var s = p; p = null;
      if(s.on && e.type === "touchend" && s.dy > 90){ if(e.cancelable) e.preventDefault(); d.close(); d.style.transform = ""; }
      else back();
    }
    d.addEventListener("touchend", end, {passive: false}); d.addEventListener("touchcancel", end, {passive: true});
    d.addEventListener("close", function(){ p = null; d.style.transform = ""; });
  }

  /* ── 누르기 ── */
  document.addEventListener("click", function(e){
    if(!ph() && !(e.target.closest && e.target.closest("#sbHome .mobF"))) return;   // v2.136 PC 한눈에형 카드도 같은 판을 엶
    if(e.target.closest && e.target.closest("[data-mplus]")){ e.preventDefault(); quickAdd(view() === "find" && mo.open ? mo.pick : ""); return; }
    var a = e.target.closest("[data-mf],[data-mh],[data-mt],[data-mmo],#mobView a[href],#mobHead .bk");
    if(!a) return;
    if(a.matches("#mobHead .bk")){                                       // 뒤로: 쌤 노트 안에서 왔으면 브라우저 뒤로, 아니면 원래 탭
      if(document.referrer && document.referrer.indexOf(location.origin) === 0 && history.length > 1){ e.preventDefault(); history.back(); }
      return;
    }
    if(a.dataset.mt){                                                    // 탭
      try{ sessionStorage.setItem("mob_from", a.dataset.mt); }catch(x){}
      if(HOME){ e.preventDefault(); goTab(a.dataset.mt); }
      return;
    }
    try{ sessionStorage.setItem("mob_from", view()); }catch(x){}
    if(a.dataset.mh){ e.preventDefault(); if(a.dataset.mh === "short"){ if(window.TT_SHORT) TT_SHORT.open(); } else if(window.TT_HUB) TT_HUB.open(a.dataset.mh); return; }
    if(a.dataset.mmo || a.dataset.mf === "memo"){ e.preventDefault(); if(window.TT_MEMO) TT_MEMO.open(a.dataset.mmo || ""); else TT.ui.toast("메모장을 여는 중이에요 — 잠시 뒤 다시 눌러 주세요"); return; }   // v2.80
    var f = a.dataset.mf; if(!f) return;
    if(f === "rec"){ e.preventDefault(); TT.notes.quick({src: "빠른 기록"}); return; }
    e.preventDefault();
    if(f === "ext" && window.TT_STAGEM && ph()){ TT_STAGEM.contacts(); return; }   // v2.169 휴대폰: 연락처는 올라오는 판(지문 한 번)
    var go = {ext: "apps/school/?tab=ext", board: "apps/school/?tab=board", safe: "apps/school/?tab=safe", lib: "apps/lib/", card: "apps/stucard/", ask: "apps/ask/"}[f];
    if(go){ location.href = BASE + go; return; }
    if(f === "today") openToday(); else if(f === "cal") openCal(); else if(f === "week") openWeek(); else if(f === "tt") openTT("");
  });
  document.addEventListener("click", function(e){                       // v2.116 층 칩
    if(!HOME || !ph() || !window.TTLayers || !e.target.closest || !e.target.closest(".lyChips")) return;
    e.preventDefault(); TTLayers.onClick(e.target);
  });
  window.addEventListener("tt-layer-change", function(){ if(HOME && ph() && view() === "find") drawHome(); });
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("[data-fmk],[data-fmgone]"); if(!b || !window.TT_FOCUS) return;
    e.preventDefault();
    if(b.hasAttribute("data-fmgone")){ TT_FOCUS.open(); return; }
    var g = wk[+b.getAttribute("data-fmk")]; if(g) TT_FOCUS.hide(TT_FOCUS.evKey(g.d, g.t), {d: g.d});
  });
  window.addEventListener("tt-focus-change", function(){ if(HOME) drawHome(); });
  window.addEventListener("tt-hv", function(){ if(R.getAttribute("data-hv") === "full") mo.open = true; if(HOME) drawHome(); });   // v2.136 한눈에형이면 달력을 펼쳐 둠
  window.addEventListener("tt-short-change", function(){ if(HOME) drawHome(); });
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
  window.TT_MOB = {CARDS: CARDS, cards: function(o){ return findHTML(o || {pc: 1}); }, fillMeal: fillMeal, redraw: function(){ drawHome(); }, quickAdd: quickAdd, open: function(k, a){ if(k === "today") openToday(); else if(k === "cal") openCal(); else if(k === "tt") openTT(a || ""); }, draw: draw, on: ph};
})();
