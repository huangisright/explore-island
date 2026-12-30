/* ===== 挑戰拾光：電視頁、學生頁、老師頁共用 =====
   資料（規則在 firestore.rules）：
     chal/now                正在掛的題目與狀態，不登入也讀得到：
                             { rid 這一輪的代號, pid, no, title, q:[…], fig, since 掛上的時間, round 第幾輪, first 第一份交來的時間或 null, closed 老師提早截止, count, out, solved:["801 林同學"], last:{title,names}|null, src 公布後才有 }
     chal_bank/{p01…}        題庫與答案，只有老師讀得到：{ no, t, lv, pre, q, fig, a, key, c }
     chal_subs/{rid}_{uid}   作答 { rid, uid, name, cls, seat, idea, n, at, guest? }；訪客的 cls 是單位、seat 是 0；照片在 img/{0~2}。只有本人和老師讀得到
     chal_judge/{rid}_{uid}  老師還沒公布的判定 { rid, v, say, by, who }，只有老師和協同老師讀得到
     chal_staff/{email}      協同老師 { name }：只能處理挑戰拾光，用 challenge-judge.html
     chal_results/{uid}/items/{rid}  公布後給學生本人看的 { no, title, v, say, at }
     chal_guests/{email}     用挑戰碼加入的訪客 { name, org, code, at }，只有本人和老師讀得到；挑戰碼在 config/chal
     chal_authors/{email}    投稿題目的老師 { name, school, code, at }；出題碼在 config/chalq
     chal_offers/{id}        投稿 { email, name, school, t, q, a, src, key, pre, img, st: new／in／no, at }，只有投稿的人和老師讀得到
     chal_roll/{rid}         解開的人（登入的學生看得到全名與合照）{ no, title, q, fig, names, at, pic }
     chal_mods/{rid}_{uid}   學生改題，說明見 challenge-mods.js；chal/now 的 mod 是「誰改的」（班級＋姓氏，學生同意才寫） */
export const DAY = 24 * 60 * 60 * 1000;
export const V = ["解出", "差一點", "還沒"];
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
export const rich = s => esc(s).replace(/\*([^*]+)\*/g, '<i class="m">$1</i>');
const ms = t => !t ? 0 : typeof t.toMillis === "function" ? t.toMillis() : new Date(t).getTime();
export const due = s => ms(s.first) + DAY;
/* open 等第一份／run 倒數中／review 時間到、老師在看／out 已公布有人解開 */
export function phase(s, now = Date.now()) {
  if (!s) return "none";
  if (s.out) return "out";
  if (!s.first) return s.count ? "run" : "open";      // 剛交出去、伺服器時間還沒回來
  return !s.closed && now < due(s) ? "run" : "review";
}
export function left(s, now = Date.now()) {
  const n = s.first ? Math.min(86400, Math.max(0, Math.ceil((due(s) - now) / 1000))) : 86400, p = x => String(x).padStart(2, "0");
  return p(Math.floor(n / 3600)) + ":" + p(Math.floor(n / 60) % 60) + ":" + p(n % 60);
}
/* 哪一天掛上的，只給老師看 */
export const upOn = s => { const t = new Date((ms(s.since) || Date.now()) + 8 * 3600000); return (t.getUTCMonth() + 1) + "/" + t.getUTCDate() + " 掛上"; };
/* 電視放不下太多名字：超過 12 位只列前 10 位，完整名單在登入後的榮譽榜 */
export const brief = l => (l = l || []).length > 12 ? l.slice(0, 10).join("、") + " 等 " + l.length + " 人" : l.join("、");
export function status(s) {
  const p = phase(s);
  if (p === "none") return ["還沒有題目", "掛上題目以後，就會出現在這裡"];
  if (p === "open") return s.round > 1 ? ["還沒有人解開", "上一輪都收到老師的回應了，換你試試"] : ["等你來解", "第一份交來以後，倒數 24 小時"];
  if (p === "run") return [s.count + " 個人交了", "倒數結束前都還可以交"];
  if (p === "review") return ["老師正在看", "一共 " + s.count + " 份作答"];
  return ["解開了", brief(s.solved)];
}
/* 電視上的稱呼：班級＋姓氏。電視頁不用登入就看得到，不放全名 */
const TWO = ["歐陽", "司馬", "上官", "諸葛", "司徒", "張簡", "范姜", "夏侯", "皇甫", "公孫"];
/* 訪客只顯示「訪客」加第一個字，單位和完整稱呼只有老師看得到 */
export function label(cls, name, guest) {
  const n = String(name || "").trim(), two = TWO.find(x => n.startsWith(x) && n.length > 2);
  if (guest) return "訪客 " + (two || Array.from(n)[0] || "");
  return (cls ? cls + " " : "") + (two || Array.from(n)[0] || "") + "同學";
}
export function figure(k) {
  if (k === "grid") {
    let l = ""; for (let i = 0; i < 5; i++) l += `M${4 + i * 48} 4V196M4 ${4 + i * 48}H196`;
    return `<svg class="f" viewBox="0 0 200 200" role="img" aria-label="4 乘 4 方格紙"><path d="${l}" stroke="#24489a" stroke-width="3" fill="none"/></svg>`;
  }
  if (k === "sq") {
    const h = Math.asin(25 / 65) * 180 / Math.PI, q = t => [65 * Math.cos(t * Math.PI / 180), -65 * Math.sin(t * Math.PI / 180)];
    const D = q(90 + h), B = q(180 + h), E = q(90 - h), G = q(-h), C = [B[0] + D[0], B[1] + D[1]], F = [E[0] + G[0], E[1] + G[1]];
    const j = a => a.map(p => p.map(n => n.toFixed(1)).join()).join(" "), t = (n, p, x, y) => `<text x="${p[0] + x}" y="${p[1] + y}">${n}</text>`;
    return `<svg class="f" viewBox="-104 -108 208 152" role="img" aria-label="兩個正方形 ABCD、AEFG 共用頂點 A，DE 是 50，求 BG"><g fill="#e7eef6" stroke="#24489a" stroke-width="2"><polygon points="${j([[0, 0], B, C, D])}"/><polygon points="${j([[0, 0], E, F, G])}"/></g><path d="M${j([D, E]).replace(" ", "L")}" stroke="#c8321e" stroke-width="2.4"/><path d="M${j([B, G]).replace(" ", "L")}" stroke="#c8321e" stroke-width="2.4" stroke-dasharray="6 4"/><g font-size="13" font-style="italic" text-anchor="middle" fill="#1d1d1d" font-family="serif">${t("A", [0, 0], 0, 16) + t("B", B, -8, 8) + t("C", C, -8, 2) + t("D", D, -2, -6) + t("E", E, 2, -6) + t("F", F, 9, 2) + t("G", G, 9, 8)}</g><g font-size="12" text-anchor="middle" fill="#c8321e" font-family="serif"><text x="0" y="${D[1] - 7}">50</text><text x="0" y="${B[1] + 13}">?</text></g></svg>`;
  }
  return "";
}
/* 今天的日期和每天一句，都用台灣時間；中文為自譯。前五句的出處查證見專案文件〈國中講義名言紀錄〉 */
const TW = d => new Date(d.getTime() + 8 * 3600000);
export const today = (d = new Date()) => { const t = TW(d); return `${t.getUTCMonth() + 1} 月 ${t.getUTCDate()} 日　星期${"日一二三四五六"[t.getUTCDay()]}`; };
const QUOTES = [
  ["我們用邏輯來證明，用直覺來發明。", "龐加萊《科學與方法》"],
  ["整數是親愛的上帝造的，其餘都是人的作品。", "克羅內克，1886 年演講"],
  ["數學家就像畫家或詩人，是製造規律的人。", "哈代《一個數學家的辯白》"],
  ["我從無到有，創造了一個奇特的新世界。", "鮑耶寫給父親的信，1823 年"],
  ["機率論說到底，不過是把常識化成計算。", "拉普拉斯《機率的哲學隨筆》"],
  ["我們必須知道，我們終將知道。", "希爾伯特，1930 年演講"],
  ["學而不思則罔，思而不學則殆。", "《論語．為政》"],
  ["如果我看得比較遠，那是因為站在巨人的肩膀上。", "牛頓寫給虎克的信"],
  ["數學的本質，就在於它的自由。", "康托，1883 年"],
  ["不積跬步，無以至千里；不積小流，無以成江海。", "《荀子．勸學》"],
  ["把每一個難題，盡量分成許多小部分來解決。", "笛卡兒《談談方法》"],
  ["帶來最大快樂的，不是已經知道，而是正在學習。", "高斯寫給鮑耶父親的信，1808 年"],
  ["割之彌細，所失彌少。", "劉徽《九章算術注》"],
  ["幾何學裡沒有國王專用的路。", "相傳為歐幾里得所說，見普羅克洛斯的記載"],
  ["知之為知之，不知為不知，是知也。", "《論語．為政》"]
];
export const quote = (d = new Date()) => { const [q, by] = QUOTES[Math.floor(TW(d).getTime() / DAY) % QUOTES.length]; return `<q>${esc(q)}</q><cite>${esc(by)}</cite>`; };
export const problem = s => `<h2>${esc(s.title)}</h2>${s.img ? `<img class="f" src="${esc(s.img)}" alt="題目附圖">` : figure(s.fig)}${(s.q || []).map(x => `<p>${rich(x)}</p>`).join("")}${s.mod ? `<p class="src">改題：${esc(s.mod)}</p>` : ""}${s.out && s.src ? `<p class="src">出處：${esc(s.src)}</p>` : ""}`;      // 出處公布後才出現，免得先透露線索
/* 照片在瀏覽器裡縮小成 JPEG；limit 是 base64 字數上限（Firestore 一份文件 1 MB） */
export function shrink(file, limit = 700000) {
  return new Promise((ok, bad) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onerror = () => { URL.revokeObjectURL(url); bad(new Error("讀不到這張圖，請改用 JPG 或 PNG。")); };
    im.onload = () => {
      URL.revokeObjectURL(url);
      let side = 1700, q = .8;
      for (let i = 0; i < 9; i++) {
        const k = Math.min(1, side / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        const out = c.toDataURL("image/jpeg", q);
        if (out.length < limit) return ok(out);
        if (q > .6) q -= .1; else side = Math.round(side * .8);
      }
      bad(new Error("這張照片縮不下來，請重拍一張。"));
    };
    im.src = url;
  });
}
