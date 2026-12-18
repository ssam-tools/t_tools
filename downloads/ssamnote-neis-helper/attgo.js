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
    ['pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'pointermove', 'mousemove', 'pointerdown', 'mousedown', 'focus', 'pointerup', 'mouseup', 'click'].forEach(t => {
      if (t === 'focus') { try { el.focus && el.focus(); } catch (e) {} return; }
      el.dispatchEvent(/^pointer/.test(t) && window.PointerEvent ? new PointerEvent(t, Object.assign({ pointerId: 1, isPrimary: true }, o)) : new MouseEvent(t, o));
    });
    return true;
  }
  /* 마우스를 올린 것처럼만 (누르지 않음) — 학급담임 메뉴판은 올려야 열림 */
  function hover(el) {
    if (!el) return; const r = el.getBoundingClientRect(), o = { bubbles: true, cancelable: true, view: window, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
    ['pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'pointermove', 'mousemove'].forEach(t => el.dispatchEvent(/^pointer/.test(t) && window.PointerEvent ? new PointerEvent(t, Object.assign({ pointerId: 1, isPrimary: true }, o)) : new MouseEvent(t, o)));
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
  function stopWith(m) { chrome.storage.local.remove(['attGo', 'attHand', 'attDiag']); chrome.storage.local.set({ attMsg: { t: Date.now(), m } }); dbg(''); }
  const key0 = () => { const o = { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true }; document.dispatchEvent(new KeyboardEvent('keydown', o)); document.dispatchEvent(new KeyboardEvent('keyup', o)); };   // 열린 달력 닫기
  /* 날짜 칸 오른쪽(120px 안, 같은 줄)의 단추 두 개 = [−][+] — 왼쪽 것이 하루 앞, 오른쪽 것이 하루 뒤 */
  function stepBtns(dc) {
    const r = dc.getBoundingClientRect(), cy = r.top + r.height / 2;
    const B = all('[class*="cl-button"],button,[role=button]').filter(b => { if (!vis(b) || dc.contains(b) || /dateinput/.test(cls(b))) return false; const q = b.getBoundingClientRect(); return q.left >= r.right - 2 && q.left - r.right < 120 && Math.abs(q.top + q.height / 2 - cy) < 16 && q.width < 60 && /^[\s\-−－+＋]*$/.test(txt(b)); })   // 글자가 없거나 −/+ 인 작은 단추만
      .filter((b, i, a) => !a.some(o => o !== b && o.contains(b))).sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    return B.length >= 2 ? { minus: B[0], plus: B[1] } : null;
  }
  /* 주말·공휴일을 지나갈 때 뜨는 나이스 [알림] '…에 해당하는 시간표를 확인 하세요'만 [확인]으로 닫음 (다른 알림은 건드리지 않음) */
  async function closeTTNotice(wait) {
    /* 알림 창의 모양(class)과 상관없이: '시간표를 확인' 글이 보이는 곳에서 위로 올라가며 [확인] 단추를 찾아 누름 */
    const find = () => {
      const msg = all('div,span,p,td,li,pre').filter(e => vis(e) && e.children.length <= 3 && /시간표를\s*확인/.test(txt(e)) && txt(e).length < 200)[0];
      if (!msg) return null;
      for (let c = msg.parentElement, n = 0; c && n < 10; c = c.parentElement, n++) {
        const ok = all('button,[role=button],[class*="cl-button"],a,div,span', c).filter(e => vis(e) && e.children.length <= 1 && txt(e) === '확인')[0];
        if (ok) return clickable(ok);
      }
      return null;
    };
    let closed = 0;
    for (let t = 0; t <= (wait || 0) && closed < 5; t += 150) {
      const ok = find();
      if (ok) { press(ok); closed++; await sleep(250); t = -150; continue; }
      if (t < (wait || 0)) await sleep(150);
    }
    return closed;
  }
  /* 달력에서 그날을 한 번에 누르기 — 하루씩 넘기면 지나가는 주말·공휴일마다 알림이 떠서 느리고 막힘 */
  /* 달력 머리의 '년·월' 글자: '2027년 1월' · '2027. 01' · '2027.01' · '1월' 모두 */
  const MON_RE = /^((\d{4})\s*(년|\.|-|\/)?\s*)?(\d{1,2})\s*(월|\.)?$/;
  const ymOf = el => { const m = txt(el).match(/(\d{4})\s*(?:년|\.|-|\/|\s)\s*(\d{1,2})(?!\d)/); return m && +m[2] >= 1 && +m[2] <= 12 ? [+m[1], +m[2]] : null; };
  async function pickByCalendar(dc, inp, want) {
    const w = dayNo(want); if (w == null) return false;
    const btn = dc.querySelector('[class*="dateinput-button"]'); if (!btn) return false;
    const [wy, wm, wd] = [+want.slice(0, 4), +want.slice(5, 7), +want.slice(8, 10)];
    press(btn); await sleep(350);
    const r0 = dc.getBoundingClientRect(), bad = new Set();
    let calNote = '';
    for (let step = 0; step < 16; step++) {
      /* 달력 팝업: 숫자 칸이 28개 이상인 작은 상자 중 '년·월' 글자가 든 것 */
      const heads = all('div,span,td,th,b,strong,a,button').filter(e => vis(e) && e.children.length <= 3 && (/\d{4}/.test(txt(e)) || /월$/.test(txt(e))) && MON_RE.test(txt(e).replace(/\s+/g, ' ').trim()) && Math.abs(e.getBoundingClientRect().left - r0.left) < 400 && e.getBoundingClientRect().top > r0.top - 300);
      const mon = heads.find(e => !heads.some(o => o !== e && e.contains(o))) || heads[0];
      if (!mon) { calNote = '달 이름 못 찾음'; break; }
      let pop = mon.parentElement; for (let n = 0; pop && n < 8; n++, pop = pop.parentElement) if (all('*', pop).filter(e => e.children.length === 0 && /^\d{1,2}$/.test(txt(e))).length >= 28) break;
      if (!pop) { calNote = '날짜 칸 못 찾음'; break; }
      { const pr = pop.getBoundingClientRect(); if (pop.contains(dc) || pr.width > 460 || pr.height > 460 || pr.width < 120) { calNote = '달력 크기 이상'; break; } }   // 달력 팝업만 (출결 표·학생 번호를 잘못 누르지 않게)
      const ym = ymOf(mon) || ymOf(pop); if (!ym) { calNote = '년·월 읽기 실패'; break; }
      const diff = (wy * 12 + wm) - (ym[0] * 12 + ym[1]);
      if (diff !== 0) {
        /* 달 넘기기: 달 이름과 같은 줄의 작은 단추 중 '달 이름에 가장 가까운 것'(바깥쪽 «·»는 한 해씩 넘기는 단추일 수 있음).
           누른 뒤 실제로 1달 움직였는지 보고, 12달(한 해)이나 엉뚱하게 움직이면 그 단추는 빼고 다른 것을 씀 */
        const mr = mon.getBoundingClientRect(), cy = mr.top + mr.height / 2;
        const arrows = all('*', pop).filter(e => vis(e) && !bad.has(e) && e !== mon && !mon.contains(e) && !e.contains(mon) && Math.abs(e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2 - cy) < 14 && e.getBoundingClientRect().width < 44 && !/\d/.test(txt(e)))
          .filter((e, i, a) => !a.some(o => o !== e && e.contains(o)));
        const left = arrows.filter(e => e.getBoundingClientRect().right <= mr.left + 2).sort((x, y) => y.getBoundingClientRect().right - x.getBoundingClientRect().right);
        const right = arrows.filter(e => e.getBoundingClientRect().left >= mr.right - 2).sort((x, y) => x.getBoundingClientRect().left - y.getBoundingClientRect().left);
        /* 12달 이상 차이 나면 바깥쪽(한 해) 단추가 있으면 그것부터 */
        const side = diff < 0 ? left : right, ar = Math.abs(diff) >= 12 && side.length >= 2 ? side[side.length - 1] : side[0];
        if (!ar) { calNote = '달 넘기는 단추 못 찾음(왼' + left.length + '·오' + right.length + ')'; break; }
        press(ar); await sleep(320);
        const ym2 = ymOf(pop) || ymOf(mon), moved = ym2 ? (ym2[0] * 12 + ym2[1]) - (ym[0] * 12 + ym[1]) : 0;
        if (!moved || Math.sign(moved) !== Math.sign(diff) || Math.abs(moved) > Math.abs(diff)) bad.add(ar);   // 안 움직였거나 지나쳤으면 다음엔 다른 단추
        continue;
      }
      /* 그 달의 칸: 앞뒤 달의 흐린 칸이 섞여 있어도 '1'부터 순서대로 센 자리 */
      const cells = all('*', pop).filter(e => e.children.length === 0 && vis(e) && /^\d{1,2}$/.test(txt(e)) && !mon.contains(e) && !(e.compareDocumentPosition(mon) & Node.DOCUMENT_POSITION_FOLLOWING));
      const i1 = cells.findIndex(e => txt(e) === '1'), cell = i1 >= 0 ? cells[i1 + wd - 1] : null;
      if (!cell || +txt(cell) !== wd) { calNote = '날짜 칸 순서 이상'; break; }
      press(cell); await sleep(350);
      if (await closeTTNotice(700)) return 'holiday';   // 고른 그날에 '시간표를 확인' 알림 = 시간표 없는 날
      if (dayNo(inp.value) === w) return true;
      calNote = '눌렀는데 일자 칸이 ' + (inp.value || '').replace(/\D/g, '').slice(0, 8) + '(으)로 남음'; break;
    }
    /* 진단(달력 모양만 — 학생·교사 정보 없음): 멈춤 단추를 누르면 복사됨 */
    try { const mon = all('div,span,td,th,b,strong,a,button').find(e => vis(e) && /\d{4}/.test(txt(e)) && e.children.length <= 3 && Math.abs(e.getBoundingClientRect().top - r0.top) < 400 && MON_RE.test(txt(e).replace(/\s+/g, ' ').trim()));
      chrome.storage.local.set({ attDiag: '[쌤 노트 달력 진단] ' + (calNote || '16번 넘겨도 못 닿음') + ' · 원하는 날 ' + want + '\n머리: ' + oh(mon && mon.parentElement, 900) }); } catch (e) {}
    key0(); await sleep(150);
    return false;
  }
  const dayNo = s => { const d = digits(s); if (d.length < 8) return null; return Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8)) / 86400000; };
  async function stepDate(dc, inp, want) {
    const sb = stepBtns(dc), w = dayNo(want); if (!sb || w == null) return false;
    for (let n = 0; n < 45; n++) {
      const c = dayNo(inp.value); if (c == null) return false;
      if (c === w) return true;
      if (Math.abs(c - w) > 40) return false;   // 너무 멀면 글자 입력으로
      press(c > w ? sb.minus : sb.plus); await sleep(280);
      const nt = await closeTTNotice(600);   // 토·일·공휴일을 지나면 '시간표를 확인' 알림이 뜸 → 닫고 계속
      if (nt && dayNo(inp.value) === w) return 'holiday';
      if (dayNo(inp.value) === c) { await sleep(400); if (dayNo(inp.value) === c) return false; }   // 눌러도 날짜가 안 바뀌면 그 단추가 아님 → 멈추고 글자 입력으로
    }
    return dayNo(inp.value) === w;
  }
  /* 막혔을 때 진단: 메뉴 링크의 모양(태그·class·href·onclick 등 속성)만 — 학생·교사 정보는 없음 */
  const oh = (e, n) => e ? e.outerHTML.replace(/\s+/g, ' ').slice(0, n) : '-';
  function attDiag(hit) {
    const out = ['[쌤 노트 출결 찾아가기 진단]', '문서 ' + location.host + location.pathname + ' · 프레임 ' + (window.top === window ? '최상위' : '안쪽') + ' · iframe ' + all('iframe').length + '개'];
    const st = getComputedStyle(hit), r = hit.getBoundingClientRect();
    out.push('보임: display=' + st.display + ' visibility=' + st.visibility + ' 크기=' + Math.round(r.width) + 'x' + Math.round(r.height) + ' 위치=' + Math.round(r.left) + ',' + Math.round(r.top));
    out.push('글자 칸: ' + oh(hit, 300)); out.push('바깥1: ' + oh(hit.parentElement, 500)); out.push('바깥2: ' + oh(hit.parentElement && hit.parentElement.parentElement, 700));
    const a = hit.closest('a'); if (a) out.push('링크 href=' + (a.getAttribute('href') || '') + ' onclick=' + (a.getAttribute('onclick') || '') + ' target=' + (a.getAttribute('target') || ''));
    const nav = byName('학급담임', r2 => r2.top < 100)[0]; out.push('학급담임: ' + oh(nav && (nav.closest('li') || nav.parentElement), 500));
    return out.join('\n');
  }
  const nTry = {};
  /* 보이지 않는(마우스를 올려야 열리는) 메뉴 링크도 누를 수 있게: 링크 자체 click()과 안쪽 글자 이벤트를 함께 */
  function clickHidden(name, el) {
    const k = nTry[name] = (nTry[name] || 0) + 1; lastAt[name] = Date.now(); lastClick = Date.now();
    const a = el.closest('a,[role=menuitem],button') || el;
    try { press(el); } catch (e) {}
    const li = el.closest('li');
    if (k % 3 === 0 && li) { try { press(li); li.click(); } catch (e) {} } else if (k % 2 === 0) { try { a.click(); } catch (e) {} } else { try { press(a); } catch (e) {} }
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
    const o = await new Promise(r => chrome.storage.local.get(['attGo', 'put', 'attDiag'], r)), g = o.attGo, P = o.put;
    if (!g) { st = { dateTry: 0, inq: 0, opened: 0 }; return; }
    if (g.t + 180000 < Date.now() || !P || !P.date) { chrome.storage.local.remove(['attGo', 'attHand']); return; }
    if (Date.now() - lastClick < 1500) return;
    busy = true;
    try {
      const top = window.top === window;
      if (reached()) {
        const dc = dateField(), inp = dc && (dc.querySelector('input') || dc);
        const wd = new Date(P.date + 'T00:00:00Z').getUTCDay();
        if (wd === 0 || wd === 6) { stopWith('보낸 날짜(' + P.date.slice(5) + ')가 ' + (wd ? '토' : '일') + '요일이에요 — 쌤 노트 날짜를 확인해 주세요'); return; }
        if (inp && dayNo(inp.value) !== dayNo(P.date)) {
          if (st.dateFail) return;   // 선생님이 날짜를 고르면 다음 차례에 [조회]부터 이어서 함
          st.dateTry++; lastClick = Date.now(); dbg('일자 맞추는 중');
          /* 1순위 달력에서 한 번에, 2순위 [−][+] 하루씩. 칸에 글자를 직접 넣는 방식은 화면 글자만 바뀌고 나이스 안쪽 값은 안 바뀔 수 있어 쓰지 않음 */
          let r = await pickByCalendar(dc, inp, P.date);
          if (!r) { key0(); await sleep(200); r = await stepDate(dc, inp, P.date); }
          if (r === 'holiday') { stopWith(P.date.slice(5) + '은(는) 나이스에 시간표가 없는 날(공휴일·휴업일)이에요 — 날짜를 확인해 주세요'); return; }
          if (!r && st.dateTry >= 2) { st.dateFail = true; chrome.storage.local.set({ attHand: 2 }); }
          return;
        }
        if (o.attHand === 2) chrome.storage.local.set({ attHand: 0 });
        if (await closeTTNotice(0)) return;   // 남아 있는 '시간표 확인' 알림부터 닫기
        if (!st.inq) { const b = inquiryBtn(); if (b) { st.inq = Date.now(); lastClick = Date.now(); press(b); dbg('[조회] 누름'); } return; }
        if (Date.now() - st.inq > 2200 && (all('[role=row]').length > 3 || Date.now() - st.inq > 9000)) {   // 조회 결과가 뜰 시간을 준 뒤 🦉 출결 넣기 창을 엶 (넣기는 선생님이 누름)
          const nb = document.getElementById('ssnBtn');
          if (nb && !document.getElementById('ssnBox')) { nb.click(); await sleep(400); }
          const go = document.querySelector('#ssnBox [data-a=go]');   // 🦉 창의 [넣기] — 선생님 대신 눌러 줌 (저장·출결마감은 누르지 않음)
          if (go && !go.disabled) { go.click(); chrome.storage.local.remove(['attGo', 'attHand', 'attDiag']); dbg(''); }
          else if (go) { dbg('넣기 창의 경고를 확인해 주세요'); chrome.storage.local.remove(['attGo', 'attHand']); }
          else if (Date.now() - st.inq > 15000) { chrome.storage.local.remove(['attGo', 'attHand']); dbg(''); }
        }
        return;
      }
      if (!top) return;
      const lf = name => { const L = all('a,li,span,div,button,strong,em,b,p,td').filter(e => e.children.length <= 1 && strip(txt(e)) === name); return L.filter(e => !L.some(o => o !== e && e.contains(o))); };   // 같은 이름이 겹쳐 있으면 가장 안쪽 글자 칸만
      const mh = lf('경영지원'), inMega = e => { let c = e.parentElement; for (let n = 0; c && n < 5 && c !== document.body && c !== document.documentElement; n++, c = c.parentElement) if (mh.some(x => c.contains(x))) return true; return false; };
      /* ① 학적 화면에 들어온 뒤: 왼쪽 사이드 메뉴의 출결관리(머리) → 그 아래 출결관리(항목) */
      const left = byName('출결관리', r => r.left < 270 && r.top > 100);
      if (left.length && o.attHand) chrome.storage.local.set({ attHand: 0 });
      if (left.length >= 2) { clickOnce('좌측출결관리', left[1], 4000); return; }
      if (left.length === 1) { clickOnce('출결관리펼침', left[0], 6000); return; }
      /* ①-2 접혀 있거나 가려진 왼쪽 메뉴 나무(Cleopatra sidenavigation): 진단(2026-12-18)으로 확인한 구조
         <a class="cl-folder cl-level-1 cl-sidenavigation-item" data-itemid="002001_AMMIS30062" title="출결관리"> 아래에 같은 이름의 항목(폴더 아님)이 있음.
         학급담임(<li class="cl-navigationbar-item" data-itemid="002001">)의 번호로 시작하는 나무 안의 것만 씀 → 다른 메뉴의 같은 이름과 헷갈리지 않음.
         왼쪽 메뉴는 가짜 클릭도 받으므로(이미 확인), 보이지 않아도 항목을 직접 누름 */
      const navLi = all('li.cl-navigationbar-item').find(li => strip(txt(li)) === '학급담임' || strip(li.textContent) === '학급담임');
      const pid = navLi && navLi.getAttribute('data-itemid');
      const inTree = e => !pid || String(e.getAttribute('data-itemid') || '').indexOf(pid + '_') === 0;
      const folders = all('a.cl-sidenavigation-item.cl-folder[title="출결관리"]').filter(inTree);
      for (const f of folders) {
        const box = f.closest('[role=listitem]');
        let leaf = box && Array.from(box.querySelectorAll('a.cl-sidenavigation-item[title="출결관리"]')).find(e => e !== f && !/cl-folder/.test(cls(e)));
        if (!leaf) {   // 하위 항목이 나란히(평평하게) 있는 경우: 폴더 바로 뒤부터 다음 같은 단계 폴더 전까지
          const lv = (cls(f).match(/cl-level-(\d+)/) || [])[1], items = all('a.cl-sidenavigation-item'), i = items.indexOf(f);
          for (let j = i + 1; j < items.length; j++) { const l2 = (cls(items[j]).match(/cl-level-(\d+)/) || [])[1]; if (lv && l2 && +l2 <= +lv) break; if (items[j].getAttribute('title') === '출결관리' && !/cl-folder/.test(cls(items[j]))) { leaf = items[j]; break; } }
        }
        if (leaf) { if (Date.now() - (lastAt['나무출결관리'] || 0) > 4000) { const k2 = nTry['나무출결관리'] = (nTry['나무출결관리'] || 0) + 1; lastAt['나무출결관리'] = Date.now(); lastClick = Date.now(); press(k2 % 2 ? (leaf.querySelector('.cl-text') || leaf) : leaf); dbg("왼쪽 '출결관리' 누름(" + k2 + '회)'); } if ((nTry['나무출결관리'] || 0) < 4) return; }
        else if (f.getAttribute('aria-expanded') !== 'true') { if (Date.now() - (lastAt['나무펼침'] || 0) > 4000) { lastAt['나무펼침'] = Date.now(); lastClick = Date.now(); press(f.querySelector('.cl-text') || f); dbg("왼쪽 '출결관리' 펼침"); } return; }
      }
      /* ①-3 학급담임 메뉴판(navigationbar)의 펼침 목록: 같은 나무 번호를 가진 보이는 '출결관리' */
      const pop = all('[data-itemid]').filter(e => vis(e) && inTree(e) && !/sidenavigation/.test(cls(e)) && (e.getAttribute('title') === '출결관리' || strip(txt(e)) === '출결관리'))[0];
      if (pop) { clickOnce('메뉴판출결관리', pop.querySelector('.cl-text') || pop, 4000); return; }
      /* ② 메뉴판 → 학적 칸의 '출결관리' ('기본학적관리' 바로 뒤의 것 — 교육활동신청관리 아래 같은 이름과 헷갈리지 않게)
         한 번 시도 = 학급담임에 마우스 올리기 → 메뉴판이 열리면 출결관리에 올린 뒤 누르기 → 안 열리면 숨은 링크를 직접 누르기.
         4번 해도 안 넘어가면 더 누르지 않고 '출결관리만 직접 눌러 주세요'로 바꿈 (선생님이 누르면 그다음부터 다시 자동) */
      const nav = byName('학급담임', r => r.top < 100)[0];
      const findHit = () => { for (const base of lf('기본학적관리').filter(inMega)) { let c = base.parentElement, h = null; for (let n = 0; c && n < 5 && !h; n++, c = c.parentElement) h = lf('출결관리').find(e => c.contains(e) && e !== base && (base.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) && !e.contains(base)); if (h) return h; } return null; };
      if ((nTry['출결관리'] || 0) >= 4) { const h = findHit(); if (h && !o.attDiag) chrome.storage.local.set({ attDiag: attDiag(h) }); chrome.storage.local.set({ attHand: 1 }); return; }
      if (Date.now() - (lastAt['출결관리'] || 0) < 5000) return;
      lastAt['출결관리'] = Date.now(); lastClick = Date.now(); const k = nTry['출결관리'] = (nTry['출결관리'] || 0) + 1;
      if (nav) { hover(nav); await sleep(700); }
      let hit = findHit();
      if (!hit && nav && k >= 2) { press(nav); await sleep(800); hit = findHit(); }   // 올리기로 안 열리면 학급담임을 한 번 눌러 봄
      if (!hit) { dbg('메뉴판에서 출결관리를 못 찾음(' + k + '회)'); return; }
      if (k === 1) {   // 1회: 이 공간에서 마우스처럼
        if (vis(hit)) hover(hit); press(hit);   // 안쪽 글자 칸을 누르면 링크까지 올라감 (두 번 누르지 않게 한 곳만)
        nTry['출결관리'] = k; dbg("'출결관리' 누름(1회)");
      } else {   // 2회부터: 페이지 쪽(mainclick.js)에서 누름 — javascript: 링크·페이지 스크립트 메뉴용. 2·4회는 링크 누르기, 3회는 jQuery 방식
        if (vis(hit)) hover(hit);
        hit.setAttribute('data-ssn-go', '1'); window.postMessage({ src: 'ssn-main', act: 'click', mode: k === 3 ? 'jq' : 'a' }, '*');
        dbg("'출결관리' 누름(" + k + '회 · 페이지 쪽)');
      }
    } finally { busy = false; }
  }

  function launcher() {
    if (window.top !== window || !chrome.runtime || !chrome.runtime.id) return;
    chrome.storage.local.get(['put', 'attGo', 'attDbg', 'attDiag', 'attHand', 'attMsg'], o => {
      const ok = o.put && o.put.list && o.put.list.length && o.put.date && !document.getElementById('ssnBox');
      if (!ok) { if (goBtn) { goBtn.remove(); goBtn = null; } return; }
      const going = !!(o.attGo && o.attGo.t + 180000 > Date.now());
      if (!goBtn || !document.contains(goBtn)) {
        goBtn = document.createElement('button'); goBtn.id = 'ssnAGo'; goBtn.type = 'button';
        goBtn.style.cssText = 'position:fixed;left:22px;bottom:134px;z-index:2147483000;display:flex;align-items:center;gap:8px;height:48px;padding:0 18px 0 8px;border-radius:24px;border:0;background:#2a3a52;color:#fff;font:700 14px/1 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.28);cursor:pointer';
        goBtn.onclick = () => chrome.storage.local.get(['attGo', 'attDiag'], x => {
          if (x.attGo && x.attGo.t + 180000 > Date.now()) {   // 진행 중에 누르면 = 멈추기 (막혀 있었으면 진단도 복사)
            if (x.attDiag) try { navigator.clipboard.writeText(x.attDiag); } catch (e) {}
            stopWith(x.attDiag ? '멈췄어요 · 진단을 복사했어요' : '멈췄어요');
          } else chrome.storage.local.set({ attGo: { t: Date.now() }, attDbg: '', attDiag: '', attHand: 0, attMsg: null }, () => { goBtn.lastChild.textContent = '찾아가는 중…'; });
        });
        document.body.appendChild(goBtn);
      }
      goBtn.innerHTML = `<img src="${icon}" alt="" style="width:34px;height:34px;border-radius:50%;background:#ffd84d">${going && o.attHand === 2 ? '일자를 직접 골라 주세요 · [조회]부터 이어서 해요 (누르면 멈춤)' : going && o.attHand ? '출결관리만 직접 눌러 주세요 · 나머지는 이어서 해요 (누르면 멈춤)' : going ? '찾아가는 중… ' + (o.attDbg || '') + ' · 누르면 멈춤' : o.attMsg && o.attMsg.t + 20000 > Date.now() ? '⚠ ' + o.attMsg.m : '쌤 노트 출결 열기 · ' + String(o.put.date).slice(5)}`;
    });
  }
  setInterval(() => { try { launcher(); tick(); } catch (e) {} }, 800);
})();
