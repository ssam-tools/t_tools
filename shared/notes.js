/* 학생 기록 화면 (빠른 기록 · 학생 카드)
   자료는 shared/tt.js 의 TT.notes ("tt_notes_v1")에 저장됩니다. 이 파일은 화면만 그립니다.
   도구마다 디자인 파일이 달라서 스타일을 스스로 넣습니다. */
(function(){
  "use strict";
  var TN = function(id, j, fb){ return typeof ttTool === "function" && ttTool(id) ? ttName(id, j) : fb; };   // 도구 이름은 shared/tools.js 한 곳에서 (개편 0단계)
  if(!window.TT || TT.notesUI) return;
  var N = TT.notes, R = TT.roster;
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function ymd(d){ d = d || new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth()+1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function md(s){ var a = String(s).split("-"); return (+a[1]) + "/" + (+a[2]); }

  var css = ".ttn{border:0;border-radius:16px;padding:16px 18px;width:min(640px,96vw);max-height:calc(100vh - 16px);box-sizing:border-box;box-shadow:0 10px 40px rgba(0,0,0,.28);color:var(--t-ink,#1d2733);font:14px/1.5 'Malgun Gothic','Apple SD Gothic Neo','Noto Sans KR',system-ui,sans-serif}"
    + ".ttn[open]{display:flex;flex-direction:column;gap:8px}"
    + ".ttn::backdrop{background:rgba(20,30,45,.5)}"
    + ".ttn h2{font-size:17px;margin:0;display:flex;align-items:center;gap:8px}.ttn h2 small{font-size:12px;color:var(--t-sub,#5b6773);font-weight:400}"
    + ".ttn .top{display:flex;gap:8px;flex-wrap:wrap;align-items:center}"
    + ".ttn select,.ttn input[type=date],.ttn input[type=text],.ttn textarea{font:inherit;font-size:14px;border:1px solid var(--t-line,#dde3ea);border-radius:9px;padding:6px 9px;background:var(--t-field,#fbfcfd);color:var(--t-ink,#1d2733);box-sizing:border-box}"
    + ".ttn textarea{width:100%;resize:none;height:64px;font-size:15px}"
    + ".ttn .areas{display:flex;gap:4px;flex-wrap:wrap}"
    + ".ttn .areas button{font:inherit;font-size:12.5px;font-weight:700;border:1px solid var(--t-line,#dde3ea);background:var(--t-card,#fff);color:var(--t-sub,#5b6773);border-radius:999px;padding:3px 10px;cursor:pointer}"
    + ".ttn .areas button[aria-pressed=true]{background:var(--t-rec,#7a4fb5);border-color:var(--t-rec,#7a4fb5);color:var(--t-on,#fff)}"
    + ".ttn .stu{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:4px;overflow:auto;min-height:0;flex:0 1 auto;max-height:38vh;padding:2px}"
    + ".ttn .stu button{font:inherit;font-size:13.5px;text-align:left;border:1px solid var(--t-line,#dde3ea);background:var(--t-card,#fff);border-radius:8px;padding:5px 7px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
    + ".ttn .stu button i{font-style:normal;color:#8a949e;font-size:12px;margin-right:4px}"
    + ".ttn .stu button[aria-pressed=true]{background:var(--t-rec-soft,#efe7fa);border-color:var(--t-rec,#7a4fb5);color:#4b2a80;font-weight:700}"
    + ".ttn .stu button sup{color:var(--t-rec,#7a4fb5);font-size:10px;margin-left:2px}"
    + ".ttn .acts{display:flex;justify-content:space-between;align-items:center;gap:8px}.ttn .acts .r{display:flex;gap:6px}"
    + ".ttn .b{font:inherit;font-size:14px;font-weight:700;border:1px solid var(--t-line,#dde3ea);background:var(--t-card,#fff);color:var(--t-ink,#1d2733);border-radius:10px;padding:7px 14px;cursor:pointer}"
    + ".ttn .b.p{background:var(--t-rec,#7a4fb5);border-color:var(--t-rec,#7a4fb5);color:var(--t-on,#fff)}.ttn .b:disabled{opacity:.45;cursor:default}"
    + ".ttn .muted{color:var(--t-sub,#5b6773);font-size:12.5px}"
    + ".ttn .recs{list-style:none;margin:0;padding:0;overflow:auto;min-height:0;flex:1 1 auto;display:flex;flex-direction:column;gap:4px}"
    + ".ttn .recs li{display:flex;gap:6px;align-items:flex-start;border:1px solid #eef1f4;border-radius:8px;padding:5px 8px;font-size:13.5px}"
    + ".ttn .recs .d{flex:none;color:var(--t-sub,#5b6773);font-size:12px;min-width:34px;padding-top:1px}"
    + ".ttn .recs .t{flex:1;white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere}"
    + ".ttn .chip{flex:none;font-size:11px;font-weight:700;border-radius:999px;padding:1px 7px;background:var(--t-rec-soft,#efe7fa);color:#4b2a80}"
    + ".ttn .chip.beh{background:var(--t-accent-soft,#e6f0fa);color:#21507f}.ttn .chip.etc{background:var(--t-chip,#eceff3);color:var(--t-chip-ink,#4a5560)}"
    + ".ttn .x{flex:none;border:0;background:transparent;color:#a0a9b3;font-size:16px;cursor:pointer;border-radius:6px;line-height:1;padding:2px 4px}.ttn .x:hover{background:var(--t-danger-soft,#fdeceb);color:var(--t-danger,#b3261e)}"
    + ".ttn .who{display:flex;gap:12px;align-items:center}"
    + ".ttn .ph{width:72px;height:90px;border-radius:10px;object-fit:cover;background:#eef1f4;flex:none;display:flex;align-items:center;justify-content:center;font-size:30px;color:#a0a9b3}"
    + ".ttn .who .nm{font-size:20px;font-weight:800}.ttn .who .memo{width:100%;margin-top:4px}"
    + ".ttn .add{display:flex;gap:6px;align-items:center}.ttn .add input[type=text]{flex:1;min-width:0}"
    + ".ttn .flt{display:flex;gap:4px;flex-wrap:wrap}"
    + ".ttsc{position:fixed;inset:0;z-index:60;background:var(--t-card,#fff);overflow:auto;padding:18px 26px;color:var(--t-ink,#1d2733);font:13.5px/1.55 'Malgun Gothic','Apple SD Gothic Neo','Noto Sans KR',system-ui,sans-serif}"
    + ".ttsc .bar{display:flex;gap:8px;align-items:center;margin-bottom:8px}.ttsc .bar button{font:inherit;font-weight:700;border:1px solid var(--t-line,#dde3ea);background:var(--t-card,#fff);border-radius:10px;padding:7px 14px;cursor:pointer}.ttsc .bar button.p{background:var(--t-accent,#2f6fb5);border-color:var(--t-accent,#2f6fb5);color:var(--t-on,#fff)}"
    + ".ttsc h1{font-size:20px;margin:0 0 2px}.ttsc h3{font-size:14px;margin:12px 0 4px;border-bottom:2px solid var(--t-accent,#2f6fb5);padding-bottom:2px}"
    + ".ttsc .g2{display:grid;grid-template-columns:1fr 1fr;gap:4px 18px}"
    + ".ttsc table{border-collapse:collapse;width:100%;font-size:12.5px}.ttsc th,.ttsc td{border:1px solid #c9d2dc;padding:3px 6px;text-align:center}.ttsc td.l{text-align:left}"
    + ".ttsc .muted{color:var(--t-sub,#5b6773);font-size:12px}.ttsc ul{margin:0;padding-left:18px}"
    + ".ttsc .pill{display:inline-block;border-radius:999px;padding:0 8px;background:#eef2f6;font-weight:700;margin-right:4px}"
    + "@media print{body > *:not(.ttsc){display:none!important}.ttsc{position:static;padding:0}.ttsc .bar{display:none}@page{size:A4;margin:12mm}}"
    + "@media (max-height:560px){.ttn textarea{height:44px}.ttn .stu{max-height:30vh}}";
  css += ".ttn.qr{width:min(720px,96vw)}.ttn.qr .stu{grid-auto-rows:max-content;align-content:start;max-height:34vh;flex:0 1 auto;min-height:96px}.ttn.qr .stu button{line-height:1.5;min-height:30px}"
    + ".ttn .pickrow{display:flex;gap:4px;flex-wrap:wrap;align-items:center;flex:none}.ttn .pickrow em{font-style:normal;font-size:12px;font-weight:800;color:var(--t-sub,#5b6773);min-width:30px}"
    + ".ttn .pickrow button{font:inherit;font-size:13px;border:1px solid var(--t-line,#dde3ea);background:var(--t-card,#fff);color:var(--t-ink,#1d2733);border-radius:999px;padding:4px 11px;cursor:pointer}"
    + ".ttn .pickrow button[aria-pressed=true]{background:var(--t-rec,#7a4fb5);border-color:var(--t-rec,#7a4fb5);color:var(--t-on,#fff);font-weight:700}"
    + ".ttn.qr .kws{min-height:30px}.ttn.qr textarea{height:44px;flex:none}"
    + "@media (max-width:600px){.ttn.qr{padding:10px;gap:6px;max-height:calc(100dvh - 10px)}.ttn.qr .kwr{gap:3px;margin-bottom:2px}.ttn.qr .kwr em{display:none}.ttn.qr .kwr button{padding:4px 8px;font-size:12.5px}.ttn.qr h2 small,.ttn.qr [data-k=last]{display:none}.ttn.qr .stu{grid-template-columns:repeat(4,minmax(0,1fr));max-height:28vh}.ttn.qr .stu button{font-size:12.5px;padding:5px 4px}.ttn.qr .stu button i{margin-right:2px}.ttn.qr .pickrow button{font-size:12.5px;padding:4px 8px}.ttn.qr .areas button{padding:3px 8px;font-size:12px}}"
    + ".ttn.qr [data-k=les]:empty,.ttn.qr [data-k=last]:empty{display:none}"
    + ".ttn .kws{display:block}.ttn .kwr{display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin-bottom:3px}.ttn .kwr em{font-style:normal;font-size:12px;font-weight:800;color:var(--t-sub,#5b6773);min-width:30px}.ttn .kwr .gtab{background:var(--t-chip,#eceff3);border-color:transparent}.ttn .kwr .gtab[aria-pressed=true]{background:var(--t-rec,#7a4fb5);color:var(--t-on,#fff)}";
  css += ".ttn .m1{height:6px;flex:none;border-radius:999px;background:var(--t-chip,#eceff3);overflow:hidden}.ttn .m1 i{display:block;height:100%;background:var(--t-rec,#7a4fb5);transform-origin:left;animation:ttm1 60s linear forwards}@keyframes ttm1{to{transform:scaleX(0)}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function dlg(html){
    var d = document.createElement("dialog"); d.className = "ttn"; d.innerHTML = html;
    document.body.appendChild(d); d.addEventListener("close", function(){ d.remove(); });
    d.addEventListener("click", function(e){ if(e.target === d) d.close(); });
    d.showModal(); return d;
  }
  function areaBtns(cur){
    return N.AREAS.map(function(a){ return '<button type="button" data-area="' + a[0] + '" aria-pressed="' + (a[0] === cur) + '">' + a[1] + "</button>"; }).join("");
  }
  function chip(a){ return '<span class="chip ' + (a === "beh" ? "beh" : a === "etc" ? "etc" : "") + '">' + esc(N.area(a)) + "</span>"; }

  /* 지금 수업 중인 반(내 시간표)과 명렬표 학급을 짝짓기: 반 코드 304 → 3학년 4반 */
  function classNow(list){
    try{
      var n = TT.timetable.has() && (TT.timetable.now() || null);
      if(!n || !n.cls) return null;
      var g = Math.floor(n.cls / 100), c = n.cls % 100;
      return list.filter(function(x){ return +x.grade === g && +x.cls === c; })[0] || null;
    }catch(e){ return null; }
  }

  /* 장면 → 기본 영역 · 행동 낱말(실제 본 것만 누름 · 미리 고르거나 추천하지 않음) */
  var SCENES = (window.TTKW && TTKW.SCENES) || [
    ["수업", "subj", ["스스로 질문함", "발표함", "풀이를 설명함", "친구를 도움", "다른 방법을 시도함", "틀린 곳을 고침", "끝까지 풀어 봄", "필기·정리함"]],
    ["모둠 활동", "subj", ["역할을 맡음", "의견을 냄", "의견을 모음", "친구 말을 경청함", "친구를 격려함", "자료를 준비함", "대표로 발표함", "끝까지 참여함"]],
    ["학급 생활", "beh", ["맡은 일을 꾸준히 함", "먼저 나서서 도움", "약속을 지킴", "친구를 챙김", "주변을 정리함", "갈등을 중재함", "먼저 인사함", "의견을 제안함"]],
    ["학교 행사", "auto", ["준비를 도움", "역할을 맡음", "적극 참여함", "친구를 이끎", "질서를 지킴", "뒷정리를 함", "소감을 발표함", "의견을 제안함"]],
    ["동아리", "club", ["주제를 스스로 정함", "자료를 조사함", "만들고 실험함", "결과를 발표함", "부원을 도움", "역할을 맡음", "다시 고쳐 봄", "꾸준히 참여함"]],
    ["진로 활동", "career", ["질문함", "관심 분야를 찾아봄", "소감을 적음", "체험에 참여함", "자료를 조사함", "계획을 세움", "발표함", "더 알아보려 함"]]
  ];

  /* ========== 빠른 기록: 어느 화면에서든 학생을 골라 한 줄 남깁니다 ==========
     o: {cls: 학급 id, nos: [번호], area, text, src} · 학생(여러 명) → 장면 → 행동 낱말 → 한 줄(선택) */
  function quick(o){
    var d0 = R.load(), list = R.classes(d0).filter(function(c){ return c.students.length; });
    if(!list.length){ TT.ui.toast("먼저 " + TN("roster", "", "학급 명렬표") + "에 나이스 명단을 올려 주세요."); return; }
    var now = classNow(list), home = R.home(d0);
    var c = list.filter(function(x){ return x.id === o.cls; })[0] || now || (home && home.students.length ? home : list[0]);
    if(o.cc){ var cx = list.filter(function(x){ return +x.grade * 100 + +x.cls === +o.cc; })[0]; if(!cx){ TT.ui.toast(TN("roster", "", "학급 명렬표") + "에 이 반 명단이 없습니다."); return; } c = cx; }
    var area = o.area || (o.min1 || now ? "subj" : "beh"), picked = {}, sc = o.min1 ? 0 : -1, kw = [], gr = 0, chg = false;
    (o.nos || []).forEach(function(n){ picked[n] = 1; });
    var d = dlg((o.min1 ? '<h2><i class=tti data-ic=clock></i>1분 기록 <small>눈에 띈 학생 → 한 일 → 저장</small></h2><div class="m1" aria-hidden="true"><i></i></div>' : '<h2>✍️ 빠른 기록 <small>학생 → 장면 → 한 일 · 생기부 쓸 때 모아 봅니다</small></h2>')
      + '<div class="top"><select data-k="cls" aria-label="학급">' + list.map(function(x){ return '<option value="' + esc(x.id) + '"' + (x.id === c.id ? " selected" : "") + ">" + (x === now ? "● " : x.id === d0.home ? "★ " : "") + esc(x.name) + "</option>"; }).join("") + "</select>"
      + '<input type="date" data-k="date" value="' + esc(o.date || ymd()) + '" aria-label="날짜"><div class="areas">' + areaBtns(area) + "</div></div>"
      + '<div class="stu" role="group" aria-label="학생 고르기 (여러 명 가능)"></div>'
      + '<div class="pickrow" data-k="scs" role="group" aria-label="장면"><em>장면</em>' + SCENES.map(function(x, i){ return '<button type="button" data-sc="' + i + '" aria-pressed="false">' + x[0] + "</button>"; }).join("") + "</div>"
      + '<div class="pickrow kws" data-k="kws" role="group" aria-label="한 일"></div>'
      + '<textarea data-k="text" maxlength="1000" placeholder="한 줄 더 (선택)"></textarea>'
      + '<div class="muted" data-k="les"></div><div class="muted" data-k="last"></div>'
      + '<div class="acts"><span class="muted" data-k="cnt">학생을 골라 주세요 (여러 명 가능)</span><div class="r"><button type="button" class="b" data-a="close">닫기</button><button type="button" class="b p" data-a="save" disabled>저장</button></div></div>');
    var q = function(s){ return d.querySelector(s); }, ta = q("[data-k=text]");
    d.classList.add("qr");
    function recentKw(){   // 최근 쓴 낱말(이 장면 것만 5개) — 묶음을 열지 않고 바로 누르게
      if(sc < 0) return [];
      var all = SCENES[sc][2], out = [];
      try{ N.load().recs.slice().sort(function(x, y){ return (y.at || 0) - (x.at || 0); }).slice(0, 60).forEach(function(r){ (r.kw || []).forEach(function(w){ if(all.indexOf(w) >= 0 && out.indexOf(w) < 0 && out.length < 5) out.push(w); }); }); }catch(e){}
      return out;
    }
    function kwBtn(w){ return '<button type="button" data-kw="' + esc(w) + '" aria-pressed="' + (kw.indexOf(w) >= 0) + '">' + esc(w) + "</button>"; }
    function drawKw(){
      if(sc < 0){ q("[data-k=kws]").innerHTML = '<span class="muted">장면을 고르면 한 일을 눌러 담을 수 있어요. 아래에 직접 적어도 됩니다.</span>'; return; }
      var G = SCENES[sc][3], rc = recentKw(), h = "";
      if(rc.length) h += '<div class="kwr"><em>최근</em>' + rc.map(kwBtn).join("") + "</div>";
      if(G && G.length > 1){
        if(gr >= G.length) gr = 0;
        h += '<div class="kwr"><em>묶음</em>' + G.map(function(g, i){ return '<button type="button" data-gr="' + i + '" aria-pressed="' + (i === gr) + '" class="gtab">' + esc(g[0]) + "</button>"; }).join("") + "</div>";
        h += '<div class="kwr"><em>한 일</em>' + G[gr][1].map(kwBtn).join("") + "</div>";
      } else h += '<div class="kwr"><em>한 일</em>' + SCENES[sc][2].map(kwBtn).join("") + "</div>";
      h += '<div class="kwr"><em>변화</em><button type="button" data-chg="1" aria-pressed="' + chg + '" class="gtab" title="이 학생이 전보다 나아진 모습일 때만 누르세요 (초안에 \'이전보다 나아진 모습\'이 들어갑니다)">' + ((window.TTKW && TTKW.CHG) || "전보다 나아짐") + "</button></div>";
      q("[data-k=kws]").innerHTML = h;
    }
    function setArea(a){ area = a; q(".areas").querySelectorAll("button").forEach(function(x){ x.setAttribute("aria-pressed", x.dataset.area === a); }); }
    function body(){ var t = ta.value.trim(); if(sc < 0 || !kw.length) return t; return SCENES[sc][0] + ": " + kw.join(", ") + (t ? " — " + t : ""); }
    q("[data-k=scs]").onclick = function(e){
      var b = e.target.closest("button"); if(!b) return; var i = +b.dataset.sc; sc = sc === i ? -1 : i; kw = []; gr = 0; chg = false;
      this.querySelectorAll("button").forEach(function(x){ x.setAttribute("aria-pressed", +x.dataset.sc === sc); });
      if(sc >= 0) setArea(SCENES[sc][1]); drawKw(); upd();
    };
    q("[data-k=kws]").onclick = function(e){
      var b = e.target.closest("button"); if(!b) return;
      if(b.dataset.gr != null){ gr = +b.dataset.gr; drawKw(); return; }
      if(b.dataset.chg){ chg = !chg; b.setAttribute("aria-pressed", chg); upd(); return; }
      var w = b.dataset.kw, i = kw.indexOf(w); if(i >= 0) kw.splice(i, 1); else kw.push(w);
      q("[data-k=kws]").querySelectorAll("[data-kw]").forEach(function(x){ if(x.dataset.kw === w) x.setAttribute("aria-pressed", i < 0); }); upd();
    };
    if(o.text) ta.value = o.text;
    function cnts(){ var m = N.count(); return m; }
    function drawStu(){
      var m = cnts();
      q(".stu").innerHTML = c.students.map(function(s){
        var k = N.key(c, s), n = m[k] || 0;
        return '<button type="button" data-no="' + s.no + '" aria-pressed="' + (!!picked[s.no]) + '" title="기록 ' + n + '건"><i>' + s.no + "</i>" + esc(s.name || "") + (n ? "<sup>" + n + "</sup>" : "") + "</button>";
      }).join("");
      upd();
    }
    function sel(){ return c.students.filter(function(s){ return picked[s.no]; }); }
    function les(){ if(o.les != null && area === "subj") return o.les; return area === "subj" && c.grade && c.cls && N.lessonNow ? N.lessonNow(c.grade * 100 + c.cls) : ""; }   // 수업 기록장의 지금 차시
    function upd(){
      var s = sel();
      q("[data-k=cnt]").textContent = s.length ? s.length + "명 선택 · " + N.area(area) : "학생을 골라 주세요 (여러 명 가능)";
      q("[data-a=save]").disabled = !s.length || !body();
      var last = "";
      if(s.length === 1){
        var L = N.list(N.key(c, s[0])).slice(0, 2);
        last = L.length ? "최근: " + L.map(function(r){ return md(r.date) + " " + N.area(r.area) + " · " + r.text.slice(0, 40); }).join(" / ") : "";
      }
      q("[data-k=last]").textContent = last;
      var l = les(); q("[data-k=les]").textContent = l ? "지금 차시: " + l + " (기록 앞에 붙습니다)" : "";
    }
    q("[data-k=cls]").onchange = function(){ var v = this.value; c = list.filter(function(x){ return x.id === v; })[0]; picked = {}; drawStu(); };
    q(".areas").onclick = function(e){ var b = e.target.closest("button"); if(!b) return; area = b.dataset.area; this.querySelectorAll("button").forEach(function(x){ x.setAttribute("aria-pressed", x === b); }); upd(); };
    q(".stu").onclick = function(e){ var b = e.target.closest("button"); if(!b) return; var n = +b.dataset.no; if(picked[n]) delete picked[n]; else picked[n] = 1; b.setAttribute("aria-pressed", !!picked[n]); upd(); };
    ta.oninput = upd;
    ta.onkeydown = function(e){ if(e.key === "Enter" && (e.ctrlKey || e.metaKey)){ e.preventDefault(); q("[data-a=save]").click(); } };
    q("[data-a=close]").onclick = function(){ d.close(); };
    q("[data-a=save]").onclick = function(){
      var s = sel(), text = body(), date = q("[data-k=date]").value || ymd();
      if(!s.length || !text) return;
      var l = les(); if(l && text.indexOf("[") !== 0) text = "[" + l + "] " + text;
      s.forEach(function(x){ N.add({k: N.key(c, x), n: x.name, date: date, area: area, src: o.src || (o.min1 ? "1분 기록" : "빠른 기록"), text: text, sc: sc >= 0 ? SCENES[sc][0] : "", kw: kw.slice(), chg: chg && kw.length ? 1 : 0}); });
      TT.ui.toast(s.length === 1 ? (s[0].name || s[0].no + "번") + " 기록을 저장했습니다." : s.length + "명에게 같은 기록을 저장했습니다.");
      picked = {}; ta.value = ""; kw = []; chg = false; drawKw(); drawStu();   // 장면은 남겨 이어서 기록
      window.dispatchEvent(new CustomEvent("tt-notes-change"));
    };
    if(o.min1) q('[data-sc="0"]').setAttribute("aria-pressed", "true");
    drawKw(); drawStu(); setTimeout(function(){ (sel().length ? ta : q(".stu button") || ta).focus(); }, 0);
  }

  /* ========== 학생 카드: 사진 · 메모 · 지금까지의 기록 ========== */
  function card(c, s){
    var k = N.key(c, s), flt = "all";
    var d = dlg('<div class="who"><div class="ph" data-k="ph"><i class=tti data-ic=user></i></div><div style="flex:1;min-width:0">'
      + '<div class="nm">' + esc(s.name || "") + ' <span class="muted">' + esc(c.name) + " " + s.no + "번</span></div>"
      + '<input type="text" class="memo" data-k="memo" maxlength="200" placeholder="학생 메모 (예: 앞자리 희망, 수학 기초 보충)" value="' + esc(N.memo(k)) + '"></div></div>'
      + '<div class="flt" data-k="flt"></div>'
      + '<ul class="recs" data-k="recs"></ul>'
      + '<div class="add"><select data-k="area" aria-label="영역">' + N.AREAS.map(function(a){ return '<option value="' + a[0] + '">' + a[1] + "</option>"; }).join("") + "</select>"
      + '<input type="text" data-k="text" maxlength="1000" placeholder="새 기록 한 줄 (Enter로 저장)"><button type="button" class="b p" data-a="add">더하기</button></div>'
      + '<div class="acts"><span class="muted"><i class=tti data-ic=lock></i>메모·기록은 이 기기(와 내 보관함)에만 · 교실 기기에는 가지 않음</span><div class="r"><button type="button" class="b" data-a="sc" title="성적·출결·상담·기록을 한 장으로 (상담·학부모 면담 준비)"><i class=tti data-ic=lib></i>상담 카드</button><button type="button" class="b" data-a="close">닫기</button></div></div>');
    var q = function(x){ return d.querySelector(x); };
    if(TT.photos) TT.photos.get(k).then(function(b){ if(b && d.isConnected){ var u = URL.createObjectURL(b), img = document.createElement("img"); img.className = "ph"; img.alt = ""; img.src = u; q("[data-k=ph]").replaceWith(img); d.addEventListener("close", function(){ URL.revokeObjectURL(u); }); } });
    function draw(){
      var all = N.list(k), by = {};
      all.forEach(function(r){ by[r.area] = (by[r.area] || 0) + 1; });
      q("[data-k=flt]").innerHTML = '<div class="areas"><button type="button" data-f="all" aria-pressed="' + (flt === "all") + '">전체 ' + all.length + "</button>"
        + N.AREAS.filter(function(a){ return by[a[0]]; }).map(function(a){ return '<button type="button" data-f="' + a[0] + '" aria-pressed="' + (flt === a[0]) + '">' + a[1] + " " + by[a[0]] + "</button>"; }).join("") + "</div>";
      var L = all.filter(function(r){ return flt === "all" || r.area === flt; });
      q("[data-k=recs]").innerHTML = L.length ? L.map(function(r){
        return '<li><span class="d">' + md(r.date) + "</span>" + chip(r.area) + '<span class="t">' + esc(r.text) + (r.src ? ' <span class="muted">· ' + esc(r.src) + "</span>" : "") + '</span><button type="button" class="x" data-del="' + esc(r.id) + '" title="지우기" aria-label="지우기">×</button></li>';
      }).join("") : '<li class="muted" style="border:0">아직 기록이 없습니다. 아래에 한 줄 적거나, 어느 화면에서든 ✍️ 학생 기록을 누르세요.</li>';
    }
    q("[data-k=memo]").onchange = function(){ N.setMemo(k, this.value, s.name); window.dispatchEvent(new CustomEvent("tt-notes-change")); TT.ui.toast("메모를 저장했습니다."); };
    q("[data-k=flt]").onclick = function(e){ var b = e.target.closest("button"); if(b){ flt = b.dataset.f; draw(); } };
    q("[data-k=recs]").onclick = function(e){
      var b = e.target.closest("[data-del]"); if(!b) return;
      var id = b.dataset.del, r = N.list(k).filter(function(x){ return x.id === id; })[0];
      N.remove(id); draw(); window.dispatchEvent(new CustomEvent("tt-notes-change"));
      TT.ui.toast("기록을 지웠습니다.", function(){ var dd = N.load(); dd.recs.push(r); N.save(dd); if(d.isConnected) draw(); });
    };
    function add(){
      var t = q("[data-k=text]").value.trim(); if(!t) return;
      N.add({k: k, n: s.name, area: q("[data-k=area]").value, text: t, src: "명렬표"}); q("[data-k=text]").value = ""; draw();
      window.dispatchEvent(new CustomEvent("tt-notes-change"));
    }
    q("[data-a=add]").onclick = add;
    q("[data-a=sc]").onclick = function(){ var m = q("[data-k=memo]"); if(m.value.trim() !== N.memo(k)) m.onchange(); d.close(); sheet(c, s); };
    q("[data-k=text]").onkeydown = function(e){ if(e.key === "Enter"){ e.preventDefault(); add(); } };
    q("[data-a=close]").onclick = function(){ var m = q("[data-k=memo]"); if(m.value.trim() !== N.memo(k)) m.onchange(); d.close(); };
    draw();
  }

  /* ========== 🗂️ 상담 카드: 한 학생의 성적·출결·상담·기록을 한 장으로 (인쇄) ==========
     성적은 고교 진학 추천(tt_advisor_v1), 출결·상담은 생활지도(tt_guide_v1, 우리 반만), 기록·메모는 학생 기록에서 가져옵니다. */
  function sheet(c, s){
    var k = N.key(c, s), sc = TT.school.load(), h = "", home = R.home(), isHome = home && home.id === c.id;
    var AK = {sick: "병결", ok: "인정결", early: "인정조퇴", un: "미인정결", etc: "기타결"};
    h += '<div class="bar"><button type="button" class="p" data-a="print"><i class=tti data-ic=print></i>인쇄</button><button type="button" data-a="close">닫기</button><span class="muted"><i class=tti data-ic=lock></i>학생 개인정보가 들어 있습니다. 상담 뒤 인쇄물은 파기해 주세요.</span></div>';
    h += "<h1><i class=tti data-ic=lib></i>상담 카드 · " + esc(c.name) + " " + s.no + "번 " + esc(s.name || "") + "</h1>";
    h += '<div class="muted">' + esc(sc.name || "") + (sc.teacher ? " · 담임 " + esc(sc.teacher) : "") + " · " + new Date().toLocaleDateString("ko-KR") + " 기준</div>";
    var memo = N.memo(k); if(memo) h += "<h3><i class=tti data-ic=idcard></i>메모</h3><div>" + esc(memo) + "</div>";
    /* 성적 */
    var A = TT.store.get("tt_advisor_v1", null), st = null;
    if(A && Array.isArray(A.students)) st = A.students.filter(function(x){ return String(x.cls) === String(c.cls) && +x.no === +s.no && (!x.name || !s.name || x.name === s.name); })[0];
    h += "<h3><i class=tti data-ic=cap></i>성적</h3>";
    if(st && st.scores && Object.keys(st.scores).length){
      var ex = (A.exams || Object.keys(st.scores)).filter(function(e){ return st.scores[e]; }), subs = [];
      ex.forEach(function(e){ Object.keys(st.scores[e]).forEach(function(x){ if(subs.indexOf(x) < 0) subs.push(x); }); });
      var avgs = [];
      h += "<table><thead><tr><th>시험</th>" + subs.map(function(x){ return "<th>" + esc(x) + "</th>"; }).join("") + "<th>평균</th></tr></thead><tbody>" + ex.map(function(e){
        var v = subs.map(function(x){ return st.scores[e][x]; }), nums = v.filter(function(x){ return typeof x === "number"; }), av = nums.length ? nums.reduce(function(a, b){ return a + b; }, 0) / nums.length : null; avgs.push(av);
        return '<tr><td class="l">' + esc(e) + "</td>" + v.map(function(x){ return "<td>" + (x == null ? "" : x) + "</td>"; }).join("") + "<td><b>" + (av == null ? "" : av.toFixed(1)) + "</b></td></tr>";
      }).join("") + "</tbody></table>";
      var a0 = avgs.filter(function(x){ return x != null; });
      if(a0.length >= 2){ var df = a0[a0.length - 1] - a0[0]; h += '<div class="muted">평균 변화: ' + a0[0].toFixed(1) + " → " + a0[a0.length - 1].toFixed(1) + " (" + (df >= 0 ? "▲ " : "▼ ") + Math.abs(df).toFixed(1) + ")</div>"; }
    } else h += '<div class="muted">고교 진학 추천에 이 학생의 성적이 없습니다. (진학 추천 ① 입력에서 나이스 성적 일람표를 불러오면 여기에 나옵니다)</div>';
    /* 가산점 (가산점 자동 입력 결과, 우리 반) */
    var BN = TT.store.get("tt_bonus_v1", null);
    if(isHome && BN && BN.rows && BN.rows[s.no]){ var bx = BN.rows[s.no]; h += '<h3><i class=tti data-ic=medal></i>가산점</h3><div><span class="pill">1학년 ' + esc(bx.add[0] || 0) + '</span><span class="pill">2학년 ' + esc(bx.add[1] || 0) + '</span><span class="pill">3학년 ' + esc(bx.add[2] || 0) + '</span><span class="pill">합계 ' + esc(bx.total) + '</span> <span class="muted">' + new Date(BN.at).toLocaleDateString("ko-KR") + " 입력 기준</span></div>"; }
    /* 출결·상담 (우리 반) */
    var G = TT.store.get("tt_guide_v1", null), no = String(s.no);
    if(isHome && G){
      var cnt = {L: 0, Lo: 0, A: {}}, rec = [];
      Object.keys(G.att || {}).sort().forEach(function(d){ var r = G.att[d][no]; if(!r) return; if(r.t === "L"){ if(r.o) cnt.Lo++; else if(r.k) cnt.Lk = (cnt.Lk || 0) + 1; else cnt.L++; } if(r.t === "E") cnt.E = (cnt.E || 0) + 1; if(r.t === "A"){ var kk = r.k || "un"; cnt.A[kk] = (cnt.A[kk] || 0) + 1; } rec.push(md(d) + " " + (window.TT_ATT ? TT_ATT.LABEL[TT_ATT.kind(r)] : r.t === "L" ? (r.o ? "인정지각" : "지각") : AK[r.k || "un"]) + (r.r ? "(" + r.r + ")" : "")); });
      h += '<h3><i class=tti data-ic=compass></i>출결</h3><div><span class="pill">무단지각 ' + cnt.L + '</span><span class="pill">인정지각 ' + cnt.Lo + "</span>" + (cnt.Lk ? '<span class="pill">지각 ' + cnt.Lk + "</span>" : "") + (cnt.E ? '<span class="pill">조퇴 ' + cnt.E + "</span>" : "") + Object.keys(AK).map(function(x){ return cnt.A[x] ? '<span class="pill">' + AK[x] + " " + cnt.A[x] + "</span>" : ""; }).join("") + "</div>";
      if(rec.length) h += '<div class="muted">최근: ' + esc(rec.slice(-8).join(" · ")) + "</div>";
      var cs = (G.counsel || []).filter(function(x){ return x.sid === no; }).sort(function(a, b){ return a.date < b.date ? -1 : 1; });
      h += "<h3><i class=tti data-ic=chat></i>상담 " + cs.length + "건</h3>" + (cs.length ? "<ul>" + cs.map(function(x){ return "<li><b>" + md(x.date) + "</b> " + esc(x.trigger || "") + (x.content ? " — " + esc(x.content) : "") + ((x.actions || []).length ? ' <span class="muted">[' + esc(x.actions.join(", ")) + "]</span>" : "") + (x.next ? ' <span class="muted">후속 ' + md(x.next) + (x.done ? " 확인함" : "") + "</span>" : "") + "</li>"; }).join("") + "</ul>" : '<div class="muted">없음</div>');
    } else if(!isHome) h += '<div class="muted" style="margin-top:8px">출결·상담은 우리 반(★) 학생만 보입니다.</div>';
    /* 학생 기록 */
    var L = N.list(k);
    h += "<h3>✍️ 학생 기록 " + L.length + '건</h3><div class="g2">' + N.AREAS.map(function(a){
      var la = L.filter(function(r){ return r.area === a[0]; }); if(!la.length) return "";
      return "<div><b>" + a[1] + " " + la.length + "</b><ul>" + la.slice(0, 4).map(function(r){ return "<li>" + md(r.date) + " " + esc(r.text) + "</li>"; }).join("") + "</ul></div>";
    }).join("") + "</div>";
    var box = document.createElement("div"); box.className = "ttsc"; box.innerHTML = h; document.body.appendChild(box);
    box.querySelector("[data-a=close]").onclick = function(){ box.remove(); };
    box.querySelector("[data-a=print]").onclick = function(){ window.print(); };
  }

  /* ========== 한 줄 더: 낱말만 눌러 둔 최근 기록에 한 줄(무엇을 어떻게)을 덧붙입니다. 하루 끝에 한 번 ========== */
  function needMore(){
    var from = ymd(new Date(Date.now() - 3 * 864e5));
    return N.load().recs.filter(function(r){ return r.kw && r.kw.length && r.sc && r.date >= from && r.src !== "지도·상담" && !/ — /.test(String(r.text || "")); }).sort(function(a, b){ return (b.at || 0) - (a.at || 0); });
  }
  function more(){
    var L = needMore().slice(0, 40);
    var d = dlg('<h2><i class=tti data-ic=pencil></i>한 줄 더 <small>최근 3일 · 낱말만 있는 기록 ' + L.length + '건 · 비워 두어도 괜찮아요</small></h2><ul class="recs" data-k="ml"></ul><div class="acts"><span class="muted">무엇을(개념·문제) 어떻게 했는지 한 줄이면 초안이 훨씬 구체적이 돼요</span><div class="r"><button type="button" class="b" data-a="close">닫기</button></div></div>');
    var ul = d.querySelector("[data-k=ml]");
    function draw(){
      ul.innerHTML = L.length ? L.map(function(r){ return '<li data-id="' + esc(r.id) + '" style="flex-wrap:wrap"><span class="d">' + md(r.date) + '</span><span class="t"><b>' + esc(r.n || String(r.k).split("-")[2] + "번") + "</b> " + esc(String(r.text).replace(/^\[[^\]]*\]\s*/, "")) + '</span><input type="text" maxlength="200" style="flex:1 1 100%" placeholder="한 줄 (예: 풀이 순서를 나누어 설명함)" aria-label="한 줄"><button type="button" class="b p" data-a="save">저장</button></li>'; }).join("") : '<li style="border:0" class="muted">한 줄을 더 적을 기록이 없어요.</li>';
    }
    draw();
    ul.onclick = function(e){
      var b = e.target.closest("[data-a=save]"); if(!b) return; var li = b.closest("li"), id = li.dataset.id, v = li.querySelector("input").value.trim(); if(!v) return;
      var r = L.filter(function(x){ return x.id === id; })[0]; if(!r) return;
      N.update(id, {text: String(r.text).replace(/\s*⭐\s*$/, "") + " — " + v}); L = L.filter(function(x){ return x.id !== id; }); draw();
      window.dispatchEvent(new CustomEvent("tt-notes-change"));
    };
    d.querySelector("[data-a=close]").onclick = function(){ d.close(); };
  }
  TT.notesUI = {quick: quick, card: card, sheet: sheet, SCENES: SCENES, more: more, moreCount: function(){ return needMore().length; }};
})();
