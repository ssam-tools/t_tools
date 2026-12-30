/* 쌤 노트 나이스 도우미 — 쌤 노트 쪽 다리
   쌤 노트 화면과 같은 창 안에서만 주고받습니다(postMessage). 자료는 이 PC의 확장 저장 공간에만 둡니다. */
(function () {
  'use strict';
  const V = chrome.runtime.getManifest().version;
  const send = m => window.postMessage(Object.assign({ src: 'ssamnote-ext' }, m), location.origin);
  function results() {   // 나이스에 넣은 결과를 쌤 노트에 돌려줌
    chrome.storage.local.get('results', o => { const R = o.results || {}; Object.keys(R).forEach(d => send({ type: 'result', res: R[d] })); });
  }
  /* 컴시간알리미 파일(이 PC)에서 내 시간표 읽기: 기본 시간표의 반 번호만 배경 파일(bg.js)에 넘기고 내 수업 칸만 받음 */
  function comci(m) {
    const base = {}, S = m.base && typeof m.base === 'object' ? m.base : {};
    Object.keys(S).slice(0, 80).forEach(k => { if (/^[1-5]-[1-8]$/.test(k) && +S[k] > 100 && +S[k] < 1000) base[k] = +S[k]; });
    if (!D10.test(String(m.from || ''))) return;
    const bases = (Array.isArray(m.bases) ? m.bases.slice(0, 300) : []).map(b => {   // 다른 선생님들: 순서 번호별 기본 시간표 반 번호 (이름 없음)
      const o = {}; if (b && typeof b === 'object') Object.keys(b).slice(0, 80).forEach(k => { if (/^[1-5]-[1-8]$/.test(k) && +b[k] > 100 && +b[k] < 1000) o[k] = +b[k]; });
      return o;
    });
    const who = Array.isArray(m.who) ? m.who.slice(0, bases.length).map(x => str(x, 20)) : [], me = Number.isInteger(m.me) ? m.me : -1;   // 이름은 이 PC의 이름 파일과 견주는 데만
    try { chrome.runtime.sendMessage({ type: 'comci-read', base, bases, who, me, from: m.from }, r => { if (!chrome.runtime.lastError && r) send(Object.assign({}, r, { type: 'comci' })); }); } catch (e) { }
  }
  /* 출장 자료 검사: 정해진 칸만, 정해진 모양만 (모르는 칸은 버림) */
  const KINDS = ['in', 'out', 'abroad', 'train'], D10 = /^\d{4}-\d{2}-\d{2}$/, T5 = /^([01]\d|2[0-3]):[0-5]\d$/;
  const str = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  function tripClean(d) {
    if (!d || typeof d !== 'object') return null;
    const t = { kind: d.kind, from: String(d.from || ''), to: String(d.to || ''), t1: String(d.t1 || ''), t2: String(d.t2 || ''),
      place: str(d.place, 60), purpose: str(d.purpose, 200), move: str(d.move, 100), tel: /^[0-9-]{9,14}$/.test(String(d.tel || '')) ? String(d.tel) : '', car: d.car === true, nofee: d.nofee === true };
    if (KINDS.indexOf(t.kind) < 0 || !D10.test(t.from) || !D10.test(t.to) || t.to < t.from || !T5.test(t.t1) || !T5.test(t.t2) || !t.place || !t.purpose) return null;
    t.exp = Date.now() + 30 * 60 * 1000;
    return t;
  }
  window.addEventListener('message', e => {
    if (e.source !== window || !e.data || e.data.src !== 'ssamnote') return;
    const m = e.data;
    if (m.type === 'ping') { send({ type: 'pong', v: V }); results(); }
    if (m.type === 'comci-read') comci(m);
    if (m.type === 'put' && m.data && Array.isArray(m.data.list)) {
      const d = m.data;   // 번호·구분·교시·사유만 (이름 없음)
      chrome.storage.local.set({ put: d }, () => send({ type: 'put-ok', date: d.date, n: d.list.length }));
    }
    if (m.type === 'put-trip') {   // 출장 신청 칸 채우기 자료 — 허용된 모양만 받고 30분 뒤 만료
      const t = tripClean(m.data);
      if (t) chrome.storage.local.set({ trip: t }, () => send({ type: 'put-trip-ok', from: t.from }));
      else send({ type: 'put-trip-bad' });
    }
    if (m.type === 'trip-clear') chrome.storage.local.remove('trip');
    if (m.type === 'result-ack' && m.date) {
      chrome.storage.local.get('results', o => { const R = o.results || {}; delete R[m.date]; chrome.storage.local.set({ results: R }); });
    }
  });
  send({ type: 'pong', v: V });
})();
