var KembangApi = (function () {
  var titik = [], sampai = 0, jalan = false, berikut = 0;
  function nyala(lama) {
    var c = $("api");
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    sampai = Date.now() + lama;
    if (jalan) return;
    jalan = true;
    c.width = innerWidth; c.height = innerHeight;
    var g = c.getContext("2d"), warna = ["#ffd45c", "#ff4d5a", "#bda4ff", "#ffffff", "#5ce1ff"];
    (function gerak() {
      var kini = Date.now();
      if (kini < sampai && kini > berikut) {
        berikut = kini + 350;
        var x = c.width * (0.15 + Math.random() * 0.7), y = c.height * (0.12 + Math.random() * 0.4);
        var w = warna[Math.floor(Math.random() * warna.length)];
        for (var i = 0; i < 60; i++) {
          var a = Math.random() * 6.283, v = 1 + Math.random() * 4;
          titik.push({ x: x, y: y, dx: Math.cos(a) * v, dy: Math.sin(a) * v, umur: 1, w: w });
        }
      }
      g.clearRect(0, 0, c.width, c.height);
      titik = titik.filter(function (p) {
        p.x += p.dx; p.y += p.dy; p.dy += 0.04; p.dx *= 0.98; p.dy *= 0.98; p.umur -= 0.012;
        if (p.umur <= 0) return false;
        g.globalAlpha = p.umur; g.fillStyle = p.w; g.fillRect(p.x, p.y, 3, 3);
        return true;
      });
      if (kini < sampai || titik.length) requestAnimationFrame(gerak);
      else { jalan = false; g.clearRect(0, 0, c.width, c.height); }
    })();
  }
  return { nyala: nyala };
})();
