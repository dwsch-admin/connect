/* เชื่อมต่อ Firebase ของโรงเรียน ค่าในนี้เปิดเผยได้ การป้องกันข้อมูลอยู่ที่กฎของฐานข้อมูล */
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, deleteDoc, collection, query, orderBy, limit, getDocs, writeBatch, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore-lite.js";

const app = initializeApp({
  apiKey: "AIzaSyCHwWYsphsTTVnHlJYCYJXywOiCmdWYzqo",
  authDomain: "dw-exam-a0249.firebaseapp.com",
  projectId: "dw-exam-a0249",
  appId: "1:197765734993:web:2876a4d9580d6d968e4e70"
});
const auth = getAuth(app), db = getFirestore(app);
auth.languageCode = "th";
const USERS = "connect_users", POSTS = "connect_posts", APPS = "connect_apps", ASKS = "connect_requests";
const rows = s => s.docs.map(d => { const v = d.data(); return { ...v, id: d.id, at: v.at ? v.at.toMillis() : 0 }; });

export const onUser = fn => onAuthStateChanged(auth, u => fn(u && { email: (u.email || "").toLowerCase(), photo: u.photoURL || "" }));
export const signIn = () => { const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" }); return signInWithPopup(auth, p); };
export const leave = () => signOut(auth);

export const person = async email => { const d = await getDoc(doc(db, USERS, email)); return d.exists() ? d.data() : null; };
export const people = async () => rows(await getDocs(collection(db, USERS)));
export async function savePerson(old, email, v) {
  const b = writeBatch(db);
  b.set(doc(db, USERS, email), { ...v, at: serverTimestamp() });
  if (old && old !== email) b.delete(doc(db, USERS, old));
  await b.commit();
}
export const dropPerson = email => deleteDoc(doc(db, USERS, email));

export const posts = async n => rows(await getDocs(query(collection(db, POSTS), orderBy("at", "desc"), limit(n))));
// แก้ประกาศเดิมใช้เวลาเดิม ลงใหม่ใช้เวลาปัจจุบัน
export const savePost = (id, v) => id ? setDoc(doc(db, POSTS, id), v, { merge: true }) : setDoc(doc(collection(db, POSTS)), { ...v, at: serverTimestamp() });
export const dropPost = id => deleteDoc(doc(db, POSTS, id));

// คำขอเพิ่มระบบ ทุกคนส่งได้ แอดมินเท่านั้นที่อ่านและลบได้
export const requests = async () => rows(await getDocs(query(collection(db, ASKS), orderBy("at", "desc"), limit(100))));
export const sendRequest = v => setDoc(doc(collection(db, ASKS)), { ...v, at: serverTimestamp() });
export const dropRequest = id => deleteDoc(doc(db, ASKS, id));

export const apps = async () => rows(await getDocs(collection(db, APPS)));
export const saveApp = (id, v) => setDoc(id ? doc(db, APPS, id) : doc(collection(db, APPS)), v);
export async function saveApps(list) { const b = writeBatch(db); for (const [id, v] of list) b.set(doc(db, APPS, id), v); await b.commit(); }
// บันทึกเฉพาะลำดับ ไม่ทับข้อมูลอื่นของระบบ
export async function orderApps(list) { const b = writeBatch(db); for (const [id, order] of list) b.update(doc(db, APPS, id), { order }); await b.commit(); }
export const dropApp = id => deleteDoc(doc(db, APPS, id));
