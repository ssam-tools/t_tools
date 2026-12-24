/* 쌤 노트 v2.191 · 왼쪽 메뉴 연락처 찾기 (PLAN_연락처찾기.md)
   - 왼쪽 메뉴 맨 아래(메모 아래)에 늘 있는 한 줄 찾기 칸. 적는 대로 오른쪽에 결과 판이 위로 열립니다 (Alt+C).
   - 찾는 범위: 우리 반(학생·보호자, TT_CLS) · 교직원(금고, TT_SAFE) · 내선(TT_LIBD, 맨 위 찾기와 같음)
   - 번호는 ●●●● 로 가리고, 마우스를 올린 줄(또는 ↑↓로 고른 줄)만 보여 줍니다. 줄을 누르거나 Enter = 복사(30초 뒤 비움).
   - 우리 반·교직원 번호는 이 기기 안에서만 열고 아무 데도 보내거나 저장하지 않습니다(찾은 글자도 기록하지 않음).
   - 교실 기기·학생 화면에서는 아무것도 하지 않습니다. */
(function(){
  "use strict";
  if(!window.TT || window.TT_RAILCT || TT.classroom || window.TT_STUDENT) return;
  var BASE = TT.BASE || "./", MAX = 8, MASK = "●●●● ●●●●";
  var box = null, inp = null, pop = null, st = {q: "", sel: -1, hov: -1, R: [], foc: false, own: false, lk: ""}, ld = null, hooked = false, autoTried = false;
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function ic(n, s){ var A = window.TT_SBART; return A && A.icon ? A.icon(n, s || 18) : ""; }
  function digits(v){ return String(v || "").replace(/\D/g, ""); }
  function toast(m){ try{ TT.ui.toast(m); }catch(e){} }
  function fmt(v){ try{ return (window.TT_CLS && TT_CLS.fmtPhone ? TT_CLS.fmtPhone(v) : "") || String(v || ""); }catch(e){ return String(v || ""); } }

  /* 연락처 코드는 처음 칸을 누를 때 한 번만 받음 (첫 화면을 무겁게 하지 않으려고) */
  function js(src){ return new Promise(function(ok, no){ var s = document.createElement("script"); s.src = BASE + src + "?v=" + TT.VERSION; s.onload = ok; s.onerror = function(){ no(new Error(src)); }; document.head.appendChild(s); }); }
  function need(){
    if(ld) return ld;
    ld = (window.TT_ADMIN ? Promise.resolve() : js("shared/admin.js")).then(function(){ return window.TT_SAFE ? 0 : js("shared/safe.js"); })
      .then(function(){ return window.TT_CLS ? 0 : js("shared/clsbook.js"); }).then(function(){ return window.TT_LIBD ? 0 : js("shared/libd.js").catch(function(){}); })
      .then(function(){
        if(hooked) return; hooked = true;
        if(window.TT_CLS && TT_CLS.on) TT_CLS.on(function(){ setTimeout(paint, 0); });
        if(window.TT_SAFE && TT_SAFE.on) TT_SAFE.on(function(){ setTimeout(paint, 0); });
      });
    ld.catch(function(){ ld = null; });
    return ld;
  }
  /* 교직원 금고: 이 기기에 문구를 기억해 두었고 지문을 켜지 않았으면 조용히 엶 (연락처 화면과 같은 규칙) */
  function autoOpen(){
    if(autoTried || !window.TT_SAFE || TT_SAFE.data()) return; autoTried = true;
    try{ var s = TT_SAFE.status(); if(s.room || !s.remembered || s.wa) return; }catch(e){ return; }
    TT_SAFE.open().then(function(){ paint(); }, function(){});
  }

  /* ── 찾기 ── */
  function pins(){ try{ var o = JSON.parse(localStorage.getItem("ttct_pin_v1") || "{}"); return {star: o.star || [], rec: o.rec || []}; }catch(e){ return {star: [], rec: []}; } }
  function pinRec(key){ if(!key) return; try{ var o = pins(); o.rec = [key].concat(o.rec.filter(function(z){ return z !== key; })).slice(0, 8); localStorage.setItem("ttct_pin_v1", JSON.stringify(o)); }catch(e){} }
  function staffOf(id){ var d = window.TT_SAFE && TT_SAFE.data(); return d ? d.ppl.filter(function(y){ return String(y.id) === String(id); })[0] : null; }
  function exts(){ try{ return window.TT_LIBD && TT_LIBD.extCached ? TT_LIBD.extCached() || [] : []; }catch(e){ return []; } }
  function rows(){
    var q = st.q.trim(), dq = digits(q), num = /^[\d\s\-]+$/.test(q) && dq.length >= 3, ql = q.toLowerCase(), R = [];
    var cr = null; try{ cr = window.TT_CLS && !(num && dq.length < 4) ? TT_CLS.rows(q) : null; }catch(e){}   // 숫자 3자리는 내선만
    if(cr) cr.forEach(function(x){ R.push({src: "class", id: x.id, star: !!x.star, no: parseInt(x.no, 10) || 0, tag: "우리 반", name: (x.no ? x.no + "번 " : "") + x.name, sub: x.role || "", copy: true}); });
    var sd = window.TT_SAFE ? TT_SAFE.data() : null;
    if(sd) sd.ppl.forEach(function(x){
      var can = !!(x.ok && x.phone), h = [x.name, x.dept].join(" ").toLowerCase();
      if(q && !(num ? can && digits(x.phone).slice(-dq.length) === dq : h.indexOf(ql) >= 0)) return;
      R.push({src: "staff", id: String(x.id), tag: "교직원", name: x.name || "", sub: can ? x.dept || "" : [x.dept, "쿨메신저로 연락"].filter(Boolean).join(" · "), copy: can});
    });
    exts().forEach(function(x, i){
      if(q && !(num ? digits(x.t).indexOf(dq) >= 0 : [x.n, x.d, x.m].join(" ").toLowerCase().indexOf(ql) >= 0)) return;
      R.push({src: "ext", id: String(i), tag: "내선", name: x.n || "", sub: [x.d, x.m].filter(Boolean).join(" · "), num: x.t || "", copy: !!digits(x.t)});
    });
    var P = pins();
    R.forEach(function(x){ x.key = x.src === "class" ? "" : x.src + "|" + x.name; if(x.src !== "class") x.star = P.star.indexOf(x.key) >= 0; x.rec = x.key ? P.rec.indexOf(x.key) : -1; });
    if(!q) R = R.filter(function(x){ return x.star || x.rec >= 0; });
    var ord = {"class": 0, staff: 1, ext: 2};
    R.sort(function(a, b){
      return (b.star ? 1 : 0) - (a.star ? 1 : 0) || (q ? 0 : (a.rec < 0 ? 99 : a.rec) - (b.rec < 0 ? 99 : b.rec)) || ord[a.src] - ord[b.src]
        || (a.src === "class" && b.src === "class" ? (a.no || 1e9) - (b.no || 1e9) : 0) || a.name.localeCompare(b.name, "ko");
    });
    return R;
  }
  /* 번호는 보여 줄 줄 하나만, 그때그때 꺼냄 (목록에 미리 담아 두지 않음) */
  function numOf(x){
    if(!x) return "";
    if(x.src === "ext") return x.num;
    if(x.src === "class"){ try{ return window.TT_CLS && TT_CLS.peek ? TT_CLS.peek(x.id) : ""; }catch(e){ return ""; } }
    var s = staffOf(x.id); return s && s.ok && s.phone ? fmt(s.phone) : "";
  }

  /* ── 판 ── */
  function locks(){
    var L = [];
    try{ if(window.TT_CLS && !TT_CLS.isOpen() && TT_CLS.exists()) L.push("우리 반"); }catch(e){}
    try{ if(window.TT_SAFE && !TT_SAFE.data()){ var s = TT_SAFE.status(); if(!s.room && s.cached) L.push("교직원"); } }catch(e){}
    return L;
  }
  function lockHTML(L){
    if(!L.length) return "";
    var wa = false; try{ wa = L.indexOf("우리 반") >= 0 && window.TT_CLS && TT_CLS.waInfo && TT_CLS.waInfo(); }catch(e){}
    return '<div class="sbCtfK"><p>' + ic("unlock", 15) + "<span>" + L.join("·") + " 연락처는 잠겨 있어요</span>"
      + (wa ? '<button type="button" class="fp" data-ctk="fp">' + ic("fp", 15) + "지문</button>" : "") + "</p>"
      + '<form data-ctk="pw" autocomplete="off"><input type="password" name="pw" placeholder="문구 하나로 한 번에 열기" aria-label="연락처 문구" autocomplete="off"><button type="submit">열기</button></form>'
      + '<span class="e" role="alert"></span></div>';
  }
  function mkPop(){
    pop = document.createElement("div"); pop.className = "sbCtfP"; pop.id = "sbCtfP"; pop.hidden = true; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "연락처 찾기");
    pop.innerHTML = '<div class="sbCtfH"></div><div class="sbCtfL" role="listbox" aria-label="찾은 연락처"></div><div class="sbCtfKw"></div><div class="sbCtfF"></div>';
    pop.addEventListener("mouseover", function(e){ var r = e.target.closest && e.target.closest(".sbCtfR"); var i = r ? +r.getAttribute("data-i") : -1; if(i !== st.hov){ st.hov = i; show(); } });
    pop.addEventListener("mouseleave", function(){ if(st.hov >= 0){ st.hov = -1; show(); } });
    pop.addEventListener("click", onClick);
    pop.addEventListener("submit", function(e){ var f = e.target.closest && e.target.closest('[data-ctk="pw"]'); if(!f) return; e.preventDefault(); tryPw((f.querySelector("input[name=pw]") || {}).value, pop.querySelector(".sbCtfK .e")); });
    pop.addEventListener("keydown", function(e){ if(e.key === "Escape"){ e.preventDefault(); close(true); } });
    document.body.appendChild(pop);
  }
  function anchorOk(){ return !!(box && box.isConnected && box.offsetParent && box.offsetHeight); }
  function place(){
    if(!pop || pop.hidden) return;
    var rl = document.getElementById("sbRail"), rr = rl && rl.offsetWidth ? rl.getBoundingClientRect() : null, H = window.innerHeight;
    pop.style.left = pop.style.top = pop.style.bottom = "";
    if(!st.own && anchorOk()){
      var r = box.getBoundingClientRect();
      pop.style.left = Math.round((rr ? rr.right : r.right) + 8) + "px";
      pop.style.bottom = Math.max(8, Math.round(H - r.bottom)) + "px";
      pop.style.maxHeight = Math.max(200, Math.round(r.bottom - 12)) + "px";
    }else{
      pop.style.left = Math.round(rr ? rr.right + 8 : 16) + "px";
      pop.style.top = "64px";
      pop.style.maxHeight = Math.max(200, H - 80) + "px";
    }
  }
  function paint(){
    if(!pop || pop.hidden) return;
    var q = st.q.trim(), R = rows(), L = locks(), lst = pop.querySelector(".sbCtfL");
    st.R = R.slice(0, MAX); if(st.sel >= st.R.length) st.sel = st.R.length - 1; st.hov = -1;
    var h = st.R.map(function(x, i){
      return '<div class="sbCtfR" role="option" id="sbCtfR' + i + '" data-i="' + i + '" aria-selected="' + (i === st.sel) + '" title="' + (x.copy ? "눌러서 번호 복사" : "") + '">'
        + '<span class="tg t-' + x.src + '">' + x.tag + "</span>"
        + '<span class="nm"><b>' + (x.star ? '<i class="st" aria-label="자주">' + ic("star", 12) + "</i>" : "") + esc(x.name) + "</b>" + (x.sub ? "<small>" + esc(x.sub) + "</small>" : "") + "</span>"
        + (x.copy ? '<span class="nu' + (x.src === "ext" ? " on" : "") + '">' + (x.src === "ext" ? esc(x.num) : MASK) + '</span><button type="button" class="cp" data-ctc="' + i + '" tabindex="-1">복사</button>' : '<span class="nu no"></span><span></span>')
        + "</div>";
    }).join("");
    if(!h){
      if(q) h = '<p class="sbCtfN">찾는 사람이 없어요' + (L.length ? " · " + L.join("·") + "은 아래에서 먼저 열어요" : "") + ".</p>";
      else h = '<p class="sbCtfN">이름이나 뒷번호 4자리를 적어 보세요.<br><small>★ 자주 연락과 최근 연락한 사람이 여기에 먼저 나와요.</small></p>';
    }
    if(R.length > MAX) h += '<p class="sbCtfM">' + (R.length - MAX) + "명 더 있어요 · 더 적어서 좁혀 보세요</p>";
    lst.innerHTML = h;
    var key = L.join(",");                                               // 잠금 칸은 잠긴 상태가 바뀔 때만 다시 그림 (문구를 적는 중에 지워지지 않게)
    if(key !== st.lk){ st.lk = key; pop.querySelector(".sbCtfKw").innerHTML = lockHTML(L); }
    var open = false; try{ open = !!((window.TT_CLS && TT_CLS.isOpen()) || (window.TT_SAFE && TT_SAFE.status().open)); }catch(e){}
    var none = false; try{ none = window.TT_CLS && !TT_CLS.exists() && !(window.TT_SAFE && TT_SAFE.status().cached); }catch(e){}
    pop.querySelector(".sbCtfF").innerHTML = (open ? "<span>" + ic("unlock", 13) + "열려 있어요 · 쓰지 않으면 곧 잠겨요</span><button type=\"button\" data-ctk=\"lock\">지금 잠그기</button>" : "")
      + (none ? '<span>아직 연락처가 없어요. <a href="' + esc(BASE + "apps/school/?tab=ext") + '">연락처 화면</a>에서 만들어요.</span>' : "")
      + '<a href="' + esc(BASE + "apps/school/?tab=ext&sub=all") + '">연락처 전체 ›</a><span class="ky">↑↓ 고르기 · Enter 복사 · Esc 닫기</span>';
    var ti = st.own ? pop.querySelector(".sbCtfH input") : inp; if(ti) ti.setAttribute("aria-activedescendant", st.sel >= 0 ? "sbCtfR" + st.sel : "");
    show(); place();
  }
  function show(){
    if(!pop) return; var cur = st.hov >= 0 ? st.hov : st.sel;
    Array.prototype.forEach.call(pop.querySelectorAll(".sbCtfR"), function(r){
      var i = +r.getAttribute("data-i"), x = st.R[i], n = r.querySelector(".nu"); r.classList.toggle("on", i === cur); r.setAttribute("aria-selected", String(i === st.sel));
      if(!x || !x.copy || x.src === "ext" || !n) return;
      if(i === cur){ var v = numOf(x); n.textContent = v || MASK; n.classList.toggle("on", !!v); }
      else if(n.classList.contains("on")){ n.textContent = MASK; n.classList.remove("on"); }
    });
    var on = pop.querySelector(".sbCtfR.on"); if(on && on.scrollIntoView && st.hov < 0) try{ on.scrollIntoView({block: "nearest"}); }catch(e){}
  }
  function open(own){
    if(!pop) mkPop();
    st.own = !!own;
    var hd = pop.querySelector(".sbCtfH");
    if(st.own && !hd.firstChild){
      hd.innerHTML = '<div class="sbCtf"><span class="pki">' + ic("phone", 18) + '</span><input type="search" placeholder="연락처 찾기" aria-label="연락처 찾기" autocomplete="off" spellcheck="false"></div>';
      bind(hd.querySelector("input"));
    }
    hd.hidden = !st.own;
    if(st.own){ var oi = hd.querySelector("input"); oi.value = st.q; }
    pop.hidden = false; if(inp) inp.setAttribute("aria-expanded", "true");
    paint();
    need().then(function(){ autoOpen(); paint(); }, function(){ var l = pop.querySelector(".sbCtfL"); if(l) l.innerHTML = '<p class="sbCtfN">연락처를 불러오지 못했어요. 인터넷을 확인해 주세요.</p>'; });
    if(st.own) setTimeout(function(){ var oi = pop.querySelector(".sbCtfH input"); if(oi){ oi.focus(); oi.select(); } }, 0);
  }
  function close(refocus){
    if(!pop || pop.hidden) return;
    pop.hidden = true; st.sel = -1; st.hov = -1; if(inp) inp.setAttribute("aria-expanded", "false");
    Array.prototype.forEach.call(pop.querySelectorAll(".nu.on"), function(n){ if(!n.closest(".sbCtfR") || n.closest(".sbCtfR").querySelector(".t-ext")) return; n.textContent = MASK; n.classList.remove("on"); });
    if(refocus && !st.own && inp && anchorOk()) inp.focus();
  }

  /* ── 복사 ── */
  function copyRow(i){
    var x = st.R[i]; if(!x || !x.copy) return;
    if(x.src === "class"){ try{ TT_CLS.act(x.id, "copy"); }catch(e){} close(); return; }
    if(x.src === "staff"){
      var s = staffOf(x.id); if(!s || !s.ok || !s.phone) return; pinRec(x.key);
      TT_SAFE.copy(s.phone).then(function(){ toast(x.name + " 번호를 복사했어요 · 30초 뒤 비워요"); }, function(){ toast("복사하지 못했어요. 번호를 보고 직접 눌러 주세요."); });
      close(); return;
    }
    pinRec(x.key);
    navigator.clipboard.writeText(String(x.num)).then(function(){ toast((x.name || "내선") + " 번호를 복사했어요"); }, function(){ toast("복사하지 못했어요."); });
    close();
  }
  function tryPw(v, E){
    if(!v) return; if(E) E.textContent = "여는 중…";
    Promise.all([window.TT_CLS && !TT_CLS.isOpen() ? TT_CLS.tryOpen(v) : 0, window.TT_SAFE && !TT_SAFE.data() ? TT_SAFE.open(v, false).then(function(){ return true; }, function(){ return false; }) : 0]).then(function(r){
      if(!r[0] && !r[1]){ if(E) E.textContent = "문구가 맞지 않아요."; var f = pop.querySelector('.sbCtfK input'); if(f){ f.value = ""; f.focus(); } return; }
      st.lk = "?"; paint(); var ti = st.own ? pop.querySelector(".sbCtfH input") : inp; if(ti) ti.focus();
    });
  }
  function onClick(e){
    var t = e.target, k = t.closest && t.closest("[data-ctk]");
    if(k){
      var a = k.getAttribute("data-ctk");
      if(a === "lock"){ try{ if(window.TT_CLS) TT_CLS.lock(); if(window.TT_SAFE) TT_SAFE.close(); }catch(x){} paint(); return; }
      if(a === "fp"){ var E = pop.querySelector(".sbCtfK .e"); k.disabled = true; if(E) E.textContent = "기기 확인 중…";
        TT_CLS.waOpen().then(function(){ st.lk = "?"; paint(); }, function(){ k.disabled = false; if(E) E.textContent = "지문으로 열지 못했어요. 문구를 넣어 주세요."; }); return; }
      return;
    }
    if(t.closest && t.closest("a")) return;
    var c = t.closest && t.closest("[data-ctc]"); if(c){ copyRow(+c.getAttribute("data-ctc")); return; }
    var r = t.closest && t.closest(".sbCtfR"); if(r) copyRow(+r.getAttribute("data-i"));
  }

  /* ── 칸 ── */
  function bind(el){
    el.addEventListener("focus", function(){ st.foc = true; if(el === inp) st.own = false; if(!pop || pop.hidden) open(el !== inp); });
    el.addEventListener("blur", function(){ setTimeout(function(){ if(el.isConnected) st.foc = false; }, 0); });
    el.addEventListener("input", function(){ st.q = el.value; st.sel = -1; if(!pop || pop.hidden) open(el !== inp); else paint(); });
    el.addEventListener("click", function(){ if(!pop || pop.hidden) open(el !== inp); });
    el.addEventListener("keydown", function(e){
      if(e.isComposing) return;
      var n = st.R.length;
      if(e.key === "ArrowDown"){ e.preventDefault(); if(!pop || pop.hidden){ open(el !== inp); return; } st.sel = n ? (st.sel + 1) % n : -1; st.hov = -1; show(); }
      else if(e.key === "ArrowUp"){ e.preventDefault(); st.sel = n ? (st.sel <= 0 ? n - 1 : st.sel - 1) : -1; st.hov = -1; show(); }
      else if(e.key === "Enter"){ e.preventDefault(); var i = st.sel >= 0 ? st.sel : (n === 1 ? 0 : -1); if(i >= 0) copyRow(i); }
      else if(e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); if(el.value){ el.value = ""; st.q = ""; st.sel = -1; paint(); } else { close(); el.blur(); } }
    });
  }
  function mkBox(){
    box = document.createElement("div"); box.className = "sbCtf"; box.setAttribute("data-ttk", "Alt+C");
    box.innerHTML = '<span class="pki">' + ic("phone", 18) + '</span><input type="search" placeholder="연락처 찾기" aria-label="연락처 찾기 (Alt+C)" title="학생·보호자·교직원·내선 번호 찾기 (Alt+C)" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="sbCtfP" aria-autocomplete="list">';
    inp = box.querySelector("input"); bind(inp);
  }
  /* 왼쪽 칸 쪽지 자리는 자주 다시 그려지므로, 같은 칸(적던 글·커서 그대로)을 새 자리에 다시 끼움 */
  function mount(){
    var slot = document.querySelector("#sbRail [data-ctslot]"); if(!slot) return;
    if(!box) mkBox();
    if(box.parentNode === slot) return;
    var pos = inp.selectionStart; slot.appendChild(box);
    if(st.foc && !st.own && pop && !pop.hidden){ inp.focus(); try{ inp.setSelectionRange(pos, pos); }catch(e){} }
    place();
  }

  document.addEventListener("pointerdown", function(e){
    if(!pop || pop.hidden) return; var t = e.target;
    if(pop.contains(t) || (box && box.contains(t))) return;
    close();
  }, true);
  document.addEventListener("focusin", function(e){ if(pop && !pop.hidden && !pop.contains(e.target) && !(box && box.contains(e.target))) close(); });
  window.addEventListener("resize", function(){ place(); });
  document.addEventListener("keydown", function(e){
    if(!(e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.code === "KeyC") || e.defaultPrevented) return;
    e.preventDefault();
    mount();
    if(anchorOk()){ inp.focus(); inp.select(); if(!pop || pop.hidden) open(false); }
    else open(true);
  });

  window.TT_RAILCT = {mount: mount, open: function(){ if(anchorOk()) inp.focus(); else open(true); }, close: close};
  mount();
})();
