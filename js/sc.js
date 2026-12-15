/* tema disimpan per perangkat */
function bacaTema() { try { return localStorage.getItem("sc-tema"); } catch (e) { return null; } }
if (bacaTema() === "gelap") document.documentElement.classList.add("gelap");
firebase.initializeApp(SC_CONFIG);
var db = firebase.firestore();
db.settings({ experimentalAutoDetectLongPolling: true, merge: true });
var auth = firebase.auth ? firebase.auth() : null;
var news = db.collection("news");
var pengaturan = db.collection("settings").doc("live");
var statusLive = db.collection("settings").doc("status");
var cap = function () { return firebase.firestore.FieldValue.serverTimestamp(); };

function $(id) { return document.getElementById(id); }
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function waktu(ts) {
  return new Date(ts).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}
function jamMenit(d) {
  return new Date(d || Date.now()).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }).replace(":", ".");
}
function ms(t) { return t && t.toMillis ? t.toMillis() : (typeof t === "number" ? t : 0); }

/* hanya link https yang boleh dipakai sebagai media */
function urlAman(u) {
  try { var x = new URL(u); return x.protocol === "https:" ? x.href : ""; } catch (e) { return ""; }
}
function idYoutube(u) {
  var m = String(u || "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|live\/|shorts\/|embed\/))([\w-]{11})/);
  return m ? m[1] : "";
}
function kanalTwitch(u) {
  var m = String(u || "").match(/twitch\.tv\/([A-Za-z0-9_]{3,25})\/?(?:\?|$)/);
  return m ? m[1] : "";
}
/* alamat iframe untuk link YouTube / Twitch, atau "" kalau bukan keduanya */
function srcTanam(u, otomatis) {
  var y = idYoutube(u);
  if (y) return "https://www.youtube-nocookie.com/embed/" + y + "?playsinline=1&rel=0" + (otomatis ? "&autoplay=1&mute=1" : "");
  /* "Player link" dari Cloudinary Live Streams */
  if (/^https:\/\/player\.cloudinary\.com\//.test(urlAman(u))) return urlAman(u);
  var t = kanalTwitch(u);
  if (t) return "https://player.twitch.tv/?channel=" + t + "&parent=" + encodeURIComponent(location.hostname) + (otomatis ? "&muted=true" : "&autoplay=false");
  return "";
}
function posterVideo(u) {
  return /res\.cloudinary\.com\/.+\/video\/upload\//.test(u)
    ? u.replace("/video/upload/", "/video/upload/so_0,w_960/").replace(/\.\w+$/, ".jpg") : "";
}
/* gambar kecil untuk daftar berita */
function thumb(n) {
  var m = n.media;
  if (!m || !urlAman(m.url)) return "";
  if (m.type === "image") return '<figure><img src="' + esc(m.url) + '" alt="" loading="lazy"></figure>';
  if (m.type === "youtube" && idYoutube(m.url))
    return '<figure class="vid"><img src="https://i.ytimg.com/vi/' + idYoutube(m.url) + '/hqdefault.jpg" alt="" loading="lazy"></figure>';
  if (m.type === "video") {
    var p = posterVideo(m.url);
    return '<figure class="vid">' + (p ? '<img src="' + esc(p) + '" alt="" loading="lazy">'
      : '<video src="' + esc(m.url) + '#t=0.1" preload="metadata" muted playsinline></video>') + "</figure>";
  }
  return "";
}

function kepala(aktif) {
  var menu = [["beranda", "index.html", "Beranda"], ["live", "live.html", "Live"], ["chat", "chat.html", "Chat"], ["aktivitas", "aktivitas.html", "Aktivitas"],
    ["kartu", "index.html#kartu", "Member card"], ["aturan", "index.html#aturan", "Peraturan"]];
  var h = document.createElement("header");
  h.className = "kepala";
  h.innerHTML = '<div class="kepala-atas"><a class="merek" href="index.html"><img src="logo.png" alt="">' +
    '<span>Shadow Covenant</span></a><div class="kanan"><time id="kjam"></time><button type="button" id="ktema" class="polos"></button></div></div><nav>' +
    menu.map(function (m) {
      return '<a href="' + m[1] + '"' + (m[0] === aktif ? ' aria-current="page"' : "") + ">" + m[2] +
        (m[0] === "live" ? '<b id="ktanda" hidden>on air</b>' : "") + "</a>";
    }).join("") + "</nav>";
  document.body.insertBefore(h, document.body.firstChild);
  function jam() {
    $("kjam").textContent = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" }) + ", " + jamMenit();
  }
  jam(); setInterval(jam, 20000);
  function labelTema() { $("ktema").textContent = document.documentElement.classList.contains("gelap") ? "Mode terang" : "Mode gelap"; }
  $("ktema").onclick = function () {
    var g = document.documentElement.classList.toggle("gelap");
    try { localStorage.setItem("sc-tema", g ? "gelap" : "terang"); } catch (e) {}
    labelTema();
  };
  labelTema();
  db.collection("settings").doc("event").onSnapshot(function (d) {
    var e = d.exists ? d.data() : {}, ada = h.querySelector("[data-event]");
    var tutup = e.aktif === false || Date.now() > (e.waktu || Date.parse("2027-01-01T00:00:00+07:00")) + 7 * 86400000;
    if (tutup) { if (ada) ada.remove(); return; }
    if (ada) return;
    var a = document.createElement("a");
    a.href = "event.html"; a.textContent = "Tahun Baru"; a.setAttribute("data-event", "");
    if (aktif === "event") a.setAttribute("aria-current", "page");
    var nav = h.querySelector("nav");
    nav.insertBefore(a, nav.children[3]);
  }, function () {});
  statusLive.onSnapshot(function (d) { $("ktanda").hidden = !(d.exists && d.data().aktif === true); }, function () {});
}
