const r = require('express').Router(), db = require('../lib/db');
const { need, dev, wrap, http } = require('../lib/auth');
const KIRIM = { 'Ambil di garasi': 0, 'Antar gratis – Bandara Bali / Jimbaran / Kuta': 0, 'Lokasi lain – konfirmasi admin': 0 };
const BAYAR = ['Transfer Bank (BCA/Mandiri)', 'QRIS', 'E-Wallet (GoPay/OVO/DANA)', 'Bayar di tempat (tunai)'];
const KONDISI = ['Baik', 'Lecet ringan', 'Perlu perbaikan'];
const str = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z'));
const days = (a, b) => Math.max(1, Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5));
const own = (u, row) => u.role === 'developer' || row.user_id === u.id;
async function tx(fn) {
  const c = await db.getConnection();
  try { await c.beginTransaction(); const v = await fn(c); await c.commit(); return v; }
  catch (e) { await c.rollback(); throw e; } finally { c.release(); }
}


// Harga hasil survei 2025. Semua baris katalog lepas kunci bertransmisi otomatis.
const SURVEY_CARS = [
  ['Innova Reborn', 'MPV', 550000],
  ['All New HR-V', 'SUV', 800000],
  ['All New Xpander / Terios', 'MPV', 400000],
  ['All New Avanza / Xenia', 'MPV', 375000],
  ['Suzuki XL7 / New Ertiga', 'MPV', 375000],
  ['Rocky / Raize', 'SUV', 350000],
  ['All New Agya / Ayla', 'City Car', 300000],
  ['All New Brio', 'City Car', 325000],
  ['Honda Jazz', 'City Car', 300000],
  ['Avanza / Xenia', 'MPV', 300000],
  ['Sirion', 'City Car', 275000],
  ['Calya', 'MPV', 275000],
  ['Ignis', 'City Car', 275000],
  ['Ayla / Agya', 'City Car', 250000]
];

// ---- Profil ----
r.get('/me', (q, s) => s.json({ user: q.user }));
r.put('/me', need, wrap(async (q, s) => {
  const b = q.body || {};
  await db.query('UPDATE users SET nama=?,hp=?,sim=?,kota=? WHERE id=?', [str(b.nama, 120), str(b.hp, 30), str(b.sim, 30), str(b.kota, 80), q.user.id]);
  s.json({ ok: true });
}));

// ---- Mobil ----
r.post('/cars/sync-survey', need, dev, wrap(async (q, s) => {
  const result = await tx(async c => {
    let inserted = 0, updated = 0;
    for (const [nama, tipe, harga] of SURVEY_CARS) {
      const [rows] = await c.query('SELECT id FROM cars WHERE nama=? LIMIT 1 FOR UPDATE', [nama]);
      if (rows.length) {
        await c.query('UPDATE cars SET tipe=?,harga=?,kursi=5,trans=? WHERE id=?', [tipe, harga, 'Otomatis', rows[0].id]);
        updated++;
      } else {
        await c.query('INSERT INTO cars (nama,tipe,harga,kursi,trans) VALUES (?,?,?,?,?)', [nama, tipe, harga, 5, 'Otomatis']);
        inserted++;
      }
    }
    return { inserted, updated, total: SURVEY_CARS.length };
  });
  s.json({ ok: true, ...result });
}));
r.get('/cars', wrap(async (q, s) => {
  const [c] = await db.query('SELECT id,nama,tipe,harga,kursi,trans,status FROM cars ORDER BY id');
  s.json(c);
}));
r.post('/cars', need, dev, wrap(async (q, s) => {
  const b = q.body || {}, nama = str(b.nama, 100), harga = parseInt(b.harga, 10), kursi = parseInt(b.kursi, 10) || 5;
  if (!nama || !(harga > 0) || !['MPV', 'City Car', 'SUV'].includes(b.tipe) || !['Manual', 'Otomatis'].includes(b.trans)) throw http(400, 'Data mobil tidak lengkap.');
  await db.query('INSERT INTO cars (nama,tipe,harga,kursi,trans) VALUES (?,?,?,?,?)', [nama, b.tipe, harga, kursi, b.trans]);
  s.status(201).json({ ok: true });
}));
r.patch('/cars/:id', need, dev, wrap(async (q, s) => {
  const st = q.body && q.body.status;
  if (!['Tersedia', 'Servis'].includes(st)) throw http(400, 'Status tidak valid.');
  const [x] = await db.query("UPDATE cars SET status=? WHERE id=? AND status<>'Disewa'", [st, q.params.id]);
  if (!x.affectedRows) throw http(409, 'Mobil sedang disewa atau tidak ditemukan.');
  s.json({ ok: true });
}));
r.delete('/cars/:id', need, dev, wrap(async (q, s) => {
  const [x] = await db.query("DELETE FROM cars WHERE id=? AND status<>'Disewa' AND id NOT IN (SELECT car_id FROM rentals)", [q.params.id]);
  if (!x.affectedRows) throw http(409, 'Mobil sedang disewa atau punya riwayat peminjaman. Ubah statusnya ke Servis saja.');
  s.json({ ok: true });
}));

// ---- Peminjaman ----
r.get('/rentals', need, wrap(async (q, s) => {
  const all = q.user.role === 'developer' && q.query.all === '1';
  const [rows] = await db.query(`SELECT r.*,c.nama AS mobil FROM rentals r JOIN cars c ON c.id=r.car_id ${all ? '' : 'WHERE r.user_id=?'} ORDER BY r.id DESC`, all ? [] : [q.user.id]);
  s.json(rows);
}));
r.post('/rentals', need, wrap(async (q, s) => {
  const b = q.body || {};
  if (!isDate(b.mulai) || !isDate(b.selesai) || b.selesai < b.mulai) throw http(400, 'Tanggal tidak valid.');
  if (!Object.hasOwn(KIRIM, b.kirim)) throw http(400, 'Metode pengiriman tidak valid.');
  if (!BAYAR.includes(b.metode)) throw http(400, 'Metode pembayaran tidak valid.');
  const alamat = str(b.alamat, 255), nama = str(b.nama, 120), hp = str(b.hp, 30);
  if (b.kirim !== 'Ambil di garasi' && !alamat) throw http(400, 'Alamat atau lokasi penyerahan wajib diisi.');
  if (!nama || !hp) throw http(400, 'Nama dan telepon wajib diisi.');
  if (b.layanan !== 'Lepas kunci') throw http(400, 'Paket dengan sopir + BBM dipesan melalui admin.');
  const hari = days(b.mulai, b.selesai);
  const out = await tx(async c => {
    const [cr] = await c.query('SELECT * FROM cars WHERE id=? FOR UPDATE', [parseInt(b.car_id, 10)]);
    const car = cr[0];
    if (!car || car.status !== 'Tersedia') throw http(409, 'Mobil tidak tersedia.');
    const total = car.harga * hari + KIRIM[b.kirim]; // lokasi di luar zona gratis dikonfirmasi admin
    const [ins] = await c.query('INSERT INTO rentals (user_id,car_id,nama,hp,mulai,selesai,hari,layanan,kirim,alamat,metode,total) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
      [q.user.id, car.id, nama, hp, b.mulai, b.selesai, hari, 'Lepas kunci', b.kirim, alamat || null, b.metode, total]);
    const kode = 'RG-' + String(ins.insertId).padStart(4, '0');
    await c.query('UPDATE rentals SET kode=? WHERE id=?', [kode, ins.insertId]);
    await c.query("UPDATE cars SET status='Disewa' WHERE id=?", [car.id]);
    return { id: ins.insertId, kode, total };
  });
  s.status(201).json(out);
}));
// SIMULASI pembayaran. Untuk produksi, panggil ini dari webhook payment gateway (Midtrans/Xendit), bukan dari tombol pengguna.
r.post('/rentals/:id/pay', need, wrap(async (q, s) => {
  const [x] = await db.query("UPDATE rentals SET bayar_status='Lunas' WHERE id=? AND (user_id=? OR ?)", [q.params.id, q.user.id, q.user.role === 'developer']);
  if (!x.affectedRows) throw http(404, 'Peminjaman tidak ditemukan.');
  s.json({ ok: true });
}));
r.post('/rentals/:id/return', need, wrap(async (q, s) => {
  const b = q.body || {};
  if (!isDate(b.tgl)) throw http(400, 'Tanggal kembali tidak valid.');
  if (!KONDISI.includes(b.kondisi)) throw http(400, 'Kondisi mobil tidak valid.');
  const km = b.km === '' || b.km == null ? null : parseInt(b.km, 10);
  if (km !== null && !(km >= 0)) throw http(400, 'Kilometer tidak valid.');
  const out = await tx(async c => {
    const [rr] = await c.query('SELECT r.*,c.harga FROM rentals r JOIN cars c ON c.id=r.car_id WHERE r.id=? FOR UPDATE', [q.params.id]);
    const x = rr[0];
    if (!x || !own(q.user, x)) throw http(404, 'Peminjaman tidak ditemukan.');
    if (x.status !== 'Aktif') throw http(409, 'Peminjaman sudah selesai.');
    const late = b.tgl > x.selesai ? days(x.selesai, b.tgl) : 0, denda = late * Math.round(x.harga * 0.5);
    await c.query("UPDATE rentals SET status='Selesai',kembali_tgl=?,kondisi=?,km_akhir=?,catatan=?,denda=? WHERE id=?", [b.tgl, b.kondisi, km, str(b.catatan, 255) || null, denda, x.id]);
    await c.query('UPDATE cars SET status=? WHERE id=?', [b.kondisi === 'Perlu perbaikan' ? 'Servis' : 'Tersedia', x.car_id]);
    return { denda, hariTerlambat: late };
  });
  s.json(out);
}));

module.exports = r;
