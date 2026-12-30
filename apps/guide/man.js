/* 쌤 노트 설명서 공통 엔진 (PLAN_배포 3단계, v2.64.0) — jidangmath가 Claude와 함께 제작
   teacher.html · student.html · admin.html 이 같은 모양·같은 조작(← → 키 · 장 고르기 · 🖨 인쇄 · ?p=쪽)으로 움직이게 합니다.
   쪽 내용은 모두 apps/guide/pages.js (TT_MAN) 한 곳에 있습니다 — 쌤비 찾기창도 같은 파일로 설명서 쪽을 찾습니다.

   쪽 종류
   · (기본) img: shots/ 그림 + pt [가로%, 세로%, 설명] 번호
   · phones: 휴대폰 그림 여러 장 — pt 는 그림마다 하나
   · steps: 그림 대신 큰 그림 글자 + 단계 상자 (big · head · steps [[굵게, 설명]] · note · qr: 저장소 안 주소)
   · sum: 한 장 요약 카드 (cards: [{h, flow|chk|rules|keys|role|html}])
   · faq: 책의 faq 목록 */
(function(){
  "use strict";
  var R = "../../";
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function demoUrl(u){ var h = "", k = u.indexOf("#"); if(k >= 0){ h = u.slice(k); u = u.slice(0, k); } return u + (u.indexOf("?") >= 0 ? "&" : "?") + "demo=1" + h; }

  window.TT_MAN_RUN = function(key){
    var BOOK = window.TT_MAN && TT_MAN[key]; if(!BOOK) return;
    var PAGES = BOOK.pages, FAQ = BOOK.faq || [], demo = !!window.TT_DEMO;
    document.documentElement.classList.add("sbReady");   // 설명서는 왼쪽 메뉴 없이 넓게 — 쌤비 줄을 기다리지 않고 바로 보이게
    var CH = []; PAGES.forEach(function(p){ if(CH.indexOf(p.ch) < 0) CH.push(p.ch); });
    function idx(id){ for(var i = 0; i < PAGES.length; i++) if(PAGES[i].id === id) return i; return 0; }

    function openBtns(p){
      if(!p.open) return "";
      return '<div class="open">' + p.open.map(function(o, i){
        var ext = /^https?:/.test(o[1]), href = ext ? o[1] : R + o[1];
        return '<a class="btn' + (i ? "" : " primary") + '" href="' + esc(href) + '"' + (ext || o[2] ? ' target="_blank" rel="noopener"' : "") + ">" + esc(o[0]) + (o[2] ? " ↗" : " 바로 열기 ▶") + "</a>"
          + (i || demo || ext || BOOK.noDemo || o[2] ? "" : '<a class="btn" href="' + esc(R + demoUrl(o[1])) + '" target="_blank" rel="noopener" title="가짜 학교 자료로 새 탭에서">견본으로 ↗</a>');
      }).join("") + "</div>";
    }
    function navRow(i, st){ return '<div class="nav"' + (st ? ' style="' + st + '"' : "") + '><button type="button" class="btn" data-go="' + (i - 1) + '"' + (i ? "" : " disabled") + '>← 앞</button><span class="n">' + (i + 1) + " / " + PAGES.length + '</span><button type="button" class="btn primary" data-go="' + (i + 1) + '"' + (i < PAGES.length - 1 ? "" : " disabled") + ">다음 →</button></div>"; }
    function ptsList(p, numbered){
      if(!p.pt || !p.pt.length) return "";
      return '<ol class="pts">' + p.pt.map(function(x, i){ return "<li><i" + (numbered && (x[0] || x[1]) ? "" : ' class="t"') + ">" + (numbered && (x[0] || x[1]) ? i + 1 : "✓") + "</i><span>" + x[2] + "</span></li>"; }).join("") + "</ol>";
    }
    /* v2.79.1 모든 쪽 같은 머리: [작은 꼬리표] · 큰 제목 · 한 줄 설명 — 그림 쪽은 오른쪽 칸 위, 넓은 쪽(한 장 요약·메뉴 지도·새로 바뀐 것·이럴 땐)은 맨 위 */
    function kickOf(p){ return p.kick || (p.ch !== p.t ? p.ch : ""); }
    function phd(p){
      var k = kickOf(p);
      return '<div class="phd">' + (k ? '<div class="kick">' + esc(k) + "</div>" : "") + "<h2>" + esc(p.t) + "</h2>" + (p.sum ? '<p class="sum">' + esc(p.sum) + "</p>" : "") + "</div>";
    }
    function side(p, i, numbered){
      return '<aside class="side">' + phd(p)
        + ptsList(p, numbered) + (p.tip ? '<div class="tip">' + p.tip + "</div>" : "") + openBtns(p) + navRow(i) + "</aside>";
    }
    function shot(p){
      return '<div class="fig"><div class="shot"><img src="shots/' + p.img + '.webp" alt="' + esc(p.t) + ' 화면 (견본)" width="1440" height="900">'
        + p.pt.map(function(x, i){ return !x[0] && !x[1] ? "" : '<span class="pin" style="left:' + x[0] + "%;top:" + x[1] + '%">' + (i + 1) + "</span>"; }).join("") + "</div></div>";
    }
    function phoneShot(p){   // 휴대폰 한 장 + 번호
      return '<div class="fig"><div class="shot ph"><img src="shots/' + p.img + '.webp" alt="' + esc(p.t) + ' 화면 (견본)" width="585" height="1266">'
        + p.pt.map(function(x, i){ return !x[0] && !x[1] ? "" : '<span class="pin" style="left:' + x[0] + "%;top:" + x[1] + '%">' + (i + 1) + "</span>"; }).join("") + "</div></div>";
    }
    function phones(p){
      return '<div class="fig" style="gap:14px">' + p.phones.map(function(f, i){ return '<div class="shot ph" style="position:relative"><img src="shots/' + f + '.webp" alt="휴대폰 화면 (견본)" width="585" height="1266"><span class="pin" style="left:8%;top:4%">' + (i + 1) + "</span></div>"; }).join("") + "</div>";
    }
    function qrSvg(path){
      try{ var u = new URL(R + path, location.href).href; return window.TTQR ? TTQR.svg(u) : ""; }catch(e){ return ""; }
    }
    function steps(p){
      return '<div class="fig"><div class="noshot">' + (p.sImg ? '<img src="shots/' + p.sImg + '.webp" alt="' + esc(p.t) + ' 화면 (견본)" style="width:100%;max-width:760px;height:auto;border-radius:12px;box-shadow:0 6px 18px rgba(0,0,0,.15)">' : "") + (p.sImg ? "" : p.qr ? '<div class="qrb" title="' + esc(p.qr) + '">' + qrSvg(p.qr) + "</div>" : '<div class="big">' + (p.big || "🦉") + "</div>")
        + (p.head ? '<b class="hd">' + p.head + "</b>" : "")
        + (p.steps ? '<div class="steps">' + p.steps.map(function(s, k){ return "<div><b>" + (s[2] || k + 1) + "</b>" + s[0] + (s[1] ? "<small>" + s[1] + "</small>" : "") + "</div>"; }).join("") + "</div>" : "")
        + (p.note ? '<small class="nt">' + p.note + "</small>" : "") + "</div></div>";
    }
    function card(c){
      var h = '<section class="card"><h3>' + c.h + "</h3>";
      if(c.flow) h += '<ol class="flow">' + c.flow.map(function(f){ return '<li><b class="tm">' + f[0] + '</b><span class="em">' + f[1] + '</span><a href="#" data-go="' + idx(f[2]) + '">' + f[3].replace(/^([^—]+)—/, "<b>$1</b>—") + "</a></li>"; }).join("") + "</ol>";
      if(c.chk) h += '<ol class="chk">' + c.chk.map(function(f, k){ return '<li><i>' + (k + 1) + '</i><a href="#" data-go="' + idx(f[0]) + '"><b>' + f[1] + "</b>" + (f[2] ? "<small>" + f[2] + "</small>" : "") + "</a></li>"; }).join("") + "</ol>";
      if(c.rules) h += '<ul class="rules">' + c.rules.map(function(r){ return "<li><span>" + r[0] + "</span><span>" + r[1] + "</span></li>"; }).join("") + "</ul>";
      if(c.role) h += '<div class="role">' + c.role.map(function(r){ return "<b>" + r[0] + "</b><span>" + r[1] + "</span>"; }).join("") + "</div>";
      if(c.keysH) h += '<h3 class="h2nd">' + c.keysH + "</h3>";
      if(c.keys) h += '<div class="keys">' + c.keys.map(function(k){ return "<kbd>" + k[0] + "</kbd><span>" + k[1] + "</span>"; }).join("") + "</div>";
      if(c.html) h += c.html;
      return h + "</section>";
    }
    /* ── v2.76 저절로 맞춰지는 쪽 (PLAN_수업정비 1단계) ──
       · kind "map"  메뉴 지도: shared/tools.js(TT_MENUS · TT_TOOLS · TT_CLASS_FLOW)로 그림 → 메뉴를 옮기거나 도구를 더하면 설명서도 함께 바뀜
       · kind "news" 새로 바뀐 것: history/auto.json(큰 변화) · history/versions.json(모든 버전)으로 그림 → 올릴 때마다 저절로 */
    function toolPage(t){            // 이 도구를 설명하는 쪽 (쪽의 [바로 열기] 주소가 도구 주소와 같으면)
      var h = String(t.href || "").replace(/index\.html$/, "");
      for(var k = 0; k < PAGES.length; k++){ var o = PAGES[k].open; if(o && o.some(function(x){ return String(x[1]).split(/[?#]/)[0] === h; })) return k; }
      return -1;
    }
    function shownTool(t){ return t && t.ready && t.href && !t.in && !t.noRail && (typeof TT_CLASS_HIDE === "undefined" || TT_CLASS_HIDE.indexOf(t.id) < 0); }
    function toolLi(t){
      var k = toolPage(t), d = String(t.desc || "").split(/[.—]| · /)[0];
      if((d.match(/\(/g) || []).length > (d.match(/\)/g) || []).length) d = d.slice(0, d.lastIndexOf("(")).trim();
      return '<li><a href="' + (k >= 0 ? "#" : esc(R + demoUrl(t.href))) + '"' + (k >= 0 ? ' data-go="' + k + '"' : ' target="_blank" rel="noopener"') + ' title="' + esc(t.name + " — " + (t.desc || "")) + '">'
        + '<span class="ic">' + esc(t.icon) + "</span><b>" + esc(t.short || t.name) + "</b>" + (k >= 0 ? '<i class="pg">📗</i>' : "") + "<small>" + esc(d) + "</small></a></li>";
    }
    function mapPage(i){
      if(typeof TT_TOOLS === "undefined" || typeof TT_MENUS === "undefined") return '<main class="man wide">' + phd(PAGES[i]) + '<p>메뉴 목록을 불러오지 못했어요.</p>' + navRow(i) + "</main>";
      var flow = (typeof TT_CLASS_FLOW !== "undefined" ? TT_CLASS_FLOW : []).map(function(f, n){
        var L = TT_TOOLS.filter(function(t){ return t.menu === "class" && shownTool(t) && ttFlowOf(t) === f.id; });
        L.sort(function(a, b){ var x = f.tools.indexOf(a.id), y = f.tools.indexOf(b.id); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); });
        return '<section class="mstep"><h4><em>' + (n + 1) + "</em>" + esc(f.icon + " " + f.name) + "<small>" + esc(f.sum || "") + '</small></h4><ul class="mtl">' + L.map(toolLi).join("") + "</ul></section>";
      }).join('<span class="marr" aria-hidden="true">→</span>');
      var cols = [["homeroom", "🌱 우리 반"], ["student", "🤝 학생"], ["school", "🏫 학교"], ["kit", "🪛 도구함"], ["settings", "⚙️ 설정"]].map(function(m){
        var L = TT_TOOLS.filter(function(t){ return shownTool(t) && (m[0] === "kit" ? t.menu === "school" && t.group === "kit" : m[0] === "school" ? t.menu === "school" && t.group !== "kit" : t.menu === m[0]); });
        return L.length ? '<section class="mcol"><h4>' + esc(m[1]) + '</h4><ul class="mtl">' + L.map(toolLi).join("") + "</ul></section>" : "";
      }).join("");
      return '<main class="man mmap wide">' + phd(PAGES[i])
        + '<div class="mhead"><b>📚 수업 — 위에서 아래로, 수업 순서대로</b><small>왼쪽 메뉴의 수업 묶음과 같은 차례예요 · 📗 = 설명 쪽 있음(누르면 그 쪽으로) · 나머지는 견본으로 새 탭</small></div>'
        + '<div class="mflow">' + flow + "</div>"
        + '<div class="mcols">' + cols + "</div>"
        + '<p class="mauto">🔄 이 쪽은 쌤 노트 메뉴 목록에서 저절로 만들어져요 — 메뉴가 바뀌면 함께 바뀝니다 (쌤 노트 v' + esc(window.TT && TT.VERSION || "") + ")</p>"
        + navRow(i) + "</main>";
    }
    var NEWS = null;
    function loadNews(){
      if(NEWS) return; NEWS = {big: [], all: []};
      function get(u, cb){ try{ fetch(R + u, {cache: "no-cache"}).then(function(r){ return r.ok ? r.json() : null; }).then(function(j){ if(j) cb(j); }).catch(function(){}); }catch(e){} }
      get("history/auto.json", function(j){ NEWS.big = j.slice().reverse().slice(0, 3); redrawIf("news"); });
      get("history/versions.json", function(j){ NEWS.all = j.slice(0, 12); redrawIf("news"); });
    }
    function redrawIf(kind){ if(PAGES[cur] && PAGES[cur].kind === kind) show(cur); }
    function newsPage(i){
      loadNews();
      var big = NEWS.big.map(function(b){ return '<section class="card"><h3>' + esc(b.emoji || "✨") + " " + esc(b.title) + ' <small>v' + esc(b.v) + " · " + esc(String(b.date || "").slice(0, 10)) + "</small></h3><p class=\"csub\">" + esc(b.sum || "") + '</p><ul class="nwl">' + (b.pts || []).map(function(x){ return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></section>"; }).join("");
      var all = NEWS.all.map(function(v){ return "<li><b>v" + esc(v.v) + "</b><small>" + esc(String(v.date || "").slice(5, 10).replace("-", ".")) + "</small><span>" + esc(String((v.msgs || [])[0] || "").replace(/\s*\(v[\d.]+\)\s*$/, "")) + "</span></li>"; }).join("");
      return '<main class="man wide">' + phd(PAGES[i]) + '<div class="sumw" style="grid-template-columns:1.25fr 1fr">'
        + '<div style="display:flex;flex-direction:column;gap:10px;min-height:0">' + (big || '<section class="card"><p>불러오는 중…</p></section>') + "</div>"
        + '<section class="card"><h3>🕰️ 최근 버전</h3><ul class="nwv">' + (all || "<li>불러오는 중…</li>") + '</ul><p class="mauto">🔄 쌤 노트를 올릴 때마다 제작 히스토리에서 저절로 채워져요</p></section>'
        + "</div>" + navRow(i) + "</main>";
    }
    function page(i){
      var p = PAGES[i];
      if(p.kind === "sum") return '<main class="man wide">' + phd(p) + '<div class="sumw"' + (p.cols ? ' style="grid-template-columns:' + p.cols + '"' : "") + ">" + p.cards.map(card).join("") + "</div>" + navRow(i) + "</main>";
      if(p.kind === "map") return mapPage(i);
      if(p.kind === "news") return newsPage(i);
      if(p.kind === "faq") return '<main class="man wide">' + phd(p) + '<ul class="faq">' + FAQ.map(function(q){ return '<li><b class="q">❓ ' + esc(q[0]) + "</b>" + q[1] + "</li>"; }).join("") + "</ul>" + navRow(i) + "</main>";
      if(p.kind === "steps") return '<main class="man" style="display:flex">' + steps(p) + side(p, i, false) + "</main>";
      if(p.phones) return '<main class="man" style="display:flex">' + phones(p) + side(p, i, true) + "</main>";
      if(p.phone) return '<main class="man" style="display:flex">' + phoneShot(p) + side(p, i, true) + "</main>";
      return '<main class="man" style="display:flex">' + shot(p) + side(p, i, true) + "</main>";
    }
    var cur = 0;
    function show(i){
      cur = Math.max(0, Math.min(PAGES.length - 1, i));
      document.getElementById("view").innerHTML = page(cur);
      var ch = PAGES[cur].ch;
      document.getElementById("chs").innerHTML = CH.map(function(c){ var f = 0; for(var k = 0; k < PAGES.length; k++) if(PAGES[k].ch === c){ f = k; break; } return '<button type="button" data-go="' + f + '" aria-current="' + (c === ch) + '">' + esc(c) + "</button>"; }).join("");
      try{ history.replaceState(null, "", location.pathname + "?p=" + PAGES[cur].id); }catch(e){}
      if(window.innerWidth <= 760) try{ window.scrollTo(0, 0); }catch(e){}
    }
    document.addEventListener("click", function(e){ var b = e.target.closest("[data-go]"); if(!b || b.disabled) return; e.preventDefault(); show(+b.dataset.go); });
    document.addEventListener("keydown", function(e){
      if(/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || "") || e.altKey || e.ctrlKey || e.metaKey) return;
      if(e.key === "ArrowRight" || e.key === "PageDown"){ show(cur + 1); e.preventDefault(); }
      else if(e.key === "ArrowLeft" || e.key === "PageUp"){ show(cur - 1); e.preventDefault(); }
    });
    var prt = document.getElementById("prt");
    if(prt) prt.onclick = function(){
      document.getElementById("all").innerHTML = PAGES.map(function(p, i){ return "<section>" + page(i).replace(/^<main[^>]*>/, "").replace(/<\/main>$/, "") + "</section>"; }).join("");
      setTimeout(function(){ window.print(); }, 300);
    };
    show(idx(new URLSearchParams(location.search).get("p")));
  };
})();
