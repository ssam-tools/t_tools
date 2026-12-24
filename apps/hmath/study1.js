/* 📐 고1 수학 노트 · 학생용 공부 자료 (공통수학1) — study.html 이 읽습니다. 교사용 자료(data.js)와 같은 열쇠("책.단원.소단원")를 씁니다.
   소단원 칸: open(선생님 검토 끝 → true일 때만 학생에게 열림) · pre(먼저 확인 2문제, 4지선다) · learn(개념 카드) · drill(기본 문제, 스스로 채점)
              check(스스로 확인 3문제, 4지선다) · vid(공개 영상: 공식 EBSi 채널만, 확인한 것만) · find(영상 찾기 검색어)
   문제 칸: p(문제) · h(힌트) · s(풀이 단계) · ans(답, 화면용 HTML) · at(답 식 — 검사용 글) · z(문제를 다시 푼 파이썬 식 — 검사용)
   검사: python3 -I tools/verify/check_hmstudy.py  (node tools/verify/dump_hmstudy.js 로 먼저 내보냄)
   수식은 HTML(<sup> 등)로 적습니다. 이 파일은 공개 저장소에 올라가므로 학생·교사 이름 같은 개인정보를 적지 않습니다.
   jidangmath가 Claude와 함께 제작 */
window.HMSTUDY = window.HMSTUDY || {};
window.HMSTUDY["c1.poly.op"] = {
  open: false,
  goal: "다항식을 정리하고, 더하고 빼고 곱하고 나눌 수 있어요. 곱셈공식을 세제곱까지 알아요.",
  pre: [
    {p: "(3x − 2)<sup>2</sup> 을 전개하면?", ch: ["9x<sup>2</sup> − 4", "9x<sup>2</sup> − 6x + 4", "9x<sup>2</sup> − 12x + 4", "3x<sup>2</sup> − 12x + 4"], ok: 2,
     why: "(a − b)<sup>2</sup> = a<sup>2</sup> − 2ab + b<sup>2</sup> 에서 a = 3x, b = 2 → 9x<sup>2</sup> − 12x + 4", at: "9*x**2-12*x+4", z: "expand((3*x-2)**2)", fix: "FACT"},
    {p: "(2x<sup>2</sup> − 4x) ÷ 2x 를 계산하면?", ch: ["x − 2", "x<sup>2</sup> − 2", "x − 4", "2x − 2"], ok: 0,
     why: "각 항을 2x로 나눠요: 2x<sup>2</sup> ÷ 2x = x, −4x ÷ 2x = −2", at: "x-2", z: "cancel((2*x**2-4*x)/(2*x))", fix: "POLY"}
  ],
  learn: [
    {t: "다항식을 정리하는 법", b: [
      "<b>항</b>: 더하기로 이어진 덩어리 하나하나 · <b>차수</b>: 문자가 곱해진 개수 · <b>계수</b>: 문자 앞의 수",
      "<b>내림차순</b>: 차수가 큰 항부터 · <b>오름차순</b>: 작은 항부터. 예) 3x − 2 + x<sup>3</sup> → x<sup>3</sup> + 3x − 2 (내림차순)",
      "문자가 둘 이상이면 <b>한 문자에 대해</b> 정리해요. x<sup>2</sup> + xy + 2y<sup>2</sup> + x 를 x에 대해 내림차순으로 정리하면 x<sup>2</sup> + (y + 1)x + 2y<sup>2</sup>",
      "중학교에서 배운 동류항 계산 그대로예요. 달라지는 건 ‘문자가 여러 개’일 때 어느 문자를 기준으로 볼지 정한다는 것뿐!"]},
    {t: "더하고, 빼고, 곱하기", b: [
      "더하기·빼기: <b>동류항끼리</b> 모아 계산해요. 괄호 앞이 −이면 괄호 안의 부호가 모두 바뀌어요.",
      "곱하기: <b>분배법칙</b>으로 하나씩 곱해서 풀고, 동류항을 정리해요. 지수법칙 a<sup>m</sup> × a<sup>n</sup> = a<sup>m+n</sup>",
      "다항식도 수처럼 교환·결합·분배법칙이 성립해서 순서를 바꿔 편한 쪽으로 계산해도 돼요."]},
    {t: "곱셈공식 — 고1에서 늘어나는 것", b: [
      "중학교: (a ± b)<sup>2</sup> = a<sup>2</sup> ± 2ab + b<sup>2</sup>, (a + b)(a − b) = a<sup>2</sup> − b<sup>2</sup>",
      "<b>세제곱</b>: (a + b)<sup>3</sup> = a<sup>3</sup> + 3a<sup>2</sup>b + 3ab<sup>2</sup> + b<sup>3</sup> · (a − b)<sup>3</sup> = a<sup>3</sup> − 3a<sup>2</sup>b + 3ab<sup>2</sup> − b<sup>3</sup>",
      "<b>합·차의 세제곱</b>: (a + b)(a<sup>2</sup> − ab + b<sup>2</sup>) = a<sup>3</sup> + b<sup>3</sup> · (a − b)(a<sup>2</sup> + ab + b<sup>2</sup>) = a<sup>3</sup> − b<sup>3</sup>",
      "<b>세 항</b>: (a + b + c)<sup>2</sup> = a<sup>2</sup> + b<sup>2</sup> + c<sup>2</sup> + 2ab + 2bc + 2ca",
      "외우기 전에 한 번 직접: (a + b)<sup>3</sup> = (a + b)(a + b)<sup>2</sup> = (a + b)(a<sup>2</sup> + 2ab + b<sup>2</sup>) 를 분배법칙으로 펼치면 공식이 나와요. 공식은 ‘펼친 결과를 모아 둔 것’이에요."]},
    {t: "곱셈공식의 변형 — 문제에서 가장 많이 써요", b: [
      "a<sup>2</sup> + b<sup>2</sup> = (a + b)<sup>2</sup> − 2ab = (a − b)<sup>2</sup> + 2ab",
      "a<sup>3</sup> + b<sup>3</sup> = (a + b)<sup>3</sup> − 3ab(a + b) · a<sup>3</sup> − b<sup>3</sup> = (a − b)<sup>3</sup> + 3ab(a − b)",
      "합(a + b)과 곱(ab)만 알면 a, b를 따로 구하지 않고도 값을 구할 수 있어요.",
      "예) a + b = 5, ab = 3 이면 a<sup>2</sup> + b<sup>2</sup> = 25 − 6 = 19"]},
    {t: "다항식의 나눗셈 — 몫과 나머지", b: [
      "정수 나눗셈처럼 <b>A = B × Q + R</b> (A: 나뉘는 식, B: 나누는 식, Q: 몫, R: 나머지). 나머지 R의 차수는 B의 차수보다 작아야 멈춰요.",
      "세로 나눗셈: ① 두 식을 내림차순으로, 빠진 차수는 0 자리 만들기 ② 맨 앞 항끼리 나눠 몫을 쓰기 ③ 몫 × 나누는 식을 빼기 ④ 남은 식으로 반복",
      "예) (2x<sup>3</sup> + 3x<sup>2</sup> − x + 5) ÷ (x + 1) → 몫 2x<sup>2</sup> + x − 2, 나머지 7",
      "검산: (x + 1)(2x<sup>2</sup> + x − 2) + 7 = 2x<sup>3</sup> + 3x<sup>2</sup> − x + 5 ✔"]}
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
    {lv: 2, p: "x + 1/x = 3 일 때, x<sup>3</sup> + 1/x<sup>3</sup> 의 값을 구하세요.",
     h: "a = x, b = 1/x 라 두면 ab = 1 이에요. a<sup>3</sup> + b<sup>3</sup> = (a + b)<sup>3</sup> − 3ab(a + b)",
     s: ["x · (1/x) = 1 이므로", "x<sup>3</sup> + 1/x<sup>3</sup> = 3<sup>3</sup> − 3·1·3 = 27 − 9 = 18"],
     ans: "18", at: "18", z: "3**3-3*1*3"},
    {lv: 3, p: "2x<sup>3</sup> − 5x<sup>2</sup> + 3x − 4 를 x<sup>2</sup> − x + 1 로 나눈 몫과 나머지를 구하세요.",
     h: "맨 앞 항끼리 나눠 몫의 첫 항(2x)을 구하고, 2x × (x<sup>2</sup> − x + 1) 을 빼 보세요.",
     s: ["2x<sup>3</sup> ÷ x<sup>2</sup> = 2x → 2x(x<sup>2</sup> − x + 1) = 2x<sup>3</sup> − 2x<sup>2</sup> + 2x 를 빼면 −3x<sup>2</sup> + x − 4", "−3x<sup>2</sup> ÷ x<sup>2</sup> = −3 → −3(x<sup>2</sup> − x + 1) = −3x<sup>2</sup> + 3x − 3 을 빼면 −2x − 1", "−2x − 1 은 1차식(나누는 식보다 낮은 차수)이라 여기서 멈춰요", "검산: (x<sup>2</sup> − x + 1)(2x − 3) + (−2x − 1) = 2x<sup>3</sup> − 5x<sup>2</sup> + 3x − 4 ✔"],
     ans: "몫 2x − 3, 나머지 −2x − 1", at: ["2*x-3", "-2*x-1"], z: ["quo(2*x**3-5*x**2+3*x-4, x**2-x+1, x)", "rem(2*x**3-5*x**2+3*x-4, x**2-x+1, x)"]},
    {lv: 3, p: "다항식 A를 x + 2 로 나누었더니 몫이 x<sup>2</sup> − x + 3, 나머지가 5 였습니다. A를 구하세요.",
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
    {id: "0gSEOaoHMsY", t: "다항식의 덧셈과 곱셈 — 정승제의 고1 수학 개념 끝장내기", by: "EBSi", min: "11:42", note: "정리·덧셈·곱셈"},
    {id: "vrt6oCreY7M", t: "곱셈공식 — 정승제의 50일 수학", by: "EBSi", min: "23:58", note: "곱셈공식 천천히"},
    {id: "Ccr9KlYHjR8", t: "곱셈공식의 변형 — 정승제의 50일 수학", by: "EBSi", min: "17:03", note: "a²+b² = (a+b)² − 2ab 같은 변형"},
    {id: "P5l2heNKK_U", t: "[고등예비과정 수학Ⅰ] 01강 다항식의 연산(1)", by: "EBSi", min: "48:20", note: "교과서 순서로 길게"}
  ],
  find: "EBSi 다항식의 나눗셈 몫과 나머지"
};
