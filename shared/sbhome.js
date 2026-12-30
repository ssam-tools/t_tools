/* 쌤 노트 v2.0 · 쌤비 홈 (PLAN_ssambi 3~6단계)
   ⋯ → 화면 꾸미기 → 첫 화면 [쌤비 홈]일 때만 그립니다(<html data-ui="ssambi">). [업무판]이면 아무것도 하지 않습니다.
   구글 첫 화면처럼: ① 쌤비 + 한마디(상황에 따라 소품이 바뀜) ② 검색창 하나(찾기·한 줄 입력·말로 기록) ③ 지금 카드
                     ④ 오늘 할 일(입력한 자료에서 저절로 생기고, 끝내면 사라짐 → 0개면 퇴근 도장) ⑤ 바로가기 6개
   - 자료와 규칙은 업무판 첫 화면과 똑같습니다: shared/today.js 의 TT_TODAY.home()을 읽기만 합니다.
   - 메뉴 화면(#class …)·설정·모든 창은 업무판과 같은 코드를 쓰고, 모양만 shared/v2.css 가 맞춥니다.
   - 첫 화면에는 학생 이름을 쓰지 않습니다(숫자만, 눌러야 이름). 교실 기기(전자칠판) 모드에서는 업무판 그대로. */
(function(){
  "use strict";
  if(!window.TT || window.TT_SBHOME) return;
  var host = document.getElementById("sbHome"); if(!host) return;
  var R = document.documentElement, ART = window.TT_SBART;
  var MAX = 5, st = {listen: false, more: false};
  function fitMax(){ var h = window.innerHeight; MAX = h < 700 ? 4 : 5; }   // 스크롤 없이: 화면 높이에 맞춰 할 일 줄 수
  fitMax(); window.addEventListener("resize", function(){ soon(); });
  var DOW = "일월화수목금토";

  function on(){ return R.getAttribute("data-ui") === "ssambi" && !(TT.classroom && TT.classroom.locked) && !!window.TT_TODAY && !!TT_TODAY.home; }   // v2.11.4 교실 기기도 (할 일 없이)
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function hm(min){ return Math.floor(min / 60) + ":" + pad(min % 60); }
  function clockTxt(d){ var H = d.getHours(); return (H < 12 ? "오전 " : "오후 ") + ((H % 12) || 12) + ":" + pad(d.getMinutes()); }
  function josa(w, a, b){ var c = String(w).charCodeAt(String(w).length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? a : b; }   // 받침 있으면 a
  /* v2.136 첫 화면 보기 방식: 브리핑형(brief, 기본) · 한눈에형(full) — 이 기기에만 기억(백업·동기화 안 함) */
  function hv(){ try{ if(typeof ttIsPhone === "function" && ttIsPhone()) return "brief"; return localStorage.getItem("sb_home_view") === "full" ? "full" : "brief"; }catch(e){ return "brief"; } }
  function setHv(v){ try{ localStorage.setItem("sb_home_view", v === "full" ? "full" : "brief"); }catch(e){} R.setAttribute("data-hv", v === "full" ? "full" : "brief"); window.dispatchEvent(new CustomEvent("tt-hv")); render(); }
  function hvSw(){ var v = hv(); return '<div class="hvSw" role="group" aria-label="첫 화면 보기"><button type="button" data-hv="brief" aria-pressed="' + (v === "brief") + '">오늘</button><button type="button" data-hv="full" aria-pressed="' + (v === "full") + '">한 해</button></div>'; }
  function menuOk(id){ return typeof ttMenuShown !== "function" || ttMenuShown(id); }

  /* ── 아이콘 (선 아이콘 한 종류: 굵기 1.8 · 둥근 끝) ── */
  function ic(d, s){ return '<svg viewBox="0 0 24 24" width="' + (s || 22) + '" height="' + (s || 22) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + "</svg>"; }
  var I = ART && ART.ICONS ? ART.ICONS : {};   // 선 아이콘은 shared/sbart.js 한 곳에서

  window.TT_SBICON = function(name, size){ return I[name] ? ic(I[name], size) : ""; };   // 다른 화면에서도 같은 아이콘을 쓰게

  /* ── 쌤비가 지금 들 소품과 한마디 (앞에 있는 상황이 이김) ── */
  function season(){
    var lk = R.getAttribute("data-look");
    if(lk === "spring" || lk === "summer" || lk === "autumn" || lk === "winter") return lk;
    var m = new Date().getMonth() + 1; return m >= 3 && m <= 5 ? "spring" : m >= 6 && m <= 8 ? "summer" : m >= 9 && m <= 11 ? "autumn" : "winter";
  }
  function prepStep(){ var a = document.querySelector("#prep .pi"); return a ? a.textContent.replace(/^\d+\.\s*/, "").replace(/^[^\s가-힣A-Za-z0-9★]+\s*/, "").replace(/\s*\(.*\)$/, "") : ""; }
  function prepGo(){ var a = document.querySelector("#prep .pi"); if(!a) return false; a.click(); return true; }
  function pick(H){
    var d = new Date(), w = d.getDay(), wk = w >= 1 && w <= 5, m = d.getHours() * 60 + d.getMinutes(), N = H.now, T = H.tasks;
    var J = TT.joy && TT.joy.on && TT.joy.on() ? TT.joy : null, dd = J && J.dday ? J.dday() : null;
    var urgent = T.filter(function(x){ return x.lv === "hi" && /^(오늘|지남|종례|지금|D-[01])$/.test(String(x.n)); });
    var nxt = N.has && !N.cur && N.n ? N : null, cnt = T.length, deco = J ? season() : "";
    function r(item, line, sub, o){ o = o || {}; return {item: item, deco: deco, open: !!o.open, sleep: !!o.sleep, listen: !!o.listen, line: line, sub: sub || ""}; }
    if(TT.classroom){                                                   // 교실 기기: 내 할 일·퇴근 도장 없이 수업 안내만
      var who = TT.classroom.name || "";
      /* v2.81.3 교실 기기에 시간표·명렬표가 안 왔을 때: 다른 보관함 ID로 열었거나, 내 기기가 아직 보관함에 올리지 않은 것 → 이유를 바로 알려 줌 */
      var noTT = !N.has, noRo = false; try{ noRo = !TT.roster.classes().some(function(c){ return c.students && c.students.length; }); }catch(e){}
      if(noTT || noRo) return r("book", (noTT && noRo ? "시간표와 명렬표가" : noTT ? "시간표가" : "명렬표가") + " 이 보관함에 없어요.", "내 기기(교무실 PC)의 설정 → 시작 세팅 → 내 기기 연결에 나오는 보관함 ID로 열었는지 확인해 주세요. 이름 + 번호로 열면 저절로 맞아요.");
      var pn = N.prog && N.prog.now ? N.prog.now : N.unit || "";          // v2.81 내 수업을 말풍선에서 바로
      if(N.cur) return r("shh", N.n + "교시 " + N.cls + " 수업 중이에요.", (pn ? "이번 차시: " + pn + " · " : "") + "끝까지 " + N.left + "분");
      if(N.has && N.n) return r("book", (who ? who + " 선생님, " : "") + "다음은 " + N.n + "교시 " + N.cls + (pn ? " · " + pn : "") + "이에요.", (N.left <= 180 ? N.left + "분 뒤 시작 · " : "") + "아래 단추로 그 반 교과서를 열어요.");
      return r("book", (who ? who + " 선생님, " : "") + (N.has && N.count ? "오늘 남은 수업이 없어요." : "수업을 시작해요."), "교과서를 열고, 끝나면 위쪽 띠에서 잠가요.");
    }
    var pr = prepStep(); if(pr) return r("paper", "시작 준비: " + pr, "말풍선을 누르면 바로 해요.");   // 예전 "시작 준비" 줄 대신
    if(st.listen) return r("listen", "듣고 있어요.", "말하면 오른쪽에 적혀요.", {listen: true});
    if(!urgent.length && wk && d.getHours() >= 12 && J){                 // v2.8: 급한 일만 없으면 퇴근 도장 (남은 일은 내일 해도 됨)
      var sk = J.streak ? J.streak() : 0;
      if(J.stamped()) return r("stamp", (cnt ? "급한 일 끝! " : "오늘 할 일 끝! ") + "수고 많으셨어요.", "이번 달 퇴근 도장 " + J.monthStamps() + "개" + (sk >= 2 ? " · " + sk + "일 연속" : ""));
      if(d.getHours() >= 14 || !cnt) return r("stamp", (cnt ? "급한 일은 없어요. " : "오늘 할 일 끝! ") + "퇴근 도장 찍을까요?", cnt ? "남은 " + cnt + "개는 내일 해도 돼요." : "");
    }
    if(urgent.length) return r("alarm", "‘" + urgent[0].t + "’" + josa(urgent[0].t, "을", "를") + " 오늘 꼭 챙겨요.", urgent.length > 1 ? "급한 일이 " + urgent.length + "개 있어요." : "");
    if(N.cur) return r("shh", N.n + "교시 " + N.cls + " 수업 중이에요.", "끝까지 " + N.left + "분");
    if(nxt && nxt.left <= 15) return r("book", nxt.left + "분 뒤 " + nxt.n + "교시 " + nxt.cls + (nxt.subj ? " " + nxt.subj : "") + " 수업이에요.", nxt.prog && nxt.prog.now ? "이번 차시: " + nxt.prog.now : (nxt.unit ? "단원: " + nxt.unit : ""));
    if(wk && m >= 720 && m < 780){ var ml = ""; try{ ml = window.TTMeal ? TTMeal.todayText() : ""; }catch(e){} return r("spoon", "점심시간이에요. 맛있게 드세요!", ml || (cnt ? "오후에 챙길 일 " + cnt + "개" : "")); }
    /* v2.8: 새로 바뀐 점(업데이트 후 첫날) · 금요일 한 주 결산 · 백업 30일 */
    var NEWS = {"2.100.0": ["홈 바로가기를 직접 골라요 — 휴대폰은 6칸을 길게 누르기 · PC는 검색창 아래 한 줄 ✏️", "설정 → 꾸미기 → 바로가기에서도 바꿀 수 있어요"], "2.81.0": ["✏️ 교과서 판서는 수업이 끝나면 지워져요 — 남길 쪽만 고정 · 쪽 번호를 누르면 숫자판", "교실 기기: 홈에 오늘 내 수업 · 모든 화면에 왼쪽 메뉴 · 수업 모드 한 번에 잠그기"], "2.45.0": ["홈에도 왼쪽 메뉴 · 오른쪽에 내 시간표와 작은 달력", "시간표의 ↻ 교체 확인으로 나이스와 비교해 이번 주 교체를 반영해요"], "2.44.0": ["쌤비 브리핑 — 말풍선이 지금 할 일을 단추와 함께 알려 줘요", "검색창에 '3번 지각'처럼 적으면 바로 출결에 저장돼요"], "2.41.0": ["모든 메뉴 화면 맨 위에도 학교·날짜·시각 · ☆ 자주 가는 사이트 · ⋯ 설정이 늘 보여요"], "2.39.0": ["제작 히스토리 — 맨 아래 '쌤 노트 v… · 제작 jidangmath × Claude'를 누르면 쌤 노트가 걸어온 길(큰 변화 화면·모든 버전)을 볼 수 있어요"], "2.38.0": ["교과서 수업 모드 아래 수업 길 6단계 줄(Shift+1~6) · 다시 꺼내기 자동 · 1분 설명 미션 · 발표 번호 뽑기", "수업 모드 위 도구(이 차시 앱 안에 띄우기·학생에게 QR) · 빈 그래프판 · 수학 실험실 6개 · ✍️ 기록에 오늘 쓴 도구 문구"], "2.37.0": ["수업 → 교과 칸(수학)에 수업 길 — 45분 6단계 수업 자료 견본 3단원 (소인수분해·피타고라스·이차방정식)"], "2.36.0": ["고1 수학 노트: 공통수학1·2 전체(7단원 · 소단원 17개) 채움 — 왼쪽 목록에서 검토 표시 ✔"], "2.35.0": ["수업 → 교과 칸(수학)에 고1 수학 노트(교사용) 견본 — 학생이 고1 내용을 물어볼 때 바로 답하기 (다항식 단원)"], "2.34.0": ["지당 노트 퀘스트에 고교 과목 고르기 연습 (꿈·끌린 직업 → 계열 → 과목 바구니)", "공부 Gym 반 현황판 지당 노트 탭에 학생의 희망 계열·과목 수"], "2.33.0": ["새 학생 프로그램: 지당 노트 — 지금 당장, 변화의 시작! (학생 프로그램에서 QR)", "⋯ → 도장판에 '나의 지당' · 공부 Gym 반 현황판에 지당 현황·선물 코드"], "2.13.0": ["새 기능: 쌤비 이야기 — 말풍선을 누르면 다음 이야기", "설정 → 쌤비 이야기에서 학교 소식을 모든 선생님께"], "2.10.3": ["학기초 세팅에서 급식(나이스)·학교 업무판 주소도 함께 배포", "문서 찾기가 찾은 글자를 정확히 칠해요"], "2.8.0": ["새 기능: 퇴근 도장은 급한 일만 없으면!", "쌤비 소품 · 연속 도장 · 우리 반 나무 · 앱 설치하기(쌤비 아이콘) — ⋯ 메뉴에서"], "2.10.2": ["새 도구: 학교 → 자료실 → 짧은 주소 (g/?수학1 · QR)", "문서 도우미 목록이 접혀서 한눈에 보여요"], "2.10.1": ["새 기능: 교실 전자칠판을 이름 + 숫자 6자리로 열어요", "설정 → 시작 세팅 → 내 기기 연결 → 교실 전자칠판에서 열기에서 번호를 정하세요"], "2.10.0": ["새 기능: 교실 전자칠판을 이름 + 숫자 6자리로 열어요", "설정 → 시작 세팅 → 내 기기 연결 → 교실 전자칠판에서 열기에서 번호를 정하세요"]}, nv = NEWS[TT.VERSION];
    if(nv && m >= 300){ var sk = "sn_news_seen", sv0 = ""; try{ sv0 = localStorage.getItem(sk) || ""; }catch(e){}
      var td = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
      if(sv0.indexOf(TT.VERSION + "|") !== 0){ try{ localStorage.setItem(sk, TT.VERSION + "|" + td); }catch(e){} sv0 = TT.VERSION + "|" + td; }
      if(sv0 === TT.VERSION + "|" + td) return r("paper", nv[0], nv[1]); }
    if(J && w === 5 && d.getHours() >= 14 && d.getHours() < 18 && J.weekSaved && J.weekSaved() >= 10){ var ws = J.weekSaved(); return r("stamp", "이번 주 쌤 노트로 " + (ws >= 60 ? Math.floor(ws / 60) + "시간 " + (ws % 60 ? ws % 60 + "분" : "") : ws + "분") + " 아꼈어요!", "한 주 수고 많으셨어요." + (cnt ? " 남은 일 " + cnt + "개" : "")); }
    if(wk && m >= 300 && TT.backup && TT.backup.hasData() && !(typeof ttIsPhone === "function" && ttIsPhone())){ var bd = TT.backup.daysSince(); if(bd === null || bd >= 30) return r("paper", bd === null ? "아직 백업을 안 했어요." : "백업한 지 " + bd + "일 됐어요.", "설정 → 백업·새 학년 → 전체 백업 저장 (파일 하나로)"); }   // v2.55 휴대폰은 백업 안내 없음 (PC에서)
    if(m < 300) return r("night", "늦은 시간이에요." + (wk && N.count ? " 오늘 수업 " + N.count + "시간" : ""), cnt ? "챙길 일 " + cnt + "개는 아침에 봐요. 푹 쉬세요." : "푹 쉬세요.", {sleep: true});   // 자정~새벽 5시
    if(wk && m < 540) return r("coffee", "좋은 아침이에요!" + (N.count ? " 오늘 수업 " + N.count + "시간" : ""), cnt ? "오늘 챙길 일 " + cnt + "개예요." : "오늘 챙길 일은 아직 없어요.");
    if(J && J.examNear && J.examNear()) return r("redpen", "시험 기간이에요. 조금만 힘내요!", cnt ? "챙길 일 " + cnt + "개" : "");
    var es = J && J.examSoon && J.examSoon(); if(es && wk) return r("calendar", es.t + " D-" + es.n, cnt ? "챙길 일 " + cnt + "개" : "");
    var mo = d.getMonth() + 1, dt = d.getDate();
    if((mo === 2 && dt >= 20) || (mo === 3 && dt <= 14)) return r("paper", "새 학년이에요. 명렬·시간표를 넣어 주세요.", "");
    if(dd && /방학/.test(dd.t) && dd.n <= 21) return r("calendar", dd.t + "까지 D-" + dd.n + "!", cnt ? "그 전에 챙길 일 " + cnt + "개" : "");
    if(!wk) return r("night", "주말이에요. 쉬어 가세요.", cnt ? "" : "", {sleep: true});
    if(d.getHours() >= 18) return r("night", "오늘도 수고하셨어요. 푹 쉬세요.", cnt ? "" : "", {sleep: true});
    var line = cnt ? "오늘 챙길 일이 " + cnt + "개 있어요." : "지금 챙길 일은 없어요.";
    var sub = nxt ? "다음은 " + nxt.n + "교시 " + nxt.cls + " (" + nxt.t + ")" : (dd ? dd.t + "까지 D-" + dd.n : "");
    return r("", line, sub, {open: true});
  }

  /* ── v2.44 쌤비 브리핑: 말풍선 하나에 [지금 가장 중요한 한 가지 + 바로 누를 단추] · 다음 · 놓친 것 ──
     우선순위: 듣는 중·시작 준비 > 지금 수업 > 방금 끝난 수업 진도 묻기 > 곧 수업(10분 안) > 급한 일 > 그 밖의 한마디(pick).
     놓친 것으로 올린 할 일은 아래 '오늘 할 일' 목록에서 빼서 같은 일이 두 번 보이지 않게 합니다. */
  var BA = [], BC = [], briefKeys = {};
  var URG = /^(오늘|지남|종례|지금|D-[01])$/;
  function tKey(x){ return x ? (x.kind || "") + "|" + (x.id || x.i || "") + "|" + x.t : ""; }
  function clsLine(n, cls, subj){ return n + "교시 " + cls + (subj ? " " + subj : ""); }
  function brief(H, P){
    var d = new Date(), m = d.getHours() * 60 + d.getMinutes(), wk = d.getDay() >= 1 && d.getDay() <= 5, N = H.now || {}, T = H.tasks || [];
    var J = TT.joy && TT.joy.on && TT.joy.on() ? TT.joy : null;
    var b = {lab: "", head: P.line, sub: P.sub, acts: [], next: "", miss: [], kind: "say"}, used = null, headMiss = false;
    BA = []; BC = []; briefKeys = {};
    function act(t, fn, pri, href){ BA.push(fn || null); b.acts.push([t, pri ? 1 : 0, href || "", BA.length - 1]); }
    function go(h){ return function(){ location.href = h; }; }
    var urg = T.filter(function(x){ return x.lv === "hi" && URG.test(String(x.n)); });
    var mi = N.miss, justEnded = mi && wk && mi.end && m - mi.end >= 0 && m - mi.end <= 15;
    var nxt = N.has && !N.cur && N.n ? N : null;
    if(st.pend){                                                         // 한 줄 입력 확인: 저장 전에 말풍선이 한 번 물어봄
      var pd = st.pend; b.kind = "ask"; b.lab = "이렇게 적을까요?"; b.head = pd.line; b.sub = pd.sub || "";
      act("저장", function(){ st.pend = null; try{ pd.save(); }catch(e){ TT.ui.toast("저장하지 못했어요."); } render(); }, 1);
      act("취소", function(){ st.pend = null; render(); });
    }else if(P.listen || P.talk || (P.item === "paper" && prepStep())){                        // 듣는 중 · 시작 준비 · 새 소식 · 백업 · 쌤비 이야기는 쌤비 말 그대로
      b.lab = P.listen ? "말로 기록" : P.talk ? "" : "알림";
      if(P.item === "paper" && prepStep()) act("지금 하기", function(){ prepGo(); }, 1);
    }else if(N.cur){
      b.kind = "class"; b.lab = "지금 수업 · 끝까지 " + N.left + "분" + (N.chg ? " · 수업 교체" : "");
      b.head = clsLine(N.n, N.cls, N.subj);
      b.sub = N.prog ? (N.prog.done ? "✔ 진행 완료 · " + N.prog.done : N.prog.skip ? "수업 없음 · " + N.prog.skip : (N.prog.last ? "지난 " + N.prog.last + " → " : "") + "이번 " + N.prog.now) : (N.unit ? "단원 " + N.unit : "");
      if(N.page) b.sub += " · p." + N.page;
      if(N.book) act("자료 열기", null, 1, N.book);
      act("수업 기록", null, !N.book, "apps/journal/");
    }else if(mi && justEnded && window.TTFollow){
      b.kind = "ask"; headMiss = true; b.lab = nxt && nxt.left <= 15 ? "쉬는 시간 · 다음 수업 " + nxt.left + "분 뒤" : "방금 끝난 수업";
      b.head = "방금 " + mi.n + "교시 " + mi.cls + ", 어디까지 했어요?";
      b.sub = mi.now ? "이번 차시: " + mi.now : "수업 기록에 한 줄 남겨요.";
      if(mi.now && mi.now !== "모든 차시 완료") act("‘" + mi.now + "’ 마침", function(){ TTFollow.plusOneNow(+mi.n); setTimeout(render, 250); }, 1);
      act("직접 적기", null, !mi.now, "apps/journal/");
      if(mi.c && TT.notes && !TT.classroom) act("1분 기록", function(){ TT.notes.quick({cc: mi.c, min1: true}); });
    }else if(nxt && wk && nxt.left <= 10){
      b.kind = "class"; b.lab = "곧 수업 · " + nxt.left + "분 뒤";
      b.head = clsLine(nxt.n, nxt.cls, nxt.subj);
      b.sub = nxt.prog && nxt.prog.now ? "이번 차시: " + nxt.prog.now : (nxt.unit ? "단원 " + nxt.unit : "");
      if(nxt.book) act("자료 미리 열기", null, 1, nxt.book);
      act("수업 기록", null, !nxt.book, "apps/journal/");
    }else if(urg.length && P.item !== "stamp"){
      used = urg[0]; b.kind = "urgent"; b.lab = "오늘 꼭 챙길 일";
      b.head = used.t; b.sub = urg.length > 1 ? "급한 일이 " + urg.length + "개 있어요." : (used.tip || "");
      act("지금 하기", function(){ TT_TODAY.act(used, document.getElementById("sbBarOwl")); }, 1);
      var u0 = used; act(used.kind === "todo" || used.kind === "bag" ? "끝냈어요" : "치우기", function(){ TT_TODAY.done(u0); setTimeout(render, 60); });
    }else{
      b.lab = {paper: "알림", coffee: "좋은 아침", spoon: "점심시간", stamp: "오늘 마무리", night: "쉬어 가요", redpen: "시험 기간", calendar: "다가오는 날", alarm: "오늘 꼭"}[P.item] || "지금";
      if(P.item === "stamp" && J && !J.stamped()) act("퇴근 도장 쾅", function(){ J.stamp(); setTimeout(render, 300); }, 1);
      if(P.item === "stamp" && J && J.stamped()) act("도장판 보기", function(){ J.open(); });
      if(P.item === "coffee" && wk && TT.roster && TT.roster.home && TT.roster.home()) act("결석·지각 적기", null, 0, "apps/tardy/");
      if(P.item === "spoon" && window.TTMeal) act("급식 보기", function(){ TTMeal.open(); });
    }
    if(P.talk && P.acts) b.talkActs = P.acts;
    /* 다음: 지금 말한 수업 다음의 수업 → 없으면 오늘 학사일정 */
    var hc = b.kind === "class" ? (N.list || []).filter(function(s){ return s.n === N.n; })[0] : null, after = hc ? hc.end : m;
    var L = (N.list || []).filter(function(s){ return s.start >= after && !(b.kind === "class" && s.n === N.n); });
    if(wk && L.length){ var s0 = L[0]; b.next = clsLine(s0.n, s0.cls) + " · " + hm(s0.start) + (s0.chg ? " · 교체" : ""); }
    else if(wk && N.has && N.count && m < 18 * 60) b.next = "오늘 수업은 여기까지예요";
    if(P.item !== "spoon" && wk && m < 12 * 60 + 40 && (!L.length || L[0].start >= 12 * 60 + 40) && N.count){ var ml = ""; try{ ml = window.TTMeal ? TTMeal.todayText() : ""; }catch(e){} if(ml) b.next = "🍚 " + ml; }
    /* 놓친 것: 기록 안 한 수업 + 오늘 꼭 할 일 (머리에 올린 것 빼고, 3개까지) */
    if(mi && !headMiss && wk){ BC.push(function(){ location.href = "apps/journal/"; }); b.miss.push([mi.count > 1 ? "기록 안 한 수업 " + mi.count : mi.n + "교시 " + mi.cls + " 기록", BC.length - 1]); }
    if(mi && wk) T.forEach(function(x){ if(/기록 안 한 수업/.test(x.t)) briefKeys[tKey(x)] = 1; });   // 같은 일이 할 일 목록에 또 나오지 않게
    if(used) briefKeys[tKey(used)] = 1;
    /* v2.84 (PLAN_교실화면 7단계) 교실 칠판 한 줄: "3-1 칠판 · 알림 2 · 게시물 3" → 누르면 교실 칠판 */
    try{ var CBo = window.TT_CBOARD, bc = CBo && !TT.classroom ? CBo.myCls() : 0;
      if(bc && CBo.room(bc)){ var uu = CBo.load().urg[bc], md = CBo.mode(bc); BC.push(function(){ location.href = "apps/room/"; });
        b.room = [CBo.short(bc) + " 칠판 · 알림 " + CBo.notes(bc).length + " · 게시물 " + CBo.posts(bc).length + (uu && Date.now() - uu.at < 30 * 60000 ? (uu.ack ? " · 📢 확인됨" : " · 📢 확인 전") : "") + (md ? (md.k === "off" ? " · 🌙 꺼짐" : " · ⏱️ 시험 중") : ""), BC.length - 1]; } }catch(e){}
    /* v2.88 (PLAN_부탁함 5단계) 부탁 한 줄: ✔ 끝난 내 부탁 · 진행 중 n · 🧰 나에게 온 부탁 n → 누르면 부탁함 / 담당 화면 */
    try{ var AQ = window.TT_POCKET && TT_POCKET.ask ? TT_POCKET.ask() : null;
      if(AQ){ b.ask = [];
        if(AQ.done.length){ var d0 = AQ.done[0]; BC.push(function(){ location.href = "apps/ask/"; }); b.ask.push(["✔ " + (d0.place ? d0.place + " " : "") + d0.text.slice(0, 14) + " 완료" + (AQ.done.length > 1 ? " 외 " + (AQ.done.length - 1) : ""), BC.length - 1]); }
        else if(AQ.open){ BC.push(function(){ location.href = "apps/ask/"; }); b.ask.push(["내 부탁 진행 중 " + AQ.open, BC.length - 1]); }
        if(AQ.desk){ BC.push(function(){ location.href = "apps/ask/desk.html"; }); b.ask.push(["나에게 온 부탁 " + AQ.desk.n + (AQ.desk.urg ? " · 🔥" + AQ.desk.urg : AQ.desk.newN ? " · 새로 " + AQ.desk.newN : ""), BC.length - 1]); }
      } }catch(e){}
    /* v2.253 학년부 전달 한 줄: 아직 안 전한 수 · 담당이면 확인 전인 반 → 누르면 학년부 전달 */
    try{ var GN = window.TT_GNOTE ? TT_GNOTE.brief() : null; if(GN) b.gn = GN.map(function(t){ BC.push(function(){ location.href = "apps/gnote/"; }); return [t, BC.length - 1]; }); }catch(e){}
    /* v2.245 상담 예약 한 줄: 확인할 신청 n · 오늘 상담 (번호·시간만, 이름은 이 기기 명렬표에서) → 누르면 상담 예약 */
    try{ var BK = window.TT_POCKET && TT_POCKET.book ? TT_POCKET.book() : null;
      if(BK){ b.book = [];
        if(BK.wait){ BC.push(function(){ location.href = "apps/sguide/?tab=book"; }); b.book.push(["상담 신청 " + BK.wait + "건 확인", BC.length - 1]); }
        if(BK.today.length){ var t0 = BK.today[0]; BC.push(function(){ location.href = "apps/sguide/?tab=book"; }); b.book.push(["오늘 상담 " + BK.today.length + "건 · " + t0.tm + " " + t0.t + "번" + (BK.today.length > 1 ? " 외" : ""), BC.length - 1]); }
      } }catch(e){}
    /* 📅 생기부 마감 한 줄: 기록 적은 학생 · 남은 날 → 누르면 생기부 도우미 [마감] */
    try{ var du = TT.notes && TT.notes.dueInfo ? TT.notes.dueInfo() : null;
      if(du){ BC.push(function(){ location.href = "apps/record/#tab=due"; }); b.due = ["📑 기록 적은 학생 " + du.few + "명 · " + du.dday + " (마감일: " + du.date + ")" + (du.nx && du.left === 0 ? " · 나이스에 넣을 글 " + du.nx + "명" : ""), BC.length - 1]; } }catch(e){}
    if(TT.classroom){ b.miss = []; b.next = b.next || ""; b.room = null; b.ask = null; b.due = null; b.book = null; b.gn = null; }
    return b;
  }

  /* ── 지금 카드 ── */
  function nowCard(N){
    if(TT.classroom){                                                   // v2.11.4 교실 기기: 교과서 열기 한 단추만 (개인 기록·시간표 넣기 없이)
      /* v2.81 교실 기기 홈 = '오늘 내 수업' 한 장: 지금/다음 수업 + 이번 차시·쪽 + 그 반 바로 시작 · 오늘 교시 줄 (학생이 보는 화면이라 메모·학생 정보는 없음) */
      var mm = new Date(), m0 = mm.getHours() * 60 + mm.getMinutes();
      var day = (N.list || []).length ? '<div class="sbDay" aria-label="오늘 내 수업">' + N.list.map(function(x){
        var cls = (x.start <= m0 && m0 < x.end ? "on" : x.end <= m0 ? "dn" : "") + (x.n === N.n ? " me" : "");
        var lab = '<b>' + x.n + "교시</b> " + esc(x.cls) + (x.chg ? " <small>교체</small>" : "");
        return x.c ? '<a class="' + cls + '" href="apps/book/?c=' + x.c + '" title="' + esc(x.cls) + ' 교과서 열기">' + lab + "</a>" : '<span class="' + cls + '">' + lab + "</span>";
      }).join("") + "</div>" : "";
      if(!N.has || !N.n) return '<div class="sbNow none"><div class="nb"><div class="k">수업</div><div class="tt">' + (N.has && N.count ? "오늘 수업을 모두 마쳤어요" : "교과서를 열어 수업을 시작해요") + '</div></div><div class="acts"><a class="sbBtn p" href="apps/book/"><i class=tti data-ic=open></i>교과서 열기</a></div></div>' + day;
      var pn = N.prog && N.prog.now ? N.prog.now : N.unit || "";
      var go = N.book ? '<a class="sbBtn p big" href="' + esc(N.book) + '">▶ ' + esc(N.cls) + " 수업 시작</a>" : '<a class="sbBtn p" href="apps/book/"><i class=tti data-ic=open></i>교과서 열기</a>';
      return '<div class="sbNow' + (N.cur ? " cur" : "") + '"><div class="nb"><div class="k">' + esc(N.cur ? "지금 수업 · 끝까지 " + N.left + "분" : "다음 수업 · " + (N.left <= 180 ? N.left + "분 뒤" : N.t + " 시작")) + (N.chg ? ' <span class="chg">수업 교체</span>' : "") + '</div><div class="tt">' + N.n + "교시 " + esc(N.cls) + (N.subj ? " " + esc(N.subj) : "") + "</div>"
        + (pn || N.page ? '<div class="sb">' + (pn ? "이번 차시 " + esc(pn) : "") + (N.page ? (pn ? " · " : "") + "교과서 p." + esc(N.page) : "") + "</div>" : "") + '</div><div class="acts">' + go + "</div></div>" + day;
    }
    if(!N.has && prepStep()) return "";                                  // 시작 준비 중에는 말풍선이 안내하므로 숨김
    if(!N.has) return '<div class="sbNow none"><div class="nb"><div class="k">지금</div><div class="tt">내 시간표를 넣으면 다음 수업이 여기에 나와요</div></div>'
      + '<div class="acts"><a class="sbBtn p" href="apps/timetable/">시간표 넣기</a></div></div>';
    var h = "";
    if(N.n){
      var k = N.cur ? "지금 수업 · 끝까지 " + N.left + "분" : "다음 수업 · " + (N.left <= 180 ? N.left + "분 뒤" : N.t + " 시작");
      var sub = N.prog ? (N.prog.done ? "✔ 이 교시 진행 완료 · " + N.prog.done : N.prog.skip ? "수업 없음 · " + N.prog.skip : (N.prog.last ? "지난 " + N.prog.last + " → " : "") + "이번 " + N.prog.now) : (N.unit ? "단원 " + N.unit : "");
      h += '<div class="sbNow' + (N.cur ? " cur" : "") + '"><div class="nb"><div class="k">' + esc(k) + (N.chg ? ' <span class="chg">수업 교체</span>' : "") + "</div>"
        + '<div class="tt">' + N.n + "교시 " + esc(N.cls) + (N.subj ? " " + esc(N.subj) : "") + "</div>"
        + '<div class="sb">' + esc(sub) + (N.page ? " · p." + esc(N.page) : "") + "</div>" + (N.memo ? '<div class="sb memo"><i class=tti data-ic=pencil></i>' + esc(N.memo) + "</div>" : "") + "</div>"
        + '<div class="acts">' + (N.book ? '<a class="sbBtn p" href="' + esc(N.book) + '">자료 열기</a><a class="sbBtn" href="apps/journal/">수업 기록</a>' : '<a class="sbBtn p" href="apps/journal/">수업 기록</a>') + "</div></div>";
    }else{
      var msg = !N.weekday ? "주말이에요" : !N.count ? "오늘은 수업이 없어요" : N.miss ? "오늘 수업 끝 · 기록 확인" : "✔ 오늘 수업 끝";
      h += '<div class="sbNow none"><div class="nb"><div class="k">지금</div><div class="tt">' + esc(msg) + '</div></div><div class="acts"><a class="sbBtn" href="apps/journal/">수업 기록</a></div></div>';
    }
    if(N.miss) h += '<div class="sbMiss"><a href="apps/journal/"><i class=tti data-ic=pencil></i>' + N.miss.n + "교시 " + esc(N.miss.cls) + " 기록 안 함" + (N.miss.count > 1 ? " 외 " + (N.miss.count - 1) + "개" : "") + "</a>"
      + (window.TTFollow ? '<button type="button" class="sbBtn sm" data-plus="' + N.miss.n + '">진도 +1</button>' : "") + "</div>";
    return h;
  }

  /* ── 오늘 할 일: 꼬리표 없이 왼쪽 동그라미(끝내기)·그림, 오른쪽은 마감만. 쌤 노트가 준비해 둔 일은 한 줄로 묶음 ── */
  var cur = [];
  var HOT = /^(오늘|지남)$/;   // 강조색은 오늘·지난 일에만
  function row(x, i){
    var can = true, hot = x.lv === "hi" && HOT.test(String(x.n));
    var lead = can ? '<button type="button" class="ck" data-done="' + i + '" aria-label="' + esc(x.t) + (x.kind === "bag" || x.kind === "todo" ? ' 끝냈어요" title="끝냈어요' : ' 치우기" title="치우기 (원본은 그대로)') + '"></button>' : '<span class="ico" aria-hidden="true">' + (ART && ART.toolIcon ? ART.toolIcon("", x.ic, 18) : esc(x.ic)) + "</span>";
    var go = x.kind === "auto" || x.kind === "autos" || x.pop || x.href || x.kind === "todo";
    var sub = "";
    var body = '<span class="tx"><b>' + esc(x.t) + "</b>" + (sub ? "<small>" + esc(sub) + "</small>" : "") + "</span>";
    var mine = x.kind === "todo" || x.kind === "bag";                // v2.12.3 내가 적은 일 / 쌤 노트가 챙긴 일 구분
    var sep = !mine && i > 0 && cur[i - 1] && (cur[i - 1].kind === "todo" || cur[i - 1].kind === "bag") ? '<li class="sbSep" aria-hidden="true"><span><i class=tti data-ic=owl></i>쌤 노트가 챙긴 일</span></li>' : "";
    return sep + '<li class="sbRow ' + esc(x.kind) + (mine ? " mine" : " sys") + (hot ? " hot" : "") + (x.imp ? " lv-" + x.imp : "") + '" title="' + esc(x.tip || "") + '">' + lead
      + (go ? '<button type="button" class="go" data-go="' + i + '">' + body + "</button>" : '<span class="go">' + body + "</span>")
      + '<span class="n">' + esc(x.n || "") + "</span>" + (x.hk ? '<button type="button" class="fcSt' + (x.star ? " on" : "") + '" data-star="' + i + '" aria-pressed="' + !!x.star + '" title="중요 표시">★</button>' : "") + "</li>";
  }
  function group(T){                                                   // "준비됨"은 여러 개면 한 줄로
    var A = T.filter(function(x){ return x.kind === "auto"; });
    if(A.length < 2) return T;
    var at = T.indexOf(A[0]), out = T.filter(function(x){ return x.kind !== "auto"; });
    out.splice(at, 0, {list: A, kind: "autos", ic: "✨", t: "쌤 노트가 준비해 둔 일 " + A.length + "개", n: "확인 ›", lv: "rd"});
    return out;
  }
  function tasks(T, gone){
    T = cur = group(T);
    var gb = gone ? '<button type="button" class="fcMore" data-gone title="치운 것 보기·되살리기"><i class=tti data-ic=broom></i><span class="lb">치운 것 </span>' + gone + "</button>" : "";
    var J = TT.joy && TT.joy.on && TT.joy.on() ? TT.joy : null, d = new Date(), wk = d.getDay() >= 1 && d.getDay() <= 5;
    var hd = '<div class="sbTh"><h2><span class="ti" aria-hidden="true">' + ic(I.check, 16) + '</span>오늘 할 일 <span class="c">' + T.length + '</span></h2>' + gb
      + '<button type="button" class="sbAdd" data-add title="할 일이나 종례 때 전할 말 적기">' + ic(I.plus, 16) + "적기</button></div>";
    if(!T.length){
      var stamped = J && J.stamped(), can = J && wk && d.getHours() >= 12;
      if(!stamped && !can) return hd.replace("</h2>", '</h2><span class="sbNone">' + (gone ? "깔끔해요! 🦉" : "지금 챙길 일이 없어요") + "</span>");   // 빈 상자 대신 한 줄
      return hd + '<div class="sbDone"><div class="stp' + (stamped ? " on" : "") + '" aria-hidden="true">퇴근</div><div><b>' + (stamped ? "오늘 퇴근 도장 쾅!" : gone ? "깔끔해요! 🦉" : "지금 챙길 일이 없어요") + "</b><small>"
        + (stamped ? "이번 달 " + J.monthStamps() + "개" : can ? "" : "") + "</small></div>"
        + (J && (stamped || can) ? '<button type="button" class="sbBtn' + (stamped ? "" : " p") + '" data-stamp>' + (stamped ? "도장판 보기" : "퇴근 도장") + "</button>" : "") + "</div>";
    }
    var urg = T.some(function(x){ return x.lv === "hi" && /^(오늘|지남|종례|지금|D-[01])$/.test(String(x.n)); });
    if(J && wk && !urg && (J.stamped() || d.getHours() >= 12))           // v2.8: 급한 일이 없으면 할 일이 남아 있어도 퇴근 도장
      hd = hd.replace("</h2>", '</h2><button type="button" class="sbStampS' + (J.stamped() ? " on" : "") + '" data-stamp title="' + (J.stamped() ? "도장판 보기" : "급한 일이 없어요. 퇴근 도장 쾅!") + '">' + (J.stamped() ? "✅ 퇴근 도장 " + J.monthStamps() : "🙌 퇴근 도장") + "</button>");
    var L = st.more ? T : T.slice(0, MAX);
    return hd + '<ul class="sbList">' + L.map(row).join("") + "</ul>"
      + (T.length > MAX ? '<button type="button" class="sbMore" data-more>' + (st.more ? "접기" : "+ " + (T.length - MAX) + "개 더 보기") + "</button>" : "");
  }

  /* ── 그리기: 쌤비·검색창·메뉴는 위쪽 고정 줄(shared/sbbar.js), 여기는 쌤비 한마디 · 지금 · 오늘 할 일 ── */
  /* ── 중메뉴: 업무판 메뉴 화면(#mview, 숨김)이 그린 도구 칸을 그대로 읽어 다시 배치 ──
     ① 지금 자주 쓰는 3개(쓴 횟수 → 시기 순)를 크게 + 상태 한 줄 ② 나머지는 묶음별 작은 동그라미 + 이름(설명은 마우스를 올리면)
     ③ 내 교과가 아닌 교과 칸은 접어 둠. 누르면 원래 칸을 눌러 줍니다(같은 동작 — 도구 열기·설정 창·내려받기). */
  var mid = [], openG = {};
  function midData(){
    var mv = document.getElementById("mview"); if(!mv || mv.hidden) return null;
    var all = mv.querySelector('.mtabs [data-tab="all"]'); if(all && !all.classList.contains("on")){ all.click(); mv = document.getElementById("mview"); }
    var box = mv.querySelector(".mtiles"); if(!box) return null;
    var G = [], g = null;
    Array.prototype.forEach.call(box.children, function(ch){
      if(ch.classList.contains("mgh")){ g = {name: ch.textContent.trim(), items: []}; G.push(g); return; }
      var t = ch.classList.contains("mtw") ? ch.querySelector(".mt") : null; if(!t) return;
      if(!g){ g = {name: "", items: []}; G.push(g); }
      var sm = t.querySelector("small");
      g.items.push({el: t, id: t.dataset.tid || "", ic: (t.querySelector(".mi") || {}).textContent || "", name: (t.querySelector("b") || {}).textContent || "", st: sm ? sm.textContent : "", warn: !!(sm && sm.classList.contains("warn")), hot: t.classList.contains("hot"), dim: t.classList.contains("dim"), tip: t.title || ""});
    });
    return G;
  }
  function needs(it){                                              // 설정 칸: 아직 할 일이 남았으면 그 이유(말풍선 글), 없으면 ""
    try{
      if(it.warn) return it.st;
      if(it.name === "학교·선생님 설정" && !TT.school.load().name) return "학교 이름을 아직 넣지 않았어요";
      if(it.name === "학교 업무판 연결"){ var B = TT.store.get("tt_board_v1", null) || {}; if(!(B.url && /^https:\/\/script\.google\.com\//.test(B.url))) return "학교 업무판이 아직 연결되지 않았어요"; }
      if(it.name === "전체 백업 저장" && TT.backup.hasData()){ var d = TT.backup.daysSince(); if(d == null) return "아직 한 번도 백업하지 않았어요"; if(d > 30) return d + "일 동안 백업하지 않았어요"; }
    }catch(e){}
    return "";
  }
  function midHTML(){
    var m = window.TT_SBAR ? TT_SBAR.cur() : "", G = midData() || [];
    if(m === "kit") G = G.filter(function(g){ return /도구함/.test(g.name); });
    else if(m === "school") G = G.filter(function(g){ return !/도구함/.test(g.name); });
    var L = []; G.forEach(function(g){ g.items.forEach(function(it){ L.push(it); }); });
    if(!L.length) return '<div class="sbMid"><p class="sbEmpty">이 메뉴에 보일 도구가 없어요.</p></div>';
    var use = ((TT.store.get("tt_ui_v1", {}) || {}).tools || {}).use || {};
    function n(it){ return it.id && use[it.id] ? +use[it.id].n || 0 : 0; }
    if(m === "settings" && L.length <= 6){                        // v2.53 설정 5칸: 순서대로 한 줄씩 (번호 · 이름 · 지금 상태)
      mid = [];
      return '<div class="sbMid sbSet"><ol>' + L.map(function(it, i){
        mid.push(it); var adm = /관리/.test(it.name), w = it.warn || /^⚠/.test(it.st);
        return (adm ? '</ol><ol class="adm">' : "") + '<li><button type="button" class="ss' + (w ? " need" : "") + '" data-mid="' + i + '"><i class="no">' + (adm ? "" : i + 1) + '</i><span class="ci">' + (ART && ART.toolIcon ? ART.toolIcon(it.id, it.ic, 20) : esc(it.ic)) + '</span><span class="tx"><b>' + esc(it.name) + "</b><small>" + esc(String(it.st || "").replace(/^⚠\s*/, "")) + '</small></span>' + (w ? '<em class="dot" aria-label="할 일 있음"></em>' : "") + '<u aria-hidden="true">›</u></button></li>';
      }).join("") + "</ol></div>";
    }
    var flat = m === "settings";                                  // 설정: 큰 카드 없이 설정 6 · 백업·안내 4를 같은 크기 칸으로(설명 글 없음)
    var big = !flat && L.length > 4 ? L.map(function(it, i){ return {it: it, i: i}; }).filter(function(x){ return !x.it.dim; })
      .sort(function(a, b){ return (n(b.it) - n(a.it)) || ((b.it.hot ? 1 : 0) - (a.it.hot ? 1 : 0)) || (a.i - b.i); }).slice(0, 3).map(function(x){ return x.it; }) : [];
    mid = [];
    function idx(it){ mid.push(it); return mid.length - 1; }
    function ico(it, sz){ return ART && ART.toolIcon ? ART.toolIcon(it.id, it.ic, sz) : esc(it.ic); }
    var pk = typeof ttPack === "function" ? ttPack() : null, my = pk ? pk.name : "";
    var h = '<div class="sbMid' + (flat ? ' flat' : '') + '">';
    if(big.length) h += '<div class="sbBig">' + big.map(function(it){
      return '<button type="button" class="bc' + (it.dim ? " dim" : "") + '" data-mid="' + idx(it) + '" title="' + esc(it.tip || it.st) + '"><span class="ci">' + ico(it, 24) + '</span><span class="tx"><b>' + esc(it.name) + "</b><small" + (it.warn ? ' class="warn"' : "") + ">" + esc(it.st) + "</small></span>" + (it.hot ? '<em>지금</em>' : "") + "</button>";
    }).join("") + "</div>";
    var rest = G.map(function(g){ return {name: g.name, items: g.items.filter(function(it){ return big.indexOf(it) < 0; })}; }).filter(function(g){ return g.items.length; });
    /* 교과 칸은 한 칸(열)에 모아, 내 교과가 아닌 칸은 그 아래 한 줄로 접어 둠 → 3칸 안에 다 들어가 스크롤 없이 */
    var cols = rest.map(function(g){ return [g]; });                   // 묶음마다 한 칸 — 교과 칸도 수학 · 국어 나란히(접지 않음)
    function sec(g){
      var fold = false;
      return '<section class="gp' + (fold ? " fold" : "") + '"><h3>' + (fold ? '<button type="button" data-open="' + esc(g.name) + '">' + esc(g.name.replace(/^교과 칸\s*·\s*/, "")) + " (" + g.items.length + ") ▸</button>" : esc(g.name || "그 밖의 도구")) + "</h3>"
        + (fold ? "" : '<div class="ic">' + g.items.map(function(it){
            return '<button type="button" class="sc' + (it.dim ? " dim" : "") + '" data-mid="' + idx(it) + '" title="' + esc(it.name + (it.st ? " · " + it.st : "")) + '"><span class="ci">' + ico(it, 20) + "</span><b>" + esc(it.name) + "</b></button>";
          }).join("") + "</div>") + "</section>";
    }
    /* v2.12.2 설정: 왼쪽 4칸(안내 / 백업 · 한 칸 띄우고 새 학년) | 오른쪽 4칸(설정 4개 / 나머지 설정)
       할 일이 남은 칸에만 점(●) — 학교 이름 없음 · 업무판 연결 안 함 · 백업 30일 넘음 · 도구가 알림 */
    if(flat){
      var GN = {}; rest.forEach(function(g){ GN[g.name] = g; });
      var A = GN["안내"], S = GN["설정"], D = GN["백업"], Y = GN["새 학년"];
      if(A && S && A.items.length <= 4 && (!D || D.items.length <= 3) && S.items.length <= 8 && (!Y || Y.items.length === 1) && rest.length === [A, S, D, Y].filter(Boolean).length){
        var cells = "";
        function hd(t, c, r, span, cls){ return '<h3 class="fh' + (r > 1 ? " r3" : "") + (cls ? " " + cls : "") + '" style="grid-column:' + c + " / span " + span + ";grid-row:" + r + '">' + esc(t) + "</h3>"; }
        function bt(it, c, r, cls){ var nd = needs(it);
          return '<button type="button" class="sc' + (it.dim ? " dim" : "") + (cls ? " " + cls : "") + (nd ? " need" : "") + (it.name.length >= 9 ? " lg" : "") + '" data-mid="' + idx(it) + '" style="grid-column:' + c + ";grid-row:" + r + '" title="' + esc(nd || (it.name + (it.st ? " · " + it.st : ""))) + '"><span class="ci">' + ico(it, 20) + (nd ? '<i class="dot" aria-label="할 일 있음"></i>' : "") + "</span><b>" + esc(it.name) + "</b></button>"; }
        cells += hd("안내", 1, 1, 4); A.items.forEach(function(it, i){ cells += bt(it, 1 + i, 2); });
        if(D){ cells += hd("백업", 1, 3, D.items.length); D.items.forEach(function(it, i){ cells += bt(it, 1 + i, 4); }); }
        if(Y){ cells += hd("새 학년", 4, 3, 1, "ny"); cells += bt(Y.items[0], 4, 4, "ny"); }
        cells += hd("설정", 6, 1, 4);
        S.items.forEach(function(it, i){ cells += bt(it, 6 + (i % 4), i < 4 ? 2 : 4); });
        return h + '<div class="sbFlat">' + cells + '<i class="fsep" aria-hidden="true"></i></div></div>';
      }
    }
    if(cols.length) h += '<div class="sbGroups" style="--gc:' + Math.min(cols.length, 4) + '">' + cols.map(function(c){ return '<div class="col">' + c.map(sec).join("") + "</div>"; }).join("") + "</div>";
    return h + "</div>";
  }

  /* ── 검색 결과 (창 없이 메뉴 줄 아래에) — 찾는 규칙은 업무판 찾기 창과 같음(TT_FIND.rows) ── */
  var Q = {q: "", rows: [], sel: 0};
  function picks(){ return Q.rows.filter(function(r){ return !r.h && !r.bag; }); }
  function resHTML(){
    var R0 = Q.rows = window.TT_FIND && TT_FIND.rows ? TT_FIND.rows(Q.q) : [], pk = picks(), i = -1;
    if(Q.sel >= pk.length) Q.sel = 0;
    var h = '<div class="sbRes"><div class="rh"><b>‘' + esc(Q.q) + '’ 찾은 결과 <span class="c">' + pk.length + '</span></b><span class="hint"></span><button type="button" class="sbAdd" data-qclose>닫기 ✕</button></div>';
    if(!R0.length) return h + '<p class="sbEmpty">맞는 것이 없어요.</p></div>';
    var KD = {todo: ["check", "할 일"], memo: ["pencil", "메모"], bag: ["megaphone", "종례"]}, ks = [], cs = pk[Q.sel] && (pk[Q.sel].kd || (pk[Q.sel].memo ? "memo" : ""));
    pk.forEach(function(r){ var k = r.kd || (r.memo ? "memo" : ""); if(KD[k] && ks.indexOf(k) < 0) ks.push(k); });
    if(ks.length > 1) h += '<div class="sbKd" role="group" aria-label="어디에 저장할지 고르기"><span>저장할 곳</span>' + ["todo", "memo", "bag"].filter(function(k){ return ks.indexOf(k) >= 0; }).map(function(k){   // v2.132 저장 전에 할 일·메모·종례를 눈으로 보고 고름
      return '<button type="button" data-kd="' + k + '" aria-pressed="' + (cs === k) + '">' + (ART && ART.icon ? ART.icon(KD[k][0], 16) : "") + KD[k][1] + "</button>"; }).join("") + "</div>";
    h += '<ul class="sbList">' + R0.map(function(r, k){
      if(r.h) return '<li class="rgh">' + r.h + "</li>";
      var on = !r.bag && ++i === Q.sel;
      return '<li class="sbRow rr' + (on ? " on" : "") + '"><span class="ico" aria-hidden="true">' + (ART && ART.toolIcon ? ART.toolIcon("", String(r.ic).replace(/<[^>]*>/g, ""), 18) : r.ic) + '</span><button type="button" class="go" data-r="' + k + '"><span class="tx"><b>' + r.tx + "</b>" + (r.sub ? "<small>" + r.sub + "</small>" : "") + "</span></button>"
        + (r.btns || []).map(function(b, j){ return '<button type="button" class="sbBtn sm" data-r="' + k + '" data-b="' + j + '">' + b[0] + "</button>"; }).join("") + "</li>";
    }).join("") + "</ul></div>";
    return h;
  }
  function doneSearch(){ Q.q = ""; Q.sel = 0; if(window.TT_SBAR) TT_SBAR.clearSearch(); render(); }
  function runRow(k, b){
    var r = Q.rows[k]; if(!r) return;
    if(b != null && r.btns && r.btns[b]){ r.btns[b][1](); setTimeout(render, 50); return; }
    if(r.go){ var keep = Q.q; r.go(); if(Q.q === keep) doneSearch(); }
  }

  /* ── 🧷 내 바로가기 (v2.100, shared/short.js) — 휴대폰 6칸 · PC 검색창 아래 한 줄, 선생님이 직접 고름 (처음 값은 v2.59 6칸) ── */
  function mdw0(ds){ var p = ds.split("-"), d = new Date(+p[0], +p[1] - 1, +p[2]); return (+p[1]) + "/" + (+p[2]) + "(" + "일월화수목금토"[d.getDay()] + ")"; }
  /* v2.202 한 해 보드 일 칸: 고른 날 일정(층 칩 반영) — 날씨·급식·오늘 수업·우리 반 숫자는 오늘 것이라 숨김 */
  function ybDayBlock(ds){
    var L = []; try{ L = window.TT_SBSIDE && TT_SBSIDE.dayItems ? TT_SBSIDE.dayItems(ds) : []; }catch(e){}
    var lab = {me: "내", gg: "구글", bd: "업무", sch: "학사", off: "휴"};
    function sp(t){ return window.TT && TT.cal && TT.cal.dsplit ? TT.cal.dsplit(t) : {dp: "", t: String(t || "").replace(/^\[[^\]]{1,12}\]\s*/, "")}; }   // v2.214.2 부서는 뒤 칩, 앞의 -·: 정리 (주간 일정과 같게)
    return '<div class="sbFull ybCards"><section class="fc ybEv" aria-label="고른 날 일정"><h4>' + ic(I.check, 16) + " " + mdw0(ds) + " 일정</h4>"
      + (L.length ? '<div class="fev">' + L.slice(0, 8).map(function(x){ return '<div class="r ev"><span class="ybEk k-' + x.k + '">' + (lab[x.k] || "") + "</span><span class=\"tx\">" + esc(sp(x.t).t) + (sp(x.t).dp ? '<em class="dpc">' + esc(sp(x.t).dp) + "</em>" : "") + "</span></div>"; }).join("") + (L.length > 8 ? '<div class="r ev"><span class="tx">… ' + (L.length - 8) + "개 더</span></div>" : "") + "</div>" : '<p class="no">이 날은 일정이 없어요.</p>') + "</section></div>";
  }
  function quickRow(){ try{ return window.TT_SHORT ? TT_SHORT.html() : ""; }catch(e){ console.warn("바로가기:", e); return ""; } }
  /* ── 그리기: 쌤비·말풍선·검색창·메뉴는 shared/sbbar.js(머리), 여기는 홈 = 지금 · 오늘 할 일 / 중메뉴 = 도구 ── */
  var lastP = null;
  /* v2.12 날씨·즐겨찾기 한마디: 쌤비가 한가할 때(소품 없음·커피)만 — 수업·급한 일·퇴근 안내는 그대로
     비 → 우산, 미세먼지 나쁨 → 마스크, 아주 추움 → 목도리 (shared/wx.js) · 평일 아침 업무포털을 아직 안 열었으면 한 번 물어봄 (shared/favs.js) */
  function extra(P){
    if(!P) return P;
    var d = new Date(), m = d.getHours() * 60 + d.getMinutes(), wk = d.getDay() >= 1 && d.getDay() <= 5;
    var w = window.TT_WX && !P.sleep ? TT_WX.hint() : null;
    if(P.item === "coffee" && wk && m >= 7 * 60 + 30 && m < 8 * 60 + 20 && !TT.classroom && window.TT_FAVS){   // 조회 전(8:20~)에는 아이들 이야기가 먼저
      var ep0 = TT_FAVS.list().filter(function(x){ return x.id === "d-eduptl"; })[0];
      if(ep0 && TT_FAVS.opened().indexOf(ep0.id) < 0){ var q0 = {}; for(var j0 in P) q0[j0] = P[j0]; q0.sub = "업무포털 확인하셨어요? ☆에서 바로 열어요"; return q0; }
    }
    /* v2.13 쌤비 이야기 (shared/talk.js): 한가할 때 · 아침 인사 · 퇴근 도장 찍은 뒤 · 저녁·주말에만 — 수업·급한 일 안내는 그대로 */
    var stamped = P.item === "stamp" && TT.joy && TT.joy.stamped && TT.joy.stamped();
    if(window.TT_TALK && !TT.classroom && (P.item === "" || P.item === "coffee" || stamped || (P.item === "night" && P.sleep && d.getHours() >= 5))){
      var T = null; try{ T = TT_TALK.bubble(); }catch(e){}
      if(T){
        var o2 = {}; for(var k2 in P) o2[k2] = P[k2];
        o2.line = T.line; o2.tag = T.tag; o2.acts = T.acts; o2.talk = 1;
        o2.sub = stamped ? "✅ " + (P.sub || "퇴근 도장 쾅!") : P.item === "coffee" ? (w && w.sub ? w.sub : P.line) : P.sleep ? "" : (P.sub || (w && w.sub) || "");
        if(w && w.item) o2.item = w.item;
        return o2;
      }
    }
    if(P.sleep || (P.item && P.item !== "coffee")) return P;
    if(w){ var o = {}; for(var k in P) o[k] = P[k]; if(w.item) o.item = w.item; if(P.item === "coffee" || !P.sub) o.sub = w.sub; return o; }   // 소품은 늘, 한마디는 아침 인사·빈 칸일 때만
    if(P.item === "coffee" && wk && m >= 7 * 60 + 30 && m < 9 * 60 + 30 && !TT.classroom && window.TT_FAVS){
      var ep = TT_FAVS.list().filter(function(x){ return x.id === "d-eduptl"; })[0];
      if(ep && TT_FAVS.opened().indexOf(ep.id) < 0){ var q = {}; for(var j in P) q[j] = P[j]; q.sub = "업무포털 확인하셨어요? ☆에서 바로 열어요"; return q; }
    }
    return P;
  }
  /* 🕰️ 제작 히스토리 (v2.39.0) — 맨 아래 제작 표기를 누르면 같은 화면 위에 창으로 (history/index.html) */
  function openHistory(){
    var d = document.getElementById("sbHist");
    if(!d){
      d = document.createElement("dialog"); d.id = "sbHist"; d.setAttribute("aria-label", "쌤 노트 제작 히스토리");
      d.innerHTML = '<iframe title="쌤 노트 제작 히스토리"></iframe>'; document.body.appendChild(d);
      d.addEventListener("click", function(e){ if(e.target === d) d.close(); });            // 바깥 누르면 닫기
      window.addEventListener("message", function(e){ if(e.data && e.data.tt === "history-close" && d.open) d.close(); });
    }
    d.querySelector("iframe").src = "history/index.html?embed=1";
    d.showModal();
    setTimeout(function(){ try{ d.querySelector("iframe").contentWindow.focus(); }catch(e){} }, 300);
  }
  function render(){
    var ok = on();
    document.body.classList.toggle("sbOn", ok);
    if(ok && !render.f){ render.f = 1; if(!location.hash && !TT.classroom && window.innerWidth >= 1280) document.body.classList.add("sbSideOn"); }   // v2.58.1 첫 화면: 오른쪽 칸 자리를 처음부터 잡아 둠(가운데가 넓게 보였다 옮겨지지 않게)
    if(ok && !document.getElementById("sbCredit")){                  // 배포판 표기 (맨 아래 작은 회색 한 줄)
      var cr = document.createElement("div"); cr.id = "sbCredit";
      cr.textContent = "쌤 노트 v" + TT.VERSION + " · 제작 jidangmath × Claude · 2026.11"; document.body.appendChild(cr);
      cr.title = "제작 히스토리 보기"; cr.setAttribute("role", "button"); cr.tabIndex = 0;   // v2.39.0 누르면 제작 히스토리
      cr.addEventListener("click", openHistory);
      cr.addEventListener("keydown", function(e){ if(e.key === "Enter" || e.key === " "){ e.preventDefault(); openHistory(); } });
    }
    if(!ok){ host.hidden = true; host.textContent = ""; R.classList.add("sbReady"); return; }
    var H; try{ H = TT_TODAY.home(); }catch(e){ console.warn("쌤비 홈:", e); return; }
    var P = lastP = extra(pick(H)), B = TT.classroom ? null : brief(H, P);
    if(window.TT_SBAR) TT_SBAR.setOwl({item: P.item, open: P.open, sleep: P.sleep, listen: P.listen, line: P.line, sub: P.sub, ev: H.events.join(" · "), tag: P.tag || "", acts: P.acts || null, talk: P.talk || 0, brief: B});
    host.hidden = false;
    if(window.TT_SBAR && TT_SBAR.seatBox) TT_SBAR.seatBox();
    document.body.classList.toggle("stpOn", !!(document.body.classList.contains("inmenu") && window.TT_SETPAGE && TT_SETPAGE.on() && window.TT_SBAR && TT_SBAR.cur() === "settings"));   // v2.152.1 (add/remove 는 같은 값이어도 class 변화로 읽혀 다시 그리기가 끝없이 이어졌음)
    var YBK = !!(window.TT_STAGE && TT_STAGE.board && TT_STAGE.board()) && !Q.q && !document.body.classList.contains("inmenu");
    if(!YBK){ var sd0 = document.getElementById("sbSide"); if(sd0 && host.contains(sd0)) document.body.appendChild(sd0); }   // v2.150 한 해 보드 밖으로 나가기 전에 오른쪽 칸을 되돌려 놓음
    if(Q.q){ host.innerHTML = '<div class="sbWrap">' + resHTML() + "</div>"; var on1 = host.querySelector(".rr.on"); if(on1 && on1.scrollIntoView) on1.scrollIntoView({block: "nearest"}); return; }
    if(document.body.classList.contains("inmenu")){
      if(document.body.classList.contains("stpOn")){                                                            // v2.152 설정 한 화면 (shared/setpage.js)
        if(TT_SETPAGE.keep(host)) return;
        var sh = '<div class="sbWrap mid">' + TT_SETPAGE.html() + "</div>";
        if(host.__stpH !== sh || !host.querySelector(".stpRoot")){ host.innerHTML = sh; host.__stpH = sh; }
        TT_SETPAGE.bind(host); return;
      }
      host.__stpH = "";
      host.innerHTML = '<div class="sbWrap mid">' + midHTML() + "</div>"; return;
    }
    if(window.TT_CRHOME && TT_CRHOME.on()){                                                                   // v2.196 교실 기기 수업 홈 (shared/crhome.js) · 내 기기는 ?crh=1 미리 보기
      if(!document.body.classList.contains("crhOn")) document.body.classList.add("crhOn"); if(R.getAttribute("data-hv") !== "brief") R.setAttribute("data-hv", "brief");
      host.innerHTML = '<div class="sbWrap crhWrap">' + TT_CRHOME.html(H) + "</div>"; TT_CRHOME.bind(host);
      return;
    }
    if(document.body.classList.contains("crhOn")) document.body.classList.remove("crhOn");   // v2.201.1 바뀔 게 없어도 remove 는 body class 변화 알림을 내 다시 그리기가 끝없이 반복됐음
    if(window.TT_STAGE && (TT_STAGE.wanted() || (TT_STAGE.phone && TT_STAGE.phone()))){                        // v2.138 시간표 무대: 위 시간 흐름 · 왼쪽 쌤비 브리핑 · 오른쪽 업무 화면 (shared/stage.js)
      if(YBK && window.TT_YB){                                        // v2.150 '한 해' 보드: 위 연 · 아래 월·주·일 (shared/yearboard.js)
        R.setAttribute("data-hv", "full"); TT_STAGE.sync();
        var yr = host.querySelector(".ybRoot"); if(!yr){ host.innerHTML = '<div class="sbWrap ybWrap"><div class="ybRoot"></div></div>'; yr = host.querySelector(".ybRoot"); }
        var VD = window.TT_STAGE && TT_STAGE.picked ? TT_STAGE.picked() : "";   // v2.202 달력·시간표에서 고른 다른 날 (없으면 오늘)
        var cm = window.TT_MOB && TT_MOB.cards ? function(h){ return TT_MOB.cards({pc: 1, hide: h, date: VD}); } : function(){ return ""; };
        var dayCards = VD ? ybDayBlock(VD) : '<div class="sbFull ybCards">' + cm(["week", "memo"]) + "</div>";
        var dayTasks = VD && TT_STAGE.dayH ? tasks(TT_STAGE.dayH().tasks, 0).replace("오늘 할 일", mdw0(VD) + " 할 일") : tasks(H.tasks.filter(function(x){ return !briefKeys[tKey(x)] && x.kind !== "auto"; }), H.gone);
        TT_YB.render(yr, {vd: VD, week: '<div class="sbFull ybWkC">' + cm(["cls", "meal", "memo", "my", "care", "wx"]) + "</div>", cards: dayCards,
          tasks: '<section class="sbTasks" aria-label="' + (VD ? "고른 날 할 일" : "오늘 할 일") + '">' + dayTasks + "</section>", quick: quickRow()});   // 쌤 노트가 챙긴 일은 한 해 보드에서 뺌
        if(window.TT_MOB && TT_MOB.fillMeal) TT_MOB.fillMeal(host);
        if(window.TT_SBSIDE) TT_SBSIDE.render();
        return;
      }
      R.setAttribute("data-hv", "brief"); TT_STAGE.sync();
      var sr = host.querySelector(".sbStgRoot"); if(!sr){ host.innerHTML = '<div class="sbWrap stgWrap"><div class="sbStgRoot"></div></div>'; sr = host.querySelector(".sbStgRoot"); }
      TT_STAGE.render(sr, {H: H, B: B, P: P});
      if(window.TT_SBSIDE) TT_SBSIDE.render();
      return;
    }
    if(window.TT_STAGE) TT_STAGE.sync();
    var FV = !TT.classroom && hv() === "full"; R.setAttribute("data-hv", TT.classroom ? "brief" : hv());
    var wide = window.innerWidth >= 1280, cards = FV && wide && window.TT_MOB && TT_MOB.cards ? '<section class="sbFull mobF-wrap" aria-label="한눈에 보기">' + TT_MOB.cards({pc: 1}) + "</section>" : "";
    host.innerHTML = '<div class="sbWrap">'
      + (TT.classroom ? "" : hvSw())
      + (TT.classroom ? '<div class="sbNowWrap">' + nowCard(H.now) + "</div>" : "")      // v2.44: 지금 수업·놓친 기록은 쌤비 브리핑(말풍선)이 맡음
      + (TT.classroom ? "" : quickRow())
      + (TT.classroom ? "" : '<section class="sbTasks" aria-label="오늘 할 일">' + tasks(H.tasks.filter(function(x){ return !briefKeys[tKey(x)]; }), H.gone) + "</section>") + cards + "</div>";
    if(cards && TT_MOB.fillMeal) TT_MOB.fillMeal(host);
    if(window.TT_SBSIDE) TT_SBSIDE.render();
    var shown = Math.min(MAX, cur.length);
    if(!st.more && !FV && window.innerWidth > 760 && shown > (host.querySelector(".shRow") ? 1 : 2) && document.documentElement.scrollHeight > window.innerHeight + 2){ MAX = shown - 1; render(); }   // 넘치면 한 줄씩 줄여 스크롤 없이
  }

  /* ── 누르기 ── */
  host.addEventListener("click", function(e){
    var t = e.target.closest("button,a"); if(!t) return;
    if(t.hasAttribute("data-hv")){ setHv(t.getAttribute("data-hv")); return; }
    if(t.hasAttribute("data-ymon")){ if(window.TT_SBSIDE && TT_SBSIDE.mon) TT_SBSIDE.mon(t.getAttribute("data-ymon")); return; }   // v2.150 연 칸의 달 → 월 칸 달력이 그 달로
    if(t.hasAttribute("data-qclose")){ doneSearch(); return; }
    if(t.hasAttribute("data-kd")){ var kk = t.dataset.kd, ix = picks().findIndex(function(r){ return (r.kd || (r.memo ? "memo" : "")) === kk; }); if(ix >= 0){ Q.sel = ix; render(); } return; }
    if(t.hasAttribute("data-r")){ runRow(+t.dataset.r, t.hasAttribute("data-b") ? +t.dataset.b : null); return; }
    if(t.hasAttribute("data-mid")){ var it = mid[+t.dataset.mid]; if(it && it.el) it.el.click(); return; }
    if(t.hasAttribute("data-open")){ openG[t.dataset.open] = 1; render(); return; }
    if(t.hasAttribute("data-go")){ var x = cur[+t.dataset.go]; if(x && x.kind === "autos"){ if(window.TTAuto) TTAuto.list(); } else TT_TODAY.act(x, t); return; }
    if(t.hasAttribute("data-star")){ var sx = cur[+t.dataset.star]; if(sx && sx.hk) TT_FOCUS.star(sx.hk); return; }
    if(t.hasAttribute("data-gone")){ TT_FOCUS.open(); return; }
    if(t.hasAttribute("data-done")){ TT_TODAY.done(cur[+t.dataset.done]); return; }
    if(t.hasAttribute("data-more")){ st.more = !st.more; render(); return; }
    if(t.hasAttribute("data-add")){ if(window.TT_FIND) TT_FIND.open("할 일: "); return; }
    if(t.hasAttribute("data-stamp")){ if(TT.joy){ if(TT.joy.stamped()) TT.joy.open(); else { TT.joy.stamp(); setTimeout(render, 300); } } return; }
    if(t.hasAttribute("data-plus")){ if(window.TTFollow) TTFollow.plusOneNow(+t.dataset.plus); setTimeout(render, 200); return; }
  });
  document.addEventListener("keydown", function(e){                    // 어디서나 / → 찾기 (글 쓰는 칸 밖에서만)
    if(e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || !on()) return;
    var a = document.activeElement, tg = a && a.tagName;
    if(tg === "INPUT" || tg === "TEXTAREA" || tg === "SELECT" || (a && a.isContentEditable) || document.querySelector("dialog[open]")) return;
    e.preventDefault(); if(window.TT_SBAR && TT_SBAR.focusSearch) TT_SBAR.focusSearch(""); else if(window.TT_FIND) TT_FIND.open("");
  });

  /* ── 다시 그리기: 자료가 바뀌거나, 분이 바뀌거나, 화면을 옮길 때 ── */
  var rT = 0; function soon(){ clearTimeout(rT); rT = setTimeout(function(){ fitMax(); render(); }, 60); }
  ["tt-short-change", "tt-mytodo-change", "tt-auto-change", "tt-layer-change", "tt-home-change", "hashchange", "popstate", "pageshow", "focus", "load"].forEach(function(ev){ window.addEventListener(ev, soon); });
  window.addEventListener("storage", function(e){ if(!e.key || /^(tt_|snlook_v1)/.test(e.key)) soon(); });
  document.addEventListener("visibilitychange", function(){ if(document.visibilityState === "visible") soon(); });
  new MutationObserver(soon).observe(R, {attributes: true, attributeFilter: ["data-ui", "data-look"]});
  try{ window.matchMedia("(max-width:760px)").addEventListener("change", soon); }catch(e){}
  new MutationObserver(function(){ soon(); }).observe(document.body, {attributes: true, attributeFilter: ["class"]});
  (function tick(){ setTimeout(function(){ if(document.visibilityState === "visible") render(); tick(); }, 60500 - Date.now() % 60000); })();
  /* 쌤비가 듣는 중이면 홈의 쌤비도 귀를 기울임 */
  (function(){
    var box = null;
    setInterval(function(){
      box = box || document.getElementById("sbBox"); var btn = document.getElementById("sbBtn");
      var lis = !!(btn && btn.classList.contains("lis"));
      if(lis !== st.listen){ st.listen = lis; if(on() && !document.body.classList.contains("inmenu")) render(); }
    }, 700);
  })();
  /* 머리글 제목의 🍎 대신 쌤 노트 로고(노트 + 쌤비 안경) */
  function logo(){
    var t = document.getElementById("appTitle"); if(!t) return;
    var h = t.parentNode, lg = h.querySelector(".sbLogoWrap");
    if(on()){
      if(!lg && ART){ lg = document.createElement("span"); lg.className = "sbLogoWrap"; lg.innerHTML = ART.logo(30); h.insertBefore(lg, t); }
      if(/^🍎\s*/.test(t.textContent)) t.textContent = t.textContent.replace(/^🍎\s*/, "");
    }else if(lg){ lg.remove(); if(!/^🍎/.test(t.textContent) && /쌤 노트$/.test(t.textContent)) t.textContent = "🍎 " + t.textContent; }
  }
  new MutationObserver(function(){ logo(); }).observe(document.getElementById("appTitle") || document.body, {childList: true, characterData: true, subtree: true});
  new MutationObserver(logo).observe(R, {attributes: true, attributeFilter: ["data-ui"]});

  /* 메뉴 막대(PC 왼쪽 · 휴대폰 아래)의 그림 글자도 같은 선 아이콘으로 */
  function navIcons(){
    var nav = document.getElementById("mnav"); if(!nav || !on()) return;
    Array.prototype.forEach.call(nav.querySelectorAll("a[data-menu]"), function(a){
      var k = a.getAttribute("data-menu"), sp = a.querySelector("span"); if(!sp || sp.getAttribute("data-ic") === k || !I[k]) return;
      sp.setAttribute("data-ic", k); sp.innerHTML = ic(I[k], 22);
    });
  }
  var navEl = document.getElementById("mnav");
  if(navEl) new MutationObserver(navIcons).observe(navEl, {childList: true});
  new MutationObserver(navIcons).observe(R, {attributes: true, attributeFilter: ["data-ui"]});

  window.addEventListener("tt-menu-refresh", soon);
  window.addEventListener("tt-find-update", function(){ if(Q.q) render(); });
  window.addEventListener("hashchange", function(){ if(Q.q){ Q.q = ""; if(window.TT_SBAR) TT_SBAR.clearSearch(); } });

  /* ── v2.44 한 줄 입력: "3번 지각" "김민준 결석" "12 인정결" → 우리 반 오늘 출결 (말풍선에서 저장 확인) ──
     출결(apps/tardy)·빠른 입력과 같은 자료: 무단지각 {t:'L'}, 결석 {t:'A',k:'sick'}, 인정결 {t:'A',k:'ok'}. 못 알아들으면 그냥 찾기. */
  var AK = {"지각": "L", "결석": "A", "병결": "A", "인정결": "R", "인정결석": "R"}, AN = {L: "지각", A: "결석", R: "인정결"};
  function ymd0(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function parse(v){
    var w = String(v || "").trim().split(/\s+/), k = AK[w[w.length - 1]]; if(!k || w.length < 2 || w.length > 3) return false;
    var home = null; try{ home = TT.roster.home(); }catch(e){} if(!home || !home.students || !home.students.length) return false;
    var G = TT.store.get("tt_guide_v1", null); if(!G || typeof G !== "object") return false;
    var who = w[w.length - 2].replace(/번$/, ""), S = home.students;
    var hit = /^\d{1,2}$/.test(who) ? S.filter(function(s){ return String(s.no) === String(+who); }) : S.filter(function(s){ return s.name === who; });
    if(hit.length !== 1) return false;
    var s0 = hit[0], no = String(s0.no), mask = !!(G.settings && G.settings.mask), nm = String(s0.name || "");
    if(mask && nm) nm = nm[0] + "○".repeat(Math.max(1, nm.length - 1));
    var td = ymd0(new Date()), had = ((G.att || {})[td] || {})[no];
    st.pend = {line: no + "번 " + nm + " · 오늘 " + AN[k], sub: had ? "이미 적힌 기록을 바꿔요." : "출결에 저장돼요. 사유는 출결에서 더할 수 있어요.",
      save: function(){
        var G2 = TT.store.get("tt_guide_v1", null) || {}; G2.att = G2.att || {}; var T = G2.att[td] = G2.att[td] || {};
        var before = T[no] ? JSON.parse(JSON.stringify(T[no])) : null;
        T[no] = k === "L" ? {t: "L"} : k === "A" ? {t: "A", k: "sick"} : {t: "A", k: "ok"};
        if(!TT.store.set("tt_guide_v1", G2)) throw new Error("save");
        TT.ui.toast(no + "번 " + AN[k] + " 저장", function(){ var G3 = TT.store.get("tt_guide_v1", null); if(!G3) return; var T3 = (G3.att = G3.att || {})[td] = G3.att[td] || {}; if(before) T3[no] = before; else delete T3[no]; TT.store.set("tt_guide_v1", G3); soon(); });
        window.dispatchEvent(new Event("tt-home-change"));
      }};
    Q.q = ""; render(); return true;
  }
  window.TT_SBHOME = {render: render, pick: pick, prepGo: prepGo,
    parse: parse,
    bact: function(i){ var f = BA[+i]; if(f) try{ f(); }catch(e){ console.warn(e); } },     // v2.44 브리핑 단추
    bmiss: function(i){ var f = BC[+i]; if(f) try{ f(); }catch(e){ console.warn(e); } },    // v2.44 놓친 것 칩
    search: function(q){ q = String(q || "").trim(); if(q === Q.q) return; Q.q = q; Q.sel = 0; render(); },
    query: function(){ return Q.q; },
    move: function(d){ var n = picks().length; if(!n) return; Q.sel = (Q.sel + d + n) % n; render(); },
    run: function(){ var p = picks()[Q.sel]; if(!p) return; runRow(Q.rows.indexOf(p), null); }};
  render(); logo(); navIcons();
  /* v2.58.2 첫 화면은 페이지 준비(talk.js·시작 준비·메뉴)가 다 끝난 뒤 한 번 더 그리고 보임 — 쌤비·말풍선이 잠깐 다른 내용으로 보였다 바뀌지 않게 */
  var shown = false;
  function reveal(){
    if(shown) return; shown = true;
    try{ fitMax(); render(); }catch(e){ console.warn("쌤비 홈:", e); }
    try{ if(window.TT_SBSIDE && TT_SBSIDE.paint) TT_SBSIDE.paint(); }catch(e){}
    requestAnimationFrame(function(){ R.classList.add("sbReady"); }); setTimeout(function(){ R.classList.add("sbReady"); }, 120);   // 창이 뒤에 있어 그림 신호가 늦어도 보이게
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", reveal); else reveal();
  setTimeout(reveal, 2000);   // 혹시 준비 신호가 늦어도   // v2.8.1: 창이 뒤에 있어 그림 신호가 늦어도 보이게   // 첫 그림이 끝나면 보이기
})();
