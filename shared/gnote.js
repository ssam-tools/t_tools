/* 쌤 노트 v2.253 · 학년부 전달 (PLAN_학년부전달) — 받기·보여 주기를 한곳에서
   · 쓰는 곳: apps/gnote(적기·현황·인쇄) · shared/stage.js(담임 조회·종례 카드) · shared/croom.js(교실 칠판 전용 한 장) · shared/pocket.js(검색창 '학년:')
   · 서버: 업무판 board/GradeNote.gs (action "gnote"). 학생 이름은 보내지 않습니다. '담임에게만' 글은 서버가 칠판에 주지 않습니다.
   · 이 기기: tt_gnote_v1 {code: 담당 열쇠, me, phr: 자주 쓰는 문장} · ttgn_cache(받아 둔 전달) — 칠판은 ttcb_gn */
(function(){
  "use strict";
  if(window.TT_GNOTE) return;
  var K = "tt_gnote_v1", CK = "ttgn_cache", SEEN = "ttgn_hot", DOW = "일월화수목금토", V = null, busy = null, lastTry = 0;
  var KINDS = [["prep", "준비물", "box"], ["move", "이동·집합", "walk"], ["turn", "제출·회신", "inbox"], ["event", "행사", "flag"], ["time", "시간 변경", "clock"], ["etc", "안내", "megaphone"]];
  var SLOT = {hr: "조회", end: "종례"};
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function ic(n){ return "<i class=tti data-ic=" + n + "></i>"; }
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function ymd(d){ d = d || new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function dt(s){ var a = String(s).split("-"); return new Date(+a[0], a[1] - 1, +a[2]); }
  function md(s){ var d = dt(s); return (d.getMonth() + 1) + "/" + d.getDate() + "(" + DOW[d.getDay()] + ")"; }
  function kind(k){ return KINDS.filter(function(x){ return x[0] === k; })[0] || KINDS[5]; }
  function guess(t){
    t = String(t || "");
    return /단축|시정|시간표|교시.{0,8}(변경|바뀌|바꿔|교체)|시간\s*변경|늦춰|앞당/.test(t) ? "time" : /제출|회신|동의서|신청서|걷어|거둬|가져오|내세요|마감/.test(t) ? "turn" : /집합|이동|모여|모이|강당|체육관|운동장|시청각/.test(t) ? "move"
      : /준비물|지참|챙겨|챙기|체육복|실내화|필기구/.test(t) ? "prep" : /행사|대회|축제|체험|시험|고사|수련|졸업|방송|훈련/.test(t) ? "event" : "etc";
  }
  function on(x, day){ return x.rp && x.rp.length ? x.d <= day && (!x.until || day <= x.until) && x.rp.indexOf(dt(day).getDay()) >= 0 : x.d === day; }
  function forCls(x, cls){ return x.gs.indexOf(Math.floor(cls / 100)) >= 0 && (!x.cls || !x.cls.length || x.cls.indexOf(+cls) >= 0); }
  function clsTag(x){ return x.cls && x.cls.length ? (x.gs.length > 1 ? x.cls.map(function(c){ return Math.floor(c / 100) + "-" + c % 100; }).join("·") : x.cls.map(function(c){ return c % 100; }).join("·") + "반") : ""; }
  function pick(view, o){                                               // o: {cls, day, w} — cls 없으면 학년 모두
    var L = (view && view.items || []).filter(function(x){ return on(x, o.day) && (!o.w || x.w === o.w) && (!o.cls || forCls(x, o.cls)) && (!o.g || x.gs.indexOf(o.g) >= 0); });
    return L.sort(function(a, b){ return (b.hot || 0) - (a.hot || 0) || a.at - b.at; });
  }
  function ackOf(view, day, id, cls){ var a = view && view.ack && view.ack[day + "|" + id]; return a && a[cls] || [0, null]; }

  /* ── 이 기기 ── */
  function mine(){ return window.TT && TT.store.get(K, null) || {}; }
  function save(o){ TT.store.set(K, o); }
  function myCls(){ try{ var h = TT.roster.home(); if(h && h.grade && h.cls) return +h.grade * 100 + +h.cls; }catch(e){} try{ return +(TT.school.load() || {}).cls || 0; }catch(e){ return 0; } }
  function who(){ try{ return (TT.school.load() || {}).teacher || ""; }catch(e){ return ""; } }
  function room(){ return !!(window.TT && TT.classroom); }
  function demo(){ return !!(window.TT_DEMO && TT_DEMO.on); }
  function board(){ var B = window.TT && TT.store.get("tt_board_v1", null) || {}; return B.url && B.pw && /^https:\/\/script\.google\.com\//.test(B.url) ? B : null; }
  function errText(e){
    var s = String(e && e.message || e);
    return s === "NOBOARD" ? "학교 업무판에 연결되어 있지 않아요 (설정 → 학교 업무판)" : s === "GNCODE" ? "열쇠가 맞지 않아요. 관리자에게 받은 여덟 글자를 확인해 주세요" : s === "AUTH" ? "업무판 비밀번호가 맞지 않아요"
      : /지원하지 않는 요청/.test(s) ? "업무판에 학년부 전달(GradeNote.gs)이 아직 없어요. 관리자가 업무판을 새 버전으로 배포하면 쓸 수 있어요"
      : /Failed to fetch|NetworkError|Load failed/i.test(s) ? "인터넷이나 업무판에 연결할 수 없어요" : s;
  }
  function post(o){
    if(demo()) return demoOp(o);
    var B = board(); if(!B) return Promise.reject(new Error("NOBOARD"));
    return fetch(B.url, {method: "POST", redirect: "follow", credentials: "omit", cache: "no-store", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify(Object.assign({action: "gnote", pw: B.pw}, o))})
      .then(function(r){ return r.json(); }).then(function(r){ if(!r || !r.ok) throw new Error(r && r.error || "오류"); return r; });
  }
  function view(){ if(!V){ try{ V = JSON.parse(localStorage.getItem(CK) || "null"); }catch(e){} V = V || {ver: 0, items: [], ack: {}, g: -1}; } return V; }
  function take(r, g){
    if(r.same){ view().got = Date.now(); return V; }
    V = {ver: r.ver, items: r.items || [], ack: r.ack || {}, n: r.n || view().n, g: g, got: Date.now()};
    try{ localStorage.setItem(CK, JSON.stringify(V)); }catch(e){}
    return V;
  }
  function scope(){ return mine().code ? 0 : Math.floor(myCls() / 100); }   // 담당은 모든 학년(맡은 학년만 고침), 담임은 자기 학년
  function sync(force){
    if(room() || (!mine().code && !myCls()) || (!demo() && !board())) return Promise.resolve(view());
    if(busy) return busy;
    if(!force && Date.now() - lastTry < 45000) return Promise.resolve(view());
    lastTry = Date.now(); var g = scope(), v0 = view();
    busy = post({op: "get", g: g, since: v0.g === g ? v0.ver : 0}).then(function(r){ busy = null; var ch = !r.same; take(r, g); if(ch) fire(); hot(); return V; }, function(e){ busy = null; throw e; });
    return busy;
  }
  function fire(){ try{ window.dispatchEvent(new Event("tt-gnote")); window.dispatchEvent(new Event("tt-home-change")); }catch(e){} }
  function hot(){                                                       // 급한 전달: 담임 화면에 한 번 알림
    var c = myCls(), td = ymd(), seen = []; if(!c) return; try{ seen = JSON.parse(localStorage.getItem(SEEN) || "[]"); }catch(e){}
    pick(view(), {cls: c, day: td}).forEach(function(x){
      var id = x.id + "|" + (x.ed || x.at); if(!x.hot || ackOf(V, td, x.id, c)[0] || seen.indexOf(id) >= 0 || Date.now() - (x.ed || x.at) > 3 * 3600000) return;
      seen.push(id); try{ localStorage.setItem(SEEN, JSON.stringify(seen.slice(-30))); }catch(e){}
      if(TT.ui && TT.ui.toast) TT.ui.toast("급한 학년부 전달 · " + x.t, function(){ ack([x.id], td, {on: true}); }, "확인했어요", 20000);
    });
  }
  function ack(ids, day, o){                                            // 먼저 화면에 반영하고 서버로 (실패하면 되돌림)
    var c = myCls(); if(!c || !ids.length) return Promise.resolve();
    var v = view(), back = JSON.stringify(v.ack);
    ids.forEach(function(id){ var k = day + "|" + id, a = v.ack[k] = v.ack[k] || {}, q = (a[c] || [0, null]).slice(); if(o.on != null) q[0] = o.on ? q[0] || Date.now() : 0; if(o.n !== undefined) q[1] = o.n; a[c] = q; });
    fire();
    return post(Object.assign({op: "ack", cls: c, day: day, ids: ids, by: who()}, o)).then(function(r){ var g = scope(); if(g === 0){ lastTry = 0; v.ver = 0; return sync(true); } take(r, g); fire(); },
      function(e){ try{ v.ack = JSON.parse(back); }catch(x){} fire(); if(TT.ui) TT.ui.toast("확인을 보내지 못했어요 · " + errText(e)); });
  }
  /* 확인 전인 반 (담당 화면·홈 한 줄) */
  function waiting(day, w, gs){
    var v = view(), n = v.n || {1: 6, 2: 6, 3: 6}, out = [];
    (gs || []).forEach(function(g){ for(var c = 1; c <= (n[g] || 0); c++){ var cc = g * 100 + c, L = pick(v, {cls: cc, day: day, w: w}); if(L.length && L.some(function(x){ return !ackOf(v, day, x.id, cc)[0]; })) out.push(cc); } });
    return out;
  }

  /* ── 담임 조회·종례 카드 (shared/stage.js) ── */
  function css(){
    if(document.getElementById("gnCss")) return; var s = document.createElement("style"); s.id = "gnCss";
    s.textContent = ".gnCard{border:1.5px solid var(--t-accent);border-left-width:6px;border-radius:12px;padding:10px 12px;margin:0 0 12px;background:var(--t-card)}"
      + ".gnCard .gnH{display:flex;align-items:center;gap:6px;margin:0 0 4px;font-size:14.5px;font-weight:800;color:var(--t-accent)}.gnCard .gnH small{font-size:12.5px;font-weight:700;color:var(--t-sub)}.gnCard .gnH .sp{flex:1}"
      + ".gnCard ul{list-style:none;margin:0;padding:0}.gnCard li{display:flex;align-items:flex-start;gap:8px;padding:7px 0;border-top:1px dashed var(--t-line)}.gnCard li:first-child{border-top:0}"
      + ".gnCk{flex:none;width:24px;height:24px;border-radius:50%;border:2px solid var(--t-line);background:var(--t-card);color:transparent;padding:0;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}.gnCk i.tti{margin:0;width:15px;height:15px}.gnCk[aria-pressed=true]{background:var(--t-accent);border-color:var(--t-accent);color:var(--t-on,#fff)}.gnCk:disabled{opacity:.45;cursor:default}"
      + ".gnTx{flex:1;min-width:0;font-size:15px;font-weight:700;color:var(--t-ink);line-height:1.45;word-break:keep-all;overflow-wrap:anywhere}.gnCard li.ok .gnTx{color:var(--t-faint);font-weight:600;text-decoration:line-through}.gnTx>i.tti{color:var(--t-accent)}"
      + ".gnTg{display:inline-block;margin-left:6px;padding:1px 8px;border-radius:999px;background:var(--t-chip);color:var(--t-sub);font-size:12px;font-weight:700;text-decoration:none;vertical-align:1px}.gnTg.hot{background:#D9483B;color:#fff}.gnTg.only{background:var(--t-accent-soft);color:var(--t-accent)}"
      + ".gnN{display:inline-flex;align-items:center;gap:4px;margin-top:4px;font-size:12.5px;color:var(--t-sub);font-weight:700}.gnN input{width:56px;height:32px;box-sizing:border-box;font:inherit;font-size:16px;text-align:center;border:1px solid var(--t-line);border-radius:9px;background:var(--t-card);color:var(--t-ink)}"
      + ".gnAc{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.gnB{font:inherit;font-size:13px;font-weight:700;min-height:34px;padding:0 12px;border:1px solid var(--t-line);border-radius:9px;background:var(--t-card);color:var(--t-ink);cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}.gnB.p{background:var(--t-accent);border-color:var(--t-accent);color:var(--t-on,#fff)}"
      + ".gnPic{border:0;background:none;padding:0;font:inherit;font-size:12.5px;font-weight:700;color:var(--t-accent);cursor:pointer;margin-left:6px;text-decoration:underline}.gnNone{margin:0 0 10px;font-size:13px;color:var(--t-sub)}"
      + ".stgM .gnCk{width:30px;height:30px;min-width:0;min-height:0;position:relative}.stgM .gnCk::after{content:'';position:absolute;inset:-7px -9px}.stgM .gnCard .gnB{min-height:44px}.stgM .gnN input{height:40px}"
      + ".gnDlg{border:0;border-radius:16px;padding:12px;max-width:min(92vw,900px);background:var(--t-card,#fff)}.gnDlg img{display:block;max-width:100%;max-height:78vh;border-radius:10px}.gnDlg button{margin-top:8px}";
    document.head.appendChild(s);
  }
  function card(day, w, rel){                                           // rel: today | past | future
    var c = myCls(); if(!c || room()) return ""; css();
    var v = view(), L = pick(v, {cls: c, day: day, w: w}); if(rel === "today") sync().catch(function(){});
    if(!L.length) return v.ver ? '<p class="gnNone">' + ic("megaphone") + (rel === "today" ? "오늘 " : md(day) + " ") + SLOT[w] + " 학년부 전달은 없어요</p>" : "";
    var left = L.filter(function(x){ return !ackOf(v, day, x.id, c)[0]; });
    return '<section class="gnCard" aria-label="학년부 전달"><div class="gnH">' + ic("megaphone") + "학년부 전달 <small>" + SLOT[w] + " · " + (left.length ? "전할 것 " + left.length + "건" : "모두 전했어요") + "</small></div><ul>"
      + L.map(function(x){ var a = ackOf(v, day, x.id, c), k = kind(x.k), g = Math.floor(c / 100);
        return '<li class="' + (a[0] ? "ok" : "") + '"><button type="button" class="gnCk" data-gn="ack" data-id="' + x.id + '" data-day="' + day + '" aria-pressed="' + !!a[0] + '" aria-label="전했어요: ' + esc(x.t) + '"' + (rel === "future" ? " disabled" : "") + ">" + ic("check") + '</button><span class="gnTx">' + ic(k[2]) + esc(x.t)
          + (x.hot ? '<span class="gnTg hot">급함</span>' : "") + (x.to === "t" ? '<span class="gnTg only">담임에게만</span>' : "") + (x.src && x.src !== g + "학년부" ? '<span class="gnTg">' + esc(x.src) + "</span>" : "") + (x.cls && x.cls.length ? '<span class="gnTg">' + clsTag(x) + "</span>" : "") + (x.due ? '<span class="gnTg">' + md(x.due) + "까지</span>" : "") + (x.ed ? '<span class="gnTg">고쳐졌어요</span>' : "")
          + (x.pic ? '<button type="button" class="gnPic" data-gn="pic" data-id="' + x.id + '">사진 보기</button>' : "")
          + (x.col && rel !== "future" ? '<br><label class="gnN">우리 반 낸 수 <input type="number" inputmode="numeric" min="0" max="60" data-gnn="' + x.id + '" data-day="' + day + '" value="' + (a[1] == null ? "" : a[1]) + '" aria-label="낸 학생 수">명</label>' : "") + "</span></li>"; }).join("")
      + '</ul><div class="gnAc">' + (left.length > 1 && rel !== "future" ? '<button type="button" class="gnB p" data-gn="all" data-day="' + day + '" data-w="' + w + '">모두 전했어요</button>' : "")
      + '<a class="gnB" href="' + (TT.BASE || "./") + "apps/gnote/?d=" + day + '">모아 보기·인쇄</a></div></section>';
  }
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("[data-gn]"); if(!b) return; var k = b.getAttribute("data-gn"), id = b.getAttribute("data-id"), day = b.getAttribute("data-day");
    if(k === "ack") ack([id], day, {on: b.getAttribute("aria-pressed") !== "true"});
    if(k === "all"){ var c = myCls(); ack(pick(view(), {cls: c, day: day, w: b.getAttribute("data-w")}).filter(function(x){ return !ackOf(V, day, x.id, c)[0]; }).map(function(x){ return x.id; }), day, {on: true}); }
    if(k === "pic") showPic(id);
  });
  document.addEventListener("change", function(e){ var t = e.target; if(!t.hasAttribute || !t.hasAttribute("data-gnn")) return; ack([t.getAttribute("data-gnn")], t.getAttribute("data-day"), {n: t.value === "" ? null : Math.max(0, Math.min(60, Math.round(+t.value) || 0))}); });
  var pics = {};
  function picURL(id){ return pics[id] || (pics[id] = post({op: "pic", id: id}).then(function(r){ return "data:image/jpeg;base64," + r.data; }, function(e){ delete pics[id]; throw e; })); }
  function showPic(id){
    picURL(id).then(function(u){ css(); var d = document.createElement("dialog"); d.className = "gnDlg"; d.innerHTML = '<img alt="학년부 전달 사진"><button type="button" class="gnB">닫기</button>'; d.querySelector("img").src = u; d.querySelector("button").onclick = function(){ d.close(); }; d.addEventListener("close", function(){ d.remove(); }); document.body.appendChild(d); d.showModal(); },
      function(e){ TT.ui.toast("사진을 받지 못했어요 · " + errText(e)); });
  }
  /* 홈 브리핑 한 줄 */
  function brief(){
    if(room() || !window.TT) return null; var out = [], td = ymd(), c = myCls(), v = view(), d = new Date(), m = d.getHours() * 60 + d.getMinutes(), M = mine(), wd = d.getDay();
    if(wd < 1 || wd > 5) return null;
    if(c) ["hr", "end"].forEach(function(w){ if(w === "end" && m < 14 * 60) return; var n = pick(v, {cls: c, day: td, w: w}).filter(function(x){ return !ackOf(v, td, x.id, c)[0]; }).length; if(n) out.push(SLOT[w] + " 학년부 전달 " + n + "건"); });
    if(M.code && M.me){ var w = m < 13 * 60 ? "hr" : "end", W = waiting(td, w, M.me.gs); if(W.length) out.push(SLOT[w] + " 확인 전 " + W.map(function(x){ return Math.floor(x / 100) + "-" + x % 100; }).join("·")); }
    return out.length ? out : null;
  }

  /* ── 칠판 한 장 (교실 칠판·적기 화면 미리보기가 함께 씀) : 1920×1080 판을 크기에 맞게 줄임 ── */
  function bcss(){
    if(document.getElementById("gnbCss")) return; var s = document.createElement("style"); s.id = "gnbCss";
    s.textContent = ".gnbW{position:relative;overflow:hidden;background:var(--t-bg,#FBFAF7)}.gnb{position:absolute;left:50%;top:50%;width:1920px;height:1080px;margin:-540px 0 0 -960px;transform:scale(var(--gnb,1));display:flex;flex-direction:column;box-sizing:border-box;padding:54px 80px 44px;color:var(--t-ink,#1d2733);font-family:var(--t-font,'Noto Sans KR','Malgun Gothic',sans-serif);border-top:20px solid var(--t-accent,#2f6fb5);text-align:left}"
      + ".gnb.hot{border-top-color:#D9483B}.gnb .h{display:flex;align-items:baseline;gap:28px;flex:none;margin-bottom:26px}.gnb .h b{font-size:68px;font-weight:900;letter-spacing:-2px;color:var(--t-accent,#2f6fb5)}.gnb.hot .h b{color:#D9483B}.gnb .h span{font-size:38px;font-weight:700;color:var(--t-sub,#5b6773)}.gnb .h em{margin-left:auto;font-style:normal;font-size:38px;font-weight:800;color:var(--t-sub,#5b6773)}"
      + ".gnb .gnBd{border:0;padding:0;background:none;box-shadow:none;flex:1;min-height:0;display:flex;gap:40px}.gnb ol{flex:1;min-width:0;list-style:none;margin:0;padding:0;display:flex;flex-direction:column;justify-content:flex-start;gap:calc(22px*var(--gz,1));overflow:hidden}"
      + ".gnb li{display:flex;align-items:flex-start;gap:calc(30px*var(--gz,1));background:var(--t-card,#fff);border:2px solid var(--t-line,#dfe5ec);border-radius:26px;padding:calc(24px*var(--gz,1)) calc(34px*var(--gz,1));font-size:calc(66px*var(--gz,1));font-weight:800;line-height:1.32;word-break:keep-all;overflow-wrap:anywhere;flex:none}"
      + ".gnb li .n{flex:none;font-weight:900;color:var(--t-accent,#2f6fb5);min-width:1em}.gnb.hot li .n{color:#D9483B}.gnb li .x{flex:1;min-width:0}.gnb li small{display:inline-block;margin-left:.4em;font-size:.55em;font-weight:800;color:var(--t-accent,#2f6fb5);background:var(--t-accent-soft,#e6f0fa);border-radius:999px;padding:.12em .7em;vertical-align:.18em}.gnb li i.tti{color:var(--t-accent,#2f6fb5);margin-right:.35em}"
      + ".gnb li.ok{opacity:.42}.gnb .pic{flex:0 0 620px;display:flex;align-items:center;justify-content:center}.gnb .pic img{max-width:100%;max-height:100%;border-radius:20px;border:2px solid var(--t-line,#dfe5ec)}"
      + ".gnb .f{flex:none;display:flex;align-items:center;gap:20px;margin-top:22px;font-size:30px;font-weight:700;color:var(--t-sub,#5b6773)}.gnb .f .sp{flex:1}.gnb .f button{font:inherit;font-size:32px;font-weight:800;border:2px solid var(--t-line,#dfe5ec);background:var(--t-card,#fff);color:var(--t-ink,#1d2733);border-radius:999px;padding:14px 38px;cursor:pointer}";
    document.head.appendChild(s);
  }
  function scale(host){ var r = host.getBoundingClientRect(); host.style.setProperty("--gnb", String(Math.min(r.width / 1920, r.height / 1080) || .1)); }
  /* o: {L, slot, day, lab, hot, page, done(x)→bool, preview, onPage(n), onFold()} → 쪽 수 */
  function paint(host, o){
    bcss(); host.classList.add("gnbW"); scale(host);
    var L = o.L, d = dt(o.day), page = 0, pages = [], g0 = o.lab ? parseInt(o.lab, 10) : 0;
    host.innerHTML = '<div class="gnb' + (o.hot ? " hot" : "") + '"><div class="h"><b>' + (o.hot ? "급한 학년부 전달" : "학년부 전달") + "</b><span>" + (o.hot ? "" : SLOT[o.slot] + " · ") + (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + DOW[d.getDay()] + "요일</span><em>" + esc(o.lab || "") + '</em></div><div class="gnBd"><ol></ol><div class="pic" hidden></div></div><div class="f"></div></div>';
    var bd = host.querySelector(".gnb"), ol = bd.querySelector("ol"), pic = bd.querySelector(".pic"), f = bd.querySelector(".f");
    f.innerHTML = '<span class="pg">&nbsp;</span><button type="button">&nbsp;</button>';   // 아래 줄 높이를 먼저 잡아 두고 글자 크기를 맞춤
    function li(x, i){ return '<li class="' + (o.done && o.done(x) ? "ok" : "") + '"><span class="n">' + (i + 1) + '</span><span class="x">' + ic(kind(x.k)[2]) + esc(x.t) + (x.cls && x.cls.length ? "<small>" + clsTag(x) + "</small>" : "") + (x.due ? "<small>" + md(x.due) + "까지</small>" : "") + (x.src && g0 && x.src !== g0 + "학년부" ? "<small>" + esc(x.src) + "</small>" : "") + "</span></li>"; }
    function fits(){ return ol.scrollHeight <= ol.clientHeight + 1; }
    function put(a, n){                                                 // a번째부터 n개를 넣고 글자를 1 → 0.6 까지 줄여 봄
      var S = L.slice(a, a + n); ol.innerHTML = S.map(function(x, k){ return li(x, a + k); }).join(""); pic.hidden = !S.some(function(x){ return x.pic; });
      for(var z = 1.15; z >= .6; z -= .05){ bd.style.setProperty("--gz", z.toFixed(2)); if(fits()) return true; } return false;
    }
    for(var a = 0; a < L.length;){ var n = Math.min(6, L.length - a); while(n > 1 && !put(a, n)) n--; pages.push([a, n]); a += n; }
    if(!pages.length) return 0;
    page = Math.max(0, Math.min(pages.length - 1, o.page || 0)); put(pages[page][0], pages[page][1]);
    var P = L.slice(pages[page][0], pages[page][0] + pages[page][1]).filter(function(x){ return x.pic; })[0];
    if(P){ if(P.photo) pic.innerHTML = '<img alt="" src="data:image/jpeg;base64,' + P.photo + '">'; else picURL(P.id).then(function(u){ if(pic.isConnected) pic.innerHTML = '<img alt="" src="' + u + '">'; }, function(){ pic.hidden = true; }); }
    f.innerHTML = '<span class="pg">' + (pages.length > 1 ? (page + 1) + " / " + pages.length + "쪽" : "") + "</span>" + (pages.length > 1 && !o.preview ? '<button type="button" data-p="-1">이전</button><button type="button" data-p="1">다음</button>' : "") + '<span class="sp"></span>' + (o.preview ? "<span>칠판에 이렇게 보여요</span>" : '<button type="button" data-p="x">작게 접기</button>');
    f.onclick = function(e){ var b = e.target.closest("button"); if(!b) return; if(b.dataset.p === "x") return o.onFold && o.onFold(); if(o.onPage) o.onPage((page + +b.dataset.p + pages.length) % pages.length); };
    if(window.TT_ICFILL) TT_ICFILL(host);
    return pages.length;
  }

  /* ── 문구(쿨메신저·단톡 붙여 넣기) ── */
  function text(L, day, lab){
    var out = ["[" + (lab || "학년부") + " 전달] " + md(day)];
    ["hr", "end"].forEach(function(w){ var S = L.filter(function(x){ return x.w === w; }); if(!S.length) return; out.push("", "■ " + SLOT[w]); S.forEach(function(x, i){ out.push((i + 1) + ". " + x.t + (x.cls && x.cls.length ? " (" + clsTag(x) + ")" : "") + (x.due ? " [" + md(x.due) + "까지]" : "") + (x.to === "t" ? " [담임 선생님만]" : "")); }); });
    return out.join("\n");
  }

  /* ── 견본 모드: 업무판 없이 이 탭 안에서만 ── */
  function demoOp(o){
    var D = null; try{ D = JSON.parse(localStorage.getItem("ttgn_demo") || "null"); }catch(e){}
    if(!D){ var t = Date.now(), td = ymd(), mk = function(i, w, k, tx, ex){ return Object.assign({id: "gd" + i, gs: [3], cls: [], d: td, w: w, k: k, t: tx, to: "", hot: 0, rp: [], until: "", col: 0, due: "", src: "3학년부", by: "조사회", sid: "sd", at: t - 9e5 + i, ed: 0, pic: 0}, ex || {}); };
      D = {ver: t, n: {1: 6, 2: 6, 3: 6}, items: [mk(1, "hr", "move", "3교시 진로 특강, 2교시 끝나면 체육관으로 이동해요"), mk(2, "hr", "turn", "현장체험 동의서 걷어 주세요", {col: 1, due: td}), mk(3, "hr", "etc", "점심시간 복도 순회 순서가 바뀌었어요 (업무판 확인)", {to: "t"}), mk(4, "hr", "prep", "내일 체육복 등교 가능해요", {cls: [302, 303, 304]}), mk(5, "end", "time", "내일은 단축 수업, 1교시 08:50 그대로 시작해요"), mk(6, "end", "event", "금요일 학년 체육대회 반 티셔츠를 챙겨요")], ack: {}};
      D.ack[td + "|gd1"] = {301: [t, null], 304: [t, null]}; D.ack[td + "|gd2"] = {301: [t, 24], 304: [t, 21]}; D.ack[td + "|gd3"] = {301: [t, null], 304: [t, null]}; D.ack[td + "|gd4"] = {304: [t, null]}; }
    var A = {id: "sd", name: "조사회", lab: "3학년부", gs: [3]}, r = {};
    if(o.op === "me") r.me = A;
    else if(o.op === "put") o.items.forEach(function(x, i){ D.items.push(Object.assign({}, x, {id: "gx" + Date.now() + i, src: A.lab, by: A.name, sid: A.id, at: Date.now(), ed: 0, pic: 0, photo: undefined})); });
    else if(o.op === "del") D.items = D.items.filter(function(x){ return x.id !== o.id; });
    else if(o.op === "edit"){ D.items.forEach(function(x){ if(x.id === o.id) Object.assign(x, o.item, {ed: Date.now(), pic: 0, photo: undefined}); }); Object.keys(D.ack).forEach(function(k){ if(k.split("|")[1] === o.id) delete D.ack[k]; }); }
    else if(o.op === "ack") o.ids.forEach(function(id){ var k = o.day + "|" + id, a = D.ack[k] = D.ack[k] || {}, c = a[o.cls] || [0, null]; if(o.on != null) c[0] = o.on ? Date.now() : 0; if(o.n !== undefined) c[1] = o.n; a[o.cls] = c; });
    else if(o.op === "pic") return Promise.reject(new Error("견본에는 사진이 없어요"));
    if(/put|del|edit|ack/.test(o.op)) D.ver = Math.max(Date.now(), D.ver + 1);
    try{ localStorage.setItem("ttgn_demo", JSON.stringify(D)); }catch(e){}
    return Promise.resolve(Object.assign({ok: true, now: Date.now()}, JSON.parse(JSON.stringify(D)), r));
  }

  /* ── 적기 규칙 (학년부 전달 화면과 빠른 입력 창이 함께 씀) ── */
  function me(){ var M = mine(); return demo() ? {id: "sd", name: "조사회", lab: "3학년부", gs: [3]} : M.code ? M.me : null; }
  function off(s){ var w = dt(s).getDay(); return w === 0 || w === 6 || TT.cal.raw().some(function(e){ return e.k === "off" && e.d === s; }); }
  function step(s, n){ var d = dt(s), i = 0; do{ d.setDate(d.getDate() + n); }while(off(ymd(d)) && ++i < 60); return ymd(d); }
  function nx(){ return step(ymd(), 1); }
  function nx0(){ var t = ymd(), n = nx(), d = dt(t); d.setDate(d.getDate() + 1); return ymd(d) === n ? "내일" : md(n); }
  function lines(t){ return String(t || "").split(/\n+/).map(function(x){ return x.replace(/^\s*(?:[-•·*▪■□●○◦]+|\(?\d{1,2}[.)](?!\d)|[①-⑳])\s*/, "").replace(/\s+/g, " ").trim(); }).filter(function(x){ return x.length > 1; }); }
  function names(t){
    var out = []; try{ TT.roster.classes().forEach(function(c){ (c.students || []).forEach(function(s){ if(s.name && s.name.length >= 3 && t.indexOf(s.name) >= 0 && !out.some(function(o){ return o[0] === s.name; })) out.push([s.name, c.grade + "-" + c.cls + " " + s.no + "번"]); }); }); }catch(e){}
    return out;
  }
  function defW(){ var d = new Date(), h = d.getHours() * 60 + d.getMinutes(), t = ymd(); return off(t) || h >= 16 * 60 + 20 ? [nx() + "|hr"] : h < 9 * 60 ? [t + "|hr"] : [t + "|end"]; }

  /* ── v2.254 빠른 입력 창: 어느 화면에서나 (왼쪽 메뉴 단추 · Alt+G · 휴대폰 홈 단추 · [추가] · 검색창 "학년: …") 메뉴를 거치지 않고 바로 적어 보냄. 담당 열쇠가 있는 기기에서만 ── */
  var BASE = (function(){ var s = document.currentScript && document.currentScript.src; try{ return new URL("../", s).href; }catch(e){ return "./"; } })();
  var Q = null, QD = "";                                                // QD: 닫아도 남겨 두는 글(이 화면에 있는 동안)
  function qcss(){
    if(document.getElementById("gnQCss")) return; var s = document.createElement("style"); s.id = "gnQCss";
    s.textContent = "dialog.gnQ{border:0;border-radius:16px;padding:14px 16px 16px;width:min(560px,94vw);max-height:92vh;overflow:auto;box-sizing:border-box;background:var(--t-card,#fff);color:var(--t-ink,#1d2733);font-family:var(--t-font,'Malgun Gothic',sans-serif);box-shadow:0 18px 50px rgba(20,40,70,.28);word-break:keep-all}dialog.gnQ::backdrop{background:rgba(20,30,45,.4)}"
      + ".gnQ h2{display:flex;align-items:center;gap:6px;margin:0 0 10px;font-size:16px;font-weight:800}.gnQ h2 small{font-size:12.5px;font-weight:600;color:var(--t-sub)}.gnQ h2 .x{margin-left:auto;width:44px;height:36px;border:1px solid var(--t-line);border-radius:10px;background:var(--t-card);color:var(--t-sub);font:inherit;font-size:13px;cursor:pointer}.gnQ i.tti{color:var(--t-accent)}"
      + ".gnQ textarea{display:block;width:100%;box-sizing:border-box;min-height:96px;font:inherit;font-size:17px;line-height:1.5;border:1.5px solid var(--t-line);border-radius:12px;padding:10px 12px;resize:vertical;background:var(--t-card);color:var(--t-ink)}.gnQ textarea:focus{outline:3px solid var(--t-focus,#7fb0e6);border-color:var(--t-accent)}"
      + ".gnQ .r{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.gnQ .r button{font:inherit;font-size:14px;font-weight:700;min-height:40px;padding:0 13px;border:1px solid var(--t-line);border-radius:999px;background:var(--t-card);color:var(--t-ink);cursor:pointer}.gnQ .r button[aria-pressed=true]{background:var(--t-accent-soft);border-color:var(--t-accent);color:var(--t-accent)}"
      + ".gnQ label{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:14.5px;font-weight:700;min-height:40px;cursor:pointer}.gnQ label input{width:20px;height:20px;accent-color:var(--t-accent)}.gnQ label small{font-weight:500;color:var(--t-sub);font-size:12.5px}"
      + ".gnQ .m{margin:8px 0 0;font-size:13px;color:var(--t-sub)}.gnQ .m.w{color:#D9483B;font-weight:700}.gnQ .m button{font:inherit;font-weight:700;border:0;background:none;color:var(--t-accent);text-decoration:underline;cursor:pointer;min-height:32px;padding:0 4px}"
      + ".gnQ .a{display:flex;gap:8px;margin-top:10px}.gnQ .a button{font:inherit;font-size:15px;font-weight:800;min-height:48px;padding:0 16px;border:1px solid var(--t-line);border-radius:12px;background:var(--t-card);color:var(--t-ink);cursor:pointer;white-space:nowrap}.gnQ .a .p{flex:1;background:var(--t-accent);border-color:var(--t-accent);color:var(--t-on,#fff);font-size:16px}.gnQ .a .p:disabled{opacity:.5;cursor:default}"
      + "@media(max-width:600px){dialog.gnQ{margin:10px auto auto}.gnQ .r button{min-height:44px;padding:0 11px}.gnQ h2 .x{height:44px}}";
    document.head.appendChild(s);
  }
  function quick(text){
    var a = me(); if(!a || room()) return false;
    if(Q && Q.open){ if(text) Q.fill(text); return true; }
    qcss(); var d = Q = document.createElement("dialog"), w = defW(), gs = a.gs.slice(), to = "", ok = "", busyQ = false, t = ymd(), n = nx(), nn = nx0();
    var W = [[t + "|hr", "오늘 조회"], [t + "|end", "오늘 종례"], [n + "|hr", nn + " 조회"], [n + "|end", nn + " 종례"]];
    d.className = "gnQ"; d.setAttribute("aria-label", "학년부 전달 빠르게 적기");
    d.innerHTML = "<h2>" + ic("megaphone") + "학년부 전달 <small>" + esc(a.lab) + '</small><button type="button" class="x" data-q="x">닫기</button></h2>'
      + '<textarea maxlength="2000" aria-label="전할 말" placeholder="전할 말을 적어요. 줄을 바꾸면 한 건씩 나뉘어요"></textarea><div class="r" data-r="w" role="group" aria-label="언제"></div>' + (a.gs.length > 1 ? '<div class="r" data-r="g" role="group" aria-label="학년"></div>' : "")
      + '<label><input type="checkbox"><span>담임에게만 전달 <small></small></span></label><p class="m" role="status"></p><div class="a"><button type="button" data-q="more">자세히 적기</button><button type="button" class="p" data-q="send">보내기</button></div>';
    var T = d.querySelector("textarea"), msg = d.querySelector(".m"), S = d.querySelector(".p");
    function chips(){
      d.querySelector("[data-r=w]").innerHTML = W.map(function(x){ return '<button type="button" data-w="' + x[0] + '" aria-pressed="' + (w.indexOf(x[0]) >= 0) + '">' + x[1] + "</button>"; }).join("");
      var g = d.querySelector("[data-r=g]"); if(g) g.innerHTML = a.gs.map(function(x){ return '<button type="button" data-g="' + x + '" aria-pressed="' + (gs.indexOf(x) >= 0) + '">' + x + "학년</button>"; }).join("");
      d.querySelector("label small").textContent = to ? "교실 칠판에는 나오지 않아요" : "지금은 담임 선생님과 교실 칠판 둘 다 가요";
    }
    function live(){ var c = lines(T.value).length; QD = T.value; S.disabled = busyQ || !c || !w.length || !gs.length; S.textContent = busyQ ? "보내는 중" : c > 1 ? c + "건 보내기" : "보내기"; msg.className = "m"; msg.textContent = !w.length ? "언제 전할지 골라 주세요" : !gs.length ? "학년을 골라 주세요" : gs.join("·") + "학년 모든 반에 보내요"; }
    d.fill = function(x){ T.value = T.value.trim() && T.value.trim() !== x ? T.value.replace(/\s*$/, "\n") + x : x; live(); };
    function send(){
      if(S.disabled) return; var N = names(T.value);
      if(N.length && ok !== T.value){                                    // 학생 이름은 번호로 바꾸고 한 번 더 확인
        var was = T.value, fx = was; N.forEach(function(q){ fx = fx.split(q[0]).join(q[1]); }); T.value = fx; live(); msg.className = "m w"; msg.innerHTML = "학생 이름(" + esc(N.map(function(q){ return q[0]; }).join(", ")) + ')을 번호로 바꿨어요. 맞으면 [보내기]를 한 번 더 눌러 주세요. <button type="button" data-q="keep">이름이 아니에요, 되돌리기</button>'; d.was = was; return;
      }
      var L = []; w.forEach(function(x){ var p = x.split("|"); lines(T.value).forEach(function(y){ L.push({t: y.slice(0, 200), d: p[0], w: p[1], k: guess(y), gs: gs, cls: [], to: to, hot: 0, col: 0, due: "", rp: [], until: ""}); }); });
      busyQ = true; live();
      post({op: "put", code: mine().code, items: L}).then(function(r){
        take(r, 0); QD = ""; T.value = ""; d.close(); fire(); var ids = r.ids || [];
        TT.ui.toast(L.length + "건을 보냈어요 · " + w.map(function(x){ return W.filter(function(y){ return y[0] === x; })[0][1]; }).join(", ") + (to ? " · 담임에게만" : ""), ids.length ? function(){
          ids.reduce(function(p, id){ return p.then(function(){ return post({op: "del", code: mine().code, id: id}).then(function(z){ take(z, 0); }); }); }, Promise.resolve()).then(function(){ fire(); TT.ui.toast("거뒀어요"); }, function(e){ TT.ui.toast("거두지 못했어요 · " + errText(e)); });
        } : null, "거두기", 9000);
      }, function(e){ busyQ = false; live(); msg.className = "m w"; msg.textContent = "보내지 못했어요 · " + errText(e); });
    }
    d.addEventListener("click", function(e){
      if(e.target === d){ d.close(); return; }                          // 바깥을 누르면 닫힘(적던 글은 남음)
      var b = e.target.closest("button"); if(!b) return;
      if(b.dataset.w || b.dataset.g){ var A = b.dataset.w ? w : gs, v = b.dataset.w || +b.dataset.g, i = A.indexOf(v); if(i >= 0) A.splice(i, 1); else A.push(v); A.sort(); chips(); live(); return; }
      var q = b.dataset.q; if(q === "x") d.close(); else if(q === "send") send(); else if(q === "keep"){ T.value = ok = d.was; live(); }
      else if(q === "more"){ try{ sessionStorage.setItem("tt_gnote_draft", T.value); }catch(x){} QD = ""; d.close(); if(window.TT_GNOTE_DRAFT) TT_GNOTE_DRAFT(); else location.href = BASE + "apps/gnote/" + (demo() ? "?demo=1" : ""); }
    });
    d.querySelector("label input").onchange = function(){ to = this.checked ? "t" : ""; chips(); };
    T.addEventListener("input", live); d.addEventListener("keydown", function(e){ if(e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.isComposing){ e.preventDefault(); send(); } });
    d.addEventListener("close", function(){ d.remove(); Q = null; });
    document.body.appendChild(d); T.value = QD; if(text) d.fill(text); chips(); live(); d.showModal(); T.focus(); T.setSelectionRange(T.value.length, T.value.length);
    if(window.TT_ICFILL) TT_ICFILL(d);
    return true;
  }
  function fire(){ window.dispatchEvent(new CustomEvent("tt-gnote")); try{ window.dispatchEvent(new CustomEvent("tt-home-change", {detail: "gnote"})); }catch(e){} }

  window.TT_GNOTE = {KINDS: KINDS, SLOT: SLOT, kind: kind, guess: guess, on: on, pick: pick, clsTag: clsTag, ackOf: ackOf, mine: mine, save: save, myCls: myCls, view: view, take: take, sync: sync, scope: scope, post: post, errText: errText, ack: ack, waiting: waiting, card: card, brief: brief,
    paint: paint, rescale: scale, text: text, picURL: picURL, showPic: showPic, css: css, md: md, ymd: ymd, dt: dt, esc: esc, ic: ic, board: board, demo: demo,
    me: me, off: off, step: step, nx: nx, nx0: nx0, lines: lines, names: names, defW: defW, quick: quick};

  /* 첫 화면만: 조회·종례 앞뒤로는 1분, 나머지 일과 중에는 5분마다 (화면이 보일 때만) */
  if(window.TT && !room() && !/\/apps\//.test(location.pathname)){
    var go = function(){ if(document.hidden) return; var d = new Date(), m = d.getHours() * 60 + d.getMinutes(); if(d.getDay() < 1 || d.getDay() > 5 || m < 420 || m > 1080) return;
      var near = m >= 460 && m <= 560 || m >= 850 && m <= 1010; if(near || Date.now() - lastTry > 290000) sync().catch(function(){}); };
    setTimeout(function(){ sync().catch(function(){}); }, 3000); setInterval(go, 60000);
    document.addEventListener("visibilitychange", function(){ if(!document.hidden) go(); });
  }
})();
