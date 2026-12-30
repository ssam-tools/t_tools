/* 쌤 노트 v2.234 · 컴시간 변동 시간표 자동 반영 (쌤 노트 도우미 확장 0.7.0 이상, 컴시간알리미가 깔린 PC)
   - 컴시간알리미가 이 PC에 저장해 둔 시간표 파일을 확장이 읽어, 내 수업 칸만 넘겨줍니다. 컴시간 서버에는 접속하지 않습니다.
   - 확장에는 내 기본 시간표의 반 번호만 보내고, 확장은 그것과 가장 잘 맞는 시간표를 내 것으로 봅니다(시간표로 못 찾으면 이름으로 확인, 0.9). 애매하면 반영하지 않습니다.
   - 학교에 수업이 하나도 없는 요일(공휴일 등)과 기본 시간표의 반이 아닌 칸(동아리 등)은 그대로 둡니다.
   - 반영한 뒤 선생님이 직접 고친 칸은 다시 바꾸지 않습니다. 기록은 이 기기 "tt_ttcomci_v1"에만.
   - v2.248: 컴시간알리미가 없는 기기는 학교 업무판에서 받은 묶음(shared/ttshare.js)을 같은 방식으로 반영합니다. 받은 때(fileAt)가 더 옛것이면 덮지 않습니다.
   TTComciAuto.last() → {at, fileAt, ok, why, msg, ext, weeks:[{mon, n, list, prev, done}]} · undo(mon) · ask() */
var TTComciAuto = window.TTComciAuto || (function(){
  "use strict";
  if(!window.TT || TT.classroom) return null;
  var KEY = "tt_ttcomci_v1", GAP = 5 * 60000, DOW = "일월화수목금토", ext = "";
  var WHY = {perm: "크롬 확장 설정에서 '파일 URL에 대한 액세스 허용'을 켜 주세요.", none: "이 PC에서 컴시간알리미 시간표를 찾지 못했어요.",
    base: "기본 시간표에 반(예: 304)이 4칸 이상 있어야 내 시간표를 찾을 수 있어요.", match: "컴시간에서 내 시간표를 확실히 찾지 못해 반영하지 않았어요. 기본 시간표가 지금과 맞는지 봐 주세요.",
    format: "컴시간알리미의 저장 방식이 바뀐 것 같아 반영을 멈췄어요. 컴시간에서 직접 확인해 주세요.", error: "컴시간 시간표를 읽다가 문제가 생겼어요."};
  function meta(){ return TT.store.get(KEY, null) || {}; }
  function save(M){ TT.store.set(KEY, M); try{ window.dispatchEvent(new Event("tt-comci-state")); }catch(e){} }
  function fire(){ try{ window.dispatchEvent(new Event("tt-home-change")); window.dispatchEvent(new Event("tt-timetable-auto")); }catch(e){} }
  function thisMon(){ var d = new Date(), w = d.getDay(); d.setDate(d.getDate() + (w === 0 ? 1 : w === 6 ? 2 : 0)); return TT.timetable.monday(d); }   // 주말이면 다음 주
  function name(s){ return !s ? "공강" : +s.cls > 100 ? Math.floor(s.cls / 100) + "-" + (s.cls % 100) : String(s.code || ""); }
  function same(a, b){ return TT.timetable.same(a, b); }
  function put(slots, k, v){ if(v) slots[k] = v; else delete slots[k]; }

  function plan(w, t, old, shared){
    var kept = [], H = shared && !old ? TT.timetable.hand(w.mon) : {}, cur = TT.timetable.week(w.mon), next = {}, done = {}, list = [], on = {};
    (w.days || []).forEach(function(d){ on[d] = 1; });
    Object.keys(cur).forEach(function(k){ next[k] = cur[k]; });
    t.periods.forEach(function(p){ for(var d = 1; d <= 5; d++){
      if(!on[d]) continue;
      var k = d + "-" + p.n, was = cur[k] || null, c = w.slots[k], b = t.slots[k];
      if(was && !(+was.cls > 100) && !c) continue;                          // 동아리·창체 등 반이 아닌 칸
      var want = !c ? null : was && +was.cls === c.cls ? was : b && +b.cls === c.cls ? b : {code: String(c.cls), cls: c.cls, subj: c.subj || ""};
      if(want && want !== was && want !== b){                               // 과목 이름은 기본 시간표에서 쓰던 말로
        Object.keys(t.slots).some(function(x){ var s = t.slots[x]; if(+s.cls === c.cls && s.subj){ want.subj = s.subj; return true; } return false; });
      }
      done[k] = want;
      if(same(want, was)) continue;
      if(old && k in old && !same(old[k], was)){ done[k] = old[k]; kept.push(DOW[d] + " " + p.n + "교시(컴시간은 " + name(want) + ")"); continue; }   // 지난번 반영 뒤 직접 고친 칸은 지킴
      if(H[k]){ kept.push(DOW[d] + " " + p.n + "교시(컴시간은 " + name(want) + ")"); continue; }   // 처음 함께 받을 때 이미 직접 고쳐 둔 칸도 지킴
      put(next, k, want); list.push(DOW[d] + " " + p.n + "교시 " + name(was) + " → " + name(want));
    } });
    return {mon: w.mon, next: next, prev: cur, done: done, list: list, kept: kept};
  }

  function LS(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function LSset(k, v){ try{ if(v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); }catch(e){} }
  function older(at, had){ return !!(had && had < Date.now() + 3600000 && (+at || 0) < had); }     // 이미 더 새 자료로 맞췄으면 옛 자료는 무시

  /* src "board" = 업무판에서 함께 받은 것 */
  function apply(m, src){
    var M = meta(), t = TT.timetable.load();
    if(src !== "board"){
      LSset("ttshr_loc", m.ok ? null : m.why || "error");
      if(!m.ok && !LS("ttshr_pc") && M.ok && Date.now() - (M.fileAt || 0) < 4 * 86400000){ save(M); return; }   // 컴시간알리미가 없는 PC: 함께 받은 것을 그대로 씀
    }
    if(m.ok && M.ok && older(m.fileAt, M.fileAt)) return;
    M.at = Date.now();
    if(!m.ok || !t || !Array.isArray(m.weeks)){ M.ok = false; M.why = m.why || "error"; M.msg = WHY[M.why] || WHY.error; save(M); return; }
    M.ok = true; M.why = ""; M.src = src || "pc"; M.fileAt = +m.fileAt || 0;
    var W = (M.weeks || []).filter(function(x){ return x.mon >= thisMon(); }), n = 0, back = [];
    m.weeks.forEach(function(w){
      if(!w || !/^\d{4}-\d{2}-\d{2}$/.test(w.mon) || !w.slots || !(w.days || []).length) return;
      var o = W.filter(function(x){ return x.mon === w.mon; })[0], r = plan(w, t, o && o.done, src === "board");
      if(r.list.length || !o) TT.timetable.setWeek(w.mon, r.next, {hand: Object.keys(r.done)});   // 나이스(늦게 바뀜)가 다시 덮지 않게
      if(r.list.length){ n += r.list.length; back.push(w.mon); }
      W = W.filter(function(x){ return x.mon !== w.mon; });
      W.push(r.list.length ? {mon: w.mon, n: r.list.length, list: r.list, at: Date.now(), prev: r.prev, done: r.done, kept: r.kept} : {mon: w.mon, n: o ? o.n : 0, list: o ? o.list : [], at: o ? o.at : 0, prev: o ? o.prev : null, done: r.done, kept: r.kept});
    });
    M.weeks = W; M.msg = !m.weeks.length ? "컴시간에 이번 주 시간표가 아직 없어요" : n ? "컴시간 변동 " + n + "곳을 반영했어요" : "컴시간과 맞춰 두었어요"; save(M);
    if(n){ fire(); TT.ui.toast(M.msg, function(){ back.forEach(undo); }, "되돌리기", 8000); }
  }

  /* 되돌리기: 반영 전 시간표로. 되돌린 칸은 직접 고친 칸으로 보아 다시 바꾸지 않음 */
  function undo(mon){
    var M = meta(), w = (M.weeks || []).filter(function(x){ return x.mon === mon; })[0]; if(!w || !w.prev) return false;
    TT.timetable.setWeek(mon, w.prev, {hand: Object.keys(w.done || {})});
    w.prev = null; w.n = 0; w.list = []; w.kept = []; save(M); fire();
    TT.ui.toast("컴시간 자동 반영을 되돌렸어요 (그 칸은 다시 바꾸지 않아요)"); return true;
  }

  function post(m){ m.src = "ssamnote"; try{ window.postMessage(m, location.origin); }catch(e){} }
  /* v2.237 다른 선생님들의 바뀐 수업: 전체 교사 시간표(tt_alltt_v1)의 반 번호와 이름을 이 PC의 확장에만 보내고(0.9부터 컴시간 이름 파일과 견줌), 확장이 확실히 찾은 선생님만 순서 번호로 돌려줌 → "tt_alltt_chg_v1" */
  var CHG = "tt_alltt_chg_v1", names = [];
  function others(){
    var A = TT.store.get("tt_alltt_v1", null), L = [], N = [];
    if(!A || !Array.isArray(A.teachers)) return {L: L, N: N};
    A.teachers.forEach(function(p){
      var b = {}; Object.keys(p.slots || {}).forEach(function(k){ var c = +(p.slots[k] && p.slots[k].cls); if(c > 100 && /^[1-5]-[1-8]$/.test(k)) b[k] = c; });
      L.push(b); N.push(p.name);
    });
    return {L: L, N: N};
  }
  function applyAll(m){
    var a = m.all; if(!a || !Array.isArray(a.mons) || !a.t) return;
    var C = TT.store.get(CHG, null) || {weeks: {}, days: {}}, mn = thisMon(), got = {};
    if(older(m.fileAt, C.fileAt)) return;
    Object.keys(C.weeks || {}).forEach(function(w){ if(w < mn) delete C.weeks[w]; });
    Object.keys(C.days || {}).forEach(function(w){ if(w < mn) delete C.days[w]; });
    a.mons.forEach(function(w){ C.weeks[w] = {}; C.days[w] = (a.days && a.days[w]) || []; });
    Object.keys(a.t).forEach(function(i){
      var nm = names[+i]; if(!nm) return; got[nm] = 1;
      Object.keys(a.t[i]).forEach(function(w){ if(C.weeks[w]) C.weeks[w][nm] = a.t[i][w]; });
    });
    LSset("ttshr_pc", String(+m.fileAt || 0));                              // 이 PC가 컴시간알리미를 읽는 PC (ttshare.js가 업무판에 올림)
    C.src = "pc"; C.at = Date.now(); C.fileAt = +m.fileAt || 0; C.n = Object.keys(got).length; C.of = names.length; C.names = Object.keys(got);
    TT.store.set(CHG, C); try{ window.dispatchEvent(new Event("tt-comci-all")); }catch(e){}
  }
  function ask(){
    var t = TT.timetable.load(), b = {}; if(!t) return;
    Object.keys(t.slots).forEach(function(k){ var c = +(t.slots[k] && t.slots[k].cls); if(c > 100) b[k] = c; });
    var o = others(); names = o.N;
    post({type: "comci-read", base: b, bases: o.L, who: o.N, me: o.N.indexOf((TT.school.load() || {}).teacher || ""), from: thisMon()});
  }
  var asked = 0;
  function auto(){ if(document.visibilityState !== "visible" || Date.now() - asked < 20000) return; asked = Date.now(); ask(); }
  window.addEventListener("message", function(e){
    if(e.source !== window || !e.data || e.data.src !== "ssamnote-ext") return;
    if(e.data.type === "pong"){ ext = String(e.data.v || ""); try{ window.dispatchEvent(new Event("tt-comci-state")); }catch(x){} auto(); }
    if(e.data.type === "comci" && "ok" in e.data && !("html" in e.data)){ if(e.data.ok && e.data.all) applyAll(e.data); apply(e.data); }
  });
  setTimeout(function(){ post({type: "ping"}); }, 1500);
  document.addEventListener("visibilitychange", auto);
  setInterval(auto, GAP);
  return {KEY: KEY, CHG: CHG, apply: apply, older: older, thisMon: thisMon, undo: undo, ask: ask, last: function(){ var M = meta(); M.ext = ext; return M; }};
})();
