/* Event Tahun Baru. Bisa diubah admin (tab Event); nilai di bawah dipakai kalau belum diatur. */
var Acara = (function () {
  var DEF = {
    aktif: true,
    judul: "Malam Tahun Baru 2027",
    waktu: Date.parse("2027-01-01T00:00:00+07:00"),
    isi: "Hitung mundur bareng member Shadow Covenant. Tulis ucapan dan harapanmu untuk tahun depan.",
    jadwal: ""
  };
  /* tampil sampai 7 hari setelah pergantian tahun */
  function tayang(e) { return e.aktif === true && Date.now() < e.waktu + 7 * 86400000; }
  function dengar(cb) {
    db.collection("settings").doc("event").onSnapshot(function (d) {
      cb(Object.assign({}, DEF, d.exists ? d.data() : {}));
    }, function () { cb(DEF); });
  }
  /* isi elemen dengan hitung mundur; onNol dipanggil sekali saat waktunya tiba */
  function hitung(el, waktu, onNol) {
    var lewat = waktu <= Date.now(), t;
    function gambar() {
      var s = Math.max(0, Math.ceil((waktu - Date.now()) / 1000));
      var bagian = [[Math.floor(s / 86400), "hari"], [Math.floor(s / 3600) % 24, "jam"], [Math.floor(s / 60) % 60, "menit"], [s % 60, "detik"]];
      el.innerHTML = s ? bagian.map(function (b) { return "<span><b>" + (b[0] < 10 ? "0" : "") + b[0] + "</b>" + b[1] + "</span>"; }).join("")
        : "<strong>Selamat Tahun Baru!</strong>";
      if (!s) { clearInterval(t); if (!lewat && onNol) onNol(); lewat = true; }
    }
    t = setInterval(gambar, 500);
    gambar();
    return function () { clearInterval(t); };
  }
  return { DEF: DEF, tayang: tayang, dengar: dengar, hitung: hitung };
})();
