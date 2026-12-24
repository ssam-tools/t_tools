/* 쌤 노트 · 교실 기기 수업 홈 (v2.196) — window.TT_CRHOME
   교과 선생님이 교실 전자칠판에서 로그인했을 때 홈 한 화면:
   ① 오늘 내 수업 교시 줄  ② 지금(다음) 수업: 단원·차시·지난 쪽 · [수업 시작 · p.X] 한 단추
   ③ 이번 차시 자료: 교과서 · 차시 자료 · 한 장 수업 · 수업용 사이트 (+ 수학 꾸러미: 수업 길 · 실험실 · 개념 카드 · 수학 앱)
   ④ 교실 도구 줄: 타이머 · 번호 뽑기 · 칠판 · 모둠 점수 · 소음 신호등 · 학생 QR
   ⑤ 이 반 한눈에: 이 단원 진도 · 모둠 점수 · 아직 안 뽑힌 번호 수 · 시험 D-day와 남은 수업 · 자리표(담임이 열어 둔 반, 번호만) · 모둠 편성
   학생이 보는 화면이라 이름·메모·상담·생기부는 쓰지 않습니다(번호와 수만).
   · 내 기기에서는 ?crh=1 로 미리 보기.  · 내 기기는 오늘 들어가는 반의 학급 정보에서 번호만 골라 tt_ciroom_v1 로 보관함에 올림(교실 기기가 받음).
   jidangmath가 Claude와 함께 제작 */
(function(){
  "use strict";
  if(!window.TT || window.TT_CRHOME) return;
  var PREVIEW = /[?&]crh=1\b/.test(location.search);
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function ic(n, s){ return window.TT_SBART && TT_SBART.icon ? TT_SBART.icon(n, s || 22) : ""; }
  function G(k){ try{ return TT.store.get(k, null); }catch(e){ return null; } }
  function pad(n){ return ("0" + n).slice(-2); }
  function ymd(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function hm(t){ var d = new Date(t); return pad(d.getHours()) + ":" + pad(d.getMinutes()); }
  function okUrl(u){ return /^https?:\/\/[^\s"'<>]+$/i.test(String(u || "")); }
  function host(u){ try{ return new URL(u).hostname.replace(/^www\./, ""); }catch(e){ return ""; } }
  function tool(id){ try{ var t = typeof ttTool === "function" ? ttTool(id) : null; return !!t && (typeof ttToolShown !== "function" || ttToolShown(t)) && (!TT.classroom || t.room); }catch(e){ return false; } }
  function on(){ return !!TT.classroom || PREVIEW; }

  /* 단원 이름 → 단원 코드 (apps/book 의 GUESS 와 같은 표) */
  var GUESS = [["PRIME","소인수"],["INT","정수와 유리수"],["CYCLIC","순환소수|유한소수"],["ROOT","제곱근|실수"],["FACT","인수분해|다항식의 곱셈|곱셈 ?공식"],
               ["QF","이차함수"],["LF","일차함수"],["INV","좌표|정비례|반비례|그래프"],
               ["QE","이차방정식"],["SYS","연립"],["INEQ","부등식"],["LE","일차방정식"],["POLY","식의 계산|문자|단항식|다항식"],
               ["TRIG","삼각비"],["PYTH","피타고라스"],["SIM","닮음"],["QUAD","사각형"],["TRI","삼각형"],["CIRCLE","원의 성질|원주각|접선"],
               ["SOLID","입체"],["PLANE","평면도형|다각형|원과 부채꼴"],["BASIC","기본 도형|작도|합동"],["STAT2","산포도|상관|분산"],["PROB","경우의 수|확률"],["STAT1","자료|대푯값|도수"]];
  function guess(name){ name = String(name || ""); for(var i = 0; i < GUESS.length; i++) if(new RegExp(GUESS[i][1]).test(name)) return GUESS[i][0]; return ""; }
  function core(name){ return String(name || "").replace(/^#+\s*/, "").replace(/^[\dⅠ-Ⅻ]+\s*[.)]\s*/, "").replace(/\s*\[[^\]]*\]\s*$/, "").trim(); }

  /* ── 자료 모으기 ── */
  function data(H){
    var N = H.now || {}, td = ymd(new Date()), c = 0;
    (N.list || []).forEach(function(x){ if(x.n === N.n && x.c) c = x.c; });
    if(!c && N.book){ var m = /[?&]c=(\d+)/.exec(N.book); if(m) c = +m[1]; }
    var g = c ? Math.floor(c / 100) : 0, R = {N: N, c: c, g: g, td: td};
    /* 수업 기록장 차시 목록 → 이 단원 차시들 */
    var J = G("tt_journal_v1");
    if(J && J.cur && g){
      var raw = J.cur[g]; raw = Array.isArray(raw) ? raw.join("\n") : String(raw || "");
      var U = [], cu = null, k = 0;
      raw.split("\n").forEach(function(l){ l = l.trim(); if(!l) return; if(l[0] === "#"){ cu = {name: l.replace(/^#+\s*/, "").trim(), les: [], s: k}; U.push(cu); return; } if(!cu){ cu = {name: "", les: [], s: k}; U.push(cu); } cu.les.push(l); k++; });
      var n = Math.min(+(((J.prog || {})[c] || {}).n) || 0, Math.max(0, k - 1));
      U.forEach(function(u){ if(n >= u.s && n < u.s + u.les.length) R.unit = u; });
      if(R.unit){ R.pos = n - R.unit.s; R.lesson = R.unit.les[R.pos]; R.all = k; R.allDone = (+(((J.prog || {})[c] || {}).n) || 0) >= k; }
    }
    if(N.prog && N.prog.done) R.doneToday = N.prog.done;
    /* 교과서: 지난 쪽 · 쪽-단원표 · 차시 자료 */
    var B = G("tt_book_v1") || {}, L = (B.last || {})[c];
    if(L && L.p){ R.page = +L.p; R.pageDay = L.d; }
    R.uname = R.unit && R.unit.name ? R.unit.name : (L && L.u) || core(N.unit);
    R.code = (L && L.code) || guess(R.uname);
    var map = String((B.map || {})[g] || "").split("\n").map(function(l){ var m = l.trim().match(/^p?\.?\s*(\d+)\s+(.+?)(?:\s+([A-Z][A-Z0-9]+))?$/); return m ? {p: +m[1], name: m[2].trim(), code: m[3] || guess(m[2])} : null; }).filter(Boolean).sort(function(a, b){ return a.p - b.p; });
    var p0 = 0, p1 = 0;
    map.forEach(function(x, i){ if((R.code && x.code === R.code) || (R.uname && x.name.indexOf(core(R.uname)) >= 0) || (R.page && x.p <= R.page && (!map[i + 1] || map[i + 1].p > R.page))){ if(!p0 || (R.page && x.p <= R.page)){ p0 = x.p; p1 = map[i + 1] ? map[i + 1].p - 1 : 9999; } } });
    if(!p0 && R.page){ p0 = R.page - 2; p1 = R.page + 6; }
    R.res = !g ? [] : ((B.res || {})[g] || []).filter(function(r){ return r && okUrl(r.u) && (!p0 || (r.p1 >= p0 && r.p0 <= p1)); })
      .sort(function(a, b){ var pa = R.page ? Math.abs(a.p0 - R.page) : a.p0, pb = R.page ? Math.abs(b.p0 - R.page) : b.p0; return pa - pb; }).slice(0, 12);
    /* 한 장 수업: 학년·단원이 제목에 들어간 판 */
    var O = G("tt_onepage_v1"), BD = O && Array.isArray(O.boards) ? O.boards : [], key = core(R.uname), gp = new RegExp(GUESS.filter(function(x){ return x[0] === R.code; }).map(function(x){ return x[1]; })[0] || "^$");
    R.boardsAll = BD.length;
    R.boards = BD.filter(function(b){ var t = String(b.title || ""); if(g && /[123]\s*학년/.test(t) && t.indexOf(g + "학년") < 0) return false; return (key && t.indexOf(key) >= 0) || (R.code && gp.test(t)); }).slice(0, 8);
    /* 수업용 사이트 (교실 기기에는 수업용만 와 있음) */
    var S = G("tt_sites_v1"); R.sites = (S && Array.isArray(S.items) ? S.items : []).filter(function(x){ return x && x.c === "class" && okUrl(x.u); }).slice(0, 24);
    /* 이 반: 명렬 수 · 뽑기 · 모둠 점수 */
    try{ var cl = TT.roster.classes().filter(function(x){ return x.grade * 100 + x.cls === c; })[0]; R.nos = cl ? cl.students.map(function(s){ return s.no; }) : []; }catch(e){ R.nos = []; }
    var C = G("tt_class_v1") || {}, pk = (C.picks || {})[c] || {};
    R.never = R.nos.filter(function(no){ return !pk[no]; }).length;
    var sc = (C.scores || {})[c]; R.scores = sc && Array.isArray(sc.g) ? sc.g.filter(function(x){ return x && x.name; }) : [];
    /* 시험 D-day · 시험 전 이 반 남은 수업(오늘 빼고) */
    try{
      var ex = TT.cal.list(td).filter(function(e){ return e.k === "exam" && e.d >= td; }).sort(function(a, b){ return a.d < b.d ? -1 : 1; })[0];
      if(ex){
        var a = new Date(), e = new Date(+ex.d.slice(0, 4), +ex.d.slice(5, 7) - 1, +ex.d.slice(8, 10)), dd = Math.round((e - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
        R.exam = {t: ex.t, d: ex.d, dd: dd};
        if(c && dd > 0 && dd <= 60){
          var off = {}; TT.cal.days(td, ex.d).forEach(function(x){ if(x.k === "off") off[x.d] = 1; });
          var cnt = 0, x = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 1);
          while(x < e){ if(!off[ymd(x)]) cnt += TT.timetable.day(x).filter(function(s){ return +s.cls === c; }).length; x.setDate(x.getDate() + 1); }
          R.exam.left = cnt;
        }
      }
    }catch(e2){}
    /* 학급 정보(담임이 열어 둔 반, 번호만) */
    var CI = G("tt_ciroom_v1"), ci = CI && CI.d === td && CI.cls ? CI.cls[c] : null;
    if(ci && (!ci.until || ci.until > Date.now())){
      var ab = (ci.abs || []).filter(function(x){ return x.all || !N.cur || (x.p || []).indexOf(N.n) >= 0; });
      R.ci = {at: CI.at, seat: ci.seat, out: ab.map(function(x){ return x.n; }), label: ci.label};
    }
    return R;
  }

  /* ── 화면 ── */
  function owl(){ try{ return TT_SBART.svg({size: 84, item: "book"}); }catch(e){ return ""; } }
  function tile(o){
    var inner = '<span class="ti">' + ic(o.ic, 26) + "</span><b>" + esc(o.t) + "</b><small>" + esc(o.s || "") + "</small>";
    var cls = "crhT" + (o.empty ? " empty" : "");
    if(o.href) return '<a class="' + cls + '" href="' + esc(o.href) + '"' + (o.ext ? ' target="_blank" rel="noopener"' : "") + ">" + inner + "</a>";
    return '<button type="button" class="' + cls + '" data-crh="' + esc(o.act) + '">' + inner + "</button>";
  }
  function html(H){
    var R = data(H), N = R.N, mm = new Date(), m0 = mm.getHours() * 60 + mm.getMinutes();
    /* ① 교시 줄 */
    var day = (N.list || []).length ? '<nav class="crhDay" aria-label="오늘 내 수업">' + N.list.map(function(x){
      var st = x.start <= m0 && m0 < x.end ? "on" : x.end <= m0 ? "dn" : "", me = x.n === N.n && !st ? " me" : "";
      var body = (st === "on" ? '<span class="nw">● 지금</span>' : "") + "<b>" + x.n + "교시 " + esc(x.cls) + "</b><small>" + (st === "dn" ? "끝남" : pad(Math.floor(x.start / 60)) + ":" + pad(x.start % 60) + " ~ " + pad(Math.floor(x.end / 60)) + ":" + pad(x.end % 60)) + (x.chg ? " · 교체" : "") + "</small>";
      return x.c ? '<a class="' + st + me + '" href="apps/book/?c=' + x.c + '" title="' + esc(x.cls) + ' 교과서 열기">' + body + "</a>" : '<span class="' + st + me + '">' + body + "</span>";
    }).join("") + "</nav>" : "";
    /* ② 지금 수업 */
    var now;
    if(!N.has || !N.n){
      now = '<section class="crhNow none" aria-label="수업">' + owl() + '<div class="nb"><span class="k">' + (N.has && N.count ? "오늘 수업" : "수업") + '</span><h1>' + (N.has && N.count ? "오늘 수업을 모두 마쳤어요" : !N.has ? "시간표가 아직 이 칠판에 없어요" : "오늘은 수업이 없어요") + "</h1>"
        + '<div class="chips"><span>' + (N.has ? "다른 반 수업도 교과서에서 열 수 있어요" : "내 기기에서 시간표를 넣으면 다음 수업이 여기에 나와요") + '</span></div></div><div class="go"><a class="crhGo" href="apps/book/">' + ic("notebook", 22) + "교과서 열기</a></div></section>";
    }else{
      var k = (N.cur ? "● 지금 " : "다음 ") + N.n + "교시 · " + esc(N.cls) + (N.subj ? " " + esc(N.subj) : "") + (N.chg ? ' <span class="chg">수업 교체</span>' : "");
      var ttl = R.uname ? esc(R.uname) : "", les = R.lesson ? (R.pos + 1) + "차시 " + esc(R.lesson) : (N.prog && N.prog.now ? esc(N.prog.now) : "");
      var h1 = ttl && les ? ttl + " · " + les : ttl || les || esc(N.cls) + " 수업";
      var chips = [];
      if(R.doneToday) chips.push("오늘 차시는 진행 완료로 적혀 있어요");
      if(R.page) chips.push(R.pageDay === R.td ? "오늘 p." + R.page + "까지 했어요" : "지난 시간 p." + R.page + "에서 멈춤");
      if(!R.page && !R.lesson) chips.push("교과서에서 [오늘 수업 끝]을 누르면 다음 시간 여기서 이어요");
      var left = N.cur ? '<div class="lt">남은 시간 <b>' + N.left + "분</b></div>" : '<div class="lt">' + (N.left <= 180 ? "<b>" + N.left + "분</b> 뒤 시작" : esc(N.t) + " 시작") + "</div>";
      var go = R.c ? '<a class="crhGo" href="apps/book/?c=' + R.c + '">' + (N.cur ? "수업 시작" : esc(N.cls) + " 교과서") + (R.page ? " · p." + R.page : "") + ic("arrow", 22) + "</a>" : '<a class="crhGo" href="apps/book/">' + ic("notebook", 22) + "교과서 열기</a>";
      now = '<section class="crhNow' + (N.cur ? " cur" : "") + '" aria-label="지금 수업">' + owl() + '<div class="nb"><span class="k">' + k + "</span><h1>" + h1 + "</h1>"
        + (chips.length ? '<div class="chips">' + chips.map(function(x){ return "<span>" + x + "</span>"; }).join("") + "</div>" : "") + '</div><div class="go">' + left + go + "</div></section>";
    }
    /* ③ 이번 차시 자료 */
    var T = [], cq = R.c ? "?c=" + R.c : "";
    T.push({ic: "notebook", t: "교과서", s: R.page ? "p." + R.page + "부터 이어서" : "그 반 교과서 열기", href: "apps/book/" + cq});
    T.push(R.res.length ? {ic: "clip", t: "차시 자료", s: R.res.length + "개 · " + R.res.slice(0, 2).map(function(r){ return r.t || host(r.u); }).join(", "), act: "res"}
      : {ic: "clip", t: "차시 자료", s: "교과서 화면의 📎 자료에서 쪽마다 넣어 두면 여기 나와요", act: "res", empty: true});
    T.push(R.boards.length === 1 ? {ic: "pagefold", t: "한 장 수업", s: R.boards[0].title || "이 단원 판", href: "apps/onepage/?b=" + encodeURIComponent(R.boards[0].id)}
      : R.boards.length ? {ic: "pagefold", t: "한 장 수업", s: "이 단원 판 " + R.boards.length + "개", act: "boards"}
      : {ic: "pagefold", t: "한 장 수업", s: R.boardsAll ? "제목에 단원 이름을 넣으면 여기 바로 · 판 " + R.boardsAll + "개" : "아직 만든 판이 없어요", href: "apps/onepage/", empty: !R.boardsAll});
    T.push(R.sites.length ? {ic: "link", t: "수업용 사이트", s: R.sites.length + "개 · " + R.sites.slice(0, 2).map(function(x){ return x.t || host(x.u); }).join(", "), act: "sites"}
      : {ic: "link", t: "수업용 사이트", s: "자주 가는 사이트에서 '수업용'으로 넣으면 여기 나와요", act: "sites", empty: true});
    var uq = R.code ? "?u=" + R.code : "", mt = 0;
    if(tool("lessonkit")){ var LK = window.TT_LESSONKIT && TT_LESSONKIT.units ? Object.keys(TT_LESSONKIT.units) : ["PRIME", "PYTH", "QE"], lk = R.code && LK.indexOf(R.code) >= 0;   // 수업 길은 아직 견본 단원만
      T.push({ic: "map", t: "수업 길", s: lk ? "이 단원 45분 6단계" : "45분 6단계 · 견본 단원", href: "apps/lessonkit/" + (lk ? uq : "")}); mt++; }
    if(tool("mlab")){ var lab = window.TT_MTOOLS && R.code ? TT_MTOOLS.lab(R.code) : ""; T.push({ic: "compass", t: "수학 실험실", s: lab ? "이 단원 실험 바로" : "학년별 실험 20개", href: "apps/mlab/" + (lab ? "#" + lab : "")}); mt++; }
    if(tool("concept")){ T.push({ic: "open", t: "개념 카드", s: R.code ? "이 단원 개념 크게" : "단원 카드 25장", href: "apps/concept/" + uq}); mt++; }
    if(mt && window.TT_MTOOLS && R.code){ var rc = (TT_MTOOLS.REC[R.code] || [])[0], ap = rc && TT_MTOOLS.APPS[rc[0]]; if(ap) T.push({ic: "chart", t: ap.n, s: rc[1], href: ap.u, ext: true}); }
    var cols = T.length > 4 ? 4 : T.length;
    var mats = '<section class="crhMat" aria-label="이번 차시 자료"><div class="hd"><h2>이번 차시 자료</h2><span>' + (R.uname ? esc(R.uname) + "에 맞춰 모았어요" : "교과서와 만들어 둔 자료") + "</span></div>"
      + '<div class="grid" style="--cols:' + cols + '">' + T.map(tile).join("") + "</div></section>";
    /* ④ 교실 도구 */
    var cc = R.c ? "&c=" + R.c : "";   // v2.196.1 교실 도구도 이 반으로 열기
    var tools = [["hourglass", "타이머", "apps/class/?t=timer" + cc], ["numbers", "번호 뽑기", "apps/class/?t=pick" + cc], ["board", "칠판", "apps/class/?t=board" + cc], ["medal", "모둠 점수", "apps/class/?t=score" + cc], ["megaphone", "소음 신호등", "apps/class/?t=noise" + cc], ["qr", "학생 QR", "apps/stuprog/"], ["game", "수학 놀이터", "apps/play/"]]
      .filter(function(x, i){ return i < 5 ? tool("class") : i === 5 ? tool("stuprog") : tool("play"); });   // v2.198 놀이터도 교실 도구 줄에(가장 많이 쓰는 도구)
    var tl = tools.length ? '<nav class="crhTools" aria-label="교실 도구" style="--crt:' + tools.length + '">' + tools.map(function(x){ return '<a href="' + x[2] + '">' + ic(x[0], 28) + "<span>" + x[1] + "</span></a>"; }).join("") + "</nav>" : "";
    /* ⑤ 이 반 한눈에 */
    var side = "";
    if(R.c){
      var steps = "";
      if(R.unit && R.unit.les.length){
        steps = '<div class="crhSec"><h3>' + ic("target", 18) + "이 반 진도" + (R.uname ? " · " + esc(R.uname) : "") + '</h3><div class="steps">' + R.unit.les.map(function(l, i){ return '<span class="' + (i < R.pos ? "dn" : i === R.pos ? "on" : "") + '" title="' + esc((i + 1) + "차시 " + l) + '"></span>'; }).join("") + "</div>"
          + "<p>" + R.unit.les.length + "차시 중 " + (R.allDone ? "모두 마쳤어요" : "이번이 " + (R.pos + 1) + "차시예요") + (R.page ? ". 지난 시간 p." + R.page + "에서 멈췄어요" : "") + ".</p></div>";
      }else steps = '<div class="crhSec"><h3>' + ic("target", 18) + '이 반 진도</h3><p class="muted">수업 기록장에 차시 목록을 넣으면 이 단원 진도가 칸으로 보여요.</p></div>';
      var mx = Math.max.apply(null, R.scores.map(function(x){ return +x.score || 0; }).concat([0]));
      var sc = '<div class="crhSec"><div class="hr"><h3>' + ic("medal", 18) + '모둠 점수</h3><a href="apps/class/?t=score' + cc + '">점수판 열기</a></div>'
        + (mx > 0 ? R.scores.slice(0, 6).map(function(x){ var v = +x.score || 0; return '<div class="bar"><span class="nm">' + esc(x.name) + '</span><span class="tr"><i style="width:' + Math.round(v / mx * 100) + '%"></i></span><b>' + v + "</b></div>"; }).join("") : '<p class="muted">아직 점수가 없어요.</p>') + "</div>";
      var pk = '<div class="crhSec"><div class="hr"><h3>' + ic("numbers", 18) + '공평 뽑기</h3><a href="apps/class/?t=pick' + cc + '">번호 뽑기 열기</a></div>'
        + (R.nos.length ? '<div class="big"><b>' + R.never + "명</b><span>아직 한 번도 안 뽑혔어요 (" + R.nos.length + "명 중)</span></div>" : '<p class="muted">명렬표가 이 칠판에 오면 셀 수 있어요.</p>') + "</div>";
      var ex = R.exam ? '<div class="crhEx">' + ic("calendar", 22) + "<div><b>" + esc(R.exam.t) + " " + (R.exam.dd ? "D-" + R.exam.dd : "오늘") + " · " + (+R.exam.d.slice(5, 7)) + "월 " + (+R.exam.d.slice(8, 10)) + "일</b>"
        + (R.exam.left != null ? "<span>시험 전 이 반 수업이 오늘 빼고 " + R.exam.left + "시간 남았어요</span>" : "") + "</div></div>" : "";
      var seatOk = R.ci && R.ci.seat && R.ci.seat.s;
      var ci = R.ci ? '<div class="crhSec ci"><h3>' + ic("desks", 18) + "학급 정보 <small>" + hm(R.ci.at) + " 기준 · 담임이 열어 둔 반</small></h3><p>" + (N.cur ? "이 시간" : "오늘") + " 자리에 없는 학생 <b>" + R.ci.out.length + "명</b></p></div>" : "";
      var btn = '<div class="crhBtns"><button type="button" data-crh="seat"' + (seatOk ? "" : ' aria-disabled="true"') + ">" + ic("desks", 20) + "자리표" + "</button>"
        + (tool("group") ? '<a href="apps/group/">' + ic("group", 20) + "모둠 편성</a>" : "") + "</div>";
      side = '<aside class="crhSide" aria-label="이 반 한눈에"><h2>' + ic("group", 22) + "이 반 한눈에 · " + esc((N.list || []).filter(function(x){ return x.c === R.c; }).map(function(x){ return x.cls; })[0] || (R.g + "-" + (R.c % 100))) + "</h2>"
        + steps + sc + pk + ci + ex + btn + '<div class="ft">' + ic("eye", 16) + "상담·생기부·내 메모는 교실 기기에 나오지 않아요</div></aside>";
    }
    var pv = PREVIEW && !TT.classroom ? '<div class="crhPv">' + ic("eye", 16) + '교실 기기 홈 미리 보기 · <a href="./">돌아가기</a></div>' : "";
    last = R;
    return pv + day + '<div class="crhBody' + (side ? "" : " solo") + '"><div class="crhMain">' + now + mats + tl + "</div>" + side + "</div>";
  }

  /* ── 누르기: 목록 창 ── */
  var last = null;
  function dlg(title, body){
    var old = document.querySelector(".crhDlg"); if(old) old.remove();
    var d = document.createElement("div"); d.className = "crhDlg"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", title);
    d.innerHTML = '<div class="box"><div class="hd"><h2>' + esc(title) + '</h2><button type="button" class="x" aria-label="닫기">✕</button></div><div class="bd">' + body + "</div></div>";
    function close(){ d.remove(); document.removeEventListener("keydown", key); }
    function key(e){ if(e.key === "Escape") close(); }
    d.addEventListener("click", function(e){ if(e.target === d || e.target.closest(".x")) close(); });
    document.addEventListener("keydown", key); document.body.appendChild(d);
    var f = d.querySelector(".x"); if(f) f.focus();
  }
  function links(L, pg){
    return L.length ? '<div class="ls">' + L.map(function(x){ return '<a href="' + esc(x.u) + '" target="_blank" rel="noopener">' + (pg && x.p0 ? '<span class="pp">p.' + x.p0 + (x.p1 && x.p1 !== x.p0 ? "~" + x.p1 : "") + "</span>" : "") + "<b>" + esc(x.t || host(x.u)) + "</b><small>" + esc(host(x.u)) + "</small></a>"; }).join("") + "</div>" : "";
  }
  function act(a){
    var R = last; if(!R) return;
    if(a === "res") return dlg("차시 자료" + (R.uname ? " · " + R.uname : ""), links(R.res, true) || '<p class="muted">아직 이 단원에 넣은 자료가 없어요. 교과서 화면 위쪽의 📎 자료에서 쪽 범위마다 영상·활동지 주소를 넣어 두면 여기 모여요.</p>');
    if(a === "sites") return dlg("수업용 사이트", links(R.sites) || '<p class="muted">아직 없어요. 내 기기에서 자주 가는 사이트에 사이트를 넣고 \'수업용\'으로 고르면 이 칠판에도 와요. 업무용·개인용은 오지 않아요.</p>');
    if(a === "boards") return dlg("한 장 수업 · " + (R.uname || "이 단원"), '<div class="ls">' + R.boards.map(function(b){ return '<a href="apps/onepage/?b=' + encodeURIComponent(b.id) + '"><b>' + esc(b.title || "제목 없는 판") + "</b><small>" + ((b.blocks || []).length) + "칸</small></a>"; }).join("") + "</div>");
    if(a === "seat"){
      var Z = R.ci && R.ci.seat;
      if(!Z || !Z.s) return dlg("자리표", '<p class="muted">담임 선생님이 교실 칠판에서 학급 정보를 열어 두고, 제 기기(교무실 PC)에서 쌤 노트를 한 번 열면 이 반 자리표가 번호로 와요.</p>');
      return dlg("자리표 · " + (R.ci.label || "") + " (" + hm(R.ci.at) + " 기준)", '<div class="crhSeat" style="grid-template-columns:repeat(' + (+Z.c || 6) + ',1fr)">' + Z.s.map(function(n){ return n ? '<span class="' + (R.ci.out.indexOf(n) >= 0 ? "x" : "") + '">' + n + "</span>" : '<span class="e"></span>'; }).join("") + "</div>"
        + '<p class="muted">노란 칸은 지금 자리에 없는 번호예요. 이름은 칠판에 나오지 않아요. 앞쪽이 교탁이에요.</p>');
    }
  }
  function bind(root){
    if(root.__crh) return; root.__crh = 1;
    root.addEventListener("click", function(e){ var b = e.target.closest("[data-crh]"); if(!b || !root.contains(b)) return; e.preventDefault(); if(b.getAttribute("aria-disabled") === "true" && b.dataset.crh !== "seat") return; act(b.dataset.crh); });
  }
  /* 수학 꾸러미의 '수학 앱' 추천표가 홈에 없으면 한 번 불러와 다시 그림 */
  function need(){
    if(window.TT_MTOOLS || need.go || !tool("mlab")) return; need.go = 1;
    var s = document.createElement("script"); s.src = "shared/mathtools.js?v=" + (TT.VERSION || ""); s.onload = function(){ try{ window.dispatchEvent(new Event("tt-home-change")); }catch(e){} }; document.head.appendChild(s);
  }

  /* ── 내 기기: 오늘 들어가는 반의 학급 정보에서 번호만 → tt_ciroom_v1 (보관함으로 교실 기기에) ── */
  function ciPrefetch(){
    if(TT.classroom || !window.crypto || !crypto.subtle) return;
    var B = G("tt_board_v1") || {}; if(!B.url || !B.pw) return;
    var vt = false; try{ vt = !!localStorage.getItem("ttv_vault") && localStorage.getItem("ttv_device") !== "classroom"; }catch(e){} if(!vt) return;   // 보관함을 쓰는 내 기기만
    var d = new Date(), w = d.getDay(), m = d.getHours() * 60 + d.getMinutes(); if(w < 1 || w > 5 || m < 450 || m > 1020) return;
    var td = ymd(d), O = G("tt_ciroom_v1"); if(O && O.d === td && Date.now() - (O.at || 0) < 15 * 60000) return;
    var cs = []; try{ TT.timetable.day(d).forEach(function(s){ var c = +s.cls; if(c > 100 && cs.indexOf(c) < 0) cs.push(c); }); }catch(e){}
    if(!cs.length || !window.TT_CIVIEW){ if(cs.length && !ciPrefetch.ld){ ciPrefetch.ld = 1; var sc = document.createElement("script"); sc.src = "shared/ciview.js?v=" + (TT.VERSION || ""); sc.onload = ciPrefetch; document.head.appendChild(sc); } return; }
    var firstOf = O && O.d === td ? (O.seen || {}) : {}, out = {d: td, at: Date.now(), cls: {}, seen: {}};
    function post(o){ return fetch(B.url, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify(Object.assign({action: "ci"}, o))}).then(function(r){ return r.json(); }).then(function(r){ if(!r || !r.ok) throw new Error((r && r.error) || "오류"); return r; }); }
    Promise.all(cs.map(function(c){
      return TT_CIVIEW.derive(B.pw, c, td).then(function(x){ return post({op: "get", id: x.id, first: !firstOf[c]}).then(function(r){ return TT_CIVIEW.open(r.blob, x.k); }); })
        .then(function(D){
          out.seen[c] = 1;
          out.cls[c] = {label: String(D.label || "").slice(0, 20), until: +D.until || 0,   // 이름(st)은 가져오지 않음
            seat: D.seat && Array.isArray(D.seat.s) ? {c: +D.seat.c || 6, s: D.seat.s.map(function(n){ return +n || 0; })} : null,
            abs: (D.abs || []).map(function(a){ return {n: +a.n, all: !!a.all, p: (a.p || []).map(Number)}; })};
        }, function(){});
    })).then(function(){
      var old = O && O.d === td ? JSON.stringify(O.cls) : "";
      if(old === JSON.stringify(out.cls) && O) { O.at = out.at; O.seen = Object.assign({}, O.seen, out.seen); TT.store.set("tt_ciroom_v1", O); return; }
      TT.store.set("tt_ciroom_v1", out);
    });
  }

  window.TT_CRHOME = {on: on, preview: function(){ return PREVIEW; }, html: function(H){ need(); return html(H); }, bind: bind, data: data, guess: guess};
  setTimeout(ciPrefetch, 4000); setInterval(ciPrefetch, 15 * 60000);
})();
