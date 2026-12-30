/* ===== 挑戰拾光：學生改題（challenge.html 用） =====
   題目公布、有人解開（chal_roll 有那一輪）以後，名單上的學生可以改一題；老師看過才分享。訪客沒有這一區。
     chal_mods/{rid}_{uid}        { rid, no, title, uid, name, cls, kind 改了什麼, q, why, img, tv 電視可顯示班級姓氏, st: new 待看／ok 分享／back 退回／in 收進題庫先不分享, at, say?, fix? 還缺什麼, ans? 公開的答案, inb? 進了題庫 }
     chal_mods/{rid}_{uid}/key/a  { a } 學生自己的答案，只有本人和老師讀得到 */
import { db } from "./island-cloud.js";
import { esc, rich, shrink } from "./challenge-lib.js";
import { doc, getDoc, getDocs, deleteDoc, collection, query, where, writeBatch, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
export const KIND = ["數字", "條件", "情境", "問法"];
const lines = s => String(s || "").split("\n").filter(x => x.trim()).map(x => `<p>${rich(x)}</p>`).join("");

export function modsUI(box, user, me) {                         // me 是空的＝老師帳號，只看不交
  let rolls = [], rid = "", own = [], list = [], best = [], form = null, busy = false, err = "", tick = 0;
  const $ = s => box.querySelector(s), cur = () => rolls.find(r => r.rid === rid), mine = () => own.find(x => x.rid === rid);
  const get = async (...w) => { const l = []; (await getDocs(query(collection(db, "chal_mods"), ...w))).forEach(d => l.push({ id: d.id, ...d.data() })); return l.sort((a, b) => (b.at ? b.at.toMillis() : 0) - (a.at ? a.at.toMillis() : 0)); };
  async function load(l) {
    rolls = l.filter(r => r.names); if (!cur()) rid = rolls.length ? rolls[0].rid : "";
    if (!rid) { box.hidden = true; return; }
    const n = ++tick;
    try {
      const r = await Promise.all([get(where("rid", "==", rid), where("st", "==", "ok")), get(where("st", "==", "ok"), where("inb", "==", true)), me ? get(where("uid", "==", user.uid)) : []]);
      if (n !== tick) return; [list, best, own] = r;
    } catch (e) { if (n !== tick) return; err = "改題讀不到，請重新整理。"; }
    if (!busy) draw();
  }
  function draw() {
    const r = cur(), m = mine(); if (!r) return; box.hidden = false;
    const cnt = {}; best.forEach(x => { cnt[x.name] = (cnt[x.name] || 0) + 1; });
    box.innerHTML = `<h3>改一題給同學</h3><p class="muted">換數字、換條件、換問法，變成你的題目。</p>` +
      (rolls.length > 1 ? `<label class="field">從哪一題改<select id="mr"${busy ? " disabled" : ""}>${rolls.map(x => `<option value="${esc(x.rid)}"${x.rid === rid ? " selected" : ""}>第 ${esc(x.no)} 題《${esc(x.title)}》${own.some(o => o.rid === x.rid && o.st === "back") ? "（老師請你再改）" : ""}</option>`).join("")}</select></label>` : "") +
      (r.q && r.q.length ? `<details><summary>原來的題目：第 ${esc(r.no)} 題《${esc(r.title)}》</summary>${r.q.map(x => `<p>${rich(x)}</p>`).join("")}</details>` : `<p><b>第 ${esc(r.no)} 題《${esc(r.title)}》</b></p>`) +
      (me ? (form ? formHtml() : m ? mineHtml(m) : '<button class="p" id="mnew">我來改一題</button>') : "") + (err && !form ? `<p class="warn" role="alert">${esc(err)}</p>` : "") +
      `<h4>同學改的題目</h4>` + (list.length ? '<ul class="roll">' + list.map(x => `<li><b>${esc(x.name)}</b><span class="tag">改了${esc(x.kind)}</span>${x.fix ? '<span class="tag fix">這題還缺什麼？</span>' : ""}${x.inb ? '<span class="tag in">收進題庫</span>' : ""}${lines(x.q)}${x.img ? `<img src="${esc(x.img)}" alt="附圖">` : ""}${x.why ? `<p class="muted">為什麼這樣改：${esc(x.why)}</p>` : ""}${x.ans ? `<details><summary>看答案</summary>${lines(x.ans)}</details>` : ""}</li>`).join("") + "</ul>" : '<p class="muted">這一題還沒有人改。</p>') +
      (best.length ? `<p><b>改題收進題庫的人：</b>${Object.keys(cnt).map(k => esc(k) + (cnt[k] > 1 ? "（" + cnt[k] + " 題）" : "")).join("、")}</p>` : "");
    bind();
  }
  function mineHtml(m) {
    const s = { new: ["交出去了，老師看過才會分享", "還沒分享以前都可以改。"], back: ["老師請你再改一下", ""], ok: ["分享給同學了", "要再改請找老師。"], in: ["老師收進題庫了", "可能會掛上每週一題，先幫忙保密。"] }[m.st] || ["", ""];
    return `<div class="res ${m.st === "ok" || m.st === "in" ? "v0" : ""}"><b>你的改題：${s[0]}</b>${m.say ? `<p>老師說：${esc(m.say)}</p>` : ""}${lines(m.q)}${s[1] ? `<p class="muted">${s[1]}</p>` : ""}</div>` + (m.st === "new" || m.st === "back" ? '<button id="medit">修改</button> <button id="mdel">收回</button>' : "");
  }
  const formHtml = () => `<form id="mf"><fieldset><legend>改了什麼（必填，可以多選）</legend>${KIND.map(k => `<label class="ck"><input type="checkbox" name="k" value="${k}"${form.kind.includes(k) ? " checked" : ""}> ${k}</label>`).join("")}</fieldset>
    <label class="field">新的題目（必填，200 字內）<textarea id="mq" rows="4" maxlength="200">${esc(form.q)}</textarea></label>
    <label class="field">你的答案和解法（必填，老師公開以前同學看不到）<textarea id="ma" rows="4" maxlength="500">${esc(form.a)}</textarea></label>
    <label class="field">為什麼這樣改<span class="muted">（可以不寫）</span><input type="text" id="mw" maxlength="100" value="${esc(form.why)}"></label>
    ${form.img ? `<div class="imgs"><figure><img src="${esc(form.img)}" alt="附圖"><button type="button" id="mx" aria-label="拿掉附圖">✕</button></figure></div>` : '<label class="field">附圖<span class="muted">（題目需要圖才放，不要寫名字）</span><input type="file" id="mi" accept="image/*"></label>'}
    <label class="ck"><input type="checkbox" id="mt"${form.tv ? " checked" : ""}> 如果掛上電視，可以寫出我的班級和姓氏</label>
    <p class="muted">分享以後，登入的同學看得到你的名字。</p><p class="warn" id="me" role="alert">${esc(err)}</p>
    <button class="p"${busy ? " disabled" : ""}>${busy ? "交出去中…" : "交給老師看"}</button> <button type="button" id="mc"${busy ? " disabled" : ""}>先不改</button></form>`;
  const keep = () => { if (!$("#mf")) return; form.kind = [...box.querySelectorAll("[name=k]:checked")].map(x => x.value); form.q = $("#mq").value; form.a = $("#ma").value; form.why = $("#mw").value; form.tv = $("#mt").checked; };
  function bind() {
    const on = (s, f) => { if ($(s)) $(s).onclick = f; };
    if ($("#mr")) $("#mr").onchange = e => { keep(); if (form && (form.q.trim() || form.a.trim())) { err = "先把這一題交出去，或按「先不改」，再換別題。"; draw(); return; } rid = e.target.value; form = null; err = ""; load(rolls); };
    on("#mnew", () => { err = ""; form = { kind: [], q: "", a: "", why: "", img: "", tv: false }; draw(); });
    on("#medit", async () => {
      const m = mine();
      try { const k = await getDoc(doc(db, "chal_mods", m.id, "key", "a")); err = ""; form = { kind: m.kind.split("、"), q: m.q, a: k.exists() ? k.data().a : "", why: m.why, img: m.img, tv: m.tv }; } catch (e) { err = "讀不到你的答案，請再按一次。"; }
      draw();
    });
    on("#mdel", () => { const b = $("#mdel"); if (b.dataset.y) return drop(); b.dataset.y = 1; b.textContent = "確定收回，刪掉這一題"; });
    on("#mc", () => { form = null; err = ""; draw(); });
    on("#mx", () => { keep(); form.img = ""; draw(); });
    if ($("#mi")) $("#mi").onchange = async e => { keep(); const f = form; try { f.img = await shrink(e.target.files[0], 300000); err = ""; } catch (x) { err = x.message; } if (form === f) { keep(); draw(); } };
    if ($("#mf")) $("#mf").onsubmit = send;
  }
  async function drop() {
    const m = mine();
    try { await deleteDoc(doc(db, "chal_mods", m.id, "key", "a")); await deleteDoc(doc(db, "chal_mods", m.id)); err = ""; } catch (e) { err = "沒有收回成功，老師可能剛剛看過了。"; }
    load(rolls);
  }
  async function send(e) {
    e.preventDefault(); if (busy) return; keep();
    err = !form.kind.length ? "選一下改了什麼。" : !form.q.trim() ? "新的題目還沒寫。" : !form.a.trim() ? "寫下你的答案，老師才好確認。" : "";
    if (err) { draw(); return; }
    const r = cur(), ref = doc(db, "chal_mods", r.rid + "_" + user.uid); busy = true; draw();
    try {
      if (!navigator.onLine) throw { code: "unavailable" };
      const b = writeBatch(db);
      b.set(ref, { rid: r.rid, no: r.no, title: r.title, uid: user.uid, name: me.name ?? "", cls: me.cls ?? "", kind: KIND.filter(k => form.kind.includes(k)).join("、"), q: form.q.trim(), why: form.why.trim(), img: form.img, tv: form.tv, st: "new", at: serverTimestamp() });
      b.set(doc(ref, "key", "a"), { a: form.a.trim() });
      await Promise.race([b.commit(), new Promise((_, no) => setTimeout(() => no({ code: "timeout" }), 60000))]);
      form = null;
    } catch (x) { err = x.code === "permission-denied" ? "交不出去：老師可能剛剛看過了，請重新整理。" : "沒有交成功，寫的還在。請確認網路，再按一次。"; }
    busy = false; if (form) draw(); else await load(rolls);
  }
  return { load };
}
