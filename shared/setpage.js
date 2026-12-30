/* 쌤 노트 v2.152 · 설정 한 화면 (TT_SETPAGE) — PLAN_설정다시짜기
   설정 메뉴를 "메뉴 → 창 → 줄 → 창"으로 여러 번 누르던 것을, 한 화면에서 바로 바꾸게 한다(PC·태블릿, 휴대폰은 따로).
   · 칩·스위치는 누르면 바로 적용(+4초 되돌리기), 글 입력칸은 칸을 벗어나거나 Enter 하면 저장.
   · 파일 고르기·연결 확인처럼 꼭 필요한 일만 지금 쓰던 창을 그대로 연다(index.html ⋯ 메뉴의 단추를 눌러 줌).
   · 새 저장 없음: 지금 쓰는 곳(snlook_v1 · tt_school_v1 · tt_auto_v1 · tt_joy_v1 · tt_ui_v1 · sb_home_view · sb_full_hide …)을 읽고 쓴다.
   · 그리는 곳: shared/sbhome.js 가 설정 메뉴일 때 html() 을 쓰고 bind() 로 이벤트를 붙인다. 스타일은 v2.css 맨 아래 .stp */
(function(){
  "use strict";
  if(window.TT_SETPAGE) return;
  var R = document.documentElement, host = null;
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function ic(n, s){ return window.TT_SBART && TT_SBART.icon ? TT_SBART.icon(n, s || 16) : ""; }
  function phone(){ return typeof ttIsPhone === "function" && ttIsPhone(); }
  function on(){ return !TT.classroom && !phone() && R.getAttribute("data-ui") === "ssambi" && /^#settings$/.test(location.hash || ""); }
  function ls(k, d){ try{ var v = localStorage.getItem(k); return v == null ? d : v; }catch(e){ return d; } }
  function T(v){ return '<span class="tg' + (v ? " on" : "") + '" aria-hidden="true"></span>'; }
  function undo(msg, fn){ if(TT.ui && TT.ui.toast) TT.ui.toast(msg, fn, "되돌리기", 4000); }
  function fire(id){ var b = document.getElementById(id); if(b) b.click(); else if(TT.ui) TT.ui.toast("잠시 뒤 다시 눌러 주세요"); }
  function repaint(){ if(window.TT_SBHOME) TT_SBHOME.render(); }


  /* ── 준비 점검 띠 ── */
  function strip(){
    var C = window.TT_SBSIDE && TT_SBSIDE.checks ? TT_SBSIDE.checks() : [], n = C.filter(function(c){ return c.ok; }).length, all = C.length && n === C.length;
    var bd = TT.backup && TT.backup.daysSince ? TT.backup.daysSince() : null, has = TT.backup && TT.backup.hasData ? TT.backup.hasData() : false, warn = has && (bd == null || bd >= 14);
    var need = C.filter(function(c){ return !c.ok; }), ok = C.filter(function(c){ return c.ok; });
    var h = '<section class="stpC stpS" aria-label="준비 점검"><div class="stpT"><b>준비 점검 <em class="' + (all ? "ok" : "no") + '">' + n + " / " + C.length + '</em></b><span class="stpBar" aria-hidden="true"><i style="width:' + (C.length ? Math.round(n / C.length * 100) : 0) + '%"></i></span></div><div class="stpK">';
    need.forEach(function(c){
      h += '<button type="button" class="stpP need" data-go="' + esc(c.act || "") + '" data-href="' + esc(c.href || "") + '" title="' + esc(c.hint) + '">' + ic("help", 14) + esc(c.t) + " 넣기 <u>›</u></button>";
    });
    if(warn) h += '<button type="button" class="stpP warn" data-go="mBackup">' + ic("save", 14) + (bd == null ? "백업 아직 안 했어요" : "백업 " + bd + "일 전") + " · 지금 백업 <u>›</u></button>";
    ok.forEach(function(c){ h += '<span class="stpP">' + ic("check", 13) + esc(c.t) + "</span>"; });
    if(all && !warn) h += '<span class="stpP all">모두 준비됐어요</span>';
    return h + "</div></section>";
  }

  /* ── ① 화면과 쌤비 ── */
  var CARDS = [["cls", "오늘 내 수업"], ["meal", "오늘 급식"], ["week", "이번 주 일정"], ["memo", "내 메모"], ["my", "우리 반"], ["care", "챙길 것"], ["wx", "날씨"]];
  function hidCards(){ try{ var v = ls("sb_full_hide", null); if(v == null) return TT.school.homeHide(); var a = JSON.parse(v); return Array.isArray(a) ? a : []; }catch(e){ return []; } }
  function screenCard(){
    var L = TT.look, cur = L.get(), hv = ls("sb_home_view", "brief") === "full" ? "full" : "brief", hd = hidCards();
    var joyOn = !!(TT.joy && TT.joy.on()), hidOn = !((TT.store.get("tt_ui_v1", {}) || {}).hidOff);
    var h = '<section class="stpC"><div class="stpH">' + ic("palette", 17) + "<h3>화면과 쌤비</h3><small>누르면 바로 바뀌어요</small></div>";
    h += '<div class="stpL" data-stk="hv"><span class="l">첫 화면 보기</span><span class="seg" role="group" aria-label="첫 화면 보기"><button type="button" data-hv="brief" class="' + (hv === "brief" ? "on" : "") + '">오늘</button><button type="button" data-hv="full" class="' + (hv === "full" ? "on" : "") + '">한 해</button></span></div>';
    h += '<div class="stpSec" data-stk="theme">테마 색</div><div class="stpSw" data-k="look">' + L.themes.map(function(t){
      return '<button type="button" data-v="' + t.id + '" class="' + (cur.look === t.id ? "on" : "") + '" aria-label="테마 ' + esc(t.name) + '"><i>' + t.c.slice(1, 4).map(function(c){ return '<b style="background:' + c + '"></b>'; }).join("") + "</i>" + esc(t.name) + "</button>"; }).join("") + "</div>";
    h += '<div class="stpSec" data-stk="font">글꼴</div><div class="stpFn" data-k="font">' + L.fonts.map(function(f){
      return '<button type="button" data-v="' + f.id + '" class="' + (cur.font === f.id ? "on" : "") + '" aria-label="글꼴 ' + esc(f.name) + '"><span style="font-family:' + esc(f.ff) + '">가나다 Aa</span>' + esc(f.name.replace("IBM 플렉스 산스", "플렉스")) + "</button>"; }).join("") + "</div>";
    h += '<div class="stpL" data-stk="size" style="margin-top:6px"><span class="l">글자 크기</span><span class="seg" data-k="size" role="group" aria-label="글자 크기">' + L.sizes.map(function(z){ return '<button type="button" data-v="' + z.id + '" class="' + (cur.size === z.id ? "on" : "") + '">' + esc(z.name) + "</button>"; }).join("") + '</span><span class="sp"></span><button type="button" class="lk" data-reset>처음대로</button></div>';
    h += '<div class="stpSec" data-stk="cards">홈에 보일 카드</div><div class="stpTg">' + CARDS.map(function(c){ var o = hd.indexOf(c[0]) < 0; return '<button type="button" class="pill' + (o ? " on" : "") + '" data-card="' + c[0] + '" aria-pressed="' + o + '">' + c[1] + "</button>"; }).join("") + "</div>";
    h += '<div class="stpL sw" data-stk="joy"><span class="n">쌤비 재미 요소 <small>소품 · 도장 · 한마디</small></span><button type="button" class="sw1' + (joyOn ? " on" : "") + '" data-joy role="switch" aria-checked="' + joyOn + '" aria-label="쌤비 재미 요소">' + T(joyOn) + "</button></div>";
    h += '<div class="stpL sw" data-stk="hid"><span class="n">숨은 정보 말풍선 <small>올려 보면 나와요</small></span><button type="button" class="sw1' + (hidOn ? " on" : "") + '" data-stphid role="switch" aria-checked="' + hidOn + '" aria-label="숨은 정보 말풍선">' + T(hidOn) + "</button></div>";
    h += '<div class="stpLk"><button type="button" class="lk" data-do="joyS">쌤비 옷장 ›</button><button type="button" class="lk" data-do="short">바로가기 고치기 ›</button><button type="button" class="lk" data-do="me">내 쌤 노트 ›</button><button type="button" class="lk" data-do="joyB">도장판·배지 ›</button><button type="button" class="lk" data-stk="hiddenx" data-do="hidden">치운 것 다시 보이기 ›</button></div></section>';
    return h;
  }

  /* ── ② 나와 우리 학교 ── */
  function meCard(){
    var sc = TT.school.load(), role = sc.role === "subject" ? "subject" : "homeroom", P = typeof TT_PACKS !== "undefined" ? TT_PACKS : [];
    var pk = typeof ttPackId === "function" ? ttPackId() : "none", po = typeof ttPackOnly === "function" && ttPackOnly();
    var bd = TT.store.get("tt_board_v1", null) || {}, bOk = !!(bd.url && bd.pw), sv = TT.store.get("tt_schoolset_v1", null), svOk = !!(sv && sv.ver);
    var nameN = ""; try{ nameN = (JSON.parse(ls("snmeal_v1", "{}")) || {}).sname || ""; }catch(e){}
    var neisSc = sc.neisA && sc.neisS;
    var h = '<section class="stpC"><div class="stpH">' + ic("school", 17) + "<h3>나와 우리 학교</h3><small>적으면 저절로 저장돼요</small></div>";
    h += '<label class="stpL" data-stk="name"><span class="l">학교 이름</span><input class="inp" type="text" data-f="name" maxlength="20" value="' + esc(sc.name) + '" placeholder="예: 쌤비중학교" autocomplete="off" aria-label="학교 이름"></label>';
    h += '<label class="stpL" data-stk="teacher"><span class="l">선생님 이름</span><input class="inp" type="text" data-f="teacher" maxlength="10" value="' + esc(sc.teacher) + '" autocomplete="off" aria-label="선생님 이름"></label>';
    h += '<div class="stpL" data-stk="role"><span class="l">맡은 일</span><span class="seg" data-f="role" role="group" aria-label="맡은 일"><button type="button" data-v="homeroom" class="' + (role === "homeroom" ? "on" : "") + '">담임</button><button type="button" data-v="subject" class="' + (role === "subject" ? "on" : "") + '">교과만</button></span></div>';
    h += '<div class="stpL" data-stk="pack"><span class="l">교과 칸</span><select class="inp" data-f="pack" aria-label="교과 칸">' + P.map(function(x){ return '<option value="' + esc(x.id) + '"' + (pk === x.id ? " selected" : "") + ">" + esc(x.name) + "</option>"; }).join("") + '<option value="none"' + (pk === "none" ? " selected" : "") + ">없음 · 교과 자료 연결만</option></select>"
      + '<span class="sp"></span><span class="s2">내 교과만 보기</span><button type="button" class="sw1' + (po ? " on" : "") + '" data-packonly role="switch" aria-checked="' + po + '" aria-label="교과 칸에 내 교과만 보기">' + T(po) + "</button></div>";
    h += '<div class="stpSec" data-stk="neis">나이스 <small>· 급식 · 시간표 교체 확인</small></div>';
    h += '<div class="stpL">' + (sc.neisKey ? "" : '<span class="dot" title="아직 안 넣었어요"></span>') + '<input class="inp' + (sc.neisKey ? "" : " need") + '" type="text" data-f="neisKey" maxlength="40" value="' + esc(sc.neisKey) + '" placeholder="인증키 붙여넣기 (open.neis.go.kr 무료)" autocomplete="off" spellcheck="false" aria-label="나이스 인증키"><button type="button" class="sm" data-do="neis">학교 찾기</button></div>';
    h += '<div class="stpL"><span class="l">나이스 학교</span>' + (neisSc && sc.neisKey ? '<span class="ok">' + ic("check", 14) + esc(nameN || "연결됨") + "</span>" : neisSc ? '<span class="no">' + esc(nameN ? nameN + " · " : "") + "인증키를 넣으면 연결돼요</span>" : '<span class="no">아직 연결 안 됨</span>') + "</div>";
    h += '<div class="stpSec" data-stk="board">학교 업무판</div><div class="stpL">' + (bOk ? '<span class="ok">' + ic("check", 14) + " 연결됨</span>" : '<span class="no">아직 연결 안 됨</span>') + '<span class="sp"></span><button type="button" class="sm' + (bOk ? "" : " p") + '" data-do="board">' + (bOk ? "주소·비밀번호 · 초대 링크" : "연결하기") + "</button></div>";
    h += '<div class="stpSec" data-stk="setup">학교 세팅 · 로고</div><div class="stpL">' + (svOk ? '<span class="ok">' + ic("check", 14) + " 학교 세팅 받음</span>" : '<span class="no">아직 안 받았어요</span>') + '<span class="sp"></span><button type="button" class="sm' + (svOk ? "" : " p") + '" data-do="setup">' + (svOk ? "다시 받기" : "받으러 가기") + '</button><button type="button" class="sm" data-do="logo">로고</button></div>';
    var cl = ((TT.store.get("tt_ui_v1", {}) || {}).home || {}).close || {}, DF = {1: "15:10", 2: "16:05", 3: "15:10", 4: "16:05", 5: "15:10"};
    h += '<div class="stpSec" data-stk="close">종례 시각 <small>· 종례 안내문·종례 바구니가 이 시각을 봐요</small></div><div class="stpClose">' + [1, 2, 3, 4, 5].map(function(w){ return '<label><span>' + "월화수목금".charAt(w - 1) + '</span><input class="inp" type="text" inputmode="numeric" maxlength="5" data-close="' + w + '" value="' + esc(cl[w] || DF[w]) + '" aria-label="' + "월화수목금".charAt(w - 1) + '요일 종례 시각 (예: 15:10)"></label>'; }).join("") + "</div>";
    h += '<p class="stpFt">' + ic("shield", 14) + "<span>이름·인증키·비밀번호는 이 기기 안에만 저장돼요</span></p></section>";
    return h;
  }

  /* ── ③ 쌤비가 미리 챙겨요 (자동 준비) ── */
  var AFTER = {"submit-bag": 1, "submit-parent": 1, "tardy-follow": 1, "absence-doc": 1, "tt-change": 1, "lesson-miss": 1};
  function autoCard(){
    var A = window.TTAuto, rules = A && A.rules ? A.rules : [];
    function row(r){
      var c = A.get(r.id), d = r.days != null ? '<span class="dy"><input type="number" min="0" max="60" data-days="' + esc(r.id) + '" value="' + c.days + '" aria-label="' + esc(r.name) + ' 며칠 ' + (r.after || r.id === "submit-missing" ? "뒤" : "전") + '"> 일 ' + (r.after || r.id === "submit-missing" ? "뒤" : "전") + "</span>" : "";
      return '<div class="stpA" title="' + esc(r.desc || "") + '"><span class="n">' + esc(r.name) + "</span>" + d + '<button type="button" class="sw1' + (c.on ? " on" : "") + '" data-au="' + esc(r.id) + '" role="switch" aria-checked="' + c.on + '" aria-label="' + esc(r.name) + '">' + T(c.on) + "</button></div>";
    }
    var h = '<section class="stpC"><div class="stpH">' + ic("sparkle", 17) + "<h3>쌤비가 미리 챙겨요</h3><small>켜 둔 일은 때가 되면 '오늘 챙길 것'에 떠요</small></div><div class=\"stpScr\">";
    if(!A){ return h + '<p class="stpFt">자동 준비를 불러오는 중이에요.</p></div></section>'; }
    h += '<div class="stpSec" data-stk="auto">때가 되면 준비해 줘요</div>' + rules.filter(function(r){ return !AFTER[r.id]; }).map(row).join("");
    h += '<div class="stpSec">일을 마치면 이어 줘요</div>' + rules.filter(function(r){ return AFTER[r.id]; }).map(row).join("");
    if(window.TT_TALK && TT_TALK.cats){
      var C = TT_TALK.cats();
      h += '<div class="stpSec" data-stk="talk">쌤비 이야기 <small>· 말풍선에 나올 종류</small></div><div class="stpTg">' + Object.keys(C).map(function(k){ var o = TT_TALK.isOn(k); return '<button type="button" class="pill' + (o ? " on" : "") + '" data-cat="' + esc(k) + '" aria-pressed="' + o + '">' + esc(C[k]) + "</button>"; }).join("") + "</div>";
    }
    return h + "</div></section>";
  }

  /* ── ④ 안전·기기 ── */
  function safeCard(){
    var bd = TT.backup.daysSince(), has = TT.backup.hasData(), warn = has && (bd == null || bd >= 14);
    var Ab = window.TTAutoBk && TTAutoBk.supported ? TTAutoBk.status() : null;
    var V = window.TT_VSTATUS || (window.Vault && Vault.status ? Vault.status() : null), vm = V ? V.mode : "";
    var br = !!(window.TT_BRIEF && TT_BRIEF.on()), ai = !!(window.TTMyAI && TTMyAI.has());
    var SK = {"백업": "backup", "자동 백업": "abk", "기기 연결": "vault", "브리핑 알림": "brief", "앱 설치·자동 열기": "install", "내 AI 연결": "ai", "학교 소식 보내기": "news"};
    var cell = function(i, t, s, b, w, tog){ return '<div class="stpCe" data-stk="' + (SK[t] || "") + '"><span class="a">' + ic(i, 16) + esc(t) + (tog || "") + "</span><small" + (w ? ' class="w"' : "") + ">" + s + '</small><span class="b">' + b + "</span></div>"; };
    var h = '<section class="stpC"><div class="stpH">' + ic("safe", 17) + "<h3>안전·기기</h3><small>내 자료를 지키고 기기끼리 맞춰요</small></div><div class=\"stpG\">";
    h += cell("save", "백업", bd == null ? (has ? "아직 한 번도 안 했어요" : "아직 백업할 자료가 없어요") : bd === 0 ? "오늘 했어요 ✓" : bd + "일 전", '<button type="button" class="sm' + (warn ? " p" : "") + '" data-go="mBackup">지금 백업</button><button type="button" class="sm" data-go="mRestore">불러오기</button>', warn);
    if(Ab) h += cell("inbox", "자동 백업", Ab.on ? "매일 · " + esc(Ab.name || "") : "꺼짐 · 폴더만 고르면 매일", '<button type="button" class="sm" data-do="abk">' + (Ab.on ? "폴더 바꾸기" : "폴더 고르기") + "</button>" + (Ab.on ? '<button type="button" class="sm" data-do="abkOff">끄기</button>' : ""), false);
    h += cell("cloud", "기기 연결", vm === "personal" ? "켜짐" + (V.last ? " · 방금까지 맞춤" : "") : vm === "classroom" ? "교실 기기(공용)" : "꺼짐 · 기기끼리 자료 맞추기", '<button type="button" class="sm' + (vm ? "" : " p") + '" data-go="mVault">' + (vm ? "관리" : "켜기") + "</button>", false);
    h += cell("alarm", "브리핑 알림", br ? "켜짐 · 출근·퇴근 브리핑을 텔레그램으로" : "출퇴근 브리핑 → 텔레그램", '<button type="button" class="sm" data-do="brief">' + (br ? "관리" : "연결하기") + "</button>", false);
    h += cell("suitcase", "앱 설치·자동 열기", "바탕화면 아이콘 · 자동 열기", '<button type="button" class="sm" data-go="mInstall">설치하기</button>', false);
    h += cell("robot", "내 AI 연결", window.TTMyAI ? (ai ? "저장됨 · 이 기기에만" : "내 AI 키 · 이 기기에만") : "문서 도우미에서 켜요", window.TTMyAI ? '<button type="button" class="sm" data-do="ai">' + (ai ? "관리" : "키 넣기") + "</button>" : '<a class="sm" href="apps/ai/">문서 도우미</a>', false);
    h += cell("megaphone", "학교 소식 보내기", "모든 선생님 쌤비 말풍선에", '<button type="button" class="sm" data-do="news">보내기</button>', false);
    return h + "</div></section>";
  }

  /* ── ⑤ 도움·관리 ── */
  function helpCard(){
    var fb = window.TT_FBM && TT_FBM.unseen ? TT_FBM.unseen() : 0, adm = window.TT_ADMIN && TT_ADMIN.state && TT_ADMIN.state();
    var h = '<section class="stpC"><div class="stpH">' + ic("help", 17) + "<h3>도움·관리</h3></div><div class=\"stpHl\">";
    h += '<a class="bt" href="apps/guide/">' + ic("doc", 15) + "쌤 노트 안내서</a><button type=\"button\" class=\"bt\" data-go=\"mHelp\">" + ic("sprout", 15) + "처음 사용 안내</button>";
    h += '<button type="button" class="bt" data-stk="keys" data-do="keys">' + ic("keyboard", 15) + "단축키 안내</button><button type=\"button\" class=\"bt\" data-go=\"mFeedback\">" + ic("chat", 15) + "의견 보내기" + (fb ? '<i class="bd">' + fb + "</i>" : "") + "</button>";
    h += '<a class="bt ad" href="apps/admin/">' + ic("shield", 15) + "관리 (담당자)" + (adm ? '<i class="bd">관리자 모드</i>' : "") + '</a><button type="button" class="bt dn" data-stk="newyear" data-go="mNewYear">' + ic("sprout", 15) + "새 학년 시작</button>";
    h += '<button type="button" class="ver" data-do="hist">쌤 노트 v' + esc(TT.VERSION) + " · 무엇이 바뀌었나 ›</button></div></section>";
    return h;
  }

  function html(){
    return '<div class="stpRoot"><div class="stpTop"><h2><span class="stpHi">' + ic("settings", 22) + '</span>설정</h2><span class="note">바꾸면 바로 적용돼요 · 되돌리기 4초</span></div>'
      + strip() + '<div class="stpR1">' + screenCard() + meCard() + autoCard() + '</div><div class="stpR2">' + safeCard() + helpCard() + "</div></div>";
  }

  /* 글자를 쓰는 중이면 다시 그리지 않음(커서 안 놓치게) — 위 띠와 저장 공간만 새로 */
  function keep(h){
    var ae = document.activeElement;
    if(h.querySelector(".stpRoot") && ae && h.contains(ae) && /^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName)){ var s = h.querySelector(".stpS"); if(s){ var t = document.createElement("div"); t.innerHTML = strip(); s.replaceWith(t.firstChild); } return true; }
    return false;
  }

  function saveSchool(o, label){
    if(typeof window.TT_SCHOOLSAVE !== "function"){ TT.school.save(o); } else window.TT_SCHOOLSAVE(o);
    if(TT.ui) TT.ui.toast((label || "") + " 저장했어요");
  }
  function setView(v){
    try{ localStorage.setItem("sb_home_view", v === "full" ? "full" : "brief"); }catch(e){}
    R.setAttribute("data-hv", v === "full" ? "full" : "brief"); if(window.TT_STAGE && TT_STAGE.sync) TT_STAGE.sync(); window.dispatchEvent(new CustomEvent("tt-hv"));
  }
  var NAME = {look: "테마 색을", font: "글꼴을", size: "글자 크기를"};

  var DO = {
    joyS: function(){ if(TT.joy) TT.joy.open("ssambi"); }, joyB: function(){ if(TT.joy) TT.joy.open("badges"); },
    short: function(){ if(window.TT_SHORT) TT_SHORT.open(); }, me: function(){ if(window.TT_ME) TT_ME.open(); },
    board: function(){ fire("mBoard"); }, setup: function(){ location.href = "apps/setup/"; }, logo: function(){ fire("mSchool"); },
    neis: function(){ if(window.TTMeal){ TTMeal.open(); var d = document.getElementById("dlgMeal"); if(d) d.addEventListener("close", function f(){ d.removeEventListener("close", f); repaint(); }); } },
    abk: function(){ if(window.TTAutoBk) TTAutoBk.setup().then(repaint, repaint); }, abkOff: function(){ if(window.TTAutoBk){ TTAutoBk.off(); repaint(); } },
    brief: function(){ if(window.TT_BRIEF) TT_BRIEF.open(); }, ai: function(){ if(window.TTMyAI) TTMyAI.settings(); },
    keys: function(){ if(window.TT_KEYS) TT_KEYS.help(); }, news: function(){ if(window.TT_TALK) TT_TALK.open("send"); }, hidden: function(){ if(window.TT_FOCUS) TT_FOCUS.open(); }, hist: function(){ var cr = document.getElementById("sbCredit"); if(cr) cr.click(); }
  };

  function onClick(e){
    var b = e.target.closest("button,a"); if(!b || !host.contains(b)) return;
    var k = b.closest("[data-k]");
    if(b.hasAttribute("data-hv")){ setView(b.getAttribute("data-hv")); repaint(); return; }
    if(k && b.hasAttribute("data-v")){
      var key = k.getAttribute("data-k"), prev = TT.look.get()[key]; if(prev === b.getAttribute("data-v")) return;
      TT.look.set(key, b.getAttribute("data-v")); window.dispatchEvent(new Event("resize")); repaint();
      undo((NAME[key] || "") + " 바꿨어요", function(){ TT.look.set(key, prev); window.dispatchEvent(new Event("resize")); repaint(); }); return;
    }
    if(b.hasAttribute("data-reset")){ var old = TT.look.get(); TT.look.reset(); repaint(); undo("화면을 처음대로 되돌렸어요", function(){ ["look", "font", "size"].forEach(function(x){ TT.look.set(x, old[x]); }); repaint(); }); return; }
    if(b.hasAttribute("data-cat") && window.TT_TALK){ var ck = b.getAttribute("data-cat"); TT_TALK.setCat(ck, !TT_TALK.isOn(ck)); repaint(); return; }
    if(b.hasAttribute("data-card")){
      var id = b.getAttribute("data-card"), hd = hidCards(), i = hd.indexOf(id); if(i >= 0) hd.splice(i, 1); else hd.push(id);
      try{ localStorage.setItem("sb_full_hide", JSON.stringify(hd)); }catch(x){} window.dispatchEvent(new CustomEvent("tt-hv")); repaint(); return;
    }
    if(b.hasAttribute("data-joy")){ var was = !!(TT.joy && TT.joy.on()); if(TT.joy && TT.joy.setOff) TT.joy.setOff(was); repaint(); undo("쌤비 재미 요소를 " + (was ? "껐어요" : "켰어요"), function(){ if(TT.joy && TT.joy.setOff) TT.joy.setOff(!was); repaint(); }); return; }
    if(b.hasAttribute("data-stphid")){
      var u = TT.store.get("tt_ui_v1", {}) || {}, wasH = !u.hidOff; if(wasH) u.hidOff = true; else delete u.hidOff; TT.store.set("tt_ui_v1", u); repaint();
      undo("숨은 정보 말풍선을 " + (wasH ? "껐어요" : "켰어요"), function(){ var u2 = TT.store.get("tt_ui_v1", {}) || {}; if(wasH) delete u2.hidOff; else u2.hidOff = true; TT.store.set("tt_ui_v1", u2); repaint(); }); return;
    }
    if(b.hasAttribute("data-packonly")){ var po = typeof ttPackOnly === "function" && ttPackOnly(); saveSchool({packOnly: !po}, "내 교과만 보기"); repaint(); return; }
    var rg = b.closest('[data-f="role"]'); if(rg && b.hasAttribute("data-v")){ saveSchool({role: b.getAttribute("data-v")}, "맡은 일"); repaint(); return; }
    if(b.hasAttribute("data-au")){
      var rid = b.getAttribute("data-au"), c0 = TTAuto.get(rid); TTAuto.put(rid, {on: !c0.on}); repaint();
      undo(rid && "자동 준비를 " + (c0.on ? "껐어요" : "켰어요"), function(){ TTAuto.put(rid, {on: c0.on}); repaint(); }); return;
    }
    if(b.hasAttribute("data-go")){
      var g = b.getAttribute("data-go"), hr = b.getAttribute("data-href");
      if(hr){ location.href = hr; return; }
      if(g === "mSchool"){ var f = host.querySelector('[data-f="neisKey"]'); if(f){ f.scrollIntoView({block: "center", behavior: "smooth"}); f.focus(); } return; }
      if(g) fire(g); return;
    }
    if(b.hasAttribute("data-do")){ var fn = DO[b.getAttribute("data-do")]; if(fn) fn(); }
  }
  function onChange(e){
    var t = e.target, f = t.getAttribute && t.getAttribute("data-f");
    if(f === "name" || f === "teacher" || f === "neisKey"){
      var o = {}; o[f] = f === "neisKey" ? t.value.replace(/\s+/g, "") : t.value; saveSchool(o, {name: "학교 이름", teacher: "선생님 이름", neisKey: "나이스 인증키"}[f]);
      var ae = document.activeElement; if(ae && /^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName)) keep(host); else repaint();   // 다른 칸으로 옮겼으면 띠만, 아니면 새로 그림
      return;
    }
    if(f === "pack"){ saveSchool({pack: t.value}, "교과 칸"); repaint(); return; }
    var cw = t.getAttribute && t.getAttribute("data-close");
    if(cw){
      var m = /^(\d{1,2})[:：]?(\d{2})$/.exec(String(t.value).trim().replace(/\s/g, "")), hh = m ? +m[1] : -1, mm = m ? +m[2] : -1;
      if(!m || hh > 23 || mm > 59){ TT.ui.toast("시각은 15:10 처럼 적어 주세요"); repaint(); return; }
      var u = TT.store.get("tt_ui_v1", {}) || {}; u.home = u.home || {}; u.home.close = u.home.close || {}; u.home.close[cw] = (hh < 10 ? "0" : "") + hh + ":" + (mm < 10 ? "0" : "") + mm; TT.store.set("tt_ui_v1", u);
      t.value = u.home.close[cw]; TT.ui.toast("종례 시각을 저장했어요"); return;
    }
    var d = t.getAttribute && t.getAttribute("data-days");
    if(d && window.TTAuto){ var v = parseInt(t.value, 10); if(isFinite(v)) TTAuto.put(d, {days: Math.max(0, Math.min(60, v))}); }
  }
    function onKey(e){ if(e.key === "Enter" && e.target.matches && e.target.matches("input[data-f]")) e.target.blur(); }

  /* 맨 위 검색창에서 '설정' 결과를 누르면: 그 칸으로 스크롤하고 잠깐 강조 */
  function goto(key){
    var el = host && host.querySelector('[data-stk="' + key + '"]'); if(!el) return;
    el.scrollIntoView({block: "center", behavior: "smooth"});
    var c = el.closest(".stpC"); [el, c].forEach(function(x){ if(x) x.classList.add("stpFlash"); }); setTimeout(function(){ [el, c].forEach(function(x){ if(x) x.classList.remove("stpFlash"); }); }, 2200);
  }
  function bind(h){
    host = h; if(!h.__stp){ h.__stp = 1; h.addEventListener("click", onClick); h.addEventListener("change", onChange); h.addEventListener("keydown", onKey); }
    var pg = ""; try{ pg = sessionStorage.getItem("stp_go") || ""; sessionStorage.removeItem("stp_go"); }catch(e){} if(pg) setTimeout(function(){ goto(pg); }, 60);
  }
  /* 다른 곳(창)에서 값이 바뀌면 다시 그림 */
  ["tt-auto-change", "tt-hv"].forEach(function(n){ window.addEventListener(n, function(){ if(host && host.querySelector(".stpRoot") && window.TT_SBHOME) TT_SBHOME.render(); }); });

  setTimeout(function(){ if(on() && window.TT_SBHOME && TT_SBHOME.render) TT_SBHOME.render(); }, 0);
  window.TT_SETPAGE = {on: on, html: html, bind: bind, keep: keep, goto: goto};
})();
