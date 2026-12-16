// Halaman laman web yang dihasilkan di pelayan (HTML penuh, boleh diindeks enjin carian):
//   /  /tentang-kami  /artikel  /artikel/<slug>  /aktiviti  /aktiviti/<slug>  /sitemap.xml  /robots.txt
// LMS ialah aplikasi berasingan di /lms/. Canonical dan sitemap guna SITE_URL; jika hos permintaan bukan hos SITE_URL
// (contoh workers.dev), halaman ditanda noindex supaya enjin carian tidak mengindeks salinan di alamat lain.

import { bacaKuki, hashToken } from './lib/sesi.js';
import { perananPenuh, senaraiAdmin } from './lib/peranan.js';
import { gabungTetapan, urlLogo, LALAI, gambarHero, videoHero } from './lib/tetapan.js';
import { thumbAwam, urlThumb } from './lib/pelajar.js';
import { hariIni } from './lib/langganan.js';
import { h, paparMarkdown, tarikhMy, arkib, tahunBulanMy, NAMA_BULAN } from './lib/artikel.js';
import { halamanPenuh } from './rangka.js';

const HTML = { 'content-type': 'text/html; charset=utf-8' };
const MAKS_SENARAI = 100;

const keluarHtml = (isi, status = 200, kepala = {}) => new Response(isi, { status, headers: { ...HTML, 'x-content-type-options': 'nosniff', ...kepala } });
const teksBiasa = (isi, jenis) => new Response(isi, { headers: { 'content-type': jenis + '; charset=utf-8', 'cache-control': 'public, max-age=900' } });

// Program (sub tab LMS) dimuat bersama tetapan supaya bar atas setiap halaman boleh memaparkan dropdown.
export async function muatLaman(repo) {
  let program = [];
  try { program = (await repo.senaraiProgram()).map(({ id, slug, tajuk, huraian }) => ({ id, slug, tajuk, huraian: huraian ?? null })); } catch { /* sebelum migrasi 0012 */ }
  // Arkib tahun dan bulan untuk dropdown Artikel dan Aktiviti (tanpa senarai tajuk supaya ringan).
  const [art, akt] = await Promise.all(['artikel', 'aktiviti'].map((jenis) => repo.senaraiArtikel({ jenis }).catch(() => [])));
  const ringkas = (s) => arkib(s).map(({ tahun, bil, bulan }) => ({ tahun, bil, bulan: bulan.map(({ bulan: b, nama, bil: n }) => ({ bulan: b, nama, bil: n })) }));
  const tambahan = { program, arkib: { artikel: ringkas(art), aktiviti: ringkas(akt) } };
  try { const g = gabungTetapan(await repo.semuaTetapan()); return { ...g.nilai, logo: urlLogo(g), ...tambahan }; } catch { return { ...LALAI, logo: null, ...tambahan }; }
}

const JENIS = {
  artikel: { awalan: '/artikel', label: 'Artikel', tajukSenarai: (l) => `Artikel · ${l.nama}`, deskripsi: (l) => `Artikel dan panduan ilmu daripada ${l.nama}.`, kosong: 'Belum ada artikel diterbitkan.', minit: true },
  aktiviti: { awalan: '/aktiviti', label: 'Aktiviti', tajukSenarai: (l) => `Aktiviti · ${l.nama}`, deskripsi: (l) => `Aktiviti dan program terkini daripada ${l.nama}.`, kosong: 'Belum ada aktiviti diterbitkan.', minit: false },
};
const jenisDari = (a) => a?.jenis || 'artikel'; // sebelum migrasi 0011 tiada lajur jenis

// Kata dalam *bintang* pada tajuk Home diserlahkan dengan latar warna tema.
const tajukSorot = (t) => h(t).replace(/\*([^*]+)\*/g, '<mark>$1</mark>');
const minitBaca = (a) => Math.max(1, Math.round((a.bil_perkataan || 0) / 200));

function kadArtikel(jenis, a, i) {
  const j = JENIS[jenis];
  const gambar = `<span>${h(a.tajuk)}</span>${a.gambar ? `<img src="${h(a.gambar)}" alt="${h(a.gambar_alt || a.tajuk)}" loading="lazy">` : ''}`;
  return `<a class="kad-s" href="${j.awalan}/${h(a.slug)}"><div class="gambar-kad g${(i % 6) + 1}">${gambar}</div>
    <div class="isi-kad"><h3>${h(a.tajuk)}</h3><div class="meta-s"><span>${tarikhMy(a.diterbit_pada)}</span>${j.minit ? `<span>${minitBaca(a)} minit bacaan</span>` : ''}</div>${a.ringkasan ? `<p>${h(a.ringkasan)}</p>` : ''}</div></a>`;
}

const tidakJumpa = (laman, tapak, mesej = 'Halaman ini tidak wujud atau belum diterbitkan.') => keluarHtml(halamanPenuh({
  laman, tapak, tajuk: 'Tidak dijumpai · ' + laman.nama, deskripsi: 'Halaman tidak dijumpai.', kanonik: tapak + '/', noindex: true, band: 'Tidak dijumpai', crumb: [['Home', '/'], ['Tidak dijumpai']],
  badan: `<div class="sempit"><p>${h(mesej)}</p><p><a class="btn-s" href="/">Ke laman utama</a></p></div>`,
}), 404, { 'cache-control': 'no-store' });

async function adminSemasa(req, env, repo, now) {
  const token = bacaKuki(req);
  const pengguna = token ? await repo.penggunaDariSesi(await hashToken(token), new Date(now).toISOString()) : null;
  return !!pengguna && (await perananPenuh(env, repo, pengguna)) === 'admin';
}

async function petaGuru(repo) { try { return new Map((await repo.senaraiGuru()).map((g) => [g.emel, g.nama])); } catch { return new Map(); } }

// ---------- Home ----------
const IKON_KIRI = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M10 3 5 8l5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const IKON_KANAN = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m6 3 5 5-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const IKON_MAIN = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor"/></svg>';
const hantu = (teks) => `<span class="hantu" aria-hidden="true">${h(teks)}</span>`;

// Kad kuliah: thumbnail YouTube jika ada kuliah yang boleh ditonton umum; jika gambar gagal dimuat, tajuk di atas latar gelap kekal.
export const kadKursus = (c, i, namaGuru) => `<a class="kad-s" href="/lms/#/course/${encodeURIComponent(c.slug)}"><div class="gambar-kad g${(i % 6) + 1}"><span>${h(c.tajuk)}</span>
    ${c.thumb ? `<img src="${h(c.thumb)}" alt="" loading="lazy" onerror="this.remove()"><i class="main-kad">${IKON_MAIN}</i>` : ''}<b class="label-kad ${c.akses === 'percuma' ? 'free' : 'advance'}">${c.akses === 'percuma' ? 'Free' : 'Advance'}</b></div>
    <div class="isi-kad"><h3>${h(c.tajuk)}</h3><div class="meta-s">${namaGuru ? `<span>${h(namaGuru)}</span>` : ''}<span>${c.bil_subject_terbit} kuliah</span></div></div></a>`;

// Slaid carousel: setiap gambar Home membawa mesej utama; aktiviti bergambar terbaharu menjadi slaid tambahan.
function slaidHero(laman, aktiviti) {
  const utama = { kicker: `Selamat datang ke ${laman.nama}`, tajuk: tajukSorot(laman.hero_tajuk), teks: laman.hero_teks,
    butang: [['Mula Belajar', '/lms/#/masuk', ''], ['Lihat Kuliah', '/lms/', ' garis']] };
  const gambar = videoHero(laman) ? [] : gambarHero(laman); // video latar menggantikan gambar carousel utama
  const slaid = gambar.length ? gambar.map((g) => ({ ...utama, gambar: g, alt: laman.nama })) : [{ ...utama, gambar: null }];
  if (laman.hero_aktiviti !== 'tidak') {
    for (const a of aktiviti.filter((x) => x.gambar).slice(0, 4)) {
      slaid.push({ kicker: 'Aktiviti', tajuk: h(a.tajuk), teks: a.ringkasan, gambar: a.gambar, alt: a.gambar_alt || a.tajuk, butang: [['Lihat aktiviti', `/aktiviti/${a.slug}`, '']] });
    }
  }
  return slaid;
}

function heroHtml(slaid, laman = {}) {
  const n = slaid.length;
  const video = videoHero(laman), fx = laman.hero_fx !== 'tidak';
  return `<section class="hero-k${video ? ' ada-video' : ''}${fx ? ' ada-fx' : ''}"${n > 1 ? ' data-karusel aria-roledescription="carousel"' : ''} aria-label="Sorotan" tabindex="-1">
    ${slaid.map((s, i) => `<div class="hk-slaid${i === 0 ? ' aktif' : ''}" role="group" aria-roledescription="slide" aria-label="${i + 1} daripada ${n}">
      ${s.gambar ? `<img class="hk-gambar" src="${h(s.gambar)}" alt="${h(s.alt)}"${i === 0 ? ' fetchpriority="high"' : ' loading="lazy"'}>` : '<div class="hk-gambar hk-kosong"></div>'}
      <div class="hk-isi"><div class="bekas"><p class="hk-kicker">${h(s.kicker)}</p>
        ${i === 0 ? `<h1 class="hk-tajuk">${s.tajuk}</h1>` : `<h2 class="hk-tajuk">${s.tajuk}</h2>`}
        ${s.teks ? `<p class="hk-teks">${h(s.teks)}</p>` : ''}
        <div class="aksi">${s.butang.map(([l, href, k]) => `<a class="btn-s${k}" href="${h(href)}">${l}</a>`).join('')}</div></div></div></div>`).join('')}
    ${video ? `<video class="hk-video" src="${h(video)}" autoplay muted loop playsinline preload="metadata" aria-hidden="true" tabindex="-1"></video>` : ''}
    <div class="hk-grid" aria-hidden="true"></div>
    ${fx ? '<canvas class="hk-fx" data-hk-fx aria-hidden="true"></canvas>' : ''}
    ${n > 1 ? `<button class="hk-anak kiri" type="button" aria-label="Slaid sebelum">${IKON_KIRI}</button><button class="hk-anak kanan" type="button" aria-label="Slaid seterusnya">${IKON_KANAN}</button>
    <div class="hk-titik">${slaid.map((_, i) => `<button type="button" aria-label="Slaid ${i + 1}" aria-current="${i === 0}"></button>`).join('')}</div><div class="hk-masa" aria-hidden="true"></div>` : ''}
  </section>`;
}

async function halamanHome({ env, repo, laman, tapak, boleh, now }) {
  const kursus = (await repo.senaraiCourse().catch(() => [])).filter((c) => c.bil_subject_terbit > 0 && (c.golongan || 'awam') === 'awam');
  const baharu = [...kursus].sort((a, b) => b.id - a.id).slice(0, 3);
  const hari = hariIni(now);
  await Promise.all(baharu.map(async (c) => { c.thumb = urlThumb(thumbAwam(c, await repo.senaraiSubject(c.id).catch(() => []), hari)); }));
  const guru = await petaGuru(repo);
  const bilKuliah = kursus.reduce((j, c) => j + c.bil_subject_terbit, 0);
  const peserta = laman.papar_peserta === 'tidak' ? 0 : await repo.bilPeserta(senaraiAdmin(env)).catch(() => 0);
  const artikel = (await repo.senaraiArtikel().catch(() => [])).slice(0, 3);
  const aktiviti = await repo.senaraiArtikel({ jenis: 'aktiviti' }).catch(() => []);
  const stat = [[kursus.length, 'Siri Kuliah', '/lms/'], [bilKuliah, 'Kuliah Video', '/lms/'], ...(peserta > 0 ? [[peserta.toLocaleString('en-US'), 'Peserta Berdaftar', '/lms/#/masuk']] : [['Free', 'Daftar Percuma', '/lms/#/masuk']])];
  const seksyen = (gh, tajuk, sorot, kad, pautan, label) => (kad.length ? `<section class="bahagian">${hantu(gh)}<div class="bekas"><h2 class="tajuk-s">${tajuk} <mark>${sorot}</mark></h2>
    <div class="grid-3">${kad.join('')}</div><p class="lihat-semua"><a class="btn-s garis" href="${pautan}">${label}</a></p></div></section>` : '');

  const badan = `${heroHtml(slaidHero(laman, aktiviti), laman)}
    <div class="bekas hk-kad">${stat.map(([n, l, href]) => `<a class="kad-stat-s" href="${href}"><b>${n}</b><span>${l}</span></a>`).join('')}</div>
    <section class="bahagian">${hantu('BELAJAR')}<div class="bekas"><h2 class="tajuk-s">Bagaimana ingin belajar <mark>bersama kami</mark></h2>
      <div class="lencana-baris">
        <a class="lencana" href="/lms/">Belajar <em>sendiri</em><br>dengan kuliah<br>video<span>${h(laman.nama)} LMS</span><u>Klik sini</u></a>
        <a class="lencana" href="/artikel">Baca <em>artikel</em><br>dan panduan<br>ilmu<span>Artikel</span><u>Klik sini</u></a>
        <a class="lencana" href="/aktiviti">Ikuti <em>aktiviti</em><br>dan program<br>terkini<span>Aktiviti</span><u>Klik sini</u></a></div></div></section>
    ${seksyen('KULIAH', 'Kuliah', 'Terbaharu', baharu.map((c, i) => kadKursus(c, i, c.guru_emel && guru.get(c.guru_emel))), '/lms/', 'Semua kuliah')}
    ${seksyen('AKTIVITI', 'Aktiviti', 'Terkini', aktiviti.slice(0, 3).map((a, i) => kadArtikel('aktiviti', a, i)), '/aktiviti', 'Semua aktiviti')}
    ${seksyen('ARTIKEL', 'Artikel', 'Terbaru', artikel.map((a, i) => kadArtikel('artikel', a, i)), '/artikel', 'Semua artikel')}`;

  const gambarUtama = gambarHero(laman)[0] || null;
  return keluarHtml(halamanPenuh({ laman, tapak, tajuk: `${laman.nama}${laman.tagline ? ' · ' + laman.tagline : ''}`, deskripsi: laman.hero_teks, kanonik: tapak + '/', noindex: !boleh, aktif: 'home', badan, mentah: true,
    gambar: gambarUtama && gambarUtama.startsWith('/') ? gambarUtama : null,
    jsonld: { '@context': 'https://schema.org', '@type': 'Organization', name: laman.nama, url: tapak + '/', ...(laman.logo ? { logo: tapak + '/api/logo' } : {}) } }), 200, { 'cache-control': 'public, max-age=300' });
}

// ---------- senarai dan butiran artikel / aktiviti ----------
// Widget arkib ala blog (tahun > bulan > tajuk) di sisi senarai. <details> supaya boleh buka tutup tanpa JavaScript.
function widgetArkib(jenis, ark, pilih) {
  const j = JENIS[jenis];
  if (!ark.length) return '';
  const unit = jenis === 'artikel' ? 'artikel' : 'aktiviti';
  const tahunTerkini = ark[0].tahun;
  return `<aside class="arkib-s" aria-label="Arkib ${j.label}"><h2>Arkib ${j.label}</h2><ul class="arkib-tahun">${ark.map((t) => {
    const bukaT = pilih.tahun ? pilih.tahun === t.tahun : t.tahun === tahunTerkini;
    return `<li><details${bukaT ? ' open' : ''}><summary><a href="${j.awalan}?tahun=${t.tahun}"${pilih.tahun === t.tahun && !pilih.bulan ? ' class="pilih" aria-current="page"' : ''}>${t.tahun}</a><span class="bil">${t.bil}</span></summary>
      <ul class="arkib-bulan">${t.bulan.map((b) => {
      const ini = pilih.tahun === t.tahun && pilih.bulan === b.bulan;
      const bukaB = ini || (!pilih.tahun && t.tahun === tahunTerkini && b === t.bulan[0]);
      return `<li><details${bukaB ? ' open' : ''}><summary><a href="${j.awalan}?tahun=${t.tahun}&amp;bulan=${b.bulan}"${ini ? ' class="pilih" aria-current="page"' : ''}>${b.nama}</a><span class="bil" title="${b.bil} ${unit}">${b.bil} ${unit}</span></summary>
        <ul class="arkib-item">${b.item.map((a) => `<li><a href="${j.awalan}/${h(a.slug)}">${h(a.tajuk)}</a></li>`).join('')}</ul></details></li>`;
    }).join('')}</ul></details></li>`;
  }).join('')}</ul></aside>`;
}

async function halamanSenarai(jenis, { repo, laman, tapak, boleh, url }) {
  const j = JENIS[jenis];
  const semua = await repo.senaraiArtikel({ jenis }).catch(() => []);
  const ark = arkib(semua);
  // ?tahun=2026 atau ?tahun=2026&bulan=12; nilai tidak sah diabaikan (senarai penuh).
  const tahun = Number(url.searchParams.get('tahun')), bulan = Number(url.searchParams.get('bulan'));
  const pilih = {};
  if (ark.some((t) => t.tahun === tahun)) {
    pilih.tahun = tahun;
    if (bulan >= 1 && bulan <= 12) pilih.bulan = bulan;
  }
  const senarai = (pilih.tahun ? semua.filter((a) => {
    const tb = tahunBulanMy(a.diterbit_pada || a.dicipta_pada);
    return tb && tb.tahun === pilih.tahun && (!pilih.bulan || tb.bulan === pilih.bulan);
  }) : semua).slice(0, MAKS_SENARAI);
  const tempoh = pilih.tahun ? (pilih.bulan ? `${NAMA_BULAN[pilih.bulan - 1]} ${pilih.tahun}` : String(pilih.tahun)) : '';
  const qs = pilih.tahun ? `?tahun=${pilih.tahun}${pilih.bulan ? `&bulan=${pilih.bulan}` : ''}` : '';
  const kepalaTapis = tempoh ? `<div class="tapis-arkib"><p>${h(j.label)} bagi <b>${h(tempoh)}</b>: ${senarai.length}</p><a href="${j.awalan}">Lihat semua</a></div>` : '';
  const isi = senarai.length ? `<div class="grid-3">${senarai.map((a, i) => kadArtikel(jenis, a, i)).join('')}</div>` : `<p class="kosong-s">${tempoh ? `Tiada ${jenis} pada ${h(tempoh)}.` : j.kosong}</p>`;
  const sisi = widgetArkib(jenis, ark, pilih);
  return keluarHtml(halamanPenuh({
    laman, tapak, tajuk: tempoh ? `${j.label} ${tempoh} · ${laman.nama}` : j.tajukSenarai(laman), deskripsi: j.deskripsi(laman), kanonik: tapak + j.awalan + qs, noindex: !boleh, aktif: jenis,
    band: tempoh ? `${j.label} · ${tempoh}` : j.label, crumb: tempoh ? [['Home', '/'], [j.label, j.awalan], [tempoh]] : [['Home', '/'], [j.label]],
    badan: sisi ? `<div class="susun-arkib"><div>${kepalaTapis}${isi}</div>${sisi}</div>` : isi,
  }), 200, { 'cache-control': 'public, max-age=300' });
}

async function halamanButiran(jenis, slug, { req, env, repo, laman, tapak, boleh, now }) {
  const j = JENIS[jenis];
  const a = await repo.artikelDariSlug(slug).catch(() => null);
  if (!a || jenisDari(a) !== jenis) return tidakJumpa(laman, tapak);
  let pratonton = false;
  if (a.status !== 'terbit') {
    if (!(await adminSemasa(req, env, repo, now))) return tidakJumpa(laman, tapak); // draf hanya boleh dilihat admin yang log masuk
    pratonton = true;
  }
  const kanonik = `${tapak}${j.awalan}/${a.slug}`;
  const jsonld = { '@context': 'https://schema.org', '@type': 'Article', headline: a.tajuk, description: a.meta_description || a.ringkasan, inLanguage: 'ms', mainEntityOfPage: kanonik,
    datePublished: a.diterbit_pada || a.dicipta_pada, dateModified: a.dikemas_kini_pada, ...(a.gambar ? { image: [tapak + a.gambar] } : {}),
    author: { '@type': 'Organization', name: laman.nama }, publisher: { '@type': 'Organization', name: laman.nama, ...(laman.logo ? { logo: { '@type': 'ImageObject', url: tapak + '/api/logo' } } : {}) } };
  return keluarHtml(halamanPenuh({
    laman, tapak, tajuk: `${a.tajuk} · ${laman.nama}`, deskripsi: a.meta_description || a.ringkasan || a.tajuk, kanonik, noindex: pratonton || !boleh, jsonld, jenisOg: 'article', gambar: a.gambar,
    aktif: jenis, band: j.label, crumb: [['Home', '/'], [j.label, j.awalan], [a.tajuk]],
    badan: `<article class="sempit">
      ${pratonton ? '<div class="draf-s">Pratonton draf. Hanya admin boleh melihat halaman ini.</div>' : ''}
      <h1 class="tajuk-halaman">${h(a.tajuk)}</h1>
      <p class="meta-halaman">${pratonton ? 'Draf' : tarikhMy(a.diterbit_pada)}${j.minit ? ` · ${minitBaca(a)} minit bacaan` : ''}</p>
      ${a.gambar ? `<img class="kulit" src="${h(a.gambar)}" alt="${h(a.gambar_alt || a.tajuk)}" fetchpriority="high">` : ''}
      <div class="artikel-isi">${paparMarkdown(a.isi)}</div>
      ${jenis === 'artikel' ? '<div class="cta-s"><h3>Mahu menuntut ilmu secara berstruktur?</h3><p>Ikuti kuliah video bersiri di LMS kami.</p><a class="btn-s" href="/lms/">Lihat kuliah</a></div>' : ''}
    </article>`,
  }), 200, { 'cache-control': pratonton ? 'private, no-store' : 'public, max-age=300' });
}

// ---------- Tentang Kami: kandungan daripada artikel berjenis 'halaman' (slug tentang-kami), disunting di panel ----------
async function halamanTentang({ req, env, repo, laman, tapak, boleh, now }) {
  const a = await repo.artikelDariSlug('tentang-kami').catch(() => null);
  let pratonton = false, isi = null;
  if (a && jenisDari(a) === 'halaman') {
    if (a.status === 'terbit') isi = a;
    else if (await adminSemasa(req, env, repo, now)) { isi = a; pratonton = true; }
  }
  return keluarHtml(halamanPenuh({
    laman, tapak, tajuk: `Tentang Kami · ${laman.nama}`, deskripsi: (isi && (isi.meta_description || isi.ringkasan)) || `Kenali ${laman.nama}.`, kanonik: tapak + '/tentang-kami',
    noindex: pratonton || !boleh, aktif: 'tentang', band: 'Tentang Kami', crumb: [['Home', '/'], ['Tentang Kami']], gambar: isi?.gambar || null,
    badan: isi ? `<article class="sempit">${pratonton ? '<div class="draf-s">Pratonton draf. Hanya admin boleh melihat halaman ini.</div>' : ''}
      ${isi.gambar ? `<img class="kulit" src="${h(isi.gambar)}" alt="${h(isi.gambar_alt || isi.tajuk)}" fetchpriority="high">` : ''}
      <div class="artikel-isi">${paparMarkdown(isi.isi)}</div></article>` : '<p class="kosong-s">Halaman ini sedang disediakan.</p>',
  }), 200, { 'cache-control': pratonton ? 'private, no-store' : 'public, max-age=300' });
}

export async function halamanSitus(req, env, url, repo, now) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Kaedah tidak disokong', { status: 405 });
  const tapak = (env.SITE_URL || url.origin).replace(/\/+$/, '');
  let hosTapak; try { hosTapak = new URL(tapak).host; } catch { hosTapak = url.host; }
  const boleh = hosTapak === url.host; // hanya hos utama boleh diindeks
  const p = url.pathname.replace(/\/+$/, '') || '/';

  if (p === '/robots.txt') {
    return teksBiasa(boleh
      ? `User-agent: *\nAllow: /\nDisallow: /panel/\nDisallow: /api/\nDisallow: /auth/\nDisallow: /admin/\nDisallow: /bcl/\n\nSitemap: ${tapak}/sitemap.xml\n`
      : 'User-agent: *\nDisallow: /\n', 'text/plain');
  }

  if (p === '/sitemap.xml') {
    const [artikel, aktiviti] = await Promise.all([repo.senaraiArtikel().catch(() => []), repo.senaraiArtikel({ jenis: 'aktiviti' }).catch(() => [])]);
    const tentang = await repo.artikelDariSlug('tentang-kami').catch(() => null);
    const tarikh = (iso) => String(iso || '').slice(0, 10);
    const url1 = (loc, lastmod) => `<url><loc>${h(loc)}</loc>${lastmod ? `<lastmod>${h(tarikh(lastmod))}</lastmod>` : ''}</url>`;
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[
      url1(tapak + '/'), url1(tapak + '/lms/'),
      ...(tentang && tentang.status === 'terbit' && jenisDari(tentang) === 'halaman' ? [url1(tapak + '/tentang-kami', tentang.dikemas_kini_pada)] : []),
      url1(tapak + '/artikel', artikel[0]?.dikemas_kini_pada), ...artikel.map((a) => url1(`${tapak}/artikel/${a.slug}`, a.dikemas_kini_pada)),
      url1(tapak + '/aktiviti', aktiviti[0]?.dikemas_kini_pada), ...aktiviti.map((a) => url1(`${tapak}/aktiviti/${a.slug}`, a.dikemas_kini_pada)),
    ].join('\n')}\n</urlset>\n`;
    return teksBiasa(xml, 'application/xml');
  }

  const laman = await muatLaman(repo);
  const ctx = { req, env, repo, laman, tapak, boleh, now, url };
  if (p === '/') return halamanHome(ctx);
  if (p === '/tentang-kami') return halamanTentang(ctx);
  if (p === '/artikel') return halamanSenarai('artikel', ctx);
  if (p === '/aktiviti') return halamanSenarai('aktiviti', ctx);
  const m = p.match(/^\/(artikel|aktiviti)\/([^/]+)$/);
  if (!m) return tidakJumpa(laman, tapak);
  let slug; try { slug = decodeURIComponent(m[2]); } catch { return tidakJumpa(laman, tapak); }
  return halamanButiran(m[1], slug, ctx);
}
