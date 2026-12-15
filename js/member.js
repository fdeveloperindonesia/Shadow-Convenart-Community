/* Identitas member untuk ikut agenda dan polling: login tamu + nama panggilan. */
var Member = (function () {
  var siap = new Promise(function (ok) {
    var lepas = auth.onAuthStateChanged(function (u) { setTimeout(function () { lepas(); }, 0); ok(u); });
  });
  function masuk() {
    return siap.then(function () {
      return auth.currentUser || auth.signInAnonymously().then(function (c) { return c.user; });
    });
  }
  function denganNama() {
    return masuk().then(function (u) {
      var r = db.collection("users").doc(u.uid);
      return r.get().then(function (d) {
        if (d.exists) return { uid: u.uid, nick: d.data().nick };
        var n = (prompt("Nama panggilan kamu (2 sampai 20 huruf)") || "").replace(/\s+/g, " ").trim().slice(0, 20);
        if (n.length < 2) return Promise.reject({ batal: true });
        return r.set({ nick: n, dibuat: cap(), lastSeen: cap() }).then(function () { return { uid: u.uid, nick: n }; });
      });
    });
  }
  function galat(er) {
    if (er && er.batal) return;
    alert(er && er.code === "permission-denied" ? "Ditolak. Admin perlu publish firestore.rules yang terbaru."
      : "Gagal. Cek koneksi, atau login tamu (Anonymous) belum aktif di Firebase.");
  }
  return { siap: siap, masuk: masuk, denganNama: denganNama, galat: galat };
})();
