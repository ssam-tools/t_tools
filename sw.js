/* 선생님 도구 모음 · 오프라인 사용
   인터넷이 되면 항상 새 파일을 받아 보여 주고(자동 업데이트), 안 되면 지난번에 받아 둔 파일을 보여 줍니다.
   버전 숫자를 따로 올릴 필요가 없습니다. 학생 자료는 다루지 않고, 프로그램 파일만 저장합니다.
   GitHub Pages는 브라우저가 파일을 10분쯤 그대로 쓰게 하므로, 새 파일을 받을 때는 브라우저 저장본을 건너뜁니다(cache: no-cache).
   그래야 새로 올린 화면 파일과 예전 공통 파일이 섞여 화면이 비는 일이 없습니다. */
importScripts('shared/tools.js');
TT_PACKS.forEach(p => { try { importScripts(p.file); } catch (e) {} });   // 교과 팩 도구도 오프라인 저장
const CACHE = 'tt-files-v442';
const CORE = ['./', 'manifest.webmanifest', 'assets/ssambi3-192.png', 'assets/ssambi3-512.png', 'assets/ssambi3-maskable-512.png', 'assets/ssambi3-180.png', 'assets/ssambi3-32.png',
              'shared/look.css', 'shared/tt.css', 'shared/demo.js', 'shared/guides.js', 'shared/focus.js', 'shared/kwbank.js', 'shared/layers.js', 'shared/qevent.js', 'shared/stu.css', 'apps/guide/', 'apps/guide/teacher.html', 'apps/guide/student.html', 'apps/guide/admin.html', 'apps/guide/man.js', 'apps/guide/man.css', 'apps/guide/pages.js', 'apps/guide/intro-teacher.html', 'apps/guide/intro-student.html', 'apps/guide/intro.js', 'apps/guide/intro.css', 'apps/guide/slides.js', 'shared/tt.js', 'shared/tools.js', ...TT_PACKS.map(p => p.file), 'shared/board.js', 'shared/early.js', 'apps/mstudy/', 'apps/kread/', 'shared/mytodo.js', 'shared/mob.js', 'shared/quick.js', 'shared/autostart.js', 'shared/today.js', 'shared/clock.js', 'shared/meal.js', 'shared/vaultui.js', 'shared/vault.js', 'shared/notes.js', 'shared/guidelogic.js', 'shared/attkind.js', 'shared/theme.css', 'shared/calendar.js', 'apps/year/guide.js', 'apps/year/guide.json', 'apps/year/flows.json', 'shared/mathgen.js', 'shared/comci.js', 'shared/ttneis.js', 'shared/autobk.js', 'shared/hwpx.js', 'shared/auto.js', 'shared/fonts.css', 'shared/fill.js', 'shared/libd.js', 'shared/libcache.js', 'shared/vendor/pdfjs/pdf.min.mjs', 'shared/vendor/pdfjs/pdf.worker.min.mjs', 'shared/voice.js', 'shared/mask.js', 'shared/setuk.js', 'shared/neisfill.js', 'shared/helpside.js', 'shared/phrases.js', 'shared/myai.js', 'shared/acts.js', 'shared/ssambi.js', 'shared/ink.js', 'shared/follow.js', 'shared/exam-data.js', 'shared/challenge.js', 'shared/concepts.js', 'shared/worksheet.js', 'shared/sync.html', 'apps/tardy/absence-form.hwpx', 'apps/kread/data.js', 'apps/gym/', 'apps/gym/rooms.js', 'apps/gym/map.js', 'apps/gym/math.js', 'apps/gym/math2.js', 'apps/gym/math3.js', 'apps/gym/math4.js', 'apps/gym/math5.js', 'apps/gym/eng2.js', 'apps/gym/eng3.js', 'apps/gym/more25.js', 'apps/gym/board.html', 'apps/gym/kor.js', 'apps/gym/kor2.js', 'apps/gym/kor3.js', 'apps/gym/kor4.js', 'apps/gym/kor5.js', 'apps/gym/eng.js', 'apps/gym/warm.js', 'apps/gym/sci.js', 'apps/gym/sci2.js', 'apps/gym/soc.js', 'apps/gym/soc2.js', 'apps/gym/coach.js', 'apps/gym/core.js', 'apps/gym/feedback.js', 'apps/gym/his.js', 'apps/gym/vary.js', 'apps/lessonkit/', 'shared/lessonkit.js', 'shared/lessonroad.js', 'shared/mathlab.js', 'shared/mathtools.js', 'apps/mlab/', 'apps/onepage/', 'shared/mathgen.js', 'apps/hmath/', 'apps/hmath/data.js', 'apps/jidang/', 'apps/jidang/subjects.js', 'shared/jdgym.js', 'shared/qr.js', 'shared/clean.js', 'apps/qr/', 'apps/remote/', 'apps/stuprog/', 'apps/sguide/', 'apps/mgen/ans.html', 'shared/peek.js', 'shared/quick.js', 'shared/keys.js', 'shared/joy.js', 'shared/hidden.js', 'shared/sbart.js', 'shared/short.js', 'shared/stage.js', 'shared/yearboard.js', 'shared/sbhome.js', 'shared/sbside.js', 'shared/setpage.js', 'shared/brief.js', 'brief/Brief.gs', 'shared/sbbar.js', 'shared/pocket.js', 'shared/memo.js', 'shared/railct.js', 'shared/me.js', 'shared/v2.css', 'g/schools.js', 'g/sites.js', 'shared/wx.js', 'shared/favs.js', 'shared/talk.js', 'shared/schoolset.js', 'shared/official.js', 'shared/admin.js', 'shared/safe.js', 'shared/clsbook.js', 'shared/clsshare.js', 'shared/cboard.js', 'shared/croom.js', 'shared/lunch.js', 'shared/ciview.js', 'shared/cpost.js', 'apps/room/', 'apps/room/preview.html'];
// 글꼴 파일(shared/fonts/)은 미리 받지 않고, 그 글꼴을 골라 처음 쓸 때 저장해 둡니다(아래 fetch).
const FILES = CORE.concat(TT_TOOLS.filter(t => t.ready && t.href).map(t => t.href));   // 내려받는 PC 프로그램은 저장해 두지 않음

/* v2.193.4 새 버전을 받을 때 파일 200여 개를 한꺼번에 받지 않고 6개씩 나눠 받음
   — 한꺼번에 받으면 학교 와이파이에서 지금 여는 화면이 늦거나 끊겨 '연결할 수 없음'이 뜰 수 있었습니다.
   브라우저 저장본(10분)을 건너뛰어 꼭 새 파일로 채웁니다. */
function addAll(c, list) {
  let i = 0;
  const next = () => i >= list.length ? null : c.add(new Request(list[i++], { cache: 'no-cache', credentials: 'same-origin' })).catch(() => null).then(next);
  return Promise.all([1, 2, 3, 4, 5, 6].map(next));
}
/* v2.194.1 점검 기록: 새 버전으로 바뀌는 순간 첫 화면이 안 뜨는 원인을 찾기 위해, 화면을 열 때의 처리 과정만 짧게 적어 둡니다.
   주소의 ? 뒤·학생 자료는 적지 않습니다. /__swdiag 주소로만 볼 수 있습니다. */
const DIAG = [];
function dlog(s) {
  try {
    DIAG.push(new Date().toISOString().slice(5, 23) + ' ' + CACHE + ' ' + s); if (DIAG.length > 60) DIAG.shift();
    caches.open('tt-diag').then(c => c.put('/__diag/' + CACHE, new Response(DIAG.join('\n')))).catch(() => null);
  } catch (x) {}
}
self.addEventListener('install', e => {
  dlog('install start');
  e.waitUntil(caches.open(CACHE).then(c => addAll(c, Array.from(new Set(FILES)))).then(() => { dlog('install done, skipWaiting'); return self.skipWaiting(); }));
});
self.addEventListener('activate', e => {
  dlog('activate');
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE && (k.indexOf('tt-files-') === 0 || k.indexOf('teacher-tools-') === 0)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
/* v2.12.6 빠르게: 최근에 받은 파일 표시 · 받는 중인 파일(같은 파일을 두 번 받지 않게) · 미리 받기(warm) */
const FRESH = new Map(), INFL = new Map(), FRESH_MS = 90000;
function fresh(k) { const t = FRESH.get(k); return !!t && Date.now() - t < FRESH_MS; }
function netGet(cache, k) {
  const p = fetch(k, { cache: 'no-cache', credentials: 'same-origin' }).then(res => {
    INFL.delete(k);
    if (res && res.ok) { cache.put(k, res.clone()); FRESH.set(k, Date.now()); }
    return res;
  }, err => { INFL.delete(k); throw err; });
  INFL.set(k, p.then(r => r && r.ok, () => false));
  return p;
}
self.addEventListener('message', e => {
  const d = e.data; if (!d || typeof d.warm !== 'string') return;
  let u; try { u = new URL(d.warm, self.location.href); } catch (x) { return; }
  if (u.origin !== location.origin || u.pathname.indexOf('/downloads/') >= 0) return;
  const k = u.origin + u.pathname;
  if (fresh(k) || INFL.has(k)) return;
  e.waitUntil(caches.open(CACHE).then(c => netGet(c, k)).catch(() => null));
});
/* v2.193.0 메뉴 반응 빠르게: 버전 표시 확인
   예전에는 서비스 워커가 쉬었다 깨면(90초쯤) 화면의 공통 파일 수십 개를 하나하나 인터넷에 다시 물어서, 학교 와이파이가 느리면 메뉴가 늦게 떴습니다.
   이제 작은 version.json 하나만 물어 보고, 쌤 노트 버전이 그대로면 저장해 둔 파일(같은 버전 때 받은 것)을 바로 씁니다.
   버전이 바뀌었으면 예전처럼 새 파일을 받아서 새 화면과 옛 공통 파일이 섞이지 않습니다. 새로 받은 파일에는 받을 때의 버전을 적어 둡니다. */
const VER_HDR = 'x-tt-ver', VER_MS = 60000;
let VER = null, VER_AT = 0, VER_P = null;
function serverVer() {
  if (VER && Date.now() - VER_AT < VER_MS) return Promise.resolve(VER);
  if (VER_P) return VER_P;
  const get = fetch('version.json', { cache: 'no-store', credentials: 'same-origin' }).then(r => r.ok ? r.json() : null).then(j => {
    VER_P = null; if (j && j.v) { VER = String(j.v); VER_AT = Date.now(); } return VER;
  }, () => { VER_P = null; return null; });
  VER_P = Promise.race([get, new Promise(r => setTimeout(() => r(null), 2500))]);   // 2.5초 안에 답이 없으면 예전 방식
  return VER_P;
}
function stamp(res, v) {
  if (!v || !res || !res.ok || res.type === 'opaque') return Promise.resolve(res);
  return res.clone().blob().then(b => { const h = new Headers(res.headers); h.set(VER_HDR, v); return new Response(b, { status: res.status, statusText: res.statusText, headers: h }); }, () => res);
}
function netGetV(cache, k, v) {
  const p = fetch(k, { cache: 'no-cache', credentials: 'same-origin' }).then(res => {
    INFL.delete(k);
    if (res && res.ok) { stamp(res, v).then(r2 => cache.put(k, r2)).catch(() => null); FRESH.set(k, Date.now()); }
    return res;
  }, err => { INFL.delete(k); throw err; });
  INFL.set(k, p.then(r => r && r.ok, () => false));
  return p;
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (/\/__swdiag$/.test(new URL(req.url).pathname)) {
    e.respondWith(caches.open('tt-diag').then(c => c.keys().then(ks => Promise.all(ks.map(k => c.match(k).then(r => r.text())))))
      .then(t => new Response(t.join('\n\n') || 'empty', { headers: { 'content-type': 'text/plain; charset=utf-8' } })));
    return;
  }
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (new URL(req.url).pathname.indexOf('/downloads/') >= 0) return;            // 큰 실행파일은 그대로 내려받기
  if (/\/version\.json$/.test(new URL(req.url).pathname)) return;               // 새 버전 확인은 늘 인터넷에서 (저장본에 쌓지 않음)
  if (req.mode === 'navigate' && new URL(req.url).searchParams.has('swt')) {                 // v2.194.2 임시 시험(다음 버전에서 지움)
    const n = new URL(req.url).searchParams.get('swt'), su = new URL(req.url), bare = su.origin + su.pathname;
    dlog('swt' + n + ' start');
    const w = p => e.respondWith(p.then(r => { dlog('swt' + n + ' ok st=' + r.status + ' red=' + r.redirected + ' url=' + r.url); return r; }, err => { dlog('swt' + n + ' FAIL ' + err); throw err; }));
    if (n === '1') return w(fetch(bare, { credentials: 'same-origin' }));
    if (n === '2') return w(fetch(bare, { credentials: 'same-origin' }).then(r => new Response(r.body, { status: r.status, statusText: r.statusText, headers: r.headers })));
    if (n === '3') return w(fetch(req));
    if (n === '5') return w(caches.match(bare, { ignoreSearch: true }).then(r => r || fetch(bare)));
    if (n === '6') return w(caches.match(bare, { ignoreSearch: true }).then(r => r ? r.blob().then(b => new Response(b, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } })) : fetch(bare)));
    dlog('swt' + n + ' native'); return;
  }
  // 화면 주소의 ?뒤(공유로 받은 글 ?text=… 등)는 화면 안에서만 읽습니다. 서버로 보내지도, 저장본에 남기지도 않도록 떼어 냅니다(녹음 3단계).
  const u = new URL(req.url), url = req.mode === 'navigate' && u.search ? u.origin + u.pathname : req.url;
  // v2.193.1 새 버전이 올라온 직후 예전 저장본이 지워지는 순간에 화면이 '연결할 수 없음'으로 뜨지 않게 — 무슨 일이 있어도 마지막엔 인터넷에서 받기
  //         v2.193.4 인터넷도 안 되면 어느 저장본(새 버전·옛 버전)에서든 찾아서 보여 줌
  const last = () => { if (req.mode === 'navigate') dlog('nav fallback ' + u.pathname); return fetch(url, { credentials: 'same-origin' }).then(r => r, err => { dlog('net err ' + u.pathname + ' ' + err); return caches.match(url, { ignoreSearch: true }).then(h => h || Promise.reject(err)); }); };
  const safe = p => p.then(r => r || last(), last);
  // v2.12.2 버전이 붙은 파일(…js?v=2.12.2)은 저장본을 바로 보여 주고, 뒤에서 새로 받아 둠 → 메뉴를 눌렀을 때 화면이 빨리 뜸
  //         버전이 바뀌면 주소가 달라지므로 새 파일을 받음(예전 파일과 섞이지 않음)
  if (req.mode !== 'navigate' && u.searchParams.has('v') && !/\.\d{10,}$/.test(u.searchParams.get('v'))) {
    e.respondWith(caches.open(CACHE).then(cache => cache.match(req).then(hit => {
      const fromNet = fetch(req, { cache: 'no-cache', credentials: 'same-origin' }).then(res => { if (res && res.ok) cache.put(req, res.clone()); return res; });
      if (hit) { e.waitUntil(fromNet.catch(() => null)); return hit; }
      return fromNet.catch(() => cache.match(req, { ignoreSearch: true }));
    })));
    return;
  }
  if (req.mode === 'navigate') serverVer();                                     // 화면을 열 때 버전 확인을 미리 시작
  else if (!/\/(history|apps\/guide\/shots)\//.test(u.pathname)) {             // 제작 히스토리·안내서 그림은 버전 없이 따로 올라오므로 제외

    e.respondWith(safe(caches.open(CACHE).then(cache => cache.match(url).then(hit => {
      if (!hit || !hit.headers.get(VER_HDR)) return plain(cache);
      return serverVer().then(v => {
        if (!v && VER && hit.headers.get(VER_HDR) === VER) return hit;          // 버전 확인이 늦으면(느린 와이파이) 마지막으로 확인한 버전 기준
        if (!v || hit.headers.get(VER_HDR) !== v) return plain(cache);
        return hit;                                                                // 같은 버전 때 받은 파일 → 바로
      });
    }))));
    return;
  }
  if (req.mode === 'navigate') {
    const t0 = Date.now(), np = u.pathname; dlog('nav start ' + np);
    e.respondWith(safe(caches.open(CACHE).then(plain)).then(r => { dlog('nav ok ' + np + ' ' + (Date.now() - t0) + 'ms st=' + r.status + ' type=' + r.type + ' red=' + r.redirected + ' url=' + new URL(r.url || url).pathname); return r; },
      err => { dlog('nav FAIL ' + np + ' ' + (Date.now() - t0) + 'ms ' + err); throw err; }));
    return;
  }
  e.respondWith(safe(caches.open(CACHE).then(plain)));
  function plain(cache) {
    const v = VER;
    // v2.12.6 방금(90초 안) 인터넷에서 받은 파일은 다시 묻지 않고 저장본을 바로 씀 → 다른 메뉴로 넘어갈 때 빠름
    //         (첫 화면에서 받은 공통 파일 · 메뉴에 마우스를 올렸을 때 미리 받은 화면)
    if (fresh(url)) return cache.match(url).then(hit => hit || netGetV(cache, url, v));
    if (INFL.has(url)) return INFL.get(url).then(r => r ? cache.match(url) : null).then(hit => hit || netGetV(cache, url, v));
    const fromNet = netGetV(cache, url, v);
    const slow = new Promise(resolve => setTimeout(resolve, 4000));       // 4초 안에 안 오면 저장본으로
    return Promise.race([fromNet.catch(() => null), slow]).then(res =>
      res || cache.match(req, { ignoreSearch: true }).then(hit => hit || fromNet));
  }
});
