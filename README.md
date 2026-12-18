# RentGo – Website Rental Mobil (Node.js + Express + MySQL)

Frontend mengikuti desain Figma **RentGo – Rental Mobil (UI/UX)**. Backend menyimpan akun, sesi login, mobil, peminjaman, pembayaran, dan pengembalian di MySQL.

## 1. Persiapan
- **Node.js 18+** — https://nodejs.org
- **MySQL 8 / MariaDB** (boleh lewat XAMPP, Laragon, MySQL Workbench, atau Docker)
- **VS Code** (disarankan ekstensi: *MySQL* / *SQLTools* untuk melihat isi database)

## 2. Menjalankan di VS Code
1. `File → Open Folder…` → pilih folder `rentgo`.
2. Buka terminal (`Ctrl+\``), lalu:
   ```bash
   npm install
   cp .env.example .env        # Windows: copy .env.example .env
   ```
3. Edit `.env`: isi `DB_USER`, `DB_PASS`, `ADMIN_EMAIL`, dan `CODE_PEPPER` (teks acak panjang).
4. Buat database + tabel + data mobil contoh:
   ```bash
   npm run db:init
   ```
5. Jalankan:
   ```bash
   npm run dev
   ```
6. Buka http://localhost:3000

## 2b. Jika tampilan berbeda / halaman kosong
- Buka lewat **http://localhost:3000** (server harus berjalan). Jangan klik dua kali `index.html` atau memakai Live Server — API dan login hanya jalan lewat server Node.
- Tekan **Ctrl+F5** agar CSS/JS terbaru dimuat. Font Inter dimuat dari internet (Google Fonts).
- Tampilan login di sini = frame Figma **10 · Login**, **12 · Daftar**, **13 · Verifikasi kode**.
- Mobil tidak muncul / error "tidak dapat terhubung ke server" → cek terminal: apakah `npm run dev` jalan dan `npm run db:init` sudah sukses (MySQL harus aktif).

## 3. Mencoba login & kode verifikasi
- Klik **Masuk → Daftar**, isi email + kata sandi (min. 8 karakter).
- Selama `SMTP_HOST` di `.env` **kosong**, kode 6 digit **tampil di terminal VS Code** (`[DEV] Kode verify_email untuk …`). Masukkan kode itu di halaman verifikasi.
- Mendaftar dengan email yang sama dengan `ADMIN_EMAIL` otomatis menjadi **Developer** (bisa membuka Panel Developer).
- Centang **Ingat saya** agar sesi bertahan 30 hari (cookie `HttpOnly`).
- `LOGIN_2FA=true` → setiap login juga meminta kode dari email.

## 4. Mengirim email sungguhan dari RentGo
Isi bagian SMTP di `.env` dengan layanan email transaksional (Resend, SendGrid, Amazon SES, Mailgun, atau SMTP hosting Anda), misalnya:
```
SMTP_HOST=smtp.provider-anda.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=...
SMTP_PASS=...
MAIL_FROM=RentGo <noreply@rentgo.id>
```
Agar email tidak masuk spam: gunakan domain sendiri, lalu pasang **SPF, DKIM, DMARC** di DNS sesuai petunjuk penyedia email.

## 5. Struktur proyek
```
server.js          Express: keamanan, rate limit, rute, file statis
schema.sql         Tabel: users, email_codes, sessions, cars, rentals
scripts/init-db.js Membuat database + data contoh
lib/               db.js (koneksi), auth.js (sesi, hash kode), mailer.js (email)
routes/auth.js     /api/auth: register, verify, resend, login, logout
routes/data.js     /api: me, cars, rentals (+pay, +return)
public/            index.html, app.js, styles.css, tokens.css  ← UI dari Figma
```

## 6. Menyambungkan dengan Figma
- `public/tokens.css` = Variables Figma (`color/primary`, `color/text-muted`, dst). Ubah warna di Figma → salin nilainya ke file ini.
- Frame Figma ↔ tampilan di `app.js`: Beranda, Katalog, Peminjaman, Pengembalian, Profil, Login (`V.login`), Dashboard/Kelola Mobil/Data Peminjaman/Data Pengembalian (`V['admin-…']`), Chat widget (`chatUp()`).
- Beranda dan kartu katalog memakai ilustrasi SVG/CSS lokal; alur login, peminjaman, pembayaran simulasi, pengembalian, profil, dan panel developer tetap memakai API serta database MySQL yang sama.
- Jika desain di Figma berubah, kirim link frame-nya ke Claude agar `app.js`/`styles.css` disesuaikan. Alternatif di VS Code: sambungkan **Figma MCP server** (`https://mcp.figma.com/mcp`) ke asisten coding Anda.

## 7. Keamanan yang sudah diterapkan
Password di-hash bcrypt • kode verifikasi disimpan sebagai hash, berlaku 10 menit, maks 5 percobaan, kirim ulang tiap 60 detik • token sesi acak (hanya hash-nya di database) • cookie `HttpOnly` + `SameSite=Lax` (+ `Secure` saat `NODE_ENV=production`) • rate limit pada `/api/auth` • semua query memakai parameter (anti SQL injection) • total harga, denda, dan peran dicek di server • `helmet` untuk header keamanan.

## 8. Sebelum dipakai publik (belum ada di proyek ini)
- **Pembayaran nyata:** tombol "Bayar sekarang" hanya simulasi. Ganti dengan payment gateway (Midtrans/Xendit) dan set status Lunas dari *webhook*, bukan dari tombol pengguna (lihat komentar di `routes/data.js`).
- **WhatsApp:** tombol hanya membuka chat. Notifikasi otomatis butuh WhatsApp Business API. Nomor `WA` di `public/app.js` sudah diambil dari tombol WhatsApp di Figma (6285856857562).
- **Hosting:** pasang di VPS/Railway/Render + MySQL terkelola, wajib **HTTPS**, `NODE_ENV=production`, `TRUST_PROXY=1`, dan jangan commit `.env`.
- Lupa kata sandi, tanggal sewa yang bentrok antar-pelanggan, upload foto mobil, dan pemblokiran akun belum dibuat.
"# RENTGO" 
