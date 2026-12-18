/* 쌤 노트 나이스 도우미 — 출결 '찾아가기' (0.5)
   쌤 노트에서 [나이스로 보내기]를 한 뒤, 나이스 어느 화면에서든 🦉 [쌤 노트 출결 열기]를 누르면
   학급담임 → (학적) 출결관리 → 왼쪽 출결관리 → 일자 고르기 → [조회]까지 대신 눌러 주고, 🦉 출결 넣기 창을 엽니다.
   누르는 것은 메뉴 이름(학급담임·출결관리)과 [조회]뿐입니다. [저장]·[출결마감]은 누르지 않고, 입력(넣기)은 선생님이 [넣기]를 눌러야 시작합니다.
   neis.js(출결 넣기)는 건드리지 않고, 이 파일은 따로 동작합니다. 값은 읽지 않고 메뉴·단추 이름만 찾습니다. */
(function () {
  'use strict';
  if (window.__ssamAttGo) return; window.__ssamAttGo = 1;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const txt = el => (el && (el.innerText || el.textContent) || '').replace(/\s+/g, ' ').trim();
  const vis = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const all = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const cls = e => String(e.className && e.className.baseVal != null ? e.className.baseVal : e.className || '');
  const digits = s => String(s || '').replace(/\D/g, '');
  const icon = chrome.runtime.getURL('icons/icon48.png');
  const strip = t => String(t || '').replace(/\s*\d+\s*단계\s*메뉴\s?항목\s*$/, '').trim();
  let lastClick = 0, lastAt = {}, goBtn = null, busy = false, st = { dateTry: 0, inq: 0, opened: 0 };

  function press(el) {
    if (!el) return false; const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const o = { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y, button: 0 };
    ['pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'pointerdown', 'mousedown', 'focus', 'pointerup', 'mouseup', 'click'].forEach(t => {
      if (t === 'focus') { try { el.focus && el.focus(); } catch (e) {} return; }
      el.dispatchEvent(/^pointer/.test(t) && window.PointerEvent ? new PointerEvent(t, Object.assign({ pointerId: 1, isPrimary: true }, o)) : new MouseEvent(t, o));
    });
    return true;
  }
  const clickable = e => e.closest('button,[role=button],[class*="cl-button"],a,[role=menuitem]') || e;

  /* 메뉴 이름으로 찾기: title이 같거나, 보이지 않는 '0단계 메뉴항목' 꼬리를 뗀 글자가 같은 보이는 것 (영역 조건 함께) */
  function byName(name, where) {
    return all('[role=menuitem],a,li,span,div,button,td,p,em,b,strong').filter(e => {
      if (!vis(e)) return false; const r = e.getBoundingClientRect(); if (!where(r)) return false;
      return e.getAttribute('title') === name || (e.children.length <= 3 && strip(txt(e)) === name);
    }).filter((e, i, a) => a.indexOf(e) === i && !a.some(o => o !== e && e.contains(o) && (o.getAttribute('title') === name || strip(txt(o)) === name)))   // 같은 이름이 겹치면 가장 안쪽 것
      .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top || a.getBoundingClientRect().left - b.getBoundingClientRect().left);
  }
  /* 출결 입력 화면 도착: '일일출결관리' 머리와 [출결마감] 단추가 보임 */
  const reached = () => { const t = document.body ? txt(document.body) : ''; return /일일출결관리/.test(t) && /출결마감/.test(t) && !!dateField(); };
  function dateField() {
    const L = all('[class*="cl-output"],label,span,div').filter(e => vis(e) && e.children.length <= 1 && txt(e).replace(/^필수입력\s*/, '').replace(/^\*/, '') === '일자').sort((a, b) => a.getBoundingClientRect().width - b.getBoundingClientRect().width)[0];
    if (!L) return null; const r = L.getBoundingClientRect(), cy = r.top + r.height / 2;
    return all('[class*="cl-dateinput"]').filter(e => vis(e) && !/button|spin|popup|icon/.test(cls(e)) && !(e.parentElement && e.parentElement.closest('[class*="cl-dateinput"]')) && e.getBoundingClientRect().left > r.left && Math.abs(e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2 - cy) < 30)
      .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)[0] || null;
  }
  function inquiryBtn() {
    return all('button,[role=button],[class*="cl-button"],div,span').filter(e => vis(e) && e.children.length <= 1 && txt(e) === '조회').map(clickable)
      .filter(b => { const r = b.getBoundingClientRect(); return r.top < 320 && /button/.test(cls(b) + (b.getAttribute('role') || '') + b.tagName); })
      .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0] || null;
  }
  async function typeKeys(inp, text) {
    try { inp.focus(); inp.select && inp.select(); } catch (e) {}
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    set.call(inp, ''); inp.dispatchEvent(new Event('input', { bubbles: true }));
    let cur = '';
    for (const ch of text) {
      const o = { key: ch, code: /\d/.test(ch) ? 'Digit' + ch : '', keyCode: ch.charCodeAt(0), which: ch.charCodeAt(0), bubbles: true, cancelable: true };
      inp.dispatchEvent(new KeyboardEvent('keydown', o)); inp.dispatchEvent(new KeyboardEvent('keypress', o));
      cur += ch; try { inp.dispatchEvent(new InputEvent('beforeinput', { data: ch, inputType: 'insertText', bubbles: true, cancelable: true })); } catch (e) {}
      set.call(inp, cur); try { inp.dispatchEvent(new InputEvent('input', { data: ch, inputType: 'insertText', bubbles: true })); } catch (e) { inp.dispatchEvent(new Event('input', { bubbles: true })); }
      inp.dispatchEvent(new KeyboardEvent('keyup', o)); await sleep(25);
    }
    const en = { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true };
    inp.dispatchEvent(new KeyboardEvent('keydown', en)); inp.dispatchEvent(new KeyboardEvent('keyup', en));
    inp.dispatchEvent(new Event('change', { bubbles: true })); inp.dispatchEvent(new Event('blur', { bubbles: true })); await sleep(250);
  }
  async function setDate(dc, v) {
    const i = dc.tagName === 'INPUT' ? dc : dc.querySelector('input'); if (!i) return false; const ok = () => digits(i.value) === digits(v);
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    i.focus(); set.call(i, v); ['input', 'change', 'keyup', 'blur'].forEach(t => i.dispatchEvent(new Event(t, { bubbles: true }))); await sleep(250); if (ok()) return true;
    await typeKeys(i, v); if (ok()) return true;
    await typeKeys(i, digits(v)); return ok();
  }
  const dbg = m => chrome.storage.local.set({ attDbg: m });
  const nTry = {};
  /* 보이지 않는(마우스를 올려야 열리는) 메뉴 링크도 누를 수 있게: 링크 자체 click()과 안쪽 글자 이벤트를 함께 */
  function clickHidden(name, el) {
    const k = nTry[name] = (nTry[name] || 0) + 1; lastAt[name] = Date.now(); lastClick = Date.now();
    const a = el.closest('a,[role=menuitem],button') || el;
    try { press(el); } catch (e) {}
    if (k % 2 === 0) { try { a.click(); } catch (e) {} } else { try { press(a); } catch (e) {} }
    dbg("'" + name + "' 누름(" + k + '회)');
  }
  function clickOnce(name, el, gap) {
    if (Date.now() - (lastAt[name] || 0) < gap) return false;
    const chain = [el, el.closest('a,[role=menuitem],button'), el.parentElement, el.parentElement && el.parentElement.parentElement].filter((e, i, a) => e && a.indexOf(e) === i);
    const k = nTry[name] = (nTry[name] || 0) + 1;   // 눌리는 칸이 어디인지 몰라서 눌러 볼 때마다 한 겹씩 바꿈
    lastAt[name] = Date.now(); lastClick = Date.now(); press(chain[(k - 1) % chain.length]); dbg("'" + name + "' 누름(" + k + '회)'); return true;
  }

  async function tick() {
    if (busy || !chrome.runtime || !chrome.runtime.id) return;
    const o = await new Promise(r => chrome.storage.local.get(['attGo', 'put'], r)), g = o.attGo, P = o.put;
    if (!g) { st = { dateTry: 0, inq: 0, opened: 0 }; return; }
    if (g.t + 90000 < Date.now() || !P || !P.date) { chrome.storage.local.remove('attGo'); return; }
    if (Date.now() - lastClick < 1500) return;
    busy = true;
    try {
      const top = window.top === window;
      if (reached()) {
        const dc = dateField(), inp = dc && (dc.querySelector('input') || dc);
        if (inp && digits(inp.value) !== digits(P.date)) {
          if (st.dateTry < 3) { st.dateTry++; lastClick = Date.now(); await setDate(dc, P.date.replace(/-/g, '.')); dbg('일자 ' + st.dateTry + '번째 입력'); }
          else { dbg('일자 칸에 날짜가 안 들어가요 — 직접 골라 주세요'); chrome.storage.local.remove('attGo'); }
          return;
        }
        if (!st.inq) { const b = inquiryBtn(); if (b) { st.inq = Date.now(); lastClick = Date.now(); press(b); dbg('[조회] 누름'); } return; }
        if (Date.now() - st.inq > 2200 && (all('[role=row]').length > 3 || Date.now() - st.inq > 9000)) {   // 조회 결과가 뜰 시간을 준 뒤 🦉 출결 넣기 창을 엶 (넣기는 선생님이 누름)
          const nb = document.getElementById('ssnBtn');
          if (nb && !document.getElementById('ssnBox')) { nb.click(); await sleep(400); }
          const go = document.querySelector('#ssnBox [data-a=go]');   // 🦉 창의 [넣기] — 선생님 대신 눌러 줌 (저장·출결마감은 누르지 않음)
          if (go && !go.disabled) { go.click(); chrome.storage.local.remove('attGo'); dbg(''); }
          else if (go) { dbg('넣기 창의 경고를 확인해 주세요'); chrome.storage.local.remove('attGo'); }
          else if (Date.now() - st.inq > 15000) { chrome.storage.local.remove('attGo'); dbg(''); }
        }
        return;
      }
      if (!top) return;
      const lf = name => { const L = all('a,li,span,div,button,strong,em,b,p,td').filter(e => e.children.length <= 1 && strip(txt(e)) === name); return L.filter(e => !L.some(o => o !== e && e.contains(o))); };   // 같은 이름이 겹쳐 있으면 가장 안쪽 글자 칸만
      const mh = lf('경영지원'), inMega = e => { let c = e.parentElement; for (let n = 0; c && n < 5 && c !== document.body && c !== document.documentElement; n++, c = c.parentElement) if (mh.some(x => c.contains(x))) return true; return false; };
      /* ① 학적 화면에 들어온 뒤: 왼쪽 사이드 메뉴의 출결관리(머리) → 그 아래 출결관리(항목) */
      const left = byName('출결관리', r => r.left < 270 && r.top > 100);
      if (left.length >= 2) { clickOnce('좌측출결관리', left[1], 4000); return; }
      if (left.length === 1) { clickOnce('출결관리펼침', left[0], 6000); return; }
      const nav = byName('학급담임', r => r.top < 100);
      if ((nTry['출결관리'] || 0) >= 2 && (nTry['학급담임'] || 0) < 2 && nav.length) { clickOnce('학급담임', nav[0], 5000); return; }   // 직접 눌러도 안 넘어가면 메뉴판을 먼저 열어 봄
      /* ② 메뉴판: 마우스를 올려야만 열리는 방식이면 가짜 클릭으로는 안 열릴 수 있어서, 보이지 않아도 '기본학적관리' 바로 뒤의 '출결관리' 링크를 직접 누름
         (교육활동신청관리 아래 같은 이름과 헷갈리지 않게 학적 칸의 것만) */
      for (const base of lf('기본학적관리').filter(inMega)) {
        let c = base.parentElement, hit = null;
        for (let n = 0; c && n < 5 && !hit; n++, c = c.parentElement) hit = lf('출결관리').find(e => c.contains(e) && e !== base && (base.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) && !e.contains(base));
        if (hit) { if (Date.now() - (lastAt['출결관리'] || 0) > 6000) clickHidden('출결관리', hit); return; }
      }
      if (nav.length) clickOnce('학급담임', nav[0], 5000);
    } finally { busy = false; }
  }

  function launcher() {
    if (window.top !== window || !chrome.runtime || !chrome.runtime.id) return;
    chrome.storage.local.get(['put', 'attGo', 'attDbg'], o => {
      const ok = o.put && o.put.list && o.put.list.length && o.put.date && !document.getElementById('ssnBox');
      if (!ok) { if (goBtn) { goBtn.remove(); goBtn = null; } return; }
      const going = !!(o.attGo && o.attGo.t + 90000 > Date.now());
      if (!goBtn || !document.contains(goBtn)) {
        goBtn = document.createElement('button'); goBtn.id = 'ssnAGo'; goBtn.type = 'button';
        goBtn.style.cssText = 'position:fixed;left:22px;bottom:134px;z-index:2147483000;display:flex;align-items:center;gap:8px;height:48px;padding:0 18px 0 8px;border-radius:24px;border:0;background:#2a3a52;color:#fff;font:700 14px/1 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.28);cursor:pointer';
        goBtn.onclick = () => chrome.storage.local.set({ attGo: { t: Date.now() }, attDbg: '' }, () => { goBtn.lastChild.textContent = '찾아가는 중…'; });
        document.body.appendChild(goBtn);
      }
      goBtn.innerHTML = `<img src="${icon}" alt="" style="width:34px;height:34px;border-radius:50%;background:#ffd84d">${going ? '찾아가는 중… ' + (o.attDbg || '') : '쌤 노트 출결 열기 · ' + String(o.put.date).slice(5)}`;
    });
  }
  setInterval(() => { try { launcher(); tick(); } catch (e) {} }, 800);
})();
