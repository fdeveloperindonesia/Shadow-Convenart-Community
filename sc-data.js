firebase.initializeApp({
  apiKey: "AIzaSyA8K39V-i5YB1N8o7YyYOLBF3NrfQRqv8Y",
  authDomain: "shadow-convenant.firebaseapp.com",
  projectId: "shadow-convenant",
  storageBucket: "shadow-convenant.firebasestorage.app",
  messagingSenderId: "892959988766",
  appId: "1:892959988766:web:ce9a8f7e1bab611d75e20f"
});

const db = firebase.firestore();
db.settings({ experimentalAutoDetectLongPolling: true, merge: true });
const auth = firebase.auth();
const news = db.collection("news");

function esc(s) {
  const d = document.createElement("div");
  d.textContent = s == null ? "" : s;
  return d.innerHTML;
}

function waktu(ts) {
  return new Date(ts).toLocaleString("id-ID", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"
  });
}

const pengaturan = db.collection("settings").doc("live");
const statusLive = db.collection("settings").doc("status");
