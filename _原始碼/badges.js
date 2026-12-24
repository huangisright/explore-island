/* ===== 一線數光：徽章（2026-12-24，系統自動判斷的四個＋老師手動發） =====
   老師手動發的存在 badges/{uid}/items（只有這一種有存），在 badges.html 發、收回
   規劃：專案文件 claude/徽章系統_規劃.md
   不另外存資料：每次打開時，用學生本來就讀得到的紀錄算出來。
     走完一程：一個學期的正課章全部蓋章（補充卷不算）
     站到台上：一線之外交出作品，老師也公開了評分
     看清自己：一線之外的自評五項，至少四項和老師給的一樣（老師公開評分後才算）
     猜錯得好：預測選「有把握」卻猜錯，而且把看到的寫下來（正解在 badges-ans.js；每一章最多算一次）
   紀錄本（passport.html）放 <div id="badges"></div> 就會自動畫；老師總覽在 badges.html。 */

import { ANS } from "./badges-ans.js";

/* 正課章（補充卷：把數線捲起來、不要乘用數的、生成函數上下、裡面有一個小的自己，不算） */
export const TERMS = [
  ["七年級上", ["g7a-ch1-number-line", "g7a-ch2-skeleton", "g7a-ch2-fraction-unit", "g7a-ch3-naming"]],
  ["七年級下", ["g7b-ch1-simultaneous", "g7b-ch2-coordinates", "g7b-ch3-ratio", "g7b-ch4-inequality", "g7b-ch5-statistics", "g7b-ch6-geometry"]],
  ["八年級上", ["g8a-ch1-polynomial", "g8a-ch2-sqrt-pythagoras", "g8a-ch3-factoring", "g8a-ch4-quadratic", "g8a-ch5-statistics"]],
  ["八年級下", ["g8b-ch1-sequences", "g8b-ch2-functions", "g8b-ch3-triangle", "g8b-ch4-parallel"]],
  ["九年級上", ["g9a-ch1-similar", "g9a-ch2-circle", "g9a-ch3-proof"]],
  ["九年級下", ["g9b-ch1-quadratic", "g9b-ch2-statprob", "g9b-ch3-solids"]],
];
/* 一線之外的章（和 report-lib.js 的題庫同一套代號） */
export const EXT = [["g7a", 3, "七上"], ["g7b", 6, "七下"], ["g8a", 5, "八上"], ["g8b", 4, "八下"], ["g9a", 3, "九上"], ["g9b", 3, "九下"]]
  .flatMap(([p, n, s]) => Array.from({ length: n }, (_, i) => [p + "-" + (i + 1), s + (i + 1)]));
const N_RUBRIC = 5;

const MIN_OBS = 10;   // 「看到的」至少幾個字才算；不公布，免得變成湊字數

export const DEF = {
  light: { name: "這句有光", from: "一線數光", how: "寫出或說出讓老師停下來想的一句話", color: "#7a4a9a" },
  miss:  { name: "猜錯得好", from: "一線數光", how: "很有把握卻猜錯，還把看到的寫下來", color: "#2f7d5b" },
  term:  { name: "走完一程", from: "一線數光", how: "一個學期的正課章，每一章都蓋了章", color: "#d4952b" },
  stage: { name: "站到台上", from: "一線之外", how: "交出延伸報告，老師也公開了評分", color: "#a5473f" },
  self:  { name: "看清自己", from: "一線之外", how: "自評的五項，至少四項和老師看的一樣", color: "#4b5a9c" },
};

/* ---------- 判斷 ---------- */
/* rec：{ slug: 那一章的紀錄 }（紀錄本拿到的雲端紀錄；老師頁也是同一份） */
export function islandBadges(rec) {
  const out = [];
  TERMS.forEach(([g, slugs]) => {
    const at = slugs.map(s => rec && rec[s] && rec[s].stampAt || "");
    if (at.every(Boolean)) out.push({ id: "term", key: "term:" + g, at: at.sort().pop(), note: g + "　" + slugs.length + " 章" });
  });
  return out.concat(missBadges(rec));
}
/* 有把握、選錯、寫了觀察：一章只留最早的那一次 */
export function missBadges(rec) {
  const out = [];
  Object.entries(ANS).forEach(([slug, [ch, title, labs]]) => {
    const st = rec && rec[slug] && rec[slug].st; if (!st) return;
    const hit = Object.entries(labs).map(([id, [no, ok]]) => {
      const s = st[id]; if (!s || !s.locked || !s.done || s.conf !== "sure" || !Array.isArray(s.opts)) return null;
      const mine = s.opts.map(Number).sort((a, b) => a - b).join(","), obs = String(s.obs || "").trim();
      if (ok.split("|").includes(mine) || obs.replace(/\s/g, "").length < MIN_OBS) return null;
      return { id: "miss", key: "miss:" + slug, at: s.doneAt || s.lockedAt || "", note: ch.replace(/ /g, "") + "《" + title + "》第 " + no + " 站", guess: s.pt || "", obs };
    }).filter(Boolean).sort((a, b) => a.at.localeCompare(b.at))[0];
    if (hit) out.push(hit);
  });
  return out;
}
/* ext：[{ chap, code, sub, grade, self }]，grade 只有公開了才會有 */
export function outerBadges(ext) {
  const out = [];
  (ext || []).forEach(({ chap, code, sub, grade, self }) => {
    if (!sub || !sub.done || !grade || grade.show !== true || !grade.s) return;
    const at = grade.updated || sub.doneAt || sub.updated || "";
    out.push({ id: "stage", key: "stage:" + chap, at, note: code + "　" + (sub.title || "延伸報告") });
    if (self && self.s) {
      let same = 0, both = 0;
      for (let i = 0; i < N_RUBRIC; i++) { const a = +self.s["r" + i], b = +grade.s["r" + i]; if (a && b) { both++; if (a === b) same++; } }
      if (both === N_RUBRIC && same >= 4) out.push({ id: "self", key: "self:" + chap, at, note: code + "　五項裡 " + same + " 項和老師看的一樣" });
    }
  });
  return out;
}

/* 學生自己的一線之外資料：先看交了哪幾章，有交的才去讀評分與自評 */
export async function loadOuter(fs, db, uid) {
  const { doc, getDoc } = fs;
  const one = p => getDoc(doc(db, ...p)).then(d => d.exists() ? d.data() : null).catch(() => null);
  const subs = await Promise.all(EXT.map(([c]) => one(["ext", c, "subs", uid])));
  return Promise.all(EXT.map(async ([chap, code], i) => {
    const sub = subs[i]; if (!sub || !sub.done) return null;
    const [grade, self] = await Promise.all([one(["ext", chap, "grades", uid]), one(["ext", chap, "self", uid])]);
    return { chap, code, sub, grade, self };
  })).then(l => l.filter(Boolean));
}

/* 老師手動發的 */
export async function loadGiven(fs, db, uid) {
  const out = [];
  try { (await fs.getDocs(fs.collection(db, "badges", uid, "items"))).forEach(d => { const x = d.data(); if (DEF[x.kind]) out.push({ id: x.kind, key: "given:" + d.id, doc: d.id, given: true, at: x.at || "", note: x.note || "", obs: x.quote || "", say: x.say || "" }); }); }
  catch (e) { console.error(e); }
  return out;
}

/* ---------- 圖案 ---------- */
const MOTIF = {
  // 一句話，發著光
  light: '<path d="M30 40h40v24H48l-9 9v-9h-9Z" stroke-width="4"/><path d="M50 32v-7M36 33l-4-6M64 33l4-6" stroke-width="4"/>',
  // 走錯了，轉個彎
  miss: '<path d="M35 70V46a15 15 0 0 1 30 0v14" stroke-width="5"/><path d="M55 52l10 11 10-11" stroke-width="5"/>',
  // 從地平線升起的光（和紀錄本的扇形光同一個意思）
  term: '<path d="M22 64h56" stroke-width="4"/><path d="M33 64a17 17 0 0 1 34 0Z" fill="#fff" stroke="none"/>' +
        [-60, -30, 0, 30, 60].map(a => { const r = a * Math.PI / 180, s = Math.sin(r), c = Math.cos(r); return `<path d="M${(50 + 23 * s).toFixed(1)} ${(64 - 23 * c).toFixed(1)}L${(50 + 33 * s).toFixed(1)} ${(64 - 33 * c).toFixed(1)}" stroke-width="4"/>`; }).join(""),
  // 台子與一道照下來的光
  stage: '<path d="M38 18L62 18L76 60L24 60Z" fill="#fff" fill-opacity=".28" stroke="none"/><path d="M20 66h60M26 66v10M74 66v10" stroke-width="4"/>' +
         '<circle cx="50" cy="44" r="6" fill="#fff" stroke="none"/><path d="M50 50v10M42 60h16" stroke-width="4"/>',
  // 兩個圓疊在一起：自己看的和老師看的
  self: '<circle cx="42" cy="50" r="18" stroke-width="4"/><circle cx="58" cy="50" r="18" stroke-width="4"/><path d="M45 50l4 4 8-9" stroke-width="4"/>',
};
export function badgeSvg(id, size = 96) {
  const d = DEF[id], teeth = 24;
  let rim = "";
  for (let k = 0; k < teeth * 2; k++) { const a = k * Math.PI / teeth, r = k % 2 ? 46 : 49.5; rim += (k ? "L" : "M") + (50 + r * Math.sin(a)).toFixed(2) + " " + (50 - r * Math.cos(a)).toFixed(2); }
  return `<svg class="bd-svg" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">` +
    `<path d="${rim}Z" fill="${d.color}"/><circle cx="50" cy="50" r="41" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.4" stroke-dasharray="2 3"/>` +
    `<circle cx="50" cy="50" r="36" fill="${d.color}" stroke="#fff" stroke-width="2"/>` +
    `<g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round">${MOTIF[id]}</g></svg>`;
}

/* ---------- 紀錄本上的徽章區 ---------- */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const md = iso => { const d = new Date(iso); return isNaN(d) ? "" : (d.getMonth() + 1) + "/" + d.getDate(); };
const CSS = `
#badges{padding-block:4px 8px}
#badges h2{margin:0 0 4px;font:700 26px/1.4 var(--hand,serif)}
#badges .bd-say{margin:0 0 16px;color:var(--ink-2,#6d5560);font-size:14.5px}
.bd-list{display:flex;flex-wrap:wrap;gap:18px 28px;margin:0;padding:0;list-style:none}
.bd{display:grid;grid-template-columns:96px minmax(0,17em);gap:0 14px;align-items:center}
.bd b{display:block;font:700 21px/1.35 var(--hand,serif)}
.bd .bd-n{font-size:14px;color:var(--ink-2,#6d5560);overflow-wrap:anywhere}
.bd .bd-q{font:700 16px/1.5 var(--hand,serif);margin:3px 0;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.bd .bd-s{font-size:14.5px;overflow-wrap:anywhere}
.bd .bd-d{font-size:13px;color:var(--brick,#8a3f3a)}
.bd .bd-svg{filter:drop-shadow(0 2px 3px rgba(90,47,58,.3))}
.bd.new .bd-svg{animation:bdIn 1s cubic-bezier(.2,.9,.3,1.3) backwards}
.bd.new b::after{content:"新";margin-left:8px;font:700 12px/1 var(--sans,sans-serif);padding:3px 7px;border-radius:9px;background:var(--brick,#8a3f3a);color:#fff;vertical-align:4px}
@keyframes bdIn{from{transform:scale(.3) rotate(-40deg);opacity:0}}
@media(prefers-reduced-motion:reduce){.bd.new .bd-svg{animation:none}}
@media print{#badges{break-inside:avoid}.bd .bd-svg{filter:none}}`;
export function shelfHtml(list, seen) {
  if (!list.length) return "";
  const sorted = list.slice().sort((a, b) => (b.at || "").localeCompare(a.at || ""));
  return `<h2>我的徽章</h2><p class="bd-say">做到了，就會出現在這裡。</p><ul class="bd-list">` +
    sorted.map(x => `<li class="bd${seen && !seen.has(x.key) ? " new" : ""}" title="${esc(DEF[x.id].how)}">${badgeSvg(x.id)}<div><b>${esc(DEF[x.id].name)}</b>` +
      `${x.note ? `<div class="bd-n">${esc(x.note)}</div>` : ""}${x.obs ? `<div class="bd-q">「${esc(x.obs)}」</div>` : ""}${x.say ? `<div class="bd-s">老師：${esc(x.say)}</div>` : ""}<div class="bd-d">${x.given ? "老師給的" : esc(DEF[x.id].from)}${x.at ? "・" + esc(md(x.at)) : ""}</div></div></li>`).join("") + "</ul>";
}

/* 紀錄本：passport 登入後丟出 isl:records 事件（雲端紀錄、名單資料），這裡接著算 */
async function mount() {
  const box = document.getElementById("badges"); if (!box) return;
  const css = document.createElement("style"); css.textContent = CSS; document.head.appendChild(css);
  box.hidden = true;
  let gen = 0;
  window.addEventListener("isl:records", async e => {
    const my = ++gen, { cloud } = e.detail || {};
    if (!cloud) { box.hidden = true; box.innerHTML = ""; return; }
    let list = islandBadges(cloud);
    try {
      const { auth, db } = await import("./island-cloud.js");
      const fs = await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js");
      const u = auth.currentUser;
      if (u) { const [o, g] = await Promise.all([loadOuter(fs, db, u.uid), loadGiven(fs, db, u.uid)]); list = list.concat(outerBadges(o), g); }
    } catch (err) { console.error(err); }
    if (my !== gen) return;
    const u = (await import("./island-cloud.js")).auth.currentUser, k = "islbadge:" + (u ? u.uid : "x");
    let seen; try { seen = new Set(JSON.parse(localStorage.getItem(k) || "[]")); } catch (x) { seen = new Set(); }
    box.innerHTML = shelfHtml(list, seen);
    box.hidden = !list.length;
    try { localStorage.setItem(k, JSON.stringify(list.map(x => x.key))); } catch (x) {}
  });
}
mount();
