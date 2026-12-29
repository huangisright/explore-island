/* ===== 一線之外（章後延伸報告）共用：題庫、評分項目、圖片壓縮、雲端硬碟備份 =====
   題庫資料由 build.py 寫進頁面：window.REPORT_DATA = [{id, code, name, title, sem, qs:[{k,t,c,s,show}]}] */
import { auth } from "./island-cloud.js";

export const CH = window.REPORT_DATA || [];
export const chapById = id => CH.find(c => c.id === id);
export const SEMS = ["七上", "七下", "八上", "八下", "九上", "九下"];
export const DIR_NOTE = {
  "推廣": "把這一章的結論推到更一般的情況", "反過來": "把問題倒過來問，找出所有可能",
  "證明": "把「看起來對」說成「一定對」", "應用": "拿真實的資料、量測或實驗來用",
  "連結": "接到其他科目、高中數學或科技", "創作": "設計作品、遊戲或教具，並說出為什麼成立",
};
/* 老師評分：批改看五件事，每項 1～3 */
export const RUBRIC = ["接得回這一章", "推得比這一章遠", "推理站得住", "結論有界線", "別人看得懂"];
export const LEVEL = { 1: "待加強", 2: "做到", 3: "很好" };
/* 交海報時的「AI 用在哪裡」：no 跟其他選項互斥 */
export const AI_USE = [
  ["no", "沒有用 AI"],
  ["find", "查資料、找背景"],
  ["explain", "看不懂時請它解釋"],
  ["critic", "請它挑錯、找反例"],
  ["check", "請它檢查我的計算"],
  ["write", "請它幫忙寫或改海報上的字"],
  ["other", "其他"],
];
export const AI_LABEL = Object.fromEntries(AI_USE);
/* 延伸任務裡有要在課外做的步驟（訪問、試教、找人試玩、回家量測、實際做一次……） */
const OUTSIDE_RE = /試教|試玩|試做|訪問|找一位|找五位|請同學|家人|家裡|實際做|實測|推推看|調音|實地/;
export function needsOutside(q) { return OUTSIDE_RE.test((q.s || []).join(" ") + " " + (q.show || "")); }
/* 截止日 "2026-12-30" → "12/30（三）" */
export function fmtDue(d) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ""); if (!m) return "";
  const t = new Date(+m[1], +m[2] - 1, +m[3]);
  return (+m[2]) + "/" + (+m[3]) + "（" + "日一二三四五六"[t.getDay()] + "）";
}
export function pastDue(d) { return !!d && new Date().toISOString().slice(0, 10) > d; }
/* 進度紀錄：每交一次就多一筆 { guess, made, at }；draft:true 是寫到一半自動存的，不算交 */
export function progList(se) { return se && Array.isArray(se.progs) ? se.progs.filter(p => !p.draft) : []; }
/* 自評文件裡真的有五項打分（只交了進度紀錄、或自評填到一半自動存的，都不算） */
export function hasSelf(se) { return !!(se && se.s && RUBRIC.every((r, i) => se.s["r" + i])); }
/* 一段文字說明這份自評裡的 AI 申報；沒有申報（舊資料）回傳空字串 */
export function aiText(ai) {
  if (!ai || !Array.isArray(ai.use) || !ai.use.length) return "";
  if (ai.use.includes("no")) return "沒有用 AI";
  return ai.use.map(k => AI_LABEL[k] || k).join("、") + (ai.q ? "｜問了：" + ai.q : "") + (ai.judge ? "｜怎麼判斷：" + ai.judge : "");
}
/* 動手前的構想 plan：{ map: 選哪張思維圖, w/g/s/o: 四種說法, main: 海報主角是哪一種 }；全部選填 */
const I = (d, x = "") => '<svg viewBox="0 0 48 32" aria-hidden="true">' + (d ? '<path d="' + d + '"/>' : "") + x + "</svg>";
const C = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"/>', B = (x, y, w = 10, h = 7) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="1.5"/>';
export const MAPS = [
  ["circle", "圓圈圖", "說清楚它是什麼", "中間寫主題，外圈寫所有想得到的相關事物。", I("", C(24, 16, 13) + C(24, 16, 5))],
  ["bubble", "氣泡圖", "列出它的性質", "中間寫主題，周圍每個泡泡寫一個性質。", I("M19 13L12 8M29 13L36 8M19 19L12 24M29 19L36 24", C(24, 16, 6) + C(9, 6, 4) + C(39, 6, 4) + C(9, 26, 4) + C(39, 26, 4))],
  ["double", "雙氣泡圖", "比較兩個東西", "中間放共同點，兩側放各自才有的。", I("M17 16H20M28 16H31M9 11V8M39 11V8M9 21V24M39 21V24", C(12, 16, 5) + C(36, 16, 5) + C(24, 16, 4) + C(9, 5, 3) + C(39, 5, 3) + C(9, 27, 3) + C(39, 27, 3))],
  ["tree", "樹狀圖", "分類", "上面寫總類，往下分成幾類，每類舉例子。", I("M24 9V15M9 20V15H39V20M24 15V20", B(19, 2) + B(4, 20) + B(19, 20) + B(34, 20))],
  ["brace", "括弧圖", "拆成幾個部分", "左邊寫整體，括弧右邊寫組成它的部分。", I("M24 3C19 3 23 16 18 16C23 16 19 29 24 29", B(4, 12.5) + B(29, 2) + B(29, 12.5) + B(29, 23))],
  ["flow", "流程圖", "排出先後步驟", "一格一步，用箭頭接起來。", I("M14 16H18M30 16H34", B(4, 12.5) + B(19, 12.5) + B(34, 12.5))],
  ["multi", "複流程圖", "找原因和結果", "中間寫事件，左邊寫原因，右邊寫結果。", I("M14 7L19 14M14 25L19 18M29 14L34 7M29 18L34 25", B(4, 3) + B(4, 22) + B(19, 12.5) + B(34, 3) + B(34, 22))],
  ["bridge", "橋形圖", "找相同的關係（類比）", "橋的上下寫一組關係，下一座橋寫關係相同的另一組。", I("M3 20H11L16 11L21 20H29L34 11L39 20H46")],
];
export const MAP_BY = Object.fromEntries(MAPS.map(m => [m[0], m]));
/* 六種出題方向常用的思維圖，只是提示 */
export const MAP_TIP = { "推廣": ["flow", "bridge"], "反過來": ["multi", "tree"], "證明": ["flow", "multi"], "應用": ["circle", "double"], "連結": ["bridge", "double"], "創作": ["brace", "flow"] };
export const WAYS = [
  ["w", "語言", "不用算式，用自己的話講給沒學過的人聽。"],
  ["g", "圖形", "打算畫什麼圖、表或座標圖？圖上要標出什麼？"],
  ["s", "符號", "用算式或代數式寫出來。"],
  ["o", "實物", "可以拿什麼東西、模型或生活例子做給人看？"],
];
export const WAY_LABEL = Object.fromEntries(WAYS.map(w => [w[0], w[1]]));
export function planOf(se) { const p = (se && se.plan) || {}, o = {}; ["map", "w", "g", "s", "o", "main"].forEach(k => { o[k] = typeof p[k] === "string" ? p[k] : ""; }); return o; }
export const planCount = p => WAYS.filter(w => p[w[0]].trim()).length;
export const hasPlan = p => !!(p.map || planCount(p));
export function planText(p) { return [MAP_BY[p.map] ? "思維圖：" + MAP_BY[p.map][1] : "", ...WAYS.filter(w => p[w[0]].trim()).map(w => w[1] + (p.main === w[0] ? "（主角）" : "") + "：" + p[w[0]].trim())].filter(Boolean).join("｜"); }
export function planHtml(p) {
  return '<div class="planout">' + (MAP_BY[p.map] ? "<p><b>思維圖</b>　" + esc(MAP_BY[p.map][1]) + "（" + esc(MAP_BY[p.map][2]) + "）</p>" : "") +
    (planCount(p) ? "<dl>" + WAYS.map(w => "<div><dt>" + w[1] + (p.main === w[0] ? '<span class="tag">海報主角</span>' : "") + "</dt><dd>" + (p[w[0]].trim() ? esc(p[w[0]].trim()) : '<span class="muted">還沒寫</span>') + "</dd></div>").join("") + "</dl>" : "") + "</div>";
}
/* 每一項「做到」與「很好」長什麼樣子（學生在一線之外看得到，老師評分時也看得到） */
export const RUBRIC_DESC = [
  ["說得出這題用到這一章的哪個觀念", "把這一章的觀念當工具，一路用到結論"],
  ["做了延伸任務，有自己的計算或例子", "有課本沒有的發現：新的規律、更一般的情況，或一個反例"],
  ["每一步都說得出理由，數字算對", "結論有證明或足夠的證據，自己檢查過、找過反例"],
  ["寫出結論在什麼情況下成立", "也寫出什麼情況下不成立，並說明為什麼"],
  ["同學只看海報就看得懂結論", "圖表有標示、順序清楚，上台三分鐘講得完，問答接得住"],
];
/* 一頁海報一定要有 */
export const POSTER_MUST = [
  "題目寫在最上面",
  "一句話的結論，放在最顯眼的地方",
  "支持結論的推理、計算、圖表或資料，至少一樣是自己算、量、查、做出來的",
  "結論的適用範圍：什麼情況下不成立",
  "資料來源（查的資料、參考的網站或書）",
  "一個還想追問的問題",
];
/* 同學互評：1～3 顆星 */
export const STARS = { 1: "聽得懂", 2: "有說服力", 3: "讓我學到新東西" };

export const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
/* 題庫的迷你標記：**粗體**、*斜體數學*、^{上標}、_{下標} */
export function rich(s) {
  s = String(s ?? ""); let out = "", i = 0, bold = false;
  while (i < s.length) {
    if (s.startsWith("**", i)) { out += bold ? "</b>" : "<b>"; bold = !bold; i += 2; continue; }
    if (s[i] === "*") { const j = s.indexOf("*", i + 1); if (j > i) { out += '<i class="m">' + esc(s.slice(i + 1, j)) + "</i>"; i = j + 1; continue; } }
    if (s.startsWith("^{", i) || s.startsWith("_{", i)) {
      const j = s.indexOf("}", i);
      if (j > i) { const t = s[i] === "^" ? "sup" : "sub"; out += "<" + t + ">" + esc(s.slice(i + 2, j)) + "</" + t + ">"; i = j + 1; continue; }
    }
    out += esc(s[i]); i++;
  }
  return out + (bold ? "</b>" : "");
}
export const plain = s => String(s ?? "").replace(/[*^_{}]/g, "");
export const chapLabel = c => c.code + " " + c.name + "《" + c.title + "》";
export const fmtTime = iso => {
  if (!iso) return "";
  const d = new Date(iso); if (isNaN(d)) return "";
  const p = n => String(n).padStart(2, "0");
  return (d.getMonth() + 1) + "/" + d.getDate() + " " + p(d.getHours()) + ":" + p(d.getMinutes());
};

/* ---------- 圖片：在瀏覽器裡縮小、轉成 JPEG ---------- */
function loadImage(file) {
  return new Promise((ok, bad) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { URL.revokeObjectURL(url); ok(im); };
    im.onerror = () => { URL.revokeObjectURL(url); bad(new Error("讀不到這張圖（請改用 JPG 或 PNG）")); };
    im.src = url;
  });
}
function encode(im, side, q) {
  const k = Math.min(1, side / Math.max(im.naturalWidth, im.naturalHeight));
  const w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h);
  return cv.toDataURL("image/jpeg", q);
}
/* 回傳 { show: 展示用（存資料庫，< 900 KB）, thumb: 縮圖, full: 備份到雲端硬碟用（大一點） } */
export async function prepImage(file, withThumb) {
  const im = await loadImage(file);
  let show = "", side = 1800, q = .78;
  for (let t = 0; t < 8; t++) {
    show = encode(im, side, q);
    if (show.length < 900000) break;
    if (q > .55) q -= .08; else side = Math.round(side * .82);
  }
  const thumb = withThumb ? encode(im, 420, .62) : "";
  const full = encode(im, 2200, .8);   // 老師雲端硬碟空間有限（2026-11 已用 96%），備份版不用原尺寸
  return { show, thumb, full, w: im.naturalWidth, h: im.naturalHeight };
}

/* ---------- 原圖備份到老師的雲端硬碟（Apps Script，見 _原始碼/drive-upload.gs） ---------- */
export const driveReady = () => !!(window.ISLAND_DRIVE || "").trim();
export async function driveUpload(chap, idx, dataUrl, qk) {
  const url = (window.ISLAND_DRIVE || "").trim();
  if (!url) throw new Error("還沒設定雲端硬碟");
  const u = auth.currentUser; if (!u) throw new Error("沒有登入");
  const token = await u.getIdToken();
  const c = chapById(chap);
  const body = JSON.stringify({ token, chap, label: c ? c.code + " " + c.name : chap, i: idx, k: qk || "", data: dataUrl.split(",")[1] });
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body });
  const j = await r.json();
  if (!j.ok) throw new Error(j.err || "上傳失敗");
  return j.id;
}
