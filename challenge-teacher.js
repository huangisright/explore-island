/* ===== 挑戰拾光：老師頁的分頁（teacher.html「挑戰拾光」），也給協同老師頁 challenge-judge.html 用（role = helper） ===== */
import { db, emailOf, auth } from "./island-cloud.js";
import { V, esc, rich, phase, left, status, upOn, label, shrink } from "./challenge-lib.js";
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, onSnapshot, writeBatch, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const CSS = `.ch-sub{border-top:1px solid var(--edge);padding:16px 0}.ch-pics{display:flex;flex-wrap:wrap;gap:10px;margin:8px 0}
.ch-pics img{max-height:260px;max-width:100%;border:1px solid var(--edge);border-radius:5px;cursor:zoom-in}.ch-pics img.z{max-height:none;width:100%;cursor:zoom-out}
.ch textarea{display:block;width:100%;font:inherit;color:var(--ink);padding:7px 9px;border:1px solid var(--edge);border-radius:5px;margin-top:3px}
.ch button.on{background:var(--indigo);color:#fff;border-color:var(--indigo)}.ch .t{font-variant-numeric:tabular-nums}.ch h2{margin:2px 0;font-size:21px}.ch .warn{color:var(--orange);font-weight:700}
.ch-q{display:flex;gap:10px;align-items:center;border-top:1px solid var(--edge);padding:5px 0}.ch-q span:nth-child(2){flex:1}.ch textarea{min-height:0}.ch button{min-height:36px}.ch-w{margin:4px 0;font-weight:700;color:var(--green)}.ch-w:empty{display:none}.ch-pk{display:block;margin-bottom:4px;cursor:pointer}.ch-pk input{width:18px;height:18px;vertical-align:-3px}.ch textarea{min-height:60px}`;
let box = null, unsub = null, unsubJ = null, timer = null;
export function stopChallenge() { if (unsub) unsub(); if (unsubJ) unsubJ(); unsub = unsubJ = null; clearInterval(timer); box = null; }

export function drawChallenge(pane, role, name) {
  stopChallenge(); box = pane; const my = pane, full = role === "admin" || role === "teacher", can = full || role === "helper";
  const mail = emailOf(auth.currentUser); let who = name || (role === "admin" ? "黃老師" : "");
  if (!document.getElementById("ch-css")) { const c = document.createElement("style"); c.id = "ch-css"; c.textContent = CSS; document.head.appendChild(c); }
  pane.innerHTML = '<div class="ch"><p class="muted">讀取中…</p></div>';
  let S, bank = [], subs = [], J = {}, note = "", bad = "", busy = false, last = "", ask = "", saving = {}, guests = [], gcode = "", authors = [], qcode = "", offers = [], O = {}, no = "", helpers = [], out1 = "", judgeRid = "", drop = "", mods = [], shared = null, M = {}, end = false, bulk = "", pick = new Set();
  const now = doc(db, "chal", "now"), $ = s => my.querySelector(s), alive = () => box === my && my.isConnected;
  const cur = () => bank.find(b => S && b.id === S.pid);

  async function loadBank() { if (!can) return; const l = []; (await getDocs(collection(db, "chal_bank"))).forEach(d => l.push({ id: d.id, ...d.data() })); bank = l.sort((a, b) => a.no - b.no); }
  async function loadGuests() {
    if (!full) return;
    if (!who) { const me = await getDoc(doc(db, "staff", mail)); who = me.exists() && me.data().name || mail; }
    const hs = await getDocs(collection(db, "chal_staff")); helpers = []; hs.forEach(d => helpers.push({ id: d.id, ...d.data() }));
    const [c, g] = await Promise.all([getDoc(doc(db, "config", "chal")), getDocs(collection(db, "chal_guests"))]);
    gcode = c.exists() ? c.data().code || "" : ""; guests = []; g.forEach(d => guests.push({ id: d.id, ...d.data() }));
  }
  async function loadOffers() {
    if (!full) return;
    const [c, a, f] = await Promise.all([getDoc(doc(db, "config", "chalq")), getDocs(collection(db, "chal_authors")), getDocs(query(collection(db, "chal_offers"), where("st", "==", "new")))]);
    qcode = c.exists() ? c.data().code || "" : ""; authors = []; a.forEach(d => authors.push({ id: d.id, ...d.data() })); offers = []; f.forEach(d => offers.push({ id: d.id, ...d.data() }));
    offers.sort((x, y) => (x.at ? x.at.toMillis() : 0) - (y.at ? y.at.toMillis() : 0));
    offers.forEach(x => { O[x.id] = O[x.id] || { t: x.t, q: x.q, a: x.a, key: x.key, pre: x.pre }; });
  }
  async function loadMods(sts, l = []) {
    (await getDocs(query(collection(db, "chal_mods"), where("st", "in", sts)))).forEach(d => l.push({ id: d.id, ...d.data() }));
    await Promise.all(l.map(async x => { const k = await getDoc(doc(db, "chal_mods", x.id, "key", "a")); x.a = k.exists() ? k.data().a : ""; M[x.id] = M[x.id] || { say: x.say || "", fix: !!x.fix, t: x.title.slice(0, 18) + "二" }; }));
    return l.sort((x, y) => (x.at ? x.at.toMillis() : 0) - (y.at ? y.at.toMillis() : 0));
  }
  /* 改題的處理：分享、退回、公開答案都只動老師的欄位；學生寫的內容不改 */
  async function setMod(id, o, ok) {
    try {
      const x = [...mods, ...shared || []].find(y => y.id === id), f = await getDoc(doc(db, "chal_mods", id));
      if (!f.exists() || f.data().st !== x.st || f.data().q !== x.q || x.at && f.data().at && f.data().at.toMillis() !== x.at.toMillis()) throw { message: "這份剛剛有變動，已經重新讀取" };
      await updateDoc(doc(db, "chal_mods", id), o); note = ok;
    } catch (e) { note = "沒有存成功：" + (e.code || e.message); }
    try { mods = await loadMods(["new"]); if (shared) shared = await loadMods(["ok", "in"]); } catch (e) {}
    draw();
  }
  async function bankMod(id) {
    const x = [...mods, ...shared || []].find(y => y.id === id), t = M[id].t.trim(); if (busy || !x) return;
    if (!t) { note = "先幫這題取個名字。"; draw(); return; }
    busy = true;
    try {
      await loadBank(); const f = await getDoc(doc(db, "chal_mods", id));
      if (!f.exists() || f.data().q !== x.q || f.data().st !== x.st || f.data().inb) throw { message: "這份剛剛有變動，請重新整理" };
      const n = nextNo(), w = writeBatch(db);
      w.set(doc(db, "chal_bank", "p" + n), { no: n, t, lv: 2, pre: "", q: x.q.split("\n").map(s => s.trim()).filter(Boolean), fig: "", img: x.img || "", a: x.a, key: "", c: "", src: "改自第 " + x.no + " 題《" + x.title + "》", by: x.cls + " 班 " + x.name, mod: x.tv ? label(x.cls, x.name) : "一位同學" });
      w.update(doc(db, "chal_mods", id), x.st === "ok" ? { inb: true } : { inb: true, st: "in", say: M[id].say.trim() });
      await w.commit(); await loadBank(); mods = await loadMods(["new"]); if (shared) shared = await loadMods(["ok", "in"]); note = "收進題庫了，是第 " + n + " 題。" + (x.st === "ok" ? "" : "同學還看不到。");
    } catch (e) { note = "沒有收進去：" + (e.code || e.message); }
    busy = false; draw();
  }
  const nextNo = () => Math.max(200, ...bank.map(y => y.no)) + 1;      // 投稿和改題從 201 號排起，1～200 留給老師整批匯入，免得蓋掉
  const modHtml = x => `<div class="ch-sub"><b>${esc(x.cls)} 班 ${esc(x.name)}</b>　<span class="muted">改自第 ${esc(x.no)} 題《${esc(x.title)}》，改了${esc(x.kind)}${x.st === "in" ? "　先不分享" : ""}${x.inb ? "　已收進題庫" : ""}</span><p style="white-space:pre-line">${rich(x.q)}</p>${x.img ? `<div class="ch-pics"><img src="${esc(x.img)}" alt="附圖，點一下放大"></div>` : ""}<p style="white-space:pre-line"><b>學生的答案：</b>${rich(x.a)}</p>${x.why ? `<p><b>為什麼這樣改：</b>${esc(x.why)}</p>` : ""}` +
    `<label class="muted">給學生的一句話（退回時必填；只有他看得到）<textarea data-ms="${esc(x.id)}" rows="2" maxlength="200">${esc(M[x.id].say)}</textarea></label>${x.st === "ok" ? "" : `<label class="ch-pk"><input type="checkbox" data-mf="${esc(x.id)}"${M[x.id].fix ? " checked" : ""}> 標上「這題還缺什麼？」，讓同學一起修</label>`}` +
    `<div class="row">${x.st === "ok" ? (x.ans ? "" : `<button data-ma="${esc(x.id)}">公開答案</button>`) : `<button class="p" data-mo="${esc(x.id)}">分享給同學</button>`}<button data-mb="${esc(x.id)}">${x.st === "new" ? "退回再改" : "收回分享，退給學生"}</button></div>` +
    (role === "admin" && !x.inb ? `<div class="row"><input data-mt="${esc(x.id)}" maxlength="20" value="${esc(M[x.id].t)}" aria-label="收進題庫的題目名稱"><button data-mi="${esc(x.id)}">收進題庫${x.st === "ok" ? "" : "，先不分享"}</button></div>` : "") + "</div>";
  async function loadSubs() {
    if (!S) { subs = []; return; }
    const rid = S.rid, l = [];
    (await getDocs(query(collection(db, "chal_subs"), where("rid", "==", rid)))).forEach(d => l.push({ id: d.id, ...d.data() }));
    l.sort((a, b) => (a.at ? a.at.toMillis() : 0) - (b.at ? b.at.toMillis() : 0));
    await Promise.all(l.map(async x => {
      const [j, ...p] = await Promise.all([getDoc(doc(db, "chal_judge", x.id)), ...Array.from({ length: x.n }, (_, i) => getDoc(doc(db, "chal_subs", x.id, "img", String(i))))]);
      x.pics = p.filter(d => d.exists()).map(d => d.data().data);
      if (!saving[x.id]) { const c = j.exists() ? j.data() : {}; J[x.id] = { v: Number.isInteger(c.v) ? c.v : -1, say: c.say || "", by: c.by || "", who: c.who || "" }; }
    }));
    if (S && S.rid === rid) subs = l;
  }
  const doneBy = j => j && j.by && (j.v >= 0 || j.say.trim()) ? (j.by === mail ? "你" : j.who || j.by) + (j.v >= 0 ? "已判定" : "正在寫") : "";
  /* 另一位老師判定了，就地更新那一份，不重畫，免得打斷正在寫的字 */
  function patch(id) {
    const j = J[id], q = (a, k) => my.querySelector(`[data-${a}=${JSON.stringify(id)}]${k ?? ""}`); if (!j) return;
    const w = q("w"), t = q("r"); if (w) w.textContent = doneBy(j);
    if (t && document.activeElement !== t) t.value = j.say;
    V.forEach((_, k) => { const b = q("j", `[data-k="${k}"]`); if (b) b.classList.toggle("on", j.v === k); });
  }
  function watchJudge(rid) {
    if (judgeRid === rid) return; judgeRid = rid; if (unsubJ) unsubJ();
    unsubJ = onSnapshot(query(collection(db, "chal_judge"), where("rid", "==", rid)), s => s.docChanges().forEach(c => {
      const d = c.doc.data(), id = c.doc.id; if (!alive() || c.type === "removed" || saving[id] || d.by === mail && J[id] && J[id].by === mail) return;
      J[id] = { v: Number.isInteger(d.v) ? d.v : -1, say: d.say || "", by: d.by || "", who: d.who || "" }; patch(id);
    }), () => {});
  }
  /* 判定和回應邊寫邊存，公布前學生看不到 */
  function keep(id) {
    Object.assign(J[id], { by: mail, who }); patch(id);
    clearTimeout(saving[id]);
    const me = saving[id] = setTimeout(async () => {
      try { await setDoc(doc(db, "chal_judge", id), { ...J[id], rid: S.rid }); if (saving[id] === me) delete saving[id]; }
      catch (e) { bad = "判定沒有存成功，請確認網路。"; const w = $("#ch-bad"); if (w) w.textContent = bad; }
    }, 600);
  }
  function draw() {
    if (!alive()) return;
    const p = phase(S), [a, b] = status(S), q = cur(), top = scrollY; last = p;
    let h = note ? '<p role="status"><b>' + esc(note) + "</b></p>" : "";
    h += `<div class="card">${S ? `<span class="muted">第 ${esc(S.no)} 題${q ? "，" + esc(q.pre) : ""}</span><h2>${esc(S.title)}</h2>` : ""}<b>${esc(a)}${p === "run" ? '，還有 <span class="t" id="ch-t">' + left(S) + "</span>" : ""}</b><div class="muted">${esc(b)}${p === "open" ? "　" + upOn(S) : ""}</div>` +
      (q ? `<details><summary>答案與判讀重點</summary><p><b>答案：</b>${rich(q.a)}</p><p><b>關鍵：</b>${rich(q.key)}</p><p><b>判讀重點：</b>${rich(q.c)}</p>${q.src ? `<p><b>出處：</b>${esc(q.src)}（公布後才會顯示給學生）</p>` : ""}${q.by ? `<p><b>投稿：</b>${esc(q.by)}</p>` : ""}</details>` : "") +
      `<p class="muted">電視頁：<a href="challenge-tv.html" target="_blank">橫放</a>　<a href="challenge-tv.html?orient=portrait" target="_blank">直掛</a>　　<a href="challenge.html" target="_blank">學生頁</a></p></div>`;
    if (subs.length) {
      const lock = p !== "review" || !can;
      h += `<div class="card"><b>收到的作答（${subs.length} 份）</b>${p === "run" ? '<div class="muted">倒數中，還可以交、也可以重交；截止後再判定。</div>' + (!can ? "" : end ? '<p>截止後就不能再交，也不能再打開。</p><div class="row"><button class="p" id="ch-end">確定現在截止</button><button id="ch-keep">先不要</button></div>' : '<div class="row"><button id="ch-ask">提早截止</button></div>') : ""}${p === "review" && can && subs.length > 1 ? `<div class="ch-sub"><b>一次套用</b><div class="muted">先勾選下面的作答，再按判定；寫了一句話就一起套用，會蓋掉原來寫的。之後都還可以個別改。</div><textarea id="ch-bulk" rows="2" maxlength="200" aria-label="要套用的一句話" placeholder="要套用的一句話">${esc(bulk)}</textarea><div class="row"><button id="ch-all">${pick.size ? "全部不選" : "選還沒判定的"}</button><span id="ch-n">選了 ${pick.size} 份</span>${V.map((t, k) => `<button data-b="${k}">套用「${t}」</button>`).join("")}</div></div>` : ""}` + subs.map(x => {
        const j = J[x.id];
        return `<div class="ch-sub">${p === "review" && can && subs.length > 1 ? `<label class="ch-pk"><input type="checkbox" data-p="${esc(x.id)}"${pick.has(x.id) ? " checked" : ""}> 選這份</label>` : ""}<b>${x.guest ? "訪客 " + esc(x.name) + "（" + esc(x.cls) + "）" : esc(x.cls) + " 班 " + esc(x.seat) + " 號 " + esc(x.name)}</b><div class="ch-pics">${x.pics.map(u => `<img src="${esc(u)}" alt="作答照片，點一下放大">`).join("")}</div>${x.idea ? "<p>最關鍵的一步：" + esc(x.idea) + "</p>" : ""}` +
          (p === "run" ? "" : `<p class="ch-w" data-w="${esc(x.id)}">${esc(doneBy(j))}</p><div class="row">${V.map((t, k) => `<button data-j="${esc(x.id)}" data-k="${k}" class="${j.v === k ? "on" : ""}"${lock ? " disabled" : ""}>${t}</button>`).join("")}</div><label class="muted">給學生的一句話（必填）<textarea data-r="${esc(x.id)}" rows="2" maxlength="200"${lock ? " disabled" : ""}>${esc(j.say)}</textarea></label>`) + "</div>";
      }).join("") + (p === "review" && can ? `<p class="warn" id="ch-bad" role="alert">${esc(bad)}</p><button class="p" id="ch-pub"${busy ? " disabled" : ""}>公布結果</button>` : "") + "</div>";
    } else if (S) h += `<div class="card"><span class="muted">${S.count ? "作答讀取中…" : "還沒有人交。第一份交來以後，開始倒數 24 小時。"}</span></div>`;
    if (p === "out" && can) h += `<div class="card"><b>已經公布</b><p>學生看得到自己的結果，電視顯示解開的人。準備好就在下面換題。</p><label>合照（選填，只有登入的學生看得到）<br><input type="file" id="ch-pic" accept="image/*"></label></div>`;
    if (can) h += '<div class="card"><b>題目</b>' + (bank.length ? bank.map(x => `<div class="ch-q"><span>${esc(x.no)}</span><span>${esc(x.t)} <span class="muted">${esc(x.pre)}${x.src ? "　" + esc(x.src) : ""}</span></span>${S && x.id === S.pid ? "<b>正在掛</b>" : ["none", "open", "out"].includes(p) ? (ask === x.id ? `<button class="p" data-put="${esc(x.id)}">確定換成這題</button>` : `<button data-ask="${esc(x.id)}">掛這題</button>`) : ""}</div>`).join("") : '<p class="muted">題庫還是空的。</p>') +
      (role === "admin" ? '<p><label class="muted">匯入題庫檔 challenge-bank.json（含答案，匯入後只有老師讀得到）<br><input type="file" id="ch-bank" accept=".json"></label></p>' : "") + "</div>";
    if (can) h += `<div class="card"><b>學生改題（${mods.length} 題待看）</b><p class="muted">題目公布以後，學生可以改一題。你看過才會分享給登入的同學；答案先只有老師看得到。</p>${mods.map(modHtml).join("")}<div class="ch-sub">${shared ? "<b>已經處理的</b>" + (shared.length ? shared.map(modHtml).join("") : '<p class="muted">還沒有。</p>') : '<button id="ch-shared">看分享過的改題</button>'}</div></div>`;
    if (full) h += `<div class="card"><b>協同老師</b><p class="muted">可以看作答、判定、公布、換題，也看得到答案；看不到一線數光的學生名單和學習紀錄。請他用這個 Google 帳號登入：<a href="challenge-judge.html" target="_blank">challenge-judge.html</a></p>` +
      helpers.map(g => `<div class="ch-q"><span></span><span>${esc(g.name)} <span class="muted">${esc(g.id)}</span></span>${out1 === g.id ? `<button class="p" data-hgone="${esc(g.id)}">確定移除</button>` : `<button data-hout="${esc(g.id)}">移除</button>`}</div>`).join("") +
      `<div class="row"><input id="ch-hm" type="email" maxlength="80" placeholder="Google 帳號（email）" aria-label="協同老師的 Google 帳號" autocomplete="off"><input id="ch-hn" maxlength="20" placeholder="稱呼，例：沛儒老師" aria-label="協同老師的稱呼" autocomplete="off"><button id="ch-hadd">加入</button></div></div>`;
    if (full) h += `<div class="card"><b>老師投稿的題目（${offers.length} 題待看）</b><p class="muted">投稿頁：<a href="challenge-offer.html" target="_blank">challenge-offer.html</a>　把網址和出題碼給本校要投稿的老師。目前只開放本校，出題碼請不要給外校。</p>` + offers.map(x => `<div class="ch-sub"><span class="muted">${esc(x.name)}（${esc(x.school)}）　出處：${esc(x.src)}</span>${x.img ? `<div class="ch-pics"><img src="${esc(x.img)}" alt="附圖，點一下放大"></div>` : ""}` +
        [["t", "題目名稱", 1, 20], ["q", "題目內容", 4, 200], ["a", "答案", 2, 300], ["key", "解法或關鍵", 2, 1000], ["pre", "適合年級", 1, 30]].map(([k, n, r, m]) => `<label class="muted">${n}<textarea data-o="${esc(x.id)}" data-f="${k}" rows="${r}" maxlength="${m}">${esc(O[x.id][k])}</textarea></label>`).join("") +
        `<div class="row">${role === "admin" ? `<button class="p" data-in="${esc(x.id)}">收進題庫</button>` : ""}${no === x.id ? `<button data-nope="${esc(x.id)}">確定不收</button>` : `<button data-no="${esc(x.id)}">不收</button>`}</div></div>`).join("") +
      `<div class="ch-sub"><p>出題碼：<b class="t">${qcode ? esc(qcode) : "還沒有設（老師還不能投稿）"}</b></p><div class="row"><input id="ch-qcode" maxlength="20" placeholder="新的出題碼，至少 4 個字" aria-label="新的出題碼" autocomplete="off"><button id="ch-setq">更新</button></div>${authors.length ? '<p class="muted">登記過的老師：' + authors.map(a => esc(a.name) + "（" + esc(a.school) + "）").join("、") + "</p>" : ""}</div></div>`;
    if (full) h += `<div class="card"><b>訪客</b><p>挑戰碼：<b class="t">${gcode ? esc(gcode) : "還沒有設（訪客加入不了）"}</b></p><p class="muted">不在學生名單上的人，用 Google 登入再輸入挑戰碼，就能交挑戰拾光。他們進不了一線數光。換了挑戰碼，已經加入的訪客不受影響。</p>
      <div class="row"><input id="ch-code" maxlength="20" placeholder="新的挑戰碼，至少 4 個字" aria-label="新的挑戰碼" autocomplete="off"><button id="ch-setc">更新</button>${gcode ? '<button id="ch-offc">先不收新訪客</button>' : ""}</div>` +
      guests.map(g => `<div class="ch-q"><span></span><span>${esc(g.name)}（${esc(g.org)}） <span class="muted">${esc(g.id)}</span></span>${drop === g.id ? `<button class="p" data-gone="${esc(g.id)}">確定移除</button>` : `<button data-drop="${esc(g.id)}">移除</button>`}</div>`).join("") + "</div>";
    my.innerHTML = '<div class="ch">' + h + "</div>"; scrollTo(0, top); bind();
  }
  function bind() {
    my.querySelectorAll(".ch-pics img").forEach(i => i.onclick = () => i.classList.toggle("z"));
    my.querySelectorAll("[data-j]").forEach(b => b.onclick = () => { J[b.dataset.j].v = +b.dataset.k; keep(b.dataset.j); my.querySelectorAll("[data-j]").forEach(x => { if (x.dataset.j === b.dataset.j) x.classList.toggle("on", x === b); }); });
    my.querySelectorAll("[data-r]").forEach(t => t.oninput = () => { J[t.dataset.r].say = t.value; keep(t.dataset.r); });
    my.querySelectorAll("[data-ask]").forEach(b => b.onclick = () => { ask = b.dataset.ask; draw(); });
    my.querySelectorAll("[data-put]").forEach(b => b.onclick = () => put(b.dataset.put));
    const setCode = async (c, ok) => { try { await setDoc(doc(db, "config", "chal"), { code: c }); gcode = c; note = ok; } catch (e) { note = "挑戰碼沒有存成功（" + (e.code || e.message) + "）。"; } draw(); };
    if ($("#ch-setc")) $("#ch-setc").onclick = () => { const c = $("#ch-code").value.trim(); if (c.length < 4) { note = "挑戰碼至少要 4 個字。"; draw(); } else setCode(c, "挑戰碼換好了。"); };
    if ($("#ch-offc")) $("#ch-offc").onclick = () => setCode("", "先不收新訪客了，要再開放就設一組新的挑戰碼。");
    my.querySelectorAll("[data-drop]").forEach(b => b.onclick = () => { drop = b.dataset.drop; draw(); });
    my.querySelectorAll("[data-gone]").forEach(b => b.onclick = async () => { const id = b.dataset.gone; try { await deleteDoc(doc(db, "chal_guests", id)); guests = guests.filter(g => g.id !== id); note = "移除了。要防止他再加入，請換一組挑戰碼。"; } catch (e) { note = "沒有移除成功。"; } drop = ""; draw(); });
    if ($("#ch-hadd")) $("#ch-hadd").onclick = async () => {
      const m = $("#ch-hm").value.trim().toLowerCase(), n = $("#ch-hn").value.trim();
      if (!/^[^\s@\/]+@[^\s@\/]+\.[^\s@\/]+$/.test(m) || !n) note = "請填完整的 email 和稱呼。";
      else try { await setDoc(doc(db, "chal_staff", m), { name: n }); helpers = helpers.filter(g => g.id !== m).concat({ id: m, name: n }); note = n + "加入了。"; } catch (e) { note = "沒有加入成功（" + (e.code || e.message) + "）。"; }
      draw();
    };
    my.querySelectorAll("[data-hout]").forEach(b => b.onclick = () => { out1 = b.dataset.hout; draw(); });
    my.querySelectorAll("[data-hgone]").forEach(b => b.onclick = async () => { const id = b.dataset.hgone; try { await deleteDoc(doc(db, "chal_staff", id)); helpers = helpers.filter(g => g.id !== id); note = "移除了。"; } catch (e) { note = "沒有移除成功。"; } out1 = ""; draw(); });
    if ($("#ch-setq")) $("#ch-setq").onclick = async () => { const c = $("#ch-qcode").value.trim(); if (c.length < 4) note = "出題碼至少要 4 個字。"; else try { await setDoc(doc(db, "config", "chalq"), { code: c }); qcode = c; note = "出題碼換好了。"; } catch (e) { note = "出題碼沒有存成功（" + (e.code || e.message) + "）。"; } draw(); };
    my.querySelectorAll("[data-o]").forEach(t => t.oninput = () => { O[t.dataset.o][t.dataset.f] = t.value; });
    my.querySelectorAll("[data-no]").forEach(b => b.onclick = () => { no = b.dataset.no; draw(); });
    my.querySelectorAll("[data-nope]").forEach(b => b.onclick = async () => { const id = b.dataset.nope; try { await updateDoc(doc(db, "chal_offers", id), { st: "no" }); offers = offers.filter(x => x.id !== id); note = "這題不收，投稿的老師會看到「這次沒有用上」。"; } catch (e) { note = "沒有存成功，請再按一次。"; } no = ""; draw(); });
    my.querySelectorAll("[data-in]").forEach(b => b.onclick = async () => {
      const x = offers.find(y => y.id === b.dataset.in), o = O[x.id], q = o.q.split("\n").map(s => s.trim()).filter(Boolean); if (busy) return;
      if (!o.t.trim() || !q.length || !o.a.trim()) { note = "題目名稱、內容、答案都要有。"; draw(); return; }
      busy = true;
      try {
        await loadBank(); const n = nextNo(), w = writeBatch(db);
        w.set(doc(db, "chal_bank", "p" + String(n).padStart(2, "0")), { no: n, t: o.t.trim(), lv: 1, pre: o.pre.trim(), q, fig: "", img: x.img || "", a: o.a.trim(), key: o.key.trim(), c: "", src: x.src, by: x.name + "（" + x.school + "）" });
        w.update(doc(db, "chal_offers", x.id), { st: "in" }); await w.commit(); offers = offers.filter(y => y !== x); await loadBank(); note = "收進題庫了，是第 " + n + " 題。";
      } catch (e) { note = "沒有收進去（" + (e.code || e.message) + "），請再按一次。"; }
      busy = false; draw();
    });
    const tap = (k, f) => my.querySelectorAll(`[data-${k}]`).forEach(b => b.onclick = () => { b.disabled = true; f(b.getAttribute("data-" + k)); });
    my.querySelectorAll("[data-ms]").forEach(t => t.oninput = () => { M[t.dataset.ms].say = t.value; });
    my.querySelectorAll("[data-mt]").forEach(t => t.oninput = () => { M[t.dataset.mt].t = t.value; });
    my.querySelectorAll("[data-mf]").forEach(t => t.onchange = () => { M[t.dataset.mf].fix = t.checked; });
    tap("mo", id => setMod(id, { st: "ok", say: M[id].say.trim(), fix: M[id].fix }, "分享了，登入的同學看得到。"));
    tap("mb", id => { if (!M[id].say.trim()) { note = "退回前先寫一句話，學生才知道要改哪裡。"; draw(); } else setMod(id, { st: "back", say: M[id].say.trim() }, "退回了，學生會看到你寫的話。"); });
    tap("ma", id => setMod(id, { ans: (shared || []).find(x => x.id === id).a }, "答案公開了。"));
    tap("mi", bankMod);
    if ($("#ch-shared")) $("#ch-shared").onclick = async () => { try { shared = await loadMods(["ok", "in"]); } catch (e) { note = "改題讀不到，請重新整理。"; } draw(); };
    if ($("#ch-ask")) $("#ch-ask").onclick = () => { end = true; draw(); };
    if ($("#ch-keep")) $("#ch-keep").onclick = () => { end = false; draw(); };
    if ($("#ch-end")) $("#ch-end").onclick = async () => { end = false; try { await updateDoc(now, { closed: true }); note = "截止了，可以開始判定。"; } catch (e) { note = "沒有截止成功（" + (e.code || e.message) + "）。"; } draw(); };
    if ($("#ch-bulk")) $("#ch-bulk").oninput = e => { bulk = e.target.value; };
    if ($("#ch-all")) $("#ch-all").onclick = () => { pick = new Set(pick.size ? [] : subs.filter(x => J[x.id].v < 0).map(x => x.id)); draw(); };
    my.querySelectorAll("[data-p]").forEach(c => c.onchange = () => { c.checked ? pick.add(c.dataset.p) : pick.delete(c.dataset.p); $("#ch-n").textContent = "選了 " + pick.size + " 份"; $("#ch-all").textContent = pick.size ? "全部不選" : "選還沒判定的"; });
    my.querySelectorAll("[data-b]").forEach(b => b.onclick = () => {
      const l = subs.filter(x => pick.has(x.id)), t = bulk.trim();
      if (!l.length) note = "還沒有勾選作答。";
      else { l.forEach(x => { J[x.id].v = +b.dataset.b; if (t) J[x.id].say = t; keep(x.id); }); note = "套用到 " + l.length + " 份了，還沒有公布。"; pick = new Set(); }
      draw();
    });
    if ($("#ch-pub")) $("#ch-pub").onclick = publish;
    if ($("#ch-pic")) $("#ch-pic").onchange = async e => { try { const pic = await shrink(e.target.files[0]); await setDoc(doc(db, "chal_roll", S.rid), { pic }, { merge: true }); note = "合照放好了。"; } catch (x) { note = "合照沒有放成功：" + (x.message || x.code); } draw(); };
    if ($("#ch-bank")) $("#ch-bank").onchange = importBank;
  }
  const newRid = pid => pid + "-" + Date.now().toString(36);
  async function put(id) {
    const x = bank.find(b => b.id === id); if (busy || !x) return; busy = true;
    try {
      const f = await getDoc(now), n = f.exists() ? f.data() : null;       // 按下去的前一刻可能剛好有人交了
      if (n && n.count && !n.out) throw { message: "剛剛有人交了作答，先等這一輪結束" };
      const b = writeBatch(db);
      b.set(now, { rid: newRid(id), pid: id, no: x.no, title: x.t, q: x.q, fig: x.fig || "", img: x.img || "", mod: x.mod || "", since: serverTimestamp(), round: 1, first: null, count: 0, out: false, solved: [], last: n && n.out ? { title: n.title, names: n.solved } : n && n.last || null });
      await b.commit(); note = "已經掛上《" + x.t + "》。";
    } catch (e) { note = "沒有換題：" + (e.code || e.message); }
    ask = ""; busy = false; draw();
  }
  async function publish() {
    if (busy) return; busy = true; $("#ch-pub").disabled = true; bad = "";
    try {
      await loadSubs();                                     // 截止前最後一刻交的也要算進來
      const x = subs.find(s => J[s.id].v < 0 || !J[s.id].say.trim());
      if (subs.length < S.count) bad = "還有作答沒有讀到，請重新整理再公布。";
      else if (x) bad = x.name + (J[x.id].v < 0 ? "還沒有判定。" : "還沒有寫一句話。");
      else {
        const f = (await getDoc(now)).data();               // 另一位老師可能剛剛公布了
        if (!f || f.rid !== S.rid || f.out) throw { message: "另一位老師剛剛公布了" };
        const src = (cur() || {}).src || "", b = writeBatch(db), at = new Date().toISOString(), ok = subs.filter(s => J[s.id].v === 0);
        subs.forEach(s => b.set(doc(db, "chal_results", s.uid, "items", S.rid), { no: S.no, title: S.title, v: J[s.id].v, say: J[s.id].say.trim(), at }));
        if (ok.length) {
          b.set(doc(db, "chal_roll", S.rid), { no: S.no, title: S.title, q: S.q, fig: S.fig || "", names: ok.map(s => s.guest ? label("", s.name, true) : s.name), at, src });
          b.update(now, { out: true, src, solved: ok.map(s => label(s.cls, s.name, s.guest)) });
        } else b.update(now, { rid: newRid(S.pid), round: S.round + 1, first: null, closed: false, count: 0 });
        await b.commit();
        note = ok.length ? "公布了。電視上會出現解開的人。" : "這一輪沒有人解開，回應都送出了，題目繼續掛著。";
      }
    } catch (e) { bad = "沒有公布成功，請再按一次（" + (e.code || e.message) + "）。"; }
    busy = false; draw();
  }
  async function importBank(e) {
    try {
      const l = JSON.parse(await e.target.files[0].text());
      if (!Array.isArray(l) || !l.length || !l.every(x => Number.isInteger(x.no) && x.t && Array.isArray(x.q) && x.a)) throw new Error("檔案格式不對");
      const b = writeBatch(db); l.forEach(x => b.set(doc(db, "chal_bank", "p" + String(x.no).padStart(2, "0")), { no: x.no, t: x.t, lv: x.lv || 1, pre: x.pre || "", q: x.q, fig: x.fig || "", a: x.a, key: x.key || "", c: x.c || "", src: x.src || "" }));
      await b.commit(); await loadBank(); note = "匯入 " + l.length + " 題。";
    } catch (x) { note = "沒有匯入：" + (x.code || x.message); }
    draw();
  }
  Promise.all([loadBank(), loadGuests(), loadOffers(), can && loadMods(["new"]).then(l => { mods = l; })]).catch(() => { note = "題庫、投稿、改題或訪客名單讀不到，請重新整理。"; }).then(() => {
    if (!alive()) return;
    unsub = onSnapshot(now, async d => {
      const old = S; S = d.exists() ? d.data() : null;
      if (old && (!S || old.rid !== S.rid)) { subs = []; J = {}; pick = new Set(); bulk = ""; end = false; }
      if (S) watchJudge(S.rid);
      if (S && S.count && (!old || old.rid !== S.rid || old.count !== S.count)) { try { await loadSubs(); } catch (e) { note = "作答讀不到，請重新整理。"; } }
      if (!busy && !(document.activeElement && (document.activeElement.dataset.r || document.activeElement.dataset.o || document.activeElement.dataset.ms || document.activeElement.dataset.mt || ["ch-code", "ch-qcode", "ch-bulk", "ch-hm", "ch-hn"].includes(document.activeElement.id)))) draw();
    }, e => { my.innerHTML = '<p class="muted">讀不到挑戰拾光（' + esc(e.code || "") + "）。</p>"; });
  });
  timer = setInterval(async () => {
    if (!alive() || S === undefined || busy) return;
    if (phase(S) !== last) { last = phase(S); try { await loadSubs(); } catch (e) {} draw(); }
    else if (last === "run") { const t = $("#ch-t"); if (t) t.textContent = left(S); }
  }, 1000);
}
