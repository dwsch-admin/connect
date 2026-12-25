/* เชื่อมต่อ Firebase ของโรงเรียน ค่าในนี้เปิดเผยได้ การป้องกันข้อมูลอยู่ที่กฎของฐานข้อมูล */
import { initializeApp, deleteApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, initializeAuth, inMemoryPersistence } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, collection, query, orderBy, limit, getDocs, writeBatch, serverTimestamp, where, getCount, updateDoc, arrayUnion, increment, deleteField, runTransaction, Timestamp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore-lite.js";

const setup = {
  apiKey: "AIzaSyCHwWYsphsTTVnHlJYCYJXywOiCmdWYzqo",
  authDomain: "dw-exam-a0249.firebaseapp.com",
  projectId: "dw-exam-a0249",
  appId: "1:197765734993:web:2876a4d9580d6d968e4e70"
}, app = initializeApp(setup);
const auth = getAuth(app), db = getFirestore(app);
auth.languageCode = "th";
const USERS = "connect_users", POSTS = "connect_posts", APPS = "connect_apps", ASKS = "connect_requests", ACKS = "connect_acks", STATS = "connect_stats", VISITS = "connect_visits", LOGS = "connect_log", ZONES = "connect_zones", CHECKS = "connect_checks", SECRET = "connect_secret", SWEET = "connect_sweet", SUMS = "connect_sweetsum";
const rows = s => s.docs.map(d => { const v = d.data(); return { ...v, id: d.id, at: v.at ? v.at.toMillis() : 0 }; });

export const onUser = fn => onAuthStateChanged(auth, u => fn(u && (u.providerData.some(p => p.providerId === "google.com") ? { email: (u.email || "").toLowerCase(), photo: u.photoURL || "" } : { email: "student", photo: "", stu: true })));
export const signIn = () => { const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" }); return signInWithPopup(auth, p); };
export const leave = () => signOut(auth);

/* รหัสนักเรียน: 1 รหัส = 1 บัญชีของ Firebase ชื่อบัญชีคำนวณจากรหัส จึงไม่มีรหัสหรือชื่อบัญชีอยู่ในโค้ด
   เอกสาร connect_secret/student อ่านได้เฉพาะแอดมิน เก็บ code, uid ที่ใช้ได้ตอนนี้ และ open
   เปลี่ยนรหัส = สร้างบัญชีใหม่แล้วชี้ uid ไปที่บัญชีนั้น บัญชีเดิมหมดสิทธิ์ทันที */
const mailOf = async code => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("ruk-d:" + code)))].slice(0, 16).map(b => b.toString(16).padStart(2, "0")).join("") + "@student.invalid";
export const codeIn = async code => signInWithEmailAndPassword(auth, await mailOf(code), code);
export const secret = async () => { const d = await getDoc(doc(db, SECRET, "student")); return d.exists() ? d.data() : null; };
export async function setCode(code, n) {
  const side = initializeApp(setup, "code" + Date.now()), a = initializeAuth(side, { persistence: inMemoryPersistence }), mail = await mailOf(code); let uid; // แยกจากบัญชีแอดมินที่เข้าอยู่
  try {
    try { uid = (await createUserWithEmailAndPassword(a, mail, code)).user.uid; }
    catch (e) { if (e.code !== "auth/email-already-in-use") throw e; uid = (await signInWithEmailAndPassword(a, mail, code)).user.uid; } // เคยใช้รหัสนี้แล้ว
  } finally { deleteApp(side).catch(console.warn); }
  const b = writeBatch(db); note(b, n); b.set(doc(db, SECRET, "student"), { code, uid, open: true, at: serverTimestamp() }); await b.commit();
}
export async function setOpen(open, n) { const b = writeBatch(db); note(b, n); b.update(doc(db, SECRET, "student"), { open }); await b.commit(); }

// เขตและผลตรวจ: ผลละ 1 เอกสารต่อเขตต่อรอบ (am เช้า, pm เย็น) รหัสเอกสารคือ วันที่_เขต_รอบ จึงส่งซ้ำไม่ได้
export const zones = async () => rows(await getDocs(collection(db, ZONES)));
export async function saveZone(id, v, n) { const b = writeBatch(db); note(b, n); b.set(id ? doc(db, ZONES, id) : doc(collection(db, ZONES)), v); await b.commit(); }
export async function dropZone(id, n) { const b = writeBatch(db); note(b, n); b.delete(doc(db, ZONES, id)); await b.commit(); }
export const checks = async (from, to) => rows(await getDocs(query(collection(db, CHECKS), where("day", ">=", from), where("day", "<=", to)))).map(c => ({ ...c, r: c.r || "am", ed: c.ed ? c.ed.toMillis() : 0 }));
export const saveCheck = (day, z, v, old, r) => old ? updateDoc(doc(db, CHECKS, old.id), { ...v, ed: serverTimestamp() }) : setDoc(doc(db, CHECKS, day + "_" + z.id + "_" + r), { ...v, r, day, zone: z.id, name: z.name, rooms: z.rooms, at: serverTimestamp() });
export async function dropCheck(id, n) { const b = writeBatch(db); note(b, n); b.delete(doc(db, CHECKS, id)); await b.commit(); }
export async function wipeCheck(id) { const b = writeBatch(db); b.delete(doc(db, CHECKS, id)); await b.commit(); } // นักเรียนล้างผลของวันนี้ เขียน Log ไม่ได้
export const stuPosts = async () => rows(await getDocs(query(collection(db, POSTS), where("to", "in", ["stu", "all"]))));

export const person = async email => { const d = await getDoc(doc(db, USERS, email)); return d.exists() ? d.data() : null; };
export const people = async () => rows(await getDocs(collection(db, USERS)));
// ทุกการแก้ไขของแอดมินบันทึกลง Log พร้อมกันในชุดเดียว: note = { name, act }
const note = (b, n) => n && b.set(doc(collection(db, LOGS)), { name: n.name, act: n.act.slice(0, 200), mail: auth.currentUser.email.toLowerCase(), at: serverTimestamp() });
export async function savePerson(old, email, v, n) {
  const b = writeBatch(db); note(b, n);
  b.set(doc(db, USERS, email), { ...v, at: serverTimestamp() });
  if (old && old !== email) { b.delete(doc(db, USERS, old)); b.delete(doc(db, VISITS, old)); }
  await b.commit();
}
// ครูแก้ได้เฉพาะ 4 ช่องของตัวเอง ช่องที่เว้นว่างลบออก
export async function saveMine(mail, v, n) { const b = writeBatch(db); note(b, n); b.update(doc(db, USERS, mail), { ...Object.fromEntries(["nick", "tel", "line", "en"].map(k => [k, v[k] || deleteField()])), at: serverTimestamp() }); await b.commit(); }
export async function dropPerson(email, n) { const b = writeBatch(db); note(b, n); b.delete(doc(db, USERS, email)); b.delete(doc(db, VISITS, email)); for (let i = 0; i < 8; i++) b.delete(doc(db, SWEET, email, "m", new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() + 1 - i, 1)).toISOString().slice(0, 7))); await b.commit(); }

export const posts = async n => rows(await getDocs(query(collection(db, POSTS), orderBy("at", "desc"), limit(n))));
// แก้ประกาศเดิมใช้เวลาเดิม ลงใหม่ใช้เวลาปัจจุบัน
export async function savePost(id, v, n) { const b = writeBatch(db); note(b, n); id ? b.set(doc(db, POSTS, id), v, { merge: true }) : b.set(doc(collection(db, POSTS)), { ...v, at: serverTimestamp() }); await b.commit(); }
export async function dropPost(id, n) {
  const l = await acks(id), b = writeBatch(db); note(b, n); b.delete(doc(db, POSTS, id));
  for (const a of l.slice(0, 400)) b.delete(doc(db, ACKS, a.id));
  await b.commit();
}
// กดรับทราบ
export const acks = async post => rows(await getDocs(query(collection(db, ACKS), where("post", "==", post))));
export const myAcks = async mail => rows(await getDocs(query(collection(db, ACKS), where("mail", "==", mail)))).map(a => a.post);
export const ack = (post, mail) => setDoc(doc(db, ACKS, post + "_" + mail), { post, mail, at: serverTimestamp() });

// เรื่องที่ครูแจ้ง: เจ้าของเห็นเฉพาะของตัวเอง แอดมินเห็นทั้งหมด
const asks = (...q) => query(collection(db, ASKS), ...q), count = async q => (await getCount(q)).data().count;
export const requests = async () => rows(await getDocs(asks(orderBy("at", "desc"), limit(100))));
export const request = async id => { const d = await getDoc(doc(db, ASKS, id)); return d.exists() ? { ...d.data(), id, at: d.data().at.toMillis() } : null; };
export const myRequests = async mail => rows(await getDocs(asks(where("mail", "==", mail), limit(50))));
export const countWait = async () => { const [a, b] = await Promise.all([count(asks(where("st", "==", "wait"))), count(asks(where("msg", "==", true)))]); return a + b; };
export const countReply = mail => count(asks(where("mail", "==", mail), where("seen", "==", false)));
export const sendRequest = v => setDoc(doc(collection(db, ASKS)), { ...v, st: "wait", seen: true, log: [], at: serverTimestamp() });
export const resend = (id, v) => updateDoc(doc(db, ASKS, id), { ...v, st: "wait", seen: true, re: true, msg: false });
export async function reply(id, st, entry, seen, n) { const b = writeBatch(db); note(b, n); b.update(doc(db, ASKS, id), { st, seen, msg: false, log: arrayUnion(entry) }); await b.commit(); }
export const answer = (id, entry, msg) => updateDoc(doc(db, ASKS, id), { seen: true, msg, log: arrayUnion(entry) });
export const sawMsg = id => updateDoc(doc(db, ASKS, id), { msg: false });
export async function sawReplies(ids) { const b = writeBatch(db); for (const id of ids) b.update(doc(db, ASKS, id), { seen: true }); await b.commit(); }

export const apps = async () => rows(await getDocs(collection(db, APPS)));
export async function saveApp(id, v, n) { const b = writeBatch(db); note(b, n); b.set(id ? doc(db, APPS, id) : doc(collection(db, APPS)), v); await b.commit(); }
export async function saveApps(list, n) { const b = writeBatch(db); note(b, n); for (const [id, v] of list) b.set(doc(db, APPS, id), v); await b.commit(); }
// บันทึกเฉพาะลำดับ ไม่ทับข้อมูลอื่นของระบบ
export async function orderApps(list, n) { const b = writeBatch(db); note(b, n); for (const [id, order] of list) b.update(doc(db, APPS, id), { order }); await b.commit(); }
export async function dropApp(id, n) { const b = writeBatch(db); note(b, n); b.delete(doc(db, APPS, id)); await b.commit(); }

// สถิติจำนวนครั้ง และการเข้าใช้งาน
export const tick = (year, day) => setDoc(doc(db, STATS, year), { last: day, d: { [day]: increment(1) } }, { merge: true });
export const stats = async year => { const d = await getDoc(doc(db, STATS, year)); return d.exists() ? d.data().d : {}; };
export const myVisits = async mail => { const d = await getDoc(doc(db, VISITS, mail)); return d.exists() ? d.data().log : []; };
export const saveVisits = (mail, name, log) => setDoc(doc(db, VISITS, mail), { name, log });
export const visits = async () => rows(await getDocs(collection(db, VISITS)));
export async function logs() { // เหลือ 30 รายการล่าสุด ส่วนที่เก่ากว่า 7 วันลบทิ้ง
  const l = rows(await getDocs(query(collection(db, LOGS), orderBy("at", "desc"), limit(200)))), old = l.slice(30).filter(x => Date.now() - x.at > 7.1 * 864e5);
  if (old.length) { const b = writeBatch(db); old.forEach(x => b.delete(doc(db, LOGS, x.id))); b.commit().catch(console.warn); }
  return l.slice(0, 30);
}
export async function backup(n) {
  const all = async c => rows(await getDocs(collection(db, c))), [users, apps, posts, requests, zones, checks] = await Promise.all([USERS, APPS, POSTS, ASKS, ZONES, CHECKS].map(all)); // ไม่รวมรหัสนักเรียน
  const b = writeBatch(db); note(b, n); await b.commit();
  return { users, apps, posts, requests, zones, checks };
}

/* เรียกใช้ข้อมูลสำรอง: เขียนเฉพาะช่องที่รู้จัก ผู้ใช้รวมกับข้อมูลเดิม (ไฟล์เก่าไม่มีเบอร์ จะไม่ลบเบอร์ที่กรอกใหม่) คืนจำนวนรายการ */
export async function restore(d, n) {
  const KEYS = { users: [USERS, ["name", "en", "role", "admin", "nick", "tel", "line"]], apps: [APPS, ["name", "en", "link", "group", "icon", "color", "pc", "show", "order"]], posts: [POSTS, ["title", "body", "at", "pin", "end", "ack", "to"]], requests: [ASKS, ["title", "app", "body", "name", "role", "mail", "at", "st", "seen", "log", "re", "msg"]], zones: [ZONES, ["name", "rooms"]], checks: [CHECKS, ["day", "zone", "r", "name", "rooms", "s", "t", "at", "ed"]] };
  const time = t => typeof t === "number" ? Timestamp.fromMillis(t) : new Timestamp(t.seconds, t.nanoseconds || 0), mine = auth.currentUser.email.toLowerCase(), all = [];
  for (const [k, [col, keys]] of Object.entries(KEYS)) for (const x of d[k] || []) {
    const v = Object.fromEntries(keys.filter(q => x[q] !== undefined && x[q] !== null).map(q => [q, q === "at" || q === "ed" ? time(x[q]) : x[q]]));
    if (k === "users") { v.at = serverTimestamp(); if (x.id === mine) v.admin = true; } // ไม่ปลดแอดมินของคนที่กำลังทำ
    all.push([doc(db, col, x.id), v, k === "users"]);
  }
  for (let i = 0; i < all.length; i += 100) { const b = writeBatch(db); if (!i) note(b, n); for (const [ref, v, merge] of all.slice(i, i + 100)) merge ? b.set(ref, v, { merge: true }) : b.set(ref, v); await b.commit(); }
  return all.length;
}

/* บันทึกงดหวาน: connect_sweet/{อีเมล}/m/{ปี-เดือน} = { s: ข้อความ JSON ของแต่ละวัน, ok: จำนวนวันที่งดได้, at }
   ยอดรวมทั้งโรงเรียน connect_sweetsum/{ปี-เดือน} = { n } เพิ่มลดพร้อมกันในชุดเดียว ไม่มีชื่อใคร */
const sweets = mail => collection(db, SWEET, mail, "m");
export async function sweetAll(mail, oldest) {
  const s = await getDocs(sweets(mail)), out = {};
  for (const d of s.docs) {
    if (d.id >= oldest) Object.assign(out, JSON.parse(d.data().s));
    else { const b = writeBatch(db); b.delete(d.ref); b.commit().catch(console.warn); dropSum(d.id); } // เกิน 6 เดือน ลบทิ้ง
  }
  return out;
}
const dropSum = m => { const b = writeBatch(db); b.delete(doc(db, SUMS, m)); b.commit().catch(console.warn); };
export const sweetPut = (mail, day, v) => runTransaction(db, async t => {
  const m = day.slice(0, 7), ref = doc(db, SWEET, mail, "m", m), d = await t.get(ref), had = d.exists() ? d.data() : { s: "{}", ok: 0 }, all = JSON.parse(had.s);
  if (v) all[day] = v; else delete all[day];
  const ok = Object.values(all).filter(x => x.s === "ok").length;
  t.set(ref, { s: JSON.stringify(all), ok, at: serverTimestamp() });
  if (ok !== had.ok) t.set(doc(db, SUMS, m), { n: increment(ok - had.ok) }, { merge: true });
  return all;
});
export const sweetSum = async m => { const d = await getDoc(doc(db, SUMS, m)); return d.exists() ? Math.max(0, d.data().n) : 0; };
