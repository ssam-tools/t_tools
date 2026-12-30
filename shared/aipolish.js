/* 쌤 노트 · ✨ AI로 다듬기 (TTPolish) — 생기부 도우미 전용 (PLAN_내AI연결 2차의 1단계)
   재료(관찰 낱말 + 실제 관찰한 장면 + 초안 문장) → 가리기 → 보낼 글 확인 → [내 AI로 보내기] 또는 [Claude용 복사 → 답 붙여 넣기] → 자동 점검 → 선생님이 골라 넣기
   · 보내는 글은 화면의 '보낼 글' 그대로입니다. 누르기 전에는 아무것도 나가지 않습니다.
   · 이름 → [학생N](shared/mask.js) · 은행 문장 빈칸에 채운 말과 따옴표 속 이름 → 〔N〕. 받은 답은 이 기기에서 되돌립니다.
   · 직접 쓴 문장은 처음에 꺼 둡니다(선생님이 보고 켭니다). 상담·건강·가정·수상 낱말이 있는 문장은 보낼 수 없습니다.
   · 자동 점검은 규칙 확인일 뿐이며 사실 확인은 선생님이 합니다. */
(function(){
  "use strict";
  var SENS = /상담|질병|질환|병원|진단|우울|ADHD|장애|특수학급|치료|입원|수술|복용|약물|가정\s?(형편|환경|사정)|이혼|한부모|조손|다문화|기초생활|수급자|차상위|폭력|학폭|징계|선도\s?(위원|처분|조치)|자해|수상|상장|표창|(?<!체육)대회|우승|최우수|장학/i;
  var FACT = ["수상", "우승", "1위", "최우수", "대회", "자격", "회장", "부회장", "반장", "부장", "대표", "멘토", "보고서", "프로젝트", "실험", "조사", "설문", "제작", "캠페인", "봉사", "독서", "발표", "토론", "리더"];
  var TOKEN = /〔\d+〕/g;
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function reEsc(s){ return s.replace(/[.*+?^${}()|\[\]\\]/g, "\\$&"); }
  function flat(s){ return String(s || "").replace(/\s+/g, "").replace(/[.。]+$/, ""); }

  /* ---------- 은행 문장과 맞춰 보기: 빈칸에 채운 말의 위치를 찾습니다 ---------- */
  function templateRe(t){
    var P = window.TTPhrases, parts = String(t).trim().replace(/\.$/, "").split(P.BLANK), src = "";
    if(parts.join("").replace(/\s+/g, "").length < 8) return null;   // 틀의 고정 글이 너무 짧으면 맞춰 보지 않음
    parts.forEach(function(x, i){
      if(i){
        src += "(.{1,40}?)";
        var m = x.match(/^(['’]?)(이라는|라는|으로|로|을|를|이|가|은|는|과|와)(?=[\s.,]|$)/);
        if(m){ src += (m[1] ? reEsc(m[1]) : "") + "(?:이라는|라는|으로|로|을|를|이|가|은|는|과|와)"; x = x.slice(m[0].length); }
      }
      src += reEsc(x).replace(/\s+/g, "\\s*");
    });
    return new RegExp("^" + src + "[.。]?$", "d");
  }
  function templates(area){
    var L = [];
    try{ (window.TTPhrases.B[area] || []).forEach(function(g){ L = L.concat(g[1]); }); }catch(e){}
    try{ ((TT.store.get("tt_phrases_v1", null) || {}).list || []).forEach(function(p){ if(p.area === area) L.push(p.text); }); }catch(e){}
    return L;
  }
  /* 문장 하나 → {bank: 은행 틀과 맞는지, spans: [[시작, 끝]] 가릴 곳} */
  function matchBank(sentence, list){
    for(var i = 0; i < list.length; i++){
      var re; try{ re = templateRe(list[i]); }catch(e){ continue; }
      if(!re) continue;
      var m = re.exec(sentence); if(!m) continue;
      return {bank: true, spans: (m.indices || []).slice(1).filter(Boolean)};
    }
    return {bank: false, spans: []};
  }
  /* 구체적인 말 → 〔N〕. tokens {map:{〔1〕: 원래 말}, rev:{}, n} */
  function newTokens(){ return {map: {}, rev: {}, n: 0}; }
  function tok(T, v){ if(!T.rev[v]){ T.n++; T.rev[v] = "〔" + T.n + "〕"; T.map[T.rev[v]] = v; } return T.rev[v]; }
  function hide(sentence, spans, T){
    var s = sentence;
    spans.slice().sort(function(a, b){ return b[0] - a[0]; }).forEach(function(p){
      var v = s.slice(p[0], p[1]), q = v.match(/^(['‘"“「『]?)([\s\S]*?)(['’"”」』]?)$/);
      if(q && q[2]) s = s.slice(0, p[0]) + q[1] + tok(T, q[2]) + q[3] + s.slice(p[1]);
    });
    return s.replace(/(['‘"“「『])([^'‘’"“”「」『』〔〕\n]{1,40})(['’"”」』])/g, function(m, a, v, b){ return a + tok(T, v) + b; });
  }

  /* ---------- 재료 모으기 ---------- */
  function words(k, area){
    var L = [];
    TT.notes.list(k).forEach(function(r){ if(r.area !== area || r.src === "지도·상담" || (r.self && !r.chk)) return; TTSetuk.words(r).forEach(function(w){ if(L.indexOf(w) < 0) L.push(w); }); });
    return L;
  }
  function sentences(D, k, area, draft){
    var list = templates(area), src = TTSetuk.get(D, k, area).src || [], recs = TT.notes.list(k);
    return TTSetuk.split(draft).filter(function(t){ return !/^(- |\[근거)/.test(t); }).map(function(t){
      var b = matchBank(t, list);
      var made = !b.bank && src.some(function(x){ return flat(x.t) === flat(t) && (x.ids || []).every(function(id){ var r = recs.filter(function(q){ return q.id === id; })[0]; return r && !/ — /.test(r.text) && !r.memo; }); });
      var kind = SENS.test(t) ? "block" : b.bank ? "bank" : made ? "made" : "own";
      return {t: t, kind: kind, spans: b.spans, on: kind === "bank" || kind === "made"};
    });
  }

  /* ---------- 가리기 · 요청문 ---------- */
  function maskAll(text, T, prevNames){
    var r = window.TTMask.mask(text, "", prevNames);
    return {text: r.text, names: r.map};
  }
  var OBS = [["unit", "단원·주제"], ["when", "상황"], ["seen", "본 장면"], ["feel", "교사가 느낀 점"]];
  function material(W, S, O){
    var T = newTokens(), out = [];
    if(W.length) out.push("[관찰 낱말] " + W.join(", "));
    var F = OBS.map(function(f){ var v = String((O || {})[f[0]] || "").replace(/\s+/g, " ").trim(); return v ? "- " + f[1] + ": " + hide(v, [], T) : ""; }).filter(Boolean);
    if(F.length) out.push("[실제 관찰한 장면]\n" + F.join("\n"));
    var L = S.filter(function(x){ return x.on && x.kind !== "block"; }).map(function(x){ return "- " + hide(x.t, x.spans, T); });
    if(L.length) out.push("[교사가 고른 문장]\n" + L.join("\n"));
    var m = maskAll(out.join("\n"), T);
    return {text: m.text, tokens: T.map, names: m.names};
  }
  /* 목표 분량: 재료가 많을수록 길게. 낱말만 300~500 · 장면 1~2칸이나 고른 문장 600~900 · 장면 3칸 이상 900~ (영역 한도 안에서) */
  function goal(body, lim){
    var n = (String(body).match(/^- (단원·주제|상황|본 장면|교사가 느낀 점):/gm) || []).length;
    var g = n >= 3 ? [900, 1500] : n || /\[교사가 고른 문장\]/.test(body) ? [600, 900] : [300, 500];
    var hi = Math.min(g[1], lim);
    return [Math.min(g[0], Math.floor(hi * 0.7)), hi];
  }
  function prompt(body, areaName, lim, banned){
    var g = goal(body, lim);
    return "중학교 학교생활기록부 '" + areaName + "' 문장을 다듬어 주세요.\n"
      + "[규칙]\n"
      + "- 아래 재료에 있는 사실만 씁니다. 활동·사례·성과·수치를 새로 지어내지 않습니다.\n"
      + "- 사실은 추가하지 말고, 관찰한 행동에서 자연스럽게 읽히는 태도와 의미는 풀어서 써 줘. 같은 말을 반복해 분량만 늘리지는 말아 줘.\n"
      + "- 관찰 낱말과 장면은 '행동 → 드러난 태도 → 배움에서의 의미' 차례로 각각 1~2문장씩 풀어 쓰고, 마지막 문장에서 서로 연결해 종합합니다.\n"
      + "- 없는 장면·발언·결과·성장은 만들지 않습니다.\n"
      + "- 안마다 " + g[0] + "~" + g[1] + "바이트를 목표로 씁니다. 재료가 부족하면 억지로 채우지 말고 짧게 씁니다.\n"
      + "- 안마다 " + lim + "바이트 이하(한글 1자 3바이트, 영문·숫자·띄어쓰기 1바이트), '~함·~음' 문체, 학생 이름과 '이 학생'을 쓰지 않습니다.\n"
      + "- [학생1], 〔1〕 같은 표시는 글자 그대로 둡니다.\n"
      + "- 학교생활기록부 기재요령에 따라 교외 수상·대회, 어학·인증시험, 사교육, 논문·출간·특허, 특정 대학·기관·상호·강사 이름, 해외 활동, 부모의 직업·지위가 드러나는 내용을 쓰지 않습니다."
      + (banned && banned.length ? "\n- 다음 낱말도 쓰지 않습니다: " + banned.slice(0, 60).join(", ") : "")
      + "\n\n[답 형식] 아래 제목을 그대로 쓰고 다른 설명은 넣지 않습니다.\n### 안1\n(문장)\n### 안2\n(다른 어휘와 짜임)\n### 안3\n(또 다른 어휘와 짜임)\n### 점검\n- 재료 가운데 기재요령에 걸릴 수 있는 부분과 이유, 대신 쓸 표현. 없으면 '걸리는 부분을 찾지 못함'\n- 재료가 부족하면 선생님이 더 적어 주면 좋은 관찰 정보 1~3가지\n\n"
      + body;
  }
  function parse(answer){
    var a = String(answer || "").replace(/\r/g, ""), re = /^[ \t]*(?:#{1,4}[ \t]*)?(?:\*\*)?[\[【]?[ \t]*(안[ \t]*[1-9]|점검)[ \t]*[\]】]?(?:\*\*)?[ \t]*[:：]?(?:\*\*)?[ \t]*/gm, m, hits = [];
    while((m = re.exec(a))) hits.push({k: m[1].replace(/\s/g, ""), s: m.index, e: re.lastIndex});
    var opts = [], note = "";
    hits.forEach(function(h, i){
      var body = a.slice(h.e, i + 1 < hits.length ? hits[i + 1].s : a.length).trim();
      if(h.k === "점검") note = body;
      else if(body) opts.push(body.replace(/^\(문장\)\s*/, "").replace(/\*\*/g, "").replace(/\s*\n+\s*/g, " "));
    });
    if(!opts.length && a.trim() && !hits.length) opts = [a.trim()];
    return {opts: opts, note: note};
  }
  /* 〔N〕 되돌리기: 뒤의 조사를 원래 말의 받침에 맞춥니다 */
  var JOSA = {"은": ["은", "는"], "는": ["은", "는"], "을": ["을", "를"], "를": ["을", "를"], "이": ["이", "가"], "가": ["이", "가"], "과": ["과", "와"], "와": ["과", "와"], "으로": ["으로", "로"], "로": ["으로", "로"]};
  function unhide(t, map){
    return String(t || "").replace(/(〔\d+〕)(['’"”」』]?)(?:(으로|로|은|는|을|를|과|와)(?![가-힣])|(으로|로)(?=[써서])|(이|가)(?=[\s.,]|$))?/g, function(m, k, q, a, b, c){
      var v = map[k]; if(v == null) return m;
      var j = a || b || c; if(!j) return v + q;
      var ch = v.replace(/[\s'")\]」』.]+$/, "").slice(-1).charCodeAt(0);
      if(!(ch >= 0xAC00 && ch <= 0xD7A3)) return v + q + j;
      var f = (ch - 0xAC00) % 28, p = JOSA[j];
      return v + q + (p[0] === "으로" ? (f && f !== 8 ? "으로" : "로") : f ? p[0] : p[1]);
    });
  }
  function restore(t, mat){ return unhide(window.TTMask.unmask(t, mat.names), mat.tokens); }

  /* ---------- 결과 자동 점검 ---------- */
  function checks(text, c){
    var w = [], b = TTSetuk.bytes(text);
    if(b > c.lim) w.push(["bad", "글자 수 " + (b - c.lim).toLocaleString() + "바이트 초과"]);
    if(c.name && c.name.length >= 2 && text.indexOf(c.name) >= 0) w.push(["bad", "학생 이름이 들어 있음"]);
    var hit = (c.banned || []).filter(function(x){ return x && text.toLowerCase().indexOf(x.toLowerCase()) >= 0; });
    if(hit.length) w.push(["bad", "기재 유의 낱말: " + hit.join(", ")]);
    if(TTSetuk.hasBlank(text) || /[〔〕]/.test(text)) w.push(["bad", "채우거나 되돌리지 못한 빈칸 [ ] 〔 〕"]);
    var lost = Object.keys(c.tokens || {}).filter(function(k){ return text.indexOf(c.tokens[k]) < 0; }).map(function(k){ return c.tokens[k]; });
    if(lost.length) w.push(["", "빠진 내용: " + lost.slice(0, 4).join(", ")]);
    var src = String(c.source || ""), neu = FACT.filter(function(x){ return text.indexOf(x) >= 0 && src.indexOf(x) < 0; });
    var nums = (text.match(/\d+/g) || []).filter(function(n){ return src.indexOf(n) < 0; });
    if(neu.length || nums.length) w.push(["", "재료에 없는 말 — 지어낸 내용인지 확인: " + neu.concat(nums).slice(0, 6).join(", ")]);
    if(c.similar){ var s = c.similar(text); if(s.length) w.push(["", "비슷한 문장이 있는 학생: " + s.slice(0, 4).join("·") + "번"]); }
    return w;
  }

  /* ---------- 창 ---------- */
  var CSS = "dialog.pk.pol{width:min(1040px,calc(100vw - 16px));height:min(660px,calc(100dvh - 16px));max-width:none;max-height:calc(100dvh - 8px)!important;padding:12px 14px;overflow:hidden}"
    + "dialog.pol[open]{display:flex}.pol form{display:flex;flex-direction:column;gap:8px;flex:1;min-width:0;min-height:0}.pol h2{font-size:16px;margin:0}"
    + ".pol .top{display:flex;gap:8px;align-items:center}.pol .top .sp{flex:1}.pol .tabs{display:none}"
    + ".pol .cols{display:grid;grid-template-columns:1fr 1fr;gap:12px;flex:1;min-height:0}.pol .pane{display:flex;flex-direction:column;gap:6px;min-height:0;min-width:0}"
    + ".pol h3{font-size:13.5px;margin:0}.pol h3 small{font-weight:400;color:var(--sub)}"
    + ".pol .mat{flex:1 1 0;min-height:70px;overflow:auto;display:flex;flex-direction:column;gap:5px}"
    + ".pol .chips{display:flex;flex-wrap:wrap;gap:5px;align-items:center}.pol .chips em{font-style:normal;font-size:12px;color:var(--sub);font-weight:700}"
    + ".pol .chips button{font:inherit;font-size:12.5px;border:1px solid var(--line);background:transparent;color:inherit;border-radius:999px;padding:3px 10px;cursor:pointer}.pol .chips button[aria-pressed=true]{background:var(--accent,#2f6fb5);border-color:var(--accent,#2f6fb5);color:#fff}"
    + ".pol .out [data-use],.pol .in .go{flex:0 0 auto}.pol label.sn{display:flex;gap:7px;align-items:flex-start;border:1px solid var(--line);border-radius:9px;padding:5px 8px;font-size:13px;line-height:1.5;cursor:pointer}.pol label.sn small{display:block;color:var(--sub);font-size:11.5px}.pol label.sn.block{opacity:.65;cursor:default}"
    + ".pol .obs{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:4px}.pol .obs .wide{grid-column:1/-1}.pol .obs .btn{padding:3px 10px;min-height:0;font-size:12.5px;justify-self:end}.pol details[data-obs] summary{cursor:pointer;min-height:0;padding:3px 10px;font-size:13px}.pol details[data-obs] summary small{color:var(--sub);font-size:11.5px}"
    + ".pol .obs input{font:inherit;font-size:13px;border:1px solid var(--line);border-radius:9px;padding:4px 9px;width:100%;min-width:0;min-height:0;box-sizing:border-box;background:transparent;color:inherit}"
    + ".pol textarea,.pol input[type=password]{font:inherit;font-size:13px;line-height:1.55;border:1px solid var(--line);border-radius:9px;padding:6px 9px;width:100%;box-sizing:border-box;background:transparent;color:inherit}.pol textarea{resize:none}"
    + ".pol [data-q]{flex:0 0 clamp(70px,13vh,120px)}.pol .note{font-size:11.5px;color:var(--sub);line-height:1.45;margin:0}.pol .msg{font-size:12.5px;margin:0;min-height:17px;color:var(--danger,#c0392b)}.pol .msg.ok{color:var(--ok,#1e7d46)}"
    + ".pol .btns{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.pol .btns a{font-size:12.5px}"
    + ".pol .opts{display:flex;gap:5px;flex-wrap:wrap}.pol [data-a]{flex:1 1 0;min-height:90px}.pol [data-paste]{flex:1 1 0;min-height:110px}"
    + ".pol ul.chk{list-style:none;margin:0;padding:0;gap:1px;font-size:12.5px;line-height:1.5;max-height:27%;overflow:auto;flex:0 0 auto}.pol ul.chk li{border:0;padding:0}.pol ul.chk li.bad{color:var(--danger,#c0392b)}.pol ul.chk li.ok{color:var(--ok,#1e7d46)}"
    + ".pol details{font-size:12.5px;flex:0 0 auto}.pol details div{max-height:18vh;overflow:auto;white-space:pre-wrap;line-height:1.55}.pol [hidden]{display:none!important}"
    + "@media(max-width:760px){.pol .tabs{display:flex}.pol .cols{grid-template-columns:1fr}.pol[data-v=in] .out,.pol[data-v=out] .in{display:none}.pol .pane{overflow:auto}.pol .mat{flex:0 0 auto;max-height:none}.pol [data-q]{flex-basis:96px}.pol [data-a]{min-height:130px}.pol [data-use],.pol .in .go{position:sticky;bottom:0;background:var(--card,#fff);padding:6px 0;z-index:1}.pol .top{flex-wrap:wrap}.pol .top h2{flex:1 1 60%}.pol .top .sp{display:none}.pol .top .tabs{order:3;flex:1 1 100%}.pol .top .tabs button{flex:1;padding-block:4px}.pol .btns .btn{padding:6px 9px;font-size:12.5px}}";

  /* o: {D, k, no, name, area, areaName, lim, banned, draft, onApply(text, add), onDocs(), onConnect, onRecord()} */
  function open(o){
    if(!document.getElementById("polCss")){ var st = document.createElement("style"); st.id = "polCss"; st.textContent = CSS; document.head.appendChild(st); }
    var AI = window.TTMyAI, room = AI.room();
    var W = words(o.k, o.area).map(function(w){ return {w: w, on: true}; });
    var S = sentences(o.D, o.k, o.area, o.draft);
    var add = {sc: -1, kw: []}, obs = {}, obsOpen = true, kept = "", mat = null, res = null, cur = 0, texts = [], busy = false;
    var d = document.createElement("dialog"); d.className = "pk pol"; d.dataset.v = "in";
    d.innerHTML = '<form autocomplete="off"><div class="top"><h2><i class=tti data-ic=sparkle></i>AI로 다듬기 · ' + o.no + "번 " + esc(o.name || "") + " · " + esc(o.areaName) + '</h2><span class="sp"></span><div class="seg tabs"><button type="button" data-tab="in" aria-pressed="true">① 보내기</button><button type="button" data-tab="out" aria-pressed="false">② 결과</button></div><button type="button" class="btn" data-x="close">닫기</button></div>'
      + '<div class="cols"><section class="pane in"><h3>① 재료 <small>이름과 구체적인 말은 가려서 보내요</small></h3><div class="mat"></div>'
      + '<h3>보낼 글 <small data-mask></small></h3><textarea data-q aria-label="보낼 글" spellcheck="false"></textarea><details data-rule><summary>함께 보내는 작성 규칙 보기</summary><div></div></details>'
      + '<p class="note">보낸 글은 AI 회사에 전달돼요. <b>무료 키로 보낸 글은 구글이 제품 개선에 쓰고 사람이 볼 수 있어요.</b> 누구인지 짐작되는 말은 지우고 보내세요.</p>'
      + '<div class="btns" data-pwrow hidden><input type="password" data-pw placeholder="AI 잠금 비밀번호" autocomplete="off" style="max-width:240px"></div>'
      + '<div class="btns go">' + (room ? "" : '<button type="button" class="btn primary" data-x="send"><i class=tti data-ic=sparkle></i>내 AI로 보내기</button>') + '<button type="button" class="btn" data-x="copy"><i class=tti data-ic=list></i>Claude용 복사</button><a href="https://claude.ai/new" target="_blank" rel="noopener noreferrer">Claude 열기 ↗</a>' + (room ? "" : '<button type="button" class="btn" data-x="set"><i class=tti data-ic=robot></i>연결 설정</button>') + '<button type="button" class="btn" data-x="docs">✒️ 문서 도우미</button></div><p class="msg" role="status" data-msg></p></section>'
      + '<section class="pane out"><h3>② 결과 <small>읽고 고른 뒤 선생님 문장으로 고쳐 확정해요</small></h3>'
      + '<textarea data-paste aria-label="AI 답 붙여 넣기" placeholder="내 AI로 보내면 여기에 안이 나와요.&#10;Claude를 쓸 때는 [Claude용 복사] → Claude에 붙여 넣기 → 받은 답 전체를 여기에 붙여 넣으세요."></textarea>'
      + '<div class="opts seg" role="group" aria-label="안 고르기" hidden></div><textarea data-a aria-label="고른 안" hidden></textarea><ul class="chk" hidden></ul><details data-src hidden><summary>원래 재료 나란히 보기</summary><div></div></details><details data-note hidden><summary>AI의 기재요령 의견 (참고)</summary><div></div></details>'
      + '<div class="btns" data-use hidden><button type="button" class="btn primary" data-x="replace">' + (o.draft.trim() ? "초안 바꾸기" : "초안으로 넣기") + '</button>' + (o.draft.trim() ? '<button type="button" class="btn" data-x="append">아래에 붙이기</button>' : "") + '<button type="button" class="btn" data-x="again">답 다시 붙여 넣기</button></div></section></div></form>';
    document.body.appendChild(d);
    d.addEventListener("close", function(){ d.remove(); });
    function q(x){ return d.querySelector(x); }
    function say(t, ok){ var m = q("[data-msg]"); m.textContent = t || ""; m.className = "msg" + (ok ? " ok" : ""); }
    function view(v){ d.dataset.v = v; d.querySelectorAll("[data-tab]").forEach(function(b){ b.setAttribute("aria-pressed", b.dataset.tab === v); }); }

    function scenes(){
      var all = (TT.notesUI && TT.notesUI.SCENES) || [], L = all.map(function(x, i){ return {x: x, i: i}; }).filter(function(p){ return p.x[1] === o.area; });
      if(!L.length) return "";
      return '<details data-add' + (W.length && add.sc < 0 ? "" : " open") + '><summary>' + (W.length ? "＋ 관찰 낱말 더 담기" : "관찰 낱말이 아직 없어요 — 직접 본 것을 여기서 담기") + '</summary><div class="chips" style="margin-top:4px"><em>장면</em>' + L.map(function(p){ return '<button type="button" data-sc="' + p.i + '" aria-pressed="' + (add.sc === p.i) + '">' + esc(p.x[0]) + "</button>"; }).join("") + "</div>"
        + (add.sc >= 0 ? '<div class="chips" style="margin-top:4px"><em>한 일</em>' + all[add.sc][2].map(function(w){ return '<button type="button" data-kw="' + esc(w) + '" aria-pressed="' + (add.kw.indexOf(w) >= 0) + '">' + esc(w) + "</button>"; }).join("") + '<button type="button" class="btn primary" data-x="keep"' + (add.kw.length ? "" : " disabled") + ">기록으로 담기</button></div>" : "") + "</details>";
    }
    /* 실제 관찰한 장면: 적은 칸만 보냅니다. [기록에 남기기]를 누르면 이 학생 기록에도 저장 */
    function obsBox(){
      var subj = o.area === "subj";
      var P = {unit: subj ? "예: 일차함수" : "예: 환경 정리", when: "개인·모둠·발표", seen: subj ? "무엇을 질문했는지, 어떤 방법을 시도했는지" : "무엇을 어떻게 했는지", feel: "선택"};
      return '<details data-obs' + (obsOpen ? " open" : "") + '><summary><i class=tti data-ic=eye></i>실제 관찰한 장면 <small>본 것만 · 적을수록 글이 풍부해져요</small></summary><div class="obs">'
        + OBS.map(function(f){ var k = f[0], nm = k === "unit" && !subj ? "활동·주제" : f[1]; return '<input data-ob="' + k + '"' + (k === "seen" ? ' class="wide"' : "") + ' aria-label="' + nm + '" maxlength="' + (k === "seen" ? 300 : 120) + '" value="' + esc(obs[k] || "") + '" placeholder="' + esc(nm + " (" + P[k] + ")") + '"' + (k === "when" ? ' list="polWhen"' : "") + ">"; }).join("")
        + '<datalist id="polWhen"><option value="개인 활동"><option value="모둠 활동"><option value="발표"><option value="질문 시간"></datalist>'
        + '<button type="button" class="btn" data-x="memo"' + (memoText() && memoText() !== kept ? "" : " disabled") + ">기록에 남기기</button></div></details>";
    }
    function memoText(){
      var v = function(k){ return String(obs[k] || "").trim(); };
      if(!v("seen") && !v("feel")) return "";
      return (v("unit") ? "[" + v("unit").replace(/[\[\]]/g, "") + "] " : "") + [v("when") && v("seen") ? v("when") + " 중 " + v("seen") : v("seen"), v("feel")].filter(Boolean).join(". ");
    }
    var NOTE = {bank: "은행 문장 · 채운 말은 가림", made: "초안 만들기 문장", own: "직접 쓴 문장 · 확인하고 켜 주세요", block: "상담·건강·가정·수상 관련 낱말 — 보내지 않아요"};
    function drawMat(){
      var h = W.length ? '<div class="chips"><em>관찰 낱말</em>' + W.map(function(x, i){ return '<button type="button" data-w="' + i + '" aria-pressed="' + x.on + '">' + esc(x.w) + "</button>"; }).join("") + "</div>" : "";
      h += obsBox();
      h += S.map(function(x, i){ return '<label class="sn' + (x.kind === "block" ? " block" : "") + '"><input type="checkbox" data-s="' + i + '"' + (x.on ? " checked" : "") + (x.kind === "block" ? " disabled" : "") + "><span>" + esc(x.t) + "<small>" + NOTE[x.kind] + "</small></span></label>"; }).join("");
      q(".mat").innerHTML = h + scenes();
      q("[data-obs]").ontoggle = function(){ obsOpen = this.open; };
    }
    function build(){
      var w = W.filter(function(x){ return x.on; }).map(function(x){ return x.w; });
      mat = material(w, S, obs);
      mat.source = w.concat(OBS.map(function(f){ return String(obs[f[0]] || "").trim(); }).filter(Boolean), S.filter(function(x){ return x.on; }).map(function(x){ return x.t; })).join("\n");
      q("[data-q]").value = mat.text; q("[data-rule] div").textContent = prompt(mat.text, o.areaName, o.lim, o.banned).replace(mat.text, "").trim();
      var n = Object.keys(mat.names).length, t = Object.keys(mat.tokens).length;
      q("[data-mask]").textContent = mat.text ? "🔒 가림: 이름 " + n + " · 구체적인 말 " + t : "재료를 고르거나 담아 주세요";
      lockBtns();
    }
    function lockBtns(){
      var none = !q("[data-q]").value.trim();
      ["send", "copy"].forEach(function(n){ var b = q('[data-x="' + n + '"]'); if(b) b.disabled = none || (n === "send" && (busy || !AI.has())); });
      q("[data-pwrow]").hidden = room || !AI.has() || AI.unlocked();
      if(!room && !AI.has() && !q("[data-msg]").textContent) say("내 AI가 연결 전이에요. [🤖 연결 설정]을 하거나 [Claude용 복사]를 쓰세요.");
    }
    /* 보내기 직전에 한 번 더: 손으로 고친 글에도 이름 가리기·민감 낱말 확인 */
    function outgoing(){
      var body = q("[data-q]").value.trim(); if(!body) return null;
      var m = body.match(SENS); if(m){ say("'" + m[0] + "' 낱말이 있어 보내지 않았어요. 보낼 글에서 지워 주세요."); return null; }
      var r = window.TTMask.mask(body, "", mat.names); mat.names = r.map; q("[data-q]").value = r.text;
      return prompt(r.text, o.areaName, o.lim, o.banned);
    }
    function ctx(){
      return {lim: o.lim, name: o.name, banned: o.banned, tokens: mat.tokens, source: mat.source,
        similar: function(t){ var D = o.D, e = {drafts: D.drafts}; return TTSetuk.similar(e, o.k, o.area, t).map(function(x){ return x.no; }).filter(function(n, i, A){ return A.indexOf(n) === i; }); }};
    }
    function drawRes(){
      var has = !!(res && texts.length);
      q("[data-paste]").hidden = has;
      [".opts", "[data-a]", "ul.chk", "[data-src]", "[data-use]"].forEach(function(x){ q(x).hidden = !has; });
      q("[data-note]").hidden = !has || !res.note;
      if(!has) return;
      q(".opts").innerHTML = texts.map(function(t, i){ var bad = checks(t, ctx()).some(function(w){ return w[0] === "bad"; }); return '<button type="button" data-o="' + i + '" aria-pressed="' + (i === cur) + '">' + (bad ? "⚠ " : "") + "안 " + (i + 1) + "</button>"; }).join("");
      q("[data-a]").value = texts[cur]; q("[data-src] div").textContent = mat.source; q("[data-note] div").textContent = res.note;
      drawChecks();
    }
    function drawChecks(){
      var t = texts[cur], w = checks(t, ctx());
      var head = TTSetuk.bytes(t).toLocaleString() + " / " + o.lim.toLocaleString() + " 바이트";
      q("ul.chk").innerHTML = "<li>" + head + "</li>" + (w.length ? w.map(function(x){ return '<li class="' + x[0] + '">• ' + esc(x[1]) + "</li>"; }).join("") : '<li class="ok">• 규칙 점검에 걸린 것 없음 — 사실인지는 직접 읽어 확인해 주세요.</li>');
    }
    function take(answer){
      var p = parse(answer); if(!p.opts.length){ say("답에서 문장을 찾지 못했어요."); return false; }
      res = {note: restore(p.note, mat)}; texts = p.opts.map(function(t){ return restore(t, mat); }); cur = 0; drawRes(); view("out"); return true;
    }
    function overCount(answer){ return parse(answer).opts.filter(function(t){ return TTSetuk.bytes(restore(t, mat)) > o.lim; }).length; }
    function send(){
      if(busy || room || !AI.has()) return;
      var p = outgoing(); if(!p) return;
      busy = true; lockBtns(); say("묻는 중… (최대 1분)", true);
      (AI.unlocked() ? Promise.resolve() : AI.unlock(q("[data-pw]").value)).then(function(){ q("[data-pw]").value = ""; return AI.generate(p); }).then(function(a){
        var n = overCount(a); if(!n || !d.isConnected) return a;
        say("글자 수가 넘어 한 번 더 줄여 달라고 하는 중…", true);
        return AI.generate(p + "\n\n(앞의 답이 글자 수를 넘었습니다. 모든 안을 " + Math.floor(o.lim * 0.9) + "바이트 이하로 짧게 써 주세요.)").then(function(b){ return overCount(b) < n ? b : a; }, function(){ return a; });
      }).then(function(a){ busy = false; if(!d.isConnected) return; say(""); take(a); lockBtns(); },
        function(e){ busy = false; if(!d.isConnected) return; lockBtns(); say(e.message); });
    }
    function copy(){
      var p = outgoing(); if(!p) return;
      function ok(){ say("복사했어요. Claude에 붙여 넣고, 받은 답을 ② 결과 칸에 붙여 넣으세요. (Claude 설정의 대화 학습 사용 여부도 확인해 두세요)", true); res = null; texts = []; drawRes(); }
      function no(){ q("[data-q]").value = p; q("[data-q]").select(); say("자동 복사가 안 돼요. 선택된 글을 직접 복사해 주세요."); }
      if(navigator.clipboard) navigator.clipboard.writeText(p).then(ok, no); else no();
    }
    d.addEventListener("click", function(e){
      var b = e.target.closest("button"); if(!b) return; var x = b.dataset;
      if(x.x === "close") d.close();
      else if(x.tab) view(x.tab);
      else if(x.w != null){ W[+x.w].on = !W[+x.w].on; drawMat(); build(); }
      else if(x.sc != null){ add.sc = add.sc === +x.sc ? -1 : +x.sc; add.kw = []; drawMat(); var dt = q("[data-add]"); if(dt) dt.open = true; }
      else if(x.kw){ var i = add.kw.indexOf(x.kw); if(i >= 0) add.kw.splice(i, 1); else add.kw.push(x.kw); drawMat(); }
      else if(x.x === "keep"){
        var sc = TT.notesUI.SCENES[add.sc], t = new Date(), p2 = function(n){ return (n < 10 ? "0" : "") + n; };
        TT.notes.add({k: o.k, n: o.name, date: t.getFullYear() + "-" + p2(t.getMonth() + 1) + "-" + p2(t.getDate()), area: o.area, src: "빠른 기록", text: sc[0] + ": " + add.kw.join(", "), sc: sc[0], kw: add.kw.slice()});
        add.kw.forEach(function(w){ var f = W.filter(function(z){ return z.w === w; })[0]; if(f) f.on = true; else W.push({w: w, on: true}); });
        add = {sc: -1, kw: []}; drawMat(); build(); say("낱말을 기록으로 담았어요.", true); if(o.onRecord) o.onRecord();
      }
      else if(x.x === "memo"){
        var txt = memoText(); if(!txt) return; var n = new Date(), z = function(v){ return (v < 10 ? "0" : "") + v; };
        TT.notes.add({k: o.k, n: o.name, date: n.getFullYear() + "-" + z(n.getMonth() + 1) + "-" + z(n.getDate()), area: o.area, src: "빠른 기록", text: txt});
        kept = txt; b.disabled = true; say("관찰한 장면을 이 학생 기록에 남겼어요.", true); if(o.onRecord) o.onRecord();
      }
      else if(x.x === "send") send();
      else if(x.x === "copy") copy();
      else if(x.x === "set") AI.settings(function(){ if(d.isConnected){ say(""); lockBtns(); } });
      else if(x.x === "docs"){ d.close(); o.onDocs(); }
      else if(x.o != null){ cur = +x.o; drawRes(); }
      else if(x.x === "again"){ res = null; texts = []; q("[data-paste]").value = ""; drawRes(); }
      else if(x.x === "replace" || x.x === "append"){ var v = texts[cur].trim(); if(!v) return; d.close(); o.onApply(v, x.x === "append"); }
    });
    d.addEventListener("change", function(e){ var s = e.target.dataset.s; if(s != null){ S[+s].on = e.target.checked; build(); } });
    d.addEventListener("input", function(e){
      var k = e.target.dataset.ob; if(k == null) return; obs[k] = e.target.value; build(); say("");
      var b = q('[data-x="memo"]'); b.disabled = !memoText() || memoText() === kept;
    });
    q("[data-q]").oninput = lockBtns;
    q("[data-a]").oninput = function(){ texts[cur] = this.value; drawChecks(); };
    q("[data-paste]").oninput = function(){ if(this.value.trim().length < 20) return; if(this.value.indexOf("[답 형식]") >= 0){ say("복사한 요청문이에요. Claude가 준 답을 붙여 넣어 주세요."); return; } say(""); take(this.value); };
    q("form").onsubmit = function(e){ e.preventDefault(); };
    q("[data-pw]").onkeydown = function(e){ if(e.key === "Enter"){ e.preventDefault(); send(); } };
    drawMat(); build(); drawRes(); d.showModal();
  }
  window.TTPolish = {open: open, _: {material: material, sentences: sentences, parse: parse, restore: restore, checks: checks, prompt: prompt, goal: goal, hide: hide, matchBank: matchBank, newTokens: newTokens, SENS: SENS}};
})();
