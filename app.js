import { DRAW } from "./glyphs.js?v=5";
import { EN } from "./en.js?v=9";
/* รัก D Connect: หน้ารวมระบบของโรงเรียนดงสว่างวิทยา */
/* ภาษา: _("ข้อความไทย") คืนคำอังกฤษจาก en.js เมื่อเลือก English ถ้าไม่มีคำแปลใช้ไทย ชื่อที่คนกรอกใช้ช่อง en ของข้อมูลนั้น */
const en = (() => { try { return localStorage.getItem("dwc-lang") === '"en"'; } catch { return false; } })(), LC = en ? "en-GB" : "th-TH";
const _ = s => en && Object.prototype.hasOwnProperty.call(EN, s) ? EN[s] : s, tr = (a, b) => en ? b : a, called = x => en && x.en || x.name || "";
const howMany = n => tr(n + " แอป", n + (n === 1 ? " app" : " apps"));
document.documentElement.lang = tr("th", "en");
const VERSION = "2026.12.26.10", NAME = _("รัก D Connect"), KIDNAME = _("รัก D Student"), TEACHNAME = _("รัก D Teacher"); // NAME ใช้ก่อนเข้าสู่ระบบ
const GROUPS = [["กลุ่มบริหารวิชาการ", "#2f7be8"], ["กลุ่มบริหารงบประมาณ", "#1f9c74"], ["กลุ่มบริหารงานบุคคล", "#7a4fd6"], ["กลุ่มบริหารกิจการนักเรียน", "#e0467f"], ["กลุ่มบริหารทั่วไป", "#f0892b"]];
const ROLES = ["ผอ.", "รองผอ.", "ครู", "ครูผู้ช่วย", "ครูอัตราจ้าง", "บุคลากร"];
const COLORS = [["b", _("ฟ้า")], ["p", _("ชมพู")], ["g", _("เขียว")], ["o", _("ส้ม")], ["v", _("ม่วง")]];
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
  ["scan", { name: "ตรวจข้อสอบ", en: "Exam", link: "https://dwsch-admin.github.io/scan/", group: 0, icon: "📝", color: "p", pc: false, show: true, order: 1 }],
  ["adoc", { name: "แผนการสอน", en: "Lesson Plan", link: "", group: 0, icon: "📂", color: "b", pc: true, show: true, order: 2 }],
  ["leave", { name: "วันลา", en: "Leave", link: "", group: 2, icon: "🧳", color: "o", pc: false, show: true, order: 3 }],
  [CHECK, { name: "เช็คชื่อนักเรียน", en: "Care", link: "", group: 3, icon: "✅", color: "g", pc: false, show: true, order: 4 }],
  ["memo", { name: "บันทึกข้อความ", en: "Memo", link: "", group: 4, icon: "✒️", color: "v", pc: false, show: true, order: 5 }]
];

let api, user = null, me = null, state = "load", problem = "", turn = 0;
let cache = { apps: null, posts: null };
const $app = document.getElementById("app"), $ = (s, r = $app) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const within = (p, ms = 20000) => Promise.race([p, new Promise(($_, no) => setTimeout(() => no(Object.assign(new Error(_("หมดเวลา")), { code: "timeout" })), ms))]);
const safe = u => /^https:\/\/[^\s"<>]+$/i.test(u || "") ? u : "";
const inside = u => { try { return new URL(u).origin === location.origin; } catch { return false; } };
// ลิงก์ในข้อความกดได้ เฉพาะ https
const links = s => String(s ?? "").split(/(https:\/\/[!#-;=?-~]+)/).map((x, i) => { if (!(i % 2)) return esc(x); const u = x.replace(/[.,;:!?')\]]+$/, ""); return `<a class="lk" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u)}</a>` + esc(x.slice(u.length)); }).join("");
const denied = e => /permission-denied|unauthenticated/.test(e && e.code || ""), on = () => state === "in" || state === "stu"; // stu = นักเรียนเข้าด้วยรหัสกลาง
const why = e => denied(e) ? state === "stu" ? _("รหัสนี้ใช้ไม่ได้แล้ว ให้ขอรหัสใหม่จากครู") : _("บัญชีนี้ไม่มีสิทธิ์ทำรายการนี้") : _("ทำรายการไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่");
const go = h => { if (location.hash === h) route(); else location.hash = h; };
const byOrder = l => [...l].sort((a, b) => (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name, "th"));

/* ---------- ชิ้นส่วนหน้าจอ ---------- */
const sv = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const BACK = sv('<path d="M15 5l-7 7 7 7"/>'), DOWN = sv('<path d="M5 9l7 7 7-7"/>'), TICK = sv('<path d="M4 12.500l5.500 5.500L20 7" stroke-width="3"/>');
const brand = () => `<button type="button" class="lgo glass" data-top aria-label="${_("กลับขึ้นบนสุด")}"><img src="logo.png" alt=""></button><span class="nm"><b>${state === "stu" ? KIDNAME + '<span class="beta">BETA</span>' : state === "in" ? TEACHNAME : NAME}</b><small>${_("โรงเรียนดงสว่างวิทยา")}</small></span>`;
const top = (t, back, more = "") => back ? `<header class="hd sub"><a class="rb glass" href="${back}" aria-label="${_("กลับ")}">${BACK}</a><h1>${t}</h1>${more}</header>` : `<header class="hd">${brand()}</header><h1 class="big">${t}</h1>`;
let lastY = 0, lastHash = null; // เปลี่ยนหน้าเท่านั้นจึงค่อย ๆ ปรากฏ
/* จำตำแหน่งที่เลื่อนไว้: กลับมาหน้าที่ผ่านมาแล้วอยู่ที่เดิม หน้าที่เปิดใหม่เริ่มจากบนสุด */
history.scrollRestoration = "manual";
let trail = [], spots = {}, drawnAt = null;
const paint = (html, tab, sk) => {
  const h = location.hash || "#/", at = trail.indexOf(h); if (drawnAt !== null) spots[drawnAt] = scrollY;
  if (!on()) { trail = []; spots = {}; } else if (at >= 0) trail.length = at + 1; else { trail.push(h); delete spots[h]; }
  drawnAt = sk || !on() ? null : h;
  $app.innerHTML = html; setTab(tab); shrink(); if (on() && lastHash !== location.hash) { lastHash = location.hash; const m = $("main"); m?.classList.add("in"); setTimeout(() => m?.classList.remove("in"), 800); } showBadges();
  settle(sk ? 0 : spots[h] || 0);
};
const settle = (y = spots[location.hash] || 0) => { if (scrollY !== y) scrollTo(0, y); lastY = scrollY; }; // หน้าที่เติมรายการทีหลังเรียกซ้ำ
/* ค่าที่ครูแต่ละคนตั้งไว้ในเครื่องนี้ */
const load = (k, d) => { try { return JSON.parse(localStorage.getItem("dwc-" + k)) ?? d; } catch { return d; } };
const keep = (k, v) => { try { localStorage.setItem("dwc-" + k, JSON.stringify(v)); } catch { } };
const SIZES = [[1, _("ปกติ")], [1.15, _("ใหญ่")], [1.3, _("ใหญ่มาก")]];
const setSize = () => { const z = load("size", 1); document.documentElement.style.setProperty("--z", SIZES.some(s => s[0] === z) ? z : 1); };
setSize();
const THEMES = [["light", _("สว่าง")], ["dark", _("มืด")], ["auto", _("ตามเครื่อง")]], night = matchMedia("(prefers-color-scheme:dark)");
const setTheme = () => { const v = load("theme", "light"), kid = document.documentElement.classList.contains("stu"); document.documentElement.classList.toggle("dark", !kid && (v === "dark" || v === "auto" && night.matches)); document.querySelector("meta[name=theme-color]")?.setAttribute("content", kid ? "#2a610a" : document.documentElement.classList.contains("dark") ? "#4a0714" : "#6d0c1f"); };
const setKid = v => { const c = document.documentElement.classList; if (c.contains("stu") !== v) { c.toggle("stu", v); setTheme(); }
  const n = v ? KIDNAME : state === "in" ? TEACHNAME : NAME; document.title = n + " " + _("โรงเรียนดงสว่างวิทยา"); document.querySelector("meta[name=apple-mobile-web-app-title]")?.setAttribute("content", n); };
setTheme(); night.addEventListener?.("change", setTheme);
/* ความใสของกระจก 0 ทึบ ถึง 100 ใส และความเข้มของสีกลุ่มงานที่ตามกัน (l = โหมดสว่าง, d = โหมดมืด) */
const setClear = v => { const c = Math.max(0, Math.min(100, Number.isFinite(+v) ? +v : 45)) / 100, st = document.documentElement.style; st.setProperty("--cl", c); [["l1", 48, 42], ["l2", 20, 18], ["l3", 24, 22], ["d1", 62, 52], ["d2", 25, 23], ["d3", 32, 29]].forEach(([k, a, b]) => st.setProperty("--" + k, (a - b * c).toFixed(1) + "%")); };
setClear(load("clear", 45));
/* เลขจอท้าย version ใช้ตรวจปัญหาแถบบนของ iPhone (สูงจอ/สูงแอป/ระยะนาฬิกา/เปิดจากไอคอน) เอาออกเมื่อผู้ใช้ยืนยันว่าหาย */
const notch = document.createElement("div"); notch.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;width:0;height:env(safe-area-inset-top,0px)"; document.body.append(notch);
const screenInfo = () => "standalone" in navigator && Math.min(screen.width, screen.height) < 500 ? ` · ${Math.max(screen.width, screen.height)}/${innerHeight}/${notch.offsetHeight}/${navigator.standalone ? 1 : 0}` : "";
/* แถบบอกเมื่อเน็ตหลุด */
const net = Object.assign(document.createElement("div"), { id: "net", hidden: true }); net.setAttribute("role", "status"); document.body.append(net);
const setNet = () => { net.hidden = navigator.onLine; net.textContent = navigator.onLine ? "" : _("ไม่มีอินเทอร์เน็ต"); };
setNet(); addEventListener("online", setNet); addEventListener("offline", setNet);
/* ประกาศที่ยังไม่หมดอายุ เรื่องปักหมุดอยู่บน วันที่ใช้เวลาไทย */
const thai = ms => new Date(ms + 7 * 36e5), today = () => thai(Date.now()).toISOString().slice(0, 10);
const ended = p => !!p.end && p.end < today();
const current = l => (l || []).filter(p => !ended(p) && (state === "stu" || p.to !== "stu")).sort((a, b) => !!b.pin - !!a.pin || b.at - a.at);
const dateText = d => new Date(d + "T12:00:00+07:00").toLocaleDateString(LC, { day: "numeric", month: "short", year: "numeric" });
const stamp = ms => new Date(ms).toLocaleString(LC, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" }) + _(" น.");
/* ตัวเลขสีแดง: ประกาศที่ยังไม่อ่าน เรื่องที่รอแอดมิน และเรื่องของฉันที่มีคำตอบใหม่ */
let waiting = 0, replies = 0;
const seenKey = () => "dwc-news-" + user.email;
const lastSeen = () => { try { return +localStorage.getItem(seenKey()) || Date.now() - 3 * 864e5; } catch { return Date.now(); } };
function sawNews() { try { localStorage.setItem(seenKey(), Math.max(lastSeen(), ...(cache.posts || []).map(p => p.at))); } catch { } showBadges(); }
let shownN = {};
function showBadges() {
  if (state !== "in") { shownN = {}; return; }
  const last = lastSeen(), put = (s, n) => {
    const l = document.querySelectorAll(s); if (!l.length) return;
    l.forEach(x => {
      let b = $(".n", x); if (!n) return b && b.remove();
      if (!b) { x.insertAdjacentHTML("beforeend", '<u class="n"></u>'); b = $(".n", x); }
      b.textContent = n > 99 ? "99+" : n; if (n > (shownN[s] || 0)) b.classList.add("pop");
    });
    shownN[s] = n;
  };
  put('.tabs [data-t="news"] i', current(cache.posts).filter(p => p.at > last).length);
  put('.tabs [data-t="me"] i', waiting + replies); put('.g4 [href="#/requests"] .ic', waiting); put('.g4 [href="#/mine"] .ic', replies);
}
function checkBadges() {
  const u = user, set = f => n => { if (user === u) { f(n); showBadges(); } };
  within(api.countReply(u.email)).then(set(n => replies = n)).catch(console.warn);
  if (me.admin) within(api.countWait()).then(set(n => waiting = n)).catch(console.warn);
  getPosts().then(showBadges).catch(console.warn);
}
const wait = (t, back, tab) => paint(top(t, back) + _("<main class=\"sk\" role=\"status\" aria-label=\"กำลังโหลด\"><i></i><i></i><i></i></main>"), tab, true);
const broken = (t, back, tab, e) => { console.warn(e); if (state === "stu" && denied(e)) { state = "shut"; return route(); } paint(top(t, back) + `<main><p class="err mid">${why(e)}</p><button class="btn" id="again">${_("ลองใหม่")}</button></main>`, tab); $("#again").onclick = route; };
const face = big => `<span class="ava${big ? " big" : ""}">${user.photo && safe(user.photo) ? `<img src="${esc(user.photo)}" alt="" referrerpolicy="no-referrer">` : esc(bareName(called(me))[0] || "?")}</span>`;
const bareName = n => (n || "").trim().replace(/^(นางสาว|นาง|นาย|น\.ส\.|ว่าที่\s?ร\.?ต\.?(หญิง)?|ดร\.|(?:mr|mrs|miss|ms|dr)\b\.?)\s*/i, "");
/* การ์ดทักทาย: วันเวลาและสีประจำวัน เปลี่ยนเองทุกนาที */
const DAYS = ["#e5383b", "#f2c200", "#f06aa6", "#2fa866", "#f58220", "#3aa5ea", "#8a56cf"];
const hello = d => { const k = d.getHours() < 12 ? 0 : d.getHours() < 17 ? 1 : 2; return tr(["สวัสดีตอนเช้า", "สวัสดีตอนบ่าย", "สวัสดีตอนเย็น"][k], ["Good morning,", "Good afternoon,", "Good evening,"][k]); };
const nowText = d => { const z = n => String(n).padStart(2, "0"), h = z(d.getHours()), m = z(d.getMinutes()); return tr(`วัน${["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"][d.getDay()]}ที่ ${d.getDate()} ${d.toLocaleDateString("th-TH", { month: "long" })} พ.ศ. ${d.getFullYear() + 543} <i>เวลา ${h}.${m} น.</i>`, `${d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} <i>· ${h}:${m}</i>`); };
const setDay = () => { const c = $(".day"), d = new Date(); if (!c) return; c.style.setProperty("--d", DAYS[d.getDay()]); $("[data-hi]", c).textContent = hello(d); const s = $("small", c), x = nowText(d); if (s.dataset.x !== x) { s.dataset.x = x; s.innerHTML = x; } };
/* ขึ้นวันใหม่ทั้งที่เปิดค้างไว้: วาดหน้าใหม่ ผลตรวจเขตกลับเป็นยังไม่ตรวจ */
const nowTurn = () => thai(Date.now()).getUTCHours() < 12 ? "am" : "pm", slot = () => today() + nowTurn(); // ตรวจเขตวันละ 2 รอบ แบ่งที่เที่ยงวัน
let dayNow = slot(), kidTurn = nowTurn(), tview = "am"; // ครูเปิดมาที่เช้าวันนี้เสมอ
const newDay = () => { if (dayNow === slot()) return; if (dirty() || document.querySelector("dialog")) return; dayNow = slot(); kidTurn = nowTurn(); tview = "am"; if (on()) route(); };
(function beat() { setTimeout(() => { setDay(); newDay(); beat(); }, 60050 - Date.now() % 60000); })();
/* แตะการ์ดชื่อ: หัวใจเล็ก ๆ ลอยขึ้น ครั้งละ 1 ดวง */
const LOVE = ["#ff4f86", "#e5304f", "#ff86b3", "#f5b82e"];
function heart(e) {
  const o = document.createElement("div"), s = 15 + Math.random() * 6, dx = Math.random() * 44 - 22; o.className = "love"; o.style.cssText = `left:${e.clientX - s / 2}px;top:${e.clientY - s}px;width:${s}px;color:${LOVE[Math.random() * LOVE.length | 0]}`;
  o.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="#fff" stroke-width="1.6" d="M12 21C5.500 16.200 2 12.700 2 8.300 2 5.300 4.300 3 7.200 3c1.900 0 3.700 1 4.800 2.700C13.100 4 14.900 3 16.800 3 19.700 3 22 5.300 22 8.300c0 4.400-3.500 7.900-10 12.700z"/></svg>'; document.body.append(o);
  o.animate(calm.matches ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: "scale(.3)", opacity: 0 }, { transform: `translate(${dx * .3}px,-22px) scale(1.15)`, opacity: 1, offset: .2 }, { transform: `translate(${-dx * .4}px,-60px) rotate(${-dx / 2}deg)`, opacity: 1, offset: .6 }, { transform: `translate(${dx}px,-110px) scale(.85) rotate(${dx / 2}deg)`, opacity: 0 }], { duration: calm.matches ? 500 : 1300, easing: "ease-out" }).onfinish = () => o.remove();
}
const when = ms => { const day = t => new Date(t).setHours(0, 0, 0, 0), n = Math.round((day(Date.now()) - day(ms)) / 864e5); return n <= 0 ? _("วันนี้") : n === 1 ? _("เมื่อวาน") : n < 7 ? tr(n + " วันก่อน", n + " days ago") : new Date(ms).toLocaleDateString(LC, { day: "numeric", month: "short", year: "numeric" }); };
const fresh = ms => Date.now() - ms < 3 * 864e5;
const drawn = k => Object.prototype.hasOwnProperty.call(DRAW, k) ? DRAW[k] : null;
const icon = (a, badge, cls = "") => { const d = drawn(a.icon); return `<i class="ic ${cls} ${d ? "" : "t-" + (COLORS.some(c => c[0] === a.color) ? a.color : "b")}"${d ? ` style="--c1:${d[0]};--c2:${d[1]}"` : ""} aria-hidden="true">${d ? `<svg viewBox="0 0 48 48">${d[2]}</svg>` : pic(a.icon)}${badge ? "<u>↗︎</u>" : ""}</i>`; };
function tile(a) {
  if (a.page) return `<a class="ap" data-use="${esc(a.name)}" href="${a.page}">${icon(a)}<b>${esc(called(a))}</b></a>`;
  const u = safe(a.link), here = u && !DESK && EMBED.includes(a.id), out = u && !here && !inside(u), body = `${icon(a, out)}<b>${esc(called(a))}</b>${a.pc ? _("<em>เหมาะกับคอม</em>") : ""}`;
  return u ? `<a class="ap" data-use="${esc(a.name)}" href="${here ? "#/open/" + esc(a.id) : esc(u)}"${out ? ' target="_blank" rel="noopener noreferrer"' : ""}>${body}</a>` : `<button type="button" class="ap" data-nolink="${esc(called(a))}">${body}</button>`;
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
const tell = html => ask(html, [[_("ตกลง")]]);
const noLink = n => tell(`<h2>${esc(n)}</h2><p>${_("ยังไม่ได้ใส่ลิงก์ของแอปนี้")}</p>`);
async function act(btn, fn) { // กันกดซ้ำ และแสดงข้อผิดพลาดใต้ปุ่ม
  const err = $("#err", btn.closest("dialog") || $app); btn.disabled = true; if (err) err.textContent = "";
  try { await within(fn()); return true; } catch (e) { console.warn(e); if (err) err.textContent = why(e); else await tell(`<p>${why(e)}</p>`); btn.disabled = false; return false; }
}

/* ข้อความสั้น ๆ หลังทำรายการสำเร็จ */
const okBar = Object.assign(document.createElement("div"), { id: "ok" }); okBar.setAttribute("role", "status"); document.body.append(okBar);
let okTime = 0;
const saved = t => { form = null; okBar.innerHTML = TICK + `<span>${t}</span>`; okBar.classList.add("on"); clearTimeout(okTime); okTime = setTimeout(() => okBar.classList.remove("on"), 2200); };
/* ฟอร์ม: จำค่าตอนเปิดไว้เทียบ ถ้าแก้แล้วจะออกให้ถามก่อน */
let form = null, asking = false;
const values = box => [...box.querySelectorAll("input,select,textarea")].map(x => /radio|checkbox/.test(x.type) ? x.checked : x.value).join("\u0001");
const watch = box => { form = { box, hash: location.hash, was: values(box) }; };
const dirty = () => !!form && form.box.isConnected && values(form.box) !== form.was;
async function leaveForm() { // true = ออกได้
  if (!dirty()) return true; if (asking) return false;
  asking = true; const n = await ask(`<h2>${_("ทิ้งสิ่งที่กรอกไว้?")}</h2><p>${_("ยังไม่ได้ส่งหรือบันทึก")}</p>`, [[_("กรอกต่อ")], [_("ทิ้ง"), "del"]]); asking = false;
  if (n === 1) form = null; return n === 1;
}
document.addEventListener("click", async e => { const a = e.target.closest?.('a[href^="#"]'); if (!a || !dirty()) return; e.preventDefault(); e.stopPropagation(); if (await leaveForm()) go(a.getAttribute("href")); }, true);
addEventListener("beforeunload", e => { if (dirty()) e.preventDefault(); });
/* ช่องที่กรอกไม่ถูก: เลื่อนไปหา ขึ้นกรอบแดง และบอกใต้ช่อง */
function flaw(el, msg) {
  const root = el.closest("main,.form"), clear = () => { root.querySelectorAll(".bad").forEach(x => { x.classList.remove("bad"); x.removeAttribute("aria-invalid"); x.removeAttribute("aria-describedby"); }); root.querySelector("#flaw")?.remove(); };
  clear(); el.classList.add("bad"); el.setAttribute("aria-invalid", "true"); el.setAttribute("aria-describedby", "flaw"); el.insertAdjacentHTML("afterend", `<span class="err" id="flaw" role="alert">${msg}</span>`);
  (el.matches("input,textarea,select") ? el : $("input", el)).focus({ preventScroll: true }); el.scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" });
  el.addEventListener("input", clear, { once: true });
}

/* แอปที่อยู่ในตัว ไม่ได้เก็บในฐานข้อมูล */
const ZONEAPP = { id: "zone", name: "ผลการตรวจเขตฯ", en: "Zone Check", page: "#/zone", group: 3, icon: "zone", show: true, order: 1e6 };
const getApps = async f => cache.apps = !f && cache.apps || byOrder(await within(api.apps()));
let flying = null;
const getPosts = async f => !f && cache.posts || await (flying ||= within(state === "stu" ? api.stuPosts() : api.posts(30)).then(l => cache.posts = l).finally(() => flying = null));

/* ---------- หน้าของทุกคน ---------- */
async function home(live) {
  if (!cache.apps) wait(TEACHNAME, "", "#/");
  let apps, posts;
  try { [apps, posts] = await Promise.all([getApps(), getPosts()]); apps = [...apps, ZONEAPP]; } catch (e) { if (live()) broken(TEACHNAME, "", "#/", e); return; }
  if (!live()) return;
  const favs = load("fav-" + user.email, []).map(id => apps.find(a => a.id === id && a.show)).filter(Boolean);
  const p = current(posts)[0], teach = /^ครู/.test(me.role), shown = apps.filter(a => a.show);
  const row = (n, dot, right, l, shut) => `<section class="box grp${shut ? " shut" : ""}" style="--g:${dot}"><button type="button" class="gh" aria-expanded="${!shut}"><i style="background:${dot}"></i>${_(n)}<em>${right}</em>${DOWN}</button><div class="fold"><div>${l}</div></div></section>`;
  paint(`<header class="hd">${brand()}</header>
<main class="home"><div class="day">${face()}<span><b><span data-hi></span> ${en && me.en ? "" : teach ? tr("ครู", "ครู") : tr("คุณ", "คุณ")}${esc(bareName(called(me)).split(/\s+/)[0])}</b><span class="pill">${esc(_(me.role))}</span><small></small></span></div>
${p ? `<a class="box news" href="#/news">${icon({ icon: "📣" }, 0, "s")}<span><b>${esc(p.title)}</b><small>${esc(p.body)}</small></span>${p.pin ? _("<em>ปักหมุด</em>") : fresh(p.at) ? _("<em>ใหม่</em>") : ""}</a>` : `<div class="box news">${icon({ icon: "📣" }, 0, "s")}<span><b>${_("ยินดีต้อนรับสู่ ")}${NAME}</b><small>${_("เข้าแอปงานของโรงเรียนได้จากที่นี่ที่เดียว")}</small></span></div>`}
<input id="find" type="search" placeholder="${_("ค้นหาแอป")}" aria-label="${_("ค้นหาแอป")}" autocomplete="off" enterkeyhint="search">
<div class="box" id="found" aria-live="polite" hidden></div>
<div id="groups"><section class="box grp favs${favs.length ? "" : " none"}"><a class="gh" href="#/fav">${pic("⭐", "e")}${favs.length ? _("แอปที่ใช้บ่อย") : _("เลือกแอปที่ใช้บ่อย")}<em class="lk">${favs.length ? _("แก้ไข") : _("เพิ่ม")}</em></a>${favs.length ? `<div class="g4">${favs.map(tile).join("")}</div>` : ""}</section>
${GROUPS.map(([n, dot], i) => { const l = shown.filter(a => a.group === i); return row(n, dot, l.length ? howMany(l.length) : _("ยังไม่มีแอป"), l.length ? `<div class="g4">${l.map(tile).join("")}</div>` : _("<p class=\"mut soon\">เร็ว ๆ นี้</p>"), !l.length); }).join("")}</div>
<div class="box stat" id="stat" hidden></div></main>`, "#/"); setDay(); $(".day").onclick = heart;
  $app.querySelectorAll("button.gh").forEach(b => b.onclick = () => b.setAttribute("aria-expanded", !b.parentNode.classList.toggle("shut")));
  showStats();
  const flat = s => s.toLowerCase().replace(/[\s-]/g, "");
  $("#find").oninput = e => {
    const q = flat(e.target.value), l = q ? shown.filter(a => flat([a.name, a.en, (GROUPS[a.group] || [""])[0], _((GROUPS[a.group] || [""])[0])].join("|")).includes(q)) : [];
    $("#groups").hidden = !!q; $("#found").hidden = !q;
    $("#found").innerHTML = l.length ? `<div class="g4">${l.map(tile).join("")}</div>` : _("<p class=\"mut mid\">ไม่พบแอปนี้</p>");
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
  const week = Array.from({ length: wd + 1 }, ($_, i) => dayKey(now - i * 864e5));
  box.innerHTML = `<b>${_("จำนวนการเข้าใช้งาน (ครั้ง)")}</b><div>${[[_("วันนี้"), days[k] || 0], [_("สัปดาห์นี้"), sum(d => week.includes(d))], [_("เดือนนี้"), sum(d => d.startsWith(`${y}-${m}-`))], [_("ปีนี้"), sum(d => d.startsWith(y + "-"))]].map(([t, n]) => `<span><strong>${n.toLocaleString(LC)}</strong>${t}</span>`).join("")}</div>`;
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
const PIN = _("<p><b>iPhone</b><br>เปิดด้วย Safari กดปุ่มแชร์ แล้วเลือก “เพิ่มไปยังหน้าจอโฮม”</p><p><b>Android</b><br>เปิดด้วย Chrome กดจุดสามจุดมุมขวาบน แล้วเลือก “เพิ่มลงในหน้าจอหลัก”</p>");
async function guide() {
  const G = [["🏠", _("ทุกแอปอยู่ที่นี่"), `<p>${_("แตะไอคอนเพื่อเปิดแอป")}<br>${_("หาไม่เจอให้พิมพ์ในช่องค้นหา")}<br>${_("แอปที่ใช้ทุกวัน เลือกไว้บนสุดได้ที่ ")}${pic("⭐", "e")}</p>`], ["🔔", _("ดูตัวเลขสีแดง"), `<p>${_("ที่แท็บประกาศ คือมีประกาศใหม่")}<br>${_("ที่แท็บฉัน คือมีคำตอบเรื่องที่แจ้ง")}</p><p>${_("พบปัญหาให้กด ")}${pic("🛠️", "e")}${_(" แจ้งปัญหาการใช้งาน")}</p>`], ["📱", _("เพิ่มไอคอนไว้หน้าจอมือถือ"), PIN]];
  for (let i = 0; i < G.length; i++) {
    const end = i === G.length - 1, [ic, h, b] = G[i];
    if (await ask(`<p class="ico">${pic(ic)}</p><h2>${h}</h2>${b}<p class="dots" aria-label="${i + 1} / ${G.length}">${G.map(($_, k) => `<i${k === i ? ' class="on"' : ""}></i>`).join("")}</p>`, end ? [[_("เริ่มใช้งาน")]] : [[_("ถัดไป")], [_("ข้าม"), "sec"]]) !== 0) return;
  }
}
const MAXFAV = 8;
async function favPage(live) {
  const T = _("แอปที่ใช้บ่อย"), k = "fav-" + user.email; if (!cache.apps) wait(T, "#/");
  let l; try { l = [...await getApps(), ZONEAPP].filter(a => a.show); } catch (e) { if (live()) broken(T, "#/", "", e); return; }
  if (!live()) return;
  let f = load(k, []).filter(id => l.some(a => a.id === id));
  paint(top(T, "#/") + `<main><p class="mut">${_("เลือกได้ไม่เกิน ")}${MAXFAV}${_(" แอป เรียงตามลำดับที่เลือก")}</p><p class="err" id="err" role="alert"></p>${l.map(a => `<label class="box tog">${icon(a)}<span><b>${esc(called(a))}</b><small>${_((GROUPS[a.group] || [""])[0])}</small></span><input type="checkbox" value="${esc(a.id)}"${f.includes(a.id) ? " checked" : ""}></label>`).join("") || _("<p class=\"mut mid\">ยังไม่มีแอป</p>")}<a class="btn" href="#/">${_("เสร็จแล้ว")}</a></main>`);
  $app.querySelectorAll("main input").forEach(x => x.onchange = () => {
    const full = x.checked && f.length >= MAXFAV; $("#err").textContent = full ? `${_("เลือกครบ ")}${MAXFAV}${_(" แอปแล้ว เอาแอปอื่นออกก่อน")}` : "";
    if (full) { x.checked = false; $("#err").scrollIntoView({ block: "center" }); return; }
    f = f.filter(id => id !== x.value); if (x.checked) f.push(x.value); keep(k, f);
  });
}
async function openApp(live, id) {
  if (!EMBED.includes(id)) return go("#/");
  if (!cache.apps) wait(_("กำลังเปิด"), "#/");
  let l; try { l = await getApps(); } catch (e) { if (live()) broken(_("เปิดแอป"), "#/", "", e); return; }
  if (!live()) return;
  const a = l.find(x => x.id === id && x.show), u = a && safe(a.link); if (!u) return go("#/");
  paint(top(esc(called(a)), "#/", `<a class="glass txt" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${_("เบราว์เซอร์ ↗︎")}</a>`) + `<main class="frame"><p class="mut mid">${_("กำลังเปิด…")}<br>${_("ถ้าไม่ขึ้น ให้กด “เบราว์เซอร์ ↗︎” ด้านบน")}</p><iframe src="${esc(u)}" title="${esc(called(a))}" allow="camera; clipboard-write; fullscreen" allowfullscreen></iframe></main>`);
  $("iframe").onload = () => $(".frame p")?.remove();
}
async function news(live) {
  wait(_("ประกาศ"), "", "#/news");
  let l; try { l = await getPosts(true); } catch (e) { if (live()) broken(_("ประกาศ"), "", "#/news", e); return; }
  l = current(l); let done = [], known = true;
  if (l.some(p => p.ack)) try { done = await within(api.myAcks(user.email)); } catch (e) { console.warn(e); known = false; }
  if (!live()) return;
  const ok = `<span class="btn ok">${TICK}${_("รับทราบแล้ว")}</span>`;
  paint(top(_("ประกาศ")) + `<main>${l.length ? l.map(p => `<article class="box post"><small>${when(p.at)}${p.pin ? _("<em>ปักหมุด</em>") : ""}${fresh(p.at) ? _("<em>ใหม่</em>") : ""}</small><h2>${esc(p.title)}</h2>${p.body ? `<p>${links(p.body)}</p>` : ""}${p.ack && known ? `<div class="ack">${done.includes(p.id) ? ok : `<button type="button" class="btn" data-ack="${esc(p.id)}">${_("รับทราบ")}</button>`}</div>` : ""}${p.ack && me.admin ? `<a class="btn sec" href="#/acks/${esc(p.id)}">${_("ดูว่าใครรับทราบแล้ว")}</a>` : ""}</article>`).join("") : _("<p class=\"mut mid\">ยังไม่มีประกาศ</p>")}</main>`, "#/news");
  sawNews();
  $app.querySelectorAll("[data-ack]").forEach(b => b.onclick = async () => { const d = b.parentNode; if (await act(b, () => api.ack(b.dataset.ack, user.email))) { b.classList.add("ok"); b.innerHTML = TICK + _("รับทราบแล้ว"); setTimeout(() => d.innerHTML = ok, 700); } });
}
function account() {
  const box = (l, h) => `<div class="box grp mn">${h ? `<h2 class="gt">${h}</h2>` : ""}<div class="g4">${l.map(([h, i, n]) => h[0] === "#" ? `<a class="ap" href="${h}">${icon({ icon: i })}<b>${n}</b></a>` : `<button type="button" class="ap" id="${h}">${icon({ icon: i })}<b>${n}</b></button>`).join("")}</div></div>`;
  paint(top(_("ฉัน")) + `<main class="fill"><div class="box who">${face(1)}<span><b>${esc(called(me))}</b><small>${esc(user.email)}</small><em>${esc(_(me.role))}</em>${me.admin ? _("<em>แอดมิน</em>") : ""}</span></div>
${me.admin ? box([["#/requests", "🔔", _("การแจ้งเตือน")], ["#/posts", "📣", _("ประกาศ")], ["#/people", "🧑‍🏫", _("จัดการผู้ใช้งาน")], ["#/apps", "🧩", _("จัดการแอป")], ["#/zones", "zone", _("จัดการผลการตรวจเขตฯ")], ["#/log", "🕘", "Log"], ["#/backup", "☁️", _("สำรองข้อมูล")]], _("สำหรับผู้ดูแล")) : ""}
${box([["#/request/me", "🛠️", _("แจ้งปัญหา")], ["#/mine", "📨", _("ติดตามเรื่องที่แจ้ง")], ["how", "📖", _("วิธีใช้งาน")], ["pin", "📱", _("ไอคอนหน้าจอ")], ["pc", "💻", _("ใช้บนคอม")], ["#/set", "⚙️", _("ตั้งค่า")]])}
<button class="btn sec" id="bye">${_("ออกจากระบบ")}</button>
<p class="by">version ${VERSION}${screenInfo()}</p></main>`, "#/me");
  checkBadges();
  $("#pin").onclick = () => tell(_("<h2>เพิ่มไอคอนไว้หน้าจอมือถือ</h2>") + PIN);
  $("#how").onclick = guide;
  $("#pc").onclick = async () => {
    if (await ask(`<p class="ico">${pic("💻")}</p><h2>${_("ใช้งานบนคอม")}</h2><p>${_("เปิด Chrome บนคอม แล้วพิมพ์")}</p><p><b>${LINK.slice(8, -1)}</b></p><p class="mut">${_("เข้าด้วยอีเมล Google เดิม กด Ctrl+D เพื่อบันทึกลิงก์ไว้ในคอม")}</p>`, [[_("คัดลอกลิงก์")], [_("ปิด"), "sec"]]) !== 0) return;
    let ok = false; try { await navigator.clipboard.writeText(LINK); ok = true; } catch (e) { console.warn(e); }
    tell(ok ? _("<h2>คัดลอกแล้ว</h2><p>วางในไลน์ส่งให้ตัวเอง แล้วเปิดบนคอมได้เลย</p>") : `<p>${_("คัดลอกไม่ได้ ให้พิมพ์ลิงก์นี้บนคอม")}</p><p><b>${LINK.slice(8, -1)}</b></p>`);
  };
  $("#bye").onclick = async b => { if (await ask(_("<h2>ออกจากระบบ?</h2><p>ระบบตรวจข้อสอบในเครื่องนี้จะออกจากระบบด้วย</p>"), [[_("ออกจากระบบ"), "del"], [_("ยกเลิก"), "sec"]]) === 0) { try { await within(api.leave()); history.replaceState(null, "", "#/"); } catch (e) { tell(`<p>${why(e)}</p>`); } } };
}

/* ตั้งค่า: จำไว้ในเครื่องนี้ของแต่ละคน */
function settings() {
  const seg = (n, l, v, k) => `<div class="box size" role="group" aria-label="${n}"><b>${n}</b><div class="seg" style="grid-template-columns:repeat(${l.length},1fr)">${l.map(([x, t]) => `<button type="button" data-k="${k}" data-v="${x}" aria-pressed="${x === v}">${t}</button>`).join("")}</div></div>`, c = load("clear", 45);
  paint(top(_("ตั้งค่า"), "#/me") + `<main>${seg(_("ขนาดตัวอักษร"), SIZES, load("size", 1), "size")}${seg(_("โหมดสี"), THEMES, load("theme", "light"), "theme")}<div class="box size"><b class="cv"><label for="cl">${_("ความใสของกระจก")}</label><output id="cv">${c}%</output></b><div class="smp" aria-hidden="true">${["📝", "🗓️", "🎒", "📒"].map(i => icon({ icon: i })).join("")}<span class="glass">${_("ตัวอย่างกระจก")}</span></div><div class="rg"><span>${_("ทึบ")}</span><input id="cl" type="range" min="0" max="100" step="5" value="${c}"><span>${_("ใส")}</span></div></div>${seg(_("ภาษา / Language"), [["th", _("ไทย")], ["en", "English"]], en ? "en" : "th", "lang")}<p class="mut mid">${_("การตั้งค่านี้มีผลเฉพาะเครื่องนี้")}</p></main>`);
  $app.querySelectorAll("[data-k]").forEach(b => b.onclick = () => {
    const k = b.dataset.k, v = b.dataset.v; if (b.getAttribute("aria-pressed") === "true") return;
    keep(k, k === "size" ? +v : v); if (k === "lang") return location.reload();
    k === "size" ? setSize() : setTheme(); b.parentNode.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
  });
  $("#cl").oninput = e => { const v = +e.target.value; $("#cv").textContent = v + "%"; setClear(v); keep("clear", v); };
}

/* หัวข้อแรกเก็บในฐานข้อมูลด้วยคำเดิม (กฎ Firestore ตรวจคำนี้) แต่แสดงเป็น "ขอเพิ่มแอปใหม่" */
const topic = x => x === TOPICS[0] ? "ขอเพิ่มแอปใหม่" : x;
const TOPICS = ["ขอเพิ่มระบบใหม่", "ข้อมูลไม่ถูกต้อง", "ลิงก์เสียหรือเปิดผิดหน้า", "อื่น ๆ"];
const KIDTOPICS = ["ใช้งานไม่ได้", "ข้อมูลเขตไม่ถูกต้อง", "อื่น ๆ"];
const STATES = { wait: "รอดำเนินการ", doing: "กำลังดำเนินการ", back: "ส่งคืนคำขอ", done: "ดำเนินการแล้ว" };
const pill = s => STATES[s] ? `<em class="s-${s}">${_(STATES[s])}</em>` : "";
const clock = ms => when(ms) + " " + new Date(ms).toLocaleTimeString(LC, { hour: "2-digit", minute: "2-digit" }) + _(" น.");
const talk = r => (r.log || []).map(m => `<div class="msg${m.m ? " me" : ""}"><small><b>${esc(m.n)}</b>${m.m ? _(" (ผู้แจ้ง)") : ""} · ${clock(m.at)}</small>${pill(m.s)}${m.t ? `<p>${esc(m.t)}</p>` : ""}</div>`).join("");
const about = r => `<h2>${esc(_(topic(r.title)))}</h2>${r.app ? `<small>${_("แอป: ")}${esc(r.app)}</small>` : ""}${r.body ? `<p>${esc(r.body)}</p>` : ""}`;

async function request(live, back, old, over) {
  const kid = state === "stu", LIST = kid ? KIDTOPICS : TOPICS;
  const T = old ? _("แก้ไขแล้วส่งใหม่") : _("แจ้งปัญหาการใช้งาน");
  if (!kid && !cache.apps) { if (!over) wait(T, back); try { await getApps(); } catch (e) { console.warn(e); } if (!live()) return; }
  const names = (cache.apps || []).filter(a => a.show && a.id !== "request").map(a => a.name), shownAs = n => called((cache.apps || []).find(a => a.name === n) || { name: n }), v0 = old || { title: "", app: "", body: "" };
  if (v0.app && !names.includes(v0.app)) names.push(v0.app);
  const fields = `${old ? talk(old) : ""}<div class="fld">${_("หัวข้อ")}<div class="chips" role="radiogroup" aria-label="${_("หัวข้อ")}">${LIST.map(x => `<label><input type="radio" name="title" value="${x}"${x === v0.title ? " checked" : ""}><span>${_(topic(x))}</span></label>`).join("")}</div></div>${kid ? `<label>${_("ชื่อผู้แจ้ง (ไม่บังคับ)")}<input id="who" maxlength="60" autocomplete="off" placeholder="${_("เช่น นักเรียน ก ม.4/2")}"></label>` : `<label id="which">${_("เกี่ยวกับแอปไหน (ไม่บังคับ)")}${sel("app-name", [["", _("ไม่ระบุ")], ...names.map(x => [x, shownAs(x)])], v0.app || "")}</label>`}<label>${_("รายละเอียด")}<textarea id="body" rows="5" maxlength="1000">${esc(v0.body)}</textarea></label><p class="mut">${kid ? _("ส่งถึงครูผู้ดูแลเท่านั้น") : _("ผู้ดูแลจะเห็นชื่อผู้ส่ง ครูคนอื่นไม่เห็นเรื่องนี้")}</p><p class="err" id="err" role="alert"></p><button class="btn" id="save">${_("ส่ง")}</button>`;
  if (over) sheet(T, fields, back); else paint(top(T, back) + `<main>${fields}</main>`);
  const box = over ? document.querySelector("dialog.sheet") : $app, $ = s => box.querySelector(s), val = id => $("#" + id).value.trim(), pickd = () => $("[name=title]:checked")?.value || "";
  const HINT = { [TOPICS[0]]: _("อยากได้แอปอะไร ใช้ทำอะไร ถ้ามีลิงก์อยู่แล้วใส่มาได้เลย"), [TOPICS[1]]: _("ข้อมูลไหนผิด และที่ถูกคืออะไร"), [TOPICS[2]]: _("กดแล้วเกิดอะไรขึ้น") };
  const fit = () => { const x = pickd(); if (!kid) $("#which").hidden = x === TOPICS[0]; $("#body").placeholder = HINT[x] || _("เขียนรายละเอียดที่อยากบอกผู้ดูแล"); };
  box.querySelectorAll("[name=title]").forEach(x => x.onchange = fit); fit(); watch(over ? box.querySelector(".form") : $("main"));
  $("#save").onclick = async e => {
    const b = e.currentTarget, v = { title: pickd(), app: kid || pickd() === TOPICS[0] ? "" : $("#app-name").value, body: val("body") };
    if (!v.title) return flaw($(".chips"), _("เลือกหัวข้อ")); if (!v.body) return flaw($("#body"), _("กรอกรายละเอียด"));
    if (kid) { if (await act(b, () => api.sendRequest({ ...v, name: $("#who").value.trim() || COUNCIL, role: KID, mail: "student" }))) { saved(_("ส่งถึงผู้ดูแลแล้ว")); if (live()) { if (over) lastHash = "-"; go(back); } } return; }
    if (await act(b, () => old ? api.resend(old.id, v) : api.sendRequest({ ...v, name: me.name, role: me.role, mail: user.email })) && (form = null, live())) { await tell(`<p class="ico">${pic("✅")}</p><h2>${_("ส่งแล้ว")}</h2><p>${_("ดูสถานะและคำตอบได้ที่ ฉัน แล้วกด ติดตามเรื่องที่แจ้ง")}</p>`); if (live()) { if (over) lastHash = "-"; go("#/mine"); } }
  };
}
/* แผ่นเลื่อนขึ้นจากด้านล่าง: ปัดลง แตะนอกแผ่น หรือกดย้อนกลับเพื่อปิด */
function sheet(title, html, back) {
  const d = document.createElement("dialog"); d.className = "sheet"; d.setAttribute("aria-label", title);
  d.innerHTML = `<button type="button" class="grab" aria-label="${_("ปิด")}"></button><h2>${title}</h2><div class="form">${html}</div>`;
  const shut = async () => { if (!await leaveForm()) return; if (location.hash.startsWith("#/request/") || location.hash === "#/request") go(back); };
  d.onclick = e => { if (e.target === d) shut(); }; d.oncancel = e => { e.preventDefault(); shut(); }; d.onclose = () => d.remove();
  document.body.append(d); d.showModal(); d.focus();
  const g = d.firstChild; let y = null, m = 0;
  g.onclick = () => { if (m < 5) shut(); };
  g.onpointerdown = e => { y = e.clientY; m = 0; g.setPointerCapture(e.pointerId); d.style.transition = "none"; };
  g.onpointermove = e => { if (y === null) return; m = Math.max(0, e.clientY - y); d.style.transform = `translateY(${m}px)`; };
  g.onpointerup = g.onpointercancel = () => { y = null; d.style.transition = d.style.transform = ""; if (m > 90) shut(); };
}
async function resend(live, id) {
  wait(_("แก้ไขแล้วส่งใหม่"), "#/mine");
  let r; try { r = await within(api.request(id)); } catch (e) { if (live()) broken(_("แก้ไขแล้วส่งใหม่"), "#/mine", "", e); return; }
  if (!live()) return;
  if (!r || r.mail !== user.email || r.st !== "back") return go("#/mine");
  return request(live, "#/mine", r);
}
async function mine(live) {
  wait(_("เรื่องที่ฉันแจ้ง"), "#/me");
  let l; try { l = await within(api.myRequests(user.email)); } catch (e) { if (live()) broken(_("เรื่องที่ฉันแจ้ง"), "#/me", "", e); return; }
  if (!live()) return;
  l.sort((a, b) => a.seen - b.seen || b.at - a.at);
  paint(top(_("เรื่องที่ฉันแจ้ง"), "#/me") + `<main>${l.map(r => `<article class="box post">${pill(r.st)}${r.seen ? "" : _("<em>มีคำตอบใหม่</em>")}${about(r)}<small>${_("ส่งเมื่อ ")}${clock(r.at)}</small>${talk(r)}${r.st === "back" ? `<a class="btn" href="#/resend/${esc(r.id)}">${_("แก้ไขแล้วส่งใหม่")}</a>` : ""}<a class="btn sec" href="#/answer/${esc(r.id)}">${_("ส่งข้อความถึงแอดมิน")}</a></article>`).join("") || _("<p class=\"mut mid\">ยังไม่เคยแจ้งเรื่อง</p>")}<a class="btn sec" href="#/request/me">${_("แจ้งเรื่องใหม่")}</a></main>`);
  const unread = l.filter(r => !r.seen).map(r => r.id), u = user;
  if (unread.length) within(api.sawReplies(unread)).then(() => { if (user === u) { replies = 0; showBadges(); } }).catch(console.warn);
}

async function answer(live, id) {
  const T = _("ส่งข้อความถึงแอดมิน"); wait(T, "#/mine");
  let r; try { r = await within(api.request(id)); } catch (e) { if (live()) broken(T, "#/mine", "", e); return; }
  if (!live()) return; if (!r || r.mail !== user.email) return go("#/mine");
  paint(top(T, "#/mine") + `<main><article class="box post">${pill(r.st)}${about(r)}${talk(r)}</article><label>${_("ข้อความ")}<textarea id="msg" rows="4" maxlength="1000" placeholder="${_("เห็นเฉพาะคุณกับแอดมิน")}"></textarea></label><p class="err" id="err" role="alert"></p><button type="button" class="btn" id="save">${_("ส่งข้อความ")}</button></main>`); watch($("main"));
  $("#save").onclick = async e => { const b = e.currentTarget, t = val("msg"); if (!t) return flaw($("#msg"), _("พิมพ์ข้อความก่อน")); if (await act(b, () => api.answer(id, { n: r.name, s: "", t, at: Date.now(), m: true }, r.st !== "wait"))) { saved(_("ส่งแล้ว")); if (live()) go("#/mine"); } };
}

/* ---------- หน้าผู้ดูแล ---------- */
/* ข้อความสำหรับ Log: ใครทำอะไร และแก้ช่องไหน */
const did = act => ({ name: me.name, act });
const changed = (names, a, b) => { const l = Object.keys(names).filter(k => (a[k] ?? "") !== (b[k] ?? "") && (a[k] || b[k])).map(k => names[k]); return l.length ? " (" + l.join(", ") + ")" : ""; };
const sel = (id, list, v) => `<select id="${id}">${list.map(([k, t]) => `<option value="${esc(k)}"${String(k) === String(v) ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
const toggle = (id, a, b, on, off) => `<label class="box tog"><span><b>${a}</b><small>${b}</small></span><input type="checkbox" role="switch" id="${id}"${on ? " checked" : ""}${off ? " disabled" : ""}></label>`;
const val = id => $("#" + id).value.trim();

async function people(live) {
  wait(_("จัดการผู้ใช้งาน"), "#/me");
  let l; try { l = await within(api.people()); } catch (e) { if (live()) broken(_("จัดการผู้ใช้งาน"), "#/me", "", e); return; }
  if (!live()) return;
  l.sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role) || bareName(a.name).localeCompare(bareName(b.name), "th"));
  paint(top(_("จัดการผู้ใช้งาน"), "#/me") + `<main><div class="head"><div><h2>${_("ผู้ใช้งานทั้งหมด")}</h2><p class="mut">${l.length}${_(" คน แตะชื่อเพื่อแก้ไขหรือลบ")}</p></div><a class="btn" href="#/person">${_("เพิ่มคน")}</a></div><input id="find" type="search" placeholder="${_("ค้นหาชื่อหรืออีเมล")}" aria-label="${_("ค้นหาชื่อหรืออีเมล")}"><div id="rows"></div></main>`);
  const show = () => { const q = $("#find").value.trim().toLowerCase(), r = l.filter(p => (p.name + " " + (p.en || "") + " " + p.id).toLowerCase().includes(q)); $("#rows").innerHTML = r.map(p => `<a class="per" href="#/person/${encodeURIComponent(p.id)}"><span><b>${esc(called(p))}${p.admin ? _("<em>แอดมิน</em>") : ""}</b><small>${esc(p.id)}</small></span><span class="pos">${esc(_(p.role))}</span></a>`).join("") || _("<p class=\"mut mid\">ไม่พบชื่อที่ค้นหา</p>"); };
  $("#find").oninput = show; show(); settle();
}
async function personForm(live, id) {
  let p = { name: "", role: "ครู", admin: false };
  if (id) { wait(_("แก้ไขคน"), "#/people"); try { p = await within(api.person(id)); } catch (e) { if (live()) broken(_("แก้ไขคน"), "#/people", "", e); return; } if (!live()) return; if (!p) return go("#/people"); }
  const mine = id === user.email;
  paint(top(id ? _("แก้ไขคน") : _("เพิ่มคน"), "#/people") + `<main><label>${_("ชื่อ-นามสกุล (ภาษาไทย)")}<input id="name" maxlength="80" autocomplete="off" placeholder="${_("เช่น นางสมหญิง ใจดี")}" value="${esc(p.name)}"></label><label>${_("ชื่อ-นามสกุล (ภาษาอังกฤษ)")}<input id="en" maxlength="80" autocomplete="off" spellcheck="false" placeholder="${_("เช่น Mrs. Somying Jaidee")}" value="${esc(p.en || "")}"><small>${_("เว้นว่างไว้ก่อนได้ ระบบจะใช้ชื่อไทยแทน")}</small></label><label>${_("อีเมล Google")}<input id="mail" type="email" maxlength="120" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${_("อีเมลที่ใช้เข้าระบบ")}" value="${esc(id || "")}"${mine ? " disabled" : ""}></label><label>${_("ตำแหน่ง")}${sel("role", ROLES.map(r => [r, _(r)]), p.role)}</label>${toggle("admin", _("เป็นแอดมิน"), mine ? _("ปิดสิทธิ์ของตัวเองไม่ได้ ให้แอดมินคนอื่นเป็นคนปิด") : _("จัดการรายชื่อ ประกาศ และแอปได้"), p.admin, mine)}<p class="err" id="err" role="alert"></p><button class="btn" id="save">${_("บันทึก")}</button>${id && !mine ? _("<button class=\"btn del\" id=\"drop\">ลบออกจากรายชื่อ</button><p class=\"mut mid\">คนที่ถูกลบจะเข้า รัก D Connect ไม่ได้</p>") : ""}</main>`); watch($("main"));
  $("#save").onclick = async e => {
    const btn = e.currentTarget, name = val("name"), mail = val("mail").toLowerCase();
    if (!name) return flaw($("#name"), _("กรอกชื่อ-นามสกุล")); if (!/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(mail)) return flaw($("#mail"), _("กรอกอีเมลให้ถูกต้อง"));
    const v = { name, role: val("role"), admin: $("#admin").checked, ...(val("en") && { en: val("en") }) }; let dup = false;
    if (await act(btn, async () => { if (mail !== id && await api.person(mail)) { dup = true; return; } await api.savePerson(id, mail, v, did(id ? `แก้ไขผู้ใช้ ${name}${changed({ name: "ชื่อ", en: "ชื่ออังกฤษ", mail: "อีเมล", role: "ตำแหน่ง", admin: "สิทธิ์แอดมิน" }, { ...p, mail: id }, { ...v, mail })}` : `เพิ่มผู้ใช้ ${name}`)); })) {
      if (dup) { btn.disabled = false; return flaw($("#mail"), _("อีเมลนี้มีอยู่ในรายชื่อแล้ว")); }
      saved(_("บันทึกแล้ว")); if (mine) me = v; if (live()) go("#/people");
    }
  };
  if ($("#drop")) $("#drop").onclick = async e => { const b = e.currentTarget; if (await ask(`<h2>${_("ลบ ")}${esc(called(p))}?</h2><p>${_("คนนี้จะเข้า รัก D Connect ไม่ได้")}</p>`, [[_("ลบ"), "del"], [_("ยกเลิก"), "sec"]]) === 0 && await act(b, () => api.dropPerson(id, did(`ลบผู้ใช้ ${p.name}`)))) { saved(_("ลบแล้ว")); if (live()) go("#/people"); } };
}
const TO = { tch: "ครู", stu: "นักเรียน", all: "ทั้งหมด" };
async function posts(live) {
  wait(_("จัดการประกาศ"), "#/me");
  let l; try { l = await getPosts(true); } catch (e) { if (live()) broken(_("จัดการประกาศ"), "#/me", "", e); return; }
  if (!live()) return;
  paint(top(_("จัดการประกาศ"), "#/me") + `<main><div class="head"><div><h2>${_("ประกาศทั้งหมด")}</h2><p class="mut">${l.length}${_(" เรื่อง")}</p></div><a class="btn" href="#/post">${_("เขียนประกาศ")}</a></div>${l.map(p => `<div class="box post"><small>${when(p.at)}${p.to && p.to !== "tch" ? `<em>${p.to === "stu" ? _("ส่งถึงนักเรียน") : _("ส่งถึงทั้งหมด")}</em>` : ""}${p.pin ? _("<em>ปักหมุด</em>") : ""}${ended(p) ? _("<em class=\"s-wait\">หมดอายุแล้ว</em>") : p.end ? `<em>${_("ถึง ")}${dateText(p.end)}</em>` : ""}</small><h2>${esc(p.title)}</h2>${p.ack ? `<a class="btn sec" href="#/acks/${esc(p.id)}">${_("ดูว่าใครรับทราบแล้ว")}</a>` : ""}<div class="duo"><a class="btn sec" href="#/post/${esc(p.id)}">${_("แก้ไข")}</a><button class="btn del" data-drop="${esc(p.id)}">${_("ลบ")}</button></div></div>`).join("") || _("<p class=\"mut mid\">ยังไม่มีประกาศ</p>")}</main>`);
  sawNews();
  $app.querySelectorAll("[data-drop]").forEach(b => b.onclick = async () => { const p = l.find(x => x.id === b.dataset.drop); if (await ask(`<h2>${_("ลบประกาศนี้?")}</h2><p>${esc(p.title)}</p>`, [[_("ลบ"), "del"], [_("ยกเลิก"), "sec"]]) === 0 && await act(b, () => api.dropPost(p.id, did(`ลบประกาศ ${p.title}`)))) { saved(_("ลบแล้ว")); cache.posts = null; if (live()) route(); } });
}
async function acks(live, id) {
  const T = _("ผู้รับทราบประกาศ"), back = "#/news"; wait(T, back);
  let p, l, a; try { [p, l, a] = await Promise.all([getPosts().then(x => x.find(z => z.id === id)), within(api.people()), within(api.acks(id))]); } catch (e) { if (live()) broken(T, back, "", e); return; }
  if (!live()) return; if (!p) return go(back);
  const at = Object.fromEntries(a.map(x => [x.mail, x.at])), yes = l.filter(x => at[x.id]).sort((x, y) => at[x.id] - at[y.id]), no = l.filter(x => !at[x.id]).sort((x, y) => ROLES.indexOf(x.role) - ROLES.indexOf(y.role) || bareName(x.name).localeCompare(bareName(y.name), "th"));
  const row = (x, ok) => `<div class="per"><span><b>${esc(called(x))}</b><small>${esc(_(x.role))}${ok ? " · " + stamp(at[x.id]) : ""}</small></span><em class="${ok ? "s-done" : "s-wait"}">${ok ? _("✓ รับทราบแล้ว") : _("ยังไม่รับทราบ")}</em></div>`;
  paint(top(T, back) + `<main><div class="box post"><h2>${esc(p.title)}</h2><p>${_("รับทราบแล้ว ")}${yes.length}${_(" จาก ")}${l.length}${_(" คน")}</p></div><div class="box rows">${yes.map(x => row(x, 1)).join("")}${no.map(x => row(x, 0)).join("")}</div></main>`);
}
let logTab = 0;
async function logs(live) {
  wait("Log", "#/me"); const use = logTab;
  let l; try { l = await within(use ? api.visits() : api.logs()); } catch (e) { if (live()) broken("Log", "#/me", "", e); return; }
  if (!live()) return;
  if (use) l = l.flatMap(p => (Array.isArray(p.log) ? p.log : []).map(x => ({ name: p.name, act: x.a ? _("เปิด ") + x.a : _("เข้าแอป"), at: +x.t || 0 }))).sort((a, b) => b.at - a.at).slice(0, 300);
  paint(top("Log", "#/me") + `<main><div class="duo two">${[_("แอดมินแก้ไข"), _("การเข้าใช้งาน")].map((t, i) => `<button type="button" class="btn${i === use ? "" : " sec"}" data-t="${i}" aria-pressed="${i === use}">${t}</button>`).join("")}</div><p class="mut">${use ? _("300 รายการล่าสุด เก็บคนละไม่เกิน 30 รายการ") : _("30 รายการล่าสุด")}</p>${l.length ? `<div class="box rows">${l.map(x => `<div class="per log"><span><b>${esc(x.act)}</b><small>${esc(x.name)} · ${stamp(x.at)}</small></span></div>`).join("")}</div>` : _("<p class=\"mut mid\">ยังไม่มีรายการ</p>")}</main>`);
  $app.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { logTab = +b.dataset.t; route(); });
}
function backup() {
  paint(top(_("สำรองข้อมูล"), "#/me") + `<main><div class="box post"><h2>${_("ดาวน์โหลดข้อมูลเก็บไว้")}</h2><p>${_("ในไฟล์มีรายชื่อผู้ใช้ แอปและลิงก์ ประกาศ และเรื่องที่ครูแจ้ง\n\nไม่รวมข้อมูลใน A-Doc ตรวจข้อสอบ และระบบอื่น")}</p></div><p class="mut">${_("แนะนำเดือนละครั้ง ไฟล์มีอีเมลครู ให้เก็บไว้ในที่ส่วนตัว")}</p><p class="err" id="err" role="alert"></p><button type="button" class="btn" id="save">${_("สำรองข้อมูลตอนนี้")}</button></main>`);
  $("#save").onclick = async e => {
    const b = e.currentTarget; let d; if (!await act(b, async () => d = await api.backup(did("สำรองข้อมูล")))) return; b.disabled = false;
    const f = new File([JSON.stringify({ app: NAME, version: VERSION, savedAt: new Date().toISOString(), ...d }, null, 1)], `Ruk-D-Connect-${today()}.json`, { type: "application/json" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(f), download: f.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
    tell(`<p class="ico">${pic("✅")}</p><h2>${_("สร้างไฟล์แล้ว")}</h2><p>${_("ผู้ใช้ ")}${d.users.length}${_(" คน แอป ")}${d.apps.length}${_(" รายการ ประกาศ ")}${d.posts.length}${_(" เรื่อง เรื่องที่แจ้ง ")}${d.requests.length}${_(" เรื่อง")}</p><p class="mut">${_("ดูไฟล์ในโฟลเดอร์ดาวน์โหลดของเครื่อง")}</p>`);
  };
}
let doneTab = false;
async function requests(live, id) {
  if (id) return requestView(live, id);
  wait(_("การแจ้งเตือน"), "#/me");
  let l; try { l = await within(api.requests()); } catch (e) { if (live()) broken(_("การแจ้งเตือน"), "#/me", "", e); return; }
  if (!live()) return;
  const order = Object.keys(STATES), part = d => l.filter(r => (r.st === "done" && !r.msg) === d);
  l.sort((a, b) => !!b.msg - !!a.msg || order.indexOf(a.st) - order.indexOf(b.st) || b.at - a.at);
  const show = () => {
    paint(top(_("การแจ้งเตือน"), "#/me") + `<main><div class="duo two"><button type="button" class="btn${doneTab ? " sec" : ""}" data-t="0" aria-pressed="${!doneTab}">${_("ยังไม่เสร็จ (")}${part(false).length})</button><button type="button" class="btn${doneTab ? "" : " sec"}" data-t="1" aria-pressed="${doneTab}">${_("ดำเนินการแล้ว (")}${part(true).length})</button></div>${part(doneTab).map(r => `<a class="box post" href="#/requests/${esc(r.id)}">${pill(r.st)}${r.re && r.st === "wait" ? _("<em>แก้ไขแล้วส่งใหม่</em>") : ""}${r.msg ? _("<em>มีข้อความใหม่</em>") : ""}${about(r)}<small>${_("จาก ")}${esc(r.name)}${r.role ? ` (${esc(_(r.role))})` : ""} · ${clock(r.at)}</small><small class="more">${_("แตะเพื่อดูและตอบกลับ")}</small></a>`).join("") || _("<p class=\"mut mid\">ไม่มีเรื่องในหมวดนี้</p>")}</main>`);
    $app.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { doneTab = b.dataset.t === "1"; show(); });
  };
  show();
}
async function requestView(live, id) {
  const T = _("รายละเอียดเรื่องที่แจ้ง"); wait(T, "#/requests");
  let r; try { r = await within(api.request(id)); } catch (e) { if (live()) broken(T, "#/requests", "", e); return; }
  if (!live()) return; if (!r) return go("#/requests");
  if (r.msg) within(api.sawMsg(id)).then(checkBadges).catch(console.warn);
  const kid = r.role === KID, b = (s, c) => `<button type="button" class="btn ${c}" data-s="${s}"${r.st === s ? " disabled" : ""}>${_(STATES[s])}</button>`;
  paint(top(T, "#/requests") + `<main><article class="box post">${pill(r.st)}${about(r)}<small>${_("จาก ")}${esc(r.name)}${r.role ? ` (${esc(_(r.role))})` : ""}${kid ? "" : "<br>" + esc(r.mail)}<br>${clock(r.at)}</small>${talk(r)}</article>${kid ? `<label>${_("บันทึกของแอดมิน (ไม่บังคับ)")}<textarea id="msg" rows="3" maxlength="1000"></textarea></label><p class="mut">${_("นักเรียนใช้รหัสกลาง จึงไม่เห็นข้อความตอบกลับ")}</p><p class="err" id="err" role="alert"></p>` : `<label>${_("ข้อความถึงผู้แจ้ง")}<textarea id="msg" rows="3" maxlength="1000" placeholder="${_("เห็นเฉพาะผู้แจ้งกับแอดมิน")}"></textarea></label><p class="err" id="err" role="alert"></p><button type="button" class="btn sec" data-s="">${_("ส่งข้อความอย่างเดียว")}</button><div class="fld">${_("เปลี่ยนสถานะ ข้อความที่พิมพ์ไว้จะส่งไปด้วย")}</div>`}<div class="duo two">${b("doing", "sec")}${b("done", "")}</div>${kid ? "" : b("back", "del")}</main>`); watch($("main"));
  $app.querySelectorAll("[data-s]").forEach(x => x.onclick = async () => {
    const s = x.dataset.s, t = val("msg");
    if (!t && (!s || s === "back")) return flaw($("#msg"), s ? _("พิมพ์ข้อความบอกผู้แจ้งว่าต้องแก้อะไร") : _("พิมพ์ข้อความก่อน"));
    if (await act(x, () => api.reply(id, s || r.st, { n: me.name, s, t, at: Date.now() }, kid || r.mail === user.email, did(`ตอบเรื่อง “${topic(r.title)}” ของ ${r.name}${s ? ": " + STATES[s] : ""}`)))) { saved(s ? _("บันทึกแล้ว") : _("ส่งแล้ว")); if (live()) { checkBadges(); route(); } }
  });
}
async function postForm(live, id) {
  let p = { title: "", body: "", pin: false, ack: true, end: "", to: "tch" }; const T = id ? _("แก้ไขประกาศ") : _("เขียนประกาศ");
  if (id) { wait(T, "#/posts"); try { p = (await getPosts()).find(x => x.id === id); } catch (e) { if (live()) broken(T, "#/posts", "", e); return; } if (!live()) return; if (!p) return go("#/posts"); }
  paint(top(T, "#/posts") + `<main><div class="fld">${_("ส่งถึง")}<div class="chips" role="radiogroup" aria-label="${_("ส่งถึง")}">${Object.entries(TO).map(([k, n]) => `<label><input type="radio" name="to" value="${k}"${(p.to || "tch") === k ? " checked" : ""}><span>${_(n)}</span></label>`).join("")}</div></div><label>${_("หัวข้อ")}<input id="title" maxlength="100" autocomplete="off" value="${esc(p.title)}"></label><label>${_("รายละเอียด")}<textarea id="body" rows="5" maxlength="2000">${esc(p.body)}</textarea></label><p class="mut">${_("วางลิงก์ที่ขึ้นต้นด้วย https:// ได้ กดเปิดได้เลย")}</p>${toggle("pin", _("ปักหมุด"), _("อยู่บนสุดและขึ้นที่หน้าหลักก่อนเรื่องอื่น"), p.pin)}${toggle("ack", _("ให้ครูกดรับทราบ"), _("แอดมินดูได้ว่าใครรับทราบแล้ว"), p.ack)}<label>${_("แสดงถึงวันที่ (ไม่บังคับ)")}<input id="end" type="date" min="${today()}" value="${esc(p.end || "")}"></label><p class="mut">${_("เลยวันนี้แล้วจะไม่เห็นประกาศ เว้นว่างไว้คือแสดงตลอด")}</p><p class="err" id="err" role="alert"></p><button class="btn" id="save">${id ? _("บันทึก") : _("ลงประกาศ")}</button></main>`); watch($("main"));
  const to = () => $("[name=to]:checked").value, fit = () => $("#ack").closest("label").hidden = to() === "stu"; $app.querySelectorAll("[name=to]").forEach(x => x.onchange = fit); fit();
  $("#save").onclick = async e => { const b = e.currentTarget, v = { title: val("title"), body: val("body"), pin: $("#pin").checked, ack: to() !== "stu" && $("#ack").checked, end: val("end"), to: to() }; if (!v.title) return flaw($("#title"), _("กรอกหัวข้อ")); if (await act(b, () => api.savePost(id, v, did((id ? "แก้ไข" : "ลง") + "ประกาศ " + v.title + (id ? changed({ title: "หัวข้อ", body: "รายละเอียด", pin: "ปักหมุด", ack: "รับทราบ", end: "วันหมดอายุ", to: "ส่งถึง" }, { to: "tch", ...p }, v) : ""))))) { saved(id ? _("บันทึกแล้ว") : _("ลงประกาศแล้ว")); cache.posts = null; if (live()) go("#/posts"); } };
}
async function apps(live) {
  wait(_("จัดการแอป"), "#/me");
  let l; try { l = await getApps(true); } catch (e) { if (live()) broken(_("จัดการแอป"), "#/me", "", e); return; }
  if (!live()) return;
  paint(top(_("จัดการแอป"), "#/me") + `<main><div class="head"><div><h2>${_("แอปทั้งหมด")}</h2><p class="mut">${howMany(l.length)}${_(" กดลูกศรเพื่อเรียงลำดับในกลุ่ม")}</p></div><a class="btn" href="#/app">${_("เพิ่มแอป")}</a></div>${l.length ? '<div class="box all" id="list"></div>' : _("<p class=\"mut\">ยังไม่มีแอป เริ่มจาก 5 แอปที่ตกลงกันไว้ แล้วใส่ลิงก์ทีหลังได้</p><p class=\"err\" id=\"err\" role=\"alert\"></p><button class=\"btn\" id=\"seed\">เพิ่ม 5 แอปเริ่มต้น</button>")}</main>`);
  const list = $("#list"), group = i => l.filter(a => a.group === i);
  const arrow = (a, d, off) => `<button type="button" class="mv" data-id="${esc(a.id)}" data-d="${d}" aria-label="${tr("เลื่อน", "Move")} ${esc(called(a))} ${d < 0 ? _("ขึ้น") : _("ลง")}"${off ? " disabled" : ""}>${d < 0 ? "▲" : "▼"}</button>`;
  const show = () => { list.innerHTML = GROUPS.map(([n, dot], i) => { const g = group(i); return g.length ? `<div class="gh"><i style="background:${dot}"></i>${_(n)}<em>${howMany(g.length)}</em></div>${g.map((a, k) => `<div class="sys"><a href="#/app/${esc(a.id)}">${icon(a)}<span><b>${esc(called(a))}</b>${!a.show ? _("<small>ซ่อนอยู่</small>") : ""}${!safe(a.link) ? _("<small class=\"err\">ยังไม่ได้ใส่ลิงก์</small>") : ""}<small>${_("แตะเพื่อแก้ไข")}</small></span></a>${g.length > 1 ? arrow(a, -1, !k) + arrow(a, 1, k === g.length - 1) : ""}</div>`).join("")}` : ""; }).join(""); };
  if (list) {
    show(); settle(); let busy = false;
    list.onclick = async e => {
      const b = e.target.closest(".mv"); if (!b || busy) return;
      const d = +b.dataset.d, a = l.find(x => x.id === b.dataset.id), g = group(a.group), k = g.indexOf(a), other = g[k + d]; if (!other) return;
      g[k] = other; g[k + d] = a;
      const all = GROUPS.flatMap(($_, i) => i === a.group ? g : group(i)), change = all.map((x, i) => [x.id, i + 1]).filter(([id, n]) => l.find(x => x.id === id).order !== n);
      busy = true; const ok = await act(b, () => api.orderApps(change, did(`เรียงลำดับแอป ${a.name}`))); busy = false;
      if (!ok) return;
      l = all.map((x, i) => ({ ...x, order: i + 1 })); cache.apps = l;
      if (!live()) return;
      show(); const mv = [...list.querySelectorAll(".mv")].filter(x => x.dataset.id === a.id); (mv.find(x => +x.dataset.d === d && !x.disabled) || mv.find(x => !x.disabled)).focus({ preventScroll: true });
    };
  }
  if ($("#seed")) $("#seed").onclick = async e => { if (await act(e.currentTarget, () => api.saveApps(START, did("เพิ่ม 5 แอปเริ่มต้น")))) { cache.apps = null; if (live()) route(); } };
}
async function appForm(live, id) {
  let a = { name: "", link: "", group: 0, icon: "🏫", color: "b", pc: false, show: true, order: 0 }; const T = id ? _("แก้ไขแอป") : _("เพิ่มแอป");
  if (id || !cache.apps) { wait(T, "#/apps"); let l; try { l = await getApps(); } catch (e) { if (live()) broken(T, "#/apps", "", e); return; } if (!live()) return; if (id) { a = l.find(x => x.id === id); if (!a) return go("#/apps"); } }
  if (!id) a.order = Math.max(0, ...cache.apps.map(x => x.order || 0)) + 1;
  const icons = ICONS.includes(a.icon) ? ICONS : [a.icon, ...ICONS];
  const pick = (n, l, v, cls) => `<div class="picks" role="radiogroup">${l.map(([k, t]) => `<label title="${esc(t)}"><input type="radio" name="${n}" value="${esc(k)}" aria-label="${esc(t)}"${k === v ? " checked" : ""}><span class="${cls ? "t-" + k : ""}">${cls ? "" : drawn(k) ? icon({ icon: k }) : pic(k)}</span></label>`).join("")}</div>`;
  paint(top(T, "#/apps") + `<main><div id="demo" class="demo"></div><label>${_("ชื่อภาษาไทย")}<input id="name" maxlength="30" autocomplete="off" value="${esc(a.name)}"></label><label>${_("ชื่อภาษาอังกฤษ")}<input id="en" maxlength="30" autocomplete="off" spellcheck="false" value="${esc(a.en || "")}"></label><label>${_("ลิงก์")}<input id="link" type="url" inputmode="url" maxlength="1000" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${_("วางลิงก์ที่ขึ้นต้นด้วย https://")}" value="${esc(a.link)}"></label><label>${_("กลุ่มงาน")}${sel("group", GROUPS.map((g, i) => [i, _(g[0])]), a.group)}</label><div class="fld">${_("รูปไอคอน")}${pick("icon", icons.map(i => [i, i]), a.icon)}</div><div class="fld" id="tint">${_("สีพื้น")}${pick("color", COLORS, a.color, 1)}</div>${toggle("pc", _("ป้าย “เหมาะกับคอม”"), _("แสดงใต้ไอคอน"), a.pc)}${toggle("show", _("แสดงบนหน้าหลัก"), _("ปิดเพื่อซ่อนชั่วคราวโดยไม่ต้องลบ"), a.show)}<p class="err" id="err" role="alert"></p><button class="btn" id="save">${_("บันทึก")}</button>${id ? _("<button class=\"btn del\" id=\"drop\">ลบแอปนี้</button><p class=\"mut mid\">ลบเฉพาะไอคอนใน รัก D Connect ข้อมูลในระบบเดิมยังอยู่</p>") : ""}</main>`); watch($("main"));
  const read = () => ({ name: val("name"), en: val("en"), link: val("link"), group: +val("group"), icon: $("[name=icon]:checked").value, color: $("[name=color]:checked").value, pc: $("#pc").checked, show: $("#show").checked, order: a.order || 0 });
  const demo = () => { const v = read(), u = safe(v.link); $("#tint").hidden = !!drawn(v.icon); $("#demo").innerHTML = [v.name || _("ชื่อแอป"), v.en || "App name"].map(n => `<div class="ap">${icon(v, u && !inside(u))}<b>${esc(n)}</b>${v.pc ? _("<em>เหมาะกับคอม</em>") : ""}</div>`).join(""); };
  $("main").oninput = demo; demo();
  $("#save").onclick = async e => { const b = e.currentTarget, v = read(); if (!v.name) return flaw($("#name"), _("กรอกชื่อภาษาไทย")); if (!v.en) return flaw($("#en"), _("กรอกชื่อภาษาอังกฤษ")); if (v.link && !safe(v.link)) return flaw($("#link"), _("ลิงก์ต้องขึ้นต้นด้วย https:// และไม่มีเว้นวรรค")); if (await act(b, () => api.saveApp(id, v, did((id ? "แก้ไข" : "เพิ่ม") + "แอป " + v.name + (id ? changed({ name: "ชื่อ", en: "ชื่ออังกฤษ", link: "ลิงก์", group: "กลุ่มงาน", icon: "ไอคอน", color: "สี", pc: "ป้ายเหมาะกับคอม", show: "การแสดง" }, a, v) : ""))))) { saved(_("บันทึกแล้ว")); cache.apps = null; if (live()) go("#/apps"); } };
  if ($("#drop")) $("#drop").onclick = async e => { const b = e.currentTarget; if (await ask(`<h2>${_("ลบ ")}${esc(called(a))}?</h2><p>${_("ลบเฉพาะไอคอน ข้อมูลในระบบเดิมยังอยู่")}</p>`, [[_("ลบ"), "del"], [_("ยกเลิก"), "sec"]]) === 0 && await act(b, () => api.dropApp(id, did(`ลบแอป ${a.name}`)))) { saved(_("ลบแล้ว")); cache.apps = null; if (live()) go("#/apps"); } };
}

/* ---------- ผลการตรวจเขตฯ: นักเรียนรายงาน ครูอ่านผล แอดมินจัดการ ---------- */
const COUNCIL = "สภานักเรียน", KID = "นักเรียน";
const FACE = { ok: ["สะอาด", "s-done", "#1c7a45", sv('<circle cx="12" cy="12" r="9.500"/><path d="M7.500 12.500l3 3 6-6.500"/>')], fix: ["ควรปรับปรุง", "bad2", "#c9253a", sv('<path d="M12 3L2.500 20h19z"/><path d="M12 10v4.500M12 17.300v.01"/>')] };
const mark = s => `<em class="${FACE[s][1]}">${_(FACE[s][0])}</em>`, cls = z => (z.rooms || []).map(r => tr("ม.", "M.") + r).join(", ") || _("ยังไม่กำหนดห้อง");
const hm = ms => { const d = thai(ms), z = n => String(n).padStart(2, "0"); return tr(`${z(d.getUTCHours())}.${z(d.getUTCMinutes())} น.`, `${z(d.getUTCHours())}:${z(d.getUTCMinutes())}`); };
const byRoom = l => [...l].sort((a, b) => (a.rooms?.[0] || "9").localeCompare(b.rooms?.[0] || "9") || a.name.localeCompare(b.name, "th"));
const zones = async () => byRoom(await within(api.zones())), byZone = (l, t) => Object.fromEntries(l.filter(c => c.r === t).map(c => [c.zone, c]));
const inspect = async () => { const d = today(), [z, c] = await Promise.all([zones(), within(api.checks(d, d))]); return [z, byZone(c, "am"), byZone(c, "pm"), c]; };
const TURN = { am: "รอบเช้า", pm: "รอบเย็น" }, both = async t => { const [z, a, p] = await inspect(); return [z, t === "am" ? a : p]; };
const cut = id => { const [z, t] = id.split("_"); return [z, TURN[t] ? t : nowTurn()]; }; // หน้าของเขตใช้ลิงก์แบบ เขต_รอบ
const turns = (l, now, no) => `<div class="seg two2 tn" style="grid-template-columns:repeat(${l.length},1fr)">${l.map(([k, n]) => `<button type="button" data-t="${k}" aria-pressed="${k === now}"${k === no ? " disabled" : ""}>${n}</button>`).join("")}</div>`;
const prog = (z, c, t) => { const n = z.filter(x => c[x.id]).length; return `<div class="box pad"><b>${`${t} · ${tr(`ตรวจแล้ว ${n} จาก ${z.length} เขต`, `${n} of ${z.length} checked`)}`}</b><div class="bar"><i style="width:${z.length ? n / z.length * 100 : 0}%"></i></div></div>`; };
const dayLine = d => new Date(d + "T12:00:00+07:00").toLocaleDateString(tr("th-TH", "en-GB"), { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/* นักเรียน */
async function stuHome(live) {
  if (!cache.posts) wait(KIDNAME, "", "#/");
  let posts; try { posts = await getPosts(); } catch (e) { if (live()) broken(KIDNAME, "", "#/", e); return; }
  if (!live()) return; const p = current(posts)[0], soon = (n, c) => `<section class="box grp shut" style="--g:${c}"><div class="gh"><i style="background:${c}"></i>${n}<em>${_("เร็ว ๆ นี้")}</em></div></section>`;
  paint(`<header class="hd">${brand()}</header><main class="home"><div class="day">${face()}<span><b><span data-hi></span>${tr("", " Students")}</b><span class="pill">${_(COUNCIL)}</span><small></small></span></div>
${p ? `<a class="box news" href="#/news">${icon({ icon: "📣" }, 0, "s")}<span><b>${esc(p.title)}</b><small>${esc(p.body)}</small></span>${p.pin ? _("<em>ปักหมุด</em>") : fresh(p.at) ? _("<em>ใหม่</em>") : ""}</a>` : ""}
<section class="box grp" style="--g:#5c9c1f"><div class="gh"><i style="background:#5c9c1f"></i>${_("กิจการนักเรียน")}<em>${howMany(1)}</em></div><div class="g4"><a class="ap" href="#/zones">${icon({ icon: "leaf" })}<b>${_("รายงานการตรวจเขตพื้นที่")}</b></a></div></section>${soon(_("เวลาเรียน"), "#2f7be8")}${soon(_("คะแนนพฤติกรรม"), "#7a4fd6")}</main>`, "#/"); setDay(); $(".day").onclick = heart;
}
async function stuNews(live) {
  const T = _("ประกาศ"); wait(T, "#/"); let l; try { l = current(await getPosts(true)); } catch (e) { if (live()) broken(T, "#/", "", e); return; }
  if (!live()) return;
  paint(top(T, "#/") + `<main>${l.map(p => `<article class="box post"><small>${when(p.at)}${p.pin ? _("<em>ปักหมุด</em>") : ""}${fresh(p.at) ? _("<em>ใหม่</em>") : ""}</small><h2>${esc(p.title)}</h2>${p.body ? `<p>${links(p.body)}</p>` : ""}</article>`).join("") || _("<p class=\"mut mid\">ยังไม่มีประกาศ</p>")}</main>`);
}
function stuMe() {
  paint(top(_("ฉัน")) + `<main class="fill"><div class="box who">${face(1)}<span><b>${_(COUNCIL)}</b><small>${_("เข้าด้วยรหัสกลาง")}</small><em>${_("ผู้รายงานเขต")}</em></span></div><div class="box grp mn"><div class="g4"><a class="ap" href="#/request/me">${icon({ icon: "🛠️" })}<b>${_("แจ้งปัญหา")}</b></a><button type="button" class="ap" id="pin">${icon({ icon: "📱" })}<b>${_("การเพิ่มแอปไปยังหน้าจอ")}</b></button></div></div><button class="btn sec" id="bye">${_("ออกจากระบบ")}</button><p class="by">version ${VERSION}</p></main>`, "#/me");
  $("#pin").onclick = () => tell(_("<h2>เพิ่มไอคอนไว้หน้าจอมือถือ</h2>") + PIN);
  $("#bye").onclick = async () => { if (await ask(`<h2>${_("ออกจากระบบ")}?</h2><p>${_("เข้าใหม่ต้องใส่รหัสอีกครั้ง")}</p>`, [[_("ออกจากระบบ"), "del"], [_("ยกเลิก"), "sec"]]) === 0) try { await within(api.leave()); history.replaceState(null, "", "#/"); } catch (e) { tell(`<p>${why(e)}</p>`); } };
}
async function zoneList(live) {
  const T = _("รายงานการตรวจเขตพื้นที่"); wait(T, "#/"); if (nowTurn() === "am") kidTurn = "am"; let z, c; try { [z, c] = await both(kidTurn); } catch (e) { if (live()) broken(T, "#/", "", e); return; }
  if (!live()) return; const early = nowTurn() === "am";
  paint(top(T, "#/") + `<main>${z.length ? turns(Object.entries(TURN).map(([k, n]) => [k, _(n)]), kidTurn, early && "pm") + (early ? `<p class="mut mid">${_("รอบเย็นเปิดให้ส่งหลังเที่ยง")}</p>` : "") + prog(z, c, _(TURN[kidTurn])) + `<div class="box zl">${z.map(x => { const r = c[x.id]; return `<a class="zn" href="#/${r ? "seen" : "send"}/${esc(x.id)}_${kidTurn}"><span><b>${esc(x.name)}</b><small>${esc(cls(x))}${r ? " · " + hm(r.ed || r.at) : ""}</small></span>${r ? mark(r.s) : `<em class="s-wait">${_("ยังไม่ตรวจ")}</em>`}</a>`; }).join("")}</div>` : `<p class="mut mid">${_("ยังไม่มีเขต ให้ครูเพิ่มเขตก่อน")}</p>`}</main>`); settle();
  $app.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { kidTurn = b.dataset.t; route(); });
}
async function zoneSeen(live, key) {
  const [id, t] = cut(key);
  const T = _("ผลตรวจ"), kid = state === "stu", back = kid ? "#/zones" : "#/zone"; wait(T, back); let z, c; try { [z, c] = await both(t); } catch (e) { if (live()) broken(T, back, "", e); return; }
  if (!live()) return; const x = z.find(a => a.id === id), r = c[id]; if (!x || !r) return go(back);
  paint(top(T, back) + `<main><div class="box post"><h2>${esc(x.name)}</h2><small>${_("ผู้รับผิดชอบ ")}${esc(cls(x))}</small><p class="mk">${_(TURN[t])} ${mark(r.s)}</p><p>${esc(r.t || _("ไม่มีหมายเหตุ"))}</p><small>${_(COUNCIL)} · ${hm(r.at)}${r.ed ? _(" · แก้ไขล่าสุด ") + hm(r.ed) : ""}</small></div><p class="err" id="err" role="alert"></p>${kid ? `<a class="btn" href="#/send/${esc(key)}">${_("แก้ไข")}</a><p class="mut mid">${_("แก้ไขได้ภายในวันนี้")}</p>` : `<button type="button" class="btn del" id="undo">${_("ยกเลิกผลนี้")}</button><p class="mut mid">${_("เขตนี้จะกลับเป็น “ยังไม่ตรวจ” ให้ส่งใหม่ได้")}</p>`}</main>`);
  if ($("#undo")) $("#undo").onclick = async e => { const b = e.currentTarget; if (await ask(`<h2>${_("ยกเลิกผลนี้")}?</h2><p>${_("นักเรียนต้องตรวจเขตนี้ใหม่")}</p>`, [[_("ยกเลิกผล"), "del"], [_("ไม่ยกเลิก"), "sec"]]) === 0 && await act(b, () => api.dropCheck(r.id, did(`ยกเลิกผลตรวจ ${x.name} ${TURN[t]} (${FACE[r.s][0]})`)))) { saved(_("ยกเลิกผลแล้ว")); if (live()) go(back); } };
}
async function zoneSend(live, key) {
  const [id, t] = cut(key); if (t === "pm" && nowTurn() === "am") return go("#/zones");
  wait(_("ส่งผลตรวจ"), "#/zones"); let z, c; try { [z, c] = await both(t); } catch (e) { if (live()) broken(_("ส่งผลตรวจ"), "#/zones", "", e); return; }
  if (!live()) return; const x = z.find(a => a.id === id), old = c[id], day = today(); if (!x) return go("#/zones");
  paint(top(old ? _("แก้ไขผลตรวจ") : _("ส่งผลตรวจ"), "#/zones") + `<main><div class="box pad"><h2>${esc(x.name)} · ${_(TURN[t])}</h2><p class="mut">${_("ผู้รับผิดชอบ ")}${esc(cls(x))}</p></div><div class="fld">${_("ผลการตรวจ")}<div class="sc" role="radiogroup" aria-label="${_("ผลการตรวจ")}">${Object.entries(FACE).map(([k, f]) => `<label style="--c:${f[2]}"><input type="radio" name="s" value="${k}"${old?.s === k ? " checked" : ""}><span>${f[3]}${_(f[0])}</span></label>`).join("")}</div></div><label>${_("หมายเหตุ (ไม่บังคับ)")}<textarea id="note" rows="3" maxlength="300" placeholder="${_("เช่น มีขยะข้างบันได")}">${esc(old?.t || "")}</textarea></label><p class="err" id="err" role="alert"></p><button type="button" class="btn" id="save">${old ? _("บันทึกการแก้ไข") : _("ส่งผลตรวจ")}</button>${old ? "" : `<p class="mut mid">${_("กดผิดแก้ไขได้ภายในวันนี้")}</p>`}</main>`); watch($("main"));
  $("#save").onclick = async e => {
    const b = e.currentTarget, s = $("[name=s]:checked")?.value, note = val("note"); if (!s) return flaw($(".sc"), _("เลือกผลการตรวจ"));
    if (await ask(`<h2>${old ? _("บันทึกการแก้ไข?") : _("ส่งผลตรวจ?")}</h2><p>${esc(x.name)} · ${_(TURN[t])}: ${_(FACE[s][0])}</p>`, [[old ? _("บันทึก") : _("ส่งเลย")], [_("กลับไปแก้"), "sec"]]) !== 0) return;
    if (today() !== day) { form = null; return route(); }
    let gone = false; const ok = await act(b, async () => { try { await api.saveCheck(day, x, { s, t: note }, old, t); } catch (er) { if (!old && denied(er) && (await api.checks(day, day)).some(k => k.zone === id && k.r === t)) gone = true; else throw er; } });
    if (gone) { form = null; await tell(`<h2>${_("เขตนี้มีคนส่งผลแล้ว")}</h2><p>${_("เปิดดูผลเดิมได้ ถ้าไม่ถูกต้องให้กดแก้ไข")}</p>`); if (live()) go("#/seen/" + key); return; }
    if (ok) { saved(old ? _("บันทึกแล้ว") : _("ส่งแล้ว")); if (live()) go("#/zones"); }
  };
}

/* ครู: วันนี้อยู่บนสุดไว้อ่านหน้าเสาธง */
let past = null, monthly = false; // ผลก่อนวันนี้ โหลดครั้งเดียวแล้วจำไว้
const shift = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const since = m => { const d = today(); return m ? d.slice(0, 8) + "01" : shift(d, -((new Date(d + "T12:00:00Z").getUTCDay() + 6) % 7)); };
async function history_(from) { // ผลตั้งแต่ from ถึงเมื่อวาน
  const d = today(); if (!past || past.day !== d || past.from > from) past = { day: d, from, l: from < d ? await within(api.checks(from, shift(d, -1))) : [] };
  return past.l.filter(c => c.day >= from);
}
const tally = (z, l) => z.map(x => { const k = l.filter(c => c.zone === x.id); return { ...x, d: k.length, v: k.filter(c => c.s === "ok").length }; }).sort((a, b) => (b.d ? b.v / b.d : -1) - (a.d ? a.v / a.d : -1));
async function result(live) {
  const T = called(ZONEAPP); wait(T, "#/"); let z, am, pm, now; try { [z, am, pm, now] = await inspect(); } catch (e) { if (live()) broken(T, "#/", "", e); return; }
  if (!live()) return; if (!z.length) return paint(top(T, "#/") + `<main><p class="mut mid">${_("ยังไม่มีเขต")}</p>${me.admin ? `<a class="btn" href="#/zones">${_("เพิ่มเขต")}</a>` : ""}</main>`);
  let c = {};
  const row = x => { const r = c[x.id], b = `<span><b>${esc(cls(x))} · ${esc(x.name)}</b>${r ? `${r.t ? `<small>${esc(r.t)}</small>` : ""}<small>${_(COUNCIL)} · ${hm(r.at)}${r.ed ? _(" · แก้ไข ") + hm(r.ed) : ""}</small>` : ""}</span>`; return r && me.admin && tview !== "old" ? `<a class="zn" href="#/seen/${esc(x.id)}_${tview}">${b}</a>` : `<div class="zn">${b}</div>`; };
  const part = (t, k, f) => { const l = z.filter(f); return l.length ? `<div class="box day2 ${k}"><h2>${t}<span>${tr(l.length + " เขต", l.length)}</span></h2>${l.map(row).join("")}</div>` : ""; };
  paint(top(T, "#/") + `<main>${turns([["old", _("เย็นวันก่อน")], ["am", _("เช้าวันนี้")], ["pm", _("เย็นวันนี้")]], tview)}<div id="day" class="stk"></div>
<h2 class="h18 gap">${_("สรุปย้อนหลัง")}</h2><div class="seg two2"><button type="button" data-w="">${_("สัปดาห์นี้")}</button><button type="button" data-w="1">${_("เดือนนี้")}</button></div><div class="box zl" id="sum" aria-live="polite"></div><p class="err" id="err" role="alert"></p><button type="button" class="btn" id="xls">${_("ดาวน์โหลดเป็น Excel")}</button><p class="mut mid">${_("ในไฟล์มี วันนี้ สัปดาห์นี้ เดือนนี้ และรายละเอียดทุกครั้ง")}</p></main>`);
  const daily = async () => {
    const v = tview, box = $("#day"); $app.querySelectorAll("[data-t]").forEach(b => b.setAttribute("aria-pressed", b.dataset.t === v)); let d = today();
    if (v === "old") { // รอบเย็นล่าสุดก่อนวันนี้ ย้อนได้ 7 วัน เผื่อวันหยุดยาว
      box.innerHTML = `<p class="mut mid">${_("กำลังโหลด…")}</p>`; let l; try { l = (await history_(shift(d, -7))).filter(k => k.r === "pm"); } catch (e) { console.warn(e); if (live() && v === tview) box.innerHTML = `<p class="err mid">${why(e)}</p>`; return; }
      if (!live() || v !== tview) return; if (!l.length) { box.innerHTML = `<p class="mut mid">${_("ยังไม่มีผลรอบเย็นของวันก่อน")}</p>`; return; }
      d = l.map(k => k.day).sort().pop(); c = byZone(l.filter(k => k.day === d), "pm");
    } else c = v === "am" ? am : pm;
    box.innerHTML = `<div><h2 class="h18">${_(TURN[v === "am" ? "am" : "pm"])}</h2><p class="mut">${dayLine(d)}</p></div>${prog(z, c, _(TURN[v === "am" ? "am" : "pm"]))}${part(_("ควรปรับปรุง"), "f", x => c[x.id]?.s === "fix")}${part(_("สะอาด"), "o", x => c[x.id]?.s === "ok")}${part(_("ยังไม่ตรวจ"), "w", x => !c[x.id])}`; settle();
  };
  $app.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { tview = b.dataset.t; daily(); }); daily();
  const show = async () => {
    const m = monthly, box = $("#sum"); $app.querySelectorAll("[data-w]").forEach(b => b.setAttribute("aria-pressed", !!b.dataset.w === m)); if (!box.innerHTML) box.innerHTML = `<p class="mut mid">${_("กำลังโหลด…")}</p>`;
    let l; try { l = [...await history_(since(m)), ...now]; } catch (e) { console.warn(e); if (live() && m === monthly) box.innerHTML = `<p class="err mid">${why(e)}</p>`; return; }
    if (live() && m === monthly) { box.innerHTML = tally(z, l).map(x => `<div class="zn"><span><b>${esc(cls(x))}</b><small>${esc(x.name)}</small><div class="bar"><i style="width:${x.d ? x.v / x.d * 100 : 0}%"></i></div></span><small>${x.d ? tr(`สะอาด ${x.v} จาก ${x.d} ครั้ง`, `Clean ${x.v} of ${x.d} checks`) : _("ยังไม่มีผล")}</small></div>`).join(""); settle(); }
  };
  $app.querySelectorAll("[data-w]").forEach(b => b.onclick = () => { monthly = !!b.dataset.w; spots[location.hash] = scrollY; show(); }); show();
  $("#xls").onclick = async e => {
    const b = e.currentTarget; let f; const M = since(true), W = since(false);
    if (!await act(b, async () => { const [{ xlsx }, l] = await Promise.all([import("./xlsx.js?v=1"), history_(M < W ? M : W)]); f = xlsx(book(z, { am, pm }, [...l, ...now], M, W)); })) return; b.disabled = false;
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(f), download: `${ZONEAPP.name}-${today()}.xlsx` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); saved(_("สร้างไฟล์ Excel แล้ว"));
  };
}
function book(z, c, l, M, W) { // เนื้อหาไฟล์ Excel เป็นภาษาไทยเสมอ
  const rm = x => (x.rooms || []).map(r => "ม." + r).join(", "), at = ms => { const d = thai(ms), p = n => String(n).padStart(2, "0"); return p(d.getUTCHours()) + "." + p(d.getUTCMinutes()); }, th = d => new Date(d + "T12:00:00+07:00").toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });
  const tab = (name, from) => ({ name, widths: [7, 28, 18, 14, 20, 20], rows: [["ลำดับ", "เขต", "ผู้รับผิดชอบ", "สะอาด (ครั้ง)", "ควรปรับปรุง (ครั้ง)", "ตรวจทั้งหมด (ครั้ง)"], ...tally(z, l.filter(k => k.day >= from)).map((x, i) => [i + 1, x.name, rm(x), x.v, x.d - x.v, x.d])] });
  return [{ name: "วันนี้", widths: [12, 28, 18, 16, 34, 10], rows: [["รอบ", "เขต", "ผู้รับผิดชอบ", "ผล", "หมายเหตุ", "เวลา"], ...["am", "pm"].flatMap(t => z.map(x => { const r = c[t][x.id]; return [TURN[t], x.name, rm(x), r ? FACE[r.s][0] : "ยังไม่ตรวจ", r?.t || "", r ? at(r.at) : ""]; }))] }, tab("สัปดาห์นี้", W), tab("เดือนนี้", M),
    { name: "รายละเอียด", widths: [16, 12, 28, 18, 16, 34, 10], rows: [["วันที่", "รอบ", "เขต", "ผู้รับผิดชอบ", "ผล", "หมายเหตุ", "เวลา"], ...[...l].sort((a, b) => b.day.localeCompare(a.day) || a.at - b.at).map(k => [th(k.day), TURN[k.r], k.name, rm(k), FACE[k.s][0], k.t || "", at(k.at)])] }];
}

/* แอดมิน: รหัสนักเรียนและรายชื่อเขต */
const EYE = sv('<path d="M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>');
const lucky = () => { const a = "abcdefghjkmnpqrstuvwxyz", n = "23456789", r = crypto.getRandomValues(new Uint32Array(8)); return [...r].map((x, i) => (i < 3 ? a : n)[x % (i < 3 ? a : n).length]).join(""); };
const goodCode = v => /^(?=.*[a-z])(?=.*[0-9])[a-z0-9]{8,30}$/.test(v);
async function zoneAdmin(live) {
  const T = _("จัดการผลการตรวจเขตฯ"); wait(T, "#/me"); let z, k; try { [z, k] = await Promise.all([zones(), within(api.secret())]); } catch (e) { if (live()) broken(T, "#/me", "", e); return; }
  if (!live()) return; let show = false;
  paint(top(T, "#/me") + `<main><div class="box pad" id="key"></div>${k ? toggle("open", _("เปิดให้นักเรียนเข้าใช้"), _("ปิดเมื่อรหัสหลุดหรือปิดเทอม"), k.open) : ""}<p class="err" id="err" role="alert"></p><div class="box zl"><div class="head"><h2>${_("เขต")} (${z.length})</h2><a class="btn sec" href="#/zoneform">${_("เพิ่มเขต")}</a></div>${z.map(x => `<a class="zn" href="#/zoneform/${esc(x.id)}"><span><b>${esc(x.name)}</b><small>${_("ผู้รับผิดชอบ ")}${esc(cls(x))}</small></span><span class="ed">${_("แก้ไข")}</span></a>`).join("") || `<p class="mut mid">${_("ยังไม่มีเขต")}</p>`}</div></main>`);
  const key = () => {
    $("#key").innerHTML = `<h2>${_("รหัสนักเรียน")}</h2>` + (k ? `<div class="code"><output>${show ? esc(k.code) : "••••••••"}</output><button type="button" class="eye" aria-label="${show ? _("ซ่อนรหัส") : _("แสดงรหัส")}" aria-pressed="${show}">${EYE}</button></div><div class="duo two"><button type="button" class="btn sec" id="copy">${_("คัดลอก")}</button><button type="button" class="btn" id="change">${_("เปลี่ยนรหัส")}</button></div>` : `<p class="mut">${_("ยังไม่ได้ตั้งรหัส นักเรียนยังเข้าไม่ได้")}</p><button type="button" class="btn" id="change">${_("ตั้งรหัส")}</button>`);
    if (k) { $(".eye").onclick = () => { show = !show; key(); }; $("#copy").onclick = async () => { try { await navigator.clipboard.writeText(k.code); saved(_("คัดลอกรหัสแล้ว")); } catch { show = true; key(); tell(`<p>${_("คัดลอกไม่ได้ ให้จดรหัสที่แสดงแทน")}</p>`); } }; }
    $("#change").onclick = () => newCode(!!k, v => { if (!live()) return; saved(_("ใช้รหัสใหม่แล้ว")); route(); });
  }; key();
  if ($("#open")) $("#open").onchange = async e => { const x = e.target, v = x.checked; if (await act(x, () => api.setOpen(v, did(v ? "เปิดให้นักเรียนเข้าใช้" : "ปิดการเข้าใช้ของนักเรียน")))) { x.disabled = false; saved(v ? _("เปิดให้เข้าใช้แล้ว") : _("ปิดการเข้าใช้แล้ว")); } else x.checked = !v; };
}
function newCode(has, done) {
  const d = document.createElement("dialog");
  d.innerHTML = `<h2>${has ? _("เปลี่ยนรหัส") : _("ตั้งรหัส")}</h2><p>${_("ใช้รหัสที่สุ่มให้ หรือพิมพ์เอง")}</p><input id="nc" class="nc" aria-label="${_("รหัสใหม่")}" value="${lucky()}" maxlength="30" autocomplete="off" autocapitalize="off" spellcheck="false"><p class="mut">${_("ตัวอังกฤษและตัวเลข อย่างน้อย 8 ตัว")}${has ? "<br>" + _("รหัสเดิมจะใช้ไม่ได้ทันที นักเรียนต้องใส่รหัสใหม่ทุกเครื่อง") : ""}</p><p class="err" id="err" role="alert"></p><button type="button" class="btn" id="use">${_("ใช้รหัสนี้")}</button><button type="button" class="btn sec" id="no">${_("ยกเลิก")}</button>`;
  d.onclose = () => d.remove(); document.body.append(d); d.showModal(); const q = s => d.querySelector(s); q("#no").onclick = () => d.close();
  q("#use").onclick = async e => { const v = q("#nc").value.trim().toLowerCase(); if (!goodCode(v)) { q("#err").textContent = _("รหัสต้องมีทั้งตัวอังกฤษและตัวเลข อย่างน้อย 8 ตัว"); return; } if (await act(e.currentTarget, () => api.setCode(v, did(has ? "เปลี่ยนรหัสนักเรียน" : "ตั้งรหัสนักเรียน")))) { d.close(); done(v); } };
}
async function zoneForm(live, id) {
  const T = id ? _("แก้ไขเขต") : _("เพิ่มเขต"), back = "#/zones"; let x = { name: "", rooms: [] };
  if (id) { wait(T, back); try { x = (await zones()).find(a => a.id === id); } catch (e) { if (live()) broken(T, back, "", e); return; } if (!live()) return; if (!x) return go(back); }
  paint(top(T, back) + `<main><label>${_("ชื่อเขต")}<input id="name" maxlength="60" autocomplete="off" placeholder="${_("เช่น หน้าอาคาร 1")}" value="${esc(x.name)}"></label><div class="fld">${_("ผู้รับผิดชอบ (เลือกได้มากกว่า 1 ห้อง)")}<div class="rm">${[1, 2, 3, 4, 5, 6].map(g => `<b>${tr("ม.", "M.")}${g}</b>${[1, 2, 3].map(r => `<label><input type="checkbox" value="${g}/${r}" aria-label="${tr("ม.", "M.")}${g}/${r}"${x.rooms.includes(g + "/" + r) ? " checked" : ""}><span>${_("ห้อง ")}${r}</span></label>`).join("")}`).join("")}</div></div><p class="err" id="err" role="alert"></p><button type="button" class="btn" id="save">${_("บันทึก")}</button>${id ? `<button type="button" class="btn del" id="drop">${_("ลบเขตนี้")}</button>` : ""}</main>`); watch($("main"));
  $("#save").onclick = async e => { const b = e.currentTarget, v = { name: val("name"), rooms: [...$app.querySelectorAll(".rm input:checked")].map(r => r.value) }; if (!v.name) return flaw($("#name"), _("กรอกชื่อเขต")); if (!v.rooms.length) return flaw($(".rm"), _("เลือกห้องที่รับผิดชอบ")); if (await act(b, () => api.saveZone(id, v, did(`${id ? "แก้ไข" : "เพิ่ม"}เขต ${v.name} (${v.rooms.map(r => "ม." + r).join(", ")})`)))) { saved(_("บันทึกแล้ว")); if (live()) go(back); } };
  if (id) $("#drop").onclick = async e => { const b = e.currentTarget; if (await ask(`<h2>${_("ลบเขตนี้")}?</h2><p>${esc(x.name)}</p><p class="mut">${_("ผลตรวจที่ผ่านมายังอยู่ใน Excel")}</p>`, [[_("ลบ"), "del"], [_("ยกเลิก"), "sec"]]) === 0 && await act(b, () => api.dropZone(id, did(`ลบเขต ${x.name}`)))) { saved(_("ลบแล้ว")); if (live()) go(back); } };
}
/* หน้าใส่รหัสของนักเรียน */
function codePage() {
  lastHash = null; paint(top(KIDNAME, "#/") + `<main><div class="mid">${icon({ icon: "leaf" })}<h2>${_("ผู้รายงานเขตพื้นที่")}</h2><p class="mut">${_("ใส่รหัสที่ได้จากครู ใส่ครั้งแรกครั้งเดียว")}</p></div><label>${_("รหัสนักเรียน")}<input id="cd" maxlength="30" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"></label><button type="button" class="btn" id="in">${_("เข้าใช้งาน")}</button></main>`);
  const b = $("#in"), i = $("#cd"); i.onkeydown = e => { if (e.key === "Enter") b.click(); };
  b.onclick = async () => {
    const v = i.value.trim().toLowerCase(), bad = _("รหัสไม่ถูกต้อง ลองใหม่หรือถามครู"); if (!v) return flaw(i, _("ใส่รหัสก่อน")); if (!goodCode(v)) return flaw(i, bad); b.disabled = true;
    try { await within(api.codeIn(v)); } catch (e) { const c = e && e.code || ""; console.warn(c); b.disabled = false; if (i.isConnected) flaw(i, /too-many/.test(c) ? _("ลองผิดหลายครั้ง รอสักครู่แล้วลองใหม่") : /network|timeout/.test(c) ? _("เชื่อมต่อไม่ได้ ตรวจอินเทอร์เน็ต") : /credential|not-found|wrong|invalid|user-disabled/.test(c) ? bad : _("เข้าไม่ได้ ลองใหม่อีกครั้ง")); }
  };
}

/* ---------- เข้าสู่ระบบ ---------- */
const G = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23 12.300c0-.8-.1-1.500-.2-2.300H12v4.500h6.200a5.300 5.300 0 0 1-2.300 3.500v2.900h3.700c2.200-2 3.400-5 3.400-8.600z"/><path fill="#34A853" d="M12 23.500c3.100 0 5.700-1 7.600-2.800l-3.700-2.900c-1 .7-2.300 1.100-3.900 1.100-3 0-5.500-2-6.400-4.700H1.800v3a11.500 11.500 0 0 0 10.200 6.300z"/><path fill="#FBBC05" d="M5.600 14.200a6.900 6.900 0 0 1 0-4.400v-3H1.800a11.500 11.500 0 0 0 0 10.400z"/><path fill="#EA4335" d="M12 5.100c1.700 0 3.200.6 4.400 1.700l3.300-3.300A11.500 11.500 0 0 0 1.800 6.800l3.800 3C6.500 7.100 9 5.100 12 5.100z"/></svg>';
const card = html => { lastHash = null; paint(`<main class="gate"><div class="lg"><span class="lgo glass"><img src="logo.png" alt="${_("ตราโรงเรียนดงสว่างวิทยา")}"></span><h1>${state === "shut" ? KIDNAME : NAME}</h1><p>${_("โรงเรียนดงสว่างวิทยา")}</p><p class="mut area">${_("<span>สำนักงานเขตพื้นที่การศึกษามัธยมศึกษา</span> <span>อุบลราชธานี อำนาจเจริญ</span>")}</p></div><div class="login">${html}</div></main>`); };
function gate() {
  const code = state === "out" && location.hash === "#/student"; setKid(code || state === "shut"); if (code) return codePage();
  if (state === "shut") { card(`<h2>${_("รหัสนี้ใช้ไม่ได้แล้ว")}</h2><p>${_("ครูอาจเปลี่ยนรหัส หรือปิดการเข้าใช้ชั่วคราว")}</p><button type="button" class="btn" id="other">${_("ใส่รหัสใหม่")}</button><button type="button" class="btn sec" id="again">${_("ลองใหม่")}</button>`); $("#other").onclick = async () => { try { history.replaceState(null, "", "#/student"); await within(api.leave()); } catch (e) { tell(`<p>${why(e)}</p>`); } }; $("#again").onclick = () => enter(user); return; }
  if (state === "load") return card(_("<p class=\"mut\" role=\"status\">กำลังเปิด…</p>"));
  if (state === "fail") { card(`<p class="err">${problem}</p><button class="btn" id="again">${_("ลองใหม่")}</button>`); $("#again").onclick = () => user ? enter(user) : start(); return; }
  if (state === "none") {
    card(`<h2>${_("อีเมลนี้ยังไม่มีในรายชื่อ")}</h2><p>${_("คุณเข้าด้วย")}<br><b>${esc(user.email)}</b></p><p class="mut">${_("ถ้ามีหลายอีเมล ลองเข้าด้วยอีเมลที่แจ้งโรงเรียนไว้ หรือติดต่อผู้ดูแลระบบให้เพิ่มชื่อ")}</p><button class="btn" id="other">${_("ใช้อีเมลอื่น")}</button><button class="btn sec" id="again">${_("ลองใหม่")}</button>`);
    $("#other").onclick = () => api.leave(); $("#again").onclick = () => enter(user); return;
  }
  const ua = navigator.userAgent, line = /\bLine\//i.test(ua), inApp = line || /FBAN|FBAV|Instagram|MessengerLite/i.test(ua);
  card(`${inApp ? `<p>${_("หน้านี้เปิดอยู่ในแอปอื่น Google จึงไม่ให้เข้าสู่ระบบ")}</p>${line ? `<a class="btn" href="${esc(location.origin + location.pathname)}?openExternalBrowser=1">${_("เปิดในเบราว์เซอร์")}</a>` : _("<p>ให้เปิดลิงก์นี้ใน Safari หรือ Chrome</p>")}` : `<h2 class="for">${_("สำหรับครู")}</h2><button class="btn ggl" id="in"><i>${G}</i>${_("เข้าสู่ระบบด้วย Google")}</button>`}<p class="err" id="err" role="alert"></p><a class="btn kid" href="#/student">${_("สำหรับนักเรียน")}</a>`);
  if ($("#in")) $("#in").onclick = async e => {
    const b = e.currentTarget, err = $("#err"); b.disabled = true; err.textContent = "";
    try { await api.signIn(); } catch (x) { const c = x && x.code || ""; console.warn(c); err.textContent = /popup-closed|cancelled/.test(c) ? "" : /popup-blocked/.test(c) ? _("เบราว์เซอร์ปิดกั้นหน้าต่าง Google ให้อนุญาตป๊อปอัปแล้วกดอีกครั้ง") : /network/.test(c) ? _("ไม่มีอินเทอร์เน็ต") : /user-disabled/.test(c) ? _("บัญชีนี้ถูกปิดการใช้งาน") : _("เข้าสู่ระบบไม่ได้ ลองใหม่อีกครั้ง"); }
    b.disabled = false;
  };
}
async function enter(u) {
  user = u; me = null; waiting = replies = 0; days = null; cache = { apps: null, posts: null }; past = null; monthly = false;
  if (!u) { state = "out"; return route(); }
  state = "load"; route();
  if (u.stu) {
    try { await within(api.zones()); if (user !== u) return; me = { name: COUNCIL, en: "Student Council", role: KID }; state = "stu"; if (location.hash === "#/student") history.replaceState(null, "", "#/"); }
    catch (e) { if (user !== u) return; console.warn(e); state = denied(e) ? "shut" : "fail"; problem = _("เชื่อมต่อไม่ได้ ตรวจอินเทอร์เน็ต"); }
    return route();
  }
  try { const p = await within(api.person(u.email)); if (user !== u) return; me = p; state = p ? "in" : "none"; if (p) { checkBadges(); visit(); } }
  catch (e) { if (user !== u) return; console.warn(e); state = "fail"; problem = _("อ่านข้อมูลบัญชีไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่"); }
  route();
}
let listening = false;
async function start() {
  state = "load"; route();
  try { api = window.CONNECT_API || await within(import("./firebase.js?v=7")); if (!listening) { listening = true; api.onUser(enter); } }
  catch (e) { console.warn(e); state = "fail"; problem = _("เชื่อมต่อระบบไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่"); route(); }
}

const ADMIN = { people, person: personForm, posts, post: postForm, apps, app: appForm, requests, acks, log: logs, backup, zones: zoneAdmin, zoneform: zoneForm, seen: zoneSeen };
const KIDS = { "": stuHome, news: stuNews, me: stuMe, zones: zoneList, send: zoneSend, seen: zoneSeen };
function route() {
  const n = ++turn, live = () => n === turn, was = !!document.querySelector("dialog.sheet"); document.querySelectorAll("dialog").forEach(d => d.close());
  if (!on()) return gate();
  setKid(state === "stu"); alive();
  if (was && location.hash === lastHash) return; // ปิดแผ่นแล้วหน้าเดิมยังอยู่ ไม่ต้องวาดใหม่
  const [, page = "", id = ""] = location.hash.split("/"); let key = ""; try { key = decodeURIComponent(id); } catch { }
  if (state === "stu" && page !== "request") return (KIDS[page] || stuHome)(live, key);
  if (page !== "zone" && page !== "seen") tview = "am"; // กลับจากหน้าดูผลยังอยู่รอบเดิม
  if (ADMIN[page]) return me.admin ? ADMIN[page](live, key) : go("#/");
  if (page === "zone") return result(live);
  if (page === "news") return news(live);
  if (page === "fav") return favPage(live);
  if (page === "open") return openApp(live, key);
  if (page === "me") return account();
  if (page === "set") return settings();
  if (page === "request") return lastHash !== null && /^(#?\/?|#\/me|#\/mine)$/.test(lastHash) && $("main") ? request(live, lastHash || "#/", null, true) : request(live, key === "me" ? "#/me" : "#/");
  if (page === "resend") return resend(live, key);
  if (page === "mine") return mine(live);
  if (page === "answer") return answer(live, key);
  return home(live);
}
addEventListener("hashchange", async () => { // กดย้อนกลับทั้งที่กรอกค้าง: อยู่หน้าเดิมก่อน แล้วค่อยถาม
  if (!dirty() || location.hash === form.hash) return route();
  history.pushState(null, "", form.hash); if (await leaveForm()) history.back();
});
addEventListener("touchstart", () => { }, { passive: true }); // ให้ iPhone แสดงผลตอนกดปุ่ม
addEventListener("scroll", () => { // เลื่อนลง: ตราและชื่อหายไป แถบล่างย่อลง
  const c = document.documentElement.classList, y = Math.max(0, scrollY), end = y + innerHeight > document.documentElement.scrollHeight - 6;
  c.toggle("low", y > 24); if (Math.abs(y - lastY) > 6 || y < 8) { c.toggle("mini", y > lastY && y > 40 && !end); lastY = y; }
}, { passive: true });
/* ---------- แถบล่างแบบแก้ว: แตะ กดค้าง หรือลากได้ เลนส์เลื่อนแบบสปริงและยืดตามความเร็ว ---------- */
const ALLTABS = [["home", _("หน้าหลัก"), '<path d="M11 3.300a1.600 1.600 0 0 1 2 0l8.400 7c.9.800.4 2.200-.8 2.200H20V19a2 2 0 0 1-2 2h-3.500v-5.500h-5V21H6a2 2 0 0 1-2-2v-6.500h-.6c-1.200 0-1.700-1.400-.8-2.200z"/>', "#/"], ["check", _("เช็คชื่อนักเรียน"), '<path d="M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zm5 7.400l-5.700 6a1.100 1.100 0 0 1-1.600 0l-2.700-2.800a1.100 1.100 0 0 1 1.600-1.500l1.900 2 4.900-5.200a1.100 1.100 0 0 1 1.600 1.500z"/>'], ["news", _("ประกาศ"), '<path d="M17.500 3.200v15.600L9.500 15H9l1 4.400A1.300 1.300 0 0 1 8.700 21H7.600a1.300 1.300 0 0 1-1.300-1L5.200 15H5a2.500 2.500 0 0 1-2.500-2.500v-3A2.500 2.500 0 0 1 5 7h4.500zM19.300 8.200a3.500 3.500 0 0 1 0 5.600z"/>', "#/news"], ["me", _("ฉัน"), '<circle cx="12" cy="7.500" r="4.700"/><path d="M12 14c-5 0-8.500 2.600-8.500 6 0 .8.700 1.500 1.500 1.500h14c.8 0 1.500-.7 1.500-1.500 0-3.400-3.500-6-8.500-6z"/>', "#/me"]];
let TABS = ALLTABS; // นักเรียนมี 2 แท็บ
const nav = Object.assign(document.createElement("nav"), { className: "tabs", hidden: true }); nav.setAttribute("aria-label", _("เมนูหลัก"));
nav.innerHTML = '<div class="glass"></div><div class="br"></div><div class="lens" inert aria-hidden="true"><div class="la"><div class="br"></div></div><div class="lb"><div class="br"></div></div></div>';
const [base, ra, rb] = nav.querySelectorAll(".br"), lens = nav.querySelector(".lens"), calm = matchMedia("(prefers-reduced-motion:reduce)");
const fillTabs = () => { nav.dataset.n = TABS.length; [base, ra, rb].forEach(x => x.innerHTML = TABS.map(([k, n, p]) => `<button type="button" data-t="${k}"><i><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg></i><span>${n}</span></button>`).join("")); };
fillTabs(); document.body.append(nav);
let px = 0, vx = 0, lift = 0, vl = 0, goal = 0, run = false, then = 0, still = 0, size = "", d = null, skip = false;
function setTab(h) {
  if ((state === "stu") !== (TABS !== ALLTABS)) { TABS = state === "stu" ? [ALLTABS[0], ALLTABS[3]] : ALLTABS; fillTabs(); }
  const i = TABS.findIndex(t => h && t[3] === h), was = nav.hidden; nav.hidden = i < 0; document.documentElement.classList.toggle("tabbed", i >= 0); if (i < 0) return;
  goal = i; if (was) { px = i; vx = 0; } base.querySelectorAll("button").forEach((b, k) => { b.classList.toggle("on", k === i); k === i ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"); }); kick();
}
function kick() { still = 0; if (!run) { run = true; then = performance.now(); requestAnimationFrame(tick); } }
function tick(now) {
  const W = nav.offsetWidth, H = nav.offsetHeight; if (!W) { run = false; return; }
  const dt = Math.min(.032, Math.max(.001, (now - then) / 1000)), h = dt / 4, w = (W - 8) / TABS.length, to = d?.on ? d.i : goal; then = now;
  for (let i = 0; i < 4; i++) {
    vx += ((d?.on ? 1000 : 480) * (to - px) - (d?.on ? 53 : 32) * vx) * h; px += vx * h;
    const up = d?.on || Math.abs(to - px) > .06 || Math.abs(vx) > .5 ? 1 : 0; vl += ((up ? 750 : 380) * (up - lift) - (up ? 46 : 33) * vl) * h; lift += vl * h;
  }
  if (calm.matches) { px = to; vx = lift = vl = 0; }
  const L = Math.max(0, Math.min(1.15, lift)), q = Math.min(1, Math.abs(vx) / 9), lw = w * (1 + .2 * L + .2 * q), lh = H - 8 + (24 - 7 * q) * L, c = 4 + px * w + w / 2, x = c - lw / 2, y = (H - lh) / 2;
  lens.style.cssText = `--l:${Math.min(1, L).toFixed(3)};width:${lw}px;height:${lh}px;transform:translate(${x}px,${y}px)`;
  [[ra, 1 + .17 * L], [rb, 1 + .5 * L]].forEach(([e, k]) => e.style.cssText = `left:${-x}px;top:${-y}px;width:${W}px;height:${H}px;transform-origin:${c}px ${H / 2}px;transform:scale(${k})`);
  base.style.maskImage = base.style.webkitMaskImage = `linear-gradient(90deg,#000 ${x + 2}px,#0000 ${x + 3}px,#0000 ${x + lw - 3}px,#000 ${x + lw - 2}px)`;
  const z = W + "|" + H; still = Math.abs(to - px) < .002 && Math.abs(vx) < .01 && Math.abs(lift) < .004 && !d && z === size ? still + 1 : 0; size = z;
  if (still < 20) requestAnimationFrame(tick); else run = false;
}
const spot = e => { const b = nav.getBoundingClientRect(); return Math.max(-.12, Math.min(TABS.length - .88, (e.clientX - b.left - 4) / ((b.width - 8) / TABS.length) - .5)); };
const pick = k => { const h = TABS.find(t => t[0] === k)[3]; kick(); if (h) { if (location.hash === h || h === "#/" && !location.hash) { if (scrollY > 8) scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" }); else route(); } else location.hash = h; } else openCheck(); };
nav.onpointerdown = e => { if (e.button) return; const m = d = { x: e.clientX, i: spot(e), on: false }; m.t = setTimeout(() => { if (d === m) { m.on = true; kick(); } }, 120); };
addEventListener("pointermove", e => { if (!d) return; d.i = spot(e); if (!d.on && Math.abs(e.clientX - d.x) < 5) return; d.on = true; kick(); });
addEventListener("pointerup", () => { if (!d) return; clearTimeout(d.t); const m = d; d = null; if (m.on) { skip = true; setTimeout(() => skip = false, 60); pick(TABS[Math.max(0, Math.min(TABS.length - 1, Math.round(m.i)))][0]); } });
addEventListener("pointercancel", () => { if (d) clearTimeout(d.t); d = null; kick(); });
nav.oncontextmenu = e => e.preventDefault();
nav.onclick = e => { const b = e.target.closest("[data-t]"); if (b && !skip) pick(b.dataset.t); };
new ResizeObserver(kick).observe(nav);
/* ไอคอนขยายเป็นหน้า แล้วหดกลับตอนกดกลับ */
let grown = null;
const cover = (el, back) => {
  const r = el.getBoundingClientRect(), o = document.createElement("div"), a = { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", borderRadius: "16px", opacity: 1 }, b = { left: "0px", top: "0px", width: innerWidth + "px", height: innerHeight + "px", borderRadius: "0px", opacity: 1 };
  o.className = "grow"; document.body.append(o);
  o.animate(back ? [b, { ...a, offset: .85 }, { ...a, opacity: 0 }] : [a, { ...b, offset: .7 }, { ...b, opacity: 0 }], { duration: back ? 380 : 480, easing: "cubic-bezier(.22,1,.36,1)" }).onfinish = () => o.remove();
};
function shrink() { if (!grown || !/^#?\/?$|^#\/me$/.test(location.hash)) return; const el = [...$app.querySelectorAll(".ap")].find(x => x.getAttribute("href") === grown); if (!el && !$(".ap")) return; grown = null; if (el && !calm.matches) requestAnimationFrame(() => cover($(".ic", el), true)); }
let away = 0; // กลับมาเปิดหลังพักไว้เกิน 5 นาที ให้โหลดประกาศและลิงก์ใหม่
/* มีเวอร์ชันใหม่บนเว็บ: โหลดหน้าใหม่เองตอนเปิดแอปหรือกลับมาที่แอป ถ้าไม่ได้พิมพ์อะไรค้างอยู่ (มือถือจำหน้าเก่าไว้ได้นาน) */
const buildOf = t => (t.match(/app\.js\?v=(\d+)/) || [])[1], build = buildOf(document.querySelector('script[src*="app.js?v="]')?.getAttribute("src") || "");
let looked = 0;
async function fresher() {
  if (!build || Date.now() - looked < 6e4) return; looked = Date.now();
  try {
    const n = buildOf(await (await fetch(location.pathname + location.search, { cache: "reload" })).text());
    if (!n || +n <= +build || dirty() || document.querySelector("dialog") || document.activeElement?.matches("input,textarea") || sessionStorage.getItem("dwc-new") === n) return;
    sessionStorage.setItem("dwc-new", n); location.reload(); // จำไว้ว่าโหลดเวอร์ชันนี้แล้ว กันวนซ้ำ
  } catch (e) { console.warn(e); }
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { away = Date.now(); alive(); return; }
  fresher(); visit(); newDay(); const zone = /^#\/zones?$/.test(location.hash) && !me?.admin || location.hash === "#/zone";
  if (on() && away && zone && Date.now() - away > 15e3 && !document.querySelector("dialog")) return route();
  if (on() && away && Date.now() - away > 3e5 && /^#?\/?$|^#\/news/.test(location.hash) && !document.querySelector("dialog")) { cache = { apps: null, posts: null }; if (state === "in") checkBadges(); route(); }
});
$app.addEventListener("click", e => {
  const g = e.target.closest('.ap[href^="#/"]'); if (g && !/^#\/request/.test(g.getAttribute("href")) && !calm.matches) { cover($(".ic", g)); grown = g.getAttribute("href"); }
  const t = e.target.closest("[data-use]"); if (t) return use(t.dataset.use);
  const x = e.target.closest("[data-nolink]"); if (x) return noLink(x.dataset.nolink);
  if (e.target.closest("[data-top]")) scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" });
});
async function openCheck() {
  const a = (cache.apps || []).find(z => z.id === CHECK && z.show), u = a && safe(a.link);
  if (u) { use(a.name); return void open(u, "_blank", "noopener,noreferrer"); }
  if (cache.apps) return noLink(_("เช็คชื่อนักเรียน"));
  try { await getApps(); } catch (err) { return tell(`<p>${why(err)}</p>`); }
  const b = cache.apps.find(z => z.id === CHECK && z.show), v = b && safe(b.link);
  if (v) { use(b.name); location.href = v; } else noLink(_("เช็คชื่อนักเรียน")); // เปิดแท็บใหม่หลังรอโหลดจะถูกเบราว์เซอร์กั้น
}
start(); fresher();
