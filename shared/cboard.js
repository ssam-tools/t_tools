/* 쌤 노트 · 우리 반 칠판 — 선생님 기기 쪽 (PLAN_교실화면 1·2단계, v2.82)
   교실 전자칠판의 '우리 반 화면'에 보낼 것을 만들고 보냅니다. 화면은 shared/croom.js(칠판 쪽)가 그립니다.
   · 반 열쇠: 담임 기기가 만드는 작은 보관함(반 칠판 칸). 칠판 기기는 이 열쇠만 가짐 → 선생님 보관함(기록·상담·금고)은 칠판에서 열 수 없음.
   · 보내는 것은 '표시 허용 목록'뿐: 반 이름·학교 이름·교시 시각·반 시간표(과목·담당 교사)·학사일정(2주)·급식 학교 코드·알림장·긴급 전달.
     학생 이름은 보내지 않습니다. 알림장·긴급 전달 글에 우리 반 학생 이름이 있으면 보내기 전에 번호로 바꿉니다(명단 대조는 이 기기 안에서만).
   · 저장 "tt_cboard_v1" (내 보관함으로 휴대폰·교무실 PC가 함께 씀, 교실 기기로는 가지 않음)
       {v:1, rooms:{"301":{id,k,auth,at}}, notes:{"301":[{id,t,pin,until,at}]}, urg:{"301":{id,t,at,ack,w10}}, dev:{"301":{seen,v}}, phr:[자주 쓰는 문구]}
   · 화면: apps/room/ (우리 반 칠판) · 검색창 칩 [🏫 우리 반 칠판에]·[📢 칠판 긴급] (shared/pocket.js) · 수업 리모컨 [📢 긴급 전달] */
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
  function load(){ var o = TT.store.get(KEY, null); o = o && typeof o === "object" ? o : {}; o.v = 1; ["rooms", "notes", "urg", "dev"].forEach(function(k){ if(!o[k] || typeof o[k] !== "object") o[k] = {}; }); if(!Array.isArray(o.phr)) o.phr = PHR.slice(); return o; }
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
      notes: notesOf(cls).map(function(n){ return {id: n.id, t: n.t, pin: !!n.pin, until: n.until}; }),
      last: u && Date.now() - u.at < 30 * 60000 ? {id: u.id, t: u.t, at: u.at} : null};
  }
  function hashOf(s){ var h = 0; for(var i = 0; i < s.length; i++){ h = (h * 31 + s.charCodeAt(i)) | 0; } return String(h) + ":" + s.length; }

  /* ── 보내기 ── */
  var busy = {};
  function remoteObj(cls, n){ var u = load().urg[cls]; return {u: u && Date.now() - u.at < 30 * 60000 ? {id: u.id, t: u.t, at: u.at, by: u.by || ""} : null, n: n || Date.now()}; }
  function publish(cls, force){
    cls = cls || myCls(); var r = room(cls); if(!r || !personal()) return Promise.resolve({skip: true});
    if(busy[cls]) return busy[cls];
    var snap = snapshot(cls), txt = JSON.stringify(snap), h = hashOf(txt), HK = "ttcb_pub_" + cls;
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
    L.push({id: uid(), t: text, pin: !!opt.pin, until: opt.until || untilOf(text), at: Date.now()});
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
        return Vt.pairOk({code: code, cred: x.cred, cls: cls, label: label(cls), by: TT.school.load().teacher}).then(function(y){ if(y.error) return y; try{ localStorage.removeItem("ttcb_pub_" + cls); }catch(e){} return publish(cls, true).then(function(){ return {ok: true}; }); });
      });
    }).catch(function(e){ return {error: e.message}; });
  }
  function pairNo(code){ return V().then(function(Vt){ return Vt.pairOk({code: code, no: true}); }); }
  /* 원격 해제: 반 열쇠를 없앰 → 그 반 칠판은 다음 확인 때 '연결이 해제됐어요' */
  function unlink(cls){
    cls = cls || myCls(); var r = room(cls); if(!r) return Promise.resolve({ok: true});
    return V().then(function(Vt){ return Vt.cbWipe(r); }).then(function(x){ gone(cls); var o = load(); delete o.dev[cls]; delete o.urg[cls]; save(o); return x; });
  }

  /* ── 검색창 칩 (shared/pocket.js 가 부름) ── */
  var CUE = /준비물|가져|챙겨|까지|제출|내일|모레|오늘|알림|전달|반장|교무실|학년실|모여|모이|이동|운동장|체육복|강당|과학실|음악실|자습|종례|조회|청소|당번|안내|동의서|회신/;
  function rows(q){
    var t = String(q || "").replace(/\s+/g, " ").trim(), cls = myCls();
    if(!cls || t.length < 3 || !room(cls)) return [];
    var urg = /^(긴급|칠판\s*긴급)\s*[:：]/.test(t), pre = /^(칠판|알림장|우리\s*반\s*칠판)\s*[:：]/.test(t);
    var body = t.replace(/^(긴급|칠판\s*긴급|칠판|알림장|우리\s*반\s*칠판)\s*[:：]\s*/, "");
    if(!body || (!urg && !pre && !CUE.test(t))) return [];
    var sc = short(cls), out = [];
    function nb(){ return '<b>' + esc(body.slice(0, 50)) + '</b>'; }
    var nRow = {ic: "🏫", tx: "우리 반 칠판에 · " + nb(), sub: sc + " 알림장 · " + (function(u){ return u === today() ? "오늘까지" : u.slice(5).replace("-", "/") + "까지"; })(untilOf(body)) + " · 누르면 칠판에 떠요", rec: 1, go: function(){ guard(body, function(x){ addNote(x).then(done("🏫 " + sc + " 칠판 알림장에 올렸어요")); }); }};
    var uRow = {ic: "📢", tx: "칠판 긴급 · " + nb(), sub: sc + " 칠판 전체 화면으로 바로 · 학생이 [확인했어요]를 누르면 알려 드려요", rec: 1, go: function(){ guard(body, function(x){ urgent(x).then(done("📢 " + sc + " 칠판에 띄웠어요 — 확인하면 알려 드릴게요")); }); }};
    out = urg ? [uRow, nRow] : [nRow, uRow];
    return out;
  }
  function done(msg){ return function(x){ if(x && x.error) TT.ui.toast(x.error === "nodev" ? "우리 반 칠판이 아직 연결되지 않았어요." : "칠판에 보내지 못했어요 · " + x.error); else TT.ui.toast(msg); try{ if(window.TT_SBAR && TT_SBAR.clearSearch) TT_SBAR.clearSearch(); }catch(e){} }; }

  window.TT_CBOARD = {load: load, myCls: myCls, label: label, short: short, room: room, notes: notesOf, snapshot: snapshot, publish: publish,
    addNote: addNote, editNote: editNote, untilOf: untilOf, urgent: urgent, urgClose: urgClose, state: state, watch: watch,
    pairLook: pairLook, pairOk: pairOk, pairNo: pairNo, unlink: unlink, rows: rows, guard: guard, nameHits: nameHits, toNumbers: toNumbers, hm: hm, PHR: PHR,
    setMute: function(on, cls){ cls = cls || myCls(); var o = load(); o.mute = o.mute || {}; o.mute[cls] = !!on; save(o); return publish(cls, true); },
    savePhr: function(L){ var o = load(); o.phr = (L || []).map(function(x){ return String(x).trim().slice(0, 40); }).filter(Boolean).slice(0, 10); save(o); }};

  /* ── 자동: 이 기기를 열 때·자료가 바뀔 때 칠판 묶음을 맞춤 (바뀐 게 없으면 보내지 않음) ── */
  if(personal()){
    var pT = null;
    var kick = function(){ clearTimeout(pT); pT = setTimeout(function(){ if(room()) publish(); }, 4000); };
    kick(); watch();
    window.addEventListener("storage", function(e){ if(/^tt_(alltt|timetable|calendar|school|cboard|roster)_v1$/.test(e.key || "")) kick(); });
    document.addEventListener("visibilitychange", function(){ if(!document.hidden){ kick(); watch(); } });
  }
})();
