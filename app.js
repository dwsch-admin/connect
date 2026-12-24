/* DW Connect: หน้ารวมระบบของโรงเรียนดงสว่างวิทยา */
const VERSION = "2026.12.24";
const GROUPS = [["กลุ่มบริหารวิชาการ", "#dceafd", "#1f449c"], ["กลุ่มบริหารงบประมาณ", "#dcf9e4", "#1c6238"], ["กลุ่มบริหารงานบุคคล", "#ece7fe", "#5a26a8"], ["กลุ่มบริหารกิจการนักเรียน", "#fce5ef", "#98174f"], ["กลุ่มบริหารทั่วไป", "#ffecd4", "#95380f"]];
const ROLES = ["ผอ.", "รองผอ.", "ครู", "ครูผู้ช่วย", "ครูอัตราจ้าง", "บุคลากร"];
const COLORS = [["b", "ฟ้า"], ["p", "ชมพู"], ["g", "เขียว"], ["o", "ส้ม"], ["v", "ม่วง"]];
const ICONS = ["📝", "📂", "✅", "🧳", "✒️", "📅", "🗓️", "🎯", "🔍", "📋", "🛒", "🏷️", "🚗", "💼", "🏠", "⭐", "🛡️", "🏫", "🔧", "📚", "🎓", "💰", "📊", "🔗"];
const CHECK = "attend"; // รหัสของระบบที่แท็บเช็คชื่อเปิด
const START = [
  ["scan", { name: "ตรวจข้อสอบ", link: "https://dwsch-admin.github.io/scan/", group: 0, icon: "📝", color: "p", pc: false, show: true, order: 1 }],
  ["adoc", { name: "A-Doc", link: "", group: 0, icon: "📂", color: "b", pc: true, show: true, order: 2 }],
  ["leave", { name: "ตรวจสอบวันลา", link: "", group: 2, icon: "🧳", color: "o", pc: false, show: true, order: 3 }],
  [CHECK, { name: "เช็คชื่อ", link: "", group: 3, icon: "✅", color: "g", pc: false, show: true, order: 4 }],
  ["memo", { name: "บันทึกข้อความ", link: "", group: 4, icon: "✒️", color: "v", pc: false, show: true, order: 5 }]
];

let api, user = null, me = null, state = "load", problem = "", turn = 0;
let cache = { apps: null, posts: null };
const $app = document.getElementById("app"), $ = (s, r = $app) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const within = (p, ms = 20000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Object.assign(new Error("หมดเวลา"), { code: "timeout" })), ms))]);
const safe = u => /^https:\/\/[^\s"<>]+$/i.test(u || "") ? u : "";
const inside = u => { try { return new URL(u).origin === location.origin; } catch { return false; } };
const why = e => /permission-denied|unauthenticated/.test(e && e.code || "") ? "บัญชีนี้ไม่มีสิทธิ์ทำรายการนี้" : "ทำรายการไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่";
const go = h => { if (location.hash === h) route(); else location.hash = h; };
const byOrder = l => [...l].sort((a, b) => (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name, "th"));

/* ---------- ชิ้นส่วนหน้าจอ ---------- */
const bar = on => `<nav class="tabs" aria-label="เมนูหลัก">${[["#/", "🏠", "หน้าหลัก"], ["check", "✅", "เช็คชื่อ"], ["#/news", "📣", "ประกาศ"], ["#/me", "👤", "บัญชี"]].map(([h, i, t]) => h === "check" ? `<button type="button" data-check><i aria-hidden="true">${i}</i>${t}</button>` : `<a href="${h}"${h === on ? ' class="on" aria-current="page"' : ""}><i aria-hidden="true">${i}</i>${t}</a>`).join("")}</nav>`;
const top = (t, back) => `<header class="top"><img src="logo.png" alt=""><h1>${t}<small>โรงเรียนดงสว่างวิทยา</small></h1>${back ? `<a class="back" href="${back}">กลับ</a>` : ""}</header>`;
const paint = (html, tab) => { $app.innerHTML = html + (tab ? bar(tab) : ""); showAsks(); scrollTo(0, 0); };
let asks = 0; // จำนวนคำขอเพิ่มระบบ แสดงให้แอดมินที่แท็บบัญชีและเมนูคำขอ
function showAsks() {
  $app.querySelectorAll(".n").forEach(x => x.remove());
  if (asks && me && me.admin) $app.querySelectorAll('.tabs [href="#/me"] i, [href="#/requests"] .ic').forEach(x => x.insertAdjacentHTML("beforeend", `<u class="n">${asks > 99 ? "99+" : asks}</u>`));
}
function checkAsks() { const u = user; if (me && me.admin) within(api.requests()).then(l => { if (user === u) { asks = l.length; showAsks(); } }).catch(console.warn); }
const wait = (t, back, tab) => paint(top(t, back) + '<main><p class="mut mid" role="status">กำลังโหลด…</p></main>', tab);
const broken = (t, back, tab, e) => { console.warn(e); paint(top(t, back) + `<main><p class="err mid">${why(e)}</p><button class="btn" id="again">ลองใหม่</button></main>`, tab); $("#again").onclick = route; };
const face = big => `<span class="ava${big ? " big" : ""}">${user.photo && safe(user.photo) ? `<img src="${esc(user.photo)}" alt="" referrerpolicy="no-referrer">` : esc(bareName(me.name)[0] || "?")}</span>`;
const bareName = n => (n || "").trim().replace(/^(นางสาว|นาง|นาย|น\.ส\.|ว่าที่\s?ร\.?ต\.?(หญิง)?|ดร\.)\s*/, "");
const hello = () => { const h = new Date().getHours(); return "สวัสดีตอน" + (h < 12 ? "เช้า" : h < 16 ? "บ่าย" : "เย็น"); };
const when = ms => { const day = t => new Date(t).setHours(0, 0, 0, 0), n = Math.round((day(Date.now()) - day(ms)) / 864e5); return n <= 0 ? "วันนี้" : n === 1 ? "เมื่อวาน" : n < 7 ? n + " วันก่อน" : new Date(ms).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" }); };
const fresh = ms => Date.now() - ms < 3 * 864e5;
const icon = (a, badge) => `<i class="ic t-${COLORS.some(c => c[0] === a.color) ? a.color : "b"}" aria-hidden="true">${esc(a.icon)}${badge ? "<u>↗</u>" : ""}</i>`;
function tile(a) {
  const u = safe(a.link), out = u && !inside(u), body = `${icon(a, out)}<b>${esc(a.name)}</b>${a.pc ? "<em>เหมาะกับคอม</em>" : ""}`;
  return u ? `<a class="ap" href="${esc(u)}"${out ? ' target="_blank" rel="noopener noreferrer"' : ""}>${body}</a>` : `<button type="button" class="ap" data-nolink="${esc(a.name)}">${body}</button>`;
}

function ask(html, buttons) { // คืนลำดับปุ่มที่กด หรือ -1 เมื่อปิด
  return new Promise(done => {
    const d = document.createElement("dialog"); let n = -1;
    d.innerHTML = html + buttons.map(([t, c], i) => `<button type="button" class="btn ${c || ""}" data-b="${i}">${t}</button>`).join("");
    d.onclick = e => { const b = e.target.closest("[data-b]"); if (b) n = +b.dataset.b; if (b || e.target === d) d.close(); };
    d.onclose = () => { d.remove(); done(n); };
    document.body.append(d); d.showModal();
  });
}
const tell = html => ask(html, [["ตกลง"]]);
const noLink = n => tell(`<h2>${esc(n)}</h2><p>ยังไม่ได้ใส่ลิงก์ของระบบนี้</p>`);
async function act(btn, fn) { // กันกดซ้ำ และแสดงข้อผิดพลาดใต้ปุ่ม
  const err = $("#err"); btn.disabled = true; if (err) err.textContent = "";
  try { await within(fn()); return true; } catch (e) { console.warn(e); if (err) err.textContent = why(e); else await tell(`<p>${why(e)}</p>`); btn.disabled = false; return false; }
}

const getApps = async f => cache.apps = !f && cache.apps || byOrder(await within(api.apps()));
const getPosts = async f => cache.posts = !f && cache.posts || await within(api.posts(20));

/* ---------- หน้าของทุกคน ---------- */
async function home(live) {
  if (!cache.apps) wait("DW Connect", "", "#/");
  let apps, posts;
  try { [apps, posts] = await Promise.all([getApps(), getPosts()]); } catch (e) { if (live()) broken("DW Connect", "", "#/", e); return; }
  if (!live()) return;
  const p = posts[0], teach = /^ครู/.test(me.role), shown = apps.filter(a => a.show);
  paint(`<header class="hero"><div><img src="logo.png" alt=""><h1>DW Connect<small>โรงเรียนดงสว่างวิทยา</small></h1></div><div class="hi">${face()}<b>${hello()} ${teach ? "ครู" : "คุณ"}${esc(bareName(me.name).split(/\s+/)[0])} 👋<span>${esc(me.role)}</span></b></div></header>
<main class="home">${p ? `<a class="box news" href="#/news"><i aria-hidden="true">📣</i><span><b>${esc(p.title)}</b><span>${esc(p.body)}</span></span></a>` : `<div class="box news"><i aria-hidden="true">📣</i><span><b>ยินดีต้อนรับสู่ DW Connect</b><span>เข้าระบบงานของโรงเรียนได้จากที่นี่ที่เดียว</span></span></div>`}
<div class="box all">${GROUPS.map(([n, bg, ink], i) => { const l = shown.filter(a => a.group === i); return l.length ? `<details open><summary style="background:${bg};color:${ink}">${n}<span>${l.length}</span><s></s></summary><div class="g4">${l.map(tile).join("")}</div></details>` : `<div class="non" style="background:${bg};color:${ink}">${n}<span>เร็ว ๆ นี้</span></div>`; }).join("")}</div></main>`, "#/");
}
async function news(live) {
  wait("ประกาศ", "", "#/news");
  let l; try { l = await getPosts(true); } catch (e) { if (live()) broken("ประกาศ", "", "#/news", e); return; }
  if (!live()) return;
  paint(top("ประกาศ") + `<main>${l.length ? l.map(p => `<article class="box post"><small>${when(p.at)}${fresh(p.at) ? "<em>ใหม่</em>" : ""}</small><h2>${esc(p.title)}</h2>${p.body ? `<p>${esc(p.body)}</p>` : ""}</article>`).join("") : '<p class="mut mid">ยังไม่มีประกาศ</p>'}</main>`, "#/news");
}
function account() {
  paint(top("บัญชี") + `<main class="fill"><div class="box who">${face(1)}<span><b>${esc(me.name)}</b><small>${esc(user.email)}</small><em>${esc(me.role)}</em>${me.admin ? "<em>แอดมิน</em>" : ""}</span></div>
${me.admin ? `<div class="box all"><div class="non" style="background:#e3e7ee;color:#36425a">สำหรับผู้ดูแล</div><div class="g4">${[["#/people", "👥", "รายชื่อผู้ใช้", "o"], ["#/posts", "📣", "ประกาศ", "v"], ["#/apps", "🧩", "จัดการระบบ", "g"], ["#/requests", "💡", "คำขอเพิ่มระบบ", "p"]].map(([h, i, n, c]) => `<a class="ap" href="${h}">${icon({ icon: i, color: c })}<b>${n}</b></a>`).join("")}</div></div>` : ""}
<div class="box menu"><button type="button" id="help"><i aria-hidden="true">🛠️</i>แจ้งปัญหาการใช้งาน</button><button type="button" id="pin"><i aria-hidden="true">📱</i>วิธีเพิ่มไอคอนไว้หน้าจอมือถือ</button></div>
<button class="btn sec" id="bye">ออกจากระบบ</button>
<p class="by">version ${VERSION}</p></main>`, "#/me");
  checkAsks();
  $("#help").onclick = () => tell('<p class="ico">💬</p><h2>แจ้งปัญหาการใช้งาน<br>ที่ไลน์ครูอนันต์ธวัฒน์</h2>');
  $("#pin").onclick = () => tell("<h2>เพิ่มไอคอนไว้หน้าจอมือถือ</h2><p><b>iPhone</b><br>เปิดด้วย Safari กดปุ่มแชร์ แล้วเลือก “เพิ่มไปยังหน้าจอโฮม”</p><p><b>Android</b><br>เปิดด้วย Chrome กดจุดสามจุดมุมขวาบน แล้วเลือก “เพิ่มลงในหน้าจอหลัก”</p>");
  $("#bye").onclick = async b => { if (await ask("<h2>ออกจากระบบ?</h2><p>ระบบตรวจข้อสอบในเครื่องนี้จะออกจากระบบด้วย</p>", [["ออกจากระบบ", "del"], ["ยกเลิก", "sec"]]) === 0) { try { await within(api.leave()); history.replaceState(null, "", "#/"); } catch (e) { tell(`<p>${why(e)}</p>`); } } };
}

function request(live) {
  paint(top("แจ้งเพิ่มระบบ", "#/") + `<main><p class="mut">อยากให้ DW Connect มีระบบอะไรเพิ่ม เขียนบอกผู้ดูแลได้ที่นี่</p><label>ชื่อระบบที่อยากได้<input id="title" maxlength="100" autocomplete="off" placeholder="เช่น จองห้องประชุม"></label><label>รายละเอียด<textarea id="body" rows="5" maxlength="1000" placeholder="ใช้ทำอะไร ใครใช้บ้าง ถ้ามีลิงก์อยู่แล้วใส่มาได้เลย"></textarea></label><p class="err" id="err" role="alert"></p><button class="btn" id="save">ส่งคำขอ</button></main>`);
  $("#save").onclick = async e => {
    const b = e.currentTarget, v = { title: val("title"), body: val("body"), name: me.name, mail: user.email };
    if (!v.title) { $("#err").textContent = "กรอกชื่อระบบที่อยากได้"; return; }
    if (await act(b, () => api.sendRequest(v)) && live()) { await tell('<p class="ico">✅</p><h2>ส่งคำขอแล้ว</h2><p>ผู้ดูแลจะเห็นคำขอนี้ในระบบ</p>'); if (live()) go("#/"); }
  };
}

/* ---------- หน้าผู้ดูแล ---------- */
const sel = (id, list, v) => `<select id="${id}">${list.map(([k, t]) => `<option value="${esc(k)}"${String(k) === String(v) ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
const toggle = (id, a, b, on, off) => `<label class="box tog"><span><b>${a}</b><small>${b}</small></span><input type="checkbox" role="switch" id="${id}"${on ? " checked" : ""}${off ? " disabled" : ""}></label>`;
const val = id => $("#" + id).value.trim();

async function people(live) {
  wait("รายชื่อผู้ใช้", "#/me");
  let l; try { l = await within(api.people()); } catch (e) { if (live()) broken("รายชื่อผู้ใช้", "#/me", "", e); return; }
  if (!live()) return;
  l.sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role) || bareName(a.name).localeCompare(bareName(b.name), "th"));
  paint(top("รายชื่อผู้ใช้", "#/me") + `<main><div class="head"><div><h2>รายชื่อผู้ใช้</h2><p class="mut">${l.length} คน แตะชื่อเพื่อแก้ไขหรือลบ</p></div><a class="btn" href="#/person">เพิ่มคน</a></div><input id="find" type="search" placeholder="ค้นหาชื่อหรืออีเมล" aria-label="ค้นหาชื่อหรืออีเมล"><div id="rows"></div></main>`);
  const show = () => { const q = $("#find").value.trim().toLowerCase(), r = l.filter(p => (p.name + " " + p.id).toLowerCase().includes(q)); $("#rows").innerHTML = r.map(p => `<a class="per" href="#/person/${encodeURIComponent(p.id)}"><span><b>${esc(p.name)}${p.admin ? "<em>แอดมิน</em>" : ""}</b><small>${esc(p.id)}</small></span><span class="pos">${esc(p.role)}</span></a>`).join("") || '<p class="mut mid">ไม่พบชื่อที่ค้นหา</p>'; };
  $("#find").oninput = show; show();
}
async function personForm(live, id) {
  let p = { name: "", role: "ครู", admin: false };
  if (id) { wait("แก้ไขคน", "#/people"); try { p = await within(api.person(id)); } catch (e) { if (live()) broken("แก้ไขคน", "#/people", "", e); return; } if (!live()) return; if (!p) return go("#/people"); }
  const mine = id === user.email;
  paint(top(id ? "แก้ไขคน" : "เพิ่มคน", "#/people") + `<main><label>ชื่อ-นามสกุล<input id="name" maxlength="80" autocomplete="off" placeholder="เช่น นางสมหญิง ใจดี" value="${esc(p.name)}"></label><label>อีเมล Google<input id="mail" type="email" maxlength="120" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="อีเมลที่ใช้เข้าระบบ" value="${esc(id || "")}"${mine ? " disabled" : ""}></label><label>ตำแหน่ง${sel("role", ROLES.map(r => [r, r]), p.role)}</label>${toggle("admin", "เป็นแอดมิน", mine ? "ปิดสิทธิ์ของตัวเองไม่ได้ ให้แอดมินคนอื่นเป็นคนปิด" : "จัดการรายชื่อ ประกาศ และระบบได้", p.admin, mine)}<p class="err" id="err" role="alert"></p><button class="btn" id="save">บันทึก</button>${id && !mine ? '<button class="btn del" id="drop">ลบออกจากรายชื่อ</button><p class="mut mid">คนที่ถูกลบจะเข้า DW Connect ไม่ได้</p>' : ""}</main>`);
  $("#save").onclick = async e => {
    const btn = e.currentTarget, name = val("name"), mail = val("mail").toLowerCase(), err = $("#err");
    err.textContent = !name ? "กรอกชื่อ-นามสกุล" : !/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(mail) ? "กรอกอีเมลให้ถูกต้อง" : ""; if (err.textContent) return;
    const v = { name, role: val("role"), admin: $("#admin").checked }; let dup = false;
    if (await act(btn, async () => { if (mail !== id && await api.person(mail)) { dup = true; return; } await api.savePerson(id, mail, v); })) {
      if (dup) { btn.disabled = false; err.textContent = "อีเมลนี้มีอยู่ในรายชื่อแล้ว"; return; }
      if (mine) me = v; if (live()) go("#/people");
    }
  };
  if ($("#drop")) $("#drop").onclick = async e => { const b = e.currentTarget; if (await ask(`<h2>ลบ ${esc(p.name)}?</h2><p>คนนี้จะเข้า DW Connect ไม่ได้</p>`, [["ลบ", "del"], ["ยกเลิก", "sec"]]) === 0 && await act(b, () => api.dropPerson(id)) && live()) go("#/people"); };
}
async function posts(live) {
  wait("จัดการประกาศ", "#/me");
  let l; try { l = await getPosts(true); } catch (e) { if (live()) broken("จัดการประกาศ", "#/me", "", e); return; }
  if (!live()) return;
  paint(top("จัดการประกาศ", "#/me") + `<main><div class="head"><div><h2>ประกาศทั้งหมด</h2><p class="mut">${l.length} เรื่อง</p></div><a class="btn" href="#/post">เขียนประกาศ</a></div>${l.map(p => `<div class="box post"><small>${when(p.at)}</small><h2>${esc(p.title)}</h2><div class="duo"><a class="btn sec" href="#/post/${esc(p.id)}">แก้ไข</a><button class="btn del" data-drop="${esc(p.id)}">ลบ</button></div></div>`).join("") || '<p class="mut mid">ยังไม่มีประกาศ</p>'}</main>`);
  $app.querySelectorAll("[data-drop]").forEach(b => b.onclick = async () => { const p = l.find(x => x.id === b.dataset.drop); if (await ask(`<h2>ลบประกาศนี้?</h2><p>${esc(p.title)}</p>`, [["ลบ", "del"], ["ยกเลิก", "sec"]]) === 0 && await act(b, () => api.dropPost(p.id))) { cache.posts = null; if (live()) route(); } });
}
async function requests(live) {
  wait("คำขอเพิ่มระบบ", "#/me");
  let l; try { l = await within(api.requests()); } catch (e) { if (live()) broken("คำขอเพิ่มระบบ", "#/me", "", e); return; }
  if (!live()) return;
  asks = l.length;
  paint(top("คำขอเพิ่มระบบ", "#/me") + `<main><p class="mut">${l.length ? l.length + " คำขอ ลบเมื่อจัดการเสร็จแล้ว" : ""}</p>${l.map(r => `<article class="box post"><small>${when(r.at)}</small><h2>${esc(r.title)}</h2>${r.body ? `<p>${esc(r.body)}</p>` : ""}<small>จาก ${esc(r.name)}<br>${esc(r.mail)}</small><button class="btn del" data-drop="${esc(r.id)}">ลบคำขอ</button></article>`).join("") || '<p class="mut mid">ยังไม่มีคำขอ</p>'}</main>`);
  $app.querySelectorAll("[data-drop]").forEach(b => b.onclick = async () => { const r = l.find(x => x.id === b.dataset.drop); if (await ask(`<h2>ลบคำขอนี้?</h2><p>${esc(r.title)}</p>`, [["ลบ", "del"], ["ยกเลิก", "sec"]]) === 0 && await act(b, () => api.dropRequest(r.id)) && live()) route(); });
}
async function postForm(live, id) {
  let p = { title: "", body: "" }; const T = id ? "แก้ไขประกาศ" : "เขียนประกาศ";
  if (id) { wait(T, "#/posts"); try { p = (await getPosts()).find(x => x.id === id); } catch (e) { if (live()) broken(T, "#/posts", "", e); return; } if (!live()) return; if (!p) return go("#/posts"); }
  paint(top(T, "#/posts") + `<main><label>หัวข้อ<input id="title" maxlength="100" autocomplete="off" value="${esc(p.title)}"></label><label>รายละเอียด<textarea id="body" rows="5" maxlength="2000">${esc(p.body)}</textarea></label><p class="mut">ทุกคนในรายชื่อจะเห็นประกาศนี้ เรื่องล่าสุดขึ้นบนหน้าหลัก</p><p class="err" id="err" role="alert"></p><button class="btn" id="save">${id ? "บันทึก" : "ลงประกาศ"}</button></main>`);
  $("#save").onclick = async e => { const b = e.currentTarget, v = { title: val("title"), body: val("body") }; if (!v.title) { $("#err").textContent = "กรอกหัวข้อ"; return; } if (await act(b, () => api.savePost(id, v))) { cache.posts = null; if (live()) go("#/posts"); } };
}
async function apps(live) {
  wait("จัดการระบบ", "#/me");
  let l; try { l = await getApps(true); } catch (e) { if (live()) broken("จัดการระบบ", "#/me", "", e); return; }
  if (!live()) return;
  paint(top("จัดการระบบ", "#/me") + `<main><div class="head"><div><h2>ระบบทั้งหมด</h2><p class="mut">${l.length} ระบบ กดลูกศรเพื่อเรียงลำดับในกลุ่ม</p></div><a class="btn" href="#/app">เพิ่มระบบ</a></div>${l.length ? '<div class="box all" id="list"></div>' : '<p class="mut">ยังไม่มีระบบ เริ่มจาก 5 ระบบที่ตกลงกันไว้ แล้วใส่ลิงก์ทีหลังได้</p><p class="err" id="err" role="alert"></p><button class="btn" id="seed">เพิ่ม 5 ระบบเริ่มต้น</button>'}</main>`);
  const list = $("#list"), group = i => l.filter(a => a.group === i);
  const arrow = (a, d, off) => `<button type="button" class="mv" data-id="${esc(a.id)}" data-d="${d}" aria-label="เลื่อน ${esc(a.name)} ${d < 0 ? "ขึ้น" : "ลง"}"${off ? " disabled" : ""}>${d < 0 ? "▲" : "▼"}</button>`;
  const show = () => { list.innerHTML = GROUPS.map(([n, bg, ink], i) => { const g = group(i); return g.length ? `<div class="non" style="background:${bg};color:${ink}">${n}<span>${g.length}</span></div>${g.map((a, k) => `<div class="sys"><a href="#/app/${esc(a.id)}">${icon(a)}<span><b>${esc(a.name)}</b>${!a.show ? "<small>ซ่อนอยู่</small>" : ""}${!safe(a.link) ? '<small class="err">ยังไม่ได้ใส่ลิงก์</small>' : ""}<small>แตะเพื่อแก้ไข</small></span></a>${g.length > 1 ? arrow(a, -1, !k) + arrow(a, 1, k === g.length - 1) : ""}</div>`).join("")}` : ""; }).join(""); };
  if (list) {
    show(); let busy = false;
    list.onclick = async e => {
      const b = e.target.closest(".mv"); if (!b || busy) return;
      const d = +b.dataset.d, a = l.find(x => x.id === b.dataset.id), g = group(a.group), k = g.indexOf(a), other = g[k + d]; if (!other) return;
      g[k] = other; g[k + d] = a;
      const all = GROUPS.flatMap((_, i) => i === a.group ? g : group(i)), change = all.map((x, i) => [x.id, i + 1]).filter(([id, n]) => l.find(x => x.id === id).order !== n);
      busy = true; const ok = await act(b, () => api.orderApps(change)); busy = false;
      if (!ok) return;
      l = all.map((x, i) => ({ ...x, order: i + 1 })); cache.apps = l;
      if (!live()) return;
      show(); const mv = [...list.querySelectorAll(".mv")].filter(x => x.dataset.id === a.id); (mv.find(x => +x.dataset.d === d && !x.disabled) || mv.find(x => !x.disabled)).focus({ preventScroll: true });
    };
  }
  if ($("#seed")) $("#seed").onclick = async e => { if (await act(e.currentTarget, () => api.saveApps(START))) { cache.apps = null; if (live()) route(); } };
}
async function appForm(live, id) {
  let a = { name: "", link: "", group: 0, icon: "🏫", color: "b", pc: false, show: true, order: 0 }; const T = id ? "แก้ไขระบบ" : "เพิ่มระบบ";
  if (id || !cache.apps) { wait(T, "#/apps"); let l; try { l = await getApps(); } catch (e) { if (live()) broken(T, "#/apps", "", e); return; } if (!live()) return; if (id) { a = l.find(x => x.id === id); if (!a) return go("#/apps"); } }
  if (!id) a.order = Math.max(0, ...cache.apps.map(x => x.order || 0)) + 1;
  const icons = ICONS.includes(a.icon) ? ICONS : [a.icon, ...ICONS];
  const pick = (n, l, v, cls) => `<div class="picks" role="radiogroup">${l.map(([k, t]) => `<label title="${esc(t)}"><input type="radio" name="${n}" value="${esc(k)}" aria-label="${esc(t)}"${k === v ? " checked" : ""}><span class="${cls ? "t-" + k : ""}">${cls ? "" : esc(k)}</span></label>`).join("")}</div>`;
  paint(top(T, "#/apps") + `<main><div id="demo" class="demo"></div><label>ชื่อใต้ไอคอน<input id="name" maxlength="30" autocomplete="off" value="${esc(a.name)}"></label><label>ลิงก์<input id="link" type="url" inputmode="url" maxlength="1000" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="วางลิงก์ที่ขึ้นต้นด้วย https://" value="${esc(a.link)}"></label><label>กลุ่มงาน${sel("group", GROUPS.map((g, i) => [i, g[0]]), a.group)}</label><div class="fld">รูปไอคอน${pick("icon", icons.map(i => [i, i]), a.icon)}</div><div class="fld">สี${pick("color", COLORS, a.color, 1)}</div>${toggle("pc", "ป้าย “เหมาะกับคอม”", "แสดงใต้ไอคอน", a.pc)}${toggle("show", "แสดงบนหน้าหลัก", "ปิดเพื่อซ่อนชั่วคราวโดยไม่ต้องลบ", a.show)}<p class="err" id="err" role="alert"></p><button class="btn" id="save">บันทึก</button>${id ? '<button class="btn del" id="drop">ลบระบบนี้</button><p class="mut mid">ลบเฉพาะไอคอนใน DW Connect ข้อมูลในระบบเดิมยังอยู่</p>' : ""}</main>`);
  const read = () => ({ name: val("name"), link: val("link"), group: +val("group"), icon: $("[name=icon]:checked").value, color: $("[name=color]:checked").value, pc: $("#pc").checked, show: $("#show").checked, order: a.order || 0 });
  const demo = () => { const v = read(), u = safe(v.link); $("#demo").innerHTML = `<div class="ap">${icon(v, u && !inside(u))}<b>${esc(v.name || "ชื่อระบบ")}</b>${v.pc ? "<em>เหมาะกับคอม</em>" : ""}</div>`; };
  $("main").oninput = demo; demo();
  $("#save").onclick = async e => { const b = e.currentTarget, v = read(), err = $("#err"); err.textContent = !v.name ? "กรอกชื่อใต้ไอคอน" : v.link && !safe(v.link) ? "ลิงก์ต้องขึ้นต้นด้วย https:// และไม่มีเว้นวรรค" : ""; if (err.textContent) return; if (await act(b, () => api.saveApp(id, v))) { cache.apps = null; if (live()) go("#/apps"); } };
  if ($("#drop")) $("#drop").onclick = async e => { const b = e.currentTarget; if (await ask(`<h2>ลบ ${esc(a.name)}?</h2><p>ลบเฉพาะไอคอน ข้อมูลในระบบเดิมยังอยู่</p>`, [["ลบ", "del"], ["ยกเลิก", "sec"]]) === 0 && await act(b, () => api.dropApp(id))) { cache.apps = null; if (live()) go("#/apps"); } };
}

/* ---------- เข้าสู่ระบบ ---------- */
const card = html => paint(`<main class="gate"><div class="login"><img src="logo.png" alt="ตราโรงเรียนดงสว่างวิทยา">${html}</div></main>`);
function gate() {
  if (state === "load") return card('<h1>DW Connect</h1><p class="mut" role="status">กำลังเปิด…</p>');
  if (state === "fail") { card(`<h1>DW Connect</h1><p class="err">${problem}</p><button class="btn" id="again">ลองใหม่</button>`); $("#again").onclick = () => user ? enter(user) : start(); return; }
  if (state === "none") {
    card(`<h1 class="s">อีเมลนี้ยังไม่มีในรายชื่อ</h1><p>คุณเข้าด้วย<br><b>${esc(user.email)}</b></p><p class="mut">ถ้ามีหลายอีเมล ลองเข้าด้วยอีเมลที่แจ้งโรงเรียนไว้ หรือติดต่อผู้ดูแลระบบให้เพิ่มชื่อ</p><button class="btn" id="other">ใช้อีเมลอื่น</button><button class="btn sec" id="again">ลองใหม่</button>`);
    $("#other").onclick = () => api.leave(); $("#again").onclick = () => enter(user); return;
  }
  const ua = navigator.userAgent, line = /\bLine\//i.test(ua), inApp = line || /FBAN|FBAV|Instagram|MessengerLite/i.test(ua);
  card(`<h1>DW Connect</h1><p>รวมระบบงานของโรงเรียน<br>ดงสว่างวิทยา</p>${inApp ? `<p>หน้านี้เปิดอยู่ในแอปอื่น Google จึงไม่ให้เข้าสู่ระบบ</p>${line ? `<a class="btn" href="${esc(location.origin + location.pathname)}?openExternalBrowser=1">เปิดในเบราว์เซอร์</a>` : "<p>ให้เปิดลิงก์นี้ใน Safari หรือ Chrome</p>"}` : '<button class="btn" id="in">เข้าสู่ระบบด้วย Google</button><p class="mut">สำหรับครูและบุคลากรที่มีชื่อในระบบ</p>'}<p class="err" id="err" role="alert"></p>`);
  if ($("#in")) $("#in").onclick = async e => {
    const b = e.currentTarget, err = $("#err"); b.disabled = true; err.textContent = "";
    try { await api.signIn(); } catch (x) { const c = x && x.code || ""; console.warn(c); err.textContent = /popup-closed|cancelled/.test(c) ? "" : /popup-blocked/.test(c) ? "เบราว์เซอร์ปิดกั้นหน้าต่าง Google ให้อนุญาตป๊อปอัปแล้วกดอีกครั้ง" : /network/.test(c) ? "ไม่มีอินเทอร์เน็ต" : /user-disabled/.test(c) ? "บัญชีนี้ถูกปิดการใช้งาน" : "เข้าสู่ระบบไม่ได้ ลองใหม่อีกครั้ง"; }
    b.disabled = false;
  };
}
async function enter(u) {
  user = u; me = null; asks = 0; cache = { apps: null, posts: null };
  if (!u) { state = "out"; return route(); }
  state = "load"; route();
  try { const p = await within(api.person(u.email)); if (user !== u) return; me = p; state = p ? "in" : "none"; checkAsks(); }
  catch (e) { if (user !== u) return; console.warn(e); state = "fail"; problem = "อ่านข้อมูลบัญชีไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่"; }
  route();
}
let listening = false;
async function start() {
  state = "load"; route();
  try { api = window.CONNECT_API || await within(import("./firebase.js?v=3")); if (!listening) { listening = true; api.onUser(enter); } }
  catch (e) { console.warn(e); state = "fail"; problem = "เชื่อมต่อระบบไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่"; route(); }
}

const ADMIN = { people, person: personForm, posts, post: postForm, apps, app: appForm, requests };
function route() {
  const n = ++turn, live = () => n === turn; document.querySelectorAll("dialog").forEach(d => d.close());
  if (state !== "in") return gate();
  const [, page = "", id = ""] = location.hash.split("/"); let key = ""; try { key = decodeURIComponent(id); } catch { }
  if (ADMIN[page]) return me.admin ? ADMIN[page](live, key) : go("#/");
  if (page === "news") return news(live);
  if (page === "me") return account();
  if (page === "request") return request(live);
  return home(live);
}
addEventListener("hashchange", route);
addEventListener("scroll", () => document.documentElement.classList.toggle("down", scrollY > 40), { passive: true }); // เลื่อนลงแล้วให้แถบบนสุดทึบ
let away = 0; // กลับมาเปิดหลังพักไว้เกิน 5 นาที ให้โหลดประกาศและลิงก์ใหม่
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { away = Date.now(); return; }
  if (state === "in" && away && Date.now() - away > 3e5 && /^#?\/?$|^#\/news/.test(location.hash) && !document.querySelector("dialog")) { cache = { apps: null, posts: null }; checkAsks(); route(); }
});
$app.addEventListener("click", async e => {
  const x = e.target.closest("[data-nolink]"); if (x) return noLink(x.dataset.nolink);
  if (!e.target.closest("[data-check]")) return;
  const a = (cache.apps || []).find(z => z.id === CHECK && z.show), u = a && safe(a.link);
  if (u) return void open(u, "_blank", "noopener,noreferrer");
  if (cache.apps) return noLink("เช็คชื่อ");
  try { await getApps(); } catch (err) { return tell(`<p>${why(err)}</p>`); }
  const b = cache.apps.find(z => z.id === CHECK && z.show), v = b && safe(b.link);
  if (v) location.href = v; else noLink("เช็คชื่อ"); // เปิดแท็บใหม่หลังรอโหลดจะถูกเบราว์เซอร์กั้น
});
start();
