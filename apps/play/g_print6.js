/* 🖨 학습지 만들기 6단계 (v2.175) — ✍️ 글씨 연습
   수학 시간에 쓰는 용어·개념 문장·분수·기호·문자를 또박또박 쓰는 연습지를 단원만 골라 바로 뽑습니다.
   · 종류 4가지: 칸 연습·용어(보기→연하게→혼자) · 칸 연습·개념 문장(띄어쓰기는 한 칸 비움) · 줄 연습(식·줄글·헷갈리는 글자) · 내 문장(빈 줄)
   · 자료는 g_writedata.js(WR_DATA) 한 파일. 용어는 받침이 어려운 것(겹받침·쌍받침)부터 뽑고, 회차 번호가 같으면 같은 연습지가 나옵니다.
   · 칸·줄 크기 7·8·10mm(공책 줄 간격 기준 가정). 글꼴은 고운돋움(shared/fonts, SIL OFL)을 이 사이트에서 직접 받아 오프라인에서도 인쇄됩니다.
   · 학생 정보는 없습니다. 이름·날짜는 종이에 손으로 쓰는 빈칸이고, 저장하는 것은 마지막으로 고른 옵션뿐입니다(tt_play_v1.pzw). */
(function(){
  "use strict";
  if(!K.PRINT || !K.PRINT.out || !window.WR_DATA) return;
  var P0 = K.PRINT, h = K.h, btn = K.btn, DATA = window.WR_DATA, PAIRS = window.WR_PAIRS || [];
  var SIZES = [7, 8, 10], BODY = 244, GAP = 1.6, W = 188;
  var KIND = [["term", "칸 연습 · 용어", "용어"], ["sent", "칸 연습 · 개념 문장", "개념 문장"], ["line", "줄 연습", "줄 연습"], ["mine", "내 문장", "내 문장"]];
  var HOW = {
    term: "보기를 보고 → 연한 글씨를 따라 쓰고 → 빈 칸에 혼자 또박또박 써 봐요.",
    sent: "연한 글씨를 따라 쓰고 → 아래 칸에 혼자 써 봐요. 띄어쓰기는 한 칸을 비워요.",
    line: "연한 글씨를 따라 쓰고 → 아래 줄에 혼자 써 봐요. 점선 줄에 글자 가운데를 맞춰요.",
    mine: "오늘 배운 것을 내 말로 써 봐요. (낱말 · 식 · 그림 설명 모두 좋아요)"
  };
  function esc(s){ return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function uk(u){ return u.g + ":" + u.n; }

  /* ---------- 식 글: [분자|분모] ^위 _아래 √{…} 를 그림(HTML)으로 ---------- */
  function close(s, i){ var o = s[i], c = o === "[" ? "]" : "}", d = 0; for(var j = i; j < s.length; j++){ if(s[j] === "[" || s[j] === "{") d++; else if(s[j] === "]" || s[j] === "}"){ d--; if(!d) return j; } } return s.length - 1; }
  function bar(s){ var d = 0; for(var i = 0; i < s.length; i++){ var c = s[i]; if(c === "[" || c === "{") d++; else if(c === "]" || c === "}") d--; else if(c === "|" && !d) return i; } return -1; }
  function mk(s){
    var out = "", i = 0;
    while(i < s.length){
      var c = s[i], j, body;
      if(c === "["){ j = close(s, i); body = s.slice(i + 1, j); var k = bar(body); if(k < 0){ out += esc(s.slice(i, j + 1)); } else out += '<span class="wr_fr"><i>' + mk(body.slice(0, k)) + "</i><i>" + mk(body.slice(k + 1)) + "</i></span>"; i = j + 1; }
      else if(c === "^" || c === "_"){ i++; if(s[i] === "{"){ j = close(s, i); body = s.slice(i + 1, j); i = j + 1; } else { body = s[i] || ""; i++; } out += "<" + (c === "^" ? "sup" : "sub") + ' class="wr_sp">' + mk(body) + "</" + (c === "^" ? "sup" : "sub") + ">"; }
      else if(c === "√" && s[i + 1] === "{"){ j = close(s, i + 1); out += '<span class="wr_rt"><span>√</span><span class="wr_ro">' + mk(s.slice(i + 2, j)) + "</span></span>"; i = j + 1; }
      else { out += esc(c); i++; }
    }
    return out;
  }
  var mbox = null;
  function meas(html, fs){   /* 글꼴이 불러와진 뒤 실제 너비(mm)를 잼 */
    if(!mbox){ mbox = h("div", "wr_f wr_m"); mbox.style.cssText = "position:absolute;left:-9999px;top:0;white-space:nowrap;visibility:hidden"; document.body.appendChild(mbox); }
    mbox.style.fontSize = fs + "mm"; mbox.innerHTML = html; var w = mbox.offsetWidth / 3.7795; mbox.innerHTML = ""; return w;
  }

  /* ---------- 자료 고르기 (회차 번호 → 같은 연습지) ---------- */
  function rngOf(seed, salt){ return K.mkrng(seed * 1013 + salt * 7919 + 11); }
  function shuf(a, G){ a = a.slice(); for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(G() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function hardOf(t){ var n = 0, two = 0; for(var i = 0; i < t.length; i++){ var c = t.charCodeAt(i) - 0xAC00; if(c >= 0 && c < 11172){ var j = c % 28; if(j){ n++; if([1, 3, 5, 6, 9, 10, 11, 12, 13, 14, 15, 18, 20].indexOf(j) >= 0) two++; } } } return two * 10 + n; }
  function pool(o, key){ var seen = {}, out = []; DATA.forEach(function(u){ if(o.units.indexOf(uk(u)) < 0) return; u[key].forEach(function(x){ if(!seen[x]){ seen[x] = 1; out.push(x); } }); }); return out; }
  function termList(o, seed){
    var a = shuf(pool(o, "t"), rngOf(seed, 1)).map(function(t, i){ return {t: t, k: hardOf(t), i: i}; });
    a.sort(function(x, y){ return (y.k >= 10) - (x.k >= 10) || x.i - y.i; });   // 겹받침·쌍받침이 든 용어를 먼저(그 안에서는 섞인 차례 그대로)
    return a.map(function(x){ return x.t; });
  }

  /* ---------- 쪽 만들기 ---------- */
  function cells(chars, cls){ var s = ""; for(var i = 0; i < chars.length; i++){ var ch = chars[i]; s += ch === " " ? '<i class="wr_c wr_gp"></i>' : '<i class="wr_c ' + cls + '">' + (ch === " " ? "" : esc(ch)) + "</i>"; } return s; }
  function blanks(n){ var s = ""; for(var i = 0; i < n; i++) s += '<i class="wr_c"></i>'; return s; }
  function crow(inner){ return '<div class="wr_rw">' + inner + "</div>"; }
  function termBlock(t, cols, s){
    var L = t.length, rows;
    if(2 * L <= cols) rows = crow(cells(t, "wr_dk") + cells(t, "wr_lt") + blanks(cols - 2 * L)), n = 1;
    else { var n = 2; rows = crow(cells(t, "wr_dk") + blanks(Math.max(0, cols - L))) + crow(cells(t, "wr_lt") + blanks(Math.max(0, cols - L))); if(L > cols){ n = 4; rows = ""; for(var i = 0; i < L; i += cols) rows += crow(cells(t.slice(i, i + cols), "wr_dk")); for(i = 0; i < L; i += cols) rows += crow(cells(t.slice(i, i + cols), "wr_lt")); n = Math.ceil(L / cols) * 2; } }
    return {h: n * s + GAP, html: '<div class="wr_bl">' + rows + "</div>"};
  }
  function sentBlock(t, cols, s){
    var L = t.length, r = Math.ceil(L / cols), rows = "", i, k;
    for(i = 0; i < r; i++){ var part = t.slice(i * cols, (i + 1) * cols); rows += crow(cells(part, "wr_lt") + blanks(cols - part.length)); }
    for(k = 0; k < r; k++) rows += crow(blanks(cols));
    return {h: 2 * r * s + GAP * 1.8, html: '<div class="wr_bl wr_sb">' + rows + "</div>"};
  }
  function lineRow(inner, hh, cls){ return '<div class="wr_ln ' + (cls || "") + '" style="height:' + hh + 'mm">' + (inner || "") + "</div>"; }
  function exprBlock(e, s){
    var html = mk(e), fs = +(s * 0.7).toFixed(2), tall = e.indexOf("[") >= 0, hh = +(tall ? s * 1.6 : s).toFixed(2), w = meas(html, fs), n = 1;
    var sp = 7, copies = Math.max(1, Math.min(3, Math.floor((W + sp) / (w + sp))));   // 줄 하나에 보기 1개 + 연한 글씨 몇 번
    var model = '<div class="wr_x">' + '<span class="wr_dk">' + html + "</span>", i;
    for(i = 1; i < copies; i++) model += '<span class="wr_lt">' + html + "</span>";
    model += "</div>";
    var rows = lineRow(model, hh, "wr_tx"); if(copies < 2){ rows += lineRow('<div class="wr_x"><span class="wr_lt">' + html + "</span></div>", hh, "wr_tx"); n++; }
    rows += lineRow("", hh); n++;
    return {h: n * hh + GAP, html: '<div class="wr_bl wr_ls" style="font-size:' + fs + 'mm">' + rows + "</div>"};
  }
  function textBlock(t, s){   /* 줄글: 연한 글씨 n줄 + 빈 줄 n줄 */
    var fs = +(s * 0.7).toFixed(2), w = meas(esc(t), fs), n = Math.max(1, Math.ceil(w / (W * 0.92))), top = "", bot = "", i;
    for(i = 0; i < n; i++){ top += lineRow("", s, "wr_tx"); bot += lineRow("", s); }
    var over = '<div class="wr_ov wr_lt" style="line-height:' + s + 'mm">' + esc(t) + "</div>";
    return {h: 2 * n * s + GAP * 1.8, html: '<div class="wr_bl wr_sb wr_ls" style="font-size:' + fs + 'mm"><div class="wr_ovw">' + top + over + "</div>" + bot + "</div>"};
  }
  function pairBlock(p, s){
    var n = Math.floor((W - 2) / (s * 1.05)), tr = "", i; for(i = 0; i < n; i++) tr += '<i class="wr_pc wr_lt" style="width:' + (s * 1.05) + 'mm">' + esc(i % 2 ? p[1] : p[0]) + "</i>";
    var rows = '<p class="wr_cap">' + esc(p[2]) + " — 구별해서 또박또박 써요</p>" + lineRow('<div class="wr_x" style="gap:0">' + tr + "</div>", s, "wr_tx") + lineRow("", s);
    return {h: 4.6 + 2 * s + GAP, html: '<div class="wr_bl wr_ls" style="font-size:' + (s * 0.7).toFixed(2) + 'mm">' + rows + "</div>"};
  }
  /* 쪽 수만큼 꽉 채움: 자료가 모자라면 다시 섞어 반복하고, 남는 자투리는 빈 칸·빈 줄로 채움 */
  function filler(kind, o, rem){
    var s = o.size, cols = Math.floor(W / s), n = Math.floor(rem / s), rows = "";
    if(n < 1) return "";
    for(var i = 0; i < n; i++) rows += kind === "line" ? lineRow("", s) : crow(blanks(cols));
    return '<div class="wr_bl">' + rows + "</div>";
  }
  function fillPages(kind, o, seed){
    var pages = [], cur = [], hh = 0, used = 0, round = 0, uniq = 0;
    for(; round < 60 && pages.length < o.pages; round++){
      var blocks = blocksOf(kind, o, seed, round);
      if(!blocks.length) break;
      if(!round) uniq = blocks.length;
      for(var i = 0; i < blocks.length && pages.length < o.pages; i++){
        var b = blocks[i];
        if(cur.length && hh + b.h > BODY){ var f = filler(kind, o, BODY - hh); if(f) cur.push({h: 0, html: f}); pages.push(cur); cur = []; hh = 0; if(pages.length >= o.pages) break; }
        cur.push(b); hh += b.h; used++;
      }
    }
    if(cur.length && pages.length < o.pages){ var f2 = filler(kind, o, BODY - hh); if(f2) cur.push({h: 0, html: f2}); pages.push(cur); }
    return {pages: pages, used: used, uniq: uniq};
  }

  function unitLabel(o){ var sel = DATA.filter(function(u){ return o.units.indexOf(uk(u)) >= 0; }); return !sel.length ? "" : sel[0].n + (sel.length > 1 ? " 외 " + (sel.length - 1) + "개 단원" : ""); }
  function blocksOf(kind, o, seed, round){
    var s = o.size, cols = Math.floor(W / s), out = [], i;
    seed = seed + (round || 0) * 131;
    if(kind === "term") termList(o, seed).forEach(function(t){ out.push(termBlock(t, cols, s)); });
    else if(kind === "sent") shuf(pool(o, "s"), rngOf(seed, 2)).forEach(function(t){ out.push(sentBlock(t, cols, s)); });
    else if(kind === "line"){
      if(o.pairs && !round) shuf(PAIRS, rngOf(seed, 3)).forEach(function(p){ out.push(pairBlock(p, s)); });
      var ex = shuf(pool(o, "e"), rngOf(seed, 4)), se = shuf(pool(o, "s"), rngOf(seed, 5)), a = 0, b = 0;
      while(a < ex.length || b < se.length){ if(a < ex.length) out.push(exprBlock(ex[a++], s)); if(a < ex.length && a % 3 === 0 || a >= ex.length){ if(b < se.length) out.push(textBlock(se[b++], s)); } }
    }
    return out;
  }
  /* o: {grade, units:[g:이름], kinds:{term,sent,line,mine}, size, pages, name, pairs, credit}  →  {pages:[{kind, html}], counts} */
  function build(o, seed){
    var s = o.size, res = [], counts = {}, cr = o.credit ? P0.credit : "", sec = "", ul = unitLabel(o), gl = "중" + o.grade;
    KIND.forEach(function(k){
      if(!o.kinds[k[0]]) return;
      var kind = k[0], pg;
      if(kind === "mine"){
        var n = Math.floor(BODY / s), rows = ""; for(var i = 0; i < n; i++) rows += lineRow("", s);
        pg = []; for(i = 0; i < o.pages; i++) pg.push([{h: n * s, html: '<div class="wr_bl wr_ls">' + rows + "</div>"}]); counts.mine = o.pages + "쪽";
      } else {
        var r = fillPages(kind, o, seed); pg = r.pages;
        counts[kind] = r.uniq + (kind === "term" ? "개" : kind === "sent" ? "문장" : "칸");
        if(kind === "line") counts[kind] = r.uniq + "묶음";
      }
      pg.forEach(function(blks, pi){
        var head = '<div class="ph"><b>✍️ 글씨 연습 · ' + k[1] + "</b>" + (o.name ? "<span>이름 ____________ &nbsp; 날짜 ____월 ____일</span>" : "<span></span>") + "</div>" +
          '<p class="how">' + gl + " · " + esc(ul) + " &nbsp;|&nbsp; " + HOW[kind] + "</p>";
        var html = '<section class="ps wr_ps" style="--wr:' + s + 'mm">' + head + '<div class="wr_body">' + blks.map(function(b){ return b.html; }).join("") + "</div>" +
          '<p class="pf"><span>회차 ' + seed + "-" + KIND.map(function(q){ return q[0]; }).indexOf(kind) + "." + (pi + 1) + "</span><span>" + cr + "</span></p></section>";
        res.push({kind: kind, html: html});
      });
    });
    return {pages: res, counts: counts};
  }

  /* ---------- 글꼴 불러오기: 인쇄 전에 꼭 기다림 ---------- */
  var fontP = null;
  function fontReady(){
    if(fontP) return fontP;
    var to = new Promise(function(r){ setTimeout(r, 5000); });
    fontP = Promise.race([document.fonts ? document.fonts.load('16px "WR Dodum"', "가나다0123 =").catch(function(){}) : Promise.resolve(), to]);
    return fontP;
  }

  /* ---------- 화면 ---------- */
  function load(){
    var o = K.pref("pzw") || {};
    if(!(o.grade >= 1 && o.grade <= 3)) o.grade = 1;
    if(SIZES.indexOf(o.size) < 0) o.size = 8;
    if(!(o.pages >= 1 && o.pages <= 4)) o.pages = 1;
    o.kinds = o.kinds || {term: true, sent: true}; if(!KIND.some(function(k){ return o.kinds[k[0]]; })) o.kinds = {term: true};
    if(o.name === undefined) o.name = true; if(o.pairs === undefined) o.pairs = true; if(o.credit === undefined) o.credit = true;
    var all = DATA.map(uk); o.units = (o.units || []).filter(function(k){ return all.indexOf(k) >= 0; });
    return o;
  }
  function fixUnits(o){
    var mine = DATA.filter(function(u){ return u.g === o.grade; }).map(uk);
    var here = o.units.filter(function(k){ return mine.indexOf(k) >= 0; });
    o.units = here.length ? here : [mine[0]];   // 학년이 바뀌면 그 학년 첫 단원
  }
  function openWrite(){
    var o = load(); fixUnits(o);
    var seedTxt = "", d = h("dialog", "pzdlg"), f = h("div"); d.appendChild(f); document.body.appendChild(d);
    f.appendChild(h("h2", "", "✍️ 글씨 연습"));
    function row(label){ var r = h("div", "pzr"); r.appendChild(h("span", "l", label)); var b = h("div", "pzo"); r.appendChild(b); f.appendChild(r); return b; }
    var rg = row("학년"), ru = row("단원"), rk = row("종류"), rs = row("크기"), rp = row("분량"), ro = row("더하기"), info = h("p", "pzi"), pv = h("div", "wrpv"), ft = h("div", "pzf");
    f.appendChild(info); f.appendChild(pv); f.appendChild(ft);
    function chips(box, list, val, set){ box.innerHTML = ""; list.forEach(function(x){ var b = h("button", "", x[1]); b.type = "button"; b.setAttribute("aria-pressed", String(x[0] === val)); if(x[2]) b.title = x[2]; b.onclick = function(){ set(x[0]); draw(); }; box.appendChild(b); }); }
    function tog(box, label, on, set, title){ var b = h("button", "", (on ? "✓ " : "") + label); b.type = "button"; b.setAttribute("aria-pressed", String(!!on)); if(title) b.title = title; b.onclick = function(){ set(!on); draw(); }; box.appendChild(b); }
    var ready = false, go;
    function draw(){
      fixUnits(o);
      chips(rg, [1, 2, 3].map(function(g){ return [g, "중" + g]; }), o.grade, function(v){ o.grade = v; });
      ru.innerHTML = ""; var us = DATA.filter(function(u){ return u.g === o.grade; });
      us.forEach(function(u){ var on = o.units.indexOf(uk(u)) >= 0; tog(ru, u.n, on, function(v){ if(v) o.units.push(uk(u)); else if(o.units.length > 1) o.units = o.units.filter(function(k){ return k !== uk(u); }); }); });
      var allOn = us.every(function(u){ return o.units.indexOf(uk(u)) >= 0; });
      tog(ru, "전체", allOn, function(v){ var keep = o.units.filter(function(k){ return !us.some(function(u){ return uk(u) === k; }); }); o.units = v ? keep.concat(us.map(uk)) : [uk(us[0])]; }, "이 학년 단원을 모두 섞어서");
      rk.innerHTML = ""; KIND.forEach(function(k){ tog(rk, k[1], o.kinds[k[0]], function(v){ if(v) o.kinds[k[0]] = true; else if(KIND.filter(function(q){ return o.kinds[q[0]]; }).length > 1) delete o.kinds[k[0]]; }); });
      chips(rs, SIZES.map(function(n){ return [n, n + "mm", n === 8 ? "공책 줄 간격(기본)" : ""]; }), o.size, function(v){ o.size = v; });
      chips(rp, [1, 2, 3, 4].map(function(n){ return [n, "종류마다 " + n + "쪽"]; }), o.pages, function(v){ o.pages = v; });
      ro.innerHTML = ""; tog(ro, "이름·날짜 칸", o.name, function(v){ o.name = v; }); tog(ro, "헷갈리는 글자 줄", o.pairs, function(v){ o.pairs = v; }, "줄 연습 맨 앞: 1·7, 4·9, 2·Z, x·×, y·g, 0·O"); tog(ro, "제작자 표기", o.credit, function(v){ o.credit = v; });
      var r = build(o, 1), n = r.pages.length, c = r.counts, bits = [];
      KIND.forEach(function(k){ if(c[k[0]]) bits.push(k[2] + " " + r.pages.filter(function(p){ return p.kind === k[0]; }).length + "쪽(" + c[k[0]] + ")"); });
      var phone = window.matchMedia && matchMedia("(max-width:700px)").matches;
      info.textContent = "중" + o.grade + " · " + unitLabel(o) + " · " + bits.join(" + ") + " = 모두 " + n + "쪽. 자료가 모자라면 다시 섞어 반복해서 쪽을 꽉 채워요. 회차 번호를 바꾸면 차례가 달라지고, 쪽마다 번호가 찍혀요." + (phone ? " 휴대폰에서는 아래 미리보기를 보고 인쇄 창에서 'PDF로 저장'을 고르세요." : "");
      pv.innerHTML = ""; var pg = r.pages[0]; if(pg){ var box = h("div", "wr_pvb"); box.innerHTML = pg.html; pv.appendChild(box); pv.setAttribute("aria-label", "첫 쪽 미리보기"); }
      if(go) go.disabled = !ready || !n;
    }
    ft.appendChild(h("label", "pzs", "회차 번호 "));
    var si = h("input"); si.type = "text"; si.inputMode = "numeric"; si.maxLength = 4; si.placeholder = "자동"; si.title = "같은 설정에 같은 번호(1~9999)를 넣으면 같은 연습지가 나와요"; si.setAttribute("aria-label", "회차 번호");
    si.oninput = function(){ si.value = si.value.replace(/\D/g, "").slice(0, 4); seedTxt = si.value; }; ft.lastChild.appendChild(si);
    ft.appendChild(btn("닫기", "", function(){ d.close(); }));
    go = btn("🖨 만들어 인쇄", "primary", function(){
      K.pref("pzw", o); var seed = seedTxt ? Math.max(1, +seedTxt) : K.ri(1000, 9999), r = build(o, seed);
      d.close(); P0.out(r.pages.map(function(p){ return p.html; }).join(""));
    });
    go.disabled = true; ft.appendChild(go);
    d.addEventListener("close", function(){ d.remove(); }); draw(); d.showModal();
    fontReady().then(function(){ ready = true; if(d.open) draw(); });
  }

  K.css([
    "@font-face{font-family:\"WR Dodum\";src:local(\"Gowun Dodum\"),local(\"GowunDodum-Regular\"),url(\"../../shared/fonts/GowunDodum-Regular.ttf\") format(\"truetype\");font-display:swap}",
    ".wr_f,.wr_ps,.wr_m{font-family:\"WR Dodum\",\"SN Gowun Dodum\",\"Malgun Gothic\",\"Noto Sans KR\",sans-serif}",
    ".wr_fr{display:inline-flex;flex-direction:column;vertical-align:middle;align-items:center;margin:0 .12em;font-size:.84em;line-height:1.1}.wr_fr>i{font-style:normal;padding:0 .12em;white-space:nowrap}.wr_fr>i:first-child{border-bottom:.25mm solid currentColor}",
    ".wr_sp{font-size:.66em;line-height:0;margin-left:.04em}sup.wr_sp{vertical-align:.62em}sub.wr_sp{vertical-align:-.3em}",
    ".wr_rt{display:inline-flex;align-items:flex-end}.wr_ro{border-top:.25mm solid currentColor;padding:0 .08em;margin-top:.1em}",
    ".wrpv{display:flex;justify-content:center;margin-top:8px}.wr_pvb{zoom:.36;border:1px solid var(--line);background:#fff;width:188mm;height:150mm;overflow:hidden;box-shadow:0 1px 6px rgba(0,0,0,.12);padding:0}",
    ".wr_pvb .ph{display:flex;justify-content:space-between;align-items:baseline;gap:6mm;border-bottom:2px solid #000;padding-bottom:2mm;color:#000}.wr_pvb .ph b{font-size:15pt}.wr_pvb .ph span{font-size:10.5pt}.wr_pvb .how{font-size:9.5pt;margin:2mm 0;color:#000}.wr_pvb .pf{display:none}",
    ".wr_pvb .wr_ps{color:#000}",
    "@media (max-width:480px){.wr_pvb{zoom:.3;height:135mm}}",
    ".wr_ps{box-sizing:border-box}.wr_ps *{box-sizing:border-box}.wr_body{display:block}",
    ".wr_bl{margin-bottom:" + GAP + "mm;break-inside:avoid}.wr_sb{margin-bottom:" + (GAP * 1.8) + "mm}",
    ".wr_rw{display:flex;height:var(--wr);line-height:1}.wr_c{display:flex;flex:none;align-items:center;justify-content:center;position:relative;width:var(--wr);height:var(--wr);border:.25mm solid #555;margin:0 -.25mm -.25mm 0;font-style:normal;font-size:calc(var(--wr) * .64);color:#000;overflow:hidden;-webkit-print-color-adjust:exact;print-color-adjust:exact}",
    ".wr_c::before,.wr_c::after{content:\"\";position:absolute;pointer-events:none;border:0 dotted #b8b8b8}.wr_c::before{left:0;right:0;top:50%;border-top-width:.2mm}.wr_c::after{top:0;bottom:0;left:50%;border-left-width:.2mm}",
    ".wr_c.wr_gp{border-color:transparent}.wr_c.wr_gp::before,.wr_c.wr_gp::after{display:none}",
    ".wr_dk{color:#000}.wr_lt{color:#aaa}",
    ".wr_ln{position:relative;border-bottom:.3mm solid #555;display:flex;align-items:center;overflow:hidden;line-height:1}.wr_ln::before{content:\"\";position:absolute;left:0;right:0;top:50%;border-top:.2mm dotted #b8b8b8;pointer-events:none}",
    ".wr_tx::before{display:none}",
    ".wr_x{display:flex;align-items:center;gap:7mm;white-space:nowrap;position:relative;z-index:1}.wr_pc{flex:none;font-style:normal;text-align:center}",
    ".wr_ovw{position:relative}.wr_ov{position:absolute;left:0;right:0;top:0;z-index:1;pointer-events:none}",
    ".wr_cap{font-size:8pt;font-weight:700;margin:0 0 .6mm;line-height:4mm;color:#333}",
    "@media print{.wr_ps{break-inside:avoid}}"
  ].join("\n"));
  P0.write = openWrite;
  K.PRINT6 = {build: build, mk: mk, hardOf: hardOf, open: openWrite, DATA: DATA};
})();
