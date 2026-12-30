/* 쌤 노트 v2.248 · 컴시간 변동 시간표 학교에서 함께 받기 (첫 화면에서 동작 · shared/schoolset.js 다음, 업무판 board/ClassInfo.gs 의 "ci" 통로를 그대로 씀)
   - 컴시간알리미를 읽는 PC(ttcomci.js, 도우미 0.8 이상)가 바뀐 시간표를 잠가 업무판에 올리고, 다른 선생님 기기는 업무판이 연결되어 있으면 저절로 받습니다. 누를 것이 없습니다.
   - 올리는 것: 주별 요일·교시·반 번호와 컴시간 자료를 받은 때. 선생님 이름 대신 공용 비밀번호로 만든 표(mark)를 쓰고, 전체를 AES-GCM으로 잠급니다. 과목·학생·교사 번호는 올리지 않습니다.
   - id·관리 열쇠·잠금 열쇠는 공용 비밀번호에서 각 기기가 스스로 만듭니다(PBKDF2). 묶음은 하나뿐이고 26시간 뒤 업무판이 읽기를 거절합니다.
   - 더 옛 자료는 새 자료를 덮지 않습니다. 학교에서 끄기: 관리 → 학교 정보 → 컴시간 변동 함께 받기 (tt_school_v1.cshare = "off").
   - 기록(이 기기에만, 동기화 안 됨): ttshr_st {chk, sig, fileAt, until, n, of, up, why} · ttshr_pc(이 PC가 읽은 컴시간 파일 시각) · ttshr_say(하루 한 번 알림) */
var TTShare = window.TTShare || (function(){
  "use strict";
  if(!window.TT || !window.TTSet || TT.classroom) return null;
  var GAP = 10 * 60000, HOUR = 3600000, ITER = 310000, enc = new TextEncoder(), busy = null, mem = null;
  function LS(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function LSset(k, v){ try{ if(v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); }catch(e){} }
  function st(){ try{ return JSON.parse(LS("ttshr_st") || "null") || {}; }catch(e){ return {}; } }
  function keep(o){ var S = Object.assign(st(), o); LSset("ttshr_st", JSON.stringify(S)); try{ window.dispatchEvent(new Event("tt-comci-state")); }catch(e){} return S; }
  function b64u(u){ var t = ""; for(var i = 0; i < u.length; i++) t += String.fromCharCode(u[i]); return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64u(s){ s = String(s).replace(/-/g, "+").replace(/_/g, "/"); while(s.length % 4) s += "="; var t = atob(s), u = new Uint8Array(t.length); for(var i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; }
  function hex(b){ return Array.prototype.map.call(b, function(x){ return ("0" + x.toString(16)).slice(-2); }).join(""); }
  function pipe(u, C){ return new Response(new Blob([u]).stream().pipeThrough(new C("gzip"))).arrayBuffer().then(function(b){ return new Uint8Array(b); }); }
  function off(){ return TT.school.load().cshare === "off"; }
  function conn(){
    if(TTSet.room() || !window.crypto || !crypto.subtle || typeof CompressionStream === "undefined") return null;
    var c = TTSet.board(); return c.url && c.pw && !/^rk_/.test(c.pw) ? c : null;
  }

  /* 공용 비밀번호 → 칸 번호·관리 열쇠·잠금 열쇠·이름 표 열쇠 */
  function keys(c){
    if(mem && mem.pw === c.pw) return mem.p;
    var p = crypto.subtle.importKey("raw", enc.encode(String(c.pw).normalize("NFC")), "PBKDF2", false, ["deriveBits"])
      .then(function(k){ return crypto.subtle.deriveBits({name: "PBKDF2", hash: "SHA-256", salt: enc.encode("ssamnote-comci-share-v1"), iterations: ITER}, k, 256); })
      .then(function(root){
        function part(n){ var a = enc.encode(n), u = new Uint8Array(32 + a.length); u.set(new Uint8Array(root)); u.set(a, 32); return crypto.subtle.digest("SHA-256", u).then(function(b){ return new Uint8Array(b); }); }
        return Promise.all([part("id"), part("ok"), part("box"), part("name")]);
      }).then(function(r){
        return Promise.all([crypto.subtle.importKey("raw", r[2], "AES-GCM", false, ["encrypt", "decrypt"]), crypto.subtle.importKey("raw", r[3], {name: "HMAC", hash: "SHA-256"}, false, ["sign"])])
          .then(function(k){ return {id: hex(r[0]).slice(0, 12), ok: hex(r[1]).slice(0, 32), box: k[0], name: k[1]}; });
      });
    mem = {pw: c.pw, p: p}; return p;
  }
  function mark(K, name){ return crypto.subtle.sign("HMAC", K.name, enc.encode(String(name || "").normalize("NFC").replace(/\s+/g, ""))).then(function(b){ return hex(new Uint8Array(b)).slice(0, 16); }); }
  function marks(K, L){ return Promise.all(L.map(function(n){ return mark(K, n); })); }
  function lock(K, o){
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return pipe(enc.encode(JSON.stringify(o)), CompressionStream).then(function(z){ return crypto.subtle.encrypt({name: "AES-GCM", iv: iv}, K.box, z); })
      .then(function(ct){ var u = new Uint8Array(12 + ct.byteLength); u.set(iv); u.set(new Uint8Array(ct), 12); return b64u(u); });
  }
  function unlock(K, s){
    var u = unb64u(s);
    return crypto.subtle.decrypt({name: "AES-GCM", iv: u.slice(0, 12)}, K.box, u.slice(12)).then(function(z){ return pipe(new Uint8Array(z), DecompressionStream); })
      .then(function(b){ return JSON.parse(new TextDecoder().decode(b)); });
  }

  /* ── 올리기: 이 PC가 읽은 컴시간 자료 (전체 교사 시간표의 60% 넘게 찾았을 때만) ── */
  function mine(){
    var at = +(LS("ttshr_pc") || 0), C = TT.store.get(TTComciAuto.CHG, null);
    return at && C && C.src === "pc" && C.fileAt === at && C.n >= 3 && C.n >= C.of * 0.6 ? C : null;
  }
  function put(c, K, C){
    var L = C.names || [], P = {v: 1, fileAt: Math.min(C.fileAt, Date.now()), n: C.n, of: C.of, days: {}, t: {}}, mn = TTComciAuto.thisMon(), W = Object.keys(C.weeks).filter(function(w){ return w >= mn; });
    W.forEach(function(w){ P.days[w] = C.days[w] || []; });
    return marks(K, L).then(function(H){
      H.forEach(function(h, i){
        if(H.indexOf(h) !== H.lastIndexOf(h)) return;                            // 이름이 같은 분은 서로 바뀔 수 있어 뺌
        P.t[h] = {}; W.forEach(function(w){ if(C.weeks[w][L[i]]) P.t[h][w] = C.weeks[w][L[i]]; });
      });
      return lock(K, P);
    }).then(function(blob){
      if(blob.length > 45000) throw new Error("BIG");
      return TTSet.api("ci", {op: "put", id: K.id, ok: K.ok, blob: blob, until: Date.now() + 25.9 * HOUR}, c);
    }).then(function(r){ keep({up: Date.now(), upAt: C.fileAt, fileAt: P.fileAt, until: +r.until || 0, n: C.n, of: C.of, why: "", msg: ""}); });
  }

  /* ── 받기 ── */
  function good(P){ return !!(P && P.v === 1 && P.t && P.days && +P.fileAt > 0 && P.fileAt < Date.now() + HOUR); }
  function fits(W, t){                                                          // 이름만 믿지 않고 내 기본 시간표와도 절반은 맞는지
    var b = Object.keys(t.slots).filter(function(k){ return +(t.slots[k] && t.slots[k].cls) > 100; }); if(b.length < 4) return false;
    return W.some(function(w){ var L = b.filter(function(k){ return w.days.indexOf(+k.charAt(0)) >= 0; }); return L.length > 3 && L.filter(function(k){ var x = w.slots[k]; return x && x.cls === +t.slots[k].cls; }).length >= L.length / 2; });
  }
  function clean(o){ var r = {}; Object.keys(o || {}).forEach(function(k){ var c = +o[k]; if(/^[1-5]-[1-9]$/.test(k) && c > 100 && c < 1000) r[k] = c; }); return r; }
  function take(K, P){
    var A = TT.store.get("tt_alltt_v1", null), L = A && Array.isArray(A.teachers) ? A.teachers.map(function(x){ return x.name; }) : [], me = TT.school.load().teacher, mn = TTComciAuto.thisMon();
    var mons = Object.keys(P.days).filter(function(w){ return /^\d{4}-\d{2}-\d{2}$/.test(w) && w >= mn && (P.days[w] || []).length; }).sort();
    return Promise.all([marks(K, L), me ? mark(K, me) : ""]).then(function(R){
      var H = R[0], C = TT.store.get(TTComciAuto.CHG, null);
      if(L.length && !(C && (TTComciAuto.older(P.fileAt, C.fileAt) || C.fileAt === P.fileAt && C.src === "pc"))){          // 다른 선생님 (회의 시간 찾기)
        var N = {weeks: {}, days: {}, at: Date.now(), fileAt: P.fileAt, of: L.length, src: "board"}, got = {};
        mons.forEach(function(w){ N.days[w] = P.days[w]; N.weeks[w] = {}; H.forEach(function(h, i){ var x = P.t[h] && P.t[h][w]; if(!x || H.indexOf(h) !== H.lastIndexOf(h)) return; N.weeks[w][L[i]] = clean(x); got[L[i]] = 1; }); });
        N.names = Object.keys(got); N.n = N.names.length;
        TT.store.set(TTComciAuto.CHG, N); try{ window.dispatchEvent(new Event("tt-comci-all")); }catch(e){}
      }
      var t = TT.timetable.load(), X = R[1] && P.t[R[1]];
      if(!me) return "me"; if(!t) return "base"; if(!X) return "absent";
      var W = mons.filter(function(w){ return X[w]; }).map(function(w){ var s = {}, c = clean(X[w]); Object.keys(c).forEach(function(k){ s[k] = {cls: c[k], subj: ""}; }); return {mon: w, days: P.days[w], slots: s}; });
      if(W.length && !fits(W, t)) return "match";
      var M = TTComciAuto.last(); if(M.ok && M.src === "pc" && M.fileAt === P.fileAt) return "";          // 내 다른 기기(PC)에서 같은 자료로 이미 맞춤
      TTComciAuto.apply({ok: true, fileAt: P.fileAt, weeks: W}, "board"); return "";
    });
  }
  var WHY = {me: "설정에 내 이름이 없어 내 시간표를 찾지 못했어요.", base: "기본 시간표가 아직 없어요. 학기초 세팅에서 받아 주세요.", absent: "학교에서 받은 자료에 내 시간표가 없어요. 설정의 내 이름이 교직원 명렬과 같은지 봐 주세요.",
    match: "받은 시간표가 내 기본 시간표와 많이 달라 반영하지 않았어요. 기본 시간표가 지금 것인지 봐 주세요."};

  function run(force){
    if(busy) return busy;
    var c = conn(); if(!c || off() || !window.TTComciAuto || navigator.onLine === false) return Promise.resolve(null);
    var S = st(), C = mine(), fresh = C && S.upAt !== C.fileAt; if(!force && !fresh && Date.now() - (S.chk || 0) < GAP) return Promise.resolve(null);
    keep({chk: Date.now()});
    busy = keys(c).then(function(K){
      return TTSet.api("ci", {op: "get", id: K.id, peek: 1}, c).then(function(r){
        var t = TT.timetable.load() || {}, A = TT.store.get("tt_alltt_v1", null) || {}, sig = [K.id, r.at, TT.school.load().teacher, t.updatedAt || 0, A.at || 0].join("|");
        if(!force && !C && S.sig === sig) return null;                          // 바뀐 것이 없음
        return unlock(K, r.blob).then(function(P){ return good(P) ? P : null; }, function(){ return null; }).then(function(P){
          if(C && (!P || C.fileAt > P.fileAt || C.fileAt === P.fileAt && r.until - Date.now() < 10 * HOUR)) return put(c, K, C);
          if(!P) return null;
          if(C && C.fileAt === P.fileAt){ keep({fileAt: P.fileAt, until: r.until, n: P.n, of: P.of, upAt: C.fileAt, why: "", msg: ""}); return null; }
          keep({fileAt: P.fileAt, until: r.until, n: P.n, of: P.of, upAt: C ? C.fileAt : S.upAt});
          return take(K, P).then(function(why){ keep({sig: sig, why: why, msg: WHY[why] || ""}); });
        });
      }, function(e){
        if(C && /찾지 못했|시간이 지났/.test(String(e && e.message))) return put(c, K, C);   // 아직 아무도 올리지 않았거나 하루가 지남
        throw e;
      });
    }).catch(function(){ if(C) keep({upAt: C.fileAt}); }).then(function(){ busy = null; say(); });
    return busy;
  }

  /* 오늘 자료를 아직 못 받았으면 하루 한 번만 알림 (수업 있는 날 9시 이후) */
  function stale(){
    var M = TTComciAuto.last(), S = st(), at = Math.max(M.fileAt || 0, S.fileAt || 0); if(!at) return 0;
    return new Date(at).toDateString() === new Date().toDateString() ? 0 : at;
  }
  function say(){
    var d = new Date(), at = stale(), day = d.toDateString(); if(!at || d.getHours() < 9 || d.getHours() > 16 || LS("ttshr_say") === day || Date.now() - at > 30 * 24 * HOUR || !TT.timetable.day().length) return;
    var y = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
    if(((TT.store.get("tt_calendar_v1", null) || {}).events || []).some(function(e){ return e.d === y && e.k === "off"; })) return;
    LSset("ttshr_say", day); var a = new Date(at);
    TT.ui.toast("오늘 컴시간 변동을 아직 받지 못했어요. 지금 시간표는 " + (a.getMonth() + 1) + "/" + a.getDate() + " " + ("0" + a.getHours()).slice(-2) + ":" + ("0" + a.getMinutes()).slice(-2) + " 자료예요.", null, null, 9000);
  }
  /* 관리: 업무판에 올라간 것 지우기 */
  function wipe(){ var c = conn(); return c ? keys(c).then(function(K){ return TTSet.api("ci", {op: "del", id: K.id, ok: K.ok}, c); }) : Promise.resolve(null); }

  function tick(){ if(document.visibilityState === "visible") run(); }
  function boot(){
    if(window.top !== window) return;
    setTimeout(tick, 5000); setInterval(tick, 60000);
    document.addEventListener("visibilitychange", tick); window.addEventListener("tt-comci-all", tick);
  }
  return {run: run, state: st, off: off, wipe: wipe, WHY: WHY, boot: boot};
})();
if(window.TTShare && !/\/apps\//.test(location.pathname)) TTShare.boot();
