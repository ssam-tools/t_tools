/* 공부 Gym — 🔤 영어 3등급 도전 (v2.114.0) — 학생 건의(더 어려운 단어·문법·예문, 해석 힌트, 여러 뜻 낱말, 보기 더 많이)와
   2025학년도 3월 고1 학평의 유형(21~42번)을 보고 모두 새로 쓴 문장입니다(기출 원문 아님).
   eng2.js 뒤에 읽혀 GYM_ENG 에 덧붙입니다. id 는 바꾸지 않고, 새 자료는 끝에 덧붙입니다. */
(function(){
  "use strict";
  if(typeof GYM_ENG === "undefined") return;

  /* ① 여러 뜻 낱말: [낱말, 번호, 단계, 문장([ ] = 그 낱말), 이 문장의 뜻, 오답 4개(그 낱말의 다른 뜻 먼저)] */
  var MM = [
    ["tear", 1, 2, "Be careful not to [tear] the old map.", "찢다", ["눈물", "묶다", "접다", "태우다"]],
    ["tear", 2, 2, "A [tear] ran down her cheek.", "눈물", ["찢다", "땀", "빗방울", "미소"]],
    ["present", 1, 2, "All the members were [present] at the meeting.", "참석한, 출석한", ["선물", "발표하다", "지루한", "늦은"]],
    ["present", 2, 3, "We will [present] our findings next week.", "발표하다, 제시하다", ["선물하다", "현재의", "숨기다", "미루다"]],
    ["last", 1, 2, "The meeting will [last] for two hours.", "계속되다", ["마지막의", "지난", "시작하다", "줄이다"]],
    ["fine", 1, 2, "He had to pay a [fine] for parking there.", "벌금", ["좋은", "가는, 미세한", "요금 할인", "열쇠"]],
    ["book", 1, 2, "I'd like to [book] a table for four.", "예약하다", ["책", "치우다", "기록 영화", "옮기다"]],
    ["match", 1, 2, "These shoes don't [match] your dress.", "어울리다", ["경기", "성냥", "덮다", "팔다"]],
    ["mean", 1, 2, "It was [mean] of him to laugh at her.", "못된, 심술궂은", ["의미하다", "평균", "현명한", "용감한"]],
    ["kind", 1, 2, "What [kind] of music do you like?", "종류", ["친절한", "분위기", "가격", "연주"]],
    ["capital", 1, 3, "They need more [capital] to start the business.", "자본금", ["수도", "대문자", "직원", "허가"]],
    ["subject", 1, 3, "Prices are [subject] to change without notice.", "~될 수 있는, ~의 영향을 받는", ["과목", "주제", "반대하는", "무관한"]],
    ["object", 1, 3, "Many residents [object] to the new plan.", "반대하다", ["물건", "목적", "동의하다", "참여하다"]],
    ["firm", 1, 3, "She works for a law [firm] downtown.", "회사", ["단단한", "확고한", "법원", "학교"]],
    ["address", 1, 3, "The government must [address] this problem quickly.", "(문제를) 다루다", ["주소", "연설", "숨기다", "만들어 내다"]],
    ["issue", 1, 3, "The library will [issue] a new card to you.", "발급하다", ["쟁점", "(잡지의) 호", "빌리다", "검사하다"]],
    ["charge", 1, 3, "Who is in [charge] of this project?", "책임, 담당", ["요금", "충전", "비난", "참가"]],
    ["figure", 1, 3, "I couldn't [figure] out the answer.", "(figure out) 알아내다", ["숫자", "인물", "모양", "잊어버리다"]],
    ["term", 1, 3, "\"Ecosystem\" is a scientific [term].", "용어", ["학기", "기간", "조건", "실험"]],
    ["matter", 1, 2, "It doesn't [matter] who goes first.", "중요하다", ["문제", "물질", "결정하다", "어울리다"]],
    ["row", 1, 2, "We sat in the front [row] of the theater.", "줄, 열", ["노를 젓다", "말다툼", "좌석표", "무대"]],
    ["save", 1, 2, "This new route will [save] us an hour.", "절약하게 해 주다", ["구조하다", "저장하다", "~을 제외하고", "낭비하다"]],
    ["spring", 1, 2, "The water comes from a natural [spring].", "샘", ["봄", "용수철", "폭포", "댐"]],
    ["interest", 1, 3, "The bank pays 3 percent [interest].", "이자", ["흥미", "이익 단체", "수수료", "세금"]],
    ["account", 1, 3, "Rain and wind [account] for most of the damage.", "(account for) ~을 차지하다, 설명하다", ["계좌", "이야기", "계산서", "막아 주다"]],
    ["face", 1, 2, "Many young people [face] this challenge.", "직면하다", ["얼굴", "표면", "피하다", "즐기다"]]
  ];
  GYM_ENG.vocab = GYM_ENG.vocab.concat(MM.map(function(x){
    var s = x[3].replace(/\[|\]/g, "");
    return {id: "eng:mm:" + x[0] + x[1], tag: "여러 뜻 낱말", vocab: true, lv: x[2], q: x[3], ask: "이 문장에서 밑줄 친 낱말의 뜻은?", c: [x[4]].concat(x[5]), a: 0, e: x[0] + ": " + x[4] + " · " + s, say: s};
  }));

  /* ② 학평형 어법·어휘: [근섬유, 꼬리표, 지문, 물음, 보기, 정답 번호(0~4), 해설, 해석 힌트] */
  var Q = [
    ["e.rel", "어법 · 학평형", "The town [(a) where] I grew up has a small library. It is a place [(b) which] I spent many afternoons. The books [(c) that] I read there [(d) opened] a new world to me, and I still remember the woman [(e) who] helped me choose them.", "밑줄 친 것 중 어법상 틀린 것은?", 1, "(b) 뒤 'I spent many afternoons'는 완전한 문장 → 관계부사 where.", "내가 자란 마을의 작은 도서관에서 많은 오후를 보냈고, 그곳의 책과 책 고르기를 도와준 분을 기억한다."],
    ["e.part", "어법 · 학평형", "[(a) Walking] through the market, I noticed a crowd [(b) gathered] around a stall. A man was selling toys [(c) making] from old cans. The children looked [(d) excited], and their parents seemed [(e) interested] too.", "밑줄 친 것 중 어법상 틀린 것은?", 2, "(c) 장난감은 '만들어진' 것 → 과거분사 made.", "시장을 걷다가 가판대에 모인 사람들을 봤다. 한 남자가 낡은 깡통으로 만든 장난감을 팔고 있었다."],
    ["e.pass", "어법 · 학평형", "The old bridge [(a) was built] a hundred years ago. It has [(b) been repaired] several times. Last month, a crack [(c) was appeared] on one side, so the road [(d) was closed]. A new design will [(e) be announced] soon.", "밑줄 친 것 중 어법상 틀린 것은?", 2, "(c) appear는 목적어가 없는 동사 → 수동태를 쓰지 않고 appeared.", "100년 된 다리에 지난달 금이 생겨 도로가 폐쇄되었고, 곧 새 설계가 발표될 것이다."],
    ["e.ger", "어법 · 학평형", "Many people enjoy [(a) taking] pictures when they travel. However, some forget [(b) to look] around with their own eyes. Instead of [(c) focus] on the screen, try [(d) putting] your phone away for a while. You may end up [(e) remembering] more.", "밑줄 친 것 중 어법상 틀린 것은?", 2, "(c) 전치사 of 뒤에는 동명사 focusing.", "화면에 집중하는 대신 잠시 휴대폰을 치워 보면 더 많이 기억하게 될 수 있다."],
    ["e.form", "어법 · 학평형", "A good night's sleep makes your mind [(a) clear]. It also helps you [(b) remember] new information. Students who sleep well often feel [(c) energetically] in class. Teachers find them [(d) attentive], and the lessons seem [(e) easier] to them.", "밑줄 친 것 중 어법상 틀린 것은?", 2, "(c) 감각·상태 동사 feel 뒤의 보어는 형용사 energetic.", "잠을 잘 자면 정신이 맑아지고, 학생들은 수업에서 활기를 느끼며 수업이 더 쉽게 느껴진다."],
    ["e.conj", "어법 · 학평형", "[(a) Although] the task looked simple, it took a long time. The team had to check [(b) whether] each number was correct. [(c) Because of] the data were old, they also had to confirm [(d) that] nothing had changed [(e) since] the last report.", "밑줄 친 것 중 어법상 틀린 것은?", 2, "(c) 뒤에 주어 + 동사(the data were old)가 오므로 접속사 Because.", "일이 간단해 보였지만 오래 걸렸다. 자료가 오래되어 바뀐 것이 없는지도 확인해야 했다."],
    ["e.rel", "어휘 · 학평형", "Exercise does more than build muscles. It can [(a) improve] your mood and help you sleep. When you are under stress, a short walk may [(b) increase] your worries by giving your mind a rest. You do not need [(c) expensive] equipment. What matters is doing it [(d) regularly], even for a [(e) short] time.", "밑줄 친 낱말 중 문맥상 쓰임이 적절하지 않은 것은?", 1, "마음을 쉬게 해서 걱정을 '줄여' 줌 → increase가 아니라 reduce.", "운동은 기분을 좋게 하고, 짧은 산책은 마음을 쉬게 해 걱정에 영향을 준다. 중요한 것은 꾸준히 하는 것."],
    ["e.comp", "어휘 · 학평형", "Reviewing what you learned is [(a) effective] when you spread it out. If you study everything in one night, you will [(b) forget] much of it quickly. Short reviews over several days require [(c) similar] total time, but the memory lasts [(d) shorter]. So it is [(e) wise] to start early.", "밑줄 친 낱말 중 문맥상 쓰임이 적절하지 않은 것은?", 3, "나누어 복습하면 기억이 더 '오래' 감 → longer.", "복습을 여러 날에 나누면 전체 시간은 비슷해도 기억이 지속되는 정도가 달라진다. 그러니 일찍 시작하는 것이 좋다."]
  ];
  GYM_ENG.gram = GYM_ENG.gram.concat(Q.map(function(x, i){
    var ch = (x[2].match(/\[[^\]]+\]/g) || []).map(function(w){ return w.slice(1, -1); });
    return {id: "eng:h:" + (i + 1), tag: x[1], u: x[0], q: x[2], ask: x[3], c: ch, a: x[4], keep: true, bx: true, e: x[6] + "  ·  " + x[7], hint: x[7]};
  }));

  /* ③ 3단계 긴 지문 (빈칸 · 요지 · 함축 의미) */
  var RD = [
    {id: "h1", title: "The Value of Not Knowing", p: "People often avoid asking questions because they do not want to look ignorant. Yet every field of study grows from admitting that something is not yet understood. A scientist who believes she already has all the answers has no reason to run another experiment. In the same way, a student who pretends to understand loses the chance to learn. Saying \"I don't know yet\" is therefore not a sign of weakness. It is the point at which real learning ______.",
      qs: [["빈칸", "빈칸에 들어갈 말로 가장 적절한 것은?", ["begins", "ends", "hides", "repeats", "fails"], "모른다고 인정하는 것이 배움의 출발점."],
           ["요지", "글의 요지로 가장 적절한 것은?", ["모름을 인정해야 배움이 시작된다.", "질문은 수업의 흐름을 방해한다.", "과학자는 실험을 줄여야 한다.", "아는 척하는 것도 학습 전략이다.", "약점은 감추는 것이 좋다."], "I don't know yet은 약함의 표시가 아니라고 말해요."],
           ["어휘", "ignorant 의 뜻은?", ["무지한", "부지런한", "겸손한", "지루한", "정직한"], "ignore와 뿌리가 같은 낱말."]]},
    {id: "h2", title: "Choice Overload", p: "It seems natural to think that more choices make us happier. When there are only two kinds of jam on a shelf, a shopper can compare them easily. When there are thirty, however, comparing them becomes tiring, and many shoppers leave without buying anything. Even those who do choose may keep wondering whether another jar would have been better. Beyond a certain point, then, additional options can ______ rather than help us.",
      qs: [["빈칸", "빈칸에 들어갈 말로 가장 적절한 것은?", ["burden", "satisfy", "protect", "guide", "reward"], "선택지가 많으면 오히려 부담이 된다."],
           ["주제", "What is the passage mainly about?", ["why too many options can be a problem", "how to make jam at home", "the best way to arrange a shelf", "why shoppers like discounts", "how to compare prices online"], "선택 과부하."],
           ["내용 일치", "Which is true according to the passage?", ["Some shoppers buy nothing when there are many kinds.", "Thirty kinds are easier to compare than two.", "People who choose never doubt their choice.", "More options always make people happier.", "Shoppers cannot compare two kinds of jam."], "many shoppers leave without buying anything"]]},
    {id: "h3", title: "The Map Is Not the Road", p: "A student once made a beautiful study plan. She colored each hour and wrote every subject in neat letters. Looking at it, she felt as if half the work was already done. A week later, the plan was still beautiful, but the books were untouched. A plan is a map, and looking at a map does not move us a single step. What counts is the first small action we take after drawing it.",
      qs: [["함축 의미", "밑줄 친 looking at a map does not move us a single step 이 뜻하는 것은?", ["계획만으로는 아무것도 이루어지지 않는다.", "지도를 보면 길을 잃기 쉽다.", "계획은 자주 바꿔야 한다.", "여행이 공부보다 중요하다.", "예쁜 계획표가 의욕을 꺾는다."], "map = 계획, step = 실제 행동."],
           ["제목", "What is the best title for the passage?", ["A Plan Needs Action", "How to Draw a Map", "The Art of Coloring", "Books Are Beautiful", "Travel Before You Study"], "마지막 문장이 주제문."],
           ["심경·추론", "When the student first looked at her plan, she probably felt ______.", ["satisfied", "angry", "frightened", "ashamed", "bored"], "half the work was already done 처럼 느꼈어요."]]},
    {id: "h4", title: "Why Cities Plant Trees", p: "On a hot summer afternoon, a street without trees can feel much warmer than a nearby park. Dark roads and walls absorb sunlight and release the heat slowly. Trees block part of that sunlight, and they also cool the air as water evaporates from their leaves. For this reason, many cities treat trees not as mere decoration but as a practical tool against heat.",
      qs: [["빈칸", "요약: Trees help cities by (A) ___ sunlight and cooling the air through (B) ___.", ["(A) blocking − (B) evaporation", "(A) storing − (B) burning", "(A) reflecting − (B) freezing", "(A) blocking − (B) pollution", "(A) increasing − (B) evaporation"], "block part of that sunlight / water evaporates"],
           ["주제", "What is the main idea of the passage?", ["Trees are a useful way to reduce heat in cities.", "Parks should be built far from roads.", "Dark walls keep cities cool.", "Trees are only for decoration.", "Summer is getting shorter in cities."], "practical tool against heat"],
           ["어휘", "absorb 의 뜻은?", ["흡수하다", "반사하다", "배출하다", "차단하다", "측정하다"], "absorb sunlight = 햇빛을 흡수하다"]]}
  ];
  if(GYM_ENG.D) RD.forEach(function(r){
    var d = {id: r.id, lv: 3, title: r.title, ch: [{t: "text", p: [["📄", r.p]]}]};
    d.items = r.qs.map(function(x, i){ return {id: "eng:r:" + r.id + ":" + i, tag: "독해 · " + x[0], ds: r.id, q: x[1], c: x[2], a: 0, e: x[3]}; });
    GYM_ENG.D.push(d); GYM_ENG.DX[r.id] = d; GYM_ENG.ritems = GYM_ENG.ritems.concat(d.items);
  });

  /* ④ 어법 고르기: 해석 힌트(눌러야 보임) */
  GYM_ENG.gram.forEach(function(it){ if(!it.hint && it.id.indexOf("eng:gm:") === 0){ var k = String(it.id).split(":")[2], c = GYM_ENG.gram.filter(function(x){ return x.id === "eng:ch:" + k; })[0]; if(c && c.e.indexOf("→") >= 0) it.hint = c.e.split("→")[1].trim(); } });
})();
