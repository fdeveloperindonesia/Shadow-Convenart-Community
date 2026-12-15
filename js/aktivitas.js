/* Agenda mabar, polling, dan galeri */
var Aktivitas = (function () {
  var uid = null;

  function agenda(el, batas) {
    var daftar = [], ikut = {}, lepas = {};
    function gambar() {
      var list = daftar.filter(function (a) { return a.waktu > Date.now() - 3 * 3600000; }).slice(0, batas || 20);
      el.innerHTML = list.length ? list.map(function (a) {
        var p = ikut[a.id] || [], saya = p.some(function (x) { return x.id === uid; }), d = new Date(a.waktu);
        var link = urlAman(a.link);
        return '<article class="agd"><time><b>' + d.getDate() + "</b>" + d.toLocaleDateString("id-ID", { month: "short" }) + "</time><div>" +
          "<h3>" + esc(a.judul) + '</h3><p class="meta">' + waktu(a.waktu) + (a.tempat ? ", di " + esc(a.tempat) : "") + "</p>" +
          (a.isi ? "<p>" + esc(a.isi) + "</p>" : "") +
          '<p class="meta">' + (p.length ? p.length + " ikut: " + esc(p.slice(0, 8).map(function (x) { return x.nick; }).join(", ")) + (p.length > 8 ? ", dan lainnya" : "") : "Belum ada yang daftar.") + "</p>" +
          '<div class="aksi"><button data-ikut="' + esc(a.id) + '" class="' + (saya ? "polos" : "") + '">' + (saya ? "Batal ikut" : "Aku ikut") + "</button>" +
          (link ? '<a class="tombol polos" target="_blank" rel="noopener" href="' + esc(link) + '">Buka link</a>' : "") + "</div></div></article>";
      }).join("") : '<p class="kosong">Belum ada agenda. Tunggu pengumuman admin.</p>';
    }
    db.collection("agenda").orderBy("waktu", "asc").where("waktu", ">", Date.now() - 3 * 3600000).limit(batas || 20).onSnapshot(function (s) {
      daftar = s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
      daftar.forEach(function (a) {
        if (lepas[a.id]) return;
        lepas[a.id] = db.collection("agenda").doc(a.id).collection("ikut").onSnapshot(function (q) {
          ikut[a.id] = q.docs.map(function (d) { return { id: d.id, nick: d.data().nick }; });
          gambar();
        }, function () {});
      });
      gambar();
    }, function () { el.innerHTML = '<p class="kosong">Agenda belum bisa dimuat.</p>'; });
    el.addEventListener("click", function (e) {
      var id = e.target.getAttribute("data-ikut");
      if (!id) return;
      Member.denganNama().then(function (m) {
        uid = m.uid;
        var r = db.collection("agenda").doc(id).collection("ikut").doc(m.uid);
        return r.get().then(function (d) { return d.exists ? r.delete() : r.set({ nick: m.nick }); });
      }).catch(Member.galat);
    });
    auth.onAuthStateChanged(function (u) { uid = u && u.uid; gambar(); });
  }

  function polling(el, batas) {
    var daftar = [], suara = {}, lepas = {};
    function gambar() {
      el.innerHTML = daftar.length ? daftar.map(function (p) {
        var s = suara[p.id] || [], saya = s.filter(function (x) { return x.id === uid; })[0];
        var buka = !p.tutup, hasil = saya || !buka;
        return '<article class="pol"><h3>' + esc(p.tanya) + "</h3>" + p.pilihan.map(function (o, i) {
          var n = s.filter(function (x) { return x.p === i; }).length, persen = s.length ? Math.round(n / s.length * 100) : 0;
          return '<button data-pol="' + esc(p.id) + '" data-p="' + i + '"' + (buka ? "" : " disabled") + (saya && saya.p === i ? ' aria-pressed="true"' : "") + ">" +
            (hasil ? '<i style="width:' + persen + '%"></i>' : "") + "<span>" + esc(o) + "</span>" + (hasil ? "<b>" + persen + "%</b>" : "") + "</button>";
        }).join("") + '<p class="meta">' + s.length + " suara" + (buka ? "" : ", polling ditutup") + "</p></article>";
      }).join("") : '<p class="kosong">Belum ada polling.</p>';
    }
    db.collection("polling").orderBy("ts", "desc").limit(batas || 6).onSnapshot(function (s) {
      daftar = s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
      daftar.forEach(function (p) {
        if (lepas[p.id]) return;
        lepas[p.id] = db.collection("polling").doc(p.id).collection("suara").onSnapshot(function (q) {
          suara[p.id] = q.docs.map(function (d) { return { id: d.id, p: d.data().p }; });
          gambar();
        }, function () {});
      });
      gambar();
    }, function () { el.innerHTML = '<p class="kosong">Polling belum bisa dimuat.</p>'; });
    el.addEventListener("click", function (e) {
      var b = e.target.closest("[data-pol]");
      if (!b) return;
      Member.masuk().then(function (u) {
        uid = u.uid;
        return db.collection("polling").doc(b.getAttribute("data-pol")).collection("suara").doc(u.uid).set({ p: Number(b.getAttribute("data-p")) });
      }).catch(Member.galat);
    });
    auth.onAuthStateChanged(function (u) { uid = u && u.uid; gambar(); });
  }

  function galeri(el, dlg) {
    var daftar = [];
    db.collection("galeri").orderBy("ts", "desc").limit(48).onSnapshot(function (s) {
      daftar = s.docs.map(function (d) { return d.data(); }).filter(function (g) { return urlAman(g.url); });
      el.innerHTML = daftar.length ? daftar.map(function (g, i) {
        return '<button data-g="' + i + '" aria-label="' + esc(g.ket || "Buka media") + '">' + thumb({ media: g }) + "</button>";
      }).join("") : '<p class="kosong">Galeri masih kosong.</p>';
    }, function () { el.innerHTML = '<p class="kosong">Galeri belum bisa dimuat.</p>'; });
    el.onclick = function (e) {
      var b = e.target.closest("[data-g]");
      if (!b) return;
      var g = daftar[b.getAttribute("data-g")];
      var isi = g.type === "video" ? '<video src="' + esc(g.url) + '" controls autoplay playsinline></video>'
        : g.type === "youtube" ? '<iframe src="' + esc(srcTanam(g.url)) + '" allowfullscreen title="Video"></iframe>'
        : '<img src="' + esc(g.url) + '" alt="">';
      dlg.innerHTML = isi + "<p>" + esc(g.ket || "") + '</p><form method="dialog"><button>Tutup</button></form>';
      dlg.showModal();
    };
    dlg.addEventListener("close", function () { dlg.innerHTML = ""; });
  }

  return { agenda: agenda, polling: polling, galeri: galeri };
})();
