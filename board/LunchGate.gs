/* 쌤 노트 v2.180 · 🍚 급식 지도 — 급식소 ↔ 교실 (PLAN_칠판확장 9절)
   학년별 급식 순서(3학년이 끝나야 2학년, 2학년이 끝나야 1학년 · 학년 안에서는 매주 첫 반이 한 반씩 뒤로)를 급식소 지도 선생님이 [들어갔어요]로 알리면,
   교실 칠판과 교실 담당 선생님 화면이 15초 안에 "우리 반 앞쪽 상황"을 받아 줄 세우기·내려보내기를 합니다. (카톡 대신)
   ─ 서버에는 반 번호·학년·시각·한 줄 안내(40자)뿐입니다. 학생 이름·개인정보는 없어요.
   ─ 쓰기·읽기는 학교 공용 비밀번호로 열려요(부탁함 담당 화면과 같은 방식). 바꾼 사람 이름과 시각은 기록(LG_LOG, 최근 40개).
   ─ 교실 칠판은 15초마다 하는 '빠른 길'(vpull)에 이 판을 함께 받습니다 → 요청이 늘지 않음(RoomCast.gs의 rcFast_ 가 lgCur_ 를 불러요).
   ─ 쓰는 법: Apps Script에 새 파일 LunchGate 를 만들어 붙여 넣고, Code.gs의 doPost 표에 한 줄만 더:
         lunch: () => lgRoute_(req),
     RoomCast.gs 도 이번 파일로 통째로 바꿔 붙여 넣기(빠른 길에 급식 판이 실려요) → [배포 → 배포 관리 → ✏ 수정 → 새 버전 → 배포].
     그다음 함수 목록에서 급식지도_시험 → [실행]. (Admin.gs · Code.gs 의 auth_ · PROPS_ 가 있어야 해요) */
const LG_CFG = 'LG_CFG', LG_DAY = 'LG_DAY', LG_VER = 'LG_VER', LG_LOG = 'LG_LOG';
function lgJson_(k, d) { try { return JSON.parse(PROPS_.getProperty(k) || 'null') || d; } catch (e) { return d; } }
function lgToday_() { return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'); }
function lgFresh_() { return { d: lgToday_(), en: {}, at: {}, ent: {}, out: {}, msg: null, pz: false, t: 0 }; }
/* v2.181 반별 입장 시각(ent) — 이번 주 급식 순서(shared/lunch.js order 와 같은 셈: 기준 주에서 한 주마다 첫 반이 한 반씩 뒤로) */
function lgUtc_(s) { const p = String(s).split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
function lgMon_(s) { const t = lgUtc_(s), w = new Date(t).getUTCDay(); return t - (w === 0 ? 6 : w - 1) * 86400000; }
function lgOrder_(cfg, g) {
  const n = cfg.n[g], wks = Math.round((lgMon_(lgToday_()) - lgMon_(cfg.wk)) / 604800000), f = ((((cfg.first[g] || 1) - 1 + wks) % n) + n) % n, r = [];
  for (let i = 0; i < n; i++) r.push(((f + i) % n) + 1);
  return r;
}
/* 지금 판: {ver, cfg, day} — 캐시 6시간. 날짜가 바뀌면 입장 기록은 빈 판으로(저장은 다음 쓰기 때) */
function lgCur_() {
  const c = CacheService.getScriptCache(); let v = c.get('lg_cur'), o = null;
  if (v) { try { o = JSON.parse(v); } catch (e) { o = null; } }
  if (!o) { o = { ver: Number(PROPS_.getProperty(LG_VER) || 0), cfg: lgJson_(LG_CFG, null), day: lgJson_(LG_DAY, null) }; c.put('lg_cur', JSON.stringify(o), 21600); }
  if (!o.day || o.day.d !== lgToday_()) o.day = lgFresh_();
  return o;
}
function lgInt_(v, a, b, d) { v = Math.round(Number(v)); return isFinite(v) && v >= a && v <= b ? v : d; }
/* 설정 검증: 학년 순서(ord) · 학년별 반 수(n) · 이번 주 첫 반(first, 기준 주 wk의 월요일) · 한 반 간격(분, 0=시각 안 보임) · 급식 시작(t0) */
function lgCfgOk_(x) {
  if (!x || !Array.isArray(x.ord) || !x.ord.length || x.ord.length > 6) throw new Error('학년 순서를 확인해 주세요');
  const ord = [], n = {}, first = {};
  x.ord.forEach(function (g) { g = lgInt_(g, 1, 6, 0); if (g && ord.indexOf(g) < 0) ord.push(g); });
  if (!ord.length) throw new Error('학년 순서를 확인해 주세요');
  ord.forEach(function (g) { n[g] = lgInt_((x.n || {})[g], 1, 20, 6); first[g] = lgInt_((x.first || {})[g], 1, n[g], 1); });
  const wk = /^\d{4}-\d{2}-\d{2}$/.test(String(x.wk || '')) ? String(x.wk) : lgToday_();
  const t0 = /^\d{1,2}:\d{2}$/.test(String(x.t0 || '')) ? String(x.t0) : '12:20';
  return { ord: ord, n: n, first: first, wk: wk, step: lgInt_(x.step, 0, 10, 3), t0: t0, on: x.on !== false };
}
function lgSave_(cfg, day, who, what) {
  const prev = Number(PROPS_.getProperty(LG_VER) || 0), ver = Math.max(Date.now(), prev + 1);
  day.t = Date.now();
  PROPS_.setProperty(LG_CFG, JSON.stringify(cfg)); PROPS_.setProperty(LG_DAY, JSON.stringify(day)); PROPS_.setProperty(LG_VER, String(ver));
  const o = { ver: ver, cfg: cfg, day: day };
  CacheService.getScriptCache().put('lg_cur', JSON.stringify(o), 21600);
  const L = lgJson_(LG_LOG, []); L.unshift({ at: Date.now(), by: String(who || '').slice(0, 20), w: String(what || '').slice(0, 60) });
  PROPS_.setProperty(LG_LOG, JSON.stringify(L.slice(0, 40)));
  return o;
}
function lgCurGrade_(cfg, day) { for (let i = 0; i < cfg.ord.length; i++) { const g = cfg.ord[i]; if ((day.en[g] || 0) < cfg.n[g]) return g; } return 0; }
function lgRoute_(req) {
  auth_(req.pw);
  const op = String(req.op || 'get');
  if (op === 'get') { const o = lgCur_(); return { ver: o.ver, cfg: o.cfg, day: o.day, now: Date.now() }; }
  if (op === 'log') return { log: lgJson_(LG_LOG, []) };
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const o = lgCur_(), who = String(req.who || '').slice(0, 20); let cfg = o.cfg, day = o.day, w = '';
    if (op === 'cfg') { cfg = lgCfgOk_(req.cfg); w = '설정'; }
    else {
      if (!cfg) throw new Error('먼저 학년 순서와 반 수를 정해 주세요');
      if (op === 'enter') { const g = lgInt_(req.g, 1, 6, 0) || lgCurGrade_(cfg, day); if (!g || cfg.n[g] == null) throw new Error('모든 학년이 입장했어요'); if ((day.en[g] || 0) >= cfg.n[g]) throw new Error(g + '학년은 모두 입장했어요'); day.ent = day.ent || {}; day.ent[g + '-' + lgOrder_(cfg, g)[day.en[g] || 0]] = Date.now(); day.en[g] = (day.en[g] || 0) + 1; day.at[g] = Date.now(); w = g + '학년 ' + day.en[g] + '번째 반 입장'; }
      else if (op === 'undo') { let g = lgInt_(req.g, 1, 6, 0); if (!g) for (let i = cfg.ord.length - 1; i >= 0; i--) if ((day.en[cfg.ord[i]] || 0) > 0) { g = cfg.ord[i]; break; } if (!g || !(day.en[g] > 0)) throw new Error('되돌릴 입장이 없어요'); day.en[g]--; if (day.ent) delete day.ent[g + '-' + lgOrder_(cfg, g)[day.en[g]]]; w = g + '학년 한 반 되돌림'; }
      else if (op === 'end') { const g = lgInt_(req.g, 1, 6, 0) || lgCurGrade_(cfg, day); if (!g || cfg.n[g] == null) throw new Error('끝낼 학년이 없어요'); day.ent = day.ent || {}; lgOrder_(cfg, g).slice(day.en[g] || 0).forEach(function (c) { day.ent[g + '-' + c] = Date.now(); }); day.en[g] = cfg.n[g]; day.at[g] = Date.now(); w = g + '학년 끝'; }
      else if (op === 'out') { const g = lgInt_(req.g, 1, 6, 0), c = lgInt_(req.c, 1, 20, 0); if (!g || !c) throw new Error('반을 확인해 주세요'); day.out[g + '-' + c] = Date.now(); w = g + '-' + c + ' 내려보냄'; }
      else if (op === 'outx') { const g = lgInt_(req.g, 1, 6, 0), c = lgInt_(req.c, 1, 20, 0); delete day.out[g + '-' + c]; w = g + '-' + c + ' 내려보냄 취소'; }
      else if (op === 'msg') { const t = String(req.t || '').replace(/\s+/g, ' ').trim().slice(0, 40); day.msg = t ? { t: t, at: Date.now() } : null; w = t ? '안내 ' + t : '안내 내림'; }
      else if (op === 'pause') { day.pz = !!req.on; w = day.pz ? '배식 잠시 멈춤' : '배식 다시 시작'; }
      else if (op === 'reset') { day = lgFresh_(); w = '오늘 처음부터'; }
      else throw new Error('알 수 없는 급식 요청이에요');
    }
    const r = lgSave_(cfg, day, who, w);
    return { ver: r.ver, cfg: r.cfg, day: r.day, now: Date.now() };
  } finally { lock.releaseLock(); }
}
/* 처음 한 번 확인용 */
function 급식지도_시험() { const o = lgCur_(); Logger.log('급식 지도 판 ver ' + o.ver + ' · 설정 ' + (o.cfg ? '있음' : '없음') + ' · 오늘 ' + o.day.d + ' · 입장 ' + JSON.stringify(o.day.en)); }
