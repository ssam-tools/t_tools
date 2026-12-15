/* 쌤 노트 v2.189.0 · 🗳️ 생기부 도우미 구글 설문 자동 반영 (PLAN_기록가져오기 8단계)
   학생 자기평가 설문을 쌤 노트에서 구글 설문으로 만들거나(new), 선생님이 만든 응답 시트를 한 번 연결해(link)
   쌤 노트가 열릴 때마다 '지난번 뒤에 들어온 응답만' 가져갑니다(pull).
   action: 'rf', op:
     · new  (공용 비밀번호): 구글 설문 만들기 → {id, key, url(학생용 짧은 주소), edit}. 이메일 수집 끔·로그인 요구 끔·학번 숫자 검사.
             설문 파일은 이 계정 드라이브 '쌤노트_기록설문' 폴더. 응답은 설문 안에만 두고 시트를 따로 만들지 않음.
     · link (공용 비밀번호): 응답 시트 주소 → {id, key, title, n}. 이 계정이 '보기'로 열 수 있어야 함(공유).
             이 계정이 직접 가진 시트는 관리자 비밀번호(admin) 또는 관리자 표(tok)가 있어야 연결 — 다른 선생님이 이 계정의 다른 시트를 읽지 못하게.
     · pull (공용 비밀번호 + 관리 열쇠): since(밀리초) 뒤에 들어온 응답만 → {head, rows, last, n, open}.
             돌려주는 열은 타임스탬프·학번/번호·문항 글뿐. 이름·이메일·전화 열은 보내지 않음.
     · set  (공용 비밀번호 + 관리 열쇠 또는 관리자): close(마감)/open(다시 열기)/del(만든 설문은 휴지통으로, 연결한 시트는 연결만 끊음)
   관리 열쇠는 만든 기기에만 있고 여기에는 해시만 둡니다. 시트 '기록설문_목록'(id, 만든 시각, 제목, 종류, 파일 id, 열쇠, 닫힘, 기한).
   쓰는 법: Apps Script에 새 파일 RecForm 을 만들어 붙여 넣고, Code.gs의 doPost 표에 한 줄  rf: () => rfRoute_(req),
            함수 목록에서 기록설문_시험 → [실행] → 권한 허용(설문지·시트·드라이브), [배포 → 배포 관리 → ✏ 수정 → 새 버전 → 배포].
   (Admin.gs가 함께 있어야 함) */
const RF_H = ['id', '만든 시각', '제목', '종류', '파일', '열쇠', '닫힘', '기한'];
const RF_FOLDER = '쌤노트_기록설문';
const RF_DROP = /이메일|email|e-mail|메일주소|이름|성명|name|전화|연락처|phone/i;   // 보내지 않는 열
function rfL_() { return vSheet_('기록설문_목록', RF_H); }
function rfHash_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function rfRand_(n) { const c = 'abcdefghijklmnopqrstuvwxyz0123456789'; let s = ''; for (let i = 0; i < n; i++) s += c.charAt(Math.floor(Math.random() * c.length)); return s; }
function rfNow_() { return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'); }
function rfTs_(d) { return Utilities.formatDate(d, 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss'); }
function rfFolder_() { const it = DriveApp.getFoldersByName(RF_FOLDER); return it.hasNext() ? it.next() : DriveApp.createFolder(RF_FOLDER); }

function rfRoute_(req) {
  const op = String(req.op || '');
  if (op === 'new') return rfNew_(req);
  if (op === 'link') return rfLink_(req);
  if (op === 'pull') return rfPull_(req);
  if (op === 'set') return rfSet_(req);
  throw new Error('알 수 없는 설문 요청이에요');
}
function rfFind_(id) {
  id = String(id || ''); if (!/^[a-z0-9]{8,12}$/.test(id)) throw new Error('그 설문을 찾지 못했어요');
  const sh = rfL_(), last = sh.getLastRow();
  const rows = last < 2 ? [] : sh.getRange(2, 1, last - 1, RF_H.length).getValues();
  for (let i = 0; i < rows.length; i++) if (String(rows[i][0]) === id) {
    const r = rows[i];
    return { row: i + 2, id: id, title: String(r[2]), kind: String(r[3]), file: String(r[4]), key: String(r[5]), closed: !!String(r[6]), until: Number(r[7]) || 0 };
  }
  throw new Error('그 설문을 찾지 못했어요 (지워졌을 수 있어요)');
}
function rfOwn_(req, it) {
  if (req.admin || req.tok) { admNeed_({ pw: req.pw, admin: req.admin, tok: req.tok, dev: req.dev }); return; }
  if (!req.key || rfHash_(req.key) !== it.key) throw new Error('관리 열쇠가 맞지 않아요 (설문을 만든·연결한 기기에서 열어 주세요)');
}
function rfLimit_(name, max) {
  const c = CacheService.getScriptCache(), n = Number(c.get(name) || 0);
  if (n >= max) throw new Error('잠시 뒤에 다시 해 주세요'); c.put(name, String(n + 1), 600);
}

/* ── 설문 만들기 ── */
function rfNew_(req) {
  auth_(req.pw); rfLimit_('rf_new', 40);
  const title = txt_(req.title, 60); if (!title) throw new Error('제목을 적어 주세요');
  const qs = (Array.isArray(req.qs) ? req.qs : []).map(function (q) { return { t: txt_(q && q.t, 80), h: txt_(q && q.h, 120), long: !!(q && q.long) }; }).filter(function (q) { return q.t; }).slice(0, 5);
  if (!qs.length) throw new Error('문항이 없어요');
  const hak = req.hak !== false, until = Math.max(0, Math.min(Date.now() + 60 * 864e5, Number(req.until) || 0));
  const form = FormApp.create(title);
  form.setDescription(txt_(req.desc, 300) || ('이름은 쓰지 말고 ' + (hak ? '학번' : '번호') + '만 적어 주세요.\n느낀 점보다 "내가 실제로 한 일"을 구체적으로 적으면 좋아요.'));
  form.setCollectEmail(false);
  try { form.setRequireLogin(false); } catch (e) {}                 // 학교 계정(Workspace)에서 학생이 로그인 없이 낼 수 있게
  form.setAllowResponseEdits(false); form.setShowLinkToRespondAgain(false); form.setProgressBar(false);
  form.setConfirmationMessage('고마워요! 선생님이 잘 읽어 볼게요.');
  const no = form.addTextItem().setRequired(true);
  if (hak) no.setTitle('학번').setHelpText('3학년 3반 7번이면 30307처럼 숫자 5자리로 적어요.')
    .setValidation(FormApp.createTextValidation().setHelpText('숫자 5자리로 적어 주세요. 예: 30307').requireNumberBetween(10101, 39999).build());
  else no.setTitle('번호').setHelpText('내 번호만 숫자로 적어요. 예: 7')
    .setValidation(FormApp.createTextValidation().setHelpText('번호를 숫자로 적어 주세요.').requireNumberBetween(1, 50).build());
  qs.forEach(function (q) { const it = q.long ? form.addParagraphTextItem() : form.addTextItem(); it.setTitle(q.t).setRequired(true); if (q.h) it.setHelpText(q.h); });
  try { DriveApp.getFileById(form.getId()).moveTo(rfFolder_()); } catch (e) {}
  let url = form.getPublishedUrl(); try { url = form.shortenFormUrl(url); } catch (e) {}
  const id = rfRand_(10), key = rfRand_(24);
  rfL_().appendRow([id, rfNow_(), title, 'made', form.getId(), rfHash_(key), '', until || '']);
  return { id: id, key: key, url: url, title: title };
}

/* ── 응답 시트 연결 ── */
function rfSheetId_(u) { const m = String(u || '').match(/\/spreadsheets\/d\/([A-Za-z0-9_-]{25,})/) || String(u || '').match(/^([A-Za-z0-9_-]{25,})$/); return m ? m[1] : ''; }
function rfMe_() { try { return Session.getEffectiveUser().getEmail() || ''; } catch (e) { return ''; } }
function rfLink_(req) {
  auth_(req.pw); rfLimit_('rf_link', 60);
  const sid = rfSheetId_(req.url); if (!sid) throw new Error('구글 시트 주소가 아니에요 (docs.google.com/spreadsheets/d/… 주소를 붙여 넣어 주세요)');
  let ss; try { ss = SpreadsheetApp.openById(sid); } catch (e) { throw new Error('NOACCESS:' + rfMe_()); }
  let owner = ''; try { const o = DriveApp.getFileById(sid).getOwner(); owner = o ? o.getEmail() : ''; } catch (e) {}
  if (!owner || owner === rfMe_()) {                                   // 업무판 계정의 시트 · 공유 드라이브 시트 → 관리자만
    if (!req.admin && !req.tok) throw new Error('NEEDADMIN');
    admNeed_({ pw: req.pw, admin: req.admin, tok: req.tok, dev: req.dev });
  }
  const got = rfReadSheet_(ss, 0);
  const id = rfRand_(10), key = rfRand_(24), title = txt_(req.title, 60) || txt_(ss.getName().replace(/\s*\((응답|Responses)\)\s*$/i, ''), 60);
  rfL_().appendRow([id, rfNow_(), title, 'link', sid, rfHash_(key), '', '']);
  return { id: id, key: key, title: title, n: got.n };
}
/* 응답 시트 읽기: 첫 시트 중 첫 칸이 '타임스탬프/Timestamp'인 시트, 학번·번호 열이 있어야 함 */
function rfReadSheet_(ss, since) {
  const sh = ss.getSheets().filter(function (s) { return /^(타임스탬프|timestamp)$/i.test(String(s.getRange(1, 1).getValue()).replace(/\s/g, '')); })[0];
  if (!sh) throw new Error('구글 설문 응답 시트가 아니에요 (첫 칸이 "타임스탬프"인 시트가 없어요)');
  const v = sh.getDataRange().getValues(), names = v[0].map(function (x) { return String(x); });
  let stu = -1; names.forEach(function (n, i) { if (stu < 0 && /학번|번호/.test(n.replace(/\s/g, '')) && !/전화/.test(n)) stu = i; });
  if (stu < 0) throw new Error('학번(또는 번호) 문항이 있는 설문이 아니에요');
  const keep = names.map(function (n, i) { return i === 0 || i === stu || (n && !RF_DROP.test(n.replace(/\s/g, ''))); });
  const head = names.filter(function (n, i) { return keep[i]; }), rows = []; let last = since || 0;
  for (let r = 1; r < v.length; r++) {
    const t = v[r][0]; if (!(t instanceof Date)) continue;
    const ms = t.getTime(); if (ms <= (since || 0)) continue;
    if (ms > last) last = ms;
    rows.push(v[r].map(function (x, i) { return i === 0 ? rfTs_(t) : x instanceof Date ? rfTs_(x) : String(x).slice(0, 1000); }).filter(function (x, i) { return keep[i]; }));
  }
  return { head: head, rows: rows.slice(0, 500), last: last, n: v.length - 1 };
}
/* 만든 설문 읽기: 설문 응답에서 바로 (학번 + 문항 글) */
function rfReadForm_(form, since) {
  const items = form.getItems().filter(function (it) { const t = it.getType(); return t === FormApp.ItemType.TEXT || t === FormApp.ItemType.PARAGRAPH_TEXT; });
  const head = ['타임스탬프'].concat(items.map(function (it) { return it.getTitle(); })), rows = []; let last = since || 0;
  const rs = since ? form.getResponses(new Date(since + 1)) : form.getResponses();
  rs.forEach(function (r) {
    const ms = r.getTimestamp().getTime(); if (ms <= (since || 0)) return;
    if (ms > last) last = ms;
    const by = {}; r.getItemResponses().forEach(function (ir) { by[ir.getItem().getId()] = String(ir.getResponse() || '').slice(0, 1000); });
    rows.push([rfTs_(r.getTimestamp())].concat(items.map(function (it) { return by[it.getId()] || ''; })));
  });
  return { head: head, rows: rows.slice(0, 500), last: last, n: form.getResponses().length };
}

/* ── 새 응답만 가져오기 ── */
function rfPull_(req) {
  auth_(req.pw);
  const it = rfFind_(req.id); rfOwn_(req, it);
  const since = Math.max(0, Number(req.since) || 0);
  if (it.kind === 'made') {
    let form; try { form = FormApp.openById(it.file); } catch (e) { throw new Error('설문 파일을 열지 못했어요 (드라이브에서 지워졌을 수 있어요)'); }
    let open = form.isAcceptingResponses();
    if (open && it.until && it.until < Date.now()) { form.setAcceptingResponses(false); open = false; rfL_().getRange(it.row, 7).setValue(rfNow_()); }
    return Object.assign(rfReadForm_(form, since), { open: open, kind: 'made', title: it.title });
  }
  let ss; try { ss = SpreadsheetApp.openById(it.file); } catch (e) { throw new Error('NOACCESS:' + rfMe_()); }
  return Object.assign(rfReadSheet_(ss, since), { open: true, kind: 'link', title: it.title });
}

/* ── 마감 · 다시 열기 · 지우기 ── */
function rfSet_(req) {
  auth_(req.pw);
  const it = rfFind_(req.id); rfOwn_(req, it);
  const sh = rfL_();
  if (req.del) {
    if (it.kind === 'made') { try { DriveApp.getFileById(it.file).setTrashed(true); } catch (e) {} }   // 설문과 응답을 함께 휴지통으로
    sh.deleteRow(it.row);
    return { del: true };
  }
  if (it.kind !== 'made') throw new Error('연결한 시트의 설문은 구글 설문 화면에서 마감해 주세요');
  const form = FormApp.openById(it.file), on = !req.close;
  form.setAcceptingResponses(on);
  sh.getRange(it.row, 7).setValue(on ? '' : rfNow_());
  if (on) sh.getRange(it.row, 8).setValue('');
  return { open: on };
}

/* 편집기에서 한 번 실행: 설문지·시트·드라이브 권한 허용 */
function 기록설문_시험() {
  const f = FormApp.create('쌤노트 기록설문 권한 시험'); DriveApp.getFileById(f.getId()).setTrashed(true);
  Logger.log('기록설문: ' + Math.max(0, rfL_().getLastRow() - 1) + '개 연결 · 업무판 계정 ' + rfMe_() + ' · 설문 만들기 권한 OK');
}
