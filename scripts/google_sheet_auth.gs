// Google Apps Script (확장 프로그램 > Apps Script 에 붙여넣고 웹 앱으로 배포)
// 시트 '비밀번호' 헤더 권장: 아이디 | 비번 | 활동명 | 가입일 | 최근로그인 일자
// (또는 아이디 | 비번 | 가입일 | 최근로그인 일자 | 활동명)
function doPost(e) {
  var body = JSON.parse(e.postData.contents || "{}");
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("비밀번호");
  if (!sheet) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: "비밀번호 시트를 찾을 수 없습니다." }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  var action = String(body.action || "register");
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
