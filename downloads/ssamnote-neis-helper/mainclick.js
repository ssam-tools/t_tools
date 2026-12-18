/* 쌤 노트 나이스 도우미 — 페이지 쪽에서 누르기 (0.5.6)
   확장의 다른 파일(attgo.js)은 '격리된 공간'에서 돌아서, 나이스 메뉴판처럼 javascript: 링크·페이지 스크립트로 움직이는 메뉴는
   눌러도 반응하지 않을 수 있습니다. 이 파일은 나이스 페이지와 같은 공간에서 돌며, attgo.js가 표시해 둔 메뉴 하나만 대신 누릅니다.
   누를 수 있는 이름은 아래 ALLOW 목록뿐이고(출결 찾아가기의 메뉴), 값은 읽지도 보내지도 않습니다. */
(function () {
  'use strict';
  if (window.__ssnMain) return; window.__ssnMain = 1;
  const ALLOW = /^(학급담임|출결관리)$/;
  const name = el => String(el.textContent || '').replace(/\s+/g, ' ').replace(/\s*\d+\s*단계\s*메뉴\s?항목\s*$/, '').trim();
  window.addEventListener('message', e => {
    const d = e.data;
    if (e.source !== window || !d || d.src !== 'ssn-main' || d.act !== 'click') return;
    const el = document.querySelector('[data-ssn-go="1"]'); if (!el) return;
    el.removeAttribute('data-ssn-go');
    if (!ALLOW.test(name(el))) return;
    const a = el.closest('a') || el;
    if (d.mode === 'jq') {   // jQuery로 묶인 메뉴: 마우스 올림 → 누름을 jQuery 방식으로
      try { const $ = window.jQuery; if ($ && $.fn) { $(a).closest('li').trigger('mouseenter').trigger('mouseover'); $(el).trigger('click'); return; } } catch (er) {}
    }
    try { a.click(); } catch (er) {}   // javascript: 링크·onclick 속성은 페이지 쪽에서 눌러야 실행됨
  });
})();
