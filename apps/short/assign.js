/* 쌤 노트 · 🧩 희망 배정 (apps/short 화면 안, v2.177 · PLAN_희망배정) — 동아리·영역·숙소를 학생 희망(1~3지망·같이 갈 친구)으로 자동 배정
   TTASSIGN.mount(el, ctx)  ctx = TTVOTE와 같음 {post, root, schoolPart, makeShort, link, bigU, qr, esc, copy, toast, err}
   · 서버(board/Poll.gs 배정 부분)에는 영역 이름·정원과 '번호별 지망'만 감(이름·성별 없음). 계산은 이 기기에서(assign-core.js).
   · 이름·성별·금지/고정 조건·열쇠·결과는 이 기기(tt_assign_v1)에만. 결과를 올리면 서버의 지망 기록은 지워짐. */
(function(){
  "use strict";
  var KEY = "tt_assign_v1", S = null, ctx = null, box = null, cur = null, timer = null, stage = null, D = null, st = null, view = null;
  var CORE = window.TTASSIGNCORE;
  var TPL = {
    club: {n: "동아리·영역", title: "", areas: [["", 6], ["", 6], ["", 6], ["", 6], ["", 6]], R: 3, grp: 2, gen: false},
    room: {n: "숙소 방", title: "", areas: [["1호실", 4], ["2호실", 4], ["3호실", 4], ["4호실", 4], ["5호실", 4], ["6호실", 4], ["7호실", 4]], R: 0, grp: 3, gen: true},
    free: {n: "직접", title: "", areas: [["", 5], ["", 5]], R: 2, grp: 1, gen: false}
  };
  var HOW = {r1: "1지망", r2: "2지망", r3: "3지망", r4: "4지망", r5: "5지망", g1: "1지망·친구와", g2: "2지망·친구와", g3: "3지망·친구와", g4: "4지망·친구와", g5: "5지망·친구와", g0: "남는 자리·친구와", fill: "남는 자리", nosub: "미제출·남는 자리", lock: "🔒 고정", none: "자리 없음"};
  function store(){ if(!S){ S = TT.store.get(KEY, null) || {}; if(!Array.isArray(S.mine)) S.mine = []; } return S; }
  function save(){ TT.store.set(KEY, S); }
  function esc(s){ return ctx.esc(s); }
  function stop(){ clearInterval(timer); timer = null; }
  function classes(){ try{ return TT.roster.classes().filter(function(c){ return c.students && c.students.length; }); }catch(e){ return []; } }
  function homeId(){ try{ var h = TT.roster.home(); return h ? h.id : ""; }catch(e){ return ""; } }
  function fresh(k){
    var t = TPL[k], cl = classes(), hid = homeId(), c = cl.filter(function(x){ return x.id === hid; })[0] || cl[0] || null;
    return {tpl: k, title: t.title, cid: c ? c.id : "", areas: t.areas.map(function(a){ return {n: a[0], c: a[1], g: a[2] || ""}; }), R: t.R, grp: t.grp, gen: t.gen, N: c ? c.students.length : 28, auto: true};
  }
  function rosterOf(id){ var cl = classes(); return cl.filter(function(x){ return x.id === id; })[0] || null; }
  function names(it){ var r = rosterOf(it.cid), m = {}; if(r) r.students.forEach(function(s){ m[s.no] = s.name; }); return m; }
  function mount(el, c){ ctx = c; box = el; store(); stop(); if(!D) D = fresh("club"); cur ? manage() : form(); }
  function cap(){ return D.areas.reduce(function(t, a){ return t + (+a.c || 0); }, 0); }
  function capNote(){ var c = cap(); return c >= D.N ? "✅ 자리 " + c + " / 학생 " + D.N + "명" : "⚠️ 자리 " + c + " < 학생 " + D.N + "명 · 정원을 늘려 주세요"; }

  /* ── 만들기 ── */
  function form(){
    stop(); cur = null;
    var h = '<div class="two"><section class="box votbox"><h2><i class=tti data-ic=game></i>새 희망 배정</h2><div class="splchips" id="aTp">' + Object.keys(TPL).map(function(k){ return '<button type="button" class="btn" data-tp="' + k + '" aria-pressed="' + (D.tpl === k) + '">' + TPL[k].n + "</button>"; }).join("") + "</div>"
      + '<label>제목<input id="aT" maxlength="60" placeholder="예: 창체 동아리 배정" value="' + esc(D.title) + '"></label>'
      + (classes().length > 1 ? '<label>반<select id="aCl">' + classes().map(function(c){ return '<option value="' + esc(c.id) + '"' + (c.id === D.cid ? " selected" : "") + ">" + (c.id === homeId() ? "★ " : "") + esc(c.name) + "</option>"; }).join("") + "</select></label>" : "")
      + '<label>영역 · 정원 <span class="hint">' + (D.gen ? "방마다 남·여를 정해요(성별은 이 기기에만)" : "정원 합계가 학생 수 이상이어야 해요") + "</span></label>"
      + D.areas.map(function(a, i){ return '<div class="asgar"><input data-an="' + i + '" maxlength="20" placeholder="영역 ' + (i + 1) + ' 이름" value="' + esc(a.n) + '"><input data-ac="' + i + '" type="number" min="1" max="60" value="' + a.c + '" title="정원">'
        + (D.gen ? '<select data-ag="' + i + '"><option value="">공용</option><option value="남"' + (a.g === "남" ? " selected" : "") + '>남</option><option value="여"' + (a.g === "여" ? " selected" : "") + ">여</option></select>" : "")
        + '<button type="button" class="btn" data-ad="' + i + '" title="빼기"' + (D.areas.length <= 2 ? " disabled" : "") + ">✕</button></div>"; }).join("")
      + '<div class="go" style="justify-content:flex-start"><button class="btn" type="button" id="aAdd"' + (D.areas.length >= 14 ? " disabled" : "") + '>＋ 영역 더하기</button><label class="votck"><input type="checkbox" id="aGen"' + (D.gen ? " checked" : "") + '> 남·여 구분 쓰기</label></div>'
      + '<div class="hint" id="aCap">' + capNote() + "</div></section>"
      + '<section class="box votbox"><label>지망 수<div class="splchips" id="aR">' + [0, 1, 2, 3, 4, 5].map(function(n){ return '<button type="button" class="btn" data-r="' + n + '" aria-pressed="' + (D.R === n) + '">' + (n === 0 ? "고르지 않기" : n + "지망") + "</button>"; }).join("") + "</div></label>"
      + '<div class="hint">' + (D.R === 0 ? "영역 없이 친구 희망만 받아요 (숙소 방 짜기)" : "1지망이 가장 우선이에요. 정원이 넘치는 영역만 추첨해요.") + "</div>"
      + '<label>같이 지원 <span class="hint">서로 번호를 적은 친구끼리만 묶여요</span><div class="splchips" id="aG">' + [[1, "안 함"], [2, "친구 1명"], [3, "친구 2명"]].map(function(x){ return '<button type="button" class="btn" data-g="' + x[0] + '" aria-pressed="' + (D.grp === x[0]) + '">' + x[1] + "</button>"; }).join("") + "</div></label>"
      + '<div class="votrow"><label>받을 학생 수<input id="aN" type="number" min="2" max="200" value="' + D.N + '"></label></div>'
      + '<label class="votck"><input type="checkbox" id="aAu"' + (D.auto ? " checked" : "") + '> 모두 내면 바로 마감</label>'
      + '<div class="err" id="aErr"></div><div class="go"><button class="btn primary" type="button" id="aMk">만들고 QR 띄우기</button></div>'
      + '<p class="hint"><i class=tti data-ic=lock></i>서버에는 이름 없이 번호별 지망만 가고, 결과를 올리면 지워져요 · 마감 전에는 같은 번호로 다시 들어와 고칠 수 있어요 · 자리가 모자라면 지망 순서대로 추첨해요(씨앗 값이 남아 다시 확인할 수 있어요)</p>'
      + '<h2 style="margin-top:6px">내가 만든 배정</h2>' + mineHtml() + "</section></div>";
    box.innerHTML = h;
    var q = function(s){ return box.querySelectorAll(s); };
    q("[data-tp]").forEach(function(b){ b.onclick = function(){ D = fresh(b.dataset.tp); form(); }; });
    box.querySelector("#aT").oninput = function(){ D.title = this.value; };
    var cl = box.querySelector("#aCl"); if(cl) cl.onchange = function(){ D.cid = cl.value; var r = rosterOf(D.cid); if(r) D.N = r.students.length; form(); };
    q("[data-an]").forEach(function(i){ i.oninput = function(){ D.areas[+i.dataset.an].n = i.value; }; });
    q("[data-ac]").forEach(function(i){ i.oninput = function(){ D.areas[+i.dataset.ac].c = Math.max(1, Math.min(60, +i.value || 1)); box.querySelector("#aCap").textContent = capNote(); }; });
    q("[data-ag]").forEach(function(i){ i.onchange = function(){ D.areas[+i.dataset.ag].g = i.value; }; });
    q("[data-ad]").forEach(function(b){ b.onclick = function(){ D.areas.splice(+b.dataset.ad, 1); form(); }; });
    box.querySelector("#aAdd").onclick = function(){ var l = D.areas[D.areas.length - 1]; D.areas.push({n: "", c: l ? l.c : 5, g: l ? l.g : ""}); form(); };
    box.querySelector("#aGen").onchange = function(){ D.gen = this.checked; if(!D.gen) D.areas.forEach(function(a){ a.g = ""; }); form(); };
    q("[data-r]").forEach(function(b){ b.onclick = function(){ D.R = +b.dataset.r; form(); }; });
    q("[data-g]").forEach(function(b){ b.onclick = function(){ D.grp = +b.dataset.g; form(); }; });
    box.querySelector("#aN").oninput = function(){ D.N = Math.max(2, Math.min(200, +this.value || 2)); box.querySelector("#aCap").textContent = capNote(); };
    box.querySelector("#aAu").onchange = function(){ D.auto = this.checked; };
    box.querySelector("#aMk").onclick = make;
    q("[data-open]").forEach(function(b){ b.onclick = function(){ cur = store().mine.filter(function(x){ return x.id === b.dataset.open; })[0]; view = null; manage(); }; });
  }
  function mineHtml(){
    var L = store().mine.slice().reverse();
    if(!L.length) return '<div class="hint">아직 만든 배정이 없어요. 종류를 고르고 [만들고 QR 띄우기]를 눌러 보세요.</div>';
    return '<div class="splist" style="max-height:132px">' + L.map(function(x){ return '<button type="button" class="splitem" data-open="' + esc(x.id) + '"><b>' + esc(x.title) + "</b><small>" + esc(x.at || "") + " · " + x.areas.length + "개 영역" + (x.pubAt ? " · 발표함" : "") + "</small></button>"; }).join("") + "</div>";
  }
  function specOf(){
    if(!D.title.trim()) return {e: "제목을 적어 주세요."};
    if(D.areas.some(function(a){ return !a.n.trim(); })) return {e: "영역 이름을 모두 적어 주세요."};
    if(cap() < D.N) return {e: "정원 합계(" + cap() + ")가 학생 수(" + D.N + ")보다 적어요."};
    if(D.R > D.areas.length) return {e: "지망 수가 영역 수보다 많아요."};
    var r = rosterOf(D.cid), tn = Math.max(D.N, r ? r.students.length : 0);
    return {title: D.title.trim(), areas: D.areas.map(function(a){ return {n: a.n.trim().slice(0, 20), c: a.c, g: a.g || ""}; }), R: D.R, grp: D.grp, N: D.N, tn: tn, auto: D.auto, cid: D.cid};
  }
  function create(sp){
    return ctx.post({action: "assign", op: "new", title: sp.title, areas: sp.areas.map(function(a){ return {n: a.n, c: a.c}; }), R: sp.R, N: sp.N, tn: sp.tn, grp: sp.grp, auto: sp.auto}).then(function(r){
      var target = ctx.root + "p/?" + ctx.schoolPart() + "&i=" + r.id + "&v=2";
      return ctx.makeShort(target, "[배정] " + sp.title).then(function(code){
        var it = {id: r.id, key: r.key, title: sp.title, code: code, areas: sp.areas, R: sp.R, grp: sp.grp, N: sp.N, tn: sp.tn, auto: sp.auto, cid: sp.cid, gen: {}, bans: [], lock: {}, result: null, at: new Date().toLocaleString("ko-KR", {month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit"})};
        store().mine.push(it); save(); return it;
      });
    });
  }
  function make(){
    var e = box.querySelector("#aErr"), b = box.querySelector("#aMk"); e.textContent = "";
    var sp = specOf(); if(sp.e){ e.textContent = sp.e; return; }
    b.disabled = true; b.textContent = "만드는 중…";
    create(sp).then(function(it){ D = fresh(D.tpl); cur = it; view = null; manage(); openStage(it); })
      .catch(function(x){ var m = ctx.err(x); e.textContent = /지원하지 않는 요청/.test(m) ? "업무판 서버에 희망 배정 기능이 아직 없어요 (관리자: BOARD_SETUP.md의 '희망 배정' · Poll.gs 바꾸고 doPost 표에 한 줄, 새 버전 배포)." : m; b.disabled = false; b.textContent = "만들고 QR 띄우기"; });
  }

  /* ── 한 배정 관리 ── */
  function res(it){ return ctx.post({action: "assign", op: "res", id: it.id, key: it.key}); }
  function closeIt(it){ return ctx.post({action: "assign", op: "set", id: it.id, key: it.key, close: true}).catch(function(x){ ctx.toast(ctx.err(x)); }); }
  function manage(){
    stop(); var it = cur; if(!it){ form(); return; }
    if(it.result){ resultView(); return; }
    box.innerHTML = '<section class="box splres"><div class="top"><button class="btn" type="button" id="mBack">← 내 배정</button><h2 style="flex:1">' + esc(it.title) + '</h2></div><div id="mBody" class="splbody"><div class="empty">불러오는 중…</div></div>'
      + '<div class="go" style="justify-content:flex-start;flex-wrap:wrap"><button class="btn primary" type="button" id="mStage"><i class=tti data-ic=board></i>칠판 화면 열기</button><button class="btn" type="button" id="mQR"><i class=tti data-ic=phone></i>QR 크게</button><button class="btn" type="button" id="mRun"><i class=tti data-ic=check></i>마감하고 배정하기</button><button class="btn" type="button" id="mDel">지우기</button></div></section>';
    box.querySelector("#mBack").onclick = function(){ cur = null; form(); };
    box.querySelector("#mStage").onclick = function(){ openStage(it); };
    box.querySelector("#mQR").onclick = function(){ ctx.bigU(ctx.link(it.code), it.title); };
    box.querySelector("#mRun").onclick = function(){ var b = this; if(b.dataset.sure !== "1" && st && st.state !== "closed" && st.n < st.N){ b.dataset.sure = "1"; b.textContent = st.n + "/" + st.N + "명만 냈어요 · 정말 마감하고 배정?"; return; } b.disabled = true; closeIt(it).then(function(){ runAssign(it); }); };
    box.querySelector("#mDel").onclick = function(){ var b = this; if(b.dataset.sure !== "1"){ b.dataset.sure = "1"; b.textContent = "정말 지우기 (결과도 지워져요)"; return; }
      ctx.post({action: "assign", op: "set", id: it.id, key: it.key, del: true}).then(function(){ store().mine = store().mine.filter(function(x){ return x.id !== it.id; }); save(); cur = null; form(); }).catch(function(x){ ctx.toast(ctx.err(x)); }); };
    poll(); timer = setInterval(function(){ if(document.hidden) return; if(!box.querySelector("#mBody")) return stop(); poll(); }, 4000);
  }
  function poll(){
    var it = cur; if(!it || it.result) return;
    res(it).then(function(r){
      st = r; var h = box.querySelector("#mBody"); if(!h) return stop();
      var lab = r.state === "closed" ? "🔴 마감 · 배정할 수 있어요" : "🟢 받는 중";
      h.innerHTML = '<div class="votbig"><b>' + r.n + "</b> / " + r.N + " 명 제출</div><div class=\"votpg\"><i style=\"width:" + Math.min(100, r.n / Math.max(1, r.N) * 100) + '%"></i></div><div class="splrn">' + lab + "</div>"
        + '<div class="votnums">' + Array.apply(null, Array(it.tn)).map(function(_, i){ var on = (r.used || []).indexOf(i + 1) >= 0; return '<span class="' + (on ? "on" : "") + '">' + (i + 1) + "</span>"; }).join("") + "</div>"
        + '<div class="hint">초록 번호는 낸 학생이에요. 제출 번호 칸이 비어 있는 학생에게 알려 주세요. 마감 전에는 지망을 볼 수 없어요.</div>';
    }).catch(function(x){ var h = box.querySelector("#mBody"); if(h) h.innerHTML = '<div class="empty">' + esc(ctx.err(x)) + "</div>"; stop(); });
  }
  /* 마감 뒤: 번호별 지망 받기 → 계산 */
  function specFor(it, rows, seed){
    var by = {}; rows.forEach(function(r){ by[r.no] = r; });
    var students = []; for(var n = 1; n <= it.tn; n++){ var r = by[n]; students.push({no: n, g: (it.gen || {})[n] || "", s: !!r, p: r ? r.p : [], f: r ? r.f : []}); }
    return {areas: it.areas, R: it.R, grp: it.grp, students: students, seed: seed, lock: it.lock || {}, bans: it.bans || [], w: {}};
  }
  function absent(it){ return it.absent || []; }
  function runAssign(it){
    res(it).then(function(r){
      it.rows = r.rows || []; var sp = specFor(it, it.rows);
      /* 결석(빼기)한 번호는 계산에서 제외 */
      sp.students = sp.students.filter(function(s){ return absent(it).indexOf(s.no) < 0; });
      var out = CORE.solve(sp); it.result = {asg: out.asg, seed: out.seed, left: out.left, log: out.log}; save(); view = {sel: null}; manage();
    }).catch(function(x){ ctx.toast(ctx.err(x)); manage(); });
  }
  function recompute(it, newSeed, onlyLeft){
    var sp = specFor(it, it.rows || []); sp.students = sp.students.filter(function(s){ return absent(it).indexOf(s.no) < 0; });
    if(!newSeed) sp.seed = it.result.seed;
    if(onlyLeft){ var lk = {}; Object.keys(it.result.asg).forEach(function(n){ if(it.result.asg[n].a >= 0) lk[n] = it.result.asg[n].a; }); sp.lock = lk; }
    var out = CORE.solve(sp);
    if(onlyLeft) Object.keys(out.asg).forEach(function(n){ if(out.asg[n].how === "lock" && !(it.lock || {})[n]) out.asg[n].how = it.result.asg[n].how; });
    it.result = {asg: out.asg, seed: out.seed, left: out.left, log: out.log}; save(); view = {sel: null};
  }

  /* ── 결과 확인·수동 조정 ── */
  function nm(it, no){ var m = names(it); return no + (m[no] ? " " + m[no] : ""); }
  function chip(it, no, a){
    var x = it.result.asg[no], how = x ? x.how : "", g = (it.gen || {})[no] || "", lk = (it.lock || {})[no] != null;
    var bad = a >= 0 && it.areas[a].g && g && it.areas[a].g !== g;
    return '<button type="button" class="asgch' + (view && view.sel === no ? " sel" : "") + (bad ? " bad" : "") + '" data-h="' + esc(how) + '" data-ch="' + no + '" title="' + esc(HOW[how] || "") + '">' + (lk ? "🔒" : "") + esc(nm(it, no)) + (g ? "<sup>" + g + "</sup>" : "") + "</button>";
  }
  function resultView(){
    var it = cur, R = it.result, asg = R.asg, cnt = CORE.count(it.areas, asg), by = {};
    Object.keys(asg).forEach(function(n){ var a = asg[n].a; if(a >= 0) (by[a] = by[a] || []).push(+n); });
    var sc = {}; Object.keys(asg).forEach(function(n){ var h = asg[n].how; sc[h] = (sc[h] || 0) + 1; });
    var tot = Object.keys(asg).length, g1 = ((sc.r1 || 0) + (sc.g1 || 0)), g2 = (sc.r2 || 0) + (sc.g2 || 0);
    var h = '<section class="box splres votbox"><div class="top"><button class="btn" type="button" id="rBack">← 내 배정</button><h2 style="flex:1">' + esc(it.title) + " · 배정 결과</h2></div>"
      + '<div class="hint">' + (it.R > 0 ? "1지망 <b>" + g1 + "</b>명(" + Math.round(g1 / Math.max(1, tot) * 100) + "%) · 2지망 " + g2 + "명 · " : "") + "남는 자리 " + ((sc.fill || 0) + (sc.nosub || 0) + (sc.g0 || 0)) + "명 · 자리 없음 " + R.left.length + "명 · 씨앗 " + R.seed + (it.pubAt ? " · 📤 폰에 올렸어요(" + esc(it.pubAt) + ")" : "") + "</div>"
      + '<div class="asgw">' + it.areas.map(function(a, i){ var l = (by[i] || []).sort(function(x, y){ return x - y; }); return '<div class="asgc' + (cnt[i] > a.c ? " over" : "") + '" data-ar="' + i + '"><div class="asgh"><b>' + esc(a.n) + (a.g ? " <sup>" + a.g + "</sup>" : "") + "</b><span>" + cnt[i] + " / " + a.c + (cnt[i] > a.c ? " ⚠️ 정원 초과" : "") + "</span></div>" + l.map(function(n){ return chip(it, n, i); }).join("") + "</div>"; }).join("")
      + '<div class="asgc' + (R.left.length ? " over" : "") + '" data-ar="-1"><div class="asgh"><b><i class=tti data-ic=seats></i>자리 없음</b><span>' + R.left.length + "명</span></div>" + R.left.map(function(n){ return chip(it, n, -1); }).join("") + "</div></div>"
      + '<div class="hint" id="rHint">' + (view && view.sel ? esc(nm(it, view.sel)) + " 선택됨 → 옮길 영역 카드를 눌러요" : "학생(칩)을 누른 뒤 옮길 영역 카드를 누르면 옮겨져요. 옮긴 학생은 🔒 고정돼요.") + "</div>"
      + '<div class="go" style="justify-content:flex-start;flex-wrap:wrap"><button class="btn primary" type="button" id="rPub"><i class=tti data-ic=upload></i>확정하고 폰에 결과 올리기</button><button class="btn" type="button" id="rStage"><i class=tti data-ic=board></i>칠판 공개</button><button class="btn" type="button" id="rRe"><i class=tti data-ic=dice></i>다시 추첨</button><button class="btn" type="button" id="rVer" title="같은 씨앗으로 다시 계산해 결과가 같은지 확인"><i class=tti data-ic=search></i>다시 계산해 확인</button>'
      + (R.left.length ? '<button class="btn" type="button" id="rLeft">남은 자리만 다시 배정</button>' : "") + '<button class="btn" type="button" id="rLk"><i class=tti data-ic=lock></i>선택 고정/해제</button><button class="btn" type="button" id="rCp"><i class=tti data-ic=list></i>복사</button><button class="btn" type="button" id="rPr"><i class=tti data-ic=print></i>인쇄</button></div>'
      + '<details class="asgcond"' + ((it.bans || []).length || Object.keys(it.gen || {}).length || absent(it).length ? " open" : "") + '><summary><i class=tti data-ic=lock></i>선생님만 보는 조건 (학생에게 안 보이고 서버에도 안 가요)</summary>'
      + '<label>같이 두면 안 되는 번호 쌍 <input id="cBan" placeholder="예: 3-7, 5-9" value="' + esc((it.bans || []).map(function(b){ return b[0] + "-" + b[1]; }).join(", ")) + '"></label>'
      + '<label>빼기(결석·전학) 번호 <input id="cAb" placeholder="예: 12, 20" value="' + esc(absent(it).join(", ")) + '"></label>'
      + '<label>여학생 번호 <input id="cF" placeholder="예: 2, 5, 8 …" value="' + esc(Object.keys(it.gen || {}).filter(function(n){ return it.gen[n] === "여"; }).join(", ")) + '"></label><label>남학생 번호 <input id="cM" placeholder="예: 1, 3, 4 …" value="' + esc(Object.keys(it.gen || {}).filter(function(n){ return it.gen[n] === "남"; }).join(", ")) + '"></label>'
      + '<div class="hint">조건을 바꾸면 [다시 추첨]에 반영돼요. 남·여 구분 방에는 성별을 적어 주세요(모르면 비워 두면 어디든 가능).</div></details>'
      + '<div class="err" id="rErr"></div></section>';
    box.innerHTML = h;
    var q = function(s){ return box.querySelector(s); };
    q("#rBack").onclick = function(){ cur = null; form(); };
    box.querySelectorAll("[data-ch]").forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); var n = +b.dataset.ch; view = view || {}; view.sel = view.sel === n ? null : n; resultView(); }; });
    box.querySelectorAll("[data-ar]").forEach(function(c){ c.onclick = function(){ if(!view || !view.sel) return; moveTo(it, view.sel, +c.dataset.ar); }; });
    q("#rLk").onclick = function(){ if(!view || !view.sel){ ctx.toast("먼저 학생(칩)을 눌러요"); return; } var n = view.sel; it.lock = it.lock || {}; if(it.lock[n] != null) delete it.lock[n]; else if(it.result.asg[n].a >= 0) it.lock[n] = it.result.asg[n].a; save(); resultView(); };
    function readConds(){
      var pn = function(v){ return String(v || "").split(/[,，\s]+/).map(Number).filter(function(x){ return x >= 1 && x <= it.tn; }); };
      it.bans = String(q("#cBan").value).split(/[,，]/).map(function(p){ var m = p.match(/(\d+)\s*[-~]\s*(\d+)/); return m ? [+m[1], +m[2]] : null; }).filter(Boolean);
      it.absent = pn(q("#cAb").value); it.gen = {}; pn(q("#cM").value).forEach(function(n){ it.gen[n] = "남"; }); pn(q("#cF").value).forEach(function(n){ it.gen[n] = "여"; }); save();
    }
    q("#rRe").onclick = function(){ readConds(); recompute(it, true); resultView(); };
    q("#rVer").onclick = function(){ readConds(); var a = JSON.stringify(it.result.asg); recompute(it, false); var same = a === JSON.stringify(it.result.asg); resultView(); ctx.toast(same ? "✅ 같은 씨앗으로 다시 계산했더니 결과가 똑같아요 (조작 없음)" : "조건이 바뀌어서 결과가 달라졌어요"); };
    var lf = q("#rLeft"); if(lf) lf.onclick = function(){ readConds(); recompute(it, true, true); resultView(); };
    q("#rCp").onclick = function(){ ctx.copy(textOf(it)); ctx.toast("복사했어요 (한글·엑셀에 붙여 넣어요)"); };
    q("#rPr").onclick = function(){ printIt(it); };
    q("#rStage").onclick = function(){ openStage(it); };
    q("#rPub").onclick = function(){
      var b = this; if(it.result.left.length && b.dataset.sure !== "1"){ b.dataset.sure = "1"; b.textContent = "자리 없는 학생 " + it.result.left.length + "명이 있어요 · 그래도 올리기?"; return; }
      var over = CORE.count(it.areas, it.result.asg).some(function(c, i){ return c > it.areas[i].c; }); if(over && b.dataset.sure2 !== "1"){ b.dataset.sure2 = "1"; b.textContent = "정원 초과 영역이 있어요 · 그래도 올리기?"; return; }
      b.disabled = true; var a = {}; Object.keys(it.result.asg).forEach(function(n){ a[n] = it.result.asg[n].a; });
      ctx.post({action: "assign", op: "pub", id: it.id, key: it.key, a: a}).then(function(){ it.pubAt = new Date().toLocaleString("ko-KR", {month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit"}); save(); ctx.toast("📤 폰에서 번호를 누르면 결과가 보여요 · 서버의 지망 기록은 지웠어요"); resultView(); })
        .catch(function(x){ b.disabled = false; q("#rErr").textContent = ctx.err(x); });
    };
  }
  function moveTo(it, no, a){
    var cur0 = it.result.asg[no]; if(cur0.a === a){ view.sel = null; resultView(); return; }
    cur0.a = a; cur0.how = a >= 0 ? "lock" : "none"; it.lock = it.lock || {}; if(a >= 0) it.lock[no] = a; else delete it.lock[no];
    it.result.left = Object.keys(it.result.asg).filter(function(n){ return it.result.asg[n].a < 0; }).map(Number); view.sel = null; save(); resultView();
  }
  function textOf(it){
    var by = {}, m = names(it); Object.keys(it.result.asg).forEach(function(n){ var a = it.result.asg[n].a; (by[a] = by[a] || []).push(+n); });
    var s = it.areas.map(function(a, i){ return a.n + " (" + (by[i] || []).length + "/" + a.c + ")\t" + (by[i] || []).sort(function(x, y){ return x - y; }).map(function(n){ return n + (m[n] ? " " + m[n] : ""); }).join(", "); }).join("\n");
    if((by[-1] || []).length) s += "\n자리 없음\t" + by[-1].join(", ");
    return it.title + "\n" + s;
  }
  function printIt(it){
    var by = {}, m = names(it); Object.keys(it.result.asg).forEach(function(n){ var a = it.result.asg[n].a; (by[a] = by[a] || []).push(+n); });
    var p = document.getElementById("votPrint"); if(!p){ p = document.createElement("div"); p.id = "votPrint"; document.body.appendChild(p); }
    p.innerHTML = '<div class="apg"><h2>' + esc(it.title) + "</h2>" + it.areas.map(function(a, i){ return "<div><b>" + esc(a.n) + " (" + (by[i] || []).length + "명)</b><br>" + (by[i] || []).sort(function(x, y){ return x - y; }).map(function(n){ return esc(n + (m[n] ? " " + m[n] : "")); }).join(" · ") + "</div>"; }).join("") + ((by[-1] || []).length ? "<div><b>자리 없음</b> " + by[-1].join(", ") + "</div>" : "") + "</div>";
    window.print();
  }

  /* ── 칠판 무대 ── */
  function openStage(it){
    stop(); closeStage();
    var el = document.createElement("div"); el.id = "votStage"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "배정 칠판 화면"); document.body.appendChild(el);
    var S2 = {it: it, el: el, phase: it.result ? "ready" : "collect", r: null, step: 0, steps: [], tm: [], nm: false};
    stage = S2;
    try{ if(el.requestFullscreen) el.requestFullscreen().catch(function(){}); }catch(e){}
    el.onclick = function(e){ if(e.target.closest("button")) return; next(); };
    S2.key = function(e){ if(e.key === "Escape"){ closeStage(); } else if(e.key === " " || e.key === "ArrowRight" || e.key === "Enter"){ e.preventDefault(); next(); } };
    document.addEventListener("keydown", S2.key);
    if(S2.phase === "ready"){ countdown(); return; }
    function pollS(){ if(stage !== S2 || S2.phase !== "collect") return; res(it).then(function(r){ if(stage !== S2 || S2.phase !== "collect") return; S2.r = r; if(r.state === "closed") return go(); drawCollect(); }).catch(function(){}); }
    S2.pt = setInterval(pollS, 2500); pollS(); drawCollect();
    function go(){ if(S2.phase !== "collect") return; S2.phase = "wait"; clearInterval(S2.pt); S2.el.innerHTML = '<div class="vsc"><div class="vsbig"><i class=tti data-ic=game></i>모두 냈어요!</div><div class="vsq2">배정하는 중…</div></div>';
      res(it).then(function(r){ it.rows = r.rows || []; var sp = specFor(it, it.rows); sp.students = sp.students.filter(function(s){ return absent(it).indexOf(s.no) < 0; }); var out = CORE.solve(sp); it.result = {asg: out.asg, seed: out.seed, left: out.left, log: out.log}; save(); if(stage === S2) S2.tm.push(setTimeout(countdown, 1200)); }).catch(function(x){ ctx.toast(ctx.err(x)); S2.phase = "collect"; S2.pt = setInterval(pollS, 2500); }); }
    S2.go = go;
  }
  function closeStage(){
    if(!stage) return; clearInterval(stage.pt); stage.tm.forEach(clearTimeout); document.removeEventListener("keydown", stage.key);
    try{ if(document.fullscreenElement) document.exitFullscreen(); }catch(e){} stage.el.remove(); stage = null; if(cur) manage();
  }
  function drawCollect(){
    var S2 = stage, it = S2.it, r = S2.r || {n: 0, N: it.N, state: "open", used: []}, url = ctx.link(it.code);
    S2.el.innerHTML = '<div class="vsq"><div class="vsl1"><div class="vsqr">' + ctx.qr(url, 520) + '</div><div class="vsu">' + esc(url.replace(/^https:\/\//, "")) + "</div></div>"
      + '<div class="vsr"><h1>' + esc(it.title) + '</h1><div class="vsn"><b>' + r.n + "</b> / " + r.N + ' 명 제출</div><div class="votpg big"><i style="width:' + Math.min(100, r.n / Math.max(1, r.N) * 100) + '%"></i></div>'
      + '<p class="vsh"><i class=tti data-ic=phone></i>QR을 찍고 <b>내 번호</b>를 눌러 ' + (it.R ? "1~" + it.R + "지망을 골라요" : "같이 갈 친구를 골라요") + "</p>"
      + '<div class="votnums big">' + Array.apply(null, Array(it.tn)).map(function(_, i){ return '<span class="' + ((r.used || []).indexOf(i + 1) >= 0 ? "on" : "") + '">' + (i + 1) + "</span>"; }).join("") + "</div>"
      + '<ul class="vscd">' + it.areas.map(function(a){ return "<li>" + esc(a.n) + " <small>" + a.c + "명</small></li>"; }).join("") + "</ul>"
      + '<button class="btn primary vsbtn" type="button" id="vsGo">' + (r.n >= r.N ? "✅ 다 모였어요 · 배정하기" : "지금 마감하고 배정") + '</button> <button class="btn vsbtn" type="button" id="vsX">닫기 (Esc)</button></div></div>';
    var g = S2.el.querySelector("#vsGo"); g.onclick = function(){ if(r.n < r.N && g.dataset.sure !== "1"){ g.dataset.sure = "1"; g.textContent = r.n + "/" + r.N + "명만 냈어요 · 정말 마감?"; return; } closeIt(it).then(function(){ if(stage === S2) S2.go(); }); };
    S2.el.querySelector("#vsX").onclick = closeStage;
  }
  /* 공개 단계: 라운드(1지망…) → 남는 자리 → 끝. 단계마다 새로 들어온 번호를 영역 카드에 채움 */
  function buildSteps(it){
    var steps = [], R = it.result, asg = R.asg, keys = [];
    for(var r = 1; r <= Math.max(1, it.R); r++) keys.push(["r" + r, "g" + r]);
    var seen = {}; var mk = function(label, test, rnd){ var add = {}, any = false, over = [];
      Object.keys(asg).forEach(function(n){ if(test(asg[n].how) && asg[n].a >= 0){ (add[asg[n].a] = add[asg[n].a] || []).push(+n); any = true; } });
      (R.log || []).forEach(function(l){ if(l.t === "round" && l.r === rnd && l.over) over.push(l.a); });
      if(any || over.length) steps.push({label: label, add: add, over: over}); };
    if(it.R > 0) keys.forEach(function(k, i){ mk((i + 1) + "지망 확정!", function(h){ return k.indexOf(h) >= 0; }, i + 1); });
    mk(it.R > 0 ? "남는 자리 채우기" : "친구끼리 · 남는 자리", function(h){ return /^(fill|nosub|g0|lock)$/.test(h); }, -1);
    return steps;
  }
  function countdown(){
    var S2 = stage, it = S2.it, n = 3; S2.phase = "count"; S2.steps = buildSteps(it); S2.step = 0;
    (function tick(){ if(stage !== S2) return; if(n < 0){ S2.phase = "reveal"; draw(); return; } S2.el.innerHTML = '<div class="vsc"><div class="vsbig"><i class=tti data-ic=game></i>' + esc(it.title) + '</div><div class="vscn' + (n === 0 ? " dr" : "") + '">' + (n || "배정!") + "</div></div>"; n--; S2.tm.push(setTimeout(tick, 1000)); })();
  }
  function next(){
    var S2 = stage; if(!S2 || S2.phase !== "reveal") return;
    if(S2.step >= S2.steps.length) return;
    S2.step++; draw(); if(S2.step >= S2.steps.length) confetti();
  }
  function confetti(){
    var S2 = stage; if(!S2 || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    var c = document.createElement("div"); c.className = "vcf"; var E = ["🎉", "✨", "🎊", "⭐"];
    for(var i = 0; i < 28; i++){ var s = document.createElement("span"); s.textContent = E[i % 4]; s.style.left = (Math.random() * 100) + "%"; s.style.animationDelay = (Math.random() * 0.8) + "s"; s.style.fontSize = (22 + Math.random() * 30) + "px"; c.appendChild(s); }
    S2.el.appendChild(c);
  }
  function draw(){
    var S2 = stage; if(!S2) return; var it = S2.it, nmap = S2.nm ? names(it) : {}, shown = {}, fresh = {}, lastOver = [];
    for(var i = 0; i < S2.step; i++){ var sp = S2.steps[i]; Object.keys(sp.add).forEach(function(a){ sp.add[a].forEach(function(n){ (shown[a] = shown[a] || []).push(n); if(i === S2.step - 1) fresh[n] = 1; }); }); if(i === S2.step - 1) lastOver = sp.over; }
    var fin = S2.step >= S2.steps.length, label = S2.step ? S2.steps[S2.step - 1].label : "탭 · → · 스페이스로 시작";
    var h = '<div class="asgst"><h1>' + esc(it.title) + " <small>" + esc(label) + "</small></h1><div class=\"asgw big\">" + it.areas.map(function(a, ai){
      var l = (shown[ai] || []).slice().sort(function(x, y){ return x - y; });
      return '<div class="asgc' + (lastOver.indexOf(ai) >= 0 ? " dice" : "") + '"><div class="asgh"><b>' + esc(a.n) + "</b><span>" + l.length + " / " + a.c + "</span></div>" + (lastOver.indexOf(ai) >= 0 ? '<div class="asgdice"><i class=tti data-ic=dice></i>추첨!</div>' : "") + l.map(function(n){ return '<span class="asgch ' + (fresh[n] ? "new" : "") + '">' + n + (nmap[n] ? " " + esc(nmap[n]) : "") + "</span>"; }).join("") + "</div>"; }).join("") + "</div>"
      + (fin && it.result.left.length ? '<div class="vshint">자리 없음: ' + it.result.left.join(", ") + " (선생님과 함께 정해요)</div>" : "")
      + '<div class="vshint">' + (fin ? "🎉 배정이 끝났어요 · 폰에서 내 번호를 눌러 확인해요" : "탭 · → · 스페이스로 다음") + '</div><button class="btn vsbtn" type="button" id="vsNm">' + (S2.nm ? "번호만 보기" : "이름도 보이기") + '</button> <button class="btn vsbtn" type="button" id="vsX">닫기 (Esc)</button></div>';
    S2.el.innerHTML = h;
    S2.el.querySelector("#vsX").onclick = closeStage; S2.el.querySelector("#vsNm").onclick = function(){ S2.nm = !S2.nm; draw(); };
  }
  window.TTASSIGN = {mount: mount, stop: function(){ stop(); }};
})();
