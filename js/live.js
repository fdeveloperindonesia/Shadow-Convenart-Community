kepala("live");
Chat.mount($("chat"), { channel: "live", judul: "Live chat" });

var bingkai = $("bingkai"), KOSONG = bingkai.innerHTML;
var sv = null, rtc = null, kunci = null, suara = false;
var berita = [], setelan = {}, st = {};

news.orderBy("ts", "desc").limit(40).onSnapshot(function (s) {
  berita = s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
  if (sv) sv.news(berita);
  lapisan();
}, function () {});
pengaturan.onSnapshot(function (d) {
  setelan = d.exists ? d.data() : {};
  if (sv) sv.set(setelan);
}, function () {});

function bongkar() {
  if (sv) sv.destroy();
  if (rtc) rtc.stop();
  sv = rtc = null;
  bingkai.innerHTML = "";
}

/* judul sela dan teks berjalan untuk mode video, link, dan kamera */
function lapisan() {
  var on = st.aktif === true && st.mode && st.mode !== "studio";
  var lama = bingkai.querySelector(".sela");
  if (lama) lama.remove();
  $("jalan").hidden = !on;
  if (!on) return;
  if (st.sela) {
    var e = document.createElement("div");
    e.className = "sela";
    e.innerHTML = "<b>Breaking news</b><p>" + esc(st.sela) + "</p>";
    bingkai.appendChild(e);
  }
  var t = (setelan.ticker || "").trim() || berita.slice(0, 8).map(function (n) { return n.title; }).join("   |   ") || "Shadow Covenant";
  if ($("teks").textContent !== t) {
    $("teks").textContent = t;
    $("teks").style.animationDuration = Math.max(15, t.length * 0.22) + "s";
  }
}
function jam() { $("jam").textContent = jamMenit(); }
jam(); setInterval(jam, 20000);

function videoBaru(src) {
  var v = document.createElement("video");
  v.muted = !suara; v.autoplay = true; v.playsInline = true;
  if (src) v.src = src;
  bingkai.appendChild(v);
  return v;
}

function pasang() {
  var mode = st.mode || "studio";
  $("ket").textContent = "";
  if (mode === "studio") {
    sv = Siaran.mount(bingkai, { mulai: ms(st.mulai) || st.ts || 1 });
    sv.set(setelan); sv.news(berita);
    if (suara) sv.suara(true);
    return;
  }
  if (mode === "video" && urlAman(st.url)) {
    /* posisi video mengikuti jam mulai, jadi semua penonton melihat bagian yang sama */
    var v = videoBaru(st.url);
    v.loop = true;
    v.addEventListener("loadedmetadata", function () {
      if (v.duration) v.currentTime = Math.max(0, (Date.now() - (ms(st.mulai) || st.ts)) / 1000) % v.duration;
      v.play().catch(function () {});
    });
  } else if (mode === "link" && srcTanam(st.url, true)) {
    var f = document.createElement("iframe");
    f.src = srcTanam(st.url, true);
    f.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
    f.allowFullscreen = true; f.title = "Siaran langsung";
    bingkai.appendChild(f);
    $("ket").textContent = "Suara diatur lewat tombol volume di pemutar.";
  } else if (mode === "kamera") {
    var k = videoBaru();
    rtc = RTC.tonton(k, function (s) { $("ket").textContent = s; });
  }
  var bug = document.createElement("div");
  bug.className = "bug";
  bug.innerHTML = "<b>LIVE</b><span>SC News</span>";
  bingkai.appendChild(bug);
}

function tombol() {
  var m = st.mode || "studio";
  $("snd").hidden = !st.aktif || m === "link";
  $("snd").textContent = suara ? "Matikan suara" : "Nyalakan suara";
}
function terapkan(d) {
  st = d.exists ? d.data({ serverTimestamps: "estimate" }) : {};
  var on = st.aktif === true;
  var baru = on ? [st.mode || "studio", st.url || "", ms(st.mulai) || st.ts].join("|") : "mati";
  if (baru !== kunci) {
    kunci = baru;
    bongkar();
    if (on) pasang(); else { bingkai.innerHTML = KOSONG; $("ket").textContent = ""; }
  }
  $("judul").textContent = on && st.judul ? st.judul : "Live Komunitas";
  lapisan();
  tombol();
}
statusLive.onSnapshot(terapkan, function () { $("ket").textContent = "Status siaran tidak bisa dimuat."; });

$("snd").onclick = function () {
  suara = !suara;
  if (sv) sv.suara(suara);
  var v = !sv && bingkai.querySelector("video");
  if (v) { v.muted = !suara; v.play().catch(function () {}); }
  tombol();
};
$("fs").onclick = function () {
  var w = $("layar");
  if (document.fullscreenElement) document.exitFullscreen();
  else if (w.requestFullscreen) w.requestFullscreen();
};
