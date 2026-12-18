/* RentGo – frontend. Data dari API (/api) → MySQL. Tampilan mengikuti desain Figma. */
const WA = '6285856857562', WA_TEXT = 'Halo, saya ingin bertanya tentang sewa mobil di RentGo.';
// Harga pengiriman dari survey: gratis di Bandara Bali, Jimbaran, dan Kuta.
// Lokasi di luar area gratis dikonfirmasi admin dan tidak dihitung otomatis.
const KIRIM = [
  ['Ambil di garasi', 0],
  ['Antar gratis – Bandara Bali / Jimbaran / Kuta', 0],
  ['Lokasi lain – konfirmasi admin', 0]
];
const BAYAR = ['Transfer Bank (BCA/Mandiri)', 'QRIS', 'E-Wallet (GoPay/OVO/DANA)', 'Bayar di tempat (tunai)'];
const GARAGE = '65CP+4WC, Jl. Taman Jl. Pusaka I, Jimbaran, Kec. Kuta Selatan, Kabupaten Badung, Bali 80361';

const CHAUFFEUR_PACKAGES = [
  ['Agya – Ayla', 550000], ['Avanza – Xenia', 650000], ['Xpander', 750000],
  ['Innova Zenix*', 1650000], ['Fortuner – Pajero', 1950000], ['Toyota Alphard', 2200000],
  ['Toyota Alphard Transformer', 2700000], ['ELF 12 kursi', 1350000], ['Hiace 16 kursi', 1600000]
];
const $ = id => document.getElementById(id);
const Rp = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const addDay = n => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4 + n * 864e5).toISOString().slice(0, 10);
const days = (a, b) => Math.max(1, Math.round((new Date(b) - new Date(a)) / 864e5));
let S = { user: null, cars: [], rentals: [], all: [] }, sel = null, retId = null, back = 'beranda', flt = { q: '', t: '' };
let auth = { mode: 'login', email: '', purpose: 'verify_email', remember: false };

async function api(path, o = {}) {
  const r = await fetch('/api' + path, { method: o.method || 'GET', headers: o.body ? { 'Content-Type': 'application/json' } : {}, body: o.body ? JSON.stringify(o.body) : undefined, credentials: 'same-origin' });
  let d = {}; try { d = await r.json(); } catch (e) {}
  if (!r.ok) throw Object.assign(new Error(d.error || 'Terjadi kesalahan.'), { status: r.status });
  return d;
}
function toast(m, err) { const t = $('toast'); t.textContent = m; t.className = 'show' + (err ? ' err' : ''); clearTimeout(toast.t); toast.t = setTimeout(() => t.className = '', 3500); }
async function load() {
  const [m, c] = await Promise.all([api('/me'), api('/cars')]);
  S.user = m.user; S.cars = c;
  S.rentals = S.user ? await api('/rentals') : [];
  S.all = S.user && S.user.role === 'developer' ? await api('/rentals?all=1') : [];
}
const car = id => S.cars.find(c => c.id == id);
const bd = s => `<span class="tag ${['Tersedia', 'Selesai', 'Lunas'].includes(s) ? 'ok' : ['Aktif', 'Disewa', 'Menunggu'].includes(s) ? 'wr' : 'er'}">${esc(s)}</span>`;
function tbl(h, rows) { return `<div class="card tw"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${h.length}" class="mu">Belum ada data.</td></tr>`}</tbody></table></div>`; }

const UN = [['beranda', 'Beranda'], ['katalog', 'Katalog'], ['peminjaman', 'Peminjaman'], ['pengembalian', 'Pengembalian'], ['profil', 'Profil']];
const AN = [['admin-dashboard', 'Dashboard'], ['admin-mobil', 'Kelola Mobil'], ['admin-peminjaman', 'Data Peminjaman'], ['admin-pengembalian', 'Data Pengembalian']];

function carArt(c) {
  const t = (c.tipe || '').toLowerCase();
  const kind = t === 'suv' ? 'suv' : t === 'city car' ? 'city' : t === 'van' ? 'van' : 'mpv';
  return `<img src="/assets/cars/${kind}.webp" alt="${esc(c.nama)}" style="display:block;width:100%;height:170px;object-fit:cover;position:relative;z-index:1;">`;
}
function carCard(c) {
  return `<article class="card car"><div class="car-visual ${c.tipe === 'SUV' ? 'suv' : c.tipe === 'City Car' ? 'city' : 'mpv'}"><span class="car-visual-label">RENTGO SELECT</span>
${carArt(c)}<span class="car-status">${bd(c.status)}</span></div>
<div class="car-content"><div class="row car-title"><b class="cn">${esc(c.nama)}</b></div><div class="cs">${esc(c.tipe)} <span>·</span> ${esc(c.trans || 'Otomatis')}</div>
<div class="car-price"><b class="cp">${Rp(c.harga)}</b><span>/ hari · harga mulai</span></div>
<button class="btn block" ${c.status != 'Tersedia' ? 'disabled' : ''} onclick="sel=${c.id};location.hash='peminjaman'">${c.status == 'Tersedia' ? 'Pilih mobil' : 'Belum tersedia'} <span aria-hidden="true">→</span></button></div></article>`;
}
function devNote() { return `<div class="dev"><b>Catatan developer:</b> data tersimpan di MySQL lewat API <code>/api</code> (lihat <code>schema.sql</code>). Total biaya, denda, dan peran pengguna dihitung &amp; dicek di server.</div>`; }

const V = {
  beranda: () => `<section class="hero"><div class="hero-copy"><span class="eyebrow"><i></i> RENTAL MOBIL · BALI</span><h1>Perjalanan seru dimulai dari sini.</h1><p>Pilih mobil untuk menjelajahi Bali. Lihat tarif hasil survei dan ajukan peminjaman langsung melalui RentGo.</p>
<div class="hero-actions"><a class="btn" href="#katalog">Jelajahi mobil <span aria-hidden="true">→</span></a><a class="hero-link" href="#peminjaman">Lihat cara sewa</a></div></div>
<div class="hero-art" aria-hidden="true"><div class="hero-orbit"></div><span class="hero-note">Teman perjalananmu</span><svg viewBox="0 0 480 280"><ellipse cx="240" cy="240" rx="200" ry="18" fill="#dbe5ff"/>
<path d="M76 175h24l26-58c8-17 22-27 42-29l100-11c17-2 34 4 46 17l48 55 27 9c12 4 20 15 20 28v21H70v-20c0-7 2-12 6-12Z" fill="#fff"/>
<path d="m171 101 97-11c13-2 23 3 32 12l34 41H143l21-35c2-4 4-6 7-7Z" fill="#b9d1ff"/>
<path d="m278 90-7 53h64l-34-41c-6-7-13-11-23-12Z" fill="#8fb2ff"/>
<path d="M145 155h208M74 178h39m284 0h13" stroke="#2f5bff" stroke-width="7" stroke-linecap="round"/>
<circle cx="145" cy="193" r="31" fill="#182442"/><circle cx="145" cy="193" r="14" fill="#dce8ff"/>
<circle cx="340" cy="193" r="31" fill="#182442"/><circle cx="340" cy="193" r="14" fill="#dce8ff"/>
<path d="M387 156h24" stroke="#ffd166" stroke-width="10" stroke-linecap="round"/></svg></div>
<div class="hero-highlights"><span><b>Harga jelas</b><small>Tarif dasar tercantum di katalog</small></span><span><b>Area antar gratis</b><small>Bandara Bali, Jimbaran, dan Kuta</small></span><span><b>Pilihan layanan</b><small>Lepas kunci atau paket sopir + BBM</small></span></div></section>
<section class="section-block"><div class="section-head"><div><span class="eyebrow">PILIHAN HARI INI</span><h2>Mobil populer</h2><p class="mu">Temukan kendaraan yang cocok untuk perjalananmu.</p></div><a class="text-link" href="#katalog">Lihat semua mobil <span aria-hidden="true">→</span></a></div>
<div class="grid">${S.cars.filter(c => c.status == 'Tersedia').slice(0, 4).map(carCard).join('') || '<p class="mu">Belum ada mobil.</p>'}</div></section>
<section class="section-block how-section"><div class="section-head"><div><span class="eyebrow">MUDAH DAN NYAMAN</span><h2>Cara sewa di RentGo</h2><p class="mu">Tiga langkah mudah untuk memulai perjalanan.</p></div></div>
<div class="grid g3">${[['01', 'Pilih mobil', 'Jelajahi katalog dan temukan mobil sesuai kebutuhanmu.'], ['02', 'Atur perjalanan', 'Pilih tanggal sewa dan lokasi penyerahan mobil.'], ['03', 'Nikmati perjalanan', 'Ambil mobil dan kembalikan dengan mudah.']].map(x => `<article class="card step-card"><span class="step-number">${x[0]}</span><div><b>${x[1]}</b><p class="mu">${x[2]}</p></div></article>`).join('')}</div></section>
<section class="section-block"><div class="card location-panel"><div><span class="eyebrow">LAYANAN RENTAL DI BALI</span><h2>Antar mobil gratis di area pilihan</h2><p class="mu">Gratis antar mobil ke Bandara Bali, Jimbaran, dan Kuta. Untuk area lain, biaya dan ketersediaan pengantaran dikonfirmasi terlebih dahulu oleh admin.</p><b>Garasi Safety Car Rental in Bali</b><p class="mu">${GARAGE}</p><a class="text-link" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(GARAGE)}" target="_blank" rel="noopener">Lihat lokasi garasi ↗</a></div><div class="location-mark" aria-hidden="true">📍</div></div></section>`,

  katalog: () => {
    const l = filtered();
    const packages = CHAUFFEUR_PACKAGES.map(p => `<article class="card rate-card"><div><span class="tag">Sopir + BBM</span><b>${esc(p[0])}</b></div><strong>${Rp(p[1])}</strong><a class="text-link" target="_blank" rel="noopener" href="${waLink('Halo, saya ingin bertanya paket mobil ' + p[0] + ' dengan sopir dan BBM.')}">Tanya paket ini ↗</a></article>`).join('');
    return `<h1>Katalog Mobil</h1><p class="mu">Tarif lepas kunci berdasarkan hasil survei Safety Car Rental in Bali (2025).</p><div class="catalog-note">Harga pada katalog merupakan harga mulai per hari. Ketersediaan unit dan harga akhir perlu dikonfirmasi kepada rental. Angka survei “300.00” untuk All New Agya/Ayla dibaca sebagai Rp300.000 dan perlu diverifikasi.</div>
<div class="bar"><input placeholder="Cari mobil…" value="${esc(flt.q)}" oninput="flt.q=this.value;gridUp()"><select onchange="flt.t=this.value;gridUp()">${['', 'MPV', 'SUV', 'City Car'].map(t => `<option value="${t}" ${flt.t == t ? 'selected' : ''}>${t || 'Semua tipe mobil'}</option>`).join('')}</select></div>
<div class="grid" id="kg">${l.map(carCard).join('') || '<p class="mu">Tidak ada mobil. Developer dapat memuat data survei melalui menu Kelola Mobil.</p>'}</div>
<section class="section-block"><div class="section-head"><div><span class="eyebrow">PAKET DENGAN SOPIR</span><h2>Sewa mobil + sopir + BBM</h2><p class="mu">Tarif paket dari hasil survei. Durasi, rute, dan ketentuan akhir dikonfirmasi admin.</p></div></div><div class="grid chauffeur-grid">${packages}</div><p class="hint">* Nama “Innova Zenix” dinormalisasi dari penulisan “Innova zexic” pada catatan survei. </p></section>`;
  },

  login: () => {
    const a = auth, reg = a.mode === 'register', ver = a.mode === 'verify';
    const fld = (l, inner) => `<div class="fld"><label>${l}</label>${inner}</div>`;
    const title = ver ? 'Verifikasi email' : reg ? 'Buat akun' : 'Masuk ke RentGo';
    const sub = ver ? `Kami mengirim kode 6 digit ke <b>${esc(a.email)}</b>. Berlaku 10 menit.` : reg ? 'Daftar dengan email. Kami akan mengirim kode verifikasi.' : 'Masuk untuk menyewa mobil dan melihat riwayat Anda.';
    const body = ver
      ? fld('Kode verifikasi', '<input id="lc" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="123456" onkeydown="if(event.key===\'Enter\')doVerify()">')
      : (reg ? fld('Nama lengkap', '<input id="ln" autocomplete="name" placeholder="Nama Anda">') : '') +
        fld('Email', `<input id="le" type="email" autocomplete="email" placeholder="nama@email.com" value="${esc(a.email)}">`) +
        fld('Kata sandi', `<input id="lp" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" placeholder="Minimal 8 karakter" onkeydown="if(event.key==='Enter')doAuth()">`) +
        (reg ? '' : '<label class="chk"><input type="checkbox" id="lr"> Ingat saya (30 hari)</label>');
    const btn = ver ? '<button class="btn block" onclick="doVerify()">Verifikasi</button>' : `<button class="btn block" onclick="doAuth()">${reg ? 'Daftar' : 'Masuk'}</button>`;
    const foot = ver ? 'Tidak menerima kode? <a href="#login" onclick="resend();return false">Kirim ulang kode</a>'
      : reg ? 'Sudah punya akun? <a href="#login" onclick="auth.mode=\'login\';render();return false">Masuk</a>'
      : 'Belum punya akun? <a href="#login" onclick="auth.mode=\'register\';render();return false">Daftar</a>';
    return `<div class="authbox"><div class="card"><h1>${title}</h1><p class="mu">${sub}</p>${body}<p class="err" id="lerr"></p>${btn}<p class="hint">${foot}</p></div></div>`;
  },

  peminjaman: () => {
    const av = S.cars.filter(c => c.status == 'Tersedia'), u = S.user;
    return `<h1>Data Peminjaman</h1><p class="mu">Isi formulir untuk mengajukan sewa mobil lepas kunci.</p><div class="card"><div class="form">
<div><label>Nama penyewa</label><input id="pn" value="${esc(u.nama)}" required></div><div><label>No. telepon</label><input id="ph" value="${esc(u.hp)}" required></div>
<div><label>Mobil</label><select id="pc" onchange="calc()" ${av.length ? '' : 'disabled'}>${av.map(c => `<option value="${c.id}" ${sel == c.id ? 'selected' : ''}>${esc(c.nama)} – ${Rp(c.harga)}/hari</option>`).join('')}</select></div>
<div><label>Tanggal mulai</label><input type="date" id="pa" min="${today()}" value="${today()}" onchange="calc()" required></div><div><label>Tanggal selesai</label><input type="date" id="pb" min="${today()}" value="${addDay(1)}" onchange="calc()" required></div></div>
<h2 style="margin:20px 0 0;font-size:16px">Metode pengiriman</h2><div class="form"><div><label>Lokasi penyerahan</label><select id="pk" onchange="calc()">${KIRIM.map((k, i) => `<option value="${i}">${k[0]}${i < 2 ? ' (gratis)' : ''}</option>`).join('')}</select></div><div id="alw" style="display:none"><label>Alamat / lokasi penyerahan</label><input id="pal" placeholder="Nama lokasi, jalan, area" required></div></div>
<p class="hint">Gratis antar tersedia untuk Bandara Bali, Jimbaran, dan Kuta. Lokasi lain harus dikonfirmasi admin; biaya tambahan tidak dihitung otomatis. Total yang ditampilkan belum memasukkan biaya antar di luar area gratis.</p>
<h2 style="margin:20px 0 0;font-size:16px">Metode pembayaran</h2><div class="form"><div><label>Pembayaran</label><select id="pm">${BAYAR.map(b => `<option>${b}</option>`).join('')}</select></div></div>
<div class="sum" id="tot"></div><button class="btn" onclick="pinjam()" ${av.length ? '' : 'disabled'}>Ajukan peminjaman</button>${av.length ? '' : '<p class="hint">Katalog belum tersedia. Hubungi admin developer untuk memuat daftar mobil hasil survei.</p>'}</div>
<h2>Riwayat peminjaman</h2>${tbl(['Kode', 'Mobil', 'Periode', 'Total', 'Pengiriman', 'Pembayaran', 'Status'], S.rentals.map(r => [esc(r.kode), esc(r.mobil), r.mulai + ' → ' + r.selesai, Rp(r.total), esc(r.kirim), r.bayar_status == 'Lunas' ? bd('Lunas') : esc(r.metode) + '<br><button class="btn sm" onclick="bayar(' + r.id + ')">Bayar sekarang</button>', bd(r.status)]))}`;
  },

  pengembalian: () => {
    const ak = S.rentals.filter(r => r.status == 'Aktif'), r = ak.find(x => x.id == retId);
    return `<h1>Data Pengembalian</h1><p class="mu">Pilih peminjaman aktif yang akan dikembalikan.</p><div class="grid">${ak.map(x => `<div class="card"><b>${esc(x.mobil)}</b><div class="mu">${esc(x.kode)} · jadwal selesai ${x.selesai}</div><button class="btn sec" style="margin-top:10px" onclick="retId=${x.id};render()">Kembalikan</button></div>`).join('') || '<p class="mu">Tidak ada peminjaman aktif.</p>'}</div>
${r ? `<h2>Form pengembalian – ${esc(r.kode)}</h2><div class="card"><div class="form"><div><label>Tanggal kembali</label><input type="date" id="rt" min="${r.mulai}" value="${today() < r.mulai ? r.mulai : today()}" onchange="dn()"></div>
<div><label>Kondisi mobil</label><select id="rk"><option>Baik</option><option>Lecet ringan</option><option>Perlu perbaikan</option></select></div><div><label>Kilometer akhir</label><input type="number" id="rm" min="0" placeholder="mis. 45200"></div></div>
<label>Catatan</label><textarea id="rc" rows="2" placeholder="Tambahkan catatan kondisi kendaraan"></textarea><div class="sum" id="dd"></div><p class="hint">Perhitungan denda keterlambatan masih mengikuti rumus prototipe aplikasi dan perlu disesuaikan dengan ketentuan resmi rental.</p><button class="btn" onclick="kembali(${r.id})">Konfirmasi pengembalian</button></div>` : ''}
<h2>Riwayat pengembalian</h2>${tbl(['Kode', 'Mobil', 'Tgl kembali', 'Kondisi', 'Denda'], S.rentals.filter(x => x.status == 'Selesai').map(x => [esc(x.kode), esc(x.mobil), x.kembali_tgl, esc(x.kondisi), Rp(x.denda)]))}`;
  },
  profil: () => {
    const u = S.user, f = [['nama', 'Nama lengkap'], ['email', 'Email'], ['hp', 'No. telepon'], ['sim', 'No. SIM'], ['kota', 'Kota']];
    return `<h1>Profil Saya</h1><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))"><div class="card"><div class="av">${esc((u.nama || u.email)[0].toUpperCase())}</div><h2 style="margin:12px 0 0">${esc(u.nama || '(belum diisi)')}</h2><p class="mu">${esc(u.email)}</p>
<div class="grid g3" style="margin-top:14px"><div class="stat"><b>${S.rentals.length}</b><span class="mu">Total sewa</span></div><div class="stat"><b>${S.rentals.filter(r => r.status == 'Aktif').length}</b><span class="mu">Aktif</span></div></div></div>
<div class="card"><b>Ubah data diri</b>${f.map(x => `<label>${x[1]}</label><input id="u_${x[0]}" value="${esc(u[x[0]])}" ${x[0] == 'email' ? 'disabled' : ''}>`).join('')}<br><button class="btn" onclick="simpanProfil()">Simpan</button></div></div>`;
  },

  'admin-dashboard': () => {
    const ak = S.all.filter(r => r.status == 'Aktif').length, pd = S.all.reduce((a, r) => a + (r.bayar_status == 'Lunas' ? r.total : 0) + (r.denda || 0), 0);
    return `<h1>Dashboard Developer</h1>${devNote()}<div class="grid g3">${[['Total mobil', S.cars.length], ['Tersedia', S.cars.filter(c => c.status == 'Tersedia').length], ['Peminjaman aktif', ak], ['Pendapatan (lunas)', Rp(pd)]].map(s => `<div class="card stat"><span class="mu">${s[0]}</span><b>${s[1]}</b></div>`).join('')}</div>
<h2>Aktivitas terbaru</h2>${tbl(['Kode', 'Penyewa', 'Mobil', 'Status'], S.all.slice(0, 5).map(r => [esc(r.kode), esc(r.nama), esc(r.mobil), bd(r.status)]))}`;
  },

  'admin-mobil': () => `<h1>Kelola Mobil</h1><div class="card"><b>Data harga survei Safety Car Rental in Bali</b><p class="mu">Tombol ini akan menambahkan atau memperbarui 14 baris katalog lepas kunci. Status unit yang sudah ada tetap dipertahankan.</p><button class="btn" onclick="syncSurveyCatalog()">Muat / perbarui katalog survei</button></div><div class="card" style="margin-top:14px"><div class="form"><div><label>Nama mobil</label><input id="mn"></div><div><label>Tipe</label><select id="mt"><option>MPV</option><option>City Car</option><option>SUV</option></select></div><div><label>Harga/hari (Rp)</label><input id="mh" type="number"></div><div><label>Kursi (data internal)</label><input id="mk" type="number" value="5"></div><div><label>Transmisi</label><select id="mr"><option>Otomatis</option><option>Manual</option></select></div></div><br><button class="btn" onclick="addCar()">Tambah mobil</button></div><h2>Daftar mobil</h2>
${tbl(['Mobil', 'Tipe', 'Harga/hari', 'Status', 'Aksi'], S.cars.map(c => [esc(c.nama), c.tipe, Rp(c.harga), bd(c.status), `<button class="btn sm sec" onclick="togServis(${c.id},'${c.status}')">${c.status == 'Servis' ? 'Aktifkan' : 'Servis'}</button> <button class="btn sm dg" onclick="delCar(${c.id})">Hapus</button>`]))}`,

  'admin-peminjaman': () => `<h1>Data Peminjaman</h1><p class="hint">Total dari pemesanan lokasi luar area gratis belum mencakup biaya pengantaran; konfirmasi biaya tersebut kepada penyewa.</p>${tbl(['Kode', 'Penyewa', 'Telepon', 'Mobil', 'Periode', 'Total', 'Pengiriman', 'Pembayaran', 'Status'], S.all.map(r => [esc(r.kode), esc(r.nama), esc(r.hp), esc(r.mobil), r.mulai + ' → ' + r.selesai, Rp(r.total), esc(r.kirim) + (r.alamat ? '<br><small class="mu">' + esc(r.alamat) + '</small>' : ''), bd(r.bayar_status) + '<br><small class="mu">' + esc(r.metode) + '</small>', bd(r.status)]))}`,

  'admin-pengembalian': () => `<h1>Data Pengembalian</h1>${tbl(['Kode', 'Mobil', 'Tgl kembali', 'Kondisi', 'KM', 'Denda', 'Catatan'], S.all.filter(r => r.status == 'Selesai').map(r => [esc(r.kode), esc(r.mobil), r.kembali_tgl, esc(r.kondisi), r.km_akhir == null ? '-' : r.km_akhir, Rp(r.denda), esc(r.catatan || '-')]))}`
};

function filtered() { return S.cars.filter(c => (!flt.t || c.tipe == flt.t) && c.nama.toLowerCase().includes(flt.q.toLowerCase())); }
function gridUp() { const l = filtered(); $('kg').innerHTML = l.map(carCard).join('') || '<p class="mu">Tidak ada mobil.</p>'; }

// ---- Aksi ----
async function act(fn, okMsg) { try { await fn(); if (okMsg) toast(okMsg); await load(); render(); } catch (x) { toast(x.message, 1); if (x.status === 401) { await load().catch(() => {}); location.hash = 'login'; } } }
function calc() {
  const c = $('pc') && car($('pc').value); if (!c) return;
  const d = days($('pa').value, $('pb').value), idx = Number($('pk').value);
  $('alw').style.display = idx === 0 ? 'none' : 'block';
  const sub = c.harga * d;
  $('tot').textContent = `${d} hari × ${Rp(c.harga)} = ${Rp(sub)}. Pengiriman area gratis tidak dikenakan biaya; lokasi di luar area gratis dikonfirmasi admin. Total final menunggu konfirmasi rental.`;
}
function pinjam() {
  const c = car($('pc').value), idx = Number($('pk').value), address = idx === 0 ? '' : $('pal').value.trim();
  if (!c) { toast('Pilih mobil terlebih dahulu.', 1); return; }
  if (idx !== 0 && !address) { toast('Isi alamat atau lokasi penyerahan.', 1); $('pal').focus(); return; }
  if ($('pb').value < $('pa').value) { toast('Tanggal selesai tidak boleh sebelum tanggal mulai.', 1); return; }
  act(async () => {
    const d = await api('/rentals', { method: 'POST', body: { car_id: c.id, nama: $('pn').value, hp: $('ph').value, mulai: $('pa').value, selesai: $('pb').value, layanan: 'Lepas kunci', kirim: KIRIM[idx][0], alamat: address, metode: $('pm').value } });
    sel = null; toast('Peminjaman ' + d.kode + ' diajukan. Total dan detail pengantaran menunggu konfirmasi admin.');
  });
}
function waLink(message) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(message); }
function syncSurveyCatalog() {
  act(async () => {
    const d = await api('/cars/sync-survey', { method: 'POST' });
    toast(`Katalog diperbarui. ${d.inserted} mobil ditambahkan, ${d.updated} diperbarui.`);
  });
}
function bayar(id) {
  if (confirm('Simulasi pembayaran: tandai sebagai sudah dibayar?\n\n(Di produksi, status Lunas diset otomatis oleh payment gateway.)')) act(() => api('/rentals/' + id + '/pay', { method: 'POST' }), 'Pembayaran ditandai lunas.');
}
function dn() {
  const r = S.rentals.find(x => x.id == retId), c = r && car(r.car_id); if (!r || !c) return;
  const late = $('rt').value > r.selesai ? days(r.selesai, $('rt').value) : 0;
  $('dd').textContent = late ? `Terlambat ${late} hari · estimasi denda prototipe ${Rp(late * Math.round(c.harga * .5))}` : 'Tepat waktu · tanpa denda menurut rumus prototipe';
}
function kembali(id) {
  act(async () => { const d = await api('/rentals/' + id + '/return', { method: 'POST', body: { tgl: $('rt').value, kondisi: $('rk').value, km: $('rm').value, catatan: $('rc').value } }); retId = null; toast(d.denda ? 'Dikembalikan. Denda ' + Rp(d.denda) : 'Pengembalian dicatat.'); });
}
function simpanProfil() { act(() => api('/me', { method: 'PUT', body: { nama: $('u_nama').value, hp: $('u_hp').value, sim: $('u_sim').value, kota: $('u_kota').value } }), 'Profil tersimpan.'); }
function addCar() { act(() => api('/cars', { method: 'POST', body: { nama: $('mn').value, tipe: $('mt').value, harga: $('mh').value, kursi: $('mk').value, trans: $('mr').value } }), 'Mobil ditambahkan.'); }
function togServis(id, st) { act(() => api('/cars/' + id, { method: 'PATCH', body: { status: st == 'Servis' ? 'Tersedia' : 'Servis' } })); }
function delCar(id) { if (confirm('Hapus mobil ini?')) act(() => api('/cars/' + id, { method: 'DELETE' }), 'Mobil dihapus.'); }

// ---- Login / daftar / verifikasi ----
async function doAuth() {
  const reg = auth.mode === 'register', e = $('le').value.trim(); auth.email = e; $('lerr').textContent = '';
  try {
    const d = await api(reg ? '/auth/register' : '/auth/login', { method: 'POST', body: reg ? { email: e, password: $('lp').value, nama: $('ln').value } : { email: e, password: $('lp').value, remember: $('lr').checked } });
    if (d.needVerify) { auth = { mode: 'verify', email: e, purpose: d.purpose || 'verify_email', remember: !reg && $('lr').checked }; render(); return; }
    await afterLogin();
  } catch (x) { $('lerr').textContent = x.message; }
}
async function doVerify() {
  try { await api('/auth/verify', { method: 'POST', body: { email: auth.email, code: $('lc').value.trim(), purpose: auth.purpose, remember: auth.remember } }); await afterLogin(); }
  catch (x) { $('lerr').textContent = x.message; }
}
async function resend() {
  try { await api('/auth/resend', { method: 'POST', body: { email: auth.email, purpose: auth.purpose } }); $('lerr').textContent = 'Jika email terdaftar, kode baru sudah dikirim.'; }
  catch (x) { $('lerr').textContent = x.message; }
}
async function afterLogin() {
  auth = { mode: 'login', email: '', purpose: 'verify_email', remember: false };
  await load();
  const to = S.user.role == 'developer' ? 'admin-dashboard' : (back && back != 'login' ? back : 'beranda');
  if (location.hash.slice(1) == to) render(); else location.hash = to;
}
async function logout() { try { await api('/auth/logout', { method: 'POST' }); } catch (e) {} S = { user: null, cars: S.cars, rentals: [], all: [] }; location.hash = 'beranda'; render(); }

// ---- Render & routing ----
function render() {
  let h = location.hash.slice(1) || 'beranda';
  if ((h.startsWith('admin-') && (!S.user || S.user.role !== 'developer')) || (!S.user && ['peminjaman', 'pengembalian', 'profil'].includes(h))) { back = h; if (h !== 'login') { location.hash = 'login'; return; } }
  const ad = h.startsWith('admin-'), v = V[h] ? h : 'beranda';
  $('nav').innerHTML = (ad ? AN : UN).map(n => `<a href="#${n[0]}" class="${n[0] == v ? 'on' : ''}">${n[1]}</a>`).join('');
  $('mu').className = ad ? '' : 'on'; $('ma').className = ad ? 'on' : '';
  document.querySelector('.mode').style.display = v == 'login' ? 'none' : '';
  $('au').innerHTML = S.user ? `<span class="hint">${esc(S.user.email)} · ${S.user.role == 'developer' ? 'Developer' : 'User'}</span><button class="btn sm sec" onclick="logout()">Keluar</button>` : '<a class="btn sm" href="#login">Masuk</a>';
  $('app').innerHTML = V[v]();
  if (v == 'peminjaman' && $('pc')) calc();
  if (v == 'pengembalian' && retId) dn();
  chatUp();
}
window.addEventListener('hashchange', () => { retId = null; render(); scrollTo(0, 0); });

// ---- Chat agent + WhatsApp (teks mengikuti frame Figma: "cara sewa", "Tarif", "Sistem pembayaran", "Chat Pengiriman", "Chat Denda") ----
let chatOpen = false, last = '', msgs = [['b', 'Halo! Saya asisten RentGo. Pilih topik di bawah atau tulis pertanyaan Anda.']];
const FAQ = {
  'Cara sewa': { q: 'Bagaimana cara sewa di RentGo?', a: 'Pilih mobil pada katalog, masuk ke akun, isi tanggal sewa dan lokasi penyerahan, lalu ajukan peminjaman. Untuk paket sopir + BBM, hubungi admin melalui WhatsApp.', go: '#katalog' },
  'Tarif': { q: 'Berapa tarif sewa mobil?', a: 'Tarif lepas kunci tersedia di katalog dengan harga mulai per hari. Paket sopir + BBM juga tersedia untuk Agya/Ayla Rp550.000, Avanza/Xenia Rp650.000, Xpander Rp750.000, Innova Zenix Rp1.650.000, Fortuner/Pajero Rp1.950.000, Alphard Rp2.200.000, Alphard Transformer Rp2.700.000, ELF 12 kursi Rp1.350.000, dan Hiace 16 kursi Rp1.600.000. Durasi dan ketentuan paket sopir dikonfirmasi admin.', go: '#katalog' },
  'Pembayaran': { q: 'Bagaimana sistem pembayaran di RentGo?', a: 'Pilihan pembayaran pada formulir: transfer bank (BCA/Mandiri), QRIS, e-wallet (GoPay/OVO/DANA), atau tunai. Besaran DP, rekening tujuan, dan batas waktu pembayaran perlu dikonfirmasi admin sebelum transaksi.' },
  'Pengiriman': { q: 'Di mana tersedia layanan antar mobil gratis?', a: 'Berdasarkan hasil survei, antar mobil gratis tersedia di Bandara Bali, Jimbaran, dan Kuta. Untuk lokasi lain, silakan kirim alamat kepada admin agar biaya dan ketersediaannya dikonfirmasi terlebih dahulu.' },
  'Denda': { q: 'Bagaimana ketentuan denda dan pengembalian?', a: 'Ketentuan denda keterlambatan, kerusakan, BBM, dan kondisi kendaraan perlu disepakati dengan pihak rental sebelum sewa. Kalkulasi yang muncul di halaman pengembalian saat ini masih mengikuti rumus prototipe RentGo, bukan ketentuan resmi hasil survei.' }
};
const KEYS = [['bayar', 'Pembayaran'], ['dp', 'Pembayaran'], ['transfer', 'Pembayaran'], ['qris', 'Pembayaran'], ['kirim', 'Pengiriman'], ['antar', 'Pengiriman'], ['jemput', 'Pengiriman'], ['tarif', 'Tarif'], ['harga', 'Tarif'], ['sewa', 'Cara sewa'], ['pinjam', 'Cara sewa'], ['denda', 'Denda'], ['telat', 'Denda'], ['terlambat', 'Denda'], ['rusak', 'Denda']];
function topic(k) { const f = FAQ[k]; msgs.push(['u', f.q], ['b', f.a, f.go]); last = k; chatUp(); }
function say(t) {
  t = String(t).trim(); if (!t) return; msgs.push(['u', t]);
  const w = t.toLowerCase(), h = KEYS.find(x => w.includes(x[0]));
  if (h) { const f = FAQ[h[1]]; msgs.push(['b', f.a, f.go]); last = h[1]; }
  else if (last === 'Denda' && (t === '1' || t === '2')) msgs.push(['b', 'Terima kasih. Mohon lanjutkan ke WhatsApp admin untuk melaporkan ' + (t === '1' ? 'keterlambatan' : 'insiden/kerusakan') + ' agar segera kami proses.']);
  else msgs.push(['b', 'Maaf, saya belum paham pertanyaan itu. Coba pilih topik di bawah, atau lanjutkan ke admin lewat WhatsApp.']);
  chatUp();
}
function chatGo(h) { chatOpen = false; if (location.hash == h) render(); else location.hash = h; }
function chatUp() {
  const c = $('chat'); if (!c) return;
  if (!chatOpen) { c.innerHTML = '<button class="chat-fab" onclick="chatOpen=true;chatUp()" aria-label="Buka chat">Chat</button>'; return; }
  const wa = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(WA_TEXT);
  const bubble = m => m[2] ? '<button class="m b lnk" onclick="chatGo(\'' + m[2] + '\')">' + esc(m[1]) + '</button>' : '<div class="m ' + m[0] + '">' + esc(m[1]) + '</div>';
  c.innerHTML = '<div class="chat"><div class="ch"><b>Asisten RentGo</b><button onclick="chatOpen=false;chatUp()" aria-label="Tutup">✕</button></div><div class="cm" id="cm">' + msgs.map(bubble).join('') + '</div><div class="cq">' + Object.keys(FAQ).map(k => '<button onclick="topic(\'' + k + '\')">' + k + '</button>').join('') + '</div><div class="ci"><input id="cin" placeholder="Tulis pertanyaan…" onkeydown="if(event.key===\'Enter\')say(this.value)"><button class="btn sm" onclick="say($(\'cin\').value)">Kirim</button></div><a class="btn wa" href="' + wa + '" target="_blank" rel="noopener">Lanjut ke WhatsApp</a></div>';
  const cm = $('cm'); cm.scrollTop = cm.scrollHeight;
}

(async () => { try { await load(); } catch (e) { toast('Tidak dapat terhubung ke server.', 1); } render(); })();
