/* 쌤 노트 v2.233 · 컴시간 변동 시간표 자동 반영 (쌤 노트 도우미 확장 0.6.0 이상)
   - Chrome에 컴시간 웹 화면(컴시간교사.kr)을 열어 두면(시작 페이지로 등록 추천) 확장이 그 화면의 표를 읽어 이 기기 안에서 쌤 노트로 넘깁니다.
   - 컴시간 서버에 쌤 노트가 접속하지 않습니다. 선생님 이름은 저장하지 않고 교시·반·과목 칸만 씁니다. 기록은 이 기기 "tt_ttcomci_v1"에만.
   - 내 시간표가 아닌 것 같으면(내 수업과 30% 미만 일치) 반영하지 않고 알립니다. 반영하면 [되돌리기]가 남습니다.
   TTComciAuto.last()  → {at, tryAt, ok, msg, ext, weeks:[{mon, n, at, prev}]}
   TTComciAuto.undo(mon) */
var TTComciAuto = window.TTComciAuto || (function(){
  "use strict";
  if(!window.TT || TT.classroom) return null;
  var KEY = "tt_ttcomci_v1", ext = "";
  function meta(){ return TT.store.get(KEY, null) || {}; }
  function put(o){ var M = meta(); Object.keys(o).forEach(function(k){ M[k] = o[k]; }); TT.store.set(KEY, M); try{ window.dispatchEvent(new Event("tt-comci-state")); }catch(e){} return M; }
  function hash(s){ var h = 5381; for(var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return s.length + ":" + h; }
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function ymd(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function dayMon(dates){   // 표 머리의 날짜(월 "11-16")로 그 주 월요일을 정함. 없으면 이번 주(주말이면 다음 주)
    var d = Object.keys(dates || {})[0], now = new Date();
    if(d == null){ var w = now.getDay(); return TT.timetable.monday(new Date(now.getFullYear(), now.getMonth(), now.getDate() + (w === 0 ? 1 : w === 6 ? 2 : 0))); }
    var a = dates[d].split("-"), y = now.getFullYear(), dt = new Date(y, +a[0] - 1, +a[1]);
    if(dt - now > 200 * 86400000) dt.setFullYear(y - 1); else if(now - dt > 200 * 86400000) dt.setFullYear(y + 1);
    dt.setDate(dt.getDate() - (+d)); return ymd(dt);
  }
  function keysDiff(a, b){ var u = {}; Object.keys(a).concat(Object.keys(b)).forEach(function(k){ if(!TT.timetable.same(a[k], b[k])) u[k] = 1; }); return Object.keys(u); }
  function fire(){ try{ window.dispatchEvent(new Event("tt-home-change")); window.dispatchEvent(new Event("tt-timetable-auto")); }catch(e){} }

  function apply(m){
    var h = hash(m.html), M = meta();
    if(M.hash === h && M.ok){ put({at: m.at || Date.now()}); return; }
    if(!window.TTComci) return setTimeout(function(){ apply(m); }, 800);
    var rows = null, r = null;
    try{ rows = TTComci.grid(m.html, ""); r = rows ? TTComci.toSlots(rows) : null; }catch(e){}
    if(!r || !r.count){ put({ok: false, hash: "", at: m.at, msg: "컴시간 화면에서 내 수업 칸을 찾지 못했어요. 컴시간에서 학교와 내 이름이 골라진 화면인지 확인해 주세요."}); return; }
    var base = TT.timetable.load();
    if(!base || !Object.keys(base.slots).length){   // 처음이면 기본 시간표로 가져옴 (붙여 넣기와 같은 규칙)
      TT.store.set(TT.timetable.KEY, {periods: r.periods, slots: r.slots, weeks: {}, hand: {}});
      put({ok: true, hash: h, at: m.at, msg: "컴시간에서 기본 시간표 " + r.count + "시간을 가져왔어요"}); fire();
      TT.ui.toast("✔ 컴시간에서 시간표를 가져왔어요"); return;
    }
    var mon = dayMon(rows.dates), thisMon = TT.timetable.monday(new Date());
    if(mon < ymd(new Date(new Date(thisMon).getTime() - 7 * 86400000)) || mon > ymd(new Date(new Date(thisMon).getTime() + 21 * 86400000))){
      put({ok: true, hash: h, at: m.at, msg: "컴시간 화면이 지난주나 먼 주라 건너뛰었어요"}); return; }
    var n = Object.keys(r.slots).length, mine = Object.keys(r.slots).filter(function(k){ return TT.timetable.same(r.slots[k], base.slots[k]); }).length;
    if(n >= 4 && mine / n < 0.3){ put({ok: false, hash: "", at: m.at, msg: "컴시간 화면이 내 시간표가 아닌 것 같아 반영하지 않았어요. 컴시간에서 내 이름을 골라 주세요."}); return; }
    var prev = JSON.parse(JSON.stringify(TT.timetable.week(mon))), d = keysDiff(r.slots, prev);
    if(!d.length){ put({ok: true, hash: h, at: m.at, msg: "컴시간과 같아요"}); return; }
    TT.timetable.setWeek(mon, r.slots, {hand: true});
    var W = (M.weeks || []).filter(function(x){ return x.mon !== mon; }); W.push({mon: mon, n: d.length, at: Date.now(), prev: prev}); W = W.slice(-4);
    put({ok: true, hash: h, at: m.at, msg: "컴시간 변동 " + d.length + "곳을 반영했어요", weeks: W}); fire();
    TT.ui.toast("🔄 컴시간 변동 " + d.length + "곳을 반영했어요", function(){ undo(mon); }, "되돌리기", 8000);
  }
  function undo(mon){
    var M = meta(), w = (M.weeks || []).filter(function(x){ return x.mon === mon; })[0]; if(!w || !w.prev) return false;
    var cur = TT.timetable.week(mon);
    TT.timetable.setWeek(mon, w.prev, {hand: keysDiff(cur, w.prev)});
    M.weeks = M.weeks.filter(function(x){ return x.mon !== mon; }); M.hash = ""; TT.store.set(KEY, M); fire();
    TT.ui.toast("컴시간 자동 반영을 되돌렸어요 (그 칸은 다시 바꾸지 않아요)"); return true;
  }

  window.addEventListener("message", function(e){
    if(e.source !== window || !e.data || e.data.src !== "ssamnote-ext") return;
    var m = e.data;
    if(m.type === "pong"){ ext = String(m.v || ""); try{ window.dispatchEvent(new Event("tt-comci-state")); }catch(x){} return; }
    if(m.type !== "comci") return;
    if(typeof m.html === "string" && m.html.length > 50 && m.html.length <= 300000){ try{ apply(m); }catch(x){ put({ok: false, msg: "컴시간 시간표를 읽다가 문제가 생겼어요"}); } }
    else if(m.ok === false) put({ok: false, tryAt: m.tryAt, msg: "컴시간 화면에서 시간표 표를 찾지 못했어요"});
    if(m.tryAt) put({tryAt: m.tryAt});
  });
  function ping(){ try{ window.postMessage({src: "ssamnote", type: "ping"}, location.origin); }catch(e){} }
  ping(); setTimeout(ping, 1500); document.addEventListener("visibilitychange", function(){ if(document.visibilityState === "visible") ping(); }); setInterval(ping, 5 * 60000);

  return {KEY: KEY, undo: undo, ping: ping, last: function(){ var M = meta(); M.ext = ext; return M; }};
})();
