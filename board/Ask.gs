/* 쌤 노트 v2.88 · 🛠️ 부탁함 (PLAN_부탁함 1·5단계) — 수리·협조 요청을 한 곳에
   - 선생님: 공용 비밀번호로 부탁을 남깁니다. 남긴 기기에 '부탁 열쇠'가 남고(서버에는 해시만), 그 열쇠로 내 부탁의 상태를 보고 고치거나 거둡니다.
   - 담당(주무관·행정실·정보부 등): 공용 비밀번호로 열린 부탁을 보고 상태(접수 → 처리 중 → 완료)를 바꿉니다. (화면은 3단계)
   - 저장: 업무판 시트 '부탁함', 사진은 드라이브 비공개 폴더 '쌤노트_부탁함' (사진은 쌤 노트가 줄여서 1장, 2MB까지)
   - 개인정보: 학생 이름·얼굴은 넣지 않도록 화면에서 안내합니다. 이 서버는 요청 내용을 다른 곳으로 보내지 않습니다.
   - v2.88 담당자 목록(askstaff · askstaffset): 관리자가 쌤 노트 🛡️ 관리 → 🛠️ 부탁함 담당에서 '담당 구분 + 이름'만 넣음 (Admin.gs 필요)
   - 정리: 완료된 지 1년 지난 부탁은 부탁함_정리(시간 트리거 권장: 매월 1회)로 지웁니다(사진은 휴지통으로).
   - 쓰는 법: Apps Script에 새 파일 Ask 를 만들어 붙여 넣고, Code.gs의 doPost 표에
       asknew: () => askNew_(req), askmine: () => askMine_(req), askedit: () => askEdit_(req), askall: () => askAll_(req), askset: () => askSet_(req), askphoto: () => askPhoto_(req),
       askstaff: () => askStaff_(req), askstaffset: () => askStaffSet_(req),
     를 넣은 뒤 함수 목록에서 부탁함_시험 → [실행] → 권한 허용 → [배포 → 배포 관리 → ✏ 수정 → 새 버전 → 배포]. */
const ASK_FOLDER = '쌤노트_부탁함', ASK_MAX = 2 * 1024 * 1024, ASK_KEEP_DAYS = 365;
const ASK_H = ['id', '요청일', '요청자', '담당 구분', '담당자', '위치', '내용', '사진', '급한 정도', '기한', '상태', '처리 메모', '완료일', '열쇠'];
const ASK_PART = ['주무관', '행정실', '정보부', '기타'], ASK_URG = ['급함', '기한까지', '모아서'], ASK_ST = ['접수', '처리 중', '완료'];
function askSh_() {
  const ss = SpreadsheetApp.getActive(); let sh = ss.getSheetByName('부탁함');
  if (!sh) { sh = ss.insertSheet('부탁함'); sh.appendRow(ASK_H); sh.setFrozenRows(1); }
  return sh;
}
function askRows_() { const sh = askSh_(), last = sh.getLastRow(); return last < 2 ? [] : sh.getRange(2, 1, last - 1, ASK_H.length).getValues().map(function (r, k) { return { row: k + 2, r: r }; }); }
function askHash_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function askTx_(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b-\u001f]/g, '').replace(/^[=+\-@]+/, '').trim().slice(0, n); }   // 시트 수식 주입 막기
function askId_(v) { v = String(v || ''); return /^a[a-z0-9]{9}$/.test(v) ? v : ''; }
function askDay_(v) { if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Seoul', 'yyyy-MM-dd'); v = String(v || ''); return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ''; }
function askAt_(v) { return v instanceof Date ? Utilities.formatDate(v, 'Asia/Seoul', 'yyyy-MM-dd HH:mm') : String(v || ''); }
function askNow_() { return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'); }
function askOne_(x) {
  const r = x.r;
  return { row: x.row, id: String(r[0]), at: askAt_(r[1]), by: String(r[2]), part: String(r[3]), who: String(r[4]), place: String(r[5]), text: String(r[6]), photo: !!String(r[7]),
           urg: String(r[8]), due: askDay_(r[9]), st: String(r[10]) || '접수', memo: String(r[11]), doneAt: askDay_(r[12]), key: String(r[13]), fid: String(r[7]) };
}
function askPub_(it) { const o = Object.assign({}, it); delete o.row; delete o.key; delete o.fid; return o; }
function askFind_(id) {
  id = askId_(id); if (!id) throw new Error('그 부탁을 찾지 못했어요');
  const x = askRows_().filter(function (y) { return String(y.r[0]) === id; })[0];
  if (!x) throw new Error('그 부탁을 찾지 못했어요 (지워졌을 수 있어요)');
  return askOne_(x);
}
function askOwn_(it, key) { if (!key || askHash_(key) !== it.key) throw new Error('이 부탁을 남긴 기기에서만 고칠 수 있어요'); }
function askFolder_() { const f = DriveApp.getFoldersByName(ASK_FOLDER); return f.hasNext() ? f.next() : DriveApp.createFolder(ASK_FOLDER); }
function askLimit_(k, n) { const c = CacheService.getScriptCache(), v = Number(c.get(k) || 0); if (v >= n) throw new Error('잠시 뒤에 다시 해 주세요'); c.put(k, String(v + 1), 600); }
function askPhotoSave_(req, id) {
  const data = String(req.photo || ''); if (!data) return '';
  const bytes = Utilities.base64Decode(data); if (bytes.length > ASK_MAX) throw new Error('사진이 너무 커요 (2MB까지)');
  const mime = /^image\/(jpeg|png|webp)$/.test(String(req.mime || '')) ? String(req.mime) : 'image/jpeg';
  return askFolder_().createFile(Utilities.newBlob(bytes, mime, id + '.' + mime.split('/')[1].replace('jpeg', 'jpg'))).getId();
}
function askFields_(req, it) {                                             // 선생님이 적는 칸 (새로 만들 때·고칠 때 같은 규칙)
  const o = {
    part: ASK_PART.indexOf(req.part) >= 0 ? req.part : (it ? it.part : '기타'),
    place: req.place != null ? askTx_(req.place, 40) : (it ? it.place : ''),
    text: req.text != null ? askTx_(req.text, 300) : (it ? it.text : ''),
    urg: ASK_URG.indexOf(req.urg) >= 0 ? req.urg : (it ? it.urg : '모아서'),
    due: req.due != null ? askDay_(req.due) : (it ? it.due : '')
  };
  if (o.text.length < 2) throw new Error('무엇을 부탁하는지 적어 주세요');
  if (o.urg === '급함' && !o.due) o.due = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  if (o.urg === '기한까지' && !o.due) throw new Error('기한을 골라 주세요');
  return o;
}

/* 선생님: 부탁 남기기 → {id, key} (열쇠는 이 응답에서 한 번만) */
function askNew_(req) {
  auth_(req.pw);
  askLimit_('ask_new', 60);
  const f = askFields_(req, null), by = askTx_(req.name, 20);
  if (!by) throw new Error('내 이름을 골라 주세요');
  const id = 'a' + Utilities.getUuid().replace(/-/g, '').slice(0, 9).toLowerCase(), key = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
  const fid = askPhotoSave_(req, id);
  askSh_().appendRow([id, askNow_(), by, f.part, '', f.place, f.text, fid, f.urg, f.due, '접수', '', '', askHash_(key)]);
  return { id: id, key: key, at: askNow_() };
}
/* 선생님: 내 부탁들의 상태 — own: [{id, key}] (이 기기에 남은 열쇠만) */
function askMine_(req) {
  auth_(req.pw);
  const own = {}; (Array.isArray(req.own) ? req.own : []).slice(0, 200).forEach(function (o) { const i = askId_(o && o.id); if (i && o.key) own[i] = askHash_(o.key); });
  const items = askRows_().map(askOne_).filter(function (it) { return own[it.id] && own[it.id] === it.key; }).map(askPub_);
  return { items: items, gone: Object.keys(own).filter(function (i) { return !items.some(function (it) { return it.id === i; }); }) };
}
/* 선생님: 고치기(접수 상태일 때만) · 거두기(del: true, 처리 중이어도 가능 — 사진은 휴지통으로) */
function askEdit_(req) {
  auth_(req.pw);
  const it = askFind_(req.id); askOwn_(it, req.key);
  const sh = askSh_(), lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    if (req.del) { if (it.fid) { try { DriveApp.getFileById(it.fid).setTrashed(true); } catch (e) {} } sh.deleteRow(it.row); return { removed: true }; }
    if (it.st !== '접수') throw new Error('담당 선생님이 이미 처리하고 있어요 — 바꿀 것은 직접 알려 주세요');
    const f = askFields_(req, it);
    sh.getRange(it.row, 4).setValue(f.part); sh.getRange(it.row, 6, 1, 2).setValues([[f.place, f.text]]); sh.getRange(it.row, 9, 1, 2).setValues([[f.urg, f.due]]);
    if (req.photo) { if (it.fid) { try { DriveApp.getFileById(it.fid).setTrashed(true); } catch (e) {} } sh.getRange(it.row, 8).setValue(askPhotoSave_(req, it.id)); }
    else if (req.noPhoto && it.fid) { try { DriveApp.getFileById(it.fid).setTrashed(true); } catch (e) {} sh.getRange(it.row, 8).setValue(''); }
  } finally { lock.releaseLock(); }
  return { item: askPub_(askFind_(it.id)) };
}
/* 담당: 열린 부탁 + 최근 30일 안에 끝난 부탁 (part: 담당 구분으로 거르기, 비우면 모두)
   차례: 급함 → 기한 가까운 순 → 모아서(위치별 묶음) — 화면(3단계)이 그대로 씀 */
function askAll_(req) {
  auth_(req.pw);
  const part = ASK_PART.indexOf(req.part) >= 0 ? req.part : '', d30 = new Date(Date.now() - 30 * 86400000), cut = Utilities.formatDate(d30, 'Asia/Seoul', 'yyyy-MM-dd');
  const U = { '급함': 0, '기한까지': 1, '모아서': 2 };
  const items = askRows_().map(askOne_).filter(function (it) { return (!part || it.part === part) && (it.st !== '완료' || (it.doneAt || '') >= cut); })
    .sort(function (a, b) { return ((a.st === '완료') - (b.st === '완료')) || ((a.urg in U ? U[a.urg] : 2) - (b.urg in U ? U[b.urg] : 2)) || ((a.due || '9') < (b.due || '9') ? -1 : (a.due || '9') > (b.due || '9') ? 1 : 0) || (a.place < b.place ? -1 : a.place > b.place ? 1 : 0) || (a.at < b.at ? -1 : 1); })
    .map(askPub_);
  return { items: items, parts: ASK_PART };
}
/* 담당: 상태 바꾸기 (st: 접수|처리 중|완료, who: 맡은 사람, memo: 처리 메모) — 여러 개를 한 번에(ids) */
function askSet_(req) {
  auth_(req.pw);
  askLimit_('ask_set', 400);
  const ids = (Array.isArray(req.ids) ? req.ids : [req.id]).map(askId_).filter(String).slice(0, 50);
  if (!ids.length) throw new Error('바꿀 부탁을 골라 주세요');
  const st = ASK_ST.indexOf(req.st) >= 0 ? req.st : '', who = req.who != null ? askTx_(req.who, 20) : null, memo = req.memo != null ? askTx_(req.memo, 200) : null;
  if (!st && who == null && memo == null) throw new Error('바꿀 것이 없어요');
  const sh = askSh_(), lock = LockService.getScriptLock(); lock.waitLock(15000); let n = 0;
  try {
    askRows_().forEach(function (x) {
      if (ids.indexOf(String(x.r[0])) < 0) return;
      if (st) { sh.getRange(x.row, 11).setValue(st); sh.getRange(x.row, 13).setValue(st === '완료' ? Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd') : ''); }
      if (who != null) sh.getRange(x.row, 5).setValue(who);
      if (memo != null) sh.getRange(x.row, 12).setValue(memo);
      n++;
    });
  } finally { lock.releaseLock(); }
  return { changed: n };
}
/* 사진 보기: 남긴 사람(열쇠) 또는 담당(공용 비밀번호 + as: 'staff') */
function askPhoto_(req) {
  auth_(req.pw);
  const it = askFind_(req.id);
  if (req.as !== 'staff') askOwn_(it, req.key);
  if (!it.fid) throw new Error('사진이 없어요');
  const b = DriveApp.getFileById(it.fid).getBlob();
  return { data: Utilities.base64Encode(b.getBytes()), mime: b.getContentType() };
}
/* 정리: 완료된 지 1년 지난 부탁 지우기 (시간 트리거로 매월 1회 걸어 두면 저절로) */
function 부탁함_정리() {
  const cut = Utilities.formatDate(new Date(Date.now() - ASK_KEEP_DAYS * 86400000), 'Asia/Seoul', 'yyyy-MM-dd'), sh = askSh_();
  const lock = LockService.getScriptLock(); lock.waitLock(20000); let n = 0;
  try {
    askRows_().map(askOne_).filter(function (it) { return it.st === '완료' && it.doneAt && it.doneAt < cut; }).reverse().forEach(function (it) {
      if (it.fid) { try { DriveApp.getFileById(it.fid).setTrashed(true); } catch (e) {} }
      sh.deleteRow(it.row); n++;
    });
  } finally { lock.releaseLock(); }
  Logger.log('정리한 부탁: ' + n + '개');
}
/* 편집기에서 한 번 실행: 시트·드라이브 권한 확인 */
function 부탁함_시험() {
  Logger.log('부탁함: ' + askRows_().length + '개 (열린 것 ' + askRows_().map(askOne_).filter(function (it) { return it.st !== '완료'; }).length + '개)');
  const it = DriveApp.getFoldersByName(ASK_FOLDER); Logger.log('드라이브 폴더: ' + (it.hasNext() ? '있음' : '처음 사진을 올릴 때 만들어짐'));
}

/* v2.88 담당자 목록 (PLAN_부탁함 5단계) — 스크립트 속성 ASK_STAFF: [{part, name}] 이름과 담당 구분만 (전화번호 등은 넣지 않음)
   askstaff: 공용 비밀번호로 읽기 (부탁 화면의 담당 이름 · 담당 화면의 이름 고르기 · 홈의 '나에게 온 부탁')
   askstaffset: 관리자 모드(Admin.gs의 admNeed_)로만 바꾸기 */
function askStaffList_() { try { const L = JSON.parse(PROPS_.getProperty('ASK_STAFF') || '[]'); return Array.isArray(L) ? L : []; } catch (e) { return []; } }
function askStaff_(req) {
  auth_(req.pw);
  return { staff: askStaffList_(), parts: ASK_PART };
}
function askStaffSet_(req) {
  const who = admNeed_(req, false);
  const seen = {}, L = (Array.isArray(req.staff) ? req.staff : []).slice(0, 30).map(function (x) {
    return { part: ASK_PART.indexOf(x && x.part) >= 0 ? x.part : '기타', name: askTx_(x && x.name, 20) };
  }).filter(function (x) { const k = x.part + '|' + x.name; if (!x.name || seen[k]) return false; seen[k] = 1; return true; });
  PROPS_.setProperty('ASK_STAFF', JSON.stringify(L));
  try { if (typeof admLog_ === 'function') admLog_(who, '부탁함 담당자 ' + L.length + '명'); } catch (e) {}
  const r = { staff: L };
  if (req.tok && typeof admIssue_ === 'function') Object.assign(r, admIssue_(who));
  return r;
}

