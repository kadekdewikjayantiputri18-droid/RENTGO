const crypto = require('crypto'), db = require('./db');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
exports.sha = sha;
exports.codeHash = (code, uid) => sha(`${code}:${uid}:${process.env.CODE_PEPPER || ''}`);
exports.newCode = () => String(crypto.randomInt(0, 1000000)).padStart(6, '0');
exports.wrap = fn => (q, s, n) => Promise.resolve(fn(q, s, n)).catch(n);
exports.http = (status, msg) => Object.assign(new Error(msg), { status });

// Sesi: token acak ke cookie (HttpOnly); yang disimpan di database hanya hash-nya.
exports.startSession = async (res, userId, remember) => {
  const tok = crypto.randomBytes(32).toString('hex'), days = remember ? 30 : 1;
  await db.query('INSERT INTO sessions (id,user_id,expires_at) VALUES (?,?,DATE_ADD(NOW(),INTERVAL ? DAY))', [sha(tok), userId, days]);
  res.cookie('sid', tok, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: days * 864e5, path: '/' });
};
exports.loadUser = async (req, res, next) => {
  req.user = null;
  const t = req.cookies && req.cookies.sid;
  if (t) {
    const [r] = await db.query(
      'SELECT u.id,u.email,u.nama,u.hp,u.sim,u.kota,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.id=? AND s.expires_at>NOW()', [sha(t)]);
    req.user = r[0] || null;
  }
  next();
};
exports.need = (req, res, next) => req.user ? next() : res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
exports.dev = (req, res, next) => req.user && req.user.role === 'developer' ? next() : res.status(403).json({ error: 'Khusus developer.' });
