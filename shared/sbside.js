/* 쌤 노트 v2.45 · 홈 오른쪽 칸 (넓은 화면 PC만) — 오늘의 흐름을 한눈에
   ① 내 시간표: [오늘 | 이번 주] · 지금 교시 강조 · 기록한 교시 ✓ · 기록 안 한 교시 '기록' · 교체된 칸 표시 · 누르면 그 수업 자료
      나이스 교체는 shared/ttneis.js 가 저절로 반영(v2.69) — 여기엔 마지막 확인 시각·[되돌리기]·[지금 확인]만
   ② 작은 달력: 학교 업무판(월간) · 학사일정 · 연간 업무 · 내 할 일 마감 · 구글 캘린더(v2.116)를 점으로 — 위쪽 칩 [전체|학교|내 일정|구글]로 층을 골라 봄 — 마우스를 올리면 그날 내용, 누르면 아래에 그날 목록
   - 학생 이름은 쓰지 않습니다. 업무판에는 날짜·공용 비밀번호만, 나이스에는 학교 코드·학년·반·날짜만 보냅니다. */
(function(){
  "use strict";
  if(!window.TT || window.TT_SBSIDE || TT.classroom) return;
  var R = document.documentElement, DOW = "일월화수목금토", side = null;
  var st = {view: "", mon: 0, pick: "", neis: null, busy: false};
  var BMK = "tt_board_month_v1";
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function ymd(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function add(d, n){ var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function toMin(t){ var a = String(t).split(":"); return (+a[0]) * 60 + (+a[1]); }
  function clsTxt(s){ var c = +s.cls; return c > 100 ? Math.floor(c / 100) + "-" + (c % 100) : String(s.code || ""); }
  function view(){ var v = st.view; if(!v){ try{ v = localStorage.getItem("sb_side_view") || ""; }catch(e){} } return v === "cls" ? "cls" : "week"; }   // v2.135 [이번 주 | 반별] ('오늘' 탭은 이번 주 안의 오늘 열로 합침)
  function isSet(){ return document.body.classList.contains("inmenu") && /^#settings$/.test(location.hash || ""); }   // v2.47 설정 화면: 내 쌤 노트 상태
  function on(){
    return R.getAttribute("data-ui") === "ssambi" && document.body.classList.contains("sbOn") && (!document.body.classList.contains("inmenu") || (isSet() && !(window.TT_SETPAGE && TT_SETPAGE.on())))
      && window.innerWidth >= 1280 && !(TT.classroom);
  }

  /* ── v2.47 설정 화면 오른쪽: ① 준비 점검(빠진 것만 눈에 띄게, 누르면 바로 그 설정) ② 안전·기기(백업 · 동기화 · 저장 공간 · 버전) ── */
  var space = null;                                                     // 이 기기 저장 공간 (한 번만 재고 기억)
  function readSpace(){
    if(space || !navigator.storage || !navigator.storage.estimate) return;
    space = {busy: 1}; navigator.storage.estimate().then(function(e){ space = {u: e.usage || 0, q: e.quota || 0}; paint(); }).catch(function(){ space = {}; });
  }
  function mb(n){ return n >= 1073741824 ? (n / 1073741824).toFixed(1) + "GB" : Math.max(1, Math.round(n / 1048576)) + "MB"; }
  function checks(){
    var s = TT.school.load() || {}, bd = TT.store.get("tt_board_v1", {}) || {}, Cal = TT.store.get("tt_calendar_v1", null);
    var rs = false; try{ rs = TT.roster.has(); }catch(e){}
    var sub = s.role === "subject";
    return [
      {ok: !!(s.name && s.teacher), t: "학교·선생님 정보", hint: "이름이 결석신고서·문자에 들어가요", act: "mSchool"},
      {ok: TT.timetable.has(), t: "내 시간표", hint: "지금 수업·기록 안 한 수업을 알려 줘요", href: "apps/timetable/"},
      sub ? null : {ok: rs, t: "학급 명렬표", hint: "출결·상담·학생 카드에 쓰여요", href: "apps/roster/"},
      {ok: !!(Cal && Cal.events && Cal.events.length), t: "학사일정", hint: "D-day·달력·남은 수업일", href: "apps/setup/"},
      {ok: !!(s.neisA && s.neisS && s.neisKey), t: "나이스 연결", hint: s.neisA && s.neisS ? "인증키를 넣으면 교체 확인이 돼요" : "급식·시간표 교체 확인", act: "mSchool"},
      {ok: !!(bd.url && bd.pw), t: "학교 업무판", hint: "월간 업무가 달력에 보여요", act: "mBoard"}
    ].filter(Boolean);
  }
  function setHTML(){
    var C = checks(), n = C.filter(function(c){ return c.ok; }).length, all = n === C.length;
    var h = '<section class="sdC sdS" aria-label="준비 점검"><div class="sdH"><b>준비 점검</b><span class="sdCnt' + (all ? " ok" : "") + '">' + n + " / " + C.length + "</span></div>"
      + '<span class="sdBar" aria-hidden="true"><i style="width:' + Math.round(n / C.length * 100) + '%"></i></span>'
      + (all ? '<p class="sdAll">🎉 모두 준비됐어요!</p>' : "")
      + '<div class="sdChk">' + C.map(function(c){
          var tag = c.href ? 'a href="' + esc(c.href) + '"' : 'button type="button" data-act="' + c.act + '"';
          return "<" + tag + ' class="ck' + (c.ok ? " ok" : "") + '" title="' + esc(c.hint) + '"><i>' + (c.ok ? "✓" : "!") + "</i><span><b>" + esc(c.t) + "</b>" + (c.ok ? "" : "<small>" + esc(c.hint) + "</small>") + "</span>" + (c.ok ? "" : "<em>넣기 ›</em>") + "</" + (c.href ? "a" : "button") + ">";
        }).join("") + "</div></section>";
    /* 안전·기기 */
    var bd = TT.backup && TT.backup.daysSince ? TT.backup.daysSince() : null, has = TT.backup && TT.backup.hasData ? TT.backup.hasData() : true;
    var bWarn = has && (bd == null || bd >= 14);
    var V = window.TT_VSTATUS || (window.Vault && Vault.status ? Vault.status() : null), vm = V ? V.mode : "";
    var vTxt = vm === "personal" ? "켜짐" + (V.last ? " · " + ago(V.last) : "") : vm === "classroom" ? "교실 기기(공용)" : "꺼짐";
    readSpace();
    h += '<section class="sdC sdV" aria-label="안전·기기"><div class="sdH"><b>안전·기기</b></div>'
      + row("<i class=tti data-ic=save></i>", "백업", bd == null ? "아직 안 했어요" : bd === 0 ? "오늘 ✓" : bd + "일 전", bWarn ? "warn" : "", bWarn ? '<button type="button" class="sm p" data-act="mBackup">지금 백업</button>' : "")
      + (window.TTAutoBk && TTAutoBk.supported ? (function(){ var A = TTAutoBk.status(); return row("<i class=tti data-ic=lib></i>", "자동 백업", A.on ? "매일 · " + A.name + (A.last ? " · " + ago(A.last) : "") : "꺼짐 · 폴더만 고르면 매일 저절로", A.on ? "" : "dim", '<button type="button" class="sm' + (A.on ? "" : " p") + '" data-abk>' + (A.on ? "폴더 바꾸기" : "켜기") + "</button>"); })() : "")
      + row("<i class=tti data-ic=cloud></i>", "기기 연결", vTxt, vm ? "" : "dim", '<button type="button" class="sm" data-act="mVault">' + (vm ? "관리" : "켜기") + "</button>")
      + row("<i class=tti data-ic=save></i>", "이 기기 저장", space && space.u != null ? mb(space.u) + " 사용" + (space.q ? " · 남은 " + mb(Math.max(0, space.q - space.u)) : "") : "재는 중…", "", "")
      + row("⌨️", "단축키", "Alt+1~6 메뉴 · / 찾기", "", '<button type="button" class="sm" data-act="mKeys">보기</button>')
      + '<button type="button" class="sdVer" data-hist title="제작 히스토리"><i class=tti data-ic=owl></i>쌤 노트 v' + esc(TT.VERSION) + ' <span>· 무엇이 바뀌었나 ›</span></button>'
      + "</section>";
    return h;
  }
  function ago(t){ var m = Math.round((Date.now() - t) / 60000); return m < 1 ? "방금" : m < 60 ? m + "분 전" : m < 1440 ? Math.round(m / 60) + "시간 전" : Math.round(m / 1440) + "일 전"; }
  function row(ic, t, v, cls, btn){ return '<div class="sdR' + (cls ? " " + cls : "") + '"><i>' + ic + "</i><span><b>" + t + "</b><small>" + esc(v) + "</small></span>" + btn + "</div>"; }

  /* ── ① 내 시간표 ── */
  function taught(){ var J = TT.store.get("tt_journal_v1", null); return (J && J.taught) || {}; }
  function dayHTML(){
    var t = TT.timetable.load(), d = new Date(), w = d.getDay(), m = d.getHours() * 60 + d.getMinutes(), td = ymd(d), tg = taught();
    if(!t) return '<p class="sdE">내 시간표를 넣으면 여기에 나와요.<br><a href="apps/timetable/">시간표 넣기</a></p>';
    var weekend = w < 1 || w > 5, day = weekend ? add(d, w === 6 ? 2 : 1) : d, S = TT.timetable.day(day), by = {};
    S.forEach(function(s){ by[s.n] = s; });
    var h = weekend ? '<div class="sdNote">월요일 시간표</div>' : "", prevEnd = 0;
    t.periods.forEach(function(p){
      var st0 = toMin(p.t), s = by[p.n];
      if(prevEnd && st0 - prevEnd >= 30) h += '<div class="sdGap"><span>점심</span>' + (!weekend && m >= prevEnd && m < st0 ? '<b>지금</b>' : "") + "</div>";
      prevEnd = st0 + 45;
      var now = !weekend && m >= st0 && m < st0 + 45, past = !weekend && m >= st0 + 45, done = s && tg[td + "|" + p.n];
      var cls = "sdP" + (now ? (nc.cur ? " now" : " nx") : "") + (past ? " past" : "") + (s ? "" : " free") + (s && s.chg ? " chg" : "");
      var miss = s && past && !done, tail = !s ? "" : now ? "<em>지금</em>" : done ? '<em class="ok">✓</em>' : miss ? '<span class="miss">기록</span>' : "<em>" + p.t + "</em>";
      var main = s ? "<b>" + esc(clsTxt(s)) + "</b><small>" + esc(s.subj || "") + (s.chg ? " · 교체" : "") + "</small>" : '<small>공강</small>';
      var href = miss ? "apps/journal/" : s && +s.cls > 100 ? "apps/book/?c=" + (+s.cls) : "";
      h += (href ? '<a class="' + cls + '" href="' + href + '" title="' + p.n + "교시 " + esc(clsTxt(s)) + (miss ? " 수업 기록하기" : " 자료 열기") + '">' : '<div class="' + cls + '">')
        + '<span class="n">' + p.n + "</span>" + '<span class="c">' + main + "</span>" + tail + (href ? "</a>" : "</div>");
    });
    return h;
  }
  function weekHTML(){
    var t = TT.timetable.load(); if(!t) return dayHTML();
    var d = new Date(), w = d.getDay(), monD = add(d, w === 0 ? 1 : w === 6 ? 2 : 1 - w), mon = ymd(monD), S = TT.timetable.week(mon), B = t.slots, td = ymd(d);
    var h = '<table class="sdW"><thead><tr><th></th>';
    for(var i = 0; i < 5; i++){ var di = add(monD, i); h += "<th" + (ymd(di) === td ? ' class="td"' : "") + ">" + DOW[i + 1] + "<small>" + di.getDate() + "</small></th>"; }
    h += "</tr></thead><tbody>";
    t.periods.forEach(function(p){
      h += "<tr><th>" + p.n + "</th>";
      for(var i = 1; i <= 5; i++){
        var k = i + "-" + p.n, s = S[k], chg = !TT.timetable.same(s, B[k]);
        h += "<td" + (ymd(add(monD, i - 1)) === td ? ' class="td' + (chg ? " chg" : "") + '"' : chg ? ' class="chg"' : "") + (chg ? ' title="이번 주만 바뀐 칸"' : "") + ">" + (s ? esc(clsTxt(s)) : "") + "</td>";
      }
      h += "</tr>";
    });
    return h + "</tbody></table>";
  }

  /* v2.135 반별 시간표: 전체 선생님 시간표(tt_alltt_v1)를 반 기준으로 뒤집어 보여 줌 (이 기기 안에서만 계산 · 새 입력 없음) */
  function allTT(){ var A = TT.store.get("tt_alltt_v1", null); return A && Array.isArray(A.teachers) && Array.isArray(A.periods) && A.teachers.length ? A : null; }
  function clsLabel(c){ return Math.floor(c / 100) + "-" + (c % 100); }
  function clsList(A){ var m = {}; A.teachers.forEach(function(t){ Object.keys(t.slots || {}).forEach(function(k){ var x = t.slots[k]; if(x && +x.cls > 100) m[+x.cls] = 1; }); }); return Object.keys(m).map(Number).sort(function(a, b){ return a - b; }); }
  function myClasses(){ var T = TT.timetable.load(), m = {}; if(T) Object.keys(T.slots || {}).forEach(function(k){ var x = T.slots[k]; if(x && +x.cls > 100) m[+x.cls] = 1; }); return Object.keys(m).map(Number).sort(function(a, b){ return a - b; }); }
  function homeCls(){ try{ var h = TT.roster.home(); return h && +h.grade > 0 && +h.cls > 0 ? +h.grade * 100 + +h.cls : 0; }catch(e){ return 0; } }
  function pickCls(L){
    var c = st.cls || 0; if(!c){ try{ c = +localStorage.getItem("sb_side_cls") || 0; }catch(e){} }
    if(L.indexOf(c) < 0){ var my = myClasses().filter(function(x){ return L.indexOf(x) >= 0; }); c = (homeCls() && L.indexOf(homeCls()) >= 0 ? homeCls() : my[0]) || L[0] || 0; }
    return c;
  }
  function clsData(want){                                                // PC 칸·휴대폰 판이 같이 씀
    var A = allTT(); if(!A) return {none: "no-tt"};
    var L = clsList(A); if(!L.length) return {none: "no-cls"};
    if(want) st.cls = +want;
    var c = pickCls(L), my = myClasses().filter(function(x){ return L.indexOf(x) >= 0; }), hr = homeCls();
    var d = vwDate(), w = d.getDay(), monD = add(d, w === 0 ? 1 : w === 6 ? 2 : 1 - w), mon = ymd(monD);
    var me = (TT.school.load() || {}).teacher || "", out = {};
    A.teachers.forEach(function(t){ Object.keys(t.slots || {}).forEach(function(k){ var x = t.slots[k]; if(x && +x.cls === c) out[k] = {s: String(x.subj || t.subj || "").slice(0, 8), t: String(t.name || ""), me: !!me && t.name === me}; }); });
    var W = TT.timetable.has() ? TT.timetable.week(mon) : null;                       // 내 수업은 이번 주 교체를 반영
    if(W){ Object.keys(out).forEach(function(k){ if(out[k].me) delete out[k]; }); Object.keys(W).forEach(function(k){ var x = W[k]; if(x && +x.cls === c) out[k] = {s: String(x.subj || "").slice(0, 8), t: me, me: true}; }); }
    return {L: L, c: c, my: my, hr: hr, out: out, periods: A.periods, monD: monD, label: clsLabel};
  }
  function clsWeekHTML(){
    var D = clsData();
    if(D.none === "no-tt") return '<p class="sdE">전체 선생님 시간표를 넣으면 반별로 볼 수 있어요.<br><a href="apps/setup/">학기초 세팅에서 컴시간 엑셀 넣기</a></p>';
    if(D.none) return '<p class="sdE">시간표에 반 번호(예: 304)가 들어 있어야 해요.</p>';
    var L = D.L, c = D.c, my = D.my, hr = D.hr, out = D.out, monD = D.monD, td = ymd(new Date()), A = {periods: D.periods};
    var chips = (hr && L.indexOf(hr) >= 0 ? [hr] : []).concat(my.filter(function(x){ return x !== hr; })).slice(0, 8);
    var h = '<div class="clsBar"><label class="clsPick"><span>반</span><select data-cls aria-label="반 고르기">' + L.map(function(x){ return '<option value="' + x + '"' + (x === c ? " selected" : "") + ">" + clsLabel(x) + "</option>"; }).join("") + "</select></label>"
      + (chips.length ? '<span class="clsChips" role="group" aria-label="내 반">' + chips.map(function(x){ return '<button type="button" data-clsv="' + x + '" aria-pressed="' + (x === c) + '">' + clsLabel(x) + (x === hr ? " 담임" : "") + "</button>"; }).join("") + "</span>" : "") + "</div>";
    h += '<table class="sdW cls"><thead><tr><th></th>';
    for(var i = 0; i < 5; i++){ var di = add(monD, i); h += "<th" + (ymd(di) === td ? ' class="td"' : "") + ">" + DOW[i + 1] + "<small>" + di.getDate() + "</small></th>"; }
    h += "</tr></thead><tbody>";
    A.periods.forEach(function(p){
      h += "<tr><th>" + p.n + "</th>";
      for(var j = 1; j <= 5; j++){ var x = out[j + "-" + p.n], tdc = ymd(add(monD, j - 1)) === td;
        h += "<td" + (tdc || (x && x.me) ? ' class="' + (tdc ? "td " : "") + (x && x.me ? "me" : "") + '"' : "") + ">" + (x ? esc(x.s) + "<small>" + esc(x.t) + "</small>" : "") + "</td>"; }
      h += "</tr>";
    });
    return h + "</tbody></table>";
  }

  /* 나이스 학급 시간표로 이번 주 교체 찾기 (중학교 misTimetable) — 바꾸기 전에 바뀐 곳을 보여 줌 */
  /* v2.69 이제 나이스 확인·반영은 shared/ttneis.js 가 저절로 합니다. 단추는 '지금 다시 확인'만 */
  function neisCheck(){
    var s = TT.school.load() || {}, t = TT.timetable.load();
    if(window.TTNeis && t && s.neisA && s.neisS && s.neisKey){
      st.busy = true; st.neis = {msg: "나이스에서 이번 주·다음 주 시간표를 읽는 중…"}; paint();
      TTNeis.run({force: true}).then(function(r){ st.neis = {msg: r.ok ? "✓ " + r.msg : r.msg, ok: r.ok && !r.n}; }).then(function(){ st.busy = false; paint(); });
      return;
    }
    if(!t){ location.href = "apps/timetable/"; return; }
    if(!s.neisA || !s.neisS){ st.neis = {msg: "먼저 나이스에서 우리 학교를 한 번 찾아 연결해 주세요.", school: 1}; paint(); return; }
    if(!s.neisKey){ st.neis = {msg: "나이스 인증키를 넣으면 시간표를 읽을 수 있어요.", key: 1}; paint(); return; }   // v2.46 인증키를 여기서 바로 넣기
    var d = new Date(), w = d.getDay(), monD = add(d, w === 0 ? 1 : w === 6 ? 2 : 1 - w), mon = ymd(monD), base = t.slots, my = {};
    Object.keys(base).forEach(function(k){ var x = base[k]; if(x && +x.cls > 100) my[+x.cls] = my[+x.cls] || x.subj || s.subject || ""; });
    var C = Object.keys(my); if(!C.length){ st.neis = {msg: "시간표에 반(예: 304)이 들어 있어야 확인할 수 있어요."}; paint(); return; }
    var ay = monD.getMonth() >= 2 ? monD.getFullYear() : monD.getFullYear() - 1, sem = monD.getMonth() >= 2 && monD.getMonth() <= 7 ? 1 : 2;
    var f = ymd(monD).replace(/-/g, ""), to = ymd(add(monD, 4)).replace(/-/g, "");
    function norm(x){ return String(x || "").replace(/[\s·*]/g, ""); }
    function match(a, b){ a = norm(a); b = norm(b); return !!a && !!b && (a.indexOf(b) === 0 || b.indexOf(a) === 0); }
    st.busy = true; st.neis = {msg: "나이스에서 " + C.length + "개 반 시간표를 읽는 중…"}; paint();
    Promise.all(C.map(function(c){
      var q = {Type: "json", KEY: s.neisKey, pIndex: 1, pSize: 100, ATPT_OFCDC_SC_CODE: s.neisA, SD_SCHUL_CODE: s.neisS, AY: ay, SEM: sem, TI_FROM_YMD: f, TI_TO_YMD: to, GRADE: Math.floor(c / 100), CLASS_NM: c % 100};
      var url = "https://open.neis.go.kr/hub/misTimetable?" + Object.keys(q).map(function(k){ return k + "=" + encodeURIComponent(q[k]); }).join("&");
      return fetch(url, {credentials: "omit", cache: "no-store"}).then(function(r){ return r.json(); }).then(function(j){
        var A = j && j.misTimetable, rows = A && A[1] && A[1].row ? A[1].row : [];
        return {c: +c, rows: rows};
      });
    })).then(function(res){
      var got = {}, found = {};                                         // got[요일] = 그날 나이스 자료가 있음
      res.forEach(function(r){ r.rows.forEach(function(x){
        var y = String(x.ALL_TI_YMD || ""); if(y.length !== 8) return;
        var dt = new Date(+y.slice(0, 4), +y.slice(4, 6) - 1, +y.slice(6, 8)), wd = dt.getDay(); if(wd < 1 || wd > 5) return;
        got[wd] = 1; if(match(x.ITRT_CNTNT, my[r.c])) found[wd + "-" + (+x.PERIO)] = r.c;
      }); });
      if(!Object.keys(got).length){ st.neis = {msg: "나이스에 이번 주 시간표가 아직 없어요. 학교에서 입력한 뒤 다시 확인해 주세요."}; return; }
      var cur = TT.timetable.week(mon), next = {}, diff = [];
      Object.keys(cur).forEach(function(k){ next[k] = cur[k]; });
      t.periods.forEach(function(p){ for(var i = 1; i <= 5; i++){
        if(!got[i]) continue;                                           // 나이스에 없는 날은 그대로 둠
        var k = i + "-" + p.n, c = found[k], was = cur[k];
        var want = c ? (was && +was.cls === c ? was : {code: String(c), cls: c, subj: my[c]}) : null;
        if(!TT.timetable.same(want, was)){ diff.push(DOW[i] + " " + p.n + "교시: " + (was ? clsTxt(was) : "공강") + " → " + (want ? clsTxt(want) : "공강")); }
        if(want) next[k] = want; else delete next[k];
      } });
      st.neis = diff.length ? {msg: "이번 주 바뀐 곳 " + diff.length + "개", list: diff, apply: function(){ TT.timetable.setWeek(mon, next); TT.ui.toast("이번 주 시간표에 반영했어요"); window.dispatchEvent(new Event("tt-home-change")); }}
        : {msg: "✓ 나이스 시간표와 같아요.", ok: 1};
    }).catch(function(){ st.neis = {msg: "나이스에 연결하지 못했어요. 잠시 뒤 다시 해 주세요."}; })
      .then(function(){ st.busy = false; paint(); });
  }

  /* ── ② 작은 달력 ── */
  function mine(){                                                      // 이 기기 자료 (업무판으로 보내지 않음)
    var out = [];
    var Mt = TT.store.get("tt_mytodo_v1", null); if(Mt && Array.isArray(Mt.items)) Mt.items.forEach(function(x){ if(x.date && !x.done) out.push({d: x.date, t: x.text, k: "me", todo: x.id, note: x.note || ""}); });
    /* v2.61 학사일정은 공통 정리(TT.cal): 같은 날 중복 없이 · 이어지는 일정은 rg(기간)로 묶어 목록에서 한 줄 */
    TT.cal.days().forEach(function(e){ out.push({d: e.d, t: e.t, k: e.k === "off" || /방학|휴업|공휴|재량|개교기념/.test(e.t) ? "off" : "sch", rg: e.from !== e.to ? {d: e.from, to: e.to} : null, dim: TT.cal.other(e.t)}); });
    var Yr = TT.store.get("tt_year_v1", null), t0 = new Date(), ay = t0.getMonth() >= 2 ? t0.getFullYear() : t0.getFullYear() - 1;
    if(Yr && Array.isArray(Yr.items)) Yr.items.forEach(function(it){ if(!it.d || (Yr.done || {})[ay + "|" + it.id]) return; var y = it.m <= 2 ? ay + 1 : ay; out.push({d: y + "-" + pad(it.m) + "-" + pad(it.d), t: it.title, k: "me", year: ay + "|" + it.id}); });
    /* v2.116 (PLAN_일정층) 📅 구글 층: 이 기기에서만 읽음 · 내 일정과 같은 날 같은 제목이면 한 줄만 */
    if(window.TTLayers && TTLayers.hasGoogle()){
      var have = {}; out.forEach(function(x){ have[x.d + "|" + String(x.t).replace(/\s/g, "")] = 1; });
      TTLayers.googleItems().forEach(function(g){ if(!have[g.d + "|" + String(g.t).replace(/\s/g, "")]) out.push(g); });
    }
    return out;
  }
  function lyShow(x){ return !window.TTLayers || TTLayers.show(x.k); }                     // v2.116 고른 층만
  function boardCfg(){ var c = TT.store.get("tt_board_v1", {}) || {}; return c.url && c.pw && !c.hidden ? c : null; }
  function monthKey(D){ return D.getFullYear() + "-" + pad(D.getMonth() + 1); }
  function boardItems(D){
    var c = boardCfg(), mk = monthKey(D), C = TT.store.get(BMK, null) || {};
    var hit = c && C.url === c.url && C.m && C.m[mk];
    if(c && (!hit || Date.now() - hit.at > 30 * 60000) && !boardItems.busy[mk]){
      boardItems.busy[mk] = 1;
      var a = new Date(D.getFullYear(), D.getMonth(), 1), b = new Date(D.getFullYear(), D.getMonth() + 1, 0);
      fetch(c.url, {method: "POST", redirect: "follow", credentials: "omit", cache: "no-store", headers: {"Content-Type": "text/plain;charset=utf-8"},
        body: JSON.stringify({action: "week", pw: c.pw, from: ymd(a), to: ymd(b)})})
        .then(function(r){ return r.text(); }).then(function(tx){
          var j = JSON.parse(tx); if(!j || !j.ok) throw 0;
          var C2 = TT.store.get(BMK, null) || {}; if(C2.url !== c.url) C2 = {url: c.url, m: {}};
          C2.m = C2.m || {}; C2.m[mk] = {at: Date.now(), items: (j.items || []).filter(function(x){ return x.date; }).map(function(x){ return {d: x.date, t: x.text || "", dept: x.dept || "", type: x.type || "item", imp: x.important === "1"}; })};
          Object.keys(C2.m).sort().slice(0, -3).forEach(function(k){ delete C2.m[k]; });   // 석 달 치만
          TT.store.set(BMK, C2); paint(); try{ window.dispatchEvent(new Event("tt-board")); }catch(e){}   // v2.59 휴대폰 찾기도 다시 그림
        }).catch(function(){}).then(function(){ boardItems.busy[mk] = 0; });
    }
    return hit ? hit.items.map(function(x){ return {d: x.d, t: (x.dept ? "[" + String(x.dept).replace(/(부|실)$/, "") + "] " : "") + x.t, k: x.type === "day" ? (x.imp ? "off" : "sch") : "bd", imp: x.imp}; }) : [];
  }
  boardItems.busy = {};
  /* v2.90 (PLAN_덜어내기) 달력 아래 목록: 동그라미로 치우기 · ★ 중요 · 중요도 3단계 */
  function keyOf(x){ return x.todo ? "todo|" + x.todo : TT_FOCUS.evKey(x.rg ? x.rg.d : x.d, x.t); }
  function dueAgain(x){ return x.imp || /마감|제출|시험|고사|평가/.test(x.t); }
  function isGone(x){ return !x.todo && !x.year && TT_FOCUS.hidden(keyOf(x), {d: x.rg ? x.rg.d : x.d, again: dueAgain(x)}); }
  var shown = [], gone = [];
  function lvOf(x){ return TT_FOCUS.level({d: x.rg && x.rg.d <= ymd(new Date()) && x.rg.to >= ymd(new Date()) ? ymd(new Date()) : x.d, t: x.t, imp: x.imp, dim: x.dim, star: TT_FOCUS.starred(keyOf(x))}); }
  function liHTML(x, noDate){
    var dt = x.rg ? TT.cal.when(x.rg, {dow: false}) : x.d.slice(5).replace(/^0/, "").replace("-", "/").replace("/0", "/"), g = isGone(x), on = TT_FOCUS.starred(keyOf(x)), i = shown.push(x) - 1;
    var left = TT_FOCUS.diff(x.d, ymd(new Date())), sp = (x.k === "bd" || x.k === "sch" || x.k === "off") && window.TT && TT.cal && TT.cal.dsplit ? TT.cal.dsplit(x.t) : {dp: "", t: x.t};   // v2.133 부서는 뒤 약칭 칩
    return '<div class="li fc k-' + x.k + " lv-" + (g ? "ref" : lvOf(x)) + (x.dim ? " dim" : "") + (g ? " gone" : "") + '" title="' + esc(x.t + (x.rg ? " · " + TT.cal.when(x.rg) : "") + (x.dim ? " · 다른 학년" : "")) + '">'
      + (g ? '<button type="button" class="fcMore" data-fback="' + i + '">되살리기</button>' : '<button type="button" class="fcCk" data-fdone="' + i + '" aria-label="' + esc(x.t) + (x.todo || x.year ? " 끝냈어요" : " 치우기") + '" title="' + (x.todo || x.year ? "끝냈어요" : "치우기 (원본은 그대로)") + '"></button>')
      + (noDate ? "" : '<span class="dt0">' + (left === 0 ? "오늘" : dt) + "</span>")
      + '<span class="tx">' + esc(sp.t) + (noDate && x.rg ? ' <em class="rg">' + TT.cal.when(x.rg, {dow: false}) + "</em>" : "") + (x.note ? ' <em class="rg">준비물 ' + esc(x.note) + "</em>" : "") + (sp.dp ? '<em class="dpc">' + esc(sp.dp) + "</em>" : "") + "</span>"
      + (g || x.k === "gg" || !window.TTLayers || TTLayers.room() ? "" : '<button type="button" class="fcGa" data-gadd="' + i + '" title="구글 캘린더에 추가" aria-label="' + esc(x.t) + ' 구글 캘린더에 추가">' + TTLayers.ic("calendar", 13) + "</button>")
      + (g || !x.todo || !window.TTQEvent ? "" : '<button type="button" class="fcGa" data-qcp="' + esc(x.todo) + '" title="다른 날로 복사 · 반복" aria-label="' + esc(x.t) + ' 복사·반복">⧉</button>')
      + (g ? "" : '<button type="button" class="fcSt' + (on ? " on" : "") + '" data-fstar="' + i + '" aria-pressed="' + on + '" title="중요 표시">★</button>') + "</div>";
  }
  function finish(x){
    if(x.todo){ var M = TT.store.get("tt_mytodo_v1", null); if(!M) return;
      var set = function(v){ var m = TT.store.get("tt_mytodo_v1", null); m.items.forEach(function(y){ if(y.id === x.todo){ y.done = v; y.doneAt = v ? Date.now() : 0; } }); TT.store.set("tt_mytodo_v1", m); window.dispatchEvent(new CustomEvent("tt-mytodo-change", {detail: "today"})); };
      set(true); TT.ui.toast("끝냈습니다 ✔", function(){ set(false); }); }
    else if(x.year){
      var sy = function(v){ var Y = TT.store.get("tt_year_v1", null); if(!Y) return; Y.done = Y.done || {}; if(v) Y.done[x.year] = 1; else delete Y.done[x.year]; TT.store.set("tt_year_v1", Y); window.dispatchEvent(new Event("tt-home-change")); };
      sy(true); TT.ui.toast("연간 업무에서도 완료했어요 ✔", function(){ sy(false); }); }
    else TT_FOCUS.hide(keyOf(x), {d: x.rg ? x.rg.d : x.d});
  }
  TT_FOCUS.provide(function(){
    var t = new Date(), td = ymd(t), L = mine().concat(boardItems(new Date(t.getFullYear(), t.getMonth(), 1)), boardItems(new Date(t.getFullYear(), t.getMonth() + 1, 1))).filter(lyShow);
    return L.filter(function(x){ return (x.rg ? x.rg.to : x.d) >= td && isGone(x); }).map(function(x){ return {key: keyOf(x), label: x.t, sub: x.rg ? TT.cal.when(x.rg, {dow: false}) : TT.cal.when({d: x.d, to: x.d}, {dow: false})}; });
  });
  /* v2.123 (PLAN_빠른일정) 달력 아래 빠른 입력줄: 문장 + 시간(선택) + 층 칩. 고른 날(없으면 오늘, 문장에 날짜 말이 있으면 그 날) */
  var qa = {v: "", tm: "", rp: "", f: false};
  function qaOn(){ return window.TTQEvent && !TT.classroom && !(window.TTLayers && TTLayers.room()); }
  function qaForm(){ return qaOn() ? TTQEvent.formHTML({v: qa.v, tm: qa.tm, rp: qa.rp, date: st.pick || qDay()}) : ""; }
  function qDay(){ return ybOn() && window.TT_STAGE && TT_STAGE.picked && TT_STAGE.picked() || ymd(new Date()); }   // v2.202 보고 있는 날에 일정 넣기
  function qaPrev(){ var p = side && side.querySelector(".qaP"); if(p) p.textContent = qa.v ? TTQEvent.preview(qa.v, {date: st.pick || qDay(), time: qa.tm, rep: qa.rp}) : ""; }
  function fullOn(){ return R.getAttribute("data-hv") === "full"; }
  /* v2.136 한눈에형 달력: 날짜 밑에 내 일정 제목 (최대 3개 + N개 더) — 학교·휴일·구글은 점으로만 */
  function dtl(X){
    var me = X.filter(function(x){ return x.k === "me"; }), rest = X.length - Math.min(me.length, 3);
    if(!me.length) return "";
    return '<span class="dtl">' + me.slice(0, 3).map(function(x){ return "<i>" + esc(String(x.t || "").replace(/^\d{1,2}:\d{2}\s*/, "")) + "</i>"; }).join("") + (rest > 0 ? "<em>+" + rest + "</em>" : "") + "</span>";
  }
  function calHTML(){
    var full = fullOn();
    var t = new Date(), D = new Date(t.getFullYear(), t.getMonth() + st.mon, 1), td = ymd(t), L = mine().concat(boardItems(D)).filter(lyShow), by = {};
    L.forEach(function(x){ (by[x.d] = by[x.d] || []).push(x); });
    shown = [];
    var h = (window.TTLayers ? TTLayers.chipsHTML() : "") + '<div class="sdCh"><button type="button" data-cm="-1" aria-label="이전 달">‹</button><b>' + (D.getFullYear() !== t.getFullYear() ? D.getFullYear() + "년 " : "") + (D.getMonth() + 1) + '월</b><button type="button" data-cm="1" aria-label="다음 달">›</button>'
      + (st.mon ? '<button type="button" class="tdb" data-cm="0">오늘</button>' : "") + "</div>";
    h += '<div class="sdG">' + "일월화수목금토".split("").map(function(x, i){ return '<span class="hd' + (i === 0 ? " su" : i === 6 ? " sa" : "") + '">' + x + "</span>"; }).join("");
    for(var i = 0; i < D.getDay(); i++) h += "<span></span>";
    var last = new Date(D.getFullYear(), D.getMonth() + 1, 0).getDate();
    for(var dd = 1; dd <= last; dd++){
      var k = D.getFullYear() + "-" + pad(D.getMonth() + 1) + "-" + pad(dd), X = by[k] || [], wd = new Date(D.getFullYear(), D.getMonth(), dd).getDay();
      X = X.filter(function(x){ return !isGone(x); });
      var kinds = {}; X.forEach(function(x){ kinds[x.k] = 1; });
      var tip = X.length ? (D.getMonth() + 1) + "/" + dd + " (" + DOW[wd] + ")\n" + X.slice(0, 6).map(function(x){ return "· " + x.t; }).join("\n") + (X.length > 6 ? "\n… " + (X.length - 6) + "개 더" : "") : "";
      h += '<button type="button" class="d' + (k === td ? " td" : "") + (k === st.pick ? " pk" : "") + (k < td ? " past" : "") + (kinds.off || wd === 0 ? " off" : wd === 6 ? " sa" : "") + '" data-day="' + k + '"' + (tip ? ' title="' + esc(tip) + '"' : "") + ">" + '<span class="dn">' + dd + "</span>"
        + (full ? dtl(X) : "") + '<span class="dots">' + ["off", "sch", "bd", "me", "gg"].filter(function(q){ return kinds[q]; }).map(function(q){ return '<span class="dt k-' + q + '"></span>'; }).join("") + "</span></button>";
    }
    h += "</div>";
    /* 아래: 고른 날 → 그날 목록, 아니면 다가오는 일 (내 일·학사 먼저, 업무판은 그다음) */
    var lst, head;
    if(st.pick){ var pd = new Date(+st.pick.slice(0, 4), +st.pick.slice(5, 7) - 1, +st.pick.slice(8, 10)); head = (pd.getMonth() + 1) + "/" + pd.getDate() + " (" + DOW[pd.getDay()] + ")"; lst = (by[st.pick] || []).slice(); }
    else{
      var mk0 = monthKey(D), from = st.mon > 0 ? mk0 + "-01" : td;              // v2.46 보고 있는 달의 남은 일만 (이번 달이면 오늘부터)
      head = st.mon < 0 ? (D.getMonth() + 1) + "월 일정" : (st.mon ? (D.getMonth() + 1) + "월 할 일" : "이번 달 남은 일"); var rank = {me: 0, gg: 0, off: 1, sch: 1, bd: 2};
      lst = L.filter(function(x){ return String(x.d).slice(0, 7) === mk0 && (st.mon < 0 || x.d >= from); }).sort(function(a, b){ return a.d < b.d ? -1 : a.d > b.d ? 1 : rank[a.k] - rank[b.k]; });
      var seen = {}; lst = lst.filter(function(x){ var q = x.rg ? x.rg.d + "~" + x.t : x.d + x.t; if(seen[q]) return false; seen[q] = 1; return true; });
      gone = lst.filter(isGone); lst = lst.filter(function(x){ return !isGone(x); });
    }
    var total = lst.length;
    if(!st.pick && !st.all && total > 5){                               // 급한 것·★ 먼저 5줄, 날짜 차례로 보여 줌
      var W = {now: 0, soon: 1, "": 2, ref: 3};
      var keep = lst.map(function(x, i){ return [W[lvOf(x)], i]; }).sort(function(a, b){ return a[0] - b[0] || a[1] - b[1]; }).slice(0, 5).map(function(p){ return p[1]; });
      lst = lst.filter(function(x, i){ return keep.indexOf(i) >= 0; });
    }
    h += '<div class="sdL"><div class="lh"><span>' + esc(head) + (total ? ' <em class="ct">' + total + "</em>" : "") + "</span>" + (st.pick ? '<button type="button" data-day="">✕</button>' : "") + "</div>"
      + qaForm()
      + (lst.length ? lst.map(function(x){ return liHTML(x, !!st.pick); }).join("") : '<div class="li none">' + (st.pick ? "일정이 없어요" : gone.length ? "깔끔해요! 🦉" : "남은 일정이 없어요") + "</div>")
      + (!st.pick && total > 5 ? '<button type="button" class="fcMore" data-fall>' + (st.all ? "접기" : "+ " + (total - 5) + "개 더 보기") + "</button>" : "")
      + (!st.pick && gone.length ? '<button type="button" class="fcMore" data-fgone><i class=tti data-ic=broom></i>치운 것 ' + gone.length + "</button>" : "")
      + "</div>"
      + (boardCfg() ? "" : '<div class="sdHint">학교 업무판을 연결하면 월간 업무도 여기에 보여요 · 설정 → 시작 세팅 → 학교 연결</div>');
    return h;
  }

  /* v2.46 나이스 인증키 저장 (이 기기 · 학교·선생님 설정과 같은 자리 tt_school_v1.neisKey) → 바로 교체 확인 */
  function saveKey(){
    var i = side && side.querySelector("#sdKey"), v = i ? i.value.replace(/\s+/g, "") : "";
    if(!/^[0-9a-zA-Z]{16,40}$/.test(v)){ TT.ui.toast("인증키를 확인해 주세요 (영문·숫자 32자 정도)"); if(i) i.focus(); return; }
    TT.school.save({neisKey: v}); try{ var o = JSON.parse(localStorage.getItem("snmeal_v1") || "{}"); o.w = {}; localStorage.setItem("snmeal_v1", JSON.stringify(o)); }catch(x){}
    TT.ui.toast("나이스 인증키를 저장했어요"); st.neis = null; neisCheck();
  }

  /* v2.69 나이스 자동 반영 한 줄: 언제 확인했는지 · 반영한 주는 [되돌리기] */
  function autoLine(){
    if(!window.TTNeis || !TTNeis.ready()) return "";
    var M = TTNeis.last() || {}, W = (M.weeks || []).filter(function(w){ return w.list && w.list.length; });
    if(!M.at) return '<div class="sdA"><i class=tti data-ic=refresh></i>나이스 시간표 자동 반영 켜짐</div>';
    return '<div class="sdA' + (M.ok === false ? " warn" : "") + '" title="' + esc(W.map(function(w){ return w.mon.slice(5).replace("-", "/") + " 주: " + w.list.join(", "); }).join("\n")) + '"><i class=tti data-ic=refresh></i>' + esc(M.ok === false ? M.msg : "나이스 자동 반영 · " + ago(M.at))
      + W.map(function(w){ return ' <button type="button" data-nundo="' + esc(w.mon) + '">' + esc(w.mon.slice(5).replace(/^0/, "").replace("-", "/")) + " 주 " + w.list.length + "곳 되돌리기</button>"; }).join("") + "</div>";
  }

  /* ── v2.138 시간표 무대: 오른쪽 칸 330px = [시간표 카드] + [달력 카드] 따로 · 스크롤 없음 (PLAN_시간표무대 4판) ──
     시간표: 탭 없이 알약 하나로 내 수업/반 고르기 · 크기 고정 · 지금 칸은 강조색 · 반 시간표에는 선생님 이름
     달력: 날짜+점 · 날짜를 누르면 팝업(그날 일정·이번 주 보기) · 아래 '오늘' 줄 · 맨 아래 일정 입력줄 */
  function ybOn(){ return R.hasAttribute("data-yb"); }   // v2.150 '한 해' 보드: 달력 칸에 일정 제목 · 월·주 칸을 보드 안에 놓음
  function vwDate(){ var v = window.TT_STAGE && TT_STAGE.viewDate && R.hasAttribute("data-stage") ? TT_STAGE.viewDate() : ""; return v ? new Date(+v.slice(0, 4), +v.slice(5, 7) - 1, +v.slice(8, 10)) : new Date(); }   // v2.160 무대가 보는 날의 주를 보여 줌
  function inWk(monD, td){ return ymd(monD) <= td && td <= ymd(add(monD, 4)); }
  function thAttr(k, td){ var v = window.TT_STAGE && TT_STAGE.viewDate && R.hasAttribute("data-stage") ? TT_STAGE.viewDate() : ""; return (k === td ? " td" : "") + (v === k ? " vw" : ""); }
  function stageOn(){ return R.hasAttribute("data-stage") && !document.body.classList.contains("inmenu") && !isSet(); }
  function nowCellOf(periods){ var d = new Date(), w = d.getDay(), m = d.getHours() * 60 + d.getMinutes(), hit = null, nx = null; if(w < 1 || w > 5) return null;   // 지금 수업이면 cur, 쉬는 시간·공강 사이면 다음 교시를 nx로
    (periods || []).forEach(function(p){ var a = toMin(p.t); if(m >= a && m < a + 45) hit = {w: w, n: p.n, cur: true}; else if(!nx && a > m) nx = {w: w, n: p.n, cur: false}; }); return hit || nx; }
  function stgMyTable(){
    var t = TT.timetable.load();
    if(!t) return '<p class="sdE">내 시간표를 넣으면 여기에 나와요.<br><a href="apps/timetable/">시간표 넣기</a></p>';
    var d = vwDate(), w = d.getDay(), monD = add(d, w === 0 ? 1 : w === 6 ? 2 : 1 - w), mon = ymd(monD), S2 = TT.timetable.week(mon), B = t.slots, td = ymd(new Date()), nc = inWk(monD, td) ? nowCellOf(t.periods) : null;
    var h = '<table class="sdW stgTb"><thead><tr><th></th>';
    for(var i = 0; i < 5; i++){ var di = add(monD, i); h += "<th class=\"" + thAttr(ymd(di), td).trim() + "\" data-stgday=\"" + ymd(di) + "\" title=\"이 날로 보기\" role=\"button\">" + DOW[i + 1] + "<small>" + di.getDate() + "</small></th>"; }
    h += "</tr></thead><tbody>";
    t.periods.forEach(function(p){
      h += "<tr><th" + (nc && nc.n === p.n ? (nc.cur ? ' class="nr"' : ' class="nr nxr" title="다음 수업"') : "") + ">" + p.n + "</th>";   // v2.194.0 쉬는 시간·점심엔 '지금'처럼 칠하지 않고 '다음'으로 옅게
      for(var i = 1; i <= 5; i++){
        var k = i + "-" + p.n, s = S2[k], chg = !TT.timetable.same(s, B[k]), tdc = ymd(add(monD, i - 1)) === td, now = nc && nc.w === i && nc.n === p.n;
        var c = (tdc ? "td" : "") + (now ? (nc.cur ? " now" : " nx") : "") + (chg ? " chg" : "") + (s ? "" : " e");
        h += '<td class="' + c + '"' + (chg ? ' title="이번 주만 바뀐 칸"' : s ? ' title="' + esc(clsTxt(s) + " " + (s.subj || "")) + '"' : "") + ">" + (s ? esc(clsTxt(s)) : "") + "</td>";
      }
      h += "</tr>";
    });
    return h + "</tbody></table>";
  }
  function stgClsTable(){
    var D = clsData();
    if(D.none === "no-tt") return '<p class="sdE">전체 선생님 시간표를 넣으면 반별로 볼 수 있어요.<br><a href="apps/setup/">학기초 세팅에서 컴시간 엑셀 넣기</a></p>';
    if(D.none) return '<p class="sdE">시간표에 반 번호(예: 304)가 들어 있어야 해요.</p>';
    var out = D.out, monD = D.monD, td = ymd(new Date()), nc = inWk(monD, td) ? nowCellOf(D.periods) : null;
    var h = '<table class="sdW stgTb cls"><thead><tr><th></th>';
    for(var i = 0; i < 5; i++){ var di = add(monD, i); h += "<th class=\"" + thAttr(ymd(di), td).trim() + "\" data-stgday=\"" + ymd(di) + "\" title=\"이 날로 보기\" role=\"button\">" + DOW[i + 1] + "<small>" + di.getDate() + "</small></th>"; }
    h += "</tr></thead><tbody>";
    D.periods.forEach(function(p){
      h += "<tr><th" + (nc && nc.n === p.n ? (nc.cur ? ' class="nr"' : ' class="nr nxr" title="다음 수업"') : "") + ">" + p.n + "</th>";   // v2.194.0 쉬는 시간·점심엔 '지금'처럼 칠하지 않고 '다음'으로 옅게
      for(var j = 1; j <= 5; j++){ var x = out[j + "-" + p.n], tdc = ymd(add(monD, j - 1)) === td, now = nc && nc.w === j && nc.n === p.n;
        h += '<td class="' + (tdc ? "td" : "") + (now ? (nc.cur ? " now" : " nx") : "") + (x && x.me ? " me" : "") + (x ? "" : " e") + '"' + (x ? ' title="' + esc(x.s + " · " + x.t + (x.me ? " (내 수업)" : "")) + '"' : "") + ">" + (x ? "<b>" + esc(x.s) + "</b><small>" + esc(x.t) + "</small>" : "") + "</td>"; }
      h += "</tr>";
    });
    return h + "</tbody></table>";
  }
  function stgPillPop(){
    var A = allTT(), v = view(), mine0 = myClasses();
    var h = '<div class="stgPop" role="listbox" aria-label="시간표 고르기"><button type="button" class="stgOpt' + (v === "week" ? " on" : "") + '" data-v="week" role="option" aria-selected="' + (v === "week") + '">내 수업 <small>내가 들어가는 수업 전체</small></button>';
    if(!A) return h + '<p class="sdE">전체 선생님 시간표를 넣으면 모든 반을 볼 수 있어요.<br><a href="apps/setup/">학기초 세팅에서 컴시간 엑셀 넣기</a></p></div>';
    var L = clsList(A), D = clsData(), cur = v === "cls" ? D.c : 0, hr = homeCls();
    var chips = (hr && L.indexOf(hr) >= 0 ? [hr] : []).concat(mine0.filter(function(x){ return x !== hr && L.indexOf(x) >= 0; }));
    if(chips.length) h += '<div class="stgGrpL"><span>내가 들어가는 반</span><div>' + chips.map(function(x){ return '<button type="button" class="stgCh me' + (x === cur ? " on" : "") + '" data-clsv="' + x + '">' + clsLabel(x) + (x === hr ? " 담임" : "") + "</button>"; }).join("") + "</div></div>";
    [1, 2, 3].forEach(function(g){ var G = L.filter(function(x){ return Math.floor(x / 100) === g; }); if(!G.length) return;
      h += '<div class="stgGrpL"><span>' + g + "학년</span><div>" + G.map(function(x){ return '<button type="button" class="stgCh' + (x === cur ? " on" : "") + '" data-clsv="' + x + '">' + clsLabel(x) + "</button>"; }).join("") + "</div></div>"; });
    return h + '<label class="stgIn"><span>반 번호 쓰기</span><input type="text" inputmode="numeric" maxlength="5" placeholder="예 2-4" data-clsq aria-label="반 번호 (예 2-4)"></label></div>';
  }
  function stgSelHead(v, D){                                            // v2.150 한 해 보드: 반 고르기 드롭다운을 [내 수업|반별] 왼쪽 머리줄에
    if(v !== "cls" || !D || !D.L) return "";
    var o = function(x){ return '<option value="' + x + '"' + (x === D.c ? " selected" : "") + ">" + clsLabel(x) + "</option>"; };
    var h = '<label class="ybSel"><select data-clsel aria-label="반 고르기">', hr1 = D.hr && D.L.indexOf(D.hr) >= 0 ? D.hr : 0; if(hr1) h += '<optgroup label="담임 반">' + o(hr1) + "</optgroup>";
    [1, 2, 3].forEach(function(g){ var G = D.L.filter(function(x){ return Math.floor(x / 100) === g && x !== hr1; }); if(G.length) h += '<optgroup label="' + g + '학년">' + G.map(o).join("") + "</optgroup>"; });
    return h + "</select></label>";
  }
  function stgSelRow(v, D){ if(ybOn()) return "";
                                             // 반별 탭: 드롭다운으로 반 고르기 (내 수업 탭에서도 같은 높이를 비워 크기가 안 변하게)
    if(v !== "cls") return '<div class="stgSel off"><span>내가 들어가는 수업 · 이번 주</span></div>';
    if(!D || !D.L) return '<div class="stgSel off"><span>전체 선생님 시간표를 넣으면 반을 고를 수 있어요 · <a href="apps/setup/">넣으러 가기</a></span></div>';
    var o = function(x){ return '<option value="' + x + '"' + (x === D.c ? " selected" : "") + ">" + clsLabel(x) + "" + "</option>"; };
    var h = '<div class="stgSel"><label><span>반</span><select data-clsel aria-label="반 고르기">';
    var hr1 = D.hr && D.L.indexOf(D.hr) >= 0 ? D.hr : 0; if(hr1) h += '<optgroup label="담임 반">' + o(hr1) + "</optgroup>";
    [1, 2, 3].forEach(function(g){ var G = D.L.filter(function(x){ return Math.floor(x / 100) === g && x !== hr1; }); if(G.length) h += '<optgroup label="' + g + '학년">' + G.map(o).join("") + "</optgroup>"; });
    return h + "</select></label></div>";
  }
  function stgDayList(){                                                // 팝업: 고른 날 일정 · 이번 주
    var t = new Date(), D = new Date(t.getFullYear(), t.getMonth() + st.mon, 1), L = mine().concat(boardItems(D)).filter(lyShow), pd = new Date(+st.pick.slice(0, 4), +st.pick.slice(5, 7) - 1, +st.pick.slice(8, 10)), td = ymd(t);
    shown = [];
    var h = '<div class="stgDay" role="dialog" aria-label="날짜 일정"><div class="pH"><b>' + (pd.getMonth() + 1) + "/" + pd.getDate() + " (" + DOW[pd.getDay()] + ")</b>"
      + '<span class="seg" role="group"><button type="button" data-pv="day" aria-pressed="' + (!st.pw) + '">이 날</button><button type="button" data-pv="week" aria-pressed="' + (!!st.pw) + '">이번 주</button></span><button type="button" class="stgGo" data-stgday="' + st.pick + '" title="첫 화면 시간 흐름을 이 날로 옮겨요">이 날로</button><button type="button" class="px" data-pclose aria-label="닫기">✕</button></div><div class="pL sdL">';
    var items;
    if(!st.pw) items = L.filter(function(x){ return x.d === st.pick && !isGone(x); });
    else{ var m0 = add(pd, pd.getDay() === 0 ? -6 : 1 - pd.getDay()), a = ymd(m0), b = ymd(add(m0, 6));
      var W = L.concat(pd.getMonth() !== add(m0, 6).getMonth() ? boardItems(add(m0, 6)) : []).filter(lyShow);
      var seen = {}; items = W.filter(function(x){ var q = x.d + "|" + x.t; if(seen[q]) return false; seen[q] = 1; return x.d >= a && x.d <= b && !isGone(x); }).sort(function(p, q){ return p.d < q.d ? -1 : p.d > q.d ? 1 : 0; }); }
    var cap = st.pall ? 99 : 5, tot = items.length;
    h += items.length ? items.slice(0, cap).map(function(x){ return liHTML(x, !st.pw); }).join("") : '<div class="li none">일정이 없어요</div>';
    if(tot > 5) h += '<button type="button" class="fcMore" data-pall>' + (st.pall ? "접기" : "+ " + (tot - 5) + "개 더 보기") + "</button>";
    return h + "</div></div>";
  }
  function stgToday(){
    var td = ymd(new Date()), d = new Date(), sch = TT.cal.days(td, td).map(function(e){ return {t: e.t + (e.from !== e.to ? " (~" + e.to.slice(5).replace(/^0/, "").replace("-", "/") + ")" : ""), k: "sch"}; });
    var my = mine().filter(function(x){ return x.d === td && x.k === "me" && !isGone(x); }).map(function(x){ return {t: String(x.t || ""), k: "me"}; });
    var G = (window.TTLayers && TTLayers.hasGoogle()) ? TTLayers.googleItems().filter(function(x){ return x.d === td; }).map(function(x){ return {t: x.t, k: "gg"}; }) : [];
    var L = lyAll(sch, "sch").concat(lyAll(my, "me"), lyAll(G, "gg"));
    return '<div class="stgTd"><b>오늘 ' + (d.getMonth() + 1) + "/" + d.getDate() + "</b>" + (L.length ? '<span class="tl">' + L.slice(0, 4).map(function(x){ return '<span class="k-' + x.k + '"><i></i>' + esc(x.t) + "</span>"; }).join("") + (L.length > 4 ? "<em>+" + (L.length - 4) + "</em>" : "") + "</span>" : '<span class="tl none">오늘 일정은 없어요</span>') + "</div>";
  }
  function lyAll(L, k){ return !window.TTLayers || TTLayers.show(k) ? L : []; }
  function stgCal(){
    var t = new Date(), D = new Date(t.getFullYear(), t.getMonth() + st.mon, 1), td = ymd(t), L = mine().concat(boardItems(D)).filter(lyShow), by = {}, vwk = ybOn() && window.TT_STAGE && TT_STAGE.picked ? TT_STAGE.picked() : "";
    L.forEach(function(x){ (by[x.d] = by[x.d] || []).push(x); });
    var h = '<div class="sdH"><span class="hi' + (ybOn() ? " ybLv" : "") + '">' + (ybOn() ? "월" : ico("calendar")) + "</span><b>달력</b>" + (window.TTLayers ? TTLayers.chipsHTML() : "") + "</div>"
      + '<div class="sdCh"><button type="button" data-cm="-1" aria-label="이전 달">‹</button><b>' + (D.getFullYear() !== t.getFullYear() ? D.getFullYear() + "년 " : "") + (D.getMonth() + 1) + '월</b><button type="button" data-cm="1" aria-label="다음 달">›</button>' + (st.mon ? '<button type="button" class="tdb" data-cm="0">오늘</button>' : "") + "</div>";
    h += '<div class="sdG">' + "일월화수목금토".split("").map(function(x, i){ return '<span class="hd' + (i === 0 ? " su" : i === 6 ? " sa" : "") + '">' + x + "</span>"; }).join("");
    for(var i = 0; i < D.getDay(); i++) h += "<span></span>";
    var last = new Date(D.getFullYear(), D.getMonth() + 1, 0).getDate();
    for(var dd = 1; dd <= last; dd++){
      var k = D.getFullYear() + "-" + pad(D.getMonth() + 1) + "-" + pad(dd), X = (by[k] || []).filter(function(x){ return !isGone(x); }), wd = new Date(D.getFullYear(), D.getMonth(), dd).getDay(), kinds = {};
      X.forEach(function(x){ kinds[x.k] = 1; });
      h += '<button type="button" class="d' + (k === td ? " td" : "") + (k === st.pick ? " pk" : "") + (ybOn() && k === vwk ? " ybVw" : "") + (k < td ? " past" : "") + (kinds.off || wd === 0 ? " off" : wd === 6 ? " sa" : "") + '" data-day="' + k + '" aria-label="' + (D.getMonth() + 1) + "월 " + dd + '일"' + (ybOn() && X.length ? ' title="' + esc(X.slice(0, 6).map(function(x){ return x.t; }).join("\n")) + '"' : "") + '><span class="dn">' + dd + '</span>' + (ybOn() ? dtl(X) : "") + '<span class="dots">'
        + ["off", "sch", "bd", "me", "gg"].filter(function(q){ return kinds[q]; }).map(function(q){ return '<span class="dt k-' + q + '"></span>'; }).join("") + "</span></button>";
    }
    return h + "</div>" + stgToday();
  }
  function ico(n){ return window.TT_SBART ? TT_SBART.icon(n, 17) : ""; }
  function stageHTML(){
    var v = view(), D = v === "cls" ? clsData() : null, label = v === "cls" && D && D.c ? clsLabel(D.c) : "내 수업", N = st.neis;
    var T = '<section class="sdC sdT stgT" aria-label="시간표"><div class="sdH"><span class="hi' + (ybOn() ? " ybLv" : "") + '">' + (ybOn() ? "주" : ico("clock")) + "</span><b>시간표</b>"
      + (ybOn() ? stgSelHead(v, D) : "") + '<span class="stgTabs" role="tablist" aria-label="시간표 보기"><button type="button" role="tab" data-v="week" aria-selected="' + (v !== "cls") + '">내 수업</button><button type="button" role="tab" data-v="cls" aria-selected="' + (v === "cls") + '">반별</button></span></div>'
      + stgSelRow(v, D)
      + '<div class="sdB">' + (v === "cls" ? stgClsTable() : stgMyTable()) + "</div>"
      + '<div class="sdF"><button type="button" data-neis title="나이스가 저절로 확인해요 · 지금 바로 다시 확인"' + (st.busy ? " disabled" : "") + ">↻ " + (window.TTNeis && TTNeis.ready() ? "지금 확인" : "교체 확인") + "</button>" + stgAuto() + '<a href="apps/timetable/">고치기</a></div>'
      + (st.pill ? stgPillPop() : "")
      + (N ? '<div class="sdN stgN' + (N.ok ? " ok" : "") + '"><p>' + esc(N.msg) + "</p>" + (N.list ? "<ul>" + N.list.slice(0, 6).map(function(x){ return "<li>" + esc(x) + "</li>"; }).join("") + (N.list.length > 6 ? "<li>… " + (N.list.length - 6) + "개 더</li>" : "") + "</ul>" : "")
        + (N.key ? '<div class="nk"><input id="sdKey" type="text" inputmode="latin" autocomplete="off" spellcheck="false" maxlength="40" placeholder="인증키 붙여넣기" aria-label="나이스 인증키"><button type="button" class="p" data-nkey>저장</button></div><small class="nh">open.neis.go.kr → 마이페이지 → 인증키 (무료)</small>' : "")
        + (N.school ? '<div class="nk"><button type="button" class="p" data-nsch>우리 학교 찾기</button></div>' : "")
        + '<div class="na">' + (N.apply ? '<button type="button" class="p" data-napply>이번 주에 반영</button>' : "") + (st.busy ? "" : '<button type="button" data-nclose>닫기</button>') + "</div></div>" : "") + "</section>";
    var K = '<section class="sdC sdK stgK" aria-label="달력">' + stgCal() + (st.pick ? stgDayList() : "") + (ybOn() ? monthWork() : "") + '<div class="stgQa">' + qaForm() + (ybOn() ? '<p class="ybHt">내 일정은 월·주·일에 나오고, 연 띠에는 점으로 나와요</p>' : "") + "</div></section>";
    return T + K;
  }
  function stgAuto(){                                                   // 나이스 자동 반영: 한 줄 요약(자세한 것은 마우스를 올리면)
    if(!window.TTNeis || !TTNeis.ready()) return '<span class="stgAu"></span>';
    var M = TTNeis.last() || {}, W = (M.weeks || []).filter(function(w){ return w.list && w.list.length; });
    if(!M.at) return '<span class="stgAu" title="나이스 시간표 자동 반영 켜짐">자동 반영 켜짐</span>';
    return '<span class="stgAu' + (M.ok === false ? " warn" : "") + '" title="' + esc(W.map(function(w){ return w.mon.slice(5).replace("-", "/") + " 주: " + w.list.join(", "); }).join("\n")) + '">' + esc(M.ok === false ? M.msg : "자동 반영 · " + ago(M.at)) + "</span>"
      + W.slice(0, 1).map(function(w){ return '<button type="button" class="stgUn" data-nundo="' + esc(w.mon) + '">' + w.list.length + "곳 되돌리기</button>"; }).join("");
  }

  /* ── 그리기 ── */
  function paint(){
    if(!on()){ if(side){ side.hidden = true; } if(document.body.classList.contains("sbSideOn")) document.body.classList.remove("sbSideOn"); return; }
    if(!side){
      side = document.createElement("aside"); side.id = "sbSide"; side.setAttribute("aria-label", "오늘 한눈에");
      document.body.appendChild(side);
      side.addEventListener("input", function(e){ if(e.target.classList.contains("qaI")){ qa.v = e.target.value; qaPrev(); } else if(e.target.classList.contains("qaT")){ qa.tm = e.target.value; qaPrev(); } else if(e.target.classList.contains("qaS") || e.target.classList.contains("qaN")){ qa.rp = TTQEvent.repCode(side, e.target.classList.contains("qaS") ? "f" : ""); qaPrev(); } });
      side.addEventListener("change", function(e){ if(e.target.hasAttribute && e.target.hasAttribute("data-cls")){ st.cls = +e.target.value; try{ localStorage.setItem("sb_side_cls", st.cls); }catch(x){} paint(); } });
      side.addEventListener("focusin", function(e){ if(e.target.classList && e.target.classList.contains("qaI")) qa.f = true; });
      side.addEventListener("focusout", function(e){ if(e.target.classList && e.target.classList.contains("qaI")) setTimeout(function(){ if(!side.contains(document.activeElement) || !document.activeElement.classList.contains("qaI")) qa.f = false; }, 0); });
      side.addEventListener("submit", function(e){
        if(!e.target.hasAttribute("data-qa")) return; e.preventDefault();
        if(!window.TTQEvent) return;
        var r = TTQEvent.submit(qa.v, {date: st.pick || qDay(), time: qa.tm, rep: qa.rp});
        if(!r.ok){ TT.ui.toast(r.msg); return; }
        qa.v = ""; qa.tm = ""; qa.rp = ""; qa.f = true; if(r.parsed && r.parsed.date) st.pick = r.parsed.date;   // 넣은 날을 보여 줌
        var dm = new Date(); if(r.parsed){ var py = +r.parsed.date.slice(0, 4), pm = +r.parsed.date.slice(5, 7); st.mon = (py - dm.getFullYear()) * 12 + (pm - 1 - dm.getMonth()); }
        paint();
      });
      side.addEventListener("change", function(e){ var cs = e.target.closest && e.target.closest("[data-clsel]"); if(!cs) return; st.cls = +cs.value; st.view = "cls"; try{ localStorage.setItem("sb_side_cls", st.cls); localStorage.setItem("sb_side_view", "cls"); }catch(x){} paint(); });
      side.addEventListener("click", function(e){
        var qc = e.target.closest("[data-qcp]"); if(qc){ if(window.TTQEvent) TTQEvent.copyDialog(qc.getAttribute("data-qcp")); return; }
        var ql = e.target.closest("[data-qly]"); if(ql){ if(window.TTQEvent && !ql.disabled){ TTQEvent.setLayer(ql.getAttribute("data-qly")); qa.f = true; paint(); } else TT.ui.toast("학교 일정은 학교 업무판에서 넣어 주세요"); return; }
        if(window.TTLayers && TTLayers.onClick(e.target)){ st.pick = ""; paint(); return; }                    // v2.116 층 칩
        var ga = e.target.closest("[data-gadd]"); if(ga){ var gx = shown[+ga.getAttribute("data-gadd")]; if(gx && window.TTLayers) TTLayers.addToGoogle({d: gx.rg ? gx.rg.d : gx.d, to: gx.rg ? gx.rg.to : gx.d, t: gx.t}); return; }   // v2.116 구글 캘린더에 추가
        if(stageOn()){
          if(e.target.closest("[data-pill]")){ st.pill = !st.pill; paint(); return; }
          if(e.target.closest("[data-pclose]")){ st.pick = ""; st.pw = 0; st.pall = 0; paint(); return; }
          var pvb = e.target.closest("[data-pv]"); if(pvb){ st.pw = pvb.getAttribute("data-pv") === "week" ? 1 : 0; st.pall = 0; paint(); return; }
          if(e.target.closest("[data-pall]")){ st.pall = !st.pall; paint(); return; }
          var vb = e.target.closest("[data-v]"); if(vb){ st.view = vb.getAttribute("data-v"); st.pill = 0; try{ localStorage.setItem("sb_side_view", st.view); }catch(x){} paint(); return; }
          var cvb = e.target.closest("[data-clsv]"); if(cvb){ st.cls = +cvb.getAttribute("data-clsv"); st.view = "cls"; st.pill = 0; try{ localStorage.setItem("sb_side_cls", st.cls); localStorage.setItem("sb_side_view", "cls"); }catch(x){} paint(); return; }
          var dyb = e.target.closest("[data-day]"); if(dyb){ var kd = dyb.getAttribute("data-day");
            if(ybOn() && kd && window.TT_STAGE && TT_STAGE.setDate){ st.pick = ""; TT_STAGE.setDate(TT_STAGE.picked() === kd || kd === ymd(new Date()) ? "" : kd); return; }   // v2.202 한 해 보드: 날짜를 누르면 주·일 칸이 그 날로 (한 번 더 누르면 오늘로)
            st.pick = st.pick === kd ? "" : kd; st.pw = 0; st.pall = 0; paint(); return; }
          var cmb = e.target.closest("[data-cm]"); if(cmb){ var cv = +cmb.getAttribute("data-cm"); st.mon = cv ? st.mon + cv : 0; st.pick = ""; paint(); return; }
        }
        var b = e.target.closest("[data-abk],[data-nundo],[data-clsv],[data-v],[data-cm],[data-day],[data-neis],[data-napply],[data-nclose],[data-nkey],[data-nsch],[data-act],[data-hist],[data-fdone],[data-fback],[data-fstar],[data-fall],[data-fgone]"); if(!b) return;
        if(b.hasAttribute("data-fdone")){ var fx = shown[+b.getAttribute("data-fdone")]; if(fx) finish(fx); paint(); return; }
        if(b.hasAttribute("data-fback")){ var bx = shown[+b.getAttribute("data-fback")]; if(bx) TT_FOCUS.show(keyOf(bx)); paint(); return; }
        if(b.hasAttribute("data-fstar")){ var sx = shown[+b.getAttribute("data-fstar")]; if(sx) TT_FOCUS.star(keyOf(sx)); paint(); return; }
        if(b.hasAttribute("data-fall")){ st.all = !st.all; paint(); return; }
        if(b.hasAttribute("data-fgone")){ TT_FOCUS.open(); return; }
        if(b.hasAttribute("data-abk")){ if(window.TTAutoBk) TTAutoBk.setup().then(paint); return; }
        if(b.hasAttribute("data-nundo")){ if(window.TTNeis) TTNeis.undo(b.getAttribute("data-nundo")); paint(); return; }
        if(b.hasAttribute("data-act")){ var mb0 = document.getElementById(b.getAttribute("data-act")); if(mb0) mb0.click(); else TT.ui.toast("잠시 뒤 다시 눌러 주세요"); return; }
        if(b.hasAttribute("data-hist")){ var cr = document.getElementById("sbCredit"); if(cr) cr.click(); return; }
        if(b.hasAttribute("data-nsch")){ st.neis = null; paint(); if(window.TTMeal) TTMeal.open(); return; }
        if(b.hasAttribute("data-nkey")){ saveKey(); return; }
        if(b.hasAttribute("data-clsv")){ st.cls = +b.getAttribute("data-clsv"); try{ localStorage.setItem("sb_side_cls", st.cls); }catch(x){} paint(); return; }
        if(b.hasAttribute("data-v")){ st.view = b.getAttribute("data-v"); try{ localStorage.setItem("sb_side_view", st.view); }catch(x){} }
        else if(b.hasAttribute("data-cm")){ var v = +b.getAttribute("data-cm"); st.mon = v ? st.mon + v : 0; st.pick = ""; }
        else if(b.hasAttribute("data-day")){
          var k = b.getAttribute("data-day");
          st.pick = st.pick === k ? "" : k; }
        else if(b.hasAttribute("data-neis")){ if(!st.busy) neisCheck(); return; }
        else if(b.hasAttribute("data-napply")){ if(st.neis && st.neis.apply) st.neis.apply(); st.neis = null; }
        else if(b.hasAttribute("data-nclose")){ st.neis = null; }
        paint();
      });
    }
    side.hidden = false; if(!document.body.classList.contains("sbSideOn")) document.body.classList.add("sbSideOn");
    var ybSlot = ybOn() && !isSet() ? document.querySelector(".ybRow") : null;           // v2.150 한 해 보드: 오른쪽 칸을 보드 안(월·주 자리)으로 옮김
    if(ybSlot){ if(side.parentNode !== ybSlot) ybSlot.insertBefore(side, ybSlot.firstChild); side.classList.add("ybS"); }
    else{ if(side.parentNode !== document.body) document.body.appendChild(side); side.classList.remove("ybS"); }
    if(isSet()){ side.classList.add("set"); side.innerHTML = setHTML(); return; }
    side.classList.remove("set");
    if(stageOn()){                                                      // v2.138 시간표 무대
      side.classList.add("stgS"); var ki0 = side.querySelector("#sdKey"), kv0 = ki0 ? ki0.value : "", kf0 = ki0 && document.activeElement === ki0, cq = side.querySelector("[data-clsq]"), cqv = cq ? cq.value : "", cqf = cq && document.activeElement === cq;
      side.innerHTML = stageHTML();
      var k3 = side.querySelector("#sdKey"); if(k3){ k3.value = kv0; if(kf0 || (st.neis && !st.neis.f)){ k3.focus(); st.neis.f = 1; } }
      var c3 = side.querySelector("[data-clsq]"); if(c3){ c3.value = cqv; if(cqf) c3.focus(); else if(st.pill) c3.focus(); }
      var qi3 = side.querySelector(".qaI"); if(qi3 && qa.f && document.activeElement !== qi3){ qi3.focus(); try{ qi3.setSelectionRange(qi3.value.length, qi3.value.length); }catch(x){} }
      return;
    }
    side.classList.remove("stgS");
    var v = view(), N = st.neis, ki = side.querySelector("#sdKey"), kv = ki ? ki.value : "", kf = ki && document.activeElement === ki;   // 적던 인증키는 다시 그려도 그대로
    var sl = side.querySelector(".sdL"), sy = sl ? sl.scrollTop : 0;
    side.innerHTML = '<section class="sdC sdT" aria-label="시간표"><div class="sdH"><b>'+(v === "cls" ? "반별 시간표" : "내 시간표")+'</b><span class="seg" role="group" aria-label="보기">'
      + '<button type="button" data-v="week" aria-pressed="' + (v === "week") + '">이번 주</button><button type="button" data-v="cls" aria-pressed="' + (v === "cls") + '">반별</button></span></div>'
      + '<div class="sdB">' + (v === "cls" ? clsWeekHTML() : weekHTML()) + "</div>"
      + autoLine()
      + '<div class="sdF"><button type="button" data-neis title="나이스가 저절로 확인해요 · 지금 바로 다시 확인"' + (st.busy ? " disabled" : "") + ">↻ " + (window.TTNeis && TTNeis.ready() ? "지금 확인" : "교체 확인") + "</button><a href=\"apps/timetable/\">고치기</a></div>"
      + (N ? '<div class="sdN' + (N.ok ? " ok" : "") + '"><p>' + esc(N.msg) + "</p>" + (N.list ? "<ul>" + N.list.slice(0, 8).map(function(x){ return "<li>" + esc(x) + "</li>"; }).join("") + (N.list.length > 8 ? "<li>… " + (N.list.length - 8) + "개 더</li>" : "") + "</ul>" : "")
        + (N.key ? '<div class="nk"><input id="sdKey" type="text" inputmode="latin" autocomplete="off" spellcheck="false" maxlength="40" placeholder="인증키 붙여넣기" aria-label="나이스 인증키"><button type="button" class="p" data-nkey>저장</button></div>'
          + '<small class="nh">open.neis.go.kr → 마이페이지 → 인증키 (무료) · 설정 → 시작 세팅 → 내 정보에서도 바꿀 수 있어요</small>' : "")
        + (N.school ? '<div class="nk"><button type="button" class="p" data-nsch><i class=tti data-ic=meal></i>우리 학교 찾기</button></div>' : "")
        + '<div class="na">' + (N.apply ? '<button type="button" class="p" data-napply>이번 주에 반영</button>' : "") + (st.busy ? "" : '<button type="button" data-nclose>닫기</button>') + "</div></div>" : "")
      + "</section>"
      + '<section class="sdC sdK" aria-label="달력">' + calHTML() + "</section>";
    var k2 = side.querySelector("#sdKey"); if(k2){ k2.value = kv; if(kf || (N && !N.f)){ k2.focus(); N.f = 1; } }
    var l2 = side.querySelector(".sdL"); if(l2 && sy) l2.scrollTop = sy;
    var qi = side.querySelector(".qaI"); if(qi && qa.f && document.activeElement !== qi){ qi.focus(); try{ qi.setSelectionRange(qi.value.length, qi.value.length); }catch(x){} }
  }
  document.addEventListener("keydown", function(e){
    if(e.key === "Enter" && e.target && e.target.hasAttribute && e.target.hasAttribute("data-clsq") && !e.isComposing){            // v2.138 반 번호 쓰기 (2-4 · 204)
      e.preventDefault(); var q = String(e.target.value).replace(/\s/g, ""), m = q.match(/^(\d)[-.]?(\d{1,2})$/) || q.match(/^(\d)(\d{2})$/), A0 = allTT(), L0 = A0 ? clsList(A0) : [], code = m ? +m[1] * 100 + +m[2] : 0;
      if(code && L0.indexOf(code) >= 0){ st.cls = code; st.view = "cls"; st.pill = 0; try{ localStorage.setItem("sb_side_cls", code); localStorage.setItem("sb_side_view", "cls"); }catch(x){} paint(); }
      else TT.ui.toast("그런 반이 시간표에 없어요 (예: 2-4)"); return; }
    if(e.key === "Escape" && stageOn() && side && (st.pill || st.pick)){ st.pill = 0; st.pick = ""; paint(); return; }
    if(e.key === "Enter" && e.target && e.target.id === "sdKey" && !e.isComposing){ e.preventDefault(); saveKey(); } });
  document.addEventListener("mousedown", function(e){                    // v2.138 알약 판·날짜 팝업은 바깥을 누르면 닫힘
    if(!side || !stageOn()) return; var ch = false;
    if(st.pill && !e.target.closest(".stgPop,[data-pill]")){ st.pill = 0; ch = true; }
    if(st.pick && !e.target.closest(".stgDay,.sdG .d,.stgQa,.fcMore")){ st.pick = ""; st.pw = 0; st.pall = 0; ch = true; }
    if(ch) soon();
  });
  var rT = 0; function soon(){ clearTimeout(rT); rT = setTimeout(paint, 80); }
  document.addEventListener("close", function(){ if(isSet()) soon(); }, true);   // 설정 창을 닫으면 점검 다시
  ["resize", "tt-hv", "tt-home-change", "tt-timetable-auto", "tt-mytodo-change", "tt-layer-change", "hashchange", "focus", "load"].forEach(function(ev){ window.addEventListener(ev, soon); });
  window.addEventListener("storage", function(e){ if(!e.key || /^tt_/.test(e.key)) soon(); });
  new MutationObserver(soon).observe(document.body, {attributes: true, attributeFilter: ["class"]});
  (function tick(){ setTimeout(function(){ if(document.visibilityState === "visible") paint(); tick(); }, 60500 - Date.now() % 60000); })();
  /* v2.123 휴대폰 찾기 '이번 달' 접이식 달력: 그 달 일정 (고른 층만 · 치운 것 빼고 · 같은 날 같은 제목은 한 줄) */
  function monthItems(D){
    D = D || new Date(); var mk = monthKey(D), seen = {};
    return mine().concat(boardItems(new Date(D.getFullYear(), D.getMonth(), 1))).filter(lyShow).filter(function(x){
      if(String(x.rg ? x.rg.d : x.d).slice(0, 7) !== mk && String(x.d).slice(0, 7) !== mk) return false;
      if(isGone(x)) return false; var q = (x.rg ? x.rg.d + "~" : x.d) + x.t; if(seen[q]) return false; seen[q] = 1; return true; });
  }
  /* v2.202 연 띠 점: 학년도(Y 3월~다음 해 2월) 달마다 층별 개수 — 업무판은 이미 받아 둔 달만(안 받은 달은 null) · 날짜 없는 연간 업무는 그 달 연간 업무에 셈 */
  function yearDots(Y){
    var out = {}, seen = {}, from = Y + "-03", to = (Y + 1) + "-02";
    function slot(mk){ var m = +mk.slice(5, 7); return out[m] || (out[m] = {me: 0, bd: null, yw: 0, gg: 0}); }
    mine().filter(lyShow).forEach(function(x){
      var mk = String(x.d).slice(0, 7); if(mk < from || mk > to) return;
      if(x.k !== "me" && x.k !== "gg") return;
      var q = x.d + "|" + String(x.t).replace(/\s/g, ""); if(seen[q]) return; seen[q] = 1;
      slot(mk)[x.k === "gg" ? "gg" : x.year ? "yw" : "me"]++; });
    var C = TT.store.get(BMK, null) || {}, bc = boardCfg();
    if(bc && C.url === bc.url && C.m && lyShow({k: "bd"})) Object.keys(C.m).forEach(function(mk){
      if(mk < from || mk > to) return; var n = 0, sn = {};
      (C.m[mk].items || []).forEach(function(x){ if(x.type === "day") return; var q = x.d + "|" + x.t; if(sn[q]) return; sn[q] = 1; if(!TT_FOCUS.hidden(TT_FOCUS.evKey(x.d, (x.dept ? "[" + String(x.dept).replace(/(부|실)$/, "") + "] " : "") + x.t), {d: x.d, again: false})) n++; });
      slot(mk).bd = n; });
    var Yr = TT.store.get("tt_year_v1", null);
    if(lyShow({k: "me"}) && Yr && Array.isArray(Yr.items)) Yr.items.forEach(function(it){ if(it.d || !it.m || (Yr.done || {})[Y + "|" + it.id]) return; var mk = (it.m <= 2 ? Y + 1 : Y) + "-" + pad(it.m); slot(mk).yw++; });
    return out;
  }
  /* 이 달(달력에 보이는 달) 날짜 없는 연간 업무 — 달력 아래 접이식 한 줄 */
  function monthWork(){
    var Yr = TT.store.get("tt_year_v1", null); if(!Yr || !Array.isArray(Yr.items) || !lyShow({k: "me"})) return "";
    var t = new Date(), D = new Date(t.getFullYear(), t.getMonth() + st.mon, 1), ay = t.getMonth() >= 2 ? t.getFullYear() : t.getFullYear() - 1, m = D.getMonth() + 1;
    var L = Yr.items.filter(function(it){ return !it.d && +it.m === m && !(Yr.done || {})[ay + "|" + it.id]; });
    if(!L.length) return "";
    return '<details class="ybMw"><summary>' + m + "월 날짜 없는 업무 " + L.length + '개</summary><ul>' + L.slice(0, 12).map(function(it){ return "<li>" + esc(it.title) + "</li>"; }).join("") + '</ul><a href="apps/year/">연간 업무에서 날짜 넣기 ›</a></details>';
  }
  /* 한 날의 일정(층 칩 반영·치운 것 뺌) — 한 해 보드 일 칸 */
  function dayItems(ds){
    var D = new Date(+ds.slice(0, 4), +ds.slice(5, 7) - 1, 1), seen = {};
    return mine().concat(boardItems(D)).filter(lyShow).filter(function(x){ var a = x.rg ? x.rg.d : x.d, z = x.rg ? x.rg.to : x.d; if(!(a <= ds && z >= ds) || isGone(x)) return false; var q = x.t; if(seen[q]) return false; seen[q] = 1; return true; });
  }
  window.TT_SBSIDE = {yearDots: yearDots, dayItems: dayItems, checks: checks, mon: function(n){ st.mon = +n || 0; st.pick = ""; paint(); }, clsData: clsData, render: soon, paint: paint, check: neisCheck, month: monthItems, board: function(D){ return boardItems(D || new Date()); }};   // v2.59 board: 휴대폰 찾기 '이번 주 일정'
  if(location.hash) soon(); else paint();   // v2.58.1 첫 화면은 바로 그림(80ms 늦게 그려 가운데가 옮겨 가던 문제)
})();
