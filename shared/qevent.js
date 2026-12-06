/* 쌤 노트 v2.123 · ⚡ 빠른 일정 입력 (TTQEvent) — PLAN_빠른일정
   · 한 줄 문장("금요일 3시 교직원회의")을 읽어 날짜·시간·제목으로 나눕니다. 규칙 기반이라 AI·인터넷을 쓰지 않습니다.
     날짜 말은 업무판 찾기와 같은 규칙(TT_FIND.parseDate), 시간 말은 여기서: 오후 3시 30분 · 3시 · 3시 반 · 15:30  ('3교시'·'2시간'은 시각이 아님)
     시간 없이 '3시'만 쓰면 1~6시는 오후, 7~11시는 오전으로 봅니다.
   · 저장은 새 저장소 없이 내 할 일(tt_mytodo_v1) 항목에 ev:1·time 칸만 더함 → 달력·휴대폰·쌤비 쪽지·백업이 그대로 읽음. 제목 앞에 "15:00 "을 붙임(구글 층과 같은 방식).
   · 층: me(내 일정, 기본) / gg(내 일정에 저장 + 구글 '일정 만들기' 창 열기) / sch(학교 — 업무판에 쓰는 통로가 없어 아직 비활성).
   · 이 기기 안에서만 저장합니다. */
(function(root){
  "use strict";
  if(root.TTQEvent) return;
  var LYK = "tt_qev_layer", MK = "tt_mytodo_v1", DOW = "일월화수목금토";
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function ymd(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); }
  function uid(){ return "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function hm(h, m){ return pad(h) + ":" + pad(m); }

  /* 시간 말 → {t:"HH:MM", rest} (없으면 t:"") */
  function parseTime(txt){
    var s = " " + String(txt || "") + " ", m;
    m = /\s(\d{1,2}):([0-5]\d)(?=\s|$|[^\d])/.exec(s);
    if(m && +m[1] < 24){ return {t: hm(+m[1], +m[2]), rest: (s.slice(0, m.index) + " " + s.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim()}; }
    m = /(오전|오후|아침|낮|저녁|밤)?\s?(\d{1,2})\s?시(?!간)\s?(?:(\d{1,2})\s?분|(반))?/.exec(s);
    if(m && +m[2] >= 0 && +m[2] <= 24 && (m[3] == null || +m[3] < 60)){
      var h = +m[2], mi = m[4] ? 30 : m[3] ? +m[3] : 0, ap = m[1] || "";
      if(/오후|저녁|낮|밤/.test(ap)){ if(h < 12) h += 12; }
      else if(/오전|아침/.test(ap)){ if(h === 12) h = 0; }
      else if(h >= 1 && h <= 6) h += 12;                                    // 말 없이 1~6시 → 오후
      if(h > 23) return {t: "", rest: String(txt || "").trim()};
      return {t: hm(h, mi), rest: (s.slice(0, m.index) + " " + s.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim()};
    }
    return {t: "", rest: String(txt || "").trim()};
  }
  /* 문장 → {date, time, text, found:{date,time}} (date 는 못 읽으면 defDate) */
  function parse(txt, defDate){
    var v = String(txt || "").replace(/\s+/g, " ").trim(), note = "", nm = /\s*(?:[\/·,]\s*)?준비물\s*[:：]?\s*(.*)$/.exec(v);    // v2.126 "… 준비물 노트북, 출석부" → 준비물 메모
    if(nm && nm.index > 0){ note = nm[1].trim().slice(0, 60); v = v.slice(0, nm.index).trim(); }
    var T = parseTime(v), D = {date: "", rest: T.rest};
    try{ if(root.TT_FIND && TT_FIND.parseDate){ var p = TT_FIND.parseDate(T.rest); if(p && p.date){ D = {date: p.date, rest: p.rest}; } } }catch(e){}
    var title = (D.rest || "").replace(/^[\s,·\-–:]+|[\s,·\-–:]+$/g, "").trim();
    return {date: D.date || defDate || ymd(new Date()), time: T.t, text: title, note: note, found: {date: !!D.date, time: !!T.t}};
  }
  function label(date, time){
    var p = String(date).split("-"), d = new Date(+p[0], +p[1] - 1, +p[2]);
    return (+p[1]) + "/" + (+p[2]) + "(" + DOW[d.getDay()] + ")" + (time ? " " + time : "");
  }

  /* ── 층 ── */
  function layers(){ return [{k: "me", t: "🙋 내 일정", ok: true}, {k: "gg", t: "📅 구글", ok: true, tip: "내 일정에 저장하고, 구글 '일정 만들기' 창도 열어요"}, {k: "sch", t: "🏫 학교", ok: false, tip: "학교 일정은 학교 업무판에서 넣어 주세요 (쌤 노트에서 업무판에 쓰는 기능은 아직 없어요)"}]; }
  function layer(){ var v = ""; try{ v = root.localStorage.getItem(LYK) || ""; }catch(e){} return v === "gg" ? "gg" : "me"; }
  function setLayer(v){ try{ root.localStorage.setItem(LYK, v === "gg" ? "gg" : "me"); }catch(e){} }

  /* ── 반복: 매주 · 격주 · 매월 · 매년 + 횟수(처음 날 포함). 코드는 "w8" 처럼 종류 글자 + 횟수 ── */
  var FREQ = [["", "반복 안 함"], ["w", "매주"], ["b", "격주"], ["m", "매월"], ["y", "매년"]], DEFN = {w: 8, b: 4, m: 6, y: 3}, MAXN = {w: 52, b: 26, m: 24, y: 10};
  function repeatDates(date, code){
    var m = /^([wbmy])(\d{1,2})$/.exec(code || ""); if(!m) return [date];
    var n = Math.min(MAXN[m[1]], Math.max(1, +m[2])), a = String(date).split("-").map(Number), out = [];
    for(var i = 0; i < n; i++){
      var d;
      if(m[1] === "m" || m[1] === "y"){ var mm = a[1] - 1 + (m[1] === "y" ? 12 * i : i), y = a[0] + Math.floor(mm / 12), mo = mm % 12, last = new Date(y, mo + 1, 0).getDate(); d = new Date(y, mo, Math.min(a[2], last)); }   // 그 달에 없는 날(31일·2/29)은 달 마지막 날
      else d = new Date(a[0], a[1] - 1, a[2] + i * (m[1] === "w" ? 7 : 14));
      out.push(ymd(d));
    }
    return out;
  }
  function repLabel(code){ var m = /^([wbmy])(\d{1,2})$/.exec(code || ""); if(!m) return ""; for(var i = 0; i < FREQ.length; i++) if(FREQ[i][0] === m[1]) return FREQ[i][1] + " " + Math.min(MAXN[m[1]], +m[2]) + "번"; return ""; }
  function repSelect(cur){                                                    // 종류 선택 + 횟수 칸(종류를 골랐을 때만 보임)
    var m = /^([wbmy])(\d{1,2})$/.exec(cur || ""), f = m ? m[1] : "", n = m ? +m[2] : "";
    return '<select class="qaS" aria-label="반복 (얼마나 자주)" title="반복 — 같은 일정을 이 간격으로 여러 번 넣어요">' + FREQ.map(function(r){ return '<option value="' + r[0] + '"' + (r[0] === f ? " selected" : "") + ">" + r[1] + "</option>"; }).join("") + "</select>"
      + '<span class="qaNw"' + (f ? "" : " hidden") + '><input class="qaN" type="number" inputmode="numeric" min="2" max="52" value="' + esc(n) + '" aria-label="반복 횟수 (처음 날 포함)" title="횟수 (처음 날 포함)"><span class="qaU">번</span></span>';
  }
  /* 종류 칸·횟수 칸이 든 곳(el)에서 코드를 읽음. 종류를 막 바꿨으면 기본 횟수를 채움 */
  function repCode(el, changed){
    var sl = el.querySelector(".qaS"), nn = el.querySelector(".qaN"), wrap = el.querySelector(".qaNw"); if(!sl) return "";
    var f = sl.value; if(wrap) wrap.hidden = !f; if(!f) return "";
    if(nn && (changed === "f" || !+nn.value)) nn.value = DEFN[f];
    var n = Math.min(MAXN[f], Math.max(2, +(nn && nn.value) || DEFN[f]));
    return f + n;
  }
  function addMany(o, dates){                                                // 같은 일정을 여러 날에 (묶음 id 로 한 번에 지울 수 있음)
    var rep = dates.length > 1 ? "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4) : "", ids = [];
    dates.forEach(function(d){ var it = add({text: o.text, date: d, time: o.time, rep: rep, note: o.note}); if(it) ids.push(it.id); });
    return ids;
  }

  /* ── 저장 / 되돌리기 ── */
  function loadM(){ var M = TT.store.get(MK, null); return M && Array.isArray(M.items) ? M : {items: []}; }
  function add(o){                                                         // o: {text, date, time, layer, rep}
    var title = String(o.text || "").trim().slice(0, 100); if(!title || !o.date) return null;
    var M = loadM(), it = {id: uid(), text: (o.time ? o.time + " " : "") + title, date: o.date, done: false, created: Date.now(), ev: 1, from: "qevent"};
    if(o.time) it.time = o.time; if(o.rep) it.rep = o.rep; if(o.note) it.note = String(o.note).slice(0, 60);
    M.items.push(it);
    if(!TT.store.set(MK, M)){ TT.ui.toast("저장하지 못했어요 (저장 공간을 확인해 주세요)"); return null; }
    try{ root.dispatchEvent(new CustomEvent("tt-mytodo-change", {detail: "qevent"})); }catch(e){}
    return it;
  }
  function undo(ids){
    var M = loadM(); M.items = M.items.filter(function(x){ return ids.indexOf(x.id) < 0; });
    TT.store.set(MK, M); try{ root.dispatchEvent(new CustomEvent("tt-mytodo-change", {detail: "qevent"})); }catch(e){}
  }
  /* 문장 하나를 읽어 저장. 결과 {ok, item, msg} */
  function submit(txt, opt){
    opt = opt || {}; var P = parse(txt, opt.date);
    if(opt.time && !P.time) P.time = opt.time;                              // 시간 칸에서 고른 시간
    if(!P.text){ return {ok: false, msg: "일정 제목을 적어 주세요"}; }
    var ly = opt.layer || layer(), dates = repeatDates(P.date, opt.rep), ids = addMany({text: P.text, time: P.time, note: P.note}, dates), it = ids.length ? {id: ids[0]} : null;
    if(!it) return {ok: false, msg: "저장하지 못했어요"};
    if(ly === "gg" && root.TTLayers && TTLayers.addToGoogle && !(TT.classroom)){ TTLayers.addToGoogle({d: P.date, to: P.date, t: P.text, tm: P.time}); }
    var msg = "✓ " + label(P.date, P.time) + " " + P.text + (ids.length > 1 ? " · " + repLabel(opt.rep) + " (" + ids.length + "개)" : "") + (ly === "gg" ? " · 구글 창은 첫 날만 열었어요" : "");
    TT.ui.toast(msg, function(){ undo(ids); });
    return {ok: true, item: it, ids: ids, msg: msg, parsed: P};
  }
  /* 입력하는 동안 보여 줄 미리보기 글 */
  function preview(txt, opt){
    opt = opt || {}; var v = String(txt || "").trim(); if(!v) return "";
    var P = parse(v, opt.date); if(opt.time && !P.time) P.time = opt.time;
    if(!P.text) return "제목도 적어 주세요";
    return "→ " + label(P.date, P.time) + " · " + P.text + (P.note ? " · 🎒 " + P.note : "") + (opt.rep ? " · " + repLabel(opt.rep) : "") + (P.found.date ? "" : "  (날짜 말이 없어 고른 날로)");
  }

  /* ── PC 달력 아래 입력줄 HTML (sbside 가 붙임) ── */
  function formHTML(st){
    var ly = layer();
    return '<form class="qaF" data-qa autocomplete="off" aria-label="일정 빠르게 넣기">'
      + '<div class="qaR"><input class="qaI" type="text" maxlength="100" placeholder="일정 적고 Enter" title="예: 금요일 3시 교직원회의 · 3교시 시험 감독 · 내일 현장학습 준비물 도시락" aria-label="일정" value="' + esc(st.v || "") + '">'
      + (st.dateField ? '<input class="qaD" type="date" aria-label="날짜 (문장에 날짜 말이 없을 때)" title="날짜 (문장에 날짜 말이 없을 때)" value="' + esc(st.date || "") + '">' : "")
      + repSelect(st.rp) + '<input class="qaT" type="time" aria-label="시간 (선택)" title="시간 (선택)" value="' + esc(st.tm || "") + '"><button type="submit" class="qaB" aria-label="일정 넣기" title="넣기">＋</button></div>'
      + '<div class="qaC" role="group" aria-label="어디에 넣을까요">' + layers().map(function(x){
          return '<button type="button" data-qly="' + x.k + '"' + (x.ok ? "" : " disabled") + ' aria-pressed="' + (x.ok && x.k === ly) + '" title="' + esc(x.tip || "") + '">' + esc(x.t) + "</button>"; }).join("") + "</div>"
      + '<div class="qaP" aria-live="polite">' + esc(st.v ? preview(st.v, st) : "") + "</div></form>";
  }
  /* 휴대폰 ＋ 창처럼 따로 쓰는 입력창: el 안에 그리고, 쓰기·칩·Enter 를 처리. opt: {date, onDone(결과)} */
  function mount(el, opt){
    opt = opt || {}; var S = {v: "", tm: "", rp: "", date: opt.date || ymd(new Date()), dateField: true};
    function draw(focus){
      el.innerHTML = formHTML(S); var i = el.querySelector(".qaI");
      if(i && focus){ i.focus(); try{ i.setSelectionRange(i.value.length, i.value.length); }catch(e){} }
    }
    function prev(){ var p = el.querySelector(".qaP"); if(p) p.textContent = S.v ? preview(S.v, {date: S.date, time: S.tm, rep: S.rp}) : ""; }
    el.addEventListener("input", function(e){ var c = e.target.classList; if(c.contains("qaI")) S.v = e.target.value; else if(c.contains("qaT")) S.tm = e.target.value; else if(c.contains("qaD")) S.date = e.target.value || S.date; else if(c.contains("qaS") || c.contains("qaN")) S.rp = repCode(el, c.contains("qaS") ? "f" : ""); else return; prev(); });
    el.addEventListener("click", function(e){ var b = e.target.closest("[data-qly]"); if(!b) return; if(b.disabled){ TT.ui.toast("학교 일정은 학교 업무판에서 넣어 주세요"); return; } setLayer(b.getAttribute("data-qly")); draw(true); });
    el.addEventListener("submit", function(e){
      e.preventDefault(); var r = submit(S.v, {date: S.date, time: S.tm, rep: S.rp});
      if(!r.ok){ TT.ui.toast(r.msg); return; }
      if(opt.onDone) opt.onDone(r);
    });
    draw(true); return {draw: draw};
  }
  /* 일정 하나를 다른 날로 복사 · 반복해서 넣기 (+ 반복 묶음 한 번에 지우기). 내 일정(내 할 일 항목)만 */
  function copyDialog(id, done){
    var M = loadM(), x = M.items.filter(function(y){ return y.id === id; })[0]; if(!x || !x.date) return;
    var title = String(x.text || "").replace(/^\d{2}:\d{2}\s/, ""), grp = x.rep ? M.items.filter(function(y){ return y.rep === x.rep; }) : [];
    var d = document.getElementById("qaCp"); if(d){ try{ d.close(); }catch(e){} d.remove(); }
    d = document.createElement("dialog"); d.id = "qaCp"; d.setAttribute("aria-label", "일정 복사·반복");
    d.innerHTML = '<form method="dialog" class="qaCf"><b>' + esc((x.time ? x.time + " " : "") + title) + '</b><small>' + esc(label(x.date, "")) + ' 일정을 다른 날에도 넣어요</small>'
      + '<label>복사할 첫 날<input type="date" class="qaD" value="' + esc(x.date) + '"></label><label>반복 <span class="qaRw">' + repSelect("") + '</span></label><p class="qaP"></p>'
      + '<div class="qaA"><button type="submit" value="ok" class="p">넣기</button>' + (grp.length > 1 ? '<button type="button" data-qrm class="w">이 반복 ' + grp.length + '개 모두 지우기</button>' : "") + '<button type="submit" value="no">닫기</button></div></form>';
    document.body.appendChild(d);
    var dt = d.querySelector(".qaD"), sl = d.querySelector(".qaS"), pv = d.querySelector(".qaP");
    function pp(){ var L = repeatDates(dt.value || x.date, repCode(d)); pv.textContent = "→ " + L.slice(0, 4).map(function(q){ return label(q, ""); }).join(", ") + (L.length > 4 ? " … 모두 " + L.length + "개" : ""); }
    dt.addEventListener("input", pp); d.addEventListener("input", function(e){ if(e.target.classList.contains("qaS")){ repCode(d, "f"); } pp(); }); pp();
    d.addEventListener("click", function(e){
      if(e.target === d){ d.close(); return; }
      if(e.target.closest("[data-qrm]")){ var ids = grp.map(function(y){ return y.id; }), keep = grp.slice(); undo(ids); d.close(); TT.ui.toast("반복 " + ids.length + "개를 지웠어요", function(){ var M2 = loadM(); keep.forEach(function(y){ M2.items.push(y); }); TT.store.set(MK, M2); try{ root.dispatchEvent(new CustomEvent("tt-mytodo-change", {detail: "qevent"})); }catch(e2){} }); }
    });
    d.addEventListener("close", function(){
      var ok = d.returnValue === "ok"; d.remove(); if(!ok) return;
      var L = repeatDates(dt.value || x.date, repCode(d)), ids = addMany({text: title, time: x.time || "", note: x.note || ""}, L);
      if(ids.length){ TT.ui.toast("✓ " + label(L[0], x.time || "") + " " + title + (ids.length > 1 ? " 외 " + (ids.length - 1) + "개" : ""), function(){ undo(ids); }); if(done) done(L[0]); }
    });
    d.showModal();
  }
  root.TTQEvent = {repCode: repCode, copyDialog: copyDialog, repeatDates: repeatDates, mount: mount, parse: parse, parseTime: parseTime, preview: preview, submit: submit, add: add, undo: undo, layer: layer, setLayer: setLayer, label: label, formHTML: formHTML};
})(window);
