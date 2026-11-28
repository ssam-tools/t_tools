/* 쌤 노트 · 교과 팩: 수학 (개편 3단계, v0.30.0) — 다른 교과 팩의 견본입니다.
   교과 팩 하나 = 이 파일 하나. 들어가는 것:
   - units : 학년별 단원 목록 (교과서에 따라 다르면 교과서 띄우기 ⚙ 쪽-단원표에서 고쳐 씀. 이 목록은 처음 값·홈 화면용)
   - links : 교과 자료 연결 — 누구나 쓰는 공개 사이트만 적습니다(학교·개인 주소는 각 기기의 '내 링크'에).
   - tools : 교과 전용 도구 (apps/<id>/). 수업 메뉴의 '교과 칸' 묶음에 나옵니다.
             menu·group·subject 는 자동으로 붙으니 적지 않습니다. id·href 는 바꾸지 않습니다(저장된 기록이 id 로 연결됨).
   새 교과 팩 만들기: 이 파일을 subjects/<교과id>.js 로 복사해 고치고, shared/tools.js 의 TT_PACKS 에 한 줄 추가합니다.
   이 파일은 공개 저장소에 올라가므로 학생·교사 이름 같은 개인정보를 적지 않습니다. */
(function(){
  if(typeof ttAddPack !== "function") return;   // 도구 목록(shared/tools.js)이 먼저 있어야 함
  ttAddPack({
    id: "math", name: "수학", icon: "🧮",
    units: {
      1: ["소인수분해", "정수와 유리수", "문자의 사용과 식", "일차방정식", "좌표평면과 그래프", "기본 도형", "작도와 합동", "평면도형의 성질", "입체도형의 성질", "자료의 정리와 해석"],
      2: ["유리수와 순환소수", "식의 계산", "일차부등식", "연립일차방정식", "일차함수와 그래프", "일차함수와 일차방정식", "삼각형의 성질", "사각형의 성질", "도형의 닮음", "피타고라스 정리", "경우의 수와 확률"],
      3: ["제곱근과 실수", "다항식의 곱셈과 인수분해", "이차방정식", "이차함수와 그래프", "삼각비", "원의 성질", "대푯값과 산포도", "상관관계"]
    },
    links: [
      {n: "EBS 중학", u: "https://mid.ebs.co.kr"},
      {n: "알지오매스 (수학 탐구 도구)", u: "https://www.algeomath.kr"},
      {n: "에듀넷·티-클리어", u: "https://www.edunet.net"}
    ],
    tools: [
      {id:"concept", pc:true,icon:"🗺️", short:"개념지도", name:"개념지도", old:"개념지도·도전 문제", desc:"중학교 단원 카드 25장 + 세부 개념 51개(큰 글씨) · 카드마다 고1 3월 모의고사 기출 도전 문제 — 누를 때마다 문제 → 정답 → 해설.", href:"apps/concept/", room:true, cat:"math"},
      {id:"lessonkit", pc:true, noRail:true, railAs:"book", icon:"🛤️", short:"수업 길", name:"수업 길 (45분 6단계)", desc:"다시 꺼내기 → 이야기로 열기(왜 배우나·수학사·수학자) → 배우기(생각 여는 질문) → 해 보기 → 나누고 가르치기(1분 설명 미션) → 확인·마무리(나는 이제 할 수 있어요). 견본 3단원.", href:"apps/lessonkit/", room:true, cat:"math"},
      {id:"mlab", pc:true,   icon:"🧪", short:"수학 실험실", name:"수학 실험실", desc:"인터넷 없이 전자칠판에서: 에라토스테네스의 체 · 피타고라스 넓이 · 정사각형 완성·이차함수 · 동전·주사위 · 산점도 · 빈 그래프판.", href:"apps/mlab/", room:true, cat:"math"},
      {id:"hmath",  icon:"📐", short:"고1 수학 노트", name:"고1 수학 노트 (교사용)", desc:"학생이 고1 내용을 물어볼 때 — 공통수학 소단원별 중학교 연결 · 달라지는 점 · 핵심 · 학생 질문 30초 설명 · 중3에게 답하는 법 · 대표 유형 (공통수학1·2 전체 17개 소단원).", href:"apps/hmath/", cat:"math"},
      {id:"mgen", pc:true,   icon:"🔢", short:"문항 생성", name:"문항 생성기", desc:"중1~3 48개 영역 계산형 문항 · 기초·보통·심화·섞기 · 학년별·진도까지 섞기 · 오답 복습 · 고교 준비 · 답칸형 · QR 스스로 채점 · 학생별 다른 숫자.", href:"apps/mgen/", cat:"math"},
      {id:"mcheck", pc:true, icon:"✅", short:"형성평가", name:"형성평가·보충", desc:"빠른 채점 · 문항별 정답률 · 틀린 유형만 보충 학습지 · 해결 → 세특 근거.", href:"apps/mcheck/", cat:"math"},
      {id:"play", pc:true,   icon:"🎮", short:"수학 놀이터", name:"수학 놀이터", desc:"보물 상자·숫자 폭탄·돌림판·퀴즈 배틀·빙고·스도쿠·몬티 홀 등 41가지 수학 게임·퍼즐.", href:"apps/play/", room:true, cat:"math"}
    ]
  });
})();
