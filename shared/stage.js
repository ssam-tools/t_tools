/* 쌤 노트 v2.138 · 시간표 무대 — 첫 화면(PC) 가운데 '하루 업무 보드' (PLAN_시간표무대.md)
   위: 오늘 시간 흐름(준비·조회·교시·종례·정리). 지금 블록은 넓게 강조색, 누르면 그 시간의 화면으로 바뀜.
   왼쪽: 쌤비 브리핑(말풍선 없이 작은 쌤비 + 평평한 글) / 오른쪽: 그 시간에 하는 업무 화면.
   자료는 모두 기존 저장소를 읽고 씁니다(새 저장소는 '나이스 넣었어요' 체크·마무리 체크뿐: tt_stage_v1).
   학생 이름은 이 기기 안에서만 · 이름 가리기(출결의 설정과 같은 값) · 교실 전자칠판(공용)에서는 쓰지 않습니다. */
(function(){
  "use strict";
  if(!window.TT || window.TT_STAGE) return;
  var R = document.documentElement, ART = window.TT_SBART, DOW = "일월화수목금토";
  var S = {sel: "", lock: 0, pick: {}, sc: 0, kw: [], cls: 0, fns: [], rows: [], last: "", am: "U", lk: "ls", ek: "es", rk: "ok", gk: "", wo: 0};
  var SK = "tt_stage_v1";

  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function ymd(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function toMin(t){ var a = String(t).split(":"); return (+a[0]) * 60 + (+a[1]); }
  function hm(m){ return Math.floor(m / 60) + ":" + pad(m % 60); }
  function ic(n, s){ return ART && ART.icon ? ART.icon(n, s || 18) : ""; }
  function addDays(d, n){ var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function dateOf(ds){ return new Date(+ds.slice(0, 4), +ds.slice(5, 7) - 1, +ds.slice(8, 10)); }
  /* v2.160 쉬는 날 판별: 주말 · 출결 앱 휴일 · 학사일정의 휴업·방학 (brief.js isOff와 같은 기준). 쉬는 날이면 이유 글, 수업일이면 "" */
  function offWhy(ds){
    var d = dateOf(ds), w = d.getDay(); if(w === 0) return "일요일"; if(w === 6) return "토요일";
    var G = null; try{ G = TT.store.get("tt_guide_v1", null); }catch(e){}
    if(G && G.holidays && G.holidays[ds]) return typeof G.holidays[ds] === "string" ? G.holidays[ds] : "휴일";
    try{ var o = TT.cal.list(ds, ds).filter(function(e){ return e.k === "off"; })[0]; if(o) return String(o.t || "쉬는 날").replace(/\s*\(.*$/, ""); }catch(e2){}
    return "";
  }
  function nextSchool(d){ d = new Date(d.getFullYear(), d.getMonth(), d.getDate()); var n = 0; do{ d.setDate(d.getDate() + 1); }while(offWhy(ymd(d)) && ++n < 150); return d; }
  function prevSchool(d){ d = new Date(d.getFullYear(), d.getMonth(), d.getDate()); var n = 0; do{ d.setDate(d.getDate() - 1); }while(offWhy(ymd(d)) && ++n < 150); return d; }
  function mdw(ds){ var d = dateOf(ds); return (d.getMonth() + 1) + "/" + d.getDate() + "(" + DOW[d.getDay()] + ")"; }
  function md(ds){ var d = dateOf(ds); return (d.getMonth() + 1) + "/" + d.getDate(); }
  function vdS(){ return view().vd; }
  function lbl(c, code){ c = +c; return c > 100 ? Math.floor(c / 100) + "-" + (c % 100) : String(code || ""); }
  function myData(){ var o = TT.store.get(SK, null); return o && typeof o === "object" ? o : {}; }
  function saveMy(o){ TT.store.set(SK, o); }

  /* 이 화면을 쓰는 때: 쌤비 홈 · PC 넓은 화면 · 교실 기기 아님 · 예전 한눈에형을 고르지 않음 */
  function wanted(){
    return R.getAttribute("data-ui") === "ssambi" && !TT.classroom && window.innerWidth >= 1280
      && !(typeof ttIsPhone === "function" && ttIsPhone());
  }
  /* v2.169 휴대폰 '지금' 화면: 같은 시간 흐름·같은 자료를 한 줄 띠 + 한 화면으로 (홈 탭에서만) */
  function phoneBase(){
    return R.getAttribute("data-ui") === "ssambi" && !TT.classroom && !window.TT_STUDENT && typeof ttIsPhone === "function" && ttIsPhone()
      ;   // v2.170 휴대폰은 '한 해'가 없음 — 저장값이 full 이어도 늘 '지금'
  }
  function phoneWanted(){ return phoneBase() && !/^#.+/.test(location.hash || ""); }
  function board(){ return wanted() && localStorage.getItem("sb_home_view") === "full"; }   // v2.150 '한 해' 보드(연·월·주·일) — 같은 PC 틀에서 가운데만 다름
  /* v2.150 맨 위 줄: 검색창은 그대로 두고 그 왼쪽에 [오늘 | 한 해] 버튼 — 두 보기에서 윗줄이 같게 */
  function setView(v){ try{ localStorage.setItem("sb_home_view", v === "full" ? "full" : "brief"); }catch(e){} R.setAttribute("data-hv", v === "full" ? "full" : "brief"); sync(); window.dispatchEvent(new CustomEvent("tt-hv")); if(window.TT_SBHOME) TT_SBHOME.render(); hvTop(); }
  function hvTop(){
    var sr = document.querySelector("#sbHero .srow"), el = document.getElementById("hvSwTop"); if(!sr) return;
    if(!(wanted() && !document.body.classList.contains("inmenu"))){ if(el) el.remove(); return; }
    if(!el){ el = document.createElement("div"); el.id = "hvSwTop"; el.className = "hvSw"; el.setAttribute("role", "group"); el.setAttribute("aria-label", "첫 화면 보기");
      el.innerHTML = '<button type="button" data-hvt="brief" title="지금 할 일 중심 — 오늘 하루 흐름">오늘</button><button type="button" data-hvt="full" title="연·월·주·일 한 화면">한 해</button>';
      el.addEventListener("click", function(e){ var b = e.target.closest("[data-hvt]"); if(b) setView(b.getAttribute("data-hvt")); }); }
    if(el.parentNode !== sr || sr.firstChild !== el) sr.insertBefore(el, sr.firstChild);
    var b = board(); Array.prototype.forEach.call(el.querySelectorAll("[data-hvt]"), function(x){ x.setAttribute("aria-pressed", String((x.getAttribute("data-hvt") === "full") === b)); });
  }
  function on(){ return (wanted() || phoneWanted()) && !document.body.classList.contains("inmenu"); }
  function sync(){ var pw = phoneWanted() && !document.body.classList.contains("inmenu"); if(pw !== R.hasAttribute("data-stagem")){ if(pw) R.setAttribute("data-stagem", "1"); else R.removeAttribute("data-stagem"); }
    var w = wanted(); if(!w){ var fb = document.getElementById("stgFollowBtn"); if(fb) fb.remove(); } if(w !== R.hasAttribute("data-stage")){ if(w) R.setAttribute("data-stage", "1"); else R.removeAttribute("data-stage"); }
    var b = board(); if(b !== R.hasAttribute("data-yb")){ if(b) R.setAttribute("data-yb", "1"); else R.removeAttribute("data-yb"); }
    hvTop(); }

  /* ── 오늘 시간 흐름 만들기 ── */
  function closeFor(d){
    var w = d.getDay(), o = ((TT.store.get("tt_ui_v1", null) || {}).home || {}).close || {}, D = {1: "15:10", 2: "16:05", 3: "15:10", 4: "16:05", 5: "15:10"};
    return toMin(o[w] || D[w] || "15:10");
  }
  function journalTaught(){ var J = TT.store.get("tt_journal_v1", null); return (J && J.taught) || {}; }
  function build(date, st0){                                            // st0: live(오늘 근무 중) · past(지난 날·오늘 일과 뒤) · future(앞으로의 날)
    var live = st0 === "live";
    var t = TT.timetable.load(); if(!t || !TT.timetable.has()) return null;
    var w = date.getDay(); if(w < 1 || w > 5) return null;
    var P = t.periods.slice().sort(function(a, b){ return a.n - b.n; }); if(!P.length) return null;
    var by = {}; TT.timetable.day(date).forEach(function(s){ by[s.n] = s; });
    var cl = closeFor(date), first = toMin(P[0].t), td = ymd(date), tg = journalTaught(), B = [];
    var L = P.filter(function(p){ return toMin(p.t) < cl; }); if(!L.length) L = P;
    B.push({id: "pre", k: "pre", label: "준비", sub: "일과 전", start: 0, end: first - 20});
    B.push({id: "hr", k: "hr", label: "조회", sub: hm(first - 20), start: first - 20, end: first});
    var lg = -1, lgn = 0; L.forEach(function(p, i){ if(i){ var g = toMin(p.t) - (toMin(L[i - 1].t) + 45); if(L[i - 1].n === 4 && g >= 15){ lg = i; lgn = 99; } else if(lgn < 99 && g >= 25 && g > lgn){ lg = i; lgn = g; } } });   // 점심시간: 4·5교시 사이(없으면 가장 긴 쉬는 틈)
    L.forEach(function(p, i){
      if(i === lg){ var le = toMin(L[i - 1].t) + 45; B.push({id: "lunch", k: "free", lunch: true, label: "점심", sub: hm(le), start: le, end: toMin(p.t)}); }
      var s = by[p.n], st = toMin(p.t);
      B.push({id: "p" + p.n, k: s ? "les" : "free", n: p.n, label: p.n + "교시", sub: s ? lbl(s.cls, s.code) : "공강", start: st, end: st + 45, c: s && +s.cls > 100 ? +s.cls : 0, cls: s ? lbl(s.cls, s.code) : "", subj: s ? s.subj || "" : "", chg: !!(s && s.chg), taught: !!tg[td + "|" + p.n]});
    });
    var lastEnd = B[B.length - 1].end, es = Math.max(cl, lastEnd);
    B.push({id: "end", k: "end", label: "종례", sub: hm(es), start: es, end: es + 20});
    B.push({id: "post", k: "post", label: "정리", sub: "퇴근", start: es + 20, end: 1440});
    var m = new Date().getHours() * 60 + new Date().getMinutes(), idx = -1, soon = false;
    if(live){
      for(var i = 0; i < B.length; i++) if(m >= B[i].start && m < B[i].end) idx = i;
      if(idx < 0){ for(var j = 0; j < B.length; j++) if(B[j].start > m){ idx = j; soon = true; break; } }
      if(idx >= 0 && B[idx].k === "pre" && B[idx + 1]){ B[idx + 1].soon = B[idx + 1].start - m; }
    }
    B.forEach(function(b, i){ b.st = st0 === "past" ? "past" : !live ? "future" : i < idx ? "past" : i === idx ? (soon ? "soon" : "cur") : "future"; });
    if(live && idx >= 0 && soon) B[idx].soon = B[idx].start - m;
    if(live && idx >= 0 && !soon) B[idx].left = B[idx].end - m;
    return {B: B, idx: idx, soon: soon, m: m, date: date, td: td, stt: st0};
  }
  /* 쌤비 소품 (새로 만들지 않고 있는 것에서) */
  var ITEM = {pre: "coffee", hr: "paper", les: "book", free: "coffee", end: "alarm", post: "stamp", off: "night"};

  var GAP = "틈새 할 일";
  function showGap(){                                                    // v2.194.0 브리핑 '밀린 일 n개'를 누르면 오른쪽 할 일 목록을 보여 줌
    var w = document.querySelector(".stgW"); if(!w) return;
    try{ w.scrollIntoView({block: "nearest", behavior: "smooth"}); }catch(e){ w.scrollIntoView(); }
    w.classList.remove("stgFlash"); void w.offsetWidth; w.classList.add("stgFlash");
    setTimeout(function(){ w.classList.remove("stgFlash"); }, 1200);
    var f = w.querySelector("button, a[href], input"); if(f) try{ f.focus({preventScroll: true}); }catch(e){}
  }                                                // 공강·점심 때 오른쪽 화면 이름
  /* ── 자료 읽기 도우미 ── */
  /* 한 일 낱말: 묶음이 있으면 묶음 탭 + 그 묶음 낱말 + 🌱 변화 표시 (낱말 목록은 shared/kwbank.js) */
  function kwChip(w){ var on = S.kw.indexOf(w) >= 0; return '<button type="button" class="stgChip' + (on ? " on" : "") + '" data-stg="kw" data-w="' + esc(w) + '" aria-pressed="' + on + '">' + esc(w) + "</button>"; }
  function kwRows(SC, sc){
    var x = SC[sc]; if(!x) return '<div class="stgScn kw" role="group" aria-label="한 일"></div>';
    var G = x[3], gr = S.gr || 0, h = "";
    if(G && G.length > 1){
      if(gr >= G.length) gr = 0;
      h += '<div class="stgScn" role="group" aria-label="묶음">' + G.map(function(g, i){ return '<button type="button" class="stgChip' + (i === gr ? " on" : "") + '" data-stg="gr" data-i="' + i + '" aria-pressed="' + (i === gr) + '">' + esc(g[0]) + "</button>"; }).join("") + "</div>";
      h += '<div class="stgScn kw" role="group" aria-label="한 일">' + G[gr][1].map(kwChip).join("") + "</div>";
    } else h += '<div class="stgScn kw" role="group" aria-label="한 일">' + x[2].map(kwChip).join("") + "</div>";
    return h;
  }
  var sceneLoad = 0;
  function scenes(){                                                    // 장면·한 일 낱말은 shared/notes.js 가 가짐 — 처음 한 번 받아 옴
    if(TT.notesUI && TT.notesUI.SCENES) return TT.notesUI.SCENES;
    if(!sceneLoad){ sceneLoad = 1;
      var loadN = function(){ var sc = document.createElement("script"); sc.src = (TT.BASE || "./") + "shared/notes.js"; sc.onload = function(){ S.last = ""; window.dispatchEvent(new Event("tt-home-change")); }; document.head.appendChild(sc); };
      if(window.TTKW) loadN(); else { var kb = document.createElement("script"); kb.src = (TT.BASE || "./") + "shared/kwbank.js"; kb.onload = loadN; kb.onerror = loadN; document.head.appendChild(kb); } }   // 낱말 목록(kwbank) 먼저
    return [];
  }
  function guide(){ var G = TT.store.get("tt_guide_v1", null); return G && typeof G === "object" ? G : null; }
  function homeCls(){ try{ var h = TT.roster.home(); return h && h.students && h.students.length ? h : null; }catch(e){ return null; } }
  function clsRoster(cc){ try{ return TT.roster.classes().filter(function(x){ return +x.grade * 100 + +x.cls === +cc && x.students.length; })[0] || null; }catch(e){ return null; } }
  function maskOn(){ var G = guide(); return !!(G && G.settings && G.settings.mask); }
  function nm(n){ n = String(n || ""); return maskOn() && n ? n[0] + "○".repeat(Math.max(1, n.length - 1)) : n; }
  /* v2.146 출결 묶음 (shared/attkind.js): U 무단지각 · L 지각 · E 조퇴 · A 결석 · R 인정 */
  function kindOf(r){ return window.TT_ATT ? TT_ATT.group(r) : (!r ? "" : r.t === "L" ? (r.o ? "R" : r.k ? "L" : "U") : r.t === "E" ? "E" : (r.k === "ok" || r.k === "early") ? "R" : "A"); }
  var KN = {U: "지각(교내)", L: "지각", E: "조퇴", X: "결과", A: "결석", R: "인정"};
  function attLabel(r){ return window.TT_ATT ? TT_ATT.SHORT[TT_ATT.kind(r)] : KN[kindOf(r)]; }
  function neisOk(td){ var G = guide(), o = G && G.neis && G.neis[td]; return o && o.ok ? o.ok.map(String) : []; }
  function neisLeft(){ var T = attToday(), ok = neisOk(vdS()), h = homeCls(), by = {}; if(h) h.students.forEach(function(s){ by[String(s.no)] = 1; });
    return Object.keys(T).filter(function(no){ return by[no] && kindOf(T[no]) && ok.indexOf(no) < 0; }).length; }
  var GK0 = ["생활", "학습", "복장", "휴대폰", "교우관계", "진로", "칭찬👍", "기타"];
  function kindLab(k){ k = String(k); return k.indexOf("\uD83D\uDC4D") >= 0 ? esc(k.replace("\uD83D\uDC4D", "")) + ic("thumb", 14) : esc(k); }   // 저장 이름(칭찬+엄지)은 그대로, 화면엔 선 아이콘
  function gkinds(){ var G = guide(), k = G && G.settings && G.settings.gkinds; return Array.isArray(k) && k.length ? k : GK0; }
  function gdToday(){ var G = guide(), td = vdS(); return ((G && G.gd) || []).filter(function(g){ return g.date === td; }); }
  function attToday(){ var G = guide(), td = vdS(); return (G && G.att && G.att[td]) || {}; }
  function inboxDue(){
    var o = TT.store.get("tt_inbox_v1", null), L = o && o.cache && Array.isArray(o.cache.items) ? o.cache.items.filter(function(x){ return !x.done; }) : [], td = vdS();
    return L.filter(function(x){ return x.due && x.due <= td; });
  }
  function yAbsent(){                                                   // 보는 날의 앞 수업일 결석 숫자
    var G = guide(), d = prevSchool(dateOf(vdS()));
    var T = (G && G.att && G.att[ymd(d)]) || {}; return Object.keys(T).filter(function(k){ return kindOf(T[k]) === "A"; }).length;
  }
  function neiLines(){                                                  // 나이스 입력 대기: 오늘 출결 기록(지각·결석·인정) — 넣었어요 체크는 이 기기에
    var h = homeCls(), T = attToday(), my = myData(), td = vdS(), by = {}, out = [];
    if(h) h.students.forEach(function(s){ by[String(s.no)] = s; });
    Object.keys(T).forEach(function(no){ var k = kindOf(T[no]); if(!k) return; var s = by[no];
      out.push({no: +no, name: s ? s.name : "", k: k, key: td + "|" + no, done: !!((my.nei || {})[td + "|" + no]) || neisOk(td).indexOf(no) >= 0}); });
    return out.sort(function(a, b){ return a.no - b.no; });
  }
  function neiText(L){ var h = homeCls(), td = dateOf(vdS()); return (h ? h.name + " " : "") + (td.getMonth() + 1) + "/" + td.getDate() + " 출결\n" + L.map(function(x){ return x.no + "번 " + x.name + " " + KN[x.k]; }).join("\n"); }
  function tmrFirst(){
    var d = nextSchool(dateOf(vdS())), L = TT.timetable.has() ? TT.timetable.day(d) : [];
    return {d: d, first: L[0] || null, n: L.length};
  }
  function jTaughtCount(td){ var tg = journalTaught(); return Object.keys(tg).filter(function(k){ return k.indexOf(td + "|") === 0; }).length; }
  function noteCount(td){ try{ return TT.notes.load().recs.filter(function(r){ return r.date === td; }).length; }catch(e){ return 0; } }

  /* ── v2.180 🍚 급식 지도 연동: 점심시간에 우리(담당) 반 앞쪽 상황 + [내려보냈어요] (apps/lunch · board/LunchGate.gs) ── */
  var LGS = null, LGT = 0, LGB = false, LGW = 0;
  function lgMine(){   // 쌤 노트 점심 칸에는 담임 반 한 줄만 (교실 담당은 급식 지도 화면에서 학년 전체)
    var sc = {}; try{ sc = TT.school.load() || {}; }catch(e){} var c = +sc.cls || 0;
    return c ? [{g: Math.floor(c / 100), c: c % 100}] : [];
  }
  function lgPost(o){
    var B = {}; try{ B = TT.store.get("tt_board_v1", null) || {}; }catch(e){}
    if(!B.url || !B.pw) return Promise.reject(new Error("NOBOARD"));
    var me = {}; try{ me = TT.store.get("tt_lunch_v1", null) || {}; }catch(e){}
    return fetch(B.url, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify(Object.assign({action: "lunch", pw: B.pw, who: me.who || ""}, o))})
      .then(function(r){ return r.json(); }).then(function(r){ if(!r || !r.ok) throw new Error((r && r.error) || "오류"); return r; });
  }
  function lgPoll(){
    if(LGB || Date.now() - LGT < 12000 || !window.TT_LUNCH || !lgMine().length) return;
    LGB = true; LGT = Date.now();
    lgPost({op: "get"}).then(function(r){ LGS = {cfg: r.cfg, day: r.day}; LGB = false; refresh(); }, function(){ LGB = false; });
  }
  function lgSteps(){
    var out = [];
    if(!window.TT_LUNCH) return out;
    lgPoll();
    if(!LGW){ LGW = setTimeout(function(){ LGW = 0; refresh(); }, 15000); }   // 점심 칸이 보이는 동안 15초마다 새로
    if(!LGS || !LGS.cfg || !LGS.cfg.on) return out;
    var day = LGS.day && LGS.day.d === ymd(new Date()) ? LGS.day : {d: "", en: {}, out: {}, t: 0};
    lgMine().forEach(function(x){
      var pp = TT_LUNCH.prep ? TT_LUNCH.prep(LGS.cfg, day, x.g, new Date(), Date.now()) : {on: false};
      if(pp.on) out.push({html: '<div class="stgStep stgLg hot"><i>' + ic("bell", 14) + '</i><span class="tx"><b>' + esc(pp.txt) + "</b></span></div>"});
      var w = TT_LUNCH.where(LGS.cfg, day, x.g, x.c, new Date(), Date.now()); if(!w.on) return;
      var key = x.g + "-" + x.c, sent = w.ph === "out" || w.ph === "in";
      var head = w.ph === "go" ? "우리 반 차례예요 — 내려보내세요" : w.ph === "soon" ? "앞에 " + w.left + "반 남았어요 · 줄 세워요" : w.ph === "out" ? "내려보냈어요" : w.ph === "in" ? "급식소에 들어갔어요"
        : w.ph === "wait" ? (w.prevG ? w.prevG.g + "학년 급식 중 · " : "") + "우리 반 " + w.pos + "번째" : "우리 반 " + w.pos + "번째 · 앞에 " + w.left + "반";
      var chips = sent && w.ph === "in" ? "" : '<span class="stgLgC">' + w.near.map(function(k){ return '<b class="' + k.st + '">' + (k.st === "me" ? x.c + "반(우리)" : k.c + "반") + "</b>"; }).join("") + "</span>";
      var btn = sent ? (w.ph === "out" ? act("취소", {fn: function(){ lgPost({op: "outx", g: x.g, c: x.c}).then(function(r){ LGS = {cfg: r.cfg, day: r.day}; refresh(); }, function(){}); }}) : "")
        : act("내려보냈어요", {p: w.ph === "go" || w.ph === "soon", fn: function(){ lgPost({op: "out", g: x.g, c: x.c}).then(function(r){ LGS = {cfg: r.cfg, day: r.day}; refresh(); }, function(e){ try{ TT.ui.toast("급식 지도에 연결하지 못했어요"); }catch(z){} }); }});
      out.push({html: '<div class="stgStep stgLg' + (w.ph === "go" || w.ph === "soon" ? " hot" : "") + '"><i>' + ic("meal", 14) + '</i><span class="tx"><b>급식 순서 · ' + x.g + "-" + x.c + "</b><small>" + esc(head) + (w.at && !sent ? " · " + w.at + "쯤" : "") + "</small>" + chips + (w.msg ? '<small class="stgLgM">' + ic("megaphone", 12) + " " + esc(w.msg) + "</small>" : "") + "</span>" + (btn ? '<span class="stgLgB">' + btn + "</span>" : "") + "</div>"});
    });
    return out;
  }

  /* ── 왼쪽: 쌤비 브리핑 ── */
  /* v2.251 시간표가 없는 첫 실행: 학교 세팅 받기(비밀번호만 넣으면 시간표·명렬·학사일정이 한꺼번에)를 먼저 안내. 이미 세팅을 받았거나 교실 기기면 예전 그대로 */
  function noTtActs(){
    var got = false; try{ got = !!localStorage.getItem("tt_schoolset_v1") || localStorage.getItem("ttv_device") === "classroom"; }catch(e){}
    return got ? [act("시간표 넣기", {href: "apps/timetable/", p: 1})] : [act("학교 세팅 받기", {href: "apps/setup/", p: 1}), act("시간표 직접 넣기", {href: "apps/timetable/"})];
  }
  function act(t, o){ o = o || {}; var i = -1; if(o.fn){ S.fns.push(o.fn); i = S.fns.length - 1; }
    var c = "stgBtn" + (o.p ? " p" : ""); return o.href ? '<a class="' + c + '" href="' + esc(o.href) + '">' + esc(t) + "</a>" : '<button type="button" class="' + c + '" data-stg="fn" data-i="' + i + '">' + esc(t) + "</button>"; }
  function stepsHTML(L){
    L = L.filter(Boolean); if(!L.length) return "";
    var nn = 0;
    return '<ol class="stgNo">' + L.map(function(x, i){
      if(x.html) return '<li>' + x.html + '</li>'; nn++;   // v2.180 급식 순서 칸(칩·단추를 품은 줄)
      var inner = '<i>' + nn + '</i><span class="tx"><b>' + esc(x.h) + "</b>" + (x.s ? "<small>" + esc(x.s) + "</small>" : "") + "</span>" + (x.tag ? '<em>' + esc(x.tag) + "</em>" : "");
      var c = "stgStep" + (x.hot ? " hot" : "");
      if(x.href) return '<li><a class="' + c + '" href="' + esc(x.href) + '">' + inner + "</a></li>";
      if(x.fn){ S.fns.push(x.fn); return '<li><button type="button" class="' + c + '" data-stg="fn" data-i="' + (S.fns.length - 1) + '">' + inner + "</button></li>"; }
      return '<li><div class="' + c + '">' + inner + "</div></li>";
    }).join("") + "</ol>";
  }
  function missHTML(B, mode, noRec){                                    // v2.193 noRec: 브리핑 줄에 '기록 안 한 수업'이 이미 있으면 칩은 빼기(같은 말 반복 X)
    if(!B) return "";
    var nl = mode && /^(les|free|end|post)$/.test(mode) ? neisLeft() : 0;
    var ch = (nl ? ['<a class="chip" href="apps/tardy/?tab=neis" title="나이스 출결 미리보기·넣기">나이스 출결 ' + nl + "</a>"] : []).concat((B.miss || []).filter(function(x){ return !(noRec && /기록 안 한 수업|교시 .* 기록$/.test(x[0])); }).map(function(x){ return '<button type="button" class="chip" data-stg="miss" data-i="' + x[1] + '">' + esc(x[0]) + "</button>"; }));
    (B.gn || []).forEach(function(x){ if(mode === "hr" && /^조회 학/.test(x[0]) || mode === "end" && /^종례 학/.test(x[0])) return; ch.push('<button type="button" class="chip" data-stg="miss" data-i="' + x[1] + '">' + ic("megaphone", 14) + " " + esc(x[0]) + "</button>"); });   // v2.253
    [B.room, B.due].forEach(function(x){ if(x) ch.push('<button type="button" class="chip" data-stg="miss" data-i="' + x[1] + '">' + esc(x[0].replace(/^[^\s가-힣A-Za-z0-9]+\s*/, "")) + "</button>"); });
    (B.book || []).forEach(function(x){ ch.push('<button type="button" class="chip" data-stg="miss" data-i="' + x[1] + '">' + esc(x[0]) + "</button>"); });
    (B.ask || []).forEach(function(x){ ch.push('<button type="button" class="chip" data-stg="miss" data-i="' + x[1] + '">' + esc(x[0].replace(/^[^\s가-힣A-Za-z0-9]+\s*/, "")) + "</button>"); });
    return '<div class="stgMiss"><span class="k">놓친 것</span><span class="v">' + (ch.length ? ch.join("") : '<span class="ok">없어요 ✓</span>') + "</span></div>";
  }
  function urgentOf(H){ return H.tasks.filter(function(x){ return x.lv === "hi" && /^(오늘|지남|종례|지금|D-[01])$/.test(String(x.n)); }); }
  function tips(){ var N = window.TT_SBAR && TT_SBAR.notes ? TT_SBAR.notes() : []; return N; }
  function pickTip(kinds){ var L = tips().filter(function(x){ return kinds.indexOf(x.k) >= 0; }); return L.length ? L[Math.floor(Date.now() / 36e5) % L.length] : null; }

  /* v2.168 왼쪽 한 마디 칸: 조회=오늘의 글귀(따라 쓰기·내 책갈피), 종례=마무리 한 마디(요일별). 직접 쓴 문장만 저장(tt_stage_v1.mark), 책 문장은 길게 싣지 않음 */
  /* 글귀: 수능 필적 문구처럼 마음에 와닿는 짧은 글(직접 쓴 것) 사이사이에 속담·논어를 섞음. 출처 칸이 비면 이름 없이 보여줌 */
  var WQ = [
    ["오늘 걷는 한 걸음은 어제의 나보다 앞에 있다", ""],
    ["천 리 길도 한 걸음부터", "속담"],
    ["느리게 가도 멈추지 않으면 어디든 닿는다", ""],
    ["지금 흘린 땀은 아무도 모르게 나를 키우고 있다", ""],
    ["배우고 때때로 익히면 또한 기쁘지 아니한가", "논어"],
    ["빛나는 사람이 되려 하지 말고, 꾸준한 사람이 되어라", ""],
    ["오늘의 작은 노력이 내일의 나를 만든다", ""],
    ["시작이 반이다", "속담"],
    ["잘하지 못해도 괜찮다. 어제보다 한 가지만 더 알면 된다", ""],
    ["넘어진 자리에서 다시 일어서는 사람이 가장 멀리 간다", ""],
    ["꿈은 멀리 있는 별이 아니라 오늘 펼친 공책 위에 있다", ""],
    ["티끌 모아 태산", "속담"],
    ["남과 비교하지 말고 어제의 나와 비교하자", ""],
    ["힘들다는 건 올라가고 있다는 뜻이다", ""],
    ["아는 것을 안다 하고 모르는 것을 모른다 하는 것이 참으로 아는 것이다", "논어"],
    ["한 문제를 끝까지 붙잡아 본 사람은 다음 문제가 두렵지 않다", ""],
    ["오늘 하루를 정성껏 살면 내일은 저절로 따라온다", ""],
    ["나를 믿는 마음이 가장 든든한 실력이다", ""],
    ["가는 말이 고우면 오는 말이 곱다", "속담"],
    ["쉬는 것도 달리는 일의 한 부분이다. 쉬고 다시 걸으면 된다", ""],
    ["노력은 배신하지 않는다. 다만 시간이 필요할 뿐이다", ""],
    ["작은 습관이 쌓여 큰 사람이 된다", ""],
    ["세 사람이 길을 가면 반드시 내 스승이 있다", "논어"],
    ["실수는 틀린 것이 아니라 배우는 중이라는 표시다", ""],
    ["포기하고 싶은 순간이 바로 성장하기 직전이다", ""],
    ["친구의 성공을 함께 기뻐하는 사람이 가장 따뜻하다", ""],
    ["우물을 파도 한 우물을 파라", "속담"],
    ["오늘의 나에게 한마디. 여기까지 온 것만으로도 잘하고 있다", ""],
    ["조금 서툴러도 끝까지 해 낸 하루는 반듯하다", ""],
    ["좋은 말 한마디는 누군가의 하루를 바꾼다", ""],
    ["잘못했으면 고치기를 꺼리지 말라", "논어"],
    ["하고 싶은 일을 찾기 전에, 해야 할 일부터 잘 해 보자", ""],
    ["지금의 나는 어제의 선택이고, 내일의 나는 오늘의 선택이다", ""],
    ["백지장도 맞들면 낫다", "속담"],
    ["바람이 거셀수록 연은 더 높이 난다", ""],
    ["준비된 사람에게 기회는 우연처럼 찾아온다", ""],
    ["오늘 배운 한 줄이 내일의 자신감이 된다", ""],
    ["아는 길도 물어 가라", "속담"],
    ["나를 아끼는 마음으로 오늘도 책상에 앉는다", ""],
    ["모든 일은 해 보기 전까지 불가능해 보인다", ""],
    ["지나간 시험보다 다가올 하루가 더 중요하다", ""]];
  var WE = {1: ["한 주가 시작됐어요. 이번 주 목표 하나만 마음에 정해 볼까요?", "월요일엔 천천히, 하지만 끝까지 해 봐요."], 2: ["어제보다 한 가지만 더 잘해 보는 하루였나요?", "오늘 친구에게 고마웠던 일 하나를 떠올려 봐요."],
    3: ["한 주의 가운데예요. 힘들었다면 잠깐 쉬어 가도 괜찮아요.", "오늘 새로 알게 된 것 하나를 집에서 말해 봐요."], 4: ["내일이면 한 주가 끝나요. 밀린 준비물이 없는지 확인해요.", "오늘 나를 칭찬한다면 무엇을 칭찬할까요?"],
    5: ["한 주 동안 수고했어요. 주말에도 안전이 먼저예요.", "숙제와 준비물을 가방에 챙겼는지 마지막으로 확인해요."]};
  function wDoy(){ var n = new Date(), d = new Date(n.getFullYear(), 0, 0); return Math.floor((n - d) / 86400000); }
  function wordOf(mode){
    var m = myData().mark || [], dy = wDoy(), i = dy + S.wo;
    if(mode === "end"){ var L = WE[new Date().getDay()] || ["오늘도 수고했어요. 내일 만나요."]; return {tag: "마무리 한 마디", t: L[i % L.length], kind: "end"}; }
    var j = (dy >> 1) + S.wo;
    if(m.length && i % 2 === 0){ var x = m[j % m.length]; return {tag: "내 책갈피", t: x.t, from: x.s || "", mine: j % m.length, kind: "hr"}; }
    var q = WQ[j % WQ.length]; return {tag: "오늘의 글귀", t: q[0], from: q[1], kind: "hr"};
  }
  function wordCard(w){
    if(!w) return "";
    return '<div class="stgWd"><span class="k">' + esc(w.tag) + '</span><p>' + esc(w.t) + (w.from ? " <small>— " + esc(w.from) + "</small>" : "") + '</p><div class="stgAct">'
      + (w.kind === "hr" ? '<button type="button" class="stgBtn" data-stg="wdcopy">따라 쓰기</button><button type="button" class="stgBtn" data-stg="wdadd">＋ 내 책갈피</button>' + (w.mine != null ? '<button type="button" class="stgBtn" data-stg="wddel" data-i="' + w.mine + '">지우기</button>' : "") : "")
      + '<button type="button" class="stgBtn" data-stg="wdnext">다른 말</button></div></div>';
  }

  function brief(M, b, H, B, P){
    var N = H.now || {}, urg = urgentOf(H), td = M ? M.td : ymd(new Date()), mode = b ? b.k : "off", o = {lab: "", head: "", sub: "", acts: [], steps: [], tip: null, miss: true};
    var timeTxt = b && b.k !== "pre" && b.k !== "post" ? hm(b.start) + "~" + hm(b.end) : "";
    if(mode === "pre"){
      var wx = window.TT_WX ? TT_WX.chip() : "", f = M.B.filter(function(x){ return x.k === "les"; })[0], nT = H.tasks.length;
      o.lab = "일과 전"; o.head = "좋은 아침이에요!" + (N.count ? " 오늘 수업 " + N.count + "시간이에요." : "");
      o.sub = wx ? "오늘 날씨 · " + wx : "";
      o.steps = [f ? {h: "오늘 첫 수업 " + f.label + " " + f.cls + (f.subj ? " " + f.subj : ""), s: hm(f.start) + " 시작"} : null,
        H.events.length ? {h: "오늘 학사일정", s: H.events.slice(0, 2).join(" · ")} : null,
        {h: nT ? "오늘 챙길 일 " + nT + "개" : "오늘 챙길 일은 아직 없어요", s: urg.length ? "급한 일 " + urg.length + "개: " + urg[0].t : "", hot: urg.length > 0},
        (function(){ var D = TT.joy && TT.joy.on && TT.joy.on() && TT.joy.dday ? TT.joy.dday() : null; return D ? {h: D.t + " D-" + D.n, s: ""} : null; })()];
      o.tip = pickTip(["quote"]);
    }else if(mode === "hr"){
      var ya = yAbsent();
      o.lab = "조회 · " + timeTxt; o.head = "아침 조례 시간이에요"; o.sub = "오른쪽에서 전달사항과 걷을 것을 보고, 출결을 눌러요.";
      o.steps = [ya ? {h: "어제 결석 " + ya + "명", s: "결석계를 받았는지 확인해요 (이름은 출결에서)", href: "apps/tardy/"} : {h: "어제 결석한 학생은 없어요", s: ""}];
      o.acts = [act("출결 화면 열기", {href: "apps/tardy/"})]; o.word = wordOf("hr");
    }else if(mode === "les"){
      var cur = N.n === b.n ? N : null, left = b.st === "cur" ? b.left : b.st === "soon" ? b.soon : 0;
      o.lab = b.label + " · " + b.cls + (b.chg ? " · 수업 교체" : "") + " · " + timeTxt;
      o.head = b.cls + (b.subj ? " " + b.subj : "") + " 수업";
      o.sub = b.st === "cur" ? "끝까지 " + left + "분" : b.st === "soon" ? left + "분 뒤에 시작해요" : b.st === "past" ? "끝난 수업이에요" : "";
      var pr = cur && cur.prog;
      o.steps = [pr && pr.last ? {h: "지난 시간", s: pr.last} : null,
        pr ? (pr.done ? {h: "이 교시 진행 완료", s: pr.done} : pr.skip ? {h: "수업 없음", s: pr.skip} : {h: "이번 차시", s: pr.now}) : (cur && cur.unit ? {h: "단원", s: cur.unit} : null),
        cur && cur.page ? {h: "교과서 p." + cur.page, s: ""} : null,
        cur && cur.memo ? {h: "수업 메모", s: cur.memo} : null];
      if(cur && cur.book) o.acts.push(act("자료 열기", {href: cur.book, p: 1}));
      else if(b.c) o.acts.push(act("교과서 열기", {href: "apps/book/?c=" + b.c, p: 1}));
      o.acts.push(act("수업 기록", {href: "apps/journal/"}));
      if(window.TTFollow && b.st !== "future") o.acts.push(act("진도 +1", {fn: function(){ TTFollow.plusOneNow(b.n); setTimeout(function(){ window.dispatchEvent(new Event("tt-home-change")); }, 250); }}));
      if(!b.taught && b.st === "past") o.steps.push({h: "수업 기록을 아직 안 했어요", s: "눌러서 한 줄 남겨요", href: "apps/journal/", hot: true});
    }else if(mode === "free"){
      var nx = M.B.filter(function(x){ return x.k === "les" && x.start > b.start; })[0], dl = H.tasks.length, mc = (H.now && H.now.miss) ? H.now.miss.count : 0, ml = "";
      try{ ml = window.TTMeal ? TTMeal.todayText() : ""; }catch(e){}
      var lf = b.st === "cur" ? b.left : b.end - b.start;
      o.lab = b.lunch ? "점심시간 · " + timeTxt : b.label + " · 공강 · " + timeTxt; o.head = b.lunch ? "점심시간이에요. " + lf + "분 남았어요" : lf + "분 쉬는 틈이에요";
      o.sub = b.lunch ? "먼저 식사하고, 남는 틈에 짧은 일 하나만 해도 좋아요. 고르는 건 오른쪽 " + GAP + "에서." : "짧은 일부터 하나씩 끝내 봐요. 고르는 건 오른쪽 " + GAP + "에서.";
      o.steps = [dl ? {h: "밀린 일 " + dl + "개", s: (urg.length ? "급한 일 " + urg.length + "개" : "급한 건 없어요") + " · 눌러서 보기", hot: urg.length > 0, fn: showGap} : {h: "밀린 일이 없어요", s: ""},
        mc ? {h: "기록 안 한 수업 " + mc + "개", s: "", href: "apps/journal/", hot: true} : null,
        nx ? {h: "다음 수업 " + nx.label + " " + nx.cls + (nx.subj ? " " + nx.subj : ""), s: hm(nx.start) + " 시작"} : null,
        ml ? {h: "오늘 급식", s: ml.replace(/^[^:]*:\s*/, "").slice(0, 60)} : null];
      if(b.lunch && b.st === "cur"){ var lgl = lgSteps(); if(lgl.length) o.steps = o.steps.concat(lgl); }   // v2.180 급식 순서(급식 지도)
      if(b.lunch){ var mi = o.steps.filter(function(x){ return x && x.h === "오늘 급식"; }); var lgs = o.steps.filter(function(x){ return x && x.html; }); if(mi.length) o.steps = mi.concat(lgs, o.steps.filter(function(x){ return !(x && (x.h === "오늘 급식" || x.html)); })); }
      o.tip = pickTip(["tip", "info"]);
    }else if(mode === "end"){
      var tf = tmrFirst();
      o.lab = "종례 · " + timeTxt; o.head = "종례 때 전할 말을 확인해요";
      o.sub = "오른쪽에서 전달사항·청소 당번·오늘 지도를 차례로 확인해요.";
      o.steps = [tf.first ? {h: "내일(" + DOW[tf.d.getDay()] + ") 1교시 " + lbl(tf.first.cls, tf.first.code) + (tf.first.subj ? " " + tf.first.subj : ""), s: tf.first.t + " 시작"} : null];
      o.word = wordOf("end");
    }else if(mode === "post"){
      var J = TT.joy && TT.joy.on && TT.joy.on() ? TT.joy : null, tc = jTaughtCount(td), nc = noteCount(td), G = guide(), done = !!(G && G.meta && G.meta[td] && G.meta[td].d);
      o.lab = "일과 후"; o.head = "오늘도 수고하셨어요";
      o.sub = "수업 " + (N.count || 0) + "시간 · 학생 기록 " + nc + "건" + (homeCls() ? " · 출결 " + (done ? "마침" : "아직") : "");
      o.steps = [H.tasks.length ? {h: "못 끝낸 일 " + H.tasks.length + "개", s: "내일로 넘기거나 치워요", hot: false} : {h: "오늘 할 일을 모두 끝냈어요", s: ""},
        J && J.monthStamps ? {h: "이번 달 퇴근 도장 " + J.monthStamps() + "개", s: J.stamped && J.stamped() ? "오늘 도장을 찍었어요" : "아직 안 찍었어요"} : null];
      o.tip = pickTip(["tip", "quote"]);
    }else{                                                              // 쉬는 날 · 시간표 없음 · 퇴근 뒤
      var tm = tmrFirst(), wk = new Date().getDay(), wkd = wk >= 1 && wk <= 5;
      o.lab = wkd && TT.timetable.has() ? "퇴근 뒤" : TT.timetable.has() ? "쉬는 날" : "시간표 없음";
      o.head = !TT.timetable.has() ? "내 시간표를 넣으면 하루 흐름이 나와요" : wkd ? "오늘 하루도 고생했어요" : "푹 쉬고 있어요";
      o.sub = TT.timetable.has() ? "다음 수업일은 " + (tm.d.getMonth() + 1) + "/" + tm.d.getDate() + "(" + DOW[tm.d.getDay()] + ")이에요." : "시간표가 있어야 조회·수업·종례에 맞게 화면이 바뀌어요.";
      if(!TT.timetable.has()) noTtActs().forEach(function(x){ o.acts.push(x); });
      o.steps = [tm.first ? {h: "다음 첫 수업 " + lbl(tm.first.cls, tm.first.code) + (tm.first.subj ? " " + tm.first.subj : ""), s: tm.first.t + " 시작"} : null, H.events.length ? {h: "오늘 학사일정", s: H.events.slice(0, 2).join(" · ")} : null];
      o.tip = pickTip(["quote", "tip"]);
    }
    if(P && P.talk && !o.tip && mode !== "hr" && mode !== "les" && mode !== "end") o.tip = {tag: P.tag || "쌤비 이야기", t: P.line, acts: P.acts};   // 쌤비 이야기(talk.js): 한가한 때만
    if(mode === "pre" && P && /^(umbrella|mask|scarf)$/.test(P.item || "")) o.item = P.item;             // 날씨 소품은 아침에만
    return o;
  }
  function briefHTML(o, mode, B){
    var it = o.item || ITEM[mode] || "", owl = ART ? ART.svg({item: it, deco: "", size: 72, open: mode === "les", acc: TT.joy && TT.joy.acc ? TT.joy.acc() : ""}) : "";
    var tip = o.tip ? '<div class="stgTip"><span class="k">' + esc(o.tip.tag || "쌤비 한 줄") + "</span><p>" + esc((o.tip.ev ? o.tip.ev + " · " : "") + o.tip.t) + "</p>"
      + (o.tip.acts && o.tip.acts.length ? '<div class="stgAct">' + o.tip.acts.map(function(a){ return '<button type="button" class="stgBtn" data-stg="tact" data-id="' + esc(a[0]) + '">' + esc(a[1]) + "</button>"; }).join("") + "</div>" : "") + "</div>" : "";
    var sh = ""; try{ sh = window.TT_SHORT && !TT.classroom ? TT_SHORT.html() : ""; }catch(e){}
    return '<section class="stgB m-' + mode + '" aria-label="쌤비 브리핑"><header class="stgBh"><button type="button" class="owl" data-stg="owl" title="쌤비 — 말로 기록 (Alt+B)" aria-label="쌤비 열기">' + owl + "</button>"
      + '<div><span class="stgLab">' + esc(o.lab) + '</span><h2>' + esc(o.head) + "</h2></div></header>"
      + (o.sub ? '<p class="stgSub">' + esc(o.sub) + "</p>" : "") + (o.acts.length ? '<div class="stgAct">' + o.acts.join("") + "</div>" : "")
      + stepsHTML(o.steps) + wordCard(o.word) + tip + (sh ? '<div class="stgShort">' + sh + "</div>" : "") + (o.miss ? missHTML(B, mode, (o.steps || []).some(function(x){ return x && /^기록 안 한 수업/.test(x.h || ""); })) : "") + "</section>";
  }
  function askHTML(B, P){                                               // 한 줄 입력 확인("3번 지각") · 듣는 중 — 쌤비가 그대로 말함
    var acts = (B.acts || []).map(function(a){ return '<button type="button" class="stgBtn' + (a[1] ? " p" : "") + '" data-stg="bact" data-i="' + a[3] + '">' + esc(a[0]) + "</button>"; }).join("");
    var owl = ART ? ART.svg({item: P && P.listen ? "listen" : "paper", size: 64, open: true, listen: !!(P && P.listen)}) : "";
    return '<section class="stgB ask" aria-label="쌤비 브리핑"><header class="stgBh"><button type="button" class="owl" data-stg="owl" aria-label="쌤비 열기">' + owl + '</button><div><span class="stgLab">' + esc(B.lab || "쌤비") + "</span><h2>" + esc(B.head || "") + "</h2></div></header>"
      + (B.sub ? '<p class="stgSub">' + esc(B.sub) + "</p>" : "") + (acts ? '<div class="stgAct">' + acts + "</div>" : "") + "</section>";
  }

  /* ── 오른쪽: 업무 화면 ── */
  function row(x, i){                                                   // 할 일 한 줄: 동그라미(끝내기) · 제목 · 마감
    var mine = x.kind === "todo" || x.kind === "bag", go = x.kind === "auto" || x.kind === "autos" || x.pop || x.href || x.kind === "todo";
    return '<li class="stgRow' + (x.lv === "hi" && /^(오늘|지남)$/.test(String(x.n)) ? " hot" : "") + '"><button type="button" class="ck" data-stg="done" data-i="' + i + '" aria-label="' + esc(x.t) + (mine ? ' 끝냈어요' : ' 치우기') + '"></button>'
      + (go ? '<button type="button" class="tx" data-stg="go" data-i="' + i + '"><b>' + esc(x.t) + "</b></button>" : '<span class="tx"><b>' + esc(x.t) + "</b></span>") + '<em>' + esc(x.n || "") + "</em></li>";
  }
  function rowsHTML(L){ L.forEach(function(x){ if(S.rows.indexOf(x) < 0) S.rows.push(x); }); return '<ul class="stgList">' + L.map(function(x){ return row(x, S.rows.indexOf(x)); }).join("") + "</ul>"; }
  function head(icn, t, sub, right){ return '<div class="stgWh"><span class="ic">' + ic(icn, 20) + "</span><h3>" + esc(t) + (sub ? " <small>" + esc(sub) + "</small>" : "") + "</h3>" + (right || "") + "</div>"; }

  function dens(n){ var sh = window.innerHeight < 820; return n > 36 || (sh && n > 28) ? " d2" : n > 24 || (sh && n > 16) ? " d1" : ""; }       // 학생이 많으면 칸을 줄여 한 화면에 (스크롤 없이)
  function paneAttend(M, H){                                               // v2.146 조회: 출결 탭과 같은 4버튼(지각·조퇴·결석·인정) → 이름 누르면 같은 창
    var h = homeCls();
    if(!h) return head("homeroom", "우리 반 출결") + '<div class="stgEmpty"><p>학급 명렬표를 넣으면 여기서 바로 출결을 눌러요.</p>' + act("명렬표 넣기", {href: "apps/roster/", p: 1}) + "</div>";
    var T = attToday(), G = guide(), td = M.td, done = !!(G && G.meta && G.meta[td] && G.meta[td].d), n = h.students.length, c = {U: 0, L: 0, E: 0, X: 0, A: 0, R: 0};
    var sts = h.students.slice().sort(function(a, b){ return a.no - b.no; });
    var tiles = sts.map(function(s){ var r = T[String(s.no)], k = kindOf(r); if(k) c[k]++;
      return '<button type="button" class="stgSt' + (k ? " s-" + k : "") + '" data-stg="att" data-no="' + s.no + '" aria-label="' + s.no + "번 " + esc(nm(s.name)) + (k ? " " + attLabel(r) : " 출석") + '"><i>' + s.no + "</i><b>" + esc(nm(s.name)) + "</b>" + (k ? "<u>" + esc(k === "U" ? "교내" : attLabel(r)) + "</u>" : "") + "</button>"; }).join("");
    var am = S.am || "U", modes = '<div class="stgMode" role="group" aria-label="출결 구분">' + ["U", "L", "E", "X", "A", "R"].map(function(m){ return '<button type="button" class="m-' + m + '" data-stg="am" data-m="' + m + '" aria-pressed="' + (am === m) + '">' + KN[m] + "</button>"; }).join("") + "</div>";
    var tot = c.U + c.L + c.E + c.X + c.A + c.R;
    return (H && view().rel === "today" ? hrTopHTML(H) : "") + head("homeroom", "우리 반 출결", h.name + " · " + n + "명" + (view().rel === "today" ? "" : " · " + mdw(td) + " 기록"), '<button type="button" class="stgChip' + (maskOn() ? " on" : "") + '" data-stg="mask" aria-pressed="' + maskOn() + '">이름 가리기</button>')
      + modes
      + '<div class="stgGrid' + (H && view().rel === "today" && n > 16 && window.innerHeight < 820 ? " d2" : dens(n)) + '">' + tiles + "</div>"
      + '<div class="stgFoot"><span class="stgCnt">출석 <b>' + (n - tot) + "</b>" + ["L", "E", "A", "R", "U"].map(function(x){ return c[x] ? " · " + KN[x] + " <b>" + c[x] + "</b>" : ""; }).join("") + "</span>"
      + '<span class="r"><a class="stgBtn" href="apps/tardy/?tab=neis">나이스 미리보기</a>'
      + '<button type="button" class="stgBtn' + (done ? "" : " p") + '" data-stg="attdone">' + (done ? "✔ 출결 마침 (누르면 취소)" : "출결 끝났어요") + "</button></span></div>";
  }
  /* v2.174 수업 중 지도: 우리 반 = 출결·결석계(tt_guide_v1.gd), 다른 반 = 학생 지도(tt_sguide_v1) — 학생 지도 화면과 같은 자리에 저장 */
  var SG_KEY = "tt_sguide_v1", SG_KINDS = ["수업 태도", "과제", "준비물", "휴대폰", "생활", "교우관계", "칭찬👍", "기타"];
  function gdHome(cx){ var h = homeCls(); return !!(h && cx && h.id === cx.id); }
  function gdKindsFor(cx){ return gdHome(cx) ? gkinds() : SG_KINDS; }
  function gdListFor(cx){ var td = vdS(), out = [];
    if(gdHome(cx)){ gdToday().forEach(function(g){ out.push({id: g.id, no: String(g.sid), kind: g.kind}); }); return out; }
    var s0 = TT.store.get(SG_KEY, null) || {}, c = (s0.c || {})[cx.id] || {};
    (c.gd || []).forEach(function(g){ if(g.date === td) out.push({id: g.id, no: String(g.no), kind: g.kind}); });
    return out;
  }
  function gdPutFor(cx, nos, kind, memo){
    var td = vdS(), d = new Date(), tm = pad(d.getHours()) + ":" + pad(d.getMinutes()), ids = [], now = Date.now();
    var gid = function(){ var id = now.toString(36) + Math.random().toString(36).slice(2, 6); ids.push(id); return id; };
    if(gdHome(cx)) setGuide(function(G){ G.gd = Array.isArray(G.gd) ? G.gd : []; nos.forEach(function(no){ G.gd.push({id: gid(), sid: String(no), date: td, time: tm, kind: kind, how: "개별", memo: memo || "", grp: "", created: now}); }); });
    else { var s0 = TT.store.get(SG_KEY, null) || {}; s0.v = 1; s0.c = s0.c || {}; var c = s0.c[cx.id] = s0.c[cx.id] || {gd: [], cs: []}; c.gd = Array.isArray(c.gd) ? c.gd : [];
      nos.forEach(function(no){ c.gd.push({id: gid(), no: +no, date: td, time: tm, kind: kind, how: "개별", memo: memo || ""}); }); TT.store.set(SG_KEY, s0); }
    return ids;
  }
  function gdDelFor(cx, ids){
    if(gdHome(cx)){ setGuide(function(G){ G.gd = (G.gd || []).filter(function(g){ return ids.indexOf(g.id) < 0; }); }); return; }
    var s0 = TT.store.get(SG_KEY, null) || {}, c = (s0.c || {})[cx.id]; if(!c) return;
    c.gd = (c.gd || []).filter(function(g){ return ids.indexOf(g.id) < 0; }); TT.store.set(SG_KEY, s0);
  }
  function lessonCc(M, b){ return b.c || +((S.pcls || {})[M.td + "|" + b.id] || 0); }          // 학급 번호 없는 수업(동아리·창체)은 보는 반을 골라 그 교시에 기억
  function lessonCx(M, b){ var cc = lessonCc(M, b); return cc ? clsRoster(cc) : null; }
  function autoSc(b, SC){                                                   // 시간표 과목명으로 장면 먼저 고르기 (눌러서 바꾸면 그 교시에 기억)
    var s = String((b && b.subj) || ""), nm0 = /동아리|CA|클럽/i.test(s) ? "동아리" : /진로/.test(s) ? "진로 활동" : /자율|창체|창의적|학급회의|자치|행사/.test(s) ? "학교 행사" : /조회|종례|학급|담임/.test(s) ? "학급 생활" : "수업";
    for(var i = 0; i < SC.length; i++) if(SC[i][0] === nm0) return i; return 0;
  }
  function lessonTool(cx, SC, sc, np, lt){                                   // v2.174 [기록 | 지도] — 학생을 한 번 고르면 둘 다 같은 화면에서
    var lab = "", names = cx.students.filter(function(s){ return S.pick[s.no]; }).map(function(s){ return nm(s.name) || s.no + "번"; });
    lab = names.length ? names.slice(0, 2).join(", ") + (names.length > 2 ? " 외 " + (names.length - 2) + "명" : "") : "";
    var tabs = '<div class="stlTabs" role="tablist" aria-label="남길 것">'
      + '<button type="button" role="tab" data-stg="lt" data-v="rec" aria-selected="' + (lt === "rec") + '">' + ic("pencil", 15) + ' 기록</button>'
      + '<button type="button" role="tab" data-stg="lt" data-v="gd" aria-selected="' + (lt === "gd") + '">' + ic("bolt", 15) + ' 지도</button>'
      + (np ? '<span class="stlWho">' + esc(lab) + ' <button type="button" class="stlClr" data-stg="pclear">비우기</button></span>' : '<span class="stlWho dim">학생을 눌러 주세요</span>') + "</div>";
    var rec = '<div class="stlRec">' + '<div class="stgScn" role="group" aria-label="장면">' + SC.map(function(x, i){ return '<button type="button" class="stgChip' + (i === sc ? " on" : "") + '" data-stg="sc" data-i="' + i + '" aria-pressed="' + (i === sc) + '">' + esc(x[0]) + "</button>"; }).join("") + "</div>"
      + kwRows(SC, sc)
      + '<div class="stlFoot"><span class="stgCnt">' + (np ? "<b>" + np + "</b>명" : "") + (S.kw.length ? " · 한 일 " + S.kw.length + "개" : "") + '</span><span class="r">' + (SC[sc] && SC[sc][3] && SC[sc][3].length > 1 ? '<button type="button" class="stgChip' + (S.chg ? " on" : "") + '" data-stg="chg" aria-pressed="' + !!S.chg + '" title="전보다 나아진 모습일 때만 누르세요">' + ((window.TTKW && TTKW.CHG) || "🌱 전보다 나아짐") + "</button> " : "") + '<button type="button" class="stgBtn p" data-stg="save"' + (np && S.kw.length ? "" : " disabled") + ">" + (view().rel === "today" ? "저장" : md(vdS()) + " 기록으로 저장") + "</button></span></div></div>";
    var K = gdKindsFor(cx), cnt = gdListFor(cx).length;
    var gd = '<div class="stlGd"><div class="stgScn" role="group" aria-label="지도 종류">' + K.map(function(k, i){ var lock = /교우/.test(k);
        return '<button type="button" class="stgChip' + (lock ? " lock" : "") + '" data-stg="lgd" data-i="' + i + '">' + (lock ? ic("lock", 13) + " " : "") + kindLab(k) + "</button>"; }).join("") + "</div>"
      + '<p class="stlNote">' + (np ? "누르면 선택한 학생에게 바로 저장 · 길게 누르면 한 줄 메모" : "먼저 학생을 눌러요 · 누르면 바로 저장돼요") + "</p>"
      + '<div class="stlFoot"><span class="stgCnt">오늘 이 반 지도 <b>' + cnt + '</b>건' + (gdHome(cx) ? "" : " · 교과 반(학생 지도 화면에서 봐요)") + '</span><span class="r"><small class="stgNote">' + ic("lock", 13) + ' 교우관계는 생기부로 올라가지 않아요</small></span></div></div>';
    return '<div class="stlTool" data-lt="' + lt + '">' + tabs + rec + gd + "</div>";
  }
  function paneLesson(M, b){
    var td = M.td, key = td + "|" + b.id, cc = lessonCc(M, b), cx = cc ? clsRoster(cc) : null;
    var title = b.label + " · " + (b.cls || "") + (b.subj ? " " + b.subj : "");
    if(!cc){                                                              // 동아리·창체처럼 학급 번호가 없는 수업: 어느 반을 볼지 한 번 고름
      var cl = []; try{ cl = TT.roster.classes().filter(function(x){ return x.students && x.students.length; }); }catch(e){}
      if(!cl.length) return head("class", title) + '<div class="stgEmpty"><p>학급 명렬표를 넣으면 이 시간에 학생 기록·지도를 남길 수 있어요.</p>' + act("명렬표 넣기", {href: "apps/roster/", p: 1}) + "</div>";
      return head("class", title) + '<p class="stgHint">어느 반 학생을 볼까요? 한 번 고르면 이 시간 동안 기억해요.</p><div class="stgScn" role="group" aria-label="반 고르기">' + cl.map(function(x){ return '<button type="button" class="stgChip" data-stg="pcls" data-c="' + (+x.grade * 100 + +x.cls) + '">' + esc(x.grade + "-" + x.cls) + "</button>"; }).join("") + "</div>";
    }
    if(!cx) return head("class", title) + '<div class="stgEmpty"><p>' + esc(b.cls || lbl(cc)) + " 명단이 명렬표에 없어요.</p>" + act("명렬표 넣기", {href: "apps/roster/", p: 1}) + "</div>";
    var SC = scenes(), N = TT.notes;
    if(SC.length && S.scKey !== key){ S.scKey = key; S.sc = autoSc(b, SC); S.kw = []; S.gr = 0; S.chg = 0; }
    var sc = Math.min(S.sc, SC.length - 1), cnt = N.count();
    var sts = cx.students.slice().sort(function(a, b2){ return a.no - b2.no; });
    var gdN = {}; gdListFor(cx).forEach(function(g){ gdN[g.no] = (gdN[g.no] || 0) + 1; });
    var tiles = sts.map(function(s){ var k = N.key(cx, s), n = cnt[k] || 0, on = !!S.pick[s.no], g = gdN[String(s.no)] || 0;
      return '<button type="button" class="stgSt' + (on ? " on" : "") + '" data-stg="pick" data-no="' + s.no + '" aria-pressed="' + on + '" title="기록 ' + n + "건" + (g ? " · 지도 " + g + "건" : "") + '"><i>' + s.no + "</i><b>" + esc(nm(s.name)) + "</b>" + (n ? "<u>" + n + "</u>" : "") + (g ? '<s class="stlGz">' + ic("bolt", 12) + '</s>' : "") + "</button>"; }).join("");
    var np = Object.keys(S.pick).length, lt = S.lt === "gd" ? "gd" : "rec";
    var rec = [];
    try{ rec = N.load().recs.filter(function(r){ return r.date === td && r.k.indexOf(cx.grade + "-" + cx.cls + "-") === 0; }).sort(function(a, b2){ return b2.at - a.at; }).slice(0, 3); }catch(e){}
    return head("class", title, cx.students.length + "명" + (view().rel === "today" ? "" : " · " + mdw(td) + " 기록"), '<button type="button" class="stgChip' + (maskOn() ? " on" : "") + '" data-stg="mask" aria-pressed="' + maskOn() + '">이름 가리기</button>')
      + '<p class="stgHint">' + (view().rel === "today" ? "눈에 띈 학생을 누르고, 기록이나 지도를 남겨요." : mdw(td) + " 수업의 기록·지도로 저장돼요. 학생을 누르고 남겨요.") + '</p>'
      + '<div class="stgGrid' + (phoneWanted() ? dens(sts.length) : sts.length > 18 ? " d2" : sts.length > 12 ? " d1" : "") + '">' + tiles + "</div>"   // PC: 아래 기록·지도 칸이 한 화면에 들어오게 칸을 조금 줄임
      + lessonTool(cx, SC, sc, np, lt)
      + (rec.length ? '<div class="stgRec"><span class="k">' + (view().rel === "today" ? "오늘" : md(td)) + ' 이 반 기록</span>' + rec.map(function(r){ return "<p><b>" + esc(nm(r.n) || r.k.split("-")[2] + "번") + "</b> " + esc(String(r.text).slice(0, 38)) + "</p>"; }).join("") + "</div>" : "");
  }
  function pane30(M, b, H){                                             // 공강 회수실
    var left = b.st === "cur" ? b.left : b.end - b.start, mc0 = (H.now && H.now.miss) ? H.now.miss.count : 0, L = H.tasks.filter(function(x){ return !(mc0 && x.t === "기록 안 한 수업"); });   // v2.193 기록 안 한 수업은 왼쪽 브리핑에만
    var big = /생기부|성적|공문|보고|계획|문서|입력|출제/;
    var short = function(x){ return (x.kind !== "auto" || x.quick) && !big.test(x.t); }, A = L.filter(short), B2 = L.filter(function(x){ return !short(x); });   // v2.193.0 준비된 결석신고서·시험 점검은 짧은 일
    var h = head("clock", GAP, left + (b.st === "cur" ? "분 남음" : "분")) + '<p class="stgHint">남은 시간에 맞는 일부터 골라 끝내요. 동그라미를 누르면 사라져요.</p>';
    h += '<div class="stgGrp"><h4>10분 안에 <small>' + A.length + "</small></h4>" + (A.length ? rowsHTML(A) : '<p class="stgNone">짧게 끝낼 일이 없어요. 쉬어도 돼요.</p>') + "</div>";
    h += '<div class="stgGrp' + (left < 30 ? " dim" : "") + '"><h4>30분 안에 <small>' + B2.length + "</small></h4>" + (B2.length ? rowsHTML(B2) : '<p class="stgNone">30분짜리 일은 없어요.</p>') + "</div>";
    return h + '<div class="stgFoot"><span class="stgCnt">' + (H.gone ? "치운 것 " + H.gone + "개" : "") + '</span><span class="r"><button type="button" class="stgBtn" data-stg="add">＋ 할 일 적기</button></span></div>';
  }
  var BGW = [["hr", "조회"], ["end", "종례"], ["both", "둘 다"]];
  function bagIn(L, hr){ return L.filter(function(x){ return x.kind === "bag" && (hr ? x.when === "hr" || x.when === "both" : x.when !== "hr"); }); }
  function bagBlock(L, hr, opt){                                         // v2.179 조회·종례 공용 '전달사항' 칸: 목록(언제·칠판 단추) + 적기 + 교실 화면 열기
    opt = opt || {}; var lim = opt.max || 99, rest = L.length - lim;
    L.forEach(function(x){ if(S.rows.indexOf(x) < 0) S.rows.push(x); });
    var ul = L.length ? '<ul class="stgList stgBgL">' + L.slice(0, lim).map(function(x){ var i = S.rows.indexOf(x), w = x.when || "end";
      return '<li class="stgRow stgBgR"><button type="button" class="ck" data-stg="done" data-i="' + i + '" aria-label="' + esc(x.t) + ' 전했어요"></button><span class="tx"><b>' + esc(x.t) + "</b></span>"
        + (x.date && x.date !== V0d() ? "<em>" + esc(x.n || "") + "</em>" : "")
        + '<span class="stgBgS" role="group" aria-label="언제 전할까요">' + BGW.map(function(p){ return '<button type="button" data-stg="bgw" data-i="' + i + '" data-w="' + p[0] + '" aria-pressed="' + (w === p[0]) + '">' + p[1] + "</button>"; }).join("") + "</span>"
        + '<button type="button" class="stgBgB" data-stg="bgb" data-i="' + i + '" title="칠판 알림장에 올려요 (학생 이름은 번호로 바뀌어요)">칠판에</button></li>'; }).join("") + "</ul>" + (rest > 0 ? '<p class="stgMore">외 ' + rest + "개</p>" : "") : '<p class="stgNone">' + (hr ? "오늘 조회에 전할 말은 없어요" : "") + "</p>";
    return '<div class="stgGrp stgBgG"><h4>' + (opt.title || (hr ? "조회 전달사항" : "종례 전달사항")) + " <small>" + L.length + "</small></h4>" + ul
      + '<div class="stgInl"><button type="button" class="stgBtn" data-stg="bagadd" data-w="' + (hr ? "hr" : "end") + '">＋ 전달사항 적기</button><a class="stgBtn" href="apps/room/">교실 화면 열기</a>'
      + (L.length ? '<button type="button" class="stgBtn" data-stg="bgall" data-w="' + (hr ? "hr" : "end") + '" title="이 목록을 칠판 알림장에 모두 올려요">모두 칠판에</button>' : "") + "</div></div>";
  }
  function V0d(){ try{ return view().vd; }catch(e){ return ""; } }
  function paneEnd(M, H){                                               // v2.167 종례: 전달사항 → 청소 당번 → 오늘 지도 (남은 일은 정리 칸에)
    var bag = bagIn(H.tasks, false);
    var V1 = view(), h = head("alarm", wdl(V1) + " 종례", V1.rel === "today" ? "학생에게 전할 것" : "");
    h += bagBlock(bag, false);
    if(V1.rel === "today") h += prepSuggestHTML(bag);
    if(V1.rel === "today") h += cleanHTML();
    h += gdHTML();
    return h;
  }
  function prepSuggestHTML(bag){                                         // v2.227.0 종례: 다음 수업일 수업별 '챙길 것'을 한 줄 준비물로 묶어 전달사항에 넣기 제안
    var tf = tmrFirst(), day = ymd(tf.d), my = myData(), items = [];
    Object.keys(my.pl || {}).sort().forEach(function(k){ if(k.indexOf(day + "|") === 0) (my.pl[k] || []).forEach(function(x){ if(x && !x.d && x.t && items.indexOf(x.t) < 0) items.push(x.t); }); });
    if(!items.length) return "";
    var tx = (day === ymd(addDays(dateOf(V0d() || ymd(new Date())), 1)) ? "내일" : mdw(day)) + " 준비물: " + items.join(", ");
    if(bag.some(function(x){ return x.t === tx; })) return "";
    return '<div class="stgGrp stgPrepG"><h4>준비물 제안 <small>' + items.length + '</small></h4><p class="stgHint">' + esc(tx) + '</p><div class="stgInl"><button type="button" class="stgBtn p" data-stg="prepbag" data-t="' + esc(tx) + '">종례 전달사항에 넣기</button></div></div>';
  }
  function lateHTML(){                                                   // v2.227.0 조회: 어제까지 종례에 못 전한 것을 오늘 조회에도 이어서 전하기
    var V = view(); if(V.rel !== "today" || !window.TT_TODAY || !TT_TODAY.bagLate) return "";
    var L = TT_TODAY.bagLate(); if(!L.length) return "";
    return '<div class="stgGrp stgHrTop stgLateG"><h4>어제 못 전한 것 <small>' + L.length + '</small></h4><ul class="stgList">' + L.slice(0, 3).map(function(x){ return '<li class="stgRow"><span class="tx"><b>' + esc(x.text) + "</b></span></li>"; }).join("") + "</ul>" + (L.length > 3 ? '<p class="stgMore">외 ' + (L.length - 3) + "개</p>" : "")
      + '<div class="stgInl"><button type="button" class="stgBtn p" data-stg="bglate" title="종례에 못 전한 것을 오늘 조회에도 전하도록 해요">오늘 조회에도 전하기</button></div></div>';
  }
  function hrTopHTML(H){                                                 // v2.167 조회: 출결 위에 전달사항·걷을 제출물 (작게 · 없으면 한 줄)
    var bag = bagIn(H.tasks, true), due = inboxDue(), h = "";
    h += '<div class="stgHrTop">' + bagBlock(bag, true, {max: 3}) + "</div>" + lateHTML();
    h += '<div class="stgGrp stgHrTop' + (due.length ? "" : " one") + '"><h4>걷을 제출물 <small>' + due.length + "</small></h4>" + (due.length ? '<ul class="stgList">' + due.slice(0, 3).map(function(x){ return '<li class="stgRow hot"><a class="tx" href="apps/inbox/"><b>' + esc(x.title) + "</b></a></li>"; }).join("") + "</ul>" + (due.length > 3 ? '<p class="stgMore">외 ' + (due.length - 3) + "개</p>" : "") : '<p class="stgNone">걷을 제출물은 없어요</p>') + "</div>";
    return h;
  }
  function gdHTML(){                                                    // v2.146 종례: 오늘 지도 — 하루를 돌아보며 이름을 누르면 바로 기록 (출결·결석계 지도와 같은 자료)
    var hc = homeCls(); if(!hc) return "";
    var K = gkinds(); if(K.indexOf(S.gk) < 0) S.gk = K[0];
    var day = gdToday(), by = {}; day.forEach(function(g){ (by[g.sid] = by[g.sid] || []).push(g.kind.replace("👍", "")); });
    var sts = hc.students.slice().sort(function(a, b){ return a.no - b.no; });
    var tiles = sts.map(function(s){ var L = by[String(s.no)] || [];
      return '<button type="button" class="stgSt' + (L.length ? " g1" : "") + '" data-stg="gd" data-no="' + s.no + '" title="' + esc(L.length ? "오늘 지도: " + L.join(", ") : "누르면 " + S.gk + " 지도 기록") + '"><i>' + s.no + "</i><b>" + esc(nm(s.name)) + "</b>" + (L.length ? "<u><i class=tti data-ic=bolt></i>" + (L.length > 1 ? L.length : "") + '</u><span class="gm" role="button" tabindex="0" data-stg="gdm" data-no="' + s.no + '" title="마지막 지도 기록 하나 지우기" aria-label="' + s.no + '번 마지막 지도 기록 지우기">−</span>' : "") + "</button>"; }).join("");
    return '<div class="stgGrp"><h4>' + wdl(view()) + ' 지도 <small>' + day.length + '</small> <span class="stgGdH">누르면 바로 기록 · 길게 누르면 메모 · <a href="apps/tardy/?tab=guide">기록 보기</a></span></h4><div class="stgMode sm" role="group" aria-label="지도 종류">' + K.map(function(k){ return '<button type="button" class="m-g" data-stg="gk" data-k="' + esc(k) + '" aria-pressed="' + (S.gk === k) + '">' + kindLab(k) + "</button>"; }).join("") + "</div>"
      + '<div class="stgGrid gd d2">' + tiles + "</div></div>";
  }
  function cleanQ(){ try{ var h = homeCls(); return window.TT_CLEAN && h ? TT_CLEAN.pending(h.id) : []; }catch(e){ return []; } }
  function cleanHTML(){                                                  // v2.148 종례: 청소 당번 — 무단지각·지도·미제출(마감 지남). 칠판에는 번호만 가요
    var P = cleanQ(), h = homeCls(); if(!h || !window.TT_CLEAN) return "";
    return '<div class="stgGrp stgClean"><h4>청소 당번 <small>' + P.length + '</small></h4>' + (P.length ? '<ul class="stgNei">' + P.map(function(p){
      var why = []; p.items.forEach(function(x){ var w = String(x.why || "").replace(/\s*미제출$/, "") === String(x.why || "") ? x.why : "미제출"; if(why.indexOf(w) < 0) why.push(w === "지각" ? "무단지각" : w); });
      return '<li><button type="button" class="ck" data-stg="clean" data-no="' + p.no + '" aria-pressed="false" aria-label="청소 완료"></button><span class="tx"><b>' + p.no + "번 " + esc(nm(p.name)) + "</b> " + esc(why.join(" · ")) + (p.items.length > 1 ? " · " + p.items.length + "회" : "") + "</span><em>완료</em></li>"; }).join("") + "</ul>"
      + '<div class="stgInl"><small class="stgNote">종례 때 교실 화면에는 번호만 보여요 · 동그라미를 누르면 청소 완료</small></div>' : '<p class="stgNone">남을 학생이 없어요. 무단지각·지도·마감 지난 미제출이 생기면 여기에 나와요.</p>') + "</div>";
  }
  function neiHTML(nei){
    var left = nei.filter(function(x){ return !x.done; });
    return '<div class="stgGrp"><h4>나이스 입력 대기 <small>' + left.length + "/" + nei.length + '</small></h4>'
      + (nei.length ? '<ul class="stgNei">' + nei.map(function(x){ return '<li class="' + (x.done ? "done" : "") + '"><button type="button" class="ck' + (x.done ? " on" : "") + '" data-stg="nei" data-key="' + esc(x.key) + '" aria-pressed="' + x.done + '" aria-label="나이스에 넣었어요"></button><span class="tx"><b>' + x.no + "번 " + esc(nm(x.name)) + "</b> " + KN[x.k] + "</span><em>" + (x.done ? "넣었어요" : "") + "</em></li>"; }).join("") + "</ul>"
        + '<div class="stgInl">' + (left.length ? '<button type="button" class="stgBtn" data-stg="neicopy">' + left.length + "건 복사</button>" : "") + '<small class="stgNote">나이스에는 직접 넣어요 (쌤 노트는 보내지 않아요)</small></div>' : '<p class="stgNone">오늘 지각·결석 기록이 없어요.</p>')
      + "</div>";
  }
  function panePre(M, H){
    var les = M.B.filter(function(x){ return x.k === "les"; }), my = myData(), td = M.td;
    var h = head("sun", wdl(view()) + " 준비", les.length + "시간");
    h += '<div class="stgGrp"><h4>수업 자료 <small>' + les.length + "</small></h4>" + (les.length ? '<ul class="stgNei">' + les.map(function(b){ var key = td + "|" + b.n, d = !!((my.prep || {})[key]);
      return '<li class="' + (d ? "done" : "") + '"><button type="button" class="ck' + (d ? " on" : "") + '" data-stg="prep" data-key="' + key + '" aria-pressed="' + d + '" aria-label="준비했어요"></button><span class="tx"><b>' + b.label + " " + esc(b.cls) + "</b> " + esc(b.subj) + '</span><em>' + (b.c ? '<a href="apps/book/?c=' + b.c + '">자료</a>' : "") + "</em></li>"; }).join("") + "</ul>" : '<p class="stgNone">오늘은 내 수업이 없어요.</p>') + "</div>";
    var PLs = []; les.forEach(function(b){ plOf(td + "|" + b.n).forEach(function(x, i){ PLs.push({t: b.label + " · " + x.t, d: x.d, key: td + "|" + b.n, i: i}); }); });
    if(PLs.length) h += '<div class="stgGrp"><h4>수업별 챙길 것 <small>' + PLs.filter(function(x){ return !x.d; }).length + "/" + PLs.length + '</small></h4><ul class="stgNei">' + PLs.map(function(x){ return '<li class="' + (x.d ? "done" : "") + '"><button type="button" class="ck' + (x.d ? " on" : "") + '" data-stg="plck" data-key="' + x.key + '" data-i="' + x.i + '" aria-pressed="' + !!x.d + '" aria-label="챙겼어요"></button><span class="tx"><b>' + esc(x.t) + "</b></span></li>"; }).join("") + "</ul></div>";
    var L = H.tasks;
    h += '<div class="stgGrp"><h4>' + wdl(view()) + ' 할 일 <small>' + H.tasks.length + "</small></h4>" + (L.length ? rowsHTML(L) : '<p class="stgNone">아직 없어요.</p>') + '<div class="stgInl"><button type="button" class="stgBtn" data-stg="add">＋ 할 일 적기</button></div></div>';
    return h;
  }
  var WRAP = ["책상·칠판 정리", "창문·전등 확인", "내일 준비물 챙기기"];
  function panePost(M, H){
    var my = myData(), td = M.td, J = TT.joy && TT.joy.on && TT.joy.on() ? TT.joy : null, tf = tmrFirst();
    var V2 = view(), h = head("check", V2.rel === "today" ? "퇴근 정리" : mdw(td) + " 돌아보기", V2.rel === "today" ? "내일을 위한 마무리" : "");
    h += '<div class="stgGrp"><h4>' + (ymd(tf.d) === ymd(addDays(dateOf(td), 1)) ? "내일" : "다음 수업일") + ' 1교시</h4><p class="stgBig">' + (tf.first ? DOW[tf.d.getDay()] + "요일 " + esc(lbl(tf.first.cls, tf.first.code)) + (tf.first.subj ? " " + esc(tf.first.subj) : "") + " · " + esc(tf.first.t) : "내일은 수업이 없어요") + "</p></div>";
    var L = H.tasks;
    h += '<div class="stgGrp"><h4>못 끝낸 일 <small>' + H.tasks.length + "</small></h4>" + (L.length ? rowsHTML(L) : '<p class="stgNone">모두 끝냈어요 ✓</p>')
      + (V2.rel === "today" && L.some(function(x){ return x.kind === "todo"; }) ? '<div class="stgInl"><button type="button" class="stgBtn" data-stg="tomorrow">내일로 넘기기</button></div>' : "") + "</div>";
    h += '<div class="stgGrp"><h4>마무리 체크</h4><ul class="stgNei">' + WRAP.map(function(w, i){ var key = td + "|" + i, d = !!((my.wrap || {})[key]);
      return '<li class="' + (d ? "done" : "") + '"><button type="button" class="ck' + (d ? " on" : "") + '" data-stg="wrap" data-key="' + key + '" aria-pressed="' + d + '" aria-label="' + w + '"></button><span class="tx"><b>' + w + "</b></span></li>"; }).join("") + "</ul></div>";
    if(J && V2.rel === "today") h += '<div class="stgFoot"><span class="stgCnt">이번 달 도장 <b>' + J.monthStamps() + '</b>개</span><span class="r"><button type="button" class="stgBtn p" data-stg="stamp">' + (J.stamped() ? "오늘 도장 보기" : "도장 찍고 퇴근!") + "</button></span></div>";
    return h;
  }
  function paneOff(M, H){
    var L = H.tasks;
    var V3 = view();
    return head("list", wdl(V3) + " 할 일", H.tasks.length + "개") + (V3.why && V3.rel !== "today" && H.events.length ? '<p class="stgHint">' + esc(mdw(V3.vd) + " · " + V3.why + " · " + H.events.slice(0, 2).join(" · ")) + "</p>" : "") + (L.length ? rowsHTML(L) : '<p class="stgNone">챙길 일이 없어요. 푹 쉬세요.</p>') + '<div class="stgFoot"><span class="stgCnt"></span><span class="r"><button type="button" class="stgBtn" data-stg="add">＋ 할 일 적기</button></span></div>';
  }

  /* ── 위: 시간 흐름 ── */
  function timelineHTML(M, selId){
    return '<nav class="stgTl" aria-label="시간 흐름">' + M.B.map(function(b){
      var cur = b.st === "cur", miss = b.k === "les" && b.st === "past" && !b.taught;
      var c = "stgBk k-" + b.k + (b.lunch ? " k-lunch" : "") + " st-" + b.st + (b.id === selId ? " sel" : "") + (b.chg ? " chg" : "");
      var pct = cur && b.k !== "pre" && b.k !== "post" ? Math.max(0, Math.min(100, Math.round((1 - b.left / (b.end - b.start)) * 100))) : 0;
      var small = cur ? (b.k === "pre" || b.k === "post" ? "" : b.left + "분 남음") : b.soon != null && b.st === "soon" ? b.soon + "분 뒤" : "";
      return '<button type="button" class="' + c + '" data-stg="blk" data-id="' + b.id + '" aria-pressed="' + (b.id === selId) + '"' + (cur ? ' aria-current="time"' : "") + ">"
        + (cur ? '<span class="now">지금</span>' : "") + '<b class="l">' + esc(b.label) + '</b><span class="s">' + esc(b.k === "les" ? b.cls + (cur && b.subj ? " " + b.subj : "") : b.sub) + "</span>"
        + (small ? '<span class="lf">' + esc(small) + "</span>" : "") + (cur && pct >= 0 && b.k !== "pre" && b.k !== "post" ? '<span class="bar"><i style="width:' + pct + '%"></i></span>' : "") + (miss ? '<span class="dot" title="수업 기록을 안 했어요"></span>' : "") + "</button>";
    }).join("") + "</nav>";
  }

  /* ── v2.160 날짜별 보기: 보는 날 하나(view)를 모든 화면이 함께 씀 ──
     기본: 근무 시간(저녁 7:30 전)엔 오늘, 그 뒤·쉬는 날엔 다음 수업일. ‹ › 로 수업일을 건너뛰고, 요일 머리·달력으로 어느 날이든 고름. [오늘로] */
  function view(){
    var now = new Date(), ts = ymd(now), m = now.getHours() * 60 + now.getMinutes(), vd = "";
    if(S.dsel && S.dsel.t === ts) vd = S.dsel.d; else S.dsel = null;
    if(!vd) vd = !offWhy(ts) && m < 19 * 60 + 30 ? ts : ymd(nextSchool(now));
    var rel = vd < ts ? "past" : vd > ts ? "future" : "today", why = offWhy(vd), live = rel === "today" && !why && m < 19 * 60 + 30;
    return {vd: vd, rel: rel, why: why, live: live, st: live ? "live" : rel === "future" ? "future" : "past", date: dateOf(vd), ts: ts};
  }
  function relTag(V){
    var n = Math.round((dateOf(V.vd) - dateOf(V.ts)) / 864e5);
    return !n ? "" : n === -1 ? "어제" : n === 1 ? "내일" : n < 0 ? -n + "일 전" : n + "일 뒤";
  }
  function setDate(ds){
    var ts = ymd(new Date()); S.dsel = {t: ts, d: ds || ts}; S.sel = ""; S.lock = 0; S.pick = {}; S.kw = []; S.selDate = ""; S.last = "";
    navTop(); window.dispatchEvent(new Event("tt-home-change"));
  }
  function stepDate(dir){
    var V = view();
    if(!dir){ setDate(V.ts); return; }
    var d = dateOf(V.vd), n = 0; do{ d.setDate(d.getDate() + dir); }while(offWhy(ymd(d)) && ++n < 150);
    setDate(ymd(d));
  }
  /* 맨 위 줄 날짜 자리: 오늘이면 지금 모양(‹ 날짜 › 시각 날씨), 다른 날이면 날짜 + 어제/내일 알약 + [오늘로] (시계·날씨 숨김) */
  function navHTML(){
    if(!wanted() || document.body.classList.contains("inmenu")) return "";
    return dnHTML();
  }
  function dnHTML(){
    var V = view(), d = V.date, now = new Date(), tag = relTag(V), lab = (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + DOW[d.getDay()] + "요일";
    var AR = function(dir){ return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (dir < 0 ? "M14.5 6l-6 6 6 6" : "M9.5 6l6 6-6 6") + '"/></svg>'; };   // v2.161 글자 ‹ › 는 원 가운데에서 어긋나 SVG 로
    return '<span class="stgDn r-' + V.rel + '" role="group" aria-label="보는 날짜"><button type="button" class="dnAr" data-stgd="-1" aria-label="이전 수업일" title="이전 수업일 (←)">' + AR(-1) + "</button>"
      + '<span class="dnDt" data-hid="meal">' + lab + "</span>" + (tag ? '<span class="dnTg">' + tag + "</span>" : "")
      + '<button type="button" class="dnAr" data-stgd="1" aria-label="다음 수업일" title="다음 수업일 (→)">' + AR(1) + "</button>"
      + (V.rel === "today" ? "" : '<button type="button" class="dnGo" data-stgd="0">오늘로</button>') + "</span>";   // v2.161 학교·시각·날씨는 홈 맨 위 줄에서 뺌 (다른 메뉴에 이미 있음)
  }
  function navTop(){
    var lg = document.querySelector("#sbHero .top .sp .lg"); if(!lg) return;
    var nv = navHTML();
    if(nv) lg.innerHTML = nv;
  }
  function dayEvents(vd){ try{ return TT.cal.days(vd, vd).map(function(e){ return e.t + (e.from !== e.to ? " (" + TT.cal.when({d: e.from, to: e.to}, {dow: false}) + ")" : ""); }); }catch(e){ return []; } }
  function dayH(V){                                                     // 오늘이 아닌 날의 할 일·일정 (내 할 일에서 그 날짜인 것)
    var M = TT.store.get("tt_mytodo_v1", null), L = M && Array.isArray(M.items) ? M.items : [];
    var tasks = L.filter(function(x){ return !x.done && x.date === V.vd; }).map(function(x){ return {kind: "todo", id: x.id, ic: "📝", t: x.text, n: V.rel === "past" ? "지남" : "", lv: "mid", hk: "todo|" + x.id}; });
    return {tasks: tasks, events: dayEvents(V.vd), now: {}, gone: 0, mode: ""};
  }
  function selOf(M, V){
    if(S.selDate !== V.vd){ S.selDate = V.vd; S.sel = ""; S.lock = 0; }
    function has(id){ return M.B.some(function(x){ return x.id === id; }); }
    if(V.st === "live"){
      var auto = (M.B[M.idx] || M.B[0]).id; if(S.lock && Date.now() > S.lock){ S.lock = 0; S.sel = ""; }
      var id = S.lock && S.sel && has(S.sel) ? S.sel : auto; if(id === auto) S.sel = auto; return id;
    }
    if(S.sel && has(S.sel)) return S.sel;
    var L = M.B.filter(function(x){ return x.k === "les"; }), pick = V.rel === "today" ? "post" : V.rel === "past" ? ((L.filter(function(x){ return !x.taught; })[0] || L[0] || {}).id || "hr") : ((L[0] || {}).id || "hr");
    if(V.rel === "future" && R.hasAttribute("data-stagem")){ var PB = M.B.filter(function(x){ return x.k === "pre"; })[0]; if(PB) pick = PB.id; }   // v2.171 휴대폰: 저녁·쉬는 날엔 다음 수업일의 '준비'부터 (첫 교시 말고)
    S.sel = pick; return pick;
  }
  function curState(){                                                  // 지금 보는 날·시간표·고른 칸 (그리기와 누르기가 같이 씀)
    var V = view(), M = !V.why && TT.timetable.has() ? build(V.date, V.st) : null;
    if(M && V.st === "live" && M.idx < 0){ V.st = "past"; V.live = false; M = build(V.date, "past"); }
    if(!M) return {V: V, M: null, b: null};
    var id = selOf(M, V); M.live = V.st === "live";
    return {V: V, M: M, b: M.B.filter(function(x){ return x.id === id; })[0] || M.B[0]};
  }
  function wdl(V){ return V.rel === "today" ? "오늘" : mdw(V.vd); }
  /* 오늘이 아닌 날 왼쪽 브리핑 (쌤비): 그 날짜 기준으로만 말함 — 오늘 기준 숫자는 섞지 않음 */
  function briefDay(V, M, b, H){
    var mode = b ? b.k : "off", tg = relTag(V), pre = (tg ? tg + " " : "") + mdw(V.vd), past = V.rel !== "future", tt = b && b.k !== "pre" && b.k !== "post" ? hm(b.start) + "~" + hm(b.end) : "";
    var o = {lab: "", head: "", sub: "", acts: [], steps: [], tip: null, miss: false}, les = M ? M.B.filter(function(x){ return x.k === "les"; }) : [], nT = H.tasks.length;
    function tk(){ return nT ? {h: "할 일 " + nT + "개", s: H.tasks.slice(0, 2).map(function(x){ return x.t; }).join(" · ")} : null; }
    function ev(){ return H.events.length ? {h: "학사일정", s: H.events.slice(0, 2).join(" · ")} : null; }
    if(mode === "les"){
      o.lab = pre + " · " + b.label + " · " + b.cls + (b.chg ? " · 수업 교체" : "") + " · " + tt; o.head = b.cls + (b.subj ? " " + b.subj : "") + " 수업";
      o.sub = past ? "지난 수업이에요. 기록은 " + mdw(V.vd) + " 날짜로 저장돼요." : "미리 챙겨 두면 그날 아침이 가벼워요.";
      o.steps = [past ? (b.taught ? {h: "수업 기록을 남겼어요", s: ""} : {h: "수업 기록을 아직 안 했어요", s: "오른쪽에서 학생을 눌러 장면을 남기거나 수업 기록에 한 줄 적어요", href: "apps/journal/", hot: true}) : {h: "수업 시간", s: tt}];
      if(b.c) o.acts.push(act("교과서 열기", {href: "apps/book/?c=" + b.c, p: 1})); if(past) o.acts.push(act("수업 기록", {href: "apps/journal/"}));
    }else if(mode === "hr"){
      var T = past ? attToday() : {}, cnt = Object.keys(T).filter(function(no){ return kindOf(T[no]); }).length, G = guide(), dn = !!(G && G.meta && G.meta[V.vd] && G.meta[V.vd].d);
      o.lab = pre + " · 조회 · " + tt; o.head = past ? "그날 아침 조회" : "조회 미리보기"; o.sub = past ? "출결은 오른쪽에서 " + mdw(V.vd) + " 기록으로 고쳐요." : "출결은 그날 아침에 눌러요. 미리 알아 둘 것만 모았어요.";
      o.steps = past ? [{h: cnt ? "출결 기록 " + cnt + "명" : "출결 기록이 없어요", s: dn ? "출결 마침 표시가 있어요" : "출결 마침 표시는 아직 없어요"}, ev()] : [ev(), tk()];
    }else if(mode === "free"){
      var lf = b.end - b.start;
      o.lab = pre + " · " + (b.lunch ? "점심" : b.label + " · 공강") + " · " + tt; o.head = b.lunch ? "점심시간 " + lf + "분" : "공강 " + lf + "분"; o.sub = past ? "그날 하다 만 일이에요." : "이 틈에 할 일을 미리 정해 둘 수 있어요.";
      o.steps = [tk() || {h: "그날 할 일이 없어요", s: ""}];
    }else if(mode === "end"){
      var nl = past ? neiLines().filter(function(x){ return !x.done; }).length : 0;
      o.lab = pre + " · 종례 · " + tt; o.head = past ? "그날 종례" : "종례 미리보기"; o.sub = past ? "" : "종례 때 전할 말은 아래에서 날짜와 함께 적어 둬요.";
      o.steps = [past ? {h: nl ? "나이스 입력 대기 " + nl + "건" : "나이스 입력 대기가 없어요", s: "", href: "apps/tardy/?tab=neis"} : null, tk(), ev()];
    }else if(mode === "pre" || mode === "post"){
      var f = les[0], done = les.filter(function(x){ return x.taught; }).length;
      o.lab = pre + (mode === "pre" ? " · 일과 전" : " · 일과 뒤"); o.head = past ? "그날 돌아보기" : "하루 미리보기";
      o.sub = "수업 " + les.length + "시간" + (past ? " · 기록 " + done + "개" : "");
      o.steps = [f && !past ? {h: "첫 수업 " + f.label + " " + f.cls + (f.subj ? " " + f.subj : ""), s: hm(f.start) + " 시작"} : null, past && les.length - done > 0 ? {h: "기록 안 한 수업 " + (les.length - done) + "개", s: "시간 흐름의 빨간 점을 눌러요", hot: true} : null, ev(), tk()];
    }else{
      o.lab = pre; o.head = V.why ? V.why + " · 쉬는 날이에요" : "하루 흐름이 없는 날이에요";
      o.sub = V.why ? "수업이 없어요. 일정과 할 일만 챙겨요." : "시간표를 넣으면 이 날의 흐름이 나와요.";
      if(!TT.timetable.has()) noTtActs().forEach(function(x){ o.acts.push(x); });
      o.steps = [ev(), tk()];
    }
    return o;
  }
  /* 앞으로의 날 수업 준비 (챙길 것은 이 기기 tt_stage_v1.pl["날짜|교시"] — 그날 아침 '오늘 준비'에도 나옴) */
  function plOf(key){ var my = myData(); return (my.pl || {})[key] || []; }
  function paneLessonFuture(M, b){
    var key = M.td + "|" + b.n, L = plOf(key), cx = b.c ? clsRoster(b.c) : null, rec = [];
    if(cx){ try{ rec = TT.notes.load().recs.filter(function(r){ return r.k.indexOf(cx.grade + "-" + cx.cls + "-") === 0; }).sort(function(a, b2){ return b2.at - a.at; }).slice(0, 3); }catch(e){} }
    return head("class", b.label + " · " + (b.cls || "") + (b.subj ? " " + b.subj : "") + " 준비", mdw(M.td))
      + '<p class="stgHint">챙길 것을 적어 두면 그날 아침 \'오늘 준비\'에도 나와요. 출결·학생 기록은 그날이 되면 남겨요.</p>'
      + '<div class="stgGrp"><h4>챙길 것 <small>' + L.length + "</small></h4>" + (L.length ? '<ul class="stgNei">' + L.map(function(x, i){
        return '<li class="' + (x.d ? "done" : "") + '"><button type="button" class="ck' + (x.d ? " on" : "") + '" data-stg="plck" data-key="' + key + '" data-i="' + i + '" aria-pressed="' + !!x.d + '" aria-label="챙겼어요"></button><span class="tx"><b>' + esc(x.t) + '</b></span><button type="button" class="stgX" data-stg="pldel" data-key="' + key + '" data-i="' + i + '" aria-label="' + esc(x.t) + ' 지우기">×</button></li>'; }).join("") + "</ul>" : '<p class="stgNone">아직 없어요.</p>')
      + '<div class="stgInl"><input type="text" class="stgIn" data-stgin="' + key + '" maxlength="60" placeholder="예: 활동지 26부 인쇄 · 각도기 확인" aria-label="챙길 것"><button type="button" class="stgBtn p" data-stg="pladd" data-key="' + key + '">＋ 적기</button></div></div>'
      + (rec.length ? '<div class="stgRec"><span class="k">이 반 최근 기록</span>' + rec.map(function(r){ return "<p><b>" + esc(nm(r.n) || r.k.split("-")[2] + "번") + "</b> " + esc(String(r.text).slice(0, 38)) + "</p>"; }).join("") + "</div>" : "");
  }
  function paneFutureDay(M, b, H, V, kind){                              // 앞으로의 날 조회·종례: 입력 대신 그날 일정·할 일 미리 보기
    var title = kind === "hr" ? "조회 미리보기" : "종례 미리보기", T = H.tasks, BD = bagIn(bagDayRows(V.vd), kind === "hr");
    return head(kind === "hr" ? "homeroom" : "alarm", title, mdw(V.vd))
      + '<p class="stgHint">' + (kind === "hr" ? "출결은 그날 아침 조회에 눌러요. 조회 때 전할 말은 미리 적어 둘 수 있어요." : "종례 때 전할 말을 미리 적어 둘 수 있어요.") + "</p>" + bagBlock(BD, kind === "hr")
      + '<div class="stgGrp"><h4>학사일정 <small>' + H.events.length + "</small></h4>" + (H.events.length ? '<ul class="stgNei">' + H.events.slice(0, 4).map(function(e){ return '<li><span class="tx"><b>' + esc(e) + "</b></span></li>"; }).join("") + "</ul>" : '<p class="stgNone">일정이 없어요.</p>') + "</div>"
      + '<div class="stgGrp"><h4>할 일 <small>' + H.tasks.length + "</small></h4>" + (T.length ? rowsHTML(T) : '<p class="stgNone">아직 없어요.</p>')
      + '<div class="stgInl"><button type="button" class="stgBtn" data-stg="add">＋ 할 일 적기</button></div></div>';
  }
  function bagDayRows(date){ return window.TT_TODAY && TT_TODAY.bagDay ? TT_TODAY.bagDay(date) : []; }
  function toBoard(L){                                                  // v2.179 전달사항 → 칠판 알림장 (이름은 번호로, 기한은 그 전달 날짜)
    var C = window.TT_CBOARD; if(!C){ TT.ui.toast("칠판 연결을 불러오는 중이에요. 잠시 뒤 다시 눌러 주세요."); return; }
    if(!C.room()){ TT.ui.toast("교실 칠판이 아직 연결되지 않았어요.", function(){ location.href = TT.BASE + "apps/room/"; }, "연결하러 가기", 9000); return; }
    var n = 0, i = 0;
    (function next(){ var x = L[i++]; if(!x){ TT.ui.toast("칠판 알림장에 " + n + "개를 올렸어요"); return; }
      C.guard(x.t, function(t){ C.addNote(t, {until: x.date && x.date >= ymd(new Date()) ? x.date : ymd(new Date())}).then(function(r){ if(r && r.error && r.error !== "nodev") TT.ui.toast("칠판에 올리지 못했어요: " + r.error); else n++; next(); }); }); })();
  }
  function offTl(V){ return '<div class="stgNoTl"><span><b>' + mdw(V.vd) + "</b> · " + esc(V.why || "") + " · 수업이 없는 날이에요</span></div>"; }

  /* ── 전체 ── */
  function render(host, ctx){
    if(!host) return; sync();
    ctx = ctx || {}; var H0 = ctx.H, B = ctx.B, P = ctx.P; if(!H0) return;
    S.fns = []; S.rows = [];
    var C = curState(), V = C.V, M = C.M, b = C.b, mode = b ? b.k : "off", selId = b ? b.id : "";
    var H = V.rel === "today" ? H0 : dayH(V), fut = V.rel === "future";
    var ask = B && B.kind === "ask" && V.st === "live" && /이렇게|말로/.test(B.lab || "") || (P && P.listen);
    var left = ask && B ? askHTML(B, P) : V.rel === "today" ? briefHTML(brief(M, b, H, B, P), mode, B) : briefHTML(briefDay(V, M, b, H), mode, null);
    var work = "";
    if(mode === "hr") work = fut ? paneFutureDay(M, b, H, V, "hr") : paneAttend(M, H);
    else if(mode === "les") work = fut ? paneLessonFuture(M, b) : paneLesson(M, b);
    else if(mode === "free") work = pane30(M, b, H);
    else if(mode === "end") work = fut ? paneFutureDay(M, b, H, V, "end") : paneEnd(M, H);
    else if(mode === "pre") work = panePre(M, H);
    else if(mode === "post") work = panePost(M, H);
    else work = paneOff(M, H);
    if((mode === "hr" || mode === "end") && window.TT_GNOTE) try{ work = TT_GNOTE.card(V.vd, mode, V.rel) + work; }catch(e){}   // v2.253 학년부 전달: 조회·종례 칸 맨 위에 따로 한 장
    var tl = M ? timelineHTML(M, selId) : !TT.timetable.has() ? '<div class="stgNoTl"><span>시간표를 넣으면 하루 흐름이 여기에 나와요</span>' + noTtActs().join("") + "</div>" : V.why ? offTl(V) : '<div class="stgNoTl"><span>이 날은 수업이 없어요</span></div>';
    S.follow = !!(S.lock && b && V.st === "live");
    var html = '<div class="stg" data-mode="' + mode + '" data-rel="' + V.rel + '" data-st="' + V.st + '">' + '<div class="stgTlW">' + tl + "</div>"
      + '<div class="stgMain">' + left + '<section class="stgW" aria-label="업무 화면">' + work + "</section></div></div>";
    if(phoneWanted()){                                                  // v2.169 휴대폰: 시간 띠 + 쌤비 한 줄 + 그 시간 화면 하나 + 아래 단추 줄
      var po = V.rel === "today" ? brief(M, b, H, B, P) : briefDay(V, M, b, H);
      html = '<div class="stg stgM' + (barHasAdd(V, mode) ? " stgBarAdd" : "") + '"' + (mode === "les" && V.rel !== "future" && Object.keys(S.pick).length ? ' data-sheet="1"' : "") + ' data-mode="' + mode + '" data-rel="' + V.rel + '" data-st="' + V.st + '"><div class="stgMd">' + dnHTML() + '</div><div class="stgTlW">' + tl + "</div>" + phLine(po, mode, V)
        + '<section class="stgW" aria-label="업무 화면">' + work + "</section>" + phBar(M, b, mode, V) + "</div>";
    }
    if(S.last === html && host.firstChild){ syncTop(host); return; }
    S.last = html; var keep = host.querySelector(".stgW"), sy = keep ? keep.scrollTop : 0;
    host.innerHTML = html; var w2 = host.querySelector(".stgW"); if(w2 && sy) w2.scrollTop = sy;
    var tlE = host.querySelector(".stgM .stgTl"); if(tlE){ var cb = tlE.querySelector(".st-cur") || tlE.querySelector(".sel"); if(cb) tlE.scrollLeft = Math.max(0, cb.offsetLeft - (tlE.clientWidth - cb.offsetWidth) / 2); }
    syncTop(host);
  }
  /* ── v2.169 휴대폰 조각 ── */
  function phLine(o, mode, V){
    var it = o.item || ITEM[mode] || "", owl = ART ? ART.svg({item: it, deco: "", size: 34, open: mode === "les"}) : "", tg = relTag(V);
    return '<div class="stgMl"><button type="button" class="owl" data-stg="owl" aria-label="쌤비 열기">' + owl + '</button><p>' + (o.lab || tg ? "<em>" + esc(((tg && (o.lab || "").indexOf(tg) < 0 ? tg + " · " : "") + (o.lab || "")).replace(/ · $/, "")) + "</em>" : "") + "<b>" + esc(String(o.head || "").replace(/오른쪽/g, "아래")) + "</b>" + (o.sub ? "<small>" + esc(String(o.sub).replace(/오른쪽에서 /g, "아래에서 ").replace(/오른쪽 /g, "아래 ")) + "</small>" : "") + "</p>" + (window.TT_GNQ && TT_GNQ.can() ? '<button type="button" class="stgGq" data-gnquick aria-label="학년부 전달 적기">' + ic("megaphone", 20) + "<span>학년부 전달</span></button>" : "") + "</div>";   // v2.254 학년부 담당
  }
  function phBb(k, icn, t, cls){ return '<button type="button" class="stgBb' + (cls ? " " + cls : "") + '" data-stg="' + k + '">' + ic(icn, 20) + "<span>" + esc(t) + "</span></button>"; }
  function barHasAdd(V, mode){ var td = V.rel === "today"; return !(td && (mode === "les" || mode === "hr" || mode === "end")) && !(V.rel === "past" && mode === "les") && mode !== "post"; }  // 아래 줄에 '할 일 적기'가 있으면 안쪽 것은 숨김
  function phBar(M, b, mode, V){
    var td = V.rel === "today", G = guide(), done = !!(G && G.meta && G.meta[V.vd] && G.meta[V.vd].d), J = TT.joy && TT.joy.on && TT.joy.on() ? TT.joy : null;
    if(mode === "les" && V.rel !== "future" && Object.keys(S.pick).length) return "";   // v2.174 학생을 고르면 아래 시트(기록·지도)가 이 줄을 대신해요
    var h = '<div class="stgBar" role="toolbar" aria-label="지금 할 일 단추">' + phBb("pcon", "phone", "연락처");
    if(mode === "les" && V.rel !== "future"){
      h += (td ? phBb("prem", "remote", "리모컨") : "")
        + '<a class="stgBb p" href="apps/journal/">' + ic("notebook", 20) + "<span>진도 기록</span></a>"; }
    else if(td && mode === "hr") h += phBb("bagadd", "plus", "전달사항") + phBb("attdone", "check", done ? "출결 마침 ✓" : "출결 끝났어요", done ? "" : "p");
    else if(td && mode === "end") h += phBb("bagadd", "plus", "전달사항") + phBb("prem", "school", "교실 화면 리모컨", "p");
    else h += phBb("add", "plus", "할 일 적기", "p");
    return h + "</div>";
  }
  function followBtn(){                                                  // '지금 시간으로' = 맨 위 줄 찾기 창 왼쪽의 단추
    var top = document.querySelector("#sbHero .top"), srow = top && top.querySelector(".srow"), f = document.getElementById("stgFollowBtn");
    if(!S.follow || !srow){ if(f) f.remove(); return; }
    if(!f){ f = document.createElement("button"); f.type = "button"; f.id = "stgFollowBtn"; f.className = "stgFollow"; f.textContent = "지금 시간으로"; f.setAttribute("title", "지금 시간 화면으로 돌아가요");
      f.addEventListener("click", function(){ S.lock = 0; S.sel = ""; S.last = ""; window.dispatchEvent(new Event("tt-home-change")); }); }
    if(f.nextSibling !== srow) top.insertBefore(f, srow);
  }
  function syncTop(host){
    followBtn(); navTop();                                      // 오른쪽 칸(시간표·달력) 윗선을 시간 흐름 윗선에 맞춤
    var t = host && host.querySelector(".stgTlW"); if(!t) return;
    var y = Math.round(t.getBoundingClientRect().top); if(y > 0 && y < 300) document.documentElement.style.setProperty("--stg-top", y + "px");
  }
  window.addEventListener("resize", function(){ var h = document.querySelector(".sbStgRoot"); if(h) syncTop(h); });

  /* ── v2.146 출결 창 (조회) · 지도 (종례) ── */
  var SUBK = {A: [["sick", "질병결석"], ["ano", "미인정결석"], ["aet", "기타결석"]], X: [["xs", "질병결과"], ["xu", "미인정결과"], ["xe", "기타결과"], ["xo", "출석인정결과"]], L: [["ls", "질병지각"], ["lun", "미인정지각"], ["le", "기타지각"]], E: [["es", "질병조퇴"], ["ee", "기타조퇴"], ["eu", "미인정조퇴"]], R: [["ok", "인정결"], ["early", "인정조퇴"], ["late", "인정지각"]]};
  var MC = {X: "#A14B5E", U: "#C26A12", L: "#2A3A52", E: "#2F6F9E", A: "#B3261E", R: "#5E3B87"};
  function stuOf(no){ var h = homeCls(); return h ? h.students.filter(function(s){ return String(s.no) === String(no); })[0] : null; }
  function prevDay(td){ return ymd(prevSchool(dateOf(td))); }
  function attTap(no){
    if(!window.TT_ATT) return;
    var A = TT_ATT, td = vdS(), cur = attToday()[no], g = kindOf(cur), m = S.am || "U";
    if(g === m){ var keep = JSON.parse(JSON.stringify(cur)); setGuide(function(G){ var T = G.att[td] || {}; delete T[no]; });
      TT.ui.toast(no + "번 " + KN[m] + " 기록을 지웠어요", function(){ setGuide(function(G){ (G.att[td] = G.att[td] || {})[no] = keep; }); refresh(); }); refresh(); return; }
    var kk = m === "A" ? (S.ak || "sick") : m === "U" ? "Lu" : m === "L" ? S.lk : m === "E" ? S.ek : m === "X" ? (S.xk || "xs") : S.rk, G0 = guide(), pv = G0 && G0.att && G0.att[prevDay(td)] && G0.att[prevDay(td)][no];
    var nr = A.make(kk, pv && A.kind(pv) === kk ? pv : null);         // 어제도 같은 구분이면 사유·증빙을 이어 씀
    if(m === "L" || m === "E" || kk === "early" || kk === "late") nr.p = A.guessP(kk === "early" ? "E" : kk === "late" ? "L" : m, td);   // 지금 시각으로 교시
    if(m === "X") nr.ps = A.guessX(td);
    setGuide(function(G){ (G.att[td] = G.att[td] || {})[no] = nr; });
    if(m === "U"){ var st0 = stuOf(no); TT.ui.toast((st0 ? nm(st0.name) : no + "번") + " 지각(교내 지도) 기록 (누르면 되돌려요)", function(){ setGuide(function(G){ var T = G.att[td] || {}; delete T[no]; }); refresh(); }); refresh(); return; }   // 무단지각은 다른 클릭 없이 바로 기록
    attPop(no);
  }
  function popClose(){ var b = document.querySelector(".stgPopBg"); if(b) b.remove(); document.removeEventListener("keydown", popKey); refresh(); }
  function popKey(e){ if(e.key === "Escape") popClose(); }
  function attPop(no){
    var A = TT_ATT, td = vdS(), st = stuOf(no), bg = document.querySelector(".stgPopBg");
    if(bg) bg.remove(); bg = document.createElement("div"); bg.className = "stgPopBg"; document.body.appendChild(bg);
    document.addEventListener("keydown", popKey);
    function cur(){ return attToday()[no]; }
    function put(fn){ setGuide(function(G){ var T = G.att[td] = G.att[td] || {}; if(T[no]) T[no] = fn(T[no]) || T[no]; }); }
    function draw(){
      var r = cur(); if(!r){ popClose(); return; }
      var k = A.kind(r), g = A.group(r), d0 = dateOf(td), mc = MC[g], h = "";
      h += '<div class="hd"><div><h3>' + esc(nm(st ? st.name : "")) + "<small>" + no + '번</small></h3><div class="sub">' + (d0.getMonth() + 1) + "/" + d0.getDate() + "(" + DOW[d0.getDay()] + ") · " + KN[g] + ' · 나이스: ' + esc(A.NEIS[k]) + '</div></div><button type="button" class="stgBtn" data-pp="close">닫기</button></div>';
      if(SUBK[g]) h += "<label>" + KN[g] + ' 구분</label><div class="sg" style="--mc:' + mc + '">' + SUBK[g].map(function(x){ return '<button type="button" data-pp="sub" data-k="' + x[0] + '" aria-pressed="' + (k === x[0]) + '">' + x[1] + "</button>"; }).join("") + "</div>";
      var isL = g === "L" || g === "U" || k === "late", isE = g === "E" || k === "early";
      if(isL || isE){
        var ps = isE ? [1, 2, 3, 4, 5, 6, 7, 8] : k === "late" ? [1, 2, 3, 4, 5, 6, 7] : [0, 1, 2, 3, 4, 5, 6, 7];
        h += "<label>" + (isE ? "몇 교시부터 조퇴했나요?" : g === "U" ? "늦은 교시" : "몇 교시까지 지각했나요?") + " <small>" + (r.p != null ? "→ 나이스: " + esc(A.cellText(r, td)) : "") + '</small></label><div class="sg" style="--mc:' + mc + '">'
          + ps.map(function(n){ return '<button type="button" data-pp="p" data-p="' + n + '" aria-pressed="' + (r.p != null && +r.p === n) + '">' + (n === 0 ? "조회" : n === 8 ? "종례" : n) + "</button>"; }).join("") + "</div>";
      }
      if(g === "X"){ var xs = A.xps(r, td), nl = A.lastP(td); h += "<label>수업에 참여하지 못한 교시 <small>" + (xs.length ? "→ " + esc(A.cellText(r, td)) + ' · 나이스엔 직접' : "(여러 개 고를 수 있어요)") + '</small></label><div class="sg" style="--mc:' + mc + '">' + Array.from({length: nl}, function(_, i){ return i + 1; }).map(function(n){ return '<button type="button" data-pp="xp" data-p="' + n + '" aria-pressed="' + (xs.indexOf(n) >= 0) + '">' + n + "</button>"; }).join("") + "</div>"; }
      var RS = g === "U" ? ["늦잠", "교통·이동", "가정 사정", "기타"] : A.REASON[g] || [];
      h += "<label>" + (g === "R" ? "인정" : KN[g]) + ' 사유 <small>(나이스 사유 칸 · 결석신고서에 그대로)</small></label><input type="text" data-pp="r" maxlength="40" value="' + esc(r.r || "") + '" placeholder="골라도 되고 적어도 돼요">'
        + '<div class="ch">' + RS.map(function(x){ return '<button type="button" data-pp="rc" data-v="' + esc(x) + '" aria-pressed="' + (r.r === x) + '">' + esc(x) + "</button>"; }).join("") + "</div>";
      if(g !== "U") h += '<label>증빙 서류</label><div class="ch">' + A.EVID.map(function(x){ return '<button type="button" data-pp="ev" data-v="' + esc(x) + '" aria-pressed="' + (r.ev === x) + '">' + esc(x) + "</button>"; }).join("") + "</div>";
      h += '<div class="ft"><button type="button" class="stgBtn" data-pp="del">지우기</button><button type="button" class="stgBtn p" data-pp="close">확인</button></div>';
      var focus = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute("data-pp") === "r";
      bg.innerHTML = '<div class="stgPop" role="dialog" aria-modal="true" aria-label="출결 입력">' + h + "</div>";
      var inp = bg.querySelector('[data-pp="r"]'); if(inp && (focus || !r.r)) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    }
    bg.addEventListener("click", function(e){
      if(e.target === bg){ popClose(); return; }
      var b = e.target.closest("[data-pp]"); if(!b) return; var a = b.getAttribute("data-pp");
      if(a === "close"){ popClose(); return; }
      if(a === "del"){ setGuide(function(G){ var T = G.att[td] || {}; delete T[no]; }); popClose(); return; }
      if(a === "sub"){ var nk = b.getAttribute("data-k"), g2 = A.group(A.make(nk)); if(g2 === "L") S.lk = nk; else if(g2 === "E") S.ek = nk; else if(g2 === "X") S.xk = nk; else if(g2 === "A") S.ak = nk; else S.rk = nk;
        put(function(r){ var n = A.make(nk, r); if(n.p == null && (g2 === "L" || g2 === "E" || nk === "early" || nk === "late")) n.p = A.guessP(nk === "early" ? "E" : nk === "late" ? "L" : g2, td); if(nk === "late" && !n.p) n.p = 1; if(g2 === "X" && !(n.ps && n.ps.length)) n.ps = A.guessX(td); return n; }); draw(); return; }
      if(a === "xp"){ var xp = +b.getAttribute("data-p"); put(function(r){ var l = A.xps(r, td), i = l.indexOf(xp); if(i >= 0) l.splice(i, 1); else l.push(xp); r.ps = l.sort(function(x, y){ return x - y; }); }); draw(); return; }
      if(a === "p"){ put(function(r){ r.p = +b.getAttribute("data-p"); }); draw(); return; }
      if(a === "rc"){ var v = b.getAttribute("data-v"); put(function(r){ if(r.r === v) delete r.r; else r.r = v; }); draw(); return; }
      if(a === "ev"){ var v2 = b.getAttribute("data-v"); put(function(r){ r.ev = r.ev === v2 ? "" : v2; }); draw(); return; }
    });
    bg.addEventListener("input", function(e){ if(e.target.getAttribute("data-pp") === "r"){ var v = e.target.value.trim().slice(0, 40); put(function(r){ if(v) r.r = v; else delete r.r; }); } });
    bg.addEventListener("keydown", function(e){ if(e.key === "Enter" && e.target.getAttribute("data-pp") === "r") popClose(); });
    draw();
  }
  function gdAdd(no, memo){                                              // 출결·결석계 지도와 같은 자료 (tt_guide_v1.gd)
    var st = stuOf(no), td = vdS(), d = new Date(), id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), kind = S.gk || gkinds()[0];
    setGuide(function(G){ G.gd = Array.isArray(G.gd) ? G.gd : []; G.gd.push({id: id, sid: String(no), date: td, time: pad(d.getHours()) + ":" + pad(d.getMinutes()), kind: kind, how: "개별", memo: memo || "", grp: "", created: Date.now()}); });
    TT.ui.toast((st ? nm(st.name) : no + "번") + " · " + kind + " 지도" + (memo ? " (메모)" : "") + " 기록", function(){ setGuide(function(G){ G.gd = (G.gd || []).filter(function(g){ return g.id !== id; }); }); refresh(); });
    refresh();
  }
  function gdMemo(no){                                                  // 길게 누르기: 한 줄 메모와 함께 기록
    var st = stuOf(no), bg = document.createElement("div"), kind = S.gk || gkinds()[0]; bg.className = "stgPopBg"; document.body.appendChild(bg);
    bg.innerHTML = '<div class="stgPop" role="dialog" aria-modal="true" aria-label="지도 메모"><div class="hd"><div><h3>' + ic("bolt", 16) + ' ' + esc(nm(st ? st.name : "")) + "<small>" + no + '번</small></h3><div class="sub">' + esc(kind) + ' 지도 · 한 줄 메모</div></div></div>'
      + '<input type="text" data-pp="m" maxlength="120" placeholder="예: 수업 중 휴대폰 사용, 보관함에 맡김"><div class="ft"><button type="button" class="stgBtn" data-pp="x">취소</button><button type="button" class="stgBtn p" data-pp="ok">저장</button></div></div>';
    var inp = bg.querySelector("input"); inp.focus();
    function done(save){ var v = inp.value.trim(); bg.remove(); if(save) gdAdd(no, v); }
    bg.addEventListener("click", function(e){ if(e.target === bg) done(false); var b = e.target.closest("[data-pp]"); if(!b) return; done(b.getAttribute("data-pp") === "ok"); });
    inp.addEventListener("keydown", function(e){ if(e.key === "Enter") done(true); if(e.key === "Escape") done(false); });
  }
  function lgdCtx(){ var C = curState(); if(!C.b || C.V.rel === "future") return null; var cx = lessonCx(C.M, C.b); return cx ? {cx: cx} : null; }
  function lgdSave(i, memo){                                              // v2.174 수업 중 지도: 학생을 먼저 골라 두고 종류 칩 1탭 = 바로 저장 (고른 학생은 그대로 둬서 이어서 기록도 남겨요)
    var X = lgdCtx(); if(!X) return; var cx = X.cx, kind = gdKindsFor(cx)[i]; if(!kind) return;
    var picked = cx.students.filter(function(s){ return S.pick[s.no]; }); if(!picked.length){ TT.ui.toast("학생을 먼저 눌러 주세요"); return; }
    var ids = gdPutFor(cx, picked.map(function(s){ return String(s.no); }), kind, memo);
    var who = picked.length === 1 ? (nm(picked[0].name) || picked[0].no + "번") : picked.length + "명";
    TT.ui.toast(who + " · " + kind.replace("👍", "") + " 지도" + (memo ? " (메모)" : "") + " 기록", function(){ gdDelFor(cx, ids); refresh(); });
    refresh();
  }
  var lPress = null;
  document.addEventListener("pointerdown", function(e){ var b = e.target.closest && e.target.closest(HOSTSEL0 + ' [data-stg="lgd"]'); if(!b) return; S.lLong = false; clearTimeout(lPress); lPress = setTimeout(function(){ S.lLong = true; var i = +b.getAttribute("data-i"), X = lgdCtx(); if(!X || !Object.keys(S.pick).length) return; lgdMemo(gdKindsFor(X.cx)[i], function(v){ lgdSave(i, v); }); }, 550); });
  ["pointerup", "pointerleave", "pointercancel"].forEach(function(t){ document.addEventListener(t, function(){ clearTimeout(lPress); }, true); });
  function lgdMemo(kind, cb){
    var bg = document.createElement("div"); bg.className = "stgPopBg"; document.body.appendChild(bg);
    bg.innerHTML = '<div class="stgPop" role="dialog" aria-modal="true" aria-label="지도 메모"><div class="hd"><div><h3>' + ic("bolt", 16) + ' ' + esc(kind.replace("👍", "")) + ' 지도</h3><div class="sub">한 줄 메모와 함께 기록</div></div></div>'
      + '<input type="text" data-pp="m" maxlength="120" placeholder="예: 수업 중 휴대폰 사용, 보관함에 맡김"><div class="ft"><button type="button" class="stgBtn" data-pp="x">취소</button><button type="button" class="stgBtn p" data-pp="ok">저장</button></div></div>';
    var inp = bg.querySelector("input"); inp.focus();
    function done(save){ var v = inp.value.trim(); bg.remove(); if(save) cb(v); }
    bg.addEventListener("click", function(e){ if(e.target === bg) done(false); var b = e.target.closest("[data-pp]"); if(!b) return; done(b.getAttribute("data-pp") === "ok"); });
    inp.addEventListener("keydown", function(e){ if(e.key === "Enter") done(true); if(e.key === "Escape") done(false); });
  }
  var gPress = null;
  document.addEventListener("pointerdown", function(e){ var b = e.target.closest && e.target.closest(HOSTSEL0 + ' [data-stg="gd"]'); if(!b) return; S.gLong = false; clearTimeout(gPress); gPress = setTimeout(function(){ S.gLong = true; gdMemo(b.getAttribute("data-no")); }, 550); });
  ["pointerup", "pointerleave", "pointercancel"].forEach(function(t){ document.addEventListener(t, function(){ clearTimeout(gPress); }, true); });
  var HOSTSEL0 = "#sbHome";
  var aPress = null;                                                    // v2.169 휴대폰 출결 칸을 길게 누르면 그 학생 보호자 연락
  document.addEventListener("pointerdown", function(e){ var b = e.target.closest && e.target.closest(HOSTSEL0 + ' .stgM [data-stg="att"]'); if(!b) return; S.aLong = false; clearTimeout(aPress); aPress = setTimeout(function(){ S.aLong = true; if(navigator.vibrate) try{ navigator.vibrate(20); }catch(x){} if(window.TT_STAGEM) TT_STAGEM.contacts({no: b.getAttribute("data-no")}); }, 600); });
  ["pointerup", "pointerleave", "pointercancel"].forEach(function(t){ document.addEventListener(t, function(){ clearTimeout(aPress); }, true); });
  document.addEventListener("contextmenu", function(e){ if(e.target.closest && e.target.closest(HOSTSEL0 + " .stgM")) e.preventDefault(); });
  window.addEventListener("popstate", function(){ sync(); S.last = ""; window.dispatchEvent(new Event("tt-home-change")); });
  window.addEventListener("hashchange", function(){ sync(); S.last = ""; window.dispatchEvent(new Event("tt-home-change")); });

  /* ── 누르기 ── */
  function setGuide(fn){ var G = TT.store.get("tt_guide_v1", null); if(!G || typeof G !== "object") G = {v: 1, att: {}, meta: {}, settings: {}}; G.att = G.att || {}; G.meta = G.meta || {}; G.settings = G.settings || {}; fn(G); return TT.store.set("tt_guide_v1", G); }
  function refresh(){ S.last = ""; window.dispatchEvent(new Event("tt-home-change")); }
  var HOSTSEL = "#sbHome";
  document.addEventListener("click", function(e){
    var el = e.target.closest && e.target.closest(HOSTSEL + " [data-stg]"); if(!el || !on()) return;
    var k = el.getAttribute("data-stg"), V0 = view(), td = V0.vd, i = +el.getAttribute("data-i");
    var H = null; try{ H = TT_TODAY.home(); }catch(x){}
    if(k === "blk"){ var id = el.getAttribute("data-id"), C0 = curState(); if(!C0.M) return;
      if(C0.V.st === "live"){ var a = (C0.M.B[C0.M.idx] || C0.M.B[0]).id; if(id === a){ S.lock = 0; S.sel = a; } else { S.sel = id; S.lock = Date.now() + 5 * 60000; } }
      else S.sel = id;
      S.pick = {}; S.kw = []; S.last = ""; window.dispatchEvent(new Event("tt-home-change")); return; }
    if(k === "follow"){ S.lock = 0; S.sel = ""; S.last = ""; window.dispatchEvent(new Event("tt-home-change")); return; }
    if(k === "fn"){ var f = S.fns[i]; if(f) try{ f(); }catch(x){ console.warn(x); } return; }
    if(k === "miss"){ if(window.TT_SBHOME) TT_SBHOME.bmiss(i); return; }
    if(k === "bact"){ if(window.TT_SBHOME) TT_SBHOME.bact(i); return; }
    if(k === "tact"){ if(window.TT_TALK) TT_TALK.act(el.getAttribute("data-id")); return; }
    if(k === "owl"){ var ob = document.getElementById("sbBarOwl"); if(ob) ob.click(); return; }
    if(k === "done"){ var x = S.rows[i]; if(x) TT_TODAY.done(x); return; }
    if(k === "go"){ var y = S.rows[i]; if(y) TT_TODAY.act(y, el); return; }
    if(k === "add" && phoneWanted() && window.TT_MOB && TT_MOB.quickAdd){ TT_MOB.quickAdd(td, 1); return; }   // v2.172 휴대폰: 찾기 창이 없으니 ＋ 와 같은 입력 판을 그 날짜로
    if(k === "add"){ if(window.TT_FIND) TT_FIND.open("할 일: " + (V0.rel === "today" ? "" : md(td) + " ")); return; }
    if(k === "wdnext"){ S.wo++; refresh(); return; }
    if(k === "wdadd"){ TT.ui.prompt("내 책갈피 — 읽다가 좋았던 짧은 문장", "", "한두 줄만 직접 적어요 (책 이름은 다음 칸)", function(v){ v = String(v || "").trim().slice(0, 120); if(!v) return;
      TT.ui.prompt("어디서 읽었나요? (책 이름, 비워도 돼요)", "", "예: 아몬드", function(f){ var o = myData(); o.mark = o.mark || []; o.mark.push({t: v, s: String(f || "").trim().slice(0, 40)}); saveMy(o); S.wo = 0; refresh(); TT.ui.toast("책갈피에 넣었어요"); }); }); return; }
    if(k === "wddel"){ var o2 = myData(), ix = +el.getAttribute("data-i"); if(o2.mark && o2.mark[ix]){ var gone = o2.mark.splice(ix, 1)[0]; saveMy(o2); refresh(); TT.ui.toast("책갈피를 지웠어요", function(){ var o3 = myData(); o3.mark = o3.mark || []; o3.mark.splice(ix, 0, gone); saveMy(o3); refresh(); }); } return; }
    if(k === "wdcopy"){ var w0 = wordOf("hr"), bg0 = document.createElement("div"); bg0.className = "stgPopBg";
      bg0.innerHTML = '<div class="stgWdBig" role="dialog" aria-modal="true" aria-label="따라 쓰기"><p>' + esc(w0.t) + '</p>' + (w0.from ? '<small>— ' + esc(w0.from) + '</small>' : '') + '<button type="button" class="stgBtn" data-wdx="1">닫기</button></div>';
      bg0.addEventListener("click", function(ev){ if(ev.target === bg0 || ev.target.closest("[data-wdx]")) bg0.remove(); });
      document.addEventListener("keydown", function kd(ev){ if(ev.key === "Escape"){ bg0.remove(); document.removeEventListener("keydown", kd); } });
      document.body.appendChild(bg0); return; }
    if(k === "bagadd"){ var bhr = (el.getAttribute("data-w") || (curState().b && curState().b.k === "hr" ? "hr" : "end")) === "hr", bw = bhr ? "조회" : "종례";
      if(phoneWanted() && TT.ui && TT.ui.prompt){ TT.ui.prompt(bw + " 때 전할 말", "", bhr ? "예: 체육복 입고 오기" : "예: 내일 준비물 도시락", function(v){ v = String(v || "").trim(); if(v && window.TT_TODAY) TT_TODAY.addBag(v, V0.rel === "today" ? (bhr ? TT_TODAY.hrDay() : TT_TODAY.closeDay()) : td, bhr ? "hr" : "end"); }); return; }
      if(window.TT_FIND) TT_FIND.open(bw + ": " + (V0.rel === "today" ? "" : md(td) + " ")); return; }
    if(k === "prepbag"){ if(window.TT_TODAY) TT_TODAY.addBag(el.getAttribute("data-t"), TT_TODAY.closeDay(), "end"); return; }
    if(k === "bglate"){ if(window.TT_TODAY && TT_TODAY.bagLate) TT_TODAY.bagLate().forEach(function(x){ TT_TODAY.bagWhen(x.id, "both"); }); return; }
    if(k === "bgw"){ var bx = S.rows[+el.getAttribute("data-i")]; if(bx && window.TT_TODAY) TT_TODAY.bagWhen(bx.id, el.getAttribute("data-w")); return; }
    if(k === "bgb"){ var by = S.rows[+el.getAttribute("data-i")]; if(by) toBoard([by]); return; }
    if(k === "bgall"){ var bh = el.getAttribute("data-w") === "hr", bl = bagIn(S.rows, bh); if(bl.length) toBoard(bl); return; }
    if(k === "mask"){ var on0 = !maskOn(); setGuide(function(G){ G.settings.mask = on0; }); refresh(); return; }
    if(k === "am"){ S.am = el.getAttribute("data-m"); refresh(); return; }
    if(k === "att"){ if(S.aLong){ S.aLong = false; return; } attTap(el.getAttribute("data-no")); return; }
    if(k === "pcon"){ if(window.TT_STAGEM) TT_STAGEM.contacts(); return; }
    if(k === "prem"){ if(window.TT_STAGEM) TT_STAGEM.remote(); return; }
    if(k === "gk"){ S.gk = el.getAttribute("data-k"); refresh(); return; }
    if(k === "lt"){ S.lt = el.getAttribute("data-v") === "gd" ? "gd" : "rec"; refresh(); return; }
    if(k === "pclear"){ S.pick = {}; refresh(); return; }
    if(k === "pcls"){ var C5 = curState(); if(C5.b){ S.pcls = S.pcls || {}; S.pcls[C5.M.td + "|" + C5.b.id] = +el.getAttribute("data-c"); S.pick = {}; S.kw = []; S.scKey = ""; } refresh(); return; }
    if(k === "lgd"){ if(S.lLong){ S.lLong = false; return; } lgdSave(+el.getAttribute("data-i"), ""); return; }
    if(k === "gdm"){ var gno = el.getAttribute("data-no"), gl = gdToday().filter(function(g){ return String(g.sid) === String(gno); }), gl0 = gl[gl.length - 1]; S.gLong = false; if(!gl0) return;
      setGuide(function(G){ G.gd = (G.gd || []).filter(function(g){ return g.id !== gl0.id; }); });
      TT.ui.toast(gno + "번 " + String(gl0.kind).replace("👍", "") + " 지도 기록 하나를 지웠어요", function(){ setGuide(function(G){ G.gd = Array.isArray(G.gd) ? G.gd : []; G.gd.push(gl0); }); refresh(); }); refresh(); return; }
    if(k === "gd"){ if(S.gLong){ S.gLong = false; return; } gdAdd(el.getAttribute("data-no"), ""); return; }
    if(k === "clean"){ var hc = homeCls(), no0 = +el.getAttribute("data-no"); if(hc && window.TT_CLEAN){ var pp = TT_CLEAN.pending(hc.id).filter(function(q){ return q.no === no0; })[0]; if(pp){ TT_CLEAN.markDone(hc.id, pp.items.map(function(x){ return x.key; })); TT.ui.toast(no0 + "번 청소 완료", function(){ var c0 = TT_CLEAN.cfg(hc.id); pp.items.forEach(function(x){ delete c0.done[x.key]; }); TT_CLEAN.setCfg(hc.id, {done: c0.done}); refresh(); }); } } refresh(); return; }
    if(k === "attdone"){ setGuide(function(G){ var m = G.meta[td] || {}; G.meta[td] = {d: !m.d}; }); refresh(); return; }
    if(k === "neicopy"){ var L = neiLines().filter(function(x){ return !x.done; }); if(!L.length) return; var tx = neiText(L);
      try{ navigator.clipboard.writeText(tx).then(function(){ TT.ui.toast("나이스에 넣을 " + L.length + "건을 복사했어요"); }, function(){ TT.ui.toast("복사하지 못했어요"); }); }catch(x2){ TT.ui.toast("복사하지 못했어요"); } return; }
    if(k === "nei" || k === "prep" || k === "wrap"){
      var key = el.getAttribute("data-key"), f2 = k === "nei" ? "nei" : k, my = myData(); my[f2] = my[f2] || {}; if(my[f2][key]) delete my[f2][key]; else my[f2][key] = 1;
      var cut = ymd(new Date(Date.now() - 20 * 864e5)); Object.keys(my[f2]).forEach(function(q){ if(q.slice(0, 10) < cut) delete my[f2][q]; });
      saveMy(my); refresh(); return;
    }
    if(k === "stamp"){ if(TT.joy){ if(TT.joy.stamped()) TT.joy.open(); else { TT.joy.stamp(); setTimeout(refresh, 300); } } return; }
    if(k === "tomorrow"){
      var M2 = TT.store.get("tt_mytodo_v1", null), nd = ymd(nextSchool(dateOf(td))), n = 0; if(!M2 || !Array.isArray(M2.items)) return;
      var moved = []; M2.items.forEach(function(q){ if(!q.done && q.date && q.date <= td){ moved.push([q.id, q.date]); q.date = nd; n++; } });
      if(n){ TT.store.set("tt_mytodo_v1", M2); window.dispatchEvent(new CustomEvent("tt-mytodo-change", {detail: "today"}));
        TT.ui.toast("할 일 " + n + "개를 내일로 넘겼어요", function(){ var M3 = TT.store.get("tt_mytodo_v1", null); moved.forEach(function(p){ M3.items.forEach(function(q){ if(q.id === p[0]) q.date = p[1]; }); }); TT.store.set("tt_mytodo_v1", M3); window.dispatchEvent(new CustomEvent("tt-mytodo-change", {detail: "today"})); }); }
      else TT.ui.toast("넘길 할 일이 없어요"); return;
    }
    if(k === "plck" || k === "pldel" || k === "pladd"){
      var pk = el.getAttribute("data-key"), my2 = myData(); my2.pl = my2.pl || {}; var PL = my2.pl[pk] = my2.pl[pk] || [], pi = +el.getAttribute("data-i");
      if(k === "plck" && PL[pi]) PL[pi].d = !PL[pi].d;
      else if(k === "pldel" && PL[pi]){ var gone = PL.splice(pi, 1)[0]; saveMy(my2); refresh(); TT.ui.toast("'" + gone.t + "'을 지웠어요", function(){ var m3 = myData(); m3.pl = m3.pl || {}; (m3.pl[pk] = m3.pl[pk] || []).splice(pi, 0, gone); saveMy(m3); refresh(); }); return; }
      else if(k === "pladd"){ var inp = el.parentNode.querySelector("[data-stgin]"), tx = inp ? inp.value.trim() : ""; if(!tx) return; PL.push({t: tx.slice(0, 60), d: false}); }
      var cut2 = ymd(new Date(Date.now() - 20 * 864e5)); Object.keys(my2.pl).forEach(function(q){ if(q.slice(0, 10) < cut2) delete my2.pl[q]; });
      saveMy(my2); refresh(); return;
    }
    if(k === "pick"){ var pn = +el.getAttribute("data-no"); if(S.pick[pn]) delete S.pick[pn]; else S.pick[pn] = 1; S.last = ""; window.dispatchEvent(new Event("tt-home-change")); return; }
    if(k === "gr"){ S.gr = i; S.last = ""; window.dispatchEvent(new Event("tt-home-change")); return; }
    if(k === "chg"){ S.chg = S.chg ? 0 : 1; S.last = ""; window.dispatchEvent(new Event("tt-home-change")); return; }
    if(k === "sc"){ S.sc = i; S.kw = []; S.gr = 0; S.chg = 0; S.last = ""; window.dispatchEvent(new Event("tt-home-change")); return; }
    if(k === "kw"){ var w = el.getAttribute("data-w"), q2 = S.kw.indexOf(w); if(q2 >= 0) S.kw.splice(q2, 1); else S.kw.push(w); S.last = ""; window.dispatchEvent(new Event("tt-home-change")); return; }
    if(k === "save"){
      var C4 = curState(), bb = C4.b; if(!bb || C4.V.rel === "future") return;
      var cx = lessonCx(C4.M, bb), SC = scenes(), N = TT.notes; if(!cx) return; if(!cx || !SC[S.sc] || !S.kw.length) return;
      var picked = cx.students.filter(function(s){ return S.pick[s.no]; }); if(!picked.length) return;
      var text = SC[S.sc][0] + ": " + S.kw.join(", "), les = SC[S.sc][1] === "subj" && N.lessonNow ? N.lessonNow(lessonCc(C4.M, bb)) : ""; if(les) text = "[" + les + "] " + text;
      picked.forEach(function(s){ N.add({k: N.key(cx, s), n: s.name, date: td, area: SC[S.sc][1], src: "1분 기록", text: text, sc: SC[S.sc][0], kw: S.kw.slice(), chg: S.chg ? 1 : 0}); });
      TT.ui.toast(picked.length === 1 ? (nm(picked[0].name) || picked[0].no + "번") + " 기록을 저장했어요." : picked.length + "명에게 같은 기록을 저장했어요.");
      S.pick = {}; S.kw = []; S.chg = 0; S.last = ""; window.dispatchEvent(new CustomEvent("tt-notes-change")); window.dispatchEvent(new Event("tt-home-change")); return;
    }
  });
  document.addEventListener("click", function(e){                       // 날짜 이동: 맨 위 줄 ‹ › [오늘로] · 시간표 요일 머리 · 달력 [이 날로 보기]
    var el = e.target.closest && e.target.closest("[data-stgd],[data-stgday]"); if(!el || !(wanted() || phoneWanted())) return;
    if(el.hasAttribute("data-stgd")){ stepDate(+el.getAttribute("data-stgd")); return; }
    var ds = el.getAttribute("data-stgday"); if(ds){ if(offWhy(ds) && el.closest("#sbSide .stgTb")) TT.ui.toast(mdw(ds) + "은 " + offWhy(ds) + "이에요"); setDate(ds); }
  });
  document.addEventListener("keydown", function(e){
    if(e.target && e.target.hasAttribute && e.target.hasAttribute("data-stgin") && e.key === "Enter"){ var b0 = e.target.parentNode.querySelector('[data-stg="pladd"]'); if(b0) b0.click(); return; }
    if((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !on() || document.querySelector(".stgPopBg")) return;
    var t = e.target, tn = t && t.tagName; if(tn === "INPUT" || tn === "TEXTAREA" || tn === "SELECT" || (t && t.isContentEditable) || document.querySelector("dialog[open]")) return;
    stepDate(e.key === "ArrowLeft" ? -1 : 1); e.preventDefault();
  });
  window.addEventListener("resize", function(){ sync(); });
  sync();
  window.TT_STAGE = {mode: function(){ try{ var C = curState(); return C && C.b ? C.b.k : "off"; }catch(e){ return "off"; } }, on: on, wanted: wanted, phone: phoneWanted, phoneBase: phoneBase, board: board, hvTop: hvTop, render: render, sync: sync, build: build, navHTML: navHTML, setDate: setDate, viewDate: function(){ return view().vd; }, picked: function(){ var ts = ymd(new Date()); return S.dsel && S.dsel.t === ts && S.dsel.d && S.dsel.d !== ts ? S.dsel.d : ""; }, dayH: function(){ return dayH(view()); }};   // v2.202 picked: 사용자가 고른 다른 날(없으면 "")
})();
