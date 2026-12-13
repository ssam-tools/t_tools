/* 쌤 노트 v2.159 · 📊 간단 설문 (PLAN_빠른설문) — 1~5문항 설문을 쌤 노트에서 만들고, 학생·선생님 폰에서 답하고, 결과를 바로 봄
   - pollnew(공용 비밀번호): 설문 만들기 → {id, key}. key(관리 열쇠)는 만든 기기에만 남고 서버에는 해시만 저장.
   - pollget(비밀번호 없음): 응답 화면이 설문 문항을 읽음 (id를 아는 사람만, id는 무작위 8자)
   - pollans(비밀번호 없음): 응답 한 건 받기 — 이름·기기 정보는 받지 않음. 한 줄 글의 전화번호·이메일은 거절.
   - pollres(공용 비밀번호 + 열쇠 또는 관리자): 결과 합계 + 한 줄 글 목록
   - pollset(열쇠 또는 관리자): 닫기/다시 열기/지우기(응답 포함)
   - 저장: 업무판 시트 '설문_목록'(id, 만든 시각, 제목, 문항 JSON, 마감, 열쇠 해시, 닫힘), '설문_응답'(시각, id, 답 JSON). 30일 지난 응답은 설문 지울 때 함께.
   - 쓰는 법: Apps Script에 새 파일 Poll 을 만들어 붙여 넣고, Code.gs의 doPost 표에
       pollnew: () => plNew_(req), pollget: () => plGet_(req), pollans: () => plAns_(req), pollres: () => plRes_(req), pollset: () => plSet_(req),
     를 넣은 뒤 [배포 → 배포 관리 → ✏ 수정 → 새 버전 → 배포]. (Admin.gs가 꼭 함께 있어야 함)
   - 🗳️ 투표(v2.176, PLAN_반투표): 아래 '투표' 부분. doPost 표에 한 줄만 더: vote: () => vtRoute_(req),  (같은 방식으로 새 버전 배포)
   - 🧩 희망 배정(v2.177, PLAN_희망배정): 맨 아래 '희망 배정' 부분. doPost 표에 한 줄만 더: assign: () => asRoute_(req),  */
const PL_LH = ['id', '만든 시각', '제목', '문항', '마감', '열쇠', '닫힘'];
const PL_AH = ['시각', 'id', '답'];
function plL_() { return vSheet_('설문_목록', PL_LH); }
function plA_() { return vSheet_('설문_응답', PL_AH); }
function plId_(v) { v = String(v || ''); return /^[a-z0-9]{6,12}$/.test(v) ? v : ''; }
function plHash_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function plRand_(n) { const c = 'abcdefghijklmnopqrstuvwxyz0123456789'; let s = ''; for (let i = 0; i < n; i++) s += c.charAt(Math.floor(Math.random() * c.length)); return s; }
function plRows_(sh, n) { const last = sh.getLastRow(); return last < 2 ? [] : sh.getRange(2, 1, last - 1, n).getValues().map(function (r, k) { return { row: k + 2, r: r }; }); }
function plFind_(id) {
  id = plId_(id); if (!id) throw new Error('그 설문을 찾지 못했어요');
  const x = plRows_(plL_(), 7).filter(function (y) { return String(y.r[0]) === id; })[0];
  if (!x) throw new Error('그 설문을 찾지 못했어요');
  let qs = []; try { qs = JSON.parse(String(x.r[3])); } catch (e) {}
  return { row: x.row, id: id, title: String(x.r[2]), qs: qs, close: Number(x.r[4]) || 0, key: String(x.r[5]), closed: !!String(x.r[6]) };
}
function plOpen_(it) { return !it.closed && (!it.close || it.close > Date.now()); }
function plOwn_(req, it) {
  if (req.admin) { admNeed_({ pw: req.pw, admin: req.admin, dev: req.dev }); return; }
  if (!req.key || plHash_(req.key) !== it.key) throw new Error('관리 열쇠가 맞지 않아요 (만든 기기에서 열어 주세요)');
}
/* 문항 검사: c(객관식 2~8개) · yn(예/아니오) · star(별점 1~5) · text(한 줄) — 최대 5문항 */
function plCheckQs_(qs) {
  if (!Array.isArray(qs) || qs.length < 1 || qs.length > 5) throw new Error('문항은 1~5개예요');
  return qs.map(function (q) {
    const k = String(q && q.k || ''), t = txt_(q && q.t, 80);
    if (!t) throw new Error('문항 글을 적어 주세요');
    if (k === 'c') {
      const o = (Array.isArray(q.o) ? q.o : []).map(function (x) { return txt_(x, 40); }).filter(String).slice(0, 8);
      if (o.length < 2) throw new Error('객관식은 보기가 2개 이상이어야 해요');
      return { k: 'c', t: t, o: o };
    }
    if (k === 'yn' || k === 'star' || k === 'text') return { k: k, t: t };
    throw new Error('알 수 없는 문항 종류예요');
  });
}
function plNew_(req) {
  auth_(req.pw);
  const title = txt_(req.title, 60); if (!title) throw new Error('제목을 적어 주세요');
  const qs = plCheckQs_(req.qs), close = Math.max(0, Math.min(Date.now() + 40 * 864e5, Number(req.close) || 0));
  const c = CacheService.getScriptCache(), n = Number(c.get('pl_new') || 0); if (n >= 60) throw new Error('잠시 뒤에 다시 만들어 주세요'); c.put('pl_new', String(n + 1), 600);
  const id = plRand_(8), key = plRand_(20);
  plL_().appendRow([id, Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'), title, JSON.stringify(qs), close || '', plHash_(key), '']);
  return { id: id, key: key };
}
function plGet_(req) {
  const it = plFind_(req.id);
  return { title: it.title, qs: it.qs, close: it.close, open: plOpen_(it) };
}
function plAns_(req) {
  const it = plFind_(req.id);
  if (!plOpen_(it)) throw new Error('마감된 설문이에요');
  const a = Array.isArray(req.a) ? req.a : [];
  if (a.length !== it.qs.length) throw new Error('답이 문항 수와 달라요');
  const out = it.qs.map(function (q, i) {
    const v = a[i];
    if (q.k === 'c') { const n = Number(v); if (!(n >= 0 && n < q.o.length && n % 1 === 0)) throw new Error('고르지 않은 문항이 있어요'); return n; }
    if (q.k === 'yn') { const n = Number(v); if (n !== 0 && n !== 1) throw new Error('고르지 않은 문항이 있어요'); return n; }
    if (q.k === 'star') { const n = Number(v); if (!(n >= 1 && n <= 5 && n % 1 === 0)) throw new Error('별점을 골라 주세요'); return n; }
    const s = txt_(v, 200);
    if (/\d{2,3}[-\s.]?\d{3,4}[-\s.]?\d{4}|[\w.+-]+@[\w-]+\.[\w.]+/.test(s)) throw new Error('전화번호·이메일은 적지 말아 주세요');
    return s;
  });
  const c = CacheService.getScriptCache(), ck = 'pl_' + it.id, n = Number(c.get(ck) || 0);
  if (n >= 400) throw new Error('지금 응답이 너무 몰려요. 잠시 뒤에 다시 보내 주세요');
  c.put(ck, String(n + 1), 600);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { plA_().appendRow([Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss'), it.id, JSON.stringify(out)]); } finally { lock.releaseLock(); }
  return {};
}
function plRes_(req) {
  auth_(req.pw);
  const it = plFind_(req.id); plOwn_(req, it);
  const rows = plRows_(plA_(), 3).filter(function (x) { return String(x.r[1]) === it.id; }), res = it.qs.map(function (q) { return q.k === 'text' ? { texts: [] } : { counts: q.k === 'c' ? q.o.map(function () { return 0; }) : q.k === 'yn' ? [0, 0] : [0, 0, 0, 0, 0] }; });
  rows.forEach(function (x) {
    let a = []; try { a = JSON.parse(String(x.r[2])); } catch (e) {}
    it.qs.forEach(function (q, i) {
      const v = a[i], r = res[i];
      if (q.k === 'text') { if (v) r.texts.push(String(v)); }
      else if (q.k === 'star') { if (v >= 1 && v <= 5) r.counts[v - 1]++; }
      else if (r.counts[v] != null) r.counts[v]++;
    });
  });
  res.forEach(function (r) { if (r.texts) r.texts = r.texts.slice(-100); });
  return { n: rows.length, title: it.title, qs: it.qs, res: res, close: it.close, open: plOpen_(it) };
}
function plSet_(req) {
  auth_(req.pw);
  const it = plFind_(req.id); plOwn_(req, it);
  if (req.del) {
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const sh = plA_(); plRows_(sh, 3).filter(function (x) { return String(x.r[1]) === it.id; }).reverse().forEach(function (x) { sh.deleteRow(x.row); });
      plL_().deleteRow(it.row);
    } finally { lock.releaseLock(); }
    return {};
  }
  const sh = plL_();
  if (req.close != null) sh.getRange(it.row, 7).setValue(req.close ? Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm') : '');
  if (req.until != null) sh.getRange(it.row, 5).setValue(Math.max(0, Number(req.until) || 0) || '');
  return {};
}
/* 편집기에서 한 번 실행: 시트 권한 확인 */
function 설문_시험() { Logger.log('설문: ' + Math.max(0, plL_().getLastRow() - 1) + '개 · 응답 ' + Math.max(0, plA_().getLastRow() - 1) + '건'); }


/* ═══ 🗳️ 투표 (v2.176 · PLAN_반투표) ═══════════════════════════════════════════════
   표 한 장씩(누가 무엇을)은 저장하지 않음 — 기호별 '합계'와 '사용된 표 번호표'만. 후보 이름은 서버에 보내지 않음(기호만).
   action: 'vote', op: new(공용 비밀번호) · get(학생) · ans(학생) · res(열쇠) · set(열쇠) · add(열쇠)
   시트: 투표_목록(id, 만든 시각, 제목, 메타JSON, 열쇠해시, 닫힘, 합계JSON, 낸 표 수) · 투표_표(id, 해시, 사용, 번호) */
const VT_LH = ['id', '만든 시각', '제목', '메타', '열쇠', '닫힘', '합계', '표수'];
const VT_TH = ['id', '해시', '사용', '번호'];
function vtL_() { return vSheet_('투표_목록', VT_LH); }
function vtT_() { return vSheet_('투표_표', VT_TH); }
function vtRoute_(req) {
  const op = String(req.op || '');
  if (op === 'new') return vtNew_(req);
  if (op === 'get') return vtGet_(req);
  if (op === 'ans') return vtAns_(req);
  if (op === 'res') return vtRes_(req);
  if (op === 'set') return vtSet_(req);
  if (op === 'add') return vtAdd_(req);
  throw new Error('알 수 없는 투표 요청이에요');
}
function vtFind_(id) {
  id = plId_(id); if (!id) throw new Error('그 투표를 찾지 못했어요');
  const x = plRows_(vtL_(), 8).filter(function (y) { return String(y.r[0]) === id; })[0];
  if (!x) throw new Error('그 투표를 찾지 못했어요');
  let m = {}, c = []; try { m = JSON.parse(String(x.r[3])); } catch (e) {} try { c = JSON.parse(String(x.r[6])); } catch (e) {}
  if (!Array.isArray(c) || c.length !== m.k + 1) c = new Array((m.k || 0) + 1).fill(0);
  return { row: x.row, id: id, title: String(x.r[2]), m: m, key: String(x.r[4]), closed: !!String(x.r[5]), counts: c, n: Number(x.r[7]) || 0 };
}
/* 상태: open(받는 중) · full(표가 다 참, 선생님 마감 기다림) · closed(마감 → 결과 공개 가능) */
function vtState_(it) {
  if (it.closed) return 'closed';
  if (it.m.until && it.m.until < Date.now()) return 'closed';
  if (it.n >= it.m.N) return it.m.auto ? 'closed' : 'full';
  return 'open';
}
function vtCode_() { const c = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 4; i++) s += c.charAt(Math.floor(Math.random() * c.length)); return s; }
function vtTick_(id, t) { return plHash_(id + ':' + String(t).toUpperCase().replace(/[^A-Z0-9]/g, '')); }
function vtMakeTickets_(it, k) {
  /* code 방식: k개 무작위 코드(해시만 저장) · no 방식: 번호 1~k */
  const out = [], rows = [];
  if (it.m.mode === 'code') {
    const seen = {}; while (out.length < k) { const c = vtCode_(); if (seen[c]) continue; seen[c] = 1; out.push(c); rows.push([it.id, vtTick_(it.id, c), '', '']); }
  } else { for (let i = 1; i <= k; i++) rows.push([it.id, vtTick_(it.id, 'N' + i), '', i]); }
  if (rows.length) { const sh = vtT_(); sh.getRange(sh.getLastRow() + 1, 1, rows.length, 4).setValues(rows); }
  return out;
}
function vtNew_(req) {
  auth_(req.pw);
  const title = txt_(req.title, 60); if (!title) throw new Error('제목을 적어 주세요');
  const k = Math.round(Number(req.k)), N = Math.round(Number(req.N)), picks = Math.round(Number(req.picks) || 1);
  if (!(k >= 2 && k <= 60)) throw new Error('고를 수 있는 것은 2~60개예요');
  if (!(N >= 1 && N <= 200)) throw new Error('투표할 사람 수는 1~200명이에요');
  const mode = req.mode === 'no' ? 'no' : 'code', tn = mode === 'no' ? Math.max(N, Math.min(200, Math.round(Number(req.tn) || N))) : N;
  const m = { k: k, N: N, picks: Math.max(1, Math.min(5, picks, k)), abstain: !!req.abstain, mode: mode, tn: tn, auto: req.auto !== false, until: Math.max(0, Math.min(Date.now() + 3 * 864e5, Number(req.until) || 0)), names: Array.isArray(req.names) ? req.names.map(function (x) { return txt_(x, 12); }).slice(0, k) : null, sh: !!req.sh };
  const c = CacheService.getScriptCache(), n = Number(c.get('vt_new') || 0); if (n >= 40) throw new Error('잠시 뒤에 다시 만들어 주세요'); c.put('vt_new', String(n + 1), 600);
  const id = plRand_(8), key = plRand_(20);
  const it = { id: id, m: m };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    vtL_().appendRow([id, Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'), title, JSON.stringify(m), plHash_(key), '', JSON.stringify(new Array(k + 1).fill(0)), 0]);
    const codes = vtMakeTickets_(it, tn);
    return { id: id, key: key, codes: codes };
  } finally { lock.releaseLock(); }
}
function vtGet_(req) {
  const it = vtFind_(req.id), s = vtState_(it);
  return { title: it.title, k: it.m.k, N: it.m.N, picks: it.m.picks, abstain: it.m.abstain, mode: it.m.mode, tn: it.m.tn, names: it.m.names, state: s, n: it.n };
}
function vtAns_(req) {
  const it = vtFind_(req.id), s = vtState_(it);
  if (s === 'closed') throw new Error('투표가 끝났어요');
  if (s === 'full') throw new Error('투표할 수 있는 사람 수가 다 찼어요');
  const c = CacheService.getScriptCache(), fk = 'vf_' + it.id, bad = Number(c.get(fk) || 0);
  if (bad >= 25) throw new Error('틀린 입력이 많아요. 잠시 뒤에 다시 해 보세요');
  const raw = it.m.mode === 'no' ? 'N' + Math.round(Number(req.t)) : String(req.t || '');
  if (it.m.mode === 'code' && !/^[A-Za-z0-9]{4}$/.test(raw.trim())) { c.put(fk, String(bad + 1), 600); throw new Error('투표 코드는 4글자예요'); }
  let a = Array.isArray(req.a) ? req.a.map(Number) : [];
  const ab = a.length === 1 && a[0] === -1;
  if (ab) { if (!it.m.abstain) throw new Error('기권은 받지 않아요'); }
  else {
    if (a.length < 1 || a.length > it.m.picks) throw new Error('1~' + it.m.picks + '개를 골라 주세요');
    a.forEach(function (v, i) { if (!(v >= 0 && v < it.m.k && v % 1 === 0) || a.indexOf(v) !== i) throw new Error('고른 것이 올바르지 않아요'); });
  }
  const h = vtTick_(it.id, raw), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const cur = vtFind_(it.id), st = vtState_(cur);
    if (st !== 'open') throw new Error(st === 'full' ? '투표할 수 있는 사람 수가 다 찼어요' : '투표가 끝났어요');
    const sh = vtT_(), row = plRows_(sh, 4).filter(function (x) { return String(x.r[0]) === it.id && String(x.r[1]) === h; })[0];
    if (!row) { c.put(fk, String(bad + 1), 600); throw new Error(it.m.mode === 'no' ? '없는 번호예요' : '투표 코드가 맞지 않아요'); }
    if (String(row.r[2])) throw new Error(it.m.mode === 'no' ? '이 번호는 이미 투표했어요 (선생님께 말씀드려요)' : '이미 쓴 코드예요');
    sh.getRange(row.row, 3).setValue(1);
    (ab ? [cur.m.k] : a).forEach(function (v) { cur.counts[v]++; });
    const ls = vtL_(); ls.getRange(cur.row, 7, 1, 2).setValues([[JSON.stringify(cur.counts), cur.n + 1]]);
  } finally { lock.releaseLock(); }
  return {};
}
function vtOwn_(req, it) {
  if (req.admin) { admNeed_({ pw: req.pw, admin: req.admin, dev: req.dev }); return; }
  if (!req.key || plHash_(req.key) !== it.key) throw new Error('관리 열쇠가 맞지 않아요 (만든 기기에서 열어 주세요)');
}
/* 결과: 마감 전에는 참여 수만(번호 방식은 투표한 번호도). 마감 뒤에야 합계 */
function vtRes_(req) {
  auth_(req.pw);
  const it = vtFind_(req.id); vtOwn_(req, it);
  const s = vtState_(it), out = { state: s, n: it.n, N: it.m.N, k: it.m.k, picks: it.m.picks, abstain: it.m.abstain, mode: it.m.mode, title: it.title };
  if (it.m.mode === 'no') out.used = plRows_(vtT_(), 4).filter(function (x) { return String(x.r[0]) === it.id && String(x.r[2]); }).map(function (x) { return Number(x.r[3]); });
  if (s === 'closed') out.counts = it.counts;
  return out;
}
function vtSet_(req) {
  auth_(req.pw);
  const it = vtFind_(req.id); vtOwn_(req, it);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (req.del) {
      const sh = vtT_(); plRows_(sh, 4).filter(function (x) { return String(x.r[0]) === it.id; }).reverse().forEach(function (x) { sh.deleteRow(x.row); });
      vtL_().deleteRow(it.row); return {};
    }
    if (req.close) vtL_().getRange(it.row, 6).setValue(Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'));
  } finally { lock.releaseLock(); }
  return {};
}
/* 코드 방식: 코드 k개 더(상한도 k만큼 늘어남) · 번호 방식: 상한만 k 늘림 */
function vtAdd_(req) {
  auth_(req.pw);
  const it = vtFind_(req.id); vtOwn_(req, it);
  const k = Math.max(1, Math.min(20, Math.round(Number(req.k) || 1)));
  if (it.m.N + k > 200) throw new Error('200명까지예요');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    it.m.N += k; let codes = [];
    if (it.m.mode === 'code') { it.m.tn += k; codes = vtMakeTickets_(it, k); } else it.m.N = Math.min(it.m.N, it.m.tn);
    vtL_().getRange(it.row, 4).setValue(JSON.stringify(it.m));
    return { codes: codes, N: it.m.N };
  } finally { lock.releaseLock(); }
}
function 투표_시험() { Logger.log('투표: ' + Math.max(0, vtL_().getLastRow() - 1) + '개 · 표 ' + Math.max(0, vtT_().getLastRow() - 1) + '장'); }


/* ═══ 🧩 희망 배정 (v2.177 · PLAN_희망배정) ═══════════════════════════════════════════
   학생이 번호로 들어와 1~3지망(+같이 가고 싶은 친구 번호)을 냄 → 선생님 기기가 마감 뒤 지망을 받아 계산 → 결과 번호→영역을 올려 학생 폰에서 조회.
   이름·성별은 서버에 오지 않음(번호만). 지망은 '번호별'로 잠깐 저장 — 결과를 올리면(as pub) 지망·친구 기록은 바로 지움. 24시간 지난 배정은 as set del 로 지움.
   action: 'assign', op: new(공용 비밀번호) · get(학생) · ans(학생: 번호+지망, 마감 전 덮어쓰기) · res(열쇠) · pub(열쇠) · mine(학생: 내 결과) · set(열쇠)
   시트: 배정_목록(id, 만든 시각, 제목, 메타JSON, 열쇠해시, 닫힘, 결과JSON, 낸 수) · 배정_희망(id, 번호, 지망JSON, 친구JSON, 고친 횟수) */
const AS_LH = ['id', '만든 시각', '제목', '메타', '열쇠', '닫힘', '결과', '낸 수'];
const AS_WH = ['id', '번호', '지망', '친구', '고침'];
function asL_() { return vSheet_('배정_목록', AS_LH); }
function asW_() { return vSheet_('배정_희망', AS_WH); }
function asRoute_(req) {
  const op = String(req.op || '');
  if (op === 'new') return asNew_(req);
  if (op === 'get') return asGet_(req);
  if (op === 'ans') return asAns_(req);
  if (op === 'res') return asRes_(req);
  if (op === 'pub') return asPub_(req);
  if (op === 'mine') return asMine_(req);
  if (op === 'set') return asSet_(req);
  throw new Error('알 수 없는 배정 요청이에요');
}
function asFind_(id) {
  id = plId_(id); if (!id) throw new Error('그 배정을 찾지 못했어요');
  const x = plRows_(asL_(), 8).filter(function (y) { return String(y.r[0]) === id; })[0];
  if (!x) throw new Error('그 배정을 찾지 못했어요');
  let m = {}, res = null; try { m = JSON.parse(String(x.r[3])); } catch (e) {} try { res = x.r[6] ? JSON.parse(String(x.r[6])) : null; } catch (e) {}
  return { row: x.row, id: id, title: String(x.r[2]), m: m, key: String(x.r[4]), closed: !!String(x.r[5]), res: res, n: Number(x.r[7]) || 0 };
}
/* 상태: open(받는 중) · closed(마감: 선생님이 닫았거나 시간이 지났거나 다 내서 자동 마감) */
function asState_(it) {
  if (it.closed) return 'closed';
  if (it.m.until && it.m.until < Date.now()) return 'closed';
  if (it.m.auto && it.n >= it.m.N) return 'closed';
  return 'open';
}
function asOwn_(req, it) {
  if (req.admin) { admNeed_({ pw: req.pw, admin: req.admin, dev: req.dev }); return; }
  if (!req.key || plHash_(req.key) !== it.key) throw new Error('관리 열쇠가 맞지 않아요 (만든 기기에서 열어 주세요)');
}
function asNew_(req) {
  auth_(req.pw);
  const title = txt_(req.title, 60); if (!title) throw new Error('제목을 적어 주세요');
  const areas = (Array.isArray(req.areas) ? req.areas : []).slice(0, 14).map(function (a) { return { n: txt_(a && a.n, 20), c: Math.round(Number(a && a.c)) }; });
  if (areas.length < 2) throw new Error('영역은 2개 이상이에요');
  areas.forEach(function (a) { if (!a.n) throw new Error('영역 이름을 모두 적어 주세요'); if (!(a.c >= 1 && a.c <= 60)) throw new Error('정원은 1~60명이에요'); });
  const R = Math.round(Number(req.R)), N = Math.round(Number(req.N)), tn = Math.max(N, Math.min(200, Math.round(Number(req.tn) || N))), grp = Math.round(Number(req.grp) || 1);
  if (!(R >= 0 && R <= Math.min(5, areas.length))) throw new Error('지망 수는 0~5예요');
  if (!(N >= 2 && N <= 200)) throw new Error('인원은 2~200명이에요');
  const m = { areas: areas, R: R, N: N, tn: tn, grp: Math.max(1, Math.min(3, grp)), auto: req.auto !== false, until: Math.max(0, Math.min(Date.now() + 3 * 864e5, Number(req.until) || 0)) };
  const c = CacheService.getScriptCache(), n = Number(c.get('as_new') || 0); if (n >= 40) throw new Error('잠시 뒤에 다시 만들어 주세요'); c.put('as_new', String(n + 1), 600);
  const id = plRand_(8), key = plRand_(20), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { asL_().appendRow([id, Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'), title, JSON.stringify(m), plHash_(key), '', '', 0]); } finally { lock.releaseLock(); }
  return { id: id, key: key };
}
function asGet_(req) {
  const it = asFind_(req.id);
  return { title: it.title, areas: it.m.areas, R: it.m.R, tn: it.m.tn, grp: it.m.grp, state: asState_(it), pub: !!it.res };
}
function asAns_(req) {
  const it = asFind_(req.id), s = asState_(it);
  if (s === 'closed') throw new Error('받기가 끝났어요');
  const no = Math.round(Number(req.t)), k = it.m.areas.length;
  if (!(no >= 1 && no <= it.m.tn)) throw new Error('없는 번호예요');
  const p = (Array.isArray(req.p) ? req.p : []).map(Number);
  if (p.length > it.m.R) throw new Error('지망은 ' + it.m.R + '개까지예요');
  if (it.m.R > 0 && p.length < 1) throw new Error('1지망은 꼭 골라 주세요');
  p.forEach(function (v, i) { if (!(v >= 0 && v < k && v % 1 === 0) || p.indexOf(v) !== i) throw new Error('고른 영역이 올바르지 않아요'); });
  let f = (Array.isArray(req.f) ? req.f : []).map(Number);
  if (it.m.grp < 2) f = [];
  if (f.length > it.m.grp - 1) throw new Error('같이 갈 친구는 ' + (it.m.grp - 1) + '명까지예요');
  f.forEach(function (v, i) { if (!(v >= 1 && v <= it.m.tn && v % 1 === 0) || v === no || f.indexOf(v) !== i) throw new Error('친구 번호가 올바르지 않아요'); });
  const c = CacheService.getScriptCache(), ck = 'as_' + it.id, n = Number(c.get(ck) || 0);
  if (n >= 600) throw new Error('지금 응답이 너무 몰려요. 잠시 뒤에 다시 보내 주세요');
  c.put(ck, String(n + 1), 600);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const cur = asFind_(it.id); if (asState_(cur) === 'closed') throw new Error('받기가 끝났어요');
    const sh = asW_(), row = plRows_(sh, 5).filter(function (x) { return String(x.r[0]) === it.id && Number(x.r[1]) === no; })[0];
    if (row) sh.getRange(row.row, 3, 1, 3).setValues([[JSON.stringify(p), JSON.stringify(f), (Number(row.r[4]) || 0) + 1]]);
    else { sh.appendRow([it.id, no, JSON.stringify(p), JSON.stringify(f), 0]); asL_().getRange(cur.row, 8).setValue(cur.n + 1); }
  } finally { lock.releaseLock(); }
  return {};
}
/* 결과(선생님): 받는 중에는 낸 번호·수만. 마감 뒤에는 번호별 지망·친구(이름 없음) */
function asRes_(req) {
  auth_(req.pw);
  const it = asFind_(req.id); asOwn_(req, it);
  const s = asState_(it), rows = plRows_(asW_(), 5).filter(function (x) { return String(x.r[0]) === it.id; });
  const out = { state: s, n: it.n, N: it.m.N, tn: it.m.tn, areas: it.m.areas, R: it.m.R, grp: it.m.grp, title: it.title, pub: !!it.res, used: rows.map(function (x) { return Number(x.r[1]); }) };
  if (s === 'closed') out.rows = rows.map(function (x) { let p = [], f = []; try { p = JSON.parse(String(x.r[2])); f = JSON.parse(String(x.r[3])); } catch (e) {} return { no: Number(x.r[1]), p: p, f: f, e: Number(x.r[4]) || 0 }; });
  return out;
}
/* 결과 올리기: 번호→영역 번호 목록(이름 없음). 올리면 지망·친구 기록은 지움 */
function asPub_(req) {
  auth_(req.pw);
  const it = asFind_(req.id); asOwn_(req, it);
  const a = req.a; if (!a || typeof a !== 'object') throw new Error('올릴 결과가 없어요');
  const m = {}; Object.keys(a).slice(0, 200).forEach(function (k) { const n = Math.round(Number(k)), v = Math.round(Number(a[k])); if (n >= 1 && n <= it.m.tn && v >= -1 && v < it.m.areas.length) m[n] = v; });
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    asL_().getRange(it.row, 6, 1, 2).setValues([[it.closed ? String(it.closed) : Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'), JSON.stringify(m)]]);
    const sh = asW_(); plRows_(sh, 5).filter(function (x) { return String(x.r[0]) === it.id; }).reverse().forEach(function (x) { sh.deleteRow(x.row); });
  } finally { lock.releaseLock(); }
  return {};
}
function asMine_(req) {
  const it = asFind_(req.id), no = Math.round(Number(req.t));
  if (!(no >= 1 && no <= it.m.tn)) throw new Error('없는 번호예요');
  const c = CacheService.getScriptCache(), ck = 'am_' + it.id, n = Number(c.get(ck) || 0); if (n >= 600) throw new Error('잠시 뒤에 다시 눌러 주세요'); c.put(ck, String(n + 1), 600);
  if (!it.res) return { pub: false, state: asState_(it) };
  const v = it.res[no];
  return { pub: true, a: v == null ? -1 : v, n: v >= 0 ? it.m.areas[v].n : '' };
}
function asSet_(req) {
  auth_(req.pw);
  const it = asFind_(req.id); asOwn_(req, it);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (req.del) {
      const sh = asW_(); plRows_(sh, 5).filter(function (x) { return String(x.r[0]) === it.id; }).reverse().forEach(function (x) { sh.deleteRow(x.row); });
      asL_().deleteRow(it.row); return {};
    }
    if (req.close) asL_().getRange(it.row, 6).setValue(Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'));
    if (req.reopen) { if (it.res) throw new Error('결과를 올린 뒤에는 다시 열 수 없어요'); asL_().getRange(it.row, 6).setValue(''); const m = it.m; m.until = 0; m.auto = false; asL_().getRange(it.row, 4).setValue(JSON.stringify(m)); }
  } finally { lock.releaseLock(); }
  return {};
}
function 배정_시험() { Logger.log('배정: ' + Math.max(0, asL_().getLastRow() - 1) + '개 · 희망 ' + Math.max(0, asW_().getLastRow() - 1) + '건'); }
