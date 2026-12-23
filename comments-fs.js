/* ===== 課程評語：資料存在 Firebase（Firestore），權限由 firestore.rules 的 cm_ 區段把關 =====
   comments.html 用 api(動作, 資料) 呼叫這裡；回傳的格式和原本 Apps Script 後端一樣，畫面不用改。
   讀取用即時監聽（onSnapshot）：第一次讀完之後，別的老師存檔會自動推過來，不必重新整理、也不會一直重讀。
   不開離線快取：學校共用電腦上不留學生資料。 */
import { db, auth, TEACHER } from "./island-cloud.js";
import {
  doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, onSnapshot,
  writeBatch, runTransaction, FieldPath, deleteField
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const DEF_CFG = {
  year: "115", semester: "上學期", deadline: "", minLen: 40, maxLen: 150,
  gradeOrder: ["七年級", "八年級", "九年級", "語資"],
  title: "{學年}金城國中 數理資優班 特殊需求課程學習評量紀錄",
  titles: { "語資": "{學年}金城國中 語文資優生 校本資優課程學習評量紀錄" },
  remind: true, remindDays: "7,3,1", url: "https://huangisright.github.io/explore-island/comments.html"
};

const str = v => String(v ?? "").trim();
const normSem = s => /上/.test(s) ? "上學期" : /下/.test(s) ? "下學期" : str(s);
const clean = s => str(s).replace(/[\/\\#?\s]+/g, "_").replace(/_{2,}/g, "_");
export const cidOf = (y, name, sem) => clean(y + "-" + name + "-" + normSem(sem));
export const sidOf = (y, grade, name) => clean(y + "-" + grade + "-" + name);
const teacherKeys = s => (Array.isArray(s) ? s : str(s).split(/[,，;；、\s]+/)).map(x => str(x).toLowerCase()).filter(Boolean);
const normCode = c => str(c).toUpperCase().replace(/[\s-]+/g, "");
export const bareName = n => str(n).replace(/\s+/g, "").replace(/老師$/, "");
const now = () => new Date().toISOString();
const fail = (m, code) => { const e = new Error(m); if (code) e.code = code; throw e; };

/* ---------- 即時資料 ---------- */
const F = { email: "", me: null, cfg: { ...DEF_CFG }, teachers: {}, courses: {}, roster: {}, phrases: [], unsubs: [], yearUnsubs: [], ready: null, year: "" };
const listeners = new Set();
export const onData = fn => { listeners.add(fn); return () => listeners.delete(fn); };
const ping = () => listeners.forEach(fn => { try { fn(); } catch (e) {} });

function stop() {
  F.unsubs.concat(F.yearUnsubs).forEach(u => { try { u(); } catch (e) {} });
  F.unsubs = []; F.yearUnsubs = []; F.ready = null; F.year = ""; F.me = null; F.courses = {}; F.roster = {}; F.teachers = {};
}

/* 等某個監聽的第一份資料到了才算好 */
function watch(ref, onSnap, list) {
  return new Promise((res, rej) => {
    let first = true;
    const u = onSnapshot(ref, s => { onSnap(s); if (first) { first = false; res(); } else ping(); }, e => { if (first) { first = false; rej(e); } });
    list.push(u);
  });
}

function watchYear(y) {
  F.yearUnsubs.forEach(u => u()); F.yearUnsubs = []; F.year = y; F.courses = {}; F.roster = {};
  return Promise.all([
    watch(query(collection(db, "cm_courses"), where("year", "==", y)), s => {
      s.docChanges().forEach(ch => { if (ch.type === "removed") delete F.courses[ch.doc.id]; else F.courses[ch.doc.id] = ch.doc.data(); });
    }, F.yearUnsubs),
    watch(doc(db, "cm_roster", y), s => { F.roster = (s.exists() && s.data().students) || {}; }, F.yearUnsubs)
  ]);
}

async function init() {
  const u = auth.currentUser;
  if (!u) fail("請先登入");
  const email = (u.email || "").toLowerCase();
  if (F.ready && F.email === email) return F.ready;
  stop();
  F.email = email;
  F.ready = (async () => {
    const t = await getDoc(doc(db, "cm_teachers", email));
    if (!t.exists() && email !== TEACHER) {
      let open = false;
      try { const p = await getDoc(doc(db, "cm_pub", "join")); open = !!(p.exists() && p.data().open); } catch (e) {}
      const e = new Error("not_registered"); e.code = "not_registered"; e.join = open; throw e;
    }
    let firstYear = null;
    await Promise.all([
      watch(doc(db, "cm_cfg", "main"), s => {
        const c = s.exists() ? s.data() : {};
        F.cfg = { ...DEF_CFG, ...c, titles: { ...DEF_CFG.titles, ...(c.titles || {}) } };
        if (firstYear === null) firstYear = F.cfg.year;
        else if (F.cfg.year !== F.year) watchYear(F.cfg.year).then(ping);
      }, F.unsubs),
      watch(collection(db, "cm_teachers"), s => {
        s.docChanges().forEach(ch => { if (ch.type === "removed") delete F.teachers[ch.doc.id]; else F.teachers[ch.doc.id] = ch.doc.data(); });
      }, F.unsubs),
      watch(doc(db, "cm_phrases", "main"), s => { F.phrases = (s.exists() && s.data().list) || []; }, F.unsubs)
    ]);
    await watchYear(F.cfg.year);
  })();
  try { await F.ready; } catch (e) { F.ready = null; stop(); throw e; }
}
export function reset() { stop(); F.email = ""; }

function meOf() {
  const t = F.teachers[F.email];
  const name = (t && t.name) || F.email.replace(/@.*/, "");
  const bare = (t && t.bare) || "";
  const admin = F.email === TEACHER || !!(t && t.role === "管理者");
  const keys = [F.email].concat(bare ? [bare.toLowerCase(), (bare + "老師").toLowerCase()] : []);
  return { id: F.email, email: F.email, name, role: admin ? "admin" : "teacher", keys };
}
const isAdmin = () => meOf().role === "admin";
const teaches = c => isAdmin() || (c.teachers || []).some(k => meOf().keys.includes(String(k).toLowerCase()));

function coursesOut() {
  return Object.entries(F.courses).map(([id, c]) => ({ id, year: c.year, name: c.name, semester: c.semester, grade: c.grade || "", teachers: teacherKeys(c.teachers || []), order: Number(c.order) || 0 }))
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}
function studentsOut() {
  const map = {};
  Object.entries(F.roster).forEach(([id, s]) => { map[id] = { id, year: F.year, grade: s.grade, name: s.name, order: Number(s.order) || 0, enroll: {} }; });
  Object.entries(F.courses).forEach(([cid, c]) => {
    Object.entries(c.enroll || {}).forEach(([sid, e]) => {
      const s = map[sid]; if (!s) return;
      s.enroll[cid] = e.status === "未修" ? "未修" : "已修";
      if (e.adv && e.adv.length) (s.adv ||= {})[cid] = teacherKeys(e.adv);
    });
  });
  return Object.values(map).sort((a, b) => a.order - b.order);
}
function commentsOut() {
  const out = {};
  Object.entries(F.courses).forEach(([cid, c]) => Object.entries(c.comments || {}).forEach(([sid, m]) => {
    out[sid + "__" + cid] = { sid, cid, text: m.text || "", status: m.status || "", byName: m.byName || "", by: m.by || "", updated: m.updated || "" };
  }));
  return out;
}
function namesOut() { const o = {}; Object.entries(F.teachers).forEach(([e, t]) => { o[e] = t.name || e; }); return o; }

const courseRef = cid => doc(db, "cm_courses", cid);
const findCourse = (name, sem) => Object.entries(F.courses).find(([, c]) => c.name === str(name) && c.semester === normSem(sem));

/* ---------- 各個動作（和原本 Apps Script 的 action 同名） ---------- */
const A = {};

A.load = async () => {
  const me = meOf(), admin = me.role === "admin";
  let joinCode;
  if (admin) { try { const s = await getDoc(doc(db, "cm_secret", "join")); joinCode = s.exists() ? normCode(s.data().code) : ""; } catch (e) { joinCode = ""; } }
  return {
    me, cfg: { ...F.cfg, gradeOrder: F.cfg.gradeOrder || DEF_CFG.gradeOrder }, names: namesOut(), joinCode,
    teachers: admin ? Object.entries(F.teachers).map(([email, t]) => ({ email, name: t.name, role: t.role })) : undefined,
    phrases: F.phrases, courses: coursesOut(), students: studentsOut(), comments: commentsOut()
  };
};
A.comments = async () => ({ comments: commentsOut() });

A.history = async () => {
  const s = await getDocs(collection(db, "cm_history")), out = [];
  s.forEach(d => (d.data().rows || []).forEach(h => out.push({ year: h.year, grade: h.grade, name: h.name, course: h.course, semester: normSem(h.semester), text: h.text })));
  return { history: out };
};

A.save = async req => {
  const c0 = F.courses[req.cid];
  if (!c0) fail("找不到課程");
  if (!teaches(c0)) fail("您不是這門課的授課老師");
  if (!F.roster[req.sid]) fail("找不到學生");
  const text = str(req.text).replace(/\r\n/g, "\n");
  if (text.length > 3000) fail("評語太長了（上限 3000 字）");
  const me = meOf();
  return runTransaction(db, async tx => {
    const snap = await tx.get(courseRef(req.cid));
    if (!snap.exists()) fail("找不到課程");
    const cur = (snap.data().comments || {})[req.sid];
    if (cur && !req.force && cur.updated && cur.updated !== str(req.base) && cur.by !== me.id && cur.text !== text) {
      return { conflict: true, comment: { sid: req.sid, cid: req.cid, text: cur.text, status: cur.status, byName: cur.byName, by: cur.by, updated: cur.updated } };
    }
    const status = req.status === "完成" && text ? "完成" : text ? "草稿" : "";
    const m = { text, status, byName: me.name, by: me.id, updated: now() };
    tx.update(courseRef(req.cid), new FieldPath("comments", req.sid), m);
    return { ok: true, comment: { sid: req.sid, cid: req.cid, ...m } };
  });
};

A.claimCourse = async req => {
  const me = meOf();
  return runTransaction(db, async tx => {
    const s = await tx.get(courseRef(req.cid));
    if (!s.exists()) fail("找不到課程");
    const keys = (s.data().teachers || []).filter(k => !me.keys.includes(String(k).toLowerCase()));
    if (req.on) keys.push(me.email);
    tx.update(courseRef(req.cid), { teachers: keys });
    return { ok: true, teachers: keys };
  });
};

A.claimMentor = async req => {
  const g = str(req.grade), sem = normSem(req.semester), y = F.year;
  if (!g || !/學期/.test(sem)) fail("請選年段和學期");
  let hit = Object.entries(F.courses).find(([, c]) => /^綜合評述/.test(c.name) && c.grade === g && c.semester === sem);
  if (!hit) {
    const name = "綜合評述-" + g, cid = cidOf(y, name, sem), enroll = {};
    Object.entries(F.roster).forEach(([sid, s]) => { if (s.grade === g) enroll[sid] = { status: "已修", adv: [] }; });
    await setDoc(courseRef(cid), { year: y, name, semester: sem, grade: g, teachers: [meOf().email], order: Object.keys(F.courses).length + 1, enroll, comments: {} });
    return { ok: true, teachers: [meOf().email] };
  }
  return A.claimCourse({ cid: hit[0], on: true });
};

A.renameCourse = async req => {
  const nm = str(req.name), c = F.courses[req.cid];
  if (!nm) fail("課程名稱不能空白");
  if (!c) fail("找不到課程");
  if (!teaches(c)) fail("只有這門課的授課老師或管理者可以改名");
  if (nm === c.name) return { ok: true, cid: req.cid };
  if (Object.entries(F.courses).some(([id, x]) => id !== req.cid && x.name === nm && x.semester === c.semester)) fail("同一學期已經有「" + nm + "」這門課");
  await updateDoc(courseRef(req.cid), { name: nm });
  return { ok: true, cid: req.cid };       // 課程編號不跟著名稱變，評語和勾選都不用搬
};

A.setEnroll = async req => {
  const c0 = F.courses[req.cid];
  if (!c0) fail("找不到課程");
  if (!teaches(c0)) fail("要先把這門課加到「我的課程」，才能勾選學生");
  const me = meOf(), mineOff = keys => teacherKeys(keys || []).filter(k => !me.keys.includes(k));
  return runTransaction(db, async tx => {
    const s = await tx.get(courseRef(req.cid));
    if (!s.exists()) fail("找不到課程");
    const en = s.data().enroll || {}, args = [];
    let added = 0, removed = 0;
    (req.add || []).forEach(sid => {
      if (!F.roster[sid]) return;
      args.push(new FieldPath("enroll", sid), { status: "已修", adv: mineOff(en[sid] && en[sid].adv).concat([me.email]) }); added++;
    });
    (req.remove || []).forEach(sid => {
      if (!en[sid]) return;
      const keys = mineOff(en[sid].adv);
      if (keys.length) args.push(new FieldPath("enroll", sid), { status: en[sid].status || "已修", adv: keys });
      else { args.push(new FieldPath("enroll", sid), deleteField()); removed++; }
    });
    if (args.length) tx.update(courseRef(req.cid), ...args);
    return { ok: true, added, removed };
  });
};

/* 晤談紀錄：規則只讓本人讀寫。一筆可以有好幾位學生：
   sid 是學生編號的陣列，name、grade 是給人看的文字（「甲、乙」），每天備份到試算表時直接就是一格。
   較早的單人紀錄 sid 是一個字串，讀的時候當成一位；下次修改時才換成陣列。 */
const noteStudents = n => {
  if (!Array.isArray(n.sid)) return [{ sid: n.sid || sidOf(n.year, n.grade, n.name), grade: n.grade, name: n.name }];
  const names = str(n.name).split("、");
  return n.sid.map((sid, i) => ({ sid, grade: sid.split("-")[1] || "", name: names[i] || sid.split("-").slice(2).join("-") }));
};
const noteOut = (id, n) => ({ id, year: n.year, grade: n.grade, name: n.name, students: noteStudents(n), date: n.date, topic: n.topic, text: n.text, next: n.next, created: n.created, updated: n.updated });
A.notes = async () => {
  const s = await getDocs(query(collection(db, "cm_notes"), where("owner", "==", F.email)));
  return { notes: s.docs.map(d => noteOut(d.id, d.data())) };
};
A.saveNote = async req => {
  const id = str(req.id);
  if (!/^[\w-]{8,64}$/.test(id)) fail("紀錄編號不正確");
  const date = str(req.date), text = str(req.text).replace(/\r\n/g, "\n"), next = str(req.next).replace(/\r\n/g, "\n");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail("請選談話日期");
  if (!text) fail("請寫談話內容");
  if (text.length > 5000 || next.length > 1000) fail("內容太長了（談話內容上限 5000 字，後續上限 1000 字）");
  let ex = null;
  try { const s = await getDoc(doc(db, "cm_notes", id)); ex = s.exists() ? s.data() : null; } catch (e) { fail("這不是您寫的紀錄"); }
  const had = ex ? noteStudents(ex) : [];        // 已經離開名冊的學生（例如畢業），舊紀錄裡照樣留著
  const list = [...new Set(req.sids || [])].map(sid => F.roster[sid] ? { sid, grade: F.roster[sid].grade, name: F.roster[sid].name } : had.find(x => x.sid === sid) || fail("找不到學生"));
  if (!list.length) fail("請選學生");
  const who = { year: ex ? ex.year : F.year, sid: list.map(x => x.sid), grade: [...new Set(list.map(x => x.grade))].join("、"), name: list.map(x => x.name).join("、") };
  const t = now(), me = meOf();
  const n = { owner: F.email, byName: me.name, ...who, date, topic: str(req.topic).slice(0, 20), text, next, created: ex ? ex.created : t, updated: t };
  await setDoc(doc(db, "cm_notes", id), n);
  return { ok: true, note: noteOut(id, n) };
};
A.deleteNote = async req => { await deleteDoc(doc(db, "cm_notes", str(req.id))); return { ok: true }; };

/* 第一次登入：首次登入碼＋姓名。碼對不對、名字有沒有人用，由規則判斷 */
A.register = async req => {
  const u = auth.currentUser, email = (u.email || "").toLowerCase();
  const name = str(req.name).replace(/\s+/g, ""), bare = bareName(name);
  if (!bare || name.length > 12) fail("請填您的姓名");
  const b = writeBatch(db);
  b.set(doc(db, "cm_teachers", email), { name, bare, role: "老師", joinCode: normCode(req.joinCode), at: now() });
  b.set(doc(db, "cm_names", bare), { email });
  try { await b.commit(); }
  catch (e) { fail("登記不成功：首次登入碼不正確，或「" + bare + "」這個名字已經登記過別的帳號（如果是您本人，請找系統管理者）"); }
  reset();
  return { ok: true };
};

/* 管理者看「目前會提醒誰」（不寄信） */
function deadlineDate(text, today) {
  const t = str(text).replace(/[（(].*$/, ""), m = t.match(/(?:(\d{4})[\/.-])?(\d{1,2})[\/.-月](\d{1,2})/);
  if (!m) return null;
  const d = new Date(m[1] ? Number(m[1]) : today.getFullYear(), Number(m[2]) - 1, Number(m[3]));
  if (!m[1] && d < new Date(today.getFullYear(), today.getMonth(), today.getDate() - 30)) d.setFullYear(d.getFullYear() + 1);
  return d;
}
export function pending(sem) {
  const studs = studentsOut(), cm = commentsOut(), out = {};
  const emailOf = k => k.includes("@") ? k : (Object.entries(F.teachers).find(([, t]) => [str(t.bare).toLowerCase(), (str(t.bare) + "老師").toLowerCase()].includes(k)) || [""])[0];
  coursesOut().filter(c => (!sem || c.semester === sem) && !/^綜合評述/.test(c.name)).forEach(c => {
    c.teachers.forEach(k => {
      const em = emailOf(k); if (!em) return;
      const t = F.teachers[em] || {}, keys = [em].concat(t.bare ? [t.bare.toLowerCase(), (t.bare + "老師").toLowerCase()] : []);
      const left = studs.filter(s => {
        if (!s.enroll[c.id] || s.enroll[c.id] === "未修") return false;
        const adv = (s.adv || {})[c.id] || [];
        if (adv.length && !adv.some(a => keys.includes(a))) return false;
        const m = cm[s.id + "__" + c.id];
        return !(m && m.status === "完成");
      }).length;
      if (!left) return;
      (out[em] ||= { name: t.name || em.replace(/@.*/, ""), items: [] }).items.push(c.name + "（" + c.semester + "）還有 " + left + " 位");
    });
  });
  return out;
}
A.remindPreview = async () => {
  if (!isAdmin()) fail("只有管理者可以看");
  const dl = deadlineDate(F.cfg.deadline, new Date()), p = pending(F.cfg.semester);
  let trigger = false;
  try { const s = await getDoc(doc(db, "cm_pub", "remind")); trigger = !!(s.exists() && s.data().last); } catch (e) {}
  return { enabled: F.cfg.remind, trigger, days: F.cfg.remindDays, deadline: dl ? dl.toISOString() : "",
    list: Object.entries(p).map(([email, x]) => ({ email, name: x.name, items: x.items })) };
};

/* ---------- 管理者 ---------- */
A.saveConfig = async req => {
  const c = req.cfg || {}, set = {};
  ["year", "semester", "deadline", "minLen", "maxLen", "gradeOrder", "title", "remind", "remindDays"].forEach(k => { if (c[k] !== undefined) set[k] = k === "semester" ? normSem(c[k]) : c[k]; });
  if (c.titles) set.titles = { ...(F.cfg.titles || {}), ...c.titles };
  const b = writeBatch(db);
  if (Object.keys(set).length) b.set(doc(db, "cm_cfg", "main"), set, { merge: true });
  if (c.joinCode !== undefined) {
    b.set(doc(db, "cm_secret", "join"), { code: normCode(c.joinCode) });
    b.set(doc(db, "cm_pub", "join"), { open: !!normCode(c.joinCode) });
  }
  await b.commit();
  return { ok: true };
};
A.upsertTeachers = async req => {
  const b = writeBatch(db); let n = 0;
  for (const r of req.rows || []) {
    const email = str(r.email).toLowerCase(), name = str(r.name).replace(/\s+/g, ""), bare = bareName(name);
    if (!email) fail("「" + (name || "?") + "」沒有 Email。老師可以自己用首次登入碼登記；要預先加，請填學校 Google 帳號");
    const ex = F.teachers[email], role = /管理/.test(r.role || "") ? "管理者" : r.role ? "老師" : (ex && ex.role) || "老師";
    const nb = bare || (ex && ex.bare) || email.replace(/@.*/, "");
    const taken = await getDoc(doc(db, "cm_names", nb));
    if (taken.exists() && taken.data().email !== email) fail("「" + nb + "」已經登記給 " + taken.data().email);
    if (ex && ex.bare && ex.bare !== nb) b.delete(doc(db, "cm_names", ex.bare));
    b.set(doc(db, "cm_teachers", email), { name: name || (ex && ex.name) || nb, bare: nb, role, at: (ex && ex.at) || now() });
    b.set(doc(db, "cm_names", nb), { email });
    n++;
  }
  await b.commit();
  return { ok: true, added: n };
};
A.deleteTeacher = async req => {
  const email = str(req.key).toLowerCase(), t = F.teachers[email];
  if (!t) return { ok: true };
  const b = writeBatch(db);
  b.delete(doc(db, "cm_teachers", email));
  if (t.bare) b.delete(doc(db, "cm_names", t.bare));
  await b.commit();
  return { ok: true };
};
A.upsertCourses = async req => {
  const y = F.year, b = writeBatch(db); let order = Object.keys(F.courses).length;
  (req.rows || []).forEach(r => {
    const hit = findCourse(r.name, r.semester), teachers = teacherKeys(r.teachers);
    if (hit) b.update(courseRef(hit[0]), { grade: str(r.grade), teachers });
    else {
      let id = cidOf(y, r.name, r.semester); while (F.courses[id]) id += "_";
      b.set(courseRef(id), { year: y, name: str(r.name), semester: normSem(r.semester), grade: str(r.grade), teachers, order: ++order, enroll: {}, comments: {} });
    }
  });
  await b.commit();
  return { ok: true };
};
A.setTeachers = async req => { await updateDoc(courseRef(req.cid), { teachers: teacherKeys(req.teachers) }); return { ok: true }; };
A.deleteCourse = async req => {
  const c = F.courses[req.cid];
  if (!c) return { ok: true };
  const b = writeBatch(db);
  b.set(doc(db, "cm_trash", req.cid + "_" + Date.now()), { ...c, deleted: now(), by: F.email });     // 評語留一份備份
  b.delete(courseRef(req.cid));
  await b.commit();
  return { ok: true };
};
A.upsertEnroll = async req => {
  const y = F.year, roster = {}, perCourse = {};
  let nS = Object.keys(F.roster).length, addS = 0, addE = 0;
  for (const r of req.rows || []) {
    const sid = sidOf(y, r.grade, r.name), no = str(r.no), ex = F.roster[sid] || roster[sid];
    if (!ex) { roster[sid] = { grade: str(r.grade), name: str(r.name), order: no || String(++nS) }; addS++; }
    else if (no && String(ex.order) !== no) roster[sid] = { ...ex, order: no };
    if (!r.course) continue;
    const hit = findCourse(r.course, r.semester);
    if (!hit) fail("還沒建立的課程：" + r.course + "（" + normSem(r.semester) + "）");
    const st = /未/.test(r.status || "") ? "未修" : "已修", cur = (hit[1].enroll || {})[sid];
    if (!cur) addE++;
    (perCourse[hit[0]] ||= []).push(new FieldPath("enroll", sid), { status: st, adv: (cur && cur.adv) || [] });
  }
  const b = writeBatch(db);
  if (Object.keys(roster).length) b.set(doc(db, "cm_roster", y), { students: roster }, { merge: true });
  Object.entries(perCourse).forEach(([cid, args]) => b.update(courseRef(cid), ...args));
  await b.commit();
  return { ok: true, students: addS, enroll: addE };
};
A.removeEnroll = async req => { await updateDoc(courseRef(req.cid), new FieldPath("enroll", req.sid), deleteField()); return { ok: true }; };
A.deleteStudent = async req => {
  const b = writeBatch(db);
  b.update(doc(db, "cm_roster", F.year), new FieldPath("students", req.sid), deleteField());
  Object.entries(F.courses).forEach(([cid, c]) => { if ((c.enroll || {})[req.sid]) b.update(courseRef(cid), new FieldPath("enroll", req.sid), deleteField()); });
  await b.commit();
  return { ok: true };       // 評語保留在課程裡
};
A.savePhrases = async req => {
  await setDoc(doc(db, "cm_phrases", "main"), { list: (req.list || []).map(p => str(p.k) ? { a: str(p.a), l: str(p.l), t: str(p.t), k: str(p.k) } : { a: str(p.a), l: str(p.l), t: str(p.t) }) });
  return { ok: true };
};
A.importHistory = async req => {
  const byYear = {};
  (req.rows || []).forEach(r => (byYear[str(r.year)] ||= []).push({ year: str(r.year), grade: str(r.grade), name: str(r.name), course: str(r.course), semester: normSem(r.semester), text: str(r.text) }));
  for (const [y, rows] of Object.entries(byYear)) {
    await runTransaction(db, async tx => {
      const ref = doc(db, "cm_history", y || "未填"), s = await tx.get(ref), have = new Map();
      ((s.exists() && s.data().rows) || []).forEach(h => have.set([h.year, h.grade, h.name, h.course, h.semester].join("|"), h));
      rows.forEach(h => have.set([h.year, h.grade, h.name, h.course, h.semester].join("|"), h));
      tx.set(ref, { rows: [...have.values()] });
    });
  }
  return { ok: true, count: (req.rows || []).length };
};

const ADMIN_ONLY = new Set(["saveConfig", "upsertTeachers", "deleteTeacher", "upsertCourses", "setTeachers", "deleteCourse", "upsertEnroll", "removeEnroll", "deleteStudent", "savePhrases", "importHistory"]);

/** comments.html 的唯一入口 */
export async function fsApi(action, data = {}) {
  const fn = A[action];
  if (!fn) fail("不認得的動作：" + action);
  if (action !== "register") await init();
  if (ADMIN_ONLY.has(action) && !isAdmin()) fail("只有管理者可以做這件事");
  try { return await fn(data); }
  catch (e) {
    if (e && e.code === "permission-denied") fail("沒有權限做這件事（如果剛被加進課程，請重新整理頁面）");
    throw e;
  }
}
