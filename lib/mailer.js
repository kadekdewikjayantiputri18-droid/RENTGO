const nodemailer = require('nodemailer');
let tx = null;
if (process.env.SMTP_HOST) {
  tx = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: +(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
}
exports.sendCode = async (to, code, purpose) => {
  const subject = purpose === 'verify_email' ? 'Kode verifikasi RentGo' : 'Kode masuk RentGo';
  if (!tx) { console.log(`\n[DEV] Kode ${purpose} untuk ${to}: ${code}\n`); return; }
  await tx.sendMail({
    from: process.env.MAIL_FROM || 'RentGo <noreply@example.com>',
    to, subject,
    text: `Kode RentGo Anda: ${code}\nBerlaku 10 menit. Jangan bagikan kode ini kepada siapa pun.`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:420px;margin:auto;padding:24px;border:1px solid #e3e5ef;border-radius:12px">
      <h2 style="color:#2f5bff;margin:0 0 8px">RentGo</h2><p>Kode verifikasi Anda:</p>
      <p style="font-size:32px;font-weight:700;letter-spacing:6px;margin:12px 0">${code}</p>
      <p style="color:#666e85;font-size:13px">Berlaku 10 menit. Jangan bagikan kode ini kepada siapa pun. Abaikan email ini jika Anda tidak memintanya.</p></div>`
  });
};
