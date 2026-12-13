/* 쌤 노트 v2.183 · 👩‍🏫 교과 선생님용 학급 정보 (PLAN_학급정보칠판 3단계)
   ─ 담임 기기가 만든 '학급 정보 묶음'(이름·자리·출결 종류·비고)을 **담임 기기에서 암호로 잠근 글자**로만 서버에 둡니다.
     열쇠는 교과 선생님에게 보내는 링크의 # 뒤에만 있어서 서버(이 파일)·칠판 기기는 이름을 볼 수 없어요. 학생 이름·사유는 이 파일에 평문으로 오지 않습니다.
   ─ ci(공용 비밀번호): op put(담임이 올림·갱신: id·관리 열쇠·잠긴 글자·열어 둘 시각) · del(링크 끊기: 관리 열쇠)
   ─ ci(관리 열쇠): op st(열람 횟수·마지막 열람 시각만 — 누가 열었는지는 기록하지 않음)
   ─ ci(비밀번호 없음): op get(id를 아는 교과 선생님 폰이 읽음 — id는 무작위 12자, 열어 둘 시각이 지나면 거절)
   ─ 저장: 업무판 시트 '학급정보_묶음'(id, 관리 열쇠 해시, 열어 둘 시각, 올린 시각, 잠긴 글자). 하루 지난 줄은 올릴 때마다 지움.
   ─ 쓰는 법: Apps Script에 새 파일 ClassInfo 를 만들어 붙여 넣고(Poll.gs가 함께 있어야 함), Code.gs의 doPost 표에 한 줄: ci: () => ciRoute_(req),
     를 넣은 뒤 [배포 → 배포 관리 → ✏ 수정 → 새 버전 → 배포]. */
const CI_H = ['id', '열쇠', '열어 둘 시각', '올린 시각', '잠긴 글자', '열람 수', '마지막 열람'];
function ciS_() { return vSheet_('학급정보_묶음', CI_H); }
function ciId_(v) { v = String(v || ''); return /^[a-z0-9]{12}$/.test(v) ? v : ''; }
function ciRoute_(req) {
  const op = String(req.op || '');
  if (op === 'get') return ciGet_(req);
  if (op === 'put') return ciPut_(req);
  if (op === 'del') return ciDel_(req);
  if (op === 'st') return ciSt_(req);
  throw new Error('알 수 없는 학급 정보 요청이에요');
}
function ciGet_(req) {
  const id = ciId_(req.id); if (!id) throw new Error('그 학급 정보를 찾지 못했어요');
  const x = plRows_(ciS_(), 7).filter(function (y) { return String(y.r[0]) === id; })[0];
  if (!x) throw new Error('그 학급 정보를 찾지 못했어요');
  const until = Number(x.r[2]) || 0;
  if (until < Date.now()) throw new Error('열어 둔 시간이 지났어요');
  const now = Date.now(), last = Number(x.r[6]) || 0;   // 열람 기록: 누가 열었는지는 모르고 횟수·마지막 시각만(처음 열 때 +1, 5분에 한 번만 씀)
  if (!req.peek && (req.first || now - last > 300000)) { try { ciS_().getRange(x.row, 6, 1, 2).setValues([[(Number(x.r[5]) || 0) + (req.first ? 1 : 0), now]]); } catch (e) {} }
  return { blob: String(x.r[4]), at: Number(x.r[3]) || 0, until: until };
}
function ciPut_(req) {
  auth_(req.pw);
  const id = ciId_(req.id), ok = String(req.ok || ''), blob = String(req.blob || '');
  if (!id || ok.length < 16) throw new Error('올릴 수 없는 요청이에요');
  if (!/^[A-Za-z0-9_-]+$/.test(blob) || blob.length < 40 || blob.length > 45000) throw new Error('잠긴 글자가 맞지 않아요');
  const until = Math.max(0, Math.min(Date.now() + 26 * 3600000, Number(req.until) || 0));
  if (until < Date.now()) throw new Error('열어 둘 시간이 지났어요');
  const kh = plHash_(ok), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = ciS_(), rows = plRows_(sh, 7), now = Date.now();
    for (let i = rows.length - 1; i >= 0; i--) { if (now - (Number(rows[i].r[3]) || 0) > 86400000 * 2) sh.deleteRow(rows[i].row); }   // 이틀 지난 줄 정리
    const cur = plRows_(sh, 7).filter(function (y) { return String(y.r[0]) === id; })[0];
    if (cur) {
      if (String(cur.r[1]) !== kh) throw new Error('관리 열쇠가 맞지 않아요 (만든 기기에서 올려 주세요)');
      sh.getRange(cur.row, 3, 1, 3).setValues([[until, now, blob]]);
    } else {
      const c = CacheService.getScriptCache(), n = Number(c.get('ci_new') || 0); if (n >= 30) throw new Error('잠시 뒤에 다시 만들어 주세요'); c.put('ci_new', String(n + 1), 600);
      sh.appendRow([id, kh, until, now, blob, 0, 0]);
    }
  } finally { lock.releaseLock(); }
  return { until: until };
}
function ciDel_(req) {
  const id = ciId_(req.id), ok = String(req.ok || '');
  if (!id || ok.length < 16) throw new Error('지울 수 없는 요청이에요');
  const kh = plHash_(ok), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const x = plRows_(ciS_(), 7).filter(function (y) { return String(y.r[0]) === id; })[0];
    if (x) { if (String(x.r[1]) !== kh) throw new Error('관리 열쇠가 맞지 않아요'); ciS_().deleteRow(x.row); }
  } finally { lock.releaseLock(); }
  return {};
}
/* 담임: 이 링크가 몇 번 열렸고 마지막이 언제인지(누가 열었는지는 기록하지 않아요) */
function ciSt_(req) {
  const id = ciId_(req.id), ok = String(req.ok || ''); if (!id || ok.length < 16) throw new Error('볼 수 없는 요청이에요');
  const x = plRows_(ciS_(), 7).filter(function (y) { return String(y.r[0]) === id; })[0];
  if (!x || String(x.r[1]) !== plHash_(ok)) throw new Error('관리 열쇠가 맞지 않아요');
  return { n: Number(x.r[5]) || 0, last: Number(x.r[6]) || 0 };
}
function 학급정보_시험() { Logger.log('학급정보 묶음 ' + plRows_(ciS_(), 7).length + '건'); }
