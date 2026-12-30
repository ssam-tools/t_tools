/* 쌤 노트 · 🔔 브리핑 알림 (PLAN_브리핑알림, v2.111.0) — 출근·퇴근 쌤비 브리핑을 내 텔레그램으로
   · 이 기기에서 앞으로 7일치 글을 만들어 선생님 "개인" Apps Script(brief/Brief.gs)에 올려 두면, 그 스크립트가 시각에 맞춰 보냅니다.
   · 설정 tt_brief_v1 = {on, url, key, am, pm, meal, quote, titles, skip:{할 일 id:1}} — 봇 토큰은 여기에 없습니다(스크립트 속성에만).
   · 올리기 전에: 명렬표 이름·번호·전화번호를 가리고, 민감한 낱말이 든 일은 통째로 가립니다. 명렬이 없으면 제목 대신 건수만.
   · 첫 화면에서만 불러옵니다. 교실 기기·견본 모드에서는 보내지 않습니다. */
(function(){
  "use strict";
  if(!window.TT || window.TT_BRIEF) return;
  var KEY = "tt_brief_v1", ST = "sn_brief_state", DOW = "일월화수목금토";
  var SENSITIVE = /학폭|학교\s*폭력|상담|징계|선도(?!부)|진단(?!\s*평가)|병원|치료|우울|자해|가정\s*(형편|환경|폭력)|비밀번호|암호/;
  var QUOTES = ["오늘도 선생님 편이에요.", "한 번에 하나씩, 충분해요.", "따뜻한 한마디가 하루를 바꿔요.", "급한 것부터, 나머지는 천천히.", "물 한 잔 먼저 드세요.",
    "작은 칭찬 하나 건네 볼까요?", "완벽보다 꾸준함이에요.", "어려운 일은 나누면 가벼워져요.", "선생님의 하루도 소중해요.", "수고는 쌓이고 있어요.",
    "잠깐 창밖을 보는 것도 일이에요.", "내일의 나를 위해 한 줄 남겨요.", "웃을 일이 하나는 있을 거예요."];
  var DEF = {on: false, url: "", key: "", am: "07:40", pm: "15:10", meal: true, quote: true, titles: true, gg: false, skip: {}};

  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function ymd(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function dt(s){ var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addD(d, n){ return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function diff(a, b){ return Math.round((dt(a) - dt(b)) / 864e5); }
  function md(d){ return (d.getMonth() + 1) + "/" + d.getDate() + "(" + DOW[d.getDay()] + ")"; }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function load(){ var o = TT.store.get(KEY, null) || {}, c = {}; Object.keys(DEF).forEach(function(k){ c[k] = o[k] == null ? DEF[k] : o[k]; }); return c; }
  function save(c){ TT.store.set(KEY, c); }
  function state(){ try{ return JSON.parse(localStorage.getItem(ST) || "{}") || {}; }catch(e){ return {}; } }
  function setState(o){ try{ localStorage.setItem(ST, JSON.stringify(o)); }catch(e){} }
  function connected(c){ c = c || load(); return !!(/^https:\/\/script\.google\.com\/.+\/exec$/.test(c.url) && c.key); }

  /* ── 개인정보 가리기 ── */
  function hasNames(){ try{ return TT.roster.classes().some(function(c){ return c.students && c.students.length; }); }catch(e){ return false; } }
  function clean(t, pub){                                              // pub = 학사일정(학교 공개 일정): 낱말로는 안 가림
    t = String(t || "").replace(/\s+/g, " ").trim();
    if(!pub && SENSITIVE.test(t)) return "🔒 가려진 일";
    if(window.TTMask) t = TTMask.mask(t).text.replace(/\[학생\d+\]/g, "○○").replace(/\[(전화번호|주민번호|이메일)\]/g, "○○");
    t = t.replace(/\d{1,2}(\s*,\s*\d{1,2})*\s*번(?!째|호선)/g, "○번");
    return t.length > 28 ? t.slice(0, 27) + "…" : t;
  }
  function names(c, L){                                              // 제목 3개까지 + 외 n건 (제목을 끄면 건수만)
    if(!c.titles || !window.TTMask || !hasNames()) return "";
    var s = L.slice(0, 3).map(function(x){ return "\n  · " + (x.pre || "") + clean(x.text || x); }).join("");
    return s + (L.length > 3 ? "\n  · 외 " + (L.length - 3) + "건" : "");
  }
  function block(c, head, L){ return L.length ? head + " " + L.length + "건" + names(c, L) : ""; }

  /* ── 자료 읽기 (읽기만) ── */
  function todos(){ var M = TT.store.get("tt_mytodo_v1", null); return M && Array.isArray(M.items) ? M.items : []; }
  function events(a, b){ try{ return TT.cal.list(a, b); }catch(e){ return []; } }
  function isOff(ds){
    var d = dt(ds), G = TT.store.get("tt_guide_v1", null) || {};
    if(d.getDay() === 0 || d.getDay() === 6) return true;
    if(G.holidays && G.holidays[ds]) return true;
    return events(ds, ds).some(function(e){ return e.k === "off"; });
  }
  function nextSchool(ds){ var d = dt(ds), n = 0; do{ d = addD(d, 1); }while(isOff(ymd(d)) && ++n < 70); return d; }
  function lessons(d){ try{ return TT.timetable.day(d); }catch(e){ return []; } }
  function cls(s){ var n = +s.cls; return n > 100 ? Math.floor(n / 100) + "-" + (n % 100) : String(s.code || ""); }
  function counts(){                                                  // 지금 남아 있는 서류 (건수만)
    var out = [];
    try{ (window.TT_TODAY ? TT_TODAY.home().tasks : []).forEach(function(x){
      if(x.hk === "sys|submit") out.push("미제출 " + x.n); if(x.hk === "sys|report") out.push("결석신고서 " + x.n);
    }); }catch(e){}
    return out;
  }
  function unrecorded(){
    var J = TT.store.get("tt_journal_v1", null); if(!J) return 0;
    var d = new Date(), m = d.getHours() * 60 + d.getMinutes(), td = ymd(d);
    return lessons(d).filter(function(s){ return s.end <= m && !(J.taught || {})[td + "|" + s.n]; }).length;
  }
  function dday(ds){
    var L = events(ds, ymd(addD(dt(ds), 30))).filter(function(e){ return e.d > ds && (e.k === "exam" || (e.k === "off" && /방학/.test(e.t))); })
      .sort(function(a, b){ return a.d < b.d ? -1 : 1; });
    return L.length ? "⏳ " + clean(L[0].t, 1) + " D-" + diff(L[0].d, ds) : "";
  }
  function span(label, a, b){
    var L = events(a, b).filter(function(e){ return e.d >= a; }).sort(function(p, q){ return p.d < q.d ? -1 : 1; });
    return L.length ? "🗓 " + label + ": " + L.slice(0, 3).map(function(e){ var d = dt(e.d); return DOW[d.getDay()] + " " + clean(e.t, 1); }).join(" · ") + (L.length > 3 ? " 외 " + (L.length - 3) : "") : "";
  }
  function quote(c, d, k){ return c.quote ? "💬 " + QUOTES[(Math.floor(d.getTime() / 864e5) * 2 + k) % QUOTES.length] : ""; }
  function meal(c, d){
    if(!c.meal || !window.TTMeal) return Promise.resolve("");
    return new Promise(function(res){
      var done = false, t = setTimeout(function(){ if(!done){ done = true; res(""); } }, 6000);
      TTMeal.day(d, function(x){ if(done) return; done = true; clearTimeout(t); res(x ? "🍚 " + TTMeal.dishes(x.raw, false).slice(0, 4).join(", ") : ""); });
    });
  }

  /* ── 하루치 글 만들기 ── */
  function compose(c, ds, mealLine){
    var d = dt(ds), today = ymd(new Date()), isToday = ds === today;
    var all = todos().filter(function(x){ return !(c.skip || {})[x.id]; }), open = all.filter(function(x){ return !x.done; });
    var text = function(x){ return x.text + (x.note ? " (준비: " + x.note + ")" : ""); };
    var L = lessons(d), chg = L.filter(function(s){ return s.chg; });
    var ev = events(ds, ds).map(function(e){ return clean(e.t, 1); });
    var bag = ((TT.store.get("tt_close_v1", null) || {}).items || []).filter(function(x){ return !x.done && x.date === ds; });
    var doc = counts(), wd = d.getDay();

    var am = ["🌅 " + md(d) + " 쌤비 출근 브리핑"];
    am.push(block(c, "🔴 오늘까지 할 일", open.filter(function(x){ return x.date && x.date <= ds; }).map(text)));
    var soon = open.filter(function(x){ return x.date && [1, 3, 7].indexOf(diff(x.date, ds)) >= 0; })
      .sort(function(a, b){ return a.date < b.date ? -1 : 1; }).map(function(x){ return {pre: "D-" + diff(x.date, ds) + " ", text: x.text}; });
    am.push(block(c, "⏰ 다가오는 마감", soon));
    if(TT.timetable.has()) am.push(L.length ? "📚 수업 " + L.length + "시간 (" + L.map(function(s){ return s.n; }).join("·") + "교시)" : "📚 오늘은 수업이 없어요");
    if(chg.length) am.push("🔁 교체: " + chg.map(function(s){ return s.n + "교시 " + cls(s); }).join(", "));
    am.push(block(c, "📣 종례 때 전할 말", bag.map(text)));
    if(doc.length) am.push("👥 남은 서류: " + doc.join(" · "));
    if(ev.length) am.push("🏫 학교 일정: " + ev.slice(0, 3).join(" · "));   // v2.116 학교 일정 구분 (구글 일정은 아래 선택 칸을 켠 때만)
    var gg = c.gg && window.TTLayers && !TTLayers.room() && TTLayers.hasGoogle() ? TTLayers.googleItems().filter(function(x){ return x.d === ds; }).map(function(x){ return clean(x.t, 0); }) : [];
    if(gg.length) am.push("📅 구글 일정: " + gg.slice(0, 3).join(" · ") + (gg.length > 3 ? " 외 " + (gg.length - 3) : ""));
    am.push(dday(ds));
    if(wd === 1) am.push(span("이번 주", ymd(addD(d, 1)), ymd(addD(d, 4))));
    am.push(mealLine, quote(c, d, 0));

    var nx = nextSchool(ds), ns = ymd(nx), NL = lessons(nx), nlab = diff(ns, ds) === 1 ? "내일" : md(nx);
    var pm = ["🌇 " + md(d) + " 쌤비 퇴근 브리핑"];
    if(isToday){
      var dn = all.filter(function(x){ return x.done && x.doneAt && ymd(new Date(x.doneAt)) === ds; }).length;
      if(dn) pm.push("✅ 오늘 끝낸 일 " + dn + "건");
    }
    var left = open.filter(function(x){ return x.date && x.date <= ds; }).map(text);
    pm.push(left.length ? block(c, "⏳ 남은 일", left) : "⏳ 오늘 마감인 일은 남지 않았어요");
    pm.push(block(c, "📌 " + nlab + " 마감", open.filter(function(x){ return x.date > ds && x.date <= ns; }).map(text)));
    if(NL.length) pm.push("🎒 " + nlab + " 수업 " + NL.length + "시간 · 첫 수업 " + NL[0].n + "교시 " + cls(NL[0]));
    var nev = events(ns, ns).map(function(e){ return clean(e.t, 1); });
    if(nev.length) pm.push("📅 " + nlab + ": " + nev.slice(0, 3).join(" · "));
    if(doc.length) pm.push("👥 남은 서류: " + doc.join(" · "));
    if(isToday){ var u = unrecorded(); if(u) pm.push("📝 안 적은 수업 진도 " + u + "건"); }
    if(wd === 5) pm.push(span("다음 주", ymd(addD(d, 3)), ymd(addD(d, 7))));
    pm.push(quote(c, d, 1));

    var now = new Date(), stamp = "⟳ " + (now.getMonth() + 1) + "/" + now.getDate() + " " + pad(now.getHours()) + ":" + pad(now.getMinutes()) + " 기준";
    function join(a){ a = a.filter(Boolean); a.push(stamp); return a.join("\n").slice(0, 1200); }
    return {off: isOff(ds), am: join(am), pm: join(pm)};
  }
  function build(c){
    var base = new Date(), D = [0, 1, 2, 3, 4, 5, 6, 7].map(function(i){ return addD(base, i); }).filter(function(d){ return d.getDay() !== 0 && d.getDay() !== 6; });
    return Promise.all(D.map(function(d){ return meal(c, d); })).then(function(M){
      var out = {}; D.forEach(function(d, i){ out[ymd(d)] = compose(c, ymd(d), M[i]); }); return out;
    });
  }

  /* ── 보내기 ── */
  function post(c, body){
    body.key = c.key;
    return fetch(c.url, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify(body)})
      .then(function(r){ return r.json(); }).then(function(j){ if(!j.ok) throw new Error(j.err || "ERR"); return j; });
  }
  function why(e){ var m = String(e && e.message || e); return m === "KEY" ? "연결 열쇠가 달라요." : /텔레그램|설치|BOT_TOKEN/.test(m) ? m : "연결하지 못했어요. 웹 앱 주소(…/exec)와 '액세스: 모든 사용자'를 확인해 주세요."; }
  var busy = false, again = false;
  function sync(force){
    var c = load(); if(!connected(c) || !c.on || TT.classroom || window.TT_DEMO) return Promise.resolve(false);
    if(busy){ again = true; return Promise.resolve(false); }
    busy = true;
    return build(c).then(function(days){
      var sig = JSON.stringify([days, c.am, c.pm]).replace(/⟳ [^\\"]* 기준/g, ""), st = state();
      if(!force && st.sig === sig && Date.now() - (st.at || 0) < 2 * 3600000) return false;
      return post(c, {a: "save", set: {on: true, am: c.am, pm: c.pm}, days: days}).then(function(){ setState({sig: sig, at: Date.now()}); return true; });
    }).catch(function(e){ var st = state(); st.err = why(e); setState(st); if(force) throw e; return false; })
      .then(function(r){ busy = false; if(again){ again = false; soon(3000); } return r; }, function(e){ busy = false; throw e; });
  }
  var tm = 0; function soon(ms){ clearTimeout(tm); tm = setTimeout(function(){ sync(false); }, ms || 8000); }

  /* ── 설정 창: 왼쪽 설정 · 오른쪽 미리 보기 (휴대폰은 두 칸 바꿔 보기) ── */
  var CSS = "#dlgBrief{border:0;border-radius:18px;padding:0;width:min(860px,96vw);max-height:94vh;background:var(--t-card,var(--card,#fff));color:var(--t-ink,var(--ink,#1d2733));box-shadow:0 18px 48px rgba(20,40,70,.22);overflow:auto}"
    + "#dlgBrief::backdrop{background:rgba(20,30,45,.28)}#dlgBrief .bh{display:flex;align-items:center;gap:8px;padding:14px 16px 6px}#dlgBrief .bh b{font-size:18px}#dlgBrief .bh small{flex:1;font-size:12.5px;color:var(--t-sub,#5b6773)}"
    + "#dlgBrief .bb{display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:6px 16px 16px}#dlgBrief .col{display:flex;flex-direction:column;gap:8px;min-width:0}"
    + "#dlgBrief label.f{display:flex;flex-direction:column;gap:3px;font-size:12.5px;font-weight:700;color:var(--t-sub,#5b6773)}"
    + "#dlgBrief input[type=text],#dlgBrief input[type=password],#dlgBrief input[type=time]{font:inherit;font-size:14px;padding:7px 9px;border:1px solid var(--t-line,#dde3ea);border-radius:10px;min-width:0;background:var(--t-card,#fff);color:inherit}"
    + "#dlgBrief .r{display:flex;gap:8px;flex-wrap:wrap;align-items:center}#dlgBrief .r>label.f{flex:1}#dlgBrief .ck{display:flex;gap:5px;align-items:center;font-size:13.5px;cursor:pointer}"
    + "#dlgBrief .msg{font-size:12.5px;line-height:1.45;min-height:18px;color:var(--t-sub,#5b6773)}#dlgBrief .msg.no{color:#c0392b;font-weight:700}#dlgBrief .msg.ok{color:#1d7a46;font-weight:700}"
    + "#dlgBrief .pv{background:var(--t-chip,#f1f3f6);border-radius:14px;padding:10px 12px;white-space:pre-wrap;font-size:13px;line-height:1.55;height:290px;overflow:auto}"
    + "#dlgBrief .seg button[aria-pressed=true]{background:var(--t-accent,#2f6fb5);color:#fff;border-color:var(--t-accent,#2f6fb5)}"
    + "#dlgBrief .skip{max-height:110px;overflow:auto;border:1px solid var(--t-line,#dde3ea);border-radius:10px;padding:6px 9px;display:flex;flex-direction:column;gap:3px}#dlgBrief .skip .ck{font-size:12.5px}"
    + "#dlgBrief .how{font-size:13px;line-height:1.65;margin:0;padding-left:18px}#dlgBrief .how code{background:var(--t-chip,#f1f3f6);border-radius:5px;padding:0 4px}"
    + "#dlgBrief .ptabs{display:none}"
    + "@media (max-width:760px){#dlgBrief .bb{grid-template-columns:1fr}#dlgBrief .ptabs{display:flex;gap:6px;padding:0 16px}#dlgBrief[data-p=set] .col.pvc{display:none}#dlgBrief[data-p=pv] .col.setc{display:none}#dlgBrief .pv{height:52vh}}";
  var dlg = null, slot = "am", days = null, view = "main";
  function $(s){ return dlg.querySelector(s); }
  function say(t, k){ var m = $(".msg"); if(m){ m.textContent = t; m.className = "msg" + (k ? " " + k : ""); } }
  function stText(c){ var s = state(); if(!connected(c)) return "아직 연결 전이에요. [처음 연결하는 법]부터 따라 해 주세요."; if(!c.on) return "알림이 꺼져 있어요."; if(s.err) return "⚠ " + s.err; return s.at ? "✓ 켜짐 · 마지막으로 올린 때 " + new Date(s.at).toLocaleString("ko-KR", {month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit"}) : "켜짐"; }
  function preview(){
    var c = load(), ds = ymd(new Date()), n = 0; while(isOff(ds) && ++n < 70) ds = ymd(addD(dt(ds), 1));
    meal(c, dt(ds)).then(function(m){ if(!dlg || view !== "main") return; days = compose(c, ds, m); $(".pv").textContent = days[slot]; });
  }
  function skipList(c){
    var L = todos().filter(function(x){ return !x.done && x.date; }).sort(function(a, b){ return a.date < b.date ? -1 : 1; });
    if(!c.titles || !L.length) return "";
    return '<label class="f">알림에서 뺄 할 일 (체크하면 안 보냄)</label><div class="skip">' + L.map(function(x){ return '<label class="ck"><input type="checkbox" data-skip="' + esc(x.id) + '"' + (c.skip[x.id] ? " checked" : "") + "> " + esc(x.text) + "</label>"; }).join("") + "</div>";
  }
  function draw(){
    var c = load(), head = '<div class="bh"><b><i class=tti data-ic=bell></i>브리핑 알림</b><small>평일 출근·퇴근 쌤비 브리핑을 내 텔레그램으로</small><button type="button" class="btn" data-b="x">✕</button></div>';
    if(view === "how"){
      dlg.innerHTML = head + '<div style="padding:4px 18px 16px;display:flex;flex-direction:column;gap:10px"><ol class="how">'
        + "<li>텔레그램에서 <b>@BotFather</b> 검색 → <code>/newbot</code> → 이름을 정하면 <b>토큰</b>이 나와요.</li>"
        + "<li>방금 만든 내 봇을 열고 <b>[시작]</b>을 눌러요.</li>"
        + "<li><b>개인</b> 구글 계정으로 script.google.com → 새 프로젝트 → 있던 글을 지우고 아래 <b>[코드 복사]</b> 한 것을 붙여 넣고 저장.</li>"
        + "<li><i class=tti data-ic=settings></i>프로젝트 설정 → <b>스크립트 속성</b> → 속성 <code>BOT_TOKEN</code>, 값에 토큰.</li>"
        + "<li>편집기에서 함수 <b>설치</b> 선택 → [실행] → 권한 허용. 텔레그램에 '준비 완료'가 오고, 실행 기록에 <b>연결 열쇠</b>가 나와요.</li>"
        + "<li><b>배포 → 새 배포 → 웹 앱</b> · 실행: 나 · 액세스: 모든 사용자 → <b>웹 앱 URL</b> 복사.</li>"
        + "<li>쌤 노트로 돌아와 URL과 연결 열쇠를 넣고 <b>[연결 시험]</b>.</li></ol>"
        + '<p class="msg"><i class=tti data-ic=warn></i>토큰·연결 열쇠는 다른 사람에게 보내지 마세요. 학교 공용 업무판 스크립트에는 넣지 않아요.</p>'
        + '<div class="r"><button type="button" class="btn primary" data-b="code"><i class=tti data-ic=list></i>코드 복사</button><a class="btn" href="brief/Brief.gs" target="_blank" rel="noopener">코드 열어 보기</a><span style="flex:1"></span><button type="button" class="btn" data-b="main">← 설정으로</button></div></div>';
      return;
    }
    dlg.innerHTML = head + '<div class="ptabs seg"><button type="button" class="btn" data-p="set"><i class=tti data-ic=settings></i>설정</button><button type="button" class="btn" data-p="pv"><i class=tti data-ic=eye></i>미리 보기</button></div><div class="bb">'
      + '<div class="col setc"><label class="f">웹 앱 주소<input type="text" id="brfUrl" value="' + esc(c.url) + '" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off"></label>'
      + '<label class="f">연결 열쇠<input type="password" id="brfKey" value="' + esc(c.key) + '" autocomplete="off"></label>'
      + '<div class="r"><button type="button" class="btn primary" data-b="test"><i class=tti data-ic=flask></i>연결 시험(지금 보내기)</button><button type="button" class="btn" data-b="how">처음 연결하는 법</button></div>'
      + '<div class="r"><label class="f">🌅 출근<input type="time" id="brfAm" value="' + esc(c.am) + '"></label><label class="f">🌇 퇴근<input type="time" id="brfPm" value="' + esc(c.pm) + '"></label></div>'
      + '<div class="r"><label class="ck"><input type="checkbox" id="brfTi"' + (c.titles ? " checked" : "") + '> 할 일 제목</label><label class="ck"><input type="checkbox" id="brfMe"' + (c.meal ? " checked" : "") + '> 급식</label><label class="ck"><input type="checkbox" id="brfQu"' + (c.quote ? " checked" : "") + "> 쌤비 한마디</label>" + (window.TTLayers && TTLayers.hasGoogle() ? '<label class="ck" title="기본은 보내지 않아요 · 켜면 구글 일정 제목(이름은 가림)이 텔레그램으로 가요"><input type="checkbox" id="brfGg"' + (c.gg ? " checked" : "") + "> 구글 일정 제목</label>" : "") + "</div>"
      + skipList(c)
      + '<div class="r"><button type="button" class="btn primary" data-b="on">' + (c.on ? "💾 저장하고 다시 올리기" : "🔔 알림 켜기") + "</button>" + (connected(c) ? '<button type="button" class="btn" data-b="off">연결 끊기</button>' : "") + "</div>"
      + '<p class="msg">' + esc(stText(c)) + "</p></div>"
      + '<div class="col pvc"><div class="r seg"><button type="button" class="btn" data-s="am" aria-pressed="' + (slot === "am") + '">🌅 출근</button><button type="button" class="btn" data-s="pm" aria-pressed="' + (slot === "pm") + '">🌇 퇴근</button></div>'
      + '<div class="pv">만드는 중…</div><p class="msg"><i class=tti data-ic=lock></i>이름·번호·전화번호는 가려 보내요. 완벽하지는 않으니 민감한 내용은 할 일에 적지 마세요.' + (c.titles && !hasNames() ? " 지금은 명렬표가 없어 제목 대신 건수만 보내요." : "") + " 쌤 노트 홈을 열 때마다 새 내용이 올라가요.</p></div></div>";
    preview();
  }
  function read(){
    var c = load(), u = $("#brfUrl").value.trim(), k = $("#brfKey").value.trim();
    c.url = u; c.key = k; c.am = $("#brfAm").value || DEF.am; c.pm = $("#brfPm").value || DEF.pm;
    c.titles = $("#brfTi").checked; c.meal = $("#brfMe").checked; c.quote = $("#brfQu").checked;
    c.gg = !!($("#brfGg") && $("#brfGg").checked);
    return c;
  }
  function click(e){
    if(e.target === dlg){ dlg.close(); return; }
    var el = e.target.closest("[data-b],[data-s],[data-p]"); if(!el || el === dlg) return;
    if(el.dataset.s){ slot = el.dataset.s; Array.prototype.forEach.call(el.parentNode.children, function(x){ x.setAttribute("aria-pressed", x === el); }); if(days) $(".pv").textContent = days[slot]; return; }
    if(el.dataset.p){ dlg.setAttribute("data-p", el.dataset.p); return; }
    var a = el.dataset.b;
    if(a === "x") return dlg.close();
    if(a === "how" || a === "main"){ view = a; return draw(); }
    if(a === "code") return void fetch("brief/Brief.gs", {cache: "no-cache"}).then(function(r){ if(!r.ok) throw 0; return r.text(); }).then(function(t){ return navigator.clipboard.writeText(t); }).then(function(){ TT.ui.toast("코드를 복사했어요 📋"); }, function(){ TT.ui.toast("복사하지 못했어요. [코드 열어 보기]를 눌러 주세요."); });
    if(window.TT_DEMO) return say("견본 모드에서는 보내지 않아요. 미리 보기만 볼 수 있어요.", "no");
    var c = read();
    if(a === "off"){
      var clear = function(){ c.on = false; c.url = ""; c.key = ""; save(c); setState({}); draw(); };
      return void post(c, {a: "off"}).then(function(){ clear(); say("연결을 끊고 올려 둔 글을 지웠어요.", "ok"); }, function(err){ say(why(err) + " (올려 둔 글을 지우지 못했어요)", "no"); });
    }
    if(!connected(c)) return say("웹 앱 주소(…/exec)와 연결 열쇠를 넣어 주세요.", "no");
    if(a === "test"){ save(c); say("보내는 중…"); return void build(c).then(function(D){ var k = Object.keys(D).sort()[0]; return post(c, {a: "test", text: D[k][slot]}); }).then(function(){ say("✓ 보냈어요. 텔레그램을 확인해 주세요.", "ok"); }, function(err){ say(why(err), "no"); }); }
    if(a === "on"){ c.on = true; save(c); setState({}); say("올리는 중…"); return void sync(true).then(function(){ draw(); say("🔔 켰어요! 평일 " + c.am + " · " + c.pm + "에 보내요.", "ok"); }, function(err){ say(why(err), "no"); }); }
  }
  function open(){
    if(TT.classroom) return TT.ui.toast("교실 기기에서는 쓸 수 없어요.");
    if(!dlg){
      var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
      dlg = document.createElement("dialog"); dlg.id = "dlgBrief"; dlg.setAttribute("aria-label", "브리핑 알림"); dlg.setAttribute("data-p", "set"); document.body.appendChild(dlg);
      dlg.addEventListener("click", click);
      dlg.addEventListener("change", function(e){
        var t = e.target; if(t.dataset.skip){ var c = load(); if(t.checked) c.skip[t.dataset.skip] = 1; else delete c.skip[t.dataset.skip]; save(c); preview(); soon(2000); }
        else if(t.id === "brfTi" || t.id === "brfMe" || t.id === "brfQu"){ save(read()); draw(); soon(2000); }
      });
    }
    view = "main"; draw(); if(!dlg.open) dlg.showModal();
  }
  window.TT_BRIEF = {open: open, on: function(){ var c = load(); return c.on && connected(c); }, compose: function(ds){ return compose(load(), ds, ""); }, build: function(){ return build(load()); }, sync: sync};

  if(!TT.classroom){
    soon(15000);                                                       // 보관함 동기화가 먼저 끝나도록 잠깐 뒤에
    ["tt-mytodo-change", "tt-home-change", "tt-auto-change"].forEach(function(n){ window.addEventListener(n, function(){ soon(); }); });
    window.addEventListener("storage", function(e){ if(!e.key || /^tt_(timetable|mytodo|guide|submit|calendar|journal|close|brief)_v1$/.test(e.key)) soon(); });
    document.addEventListener("visibilitychange", function(){ if(document.visibilityState === "hidden") sync(false); else soon(10000); });
    setInterval(function(){ if(document.visibilityState === "visible") sync(false); }, 30 * 60000);
    if(/[?&]brief\b/.test(location.search)){ try{ history.replaceState(null, "", location.pathname + location.search.replace(/&brief\b|\?brief\b&?/, function(m){ return m.charAt(0) === "?" && m.length > 6 ? "?" : ""; }) + location.hash); }catch(e){} setTimeout(open, 500); }
  }
})();
