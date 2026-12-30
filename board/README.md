# board/ — 학교 업무판 서버 코드 (구글 Apps Script)

이 폴더의 `.gs` 파일을 **업무판 Apps Script 프로젝트에 파일 하나씩 붙여 넣어** 서버가 만들어집니다. 쌤 노트 사이트(GitHub Pages)와는 따로 움직이며, 서버 쪽을 바꾸면 Apps Script에서 **새 버전 배포**를 해야 합니다(순서는 `../인수인계.md` 5번, 새 학교 만들기는 `../BOARD_SETUP.md`).

## 이 폴더가 하는 약속
- 코드에는 **비밀번호·열쇠·시트 주소·배포 주소·학교 이름·실제 사람 정보가 없습니다.** 값은 Apps Script의 스크립트 속성(`PASSWORD`, `LIB_ADMIN`, `SCHOOL_NAME` …)과 시트·드라이브에 있습니다. 새 코드를 올릴 때도 그렇게 지켜 주세요.
- 학생 이름·상담 내용은 서버로 보내지 않습니다. 기기에서 **잠근 글자**만 받아 보관하고 서버는 풀 수 없게 만든 기능이 많습니다(`PLAN_*.md`의 각 기능 설명 참고).
- 저장소는 공개이므로, 새 파일을 넣기 전에 `grep -rnE "AKfycb|docs.google.com/spreadsheets|@.*\\.(com|kr)"` 같은 검색으로 주소·메일이 섞이지 않았는지 봅니다.

## 파일 → 일
| 파일 | 일 | 요청 이름(`doPost` 표) |
|---|---|---|
| `Code.gs` | 본체: 요청 나누기, 비밀번호 확인, 선생님별 보관함, 업무 시트, 의견 보내기, AI 묻기, 자료실(올린 자료), 의무연수, 교실 기기 열기, 짧은 주소, 수업 리모컨 빠른 길 | `week` `vinfo` `vreg` `vpull` `vpush` `vwipe` `ai*` `lib*` `fb` `r*` `go*` `tr*` `roomkey` |
| `DriveLib.gs` | 드라이브 자료실·내선번호(구글 쪽 파일 이름 「드라이브자료실」) | `drlist` `drsearch` `drget` `ext` |
| `Admin.gs` | 관리자·금고·변경 기록 | `adm*` `vlt*` |
| `SchoolSet.gs` | 학기초 세팅 공유 | `set*` |
| `RoomKey.gs` | 교실 기기 열쇠(`doPost` 맨 앞에서 `rkGate_` 호출) | `roomkey` |
| `RoomCast.gs` | 교실 전체 알림·기기 목록 | `rcput` `rcget` `rdev*` |
| `RoomPost.gs` | 교실 칠판 게시물 | `cp*` |
| `LunchGate.gs` | 급식 지도 | `lunch` |
| `Ask.gs` | 부탁함 | `ask*` |
| `Submit.gs` | 제출함 | `sb*` |
| `Feedback.gs` | 의견함(선생님 의견 답변·학생 건의함) | `fb2` `fbmine` `fblist` `fbset` |
| `Talk.gs` | 쌤비 이야기 | `talk*` |
| `Poll.gs` | 간단 설문·투표·희망 배정 | `poll*` `vote` `assign` |
| `ClassInfo.gs` | 교과 선생님용 학급 정보 · 컴시간 변동 공유 | `ci` |
| `RecForm.gs` | 생기부 도우미 구글 설문 | `rf` |
| `Booking.gs` | 상담 예약 | `book` |
| `GradeNote.gs` | 학년부 전달(담임·교실 칠판 조종례) | `gnote` |
| `Index.html` | 업무판 화면(주간·월간 표, 엑셀 내려받기·올리기, 쌤 노트 검색창 연결) — `Code.gs`의 `doGet`이 부름 | (화면) |
| `RemoteFast.gs` | **붙여 넣지 않음.** 같은 내용이 이미 `Code.gs` 아래쪽에 있음 | — |
| `관리자_금고_설정안내.md` | 관리자·금고 켜기 안내 | — |

- 파일 사이는 서로 부릅니다(예: 거의 모든 파일이 `Code.gs`의 `auth_`·`vSheet_`·`txt_`, `Admin.gs`의 `admNeed_`를 씀). 파일을 하나만 빼면 「… is not defined」 오류가 납니다.
- 올리기 전에 해당 파일의 `…_시험` 함수를 편집기에서 한 번 실행해 오류가 없는지 봅니다.

## 확인해 둔 것 (2026-12-30)
- `Code.gs`·`DriveLib.gs`는 그날 배포(버전 45)에 들어 있던 파일과 **바이트까지 같게** 옮겼습니다.
- `Admin` `Ask` `Booking` `ClassInfo` `Feedback` `Poll` `RoomPost` `SchoolSet` `Submit` `Talk`도 배포된 것과 같았습니다.
- `RoomCast` `LunchGate` `RoomKey` `RecForm`은 배포된 것과 줄·주석·들여쓰기가 조금 달랐습니다(함수 모양은 같아 보임). 다음 배포 때 어느 쪽이 기준인지 정해야 합니다.
- 화면 파일 `Index.html`(업무판 주간·월간 화면)도 옮겼습니다. 화면에 있던 학교 이름 두 곳(로그인 글자·미리보기 이름)만 「우리 학교」로 바꿨고 나머지는 한 글자도 다르지 않습니다. 실제 이름은 `SCHOOL_NAME` 속성에서 옵니다. 배포된 `Index.html`을 이 파일로 바꿀 때 학교 이름이 바뀌어 보이지 않는지(속성이 우선) 확인하세요.
