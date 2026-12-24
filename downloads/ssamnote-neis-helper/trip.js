/* 쌤 노트 나이스 도우미 — 출장 신청 칸 채우기 (0.2.0 시험판)
   나이스 [출장신청] 창(개인출장관리 → 신청)에서만 🦉 단추가 나타납니다.
   채우는 것: 출장종류 · 기간(날짜·시·분) · 출장지 · 출장목적 · 이동사항 · 공용차량 · 여비지급하지않음.
   하지 않는 것: [상신]은 누르지 않습니다(코드에서 막아 둠). [승인요청]과 개인결재선 '출장' 고르기는 선생님이 패널의 단추를 눌렀을 때만 합니다. (찾아가기: 왼쪽 메뉴 '복무'·'개인출장관리'와 목록의 [신청]만 누름) 성명·연락처·사용자ID는 읽지 않습니다.
   보낸 자료는 이 PC의 확장 저장 공간에 30분만 두고, 다 넣으면 지웁니다. 어디로도 전송하지 않습니다.
   출결(neis.js)과는 완전히 따로 동작합니다. 나이스 화면이 바뀌면 아래 FIND 한 곳만 고칩니다. */
(function () {
  'use strict';
  if (window.__ssamTrip) return; window.__ssamTrip = 1;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const txt = el => (el && (el.innerText || el.textContent) || '').replace(/\s+/g, ' ').trim();
  const vis = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const all = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const cls = el => String(el && el.className && el.className.baseVal != null ? el.className.baseVal : (el && el.className) || '');
  /* 열린 그림자 영역(shadow root) 안까지 찾기 — 왼쪽 메뉴가 그 안에 있을 수 있어서 */
  const allDeep = (sel, root) => { const out = []; const walk = r => { out.push(...r.querySelectorAll(sel)); r.querySelectorAll('*').forEach(e => { if (e.shadowRoot) walk(e.shadowRoot); }); }; walk(root || document); return out; };
  /* 같은 종류 부품 안쪽 조각(단추·아이콘·안쪽 칸)은 빼고 바깥 부품만 */
  const tops = (sel, root) => all(sel, root).filter(e => !/button|spin|item|popup|icon/.test(cls(e)) && !(e.parentElement && e.parentElement.closest(sel)));
  const clean = s => String(s == null ? '' : s).replace(/^[*\s]*(필수입력)?[*\s]*/, '').trim();

  /* ── 사람처럼 누르고 넣기 (나이스가 '입력됐다'고 알도록 이벤트를 모두 보냄) ── */
  function press(el) {
    if (!el) return false; const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const o = { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y, button: 0 };
    ['pointerover', 'pointerenter', 'mouseover', 'pointerdown', 'mousedown', 'focus', 'pointerup', 'mouseup', 'click'].forEach(t => {
      if (t === 'focus') { try { el.focus && el.focus(); } catch (e) {} return; }
      el.dispatchEvent(/^pointer/.test(t) && window.PointerEvent ? new PointerEvent(t, Object.assign({ pointerId: 1, isPrimary: true }, o)) : new MouseEvent(t, o));
    });
    return true;
  }
  function typeInto(inp, v) {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    inp.focus(); set.call(inp, v); ['input', 'change', 'keyup', 'blur'].forEach(t => inp.dispatchEvent(new Event(t, { bubbles: true })));
  }
  const key = (el, k, code) => ['keydown', 'keyup'].forEach(t => (el || document).dispatchEvent(new KeyboardEvent(t, { key: k, code: code || k, keyCode: k === 'Enter' ? 13 : k === 'ArrowDown' ? 40 : k === 'ArrowUp' ? 38 : 27, which: k === 'Enter' ? 13 : k === 'ArrowDown' ? 40 : k === 'ArrowUp' ? 38 : 27, bubbles: true, cancelable: true })));

  /* 메뉴 이름 읽기: 보이는 글자가 없으면 alt·title·aria-label·value·::before 글자까지 */
  const labelOf = e => {
    let t = txt(e); if (t) return t;
    for (const a of ['alt', 'title', 'aria-label', 'value', 'data-name', 'data-title', 'data-text']) { const v = e.getAttribute && e.getAttribute(a); if (v && v.trim()) return v.replace(/\s+/g, ' ').trim(); }
    try { for (const ps of ['::before', '::after']) { const c = getComputedStyle(e, ps).content; if (c && c !== 'none' && c !== 'normal' && c !== '""') { const v = c.replace(/^["']|["']$/g, '').trim(); if (/[가-힣]/.test(v)) return v; } } } catch (er) {}
    return '';
  };
  /* ── 화면 찾기 규칙 (나이스 화면이 바뀌면 여기만 고침) ── */
  const FIND = {
    /* [출장신청] 창: 제목 '출장신청'과 '출장목적' 이름표가 함께 있는 창(또는 문서) */
    dialog() {
      const D = all('[class*="cl-dialog"]').filter(e => vis(e) && /출장신청/.test(txt(e)) && /출장목적/.test(txt(e)));
      if (D.length) return D.sort((a, b) => a.getBoundingClientRect().width * a.getBoundingClientRect().height - b.getBoundingClientRect().width * b.getBoundingClientRect().height)[0];
      const t = document.body ? txt(document.body) : '';
      return /출장신청/.test(t) && /출장목적/.test(t) && /출장종류/.test(t) && /승인요청/.test(t) ? document.body : null;
    },
    /* 이름표 글자(앞의 '*'·'필수입력' 뺌) → 그 글자 칸들. 같은 글자가 '비공개여부' 체크 이름표로도 있어 후보를 모두 돌려줌 */
    labels(lab, root) {
      return all('label,span,div,th,td', root).filter(e => vis(e) && e.children.length <= 1 && clean(txt(e)) === lab && !e.closest('[role=gridcell],[class*="cl-grid"]'))
        .sort((a, b) => a.getBoundingClientRect().width - b.getBoundingClientRect().width);
    },
    label(lab, root) { return FIND.labels(lab, root)[0] || null; },
    /* 이름표 오른쪽 같은 줄에서 가장 가까운 입력 부품 — 후보 이름표마다 찾아 처음 성공한 것 (체크 이름표는 옆에 글 칸이 없어 건너뜀) */
    ctl(lab, root, kinds) {
      const sel = kinds || '[class*="cl-combobox"],[class*="cl-dateinput"],[class*="cl-inputbox"],[class*="cl-checkbox"],input';
      for (const L of FIND.labels(lab, root)) {
        const r = L.getBoundingClientRect(), cy = r.top + r.height / 2;
        const c = tops(sel, root).filter(e => vis(e) && Math.abs(e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2 - cy) < 18 && e.getBoundingClientRect().left >= r.right - 2)
          .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)[0];
        if (c) return c;
      }
      return null;
    },
    input(c) { return c ? (c.tagName === 'INPUT' ? c : c.querySelector('input')) : null; },
    /* 기간 목록: '출장기본정보' 제목보다 위에 있는 날짜 칸 둘과 시·분 콤보 넷 */
    period(root) {
      const head = FIND.label('출장기본정보', root), lim = head ? head.getBoundingClientRect().top : Infinity;
      const inUp = e => vis(e) && e.getBoundingClientRect().top < lim && !!e.closest('[role=row],[role=gridcell],[class*="cl-grid"]');
      const dates = tops('[class*="cl-dateinput"]', root).filter(inUp).sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
      const combos = tops('[class*="cl-combobox"]', root).filter(e => inUp(e) && !e.closest('[class*="cl-dateinput"]')).sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
      return { dates, combos };
    },
    /* 개인출장관리 목록 화면: 제목 '개인출장관리'와 '출장 목록'이 함께 보이고 신청 창은 아닐 때 */
    listScreen() {
      const t = document.body ? txt(document.body) : '';
      return /개인출장관리/.test(t) && /출장\s?목록/.test(t) && !FIND.dialog() && !!FIND.newBtn();
    },
    /* 목록의 [신청] 단추 — 글자가 정확히 '신청'인 것만 ([변경신청]·[대리신청]·[승인요청]은 아님) */
    newBtn() {
      /* 글자 '신청'이 있는 칸 → 실제 눌리는 단추(role=button / cl-button)로 올라감. 가려진 탭의 같은 이름은 화면 한가운데 점검으로 거름 */
      const hit = e => { const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (e.contains(t) || t.contains(e)); };
      const c = all('button,[role=button],[class*="cl-button"],div,span,a').filter(e => vis(e) && e.children.length <= 1 && txt(e) === '신청' && !e.closest('[class*="cl-dialog"]') && hit(e))
        .map(e => e.closest('[role=button],button,[class*="cl-button"]') || e);
      const bar = c.filter(b => { const p = b.parentElement && b.parentElement.closest('[class*="cl-layout"]'); return p && /변경신청/.test(txt(p)); });
      return (bar.length ? bar : c).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0] || null;
    },
    /* 왼쪽 메뉴: 나이스 메뉴는 <a role="menuitem" title="복무">이고 글자 뒤에 안 보이는 ' 0단계 메뉴항목' 글자가 붙어 있어서
       title이 이름과 같거나, 그 꼬리를 뗀 글자가 같은 것을 찾음 (화면 왼쪽 320px 안, 보이는 것만) */
    menuItem(name) {
      const strip = t => String(t || '').replace(/\s*\d+\s*단계\s*메뉴\s?항목\s*$/, '').trim();
      const L = allDeep('[role=menuitem],a[class*="sidenavigation"],a,li,span,div,button,img,input,i,em,b,strong,label,p,td').filter(e => { const r = e.getBoundingClientRect(); return vis(e) && r.left < 320 && r.top > 60 && (e.getAttribute('title') === name || (e.children.length <= 4 && (strip(txt(e)) === name || strip(labelOf(e)) === name))); });
      const mi = L.filter(e => e.getAttribute('role') === 'menuitem' || /sidenavigation/.test(cls(e)));
      return (mi.length ? mi : L).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top || a.getBoundingClientRect().left - b.getBoundingClientRect().left)[0] || FIND.menuByContent(name);
    },
    /* 보이는 글자(innerText)로 안 잡힐 때: 부품 안의 글자 전체(textContent)가 이름과 같은 가장 작은 부품 */
    menuByContent(name) {
      const n = x => String(x || '').replace(/[\s\u200b]+/g, '');
      return allDeep('*').filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.left < 320 && r.top > 60 && e.children.length <= 3 && n(e.textContent) === n(name); })
        .sort((a, b) => a.getBoundingClientRect().width * a.getBoundingClientRect().height - b.getBoundingClientRect().width * b.getBoundingClientRect().height)[0] || null;
    },
    checked(c) { if (!c) return false; return /checked|selected/.test(cls(c)) || !!(c.querySelector && (c.querySelector('input:checked') || c.querySelector('[class*="cl-checked"]'))) || c.getAttribute('aria-checked') === 'true'; }
  };

  /* 날짜 칸: 값을 한 번에 넣어서 안 되면 한 글자씩 키 입력처럼 넣고, 그래도 안 되면 숫자만 넣어 봄 (나이스 날짜 칸이 어느 쪽을 받는지 몰라서) */
  const digits = x => String(x == null ? '' : x).replace(/\D/g, '');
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
    key(inp, 'Enter'); inp.dispatchEvent(new Event('change', { bubbles: true })); inp.dispatchEvent(new Event('blur', { bubbles: true })); await sleep(250);
  }
  async function setDate(dc, v) {
    const i = FIND.input(dc); if (!i) return false; const ok = () => digits(i.value) === digits(v);
    typeInto(i, v); await sleep(250); if (ok()) return true;
    await typeKeys(i, v); if (ok()) return true;
    await typeKeys(i, digits(v)); return ok();
  }
  /* 콤보에서 글자로 고르기: 펼침 목록의 글자를 누르고, 안 되면 키보드 ↑↓Enter */
  async function pickCombo(cb, want) {
    const cur = () => { const i = FIND.input(cb); return ((i && i.value) || txt(Array.from(cb.querySelectorAll('[class*="cl-text"],[class*="cl-output"]')).filter(e => !/button/.test(cls(e)))[0] || null) || txt(cb)).trim(); };
    const same = () => cur() === want || cur().replace(/^0/, '') === String(want).replace(/^0/, '');
    if (same()) return true;
    const btn = cb.querySelector('[class*="cl-combobox-button"]') || cb;
    const items = () => all('*').filter(e => vis(e) && !cb.contains(e) && e.children.length <= 1 && txt(e) === want && !e.closest('[role=row],[role=grid],#ssnTBox,#ssnTBtn'));
    press(btn); for (let w = 0; w < 8 && !items().length; w++) await sleep(150);
    const it = items().sort((a, b) => (/item|option/.test(cls(b)) ? 1 : 0) - (/item|option/.test(cls(a)) ? 1 : 0))[0];
    if (it) { press(it); await sleep(250); }
    if (!same()) {   // 키보드: 맨 위로 올린 뒤 한 칸씩 내려가며 글자가 같아지면 Enter
      const tg = FIND.input(cb) || cb; try { tg.focus(); } catch (e) {}
      for (let k = 0; k < 10; k++) key(tg, 'ArrowUp'); await sleep(80);
      for (let k = 0; k < 14 && !same(); k++) { key(tg, 'ArrowDown'); await sleep(80); }
      key(tg, 'Enter'); await sleep(250);
    }
    key(document, 'Escape'); await sleep(150);
    return same();
  }

  /* ── 🦉 단추와 확인 창 ── */
  const css = `#ssnTBtn{position:fixed;left:22px;bottom:22px;z-index:2147483000;display:flex;align-items:center;gap:8px;height:48px;padding:0 18px 0 8px;border:0;border-radius:999px;background:#2a3a52;color:#fff;font:700 15px/1 "Malgun Gothic",sans-serif;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.3)}
#ssnTBtn img{width:34px;height:34px;border-radius:50%;background:#ffd84d}
#ssnTBox{position:fixed;left:22px;bottom:82px;z-index:2147483000;width:400px;max-height:70vh;overflow:auto;background:#fff;color:#18202b;border-radius:14px;box-shadow:0 16px 48px rgba(0,0,0,.3);font:14px/1.5 "Malgun Gothic",sans-serif;padding:14px 16px}
#ssnTBox h3{margin:0 0 4px;font-size:16px}#ssnTBox .s{color:#5a6676;font-size:12.5px}#ssnTBox table{width:100%;border-collapse:collapse;margin:8px 0;font-size:13px}
#ssnTBox td,#ssnTBox th{border-bottom:1px solid #e3e8ee;padding:4px;text-align:left;vertical-align:top}#ssnTBox .w{color:#b3261e;font-weight:700}#ssnTBox .ok{color:#1d6b45;font-weight:700}
#ssnTBox .r{display:flex;gap:8px;justify-content:flex-end;margin-top:10px}#ssnTBox button{height:36px;padding:0 14px;border-radius:9px;border:1px solid #cfd7e1;background:#fff;font:inherit;font-weight:700;cursor:pointer}
#ssnTBox button.p{background:#2a3a52;border-color:#2a3a52;color:#fff}.ssnTHit{outline:3px solid #f0a93b!important;background:#fff6d6!important}`;
  const icon = chrome.runtime.getURL('icons/icon48.png');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let box = null, btn = null;
  function mount() {
    const D = FIND.dialog();
    if (!D) { if (btn) { btn.remove(); btn = null; } if (box) { box.remove(); box = null; } return; }   // 창이 닫히면 단추도 없앰
    if (btn && document.contains(btn)) return;
    if (!document.getElementById('ssnTStyle')) { const st = document.createElement('style'); st.id = 'ssnTStyle'; st.textContent = css; document.head.appendChild(st); }
    btn = document.createElement('button'); btn.id = 'ssnTBtn'; btn.type = 'button'; btn.innerHTML = `<img src="${icon}" alt="">쌤 노트 출장 넣기`;
    btn.onclick = () => {
      if (box && !document.contains(box)) box = null;
      if (box) { box.remove(); box = null; return; }
      try { if (!chrome.runtime || !chrome.runtime.id) throw 0; open(); }
      catch (e) { alert('쌤 노트 나이스 도우미가 새로 설치·새로고침됐어요. 이 나이스 탭을 F5로 새로고침한 뒤 다시 눌러 주세요.'); }
    };
    document.body.appendChild(btn);
  }
  /* ── 찾아가기: 로그인된 나이스 탭에서 🦉를 누르면 복무 → 개인출장관리 → [신청] 창을 열고 칸을 채움.
     누르는 것은 왼쪽 메뉴·목록의 [신청]뿐이며 [승인요청]·[상신]·결재선은 누르지 않습니다. 로그인은 다루지 않습니다. ── */
  let goBtn = null, lastClick = 0, goBusy = false, diagSent = 0;
  const att = { '복무': 0, '개인출장관리': 0, '신청': 0 }, lastAt = {};
  const clickable = e => e.closest('button,[role=button],[class*="cl-button"]') || e;
  const dbg = m => chrome.storage.local.set({ tripDbg: m });
  /* 막혔을 때 쓰는 진단: 메뉴 글자 주변 부품의 모양만 (선생님 이름·번호 같은 값은 없음) */
  function diag() {
    const sh = e => { const r = e.getBoundingClientRect(); return e.tagName.toLowerCase() + '.' + cls(e).replace(/cl-unselectable|cl-writingmode-horizontal-tb/g, '').trim().slice(0, 50) + ' ch' + e.children.length + ' ' + (vis(e) ? 'V' : 'h') + ' [' + [r.left, r.top, r.width, r.height].map(Math.round).join(',') + ']' + (e.getAttribute('aria-expanded') ? ' exp=' + e.getAttribute('aria-expanded') : '') + (e.getAttribute('role') ? ' role=' + e.getAttribute('role') : ''); };
    const out = ['프레임: ' + (window.top === window ? '최상위' : 'iframe') + ' ' + location.pathname.slice(0, 40)];
    out.push('iframe들: ' + (Array.from(document.querySelectorAll('iframe,frame')).slice(0, 8).map(f => { let same = 'cross'; try { same = f.contentDocument ? 'same' : 'cross'; } catch (e) {} const r = f.getBoundingClientRect(); return (f.getAttribute('src') || '(src없음)').split('?')[0].slice(0, 50) + ' ' + same + ' [' + [r.left, r.top, r.width, r.height].map(Math.round).join(',') + ']'; }).join(' | ') || '없음'));
    out.push('그림자영역 ' + all('*').filter(e => e.shadowRoot).length + '곳 · canvas ' + document.querySelectorAll('canvas').length + '개');
    ['승인사항', '권한관리', '복무', '인사', '급여'].forEach(n => out.push('글자 ' + n + ': 보통 ' + all('*').filter(e => e.children.length === 0 && txt(e).indexOf(n) >= 0).length + ' · 그림자 포함 ' + allDeep('*').filter(e => e.children.length === 0 && txt(e).indexOf(n) >= 0).length));
    const leaves = allDeep('*').filter(e => vis(e) && e.children.length === 0 && e.getBoundingClientRect().left < 330 && e.getBoundingClientRect().top > 330 && e.getBoundingClientRect().top < 900).slice(0, 40);
    out.push('왼쪽 아래 부품 ' + leaves.length + '개: ' + leaves.map(e => { const r = e.getBoundingClientRect(); return e.tagName.toLowerCase() + '.' + cls(e).replace(/cl-unselectable|cl-writingmode-horizontal-tb/g, '').trim().slice(0, 28) + '「' + (txt(e) || '-').slice(0, 8) + '」' + (labelOf(e) && !txt(e) ? '라벨「' + labelOf(e).slice(0, 8) + '」' : '') + '@' + Math.round(r.top); }).join(' · '));
    const ics = all('[class*="cl-expand-icon"]').filter(vis).sort((x, y) => x.getBoundingClientRect().top - y.getBoundingClientRect().top);
    if (ics[1]) { const h = e => e ? e.outerHTML.replace(/\s+/g, ' ').replace(/style="[^"]*"/g, '').slice(0, 420) : '-'; out.push('둘째 펼침 아이콘 줄: ' + h(ics[1].parentElement)); out.push('그 바깥: ' + h(ics[1].parentElement && ics[1].parentElement.parentElement)); out.push('줄 글자(textContent) 12개: ' + ics.slice(0, 12).map(i => ((i.parentElement && i.parentElement.textContent) || '-').replace(/\s+/g, ' ').trim().slice(0, 10)).join(' / ')); }
    ['복무', '개인출장관리', '신청'].forEach(n => {
      const L = allDeep('*').filter(e => txt(e) === n).sort((x, y) => x.getBoundingClientRect().width * x.getBoundingClientRect().height - y.getBoundingClientRect().width * y.getBoundingClientRect().height).slice(0, 4);
      out.push(n + ': ' + (L.length ? L.map(e => sh(e) + ' ← ' + (e.parentElement ? sh(e.parentElement) : '')).join(' | ') : '없음') + ' · 포함 ' + all('*').filter(e => e.children.length === 0 && txt(e).indexOf(n) >= 0).length + '곳');
    });
    return out.join('\n');
  }
  function launcher() {
    if (window.top !== window || !chrome.runtime || !chrome.runtime.id) return;
    chrome.storage.local.get(['trip', 'tripGo', 'tripDbg'], o => {
      const ok = o.trip && o.trip.exp > Date.now() && !FIND.dialog();
      if (!ok) { if (goBtn) { goBtn.remove(); goBtn = null; } return; }
      if (!document.getElementById('ssnTStyle')) { const st = document.createElement('style'); st.id = 'ssnTStyle'; st.textContent = css; document.head.appendChild(st); }
      const going = !!(o.tripGo && o.tripGo.t + 90000 > Date.now()), stuck = going && o.tripGo.t + 14000 < Date.now();
      if (!goBtn || !document.contains(goBtn)) {
        goBtn = document.createElement('button'); goBtn.id = 'ssnTGo'; goBtn.type = 'button'; goBtn.style.cssText = 'position:fixed;left:22px;bottom:78px;z-index:2147483000;display:flex;align-items:center;gap:8px;height:48px;padding:0 18px 0 8px;border:0;border-radius:999px;background:#2a3a52;color:#fff;font:700 15px/1 "Malgun Gothic",sans-serif;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.3)';
        goBtn.onclick = () => chrome.storage.local.get(['tripGo', 'tripDiag'], x => {
          if (x.tripGo && x.tripGo.t + 14000 < Date.now()) {   // 막혔을 때 한 번 더 누르면 진단을 복사
            const t = (x.tripDiag || '') + '\n' + diag(); try { navigator.clipboard.writeText(t); } catch (e) {}
            goBtn.lastChild.textContent = '진단을 복사했어요 — 대화창에 붙여 넣어 주세요';
          } else chrome.storage.local.set({ tripGo: { t: Date.now() }, tripDiag: '' }, () => { goBtn.lastChild.textContent = '찾아가는 중…'; });
        });
        document.body.appendChild(goBtn);
      }
      goBtn.innerHTML = `<img src="${icon}" alt="" style="width:34px;height:34px;border-radius:50%;background:#ffd84d">${stuck ? '못 찾았어요 · 눌러서 진단 복사' : going ? '찾아가는 중… ' + (o.tripDbg || '') : '쌤 노트 출장 열기'}`;
    });
  }
  /* 메뉴 글자를 누를 때: 글자 → 바깥 칸 → 그 바깥 칸 순서로 눌러 봄 (어느 쪽이 눌리는 칸인지 몰라서) */
  function clickName(name, el) {
    const chain = [el, el.parentElement, el.parentElement && el.parentElement.parentElement].filter(Boolean), tgt = chain[att[name] % chain.length];
    att[name]++; lastAt[name] = Date.now(); lastClick = Date.now(); press(tgt); if (name === '신청' && att[name] > 1) { try { (el.querySelector('a') || el).click(); } catch (e) {} } dbg("'" + name + "' 누름(" + att[name] + '회)');
  }
  async function driveTick() {
    if (goBusy || !chrome.runtime || !chrome.runtime.id) return;
    const o = await new Promise(r => chrome.storage.local.get(['tripGo', 'trip', 'tripDiag'], r)), g = o.tripGo, P = o.trip;
    if (!g) { att['복무'] = att['개인출장관리'] = att['신청'] = 0; diagSent = 0; return; }
    if (g.t + 90000 < Date.now() || !P || P.exp < Date.now()) { chrome.storage.local.remove('tripGo'); return; }
    goBusy = true;
    try {
      if (FIND.dialog()) { chrome.storage.local.remove('tripGo'); mount(); await new Promise(r => open(true, r)); return; }
      if (g.t + 12000 < Date.now() && !diagSent && (window.top === window || FIND.menuItem('복무') || FIND.menuItem('개인출장관리') || FIND.listScreen())) { diagSent = 1; chrome.storage.local.set({ tripDiag: (o.tripDiag || '') + '\n' + diag() }); }
      if (Date.now() - lastClick < 2500) return;
      if (FIND.listScreen()) { clickName('신청', FIND.newBtn()); return; }
      const mi = FIND.menuItem('개인출장관리'); if (mi) { clickName('개인출장관리', mi); return; }
      const m = FIND.menuItem('복무'); if (m && m.getAttribute('aria-expanded') !== 'true' && Date.now() - (lastAt['복무'] || 0) > 5000) clickName('복무', m);   // 열린 메뉴를 다시 닫지 않게 5초 간격
    } finally { goBusy = false; }
  }
  const KIND_LABEL = { in: '국내출장(관내)', out: '국내출장(관외)', abroad: '국외출장', train: '출장(연수)' };
  const hm = (h, m) => String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  function open(auto, done) {
    chrome.storage.local.get('trip', o => {
      const P = o.trip; box = document.createElement('div'); box.id = 'ssnTBox'; document.body.appendChild(box);
      if (!P || !P.exp || P.exp < Date.now()) {
        if (P) chrome.storage.local.remove('trip');   // 만료된 자료는 지움
        box.innerHTML = '<h3>🦉 넣을 출장이 없어요</h3><p class="s">쌤 노트 → 출장 신청에서 [나이스로 보내기]를 먼저 눌러 주세요. (보낸 자료는 30분 뒤 저절로 지워져요)</p><div class="r"><button data-a="x">닫기</button></div>';
        box.onclick = e => { if (e.target.dataset.a === 'x') { box.remove(); box = null; } }; if (done) done(); return;
      }
      box.innerHTML = `<h3>🦉 출장 ${esc(P.from)}${P.to !== P.from ? ' ~ ' + esc(P.to) : ''}</h3><div class="s">넣은 뒤 칸을 눈으로 확인하세요. <b>최종 [상신]은 선생님이 직접</b> 누릅니다. 결재선은 건드리지 않아요.</div>
        <table><tr><th>출장종류</th><td>${esc(KIND_LABEL[P.kind])}</td></tr><tr><th>기간</th><td>${esc(P.from)} ${esc(P.t1)} ~ ${esc(P.to)} ${esc(P.t2)}</td></tr>
        <tr><th>출장지</th><td>${esc(P.place)}</td></tr><tr><th>출장목적</th><td>${esc(P.purpose)}</td></tr>${P.move ? `<tr><th>이동사항</th><td>${esc(P.move)}</td></tr>` : ''}
        ${P.tel ? `<tr><th>연락처</th><td>${esc(P.tel.replace(/(\d+)-?(\d{2})(\d{2})-?(\d{4})$/, '$1-**$3-$4'))}</td></tr>` : ''}${P.car ? '<tr><th>공용차량</th><td>이용</td></tr>' : ''}${P.nofee ? '<tr><th>여비</th><td>지급하지 않음</td></tr>' : ''}</table><div id="ssnTLog"></div>
        <div class="r"><button data-a="scan">화면 구조 점검</button><button data-a="x">닫기</button><button class="p" data-a="go">넣기</button></div>`;
      box.onclick = async e => {
        const a = e.target.dataset && e.target.dataset.a; if (!a) return;
        if (a === 'x') { box.remove(); box = null; }
        if (a === 'scan') scan();
        if (a === 'go') { e.target.disabled = true; await fill(P); }
        if (a === 'appr') { e.target.disabled = true; await approve(); }
      };
      if (auto) fill(P).then(async ng => { if (!ng && box) { const b = box.querySelector('[data-a=appr]'); if (b) b.disabled = true; await approve(); } if (done) done(); });   // 열기 단추로 온 경우: 칸이 모두 들어갔으면 승인요청→결재선 '출장'→[지정]까지 이어서 (상신은 막혀 있음)
      else if (done) done();
    });
  }
  const log = (m, good) => { const L = box && box.querySelector('#ssnTLog'); if (L) L.insertAdjacentHTML('beforeend', `<div class="${good ? 'ok' : 'w'}">${good ? '✓' : '⚠'} ${esc(m)}</div>`); };

  /* ── 승인요청 → 개인결재선 '출장' 고르기 (선생님이 패널의 단추를 눌렀을 때만).
     여기서 멈춥니다: 결재선이 맞는지 확인하고 최종 [상신]은 선생님이 직접 누릅니다. [상신]·결재·삭제·회수 단추는 코드에서 누르지 못하게 막아 둡니다. ── */
  const BLOCK = /^(상신|재상신|결재|결재요청|삭제|회수|기결취소|행삭제|기간삭제)$/;
  function safePress(el) { const t = txt(el); if (BLOCK.test(t)) throw new Error('"' + t + '" 단추는 누르지 않아요'); return press(clickable(el)); }
  const dlgBy = (re, need) => all('[class*="cl-dialog"]').filter(e => vis(e) && re.test(txt(e)) && (!need || btnIn(e, need))).sort((a, b) => a.getBoundingClientRect().width * a.getBoundingClientRect().height - b.getBoundingClientRect().width * b.getBoundingClientRect().height)[0] || null;
  const btnIn = (root, name) => all('button,[role=button],[class*="cl-button"],div,span', root).filter(e => vis(e) && e.children.length <= 1 && txt(e) === name)[0] || null;
  async function waitFor(fn, ms) { for (let t = 0; t < ms; t += 250) { const v = fn(); if (v) return v; await sleep(250); } return null; }
  async function takeNotice() {   // 나이스 [알림] 창이 뜨면 글을 읽고 [확인]으로 닫음
    const A = dlgBy(/알림/); if (!A || /기안문서상신|출장신청|결재선/.test(txt(A).slice(0, 12))) return '';
    const msg = txt(A).replace(/^알림\s*/, '').replace(/\s*확인$/, '').slice(0, 60); const ok = btnIn(A, '확인'); if (ok) { press(clickable(ok)); await sleep(300); } return msg || '알림';
  }
  async function approve() {
    const D = FIND.dialog(); if (!D) return log('출장신청 창을 찾지 못했어요');
    try {
      { const ti = FIND.input(FIND.ctl('연락처', D, '[class*="cl-inputbox"],input')); if (ti && !/\d{7}/.test(String(ti.value).replace(/\D/g, ''))) return log('연락처 칸이 비어 있어요 — 연락처를 적은 뒤 다시 [승인요청 → 결재선]을 눌러 주세요'); }
      const hit = e => { const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (e.contains(t) || t.contains(e)); };
      const cand = all('button,[role=button],[class*="cl-button"],div,span,a', D).filter(e => vis(e) && e.children.length <= 1 && txt(e) === '승인요청' && hit(e));
      const b = cand.length ? (cand[0].closest('[role=button],button,[class*="cl-button"]') || cand[0]) : btnIn(D, '승인요청');
      if (!b) return log('[승인요청] 단추를 찾지 못했어요 — 직접 눌러 주세요');
      let A = null, note = '';
      /* 누르는 곳을 바꿔 가며 최대 3번: 단추 → 안쪽 글자 링크 → 글자 칸 (한 번 눌러 창이 뜨면 거기서 멈춤) */
      const tries = [() => press(b), () => { const a = b.querySelector('a') || b; a.click(); }, () => press(b.querySelector('.cl-text') || b)];
      for (let k = 0; k < tries.length && !A && !note; k++) {
        tries[k]();
        for (let t = 0; t < 5000 && !A && !note; t += 300) { await sleep(300); A = dlgBy(/기안문서상신/, '개인결재선'); if (!A) note = await takeNotice(); }
      }
      if (note) return log('나이스 알림: ' + note + ' — 칸을 확인하고 다시 눌러 주세요');
      if (!A) {   // 열린 창 머리글자만 알려 줌(값은 읽지 않음)
        const heads = all('[class*="cl-dialog"]').filter(vis).map(e => txt(e).slice(0, 25)).filter(Boolean).slice(0, 4).join(' | ');
        return log('상신 창이 안 열렸어요 — 지금 열린 창: ' + (heads || '없음') + ' · 나이스 안내가 떴는지 확인해 주세요');
      }
      log('승인요청: 상신 창이 열렸어요', true);
      const pb = btnIn(A, '개인결재선'); if (!pb) return log('[개인결재선] 단추를 찾지 못했어요 — 직접 눌러 주세요');
      safePress(pb);
      const S = await waitFor(() => dlgBy(/개인\s?결재선\s?지정/, '지정'), 5000); if (!S) return log('개인결재선 창이 안 열렸어요 — 직접 눌러 주세요');
      const row = await waitFor(() => all('*', S).filter(e => vis(e) && e.children.length === 0 && txt(e) === '출장')[0], 4000);
      if (!row) return log("개인결재선 목록에서 '출장'을 찾지 못했어요 — 직접 골라 주세요");
      press(row); await sleep(700);
      if (/데이터를\s?조회/.test(txt(S))) { ['mousedown', 'mouseup', 'click', 'dblclick'].forEach(ty => row.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, detail: 2 }))); await sleep(900); }
      if (/데이터를\s?조회/.test(txt(S))) return log("'출장' 행을 눌렀지만 결재선 내용이 안 떴어요 — 직접 '출장'을 눌러 내용을 확인하고 [지정]을 눌러 주세요");
      const ap = ['지정', '적용', '선택'].map(n => btnIn(S, n)).filter(Boolean)[0];
      if (!ap) return log("'출장' 결재선을 골랐어요. [지정] 단추를 직접 눌러 주세요 (단추를 못 찾음)");
      const open2 = () => dlgBy(/개인\s?결재선\s?지정/, '지정');
      const apBtn = clickable(ap), apTry = [() => safePress(ap), () => { const a = apBtn.querySelector('a') || apBtn; a.click(); }, () => press(apBtn.querySelector('.cl-text') || apBtn)];
      for (let k = 0; k < apTry.length; k++) {
        apTry[k]();
        /* [지정] 뒤에 '위임결재자지정' 창이 뜨는 경우(결재자가 위임 중): 누구를 결재자로 할지는 선생님이 고름 — 내용은 읽지 않고 멈춤 */
        { const dg = await waitFor(() => dlgBy(/위임\s?결재자\s?지정/, '취소'), 2000); if (dg) return log('위임결재자지정 창이 떴어요 — [원결재자로 지정] 또는 [결재자 지정]은 선생님이 직접 골라 주세요. 그 뒤 상신 창에서 결재선을 확인하고 [상신]을 눌러 주세요', true); }
        { const nt = await takeNotice(); if (nt) return log('나이스 알림: ' + nt + ' — 결재선을 직접 확인해 주세요'); }
        if (!open2()) break;
      }
      if (open2()) { const heads = all('[class*="cl-dialog"]').filter(vis).map(e => txt(e).slice(0, 14)).filter(Boolean).slice(0, 4).join(' | '); return log("'출장' 결재선을 골랐지만 [지정]이 먹지 않았어요 (열린 창: " + heads + ") — 직접 [지정]을 눌러 주세요"); }
      log("결재선 '출장'을 불러왔어요. 결재선이 맞는지 확인하고 최종 [상신]은 선생님이 직접 누르세요.", true);
    } catch (e) { log('멈췄어요: ' + e.message); }
  }
  /* ── 넣기 ── */
  async function fill(P) {
    const D = FIND.dialog(); if (!D) { log('출장신청 창을 찾지 못했어요'); return; }
    let ok = 0, ng = 0; const rep = (m, good) => { good ? ok++ : ng++; log(m, good); };
    try {
      /* 1) 출장종류 */
      const kc = FIND.ctl('출장종류', D, '[class*="cl-combobox"]');
      if (!kc) rep('출장종류 칸을 찾지 못했어요 — 직접 골라 주세요', false);
      else { const got = await pickCombo(kc, KIND_LABEL[P.kind]); rep(got ? '출장종류: ' + KIND_LABEL[P.kind] : '출장종류를 못 골랐어요 — 직접 골라 주세요', got); }
      kc && kc.classList.add('ssnTHit');
      /* 2) 기간 — 날짜 칸 둘 + 시·분 콤보 넷 (기본값은 오늘 08:30~16:30) */
      const per = FIND.period(D);
      if (per.dates.length >= 2 && per.combos.length >= 4) {
        const set = [[per.dates[0], P.from], [per.dates[1], P.to]];
        const dOk = [];
        for (const [dc, v] of set) dOk.push(await setDate(dc, v));
        const want = [P.t1.slice(0, 2), P.t1.slice(3), P.t2.slice(0, 2), P.t2.slice(3)];
        let miss = [];
        for (let k = 0; k < 4; k++) { if (!(await pickCombo(per.combos[k], want[k]))) miss.push(['시작 시', '시작 분', '종료 시', '종료 분'][k]); }
        const got = per.dates.map(d => (FIND.input(d) || {}).value || txt(d));
        const dateOk = digits(got[0]) === digits(P.from) && digits(got[1]) === digits(P.to);
        rep(dateOk && !miss.length ? `기간: ${P.from} ${P.t1} ~ ${P.to} ${P.t2}` : `기간이 다 안 들어갔어요 (${[dateOk ? '' : '날짜(나이스 칸 값: ' + got.join(' / ') + ')', miss.join('·')].filter(Boolean).join(', ')}) — 직접 확인해 주세요`, dateOk && !miss.length);
        per.dates.forEach(d => d.classList.add('ssnTHit'));
      } else rep('기간 칸을 찾지 못했어요 — 직접 넣어 주세요', false);
      /* 3) 글 칸: 이미 값이 있으면 덮어쓰지 않음 */
      for (const [lab, v] of [['출장지', P.place], ['출장목적', P.purpose], ['이동사항', P.move]]) {
        if (!v) continue;
        const c = FIND.ctl(lab, D, '[class*="cl-inputbox"],input'), i = FIND.input(c);
        if (!i) { rep(lab + ' 칸을 찾지 못했어요 — 직접 적어 주세요', false); continue; }
        if (i.value && i.value.trim() && i.value.trim() !== v) { rep(lab + ': 이미 적혀 있어 그대로 뒀어요', false); continue; }
        typeInto(i, v); await sleep(150);
        if (i.value !== v) { typeInto(i, v); await sleep(150); }
        (c.classList || i.classList).add('ssnTHit'); rep(i.value === v ? lab + ' 넣음' : lab + '이(가) 안 들어갔어요 — 직접 적어 주세요', i.value === v);
      }
      /* 3-2) 연락처 — 쌤 노트 '내 연락처'를 적어 둔 경우만, 비어 있을 때만 */
      if (P.tel) {
        const i = FIND.input(FIND.ctl('연락처', D, '[class*="cl-inputbox"],input'));
        if (!i) rep('연락처 칸을 찾지 못했어요 — 직접 적어 주세요', false);
        else if (i.value && /\d/.test(i.value)) rep('연락처: 이미 적혀 있어 그대로 뒀어요', true);
        else { typeInto(i, P.tel); await sleep(200); const dg = s => String(s).replace(/\D/g, ''); if (dg(i.value) !== dg(P.tel)) { typeInto(i, dg(P.tel)); await sleep(200); } rep(dg(i.value) === dg(P.tel) ? '연락처 넣음' : '연락처가 안 들어갔어요 — 직접 적어 주세요', dg(i.value) === dg(P.tel)); }
      }
      /* 4) 체크칸 */
      for (const [lab, on] of [['공용차량 이용여부', P.car], ['여비지급하지않음', P.nofee]]) {
        if (!on) continue;
        const c = FIND.ctl(lab, D, '[class*="cl-checkbox"],input[type=checkbox]');
        if (!c) { rep(lab + ' 칸을 찾지 못했어요 — 직접 체크해 주세요', false); continue; }
        if (!FIND.checked(c)) { press(c.querySelector('[class*="cl-checkbox-icon"],[class*="cl-checkbox-button"]') || c); await sleep(250); }
        rep(FIND.checked(c) ? lab + ' 체크함' : lab + ' 체크를 못 했어요 — 직접 눌러 주세요', FIND.checked(c));
      }
    } catch (e) { rep('중간에 멈췄어요: ' + e.message, false); }
    log(ok + '칸 넣었어요' + (ng ? ' · ' + ng + '건은 직접 확인해 주세요' : '') + '. 노란 칸을 확인하고 ' + (P.tel ? '' : '연락처를 적은 뒤 ') + '아래 [승인요청 → 결재선 출장]을 눌러 주세요.', !ng);
    if (box && box.querySelector('.r') && !box.querySelector('[data-a=appr]')) box.querySelector('.r').insertAdjacentHTML('afterbegin', '<button class="p" data-a="appr">승인요청 → 결재선 \'출장\'</button>');   // 칸을 확인한 뒤 선생님이 누름
    chrome.storage.local.remove(['trip', 'tripGo']);   // 한 번 넣으면 보낸 자료를 지움 (다시 하려면 쌤 노트에서 다시 보내기)
    return ng;
  }

  /* ── 화면 구조 점검 — 글자 값은 읽지 않고, 이름표·부품 모양·위치만 복사 ── */
  function scan() {
    const D = FIND.dialog() || document.body, out = [];
    ['출장종류', '공용차량 이용여부', '여비지급하지않음', '여비지급기관', '출장지', '출장목적', '이동사항', '연락처', '출장기본정보'].forEach(lab => {
      const L = FIND.label(lab, D); if (!L) { out.push(lab + ': 이름표 없음'); return; }
      const c = FIND.ctl(lab, D, /^(출장지|출장목적|이동사항|연락처)$/.test(lab) ? '[class*="cl-inputbox"],input' : null); out.push(lab + ' → ' + (c ? cls(c).replace(/cl-unselectable|cl-writingmode-horizontal-tb/g, '').trim().slice(0, 60) + ' <' + c.tagName.toLowerCase() + '>' : '옆 칸 없음'));
    });
    const per = FIND.period(D);
    out.push('기간: 날짜칸 ' + per.dates.length + ' · 콤보 ' + per.combos.length);
    out.push('창: ' + cls(D).slice(0, 60) + ' · 문서 ' + location.href.replace(/[?#].*/, '').replace(/^https?:\/\//, '').slice(0, 70) + (window.top !== window ? ' (iframe)' : ''));
    all('[class*="cl-dialog"]').filter(vis).forEach(d => out.push('창 ' + txt(d).slice(0, 10) + ' · 단추: ' + Array.from(new Set(all('button,[role=button],[class*="cl-button"]', d).filter(vis).map(e => txt(e)).filter(t => t && t.length <= 8))).join('/')));
    const t = out.join('\n'); try { navigator.clipboard.writeText(t); } catch (e) {}
    log('점검 결과를 복사했어요. 쌤 노트 대화창에 붙여 넣어 주세요 (이름·번호·연락처 같은 값은 들어 있지 않아요).', true);
  }

  setInterval(() => { try { launcher(); driveTick(); } catch (e) {} }, 800);
  mount(); new MutationObserver(() => { clearTimeout(mount.t); mount.t = setTimeout(mount, 400); }).observe(document.documentElement, { childList: true, subtree: true });
})();
