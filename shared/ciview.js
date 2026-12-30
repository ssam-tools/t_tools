/* 쌤 노트 · 교과 선생님용 학급 정보 보는 부품 (v2.184) — 링크 화면(apps/ci)과 메뉴 화면(apps/classinfo)이 함께 씁니다.
   · open(blob, k): 담임 기기가 AES-GCM으로 잠근 묶음을 이 기기에서만 풂.   · html(D, tab): [지금|자리|명렬표] 화면 글.
   · derive(pw, cls, date): 링크 없는 자동 연동용 id·열쇠. ★ shared/cboard.js 의 ciDerive 와 같은 식 — 한쪽을 고치면 양쪽을 함께.
   · idle(getD, reload): 5분 만지지 않으면 이름을 가림.   스타일은 apps/ci, apps/classinfo 의 ci… 클래스. */
(function(){
  "use strict";
  var KIND = {A: "결석", L: "지각", E: "조퇴"};
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function ic(n){ return window.TT_SBART ? TT_SBART.icon(n, 20) : ""; }
  function unb64u(s){ s = String(s).replace(/-/g, "+").replace(/_/g, "/"); while(s.length % 4) s += "="; var t = atob(s), u = new Uint8Array(t.length); for(var i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; }
  function b64u(u8){ var t = ""; for(var i = 0; i < u8.length; i++) t += String.fromCharCode(u8[i]); return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function open(blob, k){
    var raw = unb64u(blob);
    return crypto.subtle.importKey("raw", unb64u(k), "AES-GCM", false, ["decrypt"]).then(function(key){ return crypto.subtle.decrypt({name: "AES-GCM", iv: raw.slice(0, 12)}, key, raw.slice(12)); })
      .then(function(pt){ return JSON.parse(new TextDecoder().decode(pt)); });
  }
  function hex(buf){ return Array.prototype.map.call(new Uint8Array(buf), function(b){ return ("0" + b.toString(16)).slice(-2); }).join(""); }
  /* 자동 연동: 같은 학교 공용 비밀번호를 아는 기기만 같은 id·열쇠를 만듦. date = YYYY-MM-DD(하루마다 바뀜), cls = 학년*100+반 */
  function derive(pw, cls, date){
    var enc = new TextEncoder();
    return Promise.all([crypto.subtle.digest("SHA-256", enc.encode("ttci-auto|" + pw + "|" + cls + "|" + date)), crypto.subtle.digest("SHA-256", enc.encode("ttci-key|" + pw + "|" + cls + "|" + date))])
      .then(function(r){ return {id: hex(r[0]).slice(0, 12), k: b64u(new Uint8Array(r[1]))}; });
  }
  /* 지금 교시: 조회 0 · 1~7 · 종례 8 (쉬는 시간은 다음 교시) */
  function periodNow(D){
    var P = D.per || [], d = new Date(), m = d.getHours() * 60 + d.getMinutes(); if(!P.length) return {p: -1, t: ""};
    function mn(t){ var a = t.split(":"); return +a[0] * 60 + +a[1]; }
    if(m < mn(P[0].t)) return {p: 0, t: "조회"};
    for(var i = 0; i < P.length; i++){ var s = mn(P[i].t); if(m < s) return {p: P[i].n, t: "쉬는 시간 · 다음 " + P[i].n + "교시"}; if(m < s + 45) return {p: P[i].n, t: P[i].n + "교시"}; }
    return {p: 8, t: "종례"};
  }
  function when(x){
    if(x.all) return "하루";
    var n = (x.p || []).filter(function(v){ return v >= 1 && v <= 7; });
    if(x.k === "E") return n.length ? n[0] + "교시부터" : "종례만";
    return n.length ? "조회~" + n[n.length - 1] + "교시" : "조회만";
  }
  function absNow(D, p){ if(p < 0) return D.abs || []; return (D.abs || []).filter(function(x){ return x.all || (x.p && x.p.indexOf(p) >= 0); }); }
  function nameOf(D, n){ var s = (D.st || []).filter(function(x){ return x.n === n; })[0]; return s ? s.nm : ""; }
  function html(D, tab){
    var PN = periodNow(D), mins = Math.max(0, Math.round((D.until - Date.now()) / 60000)), old = Math.round((Date.now() - D.at) / 60000);
    var h = '<div class="cih"><h1>' + ic("school") + " " + esc(D.label) + ' 학급 정보</h1><p><span class="cichip">담임이 열어 둠</span>' + (mins >= 60 ? Math.floor(mins / 60) + "시간 " + (mins % 60) + "분" : mins + "분") + " 남음 · 지금 " + esc(PN.t || "") + (old >= 10 ? ' · <span class="cichip y">' + old + "분 전 기준</span>" : "") + "</p></div>"
      + '<div class="seg cisg">' + [["now", "지금"], ["seat", "자리"], ["roll", "명렬표"]].map(function(x){ return '<button type="button" data-t="' + x[0] + '" aria-pressed="' + (tab === x[0]) + '">' + x[1] + "</button>"; }).join("") + "</div>";
    var body = "", ab = absNow(D, PN.p);
    if(tab === "now"){
      body = '<div class="cicd"><h2>' + (PN.p >= 0 ? "이 시간" : "오늘") + ' 자리에 없는 학생 <small><b>없음 ' + ab.length + "명</b> · 현원 " + ((D.st || []).length - ab.length) + " / " + (D.st || []).length + "명</small></h2>"
        + (ab.length ? ab.map(function(x){ return '<div class="ciab"><span class="no">' + x.n + "</span><b>" + esc(nameOf(D, x.n)) + '</b><em><span class="cichip y">' + KIND[x.k] + "</span><br>" + when(x) + "</em></div>"; }).join("") : '<div style="color:var(--sub);font-size:14px;padding:4px 2px">' + (D.ain ? "지금은 모두 자리에 있어요." : "아직 입력된 출결이 없어요(담임이 입력하기 전일 수 있어요).") + "</div>")
        + '<p class="cinote">담임이 입력한 출결만 보여요. 사유(병결·체험학습 등)는 안 보여요. 궁금하면 담임에게 물어 주세요.</p></div>';
    }
    if(tab === "seat" || tab === "now"){
      var Z = D.seat, nos = ab.map(function(x){ return x.n; });
      body += Z && Z.s ? '<div class="cicd"><h2>오늘 자리 <small>빈자리 노랑</small></h2><div class="cimini" style="grid-template-columns:repeat(' + Z.c + ',1fr)">' + Z.s.map(function(n){ return n ? "<div" + (nos.indexOf(n) >= 0 ? ' class="x"' : "") + "><b>" + esc(nameOf(D, n)) + "</b><i>" + n + "번</i></div>" : '<div class="e">&nbsp;</div>'; }).join("") + "</div></div>"
        : '<div class="cicd"><h2>오늘 자리</h2><div style="color:var(--sub);font-size:14px">담임이 자리표를 아직 안 만들었어요.</div></div>';
    }
    if(tab === "roll"){
      body = '<div class="cicd" style="padding:6px"><h2 style="padding:4px 6px 0">명렬표 <small>' + (D.st || []).length + "명 · 역할은 담임이 적은 것만</small></h2>"
        + '<table class="cirt"><thead><tr><th>번호</th><th>이름</th><th>비고</th></tr></thead><tbody>' + (D.st || []).map(function(s){ return "<tr><td>" + s.n + "</td><td>" + esc(s.nm) + '</td><td class="r">' + esc(s.r) + "</td></tr>"; }).join("") + "</tbody></table></div>";
    }
    return h + '<div class="cibd">' + body + '</div><div class="cift">' + ic("eye") + " 이 화면은 저장·캡처·전달하지 마세요. 시간이 지나면 저절로 닫혀요.</div>";
  }
  /* 5분 만지지 않으면 이름을 가림(눌러서 다시 보기) */
  function idle(getD, reload){
    var at = Date.now(), on = false;
    function bump(){ at = Date.now(); }
    ["pointerdown", "keydown", "scroll", "touchstart"].forEach(function(e){ document.addEventListener(e, bump, true); });
    setInterval(function(){
      if(!getD() || on || Date.now() - at < 5 * 60000) return; on = true;
      var d = document.createElement("div"); d.className = "ciidle"; d.innerHTML = '<div style="font-size:38px"><i class=tti data-ic=lock></i></div><b>화면을 가렸어요</b><div style="color:var(--sub);font-size:14px">한참 만지지 않아서 이름을 숨겼어요.</div><button type="button">다시 보기</button>';
      d.querySelector("button").onclick = function(){ d.remove(); on = false; bump(); reload(); }; document.body.appendChild(d);
    }, 15000);
  }
  window.TT_CIVIEW = {open: open, derive: derive, html: html, idle: idle, periodNow: periodNow, esc: esc};
})();
