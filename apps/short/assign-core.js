/* 쌤 노트 · 🧩 희망 배정 계산 (v2.177 · PLAN_희망배정) — 화면 없이 계산만. 담임 기기 브라우저(또는 Node 시험)에서 실행.
   solve(spec) → {asg:{번호:{a:영역번호|-1, how}}, left:[번호], log:[...], seed}
   spec = {areas:[{c:정원, g:""|"남"|"여"}], R:지망 수(0이면 친구 희망만),
           students:[{no, g, s:제출했나, p:[지망 영역번호…], f:[친구 번호…]}],
           grp:같이 지원 묶음 최대(1=안 씀), seed, lock:{번호:영역}, bans:[[번호,번호]…], w:{번호:가중치}}
   규칙: ① 고정(lock)을 먼저 넣음 ② 서로 지목한 친구끼리 묶음(최대 grp명, 금지 쌍은 묶지 않음)
         ③ 지망 라운드: 라운드마다 영역별 지원자를 무작위(씨앗) 순서로 세워 남은 정원까지 확정
         ④ 못 받은 묶음은 흩어져 자기 지망으로 다시 도전 ⑤ 남은 자리 채우기(미제출 포함) ⑥ 그래도 못 넣으면 left
   같은 spec(씨앗 포함)이면 항상 같은 결과 → '다시 계산해서 확인' 가능. */
(function(root){
  "use strict";
  function rng(seed){ var a = seed >>> 0; return function(){ a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function solve(sp){
    var seed = sp.seed != null ? sp.seed : Math.floor(Math.random() * 4294967296), rnd = rng(seed), A = sp.areas, R = sp.R || 0, grp = Math.max(1, sp.grp || 1);
    var by = {}, order = []; sp.students.forEach(function(s){ by[s.no] = s; order.push(s.no); });
    var rem = A.map(function(a){ return a.c; }), inA = A.map(function(){ return []; }), asg = {}, log = [], bans = {};
    (sp.bans || []).forEach(function(b){ (bans[b[0]] = bans[b[0]] || {})[b[1]] = 1; (bans[b[1]] = bans[b[1]] || {})[b[0]] = 1; });
    function banned(x, y){ return !!(bans[x] && bans[x][y]); }
    function put(no, a, how){ asg[no] = {a: a, how: how}; rem[a]--; inA[a].push(no); }
    function gOk(a, no){ var g = by[no] && by[no].g; return !(A[a].g && g && A[a].g !== g); }
    function ok(a, m){
      if(rem[a] < m.length) return false;
      for(var i = 0; i < m.length; i++){ if(!gOk(a, m[i])) return false; for(var j = 0; j < inA[a].length; j++) if(banned(m[i], inA[a][j])) return false; for(var k = 0; k < i; k++) if(banned(m[i], m[k])) return false; }
      return true;
    }
    function wOf(m){ var t = 0; m.forEach(function(n){ t += (sp.w && sp.w[n]) || 1; }); return t / m.length; }
    function key(m){ return -Math.log(Math.max(1e-9, rnd())) / wOf(m); }     /* 가중 무작위 순서(작을수록 먼저) */
    function shuffle(l){ for(var i = l.length - 1; i > 0; i--){ var j = Math.floor(rnd() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
    /* ① 고정 */
    Object.keys(sp.lock || {}).forEach(function(n){ n = +n; var a = sp.lock[n]; if(by[n] && A[a] && rem[a] > 0){ put(n, a, "lock"); } });
    var free = order.filter(function(n){ return !asg[n]; });
    /* ② 묶음 */
    var units = [], seen = {};
    function mutual(x, y){ var a = by[x], b = by[y]; return a && b && a.s && b.s && (a.f || []).indexOf(y) >= 0 && (b.f || []).indexOf(x) >= 0 && !banned(x, y); }
    free.forEach(function(n){
      if(seen[n]) return; seen[n] = 1;
      var comp = [n], qi = 0;
      if(grp > 1) while(qi < comp.length){ var c = comp[qi++]; (by[c].f || []).forEach(function(y){ if(!seen[y] && asg[y] == null && mutual(c, y)){ seen[y] = 1; comp.push(y); } }); }
      for(var i = 0; i < comp.length; i += grp) units.push({m: comp.slice(i, i + grp)});
    });
    /* 묶음의 지망 = 모두가 적은 영역(순위 합이 작은 순). 없으면 흩어짐 */
    units.forEach(function(u){
      var m = u.m; u.split = false; u.list = [];
      if(m.length === 1){ var s = by[m[0]]; u.list = (s.s ? (s.p || []) : []).slice(0, R); return; }
      if(R === 0){ u.list = []; return; }
      var sc = {}; A.forEach(function(_, a){ var t = 0, all = true; m.forEach(function(n){ var i = (by[n].p || []).indexOf(a); if(i < 0 || i >= R) all = false; else t += i; }); if(all) sc[a] = t; });
      u.list = Object.keys(sc).map(Number).sort(function(x, y){ return sc[x] - sc[y] || x - y; });
      if(!u.list.length){ u.split = true; }
    });
    var pend = [];
    units.forEach(function(u){ if(u.split){ u.m.forEach(function(n){ log.push({t: "split", no: n}); pend.push({m: [n], list: (by[n].s ? (by[n].p || []) : []).slice(0, R), again: true}); }); } else pend.push(u); });
    /* ③ 지망 라운드 */
    function rounds(set){
      for(var r = 0; r < R; r++){
        var per = {}; set.forEach(function(u){ if(!u.done && u.list[r] != null){ (per[u.list[r]] = per[u.list[r]] || []).push(u); } });
        Object.keys(per).map(Number).sort(function(a, b){ return a - b; }).forEach(function(a){
          var cand = per[a], over = cand.reduce(function(t, u){ return t + u.m.length; }, 0) > rem[a];
          cand.forEach(function(u){ u.k = key(u.m); }); cand.sort(function(x, y){ return x.k - y.k; });
          var won = [];
          cand.forEach(function(u){ if(ok(a, u.m)){ u.m.forEach(function(n){ put(n, a, (u.m.length > 1 ? "g" : "r") + (r + 1)); }); u.done = true; won.push(u.m.slice()); } });
          log.push({t: "round", r: r + 1, a: a, n: cand.length, over: over, c: cand.map(function(u){ return u.m.slice(); }), won: won});
        });
      }
    }
    rounds(pend);
    /* ④ 못 받은 묶음 → 흩어져 개별로 다시 */
    var again = [];
    pend.forEach(function(u){ if(u.done) return; if(u.m.length > 1 && R > 0){ u.m.forEach(function(n){ log.push({t: "split", no: n}); again.push({m: [n], list: (by[n].s ? (by[n].p || []) : []).slice(0, R), again: true}); }); u.done = "x"; } });
    rounds(again);
    /* ⑤ 남은 자리 채우기: 묶음(R=0) 먼저 → 낱개 */
    function fill(m, how){
      var cand = []; A.forEach(function(_, a){ if(ok(a, m)) cand.push(a); });
      if(!cand.length) return false;
      var tot = cand.reduce(function(t, a){ return t + rem[a]; }, 0), x = rnd() * tot, pick = cand[cand.length - 1];
      for(var i = 0; i < cand.length; i++){ x -= rem[cand[i]]; if(x < 0){ pick = cand[i]; break; } }
      m.forEach(function(n){ put(n, pick, how); }); return true;
    }
    shuffle(pend.filter(function(u){ return !u.done && u.m.length > 1; })).forEach(function(u){ if(fill(u.m, "g0")) u.done = true; else { u.m.forEach(function(n){ again.push({m: [n], list: []}); }); u.done = "x"; } });
    var rest = []; order.forEach(function(n){ if(!asg[n]) rest.push(n); });
    shuffle(rest).forEach(function(n){ fill([n], by[n].s ? "fill" : "nosub"); });
    var left = order.filter(function(n){ return !asg[n]; });
    left.forEach(function(n){ asg[n] = {a: -1, how: "none"}; });
    return {asg: asg, left: left, log: log, seed: seed};
  }
  /* 한 학생을 손으로 옮긴 뒤 영역별 인원 */
  function count(areas, asg){ var c = areas.map(function(){ return 0; }); Object.keys(asg).forEach(function(n){ var a = asg[n].a; if(a >= 0) c[a]++; }); return c; }
  var api = {solve: solve, count: count, rng: rng};
  if(typeof module !== "undefined" && module.exports) module.exports = api; else root.TTASSIGNCORE = api;
})(typeof window !== "undefined" ? window : this);
