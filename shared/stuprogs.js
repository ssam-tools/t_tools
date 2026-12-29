/* 쌤 노트 · 학생 프로그램 목록 (v2.230) — 학생이 휴대폰으로 스스로 공부하는 프로그램을 여기 한 곳에만 적습니다.
   이 목록을 쓰는 곳 (한 줄만 더하면 둘 다 저절로 바뀜):
   · 🎒 학생 프로그램 화면(apps/stuprog) — 큰 QR · 인쇄용 · 크게 띄우기
   · 교실 칠판 📌 게시판 [목록] 아래 "학생 프로그램" 줄(shared/croom.js) — 누르면 QR이 A4로 크게
   p: 쌤 노트 맨 위 폴더에서 본 주소(공개 주소만 · 학생 정보·반 코드 없음) · s: 칠판에 쓰는 짧은 이름
   x: 학생 프로그램 화면의 교사용 단추 [이름, 학생 프로그램 화면에서 본 주소] · board:false 면 칠판 목록에서만 뺌 */
(function(){
  "use strict";
  window.TT_STUPROGS = [
    {id: "g", ic: "💪", s: "공부 Gym", n: "공부 Gym · 쌤비 PT", t: "공부 Gym", d: "하루 70분 · 7개 PT실(한국사 포함) · 중학교 마스터 12주", p: "apps/gym/",
     x: [["📊 반 현황판", "../gym/board.html"], ["🔗 반 코드·진도 링크", "../gym/board.html#link"], ["🖨️ 학생 안내문", "../gym/board.html#guide"]]},
    {id: "h", ic: "📐", s: "고1 수학", n: "고1 수학 미리 보기", t: "고1 수학 미리 보기", d: "공통수학1·2 · 기본 개념과 기본 문제 · 중3부터", p: "h1/",
     x: [["🖨️ 단원별 한 장 요약", "../hmath/study.html?preview=1"], ["📖 교사용 노트", "../hmath/"]]},
    {id: "m", ic: "🗺️", s: "개념지도", n: "중학 수학 개념지도", t: "중학 수학 개념지도", d: "개념지도 · 고1 3월 모의고사 유형맵", p: "apps/mstudy/", x: []},
    {id: "k", ic: "📖", s: "국어 근육", n: "국어 근육", t: "국어 근육", d: "긴 지문 빨리 읽고 이해 확인 · 수능 어휘", p: "apps/kread/",
     x: [["🖥️ 교실 함께 읽기", "../kread/teach.html?tab=room"], ["📥 결과 모으기", "../kread/teach.html?tab=res"]]},
    {id: "p", ic: "🎮", s: "수학 놀이터", n: "수학 놀이터", t: "수학 놀이터", d: "혼자 도전 · 퍼즐 16 + 생각 놀이 4 · 휴대폰용", p: "apps/play/?me=1",
     x: [["🖥️ 교실에서 다 함께 (전자칠판)", "../play/"]]},
    {id: "j", ic: "📝", s: "지당 노트", n: "지당 노트 · 쌤비 코치", t: "지당 노트", d: "지금 당장, 변화의 시작! · 목표 → 매일 한 줄 → 100일", p: "apps/jidang/",
     x: [["📊 지당 현황·선물 코드", "../gym/board.html#jd"]]}
  ];
  /* 주소 만들기: root = 쌤 노트 맨 위 폴더 주소(예: new URL("../../", location.href)) */
  window.TT_STUPROGS.url = function(x, root){ return new URL(x.p, root).href; };
})();
