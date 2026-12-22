# tools/verify — 교과 정확성 자동 점검
- `dump_mathgen.js` + `check_mathgen.py` : 문항 생성기(shared/mathgen.js) 48영역 재풀이 검사. 사용법은 각 파일 머리말.
- `dump_combo.js` + `check_combo.py` : 종합·심화 학습지 틀(shared/mathgen_combo.js) 48개를 문제 글만 읽고 다시 풀어 검사(소문항 답·글자 깨짐·단원 이름·같은 씨앗 같은 문제). 새 틀은 SOLVERS 등록 후 통과해야 합니다.
- `dump_gym.js` + `check_gym.py` : 공부 Gym 수학 98유형 재풀이 검사(고정 문항은 형식만).
- `dump_play.js` + `check_play.py` : 수학 놀이터 학습지 14종(마방진·수 피라미드·카쿠로·성냥개비·좌표 점 잇기·24 만들기·4개의 4·한붓그리기·복면산·연산 미로·시저 암호·펜토미노·쌓기나무·확률 실험) 재풀이·답이 하나뿐인지 검사. 종류별로 나눠 돌리면 빠릅니다(카쿠로 80초).
- `dump_lab.js` + `check_lab.py` : 수학 실험실(shared/mathlab.js) 20개를 브라우저로 움직여 화면 수치·판정·그림 좌표를 파이썬으로 다시 계산해 대조(관찰 약 4,200개).
- `review_sheet.js` : 사람이 볼 글 확인표(검증_사람확인표.md) 자동 생성 + 전 과목 고정 문항 형식 검사.
- 방탈출 검사는 `apps/play/verify/`.
- 새 문항·영역을 만들면 여기에 등록하고 통과시킨 뒤 버전을 올립니다(PLAN_종합점검.md 1-2 점검표).
- 학생·교사 정보는 쓰지 않습니다.
