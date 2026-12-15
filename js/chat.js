/* Chat realtime. Semua aturan (mute, kick, ban, kunci, slowmode) juga dijaga
   di server lewat firestore.rules; kode di sini hanya tampilannya. */
var Chat = (function () {
  var BAWAAN = [
    { id: "umum", nama: "umum", topik: "Ngobrol santai", urut: 1 },
    { id: "live", nama: "live", topik: "Komentar siaran langsung", urut: 2 },
    { id: "mabar", nama: "mabar", topik: "Cari teman main Roblox", urut: 3 },
    { id: "info-roblox", nama: "info-roblox", topik: "Update dan info game", urut: 4 },
    { id: "tahun-baru", nama: "tahun-baru", topik: "Ucapan dan harapan tahun baru", urut: 5 }
  ];
  var EMOJI = ["👍", "❤️", "😂", "🔥", "😮"];

  function mount(root, opts) {
    opts = opts || {};
    var cid = opts.channel || "umum";
    var saya = null, profil = null, sanksi = {}, admins = {}, mods = {}, ch = {};
    var sesiSiap = false, pesan = [], balas = null, lepas = [], lepasPesan = null, lepasCh = null, timer = null, detak = null, terakhir = 0;

    root.classList.add("cht");
    root.innerHTML =
      '<div class="cht-kop"><b class="cht-nama"></b><span class="cht-topik"></span><button type="button" class="cht-aku polos" hidden></button></div>' +
      '<div class="cht-pin" hidden></div>' +
      '<div class="cht-isi" role="log" aria-live="polite"></div>' +
      '<div class="cht-blok" hidden></div>' +
      '<div class="cht-bawah">' +
      '<form class="cht-gabung"><label>Nama panggilan kamu<input maxlength="20" minlength="2" required placeholder="contoh: Raka" autocomplete="nickname"></label><button>Gabung chat</button></form>' +
      '<div class="cht-balas" hidden><span></span><button type="button" class="polos">Batal</button></div>' +
      '<form class="cht-kirim" hidden><textarea rows="1" maxlength="500" aria-label="Tulis pesan"></textarea><button>Kirim</button></form>' +
      '<p class="cht-info" role="status"></p></div>' +
      '<dialog></dialog>';
    var q = function (s) { return root.querySelector(s); };
    var isi = q(".cht-isi"), kirim = q(".cht-kirim"), ta = kirim.querySelector("textarea"),
        gabung = q(".cht-gabung"), blok = q(".cht-blok"), dlg = q("dialog"), info = q(".cht-info");

    function ref(id) { return db.collection("channels").doc(id || cid); }
    function staf() { return !!(saya && (admins[saya.uid] || mods[saya.uid])); }
    function admin() { return !!(saya && admins[saya.uid]); }
    function lapor(t) { info.textContent = t || ""; clearTimeout(info.t); if (t) info.t = setTimeout(function () { info.textContent = ""; }, 5000); }
    function gagal() { lapor("Tidak diizinkan. Cek status kamu atau aturan Firestore."); }
    function lencana(uid) { return admins[uid] ? '<i class="l-admin">Admin</i>' : mods[uid] ? '<i class="l-mod">Mod</i>' : ""; }
    function warna(uid) {
      for (var h = 0, i = 0; i < uid.length; i++) h = (h * 31 + uid.charCodeAt(i)) % 360;
      return "hsl(" + h + " 70% 72%)";
    }
    function teks(t) {
      return esc(t).replace(/https:\/\/[^\s<]+/g, function (u) { return '<a href="' + u + '" target="_blank" rel="noopener nofollow ugc">' + u + "</a>"; });
    }

    /* ---------- tampilan ---------- */
    function keadaan() {
      var kini = Date.now();
      var ban = sanksi.banned === true, kick = ms(sanksi.kickSampai) > kini, mute = ms(sanksi.muteSampai) > kini;
      var ikut = !!(saya && profil);
      clearTimeout(timer);
      if (ban || kick) {
        blok.hidden = false; isi.hidden = true; q(".cht-pin").hidden = true;
        blok.innerHTML = "<h3>" + (ban ? "Kamu diban dari chat" : "Kamu di-kick dari chat") + "</h3><p>" +
          (ban ? "Hubungi admin kalau menurutmu ini keliru." : "Bisa masuk lagi pukul " + jamMenit(ms(sanksi.kickSampai)) + ".") + "</p>";
      } else { blok.hidden = true; isi.hidden = false; }
      var kunciCh = ch.kunci === true && !staf();
      gabung.hidden = !sesiSiap || ikut || ban || kick;
      kirim.hidden = !ikut || ban || kick;
      ta.disabled = kirim.querySelector("button").disabled = mute || kunciCh;
      ta.placeholder = mute ? "Kamu di-mute sampai " + jamMenit(ms(sanksi.muteSampai))
        : kunciCh ? "Channel dikunci, hanya admin dan moderator yang bisa menulis"
        : "Tulis pesan di #" + (ch.nama || cid) + (ch.lambat ? " (mode lambat " + ch.lambat + " detik)" : "");
      var aku = q(".cht-aku");
      aku.hidden = !ikut; if (ikut) aku.textContent = profil.nick;
      var habis = [ms(sanksi.kickSampai), ms(sanksi.muteSampai)].filter(function (x) { return x > kini; });
      if (habis.length) timer = setTimeout(function () { keadaan(); dengarPesan(); }, Math.min(2e9, Math.min.apply(null, habis) - kini + 500));
    }

    function kop() {
      q(".cht-nama").textContent = opts.judul || "#" + (ch.nama || cid);
      q(".cht-topik").textContent = opts.judul ? "" : ch.topik || "";
      var p = q(".cht-pin");
      p.hidden = !ch.pin || !isi || isi.hidden;
      if (ch.pin) p.innerHTML = "<span><b>Disematkan:</b> " + esc(ch.pin.nick) + ": " + teks(ch.pin.text) + "</span>" +
        (staf() ? '<button type="button" class="polos" data-lepas>Lepas</button>' : "");
    }

    function reaksiHtml(m) {
      var r = m.reaksi || {};
      var h = EMOJI.map(function (e) {
        var n = Object.keys(r).filter(function (k) { return r[k] === e; }).length;
        return n ? '<button type="button" data-r="' + e + '" aria-pressed="' + !!(saya && r[saya.uid] === e) + '">' + e + " " + n + "</button>" : "";
      }).join("");
      return h ? '<div class="reaksi">' + h + "</div>" : "";
    }
    /* satu reaksi per orang per pesan; pilih yang sama lagi untuk mencabut */
    function beriReaksi(m, e) {
      if (!saya || !profil || !m.id) return lapor("Gabung chat dulu untuk memberi reaksi.");
      var d = {};
      d["reaksi." + saya.uid] = (m.reaksi || {})[saya.uid] === e ? firebase.firestore.FieldValue.delete() : e;
      ref().collection("pesan").doc(m.id).update(d).catch(gagal);
    }

    function gambar() {
      var dekat = isi.scrollHeight - isi.scrollTop - isi.clientHeight < 90;
      var lalu = null;
      isi.innerHTML = pesan.length ? pesan.map(function (m, i) {
        var t = ms(m.ts) || Date.now();
        var sambung = lalu && lalu.uid === m.uid && t - (ms(lalu.ts) || t) < 300000 && !m.balas;
        lalu = m;
        var sebut = profil && m.uid !== saya.uid && m.text.toLowerCase().indexOf("@" + profil.nick.toLowerCase()) >= 0;
        return '<div class="psn' + (sambung ? " sambung" : "") + (sebut ? " sebut" : "") + '" data-i="' + i + '">' +
          (m.balas ? '<div class="kutip">' + esc(m.balas.nick) + ": " + esc(m.balas.text) + "</div>" : "") +
          (sambung ? "" : '<div class="siapa"><button type="button" data-orang style="color:' + warna(m.uid) + '">' + esc(m.nick) + "</button>" +
            '<small class="tag">#' + esc(m.uid.slice(0, 4)) + "</small>" + lencana(m.uid) + "<time>" + waktu(t) + "</time></div>") +
          '<div class="teks">' + teks(m.text) + "</div>" + reaksiHtml(m) + '<button type="button" class="opsi" data-opsi aria-label="Opsi pesan">⋯</button></div>';
      }).join("") : '<p class="sepi">Belum ada pesan. Mulai obrolannya.</p>';
      if (dekat) isi.scrollTop = isi.scrollHeight;
    }

    function dengarPesan() {
      if (lepasPesan) { lepasPesan(); lepasPesan = null; }
      pesan = [];
      if (!saya) { isi.innerHTML = '<p class="sepi">Masukkan nama panggilan untuk membaca dan ikut ngobrol.</p>'; return; }
      if (sanksi.banned === true || ms(sanksi.kickSampai) > Date.now()) return;
      isi.scrollTop = 0;
      lepasPesan = ref().collection("pesan").orderBy("ts", "asc").limitToLast(80).onSnapshot(function (s) {
        pesan = s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data({ serverTimestamps: "estimate" })); });
        gambar();
      }, function () { isi.innerHTML = '<p class="sepi">Pesan tidak bisa dimuat.</p>'; });
    }

    function dengarChannel() {
      if (lepasCh) lepasCh();
      var bawaan = BAWAAN.filter(function (c) { return c.id === cid; })[0] || {};
      ch = bawaan; kop();
      if (!saya) return;
      lepasCh = ref().onSnapshot(function (d) { ch = d.exists ? d.data() : bawaan; kop(); keadaan(); }, function () {});
    }

    /* ---------- aksi ---------- */
    function sanksikan(uid, data, pesanOk) {
      data.oleh = saya.uid;
      db.collection("sanksi").doc(uid).set(data, { merge: true }).then(function () { lapor(pesanOk); }).catch(gagal);
    }
    function sampai(menit) { return firebase.firestore.Timestamp.fromMillis(Date.now() + menit * 60000); }

    function menu(m) {
      var milik = saya && m.uid === saya.uid;
      var a = [];
      if (m.id && profil) a.push(["balas", "Balas"]);
      if (m.id && (milik || staf())) a.push(["hapus", "Hapus pesan"]);
      if (m.id && staf()) a.push(["pin", "Sematkan pesan"]);
      var bisaTindak = staf() && !milik && !admins[m.uid] && (admin() || !mods[m.uid]);
      if (bisaTindak) {
        a.push(["m5", "Mute 5 menit"], ["m60", "Mute 1 jam"], ["m1440", "Mute 24 jam"], ["unmute", "Cabut mute"],
          ["kick", "Kick (10 menit)"], ["sapu", "Hapus semua pesannya di sini"]);
        if (admin()) a.push(["ban", "Ban permanen"], mods[m.uid] ? ["turun", "Cabut moderator"] : ["naik", "Jadikan moderator"]);
      }
      dlg.innerHTML = "<h3>" + esc(m.nick) + ' <small class="tag">#' + esc(m.uid.slice(0, 4)) + "</small></h3>" +
        (m.id && profil ? '<div class="pilih-emoji">' + EMOJI.map(function (e) { return '<button type="button" data-e="' + e + '">' + e + "</button>"; }).join("") + "</div>" : "") +
        '<div class="cht-menu">' + a.map(function (x) { return '<button type="button" class="polos' + (x[0] === "ban" ? " bahaya" : "") + '" data-a="' + x[0] + '">' + x[1] + "</button>"; }).join("") +
        '<button type="button" data-a="tutup">Tutup</button></div>';
      dlg.onclick = function (e) {
        var em = e.target.getAttribute("data-e");
        if (em) { dlg.close(); return beriReaksi(m, em); }
        var k = e.target.getAttribute("data-a");
        if (!k) return;
        dlg.close();
        var n = m.nick;
        if (k === "balas") { balas = { nick: n, text: m.text.slice(0, 120) }; q(".cht-balas").hidden = false; q(".cht-balas span").textContent = "Membalas " + n; ta.focus(); }
        else if (k === "hapus") ref().collection("pesan").doc(m.id).delete().catch(gagal);
        else if (k === "pin") ref().set(Object.assign({ nama: ch.nama || cid, topik: ch.topik || "", urut: ch.urut || 9 }, { pin: { nick: n, text: m.text } }), { merge: true }).catch(gagal);
        else if (k === "m5" || k === "m60" || k === "m1440") sanksikan(m.uid, { nick: n, muteSampai: sampai(Number(k.slice(1))) }, n + " di-mute.");
        else if (k === "unmute") sanksikan(m.uid, { nick: n, muteSampai: sampai(0) }, "Mute " + n + " dicabut.");
        else if (k === "kick") sanksikan(m.uid, { nick: n, kickSampai: sampai(10) }, n + " di-kick.");
        else if (k === "ban") { if (confirm("Ban " + n + " secara permanen?")) sanksikan(m.uid, { nick: n, banned: true }, n + " diban."); }
        else if (k === "naik") db.collection("mods").doc(m.uid).set({ nick: n }).then(function () { lapor(n + " jadi moderator."); }).catch(gagal);
        else if (k === "turun") db.collection("mods").doc(m.uid).delete().catch(gagal);
        else if (k === "sapu") pesan.filter(function (p) { return p.uid === m.uid; }).forEach(function (p) { ref().collection("pesan").doc(p.id).delete().catch(gagal); });
      };
      dlg.showModal();
    }

    isi.onclick = function (e) {
      var row = e.target.closest(".psn");
      if (row && e.target.hasAttribute("data-r")) return beriReaksi(pesan[row.getAttribute("data-i")], e.target.getAttribute("data-r"));
      if (row && (e.target.hasAttribute("data-orang") || e.target.hasAttribute("data-opsi"))) menu(pesan[row.getAttribute("data-i")]);
    };
    q(".cht-pin").onclick = function (e) {
      if (e.target.hasAttribute("data-lepas")) ref().update({ pin: null }).catch(gagal);
    };
    q(".cht-balas button").onclick = function () { balas = null; q(".cht-balas").hidden = true; };

    function simpanNick(nick) {
      nick = nick.replace(/\s+/g, " ").trim().slice(0, 20);
      if (nick.length < 2) return Promise.reject();
      var r = db.collection("users").doc(saya.uid);
      return r.get().then(function (d) {
        return d.exists ? r.update({ nick: nick, lastSeen: cap() }) : r.set({ nick: nick, dibuat: cap(), lastSeen: cap() });
      });
    }
    gabung.onsubmit = function (e) {
      e.preventDefault();
      var nick = gabung.querySelector("input").value;
      var siap = saya ? Promise.resolve() : auth.signInAnonymously().then(function (c) { saya = c.user; });
      siap.then(function () { return simpanNick(nick); })
        .catch(function (er) { info.textContent = sebabGagal(er); });
    };
    function sebabGagal(er) {
      var k = (er && er.code) || "";
      if (!er) return "Nama panggilan minimal 2 huruf.";
      if (k === "auth/operation-not-allowed" || k === "auth/admin-restricted-operation")
        return "Login tamu belum aktif. Admin: Firebase > Authentication > Sign-in method > aktifkan Anonymous.";
      if (k === "permission-denied")
        return "Ditolak Firestore. Admin: publish isi firestore.rules di Firebase > Firestore > Rules.";
      if (k === "auth/operation-not-supported-in-this-environment")
        return "Website dibuka langsung dari file. Upload dulu ke hosting, lalu buka lewat alamat https.";
      if (k === "auth/network-request-failed" || k === "unavailable") return "Koneksi bermasalah. Coba lagi.";
      return "Gagal gabung (" + (k || er.message) + ").";
    }
    q(".cht-aku").onclick = function () {
      var n = prompt("Ganti nama panggilan", profil.nick);
      if (n) simpanNick(n).catch(function () { lapor("Nama harus 2 sampai 20 huruf."); });
    };

    kirim.onsubmit = function (e) {
      e.preventDefault();
      var t = ta.value.trim();
      if (!t || ta.disabled) return;
      var jeda = Math.max(1, staf() ? 1 : ch.lambat || 0) * 1000, sisa = jeda + 150 - (Date.now() - terakhir);
      if (sisa > 0) return lapor("Tunggu " + Math.ceil(sisa / 1000) + " detik sebelum kirim lagi.");
      var m = ref().collection("pesan").doc(), b = db.batch(), lama = balas;
      b.set(m, { uid: saya.uid, nick: profil.nick, text: t.slice(0, 500), ts: cap(), balas: balas });
      b.update(db.collection("users").doc(saya.uid), { lastMsg: cap(), lastId: m.id, lastSeen: cap() });
      terakhir = Date.now();
      ta.value = ""; balas = null; q(".cht-balas").hidden = true; ta.focus();
      b.commit().catch(function () {
        ta.value = t; balas = lama;
        lapor("Pesan tidak terkirim. Mungkin terlalu cepat, kamu di-mute, atau channel dikunci.");
      });
      isi.scrollTop = isi.scrollHeight;
    };
    ta.onkeydown = function (e) {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); kirim.requestSubmit(); }
    };

    /* ---------- sesi ---------- */
    function putus() {
      lepas.forEach(function (f) { f(); }); lepas = [];
      clearInterval(detak);
      admins = {}; mods = {}; sanksi = {}; profil = null;
    }
    var lepasAuth = auth.onAuthStateChanged(function (u) {
      putus();
      saya = u;
      sesiSiap = true;
      if (u) {
        lepas.push(db.collection("users").doc(u.uid).onSnapshot(function (d) {
          profil = d.exists ? d.data() : null; keadaan(); gambar(); if (opts.onPeran) opts.onPeran(api);
        }, function () {}));
        lepas.push(db.collection("sanksi").doc(u.uid).onSnapshot(function (d) {
          var blokir = function () { return sanksi.banned === true || ms(sanksi.kickSampai) > Date.now(); };
          var dulu = blokir();
          sanksi = d.exists ? d.data() : {};
          keadaan(); kop();
          if (dulu !== blokir() || (!lepasPesan && !blokir())) dengarPesan();
        }, function () {}));
        ["admins", "mods"].forEach(function (col) {
          lepas.push(db.collection(col).onSnapshot(function (s) {
            var o = {};
            s.docs.forEach(function (d) { o[d.id] = true; });
            if (col === "admins") admins = o; else mods = o;
            keadaan(); kop(); gambar(); if (opts.onPeran) opts.onPeran(api);
          }, function () {}));
        });
        detak = setInterval(function () {
          if (profil && !document.hidden) db.collection("users").doc(u.uid).update({ lastSeen: cap() }).catch(function () {});
        }, 180000);
        db.collection("users").doc(u.uid).update({ lastSeen: cap() }).catch(function () {});
      }
      dengarChannel(); dengarPesan(); keadaan();
    });

    var api = {
      pindah: function (id) {
        if (id === cid) return;
        cid = id; balas = null; q(".cht-balas").hidden = true; sudahKosong();
        dengarChannel(); dengarPesan(); keadaan();
      },
      channel: function () { return cid; },
      menu: menu,
      peran: function () { return { saya: saya, profil: profil, staf: staf(), admin: admin(), admins: admins, mods: mods }; }
    };
    function sudahKosong() { isi.innerHTML = ""; q(".cht-pin").hidden = true; }
    dengarChannel(); keadaan();
    return api;
  }

  return { mount: mount, BAWAAN: BAWAAN };
})();
