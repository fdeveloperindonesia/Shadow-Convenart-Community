var Siaran = (function () {
  var DEF = {
    intro: true, introJudul: "Shadow Covenant News", introSub: "Siaran langsung komunitas", introDetik: 4,
    label: "LIVE", ukuranJudul: 100, ukuranIsi: 100, aksen: "#8a4dff", ticker: "", tickerKec: 5,
    anim: "geser", tampil: 8, jeda: 1, jumlah: 10
  };

  var CSS = [
    ".sv{container-type:inline-size;position:relative;width:100%;aspect-ratio:16/9;overflow:hidden;background:#07050b;color:#fff;font-family:Barlow,sans-serif;--a:#8a4dff;--j:1;--i:1}",
    ".sv *{box-sizing:border-box;margin:0}",
    ".sv-bg{position:absolute;inset:0;background:radial-gradient(55cqw 55cqw at 76% 42%,#40168a 0,transparent 70%),linear-gradient(160deg,#130a26,#050308)}",
    ".sv-logo{position:absolute;right:7cqw;top:5cqw;width:30cqw;filter:drop-shadow(0 0 4cqw #7a3df0)}",
    ".sv-top{position:absolute;left:3cqw;top:2.4cqw;display:flex;gap:1.4cqw;align-items:center}",
    ".sv-live{display:flex;align-items:center;gap:.8cqw;background:#d3203f;padding:.5cqw 1.4cqw;font-weight:700;font-size:1.8cqw}",
    ".sv-live i{width:1cqw;height:1cqw;border-radius:50%;background:#fff;animation:svb 1.2s infinite}",
    ".sv-name{font:800 1.9cqw Cinzel,serif;letter-spacing:.06em}",
    ".sv-lt{position:absolute;left:3cqw;right:3cqw;bottom:7cqw;opacity:0;transition:opacity .6s ease,transform .6s ease}",
    ".sv-lt.a-geser{transform:translateX(-12cqw)}",
    ".sv-lt.a-naik{transform:translateY(6cqw)}",
    ".sv-lt.a-zoom{transform:scale(.9);transform-origin:left bottom}",
    ".sv-lt.in{opacity:1;transform:none}",
    ".sv-kat{display:inline-block;background:var(--a);padding:.5cqw 2.2cqw .5cqw 1.6cqw;font-weight:700;font-size:1.7cqw;clip-path:polygon(0 0,100% 0,calc(100% - 1cqw) 100%,0 100%)}",
    ".sv-jud{background:#fff;color:#16091f;font:700 calc(3.6cqw*var(--j))/1.15 Barlow,sans-serif;padding:1.1cqw 2cqw;border-left:.8cqw solid var(--a)}",
    ".sv-isi{background:rgba(9,5,18,.93);padding:1cqw 2cqw;font-size:calc(2cqw*var(--i));line-height:1.4;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;border-left:.8cqw solid var(--a)}",
    ".sv-tick{position:absolute;left:0;right:0;bottom:0;height:4.6cqw;display:flex;background:#0b0615;border-top:.25cqw solid var(--a);font-size:2cqw}",
    ".sv-jam{background:var(--a);padding:0 2.2cqw;display:grid;place-items:center;font-weight:700}",
    ".sv-run{flex:1;overflow:hidden;white-space:nowrap;display:flex;align-items:center}",
    ".sv-run span{display:inline-block;padding-left:100%;animation:svr linear infinite}",
    ".sv-intro{position:absolute;inset:0;z-index:5;background:#050308;display:grid;place-content:center;justify-items:center;gap:1.6cqw;text-align:center;opacity:0;visibility:hidden;transition:opacity .6s,visibility .6s}",
    ".sv-intro.on{opacity:1;visibility:visible}",
    ".sv-intro img{width:16cqw;transform:scale(.6);transition:transform 1.3s ease;filter:drop-shadow(0 0 3cqw #7a3df0)}",
    ".sv-intro.on img{transform:none}",
    ".sv-intro h3{font:800 4.6cqw Cinzel,serif;letter-spacing:.06em}",
    ".sv-intro i{display:block;height:.3cqw;width:0;background:var(--a);transition:width 1.4s ease .3s}",
    ".sv-intro.on i{width:30cqw}",
    ".sv-intro p{color:#cdb4ff;font-size:2cqw}",
    "@keyframes svb{50%{opacity:.2}}",
    "@keyframes svr{to{transform:translateX(-100%)}}",
    "@media(prefers-reduced-motion:reduce){.sv-live i{animation:none}}"
  ].join("");

  var HTML = '<div class="sv"><div class="sv-bg"></div><img class="sv-logo" src="logo.png" alt="">' +
    '<div class="sv-top"><div class="sv-live"><i></i><span></span></div><div class="sv-name">Shadow Covenant</div></div>' +
    '<div class="sv-lt"><div class="sv-kat"></div><div class="sv-jud"></div><div class="sv-isi"></div></div>' +
    '<div class="sv-tick"><div class="sv-jam"></div><div class="sv-run"></div></div>' +
    '<div class="sv-intro"><img src="logo.png" alt=""><h3></h3><i></i><p></p></div></div>';

  function mount(host) {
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
    var cfg = Object.assign({}, DEF), all = [], list = [], i = -1, t = null, rs = null, started = false;

    function jam() {
      q(".sv-jam").textContent = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }).replace(":", ".");
    }
    jam();
    var jt = setInterval(jam, 20000);

    function ticker() {
      var txt = (cfg.ticker || "").trim() || all.slice(0, cfg.jumlah).map(function (n) { return n.title; }).join("     ◆     ") || "Shadow Covenant";
      var sp = document.createElement("span");
      sp.textContent = txt;
      sp.style.animationDuration = Math.max(10, txt.length * 0.32 * (5 / Math.max(1, Number(cfg.tickerKec)))) + "s";
      run.innerHTML = "";
      run.appendChild(sp);
    }

    function next() {
      var items = list.length ? list : [{ cat: "Info", title: "Siaran segera dimulai", body: "Berita terbaru komunitas akan tampil di sini." }];
      i = (i + 1) % items.length;
      var n = items[i];
      kat.textContent = n.cat || "Info";
      jud.textContent = n.title || "";
      isi.textContent = n.body || "";
      isi.style.display = n.body ? "" : "none";
      lt.classList.add("in");
      t = setTimeout(function () {
        lt.classList.remove("in");
        t = setTimeout(next, Number(cfg.jeda) * 1000 + 650);
      }, Number(cfg.tampil) * 1000);
    }

    function start() {
      started = true;
      clearTimeout(t);
      list = all.slice(0, Number(cfg.jumlah));
      intro.classList.remove("on");
      root.style.setProperty("--a", cfg.aksen);
      root.style.setProperty("--j", cfg.ukuranJudul / 100);
      root.style.setProperty("--i", cfg.ukuranIsi / 100);
      q(".sv-live span").textContent = cfg.label;
      lt.className = "sv-lt a-" + cfg.anim;
      ticker();
      i = -1;
      if (cfg.intro) {
        q(".sv-intro h3").textContent = cfg.introJudul;
        q(".sv-intro p").textContent = cfg.introSub;
        void intro.offsetWidth;
        intro.classList.add("on");
        t = setTimeout(function () {
          intro.classList.remove("on");
          t = setTimeout(next, 700);
        }, Number(cfg.introDetik) * 1000);
      } else {
        next();
      }
    }

    function soon() { clearTimeout(rs); rs = setTimeout(start, 250); }

    return {
      set: function (o) { cfg = Object.assign({}, DEF, o || {}); soon(); },
      news: function (a) {
        var hadAny = list.length > 0;
        all = a || [];
        if (!started || !hadAny) { soon(); return; }
        list = all.slice(0, Number(cfg.jumlah));
        ticker();
      },
      restart: start,
      destroy: function () { clearTimeout(t); clearTimeout(rs); clearInterval(jt); host.innerHTML = ""; }
    };
  }

  return { DEF: DEF, mount: mount };
})();
