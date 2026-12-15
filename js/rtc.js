/* Streaming kamera/layar langsung dari browser admin (WebRTC).
   Firestore hanya dipakai untuk "salaman" (signaling); gambar dan suara
   mengalir langsung dari perangkat admin ke tiap penonton. */
var RTC = (function () {
  var ICE = { iceServers: [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }] };
  var MAKS = 8;

  function kandidat(pc, ref, sid) {
    var tunda = [];
    var stop = ref.where("sid", "==", sid).onSnapshot(function (s) {
      s.docChanges().forEach(function (c) {
        if (c.type !== "added") return;
        var i = JSON.parse(c.doc.data().c);
        if (pc.remoteDescription) pc.addIceCandidate(i).catch(function () {});
        else tunda.push(i);
      });
    });
    return {
      lanjut: function () { tunda.splice(0).forEach(function (i) { pc.addIceCandidate(i).catch(function () {}); }); },
      stop: stop
    };
  }

  /* sisi admin */
  function siarkan(stream, onJumlah) {
    var peers = {}, pertama = true, lama = {};
    function lapor() {
      onJumlah(Object.keys(peers).filter(function (k) { return peers[k].pc.connectionState === "connected"; }).length);
    }
    function tutup(uid) {
      var p = peers[uid];
      if (!p) return;
      p.k.stop(); p.pc.close(); delete peers[uid]; lapor();
    }
    var stop = db.collection("rtc").onSnapshot(function (s) {
      /* isi snapshot pertama adalah sisa siaran sebelumnya: abaikan */
      if (pertama) { pertama = false; s.docs.forEach(function (d) { lama[d.id] = d.data().sid; }); return; }
      s.docChanges().forEach(function (c) {
        var uid = c.doc.id, d = c.doc.data();
        if (c.type === "removed") return tutup(uid);
        if (!d.sid || lama[uid] === d.sid) return;
        var p = peers[uid];
        if (!p || p.sid !== d.sid) {
          tutup(uid);
          if (Object.keys(peers).length >= MAKS) return;
          var pc = new RTCPeerConnection(ICE), ref = c.doc.ref;
          p = peers[uid] = { pc: pc, sid: d.sid, k: kandidat(pc, ref.collection("tamu"), d.sid) };
          stream.getTracks().forEach(function (t) { pc.addTrack(t, stream); });
          pc.onicecandidate = function (e) {
            if (e.candidate) ref.collection("host").add({ sid: d.sid, c: JSON.stringify(e.candidate) });
          };
          pc.onconnectionstatechange = function () {
            if (pc.connectionState === "failed" || pc.connectionState === "closed") tutup(uid); else lapor();
          };
          /* lepaskan slot kalau penonton tidak pernah tersambung */
          setTimeout(function () { if (peers[uid] && peers[uid].pc === pc && pc.connectionState !== "connected") tutup(uid); }, 25000);
          pc.createOffer().then(function (o) {
            return pc.setLocalDescription(o).then(function () { return ref.update({ offer: o.sdp }); });
          }).catch(function () { tutup(uid); });
        } else if (d.answer && !p.dijawab) {
          p.dijawab = true;
          p.pc.setRemoteDescription({ type: "answer", sdp: d.answer }).then(p.k.lanjut).catch(function () { tutup(uid); });
        }
      });
    });
    return {
      stop: function () { stop(); Object.keys(peers).forEach(tutup); },
      /* tukar gambar (kamera <-> layar) tanpa memutus penonton */
      ganti: function (track) {
        stream.getVideoTracks().forEach(function (t) { stream.removeTrack(t); });
        stream.addTrack(track);
        Object.keys(peers).forEach(function (k) {
          peers[k].pc.getSenders().forEach(function (s) { if (s.track && s.track.kind === "video") s.replaceTrack(track); });
        });
      }
    };
  }

  /* sisi penonton */
  function tonton(video, onStatus) {
    var pc, k, stop, ulang, mati = false;
    function bersih() { clearTimeout(ulang); if (stop) stop(); if (k) k.stop(); if (pc) pc.close(); }
    function coba() {
      bersih();
      if (mati) return;
      var uid = auth.currentUser.uid, ref = db.collection("rtc").doc(uid), sid = Date.now(), sudah = false;
      pc = new RTCPeerConnection(ICE);
      k = kandidat(pc, ref.collection("host"), sid);
      pc.ontrack = function (e) { video.srcObject = e.streams[0]; video.play().catch(function () {}); };
      pc.onicecandidate = function (e) {
        if (e.candidate) ref.collection("tamu").add({ sid: sid, c: JSON.stringify(e.candidate) });
      };
      pc.onconnectionstatechange = function () {
        if (pc.connectionState === "connected") { clearTimeout(ulang); onStatus(""); }
        if (pc.connectionState === "failed") { onStatus("Koneksi putus, mencoba lagi…"); coba(); }
      };
      onStatus("Menyambung ke siaran…");
      ref.set({ sid: sid }).then(function () {
        stop = ref.onSnapshot(function (d) {
          var x = d.data();
          if (!x || x.sid !== sid || !x.offer || sudah) return;
          sudah = true;
          pc.setRemoteDescription({ type: "offer", sdp: x.offer }).then(function () {
            k.lanjut();
            return pc.createAnswer();
          }).then(function (a) {
            return pc.setLocalDescription(a).then(function () { return ref.update({ answer: a.sdp }); });
          }).catch(coba);
        });
      }).catch(function () { onStatus("Tidak bisa menyambung. Muat ulang halaman."); });
      ulang = setTimeout(function () {
        onStatus("Belum tersambung, mencoba lagi. Kalau terus gagal, coba ganti jaringan.");
        coba();
      }, 20000);
    }
    /* tunggu sesi lama dipulihkan dulu, supaya login admin tidak tertimpa login tamu */
    var siap = new Promise(function (ok) { var lepas = auth.onAuthStateChanged(function (u) { setTimeout(function () { lepas(); }, 0); ok(u); }); });
    siap.then(function (u) { return u || auth.signInAnonymously(); }).then(coba).catch(function () { onStatus("Tidak bisa menyambung. Login tamu belum diaktifkan admin."); });
    return { stop: function () { mati = true; bersih(); } };
  }

  return { siarkan: siarkan, tonton: tonton, MAKS: MAKS };
})();
