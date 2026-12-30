/* 쌤 노트 · 📊 간단 설문 (apps/short 화면 안) — 1~5문항을 만들고, 짧은 주소·QR로 돌리고, 결과를 바로 봄 (PLAN_빠른설문, v2.159)
   TTPOLL.mount(el, ctx)  ctx = {post(o), root, schoolPart(), makeShort(url, title) → Promise<code>, link(code), bigU(url, title), esc, toast}
   · 만든 설문의 관리 열쇠는 이 기기(tt_poll_v1)에만 둠. 서버에는 해시만. 이름·기기 정보는 받지 않음. */
(function(){
  "use strict";
  var KEY = "tt_poll_v1", K_NAME = {c: "객관식", yn: "예·아니요", star: "별점", text: "한 줄 글"};
  var S = null, timer = null, ctx = null, box = null, cur = null;
  var draft = {title: "", qs: [{k: "c", t: "", o: ["", ""]}], mins: 0};
  function store(){ if(!S){ S = TT.store.get(KEY, null) || {}; if(!Array.isArray(S.mine)) S.mine = []; } return S; }
  function save(){ TT.store.set(KEY, S); }
  function esc(s){ return ctx.esc(s); }
  function stop(){ clearInterval(timer); timer = null; }

  function mount(el, c){ ctx = c; box = el; store(); stop(); cur ? results() : form(); }

  function form(){
    stop(); cur = null;
    var d = draft;
    box.innerHTML = '<div class="two"><section class="box"><h2>새 간단 설문</h2>'
      + '<label>제목<input id="pT" maxlength="60" placeholder="예: 오늘 급식 어땠어요?" value="' + esc(d.title) + '"></label>'
      + '<div id="pQs">' + d.qs.map(qHtml).join("") + "</div>"
      + '<div class="go" style="justify-content:flex-start;flex-wrap:wrap">' + (d.qs.length < 5 ? ["c", "yn", "star", "text"].map(function(k){ return '<button class="btn" type="button" data-add="' + k + '">＋ ' + K_NAME[k] + "</button>"; }).join("") : '<span class="hint">문항은 5개까지예요</span>') + "</div>"
      + '<label>끝나는 때 <span class="hint">지나면 저절로 닫혀요</span><div class="splchips" id="pM">' + [[0, "닫을 때까지"], [60, "1시간"], [1440, "오늘 하루"], [10080, "1주"]].map(function(x){ return '<button type="button" class="btn" data-m="' + x[0] + '" aria-pressed="' + (d.mins === x[0]) + '">' + x[1] + "</button>"; }).join("") + "</div></label>"
      + '<div class="err" id="pErr"></div><div class="go"><button class="btn primary" type="button" id="pMk">만들고 QR 띄우기</button></div>'
      + '<p class="hint"><i class=tti data-ic=lock></i>이름은 받지 않아요 · 한 줄 글은 선생님만 봐요 · 의견 모으기용이에요 · 한 사람 한 표 투표는 🗳️ 투표 탭에서</p></section>'
      + '<section class="box"><h2>내가 만든 설문</h2>' + mineHtml() + "</section></div>";
    box.querySelector("#pT").oninput = function(){ d.title = this.value; };
    box.querySelectorAll("[data-qt]").forEach(function(i){ i.oninput = function(){ d.qs[+i.dataset.qt].t = i.value; }; });
    box.querySelectorAll("[data-qo]").forEach(function(i){ i.oninput = function(){ var a = i.dataset.qo.split("."); d.qs[+a[0]].o[+a[1]] = i.value; }; });
    box.querySelectorAll("[data-add]").forEach(function(b){ b.onclick = function(){ var k = b.dataset.add; d.qs.push(k === "c" ? {k: k, t: "", o: ["", ""]} : {k: k, t: ""}); form(); }; });
    box.querySelectorAll("[data-del]").forEach(function(b){ b.onclick = function(){ d.qs.splice(+b.dataset.del, 1); if(!d.qs.length) d.qs.push({k: "c", t: "", o: ["", ""]}); form(); }; });
    box.querySelectorAll("[data-oadd]").forEach(function(b){ b.onclick = function(){ var q = d.qs[+b.dataset.oadd]; if(q.o.length < 8){ q.o.push(""); form(); } }; });
    box.querySelectorAll("[data-m]").forEach(function(b){ b.onclick = function(){ d.mins = +b.dataset.m; form(); }; });
    box.querySelector("#pMk").onclick = make;
    box.querySelectorAll("[data-open]").forEach(function(b){ b.onclick = function(){ cur = store().mine.filter(function(x){ return x.id === b.dataset.open; })[0]; results(); }; });
  }
  function qHtml(q, i){
    return '<div class="splq"><div class="splqh"><b>' + (i + 1) + ". " + K_NAME[q.k] + '</b><button type="button" class="btn" data-del="' + i + '" title="이 문항 빼기">✕</button></div>'
      + '<input data-qt="' + i + '" maxlength="80" placeholder="' + (q.k === "text" ? "예: 급식에 바라는 점을 적어 주세요" : "문항 글") + '" value="' + esc(q.t) + '">'
      + (q.k === "c" ? q.o.map(function(o, j){ return '<input data-qo="' + i + "." + j + '" maxlength="40" placeholder="보기 ' + (j + 1) + '" value="' + esc(o) + '">'; }).join("") + (q.o.length < 8 ? '<button type="button" class="btn" data-oadd="' + i + '">＋ 보기 더하기</button>' : "") : "")
      + (q.k === "yn" ? '<div class="hint">학생 화면: [예] [아니요]</div>' : q.k === "star" ? '<div class="hint">학생 화면: ★ 1~5개</div>' : "") + "</div>";
  }
  function mineHtml(){
    var L = store().mine.slice().reverse();
    if(!L.length) return '<div class="empty">아직 만든 설문이 없어요.<br><small>왼쪽에서 문항을 적고 [만들고 QR 띄우기]를 눌러 보세요.</small></div>';
    return '<div class="splist">' + L.map(function(x){ return '<button type="button" class="splitem" data-open="' + esc(x.id) + '"><b>' + esc(x.title) + "</b><small>" + esc(x.at || "") + (x.code ? " · " + esc(ctx.shortShown(x.code)) : "") + "</small></button>"; }).join("") + "</div>";
  }
  function make(){
    var d = draft, e = box.querySelector("#pErr"), b = box.querySelector("#pMk"); e.textContent = "";
    var qs = d.qs.map(function(q){ var o = {k: q.k, t: q.t.trim()}; if(q.k === "c") o.o = q.o.map(function(x){ return x.trim(); }).filter(String); return o; });
    if(!d.title.trim()){ e.textContent = "제목을 적어 주세요."; return; }
    for(var i = 0; i < qs.length; i++){ if(!qs[i].t){ e.textContent = (i + 1) + "번 문항 글을 적어 주세요."; return; } if(qs[i].k === "c" && qs[i].o.length < 2){ e.textContent = (i + 1) + "번 객관식은 보기가 2개 이상 필요해요."; return; } }
    b.disabled = true; b.textContent = "만드는 중…";
    var close = d.mins ? Date.now() + d.mins * 60000 : 0, title = d.title.trim();
    ctx.post({action: "pollnew", title: title, qs: qs, close: close}).then(function(r){
      var target = ctx.root + "p/?" + ctx.schoolPart() + "&i=" + r.id;
      return ctx.makeShort(target, "[설문] " + title).then(function(code){
        var it = {id: r.id, key: r.key, title: title, code: code, at: new Date().toLocaleString("ko-KR", {month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit"}), close: close};
        store().mine.push(it); save(); draft = {title: "", qs: [{k: "c", t: "", o: ["", ""]}], mins: 0}; cur = it; results(); ctx.bigU(ctx.link(code), title);
      });
    }).catch(function(x){ e.textContent = ctx.err(x); b.disabled = false; b.textContent = "만들고 QR 띄우기"; });
  }

  /* ── 결과 (5초마다 새로) ── */
  function results(){
    stop(); var it = cur; if(!it){ form(); return; }
    box.innerHTML = '<section class="box splres"><div class="top"><button class="btn" type="button" id="rBack">← 내 설문</button><h2 style="flex:1">' + esc(it.title) + '</h2></div><div id="rBody" class="splbody"><div class="empty">불러오는 중…</div></div>'
      + '<div class="go" style="justify-content:flex-start;flex-wrap:wrap"><button class="btn primary" type="button" id="rQR"><i class=tti data-ic=phone></i>QR 띄우기</button><button class="btn" type="button" id="rCp">주소 복사</button><button class="btn" type="button" id="rTx">결과 복사</button><button class="btn" type="button" id="rCl">마감하기</button><button class="btn" type="button" id="rDel">지우기</button></div></section>';
    box.querySelector("#rBack").onclick = function(){ cur = null; form(); };
    box.querySelector("#rQR").onclick = function(){ ctx.bigU(ctx.link(it.code), it.title); };
    box.querySelector("#rCp").onclick = function(){ ctx.copy(ctx.link(it.code)); };
    var last = null;
    box.querySelector("#rTx").onclick = function(){ if(last) ctx.copy(plain(it, last), true); };
    box.querySelector("#rCl").onclick = function(){ var b = this, on = b.dataset.open !== "1"; ctx.post({action: "pollset", id: it.id, key: it.key, close: on}).then(function(){ ctx.toast(on ? "마감했어요" : "다시 열었어요"); load(); }).catch(function(x){ ctx.toast(ctx.err(x)); }); };
    box.querySelector("#rDel").onclick = function(){
      var b = this; if(b.dataset.sure !== "1"){ b.dataset.sure = "1"; b.textContent = "정말 지우기 (응답도 지워져요)"; return; }
      ctx.post({action: "pollset", id: it.id, key: it.key, del: true}).then(function(){ store().mine = store().mine.filter(function(x){ return x.id !== it.id; }); save(); cur = null; form(); }).catch(function(x){ ctx.toast(ctx.err(x)); });
    };
    function load(){
      ctx.post({action: "pollres", id: it.id, key: it.key}).then(function(r){
        last = r; var host = box.querySelector("#rBody"); if(!host) return stop(); host.innerHTML = resHtml(r);
        var cl = box.querySelector("#rCl"); if(cl){ cl.textContent = r.open ? "마감하기" : "다시 열기"; cl.dataset.open = r.open ? "" : "1"; }
      }).catch(function(x){ var host = box.querySelector("#rBody"); if(host) host.innerHTML = '<div class="empty">' + esc(ctx.err(x)) + "</div>"; stop(); });
    }
    load(); timer = setInterval(function(){ if(document.hidden) return; if(!box.querySelector("#rBody")) return stop(); load(); }, 5000);
  }
  function resHtml(r){
    var head = '<div class="splrn"><b>' + r.n + '명</b> 응답 · ' + (r.open ? "🟢 받는 중" + (r.close ? " · " + new Date(r.close).toLocaleString("ko-KR", {month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit"}) + "까지" : "") : "🔴 마감") + ' <small>· 5초마다 새로 봐요</small></div>';
    return head + r.qs.map(function(q, i){
      var R = r.res[i], h = '<div class="splrq"><b>' + (i + 1) + ". " + esc(q.t) + "</b>";
      if(q.k === "text") return h + (R.texts.length ? "<ul>" + R.texts.slice().reverse().map(function(t){ return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" : '<div class="hint">아직 글이 없어요</div>') + "</div>";
      var L = q.k === "c" ? q.o : q.k === "yn" ? ["예", "아니요"] : ["★1", "★2", "★3", "★4", "★5"], tot = R.counts.reduce(function(a, b){ return a + b; }, 0), mx = Math.max.apply(null, R.counts.concat([1]));
      var avg = q.k === "star" && tot ? " · 평균 " + (R.counts.reduce(function(a, c, j){ return a + c * (j + 1); }, 0) / tot).toFixed(1) : "";
      return h + '<span class="hint">' + avg + "</span>" + L.map(function(x, j){ var c = R.counts[j], pct = tot ? Math.round(c / tot * 100) : 0; return '<div class="splbar"><span class="splbl">' + esc(x) + '</span><span class="splbt"><i style="width:' + (c / mx * 100) + '%"></i></span><span class="splbn">' + c + "명 · " + pct + "%</span></div>"; }).join("") + "</div>";
    }).join("");
  }
  function plain(it, r){
    return "📊 " + it.title + " (" + r.n + "명)\n" + r.qs.map(function(q, i){ var R = r.res[i];
      if(q.k === "text") return (i + 1) + ". " + q.t + "\n" + R.texts.map(function(t){ return "  - " + t; }).join("\n");
      var L = q.k === "c" ? q.o : q.k === "yn" ? ["예", "아니요"] : ["1점", "2점", "3점", "4점", "5점"];
      return (i + 1) + ". " + q.t + "\n" + L.map(function(x, j){ return "  " + x + ": " + R.counts[j] + "명"; }).join("\n"); }).join("\n");
  }
  window.TTPOLL = {mount: mount, stop: stop};
})();
