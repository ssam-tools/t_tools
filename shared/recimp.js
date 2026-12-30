/* 📥 생기부 도우미 · 기록 가져오기 (PLAN_기록가져오기 1~4단계)
   흩어진 자료(기록 모으기 양식·활동지·수행평가 채점표·나이스 누가기록 표)와 구글 설문 응답을 한 번에 학생 근거로 넣습니다.
   - 파일·붙여 넣은 표는 이 기기 브라우저 안에서만 읽고 저장하지 않습니다. 남는 것은 학생 기록 줄(tt_notes_v1)뿐입니다.
   - 학번(30307) → 3학년 3반 7번, 번호만 있으면 지금 고른 반. 이름 열은 맞춰 보기에만 쓰고 저장하지 않습니다.
   - 같은 학생·같은 날짜·같은 내용은 '이미 있음'으로 건너뜁니다. 같은 파일을 두 번 넣어도 두 번 쌓이지 않습니다.
   - 한 번 가져온 묶음은 imp 이름으로 묶여 [되돌리기]·'가져온 것만 보기'에 씁니다. 가져오기 기록(tt_recimp_v1)에는 언제 몇 건만 남깁니다.
   - 학생 설문은 self:1(🙋 자기평가) — 선생님이 [✔ 확인함]을 누른 것만 준비 신호등·초안·AI 재료가 됩니다.
   화면에서 부르는 법: TTRecImp.open({cls, area, onDone(imp, keys)}) */
(function(){
  "use strict";
  var LOGK = "tt_recimp_v1";
  var SRCS = ["활동지", "수행평가 채점표", "나이스 누가기록", "수상", "지도·상담", "학생 설문", "담임 관찰", "기타"];
  /* 열 이름 알아보기 (띄어쓰기를 뺀 제목으로) — 앞에 있는 것부터 먼저 맞춥니다 */
  var HEADS = [
    ["ts", /^(타임스탬프|timestamp)$/i],
    ["hak", /학번/],
    ["no", /^(번호|학생번호|출석번호|no\.?)(\(|$)|^번호/i],
    ["cls", /^(반|학급)(\(|$)/],
    ["grade", /^학년(\(|$)/],
    ["name", /^(이름|성명|학생명|학생이름)/],
    ["date", /날짜|일자|일시|^date$/i],
    ["area", /영역/],
    ["src", /출처/],
    ["act", /활동명|^활동$|기억에남는|과제명|평가명|활동이름/],
    ["more", /어려웠|해결했|새로알게|더탐구|느낀점/],
    ["score", /점수|득점|총점|성취도|등급/],
    ["text", /관찰|내용|실제로한일|한일|특기|기록|서술|메모/]
  ];
  /* 지금 양식·지난 양식의 예시 줄 (지우지 않고 넣어도 들어가지 않게) */
  var EXAMPLES = {"꼭짓점이동을직접그래프로그려비교하고규칙을모둠에설명함": 3, "풀이과정을단계별로근거를들어서술함": 7, "학급회의에서청소구역개선안을제안해실천으로이끎": 12};

  function clean(v){ return String(v == null ? "" : v).replace(/\r\n?/g, "\n").replace(/^\s+|\s+$/g, ""); }
  function flat(v){ return String(v == null ? "" : v).replace(/\s+/g, ""); }
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function ymd(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }

  /* 날짜: 2026-11-12 · 2026. 11. 12 오후 3:04:05(구글 설문) · 11/12 · 엑셀 날짜 숫자(46000) */
  function toDate(v, today){
    var s = clean(v); if(!s) return "";
    var t = today ? new Date(today + "T00:00:00") : new Date();
    if(/^\d{5}(\.\d+)?$/.test(s)){ var n = parseFloat(s); if(n > 30000 && n < 60000){ var x = new Date(Date.UTC(1899, 11, 30) + Math.floor(n) * 864e5); return x.getUTCFullYear() + "-" + pad(x.getUTCMonth() + 1) + "-" + pad(x.getUTCDate()); } }
    var m = s.match(/(\d{4})\s*[-.\/년]\s*(\d{1,2})\s*[-.\/월]\s*(\d{1,2})/);
    if(m && +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31) return m[1] + "-" + pad(+m[2]) + "-" + pad(+m[3]);
    m = s.match(/^(\d{1,2})\s*[\/.월]\s*(\d{1,2})/);
    if(m && +m[1] >= 1 && +m[1] <= 12 && +m[2] >= 1 && +m[2] <= 31){
      var y = new Date(t.getFullYear(), +m[1] - 1, +m[2]); if(y - t > 31 * 864e5) y.setFullYear(y.getFullYear() - 1);
      return ymd(y);
    }
    return "";
  }
  /* 구글 설문 타임스탬프의 순서(마지막 응답 고르기용): 날짜 + 시각 */
  function stamp(v){
    var s = clean(v), d = toDate(s), h = 0, mi = 0, se = 0;
    if(/^\d{5}\.\d+$/.test(s)) return parseFloat(s);
    var m = s.match(/(오전|오후|AM|PM)?\s*(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?/i);
    if(m){ h = +m[2] % 12; mi = +m[3]; se = +(m[4] || 0); var pm = /오후|PM/i.test((m[1] || "") + (m[5] || "")); if(pm) h += 12; else if(!m[1] && !m[5]) h = +m[2]; }
    return d ? Date.parse(d + "T00:00:00Z") / 864e5 + (h * 3600 + mi * 60 + se) / 86400 : 0;
  }
  function mapArea(v){
    var s = flat(v).toLowerCase(); if(!s) return "";
    if(/세특|교과|과목|수업|subj/.test(s)) return "subj";
    if(/행특|행동|종합의견|beh/.test(s)) return "beh";
    if(/동아리|club/.test(s)) return "club";
    if(/진로|career/.test(s)) return "career";
    if(/자율|자치|학급|창체|창의적|auto/.test(s)) return "auto";
    if(/봉사|기타|그밖|etc/.test(s)) return "etc";
    return "";
  }
  function mapSrc(v){
    var s = flat(v); if(!s) return "";
    if(/상담/.test(s)) return "지도·상담";
    if(/수상|상장|대회/.test(s)) return "수상";
    if(/설문|자기평가/.test(s)) return "학생 설문";
    if(/누가/.test(s)) return "나이스 누가기록";
    if(/채점|수행/.test(s)) return "수행평가 채점표";
    if(/활동지|학습지/.test(s)) return "활동지";
    if(/관찰|담임/.test(s)) return "담임 관찰";
    return "기타";
  }

  /* 표 → 머리줄·열 자리. 머리줄은 30줄 안에서 '번호/학번'이 있고 알아본 열이 가장 많은 줄 */
  function parse(rows){
    rows = (rows || []).map(function(r){ return (r || []).map(clean); });
    var best = -1, bs = 0;
    for(var i = 0; i < Math.min(rows.length, 30); i++){
      var sc = 0, stu = false;
      rows[i].forEach(function(c){ var f = flat(c); if(!f) return; for(var j = 0; j < HEADS.length; j++) if(HEADS[j][1].test(f)){ sc++; if(/^(hak|no)$/.test(HEADS[j][0])) stu = true; break; } });
      if(stu && sc >= 2 && sc > bs){ best = i; bs = sc; }
    }
    if(best < 0) throw new Error('"번호"(또는 "학번") 칸이 있는 표를 찾지 못했어요. 첫 줄에 번호·날짜·영역·활동명·관찰 내용·출처 같은 열 이름이 있는지 봐 주세요.');
    var names = rows[best], cols = {}, used = {};
    names.forEach(function(c, ci){
      var f = flat(c); if(!f) return;
      for(var j = 0; j < HEADS.length; j++){
        var key = HEADS[j][0]; if(!HEADS[j][1].test(f)) continue;
        if(key === "no" && /학번|전화/.test(f)) continue;
        if(key === "more"){ (cols.more = cols.more || []).push(ci); used[ci] = 1; break; }
        if(cols[key] == null){ cols[key] = ci; used[ci] = 1; }
        break;
      }
    });
    if(cols.ts != null && cols.date == null) cols.date = cols.ts;
    var data = rows.slice(best + 1).filter(function(r){ return r.some(Boolean); });
    if(cols.text == null){                                     // 제목으로 못 찾으면 글이 가장 긴 칸
      var bi = -1, bl = 0, W = Math.max.apply(null, [names.length].concat(data.map(function(r){ return r.length; })));
      for(var k = 0; k < W; k++){ if(used[k]) continue; var L = data.reduce(function(a, r){ return a + (/^[\d.\s]*$/.test(r[k] || "") ? 0 : String(r[k] || "").length); }, 0); if(L > bl){ bl = L; bi = k; } }
      if(bi >= 0) cols.text = bi;
    }
    return {kind: cols.ts != null ? "survey" : "table", names: names, cols: cols, data: data};
  }

  /* 한 줄 → 학생 찾기. opt: {cls(지금 반), classes} */
  function who(r, P, opt){
    var C = P.cols, raw = flat(r[C.hak != null ? C.hak : C.no]).replace(/\.0$/, ""), n = parseInt(raw.replace(/[^\d]/g, ""), 10);
    if(!/\d/.test(raw) || !isFinite(n)) return null;
    var g = opt.cls ? +opt.cls.grade : 0, c = opt.cls ? +opt.cls.cls : 0, no = n, cls = opt.cls;
    var digits = String(n).length;
    if(C.hak != null || digits >= 4){
      if(digits === 5){ g = Math.floor(n / 10000); c = Math.floor(n / 100) % 100; no = n % 100; }
      else if(digits === 4){ g = Math.floor(n / 1000); c = Math.floor(n / 100) % 10; no = n % 100; }
      else if(C.hak != null && digits > 5) return {bad: "학번 " + raw + "을 알아보지 못했어요"};
      cls = null;
    } else if(C.cls != null && /\d/.test(r[C.cls] || "")){
      var cm = String(r[C.cls]).match(/(\d+)\D*$/); if(cm){ c = +cm[1]; cls = null; }
      if(C.grade != null && /\d/.test(r[C.grade] || "")) g = parseInt(r[C.grade], 10);
    }
    if(!cls) cls = (opt.classes || []).filter(function(x){ return +x.grade === g && +x.cls === c; })[0] || null;
    if(!cls) return {bad: (g ? g + "학년 " : "") + c + "반이 명렬표에 없어요", no: no, label: g + "-" + c + "-" + no};
    var s = (cls.students || []).filter(function(x){ return +x.no === no; })[0];
    if(!s) return {bad: cls.name + " " + no + "번이 명렬표에 없어요", no: no, label: (cls.name || "") + " " + no};
    return {cls: cls, s: s};
  }

  /* 가져올 줄 만들기. opt: {cls, classes, area, src, today, key(cls, s), have(k) → 기존 기록, names(열 바꾸기 P.cols)} */
  function plan(P, opt){
    var C = P.cols, today = opt.today, items = [], skip = {ex: 0, blank: 0}, seen = {}, latest = {};
    var survey = P.kind === "survey";
    P.data.forEach(function(r, ri){
      var body = C.text != null ? clean(r[C.text]) : "", act = C.act != null ? clean(r[C.act]) : "", score = C.score != null ? clean(r[C.score]) : "";
      var more = (C.more || []).map(function(ci){ return clean(r[ci]); }).filter(Boolean);
      var stuRaw = clean(r[C.hak != null ? C.hak : C.no]);
      if(!stuRaw && !body && !act){ skip.blank++; return; }
      if(!/^\d{1,6}(\.0)?번?$/.test(flat(stuRaw))){ skip.blank++; return; }        // 안내 글 줄(↑ 예시예요 · 9행부터 등)
      if(/^\(?예시\)?/.test(act) || EXAMPLES[flat(body)] === parseInt(stuRaw, 10)){ skip.ex++; return; }
      var w = who(r, P, opt);
      if(!w){ skip.blank++; return; }
      var it = {ri: ri, date: toDate(C.date != null ? r[C.date] : "", today) || opt.date || today, area: (C.area != null ? mapArea(r[C.area]) : "") || opt.area,
        src: survey ? "학생 설문" : (C.src != null ? mapSrc(r[C.src]) : "") || opt.src, act: act.slice(0, 80), st: "ok", why: "", on: true};
      if(/^[\d.\s/점]*$/.test(body) && body){ score = score || body; body = ""; }
      if(!body && score && !/^[\d.\s/점]*$/.test(score)){ body = score; score = ""; }   // '점수' 칸에 글이 적힌 채점표
      var main = body + (more.length ? (body ? " — " : "") + more.join(" — ") : "");
      it.body = main; it.text = (act ? "[" + it.act + "] " : "") + main;
      if(it.src === "학생 설문") it.self = 1;
      if(it.src === "수상") it.ref = 1;
      if(survey && C.ts != null) it.ts = stamp(r[C.ts]) || ri;
      if(w.bad){ it.st = "bad"; it.why = w.bad; it.on = false; it.label = w.label || stuRaw; items.push(it); return; }
      it.cls = w.cls; it.s = w.s; it.k = opt.key(w.cls, w.s); it.no = w.s.no;
      if(!main){ it.st = "check"; it.need = 1; it.on = false; it.why = score ? "점수만으로는 근거가 되기 어려워요 · 한 줄로 적어 주세요" : "관찰 내용이 비어 있어요 · 한 줄로 적어 주세요"; it.score = score; }
      else if(C.name != null){
        var nm = flat(r[C.name]);
        if(nm && w.s.name && nm !== flat(w.s.name)){ it.st = "check"; it.on = false; it.why = "명렬표 이름과 달라요 (파일: " + clean(r[C.name]).slice(0, 10) + ")"; }
      }
      items.push(it);
      if(survey){ var lk = it.k; if(!latest[lk] || it.ts >= latest[lk].ts) latest[lk] = it; }
    });
    if(survey) items.forEach(function(it){ if(it.k && latest[it.k] !== it && it.st !== "bad"){ it.st = "old"; it.on = false; it.why = "앞선 응답 · 마지막 응답만 가져와요"; } });
    /* 같은 기록 걸러내기 */
    items.forEach(function(it){
      if(!it.k || it.st === "bad" || it.st === "old" || it.need) return;
      var f = flat(it.text), id = it.k + "|" + it.date + "|" + f;
      if(seen[id]){ it.st = "dup"; it.on = false; it.why = "이 파일에 같은 줄이 또 있어요"; return; }
      seen[id] = 1;
      var H = opt.have(it.k) || [], same = H.filter(function(x){ return flat(x.text) === f; });
      if(same.some(function(x){ return x.date === it.date; })){ it.st = "dup"; it.on = false; it.why = "이미 있음"; return; }
      if(same.length && it.st === "ok"){ it.st = "check"; it.on = false; it.why = "같은 내용이 " + same[0].date.slice(5).replace("-", "/") + " 날짜로 이미 있어요"; }
    });
    return {items: items, skip: skip};
  }

  /* 가져오기 · 되돌리기 */
  function commit(items, meta){
    var N = TT.notes, d = N.load(), imp = "i" + Date.now().toString(36), now = Date.now(), n = 0, keys = {};
    items.forEach(function(it, i){
      if(!it.on || !it.k || !clean(it.text)) return;
      var r = {id: TT.util.uid() + i, k: it.k, n: it.s.name || "", date: it.date, area: it.area, src: it.src, text: clean(it.text).slice(0, 1000), at: now + i, imp: imp};
      if(it.act) r.act = it.act;
      if(it.self) r.self = 1;
      if(it.ref) r.ref = 1;
      if(it.rf) r.rf = it.rf;                                   // 🗳️ 구글 설문 자동 반영 묶음(shared/recform.js)
      d.recs.push(r); n++; keys[it.k] = (keys[it.k] || 0) + 1;
    });
    if(!n) return null;
    N.save(d);
    var o = TT.store.get(LOGK, null), L = o && Array.isArray(o.list) ? o.list : [];
    L.push({imp: imp, at: now, kind: meta.kind, cls: meta.cls || "", n: n}); TT.store.set(LOGK, {v: 1, list: L.slice(-50)});
    try{ window.dispatchEvent(new Event("tt-notes-change")); }catch(e){}
    return {imp: imp, n: n, keys: keys};
  }
  function undo(imp){
    var N = TT.notes, d = N.load(), before = d.recs.length;
    d.recs = d.recs.filter(function(r){ return r.imp !== imp; }); N.save(d);
    var o = TT.store.get(LOGK, null); if(o && Array.isArray(o.list)){ o.list = o.list.filter(function(x){ return x.imp !== imp; }); TT.store.set(LOGK, o); }
    try{ window.dispatchEvent(new Event("tt-notes-change")); }catch(e){}
    return before - d.recs.length;
  }

  /* ---------- 화면 ---------- */
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function htmlRows(html){
    var doc = new DOMParser().parseFromString(html, "text/html"), out = [];
    Array.prototype.forEach.call(doc.querySelectorAll("tr"), function(tr){ out.push(Array.prototype.map.call(tr.querySelectorAll("th,td"), function(td){ return td.innerText != null && td.innerText !== "" ? td.innerText : td.textContent; })); });
    return out;
  }
  /* 쉼표·따옴표가 든 CSV(구글 설문 응답 '풀이, 발표')도 칸이 밀리지 않게 읽기. 탭으로 나뉜 글(붙여넣기)은 탭으로 */
  function textRows(t){
    t = String(t || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    var first = t.split("\n")[0], sep = first.indexOf("\t") >= 0 ? "\t" : ",", rows = [], row = [], cell = "", q = false;
    for(var i = 0; i < t.length; i++){
      var ch = t[i];
      if(q){ if(ch === '"'){ if(t[i + 1] === '"'){ cell += '"'; i++; } else q = false; } else cell += ch; continue; }
      if(ch === '"' && cell === "") q = true;
      else if(ch === sep){ row.push(cell); cell = ""; }
      else if(ch === "\n"){ row.push(cell); rows.push(row); row = []; cell = ""; }
      else cell += ch;
    }
    if(cell !== "" || row.length){ row.push(cell); rows.push(row); }
    return rows;
  }
  var CHIPS = [["stu", "번호"], ["date", "날짜"], ["area", "영역"], ["act", "활동명"], ["text", "관찰"], ["src", "출처"]];
  var ST = {ok: ["", "가져옴"], check: ["chk", "확인 필요"], dup: ["dup", "이미 있음"], old: ["dup", "앞선 응답"], bad: ["bad", "빠짐"]};
  var PER_PC = 40, PER_ROWS = 5;
  var FORM = "downloads/saenggibu_record_form.xlsx", GS = "downloads/student_survey_form.gs";

  function open(o){
    if(TT.classroom) return;
    var N = TT.notes, AREAS = N.AREAS, cls = o.cls, base = o.base || "../../";
    var S = {P: null, R: null, err: "", area: o.area || "subj", src: "담임 관찰", view: null, page: 0, rpage: 0, help: false, name: "", mode: o.mode || null, fix: null};
    var RF = window.TTRecForm, rfx = {cls: cls, area: S.area, mode: o.mode, back: function(){ S.mode = null; draw(); }, onChange: o.onRfChange, onSync: o.onSync,
      loadRows: function(rows, name, sv){ S.mode = null; S.fix = sv || null; if(sv && sv.area) S.area = sv.area; load(rows, name); }};
    var d = document.createElement("dialog"); d.className = "pk rcmW"; d.setAttribute("aria-label", "기록 가져오기"); document.body.appendChild(d);
    d.addEventListener("close", function(){ d.remove(); });
    function have(k){ return N.list(k); }
    function rerun(){
      if(!S.P) return;
      var todayS = ymd(new Date());
      S.R = plan(S.P, {cls: cls, classes: TT.roster.classes(), area: S.area, src: S.src, today: todayS, key: N.key, have: have});
    }
    function load(rows, name){
      S.err = ""; S.busy = ""; S.view = null; S.page = 0;
      try{ S.P = parse(rows); if(S.fix && RF) RF._t.fixCols(S.P, S.fix); S.name = name || ""; if(S.P.kind === "survey" && !S.fix) S.area = o.area || "subj"; rerun(); }
      catch(e){ S.P = null; S.R = null; S.err = e.userMsg || e.message || "읽지 못했어요."; }
      draw();
    }
    async function fromFile(f){
      if(!f) return;
      S.err = ""; S.busy = f.name; draw();
      try{
        var buf = await f.arrayBuffer(), u = new Uint8Array(buf), rows;
        if(u[0] === 0x50 && u[1] === 0x4B || u[0] === 0xD0 && u[1] === 0xCF) rows = await TT.file.toRows(f, {firstSheet: true});   // xlsx (옛 xls는 tt.js가 안내)
        else { var txt = TT.util.decodeText(buf); rows = /<table/i.test(txt) ? htmlRows(txt) : textRows(txt); }
        load(rows, f.name);
      }
      catch(e){ S.busy = ""; S.err = e.userMsg || "파일을 읽지 못했어요. 엑셀(xlsx)이나 CSV 파일인지 봐 주세요."; draw(); }
    }
    function counts(){
      var c = {on: 0, stu: {}, dup: 0, chk: 0, bad: 0};
      (S.R ? S.R.items : []).forEach(function(it){ if(it.on){ c.on++; c.stu[it.k] = 1; } if(it.st === "dup" || it.st === "old") c.dup++; else if(it.st === "bad") c.bad++; else if(it.st === "check" && !it.on) c.chk++; });
      c.stuN = Object.keys(c.stu).length; return c;
    }
    function cells(){   // 학생마다 한 칸 (지금 반 먼저, 다른 반은 뒤에)
      var by = {}, L = [];
      S.R.items.forEach(function(it){ if(!it.k) return; var x = by[it.k]; if(!x){ x = by[it.k] = {k: it.k, s: it.s, cls: it.cls, L: []}; L.push(x); } x.L.push(it); });
      L.sort(function(a, b){ var ac = a.cls === cls ? 0 : 1, bc = b.cls === cls ? 0 : 1; return ac - bc || (a.cls.name > b.cls.name ? 1 : a.cls.name < b.cls.name ? -1 : 0) || a.s.no - b.s.no; });
      return L;
    }
    function chips(){
      var P = S.P, C = P.cols, opts = function(cur){ return '<option value="">' + "없음 · 기본값" + "</option>" + P.names.map(function(n, i){ return n ? '<option value="' + i + '"' + (+cur === i && cur != null ? " selected" : "") + ">" + esc(n.slice(0, 18)) + "</option>" : ""; }).join(""); };
      return '<div class="rcmChips" role="group" aria-label="열 맞추기">' + CHIPS.map(function(c){
        var cur = c[0] === "stu" ? (C.hak != null ? C.hak : C.no) : C[c[0]], miss = cur == null;
        return '<label class="rcmChip' + (miss ? " miss" : "") + '"><b>' + c[1] + '</b><select data-col="' + c[0] + '" aria-label="' + c[1] + ' 열">' + opts(cur) + "</select></label>";
      }).join("") + "</div>"
        + '<div class="rcmDef muted">파일에 없을 때 · 영역 <select id="rcmA" aria-label="기본 영역">' + AREAS.map(function(a){ return '<option value="' + a[0] + '"' + (a[0] === S.area ? " selected" : "") + ">" + a[1] + "</option>"; }).join("") + "</select>"
        + (P.kind === "survey" ? " · 출처 <b>학생 설문</b>" : ' · 출처 <select id="rcmS" aria-label="기본 출처">' + SRCS.map(function(x){ return "<option" + (x === S.src ? " selected" : "") + ">" + x + "</option>"; }).join("") + "</select>")
        + " · 날짜 오늘 · 번호만 있으면 " + esc(cls ? cls.name : "지금 반") + "</div>";
    }
    function tiles(c){
      return '<div class="rcmTiles"><div class="ok"><b>' + c.on + "</b>가져올 기록</div><div><b>" + c.stuN + "</b>학생 수</div><div><b>" + c.dup + '</b>이미 있음</div><div class="' + (c.chk + c.bad ? "chk" : "") + '"><b>' + (c.chk + c.bad) + "</b>확인 필요</div></div>";
    }
    function grid(){
      var PER = window.matchMedia && matchMedia("(max-width:700px)").matches ? 25 : PER_PC;   // 휴대폰 5×5 · PC 8×5 — 넘치면 ◀ ▶ 쪽 넘기기
      var L = cells(), pages = Math.max(1, Math.ceil(L.length / PER)); if(S.page >= pages) S.page = pages - 1;
      var bad = S.R.items.filter(function(it){ return it.st === "bad"; });
      var h = '<div class="rcmGrid">' + L.slice(S.page * PER, S.page * PER + PER).map(function(x){
        var on = x.L.filter(function(i){ return i.on; }).length, chk = x.L.some(function(i){ return i.st === "check" && !i.on; }), other = x.cls !== cls;
        return '<button type="button" class="' + (chk ? "chk" : on ? "on" : "") + '" data-k="' + esc(x.k) + '" title="' + esc((other ? x.cls.name + " " : "") + x.s.no + "번 " + (x.s.name || "") + " · 가져올 " + on + "건" + (chk ? " · 확인 필요" : "")) + '"><i>' + (other ? esc(x.cls.name) + " " : "") + x.s.no + "</i><b>" + esc(x.s.name || "") + "</b><small>" + (on ? "🌱+" + on : "—") + (chk ? " ⚠" : "") + "</small></button>";
      }).join("") + "</div>";
      if(pages > 1) h += '<div class="rcmPg"><button type="button" class="btn" data-pg="-1"' + (S.page ? "" : " disabled") + ">◀</button><span>" + (S.page + 1) + " / " + pages + '</span><button type="button" class="btn" data-pg="1"' + (S.page < pages - 1 ? "" : " disabled") + ">▶</button></div>";
      if(bad.length) h += '<p class="rcmBad">명렬표에서 못 찾은 줄 ' + bad.length + "개는 빠져요: " + esc(bad.slice(0, 4).map(function(b){ return b.why; }).join(" · ")) + (bad.length > 4 ? " 외" : "") + "</p>";
      return h;
    }
    function rowsView(){
      var x = cells().filter(function(c){ return c.k === S.view; })[0]; if(!x){ S.view = null; return grid(); }
      var L = x.L, pages = Math.max(1, Math.ceil(L.length / PER_ROWS)); if(S.rpage >= pages) S.rpage = pages - 1;

      return '<div class="rcmHead"><button type="button" class="btn" data-back>← 전체</button><b>' + (x.cls !== cls ? esc(x.cls.name) + " " : "") + x.s.no + "번 " + esc(x.s.name || "") + '</b><span class="muted">' + L.length + "줄</span></div>"
        + '<ul class="rcmRows">' + L.slice(S.rpage * PER_ROWS, S.rpage * PER_ROWS + PER_ROWS).map(function(it){
          var i = S.R.items.indexOf(it), t = ST[it.st] || ST.ok, lock = it.st === "bad" || (it.need && !filled(it.body)), bank;
          return '<li class="' + (it.on ? "on" : "") + '"><input type="checkbox" data-on="' + i + '"' + (it.on ? " checked" : "") + (lock ? " disabled" : "") + ' aria-label="가져오기"><span class="d">' + esc(it.date.slice(5).replace("-", "/")) + '</span><span class="tag">' + esc(N.area(it.area)) + "</span>" + (it.self ? '<span class="tag rcmSelf"><i class=tti data-ic=hand></i>자기평가</span>' : "") + (it.ref ? '<span class="tag rc">참고</span>' : "")
            + '<span class="t">' + (it.need ? (it.act ? "[" + esc(it.act) + "] " : "") + (it.score ? '<span class="muted">점수 ' + esc(it.score) + " · </span>" : "") + '<input type="text" class="rcmFill" data-fill="' + i + '" maxlength="300" value="' + esc(it.body) + '" placeholder="본 것을 한 줄로" aria-label="한 줄 적기">'
              + ((bank = it.need && !clean(it.body) ? starters(it.area, it.act) : []).length ? '<span class="rcmBank" aria-label="문장 은행에서 시작하기">' + bank.map(function(b){ return '<button type="button" data-bank="' + i + '" data-t="' + esc(b) + '">' + esc(b.length > 24 ? b.slice(0, 24) + "…" : b) + "</button>"; }).join("") + "</span>" : "") : esc(it.text))
            + ' <span class="src">· ' + esc(it.src) + "</span>" + (it.why ? ' <span class="rcmWhy ' + t[0] + '">' + esc(it.why) + "</span>" : "") + "</span></li>";
        }).join("") + "</ul>"
        + (pages > 1 ? '<div class="rcmPg"><button type="button" class="btn" data-rp="-1"' + (S.rpage ? "" : " disabled") + ">◀</button><span>" + (S.rpage + 1) + " / " + pages + '</span><button type="button" class="btn" data-rp="1"' + (S.rpage < pages - 1 ? "" : " disabled") + ">▶</button></div>" : "");
    }
    function helpView(){
      return '<div class="rcmHelp"><h3>이렇게 넣어요</h3><ol>'
        + "<li><b>기록 모으기 양식</b>(⬇ 빈 양식 받기)에 번호·날짜·영역·활동명·관찰 내용·출처를 적어 넣어요. 이름은 적지 않아도 돼요.</li>"
        + "<li>쓰던 <b>활동지·채점표·나이스 누가기록</b> 표는 그대로 넣거나, 표를 골라 복사해 [표 붙여넣기]에 Ctrl+V 해요. 열 이름이 다르면 위 칩에서 바꿔요.</li>"
        + "<li><b>학생 설문</b>: [✨ 설문 만들기]를 누르면 학번만 받는 구글 설문과 QR이 바로 생겨요. 이미 만든 설문은 [🔗 시트 연결]로 응답 시트를 한 번만 이어 두면 돼요. 그다음부터는 생기부 도우미를 열 때마다 새 응답이 저절로 들어와요(학교 업무판 필요).</li>"
        + "<li>학생 설문은 <b><i class=tti data-ic=hand></i>자기평가</b>로 들어가요. 수업에서 본 것과 맞는지 보고 근거 목록에서 [✔ 확인함]을 눌러야 준비 신호등·초안에 쓰여요.</li></ol>"
        + '<p class="muted"><i class=tti data-ic=lock></i>설문은 이메일 수집을 끄고, 응답 시트를 내려받은 뒤 구글 드라이브의 응답은 지워 주세요. 넣은 파일은 이 기기 안에서만 읽고 저장하지 않아요.</p>'
        + '<div class="row"><a class="btn" href="' + base + GS + '" download="student_survey_form.gs">⬇ 설문 만들기 스크립트</a><button type="button" class="btn" data-help>돌아가기</button></div></div>';
    }
    function draw(){
      var h = '<form method="dialog"><div class="rcmTop"><h2><i class=tti data-ic=inbox></i>기록 가져오기 <small class="muted">' + esc(cls ? cls.name : "") + (S.name ? " · " + esc(S.name.slice(0, 30)) : "") + '</small></h2><span class="sp"></span><button type="button" class="btn rcmQ" data-help aria-label="도움말" title="도움말">?</button></div>';
      if(S.help) h += helpView();
      else if(S.mode && RF) h += '<div class="rcfHost" id="rcfHost"></div>';
      else if(!S.R){
        h += '<p class="muted" style="margin:0">손에 있는 자료를 넣으면 학생마다 근거로 쌓여요. 번호(또는 학번)만 있으면 되고, 열 맞추기·같은 기록 걸러내기는 쌤 노트가 해요.</p>'
          + '<div class="rcmIn" id="rcmDrop">'
          + '<label class="rcmBox"><span class="ic"><i class=tti data-ic=lib></i></span><b>파일 고르기</b><small>기록 모으기 양식 · 채점표 (xlsx·csv)</small><input type="file" class="rcmFile" data-f accept=".xlsx,.csv,.xls,.html,.htm,.txt"></label>'
          + '<label class="rcmBox rcmPaste"><span class="ic"><i class=tti data-ic=list></i></span><b>표 붙여넣기</b><small>엑셀·구글 시트·나이스 화면에서 복사</small><textarea id="rcmP" aria-label="표 붙여넣기" placeholder="여기를 누르고 Ctrl+V"></textarea></label>'
          + (RF ? RF.box() : '<label class="rcmBox"><span class="ic"><i class=tti data-ic=ballot></i></span><b>설문 응답</b><small>구글 설문 응답 시트 (xlsx·csv)</small><input type="file" class="rcmFile" data-f accept=".xlsx,.csv"></label>') + "</div>"
          + '<p class="rcmDropTip muted">파일을 이 창으로 끌어 놓아도 돼요.</p>'
          + (S.busy ? '<p class="muted" role="status">' + esc(S.busy.slice(0, 30)) + " 읽는 중…</p>" : "")
          + (S.err ? '<p class="err" role="alert">' + esc(S.err) + "</p>" : "")
          + '<div class="row"><a class="btn" href="' + base + FORM + '" download="saenggibu_record_form.xlsx">⬇ 빈 양식 받기</a><span class="muted">이름 대신 번호만 · 예시 줄은 지우지 않아도 들어가지 않아요</span></div>'
          + (RF ? RF.line() : "");
      } else {
        var c = counts();
        h += chips() + tiles(c) + (!S.R.items.length ? '<p class="muted rcmNote">가져올 줄을 찾지 못했어요. 위 칩에서 번호·관찰 칸이 맞는지 봐 주세요.</p>' : S.view ? rowsView() : grid());
        var sk = S.R.skip; if(sk.ex) h += '<p class="muted rcmNote">예시 줄 ' + sk.ex + "개는 넣지 않았어요.</p>";
      }
      var c2 = S.R ? counts() : null;
      h += '<div class="acts"><span class="muted">' + (S.mode && !S.help ? "🔒 학생 이름·이메일은 받지 않아요 · 응답은 🙋 자기평가로 들어가요" : "🔒 파일은 이 기기 안에서만 읽고 저장하지 않아요") + '</span><span class="r">' + (S.R ? '<button type="button" class="btn" data-reset>다른 자료</button>' : "") + '<button type="submit" class="btn">닫기</button>'
        + (S.R ? '<button type="button" class="btn primary" data-go' + (c2.on ? "" : " disabled") + "><i class=tti data-ic=sprout></i>" + c2.on + "건 가져오기</button>" : "") + "</span></div></form>";
      d.innerHTML = h; wire();
      var host = d.querySelector("#rcfHost"); if(host){ rfx.state = rfx.state || {mode: S.mode}; rfx.state.mode = rfx.state.mode || S.mode; RF.mount(host, rfx); }
    }
    function wire(){
      d.querySelectorAll("[data-f]").forEach(function(i){ i.onchange = function(){ fromFile(i.files[0]); }; });
      var p = d.querySelector("#rcmP");
      if(p) p.onpaste = function(e){ var cd = e.clipboardData, html = cd && cd.getData("text/html"), txt = cd && cd.getData("text/plain"); e.preventDefault(); load(html && /<table/i.test(html) ? htmlRows(html) : textRows(txt), "붙여 넣은 표"); };
      d.querySelectorAll("[data-col]").forEach(function(sel){ sel.onchange = function(){
        var C = S.P.cols, k = sel.dataset.col, v = sel.value === "" ? null : +sel.value;
        if(k === "stu"){ if(C.hak != null && v != null && flat(S.P.names[v]).indexOf("학번") >= 0) C.hak = v; else { C.hak = null; C.no = v; } }
        else C[k] = v;
        rerun(); draw();
      }; });
      var a = d.querySelector("#rcmA"); if(a) a.onchange = function(){ S.area = a.value; rerun(); draw(); };
      var s = d.querySelector("#rcmS"); if(s) s.onchange = function(){ S.src = s.value; rerun(); draw(); };
      d.querySelectorAll(".rcmFill").forEach(function(inp){
        inp.oninput = function(){ var it = S.R.items[+inp.dataset.fill], v = clean(inp.value); it.body = v; it.text = (it.act ? "[" + it.act + "] " : "") + v; var cb = inp.closest("li").querySelector("[data-on]"); cb.disabled = !filled(v); if(!filled(v)){ it.on = false; cb.checked = false; } };
        inp.onchange = function(){ var it = S.R.items[+inp.dataset.fill]; if(filled(it.body)){ it.on = true; it.why = "적어 넣음"; } draw(); };
      });
    }
    d.addEventListener("click", function(e){
      var b = e.target.closest("button,[data-on]"); if(!b || !d.contains(b) || b.closest("#rcfHost")) return;
      if(b.dataset.rcf && RF){ S.mode = b.dataset.rcf; rfx.state = null; rfx.mode = S.mode; draw(); return; }
      if(b.hasAttribute("data-help")){ S.help = !S.help; draw(); return; }
      if(b.hasAttribute("data-reset")){ S.P = S.R = null; S.view = null; S.name = ""; draw(); return; }
      if(b.dataset.k){ S.view = b.dataset.k; S.rpage = 0; draw(); return; }
      if(b.hasAttribute("data-back")){ S.view = null; draw(); return; }
      if(b.dataset.pg){ S.page += +b.dataset.pg; draw(); return; }
      if(b.dataset.rp){ S.rpage += +b.dataset.rp; draw(); return; }
      if(b.dataset.on != null){ var it = S.R.items[+b.dataset.on]; it.on = b.checked; draw(); return; }
      if(b.dataset.bank != null){   // 문장 은행 시작 문장: 빈칸 [ ]을 직접 본 장면으로 채워야 켜져요
        var bi = +b.dataset.bank, it2 = S.R.items[bi]; it2.body = b.dataset.t; it2.text = (it2.act ? "[" + it2.act + "] " : "") + it2.body; it2.on = false; it2.why = "빈칸 [ ]을 본 장면으로 채워 주세요"; draw();
        var f = d.querySelector('[data-fill="' + bi + '"]'), m = /\[[^\]]*\]/.exec(it2.body); if(f){ f.focus(); if(m) f.setSelectionRange(m.index, m.index + m[0].length); }
        return; }
      if(b.hasAttribute("data-go")){
        var res = commit(S.R.items, {kind: S.P.kind, cls: cls ? cls.name : ""}); d.close();
        if(res && o.onDone) o.onDone(res);
      }
    });
    d.addEventListener("dragover", function(e){ if(!S.R){ e.preventDefault(); d.classList.add("rcmOver"); } });
    d.addEventListener("dragleave", function(e){ if(e.target === d) d.classList.remove("rcmOver"); });
    d.addEventListener("drop", function(e){ if(S.R) return; e.preventDefault(); d.classList.remove("rcmOver"); var f = e.dataTransfer && e.dataTransfer.files[0]; fromFile(f); });
    draw(); d.showModal();
  }
  /* 🗃️ 문장 은행에서 시작 문장 3개 (점수만 있는 줄 채우기 칩) — 활동명과 겹치는 낱말이 많은 것부터, 짧은 것 */
  function filled(v){ v = clean(v); return !!v && !/\[[^\]]*\]/.test(v); }
  function starters(area, act){
    try{
      var B = (window.TTPhrases && TTPhrases.B[area]) || [], L = [], words = String(act || "").split(/[\s()·,]+/).filter(function(w){ return w.length >= 2; });
      B.forEach(function(g){ g[1].forEach(function(t){ if(t.length <= 46){ var sc = 0; words.forEach(function(w){ if((g[0] + t).indexOf(w) >= 0) sc++; }); L.push([sc, t]); } }); });
      L.sort(function(a, b){ return b[0] - a[0]; });
      return L.slice(0, 3).map(function(x){ return x[1]; });
    }catch(e){ return []; }
  }
  /* 지난 가져오기 기록(언제 몇 건) */
  function log(){ var o = TT.store.get(LOGK, null); return o && Array.isArray(o.list) ? o.list : []; }

  window.TTRecImp = {open: open, undo: undo, log: log, LOGK: LOGK, _t: {textRows: textRows, parse: parse, plan: plan, toDate: toDate, stamp: stamp, mapArea: mapArea, mapSrc: mapSrc, commit: commit}};
})();
