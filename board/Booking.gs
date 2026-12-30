/* 쌤 노트 v2.236 · 상담 예약 (PLAN_상담예약) — 학생이 번호·시간·이야기 종류(칩)만 골라 신청하고, 선생님이 확정합니다.
   서버에는 '이름·상담 내용'이 가지 않습니다: 번호 · 시간 칸 · 주제 칩 · 상태(wait 확인 기다림 / ok 확정 / no 다른 시간 부탁)만.
   상담한 날 다음 날이 지나면 신청 기록은 저절로 지워집니다(상담일지는 선생님 기기에만 남음).
   action: 'book', op: new(공용 비밀번호) · get(학생) · put(학생) · mine(학생) · cancel(학생) · list(열쇠) · set(열쇠)
   시트: 상담예약_목록(id, 만든 시각, 제목, 메타JSON, 열쇠해시, 닫힘) · 상담예약_신청(id, 번호, 시간 칸, 주제JSON, 상태, 기기해시, 한 줄, 시각)
   쓰는 법: Apps Script에 새 파일 Booking 을 만들어 붙여 넣고(Poll 파일이 꼭 함께 있어야 함), Code.gs의 doPost 표에 한 줄: book: () => bkRoute_(req),
            [배포 → 배포 관리 → ✏ 수정 → 새 버전 → 배포]. 함수 목록의 상담예약_시험을 한 번 실행하면 시트가 만들어져요. */
const BK_LH = ['id', '만든 시각', '제목', '메타', '열쇠', '닫힘'];
const BK_AH = ['id', '번호', '시간', '주제', '상태', '기기', '한 줄', '시각'];
const BK_TOPICS = ['학습', '생활', '진로', '교우', '기타'];
function bkL_() { return vSheet_('상담예약_목록', BK_LH); }
function bkA_() { return vSheet_('상담예약_신청', BK_AH); }
function bkNow_() { return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'); }
function bkRoute_(req) {
  const op = String(req.op || '');
  if (op === 'new') return bkNew_(req);
  if (op === 'get') return bkGet_(req);
  if (op === 'put') return bkPut_(req);
  if (op === 'mine') return bkMine_(req);
  if (op === 'cancel') return bkCancel_(req);
  if (op === 'list') return bkList_(req);
  if (op === 'set') return bkSet_(req);
  throw new Error('알 수 없는 상담 예약 요청이에요');
}
function bkFind_(id) {
  id = plId_(id); if (!id) throw new Error('그 상담 예약을 찾지 못했어요');
  const x = plRows_(bkL_(), 6).filter(function (y) { return String(y.r[0]) === id; })[0];
  if (!x) throw new Error('그 상담 예약을 찾지 못했어요');
  let m = {}; try { m = JSON.parse(String(x.r[3])); } catch (e) {}
  m.slots = Array.isArray(m.slots) ? m.slots : []; m.topics = Array.isArray(m.topics) ? m.topics : [];
  return { row: x.row, id: id, title: String(x.r[2]), m: m, key: String(x.r[4]), closed: !!String(x.r[5]) };
}
function bkOwn_(req, it) {
  auth_(req.pw);
  if (!req.key || plHash_(req.key) !== it.key) throw new Error('관리 열쇠가 맞지 않아요 (만든 기기에서 열어 주세요)');
}
/* 시간 칸 'yyyy-MM-dd HH:mm' → 신청 마감(전날 17:00, 한국 시각) 지났는지 */
function bkSlotClosed_(it, s) {
  const d = s.slice(0, 10), t = new Date(d + 'T' + s.slice(11, 16) + ':00+09:00').getTime();
  if (t < Date.now()) return true;
  if (it.m.dl === false) return false;
  return new Date(d + 'T17:00:00+09:00').getTime() - 864e5 < Date.now();
}
function bkRows_(id) { return plRows_(bkA_(), 8).filter(function (x) { return String(x.r[0]) === id; }); }
/* 상담한 날 다음 날이 지난 신청은 지움 */
function bkClean_() {
  const sh = bkA_(), lim = Utilities.formatDate(new Date(Date.now() - 2 * 864e5), 'Asia/Seoul', 'yyyy-MM-dd');
  plRows_(sh, 8).filter(function (x) { return String(x.r[2]).slice(0, 10) < lim; }).reverse().forEach(function (x) { sh.deleteRow(x.row); });
}
function bkNew_(req) {
  auth_(req.pw);
  const title = txt_(req.title, 40) || '상담 신청';
  const slots = (Array.isArray(req.slots) ? req.slots : []).map(String).filter(function (s) { return /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(s); }).slice(0, 120);
  if (!slots.length) throw new Error('상담 시간을 하나 이상 열어 주세요');
  const N = Math.round(Number(req.N)); if (!(N >= 1 && N <= 60)) throw new Error('학생 수는 1~60명이에요');
  const topics = (Array.isArray(req.topics) ? req.topics : []).filter(function (t) { return BK_TOPICS.indexOf(t) >= 0; });
  const m = { N: N, slots: slots, topics: topics, line: !!req.line, dl: req.dl !== false };
  const c = CacheService.getScriptCache(), n = Number(c.get('bk_new') || 0); if (n >= 30) throw new Error('잠시 뒤에 다시 열어 주세요'); c.put('bk_new', String(n + 1), 600);
  const id = plRand_(8), key = plRand_(20), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { bkL_().appendRow([id, bkNow_(), title, JSON.stringify(m), plHash_(key), '']); } finally { lock.releaseLock(); }
  return { id: id, key: key };
}
/* 학생: 시간 칸마다 찼는지·마감인지만 (누가 찼는지는 알려 주지 않음) */
function bkGet_(req) {
  const it = bkFind_(req.id), used = {};
  bkRows_(it.id).forEach(function (x) { if (String(x.r[4]) !== 'no') used[String(x.r[2])] = 1; });
  return { title: it.title, N: it.m.N, topics: it.m.topics, line: !!it.m.line, closed: it.closed,
    slots: it.m.slots.map(function (s) { return { s: s, full: !!used[s], off: bkSlotClosed_(it, s) }; }) };
}
function bkDev_(v) { v = String(v || ''); if (!/^[a-z0-9]{12,40}$/.test(v)) throw new Error('이 기기를 알아볼 수 없어요. 다시 열어 주세요'); return plHash_(v); }
function bkPut_(req) {
  const it = bkFind_(req.id); if (it.closed) throw new Error('신청이 끝났어요');
  const no = Math.round(Number(req.t)); if (!(no >= 1 && no <= it.m.N)) throw new Error('내 번호를 골라 주세요');
  const s = String(req.s || ''); if (it.m.slots.indexOf(s) < 0) throw new Error('없는 시간이에요');
  if (bkSlotClosed_(it, s)) throw new Error('이 시간은 신청이 끝났어요. 다른 시간을 골라 주세요');
  const tp = (Array.isArray(req.tp) ? req.tp : []).filter(function (t) { return it.m.topics.indexOf(t) >= 0; }).slice(0, 5);
  let line = ''; if (it.m.line) { line = txt_(req.line, 20); if (/\d{2,3}[-\s.]?\d{3,4}[-\s.]?\d{4}|[\w.+-]+@[\w-]+\.[\w.]+/.test(line)) throw new Error('전화번호·이메일은 적지 말아 주세요'); }
  const dh = bkDev_(req.dev), c = CacheService.getScriptCache(), ck = 'bk_' + it.id, n = Number(c.get(ck) || 0);
  if (n >= 300) throw new Error('지금 신청이 너무 몰려요. 잠시 뒤에 다시 해 주세요');
  c.put(ck, String(n + 1), 600);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    bkClean_();
    const sh = bkA_(), rows = bkRows_(it.id);
    const taken = rows.filter(function (x) { return String(x.r[2]) === s && String(x.r[4]) !== 'no' && Number(x.r[1]) !== no; })[0];
    if (taken) throw new Error('방금 다른 친구가 골랐어요. 다른 시간을 골라 주세요');
    const mine = rows.filter(function (x) { return Number(x.r[1]) === no; })[0];
    if (mine) {
      if (String(mine.r[5]) !== dh) throw new Error('이 번호는 이미 신청했어요. 처음 신청한 기기에서 바꾸거나, 선생님께 말씀드려요');
      sh.getRange(mine.row, 3, 1, 6).setValues([[s, JSON.stringify(tp), 'wait', dh, line, bkNow_()]]);
    } else sh.appendRow([it.id, no, s, JSON.stringify(tp), 'wait', dh, line, bkNow_()]);
  } finally { lock.releaseLock(); }
  return { st: 'wait' };
}
function bkMine_(req) {
  const it = bkFind_(req.id), no = Math.round(Number(req.t)), dh = bkDev_(req.dev);
  const x = bkRows_(it.id).filter(function (y) { return Number(y.r[1]) === no; })[0];
  if (!x) return { has: false };
  if (String(x.r[5]) !== dh) return { has: true, mine: false };   // 다른 기기: 시간·주제는 알려 주지 않음
  let tp = []; try { tp = JSON.parse(String(x.r[3])); } catch (e) {}
  return { has: true, mine: true, s: String(x.r[2]), tp: tp, st: String(x.r[4]), line: String(x.r[6]) };
}
function bkCancel_(req) {
  const it = bkFind_(req.id), no = Math.round(Number(req.t)), dh = bkDev_(req.dev);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const x = bkRows_(it.id).filter(function (y) { return Number(y.r[1]) === no; })[0];
    if (!x) return {};
    if (String(x.r[5]) !== dh) throw new Error('처음 신청한 기기에서만 취소할 수 있어요');
    bkA_().deleteRow(x.row);
  } finally { lock.releaseLock(); }
  return {};
}
/* 선생님: 신청 목록 (번호·시간·주제·상태·한 줄) */
function bkList_(req) {
  const it = bkFind_(req.id); bkOwn_(req, it);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { bkClean_(); } finally { lock.releaseLock(); }
  return { closed: it.closed, N: it.m.N, rows: bkRows_(it.id).map(function (x) {
    let tp = []; try { tp = JSON.parse(String(x.r[3])); } catch (e) {}
    return { t: Number(x.r[1]), s: String(x.r[2]), tp: tp, st: String(x.r[4]), line: String(x.r[6]), at: String(x.r[7]) };
  }) };
}
/* 선생님: acts=[{t, st:'ok'|'no'|'del'}] · close(true/false) · del(전체 지우기) */
function bkSet_(req) {
  const it = bkFind_(req.id); bkOwn_(req, it);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (req.del) {
      const sh = bkA_(); bkRows_(it.id).reverse().forEach(function (x) { sh.deleteRow(x.row); });
      bkL_().deleteRow(it.row); return {};
    }
    if (req.close != null) bkL_().getRange(it.row, 6).setValue(req.close ? bkNow_() : '');
    const sh = bkA_();
    (Array.isArray(req.acts) ? req.acts : []).forEach(function (a) {
      const x = bkRows_(it.id).filter(function (y) { return Number(y.r[1]) === Math.round(Number(a.t)); })[0]; if (!x) return;
      if (a.st === 'del') sh.deleteRow(x.row);
      else if (a.st === 'ok' || a.st === 'no') sh.getRange(x.row, 5).setValue(a.st);
    });
  } finally { lock.releaseLock(); }
  return {};
}
/* 편집기에서 한 번 실행: 시트 만들기·권한 확인 + 지난 신청 정리 */
function 상담예약_시험() { bkClean_(); Logger.log('상담 예약: ' + Math.max(0, bkL_().getLastRow() - 1) + '개 · 신청 ' + Math.max(0, bkA_().getLastRow() - 1) + '건'); }
