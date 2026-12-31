var FX = (function () {
  var NY = Date.UTC(2026, 11, 31, 17, 0, 0); // 00.00 WIB, 1 Januari 2027
  var c = document.getElementById("fx");
  function pad(n) { return String(n).padStart(2, "0"); }
  function count(el, target, done) {
    (function t() {
      var d = target - Date.now();
      if (d <= 0) { el.textContent = "00:00:00"; if (done) done(); return; }
      var h = Math.floor(d / 36e5), m = Math.floor(d % 36e5 / 6e4), s = Math.floor(d % 6e4 / 1e3);
      el.textContent = pad(h) + ":" + pad(m) + ":" + pad(s);
      setTimeout(t, 250);
    })();
  }
  var api = { NY: NY, count: count, snd: null, show: function () {}, boom: function () {}, crack: function () {}, mega: function () {} };
  addEventListener("load", function () {
    var b = document.querySelector(".bars");
    if (b) setTimeout(function () { b.classList.add("go"); }, 100);
    if (window.IntersectionObserver) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
      }, { threshold: 0.12 });
      document.querySelectorAll(".rv").forEach(function (n) { io.observe(n); });
    } else document.querySelectorAll(".rv").forEach(function (n) { n.classList.add("in"); });
  });
  if (!c || (window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches)) return api;

  var x = c.getContext("2d"), W, H, P = [], F = [], fire = false, last = 0;
  function rs() { W = c.width = innerWidth; H = c.height = innerHeight; }
  rs(); addEventListener("resize", rs);
  function ember() { P.push({ x: Math.random() * W, y: H + 8, vx: (Math.random() - 0.5) * 0.5, vy: -0.4 - Math.random() * 0.9, r: 1 + Math.random() * 2.2, a: 0.9 }); }
  function boom(px, py) {
    if (api.snd) api.snd();
    var h = 270 + Math.random() * 70;
    for (var i = 0; i < 60; i++) {
      var a = i / 60 * 6.2832, s = 1.5 + Math.random() * 3.5;
      F.push({ x: px, y: py, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, h: h });
    }
  }
  function crack(px, py) {
    if (api.snd) api.snd(true);
    for (var i = 0; i < 12; i++) {
      var a = Math.random() * 6.2832, s = 1 + Math.random() * 2.4;
      F.push({ x: px, y: py, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, l: 0.9, h: 285 + Math.random() * 40, d: 0.05, s: 1.4, L: 88 });
    }
  }
  function loop(t) {
    x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, W, H);
    x.globalCompositeOperation = "lighter";
    if (P.length < 60 && Math.random() < 0.4) ember();
    P = P.filter(function (p) {
      p.x += p.vx; p.y += p.vy; p.a -= 0.0014;
      if (p.a <= 0 || p.y < -10) return false;
      x.fillStyle = "rgba(180,120,255," + p.a * 0.18 + ")"; x.beginPath(); x.arc(p.x, p.y, p.r * 3, 0, 6.3); x.fill();
      x.fillStyle = "rgba(225,190,255," + p.a + ")"; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.3); x.fill();
      return true;
    });
    if (fire && t - last > 700) { boom(W * (0.15 + Math.random() * 0.7), H * (0.12 + Math.random() * 0.4)); last = t; }
    F = F.filter(function (f) {
      f.x += f.vx; f.y += f.vy; f.vy += 0.03; f.vx *= 0.985; f.l -= f.d || 0.011;
      if (f.l <= 0) return false;
      x.fillStyle = "hsla(" + f.h + ",100%," + (f.L || 65) + "%," + f.l + ")"; x.beginPath(); x.arc(f.x, f.y, f.s || 2, 0, 6.3); x.fill();
      return true;
    });
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  addEventListener("pointerdown", function (e) { if (fire) boom(e.clientX, e.clientY); });
  api.show = function (on) { fire = on !== false; };
  api.boom = boom;
  api.crack = crack;
  api.mega = function (sec) {
    var n = 0, iv = setInterval(function () { boom(Math.random() * W, Math.random() * H * 0.6); if (++n > sec * 4) clearInterval(iv); }, 250);
  };
  return api;
})();
