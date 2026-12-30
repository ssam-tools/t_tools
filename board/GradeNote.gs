/* 쌤 노트 v2.253 · 학년부 전달 (PLAN_학년부전달) — 학년부장이 한 번 적으면 담임 쌤 노트와 교실 칠판에 조회·종례 때 한 장으로
   ─ 시트 '학년전달'(글 한 줄에 하나) · '학년전달_확인'(반별 확인 시각·낸 수). 학생 이름은 넣지 않습니다(화면에서 막고 안내).
   ─ 쓰기: 관리자가 정한 '학년부 담당'만. 담당마다 여덟 글자 열쇠가 있고 서버에는 열쇠의 해시만 둡니다. 읽기·확인: 학교 공용 비밀번호.
   ─ 교실 칠판(교실 열쇠로 온 요청)은 읽기만 되고, '담임에게만'(to = t) 글은 서버가 아예 보내지 않습니다.
   ─ 칠판은 15초마다 하는 '빠른 길'(vpull)에 함께 받습니다 → 요청이 늘지 않음(RoomCast.gs의 rcFast_ 가 gnFast_ 를 불러요).
   ─ 쓰는 법: Apps Script에 새 파일 GradeNote 를 만들어 붙여 넣고, Code.gs의 doPost 표에 한 줄만 더:
         gnote: () => gnRoute_(req),
     RoomCast.gs의 rcFast_ 에 'v2.253 학년부 전달' 줄을 넣고(이번 파일 참고) 학년전달_시험 → [실행] → [배포 → 배포 관리 → ✏ 수정 → 새 버전 → 배포].
     (Admin.gs · Code.gs 의 auth_ · vSheet_ · sha256_ · PROPS_ 가 있어야 해요) */
const GN_SH = '학년전달', GN_ACK = '학년전달_확인', GN_FOLDER = '쌤노트_학년전달', GN_VER = 'GN_VER', GN_STAFF = 'GN_STAFF', GN_N = 'GN_N';
const GN_KIND = ['prep', 'move', 'turn', 'event', 'time', 'etc'], GN_WHEN = ['hr', 'end'], GN_KEEP = 90, GN_PIC = 900 * 1024;
function gnSh_() { return vSheet_(GN_SH, ['id', '날짜', '내용']); }
function gnAckSh_() { return vSheet_(GN_ACK, ['날짜', 'id', '반', '확인', '이름', '낸 수']); }
function gnDay_(n) { return Utilities.formatDate(new Date(Date.now() + (n || 0) * 86400000), 'Asia/Seoul', 'yyyy-MM-dd'); }
function gnOkDay_(v) { v = String(v || ''); return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ''; }
function gnTx_(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
function gnCell_(v, n) { return gnTx_(v, n).replace(/^[=+\-@]+/, ''); }   // 시트 수식 주입 막기
function gnJson_(k, d) { try { return JSON.parse(PROPS_.getProperty(k) || 'null') || d; } catch (e) { return d; } }
function gnDow_(day) { const p = day.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay(); }
/* 이 글이 그날 나오는가 (한 번 · 요일마다 되풀이) */
function gnOn_(x, day) { return x.rp && x.rp.length ? x.d <= day && (!x.until || day <= x.until) && x.rp.indexOf(gnDow_(day)) >= 0 : x.d === day; }

/* 지금 판 {ver, items, ack:{'날짜|id': {반: [시각, 낸 수]}}} — 캐시 6시간 */
function gnLoad_(fresh) {
  const c = CacheService.getScriptCache();
  if (!fresh) { const v = c.get('gn_all'); if (v) { try { return JSON.parse(v); } catch (e) {} } }
  const ver = Number(PROPS_.getProperty(GN_VER) || 0), s = gnSh_(), n = s.getLastRow() - 1, items = [], ack = {}, cut = gnDay_(-21);
  if (n > 0) s.getRange(2, 1, n, 3).getDisplayValues().forEach(function (r) { try { const x = JSON.parse(r[2]); if ((x.rp && x.rp.length) ? (!x.until || x.until >= cut) : x.d >= cut) items.push(x); } catch (e) {} });
  const a = gnAckSh_(), m = a.getLastRow() - 1;
  if (m > 0) a.getRange(2, 1, m, 6).getDisplayValues().forEach(function (r) { if (r[0] < cut) return; const k = r[0] + '|' + r[1]; (ack[k] = ack[k] || {})[r[2]] = [Number(r[3]) || 0, r[5] === '' ? null : Number(r[5])]; });
  const o = { ver: ver, items: items, ack: ack };
  if (!fresh && Number(PROPS_.getProperty(GN_VER) || 0) === ver) gnCache_(o, 600);   // 읽는 사이 누가 고쳤으면 저장하지 않음
  return o;
}
function gnCache_(o, sec) { const c = CacheService.getScriptCache(); try { const t = JSON.stringify(o); if (t.length < 30000) c.put('gn_all', t, sec || 21600); else c.remove('gn_all'); } catch (e) { c.remove('gn_all'); } }   // 한글은 3바이트 → 3만 자까지만(캐시 한도 100KB)
function gnBump_(o) { o.ver = Math.max(Date.now(), Number(PROPS_.getProperty(GN_VER) || 0) + 1); PROPS_.setProperty(GN_VER, String(o.ver)); gnCache_(o); }

/* 한 학년 것만 (g = 0 이면 전부) — room: 교실 칠판이면 '담임에게만' 글과 적은 사람을 빼고 오늘 것만 */
function gnView_(o, g, room) {
  const td = gnDay_(), pub = function (x) {
    const y = { id: x.id, gs: x.gs, cls: x.cls, d: x.d, w: x.w, k: x.k, t: x.t, hot: x.hot, rp: x.rp, until: x.until, col: x.col, due: x.due, src: x.src, at: x.at, ed: x.ed, pic: x.pic ? 1 : 0 };
    if (!room) { y.to = x.to || ''; y.by = x.by; y.sid = x.sid; } return y;
  };
  const L = o.items.filter(function (x) { return (!g || x.gs.indexOf(g) >= 0) && (!room || (x.to !== 't' && gnOn_(x, td))); });
  const ids = {}, ack = {}; L.forEach(function (x) { ids[x.id] = 1; });
  Object.keys(o.ack).forEach(function (k) { const p = k.split('|'); if (!ids[p[1]] || (room && p[0] !== td)) return; const a = {}; Object.keys(o.ack[k]).forEach(function (c) { if (!g || Math.floor(+c / 100) === g) a[c] = o.ack[k][c]; }); ack[k] = a; });
  return { ver: o.ver, d: td, items: L.map(pub), ack: ack };
}
/* 칠판 빠른 길: 새 판이거나 날짜가 바뀌었을 때만 내용을 보냄 (RoomCast.gs rcFast_ 가 부름) */
function gnFast_(req) {
  const o = gnLoad_(), g = gnInt_(req.gg, 1, 6, 0); if (!g) return null;
  return o.ver > Number(req.gn || 0) || String(req.gd || '') !== gnDay_() ? gnView_(o, g, true) : { ver: o.ver };
}
function gnInt_(v, a, b, d) { v = Math.round(Number(v)); return isFinite(v) && v >= a && v <= b ? v : d; }

/* ── 담당 ── */
function gnStaff_() { const L = gnJson_(GN_STAFF, []); return Array.isArray(L) ? L : []; }
function gnPubStaff_() { return gnStaff_().map(function (s) { return { id: s.id, name: s.name, lab: s.lab, gs: s.gs }; }); }
function gnWho_(req) {
  if (req.room) throw new Error('교실 기기에서는 적을 수 없어요');
  const c = CacheService.getScriptCache(), n = Number(c.get('gn_bad') || 0); if (n >= 60) throw new Error('열쇠가 여러 번 틀려 잠시 잠겼어요. 10분 뒤에 다시 해 주세요.');
  const code = String(req.code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), h = sha256_('gn|' + code), s = code.length === 8 ? gnStaff_().filter(function (x) { return x.h === h; })[0] : null;
  if (!s) { c.put('gn_bad', String(n + 1), 600); throw new Error('GNCODE'); }
  return s;
}
function gnCode_() { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let r = ''; const b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid()); for (let i = 0; i < 8; i++) r += A[(b[i] & 255) % A.length]; return r; }
function gnStaffSet_(req) {
  const who = admNeed_(req); let L = gnStaff_(), code = '', w = '';
  if (req.act === 'add') {
    const name = gnTx_(req.name, 20), lab = gnTx_(req.lab, 12), gs = (Array.isArray(req.gs) ? req.gs : []).map(function (g) { return gnInt_(g, 1, 6, 0); }).filter(function (g, i, a) { return g && a.indexOf(g) === i; }).sort();
    if (!name || !gs.length) throw new Error('이름과 학년을 넣어 주세요'); if (L.length >= 20) throw new Error('담당은 20명까지예요');
    code = gnCode_(); L.push({ id: 's' + Utilities.getUuid().replace(/-/g, '').slice(0, 8), name: name, lab: lab || gs.join('·') + '학년부', gs: gs, h: sha256_('gn|' + code) }); w = '학년부 담당 넣음: ' + name + ' (' + gs.join('·') + '학년)';
  } else if (req.act === 'renew') { L.forEach(function (s) { if (s.id === req.id) { code = gnCode_(); s.h = sha256_('gn|' + code); w = '학년부 담당 열쇠 새로: ' + s.name; } }); if (!code) throw new Error('담당을 찾지 못했어요'); }
  else if (req.act === 'del') { L = L.filter(function (s) { if (s.id === req.id) w = '학년부 담당 뺌: ' + s.name; return s.id !== req.id; }); }
  else if (req.act === 'n') { const n = {}; [1, 2, 3, 4, 5, 6].forEach(function (g) { const v = gnInt_((req.n || {})[g], 1, 20, 0); if (v) n[g] = v; }); PROPS_.setProperty(GN_N, JSON.stringify(n)); w = '학년별 반 수'; }
  else throw new Error('알 수 없는 요청이에요');
  PROPS_.setProperty(GN_STAFF, JSON.stringify(L));
  try { if (typeof admLog_ === 'function') admLog_(who, w); } catch (e) {}
  return Object.assign(typeof admIssue_ === 'function' ? admIssue_(who) : {}, { staff: gnPubStaff_(), n: gnN_(), code: code });
}
function gnN_() { return gnJson_(GN_N, { 1: 6, 2: 6, 3: 6 }); }

/* ── 글 ── */
function gnMake_(x, s, old) {
  const gs = (Array.isArray(x.gs) ? x.gs : []).map(function (g) { return gnInt_(g, 1, 6, 0); }).filter(function (g, i, a) { return g && a.indexOf(g) === i && s.gs.indexOf(g) >= 0; }).sort();
  if (!gs.length) throw new Error('맡은 학년에만 보낼 수 있어요');
  const t = gnTx_(x.t, 200); if (t.length < 2) throw new Error('전할 말을 적어 주세요');
  const d = gnOkDay_(x.d); if (!d) throw new Error('날짜를 확인해 주세요');
  const rp = (Array.isArray(x.rp) ? x.rp : []).map(function (v) { return gnInt_(v, 1, 5, 0); }).filter(function (v, i, a) { return v && a.indexOf(v) === i; }).sort();
  const cls = (Array.isArray(x.cls) ? x.cls : []).map(function (v) { return gnInt_(v, 101, 620, 0); }).filter(function (v, i, a) { return v && a.indexOf(v) === i && gs.indexOf(Math.floor(v / 100)) >= 0; }).sort();
  if (Array.isArray(x.cls) && x.cls.length && !cls.length) throw new Error('받을 반을 확인해 주세요');
  return { id: old ? old.id : 'g' + Utilities.getUuid().replace(/-/g, '').slice(0, 9), sid: old ? old.sid : s.id, src: old ? old.src : s.lab, by: s.name, gs: gs, cls: cls, d: d, w: GN_WHEN.indexOf(x.w) >= 0 ? x.w : 'hr',
    k: GN_KIND.indexOf(x.k) >= 0 ? x.k : 'etc', t: t, to: x.to === 't' ? 't' : '', hot: x.hot && !rp.length ? 1 : 0, rp: rp, until: rp.length ? gnOkDay_(x.until) : '', col: x.col ? 1 : 0, due: gnOkDay_(x.due), at: old ? old.at : Date.now(), ed: old ? Date.now() : 0, pic: old ? old.pic || '' : '' };
}
function gnFolder_() { const f = DriveApp.getFoldersByName(GN_FOLDER); return f.hasNext() ? f.next() : DriveApp.createFolder(GN_FOLDER); }
function gnTrash_(fid) { if (fid) try { DriveApp.getFileById(fid).setTrashed(true); } catch (e) {} }
function gnPicSave_(b64, id) { const b = Utilities.base64Decode(String(b64)); if (b.length > GN_PIC) throw new Error('사진이 너무 커요'); return gnFolder_().createFile(Utilities.newBlob(b, 'image/jpeg', id + '.jpg')).getId(); }
function gnRow_(id) { const s = gnSh_(), n = s.getLastRow() - 1; if (n < 1) return 0; const v = s.getRange(2, 1, n, 1).getDisplayValues(); for (let i = 0; i < n; i++) if (v[i][0] === id) return i + 2; return 0; }
function gnAckDrop_(fn) { const s = gnAckSh_(), n = s.getLastRow() - 1; if (n < 1) return; const v = s.getRange(2, 1, n, 2).getDisplayValues(); for (let i = n - 1; i >= 0; i--) if (fn(v[i][0], v[i][1])) s.deleteRow(i + 2); }
function gnSweep_() {                                                       // 90일 지난 글·확인 지우기 (하루 한 번, 글을 쓸 때)
  const td = gnDay_(); if (PROPS_.getProperty('GN_SWEEP') === td) return; PROPS_.setProperty('GN_SWEEP', td);
  const cut = gnDay_(-GN_KEEP), s = gnSh_(), n = s.getLastRow() - 1;
  if (n > 0) { const v = s.getRange(2, 1, n, 3).getDisplayValues(); for (let i = n - 1; i >= 0; i--) { let x = null; try { x = JSON.parse(v[i][2]); } catch (e) {} if (x && ((x.rp && x.rp.length) ? (x.until && x.until < cut) : x.d < cut)) { gnTrash_(x.pic); s.deleteRow(i + 2); } } }
  gnAckDrop_(function (d) { return d < cut; });
}

function gnRoute_(req) {
  auth_(req.pw);
  const op = String(req.op || 'get');
  if (op === 'get') {
    const g = gnInt_(req.g, 0, 6, 0), o = gnLoad_(); if (req.room && !g) throw new Error('학년을 확인해 주세요');
    if (o.ver && o.ver === Number(req.since || 0)) return { ver: o.ver, same: true, now: Date.now() };
    return Object.assign(gnView_(o, g, !!req.room), { n: gnN_(), now: Date.now() });
  }
  if (op === 'pic') {
    const x = gnLoad_().items.filter(function (y) { return y.id === String(req.id); })[0]; if (!x || !x.pic || (req.room && x.to === 't')) throw new Error('사진이 없어요');
    return { data: Utilities.base64Encode(DriveApp.getFileById(x.pic).getBlob().getBytes()) };
  }
  if (op === 'me') { const s = gnWho_(req); return { me: { id: s.id, name: s.name, lab: s.lab, gs: s.gs }, n: gnN_() }; }
  if (op === 'staff') return { staff: req.room ? [] : gnPubStaff_(), n: gnN_() };
  if (req.room) throw new Error('교실 기기에서는 보기만 할 수 있어요');
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    if (op === 'staffset') return gnStaffSet_(req);
    if (op === 'put') {
      const s = gnWho_(req), L = (Array.isArray(req.items) ? req.items : []).slice(0, 20); if (!L.length) throw new Error('전할 말을 적어 주세요');
      gnSweep_(); const o = gnLoad_(true), made = L.map(function (x) { return gnMake_(x, s, null); });
      made.forEach(function (y, i) { if (L[i].photo) y.pic = gnPicSave_(L[i].photo, y.id); });
      const sh = gnSh_(); sh.getRange(sh.getLastRow() + 1, 1, made.length, 3).setNumberFormat('@').setValues(made.map(function (y) { return [y.id, y.d, JSON.stringify(y)]; }));
      o.items = o.items.concat(made); gnBump_(o); return Object.assign(gnView_(o, 0, false), { ids: made.map(function (y) { return y.id; }), now: Date.now() });
    }
    if (op === 'edit' || op === 'del') {
      const s = gnWho_(req), o = gnLoad_(true), i = o.items.findIndex(function (y) { return y.id === String(req.id); }), old = o.items[i], row = old ? gnRow_(old.id) : 0;
      if (!old || !row) throw new Error('그 전달을 찾지 못했어요 (지워졌을 수 있어요)');
      if (old.sid !== s.id && !old.gs.every(function (g) { return s.gs.indexOf(g) >= 0; })) throw new Error('맡은 학년의 전달만 고칠 수 있어요');
      const clear = function () { gnAckDrop_(function (d, id) { return id === old.id; }); Object.keys(o.ack).forEach(function (k) { if (k.split('|')[1] === old.id) delete o.ack[k]; }); };
      if (op === 'del') { gnSh_().deleteRow(row); gnTrash_(old.pic); clear(); o.items.splice(i, 1); }
      else {
        const y = gnMake_(req.item || {}, s, old);
        if (req.item.photo) { y.pic = gnPicSave_(req.item.photo, y.id); gnTrash_(old.pic); } else if (req.item.noPhoto) { gnTrash_(old.pic); y.pic = ''; }
        gnSh_().getRange(row, 1, 1, 3).setNumberFormat('@').setValues([[y.id, y.d, JSON.stringify(y)]]); clear(); o.items[i] = y;   // 고치면 확인을 비워 담임이 다시 보게 함
      }
      gnBump_(o); return Object.assign(gnView_(o, 0, false), { now: Date.now() });
    }
    if (op === 'ack') {                                                      // 담임: 전했어요(on) · 취소(on=false) · 낸 수(n)
      const cls = gnInt_(req.cls, 101, 620, 0), day = gnOkDay_(req.day); if (!cls || !day) throw new Error('반을 확인해 주세요');
      const o = gnLoad_(true), ids = (Array.isArray(req.ids) ? req.ids : []).map(String).slice(0, 40).filter(function (id) { return o.items.some(function (x) { return x.id === id && gnOn_(x, day) && x.gs.indexOf(Math.floor(cls / 100)) >= 0 && (!x.cls.length || x.cls.indexOf(cls) >= 0); }); });
      if (!ids.length) throw new Error('그 전달을 찾지 못했어요 (지워졌을 수 있어요)');
      const s = gnAckSh_(), n = s.getLastRow() - 1, v = n > 0 ? s.getRange(2, 1, n, 3).getDisplayValues() : [], now = Date.now(), add = [];
      ids.forEach(function (id) {
        const k = day + '|' + id, a = o.ack[k] = o.ack[k] || {}, cur = a[cls] || [0, null];
        if (req.on != null) cur[0] = req.on ? (cur[0] || now) : 0;
        if (req.n !== undefined) cur[1] = req.n === null || req.n === '' ? null : gnInt_(req.n, 0, 60, 0);
        a[cls] = cur; const R = [day, id, String(cls), String(cur[0]), gnCell_(req.by, 20), cur[1] == null ? '' : String(cur[1])];
        let row = 0; for (let i = v.length - 1; i >= 0; i--) if (v[i][0] === day && v[i][1] === id && v[i][2] === String(cls)) { row = i + 2; break; }
        if (row) s.getRange(row, 1, 1, 6).setNumberFormat('@').setValues([R]); else add.push(R);
      });
      if (add.length) s.getRange(s.getLastRow() + 1, 1, add.length, 6).setNumberFormat('@').setValues(add);
      gnBump_(o); return Object.assign(gnView_(o, Math.floor(cls / 100), false), { now: now });
    }
    throw new Error('알 수 없는 학년부 전달 요청이에요');
  } finally { lock.releaseLock(); }
}
/* 처음 한 번 확인용 */
function 학년전달_시험() { const o = gnLoad_(true); Logger.log('학년부 전달 ' + o.items.length + '건 · 담당 ' + gnStaff_().length + '명 · 판 ' + o.ver + ' · 폴더 ' + gnFolder_().getName()); }
