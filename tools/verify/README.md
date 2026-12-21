# tools/verify — 교과 정확성 자동 점검
- `dump_mathgen.js` + `check_mathgen.py` : 문항 생성기(shared/mathgen.js) 48영역 재풀이 검사. 사용법은 각 파일 머리말.
- `dump_gym.js` + `check_gym.py` : 공부 Gym 수학 98유형 재풀이 검사(고정 문항은 형식만).
- 방탈출 검사는 `apps/play/verify/`.
- 새 문항·영역을 만들면 여기에 등록하고 통과시킨 뒤 버전을 올립니다(PLAN_종합점검.md 1-2 점검표).
- 학생·교사 정보는 쓰지 않습니다.
