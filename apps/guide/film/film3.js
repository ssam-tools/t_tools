/* 쌤 노트 소개 영상 3부작 · 3부 "퇴근 전, 기록이 생기부 초안이 되다" (가로 1920×1080, 138초)
   F3.set(t) → t초 순간의 화면(시간만으로 정해져 몇 번 찍어도 같음).
   화면 그림은 shots3.py 가 견본 모드(가짜 학교·가짜 선생님)의 진짜 쌤 노트 화면을 찍은 것(s3/*.jpg) — 학생 이름은 지우고 번호만.
   0~4.5 제목 · 4.5~24.5 1분 기록 · 24.5~52.5 출결·결석신고서·학생 카드·말로 기록 ·
   52.5~121 생기부 도우미(나무·근거·초안·점검·확정·글자 수·마감) · 121~130 퇴근 도장 · 130~138 맺음 */
(function(){
  "use strict";
  var st = document.getElementById("st"), LEN = 138, DIR = "s3/";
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

  /* ── 화면 그림 구간: [그림, 시작, 끝] ── */
  var SEG = [
    ["a_note", 4.5, 9.2], ["a_m1", 9, 12.2], ["a_m2", 12, 14.7], ["a_m3", 14.5, 18.2], ["a_m4", 18, 20.7], ["a_jr1", 20.5, 24.8],
    ["b_att", 24.5, 29.2], ["b_form", 29, 35.2], ["b_cards", 35, 40.2], ["b_cards2", 40, 42.2],
    ["b_v1", 42, 45.2], ["b_v3", 45, 48.2], ["b_v4", 48, 52.8],
    ["c_tree", 52.5, 59.2], ["c_base", 59, 65.2], ["c_pick", 65, 71.2], ["c_bank", 71, 76.2], ["c_fill", 76, 81.2],
    ["c_blank", 81, 87.2], ["c_stop", 87, 94.2], ["c_good", 94, 98.2], ["c_confirm", 98, 102.2], ["c_done", 102, 106.2],
    ["c_set", 106, 112.2], ["c_tree2", 112, 116.2], ["c_due", 116, 121.2],
    ["d_home", 121, 123.6], ["d_stamp", 123.4, 126.5], ["d_stamp2", 126.2, 130.2]
  ];
  var imgBox = mk(null, null, null, "imgs"), IM = {};
  SEG.forEach(function(s){ var i = new Image(); i.src = DIR + s[0] + ".jpg"; imgBox.appendChild(i); IM[s[0]] = i; });

  /* ── 제목 · 끝 카드 ── */
  var title = mk("card", '<div class="ser jua">담임 김쌤비의 하루 · 3부</div><h1 class="jua">퇴근 전,<br><em>기록</em>이 생기부 <em>초안</em>이 되다</h1><div class="sub">지난 이야기 — 수업이 끝나자 교사 수첩에 ‘1분 기록’이 기다렸어요</div><div class="owl">' + owl({item: "paper"}, 300) + '</div><div class="by">견본 인물 · 가짜 학교 자료로 만든 영상 · jidangmath가 Claude와 함께 제작</div>');
  var endc = mk("card end", '<div class="q jua">기록은 <em style="font-style:normal;color:#FFD960">근거</em>가 되고,<br>확정은 <em style="font-style:normal;color:#FFD960">선생님</em>이 해요</div><div class="next jua">먼저 <b>견본 모드</b>로 써 보세요 · 안내서에 쪽마다 있어요</div><div class="owl">' + owl({item: "stamp", open: true}, 280) + '</div><div class="by">' + SITE + ' (주소만 · 개인 QR 없음) · 학생 이름·생기부 문장은 모두 가상 예시</div>');
  var cap = mk(null, "<span></span>", null, "cap"), demo = mk(null, "견본 화면 · 가짜 학교 자료 (학생 이름은 번호로만)", null, "demo");
  var tap = mk(null, null, null, "tap"), cur = mk(null, '<svg viewBox="0 0 24 24" width="70" height="70"><path d="M5 2 L5 20 L9.5 15.6 L12.6 22 L15.4 20.7 L12.3 14.4 L18.5 14.4 Z" fill="#fff" stroke="#04342C" stroke-width="1.6" stroke-linejoin="round"/></svg>', null, "cur");
  var NR = 3, rings = [], tags = [];
  for(var q = 0; q < NR; q++){ rings.push(mk("ring", null, null)); tags.push(mk("tag", null, null)); rings[q].style.zIndex = 40; tags[q].style.zIndex = 41; }

  /* ── 자막 ── */
  var CAP = [
    [4.6, 9.2, "수업이 끝나면 홈에서 <em>⏱️ 1분 기록</em>"], [9.4, 12.2, "눈에 띈 <em>학생 번호</em>를 누르고"], [12.4, 14.7, "장면을 고르면"],
    [14.8, 18.2, "<em>한 일</em>만 누르면 돼요 — 글은 안 써도 돼요"], [18.4, 20.6, "저장하면 학생 기록에 쌓여요"], [20.8, 24.6, "📒 <em>수업 기록장</em>에는 반별 진도가 쌓여요"],
    [24.8, 29, "우리 반 <em>출결</em> — 눌러서 지각·결석·인정 표시"], [29.2, 35, "이어진 결석은 <em>결석신고서</em>로 자동 정리"],
    [35.2, 42, "📇 <em>학생 카드</em> — 출결·상담·기록을 한 화면에 (이름은 번호로 가림)"],
    [42.2, 45, "🎙️ <em>말로 기록</em> — 상담·회의를 말로 남겨요"], [45.2, 48, "받아쓴 글은 먼저 이 기기 안에서"],
    [48.2, 52.5, "이름·연락처는 <em>가린 뒤</em>에 정리 요청문이 돼요"],
    [52.8, 59, "📑 <em>생기부 도우미</em> — 🌳 학급 기록 나무로 우리 반 진행이 한눈에"], [59.2, 65, "한 학생의 <em>근거 기록</em>이 날짜·출처와 함께 모여요"],
    [65.2, 71, "✨ 기록으로 만든 <em>초안 후보</em> — 이 기기 안에서 만든 글이에요"], [71.2, 76, "🗃️ 문장 은행에서 문장을 골라도 되고"], [76.2, 81, "빈칸은 <em>직접 본 내용</em>으로 채워요"],
    [81.2, 87, "초안에 빈칸이 남으면 점검에 걸려요"], [87.2, 94, "빈칸이 있거나 <em>AI가 준 글이 그대로</em>면 확정이 막혀요"],
    [94.2, 98, "글자 수는 <em>나이스 바이트</em> 기준으로 세요"], [98.2, 102, "문장마다 근거를 보고 <em>선생님이 확정</em>"], [102.2, 106, "확정하면 복사 — 나이스에는 선생님이 붙여 넣어요"],
    [106.2, 112, "글자 수 기본값은 <em>예시</em> — 학교 기재요령에 맞게 바꾸세요"], [112.2, 116, "확정한 학생은 🌳에 <em>열매</em>로 남아요"],
    [116.2, 121, "📅 <em>마감일</em>을 정하면 D-n과 남은 학생이 보여요"],
    [121.2, 123.6, "오늘 챙길 일을 다 했다면"], [123.8, 130, "🙌 <em>퇴근 도장</em> 쾅!"]
  ];

  /* ── 손가락(커서) 길: [시간, x, y] ── */
  var CUR = [
    [5.5, 900, 500], [8.2, 1043, 265],
    [9.6, 1043, 265], [11.0, 1050, 402], [12.6, 1100, 560], [13.6, 778, 594], [15.2, 778, 594], [16.6, 958, 594], [17.4, 1267, 771], [19.0, 1267, 771],
    [25.5, 900, 500], [28.2, 900, 500], [30.2, 1100, 600], [33.5, 1805, 304],
    [36.0, 1500, 800], [38.5, 378, 444],
    [43.0, 700, 300], [44.5, 396, 172], [46.0, 1200, 380], [47.4, 1200, 380], [48.6, 1554, 1047],
    [53.5, 1600, 700], [57.0, 1489, 423], [60.0, 1500, 700], [62.0, 400, 207],
    [65.6, 1804, 137], [68.0, 1243, 497], [71.6, 1215, 978], [74.0, 900, 600], [77.0, 900, 600],
    [81.6, 1200, 400], [86.0, 1348, 978], [88.0, 1348, 978], [93.0, 1000, 600],
    [98.6, 1348, 978], [101.0, 1198, 669], [102.6, 1198, 669],
    [106.5, 1500, 700], [110.8, 1148, 760],
    [113.0, 1500, 700], [114.0, 1489, 423], [116.6, 1500, 700], [119.0, 1100, 140],
    [121.5, 900, 500], [123.2, 665, 556]
  ];
  var CLICK = [8.4, 9.9, 11.2, 12.7, 15.2, 16.7, 17.5, 29.4, 38.7, 44.6, 47.5, 48.7, 57.2, 62.2, 65.7, 68.3, 71.8, 76.3, 86.3, 98.8, 101.2, 111, 114.2, 123.4];
  var NOCUR = [[23.5, 25.4], [51, 53.4], [124.8, 131]];
  function curAt(t){
    var i = 0; while(i < CUR.length - 1 && CUR[i + 1][0] <= t) i++;
    var a = CUR[i], b = CUR[Math.min(i + 1, CUR.length - 1)];
    if(t < CUR[0][0] || t > CUR[CUR.length - 1][0]) return null;
    if(b[0] === a[0]) return {x: a[1], y: a[2]};
    var f = eio(cl((t - a[0]) / (b[0] - a[0]), 0, 1));
    if(b[0] - a[0] > 3) f = eio(cl((t - (b[0] - 1.6)) / 1.6, 0, 1));
    return {x: lerp(a[1], b[1], f), y: lerp(a[2], b[2], f)};
  }

  /* ── 강조 표시: [시작, 끝, x, y, w, h, 글, 태그 위치 'b'아래 't'위 'l'왼 'r'오른] ── */
  var CALLS = [
    [5.2, 9, 989, 245, 109, 40, "눈에 띈 학생이 있었다면", "b"],
    [14.8, 18, 748, 579, 254, 30, "눌러 담기만 하면 끝", "b"],
    [25.2, 29, 566, 378, 322, 125, "연속 지각은 자동으로 표시", "b"],
    [29.6, 35, 1752, 290, 107, 28, "결석신고서 자동 작성", "l"],
    [35.5, 40, 247, 367, 263, 153, "출결·상담·기록 한 장", "r"],
    [48.4, 52.5, 236, 265, 1100, 238, "이름·연락처를 가린 요청문", "b"],
    [53.2, 59, 1122, 192, 733, 727, "🌳 잎마다 한 학생 · 진행 색", "l"],
    [59.5, 65, 508, 185, 582, 120, "날짜와 출처가 함께", "b"],
    [65.5, 71, 593, 362, 720, 356, "AI가 아니라 내 기록으로 만든 후보", "t"],
    [81.5, 87, 1122, 925, 733, 36, "빈칸 · 글자 수 · 비슷한 문장 점검", "t"],
    [87.5, 94, 612, 414, 680, 252, "빈칸·AI 글 그대로 → 확정 단추 막힘", "t"],
    [94.4, 98, 1122, 892, 264, 36, "한글 3바이트 · 영문·숫자 1바이트", "t"],
    [98.5, 102, 612, 392, 680, 297, "근거를 눈으로 확인", "t"],
    [106.5, 112, 712, 325, 480, 42, "학교 기재요령에 맞게 바꾸는 값", "b"],
    [112.5, 116, 1464, 400, 50, 46, "확정 열매", "r"],
    [116.5, 121, 258, 123, 1597, 106, "마감일 · D-n · 남은 학생", "b"],
    [121.4, 123.4, 619, 542, 93, 27, "🙌 퇴근 도장", "r"]
  ];
  function drawCalls(t){
    var used = 0;
    CALLS.forEach(function(c){
      if(t < c[0] || t >= c[1] || used >= NR) return;
      var i = used++, p = eo(k(t, c[0], c[0] + .35)) * (1 - k(t, c[1] - .3, c[1])), pad = 10, rg = rings[i], tg = tags[i];
      show(rg, true); show(tg, true);
      Object.assign(rg.style, {left: c[2] - pad + "px", top: c[3] - pad + "px", width: c[4] + 2 * pad + "px", height: c[5] + 2 * pad + "px", opacity: p, transform: "scale(" + lerp(1.05, 1, p) + ")"});
      tg.innerHTML = c[6]; var tw = tg.offsetWidth || 500, x = c[2] + 10, y = c[3] + c[5] + 24;
      if(c[7] === "t") y = c[3] - 74; else if(c[7] === "l"){ x = c[2] - tw - 40; y = c[3] + 20; } else if(c[7] === "r"){ x = c[2] + c[4] + 34; y = c[3] + 2; }
      x = cl(x, 20, 1900 - tw); y = cl(y, 10, 1000);
      Object.assign(tg.style, {left: x + "px", top: y + "px", opacity: p});
    });
    for(var j = used; j < NR; j++){ show(rings[j], false); show(tags[j], false); }
  }

  function drawCursor(t){
    var c = curAt(t), hide = NOCUR.some(function(r){ return t > r[0] && t < r[1]; });
    if(!c || hide){ cur.style.opacity = 0; } else { Object.assign(cur.style, {opacity: 1, left: c.x - 8 + "px", top: c.y - 6 + "px"}); }
    var best = null; CLICK.forEach(function(ct){ if(t >= ct && t < ct + .55) best = ct; });
    if(best != null && c && !hide){ var r = k(t, best, best + .55); Object.assign(tap.style, {left: c.x + "px", top: c.y + "px", opacity: 1 - r, transform: "scale(" + lerp(.3, 1.5, eo(r)) + ")"}); }
    else tap.style.opacity = 0;
  }

  function set(t){
    var inTitle = t < 4.5, inEnd = t >= 130.2;
    show(title, inTitle); show(endc, inEnd); show(imgBox, !inTitle && !inEnd); show(demo, !inTitle && !inEnd);
    var c = CAP.filter(function(x){ return t >= x[0] && t < x[1]; })[0];
    show(cap, !!c); if(c){ var sp = cap.firstChild; if(sp.dataset.k !== String(c[0])){ sp.dataset.k = c[0]; sp.innerHTML = c[2]; } cap.style.bottom = "14px"; cap.style.opacity = Math.min(k(t, c[0], c[0] + .3), 1 - k(t, c[1] - .25, c[1])); }
    if(inTitle){
      title.firstChild.style.opacity = k(t, .2, .6); title.querySelector("h1").style.transform = "translateY(" + (1 - eo(k(t, 0, .8))) * 50 + "px)";
      title.style.opacity = 1 - k(t, 4.1, 4.5); cur.style.opacity = 0; tap.style.opacity = 0; drawCalls(-1); return;
    }
    if(inEnd){
      var q = endc.querySelector(".q"), n = endc.querySelector(".next"), a = k(t, 130.2, 130.8);
      endc.style.opacity = a; q.style.transform = "scale(" + lerp(.92, 1, eo(a)) + ")"; n.style.opacity = k(t, 132.6, 133.2); n.style.transform = "translateY(" + (1 - eo(k(t, 132.6, 133.2))) * 60 + "px)";
      cur.style.opacity = 0; tap.style.opacity = 0; drawCalls(-1); return;
    }
    SEG.forEach(function(s){
      var a = t >= s[1] && t < s[2], o = 0;
      if(a) o = Math.min(1, k(t, s[1], s[1] + .3));
      IM[s[0]].style.opacity = o; IM[s[0]].style.zIndex = Math.round(s[1] * 10);
    });
    imgBox.style.opacity = 1;
    drawCalls(t); drawCursor(t);
  }

  var ready = Promise.all(Object.keys(IM).map(function(n){ return IM[n].decode ? IM[n].decode().catch(function(){}) : Promise.resolve(); }).concat([
    document.fonts ? Promise.all([document.fonts.load("40px 'SN Jua'"), document.fonts.load("40px 'SN Dodum'")]).catch(function(){}) : Promise.resolve()])).then(function(){ return document.fonts ? document.fonts.ready : null; });
  window.F3 = {len: LEN, ready: ready, set: set};
  ready.then(function(){
    var t = parseFloat(P.get("t")); if(!isNaN(t)){ set(t); return; }
    if(P.get("still")) return;
    var s0 = performance.now(); (function loop(){ set(((performance.now() - s0) / 1000) % LEN); requestAnimationFrame(loop); })();
  });
  set(0);
})();
