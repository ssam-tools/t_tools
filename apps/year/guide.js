/* 업무 길잡이 (연간 업무의 둘째 탭)
   · guide.json : 경남교육청 학교업무 도움자료(중·고) 목록·원본 링크·파일 이름 — 주 1회 자동 갱신
   · flows.json : 원본 업무흐름도를 읽고 사람이 확인해 줄인 요약 — 자동 갱신하지 않음(원본이 달라지면 '확인 필요')
   · 저장 "tt_workguide_v1" {roles:[], add:{id:제목}, off:{id:1}, memo:{제목키:글}, seen:{id:지문}, done:{학년도|열쇠:1}, put:{학년도|열쇠:일정id}, cache:{달:[[열쇠,업무,할 일,id]]}}
   jidangmath가 Claude와 함께 제작 */
var WorkGuide = (function(){
  "use strict";
  var KEY = "tt_workguide_v1", G = null, F = {tasks: {}}, S, api, root, sel = "", view = "mine", q = "", loaded = false, mon = false;
  var ROLES = [
    ["담임", "🏫", /출결|교외체험|생활기록부|창의적\s*체험|학교폭력|맞춤.{0,3}통합|자치|봉사|진로|안전\s*교육|현장\s*체험|학부모\s*참여/],
    ["교과", "📚", /생활기록부|교육과정\s*편성|평가\s*계획|학업성적|교과용도서|기초학력|학습\s*공동체|자율\s*장학/],
    ["교무", "🗂️", "교무"], ["교육과정·평가", "📝", "교육과정"], ["연구", "🔎", "연구"], ["정보", "💻", "정보"], ["과학·수학", "🔬", "과학"], ["인성", "💛", "인성"], ["체육·안전", "⛑️", "체육"]
  ];
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function norm(s){ return String(s || "").replace(/[\s·ㆍ.,()\/\-~]/g, ""); }
  function hash(s){ var h = 5381; for(var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function sig(it){ return hash([it.flow].concat(it.files.slice().sort()).join("|")); }
  function url(u){ return /^https:\/\/(works\.do|hryoon0\.github\.io)\//.test(u) ? u : "#"; }
  function load(){
    S = TT.store.get(KEY, null) || {};
    S.v = 1; S.roles = S.roles || []; S.add = S.add || {}; S.off = S.off || {}; S.memo = S.memo || {}; S.seen = S.seen || {}; S.done = S.done || {}; S.put = S.put || {};
  }
  function save(){ S.cache = buildCache(); S.updatedAt = Date.now(); TT.store.set(KEY, S); }
  function all(){ return G ? [].concat.apply([], G.areas.map(function(a){ return a.items.map(function(i){ i.area = a.name; i.areaNo = a.no; return i; }); })) : []; }
  function byId(id){ return all().filter(function(i){ return i.id === id; })[0]; }
  function roleHas(r, it){ return typeof r[2] === "string" ? it.area.indexOf(r[2]) === 0 : r[2].test(it.t); }
  function mine(it){
    if(S.off[it.id]) return false;
    if(S.add[it.id]) return true;
    return ROLES.some(function(r){ return S.roles.indexOf(r[0]) >= 0 && roleHas(r, it); });
  }
  /* 원본 번호가 바뀌면 제목으로 다시 찾아 선택·제외를 옮김 */
  function remap(){
    var L = all(), ch = false;
    Object.keys(S.add).forEach(function(id){
      var t = S.add[id], cur = byId(id); if(typeof t !== "string" || (cur && norm(cur.t) === norm(t))) return;
      var n = L.filter(function(i){ return norm(i.t) === norm(t); })[0]; if(n){ delete S.add[id]; S.add[n.id] = n.t; ch = true; }
    });
    Object.keys(S.off).forEach(function(id){
      var t = S.off[id], cur = byId(id); if(typeof t !== "string" || (cur && norm(cur.t) === norm(t))) return;
      var n = L.filter(function(i){ return norm(i.t) === norm(t); })[0]; if(n){ delete S.off[id]; S.off[n.id] = n.t; ch = true; }
    });
    return ch;
  }
  /* 요약: 번호+제목이 맞는 것, 없으면 제목이 같은 것 */
  function flowOf(it){
    var f = F.tasks[it.id]; if(f && norm(f.t) === norm(it.t)) return f;
    var k = Object.keys(F.tasks).filter(function(id){ return norm(F.tasks[id].t) === norm(it.t); })[0];
    if(k) return F.tasks[k];
    return f ? Object.assign({renamed: true}, f) : null;
  }
  function stale(it){ var f = flowOf(it); return !!f && (!!f.renamed || f.sig !== sig(it)); }
  function changed(it){ return !!S.seen[it.id] && S.seen[it.id] !== sig(it); }
  function skey(it, s){ return norm(it.t) + "~" + hash(s.p + "|" + s.t); }
  function steps(it){ var f = flowOf(it); return f ? f.steps : []; }
  function buildCache(){
    var c = {}; if(!G) return S.cache || {};
    all().filter(mine).forEach(function(it){ steps(it).forEach(function(s){ (s.m || []).forEach(function(m){ (c[m] = c[m] || []).push([skey(it, s), it.t, s.t, it.id]); }); }); });
    return c;
  }
  function monthList(m){ return (buildCache()[m] || []); }
  function dk(k, m){ return api.year() + "|" + m + "|" + k; }
  function when(s){ return s.w || ((s.m || []).map(function(m){ return m + "월"; }).join("·")) || "수시"; }

  /* ---------- 그리기 ---------- */
  function draw(){
    if(!G){ root.innerHTML = '<div class="wg-empty">' + (loaded ? "업무 목록을 읽지 못했어요. 인터넷을 확인하고 다시 열어 주세요.<br><a href=\"https://hryoon0.github.io/helppage/\" target=\"_blank\" rel=\"noopener noreferrer\">원본 누리집 바로 열기 ↗</a>" : "업무 목록을 읽는 중…") + "</div>"; return; }
    root.className = "wg" + (sel || mon ? " open" : "");
    root.innerHTML = '<aside class="wg-l"><input id="wgQ" type="search" placeholder="업무·서식 이름 찾기" value="' + esc(q) + '" aria-label="업무·서식 이름 찾기">'
      + '<div class="wg-roles" role="group" aria-label="내 역할 (여러 개)">' + ROLES.map(function(r){ return '<button type="button" data-role="' + r[0] + '" aria-pressed="' + (S.roles.indexOf(r[0]) >= 0) + '">' + r[1] + " " + r[0] + "</button>"; }).join("") + "</div>"
      + '<div class="seg wide" id="wgV"><button type="button" data-v="mine">내 업무 ' + all().filter(mine).length + '</button><button type="button" data-v="all">전체 ' + all().length + '</button></div>'
      + '<button type="button" class="btn wg-now" data-now>🧭 ' + api.month + "월에 챙길 일 " + monthList(api.month).filter(function(x){ return !S.done[dk(x[0], api.month)]; }).length + '건 ›</button><div class="wg-list" id="wgList"></div>'
      + '<div class="wg-src"><a href="' + url(G.site) + '" target="_blank" rel="noopener noreferrer">경남교육청 학교업무 도움자료 ↗</a>' + (G.extra || []).map(function(x){ return ' · <a href="' + url(x.url) + '" target="_blank" rel="noopener noreferrer">' + (/교감/.test(x.t) ? "교감 자료" : "일러두기") + "</a>"; }).join("") + "<br>목록 확인 " + esc(G.checked) + '</div></aside><section class="wg-r" id="wgR"></section>';
    root.querySelector("#wgV [data-v='" + view + "']").setAttribute("aria-pressed", "true");
    list(); detail();
    root.querySelector("#wgQ").oninput = function(){ q = this.value; list(); };
  }
  function list(){
    var el = root.querySelector("#wgList"), k = norm(q).toLowerCase(), hit = {};
    var L = all().filter(function(it){
      if(!k) return view === "all" || mine(it);
      if(norm(it.t).toLowerCase().indexOf(k) >= 0) return true;
      var f = it.files.concat(it.flow).filter(function(n){ return norm(n).toLowerCase().indexOf(k) >= 0; });
      if(f.length){ hit[it.id] = f; return true; }
      return false;
    });
    if(!L.length){ el.innerHTML = '<div class="wg-empty">' + (k ? "찾는 업무·서식이 없어요." : "🦉 위에서 <b>내 역할</b>을 고르면<br>맡은 업무만 모여요.<br>하나씩 넣으려면 ‘전체’를 보세요.") + "</div>"; return; }
    var last = "";
    el.innerHTML = L.map(function(it){
      var h = it.area !== last ? "<h4>" + esc(last = it.area) + "</h4>" : "", on = mine(it);
      return h + '<div class="wg-it' + (it.id === sel ? " on" : "") + '"><button type="button" class="star" data-tg="' + it.id + '" aria-pressed="' + on + '" title="' + (on ? "내 업무에서 빼기" : "내 업무에 넣기") + '">' + (on ? "★" : "☆") + '</button><button type="button" class="nm" data-open="' + it.id + '"><span>' + esc(it.t) + "</span>"
        + (stale(it) || changed(it) ? '<em class="warn">확인 필요</em>' : flowOf(it) ? '<em class="ok">흐름</em>' : "")
        + (hit[it.id] ? "<small>📄 " + esc(hit[it.id][0]) + (hit[it.id].length > 1 ? " 외 " + (hit[it.id].length - 1) : "") + "</small>" : "") + "</button></div>";
    }).join("");
  }
  function monthView(){
    var m = api.month, L = monthList(m), done = L.filter(function(x){ return S.done[dk(x[0], m)]; }).length;
    var h = '<div class="wg-head"><button type="button" class="btn wg-back" data-open="">‹ 목록</button><h2>🧭 ' + m + "월에 챙길 일</h2>" + (L.length ? '<div class="wg-bar" title="' + done + "/" + L.length + '"><i style="width:' + Math.round(done / L.length * 100) + '%"></i></div><b>' + (done === L.length ? "🎉 다 했어요" : done + "/" + L.length) + "</b>" : "")
      + '<span class="sp"></span><div class="wg-mon"><button type="button" class="btn" data-mon="-1" aria-label="앞 달">◀</button><button type="button" class="btn" data-mon="1" aria-label="다음 달">▶</button></div></div><div class="wg-body">';
    if(!all().some(mine)) h += '<div class="wg-empty big">🦉<br><b>맡은 업무를 먼저 골라 주세요.</b><br>왼쪽에서 역할을 누르면 그 업무의 이달 할 일이 여기에 모여요.</div>';
    else if(!L.length) h += '<div class="wg-empty big">🌿<br>고른 업무의 흐름 요약에는 ' + m + "월 일정이 없어요.<br>왼쪽에서 업무를 눌러 원본을 확인해 보세요.</div>";
    else { var last = ""; h += L.slice().sort(function(a, b){ return a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0; }).map(function(x){
      var k = dk(x[0], m), t = x[1] !== last ? '<h3><button type="button" data-open="' + x[3] + '">' + esc(last = x[1]) + " ›</button></h3>" : "";
      return t + '<label class="wg-todo' + (S.done[k] ? " done" : "") + '"><input type="checkbox" data-did="' + esc(k) + '"' + (S.done[k] ? " checked" : "") + "><span>" + esc(x[2]) + "</span>" + (S.put[api.year() + "|" + x[0]] ? '<em class="ok">일정에 있음</em>' : "") + "</label>";
    }).join(""); }
    var no = all().filter(mine).filter(function(it){ return !flowOf(it); }).length;
    return h + (no ? '<p class="muted">흐름 요약이 아직 없는 내 업무 ' + no + "개는 원본 자료에서 확인해 주세요.</p>" : "") + "</div>";
  }
  function detail(){
    var el = root.querySelector("#wgR"), it = sel && byId(sel);
    if(!it){ el.innerHTML = monthView(); return; }
    var f = flowOf(it), on = mine(it), memo = S.memo[norm(it.t)] || "";
    var h = '<div class="wg-head"><button type="button" class="btn wg-back" data-open="">‹ 목록</button><div class="ttl"><h2>' + esc(it.t) + '</h2><small>' + esc(it.area) + " " + esc(it.no) + '</small></div><span class="sp"></span>'
      + '<button type="button" class="btn star' + (on ? " on" : "") + '" data-tg="' + it.id + '">' + (on ? "★ 내 업무" : "☆ 내 업무에 넣기") + '</button><button type="button" class="btn" data-print="' + it.id + '">🖨 인수인계장</button><a class="btn primary" href="' + url(it.url) + '" target="_blank" rel="noopener noreferrer">원본 자료 ↗</a></div>';
    if(stale(it) || changed(it)) h += '<p class="wg-alert">⚠ 원본 자료가 달라졌어요. ' + (f ? "아래 요약은 " + esc(F.basis) + " 기준이니 " : "") + "원본에서 확인해 주세요.</p>";
    h += '<div class="wg-cols"><div class="wg-body wg-flow">';
    if(f){
      h += (f.goal ? '<p class="goal">' + esc(f.goal) + "</p>" : "");
      var ph = ""; h += f.steps.map(function(s, i){
        var t = s.p !== ph ? "<h3>" + esc(ph = s.p) + "</h3>" : "", put = S.put[api.year() + "|" + skey(it, s)];
        return t + '<label class="wg-step"><input type="checkbox" data-pick="' + i + '"><b>' + esc(when(s)) + "</b><span>" + esc(s.t) + (s.d ? "<small>" + esc(s.d) + "</small>" : "") + (put ? '<em class="ok">일정에 있음</em>' : "") + "</span></label>";
      }).join("") + '<p class="muted">원본 업무흐름도를 줄인 요약 (' + esc(F.basis) + " 기준). 날짜·예산·서식은 원본과 올해 공문이 우선이에요.</p>";
    }else h += '<div class="wg-empty">흐름 요약이 아직 없어요.<br>' + (it.flow ? "원본 폴더의 <b>" + esc(it.flow) + "</b>를 확인해 주세요." : "원본 폴더를 확인해 주세요.") + "</div>";
    h += '</div><div class="wg-side"><div class="wg-act">' + (f ? '<button type="button" class="btn primary" data-put="' + it.id + '">📆 고른 단계를 일정에 넣기</button>' : '<button type="button" class="btn primary" data-own="' + it.id + '">📆 일정에 직접 넣기</button>') + "</div>"
      + '<label class="wg-memo">🏷 우리 학교 메모 <small>이름·전화번호·비밀번호는 적지 마세요</small><textarea id="wgMemo" maxlength="600" placeholder="예) 작년 계획서 위치, 협조 부서, 놓치기 쉬운 점">' + esc(memo) + "</textarea></label>"
      + '<div class="wg-files"><h3>📄 원본 자료 ' + (it.files.length + (it.flow ? 1 : 0)) + "개</h3><ul>" + (it.flow ? "<li><b>" + esc(it.flow) + "</b></li>" : "") + it.files.map(function(n){ return "<li>" + esc(n) + "</li>"; }).join("") + "</ul></div></div></div>";
    el.innerHTML = h;
    var ta = el.querySelector("#wgMemo");
    ta.onchange = function(){
      var v = ta.value.trim();
      if(/01[016789][-. ]?\d{3,4}[-. ]?\d{4}|\d{6}\s?-\s?[1-4]\d{6}/.test(v)){ TT.ui.toast("전화번호·주민번호처럼 보이는 숫자가 있어 저장하지 않았어요. 지운 뒤 다시 적어 주세요."); return; }
      if(v) S.memo[norm(it.t)] = v; else delete S.memo[norm(it.t)];
      save(); TT.ui.toast("메모를 저장했어요.");
    };
  }
  function open(id){
    sel = id; if(!id) mon = false; var it = id && byId(id);
    if(it){ var s = sig(it), was = changed(it); draw(); if(!was || !stale(it)){ S.seen[id] = s; save(); } }
    else draw();
  }
  function toggle(id){
    var it = byId(id); if(!it) return;
    if(mine(it)){ delete S.add[id]; if(mine(it)) S.off[id] = it.t; }
    else { delete S.off[id]; if(!mine(it)) S.add[id] = it.t; S.seen[id] = sig(it); }
    save(); var sc = root.querySelector("#wgList").scrollTop; draw(); root.querySelector("#wgList").scrollTop = sc;
  }

  /* ---------- 일정에 넣기 ---------- */
  function putDialog(it, idx){
    var f = flowOf(it), L = idx.map(function(i){ return f.steps[i]; });
    var d = document.createElement("dialog"), fm = document.createElement("form"); d.appendChild(fm); document.body.appendChild(d); d.style.width = "min(560px,96vw)";
    d.addEventListener("close", function(){ d.remove(); });
    fm.innerHTML = "<h2>📆 " + esc(it.t) + " · 일정에 넣기</h2><p class=\"muted\">달을 확인하고, 날짜는 알면 적어 주세요(비워도 됩니다).</p><div class=\"wg-put\">" + L.map(function(s, i){
      var first = (s.m || [])[0] || api.month;
      return '<div><span title="' + esc(s.t) + '">' + esc(s.t) + '</span><select data-m="' + i + '" aria-label="달">' + api.order.map(function(m){ return '<option value="' + m + '"' + (m === first ? " selected" : "") + ">" + m + "월</option>"; }).join("") + '</select><input data-d="' + i + '" type="number" min="1" max="31" placeholder="날" aria-label="날"></div>';
    }).join("") + '</div><div class="acts"><span></span><div class="r"><button type="button" class="btn" data-x>취소</button><button type="submit" class="btn primary">넣기</button></div></div>';
    fm.querySelector("[data-x]").onclick = function(){ d.close(); };
    fm.onsubmit = function(e){
      e.preventDefault();
      L.forEach(function(s, i){
        var k = api.year() + "|" + skey(it, s);
        var m = +fm.querySelector('[data-m="' + i + '"]').value, day = Math.max(0, Math.min(31, +fm.querySelector('[data-d="' + i + '"]').value || 0));
        S.put[k] = api.addItem({m: m, d: day, title: (it.t + ": " + s.t).slice(0, 40), cat: "내업무", tool: "", note: ("업무 길잡이 · " + s.t).slice(0, 80)}, S.put[k]);
      });
      if(!mine(it)){ delete S.off[it.id]; S.add[it.id] = it.t; }
      save(); d.close(); draw(); TT.ui.toast(L.length + "개를 내 일정에 넣었어요.");
    };
    d.showModal();
  }
  /* ---------- 인수인계장 (A4 1쪽) ---------- */
  function print(it){
    var f = flowOf(it), p = document.getElementById("wgPrint") || document.body.appendChild(Object.assign(document.createElement("div"), {id: "wgPrint"}));
    var memo = S.memo[norm(it.t)] || "", names = it.files.slice(0, f ? 14 : 30);
    p.innerHTML = "<h1>업무 인수인계장 · " + esc(it.t) + "</h1><p>" + esc(api.year()) + "학년도 · " + esc(it.area) + " " + esc(it.no) + " · 만든 날 " + new Date().toLocaleDateString("ko-KR") + "</p>"
      + "<h2>업무 흐름</h2>" + (f ? "<table><tr><th>절차</th><th>시기</th><th>할 일</th></tr>" + f.steps.map(function(s){ return "<tr><td>" + esc(s.p) + "</td><td>" + esc(when(s)) + "</td><td>" + esc(s.t) + (s.d ? " — " + esc(s.d) : "") + "</td></tr>"; }).join("") + "</table><p class=\"s\">흐름 요약 " + esc(F.basis) + " 기준" + (stale(it) ? " · 원본이 달라져 확인 필요" : "") + "</p>" : "<table><tr><th>시기</th><th>할 일</th></tr>" + new Array(7).join("<tr><td></td><td></td></tr>") + "</table>")
      + "<h2>우리 학교 메모</h2><div class=\"memo\">" + esc(memo) + "</div>"
      + "<h2>원본 자료</h2><p class=\"s\">" + esc(it.url) + "</p><ul>" + names.map(function(n){ return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>" + (it.files.length > names.length ? "<p class=\"s\">외 " + (it.files.length - names.length) + "개</p>" : "")
      + "<p class=\"s\">출처: 경상남도교육청 학교업무 도움자료 · 쌤 노트</p>";
    window.print();
  }

  function click(e){
    var t = e.target;
    if(t.closest("[data-now]")){ sel = ""; mon = true; draw(); return; }
    var r = t.closest("[data-role]"); if(r){ var n = r.dataset.role, i = S.roles.indexOf(n); if(i >= 0) S.roles.splice(i, 1); else { S.roles.push(n); var R = ROLES.filter(function(x){ return x[0] === n; })[0]; all().forEach(function(it){ if(roleHas(R, it)){ delete S.off[it.id]; if(!S.seen[it.id]) S.seen[it.id] = sig(it); } }); view = "mine"; } sel = ""; save(); draw(); return; }
    var v = t.closest("[data-v]"); if(v){ view = v.dataset.v; q = ""; draw(); return; }
    var tg = t.closest("[data-tg]"); if(tg){ toggle(tg.dataset.tg); return; }
    var mo = t.closest("[data-mon]"); if(mo){ var o = api.order, j = (o.indexOf(api.month) + +mo.dataset.mon + 12) % 12; api.month = o[j]; detail(); return; }
    var op = t.closest("[data-open]"); if(op){ open(op.dataset.open); return; }
    var pt = t.closest("[data-put]"); if(pt){ var pk = Array.prototype.map.call(root.querySelectorAll("[data-pick]:checked"), function(c){ return +c.dataset.pick; }); if(!pk.length){ TT.ui.toast("넣을 단계를 먼저 체크해 주세요."); return; } putDialog(byId(pt.dataset.put), pk); return; }
    var ow = t.closest("[data-own]"); if(ow){ var it = byId(ow.dataset.own); api.edit({m: api.month, d: 0, title: it.t.slice(0, 40), cat: "내업무", tool: "", note: "업무 길잡이"}); return; }
    var pr = t.closest("[data-print]"); if(pr) print(byId(pr.dataset.print));
  }
  function change(e){
    var c = e.target.closest("[data-did]"); if(!c) return;
    if(c.checked) S.done[c.dataset.did] = 1; else delete S.done[c.dataset.did];
    save(); detail();
  }
  function getJson(u){ return fetch(u, {cache: "no-cache"}).then(function(r){ if(!r.ok) throw 0; return r.json(); }); }
  function init(el, opt){
    root = el; api = opt; load(); root.onclick = click; root.onchange = change;
    var p = new URLSearchParams(location.search); sel = /^s-\d+-\d+$/.test(p.get("task") || "") ? p.get("task") : ""; mon = p.get("view") === "month";
    draw();
    Promise.all([getJson("guide.json"), getJson("flows.json").catch(function(){ return {tasks: {}}; })]).then(function(a){
      if(!a[0] || !Array.isArray(a[0].areas)) throw 0;
      G = a[0]; F = a[1]; loaded = true; remap(); if(!all().some(mine)) view = "all";
      all().filter(mine).forEach(function(it){ if(!S.seen[it.id]) S.seen[it.id] = sig(it); });
      save(); draw();
    }).catch(function(){ loaded = true; draw(); });
  }
  return {init: init, redraw: function(){ if(root && G){ load(); draw(); } }};
})();
