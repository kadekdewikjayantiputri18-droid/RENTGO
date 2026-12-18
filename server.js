require('dotenv').config();
const express = require('express'), helmet = require('helmet'), cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit'), path = require('path');
const db = require('./lib/db'), { loadUser, wrap } = require('./lib/auth');

const app = express();
if (process.env.TRUST_PROXY) app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: { useDefaults: true, directives: { 'script-src-attr': ["'unsafe-inline'"], 'upgrade-insecure-requests': null } } }));
app.use(express.json({ limit: '50kb' }));
app.use(cookieParser());
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 40, standardHeaders: true, legacyHeaders: false, message: { error: 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.' } }));
app.use('/api', wrap(loadUser));
app.use('/api/auth', require('./routes/auth'));
app.use('/api', require('./routes/data'));
app.use('/api', (q, s) => s.status(404).json({ error: 'Endpoint tidak ditemukan.' }));
app.use(express.static(path.join(__dirname, 'public')));

app.use((err, q, s, n) => {
  if (err.status) return s.status(err.status).json({ error: err.message });
  if (err.code === 'ER_DUP_ENTRY') return s.status(409).json({ error: 'Data sudah ada.' });
  if (err.type === 'entity.parse.failed') return s.status(400).json({ error: 'Format data tidak valid.' });
  console.error(err);
  s.status(500).json({ error: 'Terjadi kesalahan pada server.' });
});

// Bersihkan sesi & kode yang sudah kedaluwarsa tiap jam
setInterval(() => db.query('DELETE FROM sessions WHERE expires_at<NOW()').then(() => db.query('DELETE FROM email_codes WHERE expires_at<NOW()')).catch(() => {}), 36e5).unref();

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`RentGo berjalan di http://localhost:${PORT}`));
