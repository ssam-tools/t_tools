/* 쌤 노트 v2.84 · 📢 교실 전체 알림 · 🖥️ 교실 기기 목록 (PLAN_교실화면 5단계)
   ─ 전체 알림(rcput): 관리자가 모든 반·한 학년·몇 반의 교실 화면에 '긴급 전달' 또는 '공지(QR)'를 한 번에 띄움.
       서버에는 공용 비밀번호 열쇠로 잠근 글자(v1.…) 하나만 둡니다(스크립트 속성 RC_CUR + 캐시). 누구에게 보낼지(대상)도 잠긴 글자 안에 있어요.
       교실 화면은 15초마다 하는 '빠른 길'(vpull, 수업 리모컨 빠른 길) 응답에 함께 받으므로 요청이 늘지 않습니다.
   ─ 교실 기기 목록(rdev·rdevs): 교실 화면이 10분마다 반·마지막 접속·버전·확인한 알림만 알림(반 열쇠로 인증) → 관리자가 목록으로 봄.
       기기 표시는 반 칠판 칸 ID의 해시 앞 16자 — 칸 ID·열쇠는 남기지 않아요. 학생 정보 없음.
   ─ 원격 해제(rdevoff): 관리자가 [해제]를 누르면 그 기기는 다음 확인(15초 안) 때 스스로 반 칠판 칸을 지우고 연결 화면으로 돌아감.
   ─ v2.180: 요청에 lg(받은 급식 판 번호)가 오면 급식 지도 판(LunchGate.gs lgCur_)도 함께 돌려줌(없으면 무시).
   ─ 보내기 기록: RC_LOG(최근 40개: 언제·누가·무엇 요약) + 관리자 변경 기록(admLog_)
   ─ 쓰는 법: Apps Script에 새 파일 RoomCast 를 만들어 붙여 넣고, Code.gs의 doPost 표에서
       vpull: () => vFast_(req) || vPull_(req)   →   vpull: () => rcFast_(req) || vPull_(req)
     로 바꾸고, 표에
       rcput: () => rcPut_(req), rcget: () => rcGet_(req), rdev: () => rcDev_(req), rdevs: () => rcDevs_(req), rdevoff: () => rcDevOff_(req),
     를 넣은 뒤 [배포 → 배포 관리 → ✏ 수정 → 새 버전 → 배포]. (Admin.gs와 Code.gs의 '수업 리모컨 빠른 길(vFast_)'이 함께 있어야 함) */
const RC_CUR = 'RC_CUR', RC_LOG = 'RC_LOG', RC_DEV = 'RC_DEV', RC_OFF = 'RC_OFF';
function rcJson_(k, d) { try { return JSON.parse(PROPS_.getProperty(k) || 'null') || d; } catch (e) { return d; } }
function rcCur_() {
  const c = CacheService.getScriptCache(); let v = c.get('rc_cur');
  if (v == null) { v = PROPS_.getProperty(RC_CUR) || '{"ver":0,"data":""}'; c.put('rc_cur', v, 21600); }
  try { return JSON.parse(v); } catch (e) { return { ver: 0, data: '' }; }
}
function rcOffList_() {
  const c = CacheService.getScriptCache(); let v = c.get('rc_off');
  if (v == null) { v = PROPS_.getProperty(RC_OFF) || '[]'; c.put('rc_off', v, 21600); }
  try { return JSON.parse(v); } catch (e) { return []; }
}
function rcH_(id) { return String(sha256_('ttroom|' + id)).slice(0, 16); }

/* 빠른 길에 얹기: 교실 화면이 vpull에 cast(받은 판)를 붙여 보내면 → 새 전체 알림·해제 여부를 함께 돌려줌 */
function rcFast_(req) {
  const r = vFast_(req);
  if (!r || req.action !== 'vpull' || req.cast == null) return r;
  if (rcOffList_().indexOf(rcH_(vId_(req.id))) >= 0) { r.off = true; return r; }
  const c = rcCur_();
  r.cast = Number(c.ver || 0) > Number(req.cast || 0) ? c : { ver: Number(c.ver || 0) };
  r.castOk = true;
  if (req.lg != null && typeof lgCur_ === 'function') {   // v2.180 급식 지도(LunchGate.gs): 급식소 상황도 같은 15초 길에 실어 보냄
    try { const g = lgCur_(); r.lg = Number(g.ver || 0) > Number(req.lg || 0) ? g : { ver: Number(g.ver || 0) }; r.lgOk = true; } catch (e) {}
  }
  if (req.gn != null && typeof gnFast_ === 'function') {   // v2.253 학년부 전달(GradeNote.gs): 같은 15초 길에 우리 학년 오늘 전달을 실어 보냄
    try { const n = gnFast_(req); if (n) { r.gn = n; r.gnOk = true; } } catch (e) {}
  }
  return r;
}
/* 관리자: 띄우기(data = 잠긴 글자) · 내리기(data = '') */
function rcPut_(req) {
  const who = admNeed_(req), data = String(req.data || '');
  if (data && (!/^v1\./.test(data) || data.length > 20000)) throw new Error('잠긴 알림이 아니에요');
  const cur = { ver: Math.max(Date.now(), Number(rcCur_().ver || 0) + 1), data: data };
  PROPS_.setProperty(RC_CUR, JSON.stringify(cur));
  CacheService.getScriptCache().put('rc_cur', JSON.stringify(cur), 21600);
  const sum = txt_(req.sum || (data ? '전체 알림' : '내림'), 120), L = rcJson_(RC_LOG, []);
  L.unshift({ at: Date.now(), by: txt_(who.n, 20), w: sum, id: txt_(req.cid, 20), off: data ? 0 : 1 });
  PROPS_.setProperty(RC_LOG, JSON.stringify(L.slice(0, 40)));
  admLog_(who, '📢 교실 전체 알림: ' + sum);
  return Object.assign(admIssue_(who), { ver: cur.ver });
}
/* 빠른 길이 없을 때(교실 화면 1분마다) */
function rcGet_(req) { auth_(req.pw); return rcCur_(); }
/* 교실 화면 → 반·마지막 접속·버전·확인한 알림 (반 열쇠로 인증) */
function rcDev_(req) {
  const id = vFastAuth_(req), h = rcH_(id);
  if (rcOffList_().indexOf(h) >= 0) return { off: true };
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const D = rcJson_(RC_DEV, {}), o = D[h] || {};
    o.c = Number(req.cls) || 0; o.l = txt_(req.label, 12); o.s = Date.now(); o.v = txt_(req.v, 10);
    if (req.ack && req.ack.id) o.a = { i: txt_(req.ack.id, 20), t: Number(req.ack.at) || Date.now() };
    D[h] = o;
    Object.keys(D).sort(function (a, b) { return (D[b].s || 0) - (D[a].s || 0); }).slice(60).forEach(function (k) { delete D[k]; });
    PROPS_.setProperty(RC_DEV, JSON.stringify(D));
  } finally { lock.releaseLock(); }
  return {};
}
/* 관리자: 기기 목록 + 보내기 기록 + 지금 떠 있는 알림 판 */
function rcDevs_(req) {
  const who = admNeed_(req), D = rcJson_(RC_DEV, {});
  const list = Object.keys(D).map(function (h) { const o = D[h]; return { h: h, cls: o.c, label: o.l, seen: o.s, v: o.v, ack: o.a || null }; });
  return Object.assign(admIssue_(who), { list: list, log: rcJson_(RC_LOG, []), cur: { ver: Number(rcCur_().ver || 0), on: !!rcCur_().data } });
}
/* 관리자: 해제(off) 또는 목록에서만 지우기(del) */
function rcDevOff_(req) {
  const who = admNeed_(req), h = String(req.h || '');
  if (!/^[0-9a-f]{16}$/.test(h)) throw new Error('기기 표시가 맞지 않아요');
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const D = rcJson_(RC_DEV, {}), o = D[h] || {}; delete D[h];
    PROPS_.setProperty(RC_DEV, JSON.stringify(D));
    if (!req.del) {
      const off = rcOffList_().filter(function (x) { return x !== h; }); off.unshift(h);
      PROPS_.setProperty(RC_OFF, JSON.stringify(off.slice(0, 100)));
      CacheService.getScriptCache().put('rc_off', JSON.stringify(off.slice(0, 100)), 21600);
      admLog_(who, '🖥️ 교실 기기 해제: ' + (o.l || h));
    }
  } finally { lock.releaseLock(); }
  return rcDevs_(req);
}
/* 처음 한 번 확인용 */
function 교실알림_시험() { Logger.log('지금 알림 판: ' + rcCur_().ver + ' · 기기 ' + Object.keys(rcJson_(RC_DEV, {})).length + '대 · 해제 ' + rcOffList_().length + '대'); }
