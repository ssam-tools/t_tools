/* 쌤 노트 나이스 도우미 — 나이스 쪽 (시험판 0.1)
   나이스 '출결 입력' 화면(학급담임 일일 출결)에서만 🦉 단추가 나타납니다.
   선생님이 손으로 하던 순서 그대로 한 학생씩: ① 출결구분 고르기 → ② 사유 적기 → ③ 그 학생의 교시 칸 누르기.
   [저장]·[출결마감]은 누르지 않습니다. 나이스 화면 구조를 찾는 규칙은 아래 FIND 한 곳에 모았습니다
   (나이스 화면이 바뀌면 여기만 고치면 됨 — PLAN_나이스출결 1단계에서 실제 화면으로 맞춤). */
(function () {
  'use strict';
  if (window.__ssamNeis) return; window.__ssamNeis = 1;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const txt = el => (el && (el.innerText || el.textContent) || '').replace(/\s+/g, ' ').trim();
  const vis = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const all = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const SLOT_HEAD = { hr: /^조회$/, end: /^종례$/, day: /^마감$/ };

  /* ── 화면 찾기 규칙 ── */
  const FIND = {
    /* 출결 입력 화면인지: [출결마감] 단추와 '깨끗이' 표가 함께 있음 */
    isAttendScreen() { const t = document.body ? txt(document.body) : ''; return /출결마감/.test(t) && /깨끗이/.test(t) && /조회/.test(t) && /종례/.test(t); },
    /* 조회 조건: 학년도·학년·반·일자 — 나이스는 '필수입력 학년도' 같은 이름표 오른쪽 칸(콤보박스·날짜 칸)에 값이 있음 */
    context() {
      const out = {};
      const val = lab => { const f = FIND.fieldBy(lab); if (!f) return ''; const i = f.querySelector('input'); return (i && i.value) || txt(f); };
      out.year = val('학년도'); out.grade = val('학년'); out.cls = val('반'); out.date = val('일자');
      const m = String(out.date).match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/) || String(out.date).match(/^(\d{4})(\d{2})(\d{2})$/); out.ymd = m ? m[1] + '-' + String(m[2]).padStart(2, '0') + '-' + String(m[3]).padStart(2, '0') : '';
      return out;
    },
    /* 이름표 글자(앞의 '필수입력' 빼고) → 같은 줄 오른쪽에서 가장 가까운 입력 칸 */
    fieldBy(lab) {
      const L = all('[class*="cl-output"],label,span,div').filter(e => vis(e) && e.children.length <= 1 && txt(e).replace(/^필수입력\s*/, '').replace(/^\*/, '') === lab)
        .sort((a, b) => a.getBoundingClientRect().width - b.getBoundingClientRect().width)[0];
      if (!L) return null; const r = L.getBoundingClientRect(), cy = r.top + r.height / 2;
      return all('[class*="cl-combobox"],[class*="cl-dateinput"],[class*="cl-inputbox"],[class*="cl-textinput"],input').filter(e => vis(e) && !/button|spin|increase|decrease|item|popup/.test(String(e.className)) && e.getBoundingClientRect().left >= r.right - 4 && Math.abs(e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2 - cy) < 20)
        .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)[0] || null;
    },
    /* 출결구분 고르기 (기본 '출석' 칸) — 보통 select, 아니면 펼침 목록 */
    kindBox() {
      const f = FIND.fieldBy('출결구분') || FIND.fieldBy('출결 구분');
      if (f && /combobox/.test(String(f.className))) return { type: 'cl', el: f };
      const sel = all('select').filter(s => vis(s) && Array.from(s.options).some(o => /질병결석|미인정지각/.test(o.text)))[0];
      if (sel) return { type: 'select', el: sel };
      if (f) return { type: 'cl', el: f };
      const cb = all('[class*="cl-combobox"]').filter(e => vis(e) && /^(출석|질병결석|미인정결석|기타결석|출석인정결석|질병지각|미인정지각|기타지각|출석인정지각|질병조퇴|미인정조퇴|기타조퇴|출석인정조퇴)$/.test(txt(e) || ''))[0];
      return cb ? { type: 'cl', el: cb } : null;
    },
    /* 위쪽 '사유' 입력 칸 (표 안 사유 칸이 아님) */
    reasonBox() {   // '사유' 이름표들 중 같은 줄 오른쪽에 글 칸이 있는 첫 것 (표 안 사유 칸은 제외)
      const Ls = all('label,span,th,div').filter(e => e.children.length === 0 && txt(e) === '사유' && vis(e) && !e.closest('[role=row],[role=columnheader],[class*="cl-grid"]')).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      for (const L of Ls) { const r = L.getBoundingClientRect(), cy = r.top + r.height / 2;
        const i = all('input[type=text],input:not([type])').filter(i => vis(i) && !i.closest('#ssnBox') && Math.abs(i.getBoundingClientRect().top + i.getBoundingClientRect().height / 2 - cy) < 20 && i.getBoundingClientRect().left > r.left)
          .sort((p, q) => p.getBoundingClientRect().left - q.getBoundingClientRect().left)[0]; if (i) return i; }
      return null;
    },
    /* 표 머리: 칸 이름 → 가로 위치 */
    columns() {   // 표 머리 칸만 (맨 위 [조회] 단추 같은 같은 글자는 빼려고 '1교시' 머리와 같은 높이인 것만 씀)
      const C = {}; all('th,td,div,span').filter(e => vis(e) && e.children.length <= 2).forEach(e => {
        const t = txt(e).replace(/\s/g, ''); let k = null, m;
        if (SLOT_HEAD.hr.test(t)) k = 'hr'; else if (SLOT_HEAD.end.test(t)) k = 'end'; else if (SLOT_HEAD.day.test(t)) k = 'day'; else if ((m = t.match(/^([1-7])교시/))) k = +m[1]; else if (t === '번호') k = 'no'; else if (t === '사유') k = 'rsn';
        if (k == null) return; const r = e.getBoundingClientRect(); if (r.width > 260) return; (C[k] = C[k] || []).push({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width });
      });
      const H = {}; const base = (C[1] || [])[0]; if (!base) return H; H[1] = base;
      Object.keys(C).forEach(k => { const c = C[k].filter(o => Math.abs(o.y - base.y) < 40).sort((p, q) => Math.abs(p.y - base.y) - Math.abs(q.y - base.y))[0]; if (c) H[k] = c; });
      return H;
    },
    /* 줄 안에서 그 칸(가로 위치)의 값 — 화면 높이 대신 줄 자체로 읽음 */
    rowCell(row, H, k) { if (!row || !H[k]) return null; return Array.from(row.querySelectorAll('[role=gridcell]')).filter(vis).find(g => { const r = g.getBoundingClientRect(); return H[k].x >= r.left && H[k].x <= r.right; }) || null; },
    rowVal(row, H, k) { const g = FIND.rowCell(row, H, k); if (!g) return ''; const box = g.querySelector('[class*="cl-inputbox"]') || g;
      const t = Array.from(box.querySelectorAll('[class*="cl-text"]')).filter(e => !/placeholder/.test(String(e.className))).map(e => txt(e)).join(' ').replace(/미마감/g, '').trim(); const i = box.querySelector('input'); return t || (i && i.value ? i.value.trim() : ''); },
    rowEl(no, H) { return all('[role=row]').filter(vis).find(r => FIND.rowNo(r, H) === +no) || null; },
    /* 학생 줄: 번호 칸 → 그 줄의 세로 위치 */
    rowY(no, H) {
      if (!H.no) return null;
      const row = all('[role=row]').filter(vis).find(r => { const c = Array.from(r.querySelectorAll('[role=gridcell]')).filter(vis).find(g => Math.abs(g.getBoundingClientRect().left + g.getBoundingClientRect().width / 2 - H.no.x) < H.no.w / 2 + 6); return c && (txt(c).match(/^\d+/) || [])[0] === String(no); });
      if (!row) return null; row.scrollIntoView({ block: 'center' }); const r = row.getBoundingClientRect(); return r.top + r.height / 2;
    },
    /* 그 줄의 번호 (번호 칸 글자) */
    rowNo(row, H) { if (!row || !H.no) return null; const c = Array.from(row.querySelectorAll('[role=gridcell]')).filter(vis).find(g => Math.abs(g.getBoundingClientRect().left + g.getBoundingClientRect().width / 2 - H.no.x) < H.no.w / 2 + 6); const m = c && txt(c).match(/^\d+/); return m ? +m[0] : null; },
    cellAt(x, y) { let el = document.elementFromPoint(x, y); return el; },
    cellText(x, y) {   // 그 자리의 입력 칸(cl-inputbox)이 비어 있는 안내 글자(placeholder)가 아닌 값을 가졌는지
      const box = document.elementsFromPoint(x, y).map(e => e.closest && e.closest('[class*="cl-inputbox"]')).filter(Boolean)[0];
      if (!box) return '';
      const t = Array.from(box.querySelectorAll('[class*="cl-text"]')).filter(e => !/placeholder/.test(String(e.className))).map(e => txt(e)).join(' ').replace(/미마감/g, '').trim();
      const i = box.querySelector('input'); return t || (i && i.value ? i.value.trim() : '');
    }
  };

  /* ── 사람처럼 누르고 고르기 (나이스가 '입력됐다'고 알도록 이벤트를 모두 보냄) ── */
  function press(el, x, y) {
    if (!el) return false; const r = el.getBoundingClientRect(); x = x == null ? r.left + r.width / 2 : x; y = y == null ? r.top + r.height / 2 : y;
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
  /* 열려 있는 목록이 남기는 덮개(cl-overlay)를 닫음 — 덮개가 있으면 표 칸이 눌리지 않음 */
  async function closeOverlay() {
    const popOv = () => all('[class*="cl-overlay"]').filter(e => vis(e) && !e.closest('[role=grid],[class*="cl-grid"]'));
    for (let i = 0; i < 4; i++) {
      const ov = popOv(); if (!ov.length) return true;
      ['keydown', 'keyup'].forEach(t => [document.activeElement, document].forEach(tg => tg && tg.dispatchEvent(new KeyboardEvent(t, { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true }))));
      await sleep(250); if (!popOv().length) return true;
    }
    return !popOv().length;
  }
  const stack0 = (H, slots, y) => document.elementsFromPoint(H[slots[0]].x, y).slice(0, 5).map(e => String(e.className || e.tagName).split(' ')[0].slice(0, 18)).join('>');
  const KORDER = ['출석', '질병결석', '미인정결석', '기타결석', '출석인정결석', '질병지각', '미인정지각', '기타지각', '출석인정지각', '질병조퇴', '미인정조퇴', '기타조퇴', '출석인정조퇴', '질병결과', '미인정결과', '기타결과', '출석인정결과'];
  async function chooseKind(name, depth) {
    await closeOverlay();
    const b = FIND.kindBox(); if (!b) throw new Error('출결구분 칸을 찾지 못했어요');
    if (b.type === 'select') { const o = Array.from(b.el.options).find(x => x.text.trim() === name); if (!o) throw new Error('출결구분에 "' + name + '"이(가) 없어요'); b.el.value = o.value; ['input', 'change'].forEach(t => b.el.dispatchEvent(new Event(t, { bubbles: true }))); return; }
    const btn = b.el.querySelector('[class*="cl-combobox-button"]') || b.el;
    const NAMES = /^(출석|질병결석|미인정결석|기타결석|출석인정결석|질병지각|미인정지각|기타지각|출석인정지각|질병조퇴|미인정조퇴|기타조퇴|출석인정조퇴|질병결과|미인정결과|기타결과|출석인정결과)$/;
    const items = () => { const c = b.el.getBoundingClientRect();   // 출결구분 칸 바로 아래·옆에 펼쳐진 목록만 (다른 곳의 같은 글자는 무시)
      return all('*').filter(e => { if (!vis(e) || b.el.contains(e) || e.children.length > 1 || !NAMES.test(txt(e)) || e.closest('[role=row],[role=grid],[class*="cl-grid"],#ssnBox')) return false;   /* 표 안 마감 칸 글자(예: 질병결석)는 목록이 아님 */ const r = e.getBoundingClientRect(); return r.left > c.left - 60 && r.left < c.right + 250 && ((r.top >= c.bottom - 6 && r.top < c.bottom + 500) || (r.bottom <= c.top + 6 && r.bottom > c.top - 500)); /* 화면 아래쪽이면 목록이 위로 열림 */ }); };
    const find = () => items().filter(e => txt(e) === name).sort((x, y) => (/item|option/.test(String(y.className)) ? 1 : 0) - (/item|option/.test(String(x.className)) ? 1 : 0))[0];
    let it = null;
    /* 목록 밀기: 스크롤 가능한 위쪽 칸의 scrollTop을 바꾸고, 마우스 휠 신호도 함께 보냄 (나이스 목록이 어느 쪽이든 따라오게) */
    const sig = () => items().map(e => txt(e) + Math.round(e.getBoundingClientRect().top)).join('|');
    const nudge = async dy => {
      const e0 = items()[0]; if (!e0) return false; const before = sig(); let n = e0;
      while (n && n !== document.body) { if (n.scrollHeight > n.clientHeight + 4) { n.scrollTop = Math.max(0, n.scrollTop + dy); n.dispatchEvent(new Event('scroll', { bubbles: true })); } n = n.parentElement; }
      e0.dispatchEvent(new WheelEvent('wheel', { deltaY: dy, bubbles: true, cancelable: true, view: window })); await sleep(220);
      return sig() !== before;
    };
    press(btn); for (let w = 0; w < 8 && !items().length; w++) await sleep(150);
    for (let k = 0; k < 2 && !items().length; k++) { press(btn); for (let w = 0; w < 8 && !items().length; w++) await sleep(150); }   // 목록이 늦게 열리는 때가 있어 기다렸다가, 안 열리면 다시 누름
    for (let k = 0; k < 14; k++) {   // ① 맨 위(출석)가 보일 때까지 위로
      const first = items().sort((x, y) => x.getBoundingClientRect().top - y.getBoundingClientRect().top)[0];
      if (first && txt(first) === '출석') break; if (!(await nudge(-120))) break;
    }
    it = find();
    for (let k = 0; k < 14 && !it; k++) { if (!(await nudge(100))) break; it = find(); }   // ② 아래로 내리며 찾기
    if (!it && (depth || 0) < 3) {   // 나이스 목록은 '지금 고른 것'부터 아래로 보임 → 목표가 한참 아래면 중간 것을 먼저 골라 내려감
      const ci = KORDER.indexOf(txt(b.el)), ti = KORDER.indexOf(name), vis2 = items().map(e => KORDER.indexOf(txt(e))).filter(n => n >= 0);
      const mid = vis2.filter(n => n > ci && n < ti).sort((p, q) => q - p)[0];
      if (ci >= 0 && ti > ci && mid != null) { press(all('*').filter(e => vis(e) && !b.el.contains(e) && txt(e) === KORDER[mid] && items().includes(e))[0]); await sleep(300); await closeOverlay(); return chooseKind(name, (depth || 0) + 1); }
    }
    if (!it) { const seen = items().map(e => txt(e)).filter((v, i, a) => a.indexOf(v) === i).join('/'); throw new Error('출결구분 목록에서 "' + name + '"을(를) 찾지 못했어요 (보이는 목록: ' + (seen || '없음') + ')'); }
    press(it); await sleep(250); await closeOverlay();
    if (txt(b.el) !== name && !(b.el.querySelector('input') || {}).value) throw new Error('출결구분이 "' + name + '"(으)로 바뀌지 않았어요');
  }

  /* ── 🦉 단추와 확인 창 ── */
  let box = null, btn = null;
  const css = `#ssnBtn{position:fixed;left:22px;bottom:22px;z-index:2147483000;display:flex;align-items:center;gap:8px;height:48px;padding:0 18px 0 8px;border:0;border-radius:999px;background:#2a3a52;color:#fff;font:700 15px/1 "Malgun Gothic",sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25);cursor:pointer}
#ssnBtn img{width:34px;height:34px;border-radius:50%;background:#ffd84d}
#ssnBox{position:fixed;left:22px;bottom:82px;z-index:2147483000;width:420px;max-height:70vh;overflow:auto;background:#fff;color:#18202b;border-radius:14px;box-shadow:0 16px 48px rgba(0,0,0,.3);font:14px/1.5 "Malgun Gothic",sans-serif;padding:14px 16px}
#ssnBox h3{margin:0 0 4px;font-size:16px}#ssnBox .s{color:#5a6676;font-size:12.5px}#ssnBox table{width:100%;border-collapse:collapse;margin:8px 0;font-size:13px}
#ssnBox td,#ssnBox th{border-bottom:1px solid #e3e8ee;padding:4px;text-align:left}#ssnBox .w{color:#b3261e;font-weight:700}#ssnBox .ok{color:#1d6b45;font-weight:700}
#ssnBox .r{display:flex;gap:8px;justify-content:flex-end;margin-top:10px}#ssnBox button{height:36px;padding:0 14px;border-radius:9px;border:1px solid #cfd7e1;background:#fff;font:inherit;font-weight:700;cursor:pointer}
#ssnBox button.p{background:#2a3a52;border-color:#2a3a52;color:#fff}.ssnHit{outline:3px solid #f0a93b!important;background:#fff6d6!important}`;
  const icon = chrome.runtime.getURL('icons/icon48.png');
  function mount() {
    if (btn || !FIND.isAttendScreen()) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    btn = document.createElement('button'); btn.id = 'ssnBtn'; btn.type = 'button'; btn.innerHTML = `<img src="${icon}" alt="">쌤 노트 출결 넣기`;
    btn.onclick = () => {
      if (box && !document.contains(box)) box = null;   // 나이스가 화면을 다시 그려 창이 사라진 경우 → 바로 다시 엶
      if (box) return close();
      try { if (!chrome.runtime || !chrome.runtime.id) throw 0; open(); }
      catch (e) { alert('쌤 노트 나이스 도우미가 새로 설치·새로고침됐어요. 이 나이스 탭을 F5로 새로고침한 뒤 다시 눌러 주세요.'); }
    }; document.body.appendChild(btn);
  }
  function close() { if (box) box.remove(); box = null; }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cellName = c => c === 'day' ? '하루' : (c[0] === 'hr' ? '조회' : c[0] + '교시') + (c.length > 1 ? '~' + (c[c.length - 1] === 'end' ? '종례' : c[c.length - 1] + '교시') : '');
  function open() {
    chrome.storage.local.get('put', o => {
      const P = o.put; box = document.createElement('div'); box.id = 'ssnBox'; document.body.appendChild(box);
      if (!P || !P.list || !P.list.length) { box.innerHTML = '<h3>🦉 넣을 출결이 없어요</h3><p class="s">쌤 노트 → 출결·결석계 → 나이스 탭에서 [나이스로 보내기]를 먼저 눌러 주세요.</p><div class="r"><button data-a="scan">화면 구조 점검</button><button data-a="x">닫기</button></div>'; wire(P); return; }
      const C = FIND.context(), warn = [];
      if (C.ymd && C.ymd !== P.date) warn.push(`나이스 일자(${C.ymd})와 보낸 날짜(${P.date})가 달라요`);
      if (C.grade && +C.grade !== +P.grade) warn.push(`학년이 달라요 (나이스 ${C.grade} / 쌤 노트 ${P.grade})`);
      if (C.cls && +C.cls !== +P.cls) warn.push(`반이 달라요 (나이스 ${C.cls} / 쌤 노트 ${P.cls})`);
      if (!C.ymd) warn.push('나이스 화면의 일자를 읽지 못했어요 — 날짜를 꼭 눈으로 확인해 주세요');
      box.innerHTML = `<h3>🦉 ${P.grade}학년 ${P.cls}반 ${esc(P.date)} 출결 ${P.list.length}건</h3><div class="s">이름은 나이스 화면의 이름이에요. 넣은 칸은 노랗게 표시돼요. [저장]은 선생님이 눌러 주세요.</div>
        ${warn.map(w => `<p class="w">⚠ ${esc(w)}</p>`).join('')}
        <table><tr><th>번호</th><th>구분</th><th>칸</th><th>사유</th></tr>${P.list.map(x => `<tr data-no="${x.no}"><td>${x.no}</td><td>${esc(x.kind)}</td><td>${esc(cellName(x.cells))}</td><td>${esc(x.reason || '')}</td></tr>`).join('')}</table>
        <div class="r"><button data-a="scan">화면 구조 점검</button><button data-a="scan5">5초 뒤 점검</button><button data-a="x">닫기</button><button class="p" data-a="go" ${warn.length && C.ymd && C.ymd !== P.date ? 'disabled' : ''}>넣기</button></div>`;
      wire(P);
    });
  }
  function wire(P) {
    box.addEventListener('click', async e => {
      const a = e.target.dataset && e.target.dataset.a; if (!a) return;
      if (a === 'x') close();
      if (a === 'scan') scan();
      if (a === 'scan5') { alertBox('5초 뒤에 점검해요. 그 사이 나이스 출결구분 목록을 펼쳐 두세요.'); setTimeout(scan, 5000); }
      if (a === 'go') { e.target.disabled = true; await fill(P); }
    });
  }
  /* ── 넣기 ── */
  /* 나이스 [출결마감구분] 창 */
  async function dlgClose() {   // [출결마감구분] 창을 [닫기]·×·Esc 순서로 닫음 (적용은 누르지 않음)
    for (let k = 0; k < 3 && dlg(); k++) {
      const D = dlg(), cl = all('*', D).filter(e => vis(e) && e.children.length <= 1 && txt(e) === '닫기')[0];
      if (k === 0 && cl) { press(cl); press(cl.parentElement); }
      else if (k === 1) { const x = all('[class*="close"],[aria-label*="닫기"],[title*="닫기"]', D).filter(vis)[0] || all('*', D).filter(e => vis(e) && e.children.length === 0 && /^[×✕xX]$/.test(txt(e)))[0]; if (x) press(x); }
      else ['keydown', 'keyup'].forEach(t => document.dispatchEvent(new KeyboardEvent(t, { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true })));
      await sleep(400);
    }
    return !dlg();
  }
  const dlg = () => all('[class*="cl-dialog"]').filter(e => vis(e) && /출결마감구분/.test(txt(e)))[0] || null;
  async function dlgPick(D, label) {   // 라디오 이름(질병·미인정·기타·출석인정 / 지각·조퇴·결석)을 눌러 고름
    const c = all('*', D).filter(e => vis(e) && e.children.length <= 1 && txt(e) === label);
    if (!c.length) throw new Error('창에서 "' + label + '" 선택칸을 찾지 못했어요');
    const e = c[0]; press(e); await sleep(150);
    const chk = n => { let m = n; for (let i = 0; i < 3 && m; i++, m = m.parentElement) if (/checked|selected/.test(String(m.className)) || (m.querySelector && (m.querySelector('input:checked') || m.querySelector('[class*="cl-checked"]')))) return true; return false; };
    if (!chk(e)) { press(e.parentElement); await sleep(150); }
  }
  /* 나이스 [알림] 창(확인 단추 하나) — 글을 읽고 [확인]으로 닫음 */
  async function takeAlert() {
    const A = all('[class*="cl-dialog"]').filter(e => vis(e) && /알림/.test(txt(e)) && !/출결마감구분/.test(txt(e)))[0]; if (!A) return '';
    const msg = txt(A).replace(/^알림\s*/, '').replace(/\s*확인$/, '').slice(0, 40);
    const ok = all('*', A).filter(e => vis(e) && e.children.length <= 1 && txt(e) === '확인')[0]; if (ok) { press(ok); await sleep(400); }
    return msg;
  }
  const mine = e => !!(e && e.closest && e.closest('#ssnBox,#ssnBtn'));
  async function fill(P) {
    const ok = [], fail = [], log = [];
    [box, btn].forEach(e => { if (e) e.style.display = 'none'; });   // 넣는 동안 🦉 창은 숨기고 맨 위 가운데 작은 띠로만 진행 표시
    const bar = document.createElement('div'); bar.id = 'ssnBar'; bar.style.cssText = 'position:fixed;top:6px;left:50%;transform:translateX(-50%);z-index:2147483000;background:#2a3a52;color:#fff;font:700 13px/1 "Malgun Gothic",sans-serif;padding:8px 14px;border-radius:999px;pointer-events:none'; bar.textContent = '🦉 쌤 노트 출결 넣는 중…'; document.body.appendChild(bar);   // 🦉 창이 나이스 칸을 가리지 않게 (오른쪽 종례 칸)
    try {
    const list = P.list.slice().sort((p, q) => KORDER.indexOf(p.kind) - KORDER.indexOf(q.kind) || p.no - q.no);   // 출석 → 질병결석 → … 순서로 (목록이 위로 못 올라가서)
    for (const x of list) {
      try {
        const H = FIND.columns(); let y = FIND.rowY(x.no, H); if (y == null) throw new Error(x.no + '번 줄을 찾지 못했어요');
        /* 나이스는 끝 칸 하나만 누르면 나머지가 저절로 채워짐: 결석=종례 · 지각=마지막 교시(조회만이면 조회) · 조퇴=첫 교시(종례만이면 종례) */
        /* 나이스 표가 기준: 그날 수업이 바뀌어 나이스에 없는 교시(예: 7교시→6교시)는 빼고 넣음 */
        const want = x.cells === 'day' ? ['hr'].concat([1, 2, 3, 4, 5, 6, 7].filter(n => H[n]), ['end']) : x.cells;
        const dropped = want === 'day' ? [] : want.filter(s => typeof s === 'number' && !H[s]);
        const range = want.filter(s => !(typeof s === 'number' && !H[s]));
        if (!range.length || (range.length === 1 && (range[0] === 'hr' || range[0] === 'end') && dropped.length)) throw new Error('나이스에 그 교시가 없어요 (' + dropped.join('·') + '교시) — 직접 확인해 주세요');
        const target = x.cells === 'day' ? 'end' : (range[0] === 'hr' ? range[range.length - 1] : range[0]);
        for (const s of range.concat([target])) if (!H[s]) throw new Error((s === 'hr' ? '조회' : s === 'end' ? '종례' : s + '교시') + ' 칸을 찾지 못했어요');
        const R0 = FIND.rowEl(x.no, H); const busy = range.filter(s => FIND.rowVal(R0, H, s));
        if (busy.length) throw new Error('이미 값이 있는 칸이 있어 건너뜀 (' + busy.map(k => (k === 'hr' ? '조회' : k === 'end' ? '종례' : k + '교시') + ':' + FIND.rowVal(R0, H, k).slice(0, 4)).join(', ') + ')');
        /* 출결구분을 고르고 끝 칸을 누름. 혹시 나이스가 [출결마감구분] 창을 열면 그 창에서 구분·종류·사유를 넣고 [적용] */
        await dlgClose();
        await takeAlert();
        await chooseKind(x.kind);
        { const am = await takeAlert(); if (am) { await chooseKind(x.kind); const am2 = await takeAlert(); if (am2) throw new Error('나이스 알림: ' + am2); } }
        { const rb = FIND.reasonBox(); if (rb) { typeInto(rb, x.reason || ''); await sleep(120); if (x.reason && rb.value !== x.reason) { rb.focus(); rb.select && rb.select(); typeInto(rb, x.reason); await sleep(120); } } }   // 학생마다 새로 찾음 (나이스가 칸을 다시 그리면 옛 칸은 안 먹음)
        await closeOverlay();
        await dlgClose();
        if (dlg()) throw new Error('나이스에 창이 떠 있어서 멈춤 (창을 닫고 새로고침 후 다시)');
        const mk = String(x.kind).match(/^(질병|미인정|기타|출석인정)(결석|지각|조퇴|결과)$/); if (!mk) throw new Error('"' + x.kind + '"은(는) 창으로 넣을 수 없는 구분이에요');
        /* 구분을 고르는 사이 표가 움직일 수 있으니 누르기 직전에 줄 위치를 다시 잡고, 누를 칸이 그 번호 줄인지 꼭 확인 */
        /* '결과'는 끝 칸 하나가 아니라 선생님이 고른 교시 칸을 하나씩 누름 (누르면 그 교시에 질병결과 등이 들어가고 마감에 표시됨) */
        const targets = mk[2] === '결과' ? range.filter(n => typeof n === 'number') : [target];
        for (const tg of targets) {
          y = FIND.rowY(x.no, H); if (y == null) throw new Error(x.no + '번 줄을 다시 찾지 못해 멈춤');
          const X = H[tg].x, stack = document.elementsFromPoint(X, y).filter(e => !mine(e) && !/overlay/.test(String(e.className)) && e !== document.documentElement && e !== document.body).slice(0, 4);
          const el = stack.find(e => e.closest('[class*="cl-inputbox"]')) || stack[0], gc = el && (el.closest('[role=gridcell]') || el);
          if (gc && gc.closest('[role=row]') && FIND.rowNo(gc.closest('[role=row]'), H) !== +x.no) throw new Error('누를 칸이 ' + x.no + '번 줄이 아니라서 멈춤 (다른 학생 보호)');
          if (!gc || !gc.closest('[role=row]')) throw new Error((tg === 'end' ? '종례' : tg === 'hr' ? '조회' : tg + '교시') + ' 칸이 가려져 있어요 (나이스 창을 넓혀 주세요)');
          let D = null;
          const tries = [() => press(el, X, y), () => stack.forEach(e => press(e, X, y)), () => press(gc, X, y)];
          for (let t = 0; t < tries.length && !D; t++) { tries[t](); for (let w = 0; w < 8 && !D; w++) { await sleep(150); D = dlg(); if (!D && FIND.cellText(X, y)) break; } if (FIND.cellText(X, y)) break; }
          if (gc) gc.classList.add('ssnHit');
          if (D) {
            try {
              await dlgPick(D, mk[1]); await dlgPick(D, mk[2]);
              const ri = Array.from(D.querySelectorAll('input')).filter(i => vis(i) && /text|^$/.test(i.type || ''))[0]; if (ri) typeInto(ri, x.reason || '');
              await sleep(150);
              const ap = all('*', D).filter(e => vis(e) && e.children.length <= 1 && txt(e) === '적용')[0]; if (!ap) throw new Error('[적용] 단추를 찾지 못했어요');
              press(ap); await sleep(500);
            } catch (e2) { const cl = all('*', D).filter(e => vis(e) && e.children.length <= 1 && txt(e) === '닫기')[0]; if (cl) press(cl); throw e2; }
            if (dlg()) { const cl = all('*', dlg()).filter(e => vis(e) && e.children.length <= 1 && txt(e) === '닫기')[0]; if (cl) press(cl); throw new Error('[적용] 뒤에도 창이 남아 있어요 — 구분·종류 선택이 안 된 듯해요'); }
            await sleep(300);
          }
        }
        { const am = await takeAlert(); if (am) throw new Error('나이스 알림: ' + am); }
        await sleep(200); const R1 = FIND.rowEl(x.no, H);
        const got = !!(targets.every(t2 => FIND.rowVal(R1, H, t2)) && FIND.rowVal(R1, H, range[0]));
        if (got && x.reason && H.rsn) {   // 그 줄의 사유 칸에 직접 적기 (위쪽 사유 칸만으로는 안 들어가는 날이 있음)
          const g = FIND.rowCell(R1, H, 'rsn');
          if (g && !FIND.rowVal(R1, H, 'rsn')) { press(g); await sleep(250); const inp = g.querySelector('input') || (document.activeElement && document.activeElement.tagName === 'INPUT' ? document.activeElement : null);
            if (inp) { typeInto(inp, x.reason); await sleep(200); } }
        }   // 누른 칸과 시작 칸만 확인 (요일마다 6·7교시 수가 달라 빈 칸이 있을 수 있음)   // 다시 읽어 확인
        (got ? ok : fail).push(x.no); log.push([x.no, got && dropped.length ? '넣음 (나이스에 없는 ' + dropped.join('·') + '교시는 뺌)' : got ? (x.reason && H.rsn && !FIND.rowVal(FIND.rowEl(x.no, H), H, 'rsn') ? '넣음 (사유는 직접 적어 주세요)' : '넣음') : '확인 필요 (' + FIND.cellText(X, y).slice(0, 3) + '/' + stack0(H, [target], y) + ')']);
      } catch (err) { fail.push(x.no); log.push([x.no, err.message]); }
      paint(log); bar.textContent = '🦉 쌤 노트 출결 넣는 중… ' + log.length + '/' + P.list.length;
    }
    } finally { bar.remove(); [box, btn].forEach(e => { if (e) e.style.display = ''; }); }
    { const rb = FIND.reasonBox(); if (rb) typeInto(rb, ''); }
    const res = { date: P.date, ok, fail, at: Date.now() };
    chrome.storage.local.get('results', o => { const R = o.results || {}; R[P.date] = res; chrome.storage.local.set({ results: R }); });
    if (!fail.length) chrome.storage.local.remove('put');   // 다 넣으면 보낸 자료를 지움
    box.insertAdjacentHTML('beforeend', `<p class="${fail.length ? 'w' : 'ok'}">${ok.length}건 넣었어요${fail.length ? ` · ${fail.length}건은 직접 확인해 주세요` : ''}. 노란 칸을 확인하고 나이스 [저장]을 눌러 주세요.</p>`);
    if (!fail.length) setTimeout(() => { if (box) close(); }, 2000);   // 모두 들어가면 🦉 창을 2초 뒤 닫음 (하나라도 안 됐으면 열어 둠)
  }
  function paint(log) { log.forEach(([no, m]) => { const tr = box && box.querySelector(`tr[data-no="${no}"]`); if (tr && !tr.querySelector('.st')) tr.insertAdjacentHTML('beforeend', `<td class="st ${/넣음/.test(m) ? 'ok' : 'w'}">${esc(m)}</td>`); }); }
  /* 자세한 점검 (0.1.1): 이름표 글자 옆 칸의 모양, 번호 칸·교시 칸의 모양. 학생 이름·번호·사유 글자는 넣지 않음 */
  function deep(H) {
    const sh = el => el ? [el.tagName.toLowerCase(), String(el.className && el.className.baseVal != null ? el.className.baseVal : el.className || '').slice(0, 70), el.getAttribute('role') || '', el.getAttribute('type') || '', el.readOnly ? 'ro' : ''].filter((x, i) => i < 2 || x).join('|') : null;
    const labels = {};
    ['학년도', '학년', '반', '일자', '사유', '출결구분', '출결 구분'].forEach(lab => {
      const L = all('*').filter(e => vis(e) && e.children.length <= 1 && txt(e).replace(/^\*/, '') === lab).sort((a, b) => a.getBoundingClientRect().width - b.getBoundingClientRect().width)[0];
      if (!L) { labels[lab] = null; return; }
      const r = L.getBoundingClientRect(), chain = []; let n = L;
      for (let i = 0; i < 4 && n && n.parentElement; i++, n = n.parentElement) chain.push(sh(n));
      const near = all('input,select,textarea,[role=combobox],[class*="cl-combobox"],[class*="cl-dateinput"],[class*="cl-inputbox"],[class*="cl-output"]').filter(e => vis(e) && Math.abs(e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2 - (r.top + r.height / 2)) < 20 && e.getBoundingClientRect().left >= r.left - 4)
        .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left).slice(0, 3)
        .map(e => ({ s: sh(e), dx: Math.round(e.getBoundingClientRect().left - r.right), val: lab === '사유' ? (e.value ? 'has' : '') : String(e.value || txt(e)).slice(0, 12) }));
      labels[lab] = { self: sh(L), up: chain, near };
    });
    const row = {};
    if (H.no) {
      const c = all('*').filter(e => vis(e) && e.children.length <= 1 && /^\d{1,2}$/.test(txt(e)) && Math.abs(e.getBoundingClientRect().left + e.getBoundingClientRect().width / 2 - H.no.x) < H.no.w && e.getBoundingClientRect().top > H.no.y + 8)
        .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0];
      if (c) { const ch = []; let n = c; for (let i = 0; i < 4 && n; i++, n = n.parentElement) ch.push(sh(n)); row.numCell = ch; row.numLen = txt(c).length; row.headNo = shape2(H, 'no');
        const y = c.getBoundingClientRect().top + c.getBoundingClientRect().height / 2;
        ['hr', 1, 'end', 'day'].forEach(k => { if (!H[k]) return; const e = document.elementFromPoint(H[k].x, y), cl = []; let m = e; for (let i = 0; i < 4 && m; i++, m = m.parentElement) cl.push(sh(m)); row['cell_' + k] = cl; });
      } else row.numCell = 'none';
    }
    function shape2(HH, k) { return HH[k] ? { w: Math.round(HH[k].w) } : null; }
    return { labels, row, more: deep2(H), doc: location.href.replace(/[?#].*/, '').replace(/^https?:\/\//, '').slice(0, 80) };
  }
  /* 자세한 점검 2 (0.1.2): 맨 위 조건 칸·출결구분 펼침 목록·표 스크롤. 학생 이름·사유 글자는 넣지 않음 */
  function deep2(H) {
    const sh = el => el ? String(el.className && el.className.baseVal != null ? el.className.baseVal : el.className || '').replace(/cl-unselectable|cl-writingmode-horizontal-tb/g, '').trim().slice(0, 60) : '';
    const R = e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width)]; };
    const top = all('[class*="cl-combobox"],[class*="cl-dateinput"],[class*="cl-numbereditor"],[class*="cl-inputbox"],[class*="cl-output"]').filter(e => vis(e) && e.getBoundingClientRect().top > 150 && e.getBoundingClientRect().top < 700 && e.children.length <= 3 && !/selectable|mainLogo|app-tit|breadcrumb/.test(String(e.className)))
      .slice(0, 60).map(e => ({ c: sh(e), t: txt(e).slice(0, 10), r: R(e) }));
    const pop = all('*').filter(e => vis(e) && e.children.length === 0 && /^(출석|질병결석|미인정결석|기타결석|출석인정결석|질병지각|미인정지각|기타지각|출석인정지각|질병조퇴|미인정조퇴|기타조퇴|출석인정조퇴)$/.test(txt(e)))
      .slice(0, 40).map(e => { const up = []; let n = e; for (let i = 0; i < 3 && n; i++, n = n.parentElement) up.push(sh(n)); return { c: up, t: txt(e), r: R(e) }; });
    const nums = all('[role=gridcell]').filter(e => vis(e) && H.no && Math.abs(e.getBoundingClientRect().left + e.getBoundingClientRect().width / 2 - H.no.x) < H.no.w / 2 && /^\d{1,2}$/.test(txt(e))).map(e => +txt(e));
    let sc = null; const c0 = all('[role=row]').filter(vis)[0]; let n = c0; while (n && n !== document.body) { if (n.scrollHeight > n.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(n).overflowY)) { sc = n; break; } n = n.parentElement; }
    const ovs = all('[class*="cl-overlay"]').filter(vis).slice(0, 6).map(e => ({ c: sh(e), r: R(e), h: Math.round(e.getBoundingClientRect().height), in: sh(e.parentElement), grid: !!e.closest('[role=grid],[class*="cl-grid"]') }));
    return { ovs, top, pop, rows: all('[role=row]').filter(vis).length, nums: nums.join(','), vh: innerHeight, scroll: sc ? { cls: sh(sc), st: Math.round(sc.scrollTop), sh: sc.scrollHeight, ch: sc.clientHeight } : null };
  }
  /* ── 화면 구조 점검: 1단계용 (학생 이름·번호 같은 내용은 빼고 모양만) ── */
  function scan() {
    const H = FIND.columns(), K = FIND.kindBox(), R = FIND.reasonBox(), C = FIND.context();
    const shape = el => el ? { tag: el.tagName, cls: String(el.className || '').slice(0, 80), id: el.id || '', role: el.getAttribute('role') || '' } : null;
    const rep = { v: chrome.runtime.getManifest().version, url: location.host + location.pathname, cols: Object.keys(H), kind: K && { type: K.type, el: shape(K.el) }, reason: shape(R),
      ctx: { year: !!C.year, grade: !!C.grade, cls: !!C.cls, date: C.ymd ? 'ok' : '' }, selects: all('select').length, grids: all('table').length, frames: window !== window.top };
    rep.deep = deep(H);
    const t = JSON.stringify(rep, null, 1);
    navigator.clipboard.writeText(t).then(() => alertBox('화면 구조를 복사했어요. Claude에게 붙여 넣어 주세요 (학생 정보는 들어 있지 않아요).'), () => alertBox(t));
  }
  function alertBox(m) { if (box) box.insertAdjacentHTML('beforeend', `<p class="s">${esc(m)}</p>`); }

  let mt = null; mount(); new MutationObserver(() => { if (btn) return; clearTimeout(mt); mt = setTimeout(mount, 800); }).observe(document.documentElement, { childList: true, subtree: true });
})();
