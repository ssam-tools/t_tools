/* 쌤 노트 · 생기부 초안 공통 (TTSetuk) — 초안은 "tt_saeteuk_v1" 한 곳에만 둡니다(생기부 도우미 · 문서 도우미가 함께 씀).
   tt_saeteuk_v1 {v:1, drafts:{"학년-반-번호":{영역:{t, u, alt, prev}}}, limits, limVer, words, few, fromJ}
     alt  = 수업 기록장에서 쓰던 초안이 지금 초안과 다를 때 따로 둔 글 · prev = 바꾸기 전 글(되돌리기용)
   · 글자 수 기본값: 행동특성 300자(900바이트) · 진로 500자(1,500바이트). 예전 기본값이 저장돼 있으면 한 번만 고칩니다.
   · 수업 기록장에서 쓰던 세특 초안(tt_journal_v1.drafts)은 여기로 옮겨 옵니다. 수업 기록장 자료는 지우지 않습니다.
   ok = 확정한 때(글이 바뀌면 지워짐) · src = 초안 만들기 문장의 근거 기록 id · watch{k} 눈여겨보기 · skip{k|영역} 비워 두기
   · 기록으로 초안 만들기: 이 기기 안의 규칙만 씁니다(AI 아님). 기록에 없는 내용은 만들지 않습니다. */
(function(){
  "use strict";
  var KEY = "tt_saeteuk_v1";
  var DEF_LIMIT = {subj: 1500, beh: 900, auto: 1500, club: 1500, career: 1500};
  /* 기재 유의 낱말 (2026 중학교 기재요령 '작성 시 유의사항'의 금지 항목) — 걸리면 알려 주고, 판단은 선생님이 합니다 */
  var DEF_WORDS = ["토익", "TOEIC", "토플", "TOEFL", "텝스", "TEPS", "HSK", "JPT", "학원", "과외", "인강", "경시대회", "올림피아드", "교외 수상", "교외 대회", "해외 봉사", "논문", "특허", "부모 직업",
    "대회", "표창", "감사장", "공로상", "모의고사", "인증시험", "검정시험", "자격증", "어학연수", "해외", "장학", "대학", "출간", "출판", "실용신안", "상표", "방과후", "MOOC",
    "DELF", "DALF", "JLPT", "한자능력검정", "한자 자격", "소논문", "연구보고서", "K-MOOC", "KOCW", "수상", "상장", "시상"];
  var INTERNAL = ["과제 미제출", "집중 부족", "준비물 미지참", "지원 필요"];
  var fixed = [];

  /* 나이스 글자 수(바이트): 한글 등 3, 영문·숫자·띄어쓰기·기호 1, 줄바꿈 1 (2026 기재요령) */
  function bytes(t){ t = String(t || "").replace(/\r\n/g, "\n"); var n = 0; for(var i = 0; i < t.length; i++){ var c = t.charCodeAt(i); n += c < 128 ? 1 : 3; } return n; }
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
    if((D.wordsVer || 0) < 3){   // 전에 저장한 낱말 목록에도 새 낱말을 한 번만 더합니다
      if(Array.isArray(D.words)) DEF_WORDS.forEach(function(w){ if(D.words.indexOf(w) < 0) D.words.push(w); });
      D.wordsVer = 3; changed = changed || had;
    }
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
    if(norm(e.t) !== norm(t)) delete e.ok;   // 글이 바뀌면 확정을 풉니다
    e.t = t || ""; e.u = Date.now();
    if(!e.t && !e.alt && !e.prev) delete o[area]; else o[area] = e;
  }
  function drop(D, k, area, which){ var o = D.drafts[k]; if(!o || !o[area]) return; delete o[area][which]; if(!o[area].t && !o[area].alt && !o[area].prev) delete o[area]; }

  /* ---------- ✨ 영역별 초안 (AI 아님 · 이 기기 안의 규칙) ----------
     모인 기록에 있는 것만 씁니다. 낱말마다 표현 여러 개 → 반에서 덜 쓴 표현을 먼저 고릅니다. 문장마다 근거 기록 id를 함께 돌려줍니다. */
  var BANK = {
    "스스로 질문함":"궁금한 점을 스스로 질문함|의문이 생긴 부분을 먼저 질문함|이해가 필요한 점을 찾아 질문함|스스로 물음을 던지며 확인함|헷갈리는 부분을 직접 질문해 확인함|궁금증을 그냥 넘기지 않고 질문함",
    "질문함":"궁금한 점을 질문함|알고 싶은 내용을 직접 질문함|설명을 듣고 이어지는 질문을 함|필요한 내용을 질문해 확인함|궁금한 부분을 분명하게 질문함|관심이 가는 내용을 골라 질문함",
    "발표함":"자신의 생각을 발표함|정리한 내용을 친구들 앞에서 발표함|자신의 의견을 말로 발표함|알게 된 내용을 발표함|생각한 과정을 발표로 공유함",
    "풀이를 설명함":"풀이 과정을 설명함|자신이 푼 방법을 말로 설명함|문제를 푼 순서를 짚어 설명함|풀이의 근거를 들어 설명함|해결 과정을 친구들에게 설명함|어떻게 풀었는지 단계별로 설명함",
    "친구를 도움":"어려워하는 친구를 도움|옆 친구가 막힌 부분을 함께 해결함|도움이 필요한 친구에게 방법을 안내함|친구의 어려움을 살피고 도움을 제공함|친구가 이해하도록 곁에서 지원함|친구와 함께 문제를 해결하려 함",
    "다른 방법을 시도함":"다른 방법을 시도함|한 가지에 머물지 않고 새로운 방법을 적용함|또 다른 접근으로 해결을 시도함|여러 방법을 직접 시험함|방법을 바꾸어 다시 도전함|다른 풀이 길을 찾아 시도함",
    "틀린 곳을 고침":"틀린 부분을 찾아 고쳐 적용함|자신의 실수를 확인하고 바로잡음|잘못된 곳을 스스로 수정함|오답의 원인을 살펴 다시 해결함|틀린 과정을 되짚어 수정함|처음 답을 점검해 바르게 수정함",
    "끝까지 풀어 봄":"문제를 끝까지 풀어 보려 노력함|해결될 때까지 계속 시도함|막힌 문제를 붙들고 끝까지 탐구함|중간에 멈추지 않고 풀이를 완성하려 함",
    "필기·정리함":"배운 내용을 필기하며 정리함|수업 내용을 자신의 방식으로 정리함|중요한 내용을 골라 기록함|학습한 내용을 보기 좋게 정돈함|핵심을 적어 두며 학습함",
    "역할을 맡음":"맡은 역할을 수행함|자신의 몫을 맡아 책임감 있게 임함|필요한 역할을 맡아 활동함|역할을 맡아 활동에 기여함|담당한 일을 해내려 노력함",
    "의견을 냄":"자신의 의견을 제시함|해결에 필요한 생각을 말함|의견을 분명하게 표현함|논의에서 자신의 생각을 제안함|떠올린 방법을 모둠에 제시함|먼저 의견을 꺼내 논의에 참여함",
    "의견을 모음":"여러 의견을 모아 정리함|친구들의 생각을 하나로 정리함|나온 의견을 묶어 방향을 잡으려 함|서로의 의견을 모으는 일을 담당함|의견 차이를 정리해 합의를 지원함|모둠의 생각을 모아 결론을 정리함",
    "친구 말을 경청함":"친구의 말을 경청함|다른 사람의 설명을 끝까지 들으려 함|친구의 생각을 귀 기울여 청취함|상대의 의견을 존중하며 경청함|발표하는 친구에게 집중함|친구의 이야기를 듣고 반응함",
    "친구를 격려함":"친구를 격려함|어려워하는 친구에게 응원의 말을 전함|친구가 용기를 내도록 격려함|실수한 친구를 다독이며 격려함|친구의 노력을 알아주고 격려함",
    "자료를 준비함":"활동에 필요한 자료를 준비함|필요한 자료를 미리 챙겨 활동을 지원함|자료를 찾아 모둠에 제공함|활동 전에 자료를 갖추어 참여함|모둠에 필요한 것을 준비함|자료 준비를 담당함",
    "대표로 발표함":"모둠을 대표해 발표함|함께 정리한 결과를 대표로 발표함|모둠의 의견을 전달하는 발표를 담당함|대표를 맡아 활동 결과를 발표함|모둠 활동 내용을 앞에서 발표함|모둠의 생각을 모아 대표로 설명함",
    "끝까지 참여함":"활동에 끝까지 참여함|마무리까지 자리를 지키며 활동함|중간에 그치지 않고 활동을 완수함|처음부터 마무리까지 함께함",
    "맡은 일을 꾸준히 함":"맡은 일을 꾸준히 실천함|자신의 담당을 빠뜨리지 않고 수행함|주어진 책임을 꾸준히 이행함|담당한 일을 스스로 챙겨 실천함",
    "먼저 나서서 도움":"도움이 필요한 일에 먼저 참여함|부탁받기 전에 먼저 도움을 제공함|필요한 곳을 살펴 스스로 지원함|일손이 필요할 때 먼저 참여함|주변의 어려움에 앞장서 도움을 실천함|자발적으로 나서서 협조함",
    "약속을 지킴":"정한 약속을 지키려 노력함|스스로 한 약속을 실천함|학급의 약속을 존중해 실천함|정해진 약속을 꾸준히 준수함",
    "친구를 챙김":"주변 친구를 살피고 챙기려 함|어려움이 있는 친구에게 관심을 표현함|친구가 소외되지 않도록 배려함|친구의 상황을 살펴 챙김을 실천함",
    "주변을 정리함":"주변을 스스로 정리함|사용한 공간을 깨끗하게 정돈함|교실 환경을 정리하는 일을 실천함|어질러진 곳을 찾아 정돈함|함께 쓰는 공간을 정리함|정리가 필요한 곳을 살펴 청결을 유지함",
    "갈등을 중재함":"친구 사이의 갈등을 중재함|의견이 부딪힐 때 양쪽 말을 듣고 조율함|다툼이 커지지 않도록 중간에서 조정함|서로를 이해하도록 대화를 지원함|갈등 상황에서 해결 방법을 함께 모색함|양쪽의 입장을 살펴 화해를 지원함",
    "먼저 인사함":"먼저 인사를 건네며 예의를 실천함|만나는 사람에게 먼저 인사함|밝은 인사로 관계를 시작함|예의 바르게 먼저 인사를 전함|주변 사람에게 인사를 실천함|먼저 다가가 인사함",
    "의견을 제안함":"필요한 의견을 제안함|더 나은 방법을 생각해 제안함|함께 해 볼 일을 의견으로 제시함|개선할 점을 찾아 제안함|자신의 생각을 건의 형태로 전달함|활동에 반영할 아이디어를 제안함",
    "준비를 도움":"행사 준비를 지원함|준비 과정에서 일손을 보탬|필요한 준비를 함께 담당함|사전 준비에 참여해 협력함|행사에 필요한 일을 미리 지원함|준비 단계부터 협조함",
    "적극 참여함":"활동에 적극적으로 참여함|주어진 활동에 의욕적으로 임함|앞장서 활동에 참여함|활동 과정에 능동적으로 함께함|기회가 있을 때 스스로 참여함|활동 하나하나에 힘써 참여함",
    "친구를 이끎":"친구들이 함께하도록 이끄는 역할을 함|머뭇거리는 친구의 참여를 유도함|활동 방향을 안내하며 앞장서려 함|친구들을 모아 활동을 주도함|먼저 본을 보이며 참여를 권유함|친구들과 보조를 맞추며 활동을 주도함",
    "질서를 지킴":"질서를 지키며 참여함|순서를 지키며 행동함|여럿이 함께하는 자리에서 질서를 준수함|안내에 따라 바르게 행동함|활동 규칙을 존중해 참여함",
    "뒷정리를 함":"활동 뒤 정리를 담당함|사용한 물품을 제자리에 정돈함|끝난 자리를 스스로 정리함|남은 정리를 맡아 마무리함|활동 후 주변 정돈을 실천함",
    "소감을 발표함":"활동에서 느낀 점을 발표함|자신의 소감을 말로 표현함|활동을 돌아보며 배운 점을 발표함|경험한 내용과 생각을 나누어 발표함|느낀 점을 정리해 친구들에게 전달함|활동 뒤의 생각을 발표함",
    "주제를 스스로 정함":"탐구 주제를 스스로 정함|관심에 따라 주제를 직접 선택함|알아보고 싶은 내용을 주제로 설정함|자신의 궁금증에서 주제를 도출함|주제를 직접 고르고 탐구를 시작함|스스로 탐구 방향을 설정함",
    "자료를 조사함":"필요한 자료를 조사함|궁금한 내용을 자료에서 찾아 정리함|여러 자료를 살펴 정보를 수집함|주제에 맞는 자료를 탐색함|자료를 직접 찾아 내용을 확인함|알고 싶은 정보를 조사해 정리함",
    "만들고 실험함":"직접 만들고 실험함|생각한 것을 손으로 만들어 확인함|제작과 실험을 통해 내용을 탐구함|결과물을 만들며 직접 시험함|직접 제작하며 원리를 확인함|만들어 보고 결과를 관찰함",
    "결과를 발표함":"활동 결과를 발표함|탐구한 내용을 정리해 발표함|만든 결과물을 소개함|알아낸 점을 친구들에게 설명함|활동에서 얻은 결과를 전달함|과정과 결과를 함께 발표함",
    "부원을 도움":"어려워하는 부원을 도움|부원이 막힌 부분을 함께 해결함|동아리 친구의 활동을 지원함|자신이 아는 방법을 부원에게 안내함|부원의 작업에 협력함|도움이 필요한 부원을 살펴 지원함",
    "다시 고쳐 봄":"결과를 살펴 다시 수정함|부족한 점을 찾아 고쳐 시도함|처음 결과에 머물지 않고 개선함|문제점을 확인해 다시 보완함|시행착오를 거치며 수정함|더 나아지도록 다시 손질함",
    "꾸준히 참여함":"활동에 꾸준히 참여함|지속적으로 활동에 임함|계속해서 맡은 활동을 실천함",
    "관심 분야를 찾아봄":"관심 있는 분야를 찾아 탐색함|자신이 흥미를 느끼는 분야를 알아보려 함|궁금한 진로 분야를 직접 탐색함|관심사와 이어지는 분야를 조사함|자신에게 맞는 분야를 살펴보려 함|흥미로운 분야의 정보를 탐색함",
    "소감을 적음":"활동에서 느낀 점을 글로 기록함|소감을 적으며 활동을 성찰함|알게 된 점과 생각을 정리해 작성함|경험한 내용을 자신의 말로 기록함|활동 뒤의 느낌을 글로 표현함|배운 점을 적어 정리함",
    "체험에 참여함":"체험 활동에 참여함|직접 체험하며 내용을 확인함|체험을 통해 활동을 경험함|마련된 체험에 직접 참여함|체험 활동을 하며 관심을 표현함",
    "계획을 세움":"앞으로의 계획을 수립함|해야 할 일을 정해 계획함|목표에 맞춰 할 일을 계획함|자신의 다음 단계를 구상함|실천할 내용을 정리해 계획함|스스로 일정을 정해 준비하려 함",
    "더 알아보려 함":"더 알아보고 싶은 내용을 찾아 이어 가려 함|활동 뒤에도 추가로 탐색하려 함|관심이 생긴 내용을 더 조사하려 함|배운 것에서 나아가 알아보려 함|궁금한 점을 이어서 탐구하려 함|후속 탐색에 의지를 표현함",
    "적극 참여":"수업 활동에 적극적으로 참여함|수업에서 의욕적으로 활동함|주어진 과제에 능동적으로 임함|활동마다 힘써 참여함|수업 흐름에 적극적으로 함께함|스스로 나서서 수업에 참여함",
    "성실함":"해야 할 활동을 착실하게 실천함|수업 활동을 빠뜨리지 않고 수행함",
    "집중":"설명에 집중하며 학습함|수업 내용에 주의를 기울여 참여함|흐트러지지 않고 학습에 집중함",
    "모둠 협력":"모둠 활동에서 친구들과 협력함|모둠원과 의견을 나누며 문제를 해결함|함께 해결하는 과정에 협조함|모둠의 과제를 힘을 모아 수행함|친구들과 역할을 나누어 협력함|모둠원의 생각을 존중하며 함께 활동함",
    "심화 질문":"배운 내용을 넓히는 심화 질문을 제기함|한 걸음 더 나아간 질문을 함|개념을 확장해 보는 질문을 던지며 탐구함|조건을 바꾸면 어떻게 되는지 질문하며 탐구함|개념의 이유를 파고드는 질문을 함",
    "다양한 풀이":"한 문제를 여러 방법으로 해결함|서로 다른 풀이를 비교함|다양한 접근으로 문제를 탐구함|풀이 방법을 두 가지 이상 시도함|여러 해결 방법의 차이를 살피며 학습함|한 가지 풀이에 그치지 않고 다른 방법을 모색함",
    "오개념 수정":"자신의 오개념을 발견해 스스로 교정함|잘못 알고 있던 개념을 스스로 수정함|헷갈리던 개념을 다시 확인해 정리함|틀린 이해를 찾아 올바르게 수정함|개념을 되짚으며 잘못된 부분을 교정함|처음 생각의 오류를 확인하고 수정함",
    "칠판 풀이":"칠판 앞에서 풀이 과정을 설명함|칠판에 풀이를 적으며 발표함|친구들 앞에서 문제 해결 과정을 판서하며 설명함|풀이를 칠판에 정리해 전달함|앞에 나와 풀이 순서를 설명함|칠판 풀이를 맡아 해결 과정을 공유함",
    "친구 설명":"어려워하는 친구에게 풀이를 설명함|친구가 이해하도록 차근차근 안내함|자신이 이해한 내용을 친구에게 설명함|친구의 눈높이에 맞춰 풀이를 설명함|막힌 친구를 위해 방법을 풀어 설명함|친구와 풀이를 나누며 이해를 지원함",
    "과제 성실":"과제 해결에 꾸준히 노력함|과제를 빠뜨리지 않고 챙겨 수행함",
    "수행 우수":"수행 과제의 요구 조건을 충족해 완성함|수행 과제를 정확하게 해결함|수행 과제의 풀이 과정을 빠짐없이 작성함|수행 활동의 결과를 정리해 제출함"
  };
  if(window.TTKW) Object.keys(TTKW.BANK).forEach(function(w){ if(!BANK[w]) BANK[w] = TTKW.BANK[w]; });   // 새 낱말 문장(shared/kwbank.js)
  var CHGT = "이전보다 나아진 모습을 보임";   // 🌱 전보다 나아짐 표시가 있을 때만 덧붙임(낱말·한 줄에 없는 내용은 더하지 않음)
  /* 문장 은행의 빈칸 [ ]이 남았는지 · AI에게 받은 글이 그대로인지 */
  function hasBlank(t){ return /\[[^\[\]\n]{1,30}\]/.test(String(t || "")); }
  function markAI(D, k, area, t){ var e = (D.drafts[k] || {})[area]; if(e && t) e.ai = (e.ai || []).concat(String(t).trim()).slice(-5); }
  function aiRaw(D, k, area, t){ var n = norm(t); return (get(D, k, area).ai || []).some(function(a){ a = norm(a); return a.length >= 10 && n.indexOf(a) >= 0; }); }
  function internal(t){ return INTERNAL.indexOf(t) >= 0; }
  /* "…하며" 로 잇기 */
  function join(a){ return a.map(function(x, i){ return i < a.length - 1 ? x.replace(/함$/, "하며").replace(/음$/, "으며").replace(/줌$/, "주며") : x; }).join(", "); }
  function nz(t){ return String(t || "").replace(/\s+/g, " ").trim().replace(/[.。]+$/, ""); }
  function sentence(t){ return nz(t) + "."; }
  /* 기록 한 건 → {les, kw[], memo, role} */
  function parse(r){
    var o = parse0(r); o.chg = !!r.chg; return o;
  }
  function parse0(r){
    var s = String(r.text || ""), star = /⭐\s*$/.test(s); s = s.replace(/\s*⭐\s*$/, "");
    if(r.aid) return {r: r, les: r.act || "", sc: "", kw: (r.kw || []).slice(), memo: r.memo || "", role: r.role || "", star: star};
    var les = "", m = s.match(/^\[([^\]]*)\]\s*/); if(m){ les = m[1]; s = s.slice(m[0].length); }
    var i = s.indexOf(" — "), head = i < 0 ? s : s.slice(0, i), tail = i < 0 ? "" : s.slice(i + 3);
    if(r.sc && r.kw) return {r: r, les: les, sc: r.sc, kw: r.kw.slice(), memo: tail, role: "", star: star};
    if(r.jid){ var tags = head.split(", "); if(tags.every(function(t){ return BANK[t] || internal(t); })) return {r: r, les: les, sc: "", kw: tags.filter(function(t){ return !internal(t); }), memo: tail, role: "", star: star}; }
    return {r: r, les: les, sc: "", kw: [], memo: s, role: "", star: star};
  }
  /* 초안 재료: 지도·상담 기록과 확인 전 학생 자기평가(🙋)는 뺍니다 */
  function material(k, area){ return TT.notes.list(k).filter(function(r){ return r.area === area && r.src !== "지도·상담" && !(r.self && !r.chk); }).map(parse).reverse(); }
  /* 반의 다른 학생 초안에서 덜 쓴 표현 고르기 */
  function picker(D, k, area, seed){
    var others = [], pre = String(k).replace(/[^-]*$/, "");
    Object.keys(D.drafts).forEach(function(x){ if(x !== k && x.indexOf(pre) === 0){ var e = D.drafts[x][area]; if(e && e.t) others.push(norm(e.t)); } });
    var num = +String(k).replace(/^.*-/, "") || 0, mine = {};
    return function(w){
      var L = BANK[w] ? BANK[w].split("|") : [/[함음줌]$/.test(w) ? w : w + "을 실천함"];
      var scored = L.map(function(p, i){ var q = norm(p), n = 0; others.forEach(function(t){ if(t.indexOf(q.slice(0, -2)) >= 0) n++; }); return {p: p, n: n + (mine[p] ? 100 : 0), o: (i - num % L.length + L.length) % L.length}; });
      scored.sort(function(a, b){ return a.n - b.n || a.o - b.o; });
      var x = scored[(seed || 0) % scored.length].p; mine[x] = 1; return x;
    };
  }
  var FRAME = {
    subj: ["'{w}' 수업에서 {p}", "'{w}' 시간에 {p}", "'{w}' 단원 학습 중 {p}"],
    beh: ["{w}에서 {p}", "{w} 중에 {p}", "{w}에서의 모습을 보면 {p}"],
    auto: ["'{w}' 활동에서 {p}", "'{w}'에 참여해 {p}", "'{w}' 활동 중 {p}"],
    club: ["'{w}' 활동에서 {p}", "'{w}' 과정에서 {p}", "'{w}' 활동 중 {p}"],
    career: ["'{w}' 활동에서 {p}", "'{w}'에 참여해 {p}", "'{w}' 활동을 하며 {p}"]
  };
  function build(area, M, pick, seed){
    var f = FRAME[area] || FRAME.beh, seen = {}, n = (seed || 0), days = {};
    M.forEach(function(x){ x.kw.forEach(function(w){ (days[w] = days[w] || {})[x.r.date] = 1; }); });
    var groups = [], at = {};
    M.forEach(function(x){
      if(x.r.plain) return;
      var w = x.les ? x.les.replace(/\s*\d+차시$/, "").trim() : (area === "beh" ? x.sc : ""), key = w + "|" + x.role + "|" + (w ? "" : x.r.id), g = at[key];
      if(!g){ g = at[key] = {w: w, sc: x.sc, role: x.role, kw: [], memo: [], ids: [], score: 0}; groups.push(g); }
      x.kw.forEach(function(k){ if(!seen[k]){ seen[k] = 1; g.kw.push(k); } else if(g.ids.indexOf(x.r.id) < 0) g.again = true; });
      if(x.chg) g.chg = true;
      if(x.memo) g.memo.push({t: x.memo, id: x.r.id});
      g.ids.push(x.r.id); g.score += (x.star ? 3 : 0) + (x.memo ? 2 : 0) + x.kw.length;
    });
    var out = [];
    groups.forEach(function(g){
      if(g.kw.length || g.role){
        var P = g.kw.slice(0, 3).map(function(k){ var p = pick(k); return Object.keys(days[k] || {}).length > 1 ? "여러 차례 " + p : p; });
        if(g.role) P.unshift(g.role + " 역할을 맡" + (P.length ? "아 " + join(P) : "아 활동함")), P = [P[0]];
        var body = join(P), w = g.w || (area === "beh" ? g.sc : "");
        if(body) out.push({t: sentence(w ? f[n++ % f.length].replace("{w}", w).replace("{p}", body) : body), ids: g.ids.slice(), score: g.score});
      }
      g.memo.forEach(function(m){ out.push({t: sentence((g.w && !g.kw.length && !g.role ? (area === "subj" ? "'" + g.w + "' 수업에서 " : "'" + g.w + "' 활동에서 ") : "") + m.t), ids: [m.id], score: g.score + 1, memo: true}); });
      if(g.chg) out.push({t: sentence(CHGT), ids: g.ids.slice(), score: g.score});   // 🌱 표시가 있을 때만
    });
    return out;
  }
  function fit(S, lim){ var out = [], used = 0, dup = {}; S.forEach(function(x){ var b = bytes(x.t) + 1; if(dup[norm(x.t)] || used + b > lim) return; dup[norm(x.t)] = 1; used += b; out.push(x); }); return out; }
  function pack(name, S){ return {k: name, t: S.map(function(x){ return x.t; }).join(" "), s: S.map(function(x){ return {t: x.t, ids: x.ids}; })}; }
  function areaDrafts(D, k, area, seed){
    var M = material(k, area), lim = D.limits[area] || 1500, L = [];
    if(!M.length) return L;
    var A = build(area, M, picker(D, k, area, seed), seed);
    if(A.length) L.push(pack("구체 활동형", fit(A, lim)));
    var B = build(area, M, picker(D, k, area, (seed || 0) + 3), (seed || 0) + 1).sort(function(a, b){ return b.score - a.score; });
    if(B.length > 1) L.push(pack("핵심 장면 중심", fit(B.slice(0, 3), lim)));
    var C = M.filter(function(x){ return x.r.plain && x.les; });
    if(C.length) L.push(pack("확인된 활동만 짧게", fit(C.map(function(x){ return {t: "'" + x.les + "' 활동에 참여함.", ids: [x.r.id]}; }), lim)));
    return L.filter(function(x){ return x.t; });
  }
  /* ---------- 문장 · 비슷함 · 근거 ---------- */
  function split(t){ return String(t || "").split(/(?<=[.!?。])\s+|\n+/).map(function(x){ return x.trim(); }).filter(Boolean); }
  function grams(t){ var s = norm(t).replace(/[.,'"·]/g, ""), g = {}; for(var i = 0; i < s.length - 1; i++) g[s.substr(i, 2)] = 1; return g; }
  function sim(a, b){ var A = grams(a), B = grams(b), ka = Object.keys(A), n = 0; ka.forEach(function(x){ if(B[x]) n++; }); var u = ka.length + Object.keys(B).length - n; return u ? n / u : 0; }
  /* 지금 글과 같은 반 다른 학생 초안의 비슷한 문장 */
  function similar(D, k, area, text){
    var pre = String(k).replace(/[^-]*$/, ""), mine = split(text).filter(function(x){ return x.length >= 15; }), out = [];
    mine.forEach(function(a){
      Object.keys(D.drafts).forEach(function(x){ if(x === k || x.indexOf(pre) !== 0) return; var e = D.drafts[x][area], best = null; if(!e || !e.t) return;
        split(e.t).forEach(function(b){ var v = sim(a, b); if(v >= .7 && (!best || v > best.v)) best = {a: a, b: b, no: +x.replace(/^.*-/, ""), v: v}; });
        if(best) out.push(best); });   // 비슷한 학생은 모두 보여 줍니다
    });
    return out;
  }
  /* 문장마다 근거 기록: 초안 만들기에서 온 문장은 그대로, 직접 쓴 문장은 낱말이 가장 겹치는 기록 */
  function evidence(D, k, area, text){
    var e = get(D, k, area), L = TT.notes.list(k).filter(function(r){ return r.area === area && r.src !== "지도·상담" && !(r.self && !r.chk); });
    return split(text).map(function(t){
      var hit = (e.src || []).filter(function(x){ return norm(x.t) === norm(t); })[0];
      if(hit){ var R = L.filter(function(r){ return hit.ids.indexOf(r.id) >= 0; }); if(R.length) return {t: t, recs: R, exact: true}; }
      var best = null, bv = 0; L.forEach(function(r){ var v = sim(t, r.text); if(v > bv){ bv = v; best = r; } });
      return {t: t, recs: bv >= .18 ? [best] : [], exact: false};
    });
  }
  window.TTSetuk = {DEF_WORDS: DEF_WORDS, hasBlank: hasBlank, markAI: markAI, aiRaw: aiRaw, KEY: KEY, DEF_LIMIT: DEF_LIMIT, bytes: bytes, load: load, save: save, get: get, put: put, drop: drop, areaDrafts: areaDrafts, words: function(r){ return parse(r).kw.filter(function(w){ return !!BANK[w]; }); }, split: split, similar: similar, evidence: evidence,
    fixedNote: function(){ var s = fixed.join(" · "); fixed = []; return s; }};
})();
