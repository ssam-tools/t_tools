/* 쌤 노트 · 🗳️ 투표 (apps/short 화면 안, v2.176 · PLAN_반투표) — 반장선거·모범학생 추천 등 1인 1표 투표 + 칠판 개표 무대
   TTVOTE.mount(el, ctx)  ctx = {post(o), root, schoolPart(), makeShort(url, title) → Promise<code>, link(code), bigU(url, title), qr(url, size), esc, copy, toast, err}
   · 서버(board/Poll.gs 투표 부분)에는 후보 이름을 보내지 않음(기호만). 이름·코드 목록·관리 열쇠는 이 기기(tt_vote_v1)에만 둠.
   · 결과는 마감 전에는 참여 수만 보임 → 마감 뒤 칠판 무대에서 카운트다운·순위 공개. */
(function(){
  "use strict";
  var KEY = "tt_vote_v1", S = null, ctx = null, box = null, cur = null, timer = null, stage = null;
  var TPL = {
    elect: {n: "🏫 반장·부반장 선거", title: "반장 선거", tg: "cand", picks: 1, ab: true, mode: "code", rev: "rank", hide: false},
    praise: {n: "🌟 모범학생 추천", title: "우리 반 모범학생 추천", tg: "cls", picks: 3, ab: false, mode: "no", rev: "rank", hide: true},
    yn: {n: "👍 찬반", title: "", tg: "custom", picks: 1, ab: false, mode: "no", rev: "now", hide: false, opts: ["찬성", "반대"]},
    dots: {n: "🔵 점 투표(3개)", title: "", tg: "custom", picks: 3, ab: false, mode: "no", rev: "rank", hide: false, opts: ["", "", "", ""]},
    free: {n: "✏️ 직접", title: "", tg: "custom", picks: 1, ab: false, mode: "no", rev: "rank", hide: false, opts: ["", ""]}
  };
  var D = null;
  function store(){ if(!S){ S = TT.store.get(KEY, null) || {}; if(!Array.isArray(S.mine)) S.mine = []; } return S; }
  function save(){ TT.store.set(KEY, S); }
  function esc(s){ return ctx.esc(s); }
  function stop(){ clearInterval(timer); timer = null; }
  function classes(){ try{ return TT.roster.classes().filter(function(c){ return c.students && c.students.length; }); }catch(e){ return []; } }
  function homeId(){ try{ var h = TT.roster.home(); return h ? h.id : ""; }catch(e){ return ""; } }
  function fresh(k){
    var t = TPL[k], cl = classes(), hid = homeId(), c = cl.filter(function(x){ return x.id === hid; })[0] || cl[0] || null;
    return {tpl: k, title: t.title, tg: t.tg, cid: c ? c.id : "", cands: [], extra: "", opts: (t.opts || []).slice(), N: c ? c.students.length : 28, picks: t.picks, ab: t.ab, mode: t.mode, auto: true, rev: t.rev, hide: t.hide, sh: false};
  }
  function roster(){ var cl = classes(); return cl.filter(function(x){ return x.id === D.cid; })[0] || null; }
  function mount(el, c){ ctx = c; box = el; store(); stop(); if(!D) D = fresh("elect"); cur ? manage() : form(); }

  /* ── 만들기 ── */
  function form(){
    stop(); cur = null; var r = roster();
    var tg = [["cand", "후보만 뽑기"], ["cls", "우리 반 전체"], ["custom", "보기 직접 적기"]];
    var h = '<div class="two"><section class="box votbox"><h2><i class=tti data-ic=ballot></i>새 투표</h2><div class="splchips" id="vTp">' + Object.keys(TPL).map(function(k){ return '<button type="button" class="btn" data-tp="' + k + '" aria-pressed="' + (D.tpl === k) + '">' + TPL[k].n + "</button>"; }).join("") + "</div>"
      + '<label>제목<input id="vT" maxlength="60" placeholder="예: 반장 선거" value="' + esc(D.title) + '"></label>'
      + '<label>무엇을 뽑나요<div class="splchips" id="vTg">' + tg.map(function(x){ return '<button type="button" class="btn" data-tg="' + x[0] + '" aria-pressed="' + (D.tg === x[0]) + '">' + x[1] + "</button>"; }).join("") + "</div></label>";
    if(D.tg === "cand"){
      h += '<label>후보 고르기 <span class="hint">이름은 칠판에만 보이고 서버에는 가지 않아요</span></label>';
      h += r ? '<div class="votcl">' + r.students.map(function(s){ return '<button type="button" class="btn" data-cd="' + s.no + '" aria-pressed="' + (D.cands.indexOf(String(s.no)) >= 0) + '">' + s.no + " " + esc(s.name) + "</button>"; }).join("") + "</div>" : '<div class="hint">학급 명렬표가 없어요 · 아래에 이름을 적어 주세요</div>';
      h += '<input id="vEx" maxlength="80" placeholder="직접 더하기: 이름을 쉼표로 (예: 홍길동, 홍길순)" value="' + esc(D.extra) + '">';
    } else if(D.tg === "cls"){
      h += '<div class="hint">' + (r ? esc(r.name) + " " + r.students.length + "명 전체가 후보예요. 폰에는 번호만, 칠판에는 이름이 보여요." : "학급 명렬표가 없어서 번호(1~인원)로만 만들어요.") + "</div>";
    } else {
      h += D.opts.map(function(o, i){ return '<input data-op="' + i + '" maxlength="30" placeholder="보기 ' + (i + 1) + '" value="' + esc(o) + '">'; }).join("") + (D.opts.length < 12 ? '<button type="button" class="btn" id="vOp">＋ 보기 더하기</button>' : "") + '<div class="hint">보기 글은 학생 폰에 그대로 보여요(학생 이름은 적지 마세요).</div>';
    }
    if(classes().length > 1 && D.tg !== "custom") h += '<label>반<select id="vCl">' + classes().map(function(c){ return '<option value="' + esc(c.id) + '"' + (c.id === D.cid ? " selected" : "") + ">" + (c.id === homeId() ? "★ " : "") + esc(c.name) + "</option>"; }).join("") + "</select></label>";
    h += '<div class="votrow"><label>투표할 사람 수<input id="vN" type="number" min="1" max="200" value="' + D.N + '"></label><label>한 사람이 고르는 수<input id="vPk" type="number" min="1" max="5" value="' + D.picks + '"></label></div>'
      + '<div class="hint" id="vNh">👆 ' + D.N + "표까지만 받아요 · 결석한 사람이 있으면 줄여 주세요</div>"
      + '</section><section class="box votbox"><label>한 사람 한 표 지키는 법<div class="splchips" id="vMd"><button type="button" class="btn" data-md="code" aria-pressed="' + (D.mode === "code") + '">🎫 투표 코드 (선거)</button><button type="button" class="btn" data-md="no" aria-pressed="' + (D.mode === "no") + '"><i class=tti data-ic=numbers></i>내 번호 누르기 (간단)</button></div></label>'
      + '<div class="hint" id="vMh">' + (D.mode === "code" ? "코드 " + D.N + "장을 인쇄해 한 장씩 나눠 줘요. 코드는 한 번만 써져요." : "학생이 폰에서 자기 번호를 눌러요. 친구 번호를 대신 누르는 일은 막을 수 없어요 — 가벼운 투표에 알맞아요.") + "</div>"
      + '<label class="votck"><input type="checkbox" id="vAu"' + (D.auto ? " checked" : "") + '> 표가 다 차면 바로 마감하고 개표 화면으로</label>'
      + '<label class="votck"><input type="checkbox" id="vAb"' + (D.ab ? " checked" : "") + '> 기권 단추 넣기</label>'
      + (D.tg !== "custom" ? '<label class="votck"><input type="checkbox" id="vSh"' + (D.sh ? " checked" : "") + '> 학생 폰에도 이름 보이기 <span class="hint">(꺼 두면 번호만)</span></label>' : "")
      + '<label>공개 방법<div class="splchips" id="vRv">' + [["rank", "순위 하나씩 공개"], ["ballots", "한 표씩 개표"], ["now", "바로 보기"]].map(function(x){ return '<button type="button" class="btn" data-rv="' + x[0] + '" aria-pressed="' + (D.rev === x[0]) + '">' + x[1] + "</button>"; }).join("") + "</div></label>"
      + '<label class="votck"><input type="checkbox" id="vHd"' + (D.hide ? " checked" : "") + '> 득표수는 숨기고 상위 이름만 (추천 활동에 알맞아요)</label>'
      + '<div class="err" id="vErr"></div><div class="go"><button class="btn primary" type="button" id="vMk">만들고 시작하기</button></div>'
      + '<p class="hint"><i class=tti data-ic=lock></i>누가 누구를 뽑았는지는 아무도 몰라요 · 결과는 마감 전에는 선생님도 못 봐요 · 학급 안에서 쓰는 투표예요(학교 공식 선거는 선관위 방식으로)</p>'
      + '<h2 style="margin-top:6px">내가 만든 투표</h2>' + mineHtml() + "</section></div>";
    box.innerHTML = h;
    var q = function(s){ return box.querySelectorAll(s); };
    q("[data-tp]").forEach(function(b){ b.onclick = function(){ D = fresh(b.dataset.tp); form(); }; });
    box.querySelector("#vT").oninput = function(){ D.title = this.value; };
    q("[data-tg]").forEach(function(b){ b.onclick = function(){ D.tg = b.dataset.tg; if(D.tg === "custom" && D.opts.length < 2) D.opts = ["", ""]; form(); }; });
    q("[data-cd]").forEach(function(b){ b.onclick = function(){ var n = b.dataset.cd, i = D.cands.indexOf(n); if(i >= 0) D.cands.splice(i, 1); else D.cands.push(n); b.setAttribute("aria-pressed", i < 0); }; });
    var ex = box.querySelector("#vEx"); if(ex) ex.oninput = function(){ D.extra = this.value; };
    q("[data-op]").forEach(function(i){ i.oninput = function(){ D.opts[+i.dataset.op] = i.value; }; });
    var vo = box.querySelector("#vOp"); if(vo) vo.onclick = function(){ D.opts.push(""); form(); };
    var cl = box.querySelector("#vCl"); if(cl) cl.onchange = function(){ D.cid = cl.value; var r2 = roster(); if(r2) D.N = r2.students.length; D.cands = []; form(); };
    box.querySelector("#vN").oninput = function(){ D.N = Math.max(1, Math.min(200, +this.value || 1)); box.querySelector("#vNh").textContent = "👆 " + D.N + "표까지만 받아요 · 결석한 사람이 있으면 줄여 주세요"; if(D.mode === "code") box.querySelector("#vMh").textContent = "코드 " + D.N + "장을 인쇄해 한 장씩 나눠 줘요. 코드는 한 번만 써져요."; };
    box.querySelector("#vPk").onchange = function(){ D.picks = Math.max(1, Math.min(5, +this.value || 1)); };
    q("[data-md]").forEach(function(b){ b.onclick = function(){ D.mode = b.dataset.md; form(); }; });
    q("[data-rv]").forEach(function(b){ b.onclick = function(){ D.rev = b.dataset.rv; form(); }; });
    [["#vAu", "auto"], ["#vAb", "ab"], ["#vSh", "sh"], ["#vHd", "hide"]].forEach(function(p){ var e = box.querySelector(p[0]); if(e) e.onchange = function(){ D[p[1]] = e.checked; }; });
    box.querySelector("#vMk").onclick = make;
    q("[data-open]").forEach(function(b){ b.onclick = function(){ cur = store().mine.filter(function(x){ return x.id === b.dataset.open; })[0]; manage(); }; });
  }
  function mineHtml(){
    var L = store().mine.slice().reverse();
    if(!L.length) return '<div class="hint">아직 만든 투표가 없어요. 종류를 고르고 [만들고 시작하기]를 눌러 보세요.</div>';
    return '<div class="splist" style="max-height:132px">' + L.map(function(x){ return '<button type="button" class="splitem" data-open="' + esc(x.id) + '"><b>' + esc(x.title) + "</b><small>" + esc(x.at || "") + " · " + x.N + "명</small></button>"; }).join("") + "</div>";
  }
  /* 만들기에서 정한 값 → 서버에 보낼 것(spec) */
  function specOf(){
    var r = roster(), labs = [], names = null, tn = D.N, e = "";
    if(!D.title.trim()) return {e: "제목을 적어 주세요."};
    if(D.tg === "cand"){
      D.cands.forEach(function(no){ var s = r && r.students.filter(function(x){ return String(x.no) === no; })[0]; if(s) labs.push(s.name); });
      D.extra.split(/[,，、\n]/).forEach(function(n){ n = n.trim(); if(n) labs.push(n.slice(0, 12)); });
      if(labs.length < 2) return {e: "후보를 2명 이상 골라 주세요."};
      if(labs.length > 20) return {e: "후보는 20명까지예요."};
      labs = labs.map(function(n, i){ return (i + 1) + ". " + n; });
      names = D.sh ? labs.map(function(l){ return l.replace(/^\d+\.\s*/, ""); }) : null;
    } else if(D.tg === "cls"){
      var n = r ? r.students.length : D.N; if(n < 2) return {e: "반 인원을 2명 이상으로 해 주세요."};
      labs = r ? r.students.map(function(s){ return s.no + "번 " + s.name; }) : Array.apply(null, Array(n)).map(function(_, i){ return (i + 1) + "번"; });
      names = D.sh && r ? r.students.map(function(s){ return s.name; }) : null; tn = Math.max(D.N, n);
    } else {
      labs = D.opts.map(function(o){ return o.trim(); }).filter(String);
      if(labs.length < 2) return {e: "보기를 2개 이상 적어 주세요."};
      names = labs.slice(); labs = labs.map(function(l, i){ return (i + 1) + ". " + l; });
    }
    return {title: D.title.trim(), labs: labs, names: names, k: labs.length, N: D.N, tn: D.mode === "no" ? Math.max(D.N, D.tg === "cls" ? labs.length : (r ? r.students.length : D.N)) : D.N, picks: Math.min(D.picks, labs.length), ab: D.ab, mode: D.mode, auto: D.auto, rev: D.rev, hide: D.hide};
  }
  function create(sp){
    return ctx.post({action: "vote", op: "new", title: sp.title, k: sp.k, N: sp.N, tn: sp.tn, picks: sp.picks, abstain: sp.ab, mode: sp.mode, auto: sp.auto, names: sp.names}).then(function(r){
      var target = ctx.root + "p/?" + ctx.schoolPart() + "&i=" + r.id + "&v=1";
      return ctx.makeShort(target, "[설문] " + sp.title).then(function(code){
        var it = {id: r.id, key: r.key, title: sp.title, code: code, labs: sp.labs, k: sp.k, N: sp.N, tn: sp.tn, picks: sp.picks, ab: sp.ab, mode: sp.mode, auto: sp.auto, rev: sp.rev, hide: sp.hide, codes: r.codes || [], at: new Date().toLocaleString("ko-KR", {month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit"})};
        store().mine.push(it); save(); return it;
      });
    });
  }
  function make(){
    var e = box.querySelector("#vErr"), b = box.querySelector("#vMk"); e.textContent = "";
    var sp = specOf(); if(sp.e){ e.textContent = sp.e; return; }
    b.disabled = true; b.textContent = "만드는 중…";
    create(sp).then(function(it){ D = fresh(D.tpl); cur = it; manage(); if(it.mode === "code") ctx.toast("🎫 코드 " + it.codes.length + "장을 만들었어요 · [코드 인쇄]로 뽑아 나눠 주세요"); })
      .catch(function(x){ var m = ctx.err(x); e.textContent = /지원하지 않는 요청/.test(m) ? "업무판 서버에 투표 기능이 아직 없어요 (관리자: BOARD_SETUP.md의 '투표' 4단계 · Poll.gs 바꾸고 새 버전 배포)." : m; b.disabled = false; b.textContent = "만들고 시작하기"; });
  }

  /* ── 한 투표 관리 ── */
  var st = null;
  function manage(){
    stop(); var it = cur; if(!it){ form(); return; }
    box.innerHTML = '<section class="box splres"><div class="top"><button class="btn" type="button" id="mBack">← 내 투표</button><h2 style="flex:1">' + esc(it.title) + '</h2></div><div id="mBody" class="splbody"><div class="empty">불러오는 중…</div></div>'
      + '<div class="go" style="justify-content:flex-start;flex-wrap:wrap"><button class="btn primary" type="button" id="mStage"><i class=tti data-ic=board></i>칠판 투표 화면 열기</button><button class="btn" type="button" id="mQR"><i class=tti data-ic=phone></i>QR 크게</button>' + (it.mode === "code" ? '<button class="btn" type="button" id="mPr">🎫 코드 인쇄</button>' : "") + '<button class="btn" type="button" id="mAdd">＋ 한 명 더</button><button class="btn" type="button" id="mCl">지금 마감</button><button class="btn" type="button" id="mDel">지우기</button></div></section>';
    box.querySelector("#mBack").onclick = function(){ cur = null; form(); };
    box.querySelector("#mStage").onclick = function(){ openStage(it); };
    box.querySelector("#mQR").onclick = function(){ ctx.bigU(ctx.link(it.code), it.title); };
    var pr = box.querySelector("#mPr"); if(pr) pr.onclick = function(){ printCodes(it); };
    box.querySelector("#mAdd").onclick = function(){ addOne(it).then(function(){ poll(); }); };
    box.querySelector("#mCl").onclick = function(){ var b = this; if(b.dataset.sure !== "1"){ b.dataset.sure = "1"; b.textContent = (st ? st.n + "/" + st.N : "") + " 정말 마감 (되돌릴 수 없어요)"; return; } closeIt(it).then(function(){ openStage(it); }); };
    box.querySelector("#mDel").onclick = function(){ var b = this; if(b.dataset.sure !== "1"){ b.dataset.sure = "1"; b.textContent = "정말 지우기 (결과도 지워져요)"; return; }
      ctx.post({action: "vote", op: "set", id: it.id, key: it.key, del: true}).then(function(){ store().mine = store().mine.filter(function(x){ return x.id !== it.id; }); save(); cur = null; form(); }).catch(function(x){ ctx.toast(ctx.err(x)); }); };
    poll(); timer = setInterval(function(){ if(document.hidden) return; if(!box.querySelector("#mBody")) return stop(); poll(); }, 4000);
  }
  function res(it){ return ctx.post({action: "vote", op: "res", id: it.id, key: it.key}); }
  function closeIt(it){ return ctx.post({action: "vote", op: "set", id: it.id, key: it.key, close: true}).catch(function(x){ ctx.toast(ctx.err(x)); }); }
  function addOne(it){
    return ctx.post({action: "vote", op: "add", id: it.id, key: it.key, k: 1}).then(function(r){ it.N = r.N; if(r.codes && r.codes.length) it.codes = it.codes.concat(r.codes); save(); ctx.toast(it.mode === "code" ? "코드 1장을 더했어요 (" + r.codes[0] + ") · 이제 " + r.N + "표까지예요" : "이제 " + r.N + "표까지예요"); }).catch(function(x){ ctx.toast(ctx.err(x)); });
  }
  function poll(){
    var it = cur; if(!it) return;
    res(it).then(function(r){
      st = r; var h = box.querySelector("#mBody"); if(!h) return stop();
      var lab = {open: "🟢 받는 중", full: "🟡 표가 다 찼어요 · 마감해 주세요", closed: "🔴 마감 · 개표할 수 있어요"}[r.state];
      h.innerHTML = '<div class="votbig"><b>' + r.n + "</b> / " + r.N + " 표</div><div class=\"votpg\"><i style=\"width:" + Math.min(100, r.n / r.N * 100) + '%"></i></div><div class="splrn">' + lab + "</div>"
        + '<div class="hint">결과는 마감 전에는 선생님도 볼 수 없어요. [🖥️ 칠판 투표 화면]을 열어 두면 참여가 차오르다가 마감되면 개표가 시작돼요.</div>'
        + (r.mode === "no" ? '<div class="votnums">' + Array.apply(null, Array(it.tn)).map(function(_, i){ var on = (r.used || []).indexOf(i + 1) >= 0; return '<span class="' + (on ? "on" : "") + '">' + (i + 1) + "</span>"; }).join("") + "</div>" : "");
    }).catch(function(x){ var h = box.querySelector("#mBody"); if(h) h.innerHTML = '<div class="empty">' + esc(ctx.err(x)) + "</div>"; stop(); });
  }
  function printCodes(it){
    var p = document.getElementById("votPrint"); if(!p){ p = document.createElement("div"); p.id = "votPrint"; document.body.appendChild(p); }
    p.innerHTML = '<div class="vpg">' + it.codes.map(function(c){ return '<div class="vsl"><small><i class=tti data-ic=ballot></i>' + esc(it.title) + "</small><b>" + esc(c) + "</b><small>한 번만 쓸 수 있어요 · 이름은 적지 않아요</small></div>"; }).join("") + "</div>";
    window.print();
  }

  /* ── 칠판 무대 (전체 화면) ── */
  function openStage(it){
    stop(); closeStage();
    var el = document.createElement("div"); el.id = "votStage"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "투표 칠판 화면"); document.body.appendChild(el);
    var S2 = {it: it, el: el, phase: "collect", r: null, rows: [], shown: 0, tm: [], used: [], seq: [], seqI: 0, closing: false};
    stage = S2;
    try{ if(el.requestFullscreen) el.requestFullscreen().catch(function(){}); }catch(e){}
    el.onclick = function(e){ if(e.target.closest("button")) return; next(); };
    S2.key = function(e){ if(e.key === "Escape"){ closeStage(); } else if(e.key === " " || e.key === "ArrowRight" || e.key === "Enter"){ e.preventDefault(); next(); } };
    document.addEventListener("keydown", S2.key);
    S2.fs = function(){ if(!document.fullscreenElement && stage === S2 && S2.phase === "x") closeStage(); };
    function pollS(){ if(stage !== S2 || S2.phase !== "collect") return; res(it).then(function(r){ if(stage !== S2 || S2.phase !== "collect") return; S2.r = r; if(r.state === "closed") return startReveal(); drawCollect(); }).catch(function(){}); }
    S2.pt = setInterval(pollS, 2500); pollS(); drawCollect();
  }
  function closeStage(){
    if(!stage) return; clearInterval(stage.pt); stage.tm.forEach(clearTimeout); clearInterval(stage.bt); document.removeEventListener("keydown", stage.key);
    try{ if(document.fullscreenElement) document.exitFullscreen(); }catch(e){} stage.el.remove(); stage = null; if(cur) manage();
  }
  function drawCollect(){
    var S2 = stage, it = S2.it, r = S2.r || {n: 0, N: it.N, state: "open"}, url = ctx.link(it.code);
    S2.el.innerHTML = '<div class="vsq"><div class="vsl1"><div class="vsqr">' + ctx.qr(url, 520) + '</div><div class="vsu">' + esc(url.replace(/^https:\/\//, "")) + "</div></div>"
      + '<div class="vsr"><h1>' + esc(it.title) + '</h1><div class="vsn"><b>' + r.n + "</b> / " + r.N + ' 명 투표 완료</div><div class="votpg big"><i style="width:' + Math.min(100, r.n / Math.max(1, r.N) * 100) + '%"></i></div>'
      + (it.mode === "code" ? '<p class="vsh"><i class=tti data-ic=phone></i>QR을 찍고 받은 <b>투표 코드 4글자</b>를 넣어요</p>' : '<p class="vsh"><i class=tti data-ic=phone></i>QR을 찍고 <b>내 번호</b>를 눌러요</p>')
      + (it.tn && it.mode === "no" && r.used ? '<div class="votnums big">' + Array.apply(null, Array(it.tn)).map(function(_, i){ return '<span class="' + (r.used.indexOf(i + 1) >= 0 ? "on" : "") + '">' + (i + 1) + "</span>"; }).join("") + "</div>" : "")
      + (it.tg !== "x" ? '<ul class="vscd">' + it.labs.slice(0, it.k > 10 ? 0 : 10).map(function(l){ return "<li>" + esc(l) + "</li>"; }).join("") + "</ul>" : "")
      + (r.state === "full" ? '<button class="btn primary vsbtn" type="button" id="vsGo"><i class=tti data-ic=check></i>다 모였어요 · 마감하고 개표</button>' : '<button class="btn vsbtn" type="button" id="vsGo">지금 마감하고 개표</button>')
      + ' <button class="btn vsbtn" type="button" id="vsX">닫기 (Esc)</button></div></div>';
    var g = S2.el.querySelector("#vsGo"); g.onclick = function(){ if(r.state !== "full" && g.dataset.sure !== "1"){ g.dataset.sure = "1"; g.textContent = r.n + "/" + r.N + "명만 했어요 · 정말 마감?"; return; } closeIt(it).then(function(){ if(stage === S2) startReveal(); }); };
    S2.el.querySelector("#vsX").onclick = closeStage;
  }
  function startReveal(){
    var S2 = stage, it = S2.it; if(S2.phase !== "collect") return; S2.phase = "wait"; clearInterval(S2.pt);
    res(it).then(function(r){
      S2.r = r; var cn = r.counts || [], k = it.k, rows = [];
      for(var i = 0; i < k; i++) rows.push({i: i, c: cn[i] || 0});
      rows.sort(function(a, b){ return b.c - a.c || a.i - b.i; });
      var rk = 0; rows.forEach(function(x, j){ if(j && x.c === rows[j - 1].c) x.rk = rows[j - 1].rk; else x.rk = j + 1; });
      S2.rows = rows; S2.ab = cn[k] || 0; S2.total = rows.reduce(function(a, x){ return a + x.c; }, 0);
      S2.showN = it.hide ? Math.min(Math.max(it.picks, 1), 3, k) : Math.min(k, 8);
      S2.shown = 0; S2.phase = "done"; draw();
      var after = function(){ if(stage !== S2) return; if(it.rev === "now"){ S2.shown = S2.showN; S2.phase = "reveal"; draw(); } else countdown(); };
      S2.tm.push(setTimeout(after, 2200));
    }).catch(function(x){ ctx.toast(ctx.err(x)); S2.phase = "collect"; });
  }
  function countdown(){
    var S2 = stage, n = 3; S2.phase = "count"; draw();
    (function tick(){ if(stage !== S2) return; if(n < 0){ begin(); return; } S2.cn = n; draw(); n--; S2.tm.push(setTimeout(tick, 1000)); })();
    function begin(){
      if(S2.it.rev === "ballots"){ ballots(); return; }
      S2.phase = "reveal"; S2.shown = 0; draw();
    }
  }
  function ballots(){
    var S2 = stage, seq = [];
    S2.rows.forEach(function(x){ for(var j = 0; j < x.c; j++) seq.push(x.i); });
    for(var i = seq.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)), t = seq[i]; seq[i] = seq[j]; seq[j] = t; }
    S2.seq = seq; S2.seqI = 0; S2.live = {}; S2.phase = "ballots"; draw();
    var gap = Math.max(60, Math.min(700, 14000 / Math.max(1, seq.length)));
    S2.bt = setInterval(function(){ if(stage !== S2) return; if(S2.seqI >= S2.seq.length){ clearInterval(S2.bt); S2.tm.push(setTimeout(function(){ S2.phase = "reveal"; S2.shown = S2.showN; S2.final = true; draw(); confetti(); }, 900)); return; } var v = S2.seq[S2.seqI++]; S2.live[v] = (S2.live[v] || 0) + 1; draw(); }, gap);
  }
  function next(){
    var S2 = stage; if(!S2) return;
    if(S2.phase === "ballots"){ S2.seqI = S2.seq.length; return; }
    if(S2.phase !== "reveal" || S2.busy) return;
    if(S2.shown >= S2.showN) return;
    if(S2.shown === S2.showN - 1 && S2.showN > 1){ S2.busy = true; S2.wait = true; draw(); S2.tm.push(setTimeout(function(){ if(stage !== S2) return; S2.busy = false; S2.wait = false; S2.shown++; draw(); confetti(); }, 1600)); return; }
    S2.shown++; draw(); if(S2.shown >= S2.showN) confetti();
  }
  function confetti(){
    var S2 = stage; if(!S2 || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    var c = document.createElement("div"); c.className = "vcf"; var E = ["🎉", "✨", "🎊", "⭐"];
    for(var i = 0; i < 28; i++){ var s = document.createElement("span"); s.textContent = E[i % 4]; s.style.left = (Math.random() * 100) + "%"; s.style.animationDelay = (Math.random() * 0.8) + "s"; s.style.fontSize = (22 + Math.random() * 30) + "px"; c.appendChild(s); }
    S2.el.appendChild(c); S2.tm.push(setTimeout(function(){ c.remove(); }, 3500));
  }
  function lab(it, i){ return it.labs[i] || ((i + 1) + "번"); }
  function draw(){
    var S2 = stage; if(!S2) return; var it = S2.it, h = "", r = S2.r || {};
    if(S2.phase === "done") h = '<div class="vsc"><div class="vsbig"><i class=tti data-ic=ballot></i>투표가 끝났어요!</div><div class="vsn"><b>' + r.n + "</b> / " + r.N + "명 투표</div></div>";
    else if(S2.phase === "count") h = '<div class="vsc"><div class="vsq2">' + esc(it.title) + '</div><div class="vscn" key="' + S2.cn + '">' + (S2.cn > 0 ? S2.cn : "🥁") + '</div><div class="vsq2">' + (S2.cn > 0 ? "개표를 시작해요…" : "두구두구두구…") + "</div></div>";
    else if(S2.phase === "ballots"){
      var mx = Math.max(1, Math.max.apply(null, Object.keys(S2.live).map(function(k){ return S2.live[k]; }).concat([1])));
      h = '<div class="vsw"><h1>' + esc(it.title) + ' · 개표 중 <small>' + S2.seqI + " / " + S2.seq.length + "표</small></h1>" + S2.rows.slice().sort(function(a, b){ return a.i - b.i; }).slice(0, 12).map(function(x){ var c = S2.live[x.i] || 0; return '<div class="vsrow"><span class="vsl2">' + esc(lab(it, x.i)) + '</span><span class="vsbt"><i style="width:' + (c / mx * 100) + '%"></i></span><span class="vsc2">' + (it.hide ? "" : c + "표") + "</span></div>"; }).join("") + '<div class="vshint">탭하면 빨리 넘겨요</div></div>';
    } else if(S2.phase === "reveal"){
      var top = S2.rows[0] ? S2.rows[0].c : 1, rows = S2.rows.slice(0, S2.showN), vis = S2.shown, fin = vis >= S2.showN, tie = fin && rows.length > 1 && rows[0].rk === rows[1].rk && rows[0].c > 0 && it.picks === 1;
      var ties = rows.filter(function(x){ return x.rk === 1; });
      h = '<div class="vsw"><h1>' + esc(it.title) + (it.hide ? " · 추천 결과" : " · 결과") + "</h1>" + rows.map(function(x, j){
        var open = j >= S2.showN - vis, last = j === 0 && S2.wait;
        if(!open) return '<div class="vsrow hid"><span class="vsl2">' + (last ? "…… 1위는?" : "？") + '</span><span class="vsbt"></span><span class="vsc2"></span></div>';
        var pc = S2.total ? Math.round(x.c / S2.total * 100) : 0;
        return '<div class="vsrow' + (x.rk === 1 && fin ? " win" : "") + '"><span class="vsl2">' + (it.hide ? (x.rk === 1 ? "🌟 " : "⭐ ") : x.rk + "위 ") + esc(lab(it, x.i)) + '</span><span class="vsbt"><i style="width:' + (it.hide ? 100 : x.c / Math.max(1, top) * 100) + '%"></i></span><span class="vsc2">' + (it.hide ? "" : x.c + "표 · " + pc + "%") + "</span></div>";
      }).join("") + (fin ? '<div class="vshint">' + (it.hide ? "" : "기권 " + S2.ab + "표 · ") + "총 " + (r.n || 0) + "명 투표" + (tie ? ' · <b>공동 1위!</b>' : "") + "</div>" : '<div class="vshint">탭 · → · 스페이스로 다음 순위</div>')
        + (tie ? '<button class="btn primary vsbtn" type="button" id="vsRo"><i class=tti data-ic=refresh></i>' + ties.map(function(x){ return esc(lab(it, x.i).replace(/^\d+\.\s*/, "")); }).join(" · ") + ' 결선 투표 만들기</button> ' : "")
        + '<button class="btn vsbtn" type="button" id="vsX">닫기 (Esc)</button></div>';
    }
    S2.el.innerHTML = h;
    var x = S2.el.querySelector("#vsX"); if(x) x.onclick = closeStage;
    var ro = S2.el.querySelector("#vsRo"); if(ro) ro.onclick = function(){ runoff(S2); };
  }
  function runoff(S2){
    var it = S2.it, ties = S2.rows.filter(function(x){ return x.rk === 1; }), labs = ties.map(function(x){ return lab(it, x.i).replace(/^\d+\.\s*/, "").replace(/^\d+번\s*/, ""); });
    var sp = {title: it.title + " (결선)", labs: labs.map(function(n, i){ return (i + 1) + ". " + n; }), names: null, k: labs.length, N: it.N, tn: it.mode === "no" ? it.tn : it.N, picks: 1, ab: it.ab, mode: it.mode, auto: true, rev: it.rev, hide: false};
    var b = S2.el.querySelector("#vsRo"); if(b){ b.disabled = true; b.textContent = "만드는 중…"; }
    create(sp).then(function(n){ closeStage(); cur = n; openStage(n); if(n.mode === "code") ctx.toast("🎫 결선 코드 " + n.codes.length + "장 · 새 코드를 다시 나눠 주세요(인쇄)"); }).catch(function(x){ ctx.toast(ctx.err(x)); if(b){ b.disabled = false; } });
  }
  window.TTVOTE = {mount: mount, stop: function(){ stop(); }};
})();
