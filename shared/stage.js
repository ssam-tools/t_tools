/* 쌤 노트 v2.138 · 시간표 무대 — 첫 화면(PC) 가운데 '하루 업무 보드' (PLAN_시간표무대.md)
   위: 오늘 시간 흐름(준비·조회·교시·종례·정리). 지금 블록은 넓게 강조색, 누르면 그 시간의 화면으로 바뀜.
   왼쪽: 쌤비 브리핑(말풍선 없이 작은 쌤비 + 평평한 글) / 오른쪽: 그 시간에 하는 업무 화면.
   자료는 모두 기존 저장소를 읽고 씁니다(새 저장소는 '나이스 넣었어요' 체크·마무리 체크뿐: tt_stage_v1).
   학생 이름은 이 기기 안에서만 · 이름 가리기(출결의 설정과 같은 값) · 교실 전자칠판(공용)에서는 쓰지 않습니다. */
(function(){
  "use strict";
  if(!window.TT || window.TT_STAGE) return;
  var R = document.documentElement, ART = window.TT_SBART, DOW = "일월화수목금토";
  var S = {sel: "", lock: 0, pick: {}, sc: 0, kw: [], cls: 0, fns: [], rows: [], last: "", am: "U", lk: "ls", ek: "es", rk: "ok", gk: ""};
  var SK = "tt_stage_v1";

  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function ymd(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function toMin(t){ var a = String(t).split(":"); return (+a[0]) * 60 + (+a[1]); }
  function hm(m){ return Math.floor(m / 60) + ":" + pad(m % 60); }
  function ic(n, s){ return ART && ART.icon ? ART.icon(n, s || 18) : ""; }
  function addDays(d, n){ var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function nextSchool(d){ d = new Date(d); do{ d.setDate(d.getDate() + 1); }while(d.getDay() === 0 || d.getDay() === 6); return d; }
  function lbl(c, code){ c = +c; return c > 100 ? Math.floor(c / 100) + "-" + (c % 100) : String(code || ""); }
  function myData(){ var o = TT.store.get(SK, null); return o && typeof o === "object" ? o : {}; }
  function saveMy(o){ TT.store.set(SK, o); }

  /* 이 화면을 쓰는 때: 쌤비 홈 · PC 넓은 화면 · 교실 기기 아님 · 예전 한눈에형을 고르지 않음 */
  function wanted(){
    return R.getAttribute("data-ui") === "ssambi" && !TT.classroom && window.innerWidth >= 1280
      && !(typeof ttIsPhone === "function" && ttIsPhone());
  }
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
  function on(){ return wanted() && !document.body.classList.contains("inmenu"); }
  function sync(){ var w = wanted(); if(!w){ var fb = document.getElementById("stgFollowBtn"); if(fb) fb.remove(); } if(w !== R.hasAttribute("data-stage")){ if(w) R.setAttribute("data-stage", "1"); else R.removeAttribute("data-stage"); }
    var b = board(); if(b !== R.hasAttribute("data-yb")){ if(b) R.setAttribute("data-yb", "1"); else R.removeAttribute("data-yb"); }
    hvTop(); }

  /* ── 오늘 시간 흐름 만들기 ── */
  function closeFor(d){
    var w = d.getDay(), o = ((TT.store.get("tt_ui_v1", null) || {}).home || {}).close || {}, D = {1: "15:10", 2: "16:05", 3: "15:10", 4: "16:05", 5: "15:10"};
    return toMin(o[w] || D[w] || "15:10");
  }
  function journalTaught(){ var J = TT.store.get("tt_journal_v1", null); return (J && J.taught) || {}; }
  function build(date, live){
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
    B.forEach(function(b, i){ b.st = !live ? "future" : i < idx ? "past" : i === idx ? (soon ? "soon" : "cur") : "future"; });
    if(live && idx >= 0 && soon) B[idx].soon = B[idx].start - m;
    if(live && idx >= 0 && !soon) B[idx].left = B[idx].end - m;
    return {B: B, idx: idx, soon: soon, m: m, date: date, td: td};
  }
  /* 쌤비 소품 (새로 만들지 않고 있는 것에서) */
  var ITEM = {pre: "coffee", hr: "paper", les: "book", free: "coffee", end: "alarm", post: "stamp", off: "night"};

  var GAP = "틈새 할 일";                                                // 공강·점심 때 오른쪽 화면 이름
  /* ── 자료 읽기 도우미 ── */
  var sceneLoad = 0;
  function scenes(){                                                    // 장면·한 일 낱말은 shared/notes.js 가 가짐 — 처음 한 번 받아 옴
    if(TT.notesUI && TT.notesUI.SCENES) return TT.notesUI.SCENES;
    if(!sceneLoad){ sceneLoad = 1; var sc = document.createElement("script"); sc.src = (TT.BASE || "./") + "shared/notes.js"; sc.onload = function(){ S.last = ""; window.dispatchEvent(new Event("tt-home-change")); }; document.head.appendChild(sc); }
    return [];
  }
  function guide(){ var G = TT.store.get("tt_guide_v1", null); return G && typeof G === "object" ? G : null; }
  function homeCls(){ try{ var h = TT.roster.home(); return h && h.students && h.students.length ? h : null; }catch(e){ return null; } }
  function clsRoster(cc){ try{ return TT.roster.classes().filter(function(x){ return +x.grade * 100 + +x.cls === +cc && x.students.length; })[0] || null; }catch(e){ return null; } }
  function maskOn(){ var G = guide(); return !!(G && G.settings && G.settings.mask); }
  function nm(n){ n = String(n || ""); return maskOn() && n ? n[0] + "○".repeat(Math.max(1, n.length - 1)) : n; }
  /* v2.146 출결 묶음 (shared/attkind.js): U 무단지각 · L 지각 · E 조퇴 · A 결석 · R 인정 */
  function kindOf(r){ return window.TT_ATT ? TT_ATT.group(r) : (!r ? "" : r.t === "L" ? (r.o ? "R" : r.k ? "L" : "U") : r.t === "E" ? "E" : (r.k === "ok" || r.k === "early") ? "R" : "A"); }
  var KN = {U: "무단지각", L: "지각", E: "조퇴", A: "결석", R: "인정"};
  function attLabel(r){ return window.TT_ATT ? TT_ATT.SHORT[TT_ATT.kind(r)] : KN[kindOf(r)]; }
  function neisOk(td){ var G = guide(), o = G && G.neis && G.neis[td]; return o && o.ok ? o.ok.map(String) : []; }
  function neisLeft(){ var T = attToday(), ok = neisOk(ymd(new Date())), h = homeCls(), by = {}; if(h) h.students.forEach(function(s){ by[String(s.no)] = 1; });
    return Object.keys(T).filter(function(no){ return by[no] && kindOf(T[no]) && ok.indexOf(no) < 0; }).length; }
  var GK0 = ["생활", "학습", "복장", "휴대폰", "교우관계", "진로", "칭찬👍", "기타"];
  function gkinds(){ var G = guide(), k = G && G.settings && G.settings.gkinds; return Array.isArray(k) && k.length ? k : GK0; }
  function gdToday(){ var G = guide(), td = ymd(new Date()); return ((G && G.gd) || []).filter(function(g){ return g.date === td; }); }
  function attToday(){ var G = guide(), td = ymd(new Date()); return (G && G.att && G.att[td]) || {}; }
  function inboxDue(){
    var o = TT.store.get("tt_inbox_v1", null), L = o && o.cache && Array.isArray(o.cache.items) ? o.cache.items.filter(function(x){ return !x.done; }) : [], td = ymd(new Date());
    return L.filter(function(x){ return x.due && x.due <= td; });
  }
  function yAbsent(){                                                   // 어제(지난 수업일) 결석 숫자
    var G = guide(), d = new Date(); do{ d.setDate(d.getDate() - 1); }while(d.getDay() === 0 || d.getDay() === 6);
    var T = (G && G.att && G.att[ymd(d)]) || {}; return Object.keys(T).filter(function(k){ return kindOf(T[k]) === "A"; }).length;
  }
  function neiLines(){                                                  // 나이스 입력 대기: 오늘 출결 기록(지각·결석·인정) — 넣었어요 체크는 이 기기에
    var h = homeCls(), T = attToday(), my = myData(), td = ymd(new Date()), by = {}, out = [];
    if(h) h.students.forEach(function(s){ by[String(s.no)] = s; });
    Object.keys(T).forEach(function(no){ var k = kindOf(T[no]); if(!k) return; var s = by[no];
      out.push({no: +no, name: s ? s.name : "", k: k, key: td + "|" + no, done: !!((my.nei || {})[td + "|" + no]) || neisOk(td).indexOf(no) >= 0}); });
    return out.sort(function(a, b){ return a.no - b.no; });
  }
  function neiText(L){ var h = homeCls(), td = new Date(); return (h ? h.name + " " : "") + (td.getMonth() + 1) + "/" + td.getDate() + " 출결\n" + L.map(function(x){ return x.no + "번 " + x.name + " " + KN[x.k]; }).join("\n"); }
  function tmrFirst(){
    var d = nextSchool(new Date()), L = TT.timetable.has() ? TT.timetable.day(d) : [];
    return {d: d, first: L[0] || null, n: L.length};
  }
  function jTaughtCount(td){ var tg = journalTaught(); return Object.keys(tg).filter(function(k){ return k.indexOf(td + "|") === 0; }).length; }
  function noteCount(td){ try{ return TT.notes.load().recs.filter(function(r){ return r.date === td; }).length; }catch(e){ return 0; } }

  /* ── 왼쪽: 쌤비 브리핑 ── */
  function act(t, o){ o = o || {}; var i = -1; if(o.fn){ S.fns.push(o.fn); i = S.fns.length - 1; }
    var c = "stgBtn" + (o.p ? " p" : ""); return o.href ? '<a class="' + c + '" href="' + esc(o.href) + '">' + esc(t) + "</a>" : '<button type="button" class="' + c + '" data-stg="fn" data-i="' + i + '">' + esc(t) + "</button>"; }
  function stepsHTML(L){
    L = L.filter(Boolean); if(!L.length) return "";
    return '<ol class="stgNo">' + L.map(function(x, i){
      var inner = '<i>' + (i + 1) + '</i><span class="tx"><b>' + esc(x.h) + "</b>" + (x.s ? "<small>" + esc(x.s) + "</small>" : "") + "</span>" + (x.tag ? '<em>' + esc(x.tag) + "</em>" : "");
      var c = "stgStep" + (x.hot ? " hot" : "");
      if(x.href) return '<li><a class="' + c + '" href="' + esc(x.href) + '">' + inner + "</a></li>";
      if(x.fn){ S.fns.push(x.fn); return '<li><button type="button" class="' + c + '" data-stg="fn" data-i="' + (S.fns.length - 1) + '">' + inner + "</button></li>"; }
      return '<li><div class="' + c + '">' + inner + "</div></li>";
    }).join("") + "</ol>";
  }
  function missHTML(B, mode){
    if(!B) return "";
    var nl = mode && /^(les|free|end|post)$/.test(mode) ? neisLeft() : 0;
    var ch = (nl ? ['<a class="chip" href="apps/tardy/?tab=neis" title="나이스 출결 미리보기·넣기">나이스 출결 ' + nl + "</a>"] : []).concat((B.miss || []).map(function(x){ return '<button type="button" class="chip" data-stg="miss" data-i="' + x[1] + '">' + esc(x[0]) + "</button>"; }));
    [B.room, B.due].forEach(function(x){ if(x) ch.push('<button type="button" class="chip" data-stg="miss" data-i="' + x[1] + '">' + esc(x[0].replace(/^[^\s가-힣A-Za-z0-9]+\s*/, "")) + "</button>"); });
    (B.ask || []).forEach(function(x){ ch.push('<button type="button" class="chip" data-stg="miss" data-i="' + x[1] + '">' + esc(x[0].replace(/^[^\s가-힣A-Za-z0-9]+\s*/, "")) + "</button>"); });
    return '<div class="stgMiss"><span class="k">놓친 것</span><span class="v">' + (ch.length ? ch.join("") : '<span class="ok">없어요 ✓</span>') + "</span></div>";
  }
  function urgentOf(H){ return H.tasks.filter(function(x){ return x.lv === "hi" && /^(오늘|지남|종례|지금|D-[01])$/.test(String(x.n)); }); }
  function tips(){ var N = window.TT_SBAR && TT_SBAR.notes ? TT_SBAR.notes() : []; return N; }
  function pickTip(kinds){ var L = tips().filter(function(x){ return kinds.indexOf(x.k) >= 0; }); return L.length ? L[Math.floor(Date.now() / 36e5) % L.length] : null; }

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
      var bag = H.tasks.filter(function(x){ return x.kind === "bag"; }), due = inboxDue(), ya = yAbsent();
      o.lab = "조회 · " + timeTxt; o.head = "아침 조례 시간이에요"; o.sub = "전달할 말과 걷을 것을 확인하고, 오른쪽에서 출결을 눌러요.";
      o.steps = [bag.length ? {h: "전달사항 " + bag.length + "개", s: bag.slice(0, 2).map(function(x){ return x.t; }).join(" · "), hot: false} : {h: "오늘 따로 전할 말은 없어요", s: "종례 바구니에 넣어 둔 말이 없어요"},
        due.length ? {h: "오늘까지 낼 제출물 " + due.length + "건", s: due.slice(0, 2).map(function(x){ return x.title; }).join(" · "), href: "apps/inbox/", hot: true} : {h: "걷을 제출물은 없어요", s: ""},
        ya ? {h: "어제 결석 " + ya + "명", s: "결석계를 받았는지 확인해요 (이름은 출결에서)", href: "apps/tardy/"} : {h: "어제 결석한 학생은 없어요", s: ""}];
      o.acts = [act("출결 화면 열기", {href: "apps/tardy/"})];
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
      o.steps = [dl ? {h: "밀린 일 " + dl + "개", s: urg.length ? "급한 일 " + urg.length + "개" : "급한 건 없어요", hot: urg.length > 0} : {h: "밀린 일이 없어요", s: ""},
        mc ? {h: "기록 안 한 수업 " + mc + "개", s: "", href: "apps/journal/", hot: true} : null,
        nx ? {h: "다음 수업 " + nx.label + " " + nx.cls + (nx.subj ? " " + nx.subj : ""), s: hm(nx.start) + " 시작"} : null,
        ml ? {h: "오늘 급식", s: ml.replace(/^[^:]*:\s*/, "").slice(0, 60)} : null];
      if(b.lunch){ var mi = o.steps.filter(function(x){ return x && x.h === "오늘 급식"; }); if(mi.length) o.steps = mi.concat(o.steps.filter(function(x){ return !(x && x.h === "오늘 급식"); })); }
      o.tip = pickTip(["tip", "info"]);
    }else if(mode === "end"){
      var tf = tmrFirst(), bg = H.tasks.filter(function(x){ return x.kind === "bag"; });
      o.lab = "종례 · " + timeTxt; o.head = "종례 때 전할 말을 확인해요";
      o.sub = "오늘을 돌아보며, 지도할 일은 오른쪽에서 바로 남겨요.";
      var cq = cleanQ();
      o.steps = [cq.length ? {h: "청소 당번 " + cq.length + "명", s: cq.slice(0, 4).map(function(q){ return q.no + "번 " + nm(q.name); }).join(" · "), hot: true} : null, bg.length ? {h: "전달사항 " + bg.length + "개", s: bg.slice(0, 2).map(function(x){ return x.t; }).join(" · ")} : {h: "전달사항이 없어요", s: ""},
        tf.first ? {h: "내일(" + DOW[tf.d.getDay()] + ") 1교시 " + lbl(tf.first.cls, tf.first.code) + (tf.first.subj ? " " + tf.first.subj : ""), s: tf.first.t + " 시작"} : null,
        {h: H.tasks.length ? "남은 일 " + H.tasks.length + "개" : "남은 일이 없어요", s: urg.length ? "오늘 꼭: " + urg[0].t : "", hot: urg.length > 0},
        (function(){ var n = gdToday().length; return {h: n ? "오늘 지도 " + n + "건" : "오늘 지도한 일 남기기", s: n ? "더 있으면 오른쪽에서 이름을 눌러요" : "오른쪽에서 이름을 누르면 바로 기록돼요"}; })()];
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
      if(!TT.timetable.has()) o.acts.push(act("시간표 넣기", {href: "apps/timetable/", p: 1}));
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
      + stepsHTML(o.steps) + tip + (sh ? '<div class="stgShort">' + sh + "</div>" : "") + (o.miss ? missHTML(B, mode) : "") + "</section>";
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
  function paneAttend(M){                                               // v2.146 조회: 출결 탭과 같은 4버튼(지각·조퇴·결석·인정) → 이름 누르면 같은 창
    var h = homeCls();
    if(!h) return head("homeroom", "우리 반 출결") + '<div class="stgEmpty"><p>학급 명렬표를 넣으면 여기서 바로 출결을 눌러요.</p>' + act("명렬표 넣기", {href: "apps/roster/", p: 1}) + "</div>";
    var T = attToday(), G = guide(), td = M.td, done = !!(G && G.meta && G.meta[td] && G.meta[td].d), n = h.students.length, c = {U: 0, L: 0, E: 0, A: 0, R: 0};
    var sts = h.students.slice().sort(function(a, b){ return a.no - b.no; });
    var tiles = sts.map(function(s){ var r = T[String(s.no)], k = kindOf(r); if(k) c[k]++;
      return '<button type="button" class="stgSt' + (k ? " s-" + k : "") + '" data-stg="att" data-no="' + s.no + '" aria-label="' + s.no + "번 " + esc(nm(s.name)) + (k ? " " + attLabel(r) : " 출석") + '"><i>' + s.no + "</i><b>" + esc(nm(s.name)) + "</b>" + (k ? "<u>" + esc(k === "U" ? "무단" : attLabel(r)) + "</u>" : "") + "</button>"; }).join("");
    var am = S.am || "U", modes = '<div class="stgMode" role="group" aria-label="출결 구분">' + ["U", "L", "E", "A", "R"].map(function(m){ return '<button type="button" class="m-' + m + '" data-stg="am" data-m="' + m + '" aria-pressed="' + (am === m) + '">' + KN[m] + "</button>"; }).join("") + "</div>";
    var tot = c.U + c.L + c.E + c.A + c.R;
    return head("homeroom", "우리 반 출결", h.name + " · " + n + "명", '<button type="button" class="stgChip' + (maskOn() ? " on" : "") + '" data-stg="mask" aria-pressed="' + maskOn() + '">이름 가리기</button>')
      + modes
      + '<div class="stgGrid' + dens(n) + '">' + tiles + "</div>"
      + '<div class="stgFoot"><span class="stgCnt">출석 <b>' + (n - tot) + "</b>" + ["L", "E", "A", "R", "U"].map(function(x){ return c[x] ? " · " + KN[x] + " <b>" + c[x] + "</b>" : ""; }).join("") + "</span>"
      + '<span class="r"><a class="stgBtn" href="apps/tardy/?tab=neis">나이스 미리보기</a>'
      + '<button type="button" class="stgBtn' + (done ? "" : " p") + '" data-stg="attdone">' + (done ? "✔ 출결 마침 (누르면 취소)" : "출결 끝났어요") + "</button></span></div>";
  }
  function paneLesson(M, b){
    var cx = b.c ? clsRoster(b.c) : null, td = M.td;
    var title = b.label + " · " + (b.cls || "") + (b.subj ? " " + b.subj : "");
    if(!b.c) return head("class", title) + '<div class="stgEmpty"><p>학급 번호가 없는 수업이라 학생 기록은 쓰지 않아요.</p></div>';
    if(!cx) return head("class", title) + '<div class="stgEmpty"><p>' + esc(b.cls) + " 명단이 명렬표에 없어요.</p>" + act("명렬표 넣기", {href: "apps/roster/", p: 1}) + "</div>";
    var SC = scenes(), N = TT.notes, sc = Math.min(S.sc, SC.length - 1), cnt = N.count();
    var sts = cx.students.slice().sort(function(a, b2){ return a.no - b2.no; });
    var tiles = sts.map(function(s){ var k = N.key(cx, s), n = cnt[k] || 0, on = !!S.pick[s.no];
      return '<button type="button" class="stgSt' + (on ? " on" : "") + '" data-stg="pick" data-no="' + s.no + '" aria-pressed="' + on + '" title="기록 ' + n + '건"><i>' + s.no + "</i><b>" + esc(nm(s.name)) + "</b>" + (n ? "<u>" + n + "</u>" : "") + "</button>"; }).join("");
    var np = Object.keys(S.pick).length;
    var rec = [];
    try{ rec = N.load().recs.filter(function(r){ return r.date === td && r.k.indexOf(cx.grade + "-" + cx.cls + "-") === 0; }).sort(function(a, b2){ return b2.at - a.at; }).slice(0, 3); }catch(e){}
    return head("class", title, cx.students.length + "명", '<button type="button" class="stgChip' + (maskOn() ? " on" : "") + '" data-stg="mask" aria-pressed="' + maskOn() + '">이름 가리기</button>')
      + '<p class="stgHint">눈에 띈 학생을 누르고, 장면과 한 일을 고르면 1분 안에 저장돼요.</p>'
      + '<div class="stgGrid' + dens(sts.length) + '">' + tiles + "</div>"
      + '<div class="stgScn" role="group" aria-label="장면">' + SC.map(function(x, i){ return '<button type="button" class="stgChip' + (i === sc ? " on" : "") + '" data-stg="sc" data-i="' + i + '" aria-pressed="' + (i === sc) + '">' + esc(x[0]) + "</button>"; }).join("") + "</div>"
      + '<div class="stgScn kw" role="group" aria-label="한 일">' + (SC[sc] ? SC[sc][2].map(function(w){ var on = S.kw.indexOf(w) >= 0; return '<button type="button" class="stgChip' + (on ? " on" : "") + '" data-stg="kw" data-w="' + esc(w) + '" aria-pressed="' + on + '">' + esc(w) + "</button>"; }).join("") : "") + "</div>"
      + '<div class="stgFoot"><span class="stgCnt">' + (np ? "<b>" + np + "</b>명 선택" : "학생을 골라 주세요") + (S.kw.length ? " · 한 일 " + S.kw.length + "개" : "") + '</span><span class="r"><button type="button" class="stgBtn p" data-stg="save"' + (np && S.kw.length ? "" : " disabled") + ">저장</button></span></div>"
      + (rec.length ? '<div class="stgRec"><span class="k">오늘 이 반 기록</span>' + rec.map(function(r){ return "<p><b>" + esc(nm(r.n) || r.k.split("-")[2] + "번") + "</b> " + esc(String(r.text).slice(0, 38)) + "</p>"; }).join("") + "</div>" : "");
  }
  function pane30(M, b, H){                                             // 공강 회수실
    var left = b.st === "cur" ? b.left : b.end - b.start, L = H.tasks.filter(function(x){ return x.kind !== "bag" || true; });
    var big = /생기부|성적|공문|보고|계획|문서|입력|출제/;
    var A = L.filter(function(x){ return x.kind !== "auto" && !big.test(x.t); }), B2 = L.filter(function(x){ return !(x.kind !== "auto" && !big.test(x.t)); });
    var h = head("clock", GAP, left + "분 남음") + '<p class="stgHint">남은 시간에 맞는 일부터 골라 끝내요. 동그라미를 누르면 사라져요.</p>';
    h += '<div class="stgGrp"><h4>10분 안에 <small>' + A.length + "</small></h4>" + (A.length ? rowsHTML(A.slice(0, 5)) : '<p class="stgNone">짧게 끝낼 일이 없어요. 쉬어도 돼요.</p>') + "</div>";
    h += '<div class="stgGrp' + (left < 30 ? " dim" : "") + '"><h4>30분 안에 <small>' + B2.length + "</small></h4>" + (B2.length ? rowsHTML(B2.slice(0, 4)) : '<p class="stgNone">30분짜리 일은 없어요.</p>') + "</div>";
    return h + '<div class="stgFoot"><span class="stgCnt">' + (H.gone ? "치운 것 " + H.gone + "개" : "") + '</span><span class="r"><button type="button" class="stgBtn" data-stg="add">＋ 할 일 적기</button></span></div>';
  }
  function paneEnd(M, H){
    var td = M.td, urg = H.tasks.filter(function(x){ return x.kind !== "bag"; }), bag = H.tasks.filter(function(x){ return x.kind === "bag"; });
    var h = head("alarm", "오늘 마감", "종례 전");
    h += cleanHTML();
    h += '<div class="stgGrp"><h4>남은 일 <small>' + urg.length + "</small></h4>" + (urg.length ? rowsHTML(urg.slice(0, 2)) : '<p class="stgNone">오늘 할 일을 모두 끝냈어요 ✓</p>') + "</div>";
    h += '<div class="stgGrp"><h4>종례 전달사항 <small>' + bag.length + "</small></h4>" + (bag.length ? rowsHTML(bag.slice(0, 2)) : "") + '<div class="stgInl"><button type="button" class="stgBtn" data-stg="bagadd">＋ 전달사항 적기</button><a class="stgBtn" href="apps/room/">교실 화면 열기</a></div></div>';
    h += gdHTML();
    return h;
  }
  function gdHTML(){                                                    // v2.146 종례: 오늘 지도 — 하루를 돌아보며 이름을 누르면 바로 기록 (출결·결석계 ⚡ 지도와 같은 자료)
    var hc = homeCls(); if(!hc) return "";
    var K = gkinds(); if(K.indexOf(S.gk) < 0) S.gk = K[0];
    var day = gdToday(), by = {}; day.forEach(function(g){ (by[g.sid] = by[g.sid] || []).push(g.kind.replace("👍", "")); });
    var sts = hc.students.slice().sort(function(a, b){ return a.no - b.no; });
    var tiles = sts.map(function(s){ var L = by[String(s.no)] || [];
      return '<button type="button" class="stgSt' + (L.length ? " g1" : "") + '" data-stg="gd" data-no="' + s.no + '" title="' + esc(L.length ? "오늘 지도: " + L.join(", ") : "누르면 " + S.gk + " 지도 기록") + '"><i>' + s.no + "</i><b>" + esc(nm(s.name)) + "</b>" + (L.length ? "<u>⚡" + (L.length > 1 ? L.length : "") + '</u><span class="gm" role="button" tabindex="0" data-stg="gdm" data-no="' + s.no + '" title="마지막 지도 기록 하나 지우기" aria-label="' + s.no + '번 마지막 지도 기록 지우기">−</span>' : "") + "</button>"; }).join("");
    return '<div class="stgGrp"><h4>오늘 지도 <small>' + day.length + '</small> <span class="stgGdH">누르면 바로 기록 · 길게 누르면 메모 · <a href="apps/tardy/?tab=guide">기록 보기</a></span></h4><div class="stgMode sm" role="group" aria-label="지도 종류">' + K.map(function(k){ return '<button type="button" class="m-g" data-stg="gk" data-k="' + esc(k) + '" aria-pressed="' + (S.gk === k) + '">' + esc(k) + "</button>"; }).join("") + "</div>"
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
    var h = head("sun", "오늘 준비", les.length + "시간");
    h += '<div class="stgGrp"><h4>수업 자료 <small>' + les.length + "</small></h4>" + (les.length ? '<ul class="stgNei">' + les.map(function(b){ var key = td + "|" + b.n, d = !!((my.prep || {})[key]);
      return '<li class="' + (d ? "done" : "") + '"><button type="button" class="ck' + (d ? " on" : "") + '" data-stg="prep" data-key="' + key + '" aria-pressed="' + d + '" aria-label="준비했어요"></button><span class="tx"><b>' + b.label + " " + esc(b.cls) + "</b> " + esc(b.subj) + '</span><em>' + (b.c ? '<a href="apps/book/?c=' + b.c + '">자료</a>' : "") + "</em></li>"; }).join("") + "</ul>" : '<p class="stgNone">오늘은 내 수업이 없어요.</p>') + "</div>";
    var L = H.tasks.slice(0, 5);
    h += '<div class="stgGrp"><h4>오늘 할 일 <small>' + H.tasks.length + "</small></h4>" + (L.length ? rowsHTML(L) : '<p class="stgNone">아직 없어요.</p>') + '<div class="stgInl"><button type="button" class="stgBtn" data-stg="add">＋ 할 일 적기</button></div></div>';
    return h;
  }
  var WRAP = ["책상·칠판 정리", "창문·전등 확인", "내일 준비물 챙기기"];
  function panePost(M, H){
    var my = myData(), td = M.td, J = TT.joy && TT.joy.on && TT.joy.on() ? TT.joy : null, tf = tmrFirst();
    var h = head("check", "퇴근 정리", "내일을 위한 마무리");
    h += '<div class="stgGrp"><h4>내일 1교시</h4><p class="stgBig">' + (tf.first ? DOW[tf.d.getDay()] + "요일 " + esc(lbl(tf.first.cls, tf.first.code)) + (tf.first.subj ? " " + esc(tf.first.subj) : "") + " · " + esc(tf.first.t) : "내일은 수업이 없어요") + "</p></div>";
    var L = H.tasks.slice(0, 3);
    h += '<div class="stgGrp"><h4>못 끝낸 일 <small>' + H.tasks.length + "</small></h4>" + (L.length ? rowsHTML(L) : '<p class="stgNone">모두 끝냈어요 ✓</p>')
      + (L.some(function(x){ return x.kind === "todo"; }) ? '<div class="stgInl"><button type="button" class="stgBtn" data-stg="tomorrow">내일로 넘기기</button></div>' : "") + "</div>";
    h += '<div class="stgGrp"><h4>마무리 체크</h4><ul class="stgNei">' + WRAP.map(function(w, i){ var key = td + "|" + i, d = !!((my.wrap || {})[key]);
      return '<li class="' + (d ? "done" : "") + '"><button type="button" class="ck' + (d ? " on" : "") + '" data-stg="wrap" data-key="' + key + '" aria-pressed="' + d + '" aria-label="' + w + '"></button><span class="tx"><b>' + w + "</b></span></li>"; }).join("") + "</ul></div>";
    if(J) h += '<div class="stgFoot"><span class="stgCnt">이번 달 도장 <b>' + J.monthStamps() + '</b>개</span><span class="r"><button type="button" class="stgBtn p" data-stg="stamp">' + (J.stamped() ? "오늘 도장 보기" : "도장 찍고 퇴근!") + "</button></span></div>";
    return h;
  }
  function paneOff(M, H){
    var L = H.tasks.slice(0, 6);
    return head("list", "오늘 할 일", H.tasks.length + "개") + (L.length ? rowsHTML(L) : '<p class="stgNone">챙길 일이 없어요. 푹 쉬세요.</p>') + '<div class="stgFoot"><span class="stgCnt"></span><span class="r"><button type="button" class="stgBtn" data-stg="add">＋ 할 일 적기</button></span></div>';
  }

  /* ── 위: 시간 흐름 ── */
  function timelineHTML(M, selId){
    return '<nav class="stgTl" aria-label="오늘 시간 흐름">' + M.B.map(function(b){
      var cur = b.st === "cur", miss = b.k === "les" && b.st === "past" && !b.taught;
      var c = "stgBk k-" + b.k + (b.lunch ? " k-lunch" : "") + " st-" + b.st + (b.id === selId ? " sel" : "") + (b.chg ? " chg" : "");
      var pct = cur && b.k !== "pre" && b.k !== "post" ? Math.max(0, Math.min(100, Math.round((1 - b.left / (b.end - b.start)) * 100))) : 0;
      var small = cur ? (b.k === "pre" || b.k === "post" ? "" : b.left + "분 남음") : b.soon != null && b.st === "soon" ? b.soon + "분 뒤" : "";
      return '<button type="button" class="' + c + '" data-stg="blk" data-id="' + b.id + '"' + (M.live ? "" : " disabled") + ' aria-pressed="' + (b.id === selId) + '"' + (cur ? ' aria-current="time"' : "") + ">"
        + (cur ? '<span class="now">지금</span>' : "") + '<b class="l">' + esc(b.label) + '</b><span class="s">' + esc(b.k === "les" ? b.cls + (cur && b.subj ? " " + b.subj : "") : b.sub) + "</span>"
        + (small ? '<span class="lf">' + esc(small) + "</span>" : "") + (cur && pct >= 0 && b.k !== "pre" && b.k !== "post" ? '<span class="bar"><i style="width:' + pct + '%"></i></span>' : "") + (miss ? '<span class="dot" title="수업 기록을 안 했어요"></span>' : "") + "</button>";
    }).join("") + "</nav>";
  }

  /* ── 전체 ── */
  function render(host, ctx){
    if(!host) return; sync();
    ctx = ctx || {}; var H = ctx.H, B = ctx.B, P = ctx.P; if(!H) return;
    S.fns = []; S.rows = [];
    var now = new Date(), live = now.getDay() >= 1 && now.getDay() <= 5, M = live ? build(now, true) : null, mode, b = null, selId = "", offDay = false;
    if(M && M.idx >= 0 && now.getHours() * 60 + now.getMinutes() < 19 * 60 + 30) M.live = true; else { M = build(live ? now : nextSchool(now), false); if(M) M.live = false; offDay = true; }
    var html;
    if(!M){ mode = "off"; offDay = true; }
    else if(offDay){ mode = "off"; }
    else{
      var auto = M.B[M.idx].id; if(S.lock && Date.now() > S.lock){ S.lock = 0; S.sel = ""; }
      selId = S.lock && S.sel && M.B.some(function(x){ return x.id === S.sel; }) ? S.sel : auto; if(selId === auto) S.sel = auto;
      b = M.B.filter(function(x){ return x.id === selId; })[0]; mode = b.k;
    }
    var ask = B && B.kind === "ask" && !offDay && /이렇게|말로/.test(B.lab || "") || (P && P.listen);
    var left = ask && B ? askHTML(B, P) : briefHTML(brief(M, b, H, B, P), mode, B);
    var work = "";
    if(mode === "hr") work = paneAttend(M);
    else if(mode === "les") work = paneLesson(M, b);
    else if(mode === "free") work = pane30(M, b, H);
    else if(mode === "end") work = paneEnd(M, H);
    else if(mode === "pre") work = panePre(M, H);
    else if(mode === "post") work = panePost(M, H);
    else work = paneOff(M, H);
    var tl = M ? timelineHTML(M, selId) : '<div class="stgNoTl"><span>시간표를 넣으면 오늘 하루 흐름이 여기에 나와요</span>' + act("시간표 넣기", {href: "apps/timetable/", p: 1}) + "</div>";
    var tlNote = M && offDay ? '<div class="stgOff"><b>' + (M.date.getMonth() + 1) + "/" + M.date.getDate() + "(" + DOW[M.date.getDay()] + ") 미리보기</b><span>다음 수업일이에요</span></div>" : "";
    var lockBar = ""; S.follow = !!(S.lock && b && !offDay);
    html = '<div class="stg" data-mode="' + mode + '">' + '<div class="stgTlW">' + tl + tlNote + lockBar + "</div>"
      + '<div class="stgMain">' + left + '<section class="stgW" aria-label="업무 화면">' + work + "</section></div></div>";
    if(S.last === html && host.firstChild){ syncTop(host); return; }
    S.last = html; var keep = host.querySelector(".stgW"), sy = keep ? keep.scrollTop : 0;
    host.innerHTML = html; var w2 = host.querySelector(".stgW"); if(w2 && sy) w2.scrollTop = sy;
    syncTop(host);
  }
  function followBtn(){                                                  // '지금 시간으로' = 맨 위 줄 찾기 창 왼쪽의 단추
    var top = document.querySelector("#sbHero .top"), srow = top && top.querySelector(".srow"), f = document.getElementById("stgFollowBtn");
    if(!S.follow || !srow){ if(f) f.remove(); return; }
    if(!f){ f = document.createElement("button"); f.type = "button"; f.id = "stgFollowBtn"; f.className = "stgFollow"; f.textContent = "지금 시간으로"; f.setAttribute("title", "지금 시간 화면으로 돌아가요");
      f.addEventListener("click", function(){ S.lock = 0; S.sel = ""; S.last = ""; window.dispatchEvent(new Event("tt-home-change")); }); }
    if(f.nextSibling !== srow) top.insertBefore(f, srow);
  }
  function syncTop(host){
    followBtn();                                                // 오른쪽 칸(시간표·달력) 윗선을 시간 흐름 윗선에 맞춤
    var t = host && host.querySelector(".stgTlW"); if(!t) return;
    var y = Math.round(t.getBoundingClientRect().top); if(y > 0 && y < 300) document.documentElement.style.setProperty("--stg-top", y + "px");
  }
  window.addEventListener("resize", function(){ var h = document.querySelector(".sbStgRoot"); if(h) syncTop(h); });

  /* ── v2.146 출결 창 (조회) · 지도 (종례) ── */
  var SUBK = {L: [["ls", "질병지각"], ["le", "기타지각"]], E: [["es", "질병조퇴"], ["ee", "기타조퇴"], ["eu", "미인정조퇴"]], R: [["ok", "인정결"], ["early", "인정조퇴"], ["late", "인정지각"]]};
  var MC = {U: "#C26A12", L: "#2A3A52", E: "#2F6F9E", A: "#B3261E", R: "#5E3B87"};
  function stuOf(no){ var h = homeCls(); return h ? h.students.filter(function(s){ return String(s.no) === String(no); })[0] : null; }
  function prevDay(td){ var d = new Date(td.replace(/-/g, "/")); do{ d.setDate(d.getDate() - 1); }while(d.getDay() === 0 || d.getDay() === 6); return ymd(d); }
  function attTap(no){
    if(!window.TT_ATT) return;
    var A = TT_ATT, td = ymd(new Date()), cur = attToday()[no], g = kindOf(cur), m = S.am || "U";
    if(g === m){ var keep = JSON.parse(JSON.stringify(cur)); setGuide(function(G){ var T = G.att[td] || {}; delete T[no]; });
      TT.ui.toast(no + "번 " + KN[m] + " 기록을 지웠어요", function(){ setGuide(function(G){ (G.att[td] = G.att[td] || {})[no] = keep; }); refresh(); }); refresh(); return; }
    var kk = m === "A" ? "sick" : m === "U" ? "Lu" : m === "L" ? S.lk : m === "E" ? S.ek : S.rk, G0 = guide(), pv = G0 && G0.att && G0.att[prevDay(td)] && G0.att[prevDay(td)][no];
    var nr = A.make(kk, pv && A.kind(pv) === kk ? pv : null);         // 어제도 같은 구분이면 사유·증빙을 이어 씀
    if(m === "L" || m === "E" || kk === "early" || kk === "late") nr.p = A.guessP(kk === "early" ? "E" : kk === "late" ? "L" : m, td);   // 지금 시각으로 교시
    setGuide(function(G){ (G.att[td] = G.att[td] || {})[no] = nr; });
    if(m === "U"){ var st0 = stuOf(no); TT.ui.toast((st0 ? nm(st0.name) : no + "번") + " 무단지각 기록 (누르면 되돌려요)", function(){ setGuide(function(G){ var T = G.att[td] || {}; delete T[no]; }); refresh(); }); refresh(); return; }   // 무단지각은 다른 클릭 없이 바로 기록
    attPop(no);
  }
  function popClose(){ var b = document.querySelector(".stgPopBg"); if(b) b.remove(); document.removeEventListener("keydown", popKey); refresh(); }
  function popKey(e){ if(e.key === "Escape") popClose(); }
  function attPop(no){
    var A = TT_ATT, td = ymd(new Date()), st = stuOf(no), bg = document.querySelector(".stgPopBg");
    if(bg) bg.remove(); bg = document.createElement("div"); bg.className = "stgPopBg"; document.body.appendChild(bg);
    document.addEventListener("keydown", popKey);
    function cur(){ return attToday()[no]; }
    function put(fn){ setGuide(function(G){ var T = G.att[td] = G.att[td] || {}; if(T[no]) T[no] = fn(T[no]) || T[no]; }); }
    function draw(){
      var r = cur(); if(!r){ popClose(); return; }
      var k = A.kind(r), g = A.group(r), d0 = new Date(), mc = MC[g], h = "";
      h += '<div class="hd"><div><h3>' + esc(nm(st ? st.name : "")) + "<small>" + no + '번</small></h3><div class="sub">' + (d0.getMonth() + 1) + "/" + d0.getDate() + "(" + DOW[d0.getDay()] + ") · " + KN[g] + ' · 나이스: ' + esc(A.NEIS[k]) + '</div></div><button type="button" class="stgBtn" data-pp="close">닫기</button></div>';
      if(SUBK[g]) h += "<label>" + KN[g] + ' 구분</label><div class="sg" style="--mc:' + mc + '">' + SUBK[g].map(function(x){ return '<button type="button" data-pp="sub" data-k="' + x[0] + '" aria-pressed="' + (k === x[0]) + '">' + x[1] + "</button>"; }).join("") + "</div>";
      var isL = g === "L" || g === "U" || k === "late", isE = g === "E" || k === "early";
      if(isL || isE){
        var ps = isE ? [1, 2, 3, 4, 5, 6, 7, 8] : k === "late" ? [1, 2, 3, 4, 5, 6, 7] : [0, 1, 2, 3, 4, 5, 6, 7];
        h += "<label>" + (isE ? "몇 교시부터 조퇴했나요?" : g === "U" ? "늦은 교시" : "몇 교시까지 지각했나요?") + " <small>" + (r.p != null ? "→ 나이스: " + esc(A.cellText(r, td)) : "") + '</small></label><div class="sg" style="--mc:' + mc + '">'
          + ps.map(function(n){ return '<button type="button" data-pp="p" data-p="' + n + '" aria-pressed="' + (r.p != null && +r.p === n) + '">' + (n === 0 ? "조회" : n === 8 ? "종례" : n) + "</button>"; }).join("") + "</div>";
      }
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
      if(a === "sub"){ var nk = b.getAttribute("data-k"), g2 = A.group(A.make(nk)); if(g2 === "L") S.lk = nk; else if(g2 === "E") S.ek = nk; else S.rk = nk;
        put(function(r){ var n = A.make(nk, r); if(n.p == null && (g2 === "L" || g2 === "E" || nk === "early" || nk === "late")) n.p = A.guessP(nk === "early" ? "E" : nk === "late" ? "L" : g2, td); if(nk === "late" && !n.p) n.p = 1; return n; }); draw(); return; }
      if(a === "p"){ put(function(r){ r.p = +b.getAttribute("data-p"); }); draw(); return; }
      if(a === "rc"){ var v = b.getAttribute("data-v"); put(function(r){ if(r.r === v) delete r.r; else r.r = v; }); draw(); return; }
      if(a === "ev"){ var v2 = b.getAttribute("data-v"); put(function(r){ r.ev = r.ev === v2 ? "" : v2; }); draw(); return; }
    });
    bg.addEventListener("input", function(e){ if(e.target.getAttribute("data-pp") === "r"){ var v = e.target.value.trim().slice(0, 40); put(function(r){ if(v) r.r = v; else delete r.r; }); } });
    bg.addEventListener("keydown", function(e){ if(e.key === "Enter" && e.target.getAttribute("data-pp") === "r") popClose(); });
    draw();
  }
  function gdAdd(no, memo){                                              // 출결·결석계 ⚡ 지도와 같은 자료 (tt_guide_v1.gd)
    var st = stuOf(no), td = ymd(new Date()), d = new Date(), id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), kind = S.gk || gkinds()[0];
    setGuide(function(G){ G.gd = Array.isArray(G.gd) ? G.gd : []; G.gd.push({id: id, sid: String(no), date: td, time: pad(d.getHours()) + ":" + pad(d.getMinutes()), kind: kind, how: "개별", memo: memo || "", grp: "", created: Date.now()}); });
    TT.ui.toast((st ? nm(st.name) : no + "번") + " · " + kind + " 지도" + (memo ? " (메모)" : "") + " 기록", function(){ setGuide(function(G){ G.gd = (G.gd || []).filter(function(g){ return g.id !== id; }); }); refresh(); });
    refresh();
  }
  function gdMemo(no){                                                  // 길게 누르기: 한 줄 메모와 함께 기록
    var st = stuOf(no), bg = document.createElement("div"), kind = S.gk || gkinds()[0]; bg.className = "stgPopBg"; document.body.appendChild(bg);
    bg.innerHTML = '<div class="stgPop" role="dialog" aria-modal="true" aria-label="지도 메모"><div class="hd"><div><h3>⚡ ' + esc(nm(st ? st.name : "")) + "<small>" + no + '번</small></h3><div class="sub">' + esc(kind) + ' 지도 · 한 줄 메모</div></div></div>'
      + '<input type="text" data-pp="m" maxlength="120" placeholder="예: 수업 중 휴대폰 사용, 보관함에 맡김"><div class="ft"><button type="button" class="stgBtn" data-pp="x">취소</button><button type="button" class="stgBtn p" data-pp="ok">저장</button></div></div>';
    var inp = bg.querySelector("input"); inp.focus();
    function done(save){ var v = inp.value.trim(); bg.remove(); if(save) gdAdd(no, v); }
    bg.addEventListener("click", function(e){ if(e.target === bg) done(false); var b = e.target.closest("[data-pp]"); if(!b) return; done(b.getAttribute("data-pp") === "ok"); });
    inp.addEventListener("keydown", function(e){ if(e.key === "Enter") done(true); if(e.key === "Escape") done(false); });
  }
  var gPress = null;
  document.addEventListener("pointerdown", function(e){ var b = e.target.closest && e.target.closest(HOSTSEL0 + ' [data-stg="gd"]'); if(!b) return; S.gLong = false; clearTimeout(gPress); gPress = setTimeout(function(){ S.gLong = true; gdMemo(b.getAttribute("data-no")); }, 550); });
  ["pointerup", "pointerleave", "pointercancel"].forEach(function(t){ document.addEventListener(t, function(){ clearTimeout(gPress); }, true); });
  var HOSTSEL0 = "#sbHome";

  /* ── 누르기 ── */
  function setGuide(fn){ var G = TT.store.get("tt_guide_v1", null); if(!G || typeof G !== "object") G = {v: 1, att: {}, meta: {}, settings: {}}; G.att = G.att || {}; G.meta = G.meta || {}; G.settings = G.settings || {}; fn(G); return TT.store.set("tt_guide_v1", G); }
  function refresh(){ S.last = ""; window.dispatchEvent(new Event("tt-home-change")); }
  var HOSTSEL = "#sbHome";
  document.addEventListener("click", function(e){
    var el = e.target.closest && e.target.closest(HOSTSEL + " [data-stg]"); if(!el || !on()) return;
    var k = el.getAttribute("data-stg"), td = ymd(new Date()), i = +el.getAttribute("data-i");
    var H = null; try{ H = TT_TODAY.home(); }catch(x){}
    if(k === "blk"){ var id = el.getAttribute("data-id"), M = build(new Date(), true); if(!M || !M.live && M.idx < 0) return; var a = M.B[M.idx] && M.B[M.idx].id; if(id === a){ S.lock = 0; S.sel = a; } else { S.sel = id; S.lock = Date.now() + 5 * 60000; } S.pick = {}; S.kw = []; S.last = ""; window.dispatchEvent(new Event("tt-home-change")); return; }
    if(k === "follow"){ S.lock = 0; S.sel = ""; S.last = ""; window.dispatchEvent(new Event("tt-home-change")); return; }
    if(k === "fn"){ var f = S.fns[i]; if(f) try{ f(); }catch(x){ console.warn(x); } return; }
    if(k === "miss"){ if(window.TT_SBHOME) TT_SBHOME.bmiss(i); return; }
    if(k === "bact"){ if(window.TT_SBHOME) TT_SBHOME.bact(i); return; }
    if(k === "tact"){ if(window.TT_TALK) TT_TALK.act(el.getAttribute("data-id")); return; }
    if(k === "owl"){ var ob = document.getElementById("sbBarOwl"); if(ob) ob.click(); return; }
    if(k === "done"){ var x = S.rows[i]; if(x) TT_TODAY.done(x); return; }
    if(k === "go"){ var y = S.rows[i]; if(y) TT_TODAY.act(y, el); return; }
    if(k === "add"){ if(window.TT_FIND) TT_FIND.open("할 일: "); return; }
    if(k === "bagadd"){ if(window.TT_FIND) TT_FIND.open("종례: "); return; }
    if(k === "mask"){ var on0 = !maskOn(); setGuide(function(G){ G.settings.mask = on0; }); refresh(); return; }
    if(k === "am"){ S.am = el.getAttribute("data-m"); refresh(); return; }
    if(k === "att"){ attTap(el.getAttribute("data-no")); return; }
    if(k === "gk"){ S.gk = el.getAttribute("data-k"); refresh(); return; }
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
      var M2 = TT.store.get("tt_mytodo_v1", null), nd = ymd(nextSchool(new Date())), n = 0; if(!M2 || !Array.isArray(M2.items)) return;
      var moved = []; M2.items.forEach(function(q){ if(!q.done && q.date && q.date <= td){ moved.push([q.id, q.date]); q.date = nd; n++; } });
      if(n){ TT.store.set("tt_mytodo_v1", M2); window.dispatchEvent(new CustomEvent("tt-mytodo-change", {detail: "today"}));
        TT.ui.toast("할 일 " + n + "개를 내일로 넘겼어요", function(){ var M3 = TT.store.get("tt_mytodo_v1", null); moved.forEach(function(p){ M3.items.forEach(function(q){ if(q.id === p[0]) q.date = p[1]; }); }); TT.store.set("tt_mytodo_v1", M3); window.dispatchEvent(new CustomEvent("tt-mytodo-change", {detail: "today"})); }); }
      else TT.ui.toast("넘길 할 일이 없어요"); return;
    }
    if(k === "pick"){ var pn = +el.getAttribute("data-no"); if(S.pick[pn]) delete S.pick[pn]; else S.pick[pn] = 1; S.last = ""; window.dispatchEvent(new Event("tt-home-change")); return; }
    if(k === "sc"){ S.sc = i; S.kw = []; S.last = ""; window.dispatchEvent(new Event("tt-home-change")); return; }
    if(k === "kw"){ var w = el.getAttribute("data-w"), q2 = S.kw.indexOf(w); if(q2 >= 0) S.kw.splice(q2, 1); else S.kw.push(w); S.last = ""; window.dispatchEvent(new Event("tt-home-change")); return; }
    if(k === "save"){
      var M4 = build(new Date(), true), bb = M4 && M4.B.filter(function(x){ return x.id === (S.lock && S.sel || (M4.B[M4.idx] || {}).id); })[0]; if(!bb || !bb.c) return;
      var cx = clsRoster(bb.c), SC = scenes(), N = TT.notes; if(!cx || !SC[S.sc] || !S.kw.length) return;
      var picked = cx.students.filter(function(s){ return S.pick[s.no]; }); if(!picked.length) return;
      var text = SC[S.sc][0] + ": " + S.kw.join(", "), les = SC[S.sc][1] === "subj" && N.lessonNow ? N.lessonNow(bb.c) : ""; if(les) text = "[" + les + "] " + text;
      picked.forEach(function(s){ N.add({k: N.key(cx, s), n: s.name, date: td, area: SC[S.sc][1], src: "1분 기록", text: text, sc: SC[S.sc][0], kw: S.kw.slice()}); });
      TT.ui.toast(picked.length === 1 ? (nm(picked[0].name) || picked[0].no + "번") + " 기록을 저장했어요." : picked.length + "명에게 같은 기록을 저장했어요.");
      S.pick = {}; S.kw = []; S.last = ""; window.dispatchEvent(new CustomEvent("tt-notes-change")); window.dispatchEvent(new Event("tt-home-change")); return;
    }
  });
  window.addEventListener("resize", function(){ sync(); });
  sync();
  window.TT_STAGE = {on: on, wanted: wanted, board: board, hvTop: hvTop, render: render, sync: sync, build: build};
})();
