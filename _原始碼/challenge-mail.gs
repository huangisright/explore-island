/**
 * 挑戰拾光｜通知老師：第一份作答交來時寄一封，24 小時到了再寄一封。
 *
 * 只讀 chal/now（電視頁不登入也讀得到的那一份：題目、人數、時間），不碰學生姓名、作答和照片。
 *
 * 安裝一次就好（用要收信的那個 Google 帳號，現在是 kb5936@cnc.km.edu.tw）：
 *   1. https://script.google.com → 新專案，名稱「挑戰拾光 通知」，整個檔案貼進去，存檔。
 *   2. 上方函式選 setup，按「執行」，第一次會要授權（寄信給自己、連外部網址、建立定時執行），按允許。
 *   3. 收到「挑戰拾光：通知開好了」這封信就完成。之後每 10 分鐘自動檢查一次。
 * 要停掉：函式選 stop，按「執行」。
 */
const NOW = "https://firestore.googleapis.com/v1/projects/giftedmath-island/databases/(default)/documents/chal/now?key=AIzaSyADSoa44HY5q0mM42Ezuomw5FmnFRA5JRM";
const PAGE = "https://huangisright.github.io/explore-island/teacher.html#challenge";

function setup() {
  stop();
  ScriptApp.newTrigger("check").timeBased().everyMinutes(10).create();
  mail_("挑戰拾光：通知開好了", "之後第一份作答交來、以及 24 小時到了，都會寄信到這裡。");
  check();
}
function stop() { ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === "check") ScriptApp.deleteTrigger(t); }); }

function check() {
  const r = UrlFetchApp.fetch(NOW, { muteHttpExceptions: true });
  if (r.getResponseCode() === 404) return;                       // 還沒掛題目
  if (r.getResponseCode() !== 200) throw new Error("讀不到 chal/now：" + r.getResponseCode());
  const f = JSON.parse(r.getContentText()).fields, first = f.first && f.first.timestampValue;
  if (!first || (f.out && f.out.booleanValue) || (f.closed && f.closed.booleanValue)) return;   // 老師自己提早截止的不用再通知
  const rid = f.rid.stringValue, n = Number(f.count.integerValue), title = "第 " + f.no.integerValue + " 題《" + f.title.stringValue + "》";
  const due = new Date(new Date(first).getTime() + 24 * 60 * 60 * 1000), P = PropertiesService.getScriptProperties();
  const when = Utilities.formatDate(due, "Asia/Taipei", "M/d HH:mm");
  if (new Date() < due) {
    if (P.getProperty("first") === rid) return;
    mail_("挑戰拾光：有人交了", title + "收到第一份作答，倒數到 " + when + "。\n\n時間到會再通知。想先看：" + PAGE);
    P.setProperty("first", rid);
  } else {
    if (P.getProperty("due") === rid) return;
    mail_("挑戰拾光：時間到，等你看作答", title + "一共 " + n + " 份作答。\n\n到老師頁判定、寫一句話，再按「公布結果」：" + PAGE);
    P.setProperties({ first: rid, due: rid });
  }
}
function mail_(subject, body) { MailApp.sendEmail(Session.getEffectiveUser().getEmail(), subject, body); }
