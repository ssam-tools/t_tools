/* 쌤 노트 · 📒 활동 장부 + 🔎 관찰 떠올리기 (PLAN_생기부기록흐름 4·6단계) — 생기부 도우미에서 씁니다.
   tt_acts_v1 {v:1, acts:[{id, date, area, title, g, who:[키], mark:{키:{role, kw[], memo}}}], clubs:[{id, name, who:[키]}]}
   · 활동 한 번 → 참여 학생마다 학생 기록(tt_notes_v1) 한 건(aid). 역할·한 일·한 줄이 없으면 plain(참여만) = 준비 신호등에서 세지 않습니다.
   · 결석 사유는 읽지도 저장하지도 않고, 우리 반의 그 날짜 결석 표시만 보고 참여에서 뺍니다. 교실 기기에는 가지 않습니다. */
(function(){
  "use strict";
  var KEY = "tt_acts_v1", N = TT.notes, R = TT.roster;
  var AREAS = [["auto", "자율", "학교 행사"], ["career", "진로", "진로 활동"], ["club", "동아리", "동아리"]];
  var ROLES = ["기획", "진행", "발표", "자료 준비", "기록", "모둠장"];
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function today(){ var x = new Date(); return x.getFullYear() + "-" + ("0" + (x.getMonth() + 1)).slice(-2) + "-" + ("0" + x.getDate()).slice(-2); }
  function md(s){ var a = String(s).split("-"); return (+a[1]) + "/" + (+a[2]); }
  function load(){ var d = TT.store.get(KEY, null) || {}; d.v = 1; d.acts = d.acts || []; d.clubs = d.clubs || []; return d; }
  function save(d){ d.updatedAt = Date.now(); TT.store.set(KEY, d); }
  function changed(){ window.dispatchEvent(new CustomEvent("tt-notes-change")); }
  function classes(){ return R.classes().filter(function(c){ return c.students.length; }); }
  function people(){ var m = {}; classes().forEach(function(c){ c.students.forEach(function(s){ m[N.key(c, s)] = {k: N.key(c, s), no: s.no, name: s.name || "", c: c}; }); }); return m; }
  function words(sc){ var x = TT.notesUI.SCENES.filter(function(s){ return s[0] === sc; })[0]; return x ? x[2] : []; }
  function absent(date){
    var G = TT.store.get("tt_guide_v1", null), h = R.home(), out = {};
    if(G && h && G.att && G.att[date]) h.students.forEach(function(s){ var r = G.att[date][String(s.no)]; if(r && r.t === "A") out[N.key(h, s)] = 1; });
    return out;
  }
  /* 장부 → 학생 기록 다시 쓰기 */
  function sync(a, P){
    var d = N.load(), old = {};
    d.recs = d.recs.filter(function(r){ if(r.aid !== a.id) return true; old[r.k] = r; return false; });
    (a.who || []).forEach(function(k){
      var m = a.mark[k] || {}, kw = m.kw || [], plain = !m.role && !kw.length && !m.memo, o = old[k];
      var text = "[" + a.title + "] " + (plain ? "참여" : [m.role ? m.role + " 역할" : "", kw.join(", ")].filter(Boolean).join(" · ") + (m.memo ? (m.role || kw.length ? " — " : "") + m.memo : ""));
      var r = {id: o ? o.id : TT.util.uid(), aid: a.id, k: k, n: P[k] ? P[k].name : (o ? o.n : ""), date: a.date, area: a.area, src: "활동 장부", act: a.title, text: text.slice(0, 1000), at: o ? o.at : Date.now()};
      if(m.role) r.role = m.role; if(kw.length) r.kw = kw.slice(0, 12); if(m.memo) r.memo = m.memo; if(plain) r.plain = 1;
      d.recs.push(r);
    });
    N.save(d);
  }

  var css = "dialog.ac{width:min(860px,96vw);height:min(660px,calc(100dvh - 16px));max-height:calc(100dvh - 16px);padding:14px 16px;box-sizing:border-box}"
    + "dialog.ac[open]{display:flex;flex-direction:column;gap:8px}.ac h2{font-size:17px;display:flex;gap:8px;align-items:center;margin:0}.ac h2 small{font-size:12px;font-weight:400;color:var(--sub)}"
    + ".ac .r{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.ac .sp{flex:1}"
    + ".ac input,.ac select,.ac textarea{font:inherit;font-size:14px;border:1px solid var(--line);border-radius:9px;padding:6px 9px;box-sizing:border-box;background:#fbfcfd;color:var(--ink);min-width:0}"
    + ".ac .ch{display:flex;gap:4px;flex-wrap:wrap;align-items:center}.ac .ch em{font-style:normal;font-size:12px;font-weight:800;color:var(--sub);min-width:30px}"
    + ".ac .ch button{font:inherit;font-size:13px;border:1px solid var(--line);background:#fff;color:var(--ink);border-radius:999px;padding:4px 11px;cursor:pointer}"
    + ".ac .ch button[aria-pressed=true]{background:#7a4fb5;border-color:#7a4fb5;color:#fff;font-weight:700}"
    + ".ac .grid{flex:1;min-height:80px;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));grid-auto-rows:max-content;gap:4px;align-content:start}"
    + ".ac .grid button{font:inherit;font-size:13.5px;text-align:left;border:1px solid var(--line);background:#fff;color:var(--ink);border-radius:8px;padding:6px 7px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
    + ".ac .grid button i{font-style:normal;font-size:11.5px;color:var(--sub);margin-right:4px}.ac .grid button[aria-pressed=true]{background:#efe7fa;border-color:#7a4fb5;color:#4b2a80;font-weight:700}"
    + ".ac .grid button.star{box-shadow:inset 0 0 0 2px #e0a100}.ac .grid button.abs{border-style:dashed;color:#a0a9b3}"
    + ".ac .box{border:1px solid var(--line);border-radius:12px;padding:8px;display:flex;flex-direction:column;gap:5px;flex:none}"
    + ".ac ul{list-style:none;margin:0;padding:0;flex:1;overflow:auto;min-height:0;display:flex;flex-direction:column;gap:5px}"
    + ".ac li{display:flex;gap:8px;align-items:center;border:1px solid var(--line);border-radius:10px;padding:8px 10px;font-size:14px}.ac li .t{flex:1;min-width:0}.ac li small{display:block;color:var(--sub);font-size:12px}"
    + "@media (max-width:600px){dialog.ac{padding:10px;gap:6px;height:calc(100dvh - 10px)}.ac h2 small{display:none}.ac .grid{grid-template-columns:repeat(4,minmax(0,1fr))}.ac .grid button{font-size:12.5px;padding:5px 3px}.ac .ch button{font-size:12px;padding:3px 8px}.ac .r>.muted{flex-basis:100%;font-size:12px}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  function dlg(cls){ var d = document.createElement("dialog"); d.className = cls; document.body.appendChild(d); d.addEventListener("close", function(){ d.remove(); }); d.showModal(); return d; }
  function chips(label, list, on, attr){ return '<div class="ch"><em>' + label + "</em>" + list.map(function(x){ return '<button type="button" data-' + attr + '="' + esc(x[0]) + '" aria-pressed="' + (!!on(x[0])) + '">' + esc(x[1]) + "</button>"; }).join("") + "</div>"; }

  function open(o){
    o = o || {};
    if(!classes().length){ TT.ui.toast("먼저 학급 명렬표에 명단을 올려 주세요."); return; }
    var d = dlg("ac");
    function list(){
      var A = load().acts.slice().sort(function(a, b){ return b.date.localeCompare(a.date); });
      d.innerHTML = '<h2>📒 활동 장부 <small>활동 한 번 등록 → 참여 학생 모두의 근거가 됩니다</small></h2><div class="r"><button type="button" class="btn primary" data-a="new">＋ 새 활동</button><button type="button" class="btn" data-a="clubs">🧩 동아리 부원</button><span class="sp"></span><button type="button" class="btn" data-a="close">닫기</button></div><ul>'
        + (A.length ? A.map(function(a){ var n = Object.keys(a.mark || {}).filter(function(k){ return a.who.indexOf(k) >= 0; }).length; return '<li><div class="t"><b>' + esc(a.title) + "</b><small>" + md(a.date) + " · " + N.area(a.area) + " · 참여 " + a.who.length + "명 · 눈에 띈 " + n + '명</small></div><button type="button" class="btn" data-e="' + a.id + '">열기</button><button type="button" class="btn" data-x="' + a.id + '" aria-label="지우기">지우기</button></li>'; }).join("")
          : '<li style="border:0;color:var(--sub)">아직 없습니다. 행사·진로 활동이 끝난 날 ＋ 새 활동으로 한 번만 등록해 보세요.</li>') + "</ul>";
      d.onclick = function(e){
        var b = e.target.closest("button"); if(!b) return;
        if(b.dataset.a === "close") d.close(); else if(b.dataset.a === "new") edit(); else if(b.dataset.a === "clubs") clubs();
        else if(b.dataset.e) edit(load().acts.filter(function(a){ return a.id === b.dataset.e; })[0]);
        else if(b.dataset.x){
          var D = load(), a = D.acts.filter(function(x){ return x.id === b.dataset.x; })[0], nd = N.load(), gone = nd.recs.filter(function(r){ return r.aid === a.id; });
          D.acts = D.acts.filter(function(x){ return x !== a; }); save(D); nd.recs = nd.recs.filter(function(r){ return r.aid !== a.id; }); N.save(nd); changed(); list();
          TT.ui.toast("활동과 학생 기록 " + gone.length + "건을 지웠습니다.", function(){ var D2 = load(); D2.acts.push(a); save(D2); var n2 = N.load(); n2.recs = n2.recs.concat(gone); N.save(n2); changed(); if(d.isConnected) list(); });
        }
      };
    }
    function edit(src){
      var P = people(), D = load(), C = classes(), h = R.home();
      var a = src ? JSON.parse(JSON.stringify(src)) : {id: TT.util.uid(), date: today(), area: "auto", title: "", g: "", who: null, mark: {}};
      var groups = C.map(function(c){ return {id: "c:" + c.id, name: (h && c.id === h.id ? "★ " : "") + c.name, who: c.students.map(function(s){ return N.key(c, s); })}; })
        .concat(D.clubs.map(function(x){ return {id: "k:" + x.id, name: "🧩 " + x.name, who: x.who}; }));
      function group(){ return groups.filter(function(g){ return g.id === a.g; })[0] || groups[0]; }
      if(!a.g){ var first = (o.cls && "c:" + o.cls) || (h && "c:" + h.id); a.g = groups.some(function(g){ return g.id === first; }) ? first : groups[0].id; }
      /* 고칠 때: 그 사이 동아리를 지웠거나 부원이 바뀌어도 저장했던 참여 학생은 빠지지 않게 */
      if(src){
        var G = groups.filter(function(g){ return g.id === a.g; })[0], extra = src.who.filter(function(k){ return !G || G.who.indexOf(k) < 0; });
        if(!G) groups.unshift({id: a.g, name: "저장한 참여 학생", who: extra});
        else if(extra.length) groups[groups.indexOf(G)] = {id: G.id, name: G.name, who: G.who.concat(extra)};
      }
      var on = {}, tab = "who", cur = "";
      function fresh(){ var ab = absent(a.date); on = {}; group().who.forEach(function(k){ if(P[k] && !ab[k]) on[k] = 1; }); }
      if(a.who) a.who.forEach(function(k){ on[k] = 1; }); else fresh();
      var ev = [];
      try{ var t = new Date(), f = new Date(t); f.setDate(f.getDate() - 100); var y = function(x){ return x.getFullYear() + "-" + ("0" + (x.getMonth() + 1)).slice(-2) + "-" + ("0" + x.getDate()).slice(-2); };
        ev = TT.cal.list(y(f), y(t)).filter(function(e){ return e.k !== "off" && e.k !== "exam"; }).reverse().slice(0, 40); }catch(x){}
      function who(){ return group().who.filter(function(k){ return P[k]; }); }
      function draw(){
        var ab = absent(a.date), W = who(), n = W.filter(function(k){ return on[k]; }).length, sc = AREAS.filter(function(x){ return x[0] === a.area; })[0][2], m = a.mark[cur] || {};
        var g = '<div class="grid" role="group" aria-label="학생">' + W.filter(function(k){ return tab === "who" || on[k]; }).map(function(k){
          var p = P[k], pressed = tab === "who" ? !!on[k] : k === cur;
          return '<button type="button" data-k="' + esc(k) + '" aria-pressed="' + pressed + '" class="' + (a.mark[k] ? "star" : "") + (ab[k] && !on[k] ? " abs" : "") + '" title="' + (ab[k] ? "이 날 결석" : "") + '"><i>' + (group().id[0] === "k" ? p.c.cls + "-" : "") + p.no + "</i>" + esc(p.name) + "</button>"; }).join("") + "</div>";
        d.innerHTML = '<h2>📒 ' + (src ? "활동 고치기" : "새 활동") + ' <small>① 활동 → ② 참여 학생 → ③ 눈에 띈 학생</small></h2>'
          + '<div class="r"><input type="date" data-f="date" value="' + a.date + '" aria-label="날짜">' + chips("", AREAS, function(x){ return x === a.area; }, "area")
          + (ev.length ? '<select data-f="ev" aria-label="학사일정에서 고르기" style="max-width:190px"><option value="">📅 학사일정에서</option>' + ev.map(function(e, i){ return '<option value="' + i + '">' + md(e.d) + " " + esc(e.t) + "</option>"; }).join("") + "</select>" : "") + "</div>"
          + '<div class="r"><input data-f="title" maxlength="60" placeholder="활동 이름 (예: 진로 체험의 날)" value="' + esc(a.title) + '" style="flex:1"></div>'
          + '<div class="r">' + chips("", [["who", "② 참여 " + n + "명"], ["mark", "③ 눈에 띈 " + Object.keys(a.mark).filter(function(k){ return on[k]; }).length + "명"]], function(x){ return x === tab; }, "tab") + '<span class="sp"></span>'
          + (tab === "who" ? '<select data-f="g" aria-label="모둠 고르기">' + groups.map(function(x){ return '<option value="' + esc(x.id) + '"' + (x.id === a.g ? " selected" : "") + ">" + esc(x.name) + "</option>"; }).join("") + '</select><button type="button" class="btn" data-a="all">모두</button>' : '<span class="muted">학생을 눌러 본 것만 담아요</span>') + "</div>"
          + g
          + (tab === "mark" && cur && P[cur] ? '<div class="box"><div class="r"><b>' + P[cur].no + "번 " + esc(P[cur].name) + '</b><span class="sp"></span><button type="button" class="btn" data-a="unmark">비우기</button></div>'
              + chips("역할", ROLES.map(function(x){ return [x, x]; }), function(x){ return m.role === x; }, "role") + chips("한 일", words(sc).map(function(x){ return [x, x]; }), function(x){ return (m.kw || []).indexOf(x) >= 0; }, "kw")
              + '<input data-f="memo" maxlength="300" placeholder="한 줄 더 (선택 · 본 그대로)" value="' + esc(m.memo || "") + '"></div>' : "")
          + '<div class="r"><span class="muted">' + (Object.keys(ab).length ? "점선 = 이 날 결석(참여에서 뺌)" : "") + '</span><span class="sp"></span><button type="button" class="btn" data-a="back">취소</button><button type="button" class="btn primary" data-a="save">저장 · ' + n + "명 기록</button></div>";
      }
      function put(fn){ var m = a.mark[cur] || {kw: []}; m.kw = m.kw || []; fn(m); if(!m.role && !m.kw.length && !m.memo) delete a.mark[cur]; else a.mark[cur] = m; }
      d.onclick = function(e){
        var b = e.target.closest("button"); if(!b) return; var x = b.dataset;
        if(x.area) a.area = x.area; else if(x.tab){ tab = x.tab; cur = ""; }
        else if(x.k){ if(tab === "who"){ if(on[x.k]) delete on[x.k]; else on[x.k] = 1; } else cur = x.k; }
        else if(x.role) put(function(m){ m.role = m.role === x.role ? "" : x.role; });
        else if(x.kw) put(function(m){ var i = m.kw.indexOf(x.kw); if(i >= 0) m.kw.splice(i, 1); else m.kw.push(x.kw); });
        else if(x.a === "unmark") delete a.mark[cur];
        else if(x.a === "all"){ var W = who(), full = W.every(function(k){ return on[k]; }); on = {}; if(!full) W.forEach(function(k){ on[k] = 1; }); }
        else if(x.a === "back"){ list(); return; }
        else if(x.a === "save"){
          a.title = a.title.trim().replace(/[\[\]]/g, ""); a.who = who().filter(function(k){ return on[k]; });
          if(!a.title){ TT.ui.toast("활동 이름을 적어 주세요."); d.querySelector("[data-f=title]").focus(); return; }
          if(!a.who.length){ TT.ui.toast("참여 학생을 골라 주세요."); return; }
          Object.keys(a.mark).forEach(function(k){ if(a.who.indexOf(k) < 0) delete a.mark[k]; });
          var S = load(); S.acts = S.acts.filter(function(z){ return z.id !== a.id; }); S.acts.push(a); save(S); sync(a, P); changed(); list();
          TT.ui.toast(a.who.length + "명의 " + N.area(a.area) + " 근거에 넣었습니다."); return;
        } else return;
        draw();
      };
      d.oninput = function(e){ var f = e.target.dataset.f; if(f === "title") a.title = e.target.value; if(f === "memo") put(function(m){ m.memo = e.target.value.trim(); }); };
      d.onchange = function(e){
        var f = e.target.dataset.f, v = e.target.value;
        if(f === "date"){ a.date = v || today(); if(!src) fresh(); draw(); }
        if(f === "g"){ a.g = v; a.mark = {}; fresh(); draw(); }
        if(f === "ev" && v !== ""){ a.title = ev[+v].t; a.date = ev[+v].d; if(!src) fresh(); draw(); }
        if(f === "memo") draw();
      };
      draw();
    }
    /* 🧩 동아리 부원: 한 번 붙여 넣기 */
    function match(text){
      var P = people(), all = Object.keys(P).map(function(k){ return P[k]; }), who = [], miss = [];
      String(text).split(/\n+/).forEach(function(line){
        line = line.trim(); if(!line) return;
        var m = line.match(/(?:^|\D)([1-3])(\d\d)(\d\d)(?!\d)/) || line.match(/([1-3])\s*(?:학년|-)\s*(\d{1,2})\s*(?:반|-)\s*(\d{1,2})/), hit = [];
        if(m) hit = all.filter(function(p){ return +p.c.grade === +m[1] && +p.c.cls === +m[2] && +p.no === +m[3]; });
        var named = all.filter(function(p){ return p.name.length >= 2 && line.indexOf(p.name) >= 0; });
        if(!hit.length) hit = named; else if(named.length && named.indexOf(hit[0]) < 0) hit = [];   // 학번과 이름이 어긋나면 넣지 않음
        if(hit.length === 1){ if(who.indexOf(hit[0].k) < 0) who.push(hit[0].k); } else miss.push(line);
      });
      return {who: who, miss: miss};
    }
    function clubs(){
      var D = load(), P = people();
      d.innerHTML = '<h2>🧩 동아리 부원 <small>한 번 만들어 두면 활동 장부에서 고를 수 있어요</small></h2><div class="r"><input data-f="name" maxlength="30" placeholder="동아리 이름" style="flex:1"></div>'
        + '<textarea data-f="paste" placeholder="부원을 한 줄에 한 명씩 붙여 넣기&#10;예) 30305  /  3학년 3반 5번  /  이름" style="height:110px;resize:none"></textarea><div class="muted" data-f="res">명렬표에 있는 학생만 담깁니다.</div>'
        + '<div class="r"><button type="button" class="btn primary" data-a="add">동아리 저장</button><span class="sp"></span><button type="button" class="btn" data-a="back">← 장부</button></div><ul>'
        + D.clubs.map(function(c){ return '<li><div class="t"><b>' + esc(c.name) + "</b><small>" + c.who.map(function(k){ return P[k] ? esc(P[k].name) : k; }).join(", ") + '</small></div><button type="button" class="btn" data-x="' + c.id + '">지우기</button></li>'; }).join("") + "</ul>";
      var q = function(f){ return d.querySelector("[data-f=" + f + "]"); };
      d.onchange = null; d.oninput = function(){ var r = match(q("paste").value); q("res").textContent = "찾은 학생 " + r.who.length + "명" + (r.miss.length ? " · 못 찾은 줄 " + r.miss.length + ": " + r.miss.slice(0, 3).join(", ") : ""); };
      d.onclick = function(e){
        var b = e.target.closest("button"); if(!b) return;
        if(b.dataset.a === "back") list();
        if(b.dataset.a === "add"){ var nm = q("name").value.trim(), r = match(q("paste").value); if(!nm || !r.who.length){ TT.ui.toast("동아리 이름과 부원을 넣어 주세요."); return; }
          var S = load(), old = S.clubs.filter(function(c){ return c.name === nm; })[0]; if(old) old.who = r.who; else S.clubs.push({id: TT.util.uid(), name: nm, who: r.who}); save(S); clubs(); TT.ui.toast(nm + " 부원 " + r.who.length + "명을 저장했습니다."); }
        if(b.dataset.x){ var S2 = load(); S2.clubs = S2.clubs.filter(function(c){ return c.id !== b.dataset.x; }); save(S2); clubs(); }
      };
    }
    list();
  }

  /* ---------- 🔎 관찰 떠올리기: 실제 본 것만 고르고, 고른 특성마다 장면 필수 ---------- */
  var TRAITS = [["학습", ["스스로 질문함", "끝까지 풀어 봄", "틀린 곳을 고침", "다른 방법을 시도함", "필기·정리함", "발표함"]], ["관계", ["친구를 도움", "친구 말을 경청함", "친구를 격려함", "친구를 챙김", "갈등을 중재함", "먼저 인사함"]],
    ["책임", ["맡은 일을 꾸준히 함", "약속을 지킴", "역할을 맡음", "주변을 정리함", "뒷정리를 함", "자료를 준비함"]], ["태도", ["적극 참여함", "끝까지 참여함", "질서를 지킴", "먼저 나서서 도움", "의견을 제안함", "꾸준히 참여함"]], ["관심", ["관심 분야를 찾아봄", "자료를 조사함", "더 알아보려 함", "질문함", "계획을 세움", "만들고 실험함"]]];
  function recall(o){
    var d = dlg("ac"), tab = 0, sel = [];   // [{w, sc, memo}]
    function find(w){ return sel.filter(function(x){ return x.w === w; })[0]; }
    function draw(){
      var ok = sel.length && sel.every(function(x){ return x.sc; });
      d.innerHTML = '<h2>🔎 관찰 떠올리기 · ' + esc(o.label) + " · " + esc(N.area(o.area)) + ' <small>실제로 본 것만 고르세요</small></h2>'
        + chips("", TRAITS.map(function(t, i){ return [String(i), t[0]]; }), function(x){ return +x === tab; }, "tab") + chips("", TRAITS[tab][1].map(function(w){ return [w, w]; }), find, "w")
        + '<ul>' + (sel.length ? sel.map(function(x, i){ return '<li style="flex-wrap:wrap"><b style="min-width:120px">' + esc(x.w) + '</b><select data-sc="' + i + '" aria-label="장면"><option value="">어느 장면이었나요?</option>' + TT.notesUI.SCENES.map(function(s){ return "<option" + (x.sc === s[0] ? " selected" : "") + ">" + s[0] + "</option>"; }).join("") + '</select><input data-memo="' + i + '" maxlength="300" placeholder="그때 모습 한 줄 (선택)" value="' + esc(x.memo) + '" style="flex:1;min-width:150px"></li>'; }).join("")
          : '<li style="border:0;color:var(--sub)">미리 골라 둔 것은 없습니다. 떠오르지 않으면 아래의 다른 길을 고르세요.</li>') + "</ul>"
        + '<div class="r"><button type="button" class="btn" data-a="watch" aria-pressed="' + !!o.watch() + '">' + (o.watch() ? "👀 눈여겨보는 중 (풀기)" : "👀 이번 주 눈여겨보기") + '</button><button type="button" class="btn" data-a="skip">' + (o.skip() ? "▢ 비워 두기 풀기" : "▢ 이 영역은 비워 두기") + "</button></div>"
        + '<div class="r"><span class="muted">‘회상 기록(입력일)’로 표시돼요</span><span class="sp"></span><button type="button" class="btn" data-a="close">닫기</button><button type="button" class="btn primary" data-a="save"' + (ok ? "" : " disabled") + ">저장 " + (sel.length ? sel.length + "건" : "") + "</button></div>";
    }
    d.onclick = function(e){
      var b = e.target.closest("button"); if(!b) return; var x = b.dataset;
      if(x.tab != null) tab = +x.tab;
      else if(x.w){ var f = find(x.w); if(f) sel.splice(sel.indexOf(f), 1); else sel.push({w: x.w, sc: "", memo: ""}); }
      else if(x.a === "close"){ d.close(); return; }
      else if(x.a === "watch") o.watch(true); else if(x.a === "skip") o.skip(true);
      else if(x.a === "save"){ sel.forEach(function(s){ N.add({k: o.k, n: o.name, area: o.area, src: "회상 기록(입력일)", sc: s.sc, kw: [s.w], recall: true, text: s.sc + ": " + s.w + (s.memo.trim() ? " — " + s.memo.trim() : "")}); }); changed(); d.close(); TT.ui.toast("회상 기록 " + sel.length + "건을 넣었습니다."); return; }
      draw();
    };
    d.oninput = function(e){ var x = e.target.dataset; if(x.memo != null) sel[+x.memo].memo = e.target.value; };
    d.onchange = function(e){ var x = e.target.dataset; if(x.sc != null){ sel[+x.sc].sc = e.target.value; draw(); } };
    draw();
  }
  window.TTActs = {KEY: KEY, load: load, open: open, recall: recall};
})();
