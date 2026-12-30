/* 쌤 노트 · 상담 예약 (apps/sguide '예약' 칸, v2.236 · PLAN_상담예약)
   SGBOOK.mount(el, api)   api = {cls, home, students, cs(), csDlg(id, pre, after), stuOf(no), esc, toast, ymd}
   · 서버(board/Booking.gs)에는 번호·시간 칸·주제 칩·상태만. 이름은 이 기기 명렬표에서만 짝지음.
   · 이 기기 보관 "tt_book_v1": {b:{학급id:{id,key,title,code,N,slots,topics,line,closed,at}}, rows:{학급id:{"번호|시간":{t,s,tp,st,line}}}, done:{학급id:{"번호|시간":상담일지id | "miss"}}}
     rows 는 서버에서 받아 둔 사본 — 서버는 상담 다음 날 지워도 일지를 쓸 때까지 여기엔 남음(번호·시간·주제·상태뿐).
   · 일지 연결: [일지 쓰기] → 상담 쓰기 창이 학생·날짜·주제가 채워진 채 열림, 저장하면 done 에 일지 id 를 적음(일지 형식은 그대로). */
(function(){
  "use strict";
  var KEY = "tt_book_v1", GO = "tt_golink_v1", TOPICS = [["학습", "공부·성적"], ["생활", "학교생활"], ["교우", "친구 관계"], ["진로", "진로·진학"], ["기타", "그냥 이야기하고 싶어요"]];
  var PRESET = ["12:40", "12:55", "15:40", "15:55", "16:10"], DOW = "일월화수목금토";
  var S = null, A = null, el = null, SD = null, timer = null, msgT = "";
  function store(){ if(!S){ S = TT.store.get(KEY, null) || {}; S.b = S.b || {}; S.rows = S.rows || {}; S.done = S.done || {}; } return S; }
  function save(){ TT.store.set(KEY, S); }
  function B(){ return TT.store.get("tt_board_v1", null) || {}; }
  function pad(n){ return ("0" + n).slice(-2); }
  function dstr(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function dlab(s){ var d = new Date(s.slice(0, 10) + "T12:00:00"); return (+s.slice(5, 7)) + "/" + (+s.slice(8, 10)) + "(" + DOW.charAt(d.getDay()) + ")"; }
  function tlab(k){ var f = TOPICS.filter(function(t){ return t[0] === k; })[0]; return f ? f[1] : k; }
  function post(o){
    var b = B(); if(!b.url || !b.pw) return Promise.reject(new Error("NOBOARD"));
    return fetch(b.url, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify(Object.assign({pw: b.pw}, o))})
      .then(function(r){ return r.json(); }).then(function(r){ if(!r || !r.ok) throw new Error((r && r.error) || "오류"); return r; });
  }
  function err(e){ var s = String(e && e.message || e); return s === "AUTH" ? "업무판 비밀번호가 맞지 않아요." : s === "NOBOARD" ? "먼저 설정에서 학교 업무판을 연결해 주세요." : /지원하지 않는 요청|알 수 없는 상담/.test(s) ? "업무판 서버에 상담 예약이 아직 없어요 (관리자: BOARD_SETUP.md의 '상담 예약' 순서대로 Booking 파일을 붙이고 새 버전으로 배포)." : s; }
  function root(){ return new URL("../../", location.href).href; }
  function prefix(){
    var b = B(), Sc = window.TT_GO_SCHOOLS || {}, k = Object.keys(Sc).filter(function(x){ return Sc[x] === b.url; })[0];
    if(k !== undefined) return root() + "g/?" + (k ? k + "/" : "");
    return root() + "g/?b=" + ((/\/s\/([A-Za-z0-9_-]+)\/exec/.exec(b.url || "") || [])[1] || "") + "&c=";
  }
  function schoolPart(){
    var b = B(), Sc = window.TT_GO_SCHOOLS || {}, k = Object.keys(Sc).filter(function(x){ return Sc[x] === b.url; })[0];
    return k !== undefined ? "k=" + encodeURIComponent(k) : "b=" + ((/\/s\/([A-Za-z0-9_-]+)\/exec/.exec(b.url || "") || [])[1] || "");
  }
  function makeShort(url, title){
    var by = ((TT.school && TT.school.load && TT.school.load()) || {}).teacher || "";
    return post({action: "gonew", url: url, code: "", title: title, by: by}).then(function(r){
      var ME = TT.store.get(GO, null) || {}; if(!ME.mine || typeof ME.mine !== "object") ME.mine = {}; ME.mine[r.code.toLowerCase()] = r.tok; TT.store.set(GO, ME); return r.code; });
  }
  function cur(){ return store().b[A.cls.id] || null; }
  function rowsOf(){ var s = store(); return s.rows[A.cls.id] = s.rows[A.cls.id] || {}; }
  function doneOf(){ var s = store(); return s.done[A.cls.id] = s.done[A.cls.id] || {}; }
  function rkey(r){ return r.t + "|" + r.s; }
  function stop(){ clearInterval(timer); timer = null; }

  function mount(host, api){ el = host; A = api; store(); stop(); var b = cur(); if(b){ view(); sync(); } else { SD = SD || fresh(); form(); } }

  /* ── 만들기 ── */
  function fresh(){
    var days = [], d = new Date(); d.setDate(d.getDate() + 1);
    while(days.length < 14){ if(d.getDay() > 0 && d.getDay() < 6) days.push(dstr(d)); d.setDate(d.getDate() + 1); }
    return {days: days, on: [], times: ["12:40", "12:55", "15:40", "15:55"], extra: [], topics: TOPICS.map(function(t){ return t[0]; }), line: false};
  }
  function chip(label, on, attr){ return '<button type="button" class="bkg-c" ' + attr + ' aria-pressed="' + on + '">' + A.esc(label) + "</button>"; }
  function form(){
    stop(); var esc = A.esc, allT = PRESET.concat(SD.extra).filter(function(t, i, a){ return a.indexOf(t) === i; }).sort();
    el.innerHTML = '<div class="bkg-grid"><section class="bkg-box"><h2>상담 시간 열기 · ' + esc(A.cls.name) + '</h2>'
      + '<label>날짜 <span class="note">(눌러서 켜고 끄기)</span></label><div class="bkg-chips">' + SD.days.map(function(d){ return chip(dlab(d), SD.on.indexOf(d) >= 0, 'data-d="' + d + '"'); }).join("") + "</div>"
      + '<label>시간 <span class="note">(한 칸에 한 명)</span></label><div class="bkg-chips">' + allT.map(function(t){ return chip(t, SD.times.indexOf(t) >= 0, 'data-t="' + t + '"'); }).join("")
      + '<input type="time" id="bkgTm" aria-label="시간 더하기" class="bkg-tm"><button type="button" class="btn" id="bkgAdd">더하기</button></div>'
      + '<div class="note">시간표에서 수업이 없는 시간을 골라 주세요. 수업·회의가 있는 시간은 자동으로 막지 않아요.</div></section>'
      + '<section class="bkg-box"><h2>학생이 고를 수 있는 이야기</h2><div class="bkg-chips">' + TOPICS.map(function(t){ return chip(t[1], SD.topics.indexOf(t[0]) >= 0, 'data-p="' + t[0] + '"'); }).join("") + "</div>"
      + '<label class="bkg-ck"><input type="checkbox" id="bkgLn"' + (SD.line ? " checked" : "") + '> 한 줄 글도 받기 (20자까지, 기본은 끔)</label>'
      + '<div class="note">신청은 예약 시간 전날 17:00에 닫혀요. 한 학생은 한 번에 한 시간만 신청해요.</div>'
      + '<div class="bkg-warn">서버에는 번호·시간·고른 주제만 잠시 보관되고, 상담한 다음 날 지워져요. 이름과 상담 내용은 가지 않아요.</div>'
      + '<div class="err" id="bkgErr"></div><div class="row" style="justify-content:flex-end"><button class="btn primary" type="button" id="bkgMk">상담 시간 열고 QR 만들기</button></div></section></div>';
    var q = function(s){ return el.querySelectorAll(s); };
    q("[data-d]").forEach(function(b){ b.onclick = function(){ var d = b.dataset.d, i = SD.on.indexOf(d); if(i >= 0) SD.on.splice(i, 1); else SD.on.push(d); form(); }; });
    q("[data-t]").forEach(function(b){ b.onclick = function(){ var t = b.dataset.t, i = SD.times.indexOf(t); if(i >= 0) SD.times.splice(i, 1); else SD.times.push(t); form(); }; });
    q("[data-p]").forEach(function(b){ b.onclick = function(){ var t = b.dataset.p, i = SD.topics.indexOf(t); if(i >= 0) SD.topics.splice(i, 1); else SD.topics.push(t); form(); }; });
    el.querySelector("#bkgLn").onchange = function(){ SD.line = this.checked; };
    el.querySelector("#bkgAdd").onclick = function(){ var v = el.querySelector("#bkgTm").value; if(!/^\d{2}:\d{2}$/.test(v)) return; if(SD.extra.indexOf(v) < 0 && PRESET.indexOf(v) < 0) SD.extra.push(v); if(SD.times.indexOf(v) < 0) SD.times.push(v); form(); };
    el.querySelector("#bkgMk").onclick = make;
  }
  function make(){
    var e = el.querySelector("#bkgErr"), b = el.querySelector("#bkgMk"); e.textContent = "";
    var days = SD.days.filter(function(d){ return SD.on.indexOf(d) >= 0; }), times = SD.times.slice().sort(), slots = [];
    if(!days.length || !times.length){ e.textContent = "날짜와 시간을 하나 이상 골라 주세요."; return; }
    days.forEach(function(d){ times.forEach(function(t){ slots.push(d + " " + t); }); });
    if(slots.length > 120){ e.textContent = "시간 칸이 너무 많아요 (120칸까지)."; return; }
    var N = Math.max.apply(null, A.students.map(function(s){ return +s.no; }).concat([A.students.length]));
    b.disabled = true; b.textContent = "만드는 중…";
    post({action: "book", op: "new", title: A.cls.name + " 상담 신청", slots: slots, N: N, topics: SD.topics, line: SD.line}).then(function(r){
      var target = root() + "p/?" + schoolPart() + "&i=" + r.id + "&v=3";
      return makeShort(target, "[상담] " + A.cls.name).then(function(code){
        store().b[A.cls.id] = {id: r.id, key: r.key, title: A.cls.name + " 상담 신청", code: code, N: N, slots: slots, topics: SD.topics.slice(), line: SD.line, closed: false, at: Date.now()};
        save(); SD = null; view(); showQR(); sync();
      });
    }).catch(function(x){ e.textContent = err(x); b.disabled = false; b.textContent = "상담 시간 열고 QR 만들기"; });
  }

  /* ── 관리 ── */
  function sync(quiet){
    var b = cur(); if(!b) return Promise.resolve();
    return post({action: "book", op: "list", id: b.id, key: b.key}).then(function(r){
      var L = rowsOf(), seen = {}, today = A.ymd();
      r.rows.forEach(function(x){
        seen[rkey(x)] = 1; Object.keys(L).forEach(function(k){ if(L[k].t === x.t && k !== rkey(x) && L[k].s.slice(0, 10) >= today && !doneOf()[k]) delete L[k]; });   // 학생이 시간을 바꿈
        L[rkey(x)] = {t: x.t, s: x.s, tp: x.tp, st: x.st, line: x.line};
      });
      Object.keys(L).forEach(function(k){ if(!seen[k] && L[k].s.slice(0, 10) >= today && !doneOf()[k]) delete L[k]; });                                  // 학생이 취소함
      b.closed = !!r.closed; save(); if(document.body.contains(el)) view();
    }).catch(function(x){ if(!quiet){ msgT = err(x); if(document.body.contains(el)) view(); } });
  }
  function nm(no){ var s = A.stuOf(no); return s && s.name ? A.esc(s.name) : ""; }
  function csExists(id){ return A.cs().some(function(c){ return c.id === id; }); }
  function stat(k, r){ var d = doneOf()[k]; if(d === "miss") return "miss"; if(d && csExists(d)) return "done"; return r.st; }
  function view(){
    stop(); var b = cur(), esc = A.esc, today = A.ymd(), L = rowsOf(), keys = Object.keys(L).sort(function(a, c){ return L[a].s < L[c].s ? -1 : L[a].s > L[c].s ? 1 : 0; });
    var up = keys.filter(function(k){ return L[k].s.slice(0, 10) >= today; }), past = keys.filter(function(k){ return L[k].s.slice(0, 10) < today; }).reverse();
    var waitN = up.filter(function(k){ return L[k].st === "wait"; }).length;
    function row(k, isPast){
      var r = L[k], s = stat(k, r), who = r.t + "번 " + nm(r.t), tp = (r.tp || []).map(function(t){ return '<span class="pill">' + esc(tlab(t)) + "</span>"; }).join("");
      var chipH = s === "done" ? '<span class="pill bkg-ok">일지 씀</span>' : s === "miss" ? '<span class="pill">안 왔어요</span>' : s === "ok" ? '<span class="pill bkg-ok">확정</span>' : s === "no" ? '<span class="pill">다른 시간 부탁함</span>' : '<span class="pill bkg-wait">신청</span>';
      var acts = "";
      if(s === "wait") acts += '<button class="btn" data-ok="' + esc(k) + '">확정</button><button class="btn" data-no="' + esc(k) + '">다른 시간 부탁</button>';
      if(s === "ok" || s === "wait" || isPast && s !== "done" && s !== "miss") acts += '<button class="btn' + (s === "ok" || isPast ? " primary" : "") + '" data-cs="' + esc(k) + '">일지 쓰기</button>';
      if(isPast && s !== "done" && s !== "miss") acts += '<button class="btn" data-miss="' + esc(k) + '">안 왔어요</button>';
      if(s === "done" || s === "miss") acts += '<button class="btn" data-undo="' + esc(k) + '">되돌리기</button>';
      return '<div class="it"><div class="w">' + esc(dlab(r.s) + " " + r.s.slice(11, 16)) + "<small>" + esc(who) + '</small></div><div class="t">' + chipH + tp + (r.line ? '<div class="note">“' + esc(r.line) + "”</div>" : "") + '</div><div class="bkg-act">' + acts + "</div></div>";
    }
    var done0 = {}; A.cs().forEach(function(c){ if(c.date >= schoolYearStart()) done0[c.no] = (done0[c.no] || 0) + 1; });
    var never = A.students.filter(function(s){ return !done0[s.no]; }), soon = A.cs().filter(function(c){ return c.next && !c.done && c.next <= addDays(today, 7); }).sort(function(a, c){ return a.next < c.next ? -1 : 1; });
    el.innerHTML = '<div class="row"><b>' + esc(b.title) + '</b><span class="pill">신청 ' + keys.length + "</span>" + (waitN ? '<span class="pill bkg-wait">확인할 신청 ' + waitN + "</span>" : "") + (b.closed ? '<span class="pill">닫음</span>' : "")
      + '<span style="flex:1"></span><button class="btn" id="bkgQr">링크·QR</button><button class="btn" id="bkgSync">새로 받기</button><button class="btn" id="bkgClose">' + (b.closed ? "다시 열기" : "신청 닫기") + '</button><button class="btn" id="bkgDel">이 예약 지우기</button></div>'
      + (msgT ? '<div class="bkg-warn">' + esc(msgT) + "</div>" : "")
      + '<div class="bkg-grid"><div class="list">'
      + '<h3 class="bkg-h">앞으로 상담 <small>' + up.length + "건</small></h3>" + (up.length ? up.map(function(k){ return row(k, false); }).join("") : '<div class="note">아직 신청이 없어요. [링크·QR]을 칠판이나 알림장에 띄워 주세요.</div>')
      + '<h3 class="bkg-h">지난 상담 <small>일지를 쓰면 정리돼요</small></h3>' + (past.length ? past.map(function(k){ return row(k, true); }).join("") : '<div class="note">지난 상담이 없어요.</div>') + "</div>"
      + '<div class="bkg-side"><section class="bkg-box"><h2>올해 아직 못 만난 번호 <small>이 기기의 상담 일지 기준</small></h2>'
      + (never.length ? '<div class="bkg-nums">' + never.map(function(s){ return "<span>" + s.no + "<i>" + esc(s.name) + "</i></span>"; }).join("") + "</div>" : '<div class="note">모든 학생과 한 번 이상 상담했어요.</div>')
      + '<div class="note">번호 옆은 이 기기 명렬표의 이름이에요(서버에는 가지 않아요). 학생에게는 직접 말해 주세요.</div></section>'
      + '<section class="bkg-box"><h2>후속 확인이 다가와요 <small>일주일 안</small></h2>' + (soon.length ? soon.map(function(c){ return '<div class="bkg-fu"><b>' + c.no + "번 " + nm(c.no) + "</b> " + A.esc(A.md(c.next)) + (c.next < today ? ' <span class="pill bkg-wait">지남</span>' : "") + "</div>"; }).join("") : '<div class="note">일지에 후속 확인일을 적으면 여기에 떠요.</div>') + "</section></div></div>"
      + '<p class="note">서버에는 번호·시간·주제·상태만 있고 상담한 다음 날 지워져요. 상담 내용은 상담 일지(이 기기)에만 남아요.</p>';
    var q = function(s){ return el.querySelectorAll(s); };
    el.querySelector("#bkgQr").onclick = showQR;
    el.querySelector("#bkgSync").onclick = function(){ msgT = ""; sync(); A.toast("새로 받았어요"); };
    el.querySelector("#bkgClose").onclick = function(){ post({action: "book", op: "set", id: b.id, key: b.key, close: !b.closed}).then(function(){ b.closed = !b.closed; save(); view(); }).catch(function(x){ A.toast(err(x)); }); };
    el.querySelector("#bkgDel").onclick = function(){ TT.ui.confirm("상담 예약 지우기", "서버의 신청과 링크가 지워져요. 이 기기에 받아 둔 지난 상담 표시도 함께 지워지고, 상담 일지는 그대로 남아요.", "지우기", function(){
      post({action: "book", op: "set", id: b.id, key: b.key, del: true}).catch(function(){}).then(function(){ delete store().b[A.cls.id]; delete store().rows[A.cls.id]; delete store().done[A.cls.id]; save(); mount(el, A); }); }); };
    function act(k, st){ var r = L[k]; post({action: "book", op: "set", id: b.id, key: b.key, acts: [{t: r.t, st: st}]}).then(function(){ r.st = st; save(); view(); }).catch(function(x){ A.toast(err(x)); }); }
    q("[data-ok]").forEach(function(x){ x.onclick = function(){ act(x.dataset.ok, "ok"); }; });
    q("[data-no]").forEach(function(x){ x.onclick = function(){ act(x.dataset.no, "no"); }; });
    q("[data-miss]").forEach(function(x){ x.onclick = function(){ doneOf()[x.dataset.miss] = "miss"; save(); view(); }; });
    q("[data-undo]").forEach(function(x){ x.onclick = function(){ delete doneOf()[x.dataset.undo]; save(); view(); }; });
    q("[data-cs]").forEach(function(x){ x.onclick = function(){
      var k = x.dataset.cs, r = L[k], top = (r.tp || [])[0] || "";
      A.csDlg(null, {no: r.t, date: r.s.slice(0, 10) > today ? today : r.s.slice(0, 10), topic: top, from: dlab(r.s) + " " + r.s.slice(11, 16) + " 예약"}, function(o){ doneOf()[k] = o.id; save(); view(); });
    }; });
    timer = timer || setInterval(function(){ if(!document.body.contains(el)){ stop(); return; } if(!document.hidden) sync(true); }, 60000);
  }
  function schoolYearStart(){ var d = new Date(), y = d.getMonth() < 2 ? d.getFullYear() - 1 : d.getFullYear(); return y + "-03-01"; }
  function addDays(s, n){ var d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return dstr(d); }
  function showQR(){
    var b = cur(); if(!b) return; var u = prefix() + b.code, dl = document.getElementById("dlg"), svg = "";
    try{ svg = TTQR.svg(encodeURI(u), {size: 280}); }catch(e){}
    dl.innerHTML = "<h2>상담 신청 링크</h2>" + '<div style="text-align:center">' + svg + '</div><p class="note" style="text-align:center;word-break:break-all">' + A.esc(u.replace(/^https:\/\//, "")) + "</p>"
      + '<div class="row" style="justify-content:flex-end"><button class="btn" id="bkgCp">주소 복사</button><button class="btn primary" id="bkgOk">닫기</button></div>'
      + '<p class="note">학생은 번호를 눌러 시간을 신청해요. 이름은 묻지 않아요. 칠판이나 알림장에 띄우거나 화면을 보여 주세요.</p>';
    dl.showModal(); document.getElementById("bkgOk").onclick = function(){ dl.close(); };
    document.getElementById("bkgCp").onclick = function(){ try{ navigator.clipboard.writeText(u); A.toast("복사했어요"); }catch(e){ A.toast(u); } };
  }
  window.SGBOOK = {mount: mount, stop: stop};
})();
