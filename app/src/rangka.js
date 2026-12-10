// Rangka laman: bar atas, footer, butang WhatsApp dan dokumen penuh. Satu sumber untuk semua halaman:
//   - halaman pelayan (Home, Tentang Kami, Artikel, Aktiviti) memanggil halamanPenuh()
//   - LMS (SPA di /lms/) mengambil bar atas dan footer yang sama daripada GET /api/rangka supaya rupa tidak terpisah
// Kelakuan (menu telefon, Dashboard dan Log keluar bila sudah log masuk) ada dalam public/rangka.js.

import { h } from './lib/artikel.js';
import { WARNA, pautanWa, paparTelefon, nomborWa } from './lib/tetapan.js';

export const NAV = [
  ['home', '/', 'Home'],
  ['lms', '/lms/', 'Kuliah Haraki LMS'],
  ['tentang', '/tentang-kami', 'Tentang Kami'],
  ['artikel', '/artikel', 'Artikel'],
  ['aktiviti', '/aktiviti', 'Aktiviti'],
];
export const KUNCI_NAV = new Set([...NAV.map((n) => n[0]), 'dashboard', '']);

const TANDA = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5.2" y="5.2" width="13.6" height="13.6" rx="1.6" stroke="currentColor" stroke-width="1.8"/><rect x="5.2" y="5.2" width="13.6" height="13.6" rx="1.6" stroke="currentColor" stroke-width="1.8" transform="rotate(45 12 12)"/></svg>';
const IKON_MENU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
const IKON_WA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.04 2A9.9 9.9 0 0 0 3.6 17.1L2 22l5-1.6A9.9 9.9 0 1 0 12.04 2zm0 1.8a8.1 8.1 0 1 1-4.3 15l-.3-.2-3 .9 1-2.9-.2-.3a8.1 8.1 0 0 1 6.8-12.5zM8.6 7.4c-.2 0-.5.1-.7.3-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3 2.4 1 2.9.8 3.4.7.5-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3l-1.9-.9c-.3-.1-.5-.1-.7.1l-.9 1.1c-.2.2-.3.2-.6.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.6-1.2.1-.2 0-.4 0-.5l-.8-2c-.2-.5-.4-.4-.6-.4z"/></svg>';

export const kepalaHtml = (laman, aktif = '') => `<header class="kepala"><div class="bekas kepala-dalam">
  <a class="logo" href="/"><span class="tanda">${laman.logo ? `<img src="${h(laman.logo)}" alt="">` : TANDA}</span><span>${h(laman.nama)}</span></a>
  <button class="menu-butang" id="menu-butang" type="button" aria-label="Menu" aria-expanded="false" aria-controls="menu-nav">${IKON_MENU}</button>
  <nav class="menu" id="menu-nav" aria-label="Menu utama">
    ${NAV.map(([k, href, label]) => {
    const pautan = `<a href="${href}"${aktif === k ? ' class="aktif" aria-current="page"' : ''}>${label}</a>`;
    // Sub tab LMS (program): dropdown di desktop (hover atau fokus papan kekunci), senarai berinden dalam menu telefon.
    if (k === 'lms' && laman.program?.length) return `<div class="nav-sub">${pautan}<div class="sub-menu">${laman.program.map((p) => `<a href="/lms/#/program/${encodeURIComponent(p.slug)}">${h(p.tajuk)}</a>`).join('')}</div></div>`;
    // Artikel dan Aktiviti: dropdown tahun; di desktop setiap tahun membuka senarai bulan di sisi (telefon: tahun sahaja).
    const ark = (k === 'artikel' || k === 'aktiviti') && laman.arkib?.[k];
    if (!ark?.length) return pautan;
    const unit = k === 'artikel' ? 'artikel' : 'aktiviti';
    return `<div class="nav-sub">${pautan}<div class="sub-menu sub-arkib">${ark.slice(0, 8).map((t) => `<div class="sub-tahun"><a href="${href}?tahun=${t.tahun}">${t.tahun}<small>${t.bil}</small></a><div class="sub-bulan">${t.bulan.map((b) => `<a href="${href}?tahun=${t.tahun}&amp;bulan=${b.bulan}">${b.nama}<small>${b.bil} ${unit}</small></a>`).join('')}</div></div>`).join('')}</div></div>`;
  }).join('\n    ')}
    <a class="vis-masuk${aktif === 'dashboard' ? ' aktif' : ''}" href="/lms/#/dashboard">Dashboard</a>
    <button class="vis-masuk" id="keluar" type="button">Log keluar</button>
    <a class="vis-pelawat" href="/lms/#/masuk">Log masuk</a>
  </nav></div></header>`;

const SOSIAL = [['facebook_url', 'Facebook', 'f'], ['tiktok_url', 'TikTok', 'T'], ['telegram_url', 'Telegram', 'Tg'], ['youtube_url', 'YouTube', 'Yt']];

export function kakiHtml(laman) {
  const tel = paparTelefon(laman.wa_nombor);
  const sosial = SOSIAL.filter(([k]) => laman[k]).map(([k, nama, t]) => `<a href="${h(laman[k])}" target="_blank" rel="noopener" aria-label="${nama}">${t}</a>`).join('');
  return `<footer class="kaki"><div class="bekas kaki-grid">
  <div><p class="nama-kaki">${h(laman.nama)}</p>
    ${laman.footer_teks ? `<p>${h(laman.footer_teks)}</p>` : ''}
    ${laman.alamat ? `<p>${h(laman.alamat)}</p>` : ''}
    ${laman.emel_hubungan ? `<p><a href="mailto:${h(laman.emel_hubungan)}">${h(laman.emel_hubungan)}</a></p>` : ''}
    ${tel ? `<p><a href="${h(pautanWa(laman.wa_nombor))}" target="_blank" rel="noopener">${h(tel)}</a></p>` : ''}</div>
  <div><h4>Kuliah</h4><ul><li><a href="/lms/">Kuliah Haraki LMS</a></li><li><a href="/lms/#/dashboard">Dashboard</a></li></ul></div>
  <div><h4>Laman</h4><ul><li><a href="/tentang-kami">Tentang Kami</a></li><li><a href="/artikel">Artikel</a></li><li><a href="/aktiviti">Aktiviti</a></li></ul></div>
  <div>${sosial ? `<h4>Ikuti Kami</h4><div class="sosial">${sosial}</div>` : ''}</div>
</div><div class="hakcipta">Copyright ${new Date().getFullYear()} ${h(laman.nama)}</div></footer>`;
}

// Garis menegak halus di latar putih dengan titisan kuning yang bergerak (gerakan dimatikan jika pengguna memilih kurang gerakan).
export const GARIS_LATAR = '<div class="garis-latar" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>';

export const waHtml = (laman) => (nomborWa(laman.wa_nombor)
  ? `<a class="wa" href="${h(pautanWa(laman.wa_nombor))}" target="_blank" rel="noopener" aria-label="Hubungi melalui WhatsApp">${IKON_WA}</a>` : '');

// Dokumen penuh untuk halaman pelayan.
//   band: tajuk pada jalur gelap; crumb: [[label, href?], ...]; badan: HTML kandungan (di dalam .kandungan kecuali mentah)
export function halamanPenuh({ laman, tapak, tajuk, deskripsi, kanonik, noindex = false, jsonld, jenisOg = 'website', gambar = null, aktif = '', band = '', crumb = [], badan, mentah = false }) {
  const warna = WARNA[laman.warna] ? laman.warna : 'kuning';
  const gambarOg = tapak + (gambar || (laman.logo ? '/api/logo' : '/ikon/ikon-512.png'));
  return `<!doctype html>
<html lang="ms"${warna !== 'kuning' ? ` data-warna="${warna}"` : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${h(tajuk)}</title>
<meta name="description" content="${h(deskripsi)}">
${noindex ? '<meta name="robots" content="noindex, nofollow">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
<link rel="canonical" href="${h(kanonik)}">
<meta property="og:type" content="${jenisOg}">
<meta property="og:site_name" content="${h(laman.nama)}">
<meta property="og:title" content="${h(tajuk)}">
<meta property="og:description" content="${h(deskripsi)}">
<meta property="og:url" content="${h(kanonik)}">
<meta property="og:image" content="${h(gambarOg)}">
<meta name="twitter:card" content="${gambar ? 'summary_large_image' : 'summary'}">
<meta name="theme-color" content="${WARNA[warna].brand}">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="${h(laman.nama)}">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/ikon/ikon-192.png" type="image/png">
<link rel="apple-touch-icon" href="/ikon/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700;900&family=Roboto+Slab:wght@500;700;800&display=swap">
<link rel="stylesheet" href="/situs.css?v=26">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body class="situs">
${GARIS_LATAR}
${kepalaHtml(laman, aktif)}
<main>
${band ? `<div class="jalur"><div class="bekas"><h1>${h(band)}</h1></div></div>
<nav class="crumb-s" aria-label="Breadcrumb"><div class="bekas">${crumb.map(([l, href]) => (href ? `<a href="${h(href)}">${h(l)}</a><i>&rsaquo;</i>` : `<span>${h(l)}</span>`)).join('')}</div></nav>` : ''}
${mentah ? badan : `<div class="kandungan"><div class="bekas">${badan}</div></div>`}
</main>
${kakiHtml(laman)}
${waHtml(laman)}
<script src="/rangka.js?v=26" defer></script>
<script src="/gerak.js?v=26" defer></script>
</body>
</html>`;
}
