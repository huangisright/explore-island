/* ===== 探索島：Google 登入＋雲端存檔（Firebase） =====
   單元頁與紀錄本共用。名單制：名單上的帳號才會存到雲端；第一次登入時輸入老師給的加入碼，就能自己加入名單。
   空殼頁（window.ISLAND_GATE）：頁面本身沒有教材，登入且在名單上（或是老師帳號）之後，才從 Firestore 的 content/{slug} 把內容載進來。 */
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, getDocs, getDocsFromServer, collection } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

/* 主管理者：寫死、不能被移除（Firebase 專案也在這個帳號底下） */
export const TEACHER = "kb5936@cnc.km.edu.tw";
export const ROLES = { admin: "管理者", teacher: "老師", viewer: "檢視" };
export const app = initializeApp(window.ISLAND_FIREBASE);
export const auth = getAuth(app);
export const db = getFirestore(app);

export function login() {
  const p = new GoogleAuthProvider();
  p.setCustomParameters({ prompt: "select_account" });
  return signInWithPopup(auth, p);
}
/* 這個分頁剛確認過名單的記號：回首頁時直接開地圖，不再停在入口（名單照樣在背景查）。登出就清掉，關掉分頁也會消失 */
const PASS = "isl:pass";
const setPass = () => { try { sessionStorage.setItem(PASS, "1"); } catch (e) {} };
const clearPass = () => { try { sessionStorage.removeItem(PASS); } catch (e) {} };
export const logout = () => { clearPass(); return signOut(auth); };
export const emailOf = u => (u && u.email || "").toLowerCase();

/* 這個帳號在老師帳號清單上的層級：admin／teacher／viewer，不是老師回傳 "" */
export async function staffRole(user) {
  if (!user) return "";
  if (emailOf(user) === TEACHER) return "admin";
  try {
    const r = await getDoc(doc(db, "staff", emailOf(user)));
    return r.exists() && ROLES[r.data().role] ? r.data().role : "";
  } catch (e) { return ""; }
}

/* 任何 Google 帳號第一次登入，輸入老師給的加入碼就能自己加入名單 */
export const canSelfJoin = u => !!u && u.emailVerified !== false && emailOf(u) !== TEACHER;  // 老師帳號另外在 staffRole 先擋掉

/* 這個帳號在不在名單上；在的話回傳名單資料 */
export async function rosterOf(user) {
  try {
    const r = await getDoc(doc(db, "roster", emailOf(user)));
    return r.exists() ? r.data() : null;
  } catch (e) { return null; }
}

const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const newer = (a, b) => (a && a.updated || "") >= (b && b.updated || "") ? a : b;
const hasWork = s => s && s.st && Object.values(s.st).some(x => x.locked || x.done || (x.pred || "").trim() || (x.obs || "").trim());

/* ---------- 登出前先確認都存到雲端了（2026-12-24） ----------
   以前登出會直接清掉本機紀錄，雲端沒存成功時就整份不見。現在逐章和雲端比對，沒存到的補存；
   只清「確定雲端有」的那幾章，有任何一章沒存到就不登出。 */
const WAIT = 10000;    // 斷網時 setDoc 不會報錯、只會一直等，所以自己設時限
const within = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("timeout")), WAIT))]);
const unitBody = S => ({ data: JSON.stringify(S), updated: S.updated || "", n: S.n || 0, nd: S.nd || 0, q: S.q || 0, qd: S.qd || 0, stampAt: S.stampAt || "" });
/* 回傳沒存到的章數；0 表示都在雲端，本機也清好了 */
async function flushLocal(u) {
  const pre = "isl:" + u.uid + ":", mine = [];
  let keys = [];
  try { keys = Object.keys(localStorage).filter(k => k.startsWith(pre) && k !== pre + "name"); } catch (e) { return 0; }
  keys.forEach(k => {
    const raw = localStorage.getItem(k);
    let S = null; try { S = JSON.parse(raw); } catch (e) {}
    mine.push({ k, raw, S, slug: k.slice(pre.length) });
  });
  const work = mine.filter(x => x.S && x.S.updated);
  const bad = new Set();
  if (work.length) {
    const cloud = {};
    try { (await within(getDocsFromServer(collection(db, "records", u.uid, "units")))).forEach(d => { cloud[d.id] = d.data().updated || ""; }); }
    catch (e) { return work.length; }
    await Promise.all(work.filter(x => x.S.updated > (cloud[x.slug] || "")).map(async x => {
      try { await within(setDoc(doc(db, "records", u.uid, "units", x.slug), unitBody(x.S))); }
      catch (e) { bad.add(x.k); }
    }));
  }
  mine.forEach(x => {
    if (bad.has(x.k)) return;
    if (localStorage.getItem(x.k) !== x.raw) { bad.add(x.k); return; }   // 存的時候又改了：這一份還沒存到
    localStorage.removeItem(x.k);
  });
  if (!bad.size) localStorage.removeItem(pre + "name");
  return bad.size;
}
/* 沒存成功時的提醒：再試一次，或先登出但把紀錄留在這台電腦 */
function holdBar(bar, n, retry, leave) {
  bar.innerHTML = '<span class="warn" role="alert">還有 ' + n + ' 章沒有存到雲端，所以先不登出。</span>' +
    '<span>紀錄還在這台電腦。請確認網路，再按「再試一次」。</span><button class="primary">再試一次</button>' +
    '<button style="margin-left:0">先登出，紀錄留在這台電腦</button>' +
    '<span style="flex-basis:100%">選「先登出」的話，下次要用<b>同一台電腦</b>登入，打開那一章才會補存；在那之前請不要清除瀏覽器資料。</span>';
  const b = bar.querySelectorAll("button");
  b[0].onclick = retry; b[1].onclick = leave;
}

/* 登入列（單元頁與紀錄本共用的外觀） */
export function authBar(where) {
  const bar = document.createElement("div");
  bar.className = "isl-auth";
  where.before(bar);
  const css = document.createElement("style");
  css.textContent = `.isl-auth{margin:0 0 8px;padding:10px 16px;border:1px solid var(--edge);border-radius:5px;background:var(--card);
    display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;font-size:14px;color:var(--ink-2)}
  .isl-auth b{color:var(--ink)} .isl-auth .ok{color:var(--green);font-weight:700} .isl-auth .warn{color:var(--orange);font-weight:700}
  .isl-auth button{font:inherit;font-size:14px;font-weight:600;padding:5px 14px;border-radius:5px;cursor:pointer;margin-left:auto}
  @media print{.isl-auth{display:none!important}}`;
  document.head.appendChild(css);
  return bar;
}

/* 第一次登入：學生自己填班級、座號、姓名，加入名單。成功回傳名單資料 */
export function joinForm(bar, u, onDone, onCancel) {
  const nm = (u.displayName || "").replace(/\s+/g, "").slice(0, 20);
  bar.innerHTML = '<span>第一次登入 <b>' + esc(u.email) + '</b>，請填一次：</span>' +
    '<input id="jc" placeholder="班級 例 801" size="7" inputmode="numeric"> <input id="js" placeholder="座號" size="4" inputmode="numeric"> ' +
    '<input id="jn" placeholder="姓名" size="8" value="' + esc(nm) + '"> <input id="jk" placeholder="加入碼（老師給）" size="12" autocomplete="off"> <button class="primary" id="jok">加入</button><button id="jx" style="margin-left:0">換帳號</button><span class="warn" id="jm"></span>';
  const css = document.createElement("style");
  css.textContent = ".isl-auth input{font:inherit;font-size:14px;padding:4px 8px;border:1px solid var(--edge);border-radius:5px;background:var(--bg,#fff);color:var(--ink)}";
  bar.appendChild(css);
  const $ = id => bar.querySelector("#" + id), m = $("jm");
  $("jx").onclick = onCancel;
  $("jok").onclick = async () => {
    const cls = $("jc").value.trim(), seatRaw = $("js").value.trim(), name = $("jn").value.trim();
    if (!/^\d{3}$/.test(cls)) { m.textContent = "班級請填三位數，例如 801"; return; }
    if (!/^\d{1,2}$/.test(seatRaw)) { m.textContent = "座號請填數字"; return; }
    if (!name || name.length > 20) { m.textContent = "請填姓名"; return; }
    const code = $("jk").value.trim();
    if (!code) { m.textContent = "請輸入老師給的加入碼"; return; }
    const r = { cls, seat: +seatRaw, name, self: true, code };
    $("jok").disabled = true; m.textContent = "加入中…";
    try { await setDoc(doc(db, "roster", emailOf(u)), r); onDone(r); }
    catch (e) {
      $("jok").disabled = false;
      m.textContent = (e.code === "permission-denied") ? "加入碼不對，請再確認一次" : "加入失敗，請再按一次或找老師（" + (e.code || e.message) + "）";
    }
  };
}

/* ---------- 章節頁的登入遮罩 ---------- */
/* 沒登入、或不在名單上：整頁蓋住，只留登入列；確認過才掀開。教材本身仍在頁面裡（真正擋內容的是空殼頁），這層是讓學生一定先登入 */
function makeCover(bar) {
  const home = document.createComment("isl-bar");
  bar.before(home);
  const c = document.createElement("div");
  c.className = "isl-cover";
  const t = (document.title || "").replace(/\s*[｜|].*$/, "");
  c.innerHTML = '<div class="isl-cover-in"><p class="isl-cover-site">一線數光</p><h2>' + esc(t) + '</h2>' +
    '<p class="isl-cover-say">這一頁要先登入才能用。</p><div class="isl-cover-bar"></div>' +
    '<p class="isl-cover-fine">請用<b>縣網帳號（@cnc.km.edu.tw）</b>或<b>自己的 Google 帳號</b>；學校的 @kcjh.km.edu.tw 帳號登不進來。第一次登入要輸入老師給的加入碼。<br><a href="index.html">回一線數光首頁</a></p></div>';
  const css = document.createElement("style");
  css.textContent = `.isl-cover{position:fixed;inset:0;z-index:2147482000;background:var(--card,#fffdf8);color:var(--ink,#1d1d1d);overflow:auto;
      display:flex;align-items:center;justify-content:center;padding:24px 16px}
    .isl-cover-in{max-width:640px;width:100%;text-align:center}
    .isl-cover-in>p,.isl-cover-in>h2{text-align:center!important;max-width:none!important;margin-left:auto!important;margin-right:auto!important;padding:0!important;text-indent:0!important}
    .isl-cover-site{margin:0;font-size:15px;letter-spacing:.2em;color:var(--ink-2,#666)}
    .isl-cover h2{margin:6px 0 10px;font-size:clamp(22px,4.5vw,30px);line-height:1.35}
    .isl-cover-say{margin:0 0 18px;color:var(--ink-2,#555);font-size:15.5px}
    .isl-cover .isl-auth{justify-content:center;font-size:15.5px;padding:16px 18px}
    .isl-cover .isl-auth button{margin-left:0;font-size:17px;padding:7px 24px}
    .isl-cover-fine{margin:16px 0 0;font-size:13.5px;color:var(--ink-3,#888);line-height:1.7}
    .isl-cover-fine a{color:inherit}
    @media print{.isl-cover{display:none!important}}`;
  c.appendChild(css);
  const slot = c.querySelector(".isl-cover-bar");
  let shut = false;
  return {
    close() {                       // 蓋住：登入列搬進遮罩
      if (shut) return; shut = true;
      slot.appendChild(bar); document.body.appendChild(c);
      document.documentElement.style.overflow = "hidden";
    },
    open() {                        // 掀開：登入列放回原位
      if (!shut) return; shut = false;
      home.after(bar); c.remove();
      document.documentElement.style.overflow = "";
      if (location.hash.length > 1) { let e = null; try { e = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (x) {} if (e) e.scrollIntoView(); }
    }
  };
}

/* ---------- 預測的把握程度＋記錄後的對照（2026-11-29） ----------
   放在這裡而不是 island.js：island.js 內嵌在每一個章節頁，改它要重產全部頁面；這支是共用檔。
   資料存在原本那份紀錄裡：S.st[站].conf ＝ "sure"（有把握）／"unsure"（不太確定），老師頁讀得到。 */
const CONF = { sure: "有把握", unsure: "不太確定" };
function predictPlus() {
  const API = window.ISLAND_API, C = API.config;
  if (!document.getElementById("isl-plus-css")) {
    const css = document.createElement("style"); css.id = "isl-plus-css";
    css.textContent = `.isl-conf{margin:0;padding:10px 22px 14px;background:var(--indigo-soft);border-bottom:1px solid var(--edge-soft);font-size:14.5px;color:var(--ink)}
    .isl-conf .isl-k{font-size:12.5px;letter-spacing:.14em;font-weight:700;color:var(--indigo);margin-bottom:6px}
    .isl-conf label{display:inline-flex;align-items:center;gap:6px;margin:2px 18px 2px 0;cursor:pointer}
    .isl-conf .warn{color:var(--orange);font-weight:700;margin-left:4px}
    .isl-cmp{margin:6px 10px 0;padding:10px 16px;border:1.5px dashed var(--indigo);border-radius:6px;font-size:14.5px;color:var(--ink-2);background:var(--card)}
    .isl-cmp b{color:var(--indigo)} .isl-cmp .tag{display:inline-block;font-size:12.5px;padding:0 8px;border-radius:9px;border:1px solid var(--edge);margin-left:4px}
    @media print{.isl-conf{display:none!important}}`;
    document.head.appendChild(css);
  }
  Object.keys(C.stations).forEach(id => {
    const cfg = C.stations[id], lab = document.getElementById(id);
    if (!lab || cfg.mode !== "predict" || !lab._islRender || lab._islPlus) return;
    lab._islPlus = true;
    const orig = lab._islRender;
    const pbox = lab.querySelector(".lab-head").nextElementSibling;   // island.js 把預測框放在 .lab-head 正後面
    const foot = lab.querySelector(".lab-foot"), obox = lab.querySelector(".isl-obs");
    const s = () => API.state().st[id] || {};
    const conf = document.createElement("div"); conf.className = "isl-conf";
    pbox.after(conf);
    const cmp = document.createElement("div"); cmp.className = "isl-cmp";
    if (foot) foot.before(cmp); else (obox || pbox).after(cmp);
    const touch = () => { const ta = pbox.querySelector("textarea"); if (ta) ta.dispatchEvent(new Event("input", { bubbles: true })); };  // 借 island.js 的存檔
    // 沒選把握程度，就攔下「預測寫好了」那一鍵
    pbox.addEventListener("click", e => {
      if (!e.target.closest(".isl-btn.primary") || s().locked || s().conf) return;
      e.stopImmediatePropagation(); e.preventDefault();
      const w = conf.querySelector(".warn"); if (w) w.textContent = "還差這一格：選一個";
    }, true);
    const draw = () => {
      const x = s();
      if (x.locked) {
        conf.hidden = true;
        const mine = pbox.querySelector(".isl-mine b");
        if (mine && x.conf && !pbox.querySelector(".isl-mine .tag")) mine.insertAdjacentHTML("afterend", '<span class="tag">' + CONF[x.conf] + "</span>");
      } else {
        conf.hidden = false;
        // 放在答案（選項與理由）和「預測寫好了」按鈕之間：先寫答案，再選把握，最後送出
        const row = pbox.querySelector(".isl-row");
        if (row) row.before(conf); else pbox.after(conf);
        conf.innerHTML = '<div class="isl-k">這個預測，你有幾分把握？</div>' +
          Object.keys(CONF).map(k => '<label><input type="radio" name="cf-' + id + '" value="' + k + '"' + (x.conf === k ? " checked" : "") + "> " + CONF[k] + "</label>").join("") +
          '<span class="warn"></span>';
        conf.querySelectorAll("input").forEach(r => r.onchange = () => {
          const st = API.state(); st.st[id] = st.st[id] || {}; st.st[id].conf = r.value;
          conf.querySelector(".warn").textContent = ""; touch();
        });
      }
      const show = x.locked && x.done;
      cmp.hidden = !show;
      if (show) cmp.innerHTML = "<div>對照一下：你原本猜的是 <b>" + esc(x.pt || "") + "</b>" + (x.conf ? '<span class="tag">' + CONF[x.conf] + "</span>" : "") + "</div>" +
        "<div>" + (foot ? "看完下面這一段，" : "") + "哪裡和你想的一樣？哪裡不一樣？猜錯的地方，往往就是這一站最值得記住的地方。</div>";
    };
    lab._islRender = () => { orig(); draw(); };
    draw();
  });
}

/* ---------- 單元頁 ---------- */
function unitPage(gated) {
  const API = window.ISLAND_API;
  try { predictPlus(); } catch (e) { console.error(e); }
  const C = API.config, store = API.store;
  const anonKey = "isl:" + C.slug;
  const bar = authBar(API.progressBox);
  let user = null, timer = null, held = false, status = "", unitRef = null, profRef = null, rosterName = "", staff = "";
  const cover = gated ? { close() {}, open() {} } : makeCover(bar);   // 空殼頁已經在載入前擋過了
  cover.close();
  bar.innerHTML = "<span>確認登入中…</span>";

  const paint = () => {
    if (user && (unitRef || staff)) { setPass(); cover.open(); } else cover.close();
    if (!user) {
      bar.innerHTML = '<span>用縣網帳號或自己的 Google 帳號登入，紀錄會存到雲端，換電腦也接得下去（@kcjh 校內帳號登不進來）。</span><button class="primary">用 Google 登入</button>';
      bar.querySelector("button").onclick = () => login().catch(e => { status = "登入沒有完成：" + (e.code || e.message); paintMsg(); });
      return;
    }
    if (!unitRef) {
      bar.innerHTML = staff
        ? '<span>' + ROLES[staff] + '帳號 <b>' + esc(user.email) + '</b>：全班紀錄請到 <a href="teacher.html">老師頁面</a>。</span><button>登出</button>'
        : '<span class="warn">這個帳號不在名單上</span><span>' + esc(user.email) + '。請按「換帳號」改用老師登記的帳號，或找老師確認。</span><button>換帳號</button>';
      bar.querySelector("button").onclick = doLogout;
      return;
    }
    bar.innerHTML = '<span><b>' + esc(rosterName || user.displayName || "") + '</b>（' + esc(user.email) + '）</span><span class="st">' + esc(status) + '</span><button>登出</button>';
    bar.querySelector("button").onclick = doLogout;
  };
  const paintMsg = () => { if (held) return; const e = bar.querySelector(".st"); if (e) e.textContent = status; else paint(); };

  const push = async () => {
    if (!unitRef) return;
    const S = API.state();
    status = "存到雲端中…"; paintMsg();
    try {
      await setDoc(profRef, { email: emailOf(user), name: rosterName || user.displayName || "", updated: new Date().toISOString() });
      await setDoc(unitRef, unitBody(S));
      status = "✓ 已存到雲端";
      if (held === "ask") held = false;          // 提醒還掛著時自己補存成功了：收掉提醒
    } catch (e) {
      status = "雲端存檔失敗，會再試一次（紀錄還在這台電腦）";
      clearTimeout(timer); timer = setTimeout(push, 8000);
    }
    paintMsg();
  };
  API.onSave = () => { if (!unitRef) return; clearTimeout(timer); timer = setTimeout(push, 1200); };
  API.onClear = async () => {
    const empty = { st: {}, quiz: {} };
    API.adopt(unitRef ? "isl:" + user.uid + ":" + C.slug : anonKey, empty, { nameKey: unitRef ? "isl:" + user.uid + ":name" : "isl:name", name: rosterName, nameLocked: !!unitRef });
    if (unitRef) { clearTimeout(timer); await push(); }
  };

  async function doLogout() {
    clearTimeout(timer);
    if (user && unitRef) {
      held = "busy";
      bar.innerHTML = "<span>登出前先存檔，請等一下，先不要關掉…</span>";
      const u = user, n = await flushLocal(u);
      if (user !== u) { held = false; return; }
      if (n) {                                  // 沒存到：不登出，照樣可以繼續寫
        status = "還沒存到雲端（紀錄還在這台電腦）";
        held = "ask"; holdBar(bar, n, doLogout, leave);
        timer = setTimeout(push, 8000);
        return;
      }
    }
    await leave();
  }
  async function leave() {
    clearTimeout(timer); held = false;
    unitRef = null; profRef = null; rosterName = "";
    await logout();
    if (gated) return;                          // 空殼頁：gatePage 那邊一發現登出就重新整理，回到登入畫面，內容不留在畫面上
    let S0 = {}; try { S0 = JSON.parse(store.get(anonKey)) || {}; } catch (e) {}
    API.adopt(anonKey, S0, { nameKey: "isl:name", nameLocked: false });
  }

  onAuthStateChanged(auth, async u => {
    user = u;
    if (!u) { unitRef = null; paint(); return; }
    bar.innerHTML = "<span>確認名單中…</span>";
    let r = await rosterOf(u);
    staff = r ? "" : await staffRole(u);
    if (user !== u) return;
    if (staff) { unitRef = null; paint(); return; }
    if (!r && canSelfJoin(u)) {
      unitRef = null; cover.close();
      r = await new Promise(res => joinForm(bar, u, res, () => { res(null); doLogout(); }));
      if (!r || user !== u) return;
    }
    if (!r) { unitRef = null; paint(); return; }
    rosterName = r.name || "";
    profRef = doc(db, "records", u.uid);
    unitRef = doc(db, "records", u.uid, "units", C.slug);
    const myKey = "isl:" + u.uid + ":" + C.slug;
    let remote = null, local = null, anon = null;
    // 讀不到雲端紀錄時不能往下走：往下會把空白或舊的內容存上去，蓋掉雲端那一份（2026-12-23）
    let got = false;
    for (let i = 0; i < 3 && !got; i++) {
      try { const d = await getDoc(unitRef); if (d.exists()) remote = JSON.parse(d.data().data); got = true; }
      catch (e) { await new Promise(res => setTimeout(res, 1200)); }
      if (user !== u) return;
    }
    if (!got) {
      unitRef = null; profRef = null;
      bar.innerHTML = '<span class="warn">雲端紀錄讀不到，可能是網路不穩。先不要作答，以免蓋掉之前的紀錄。</span><button>重新讀取</button>';
      bar.querySelector("button").onclick = () => location.reload();
      return;
    }
    try { local = JSON.parse(store.get(myKey)); } catch (e) {}
    try { anon = JSON.parse(store.get(anonKey)); } catch (e) {}
    let pick = newer(remote, local) || null;
    let carried = false;
    if (!hasWork(pick) && hasWork(anon)) { pick = anon; carried = true; }
    API.adopt(myKey, pick || {}, { nameKey: "isl:" + u.uid + ":name", name: rosterName, nameLocked: true });
    if (carried) store.del(anonKey);           // 登入前寫的，搬進這個帳號，不留給下一個人
    status = remote ? "✓ 已讀取雲端紀錄" : "✓ 已連上雲端";
    paint();
    if (carried || !remote || (local && local.updated > (remote.updated || ""))) push();
  });
}

/* ---------- 紀錄本／首頁 ---------- */
/* 首頁有入口畫面（#isl-entry）：沒登入、或登入了但不在名單上，就停在入口；確認過才打開地圖（#isl-inside） */
function passportPage() {
  const P = window.ISLAND_PASSPORT;
  const bar = authBar(document.getElementById("main"));
  const E = document.getElementById("isl-entry"), IN = document.getElementById("isl-inside"), EM = document.getElementById("isl-entry-msg");
  let ebar = bar;
  if (E && IN && EM) {
    EM.dataset.ready = "1";
    EM.innerHTML = "";
    ebar = document.createElement("div"); ebar.className = "isl-auth"; EM.appendChild(ebar);
  }
  const door = open => {
    if (open) setPass(); else clearPass();
    if (ebar === bar || IN.hidden === !open) return;      // 已經是這個狀態就不動，也不把畫面捲回最上面
    E.hidden = open; IN.hidden = !open; window.scrollTo(0, 0);
  };
  if (ebar !== bar && !IN.hidden) bar.innerHTML = "<span>讀取紀錄中…</span>";   // 首頁已憑記號先開了地圖
  const paint = (where, html, btn, fn, btn2, fn2) => {
    where.innerHTML = html + (btn ? "<button>" + btn + "</button>" : "") + (btn2 ? "<button>" + btn2 + "</button>" : "");
    const bs = where.querySelectorAll("button");
    if (btn) bs[0].onclick = fn;
    if (btn2) bs[1].onclick = fn2;
  };
  const askLogin = note => paint(ebar, (note ? '<span class="warn row">' + esc(note) + "</span>" : "") +
    (ebar === bar ? "<span>用縣網帳號或自己的 Google 帳號登入，就能看到存在雲端的紀錄。</span>" : ""), "用 Google 登入",
    () => login().catch(e => { if (e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") askLogin("登入沒有完成：" + (e.code || e.message)); }));
  onAuthStateChanged(auth, async u => {
    if (!u) { door(false); askLogin(); P.show(null, null); return; }
    paint(ebar, "<span>確認名單中…</span>");
    let r = await rosterOf(u);
    const st = r ? "" : await staffRole(u);
    if (auth.currentUser !== u) return;
    if (st) {
      door(true);
      paint(bar, '<span>' + ROLES[st] + '帳號 <b>' + esc(u.email) + '</b>：全班紀錄請到 <a href="teacher.html">老師頁面</a>。</span>', "登出", async () => { await logout(); });
      P.show(null, null); return;
    }
    if (!r && canSelfJoin(u)) {
      door(false); P.show(null, null);
      r = await new Promise(res => joinForm(ebar, u, res, async () => { res(null); await logout(); }));
      if (!r || auth.currentUser !== u) return;
    }
    if (!r) {
      door(false);
      paint(ebar, '<span class="warn">這個帳號不在名單上</span><span>' + esc(u.email) + "</span>", "換帳號", async () => { await logout(); });
      P.show(null, null); return;
    }
    door(true);
    paint(bar, "<span><b>" + esc(r.name || "") + "</b>（" + esc(u.email) + "）</span>", "登出", async function out() {
      bar.innerHTML = "<span>登出前先存檔，請等一下，先不要關掉…</span>";
      const n = await flushLocal(u);
      if (auth.currentUser !== u) return;
      if (n) holdBar(bar, n, out, () => logout()); else await logout();
    });
    const got = {};
    try {
      const qs = await getDocs(collection(db, "records", u.uid, "units"));
      qs.forEach(d => { try { got[d.id] = JSON.parse(d.data().data); } catch (e) {} });
    } catch (e) {}
    if (auth.currentUser === u) P.show(got, r.name || "", r);
  });
}

/* ---------- 空殼頁：登入後才載入內容 ---------- */
/* 把存在 Firestore 的 head／body 放進頁面，script 依原本的順序執行 */
async function mount(data) {
  const th = document.createElement("template"); th.innerHTML = data.head || "";
  const tb = document.createElement("template"); tb.innerHTML = data.body || "";
  // template 裡的 script 不會執行：先換成記號，內容放進頁面後再照順序重建
  const slots = [...tb.content.querySelectorAll("script")].map(s => { const c = document.createComment("script"); s.replaceWith(c); return [c, s]; });
  const gate = document.getElementById("isl-gate"), gcss = document.getElementById("isl-gate-css");
  if (gate) gate.remove();
  if (gcss) gcss.remove();
  document.head.append(th.content);
  document.body.append(tb.content);
  // 有幾章的程式在等 DOMContentLoaded／load，這時早就發生過了：先收起來，全部 script 跑完再補叫
  const late = [], dAdd = document.addEventListener, wAdd = window.addEventListener;
  document.addEventListener = function (t, f, o) { if (t === "DOMContentLoaded") late.push([document, f]); else dAdd.call(this, t, f, o); };
  window.addEventListener = function (t, f, o) { if (t === "DOMContentLoaded" || t === "load") late.push([window, f]); else wAdd.call(this, t, f, o); };
  try {
    for (const [c, s] of slots) {
      const n = document.createElement("script");
      for (const a of s.attributes) n.setAttribute(a.name, a.value);
      n.textContent = s.textContent;
      const ext = n.src ? new Promise(res => { n.onload = n.onerror = res; }) : null;
      c.replaceWith(n);
      if (ext) await ext;
    }
  } finally { document.addEventListener = dAdd; window.addEventListener = wAdd; }
  late.forEach(([who, f]) => { try { (typeof f === "function" ? f : f.handleEvent).call(who, new Event("DOMContentLoaded")); } catch (e) { console.error(e); } });
  if (data.title) document.title = data.title;
  if (location.hash.length > 1) {                // 學習單 QR 會帶 #labN，內容放好之後才捲得到
    let t = null; try { t = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) {}
    if (t) t.scrollIntoView();
  }
}

/* 畫面上淡淡鋪一層登入者的姓名與帳號（列印、截圖都會帶著） */
function watermark(text) {
  const t = esc(text).replace(/'/g, "&#39;");
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="380" height="230"><text x="190" y="115" text-anchor="middle" transform="rotate(-22 190 115)" ' +
    'font-family="sans-serif" font-size="13" fill="#808080" fill-opacity="0.2">' + t + "</text></svg>";
  const d = document.createElement("div");
  d.className = "isl-wm"; d.setAttribute("aria-hidden", "true");
  d.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483000;-webkit-print-color-adjust:exact;print-color-adjust:exact;" +
    "background-image:url(\"data:image/svg+xml," + encodeURIComponent(svg) + "\")";
  document.body.appendChild(d);
}

function gatePage() {
  const G = window.ISLAND_GATE;
  const box = document.getElementById("isl-gate-msg");
  let loaded = false, busy = null;
  const say = (html, btn, fn) => {
    box.innerHTML = '<p>' + html + '</p>' + (btn ? '<button class="primary">' + btn + "</button>" : "");
    if (btn) box.querySelector("button").onclick = fn;
  };
  const askLogin = note => say((note ? '<span class="warn">' + esc(note) + "</span><br>" : "") + "這一頁要先登入才看得到內容。請用縣網帳號（@cnc.km.edu.tw）或自己的 Google 帳號登入；@kcjh 校內帳號登不進來。",
    "用 Google 登入", () => login().catch(e => askLogin("登入沒有完成：" + (e.code || e.message))));

  async function open(u) {
    say("確認名單中…");
    let r = await rosterOf(u);
    const staff = r ? "" : await staffRole(u);
    if (auth.currentUser !== u) return;
    if (!r && !staff) {
      if (!canSelfJoin(u)) { say('<span class="warn">這個帳號不在名單上</span><br>' + esc(u.email), "換帳號", () => logout()); return; }
      box.innerHTML = "<p></p>";
      const bar = authBar(box.firstChild);
      r = await new Promise(res => joinForm(bar, u, res, async () => { res(null); await logout(); }));
      if (!r || auth.currentUser !== u) return;
    }
    say("內容載入中…");
    let d;
    try { d = await getDoc(doc(db, "content", G.slug)); }
    catch (e) {
      say('<span class="warn">內容讀不到</span><br>' + (e.code === "permission-denied" ? "這個帳號沒有權限，請找老師確認名單。" : "可能是網路不穩，請再試一次。（" + esc(e.code || e.message) + "）"),
        "再試一次", () => { busy = open(u); });
      return;
    }
    if (auth.currentUser !== u) return;
    if (!d.exists()) { say("這一章的內容還沒放上來，請告訴老師。", "登出", () => logout()); return; }
    loaded = true;
    await mount(d.data());
    watermark(((r && r.name) || u.displayName || "") + "　" + u.email);
    if (window.ISLAND_API && window.ISLAND_API.config) unitPage(true);
  }

  onAuthStateChanged(auth, u => {
    if (loaded) { if (!u) location.reload(); return; }   // 內容已經在畫面上：登出（含在別的分頁登出）就重新整理回到登入畫面
    if (!u) { askLogin(); return; }
    busy = open(u);
  });
}

if (window.ISLAND_GATE) gatePage();
else if (window.ISLAND_API && window.ISLAND_API.config) unitPage();
else if (window.ISLAND_PASSPORT) passportPage();
