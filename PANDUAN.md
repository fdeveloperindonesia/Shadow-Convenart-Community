# Panduan pasang Shadow Covenant

Lakukan berurutan. Tanpa langkah 1 sampai 4, chat dan panel admin tidak jalan.

## 1. Aktifkan login di Firebase
Buka https://console.firebase.google.com, pilih project `shadow-convenant`,
menu Authentication, tab Sign-in method. Aktifkan:
- **Anonymous** (untuk tamu yang mau chat)
- **Email/Password** (untuk admin, mungkin sudah aktif)

## 2. Daftarkan admin
1. Upload website dulu (langkah 4), buka `admin.html`, login pakai email admin.
2. Halaman akan menampilkan UID akunmu. Salin.
3. Firebase Console, Firestore Database, **Start collection**: `admins`,
   Document ID: tempel UID tadi, tambah field apa saja (misal `nama` = `Daniel`).
4. Muat ulang `admin.html`. Ulangi untuk tiap admin.

## 3. Pasang aturan keamanan (WAJIB)
Firestore Database, tab **Rules**, hapus isinya, tempel seluruh isi
`firestore.rules`, klik **Publish**. Simpan salinan aturan lama dulu untuk jaga-jaga.

Jangan lewati ini: dengan login tamu aktif, aturan lama bisa saja membolehkan
tamu mengubah berita.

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
