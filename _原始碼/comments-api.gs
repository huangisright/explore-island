/**
 * 課程評語系統 後端（Google Apps Script，資料存在這份試算表）
 * 前端：comments.html（老師用學校 Google 帳號登入，和 TRML 同一個 Firebase 專案 giftedmath-island）
 *
 * 部署步驟（只要做一次）：
 *   1. 新建一份 Google 試算表（例如「資優班課程評語」）→ 擴充功能 → Apps Script。
 *   2. 把這個檔案的內容整個貼到 Code.gs，儲存。
 *   3. 上方函式選單選 setup → 執行，依指示授權。試算表會長出所有工作表，
 *      「老師帳號」會先放入您自己（管理者）。
 *   4. 部署 → 新增部署作業 → 類型「網頁應用程式」
 *      執行身分：我；誰可以存取：所有人 → 部署，複製網址（…/exec）。
 *   5. 把網址貼到 comments.html 開頭的 CM_API。
 *   之後改了這個檔案：部署 → 管理部署作業 → 編輯（鉛筆）→ 版本選「新版本」→ 部署（網址不變）。
 *
 * 安全性：每個請求都帶 Firebase 的 ID token（後端向 Google 驗證後取得 email），
 * 或老師的個人登入代碼（「老師帳號」工作表的「代碼」欄，8 碼、錯太多次會暫停）。
 * 只有「老師帳號」工作表裡的人（或試算表擁有者）能讀寫；只有該課程的授課老師能寫那門課的評語。
 * 課程的授課老師欄可以寫 Email 或姓名（和「老師帳號」的姓名一樣）。
 * 學生資料只在這份試算表裡，不在公開的程式碼中。
 * 「晤談紀錄」只回傳給寫的人自己，管理者在網頁上也讀不到別人的；但能打開這份試算表的人看得到全部，請不要把試算表分享出去。
 */

var FIREBASE_API_KEY = 'AIzaSyADSoa44HY5q0mM42Ezuomw5FmnFRA5JRM';   // giftedmath-island（本來就公開在網頁上，不是密碼）
var SITE_REFERER = 'https://huangisright.github.io/';

var SHEETS = {
  settings: { name: '設定', headers: ['項目', '值', '說明'] },
  teachers: { name: '老師帳號', headers: ['Email', '姓名', '角色', '代碼'] },
  courses: { name: '課程', headers: ['學年', '課程名稱', '學期', '班別', '授課老師Email', '順序'] },
  students: { name: '學生', headers: ['學年', '班別', '姓名', '順序'] },
  enroll: { name: '修課', headers: ['學年', '班別', '姓名', '課程名稱', '學期', '狀態', '指導老師'] },
  comments: { name: '評語', headers: ['學年', '班別', '姓名', '課程名稱', '學期', '評語', '狀態', '最後編輯者', 'Email', '更新時間'] },
  phrases: { name: '片語庫', headers: ['面向', '程度', '片語', '適用課程'] },
  history: { name: '歷年評語', headers: ['學年', '班別', '姓名', '課程名稱', '學期', '評語'] },
  notes: { name: '晤談紀錄', headers: ['編號', '學年', '班別', '姓名', '日期', '主題', '談話內容', '後續', '記錄者', '記錄者帳號', '建立時間', '更新時間'] }
};

var DEFAULT_SETTINGS = [
  ['學年', '115', '目前填寫的學年'],
  ['預設學期', '上學期', '首頁預設顯示的學期'],
  ['繳交期限', '', '例如 1/15（五），顯示在老師首頁'],
  ['建議字數下限', '40', '低於時提醒（不會擋）'],
  ['建議字數上限', '150', '高於時提醒（不會擋）'],
  ['班別順序', '七年級,八年級,九年級,語資', ''],
  ['文件標題', '{學年}金城國中 數理資優班 特殊需求課程學習評量紀錄', '匯出 Word 檔每位學生的標題'],
  ['文件標題:語資', '{學年}金城國中 語文資優生 校本資優課程學習評量紀錄', '個別班別的標題：項目寫「文件標題:班別」'],
  ['自動提醒', '開', '開／關。開了之後，系統會在期限前幾天寄 email 給還沒寫完的老師（要先在 Apps Script 執行一次 enableReminders）'],
  ['提醒天數', '7,3,1', '期限前幾天寄提醒，用逗號分開'],
  ['首次登入碼', '', '全體老師共用。老師第一次用學校 Google 帳號登入時輸入這組碼和姓名，就會登記成老師；之後直接用 Google 登入。空白＝不開放自行登記'],
  ['網頁網址', 'https://huangisright.github.io/explore-island/comments.html', '提醒信裡的連結']
];

// ---------- 小工具 ----------

function str_(v) {
  if (v instanceof Date) return v.toISOString();
  return String(v === null || v === undefined ? '' : v).trim();
}
function normSem_(s) { s = str_(s); return /上/.test(s) ? '上學期' : /下/.test(s) ? '下學期' : s; }
function clean_(s) { return str_(s).replace(/[\/\\#?\s]+/g, '_').replace(/_{2,}/g, '_'); }
function cid_(y, name, sem) { return clean_(y + '-' + name + '-' + normSem_(sem)); }
function sid_(y, grade, name) { return clean_(y + '-' + grade + '-' + name); }
/** 授課老師欄：Email 或姓名，用逗號、頓號或空白分開；比對時不分大小寫 */
function teacherKeys_(s) {
  return str_(s).split(/[,，;；、\s]+/).map(function (x) { return x.trim().toLowerCase(); }).filter(String);
}

function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }

function sheet_(key) {
  var def = SHEETS[key], ss = ss_();
  var sh = ss.getSheetByName(def.name);
  if (!sh) {
    sh = ss.insertSheet(def.name);
    sh.getRange(1, 1, 1, def.headers.length).setValues([def.headers]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange(1, 1, sh.getMaxRows(), def.headers.length).setNumberFormat('@');
  } else if (sh.getLastColumn() < def.headers.length) {   // 舊版工作表少了新欄位（例如「代碼」）就補上標題
    sh.getRange(1, 1, 1, def.headers.length).setValues([def.headers]).setFontWeight('bold');
  }
  return sh;
}

// ---------- 讀取快取：試算表每讀一張要 0.3～0.5 秒，讀取類的動作改從 CacheService 拿 ----------
// 每次寫入（任何非讀取動作、或有人直接改試算表）就換一個 gen，舊快取自動作廢；
// 快取裡記著讀取「開始時」的 gen，所以讀到一半有人寫入，也不會把舊資料當成新的存起來。
var RC_ = null;      // 這次請求的快取狀態；null = 不用快取（寫入動作一律直接讀試算表）
var RC_TTL = 600;
function rcStart_() {
  var c = CacheService.getScriptCache(), keys = ['gen'];
  Object.keys(SHEETS).forEach(function (k) { keys.push('rows:' + k); });
  var got = {};
  try { got = c.getAll(keys) || {}; } catch (e) {}
  var gen = got.gen;
  if (!gen) { gen = Utilities.getUuid(); try { c.put('gen', gen, 21600); } catch (e) {} }
  RC_ = { c: c, gen: gen, got: got, memo: {} };
}
function rcBump_() {
  try { CacheService.getScriptCache().put('gen', Utilities.getUuid(), 21600); } catch (e) {}
}
/** 有人直接在試算表上修改：讓快取作廢（簡單觸發器，不需要另外授權） */
function onEdit() { rcBump_(); }

/** 整張表讀成物件陣列（每列帶 _row = 試算表列號）。讀取動作會用快取，呼叫端不要改回傳的物件。 */
function rows_(key) {
  if (RC_) {
    if (RC_.memo[key]) return RC_.memo[key];
    var hit = RC_.got['rows:' + key];
    if (hit) {
      try {
        var h = JSON.parse(hit);
        if (h.g === RC_.gen) {
          var ks = []; for (var i = 0; i < h.n; i++) ks.push('rows:' + key + ':' + h.g + ':' + i);
          var parts = RC_.c.getAll(ks), txt = '';
          for (var i2 = 0; i2 < ks.length; i2++) { if (parts[ks[i2]] == null) { txt = null; break; } txt += parts[ks[i2]]; }
          if (txt !== null) return (RC_.memo[key] = JSON.parse(txt));
        }
      } catch (e) {}
    }
    var fresh = rowsRaw_(key), js = JSON.stringify(fresh), put = {}, n = 0;
    for (var p = 0; p < js.length; p += 30000) put['rows:' + key + ':' + RC_.gen + ':' + (n++)] = js.slice(p, p + 30000);   // 一格上限 100KB，中文一字 3 bytes
    put['rows:' + key] = JSON.stringify({ g: RC_.gen, n: n });
    if (n <= 20) { try { RC_.c.putAll(put, RC_TTL); } catch (e) {} }
    return (RC_.memo[key] = fresh);
  }
  return rowsRaw_(key);
}
function rowsRaw_(key) {
  var def = SHEETS[key], sh = sheet_(key), last = sh.getLastRow();
  if (last < 2) return [];
  var vals = sh.getRange(2, 1, last - 1, def.headers.length).getValues(), out = [];
  for (var i = 0; i < vals.length; i++) {
    var o = { _row: i + 2 }, any = false;
    for (var j = 0; j < def.headers.length; j++) { o[def.headers[j]] = str_(vals[i][j]); if (o[def.headers[j]]) any = true; }
    if (any) out.push(o);
  }
  return out;
}
function append_(key, list) {
  if (!list.length) return;
  var sh = sheet_(key);
  sh.getRange(sh.getLastRow() + 1, 1, list.length, list[0].length).setNumberFormat('@').setValues(list);
}
function writeRow_(key, row, values) {
  sheet_(key).getRange(row, 1, 1, values.length).setNumberFormat('@').setValues([values]);
}
/** 由下往上刪列，避免列號跑掉 */
function deleteRows_(key, rowNums) {
  var sh = sheet_(key);
  rowNums.sort(function (a, b) { return b - a; }).forEach(function (r) { sh.deleteRow(r); });
}

function settings_() {
  var m = {};
  DEFAULT_SETTINGS.forEach(function (r) { m[r[0]] = r[1]; });
  rows_('settings').forEach(function (r) { if (r['項目']) m[r['項目']] = r['值']; });
  return m;
}
function cfg_() {
  var s = settings_(), titles = {};
  Object.keys(s).forEach(function (k) { if (k.indexOf('文件標題:') === 0) titles[k.slice(5)] = s[k]; });
  return {
    year: str_(s['學年']), semester: normSem_(s['預設學期']), deadline: str_(s['繳交期限']),
    minLen: Number(s['建議字數下限']) || 0, maxLen: Number(s['建議字數上限']) || 0,
    gradeOrder: str_(s['班別順序']).split(/[,，]/).map(str_).filter(String),
    title: str_(s['文件標題']), titles: titles,
    remind: !/關|off|否/i.test(str_(s['自動提醒'])), remindDays: str_(s['提醒天數'] || '7,3,1'), url: str_(s['網頁網址'])
  };
}

// ---------- 登入驗證 ----------

/** 向 Google 驗證 Firebase ID token，回傳小寫 email（快取 30 分鐘） */
function verify_(token) {
  if (!token) throw new Error('請先登入');
  var cache = CacheService.getScriptCache();
  var k = 'tok:' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token));
  var hit = cache.get(k);
  if (hit) return hit;
  var res = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + FIREBASE_API_KEY, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify({ idToken: token }),
    headers: { Referer: SITE_REFERER }, muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) throw new Error('登入已過期，請重新整理頁面再登入一次');
  var u = (JSON.parse(res.getContentText()).users || [])[0];
  if (!u || !u.email || u.emailVerified === false) throw new Error('無法確認登入的帳號');
  var email = String(u.email).toLowerCase();
  cache.put(k, email, 1800);
  return email;
}

function owner_() { return String(Session.getEffectiveUser().getEmail() || '').toLowerCase(); }

/** 把「老師帳號」的一列變成登入身分。id 用來記錄是誰改的：有 Email 用 Email，沒有就用姓名。 */
function me_(t, email) {
  email = String(email || (t && t['Email']) || '').toLowerCase();
  var name = (t && t['姓名']) || email.replace(/@.*/, '');
  var admin = (email && email === owner_()) || (t && /管理/.test(t['角色']));
  var keys = [email, String((t && t['姓名']) || '').toLowerCase()].filter(String);
  return { id: email || 'name:' + name, email: email, name: name, role: admin ? 'admin' : 'teacher', keys: keys };
}

function who_(email) {
  var t = null;
  rows_('teachers').forEach(function (r) { if (r['Email'].toLowerCase() === email) t = r; });
  if (!t && email !== owner_()) return null;
  return me_(t, email);
}

var CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // 去掉容易看錯的 I O 0 1
function normCode_(c) { return str_(c).toUpperCase().replace(/[\s-]+/g, ''); }

/** 第一次登入：Google 帳號還不在「老師帳號」，輸入全體共用的首次登入碼＋姓名，登記成一般老師。
 *  這組碼只能用來登記，不能拿來看資料；錯太多次（10 分鐘內 30 次）就暫停。
 *  「老師帳號」裡已經有同名、還沒綁 Email 的一列（例如只寫了姓名的老師），就接到那一列，課程和評語跟著走；
 *  同名那一列已經綁了別的 Email，或是管理者，就不接，請找系統管理者。 */
function register_(req, email) {
  var join = normCode_(settings_()['首次登入碼']);
  if (!join) throw new Error('目前沒有開放自行登記，請找系統管理者把您的學校 Google 帳號加到「老師帳號」');
  var cache = CacheService.getScriptCache(), fails = Number(cache.get('joinfail') || 0);
  if (fails >= 30) throw new Error('首次登入碼錯太多次，請 10 分鐘後再試');
  if (normCode_(req.joinCode) !== join) { cache.put('joinfail', String(fails + 1), 600); throw new Error('首次登入碼不正確，請再確認一次'); }
  var nm = str_(req.name).replace(/\s+/g, ''), bare = function (x) { return str_(x).replace(/\s+/g, '').replace(/老師$/, ''); };
  if (!bare(nm) || nm.length > 12) throw new Error('請填您的姓名');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var tr = rows_('teachers');
    if (tr.some(function (t) { return t['Email'].toLowerCase() === email; })) return { ok: true };
    var ex = tr.filter(function (t) { return bare(t['姓名']) === bare(nm); })[0];
    if (ex && (ex['Email'] || /管理/.test(ex['角色']))) throw new Error('「' + nm + '」已經登記過其他帳號。如果是您本人，請找系統管理者處理');
    if (ex) writeRow_('teachers', ex._row, [email, ex['姓名'], ex['角色'] || '老師', '']);
    else append_('teachers', [[email, nm, '老師', '']]);
    return { ok: true, linked: !!ex };
  } finally { lock.releaseLock(); }
}

/** （已停用）用代碼登入。錯太多次（10 分鐘內 30 次）就暫停代碼登入，防止有人亂猜。 */
function whoByCode_(code) {
  code = normCode_(code);
  var cache = CacheService.getScriptCache();
  var fails = Number(cache.get('codefail') || 0);
  if (fails >= 30) throw new Error('代碼輸入錯誤太多次，請 10 分鐘後再試，或改用 Google 登入');
  var t = null;
  if (code.length >= 6) rows_('teachers').forEach(function (r) { if (normCode_(r['代碼']) === code) t = r; });
  if (!t) { cache.put('codefail', String(fails + 1), 600); throw new Error('代碼不正確，請再確認一次'); }
  return me_(t);
}

function newCode_(used) {
  for (;;) {
    var h = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''), c = '';
    for (var i = 0; c.length < 8; i += 2) { if (i === 12 || i === 16 || i === 44 || i === 48) continue; c += CODE_ABC[parseInt(h.substr(i, 2), 16) % 32]; }
    if (!used[c]) { used[c] = 1; return c; }
  }
}

// ---------- 讀資料 ----------

function courses_(y) {
  return rows_('courses').filter(function (r) { return r['學年'] === y && r['課程名稱']; }).map(function (r) {
    return { id: cid_(y, r['課程名稱'], r['學期']), year: y, name: r['課程名稱'], semester: normSem_(r['學期']), grade: r['班別'],
      teachers: teacherKeys_(r['授課老師Email']), order: Number(r['順序']) || r._row, _row: r._row };
  });
}
function students_(y) {
  var map = {}, list = [];
  rows_('students').forEach(function (r) {
    if (r['學年'] !== y || !r['姓名']) return;
    var id = sid_(y, r['班別'], r['姓名']);
    if (map[id]) return;
    map[id] = { id: id, year: y, grade: r['班別'], name: r['姓名'], order: Number(r['順序']) || r._row, enroll: {}, _row: r._row };
    list.push(map[id]);
  });
  rows_('enroll').forEach(function (r) {
    if (r['學年'] !== y || !r['姓名']) return;
    var id = sid_(y, r['班別'], r['姓名']);
    if (!map[id]) { map[id] = { id: id, year: y, grade: r['班別'], name: r['姓名'], order: 100000 + r._row, enroll: {} }; list.push(map[id]); }
    var ec = cid_(y, r['課程名稱'], r['學期']);
    map[id].enroll[ec] = /未/.test(r['狀態']) ? '未修' : '已修';
    var adv = teacherKeys_(r['指導老師']);
    if (adv.length) (map[id].adv = map[id].adv || {})[ec] = adv;     // 合開課程：這位學生由哪幾位老師帶（空白＝還沒分）
  });
  return list;
}
function comments_(y) {
  var out = {};
  rows_('comments').forEach(function (r) {
    if (r['學年'] !== y) return;
    var sid = sid_(y, r['班別'], r['姓名']), cid = cid_(y, r['課程名稱'], r['學期']);
    out[sid + '__' + cid] = { sid: sid, cid: cid, text: r['評語'], status: r['狀態'], byName: r['最後編輯者'], by: r['Email'], updated: r['更新時間'], _row: r._row };
  });
  return out;
}
function strip_(o) {   // 不把列號送到前端
  if (Array.isArray(o)) return o.map(strip_);
  var c = {}; Object.keys(o).forEach(function (k) { if (k !== '_row') c[k] = o[k]; }); return c;
}

// ---------- API ----------

function doPost(e) {
  var out;
  try {
    var req = JSON.parse(e.postData.contents), me;
    var READ = { load: 1, comments: 1, history: 1, notes: 1, remindPreview: 1 };
    var isRead = READ[req.action] === 1;
    if (isRead) rcStart_(); else RC_ = null;
    if (/^code:/.test(String(req.token || ''))) throw new Error('已改用學校 Google 帳號登入，請重新整理頁面');
    var email = verify_(req.token);
    me = who_(email);
    if (!me) out = req.action === 'register' ? register_(req, email) : { error: 'not_registered', email: email, join: !!normCode_(settings_()['首次登入碼']) };
    if (me) out = handle_(req, me);
  } catch (err) {
    out = { error: String(err && err.message || err) };
  }
  if (!isRead) rcBump_();     // 寫入（或寫入失敗）都讓快取作廢，下一次讀取會重新讀試算表
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return ContentService.createTextOutput('課程評語系統後端運作中。請從 comments.html 使用。');
}

function handle_(req, me) {
  var cfg = cfg_(), y = cfg.year, a = req.action;
  var ADMIN = { saveConfig: 1, upsertCourses: 1, setTeachers: 1, upsertTeachers: 1, genCodes: 1, deleteTeacher: 1, deleteCourse: 1, upsertEnroll: 1, removeEnroll: 1, deleteStudent: 1, savePhrases: 1, importHistory: 1 };
  if (ADMIN[a] && me.role !== 'admin') throw new Error('只有管理者可以做這件事');

  if (a === 'load') {
    var names = {};
    var trs = rows_('teachers');
    trs.forEach(function (t) { if (t['Email']) names[t['Email'].toLowerCase()] = t['姓名'] || t['Email']; });
    var cm = comments_(y), cmOut = {};
    Object.keys(cm).forEach(function (k) { cmOut[k] = strip_(cm[k]); });
    return {
      me: me, cfg: cfg, names: names,
      joinCode: me.role === 'admin' ? normCode_(settings_()['首次登入碼']) : undefined,
      teachers: me.role === 'admin' ? trs.map(function (t) { return { email: t['Email'], name: t['姓名'], role: t['角色'], code: normCode_(t['代碼']) }; }) : undefined,
      phrases: rows_('phrases').map(function (p) { return { a: p['面向'], l: p['程度'], t: p['片語'] }; }).filter(function (p) { return p.t; }),
      courses: strip_(courses_(y)), students: strip_(students_(y)), comments: cmOut
    };
  }
  if (a === 'comments') {
    var c2 = comments_(y), o2 = {};
    Object.keys(c2).forEach(function (k) { o2[k] = strip_(c2[k]); });
    return { comments: o2 };
  }
  if (a === 'history') {
    return { history: rows_('history').map(function (h) {
      return { year: h['學年'], grade: h['班別'], name: h['姓名'], course: h['課程名稱'], semester: normSem_(h['學期']), text: h['評語'] };
    }) };
  }
  if (a === 'save') return save_(req, me, y);
  if (a === 'claimCourse') return claim_(req, me, y);
  if (a === 'claimMentor') return mentor_(req, me, y);
  if (a === 'renameCourse') return rename_(req, me, y);
  if (a === 'remindPreview') { if (me.role !== 'admin') throw new Error('只有管理者可以看'); return remindPreview_(cfg); }
  if (a === 'setEnroll') return setEnroll_(req, me, y);
  if (a === 'notes' || a === 'saveNote' || a === 'deleteNote') return notes_(req, me, y);

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (a === 'saveConfig') {
      var c = req.cfg || {}, set = {
        '學年': c.year, '預設學期': c.semester, '繳交期限': c.deadline, '建議字數下限': c.minLen, '建議字數上限': c.maxLen,
        '班別順序': c.gradeOrder ? c.gradeOrder.join(',') : undefined, '文件標題': c.title,
        '自動提醒': c.remind === undefined ? undefined : (c.remind ? '開' : '關'), '提醒天數': c.remindDays,
        '首次登入碼': c.joinCode === undefined ? undefined : normCode_(c.joinCode)
      };
      Object.keys(c.titles || {}).forEach(function (g) { set['文件標題:' + g] = c.titles[g]; });
      var have = {};
      rows_('settings').forEach(function (r) { have[r['項目']] = r; });
      var add = [];
      Object.keys(set).forEach(function (k) {
        if (set[k] === undefined) return;
        if (have[k]) writeRow_('settings', have[k]._row, [k, str_(set[k]), have[k]['說明']]);
        else add.push([k, str_(set[k]), '']);
      });
      append_('settings', add);
      return { ok: true };
    }
    if (a === 'upsertTeachers') {    // rows: [{email, name, role}]，有 Email 用 Email 對，沒有就用姓名對
      var tr = rows_('teachers'), addT = [];
      (req.rows || []).forEach(function (r) {
        var em = str_(r.email).toLowerCase(), nm = str_(r.name);
        if (!em && !nm) return;
        var ex = tr.filter(function (t) { return em ? t['Email'].toLowerCase() === em : !t['Email'] && t['姓名'] === nm; })[0];
        var role = /管理/.test(r.role || '') ? '管理者' : '老師';
        if (ex) { ex['姓名'] = nm || ex['姓名']; ex['角色'] = r.role ? role : (ex['角色'] || '老師'); writeRow_('teachers', ex._row, [ex['Email'], ex['姓名'], ex['角色'], ex['代碼']]); }
        else { var o = { Email: em, '姓名': nm, '角色': role, '代碼': '', _row: -1 }; tr.push(o); addT.push([em, nm, role, '']); }
      });
      append_('teachers', addT);
      return { ok: true, added: addT.length };
    }
    if (a === 'genCodes') {          // 沒有代碼的老師都補上（管理者除外，要個別按）；給 key（Email 或姓名）就只重發那一位
      var used = {}, n = 0;
      rows_('teachers').forEach(function (t) { if (t['代碼']) used[normCode_(t['代碼'])] = 1; });
      rows_('teachers').forEach(function (t) {
        var hitT = req.key ? (t['Email'].toLowerCase() === String(req.key).toLowerCase() || (!t['Email'] && t['姓名'] === req.key)) : !t['代碼'] && !/管理/.test(t['角色']);
        if (!hitT) return;
        sheet_('teachers').getRange(t._row, 4).setNumberFormat('@').setValue(newCode_(used));
        n++;
      });
      return { ok: true, count: n };
    }
    if (a === 'deleteTeacher') {
      var k = String(req.key || '').toLowerCase();
      if (!k) throw new Error('沒有指定老師');
      deleteRows_('teachers', rows_('teachers').filter(function (t) {
        return t['Email'] ? t['Email'].toLowerCase() === k : t['姓名'].toLowerCase() === k;
      }).map(function (t) { return t._row; }));
      return { ok: true };
    }
    if (a === 'upsertCourses') {     // rows: [{name, semester, grade, teachers}]
      var cs = courses_(y), byId = {}, addC = [];
      cs.forEach(function (x) { byId[x.id] = x; });
      (req.rows || []).forEach(function (r, i) {
        var id = cid_(y, r.name, r.semester), ex = byId[id];
        var vals = [y, str_(r.name), normSem_(r.semester), str_(r.grade), teacherKeys_(r.teachers).join(', '), ex ? String(ex.order) : String(cs.length + addC.length + 1)];
        if (ex) writeRow_('courses', ex._row, vals); else { addC.push(vals); byId[id] = { _row: -1 }; }
      });
      append_('courses', addC);
      return { ok: true };
    }
    if (a === 'setTeachers') {
      var hit = courses_(y).filter(function (x) { return x.id === req.cid; })[0];
      if (!hit) throw new Error('找不到課程');
      sheet_('courses').getRange(hit._row, 5).setNumberFormat('@').setValue(teacherKeys_(req.teachers).join(', '));
      return { ok: true };
    }
    if (a === 'deleteCourse') {
      var dc = courses_(y).filter(function (x) { return x.id === req.cid; })[0];
      if (!dc) return { ok: true };
      deleteRows_('enroll', rows_('enroll').filter(function (r) { return r['學年'] === y && cid_(y, r['課程名稱'], r['學期']) === dc.id; }).map(function (r) { return r._row; }));
      deleteRows_('courses', [dc._row]);
      return { ok: true };     // 評語列保留在「評語」工作表
    }
    if (a === 'upsertEnroll') {      // rows: [{grade, name, course?, semester?, status?}]
      var studs = {}, en = {}, addS = [], addE = [], nS = 0;
      rows_('students').forEach(function (r) { if (r['學年'] === y) { studs[sid_(y, r['班別'], r['姓名'])] = r; nS++; } });
      rows_('enroll').forEach(function (r) { if (r['學年'] === y) en[sid_(y, r['班別'], r['姓名']) + '__' + cid_(y, r['課程名稱'], r['學期'])] = r; });
      var cids = {};
      courses_(y).forEach(function (x) { cids[x.id] = x; });
      (req.rows || []).forEach(function (r) {
        var sid = sid_(y, r.grade, r.name);
        var no = str_(r.no);                     // 班級座號（例如 70414），當作排序
        if (!studs[sid]) { studs[sid] = { _row: -1 }; addS.push([y, str_(r.grade), str_(r.name), no || String(nS + addS.length + 1)]); }
        else if (no && studs[sid]._row > 0 && studs[sid]['順序'] !== no) { sheet_('students').getRange(studs[sid]._row, 4).setNumberFormat('@').setValue(no); studs[sid]['順序'] = no; }
        if (!r.course) return;
        var cid = cid_(y, r.course, r.semester), course = cids[cid];
        if (!course) throw new Error('還沒建立的課程：' + r.course + '（' + normSem_(r.semester) + '）');
        var st = /未/.test(r.status || '') ? '未修' : '已修', k = sid + '__' + cid;
        var vals = [y, str_(r.grade), str_(r.name), course.name, course.semester, st, (en[k] && en[k]['指導老師']) || ''];
        if (en[k] && en[k]._row > 0) writeRow_('enroll', en[k]._row, vals);
        else if (!en[k]) { addE.push(vals); en[k] = { _row: -1 }; }
      });
      append_('students', addS);
      append_('enroll', addE);
      return { ok: true, students: addS.length, enroll: addE.length };
    }
    if (a === 'removeEnroll') {
      deleteRows_('enroll', rows_('enroll').filter(function (r) {
        return r['學年'] === y && sid_(y, r['班別'], r['姓名']) === req.sid && cid_(y, r['課程名稱'], r['學期']) === req.cid;
      }).map(function (r) { return r._row; }));
      return { ok: true };
    }
    if (a === 'deleteStudent') {
      var m = function (r) { return r['學年'] === y && sid_(y, r['班別'], r['姓名']) === req.sid; };
      deleteRows_('enroll', rows_('enroll').filter(m).map(function (r) { return r._row; }));
      deleteRows_('students', rows_('students').filter(m).map(function (r) { return r._row; }));
      return { ok: true };     // 評語列保留
    }
    if (a === 'savePhrases') {
      var sh = sheet_('phrases');
      if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 3).clearContent();
      var list = (req.list || []).map(function (p) { return [str_(p.a), str_(p.l), str_(p.t)]; });
      if (list.length) sh.getRange(2, 1, list.length, 3).setNumberFormat('@').setValues(list);
      return { ok: true };
    }
    if (a === 'importHistory') {     // rows: [{year, grade, name, course, semester, text}]，同一筆覆蓋
      var have2 = {}, addH = [];
      rows_('history').forEach(function (r) { have2[[r['學年'], r['班別'], r['姓名'], r['課程名稱'], normSem_(r['學期'])].join('|')] = r._row; });
      (req.rows || []).forEach(function (r) {
        var vals = [str_(r.year), str_(r.grade), str_(r.name), str_(r.course), normSem_(r.semester), str_(r.text)];
        var k = vals.slice(0, 5).join('|');
        if (have2[k] > 0) writeRow_('history', have2[k], vals);
        else if (!have2[k]) { addH.push(vals); have2[k] = -1; }
      });
      append_('history', addH);
      return { ok: true, count: (req.rows || []).length };
    }
  } finally {
    lock.releaseLock();
  }
  throw new Error('不認得的動作：' + a);
}

/** 存一則評語。別人在您打開之後改過，就回傳 conflict，讓老師選要用哪一版。 */
function save_(req, me, y) {
  var course = courses_(y).filter(function (x) { return x.id === req.cid; })[0];
  if (!course) throw new Error('找不到課程');
  if (me.role !== 'admin' && !course.teachers.some(function (k) { return me.keys.indexOf(k) >= 0; })) throw new Error('您不是這門課的授課老師');
  var st = students_(y).filter(function (x) { return x.id === req.sid; })[0];
  if (!st) throw new Error('找不到學生');
  var text = str_(req.text).replace(/\r\n/g, '\n');
  if (text.length > 3000) throw new Error('評語太長了（上限 3000 字）');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var cur = comments_(y)[req.sid + '__' + req.cid];
    if (cur && !req.force && cur.updated && cur.updated !== str_(req.base) && cur.by !== me.id && cur.text !== text) {
      return { conflict: true, comment: strip_(cur) };
    }
    var status = req.status === '完成' && text ? '完成' : text ? '草稿' : '';
    var now = new Date().toISOString();
    var vals = [y, st.grade, st.name, course.name, course.semester, text, status, me.name, me.id, now];
    if (cur) writeRow_('comments', cur._row, vals); else append_('comments', [vals]);
    return { ok: true, comment: { sid: req.sid, cid: req.cid, text: text, status: status, byName: me.name, by: me.id, updated: now } };
  } finally {
    lock.releaseLock();
  }
}

/** 晤談紀錄：只有寫的人自己能讀、改、刪（管理者也不例外）。編號由前端產生，網路重送不會多出一筆。 */
function notes_(req, me, y) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var all = rows_('notes'), mine = function (r) { return r['記錄者帳號'] === me.id; };
    if (req.action === 'notes') return { notes: all.filter(mine).map(note_) };

    var id = str_(req.id);
    if (!/^[\w-]{8,64}$/.test(id)) throw new Error('紀錄編號不正確');
    var ex = all.filter(function (r) { return r['編號'] === id; })[0];
    if (ex && !mine(ex)) throw new Error('這不是您寫的紀錄');
    if (req.action === 'deleteNote') {
      if (ex) deleteRows_('notes', [ex._row]);
      return { ok: true };
    }
    var date = str_(req.date), text = str_(req.text).replace(/\r\n/g, '\n'), next = str_(req.next).replace(/\r\n/g, '\n');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('請選談話日期');
    if (!text) throw new Error('請寫談話內容');
    if (text.length > 5000 || next.length > 1000) throw new Error('內容太長了（談話內容上限 5000 字，後續上限 1000 字）');
    var st = students_(y).filter(function (x) { return x.id === req.sid; })[0];
    // 修改舊紀錄時可以不換學生，這樣學生畢業或離開名冊後仍然改得了
    var who = st ? [y, st.grade, st.name] : ex && !req.sid ? [ex['學年'], ex['班別'], ex['姓名']] : null;
    if (!who) throw new Error('找不到學生');
    var now = new Date().toISOString();
    var vals = [id].concat(who, [date, str_(req.topic).slice(0, 20), text, next, me.name, me.id, ex ? ex['建立時間'] : now, now]);
    if (ex) writeRow_('notes', ex._row, vals); else append_('notes', [vals]);
    var o = {};
    SHEETS.notes.headers.forEach(function (h, i) { o[h] = vals[i]; });
    return { ok: true, note: note_(o) };
  } finally {
    lock.releaseLock();
  }
}
function note_(r) {
  return { id: r['編號'], year: r['學年'], grade: r['班別'], name: r['姓名'], date: r['日期'], topic: r['主題'], text: r['談話內容'], next: r['後續'], created: r['建立時間'], updated: r['更新時間'] };
}

/** 老師自己認領（或取消）一門課。同一門課可以有好幾位老師。 */
function claim_(req, me, y) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var c = courses_(y).filter(function (x) { return x.id === req.cid; })[0];
    if (!c) throw new Error('找不到課程');
    var keys = c.teachers.filter(function (k) { return me.keys.indexOf(k) < 0; });
    if (req.on) keys.push(me.email || me.name.toLowerCase());
    sheet_('courses').getRange(c._row, 5).setNumberFormat('@').setValue(keys.join(', '));
    return { ok: true, teachers: keys };
  } finally {
    lock.releaseLock();
  }
}

/** 資優班導師自己登記年段：沒有這個年段、學期的「綜合評述」就建立（全年段學生都加入），再把自己加為導師。綜合評述選填。 */
function mentor_(req, me, y) {
  var g = str_(req.grade), sem = normSem_(req.semester);
  if (!g || !/學期/.test(sem)) throw new Error('請選年段和學期');
  var c = courses_(y).filter(function (x) { return /^綜合評述/.test(x.name) && x.grade === g && x.semester === sem; })[0];
  if (!c) {
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var name = '綜合評述-' + g, all = courses_(y);
      append_('courses', [[y, name, sem, g, '', String(all.length + 1)]]);
      var en = {};
      rows_('enroll').forEach(function (r) { if (r['學年'] === y) en[sid_(y, r['班別'], r['姓名']) + '__' + cid_(y, r['課程名稱'], r['學期'])] = 1; });
      var add = [], cid = cid_(y, name, sem);
      students_(y).forEach(function (s) { if (s.grade === g && !en[s.id + '__' + cid]) add.push([y, s.grade, s.name, name, sem, '已修', '']); });
      append_('enroll', add);
    } finally {
      lock.releaseLock();
    }
    c = courses_(y).filter(function (x) { return x.id === cid_(y, '綜合評述-' + g, sem); })[0];
  }
  return claim_({ cid: c.id, on: true }, me, y);
}

/** 改課程名稱（管理者或這門課的授課老師）。修課與評語工作表裡的課程名稱一起改，評語、認領、修課都不會斷。 */
function rename_(req, me, y) {
  var nm = str_(req.name);
  if (!nm) throw new Error('課程名稱不能空白');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var all = courses_(y), c = all.filter(function (x) { return x.id === req.cid; })[0];
    if (!c) throw new Error('找不到課程');
    if (me.role !== 'admin' && !c.teachers.some(function (k) { return me.keys.indexOf(k) >= 0; })) throw new Error('只有這門課的授課老師或管理者可以改名');
    if (nm === c.name) return { ok: true, cid: c.id };
    var nid = cid_(y, nm, c.semester);
    if (all.some(function (x) { return x.id === nid; })) throw new Error('同一學期已經有「' + nm + '」這門課');
    sheet_('courses').getRange(c._row, 2).setNumberFormat('@').setValue(nm);
    ['enroll', 'comments'].forEach(function (k) {
      var sh = sheet_(k);
      rows_(k).forEach(function (r) {
        if (r['學年'] === y && cid_(y, r['課程名稱'], r['學期']) === c.id) sh.getRange(r._row, 4).setNumberFormat('@').setValue(nm);
      });
    });
    return { ok: true, cid: nid };
  } finally {
    lock.releaseLock();
  }
}

/** 授課老師勾選這門課的修課學生：add / remove 是學生 id 陣列。評語不會因為取消勾選而刪掉。 */
function setEnroll_(req, me, y) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var c = courses_(y).filter(function (x) { return x.id === req.cid; })[0];
    if (!c) throw new Error('找不到課程');
    if (me.role !== 'admin' && !c.teachers.some(function (k) { return me.keys.indexOf(k) >= 0; })) throw new Error('要先把這門課加到「我的課程」，才能勾選學生');
    var studs = {};
    students_(y).forEach(function (s) { studs[s.id] = s; });
    var have = {};
    rows_('enroll').forEach(function (r) {
      if (r['學年'] === y && cid_(y, r['課程名稱'], r['學期']) === c.id) have[sid_(y, r['班別'], r['姓名'])] = r;
    });
    var add = [], upd = [], del = [], myKey = me.email || me.name.toLowerCase();
    var mineOff = function (keys) { return keys.filter(function (k) { return me.keys.indexOf(k) < 0; }); };
    (req.add || []).forEach(function (sid) {          // 勾選＝我帶這位學生
      var s = studs[sid];
      if (!s) return;
      if (!have[sid]) { add.push([y, s.grade, s.name, c.name, c.semester, '已修', myKey]); have[sid] = { _row: -1 }; return; }
      if (have[sid]._row < 0) return;
      var keys = mineOff(teacherKeys_(have[sid]['指導老師'])).concat([myKey]);
      upd.push([have[sid]._row, keys]);
    });
    (req.remove || []).forEach(function (sid) {       // 取消＝我不帶；沒有老師帶了就從這門課移除
      var r = have[sid];
      if (!r || r._row < 0) return;
      var keys = mineOff(teacherKeys_(r['指導老師']));
      if (keys.length) upd.push([r._row, keys]); else del.push(r._row);
    });
    var sh = sheet_('enroll');
    upd.forEach(function (u) { sh.getRange(u[0], 6, 1, 2).setNumberFormat('@').setValues([['已修', u[1].join(', ')]]); });
    deleteRows_('enroll', del);
    append_('enroll', add);
    return { ok: true, added: add.length + upd.length, removed: del.length };
  } finally {
    lock.releaseLock();
  }
}

// ---------- 自動提醒：期限前寄 email 給還沒寫完的老師 ----------

/** 「繳交期限」寫成 1/15、1/15（五）、2027/1/15 都可以；沒寫年份就取今天之後最近的那一天 */
function deadlineDate_(text, now) {
  var t = str_(text).replace(/[（(].*$/, ''), m = t.match(/(?:(\d{4})[\/.-])?(\d{1,2})[\/.-月](\d{1,2})/);
  if (!m) return null;
  var d = new Date(m[1] ? Number(m[1]) : now.getFullYear(), Number(m[2]) - 1, Number(m[3]));
  if (!m[1] && d < new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30)) d.setFullYear(d.getFullYear() + 1);
  return d;
}

/** 每位老師還沒完成的評語（綜合評述選填，不算；合開課只算自己帶的與還沒分的學生） */
function pending_(y, sem) {
  var cs = courses_(y).filter(function (c) { return (!sem || c.semester === sem) && !/^綜合評述/.test(c.name); });
  var studs = students_(y), cm = comments_(y), teachers = rows_('teachers'), out = {};
  var emailOf = function (k) {
    if (k.indexOf('@') > 0) return k;
    var t = teachers.filter(function (r) { return r['姓名'].toLowerCase() === k && r['Email']; })[0];
    return t ? t['Email'].toLowerCase() : '';
  };
  cs.forEach(function (c) {
    c.teachers.forEach(function (k) {
      var em = emailOf(k);
      if (!em) return;
      var t = teachers.filter(function (r) { return r['Email'].toLowerCase() === em; })[0];
      var keys = [em, String((t && t['姓名']) || '').toLowerCase()];
      var left = studs.filter(function (s) {
        if (!s.enroll[c.id] || s.enroll[c.id] === '未修') return false;
        var adv = (s.adv || {})[c.id] || [];
        if (adv.length && !adv.some(function (a) { return keys.indexOf(a) >= 0; })) return false;
        var m = cm[s.id + '__' + c.id];
        return !(m && m.status === '完成');
      }).length;
      if (!left) return;
      (out[em] = out[em] || { name: (t && t['姓名']) || em.replace(/@.*/, ''), items: [] }).items.push(c.name + '（' + c.semester + '）還有 ' + left + ' 位');
    });
  });
  return out;
}

// ---------- 2026-12-23 起資料存在 Firebase（Firestore）。這裡每天早上把資料抄回試算表當備份，再依備份寄提醒 ----------

var FS_PROJECT = 'giftedmath-island';
function fsFetch_(method, path, body) {
  var url = 'https://firestore.googleapis.com/v1/projects/' + FS_PROJECT + '/databases/(default)/documents/' + path;
  var opt = { method: method, muteHttpExceptions: true, contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'x-goog-user-project': FS_PROJECT } };
  if (body) opt.payload = JSON.stringify(body);
  var r = UrlFetchApp.fetch(url, opt);
  if (r.getResponseCode() === 404) return null;
  if (r.getResponseCode() !== 200) throw new Error('Firestore ' + method + ' ' + path + ' 失敗（' + r.getResponseCode() + '）：' + r.getContentText().slice(0, 300));
  return JSON.parse(r.getContentText());
}
function fsVal_(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fsVal_);
  if ('mapValue' in v) { var o = {}, f = v.mapValue.fields || {}; Object.keys(f).forEach(function (k) { o[k] = fsVal_(f[k]); }); return o; }
  return null;
}
function fsGet_(path) { var d = fsFetch_('get', path); return d ? fsVal_({ mapValue: { fields: d.fields || {} } }) : null; }
function fsList_(coll) {
  var out = [], tok = '';
  do {
    var d = fsFetch_('get', coll + '?pageSize=300' + (tok ? '&pageToken=' + encodeURIComponent(tok) : '')) || {};
    (d.documents || []).forEach(function (x) { out.push({ id: x.name.split('/').pop(), data: fsVal_({ mapValue: { fields: x.fields || {} } }) }); });
    tok = d.nextPageToken || '';
  } while (tok);
  return out;
}
function rewrite_(key, rows) {
  var def = SHEETS[key], sh = sheet_(key), last = sh.getLastRow();
  if (last > 1) sh.getRange(2, 1, last - 1, Math.max(sh.getLastColumn(), def.headers.length)).clearContent();
  if (rows.length) sh.getRange(2, 1, rows.length, def.headers.length).setNumberFormat('@').setValues(rows.map(function (r) {
    return def.headers.map(function (h, i) { return str_(r[i]); });
  }));
}

/** 把 Firestore 的評語資料整份抄回試算表（覆蓋各工作表；試算表只是備份，不要在試算表上改） */
function syncFromFirestore() {
  var cfg = fsGet_('cm_cfg/main') || {}, y = str_(cfg.year || '115');
  var teachers = fsList_('cm_teachers'), courses = fsList_('cm_courses').filter(function (c) { return str_(c.data.year) === y; });
  var roster = (fsGet_('cm_roster/' + y) || {}).students || {}, notes = fsList_('cm_notes'), hist = fsList_('cm_history');
  var phrases = (fsGet_('cm_phrases/main') || {}).list || [];
  // 設定
  var set = { '學年': y, '預設學期': cfg.semester, '繳交期限': cfg.deadline, '建議字數下限': cfg.minLen, '建議字數上限': cfg.maxLen,
    '班別順序': (cfg.gradeOrder || []).join(','), '文件標題': cfg.title, '自動提醒': cfg.remind === false ? '關' : '開', '提醒天數': cfg.remindDays };
  Object.keys(cfg.titles || {}).forEach(function (g) { set['文件標題:' + g] = cfg.titles[g]; });
  var have = {}; rows_('settings').forEach(function (r) { have[r['項目']] = r; });
  var add = [];
  Object.keys(set).forEach(function (k) {
    if (set[k] === undefined || set[k] === null || set[k] === '') { if (k !== '繳交期限') return; }
    if (have[k]) writeRow_('settings', have[k]._row, [k, str_(set[k]), have[k]['說明']]); else add.push([k, str_(set[k]), '']);
  });
  append_('settings', add);
  // 老師：姓名寫法對到 Email，課程與指導老師都換成 Email，提醒才對得到人
  var byKey = {};
  teachers.forEach(function (t) { var b = str_(t.data.bare).toLowerCase(); byKey[t.id] = t.id; if (b) { byKey[b] = t.id; byKey[b + '老師'] = t.id; } });
  var mapKeys = function (list) { return (list || []).map(function (k) { k = str_(k).toLowerCase(); return byKey[k] || k; }).join(', '); };
  rewrite_('teachers', teachers.map(function (t) { return [t.id, t.data.name, t.data.role, '']; }));
  courses.sort(function (a, b) { return (Number(a.data.order) || 0) - (Number(b.data.order) || 0); });
  rewrite_('courses', courses.map(function (c) { var d = c.data; return [y, d.name, d.semester, d.grade, mapKeys(d.teachers), d.order]; }));
  var sids = Object.keys(roster).sort(function (a, b) { return String(roster[a].order).localeCompare(String(roster[b].order), undefined, { numeric: true }); });
  rewrite_('students', sids.map(function (id) { var s = roster[id]; return [y, s.grade, s.name, s.order]; }));
  var en = [], cm = [];
  courses.forEach(function (c) {
    var d = c.data;
    Object.keys(d.enroll || {}).forEach(function (sid) { var s = roster[sid]; if (!s) return; var e = d.enroll[sid]; en.push([y, s.grade, s.name, d.name, d.semester, e.status, mapKeys(e.adv)]); });
    Object.keys(d.comments || {}).forEach(function (sid) {
      var s = roster[sid] || { grade: sid.split('-')[1] || '', name: sid.split('-').slice(2).join('-') }, m = d.comments[sid];
      if (!m || !m.text) return;
      cm.push([y, s.grade, s.name, d.name, d.semester, m.text, m.status, m.byName, m.by, m.updated]);
    });
  });
  rewrite_('enroll', en);
  rewrite_('comments', cm);
  rewrite_('phrases', phrases.map(function (p) { return [p.a, p.l, p.t, p.k || '']; }));
  var hr = []; hist.forEach(function (h) { (h.data.rows || []).forEach(function (r) { hr.push([r.year, r.grade, r.name, r.course, r.semester, r.text]); }); });
  rewrite_('history', hr);
  rewrite_('notes', notes.map(function (n) { var d = n.data; return [n.id, d.year, d.grade, d.name, d.date, d.topic, d.text, d.next, d.byName, d.owner, d.created, d.updated]; }));
  rcBump_();
  return { courses: courses.length, students: sids.length, enroll: en.length, comments: cm.length, notes: notes.length, history: hr.length };
}

/** 每天早上 8 點：先備份，再看今天要不要寄提醒；最後在 Firestore 留下「上次執行時間」給設定頁顯示 */
function nightly() {
  var info = syncFromFirestore(), sent = [];
  var cfg = cfg_(), now = new Date(), dl = deadlineDate_(cfg.deadline, now);
  if (cfg.remind && dl) {
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var days = Math.round((dl - today) / 86400000);
    var list = cfg.remindDays.split(/[,，\s]+/).map(Number).filter(function (n) { return n >= 0; });
    if (list.indexOf(days) >= 0) sent = sendReminders_(cfg, days, null);
  }
  fsFetch_('patch', 'cm_pub/remind', { fields: { last: { stringValue: now.toISOString() }, sent: { integerValue: String(sent.length) } } });
  return { backup: info, sent: sent.length };
}
function dailyReminder() { return nightly(); }   // 舊的觸發器名稱也導到這裡

function sendReminders_(cfg, days, onlyTo) {
  var p = pending_(cfg.year, cfg.semester), sent = [];
  Object.keys(p).forEach(function (em) {
    if (onlyTo && em !== onlyTo) return;
    var x = p[em];
    var body = x.name + ' 老師您好：\n\n' + '金城國中數理資優班 ' + cfg.year + ' 學年' + cfg.semester + '的課程評語' +
      (cfg.deadline ? '，繳交期限是 ' + cfg.deadline + (days > 0 ? '（還有 ' + days + ' 天）' : days === 0 ? '（就是今天）' : '') : '') + '。\n' +
      '您目前還有：\n・' + x.items.join('\n・') + '\n\n請到課程評語系統填寫：\n' + cfg.url + '\n\n' +
      '舊生會自動帶出去年的評語當底稿，改一改就好；草稿會自動存檔，可以分好幾次寫完。\n已經寫完的話，記得按「✓ 完成」，系統才不會再提醒您。\n\n（這封信由課程評語系統自動寄出）';
    var opt = { name: '金城國中數理資優班 課程評語系統' };
    var subj = '【資優班課程評語】' + cfg.semester + '評語提醒' + (cfg.deadline ? '（期限 ' + cfg.deadline + '）' : '');
    try { MailApp.sendEmail(em, subj, body, { name: opt.name, noReply: true }); }
    catch (e) { MailApp.sendEmail(em, subj, body, opt); }   // 個人帳號不支援 noReply
    sent.push(em);
  });
  return sent;
}

/** 在 Apps Script 編輯器執行一次：授權（讀 Firebase、寫試算表、寄信），建立「每天早上 8 點」的觸發器，並馬上備份一次 */
function enableReminders() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (/^(dailyReminder|nightly)$/.test(t.getHandlerFunction())) ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('nightly').timeBased().everyDays(1).atHour(8).inTimezone('Asia/Taipei').create();
  var info = syncFromFirestore();
  fsFetch_('patch', 'cm_pub/remind', { fields: { last: { stringValue: new Date().toISOString() }, sent: { integerValue: '0' } } });
  var me = Session.getEffectiveUser().getEmail();
  MailApp.sendEmail(me, '【資優班課程評語】每日備份與自動提醒已啟用', '每天早上 8 點：先把 Firebase 上的評語資料備份到試算表，期限前「提醒天數」那幾天再寄信給還沒寫完的老師。\n剛剛備份了：' + JSON.stringify(info) + '\n要停掉提醒：在評語網頁「設定 → 自動提醒」關掉。');
  try { SpreadsheetApp.getUi().alert('已啟用，剛備份了一次並寄了一封確認信給您。'); } catch (e) {}
}

/** 管理者在網頁上看「目前會提醒誰」（不寄信） */
function remindPreview_(cfg) {
  var dl = deadlineDate_(cfg.deadline, new Date()), p = pending_(cfg.year, cfg.semester);
  var trig = false;
  try { trig = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'dailyReminder'; }); } catch (e) {}
  return { enabled: cfg.remind, trigger: trig, days: cfg.remindDays, deadline: dl ? dl.toISOString() : '',
    list: Object.keys(p).map(function (em) { return { email: em, name: p[em].name, items: p[em].items }; }) };
}

// ---------- 試算表選單與初始化 ----------

function onOpen() {
  SpreadsheetApp.getUi().createMenu('評語系統').addItem('初始化／補齊工作表', 'setup').addToUi();
}

function setup() {
  Object.keys(SHEETS).forEach(function (k) { sheet_(k); });
  var have = rows_('settings').map(function (r) { return r['項目']; });
  append_('settings', DEFAULT_SETTINGS.filter(function (r) { return have.indexOf(r[0]) < 0; }));
  var owner = Session.getEffectiveUser().getEmail();
  if (!rows_('teachers').length && owner) append_('teachers', [[owner, '系統管理者', '管理者', '']]);
  if (!rows_('phrases').length) append_('phrases', DEFAULT_PHRASES);
  ['工作表1', 'Sheet1'].forEach(function (n) {
    var d = ss_().getSheetByName(n);
    if (d && d.getLastRow() === 0 && ss_().getSheets().length > 1) ss_().deleteSheet(d);
  });
  try { SpreadsheetApp.getUi().alert('完成！接著：部署 → 新增部署作業 → 網頁應用程式（執行身分：我；存取：所有人），把網址貼到 comments.html。'); } catch (e) {}
}

// 片語庫預設內容（由 114 學年老師們的評語整理、去識別化）
var DEFAULT_PHRASES = [
  ['學習態度', '優', '學習態度積極主動，能確實完成交付的任務'],
  ['學習態度', '優', '對課程充滿熱情，樂於挑戰不同類型的題材'],
  ['學習態度', '優', '本學期的學習積極度明顯進步並提升'],
  ['學習態度', '良', '課堂表現穩定，能配合課程安排完成學習活動'],
  ['學習態度', '良', '能按部就班完成任務，學習態度踏實'],
  ['學習態度', '加油', '若能更積極投入課程情境，相信會有更多收穫'],
  ['學習態度', '加油', '若能在時間管理上更自律，按時完成各項任務，表現將更穩定'],
  ['思考與探究', '優', '思考靈活，能從不同角度切入問題並提出獨到見解'],
  ['思考與探究', '優', '能將所學靈活應用於解決問題，展現優異的邏輯推理能力'],
  ['思考與探究', '優', '能針對問題深入探究，逐步分析並找出解決策略'],
  ['思考與探究', '優', '能迅速理解課程內容與同儕的不同觀點，並進行統整歸納'],
  ['思考與探究', '良', '能理解課程核心概念，並嘗試運用所學解決問題'],
  ['思考與探究', '良', '在引導下能逐步釐清想法並完成作品'],
  ['思考與探究', '良', '能依據指導意見調整內容，使想法更具結構性'],
  ['思考與探究', '加油', '若能對背後原理多加深入探究，思考層次會更上一層'],
  ['思考與探究', '加油', '若能在完成後再檢視細節、思考其他可能性，作品會更完整'],
  ['實作與研究', '優', '動手能力佳，實驗操作條理分明，能有效率地完成工作'],
  ['實作與研究', '優', '能將所學靈活運用於研究中，對問題的深化與延伸有獨到見解'],
  ['實作與研究', '良', '實驗態度認真，能細心蒐集資料並完成實作'],
  ['實作與研究', '加油', '若能在事前規劃與材料準備上更周全，成果會更好'],
  ['實作與研究', '加油', '實驗紀錄若能更詳盡仔細，研究成果的呈現會更完整'],
  ['合作與互動', '優', '團隊合作表現優異，能主動協助組員並推動小組進度'],
  ['合作與互動', '優', '展現良好的領導與統籌能力，能帶領團隊完成任務'],
  ['合作與互動', '良', '與組員合作順暢，能共同討論並完成實作'],
  ['合作與互動', '良', '與同儕互動良好，能尊重並傾聽不同意見'],
  ['合作與互動', '加油', '建議多與組員溝通協調，釐清分工，讓合作更順利'],
  ['合作與互動', '加油', '可嘗試跨出一步，在團隊中主動提出想法或承擔領導角色'],
  ['表達與分享', '優', '樂於分享想法，能以清楚、有條理的方式表達觀點'],
  ['表達與分享', '優', '報告內容充實，呈現清楚完整'],
  ['表達與分享', '良', '願意在討論中適時表達個人想法'],
  ['表達與分享', '加油', '若能更有自信地分享自己的想法，能在討論中獲得更多收穫'],
  ['表達與分享', '加油', '在書面紀錄與表達上可再多著墨，讓學習歷程更完整'],
  ['情意與自我', '優', '具備良好的同理心，能設身處地思考他人感受'],
  ['情意與自我', '優', '能深入反思自身經驗，展現成熟的自我覺察'],
  ['情意與自我', '良', '能完成學習單並進行基本反思'],
  ['情意與自我', '加油', '可嘗試更深入地探索自我，並具體表達內心想法'],
  ['期許與鼓勵', '優', '表現可圈可點，期許持續保持熱忱，未來必能更上層樓'],
  ['期許與鼓勵', '良', '整體表現穩定，期許持續努力，展現更多潛能'],
  ['期許與鼓勵', '加油', '相信只要持續努力，必能看見自己的成長']
];
