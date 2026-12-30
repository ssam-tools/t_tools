/* 쌤 노트 도우미 — 컴시간 시간표 화면 읽기
   컴시간 웹 화면(교사용)이 열려 있을 때, 화면에 이미 보이는 시간표 표만 읽어 이 PC의 확장 저장 공간에 둡니다.
   컴시간 서버에 따로 접속하거나 화면 코드를 풀어 읽지 않습니다. 쌤 노트 화면이 열리면 쌤 노트 다리(bridge.js)가 가져갑니다. */
(function () {
  'use strict';
  const PERIOD = /^\s*\d{1,2}\s*(?:교시)?\s*\(\s*\d{1,2}:\d{2}\s*\)/;
  let last = '', timer = 0, tries = 0;

  function pick() {   // 교시 줄('1(09:00)')이 가장 많은 표
    let best = null, bn = 0;
    document.querySelectorAll('table').forEach(tb => {
      let n = 0;
      for (let i = 0; i < tb.rows.length; i++) { const c = tb.rows[i].cells[0]; if (c && PERIOD.test(c.textContent)) n++; }
      if (n > bn) { bn = n; best = tb; }
    });
    return bn >= 3 ? best : null;
  }
  function snapshot(tb) {   // 바뀐 칸을 알아볼 수 있게 글자색·바탕색만 칸에 적어 둠
    const copy = tb.cloneNode(true), a = tb.querySelectorAll('td,th'), b = copy.querySelectorAll('td,th');
    copy.querySelectorAll('script,style,iframe,img,input,select,button').forEach(x => x.remove());
    a.forEach((c, i) => {
      const t = b[i]; if (!t) return;
      const cs = getComputedStyle(c), st = [];
      if (cs.color && cs.color !== 'rgb(0, 0, 0)') st.push('color:' + cs.color);
      if (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'rgb(255, 255, 255)') st.push('background-color:' + cs.backgroundColor);
      [].slice.call(t.attributes).forEach(at => { if (!/^(colspan|rowspan)$/.test(at.name)) t.removeAttribute(at.name); });
      if (st.length) t.setAttribute('style', st.join(';'));
    });
    return copy.outerHTML.slice(0, 300000);
  }
  function save(ok) {
    const tb = ok ? pick() : null;
    if (tb) {
      const html = snapshot(tb);
      if (html !== last) { last = html; chrome.storage.local.set({ comci: { html, at: Date.now() }, comciTry: { at: Date.now(), ok: true } }); }
      else chrome.storage.local.set({ comciTry: { at: Date.now(), ok: true } });
    }
  }
  function check() {
    if (pick()) { tries = 0; if (!timer) timer = setTimeout(() => { timer = 0; save(true); }, 1200); return; }
    if (++tries === 40) chrome.storage.local.set({ comciTry: { at: Date.now(), ok: false } });   // 약 40초 기다려도 표가 없음
  }
  new MutationObserver(check).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  setInterval(check, 1000);
  check();
})();
