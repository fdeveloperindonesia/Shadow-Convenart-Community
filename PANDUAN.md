# Panduan pasang Shadow Covenant

Lakukan semuanya. Tanpa langkah 1 sampai 4, chat dan panel admin tidak jalan.

## 1. Aktifkan login di Firebase
Buka https://console.firebase.google.com, pilih project `shadow-convenant`,
menu Authentication, tab Sign-in method. Aktifkan:
- **Anonymous** (untuk tamu yang mau chat)
- **Email/Password** (untuk admin, mungkin sudah aktif)

## 2. Cek akun admin
Admin ditentukan lewat daftar email di `firestore.rules`. Di Authentication, tab
**Users**, pastikan **keempat email** di daftar itu sudah dibuat. Email yang ada di
daftar tapi belum dibuat bisa didaftarkan orang lain, jadi buat akunnya atau hapus
dari daftar.

## 3. Pasang aturan keamanan (WAJIB)
Firestore Database, tab **Rules**. Simpan salinan aturan lama, hapus isinya, tempel
seluruh isi `firestore.rules`, klik **Publish**.

Setelah itu tiap admin cukup login sekali di `admin.html`. Label **Admin** di chat
muncul otomatis, tanpa perlu membuat koleksi apa pun.

## 4. Upload website
Pilih salah satu:
- **Firebase Hosting:** `npm i -g firebase-tools`, lalu di folder ini jalankan
  `firebase login` dan `firebase deploy --project shadow-convenant`
  (sekalian memasang aturan).
- **Netlify / Vercel / GitHub Pages:** upload isi folder ini, lalu tambahkan
  domainnya di Authentication, Settings, **Authorized domains**.

Membuka file langsung dari HP atau komputer (file://) tidak akan bisa login.

## 5. Upload foto dan video
1. Daftar gratis di https://cloudinary.com
2. Settings, Upload, **Add upload preset**, Signing mode: **Unsigned**. Simpan.
3. Di `admin.html`, tab **Upload**, isi *Cloud name* dan nama preset.

Batas paket gratis: video 100 MB, gambar 10 MB, dan ada kuota bulanan.
Nama preset hanya bisa dibaca admin. Jangan dibagikan.

## Cara siaran (admin, tab Siaran)
Tampilannya seperti OBS:
1. Pilih **Sumber** di kiri (studio berita, kamera, layar, video, atau link).
2. Cek hasilnya di **Preview**. Penonton belum melihat apa pun.
3. Klik **Mulai siaran**. Layar **Program** menunjukkan yang dilihat penonton.
4. Mau ganti sumber saat live: pilih sumber lain, cek Preview, klik **Tayangkan Preview**.
   Pindah antara kamera dan layar tidak memutus penonton.
5. **Akhiri siaran** kalau sudah selesai.

| Sumber | Cocok untuk |
|---|---|
| Studio berita otomatis | Berita tampil bergantian dengan narator, seperti TV |
| Video upload | Tayang ulang event, trailer |
| YouTube / Twitch | Live dengan penonton banyak (paling stabil) |
| Kamera / layar | Live cepat dari browser, maksimal 8 penonton |

Siaran kamera/layar berjalan langsung antar perangkat tanpa server TURN, jadi
di sebagian jaringan seluler penonton bisa gagal tersambung. Kalau itu terjadi,
pakai YouTube.

## Event Tahun Baru
Langsung tampil tanpa diatur: hitung mundur ke 1 Januari 2027 pukul 00.00 WIB di
beranda dan `event.html`, ucapan realtime, dan kembang api saat jamnya tiba.
Ubah judul, waktu, keterangan, jadwal, atau matikan lewat `admin.html`, tab **Event**.
Event hilang sendiri 7 hari setelah tahun baru.

Kalau `firestore.rules` versi sebelumnya sudah terpasang, publish ulang yang baru.

## Aktivitas, reaksi, dan mode gelap
- **Agenda mabar** dan **polling** dibuat di `admin.html`, tab *Agenda & polling*. Member tinggal klik.
- **Galeri** diisi dari tab *Galeri* (upload butuh Cloudinary, link bisa langsung).
- **Reaksi chat:** ketuk titik tiga pada pesan, pilih emoji.
- **Mode gelap:** tombol di kanan atas, tersimpan di perangkat masing-masing.
- **Live Cloudinary:** di halaman Live Streams Cloudinary klik *Activate*, mulai siaran dari OBS
  memakai RTMP Url dan Stream Key, lalu tempel **Player link** di tab *Siaran*. Jangan bagikan Stream Key.

Versi ini punya aturan baru, jadi **publish ulang `firestore.rules`**.

## Moderasi chat
Klik nama orang (atau tombol titik tiga di pesan):
- **Moderator:** mute, cabut mute, kick 10 menit, hapus pesan, sematkan,
  kunci channel, mode lambat.
- **Admin:** semua di atas, plus ban permanen, angkat moderator,
  tambah/hapus channel.

Batasan yang perlu kamu tahu: tamu yang diban bisa masuk lagi sebagai orang baru
kalau menghapus data browser. Kalau ada yang bandel begitu, kunci channel atau
nyalakan mode lambat. Nama panggilan boleh sama, jadi percayai label **Admin/Mod**
dan kode `#abcd` di samping nama, bukan namanya saja.

## Kuota gratis Firestore
Paket gratis punya batas baca dan tulis harian. Untuk komunitas kecil biasanya
cukup. Kalau sudah ramai, pantau di Firebase Console, menu Usage.
