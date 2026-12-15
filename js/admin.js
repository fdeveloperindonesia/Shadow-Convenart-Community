kepala("admin");
var unsubs = [], pv = Siaran.mount($("pv")), dirty = false;
var st = {}, cloud = {}, stream = null, host = null, daftar = [], ubahId = null, ubahMedia = null;

function pesan(id, teks, salah) { $(id).className = "m" + (salah ? " e" : ""); $(id).textContent = teks; }

$("tabs").onclick = function (e) {
  var p = e.target.getAttribute("data-p");
  if (!p) return;
  [].forEach.call($("tabs").children, function (b) {
    var on = b === e.target;
    b.classList.toggle("on", on);
    $("p-" + b.getAttribute("data-p")).hidden = !on;
  });
};

/* form pengaturan */
var FORM = [
  ["Intro", [
    ["intro", "Tampilkan intro di awal siaran", "check"],
    ["introJudul", "Judul intro", "text"],
    ["introSub", "Teks di bawah judul", "text"],
    ["introDetik", "Lama intro (detik)", "range", 2, 15, 1]]],
  ["Teks", [
    ["label", "Label siaran", "text"],
    ["ukuranJudul", "Ukuran judul berita (%)", "range", 70, 140, 5],
    ["ukuranIsi", "Ukuran isi berita (%)", "range", 70, 140, 5],
    ["aksen", "Warna aksen", "color"],
    ["ticker", "Teks berjalan (kosongkan agar otomatis dari judul berita)", "area"],
    ["tickerKec", "Kecepatan teks berjalan", "range", 1, 10, 1]]],
  ["Narator", [
    ["suara", "Aktifkan suara narator (membaca berita)", "check"],
    ["suaraKec", "Kecepatan bicara (%)", "range", 70, 140, 5],
    ["sapaan", "Kalimat pembuka narator", "text"]]],
  ["Animasi", [
    ["anim", "Gaya tampil berita", "select", [["geser", "Geser dari kiri"], ["naik", "Naik dari bawah"], ["pudar", "Pudar"], ["zoom", "Zoom"]]]]],
  ["Jeda", [
    ["tampil", "Lama tiap berita tampil (detik)", "range", 3, 60, 1],
    ["jeda", "Jeda antar berita (detik)", "range", 0, 10, 1],
    ["jumlah", "Jumlah berita yang ditayangkan", "range", 1, 30, 1]]]
];
var KEYS = Object.keys(Siaran.DEF);

$("fm").innerHTML = FORM.map(function (g) {
  return "<div><h3>" + g[0] + "</h3>" + g[1].map(function (f) {
    var k = f[0], id = "s_" + k, h;
    if (f[2] === "check") return '<label class="ck"><input type="checkbox" id="' + id + '">' + f[1] + "</label>";
    if (f[2] === "range") h = '<input type="range" id="' + id + '" min="' + f[3] + '" max="' + f[4] + '" step="' + f[5] + '">';
    else if (f[2] === "area") h = '<textarea id="' + id + '" maxlength="600"></textarea>';
    else if (f[2] === "select") h = '<select id="' + id + '">' + f[3].map(function (o) { return '<option value="' + o[0] + '">' + o[1] + "</option>"; }).join("") + "</select>";
    else h = '<input type="' + f[2] + '" id="' + id + '" maxlength="80">';
    return "<label>" + f[1] + (f[2] === "range" ? ' <span class="v" id="v_' + k + '"></span>' : "") + h + "</label>";
  }).join("") + "</div>";
}).join("");

function baca() {
  var o = {};
  KEYS.forEach(function (k) {
    var e = $("s_" + k);
    o[k] = e.type === "checkbox" ? e.checked : (e.type === "range" ? Number(e.value) : e.value);
  });
  return o;
}
function isi(o) {
  KEYS.forEach(function (k) {
    var e = $("s_" + k), v = o[k] != null ? o[k] : Siaran.DEF[k];
    if (e.type === "checkbox") e.checked = !!v; else e.value = v;
    var s = $("v_" + k); if (s) s.textContent = v;
  });
}
isi({});
pv.set(baca());

$("fm").addEventListener("input", function () {
  dirty = true;
  var o = baca();
  KEYS.forEach(function (k) { var s = $("v_" + k); if (s) s.textContent = o[k]; });
  $("st").className = "m"; $("st").textContent = "Belum disimpan.";
  pv.set(o);
});

$("sm").onclick = function () {
  var m = $("st"); m.className = "m";
  pengaturan.set(baca()).then(function () { dirty = false; m.textContent = "Tersimpan. Siaran publik sudah memakai pengaturan ini."; })
  .catch(function () { m.className = "m e"; m.textContent = "Gagal menyimpan. Cek aturan Firestore untuk koleksi settings."; });
};
$("rs").onclick = function () { isi({}); dirty = true; pv.set(baca()); $("st").className = "m"; $("st").textContent = "Pengaturan bawaan dipakai. Klik Simpan untuk menerapkan."; };

/* ---------- upload ke Cloudinary ---------- */
function unggah(file, bar) {
  if (!cloud.name || !cloud.preset) return Promise.reject(new Error("Isi dulu tab Upload."));
  var batas = /^video\//.test(file.type) ? 100 : 10;
  if (file.size > batas * 1048576) return Promise.reject(new Error("File terlalu besar. Batas paket gratis: " + batas + " MB."));
  return new Promise(function (ok, no) {
    var f = new FormData(), x = new XMLHttpRequest();
    f.append("file", file); f.append("upload_preset", cloud.preset);
    x.open("POST", "https://api.cloudinary.com/v1_1/" + encodeURIComponent(cloud.name) + "/auto/upload");
    bar.hidden = false; bar.value = 0;
    x.upload.onprogress = function (e) { if (e.lengthComputable) bar.value = e.loaded / e.total * 100; };
    x.onload = function () {
      bar.hidden = true;
      var r = {};
      try { r = JSON.parse(x.responseText); } catch (e) {}
      if (x.status < 300 && r.secure_url) ok({ url: r.secure_url, type: r.resource_type === "video" ? "video" : "image", dur: r.duration || 0 });
      else no(new Error("Upload ditolak: " + ((r.error && r.error.message) || x.status)));
    };
    x.onerror = function () { bar.hidden = true; no(new Error("Upload gagal. Periksa koneksi.")); };
    x.send(f);
  });
}
function mediaLink(u) {
  u = urlAman(u);
  if (!u) return Promise.reject(new Error("Link harus diawali https://"));
  if (srcTanam(u)) return Promise.resolve({ url: u, type: "youtube", dur: 0 });
  if (/\.(mp4|webm|m4v)(\?|$)/i.test(u)) return new Promise(function (ok) {
    var v = document.createElement("video");
    var selesai = function () { ok({ url: u, type: "video", dur: v.duration || 0 }); };
    v.preload = "metadata"; v.onloadedmetadata = selesai; v.onerror = selesai; v.src = u;
  });
  return Promise.resolve({ url: u, type: "image", dur: 0 });
}

/* ---------- berita ---------- */
function kosongkan() {
  $("pf").reset(); ubahId = ubahMedia = null;
  $("pfJudul").textContent = "Tulis berita"; $("terbit").textContent = "Terbitkan"; $("batal").hidden = true;
}
$("batal").onclick = kosongkan;
$("pf").onsubmit = function (e) {
  e.preventDefault();
  var file = $("fl").files[0], link = $("mu").value.trim();
  $("terbit").disabled = true;
  pesan("pm", file ? "Mengupload…" : "Menyimpan…");
  var media = file ? unggah(file, $("pg")) : link ? mediaLink(link) : Promise.resolve(ubahMedia);
  media.then(function (m) {
    var d = { cat: $("ct").value, title: $("ti").value.trim(), body: $("bo").value.trim(), media: m || null };
    if (ubahId) return news.doc(ubahId).update(d);
    d.ts = Date.now();
    return news.add(d);
  }).then(function () { var u = ubahId; kosongkan(); pesan("pm", u ? "Perubahan disimpan." : "Berita terbit."); })
  .catch(function (er) { pesan("pm", (er && er.message) || "Gagal menyimpan. Cek aturan Firestore.", true); })
  .then(function () { $("terbit").disabled = false; });
};
$("ls").onclick = function (e) {
  var id = e.target.getAttribute("data-hapus"), u = e.target.getAttribute("data-ubah");
  if (id && confirm("Hapus berita ini?")) news.doc(id).delete();
  if (u) {
    var n = daftar.filter(function (x) { return x.id === u; })[0];
    if (!n) return;
    kosongkan(); ubahId = u; ubahMedia = n.media || null;
    $("ct").value = n.cat; $("ti").value = n.title; $("bo").value = n.body || "";
    $("pfJudul").textContent = "Ubah berita"; $("terbit").textContent = "Simpan perubahan"; $("batal").hidden = false;
    pesan("pm", ubahMedia ? "Media lama tetap dipakai kalau tidak diganti." : "");
    scrollTo(0, 0);
  }
};

/* ---------- siaran ---------- */
function pilihMode() {
  ["video", "link", "kamera"].forEach(function (m) { $("m-" + m).hidden = $("md").value !== m; });
}
$("md").onchange = pilihMode;
function matikanKamera() {
  if (host) { host.stop(); host = null; }
  if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
  $("kam").hidden = true; $("kn").textContent = "";
}
function ambil(layar) {
  var d = navigator.mediaDevices;
  if (!d || (layar && !d.getDisplayMedia)) return pesan("sm2", "Browser ini tidak mendukungnya.", true);
  var p = layar ? d.getDisplayMedia({ video: true, audio: true }) : d.getUserMedia({ video: { facingMode: "user" }, audio: true });
  p.then(function (s) {
    matikanKamera();
    stream = s; $("kam").srcObject = s; $("kam").hidden = false;
    pesan("sm2", "Gambar siap. Klik Mulai siaran.");
  }).catch(function () { pesan("sm2", "Izin kamera atau layar ditolak.", true); });
}
$("kk").onclick = function () { ambil(false); };
$("ky").onclick = function () { ambil(true); };

function mulai(data) {
  return statusLive.set(Object.assign({ aktif: true, ts: Date.now(), mulai: cap(), judul: $("sj").value.trim(), sela: "" }, data));
}
$("go").onclick = function () {
  var mode = $("md").value, siap;
  $("go").disabled = true; pesan("sm2", "Menyiapkan…");
  if (mode === "studio") siap = Promise.resolve({ mode: mode, url: "" });
  else if (mode === "video") {
    var f = $("sf").files[0];
    siap = (f ? unggah(f, $("sg")) : mediaLink($("su").value)).then(function (m) {
      if (m.type !== "video") throw new Error("Itu bukan video. Upload file video atau pakai link mp4.");
      $("su").value = m.url; $("sf").value = "";
      return { mode: mode, url: m.url };
    });
  } else if (mode === "link") {
    var u = urlAman($("sk").value);
    siap = u && srcTanam(u) ? Promise.resolve({ mode: mode, url: u }) : Promise.reject(new Error("Tempel link YouTube, Twitch, atau Player link Cloudinary."));
  } else {
    siap = stream ? Promise.resolve({ mode: mode, url: "" }) : Promise.reject(new Error("Pilih kamera atau layar dulu."));
  }
  siap.then(function (d) {
    if (d.mode === "kamera") {
      if (host) host.stop();
      host = RTC.siarkan(stream, function (n) { $("kn").textContent = n + " penonton tersambung."; });
    } else matikanKamera();
    return mulai(d);
  }).then(function () { pesan("sm2", "Siaran dimulai."); })
  .catch(function (er) { pesan("sm2", (er && er.message) || "Gagal memulai siaran.", true); })
  .then(function () { $("go").disabled = false; });
};
$("end").onclick = function () {
  if (!confirm("Akhiri siaran sekarang?")) return;
  matikanKamera();
  statusLive.set({ aktif: false, ts: Date.now() }).then(function () { pesan("sm2", "Siaran diakhiri."); })
  .catch(function () { pesan("sm2", "Gagal mengakhiri siaran.", true); });
};
function sela(t) {
  statusLive.set({ sela: t }, { merge: true }).then(function () { pesan("sm2", t ? "Breaking news tayang." : "Breaking news diturunkan."); })
  .catch(function () { pesan("sm2", "Gagal.", true); });
}
$("brOn").onclick = function () { sela($("br").value.trim()); };
$("brOff").onclick = function () { sela(""); };
addEventListener("beforeunload", function (e) { if (host) { e.preventDefault(); e.returnValue = ""; } });

/* ---------- studio ---------- */
$("sm").onclick = function () {
  pengaturan.set(baca()).then(function () { dirty = false; pesan("st", "Tersimpan."); })
  .catch(function () { pesan("st", "Gagal menyimpan. Cek aturan Firestore.", true); });
};
$("rs").onclick = function () { isi({}); dirty = true; pv.set(baca()); pesan("st", "Pengaturan bawaan dipakai. Klik Simpan untuk menerapkan."); };
var aud = false;
$("au").onclick = function () { aud = !aud; pv.suara(aud); this.textContent = aud ? "Matikan suara preview" : "Nyalakan suara preview"; };
$("rp").onclick = function () { pv.restart(); };

/* ---------- chat ---------- */
var chs = [];
$("cf").onsubmit = function (e) {
  e.preventDefault();
  var id = $("cn").value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (!id) return;
  db.collection("channels").doc(id).set({ nama: id, topik: $("co").value.trim(), urut: Date.now() }, { merge: true })
  .then(function () { $("cf").reset(); });
};
$("chs").onclick = function (e) {
  var id = e.target.getAttribute("data-id");
  if (id === "umum" || id === "live") return alert("Channel #" + id + " dipakai website, tidak bisa dihapus.");
  if (id && confirm("Hapus channel #" + id + "?")) db.collection("channels").doc(id).delete();
};
$("sk2").onclick = function (e) {
  var id = e.target.getAttribute("data-id");
  if (id) db.collection("sanksi").doc(id).delete();
};
$("mds").onclick = function (e) {
  var id = e.target.getAttribute("data-id");
  if (id) db.collection("mods").doc(id).delete();
};
function baris(teks, kecil, atribut, label) {
  return '<div class="r"><div><b>' + esc(teks) + "</b><br><small>" + esc(kecil) + '</small></div><button class="polos" ' + atribut + ">" + label + "</button></div>";
}

/* ---------- event ---------- */
function isiEvent(e) {
  var d = new Date(e.waktu - new Date(e.waktu).getTimezoneOffset() * 60000);
  $("ea").checked = e.aktif; $("ej").value = e.judul; $("ew").value = d.toISOString().slice(0, 16);
  $("ei").value = e.isi; $("ed").value = e.jadwal;
}
$("ef").onsubmit = function (e) {
  e.preventDefault();
  db.collection("settings").doc("event").set({
    aktif: $("ea").checked, judul: $("ej").value.trim(), waktu: new Date($("ew").value).getTime(),
    isi: $("ei").value.trim(), jadwal: $("ed").value.trim()
  }).then(function () { pesan("em2", "Event tersimpan."); })
  .catch(function () { pesan("em2", "Gagal menyimpan.", true); });
};

/* ---------- upload config ---------- */
$("uf").onsubmit = function (e) {
  e.preventDefault();
  var d = { name: $("cl").value.trim(), preset: $("up").value.trim() };
  db.collection("privat").doc("upload").set(d).then(function () { cloud = d; pesan("um", "Tersimpan."); })
  .catch(function () { pesan("um", "Gagal menyimpan.", true); });
};

/* ---------- login ---------- */
function dengar() {
  unsubs.push(news.orderBy("ts", "desc").limit(40).onSnapshot(function (s) {
    daftar = s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
    pv.news(daftar);
    $("ls").innerHTML = daftar.length ? daftar.map(function (n) {
      return '<div class="r"><div><b>' + esc(n.title) + "</b><br><small>" + esc(n.cat) + ", " + waktu(n.ts) + (n.media ? ", ada media" : "") +
        '</small></div><button class="polos" data-ubah="' + esc(n.id) + '">Ubah</button><button class="polos" data-hapus="' + esc(n.id) + '">Hapus</button></div>';
    }).join("") : '<p class="ket">Belum ada berita.</p>';
  }));
  unsubs.push(statusLive.onSnapshot(function (d) {
    st = d.exists ? d.data() : {};
    var on = st.aktif === true;
    $("sl").textContent = on ? "Sedang on air" : "Siaran mati";
    $("end").disabled = !on; $("brOn").disabled = $("brOff").disabled = !on;
    $("go").textContent = on ? "Ganti siaran" : "Mulai siaran";
  }));
  unsubs.push(db.collection("channels").orderBy("urut").onSnapshot(function (s) {
    chs = s.docs.map(function (d) { return d.id; });
    $("chs").innerHTML = s.docs.map(function (d) { var c = d.data(); return baris("# " + c.nama, c.topik || "", 'data-id="' + esc(d.id) + '"', "Hapus"); }).join("");
  }));
  unsubs.push(db.collection("sanksi").onSnapshot(function (s) {
    var kini = Date.now();
    var h = s.docs.map(function (d) {
      var x = d.data(), k = [];
      if (x.banned) k.push("diban");
      if (ms(x.kickSampai) > kini) k.push("di-kick sampai " + waktu(ms(x.kickSampai)));
      if (ms(x.muteSampai) > kini) k.push("di-mute sampai " + waktu(ms(x.muteSampai)));
      return k.length ? baris((x.nick || "?") + " #" + d.id.slice(0, 4), k.join(", "), 'data-id="' + esc(d.id) + '"', "Cabut") : "";
    }).join("");
    $("sk2").innerHTML = h || '<p class="ket">Tidak ada.</p>';
  }));
  unsubs.push(db.collection("mods").onSnapshot(function (s) {
    $("mds").innerHTML = s.empty ? '<p class="ket">Belum ada. Angkat moderator dari halaman chat.</p>'
      : s.docs.map(function (d) { return baris(d.data().nick || "?", "#" + d.id.slice(0, 4), 'data-id="' + esc(d.id) + '"', "Cabut"); }).join("");
  }));
  pengaturan.get().then(function (d) { if (!dirty) { isi(d.exists ? d.data() : {}); pv.set(baca()); } }).catch(function () {});
  db.collection("privat").doc("upload").get().then(function (d) {
    cloud = d.exists ? d.data() : {};
    $("cl").value = cloud.name || ""; $("up").value = cloud.preset || "";
  }).catch(function () {});
  db.collection("settings").doc("event").get().then(function (d) {
    isiEvent(Object.assign({}, Acara.DEF, d.exists ? d.data() : {}));
  }).catch(function () {});
  /* buat channel bawaan sekali saja; channel tahun baru menyusul kalau belum ada */
  db.collection("channels").get().then(function (s) {
    var ada = s.docs.map(function (d) { return d.id; });
    Chat.BAWAAN.filter(function (c) { return s.empty || (c.id === "tahun-baru" && ada.indexOf(c.id) < 0); }).forEach(function (c) { db.collection("channels").doc(c.id).set({ nama: c.nama, topik: c.topik, urut: c.urut }); });
  }).catch(function () {});
}

auth.onAuthStateChanged(function (u) {
  unsubs.forEach(function (f) { f(); }); unsubs = [];
  var tamu = !u || u.isAnonymous;
  $("lg").hidden = !tamu; $("pn").hidden = true; $("bukan").hidden = true;
  if (tamu) return;
  /* hanya email yang terdaftar di firestore.rules yang boleh menulis dokumen ini */
  db.collection("admins").doc(u.uid).set({ aktif: true }).then(function () {
    $("pn").hidden = false; dengar();
  }).catch(function () { $("bukan").hidden = false; $("surel").textContent = u.email || "ini"; });
});
$("lg").onsubmit = function (e) {
  e.preventDefault(); $("le").textContent = "";
  auth.signInWithEmailAndPassword($("em").value, $("pw").value).then(function () { $("pw").value = ""; })
  .catch(function () { $("le").textContent = "Email atau password salah."; });
};
[].forEach.call(document.querySelectorAll("[data-keluar]"), function (b) { b.onclick = function () { matikanKamera(); auth.signOut(); }; });
pilihMode();
