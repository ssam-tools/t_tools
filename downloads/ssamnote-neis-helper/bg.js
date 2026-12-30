/* 쌤 노트 도우미 — 이 PC의 컴시간알리미 시간표 파일 읽기 (0.7)
   쌤 노트 화면이 물어볼 때만, 아래 폴더의 세 파일만 읽습니다. 고치거나 인터넷으로 보내지 않습니다.
   교사 이름 파일(교사명.kim)은 읽지 않고, 쌤 노트에는 내 수업 칸만 돌려줍니다. */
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
    return Object.assign({ fileAt }, SSComdat.read(cal, hour, sb, m.base, m.from));
  }
  return { ok: false, why: 'none' };
}
chrome.runtime.onMessage.addListener((m, from, reply) => {
  if (!m || m.type !== 'comci-read' || from.id !== chrome.runtime.id || !OK_FROM.test(from.url || '')) return;
  readComci(m).then(reply, () => reply({ ok: false, why: 'error' }));
  return true;
});
