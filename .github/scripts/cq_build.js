/* 쌤 노트 · 오늘의 한 문제 자료 만들기 (PLAN_교실화면 6단계, v2.84)
   공부 Gym 문제 은행(apps/gym/*.js)에서 보기가 정해진 문항만 골라
     shared/cq.js  — 문제·보기 (교실 화면이 늘 받음, 정답 없음)
     shared/cqa.js — 정답·해설 (정답 공개 시각이 지나야 교실 화면이 받음 · 공부 Gym은 푼 뒤에 받음)
   를 만듭니다. 문제 은행이 늘면 저장소 맨 위에서:  node .github/scripts/cq_build.js */
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), G = path.join(ROOT, 'apps', 'gym') + '/';
const ctx = {console, Math, Date, JSON, Object, Array, String, Number, RegExp, window: {}, document: {}}; vm.createContext(ctx);
['../kread/data.js', 'math.js', 'math2.js', 'math3.js', 'math4.js', 'kor2.js', 'kor3.js', 'kor4.js', 'kor5.js', 'kor.js', 'kor6.js', 'eng.js', 'eng2.js', 'warm.js',
 'sci.js', 'sci2.js', 'sci3.js', 'soc.js', 'soc2.js', 'soc3.js', 'his.js', 'rooms.js'].forEach(f => {
  const src = fs.readFileSync(G + f, 'utf8').replace(/^(\s*)(var|const|let) (GYM_[A-Z]+|KR_DATA)\s*=/m, '$1globalThis.$3 =');
  vm.runInContext(src, ctx, {filename: f});
});
const R = ctx.GYM_ROOMS, PER = 80;
function h32(s){ let h = 2166136261; for(const ch of s){ h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed){ let x = seed || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
const Q = {}, A = {};
['kor', 'math', 'eng', 'sci', 'soc', 'his'].forEach(room => {
  const r = R[room]; if(!r) return;
  const BAD = /윗글|위 글|이 글|지문|보기〉|<보기>|자료|그래프|표에서|위의|다음 글|그림/;
  let L = (r.bank || []).concat(r.deep || []).map(x => {
    if(!x || !x.mk) return x;
    const keep = ctx.Math.random; ctx.Math.random = rng(h32('mk' + x.id)); let o = null; try{ o = x.mk(); }catch(e){} ctx.Math.random = keep;   // 보기를 만드는 문항은 한 번만 고정
    return o && o.c ? Object.assign({}, x, o, {mk: null}) : null;
  }).filter(x => x && x.id && !x.ds && !BAD.test(String(x.q || '') + String(x.ask || '')) && Array.isArray(x.c) && x.c.length >= 2 && x.a != null && String(x.q || '').length <= 160 && x.c.every(c => String(c).length <= 60));
  const four = L.filter(x => x.c.length >= 4); if(four.length >= 40) L = four.concat(L.filter(x => x.c.length < 4).slice(0, Math.max(0, PER - four.length)));
  L.sort((a, b) => h32(a.id) - h32(b.id)); L = L.slice(0, PER);
  Q[room] = L.map(x => {
    let c = x.c.map((t, i) => ({t: String(t), ok: i === x.a}));
    if(!x.ox && !(c.length === 2 && c[0].t === "O")){ const rnd = rng(h32('cq' + x.id)); for(let i = c.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } }
    A[x.id] = [c.findIndex(y => y.ok), String(x.e || '')];
    return [x.id, String(x.q), String(x.ask || ''), c.map(y => y.t)];
  });
});
const head = '/* 쌤 노트 · 오늘의 한 문제 — 공부 Gym 문제 은행에서 고른 문항 (만든 곳: .github/scripts/cq_build.js · 직접 고치지 마세요)\n';
fs.writeFileSync(path.join(ROOT, 'shared', 'cq.js'), head + '   문항 [id, 문제(대괄호 = 밑줄), 물음, [보기]] · 정답은 cqa.js 에 따로 */\nvar TT_CQ = ' + JSON.stringify(Q) + ';\n');
fs.writeFileSync(path.join(ROOT, 'shared', 'cqa.js'), head + '   정답·해설 {id: [정답 보기 번호(0부터), 해설]} — 교실 화면은 정답 공개 시각 뒤에만 받습니다 */\nvar TT_CQA = ' + JSON.stringify(A) + ';\n');
console.log(Object.keys(Q).map(k => k + ' ' + Q[k].length).join(' · '));
