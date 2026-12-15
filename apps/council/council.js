/* 졸업·진급 자료 (옛 이름 심의회 자료) — 계산과 한글(.hwpx) 채우기 (화면 없이 쓰는 부분)
   · 나이스 '학생부 - 출결상황' 표(행 배열)를 읽어 학생별·학년별 결석·지각·조퇴·결과를 모읍니다.
   · 진급 양식: 그 학년 1년 개근 · 출석 미달 / 졸업 양식: 3년 개근 · 3년 정근 · 출석 미달.
   · 한글 양식의 section0.xml 글자만 바꿉니다(표 모양·서식은 그대로). 칸이 모자라면 줄을 늘립니다.
   · 학생 자료는 이 기기 브라우저 안에서만 다루고 어디에도 보내거나 저장하지 않습니다. */
(function (G) {
  'use strict';
  const norm = (s) => String(s == null ? '' : s).replace(/[\s​﻿]/g, '');
  const num = (s) => { const t = String(s == null ? '' : s).trim(); if (t === '' || !/^-?\d+(\.\d+)?$/.test(t)) return null; return Number(t); };
  const KINDS = [['abs', '결석'], ['late', '지각'], ['early', '조퇴'], ['res', '결과']];

  /* ---------- 1. 나이스 출결상황 표 읽기 ---------- */
  function parseAttendance(rows) {
    rows = (rows || []).map((r) => (r || []).map((v) => (v == null ? '' : String(v))));
    let h = -1;
    for (let r = 0; r < rows.length && h < 0; r++) if (rows[r].some((v) => norm(v) === '수업일수')) h = r;
    if (h < 0) throw new Error("나이스 출결상황 파일이 아니에요. ('수업일수' 제목을 찾지 못했어요)");
    const H = rows[h].map(norm), S = (rows[h + 1] || []).map(norm);
    const col = (lab) => H.indexOf(lab);
    const c = { no: col('번호'), name: col('성명'), g: col('학년'), days: col('수업일수'), note: col('특기사항') };
    if (c.no < 0) c.no = 0; if (c.name < 0) c.name = c.no + 1; if (c.g < 0) c.g = c.name + 1;
    const grp = {};
    KINDS.forEach(([k, lab]) => { grp[k] = H.indexOf(lab); });
    if (KINDS.some(([k]) => grp[k] < 0)) {                // 제목이 한 칸씩 밀린 경우: 아래 줄의 '질병'을 차례로
      const q = []; S.forEach((v, i) => { if (v === '질병') q.push(i); });
      if (q.length < 4) throw new Error('결석·지각·조퇴·결과 칸을 찾지 못했어요. 나이스에서 받은 원래 파일인지 확인해 주세요.');
      KINDS.forEach(([k], i) => { grp[k] = q[i]; });
    }
    let cls = null, grade = null, teacher = '', school = '';
    for (let r = 0; r < Math.min(rows.length, h + 1); r++) {
      for (const v of rows[r]) {
        const m = /(\d+)\s*학년\s*(\d+)\s*반/.exec(v); if (m && cls == null) { grade = +m[1]; cls = +m[2]; }
        const t = /사용자명\s*[:：]\s*(\S+)/.exec(v); if (t && !teacher) teacher = t[1];
      }
    }
    for (const r of rows) for (const v of r) { const m = /^\s*(\S+(?:중|고등|초등)학교)\.?:?\s*$/.exec(v); if (m) { school = m[1]; break; } }
    const studs = new Map(); let cur = null;
    for (let r = h + 1; r < rows.length; r++) {
      const row = rows[r], g = num(row[c.g]), d = num(row[c.days]);
      if (g == null || d == null || g < 1 || g > 3) continue;           // 제목·쪽 번호·빈 줄 건너뜀
      const no = num(row[c.no]);
      if (no != null) {
        cur = studs.get(no) || { no, name: norm(row[c.name]) ? String(row[c.name]).trim() : '', years: {} };
        if (!cur.name && norm(row[c.name])) cur.name = String(row[c.name]).trim();
        studs.set(no, cur);
      }
      if (!cur) continue;
      const y = { g, days: d, note: c.note >= 0 ? String(row[c.note] || '').trim() : '' };
      KINDS.forEach(([k]) => { y[k] = [0, 1, 2].map((i) => num(row[grp[k] + i]) || 0); y[k + 'T'] = y[k][0] + y[k][1] + y[k][2]; });
      cur.years[g] = y;
    }
    if (!studs.size) throw new Error('출결상황 파일에서 학생을 찾지 못했어요.');
    if (grade == null) { const gs = [...studs.values()].map((s) => Math.max(0, ...Object.keys(s.years).map(Number))); grade = Math.max(...gs); }
    return { grade, cls, teacher, school, students: [...studs.values()].sort((a, b) => a.no - b.no) };
  }

  /* ---------- 2. 개근 · 정근 · 출석 미달 ---------- */
  const hakbun = (g, c, no) => String(g) + String(c == null ? '' : c) + String(no).padStart(2, '0');
  function statusText(t) { return KINDS.filter(([k]) => t[k] > 0).map(([k, lab]) => lab + t[k]).join(','); }
  /* mode: 'grad'(졸업) | 'promo'(진급).
     3년 정근 = 3개년 통산 결석 1일(지각·조퇴·결과 없음), 또는 결석 없이 지각·조퇴·결과 합 3회 이내.
     결석 1일에 지각·조퇴·결과가 더 있으면 정근이 아님 (v2.190.1, 선생님 기준) */
  function compute(att, mode, opt) {
    opt = opt || {};
    const g = att.grade, out = { mode, grade: g, cls: att.cls, teacher: att.teacher, total: att.students.length,
      perfect: [], diligent: [], short: [], missing: [], rows: [] };
    for (const s of att.students) {
      const hb = hakbun(g, att.cls, s.no), base = { no: s.no, hb, name: s.name };
      const ys = mode === 'grad' ? [1, 2, 3] : [g];
      const have = ys.filter((y) => s.years[y]);
      const t = { abs: 0, late: 0, early: 0, res: 0 };
      have.forEach((y) => KINDS.forEach(([k]) => { t[k] += s.years[y][k + 'T']; }));
      const O = t.late + t.early + t.res, all = t.abs + O;
      let kind = '';
      if (have.length < ys.length) { out.missing.push(Object.assign({ lack: ys.filter((y) => !s.years[y]) }, base)); kind = 'missing'; }
      else if (all === 0) { out.perfect.push(base); kind = 'perfect'; }
      else if (mode === 'grad') {
        if ((t.abs === 1 && O === 0) || (t.abs === 0 && O <= 3)) { out.diligent.push(Object.assign({ st: statusText(t) }, base)); kind = 'diligent'; }
      }
      const cy = s.years[g];                                            // 출석 미달: 이번 학년 결석 > 수업일수의 1/3
      let short = false;
      if (cy && cy.absT * 3 > cy.days) { short = true; out.short.push(Object.assign({ st: '결석' + cy.absT + '(수업일수' + cy.days + ')', abs: cy.absT, days: cy.days }, base)); }
      out.rows.push(Object.assign({ t, kind, short, years: have.length }, base));
    }
    const byHb = (a, b) => a.no - b.no;
    out.diligent.sort(byHb);
    return out;
  }

  /* ---------- 3. 한글(.hwpx) 양식 채우기 ---------- */
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const unesc = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  const TEXT_RUN = /<hp:run\b[^>]*?(?:\/>|>(?:\s*<hp:t(?:\s[^>]*)?(?:\/>|>[^<]*<\/hp:t>))*\s*<\/hp:run>)/g;

  function cellText(tc) { let s = ''; tc.replace(/<hp:t(?:\s[^>]*)?>([^<]*)<\/hp:t>/g, (m, t) => { s += unesc(t); return m; }); return s; }
  /* 칸 글자 바꾸기: 첫 문단의 글자 묶음(run)을 하나로 바꾸고, 다른 문단의 글자는 지움 */
  const tidyRuns = (x) => x.replace(/<hp:run\b([^>]*?)>\s*<\/hp:run>/g, '<hp:run$1/>');
  function setCell(tc, text) {
    if (cellText(tc) === text) return tc;                              // 그대로인 칸은 손대지 않음 (한글이 고친 흔적으로 보지 않게)
    let first = true;
    return tidyRuns(tc.replace(/<hp:p\b[^>]*>[\s\S]*?<\/hp:p>/g, (p) => {
      if (!first) return p.replace(/<hp:t(?:\s[^>]*)?>[^<]*<\/hp:t>/g, '');
      first = false;
      let done = false, cp = null;
      const q = p.replace(TEXT_RUN, (run) => {
        if (cp == null) cp = (/charPrIDRef="(\d+)"/.exec(run) || [])[1];
        if (done) return '';
        done = true;
        return '<hp:run charPrIDRef="' + (cp || '0') + '"' + (text === '' ? '/>' : '><hp:t>' + esc(text) + '</hp:t></hp:run>');
      });
      if (done || text === '') return q;
      return p.replace(/(<hp:linesegarray>|<\/hp:p>)/, '<hp:run charPrIDRef="0"><hp:t>' + esc(text) + '</hp:t></hp:run>$1');
    }));
  }
  function parseTable(tb) {
    const trs = [], re = /<hp:tr>[\s\S]*?<\/hp:tr>/g; let m;
    while ((m = re.exec(tb))) {
      const cells = [], cr = /<hp:tc\b[\s\S]*?<\/hp:tc>/g; let x;
      while ((x = cr.exec(m[0]))) {
        const a = /<hp:cellAddr colAddr="(\d+)" rowAddr="(\d+)"/.exec(x[0]);
        cells.push({ xml: x[0], col: a ? +a[1] : cells.length, row: a ? +a[2] : trs.length, text: cellText(x[0]) });
      }
      trs.push({ xml: m[0], cells });
    }
    return trs;
  }
  function buildTable(tb, trs) {
    const open = /^<hp:tbl\b[^>]*>[\s\S]*?(?=<hp:tr>)/.exec(tb)[0], tail = tb.slice(tb.lastIndexOf('</hp:tr>') + 8);
    let o = open.replace(/rowCnt="\d+"/, 'rowCnt="' + trs.length + '"');
    return o + trs.map((tr) => '<hp:tr>' + tr.cells.map((c) => c.xml).join('') + '</hp:tr>').join('') + tail;
  }
  /* 맨 아래 줄을 본떠 줄을 더함(표 높이도 늘림) */
  function addRows(tb, trs, n) {
    if (n <= 0) return tb;
    const last = trs[trs.length - 1], hgt = Math.max(...last.cells.map((c) => +((/<hp:cellSz width="\d+" height="(\d+)"/.exec(c.xml) || [])[1] || 0)));
    for (let i = 0; i < n; i++) {
      const r = trs.length;
      trs.push({ cells: last.cells.map((c) => ({ col: c.col, row: r, text: '', xml: setCell(c.xml.replace(/rowAddr="\d+"/, 'rowAddr="' + r + '"'), '') })) });
    }
    return tb.replace(/(<hp:sz width="\d+" widthRelTo="\w+" height=")(\d+)/, (m, a, h) => a + (+h + hgt * n));
  }
  const cellAt = (trs, r, c) => trs[r] && trs[r].cells.find((x) => x.col === c);
  function put(trs, r, c, text) { const x = cellAt(trs, r, c); if (x) { x.xml = setCell(x.xml, text); x.text = text; } }

  /* 연번 표 (개근·정근): 머리줄의 '연번' 칸마다 한 묶음, 번호는 위→아래, 왼쪽→오른쪽 */
  function fillSeqTable(tb, list, withSt) {
    let trs = parseTable(tb);
    const head = trs[0].cells, groups = head.filter((c) => norm(c.text) === '연번').map((c) => c.col);
    const lab = (c) => norm((head.find((x) => x.col === c) || {}).text);
    const per = trs.length - 1, need = Math.ceil(list.length / groups.length);
    let added = 0;
    if (need > per) { added = need - per; tb = addRows(tb, trs, added); }
    const R = trs.length - 1;
    for (let gi = 0; gi < groups.length; gi++) {
      const c0 = groups[gi], cHb = c0 + 1, cNm = c0 + 2, cSt = c0 + 3;
      for (let r = 1; r <= R; r++) {
        const k = gi * R + (r - 1), it = list[k];
        if (added) put(trs, r, c0, String(k + 1));                     // 줄을 늘렸으면 연번을 다시 매김
        put(trs, r, cHb, it ? it.hb : '');
        put(trs, r, cNm, it ? it.name : '');
        if (withSt && lab(cSt) === '출석상황') put(trs, r, cSt, it ? it.st : '');
      }
    }
    return { xml: buildTable(tb, trs), added };
  }
  /* 출석 미달 표: (학번 · 성명 · 출석상황) 묶음이 한 줄에 둘. 없으면 '해당 없음' 그대로 */
  function fillShortTable(tb, list) {
    if (!list.length) return { xml: tb, added: 0 };
    let trs = parseTable(tb);
    const head = trs[0].cells, groups = head.filter((c) => norm(c.text) === '학번').map((c) => c.col);
    const per = trs.length - 1, need = Math.ceil(list.length / groups.length);
    let added = 0;
    if (need > per) { added = need - per; tb = addRows(tb, trs, added); }
    for (let r = 1; r < trs.length; r++) for (const c of trs[r].cells) put(trs, r, c.col, '');
    list.forEach((it, k) => {
      const r = 1 + Math.floor(k / groups.length), c0 = groups[k % groups.length];
      put(trs, r, c0, it.hb); put(trs, r, c0 + 1, it.name); put(trs, r, c0 + 2, it.st);
    });
    return { xml: buildTable(tb, trs), added };
  }
  function fillSummaryTable(tb, res) {
    const trs = parseTable(tb), nShort = res.short.length;
    for (const tr of trs) for (const c of tr.cells) {
      const t = norm(c.text);
      const v = t === '재적수' ? res.total : /보류자$/.test(t) ? nShort : /^(졸업|진급)자수$/.test(t) ? res.total - nShort : null;
      if (v != null) put(trs, trs.indexOf(tr), c.col + 1, String(v));
    }
    return buildTable(tb, trs);
  }
  function formKind(xml) {
    const txt = norm((xml.match(/<hp:t(?:\s[^>]*)?>[^<]*<\/hp:t>/g) || []).map((x) => unesc(x.replace(/<[^>]+>/g, ''))).join(''));
    if (/졸업심의회|3년개근|3년정근/.test(txt)) return 'grad';
    if (/진급심의회|1년개근/.test(txt)) return 'promo';
    return '';
  }
  /* section0.xml 전체 채우기 → {xml, notes:[...]} */
  /* 줄 정보(lineseg) 맞추기 (v2.190.2)
     한글은 문단마다 '몇 번째 글자부터 다음 줄'을 적어 둡니다. 글자를 줄였는데 그 번호가 글자 수보다 크면
     '손상·변조 가능성'으로 보고 열지 않습니다. 글자만 있는 문단에서 글자 수를 넘는 줄 정보는 지웁니다. */
  function fixSegs(xml) {
    return xml.replace(/<hp:p\b[^>]*>(?:(?!<hp:p\b)[\s\S])*?<\/hp:p>/g, (p) => {
      const body = p.replace(/^<hp:p\b[^>]*>/, '').replace(/<\/hp:p>$/, '');
      const other = body.replace(/<hp:linesegarray>[\s\S]*?<\/hp:linesegarray>/g, '').replace(/<\/?hp:(run|t)\b[^>]*>/g, '').replace(/[^<]+/g, '');
      if (other) return p;                                              // 표·그림·탭 등이 섞인 문단은 그대로
      let len = 0; body.replace(/<hp:t(?:\s[^>]*)?>([^<]*)<\/hp:t>/g, (m, t) => { len += unesc(t).length; return m; });
      return p.replace(/<hp:lineseg\b[^>]*?textpos="(\d+)"[^>]*?\/>/g, (seg, tp) => (+tp > 0 && +tp >= len ? '' : seg));
    });
  }
  function fillSection(xml, res) {
    const notes = [];
    /* 표 */
    xml = xml.replace(/<hp:tbl\b[\s\S]*?<\/hp:tbl>/g, (tb) => {
      if (/<hp:tbl\b[\s\S]*?<hp:tbl\b/.test(tb.slice(5))) return tb;    // 표 안의 표는 건드리지 않음
      const trs = parseTable(tb); if (!trs.length) return tb;
      const head = trs[0].cells.map((c) => norm(c.text));
      if (head.includes('재적수')) return fillSummaryTable(tb, res);
      if (head.includes('연번') && head.includes('성명') && head.includes('학번') && !head.includes('상명') && !head.includes('출석상황')) {
        const r = fillSeqTable(tb, res.perfect, false); if (r.added) notes.push('개근 표에 줄 ' + r.added + '개를 더했어요.'); return r.xml;
      }
      if (head.includes('연번') && head.includes('출석상황')) {
        const r = fillSeqTable(tb, res.diligent, true); if (r.added) notes.push('정근 표에 줄 ' + r.added + '개를 더했어요.'); return r.xml;
      }
      if (!head.includes('연번') && head.includes('출석상황') && head.includes('학번')) {
        const r = fillShortTable(tb, res.short); if (r.added) notes.push('출석 미달 표에 줄 ' + r.added + '개를 더했어요.'); return r.xml;
      }
      return tb;
    });
    /* 글 (머리줄 · 인원수) */
    let nameDone = false;
    xml = xml.replace(/<hp:t>([^<]*)<\/hp:t>/g, (m, raw) => {
      let t = unesc(raw), o = t;
      t = t.replace(/제(\s*)(\d*)(\s*)학년(\s*)(\d*)(\s*)반/, (all, s1, g, s3, s4, c, s6) => {
        const gg = g || String(res.grade || ''), cc = c || String(res.cls == null ? '' : res.cls);
        const pad = (w, v) => { const s = ' ' + v + ' '; return s.length >= w ? s : s + ' '.repeat(w - s.length); };
        return '제' + (g ? s1 + g + s3 : pad((s1 + s3).length, gg)) + '학년' + (c ? s4 + c + s6 : pad((s4 + s6).length, cc)) + '반';
      });
      if (!nameDone && res.teacher) t = t.replace(/담임(\s*)[:：](\s+)\(인\)/, (all, s0, sp) => {
        nameDone = true; const w = Math.max(1, sp.length - 1 - res.teacher.length * 2);
        return '담임' + s0 + ': ' + res.teacher + ' '.repeat(w) + '(인)';
      });
      const cnt = (re, n) => { if (re.test(t)) t = t.replace(/\(\s*\d*\s*명\)/, '( ' + n + ' 명)'); };
      cnt(/개근/, res.perfect.length);
      cnt(/정근/, res.diligent.length);
      cnt(/출석\s*미달/, res.short.length);
      return t === o ? m : '<hp:t>' + esc(t) + '</hp:t>';
    });
    return { xml: fixSegs(xml), notes };
  }

  /* hwpx 파일 묶음 [{name, data:Uint8Array}] → 채운 묶음 */
  function fillHwpxFiles(files, res) {
    const td = new TextDecoder('utf-8'), te = new TextEncoder();
    const secs = files.filter((f) => /^Contents\/section\d+\.xml$/.test(f.name));
    if (!secs.length) throw new Error('한글(.hwpx) 양식이 아니에요.');
    let notes = [];
    const out = files.map((f) => {
      if (secs.indexOf(f) < 0) return f;
      const r = fillSection(td.decode(f.data), res); notes = notes.concat(r.notes);
      return { name: f.name, data: te.encode(r.xml) };
    });
    out.sort((a, b) => (a.name === 'mimetype' ? -1 : b.name === 'mimetype' ? 1 : 0));
    return { files: out, notes };
  }
  function kindOfFiles(files) {
    const td = new TextDecoder('utf-8');
    for (const f of files) if (/^Contents\/section\d+\.xml$/.test(f.name)) { const k = formKind(td.decode(f.data)); if (k) return k; }
    return '';
  }

  /* ---------- 4. 한글 파일 다시 묶기 (v2.190.1) ----------
     한글은 묶음(zip) 모양이 자기가 만든 것과 다르면 '변조 가능성' 경고를 띄웁니다.
     그래서 바뀌지 않은 파일은 원본 바이트를 그대로 두고, 바뀐 본문만 같은 방식(deflate)으로 다시 압축합니다.
     파일 차례·날짜·플래그·속성도 원본 그대로. */
  const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  const streamed = async (u8, st) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(st)).arrayBuffer());
  function zipRead(buf) {
    const u8 = new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), bad = () => new Error('한글(.hwpx) 파일을 읽지 못했어요. 한글에서 다시 저장해 올려 주세요.');
    let e = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw bad();
    const n = dv.getUint16(e + 10, true), out = []; let p = dv.getUint32(e + 16, true);
    for (let k = 0; k < n; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw bad();
      const nlen = dv.getUint16(p + 28, true), lho = dv.getUint32(p + 42, true), csize = dv.getUint32(p + 20, true);
      if (dv.getUint32(lho, true) !== 0x04034b50) throw bad();
      const start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true), nameB = u8.slice(p + 46, p + 46 + nlen);
      out.push({ name: new TextDecoder('utf-8').decode(nameB), nameB, made: dv.getUint16(p + 4, true), need: dv.getUint16(p + 6, true),
        flag: dv.getUint16(p + 8, true) & ~8, method: dv.getUint16(p + 10, true), time: dv.getUint16(p + 12, true), date: dv.getUint16(p + 14, true),
        crc: dv.getUint32(p + 16, true), usize: dv.getUint32(p + 24, true), attr: dv.getUint32(p + 38, true), raw: u8.slice(start, start + csize) });
      p += 46 + nlen + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
    }
    return out;
  }
  async function entryData(en) {
    if (en.method === 0) return en.raw;
    if (en.method === 8) return streamed(en.raw, new DecompressionStream('deflate-raw'));
    throw new Error('한글(.hwpx) 파일을 읽지 못했어요. 한글에서 다시 저장해 올려 주세요.');
  }
  async function setEntry(en, data) {
    en.raw = en.method === 8 ? await streamed(data, new CompressionStream('deflate-raw')) : data;
    en.crc = crc32(data); en.usize = data.length;
  }
  function zipWrite(ents) {
    let size = 22; ents.forEach((en) => { size += 30 + en.nameB.length + en.raw.length + 46 + en.nameB.length; });
    const u8 = new Uint8Array(size), dv = new DataView(u8.buffer); let p = 0; const offs = [];
    const head = (en, central) => {
      dv.setUint32(p, central ? 0x02014b50 : 0x04034b50, true); p += 4;
      if (central) { dv.setUint16(p, en.made, true); p += 2; }
      [en.need, en.flag, en.method, en.time, en.date].forEach((v) => { dv.setUint16(p, v, true); p += 2; });
      [en.crc, en.raw.length, en.usize].forEach((v) => { dv.setUint32(p, v, true); p += 4; });
      dv.setUint16(p, en.nameB.length, true); p += 2; dv.setUint16(p, 0, true); p += 2;
    };
    ents.forEach((en) => { offs.push(p); head(en, false); u8.set(en.nameB, p); p += en.nameB.length; u8.set(en.raw, p); p += en.raw.length; });
    const cd = p;
    ents.forEach((en, i) => {
      head(en, true);
      dv.setUint16(p, 0, true); dv.setUint16(p + 2, 0, true); dv.setUint16(p + 4, 0, true); dv.setUint32(p + 6, en.attr, true); dv.setUint32(p + 10, offs[i], true); p += 14;
      u8.set(en.nameB, p); p += en.nameB.length;
    });
    dv.setUint32(p, 0x06054b50, true); dv.setUint16(p + 8, ents.length, true); dv.setUint16(p + 10, ents.length, true);
    dv.setUint32(p + 12, p - cd, true); dv.setUint32(p + 16, cd, true);
    return u8;
  }
  /* 원본 양식(ArrayBuffer) → 채운 한글 파일(Uint8Array) */
  async function fillHwpx(buf, res) {
    const ents = zipRead(buf), td = new TextDecoder('utf-8'), te = new TextEncoder();
    const secs = ents.filter((en) => /^Contents\/section\d+\.xml$/.test(en.name));
    if (!secs.length) throw new Error('한글(.hwpx) 양식이 아니에요.');
    let notes = [];
    for (const en of secs) {
      const old = td.decode(await entryData(en)), r = fillSection(old, res); notes = notes.concat(r.notes);
      if (r.xml !== old) await setEntry(en, te.encode(r.xml));
    }
    return { data: zipWrite(ents), notes };
  }

  const API = { parseAttendance, compute, fillSection, fillHwpx, fillHwpxFiles, kindOfFiles, formKind, hakbun, statusText, _setCell: setCell, _parseTable: parseTable, _zipRead: zipRead, kindOfFiles, formKind, hakbun, statusText, _setCell: setCell, _parseTable: parseTable };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else G.TTCouncil = API;
})(typeof window !== 'undefined' ? window : globalThis);
