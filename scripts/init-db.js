// Membuat database + tabel + data mobil contoh.  Jalankan: npm run db:init
require('dotenv').config();
const fs = require('fs'), path = require('path'), mysql = require('mysql2/promise');
(async () => {
  const c = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost', port: +(process.env.DB_PORT || 3306),
    user: process.env.DB_USER, password: process.env.DB_PASS, multipleStatements: true
  });
  await c.query(fs.readFileSync(path.join(__dirname, '..', 'schema.sql'), 'utf8'));
  const [[{ n }]] = await c.query('SELECT COUNT(*) AS n FROM rentgo.cars');
  if (!n) {
    await c.query('INSERT INTO rentgo.cars (nama,tipe,harga,kursi,trans,status) VALUES ?', [[
      ['Toyota Avanza', 'MPV', 350000, 7, 'Manual', 'Tersedia'],
      ['Toyota Innova Zenix', 'MPV', 650000, 7, 'Otomatis', 'Tersedia'],
      ['Honda Brio', 'City Car', 300000, 5, 'Otomatis', 'Tersedia'],
      ['Daihatsu Ayla', 'City Car', 250000, 5, 'Manual', 'Tersedia'],
      ['Toyota Fortuner', 'SUV', 900000, 7, 'Otomatis', 'Tersedia'],
      ['Mitsubishi Xpander', 'MPV', 450000, 7, 'Otomatis', 'Servis'],
      ['Honda HR-V', 'SUV', 600000, 5, 'Otomatis', 'Tersedia'],
      ['Suzuki Ertiga', 'MPV', 400000, 7, 'Manual', 'Tersedia']
    ]]);
    console.log('Data mobil contoh ditambahkan.');
  }
  console.log('Database siap.');
  await c.end();
})().catch(e => { console.error('Gagal:', e.message); process.exit(1); });
