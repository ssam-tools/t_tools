/* 쌤 노트 · 교실 기기 열쇠 (v2.195.0)
   교실 전자칠판(교실 기기)에는 학교 공용 비밀번호 대신 '교실 열쇠'만 저장합니다.
   · 교실 기기를 연결할 때 쌤 노트가 공용 비밀번호로 한 번 'roomkey'를 불러 교실 열쇠를 받고, 공용 비밀번호는 지웁니다.
   · 교실 열쇠로 온 요청은 공용 비밀번호로 온 것처럼 처리하되, 관리자 비밀번호 확인·관리자 로그인·보관함 만들기는 막습니다.
     → 학생이 교실 기기에서 열쇠를 꺼내도 공용 비밀번호는 알 수 없고, 관리자 잠금(20번 틀림)도 일으킬 수 없어요.
   · 열쇠는 처음 'roomkey'를 부를 때 저절로 만들어져 스크립트 속성 ROOM_KEY에 저장됩니다.
     열쇠를 바꾸려면 스크립트 속성 ROOM_KEY를 지우세요(모든 교실 기기를 다시 연결해야 해요).
   설치: 이 파일을 Apps Script에 'RoomKey'로 추가하고, Code.gs doPost에 두 줄(아래 BOARD_SETUP.md 참고)을 넣은 뒤 새 버전 배포. */
const RK_PROP_ = 'ROOM_KEY';
const RK_DENY_ = { admlogin: 1, roomkey: 1, vreg: 1 };

function rkMake_() {
  let k = PROPS_.getProperty(RK_PROP_);
  if (k) return k;
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    k = PROPS_.getProperty(RK_PROP_);
    if (!k) { k = 'rk_' + (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); PROPS_.setProperty(RK_PROP_, k); }
    return k;
  } finally { lock.releaseLock(); }
}
/* doPost 맨 앞에서 부름: 교실 열쇠면 공용 비밀번호로 바꿔 넣음 (다른 요청은 그대로 지나감) */
function rkGate_(req) {
  if (!req || typeof req !== 'object') return;
  const pw = String(req.pw || '');
  if (pw.indexOf('rk_') !== 0 || pw === PASSWORD) return;                      // 교실 열쇠가 아니면 원래대로(auth_)
  const k = String(PROPS_.getProperty(RK_PROP_) || '');
  if (!k || pw.length !== k.length || !rkSame_(pw, k)) throw new Error('ROOMKEY');   // 틀린 열쇠: 공용 비밀번호 틀린 횟수에는 넣지 않음(교실 기기 여러 대가 학교 전체를 잠그지 않게)
  const pair = req.action === 'vreg' && /^pair\d{6}$/.test(String(req.id || ''));   // v2.195.1 칠판 연결(숫자 6자리 우편함)은 교실 기기에서도 만들어야 함
  if ((RK_DENY_[req.action] && !pair) || req.admin || req.npw) throw new Error('교실 기기에서는 할 수 없는 일이에요. 내 기기(교무실 PC·휴대폰)에서 해 주세요.');
  req.pw = PASSWORD; req.room = true;
}
function rkSame_(a, b) { let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
/* 교실 기기 연결 때 한 번: 공용 비밀번호를 확인하고 교실 열쇠를 줌 */
function rkIssue_(req) { auth_(req.pw); return { room: rkMake_() }; }
