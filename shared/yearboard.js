/* 쌤 노트 v2.150 · '한 해' 보드 — PC 첫 화면의 연·월·주·일 한 화면 (PLAN_한눈에보드.md)
   위: 연(학년도 12달 띠) / 아래: 월(달력·일정 입력줄) · 주(시간표·주간 일정) · 일(날씨·수업·급식·우리 반·할 일·바로가기).
   월·주(시간표)는 shared/sbside.js 의 오른쪽 칸을 그대로 옮겨 쓰고(같은 자료·같은 동작), 연·주간 일정·일은 여기서 기존 조각을 모아 놓습니다.
   새 저장소 없음. 학생 이름은 쓰지 않음(우리 반은 숫자만). */
(function(){
  "use strict";
  if(!window.TT || window.TT_YB) return;
  var ART = window.TT_SBART;
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function ic(n, s){ return ART && ART.icon ? ART.icon(n, s || 16) : ""; }
  var DOW = "일월화수목금토";

  /* 학년도: 3월~다음 해 2월 (1·2월은 지난 3월에 시작한 학년도) */
  function yearOf(d){ return d.getMonth() >= 2 ? d.getFullYear() : d.getFullYear() - 1; }
  function md(s){ return (+s.slice(5, 7)) + "/" + (+s.slice(8, 10)); }
  function yearHTML(){
    var now = new Date(), Y = yearOf(now), cm = now.getMonth() + 1, groups = [];
    try{ groups = TT.cal.list(Y + "-03-01", (Y + 1) + "-02-29"); }catch(e){}
    var by = {};
    groups.forEach(function(g){ var m = +g.d.slice(5, 7); if(g.d < Y + "-03-01") m = 3; (by[m] = by[m] || []).push(g); });
    var rank = {off: 0, exam: 1, evt: 2};
    var order = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2], cells = order.map(function(m){
      var L = (by[m] || []).slice().sort(function(a, b){ var ra = rank[a.k] == null ? 2 : rank[a.k], rb = rank[b.k] == null ? 2 : rank[b.k]; return a.d < b.d ? -1 : a.d > b.d ? 1 : ra - rb; });
      var cur = m === cm, K = cur ? (window.innerHeight < 820 ? 3 : 4) : 2, vac = L.some(function(g){ return /방학/.test(g.t) && g.to > g.d; });
      var past = (m >= 3 && m < cm) || (cm < 3 && m >= 3);
      var rows = L.slice(0, K).map(function(g){
        var when = g.to && g.to !== g.d ? md(g.d) + "~" + (g.to.slice(0, 7) === g.d.slice(0, 7) ? +g.to.slice(8, 10) : md(g.to)) : md(g.d);
        return '<div class="e' + (g.k === "off" ? " o" : "") + '"><em>' + esc(when) + "</em><span>" + esc(g.t) + "</span></div>"; }).join("");
      var more = L.length > K ? '<div class="mo">+' + (L.length - K) + "개 더</div>" : "";
      var off = (m - new Date().getMonth() - 1) + ((m >= 3 ? Y : Y + 1) - now.getFullYear()) * 12;   // 지금 보는 달로부터 몇 달 뒤
      return '<button type="button" class="ym' + (cur ? " cur" : "") + (past ? " past" : "") + (vac ? " vac" : "") + '" data-ymon="' + off + '" title="' + m + '월 달력 보기"><span class="mh"><b>' + m + "월</b>" + (cur ? "<i>이번 달</i>" : vac ? "<i>방학</i>" : "") + "</span>" + (rows || '<span class="none">일정 없음</span>') + more + "</button>";
    }).join("");
    return '<div class="ybHd"><span class="ybLv">연</span><b>' + Y + '학년도</b><small>연간 일정 · 3월 → 2월</small><span class="rt"><span class="lg"><i class="k-off"></i>휴일</span><span class="lg"><i class="k-sch"></i>학사일정</span><a href="apps/year/">연간 업무 ›</a></span></div><div class="ybMon">' + cells + "</div>";
  }

  function render(root, o){
    var yr = root.querySelector(".ybYear"), rw = root.querySelector(".ybRow");
    if(!yr){
      root.innerHTML = '<section class="ybYear" aria-label="연간 일정"></section><div class="ybRow"><section class="ybWk" aria-label="주간 일정"></section><section class="ybDay" aria-label="오늘"></section></div>';
      yr = root.querySelector(".ybYear");
    }
    yr.innerHTML = yearHTML();
    var d = new Date();
    root.querySelector(".ybWk").innerHTML = '<div class="ybHd"><span class="ybLv">주</span><b>주간 일정</b><small>부서 · 학사 · 내 일정</small></div><div class="ybWkL">' + (o.week || "") + "</div>";
    root.querySelector(".ybDay").innerHTML = '<div class="ybHd"><span class="ybLv">일</span><b>오늘</b><small>' + (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + DOW[d.getDay()] + '요일</small></div><div class="ybDayB">' + (o.cards || "") + '<div class="ybTasks">' + (o.tasks || "") + "</div></div>" + (o.quick ? '<div class="ybQuick">' + o.quick + "</div>" : "");
  }
  window.TT_YB = {render: render};
})();
