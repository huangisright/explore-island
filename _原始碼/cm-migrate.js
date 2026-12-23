/* 從 Apps Script 後端（試算表）搬到 Firestore。load = 管理者的 load 回應，history = history 回應。
   回傳 { writes: [[路徑, 資料]], report } ；寫入由呼叫端用 writeBatch 做。 */
function buildMigration(load, history) {
  const str = v => String(v == null ? "" : v).trim();
  const bare = n => str(n).replace(/\s+/g, "").replace(/老師$/, "");
  const y = str(load.cfg.year), W = [], rep = { warnings: [] };
  const cfg = {};
  ["year", "semester", "deadline", "minLen", "maxLen", "gradeOrder", "title", "titles", "remind", "remindDays", "url"].forEach(k => { if (load.cfg[k] !== undefined) cfg[k] = load.cfg[k]; });
  W.push(["cm_cfg/main", cfg]);
  const code = str(load.joinCode).toUpperCase();
  W.push(["cm_secret/join", { code }]);
  W.push(["cm_pub/join", { open: !!code }]);
  const names = {};
  (load.teachers || []).forEach(t => {
    const email = str(t.email).toLowerCase();
    if (!email) { rep.warnings.push("沒有 Email 的老師沒搬：" + t.name); return; }
    const name = str(t.name).replace(/\s+/g, "") || email.replace(/@.*/, ""), b = bare(name) || email.replace(/@.*/, "");
    if (names[b]) { rep.warnings.push("同名老師：" + b); return; }
    names[b] = email;
    W.push(["cm_teachers/" + email, { name, bare: b, role: /管理/.test(t.role || "") ? "管理者" : "老師", at: new Date().toISOString() }]);
    W.push(["cm_names/" + b, { email }]);
  });
  rep.teachers = Object.keys(names).length;
  const students = {};
  (load.students || []).forEach(s => { students[s.id] = { grade: s.grade, name: s.name, order: String(s.order) }; });
  W.push(["cm_roster/" + y, { students }]);
  rep.students = Object.keys(students).length;
  const courses = {};
  (load.courses || []).forEach(c => { courses[c.id] = { year: y, name: c.name, semester: c.semester, grade: c.grade || "", teachers: c.teachers || [], order: Number(c.order) || 0, enroll: {}, comments: {} }; });
  let nE = 0, nC = 0;
  (load.students || []).forEach(s => Object.entries(s.enroll || {}).forEach(([cid, st]) => {
    if (!courses[cid]) { rep.warnings.push("修課對不到課程：" + s.name + " / " + cid); return; }
    courses[cid].enroll[s.id] = { status: st === "未修" ? "未修" : "已修", adv: ((s.adv || {})[cid]) || [] }; nE++;
  }));
  const orphan = [];
  Object.values(load.comments || {}).forEach(m => {
    if (!courses[m.cid]) { orphan.push(m); return; }
    courses[m.cid].comments[m.sid] = { text: m.text || "", status: m.status || "", byName: m.byName || "", by: m.by || "", updated: m.updated || "" }; nC++;
  });
  Object.entries(courses).forEach(([cid, c]) => W.push(["cm_courses/" + cid, c]));
  if (orphan.length) W.push(["cm_trash/orphan-comments-" + y, { comments: orphan }]);
  rep.courses = Object.keys(courses).length; rep.enroll = nE; rep.comments = nC; rep.orphanComments = orphan.length;
  if ((load.phrases || []).length) W.push(["cm_phrases/main", { list: load.phrases }]);
  rep.phrases = (load.phrases || []).length;
  const hy = {};
  (history.history || []).forEach(h => (hy[str(h.year) || "未填"] ||= []).push({ year: str(h.year), grade: str(h.grade), name: str(h.name), course: str(h.course), semester: str(h.semester), text: str(h.text) }));
  Object.entries(hy).forEach(([yy, rows]) => W.push(["cm_history/" + yy, { rows }]));
  rep.history = (history.history || []).length;
  return { writes: W, report: rep };
}
if (typeof module !== "undefined") module.exports = { buildMigration };
