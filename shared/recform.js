/* 🗳️ 생기부 도우미 · 구글 설문 자동 반영 (PLAN_기록가져오기 8·9단계, v2.189.0)
   ① 쌤 노트에서 설문 만들기(학교 업무판이 구글 설문을 만들고 학생용 QR을 보여 줌)
   ② 선생님이 만든 응답 시트를 한 번 연결
   → 생기부 도우미를 열 때마다 업무판이 '지난번 뒤에 들어온 응답만' 가져와 자기평가 근거로 바로 넣습니다.
   - 업무판으로 보내는 것: 공용 비밀번호·설문 id·관리 열쇠·마지막으로 가져온 시각뿐. 학생 자료는 보내지 않습니다.
   - 업무판이 돌려주는 것: 타임스탬프·학번(번호)·문항 글. 이름·이메일 열은 업무판이 빼고 보냅니다.
   - 관리 열쇠는 이 기기(tt_recform_v1, 보관함으로 내 기기끼리만 이어짐)에만. 다른 선생님은 내 설문 응답을 읽지 못합니다.
   - 명렬표에 없는 번호·이름이 다른 줄은 넣지 않고 '확인' 칩으로 남깁니다. 같은 학생이 다시 내면 확인 전 앞 응답을 새 응답으로 바꿉니다.
   부르는 법: TTRecForm.sync({cls}) → Promise<{n, chk, res, err}> · TTRecForm.mount(host, ctx) (가져오기 창 안) · TTRecForm.box() (가져오기 창 세 번째 칸) */
(function(){
  "use strict";
  var KEY = "tt_recform_v1", GAP = 2 * 60 * 1000;
  var PRESET = {
    subj: ["수업 활동 돌아보기", [["이번 학기 가장 기억에 남는 수업 활동은 무엇인가요?", "예: 이차함수 그래프 모둠 탐구", 0], ["그 활동에서 내가 실제로 한 일은 무엇인가요? (풀이, 발표, 만든 것)", "예: 그래프 4개를 직접 그려 꼭짓점이 움직이는 규칙을 표로 정리하고 발표함", 1], ["어려웠던 점은 무엇이고 어떻게 해결했나요?", "", 1], ["새로 알게 된 점이나 더 탐구하고 싶은 것은?", "", 1]]],
    beh: ["우리 반 생활 돌아보기", [["이번 학기 우리 반에서 가장 기억에 남는 일은 무엇인가요?", "예: 체육대회 반 티 만들기", 0], ["그때 내가 실제로 한 일(맡은 일, 도운 일)은 무엇인가요?", "예: 디자인 시안 3개를 만들어 반 투표를 진행함", 1], ["어려웠던 점은 무엇이고 어떻게 해결했나요?", "", 1], ["새로 알게 된 나의 모습이나 달라진 점은?", "", 1]]],
    auto: ["학급·자치 활동 돌아보기", [["가장 기억에 남는 학급·자치 활동은 무엇인가요?", "예: 학급회의 청소 구역 개선안", 0], ["그 활동에서 내가 실제로 한 일은 무엇인가요?", "예: 구역별 시간을 재어 표로 만들고 회의에서 제안함", 1], ["어려웠던 점은 무엇이고 어떻게 해결했나요?", "", 1], ["새로 알게 된 점이나 다음에 해 보고 싶은 것은?", "", 1]]],
    club: ["동아리 활동 돌아보기", [["동아리에서 가장 기억에 남는 활동은 무엇인가요?", "예: 수학 퍼즐 부스 운영", 0], ["그 활동에서 내가 실제로 한 일은 무엇인가요?", "예: 퍼즐 5개를 직접 만들고 부스에서 친구들에게 풀이를 설명함", 1], ["어려웠던 점은 무엇이고 어떻게 해결했나요?", "", 1], ["새로 알게 된 점이나 더 탐구하고 싶은 것은?", "", 1]]],
    career: ["진로 활동 돌아보기", [["가장 기억에 남는 진로 활동은 무엇인가요?", "예: 직업인 인터뷰", 0], ["그 활동에서 내가 실제로 한 일(조사, 체험, 발표)은 무엇인가요?", "예: 질문 10개를 준비해 인터뷰하고 보고서로 정리함", 1], ["어려웠던 점은 무엇이고 어떻게 해결했나요?", "", 1], ["새로 알게 된 점이나 더 알아보고 싶은 진로는?", "", 1]]],
    etc: ["활동 돌아보기", [["가장 기억에 남는 활동은 무엇인가요?", "", 0], ["그 활동에서 내가 실제로 한 일은 무엇인가요?", "", 1], ["어려웠던 점은 무엇이고 어떻게 해결했나요?", "", 1], ["새로 알게 된 점이나 더 해 보고 싶은 것은?", "", 1]]]
  };
  var DAYS = [[7, "1주"], [14, "2주"], [0, "닫을 때까지"]];

  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function store(){ var o = TT.store.get(KEY, null); if(!o || !Array.isArray(o.list)) o = {v: 1, list: []}; return o; }
  function save(o){ TT.store.set(KEY, o); }
  function list(){ return store().list; }
  function put(sv){ var o = store(); o.list = o.list.filter(function(x){ return x.id !== sv.id; }); o.list.push(sv); save(o); }
  function patch(id, p){ var o = store(); o.list.forEach(function(x){ if(x.id === id) Object.assign(x, p); }); save(o); }
  function drop(id){ var o = store(); o.list = o.list.filter(function(x){ return x.id !== id; }); save(o); }
  function demo(){ return !!(window.TT_DEMO && window.TT_DEMO.on); }
  function board(){ var b = TT.store.get("tt_board_v1", null) || {}; return b.url && b.pw ? b : null; }
  function ready(){ return demo() || !!board(); }
  function hm(ms){ var d = new Date(ms); return (d.getMonth() + 1) + "/" + d.getDate() + " " + d.getHours() + ":" + ("0" + d.getMinutes()).slice(-2); }

  /* 업무판에 묻기 (견본 모드는 지어낸 응답) */
  function post(o){
    if(demo()) return Promise.resolve(fake(o));
    var B = board(); if(!B) return Promise.reject(new Error("NOBOARD"));
    return fetch(B.url, {method: "POST", redirect: "follow", credentials: "omit", cache: "no-store", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify(Object.assign({pw: B.pw, action: "rf"}, o))})
      .then(function(r){ return r.text(); }).then(function(t){ var j; try{ j = JSON.parse(t); }catch(e){ throw new Error("NO_DOPOST"); } if(!j || !j.ok) throw new Error((j && j.error) || "오류"); return j; });
  }
  function err(e){
    var m = String(e && e.message || e);
    if(m === "NOBOARD") return "학교 업무판이 이 기기에 연결돼 있지 않아요 (설정 → 학교 업무판 연결).";
    if(m.indexOf("AUTH") >= 0) return "업무판 비밀번호가 바뀌었어요 (설정 → 학교 업무판 연결).";
    if(/지원하지 않는 요청|알 수 없는 요청|rfRoute_|is not defined|NO_DOPOST/.test(m) && !/설문 요청/.test(m)) return "학교 업무판에 설문 기능이 아직 없어요. 업무판 담당 선생님께 'RecForm' 붙이기와 새 버전 배포를 부탁해 주세요.";
    if(/^NOACCESS/.test(m)) return "업무판이 이 시트를 열 수 없어요.";
    if(/Failed to fetch|NetworkError|Load failed/i.test(m)) return "인터넷 연결을 확인해 주세요.";
    return m;
  }
  function admTok(){ try{ var s = JSON.parse(sessionStorage.getItem("ttadm_s") || "null"); return s && s.exp > Date.now() ? s.tok : ""; }catch(e){ return ""; } }

  /* ── 새 응답 가져와 근거로 넣기 ── */
  var busy = null, lastAt = 0;
  function toRows(r){ return [r.head].concat(r.rows || []); }
  /* 쌤 노트가 만든 설문은 문항 글을 고쳐 써도 자리로 맞춤: 학번 · 기억에 남는 활동 · 한 일 · 어려웠던 점 · 새로 알게 된 점 */
  function fixCols(P, sv){
    if(!sv || sv.kind !== "made") return P;
    var C = P.cols; C.ts = 0; C.date = 0; if(sv.hak){ C.hak = 1; C.no = null; } else { C.no = 1; C.hak = null; }
    C.act = 2; C.text = 3; C.more = [4, 5].filter(function(i){ return i < P.names.length; }); C.name = null; C.area = null; C.src = null; C.score = null; P.kind = "survey";
    return P;
  }
  function planFor(sv, rows, curCls){
    var T = TTRecImp._t, N = TT.notes, P = fixCols(T.parse(rows), sv);
    var classes = TT.roster.classes(), cls = classes.filter(function(c){ return c.id === sv.cls; })[0] || curCls || null;
    var t = new Date(), today = t.getFullYear() + "-" + ("0" + (t.getMonth() + 1)).slice(-2) + "-" + ("0" + t.getDate()).slice(-2);
    return T.plan(P, {cls: cls, classes: classes, area: sv.area || "subj", src: "학생 설문", today: today, key: N.key, have: function(k){ return N.list(k); }});
  }
  function syncOne(sv, curCls){
    return post({op: "pull", id: sv.id, key: sv.key, since: sv.since || 0}).then(function(r){
      var p = {n: r.n, open: r.open, at: Date.now()};
      if(!r.rows || !r.rows.length){ patch(sv.id, p); return {items: [], chk: 0}; }
      var R = planFor(sv, toRows(r), curCls), chk = R.items.filter(function(it){ return it.st === "bad" || it.st === "check"; }).length;
      p.since = r.last || sv.since; p.chk = (sv.chk || 0) + chk; patch(sv.id, p);
      return {items: R.items.filter(function(it){ return it.on && it.st === "ok"; }).map(function(it){ it.rf = sv.id; return it; }), chk: chk};
    });
  }
  function sync(opt){
    opt = opt || {};
    if(TT.classroom || !ready() || !list().length || !window.TTRecImp) return Promise.resolve({n: 0, chk: 0});
    if(busy) return busy;
    if(!opt.force && Date.now() - lastAt < GAP) return Promise.resolve({n: 0, chk: pending()});
    lastAt = Date.now();
    var all = [], errs = [];
    busy = list().reduce(function(pr, sv){ return pr.then(function(){ return syncOne(sv, opt.cls).then(function(x){ all = all.concat(x.items); }, function(e){ errs.push(sv.title + ": " + err(e)); }); }); }, Promise.resolve()).then(function(){
      busy = null;
      var res = null, removed = [];
      if(all.length){
        /* 같은 학생이 다시 냈으면: 확인 전 앞 응답은 새 응답으로 바꿈 */
        var N = TT.notes, d = N.load(), want = {};
        all.forEach(function(it){ want[it.rf + "|" + it.k] = 1; });
        d.recs = d.recs.filter(function(x){ if(x.rf && !x.chk && want[x.rf + "|" + x.k]){ removed.push(x); return false; } return true; });
        if(removed.length) N.save(d);
        res = TTRecImp._t.commit(all, {kind: "form", cls: opt.cls ? opt.cls.name : ""});
        if(res) res.removed = removed;
      }
      return {n: res ? res.n : 0, res: res, chk: pending(), err: errs.join(" · ")};
    });
    return busy;
  }
  function undo(res){
    var n = TTRecImp.undo(res.imp);
    if(res.removed && res.removed.length){ var N = TT.notes, d = N.load(); d.recs = d.recs.concat(res.removed); N.save(d); try{ window.dispatchEvent(new Event("tt-notes-change")); }catch(e){} }
    return n;
  }
  function pending(){ return list().reduce(function(a, x){ return a + (x.chk || 0); }, 0); }
  /* 확인할 응답 보기: 처음부터 다시 받아 미리보기 창으로 (이미 넣은 것은 '이미 있음'으로 흐리게) */
  function review(id){
    var sv = list().filter(function(x){ return x.id === id; })[0]; if(!sv) return Promise.reject(new Error("그 설문을 찾지 못했어요"));
    return post({op: "pull", id: sv.id, key: sv.key, since: 0}).then(function(r){ patch(sv.id, {chk: 0}); return {rows: toRows(r), sv: sv}; });
  }

  /* ── 가져오기 창 세 번째 칸 · 아래 한 줄 ── */
  function box(){
    return '<div class="rcmBox rcfBox"><span class="ic"><i class=tti data-ic=ballot></i></span><b>구글 설문</b><small>학생 응답이 저절로 쌓여요</small>'
      + '<span class="rcfTwo"><button type="button" class="btn primary" data-rcf="make"><i class=tti data-ic=sparkle></i>설문 만들기</button><button type="button" class="btn" data-rcf="link"><i class=tti data-ic=link></i>시트 연결</button></span>'
      + '<label class="rcfFileL">응답 파일로 넣기<input type="file" class="rcmFile" data-f accept=".xlsx,.csv"></label></div>';
  }
  function line(){
    var L = list(); if(!L.length) return "";
    var n = L.reduce(function(a, x){ return a + (x.n || 0); }, 0), c = pending();
    return '<div class="rcfLine"><span><i class=tti data-ic=ballot></i>연결된 설문 <b>' + L.length + "</b>개 · 응답 <b>" + n + "</b>" + (c ? ' · <b class="rcfWarn">확인 ' + c + "</b>" : "") + '</span><button type="button" class="btn" data-rcf="list">관리</button></div>';
  }

  /* ── 창 안 화면: make · qr · link · list ── */
  function mount(host, ctx){
    var S = ctx.state = ctx.state || {mode: ctx.mode || "list"};
    if(!S.draft){ var a = PRESET[ctx.area] ? ctx.area : "subj"; S.draft = {area: a, title: PRESET[a][0], qs: PRESET[a][1].map(function(q){ return q[0]; }), hak: true, days: 14}; }
    function go(m){ S.mode = m; S.err = ""; S.need = ""; draw(); }
    function draw(){
      var h = ready() ? "" : '<p class="err" role="alert">' + esc(err(new Error("NOBOARD"))) + "</p>";
      h += S.mode === "make" ? make() : S.mode === "qr" ? qr() : S.mode === "link" ? link() : lst();
      host.innerHTML = h; wire();
    }
    function areaChips(cur){ return '<div class="rcfChips" role="group" aria-label="영역">' + TT.notes.AREAS.map(function(a){ return '<button type="button" class="btn" data-ar="' + a[0] + '" aria-pressed="' + (a[0] === cur) + '">' + esc(a[1]) + "</button>"; }).join("") + "</div>"; }
    function make(){
      var D = S.draft;
      return '<div class="rcfHead"><button type="button" class="btn" data-rcf="back">← 돌아가기</button><b><i class=tti data-ic=sparkle></i>설문 만들기</b><span class="muted">학교 업무판이 구글 설문을 만들어요</span></div>'
        + '<div class="rcfMk"><div class="rcfL">'
        + '<label class="rcfF"><span>영역</span>' + areaChips(D.area) + "</label>"
        + '<label class="rcfF"><span>제목</span><input id="rcfT" maxlength="60" value="' + esc(D.title) + '" aria-label="설문 제목"></label>'
        + '<div class="rcfF"><span>학생 칸</span><div class="rcfChips"><button type="button" class="btn" data-hak="1" aria-pressed="' + D.hak + '">학번 (여러 반)</button><button type="button" class="btn" data-hak="0" aria-pressed="' + !D.hak + '">번호 (' + esc(ctx.cls ? ctx.cls.name : "이 반") + "만)</button></div></div>"
        + '<div class="rcfF"><span>받는 기간</span><div class="rcfChips">' + DAYS.map(function(x){ return '<button type="button" class="btn" data-days="' + x[0] + '" aria-pressed="' + (D.days === x[0]) + '">' + x[1] + "</button>"; }).join("") + "</div></div>"
        + '</div><div class="rcfR"><span class="rcfQh">문항 <small class="muted">' + (D.hak ? "학번" : "번호") + " + 4문항 · 고쳐 써도 돼요</small></span>"
        + D.qs.map(function(q, i){ return '<input class="rcfQ" data-q="' + i + '" maxlength="80" value="' + esc(q) + '" aria-label="' + (i + 1) + '번 문항">'; }).join("") + "</div></div>"
        + (S.err ? '<p class="err" role="alert">' + esc(S.err) + "</p>" : "")
        + '<div class="rcfGo"><span class="muted"><i class=tti data-ic=lock></i>이름·이메일은 받지 않아요 · 설문은 학교 업무판 계정 드라이브에 만들어져요</span><button type="button" class="btn primary" data-rcf="mk"' + (S.busy ? " disabled" : "") + ">" + (S.busy ? "만드는 중…" : "만들고 QR 띄우기") + "</button></div>";
    }
    function qr(){
      var sv = list().filter(function(x){ return x.id === S.cur; })[0]; if(!sv){ S.mode = "list"; return lst(); }
      var svg = ""; try{ svg = window.TTQR ? TTQR.svg(sv.url, {size: 220}) : ""; }catch(e){}
      return '<div class="rcfHead"><button type="button" class="btn" data-rcf="list">← 설문 목록</button><b>' + esc(sv.title) + '</b><span class="muted">' + esc(TT.notes.area(sv.area)) + "</span></div>"
        + '<div class="rcfQr"><div class="rcfQi' + (S.big ? " big" : "") + '" data-rcf="big" title="눌러서 크게·작게">' + svg + '</div><div class="rcfQt">'
        + '<p class="rcfUrl">' + esc(String(sv.url || "").replace(/^https:\/\//, "")) + "</p>"
        + '<div class="row"><button type="button" class="btn primary" data-rcf="copy">주소 복사</button><button type="button" class="btn" data-rcf="big">' + (S.big ? "작게" : "크게 보기") + "</button></div>"
        + '<ol class="rcfSteps"><li>학생이 QR을 찍어 ' + (sv.hak ? "학번" : "번호") + "과 4문항을 내요.</li><li>생기부 도우미를 열 때마다 새 응답이 <b><i class=tti data-ic=hand></i>자기평가</b>로 저절로 들어와요.</li><li>수업에서 본 것과 맞으면 근거 목록에서 <b><i class=tti data-ic=check></i>확인함</b> → 초안·준비 신호등에 쓰여요.</li></ol>"
        + '<p class="muted">' + (sv.until ? hm(sv.until) + "에 저절로 마감" : "마감할 때까지 받아요") + " · 응답 " + (sv.n || 0) + "건</p></div></div>";
    }
    function link(){
      return '<div class="rcfHead"><button type="button" class="btn" data-rcf="back">← 돌아가기</button><b><i class=tti data-ic=link></i>응답 시트 연결</b><span class="muted">이미 만든 구글 설문을 한 번만 연결해요</span></div>'
        + '<label class="rcfF"><span>응답 시트 주소</span><input id="rcfU" inputmode="url" placeholder="https://docs.google.com/spreadsheets/d/…" value="' + esc(S.url || "") + '" aria-label="응답 시트 주소"></label>'
        + '<div class="rcfF"><span>영역</span>' + areaChips(S.draft.area) + "</div>"
        + (S.need === "admin" ? '<label class="rcfF"><span>관리자 비밀번호</span><input id="rcfA" type="password" autocomplete="off" aria-label="업무판 관리자 비밀번호"><small class="muted">업무판 계정이 가진 시트라서 관리자 확인이 한 번 필요해요</small></label>' : "")
        + (S.need === "share" ? '<div class="rcfShare"><b>응답 시트를 업무판 계정과 공유해 주세요</b><p>응답 시트 오른쪽 위 <b>[공유]</b> → 아래 주소를 <b>뷰어</b>로 넣고 [보내기] → 다시 [연결하기].</p>' + (S.mail ? '<p class="rcfMail"><code>' + esc(S.mail) + '</code><button type="button" class="btn" data-rcf="mail">주소 복사</button></p>' : "") + "</div>"
          : '<p class="muted rcfTip">응답 시트는 구글 설문 [응답] 탭 → 초록 시트 아이콘으로 열 수 있어요. 업무판이 <b>보기</b>로 열 수 있어야 해요. 이름·이메일 열은 가져오지 않아요.</p>')
        + (S.err ? '<p class="err" role="alert">' + esc(S.err) + "</p>" : "")
        + '<div class="rcfGo"><span class="muted">' + (S.draft.area ? "번호만 있는 설문은 " + esc(ctx.cls ? ctx.cls.name : "지금 반") + "으로 넣어요" : "") + '</span><button type="button" class="btn primary" data-rcf="ln"' + (S.busy ? " disabled" : "") + ">" + (S.busy ? "확인하는 중…" : "연결하기") + "</button></div>";
    }
    function lst(){
      var L = list().slice().reverse();
      var h = '<div class="rcfHead"><button type="button" class="btn" data-rcf="back">← 돌아가기</button><b><i class=tti data-ic=ballot></i>연결된 설문</b><span class="sp"></span><button type="button" class="btn" data-rcf="now"' + (S.busy ? " disabled" : "") + ">" + (S.busy ? "가져오는 중…" : "↻ 지금 새 응답 가져오기") + "</button></div>";
      if(!L.length) return h + '<div class="rcfEmpty">아직 연결된 설문이 없어요.<div class="row"><button type="button" class="btn primary" data-rcf="make"><i class=tti data-ic=sparkle></i>설문 만들기</button><button type="button" class="btn" data-rcf="link"><i class=tti data-ic=link></i>시트 연결</button></div></div>';
      var per = 5, pages = Math.ceil(L.length / per); S.pg = Math.min(S.pg || 0, pages - 1);
      h += '<ul class="rcfList">' + L.slice(S.pg * per, S.pg * per + per).map(function(sv){
        var st = sv.kind === "link" ? "🔗 연결한 시트" : sv.open === false ? "🔴 마감" : "🟢 받는 중";
        return '<li><div class="rcfT"><b>' + esc(sv.title) + '</b><small class="muted">' + esc(TT.notes.area(sv.area)) + " · " + st + " · 응답 " + (sv.n || 0) + (sv.at ? " · " + hm(sv.at) + " 확인" : "") + "</small></div>"
          + (sv.chk ? '<button type="button" class="btn rcfChk" data-rv="' + esc(sv.id) + '">확인 ' + sv.chk + "</button>" : "")
          + (sv.kind === "made" ? '<button type="button" class="btn" data-qr="' + esc(sv.id) + '">QR</button><button type="button" class="btn" data-cl="' + esc(sv.id) + '">' + (sv.open === false ? "다시 열기" : "마감") + "</button>" : "")
          + '<button type="button" class="btn" data-del="' + esc(sv.id) + '"' + (S.sure === sv.id ? ' data-sure="1"' : "") + ">" + (S.sure === sv.id ? (sv.kind === "made" ? "정말 지우기" : "정말 끊기") : (sv.kind === "made" ? "지우기" : "연결 끊기")) + "</button></li>";
      }).join("") + "</ul>";
      if(pages > 1) h += '<div class="rcmPg"><button type="button" class="btn" data-rpg="-1"' + (S.pg ? "" : " disabled") + ">◀</button><span>" + (S.pg + 1) + " / " + pages + '</span><button type="button" class="btn" data-rpg="1"' + (S.pg < pages - 1 ? "" : " disabled") + ">▶</button></div>";
      h += (S.err ? '<p class="err" role="alert">' + esc(S.err) + "</p>" : "") + '<p class="muted rcfTip">지우기: 만든 설문과 응답을 업무판 드라이브 휴지통으로 보내요(이미 넣은 근거는 그대로). 연결 끊기: 선생님 시트는 그대로 두고 연결만 끊어요.</p>';
      return h;
    }
    function wire(){
      var t = host.querySelector("#rcfT"); if(t) t.oninput = function(){ S.draft.title = t.value; };
      host.querySelectorAll("[data-q]").forEach(function(i){ i.oninput = function(){ S.draft.qs[+i.dataset.q] = i.value; }; });
      var u = host.querySelector("#rcfU"); if(u) u.oninput = function(){ S.url = u.value; };
    }
    function copy(t){ try{ navigator.clipboard.writeText(t).then(function(){ TT.ui.toast("복사했어요"); }, function(){ TT.ui.toast(t); }); }catch(e){ TT.ui.toast(t); } }
    function mk(){
      var D = S.draft, title = String(D.title || "").trim(), base = PRESET[D.area][1];
      if(!title){ S.err = "제목을 적어 주세요."; draw(); return; }
      var qs = D.qs.map(function(q, i){ return {t: String(q || "").trim(), h: base[i][1], long: !!base[i][2]}; });
      if(qs.some(function(q){ return !q.t; })){ S.err = "빈 문항이 있어요."; draw(); return; }
      S.busy = 1; S.err = ""; draw();
      post({op: "new", title: title, qs: qs, hak: D.hak, until: D.days ? Date.now() + D.days * 864e5 : 0}).then(function(r){
        put({id: r.id, key: r.key, kind: "made", title: r.title || title, area: D.area, cls: ctx.cls ? ctx.cls.id : "", hak: D.hak, url: r.url, since: 0, n: 0, chk: 0, until: D.days ? Date.now() + D.days * 864e5 : 0, open: true, made: Date.now()});
        S.busy = 0; S.cur = r.id; S.mode = "qr"; draw(); if(ctx.onChange) ctx.onChange();
      }).catch(function(e){ S.busy = 0; S.err = err(e); draw(); });
    }
    function ln(){
      var a = host.querySelector("#rcfA"), url = String(S.url || "").trim();
      if(!/docs\.google\.com\/spreadsheets\/d\//.test(url)){ S.err = "응답 시트 주소(docs.google.com/spreadsheets/d/…)를 붙여 넣어 주세요."; draw(); return; }
      var o = {op: "link", url: url}; if(a && a.value) o.admin = a.value; else if(admTok()) o.tok = admTok();
      S.busy = 1; S.err = ""; draw();
      post(o).then(function(r){
        put({id: r.id, key: r.key, kind: "link", title: r.title, area: S.draft.area, cls: ctx.cls ? ctx.cls.id : "", since: 0, n: r.n || 0, chk: 0, open: true, made: Date.now()});
        S.busy = 0; S.need = ""; S.url = ""; S.mode = "list"; draw(); if(ctx.onChange) ctx.onChange();
        TT.ui.toast("연결했어요. 응답 " + (r.n || 0) + "건을 지금 가져올게요.");
        if(ctx.onSync) ctx.onSync();
      }).catch(function(e){
        S.busy = 0; var m = String(e && e.message || e);
        if(m === "NEEDADMIN"){ S.need = "admin"; S.err = admTok() ? "" : "업무판 계정이 가진 시트예요. 관리자 비밀번호를 넣고 다시 [연결하기]를 눌러 주세요."; }
        else if(/^NOACCESS/.test(m)){ S.need = "share"; S.mail = m.slice(9); S.err = ""; }
        else S.err = err(e);
        draw();
      });
    }
    host.addEventListener("click", function(e){
      var b = e.target.closest("button,[data-rcf]"); if(!b || !host.contains(b)) return;
      var D = S.draft, k = b.dataset.rcf;
      if(b.dataset.ar){ D.area = b.dataset.ar; var p = PRESET[D.area] || PRESET.etc; if(S.mode === "make"){ D.title = p[0]; D.qs = p[1].map(function(q){ return q[0]; }); } draw(); return; }
      if(b.dataset.hak){ D.hak = b.dataset.hak === "1"; draw(); return; }
      if(b.dataset.days){ D.days = +b.dataset.days; draw(); return; }
      if(b.dataset.rpg){ S.pg = (S.pg || 0) + +b.dataset.rpg; draw(); return; }
      if(b.dataset.qr){ S.cur = b.dataset.qr; S.big = false; go("qr"); return; }
      if(b.dataset.rv){ var id = b.dataset.rv; b.disabled = true; review(id).then(function(x){ if(ctx.onChange) ctx.onChange(); ctx.loadRows(x.rows, "설문 · " + x.sv.title, x.sv); }).catch(function(er){ S.err = err(er); draw(); }); return; }
      if(b.dataset.cl){ var sv = list().filter(function(x){ return x.id === b.dataset.cl; })[0]; if(!sv) return; var close = sv.open !== false;
        post({op: "set", id: sv.id, key: sv.key, close: close}).then(function(){ patch(sv.id, {open: !close, until: close ? sv.until : 0}); TT.ui.toast(close ? "마감했어요. 더는 응답을 받지 않아요." : "다시 열었어요."); draw(); }).catch(function(er){ S.err = err(er); draw(); }); return; }
      if(b.dataset.del){ var id2 = b.dataset.del; if(S.sure !== id2){ S.sure = id2; draw(); return; } S.sure = "";
        var sv2 = list().filter(function(x){ return x.id === id2; })[0]; if(!sv2) return;
        post({op: "set", id: sv2.id, key: sv2.key, del: true}).then(function(){ drop(id2); TT.ui.toast(sv2.kind === "made" ? "설문과 응답을 업무판 드라이브 휴지통으로 보냈어요. 넣은 근거는 그대로예요." : "연결을 끊었어요. 선생님 시트는 그대로예요."); draw(); if(ctx.onChange) ctx.onChange(); })
          .catch(function(er){ if(/찾지 못했어요/.test(String(er && er.message))){ drop(id2); draw(); if(ctx.onChange) ctx.onChange(); return; } S.err = err(er); draw(); }); return; }
      if(k === "back"){ if(ctx.back) ctx.back(); return; }
      if(k === "make" || k === "link" || k === "list"){ if(k === "make"){ var a0 = PRESET[ctx.area] ? ctx.area : D.area; D.area = a0; D.title = PRESET[a0][0]; D.qs = PRESET[a0][1].map(function(q){ return q[0]; }); } go(k); return; }
      if(k === "mk"){ mk(); return; }
      if(k === "ln"){ ln(); return; }
      if(k === "big"){ S.big = !S.big; draw(); return; }
      if(k === "copy"){ var s = list().filter(function(x){ return x.id === S.cur; })[0]; if(s) copy(s.url); return; }
      if(k === "mail"){ copy(S.mail || ""); return; }
      if(k === "now"){ S.busy = 1; draw(); (ctx.onSync ? ctx.onSync(true) : sync({force: true, cls: ctx.cls})).then(function(){ S.busy = 0; draw(); }, function(){ S.busy = 0; draw(); }); return; }
    });
    draw();
  }

  /* ── 견본 모드: 지어낸 학번·응답 (서버로 아무것도 보내지 않음) ── */
  var FAKE = {}, FAKE0 = Date.now() - 3600e3;
  function fake(o){
    if(o.op === "new"){ var id = "demo" + Math.random().toString(36).slice(2, 8); FAKE[id] = {made: Date.now(), hak: o.hak, qs: o.qs}; return {id: id, key: "k", url: "https://forms.gle/DEMOxSsamNote", title: o.title}; }
    if(o.op === "link") return {id: "demol" + Math.random().toString(36).slice(2, 7), key: "k", title: "수학 활동 돌아보기", n: 4};
    if(o.op === "set") return {};
    var c = (TT.roster.classes() || [])[0], S0 = c ? c.students.slice(0, 4) : [], base = FAKE0;
    var acts = [["이차함수 그래프 모둠 탐구", "그래프 4개를 직접 그려 꼭짓점이 움직이는 규칙을 표로 정리하고 발표함", "a가 음수일 때 헷갈려 친구와 값을 바꿔 가며 그려 봄"], ["피타고라스 정리 증명 퍼즐", "조각을 옮겨 넓이가 같음을 보이고 모둠에 설명함", "조각 하나가 남아 다시 재어 보고 고침"], ["통계 신문 만들기", "반 친구 30명의 통학 시간을 모아 상자그림으로 나타냄", "이상값 처리를 몰라 교과서를 다시 찾아봄"], ["원주각 탐구", "지오지브라로 원주각을 재어 규칙을 찾고 정리함", "점을 옮길 때 값이 흔들려 소수 둘째 자리까지 맞춤"]];
    var rows = S0.map(function(s, i){ var t = new Date(base + i * 60e3), ts = t.getFullYear() + "-" + ("0" + (t.getMonth() + 1)).slice(-2) + "-" + ("0" + t.getDate()).slice(-2) + " " + t.getHours() + ":" + ("0" + t.getMinutes()).slice(-2) + ":00"; return [ts, String(c.grade * 10000 + c.cls * 100 + +s.no), acts[i % 4][0], acts[i % 4][1], acts[i % 4][2], "더 알아보고 싶음"]; });
    if(c) rows.push([rows.length ? rows[0][0].replace(/:00$/, ":30") : "", "39999", "모둠 탐구", "발표를 맡음", "", ""]);   // 명렬표에 없는 학번 → 확인 칩
    var last = base + 10 * 60e3, since = +o.since || 0;
    return {head: ["타임스탬프", "학번", "가장 기억에 남는 수업 활동은?", "그 활동에서 내가 실제로 한 일은?", "어려웠던 점은 무엇이고 어떻게 해결했나요?", "새로 알게 된 점은?"], rows: since >= last - 1 ? [] : rows, last: last, n: rows.length, open: true};
  }

  window.TTRecForm = {sync: sync, undo: undo, pending: pending, list: list, box: box, line: line, mount: mount, ready: ready, review: review, PRESET: PRESET, _t: {planFor: planFor, fixCols: fixCols, fake: fake, err: err}};
})();
