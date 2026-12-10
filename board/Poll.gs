/* 쌤 노트 v2.159 · 📊 간단 설문 (PLAN_빠른설문) — 1~5문항 설문을 쌤 노트에서 만들고, 학생·선생님 폰에서 답하고, 결과를 바로 봄
   - pollnew(공용 비밀번호): 설문 만들기 → {id, key}. key(관리 열쇠)는 만든 기기에만 남고 서버에는 해시만 저장.
   - pollget(비밀번호 없음): 응답 화면이 설문 문항을 읽음 (id를 아는 사람만, id는 무작위 8자)
   - pollans(비밀번호 없음): 응답 한 건 받기 — 이름·기기 정보는 받지 않음. 한 줄 글의 전화번호·이메일은 거절.
   - pollres(공용 비밀번호 + 열쇠 또는 관리자): 결과 합계 + 한 줄 글 목록
   - pollset(열쇠 또는 관리자): 닫기/다시 열기/지우기(응답 포함)
   - 저장: 업무판 시트 '설문_목록'(id, 만든 시각, 제목, 문항 JSON, 마감, 열쇠 해시, 닫힘), '설문_응답'(시각, id, 답 JSON). 30일 지난 응답은 설문 지울 때 함께.
   - 쓰는 법: Apps Script에 새 파일 Poll 을 만들어 붙여 넣고, Code.gs의 doPost 표에
       pollnew: () => plNew_(req), pollget: () => plGet_(req), pollans: () => plAns_(req), pollres: () => plRes_(req), pollset: () => plSet_(req),
     를 넣은 뒤 [배포 → 배포 관리 → ✏ 수정 → 새 버전 → 배포]. (Admin.gs가 꼭 함께 있어야 함) */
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
