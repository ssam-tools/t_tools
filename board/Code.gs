/****************************************************
 *  주간·월간 업무 공유판  (Google Apps Script 서버)
 *  ▶ 학교 이름·공용 비밀번호는 코드가 아니라 [프로젝트 설정 ⚙ → 스크립트 속성]에 넣습니다 (v2.8.1)
 *      SCHOOL_NAME  학교 이름 (화면 왼쪽 위)      PASSWORD  선생님들과 함께 쓸 공용 비밀번호 (학기마다 바꾸기 권장)
 *    속성을 바꾼 뒤에는 다시 배포할 필요 없이 바로 적용됩니다.
 ****************************************************/
const PROPS_      = PropertiesService.getScriptProperties();
const PASSWORD    = String(PROPS_.getProperty('PASSWORD') || '').trim();   // 공용 비밀번호: 스크립트 속성 PASSWORD
const SCHOOL_NAME = String(PROPS_.getProperty('SCHOOL_NAME') || '우리 학교').trim();   // 학교 이름: 스크립트 속성 SCHOOL_NAME
const SHEET_NAME  = '업무데이터';                // 데이터가 저장될 시트 이름 (자동 생성)
/****************************************************
 *  (선택) 쌤 노트 "🤖 바로 묻기" — AI 키는 코드에 적지 말고
 *  [프로젝트 설정 ⚙ → 스크립트 속성]에 넣습니다.
 *    AI_PROVIDER   anthropic 또는 gemini
 *    AI_KEY        AI 서비스에서 받은 키
 *    AI_MODEL      쓸 모델 이름 (예: claude-haiku-5-5). gemini는 꼭 적기
 *    AI_DAILY_LIMIT  하루 최대 요청 수 (없으면 200)
 *  키가 없으면 쌤 노트는 "요청문 복사" 방식으로만 동작합니다.
 *
 *  (선택) 🔎 학교 자료실 관리자 비밀번호 — 스크립트 속성 LIB_ADMIN
 *  (선택) 📜 의무연수 취합 담당자 비밀번호 — 스크립트 속성 TRAIN_ADMIN (없으면 LIB_ADMIN을 씀)
 *    넣으면 관리자가 누구의 자료든 지울 수 있습니다(올린 사람은 자기 자료만).
 *    자료 파일은 이 계정 구글 드라이브의 '쌤노트_학교자료실' 폴더에 저장됩니다.
 *
 *  ▶ 자료실·연수 취합에서 "DriveApp … 권한이 없습니다"가 나오면 (처음 한 번만)
 *    1) 편집기 위쪽 함수 목록에서 '드라이브권한승인'을 고르고 [실행]
 *    2) 권한 검토 → 계정 선택 → (확인되지 않은 앱이면 '고급' → 이동) → [허용]
 *    3) [배포 → 배포 관리 → ✏ 수정 → 버전: 새 버전 → 배포]  (웹앱 주소는 그대로입니다)
 ****************************************************/

/* 드라이브 권한을 받기 위한 함수: 편집기에서 한 번 실행하면 됩니다. 아무것도 지우거나 바꾸지 않습니다. */
function 드라이브권한승인() {
  const f = libFolder_();
  Logger.log('드라이브 권한 확인 완료: ' + f.getName() + ' 폴더를 쓸 수 있습니다. 이제 [새 버전]으로 다시 배포하세요.');
}

const HEAD = ['id', 'type', 'date', 'dept', 'text', 'time', 'important', 'author', 'updatedAt'];
const TYPES = ['item', 'note', 'notice', 'day'];

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle(SCHOOL_NAME + ' 주간·월간 업무')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);   // 쌤 노트 화면 안(iframe)에서도 열리게
}

/* 쌤 노트(선생님 도구 모음)가 쓰는 통로
   - week   : 첫 화면 "이번 주 업무" (읽기 전용)
   - v*     : 선생님별 보관함. 기기에서 잠근(암호화한) 글자만 받아 보관하고, 이 서버는 내용을 풀 수 없습니다. */
function doPost(e) {
  let out;
  try {
    const req = JSON.parse(e.postData.contents); if (typeof rkGate_ === 'function') rkGate_(req);   // v2.195 교실 기기 열쇠 - RoomKey.gs
    const fn = { roomkey: () => rkIssue_(req), week: () => ({ school: SCHOOL_NAME, items: getRange(req.pw, req.from, req.to) }),
                 vinfo: () => vInfo_(req), vreg: () => vReg_(req), vpull: () => rcFast_(req) || vPull_(req), vpush: () => vFast_(req) || vPush_(req), vwipe: () => vWipe_(req),
                 aiinfo: () => aiInfo_(req), ai: () => aiAsk_(req),
                 liblist: () => libList_(req), libup: () => libUp_(req), libget: () => libGet_(req), libdel: () => libDel_(req),
                 libsearch: () => libSearch_(req), libask: () => libAsk_(req),
                 drlist: () => drList_(req), drsearch: () => drSearch_(req), drget: () => drGet_(req), ext: () => drExt_(req),   // 개편 8단계: 학교 자료실(드라이브)·내선번호 — 드라이브자료실.gs
                 fb: () => fb_(req), talk: () => talkGet_(req), talkadd: () => talkAdd_(req), talkdel: () => talkDel_(req),   // v2.13 쌤비 이야기 — Talk.gs
                 rset: () => rSet_(req), rstat: () => rStat_(req), rdel: () => rDel_(req), rlist: () => rList_(req), ropen: () => rOpen_(req), rreq: () => rReq_(req), rpend: () => rPend_(req), rans: () => rAns_(req), rget: () => rGet_(req),   // v2.10.0 교실 기기 열기   // v2.8.1 쌤 노트 '의견 보내기'
                 gonew: () => gNew_(req), golist: () => gList_(req), godel: () => gDel_(req), go: () => gGo_(req),   // v2.10.2 짧은 주소
                 setver: () => setVer_(req), setget: () => setGet_(req), setput: () => setPut_(req), setwipe: () => setWipe_(req), setadmin: () => setAdmin_(req), setcal: () => setCal_(req),   // v2.40 학교 세팅 공유 — SchoolSet.gs
                 admlogin: () => admLogin_(req), admping: () => admPing_(req), admlist: () => admList_(req), admadd: () => admAdd_(req), admdel: () => admDel_(req), admlog: () => admLogGet_(req),   // v2.52 관리자 — Admin.gs
                pollnew: () => plNew_(req), pollget: () => plGet_(req), pollans: () => plAns_(req), pollres: () => plRes_(req), pollset: () => plSet_(req),   // v2.159 간단 설문 — Poll.gs
                 vote: () => vtRoute_(req),   // v2.176 투표 — Poll.gs
                 assign: () => asRoute_(req),   // v2.177 희망 배정 — Poll.gs
                 lunch: () => lgRoute_(req),   // v2.180 급식 지도 — LunchGate.gs
                 ci: () => ciRoute_(req),   // v2.183 교과 선생님용 학급 정보 — ClassInfo.gs
                 rf: () => rfRoute_(req),   // v2.189 생기부 도우미 구글 설문 — RecForm.gs
                 gnote: () => gnRoute_(req),   // v2.253 학년부 전달 — GradeNote.gs
                  book: () => bkRoute_(req),   // v2.236 상담 예약 — Booking.gs
                 fb2: () => fbSend_(req), fbmine: () => fbMine_(req), fblist: () => fbList_(req), fbset: () => fbSet_(req),   // v2.54 의견함 — Feedback.gs
                 vltver: () => vltVer_(req), vltget: () => vltGet_(req), vltput: () => vltPut_(req), vltwipe: () => vltWipe_(req),   // v2.52 학교 금고 — Admin.gs
                 sblist: () => sbxList_(req), sbput: () => sbxPut_(req), sbnew: () => sbxNew_(req), sbadm: () => sbxAdm_(req), sbget: () => sbxGet_(req), sbedit: () => sbxEdit_(req), sbdel: () => sbxDel_(req),   // v2.75 제출함 — Submit.gs
                 cpput: () => cpPut_(req), cpget: () => cpGet_(req), cpdel: () => cpDel_(req), cplist: () => cpList_(req), cpsetlist: () => cpSetList_(req),   // v2.83 교실 칠판 게시판 — RoomPost.gs
                 rcput: () => rcPut_(req), rcget: () => rcGet_(req), rdev: () => rcDev_(req), rdevs: () => rcDevs_(req), rdevoff: () => rcDevOff_(req),   // v2.84 교실 전체 알림·기기 목록 — RoomCast.gs
                 asknew: () => askNew_(req), askmine: () => askMine_(req), askedit: () => askEdit_(req), askall: () => askAll_(req), askset: () => askSet_(req), askphoto: () => askPhoto_(req), askstaff: () => askStaff_(req), askstaffset: () => askStaffSet_(req),   // v2.86 부탁함 — Ask.gs
                 trinfo: () => trInfo_(req), trsubmit: () => trSubmit_(req), trmine: () => trMine_(req),
                 tradmin: () => trAdmin_(req), trsetup: () => trSetup_(req), trget: () => trGet_(req), trwipe: () => trWipe_(req) }[req.action];
    if (!fn) throw new Error('지원하지 않는 요청');
    out = Object.assign({ ok: true }, fn());
  } catch (err) {
    out = { ok: false, error: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------------- 선생님별 보관함 ---------------- */
const V_USERS = '보관함_선생님', V_DATA = '보관함_자료', V_CHUNK = 45000;
function vSheet_(name, head) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
    sh.getRange('A:Z').setNumberFormat('@');
    sh.setFrozenRows(1);
  }
  return sh;
}
const vUsers_ = () => vSheet_(V_USERS, ['id', 'salt', 'authHash', 'created', 'lastSeen']);
const vData_ = () => vSheet_(V_DATA, ['id', 'key', 'ver', 'part', 'total', 'data']);
function vId_(id) {
  id = String(id || '').trim().toLowerCase();
  if (!/^[a-z0-9_.-]{3,30}$/.test(id)) throw new Error('ID는 영문 소문자·숫자 3~30자로 정해 주세요.');
  return id;
}
function sha256_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8)
    .map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
}
function vFind_(id) {
  const sh = vUsers_(), n = sh.getLastRow() - 1;
  if (n < 1) return null;
  const rows = sh.getRange(2, 1, n, 5).getDisplayValues();
  for (let i = 0; i < rows.length; i++) if (rows[i][0] === id) return { row: i + 2, salt: rows[i][1], authHash: rows[i][2] };
  return null;
}
/* 교사 인증: 기기가 비밀 문구로 만든 인증값의 해시만 비교 (비밀 문구·열쇠는 서버로 오지 않음) */
function vAuth_(req) {
  auth_(req.pw);
  const id = vId_(req.id), cache = CacheService.getScriptCache(), ck = 'vf_' + id;
  if (Number(cache.get(ck) || 0) >= 10) throw new Error('비밀 문구가 여러 번 틀려 10분 동안 잠겼어요.');
  const u = vFind_(id);
  if (!u) throw new Error('VNOUSER');
  if (sha256_(req.auth) !== u.authHash) { cache.put(ck, String(Number(cache.get(ck) || 0) + 1), 600); throw new Error('VAUTH'); }
  vUsers_().getRange(u.row, 5).setValue(new Date().toISOString());
  return id;
}
function vInfo_(req) {
  auth_(req.pw);
  const u = vFind_(vId_(req.id));
  return { exists: !!u, salt: u ? u.salt : '' };
}
function vReg_(req) {
  auth_(req.pw);
  const id = vId_(req.id), lock = LockService.getScriptLock();
  if (!/^[A-Za-z0-9+\/=]{16,64}$/.test(String(req.salt)) || !/^[0-9a-f]{64}$/.test(String(req.auth))) throw new Error('형식 오류');
  lock.waitLock(10000);
  try {
    if (vFind_(id)) throw new Error('이미 있는 ID예요. 다른 ID를 쓰거나, 이 ID의 비밀 문구로 연결해 주세요.');
    const now = new Date().toISOString();
    vUsers_().appendRow([id, String(req.salt), sha256_(req.auth), now, now]);
    return {};
  } finally { lock.releaseLock(); }
}
function vPull_(req) {
  const id = vAuth_(req), since = req.since || {};
  const sh = vData_(), n = sh.getLastRow() - 1, parts = {};
  if (n > 0) sh.getRange(2, 1, n, 6).getDisplayValues().forEach(r => {
    if (r[0] !== id) return;
    if (req.keys && req.keys.indexOf(r[1]) < 0) return;
    if (Number(r[2]) <= Number(since[r[1]] || 0)) return;
    const k = r[1] + '|' + r[2];
    (parts[k] = parts[k] || { key: r[1], ver: Number(r[2]), total: Number(r[4]), chunks: [] }).chunks[Number(r[3])] = r[5];
  });
  const items = Object.keys(parts).map(k => parts[k]).filter(p => p.chunks.filter(x => x !== undefined).length === p.total)
    .map(p => ({ key: p.key, ver: p.ver, data: p.chunks.join('') }));
  return { items: items, now: Date.now() };
}
function vPush_(req) {
  const id = vAuth_(req), items = (req.items || []).slice(0, 40), lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = vData_(), n = sh.getLastRow() - 1;
    const old = n > 0 ? sh.getRange(2, 1, n, 6).getDisplayValues() : [];
    const cur = {};
    old.forEach(r => { if (r[0] === id) cur[r[1]] = Math.max(cur[r[1]] || 0, Number(r[2])); });
    const res = {}, drop = {};
    const add = [];
    items.forEach(it => {
      const key = String(it.key || ''), ver = Number(it.ver) || Date.now(), data = String(it.data || '');
      if (!/^tt_[a-z0-9_]{1,40}$/.test(key) || data.length > 4000000) return;
      if ((cur[key] || 0) >= ver) { res[key] = { ok: false, server: cur[key] }; return; }      // 서버 것이 더 새것
      drop[key] = true; cur[key] = ver; res[key] = { ok: true, ver: ver };
      const total = Math.max(1, Math.ceil(data.length / V_CHUNK));
      for (let i = 0; i < total; i++) add.push([id, key, String(ver), String(i), String(total), data.slice(i * V_CHUNK, (i + 1) * V_CHUNK)]);
    });
    const keep = old.filter(r => !(r[0] === id && drop[r[1]])).map(r => r.map(v => /^[=+\-@]/.test(v) ? "'" + v : v));
    const all = keep.concat(add);
    if (n > 0) sh.getRange(2, 1, n, 6).clearContent();
    if (all.length) sh.getRange(2, 1, all.length, 6).setValues(all);
    return { results: res };
  } finally { lock.releaseLock(); }
}
function vWipe_(req) {
  const id = vAuth_(req), lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = vData_(), n = sh.getLastRow() - 1;
    const keep = n > 0 ? sh.getRange(2, 1, n, 6).getDisplayValues().filter(r => r[0] !== id).map(r => r.map(v => /^[=+\-@]/.test(v) ? "'" + v : v)) : [];
    if (n > 0) sh.getRange(2, 1, n, 6).clearContent();
    if (keep.length) sh.getRange(2, 1, keep.length, 6).setValues(keep);
    const u = vFind_(id); if (u) vUsers_().deleteRow(u.row);
    return {};
  } finally { lock.releaseLock(); }
}

/* 비밀번호 확인 (틀린 시도가 10분 안에 30회를 넘으면 잠시 막음) */
function auth_(pw) {
  const cache = CacheService.getScriptCache();
  const fail = Number(cache.get('fail') || 0);
  if (fail >= 30) throw new Error('로그인 시도가 너무 많아요. 10분 뒤에 다시 시도해 주세요.');
  if (!PASSWORD) throw new Error('업무판 담당자가 아직 비밀번호를 정하지 않았어요 (Apps Script → 프로젝트 설정 → 스크립트 속성 PASSWORD)');
  if (String(pw) !== PASSWORD) {
    cache.put('fail', String(fail + 1), 600);
    throw new Error('AUTH');
  }
}

function sheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.getRange('A:I').setNumberFormat('@');           // 날짜·시간이 자동 변환되지 않도록 텍스트 형식
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function login(pw) {
  auth_(pw);
  sheet_();
  return { school: SCHOOL_NAME };
}

function getRange(pw, from, to) {
  auth_(pw);
  const sh = sheet_();
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, HEAD.length).getDisplayValues()
    .filter(r => r[0] && r[2] >= from && r[2] <= to)
    .map(r => { const o = {}; HEAD.forEach((h, i) => o[h] = r[i]); return o; });
}

function clean_(it) {
  const s = (v, max) => {
    let t = String(v == null ? '' : v).slice(0, max);
    if (/^[=+\-@]/.test(t)) t = "'" + t;                // 수식으로 해석되지 않도록
    return t;
  };
  if (TYPES.indexOf(it.type) < 0) throw new Error('잘못된 형식');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(it.date)) throw new Error('날짜 형식 오류');
  return {
    id: it.id ? String(it.id).slice(0, 40)
              : 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    type: it.type,
    date: it.date,
    dept: s(it.dept, 30),
    text: s(it.text, 500),
    time: s(it.time, 20),
    important: it.important === '1' ? '1' : '',
    author: s(it.author, 20),
    updatedAt: new Date().toISOString()
  };
}

function saveItems(pw, arr) {
  auth_(pw);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = sheet_();
    const n = sh.getLastRow() - 1;
    const ids = n > 0 ? sh.getRange(2, 1, n, 1).getDisplayValues().map(r => r[0]) : [];
    arr.forEach(raw => {
      const it = clean_(raw);
      const row = HEAD.map(h => it[h]);
      const idx = raw.id ? ids.indexOf(String(raw.id)) : -1;
      if (idx >= 0) sh.getRange(idx + 2, 1, 1, HEAD.length).setValues([row]);
      else { sh.appendRow(row); ids.push(it.id); }
    });
    return true;
  } finally {
    lock.releaseLock();
  }
}

/* 로그인 화면에 학교 이름을 보여 주기 위한 것 (비밀번호 없이 학교 이름만 알려 줌) */
function schoolName() {
  return SCHOOL_NAME;
}

/* 엑셀 올리기: 기간(from~to) 안의 지정한 종류(types)를 지우고 새 내용으로 바꿈 */
function replaceRange(pw, from, to, types, arr) {
  auth_(pw);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) throw new Error('날짜 형식 오류');
  types = (types || []).filter(t => TYPES.indexOf(t) >= 0);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_();
    const n = sh.getLastRow() - 1;
    const old = n > 0 ? sh.getRange(2, 1, n, HEAD.length).getDisplayValues() : [];
    const keep = old.filter(r => r[0] && !(types.indexOf(r[1]) >= 0 && r[2] >= from && r[2] <= to))
                    .map(r => r.map(v => /^[=+\-@]/.test(v) ? "'" + v : v));   // 다시 쓸 때도 수식으로 바뀌지 않게
    const add = (arr || []).slice(0, 3000).map(clean_).map(it => HEAD.map(h => it[h]));
    const all = keep.concat(add);
    if (n > 0) sh.getRange(2, 1, n, HEAD.length).clearContent();
    if (all.length) sh.getRange(2, 1, all.length, HEAD.length).setValues(all);
    return { deleted: old.length - keep.length, added: add.length };
  } finally {
    lock.releaseLock();
  }
}

function deleteItem(pw, id) {
  auth_(pw);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = sheet_();
    const n = sh.getLastRow() - 1;
    if (n < 1) return true;
    const ids = sh.getRange(2, 1, n, 1).getDisplayValues().map(r => r[0]);
    const idx = ids.indexOf(String(id));
    if (idx >= 0) sh.deleteRow(idx + 2);
    return true;
  } finally {
    lock.releaseLock();
  }
}


/* ---------------- 💬 의견 보내기 (쌤 노트 ⋯ → 의견 보내기) ----------------
   시트 '의견'에 한 줄씩: 시각 · 쌤 노트 버전 · 보고 있던 화면 · 이름(선택) · 내용. 10분에 60건이 넘으면 잠시 막음. */
function fb_(req) {
  auth_(req.pw);
  const t = String(req.text || '').trim(); if (t.length < 2) throw new Error('내용이 비었습니다');
  const cache = CacheService.getScriptCache(), n = Number(cache.get('fb_n') || 0);
  if (n >= 60) throw new Error('잠시 뒤에 다시 보내 주세요');
  cache.put('fb_n', String(n + 1), 600);
  const sh = vSheet_('의견', ['시각', '버전', '화면', '이름', '내용', '처리']);
  sh.appendRow([Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'), txt_(req.ver, 12), txt_(req.page, 30), txt_(req.name, 20), txt_(t, 1000), '']);
  return {};
}


/* ---------------- 🤖 바로 묻기 (AI) ----------------
   쌤 노트가 학생 이름·연락처를 가린 요청문만 보냅니다. 내용은 시트에 남기지 않습니다(하루 요청 수만 셈). */
function aiConf_() {
  const p = PropertiesService.getScriptProperties();
  return { provider: String(p.getProperty('AI_PROVIDER') || 'anthropic').toLowerCase(), key: p.getProperty('AI_KEY') || '',
           model: p.getProperty('AI_MODEL') || '', limit: Number(p.getProperty('AI_DAILY_LIMIT') || 200) };
}
function aiCountKey_() { return 'ai_n_' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd'); }
function aiLeft_(c) { const n = Number(PropertiesService.getScriptProperties().getProperty(aiCountKey_()) || 0); return Math.max(0, c.limit - n); }
function aiInfo_(req) {
  auth_(req.pw);
  const c = aiConf_(), on = !!c.key && (c.provider === 'anthropic' || (c.provider === 'gemini' && !!c.model));
  return { enabled: on, provider: on ? c.provider : '', left: on ? aiLeft_(c) : 0 };
}
function aiAsk_(req) {
  auth_(req.pw);
  const c = aiConf_();
  if (!c.key) throw new Error('업무판에 AI 키가 없습니다');
  const prompt = String(req.prompt || '').slice(0, 12000);
  if (!prompt.trim()) throw new Error('요청문이 비었습니다');
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  const props = PropertiesService.getScriptProperties(), k = aiCountKey_(), n = Number(props.getProperty(k) || 0);
  if (n >= c.limit) { lock.releaseLock(); throw new Error('오늘 요청 한도(' + c.limit + '번)를 다 썼습니다'); }
  props.setProperty(k, String(n + 1)); lock.releaseLock();
  let text = '';
  if (c.provider === 'gemini') {
    if (!c.model) throw new Error('AI_MODEL(제미나이 모델 이름)을 스크립트 속성에 넣어 주세요');
    const r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(c.model) + ':generateContent?key=' + encodeURIComponent(c.key),
      { method: 'post', contentType: 'application/json', muteHttpExceptions: true, payload: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }] }) });
    const j = JSON.parse(r.getContentText() || '{}');
    if (r.getResponseCode() !== 200) throw new Error('AI 오류: ' + ((j.error && j.error.message) || r.getResponseCode()));
    text = ((((j.candidates || [])[0] || {}).content || {}).parts || []).map(function (x) { return x.text || ''; }).join('');
  } else {
    const r = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'x-api-key': c.key, 'anthropic-version': '2023-06-01' },
      payload: JSON.stringify({ model: c.model || 'claude-haiku-5-5', max_tokens: 3000, messages: [{ role: 'user', content: prompt }] }) });
    const j = JSON.parse(r.getContentText() || '{}');
    if (r.getResponseCode() !== 200) throw new Error('AI 오류: ' + ((j.error && j.error.message) || r.getResponseCode()));
    text = (j.content || []).filter(function (x) { return x.type === 'text'; }).map(function (x) { return x.text; }).join('');
  }
  return { text: text, left: aiLeft_(c) };
}


/* ---------------- 🔎 학교 자료실 ----------------
   구성원 누구나(공용 비밀번호) 올리고 내려받습니다. 파일은 드라이브 폴더, 목록·쪽별 글자(검색용)는 시트에.
   지우기: 올린 사람(올릴 때 받은 표의 해시가 맞을 때) 또는 관리자(LIB_ADMIN). 개인정보 자료는 올리지 않습니다. */
const LIB_FOLDER = '쌤노트_학교자료실', LIB_LIST = '자료실_목록', LIB_IDX = '자료실_색인', LIB_MAX = 20 * 1024 * 1024;
const LIB_HEAD = ['id', 'fileId', 'name', 'title', 'cat', 'desc', 'by', 'tokHash', 'size', 'mime', 'at', 'latest', 'pages'];
function txt_(v, max) { let t = String(v == null ? '' : v).slice(0, max); if (/^[=+\-@]/.test(t)) t = "'" + t; return t; }
function libFolder_() { const it = DriveApp.getFoldersByName(LIB_FOLDER); return it.hasNext() ? it.next() : DriveApp.createFolder(LIB_FOLDER); }
function libRows_() { const sh = vSheet_(LIB_LIST, LIB_HEAD); const v = sh.getDataRange().getValues(); v.shift(); return { sh: sh, rows: v }; }
function libItem_(r) { return { id: String(r[0]), name: String(r[2]), title: String(r[3]), cat: String(r[4]), desc: String(r[5]), by: String(r[6]), size: Number(r[8]) || 0, mime: String(r[9]), at: r[10] instanceof Date ? Utilities.formatDate(r[10], 'Asia/Seoul', 'yyyy-MM-dd') : String(r[10]), latest: String(r[11]) !== '0', pages: Number(r[12]) || 0 }; }
function libList_(req) {
  auth_(req.pw);
  return { items: libRows_().rows.filter(function (r) { return r[0]; }).map(libItem_), admin: !!PropertiesService.getScriptProperties().getProperty('LIB_ADMIN') };
}
function libUp_(req) {
  auth_(req.pw);
  const bytes = Utilities.base64Decode(String(req.data || ''));
  if (!bytes.length) throw new Error('파일이 비었습니다');
  if (bytes.length > LIB_MAX) throw new Error('20MB보다 큰 파일은 올릴 수 없습니다');
  if (!req.tok || String(req.tok).length < 16) throw new Error('잘못된 요청');
  const name = String(req.name || '자료').replace(/[\\/:*?"<>|]/g, '_').slice(0, 120);
  const file = libFolder_().createFile(Utilities.newBlob(bytes, String(req.mime || 'application/octet-stream'), name));
  const id = Utilities.getUuid().replace(/-/g, '').slice(0, 12);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const L = libRows_();
    if (req.replace) L.rows.forEach(function (r, i) { if (String(r[0]) === String(req.replace)) L.sh.getRange(i + 2, 12).setValue('0'); });   // 이전 판은 보관으로
    const pages = (Array.isArray(req.pages) ? req.pages : []).slice(0, 3000);
    L.sh.appendRow([id, file.getId(), txt_(name, 120), txt_(req.title || name, 80), txt_(req.cat || '기타', 20), txt_(req.desc, 200), txt_(req.by, 30), sha256_(req.tok),
      String(bytes.length), txt_(req.mime, 80), Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'), '1', String(pages.length)]);
    if (pages.length) {
      const ix = vSheet_(LIB_IDX, ['id', 'page', 'text']);
      const rows = pages.map(function (p) { return [id, String(p.p == null ? '' : p.p), txt_(String(p.t || '').replace(/\s+/g, ' '), 45000)]; });
      ix.getRange(ix.getLastRow() + 1, 1, rows.length, 3).setValues(rows);
    }
  } finally { lock.releaseLock(); }
  return { id: id };
}
function libFind_(id) { const L = libRows_(); for (let i = 0; i < L.rows.length; i++) if (String(L.rows[i][0]) === String(id)) return { sh: L.sh, row: L.rows[i], at: i + 2 }; throw new Error('자료를 찾지 못했습니다'); }
function libGet_(req) {
  auth_(req.pw);
  const f = libFind_(req.id), file = DriveApp.getFileById(String(f.row[1]));
  return { name: String(f.row[2]), mime: String(f.row[9]) || file.getMimeType(), data: Utilities.base64Encode(file.getBlob().getBytes()) };
}
function libDel_(req) {
  auth_(req.pw);
  const f = libFind_(req.id), admin = PropertiesService.getScriptProperties().getProperty('LIB_ADMIN');
  const mine = req.tok && sha256_(req.tok) === String(f.row[7]); let who = null;   // v2.131.2: 관리자 표(atok)도 받고 지운 기록을 남김(담당자는 본인 것만 = 열쇠)
  if (!mine) { if (!(req.atok || req.admin)) throw new Error('지울 수 없습니다 (올린 사람 또는 최고 관리자만)'); who = admNeed_({ pw: req.pw, tok: req.atok, admin: req.admin }, true); }
  try { DriveApp.getFileById(String(f.row[1])).setTrashed(true); } catch (e) {}
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    f.sh.deleteRow(f.at);
    const ix = vSheet_(LIB_IDX, ['id', 'page', 'text']), n = ix.getLastRow() - 1;
    if (n > 0) {
      const v = ix.getRange(2, 1, n, 3).getValues(), keep = v.filter(function (r) { return String(r[0]) !== String(req.id); });
      if (keep.length !== v.length) { ix.getRange(2, 1, n, 3).clearContent(); if (keep.length) ix.getRange(2, 1, keep.length, 3).setValues(keep); }
    }
  } finally { lock.releaseLock(); }
  if (who) { try { admLog_(who, '자료실 자료 지움: ' + String(f.row[2]).slice(0, 60)); } catch (e) {} }
  return {};
}
/* 검색: 찾을 말을 띄어쓰기로 나눠 모두 들어 있는 쪽을 찾고, 앞뒤 글자를 잘라 보여 줌. 내용이 없는 자료는 이름·설명으로 */
function libSearch_(req) {
  auth_(req.pw);
  const terms = String(req.q || '').toLowerCase().split(/\s+/).filter(function (t) { return t.length >= 1; }).slice(0, 6);
  if (!terms.length) return { hits: [] };
  const wide = req.wide ? 700 : 70, meta = {};
  libRows_().rows.forEach(function (r) { if (r[0]) meta[String(r[0])] = libItem_(r); });
  const hits = [];
  const ix = vSheet_(LIB_IDX, ['id', 'page', 'text']), n = ix.getLastRow() - 1;
  if (n > 0) ix.getRange(2, 1, n, 3).getValues().forEach(function (r) {
    const m = meta[String(r[0])]; if (!m) return;
    const t = String(r[2]), lo = t.toLowerCase();
    if (!terms.every(function (q) { return lo.indexOf(q) >= 0; })) return;
    let score = 0; terms.forEach(function (q) { let i = -1; while ((i = lo.indexOf(q, i + 1)) >= 0 && score < 99) score++; });
    const at = lo.indexOf(terms[0]), a = Math.max(0, at - wide), b = Math.min(t.length, at + terms[0].length + wide);
    hits.push({ id: m.id, title: m.title, cat: m.cat, latest: m.latest, page: String(r[1]), score: score, snip: (a > 0 ? '…' : '') + t.slice(a, b) + (b < t.length ? '…' : '') });
  });
  Object.keys(meta).forEach(function (k) {
    const m = meta[k], s = (m.title + ' ' + m.desc + ' ' + m.name).toLowerCase();
    if (terms.every(function (q) { return s.indexOf(q) >= 0; }) && !hits.some(function (h) { return h.id === k; })) hits.push({ id: k, title: m.title, cat: m.cat, latest: m.latest, page: '', score: 1, snip: m.desc || '(자료 이름에서 찾음)' });
  });
  hits.sort(function (x, y) { return (y.latest - x.latest) || (y.score - x.score); });
  return { hits: hits.slice(0, req.wide ? 6 : 60) };
}
/* 물어보기: 찾은 쪽만 근거로 AI가 답하고 [자료 이름 n쪽]을 붙임 (AI 키가 있을 때) */
function libAsk_(req) {
  let found = libSearch_({ pw: req.pw, q: req.q, wide: true }).hits.filter(function (h) { return h.page; });
  if (!found.length) {  // 모든 말이 함께 든 쪽이 없으면 낱말마다 찾아 합칩니다
    const seen = {};
    String(req.q || '').split(/\s+/).filter(function (t) { return t.length >= 2; }).forEach(function (t) {
      libSearch_({ pw: req.pw, q: t, wide: true }).hits.forEach(function (h) { const k = h.id + '|' + h.page; if (h.page && !seen[k] && found.length < 6) { seen[k] = 1; found.push(h); } });
    });
  }
  if (!found.length) return { text: '자료실에서 관련 내용을 찾지 못했습니다. 다른 말로 찾아보세요.', hits: [] };
  const ctx = found.map(function (h, i) { return '[근거 ' + (i + 1) + '] ' + h.title + ' ' + (/^\d+$/.test(String(h.page)) ? h.page + '쪽' : h.page) + '\n' + h.snip; }).join('\n\n');
  const prompt = '학교 자료실에서 찾은 아래 근거만 사용해 선생님의 질문에 한국어로 짧고 분명하게 답하세요. 문장 끝마다 [자료 이름 n쪽] 또는 [자료 이름 부분 n]처럼 출처를 붙이고, 근거에 없는 내용은 "자료에서 확인되지 않음"이라고 하세요.\n\n질문: ' + String(req.question || req.q).slice(0, 300) + '\n\n' + ctx;
  const r = aiAsk_({ pw: req.pw, prompt: prompt });
  return { text: r.text, left: r.left, hits: found };
}


/* ===================== 📜 의무연수 취합 =====================
   교직원이 꾸러미 이수증(파일) 또는 이수번호를 한 번 내면, 연수 담당자들이 한 번에 모두 가져갑니다.
   · 시트 "의무연수_설정" A1: {year, courses:[{name, owner}], staff:[{id, name, dept}]}
   · 시트 "의무연수_제출": staffId · 이름 · 부서 · 이수번호 · fileId · 파일 이름 · 형식 · 제출 시각 · 표 해시
   · 파일: 드라이브 비공개 폴더 "쌤노트_의무연수"(자료실과 따로, 검색 안 됨)
   · 담당자 비밀번호: 스크립트 속성 TRAIN_ADMIN (없으면 LIB_ADMIN). 일반 교직원은 자기 제출만 확인합니다. */
const TR_FOLDER = '쌤노트_의무연수', TR_CONF = '의무연수_설정', TR_SUB = '의무연수_제출', TR_MAX = 10 * 1024 * 1024;
const TR_HEAD = ['staffId', 'name', 'dept', 'num', 'fileId', 'fileName', 'mime', 'at', 'tokHash'];
function trFolder_() { const it = DriveApp.getFoldersByName(TR_FOLDER); return it.hasNext() ? it.next() : DriveApp.createFolder(TR_FOLDER); }
function trConf_() { const sh = vSheet_(TR_CONF, ['설정(JSON)']); const v = String(sh.getRange(2, 1).getValue() || ''); try { return v ? JSON.parse(v) : { year: '', courses: [], staff: [] }; } catch (e) { return { year: '', courses: [], staff: [] }; } }
function trAdminOk_(req) {
  auth_(req.pw);
  const P = PropertiesService.getScriptProperties(), a = P.getProperty('TRAIN_ADMIN') || P.getProperty('LIB_ADMIN');
  if (!a) throw new Error('담당자 비밀번호가 없습니다 (앱스 스크립트 → 프로젝트 설정 → 스크립트 속성 TRAIN_ADMIN)');
  if (String(req.admin || '') !== a) throw new Error('담당자 비밀번호가 맞지 않습니다');
}
function trRows_() { const sh = vSheet_(TR_SUB, TR_HEAD); const v = sh.getDataRange().getValues(); v.shift(); return { sh: sh, rows: v }; }
function trInfo_(req) {
  auth_(req.pw); const c = trConf_();
  return { year: c.year, courses: c.courses || [], staff: (c.staff || []).map(function (s) { return { id: s.id, name: s.name, dept: s.dept }; }) };
}
function trSubmit_(req) {
  auth_(req.pw);
  const c = trConf_(), st = (c.staff || []).filter(function (s) { return s.id === String(req.staffId); })[0];
  if (!st) throw new Error('교직원 명단에 없는 이름입니다');
  let num = txt_(String(req.num || '').trim(), 60);
  if (!num && !req.data) throw new Error('이수증 파일이나 이수번호 중 하나는 내 주세요');
  if (!req.tok || String(req.tok).length < 16) throw new Error('잘못된 요청');
  let fileId = '', fileName = '', mime = '';
  if (req.data) {
    const bytes = Utilities.base64Decode(String(req.data));
    if (bytes.length > TR_MAX) throw new Error('10MB보다 큰 파일은 올릴 수 없습니다');
    mime = String(req.mime || 'application/octet-stream').slice(0, 100);
    const ext = (String(req.fileName || '').match(/\.(\w{1,5})$/) || [])[1] || 'pdf';
    fileName = txt_((c.year || '') + '_' + st.dept + '_' + st.name + '.' + ext.toLowerCase(), 120).replace(/[\\/:*?"<>|]/g, '');
    fileId = trFolder_().createFile(Utilities.newBlob(bytes, mime, fileName)).getId();
  }
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const R = trRows_();
    for (let i = R.rows.length - 1; i >= 0; i--) if (String(R.rows[i][0]) === st.id) {
      if (!num && R.rows[i][3]) num = String(R.rows[i][3]);  // 파일만 다시 낼 때 번호는 그대로
      if (!fileId && R.rows[i][4]) { fileId = String(R.rows[i][4]); fileName = String(R.rows[i][5]); mime = String(R.rows[i][6]); }  // 번호만 고칠 때 파일은 그대로
      else if (R.rows[i][4]) { try { DriveApp.getFileById(String(R.rows[i][4])).setTrashed(true); } catch (e) {} }
      R.sh.deleteRow(i + 2);
    }
    R.sh.appendRow([st.id, txt_(st.name, 30), txt_(st.dept, 30), num, fileId, fileName, mime, Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'), sha256_(req.tok)]);
  } finally { lock.releaseLock(); }
  return { at: Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm') };
}
function trMine_(req) {
  auth_(req.pw);
  const r = trRows_().rows.filter(function (x) { return String(x[0]) === String(req.staffId) && String(x[8]) === sha256_(String(req.tok || '')); })[0];
  return r ? { done: true, num: String(r[3]), fileName: String(r[5]), at: String(r[7]) } : { done: false };
}
function trAdmin_(req) {
  trAdminOk_(req);
  return { conf: trConf_(), subs: trRows_().rows.filter(function (r) { return r[0]; }).map(function (r) { return { staffId: String(r[0]), num: String(r[3]), file: !!r[4], fileName: String(r[5]), at: String(r[7]) }; }) };
}
function trSetup_(req) {
  trAdminOk_(req);
  const t = function (v, n) { return String(v == null ? '' : v).slice(0, n); };  // JSON 한 칸에 담으므로 수식 처리 불필요
  const c = { year: t(req.year, 10), courses: (req.courses || []).slice(0, 30).map(function (x) { return { name: t(x.name, 40), owner: t(x.owner, 40) }; }),
    staff: (req.staff || []).slice(0, 400).map(function (x) { return { id: t(x.id, 80), name: t(x.name, 30), dept: t(x.dept, 30) }; }) };
  vSheet_(TR_CONF, ['설정(JSON)']).getRange(2, 1).setValue(JSON.stringify(c));
  return {};
}
function trGet_(req) {
  trAdminOk_(req);
  const r = trRows_().rows.filter(function (x) { return String(x[0]) === String(req.staffId) && x[4]; })[0];
  if (!r) throw new Error('이수증 파일이 없습니다');
  const f = DriveApp.getFileById(String(r[4]));
  return { name: String(r[5]), mime: String(r[6]) || f.getMimeType(), data: Utilities.base64Encode(f.getBlob().getBytes()) };
}
function trWipe_(req) {
  trAdminOk_(req);
  const R = trRows_();
  R.rows.forEach(function (r) { if (r[4]) { try { DriveApp.getFileById(String(r[4])).setTrashed(true); } catch (e) {} } });
  if (R.rows.length) R.sh.deleteRows(2, R.rows.length);
  return { removed: R.rows.length };
}

/* ---------------- 교실 기기(전자칠판) 열기 — v2.10.0 ----------------
   선생님이 '나만 쓰는 기기'에서 이름과 숫자 6자리를 정하면, 그 기기가 보관함 열쇠를 잠근 봉투(env)를 만들어 여기에 맡깁니다.
   · 봉투 열쇠 = 숫자 6자리에서 만든 값 + 이 서버가 갖는 임의 값(s). 둘 다 있어야 열림 → 서버만으로도, 번호만으로도 못 엶
   · 번호 확인값은 해시로만 보관. 5번 틀리면 잠기고, 그 선생님이 자기 기기에서 번호를 다시 정해야 풀림
   · 휴대폰으로 열기: 칠판이 요청(일회용 공개키)을 올리면 선생님 휴대폰이 그 공개키로만 풀 수 있게 봉투를 보내 줌(3분 뒤 사라짐) */
const R_SHEET = '교실열기', R_HEAD = ['h', 'id', 'name', 'salt', 'vHash', 's', 'env', 'fails', 'locked', 'updated'], R_MAXFAIL = 5;
function rRows_() { const sh = vSheet_(R_SHEET, R_HEAD), n = sh.getLastRow() - 1; return { sh: sh, rows: n > 0 ? sh.getRange(2, 1, n, R_HEAD.length).getDisplayValues() : [] }; }
function rFindBy_(col, v) { const R = rRows_(); for (let i = 0; i < R.rows.length; i++) if (R.rows[i][col] === v) return { sh: R.sh, r: R.rows[i], at: i + 2 }; return null; }
function rHex_(n) { let s = ''; while (s.length < n) s += Utilities.getUuid().replace(/-/g, ''); return s.slice(0, n); }
function rSet_(req) {
  const id = vAuth_(req), lock = LockService.getScriptLock();
  const name = String(req.name || '').replace(/[\u0000-\u001f<>"'`=+@]/g, '').trim().slice(0, 20);
  if (!name) throw new Error('이름을 넣어 주세요.');
  if (!/^[A-Za-z0-9+\/=]{16,64}$/.test(String(req.salt)) || !/^[0-9a-f]{64}$/.test(String(req.v)) || !/^[A-Za-z0-9+\/=]{40,64}$/.test(String(req.s)) || !/^v1\.[A-Za-z0-9+\/=]+\.[A-Za-z0-9+\/=]+$/.test(String(req.env)) || String(req.env).length > 4000) throw new Error('형식 오류');
  lock.waitLock(10000);
  try {
    const f = rFindBy_(1, id), now = new Date().toISOString();
    const row = [f ? f.r[0] : rHex_(16), id, name, String(req.salt), sha256_(req.v), String(req.s), String(req.env), '0', '', now];
    if (f) f.sh.getRange(f.at, 1, 1, row.length).setValues([row]); else vSheet_(R_SHEET, R_HEAD).appendRow(row);
    return { name: name };
  } finally { lock.releaseLock(); }
}
function rStat_(req) {
  const id = vAuth_(req), f = rFindBy_(1, id);
  return f ? { set: true, name: f.r[2], locked: f.r[8] === '1', fails: Number(f.r[7]) || 0 } : { set: false };
}
function rDel_(req) {
  const id = vAuth_(req), lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { const f = rFindBy_(1, id); if (f) f.sh.deleteRow(f.at); return {}; } finally { lock.releaseLock(); }
}
function rList_(req) {
  auth_(req.pw);
  const items = rRows_().rows.filter(r => r[0] && r[2]).map(r => ({ h: r[0], name: r[2], salt: r[3], locked: r[8] === '1' }))
    .sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  return { school: SCHOOL_NAME, items: items };
}
function rOpen_(req) {
  auth_(req.pw);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const f = rFindBy_(0, String(req.h || ''));
    if (!f) throw new Error('RNOUSER');
    if (f.r[8] === '1') throw new Error('RLOCKED');
    if (req.salt && String(req.salt) !== f.r[3]) return { stale: true, salt: f.r[3] };   // 번호를 새로 정한 뒤 칠판 목록이 옛것일 때(틀린 횟수에 넣지 않음)
    if (!/^[0-9a-f]{64}$/.test(String(req.v)) || sha256_(req.v) !== f.r[4]) {
      const n = (Number(f.r[7]) || 0) + 1;
      f.sh.getRange(f.at, 8, 1, 2).setValues([[String(n), n >= R_MAXFAIL ? '1' : '']]);
      throw new Error(n >= R_MAXFAIL ? 'RLOCKED' : 'RPIN:' + (R_MAXFAIL - n));
    }
    if (f.r[7] !== '0') f.sh.getRange(f.at, 8).setValue('0');
    return { s: f.r[5], env: f.r[6], name: f.r[2] };
  } finally { lock.releaseLock(); }
}
function rReq_(req) {
  auth_(req.pw);
  const f = rFindBy_(0, String(req.h || '')); if (!f) throw new Error('RNOUSER');
  const r = String(req.r || ''), pub = String(req.pub || '');
  if (!/^[0-9a-f]{32}$/.test(r) || !/^[A-Za-z0-9+\/=]{80,100}$/.test(pub)) throw new Error('형식 오류');
  const c = CacheService.getScriptCache(), k = 'rq_' + f.r[0];
  const list = JSON.parse(c.get(k) || '[]').filter(x => Date.now() - x.t < 180000).slice(-4);
  list.push({ r: r, pub: pub, room: String(req.room || '').replace(/[<>]/g, '').slice(0, 30), t: Date.now() });
  c.put(k, JSON.stringify(list), 180);
  return {};
}
function rPend_(req) {
  const id = vAuth_(req), f = rFindBy_(1, id); if (!f) return { items: [] };
  const c = CacheService.getScriptCache();
  return { items: JSON.parse(c.get('rq_' + f.r[0]) || '[]').filter(x => Date.now() - x.t < 180000 && !c.get('ra_' + x.r)) };
}
function rAns_(req) {
  const id = vAuth_(req), f = rFindBy_(1, id); if (!f) throw new Error('RNOUSER');
  const c = CacheService.getScriptCache(), k = 'rq_' + f.r[0], r = String(req.r || '');
  const list = JSON.parse(c.get(k) || '[]');
  if (!list.some(x => x.r === r)) throw new Error('요청 시간이 지났어요. 칠판에서 다시 눌러 주세요.');
  if (req.no) { c.put('ra_' + r, JSON.stringify({ no: true }), 180); }
  else {
    if (!/^[A-Za-z0-9+\/=]{80,100}$/.test(String(req.pub)) || !/^v1\.[A-Za-z0-9+\/=]+\.[A-Za-z0-9+\/=]+$/.test(String(req.env)) || String(req.env).length > 4000) throw new Error('형식 오류');
    c.put('ra_' + r, JSON.stringify({ pub: String(req.pub), env: String(req.env), name: f.r[2] }), 180);
  }
  c.put(k, JSON.stringify(list.filter(x => x.r !== r)), 180);
  return {};
}
function rGet_(req) {
  auth_(req.pw);
  const c = CacheService.getScriptCache(), r = String(req.r || '');
  if (!/^[0-9a-f]{32}$/.test(r)) throw new Error('형식 오류');
  const a = c.get('ra_' + r); if (!a) return { wait: true };
  c.remove('ra_' + r);
  return JSON.parse(a);
}

/* ---------------- 짧은 주소 — v2.10.2 ----------------
   만들기·목록은 학교 비밀번호가 있어야 하고, 열기(go)는 비밀번호 없이 짧은 이름으로 원래 주소만 돌려줍니다.
   지우기: 만든 기기의 표(tok) 또는 자료실 관리자 비밀번호(LIB_ADMIN). 시트 '짧은주소' */
const G_SHEET = '짧은주소', G_HEAD = ['code', 'url', 'title', 'by', 'tokHash', 'created', 'hits'];
function gRows_() { const sh = vSheet_(G_SHEET, G_HEAD), n = sh.getLastRow() - 1; return { sh: sh, rows: n > 0 ? sh.getRange(2, 1, n, G_HEAD.length).getDisplayValues() : [] }; }
function gKey_(c) { return String(c || '').trim().toLowerCase(); }
function gFind_(code) { const R = gRows_(), k = gKey_(code); for (let i = 0; i < R.rows.length; i++) if (gKey_(R.rows[i][0]) === k) return { sh: R.sh, r: R.rows[i], at: i + 2 }; return null; }
function gNew_(req) {
  auth_(req.pw);
  const url = String(req.url || '').trim();
  if (!/^https?:\/\/[^\s<>"']{3,2000}$/i.test(url)) throw new Error('http:// 또는 https:// 로 시작하는 주소를 넣어 주세요.');
  let code = String(req.code || '').trim();
  if (code && !/^[0-9A-Za-z가-힣_-]{2,24}$/.test(code)) throw new Error('짧은 이름은 한글·영문·숫자·-·_ 2~24자로 정해 주세요.');
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    if (code) { if (gFind_(code)) throw new Error('이미 있는 이름이에요. 다른 이름을 정해 주세요.'); }
    else { const A = 'abcdefghjkmnpqrstuvwxyz23456789'; do { code = ''; for (let i = 0; i < 4; i++) code += A.charAt(Math.floor(Math.random() * A.length)); } while (gFind_(code)); }
    const tok = rHex_(32);
    vSheet_(G_SHEET, G_HEAD).appendRow([code, url, txt_(req.title, 40), txt_(req.by, 20), sha256_(tok), new Date().toISOString(), '0']);
    return { code: code, tok: tok };
  } finally { lock.releaseLock(); }
}
function gList_(req) {
  auth_(req.pw);
  return { items: gRows_().rows.filter(r => r[0]).map(r => ({ code: r[0], url: r[1], title: r[2], by: r[3], at: String(r[5]).slice(0, 10), hits: Number(r[6]) || 0 })).reverse(), admin: !!PROPS_.getProperty('LIB_ADMIN') };
}
function gDel_(req) {
  auth_(req.pw);
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const f = gFind_(req.code); if (!f) return {};
    const adm = String(PROPS_.getProperty('LIB_ADMIN') || '');
    let who = null;   // v2.131.2: 최고 관리자 표(atok)도 받고 지운 기록을 남김
    if (!(req.tok && sha256_(req.tok) === f.r[4])) { if (!(req.atok || req.admin)) throw new Error('만든 기기에서만 지울 수 있어요 (또는 최고 관리자).'); who = admNeed_({ pw: req.pw, tok: req.atok, admin: req.admin }, true); }
    f.sh.deleteRow(f.at); if (who) { try { admLog_(who, '짧은 주소 지움: ' + f.r[0]); } catch (e) {} } return {};
  } finally { lock.releaseLock(); }
}
function gGo_(req) {
  const f = gFind_(req.code); if (!f) throw new Error('GNONE');
  try { f.sh.getRange(f.at, 7).setValue(String((Number(f.r[6]) || 0) + 1)); } catch (e) {}
  return { url: f.r[1] };
}


/* ---------------- 수업 리모컨 빠른 길 — v2.11.0 ----------------
   tt_remote_v1·tt_rstate_v1 두 칸만 시트 대신 캐시에 둡니다(잠근 글자 그대로, 6시간 뒤 자동 삭제). 시트 전체를 읽고 쓰지 않아 훨씬 빠릅니다. */
const V_FAST = ['tt_remote_v1', 'tt_rstate_v1'];
function vFast_(req) {
  const keys = req.action === 'vpull' ? (req.keys || []) : (req.items || []).map(it => String(it && it.key || ''));
  if (!keys.length || keys.some(k => V_FAST.indexOf(k) < 0)) return null;   // 다른 자료는 원래 길(시트)로
  const id = vFastAuth_(req), cache = CacheService.getScriptCache();
  if (req.action === 'vpull') {
    const since = req.since || {}, items = [];
    keys.forEach(k => {
      const v = cache.get('vr_' + id + '_' + k); if (!v) return;
      const o = JSON.parse(v);
      if (o.ver > Number(since[k] || 0)) items.push({ key: k, ver: o.ver, data: o.data });
    });
    return { items: items, now: Date.now() };
  }
  const res = {};
  req.items.forEach(it => {
    const k = String(it.key), ver = Number(it.ver) || Date.now(), data = String(it.data || '');
    if (data.length > 90000) { res[k] = { ok: false }; return; }
    cache.put('vr_' + id + '_' + k, JSON.stringify({ ver: ver, data: data }), 21600);
    res[k] = { ok: true, ver: ver };
  });
  return { results: res };
}
/* 인증: 처음 한 번은 원래 방식(vAuth_)으로 확인하고, 맞으면 인증값의 해시를 6시간 기억 → 그다음부터 시트를 읽지 않음 */
function vFastAuth_(req) {
  auth_(req.pw);
  const id = vId_(req.id), cache = CacheService.getScriptCache(), ck = 'va_' + id, h = sha256_(req.auth);
  if (cache.get(ck) === h) return id;
  vAuth_(req);
  cache.put(ck, h, 21600);
  return id;
}
