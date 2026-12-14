var Siaran = (function () {
  var DEF = {
    intro: true, introJudul: "Shadow Covenant News", introSub: "Siaran langsung komunitas", introDetik: 4,
    label: "LIVE", ukuranJudul: 100, ukuranIsi: 100, aksen: "#d0111d", ticker: "", tickerKec: 5,
    anim: "geser", tampil: 8, jeda: 0, jumlah: 10,
    suara: true, suaraKec: 100, sapaan: "Selamat datang di siaran Shadow Covenant News."
  };

  var CSS = [
    ".sv{container-type:inline-size;position:relative;width:100%;aspect-ratio:16/9;overflow:hidden;background:#000;color:#fff;font-family:Archivo,system-ui,sans-serif;text-align:left;--a:#d0111d;--j:1;--i:1}",
    ".sv *{box-sizing:border-box;margin:0}",
    ".sv-bg{position:absolute;inset:0;background:#17171b}",
    ".sv-bg::after{content:'';position:absolute;left:0;top:0;bottom:0;width:58%;background:#101013;clip-path:polygon(0 0,100% 0,78% 100%,0 100%)}",
    ".sv-logo{position:absolute;right:9cqw;top:6cqw;width:28cqw;mix-blend-mode:lighten}",
    ".sv-media{position:absolute;inset:0;background:#000}",
    ".sv-media:empty{display:none}",
    ".sv-media img,.sv-media video,.sv-media iframe{width:100%;height:100%;object-fit:contain;border:0;display:block}",
    ".sv-top{position:absolute;left:3cqw;top:2.4cqw;display:flex;align-items:stretch;z-index:2;font-weight:800;font-size:1.8cqw}",
    ".sv-live{display:flex;align-items:center;background:var(--a);padding:.5cqw 1.3cqw}",
    ".sv-name{background:#000;padding:.5cqw 1.3cqw;font-stretch:118%}",
    ".sv-lt{position:absolute;left:3cqw;right:3cqw;bottom:6.8cqw;z-index:2;opacity:0;transition:opacity .35s ease,transform .35s ease}",
    ".sv-lt.a-geser{transform:translateX(-12cqw)}",
    ".sv-lt.a-naik{transform:translateY(6cqw)}",
    ".sv-lt.a-zoom{transform:scale(.9);transform-origin:left bottom}",
    ".sv-lt.in{opacity:1;transform:none}",
    ".sv-kat{display:inline-block;background:var(--a);padding:.45cqw 1.6cqw;font-weight:800;font-size:1.7cqw}",
    ".sv-jud{background:#fff;color:#111;font-weight:800;font-stretch:78%;font-size:calc(4cqw*var(--j));line-height:1.1;padding:1cqw 1.6cqw}",
    ".sv-isi{background:#000d;padding:.8cqw 1.6cqw;font-size:calc(1.9cqw*var(--i));line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
    ".sv-tick{position:absolute;left:0;right:0;bottom:0;height:4.6cqw;display:flex;z-index:2;background:#000;font-size:2cqw}",
    ".sv-jam{background:#fff;color:#000;padding:0 2cqw;display:grid;place-items:center;font-weight:800}",
    ".sv-run{flex:1;overflow:hidden;white-space:nowrap;display:flex;align-items:center}",
    ".sv-run span{display:inline-block;animation:svr linear infinite;will-change:transform}",
    ".sv-intro{position:absolute;inset:0;z-index:5;background:#000;display:grid;place-content:center;justify-items:center;gap:1.4cqw;text-align:center;opacity:0;visibility:hidden;transition:opacity .5s,visibility .5s}",
    ".sv-intro.on{opacity:1;visibility:visible}",
    ".sv-intro img{width:17cqw}",
    ".sv-intro h3{font-weight:900;font-stretch:118%;font-size:4.4cqw}",
    ".sv-intro i{display:block;height:.7cqw;width:0;background:var(--a);transition:width 1.1s ease .2s}",
    ".sv-intro.on i{width:44cqw}",
    ".sv-intro p{font-size:2cqw}",
    "@keyframes svr{to{transform:translateX(-50%)}}"
  ].join("");

  var HTML = '<div class="sv"><div class="sv-bg"></div><img class="sv-logo" src="logo.png" alt=""><div class="sv-media"></div>' +
    '<div class="sv-top"><div class="sv-live"><span></span></div><div class="sv-name">SC News</div></div>' +
    '<div class="sv-lt"><div class="sv-kat"></div><div class="sv-jud"></div><div class="sv-isi"></div></div>' +
    '<div class="sv-tick"><div class="sv-jam"></div><div class="sv-run"></div></div>' +
    '<div class="sv-intro"><img src="logo.png" alt=""><h3></h3><i></i><p></p></div></div>';

  var TIMING = ["intro", "introJudul", "introSub", "introDetik", "tampil", "jeda", "jumlah", "suara", "suaraKec"];
  var HOLD = [{ cat: "Info", title: "Siaran segera dimulai", body: "Berita terbaru komunitas akan tampil di sini." }];

  function mount(host, opts) {
    opts = opts || {};
    if (!document.getElementById("sv-css")) {
      var st = document.createElement("style");
      st.id = "sv-css";
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    host.innerHTML = HTML;
    var q = function (c) { return host.querySelector(c); };
    var root = q(".sv"), lt = q(".sv-lt"), kat = q(".sv-kat"), jud = q(".sv-jud"), isi = q(".sv-isi"),
        run = q(".sv-run"), intro = q(".sv-intro");
    var cfg = Object.assign({}, DEF), all = [], list = [];
    var t = null, rs = null, started = false, gotSet = false, gotNews = false;
    var t0 = opts.mulai || Date.now(), curKey = null, audio = false;
    var synth = window.speechSynthesis;

    function jam() {
      q(".sv-jam").textContent = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }).replace(":", ".");
    }
    jam();
    var jt = setInterval(jam, 20000);

    /* ---------- suara narator ---------- */
    function voice() {
      var vs = (synth && synth.getVoices()) || [];
      for (var k = 0; k < vs.length; k++) if (/^id/i.test(vs[k].lang)) return vs[k];
      return null;
    }
    function stopSuara() { if (synth) synth.cancel(); }
    function ucap(txt) {
      if (!audio || !cfg.suara || !synth || !txt) return;
      synth.cancel();
      var parts = txt.match(/[^.!?\n]+[.!?]?/g) || [txt];
      var v = voice();
      parts.forEach(function (p) {
        p = p.trim();
        if (!p) return;
        var u = new SpeechSynthesisUtterance(p);
        u.lang = "id-ID";
        u.rate = Math.max(0.5, Math.min(1.6, cfg.suaraKec / 100));
        if (v) u.voice = v;
        synth.speak(u);
      });
    }
    function narasi(n) { return "Berita " + (n.cat || "Info") + ". " + (n.title || "") + ". " + (n.body || ""); }

    /* ---------- tampilan ---------- */
    function applyStyle() {
      root.style.setProperty("--a", cfg.aksen);
      root.style.setProperty("--j", cfg.ukuranJudul / 100);
      root.style.setProperty("--i", cfg.ukuranIsi / 100);
      q(".sv-live span").textContent = cfg.label;
      lt.className = "sv-lt a-" + cfg.anim + (lt.classList.contains("in") ? " in" : "");
    }

    function ticker() {
      var txt = (cfg.ticker || "").trim() ||
        all.slice(0, Number(cfg.jumlah)).map(function (n) { return n.title; }).join("     \u25C6     ") || "Shadow Covenant";
      var unit = txt + "     \u25C6     ";
      var half = new Array(Math.max(1, Math.ceil(140 / unit.length)) + 1).join(unit);
      var sp = document.createElement("span");
      sp.textContent = half + half;
      sp.style.animationDuration = Math.max(8, half.length * 0.14 * (5 / Math.max(1, Number(cfg.tickerKec)))) + "s";
      run.innerHTML = "";
      run.appendChild(sp);
    }

    /* ---------- jadwal siaran ----------
       Semua posisi dihitung dari waktu mulai (t0), jadi semua penonton
       yang memakai t0 yang sama melihat berita yang sama pada saat yang sama. */
    function items() { return list.length ? list : HOLD; }
    function isVideo(n) { return n.media && n.media.type === "video" && urlAman(n.media.url); }
    function durasi(arr) {
      var rate = Math.max(0.5, cfg.suaraKec / 100);
      return arr.map(function (n) {
        var d = Number(cfg.tampil);
        /* berita video tayang sampai videonya selesai (maks 5 menit) */
        if (isVideo(n) && n.media.dur) return Math.round(Math.max(3, Math.min(300, n.media.dur)) * 1000);
        if (cfg.suara) d = Math.max(d, Math.min(60, 1.5 + narasi(n).length / (14 * rate)));
        return Math.round(d * 1000);
      });
    }
    var mediaBox = q(".sv-media");
    function hideLt() {
      if (lt.classList.contains("in")) { lt.classList.remove("in"); stopSuara(); }
      mediaBox.innerHTML = "";
      curKey = null;
    }
    function pasangMedia(m, off) {
      mediaBox.innerHTML = "";
      if (!m || !urlAman(m.url)) return;
      var e;
      if (m.type === "image") e = document.createElement("img");
      else if (m.type === "video") {
        e = document.createElement("video");
        e.muted = !audio; e.playsInline = true; e.autoplay = true; e.loop = true;
        e.addEventListener("loadedmetadata", function () { if (off > 1500 && e.duration) e.currentTime = (off / 1000) % e.duration; });
      } else {
        var s = srcTanam(m.url, true);
        if (!s) return;
        e = document.createElement("iframe");
        e.allow = "autoplay; encrypted-media"; e.title = "Video berita";
        e.src = s;
      }
      if (e.tagName !== "IFRAME") e.src = m.url;
      mediaBox.appendChild(e);
    }
    function showItem(n, off) {
      var key = (n.id || "") + "|" + n.title + "|" + n.body + "|" + (n.media ? n.media.url : "");
      if (curKey !== key) {
        kat.textContent = n.cat || "Info";
        jud.textContent = n.title || "";
        isi.textContent = n.body || "";
        isi.style.display = n.body ? "" : "none";
        curKey = key;
        pasangMedia(n.media, off);
        if (off < 1500 && !isVideo(n)) ucap(narasi(n));
      }
      lt.classList.add("in");
    }
    function playIntro(el) {
      q(".sv-intro h3").textContent = cfg.introJudul;
      q(".sv-intro p").textContent = cfg.introSub;
      void intro.offsetWidth;
      intro.classList.add("on");
      if (el < 1500) ucap(cfg.sapaan);
    }

    function tick() {
      clearTimeout(t);
      var el = Math.max(0, Date.now() - t0), delay = 1000;
      var ib = cfg.intro ? Number(cfg.introDetik) * 1000 : 0, itot = cfg.intro ? ib + 700 : 0;
      if (el < itot) {
        hideLt();
        if (el < ib) {
          if (!intro.classList.contains("on")) playIntro(el);
          delay = ib - el;
        } else {
          intro.classList.remove("on");
          delay = itot - el;
        }
      } else {
        intro.classList.remove("on");
        var it = items(), ds = durasi(it), gap = Number(cfg.jeda) * 1000 + 500, cyc = 0, k;
        ds.forEach(function (d) { cyc += d + gap; });
        var e = (el - itot) % cyc;
        for (k = 0; k < ds.length; k++) {
          if (e < ds[k] + gap) break;
          e -= ds[k] + gap;
        }
        if (k >= ds.length) { k = ds.length - 1; e = 0; }
        if (e < ds[k]) { showItem(it[k], e); delay = ds[k] - e; }
        else { hideLt(); delay = ds[k] + gap - e; }
      }
      t = setTimeout(tick, Math.max(30, delay));
    }

    function start() {
      started = true;
      clearTimeout(t);
      stopSuara();
      list = all.slice(0, Number(cfg.jumlah));
      curKey = null;
      lt.classList.remove("in");
      intro.classList.remove("on");
      if (!opts.mulai) t0 = Date.now();
      applyStyle();
      ticker();
      tick();
    }

    function soon() { clearTimeout(rs); rs = setTimeout(start, 250); }
    function maybeStart() { if (!started && gotSet && gotNews) start(); }
    var ft = setTimeout(function () { if (!started) start(); }, 2500);

    return {
      set: function (o) {
        var old = cfg;
        cfg = Object.assign({}, DEF, o || {});
        gotSet = true;
        if (!started) { maybeStart(); return; }
        var retime = TIMING.some(function (k) { return cfg[k] !== old[k]; });
        if (retime) { soon(); return; }
        applyStyle();
        if (cfg.ticker !== old.ticker || cfg.tickerKec !== old.tickerKec) ticker();
      },
      news: function (a) {
        all = a || [];
        gotNews = true;
        if (!started) { maybeStart(); return; }
        list = all.slice(0, Number(cfg.jumlah));
        if (!(cfg.ticker || "").trim()) ticker();
        tick();
      },
      suara: function (on) {
        audio = !!on;
        var v = mediaBox.querySelector("video");
        if (v) v.muted = !audio;
        if (!synth) return false;
        if (audio) {
          var u = new SpeechSynthesisUtterance(" ");
          u.volume = 0;
          synth.speak(u);
        } else {
          stopSuara();
        }
        return audio;
      },
      restart: start,
      destroy: function () {
        clearTimeout(t); clearTimeout(rs); clearTimeout(ft); clearInterval(jt);
        stopSuara();
        host.innerHTML = "";
      }
    };
  }

  return { DEF: DEF, mount: mount };
})();
