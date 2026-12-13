/* 쌤 노트 v2.180 · 🍚 급식 지도 계산 (PLAN_칠판확장 9절) — 순서·차례·시각을 한곳에서
   서버(board/LunchGate.gs)는 설정(cfg)과 오늘 입장 기록(day)만 갖고, "우리 반이 몇 번째이고 앞에 몇 반이 남았는지"는 여기서 셈합니다.
   cfg = {ord:[3,2,1], n:{3:6,2:6,1:6}, first:{3:1,..}(기준 주의 첫 반), wk:'yyyy-mm-dd'(기준 주 월요일), step:3(분), t0:'12:20', on}
   day = {d, en:{학년:들어간 반 수}, at, out:{'학년-반':시각}, msg:{t,at}|null, pz, t}
   쓰는 곳: apps/lunch(급식 지도 화면) · shared/stage.js(쌤 노트 '오늘' 점심 칸) · shared/croom.js(우리 반 칠판) */
(function(){
  "use strict";
  var W = 7 * 86400000;
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function ymd(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function monday(d){ var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()), w = x.getDay(); x.setDate(x.getDate() - (w === 0 ? 6 : w - 1)); return x; }
  function parse(s){ var p = String(s || "").split("-"); return new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1); }
  /* 이번 주 첫 반: 기준 주에서 한 주 지날 때마다 한 반씩 뒤로(마지막 반 다음은 1반) */
  function first(cfg, g, date){
    var n = cfg.n && cfg.n[g]; if(!n) return 1;
    var wks = Math.round((monday(date || new Date()) - monday(parse(cfg.wk))) / W), f0 = (cfg.first && cfg.first[g]) || 1;
    return (((f0 - 1 + wks) % n) + n) % n + 1;
  }
  function order(cfg, g, date){ var n = cfg.n[g], f = first(cfg, g, date), r = []; for(var i = 0; i < n; i++) r.push(((f - 1 + i) % n) + 1); return r; }
  function hm(min){ return pad(Math.floor(min / 60) % 24) + ":" + pad(Math.round(min) % 60); }
  /* 급식 시작 후 몇 번째 반이 들어가는 시각(대략) */
  function eta(cfg, g, idx){
    if(!cfg.step) return ""; var m = /^(\d{1,2}):(\d{2})$/.exec(cfg.t0 || ""); if(!m) return "";
    var before = 0; for(var i = 0; i < cfg.ord.length && cfg.ord[i] !== g; i++) before += cfg.n[cfg.ord[i]] || 0;
    return hm(+m[1] * 60 + +m[2] + (before + idx) * cfg.step);
  }
  /* 한 학년의 지금 모습: 반마다 st = 'in'(들어감) | 'next'(다음 차례) | 'wait'(기다림) */
  function grade(cfg, day, g, date){
    var o = order(cfg, g, date), en = Math.min((day.en || {})[g] || 0, o.length);
    return {g: g, en: en, n: o.length, done: en >= o.length, cls: o.map(function(c, i){ return {c: c, st: i < en ? "in" : i === en ? "next" : "wait", out: !!(day.out || {})[g + "-" + c], ent: (day.ent || {})[g + "-" + c] || 0}; })};
  }
  /* 우리 반(g학년 c반) 입장에서의 지금 상황 */
  function where(cfg, day, g, c, date, now){
    now = now || Date.now(); date = date || new Date(now);
    if(!cfg || !cfg.on || !day || !cfg.n || cfg.n[g] == null) return {on: false};
    var o = order(cfg, g, date), idx = o.indexOf(c); if(idx < 0) return {on: false};
    var en = Math.min((day.en || {})[g] || 0, o.length), pg = [], ph, left = idx - en;
    for(var i = 0; i < cfg.ord.length && cfg.ord[i] !== g; i++){ var x = grade(cfg, day, cfg.ord[i], date); pg.push(x); }
    var prevDone = pg.every(function(x){ return x.done; });
    var out = (day.out || {})[g + "-" + c] || 0;
    var fresh = !!day.t && now - day.t < 12 * 60000;             // 오래 멈춘 판으로는 큰 알림을 띄우지 않음
    if(idx < en) ph = out ? "out" : "in";                       // 이미 들어감
    else if(out) ph = "out";                                    // 교실 담당이 내려보냄
    else if(!prevDone) ph = "wait";                              // 앞 학년이 아직 급식 중
    else if(left === 0) ph = "go";                               // 우리 반이 다음 차례
    else if(left <= 2) ph = "soon";                              // 앞 1~2반 남음 → 전체 알림(노랑)
    else ph = "ready";
    var near = [];                                               // 우리 반 앞쪽만(앞 4반 + 우리 반)
    for(var k = Math.max(0, idx - 4); k <= idx; k++) near.push({c: o[k], st: k === idx ? "me" : k < en ? "in" : k === en ? "next" : "wait", out: !!(day.out || {})[g + "-" + o[k]]});
    var prevG = pg.filter(function(x){ return !x.done; })[0] || null;
    return {on: true, g: g, c: c, idx: idx, pos: idx + 1, n: o.length, first: o[0], left: Math.max(0, left), ph: ph, en: en, near: near, prev: pg, prevG: prevG, prevDone: prevDone,
      at: eta(cfg, g, idx), fresh: fresh, pz: !!day.pz, msg: day.msg && day.msg.t ? day.msg.t : "", out: out, big: fresh && !day.pz && (ph === "soon" || ph === "go" || (ph === "out" && now - out < 45000))};
  }
  /* 급식소 지도: 모든 학년의 지금 상황 + 지금 들어가는 학년 */
  function all(cfg, day, date){
    var gs = cfg.ord.map(function(g){ return grade(cfg, day, g, date); });
    var cur = gs.filter(function(x){ return !x.done; })[0] || null;
    return {gs: gs, cur: cur, done: !cur};
  }
  /* 학년 준비 알림(교실 담당 화면·쌤 노트 점심 칸): 바로 앞 학년이 앞 2반 남으면 '준비', 1반 이하면 '내려보내 주세요' */
  function prep(cfg, day, g, date, now){
    if(!cfg || !cfg.on || !cfg.n || cfg.n[g] == null) return {on: false};
    var i = cfg.ord.indexOf(g); if(i < 1) return {on: false};
    var p = cfg.ord[i - 1], pg = grade(cfg, day, p, date), left = pg.n - pg.en, me = grade(cfg, day, g, date);
    var started = me.en > 0 || me.cls.some(function(k){ return k.out; });
    if(started || (now || Date.now()) - (day.t || 0) > 12 * 60000) return {on: false};   // 이미 시작했거나 멈춘 판
    var ph = left <= 1 ? "last" : left <= 2 ? "prep" : "";
    if(!ph) return {on: false};
    var txt = left <= 0 ? p + "학년이 모두 들어갔어요. " + g + "학년 내려보내 주세요" : left === 1 ? p + "학년 1반 남았어요. " + g + "학년 내려보내 주세요" : p + "학년이 거의 다 들어갔어요 (앞 2반 남음) · " + g + "학년은 줄 세울 준비를 해요";
    return {on: true, ph: ph, left: left, p: p, g: g, txt: txt};
  }
  /* 칠판·휴대폰에 쓰는 짧은 말 */
  function line(w){
    if(!w || !w.on) return "";
    var at = w.at ? " · " + w.at + "쯤" : "";
    if(w.ph === "wait") return (w.prevG ? w.prevG.g + "학년이 급식 중이에요" : "앞 학년 급식 중") + " · 우리 반은 " + w.pos + "번째" + at;
    if(w.ph === "ready") return "우리 반은 " + w.pos + "번째 · 앞에 " + w.left + "반 남았어요" + at;
    if(w.ph === "soon") return "앞에 " + w.left + "반 남았어요 · 줄 설 준비!";
    if(w.ph === "go") return "우리 반 차례예요 · 내려갈 시간!";
    if(w.ph === "out") return "내려갔어요 · 급식소로 출발!";
    return "우리 반은 급식소에 들어갔어요";
  }
  window.TT_LUNCH = {prep: prep, first: first, order: order, grade: grade, where: where, all: all, line: line, eta: eta, ymd: ymd, monday: monday, hm: hm};
})();
