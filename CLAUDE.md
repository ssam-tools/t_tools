# 쌤 노트 작업 약속 (Claude가 매번 읽는 파일)

## 버전 올리기
- `shared/tt.js` 의 `VERSION`, `version.json`, `sw.js` 의 `CACHE` 숫자를 함께 올립니다.
- 커밋 메시지 끝에 `(vX.Y.Z)` 를 적습니다 — 제작 히스토리 '모든 버전' 탭이 이 기록으로 만들어집니다.

## 🕰️ 제작 히스토리 (history/)
맨 아래 제작자 표기를 누르면 열리는 화면입니다. 제작자(jidangmath)가 "어떻게 만들어 왔는지" 나중에 볼 수 있게 남깁니다.

**큰 변화라고 보는 것** (하나라도 맞으면):
1. 새 메뉴·새 학생 프로그램·새 교과 팩이 생김
2. 첫 화면이나 화면 구조가 눈에 띄게 바뀜
3. PLAN_*.md 하나를 끝까지 마침
4. 앞자리(major) 또는 가운데 자리(minor) 버전을 올리면서 사용자가 새 기능이라고 느낄 변화

**큰 변화일 때 할 일** — `version.json` 에 `big` 을 적어 올리기만 하면 됩니다:
```json
{"v": "2.40.0", "note": "한 줄 요약",
 "big": {"emoji": "🧪", "title": "짧은 제목", "sum": "한 문장 설명",
         "pts": ["바뀐 점 1", "바뀐 점 2", "바뀐 점 3"],
         "page": "index.html?ui=ssambi", "phone": false}}
```
- 올리면 GitHub Actions(`.github/workflows/history.yml`)가 그 화면(`page`)을 찍어 `history/shots/` 에 넣고 `history/auto.json` 에 기록합니다.
- 학생용 화면이면 `"page": "apps/gym/index.html", "phone": true`.
- 다음 버전을 올릴 때는 `big` 을 지워도 됩니다(이미 기록된 버전은 다시 기록하지 않음).
- `history/` 폴더는 Actions가 관리하므로 직접 고치지 않습니다. 예외: 지난 기록을 다듬을 때는 `history/data.js` 를 고칩니다.
- 그림에는 개인정보가 없어야 합니다(자료 없이 처음 연 화면만 찍음).

## 📘 쌤 노트 안내서 (apps/guide/) — 바꿀 때마다 함께
- **저절로 되는 것**: 메뉴 지도 쪽(shared/tools.js의 TT_MENUS·TT_TOOLS·TT_CLASS_FLOW로 그림) · 새로 바뀐 것 쪽(history/) · 큰 변화(`big`) 때 설명서 그림 다시 찍기와 점검 요약(Actions → `.github/scripts/guide_auto.py`).
- **Claude가 버전을 올릴 때 함께 할 것**: 바꾼 화면을 설명하는 쪽이 `apps/guide/pages.js`에 있으면 그 쪽의 글(sum·pt·tip·open)도 같은 커밋에서 고칩니다. 새 메뉴·도구가 생기면 메뉴 지도에는 저절로 나오고, 자주 쓰는 화면이면 쪽을 하나 더합니다(그림은 견본 모드 1440×900, 휴대폰 390×844 ×1.5).
- 메뉴를 옮길 때는 tools.js 한 곳만 고칩니다(왼쪽 메뉴·메뉴 화면·설명서 메뉴 지도가 함께 바뀜). 수업 메뉴 차례는 `TT_CLASS_FLOW`.

## 개인정보
- 학생·교사 실제 정보, 백업 파일(*.json 백업)은 저장소에 올리지 않습니다.

## 이름 겹침 점검 (v2.154.2에서 겪음)
- 설정 화면의 `data-sk`가 홈 바로가기(short.js)의 같은 이름과 겹쳐 단추가 안 눌렸고, 전역 `.stp`가 말로 기록의 `.stp`를 덮었습니다.
- 새 화면의 CSS 클래스·`data-` 속성 이름은 쓰기 전에 `grep -rn "<이름>" shared apps`로 겹치는지 보고, 겹치면 화면 접두(`stp…`, `egm…`)를 붙입니다. 전역 `shared/*.css`에는 화면 전용 규칙을 접두 없이 넣지 않습니다.

## 이모지 금지 — 선 아이콘만 (v2.236.0 이후)
- 선생님 화면의 단추·칩·머리줄·메뉴·안내 글머리에는 이모지(🧩📝🔒✅⚠️ 등)를 쓰지 않습니다. `TT_SBART.icon(이름, 크기)` 선 아이콘을 쓰고, 없으면 `shared/sbart.js` 의 `ICONS` 에 굵기 1.8로 더합니다. 자세한 기준은 스킬 ssam-note-ui-style 5번.
- 허용: 사용자가 적은 글 안의 이모지, 인쇄물·학생 놀이 본문(그 줄 끝에 `emoji-ok`).
- 자동 점검: `python3 .github/scripts/emoji_check.py` (PR마다 Actions 실행). 파일별 개수가 `.github/emoji_baseline.json` 보다 늘면 실패합니다. 옛 이모지를 선 아이콘으로 바꾼 뒤에는 `--update` 로 기준표를 낮춥니다(올리지 않기).
- 화면 글(innerHTML·HTML) 속에서는 이모지 대신 `<i class=tti data-ic=이름></i>` 자리표를 씁니다(shared/icfill.js 가 선 아이콘으로 채움 · 따옴표 없이 어느 문자열에도 안전). 옛 이모지를 한꺼번에 바꿀 때는 `python3 .github/scripts/emoji_to_icon.py 파일…`.
- 교실 칠판(교실 화면)도 점검에 포함됩니다(2026-12-30 지당 결정). 학생 프로그램·수학 놀이터는 점검 밖(그대로 두기로 함).
- 새 화면을 만들기 전에 이 절과 ui-style 스킬을 먼저 읽습니다. 만든 뒤에는 위 점검을 돌려 통과해야 합니다.
