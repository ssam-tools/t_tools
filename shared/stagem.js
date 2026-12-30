/* 쌤 노트 v2.169 · 📱 휴대폰 '지금' 화면의 판 두 개 — 📞 연락처 · 🎛 리모컨 (PLAN_모바일시간별)
   - 📞 연락처: 모든 시간에 같은 자리. 우리 반(학생·보호자) · 교직원 · ★ 자주. 번호는 이 기기 안에서만 열고, 전화·문자는 기기 기본 앱으로 넘깁니다.
     열기: 👆 지문·기기 잠금(켜 둔 경우) 또는 문구 하나로 한 번에. 열어 둔 상태는 메모리에만 있고 설정(ttct_keep, 기기 안)에 따라 자동으로 잠깁니다.
       · 전화·문자 앱에 갔다 와도 10분 안이면 그대로(휴대폰 기본 켬) · 오늘 일과 동안 열어 두기(스위치, 종례 뒤 자동 잠김)
   - 🎛 리모컨: 수업 리모컨 화면(apps/remote)을 올라오는 판 안에 그대로 띄움(자료는 따로 만들지 않음).
   - 학생 이름·번호는 이 판 밖으로 보내지 않습니다. 교실 기기·학생 화면에서는 아무것도 하지 않습니다. */
(function(){
  "use strict";
  if(!window.TT || window.TT_STAGEM || TT.classroom || window.TT_STUDENT) return;
  var BASE = TT.BASE || "./", ART = window.TT_SBART, sh = null, st = {q: "", f: "", no: ""}, ld = null;
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function ic(n, s){ return ART && ART.icon ? ART.icon(n, s || 18) : ""; }
  function digits(v){ return String(v || "").replace(/\D/g, ""); }
  function pad(n){ return (n < 10 ? "0" : "") + n; }

  /* 연락처 코드는 처음 쓸 때 한 번만 받음 (첫 화면을 무겁게 하지 않으려고) */
  function js(src){ return new Promise(function(ok, no){ var s = document.createElement("script"); s.src = BASE + src + "?v=" + TT.VERSION; s.onload = ok; s.onerror = function(){ no(new Error(src)); }; document.head.appendChild(s); }); }
  function need(){
    if(ld) return ld;
    ld = (window.TT_ADMIN ? Promise.resolve() : js("shared/admin.js")).then(function(){ return window.TT_SAFE ? 0 : js("shared/safe.js"); }).then(function(){ return window.TT_CLS ? 0 : js("shared/clsbook.js"); });
    ld.catch(function(){ ld = null; });
    return ld;
  }

  /* ── 열어 두기 설정 (기기 안, 백업 밖) ── */
  function keepGet(){ var k = null; try{ k = JSON.parse(localStorage.getItem("ttct_keep") || "null"); }catch(e){} k = k || {}; return {c: k.c !== 0, d: +k.d || 0}; }
  function keepSet(o){ try{ localStorage.setItem("ttct_keep", JSON.stringify(o)); }catch(e){} }
  function closeMin(){ var w = new Date().getDay(), o = ((TT.store.get("tt_ui_v1", null) || {}).home || {}).close || {}, D = {1: "15:10", 2: "16:05", 3: "15:10", 4: "16:05", 5: "15:10"}, t = String(o[w] || D[w] || "15:10").split(":"); return (+t[0]) * 60 + (+t[1]); }
  function dayUntil(){ var d = new Date(), u = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, closeMin() + 30).getTime(); return u > Date.now() + 5 * 60000 ? u : Date.now() + 2 * 3600000; }
  function keepOn(){ var k = keepGet(); return k.d > Date.now(); }

  /* ── 판 ── */
  function sheet(title, body, cls){
    if(!sh){
      sh = document.createElement("dialog"); sh.className = "mobSh stmx"; sh.setAttribute("aria-label", "판");
      sh.addEventListener("click", function(e){ if(e.target === sh || (e.target.closest && e.target.closest("[data-mx]"))) sh.close(); });
      sh.addEventListener("close", function(){ sh.innerHTML = ""; sh.className = "mobSh stmx"; if(sh.__iv){ clearInterval(sh.__iv); sh.__iv = 0; } });
      document.body.appendChild(sh);
    }
    sh.className = "mobSh stmx" + (cls ? " " + cls : "");
    sh.innerHTML = '<div class="shHd"><b>' + title + '</b><button type="button" data-mx aria-label="닫기">✕</button></div><div class="shBd">' + body + "</div>";
    if(!sh.open) sh.showModal();
    return sh.querySelector(".shBd");
  }

  /* ── 📞 연락처 ── */
  function pins(){ try{ var o = JSON.parse(localStorage.getItem("ttct_pin_v1") || "{}"); return {star: o.star || [], rec: o.rec || []}; }catch(e){ return {star: [], rec: []}; } }
  function pinSave(o){ try{ localStorage.setItem("ttct_pin_v1", JSON.stringify(o)); }catch(e){} }
  function extOk(){ try{ return Date.now() - (+sessionStorage.getItem("sbExtOk") || 0) < 5 * 60000; }catch(e){ return false; } }
  function rows(){
    var q = st.q.trim(), dq = digits(q), num = /^[\d\s\-]+$/.test(q) && dq.length >= 4, R = [], lk = [], ql = q.toLowerCase();
    var cr = window.TT_CLS ? TT_CLS.rows(st.no ? "" : q) : null;
    if(cr){ cr.forEach(function(x){ if(st.no && String(x.no) !== String(st.no)) return; R.push({src: "class", id: x.id, star: !!x.star, no: parseInt(x.no, 10) || 0, grp: "우리 반", name: (x.no ? x.no + "번 " : "") + x.name, sub: x.role, call: true}); }); }
    else lk.push("class");
    var sd = window.TT_SAFE ? TT_SAFE.data() : null;
    if(sd){ sd.ppl.forEach(function(x){ var can = x.ok && x.phone, h = [x.name, x.dept].join(" ").toLowerCase();
      if(st.no) return; if(q && !(num ? can && digits(x.phone).slice(-dq.length) === dq : h.indexOf(ql) >= 0)) return;
      R.push({src: "staff", id: String(x.id), grp: "교직원", name: x.name || "", sub: can ? x.dept || "" : [x.dept, "쿨메신저로 연락"].filter(Boolean).join(" · "), call: !!can}); }); }
    else lk.push("staff");
    if(extOk() && window.TT_LIBD && TT_LIBD.extCached){ TT_LIBD.extCached().forEach(function(x, i){ if(st.no) return; if(q && [x.t, x.n, x.d, x.m].join(" ").toLowerCase().indexOf(ql) < 0) return;
      R.push({src: "ext", id: String(i), grp: "내선", name: x.n || "", sub: [x.d, x.m, x.t].filter(Boolean).join(" · "), call: digits(x.t).length >= 8}); }); }
    var P = pins(); R.forEach(function(x){ x.key = x.src === "class" ? "" : x.src + "|" + x.name; x.star = x.src === "class" ? !!x.star : !!x.key && P.star.indexOf(x.key) >= 0; x.rec = x.key ? P.rec.indexOf(x.key) : -1; });
    R.sort(function(a, b){ return (b.star ? 1 : 0) - (a.star ? 1 : 0) || (a.src === "class" ? -1 : 0) - (b.src === "class" ? -1 : 0) || (a.src === "class" && b.src === "class" ? (a.no || 1e9) - (b.no || 1e9) : 0) || a.name.localeCompare(b.name, "ko"); });
    return {R: R, lk: lk};
  }
  function toggles(){
    var k = keepGet(), d = keepOn();
    return '<div class="stmxT"><label class="stmxSw"><span><b>오늘 일과 동안 열어 두기</b><small>조회부터 종례 뒤까지 비밀번호를 다시 묻지 않아요 · 다른 앱에 10분 넘게 가 있으면 잠겨요</small></span><input type="checkbox" role="switch" data-k="d"' + (d ? " checked" : "") + "></label>"
      + '<label class="stmxSw"><span><b>전화·문자 앱에 갔다 와도 유지</b><small>10분 안에 돌아오면 그대로 열려 있어요</small></span><input type="checkbox" role="switch" data-k="c"' + (k.c ? " checked" : "") + "></label></div>";
  }
  function drawContacts(){
    if(!sh || !sh.open || !sh.classList.contains("stmxC")) return;
    var bd = sh.querySelector(".shBd"), A = rows(), cls = !!(window.TT_CLS && TT_CLS.isOpen()), sf = !!(window.TT_SAFE && TT_SAFE.data());
    var h = "";
    if(!cls && !sf){
      var wa = window.TT_CLS && TT_CLS.waInfo && TT_CLS.waInfo();
      h += '<div class="stmxLock">' + (wa ? '<button type="button" class="stmxBig" data-ca="fp">' + ic("fp", 24) + " 지문으로 열기</button><p>지문·화면 잠금으로 한 번에 열어요</p>"
        : '<p class="stmxP">' + ic("unlock", 18) + " 연락처가 잠겨 있어요</p>")
        + '<form class="stmxF" data-ca="pw" autocomplete="off"><input type="password" name="pw" placeholder="' + (wa ? "지문이 안 될 때: " : "") + '문구 하나로 한 번에 열기" aria-label="연락처 문구" autocomplete="off"><button type="submit">열기</button></form><span class="stmxE" role="alert"></span>'
        + (!wa && window.TT_CLS && TT_CLS.exists() ? '<p class="stmxH">지문으로 열려면 PC·휴대폰 <a href="' + esc(BASE + "apps/school/?tab=ext") + '">연락처 화면</a>의 설정에서 한 번 켜 주세요.</p>' : "")
        + (window.TT_CLS && !TT_CLS.exists() && !(window.TT_SAFE && TT_SAFE.status && TT_SAFE.status().exists) ? '<p class="stmxH">아직 연락처가 없어요. <a href="' + esc(BASE + "apps/school/?tab=ext") + '">연락처 화면</a>에서 먼저 만들어 주세요.</p>' : "") + "</div>";
    }else{
      var left = keepOn() ? "종례 뒤 자동 잠김" : "쓰지 않으면 곧 잠김";
      h += '<div class="stmxOpen">' + ic("unlock", 18) + "<span>열려 있어요 · " + left + '</span><button type="button" data-ca="lock">지금 잠그기</button></div>';
      h += '<input type="search" class="stmxQ" placeholder="이름 · 번호 · 뒷번호 4자리" aria-label="연락처 찾기" autocomplete="off" value="' + esc(st.q) + '">';
      if(st.no) h += '<div class="stmxNo"><b>' + esc(st.no) + '번 학생·보호자</b><button type="button" data-ca="clrno">전체 보기</button></div>';
      else h += '<div class="stmxCh" role="group">' + [["", "전체"], ["class", "우리 반"], ["staff", "교직원"], ["star", "★ 자주"]].map(function(f){ return '<button type="button" data-cf="' + f[0] + '" aria-pressed="' + (st.f === f[0]) + '">' + f[1] + "</button>"; }).join("") + "</div>";
      var R = A.R.filter(function(x){ return !st.f || (st.f === "star" ? x.star : x.src === st.f); });
      if(st.f === "star") R.sort(function(a, b){ return 0; });
      h += '<div class="stmxL">' + (R.length ? R.map(function(x, i){
        return '<div class="stmxR" data-i="' + i + '" data-src="' + x.src + '" data-id="' + esc(x.id) + '"' + (x.key ? ' data-key="' + esc(x.key) + '"' : "") + ">"
          + (x.key || x.src === "class" ? '<button type="button" class="stmxS' + (x.star ? " on" : "") + '" data-ca="star" aria-label="' + esc(x.name) + ' 자주 연락' + '" aria-pressed="' + x.star + '">' + ic("star", 16) + "</button>" : "")
          + '<span class="n"><b>' + esc(x.name) + "</b><small>" + esc(x.sub) + "</small></span>"
          + (x.call ? '<button type="button" class="a t" data-ca="tel" aria-label="' + esc(x.name) + ' 전화">' + ic("phone", 20) + '</button><button type="button" class="a" data-ca="sms" aria-label="' + esc(x.name) + ' 문자">' + ic("mail", 20) + "</button>" : "") + "</div>";
      }).join("") : '<p class="stmxN">' + (st.q || st.no ? "찾는 사람이 없어요." : "열린 목록이 아직 없어요.") + "</p>") + "</div>";
      var lk = A.lk.map(function(k){ return k === "class" ? "우리 반" : "교직원"; });
      if(lk.length || !extOk()) h += '<p class="stmxH">' + (lk.length ? ic("lock", 13) + " " + lk.join("·") + "은 아직 잠겨 있어요 (위 문구로 열어요). " : "") + (extOk() ? "" : '내선·대표번호는 <a href="' + esc(BASE + "apps/school/?tab=ext&sub=ext") + '">연락처 화면</a>에서 열어요.') + "</p>";
      if(lk.length) h += '<form class="stmxF" data-ca="pw" autocomplete="off"><input type="password" name="pw" placeholder="문구 하나로 ' + lk.join("·") + ' 열기" autocomplete="off"><button type="submit">열기</button></form><span class="stmxE" role="alert"></span>';
    }
    h += toggles();
    var qi = bd.querySelector(".stmxQ"), foc = qi && document.activeElement === qi, pos = foc ? qi.selectionStart : 0, sc = bd.scrollTop;
    bd.innerHTML = h; bd.scrollTop = sc;
    if(foc){ var q2 = bd.querySelector(".stmxQ"); if(q2){ q2.focus(); try{ q2.setSelectionRange(pos, pos); }catch(e){} } }
  }
  function openedOk(){ if(window.TT_CLS) TT_CLS.touch && TT_CLS.touch(); drawContacts(); }
  function tryPw(v, E){
    if(!v) return; if(E) E.textContent = "여는 중…";
    Promise.all([window.TT_CLS ? TT_CLS.tryOpen(v) : 0, window.TT_SAFE && !TT_SAFE.data() ? TT_SAFE.open(v, false).then(function(){ return true; }, function(){ return false; }) : 0]).then(function(r){
      if(!r[0] && !r[1]){ if(E) E.textContent = "문구가 맞지 않아요."; return; }
      drawContacts();
    });
  }
  function dial(a, kind){ var n = digits(a); if(n.length < 8) return; var l = document.createElement("a"); l.href = (kind === "sms" ? "sms:" : "tel:") + n; document.body.appendChild(l); l.click(); l.remove(); }
  function onContacts(e){
    var t = e.target, ca = t.closest && t.closest("[data-ca]");
    if(t.closest && t.closest("[data-cf]")){ st.f = t.closest("[data-cf]").getAttribute("data-cf"); drawContacts(); return; }
    if(!ca) return; var a = ca.getAttribute("data-ca");
    if(a === "pw") return;
    if(a === "fp"){ var E = sh.querySelector(".stmxE"), b0 = ca; b0.disabled = true; if(E) E.textContent = "기기 확인 중…";
      TT_CLS.waOpen().then(function(){ drawContacts(); }, function(er){ b0.disabled = false; var m = String(er && er.message || ""); if(E) E.textContent = /PASS|WA/.test(m) ? "지문으로 열지 못했어요. 문구를 넣어 주세요." : "기기 확인을 하지 못했어요. 문구를 넣어 주세요."; }); return; }
    if(a === "lock"){ if(window.TT_CLS) TT_CLS.lock && TT_CLS.lock(); if(window.TT_SAFE) TT_SAFE.close(); drawContacts(); return; }
    if(a === "clrno"){ st.no = ""; drawContacts(); return; }
    var row = ca.closest(".stmxR"); if(!row) return;
    var src = row.getAttribute("data-src"), id = row.getAttribute("data-id"), key = row.getAttribute("data-key");
    if(a === "star" && src === "class"){ if(window.TT_CLS) TT_CLS.starToggle(id); drawContacts(); return; }
    if(a === "star"){ var o = pins(), i = o.star.indexOf(key); if(i >= 0) o.star.splice(i, 1); else o.star.push(key); pinSave(o); drawContacts(); return; }
    if(a === "tel" || a === "sms"){
      if(key){ var o2 = pins(); o2.rec = [key].concat(o2.rec.filter(function(z){ return z !== key; })).slice(0, 8); pinSave(o2); }
      if(src === "class"){ TT_CLS.act(id, a); return; }
      if(src === "staff"){ var d = TT_SAFE.data(), x = d && d.ppl.filter(function(y){ return String(y.id) === id; })[0]; if(x && x.ok) dial(x.phone, a); TT_SAFE.touch(); return; }
      var L = window.TT_LIBD ? TT_LIBD.extCached() : [], y2 = L[+id]; if(y2) dial(y2.t, a);
    }
  }
  function contacts(o){
    o = o || {}; st.no = o.no ? String(o.no) : ""; st.q = ""; st.f = "";
    sheet("연락처", '<p class="stmxP">불러오는 중…</p>', "stmxC");
    sh.onclick = function(e){ if(e.target === sh || (e.target.closest && e.target.closest("[data-mx]"))){ sh.close(); return; } onContacts(e); };
    sh.oninput = function(e){ if(e.target.classList.contains("stmxQ") && !e.isComposing){ st.q = e.target.value; drawContacts(); } };
    sh.addEventListener("compositionend", function(e){ if(e.target.classList && e.target.classList.contains("stmxQ")){ st.q = e.target.value; drawContacts(); } });
    sh.onsubmit = function(e){ var f = e.target.closest && e.target.closest("form[data-ca='pw']"); if(!f) return; e.preventDefault(); tryPw(f.pw.value, sh.querySelector(".stmxE")); f.pw.value = ""; };
    sh.onchange = function(e){ var c = e.target; if(c.matches && c.matches(".stmxT input[data-k]")){ var k = keepGet(); if(c.getAttribute("data-k") === "d") k.d = c.checked ? dayUntil() : 0; else k.c = c.checked; keepSet(k);
      if(window.TT_CLS && TT_CLS.isOpen()) TT_CLS.touch && TT_CLS.touch(); if(window.TT_SAFE && TT_SAFE.data()) TT_SAFE.touch(); drawContacts(); } };
    need().then(function(){
      if(window.TT_CLS && !sh.__on){ sh.__on = 1; TT_CLS.on(function(){ drawContacts(); }); }
      drawContacts();
      var wa = window.TT_CLS && TT_CLS.waInfo && TT_CLS.waInfo();
      if(wa && !(TT_CLS.isOpen() || (window.TT_SAFE && TT_SAFE.data())) && o.auto !== false){ var b = sh.querySelector('[data-ca="fp"]'); if(b) b.focus(); }
    }, function(){ sheet("연락처", '<p class="stmxN">연락처를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p>', "stmxC"); });
  }

  /* ── 🎛 리모컨 ── */
  function remote(){
    sheet(ic("remote", 18) + " 리모컨", '<iframe class="stmxFr" src="' + esc(BASE + "apps/remote/") + '" title="수업 리모컨"></iframe><p class="stmxH">내려 밀거나 ✕를 누르면 닫혀요. 기록 화면은 그대로 있어요.</p>', "stmxRm");
    sh.onclick = function(e){ if(e.target === sh || (e.target.closest && e.target.closest("[data-mx]"))) sh.close(); };
    sh.oninput = sh.onsubmit = sh.onchange = null;
  }

  /* ── QR 읽기 (이 기기 카메라 · 영상은 어디로도 보내지 않음, 브라우저가 QR을 지원할 때만) ── */
  function qrOk(){ return !!(window.BarcodeDetector && navigator.mediaDevices && navigator.mediaDevices.getUserMedia); }
  function qr(){
    var stream = null, stop = false, got = false;
    sheet(ic("camera", 18) + " QR 읽기", '<video class="stmxVid" playsinline muted></video><p class="stmxH" id="stmxQm">QR을 네모 안에 비춰 주세요. 영상은 이 기기 안에서만 써요.</p><div class="stmxQr" id="stmxQr"></div>', "stmxC");
    function done(){ stop = true; if(stream) stream.getTracks().forEach(function(t){ t.stop(); }); }
    var oc = sh.onclick; sh.onclick = function(e){ if(e.target === sh || (e.target.closest && e.target.closest("[data-mx]"))) { done(); sh.close(); } };
    sh.addEventListener("close", done, {once: true});
    var v = sh.querySelector("video"), m = sh.querySelector("#stmxQm"), out = sh.querySelector("#stmxQr");
    navigator.mediaDevices.getUserMedia({video: {facingMode: "environment"}}).then(function(s){
      if(stop){ s.getTracks().forEach(function(t){ t.stop(); }); return; }
      stream = s; v.srcObject = s; v.play();
      var det = new BarcodeDetector({formats: ["qr_code"]});
      (function loop(){ if(stop || got) return;
        det.detect(v).then(function(r){
          if(r && r.length && r[0].rawValue){ got = true; var t = String(r[0].rawValue), link = /^https?:\/\//i.test(t);
            m.textContent = "읽었어요.";
            out.innerHTML = '<p class="stmxQt">' + esc(t) + "</p>" + (link ? '<a class="btn primary" href="' + esc(t) + '" target="_blank" rel="noopener">링크 열기</a> ' : "") + '<button type="button" class="btn" data-qr="copy">복사</button> <button type="button" class="btn" data-qr="again">다시 읽기</button>';
            out.onclick = function(ev){ var b = ev.target.closest("[data-qr]"); if(!b) return;
              if(b.getAttribute("data-qr") === "copy"){ try{ navigator.clipboard.writeText(t); b.textContent = "복사했어요"; }catch(x){} }
              else { got = false; out.innerHTML = ""; m.textContent = "QR을 네모 안에 비춰 주세요."; loop(); } };
          } else setTimeout(loop, 250);
        }, function(){ setTimeout(loop, 400); });
      })();
    }, function(){ m.textContent = "카메라를 쓸 수 없어요. 브라우저의 카메라 허용을 확인해 주세요."; });
  }

  window.TT_STAGEM = {contacts: contacts, remote: remote, keepOn: keepOn, qr: qr, qrOk: qrOk};
})();
