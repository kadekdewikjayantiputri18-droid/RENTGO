const router = require('express').Router(), bcrypt = require('bcryptjs'), db = require('../lib/db');
const { codeHash, newCode, startSession, wrap, sha } = require('../lib/auth');
const { sendCode } = require('../lib/mailer');
const DUMMY = bcrypt.hashSync('rentgo-dummy', 12); // supaya waktu respons sama untuk email tak terdaftar
const norm = v => String(v || '').trim().toLowerCase();
const emailOk = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 255;
const bad = res => res.status(400).json({ error: 'Kode salah atau sudah kedaluwarsa.' });

async function issue(userId, email, purpose) {
  await db.query('UPDATE email_codes SET used_at=NOW() WHERE user_id=? AND purpose=? AND used_at IS NULL', [userId, purpose]);
  const code = newCode();
  await db.query('INSERT INTO email_codes (user_id,code_hash,purpose,expires_at) VALUES (?,?,?,DATE_ADD(NOW(),INTERVAL 10 MINUTE))', [userId, codeHash(code, userId), purpose]);
  await sendCode(email, code, purpose);
}

router.post('/register', wrap(async (q, s) => {
  const { password, nama } = q.body || {}, e = norm(q.body && q.body.email);
  if (!emailOk(e)) return s.status(400).json({ error: 'Email tidak valid.' });
  if (typeof password !== 'string' || password.length < 8 || password.length > 100) return s.status(400).json({ error: 'Kata sandi minimal 8 karakter.' });
  const [ex] = await db.query('SELECT id,email_verified_at FROM users WHERE email=?', [e]);
  if (ex[0]) { // respons sama agar tidak membocorkan email yang sudah terdaftar
    if (!ex[0].email_verified_at) await issue(ex[0].id, e, 'verify_email');
    return s.json({ ok: true, needVerify: true, purpose: 'verify_email' });
  }
  const role = e === norm(process.env.ADMIN_EMAIL) ? 'developer' : 'user';
  const [r] = await db.query('INSERT INTO users (email,password_hash,nama,role) VALUES (?,?,?,?)', [e, await bcrypt.hash(password, 12), String(nama || '').trim().slice(0, 120), role]);
  await issue(r.insertId, e, 'verify_email');
  s.json({ ok: true, needVerify: true, purpose: 'verify_email' });
}));

router.post('/verify', wrap(async (q, s) => {
  const b = q.body || {}, e = norm(b.email), code = String(b.code || '').trim();
  const purpose = b.purpose === 'login' ? 'login' : 'verify_email';
  const [u] = await db.query('SELECT id FROM users WHERE email=?', [e]);
  if (!u[0]) return bad(s);
  const [c] = await db.query('SELECT id,code_hash,attempts FROM email_codes WHERE user_id=? AND purpose=? AND used_at IS NULL AND expires_at>NOW() ORDER BY id DESC LIMIT 1', [u[0].id, purpose]);
  if (!c[0] || c[0].attempts >= 5) return bad(s);
  if (c[0].code_hash !== codeHash(code, u[0].id)) {
    await db.query('UPDATE email_codes SET attempts=attempts+1 WHERE id=?', [c[0].id]);
    return bad(s);
  }
  await db.query('UPDATE email_codes SET used_at=NOW() WHERE id=?', [c[0].id]);
  await db.query('UPDATE users SET email_verified_at=COALESCE(email_verified_at,NOW()) WHERE id=?', [u[0].id]);
  await startSession(s, u[0].id, !!b.remember);
  s.json({ ok: true });
}));

router.post('/resend', wrap(async (q, s) => {
  const e = norm(q.body && q.body.email), purpose = q.body && q.body.purpose === 'login' ? 'login' : 'verify_email';
  const [u] = await db.query('SELECT id,email_verified_at FROM users WHERE email=?', [e]);
  if (u[0] && (purpose === 'login' || !u[0].email_verified_at)) {
    const [recent] = await db.query('SELECT 1 FROM email_codes WHERE user_id=? AND created_at>DATE_SUB(NOW(),INTERVAL 60 SECOND) LIMIT 1', [u[0].id]);
    if (recent[0]) return s.status(429).json({ error: 'Tunggu 1 menit sebelum meminta kode lagi.' });
    await issue(u[0].id, e, purpose);
  }
  s.json({ ok: true });
}));

router.post('/login', wrap(async (q, s) => {
  const b = q.body || {}, e = norm(b.email), p = typeof b.password === 'string' ? b.password : '';
  const [u] = await db.query('SELECT id,password_hash,email_verified_at FROM users WHERE email=?', [e]);
  const ok = await bcrypt.compare(p, u[0] ? u[0].password_hash : DUMMY);
  if (!u[0] || !ok) return s.status(401).json({ error: 'Email atau kata sandi salah.' });
  if (!u[0].email_verified_at) { await issue(u[0].id, e, 'verify_email'); return s.json({ ok: true, needVerify: true, purpose: 'verify_email' }); }
  if (process.env.LOGIN_2FA === 'true') { await issue(u[0].id, e, 'login'); return s.json({ ok: true, needVerify: true, purpose: 'login' }); }
  await startSession(s, u[0].id, !!b.remember);
  s.json({ ok: true });
}));

router.post('/logout', wrap(async (q, s) => {
  if (q.cookies && q.cookies.sid) await db.query('DELETE FROM sessions WHERE id=?', [sha(q.cookies.sid)]);
  s.clearCookie('sid', { path: '/' });
  s.json({ ok: true });
}));

module.exports = router;
