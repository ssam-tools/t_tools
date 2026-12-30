/* 쌤 노트 v2.98 · 🧑‍🎓 우리 반 학생·학부모 연락처 (PLAN_연락처 3~7단계 · 학년부장 나눔은 clsshare.js)
   - 담임만 아는 '우리 반 연락처 비밀번호'로 이 기기 안에서 잠가(AES-GCM 256 · PBKDF2 31만 번) 담습니다.
   - ☁ 선택(기본 꺼짐): 내 보관함으로 PC↔휴대폰 맞추기 — 잠긴 글자를 보관함 열쇠로 한 번 더 잠가 업무판에 올림. 학생별로 나중에 고친 쪽이 남고, 지운 것도 전해짐.
   - 저장 이름 ttcls_v1 (tt_ 밖) → 전체 백업·보관함 동기화·학교 세팅에 들어가지 않습니다. 비밀번호는 어디에도 저장하지 않습니다.
   - 3분 쓰지 않거나, 1분 넘게 다른 화면에 가 있으면 다시 잠깁니다. 교실 기기에서는 열 수 없습니다.
   - 자유 메모 칸은 없습니다. 찾기(전체 검색)·AI·인쇄에 번호가 들어가지 않습니다.
   - 휴대폰: 📞 전화 · 💬 문자 (링크는 누르는 순간에만 만듦) · 뒷번호 4자리로 누구인지 찾기.
   - 👆 지문·기기 잠금으로 열기(선택): 기기 인증기가 지문 확인 뒤에만 내주는 값(WebAuthn PRF)으로 비밀번호를 잠가 둠 → 지문 없이는 저장된 것을 풀 수 없음.
     이 방식을 지원하지 않는 기기에서는 켜지지 않음. 원하면 금고 문구(교직원 휴대폰)도 함께 담아 한 번에 엶.
   TT_CLS: 저장소(만들기·열기·저장·지우기) + render(칸): 화면 */
(function(){
  "use strict";
  if(window.TT_CLS) return;
  var KEY = "ttcls_v1", KW = "ttcls_wa", KS = "ttcls_sync", BOX = "tt_clsbook_v1", APP = "ssamnote-class", ITER = 310000, IDLE = 3 * 60000, AWAY = 60000, MINPW = 10;
  var enc = new TextEncoder(), dec = new TextDecoder();
  var mem = null, timer = 0, hidAt = 0, subs = [], dlgs = [];
  /* v2.169 휴대폰 간편 열기: ① 전화·문자 앱에 갔다 와도 10분 안이면 그대로(ttct_keep.c, 휴대폰만 기본 켬) ② 오늘 일과 동안 열어 두기(ttct_keep.d = 잠길 때각, 앱을 보고 있는 동안 안 잠김).
     기기 밖으로 나가지 않는 설정이며(tt_ 밖) 백업에 들어가지 않습니다. */
  function keepCfg(){ var k = null; try{ k = JSON.parse(localStorage.getItem("ttct_keep") || "null"); }catch(e){} k = k || {}; var ph = false; try{ ph = window.matchMedia("(max-width:760px), (pointer:coarse)").matches; }catch(e){} return {c: ph && k.c !== 0, d: ph ? +k.d || 0 : 0}; }
  function idleMs(){ var k = keepCfg(); return k.d > Date.now() ? Math.max(k.d - Date.now(), 1000) : IDLE; }
  function awayMs(){ var k = keepCfg(); return k.c || k.d > Date.now() ? 10 * 60000 : AWAY; }

  /* ── 저장소 ── */
  function J(s){ try{ return JSON.parse(s); }catch(e){ return null; } }
  function raw(){ try{ return J(localStorage.getItem(KEY)); }catch(e){ return null; } }
  function room(){ var d = null; try{ d = localStorage.getItem("ttv_device"); }catch(e){} return !!(window.TT && TT.classroom) || d === "classroom"; }
  function b64(u8){ var s = ""; for(var i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
  function unb64(s){ var b = atob(s), u = new Uint8Array(b.length); for(var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function keyOf(pass, salt, iter){
    return crypto.subtle.importKey("raw", enc.encode(String(pass).normalize("NFC")), "PBKDF2", false, ["deriveKey"]).then(function(base){
      return crypto.subtle.deriveKey({name: "PBKDF2", hash: "SHA-256", salt: salt, iterations: iter}, base, {name: "AES-GCM", length: 256}, false, ["encrypt", "decrypt"]);
    });
  }
  function schoolYear(t){ var d = new Date(t); return d.getMonth() >= 2 ? d.getFullYear() : d.getFullYear() - 1; }
  function norm(d){ d = d || {}; return {v: 1, cls: String(d.cls || ""), born: +d.born || 0, yr: +d.yr || (d.born ? schoolYear(+d.born) : 0), shares: Array.isArray(d.shares) ? d.shares : [], list: Array.isArray(d.list) ? d.list : [], gone: d.gone && typeof d.gone === "object" ? d.gone : {}}; }
  function write(d, key, salt, rev, meta){
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.encrypt({name: "AES-GCM", iv: iv, additionalData: enc.encode(APP)}, key, enc.encode(JSON.stringify(d))).then(function(ct){
      var cur = raw(); if(rev && (!cur || cur.rev !== rev)) throw new Error("CONFLICT");
      var env = {v: 1, salt: b64(salt), iter: ITER, iv: b64(iv), ct: b64(new Uint8Array(ct)), pwAt: meta && meta.pwAt || 0, cut: meta && meta.cut || 0, prev: meta && meta.prev || [], yr: d.yr || schoolYear(Date.now()), sh: (d.shares || []).filter(function(x){ return !x.off; }).length, rev: Date.now() + "-" + Math.random().toString(36).slice(2, 6)};
      localStorage.setItem(KEY, JSON.stringify(env));
      return env.rev;
    });
  }
  function create(pass, d, prev, cut){
    if(room()) return Promise.reject(new Error("ROOM"));
    if(String(pass).length < MINPW) return Promise.reject(new Error("SHORT"));
    var salt = crypto.getRandomValues(new Uint8Array(16)), data = norm(d), meta = {pwAt: Date.now(), cut: cut || 0, prev: (prev || []).slice(-8)};
    if(!data.born) data.born = Date.now();
    if(!data.yr) data.yr = schoolYear(Date.now());
    return keyOf(pass, salt, ITER).then(function(k){ return write(data, k, salt, null, meta).then(function(rev){ mem = {d: data, k: k, salt: salt, rev: rev, meta: meta}; touch(); fire(); return data; }); });
  }
  function open(pass){
    if(room()) return Promise.reject(new Error("ROOM"));
    var e = raw(); if(!e || !e.ct) return Promise.reject(new Error("EMPTY"));
    var salt = unb64(e.salt);
    return keyOf(pass, salt, +e.iter || ITER).then(function(k){
      return unseal(e, k).then(function(d){ mem = {d: d, k: k, salt: salt, rev: e.rev, meta: {pwAt: e.pwAt || 0, cut: e.cut || 0, prev: e.prev || []}}; touch(); fire(); return mem.d; });
    });
  }
  function unseal(e, k){
    return crypto.subtle.decrypt({name: "AES-GCM", iv: unb64(e.iv), additionalData: enc.encode(APP)}, k, unb64(e.ct))
      .then(function(pt){ return norm(J(dec.decode(new Uint8Array(pt)))); }, function(){ throw new Error("PASS"); });
  }
  /* 쓰기는 한 줄로 세움(저장과 맞추기가 겹치지 않게) */
  var chain = Promise.resolve();
  function queue(job){ var p = chain.then(job); chain = p.catch(function(){}); return p; }
  function put(data){ var m = mem; if(!m) return Promise.reject(new Error("LOCKED")); return write(data, m.k, m.salt, m.rev, m.meta).then(function(rev){ m.rev = rev; m.d = data; return data; }); }
  function idOf(e){ return e.no + "|" + String(e.name || "").replace(/\s+/g, ""); }
  function body(e){ return JSON.stringify([e.no, e.name, e.s || "", e.g || [], e.first || ""]); }
  /* 저장: 바뀐 학생에는 고친 때를, 지운 학생은 '지움'을 남김 */
  function save(d){
    return queue(function(){
      if(!mem) throw new Error("LOCKED");
      var data = norm(d), now = Date.now(), old = {}; mem.d.list.forEach(function(e){ old[idOf(e)] = e; });
      var keep = {};
      data.list.forEach(function(e){ var k = idOf(e), o = old[k]; keep[k] = 1; if(!o || body(o) !== body(e)) e.at = Math.max(now, (data.gone[k] || 0) + 1); });
      Object.keys(old).forEach(function(k){ if(!keep[k]) data.gone[k] = Math.max(now, (old[k].at || 0) + 1); });
      return put(data).then(function(x){ touch(); return x; });
    });
  }
  /* 두 판 합치기: 학생마다 나중에 고친 쪽 · 지운 뒤에 다시 고친 것만 되살아남 */
  function join(a, b){
    var gone = {}, map = {}, order = [];
    [a, b].forEach(function(d){ Object.keys(d.gone).forEach(function(k){ gone[k] = Math.max(gone[k] || 0, d.gone[k]); }); });
    [a, b].forEach(function(d){ d.list.forEach(function(e){ var k = idOf(e), o = map[k];
      if(!o){ map[k] = e; order.push(k); } else if((e.at || 0) > (o.at || 0)) map[k] = e;
      else if(!e.at && !o.at){ var x = JSON.parse(JSON.stringify(o)); if(!x.s) x.s = e.s; if(!x.g.length) x.g = e.g; map[k] = x; } }); });
    var born = a.born && b.born ? Math.min(a.born, b.born) : a.born || b.born;
    var S = {}, so = []; [a, b].forEach(function(d){ (d.shares || []).forEach(function(x){ var id = x.cred.id, o = S[id]; if(!o){ S[id] = JSON.parse(JSON.stringify(x)); so.push(id); } else if((x.off || 0) > (o.off || 0)) o.off = x.off; }); });
    return {v: 1, cls: a.cls || b.cls, born: born, yr: Math.max(a.yr || 0, b.yr || 0), shares: so.map(function(i){ return S[i]; }), gone: gone, list: order.filter(function(k){ return !(gone[k] && gone[k] >= (map[k].at || 0)); }).map(function(k){ return map[k]; })};
  }
  function canon(d){ return JSON.stringify([d.cls, d.born, d.yr, (d.shares || []).map(function(x){ return x.cred.id + ":" + (x.off || 0); }).sort(), d.list.map(function(e){ return [idOf(e), e.at || 0, body(e)]; }).sort(), Object.keys(d.gone).sort().map(function(k){ return [k, d.gone[k]]; })]); }

  /* ── ☁ 내 보관함으로 맞추기 (선택) ── */
  var sy = {st: "", at: 0, msg: "", remote: null}, syncing = null;
  function syncOn(){ try{ return localStorage.getItem(KS) === "1"; }catch(e){ return false; } }
  function syncSet(v){ try{ if(v) localStorage.setItem(KS, "1"); else localStorage.removeItem(KS); }catch(e){} if(!v) sy = {st: "", at: 0, msg: "", remote: null}; }
  function vaultP(){
    if(!window.TT_VAULT && !(window.TT && TT.vault)) return Promise.reject(new Error("NOVAULT"));
    return new Promise(function(ok, no){ var n = 0; (function w(){ if(window.TT_VAULT) return ok(window.TT_VAULT()); if(++n > 40) return no(new Error("NOVAULT")); setTimeout(w, 100); })(); })
      .then(function(v){ var s = v.status(); if(s.mode !== "personal" || !s.id) throw new Error("NOVAULT"); return v; });
  }
  function fetchBox(v){ return v.rget(BOX, 0).then(function(r){ if(!r || r.error) throw new Error("NET:" + (r && r.error || "")); return r.obj || null; }); }
  function sendBox(v, obj){ return v.rsend(BOX, obj).then(function(r){ if(!r || r.error) throw new Error("NET:" + (r && r.error || "")); }); }
  function sync(){
    if(!mem || !syncOn() || room()) return Promise.resolve(sy);
    if(syncing) return syncing;
    sy.st = "busy"; paintSync();
    syncing = queue(function(){
      return vaultP().then(function(v){
        return fetchBox(v).then(function(r){
          if(!mem) return;
          function push(){ return sendBox(v, raw()); }
          function done(){ sy = {st: "ok", at: Date.now(), msg: "", remote: null}; }
          if(!r) return push().then(done);
          // '보관함에서도 지우기'의 때(wiped·cut)보다 먼저 만든 자료는 여기서도 지움. 새로 올린 판에도 그 때를 남겨 늦게 켠 기기에 전함
          var cut = r.wiped || r.cut || 0;
          if(cut && (mem.d.born || 0) < cut){ wipeHere(); toast("다른 기기에서 '보관함에서도 지우기'를 해서 이 기기의 우리 반 연락처도 지웠어요"); if(alive()) draw(); return; }
          var newCut = cut > (mem.meta.cut || 0); if(newCut) mem.meta.cut = cut;
          if(r.wiped) return put(mem.d).then(push).then(done);
          if(r.salt !== b64(mem.salt)){
            if((mem.meta.prev || []).indexOf(r.salt) >= 0) return push().then(done);   // 이 기기에서 비밀번호를 바꾼 뒤
            sy = {st: "needpw", at: 0, msg: "", remote: r}; return;
          }
          return unseal(r, mem.k).then(function(rd){
            if(!mem) return;
            var m = join(mem.d, rd), changed = canon(m) !== canon(mem.d);
            return (changed || newCut ? put(m) : Promise.resolve()).then(function(){ if(canon(m) !== canon(rd) || (mem.meta.cut || 0) > (r.cut || 0)) return push(); }).then(function(){ done(); sy.changed = changed; });
          });
        });
      });
    }).catch(function(e){ var m = String(e && e.message || e); sy = {st: "err", at: sy.at, msg: m === "NOVAULT" ? "보관함 연결이 필요해요" : "지금은 맞추지 못했어요", remote: null}; })
      .then(function(){ syncing = null; paintSync(); if(sy.changed){ sy.changed = false; if(mem && !editing && !dlgs.length) draw(); } return sy; });
    return syncing;
  }
  /* 보관함에 있는 판을 그 비밀번호로 받아 이 기기 것과 합침 */
  function adopt(env, pass){
    var salt = unb64(env.salt);
    return keyOf(pass, salt, +env.iter || ITER).then(function(k){
      return unseal(env, k).then(function(rd){
        return queue(function(){
          var had = mem ? mem.d : null, data = had ? join(had, rd) : rd, meta = {pwAt: env.pwAt || 0, cut: env.cut || 0, prev: env.prev || []};
          return write(data, k, salt, null, meta).then(function(rev){ if(!mem || b64(mem.salt) !== env.salt) waOff(); mem = {d: data, k: k, salt: salt, rev: rev, meta: meta}; syncSet(true); sy = {st: "", at: 0, msg: "", remote: null}; touch(); return data; });
        });
      });
    });
  }
  function boxGet(){ return vaultP().then(fetchBox); }
  /* 이 기기에서 맞추기를 직접 켤 때: 예전에 '모두 지우기'를 했어도 지금 이 기기 자료는 새 자료로 올림 */
  function turnOn(){
    return vaultP().then(fetchBox).then(function(r){
      var cut = r && (r.wiped || r.cut) || 0;
      return queue(function(){ if(!mem) throw new Error("LOCKED"); if(cut && (mem.d.born || 0) < cut){ mem.d.born = Date.now(); mem.meta.cut = cut; return put(mem.d); } });
    }).then(function(){ syncSet(true); sy.st = ""; return sync(); });
  }
  /* 이 기기 것으로 보관함을 덮음 (보관함 비밀번호를 모를 때) */
  function overwrite(){ return vaultP().then(function(v){ return sendBox(v, raw()); }); }
  function wipeEverywhere(){ return vaultP().then(function(v){ return sendBox(v, {wiped: Date.now()}); }).then(function(){ wipeHere(); }); }
  function repass(oldPass, newPass){
    if(String(newPass).length < MINPW) return Promise.reject(new Error("SHORT"));
    return open(oldPass).then(function(){ if(!syncOn()) return null; return sync().then(function(s){ if(s.st !== "ok") throw new Error("NOSYNC"); }); })   // 맞춘 뒤에만 바꿔야 다른 기기 것이 안 사라짐
      .then(function(){ var old = raw(); return create(newPass, mem.d, (old.prev || []).concat(old.salt), old.cut); })
      .then(function(x){ waOff(); sync(); return x; });   // 비밀번호가 바뀌면 지문 열기는 다시 켜기
  }

  /* ── 👆 지문·기기 잠금 (WebAuthn PRF) ── */
  function waInfo(){ try{ var w = J(localStorage.getItem(KW)); return w && w.id && w.ct ? w : null; }catch(e){ return null; } }
  function waOff(){ try{ localStorage.removeItem(KW); }catch(e){} }
  function waAvail(){
    if(room() || !window.PublicKeyCredential || !PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) return Promise.resolve(false);
    return PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(function(){ return false; });
  }
  function rnd(n){ return crypto.getRandomValues(new Uint8Array(n)); }
  function prfOf(c){ var r = c && c.getClientExtensionResults && c.getClientExtensionResults(); return r && r.prf && r.prf.results && r.prf.results.first || null; }
  function prfGet(id, salt){
    return navigator.credentials.get({publicKey: {challenge: rnd(32), allowCredentials: [{type: "public-key", id: id}], userVerification: "required", timeout: 60000, extensions: {prf: {eval: {first: salt}}}}})
      .then(function(c){ var v = prfOf(c); if(!v) throw new Error("NOPRF"); return v; }, function(){ throw new Error("WA"); });
  }
  function prfKey(v){ return crypto.subtle.digest("SHA-256", v).then(function(h){ return crypto.subtle.importKey("raw", h, "AES-GCM", false, ["encrypt", "decrypt"]); }); }
  /* 켜기: 비밀번호(와 선택한 금고 문구)가 맞는지 먼저 확인 */
  function waEnable(pass, safePass){
    if(room()) return Promise.reject(new Error("ROOM"));
    var salt = rnd(32), id;
    return open(pass).then(function(){ return safePass && window.TT_SAFE ? TT_SAFE.open(safePass, false).catch(function(e){ throw new Error("SAFE:" + TT_SAFE.errText(e)); }) : null; })
      .then(function(){
        return navigator.credentials.create({publicKey: {challenge: rnd(32), rp: {name: "쌤 노트"}, user: {id: rnd(16), name: "ssamnote-class", displayName: "쌤 노트 연락처"},
          pubKeyCredParams: [{type: "public-key", alg: -7}, {type: "public-key", alg: -257}], authenticatorSelection: {authenticatorAttachment: "platform", userVerification: "required", residentKey: "required", requireResidentKey: true},
          timeout: 60000, extensions: {prf: {eval: {first: salt}}}}}).catch(function(){ throw new Error("WA"); });
      }).then(function(c){
        id = new Uint8Array(c.rawId);
        var r = c.getClientExtensionResults ? c.getClientExtensionResults() : {};
        var v = prfOf(c); if(v) return v;
        if(r.prf && r.prf.enabled === false) throw new Error("NOPRF");
        return prfGet(id, salt);
      }).then(prfKey).then(function(k){
        var iv = rnd(12);
        return crypto.subtle.encrypt({name: "AES-GCM", iv: iv, additionalData: enc.encode(APP)}, k, enc.encode(JSON.stringify({c: pass, s: safePass || ""}))).then(function(ct){
          localStorage.setItem(KW, JSON.stringify({id: b64(id), salt: b64(salt), iv: b64(iv), ct: b64(new Uint8Array(ct)), safe: !!safePass}));
          touch();
        });
      });
  }
  function waSecret(){
    var w = waInfo(); if(!w || room()) return Promise.reject(new Error("WA"));
    return prfGet(unb64(w.id), unb64(w.salt)).then(prfKey).then(function(k){
      return crypto.subtle.decrypt({name: "AES-GCM", iv: unb64(w.iv), additionalData: enc.encode(APP)}, k, unb64(w.ct)).then(function(pt){ return J(dec.decode(new Uint8Array(pt))); }, function(){ throw new Error("WA"); });
    });
  }
  function openSafeWith(p){
    if(!p || !window.TT_SAFE) return Promise.resolve(false);
    return TT_SAFE.open(p, false).then(function(){ return true; });
  }
  function waOpen(){
    return waSecret().then(function(x){
      return open(x.c).then(function(d){ openSafeWith(x.s).catch(function(){}); return d; }, function(e){ if(String(e.message) === "PASS") waOff(); throw e; });
    });
  }
  function waSafe(){ return waSecret().then(function(x){ if(!x.s) throw new Error("WA"); return openSafeWith(x.s); }); }
  function data(){ return mem ? JSON.parse(JSON.stringify(mem.d)) : null; }
  function touch(){ if(!mem) return; clearTimeout(timer); timer = setTimeout(close, idleMs()); }
  function close(){ var was = !!mem; mem = null; clearTimeout(timer); dlgs.splice(0).forEach(function(d){ d.innerHTML = ""; try{ d.close(); }catch(e){} d.remove(); }); if(was) fire(); }
  function wipeHere(){ try{ localStorage.removeItem(KEY); }catch(e){} try{ TT.store.set(STAR, []); }catch(e){} waOff(); syncSet(false); close(); fire(); }
  function fire(){ subs.forEach(function(f){ try{ f(); }catch(e){} }); }
  document.addEventListener("visibilitychange", function(){
    if(document.hidden){ hidAt = Date.now(); if(mem){ clearTimeout(timer); timer = setTimeout(close, awayMs()); } }
    else if(mem){ if(hidAt && Date.now() - hidAt > awayMs()) close(); else { touch(); changed(); } }
  });
  window.addEventListener("pagehide", close);
  window.addEventListener("storage", function(e){ if(e.key === KEY || e.key === null) close(); });
  function errText(e){
    var m = String(e && e.message || e);
    if(/^SAFE:/.test(m)) return m.slice(5);
    return {NOSTOP: "학년부장 나눔을 끝내지 못했어요. 인터넷을 확인하고 다시 해 주세요.", NOSTOP2: "학교 → 연락처 화면에서 해 주세요.", NOVAULT: "먼저 이 기기를 보관함에 '내 기기'로 연결해 주세요. (설정 → 기기 연결)", NOSYNC: "보관함과 맞춘 뒤에 바꿀 수 있어요. 인터넷을 확인하고, 위에 새 비밀번호 알림이 있으면 먼저 받아 주세요.", WA: "지문·기기 잠금 확인을 하지 못했어요. 비밀번호로 열어 주세요.", NOPRF: "이 기기·브라우저는 안전한 지문 열기를 지원하지 않아요. 비밀번호로 열어 주세요.", ROOM: "교실 기기(공용)에서는 열 수 없어요.", SHORT: "비밀번호는 " + MINPW + "자 이상으로 정해 주세요.", PASS: "비밀번호가 맞지 않아요.", EMPTY: "아직 만든 연락처가 없어요.",
            LOCKED: "다시 잠겼어요. 비밀번호를 넣고 해 주세요.", CONFLICT: "다른 창에서 먼저 바꿨어요. 다시 열어 주세요."}[m] || (/^NET:/.test(m) ? "보관함에 연결하지 못했어요. " + m.slice(4) : "") || "저장하지 못했어요. 이 기기의 저장 공간을 확인해 주세요.";
  }

  /* ── 번호·표 읽기 ── */
  function digits(v){ return String(v == null ? "" : v).replace(/\D/g, ""); }
  function fmtPhone(v){
    var d = digits(v); if(!d) return "";
    if(/^82/.test(d)) d = "0" + d.slice(2); if(/^1[016789]\d{7,8}$/.test(d)) d = "0" + d;       // 엑셀이 앞 0을 지운 경우
    if(!/^0\d{8,10}$/.test(d)) return null;
    return d.replace(/^(02|0\d{2,3}?)(\d{3,4})(\d{4})$/, "$1-$2-$3");
  }
  function nk(s){ return String(s == null ? "" : s).replace(/\s+/g, ""); }
  var TEL = "(휴대폰|휴대전화|핸드폰|전화|연락처|HP)?(번호)?";
  var HEAD = [["no", /^(번호|번|학생번호)$/], ["hb", /^(학번)$/], ["name", /^(성명|이름|학생명|학생이름|학생성명)$/],
    ["s", new RegExp("^학생" + TEL + "$", "i")], ["f", new RegExp("^(부|아버지|부친)" + TEL + "$", "i")], ["m", new RegExp("^(모|어머니|모친)" + TEL + "$", "i")],
    ["r1", /^(보호자1?)?관계1?$/], ["r2", /^(보호자2)?관계2$|^보호자2관계$/], ["g2", new RegExp("^보호자2" + TEL + "$", "i")], ["g1", new RegExp("^보호자1?" + TEL + "$", "i")],
    ["s0", /^(휴대폰|휴대전화|핸드폰|전화번호|연락처)(번호)?$/], ["first", /^(먼저연락|우선연락|먼저연락할분)$/]];
  var REL = /^(부|모|아버지|어머니|조부|조모|할아버지|할머니|형|누나|언니|오빠|친척|기타|보호자)$/;
  function relName(v){ v = nk(v); return {"아버지": "부", "어머니": "모", "할아버지": "조부", "할머니": "조모"}[v] || v.slice(0, 6); }
  /* 표(행·열) → {list:[{no,name,s,g:[{r,p}],first,bad:[]}], header} */
  function parse(rows){
    rows = (rows || []).map(function(r){ return (r || []).map(function(c){ return String(c == null ? "" : c).trim().replace(/^"|"$/g, ""); }); }).filter(function(r){ return r.some(Boolean); });
    var h = -1, m = null;
    for(var i = 0; i < Math.min(rows.length, 10) && h < 0; i++){
      var mm = {};
      rows[i].forEach(function(v, ci){ var t = nk(v).replace(/[().]/g, ""); for(var k = 0; k < HEAD.length; k++) if(HEAD[k][1].test(t)){ if(mm[HEAD[k][0]] == null) mm[HEAD[k][0]] = ci; break; } });
      if(mm.name != null){ h = i; m = mm; }
    }
    var out = [];
    rows.slice(h + 1).forEach(function(row){
      var o = {no: 0, name: "", s: "", g: [], first: "", bad: []}, G = [];
      function ph(v, label){ if(!v) return ""; var p = fmtPhone(v); if(p === null){ o.bad.push(label + " 번호 모양"); return ""; } return p; }
      if(m){
        var c = function(k){ return m[k] == null ? "" : row[m[k]] || ""; };
        o.name = nk(c("name")); o.no = parseInt(c("no"), 10) || 0;
        if(!o.no && /^\d{5}$/.test(c("hb"))) o.no = +c("hb").slice(3);
        o.s = ph(c("s") || c("s0"), "학생");
        if(c("f")) G.push({r: "부", p: ph(c("f"), "부")});
        if(c("m")) G.push({r: "모", p: ph(c("m"), "모")});
        if(c("g1")) G.push({r: relName(c("r1")) || "보호자", p: ph(c("g1"), "보호자1")});
        if(c("g2")) G.push({r: relName(c("r2")) || "보호자", p: ph(c("g2"), "보호자2")});
        o.first = nk(c("first"));
      }else{
        var rel = "", seq = [];
        row.join("\t").split(/[\t,]| {1,}/).filter(Boolean).forEach(function(v){
          if(/^\d{1,2}$/.test(v) && !o.no) o.no = +v;
          else if(/^[\d\-+.]{8,}$/.test(v)){ seq.push({r: rel, v: v}); rel = ""; }
          else if(REL.test(v)) rel = relName(v);
          else if(!o.name && /^[가-힣]{2,5}$/.test(v)) o.name = v;
        });
        seq.forEach(function(x){ if(!x.r && !o.s && !G.length) o.s = ph(x.v, "학생"); else G.push({r: x.r || "보호자", p: ph(x.v, x.r || "보호자")}); });
      }
      G = G.filter(function(x){ return x.p; });
      if(G.length > 2) o.bad.push("보호자는 두 분까지");
      o.g = G.slice(0, 2);
      if(o.name || o.s || o.g.length) out.push(o);
    });
    return {list: out, header: !!m};
  }
  /* 우리 반 명렬과 맞춤: 이름이 하나뿐이면 이름으로, 같은 이름이 여럿이면 번호까지. 못 맞추면 why */
  function match(list, students){
    var used = {};
    return list.map(function(o){
      var x = Object.assign({}, o, {why: "", ok: true});
      if(!students.length){ if(!x.name || !x.no){ x.ok = false; x.why = "번호와 이름이 모두 있어야 해요"; } }
      else{
        var L = students.filter(function(s){ return nk(s.name) === x.name; });
        var hit = L.length === 1 ? L[0] : L.filter(function(s){ return +s.no === +x.no; })[0];
        if(!x.name){ x.ok = false; x.why = "이름이 없어요"; }
        else if(!L.length){ var byNo = students.filter(function(s){ return +s.no === +x.no; })[0]; x.ok = false; x.why = byNo ? x.no + "번은 명렬에 " + byNo.name : "우리 반 명렬에 없는 이름"; }
        else if(!hit){ x.ok = false; x.why = "같은 이름이 있어 번호가 필요해요"; }
        else { if(x.no && +hit.no !== +x.no) x.bad = x.bad.concat("번호는 명렬의 " + hit.no + "번으로"); x.no = +hit.no; x.name = hit.name; }
      }
      var k = x.no + "|" + nk(x.name); if(x.ok){ if(used[k]){ x.ok = false; x.why = "같은 학생이 두 줄"; } used[k] = 1; }
      if(x.ok && !x.s && !x.g.length){ x.ok = false; x.why = "넣을 번호가 없어요"; }
      return x;
    });
  }
  function find(list, no, name){
    var L = list.filter(function(e){ return nk(e.name) === nk(name); });
    return L.filter(function(e){ return +e.no === +no; })[0] || (L.length === 1 ? L[0] : null);
  }
  function firstOf(o){   // 표의 '먼저 연락' 글자 → "s" | "g0" | "g1" | ""
    var t = o.first; if(!t) return "";
    if(/학생|본인/.test(t)) return "s";
    if(/보호자?2/.test(t)) return "g1"; if(/보호자?1/.test(t)) return "g0";
    var i = o.g.map(function(g){ return g.r; }).indexOf(relName(t)); return i >= 0 ? "g" + i : "";
  }
  /* 새로 넣은 값만 덮어씀(빈칸은 그대로). 보호자는 같은 관계끼리 */
  function merge(old, o){
    var e = old ? JSON.parse(JSON.stringify(old)) : {no: o.no, name: o.name, s: "", g: [], first: ""};
    e.no = o.no; e.name = o.name; if(o.s) e.s = o.s;
    o.g.forEach(function(g, i){
      var j = e.g.map(function(x){ return x.r; }).indexOf(g.r);
      if(j < 0 && e.g.length < 2) j = e.g.length; if(j < 0) j = Math.min(i, 1);
      e.g[j] = {r: g.r, p: g.p};
    });
    var f = firstOf({first: o.first, g: e.g}); if(f) e.first = f;
    return e;
  }

  /* ── 화면 ── */
  var box = null, sel = "", q = "", editing = false, flash = "", fq = "";
  function phone(){ return window.matchMedia("(max-width:760px), (pointer:coarse)").matches; }
  function roleName(e, k){ return k === "s" ? "학생" : (e.g[+k.charAt(1)] || {}).r || "보호자"; }
  function numOf(e, k){ return k === "s" ? e.s : (e.g[+k.charAt(1)] || {}).p || ""; }
  function keysOf(e){ return !e ? [] : ["s"].concat(e.g.map(function(x, i){ return "g" + i; })).filter(function(k){ return numOf(e, k); }); }
  /* 찾기: 숫자(4자리 이상)면 번호 끝자리, 아니면 이름 */
  function lookup(t){
    var d = digits(t), isNum = /^[\d\s\-]+$/.test(t);
    if(!t) return null;
    var out = [];
    people().forEach(function(p){
      if(isNum){ if(d.length >= 4) keysOf(p.e).forEach(function(k){ if(digits(numOf(p.e, k)).slice(-d.length) === d) out.push({p: p, k: k}); }); }
      else if(p.name.indexOf(nk(t)) >= 0) out.push({p: p, k: ""});
    });
    return {num: isNum, short: isNum && d.length < 4, list: out};
  }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function toast(t){ if(window.TT && TT.ui && TT.ui.toast) TT.ui.toast(t); }
  function home(){ try{ return TT.roster.home(); }catch(e){ return null; } }
  function css(){
    if(document.getElementById("clsCss")) return;
    var s = document.createElement("style"); s.id = "clsCss";
    s.textContent = ".cl{display:flex;flex-direction:column;gap:8px;min-height:0;flex:1 1 0}"
      + ".clh{display:flex;gap:6px;align-items:center;flex-wrap:wrap;flex:none}.clh .sp{flex:1}.clh b{font-size:15px}.clh small{color:var(--sub);font-size:12.5px}"
      + ".clb{display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,330px);gap:10px;min-height:0;flex:1 1 0}"
      + ".clg{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:6px;align-content:start;overflow:auto;min-height:0}"
      + ".clg button{font:inherit;font-size:14px;display:flex;gap:7px;align-items:center;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:10px;padding:0 9px;min-height:40px;cursor:pointer;text-align:left;min-width:0}"
      + ".clg button i{font-style:normal;font-size:12px;color:var(--sub);min-width:16px;text-align:right}.clg button span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
      + ".clg button.none{border-style:dashed;color:var(--sub)}.clg button.on{border-color:var(--accent);background:var(--accent-soft,#e6f0fa);font-weight:700}.clg button.hit{box-shadow:0 0 0 2px var(--accent)}.clg button.out{background:#fff6da;color:#6d4a00}"
      + ".clc{border:1px solid var(--line);border-radius:14px;background:var(--card);padding:12px 14px;overflow:auto;min-height:0;display:flex;flex-direction:column;gap:8px;align-self:start;max-height:100%;box-sizing:border-box}"
      + ".clc h3{margin:0;font-size:17px;display:flex;gap:8px;align-items:center}.clc h3 span{flex:1}.clc .x{display:none}"
      + ".clc .r{display:flex;gap:8px;align-items:baseline;border-top:1px dashed var(--line);padding-top:8px}.clc .r i{font-style:normal;font-size:12.5px;color:var(--sub);min-width:54px}.clc .r b{font-size:18px;font-variant-numeric:tabular-nums}.clc .m{font-size:13px;color:var(--sub);line-height:1.6;margin:0}"
      + ".clc label{display:flex;flex-direction:column;gap:3px;font-size:12.5px;color:var(--sub)}.clc input,.clc select,.cld input[type=password]{font:inherit;font-size:15px;height:38px;border:1px solid var(--line);border-radius:10px;padding:0 10px;background:var(--card);color:var(--ink);min-width:0}"
      + ".clc .two{display:grid;grid-template-columns:78px minmax(0,1fr);gap:6px}.clc .acts{display:flex;gap:6px;flex-wrap:wrap}.er{color:var(--danger,#c0392b);font-size:13px}"
      + ".clq{font:inherit;font-size:14px;height:36px;border:1px solid var(--line);border-radius:999px;padding:0 12px;width:180px;background:var(--card);color:var(--ink)}"
      + ".clf{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:13px;color:var(--sub);flex:none}.clf[hidden]{display:none}.clf button{font:inherit;font-size:13.5px;font-weight:700;border:1px solid var(--accent);background:var(--accent-soft,#e6f0fa);color:var(--ink);border-radius:999px;padding:5px 12px;cursor:pointer}"
      + ".clc .r .go{margin-left:auto;display:flex;gap:6px;align-self:center}.clc .r .go button{font-size:20px;width:48px;height:44px;border:1px solid var(--line);border-radius:12px;background:var(--accent-soft,#e6f0fa);cursor:pointer}"
      + ".clx{width:min(430px,94vw)}.clx p{margin:6px 0 0}.clx form{display:flex;gap:6px;margin-top:6px}.clx input{font:inherit;font-size:15px;height:40px;width:100%;min-width:0;box-sizing:border-box;border:1px solid var(--line,#dde3ea);border-radius:10px;padding:0 10px;background:var(--card,#fff);color:var(--ink)}.clx form .btn{flex:none}.clx .clw{width:100%;margin-top:4px}"
      + ".clx .btn{font:inherit;font-size:14px;border:1px solid var(--line,#dde3ea);background:var(--card,#fff);color:var(--ink);border-radius:10px;min-height:38px;padding:0 12px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}.clx .btn.primary{background:var(--accent,#2f6fb5);border-color:var(--accent,#2f6fb5);color:#fff;font-weight:700}"
      + ".clx .cr{display:flex;gap:8px;align-items:center;border-top:1px dashed var(--line,#dde3ea);padding:7px 0}.clx .cr i{font-style:normal;font-size:12.5px;opacity:.7;min-width:48px}.clx .cr b{font-size:18px;flex:1;font-variant-numeric:tabular-nums}.clx .cr button{font-size:20px;width:48px;height:44px;border:1px solid var(--line,#dde3ea);border-radius:12px;background:var(--accent-soft,#e6f0fa);cursor:pointer}"
      + ".clx .clog{margin-top:8px;background:var(--accent-soft,#e6f0fa);border-radius:10px;padding:8px 10px;font-size:13px;display:flex;flex-direction:column;gap:4px}.clx .clog div{display:flex;gap:6px;align-items:center}.clx .clog span{flex:1;min-width:0}.clx .clog button{border:0;background:none;cursor:pointer;color:inherit;opacity:.6}"
      + ".clx .cch{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px}.clx .cch i{font-style:normal;font-size:12.5px;opacity:.7;min-width:30px}.clx .cch button{font:inherit;font-size:14px;border:1px solid var(--line,#dde3ea);background:var(--card,#fff);color:var(--ink);border-radius:999px;padding:6px 13px;cursor:pointer}.clx .cch button[aria-pressed=true]{background:var(--accent,#2f6fb5);border-color:var(--accent,#2f6fb5);color:#fff;font-weight:700}"
      + ".cly{background:#fff3c4;color:#5c3f00;border-radius:10px;padding:6px 10px}.cly button{color:#5c3f00}.shk{display:flex;gap:8px;align-items:flex-start;font-size:13.5px;margin:8px 0;text-align:left}.cld .shk input{width:18px;height:18px;flex:none;margin:2px 0 0;padding:0}"
      + ".shr{display:flex;gap:8px;align-items:center;border-top:1px dashed var(--line,#dde3ea);padding:7px 0}.shr span{flex:1;display:flex;flex-direction:column}.shr small{opacity:.7;font-size:12.5px}.shf{display:flex;gap:6px;margin-top:6px}.clx .shf input{letter-spacing:4px;font-size:18px}"
      + ".shn{font-size:44px;font-weight:800;letter-spacing:5px;text-align:center;color:var(--accent,#2f6fb5);padding:10px 0}.clh .shc.on{background:var(--accent,#2f6fb5);border-color:var(--accent,#2f6fb5);color:#fff}"
      + ".cpw{border-top:1px dashed var(--line,#dde3ea);padding:8px 0 2px}.cpw summary{cursor:pointer;font-size:13.5px;font-weight:700;min-height:30px}.cpw>div{display:flex;flex-direction:column;gap:6px;padding-top:6px}"
      + "@media (max-width:420px){.clh .btn .pl{display:none}.clh{column-gap:4px}.clh .btn-sm{padding-left:9px;padding-right:9px}}"
      + ".clsy.warn{background:#fff3c4;color:#5c3f00}"
      + ".cwa{display:flex;flex-direction:column;gap:6px;border-top:1px dashed var(--line);margin-top:10px;padding-top:10px;font-size:13.5px}.cwa p{margin:0}.cwa input{font:inherit;font-size:15px;height:38px;border:1px solid var(--line);border-radius:10px;padding:0 10px;background:var(--card,#fff);color:var(--ink)}"
      + ".cld{border:0;border-radius:16px;padding:16px;width:min(720px,94vw);max-height:90dvh;box-sizing:border-box;background:var(--card,#fff);color:var(--ink)}.cld h3{margin:0 0 6px}.cld p{margin:0 0 8px;font-size:13px;color:var(--sub);line-height:1.6}"
      + ".cld textarea{width:100%;box-sizing:border-box;height:130px;font:13px ui-monospace,Consolas,monospace;border:1px solid var(--line);border-radius:10px;padding:8px;white-space:pre;background:var(--card,#fff);color:var(--ink)}"
      + ".cld .tb{max-height:34dvh;overflow:auto;margin-top:8px}.cld table{width:100%;border-collapse:collapse;font-size:12.5px}.cld td,.cld th{padding:4px 5px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}.cld tr.w{background:#fff3c4;color:#5c3f00}"
      + ".cld .acts{display:flex;gap:8px;justify-content:flex-end;margin-top:10px;flex-wrap:wrap;align-items:center}.cld .acts .sp{flex:1}"
      + "#cln label.note{display:flex;flex-direction:row;gap:8px;align-items:flex-start;text-align:left}#cln input[type=checkbox]{width:18px;height:18px;min-height:0;flex:none;margin:1px 0 0;padding:0}"
      + "@media (max-width:760px){.cld .acts .er:not(:empty){flex-basis:100%;order:-1}.clh .ft{display:none}.clh:has(.clsy) .pl{display:none}.clq{order:9;width:100%}.clc .r{flex-wrap:nowrap}.clc .r i{min-width:44px}.clc .r b{font-size:17px}.clh .btn{padding:0 9px;font-size:13px}.clb{grid-template-columns:minmax(0,1fr)}.clg{grid-template-columns:repeat(3,minmax(0,1fr))}.clc{position:fixed;left:0;right:0;bottom:0;z-index:60;border-radius:18px 18px 0 0;max-height:78dvh;box-shadow:0 -8px 30px rgba(0,0,0,.22);padding-bottom:calc(16px + env(safe-area-inset-bottom))}.clc.empty{display:none}.clc .x{display:inline-block}.cld .tb table{font-size:11.5px}}"
      + "/* v2.140 우리 반 격자 → 한 줄 목록(교직원·내선과 같은 모양) */"
      + ".clg,.clg{grid-template-columns:minmax(0,1fr)}.clg{gap:0;border:1px solid var(--line);border-radius:16px;background:var(--card);padding:0 12px;align-self:start}"
      + ".clg button{border:0;border-top:1px dashed var(--line);border-radius:0;background:transparent;min-height:44px;padding:0;gap:10px}.clg button:first-child{border-top:0}"
      + ".clg button i{font-size:var(--stu-no-row,12.5px);min-width:22px;text-align:left}.clg button span{font-size:var(--stu-name-row,15px);font-weight:600}"
      + ".clg button.none{border-style:none;border-top:1px dashed var(--line);color:var(--sub)}.clg button.none:first-child{border-top:0}.clg button.none span{font-weight:400}"
      + ".clg button.on{background:var(--accent-soft,#e6f0fa);margin:0 -12px;padding:0 12px;width:calc(100% + 24px)}.clg button.out{background:#fff6da}"
      + "@media (max-width:760px){.clg{grid-template-columns:minmax(0,1fr)}}"
      + "@media print{.cl,.cld{display:none!important}}";
    document.head.appendChild(s);
  }
  function render(el){ css(); box = el; draw(); }
  function alive(){ return box && box.isConnected; }
  function draw(){
    if(!alive()) return;
    if(room()){ box.innerHTML = '<div class="msg">교실 기기(공용)에서는 우리 반 연락처를 열 수 없어요.</div>'; return; }
    if(mem) return drawOpen();
    if(raw()) return drawLocked();
    drawNew();
  }
  function waButton(){ return waInfo() ? '<button type="button" class="btn primary" id="clw">👆 지문·기기 잠금으로 열기</button>' : ""; }
  function drawNew(){
    var H = home();
    box.innerHTML = '<form class="lock" id="cln" autocomplete="off"><b><i class=tti data-ic=owl></i>우리 반 연락처 만들기</b>'
      + '<span class="note">' + (H && H.students.length ? esc(H.name) + " " + H.students.length + "명" : "우리 반 명렬이 없어도 만들 수 있어요") + " · 학생·보호자 번호를 이 기기에 잠가 담아요</span>"
      + '<input type="password" id="cp1" placeholder="새 우리 반 연락처 비밀번호 (' + MINPW + '자 이상)" aria-label="새 비밀번호" autocomplete="off">'
      + '<input type="password" id="cp2" placeholder="한 번 더" aria-label="새 비밀번호 확인" autocomplete="off">'
      + '<label class="note"><input type="checkbox" id="cok"> 학교의 수집·이용 동의 범위 안에서 담임 업무에만 쓰며, 개인정보보호 담당의 안내를 따르겠어요</label>'
      + '<span class="er" id="cle"></span><button type="submit" class="btn primary">만들기</button>'
      + '<span class="note">비밀번호는 어디에도 저장하지 않아요. 잊으면 지우고 다시 붙여 넣어야 해요.</span><button type="button" class="btn" id="cimp"><i class=tti data-ic=cloud></i>다른 기기에서 만든 연락처 가져오기</button></form>';
    document.getElementById("cimp").onclick = importBox;
    document.getElementById("cln").onsubmit = function(e){
      e.preventDefault(); var a = document.getElementById("cp1").value, b = document.getElementById("cp2").value, E = document.getElementById("cle");
      if(a.length < MINPW){ E.textContent = errText(new Error("SHORT")); return; }
      if(a !== b){ E.textContent = "두 번 넣은 비밀번호가 달라요."; return; }
      if(!document.getElementById("cok").checked){ E.textContent = "아래 확인에 표시해 주세요."; return; }
      E.textContent = "만드는 중…"; sel = ""; editing = false; syncSet(false);
      create(a, {cls: H ? H.name : ""}).then(function(){ draw(); paste(); }, function(x){ E.textContent = errText(x); });
    };
  }
  function drawLocked(){
    box.innerHTML = '<form class="lock" id="clk" autocomplete="off"><b><i class=tti data-ic=student></i>우리 반 연락처</b>' + waButton() + '<input type="password" id="clp" placeholder="우리 반 연락처 비밀번호" aria-label="우리 반 연락처 비밀번호" autocomplete="off"><span class="er" id="cle"></span><button type="submit" class="btn' + (waInfo() ? "" : " primary") + '">열기</button>'
      + yearBand(false) + '<span class="note">3분 쓰지 않으면 다시 잠겨요</span><button type="button" class="btn btn-sm" id="clf">비밀번호를 잊었어요</button></form>';
    var i = document.getElementById("clp"); if(!waInfo()) i.focus();
    var w = document.getElementById("clw");
    if(w) w.onclick = function(){ var E = document.getElementById("cle"); E.textContent = "기기 확인 중…"; sel = ""; editing = false; waOpen().then(opened, function(x){ if(!alive()) return; draw(); var E2 = document.getElementById("cle"); if(E2) E2.textContent = errText(x); }); };
    document.getElementById("clk").onsubmit = function(e){
      e.preventDefault(); var E = document.getElementById("cle"); if(!i.value) return; E.textContent = "여는 중…"; sel = ""; editing = false;
      var pv = i.value; open(pv).then(function(){ if(typeof TT_CLS.onPass === "function") try{ TT_CLS.onPass(pv, "class"); }catch(e2){} opened(); }, function(x){ E.textContent = errText(x); });
    };
    document.getElementById("clf").onclick = function(){ if(confirm("비밀번호는 되살릴 수 없어요.\n이 기기의 우리 반 연락처를 지우고 새로 만들까요?" + (raw() && raw().sh ? "\n(학년부장과 나눈 것은 정한 기간까지 남아요. 학년부장께 [받기 그만]을 부탁해 주세요.)" : ""))){ wipeHere(); draw(); } };
  }
  /* 내용이 바뀐 뒤·연 뒤: 보관함 맞추기 → 학년부장과 나눈 것 다시 올리기 */
  function changed(){ return sync().then(function(){ if(mem && window.TT_CLSH) return TT_CLSH.tick(); }); }
  function opened(){ draw(); changed(); }
  /* 학년 마무리: 지난 학년(old) · 2월(soon) */
  function yearState(){ var e = raw(); if(!e) return ""; var now = new Date(); if(e.yr && e.yr < schoolYear(now.getTime())) return "old"; return now.getMonth() === 1 ? "soon" : ""; }
  function yearBand(open_){
    var y = yearState(); if(!y) return "";
    return '<div class="clf cly"><span><i class=tti data-ic=calendar></i>' + (y === "old" ? "<b>지난 학년 연락처</b>예요. 다 썼으면 지워 주세요." : "2월 말에 학년이 끝나요. 새 학년 전에 마무리해 주세요.") + "</span>"
      + (open_ ? '<button type="button" data-c="finish"><i class=tti data-ic=broom></i>학년 마무리</button>' + (y === "old" ? '<button type="button" data-c="keep">올해 것이 맞아요</button>' : "") : " (열면 마무리할 수 있어요)") + "</div>";
  }
  function stopShares(){ var d = data(); if(!d || !d.shares.some(function(x){ return !x.off; })) return Promise.resolve(); if(!window.TT_CLSH) return Promise.reject(new Error("NOSTOP2")); return TT_CLSH.stopAll(); }
  function finish(){
    var n = (data().shares || []).filter(function(x){ return !x.off; }).length, nl = logAll().list.length;
    var d = dialog('<h3><i class=tti data-ic=broom></i>학년 마무리</h3><p>아래를 한 번에 해요. <b>되살릴 수 없어요.</b></p><p>· 우리 반 연락처 지우기' + (syncOn() ? " (이 기기와 보관함)" : " (이 기기)") + (n ? "<br>· 학년부장 나눔 " + n + "건 끝내기" : "") + "</p>"
      + (nl ? '<label class="shk"><input type="checkbox" id="fl" checked> 연락 기록 ' + nl + "건도 지우기</label>" : "") + "<p>다른 기기에서 보관함 맞추기를 켜지 않았다면 그 기기에서도 한 번 지워 주세요.</p>"
      + '<div class="acts"><span class="sp er"></span><button type="button" class="btn" data-w="x">취소</button><button type="button" class="btn primary" data-w="go">지우기</button></div>');
    d.onclick = function(ev){
      var w = ev.target.closest("[data-w]"); if(!w) return; if(w.dataset.w === "x"){ d.close(); return; }
      var E = d.querySelector(".er"), cb = d.querySelector("#fl"), logsToo = cb && cb.checked; w.disabled = true; E.textContent = "마무리하는 중…";
      stopShares().then(function(){ return syncOn() ? wipeEverywhere() : wipeHere(); }).then(function(){ if(logsToo) logPut({v: 1, list: []}); d.close(); draw(); toast("🧹 학년 마무리를 했어요. 수고하셨어요!"); }, function(x){ w.disabled = false; E.textContent = errText(x); });
    };
  }
  /* 좁은 화면에서는 아이콘만(.ft 숨김) */
  function syncText(){
    if(!syncOn()) return "";
    var x = sy.st === "busy" ? ["☁…", "맞추는 중"] : sy.st === "ok" ? ["☁✓", new Date(sy.at).toTimeString().slice(0, 5) + " 맞춤"] : sy.st === "err" ? ["⚠☁", sy.msg] : sy.st === "needpw" ? ["⚠🔑", "비밀번호 확인"] : ["☁", "맞추기"];
    return x[0] + '<span class="ft"> ' + esc(x[1]) + "</span>";
  }
  function paintSync(){
    if(!alive()) return;
    var b = box.querySelector("[data-c=sync]"); if(b){ b.innerHTML = syncText(); b.title = b.textContent; b.classList.toggle("warn", sy.st === "err" || sy.st === "needpw"); }
  }
  /* 보관함의 연락처가 다른 비밀번호(다른 기기에서 만들었거나 바꿈)일 때 */
  function askRemote(env){
    var d = dialog('<h3><i class=tti data-ic=cloud></i>보관함의 연락처 비밀번호</h3><p>보관함에 있는 연락처가 이 기기와 <b>다른 비밀번호</b>로 잠겨 있어요. 다른 기기에서 쓰는 비밀번호를 넣으면 두 자료를 합치고, 이 기기도 그 비밀번호를 써요.</p>'
      + '<input type="password" id="rp" placeholder="다른 기기의 우리 반 연락처 비밀번호" autocomplete="off" style="font:inherit;font-size:15px;height:40px;width:100%;box-sizing:border-box;border:1px solid var(--line);border-radius:10px;padding:0 10px">'
      + '<div class="acts"><button type="button" class="btn btn-sm" data-w="over">모르겠어요 · 이 기기 것으로 덮기</button><span class="sp er"></span><button type="button" class="btn" data-w="x">닫기</button><button type="button" class="btn primary" data-w="ok">합치기</button></div>');
    var E = d.querySelector(".er"), i = d.querySelector("#rp"); i.focus();
    function go(){ if(!i.value) return; E.textContent = "여는 중…"; adopt(env, i.value).then(function(){ d.close(); draw(); changed(); }, function(x){ E.textContent = errText(x); }); }
    i.onkeydown = function(ev){ if(ev.key === "Enter") go(); };
    d.onclick = function(ev){
      var w = ev.target.closest("[data-w]"); if(!w) return; var k = w.dataset.w;
      if(k === "x") d.close(); else if(k === "ok") go();
      else if(confirm("보관함의 연락처를 버리고 이 기기의 연락처로 바꿀까요?")){ E.textContent = "올리는 중…"; overwrite().then(function(){ d.close(); sy.st = ""; sync(); }, function(x){ E.textContent = errText(x); }); }
    };
  }
  function importBox(){
    var E = document.getElementById("cle"); E.textContent = "보관함을 확인하는 중…";
    boxGet().then(function(env){
      if(!alive()) return;
      if(!env || env.wiped){ E.textContent = "보관함에 아직 연락처가 없어요. 먼저 만든 기기에서 ⚙ → ☁ 맞추기를 켜 주세요."; return; }
      E.textContent = "";
      var d = dialog('<h3><i class=tti data-ic=cloud></i>보관함에서 가져오기</h3><p>다른 기기에서 정한 <b>우리 반 연락처 비밀번호</b>를 넣으세요. 가져온 뒤에는 두 기기가 저절로 맞춰져요.</p>'
        + '<input type="password" id="ip" placeholder="우리 반 연락처 비밀번호" autocomplete="off" style="font:inherit;font-size:15px;height:40px;width:100%;box-sizing:border-box;border:1px solid var(--line);border-radius:10px;padding:0 10px">'
        + '<div class="acts"><span class="sp er"></span><button type="button" class="btn" data-w="x">닫기</button><button type="button" class="btn primary" data-w="ok">가져오기</button></div>');
      var er = d.querySelector(".er"), i = d.querySelector("#ip"); i.focus();
      function go(){ if(!i.value) return; er.textContent = "여는 중…"; adopt(env, i.value).then(function(){ d.close(); sel = ""; editing = false; draw(); changed(); }, function(x){ er.textContent = errText(x); }); }
      i.onkeydown = function(ev){ if(ev.key === "Enter") go(); };
      d.onclick = function(ev){ var w = ev.target.closest("[data-w]"); if(!w) return; if(w.dataset.w === "x") d.close(); else go(); };
    }, function(x){ if(alive()) E.textContent = errText(x); });
  }
  /* 명렬 순서대로 + 명렬에 없는 저장 항목 */
  function people(){
    var d = mem.d, H = home(), S = H ? H.students.slice().sort(function(a, b){ return a.no - b.no; }) : [], used = [];
    var L = S.map(function(s){ var e = find(d.list, s.no, s.name); if(e && used.indexOf(e) >= 0) e = null; if(e) used.push(e); return {key: s.no + "|" + nk(s.name), no: s.no, name: s.name, e: e, out: false}; });
    d.list.filter(function(e){ return used.indexOf(e) < 0; }).sort(function(a, b){ return a.no - b.no; }).forEach(function(e){ L.push({key: e.no + "|" + nk(e.name), no: e.no, name: e.name, e: e, out: !!S.length}); });
    return L;
  }
  function has(e){ return !!(e && (e.s || e.g.some(function(g){ return g && g.p; }))); }
  function drawOpen(){
    var L = people(), H = home(), n = L.filter(function(p){ return has(p.e); }).length, nOut = L.filter(function(p){ return p.out; }).length;
    box.innerHTML = '<div class="cl"><div class="clh"><b>' + esc(H ? H.name : mem.d.cls || "우리 반") + '</b><small>' + L.length + "명 · 번호 있음 " + n + (nOut ? " · 명렬에 없음 " + nOut : "") + (flash ? " · " + esc(flash) : "") + '</small><span class="sp"></span>'
      + (syncOn() ? '<button type="button" class="btn btn-sm clsy" data-c="sync" aria-label="보관함과 맞추기">' + syncText() + "</button>" : "")
      + '<input type="search" class="clq" placeholder="🔎 이름·뒷번호 4자리" aria-label="이름이나 번호 뒷자리로 찾기" autocomplete="off" value="' + esc(fq) + '">'
      + '<button type="button" class="btn btn-sm" data-c="paste" title="붙여넣기·파일"><i class=tti data-ic=list></i><span class="pl"> 붙여넣기</span><span class="ft">·파일</span></button><button type="button" class="btn btn-sm" data-c="add">＋</button><button type="button" class="btn btn-sm" data-c="set" title="비밀번호·지우기"><i class=tti data-ic=settings></i></button><button type="button" class="btn btn-sm" data-c="lock" aria-label="잠그기"><i class=tti data-ic=lock></i><span class="ft"> 잠그기</span></button></div>'
      + yearBand(true) + '<div class="clf" hidden></div><div class="clb"><div class="clg">' + (L.map(function(p){ return '<button type="button" data-p="' + esc(p.key) + '" class="' + [p.key === sel ? "on" : "", has(p.e) ? "" : "none", p.out ? "out" : "", q && p.name.indexOf(q) >= 0 ? "hit" : ""].join(" ").trim() + '"' + (p.out ? ' title="지금 우리 반 명렬에 없어요"' : "") + "><i>" + (p.no || "") + "</i><span>" + esc(p.name) + "</span></button>"; }).join("")
        || '<div class="msg" style="grid-column:1/-1">[📋 붙여넣기·파일]로 넣어 주세요. 명렬표에서 <b>우리 반(★)</b>을 정해 두면 이름이 자동으로 맞춰져요.</div>') + "</div>" + card(L) + "</div></div>";
    flash = "";
    box.querySelector(".cl").onclick = onClick;
    var f = box.querySelector("form.clc"); if(f) f.onsubmit = onSave;
    var s = box.querySelector(".clq");
    s.oninput = function(){ fq = s.value.trim(); touch(); search(true); };
    if(fq) search(false);
  }
  /* 찾는 칸에서 글자를 칠 때는 칸을 다시 그리지 않고 격자 표시·카드만 바꿈 */
  function search(pick){
    var r = lookup(fq), B = box.querySelector(".clf:not(.cly)"); if(!B) return;
    var keys = r ? r.list.map(function(x){ return x.p.key; }) : [];
    Array.prototype.forEach.call(box.querySelectorAll("[data-p]"), function(b){ b.classList.toggle("hit", keys.indexOf(b.dataset.p) >= 0); });
    B.hidden = !r;
    B.innerHTML = !r ? "" : r.short ? "번호는 뒤 4자리 이상을 넣어 주세요." : !r.list.length ? (r.num ? "그 번호는 우리 반 연락처에 없어요." : "그 이름이 없어요.")
      : r.list.slice(0, 6).map(function(x){ return '<button type="button" data-p="' + esc(x.p.key) + '" data-hit>' + (x.p.no || "") + " " + esc(x.p.name) + (x.k ? " · " + esc(roleName(x.p.e, x.k)) : "") + "</button>"; }).join("");
    if(pick && !editing){
      var one = keys.length && keys.every(function(k){ return k === keys[0]; }) && (r.num || keys.length === 1) ? keys[0] : "";
      if(one && one !== sel) show(one);
    }
  }
  function show(key){
    sel = key; editing = false;
    var old = box.querySelector(".clc"), t = document.createElement("div"); t.innerHTML = card(people()); old.replaceWith(t.firstChild);
    Array.prototype.forEach.call(box.querySelectorAll(".clg [data-p]"), function(b){ b.classList.toggle("on", b.dataset.p === sel); });
  }
  function card(L){
    var p = sel === "+" ? {key: "+", no: "", name: "", e: null} : L.filter(function(x){ return x.key === sel; })[0];
    if(!p) return '<div class="clc empty"><p class="m"><i class=tti data-ic=owl></i>왼쪽에서 한 사람을 고르면 번호가 보여요. 고른 한 사람만 보여 드려요.</p><p class="m">점선은 번호가 아직 없는 학생이에요.</p></div>';
    var e = p.e || {s: "", g: [], first: ""};
    if(editing){
      var g = function(i){ var x = e.g[i] || {r: i ? "부" : "모", p: ""}; return '<label>보호자 ' + (i + 1) + ' (관계 · 번호)<span class="two"><input name="r' + i + '" value="' + esc(x.r) + '" maxlength="6" aria-label="관계"><input type="tel" name="g' + i + '" value="' + esc(x.p) + '" maxlength="20" aria-label="보호자 번호"></span></label>'; };
      return '<form class="clc" autocomplete="off"><h3><span>' + (p.key === "+" ? "한 명 넣기" : p.no + " " + esc(p.name)) + "</span></h3>"
        + (p.key === "+" ? '<span class="two"><input name="no" inputmode="numeric" placeholder="번호" maxlength="2" aria-label="번호"><input name="name" placeholder="이름" maxlength="20" aria-label="이름"></span>' : "")
        + '<label>학생 휴대폰<input type="tel" name="s" value="' + esc(e.s) + '" maxlength="20"></label>' + g(0) + g(1)
        + '<label><i class=tti data-ic=star></i>먼저 연락<select name="first">' + [["", "정하지 않음"], ["s", "학생"], ["g0", "보호자 1"], ["g1", "보호자 2"]].map(function(o){ return '<option value="' + o[0] + '"' + (e.first === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></label>"
        + '<span class="er" id="cle"></span><span class="acts"><button type="submit" class="btn primary">저장</button><button type="button" class="btn" data-c="cancel">취소</button></span></form>';
    }
    var ph = phone(), K = keysOf(p.e).sort(function(a, b){ return (b === e.first) - (a === e.first); });   // ⭐ 먼저 연락이 맨 위
    var row = function(k){ var lbl = roleName(e, k); return '<div class="r"><i>' + (e.first === k ? "⭐ " : "") + esc(lbl) + "</i><b>" + esc(numOf(e, k)) + "</b>"
      + (ph ? '<span class="go"><button type="button" data-go="tel" data-k="' + k + '" aria-label="' + esc(lbl) + ' 전화"><i class=tti data-ic=phone></i></button><button type="button" data-go="sms" data-k="' + k + '" aria-label="' + esc(lbl) + ' 문자"><i class=tti data-ic=chat></i></button></span>' : "") + "</div>"; };
    return '<div class="clc"><h3><span>' + p.no + " " + esc(p.name) + '</span><button type="button" class="btn btn-sm x" data-c="shut" aria-label="닫기">✕</button></h3>'
      + (p.out ? '<p class="m"><i class=tti data-ic=warn></i>지금 우리 반 명렬에 없어요. 전출했다면 바로 지워 주세요.</p>' : "")
      + (has(p.e) ? K.map(row).join("") + (ph ? '<p class="m">통화·문자 내역은 이 휴대폰에 남아요.</p>' : "") : '<p class="m">아직 번호가 없어요.</p>')
      + '<span class="acts"><button type="button" class="btn" data-c="edit"><i class=tti data-ic=pencil></i>' + (has(p.e) ? "고치기" : "넣기") + "</button>" + (p.e ? '<button type="button" class="btn" data-c="del" style="color:var(--danger)">지우기</button>' : "") + "</span></div>";
  }
  function onClick(ev){
    touch();
    var g = ev.target.closest("[data-go]"); if(g){ dial(g.dataset.go, g.dataset.k); return; }
    var p = ev.target.closest("[data-p]"); if(p){ if(p.hasAttribute("data-hit")) show(p.dataset.p); else { sel = sel === p.dataset.p ? "" : p.dataset.p; editing = false; draw(); } return; }
    var b = ev.target.closest("[data-c]"); if(!b) return; var c = b.dataset.c;
    if(c === "lock") close();
    else if(c === "sync"){ if(sy.st === "needpw" && sy.remote) askRemote(sy.remote); else sync(); }
    else if(c === "paste") paste();
    else if(c === "set") settings();
    else if(c === "finish") finish();
    else if(c === "keep"){ var dk = data(); dk.yr = schoolYear(Date.now()); save(dk).then(function(){ draw(); changed(); }, function(x){ toast(errText(x)); }); }
    else if(c === "add"){ sel = "+"; editing = true; draw(); }
    else if(c === "edit"){ editing = true; draw(); }
    else if(c === "cancel"){ editing = false; if(sel === "+") sel = ""; draw(); }
    else if(c === "shut"){ sel = ""; draw(); }
    else if(c === "del"){
      var x = people().filter(function(y){ return y.key === sel; })[0]; if(!x || !x.e || !confirm(x.name + " 학생의 연락처를 지울까요?")) return;
      var d = data(), i = mem.d.list.indexOf(x.e); d.list.splice(i, 1); sel = ""; save(d).then(function(){ flash = "지웠어요"; draw(); changed(); }, function(e){ toast(errText(e)); });
    }
  }
  /* 전화·문자: 번호가 든 링크는 누르는 순간에만 만들고 바로 지움 */
  function dial(kind, k){
    var x = people().filter(function(y){ return y.key === sel; })[0]; if(!x || !x.e) return;
    var n = digits(numOf(x.e, k)); if(!n) return;
    var a = document.createElement("a"); a.href = (kind === "sms" ? "sms:" : "tel:") + n; document.body.appendChild(a); a.click(); a.remove();
  }
  function onSave(ev){
    ev.preventDefault(); touch();
    var f = ev.target, E = f.querySelector("#cle"), v = function(n){ return f.elements.namedItem(n) ? f.elements.namedItem(n).value.trim() : ""; };
    var L = people(), p = sel === "+" ? null : L.filter(function(x){ return x.key === sel; })[0];
    var no = p ? p.no : parseInt(v("no"), 10), name = p ? p.name : nk(v("name"));
    if(!p && (!no || !/^[가-힣A-Za-z]{2,20}$/.test(name))){ E.textContent = "번호와 이름을 넣어 주세요."; return; }
    if(!p && L.some(function(x){ return +x.no === no && nk(x.name) === name; })){ E.textContent = "이미 있는 학생이에요. 왼쪽에서 골라 주세요."; return; }
    var bad = false, ph = function(n){ var r = fmtPhone(v(n)); if(r === null) bad = true; return r || ""; };
    var s = ph("s"), G = [0, 1].map(function(i){ var n = ph("g" + i); return n ? {r: relName(v("r" + i)) || "보호자", p: n} : null; });
    if(bad){ E.textContent = "번호 모양을 확인해 주세요. (예: 010-0000-0000)"; return; }
    var first = v("first"); if(first === "s" && !s || first.charAt(0) === "g" && !G[+first.charAt(1)]) first = "";
    if(!G[0] && G[1]){ G = [G[1], null]; if(first === "g1") first = "g0"; }
    var e = {no: no, name: name, s: s, g: G.filter(Boolean), first: first};
    var d = data(), i = p && p.e ? mem.d.list.indexOf(p.e) : -1;
    if(i >= 0) d.list[i] = e; else d.list.push(e);
    if(!has(e)) d.list.splice(i >= 0 ? i : d.list.length - 1, 1);
    save(d).then(function(){ sel = no + "|" + name; editing = false; flash = "저장했어요"; draw(); changed(); }, function(x){ E.textContent = errText(x); });
  }
  function dialog(html){
    var d = document.createElement("dialog"); d.className = "cld"; d.innerHTML = html; document.body.appendChild(d); dlgs.push(d); d.showModal();
    d.addEventListener("close", function(){ d.innerHTML = ""; d.remove(); var i = dlgs.indexOf(d); if(i >= 0) dlgs.splice(i, 1); });
    ["input", "pointerdown", "keydown"].forEach(function(t){ d.addEventListener(t, touch); });
    return d;
  }
  function paste(){
    var H = home(), S = H ? H.students : [], res = null;
    var d = dialog('<h3><i class=tti data-ic=list></i>우리 반 연락처 붙여넣기</h3><p>엑셀에서 <b>제목 줄까지</b> 복사해 붙여 넣거나 파일을 고르세요. 알아보는 제목: <b>번호 · 이름 · 학생휴대폰 · 부 · 모</b> (또는 <b>보호자1 관계 · 보호자1 · 보호자2 관계 · 보호자2</b>) · 먼저연락<br>'
      + (S.length ? esc(H.name) + " 명렬(" + S.length + "명)과 이름을 맞춰요. " : "⚠ 명렬표에 우리 반(★)이 없어 번호·이름을 그대로 받아요. ") + "빈칸은 지금 값을 그대로 둬요. 파일은 이 기기 안에서만 읽어요.</p>"
      + '<textarea spellcheck="false" autocomplete="off" aria-label="연락처 붙여넣기"></textarea><div class="tb"></div>'
      + '<div class="acts"><label class="btn btn-sm"><i class=tti data-ic=lib></i>파일<input type="file" accept=".xlsx,.xls,.csv,.txt" hidden></label><span class="sp er"></span><button type="button" class="btn" data-w="x">취소</button><button type="button" class="btn primary" data-w="ok" disabled>저장</button></div>');
    var ta = d.querySelector("textarea"), tb = d.querySelector(".tb"), ok = d.querySelector("[data-w=ok]"), E = d.querySelector(".er");
    function preview(rows){
      var r = parse(rows); res = match(r.list, S);
      var good = res.filter(function(x){ return x.ok; }), g = function(x, i){ return x.g[i] ? esc(x.g[i].r) + " " + esc(x.g[i].p) : ""; };
      var miss = S.filter(function(s){ return !good.some(function(x){ return x.no === +s.no && nk(x.name) === nk(s.name); }) && !find(mem.d.list, s.no, s.name); });
      tb.innerHTML = res.length ? '<table><thead><tr><th>번호</th><th>이름</th><th>학생</th><th>보호자1</th><th>보호자2</th><th>확인</th></tr></thead><tbody>'
        + res.slice().sort(function(a, b){ return (a.ok && !a.bad.length) - (b.ok && !b.bad.length); }).map(function(x){ return '<tr class="' + (x.ok && !x.bad.length ? "" : "w") + '"><td>' + (x.no || "") + "</td><td>" + esc(x.name) + "</td><td>" + esc(x.s) + "</td><td>" + g(x, 0) + "</td><td>" + g(x, 1) + "</td><td>" + esc(x.ok ? x.bad.join(", ") || "✔" : "건너뜀: " + x.why) + "</td></tr>"; }).join("") + "</tbody></table>"
        + (miss.length ? "<p>아직 번호가 없는 학생 " + miss.length + "명: " + esc(miss.map(function(s){ return s.name; }).join(", ")) + "</p>" : "") : "";
      E.textContent = !res.length ? (ta.value.trim() || rows.length ? "학생 줄을 찾지 못했어요." : "") : r.header ? "" : "제목 줄이 없어 '번호·이름·학생·보호자' 순서로 읽었어요. 표를 꼭 확인하세요.";
      ok.disabled = !good.length; ok.textContent = good.length ? good.length + "명 저장" : "저장";
    }
    ta.oninput = function(){ preview(ta.value.split(/\r?\n/).map(function(l){ return l.indexOf("\t") >= 0 ? l.split("\t") : l.indexOf(",") >= 0 ? l.split(",") : [l]; })); };
    d.querySelector("input[type=file]").onchange = function(){
      var f = this.files[0]; this.value = ""; if(!f) return; E.textContent = "읽는 중…";
      TT.file.toRows(f, {firstSheet: true}).then(function(rows){ if(!mem) return; ta.value = ""; preview(rows); }, function(x){ E.textContent = x && x.message || "파일을 읽지 못했어요."; });
    };
    d.onclick = function(ev){
      var w = ev.target.closest("[data-w]"); if(!w) return;
      if(w.dataset.w === "x"){ d.close(); return; }
      if(!mem || !res) return;
      var nd = data(); nd.cls = H ? H.name : nd.cls; var n = 0;
      res.filter(function(x){ return x.ok; }).forEach(function(x){ var e = find(nd.list, x.no, x.name), m = merge(e, x); if(e) nd.list[nd.list.indexOf(e)] = m; else nd.list.push(m); n++; });
      ok.disabled = true;
      save(nd).then(function(){ d.close(); flash = n + "명 저장했어요"; draw(); changed(); }, function(x){ ok.disabled = false; E.textContent = errText(x); });
    };
  }
  function settings(){
    var d = dialog('<h3><i class=tti data-ic=settings></i>우리 반 연락처</h3><p>잠긴 글자로만 저장해요. 전체 백업 파일에는 들어가지 않아요. 학년이 끝나면 지워 주세요.</p>'
      + '<div id="csy" class="cwa" style="border-top:0;margin:0 0 10px;padding:0"></div>'
      + '<details class="cpw"><summary><i class=tti data-ic=key></i>비밀번호 바꾸기</summary><div><input type="password" id="co" placeholder="지금 비밀번호" autocomplete="off"><input type="password" id="c1" placeholder="새 비밀번호 (' + MINPW + '자 이상)" autocomplete="off"><input type="password" id="c2" placeholder="새 비밀번호 한 번 더" autocomplete="off"><button type="button" class="btn primary" data-w="pw">바꾸기</button></div></details><div id="cwa" class="cwa"></div>'
      + '<div class="acts"><button type="button" class="btn" data-w="wipe" style="color:var(--danger)">이 기기에서 지우기</button>' + (syncOn() ? '<button type="button" class="btn" data-w="wipeall" style="color:var(--danger)">보관함에서도 지우기</button>' : "") + '<span class="sp er"></span><button type="button" class="btn" data-w="x">닫기</button></div>');
    var E = d.querySelector(".er");
    d.querySelector("#csy").insertAdjacentHTML("afterend", '<div class="cwa" style="border-top:0;margin:0 0 10px;padding:0;flex-direction:row;flex-wrap:wrap"><button type="button" class="btn" data-w="share"><i class=tti data-ic=group></i>학년부장과 나누기' + (data().shares.some(function(x){ return !x.off; }) ? " (" + data().shares.filter(function(x){ return !x.off; }).length + ")" : "") + '</button><button type="button" class="btn" data-w="finish"><i class=tti data-ic=broom></i>학년 마무리</button></div>');
    function waPart(av){
      var P = d.querySelector("#cwa"); if(!P) return; var w = waInfo();
      P.innerHTML = '<b>👆 지문·기기 잠금으로 열기</b>' + (w ? "<p>켜져 있어요" + (w.safe ? " · 교직원 휴대폰(금고)도 한 번에" : "") + '</p><button type="button" class="btn" data-w="waoff">끄기</button>'
        : !av ? "<p>이 기기에는 지문·Windows Hello·화면 잠금 인증기가 없어요.</p>"
        : '<p>화면 잠금이 있는 <b>내 기기</b>에서만 켜세요. 기기에 등록된 지문·PIN을 아는 사람은 열 수 있어요.</p><input type="password" id="wp" placeholder="우리 반 연락처 비밀번호" autocomplete="off">'
          + (window.TT_SAFE ? '<input type="password" id="ws" placeholder="금고 문구 (선택 · 교직원 휴대폰도 한 번에)" autocomplete="off">' : "") + '<button type="button" class="btn" data-w="waon">켜기</button>');
    }
    waAvail().then(waPart);
    function syPart(){
      var P = d.querySelector("#csy"); if(!P) return;
      P.innerHTML = "<b><i class=tti data-ic=cloud></i>내 보관함으로 PC ↔ 휴대폰 맞추기</b>" + (syncOn()
        ? "<p>켜져 있어요. 열 때와 저장할 때 맞추고, 학생별로 나중에 고친 쪽이 남아요. 다른 기기에서는 '☁ 가져오기'를 누르세요.</p>" + '<button type="button" class="btn" data-w="syoff">이 기기에서 끄기</button>'
        : "<p>켜면 <b>두 번 잠근 글자</b>(연락처 비밀번호 + 보관함 비밀 문구)가 학교 업무판에 올라가요. 학교에서 허용한 경우에만 켜세요.</p>" + '<button type="button" class="btn" data-w="syon">켜기</button>');
    }
    syPart();
    d.onclick = function(ev){
      var w = ev.target.closest("[data-w]"); if(!w) return; var k = w.dataset.w;
      if(k === "x") d.close();
      else if(k === "share"){ d.close(); if(window.TT_CLSH) TT_CLSH.manage(); }
      else if(k === "finish"){ d.close(); finish(); }
      else if(k === "syon"){ E.textContent = "보관함을 확인하는 중…"; turnOn().then(function(s){ d.close(); draw(); if(s.st === "needpw") askRemote(s.remote); else toast(s.st === "ok" ? "☁ 보관함과 맞췄어요" : "☁ 켰어요 · " + (s.msg || "")); }, function(x){ E.textContent = errText(x); }); }
      else if(k === "syoff"){ syncSet(false); d.close(); draw(); }
      else if(k === "wipeall"){ if(confirm("보관함과 이 기기의 우리 반 연락처를 모두 지울까요?\n다른 기기의 것도 다음에 열 때 지워져요. 되살릴 수 없어요.")){ E.textContent = "지우는 중…"; stopShares().then(wipeEverywhere).then(function(){ draw(); toast("모두 지웠어요"); }, function(x){ E.textContent = errText(x); }); } }
      else if(k === "waoff"){ waOff(); waAvail().then(waPart); E.textContent = "껐어요. 기기의 패스키 목록에서 '쌤 노트 연락처'를 지워도 돼요."; }
      else if(k === "waon"){
        var wp = d.querySelector("#wp").value, ws = d.querySelector("#ws"); if(!wp){ E.textContent = "우리 반 연락처 비밀번호를 넣어 주세요."; return; }
        E.textContent = "기기 확인 중…"; waEnable(wp, ws ? ws.value : "").then(function(){ E.textContent = "👆 켰어요. 다음부터 지문으로 열 수 있어요."; waPart(true); }, function(x){ E.textContent = errText(x); });
      }
      else if(k === "wipe"){ if(confirm(syncOn() ? "이 기기의 우리 반 연락처만 지울까요? 보관함의 것은 남아요." : "이 기기의 우리 반 연락처를 모두 지울까요? 되살릴 수 없어요.")){ (syncOn() ? Promise.resolve() : stopShares()).then(function(){ wipeHere(); draw(); toast("지웠어요"); }, function(x){ E.textContent = errText(x); }); } }
      else{
        var o = d.querySelector("#co").value, a = d.querySelector("#c1").value;
        if(a !== d.querySelector("#c2").value){ E.textContent = "새 비밀번호가 서로 달라요."; return; }
        E.textContent = "바꾸는 중…"; repass(o, a).then(function(){ d.close(); flash = "비밀번호를 바꿨어요"; draw(); }, function(x){ E.textContent = errText(x); });
      }
    };
  }
  /* ── 6단계: 다른 화면(학생 카드·출결·학부모 문자)에서 한 학생에게 바로 연락 + 연락 기록 ──
     번호는 잠금을 푼 동안 그 한 학생 것만. 연락 기록 tt_contact_v1 에는 번호가 들어가지 않음(전체 백업·보관함에 함께). */
  var LOG = "tt_contact_v1", HOW = ["전화", "문자", "방문"], RES = ["통화함", "부재중", "보냄", "만남"];
  /* v2.173.1 우리 반 ★ 자주: 이름 없이 '학년도|번호|누구' 만 이 기기에 저장(학생 이름은 저장 안 함) */
  var STAR = "tt_cls_star_v1";
  function starKey(no, k){ return (mem && mem.d && mem.d.yr || 0) + "|" + (+no || 0) + "|" + k; }
  function starList(){ var a = null; try{ a = TT.store.get(STAR, null); }catch(e){} return Array.isArray(a) ? a : []; }
  function starToggle(id){ if(!mem) return false; var i = String(id).split("\u0001"), x = people().filter(function(y){ return y.key === i[0]; })[0]; if(!x) return false;
    var key = starKey(x.no, i[1]), a = starList(), j = a.indexOf(key); if(j >= 0) a.splice(j, 1); else a.push(key); try{ TT.store.set(STAR, a); }catch(e){} touch(); return j < 0; }
  function logAll(){ var d = null; try{ d = TT.store.get(LOG, null); }catch(e){} return d && Array.isArray(d.list) ? d : {v: 1, list: []}; }
  function logPut(d){ var ok = TT.store.set(LOG, d) !== false; try{ window.dispatchEvent(new CustomEvent("tt-contact")); }catch(e){} return ok; }
  function logsOf(cid, no, name){ return logAll().list.filter(function(r){ return String(r.cls) === String(cid) && +r.no === +no && nk(r.name) === nk(name); }).sort(function(a, b){ return b.at - a.at; }); }
  function noNum(t){ return String(t || "").replace(/\+?\d(?:[\s\-.]*\d){6,}/g, "(번호)").trim().slice(0, 80); }
  function logAdd(r){
    var d = logAll(), n = new Date(), p = function(x){ return ("0" + x).slice(-2); };
    d.list.push({id: n.getTime().toString(36) + Math.random().toString(36).slice(2, 6), at: n.getTime(), date: n.getFullYear() + "-" + p(n.getMonth() + 1) + "-" + p(n.getDate()), time: p(n.getHours()) + ":" + p(n.getMinutes()),
      cls: String(r.cls), no: +r.no, name: nk(r.name), who: String(r.who || "").slice(0, 6), how: String(r.how || ""), res: String(r.res || ""), memo: noNum(r.memo)});
    if(d.list.length > 600) d.list = d.list.slice(-600);
    return logPut(d);
  }
  function logDel(id){ var d = logAll(); d.list = d.list.filter(function(r){ return r.id !== id; }); return logPut(d); }
  function logLine(r){ var a = String(r.date || "").split("-"); return (+a[1]) + "/" + (+a[2]) + " " + (r.time || "") + " · " + [r.who, r.how, r.res].filter(Boolean).join(" · ") + (r.memo ? " — " + r.memo : ""); }
  function canContact(cid){ var H = home(); return !room() && !!H && String(H.id) === String(cid); }
  var link = function(){ return /\/apps\/[^\/]+\/[^\/]*$/.test(location.pathname) ? "../school/?tab=ext&sub=class" : "apps/school/?tab=ext&sub=class"; };
  function contact(o){
    var H = home(); if(room() || !H) return null;
    css();
    var cid = H.id, who = {cls: cid, no: o.no, name: o.name}, view = "", pend = null, left = false;
    var d = document.createElement("dialog"); d.className = "cld clx"; document.body.appendChild(d);
    function entry(){ return mem ? find(mem.d.list, o.no, o.name) : null; }
    function head(t){ return "<h3>" + t + " " + esc(o.no) + " " + esc(o.name) + "</h3>"; }
    function logsHtml(){
      var L = logsOf(cid, o.no, o.name);
      return L.length ? '<div class="clog"><b><i class=tti data-ic=pencil></i>최근 연락 ' + L.length + "건</b>" + L.slice(0, 3).map(function(r){ return "<div><span>" + esc(logLine(r)) + '</span><button type="button" data-x="del" data-id="' + esc(r.id) + '" aria-label="이 기록 지우기">✕</button></div>'; }).join("") + "</div>" : "";
    }
    function foot(extra){ return '<div class="acts">' + (extra || "") + '<span class="sp er"></span><button type="button" class="btn" data-x="close">닫기</button></div>'; }
    function draw2(v){
      if(v) view = v;
      if(view !== "rec") view = !raw() ? "none" : !mem ? "lock" : "open";
      if(view === "none"){ d.innerHTML = head("📞") + "<p>이 기기에는 아직 우리 반 연락처가 없어요. 학교 → 📇 연락처에서 만들거나 ☁ 가져오세요.</p>" + logsHtml() + foot('<a class="btn primary" href="' + link() + '">연락처 열기</a><button type="button" class="btn" data-x="rec"><i class=tti data-ic=pencil></i>기록만</button>'); return; }
      if(view === "lock"){
        d.innerHTML = head("📞") + (waInfo() ? '<button type="button" class="btn primary clw" data-x="wa">👆 지문·기기 잠금으로 열기</button>' : "")
          + '<form autocomplete="off"><input type="password" placeholder="우리 반 연락처 비밀번호" aria-label="우리 반 연락처 비밀번호" autocomplete="off"><button type="submit" class="btn primary">열기</button></form>' + logsHtml() + foot('<button type="button" class="btn" data-x="rec"><i class=tti data-ic=pencil></i>기록만</button>');
        var i = d.querySelector("input"); if(!waInfo()) i.focus();
        d.querySelector("form").onsubmit = function(ev){ ev.preventDefault(); if(!i.value) return; var E = d.querySelector(".er"); E.textContent = "여는 중…"; open(i.value).then(after, function(x){ E.textContent = errText(x); }); };
        return;
      }
      if(view === "open"){
        var e = entry(), ph = phone(), K = keysOf(e).sort(function(a, b){ return (b === e.first) - (a === e.first); });
        d.innerHTML = head("📞") + (K.length ? K.map(function(k){ var l = roleName(e, k); return '<div class="cr"><i>' + (e.first === k ? "⭐ " : "") + esc(l) + "</i><b>" + esc(numOf(e, k)) + "</b>"
              + (ph ? '<button type="button" data-x="tel" data-k="' + k + '" aria-label="' + esc(l) + ' 전화"><i class=tti data-ic=phone></i></button><button type="button" data-x="sms" data-k="' + k + '" aria-label="' + esc(l) + ' 문자"><i class=tti data-ic=chat></i></button>'
                    : '<button type="button" data-x="copy" data-k="' + k + '" aria-label="' + esc(l) + ' 번호 복사"><i class=tti data-ic=list></i></button>') + "</div>"; }).join("")
            + (o.text ? '<div style="white-space:pre-wrap;font-size:13px;line-height:1.5;background:#f3f5f9;border-radius:8px;padding:8px 10px;margin:6px 0;max-height:120px;overflow:auto" aria-label="보낼 문자 미리보기">' + esc(o.text) + "</div>" : "")
            + (ph ? "<p>" + (o.text ? "💬를 누르면 만든 문자가 담긴 채 문자 앱이 열려요. " : "") + "통화·문자 내역은 이 휴대폰에 남아요.</p>" : "")
            : '<p>아직 번호가 없어요. <a href="' + link() + '">연락처에서 넣기</a></p>')
          + logsHtml() + foot((o.text && !ph ? '<button type="button" class="btn" data-x="msg"><i class=tti data-ic=list></i>문자 내용 복사</button>' : "") + '<button type="button" class="btn primary" data-x="rec"><i class=tti data-ic=pencil></i>연락 기록</button>');
        return;
      }
      /* 기록 남기기: 번호가 없는 화면이라 잠겨도 그대로 */
      var P = pend || {who: "", how: "전화", res: "통화함", memo: ""}; pend = P;
      var e2 = entry(), W = ["모", "부", "학생"]; if(e2) e2.g.forEach(function(g){ if(g.r && W.indexOf(g.r) < 0) W.push(g.r); }); if(P.who && W.indexOf(P.who) < 0) W.push(P.who); if(!P.who) P.who = W[0];
      var chips = function(n, list){ return '<div class="cch" role="group" aria-label="' + n + '"><i>' + n + "</i>" + list.map(function(x){ var k = n === "누구" ? "who" : n === "방법" ? "how" : "res"; return '<button type="button" data-x="chip" data-f="' + k + '" data-v="' + esc(x) + '" aria-pressed="' + (P[k] === x) + '">' + esc(x) + "</button>"; }).join("") + "</div>"; };
      d.innerHTML = head("📝") + chips("누구", W) + chips("방법", HOW) + chips("결과", RES)
        + '<input type="text" maxlength="80" placeholder="한 줄 메모 (선택) — 번호는 적지 않아요" aria-label="메모" value="' + esc(P.memo) + '">' + foot('<button type="button" class="btn" data-x="back">↩ 번호 보기</button><button type="button" class="btn primary" data-x="save">기록 저장</button>');
      d.querySelector("input").oninput = function(){ P.memo = this.value; };
      d.querySelector("input").onkeydown = function(ev){ if(ev.key === "Enter") save2(); };
    }
    function after(){ if(!d.isConnected) return; view = ""; draw2(); sync().then(function(){ if(d.isConnected && view === "open") draw2(); }); }
    function save2(){ if(!logAdd({cls: cid, no: o.no, name: o.name, who: pend.who, how: pend.how, res: pend.res, memo: pend.memo})){ d.querySelector(".er").textContent = "저장하지 못했어요."; return; } d.close(); toast("📝 연락 기록을 남겼어요"); }
    function used(k, how){ var e = entry(); pend = {who: e ? roleName(e, k) : "", how: how, res: how === "문자" ? "보냄" : "통화함", memo: pend ? pend.memo : ""}; left = true; }
    d.onclick = function(ev){
      touch(); var b = ev.target.closest("[data-x]"); if(!b) return; var x = b.dataset.x, e = entry();
      if(x === "close") d.close();
      else if(x === "wa"){ var E = d.querySelector(".er"); E.textContent = "기기 확인 중…"; waOpen().then(after, function(er){ if(d.isConnected){ draw2(); var E2 = d.querySelector(".er"); if(E2) E2.textContent = errText(er); } }); }
      else if(x === "tel" || x === "sms"){
        if(!e) return; var n = digits(numOf(e, b.dataset.k)); if(!n) return;
        var a = document.createElement("a"); a.href = x === "sms" ? "sms:" + n + (o.text ? "?&body=" + encodeURIComponent(o.text) : "") : "tel:" + n; document.body.appendChild(a); a.click(); a.remove();
        used(b.dataset.k, x === "sms" ? "문자" : "전화"); draw2("rec");   // 다녀오면 바로 기록 (번호는 화면에서 사라짐)
      }
      else if(x === "copy"){ if(!e) return; copy(numOf(e, b.dataset.k), "번호를 복사했어요 · 30초 뒤 비워요"); used(b.dataset.k, "전화"); }
      else if(x === "msg") copy(o.text, "문자 내용을 복사했어요", true);
      else if(x === "rec"){ if(!pend) pend = {who: "", how: o.text ? "문자" : "전화", res: o.text ? "보냄" : "통화함", memo: ""}; draw2("rec"); }
      else if(x === "back"){ view = ""; draw2(); }
      else if(x === "chip"){ pend[b.dataset.f] = b.dataset.v; if(b.dataset.f === "how") pend.res = b.dataset.v === "문자" ? "보냄" : b.dataset.v === "방문" ? "만남" : "통화함"; draw2("rec"); }
      else if(x === "save") save2();
      else if(x === "del"){ if(confirm("이 연락 기록을 지울까요?")){ logDel(b.dataset.id); draw2(view === "rec" ? "rec" : ""); } }
    };
    ["input", "keydown"].forEach(function(t){ d.addEventListener(t, touch); });
    function onLock(){ if(d.isConnected && !mem && view === "open"){ if(left) draw2("rec"); else { view = ""; draw2(); } } }
    subs.push(onLock);
    d.addEventListener("close", function(){ d.innerHTML = ""; d.remove(); var i = subs.indexOf(onLock); if(i >= 0) subs.splice(i, 1); if(o.done) o.done(); });
    draw2(); d.showModal();
    if(mem){ touch(); sync().then(function(){ if(d.isConnected && view === "open") draw2(); }); }
    return d;
  }
  /* 복사: 번호는 30초 뒤 비움(그때 못 비우면 이 화면에 돌아올 때) */
  function copy(t, msg, keep){
    if(!navigator.clipboard) return toast("복사하지 못했어요. 보고 직접 눌러 주세요.");
    navigator.clipboard.writeText(t).then(function(){
      toast(msg); if(keep) return;
      setTimeout(function wipeClip(){ navigator.clipboard.writeText("").catch(function(){ window.addEventListener("focus", wipeClip, {once: true}); }); }, 30000);
    }, function(){ toast("복사하지 못했어요. 보고 직접 눌러 주세요."); });
  }
  subs.push(function(){ if(!mem){ sel = ""; q = ""; fq = ""; editing = false; draw(); } });
  document.addEventListener("pointerdown", function(){ touch(); }, true);
  document.addEventListener("keydown", function(){ touch(); }, true);

  window.TT_CLS = {lock: close, touch: touch, waInfo: waInfo, waOpen: waOpen, keepCfg: keepCfg, _: {esc: esc, css: css, toast: toast, home: home, room: room, b64: b64, unb64: unb64, keyOf: keyOf, schoolYear: schoolYear, phone: phone, roleName: roleName, numOf: numOf, keysOf: keysOf, digits: digits, nk: nk, copy: copy, dialog: function(h){ var d = dialog(h); d.classList.add("clx"); return d; }}, errText: errText, yearState: yearState, render: render, contact: contact, canContact: canContact, logs: logsOf, logLine: logLine, sync: sync, join: join, waInfo: waInfo, waSafe: waSafe, waOff: waOff, errText: errText, create: create, open: open, save: save, data: data, close: close, wipe: wipeHere, repass: repass, room: room,
    /* v2.134 한 번에 열기: 다른 칸에서 넣은 문구를 이 기기 안에서만 맞춰 봄(서버로 보내지 않음). 맞으면 true */
    tryOpen: function(pw){ if(mem || room() || !raw() || !pw) return Promise.resolve(false); return open(pw).then(function(){ changed(); return true; }, function(){ return false; }); },
    onPass: null, starToggle: starToggle,
    /* v2.138 '전체' 한 목록: 번호는 내보내지 않고 이름·역할만. 걸기·문자·복사는 번호 키로 이 안에서 처리 */
    on: function(f){ subs.push(f); },
    rows: function(t){
      if(!mem) return null; var d = digits(t), isNum = /^[\d\s\-]+$/.test(t || "") && d.length >= 4, qq = nk(t || ""), out = [];
      people().forEach(function(p){
        if(!has(p.e)) return;
        keysOf(p.e).forEach(function(k){
          var n = numOf(p.e, k); if(qq && !(isNum ? digits(n).slice(-d.length) === d : p.name.indexOf(qq) >= 0)) return;
          out.push({id: p.key + "\u0001" + k, no: p.no, name: p.name, role: roleName(p.e, k), star: starList().indexOf(starKey(p.no, k)) >= 0});
        });
      });
      return out;
    },
    act: function(id, kind){
      if(!mem) return; var i = String(id).split("\u0001"), x = people().filter(function(y){ return y.key === i[0]; })[0]; if(!x || !x.e) return;
      var v = numOf(x.e, i[1]), n = digits(v); if(!n) return; touch();
      if(kind === "copy"){ copy(v, "번호를 복사했어요 · 30초 뒤 비워요"); return; }
      var a = document.createElement("a"); a.href = (kind === "sms" ? "sms:" : "tel:") + n; document.body.appendChild(a); a.click(); a.remove();
    },
    /* v2.191 왼쪽 메뉴 연락처 찾기: 마우스를 올린 한 줄의 번호만 꺼내 보여 줌 (열려 있을 때만 · 저장하지 않음) */
    peek: function(id){ if(!mem) return ""; var i = String(id).split("\u0001"), x = people().filter(function(y){ return y.key === i[0]; })[0]; if(!x || !x.e) return ""; var v = numOf(x.e, i[1]); if(!digits(v)) return ""; touch(); return fmtPhone(v) || v; },
    exists: function(){ return !!raw(); }, isOpen: function(){ return !!mem; }, parse: parse, match: match, merge: merge, fmtPhone: fmtPhone,
    /* 연락처 칸 안에서만 이름 찾기 (번호는 결과에 내보내지 않음) */
    filter: function(t){ q = nk(t); if(!mem) return null; var n = q ? people().filter(function(p){ return p.name.indexOf(q) >= 0; }) : []; if(n.length === 1){ sel = n[0].key; editing = false; } if(!editing) draw(); return n.length; }};
})();
