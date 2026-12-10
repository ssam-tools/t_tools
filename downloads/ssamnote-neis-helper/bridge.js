/* 쌤 노트 나이스 도우미 — 쌤 노트 쪽 다리
   쌤 노트 화면과 같은 창 안에서만 주고받습니다(postMessage). 자료는 이 PC의 확장 저장 공간에만 둡니다. */
(function () {
  'use strict';
  const V = chrome.runtime.getManifest().version;
  const send = m => window.postMessage(Object.assign({ src: 'ssamnote-ext' }, m), location.origin);
  function results() {   // 나이스에 넣은 결과를 쌤 노트에 돌려줌
    chrome.storage.local.get('results', o => { const R = o.results || {}; Object.keys(R).forEach(d => send({ type: 'result', res: R[d] })); });
  }
  window.addEventListener('message', e => {
    if (e.source !== window || !e.data || e.data.src !== 'ssamnote') return;
    const m = e.data;
    if (m.type === 'ping') { send({ type: 'pong', v: V }); results(); }
    if (m.type === 'put' && m.data && Array.isArray(m.data.list)) {
      const d = m.data;   // 번호·구분·교시·사유만 (이름 없음)
      chrome.storage.local.set({ put: d }, () => send({ type: 'put-ok', date: d.date, n: d.list.length }));
    }
    if (m.type === 'result-ack' && m.date) {
      chrome.storage.local.get('results', o => { const R = o.results || {}; delete R[m.date]; chrome.storage.local.set({ results: R }); });
    }
  });
  send({ type: 'pong', v: V });
})();
