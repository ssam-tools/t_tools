/* 쌤 노트 — 출결 구분 한 곳 (v2.146)
   출결 탭·홈 조회·나이스 미리보기·나이스 도우미가 같은 규칙을 씁니다.
   자료 모양 (tt_guide_v1.att[날짜][번호]):
     무단지각 {t:'L'}                 · 지각 {t:'L', k:'sick'|'etc', p}   (p = 마지막 교시, 0 = 조회만)
     인정지각 {t:'L', o:true, p}      · 조퇴 {t:'E', k:'sick'|'etc'|'no', p} (p = 첫 교시, 8 = 종례만)
     병결 {t:'A', k:'sick'}           · 인정결 {t:'A', k:'ok'} · 인정조퇴 {t:'A', k:'early', p}
     미인정지각 {t:'L', k:'no', p}    · 미인정결석 {t:'A', k:'no'} · 기타결석 {t:'A', k:'etc'}   (v2.199 나이스 16구분에 맞춤)
     결과 {t:'X', k:'sick'|'no'|'etc'|'ok', ps:[2,3]}   (ps = 수업에 참여하지 못한 교시들, 떨어져 있어도 됨 — v2.198)
   공통: r(사유) ev(증빙) m(늦은 분) */
(function(){
  "use strict";
  function kind(r){
    if(!r) return "";
    if(r.t === "L") return r.o ? "late" : r.k === "sick" ? "ls" : r.k === "etc" ? "le" : r.k === "no" ? "lun" : "Lu";
    if(r.t === "E") return r.k === "etc" ? "ee" : r.k === "no" ? "eu" : "es";
    if(r.t === "X") return r.k === "etc" ? "xe" : r.k === "no" ? "xu" : r.k === "ok" ? "xo" : "xs";
    return r.k === "ok" || r.k === "early" ? r.k : r.k === "no" ? "ano" : r.k === "etc" ? "aet" : "sick";
  }
  /* 입력 묶음: U 무단지각(지도) · L 지각 · E 조퇴 · X 결과 · A 결석 · R 인정 */
  var GRP = {Lu: "U", ls: "L", le: "L", lun: "L", ano: "A", aet: "A", es: "E", ee: "E", eu: "E", xs: "X", xu: "X", xe: "X", xo: "X", sick: "A", ok: "R", early: "R", late: "R"};
  function group(r){ return GRP[kind(r)] || ""; }
  /* v2.199 나이스와 같은 두 칸: 종류(type) L 지각·E 조퇴·X 결과·A 결석 × 구분(cat) s 질병·u 미인정·e 기타·o 출석인정 (U 지각(교내 지도)는 나이스 밖 지도 기록)
     저장 모양은 그대로 두고 화면 묶음만 바꿈 → 인정결·인정조퇴·인정지각은 각각 결석·조퇴·지각의 '출석인정' */
  var TYPE = {Lu: "U", ls: "L", le: "L", lun: "L", late: "L", es: "E", ee: "E", eu: "E", early: "E", xs: "X", xu: "X", xe: "X", xo: "X", sick: "A", ano: "A", aet: "A", ok: "A"};
  var CAT = {Lu: "", ls: "s", lun: "u", le: "e", late: "o", es: "s", eu: "u", ee: "e", early: "o", xs: "s", xu: "u", xe: "e", xo: "o", sick: "s", ano: "u", aet: "e", ok: "o"};
  var KIND_OF = {L: {s: "ls", u: "lun", e: "le", o: "late"}, E: {s: "es", u: "eu", e: "ee", o: "early"}, X: {s: "xs", u: "xu", e: "xe", o: "xo"}, A: {s: "sick", u: "ano", e: "aet", o: "ok"}};
  var CATS = [["s", "질병"], ["u", "미인정"], ["e", "기타"], ["o", "출석인정"]];
  function type(r){ return TYPE[kind(r)] || ""; }
  function cat(r){ return CAT[kind(r)] || ""; }
  var LABEL = {Lu: "지각(교내 지도)", lun: "미인정지각", ano: "미인정결석", aet: "기타결석", ls: "질병지각", le: "기타지각", es: "질병조퇴", ee: "기타조퇴", eu: "미인정조퇴", xs: "질병결과", xu: "미인정결과", xe: "기타결과", xo: "출석인정결과", sick: "결석", ok: "인정결", early: "인정조퇴", late: "인정지각"};
  var SHORT = {Lu: "교내지각", lun: "미인정지각", ano: "미인정결석", aet: "기타결석", ls: "질병지각", le: "기타지각", es: "질병조퇴", ee: "기타조퇴", eu: "미인정조퇴", xs: "질병결과", xu: "미인정결과", xe: "기타결과", xo: "출석인정결과", sick: "결석", ok: "인정결", early: "인정조퇴", late: "인정지각"};
  /* 나이스 출결 구분 (출결 입력 화면 '출결구분' 목록 이름) */
  var NEIS = {Lu: "미인정지각", lun: "미인정지각", ano: "미인정결석", aet: "기타결석", ls: "질병지각", le: "기타지각", es: "질병조퇴", ee: "기타조퇴", eu: "미인정조퇴", xs: "질병결과", xu: "미인정결과", xe: "기타결과", xo: "출석인정결과", sick: "질병결석", ok: "출석인정결석", early: "출석인정조퇴", late: "출석인정지각"};
  var GNAME = {U: "지각(교내 지도)", L: "지각", E: "조퇴", X: "결과", A: "결석", R: "인정"};
  /* 묶음 안에서 고르는 구분 */
  var SUB = {A: [["sick", "질병결석"], ["no", "미인정결석"], ["etc", "기타결석"]], L: [["sick", "질병지각"], ["no", "미인정지각"], ["etc", "기타지각"]], E: [["sick", "질병조퇴"], ["etc", "기타조퇴"], ["no", "미인정조퇴"]], X: [["sick", "질병결과"], ["no", "미인정결과"], ["etc", "기타결과"], ["ok", "출석인정결과"]], R: [["ok", "인정결"], ["early", "인정조퇴"], ["late", "인정지각"]]};
  var REASON = {
    L: ["병원 진료", "두통·복통", "감기", "생리통", "가정 사정", "기타"],
    E: ["병원 진료", "두통·복통", "보건실 확인", "생리통", "가정 사정", "기타"],
    X: ["보건실 이용", "병원 진료", "두통·복통", "생리통", "상담·면담", "기타"],
    A: ["감기·몸살", "복통·장염", "두통", "병원 진료", "가족 경조사", "체험학습", "가정 사정", "연락 없음"],
    R: ["교외체험학습", "경조사", "법정 감염병", "학교 대표 활동", "천재지변", "기타 인정 사유"]
  };
  var EVID = ["진단서", "진료확인서", "처방전", "학부모 확인서", "체험학습 보고서", "기타 증빙", "증빙 없음"];

  /* 구분 → 기록 (사유·증빙·교시는 이어 받음) */
  function make(k, base){
    var b = base || {}, x;
    if(k === "Lu") x = {t: "L"};
    else if(k === "ls" || k === "le" || k === "lun") x = {t: "L", k: k === "ls" ? "sick" : k === "lun" ? "no" : "etc"};
    else if(k === "late") x = {t: "L", o: true};
    else if(k === "es" || k === "ee" || k === "eu") x = {t: "E", k: k === "es" ? "sick" : k === "ee" ? "etc" : "no"};
    else if(k === "xs" || k === "xu" || k === "xe" || k === "xo") x = {t: "X", k: k === "xs" ? "sick" : k === "xu" ? "no" : k === "xe" ? "etc" : "ok", ps: Array.isArray(b.ps) ? b.ps.slice() : []};
    else x = {t: "A", k: k === "ano" ? "no" : k === "aet" ? "etc" : k};
    if(b.r) x.r = b.r; if(b.ev) x.ev = b.ev; if(b.m && x.t === "L") x.m = b.m;
    if(b.p != null && (x.t === "L" || x.t === "E" || k === "early")) x.p = b.p;
    if(k === "late" && x.p != null && +x.p < 1) x.p = 1;           // 인정지각은 1교시부터 (조회만은 없음)
    if(k === "early" && x.p != null && +x.p > 7) x.p = 7;          // 인정조퇴는 7교시까지 (종례만은 없음)
    return x;
  }

  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function parse(d){ var a = String(d).split("-"); return new Date(+a[0], +a[1] - 1, +a[2]); }
  /* 마지막 교시: 월·수·금 6교시, 화·목 7교시 (출결·결석계와 같음) */
  function lastP(d){ var w = parse(d).getDay(); return w === 2 || w === 4 ? 7 : 6; }
  function starts(){
    var def = ["08:50", "09:45", "10:40", "11:35", "13:30", "14:25", "15:20"];
    try{ var t = TT.timetable.load(); if(t && t.periods && t.periods.length) return t.periods.map(function(p){ return p.t; }); }catch(e){}
    return def;
  }
  function toMin(t){ var a = String(t).split(":"); return (+a[0]) * 60 + (+a[1]); }
  /* 지금 시각으로 교시 미리 고르기 — 지각: 지금 진행 중인 교시(조회 시간이면 0) · 조퇴: 지금 교시(쉬는 시간이면 다음 교시) */
  function guessP(g, d, now){
    now = now || new Date();
    var td = now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate()), L = starts().map(toMin), m = now.getHours() * 60 + now.getMinutes(), lp = lastP(d);
    if(d !== td) return g === "E" ? lp : 0;
    if(g === "L" || g === "U"){ if(m < L[0]) return 0; var p = 0; L.forEach(function(s, i){ if(m >= s) p = i + 1; }); return Math.min(p, lp); }
    for(var i = 0; i < L.length; i++){ if(m < L[i] + 45) return Math.min(i + 1, lp); }
    return 8;
  }
  /* 결과: 지금 진행 중인 교시 하나를 미리 고름 (오늘이 아니거나 수업 시간이 아니면 비워 둠) */
  function guessX(d, now){
    now = now || new Date();
    var td = now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
    if(d !== td) return [];
    var L = starts().map(toMin), m = now.getHours() * 60 + now.getMinutes(), lp = lastP(d);
    for(var i = 0; i < L.length && i < lp; i++){ if(m >= L[i] && m < L[i] + 45) return [i + 1]; }
    return [];
  }
  /* 결과 교시 목록 (1~마지막 교시, 작은 순서, 중복 없음) */
  function xps(r, d){
    var lp = lastP(d), o = [];
    (r && Array.isArray(r.ps) ? r.ps : []).forEach(function(n){ n = +n; if(n >= 1 && n <= lp && o.indexOf(n) < 0) o.push(n); });
    return o.sort(function(a, b){ return a - b; });
  }
  /* 두 기록이 겹칠 때 '수업 시간이 많이 체크된 쪽' 셀 때 쓰는 교시 수 (결석은 하루 전체) */
  function weight(r, d){
    var c = cells(r, d); if(c === "day") return 99; return c.filter(function(x){ return typeof x === "number"; }).length;
  }
  /* 나이스에 들어갈 칸: "day"(하루 전체) 또는 ["hr"(조회), 1…7, "end"(종례)] */
  function cells(r, d){
    var k = kind(r), lp = lastP(d), out = [], i;
    if(!k) return [];
    if(r.t === "X") return xps(r, d);
    if(k === "sick" || k === "ok" || k === "ano" || k === "aet") return "day";
    if(k === "Lu" || k === "ls" || k === "le" || k === "lun" || k === "late"){ var p = r.p == null ? (k === "late" ? 1 : 0) : +r.p; out.push("hr"); for(i = 1; i <= Math.min(p, lp); i++) out.push(i); return out; }
    var f = r.p == null ? lp : +r.p; for(i = f; i <= lp; i++) out.push(i); out.push("end"); return out;
  }
  function cellText(r, d){
    if(r && r.t === "X"){ var xs = xps(r, d); return xs.length ? xs.join("·") + "교시" : "교시 고르기"; }
    var c = cells(r, d); if(c === "day") return "하루"; if(!c.length) return "";
    var n = c.filter(function(x){ return typeof x === "number"; });
    var g = group(r);
    if(g === "E" || kind(r) === "early") return n.length ? n[0] + "교시~종례" : "종례";
    return n.length ? "조회~" + n[n.length - 1] + "교시" : "조회";
  }
  /* 무단지각만 (지도·연속·주간 표시 기준) */
  function isUnexcused(r){ return !!r && r.t === "L" && !r.o && !r.k; }

  window.TT_ATT = {kind: kind, group: group, LABEL: LABEL, SHORT: SHORT, NEIS: NEIS, GNAME: GNAME, SUB: SUB, REASON: REASON, EVID: EVID,
    make: make, lastP: lastP, guessP: guessP, type: type, cat: cat, TYPE: TYPE, CAT: CAT, CATS: CATS, KIND_OF: KIND_OF, guessX: guessX, xps: xps, weight: weight, cells: cells, cellText: cellText, isUnexcused: isUnexcused, starts: starts};
})();
