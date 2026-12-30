/****************************************************
 *  쌤 노트 개편 8단계 · 학교 자료실 (학교 구글 드라이브 쪽)
 *  ▶ 이 파일을 업무판 앱스 스크립트 프로젝트에 "새 스크립트 파일"로 그대로 붙여 넣습니다.
 *    (Code.gs 의 doPost 목록에 drlist·drsearch·drget·ext 네 줄이 들어 있어야 합니다 — 설정 안내 참고)
 *
 *  · 공용 비밀번호(Code.gs 의 PASSWORD)가 맞아야만 목록·검색·내려받기·내선번호가 보입니다.
 *  · 자료는 이 계정 드라이브의 '쌤노트_학교자료' 폴더 안 분류 폴더 5개에 넣습니다.
 *      서식 / 학교 운영(업무분장·교육계획서) / 생활기록부(기재요령) / 규정 / 안내(자리배치도)
 *    분류 폴더 안에 하위 폴더를 한 단계 더 만들어도 됩니다.
 *  · 한글(hwp·hwpx) 파일은 같은 이름의 PDF를 함께 올리면, 쌤 노트에서 [바로 보기]는 PDF, [내려받기]는 원본 hwp로 묶어 보여 줍니다.
 *  · 검색: 파일 이름 + PDF·문서 본문(구글 드라이브의 본문 검색). 이 폴더 밖의 파일은 찾지도 보내지도 않습니다.
 *  · 내선번호: 이 스프레드시트의 '내선번호' 시트(이름 · 부서·자리 · 내선번호 · 비고)를 읽기만 합니다.
 *  · 학생 개인정보가 담긴 파일은 올리지 않습니다.
 *
 *  ▶ 처음 한 번: 편집기 위쪽 함수 목록에서 '자료실폴더만들기'를 고르고 [실행] → 권한 허용
 *    → 드라이브에 폴더 6개, 스프레드시트에 '내선번호' 시트가 생깁니다. (이미 있으면 그대로 둡니다)
 ****************************************************/
const DR_ROOT = '쌤노트_학교자료', DR_CATS = ['서식', '학교 운영', '생활기록부', '규정', '안내'], DR_EXT = '내선번호';
const DR_EXT_HEAD = ['이름', '부서·자리', '내선번호', '비고'], DR_MAX = 25 * 1024 * 1024;

function 자료실폴더만들기() {
  const r = drFolders_();
  vSheet_(DR_EXT, DR_EXT_HEAD);
  CacheService.getScriptCache().remove('drlist');
  Logger.log('자료실 폴더: ' + r.root.getUrl() + '\n분류: ' + DR_CATS.join(', ') + '\n내선번호 시트도 준비했습니다.');
}

function drSub_(parent, name) { const it = parent.getFoldersByName(name); return it.hasNext() ? it.next() : parent.createFolder(name); }
function drFolders_() {
  const it = DriveApp.getFoldersByName(DR_ROOT), root = it.hasNext() ? it.next() : DriveApp.createFolder(DR_ROOT);
  return { root: root, cats: DR_CATS.map(function (c) { return { name: c, f: drSub_(root, c) }; }) };
}
/* 자료실 안의 폴더 id → 분류 이름 (분류 폴더와 그 바로 아래 하위 폴더까지) */
function drAllowed_() {
  const F = drFolders_(), map = {};
  F.cats.forEach(function (c) {
    map[c.f.getId()] = c.name;
    const sub = c.f.getFolders(); while (sub.hasNext()) map[sub.next().getId()] = c.name;
  });
  return { F: F, map: map };
}
function drKind_(mime, name) {
  const n = String(name).toLowerCase();
  if (/\.hwpx?$/.test(n) || /hwp/.test(mime)) return 'hwp';
  if (mime === 'application/pdf' || /\.pdf$/.test(n)) return 'pdf';
  if (/spreadsheet|excel|\.xlsx?$/.test(mime + n)) return 'xls';
  if (/presentation|powerpoint|\.pptx?$/.test(mime + n)) return 'ppt';
  if (/^image\//.test(mime)) return 'img';
  if (/document|word|\.docx?$/.test(mime + n)) return 'doc';
  return 'etc';
}
function drFile_(f, cat) {
  return { id: f.getId(), name: f.getName(), cat: cat, mime: f.getMimeType(), kind: drKind_(f.getMimeType(), f.getName()),
           size: f.getSize(), at: Utilities.formatDate(f.getLastUpdated(), 'Asia/Seoul', 'yyyy-MM-dd') };
}
/* 같은 분류 안에서 이름(확장자 뺀)이 같은 PDF + 한글 파일을 한 줄로: view = PDF, orig = 원본 */
function drPair_(files) {
  const by = {}, out = [];
  files.forEach(function (x) {
    const base = x.cat + '|' + x.name.replace(/\.[^.]+$/, '').trim().toLowerCase();
    (by[base] = by[base] || []).push(x);
  });
  Object.keys(by).forEach(function (k) {
    const L = by[k], pdf = L.filter(function (x) { return x.kind === 'pdf'; })[0], hwp = L.filter(function (x) { return x.kind === 'hwp'; })[0];
    if (pdf && hwp) {
      out.push({ id: hwp.id, name: hwp.name.replace(/\.[^.]+$/, ''), cat: hwp.cat, kind: 'hwp', at: pdf.at > hwp.at ? pdf.at : hwp.at, size: hwp.size, view: pdf.id, orig: hwp.id });
      L.forEach(function (x) { if (x !== pdf && x !== hwp) out.push(Object.assign({ view: x.kind === 'pdf' ? x.id : '', orig: x.id }, x)); });
    } else L.forEach(function (x) { out.push(Object.assign({ view: x.kind === 'pdf' || x.kind === 'img' ? x.id : '', orig: x.id }, x)); });
  });
  return out.sort(function (a, b) { return a.at < b.at ? 1 : -1; });
}
function drList_(req) {
  auth_(req.pw);
  const cache = CacheService.getScriptCache(), hit = !req.fresh && cache.get('drlist');
  if (hit) return JSON.parse(hit);
  const A = drAllowed_(), files = [];
  Object.keys(A.map).forEach(function (fid) {
    const it = DriveApp.getFolderById(fid).getFiles(); let n = 0;
    while (it.hasNext() && n++ < 400) { const f = it.next(); if (!f.isTrashed()) files.push(drFile_(f, A.map[fid])); }
  });
  const out = { cats: DR_CATS, items: drPair_(files) };
  try { cache.put('drlist', JSON.stringify(out), 300); } catch (e) {}   // 5분 동안 같은 목록 (너무 크면 저장 안 함)
  return out;
}
/* 검색: 파일 이름 + 본문(드라이브 본문 검색). 자료실 폴더 안의 파일만 */
function drSearch_(req) {
  auth_(req.pw);
  const q = String(req.q || '').replace(/["'\\]/g, ' ').trim().slice(0, 40);
  if (!q) return { hits: [] };
  const A = drAllowed_(), hits = [], seen = {};
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  drList_(req).items.forEach(function (x) {
    const s = (x.name + ' ' + x.cat).toLowerCase();
    if (terms.every(function (t) { return s.indexOf(t) >= 0; })) { hits.push(Object.assign({ match: '이름' }, x)); seen[x.id] = 1; if (x.view) seen[x.view] = 1; }
  });
  const it = DriveApp.searchFiles('fullText contains "' + q + '" and trashed = false');
  let n = 0;
  while (it.hasNext() && n < 200 && hits.length < 40) {
    const f = it.next(); n++;
    if (seen[f.getId()]) continue;
    const ps = f.getParents(); let cat = '';
    while (ps.hasNext()) { const p = ps.next().getId(); if (A.map[p]) { cat = A.map[p]; break; } }
    if (!cat) continue;
    const x = drFile_(f, cat); seen[x.id] = 1;
    hits.push(Object.assign({ match: '내용', view: x.kind === 'pdf' || x.kind === 'img' ? x.id : '', orig: x.id }, x));
  }
  return { hits: hits };
}
/* 내려받기·바로 보기: 자료실 폴더 안의 파일만 보냅니다 */
function drGet_(req) {
  auth_(req.pw);
  const f = DriveApp.getFileById(String(req.id || '')), A = drAllowed_(), ps = f.getParents();
  let ok = false; while (ps.hasNext()) if (A.map[ps.next().getId()]) { ok = true; break; }
  if (!ok) throw new Error('자료실 밖의 파일입니다');
  if (f.getSize() > DR_MAX) throw new Error('25MB보다 큰 파일은 드라이브에서 직접 받아 주세요');
  const b = f.getBlob();
  return { name: f.getName(), mime: f.getMimeType(), data: Utilities.base64Encode(b.getBytes()) };
}
/* 내선번호: '내선번호' 시트를 읽기만 함 */
function drExt_(req) {
  auth_(req.pw);
  const sh = vSheet_(DR_EXT, DR_EXT_HEAD), v = sh.getDataRange().getDisplayValues(); v.shift();
  return { list: v.filter(function (r) { return r[0] || r[2]; }).map(function (r) { return { n: String(r[0]).trim(), d: String(r[1]).trim(), t: String(r[2]).trim(), m: String(r[3] || '').trim() }; }) };
}
