/* 쌤 노트 · 보관함 동기화 엔진
   shared/sync.html(숨은 작은 창) 안에서만 실행됩니다. 바깥 화면은 window.Vault 를 불러 씁니다.

   [잠그는 방식]
   · 선생님 비밀 문구 → PBKDF2(31만 번) → 열쇠 512비트: 앞 256비트 = 암호화 열쇠(AES-GCM), 뒤 256비트 = 서버 인증값
   · 자료는 gzip으로 줄인 뒤 AES-GCM으로 잠그고, "ID|자료 이름"을 함께 묶어(다른 칸으로 바꿔치기 못 하게) 보냅니다.
   · 서버(학교 업무판 구글 시트)에는 잠긴 글자와 인증값의 해시만 남습니다. 비밀 문구·암호화 열쇠는 기기 밖으로 나가지 않습니다.

   [기기 종류]
   · 내 기기(personal): 교무실 PC·휴대폰. 모든 tt_ 자료를 동기화하고, 열쇠를 이 기기에 기억(ttv_vault).
   · 교실 기기(classroom): 전자칠판 등 공용. 수업에 필요한 자료(CLASS_KEYS)만 받고, 열쇠는 창을 닫으면 사라지는 곳(sessionStorage)에만 둠.
     잠그면 받은 자료를 이 기기에서 모두 지움.

   [합치는 규칙] 자료 이름(tt_…)마다 더 나중에 고친 쪽이 이깁니다. 처음 연결할 때만 고른 쪽(기본: 보관함)이 이깁니다. 져서 바뀐 값은 이 기기 복구함에 30일. */
(function () {
  'use strict';
  var DEV = 'ttv_device', CFG = 'ttv_vault', SES = 'ttv_session', META = 'ttv_meta', SRV = 'ttv_server';
  var LOCAL_ONLY = ['tt_remote_v1', 'tt_rstate_v1', 'tt_board_v1', 'tt_board_cache_v1', 'tt_last_backup', 'tt_probe', 'tt_mode', 'tt_ui_v1', 'tt_clsbook_v1', 'tt_trip_v1', 'tt_mytel_v1'];   // tt_clsbook_v1 = 우리 반 연락처(v2.96): 자동 동기화에 넣지 않고 연락처 칸이 합쳐서 주고받음
  var CLASS_KEYS = ['tt_roster_v1', 'tt_timetable_v1', 'tt_journal_v1', 'tt_group_v1', 'tt_group_v2', 'tt_school_v1', 'tt_class_v1', 'tt_duty_v1', 'tt_calendar_v1', 'tt_book_v1', 'tt_bookink_v1', 'tt_me_v1', 'tt_onepage_v1', 'tt_sitescls_v1', 'tt_ciroom_v1'];   // v2.196 한 장 수업 · 수업용 사이트(수업용만 따로 뽑은 목록) · 오늘 들어가는 반 학급 정보(번호만)도 교실 기기로   // v2.72 내 쌤 노트(애칭·한 줄)도 교실 기기에서 내 이름표로   // PLAN_수업: 교과서 진도·판서도 교실 기기와 함께
  var URL_RE = /^https:\/\/script\.google\.com\/(?:a\/macros\/[^\/?#\s]+|macros)\/s\/[\w-]+\/exec$/;
  var ITER = 310000, IDLE_MS = 20 * 60 * 1000;
  var enc = new TextEncoder(), dec = new TextDecoder();

  function J(s) { try { return JSON.parse(s); } catch (e) { return null; } }
  var LS = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, del: function (k) { try { localStorage.removeItem(k); } catch (e) {} } };
  var SS = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }, del: function (k) { try { sessionStorage.removeItem(k); } catch (e) {} } };
  function b64(u8) { var s = ''; for (var i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
  /* v2.188.1 열쇠 글자 풀기: 시트에 저장되며 앞에 ' 가 붙거나, 줄바꿈·빈칸·URL용 글자(-_)가 섞이거나, 끝의 = 가 빠져도 풀리게.
     그래도 깨진 글자면 'B64BAD'(errText가 다시 정하는 방법을 안내) — 예전에는 atob 오류 글이 그대로 보였음 */
  function unb64(s) {
    var t = String(s == null ? '' : s).replace(/^'+/, '').replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
    if (!t || !/^[A-Za-z0-9+\/]*$/.test(t) || t.length % 4 === 1) throw new Error('B64BAD');
    while (t.length % 4) t += '=';
    var b; try { b = atob(t); } catch (e) { throw new Error('B64BAD'); }
    var u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u;
  }
  /* v2.188.1 새 소금(salt)·열쇠 글자는 숫자·영문으로 시작하게: + = / 로 시작하면 구글 시트가 수식으로 바꿔 저장해 다음에 못 풀 수 있음 */
  function safeB64(n) { for (var i = 0; i < 20; i++) { var x = b64(crypto.getRandomValues(new Uint8Array(n))); if (/^[A-Za-z0-9]/.test(x)) return x; } return x; }
  function hex(u8) { return Array.prototype.map.call(u8, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }

  /* ---------- 상태 ---------- */
  var st = { busy: false, last: 0, error: '', pulled: 0, held: [] };
  var firstPrefer = '', allowOnce = {};   // v2.227 처음 연결할 때 어느 쪽을 쓸지('server'|'local'|'newer') · 사용자가 올리기를 허락한 칸
  function mode() { return LS.get(DEV) === 'classroom' ? 'classroom' : (J(LS.get(CFG)) ? 'personal' : ''); }
  function active() {
    if (mode() === 'classroom') { var s = J(SS.get(SES)); return s && s.k ? s : null; }
    return J(LS.get(CFG));
  }
  function metaStore() { return mode() === 'classroom' ? SS : LS; }
  function getMeta() { var m = J(metaStore().get(META)); var c = active(); return m && c && m.id === c.id ? m : { id: c ? c.id : '', keys: {} }; }
  function saveMeta(m) { metaStore().set(META, JSON.stringify(m)); }
  function allowed(k) {
    if (!/^tt_[a-z0-9_]{1,40}$/.test(k) || LOCAL_ONLY.indexOf(k) >= 0) return false;
    return mode() === 'classroom' ? CLASS_KEYS.indexOf(k) >= 0 : true;
  }
  function localKeys() {
    var out = [];
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && allowed(k)) out.push(k); } } catch (e) {}
    return out;
  }
  function tell(type, extra) {
    var msg = Object.assign({ tt: 'vault', type: type, status: status() }, extra || {});
    try { if (window.parent && window.parent !== window) window.parent.postMessage(msg, location.origin); } catch (e) {}
  }
  function status() { var c = active(); return { mode: mode(), id: c ? c.id : '', busy: st.busy, last: st.last, error: st.error, held: st.held || [] }; }

  /* ---------- 암호 ---------- */
  async function derive(pass, saltB64) {
    var base = await crypto.subtle.importKey('raw', enc.encode(String(pass).normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
    var bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(saltB64), iterations: ITER }, base, 512));
    return { k: b64(bits.slice(0, 32)), auth: hex(bits.slice(32)) };
  }
  var keyCache = {};
  async function aes(kB64) { return keyCache[kB64] || (keyCache[kB64] = await crypto.subtle.importKey('raw', unb64(kB64), 'AES-GCM', false, ['encrypt', 'decrypt'])); }
  async function gz(u8, pack) {
    var s = new Blob([u8]).stream().pipeThrough(pack ? new CompressionStream('gzip') : new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  async function seal(c, key, text) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: enc.encode(c.id + '|' + key) }, await aes(c.k), await gz(enc.encode(text), true)));
    return 'v1.' + b64(iv) + '.' + b64(ct);
  }
  async function unseal(c, key, data) {
    var p = String(data).split('.');
    if (p[0] !== 'v1' || p.length !== 3) throw new Error('알 수 없는 형식');
    var pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(p[1]), additionalData: enc.encode(c.id + '|' + key) }, await aes(c.k), unb64(p[2]));
    return dec.decode(await gz(new Uint8Array(pt), false));
  }
  async function sha(text) { return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(text)))); }

  /* ---------- 서버 ---------- */
  function server() { return J(LS.get(SRV)) || {}; }
  /* v2.188.1 연결이 불안할 때: 읽기는 20초(올리기 등 쓰기는 90초) 넘게 답이 없으면 끊고, 읽기만 하는 요청은 한 번 더 시도(1.5초 뒤).
     쓰기(vpush·vreg 등)와 번호 확인(ropen, 틀린 횟수가 늘어남)은 두 번 보내지 않음 */
  var RETRY_OK = ['vpull', 'vinfo', 'rlist', 'rget', 'rpend', 'rstat', 'cpget', 'cplist', 'rcget', 'lunch'];
  async function callOnce(s, action, body, ms) {
    var ctl = typeof AbortController === 'function' ? new AbortController() : null, tm = ctl ? setTimeout(function () { ctl.abort(); }, ms) : null;
    try {
      var res = await fetch(s.url, { method: 'POST', redirect: 'follow', credentials: 'omit', cache: 'no-store', signal: ctl ? ctl.signal : undefined,
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action: action, pw: s.pw }, body)) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.text();
    } catch (e) { if (e && e.name === 'AbortError') throw new Error('TIMEOUT'); throw e; }
    finally { if (tm) clearTimeout(tm); }
  }
  function shaky(e) { var m = String(e && e.message || e); return e instanceof TypeError || m === 'TIMEOUT' || /^HTTP 5\d\d|Failed to fetch|NetworkError|Load failed/.test(m); }
  async function call(action, body) {
    var s = server();
    if (!s.url || !URL_RE.test(s.url) || !s.pw) throw new Error('NOSERVER');
    var text, again = RETRY_OK.indexOf(action) >= 0 && !(action === 'lunch' && body && body.op !== 'get'), ms = again ? 20000 : 90000;
    try { text = await callOnce(s, action, body, ms); }
    catch (e) { if (!again || !shaky(e)) throw e; await new Promise(function (r) { setTimeout(r, 1500); }); text = await callOnce(s, action, body, ms); }
    var j = J(text);
    if (!j && again) { await new Promise(function (r) { setTimeout(r, 1500); }); j = J(await callOnce(s, action, body, ms)); }   // 구글이 잠깐 오류 쪽(HTML)을 줄 때
    if (!j) throw new Error('NOVAULT');
    if (!j.ok) throw new Error(j.error || '알 수 없는 오류');
    return j;
  }
  function errText(e) {
    var m = String(e && e.message || e);
    if (m === 'NOSERVER') return '학교 업무판 주소와 학교 비밀번호가 필요해요.';
    if (m === 'NOVAULT') return '업무판에 보관함 기능이 아직 없어요. 업무판 Code.gs를 새 버전으로 바꿔 주세요.';
    if (m.indexOf('VAUTH') >= 0) return '비밀 문구가 맞지 않아요.';
    if (m.indexOf('VNOUSER') >= 0) return '보관함에 없는 ID예요.';
    if (m.indexOf('RLOCKED') >= 0) return '번호가 5번 틀려 잠겼어요. 선생님 휴대폰이나 교무실 PC의 쌤 노트에서 번호를 다시 정하면 풀려요.';
    if (m.indexOf('RPIN:') >= 0) return '번호가 맞지 않아요. (남은 기회 ' + m.split('RPIN:')[1].replace(/\D.*$/, '') + '번)';
    if (m.indexOf('RNOUSER') >= 0) return '교실 열기를 설정하지 않은 선생님이에요.';
    if (m === 'B64BAD' || /atob|correctly encoded|InvalidCharacterError/i.test(m)) return '저장된 열쇠 글자가 깨져서 풀지 못했어요. 칠판 연결이면 새 숫자로 다시 연결하고, 숫자 6자리 열기면 내 기기에서 번호를 다시 정해 주세요.';
    if (m === 'ROOMKEY') return '업무판의 교실 열쇠가 바뀌었어요. 이 기기를 [나만 쓰는 기기로 되돌리기] 한 뒤 공용 비밀번호로 교실 기기를 다시 정해 주세요.';
    if (m === 'TIMEOUT') return '업무판이 너무 오래 답하지 않아요. 잠시 뒤 다시 해 주세요.';
    if (m.indexOf('OperationError') >= 0 || (e && e.name === 'OperationError')) return '열쇠를 풀지 못했어요. 내 기기에서 번호를 다시 정해 주세요.';
    if (m.indexOf('AUTH') >= 0) return '학교 비밀번호가 맞지 않아요.';
    if (e instanceof TypeError || /Failed to fetch|NetworkError|Load failed/i.test(m)) return '인터넷이나 업무판에 연결할 수 없어요.';
    return m;
  }

  /* ---------- 동기화 ---------- */
  /* 마지막으로 맞춘 뒤 이 기기에서 바뀐 자료는 "방금 고침"으로 표시 */
  async function markLocal() {
    var meta = getMeta(), ch = false;
    for (var k of localKeys().concat(Object.keys(meta.keys))) {
      if (!allowed(k)) continue;
      var v = LS.get(k), h = v == null ? '' : await sha(v), m = meta.keys[k] || { ver: 0, h: '' };
      if (h !== m.h && !m.d) { m.d = Date.now(); meta.keys[k] = m; ch = true; }
    }
    if (ch) saveMeta(meta);
  }
  /* v2.80.2 휴지통: 다른 기기에서 온 '지움' 때문에 사라진 자료를 이 기기(IndexedDB "ttv_trash")에 30일 보관 — 백업·동기화에 안 들어감 */
  function trashDb() { return new Promise(function (ok, no) { var r = indexedDB.open('ttv_trash', 1); r.onupgradeneeded = function () { r.result.createObjectStore('t'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; }); }
  async function trash(key, v) {
    try {
      var db = await trashDb();
      await new Promise(function (ok) { var t = db.transaction('t', 'readwrite'), s = t.objectStore('t'), now = Date.now();
        s.put({ key: key, v: v, at: now }, key + '|' + now);
        var c = s.openCursor(); c.onsuccess = function () { var x = c.result; if (!x) return; if (now - (x.value.at || 0) > 30 * 864e5) x.delete(); x.continue(); };
        t.oncomplete = ok; t.onerror = ok; });
      db.close();
    } catch (e) {}
  }
  async function trashList() {
    try { var db = await trashDb(); var out = await new Promise(function (ok) { var t = db.transaction('t', 'readonly'), q = t.objectStore('t').getAll(); q.onsuccess = function () { ok(q.result || []); }; q.onerror = function () { ok([]); }; }); db.close();
      return out.map(function (x) { return { key: x.key, at: x.at, size: String(x.v || '').length }; }).sort(function (a, b) { return b.at - a.at; }); } catch (e) { return []; }
  }
  async function trashRestore(key, at) {
    try { var db = await trashDb(); var x = await new Promise(function (ok) { var q = db.transaction('t', 'readonly').objectStore('t').get(key + '|' + at); q.onsuccess = function () { ok(q.result); }; q.onerror = function () { ok(null); }; }); db.close();
      if (!x || !allowed(key)) return { error: '휴지통에서 찾지 못했어요.' }; LS.set(key, x.v); await sync(); return { ok: true }; } catch (e) { return { error: errText(e) }; }
  }
  /* v2.201 자리표(tt_seat_v1 {t, v:{c:{반:{at…}}, n:{반:{번호:비고}}, p:{반:…}}}) 합치기: 반마다 at 이 더 나중인 쪽, 비고·인쇄 설정은 더 나중에 저장한 쪽 (번호·역할만, 이름 없음) */
  function seatMerge(a, b) {
    if (!a || !a.v || !b || !b.v) return null;
    var nw = (+a.t || 0) >= (+b.t || 0) ? a : b, od = nw === a ? b : a, out = { v: 1, c: {}, n: {}, p: {} };
    var ids = {}; ['c', 'n', 'p'].forEach(function (f) { [a.v[f], b.v[f]].forEach(function (o) { Object.keys(o || {}).forEach(function (k) { ids[k] = 1; }); }); });
    Object.keys(ids).forEach(function (k) {
      var x = a.v.c && a.v.c[k], y = b.v.c && b.v.c[k], z = !x ? y : !y ? x : ((+x.at || 0) >= (+y.at || 0) ? x : y); if (z) out.c[k] = z;
      ['n', 'p'].forEach(function (f) { var q = (nw.v[f] && nw.v[f][k] != null) ? nw.v[f][k] : (od.v[f] && od.v[f][k]); if (q != null) out[f][k] = q; });
    });
    return { t: Date.now(), v: out };
  }
  async function pull() {
    var c = active(); if (!c) return [];
    var meta = getMeta(), since = {};
    Object.keys(meta.keys).forEach(function (k) { since[k] = meta.keys[k].ver || 0; });
    since.tt_clsbook_v1 = 8e15;   // 연락처 칸은 여기서 받지 않음
    var j = await call('vpull', { id: c.id, auth: c.auth, since: since, keys: mode() === 'classroom' ? CLASS_KEYS : undefined });
    var changed = [];
    for (var it of j.items || []) {
      if (!allowed(it.key)) continue;
      var m = meta.keys[it.key] || { ver: 0, h: '' };
      if (it.ver <= (m.ver || 0)) continue;
      var obj = J(await unseal(c, it.key, it.data)); if (!obj) continue;
      var local = LS.get(it.key), lh = local == null ? '' : await sha(local);
      var keepMine = lh !== m.h && m.d && m.d > it.ver;   // 이 기기에서 더 나중에 고침 → 올림
      if (firstPrefer === 'server') keepMine = false;       // v2.227 처음 연결: 기본은 보관함 자료로 맞춤(이 기기 자료는 복구함에 30일)
      else if (firstPrefer === 'local' && local != null) keepMine = true;
      if (keepMine) {
        if (it.key === 'tt_seat_v1' && obj.v != null) { var sm = seatMerge(J(local), J(obj.v)); if (sm) { LS.set(it.key, JSON.stringify(sm)); changed.push(it.key); } }   // v2.201 자리표는 통째로 덮지 않고 반마다 더 나중 것을 골라 합침
        meta.keys[it.key] = Object.assign(m, { ver: it.ver }); continue;
      }
      var nh = obj.v == null ? '' : await sha(obj.v);
      if (mode() === 'personal' && local != null && lh !== nh && (obj.v == null || lh !== m.h)) await trash(it.key, local);   // v2.227 덮어쓰기·지움 전 값은 이 기기 복구함에(내 기기만 — 공용 기기에는 남기지 않음)
      if (obj.v == null) LS.del(it.key); else LS.set(it.key, obj.v);
      meta.keys[it.key] = { ver: it.ver, h: nh, n: obj.v == null ? 0 : obj.v.length };
      if (lh !== meta.keys[it.key].h) changed.push(it.key);
    }
    saveMeta(meta);
    return changed;
  }
  async function push() {
    var c = active(); if (!c) return;
    var meta = getMeta(), items = [], size = 0, held = [];
    var keys = Array.from(new Set(localKeys().concat(Object.keys(meta.keys)))).filter(allowed);
    for (var k of keys) {
      var v = LS.get(k), h = v == null ? '' : await sha(v), m = meta.keys[k] || { ver: 0, h: '' };
      if (h === m.h) { if (m.d) { delete m.d; meta.keys[k] = m; } if (m.n == null && v != null && m.ver) { m.n = v.length; meta.keys[k] = m; } continue; }
      if (v == null && !m.ver) continue;
      if (v == null && mode() === 'classroom') continue;   // v2.80.2 교실 기기는 선생님 자료를 지우지 않음 (다른 탭이 이 기기 자료를 비웠을 때 '지움'이 올라가 내 기기 자료까지 사라지던 문제)
      if (mode() === 'personal' && m.ver && !allowOnce[k]) {   // v2.227 빈 자료 보호: 크게 줄었거나 통째로 지워진 칸은 올리기 전에 확인
        var was = m.n || 0, now = v == null ? 0 : v.length;
        if ((v == null && was >= 300) || (v != null && was >= 1500 && now < was * 0.2)) { held.push({ key: k, was: was, now: now }); continue; }
      }
      var ver = Math.max(Date.now(), (m.ver || 0) + 1), data = await seal(c, k, JSON.stringify({ v: v }));
      items.push({ key: k, ver: ver, data: data, h: h, n: v == null ? 0 : v.length }); size += data.length;
      if (size > 3000000 || items.length >= 30) break;
    }
    st.held = held;
    if (!items.length) { saveMeta(meta); return 0; }
    var j = await call('vpush', { id: c.id, auth: c.auth, items: items.map(function (x) { return { key: x.key, ver: x.ver, data: x.data }; }) });
    var rejected = 0;
    items.forEach(function (x) {
      var r = j.results && j.results[x.key];
      if (r && r.ok) meta.keys[x.key] = { ver: x.ver, h: x.h, n: x.n }; else rejected++;
    });
    saveMeta(meta);
    return rejected;
  }
  /* v2.196 교실 기기용 따로 뽑은 목록: 내 기기는 자주 가는 사이트(tt_sites_v1)에서 '수업용'만 tt_sitescls_v1 로 만들어 올리고,
     교실 기기는 받은 목록을 이 기기 tt_sites_v1 로 펼침(교실 기기 tt_sites_v1 은 올리지 않고, 잠그면 지워짐). 업무용·개인용 주소는 칠판에 가지 않음 */
  function classViews(after) {
    try {
      if (mode() === 'classroom') {
        if (!after) return;
        var c = J(LS.get('tt_sitescls_v1'));
        if (c && Array.isArray(c.items)) { var nv = JSON.stringify({ v: 1, room: 1, items: c.items.map(function (x, i) { return { id: 'r' + i, t: x.t, u: x.u, c: 'class' }; }) }); if (LS.get('tt_sites_v1') !== nv) LS.set('tt_sites_v1', nv); }
        return;
      }
      if (after) return;
      var D = J(LS.get('tt_sites_v1')); if (!D || !Array.isArray(D.items)) return;
      var items = D.items.filter(function (x) { return x && x.c === 'class' && /^https?:\/\//i.test(String(x.u || '')); }).slice(0, 60).map(function (x) { return { t: String(x.t || '').slice(0, 60), u: String(x.u) }; });
      var v = JSON.stringify({ v: 1, items: items }), o = LS.get('tt_sitescls_v1');
      if (o !== v && (items.length || o != null)) LS.set('tt_sitescls_v1', v);
    } catch (e) {}
  }
  var running = null;
  function sync() {
    if (running) return running;
    if (!active()) return Promise.resolve();
    st.busy = true; tell('status');
    running = (async function () {
      try {
        classViews(false);
        await markLocal();
        var changed = await pull();
        classViews(true);
        var rej = await push();
        if (rej) { changed = changed.concat(await pull()); await push(); }
        st.last = Date.now(); st.error = '';
        if (changed.length) tell('changed', { keys: changed });
      } catch (e) { st.error = errText(e); }
      st.busy = false; running = null; tell('status');
    })();
    return running;
  }

  /* ---------- 교실 기기 ---------- */
  var KEEP = ['tt_board_v1', 'tt_mode'];   // tt_board_v1: 교실 기기에서는 공용 비밀번호가 아니라 교실 열쇠(rk_…)만 들어 있음 (v2.195.0, shared/tt.js roomKey)
  /* v2.195.0 교실 기기에서 내 기기로 되돌릴 때: 교실 열쇠는 내 기기에서 쓸 수 없으니 지움(업무판 주소는 남김) */
  function dropRoomKey() {
    var s = server(); if (/^rk_/.test(String(s.pw || ''))) LS.set(SRV, JSON.stringify({ url: s.url || '' }));
    try { var b = JSON.parse(LS.get('tt_board_v1') || 'null'); if (b && /^rk_/.test(String(b.pw || ''))) { delete b.pw; LS.set('tt_board_v1', JSON.stringify(b)); } } catch (e) {}
    LS.del('ttv_rktry');
  }
  function wipeLocal() {
    var del = [];
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('tt_') === 0 && KEEP.indexOf(k) < 0) del.push(k); } } catch (e) {}
    del.forEach(function (k) { LS.del(k); });
    SS.del(SES); SS.del(META);
  }

  /* ---------- 바깥 화면이 부르는 기능 ---------- */
  async function login(o, wantMode) {
    var s0 = server(), s = { url: String(o.url || s0.url || '').trim(), pw: String(o.pw || s0.pw || '') };
    if (!URL_RE.test(s.url)) throw new Error('업무판 주소는 https://script.google.com/…/exec 형태여야 해요.');
    if (!s.pw) throw new Error('학교 비밀번호를 넣어 주세요.');
    if (s0.sk && s.url === s0.url && s.pw === s0.pw) s.sk = s0.sk;   // v2.195.0 교실 열쇠로 바꾼 교실 기기: 학교 게시물 열쇠도 그대로
    LS.set(SRV, JSON.stringify(s));
    var id = String(o.id || '').trim().toLowerCase(), pass = String(o.pass || '');
    if (!/^[a-z0-9_.-]{3,30}$/.test(id)) throw new Error('ID는 영문 소문자·숫자 3~30자로 정해 주세요.');
    if (pass.length < 8) throw new Error('비밀 문구는 8자 이상이어야 해요.');
    var info = await call('vinfo', { id: id }), salt, d;
    if (!info.exists) {
      if (wantMode === 'classroom') throw new Error('보관함에 없는 ID예요. 먼저 내 기기(교무실 PC)에서 보관함을 만들어 주세요.');
      if (!o.create) return { needCreate: true };
      salt = safeB64(16);
      d = await derive(pass, salt);
      await call('vreg', { id: id, salt: salt, auth: d.auth });
    } else {
      salt = info.salt; d = await derive(pass, salt);
      await call('vpull', { id: id, auth: d.auth, since: {}, keys: ['tt__check'] });   // 비밀 문구 확인
    }
    return { id: id, salt: salt, k: d.k, auth: d.auth, created: !info.exists };
  }
  /* ---------- 교실 기기 열기 도우미 ---------- */
  var asks = {};
  async function pinKey(pin, saltB64, s) {
    var base = await crypto.subtle.importKey('raw', enc.encode(String(pin)), 'PBKDF2', false, ['deriveBits']);
    var bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(saltB64), iterations: ITER }, base, 512));
    var o = { raw: bits.slice(0, 32), v: hex(bits.slice(32)) };
    if (s) o.key = await envKey(o.raw, s);
    return o;
  }
  async function envKey(raw, s) {
    var m = new Uint8Array(raw.length + s.length); m.set(raw); m.set(s, raw.length);
    return crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', m), 'AES-GCM', false, ['encrypt', 'decrypt']);
  }
  async function ecdhKey(priv, pubB64) {
    var pub = await crypto.subtle.importKey('raw', unb64(pubB64), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    var bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: pub }, priv, 256);
    return crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', bits), 'AES-GCM', false, ['encrypt', 'decrypt']);
  }
  async function envSeal(key, text) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: enc.encode('ttroom') }, key, enc.encode(text)));
    return 'v1.' + b64(iv) + '.' + b64(ct);
  }
  async function envOpen(key, data) {
    var p = String(data).split('.');
    if (p[0] !== 'v1' || p.length !== 3) throw new Error('알 수 없는 형식');
    return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(p[1]), additionalData: enc.encode('ttroom') }, key, unb64(p[2])));
  }
  async function matchCode(pubB64) { var h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(pubB64))); return String(10 + ((h[0] << 8 | h[1]) % 90)); }
  async function startRoom(cr, name, mask) {
    if (!cr || !cr.id || !cr.k || !cr.auth) throw new Error('열쇠가 올바르지 않아요.');
    SS.set(SES, JSON.stringify({ id: cr.id, k: cr.k, auth: cr.auth, last: Date.now(), name: name || cr.id, mask: mask !== false }));
    keyCache = {};
    await sync();
    if (st.error) { var er = st.error; wipeLocal(); return { error: er }; }
    startLoop();
    return { ok: true, name: name };
  }

  /* v2.82 반 칠판 칸 도우미 */
  var CB_KEYS = ['tt_cb_v1', 'tt_remote_v1', 'tt_rstate_v1'], pairs = {};
  /* v2.83 학교 공통 게시물 열쇠: 공용 비밀번호 → PBKDF2 (한 번 만들면 이 창에서 기억) */
  var schK = null;
  async function schKey() {
    var sv = server(), pw = sv.pw; if (!pw) throw new Error('NOSERVER');
    if (sv.sk && /^rk_/.test(pw)) return { id: 'school', k: sv.sk };            // v2.195.0 교실 기기: 공용 비밀번호 대신 미리 만들어 둔 열쇠
    if (schK && schK.pw === pw) return schK.c;
    var d = await derive('ssamnote-board-post|' + pw, b64(enc.encode('ttcp-school-v1')));
    schK = { pw: pw, c: { id: 'school', k: d.k } }; return schK.c;
  }
  async function castOpen(data) { try { var c = await schKey(); return J(await unseal(c, 'rcast', data)); } catch (e) { return null; } }
  function cpErr(e) {
    var m = String(e && e.message || e);
    if (/지원하지 않는 요청|알 수 없|unknown|cpput|cpget|cplist|cpdel|cpsetlist|is not defined|not a function/i.test(m)) return '업무판에 칠판 게시판 기능이 아직 없어요 (업무판 Apps Script에 RoomPost.gs를 넣어 주세요).';
    if (m === 'ADMIN_EXPIRED') return '관리자 모드가 끝났어요. 다시 켜 주세요.';
    return errText(e);
  }
  async function pairBox(code, create) {
    var id = 'pair' + code, info = await call('vinfo', { id: id });
    if (create && info.exists) return null;
    if (!create && !info.exists) return null;
    var salt = create ? safeB64(16) : info.salt, d = await derive('ttpair-' + code + '-ssamnote', salt);
    if (create) {
      await call('vreg', { id: id, salt: salt, auth: d.auth });
      var back = await call('vinfo', { id: id });                       // v2.188.1 시트에 제대로 저장됐는지 한 번 더 확인 → 다르면 다른 숫자로
      if (!back.exists || String(back.salt) !== salt) { try { await call('vwipe', { id: id, auth: d.auth }); } catch (e) {} return null; }
    }
    return { id: id, k: d.k, auth: d.auth };
  }

  var Vault = {
    status: status,
    trashList: trashList, trashRestore: trashRestore,
    /* v2.227 올리기를 보류한 칸(크게 줄었거나 지워짐): 그래도 올리기 / 보관함 값으로 되돌리기 */
    releaseHeld: async function (keys) { (keys || []).forEach(function (k) { allowOnce[k] = true; }); await sync(); allowOnce = {}; return status(); },
    revertHeld: async function (keys) {
      var meta = getMeta();
      for (var k of keys || []) { if (!allowed(k)) continue; var v = LS.get(k); if (v != null && mode() === 'personal') await trash(k, v); LS.del(k); delete meta.keys[k]; }
      saveMeta(meta); await sync(); return status();
    },
    /* 내 기기 연결. 처음이면 o.create=true 로 다시 부름. 이미 있는 보관함이면 o.prefer: 'server'(기본, 보관함 자료 우선·이 기기에서 달랐던 자료는 복구함 30일) · 'local'(이 기기 자료로 덮기) · 'newer'(칸마다 나중에 고친 쪽). 이 기기에만 있던 칸은 올림 */
    connectPersonal: async function (o) {
      try {
        var r = await login(o, 'personal'); if (r.needCreate) return r;
        LS.set(DEV, 'personal'); LS.set(CFG, JSON.stringify({ id: r.id, salt: r.salt, k: r.k, auth: r.auth }));
        LS.del(META); keyCache = {};
        firstPrefer = ['server', 'local', 'newer'].indexOf(o.prefer) >= 0 ? o.prefer : 'server';
        await sync(); firstPrefer = '';
        if (st.error) return { error: st.error };
        startLoop();
        return { ok: true, created: r.created };
      } catch (e) { return { error: errText(e) }; }
    },
    /* 교실 기기로 정하기(전자칠판). 이 기기의 학생 자료는 지움 */
    setClassroom: function (o) {
      var s0 = server(), s = { url: String(o.url || '').trim(), pw: String(o.pw || '') };
      if (!URL_RE.test(s.url)) return { error: '업무판 주소는 https://script.google.com/…/exec 형태여야 해요.' };
      if (!s.pw) return { error: '학교 비밀번호를 넣어 주세요.' };
      if (/^rk_/.test(s.pw)) { if (!(s0.sk && s0.pw === s.pw && s0.url === s.url)) return { error: '학교 공용 비밀번호를 넣어 주세요.' }; s.sk = s0.sk; }   // v2.195.0 교실 열쇠는 그대로 다시 쓸 때만
      LS.set(SRV, JSON.stringify(s)); LS.del(CFG); LS.del(META); wipeLocal(); LS.set(DEV, 'classroom'); LS.del('ttv_rktry');
      try { var b = JSON.parse(LS.get('tt_board_v1') || 'null') || {}; if (b.url !== s.url || !b.pw) { b.url = s.url; b.pw = s.pw; delete b.hidden; LS.set('tt_board_v1', JSON.stringify(b)); } } catch (e) {}   // v2.80.1 업무판 연결도 함께
      return { ok: true };
    },
    /* 교실 기기에서 수업 시작 */
    unlock: async function (o) {
      try {
        wipeLocal();
        var r = await login(o, 'classroom');
        SS.set(SES, JSON.stringify({ id: r.id, k: r.k, auth: r.auth, last: Date.now() }));
        keyCache = {};
        await sync();
        if (st.error) { wipeLocal(); return { error: st.error }; }
        startLoop();
        return { ok: true };
      } catch (e) { wipeLocal(); return { error: errText(e) }; }
    },
    /* 교실 기기: 수업 끝(잠그기) — 남은 변경을 올린 뒤 지움
       v2.196 올리지 못했으면(인터넷 끊김 등) 지우기 전에 { unsaved } 로 알려 화면이 먼저 묻게 함. o.force: 그래도 잠금(교시 끝 자동 잠금은 한 번 더 시도한 뒤 지움) */
    lock: async function (o) {
      o = o || {};
      try { if (running) await running; if (active()) await sync(); } catch (e) { st.error = errText(e); }   // 돌던 동기화가 방금 저장한 진도를 놓쳤을 수 있으니 한 번 더
      if (active() && st.error) {
        if (!o.force) return { unsaved: true, error: st.error };
        try { await new Promise(function (r) { setTimeout(r, 2500); }); await sync(); } catch (e) {}
      }
      wipeLocal(); tell('status'); return { ok: true };
    },
    syncNow: function () { return sync().then(status); },
    /* 이 기기 연결 끊기 (내 기기: 자료는 이 기기에 남음 / 교실 기기: 일반 기기로 되돌림) */
    disconnect: function () {
      if (mode() === 'classroom') { wipeLocal(); dropRoomKey(); }
      LS.del(CFG); LS.del(META); LS.del(DEV); keyCache = {}; tell('status'); return { ok: true };
    },
    /* 보관함 지우기 (서버의 내 자료와 ID를 모두 지움) */
    wipeServer: async function () {
      var c = active(); if (!c) return { error: '연결되어 있지 않아요.' };
      try { await call('vwipe', { id: c.id, auth: c.auth }); Vault.disconnect(); return { ok: true }; }
      catch (e) { return { error: errText(e) }; }
    },
    /* PLAN_수업 4단계: 휴대폰 리모컨 — 같은 보관함 ID의 두 기기가 잠근 글자 한 칸(tt_remote_v1 명령 · tt_rstate_v1 교실 화면 상태)으로 주고받음.
       자동 동기화(LOCAL_ONLY)에는 끼지 않습니다. */
    rsend: async function (key, obj) {
      var c = active(); if (!c) return { error: '보관함이 열려 있지 않아요.' };
      if (key !== 'tt_remote_v1' && key !== 'tt_rstate_v1' && !(key === 'tt_clsbook_v1' && mode() === 'personal')) return { error: 'key' };
      try {
        var ver = Date.now(), data = await seal(c, key, JSON.stringify({ v: JSON.stringify(obj) }));
        var j = await call('vpush', { id: c.id, auth: c.auth, items: [{ key: key, ver: ver, data: data }] });
        var r = j.results && j.results[key];
        return r && r.ok === false ? { error: '보내지 못했어요.' } : { ok: true, ver: ver };
      } catch (e) { return { error: errText(e) }; }
    },
    rget: async function (key, since) {
      var c = active(); if (!c) return { error: '보관함이 열려 있지 않아요.', off: true };
      if (key !== 'tt_remote_v1' && key !== 'tt_rstate_v1' && !(key === 'tt_clsbook_v1' && mode() === 'personal')) return { error: 'key' };
      try {
        var s = {}; s[key] = since || 0;
        var j = await call('vpull', { id: c.id, auth: c.auth, since: s, keys: [key] });
        var it = (j.items || []).filter(function (x) { return x.key === key; })[0];
        if (!it || it.ver <= (since || 0)) return { ok: true, ver: since || 0 };
        var o = J(await unseal(c, key, it.data));
        return { ok: true, ver: it.ver, obj: o && o.v ? J(o.v) : null };
      } catch (e) { return { error: errText(e) }; }
    },
    /* ---------- v2.10.0 교실 기기 열기: 이름 + 숫자 6자리 / 휴대폰으로 열기 ----------
       봉투 열쇠 = SHA-256(번호에서 만든 값 ‖ 서버의 임의 값 s). 번호 확인값(v)은 서버에 해시로만 남고, 5번 틀리면 잠김.
       봉투 안에는 보관함 열쇠(id·k·auth)만 있습니다. 번호·열쇠는 어디에도 그대로 저장하지 않습니다. */
    pinStatus: async function () {
      var c = active(); if (!c || mode() === 'classroom') return { off: true };
      try { return await call('rstat', { id: c.id, auth: c.auth }); } catch (e) { return { error: errText(e) }; }
    },
    pinSet: async function (o) {
      var c = active(); if (!c || mode() === 'classroom') return { error: '먼저 이 기기를 보관함과 연결해 주세요.' };
      var pin = String(o.pin || ''), name = String(o.name || '').trim();
      if (!/^\d{6}$/.test(pin)) return { error: '숫자 6자리로 정해 주세요.' };
      if (/^(\d)\1{5}$/.test(pin) || '0123456789'.indexOf(pin) >= 0 || '9876543210'.indexOf(pin) >= 0) return { error: '같은 숫자나 이어지는 숫자(111111, 123456)는 쓸 수 없어요.' };
      if (!name) return { error: '칠판에 보일 이름을 넣어 주세요.' };
      try {
        var salt = safeB64(16), s = unb64(safeB64(32));
        var d = await pinKey(pin, salt, s);
        var env = await envSeal(d.key, JSON.stringify({ id: c.id, k: c.k, auth: c.auth }));
        return await call('rset', { id: c.id, auth: c.auth, name: name, salt: salt, v: d.v, s: b64(s), env: env });
      } catch (e) { return { error: errText(e) }; }
    },
    pinOff: async function () {
      var c = active(); if (!c) return { error: '연결되어 있지 않아요.' };
      try { await call('rdel', { id: c.id, auth: c.auth }); return { ok: true }; } catch (e) { return { error: errText(e) }; }
    },
    roomList: async function () { try { return await call('rlist', {}); } catch (e) { return { error: errText(e) }; } },
    /* 칠판: 이름(h·salt) + 번호로 열기 */
    roomOpen: async function (o) {
      try {
        wipeLocal();
        var d = await pinKey(String(o.pin || ''), o.salt, null);
        var j = await call('ropen', { h: o.h, v: d.v, salt: o.salt });
        if (j.stale) { d = await pinKey(String(o.pin || ''), j.salt, null); j = await call('ropen', { h: o.h, v: d.v, salt: j.salt }); }
        var key = await envKey(d.raw, unb64(j.s));
        return await startRoom(JSON.parse(await envOpen(key, j.env)), j.name, o.mask);
      } catch (e) { wipeLocal(); return { error: errText(e) }; }
    },
    /* 칠판: 휴대폰으로 열기 요청 → {r, code} */
    roomAsk: async function (o) {
      try {
        var kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
        var pub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
        var r = hex(crypto.getRandomValues(new Uint8Array(16)));
        await call('rreq', { h: o.h, r: r, pub: b64(pub), room: o.room || '' });
        asks[r] = kp.privateKey;
        return { r: r, code: await matchCode(b64(pub)) };
      } catch (e) { return { error: errText(e) }; }
    },
    roomWait: async function (o) {
      var priv = asks[o.r]; if (!priv) return { error: '요청이 없어요.' };
      try {
        var j = await call('rget', { r: o.r });
        if (j.wait) return { wait: true };
        delete asks[o.r];
        if (j.no) return { error: '휴대폰에서 거절했어요.' };
        wipeLocal();
        var key = await ecdhKey(priv, j.pub);
        return await startRoom(JSON.parse(await envOpen(key, j.env)), j.name, o.mask);
      } catch (e) { wipeLocal(); return { error: errText(e) }; }
    },
    /* 내 기기: 칠판에서 온 열기 요청 보기 · 허락/거절 */
    roomPending: async function () {
      var c = active(); if (!c || mode() === 'classroom') return { items: [] };
      try {
        var j = await call('rpend', { id: c.id, auth: c.auth });
        for (var it of j.items || []) it.code = await matchCode(it.pub);
        return j;
      } catch (e) { return { items: [], error: errText(e) }; }
    },
    roomApprove: async function (o) {
      var c = active(); if (!c || mode() === 'classroom') return { error: '연결되어 있지 않아요.' };
      try {
        if (o.no) { await call('rans', { id: c.id, auth: c.auth, r: o.r, no: true }); return { ok: true }; }
        var kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
        var pub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
        var key = await ecdhKey(kp.privateKey, o.pub);
        var env = await envSeal(key, JSON.stringify({ id: c.id, k: c.k, auth: c.auth }));
        await call('rans', { id: c.id, auth: c.auth, r: o.r, pub: b64(pub), env: env });
        return { ok: true };
      } catch (e) { return { error: errText(e) }; }
    },
    /* ---------- v2.82 PLAN_교실화면: 반 칠판 칸 (교실 화면 전용 작은 보관함) ----------
       · 담임 기기가 만드는 '반 열쇠'(cred = {id, k, auth})는 그 반 칠판 칸만 엽니다 — 선생님 보관함(기록·상담·금고)과 완전히 따로.
       · 칸 이름은 세 개만: tt_cb_v1(칠판에 보일 허용 목록 묶음) · tt_remote_v1(긴급 전달·새로 받기 신호, 빠른 길) · tt_rstate_v1(칠판 → 담임: 확인함·마지막 접속)
       · 연결(짝 맺기): 칠판이 숫자 6자리 우편함(pair…)을 열고 ECDH 공개 열쇠를 넣음 → 담임 기기가 그 공개 열쇠로 반 열쇠를 봉투에 넣어 돌려줌.
         우편함은 학교 비밀번호가 있어야 열리고, 봉투는 칠판만 열 수 있음. 연결이 끝나면 우편함은 지웁니다. */
    cbCreate: async function () {
      try {
        var id = 'cb' + hex(crypto.getRandomValues(new Uint8Array(9))), pass = b64(crypto.getRandomValues(new Uint8Array(32)));
        var salt = safeB64(16), d = await derive(pass, salt);
        await call('vreg', { id: id, salt: salt, auth: d.auth });
        return { ok: true, cred: { id: id, k: d.k, auth: d.auth } };
      } catch (e) { return { error: errText(e) }; }
    },
    cbPush: async function (cred, key, obj) {
      if (!cred || !cred.id || !cred.k || CB_KEYS.indexOf(key) < 0) return { error: 'key' };
      try {
        var ver = Date.now(), data = await seal(cred, key, JSON.stringify({ v: JSON.stringify(obj) }));
        var j = await call('vpush', { id: cred.id, auth: cred.auth, items: [{ key: key, ver: ver, data: data }] });
        var r = j.results && j.results[key];
        return r && r.ok === false ? { error: '보내지 못했어요.' } : { ok: true, ver: ver };
      } catch (e) { return { error: errText(e), gone: /VNOUSER|VAUTH/.test(String(e && e.message)) }; }
    },
    cbPull: async function (cred, key, since) {
      if (!cred || !cred.id || !cred.k || CB_KEYS.indexOf(key) < 0) return { error: 'key' };
      try {
        var s = {}; s[key] = since || 0;
        var j = await call('vpull', { id: cred.id, auth: cred.auth, since: s, keys: [key] });
        var it = (j.items || []).filter(function (x) { return x.key === key; })[0];
        if (!it || it.ver <= (since || 0)) return { ok: true, ver: since || 0 };
        var o = J(await unseal(cred, key, it.data));
        return { ok: true, ver: it.ver, obj: o && o.v ? J(o.v) : null };
      } catch (e) { return { error: errText(e), gone: /VNOUSER|VAUTH/.test(String(e && e.message)) }; }
    },
    cbWipe: async function (cred) {
      if (!cred || !cred.id) return { error: 'cred' };
      try { await call('vwipe', { id: cred.id, auth: cred.auth }); return { ok: true }; } catch (e) { return { error: errText(e) }; }
    },
    /* ---------- v2.83 PLAN_교실화면 3단계: 칠판 게시물(PDF 쪽 그림) — board/RoomPost.gs ----------
       · 우리 반 게시물: 반 열쇠로 잠금(칠판·담임 기기만 열 수 있음) · 학교 공통 게시물: 공용 비밀번호에서 만든 열쇠로 잠금(올리기는 관리자만)
       · 쪽 하나 = 그림(data:image/jpeg) 글자 하나. 서버에는 잠긴 글자만 갑니다. */
    cbFilePut: async function (cred, pid, pg, text) {
      if (!cred || !cred.id || !cred.k) return { error: 'cred' };
      try { var data = await seal(cred, 'cbp_' + pid + '_' + pg, String(text));
        await call('cpput', { scope: 'cb', id: cred.id, auth: cred.auth, pid: pid, pg: pg, data: data }); return { ok: true };
      } catch (e) { return { error: cpErr(e), gone: /VNOUSER|VAUTH/.test(String(e && e.message)) }; }
    },
    cbFileGet: async function (cred, pid, pg) {
      if (!cred || !cred.id || !cred.k) return { error: 'cred' };
      try { var j = await call('cpget', { scope: 'cb', id: cred.id, auth: cred.auth, pid: pid, pg: pg });
        return j.data ? { ok: true, text: await unseal(cred, 'cbp_' + pid + '_' + pg, j.data) } : { ok: true, none: true };
      } catch (e) { return { error: cpErr(e), gone: /VNOUSER|VAUTH/.test(String(e && e.message)) }; }
    },
    cbFileDel: async function (cred, pid) {
      if (!cred || !cred.id) return { error: 'cred' };
      try { await call('cpdel', { scope: 'cb', id: cred.id, auth: cred.auth, pid: pid }); return { ok: true }; } catch (e) { return { error: cpErr(e) }; }
    },
    schFilePut: async function (tok, pid, pg, text) {
      try { var c = await schKey(), data = await seal(c, 'schp_' + pid + '_' + pg, String(text));
        await call('cpput', { scope: 'sch', tok: tok, pid: pid, pg: pg, data: data }); return { ok: true };
      } catch (e) { return { error: cpErr(e) }; }
    },
    schFileGet: async function (pid, pg) {
      try { var c = await schKey(), j = await call('cpget', { scope: 'sch', pid: pid, pg: pg });
        return j.data ? { ok: true, text: await unseal(c, 'schp_' + pid + '_' + pg, j.data) } : { ok: true, none: true };
      } catch (e) { return { error: cpErr(e) }; }
    },
    schFileDel: async function (tok, pid) {
      try { await call('cpdel', { scope: 'sch', tok: tok, pid: pid }); return { ok: true }; } catch (e) { return { error: cpErr(e) }; }
    },
    schList: async function () {
      try { var j = await call('cplist', {}); if (!j.data) return { ok: true, list: [], ver: 0 };
        var c = await schKey(); return { ok: true, list: J(await unseal(c, 'schp_list', j.data)) || [], ver: j.ver || 0 };
      } catch (e) { return { error: cpErr(e) }; }
    },
    schListPut: async function (tok, list, sum) {
      try { var c = await schKey(), data = await seal(c, 'schp_list', JSON.stringify(list || []));
        var j = await call('cpsetlist', { tok: tok, data: data, sum: sum || '' }); return { ok: true, tok: j.tok, exp: j.exp };
      } catch (e) { return { error: cpErr(e) }; }
    },
    /* ---------- v2.84 PLAN_교실화면 5단계: 관리자 전체 알림 · 교실 기기 목록 (board/RoomCast.gs) ----------
       · 교실 화면 빠른 길(15초) 한 번에: 긴급 전달 칸(tt_remote_v1) + 학교 전체 알림 판(cast) + 원격 해제 여부(off)
       · 전체 알림은 공용 비밀번호 열쇠로 잠가 둠(이름 'rcast') — 받을 반(대상)도 잠긴 글자 안에 */
    cbPullFast: async function (cred, since, castVer, lgVer, gn) {
      if (!cred || !cred.id || !cred.k) return { error: 'cred' };
      try {
        var j = await call('vpull', { id: cred.id, auth: cred.auth, since: { tt_remote_v1: since || 0 }, keys: ['tt_remote_v1'], cast: castVer || 0, lg: lgVer == null ? undefined : lgVer || 0, gn: gn ? gn.ver || 0 : undefined, gg: gn ? gn.g : undefined, gd: gn ? gn.d : undefined });
        var out = { gnOk: !!j.gnOk, gn: j.gn && j.gn.items ? j.gn : null, ok: true, ver: since || 0, off: !!j.off, castOk: !!j.castOk, lgOk: !!j.lgOk };
        if (j.lg && +j.lg.ver > (lgVer || 0) && j.lg.cfg !== undefined) out.lg = j.lg;   // v2.180 급식 지도 판(설정+오늘 입장) — 서버 LunchGate.gs
        var it = (j.items || []).filter(function (x) { return x.key === 'tt_remote_v1'; })[0];
        if (it && it.ver > (since || 0)) { var o = J(await unseal(cred, 'tt_remote_v1', it.data)); out.ver = it.ver; out.obj = o && o.v ? J(o.v) : null; }
        if (j.cast && +j.cast.ver > (castVer || 0)) out.cast = { ver: +j.cast.ver, obj: j.cast.data ? await castOpen(j.cast.data) : null };
        return out;
      } catch (e) { return { error: errText(e), gone: /VNOUSER|VAUTH/.test(String(e && e.message)) }; }
    },
    /* v2.180 급식 지도: 빠른 길에 판이 안 실려 오는 업무판(RoomCast.gs 옛 버전)용 따로 받기 */
    lgGet: async function (lgVer) {
      try { var j = await call('lunch', { op: 'get' }); return { ok: true, lg: +j.ver > (lgVer || 0) ? { ver: +j.ver, cfg: j.cfg, day: j.day } : null, ver: +j.ver || 0 }; }
      catch (e) { return { error: errText(e) }; }
    },
    /* v2.253 학년부 전달: 빠른 길에 안 실려 오는 업무판(RoomCast.gs 옛 버전)용 따로 받기 · 사진 */
    gnGet: async function (g) { try { return Object.assign({ ok: true }, await call('gnote', { op: 'get', g: g })); } catch (e) { return { error: errText(e) }; } },
    castGet: async function (castVer) {
      try { var j = await call('rcget', {}); if (!(+j.ver > (castVer || 0))) return { ok: true, ver: castVer || 0 };
        return { ok: true, ver: +j.ver, obj: j.data ? await castOpen(j.data) : null };
      } catch (e) { return { error: errText(e) }; }
    },
    castSeal: async function (obj) { var c = await schKey(); return seal(c, 'rcast', JSON.stringify(obj || {})); },
    devReport: async function (cred, info) {
      if (!cred || !cred.id) return { error: 'cred' };
      try { var j = await call('rdev', Object.assign({ id: cred.id, auth: cred.auth }, info || {})); return { ok: true, off: !!j.off }; }
      catch (e) { return { error: errText(e), gone: /VNOUSER|VAUTH/.test(String(e && e.message)) }; }
    },
    /* 칠판: 숫자 6자리 우편함 열기 → {code} (공개 열쇠와 고른 반을 우편함에 넣어 둠) */
    pairStart: async function (o) {
      try {
        for (var n = 0; n < 4; n++) {
          var code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000)), mb = await pairBox(code, true);
          if (!mb) continue;
          var kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
          var pub = b64(new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey)));
          var data = await seal(mb, 'tt_rstate_v1', JSON.stringify({ v: JSON.stringify({ pub: pub, g: +o.g || 0, c: +o.c || 0, room: String(o.room || '').slice(0, 20), at: Date.now() }) }));
          await call('vpush', { id: mb.id, auth: mb.auth, items: [{ key: 'tt_rstate_v1', ver: Date.now(), data: data }] });
          pairs[code] = { mb: mb, priv: kp.privateKey };
          return { ok: true, code: code };
        }
        return { error: '숫자를 만들지 못했어요. 다시 눌러 주세요.' };
      } catch (e) { return { error: errText(e) }; }
    },
    pairWait: async function (o) {
      var p = pairs[o.code]; if (!p) return { error: '연결 요청이 없어요.' };
      try {
        var j = await call('vpull', { id: p.mb.id, auth: p.mb.auth, since: { tt_remote_v1: 0 }, keys: ['tt_remote_v1'] });
        var it = (j.items || []).filter(function (x) { return x.key === 'tt_remote_v1'; })[0];
        if (!it) return { wait: true };
        var a = J(J(await unseal(p.mb, 'tt_remote_v1', it.data)).v);
        if (!a || a.no) { delete pairs[o.code]; try { await call('vwipe', { id: p.mb.id, auth: p.mb.auth }); } catch (e) {} return { error: '선생님이 연결을 거절했어요.' }; }
        var cr = J(await envOpen(await ecdhKey(p.priv, a.pub), a.env));
        if (!cr || !cr.id || !cr.k || !cr.auth) return { error: '열쇠가 올바르지 않아요.' };
        delete pairs[o.code];
        try { await call('vwipe', { id: p.mb.id, auth: p.mb.auth }); } catch (e) {}
        return { ok: true, cred: cr };
      } catch (e) { return { error: errText(e) }; }
    },
    pairStop: async function (o) { var p = pairs[o.code]; if (!p) return { ok: true }; delete pairs[o.code]; try { await call('vwipe', { id: p.mb.id, auth: p.mb.auth }); } catch (e) {} return { ok: true }; },
    /* 담임 기기: 칠판 숫자로 요청 보기 → {g, c, room} */
    pairLook: async function (o) {
      if (!/^\d{6}$/.test(String(o.code || ''))) return { error: '숫자 6자리를 넣어 주세요.' };
      try {
        var mb = await pairBox(String(o.code), false); if (!mb) return { error: '그 숫자로 연결을 기다리는 칠판이 없어요.' };
        var j = await call('vpull', { id: mb.id, auth: mb.auth, since: { tt_rstate_v1: 0 }, keys: ['tt_rstate_v1'] });
        var it = (j.items || []).filter(function (x) { return x.key === 'tt_rstate_v1'; })[0];
        if (!it) return { error: '그 숫자로 연결을 기다리는 칠판이 없어요.' };
        var r = J(J(await unseal(mb, 'tt_rstate_v1', it.data)).v) || {};
        if (Date.now() - (r.at || 0) > 15 * 60000) return { error: '시간이 지난 숫자예요. 칠판에서 다시 시작해 주세요.' };
        return { ok: true, g: r.g, c: r.c, room: r.room || '' };
      } catch (e) { return { error: errText(e) }; }
    },
    pairOk: async function (o) {
      try {
        var mb = await pairBox(String(o.code), false); if (!mb) return { error: '연결 요청이 사라졌어요.' };
        var j = await call('vpull', { id: mb.id, auth: mb.auth, since: { tt_rstate_v1: 0 }, keys: ['tt_rstate_v1'] });
        var it = (j.items || []).filter(function (x) { return x.key === 'tt_rstate_v1'; })[0]; if (!it) return { error: '연결 요청이 사라졌어요.' };
        var r = J(J(await unseal(mb, 'tt_rstate_v1', it.data)).v) || {}, ans;
        if (o.no) ans = { no: true };
        else {
          var c = o.cred; if (!c || !c.id || !c.k || !c.auth) return { error: '반 열쇠가 없어요.' };
          var kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
          var pub = b64(new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey)));
          ans = { pub: pub, env: await envSeal(await ecdhKey(kp.privateKey, r.pub), JSON.stringify({ id: c.id, k: c.k, auth: c.auth, cls: o.cls || 0, label: String(o.label || '').slice(0, 20), by: String(o.by || '').slice(0, 10) })) };
        }
        var data = await seal(mb, 'tt_remote_v1', JSON.stringify({ v: JSON.stringify(ans) }));
        await call('vpush', { id: mb.id, auth: mb.auth, items: [{ key: 'tt_remote_v1', ver: Date.now(), data: data }] });
        return { ok: true };
      } catch (e) { return { error: errText(e) }; }
    },
    server: function () { var s = server(); return { url: s.url || '', hasPw: !!s.pw }; },
    IDLE_MS: IDLE_MS, CLASS_KEYS: CLASS_KEYS
  };
  window.Vault = Vault;

  /* ---------- 자동 동기화 ---------- */
  var loopOn = false, pushT = null;
  function startLoop() {
    if (loopOn) return; loopOn = true;
    setInterval(function () { if (active() && !(window.parent && window.parent.document && window.parent.document.hidden)) sync(); }, 30000);
  }
  /* 바깥 화면(도구)이 자료를 고치면 2초 뒤 올림 */
  window.addEventListener('storage', function (e) {
    if (!e.key || !allowed(e.key) || !active()) return;
    clearTimeout(pushT); pushT = setTimeout(sync, 2000);
  });
  if (active()) { startLoop(); sync(); }
  tell('ready');
})();
