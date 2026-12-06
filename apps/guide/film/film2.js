/* 쌤 노트 소개 영상 3부작 · 2부 "수업 시간, 칠판 하나로 네 가지 수업" (가로 1920×1080, 135초)
   F2.set(t) → t초 순간의 화면(시간만으로 정해져 몇 번 찍어도 같음).
   화면 그림은 shots2.py 가 견본 모드(가짜 학교·가짜 선생님·학생 번호만)의 진짜 쌤 노트 화면을 찍은 것(s2/*.jpg).
   0~4.5 제목 · 4.5~26 이름→숫자 6자리→홈 · 26~56 교과서 수업 모드(수업 길·판서·휴대폰 리모컨) ·
   56~87 교실 도구·모둠 · 87~105 수학 실험실 · 105~116 수학 놀이터 · 116~127.5 수업 끝 🔒·1분 기록 · 127.5~135 다음 편 예고 */
(function(){
  "use strict";
  var st = document.getElementById("st"), LEN = 135, DIR = "s2/";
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

  /* ── 화면 그림 구간: [그림, 시작, 끝] (앞뒤 0.3초 겹쳐 바뀜) ── */
  var SEG = [
    ["a_names", 4.5, 9.7], ["a_pin0", 9.5, 11.4], ["a_pin2", 11.2, 12.7], ["a_pin4", 12.5, 13.7], ["a_pin6", 13.5, 15.4], ["a_home", 15.2, 21.2],
    ["b_start", 21, 26.5], ["b_lesson", 26.2, 31.2], ["b_road", 31, 38.2], ["b_pen1", 38.2, 42.7], ["b_pen2", 42.5, 46.3],
    ["t_pick0", 56, 58.3], ["t_pick1", 58, 61], ["t_pick2", 60.7, 65.4], ["t_timer0", 65.1, 69.5], ["t_score1", 69.2, 73.7], ["t_noise0", 73.4, 77.2],
    ["g_0", 77, 79], ["g_1", 78.8, 83], ["g_2", 82.7, 87.3],
    ["m_0", 87, 91.8], ["m_1", 91.5, 97.5], ["m_2", 97.2, 101.8], ["m_3", 101.5, 105.3],
    ["p_home", 105, 110.2], ["p_game", 109.9, 117.2], ["e_lock", 116.9, 121.4], ["e_note", 121.1, 127.8]
  ];
  var imgBox = mk(null, null, null, "imgs"), IM = {};
  SEG.forEach(function(s){ var i = new Image(); i.src = DIR + s[0] + ".jpg"; imgBox.appendChild(i); IM[s[0]] = i; });
  var psc = mk(null, null, null, "psc"), pbd = mk(null, '<img id="pb1"><img id="pb2" style="opacity:0">', psc, "pbd"), pph = mk(null, '<div class="s"><img></div>', psc, "pph");
  var pb1 = pbd.querySelector("#pb1"), pb2 = pbd.querySelector("#pb2"), phi = pph.querySelector("img");
  pb1.src = DIR + "b_lesson.jpg"; pb2.src = DIR + "b_lesson3.jpg"; phi.src = DIR + "r_phone.jpg";
  var pimgs = [pb1, pb2, phi];

  /* ── 제목 · 끝 카드 ── */
  var title = mk("card", '<div class="ser jua">담임 김쌤비의 하루 · 2부</div><h1 class="jua">수업 시간,<br><em>칠판 하나</em>로 네 가지 수업</h1><div class="sub">지난 이야기 — 아침 칠판이 말을 걸었고, 1교시 종이 울렸어요</div><div class="owl">' + owl({item: "book"}, 300) + '</div><div class="by">견본 인물 · 가짜 학교 자료로 만든 영상 · jidangmath가 Claude와 함께 제작</div>');
  var endc = mk("card end", '<div class="q jua">그런데,<br>오늘 수업에서 눈에 띈<br><em style="font-style:normal;color:#FFD960">학생 이야기</em>는 어디에?</div><div class="next jua">▶ 다음 편에 — 3부 <b>퇴근 전, 기록이 생기부 초안이 되다</b></div><div class="owl">' + owl({item: "paper", open: true}, 280) + '</div><div class="by">견본으로 먼저 써 보세요 · ' + SITE + ' (주소만 · 개인 QR 없음)</div>');
  var cap = mk(null, "<span></span>", null, "cap"), demo = mk(null, "견본 화면 · 가짜 학교 자료 (학생 이름은 번호로만)", null, "demo");
  var tap = mk(null, null, null, "tap"), cur = mk(null, '<svg viewBox="0 0 24 24" width="70" height="70"><path d="M5 2 L5 20 L9.5 15.6 L12.6 22 L15.4 20.7 L12.3 14.4 L18.5 14.4 Z" fill="#fff" stroke="#04342C" stroke-width="1.6" stroke-linejoin="round"/></svg>', null, "cur");
  var NR = 5, rings = [], tags = [];
  for(var q = 0; q < NR; q++){ rings.push(mk("ring", null, null)); tags.push(mk("tag", null, null)); rings[q].style.zIndex = 40; tags[q].style.zIndex = 41; }

  /* ── 자막 ── */
  var CAP = [
    [4.5, 9.5, "① 교실 기기에서는 <em>내 이름</em>을 누르고"], [9.7, 15.2, "② <em>숫자 6자리</em> — 화면에는 ●●●●●● 점으로만 보여요"],
    [15.4, 21, "홈에는 <em>오늘 내 수업</em> · ▶ 수업 시작 한 번"], [21.2, 26, "공용 기기라도 내 수업은 내 번호로 — 안 쓰면 <em>20분 뒤 잠겨요</em>"],
    [26.4, 31, "<em>교과서 수업 모드</em> — 오늘 쪽·단원과 오늘 목표가 먼저"], [31.2, 38, "아래 <em>수업 길 6단계</em> 줄 — 다시 꺼내기에서 확인·마무리까지"],
    [38.5, 46, "✏️ <em>판서</em>는 수업이 끝나면 지워져요"], [46.4, 56, "교과서를 들고 다니지 않아도 돼요 — <em>휴대폰 리모컨</em>으로 쪽 넘기기"],
    [56.3, 65.4, "🎲 <em>뽑기</em> — 학생은 번호로만 나와요"], [65.5, 77, "⏱️ 타이머 · 🏆 모둠 점수 · 🚦 소음 신호등"],
    [77.2, 87, "🧩 <em>모둠 편성</em> — 오늘 결석자는 저절로 빠지고, 칠판에 띄워요"],
    [87.2, 97.5, "🧪 <em>수학 실험실</em> — 예상 → 실험 → 이유 말하기"], [97.7, 105, "인터넷 없이, 손으로 움직이며"],
    [105.2, 110, "🎮 <em>수학 놀이터</em> — 놀이마다 배우는 수학이 적혀 있어요"], [110.2, 116.5, "수업 끝 남는 몇 분도 수학으로"],
    [117, 121.2, "수업 끝, <em>🔒 한 번</em> — 진도 저장 · 판서 지움 · 잠금"], [121.5, 127.5, "그리고 교사 수첩에는 <em>⏱️ 1분 기록</em>이 기다려요"]
  ];

  /* ── 손가락(커서) 길: [시간, x, y] 줄. 이어지는 점 사이를 부드럽게 움직이고 clicks 에서 누름 ── */
  var CUR = [
    [4.8, 1000, 800], [7.6, 1316, 547],
    [9.9, 1390, 700], [10.7, 1398, 524], [11.1, 1528, 604],  [12.0, 1528, 444], [12.4, 1528, 684], [13.0, 1657, 444], [13.4, 1657, 604],
    [14.4, 1657, 640], [19.6, 1339, 364],
    [21.5, 1200, 700], [25.3, 1693, 1025],
    [37.8, 900, 600], [38.6, 768, 38],
    [51.0, 1700, 640], [51.0, 1663, 533],
    [56.6, 700, 700], [57.9, 315, 938], [63, 900, 700], [64.9, 1441, 68], [69.0, 1541, 68], [73.2, 1633, 68], [76.0, 1200, 400], [77.9, 1818, 68], [82.0, 1675, 987],
    [88.5, 900, 300], [91.4, 835, 146], [92.5, 885, 146], [96.8, 690, 146], [101.0, 357, 451],
    [106.5, 700, 500], [108.4, 305, 640],
    [114.5, 900, 500], [116.2, 1035, 15], [118.5, 1035, 15], [123.5, 1000, 400], [124.6, 1043, 265], [126.5, 1043, 265]
  ];
  var CLICK = [8.0, 10.7, 11.1, 12.0, 12.4, 13.0, 13.4, 20.0, 25.5, 38.9, 51.2, 58.2, 65.1, 69.3, 73.3, 78.2, 82.3, 91.6, 97.0, 101.3, 108.6, 116.5, 124.9];
  var NOCUR = [[14.6, 19.4], [50, 51.1]];       // 이 구간은 커서를 쓰지 않는 곳(휴대폰 장면은 따로 그림)
  function curAt(t){
    var i = 0; while(i < CUR.length - 1 && CUR[i + 1][0] <= t) i++;
    var a = CUR[i], b = CUR[Math.min(i + 1, CUR.length - 1)];
    if(t < CUR[0][0] || t > CUR[CUR.length - 1][0]) return null;
    if(b[0] === a[0]) return {x: a[1], y: a[2]};
    var f = eio(cl((t - a[0]) / (b[0] - a[0]) * 1.0, 0, 1));
    // 시간이 많이 걸리는 구간은 처음엔 가만히 있다가 도착 직전에 움직임
    if(b[0] - a[0] > 3) f = eio(cl((t - (b[0] - 1.6)) / 1.6, 0, 1));
    return {x: lerp(a[1], b[1], f), y: lerp(a[2], b[2], f)};
  }

  /* ── 강조 표시(주황 테두리 + 말풍선): [시작, 끝, x, y, w, h, 글, 태그 위치 'b'아래 't'위 'l'왼 'r'오른] ── */
  var CALLS = [
    [15.6, 20.5, 981, 3, 108, 24, "20분 안 쓰면 저절로 잠겨요", "b"],
    [31.4, 38, 3, 957, 1898, 120, "수업 길 6단계 줄 · 단계마다 쓸 시간", "t"],
    [58.5, 65, 700, 280, 1000, 480, "뽑힌 학생은 번호로만", "t"],
    [87.4, 91.4, 270, 46, 430, 42, "예상 → 실험 → 이유 말하기", "b"],
    [105.4, 110, 520, 198, 1345, 118, "놀이마다 ‘배우는 수학’ 꼬리표", "t"],
    [117.2, 121, 1228, 424, 600, 232, "수업 끝 → 판서 지움 · 진도 저장 · 잠금", "l"],
    [121.6, 127, 662, 140, 650, 215, "방금 끝난 수업 — 어디까지 했어요?", "t"],
    [124.0, 127, 987, 243, 114, 44, "⏱️ 1분 기록", "r"]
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
      x = cl(x, 20, 1900 - tw);
      Object.assign(tg.style, {left: x + "px", top: y + "px", opacity: p});
    });
    for(var j = used; j < NR; j++){ show(rings[j], false); show(tags[j], false); }
  }

  function drawCursor(t){
    var c = curAt(t), hide = NOCUR.some(function(r){ return t > r[0] && t < r[1]; }) || (t > 46.4 && t < 50.2);
    var ph = t >= 46.3 && t < 56;
    if(ph){ var m = eio(k(t, 49.4, 51.1)); c = {x: lerp(1760, 1662, m), y: lerp(640, 376, m)}; hide = t < 49.4 || t > 52.6; }
    if(!c || hide){ cur.style.opacity = 0; } else { Object.assign(cur.style, {opacity: 1, left: c.x - 8 + "px", top: c.y - 6 + "px"}); }
    var best = null; CLICK.concat([51.2]).forEach(function(ct){ if(t >= ct && t < ct + .55) best = ct; });
    if(best != null && c && !hide){ var r = k(t, best, best + .55); Object.assign(tap.style, {left: c.x + "px", top: c.y + "px", opacity: 1 - r, transform: "scale(" + lerp(.3, 1.5, eo(r)) + ")"}); }
    else tap.style.opacity = 0;
  }

  function set(t){
    var inTitle = t < 4.5, inEnd = t >= 127.5, inPh = t >= 46.3 && t < 56;
    show(title, inTitle); show(endc, inEnd); show(psc, inPh); show(imgBox, !inTitle && !inEnd && !inPh);
    show(demo, !inTitle && !inEnd);
    var c = CAP.filter(function(x){ return t >= x[0] && t < x[1]; })[0];
    show(cap, !!c); if(c){ var sp = cap.firstChild; if(sp.dataset.k !== String(c[0])){ sp.dataset.k = c[0]; sp.innerHTML = c[2]; } cap.style.bottom = (t >= 31 && t < 46.3) ? "130px" : "14px"; cap.style.opacity = Math.min(k(t, c[0], c[0] + .3), 1 - k(t, c[1] - .25, c[1])); }
    if(inTitle){
      title.firstChild.style.opacity = k(t, .2, .6); title.querySelector("h1").style.transform = "translateY(" + (1 - eo(k(t, 0, .8))) * 50 + "px)";
      title.style.opacity = 1 - k(t, 4.1, 4.5); cur.style.opacity = 0; tap.style.opacity = 0; drawCalls(-1); return;
    }
    if(inEnd){
      var q = endc.querySelector(".q"), n = endc.querySelector(".next"), a = k(t, 127.5, 128.1);
      endc.style.opacity = a; q.style.transform = "scale(" + lerp(.92, 1, eo(a)) + ")"; n.style.opacity = k(t, 130, 130.6); n.style.transform = "translateY(" + (1 - eo(k(t, 130, 130.6))) * 60 + "px)";
      cur.style.opacity = 0; tap.style.opacity = 0; drawCalls(-1); return;
    }
    if(inPh){
      var e = eo(k(t, 46.3, 47.1)); psc.style.opacity = e;
      pbd.style.transform = "translateX(" + (1 - e) * -120 + "px)"; pph.style.transform = "translateX(" + (1 - e) * 160 + "px)";
      var f = k(t, 51.3, 51.9); pb1.style.opacity = 1 - f; pb2.style.opacity = f; pb2.style.transform = "translateX(" + (1 - eo(f)) * 80 + "px)";
      drawCalls(-1); drawCursor(t); return;
    }
    psc.style.opacity = 1;
    // 그림 겹쳐 바꾸기
    SEG.forEach(function(s){
      var a = t >= s[1] && t < s[2], o = 0;
      if(a) o = Math.min(1, k(t, s[1], s[1] + .3));
      IM[s[0]].style.opacity = o; IM[s[0]].style.zIndex = Math.round(s[1] * 10);
    });
    // 56초: 휴대폰 장면에서 돌아올 때 부드럽게
    if(t >= 56 && t < 56.4) imgBox.style.opacity = k(t, 56, 56.4); else imgBox.style.opacity = 1;
    drawCalls(t); drawCursor(t);
  }

  var ready = Promise.all(Object.keys(IM).map(function(n){ return IM[n].decode ? IM[n].decode().catch(function(){}) : Promise.resolve(); }).concat(pimgs.map(function(i){ return i.decode ? i.decode().catch(function(){}) : Promise.resolve(); })).concat([
    document.fonts ? Promise.all([document.fonts.load("40px 'SN Jua'"), document.fonts.load("40px 'SN Dodum'")]).catch(function(){}) : Promise.resolve()])).then(function(){ return document.fonts ? document.fonts.ready : null; });
  window.F2 = {len: LEN, ready: ready, set: set};
  ready.then(function(){
    var t = parseFloat(P.get("t")); if(!isNaN(t)){ set(t); return; }
    if(P.get("still")) return;
    var s0 = performance.now(); (function loop(){ set(((performance.now() - s0) / 1000) % LEN); requestAnimationFrame(loop); })();
  });
  set(0);
})();
