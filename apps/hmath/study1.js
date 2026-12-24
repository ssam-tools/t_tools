/* 📐 고1 수학 노트 · 학생용 공부 자료 (공통수학1) — study.html 이 읽습니다. 교사용 자료(data.js)와 같은 열쇠("책.단원.소단원")를 씁니다.
   소단원 칸: open(선생님 검토 끝 → true일 때만 학생에게 열림) · pre(먼저 확인 2문제, 4지선다) · learn(개념 카드) · drill(기본 문제, 스스로 채점)
              check(스스로 확인 3문제, 4지선다) · vid(길게 듣는 공개 영상) · find(영상 찾기 검색어)
   개념 카드 칸: t(제목) · say(한 줄 요지) · key(크게 보일 식) · b(개념 설명) · th([생각해 볼 질문, 답]) · fig(만지는 그림 이름들, hmfig.js) · tr(따라 풀기: p·s·ans·at·z) · v(그 개념의 영상) · ck(카드에 쓴 등식 [왼쪽, 오른쪽] — 검사용)
   문제 칸: p(문제) · h(힌트) · s(풀이 단계) · ans(답, 화면용 HTML) · at(답 식 — 검사용 글) · z(문제를 다시 푼 파이썬 식 — 검사용)
            먼저 확인에는 fix([중학 개념지도 차시, 이름])와 v(영상)를 붙임
   영상 칸: id · t(제목) · by(EBSi | EBSMath | EBS 수학의 답) · min(길이) · note — EBS 공식 채널(@EBS_i · @EBS_Math · @EBSLearning)의 공개 영상만
   검사: node tools/verify/dump_hmstudy.js /tmp/hmstudy.json && python3 -I tools/verify/check_hmstudy.py /tmp/hmstudy.json --online
   수식은 HTML(<sup> 등)로 적습니다. 이 파일은 공개 저장소에 올라가므로 학생·교사 이름 같은 개인정보를 적지 않습니다.
   jidangmath가 Claude와 함께 제작 */
window.HMSTUDY = window.HMSTUDY || {};
window.HMSTUDY["c1.poly.op"] = {
  open: false,
  hook: "정육면체를 8조각으로 자르면, 고등학교 첫 공식이 보여요.",
  hookFig: "cube",
  goal: "다항식을 정리하고, 더하고 빼고 곱하고 나눌 수 있어요. 곱셈공식을 세제곱까지 알아요.",
  pre: [
    {p: "(3x − 2)<sup>2</sup> 을 전개하면?", ch: ["9x<sup>2</sup> − 4", "9x<sup>2</sup> − 6x + 4", "9x<sup>2</sup> − 12x + 4", "3x<sup>2</sup> − 12x + 4"], ok: 2,
     why: "(a − b)<sup>2</sup> = a<sup>2</sup> − 2ab + b<sup>2</sup> 에서 a = 3x, b = 2 → 9x<sup>2</sup> − 12x + 4", at: "9*x**2-12*x+4", z: "expand((3*x-2)**2)", fix: ["3-2-1", "다항식의 곱셈"],
     v: {id: "1zm5Hl0-6ks", t: "곱셈공식(1) 합·차의 제곱", by: "EBS 수학의 답", min: "5:29"}},
    {p: "(2x<sup>2</sup> − 4x) ÷ 2x 를 계산하면?", ch: ["x − 2", "x<sup>2</sup> − 2", "x − 4", "2x − 2"], ok: 0,
     why: "각 항을 2x로 나눠요: 2x<sup>2</sup> ÷ 2x = x, −4x ÷ 2x = −2", at: "x-2", z: "cancel((2*x**2-4*x)/(2*x))", fix: ["2-2-4", "다항식의 곱셈과 나눗셈"],
     v: {id: "R44R-m3VBTY", t: "(다항식) ÷ (단항식)", by: "EBS 수학의 답", min: "5:16"}}
  ],
  learn: [
    {t: "다항식을 읽고 정리하기", say: "같은 식도 차수 순서로 줄을 세우면 계산이 쉬워져요.", th: ["x + x<sup>3</sup> 과 x<sup>3</sup> + x 는 같은 식일까요? 같다면, 왜 굳이 순서를 정할까요?", "덧셈은 순서를 바꿔도 되니까 같은 식이에요. 그래도 순서를 맞춰 두면 같은 차수끼리 찾기 쉽고, 나중에 나눗셈에서 자리를 맞출 수 있어요."],
     fig: ["sort"], b: [
      "<b>항</b>: 식을 덧셈으로 나눈 덩어리. x<sup>2</sup> − 3x + 5 = x<sup>2</sup> + (−3x) + 5 라서 항은 x<sup>2</sup>, −3x, 5예요.",
      "<b>차수</b>: 항에 곱해진 문자의 개수. 다항식의 차수는 <b>가장 높은 항의 차수</b>예요. x<sup>2</sup> − 3x + 5 는 이차식.",
      "문자가 둘 이상이면 <b>기준이 되는 문자 하나</b>를 정하고, 나머지 문자는 수처럼 봐요. 3x<sup>2</sup>y 는 x에 대해서는 2차(계수 3y), y에 대해서는 1차(계수 3x<sup>2</sup>)예요.",
      "<b>내림차순</b>은 차수가 높은 항부터, <b>오름차순</b>은 낮은 항부터 쓰는 것. 보통 내림차순으로 정리해요."],
     tr: {p: "x<sup>2</sup> + 2y<sup>2</sup> + xy + x 를 x에 대해 내림차순으로 정리하기", s: ["x<sup>2</sup>이 있는 항: x<sup>2</sup>", "x가 있는 항: xy + x = (y + 1)x", "x가 없는 항(상수항처럼 봄): 2y<sup>2</sup>"],
          ans: "x<sup>2</sup> + (y + 1)x + 2y<sup>2</sup>", at: "x**2+(y+1)*x+2*y**2", z: "x**2+2*y**2+x*y+x"},
     v: [{id: "1WNMuXur1E0", t: "중학수학사전 — 항", by: "EBSMath", min: "7:27", note: "듣는 수학"},
         {id: "ActWgwfBZtc", t: "중학수학사전 — 변수, 계수, 상수", by: "EBSMath", min: "10:22", note: "듣는 수학"}]},
    {t: "더하고, 빼고, 곱하기", say: "중2 때 하던 계산 그대로, 차수만 높아져요.", th: ["(x + 3)(x<sup>2</sup> − 2x + 4) 를 전개하면, 정리하기 전에는 항이 몇 개 나올까요?", "2 × 3 = 6개예요. 앞의 항 2개가 뒤의 항 3개를 한 번씩 모두 만나기 때문이에요."],
     fig: ["grid"], key: ["x<sup>2</sup> × x<sup>3</sup> = x<sup>5</sup> (지수는 더해요)"], b: [
      "<b>덧셈·뺄셈</b>은 동류항끼리 모아요. 괄호 앞이 −이면 괄호 안 <b>모든 항</b>의 부호가 바뀌어요.",
      "<b>곱셈</b>은 분배법칙으로 앞의 항 하나하나를 뒤의 모든 항에 곱해요. 이때 지수는 더해요: x<sup>2</sup> × x<sup>3</sup> = x<sup>5</sup>",
      "항이 2개인 식과 3개인 식을 곱하면 처음에는 항이 2 × 3 = 6개 나와요. 6개가 다 있는지 세어 보면 빠뜨리지 않아요."],
     tr: {p: "(x − 1)(x<sup>2</sup> + 3x − 2) 를 전개하기", s: ["x를 곱하기: x<sup>3</sup> + 3x<sup>2</sup> − 2x", "−1을 곱하기: −x<sup>2</sup> − 3x + 2", "동류항 모으기: 3x<sup>2</sup> − x<sup>2</sup> = 2x<sup>2</sup>, −2x − 3x = −5x"],
          ans: "x<sup>3</sup> + 2x<sup>2</sup> − 5x + 2", at: "x**3+2*x**2-5*x+2", z: "expand((x-1)*(x**2+3*x-2))"},
     v: [{id: "0gSEOaoHMsY", t: "다항식의 덧셈과 곱셈", by: "EBSi", min: "11:42", note: "정승제의 고1 수학 개념 끝장내기"}]},
    {t: "곱셈공식 — 고1에서 새로 만나는 세 가지", say: "공식은 전개한 결과를 미리 모아 둔 것이에요. 한 번 직접 펼쳐 보면 덜 잊어요.", th: ["(a + b)<sup>3</sup> 은 a<sup>3</sup> + b<sup>3</sup> 과 같을까요? a = 1, b = 1 을 넣어 비교해 보세요.", "(1 + 1)<sup>3</sup> = 8 인데 1<sup>3</sup> + 1<sup>3</sup> = 2 라서 달라요. 모자란 6은 어디에 있을까요? 아래 정육면체를 벌려서 찾아보세요."],
     fig: ["cube", "sq3"], key: ["(a + b)<sup>3</sup> = a<sup>3</sup> + 3a<sup>2</sup>b + 3ab<sup>2</sup> + b<sup>3</sup>", "(a − b)<sup>3</sup> = a<sup>3</sup> − 3a<sup>2</sup>b + 3ab<sup>2</sup> − b<sup>3</sup>", "(a + b)(a<sup>2</sup> − ab + b<sup>2</sup>) = a<sup>3</sup> + b<sup>3</sup>", "(a − b)(a<sup>2</sup> + ab + b<sup>2</sup>) = a<sup>3</sup> − b<sup>3</sup>", "(a + b + c)<sup>2</sup> = a<sup>2</sup> + b<sup>2</sup> + c<sup>2</sup> + 2ab + 2bc + 2ca"], b: [
      "<b>세제곱에 왜 3이 나올까요?</b> (a + b)(a<sup>2</sup> + 2ab + b<sup>2</sup>) 을 펼치면 a<sup>2</sup>b 가 2개와 1개, ab<sup>2</sup> 이 1개와 2개 나와서 각각 3개가 돼요. 정육면체의 노란 판 3개, 초록 막대 3개가 바로 그것이에요.",
      "<b>(a − b)<sup>3</sup> 의 부호</b>는 b 자리에 −b 를 넣었다고 생각해요. b가 홀수 번 곱해진 항(3a<sup>2</sup>b, b<sup>3</sup>)만 −가 돼요.",
      "<b>합·차의 세제곱 공식</b>: (a + b)(a<sup>2</sup> − ab + b<sup>2</sup>) 을 펼치면 −a<sup>2</sup>b 와 +a<sup>2</sup>b, +ab<sup>2</sup> 과 −ab<sup>2</sup> 이 서로 지워지고 a<sup>3</sup> + b<sup>3</sup> 만 남아요.",
      "<b>세 항의 제곱</b>은 ‘각각의 제곱 3개’와 ‘둘씩 곱한 것의 2배 3개’예요. 두 번째 그림에서 같은 색이 2개씩인 까닭이에요."],
     ck: [["(a+b)**3", "a**3+3*a**2*b+3*a*b**2+b**3"], ["(a-b)**3", "a**3-3*a**2*b+3*a*b**2-b**3"], ["(a+b)*(a**2+2*a*b+b**2)", "(a+b)**3"], ["(a+b)*(a**2-a*b+b**2)", "a**3+b**3"], ["(a-b)*(a**2+a*b+b**2)", "a**3-b**3"], ["(a+b+c)**2", "a**2+b**2+c**2+2*a*b+2*b*c+2*c*a"]],
     tr: {p: "(2x + 1)<sup>3</sup> 을 전개하기", s: ["a = 2x, b = 1 로 봐요", "a<sup>3</sup> = (2x)<sup>3</sup> = 8x<sup>3</sup> (2도 세제곱!)", "3a<sup>2</sup>b = 3 · 4x<sup>2</sup> · 1 = 12x<sup>2</sup>, 3ab<sup>2</sup> = 3 · 2x · 1 = 6x, b<sup>3</sup> = 1"],
          ans: "8x<sup>3</sup> + 12x<sup>2</sup> + 6x + 1", at: "8*x**3+12*x**2+6*x+1", z: "expand((2*x+1)**3)"},
     v: [{id: "jeBRpOrBC9U", t: "대표적인 곱셈공식 증명하기 (1)", by: "EBSMath", min: "0:55", note: "중학교 공식 맛보기"},
         {id: "DaiBzFGaQC8", t: "대표적인 곱셈공식 증명하기 (2)", by: "EBSMath", min: "0:37", note: "이어서"},
         {id: "vrt6oCreY7M", t: "곱셈공식", by: "EBSi", min: "23:58", note: "정승제의 50일 수학"}]},
    {t: "곱셈공식의 변형", say: "합과 곱만 알면, 두 수를 따로 구하지 않아도 돼요.", th: ["더해서 6, 곱해서 4인 두 수가 있어요. 두 수를 구하지 않고 제곱의 합을 알 수 있을까요?", "알 수 있어요. 6<sup>2</sup> − 2 × 4 = 36 − 8 = 28. 왜 2 × 4 를 빼는지 아래 그림에서 확인해 보세요."],
     fig: ["cut"], key: ["a<sup>2</sup> + b<sup>2</sup> = (a + b)<sup>2</sup> − 2ab", "a<sup>2</sup> + b<sup>2</sup> = (a − b)<sup>2</sup> + 2ab", "a<sup>3</sup> + b<sup>3</sup> = (a + b)<sup>3</sup> − 3ab(a + b)", "a<sup>3</sup> − b<sup>3</sup> = (a − b)<sup>3</sup> + 3ab(a − b)"], b: [
      "새로 외울 공식이 아니에요. (a + b)<sup>2</sup> = a<sup>2</sup> + 2ab + b<sup>2</sup> 에서 2ab 를 반대쪽으로 옮긴 것뿐이에요.",
      "세제곱도 마찬가지예요. 3a<sup>2</sup>b + 3ab<sup>2</sup> = 3ab(a + b) 로 묶으면 (a + b)<sup>3</sup> = a<sup>3</sup> + b<sup>3</sup> + 3ab(a + b). 여기서 3ab(a + b) 를 옮겨요.",
      "문제를 만나면 <b>무엇이 주어졌는지</b> 먼저 봐요. 합 a + b 가 있으면 (a + b) 로 된 식을, 차 a − b 가 있으면 (a − b) 로 된 식을 골라요."],
     ck: [["a**3+b**3+3*a*b*(a+b)", "(a+b)**3"], ["(a+b)**2-2*a*b", "a**2+b**2"], ["(a-b)**2+2*a*b", "a**2+b**2"], ["(a+b)**3-3*a*b*(a+b)", "a**3+b**3"], ["(a-b)**3+3*a*b*(a-b)", "a**3-b**3"]],
     tr: {p: "a − b = 2, ab = 3 일 때 a<sup>2</sup> + b<sup>2</sup> 의 값 구하기", s: ["차가 주어졌으니 a<sup>2</sup> + b<sup>2</sup> = (a − b)<sup>2</sup> + 2ab 를 골라요", "2<sup>2</sup> + 2 · 3 = 4 + 6 = 10"],
          ans: "10", at: "10", z: "2**2+2*3"},
     v: [{id: "pnBOY1TxIC0", t: "곱셈공식의 변형(1)", by: "EBS 수학의 답", min: "8:46", note: "중학교 과정"},
         {id: "Ccr9KlYHjR8", t: "곱셈공식의 변형", by: "EBSi", min: "17:03", note: "정승제의 50일 수학"}]},
    {t: "다항식의 나눗셈 — 몫과 나머지", say: "초등학교 때 하던 세로 나눗셈과 방법이 같아요.", th: ["17 ÷ 5 를 ‘몫 2, 나머지 7’이라고 하면 왜 안 될까요?", "나머지 7이 5보다 커서 한 번 더 나눌 수 있으니까요. 다항식에서는 크기 대신 <b>차수</b>를 비교해요. 나머지의 차수가 나누는 식보다 낮아야 끝나요."],
     fig: ["div"], key: ["A = B × Q + R &nbsp;(R의 차수 &lt; B의 차수)"], b: [
      "17 ÷ 5 는 몫 3, 나머지 2 → 17 = 5 × 3 + 2. 다항식도 똑같이 <b>A = B × Q + R</b> 로 써요. (A 나뉘는 식, B 나누는 식, Q 몫, R 나머지)",
      "<b>멈추는 때</b>: 나머지 R의 차수가 나누는 식 B의 차수보다 <b>낮아지면</b> 멈춰요. 일차식으로 나누면 나머지는 상수예요.",
      "<b>순서</b>: ① 내림차순으로 쓰기 → ② 맨 앞 항끼리 나눠 몫 쓰기 → ③ 곱해서 빼기 → ④ 남은 식으로 반복",
      "그림은 (2x<sup>3</sup> + 3x<sup>2</sup> − x + 5) ÷ (x + 1) 이에요. 몫 2x<sup>2</sup> + x − 2, 나머지 7."],
     ck: [["(x+1)*(2*x**2+x-2)+7", "2*x**3+3*x**2-x+5"]],
     tr: {p: "(x<sup>3</sup> − 3x + 1) ÷ (x − 2) 의 몫과 나머지 구하기", s: ["x<sup>2</sup>항이 없어요. <b>0x<sup>2</sup> 자리를 비워 두고</b> x<sup>3</sup> + 0x<sup>2</sup> − 3x + 1 로 써요", "x<sup>2</sup> 을 곱해 빼면 2x<sup>2</sup> − 3x + 1", "2x 를 곱해 빼면 x + 1", "1 을 곱해 빼면 3 → 상수니까 멈춰요", "검산: (x − 2)(x<sup>2</sup> + 2x + 1) + 3 = x<sup>3</sup> − 3x + 1"],
          ans: "몫 x<sup>2</sup> + 2x + 1, 나머지 3", at: ["x**2+2*x+1", "3"], z: ["quo(x**3-3*x+1, x-2, x)", "rem(x**3-3*x+1, x-2, x)"]},
     v: []}
  ],
  drill: [
    {lv: 1, p: "(2x<sup>2</sup> − 3x + 1) + (x<sup>2</sup> + 5x − 4) − (3x<sup>2</sup> − x + 2) 를 간단히 하세요.",
     h: "빼는 괄호 안의 부호를 모두 바꾼 뒤, 동류항끼리 모아요.",
     s: ["x<sup>2</sup>항: 2 + 1 − 3 = 0", "x항: −3 + 5 + 1 = 3", "상수항: 1 − 4 − 2 = −5"],
     ans: "3x − 5", at: "3*x-5", z: "expand((2*x**2-3*x+1)+(x**2+5*x-4)-(3*x**2-x+2))"},
    {lv: 1, p: "(x − 2)<sup>3</sup> 을 전개하세요.",
     h: "(a − b)<sup>3</sup> = a<sup>3</sup> − 3a<sup>2</sup>b + 3ab<sup>2</sup> − b<sup>3</sup> 에 a = x, b = 2 를 넣어요.",
     s: ["x<sup>3</sup> − 3·x<sup>2</sup>·2 + 3·x·2<sup>2</sup> − 2<sup>3</sup>", "= x<sup>3</sup> − 6x<sup>2</sup> + 12x − 8"],
     ans: "x<sup>3</sup> − 6x<sup>2</sup> + 12x − 8", at: "x**3-6*x**2+12*x-8", z: "expand((x-2)**3)"},
    {lv: 1, p: "(x + 2)(x<sup>2</sup> − 2x + 4) 를 전개하세요.",
     h: "(a + b)(a<sup>2</sup> − ab + b<sup>2</sup>) 꼴이에요. a = x, b = 2.",
     s: ["a<sup>3</sup> + b<sup>3</sup> 공식에 a = x, b = 2 를 넣으면 x<sup>3</sup> + 8"],
     ans: "x<sup>3</sup> + 8", at: "x**3+8", z: "expand((x+2)*(x**2-2*x+4))"},
    {lv: 2, p: "(x + 2y − 1)<sup>2</sup> 을 전개하세요.",
     h: "(a + b + c)<sup>2</sup> 공식에서 a = x, b = 2y, c = −1.",
     s: ["제곱한 것끼리: x<sup>2</sup> + 4y<sup>2</sup> + 1", "곱의 2배: 2·x·2y + 2·2y·(−1) + 2·(−1)·x = 4xy − 4y − 2x", "모아서 x<sup>2</sup> + 4xy + 4y<sup>2</sup> − 2x − 4y + 1"],
     ans: "x<sup>2</sup> + 4xy + 4y<sup>2</sup> − 2x − 4y + 1", at: "x**2+4*x*y+4*y**2-2*x-4*y+1", z: "expand((x+2*y-1)**2)"},
    {lv: 2, p: "x + y = 4, xy = 2 일 때, x<sup>3</sup> + y<sup>3</sup> 의 값을 구하세요.",
     h: "x<sup>3</sup> + y<sup>3</sup> = (x + y)<sup>3</sup> − 3xy(x + y)",
     s: ["= 4<sup>3</sup> − 3·2·4", "= 64 − 24 = 40"],
     ans: "40", at: "40", z: "4**3-3*2*4"},
    {lv: 2, p: "x + <span class=\"hmsFr\"><i>1</i><i>x</i></span> = 3 일 때, x<sup>3</sup> + <span class=\"hmsFr\"><i>1</i><i>x<sup>3</sup></i></span> 의 값을 구하세요.",
     h: "a = x, b = <span class=\"hmsFr\"><i>1</i><i>x</i></span> 이라 두면 ab = 1 이에요. a<sup>3</sup> + b<sup>3</sup> = (a + b)<sup>3</sup> − 3ab(a + b)",
     s: ["x · <span class=\"hmsFr\"><i>1</i><i>x</i></span> = 1 이므로 ab = 1", "x<sup>3</sup> + <span class=\"hmsFr\"><i>1</i><i>x<sup>3</sup></i></span> = 3<sup>3</sup> − 3·1·3 = 27 − 9 = 18"],
     ans: "18", at: "18", z: "3**3-3*1*3"},
    {lv: 3, p: "2x<sup>3</sup> − 5x<sup>2</sup> + 3x − 4 를 x<sup>2</sup> − x + 1 로 나눈 몫과 나머지를 구하세요.",
     h: "맨 앞 항끼리 나눠 몫의 첫 항(2x)을 구하고, 2x × (x<sup>2</sup> − x + 1) 을 빼 보세요.",
     s: ["2x<sup>3</sup> ÷ x<sup>2</sup> = 2x → 2x(x<sup>2</sup> − x + 1) = 2x<sup>3</sup> − 2x<sup>2</sup> + 2x 를 빼면 −3x<sup>2</sup> + x − 4", "−3x<sup>2</sup> ÷ x<sup>2</sup> = −3 → −3(x<sup>2</sup> − x + 1) = −3x<sup>2</sup> + 3x − 3 을 빼면 −2x − 1", "−2x − 1 은 1차식(나누는 식보다 낮은 차수)이라 여기서 멈춰요", "검산: (x<sup>2</sup> − x + 1)(2x − 3) + (−2x − 1) = 2x<sup>3</sup> − 5x<sup>2</sup> + 3x − 4 ✔"],
     ans: "몫 2x − 3, 나머지 −2x − 1", at: ["2*x-3", "-2*x-1"], z: ["quo(2*x**3-5*x**2+3*x-4, x**2-x+1, x)", "rem(2*x**3-5*x**2+3*x-4, x**2-x+1, x)"]},
    {lv: 3, p: "다항식 A를 x + 2 로 나누었더니 몫이 x<sup>2</sup> − x + 3, 나머지가 5였습니다. A를 구하세요.",
     h: "A = (나누는 식) × (몫) + (나머지)",
     s: ["A = (x + 2)(x<sup>2</sup> − x + 3) + 5", "= x<sup>3</sup> − x<sup>2</sup> + 3x + 2x<sup>2</sup> − 2x + 6 + 5", "= x<sup>3</sup> + x<sup>2</sup> + x + 11"],
     ans: "x<sup>3</sup> + x<sup>2</sup> + x + 11", at: "x**3+x**2+x+11", z: "expand((x+2)*(x**2-x+3)+5)"}
  ],
  check: [
    {p: "(x + 1)(x<sup>2</sup> − x + 1) 을 전개하면?", ch: ["x<sup>3</sup> − 1", "x<sup>3</sup> + 1", "x<sup>3</sup> + 2x<sup>2</sup> + 1", "x<sup>3</sup> + x<sup>2</sup> + 1"], ok: 1,
     why: "(a + b)(a<sup>2</sup> − ab + b<sup>2</sup>) = a<sup>3</sup> + b<sup>3</sup> 에서 a = x, b = 1", at: "x**3+1", z: "expand((x+1)*(x**2-x+1))"},
    {p: "a + b = 5, ab = 3 일 때, a<sup>2</sup> + b<sup>2</sup> 의 값은?", ch: ["13", "16", "19", "22"], ok: 2,
     why: "a<sup>2</sup> + b<sup>2</sup> = (a + b)<sup>2</sup> − 2ab = 25 − 6 = 19", at: "19", z: "5**2-2*3"},
    {p: "x<sup>2</sup> + 3x − 2 를 x − 1 로 나눈 나머지는?", ch: ["−2", "0", "2", "4"], ok: 2,
     why: "x<sup>2</sup> + 3x − 2 = (x − 1)(x + 4) + 2 → 몫 x + 4, 나머지 2", at: "2", z: "rem(x**2+3*x-2, x-1, x)"}
  ],
  vid: [
    {id: "P5l2heNKK_U", t: "[고등예비과정 수학Ⅰ] 01강 다항식의 연산 (1)", by: "EBSi", min: "48:20", note: "교과서 순서로 한 강의"}
  ],
  find: "EBSi 다항식의 나눗셈 몫과 나머지"
};
