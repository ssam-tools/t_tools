/**
 * 학생 설문 만들기 (쌤 노트 생기부 도우미 · 기록 가져오기용)
 * jidangmath가 Claude와 함께 제작
 *
 * 쓰는 법: script.google.com → 새 프로젝트 → 이 글 전체 붙여 넣기 → 저장 → 위쪽 함수 목록에서
 *          makeSurvey 고르고 [실행] → 권한 허용 → 아래 [실행 로그]에 나온 주소 두 개를 엽니다.
 *
 * - 학생 이름은 받지 않습니다. 학번(또는 번호)만 받습니다.
 * - 이메일도 모으지 않습니다.
 * - 응답은 새 구글 시트에 쌓이고, 그 시트를 내려받아 생기부 도우미 [📥 가져오기]에 넣으면 됩니다.
 * - 설문을 학생에게 보내는 일(링크 공유)은 선생님이 직접 합니다. 이 스크립트는 보내지 않습니다.
 */

// ▼ 필요하면 여기만 바꾸세요 ------------------------------------------------
var TITLE = '수학 활동 돌아보기';          // 설문 제목
var USE_HAKBUN = true;                      // true: 학번(예: 30307) · false: 번호만(한 반만 쓸 때)
// ▲ ---------------------------------------------------------------------------

function makeSurvey() {
  var form = FormApp.create(TITLE);
  form.setDescription(
    '이번 학기 수학 시간에 내가 한 일을 돌아보는 설문이에요.\n' +
    '이름은 쓰지 말고 ' + (USE_HAKBUN ? '학번' : '번호') + '만 적어 주세요.\n' +
    '느낀 점보다 "내가 실제로 한 일"을 구체적으로 적으면 좋아요.'
  );
  form.setCollectEmail(false);
  form.setAllowResponseEdits(false);
  form.setShowLinkToRespondAgain(false);
  form.setProgressBar(false);
  form.setConfirmationMessage('고마워요! 선생님이 잘 읽어 볼게요.');

  // 1. 학번 또는 번호 (숫자만)
  var no = form.addTextItem().setRequired(true);
  if (USE_HAKBUN) {
    no.setTitle('학번')
      .setHelpText('3학년 3반 7번이면 30307처럼 숫자 5자리로 적어요.')
      .setValidation(FormApp.createTextValidation()
        .setHelpText('숫자 5자리로 적어 주세요. 예: 30307')
        .requireNumberBetween(10101, 39999).build());
  } else {
    no.setTitle('번호')
      .setHelpText('내 번호만 숫자로 적어요. 예: 7')
      .setValidation(FormApp.createTextValidation()
        .setHelpText('번호를 숫자로 적어 주세요.')
        .requireNumberBetween(1, 50).build());
  }

  // 2~5. 문항 (기록 모으기 양식의 '학생 설문 문항' 시트와 같음)
  var Q = [
    ['이번 학기 가장 기억에 남는 수학 활동은 무엇인가요?', '예: 이차함수 그래프 모둠 탐구', false],
    ['그 활동에서 내가 실제로 한 일은 무엇인가요? (풀이, 발표, 만든 것)', '예: 그래프 4개를 직접 그려 꼭짓점이 어떻게 움직이는지 표로 정리하고 발표함', true],
    ['어려웠던 점은 무엇이고 어떻게 해결했나요?', '예: a 값이 음수일 때 헷갈려서 친구와 값을 바꿔 가며 그려 보고 이해함', true],
    ['새로 알게 된 점이나 더 탐구하고 싶은 것은?', '예: 포물선이 실제 분수대 물줄기에도 쓰이는지 알아보고 싶음', true]
  ];
  Q.forEach(function (q) {
    var item = q[2] ? form.addParagraphTextItem() : form.addTextItem();
    item.setTitle(q[0]).setHelpText(q[1]).setRequired(true);
  });

  // 응답 시트 (첫 열 '타임스탬프' → 생기부 도우미가 설문 응답으로 알아봄)
  var ss = SpreadsheetApp.create(TITLE + ' (응답)');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());

  Logger.log('✏️ 설문 고치기: ' + form.getEditUrl());
  Logger.log('📊 응답 시트: ' + ss.getUrl());
  Logger.log('학생에게 보낼 링크는 설문 고치기 화면의 [보내기]에서 선생님이 직접 복사하세요.');
}
