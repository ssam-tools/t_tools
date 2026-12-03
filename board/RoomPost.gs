/* 쌤 노트 v2.83 · 📌 교실 칠판 게시물 (PLAN_교실화면 3단계)
   교실 전자칠판 '우리 반 화면'의 게시판(A4 보기)에 띄울 PDF 쪽 그림을 보관합니다.
   - 서버(이 드라이브)에는 '잠긴 글자'만 둡니다. 쪽 그림은 선생님 기기에서 잠그고, 칠판 기기에서 풉니다.
       우리 반 게시물(scope 'cb'): 반 열쇠(반 칠판 칸 ID·인증값)로 잠금 → 그 반 칠판과 담임 기기만 열 수 있음
       학교 공통 게시물(scope 'sch'): 공용 비밀번호에서 만든 열쇠로 잠금 → 올리기·지우기는 관리자만(Admin.gs), 받기는 공용 비밀번호
   - 드라이브 폴더 '쌤노트_칠판게시물' 안에 파일 하나 = 게시물 한 쪽(3MB까지, 게시물 하나에 10쪽까지).
   - 쓰는 법: Apps Script에 새 파일 RoomPost 를 만들어 붙여 넣고, Code.gs의 doPost 표에
       cpput: () => cpPut_(req), cpget: () => cpGet_(req), cpdel: () => cpDel_(req), cplist: () => cpList_(req), cpsetlist: () => cpSetList_(req),
     를 넣은 뒤 함수 목록에서 칠판게시물_시험 → [실행] → 권한 허용 → [배포 → 배포 관리 → ✏ 수정 → 새 버전 → 배포]. (Admin.gs가 꼭 함께 있어야 함) */
const CP_FOLDER = '쌤노트_칠판게시물', CP_MAX = 3 * 1024 * 1024;
function cpFolder_() { const it = DriveApp.getFoldersByName(CP_FOLDER); return it.hasNext() ? it.next() : DriveApp.createFolder(CP_FOLDER); }
function cpPid_(v) { v = String(v || ''); if (!/^[a-z0-9]{6,20}$/.test(v)) throw new Error('게시물 번호가 맞지 않아요'); return v; }
/* 반 열쇠 확인 → 반 칠판 칸 ID (보관함과 같은 확인 방법) */
function cpCb_(req) {
  if (typeof vFastAuth_ === 'function') return vFastAuth_(req);
  auth_(req.pw); vAuth_(req); return vId_(req.id);
}
/* 누가: 'sch'는 받기 = 공용 비밀번호, 올리기·지우기 = 관리자 */
function cpWho_(req, write) {
  if (req.scope === 'sch') { if (write) { admNeed_(req); return 'sch_school'; } auth_(req.pw); return 'sch_school'; }
  return 'cb_' + cpCb_(req);
}
function cpFiles_(prefix) { const out = [], it = cpFolder_().getFiles(); while (it.hasNext()) { const f = it.next(); if (f.getName().indexOf(prefix) === 0) out.push(f); } return out; }
function cpOne_(name) { const it = cpFolder_().getFilesByName(name); return it.hasNext() ? it.next() : null; }

/* 한 쪽 올리기: pid, pg(0~9), data(잠긴 글자) */
function cpPut_(req) {
  const who = cpWho_(req, true), pid = cpPid_(req.pid), pg = Number(req.pg);
  if (!(pg >= 0 && pg < 10) || Math.floor(pg) !== pg) throw new Error('쪽 번호가 맞지 않아요');
  const data = String(req.data || '');
  if (!/^v1\./.test(data)) throw new Error('잠긴 게시물이 아니에요');
  if (data.length > CP_MAX) throw new Error('한 쪽이 너무 커요 (3MB까지)');
  const name = who + '_' + pid + '_' + pg + '.txt', f = cpFolder_(), old = f.getFilesByName(name);
  while (old.hasNext()) old.next().setTrashed(true);
  f.createFile(name, data, MimeType.PLAIN_TEXT);
  return { pg: pg };
}
/* 한 쪽 받기 */
function cpGet_(req) {
  const who = cpWho_(req, false), pid = cpPid_(req.pid), pg = Number(req.pg) || 0;
  const f = cpOne_(who + '_' + pid + '_' + pg + '.txt');
  return { data: f ? f.getBlob().getDataAsString() : '' };
}
/* 게시물 지우기 (모든 쪽) */
function cpDel_(req) {
  const who = cpWho_(req, true), pid = cpPid_(req.pid);
  cpFiles_(who + '_' + pid + '_').forEach(function (f) { f.setTrashed(true); });
  return { del: pid };
}
/* 학교 공통 게시물 목록(잠긴 글자 하나) */
function cpList_(req) {
  auth_(req.pw);
  const f = cpOne_('sch_school_list.txt');
  return { data: f ? f.getBlob().getDataAsString() : '', ver: f ? f.getLastUpdated().getTime() : 0 };
}
function cpSetList_(req) {
  const who = admNeed_(req), data = String(req.data || '');
  if (!/^v1\./.test(data) || data.length > 200000) throw new Error('잠긴 목록이 아니에요');
  const f = cpFolder_(), old = f.getFilesByName('sch_school_list.txt');
  while (old.hasNext()) old.next().setTrashed(true);
  f.createFile('sch_school_list.txt', data, MimeType.PLAIN_TEXT);
  if (typeof admLog_ === 'function') admLog_(who, '칠판 학교 공통 게시물: ' + String(req.sum || '목록 고침').slice(0, 60));
  return Object.assign(req.tok && typeof admIssue_ === 'function' ? admIssue_(who) : {}, { ok: true });
}
/* 처음 한 번: 드라이브 권한 허용용 */
function 칠판게시물_시험() { Logger.log('폴더: ' + cpFolder_().getName() + ' · 파일 ' + cpFiles_('').length + '개'); }
