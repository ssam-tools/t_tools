/* 쌤 노트 소개 영상 3부작 · 1부 "아침 8시 30분, 칠판이 먼저 말을 건다" (가로 1920×1080, 106초)
   F1.set(t) → t초 순간의 화면. 시간만으로 정해지는 그림이라 몇 번 찍어도 같습니다.
   0~4 제목 · 4~19 판서 알림장이 지워짐 · 19~40 우리 반 화면 설명(5곳) · 40~52 시간 흐름 ·
   52~82 휴대폰 → 칠판(알림장·긴급 전달·확인됨) · 82~98 1교시 종, 선생님 들어가기 직전 · 98~106 다음 편 예고
   칠판 화면은 shared/croom.js 가 실제로 그리는 모습(견본 자료: 가짜 학교·가짜 선생님·번호만). */
(function(){
  "use strict";
  var st = document.getElementById("st"), RD = Object.getPrototypeOf(new Date()).constructor, LEN = 106;
  var P = new URLSearchParams(location.search);
  function cl(x, a, b){ return Math.max(a, Math.min(b, x)); }
  function k(t, a, b){ return cl((t - a) / (b - a), 0, 1); }
  function eo(x){ return 1 - Math.pow(1 - x, 3); }
  function eio(x){ return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function lerp(a, b, x){ return a + (b - a) * x; }
  function mk(cls, html, parent, id){ var e = document.createElement("div"); if(cls) e.className = cls; if(id) e.id = id; if(html != null) e.innerHTML = html; (parent || st).appendChild(e); return e; }
  function show(e, on){ e.style.display = on ? "" : "none"; }
  function owl(o, w){ return window.TT_SBART ? TT_SBART.svg(Object.assign({size: w || 200}, o || {})) : ""; }
  var SITE = "ssam-tools.github.io/t_tools";

  /* ── 견본 자료 (가짜 학교 · 가짜 선생님 · 학생은 번호만) ── */
  var D0 = "2026-12-09";
  function S0(extra){
    var sub = [["수학", "김쌤비"], ["국어", "이다온"], ["과학", "박나래"], ["영어", "최하준"], ["사회", "정서윤"], ["체육", "한도윤"], ["음악", "오지안"]];
    var wk = {"2026-12-07": {}};
    for(var d = 1; d <= 5; d++) for(var p = 1; p <= 7; p++){ var x = sub[(p + d * 2) % 7]; wk["2026-12-07"][d + "-" + p] = {s: x[0], t: x[1]}; }
    var w3 = {1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6};
    for(p = 1; p <= 7; p++) wk["2026-12-07"]["3-" + p] = {s: sub[w3[p]][0], t: sub[w3[p]][1]};
    wk["2026-12-07"]["3-1"] = {s: "수학", t: "김쌤비"};
    var S = {v: 1, day: D0, label: "3학년 3반", school: "쌤비중학교", cls: "3-3", neis: null,
      periods: [{n: 1, t: "09:00"}, {n: 2, t: "09:55"}, {n: 3, t: "10:50"}, {n: 4, t: "11:45"}, {n: 5, t: "13:35"}, {n: 6, t: "14:30"}, {n: 7, t: "15:25"}],
      wk: wk, move: {"과학": "과학실", "체육": "운동장"}, bell: false, mute: true,
      ev: [{d: "2026-12-09", t: "학급 자치회", k: "evt"}, {d: "2026-12-11", t: "체험학습 동의서 마감", k: "evt"}, {d: "2026-12-15", t: "2학기 기말 평가", k: "exam"}],
      notes: [{id: "n1", t: "금요일까지 체험학습 동의서 내기", pin: true, until: "2026-12-11"}, {id: "n2", t: "내일 수학 교과서 · 계산기 챙기기", pin: false, until: "2026-12-10"}],
      duty: {w: "2026-12-07", nos: [7, 21]}, posts: [], stay: null, dq: {off: true}, last: null};
    return Object.assign(S, extra || {});
  }
  localStorage.setItem("ttcb_meal", JSON.stringify({d: D0, L: ["잡곡밥", "미역국", "닭갈비", "배추김치", "귤"]}));
  function setTime(h, m){ window.__T = new RD(2026, 11, 9, h, m).getTime(); }

  /* ── 무대 ── */
  var title = mk("card", '<div class="ser jua">담임 김쌤비의 하루 · 1부</div><h1 class="jua">아침 8시 30분,<br><em>칠판</em>이 먼저 말을 건다</h1><div class="sub">쌤 노트로 만든 우리 반 화면 이야기</div><div class="owl">' + owl({item: "coffee"}, 300) + '</div><div class="by">견본 인물 · 가짜 학교 자료로 만든 영상 · jidangmath가 Claude와 함께 제작</div>');
  title.querySelector(".owl").style.width = "300px";
  var chalk = mk(null, null, null, "chalk"), cb = mk("bd", '<div class="smudge"></div><div class="tray"></div>', chalk);
  var ctx = mk(null, null, cb); ctx.style.cssText = "position:absolute;inset:0";
  var LN = [["h", "📝 알림장", 4, 5.3, 90], ["l", "1. 내일 체육복 챙기기", 5.4, 7, 250], ["l", "2. 가정통신문 내기 (금요일까지)", 7.1, 9.2, 400], ["l", "3. 수학 교과서 · 계산기", 9.3, 10.9, 550]];
  var lnEl = LN.map(function(l){ var e = mk("ck " + l[0], l[1], ctx); e.style.top = l[4] + "px"; e.style.width = "0px"; return e; });
  var bell = mk(null, "🔔", cb, "bell"), duster = mk(null, null, cb, "duster");
  var cowl = mk(null, null, chalk); cowl.style.cssText = "position:absolute;right:90px;bottom:70px;width:260px"; cowl.innerHTML = owl({item: "paper"}, 260);
  var bw = mk(null, null, null, "bw"), bd = mk(null, null, bw, "bd");
  var ovl = mk(null, null, bw); ovl.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:30";
  var ug = mk("crm-ug", '<div class="ow">' + owl({item: "alarm", open: true}, 240) + '</div><div class="t">📢 5분 뒤 강당으로 모여요</div><div class="by">담임 선생님 · 오전 8시 46분</div><div class="ok">전달사항을 확인했으면 <button type="button">확인했어요 · 닫기</button> 를 눌러 주세요</div>', bw);
  ug.style.display = "none";
  var chip = mk(null, null, null, "clockchip");
  var ph = mk(null, '<div class="s"><div class="hd">🦉 쌤 노트</div><div class="sb"><span id="tx"></span><i></i></div><div class="chips"><span class="chip" id="c1">📝 할 일</span><span class="chip" id="c2">🏫 우리 반 칠판에</span><span class="chip red" id="c3">📢 칠판 긴급</span></div><div class="res" id="rs"></div></div>', null, "ph");
  var cap = mk(null, "<span></span>", null, "cap"), demo = mk(null, "견본 화면 · 가짜 학교 자료 (학생 이름은 번호만)", null, "demo");
  var tap = mk(null, null, null, "tap"), cur = mk(null, '<svg viewBox="0 0 24 24" width="70" height="70"><path d="M5 2 L5 20 L9.5 15.6 L12.6 22 L15.4 20.7 L12.3 14.4 L18.5 14.4 Z" fill="#fff" stroke="#04342C" stroke-width="1.6" stroke-linejoin="round"/></svg>', null, "cur");
  var endc = mk("card end", '<div class="q jua">그런데,<br>공용 기기에서 <em style="font-style:normal;color:#FFD960">내 수업</em>은<br>어떻게 열까요?</div><div class="next jua">▶ 다음 편에 — 2부 <b>수업 시간, 칠판 하나로 네 가지 수업</b></div><div class="owl">' + owl({item: "alarm", open: true}, 280) + '</div><div class="by">견본으로 먼저 써 보세요 · ' + SITE + ' (주소만 · 개인 QR 없음)</div>');
  var tx = ph.querySelector("#tx"), rs = ph.querySelector("#rs"), c1 = ph.querySelector("#c1"), c2 = ph.querySelector("#c2"), c3 = ph.querySelector("#c3");
  var rings = [], tags = [];
  function ring(i){ if(!rings[i]){ rings[i] = mk("ring", null, ovl); tags[i] = mk("tag", null, ovl); } return i; }

  /* ── 칠판 그리기: 상태가 바뀔 때만 다시 그림 ── */
  var lastKey = "";
  function board(S, h, m, key){
    setTime(h, m);
    if(key === lastKey) return; lastKey = key;
    bd.innerHTML = ""; TT_CROOM.preview(bd, S, {getImg: function(){ return ""; }});
  }
  function R(sel){            // 칠판 안 요소의 자리(칠판 좌표 1920×1080)
    var e = bd.querySelector(sel), b = bw.getBoundingClientRect(), r = e && e.getBoundingClientRect();
    if(!r) return null; var s = b.width / 1920;
    return {x: (r.left - b.left) / s, y: (r.top - b.top) / s, w: r.width / s, h: r.height / s};
  }
  function call(i, sel, n, text, a, lt, side){
    ring(i); var r = R(sel), on = r && lt >= 0;
    show(rings[i], on); show(tags[i], on); if(!on) return;
    var p = eo(k(lt, 0, .35)), pad = 10;
    Object.assign(rings[i].style, {left: r.x - pad + "px", top: r.y - pad + "px", width: r.w + 2 * pad + "px", height: r.h + 2 * pad + "px", opacity: p, transform: "scale(" + lerp(1.06, 1, p) + ")"});
    tags[i].innerHTML = "<b>" + n + "</b>" + text;
    var tw = tags[i].offsetWidth || 400, tx2 = side === "right" ? r.x + r.w - tw : side === "lefty" ? r.x - tw - 30 : r.x + 10;
    Object.assign(tags[i].style, {left: tx2 + "px", top: (side === "lefty" ? r.y + 30 : r.y + r.h + 22 > 1000 ? r.y - 70 : r.y + r.h + 22) + "px", opacity: p});
  }
  function hideCalls(){ rings.forEach(function(e, i){ show(e, false); show(tags[i], false); }); }

  var CAP = [[4, 11, "알림장을 칠판에 판서로 쓰다 보면…"], [11, 19, "어제 쓴 알림장, 또 지워졌네…"],
    [19, 24, "① 칠판이 켜지면 <em>우리 반 화면</em>이 떠 있어요"], [24, 29, "② 오늘 시간표 — <em>담당 선생님</em>까지"], [29, 33, "③ 오늘 급식은 늘 보여요"], [33, 37, "④ 알림장 · 주번 — 학생은 <em>번호로만</em>"], [37, 40, "⑤ 게시판 — 올린 게 없으면 일과 운영 시간표"],
    [40, 43.5, "수업 중엔 <em>지금 교시와 남은 시간</em>"], [43.5, 47.5, "쉬는 시간엔 다음 수업과 <em>이동 장소</em>"], [47.5, 52, "점심엔 <em>급식</em>을 크게"],
    [52.6, 59, "담임 휴대폰에 <em>한 줄</em>만 적으면"], [59, 63.4, "칠판 알림장에 바로 올라가요"], [63.4, 67, "기한이 지나면 <em>저절로 내려가요</em>"],
    [67.4, 72, "급한 건 <em>📢 긴급 전달</em> — 칠판 전체 화면에"], [72, 77.2, "학생이 <em>[확인했어요]</em>를 누르면"], [77.6, 82, "담임 폰에 <em>‘확인됨’</em>이 떠요"],
    [82, 85.5, "1교시가 끝나는 종이 울리면…"], [85.5, 92, "쉬는 시간, 교실 칠판 기기는 <em>모두가 쓰는 공용 기기</em>예요"], [92, 98, "그런데 <em>내 수업</em>은 어떻게 열까요?"]];

  /* ── 휴대폰 글 · 누르기 ── */
  function typed(s, t, t0, cps){ return s.slice(0, Math.max(0, Math.floor((t - t0) * (cps || 7)))); }
  var TAPS = [];     // {t, x(), y()}
  function elC(e){ var r = e.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; }
  function bwC(sel){ var r = R(sel); if(!r) return {x: 960, y: 540}; var b = bw.getBoundingClientRect(), s = b.width / 1920; return {x: b.left + (r.x + r.w / 2) * s, y: b.top + (r.y + r.h / 2) * s}; }
  function drawTap(t){
    var best = null; TAPS.forEach(function(p){ if(t > p.t - .8 && t < p.t + 1.0) best = p; });
    if(!best){ tap.style.opacity = 0; cur.style.opacity = 0; return; }
    var c = best.at(), dt = t - best.t, m = eio(k(dt, -.8, -.05));
    Object.assign(cur.style, {opacity: k(dt, -.8, -.6) * (1 - k(dt, .6, .95)), left: lerp(c.x + 260, c.x - 8, m) + "px", top: lerp(c.y + 260, c.y - 6, m) + "px"});
    var r = k(dt, 0, .5);
    Object.assign(tap.style, {left: c.x + "px", top: c.y + "px", opacity: r > 0 && r < 1 ? 1 - r : 0, transform: "scale(" + lerp(.3, 1.5, eo(r)) + ")"});
  }
  TAPS.push({t: 58.4, at: function(){ return elC(c2); }});
  TAPS.push({t: 70.0, at: function(){ return elC(c3); }});
  TAPS.push({t: 76.4, at: function(){ return elC(ug.querySelector("button")); }});

  var NOTE_NEW = {id: "n3", t: "내일까지 체육복 챙기기", pin: false, until: "2026-12-10"};
  function notesAt(t){ var L = S0().notes.slice(); if(t >= 59.6 && t < 66.2) L.push(NOTE_NEW); return L; }

  function set(t){
    var inTitle = t < 4, inChalk = t >= 4 && t < 19, inBoard = t >= 18.7 && t < 98, inEnd = t >= 98;
    show(title, inTitle); show(chalk, inChalk); show(bw, inBoard); show(endc, inEnd);
    show(ph, false); show(chip, false); show(ug, false); show(cowl, inChalk); show(demo, t >= 4 && t < 98);
    var c = CAP.filter(function(x){ return t >= x[0] && t < x[1]; })[0];
    show(cap, !!c); if(c){ var sp = cap.firstChild; if(sp.dataset.k !== String(c[0])){ sp.dataset.k = c[0]; sp.innerHTML = c[2]; } cap.style.opacity = Math.min(k(t, c[0], c[0] + .3), 1 - k(t, c[1] - .25, c[1])); }
    hideCalls(); tap.style.opacity = 0; cur.style.opacity = 0;
    if(inTitle){
      title.firstChild.style.opacity = k(t, .2, .6); title.querySelector("h1").style.transform = "translateY(" + (1 - eo(k(t, 0, .8))) * 50 + "px)";
      title.style.opacity = 1 - k(t, 3.6, 4.0); return;
    }
    if(inChalk){
      var cu = 0;
      LN.forEach(function(l, i){ var f = k(t, l[2], l[3]); if(!lnEl[i].dataset.w) lnEl[i].dataset.w = lnEl[i].scrollWidth || 1; lnEl[i].style.width = (f * (+lnEl[i].dataset.w + 20)) + "px"; });
      // 종
      var rg = t > 11 && t < 12.6 ? Math.sin((t - 11) * 38) * 22 * (1 - k(t, 11, 12.6)) : 0;
      bell.style.transform = "rotate(" + rg + "deg)"; bell.style.opacity = t > 10.7 && t < 13 ? 1 : 0;
      // 지우개: 12.4~15.8 왼쪽→오른쪽으로 쓸어 지움
      var d = eio(k(t, 12.4, 15.8)), dx = lerp(-340, 1900, d);
      duster.style.left = dx + "px"; duster.style.opacity = t > 12.3 && t < 16.2 ? 1 : 0; duster.style.top = (200 + Math.sin(d * 18) * 120) + "px";
      ctx.style.clipPath = t > 12.4 ? "inset(0 0 0 " + Math.max(0, dx + 170) + "px)" : "none";
      cowl.style.transform = "translateY(" + (-Math.abs(Math.sin(t * 3)) * (t > 15.8 ? 4 : 12)) + "px)";
      chalk.style.opacity = t >= 18.7 ? 0 : 1; if(t >= 18.3) chalk.style.opacity = 1 - k(t, 18.3, 18.8);
      if(t < 18.7) return;
    }
    if(!inBoard && !inEnd) return;
    if(inEnd){
      var q = endc.querySelector(".q"), n = endc.querySelector(".next"), a = k(t, 98, 98.6);
      endc.style.opacity = a; q.style.transform = "scale(" + lerp(.92, 1, eo(a)) + ")"; n.style.opacity = k(t, 100.2, 100.8); n.style.transform = "translateY(" + (1 - eo(k(t, 100.2, 100.8))) * 60 + "px)";
      return;
    }
    /* ── 칠판(우리 반 화면) 장면들 ── */
    var S = S0(), h = 8, m = 30, key, sc = 1, bx = 0, by = 0;
    if(t < 40){ S.notes = S0().notes; key = "a"; }
    else if(t < 52){
      if(t < 43.5){ h = 9; m = 10; } else if(t < 47.5){ h = 10; m = 43; } else { h = 12; m = 40; }
      key = "b" + h + m; show(chip, true); chip.textContent = "⏩ " + ("0" + h).slice(-2) + ":" + ("0" + m).slice(-2);
    } else if(t < 82){
      var e = eio(k(t, 52, 53.4)); sc = lerp(1, .62, e); bx = lerp(0, 700, e); by = lerp(0, 230, e);
      h = 8; m = 40; S.notes = notesAt(t); if(t >= 70) m = 46;
      if(t >= 77.2){ S.last = {id: "u1", t: "5분 뒤 강당으로 모여요", at: new RD(2026, 11, 9, 8, 46).getTime()}; localStorage.setItem("ttcb_ack", JSON.stringify({ids: ["u1"]})); }
      else localStorage.removeItem("ttcb_ack");
      key = "c" + S.notes.length + (t >= 77.2 ? "u" : "") + m;
    } else {
      sc = 1; if(t < 83.2){ h = 9; m = 43; } else { h = 9; m = 50; }
      key = "d" + m;
    }
    board(S, h, m, key);
    bw.style.transform = "translate(" + bx + "px," + by + "px) scale(" + sc + ")";
    bw.style.boxShadow = sc < 1 ? "0 30px 70px rgba(4,52,44,.35)" : "none";
    // 칠판이 밝은 배경 위로 줄어들 때의 바탕
    st.style.background = "#EAF6F1";
    bw.style.opacity = t < 19.3 ? k(t, 18.7, 19.2) : 1;

    /* 19~40 설명 5곳 */
    if(t >= 19 && t < 40){
      var L5 = [[19, 24, ".k-bub", "칠판이 켜지면 우리 반 화면", "left"], [24, 29, ".k-tt", "담당 선생님 시간표", "lefty"], [29, 33, ".k-ml", "오늘 급식", "lefty"], [33, 37, ".k-nt", "알림장 · 주번(번호)", "left"], [37, 40, ".k-bdc", "게시판", "left"]];
      L5.forEach(function(x, i){ call(i, x[2], i + 1, x[3], 0, t - x[0], x[4]); if(t >= x[1]) show(rings[i], false), show(tags[i], false); });
      for(var j = 0; j < 5; j++){ if(t >= L5[j][1] || t < L5[j][0]){ show(rings[j], false); show(tags[j], false); } }
    }
    /* 40~52 시간 흐름: 큰 알림 */
    if(t >= 40 && t < 52){ var tt = t < 43.5 ? 40 : t < 47.5 ? 43.5 : 47.5; var sel = t < 43.5 ? ".k-bub" : t < 47.5 ? ".k-bub" : ".k-ml"; call(0, sel, "⏱", t < 43.5 ? "지금 1교시 · 남은 시간" : t < 47.5 ? "🚶 과학실로 이동" : "점심 급식", 0, t - tt, "left"); }
    /* 52~82 휴대폰 + 칠판 */
    if(t >= 52 && t < 82){
      show(ph, true); var pe = eo(k(t, 52, 53.2)); ph.style.opacity = pe; ph.style.transform = "translateX(" + (1 - pe) * -200 + "px)";
      var text = "", r2 = "", on2 = false, on3 = false, onres = 0, red = false;
      if(t < 67){ text = typed("칠판: 내일까지 체육복 챙기기", t, 53.4, 5.5); if(t >= 58.4) on2 = true; if(t >= 59){ r2 = "✔ <b>우리 반 칠판에</b> 보냈어요<br>기한: 내일까지"; onres = k(t, 59, 59.5); } }
      else if(t < 82){ text = typed("5분 뒤 강당으로 모여요", t, 67.6, 6.5); if(t >= 70.0) on3 = true; if(t >= 70.4){ red = true; r2 = "📢 <b>칠판 전체 화면</b>으로<br>보냈어요"; onres = k(t, 70.4, 70.9); }
        if(t >= 77.5){ r2 = "✔ <b>확인됨</b><br>학생이 [확인했어요]를 눌렀어요"; onres = k(t, 77.5, 78); } }
      tx.textContent = text; c1.classList.remove("on"); c2.classList.toggle("on", on2); c3.classList.toggle("on", on3);
      rs.innerHTML = r2; rs.className = "res" + (red ? " red" : ""); rs.style.opacity = onres;
      // 칠판 알림장 새 줄 강조 + 기한 지나면 내려감
      if(t >= 59.6 && t < 66.4){
        var li = Array.prototype.filter.call(bd.querySelectorAll(".k-nt li"), function(x){ return x.textContent.indexOf("체육복") >= 0; })[0];
        if(li){ var fo = k(t, 63.8, 65.8); li.style.opacity = 1 - fo; li.style.transform = "translateX(" + fo * 120 + "px)"; li.style.outline = t < 63.6 ? "5px solid #FF7A1A" : "none"; li.style.background = t < 63.6 ? "#FFF3DC" : ""; }
        if(t < 63.6){ call(0, ".k-nt", "✔", "알림장에 올라왔어요 · 내일까지", 0, t - 59.6, "left"); }
        if(t >= 63.4 && t < 66){ chip.style.cssText = "display:block;right:60px;top:20px"; chip.textContent = "⏰ 내일이 지나면…"; }
      }
      // 긴급 전달 전체 화면
      var urg = t >= 71 && t < 77.1; show(ug, urg);
      if(urg){ ug.style.opacity = k(t, 71, 71.4); ug.querySelector("button").style.transform = t > 76.4 && t < 76.9 ? "scale(.92)" : ""; }
    }
    /* 82~98 1교시 종, 선생님 들어가기 직전 */
    if(t >= 82){
      if(t >= 83.2 && t < 86){ var sh = Math.sin((t - 83.2) * 40) * 20 * (1 - k(t, 83.2, 86)); chip.style.cssText = "display:block;right:60px;top:20px;font-size:40px"; chip.textContent = "🔔 땡— 1교시 끝"; chip.style.transform = "rotate(" + sh * .3 + "deg)"; } else chip.style.transform = "";
      if(t >= 86){ call(0, ".k-in", "🔒", "선생님 들어가기", 0, t - 86.5, "lefty"); }
      var inc = R(".k-in");
      if(t >= 88){ TAPS[3] = TAPS[3] || {t: 91.0, at: function(){ return bwC(".k-in"); }}; }
      // 눌러 들어가기 직전에 커서가 멈춤 (탭 효과 없음)
      if(t >= 88.2){
        var cc = bwC(".k-in"), mm = eio(k(t, 88.2, 90.6));
        Object.assign(cur.style, {opacity: k(t, 88.2, 88.6), left: lerp(cc.x + 400, cc.x - 8, mm) + "px", top: lerp(cc.y + 380, cc.y - 6, mm) + "px"});
        tap.style.opacity = 0;
      }
      bw.style.transform = "none";
      if(t >= 95) bw.style.filter = "brightness(" + (1 - .45 * k(t, 95, 97.5)) + ")"; else bw.style.filter = "";
    } else bw.style.filter = "";
    if(t < 82 || t >= 82 && false) drawTap(t);
    if(t >= 52 && t < 82) show(demo, true);
    if(t < 83.2 || t >= 86) { if(t < 63.4 || t >= 66) { if(t >= 40 && t < 52) show(chip, true); } }
    if(t >= 52 && t < 63.4) show(chip, false);
    if(t >= 66 && t < 83.2) show(chip, false);
  }

  var imgs = [];
  var ready = (document.fonts ? Promise.all([document.fonts.load("40px 'SN Jua'"), document.fonts.load("40px 'SN Dodum'")]).catch(function(){}) : Promise.resolve()).then(function(){ return document.fonts ? document.fonts.ready : null; });
  window.F1 = {len: LEN, ready: ready, set: set};
  ready.then(function(){
    var t = parseFloat(P.get("t")); if(!isNaN(t)){ set(t); return; }
    if(P.get("still")) return;
    var s0 = performance.now(); (function loop(){ set(((performance.now() - s0) / 1000) % LEN); requestAnimationFrame(loop); })();
  });
  set(0);
})();
