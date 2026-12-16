// Halaman pelajar Kuliah Haraki. Reka bentuk ikut prototaip pemilik (tema.css); kandungan daripada API sebenar.
// Tiada build step. Laluan hash:
//   #/                 pelawat: laman awam; pengguna log masuk: dashboard
//   #/kuliah           Kuliah saya (semua siri dengan kemajuan)
//   #/course/<slug>    senarai kuliah dalam siri
//   #/subject/<id>     halaman kuliah: video, huraian, senarai kuliah di sisi
//   #/masuk            log masuk Google
//   #/akaun            akaun dan langganan
// Pelayan memutuskan akses; halaman ini hanya memaparkan apa yang diterima (video_id tiada jika tidak layak).
// Angka yang dipaparkan semuanya daripada data sebenar; bahagian prototaip yang memerlukan data yang belum wujud
// (testimoni, rakan program, waktu solat, nota PDF) tidak dipaparkan.

const akar = document.getElementById('akar');
const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dua = (n) => String(n).padStart(2, '0');

// `laman` datang dari tetapan admin (/api/konfig); nilai di sini hanya sandaran jika permintaan gagal.
let konfig = { googleClientId: '', buyUrl: '', hargaTeks: '', hargaBulanan: '', hargaTahunan: '', laman: {
  nama: 'Kuliah Haraki', tagline: 'Ilmu · Tarbiyah · Amal', hero_tajuk: 'Menuntut ilmu tanpa terikat masa dan tempat.',
  hero_teks: 'Setiap kuliah dalam bentuk video yang boleh ditonton bila-bila masa. Mula dengan kuliah percuma, naik taraf ke Advance bila mahu ikuti siri yang lebih mendalam.',
  footer_teks: 'Platform kuliah dalam talian untuk peserta usrah, halaqah dan sesiapa yang mahu menuntut ilmu secara berterusan.', emel_hubungan: '', logo: null } };
let saya = null; // { pengguna, langganan } atau null jika pelawat
let pemain = null;

// ---------- ikon (SVG prototaip) ----------
const MARK = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5.2" y="5.2" width="13.6" height="13.6" rx="1.6" stroke="currentColor" stroke-width="1.6"/><rect x="5.2" y="5.2" width="13.6" height="13.6" rx="1.6" stroke="currentColor" stroke-width="1.6" transform="rotate(45 12 12)"/></svg>';
const KUNCI = '<svg width="22" height="22" viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="4.5" y="9" width="11" height="8" rx="2" stroke="currentColor" stroke-width="1.6"/><path d="M7 9V6.5a3 3 0 0 1 6 0V9" stroke="currentColor" stroke-width="1.6"/></svg>';
const CHEV = '<svg class="chev" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const ART = (i) => `art art${(i % 6) + 1}`;
const percuma = (c) => c.akses === 'percuma';
const LABEL_GOL = { awam: 'Orang awam', pelajar: 'Pelajar', ahli: 'Ahli organisasi' };
const LABEL_GOL_C = { ...LABEL_GOL, kod: 'Kod khas' }; // label kad course
const hariIniMy = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const bezaHari = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
const RALAT_KOD = {
  'kod-tidak-sah': 'Kod tidak sah, sudah tamat atau sudah penuh. Semak semula dengan pemberi kod.',
  'kod-diperlukan': 'Masukkan kod anda.',
  'terlalu-banyak-cubaan': 'Terlalu banyak cubaan. Cuba lagi selepas sejam.',
  'turun-taraf-admin': 'Untuk menukar ke golongan yang lebih rendah, hubungi admin.',
  'belum-log-masuk': 'Sila log masuk dahulu.',
  'belum-sedia': 'Kod course belum boleh digunakan. Hubungi admin.',
};
// "2026-11-07T01:00:00.000Z" -> "07/11/2026" (waktu Malaysia)
const tarikhMy = (iso) => { if (!iso) return ''; const d = new Date(Date.parse(iso) + 8 * 3600e3).toISOString().slice(0, 10); return `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`; };
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

const NOTIS = {
  amaran: (n) => [`Langganan Advance tamat dalam ${n} hari`, 'warn', 'Perhatian'],
  mendesak: (n) => [`Langganan Advance tamat dalam ${n} hari`, 'crit', 'Segera'],
  tangguh: () => ['Langganan sudah tamat, dalam tempoh tangguh', 'crit', 'Sambung sekarang'],
  tamat: () => ['Langganan Advance sudah tamat', 'crit', 'Tamat'],
};
const STATUS_LANGGANAN = { aktif: 'Aktif', tangguh: 'Tempoh tangguh', tamat: 'Tamat', tiada: 'Tiada langganan' };

async function dapat(url) {
  const r = await fetch(url);
  if (r.status === 404) throw Object.assign(new Error('Tidak dijumpai.'), { status: 404 });
  if (!r.ok) throw new Error('Ralat memuatkan. Semak sambungan dan cuba lagi.');
  return r.json();
}

// ---------- komponen bersama ----------

// Logo yang dimuat naik admin menggantikan ikon lalai; semua teks jenama datang dari tetapan laman.
const tanda = () => (konfig.laman.logo
  ? `<span class="mark ada-logo"><img class="logo-img" src="${h(konfig.laman.logo)}" alt=""></span>`
  : `<span class="mark">${MARK}</span>`);
const brand = (sub = true) => `<a class="brand" href="#/">${tanda()}<span><span class="brand-name">${h(konfig.laman.nama)}</span>${sub && konfig.laman.tagline ? `<span class="brand-sub">${h(konfig.laman.tagline)}</span>` : ''}</span></a>`;

function inisial(p) {
  const n = String(p.nama || p.emel || '?').trim().split(/\s+/);
  return h(((n[0]?.[0] || '') + (n[1]?.[0] || '')).toUpperCase() || '?');
}

function harga(kitaran) {
  const nilai = kitaran === 'tahun' ? konfig.hargaTahunan : konfig.hargaBulanan;
  return nilai ? `RM${h(nilai)}` : '';
}

// ---------- PWA: pasang app ----------
// Butang "Pasang app": Android dan desktop guna isyarat pelayar; iPhone Safari hanya boleh melalui Kongsi > Tambah ke Skrin Utama.
let promptPasang = null;
const sudahPasang = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iPhone = /iphone|ipad|ipod/i.test(navigator.userAgent);
function paparPasang() {
  const boleh = !sudahPasang() && (!!promptPasang || iPhone);
  document.querySelectorAll('[data-pasang]').forEach((b) => { b.hidden = !boleh; });
}
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); promptPasang = e; paparPasang(); });
addEventListener('appinstalled', () => { promptPasang = null; paparPasang(); });
async function pasangApp() {
  if (promptPasang) { const p = promptPasang; promptPasang = null; p.prompt(); await p.userChoice.catch(() => {}); paparPasang(); }
  else alert('Di iPhone: tekan butang Kongsi di Safari, kemudian pilih "Tambah ke Skrin Utama".');
}

// ---------- bingkai laman: bar atas dan footer sama dengan laman web, dihasilkan pelayan (/api/rangka) ----------
let rangka = { kepala: '', kaki: '', program: [] };
let navAktif = 'lms';
async function muatRangka() { try { rangka = await dapat('/api/rangka'); } catch { /* bingkai kosong jika gagal; kandungan tetap berfungsi */ } }
function tandaNav() {
  const nav = document.getElementById('menu-nav'); if (!nav) return;
  nav.querySelectorAll('a').forEach((a) => { a.classList.remove('aktif'); a.removeAttribute('aria-current'); });
  const sasaran = nav.querySelector(navAktif === 'dashboard' ? 'a[href="/lms/#/dashboard"]' : 'a[href="/lms/"]');
  if (sasaran) { sasaran.classList.add('aktif'); sasaran.setAttribute('aria-current', 'page'); }
}
// aktif: 'kuliah' | 'lms' = halaman LMS; selain itu halaman akaun (Dashboard bila sudah log masuk). `band` menggantikan tajuk jalur.
// `tengah`: [label, href] pilihan untuk breadcrumb di antara Home dan tajuk (contoh halaman program).
function halamanApp(aktif, isi, band, tengah) {
  const lms = aktif === 'kuliah' || aktif === 'lms' || !saya;
  navAktif = lms ? 'lms' : 'dashboard';
  const tajuk = band || (lms ? `${konfig.laman.nama} LMS` : 'Dashboard');
  document.title = `${tajuk} · ${konfig.laman.nama}`;
  return `${rangka.kepala}<div class="jalur"><div class="bekas"><h1>${h(tajuk)}</h1></div></div>
    <nav class="crumb-s" aria-label="Breadcrumb"><div class="bekas"><a href="/">Home</a><i>&rsaquo;</i>${tengah ? `<a href="${h(tengah[1])}">${h(tengah[0])}</a><i>&rsaquo;</i>` : ''}<span>${h(tajuk)}</span></div></nav>
    <div class="lms-isi"><div class="bekas">${isi}</div></div>${rangka.kaki}`;
}

// Kad langganan: pelawat diajak log masuk; pengguna dibawa ke borang BCL dengan emel akaunnya.
function kadLanggan() {
  const hb = harga('bulan'), ht = harga('tahun');
  const tanda = `<span class="badge vip">ADVANCE</span>${hb ? `<div class="plan-price"><b>${hb}</b><span>/bulan${ht ? ` · ${ht}/tahun` : ''}</span></div>` : ''}`;
  if (!saya) {
    return `<div class="panel-card kad-langganan">${tanda}
      <h3 style="margin-top:6px">Kuliah ini untuk pelanggan Advance</h3>
      <p>Log masuk dahulu, kemudian langgan menggunakan emel Google yang sama.</p>
      <div class="baris-butang"><a class="btn primary" href="#/masuk">Log masuk</a></div></div>`;
  }
  return `<div class="panel-card kad-langganan">${tanda}
    <h3 style="margin-top:6px">Buka semua kuliah dengan langganan Advance</h3>
    <p>Semasa membayar, isikan emel <b>${h(saya.pengguna.emel)}</b> dalam medan emel akaun.</p>
    <div class="baris-butang">${konfig.buyUrl ? `<a class="btn primary" href="${h(konfig.buyUrl)}" target="_blank" rel="noopener">Langgan Advance</a>` : ''}<button class="btn outline" data-act="semak">Saya dah bayar, semak semula</button></div></div>`;
}

function ralatHalaman(e) {
  const isi = `<div class="panel-card ralat-halaman"><p>${h(e.status === 404 ? 'Halaman ini tidak dijumpai atau belum diterbitkan.' : e.message)}</p><a class="btn primary" href="/">Ke laman utama</a></div>`;
  return halamanApp('', isi);
}

// ---------- Kuliah Haraki LMS: senarai siri dengan penapis (Guru, Harga) ----------
const tapisLms = { guru: new Set(), harga: new Set(), cari: '', susun: 'baharu', paparan: 'senarai' };
let siriLms = [], siriTab = []; // siriTab: siri dalam sub tab (program) yang sedang dibuka
const gradKad = (i) => `gambar-kad g${(i % 6) + 1}`;
const IKON_GRID = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1"/><rect x="9" y="1.5" width="5.5" height="5.5" rx="1"/><rect x="1.5" y="9" width="5.5" height="5.5" rx="1"/><rect x="9" y="9" width="5.5" height="5.5" rx="1"/></svg>';
const IKON_SENARAI = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="1.5" y="2.5" width="13" height="2.4" rx="1"/><rect x="1.5" y="6.8" width="13" height="2.4" rx="1"/><rect x="1.5" y="11.1" width="13" height="2.4" rx="1"/></svg>';
const khasGol = (c) => (c.golongan && c.golongan !== 'awam');
const IKON_MAIN_K = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor"/></svg>';
// Latar kad: thumbnail YouTube jika siri ada kuliah yang boleh ditonton umum; jika tiada atau gagal dimuat, tajuk di atas latar gelap.
const gambarSiri = (c, i, label = true) => `<div class="${gradKad(i)}"><span>${h(c.tajuk)}</span>${c.thumb ? `<img src="${h(c.thumb)}" alt="" loading="lazy" onerror="this.remove()"><i class="main-kad">${IKON_MAIN_K}</i>` : ''}${label ? `<b class="label-kad ${c.akses === 'percuma' ? 'free' : 'advance'}">${c.akses === 'percuma' ? 'Free' : 'Advance'}</b>` : ''}</div>`;

function hasilLms() {
  const q = tapisLms.cari.trim().toLowerCase();
  const l = siriTab.filter((c) => (!tapisLms.guru.size || tapisLms.guru.has(c.guru))
    && (!tapisLms.harga.size || tapisLms.harga.has(c.akses === 'percuma' ? 'percuma' : 'ahli'))
    && (!q || `${c.tajuk} ${c.huraian || ''} ${c.guru || ''}`.toLowerCase().includes(q)));
  const urut = { baharu: (a, b) => b.id - a.id, nama: (a, b) => a.tajuk.localeCompare(b.tajuk, 'ms'), popular: (a, b) => (b.bil_pelajar || 0) - (a.bil_pelajar || 0) || b.id - a.id }[tapisLms.susun];
  return l.sort(urut);
}

function barisKuliahLms(c, i) {
  const percumaC = c.akses === 'percuma';
  return `<a class="baris-kuliah" href="#/course/${encodeURIComponent(c.slug)}">
    ${gambarSiri(c, i)}
    <div><h3>${h(c.tajuk)}</h3>
      <div class="meta-s">${c.guru ? `<span><i class="av">${h((c.guru.trim()[0] || '?').toUpperCase())}</i>${h(c.guru)}</span>` : ''}<span title="Bilangan kuliah">&#9636; ${c.bil_subject}</span><span title="Bilangan pelajar">&#9787; ${c.bil_pelajar || 0}</span>
        <span>${percumaC ? 'Siri percuma' : 'Siri Advance'}</span>${khasGol(c) ? `<span>${h(LABEL_GOL_C[c.golongan] || '')}</span>` : ''}${c.selesai != null ? `<span>${c.selesai}/${c.bil_subject} khatam</span>` : ''}</div>
      ${c.huraian ? `<p>${h(c.huraian.length > 150 ? c.huraian.slice(0, 147) + '...' : c.huraian)}</p>` : ''}</div></a>`;
}

function binaSenaraiLms() {
  const l = hasilLms();
  const kotak = document.getElementById('senaraiLms');
  if (!kotak) return;
  kotak.className = `senarai-kuliah${tapisLms.paparan === 'grid' ? ' grid' : ''}`;
  kotak.innerHTML = l.length ? l.map(barisKuliahLms).join('') : `<p class="kosong-lms">${siriTab.length ? 'Tiada siri sepadan dengan penapis ini.' : 'Belum ada siri dalam program ini.'}</p>`;
  document.getElementById('bilLms').textContent = l.length === siriTab.length ? `Menunjukkan ${l.length} siri` : `Menunjukkan ${l.length} daripada ${siriTab.length} siri`;
}

// Sub tab: "Semua" dan setiap program (LMS 1, LMS 2, ...). Program dimuat bersama bar atas (/api/rangka).
function tabProgram(prog) {
  const l = rangka.program || [];
  if (!l.length) return '';
  const tab = (href, label, aktif) => `<a href="${href}"${aktif ? ' class="aktif" aria-current="page"' : ''}>${h(label)}</a>`;
  return `<nav class="tab-program" aria-label="Program">${tab('#/', 'Semua', !prog)}${l.map((p) => tab(`#/program/${encodeURIComponent(p.slug)}`, p.tajuk, prog && prog.id === p.id)).join('')}</nav>
    ${prog?.huraian ? `<p class="huraian-program">${h(prog.huraian)}</p>` : ''}`;
}

async function halamanKuliah(slugProgram) {
  siriLms = await dapat('/api/course');
  const prog = slugProgram ? (rangka.program || []).find((p) => p.slug === slugProgram) : null;
  if (slugProgram && !prog) { location.hash = '#/'; return; }
  siriTab = prog ? siriLms.filter((c) => c.program_id === prog.id) : siriLms;
  const guru = [...new Set(siriTab.map((c) => c.guru).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ms'));
  const bil = (f) => siriTab.filter(f).length;
  const semak = (set, k) => (set.has(k) ? ' checked' : '');
  const tajukLms = `${konfig.laman.nama} LMS`;
  akar.innerHTML = halamanApp('lms', `${tabProgram(prog)}<div class="susun-lms"><div>
      <div class="bar-alat"><div class="togol" role="group" aria-label="Paparan">
          <button type="button" data-act="paparan" data-nilai="grid" aria-label="Paparan grid" aria-pressed="${tapisLms.paparan === 'grid'}">${IKON_GRID}</button>
          <button type="button" data-act="paparan" data-nilai="senarai" aria-label="Paparan senarai" aria-pressed="${tapisLms.paparan !== 'grid'}">${IKON_SENARAI}</button></div>
        <span class="bil" id="bilLms"></span>
        <select id="susunLms" aria-label="Susun">${[['baharu', 'Terbaru'], ['popular', 'Terpopular'], ['nama', 'Nama A-Z']].map(([v, t]) => `<option value="${v}"${tapisLms.susun === v ? ' selected' : ''}>${t}</option>`).join('')}</select>
        <input type="search" id="cariLms" placeholder="Cari kuliah..." aria-label="Cari kuliah" value="${h(tapisLms.cari)}"></div>
      <div id="senaraiLms"></div></div>
    <aside class="penapis" aria-label="Penapis">
      ${guru.length ? `<h4>Guru</h4>${guru.map((g) => `<label><span><input type="checkbox" data-tapis="guru" value="${h(g)}"${semak(tapisLms.guru, g)}> ${h(g)}</span><span>${bil((c) => c.guru === g)}</span></label>`).join('')}` : ''}
      <h4>Harga</h4>
      <label><span><input type="checkbox" data-tapis="harga" value="percuma"${semak(tapisLms.harga, 'percuma')}> Free</span><span>${bil((c) => c.akses === 'percuma')}</span></label>
      <label><span><input type="checkbox" data-tapis="harga" value="ahli"${semak(tapisLms.harga, 'ahli')}> Advance</span><span>${bil((c) => c.akses !== 'percuma')}</span></label>
      <div class="butang-penapis"><button type="button" data-act="terap-tapis">APPLY</button><button type="button" data-act="reset-tapis">RESET</button></div>
    </aside></div>`, prog ? prog.tajuk : undefined, prog ? [tajukLms, '#/'] : undefined);
  binaSenaraiLms();
}

// ---------- log masuk ----------

function halamanMasuk() {
  if (saya) { location.hash = '#/dashboard'; return; }
  akar.innerHTML = halamanApp('lms', `<div class="kad-masuk">
      <h2>Log masuk</h2>
      <p class="lede">Guna akaun Google anda. Akaun baharu dicipta secara automatik.</p>
      <div class="gsi" id="google"></div>
      <p class="nota-gsi">Kami hanya menerima nama dan emel anda daripada Google.</p></div>`, 'Log masuk');
  if (!konfig.googleClientId) { akar.querySelector('.lede').textContent = 'Log masuk belum dikonfigurasi.'; return; }
  const mula = () => {
    const kotak = document.getElementById('google');
    if (!kotak) return;
    google.accounts.id.initialize({ client_id: konfig.googleClientId, callback: logMasuk });
    google.accounts.id.renderButton(kotak, { theme: 'outline', size: 'large', text: 'continue_with', width: Math.min(320, kotak.clientWidth || 320) });
  };
  if (window.google?.accounts?.id) { mula(); return; }
  const sk = document.createElement('script');
  sk.src = 'https://accounts.google.com/gsi/client';
  sk.onload = mula;
  document.head.appendChild(sk);
}

async function logMasuk(res) {
  const r = await fetch('/auth/google', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ credential: res.credential }) });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    document.querySelector('.auth-card .lede')?.replaceChildren(j.ralat === 'akaun-disekat' ? 'Akaun ini telah disekat. Hubungi admin untuk bantuan.' : 'Log masuk gagal. Cuba lagi.');
    return;
  }
  saya = await r.json();
  window.KH_rangka?.tetapLogMasuk(true);
  let kembali = '#/dashboard';
  try { kembali = sessionStorage.getItem('kh-kembali') || '#/dashboard'; sessionStorage.removeItem('kh-kembali'); } catch { /* storan disekat */ }
  location.hash = kembali;
}

// ---------- dashboard (pengguna log masuk) ----------

async function semuaSiri() {
  const senarai = await dapat('/api/course');
  const butiran = await Promise.all(senarai.map((c) => dapat('/api/course/' + encodeURIComponent(c.slug))));
  return senarai.map((c, i) => ({ ...c, subject: butiran[i].subject }));
}

function menuDash(aktif) {
  const khas = ['admin', 'guru'].includes(saya.pengguna.peranan);
  return `<nav class="menu-dash" aria-label="Menu dashboard">
    <a href="#/dashboard"${aktif === 'saya' ? ' class="aktif"' : ''}>Kuliah Saya</a><a href="#/dashboard/sijil"${aktif === 'sijil' ? ' class="aktif"' : ''}>Sijil Saya</a>
    <a href="#/akaun">Akaun dan Kod Kelas</a>${khas ? `<a href="/panel/">Panel ${saya.pengguna.peranan}</a>` : ''}<button type="button" data-act="keluar">Log Keluar</button></nav>`;
}

function kepalaProfil() {
  const g = saya.golongan || {};
  const l = saya.langganan;
  return `<div class="profil-kepala"><span class="avatar-besar">${inisial(saya.pengguna)}</span>
    <div><b>${h(saya.pengguna.nama || saya.pengguna.emel)}</b><small>${h(saya.pengguna.emel)} · ${h(LABEL_GOL[g.golongan] || 'Orang awam')}${l.akses ? ' · Pelanggan Advance' : ''}</small></div></div>`;
}

// Notis penting di atas dashboard: golongan hampir tamat, langganan hampir tamat.
function notisDash() {
  const gol = saya.golongan || {}, l = saya.langganan, n = [];
  if (gol.tamatTempoh) n.push(`<div class="info-s"><b>Akses ${h(LABEL_GOL[gol.asal] || '')} sudah tamat.</b> Masukkan kod baharu di <a href="#/akaun">Akaun</a>.</div>`);
  else if (gol.tamat && bezaHari(gol.tamat, hariIniMy()) <= 7) n.push(`<div class="info-s"><b>Akses ${h(LABEL_GOL[gol.golongan])} tamat dalam ${Math.max(0, bezaHari(gol.tamat, hariIniMy()))} hari</b> (${h(tarikhMy(gol.tamat + 'T00:00:00+08:00'))}). Sambung dengan kod di <a href="#/akaun">Akaun</a>.</div>`);
  if (l.notis) { const [teks] = NOTIS[l.notis](Math.max(0, l.bakiHari)); n.push(`<div class="info-s"><b>${teks}.</b>${konfig.buyUrl ? ` <a href="${h(konfig.buyUrl)}" target="_blank" rel="noopener">Sambung langganan</a>` : ''}</div>`); }
  return n.length ? `<div style="display:grid;gap:10px;margin-bottom:16px">${n.join('')}</div>` : '';
}

async function dashboard(tab = 'saya') {
  if (!saya) { location.hash = '#/masuk'; return; }
  if (tab === 'sijil') {
    const senarai = await dapat('/api/sijil').catch(() => []);
    akar.innerHTML = halamanApp('dashboard', `${kepalaProfil()}<div class="dash-s">${menuDash('sijil')}<div>
      ${senarai.length ? senarai.map((x, i) => `<a class="baris-saya" href="/sijil/${encodeURIComponent(x.kod)}" target="_blank" rel="noopener"><div class="${gradKad(i)}">${h(x.tajuk_course)}</div>
        <div><h3>${h(x.tajuk_course)}</h3><small>Dikeluarkan ${h(tarikhMy(x.dikeluarkan_pada))}</small></div><span class="btn outline sm">Lihat sijil</span></a>`).join('')
        : '<div class="info-s">Belum ada sijil. Khatamkan semua kuliah dalam satu siri untuk mendapatkannya.</div>'}</div></div>`);
    return;
  }
  const siri = await semuaSiri();
  const status = (c) => { const n = c.subject.length, s = c.subject.filter((x) => x.selesai).length; return n && s === n ? 'khatam' : s ? 'jalan' : 'belum'; };
  const bilKuliahKhatam = siri.reduce((j, c) => j + c.subject.filter((x) => x.selesai).length, 0);
  const baris = (c, i) => {
    const n = c.subject.length, s = c.subject.filter((x) => x.selesai).length, p = pct(s, n), st = status(c);
    return `<a class="baris-saya" href="#/course/${encodeURIComponent(c.slug)}" data-status="${st}">${gambarSiri(c, i, false)}
      <div><h3>${h(c.tajuk)}</h3><small>${st === 'belum' ? `Belum mula · ${n} kuliah` : `${s} daripada ${n} kuliah`}</small><div class="bar-kemajuan"><i style="width:${p}%"></i></div></div><span class="pct-s">${p}%</span></a>`;
  };
  akar.innerHTML = halamanApp('dashboard', `${kepalaProfil()}${notisDash()}<div class="dash-s">${menuDash('saya')}<div>
    <div class="kad-stat"><div>Sedang ditonton<b>${siri.filter((c) => status(c) === 'jalan').length}</b></div><div>Siri khatam<b>${siri.filter((c) => status(c) === 'khatam').length}</b></div><div>Kuliah khatam<b>${bilKuliahKhatam}</b></div></div>
    <div class="tab-dash" role="tablist">${[['semua', 'Semua'], ['jalan', 'Sedang ditonton'], ['khatam', 'Khatam']].map(([k, t], i) => `<button type="button" role="tab" data-act="tab-dash" data-tab="${k}" aria-selected="${i === 0}">${t}</button>`).join('')}</div>
    <div id="senaraiSaya">${siri.length ? siri.map(baris).join('') : '<div class="info-s">Kandungan akan datang.</div>'}</div>
    <p class="kosong-lms" id="kosongSaya" hidden>Tiada siri dalam kategori ini.</p></div></div>`);
}

// ---------- siri dan kuliah ----------

function barisKuliah(s, i, aktifId, siriPercuma) {
  const keadaan = s.selesai ? 'done' : s.id === aktifId ? 'now' : !s.boleh_tonton ? 'lock' : '';
  const label = s.selesai ? 'Khatam' : !s.boleh_tonton ? (s.sebab === 'perlu-golongan' ? 'Perlu kod' : 'Advance') : !siriPercuma && s.pratonton ? 'Percuma' : '';
  return `<li><button class="lesson-row ${s.id === aktifId ? 'active' : ''} ${!s.boleh_tonton ? 'locked' : ''} ${s.selesai ? 'selesai' : ''}" type="button" data-pergi="#/subject/${s.id}">
    <span class="lr-state ${keadaan}">${s.selesai ? '&check;' : !s.boleh_tonton ? '&#128274;' : ''}</span>
    <span class="lr-body"><span class="lr-title">${dua(i + 1)} · ${h(s.tajuk)}</span>${label ? `<span class="lr-meta"><span>${label}</span></span>` : ''}</span>
  </button></li>`;
}

function senaraiKuliah(d, aktifId) {
  const n = d.subject.length, s = d.subject.filter((x) => x.selesai).length;
  return `<div class="side-card">
    <div class="side-head"><h3>${h(d.course.tajuk)}</h3><div class="bar"><i style="width:${pct(s, n)}%"></i></div><small>${s} daripada ${n} kuliah khatam</small></div>
    <div class="module open"><button class="module-head" type="button"><b>Senarai kuliah</b><small class="tnum">${s}/${n}</small>${CHEV}</button>
      <ul class="module-body senarai-subject" style="list-style:none;margin:0">${d.subject.map((x, i) => barisKuliah(x, i, aktifId, percuma(d.course))).join('')}</ul></div>
  </div>`;
}

// ---------- sijil: bila semua kuliah terbit dalam siri selesai ----------
const RALAT_SIJIL = { 'nama-tidak-sah': 'Nama mesti 3 hingga 80 aksara.', 'belum-khatam': 'Selesaikan semua kuliah dalam siri ini dahulu.', 'belum-log-masuk': 'Sila log masuk semula.' };
function kadSijil(d) {
  if (d.sijil) return `<div class="panel-card kad-sijil" style="margin-bottom:16px"><span class="badge free">KHATAM</span><h3 style="margin-top:8px">Tahniah, anda telah khatam siri ini</h3>
    <p>Sijil anda sudah dikeluarkan.</p><div class="baris-butang" style="justify-content:flex-start"><a class="btn primary" href="/sijil/${encodeURIComponent(d.sijil.kod)}" target="_blank" rel="noopener">Lihat sijil</a></div></div>`;
  return `<div class="panel-card kad-sijil" style="margin-bottom:16px" data-sijil-borang data-slug="${h(d.course.slug)}"><span class="badge free">KHATAM</span><h3 style="margin-top:8px">Tahniah, anda telah khatam siri ini</h3>
    <p>Tulis nama penuh seperti yang mahu dicetak pada sijil. Nama tidak boleh ditukar selepas sijil dikeluarkan.</p>
    <div class="kod-baris" style="margin-top:12px"><input type="text" id="namaSijil" maxlength="80" autocomplete="name" aria-label="Nama pada sijil" value="${h(saya?.pengguna.nama || '')}" style="text-transform:none;letter-spacing:0">
      <button type="button" class="btn primary" data-act="dapat-sijil">Dapatkan sijil</button></div><div class="qa-ralat" role="alert" hidden></div></div>`;
}

async function halamanCourse(slug) {
  const d = await dapat('/api/course/' + encodeURIComponent(slug));
  const n = d.subject.length, s = d.subject.filter((x) => x.selesai).length;
  const pertama = d.subject.find((x) => x.boleh_tonton && !x.selesai) || d.subject.find((x) => x.boleh_tonton);
  const berkunci = d.subject.some((x) => !x.boleh_tonton);
  akar.innerHTML = halamanApp('kuliah', `<div class="halaman">
    <div class="page-head">
      <nav class="crumb" style="margin-bottom:14px"><a href="/">Home</a><span>/</span><a href="#/dashboard">Kuliah saya</a><span>/</span><span style="color:var(--ink-2)">${h(d.course.tajuk)}</span></nav>
      <div class="page-head-top">
        <div><h1>${h(d.course.tajuk)}</h1>${d.course.guru ? `<p class="sub guru-siri">Bersama ${h(d.course.guru)}</p>` : ''}${d.course.huraian ? `<p class="sub">${h(d.course.huraian)}</p>` : ''}</div>
        ${d.log_masuk ? `<div class="head-stat"><b class="tnum">${pct(s, n)}%</b><span>${s} daripada ${n} selesai</span></div>` : ''}
      </div>
      <div class="pilltabs">
        <span class="badge ${percuma(d.course) ? 'free' : 'vip'}" style="height:36px;padding:0 14px;border-radius:999px">${percuma(d.course) ? 'SIRI PERCUMA' : 'SIRI ADVANCE'}</span>
        ${pertama ? `<button data-pergi="#/subject/${pertama.id}">${s ? 'Sambung tonton' : 'Mula tonton'}</button>` : ''}
      </div>
    </div>
    <div class="lesson-grid" style="margin-top:16px">
      <div class="lesson-main">${d.log_masuk && n && s === n ? kadSijil(d) : ''}${senaraiKuliah(d, null)}</div>
      ${berkunci && !saya?.langganan.akses ? `<aside class="lesson-side">${kadLanggan()}</aside>` : ''}
    </div>
  </div>`);
}

const IKON_PDF = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 14h6M9 17h4"/></svg>';
const saizTeks = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');

// Senarai nama hanya diberi pelayan kepada yang layak dan sudah log masuk; selain itu hanya bilangan.
// ---------- soal jawab ----------
const RALAT_SOALAN = {
  'soalan-terlalu-pendek': 'Soalan terlalu pendek. Tulis sekurang-kurangnya 5 aksara.',
  'soalan-terlalu-panjang': 'Soalan terlalu panjang. Maksimum 1000 aksara.',
  'belum-log-masuk': 'Sila log masuk untuk bertanya.',
  'tiada-akses': 'Soal jawab ini untuk pelanggan yang layak menonton kuliah ini.',
  'asal-tidak-dibenarkan': 'Permintaan ditolak. Muat semula halaman dan cuba lagi.',
};
const itemSoalan = (q) => `<article class="qa-item"><div class="qa-q"><div class="qa-kepala"><b>${h(q.nama)}</b><small>${tarikhMy(q.dicipta_pada)}</small></div><p>${h(q.teks)}</p></div>
  <div class="qa-a"><div class="qa-kepala"><span class="badge free">${h(q.penjawab || 'Guru')}</span><small>${tarikhMy(q.dijawab_pada)}</small></div><p>${h(q.jawapan)}</p></div></article>`;

// Tab soal jawab. Pelajar lain hanya nampak soalan yang sudah dijawab; penanya nampak soalannya sendiri yang menunggu jawapan.
function paparSoalan(d) {
  const sj = d.soalan, id = d.subject.id;
  if (!d.subject.boleh_tonton) return `<p class="kosong-nota">${sj.bil ? `${sj.bil} soalan telah dijawab pada kuliah ini. ` : ''}Soal jawab untuk pelanggan Advance.</p>`;
  const borang = d.log_masuk
    ? `<div class="qa-borang" data-soalan-borang data-id="${id}"><label for="teksSoalan">Tanya guru tentang kuliah ini</label>
        <textarea id="teksSoalan" maxlength="1000" rows="4" placeholder="Tulis soalan anda di sini..."></textarea>
        <div class="qa-bawah"><small id="kiraSoalan">0 / 1000</small><button type="button" class="btn primary sm" data-act="hantar-soalan">Hantar soalan</button></div>
        <p class="qa-nota">Soalan anda dipaparkan kepada pelajar lain selepas dijawab. Maksimum ${sj.had || 5} soalan sehari.</p><div class="qa-ralat" role="alert" hidden></div></div>`
    : '<p class="kosong-nota"><a href="#/masuk">Log masuk</a> untuk bertanya kepada guru.</p>';
  const menunggu = sj.menunggu.length ? `<h4 class="qa-tajuk">Soalan anda, menunggu jawapan</h4>${sj.menunggu.map((q) => `<div class="qa-menunggu"><p>${h(q.teks)}</p>
      <div class="qa-kepala"><small>${tarikhMy(q.dicipta_pada)} · Menunggu jawapan</small><button type="button" class="btn sm ghost" data-act="padam-soalan" data-id="${q.id}">Tarik balik</button></div></div>`).join('')}` : '';
  const awam = sj.awam.length ? `<h4 class="qa-tajuk">Soal jawab (${sj.awam.length})</h4>${sj.awam.map(itemSoalan).join('')}`
    : (sj.menunggu.length ? '' : '<p class="kosong-nota">Belum ada soal jawab untuk kuliah ini. Jadilah yang pertama bertanya.</p>');
  return borang + menunggu + awam;
}
const labelTabSoalan = (d) => `Soal jawab${d.soalan.bil ? ` (${d.soalan.bil})` : ''}`;

// Muat semula tab soal jawab sahaja (video tidak terganggu).
async function segarSoalan(id) {
  const d = await dapat('/api/subject/' + encodeURIComponent(id));
  const pane = akar.querySelector('[data-pane=soalan]');
  if (!pane) return;
  pane.innerHTML = paparSoalan(d);
  const tab = akar.querySelector('[data-tab=soalan]'); if (tab) tab.textContent = labelTabSoalan(d);
}

function paparNota(d, s) {
  if (d.nota.length) return `<div class="nota-senarai">${d.nota.map((n) => `<a class="nota-row" href="/api/nota/${n.id}" target="_blank" rel="noopener">
      <span class="nota-ikon">${IKON_PDF}</span><span class="nota-nama">${h(n.nama)}<small>${saizTeks(n.saiz)} · PDF</small></span><span class="nota-buka">Buka</span></a>`).join('')}</div>`;
  if (!d.log_masuk) return `<p class="kosong-nota">${d.bil_nota} nota PDF untuk kuliah ini. <a href="#/masuk">Log masuk</a> untuk muat turun.</p>`;
  return `<p class="kosong-nota">${d.bil_nota} nota PDF disediakan untuk kuliah ini. Nota ini untuk pelanggan Advance.</p>`;
}

async function halamanSubject(id) {
  const d = await dapat('/api/subject/' + encodeURIComponent(id));
  const siri = await dapat('/api/course/' + encodeURIComponent(d.course.slug));
  const s = d.subject;
  const n = siri.subject.length, khatam = siri.subject.filter((x) => x.selesai).length;
  const bebas = percuma(d.course) || s.pratonton;
  const pentas = s.boleh_tonton
    ? `<div class="player"><div class="stage"><div class="${ART(d.kedudukan - 1)} stage-art"></div><div class="stage-veil"></div><div id="pemain"></div></div></div>`
    : `<div class="player"><div class="stage"><div class="${ART(d.kedudukan - 1)} stage-art"></div><div class="stage-veil"></div>
        <div class="stage-kunci"><span>${KUNCI}</span></div>
        <div class="stage-caption"><small>${s.sebab === 'perlu-golongan' ? `Untuk ${LABEL_GOL[d.course.golongan] || 'golongan tertentu'}` : s.sebab === 'perlu-log-masuk' ? 'Untuk pelanggan Advance' : 'Pelanggan Advance'}</small><b>${h(s.tajuk)}</b></div></div></div>
       <div style="margin-top:16px">${s.sebab === 'perlu-golongan' ? kadGolongan(d.course.golongan) : s.sebab === 'perlu-log-masuk'
        ? '<div class="panel-card kad-langganan"><span class="badge vip">ADVANCE</span><h3 style="margin-top:8px">Video ini untuk pelanggan Advance</h3><p>Log masuk dahulu untuk melanggan atau menonton.</p><div class="baris-butang"><a class="btn primary" href="#/masuk">Log masuk</a></div></div>'
        : kadLanggan()}</div>`;
  akar.innerHTML = halamanApp('kuliah', `<div class="halaman">
    <div class="page-head">
      <nav class="crumb" style="margin-bottom:14px"><a href="/">Home</a><span>/</span><a href="#/dashboard">Kuliah saya</a><span>/</span><a href="#/course/${encodeURIComponent(d.course.slug)}">${h(d.course.tajuk)}</a></nav>
      <div class="page-head-top">
        <div><h1>Kuliah ${dua(d.kedudukan)} · ${h(s.tajuk)}</h1><p class="sub">${h(d.course.tajuk)}${d.course.guru ? ` · ${h(d.course.guru)}` : ''} · kuliah ${d.kedudukan} daripada ${d.jumlah}</p></div>
        ${d.log_masuk ? `<div class="head-stat"><b class="tnum">${pct(khatam, n)}%</b><span>siri selesai</span></div>` : ''}
      </div>
      <div class="pilltabs">
        <span class="badge ${bebas ? 'free' : 'vip'}" style="height:36px;padding:0 14px;border-radius:999px">${bebas ? 'KULIAH PERCUMA' : 'ADVANCE'}</span>
        ${s.boleh_tonton ? `<span id="kotak-selesai">${butangSelesai(s)}</span>` : ''}
      </div>
    </div>
    <div class="lesson-grid" style="margin-top:16px">
      <div class="lesson-main">
        ${pentas}
        <div class="panel" style="margin-top:16px">
          <div class="panel-head"><div class="panel-tabs" role="tablist" aria-label="Bahan kuliah">
            <button role="tab" aria-selected="true" data-act="tab" data-tab="huraian">Huraian kuliah</button>
            ${d.bil_nota ? `<button role="tab" aria-selected="false" data-act="tab" data-tab="nota">Nota PDF (${d.bil_nota})</button>` : ''}
            <button role="tab" aria-selected="false" data-act="tab" data-tab="soalan">${labelTabSoalan(d)}</button>
          </div></div>
          <div class="panel-body">
            <div class="notes" data-pane="huraian">${s.huraian ? `<p>${h(s.huraian)}</p>` : '<p class="kosong-nota">Tiada huraian untuk kuliah ini.</p>'}</div>
            ${d.bil_nota ? `<div class="notes" data-pane="nota" hidden>${paparNota(d, s)}</div>` : ''}
            <div class="notes" data-pane="soalan" hidden>${paparSoalan(d)}</div>
          </div>
        </div>
        <div class="navigasi">
          ${d.sebelum ? `<a class="btn outline" href="#/subject/${d.sebelum.id}">&larr; Sebelum</a>` : '<span></span>'}
          ${d.seterusnya ? `<a class="btn primary" href="#/subject/${d.seterusnya.id}">Seterusnya &rarr;</a>` : ''}
        </div>
      </div>
      <aside class="lesson-side">${senaraiKuliah(siri, s.id)}</aside>
    </div>
  </div>`);
  if (s.boleh_tonton && s.video_id) mainkan(s);
}

function butangSelesai(s) {
  if (s.selesai) return '<span class="badge free" style="height:36px;padding:0 14px;border-radius:999px">&check; Selesai</span>';
  if (!saya) return '<a class="btn ghost sm" href="#/masuk">Log masuk untuk menyimpan kemajuan</a>';
  return `<button data-act="selesai" data-id="${s.id}">Tandakan selesai</button>`;
}

async function tandaSelesai(id) {
  if (!saya) return;
  const r = await fetch(`/api/subject/${id}/selesai`, { method: 'POST' });
  const kotak = document.getElementById('kotak-selesai');
  if (r.ok && kotak) kotak.innerHTML = butangSelesai({ selesai: true });
}

// YouTube IFrame API dimuat sekali sahaja. Video tamat menanda kuliah selesai.
let apiYoutube;
function muatYoutube() {
  apiYoutube ??= new Promise((sedia) => {
    window.onYouTubeIframeAPIReady = () => sedia(window.YT);
    const sk = document.createElement('script');
    sk.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(sk);
  });
  return apiYoutube;
}

async function mainkan(s) {
  if (String(s.video_id).startsWith('gd:')) { // Google Drive (video atau audio): tiada isyarat tamat, pelajar tekan Tandakan selesai
    const el = document.getElementById('pemain'); if (!el) return;
    const f = document.createElement('iframe');
    f.src = `https://drive.google.com/file/d/${encodeURIComponent(s.video_id.slice(3))}/preview`;
    f.allow = 'autoplay; fullscreen'; f.allowFullscreen = true; f.title = 'Pemain Google Drive';
    el.replaceWith(f);
    return;
  }
  const YT = await muatYoutube();
  if (!document.getElementById('pemain')) return; // pengguna sudah beralih halaman
  pemain = new YT.Player('pemain', {
    videoId: s.video_id,
    host: 'https://www.youtube-nocookie.com',
    playerVars: { rel: 0, playsinline: 1, modestbranding: 1 },
    events: { onStateChange: (e) => { if (e.data === YT.PlayerState.ENDED) tandaSelesai(s.id); } },
  });
}

// ---------- akaun ----------

// ---------- golongan: pilih semasa mendaftar, naik taraf atau sambung dengan kod ----------
function kadGolongan(g) {
  const label = LABEL_GOL[g] || 'golongan tertentu';
  return `<div class="panel-card kad-langganan"><span class="badge vip">${h(label.toUpperCase())}</span><h3 style="margin-top:8px">Kuliah ini untuk ${h(label)}</h3>
    <p>${saya ? `Masukkan kod ${h(label.toLowerCase())} di halaman Akaun untuk membuka kandungan ini.` : `Log masuk, kemudian masukkan kod ${h(label.toLowerCase())} untuk membuka kandungan ini.`}</p>
    <div class="baris-butang"><a class="btn primary" href="${saya ? '#/akaun' : '#/masuk'}">${saya ? 'Masukkan kod' : 'Log masuk'}</a></div></div>`;
}

function barisGolongan() {
  const g = saya.golongan || {};
  if (['admin', 'guru'].includes(saya.pengguna.peranan)) return `<div class="row-item done"><div class="rt"><b>Golongan: semua kandungan</b><small>Akaun ${h(saya.pengguna.peranan)}</small></div></div>`;
  const status = g.tamatTempoh ? `Akses ${h(LABEL_GOL[g.asal] || '')} tamat pada ${h(tarikhMy(g.tamat + 'T00:00:00+08:00'))}, kini orang awam`
    : `Golongan: ${h(LABEL_GOL[g.golongan] || 'Orang awam')}${g.tamat ? ` hingga ${h(tarikhMy(g.tamat + 'T00:00:00+08:00'))}` : ''}`;
  const kursus = (saya.kursus || []).map((c) => `<a class="row-item ${c.tamatTempoh ? 'crit' : 'done'}" href="#/course/${encodeURIComponent(c.slug)}" style="color:inherit;text-decoration:none"><div class="rt"><b>${h(c.tajuk)}</b>
    <small>Course khas${c.tamat ? (c.tamatTempoh ? `, akses tamat ${h(tarikhMy(c.tamat + 'T00:00:00+08:00'))}` : ` hingga ${h(tarikhMy(c.tamat + 'T00:00:00+08:00'))}`) : ', akses kekal'}</small></div></a>`).join('');
  return `<div class="row-item ${g.tamatTempoh ? 'crit' : 'info'}"><div class="rt"><b>${status}</b><small>Ada kod pelajar, ahli organisasi atau kod course? Masukkan di bawah.</small></div></div>${kursus}
    <div class="kod-baris" data-kod-borang><input type="text" id="kodAkaun" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Contoh: ABCD-EFGH" aria-label="Kod">
      <button type="button" class="btn outline" data-act="tebus-kod">Guna kod</button></div><div class="qa-ralat" role="alert" hidden></div>`;
}

function halamanGolongan() {
  if (!saya) { location.hash = '#/masuk'; return; }
  const pilihan = [
    ['awam', 'Orang awam', 'Kandungan umum. Ada kod course? Masukkan di halaman Akaun selepas ini.'],
    ['pelajar', 'Pelajar', 'Kandungan untuk pelajar. Masukkan kod daripada institusi atau pensyarah anda.'],
    ['ahli', 'Ahli organisasi', 'Semua kandungan. Masukkan kod ahli daripada organisasi anda.'],
  ];
  akar.innerHTML = halamanApp('', `<div class="halaman">
    <div class="page-head"><h1>Anda siapa?</h1><p class="sub">Pilih golongan anda untuk menentukan kandungan yang dipaparkan. Kandungan berbayar masih memerlukan langganan.</p></div>
    <div class="panel-card pilih-golongan" style="margin-top:16px" data-kod-borang>
      <div class="pg-senarai" role="radiogroup" aria-label="Golongan">${pilihan.map(([n, t, d], i) => `<label class="pg-pilihan"><input type="radio" name="golongan" value="${n}" ${i === 0 ? 'checked' : ''}>
        <span class="pg-isi"><b>${t}</b><small>${d}</small></span></label>`).join('')}</div>
      <div class="pg-kod" hidden><label for="kodDaftar">Kod</label><input type="text" id="kodDaftar" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Contoh: ABCD-EFGH"></div>
      <div class="qa-ralat" role="alert" hidden></div>
      <div class="baris-butang" style="justify-content:flex-start;margin-top:18px"><button type="button" class="btn primary" data-act="simpan-golongan">Teruskan</button></div>
    </div></div>`);
  akar.querySelectorAll('input[name=golongan]').forEach((r) => r.addEventListener('change', () => {
    const perlu = akar.querySelector('input[name=golongan]:checked').value !== 'awam';
    akar.querySelector('.pg-kod').hidden = !perlu;
    if (perlu) akar.querySelector('#kodDaftar').focus();
  }));
}

async function hantarGolongan(badan, kotak) {
  const ralat = kotak.querySelector('.qa-ralat'); ralat.hidden = true;
  const r = await fetch('/api/golongan', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(badan) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { ralat.textContent = RALAT_KOD[j.ralat] || 'Tidak berjaya. Cuba lagi.'; ralat.hidden = false; return false; }
  await muatSaya();
  return true;
}

function halamanAkaun() {
  if (!saya) { location.hash = '#/masuk'; return; }
  const l = saya.langganan;
  const notis = l.notis ? (() => { const [teks, kelas, label] = NOTIS[l.notis](Math.max(0, l.bakiHari)); return `<div class="row-item ${kelas}" style="margin-top:14px"><div class="rt"><b>${teks}</b><small><em class="${kelas}">${label}</em></small></div></div>`; })() : '';
  akar.innerHTML = halamanApp('', `<div class="halaman">
    <div class="page-head"><nav class="crumb" style="margin-bottom:14px"><a href="/">Home</a><span>/</span><span style="color:var(--ink-2)">Akaun</span></nav><h1>Akaun</h1></div>
    <div class="lesson-grid" style="margin-top:16px">
      <div class="lesson-main"><div class="panel-card">
        <div class="panel-title"><h3>Maklumat akaun</h3></div>
        <div class="mycourse" style="border:0"><span class="avatar lg" style="background:var(--accent)">${inisial(saya.pengguna)}</span><div class="mc"><b>${h(saya.pengguna.nama || '')}</b><small>${h(saya.pengguna.emel)}</small></div></div>
        <div class="row-list" style="margin-top:14px">${barisGolongan()}
          <div class="row-item ${l.akses ? 'done' : 'info'}"><div class="rt"><b>Pelanggan Advance: ${STATUS_LANGGANAN[l.status]}${l.tarikh_tamat ? ` hingga ${h(l.tarikh_tamat)}` : ''}</b><small>Keahlian ${l.akses ? 'Advance' : 'percuma'}</small></div></div>
        </div>
        ${notis}
        <div id="sijilSaya"></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px"><button class="btn outline" data-act="pasang" data-pasang hidden>Pasang app di telefon</button>${['admin', 'guru'].includes(saya.pengguna.peranan) ? `<a class="btn outline" href="/panel/">Panel ${saya.pengguna.peranan}</a>` : ''}<button class="btn outline" data-act="keluar">Log keluar</button><button class="btn outline" data-act="keluar-semua">Log keluar semua peranti</button></div>
      </div></div>
      <aside class="lesson-side">${l.akses && !l.notis ? '' : kadLanggan()}</aside>
    </div></div>`);
  fetch('/api/sijil').then((r) => (r.ok ? r.json() : [])).then((senarai) => {
    const kotak = document.getElementById('sijilSaya');
    if (!kotak || !senarai.length) return;
    kotak.innerHTML = `<h3 style="margin:22px 0 10px">Sijil saya</h3><div class="row-list">${senarai.map((s) => `<a class="row-item done" href="/sijil/${encodeURIComponent(s.kod)}" target="_blank" rel="noopener" style="color:inherit;text-decoration:none">
      <div class="rt"><b>${h(s.tajuk_course)}</b><small>Dikeluarkan ${h(tarikhMy(s.dikeluarkan_pada))}</small></div><span class="btn sm outline">Lihat</span></a>`).join('')}</div>`;
  }).catch(() => {});
}

// ---------- tindakan ----------

const TINDAKAN = {
  selesai: (el) => tandaSelesai(el.dataset.id),
  async semak() { await muatSaya(); laluan(); },
  async keluar() { await fetch('/auth/keluar', { method: 'POST' }); saya = null; location.hash = '#/'; laluan(); },
  async 'keluar-semua'() {
    if (!confirm('Log keluar dari semua peranti, termasuk telefon dan komputer lain? Anda perlu log masuk semula.')) return;
    await fetch('/auth/keluar-semua', { method: 'POST' }); saya = null; location.hash = '#/'; laluan();
  },
  tab(el) {
    const panel = el.closest('.panel');
    panel.querySelectorAll('[role=tab]').forEach((t) => t.setAttribute('aria-selected', String(t === el)));
    panel.querySelectorAll('[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== el.dataset.tab; });
  },
  async 'simpan-golongan'(el) {
    const kotak = el.closest('[data-kod-borang]'), g = kotak.querySelector('input[name=golongan]:checked').value;
    const ok = await hantarGolongan(g === 'awam' ? { pilihan: 'awam' } : { kod: kotak.querySelector('#kodDaftar').value }, kotak);
    if (!ok) return;
    let ke = '#/'; try { ke = sessionStorage.getItem('kh-kembali') || '#/'; } catch { /* storan disekat */ }
    location.hash = ke; if (location.hash === ke) laluan();
  },
  async 'dapat-sijil'(el) {
    const kotak = el.closest('[data-sijil-borang]'), ralat = kotak.querySelector('.qa-ralat'); ralat.hidden = true;
    const r = await fetch(`/api/course/${encodeURIComponent(kotak.dataset.slug)}/sijil`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nama: kotak.querySelector('#namaSijil').value }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { ralat.textContent = RALAT_SIJIL[j.ralat] || 'Tidak berjaya. Cuba lagi.'; ralat.hidden = false; return; }
    laluan();
  },
  async 'tebus-kod'(el) {
    const kotak = el.closest('.panel-card') || document;
    if (await hantarGolongan({ kod: kotak.querySelector('#kodAkaun').value }, kotak)) halamanAkaun();
  },
  async 'hantar-soalan'(el) {
    const kotak = el.closest('[data-soalan-borang]'), ralat = kotak.querySelector('.qa-ralat'), teks = kotak.querySelector('textarea').value;
    ralat.hidden = true;
    const r = await fetch(`/api/subject/${kotak.dataset.id}/soalan`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ teks }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { ralat.textContent = j.ralat === 'had-harian' ? `Anda sudah menghantar ${j.had || 5} soalan hari ini. Cuba lagi esok.` : (RALAT_SOALAN[j.ralat] || 'Soalan tidak dapat dihantar. Cuba lagi.'); ralat.hidden = false; return; }
    await segarSoalan(kotak.dataset.id);
    akar.querySelector('.qa-menunggu')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  },
  async 'padam-soalan'(el) {
    if (!confirm('Tarik balik soalan ini?')) return;
    const r = await fetch(`/api/soalan/${el.dataset.id}`, { method: 'DELETE' });
    if (r.ok || r.status === 404 || r.status === 409) await segarSoalan(location.hash.split('/')[2]);
  },
  pasang() { return pasangApp(); },
  paparan(el) {
    tapisLms.paparan = el.dataset.nilai;
    akar.querySelectorAll('.togol button').forEach((b) => b.setAttribute('aria-pressed', String(b === el)));
    binaSenaraiLms();
  },
  'terap-tapis'() {
    for (const k of ['guru', 'harga']) tapisLms[k] = new Set([...akar.querySelectorAll(`.penapis input[data-tapis=${k}]:checked`)].map((i) => i.value));
    binaSenaraiLms();
  },
  'reset-tapis'() {
    tapisLms.guru.clear(); tapisLms.harga.clear(); tapisLms.cari = '';
    akar.querySelectorAll('.penapis input').forEach((i) => { i.checked = false; });
    const c = document.getElementById('cariLms'); if (c) c.value = '';
    binaSenaraiLms();
  },
  'tab-dash'(el) {
    akar.querySelectorAll('.tab-dash button').forEach((b) => b.setAttribute('aria-selected', String(b === el)));
    let ada = 0;
    akar.querySelectorAll('#senaraiSaya .baris-saya').forEach((b) => { const tunjuk = el.dataset.tab === 'semua' || b.dataset.status === el.dataset.tab; b.hidden = !tunjuk; if (tunjuk) ada++; });
    document.getElementById('kosongSaya').hidden = ada > 0;
  },
};

document.addEventListener('input', (e) => {
  if (e.target.id === 'cariLms') { tapisLms.cari = e.target.value; binaSenaraiLms(); return; }
  if (e.target.id !== 'teksSoalan') return;
  const k = document.getElementById('kiraSoalan'); if (k) k.textContent = `${e.target.value.length} / 1000`;
});

document.addEventListener('change', (e) => { if (e.target.id === 'susunLms') { tapisLms.susun = e.target.value; binaSenaraiLms(); } });

document.addEventListener('click', async (e) => {
  const pergi = e.target.closest('[data-pergi]');
  if (pergi) {
    e.preventDefault();
    const ke = pergi.dataset.pergi;
    if (ke.startsWith('#')) location.hash = ke; else location.href = ke;
    return;
  }
  const el = e.target.closest('[data-act]');
  if (!el || !TINDAKAN[el.dataset.act]) return;
  e.preventDefault();
  el.disabled = true;
  try { await TINDAKAN[el.dataset.act](el); } finally { el.disabled = false; }
});

// ---------- laluan ----------

async function laluan() {
  if (pemain) { try { pemain.destroy(); } catch { /* sudah dibuang */ } pemain = null; }
  const [nama, nilai] = (location.hash || '#/').slice(2).split('/');
  if (nama !== 'masuk' && nama !== 'akaun' && nama !== 'golongan') { try { sessionStorage.setItem('kh-kembali', location.hash || '#/'); } catch { /* storan disekat */ } }
  // Pengguna baharu mesti memilih golongan (awam, atau pelajar / ahli organisasi dengan kod) sebelum meneruskan.
  if (saya?.golongan?.perluPilih && nama !== 'golongan' && nama !== 'masuk') { location.hash = '#/golongan'; return; }
  try {
    if (!nama) await halamanKuliah();
    else if (nama === 'program' && nilai) await halamanKuliah(decodeURIComponent(nilai));
    else if (nama === 'dashboard') await dashboard(nilai === 'sijil' ? 'sijil' : 'saya');
    else if (nama === 'kuliah') { location.hash = '#/dashboard'; return; }
    else if (nama === 'course' && nilai) await halamanCourse(decodeURIComponent(nilai));
    else if (nama === 'subject' && nilai) await halamanSubject(nilai);
    else if (nama === 'masuk') halamanMasuk();
    else if (nama === 'akaun') halamanAkaun();
    else if (nama === 'golongan') halamanGolongan();
    else { location.hash = '#/'; return; }
  } catch (e) {
    akar.innerHTML = ralatHalaman(e);
  }
  window.KH_rangka?.tetapLogMasuk(!!saya);
  tandaNav();
  window.scrollTo(0, 0);
  window.KH_gerak?.pasang(akar);
  paparPasang();
}

// Warna tema daripada Tetapan laman; disimpan supaya muatan seterusnya terus berwarna betul.
const BRAND_WARNA = { kuning: '#F0C60E', biru: '#1D4ED8', ungu: '#6D28D9', marun: '#8B1E3F', arang: '#1F2937', zaitun: '#556B2F' };
function pasangWarna(w) {
  const warna = BRAND_WARNA[w] ? w : 'kuning';
  if (warna === 'kuning') document.documentElement.removeAttribute('data-warna'); else document.documentElement.setAttribute('data-warna', warna);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', BRAND_WARNA[warna]);
  try { localStorage.setItem('kh-warna', warna); } catch { /* storan disekat */ }
}

async function muatSaya() {
  const r = await fetch('/api/saya');
  saya = r.ok ? await r.json() : null;
}

async function mula() {
  try { const k = await dapat('/api/konfig'); konfig = { ...konfig, ...k, laman: { ...konfig.laman, ...(k.laman || {}) } }; } catch { /* guna lalai */ }
  document.title = konfig.laman.nama;
  pasangWarna(konfig.laman.warna);
  await Promise.all([muatSaya(), muatRangka()]);
  window.addEventListener('hashchange', laluan);
  await laluan();
  // PWA: daftar service worker (tidak menyekat paparan; gagal secara senyap jika tidak disokong).
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
}

mula();
