/* Ruang kontrol siaran ala OBS.
   PREVIEW = yang sedang disiapkan (hanya admin). PROGRAM = yang dilihat penonton. */
var Studio = (function () {
  var pilih = "studio", stNow = {}, tangkap = { kamera: null, layar: null }, mik = null;
  var keluar = null, host = null, jenisProgram = null, fileUrl = null, svPre = null, svPro = null, kunciPro = null;
  var ac = null, tujuan = null, analis = null, gainMik = null, gainLayar = null, nodeMik = null, nodeLayar = null;
  var NAMA = { studio: "Studio berita", video: "Video", link: "Link live", kamera: "Kamera", layar: "Layar" };

  /* ---------- audio: semua sumber dicampur jadi satu track ---------- */
  function audio() {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      tujuan = ac.createMediaStreamDestination(); analis = ac.createAnalyser(); analis.fftSize = 512;
      gainMik = ac.createGain(); gainLayar = ac.createGain();
      [gainMik, gainLayar].forEach(function (g) { g.connect(tujuan); g.connect(analis); });
      aturGain(); meter();
    }
    if (ac.state === "suspended") ac.resume();
  }
  function aturGain() {
    if (!ac) return;
    gainMik.gain.value = $("mxMikOn").checked ? $("mxMik").value / 100 : 0;
    gainLayar.gain.value = $("mxLayarOn").checked ? $("mxLayar").value / 100 : 0;
  }
  function sambung(lama, stream, gain) {
    if (lama) lama.disconnect();
    if (!stream || !stream.getAudioTracks().length) return null;
    var n = ac.createMediaStreamSource(new MediaStream(stream.getAudioTracks()));
    n.connect(gain);
    return n;
  }
  function meter() {
    var data = new Uint8Array(analis.fftSize);
    setInterval(function () {
      analis.getByteTimeDomainData(data);
      var puncak = 0;
      for (var i = 0; i < data.length; i++) puncak = Math.max(puncak, Math.abs(data[i] - 128));
      $("vu").style.width = Math.min(100, puncak / 128 * 140) + "%";
    }, 100);
  }

  /* ---------- kamera dan layar ---------- */
  function hentikan(s) { if (s) s.getTracks().forEach(function (t) { t.stop(); }); }
  function ambil(jenis) {
    var d = navigator.mediaDevices;
    if (!d || (jenis === "layar" && !d.getDisplayMedia)) return pesan("sm2", "Perangkat atau browser ini tidak mendukung " + NAMA[jenis].toLowerCase() + ".", true);
    audio();
    var p = jenis === "layar" ? d.getDisplayMedia({ video: true, audio: true })
      : d.getUserMedia({ video: { facingMode: "user" }, audio: true });
    p.then(function (s) {
      hentikan(tangkap[jenis]);
      tangkap[jenis] = s;
      s.getVideoTracks()[0].onended = function () {
        tangkap[jenis] = null; gambarPre();
        pesan("sm2", NAMA[jenis] + " berhenti." + (jenisProgram === jenis ? " Penonton tidak melihat gambar, pilih sumber lain lalu Tayangkan." : ""), true);
      };
      if (jenis === "kamera") { mik = s; nodeMik = sambung(nodeMik, s, gainMik); }
      else {
        nodeLayar = sambung(nodeLayar, s, gainLayar);
        /* bagikan layar tetap butuh mik untuk komentar */
        if (!mik) d.getUserMedia({ audio: true }).then(function (a) { mik = a; nodeMik = sambung(nodeMik, a, gainMik); }).catch(function () {});
      }
      gambarPre();
      pesan("sm2", NAMA[jenis] + " siap di Preview.");
    }).catch(function () { pesan("sm2", "Izin " + NAMA[jenis].toLowerCase() + " ditolak.", true); });
  }

  /* ---------- monitor ---------- */
  function elemenVideo(box, src, stream) {
    var v = document.createElement("video");
    v.muted = true; v.autoplay = true; v.playsInline = true; v.loop = true;
    if (stream) v.srcObject = stream; else v.src = src;
    box.appendChild(v);
    return v;
  }
  function elemenLink(box, url) {
    var f = document.createElement("iframe");
    f.src = srcTanam(url, true); f.title = "Monitor link"; f.allow = "autoplay; encrypted-media";
    box.appendChild(f);
  }
  function kosong(box, teks) { box.innerHTML = '<p class="obs-kosong">' + esc(teks) + "</p>"; }
  function studioKe(box, mulai) {
    var sv = Siaran.mount(box, { mulai: mulai });
    sv.set(baca()); sv.news(daftar);
    return sv;
  }
  function gambarPre() {
    var box = $("monPre");
    if (svPre) { svPre.destroy(); svPre = null; }
    box.innerHTML = "";
    if (pilih === "studio") svPre = studioKe(box);
    else if (pilih === "video") {
      var src = fileUrl || urlAman($("su").value);
      if (src) elemenVideo(box, src); else kosong(box, "Pilih file video atau tempel link mp4.");
    } else if (pilih === "link") {
      var u = urlAman($("sk").value);
      if (u && srcTanam(u)) elemenLink(box, u); else kosong(box, "Tempel link YouTube, Twitch, atau Player link Cloudinary.");
    } else if (tangkap[pilih]) elemenVideo(box, "", tangkap[pilih]);
    else kosong(box, pilih === "kamera" ? "Klik Nyalakan kamera." : "Klik Pilih layar.");
  }
  function gambarPro() {
    var on = stNow.aktif === true, mode = stNow.mode || "studio";
    var kunci = on ? [mode, stNow.url || "", ms(stNow.mulai), !!host].join("|") : "mati";
    if (kunci === kunciPro) return;
    kunciPro = kunci;
    var box = $("monPro");
    if (svPro) { svPro.destroy(); svPro = null; }
    box.innerHTML = "";
    if (!on) return kosong(box, "Tidak sedang siaran.");
    if (mode === "studio") svPro = studioKe(box, ms(stNow.mulai) || stNow.ts);
    else if (mode === "video") elemenVideo(box, stNow.url);
    else if (mode === "link") elemenLink(box, stNow.url);
    else if (host) elemenVideo(box, "", keluar);
    else kosong(box, "Kamera tidak tersambung dari halaman ini. Nyalakan kamera lagi lalu klik Tayangkan.");
  }

  /* ---------- kontrol ---------- */
  function pilihSumber(s) {
    pilih = s;
    [].forEach.call($("sumber").children, function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-s") === s); });
    ["studio", "video", "link", "kamera", "layar"].forEach(function (m) { $("m-" + m).hidden = m !== s; });
    gambarPre(); tombol();
  }
  function tombol() {
    var on = stNow.aktif === true;
    $("go").textContent = on ? "Tayangkan Preview" : "Mulai siaran";
    $("end").disabled = !on; $("brOn").disabled = $("brOff").disabled = !on;
    $("obsLive").classList.toggle("on", on);
    $("sl").textContent = on ? "LIVE" : "OFFLINE";
    $("proNama").textContent = on ? (NAMA[jenisProgram] || NAMA[stNow.mode || "studio"]) : "";
    $("preNama").textContent = NAMA[pilih];
  }
  function hentikanHost() {
    if (host) { host.stop(); host = null; }
    keluar = null; jenisProgram = null;
    $("kn").textContent = "";
  }
  function tulis(data) {
    return statusLive.set(Object.assign({ aktif: true, ts: Date.now(), mulai: cap(), judul: $("sj").value.trim(), sela: "" }, data));
  }
  function tayangkanTangkapan(jenis) {
    var s = tangkap[jenis];
    if (!s) return Promise.reject(new Error(jenis === "kamera" ? "Nyalakan kamera dulu." : "Pilih layar dulu."));
    audio();
    var video = s.getVideoTracks()[0];
    /* sudah live dari kamera/layar: tukar gambar tanpa memutus penonton */
    if (host && stNow.aktif && stNow.mode === "kamera") {
      host.ganti(video); jenisProgram = jenis; kunciPro = null; gambarPro(); tombol();
      return statusLive.set({ judul: $("sj").value.trim() }, { merge: true });
    }
    hentikanHost();
    keluar = new MediaStream([video].concat(tujuan.stream.getAudioTracks()));
    host = RTC.siarkan(keluar, function (n) { $("kn").textContent = n + " penonton"; });
    jenisProgram = jenis;
    return tulis({ mode: "kamera", url: "" });
  }
  function tayangkan() {
    var p;
    if (pilih === "kamera" || pilih === "layar") p = tayangkanTangkapan(pilih);
    else if (pilih === "studio") p = tulis({ mode: "studio", url: "" }).then(hentikanHost);
    else if (pilih === "link") {
      var u = urlAman($("sk").value);
      p = u && srcTanam(u) ? tulis({ mode: "link", url: u }).then(hentikanHost) : Promise.reject(new Error("Tempel link YouTube, Twitch, atau Player link Cloudinary."));
    } else {
      var f = $("sf").files[0];
      p = (f ? unggah(f, $("sg")) : mediaLink($("su").value)).then(function (m) {
        if (m.type !== "video") throw new Error("Itu bukan video. Upload file video atau pakai link mp4.");
        $("su").value = m.url; $("sf").value = ""; fileUrl = null;
        return tulis({ mode: "video", url: m.url }).then(hentikanHost);
      });
    }
    $("go").disabled = true; pesan("sm2", "Menyiapkan…");
    p.then(function () { pesan("sm2", "Sudah tayang di Program."); })
      .catch(function (er) { pesan("sm2", (er && er.message) || "Gagal memulai siaran.", true); })
      .then(function () { $("go").disabled = false; });
  }
  function matikan() {
    hentikanHost();
    hentikan(tangkap.kamera); hentikan(tangkap.layar); hentikan(mik);
    tangkap = { kamera: null, layar: null }; mik = null;
  }

  $("sumber").onclick = function (e) { var b = e.target.closest("[data-s]"); if (b) pilihSumber(b.getAttribute("data-s")); };
  $("kk").onclick = function () { ambil("kamera"); };
  $("ky").onclick = function () { ambil("layar"); };
  $("sf").onchange = function () {
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    fileUrl = this.files[0] ? URL.createObjectURL(this.files[0]) : null;
    gambarPre();
  };
  $("su").onchange = $("sk").onchange = gambarPre;
  ["mxMik", "mxMikOn", "mxLayar", "mxLayarOn"].forEach(function (id) { $(id).oninput = aturGain; });
  $("go").onclick = tayangkan;
  $("end").onclick = function () {
    if (!confirm("Akhiri siaran sekarang?")) return;
    matikan(); gambarPre();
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
  setInterval(function () {
    var d = stNow.aktif ? Math.max(0, Math.floor((Date.now() - ms(stNow.mulai)) / 1000)) : 0;
    $("obsJam").textContent = [d / 3600, d / 60 % 60, d % 60].map(function (n) { n = Math.floor(n); return (n < 10 ? "0" : "") + n; }).join(":");
  }, 500);

  /* monitor baru dipasang saat tab Siaran dibuka; halaman admin dilebarkan */
  var sudah = false;
  $("tabs").addEventListener("click", function (e) {
    var p = e.target.getAttribute("data-p");
    if (!p) return;
    document.querySelector("main").classList.toggle("lebar", p === "siaran");
    if (p === "siaran" && !sudah) { sudah = true; pilihSumber("studio"); kunciPro = null; gambarPro(); }
  });

  return {
    keadaan: function (s) { stNow = s; if (sudah) gambarPro(); tombol(); },
    matikan: matikan
  };
})();
