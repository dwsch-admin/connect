/* DW Connect: หน้ารวมระบบของโรงเรียนดงสว่างวิทยา */
const VERSION = "2026.12.25";
const GROUPS = [["กลุ่มบริหารวิชาการ", "#dceafd", "#1f449c"], ["กลุ่มบริหารงบประมาณ", "#dcf9e4", "#1c6238"], ["กลุ่มบริหารงานบุคคล", "#ece7fe", "#5a26a8"], ["กลุ่มบริหารกิจการนักเรียน", "#fce5ef", "#98174f"], ["กลุ่มบริหารทั่วไป", "#ffecd4", "#95380f"]];
const ROLES = ["ผอ.", "รองผอ.", "ครู", "ครูผู้ช่วย", "ครูอัตราจ้าง", "บุคลากร"];
const COLORS = [["b", "ฟ้า"], ["p", "ชมพู"], ["g", "เขียว"], ["o", "ส้ม"], ["v", "ม่วง"]];
/* รูปไอคอน Fluent Emoji ของ Microsoft (สัญญาอนุญาตอยู่ใน icons/LICENSE.txt) ฐานข้อมูลเก็บเป็นอิโมจิ แล้วแสดงเป็นรูปตามตารางนี้ */
const ART = { "📝": "memo", "📂": "folder", "🗓️": "planner", "📅": "calendar", "🎒": "backpack", "📒": "ledger", "📚": "books", "📖": "book", "✅": "check", "🎓": "cap", "🏫": "school", "🧳": "luggage", "💼": "briefcase", "✒️": "pen", "📋": "clipboard", "🎯": "target", "🔍": "search", "📊": "chart", "🏆": "trophy", "🔬": "microscope", "💻": "laptop", "📱": "phone", "🖨️": "printer", "📷": "camera", "🔗": "link", "💬": "chat", "📨": "envelope", "📣": "megaphone", "🔔": "bell", "🛒": "cart", "💰": "money", "🏷️": "label", "🚗": "car", "🚌": "bus", "🏠": "house", "🍱": "food", "🩺": "health", "⚽": "ball", "🌱": "seedling", "💡": "bulb", "⭐": "star", "🛡️": "shield", "🔧": "wrench", "🛠️": "tools", "🧩": "puzzle", "🪪": "idcard", "🧑‍🏫": "teacher", "👋": "wave" };
const ICONS = Object.keys(ART).filter(k => !["🪪", "🧑‍🏫", "👋"].includes(k));
const ARTDIR = new URL("icons/", import.meta.url).href;
const pic = (e, c) => Object.prototype.hasOwnProperty.call(ART, e) ? `<img src="${ARTDIR}${ART[e]}.png" alt="${c ? "" : e}"${c ? ` class="${c}"` : ""}>` : String(e ?? "").replace(/[&<>"]/g, "");
const CHECK = "attend"; // รหัสของระบบที่แท็บเช็คชื่อเปิด
const EMBED = ["adoc"]; // รหัสของระบบที่เปิดซ้อนในแอป เลี่ยงปัญหา Google หลายบัญชีบนมือถือ
const LINK = "https://dwsch-admin.github.io/connect/";
const DESK = matchMedia("(hover:hover) and (pointer:fine)").matches; // คอม: A-Doc เปิดแท็บใหม่เต็มจอ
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
// ลิงก์ในข้อความกดได้ เฉพาะ https
const links = s => String(s ?? "").split(/(https:\/\/[!#-;=?-~]+)/).map((x, i) => { if (!(i % 2)) return esc(x); const u = x.replace(/[.,;:!?')\]]+$/, ""); return `<a class="lk" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u)}</a>` + esc(x.slice(u.length)); }).join("");
const why = e => /permission-denied|unauthenticated/.test(e && e.code || "") ? "บัญชีนี้ไม่มีสิทธิ์ทำรายการนี้" : "ทำรายการไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่";
const go = h => { if (location.hash === h) route(); else location.hash = h; };
const byOrder = l => [...l].sort((a, b) => (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name, "th"));

/* ---------- ชิ้นส่วนหน้าจอ ---------- */
const bar = on => `<nav class="tabs" aria-label="เมนูหลัก">${[["#/", "🏠", "หน้าหลัก"], ["check", "✅", "เช็คชื่อ"], ["#/news", "📣", "ประกาศ"], ["#/me", "🪪", "บัญชี"]].map(([h, i, t]) => h === "check" ? `<button type="button" data-check><i aria-hidden="true">${pic(i)}</i>${t}</button>` : `<a href="${h}"${h === on ? ' class="on" aria-current="page"' : ""}><i aria-hidden="true">${pic(i)}</i>${t}</a>`).join("")}</nav>`;
const top = (t, back) => `<header class="top"><img src="logo.png" alt=""><h1>${t}<small>โรงเรียนดงสว่างวิทยา</small></h1>${back ? `<a class="back" href="${back}">กลับ</a>` : ""}</header>`;
let lastHash = null; // เปลี่ยนหน้าเท่านั้นจึงค่อย ๆ ปรากฏ
const paint = (html, tab) => { $app.innerHTML = html + (tab ? bar(tab) : ""); if (state === "in" && lastHash !== location.hash) { lastHash = location.hash; $("main")?.classList.add("in"); } showBadges(); scrollTo(0, 0); };
/* ค่าที่ครูแต่ละคนตั้งไว้ในเครื่องนี้ */
const load = (k, d) => { try { return JSON.parse(localStorage.getItem("dwc-" + k)) ?? d; } catch { return d; } };
const keep = (k, v) => { try { localStorage.setItem("dwc-" + k, JSON.stringify(v)); } catch { } };
const SIZES = [[1, "ปกติ"], [1.15, "ใหญ่"], [1.3, "ใหญ่มาก"]];
const setSize = () => { const z = load("size", 1); document.documentElement.style.setProperty("--z", SIZES.some(s => s[0] === z) ? z : 1); };
setSize();
const THEMES = [["light", "สว่าง"], ["dark", "มืด"], ["auto", "ตามเครื่อง"]], night = matchMedia("(prefers-color-scheme:dark)");
const setTheme = () => { const v = load("theme", "light"); document.documentElement.classList.toggle("dark", v === "dark" || v === "auto" && night.matches); };
setTheme(); night.addEventListener?.("change", setTheme);
/* แถบบอกเมื่อเน็ตหลุด */
const net = Object.assign(document.createElement("div"), { id: "net", hidden: true }); net.setAttribute("role", "status"); document.body.append(net);
const setNet = () => { net.hidden = navigator.onLine; net.textContent = navigator.onLine ? "" : "ไม่มีอินเทอร์เน็ต"; };
setNet(); addEventListener("online", setNet); addEventListener("offline", setNet);
/* ประกาศที่ยังไม่หมดอายุ เรื่องปักหมุดอยู่บน วันที่ใช้เวลาไทย */
const thai = ms => new Date(ms + 7 * 36e5), today = () => thai(Date.now()).toISOString().slice(0, 10);
const ended = p => !!p.end && p.end < today();
const current = l => (l || []).filter(p => !ended(p)).sort((a, b) => !!b.pin - !!a.pin || b.at - a.at);
const dateText = d => new Date(d + "T12:00:00+07:00").toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });
const stamp = ms => new Date(ms).toLocaleString("th-TH", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" }) + " น.";
/* ตัวเลขสีแดง: ประกาศที่ยังไม่อ่าน เรื่องที่รอแอดมิน และเรื่องของฉันที่มีคำตอบใหม่ */
let waiting = 0, replies = 0;
const seenKey = () => "dwc-news-" + user.email;
const lastSeen = () => { try { return +localStorage.getItem(seenKey()) || Date.now() - 3 * 864e5; } catch { return Date.now(); } };
function sawNews() { try { localStorage.setItem(seenKey(), Math.max(lastSeen(), ...(cache.posts || []).map(p => p.at))); } catch { } showBadges(); }
let shownN = {};
function showBadges() {
  if (state !== "in") { shownN = {}; return; }
  const last = lastSeen(), put = (s, n) => {
    const l = $app.querySelectorAll(s); if (!l.length) return;
    l.forEach(x => {
      let b = $(".n", x); if (!n) return b && b.remove();
      if (!b) { x.insertAdjacentHTML("beforeend", '<u class="n"></u>'); b = $(".n", x); }
      b.textContent = n > 99 ? "99+" : n; if (n > (shownN[s] || 0)) b.classList.add("pop");
    });
    shownN[s] = n;
  };
  put('.tabs [href="#/news"] i', current(cache.posts).filter(p => p.at > last).length);
  put('.tabs [href="#/me"] i', waiting + replies); put('.g4 [href="#/requests"] .ic', waiting); put('.menu [href="#/mine"]', replies);
}
function checkBadges() {
  const u = user, set = f => n => { if (user === u) { f(n); showBadges(); } };
  within(api.countReply(u.email)).then(set(n => replies = n)).catch(console.warn);
  if (me.admin) within(api.countWait()).then(set(n => waiting = n)).catch(console.warn);
  getPosts().then(showBadges).catch(console.warn);
}
const wait = (t, back, tab) => paint(top(t, back) + '<main class="sk" role="status" aria-label="กำลังโหลด"><i></i><i></i><i></i></main>', tab);
const broken = (t, back, tab, e) => { console.warn(e); paint(top(t, back) + `<main><p class="err mid">${why(e)}</p><button class="btn" id="again">ลองใหม่</button></main>`, tab); $("#again").onclick = route; };
const face = big => `<span class="ava${big ? " big" : ""}">${user.photo && safe(user.photo) ? `<img src="${esc(user.photo)}" alt="" referrerpolicy="no-referrer">` : esc(bareName(me.name)[0] || "?")}</span>`;
const bareName = n => (n || "").trim().replace(/^(นางสาว|นาง|นาย|น\.ส\.|ว่าที่\s?ร\.?ต\.?(หญิง)?|ดร\.)\s*/, "");
const hello = () => { const h = new Date().getHours(); return "สวัสดีตอน" + (h < 12 ? "เช้า" : h < 16 ? "บ่าย" : "เย็น"); };
const when = ms => { const day = t => new Date(t).setHours(0, 0, 0, 0), n = Math.round((day(Date.now()) - day(ms)) / 864e5); return n <= 0 ? "วันนี้" : n === 1 ? "เมื่อวาน" : n < 7 ? n + " วันก่อน" : new Date(ms).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" }); };
const fresh = ms => Date.now() - ms < 3 * 864e5;
const icon = (a, badge) => `<i class="ic t-${COLORS.some(c => c[0] === a.color) ? a.color : "b"}" aria-hidden="true">${pic(a.icon)}${badge ? "<u>↗︎</u>" : ""}</i>`;
function tile(a) {
  const u = safe(a.link), here = u && !DESK && EMBED.includes(a.id), out = u && !here && !inside(u), body = `${icon(a, out)}<b>${esc(a.name)}</b>${a.pc ? "<em>เหมาะกับคอม</em>" : ""}`;
  return u ? `<a class="ap" data-use="${esc(a.name)}" href="${here ? "#/open/" + esc(a.id) : esc(u)}"${out ? ' target="_blank" rel="noopener noreferrer"' : ""}>${body}</a>` : `<button type="button" class="ap" data-nolink="${esc(a.name)}">${body}</button>`;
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
let flying = null;
const getPosts = async f => !f && cache.posts || await (flying ||= within(api.posts(30)).then(l => cache.posts = l).finally(() => flying = null));

/* ---------- หน้าของทุกคน ---------- */
async function home(live) {
  if (!cache.apps) wait("DW Connect", "", "#/");
  let apps, posts;
  try { [apps, posts] = await Promise.all([getApps(), getPosts()]); } catch (e) { if (live()) broken("DW Connect", "", "#/", e); return; }
  if (!live()) return;
  const favs = load("fav-" + user.email, []).map(id => apps.find(a => a.id === id && a.show)).filter(Boolean);
  const p = current(posts)[0], teach = /^ครู/.test(me.role), shown = apps.filter(a => a.show);
  paint(`<header class="hero"><div><img src="logo.png" alt=""><h1>DW Connect<small>โรงเรียนดงสว่างวิทยา</small></h1></div><div class="hi">${face()}<b>${hello()} ${teach ? "ครู" : "คุณ"}${esc(bareName(me.name).split(/\s+/)[0])} ${pic("👋", "e")}<span>${esc(me.role)}</span></b></div></header>
<main class="home">${p ? `<a class="box news" href="#/news"><i aria-hidden="true">${pic("📣")}</i><span><b>${p.pin ? "📌 " : ""}${esc(p.title)}</b><span>${esc(p.body)}</span></span></a>` : `<div class="box news"><i aria-hidden="true">${pic("📣")}</i><span><b>ยินดีต้อนรับสู่ DW Connect</b><span>เข้าระบบงานของโรงเรียนได้จากที่นี่ที่เดียว</span></span></div>`}
<input id="find" type="search" placeholder="ค้นหาระบบ" aria-label="ค้นหาระบบ" autocomplete="off" enterkeyhint="search">
<div class="box all" id="found" aria-live="polite" hidden></div>
<div class="box all" id="groups">${favs.length ? `<div><div class="non fav">${pic("⭐", "e")} แอปที่ใช้บ่อย<a href="#/fav">แก้ไข</a></div><div class="g4">${favs.map(tile).join("")}</div></div>` : `<a class="non fav" href="#/fav">${pic("⭐", "e")} เลือกแอปที่ใช้บ่อย<span>เพิ่ม</span></a>`}
${GROUPS.map(([n, bg, ink], i) => { const l = shown.filter(a => a.group === i); return l.length ? `<details open><summary style="background:${bg};color:${ink}">${n}<span>${l.length}</span><s></s></summary><div class="g4">${l.map(tile).join("")}</div></details>` : `<div class="non" style="background:${bg};color:${ink}">${n}<span>เร็ว ๆ นี้</span></div>`; }).join("")}</div>
<div class="box stat" id="stat" hidden></div></main>`, "#/");
  showStats();
  const flat = s => s.toLowerCase().replace(/[\s-]/g, "");
  $("#find").oninput = e => {
    const q = flat(e.target.value), l = q ? shown.filter(a => flat(a.name + "|" + (GROUPS[a.group] || [""])[0]).includes(q)) : [];
    $("#groups").hidden = !!q; $("#found").hidden = !q;
    $("#found").innerHTML = l.length ? `<div class="g4">${l.map(tile).join("")}</div>` : '<p class="mut mid">ไม่พบระบบนี้</p>';
  };
  if (!load("guide-" + user.email, false)) { keep("guide-" + user.email, true); guide(); }
}
/* ---------- สถิติจำนวนครั้ง และการเข้าใช้งาน ---------- */
const dayKey = ms => { const d = thai(ms); return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`; };
let days = null; // จำนวนครั้งของแต่ละวัน
async function loadStats() {
  const now = Date.now(), y = thai(now).getUTCFullYear(), mon = now - (thai(now).getUTCDay() + 6) % 7 * 864e5, y0 = thai(mon).getUTCFullYear();
  days = Object.assign({}, ...await within(Promise.all([...new Set([y0, y])].map(x => api.stats(String(x)))))); showStats();
}
function showStats() {
  const box = $("#stat"); if (!box || !days) return;
  const now = Date.now(), wd = (thai(now).getUTCDay() + 6) % 7, k = dayKey(now), [y, m] = k.split("-"), sum = f => Object.entries(days).reduce((n, [d, c]) => n + (f(d) ? c : 0), 0);
  const week = Array.from({ length: wd + 1 }, (_, i) => dayKey(now - i * 864e5));
  box.innerHTML = `<b>จำนวนการเข้าใช้งาน (ครั้ง)</b><div>${[["วันนี้", days[k] || 0], ["สัปดาห์นี้", sum(d => week.includes(d))], ["เดือนนี้", sum(d => d.startsWith(`${y}-${m}-`))], ["ปีนี้", sum(d => d.startsWith(y + "-"))]].map(([t, n]) => `<span><strong>${n.toLocaleString("th-TH")}</strong>${t}</span>`).join("")}</div>`;
  box.hidden = false;
}
const VISIT = 18e5, MINE = 30; // หายไปเกิน 30 นาทีจึงนับเป็นครั้งใหม่ และเก็บคนละ 30 รายการล่าสุด
const alive = () => { if (state === "in") keep("on-" + user.email, Date.now()); };
let sending = null;
function use(app) { // จดไว้ในเครื่องก่อน แล้วค่อยส่ง เผื่อหน้าถูกเปลี่ยนก่อนส่งเสร็จ
  const k = "log-" + user.email; keep(k, [...load(k, []), { a: app, t: Date.now() }].slice(-MINE)); sendUse();
}
function sendUse() {
  if (sending || state !== "in") return;
  const u = user.email, name = me.name, k = "log-" + u, l = load(k, []); if (!l.length) return;
  const id = x => x.t + "|" + x.a; let ok = false;
  sending = within(api.myVisits(u)).then(old => { const all = [...old, ...l]; return within(api.saveVisits(u, name, all.filter((x, i) => all.findIndex(z => id(z) === id(x)) === i).slice(-MINE))); })
    .then(() => { ok = true; const sent = l.map(id); keep(k, load(k, []).filter(x => !sent.includes(id(x)))); }).catch(console.warn).finally(() => { sending = null; if (ok) sendUse(); });
}
function visit() { // เรียกเมื่อเข้าแอปหรือกลับมาที่แอป
  if (state !== "in") return;
  const fresh = Date.now() - load("on-" + user.email, 0) > VISIT; alive();
  if (!fresh) { sendUse(); if (!days) loadStats().catch(console.warn); return; }
  use(""); const k = dayKey(Date.now());
  within(api.tick(k.split("-")[0], k)).catch(console.warn).then(loadStats).catch(console.warn);
}
/* คำแนะนำครั้งแรก 3 หน้า */
const PIN = "<p><b>iPhone</b><br>เปิดด้วย Safari กดปุ่มแชร์ แล้วเลือก “เพิ่มไปยังหน้าจอโฮม”</p><p><b>Android</b><br>เปิดด้วย Chrome กดจุดสามจุดมุมขวาบน แล้วเลือก “เพิ่มลงในหน้าจอหลัก”</p>";
async function guide() {
  const G = [["🏠", "ทุกระบบอยู่ที่นี่", `<p>แตะไอคอนเพื่อเปิดระบบ<br>หาไม่เจอให้พิมพ์ในช่องค้นหา<br>ระบบที่ใช้ทุกวัน เลือกไว้บนสุดได้ที่ ${pic("⭐", "e")}</p>`], ["🔔", "ดูตัวเลขสีแดง", `<p>ที่แท็บประกาศ คือมีประกาศใหม่<br>ที่แท็บบัญชี คือมีคำตอบเรื่องที่แจ้ง</p><p>พบปัญหาให้กด ${pic("🛠️", "e")} แจ้งปัญหาการใช้งาน</p>`], ["📱", "เพิ่มไอคอนไว้หน้าจอมือถือ", PIN]];
  for (let i = 0; i < G.length; i++) {
    const end = i === G.length - 1, [ic, h, b] = G[i];
    if (await ask(`<p class="ico">${pic(ic)}</p><h2>${h}</h2>${b}<p class="dots" aria-label="หน้า ${i + 1} จาก ${G.length}">${G.map((_, k) => `<i${k === i ? ' class="on"' : ""}></i>`).join("")}</p>`, end ? [["เริ่มใช้งาน"]] : [["ถัดไป"], ["ข้าม", "sec"]]) !== 0) return;
  }
}
const MAXFAV = 8;
async function favPage(live) {
  const T = "แอปที่ใช้บ่อย", k = "fav-" + user.email; if (!cache.apps) wait(T, "#/");
  let l; try { l = (await getApps()).filter(a => a.show); } catch (e) { if (live()) broken(T, "#/", "", e); return; }
  if (!live()) return;
  let f = load(k, []).filter(id => l.some(a => a.id === id));
  paint(top(T, "#/") + `<main><p class="mut">เลือกได้ไม่เกิน ${MAXFAV} แอป เรียงตามลำดับที่เลือก</p><p class="err" id="err" role="alert"></p>${l.map(a => `<label class="box tog">${icon(a)}<span><b>${esc(a.name)}</b><small>${(GROUPS[a.group] || [""])[0]}</small></span><input type="checkbox" value="${esc(a.id)}"${f.includes(a.id) ? " checked" : ""}></label>`).join("") || '<p class="mut mid">ยังไม่มีระบบ</p>'}<a class="btn" href="#/">เสร็จแล้ว</a></main>`);
  $app.querySelectorAll("main input").forEach(x => x.onchange = () => {
    const full = x.checked && f.length >= MAXFAV; $("#err").textContent = full ? `เลือกครบ ${MAXFAV} แอปแล้ว เอาแอปอื่นออกก่อน` : "";
    if (full) { x.checked = false; $("#err").scrollIntoView({ block: "center" }); return; }
    f = f.filter(id => id !== x.value); if (x.checked) f.push(x.value); keep(k, f);
  });
}
async function openApp(live, id) {
  if (!EMBED.includes(id)) return go("#/");
  if (!cache.apps) wait("กำลังเปิด", "#/");
  let l; try { l = await getApps(); } catch (e) { if (live()) broken("เปิดระบบ", "#/", "", e); return; }
  if (!live()) return;
  const a = l.find(x => x.id === id && x.show), u = a && safe(a.link); if (!u) return go("#/");
  paint(`<header class="top"><img src="logo.png" alt=""><h1>${esc(a.name)}</h1><a class="back" href="${esc(u)}" target="_blank" rel="noopener noreferrer">เบราว์เซอร์ ↗︎</a><a class="back" href="#/">กลับ</a></header><main class="frame"><p class="mut mid">กำลังเปิด…<br>ถ้าไม่ขึ้น ให้กด “เบราว์เซอร์ ↗︎” ด้านบน</p><iframe src="${esc(u)}" title="${esc(a.name)}" allow="camera; clipboard-write; fullscreen" allowfullscreen></iframe></main>`);
  $("iframe").onload = () => $(".frame p")?.remove();
}
async function news(live) {
  wait("ประกาศ", "", "#/news");
  let l; try { l = await getPosts(true); } catch (e) { if (live()) broken("ประกาศ", "", "#/news", e); return; }
  l = current(l); let done = [], known = true;
  if (l.some(p => p.ack)) try { done = await within(api.myAcks(user.email)); } catch (e) { console.warn(e); known = false; }
  if (!live()) return;
  const ok = '<em class="s-done">✓ รับทราบแล้ว</em>';
  paint(top("ประกาศ") + `<main>${l.length ? l.map(p => `<article class="box post"><small>${when(p.at)}${p.pin ? "<em>📌 ปักหมุด</em>" : ""}${fresh(p.at) ? "<em>ใหม่</em>" : ""}</small><h2>${esc(p.title)}</h2>${p.body ? `<p>${links(p.body)}</p>` : ""}${p.ack && known ? `<div class="ack">${done.includes(p.id) ? ok : `<button type="button" class="btn" data-ack="${esc(p.id)}">รับทราบ</button>`}</div>` : ""}${p.ack && me.admin ? `<a class="btn sec" href="#/acks/${esc(p.id)}">ดูว่าใครรับทราบแล้ว</a>` : ""}</article>`).join("") : '<p class="mut mid">ยังไม่มีประกาศ</p>'}</main>`, "#/news");
  sawNews();
  $app.querySelectorAll("[data-ack]").forEach(b => b.onclick = async () => { const d = b.parentNode; if (await act(b, () => api.ack(b.dataset.ack, user.email))) d.innerHTML = ok; });
}
function account() {
  paint(top("บัญชี") + `<main class="fill"><div class="box who">${face(1)}<span><b>${esc(me.name)}</b><small>${esc(user.email)}</small><em>${esc(me.role)}</em>${me.admin ? "<em>แอดมิน</em>" : ""}</span></div>
${me.admin ? `<div class="box all"><div class="non" style="background:#e3e7ee;color:#36425a">สำหรับผู้ดูแล</div><div class="g4">${[["#/people", "🧑‍🏫", "รายชื่อผู้ใช้", "o"], ["#/posts", "📣", "ประกาศ", "v"], ["#/apps", "🧩", "จัดการระบบ", "g"], ["#/requests", "🔔", "การแจ้งเตือน", "p"], ["#/log", "📋", "Log", "b"], ["#/backup", "💼", "สำรองข้อมูล", "o"]].map(([h, i, n, c]) => `<a class="ap" href="${h}">${icon({ icon: i, color: c })}<b>${n}</b></a>`).join("")}</div></div>` : ""}
<div class="box menu"><a href="#/request/me"><i aria-hidden="true">${pic("🛠️")}</i>แจ้งปัญหาการใช้งาน</a><a href="#/mine"><i aria-hidden="true">${pic("📨")}</i>เรื่องที่ฉันแจ้ง</a><button type="button" id="how"><i aria-hidden="true">${pic("📖")}</i>แนะนำการใช้งาน</button><button type="button" id="pin"><i aria-hidden="true">${pic("📱")}</i>วิธีเพิ่มไอคอนไว้หน้าจอมือถือ</button><button type="button" id="pc"><i aria-hidden="true">${pic("💻")}</i>ใช้งานบนคอม</button></div>
<div class="box size" role="group" aria-label="ขนาดตัวอักษร"><b>ขนาดตัวอักษร</b><div>${SIZES.map(([z, n]) => `<button type="button" class="btn sec" data-z="${z}" aria-pressed="${load("size", 1) === z}">${n}</button>`).join("")}</div></div>
<div class="box size" role="group" aria-label="โหมดสี"><b>โหมดสี</b><div>${THEMES.map(([k, n]) => `<button type="button" class="btn sec" data-th="${k}" aria-pressed="${load("theme", "light") === k}">${n}</button>`).join("")}</div></div>
<button class="btn sec" id="bye">ออกจากระบบ</button>
<p class="by">version ${VERSION}</p></main>`, "#/me");
  checkBadges();
  $("#pin").onclick = () => tell("<h2>เพิ่มไอคอนไว้หน้าจอมือถือ</h2>" + PIN);
  $("#how").onclick = guide;
  $app.querySelectorAll("[data-z]").forEach(b => b.onclick = () => { keep("size", +b.dataset.z); setSize(); $app.querySelectorAll("[data-z]").forEach(x => x.setAttribute("aria-pressed", x === b)); });
  $app.querySelectorAll("[data-th]").forEach(b => b.onclick = () => { keep("theme", b.dataset.th); setTheme(); $app.querySelectorAll("[data-th]").forEach(x => x.setAttribute("aria-pressed", x === b)); });
  $("#pc").onclick = async () => {
    if (await ask(`<p class="ico">${pic("💻")}</p><h2>ใช้งานบนคอม</h2><p>เปิด Chrome บนคอม แล้วพิมพ์</p><p><b>${LINK.slice(8, -1)}</b></p><p class="mut">เข้าด้วยอีเมล Google เดิม กด Ctrl+D เพื่อบันทึกลิงก์ไว้ในคอม</p>`, [["คัดลอกลิงก์"], ["ปิด", "sec"]]) !== 0) return;
    let ok = false; try { await navigator.clipboard.writeText(LINK); ok = true; } catch (e) { console.warn(e); }
    tell(ok ? "<h2>คัดลอกแล้ว</h2><p>วางในไลน์ส่งให้ตัวเอง แล้วเปิดบนคอมได้เลย</p>" : `<p>คัดลอกไม่ได้ ให้พิมพ์ลิงก์นี้บนคอม</p><p><b>${LINK.slice(8, -1)}</b></p>`);
  };
  $("#bye").onclick = async b => { if (await ask("<h2>ออกจากระบบ?</h2><p>ระบบตรวจข้อสอบในเครื่องนี้จะออกจากระบบด้วย</p>", [["ออกจากระบบ", "del"], ["ยกเลิก", "sec"]]) === 0) { try { await within(api.leave()); history.replaceState(null, "", "#/"); } catch (e) { tell(`<p>${why(e)}</p>`); } } };
}

const TOPICS = ["ขอเพิ่มระบบใหม่", "ข้อมูลไม่ถูกต้อง", "ลิงก์เสียหรือเปิดผิดหน้า", "อื่น ๆ"];
const STATES = { wait: "รอดำเนินการ", doing: "กำลังดำเนินการ", back: "ส่งคืนคำขอ", done: "ดำเนินการแล้ว" };
const pill = s => STATES[s] ? `<em class="s-${s}">${STATES[s]}</em>` : "";
const clock = ms => when(ms) + " " + new Date(ms).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }) + " น.";
const talk = r => (r.log || []).map(m => `<div class="msg${m.m ? " me" : ""}"><small><b>${esc(m.n)}</b>${m.m ? " (ผู้แจ้ง)" : ""} · ${clock(m.at)}</small>${pill(m.s)}${m.t ? `<p>${esc(m.t)}</p>` : ""}</div>`).join("");
const about = r => `<h2>${esc(r.title)}</h2>${r.app ? `<small>ระบบ: ${esc(r.app)}</small>` : ""}${r.body ? `<p>${esc(r.body)}</p>` : ""}`;

async function request(live, back, old) {
  const T = old ? "แก้ไขแล้วส่งใหม่" : "แจ้งปัญหาการใช้งาน";
  if (!cache.apps) { wait(T, back); try { await getApps(); } catch (e) { console.warn(e); } if (!live()) return; }
  const names = (cache.apps || []).filter(a => a.show && a.id !== "request").map(a => a.name), v0 = old || { title: "", app: "", body: "" };
  if (v0.app && !names.includes(v0.app)) names.push(v0.app);
  paint(top(T, back) + `<main>${old ? talk(old) : ""}<label>หัวข้อ${sel("title", [["", "เลือกหัวข้อ"], ...TOPICS.map(x => [x, x])], v0.title)}</label><label id="which">เกี่ยวกับระบบไหน (ไม่บังคับ)${sel("app-name", [["", "ไม่ระบุ"], ...names.map(x => [x, x])], v0.app || "")}</label><label>รายละเอียด<textarea id="body" rows="5" maxlength="1000">${esc(v0.body)}</textarea></label><p class="mut">ผู้ดูแลจะเห็นชื่อผู้ส่ง ครูคนอื่นไม่เห็นเรื่องนี้</p><p class="err" id="err" role="alert"></p><button class="btn" id="save">ส่ง</button></main>`);
  const HINT = { [TOPICS[0]]: "อยากได้ระบบอะไร ใช้ทำอะไร ถ้ามีลิงก์อยู่แล้วใส่มาได้เลย", [TOPICS[1]]: "ข้อมูลไหนผิด และที่ถูกคืออะไร", [TOPICS[2]]: "กดแล้วเกิดอะไรขึ้น" };
  const fit = () => { const x = $("#title").value; $("#which").hidden = x === TOPICS[0]; $("#body").placeholder = HINT[x] || "เขียนรายละเอียดที่อยากบอกผู้ดูแล"; };
  $("#title").onchange = fit; fit();
  $("#save").onclick = async e => {
    const b = e.currentTarget, v = { title: val("title"), app: val("title") === TOPICS[0] ? "" : $("#app-name").value, body: val("body") };
    $("#err").textContent = !v.title ? "เลือกหัวข้อ" : !v.body ? "กรอกรายละเอียด" : ""; if ($("#err").textContent) return;
    if (await act(b, () => old ? api.resend(old.id, v) : api.sendRequest({ ...v, name: me.name, role: me.role, mail: user.email })) && live()) { await tell(`<p class="ico">${pic("✅")}</p><h2>ส่งแล้ว</h2><p>ดูสถานะและคำตอบได้ที่ บัญชี แล้วกด เรื่องที่ฉันแจ้ง</p>`); if (live()) go("#/mine"); }
  };
}
async function resend(live, id) {
  wait("แก้ไขแล้วส่งใหม่", "#/mine");
  let r; try { r = await within(api.request(id)); } catch (e) { if (live()) broken("แก้ไขแล้วส่งใหม่", "#/mine", "", e); return; }
  if (!live()) return;
  if (!r || r.mail !== user.email || r.st !== "back") return go("#/mine");
  return request(live, "#/mine", r);
}
async function mine(live) {
  wait("เรื่องที่ฉันแจ้ง", "#/me");
  let l; try { l = await within(api.myRequests(user.email)); } catch (e) { if (live()) broken("เรื่องที่ฉันแจ้ง", "#/me", "", e); return; }
  if (!live()) return;
  l.sort((a, b) => a.seen - b.seen || b.at - a.at);
  paint(top("เรื่องที่ฉันแจ้ง", "#/me") + `<main>${l.map(r => `<article class="box post">${pill(r.st)}${r.seen ? "" : "<em>มีคำตอบใหม่</em>"}${about(r)}<small>ส่งเมื่อ ${clock(r.at)}</small>${talk(r)}${r.st === "back" ? `<a class="btn" href="#/resend/${esc(r.id)}">แก้ไขแล้วส่งใหม่</a>` : ""}<a class="btn sec" href="#/answer/${esc(r.id)}">ส่งข้อความถึงแอดมิน</a></article>`).join("") || '<p class="mut mid">ยังไม่เคยแจ้งเรื่อง</p>'}<a class="btn sec" href="#/request/me">แจ้งเรื่องใหม่</a></main>`);
  const unread = l.filter(r => !r.seen).map(r => r.id), u = user;
  if (unread.length) within(api.sawReplies(unread)).then(() => { if (user === u) { replies = 0; showBadges(); } }).catch(console.warn);
}

async function answer(live, id) {
  const T = "ส่งข้อความถึงแอดมิน"; wait(T, "#/mine");
  let r; try { r = await within(api.request(id)); } catch (e) { if (live()) broken(T, "#/mine", "", e); return; }
  if (!live()) return; if (!r || r.mail !== user.email) return go("#/mine");
  paint(top(T, "#/mine") + `<main><article class="box post">${pill(r.st)}${about(r)}${talk(r)}</article><label>ข้อความ<textarea id="msg" rows="4" maxlength="1000" placeholder="เห็นเฉพาะคุณกับแอดมิน"></textarea></label><p class="err" id="err" role="alert"></p><button type="button" class="btn" id="save">ส่งข้อความ</button></main>`);
  $("#save").onclick = async e => { const b = e.currentTarget, t = val("msg"); if (!t) { $("#err").textContent = "พิมพ์ข้อความก่อน"; return; } if (await act(b, () => api.answer(id, { n: r.name, s: "", t, at: Date.now(), m: true }, r.st !== "wait")) && live()) go("#/mine"); };
}

/* ---------- หน้าผู้ดูแล ---------- */
/* ข้อความสำหรับ Log: ใครทำอะไร และแก้ช่องไหน */
const did = act => ({ name: me.name, act });
const changed = (names, a, b) => { const l = Object.keys(names).filter(k => (a[k] ?? "") !== (b[k] ?? "") && (a[k] || b[k])).map(k => names[k]); return l.length ? " (" + l.join(", ") + ")" : ""; };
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
    if (await act(btn, async () => { if (mail !== id && await api.person(mail)) { dup = true; return; } await api.savePerson(id, mail, v, did(id ? `แก้ไขผู้ใช้ ${name}${changed({ name: "ชื่อ", mail: "อีเมล", role: "ตำแหน่ง", admin: "สิทธิ์แอดมิน" }, { ...p, mail: id }, { ...v, mail })}` : `เพิ่มผู้ใช้ ${name}`)); })) {
      if (dup) { btn.disabled = false; err.textContent = "อีเมลนี้มีอยู่ในรายชื่อแล้ว"; return; }
      if (mine) me = v; if (live()) go("#/people");
    }
  };
  if ($("#drop")) $("#drop").onclick = async e => { const b = e.currentTarget; if (await ask(`<h2>ลบ ${esc(p.name)}?</h2><p>คนนี้จะเข้า DW Connect ไม่ได้</p>`, [["ลบ", "del"], ["ยกเลิก", "sec"]]) === 0 && await act(b, () => api.dropPerson(id, did(`ลบผู้ใช้ ${p.name}`))) && live()) go("#/people"); };
}
async function posts(live) {
  wait("จัดการประกาศ", "#/me");
  let l; try { l = await getPosts(true); } catch (e) { if (live()) broken("จัดการประกาศ", "#/me", "", e); return; }
  if (!live()) return;
  paint(top("จัดการประกาศ", "#/me") + `<main><div class="head"><div><h2>ประกาศทั้งหมด</h2><p class="mut">${l.length} เรื่อง</p></div><a class="btn" href="#/post">เขียนประกาศ</a></div>${l.map(p => `<div class="box post"><small>${when(p.at)}${p.pin ? "<em>📌 ปักหมุด</em>" : ""}${ended(p) ? '<em class="s-wait">หมดอายุแล้ว</em>' : p.end ? `<em>ถึง ${dateText(p.end)}</em>` : ""}</small><h2>${esc(p.title)}</h2>${p.ack ? `<a class="btn sec" href="#/acks/${esc(p.id)}">ดูว่าใครรับทราบแล้ว</a>` : ""}<div class="duo"><a class="btn sec" href="#/post/${esc(p.id)}">แก้ไข</a><button class="btn del" data-drop="${esc(p.id)}">ลบ</button></div></div>`).join("") || '<p class="mut mid">ยังไม่มีประกาศ</p>'}</main>`);
  sawNews();
  $app.querySelectorAll("[data-drop]").forEach(b => b.onclick = async () => { const p = l.find(x => x.id === b.dataset.drop); if (await ask(`<h2>ลบประกาศนี้?</h2><p>${esc(p.title)}</p>`, [["ลบ", "del"], ["ยกเลิก", "sec"]]) === 0 && await act(b, () => api.dropPost(p.id, did(`ลบประกาศ ${p.title}`)))) { cache.posts = null; if (live()) route(); } });
}
async function acks(live, id) {
  const T = "ผู้รับทราบประกาศ", back = "#/news"; wait(T, back);
  let p, l, a; try { [p, l, a] = await Promise.all([getPosts().then(x => x.find(z => z.id === id)), within(api.people()), within(api.acks(id))]); } catch (e) { if (live()) broken(T, back, "", e); return; }
  if (!live()) return; if (!p) return go(back);
  const at = Object.fromEntries(a.map(x => [x.mail, x.at])), yes = l.filter(x => at[x.id]).sort((x, y) => at[x.id] - at[y.id]), no = l.filter(x => !at[x.id]).sort((x, y) => ROLES.indexOf(x.role) - ROLES.indexOf(y.role) || bareName(x.name).localeCompare(bareName(y.name), "th"));
  const row = (x, ok) => `<div class="per"><span><b>${esc(x.name)}</b><small>${esc(x.role)}${ok ? " · " + stamp(at[x.id]) : ""}</small></span><em class="${ok ? "s-done" : "s-wait"}">${ok ? "✓ รับทราบแล้ว" : "ยังไม่รับทราบ"}</em></div>`;
  paint(top(T, back) + `<main><div class="box post"><h2>${esc(p.title)}</h2><p>รับทราบแล้ว ${yes.length} จาก ${l.length} คน</p></div><div class="box rows">${yes.map(x => row(x, 1)).join("")}${no.map(x => row(x, 0)).join("")}</div></main>`);
}
let logTab = 0;
async function logs(live) {
  wait("Log", "#/me"); const use = logTab;
  let l; try { l = await within(use ? api.visits() : api.logs()); } catch (e) { if (live()) broken("Log", "#/me", "", e); return; }
  if (!live()) return;
  if (use) l = l.flatMap(p => (Array.isArray(p.log) ? p.log : []).map(x => ({ name: p.name, act: x.a ? "เปิด " + x.a : "เข้าแอป", at: +x.t || 0 }))).sort((a, b) => b.at - a.at).slice(0, 300);
  paint(top("Log", "#/me") + `<main><div class="duo two">${["แอดมินแก้ไข", "การเข้าใช้งาน"].map((t, i) => `<button type="button" class="btn${i === use ? "" : " sec"}" data-t="${i}" aria-pressed="${i === use}">${t}</button>`).join("")}</div><p class="mut">${use ? "300 รายการล่าสุด เก็บคนละไม่เกิน 30 รายการ" : "30 รายการล่าสุด"}</p>${l.length ? `<div class="box rows">${l.map(x => `<div class="per log"><span><b>${esc(x.act)}</b><small>${esc(x.name)} · ${stamp(x.at)}</small></span></div>`).join("")}</div>` : '<p class="mut mid">ยังไม่มีรายการ</p>'}</main>`);
  $app.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { logTab = +b.dataset.t; route(); });
}
function backup() {
  paint(top("สำรองข้อมูล", "#/me") + `<main><div class="box post"><h2>ดาวน์โหลดข้อมูลเก็บไว้</h2><p>ในไฟล์มีรายชื่อผู้ใช้ ระบบและลิงก์ ประกาศ และเรื่องที่ครูแจ้ง\n\nไม่รวมข้อมูลใน A-Doc ตรวจข้อสอบ และระบบอื่น</p></div><p class="mut">แนะนำเดือนละครั้ง ไฟล์มีอีเมลครู ให้เก็บไว้ในที่ส่วนตัว</p><p class="err" id="err" role="alert"></p><button type="button" class="btn" id="save">สำรองข้อมูลตอนนี้</button></main>`);
  $("#save").onclick = async e => {
    const b = e.currentTarget; let d; if (!await act(b, async () => d = await api.backup(did("สำรองข้อมูล")))) return; b.disabled = false;
    const f = new File([JSON.stringify({ app: "DW Connect", version: VERSION, savedAt: new Date().toISOString(), ...d }, null, 1)], `DW-Connect-${today()}.json`, { type: "application/json" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(f), download: f.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
    tell(`<p class="ico">${pic("✅")}</p><h2>สร้างไฟล์แล้ว</h2><p>ผู้ใช้ ${d.users.length} คน ระบบ ${d.apps.length} รายการ ประกาศ ${d.posts.length} เรื่อง เรื่องที่แจ้ง ${d.requests.length} เรื่อง</p><p class="mut">ดูไฟล์ในโฟลเดอร์ดาวน์โหลดของเครื่อง</p>`);
  };
}
let doneTab = false;
async function requests(live, id) {
  if (id) return requestView(live, id);
  wait("การแจ้งเตือน", "#/me");
  let l; try { l = await within(api.requests()); } catch (e) { if (live()) broken("การแจ้งเตือน", "#/me", "", e); return; }
  if (!live()) return;
  const order = Object.keys(STATES), part = d => l.filter(r => (r.st === "done" && !r.msg) === d);
  l.sort((a, b) => !!b.msg - !!a.msg || order.indexOf(a.st) - order.indexOf(b.st) || b.at - a.at);
  const show = () => {
    paint(top("การแจ้งเตือน", "#/me") + `<main><div class="duo two"><button type="button" class="btn${doneTab ? " sec" : ""}" data-t="0" aria-pressed="${!doneTab}">ยังไม่เสร็จ (${part(false).length})</button><button type="button" class="btn${doneTab ? "" : " sec"}" data-t="1" aria-pressed="${doneTab}">ดำเนินการแล้ว (${part(true).length})</button></div>${part(doneTab).map(r => `<a class="box post" href="#/requests/${esc(r.id)}">${pill(r.st)}${r.re && r.st === "wait" ? "<em>แก้ไขแล้วส่งใหม่</em>" : ""}${r.msg ? "<em>มีข้อความใหม่</em>" : ""}${about(r)}<small>จาก ${esc(r.name)}${r.role ? ` (${esc(r.role)})` : ""} · ${clock(r.at)}</small><small class="more">แตะเพื่อดูและตอบกลับ</small></a>`).join("") || '<p class="mut mid">ไม่มีเรื่องในหมวดนี้</p>'}</main>`);
    $app.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { doneTab = b.dataset.t === "1"; show(); });
  };
  show();
}
async function requestView(live, id) {
  const T = "รายละเอียดเรื่องที่แจ้ง"; wait(T, "#/requests");
  let r; try { r = await within(api.request(id)); } catch (e) { if (live()) broken(T, "#/requests", "", e); return; }
  if (!live()) return; if (!r) return go("#/requests");
  if (r.msg) within(api.sawMsg(id)).then(checkBadges).catch(console.warn);
  const b = (s, c) => `<button type="button" class="btn ${c}" data-s="${s}"${r.st === s ? " disabled" : ""}>${STATES[s]}</button>`;
  paint(top(T, "#/requests") + `<main><article class="box post">${pill(r.st)}${about(r)}<small>จาก ${esc(r.name)}${r.role ? ` (${esc(r.role)})` : ""}<br>${esc(r.mail)}<br>${clock(r.at)}</small>${talk(r)}</article><label>ข้อความถึงผู้แจ้ง<textarea id="msg" rows="3" maxlength="1000" placeholder="เห็นเฉพาะผู้แจ้งกับแอดมิน"></textarea></label><p class="err" id="err" role="alert"></p><button type="button" class="btn sec" data-s="">ส่งข้อความอย่างเดียว</button><div class="fld">เปลี่ยนสถานะ ข้อความที่พิมพ์ไว้จะส่งไปด้วย</div><div class="duo two">${b("doing", "sec")}${b("done", "")}</div>${b("back", "del")}</main>`);
  $app.querySelectorAll("[data-s]").forEach(x => x.onclick = async () => {
    const s = x.dataset.s, t = val("msg"), err = $("#err");
    err.textContent = !s && !t ? "พิมพ์ข้อความก่อน" : s === "back" && !t ? "พิมพ์ข้อความบอกผู้แจ้งว่าต้องแก้อะไร" : ""; if (err.textContent) { $("#msg").focus(); return; }
    if (await act(x, () => api.reply(id, s || r.st, { n: me.name, s, t, at: Date.now() }, r.mail === user.email, did(`ตอบเรื่อง “${r.title}” ของ ${r.name}${s ? ": " + STATES[s] : ""}`))) && live()) { checkBadges(); route(); }
  });
}
async function postForm(live, id) {
  let p = { title: "", body: "", pin: false, ack: true, end: "" }; const T = id ? "แก้ไขประกาศ" : "เขียนประกาศ";
  if (id) { wait(T, "#/posts"); try { p = (await getPosts()).find(x => x.id === id); } catch (e) { if (live()) broken(T, "#/posts", "", e); return; } if (!live()) return; if (!p) return go("#/posts"); }
  paint(top(T, "#/posts") + `<main><label>หัวข้อ<input id="title" maxlength="100" autocomplete="off" value="${esc(p.title)}"></label><label>รายละเอียด<textarea id="body" rows="5" maxlength="2000">${esc(p.body)}</textarea></label><p class="mut">วางลิงก์ที่ขึ้นต้นด้วย https:// ได้ ครูกดเปิดได้เลย</p>${toggle("pin", "ปักหมุด", "อยู่บนสุดและขึ้นที่หน้าหลักก่อนเรื่องอื่น", p.pin)}${toggle("ack", "ให้ครูกดรับทราบ", "แอดมินดูได้ว่าใครรับทราบแล้ว", p.ack)}<label>แสดงถึงวันที่ (ไม่บังคับ)<input id="end" type="date" min="${today()}" value="${esc(p.end || "")}"></label><p class="mut">เลยวันนี้แล้วครูจะไม่เห็นประกาศ เว้นว่างไว้คือแสดงตลอด</p><p class="err" id="err" role="alert"></p><button class="btn" id="save">${id ? "บันทึก" : "ลงประกาศ"}</button></main>`);
  $("#save").onclick = async e => { const b = e.currentTarget, v = { title: val("title"), body: val("body"), pin: $("#pin").checked, ack: $("#ack").checked, end: val("end") }; if (!v.title) { $("#err").textContent = "กรอกหัวข้อ"; return; } if (await act(b, () => api.savePost(id, v, did((id ? "แก้ไข" : "ลง") + "ประกาศ " + v.title + (id ? changed({ title: "หัวข้อ", body: "รายละเอียด", pin: "ปักหมุด", ack: "รับทราบ", end: "วันหมดอายุ" }, p, v) : ""))))) { cache.posts = null; if (live()) go("#/posts"); } };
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
      busy = true; const ok = await act(b, () => api.orderApps(change, did(`เรียงลำดับระบบ ${a.name}`))); busy = false;
      if (!ok) return;
      l = all.map((x, i) => ({ ...x, order: i + 1 })); cache.apps = l;
      if (!live()) return;
      show(); const mv = [...list.querySelectorAll(".mv")].filter(x => x.dataset.id === a.id); (mv.find(x => +x.dataset.d === d && !x.disabled) || mv.find(x => !x.disabled)).focus({ preventScroll: true });
    };
  }
  if ($("#seed")) $("#seed").onclick = async e => { if (await act(e.currentTarget, () => api.saveApps(START, did("เพิ่ม 5 ระบบเริ่มต้น")))) { cache.apps = null; if (live()) route(); } };
}
async function appForm(live, id) {
  let a = { name: "", link: "", group: 0, icon: "🏫", color: "b", pc: false, show: true, order: 0 }; const T = id ? "แก้ไขระบบ" : "เพิ่มระบบ";
  if (id || !cache.apps) { wait(T, "#/apps"); let l; try { l = await getApps(); } catch (e) { if (live()) broken(T, "#/apps", "", e); return; } if (!live()) return; if (id) { a = l.find(x => x.id === id); if (!a) return go("#/apps"); } }
  if (!id) a.order = Math.max(0, ...cache.apps.map(x => x.order || 0)) + 1;
  const icons = ICONS.includes(a.icon) ? ICONS : [a.icon, ...ICONS];
  const pick = (n, l, v, cls) => `<div class="picks" role="radiogroup">${l.map(([k, t]) => `<label title="${esc(t)}"><input type="radio" name="${n}" value="${esc(k)}" aria-label="${esc(t)}"${k === v ? " checked" : ""}><span class="${cls ? "t-" + k : ""}">${cls ? "" : pic(k)}</span></label>`).join("")}</div>`;
  paint(top(T, "#/apps") + `<main><div id="demo" class="demo"></div><label>ชื่อใต้ไอคอน<input id="name" maxlength="30" autocomplete="off" value="${esc(a.name)}"></label><label>ลิงก์<input id="link" type="url" inputmode="url" maxlength="1000" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="วางลิงก์ที่ขึ้นต้นด้วย https://" value="${esc(a.link)}"></label><label>กลุ่มงาน${sel("group", GROUPS.map((g, i) => [i, g[0]]), a.group)}</label><div class="fld">รูปไอคอน${pick("icon", icons.map(i => [i, i]), a.icon)}</div><div class="fld">สี${pick("color", COLORS, a.color, 1)}</div>${toggle("pc", "ป้าย “เหมาะกับคอม”", "แสดงใต้ไอคอน", a.pc)}${toggle("show", "แสดงบนหน้าหลัก", "ปิดเพื่อซ่อนชั่วคราวโดยไม่ต้องลบ", a.show)}<p class="err" id="err" role="alert"></p><button class="btn" id="save">บันทึก</button>${id ? '<button class="btn del" id="drop">ลบระบบนี้</button><p class="mut mid">ลบเฉพาะไอคอนใน DW Connect ข้อมูลในระบบเดิมยังอยู่</p>' : ""}</main>`);
  const read = () => ({ name: val("name"), link: val("link"), group: +val("group"), icon: $("[name=icon]:checked").value, color: $("[name=color]:checked").value, pc: $("#pc").checked, show: $("#show").checked, order: a.order || 0 });
  const demo = () => { const v = read(), u = safe(v.link); $("#demo").innerHTML = `<div class="ap">${icon(v, u && !inside(u))}<b>${esc(v.name || "ชื่อระบบ")}</b>${v.pc ? "<em>เหมาะกับคอม</em>" : ""}</div>`; };
  $("main").oninput = demo; demo();
  $("#save").onclick = async e => { const b = e.currentTarget, v = read(), err = $("#err"); err.textContent = !v.name ? "กรอกชื่อใต้ไอคอน" : v.link && !safe(v.link) ? "ลิงก์ต้องขึ้นต้นด้วย https:// และไม่มีเว้นวรรค" : ""; if (err.textContent) return; if (await act(b, () => api.saveApp(id, v, did((id ? "แก้ไข" : "เพิ่ม") + "ระบบ " + v.name + (id ? changed({ name: "ชื่อ", link: "ลิงก์", group: "กลุ่มงาน", icon: "ไอคอน", color: "สี", pc: "ป้ายเหมาะกับคอม", show: "การแสดง" }, a, v) : ""))))) { cache.apps = null; if (live()) go("#/apps"); } };
  if ($("#drop")) $("#drop").onclick = async e => { const b = e.currentTarget; if (await ask(`<h2>ลบ ${esc(a.name)}?</h2><p>ลบเฉพาะไอคอน ข้อมูลในระบบเดิมยังอยู่</p>`, [["ลบ", "del"], ["ยกเลิก", "sec"]]) === 0 && await act(b, () => api.dropApp(id, did(`ลบระบบ ${a.name}`)))) { cache.apps = null; if (live()) go("#/apps"); } };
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
  card(`<h1>DW Connect</h1><p>รวมระบบงานของโรงเรียน<br>ดงสว่างวิทยา</p>${inApp ? `<p>หน้านี้เปิดอยู่ในแอปอื่น Google จึงไม่ให้เข้าสู่ระบบ</p>${line ? `<a class="btn" href="${esc(location.origin + location.pathname)}?openExternalBrowser=1">เปิดในเบราว์เซอร์</a>` : "<p>ให้เปิดลิงก์นี้ใน Safari หรือ Chrome</p>"}` : '<button class="btn" id="in">เข้าสู่ระบบด้วย Google</button><p class="mut">สำหรับครูและบุคลากรที่มีชื่อในระบบ<br>เข้าไม่ได้ ติดต่อไลน์ครูอนันต์ธวัฒน์</p>'}<p class="err" id="err" role="alert"></p>`);
  if ($("#in")) $("#in").onclick = async e => {
    const b = e.currentTarget, err = $("#err"); b.disabled = true; err.textContent = "";
    try { await api.signIn(); } catch (x) { const c = x && x.code || ""; console.warn(c); err.textContent = /popup-closed|cancelled/.test(c) ? "" : /popup-blocked/.test(c) ? "เบราว์เซอร์ปิดกั้นหน้าต่าง Google ให้อนุญาตป๊อปอัปแล้วกดอีกครั้ง" : /network/.test(c) ? "ไม่มีอินเทอร์เน็ต" : /user-disabled/.test(c) ? "บัญชีนี้ถูกปิดการใช้งาน" : "เข้าสู่ระบบไม่ได้ ลองใหม่อีกครั้ง"; }
    b.disabled = false;
  };
}
async function enter(u) {
  user = u; me = null; waiting = replies = 0; days = null; cache = { apps: null, posts: null };
  if (!u) { state = "out"; return route(); }
  state = "load"; route();
  try { const p = await within(api.person(u.email)); if (user !== u) return; me = p; state = p ? "in" : "none"; if (p) { checkBadges(); visit(); } }
  catch (e) { if (user !== u) return; console.warn(e); state = "fail"; problem = "อ่านข้อมูลบัญชีไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่"; }
  route();
}
let listening = false;
async function start() {
  state = "load"; route();
  try { api = window.CONNECT_API || await within(import("./firebase.js?v=5")); if (!listening) { listening = true; api.onUser(enter); } }
  catch (e) { console.warn(e); state = "fail"; problem = "เชื่อมต่อระบบไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่"; route(); }
}

const ADMIN = { people, person: personForm, posts, post: postForm, apps, app: appForm, requests, acks, log: logs, backup };
function route() {
  const n = ++turn, live = () => n === turn; document.querySelectorAll("dialog").forEach(d => d.close());
  if (state !== "in") return gate();
  alive();
  const [, page = "", id = ""] = location.hash.split("/"); let key = ""; try { key = decodeURIComponent(id); } catch { }
  if (ADMIN[page]) return me.admin ? ADMIN[page](live, key) : go("#/");
  if (page === "news") return news(live);
  if (page === "fav") return favPage(live);
  if (page === "open") return openApp(live, key);
  if (page === "me") return account();
  if (page === "request") return request(live, key === "me" ? "#/me" : "#/");
  if (page === "resend") return resend(live, key);
  if (page === "mine") return mine(live);
  if (page === "answer") return answer(live, key);
  return home(live);
}
addEventListener("hashchange", route);
addEventListener("touchstart", () => { }, { passive: true }); // ให้ iPhone แสดงผลตอนกดปุ่ม
addEventListener("scroll", () => document.documentElement.classList.toggle("down", scrollY > 40), { passive: true }); // เลื่อนลงแล้วให้แถบบนสุดทึบ
let away = 0; // กลับมาเปิดหลังพักไว้เกิน 5 นาที ให้โหลดประกาศและลิงก์ใหม่
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { away = Date.now(); alive(); return; }
  visit();
  if (state === "in" && away && Date.now() - away > 3e5 && /^#?\/?$|^#\/news/.test(location.hash) && !document.querySelector("dialog")) { cache = { apps: null, posts: null }; checkBadges(); route(); }
});
$app.addEventListener("click", async e => {
  const t = e.target.closest("[data-use]"); if (t) return use(t.dataset.use);
  const x = e.target.closest("[data-nolink]"); if (x) return noLink(x.dataset.nolink);
  if (!e.target.closest("[data-check]")) return;
  const a = (cache.apps || []).find(z => z.id === CHECK && z.show), u = a && safe(a.link);
  if (u) { use(a.name); return void open(u, "_blank", "noopener,noreferrer"); }
  if (cache.apps) return noLink("เช็คชื่อ");
  try { await getApps(); } catch (err) { return tell(`<p>${why(err)}</p>`); }
  const b = cache.apps.find(z => z.id === CHECK && z.show), v = b && safe(b.link);
  if (v) { use(b.name); location.href = v; } else noLink("เช็คชื่อ"); // เปิดแท็บใหม่หลังรอโหลดจะถูกเบราว์เซอร์กั้น
});
start();
