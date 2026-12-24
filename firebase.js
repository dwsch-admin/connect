/* เชื่อมต่อ Firebase ของโรงเรียน ค่าในนี้เปิดเผยได้ การป้องกันข้อมูลอยู่ที่กฎของฐานข้อมูล */
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, collection, query, orderBy, limit, getDocs, writeBatch, serverTimestamp, where, getCount, updateDoc, arrayUnion, increment } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore-lite.js";

const app = initializeApp({
  apiKey: "AIzaSyCHwWYsphsTTVnHlJYCYJXywOiCmdWYzqo",
  authDomain: "dw-exam-a0249.firebaseapp.com",
  projectId: "dw-exam-a0249",
  appId: "1:197765734993:web:2876a4d9580d6d968e4e70"
});
const auth = getAuth(app), db = getFirestore(app);
auth.languageCode = "th";
const USERS = "connect_users", POSTS = "connect_posts", APPS = "connect_apps", ASKS = "connect_requests", ACKS = "connect_acks", STATS = "connect_stats", VISITS = "connect_visits", LOGS = "connect_log";
const rows = s => s.docs.map(d => { const v = d.data(); return { ...v, id: d.id, at: v.at ? v.at.toMillis() : 0 }; });

export const onUser = fn => onAuthStateChanged(auth, u => fn(u && { email: (u.email || "").toLowerCase(), photo: u.photoURL || "" }));
export const signIn = () => { const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" }); return signInWithPopup(auth, p); };
export const leave = () => signOut(auth);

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
export async function dropPerson(email, n) { const b = writeBatch(db); note(b, n); b.delete(doc(db, USERS, email)); b.delete(doc(db, VISITS, email)); await b.commit(); }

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
  const all = async c => rows(await getDocs(collection(db, c))), [users, apps, posts, requests] = await Promise.all([USERS, APPS, POSTS, ASKS].map(all));
  const b = writeBatch(db); note(b, n); await b.commit();
  return { users, apps, posts, requests };
}
