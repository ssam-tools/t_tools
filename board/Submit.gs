/* 쌤 노트 v2.75 · 📥 제출함 (PLAN_제출함) — 학교 안 파일·확인 취합을 한 곳에서
   - 누구나(공용 비밀번호) 취합을 만들 수 있고, 만든 사람 기기에 '관리 열쇠'가 남습니다(서버에는 열쇠의 해시만).
     열쇠를 잃으면 최고 관리자 비밀번호(LIB_ADMIN)로도 열 수 있습니다.
   - 받는 형식: file(파일 · 10MB까지) | check(완료 표시만) | text(짧은 답)
   - 저장: 업무판 시트 '제출함_목록'·'제출함_제출', 드라이브 비공개 폴더 '쌤노트_제출함/<제목>'
     제출 파일은 만든 사람(열쇠)·최고 관리자만 내려받습니다. 선생님은 '내가 냈는지'만 봅니다.
   - 의무연수 취합(trinfo …)은 그대로 두고, 쌤 노트 제출함 화면에서 함께 보여 줍니다.
   - 쓰는 법: Apps Script에 새 파일 Submit 을 만들어 붙여 넣고, Code.gs의 doPost 표에
       sblist: () => sbxList_(req), sbput: () => sbxPut_(req), sbnew: () => sbxNew_(req), sbadm: () => sbxAdm_(req), sbget: () => sbxGet_(req), sbedit: () => sbxEdit_(req), sbdel: () => sbxDel_(req),
     를 넣은 뒤 함수 목록에서 제출함_시험 → [실행] → 권한 허용 → [배포 → 배포 관리 → ✏ 수정 → 새 버전 → 배포]. (Admin.gs가 꼭 함께 있어야 함) */
const SBX_FOLDER = '쌤노트_제출함', SBX_MAX = 10 * 1024 * 1024;
const SBX_LH = ['id', '만든 시각', '제목', '마감', '형식', '대상', '안내', '담당', '열쇠', '닫힘'];
const SBX_SH = ['시각', '취합 id', '이름', '답', '파일 id', '파일 이름', '늦음'];
function sbxL_() { return vSheet_('제출함_목록', SBX_LH); }
function sbxS_() { return vSheet_('제출함_제출', SBX_SH); }
function sbxRows_(sh, n) { const last = sh.getLastRow(); return last < 2 ? [] : sh.getRange(2, 1, last - 1, n).getValues().map(function (r, k) { return { row: k + 2, r: r }; }); }
function sbxHash_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function sbxId_(v) { v = String(v || ''); return /^[a-z0-9]{6,16}$/.test(v) ? v : ''; }
function sbxDay_(v) { if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Seoul', 'yyyy-MM-dd'); v = String(v || ''); return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ''; }
function sbxWho_(v) { try { const a = JSON.parse(String(v || '[]')); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function sbxItem_(x) { const r = x.r; return { row: x.row, id: String(r[0]), at: String(r[1]), title: String(r[2]), due: sbxDay_(r[3]), kind: String(r[4]), who: sbxWho_(r[5]), memo: String(r[6]), owner: String(r[7]), key: String(r[8]), closed: !!String(r[9]) }; }
function sbxFind_(id) { id = sbxId_(id); if (!id) throw new Error('그 취합을 찾지 못했어요'); const x = sbxRows_(sbxL_(), 10).filter(function (y) { return String(y.r[0]) === id; })[0]; if (!x) throw new Error('그 취합을 찾지 못했어요 (지워졌을 수 있어요)'); return sbxItem_(x); }
function sbxPub_(it) { return { id: it.id, title: it.title, due: it.due, kind: it.kind, memo: it.memo, owner: it.owner, closed: it.closed, n: it.who.length }; }
/* 만든 사람(열쇠) 또는 최고 관리자인지 */
function sbxOwn_(req, it) {
  if (req.admin) { admNeed_({ pw: req.pw, admin: req.admin, dev: req.dev }); return; }
  if (!req.key || sbxHash_(req.key) !== it.key) throw new Error('관리 열쇠가 맞지 않아요 (만든 기기에서 열거나 최고 관리자 비밀번호로)');
}
function sbxFolder_(title, id) {
  const it = DriveApp.getFoldersByName(SBX_FOLDER), root = it.hasNext() ? it.next() : DriveApp.createFolder(SBX_FOLDER);
  const nm = String(title).replace(/[\\\/:*?"<>|]/g, ' ').slice(0, 40) + '_' + id, sub = root.getFoldersByName(nm);
  return sub.hasNext() ? sub.next() : root.createFolder(nm);
}

/* 선생님: 나에게 온 취합(열린 것) + 내 제출 상태 · own(내가 만든 id들)은 대상이 아니어도 함께 */
function sbxList_(req) {
  auth_(req.pw);
  const me = txt_(req.name, 20), own = {}, mine = {};
  (Array.isArray(req.own) ? req.own : []).map(sbxId_).filter(String).slice(0, 60).forEach(function (i) { own[i] = 1; });
  const L = sbxRows_(sbxL_(), 10).map(sbxItem_);
  sbxRows_(sbxS_(), 7).forEach(function (x) { if (me && String(x.r[2]) === me) mine[String(x.r[1])] = { at: String(x.r[0]), text: String(x.r[3]).slice(0, 200), file: String(x.r[5]), late: !!String(x.r[6]) }; });
  const cnt = {}; sbxRows_(sbxS_(), 2).forEach(function (x) { const k = String(x.r[1]); cnt[k] = (cnt[k] || 0) + 1; });
  const items = L.filter(function (it) { return own[it.id] || (!it.closed && me && it.who.indexOf(me) >= 0); }).map(function (it) {
    return Object.assign(sbxPub_(it), { forMe: !!me && it.who.indexOf(me) >= 0, mine: mine[it.id] || null, own: !!own[it.id], done: own[it.id] ? (cnt[it.id] || 0) : undefined });
  });
  return { items: items };
}
/* 선생님: 내기 (다시 내면 앞의 것으로 바뀜) */
function sbxPut_(req) {
  auth_(req.pw);
  const it = sbxFind_(req.id), me = txt_(req.name, 20);
  if (it.closed) throw new Error('마감되어 닫힌 취합이에요');
  if (!me || it.who.indexOf(me) < 0) throw new Error('이 취합의 대상 명단에 이름이 없어요 (담당 선생님께 알려 주세요)');
  const c = CacheService.getScriptCache(), n = Number(c.get('sbx_n') || 0);
  if (n >= 200) throw new Error('잠시 뒤에 다시 내 주세요'); c.put('sbx_n', String(n + 1), 600);
  let fid = '', fname = '', ans = '';
  if (it.kind === 'file') {
    const data = String(req.data || ''); if (!data) throw new Error('파일이 없어요');
    const bytes = Utilities.base64Decode(data); if (bytes.length > SBX_MAX) throw new Error('10MB보다 큰 파일은 낼 수 없어요');
    const ext = (String(req.fileName || '').match(/\.([A-Za-z0-9]{1,5})$/) || ['', 'pdf'])[1].toLowerCase();
    fname = String(it.title).replace(/[\\\/:*?"<>|]/g, ' ').slice(0, 40) + '_' + me + '.' + ext;
    fid = sbxFolder_(it.title, it.id).createFile(Utilities.newBlob(bytes, String(req.mime || 'application/octet-stream'), fname)).getId();
    ans = txt_(req.text, 200);
  } else if (it.kind === 'check') ans = '완료';
  else { ans = txt_(req.text, 500); if (!ans) throw new Error('답이 비었어요'); }
  const today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'), late = it.due && today > it.due ? 'O' : '';
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const sh = sbxS_(), old = sbxRows_(sh, 7).filter(function (x) { return String(x.r[1]) === it.id && String(x.r[2]) === me; });
    old.reverse().forEach(function (x) { if (x.r[4]) { try { DriveApp.getFileById(String(x.r[4])).setTrashed(true); } catch (e) {} } sh.deleteRow(x.row); });
    sh.appendRow([Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'), it.id, me, ans, fid, fname, late]);
  } finally { lock.releaseLock(); }
  return { late: !!late };
}
/* 만들기: 열쇠는 이 응답에서 한 번만 돌려줌 (서버에는 해시만) */
function sbxNew_(req) {
  auth_(req.pw);
  const title = txt_(req.title, 60), kind = ['file', 'check', 'text'].indexOf(req.kind) >= 0 ? req.kind : 'file';
  if (title.length < 2) throw new Error('제목을 적어 주세요');
  const who = (Array.isArray(req.who) ? req.who : []).map(function (x) { return txt_(x, 20); }).filter(String).slice(0, 300);
  if (!who.length) throw new Error('대상 선생님을 골라 주세요');
  const c = CacheService.getScriptCache(), n = Number(c.get('sbx_new') || 0);
  if (n >= 30) throw new Error('잠시 뒤에 다시 만들어 주세요'); c.put('sbx_new', String(n + 1), 600);
  const id = 's' + Utilities.getUuid().replace(/-/g, '').slice(0, 9).toLowerCase(), key = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
  sbxL_().appendRow([id, Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'), title, sbxDay_(req.due), kind, JSON.stringify(who), txt_(req.memo, 300), txt_(req.owner, 20), sbxHash_(key), '']);
  return { id: id, key: key };
}
/* 담당: 현황 (누가 냈는지 · 답 · 파일 이름) */
function sbxAdm_(req) {
  auth_(req.pw);
  const it = sbxFind_(req.id); sbxOwn_(req, it);
  const subs = sbxRows_(sbxS_(), 7).filter(function (x) { return String(x.r[1]) === it.id; }).map(function (x) { return { at: String(x.r[0]), name: String(x.r[2]), text: String(x.r[3]), file: !!String(x.r[4]), fileName: String(x.r[5]), late: !!String(x.r[6]) }; });
  return { item: Object.assign(sbxPub_(it), { who: it.who }), subs: subs };
}
/* 담당: 파일 한 개 받기 (base64) */
function sbxGet_(req) {
  auth_(req.pw);
  const it = sbxFind_(req.id); sbxOwn_(req, it);
  const x = sbxRows_(sbxS_(), 7).filter(function (y) { return String(y.r[1]) === it.id && String(y.r[2]) === String(req.name || ''); })[0];
  if (!x || !x.r[4]) throw new Error('낸 파일이 없어요');
  const b = DriveApp.getFileById(String(x.r[4])).getBlob();
  return { data: Utilities.base64Encode(b.getBytes()), fileName: String(x.r[5]), mime: b.getContentType() };
}
/* 담당: 고치기 (마감 · 대상 · 안내 · 닫기/다시 열기) */
function sbxEdit_(req) {
  auth_(req.pw);
  const it = sbxFind_(req.id); sbxOwn_(req, it);
  const sh = sbxL_();
  if (req.due != null) sh.getRange(it.row, 4).setValue(sbxDay_(req.due));
  if (Array.isArray(req.who)) sh.getRange(it.row, 6).setValue(JSON.stringify(req.who.map(function (x) { return txt_(x, 20); }).filter(String).slice(0, 300)));
  if (req.memo != null) sh.getRange(it.row, 7).setValue(txt_(req.memo, 300));
  if (req.close != null) sh.getRange(it.row, 10).setValue(req.close ? Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd') : '');
  return {};
}
/* 담당: 지우기 — 낸 파일은 휴지통으로, 기록은 지움 */
function sbxDel_(req) {
  auth_(req.pw);
  const it = sbxFind_(req.id); sbxOwn_(req, it);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  let n = 0;
  try {
    const sh = sbxS_();
    sbxRows_(sh, 7).filter(function (x) { return String(x.r[1]) === it.id; }).reverse().forEach(function (x) { if (x.r[4]) { try { DriveApp.getFileById(String(x.r[4])).setTrashed(true); } catch (e) {} } sh.deleteRow(x.row); n++; });
    try { sbxFolder_(it.title, it.id).setTrashed(true); } catch (e) {}
    sbxL_().deleteRow(it.row);
  } finally { lock.releaseLock(); }
  return { removed: n };
}
/* 편집기에서 한 번 실행: 시트·드라이브 권한 확인 */
function 제출함_시험() {
  Logger.log('제출함 목록: ' + Math.max(0, sbxL_().getLastRow() - 1) + '개 · 제출: ' + Math.max(0, sbxS_().getLastRow() - 1) + '건');
  const it = DriveApp.getFoldersByName(SBX_FOLDER); Logger.log('드라이브 폴더: ' + (it.hasNext() ? '있음' : '처음 낼 때 만들어짐'));
}
