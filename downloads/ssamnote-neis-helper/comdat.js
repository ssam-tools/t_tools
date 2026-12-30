/* 컴시간알리미가 이 PC에 저장해 둔 시간표 파일 풀기 (순수 계산만, 읽기·저장 없음)
   모두 리틀 엔디언.
   주간일자.kim : 한 주 = 1452바이트. 2바이트 뒤에 그 주 월요일(double, 1899-12-30부터 센 날수)
   dayhour.kim  : int32 배열 [주][학년 3][줄 60][교시 9][요일 7]
     줄은 두 개가 한 반: 짝수 줄 = 과목*1000 + 교사 번호, 홀수 줄 = 원래 수업 날짜와 교시(월일교시, 예 12211 = 12월 21일 1교시)
   과목명.kim   : EUC-KR "$이름^줄임$이름^줄임…"
   교사명.kim   : EUC-KR "^이름^이름…" (n번째 = 교사 번호 n)
   선생님 번호 찾기: ① 쌤 노트 기본 시간표와 가장 잘 맞는 번호 ② 이름(0.9). 이름 순서는 ①로 확실히 찾은 분들과 맞아떨어질 때만 믿습니다. */
(function (root) {
  'use strict';
  const WK = 1452, G = 3, R = 60, P = 9, D = 7, ROW = P * D;
  const pad = n => (n < 10 ? '0' : '') + n;
  function dateOf(serial, add) { return new Date(Date.UTC(1899, 11, 30) + (serial + (add || 0)) * 86400000); }
  function ymd(d) { return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }

  function open(calBuf, hourBuf) {   // 모양이 조금이라도 다르면 null (틀린 시간표를 만들지 않음)
    const n = calBuf.byteLength / WK;
    if (!n || n !== Math.floor(n) || hourBuf.byteLength !== n * G * R * ROW * 4) return null;
    const cal = new DataView(calBuf), hv = new DataView(hourBuf), weeks = [];
    for (let w = 0; w < n; w++) {
      const s = cal.getFloat64(w * WK + 2, true);
      if (!s) { weeks.push(null); continue; }
      if (s !== Math.floor(s) || s < 40000 || s > 70000 || dateOf(s).getUTCDay() !== 1) return null;
      weeks.push(s);
    }
    const at = (w, g, r, p, d) => hv.getInt32((((w * G + g) * R + r) * ROW + p * D + d) * 4, true);
    let all = 0, good = 0;
    for (let w = 0; w < n; w++) for (let g = 0; g < G; g++) for (let c = 0; c < R / 2; c++) for (let p = 1; p < P; p++) for (let d = 1; d <= 5; d++) {
      const a = at(w, g, 2 * c, p, d), o = at(w, g, 2 * c + 1, p, d);
      if (!a && !o) continue;
      all++;
      const m = Math.floor(o / 1000), dd = Math.floor(o / 10) % 100, pp = o % 10;
      if (a >= 1000 && a < 1000000 && a % 1000 && m >= 1 && m <= 12 && dd >= 1 && dd <= 31 && pp >= 1 && pp < P) good++;
    }
    if (all < 100 || good / all < 0.95) return null;
    return { n, weeks, at };
  }

  /* 선생님 번호 → 주별 수업 {t: [{ '요일-교시': {cls, s} } …]} , 학교 전체에 수업이 있는 요일 */
  function byTeacher(F) {
    const T = {}, days = [];
    let clash = 0, cells = 0;
    for (let w = 0; w < F.n; w++) {
      const dd = days[w] = {};
      if (!F.weeks[w]) continue;
      for (let g = 0; g < G; g++) for (let c = 0; c < R / 2; c++) for (let p = 1; p < P; p++) for (let d = 1; d <= 5; d++) {
        const a = F.at(w, g, 2 * c, p, d); if (!a) continue;
        const t = a % 1000, k = d + '-' + p, X = (T[t] = T[t] || []), W = (X[w] = X[w] || {});
        cells++; dd[d] = (dd[d] || 0) + 1;
        if (W[k]) clash++;
        W[k] = { cls: (g + 1) * 100 + c + 1, s: Math.floor(a / 1000) };
      }
    }
    return { T, days, clash, cells };
  }

  /* base: 쌤 노트 기본 시간표 {'요일-교시': 반(304)} → 컴시간 번호별 닮은 정도(높은 순) */
  function rank(B, base) {
    const keys = Object.keys(base).filter(k => base[k] > 100);
    if (keys.length < 4) return null;
    return Object.keys(B.T).map(t => {
      let hit = 0, n = 0;
      B.T[t].forEach(W => { if (!W) return; Object.keys(W).forEach(k => { n++; if (base[k] === W[k].cls) hit++; }); });
      const cover = keys.filter(k => B.T[t].some(W => W && W[k] && W[k].cls === base[k])).length / keys.length;
      return { t: +t, s: n ? (hit / n) * cover : 0 };
    }).sort((a, b) => b.s - a.s);
  }
  function pick(L) { const a = L[0], b = L[1]; return !a || a.s < 0.4 || (b && b.s > a.s * 0.6) ? 0 : a.t; }
  /* 내 번호: 애매하면 0 */
  function findMe(B, base) {
    const L = rank(B, base); if (!L) return { t: 0, why: 'base' };
    const t = pick(L); return t ? { t } : { t: 0, why: 'match' };
  }
  /* 모든 선생님: bases[i] = 그 선생님의 기본 시간표 반 번호. 번호를 확실히 찾은 선생님만 {i: 컴시간 번호}.
     두 선생님이 같은 번호를 가리키면(시간표가 거의 같은 경우) 둘 다 빼서 틀린 사람에게 붙이지 않음 */
  function matchAll(B, bases) {
    const got = {}, use = {};
    bases.forEach((base, i) => {
      const L = base && rank(B, base), t = L ? pick(L) : 0;
      if (t) { got[i] = t; use[t] = (use[t] || 0) + 1; }
    });
    Object.keys(got).forEach(i => { if (use[got[i]] > 1) delete got[i]; });
    return got;
  }

  const clean = s => String(s || '').replace(/[(\[].*$/, '').replace(/[\s*·]/g, '').replace(/선생님$/, '');
  /* 이름 파일 → 번호. who[i] = 쌤 노트가 가진 이름. 같은 이름이 둘이면 쓰지 않음 */
  function byName(txt, who) {
    const file = {}, mine = {}, out = {};
    String(txt || '').split('^').slice(1).forEach((x, i) => { const n = clean(x); if (n) file[n] = file[n] ? -1 : i + 1; });
    who.forEach(x => { const n = clean(x); mine[n] = (mine[n] || 0) + 1; });
    who.forEach((x, i) => { const n = clean(x); if (n && file[n] > 0 && mine[n] === 1) out[i] = file[n]; });
    return out;
  }
  /* 시간표로 찾은 번호(확실한 분만)와 이름으로 찾은 번호를 견주어, 3명 이상에서 90% 넘게 같을 때만 이름을 믿음 */
  function whoIs(B, bases, nameTxt, who) {
    const a = matchAll(B, bases), n = byName(nameTxt, who || []), both = Object.keys(a).filter(i => n[i]);
    const same = both.filter(i => a[i] === n[i]).length, trust = both.length >= 3 && same / both.length >= 0.9;
    if (!trust) return { got: a, named: {}, trust: false };
    const got = Object.assign({}, n), used = {};
    Object.keys(n).forEach(i => { used[n[i]] = 1; });
    Object.keys(a).forEach(i => { if (!got[i] && !used[a[i]]) got[i] = a[i]; });
    return { got, named: n, trust: true };
  }

  function subjects(txt) { const o = {}; String(txt || '').split('$').slice(1).forEach((x, i) => { o[i + 1] = x.split('^')[0].trim().slice(0, 12); }); return o; }

  /* from(YYYY-MM-DD, 이번 주 월요일)부터 3주 안의 내 시간표 */
  function read(calBuf, hourBuf, subjTxt, base, from, hint) {   // hint: 이름으로 확인된 내 번호. 시간표로 못 찾을 때만 씀
    const F = open(calBuf, hourBuf); if (!F) return { ok: false, why: 'format' };
    const B = byTeacher(F); if (B.clash > B.cells * 0.02) return { ok: false, why: 'format' };
    const me = findMe(B, base); if (!me.t && hint && B.T[hint]) me.t = hint; if (!me.t) return { ok: false, why: me.why };
    const S = subjects(subjTxt), end = ymd(new Date(Date.parse(from + 'T00:00:00Z') + 14 * 86400000)), out = [];
    F.weeks.forEach((s, w) => {
      if (!s) return;
      const mon = ymd(dateOf(s)); if (mon < from || mon > end) return;
      const W = B.T[me.t][w] || {}, slots = {};
      Object.keys(W).forEach(k => { slots[k] = { cls: W[k].cls, subj: S[W[k].s] || '' }; });
      out.push({ mon, slots, days: Object.keys(B.days[w]).map(Number) });   // days: 학교에 수업이 있는 요일만
    });
    return { ok: true, weeks: out };
  }

  /* from(월요일)부터 3주: 확실히 찾은 선생님들의 그 주 수업 {mons:[…], days:{mon:[요일…]}, t:{i:{mon:{'요일-교시': 반}}}, n:찾은 수} */
  function readAll(calBuf, hourBuf, bases, from, nameTxt, who) {
    const F = open(calBuf, hourBuf); if (!F) return { ok: false, why: 'format' };
    const B = byTeacher(F); if (B.clash > B.cells * 0.02) return { ok: false, why: 'format' };
    const W0 = whoIs(B, bases, nameTxt, who), got = W0.got, end = ymd(new Date(Date.parse(from + 'T00:00:00Z') + 14 * 86400000)), mons = [], days = {}, T = {};
    F.weeks.forEach((s, w) => {
      if (!s) return;
      const mon = ymd(dateOf(s)); if (mon < from || mon > end) return;
      mons.push(mon); days[mon] = Object.keys(B.days[w]).map(Number);
      Object.keys(got).forEach(i => {
        const W = B.T[got[i]][w] || {}, o = (T[i] = T[i] || {})[mon] = {};
        Object.keys(W).forEach(k => { o[k] = W[k].cls; });
      });
    });
    return { ok: true, all: { mons, days, t: T, n: Object.keys(got).length, of: bases.length, names: W0.trust }, ids: W0.named };
  }
  const api = { read, readAll, open, byTeacher, findMe, matchAll, byName, whoIs, subjects };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SSComdat = api;
})(typeof self !== 'undefined' ? self : this);
