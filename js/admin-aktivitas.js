/* Tab admin untuk agenda, polling, dan galeri. Memakai unggah() dan mediaLink() dari admin.js */
(function () {
  function gagal(id) { return function (er) { pesan(id, (er && er.message) || "Gagal menyimpan. Cek firestore.rules.", true); }; }
  function baris(a, b, atribut) {
    return '<div class="r"><div><b>' + esc(a) + "</b><br><small>" + esc(b) + "</small></div>" + atribut + "</div>";
  }
  function hapus(id) { return '<button class="polos" data-hapus="' + esc(id) + '">Hapus</button>'; }

  $("af").onsubmit = function (e) {
    e.preventDefault();
    db.collection("agenda").add({
      judul: $("aj").value.trim(), waktu: new Date($("aw").value).getTime(), tempat: $("at").value.trim(),
      isi: $("ai").value.trim(), link: urlAman($("al").value.trim())
    }).then(function () { $("af").reset(); pesan("am", "Agenda ditambahkan."); }).catch(gagal("am"));
  };
  db.collection("agenda").orderBy("waktu", "desc").limit(20).onSnapshot(function (s) {
    $("als").innerHTML = s.docs.map(function (d) { var a = d.data(); return baris(a.judul, waktu(a.waktu), hapus(d.id)); }).join("") || '<p class="ket">Belum ada.</p>';
  }, function () {});

  $("qf").onsubmit = function (e) {
    e.preventDefault();
    var o = $("qo").value.split("\n").map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 6);
    if (o.length < 2) return pesan("qm", "Isi minimal 2 pilihan, satu per baris.", true);
    db.collection("polling").add({ tanya: $("qt").value.trim(), pilihan: o, tutup: false, ts: Date.now() })
      .then(function () { $("qf").reset(); pesan("qm", "Polling dibuka."); }).catch(gagal("qm"));
  };
  db.collection("polling").orderBy("ts", "desc").limit(20).onSnapshot(function (s) {
    $("qls").innerHTML = s.docs.map(function (d) {
      var p = d.data();
      return baris(p.tanya, p.tutup ? "Ditutup" : "Masih dibuka",
        '<button class="polos" data-tutup="' + esc(d.id) + '" data-v="' + (p.tutup ? "" : "1") + '">' + (p.tutup ? "Buka lagi" : "Tutup") + "</button>" + hapus(d.id));
    }).join("") || '<p class="ket">Belum ada.</p>';
  }, function () {});

  $("gf").onsubmit = function (e) {
    e.preventDefault();
    var f = $("gfile").files[0], link = $("gl").value.trim();
    if (!f && !link) return pesan("gm", "Pilih file atau tempel link.", true);
    $("gb").disabled = true; pesan("gm", "Menyimpan…");
    (f ? unggah(f, $("gp")) : mediaLink(link)).then(function (m) {
      return db.collection("galeri").add({ url: m.url, type: m.type, ket: $("gk").value.trim(), ts: Date.now() });
    }).then(function () { $("gf").reset(); pesan("gm", "Masuk galeri."); }).catch(gagal("gm"))
      .then(function () { $("gb").disabled = false; });
  };
  db.collection("galeri").orderBy("ts", "desc").limit(48).onSnapshot(function (s) {
    $("gls").innerHTML = s.docs.map(function (d) { var g = d.data(); return baris(g.ket || "Tanpa keterangan", waktu(g.ts), hapus(d.id)); }).join("") || '<p class="ket">Belum ada.</p>';
  }, function () {});

  [["als", "agenda"], ["qls", "polling"], ["gls", "galeri"]].forEach(function (x) {
    $(x[0]).onclick = function (e) {
      var id = e.target.getAttribute("data-hapus"), t = e.target.getAttribute("data-tutup");
      if (id && confirm("Hapus?")) db.collection(x[1]).doc(id).delete();
      if (t) db.collection(x[1]).doc(t).update({ tutup: !!e.target.getAttribute("data-v") });
    };
  });
})();
