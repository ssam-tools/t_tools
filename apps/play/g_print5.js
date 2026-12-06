/* 🖨 학습지 만들기 5단계 (v2.122) — 📦 행사 꾸러미
   수학 행사(수학의 날·축제) 한 번에 필요한 인쇄물을 학년·부스 수·인원·시간만 골라 만듭니다.
   · 운영 안내(준비물·부스 배치도·시간표·모둠 회전표) · 부스 카드(규칙+문제, 정답은 교사용) · 스탬프 카드 · 수학 방탈출 · 상장
   · 문제는 g_nono.js 의 K.PRINT.build(회차 번호 시드)로 만들어, 앞 단계에서 '답이 하나뿐'임을 확인한 것만 씁니다.
   · 방탈출 열쇠 숫자는 '답이 하나뿐인 퍼즐을 푼 뒤 정해진 칸(글자)의 수'라서 따로 답을 외울 필요가 없고 정답이 하나로 정해집니다.
   · 학생 정보는 저장하지 않습니다. 이름·반은 종이에 손으로 적는 빈칸입니다. */
(function(){
  "use strict";
  if(!K.PRINT || !K.PRINT.into || !K.PRINT.sheet) return;
  var P0 = K.PRINT, KINDS = P0.kinds, h = K.h, btn = K.btn, ri = K.ri, pick = K.pick, shuffle = K.shuffle, rnd = K.rnd;
  var SEC = '<section class="ps">';
  var BOOTHS = ["make24", "magic", "maze", "sudoku", "crypt", "pyramid", "match", "caesar", "euler", "prob"];
  var MIXES = [[1, 2, 1, 0, 0], [0, 1, 2, 1, 0], [0, 0, 1, 2, 1]];   // 쉬움 · 보통 · 도전 : ★별 문제 수(부스 한 쪽에 4문제)
  var LVN = ["쉬움", "보통", "도전"];
  var TIME_OPEN = 5, TIME_CLOSE = 5;
  function esc(s){ return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  function icon(k){ return P0.icons[k] || "⭐"; }
  function gtxt(g){ return g === "mix" ? "전체 학년" : "중" + g; }
  function seedFor(base, i){ return (base * 31 + i * 977) % 9999 + 1; }
  function foot(left, ev){ return '<p class="pf"><span>' + left + "</span><span>" + (ev.credit ? P0.credit : "") + "</span></p>"; }
  function head(title, ev, blank){ return '<div class="ph"><b>' + title + "</b>" + (blank ? "<span>___학년 ___반 ___번 이름 __________</span>" : "<span>" + (ev.name ? esc(ev.name) : "") + "</span>") + "</div>"; }

  /* ---------- 부스 카드: 부스마다 K.PRINT.build 로 문제지+정답지 ---------- */
  function boothOpt(ev, i){
    var o = {kind: BOOTHS[i], lv: "mix", mix: MIXES[ev.lv].slice(), per: 4, pages: 1, ans: true, grade: ev.grade, credit: ev.credit, seed: seedFor(ev.seed, i),
      pre: "부스 " + (i + 1) + " · " + icon(BOOTHS[i]) + " ", preAns: "부스 " + (i + 1) + " · ", howAdd: " ✔ 다 풀면 부스 선생님께 확인받고 도장을 받아요."};
    for(var t = 0; t < 30 && P0.plan(o).length > 1; t++){ for(var j = 4; j >= 0; j--) if(o.mix[j]){ o.mix[j]--; break; } }
    return o;
  }
  function booths(ev, step, done){
    var probs = [], answers = [], i = 0;
    (function next(){
      if(i >= ev.booths) return done(probs, answers);
      step("부스 카드 " + (i + 1) + "/" + ev.booths);
      P0.build(boothOpt(ev, i), function(){}, function(html){
        var parts = html.split(SEC).slice(1); probs.push(SEC + parts[0]); answers.push(parts.slice(1).map(function(x){ return SEC + x; }).join("")); i++; setTimeout(next, 0);
      });
    })();
  }

  /* ---------- 운영 안내 ---------- */
  function roundMin(ev){ return Math.floor((ev.time - TIME_OPEN - TIME_CLOSE) / ev.booths); }
  function mapSVG(ev){
    var n = ev.booths, top = Math.ceil(n / 2), bot = n - top, W = 180, H = 84, s = '<svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid meet" font-family="sans-serif" font-weight="700">';
    function box(i, x, y, w){ return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="18" fill="#fff" stroke="#000" stroke-width="0.8"/><text x="' + (x + w / 2) + '" y="' + (y + 8) + '" font-size="6.2" text-anchor="middle">' + (i + 1) + "</text><text x=\"" + (x + w / 2) + '" y="' + (y + 15) + '" font-size="4.3" text-anchor="middle" font-weight="600">' + esc(KINDS[BOOTHS[i]].name) + "</text>"; }
    var wt = (W - 8) / top, wb = (W - 8) / Math.max(bot, 1);
    for(var i = 0; i < top; i++) s += box(i, 4 + i * wt + 1, 3, wt - 2);
    for(var j = 0; j < bot; j++) s += box(n - 1 - j, 4 + j * wb + 1, H - 21, wb - 2);   // 시계 방향으로 번호가 이어지게 아래줄은 오른쪽부터
    s += '<rect x="40" y="30" width="100" height="24" fill="#fff" stroke="#000" stroke-width="1" stroke-dasharray="3 2"/><text x="90" y="40.5" font-size="6.2" text-anchor="middle">시작 · 완주 확인 · 점수판</text><text x="90" y="48.5" font-size="4.6" text-anchor="middle" font-weight="600">(스탬프 카드를 나눠 주고 도장을 모아요)</text>';
    return s + "</svg>";
  }
  function guidePage(ev){
    var n = ev.booths, r = roundMin(ev), per = Math.ceil(ev.people / n), t = "";
    var tt = '<table class="gt"><tr><th>시간</th><th>할 일</th></tr><tr><td>0~' + TIME_OPEN + '분</td><td>모이기 · 규칙 안내 · 스탬프 카드 나눠 주기 · 모둠 정하기</td></tr>';
    for(var k = 0; k < n; k++){ var a = TIME_OPEN + k * r; tt += "<tr><td>" + a + "~" + (a + r) + "분</td><td>" + (k + 1) + "라운드 (부스 이동 포함)</td></tr>"; }
    var endR = TIME_OPEN + n * r; tt += "<tr><td>" + endR + "~" + ev.time + "분</td><td>방탈출 마무리 · 스탬프 확인 · 시상 · 정리</td></tr></table>";
    var rot = '<table class="gt rot"><tr><th></th>'; for(var g = 0; g < n; g++) rot += "<th>모둠" + (g + 1) + "</th>"; rot += "</tr>";
    for(k = 0; k < n; k++){ rot += "<tr><th>" + (k + 1) + "라운드</th>"; for(g = 0; g < n; g++) rot += "<td>" + ((g + k) % n + 1) + "</td>"; rot += "</tr>"; }
    rot += "</table>";
    var list = ""; for(var i = 0; i < n; i++) list += (i + 1) + ". " + icon(BOOTHS[i]) + " " + KINDS[BOOTHS[i]].name + (i < n - 1 ? " · " : "");
    var stuff = ["A4 용지(칼라·흑백 모두 가능) · 부스 책상 " + n + "개와 의자", "스탬프 카드 " + stampCount(ev) + "장(잘라 쓰기) · 도장 또는 스티커 · 필기구", "정답 카드(교사용)는 부스 선생님이 가지고 있어요", "타이머 한 개(전체 신호용)", "상장 틀 · 방탈출 모둠 수만큼 복사한 문제지", "(선택) 놀이터 모둠 점수판 — 큰 화면에 띄워 점수 올리기"];
    t = SEC + head("📦 수학 행사 운영 안내", ev, false) + '<p class="how">' + (ev.grade === "mix" ? "전체 학년" : "중" + ev.grade) + " · 부스 " + n + "곳 · " + ev.people + "명 · " + ev.time + "분 · 난이도 " + LVN[ev.lv] + " &nbsp;|&nbsp; 한 모둠 약 " + per + "명(모둠 수 = 부스 수일 때)</p>" +
      '<h4>① 부스 배치도 (번호 순서대로 시계 방향)</h4><div class="gmap">' + mapSVG(ev) + "</div>" +
      "<h4>② 부스 목록</h4><p class=\"gl\">" + list + "</p>" +
      "<div class=\"g2\"><div><h4>③ 시간표 (한 라운드 " + r + "분)</h4>" + tt + "</div><div><h4>④ 준비물</h4><ul class=\"gu\">" + stuff.map(function(x){ return "<li>" + x + "</li>"; }).join("") + "</ul></div></div><h4>⑤ 모둠 회전표 (칸의 수 = 그 라운드에 갈 부스 번호)</h4>" + rot +
      foot("회차 " + ev.seed + " · 운영 안내", ev) + "</section>";
    return t;
  }

  /* ---------- 스탬프 카드: 한 쪽 8장(2×4), 이름은 손으로 ---------- */
  function stampCount(ev){ return Math.ceil(ev.people / 8) * 8; }
  function stampCard(ev){
    var n = ev.booths, cols = n <= 6 ? 3 : n === 8 ? 4 : 5, s = '<div class="sc"><div class="sh"><b>⭐ 수학 스탬프 투어</b><span>___학년 ___반 ___번 이름 ________</span></div><div class="sb" style="grid-template-columns:repeat(' + cols + ',1fr)">';
    for(var i = 0; i < n; i++) s += "<div><b>" + (i + 1) + "</b><small>" + esc(KINDS[BOOTHS[i]].name) + "</small></div>";
    return s + '</div><div class="sf"><span>모두 모으면 쌤비 도장을 받아요 →</span><i>완주<br>도장</i></div></div>';
  }
  function stampPages(ev){
    var pages = Math.ceil(ev.people / 8), html = "";
    for(var p = 0; p < pages; p++){ html += SEC + '<div class="stg">'; for(var i = 0; i < 8; i++) html += stampCard(ev); html += "</div>" + foot("스탬프 카드 " + (p + 1) + "/" + pages + " · 점선을 따라 잘라 써요", ev) + "</section>"; }
    return html;
  }

  /* ---------- 상장: 한 쪽 2장 ---------- */
  var AW = [["🧭", "수학 탐험가상", "수학 행사의 부스를 끝까지 돌며 여러 문제에 도전하여 수학의 세계를 멋지게 탐험하였기에"],
    ["👑", "수학 도전왕상", "어려운 문제에도 포기하지 않고 끝까지 생각하며 도전하는 모습이 훌륭하였기에"],
    ["🤝", "수학 협동상", "모둠 친구들과 생각을 나누고 서로 도우며 함께 문제를 해결하였기에"],
    ["💡", "수학 아이디어상", "새로운 방법으로 문제를 푸는 멋진 아이디어를 보여 주었기에"]];
  function awardCount(ev){ return Math.max(4, Math.ceil(ev.people / 10) + (Math.ceil(ev.people / 10) % 2)); }   // 탐험가상 장 수(짝수), 나머지는 2장씩
  function awardCard(a, ev){
    return '<div class="aw"><div class="aw1">상 &nbsp; 장</div><div class="aw2">' + a[0] + " " + (ev.grade === "mix" ? "" : "중" + ev.grade + " ") + a[1] + '</div><p class="aw3">___학년 ___반 &nbsp; 이름 ______________</p><p class="aw4">위 학생은 ' + a[2] + " 이 상장을 줍니다.</p><p class=\"aw5\">20____년 ____월 ____일</p><p class=\"aw6\">수학 행사 담당 ______________ (인)</p></div>";
  }
  function awardPages(ev){
    var list = [], c = awardCount(ev), i; for(i = 0; i < c; i++) list.push(AW[0]); for(var k = 1; k < 4; k++){ list.push(AW[k]); list.push(AW[k]); }
    var html = "", pages = list.length / 2;
    for(i = 0; i < list.length; i += 2) html += SEC + '<div class="awg">' + awardCard(list[i], ev) + awardCard(list[i + 1], ev) + "</div>" + foot("상장 틀 " + (i / 2 + 1) + "/" + pages, ev) + "</section>";
    return html;
  }

  /* ---------- 수학 방탈출: 퍼즐 5개를 풀어 얻은 열쇠 숫자 5개 = 자물쇠 번호 ---------- */
  var ESC = [["magic", 1], ["sudoku", 1], ["crypt", 1], ["ken", 1], ["pyramid", 1]];   // [퍼즐, 쉬움일 때 ★]
  function lvOf(kind, ev){ var l = ev.lv + 1; if(kind === "sudoku") return Math.min(l, 2); return l; }
  function ord(r, c){ return "위에서 " + (r + 1) + "째 줄, 왼쪽에서 " + (c + 1) + "째 칸"; }
  /* 열쇠 숫자: {d: 0~9, ask: 문장}. 풀이가 하나뿐인 퍼즐의 정답에서 정해진 칸을 읽습니다. */
  function keyOf(kind, P){
    var cells = [], r, c;
    if(kind === "sudoku" || kind === "ken"){
      for(r = 0; r < P.n; r++) for(c = 0; c < P.n; c++) if(!P.puz[r][c]) cells.push([r, c]);
      var x = pick(cells); return {d: P.sol[x[0]][x[1]], ask: "다 채운 뒤 " + ord(x[0], x[1]) + "의 수"};
    }
    if(kind === "magic"){
      for(r = 0; r < 3; r++) for(c = 0; c < 3; c++) if(!P.given[r * 3 + c]) cells.push([r, c]);
      var m = pick(cells), v = parseInt(P.ans(P.sq[m[0]][m[1]]), 10); return {d: v % 10, ask: "다 채운 뒤 " + ord(m[0], m[1]) + "의 수(두 자리면 일의 자리)"};
    }
    if(kind === "crypt"){
      var ls = Object.keys(P.map).filter(function(L){ return P.hints.indexOf(L) < 0; }).sort(), L = pick(ls); return {d: P.map[L], ask: "글자 " + L + " 가 나타내는 수"};
    }
    for(r = 0; r < P.n; r++) for(c = 0; c <= r; c++) if(!P.given[r + "-" + c]) cells.push([r, c]);
    var p = pick(cells), pv = P.val[p[0]][p[1]][0]; return {d: pv % 10, ask: "다 채운 뒤 위에서 " + (p[0] + 1) + "층 왼쪽에서 " + (p[1] + 1) + "째 칸의 수(두 자리면 일의 자리)"};
  }
  function lockSVG(code){
    var W = 120, H = 44, s = '<svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid meet" font-family="sans-serif" font-weight="700">';
    for(var i = 0; i < 5; i++){ var x = 6 + i * 22; s += '<rect x="' + x + '" y="18" width="18" height="20" fill="#fff" stroke="#000" stroke-width="1.2"/><text x="' + (x + 9) + '" y="13" font-size="6.5" text-anchor="middle">' + "①②③④⑤"[i] + "</text>"; if(code) s += '<text x="' + (x + 9) + '" y="33" font-size="14" text-anchor="middle">' + code[i] + "</text>"; }
    return s + "</svg>";
  }
  function escape(ev, base){
    var G = K.mkrng(base * 1009 + 4242), items = [], answers = [], code = "";
    K.setSeed(G);
    try {
      ESC.forEach(function(e, i){
        var kind = e[0], kd = KINDS[kind], lv = lvOf(kind, ev), P = null;
        for(var t = 0; t < 12 && !P; t++) P = kd.make(lv, {}, 0, true);
        if(!P) throw new Error("방탈출 퍼즐 만들기 실패 " + kind);
        var key = keyOf(kind, P); code += key.d;
        var f = {cap: "열쇠 " + "①②③④⑤"[i] + " · " + kd.name + " ★" + lv, svg: kd.svg(P, false), foot: "열쇠 " + "①②③④⑤"[i] + " = " + key.ask};
        if(kind === "crypt" && kd.foot) f.foot = kd.foot(P) + " · " + f.foot;
        items.push(f); answers.push({cap: "열쇠 " + "①②③④⑤"[i] + " = " + key.d + " · " + kd.name, svg: kd.svg(P, true), foot: key.ask, meta: {kind: kind, lv: lv, key: key, P: P, vals: kind === "magic" ? [1, 2, 3, 4, 5, 6, 7, 8, 9].map(P.ans) : null}});
      });
    } finally { K.setSeed(null); }
    items.push({cap: "🔐 자물쇠 번호", svg: lockSVG(null), foot: "열쇠 숫자 5개를 ①~⑤ 순서로 적어 선생님께 말해요!"});
    var how = "수학 도서관에 갇혔어요! 퍼즐 5개를 풀고 열쇠 숫자를 하나씩 얻어, 자물쇠 번호(5자리)로 문을 열고 탈출하세요. 모둠 친구들과 나눠 풀어도 좋아요.";
    return {html: P0.sheet("🔐 수학 방탈출", how, items, 6, false, ["회차 " + base + "-E", ev.credit ? P0.credit : ""]), code: code, answers: answers};
  }
  function answerPages(ev, ansBooths, esc5){
    var html = "";
    if(ev.parts.escape) html += P0.sheet("🔐 방탈출 정답 · 자물쇠 번호 " + esc5.code, "", esc5.answers.concat([{cap: "🔐 자물쇠 번호 " + esc5.code, svg: lockSVG(esc5.code), foot: ""}]), 6, true, ["회차 " + ev.seed + "-E 정답", ev.credit ? P0.credit : ""]);
    return html + ansBooths.join("");
  }

  /* ---------- 전체 만들기 ---------- */
  function build(ev, step, done){
    ev = JSON.parse(JSON.stringify(ev)); ev.seed = ev.seed || K.ri(1000, 9999);
    function finish(probs, ans){
      var parts = {}, esc5 = null;
      if(ev.parts.escape){ step("방탈출"); esc5 = escape(ev, ev.seed); }
      if(ev.parts.guide) parts.guide = guidePage(ev);
      if(ev.parts.booth) parts.booth = probs.join("");
      if(ev.parts.stamp) parts.stamp = stampPages(ev);
      if(ev.parts.escape) parts.escape = esc5.html;
      if(ev.parts.award) parts.award = awardPages(ev);
      if(ev.parts.ans) parts.ans = answerPages(ev, ev.parts.booth ? ans : [], esc5 || {});
      var order = ["guide", "booth", "stamp", "escape", "award", "ans"], html = order.map(function(k){ return parts[k] || ""; }).join("");
      done(html, ev.seed, parts, esc5);
    }
    if(ev.parts.booth || ev.parts.ans) booths(ev, step, finish); else finish([], []);
  }
  function pageCount(ev){
    var n = 0; if(ev.parts.guide) n++; if(ev.parts.booth) n += ev.booths; if(ev.parts.stamp) n += Math.ceil(ev.people / 8); if(ev.parts.escape) n++;
    if(ev.parts.award) n += (awardCount(ev) + 6) / 2; if(ev.parts.ans) n += (ev.parts.escape ? 1 : 0) + (ev.parts.booth ? ev.booths : 0); return n;
  }

  /* ---------- 화면: 📦 행사 꾸러미 ---------- */
  var PART_NAMES = [["guide", "운영 안내"], ["booth", "부스 카드"], ["stamp", "스탬프"], ["escape", "방탈출"], ["award", "상장"], ["ans", "교사용 정답"]];
  var KITS = [["Event_Kit_AllGrades.zip", "📦 행사 꾸러미 (전체 학년)"], ["Grade1_Worksheets.zip", "중1 학습지"], ["Grade2_Worksheets.zip", "중2 학습지"], ["Grade3_Worksheets.zip", "중3 학습지"]];
  function openEvent(){
    var ev = K.pref("pzev") || {};
    if(ev.grade === undefined) ev.grade = "mix"; if(!ev.booths) ev.booths = 8; if(!ev.people) ev.people = 60; if(!ev.time) ev.time = 90; if(ev.lv === undefined) ev.lv = 1;
    if(ev.credit === undefined) ev.credit = true; ev.parts = ev.parts || {}; PART_NAMES.forEach(function(p){ if(ev.parts[p[0]] === undefined) ev.parts[p[0]] = true; });
    var seedTxt = "";
    var d = h("dialog", "pzdlg"), f = h("div"); d.appendChild(f); document.body.appendChild(d);
    f.appendChild(h("h2", "", "📦 행사 꾸러미"));
    function row(label){ var r = h("div", "pzr"); r.appendChild(h("span", "l", label)); var b = h("div", "pzo"); r.appendChild(b); f.appendChild(r); return b; }
    var rg = row("학년"), rb = row("부스"), rp = row("인원"), rt = row("시간"), rl = row("난이도"), rc = row("구성"), info = h("p", "pzi"), ft = h("div", "pzf");
    f.appendChild(info); f.appendChild(ft);
    function chips(box, list, val, set){ box.innerHTML = ""; list.forEach(function(x){ var b = h("button", "", x[1]); b.type = "button"; b.setAttribute("aria-pressed", String(x[0] === val)); if(x[2]) b.disabled = true; b.onclick = function(){ set(x[0]); draw(); }; box.appendChild(b); }); }
    function draw(){
      chips(rg, [[1, "중1"], [2, "중2"], [3, "중3"], ["mix", "🔀 전체 학년"]], ev.grade, function(v){ ev.grade = v; });
      chips(rb, [6, 8, 10].map(function(n){ return [n, n + "곳"]; }), ev.booths, function(v){ ev.booths = v; });
      chips(rp, [30, 60, 100, 200].map(function(n){ return [n, n + "명"]; }), ev.people, function(v){ ev.people = v; });
      chips(rt, [60, 90, 120].map(function(n){ return [n, n + "분", Math.floor((n - TIME_OPEN - TIME_CLOSE) / ev.booths) < 5]; }), ev.time, function(v){ ev.time = v; });
      if(Math.floor((ev.time - TIME_OPEN - TIME_CLOSE) / ev.booths) < 5){ ev.time = [60, 90, 120].filter(function(n){ return Math.floor((n - TIME_OPEN - TIME_CLOSE) / ev.booths) >= 5; })[0]; chips(rt, [60, 90, 120].map(function(n){ return [n, n + "분", Math.floor((n - TIME_OPEN - TIME_CLOSE) / ev.booths) < 5]; }), ev.time, function(v){ ev.time = v; }); }
      chips(rl, LVN.map(function(n, i){ return [i, n]; }), ev.lv, function(v){ ev.lv = v; });
      rc.innerHTML = ""; PART_NAMES.forEach(function(p){ var b = h("button", "", (ev.parts[p[0]] ? "✓ " : "") + p[1]); b.type = "button"; b.setAttribute("aria-pressed", String(!!ev.parts[p[0]])); b.onclick = function(){ ev.parts[p[0]] = !ev.parts[p[0]]; draw(); }; rc.appendChild(b); });
      var b2 = h("button", "", (ev.credit ? "✓ " : "") + "제작자 표기"); b2.type = "button"; b2.setAttribute("aria-pressed", String(ev.credit)); b2.onclick = function(){ ev.credit = !ev.credit; draw(); }; rc.appendChild(b2);
      var pc = pageCount(ev);
      info.textContent = gtxt(ev.grade) + " · 부스 " + ev.booths + "곳 · " + ev.people + "명 · " + ev.time + "분(한 라운드 " + roundMin(ev) + "분) · 모두 약 " + pc + "쪽. 부스마다 ★ 여러 단계 문제가 한 쪽에 있고, 정답은 교사용 쪽에 모여요. 회차 번호가 쪽마다 찍혀요.";
      go.disabled = !pc;
    }
    ft.appendChild(h("label", "pzs", "회차 번호 "));
    var si = h("input"); si.type = "text"; si.inputMode = "numeric"; si.maxLength = 4; si.placeholder = "자동"; si.setAttribute("aria-label", "회차 번호");
    si.oninput = function(){ si.value = si.value.replace(/\D/g, "").slice(0, 4); seedTxt = si.value; }; ft.lastChild.appendChild(si);
    ft.appendChild(btn("닫기", "", function(){ d.close(); }));
    var kit = h("button", "", "📥 PDF"); kit.type = "button"; kit.title = "미리 만든 PDF 꾸러미(ZIP)를 내려받아요 — 인터넷·프린터 없는 곳에서 USB로 나눠 쓰기";
    kit.onclick = function(){ openKits(); };
    ft.appendChild(kit);
    var go = btn("🖨 만들어 인쇄", "primary", function(){
      K.pref("pzev", ev); var run = JSON.parse(JSON.stringify(ev)); run.seed = seedTxt ? Math.max(1, +seedTxt) : 0; go.disabled = true;
      build(run, function(t){ go.textContent = t; }, function(html){ if(!d.open) return; d.close(); P0.out(html); });
    });
    ft.appendChild(go);
    d.addEventListener("close", function(){ d.remove(); }); draw(); d.showModal();
  }
  function openKits(){
    var d = h("dialog", "pzdlg"), f = h("div"); d.appendChild(f); document.body.appendChild(d);
    f.appendChild(h("h2", "", "📥 미리 만든 PDF 꾸러미"));
    f.appendChild(h("p", "pzi", "인터넷이나 이 화면 없이도 쓸 수 있게 미리 뽑아 둔 PDF 묶음(ZIP)이에요. 내려받아 USB·학교 서버로 나눠 쓰고, 프린터에서 A4 · 100%로 인쇄하세요. 학생 정보는 들어 있지 않아요."));
    var box = h("div", "pzk"); f.appendChild(box);
    KITS.forEach(function(k){ var a = h("a", "pzkb", k[1]); a.href = "kits/" + k[0]; a.setAttribute("download", k[0]); a.title = k[0]; box.appendChild(a); });
    var ft = h("div", "pzf"); ft.appendChild(btn("닫기", "", function(){ d.close(); })); f.appendChild(ft);
    d.addEventListener("close", function(){ d.remove(); }); d.showModal();
  }

  K.css([
    "dialog.pzdlg .pzk{display:flex;flex-direction:column;gap:8px;margin-top:12px}.pzkb{display:block;border:1px solid var(--line);border-radius:12px;padding:10px 14px;font-weight:800;text-decoration:none;color:var(--ink);background:#fff}.pzkb:hover{border-color:var(--accent);background:#eef5fd}",
    "@media print{",
    "#pzprt h4{font-size:10.5pt;margin:3mm 0 1mm;border-left:3px solid #000;padding-left:2mm}#pzprt .gmap{height:38mm}#pzprt .g2{display:grid;grid-template-columns:1.15fr 1fr;gap:4mm}#pzprt .gmap svg{width:100%;height:100%}#pzprt .gl{font-size:9pt;margin:0;line-height:1.5}",
    "#pzprt .gt{border-collapse:collapse;font-size:8.5pt;width:100%}#pzprt .gt th,#pzprt .gt td{border:1px solid #000;padding:.6mm 1.5mm;text-align:center}#pzprt .gt td:last-child:not(:only-child){text-align:left}#pzprt .gt.rot td:last-child{text-align:center}#pzprt .gt th{background:#e5e5e5}",
    "#pzprt .gu{margin:0;padding-left:5mm;font-size:9pt;line-height:1.55}",
    "#pzprt .stg{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:63mm;gap:3mm 4mm}#pzprt .sc{border:.6mm dashed #000;border-radius:2mm;padding:2mm 2.5mm;display:flex;flex-direction:column;min-width:0;overflow:hidden}",
    "#pzprt .sh{display:flex;flex-direction:column;border-bottom:.4mm solid #000;padding-bottom:1mm}#pzprt .sh b{font-size:10pt}#pzprt .sh span{font-size:7.5pt}",
    "#pzprt .sb{display:grid;gap:1mm;margin-top:1.5mm;flex:1;min-height:0;grid-auto-rows:1fr}#pzprt .sb div{border:.4mm solid #000;border-radius:1mm;position:relative;text-align:left;padding:.4mm 1mm;overflow:hidden}#pzprt .sb b{font-size:7.5pt}#pzprt .sb small{display:block;font-size:6.4pt;font-weight:700;line-height:1.1}",
    "#pzprt .sf{display:flex;justify-content:space-between;align-items:center;font-size:7pt;margin-top:1.2mm}#pzprt .sf i{font-style:normal;font-size:6.5pt;font-weight:800;text-align:center;border:.4mm dashed #000;border-radius:50%;width:12mm;height:12mm;display:flex;align-items:center;justify-content:center;line-height:1.1}",
    "#pzprt .awg{display:grid;grid-auto-rows:127mm;gap:4mm}#pzprt .aw{border:2.2mm double #000;padding:5mm 8mm;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;overflow:hidden}",
    "#pzprt .aw1{font-size:25pt;font-weight:800;letter-spacing:3mm}#pzprt .aw2{font-size:19pt;font-weight:800}#pzprt .aw3{font-size:12pt;margin:0}#pzprt .aw4{font-size:11.5pt;line-height:1.7;margin:0}#pzprt .aw5{font-size:11pt;margin:0}#pzprt .aw6{font-size:11pt;margin:0}",
    "}"
  ].join("\n"));
  P0.event = openEvent;
  K.PRINT5 = {build: build, BOOTHS: BOOTHS, boothOpt: boothOpt, escape: escape, keyOf: keyOf, pageCount: pageCount, awardCount: awardCount};
})();
