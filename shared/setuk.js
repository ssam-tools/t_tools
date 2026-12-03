/* 쌤 노트 · 생기부 초안 공통 (TTSetuk) — 초안은 "tt_saeteuk_v1" 한 곳에만 둡니다(생기부 도우미 · 문서 도우미가 함께 씀).
   tt_saeteuk_v1 {v:1, drafts:{"학년-반-번호":{영역:{t, u, alt, prev}}}, limits, limVer, words, few, fromJ}
     alt  = 수업 기록장에서 쓰던 초안이 지금 초안과 다를 때 따로 둔 글 · prev = 바꾸기 전 글(되돌리기용)
   · 글자 수 기본값: 행동특성 300자(900바이트) · 진로 500자(1,500바이트). 예전 기본값이 저장돼 있으면 한 번만 고칩니다.
   · 수업 기록장에서 쓰던 세특 초안(tt_journal_v1.drafts)은 여기로 옮겨 옵니다. 수업 기록장 자료는 지우지 않습니다.
   · 수업 기록으로 초안 만들기: 이 기기 안의 규칙만 씁니다(AI 아님). 기록에 없는 내용은 만들지 않습니다. */
(function(){
  "use strict";
  var KEY = "tt_saeteuk_v1";
  var DEF_LIMIT = {subj: 1500, beh: 900, auto: 1500, club: 1500, career: 1500};
  var INTERNAL = ["과제 미제출", "집중 부족", "준비물 미지참", "지원 필요"];
  var fixed = [];

  /* 나이스 글자 수(바이트): 한글 등 3, 영문·숫자·띄어쓰기·기호 1, 줄바꿈 2 */
  function bytes(t){ t = String(t || "").replace(/\r\n/g, "\n"); var n = 0; for(var i = 0; i < t.length; i++){ var c = t.charCodeAt(i); n += c === 10 ? 2 : c < 128 ? 1 : 3; } return n; }
  function norm(t){ return String(t || "").replace(/\s+/g, ""); }

  function fromJournal(D){
    var J = TT.store.get("tt_journal_v1", null); if(!J || !J.drafts) return false;
    var done = D.fromJ = D.fromJ || {}, changed = false;
    Object.keys(J.drafts).forEach(function(key){
      var p = key.split("|"), c = +p[0], no = +p[1], t = String(J.drafts[key] || "").trim(); if(!c || !no || !t) return;
      var k = Math.floor(c / 100) + "-" + (c % 100) + "-" + no; if(done[k] === t) return;
      var o = D.drafts[k] = D.drafts[k] || {}, e = Object.assign({}, o.subj);
      if(!e.t){ e.t = t; e.u = Date.now(); } else if(norm(e.t) !== norm(t)) e.alt = t;
      o.subj = e; done[k] = t; changed = true;
    });
    return changed;
  }
  function load(){
    var D = TT.store.get(KEY, null), had = !!D, changed = false; D = D || {};
    D.v = 1; D.drafts = D.drafts || {};
    var L = Object.assign({}, D.limits || {});
    if((D.limVer || 0) < 2){
      if(L.beh === 1500){ L.beh = 900; fixed.push("행동특성 900바이트(300자)"); }
      if(L.career === 2100){ L.career = 1500; fixed.push("진로 1,500바이트(500자)"); }
      D.limVer = 2; changed = had;
    }
    D.limits = Object.assign({}, DEF_LIMIT, L);
    if(fromJournal(D)) changed = true;
    if(changed) save(D);
    return D;
  }
  function save(D){ D.updatedAt = Date.now(); TT.store.set(KEY, D); }
  function get(D, k, area){ return (D.drafts[k] || {})[area] || {}; }
  /* 초안 글 바꾸기. keep=true면 바꾸기 전 글을 prev에 남깁니다. */
  function put(D, k, area, t, keep){
    var o = D.drafts[k] = D.drafts[k] || {}, e = Object.assign({}, o[area]);
    if(keep && e.t && norm(e.t) !== norm(t)) e.prev = e.t;
    e.t = t || ""; e.u = Date.now();
    if(!e.t && !e.alt && !e.prev) delete o[area]; else o[area] = e;
  }
  function drop(D, k, area, which){ var o = D.drafts[k]; if(!o || !o[area]) return; delete o[area][which]; if(!o[area].t && !o[area].alt && !o[area].prev) delete o[area]; }

  /* ---------- 수업 기록 → 교과 세특 초안 (수업 기록장에 있던 규칙 그대로) ---------- */
  var PHR = {"적극 참여":"수업 활동에 적극적으로 참여함","성실함":"성실한 태도로 꾸준히 수업에 임함","집중":"높은 집중력으로 수업에 몰입함","모둠 협력":"모둠 활동에서 친구들과 협력하여 문제를 해결함",
    "질문함":"궁금한 점을 스스로 질문하며 개념을 확인함","심화 질문":"배운 내용을 넓히는 심화 질문을 던짐","다양한 풀이":"한 문제를 여러 방법으로 풀어 보고 풀이를 비교함","오개념 수정":"자신의 오개념을 발견하고 스스로 바로잡음",
    "발표함":"자신의 생각과 풀이 과정을 발표함","칠판 풀이":"칠판 앞에서 풀이 과정을 논리적으로 설명함","친구 설명":"어려워하는 친구에게 풀이를 차근차근 설명해 줌","과제 성실":"과제를 꾸준하고 성실하게 수행함","수행 우수":"수행평가에서 우수한 결과를 보임"};
  function internal(t){ return INTERNAL.indexOf(t) >= 0; }
  function unitWord(u){ u = String(u || "").replace(/\s*\d+차시$/, "").trim(); return u ? "'" + u + "'" : ""; }
  function lessonDrafts(k){
    var J = TT.store.get("tt_journal_v1", null), p = String(k).split("-"); if(!J || !Array.isArray(J.records) || p.length !== 3) return [];
    var c = +p[0] * 100 + +p[1], no = +p[2];
    var all = J.records.filter(function(r){ return +r.cls === c && +r.no === no; }).sort(function(a, b){ return String(a.date).localeCompare(String(b.date)) || a.ts - b.ts; });
    var tc = {}, units = {}, memos = [];
    all.forEach(function(r){
      var tags = r.tags || [];
      tags.forEach(function(t){ if(internal(t)) return; tc[t] = (tc[t] || 0) + 1; var u = r.les || ""; if(u){ units[t] = units[t] || []; if(units[t].indexOf(u) < 0) units[t].push(u); } });
      if(r.text && !tags.some(internal)) memos.push({t: r.text.trim().replace(/[.。]$/, ""), star: r.star, les: r.les || ""});
    });
    var top = Object.keys(tc).sort(function(a, b){ return tc[b] - tc[a]; }).slice(0, 4), ms = memos.sort(function(a, b){ return (b.star ? 1 : 0) - (a.star ? 1 : 0); }).slice(0, 3);
    if(!top.length && !ms.length) return [];
    function end(s){ return s.replace(/함$/, "하며").replace(/줌$/, "주며").replace(/임$/, "이며").replace(/보임$/, "보이며").replace(/던짐$/, "던지며").replace(/바로잡음$/, "바로잡으며"); }
    function memo(m){ return (m.les ? unitWord(m.les) + " 수업에서 " : "") + m.t + (/[함됨음임줌봄냄]$/.test(m.t) ? "." : "함."); }
    var A = ms.map(memo);
    top.slice(0, 2).forEach(function(t){ if(PHR[t]){ var u = (units[t] || [])[0]; A.push((u ? unitWord(u) + " 단원 등에서 " : "") + PHR[t] + "."); } });
    var ph = top.map(function(t){ return PHR[t]; }).filter(Boolean), B = [];
    if(ph.length) B.push(ph.slice(0, -1).map(end).join(", ") + (ph.length > 1 ? ", " : "") + ph[ph.length - 1] + ".");
    if(ms[0]) B.push("특히 " + memo(ms[0]));
    return [{k: "구체 활동형", t: A.join(" ")}, {k: "역량 요약형", t: B.join(" ")}].filter(function(x){ return x.t; });
  }
  window.TTSetuk = {KEY: KEY, DEF_LIMIT: DEF_LIMIT, bytes: bytes, load: load, save: save, get: get, put: put, drop: drop, lessonDrafts: lessonDrafts,
    fixedNote: function(){ var s = fixed.join(" · "); fixed = []; return s; }};
})();
