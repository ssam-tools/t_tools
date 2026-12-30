/* 쌤 노트 도우미 — 이 PC의 컴시간알리미 시간표 파일 읽기 (0.8)
   쌤 노트 화면이 물어볼 때만, 아래 폴더의 세 파일만 읽습니다. 고치거나 인터넷으로 보내지 않습니다.
   교사 이름 파일(교사명.kim)은 읽지 않고, 쌤 노트에는 수업 칸만 돌려줍니다(내 것, 그리고 기본 시간표로 확실히 찾은 다른 선생님들 것 — 번호로만 구분, 이름 없음). */
importScripts('comdat.js');
const DIRS = ['file:///C:/Program Files (x86)/알림이/dat/tmp/', 'file:///C:/Program Files/알림이/dat/tmp/'];
const OK_FROM = /^(https:\/\/ssam-tools\.github\.io\/t_tools\/|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/)/;
async function get(dir, name) { return fetch(encodeURI(dir + name), { cache: 'no-store' }); }
async function readComci(m) {
  if (!await chrome.extension.isAllowedFileSchemeAccess()) return { ok: false, why: 'perm' };
  for (const dir of DIRS) {
    let hr, cal, sb = '';
    try { hr = await get(dir, 'dayhour.kim'); cal = await (await get(dir, '주간일자.kim')).arrayBuffer(); } catch (e) { continue; }
    const fileAt = Date.parse(hr.headers.get('last-modified') || '') || 0, hour = await hr.arrayBuffer();
    try { sb = new TextDecoder('euc-kr').decode(await (await get(dir, '과목명.kim')).arrayBuffer()); } catch (e) { }
    const r = Object.assign({ fileAt }, SSComdat.read(cal, hour, sb, m.base, m.from));
    if (Array.isArray(m.bases) && m.bases.length) {   // 다른 선생님들의 바뀐 수업 (0.8): 번호만 오가고 이름은 없음
      const a = SSComdat.readAll(cal, hour, m.bases, m.from);
      if (a.ok) r.all = a.all;
    }
    return r;
  }
  return { ok: false, why: 'none' };
}
chrome.runtime.onMessage.addListener((m, from, reply) => {
  if (!m || m.type !== 'comci-read' || from.id !== chrome.runtime.id || !OK_FROM.test(from.url || '')) return;
  readComci(m).then(reply, () => reply({ ok: false, why: 'error' }));
  return true;
});
