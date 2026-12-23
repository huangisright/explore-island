/* ===== IGP 草稿：選一位學生，把系統裡已有的資料填進學校的 IGP 表格，下載成 Word =====
   全部在老師自己的瀏覽器裡完成：不送到任何外部服務，勾選和文字也不存進資料庫，重新整理就清掉。
   勾選建議只是「評語裡有沒有提到這些字」的比對，不是評量結果，下載前要由老師看過。
   表格範本 igp-template.json 由 _原始碼/igp-template.py 從空白表格產生。 */

/* ---------- 從評語整理出優勢、待加強 ---------- */
const WEAK = /若能|如能|如果能|建議|可以?再|可嘗試|可以?多|可試著|應多|宜多|需要?(再|多|加強)|加強|仍需|尚需|尚待|有待|不足|不夠|缺乏|較少|(?<!比)較不|較為被動|容易分心|還可以|尚未|未能|偶爾|有時/;
const WISH = /期許|相信|祝福|未來必|更上層樓|繼續保持|辛苦了/;
const TRAITS = {
  "認知特質|觀察能力": /觀察/, "認知特質|記憶能力": /記憶|背誦/, "認知特質|理解能力": /理解(?!他人|同儕|別人|彼此)|領悟|掌握.{0,6}(概念|重點)/,
  "認知特質|推理能力": /推理|推論|邏輯/, "認知特質|分析能力": /分析|剖析/, "認知特質|應用能力": /應用|運用|活用/,
  "認知特質|評鑑能力": /評鑑|評估|比較.{0,8}優劣/, "認知特質|創造能力": /創意|創新|創造|獨特|獨到|與眾不同/, "認知特質|批判能力": /批判|質疑|思辨/,
  "認知特質|問題解決": /解決.{0,4}(問題|策略)|問題解決|解題/, "認知特質|後設能力": /反思|後設|自我覺察|檢視|自律|時間管理/,
  "情意特質|專注能力": /專注|專心|分心/, "情意特質|成就動機": /積極|主動|熱忱|熱情|樂於挑戰|企圖心/, "情意特質|要求完美": /完美|精益求精/,
  "情意特質|溝通協調": /溝通|協調/, "情意特質|情緒控制": /情緒/, "情意特質|挫折容忍": /挫折|放棄|堅持|毅力/, "情意特質|正向思考": /正向|樂觀/,
  "情意特質|領導能力": /領導|帶領|統籌|統整團隊/, "情意特質|合作能力": /合作|組員|團隊|分工/, "情意特質|自信心": /自信/,
  "情意特質|同理心": /同理|設身處地|傾聽|理解(他人|同儕|別人|彼此)/, "情意特質|復原力": /復原力|重新振作|調適/
};
/* 一則評語切成句子；「……，若能……」前半是優點、後半是建議，分開看 */
export function sentences(text) {
  return String(text || "").split(/[。！？!?；;\n]+/).flatMap(s => s.split(/[，,](?=若能|如能|如果能|建議|但|惟|然而|不過|可以?再|可嘗試|相信|期許)/))
    .map(s => s.trim().replace(/^(但是|但|惟|然而|不過)[，,]?/, "").replace(/^[，,、\s]+|[，,、\s]+$/g, "")).filter(s => s.length >= 5)
    .map(s => ({ text: s, kind: WEAK.test(s) ? "弱" : WISH.test(s) ? "" : "優", traits: Object.keys(TRAITS).filter(k => TRAITS[k].test(s)) }));
}
/* sources: [{ label, text }] → { evidence: {"優|認知特質|…": [句子]}, strong: 文字, weak: 文字 } */
export function analyse(sources) {
  const evidence = {}, by = { "優": [], "弱": [] }, seen = new Set();
  sources.forEach(src => {
    const mine = { "優": [], "弱": [] };
    sentences(src.text).forEach(s => {
      if (!s.kind || !s.traits.length || seen.has(s.text)) return;
      seen.add(s.text);
      s.traits.forEach(t => (evidence[s.kind + "|" + t] ||= []).push(s.text + "（" + src.label + "）"));
      mine[s.kind].push("・" + s.text + "（" + src.label + "）");
    });
    by["優"].push(mine["優"]); by["弱"].push(mine["弱"]);
  });
  const pick = (lists, n) => {            // 每門課輪流取一句，不要全部都是同一門課
    const out = [];
    for (let i = 0; out.length < n && lists.some(l => l.length > i); i++) lists.forEach(l => { if (l[i] && out.length < n) out.push(l[i]); });
    return out.join("\n");
  };
  return { evidence, strong: pick(by["優"], 6), weak: pick(by["弱"], 4) };
}

/* ---------- 從修課紀錄建議「四、教育需求評估」 ----------
   sure：有修這門課就直接勾；其他只標「建議」，由老師決定 */
const COURSE_RULES = [
  [/獨立研究/, ["特需|獨立研究"], ["認知|內容調整|獨立研究", "認知|歷程調整|研究方法訓練", "認知|結果調整|成果分享"]],
  [/領導/, ["特需|領導才能"], []],
  [/情意/, ["特需|情意發展"], ["情意|輔導重點|情意技能", "情意|輔導重點|自我認識"]],
  [/學習策略/, ["特需|學習策略"], ["認知|歷程調整|學習策略訓練", "技能|培訓重點|學習技能"]],
  [/創造|創意|STEAM|ＳＴＥＡＭ/i, ["特需|創造力"], ["認知|歷程調整|思考訓練"]],
  [/專題|專長/, ["特需|專長領域"], ["認知|內容調整|加深加廣"]],
  [/數學/, [], ["領域|數學領域"]],
  [/自然|物理|化學|生物|地科|實驗/, [], ["領域|自然科學領域"]],
  [/國文|國語文|語文|閱讀|寫作/, [], ["領域|國語文"]],
  [/英文|英語/, [], ["領域|英語文"]],
  [/資訊|程式|科技/, [], ["領域|科技領域"]]
];
export function needs(names) {
  const sure = {}, maybe = {};
  names.forEach(n => COURSE_RULES.forEach(([re, a, b]) => { if (re.test(n)) { a.forEach(k => (sure[k] ||= []).push(n)); b.forEach(k => (maybe[k] ||= []).push(n)); } }));
  return { sure, maybe };
}

/* ---------- 五、課程方案：每門課大方向的教育目標與輔導重點 ----------
   目標依課程類別給一份通用初稿（由上往下比，用第一個符合的）；輔導重點來自這位學生同一系列課程的評語裡，建議加強的面向 */
const GOALS = [
  [/獨立研究/, ["能從興趣出發，提出並聚焦可以探究的問題", "能運用合適的研究方法蒐集、分析資料，完成研究並發表成果"]],
  [/領導/, ["能認識自己的領導特質，在團隊中溝通協調、承擔責任", "能規劃並帶領活動，從經驗中反思與調整"]],
  [/情意/, ["能覺察並接納自己的特質與情緒，建立適切的自我期待", "能同理他人，發展良好的人際互動與生涯探索"]],
  [/學習策略/, ["能認識自己的學習方式，選用合適的學習策略", "能規劃、執行並檢核自己的學習計畫"]],
  [/創造|創意|STEAM|ＳＴＥＡＭ/i, ["能從不同角度發想，提出有創意的構想", "能整合跨領域知識動手實作，並測試、改良作品"]],
  [/數學/, ["能深化數學概念，靈活運用多元策略解決問題", "能推理、論證並清楚表達自己的數學想法"]],
  [/自然|物理|化學|生物|地科|實驗|科學/, ["能透過觀察與實驗探究自然現象，培養科學思考", "能分析實驗結果，提出有根據的解釋並與他人討論"]],
  [/英文|英語/, ["能加深加廣英語文的閱讀與表達能力", "能運用英語文認識不同文化並分享想法"]],
  [/國文|國語文|語文|閱讀|寫作/, ["能廣泛閱讀並深入理解、評析文本", "能以口語和寫作清楚、有創意地表達想法"]],
  [/資訊|程式|科技/, ["能運用運算思維與科技工具分析、解決問題", "能設計、實作並改良自己的作品"]]
];
const series = n => String(n || "").split(/[-－]/)[0].trim();
export function goalText(course, sources) {
  const hit = GOALS.find(([re]) => re.test(course)), focus = new Set();
  sources.filter(x => x.course === course || series(x.course) === series(course))
    .forEach(x => sentences(x.text).forEach(s => { if (s.kind === "弱") s.traits.forEach(t => focus.add(t.split("|")[1])); }));
  return "教育目標：\n" + (hit ? hit[1].map((t, i) => (i + 1) + ". " + t).join("\n") : "") + "\n輔導重點：" + [...focus].join("、");
}

/* ---------- 產生 .docx ---------- */
const xe = s => String(s ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const lines = s => xe(s).replace(/\r\n?/g, "\n").split("\n").join('</w:t><w:br/><w:t xml:space="preserve">');
const NUM = "一二三四五六七八九";
const cn = n => n < 10 ? NUM[n - 1] : n < 20 ? "十" + (n % 10 ? NUM[n % 10 - 1] : "") : String(n);
const fill = (xml, map) => xml.replace(/⟦([A-Z_]+)⟧/g, (m, k) => k in map ? map[k] : m);
/* d: { name, school, on:Set(勾選框編號), strong, weak, courses:[{ name, goal }], notes:[{date, who, topic, text, by}] } */
export function documentXml(T, d) {
  const on = new Set(d.on);
  [...on].forEach(k => { const p = k.split("|"); if (p.length === 3 && T.boxes.includes(p[0] + "|" + p[1])) on.add(p[0] + "|" + p[1]); });    // 勾了細項，大項也要勾
  const courses = d.courses.length ? d.courses.map((n, i) => {
    const x = fill(T.course, { COURSE: "(" + cn(i + 1) + ")" + xe(n.name), GOAL: lines(n.goal) });
    return i ? x.replace("<w:pPr>", "<w:pPr><w:pageBreakBefore/>") : x;
  }).join("") : T.courseBlank;
  const notes = d.notes.map(n => fill(T.note, { N_DATE: lines(n.date), N_WHO: lines(n.who), N_TOPIC: xe(n.topic), N_TEXT: lines(n.text), N_BY: xe(n.by) })).join("") +
    T.noteBlank.repeat(Math.max(d.notes.length ? 1 : 0, T.noteRows - d.notes.length));
  const xml = T.files["word/document.xml"].t.replace(/⟦B:([^⟧]+)⟧/g, (m, k) => on.has(k) ? "■" : "□");
  return fill(xml, { NAME: xe(d.name), SCHOOL: xe(d.school), STRONG: lines(d.strong), WEAK: lines(d.weak), COURSES: courses, NOTES: notes });
}
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
/* 不壓縮的 zip，Word、LibreOffice、Google 文件都能開 */
function zip(files) {
  const enc = new TextEncoder(), parts = [], dir = []; let at = 0, dirLen = 0;
  files.forEach(([name, data]) => {
    const nm = enc.encode(name), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46));
    h.setUint32(0, 0x04034b50, true); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true);
    [[h, 4], [c, 6]].forEach(([v, o]) => {
      v.setUint16(o, 20, true); v.setUint16(o + 2, 0x0800, true); v.setUint16(o + 8, 0x21, true);
      v.setUint32(o + 10, crc, true); v.setUint32(o + 14, data.length, true); v.setUint32(o + 18, data.length, true); v.setUint16(o + 22, nm.length, true);
    });
    c.setUint32(42, at, true);
    parts.push(h.buffer, nm, data); dir.push(c.buffer, nm);
    at += 30 + nm.length + data.length; dirLen += 46 + nm.length;
  });
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, dirLen, true); e.setUint32(16, at, true);
  return new Blob([...parts, ...dir, e.buffer], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
}
export function buildDocx(T, d) {
  const enc = new TextEncoder();
  return zip(Object.entries(T.files).map(([n, f]) => [n, n === "word/document.xml" ? enc.encode(documentXml(T, d)) : f.t !== undefined ? enc.encode(f.t) : Uint8Array.from(atob(f.b), c => c.charCodeAt(0))]));
}

/* ---------- 畫面 ---------- */
let TPL = null;
const loadTpl = () => TPL ||= fetch(new URL("./igp-template.json?v=1", import.meta.url)).then(r => { if (!r.ok) throw new Error("讀不到 IGP 表格範本"); return r.json(); }).catch(e => { TPL = null; throw e; });
const MANUAL = ["一、基本資料、家庭成員、家庭狀況", "一（四）教育轉銜紀錄（只先填國中校名）", "二、鑑定資料、測驗、興趣分析、得獎紀錄", "三、學科能力的勾選（評語看不出來，請老師判斷）", "五、各課程每週的課程設計、教學與評量方式", "六、會議紀錄；七、重新安置紀錄"];
const CSS = `.igp h3{font-size:15px;margin:14px 0 6px}.igp .bx{display:flex;flex-wrap:wrap;gap:6px}.igp .bx label{border:1px solid var(--edge);border-radius:5px;padding:3px 10px 3px 7px;font-size:14px;background:var(--paper);cursor:pointer}
.igp .bx label.on{border-color:var(--green);background:var(--green-soft)}.igp .bx label.sg:not(.on){border:1px dashed var(--orange);background:var(--orange-soft)}
.igp .two{display:grid;grid-template-columns:1fr 1fr;gap:20px}@media(max-width:760px){.igp .two{grid-template-columns:1fr}}
.igp #gGoal textarea{min-height:130px}.igp .src{display:flex;gap:8px;align-items:flex-start;padding:7px 0;border-top:1px dashed var(--edge-soft);font-size:14px}.igp .src input{margin-top:6px}.igp .src b{display:block;font-size:12.5px;color:var(--ink-3)}
.igp textarea{min-height:150px;font-size:14px}.igp .ev{font-size:13px;color:var(--ink-2);margin:3px 0}`;

const rocDate = d => { const [y, m, day] = d.split("-"); return (y - 1911) + "年\n" + +m + "/" + +day; };      // 儲存格很窄，分兩行

/* ctx: { S, api, esc, keyOf, isSummary, toast, pane, isOpen } */
export async function drawIgp(ctx) {
  const { S, esc, keyOf, isSummary, pane } = ctx;
  if (!document.getElementById("igpCss")) document.head.insertAdjacentHTML("beforeend", '<style id="igpCss">' + CSS + "</style>");
  pane.innerHTML = '<p class="muted">讀取中…</p>';
  let T;
  try { T = await loadTpl(); } catch (e) { if (ctx.isOpen()) pane.innerHTML = '<div class="banner">讀取失敗：' + esc(e.message) + "，請再點一次分頁。</div>"; return; }
  if (!ctx.isOpen()) return;
  const G = S.igp ||= { sid: "", by: {} };
  const grades = [...new Set(S.students.map(s => s.grade))];
  pane.innerHTML = '<div class="igp"><div class="card"><div class="row"><h2>IGP 草稿</h2><select id="gS" aria-label="學生"><option value="">選一位學生</option>' +
    grades.map(g => '<optgroup label="' + esc(g) + '">' + S.students.filter(s => s.grade === g).map(s => '<option value="' + esc(s.id) + '">' + esc(s.name) + "</option>").join("") + "</optgroup>").join("") +
    '</select></div><p class="muted" style="margin:0">把系統裡的評語和修課紀錄填進學校的 IGP 表格，下載成 Word 再補完。這是草稿，正式的 IGP 仍要由老師、行政、學生和家長一起討論訂定。這一頁的勾選和文字不會存檔，重新整理就會清掉。</p></div><div id="gBody"></div></div>';
  const sel = pane.querySelector("#gS"), body = pane.querySelector("#gBody");
  if (!S.students.some(s => s.id === G.sid)) G.sid = "";
  sel.value = G.sid;
  sel.onchange = () => { G.sid = sel.value; student(); };
  student();

  function student() {
    const st = S.students.find(s => s.id === G.sid);
    if (!st) { body.innerHTML = ""; return; }
    const inSem = c => !S.sem || c.semester === S.sem;
    const taken = S.courses.filter(c => !isSummary(c.name) && inSem(c) && st.enroll && st.enroll[c.id] && st.enroll[c.id] !== "未修");
    const g = G.by[st.id + "/" + (S.sem || "")] ||= { src: {}, box: {}, strong: null, weak: null, course: {}, goal: {}, note: {} };      // 只記老師動過的，其他隨評語重算
    /* 依據的評語：本學年的先；還沒有完成的，就用最近一個學年的 */
    const src = S.courses.filter(c => inSem(c) && (S.comments[keyOf(st.id, c.id)] || {}).text).map(c => {
      const m = S.comments[keyOf(st.id, c.id)];
      return { id: "c" + c.id, year: S.cfg.year, label: isSummary(c.name) ? "綜合評述" : c.name, sem: c.semester, text: m.text, draft: m.status !== "完成" };
    });
    const past = (S.history || []).filter(h => h.name === st.name && h.text).sort((a, b) => Number(b.year) - Number(a.year)).map(h => ({ id: ["h", h.year, h.course, h.semester].join("|"), year: h.year, label: h.course, sem: h.semester, text: h.text }));
    const useNow = src.some(x => !x.draft), last = past.length ? past[0].year : "";
    src.forEach(x => { x.def = !x.draft; }); past.forEach(x => { x.def = !useNow && x.year === last; });
    const all = src.concat(past);
    const isOn = x => g.src[x.id] ?? x.def;
    const N = needs(taken.map(c => c.name));
    let R, goalOf;
    const boxOn = k => g.box[k] ?? (k[0] === "優" ? !!R.evidence[k] : !!N.sure[k]);
    const why = k => R.evidence[k] || N.sure[k] || N.maybe[k];

    body.innerHTML = '<div class="card"><b>依據的評語</b><p class="muted" style="margin:4px 0">' + (all.length ? (useNow ? "先勾了已完成的評語。" : "這學期還沒有完成的評語，先用 " + esc(last || S.cfg.year) + " 學年的。") + "改勾選，下面的建議會跟著變；您自己改過的地方不會動。" : "這位學生還沒有任何評語，優弱勢請自己勾、自己寫。") + '</p><div id="gSrc"></div></div>' +
      '<div class="card"><b>三、優弱勢能力評析</b><p class="muted" style="margin:4px 0">優勢：評語有提到就先勾。弱勢：只用橘色虛線標出來，要不要勾由您決定。這只是文字比對，不是評量結果。</p><div class="two"><div data-side="優"></div><div data-side="弱"></div></div></div>' +
      '<div class="card"><b>四、教育需求評估</b><p class="muted" style="margin:4px 0">特殊需求課程依修課紀錄先勾；橘色虛線是可以考慮的。「其他」請在 Word 裡寫。</p><div id="gNeed"></div></div>' +
      '<div class="card"><b>五、課程方案</b><p class="muted" style="margin:4px 0">每門勾選的課各印一張週次表，第一列「全學期」寫大方向的教育目標與輔導重點。目標是依課程類別給的通用初稿，輔導重點取自這位學生的評語，都請改成適合他的。</p><div class="bx" id="gCourse"></div><div class="two" id="gGoal"></div></div>' +
      '<div class="card"><b>八、晤談或輔導紀錄</b><p class="muted" style="margin:4px 0">只列出您自己寫的，預設都不放。IGP 會給家長和其他老師看，請挑適合公開的。</p><div id="gNote"><button class="sm" id="gNoteBtn">從我的晤談紀錄挑選</button></div></div>' +
      '<div class="card"><b>下載後要在 Word 補的</b><ul class="muted" style="margin:6px 0 12px;padding-left:20px">' + MANUAL.map(x => "<li>" + x + "</li>").join("") + '</ul><button class="p" id="gGo">下載 IGP 草稿（Word）</button> <span class="muted" id="gMsg"></span></div>';

    const boxes = (el, keys) => {
      el.innerHTML = keys.map(k => { const s = why(k); return '<label class="' + (boxOn(k) ? "on" : "") + (s ? " sg" : "") + '" title="' + esc((s || []).join("\n")) + '"><input type="checkbox" data-k="' + esc(k) + '"' + (boxOn(k) ? " checked" : "") + "> " + esc(k.split("|").pop()) + "</label>"; }).join("");
      el.querySelectorAll("input").forEach(i => i.onchange = () => { g.box[i.dataset.k] = i.checked; i.parentNode.classList.toggle("on", i.checked); });
    };
    const groups = (el, prefix) => {       // 依「大類」分組，各組一個標題
      const by = new Map();
      T.boxes.filter(k => k.startsWith(prefix) && !k.endsWith("|其他")).forEach(k => { const p = k.split("|"), h = p.length === 3 ? p[1] : ""; if (p.length === 2 && T.boxes.some(x => x.startsWith(k + "|"))) return; if (!by.has(h)) by.set(h, []); by.get(h).push(k); });
      by.forEach((ks, h) => { const d = document.createElement("div"); d.innerHTML = (h ? '<h3 class="muted">' + esc(h) + "</h3>" : "") + '<div class="bx"></div>'; el.append(d); boxes(d.querySelector(".bx"), ks); });
    };
    const traits = () => {
      R = analyse(all.filter(isOn).map(x => ({ label: (x.year !== S.cfg.year ? x.year + " " : "") + x.label, text: x.text })));
      [["優", "strong", "優勢"], ["弱", "weak", "弱勢"]].forEach(([side, key, nm]) => {
        const el = body.querySelector('[data-side="' + side + '"]');
        el.innerHTML = "<h3>" + nm + "能力</h3>"; groups(el, side + "|");
        const ev = Object.keys(R.evidence).filter(k => k[0] === side);
        el.insertAdjacentHTML("beforeend", (ev.length ? '<details style="margin-top:10px"><summary>看是哪幾句（' + ev.length + ' 項）</summary><div class="in">' + ev.map(k => '<div class="ev"><b>' + esc(k.split("|").pop()) + "</b>：" + esc(R.evidence[k].join("；")) + "</div>").join("") + "</div></details>" : "") +
          "<h3>" + nm + '能力質性描述</h3><textarea aria-label="' + nm + '能力質性描述"></textarea>');
        const ta = el.querySelector("textarea");
        ta.value = g[key] ?? R[key]; ta.oninput = () => { g[key] = ta.value; };
      });
    };
    const sb = body.querySelector("#gSrc");
    sb.innerHTML = all.map((x, i) => '<label class="src"><input type="checkbox" data-i="' + i + '"' + (isOn(x) ? " checked" : "") + "><span><b>" + esc(x.year + "・" + x.label + "（" + x.sem + "）") + (x.draft ? "・草稿，還沒完成" : "") + "</b>" + esc(x.text) + "</span></label>").join("");
    sb.querySelectorAll("input").forEach(i => i.onchange = () => { g.src[all[+i.dataset.i].id] = i.checked; traits(); goals(); });
    traits();
    [["領域", "領域學習課程"], ["特需", "特殊需求課程"], ["認知", "認知教學方面"], ["情意", "情意輔導方面"], ["技能", "技能培訓方面"]].forEach(([k, h]) => { const d = document.createElement("div"); d.innerHTML = "<h3>" + h + "</h3>"; body.querySelector("#gNeed").append(d); groups(d, k + "|"); });
    const cOn = c => g.course[c.id] ?? true, cb = body.querySelector("#gCourse");
    cb.innerHTML = taken.map((c, i) => '<label class="' + (cOn(c) ? "on" : "") + '"><input type="checkbox" data-i="' + i + '"' + (cOn(c) ? " checked" : "") + "> " + esc(c.name) + (S.sem ? "" : "（" + esc(c.semester) + "）") + "</label>").join("") || '<span class="muted">系統裡還沒有這位學生這學期的修課紀錄，會留一張空白表。</span>';
    cb.querySelectorAll("input").forEach(i => i.onchange = () => { g.course[taken[+i.dataset.i].id] = i.checked; i.parentNode.classList.toggle("on", i.checked); goals(); });

    const goals = () => {
      const from = all.filter(isOn).map(x => ({ course: x.label, text: x.text })), list = taken.filter(cOn), el = body.querySelector("#gGoal");
      goalOf = c => g.goal[c.id] ?? goalText(c.name, from);
      el.innerHTML = list.map(c => "<div><h3>" + esc(c.name) + (S.sem ? "" : "（" + esc(c.semester) + "）") + '</h3><textarea aria-label="' + esc(c.name) + '的教育目標與輔導重點">' + esc(goalOf(c)) + "</textarea></div>").join("");
      el.querySelectorAll("textarea").forEach((ta, i) => ta.oninput = () => { g.goal[list[i].id] = ta.value; });
    };
    goals();

    let mine = [];
    const nb = body.querySelector("#gNote");
    const showNotes = async () => {
      nb.innerHTML = '<p class="muted">讀取中…</p>';
      try { mine = (await ctx.api("notes")).notes.filter(n => n.students.some(s => s.sid === st.id || s.name === st.name)).sort((a, b) => a.date.localeCompare(b.date)); }
      catch (e) { nb.innerHTML = '<div class="banner">讀取失敗：' + esc(e.message) + "</div>"; return; }
      g.noteOpen = true;
      nb.innerHTML = mine.map((n, i) => '<label class="src"><input type="checkbox" data-i="' + i + '"' + (g.note[n.id] ? " checked" : "") + "><span><b>" + esc(n.date.replace(/-/g, "/")) + (n.topic ? "・" + esc(n.topic) : "") + (n.students.length > 1 ? '・<span style="color:var(--orange)">這筆和別的學生一起談，放進去前請確認內容沒有提到別人</span>' : "") + "</b>" + esc(n.text) + "</span></label>").join("") || '<p class="muted">您沒有寫過這位學生的晤談紀錄。</p>';
      nb.querySelectorAll("input").forEach(i => i.onchange = () => { g.note[mine[+i.dataset.i].id] = i.checked; });
    };
    if (g.noteOpen) showNotes(); else body.querySelector("#gNoteBtn").onclick = showNotes;

    body.querySelector("#gGo").onclick = () => {
      const msg = body.querySelector("#gMsg");
      try {
        const blob = buildDocx(T, {
          name: st.name, school: "金城國中", on: T.boxes.filter(boxOn), strong: g.strong ?? R.strong, weak: g.weak ?? R.weak,
          courses: taken.filter(cOn).map(c => ({ name: c.name + (S.sem ? "" : "（" + c.semester + "）"), goal: goalOf(c) })),
          notes: mine.filter(n => g.note[n.id]).map(n => ({ date: rocDate(n.date), who: st.name + "\n" + S.myName, topic: n.topic, text: n.text + (n.next ? "\n後續：" + n.next : ""), by: S.myName }))
        });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = S.cfg.year + (S.sem || "學年") + " IGP草稿 " + st.name + ".docx";
        document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        msg.textContent = "已下載。檔案裡有學生個資，請存放在安全的地方。";
      } catch (e) { msg.textContent = "產生失敗：" + e.message; }
    };
  }
}
