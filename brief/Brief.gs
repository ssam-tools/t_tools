/* 쌤 노트 브리핑 알림 — 선생님 "개인" 구글 계정의 Apps Script (학교 업무판에 넣지 마세요) — jidangmath가 Claude와 함께 제작
   쌤 노트가 앞으로 7일치 브리핑 글을 여기에 올려 두면, 정해진 시각(평일)에 내 텔레그램으로 보냅니다.
   준비: ① 프로젝트 설정 → 스크립트 속성에 BOT_TOKEN 추가  ② 만든 봇 대화창에서 [시작]  ③ 함수 '설치' 실행
        ④ 배포 → 새 배포 → 웹 앱 (실행: 나 · 액세스: 모든 사용자)  ⑤ 웹 앱 주소와 연결 열쇠를 쌤 노트에 입력
   봇 토큰은 이 스크립트 속성에만 둡니다. */
var TZ = 'Asia/Seoul';
var SITE = 'https://ssam-tools.github.io/t_tools/';

function P_() { return PropertiesService.getScriptProperties(); }
function now_(f) { return Utilities.formatDate(new Date(), TZ, f); }
function min_(t) { var a = String(t).split(':'); return Number(a[0]) * 60 + Number(a[1]); }

function tg_(method, body) {
  var token = String(P_().getProperty('BOT_TOKEN') || '').trim();
  if (!token) throw new Error('스크립트 속성 BOT_TOKEN 이 없습니다.');
  var r = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/' + method,
    { method: 'post', contentType: 'application/json', payload: JSON.stringify(body || {}), muteHttpExceptions: true });
  var j = JSON.parse(r.getContentText() || '{}');
  if (!j.ok) throw new Error('텔레그램: ' + (j.description || r.getResponseCode()));
  return j.result;
}
function send_(text) {
  var chat = P_().getProperty('CHAT_ID');
  if (!chat) throw new Error('함수 "설치"를 먼저 실행해 주세요.');
  tg_('sendMessage', { chat_id: chat, text: String(text).slice(0, 3500), disable_web_page_preview: true,
    reply_markup: { inline_keyboard: [[{ text: '🍎 쌤 노트 열기', url: SITE }]] } });
}

/* 처음 한 번 (다시 실행해도 괜찮아요) */
function 설치() {
  var p = P_();
  if (!p.getProperty('CHAT_ID')) {
    var u = tg_('getUpdates', {}), chat = '';
    for (var i = u.length - 1; i >= 0; i--) {
      var m = u[i].message;
      if (m && m.chat && m.chat.type === 'private') { chat = String(m.chat.id); break; }
    }
    if (!chat) throw new Error('텔레그램에서 내가 만든 봇을 열고 [시작]을 누른 뒤(아무 글이나 보낸 뒤) 다시 실행해 주세요.');
    p.setProperty('CHAT_ID', chat);
  }
  if (!p.getProperty('KEY')) p.setProperty('KEY', Utilities.getUuid().replace(/-/g, ''));
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('시각확인').timeBased().everyMinutes(5).create();
  send_('🦉 쌤비 브리핑 준비 완료!\n이제 쌤 노트에 웹 앱 주소와 연결 열쇠를 넣어 주세요.');
  Logger.log('연결 열쇠: ' + p.getProperty('KEY'));
}

/* 5분마다: 평일, 정한 시각이 지나면 하루 한 번씩 */
function 시각확인() {
  if (Number(now_('u')) > 5) return;
  var p = P_(), today = now_('yyyy-MM-dd'), m = min_(now_('HH:mm'));
  var set = JSON.parse(p.getProperty('SET') || 'null');
  if (!set || !set.on) return;
  ['am', 'pm'].forEach(function (slot) {
    var at = min_(set[slot]);
    if (m < at || m >= at + 60 || p.getProperty('SENT_' + slot) === today) return;
    var rec = JSON.parse(p.getProperty('D_' + today) || 'null');
    if (rec && rec.off) return;
    var text = '';
    if (rec) {
      text = rec[slot];
      if (set.at && Date.now() - set.at > 3 * 864e5) text += '\n⚠ 마지막 갱신 ' + Utilities.formatDate(new Date(set.at), TZ, 'M/d') + ' — 쌤 노트를 한 번 열어 주세요';
    } else if (slot === 'am' && set.at && Date.now() - set.at < 12 * 864e5) {
      text = '🦉 오늘 브리핑 자료가 없어요. 쌤 노트 홈을 한 번 열어 주세요.';
    }
    if (!text) return;
    send_(text);
    p.setProperty('SENT_' + slot, today);
  });
}

function wipe_() {
  var p = P_();
  Object.keys(p.getProperties()).forEach(function (k) { if (/^(D_|SET$|SENT_)/.test(k)) p.deleteProperty(k); });
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doPost(e) {
  try {
    var q = JSON.parse(e.postData.contents), p = P_();
    if (!p.getProperty('KEY') || q.key !== p.getProperty('KEY')) return out_({ ok: false, err: 'KEY' });
    if (q.a === 'save') {
      var today = now_('yyyy-MM-dd'), all = p.getProperties();
      Object.keys(all).forEach(function (k) { if (k.indexOf('D_') === 0 && (k.slice(2) < today || q.days[k.slice(2)])) p.deleteProperty(k); });
      Object.keys(q.days).slice(0, 10).forEach(function (d) {
        if (!/^\d{4}-\d\d-\d\d$/.test(d) || d < today) return;
        var r = q.days[d];
        p.setProperty('D_' + d, JSON.stringify({ off: !!r.off, am: String(r.am || '').slice(0, 1200), pm: String(r.pm || '').slice(0, 1200) }));
      });
      p.setProperty('SET', JSON.stringify({ on: !!q.set.on, am: String(q.set.am), pm: String(q.set.pm), at: Date.now() }));
      return out_({ ok: true });
    }
    if (q.a === 'test') { send_('🧪 시험 보내기\n\n' + String(q.text || '')); return out_({ ok: true }); }
    if (q.a === 'off') { wipe_(); return out_({ ok: true }); }
    return out_({ ok: false, err: 'WHAT' });
  } catch (err) {
    return out_({ ok: false, err: String(err.message || err) });
  }
}
