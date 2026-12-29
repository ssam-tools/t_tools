/* 쌤 노트 · 교실 칠판 — 선생님 기기 쪽 (PLAN_교실화면 1~4단계, v2.82~2.83)
   교실 전자칠판의 '우리 반 화면'에 보낼 것을 만들고 보냅니다. 화면은 shared/croom.js(칠판 쪽)가 그립니다.
   · 반 열쇠: 담임 기기가 만드는 작은 보관함(반 칠판 칸). 칠판 기기는 이 열쇠만 가짐 → 선생님 보관함(기록·상담·금고)은 칠판에서 열 수 없음.
   · 보내는 것은 '표시 허용 목록'뿐: 반 이름·학교 이름·교시 시각·반 시간표(과목·담당 교사)·학사일정(2주)·급식 학교 코드·알림장·긴급 전달.
     학생 이름은 보내지 않습니다. 알림장·긴급 전달 글에 우리 반 학생 이름이 있으면 보내기 전에 번호로 바꿉니다(명단 대조는 이 기기 안에서만).
   · 저장 "tt_cboard_v1" (내 보관함으로 휴대폰·교무실 PC가 함께 씀, 교실 기기로는 가지 않음)
       {v:1, rooms:{"301":{id,k,auth,at}}, notes:{"301":[{id,t,pin,until,at}]}, urg:{"301":{id,t,at,ack,w10}}, dev:{"301":{seen,v}}, phr:[자주 쓰는 문구],
        v2.83 posts:{"301":[{id,t,n,pin,pinU,until,slot,at}]}(게시판 · 쪽 그림은 업무판 드라이브에 잠가서) · old:{"301":[지난 게시물]}
              v2.229 링크 게시물: posts[]에 k:"link", url(https만) — 그림 없음, 칠판 묶음(반 열쇠로 잠금)에 주소만
              stay:{"301":{d,add:[번호],skip:[번호]}} · stayRule:{"301":"today"|"week2"|"off"}(종례 후 남기) · move:{"301":{과목:장소}}(이동 수업) · bell:{"301":true}(수업 5분 전 알림음)
        v2.84 mode:{"301":{k:"off"|"exam",t,at,until}}(화면 끄기·시험 모드, 빠른 길로) · dq:{"301":{off,skip,own:{d,q,ask,c,a,e},rv}}(오늘의 한 문제) · duty:{"301":true}(주번 한 줄)
              알림장 낼 것: notes[].col = {n: 전체, got:[번호]} → 칠판에는 "18/25 냄" 숫자만}
   · 화면: apps/room/ (교실 칠판) · 검색창 칩 [🏫 교실 칠판에]·[📢 칠판 긴급] (shared/pocket.js) · 수업 리모컨 [📢 긴급 전달] */
(function(){
  "use strict";
  if(window.TT_CBOARD || !window.TT || TT.classroom) return;
  var KEY = "tt_cboard_v1", DOW = "일월화수목금토";
  var PHR = ["반장, 학년실로 오세요", "반장, 교무실로 오세요", "○번 학생, 교무실로 오세요", "다음 시간은 운동장으로 모여요", "자리에 앉아 자습하세요", "종례가 조금 늦어요, 기다려 주세요"];
  function J(s){ try{ return JSON.parse(s); }catch(e){ return null; } }
  function pad(n){ return ("0" + n).slice(-2); }
  function ymd(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function addD(d, n){ var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function today(){ return ymd(new Date()); }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function V(){
    if(window.TT_VAULT) return window.TT_VAULT();
    return new Promise(function(res, rej){ var n = 0, t = setInterval(function(){ if(window.TT_VAULT){ clearInterval(t); res(window.TT_VAULT()); } else if(++n > 60){ clearInterval(t); rej(new Error("보관함 화면을 불러오지 못했어요.")); } }, 100); });
  }
  function personal(){ try{ return !!J(localStorage.getItem("ttv_vault")) && localStorage.getItem("ttv_device") !== "classroom"; }catch(e){ return false; } }

  /* ── 저장 ── */
  function load(){ var o = TT.store.get(KEY, null); o = o && typeof o === "object" ? o : {}; o.v = 1; ["rooms", "notes", "urg", "dev", "posts", "old", "stay", "stayRule", "move", "bell", "mode", "dq", "duty", "q", "absOff", "ci", "cia"].forEach(function(k){ if(!o[k] || typeof o[k] !== "object") o[k] = {}; }); if(!Array.isArray(o.phr)) o.phr = PHR.slice(); return o; }
  function save(o){ o.at = Date.now(); TT.store.set(KEY, o); try{ window.dispatchEvent(new Event("tt-cboard")); }catch(e){} }

  /* ── 우리 반 ── */
  function home(){ try{ return TT.roster.home(); }catch(e){ return null; } }
  function myCls(){ var h = home(); return h && h.grade && h.cls ? (+h.grade) * 100 + (+h.cls) : 0; }
  function label(cls){ cls = +cls; return cls ? Math.floor(cls / 100) + "학년 " + (cls % 100) + "반" : ""; }
  function short(cls){ cls = +cls; return cls ? Math.floor(cls / 100) + "-" + (cls % 100) : ""; }
  function room(cls){ var r = load().rooms[cls || myCls()]; return r && r.id && r.k && r.auth ? r : null; }

  /* ── 오늘 살아 있는 알림장 (기한 지나면 자동으로 내림) ── */
  function alive(n){ return n && n.t && (n.until || "") >= today(); }
  function notesOf(cls){ return (load().notes[cls] || []).filter(alive).sort(function(a, b){ return (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || a.at - b.at; }); }

  /* ── 반 시간표 (전체 교사 시간표에서 이 반 칸만 + 내 수업 교체) ── */
  function classWeek(cls, mon){
    var A = TT.store.get("tt_alltt_v1", null), T = TT.timetable.load(), me = TT.school.load().teacher, out = {};
    if(A && Array.isArray(A.teachers)) A.teachers.forEach(function(t){ Object.keys(t.slots || {}).forEach(function(k){ var s = t.slots[k]; if(s && +s.cls === cls) out[k] = {s: String(s.subj || "").slice(0, 10), t: String(t.name || "").slice(0, 10)}; }); });
    else if(T) Object.keys(T.slots).forEach(function(k){ var s = T.slots[k]; if(s && +s.cls === cls) out[k] = {s: String(s.subj || "").slice(0, 10), t: me}; });
    if(T && T.weeks && T.weeks[mon] && T.weeks[mon].slots){                      // 내 수업 교체(그 주만)
      var W = T.weeks[mon].slots;
      Object.keys(T.slots).forEach(function(k){ var b = T.slots[k]; if(b && +b.cls === cls && !(W[k] && +W[k].cls === cls) && out[k] && out[k].t === me) delete out[k]; });
      Object.keys(W).forEach(function(k){ var w = W[k]; if(w && +w.cls === cls && !TT.timetable.same(w, T.slots[k])) out[k] = {s: String(w.subj || "").slice(0, 10), t: me, c: 1}; });
    }
    return out;
  }
  /* ── 칠판에 보낼 묶음 (표시 허용 목록) ── */
  function snapshot(cls){
    var S = TT.school.load(), T = TT.timetable.load(), A = TT.store.get("tt_alltt_v1", null);
    var P = (T && T.periods && T.periods.length ? T.periods : (A && A.periods) || []).map(function(p){ return {n: +p.n, t: String(p.t || "").slice(0, 5)}; }).filter(function(p){ return p.n && /^\d{1,2}:\d{2}$/.test(p.t); });
    var d0 = new Date(), m0 = TT.timetable.monday(d0), m1 = TT.timetable.monday(addD(d0, 7)), wk = {};
    wk[m0] = classWeek(cls, m0); wk[m1] = classWeek(cls, m1);
    var to = ymd(addD(d0, 14)), ev = (((TT.store.get("tt_calendar_v1", null) || {}).events) || []).filter(function(e){ return e && e.d >= today() && e.d <= to && e.t; })
      .map(function(e){ return {d: e.d, t: String(e.t).slice(0, 30), k: e.k === "exam" || e.k === "off" ? e.k : "evt"}; }).slice(0, 20);
    var o = load(), u = o.urg[cls];
    return {v: 1, day: today(), mute: !!(o.mute && o.mute[cls]), cls: cls, label: label(cls), school: S.name || "", by: S.teacher || "",
      neis: S.neisA && S.neisS ? {a: S.neisA, s: S.neisS, key: S.neisKey || ""} : null,
      periods: P, wk: wk, ev: ev,
      notes: notesOf(cls).map(function(n){ var x = {id: n.id, t: n.t, pin: !!n.pin, until: n.until}; if(n.col) x.col = {n: +n.col.n || 0, k: (n.col.got || []).length}; return x; }),
      dq: dqSnap(cls), duty: o.duty[cls] ? dutyNos(cls) : null, seat: seatNos(cls), abs: o.absOff[cls] ? null : absNos(cls),
      posts: postsOf(cls).map(function(p){ var x = {id: p.id, t: p.t, n: p.n, pin: pinned(p), until: p.until, slot: p.slot || "always"}; if(p.k === "link" && okUrl(p.url)){ x.k = "link"; x.url = p.url; } return x; }),
      stay: (function(L){ return L.length ? {d: today(), nos: L} : null; })(stayList(cls)),
      move: moveOf(cls), bell: !!o.bell[cls],
      last: u && Date.now() - u.at < 30 * 60000 ? {id: u.id, t: u.t, at: u.at} : null};
  }
  function hashOf(s){ var h = 0; for(var i = 0; i < s.length; i++){ h = (h * 31 + s.charCodeAt(i)) | 0; } return String(h) + ":" + s.length; }

  /* ── v2.83 게시판 (PLAN_교실화면 3단계) ──
     PDF·그림 → 쪽 그림(shared/cpost.js) → 반 열쇠로 잠가 업무판 드라이브에(board/RoomPost.gs) → 칠판이 받아 A4로 보여 줌.
     칠판 묶음(tt_cb_v1)에는 제목·쪽 수·고정·기한·시간대만 들어갑니다. 기한이 지나면 '지난 게시물'로 옮김(다시 올리기 가능). */
  function pinned(p){ return !!(p.pin && (!p.pinU || p.pinU >= today())); }
  function postsOf(cls){ return (load().posts[cls] || []).filter(function(p){ return p && p.id && (p.until || "") >= today(); }).sort(function(a, b){ return (pinned(b) ? 1 : 0) - (pinned(a) ? 1 : 0) || a.at - b.at; }); }
  function oldOf(cls){ return (load().old[cls] || []).slice().sort(function(a, b){ return (b.until || "").localeCompare(a.until || ""); }); }
  function sweep(cls){                                                    // 기한 지난 게시물 → 지난 게시물 (10개까지, 넘치면 서버에서도 지움)
    var o = load(), L = o.posts[cls] || [], gone = L.filter(function(p){ return (p.until || "") < today(); });
    if(!gone.length) return;
    o.posts[cls] = L.filter(function(p){ return (p.until || "") >= today(); });
    var O = (o.old[cls] || []).concat(gone.map(function(p){ return Object.assign({}, p, {pin: false}); }));
    O.sort(function(a, b){ return (b.until || "").localeCompare(a.until || ""); });
    var drop = O.slice(10); o.old[cls] = O.slice(0, 10); save(o);
    var r = room(cls); if(r && drop.length) V().then(function(Vt){ drop.forEach(function(p){ if(p.k !== "link") Vt.cbFileDel(r, p.id); }); });
  }
  function needPost(){ return window.TT_CPOST ? Promise.resolve() : new Promise(function(res, rej){ var s = document.createElement("script"); s.src = TT.BASE + "shared/cpost.js?v=" + TT.VERSION; s.onload = res; s.onerror = function(){ rej(new Error("게시물 도구를 불러오지 못했어요.")); }; document.head.appendChild(s); }); }
  /* 1) 파일 → 쪽 그림 (이름 확인은 화면이 함: made.text를 nameHits로) */
  function makePost(file, max){ return needPost().then(function(){ return TT_CPOST.make(file, {max: max || 6}); }); }
  /* 2) 올리기 */
  var IMG = {};                                                             // 미리 보기용 쪽 그림 (이 창에서만)
  function addPost(made, opt){
    opt = opt || {}; var cls = opt.cls || myCls(), r = room(cls);
    if(!r) return Promise.resolve({error: "nodev"});
    if(!made || !made.pages || !made.pages.length) return Promise.resolve({error: "쪽이 없어요."});
    var pid = uid().replace(/[^a-z0-9]/g, "").slice(0, 20), n = made.pages.length;
    return V().then(function(Vt){
      var i = 0;
      function next(){
        if(i >= n) return Promise.resolve({ok: true});
        if(opt.step) opt.step(i + 1, n);
        return Vt.cbFilePut(r, pid, i, made.pages[i]).then(function(x){ if(x.error){ if(x.gone) gone(cls); return x; } IMG["cb/" + pid + "/" + i] = made.pages[i]; i++; return next(); });
      }
      return next();
    }).then(function(x){
      if(x.error){ V().then(function(Vt){ Vt.cbFileDel(r, pid); }); return x; }
      var o = load(), L = (o.posts[cls] || []).filter(function(p){ return (p.until || "") >= today(); });
      if(opt.pin) L.forEach(function(p){ p.pin = false; });                    // 고정은 반마다 1개
      L.push({id: pid, t: String(opt.title || made.title || "게시물").slice(0, 30), n: n, pin: !!opt.pin, pinU: opt.pin && opt.pinU || "", until: opt.until || TT_CPOST.termEnd(), slot: opt.slot || "always", at: Date.now()});
      o.posts[cls] = L.slice(-12); save(o);
      return publish(cls, true).then(function(){ return {ok: true, id: pid}; });
    }).catch(function(e){ return {error: e.message}; });
  }
  /* v2.229 🔗 링크 게시: 파일 없이 주소만 — 칠판이 제목·QR·짧은 주소로 A4 한 장을 그림. 주소는 칠판 묶음(반 열쇠로 잠금)에만 들어감 */
  function okUrl(u){ return typeof u === "string" && u.length <= 500 && /^https:\/\/[^\s"'<>\\]+$/i.test(u); }
  function addLink(opt){
    opt = opt || {}; var cls = opt.cls || myCls(), url = String(opt.url || "").trim();
    if(!room(cls)) return Promise.resolve({error: "nodev"});
    if(!okUrl(url)) return Promise.resolve({error: "https:// 로 시작하는 주소만 올릴 수 있어요."});
    var o = load(), L = (o.posts[cls] || []).filter(function(p){ return (p.until || "") >= today(); });
    if(opt.pin) L.forEach(function(p){ p.pin = false; });
    var pid = uid().replace(/[^a-z0-9]/g, "").slice(0, 20), end = window.TT_CPOST ? TT_CPOST.termEnd() : (function(d){ var y = d.getFullYear(), m = d.getMonth() + 1; return m >= 3 && m <= 7 ? y + "-07-31" : m >= 8 ? y + 1 + "-02-28" : y + "-02-28"; })(new Date());   // 기한을 안 적으면 = 이번 학기 끝 (shared/cpost.js와 같은 계산)
    L.push({id: pid, k: "link", url: url, t: String(opt.title || "링크").slice(0, 30), n: 1, pin: !!opt.pin, pinU: "", until: opt.until || end, slot: opt.slot || "always", at: Date.now()});
    o.posts[cls] = L.slice(-12); save(o);
    return publish(cls, true).then(function(x){ return {ok: true, id: pid, warn: x && x.error || ""}; }).catch(function(e){ return {ok: true, id: pid, warn: e.message}; });
  }
  function editPost(id, ch, cls){
    cls = cls || myCls(); var o = load(), L = o.posts[cls] || [], p = L.filter(function(x){ return x.id === id; })[0];
    if(!p) return Promise.resolve({});
    if(ch === "pin"){ var on = !pinned(p); L.forEach(function(x){ x.pin = false; x.pinU = ""; }); p.pin = on; }
    else if(ch && typeof ch === "object") ["until", "slot", "t", "pinU"].forEach(function(k){ if(ch[k] != null) p[k] = ch[k]; });
    o.posts[cls] = L; save(o); return publish(cls, true);
  }
  function delPost(id, cls){
    cls = cls || myCls(); var o = load(), r = room(cls);
    var lk = ((o.posts[cls] || []).concat(o.old[cls] || [])).some(function(x){ return x.id === id && x.k === "link"; });   // 링크 게시물은 서버에 그림이 없음
    o.posts[cls] = (o.posts[cls] || []).filter(function(x){ return x.id !== id; });
    o.old[cls] = (o.old[cls] || []).filter(function(x){ return x.id !== id; }); save(o);
    if(r && !lk) V().then(function(Vt){ Vt.cbFileDel(r, id); });
    return publish(cls, true);
  }
  function repost(id, until, cls){                                         // 지난 게시물 다시 올리기 (그림은 서버에 그대로 있음)
    cls = cls || myCls(); var o = load(), p = (o.old[cls] || []).filter(function(x){ return x.id === id; })[0];
    if(!p) return Promise.resolve({});
    o.old[cls] = o.old[cls].filter(function(x){ return x.id !== id; });
    (o.posts[cls] = o.posts[cls] || []).push(Object.assign({}, p, {until: until || (window.TT_CPOST ? TT_CPOST.termEnd() : ymd(addD(new Date(), 30))), at: Date.now(), pin: false}));
    save(o); return publish(cls, true);
  }
  /* 미리 보기·목록에서 쪽 그림 받기 (src: "cb" 우리 반 · "sch" 학교 공통) */
  function postImg(src, pid, pg){
    var k = src + "/" + pid + "/" + pg; if(IMG[k]) return Promise.resolve(IMG[k]);
    return V().then(function(Vt){ return src === "sch" ? Vt.schFileGet(pid, pg) : Vt.cbFileGet(room(), pid, pg); }).then(function(x){ if(x && x.text){ IMG[k] = x.text; return x.text; } return ""; }).catch(function(){ return ""; });
  }
  var SCH = {at: 0, list: [], err: ""};
  function schList(force){
    if(!force && Date.now() - SCH.at < 10 * 60000) return Promise.resolve(SCH);
    return V().then(function(Vt){ return Vt.schList(); }).then(function(x){ SCH = {at: Date.now(), list: x.error ? SCH.list : (x.list || []), err: x.error || ""}; return SCH; }).catch(function(e){ SCH.err = e.message; return SCH; });
  }

  /* ── v2.83 종례 후 남기 (PLAN_교실화면 4단계) — 칠판에는 번호만, 종례 30분 전 ~ 방과 후 1시간 ──
     오늘 지각(지각 관리 노트 tt_guide_v1) + 반 규칙 + 직접 더한 번호(검색창·말로 기록 "7번 종례 후 남기") − 뺀 번호 */
  function stayOf(cls){ var o = load(), s = o.stay[cls]; return s && s.d === today() ? s : {d: today(), add: [], skip: []}; }
  function ruleOf(cls){ return load().stayRule[cls] || "today"; }
  function lateNos(cls, rule){
    if(rule === "off" || +cls !== myCls()) return [];
    var G = TT.store.get("tt_guide_v1", null), A = G && G.att || {}, t = today(), T = A[t] || {}, out = [];
    Object.keys(T).forEach(function(no){ if(T[no] && T[no].t === "L" && !T[no].k) out.push(+no); });   // 질병·기타 지각은 빼고
    if(rule === "week2"){
      var mon = TT.timetable.monday(new Date());
      out = out.filter(function(no){ var n = 0; Object.keys(A).forEach(function(d){ if(d >= mon && d <= t && A[d] && A[d][no] && A[d][no].t === "L" && !A[d][no].k) n++; }); return n >= 2; });
    }
    return out;
  }
  function cleanNos(cls){                                                // v2.148 청소 당번(무단지각·지도·마감 지난 미제출) — 번호만
    if(+cls !== myCls() || !window.TT_CLEAN) return [];
    try{ return TT_CLEAN.pending().map(function(p){ return +p.no; }); }catch(e){ return []; }
  }
  function stayList(cls){
    var s = stayOf(cls), rule = ruleOf(cls), set = {};
    if(rule === "off") return [];
    lateNos(cls, rule).concat(cleanNos(cls), s.add || []).forEach(function(n){ n = +n; if(n > 0 && n < 100) set[n] = 1; });
    (s.skip || []).forEach(function(n){ delete set[+n]; });
    return Object.keys(set).map(Number).sort(function(a, b){ return a - b; });
  }
  function stayParts(cls){ var s = stayOf(cls), rule = ruleOf(cls); return {rule: rule, late: lateNos(cls, rule), clean: cleanNos(cls), add: s.add || [], skip: s.skip || [], list: stayList(cls)}; }
  function setStay(ch, cls){
    cls = cls || myCls(); var o = load(), s = stayOf(cls); s = {d: today(), add: (s.add || []).slice(), skip: (s.skip || []).slice()};
    (ch.add || []).forEach(function(n){ n = +n; if(!(n > 0 && n < 100)) return; s.skip = s.skip.filter(function(x){ return x !== n; }); if(s.add.indexOf(n) < 0 && stayList(cls).indexOf(n) < 0) s.add.push(n); });
    (ch.skip || []).forEach(function(n){ n = +n; s.add = s.add.filter(function(x){ return x !== n; }); if(s.skip.indexOf(n) < 0) s.skip.push(n); });
    (ch.unskip || []).forEach(function(n){ n = +n; s.skip = s.skip.filter(function(x){ return x !== n; }); });
    o.stay[cls] = s; if(ch.rule) o.stayRule[cls] = ch.rule; save(o);
    return publish(cls, true);
  }
  function addStay(nos, cls){ return setStay({add: nos}, cls); }
  /* 이동 수업 장소 · 수업 5분 전 알림음 */
  function moveOf(cls){ var m = load().move[cls] || {}, out = {}; Object.keys(m).forEach(function(k){ if(m[k]) out[String(k).slice(0, 10)] = String(m[k]).slice(0, 12); }); return out; }
  function setMove(subj, place, cls){ cls = cls || myCls(); var o = load(), m = o.move[cls] = o.move[cls] || {}; place = String(place || "").trim().slice(0, 12); if(place) m[subj] = place; else delete m[subj]; save(o); return publish(cls, true); }
  function setBell(on, cls){ cls = cls || myCls(); var o = load(); o.bell[cls] = !!on; save(o); return publish(cls, true); }

  /* ── v2.84 오늘의 한 문제 (공부 Gym 문제 은행 · shared/cq.js) — 칠판이 날짜로 문제를 고르고, 정답은 종례 때(또는 [정답 공개]) ──
     선생님이 직접 낸 문제(own)가 오늘 날짜면 그것을 먼저. 정답(a·e)은 칠판 기기 안에만 두고 공개 전에는 보이지 않음. */
  function dqOf(cls){ var d = load().dq[cls] || {}; return {off: !!d.off, skip: +d.skip || 0, own: d.own && d.own.d === today() ? d.own : null, rv: d.rv === today()}; }
  function dqSnap(cls){ var d = dqOf(cls); if(d.off) return {off: true}; return {skip: d.skip, rv: d.rv ? today() : "", own: d.own ? {d: d.own.d, q: d.own.q, ask: d.own.ask || "", c: d.own.c || [], a: d.own.a, e: d.own.e || ""} : null}; }
  function dqSet(ch, cls){ cls = cls || myCls(); var o = load(), d = o.dq[cls] = o.dq[cls] || {}; Object.keys(ch || {}).forEach(function(k){ d[k] = ch[k]; }); save(o); return publish(cls, true); }
  function reveal(cls){ cls = cls || myCls(); var o = load(), d = o.dq[cls] = o.dq[cls] || {}; d.rv = today(); save(o); return fast(cls); }
  /* ── v2.182 학급 정보 칠판 (PLAN_학급정보칠판 2단계): 번호 자리표 + 지금 자리에 없는 번호. 이름·출결 종류·사유는 보내지 않음 ──
     seat {r,c,s:[번호|0]} · abs {d:날짜, l:[{n, all:1} | {n, p:[0=조회,1~7교시,8=종례]}]} (결석·지각·조퇴 구분 없이 '언제 자리에 없는지'만) */
  function seatNos(cls){
    try{
      var h = home(); if(!h || +cls !== myCls()) return null;
      var o = JSON.parse(localStorage.getItem("snseat_v1") || "null"), s = o && o.c && o.c[h.id]; if(!s || !s.seats || !s.seats.length) return null;
      var have = {}; (h.students || []).forEach(function(x){ have[x.no] = 1; });
      return {r: +s.r || 1, c: +s.c || 1, s: s.seats.slice(0, s.r * s.c).map(function(x){ return have[+x] ? +x : 0; })};
    }catch(e){ return null; }
  }
  function absNos(cls){
    try{
      var h = home(); if(!h || +cls !== myCls() || !window.TT_ATT) return null;
      var G = TT.store.get("tt_guide_v1", null), T = (G && G.att && G.att[today()]) || {}, l = [];
      (h.students || []).forEach(function(s){
        var r = T[s.no]; if(!r) return; var c = TT_ATT.cells(r, today()); if(!c || (c !== "day" && !c.length)) return;
        if(c === "day") l.push({n: +s.no, all: 1});
        else l.push({n: +s.no, p: c.map(function(x){ return x === "hr" ? 0 : x === "end" ? 8 : +x; })});
      });
      return {d: today(), n: (h.students || []).length, l: l.sort(function(a, b){ return a.n - b.n; })};
    }catch(e){ return null; }
  }
  function setAbs(on, cls){ cls = cls || myCls(); var o = load(); if(on) delete o.absOff[cls]; else o.absOff[cls] = true; save(o); return publish(cls, true); }
  /* ── v2.183 👩‍🏫 교과 선생님용 학급 정보 (PLAN_학급정보칠판 3단계) ──
     이름·자리·출결 종류·비고를 이 기기에서 AES-GCM으로 잠가 업무판(board/ClassInfo.gs)에 올립니다. 열쇠는 링크의 # 뒤에만 있고 서버·칠판 기기는 모릅니다.
     사유(질병·체험학습 등)·증빙은 묶음에 넣지 않습니다. 저장 o.ci[cls] = {id, ok(관리 열쇠), k(암호 열쇠), until, mins} (이 기기 보관함, 칠판 기기로 가지 않음) */
  var CI_K = {Lu: "L", lun: "L", ano: "A", aet: "A", ls: "L", le: "L", late: "L", es: "E", ee: "E", eu: "E", early: "E", sick: "A", ok: "A"};
  function b64u(u8){ var t = ""; for(var i = 0; i < u8.length; i++) t += String.fromCharCode(u8[i]); return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64u(s){ s = String(s).replace(/-/g, "+").replace(/_/g, "/"); while(s.length % 4) s += "="; var t = atob(s), u = new Uint8Array(t.length); for(var i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; }
  function rnd(n, chars){ var a = crypto.getRandomValues(new Uint8Array(n)), r = ""; for(var i = 0; i < n; i++) r += chars.charAt(a[i] % chars.length); return r; }
  function ciOf(cls){ return load().ci[cls || myCls()] || null; }
  function ciOpen(cls){ var c = ciOf(cls); return !!(c && c.until > Date.now()); }
  function ciBoard(){ var B = TT.store.get("tt_board_v1", null) || {}; return B.url && B.pw && !/^rk_/.test(B.pw) ? B : null; }   // v2.195.0 교실 기기(교실 열쇠)에서는 학급 정보 열쇠를 만들 수 없음
  function ciPost(o){
    var B = ciBoard(); if(!B) return Promise.reject(new Error("업무판 연결이 필요해요 (설정에서 업무판 주소·비밀번호)"));
    return fetch(B.url, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify(Object.assign({pw: B.pw, action: "ci"}, o))})
      .then(function(r){ return r.json(); }).then(function(r){ if(!r || !r.ok) throw new Error((r && r.error) || "오류"); return r; });
  }
  function ciLink(cls){
    var c = ciOf(cls), B = ciBoard(); if(!c || !B) return "";
    var b = (/\/s\/([A-Za-z0-9_-]+)\/exec/.exec(B.url) || [])[1] || "";
    return TT.BASE + "apps/ci/?b=" + b + "#" + c.id + "." + c.k;
  }
  function ciBundle(cls){
    var h = home(); if(!h || +cls !== myCls()) return null;
    var seatO = null; try{ seatO = JSON.parse(localStorage.getItem("snseat_v1") || "null"); }catch(e){}
    var roles = (seatO && seatO.n && seatO.n[h.id]) || {}, G = TT.store.get("tt_guide_v1", null), T = (G && G.att && G.att[today()]) || {}, T0 = TT.timetable.load(), A = TT.store.get("tt_alltt_v1", null);
    var P = (T0 && T0.periods && T0.periods.length ? T0.periods : (A && A.periods) || []).map(function(p){ return {n: +p.n, t: String(p.t || "").slice(0, 5)}; }).filter(function(p){ return p.n && /^\d{1,2}:\d{2}$/.test(p.t); });
    var abs = [];
    if(window.TT_ATT) (h.students || []).forEach(function(st){
      var r = T[st.no]; if(!r) return; var k = CI_K[TT_ATT.kind(r)], c = TT_ATT.cells(r, today()); if(!k || !c || (c !== "day" && !c.length)) return;
      var x = {n: +st.no, k: k}; if(c === "day") x.all = 1; else x.p = c.map(function(v){ return v === "hr" ? 0 : v === "end" ? 8 : +v; }); abs.push(x);
    });
    return {v: 1, d: today(), at: Date.now(), label: label(cls), per: P, ain: Object.keys(T).length > 0,
      st: (h.students || []).slice().sort(function(a, b){ return a.no - b.no; }).map(function(x){ return {n: +x.no, nm: String(x.name || "").slice(0, 12), r: String(roles[x.no] || "").slice(0, 8)}; }), seat: seatNos(cls), abs: abs};
  }
  function ciSeal(k, obj){
    return crypto.subtle.importKey("raw", unb64u(k), "AES-GCM", false, ["encrypt"]).then(function(key){
      var iv = crypto.getRandomValues(new Uint8Array(12));
      return crypto.subtle.encrypt({name: "AES-GCM", iv: iv}, key, new TextEncoder().encode(JSON.stringify(obj))).then(function(ct){ var out = new Uint8Array(12 + ct.byteLength); out.set(iv); out.set(new Uint8Array(ct), 12); return b64u(out); });
    });
  }
  function ciPush(cls, force){
    cls = cls || myCls(); var c = ciOf(cls); if(!c) return Promise.resolve({skip: true});
    if(c.until <= Date.now()) return ciStop(cls);
    var b = ciBundle(cls); if(!b) return Promise.resolve({skip: true});
    var txt = JSON.stringify(b), HK = "ttci_pub_" + cls, h = hashOf(txt.replace(/"at":\d+,/, ""));
    if(!force && localStorage.getItem(HK) === h) return Promise.resolve({same: true});
    return ciSeal(c.k, Object.assign(b, {until: c.until})).then(function(blob){ return ciPost({op: "put", id: c.id, ok: c.ok, blob: blob, until: c.until}); })
      .then(function(){ try{ localStorage.setItem(HK, h); }catch(e){} return {ok: true}; }).catch(function(e){ return {error: e.message}; });
  }
  /* mins: "30" | "class"(오늘 수업 끝까지) | "day"(오늘 하루) — 이미 열려 있으면 같은 링크로 시간만 바꿈 */
  function ciStart(mins, cls){
    cls = cls || myCls(); if(!personal() || !window.crypto || !crypto.subtle) return Promise.resolve({error: "이 기기에서는 암호를 만들 수 없어요"});
    var now = Date.now(), d = new Date(), until;
    if(mins === "30") until = now + 30 * 60000;
    else if(mins === "day") until = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59).getTime();
    else { var S = (window.TT_ATT && TT_ATT.starts) ? TT_ATT.starts() : [], lp = window.TT_ATT ? TT_ATT.lastP(today()) : 6, ls = S[Math.min(lp, S.length) - 1], m = ls ? ls.split(":") : null;
      until = m ? new Date(d.getFullYear(), d.getMonth(), d.getDate(), +m[0], +m[1] + 50).getTime() : now + 8 * 3600000; if(until < now + 30 * 60000) until = now + 30 * 60000; }
    var o = load(), c = o.ci[cls];
    if(!c || !c.id){ c = o.ci[cls] = {id: rnd(12, "abcdefghijklmnopqrstuvwxyz0123456789"), ok: rnd(24, "abcdefghijklmnopqrstuvwxyz0123456789"), k: b64u(crypto.getRandomValues(new Uint8Array(32)))}; }
    c.until = until; c.mins = mins; save(o);
    return ciPush(cls, true).then(function(r){ if(r && r.error){ var o2 = load(); delete o2.ci[cls]; save(o2); } return r; });
  }
  function ciStop(cls){
    cls = cls || myCls(); var o = load(), c = o.ci[cls]; if(!c) return Promise.resolve({});
    delete o.ci[cls]; save(o); try{ localStorage.removeItem("ttci_pub_" + cls); }catch(e){}
    return ciPost({op: "del", id: c.id, ok: c.ok}).catch(function(e){ return {error: e.message}; });
  }

  /* ── v2.184 링크 없는 자동 연동: 담임이 [수업 선생님께 자동으로 보이기]를 켠 반만. id·열쇠를 '학교 공용 비밀번호+반+오늘 날짜'에서 만들어서
     교과 선생님 쌤 노트([학급 정보] 메뉴)가 링크 없이 같은 id·열쇠를 만들어 읽음. 하루마다 바뀌고 그날 수업 끝까지만 열림.
     ★ shared/ciview.js 의 derive 와 같은 식. 저장 o.cia[cls] = {ok(관리 열쇠)} */
  function ciDerive(pw, cls, date){
    var enc = new TextEncoder();
    return Promise.all([crypto.subtle.digest("SHA-256", enc.encode("ttci-auto|" + pw + "|" + cls + "|" + date)), crypto.subtle.digest("SHA-256", enc.encode("ttci-key|" + pw + "|" + cls + "|" + date))])
      .then(function(r){ var h = Array.prototype.map.call(new Uint8Array(r[0]), function(b){ return ("0" + b.toString(16)).slice(-2); }).join(""); return {id: h.slice(0, 12), k: b64u(new Uint8Array(r[1]))}; });
  }
  function ciUntil(){
    var d = new Date(), S = (window.TT_ATT && TT_ATT.starts) ? TT_ATT.starts() : [], lp = window.TT_ATT ? TT_ATT.lastP(today()) : 6, ls = S[Math.min(lp, S.length) - 1], m = ls ? ls.split(":") : null;
    var u = m ? new Date(d.getFullYear(), d.getMonth(), d.getDate(), +m[0], +m[1] + 50).getTime() : Date.now() + 8 * 3600000; return Math.max(u, Date.now() + 30 * 60000);
  }
  function ciAutoOn(cls){ return !!load().cia[cls || myCls()]; }
  function ciAutoPush(cls, force){
    cls = cls || myCls(); var a = load().cia[cls], B = ciBoard(); if(!a || !B || !personal() || !window.crypto || !crypto.subtle) return Promise.resolve({skip: true});
    var b = ciBundle(cls); if(!b) return Promise.resolve({skip: true});
    var txt = JSON.stringify(b), HK = "ttci_pa_" + cls + "_" + today(), h = hashOf(txt.replace(/"at":\d+,/, ""));
    if(!force && localStorage.getItem(HK) === h) return Promise.resolve({same: true});
    var until = ciUntil();
    return ciDerive(B.pw, cls, today()).then(function(x){ return ciSeal(x.k, Object.assign(b, {until: until})).then(function(blob){ return ciPost({op: "put", id: x.id, ok: a.ok, blob: blob, until: until}); }); })
      .then(function(){ try{ localStorage.setItem(HK, h); }catch(e){} return {ok: true}; }).catch(function(e){ return {error: e.message}; });
  }
  function ciAuto(on, cls){
    cls = cls || myCls(); var o = load();
    if(on){
      if(!ciBoard()) return Promise.resolve({error: "업무판 연결이 필요해요 (설정에서 업무판 주소·비밀번호)"});
      o.cia[cls] = o.cia[cls] || {ok: rnd(24, "abcdefghijklmnopqrstuvwxyz0123456789")}; save(o); return ciAutoPush(cls, true);
    }
    var a = o.cia[cls]; delete o.cia[cls]; save(o); var B = ciBoard();
    if(!a || !B) return Promise.resolve({});
    return ciDerive(B.pw, cls, today()).then(function(x){ return ciPost({op: "del", id: x.id, ok: a.ok}); }).catch(function(e){ return {error: e.message}; });
  }
  function ciAutoStat(cls){
    cls = cls || myCls(); var a = load().cia[cls], B = ciBoard(); if(!a || !B) return Promise.resolve(null);
    return ciDerive(B.pw, cls, today()).then(function(x){ return ciPost({op: "st", id: x.id, ok: a.ok}); });
  }

  /* ── v2.84 주번 (1인 1역·당번 tt_duty_v1과 같은 계산, 번호만) ── */
  function dutyNos(cls){
    try{
      var h = home(); if(!h || +cls !== myCls()) return null;
      var c = ((TT.store.get("tt_duty_v1", null) || {}).c || {})[h.id]; if(!c || !c.start) return null;
      var n = c.jb == null ? 2 : +c.jb; if(!n) return null;
      var skip = c.skip || {}, st = (h.students || []).filter(function(s){ return !skip[s.no]; }).sort(function(a, b){ return a.no - b.no; }); if(!st.length) return null;
      function pd(s){ var a = String(s).split("-"); return new Date(+a[0], a[1] - 1, +a[2]); }
      function mon(d){ d = new Date(d.getFullYear(), d.getMonth(), d.getDate()); var w = d.getDay(); d.setDate(d.getDate() + (w === 0 ? -6 : 1 - w)); return d; }
      var t = new Date(), k;
      if(c.jbFrom && c.jbAt){ var b = st.findIndex(function(s){ return s.no >= c.jbFrom; }); if(b < 0) b = 0; var w = Math.round((mon(t) - mon(pd(c.jbAt))) / (7 * 864e5)); k = ((b + w * n) % st.length + st.length) % st.length; }
      else k = (Math.max(0, Math.floor((mon(t) - mon(pd(c.start))) / (7 * 864e5))) * n) % st.length;
      var out = []; for(var j = 0; j < Math.min(n, st.length); j++) out.push(+st[(k + j) % st.length].no);
      return {w: ymd(mon(t)), nos: out};
    }catch(e){ return null; }
  }
  /* ── v2.84 알림장 '낼 것' — 담임이 번호를 눌러 낸 학생 표시, 칠판에는 "18/25 냄" 숫자만 ── */
  function colToggle(id, no, cls){
    cls = cls || myCls(); var o = load(), n = (o.notes[cls] || []).filter(function(x){ return x.id === id; })[0]; if(!n) return Promise.resolve({});
    if(!n.col){ var h = home(); n.col = {n: h && h.students ? h.students.length : 0, got: []}; }
    if(no === "on"){} else if(no === "off") delete n.col; else { no = +no; var i = n.col.got.indexOf(no); if(i >= 0) n.col.got.splice(i, 1); else n.col.got.push(no); }
    save(o); return publish(cls, true);
  }
  /* ── v2.84 칠판 모드: 🌙 화면 끄기 · ⏱️ 시험 모드(큰 시계 + 남은 시간) — 빠른 길(15초) ── */
  function setMode(k, opt, cls){
    cls = cls || myCls(); opt = opt || {}; var o = load();
    if(!k) delete o.mode[cls];
    else o.mode[cls] = {k: k, t: String(opt.t || "").slice(0, 30), at: Date.now(), until: opt.min ? Date.now() + opt.min * 60000 : (k === "off" ? Date.now() + 8 * 3600000 : Date.now() + 50 * 60000)};
    save(o); return fast(cls);
  }
  function modeOf(cls){ var m = load().mode[cls]; return m && m.until > Date.now() ? m : null; }
  function fast(cls){ var r = room(cls); if(!r) return Promise.resolve({error: "nodev"}); return V().then(function(Vt){ return Vt.cbPush(r, "tt_remote_v1", remoteObj(cls)); }).then(function(x){ if(x.error && x.gone) gone(cls); return x; }).catch(function(e){ return {error: e.message}; }); }

  /* ── 보내기 ── */
  var busy = {};
  function remoteObj(cls, n){ var o = load(), u = o.urg[cls], d = o.dq[cls]; var q = o.q[cls]; return {u: u && Date.now() - u.at < 30 * 60000 ? {id: u.id, t: u.t, at: u.at, by: u.by || ""} : null, q: q && q.until > Date.now() ? {id: q.id, t: q.t, url: q.url, at: q.at, until: q.until} : null, md: modeOf(cls), rv: d && d.rv === today() ? today() : "", n: n || Date.now()}; }
  function publish(cls, force){
    cls = cls || myCls(); var r = room(cls); if(!r || !personal()) return Promise.resolve({skip: true});
    if(busy[cls]) return busy[cls];
    sweep(cls);
    var snap = snapshot(cls), txt = JSON.stringify(snap), h = hashOf(r.id + "|" + txt), HK = "ttcb_pub_" + cls;   // v2.195.2 반 열쇠가 바뀌면(다른 기기에서 연결) 같은 내용이어도 새 칸에 다시 보냄
    if(!force && localStorage.getItem(HK) === h) return Promise.resolve({same: true});
    busy[cls] = V().then(function(Vt){
      return Vt.cbPush(r, "tt_cb_v1", snap).then(function(x){
        if(x.error){ if(x.gone) gone(cls); return x; }
        try{ localStorage.setItem(HK, h); }catch(e){}
        return Vt.cbPush(r, "tt_remote_v1", remoteObj(cls)).then(function(){ return x; });   // 칠판에 '새로 받기' 신호 → 15초 안에 반영
      });
    }).catch(function(e){ return {error: e.message}; }).then(function(x){ delete busy[cls]; return x; });
    return busy[cls];
  }
  function gone(cls){ var o = load(); delete o.rooms[cls]; save(o); try{ localStorage.removeItem("ttcb_pub_" + cls); }catch(e){} }

  /* ── 이름 경고: 우리 반 명단과 대조해 번호로 ── */
  function nameHits(text){
    var h = home(); if(!h) return [];
    return (h.students || []).filter(function(s){ return s.name && s.name.length >= 2 && String(text).indexOf(s.name) >= 0; })
      .sort(function(a, b){ return b.name.length - a.name.length; });
  }
  function toNumbers(text){ var t = String(text); nameHits(t).forEach(function(s){ t = t.split(s.name + " 학생").join(s.no + "번 학생").split(s.name).join(s.no + "번"); }); return t; }
  function guard(text, go){
    var hits = nameHits(text);
    if(!hits.length) return go(text);
    var fixed = toNumbers(text);
    TT.ui.confirm("🦉 칠판에 이름이 보여요", "‘" + hits.map(function(s){ return s.name; }).join(", ") + "’ — 칠판은 학생 모두가 보는 화면이라 번호로 바꿔 보낼게요.\n→ " + fixed, "번호로 바꿔 보내기", function(){ go(fixed); });
  }

  /* ── 알림장 ── */
  function untilOf(text){
    var t = " " + text + " ", d0 = new Date(), m;
    if(/\s모레/.test(t)) return ymd(addD(d0, 2));
    if(/\s내일/.test(t)) return ymd(addD(d0, 1));
    if((m = t.match(/(\d{1,2})\s?[\/.월]\s?(\d{1,2})일?/))){ var x = new Date(d0.getFullYear(), +m[1] - 1, +m[2]); if(x < addD(d0, -60)) x.setFullYear(x.getFullYear() + 1); if(!isNaN(x)) return ymd(x); }
    if((m = t.match(/\s([월화수목금])요일/))){ return ymd(addD(d0, (DOW.indexOf(m[1]) - d0.getDay() + 7) % 7 || 7)); }
    return today();
  }
  function addNote(text, opt){
    opt = opt || {}; var cls = opt.cls || myCls(); text = String(text || "").replace(/\s+/g, " ").trim().slice(0, 80);
    if(!cls || !text) return Promise.resolve({error: "적은 글이 없어요."});
    if(!room(cls)) return Promise.resolve({error: "nodev"});
    var o = load(), L = (o.notes[cls] || []).filter(alive);
    if(opt.pin) L.forEach(function(n){ n.pin = false; });                    // 고정은 반마다 1개
    var nn = {id: uid(), t: text, pin: !!opt.pin, until: opt.until || untilOf(text), at: Date.now()};
    if(opt.col){ var hh = home(); nn.col = {n: hh && hh.students ? hh.students.length : 0, got: []}; }   // v2.84 📥 낼 것
    L.push(nn);
    o.notes[cls] = L.slice(-12); save(o);
    return publish(cls, true);
  }
  function editNote(id, ch, cls){
    cls = cls || myCls(); var o = load(), L = (o.notes[cls] || []).filter(alive), n = L.filter(function(x){ return x.id === id; })[0];
    if(!n) return Promise.resolve({});
    if(ch === "del") L = L.filter(function(x){ return x.id !== id; });
    else if(ch === "pin"){ var on = !n.pin; L.forEach(function(x){ x.pin = false; }); n.pin = on; }
    else if(ch && ch.until) n.until = ch.until;
    o.notes[cls] = L; save(o); return publish(cls, true);
  }

  /* ── 긴급 전달 ── */
  function urgent(text, cls){
    cls = cls || myCls(); text = String(text || "").replace(/\s+/g, " ").trim().slice(0, 60);
    var r = room(cls); if(!text) return Promise.resolve({error: "보낼 글을 적어 주세요."}); if(!r) return Promise.resolve({error: "nodev"});
    var o = load(); o.urg[cls] = {id: uid(), t: text, at: Date.now(), by: "담임 선생님"}; save(o);
    return V().then(function(Vt){ return Vt.cbPush(r, "tt_remote_v1", remoteObj(cls)); }).then(function(x){
      if(x.error){ if(x.gone) gone(cls); return x; }
      publish(cls, true); watch(); return {ok: true};
    }).catch(function(e){ return {error: e.message}; });
  }
  function urgClose(cls){ cls = cls || myCls(); var o = load(); delete o.urg[cls]; save(o); var r = room(cls); if(r) V().then(function(Vt){ Vt.cbPush(r, "tt_remote_v1", remoteObj(cls)); publish(cls, true); }); }

  /* ── 📱 QR 띄우기 (v2.159) — 설문·제출 주소를 칠판 전체 화면에 QR로. 확인 단추 없이 시간이 지나면 저절로 내려감 ──
     칠판으로 가는 것: 제목·주소·끝나는 시각뿐 (tt_remote_v1 의 q). 학생 이름·점수는 없음. */
  function qUrlOk(u){ return /^https:\/\/[^\s]{4,300}$/i.test(String(u || "")); }
  function qShow(url, title, min, cls){
    cls = cls || myCls(); url = String(url || "").trim(); title = String(title || "").replace(/\s+/g, " ").trim().slice(0, 40);
    var r = room(cls); if(!r) return Promise.resolve({error: "nodev"}); if(!qUrlOk(url)) return Promise.resolve({error: "https:// 로 시작하는 주소만 띄울 수 있어요."});
    min = Math.max(1, Math.min(180, +min || 10));
    var o = load(); o.q[cls] = {id: uid(), t: title, url: url, at: Date.now(), until: Date.now() + min * 60000}; save(o);
    return V().then(function(Vt){ return Vt.cbPush(r, "tt_remote_v1", remoteObj(cls)); }).then(function(x){ if(x.error){ if(x.gone) gone(cls); return x; } return {ok: true}; }).catch(function(e){ return {error: e.message}; });
  }
  function qOf(cls){ var q = load().q[cls || myCls()]; return q && q.until > Date.now() ? q : null; }
  function qClose(cls){
    cls = cls || myCls(); var o = load(); delete o.q[cls]; save(o); var r = room(cls);
    return r ? V().then(function(Vt){ return Vt.cbPush(r, "tt_remote_v1", remoteObj(cls)); }).catch(function(){}) : Promise.resolve();
  }

  /* ── 칠판 상태(확인함·마지막 접속) ── */
  function state(cls){
    cls = cls || myCls(); var r = room(cls); if(!r) return Promise.resolve({none: true});
    return V().then(function(Vt){ return Vt.cbPull(r, "tt_rstate_v1", 0); }).then(function(x){
      if(x.error){ if(x.gone) gone(cls); return x; }
      var s = x.obj || {}, o = load(), u = o.urg[cls], ch = false;
      if(s.seen){ o.dev[cls] = {seen: s.seen, v: s.v || ""}; ch = true; }
      if(u && s.ack && s.ack.id === u.id && !u.ack){ u.ack = s.ack.at; ch = true; }
      if(ch) save(o);
      return {ok: true, seen: s.seen || 0, ack: u && u.ack || 0, urg: u || null};
    }).catch(function(e){ return {error: e.message}; });
  }
  var wT = null;
  function hm(t){ var d = new Date(t), h = d.getHours(); return (h < 12 ? "오전 " : "오후 ") + ((h % 12) || 12) + ":" + pad(d.getMinutes()); }
  function watch(){
    clearTimeout(wT); var cls = myCls(), u = load().urg[cls];
    if(!u || u.ack || Date.now() - u.at > 40 * 60000) return;
    wT = setTimeout(function(){
      state(cls).then(function(s){
        var o = load(), x = o.urg[cls]; if(!x || x.id !== u.id) return;
        if(x.ack){ TT.ui.toast("📢 " + short(cls) + " 칠판: " + hm(x.ack) + " 확인됨 ✔", null, null, 10000); window.dispatchEvent(new Event("tt-cboard")); return; }
        if(Date.now() - x.at > 10 * 60000 && !x.w10){ x.w10 = 1; save(o); TT.ui.toast("⏰ " + short(cls) + " 칠판 긴급 전달을 아직 아무도 확인하지 않았어요 — ‘" + x.t + "’", function(){ location.href = TT.BASE + "apps/room/"; }, "칠판 보기", 15000); }
        watch();
      });
    }, document.hidden ? 45000 : 15000);
  }

  /* ── 짝 맺기(칠판 승인) ── */
  function pairLook(code){ return V().then(function(Vt){ return Vt.pairLook({code: String(code || "").replace(/\D/g, "")}); }).catch(function(e){ return {error: e.message}; }); }
  function pairOk(code, cls){
    cls = cls || myCls(); code = String(code || "").replace(/\D/g, "");
    return V().then(function(Vt){
      var r = room(cls);
      var getKey = r ? Promise.resolve({cred: r}) : Vt.cbCreate().then(function(x){ if(x.error) return x; var o = load(); o.rooms[cls] = Object.assign({at: Date.now()}, x.cred); save(o); return x; });
      return getKey.then(function(x){
        if(x.error) return x;
        return Vt.pairOk({code: code, cred: x.cred, cls: cls, label: label(cls), by: TT.school.load().teacher}).then(function(y){ if(y.error) return y; try{ localStorage.removeItem("ttcb_pub_" + cls); }catch(e){} return publish(cls, true).then(function(p){ return p && p.error ? {ok: true, warn: p.error} : {ok: true}; }, function(e){ return {ok: true, warn: (e && e.message) || "보내지 못했어요"}; }); });
      });
    }).catch(function(e){ return {error: e.message}; });
  }
  function pairNo(code){ return V().then(function(Vt){ return Vt.pairOk({code: code, no: true}); }); }
  /* 원격 해제: 반 열쇠를 없앰 → 그 반 칠판은 다음 확인 때 '연결이 해제됐어요' */
  function unlink(cls){
    cls = cls || myCls(); var r = room(cls); if(!r) return Promise.resolve({ok: true});
    /* 서버에서 지우기가 실패(인터넷 끊김 등)했는데 이 기기 열쇠만 지우면, 칠판은 연결된 채 남고 담임은 내용을 못 보냄 → 실패하면 열쇠를 남기고 오류로 알림 */
    function local(x){ gone(cls); var o = load(); delete o.dev[cls]; delete o.urg[cls]; save(o); return x; }
    return V().then(function(Vt){
      return Vt.cbWipe(r).then(function(x){
        if(!x || !x.error) return local(x);
        return Vt.cbPull(r, "tt_rstate_v1", 0).then(function(y){ return y && y.gone ? local({ok: true}) : {error: "인터넷이 불안정해 칠판 연결을 아직 끊지 못했어요. 잠시 뒤 다시 눌러 주세요."}; }, function(){ return {error: "인터넷이 불안정해 칠판 연결을 아직 끊지 못했어요. 잠시 뒤 다시 눌러 주세요."}; });
      });
    }).catch(function(){ return {error: "인터넷이 불안정해 칠판 연결을 아직 끊지 못했어요. 잠시 뒤 다시 눌러 주세요."}; });
  }

  /* ── 검색창 칩 (shared/pocket.js 가 부름) ── */
  var CUE = /준비물|가져|챙겨|까지|제출|내일|모레|오늘|알림|전달|반장|교무실|학년실|모여|모이|이동|운동장|체육복|강당|과학실|음악실|자습|종례|조회|청소|당번|안내|동의서|회신/;
  function rows(q){
    var t = String(q || "").replace(/\s+/g, " ").trim(), cls = myCls();
    if(!cls || t.length < 3 || !room(cls)) return [];
    if(/남(기|아|을|겨|김)/.test(t) && /\d{1,2}\s*번/.test(t)){                 // v2.83 "7번, 12번 종례 후 남기" → 번호만
      var nos = (t.match(/\d{1,2}(?=\s*번)/g) || []).map(Number).filter(function(n){ return n > 0 && n < 100; });
      if(nos.length) return [{ic: "🕒", tx: "종례 후 남기 · <b>" + nos.map(function(n){ return n + "번"; }).join(", ") + "</b>", sub: short(cls) + " 칠판 · 번호만 · 종례 30분 전부터 방과 후 1시간까지 보여요", rec: 1,
        go: function(){ addStay(nos).then(done("🕒 " + short(cls) + " 칠판: 종례 후 남기에 " + nos.join(", ") + "번")); }}];
    }
    var urg = /^(긴급|칠판\s*긴급)\s*[:：]/.test(t), pre = /^(칠판|알림장|우리\s*반\s*칠판)\s*[:：]/.test(t);
    var body = t.replace(/^(긴급|칠판\s*긴급|칠판|알림장|우리\s*반\s*칠판)\s*[:：]\s*/, "");
    if(!body || (!urg && !pre && !CUE.test(t))) return [];
    var sc = short(cls), out = [];
    function nb(){ return '<b>' + esc(body.slice(0, 50)) + '</b>'; }
    var nRow = {ic: "🏫", tx: "교실 칠판에 · " + nb(), sub: sc + " 알림장 · " + (function(u){ return u === today() ? "오늘까지" : u.slice(5).replace("-", "/") + "까지"; })(untilOf(body)) + " · 누르면 칠판에 떠요", rec: 1, go: function(){ guard(body, function(x){ addNote(x).then(done("🏫 " + sc + " 칠판 알림장에 올렸어요")); }); }};
    var uRow = {ic: "📢", tx: "칠판 긴급 · " + nb(), sub: sc + " 칠판 전체 화면으로 바로 · 학생이 [확인했어요]를 누르면 알려 드려요", rec: 1, go: function(){ guard(body, function(x){ urgent(x).then(done("📢 " + sc + " 칠판에 띄웠어요 — 확인하면 알려 드릴게요")); }); }};
    out = urg ? [uRow, nRow] : [nRow, uRow];
    return out;
  }
  function done(msg){ return function(x){ if(x && x.error) TT.ui.toast(x.error === "nodev" ? "교실 칠판이 아직 연결되지 않았어요." : "칠판에 보내지 못했어요 · " + x.error); else TT.ui.toast(msg); try{ if(window.TT_SBAR && TT_SBAR.clearSearch) TT_SBAR.clearSearch(); }catch(e){} }; }

  window.TT_CBOARD = {ci: {auto: ciAutoOn, setAuto: ciAuto, autoStat: ciAutoStat, stat: function(cls){ var c = ciOf(cls); return c ? ciPost({op: "st", id: c.id, ok: c.ok}) : Promise.resolve(null); }, open: ciOpen, state: ciOf, link: ciLink, start: ciStart, stop: ciStop, push: ciPush, board: ciBoard}, load: load, myCls: myCls, label: label, short: short, room: room, notes: notesOf, snapshot: snapshot, publish: publish,
    addNote: addNote, editNote: editNote, untilOf: untilOf, urgent: urgent, urgClose: urgClose, qShow: qShow, qClose: qClose, qOf: qOf, qUrlOk: qUrlOk, state: state, watch: watch,
    pairLook: pairLook, pairOk: pairOk, pairNo: pairNo, unlink: unlink, rows: rows, guard: guard, nameHits: nameHits, toNumbers: toNumbers, hm: hm, PHR: PHR,
    posts: postsOf, oldPosts: oldOf, pinned: pinned, makePost: makePost, addPost: addPost, addLink: addLink, okUrl: okUrl, editPost: editPost, delPost: delPost, repost: repost, postImg: postImg, schList: schList,
    stay: stayParts, setStay: setStay, addStay: addStay, move: moveOf, setMove: setMove, setBell: setBell, classWeek: classWeek,
    dq: dqOf, dqSet: dqSet, reveal: reveal, duty: dutyNos, setAbs: setAbs, absOn: function(cls){ return !load().absOff[cls || myCls()]; }, setDuty: function(on, cls){ cls = cls || myCls(); var o = load(); o.duty[cls] = !!on; save(o); return publish(cls, true); },
    colToggle: colToggle, setMode: setMode, mode: modeOf,
    setMute: function(on, cls){ cls = cls || myCls(); var o = load(); o.mute = o.mute || {}; o.mute[cls] = !!on; save(o); return publish(cls, true); },
    savePhr: function(L){ var o = load(); o.phr = (L || []).map(function(x){ return String(x).trim().slice(0, 40); }).filter(Boolean).slice(0, 10); save(o); }};

  /* ── 자동: 이 기기를 열 때·자료가 바뀔 때 칠판 묶음을 맞춤 (바뀐 게 없으면 보내지 않음) ── */
  if(personal()){
    var pT = null;
    var kick = function(){ clearTimeout(pT); pT = setTimeout(function(){ if(room()) publish(); }, 4000); };
    kick(); watch();
    var ciT = null, ciKick = function(){ clearTimeout(ciT); ciT = setTimeout(function(){ if(ciOf()) ciPush(); ciAutoPush(); }, 3000); };
    ciKick(); setInterval(function(){ if(!document.hidden){ if(ciOf()) ciPush(); ciAutoPush(); } }, 5 * 60000);
    window.addEventListener("storage", function(e){ if(/^(tt_(alltt|timetable|calendar|school|cboard|roster|guide)_v1|snseat_v1)$/.test(e.key || "")){ kick(); ciKick(); } });
    document.addEventListener("visibilitychange", function(){ if(!document.hidden){ kick(); watch(); } });
  }
})();
