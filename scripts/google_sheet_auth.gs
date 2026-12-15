// Google Apps Script (확장 프로그램 > Apps Script 에 붙여넣고 웹 앱으로 배포)
// 시트 '비밀번호' 헤더 권장: 아이디 | 비번 | 활동명 | 가입일 | 최근로그인 일자
// (또는 아이디 | 비번 | 가입일 | 최근로그인 일자 | 활동명)
function doPost(e) {
  var body = JSON.parse(e.postData.contents || "{}");
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var action = String(body.action || "register");

  if (action === "syncUsage") {
    return handleSyncUsage(ss, body);
  }

  var sheet = ss.getSheetByName("비밀번호");
  if (!sheet) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: "비밀번호 시트를 찾을 수 없습니다." }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  var id = String(body.id || "").trim();
  var values = sheet.getDataRange().getValues();
  var headers = (values[0] || []).map(function (h) { return String(h || "").trim(); });

  function findCol(name, fallbackIdx) {
    var idx = headers.indexOf(name);
    return idx >= 0 ? idx : fallbackIdx;
  }

  var colId = findCol("아이디", 0);
  var colPw = findCol("비번", 1);
  var colJoined = findCol("가입일", 2);
  var colLastLogin = findCol("최근로그인 일자", 3);
  var colNick = findCol("활동명", 4);

  if (action === "updateLastLogin") {
    var loginAt = String(body.lastLogin || "");
    for (var i = 1; i < values.length; i++) {
      if (String(values[i][colId] || "").trim() === id) {
        sheet.getRange(i + 1, colLastLogin + 1).setValue(loginAt);
        return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
      }
    }
    return ContentService.createTextOutput(JSON.stringify({ ok: false })).setMimeType(ContentService.MimeType.JSON);
  }

  var pw = String(body.pw || "").trim();
  var nickname = String(body.nickname || "").trim();
  var joinedAt = String(body.joinedAt || "");
  var lastLogin = String(body.lastLogin || joinedAt);

  if (!id || !pw) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: "아이디와 비밀번호가 필요합니다." }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  for (var r = 1; r < values.length; r++) {
    if (String(values[r][colId] || "").trim() === id) {
      return ContentService.createTextOutput(JSON.stringify({ ok: false, error: "이미 사용 중인 아이디입니다." }))
        .setMimeType(ContentService.MimeType.JSON);
    }
  }

  var maxCol = Math.max(colId, colPw, colJoined, colLastLogin, colNick) + 1;
  var newRow = new Array(maxCol).fill("");
  newRow[colId] = id;
  newRow[colPw] = pw;
  newRow[colJoined] = joinedAt;
  newRow[colLastLogin] = lastLogin;
  if (nickname) newRow[colNick] = nickname;

  sheet.appendRow(newRow);
  return ContentService.createTextOutput(JSON.stringify({ ok: true, userId: id, nickname: nickname }))
    .setMimeType(ContentService.MimeType.JSON);
}

// '데이터 정보' 시트에 유저별 암기율 및 퀴즈 풀이 횟수 저장 (Upsert)
function handleSyncUsage(ss, body) {
  var sheet = ss.getSheetByName("데이터 정보");
  if (!sheet) {
    sheet = ss.insertSheet("데이터 정보");
  }

  var headers = ["아이디", "활동명", "기관/과정", "급수", "데이/단원", "암기한 수", "전체 수", "암기율(%)", "퀴즈 풀이 횟수", "최근 학습일시"];
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
  }

  var id = String(body.id || "").trim();
  if (!id) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: "아이디가 필요합니다." }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  var nickname = String(body.nickname || "").trim();
  var org = String(body.org || "").trim();
  var grade = String(body.grade || "").trim();
  var day = String(body.day || "").trim();
  var doneCount = Number(body.doneCount || 0);
  var totalCount = Number(body.totalCount || 0);
  var percent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : Number(body.percent || 0);
  var quizIncrement = Number(body.quizIncrement || 0);
  var lastStudied = String(body.lastStudied || Utilities.formatDate(new Date(), "Asia/Seoul", "yyyy-MM-dd HH:mm:ss"));

  var values = sheet.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    if (
      String(values[i][0] || "").trim() === id &&
      String(values[i][2] || "").trim() === org &&
      String(values[i][3] || "").trim() === grade &&
      String(values[i][4] || "").trim() === day
    ) {
      var prevQuizCount = Number(values[i][8] || 0);
      var nextQuizCount = prevQuizCount + quizIncrement;
      sheet.getRange(i + 1, 2, 1, 9).setValues([[
        nickname || values[i][1],
        org,
        grade,
        day,
        doneCount,
        totalCount,
        percent + "%",
        nextQuizCount,
        lastStudied
      ]]);
      return ContentService.createTextOutput(JSON.stringify({ ok: true, quizCount: nextQuizCount }))
        .setMimeType(ContentService.MimeType.JSON);
    }
  }

  sheet.appendRow([
    id,
    nickname,
    org,
    grade,
    day,
    doneCount,
    totalCount,
    percent + "%",
    quizIncrement,
    lastStudied
  ]);

  return ContentService.createTextOutput(JSON.stringify({ ok: true, quizCount: quizIncrement }))
    .setMimeType(ContentService.MimeType.JSON);
}
