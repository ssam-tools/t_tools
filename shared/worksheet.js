/* 기출 학습지 (A4 2단) — 문제지 · 정답표 · 해설지
   그림은 부르는 쪽에서 주소(blob: 등)를 넘겨 줍니다. 그림은 저장하거나 보내지 않습니다. 학생 정보도 받지 않습니다.
     TTSheet.build(root, opt) → Promise<{pages}>
       opt = { area, tag, color, round, rounds, items:[{id,y,n,pt,a,unit,g}], url:function(item, isSol){ return 주소 }, parts:["q","a","s"] } */
(function(){
  "use strict";
  var COL = 90, GAP = 8, TOP1 = 27, TOP = 13, BOTTOM = 285, LEFT = 11, WORK = 22, BADGE = 6.5;

  var CSS = "@page{size:A4;margin:0}"
    + ".ws-page{position:relative;width:210mm;height:296.6mm;overflow:hidden;background:#fff;color:#111;margin:0 auto 6mm;break-after:page}"
    + ".ws-page *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}"
    + ".ws-abs{position:absolute}"
    + ".ws-h1{left:11mm;top:8mm;width:188mm;height:16mm;border-bottom:0.8mm solid var(--c);display:flex;align-items:flex-end;justify-content:space-between;padding-bottom:2mm}"
    + ".ws-h1 b{font-size:17pt;line-height:1.1}.ws-h1 b em{font-style:normal;color:var(--c)}"
    + ".ws-h1 small{display:block;font-size:8.5pt;color:#555;font-weight:500;margin-bottom:1mm}"
    + ".ws-name{font-size:10pt;white-space:nowrap;text-align:right}"
    + ".ws-map{display:flex;gap:1mm;justify-content:flex-end;align-items:center;margin-bottom:2.2mm;font-size:8pt;color:#555}"
    + ".ws-map i{width:4.6mm;height:4.6mm;border:0.3mm solid var(--c);border-radius:1.2mm;font-style:normal;font-size:6.5pt;color:#999;display:flex;align-items:center;justify-content:center}"
    + ".ws-h2{left:11mm;top:6mm;width:188mm;height:5mm;border-bottom:0.3mm solid var(--c);font-size:8pt;color:#555}"
    + ".ws-line{left:105mm;width:0;border-left:0.2mm solid #bbb}"
    + ".ws-foot{left:11mm;top:288mm;width:188mm;text-align:center;font-size:8pt;color:#666}"
    + ".ws-badge{height:5.2mm;display:flex;align-items:center;gap:1.6mm;font-size:8pt;color:#555;white-space:nowrap}"
    + ".ws-badge b{background:var(--c);color:#fff;border-radius:1.4mm;padding:0 2mm;font-size:9.5pt;line-height:5.2mm}"
    + ".ws-ans{right:0;bottom:2mm;font-size:9pt;border:0.3mm solid #999;border-radius:1.5mm;width:30mm;height:8mm;padding:1.6mm 2mm;color:#555}"
    + ".ws-page img{display:block}"
    + ".ws-tb{left:11mm;top:32mm;width:188mm;border-collapse:collapse;font-size:11pt;text-align:center}"
    + ".ws-tb th,.ws-tb td{border:0.3mm solid #999;height:11mm;padding:0 2mm}"
    + ".ws-tb th{background:#f2f2f2;border-bottom:0.6mm solid var(--c)}"
    + ".ws-tb td.v{font-size:15pt;font-weight:800;color:var(--c)}"
    + "@media print{.ws-page{margin:0}}";

  function load(src){ return new Promise(function(ok, no){ var im = new Image(); im.onload = function(){ ok(im); }; im.onerror = function(){ no(new Error("그림을 열 수 없습니다")); }; im.src = src; }); }

  /* 그림 다듬기: 위쪽에 남은 가로 줄 지우기 + 둘레 여백 자르기 + 줄 사이 빈 곳(자를 수 있는 자리) 찾기 */
  function trim(im, isSol){
    try{ return trim2(im, isSol); }
    catch(e){ return { src: im.src, x: 0, y: 0, w: im.naturalWidth, h: im.naturalHeight, full: im.naturalWidth, cuts: [] }; }   // 파일로 연 화면 등 그림을 다듬을 수 없을 때는 그대로
  }
  function trim2(im, isSol){
    var W = im.naturalWidth, H = im.naturalHeight, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var x = cv.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.drawImage(im, 0, 0);
    if(isSol) cleanSol(x, W, H);
    var all = x.getImageData(0, 0, W, H), q0 = all.data; for(var m = 0; m < q0.length; m += 4) if(q0[m] + q0[m+1] + q0[m+2] > 735) q0[m] = q0[m+1] = q0[m+2] = 255; x.putImageData(all, 0, 0);   // 옅은 바탕은 흰색으로
    var d = x.getImageData(0, 0, W, H).data, ink = new Array(H), l = W, r = 0, t = -1, b = 0;
    for(var j = 0; j < H; j++){
      var n = 0, a = W, z = 0;
      for(var i = 0; i < W; i++){ var p = (j * W + i) * 4; if(d[p] + d[p+1] + d[p+2] < 660){ n++; if(i < a) a = i; z = i; } }
      if(!isSol && j < Math.max(70, H * 0.06) && n > W * 0.5){ x.fillRect(0, j - 1, W, 3); n = 0; }
      ink[j] = n > 0;
      if(n){ if(t < 0) t = j; b = j; if(a < l) l = a; if(z > r) r = z; }
    }
    if(t < 0){ t = 0; b = H - 1; l = 0; r = W - 1; }
    var pad = 6; l = Math.max(0, l - pad); r = Math.min(W - 1, r + pad); t = Math.max(0, t - pad); b = Math.min(H - 1, b + pad);
    var out = { cv: cv, x: l, y: t, w: r - l + 1, h: b - t + 1, full: W, cuts: [] };
    var s = -1;
    for(var k = t; k <= b; k++){
      if(!ink[k]){ if(s < 0) s = k; }
      else if(s >= 0){ if(k - s >= 5) out.cuts.push({ at: Math.round((s + k) / 2) - t, gap: k - s }); s = -1; }
    }
    return out;
  }
  /* 해설 그림에 따라온 조각 지우기: ① 가장자리 단 구분선과 그 바깥(옆 단 글자·쪽 번호) ② 맨 아래에 잘려 붙은 다음 문항 줄 */
  function cleanSol(x, W, H){
    var d = x.getImageData(0, 0, W, H).data;
    function dark(i, j){ var p = (j * W + i) * 4; return d[p] + d[p+1] + d[p+2] < 660; }
    function wipe(a, b, w, h){ x.fillStyle = "#fff"; x.fillRect(a, b, w, h); }
    var need = Math.min(150, H * 0.3), lcut = 0, rcut = W;
    for(var i = 0; i < W; i++){
      if(i > W * 0.07 && i < W * 0.93) continue;
      var run = 0, best = 0;
      for(var j = 0; j < H; j++){ if(dark(i, j)){ if(++run > best) best = run; } else run = 0; }
      if(best >= need){ if(i < W / 2) lcut = Math.max(lcut, i + 2); else rcut = Math.min(rcut, i - 2); }
    }
    if(lcut) wipe(0, 0, lcut, H);
    if(rcut < W) wipe(rcut, 0, W - rcut, H);
    var bands = [], s = -1, a = W, z = 0;
    for(var y = 0; y <= H; y++){
      var l = -1, r = -1;
      if(y < H) for(var k = lcut; k < rcut; k++) if(dark(k, y)){ if(l < 0) l = k; r = k; }
      if(l >= 0){ if(s < 0){ s = y; a = l; z = r; } else { a = Math.min(a, l); z = Math.max(z, r); } }
      else if(s >= 0){ bands.push({ t: s, b: y, l: a, r: z }); s = -1; }
    }
    var end = bands[bands.length - 1];
    if(end && end.b >= H - 1 && end.b - end.t < 30) wipe(0, end.t, W, end.b - end.t);
  }
  function slice(g, from, to){
    if(g.src) return g.src;
    var c = document.createElement("canvas"); c.width = g.w; c.height = to - from;
    c.getContext("2d").drawImage(g.cv, g.x, g.y + from, g.w, to - from, 0, 0, g.w, to - from);
    return c.toDataURL("image/png");
  }
  function el(parent, cls, css, html){ var e = document.createElement("div"); e.className = cls; if(css) e.style.cssText = css; if(html != null) e.innerHTML = html; parent.appendChild(e); return e; }
  function img(parent, src, left, top, w, h){ var i = new Image(); i.src = src; i.className = "ws-abs"; i.style.cssText = "left:" + left + "mm;top:" + top + "mm;width:" + w + "mm;height:" + h + "mm"; parent.appendChild(i); }
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }

  function Doc(root, opt, kind){
    var self = this; this.pages = [];
    var title = { q: "도전 문제", a: "정답표", s: "해설" }[kind];
    this.page = function(){
      var first = !self.pages.length, p = document.createElement("section"); p.className = "ws-page"; p.style.setProperty("--c", opt.color); p.dataset.kind = kind; root.appendChild(p);
      var head = "<em>" + esc(opt.area) + "</em> " + title + " " + opt.round + "회" + (opt.tag ? " · " + esc(opt.tag) : "");
      if(first){
        var right = "";
        if(kind === "q"){
          var m = ""; for(var r = 1; r <= opt.rounds; r++) m += "<i" + (r === opt.round ? " style='border-width:0.7mm;color:#111'" : "") + ">" + r + "</i>";
          right = "<div><div class='ws-map'>🚩 영역 정복 " + m + "</div><div class='ws-name'>(　　)학년 (　　)반 (　　)번　이름 (　　　　　　)</div></div>";
        }
        el(p, "ws-abs ws-h1", "", "<b><small>고1 3월 모의고사 기출 · 중학교 수학 " + opt.items.length + "문항</small>" + head + "</b>" + right);
      } else el(p, "ws-abs ws-h2", "", head.replace(/<\/?em>/g, ""));
      p.top = first ? TOP1 : TOP;
      self.pages.push(p); return p;
    };
  }
  function colX(c){ return LEFT + c * (COL + GAP); }
  function badge(p, c, y, no, it){ el(p, "ws-abs ws-badge", "left:" + colX(c) + "mm;top:" + y + "mm;width:" + COL + "mm", "<b>" + no + "</b>" + it.y + "년 " + it.n + "번 · " + it.pt + "점 · 중" + it.g + " " + esc(it.unit)); }

  /* 문제지: 한 단에 두 문제(아래는 풀이 공간). 긴 문제는 한 단을 다 씁니다. */
  function questions(doc, opt, pics){
    var p = null, c = 0, half = 0;
    function next(){ half = 0; c++; if(!p || c > 1){ p = doc.page(); c = 0; el(p, "ws-abs ws-line", "top:" + (p.top + 1) + "mm;height:" + (BOTTOM - p.top - 2) + "mm"); } }
    next();
    opt.items.forEach(function(it, k){
      var g = pics[k], s = COL / (g.full * 0.93), w = Math.min(COL, g.w * s), h = w * g.h / g.w;
      var colH = BOTTOM - p.top, slot = colH / 2, tall = BADGE + h + WORK > slot;
      if(tall && half) next();
      colH = BOTTOM - p.top; slot = colH / 2;
      var room = tall ? colH : slot, maxH = room - BADGE - 12; if(h > maxH){ w *= maxH / h; h = maxH; }
      var y = p.top + 2 + half * slot;
      badge(p, c, y, k + 1, it); img(p, slice(g, 0, g.h), colX(c), y + BADGE, w, h);
      el(p, "ws-abs ws-ans", "left:" + (colX(c) + COL - 30) + "mm;top:" + (p.top + half * slot + room - 11) + "mm", "답");
      var last = k === opt.items.length - 1;
      if(!last){ if(tall || half) next(); else half = 1; }
    });
  }
  function answers(doc, opt){
    var p = doc.page(), rows = opt.items.map(function(it, k){ return "<tr><td>" + (k + 1) + "</td><td class='v'>" + esc(it.a) + "</td><td>" + it.y + "년 " + it.n + "번</td><td>" + it.pt + "점</td><td>중" + it.g + " " + esc(it.unit) + "</td><td></td></tr>"; }).join("");
    var t = document.createElement("table"); t.className = "ws-abs ws-tb";
    t.innerHTML = "<tr><th style='width:14mm'>번호</th><th style='width:22mm'>정답</th><th style='width:34mm'>출처</th><th style='width:16mm'>배점</th><th>다시 볼 중학교 단원</th><th style='width:20mm'>○ / ×</th></tr>" + rows;
    p.appendChild(t);
  }
  /* 해설지: 두 단에 이어 붙이고, 길면 줄 사이 빈 곳에서 나눕니다. */
  function solutions(doc, opt, pics){
    var p = doc.page(), c = 0, y = p.top + 2;
    el(p, "ws-abs ws-line", "top:" + (p.top + 1) + "mm;height:" + (BOTTOM - p.top - 2) + "mm");
    function next(){ c++; if(c > 1){ p = doc.page(); c = 0; el(p, "ws-abs ws-line", "top:" + (p.top + 1) + "mm;height:" + (BOTTOM - p.top - 2) + "mm"); } y = p.top + 2; }
    opt.items.forEach(function(it, k){
      var g = pics[k], s = COL / (g.full * 0.95), w = Math.min(COL, g.w * s), mm = w / g.w, from = 0, first = true;
      while(from < g.h){
        var head = first ? BADGE : 0, room = BOTTOM - y - head, rest = (g.h - from) * mm, to = g.h;
        if(rest > room){
          var lim = from + room / mm, best = null;
          g.cuts.forEach(function(q){ if(q.at > from + 12 / mm && q.at <= lim){ if(!best || q.at + q.gap * 6 > best.at + best.gap * 6) best = q; } });
          if(first && rest <= BOTTOM - p.top - 2 - BADGE){ next(); continue; }   // 한 단에 들어가는 해설은 나누지 않음
          if(!best){ if(y > p.top + 3){ next(); continue; } best = { at: Math.floor(lim) }; }
          to = best.at;
        }
        if(first){ badge(p, c, y, k + 1, it); y += BADGE; first = false; }
        var h = (to - from) * mm; img(p, slice(g, from, to), colX(c), y, w, h); y += h; from = to;
        if(from < g.h) next();
      }
      y += 5;
    });
  }

  function build(root, opt){
    if(!document.getElementById("ws-css")){ var st = document.createElement("style"); st.id = "ws-css"; st.textContent = CSS; document.head.appendChild(st); }
    var parts = opt.parts || ["q", "a", "s"];
    function pics(sol){ return Promise.all(opt.items.map(function(it){ return load(opt.url(it, sol)).then(function(im){ return trim(im, sol); }); })); }
    return Promise.all([parts.indexOf("q") >= 0 ? pics(false) : null, parts.indexOf("s") >= 0 ? pics(true) : null]).then(function(r){
      root.innerHTML = "";
      parts.forEach(function(kind){
        var doc = new Doc(root, opt, kind);
        if(kind === "q") questions(doc, opt, r[0]); else if(kind === "a") answers(doc, opt); else solutions(doc, opt, r[1]);
        doc.pages.forEach(function(p, i){ el(p, "ws-abs ws-foot", "", esc(opt.area) + " " + { q: "문제", a: "정답", s: "해설" }[kind] + " " + (i + 1) + " / " + doc.pages.length); });
      });
      return Promise.all([].map.call(root.querySelectorAll("img"), function(i){ return i.decode ? i.decode().catch(function(){}) : null; })).then(function(){ return { pages: root.querySelectorAll(".ws-page").length }; });
    });
  }
  window.TTSheet = { build: build };
})();
