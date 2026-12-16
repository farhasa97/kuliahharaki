// Laman web: Home, Tentang Kami, Aktiviti, bar atas dan footer, butang WhatsApp, jenis artikel dan medan tetapan baharu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../src/worker.js';
import { repoPalsu } from './repo-palsu.js';
import { nomborWa, pautanWa, paparTelefon, sahkanTetapan } from '../src/lib/tetapan.js';

const NOW = Date.parse('2026-11-28T02:00:00Z');
const B = 'https://kuliahharaki.com';
const env = { GOOGLE_CLIENT_ID: 'klien.apps.googleusercontent.com', ADMIN_EMELS: 'utama@gmail.com', SITE_URL: B };
const googlePalsu = async (url) => {
  const t = decodeURIComponent(new URL(url).searchParams.get('id_token') || '');
  return Response.json({ aud: env.GOOGLE_CLIENT_ID, iss: 'https://accounts.google.com', email: t.slice(5), email_verified: 'true', exp: String(Math.floor(NOW / 1000) + 3600), sub: 's-' + t.slice(5), name: 'Nama' });
};
const login = async (repo, emel) => (await handle(new Request(B + '/auth/google', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ credential: 'baik:' + emel }) }), env, { repo, fetch: googlePalsu, now: NOW })).headers.get('set-cookie').split(';')[0];
const minta = (repo, kuki) => async (kaedah, laluan, badan) => {
  const r = await handle(new Request(B + laluan, { method: kaedah, headers: { cookie: kuki ?? '', ...(badan !== undefined ? { 'content-type': 'application/json' } : {}) }, body: badan === undefined ? undefined : JSON.stringify(badan) }), env, { repo, now: NOW });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { /* HTML */ }
  return { status: r.status, teks: t, j, kepala: r.headers };
};

test('nombor WhatsApp: 0134874206 menjadi pautan wa.me/60134874206; nombor tidak sah ditolak di Tetapan', () => {
  assert.equal(nomborWa('0134874206'), '60134874206');
  assert.equal(pautanWa('+60 13-487 4206'), 'https://wa.me/60134874206');
  assert.equal(paparTelefon('0134874206'), '+60 13-487 4206');
  assert.equal(pautanWa('abc'), '');
  assert.equal(sahkanTetapan({ wa_nombor: '12' }).sebab, 'nombor-tidak-sah');
  assert.equal(sahkanTetapan({ wa_nombor: '013-487 4206' }).nilai.wa_nombor, '0134874206');
  assert.equal(sahkanTetapan({ facebook_url: 'http://x.com' }).sebab, 'pautan-tidak-sah');
  assert.equal(sahkanTetapan({ hero_gambar: 'https://x.com/a.jpg' }).ok, true);
  assert.equal(sahkanTetapan({ hero_gambar: '/etc/passwd' }).sebab, 'gambar-tidak-sah');
});

test('Home: hero daripada tetapan, statistik, kuliah terbaharu (hanya golongan awam), bar atas dan footer', async () => {
  const repo = repoPalsu();
  const A = minta(repo, await login(repo, 'utama@gmail.com'));
  await A('PUT', '/api/admin/tetapan', { hero_tajuk: 'Ilmu *tanpa had* untuk semua', alamat: 'No 7, Shah Alam', facebook_url: 'https://facebook.com/kh' });
  const c = (await A('POST', '/api/admin/course', { tajuk: 'Tafsir <Kahfi>', status: 'terbit' })).j;
  await A('POST', `/api/admin/course/${c.id}/subject`, { tajuk: 'S1', video: 'aaaaaaaaaaa', status: 'terbit' });
  const rahsia = (await A('POST', '/api/admin/course', { tajuk: 'Usrah Dalaman', status: 'terbit', golongan: 'ahli' })).j;
  await A('POST', `/api/admin/course/${rahsia.id}/subject`, { tajuk: 'U1', video: 'bbbbbbbbbbb', status: 'terbit' });
  const r = await minta(repo)('GET', '/');
  assert.equal(r.status, 200);
  const html = r.teks;
  assert.ok(html.includes('<mark>tanpa had</mark>') && html.includes('Ilmu <mark>'.slice(0, 5)));
  assert.ok(html.includes('Tafsir &lt;Kahfi&gt;'), 'kuliah terbaharu, HTML dilepaskan');
  assert.ok(!html.includes('Usrah Dalaman'), 'course ahli tidak dipaparkan kepada pelawat di Home');
  for (const nav of ['href="/lms/"', 'href="/tentang-kami"', 'href="/artikel"', 'href="/aktiviti"']) assert.ok(html.includes(nav), nav);
  assert.ok(html.includes('class="vis-masuk') && html.includes('Log keluar') && html.includes('href="/lms/#/dashboard"'));
  assert.ok(html.includes('https://wa.me/60134874206') && html.includes('+60 13-487 4206'));
  assert.ok(html.includes('No 7, Shah Alam') && html.includes('https://facebook.com/kh'));
  assert.ok(html.includes('rel="canonical" href="https://kuliahharaki.com/"') && html.includes('index, follow'));
  assert.ok(html.includes('<link rel="stylesheet" href="/situs.css?v=27">') && html.includes('<script src="/rangka.js?v=27" defer>'));
  assert.match(r.kepala.get('cache-control'), /max-age=300/);
});

test('Tetapan: nombor WhatsApp boleh ditukar dan butang hilang jika dikosongkan secara tidak sah tidak berlaku; warna kuning lalai', async () => {
  const repo = repoPalsu();
  const A = minta(repo, await login(repo, 'utama@gmail.com'));
  assert.equal((await A('PUT', '/api/admin/tetapan', { wa_nombor: '60123456789' })).status, 200);
  assert.ok((await minta(repo)('GET', '/')).teks.includes('https://wa.me/60123456789'));
  assert.equal((await A('PUT', '/api/admin/tetapan', { wa_nombor: 'salah' })).j.ralat, 'nombor-tidak-sah');
  assert.ok(!(await minta(repo)('GET', '/')).teks.includes('data-warna'), 'tema kuning ialah lalai');
  await A('PUT', '/api/admin/tetapan', { warna: 'biru' });
  assert.ok((await minta(repo)('GET', '/')).teks.includes('data-warna="biru"'));
});

test('jenis artikel: artikel, aktiviti dan halaman tidak bercampur; slug tentang-kami dikhaskan', async () => {
  const repo = repoPalsu();
  const A = minta(repo, await login(repo, 'utama@gmail.com'));
  const art = (await A('POST', '/api/admin/artikel', { tajuk: 'Adab Menuntut Ilmu', ringkasan: 'R', isi: 'Isi artikel', status: 'terbit' })).j;
  const akt = (await A('POST', '/api/admin/artikel', { jenis: 'aktiviti', tajuk: 'Daurah Ramadan', ringkasan: 'Program', isi: 'Butiran program', status: 'terbit' })).j;
  assert.equal(art.jenis, 'artikel'); assert.equal(akt.jenis, 'aktiviti');
  assert.deepEqual((await A('GET', '/api/admin/artikel')).j.map((x) => x.tajuk), ['Adab Menuntut Ilmu']);
  assert.deepEqual((await A('GET', '/api/admin/artikel?jenis=aktiviti')).j.map((x) => x.tajuk), ['Daurah Ramadan']);
  assert.equal((await A('GET', '/api/admin/artikel?jenis=lain')).status, 400);
  assert.equal((await A('POST', '/api/admin/artikel', { jenis: 'lain', tajuk: 'X' })).status, 400);
  const P = minta(repo);
  assert.ok((await P('GET', '/artikel')).teks.includes('Adab Menuntut Ilmu') && !(await P('GET', '/artikel')).teks.includes('Daurah Ramadan'));
  assert.ok((await P('GET', '/aktiviti')).teks.includes('Daurah Ramadan') && !(await P('GET', '/aktiviti')).teks.includes('Adab Menuntut'));
  assert.equal((await P('GET', `/aktiviti/${art.slug}`)).status, 404, 'artikel tidak boleh dibuka di laluan aktiviti');
  assert.equal((await P('GET', `/artikel/${akt.slug}`)).status, 404);
  assert.equal((await P('GET', `/aktiviti/${akt.slug}`)).status, 200);
  // jenis tidak boleh ditukar selepas dicipta
  await A('PUT', `/api/admin/artikel/${art.id}`, { jenis: 'aktiviti', tajuk: 'Adab Menuntut Ilmu' });
  assert.equal((await A('GET', `/api/admin/artikel/${art.id}`)).j.jenis, 'artikel');
  // slug tentang-kami
  assert.equal((await A('POST', '/api/admin/artikel', { tajuk: 'Tentang', slug: 'tentang-kami' })).status, 400);
  const th = (await A('POST', '/api/admin/artikel', { jenis: 'halaman', tajuk: 'Tentang Kami', slug: 'apa-apa' })).j;
  assert.equal(th.slug, 'tentang-kami'); assert.equal(th.jenis, 'halaman');
  assert.ok(!(await A('GET', '/api/admin/artikel')).j.some((x) => x.slug === 'tentang-kami'), 'halaman tidak muncul dalam senarai artikel');
});

test('Tentang Kami: kandungan daripada panel, draf hanya untuk admin, ruang kosong jika belum ada', async () => {
  const repo = repoPalsu();
  const A = minta(repo, await login(repo, 'utama@gmail.com'));
  assert.ok((await minta(repo)('GET', '/tentang-kami')).teks.includes('sedang disediakan'));
  const th = (await A('POST', '/api/admin/artikel', { jenis: 'halaman', tajuk: 'Tentang Kami', ringkasan: 'Kenali kami', isi: '## Siapa kami\n\nKami **mengajar** ilmu.' })).j;
  const awam = minta(repo);
  assert.ok((await awam('GET', '/tentang-kami')).teks.includes('sedang disediakan'), 'draf tidak dipaparkan kepada awam');
  const draf = await A('GET', '/tentang-kami');
  assert.ok(draf.teks.includes('Pratonton draf') && draf.teks.includes('noindex'));
  await A('PUT', `/api/admin/artikel/${th.id}`, { status: 'terbit' });
  const r = await awam('GET', '/tentang-kami');
  assert.ok(r.teks.includes('<h2>Siapa kami</h2>') && r.teks.includes('<strong>mengajar</strong>') && r.teks.includes('Tentang Kami'));
  assert.ok((await awam('GET', '/sitemap.xml')).teks.includes('https://kuliahharaki.com/tentang-kami'));
});

test('/api/rangka memberi bar atas dan footer yang sama untuk LMS; kunci menu tidak dikenali diabaikan', async () => {
  const repo = repoPalsu();
  const r = await minta(repo)('GET', '/api/rangka?aktif=lms');
  assert.equal(r.status, 200);
  assert.ok(r.j.kepala.includes('class="aktif" aria-current="page">Kuliah Haraki LMS') && r.j.kaki.includes('https://wa.me/60134874206'));
  const x = await minta(repo)('GET', '/api/rangka?aktif=%22%3E%3Cscript%3E');
  assert.ok(!x.j.kepala.includes('<script') && !x.j.kepala.includes('aria-current'));
});

test('sitemap dan robots: laman utama, LMS, artikel dan aktiviti', async () => {
  const repo = repoPalsu();
  const peta = (await minta(repo)('GET', '/sitemap.xml')).teks;
  for (const u of ['https://kuliahharaki.com/</loc>', 'https://kuliahharaki.com/lms/</loc>', 'https://kuliahharaki.com/artikel</loc>', 'https://kuliahharaki.com/aktiviti</loc>']) assert.ok(peta.includes(u), u);
  assert.ok((await minta(repo)('GET', '/robots.txt')).teks.includes('Sitemap: https://kuliahharaki.com/sitemap.xml'));
});

test('carousel Home: setiap gambar tetapan jadi slaid, aktiviti bergambar ditambah dengan pautan; boleh dimatikan', async () => {
  const repo = repoPalsu();
  const A = minta(repo, await login(repo, 'utama@gmail.com'));
  const g = (c) => `/media/${c.repeat(20)}.webp`;
  assert.equal((await A('PUT', '/api/admin/tetapan', { hero_gambar: `${g('a')}\n${g('b')}` })).status, 200);
  await A('POST', '/api/admin/artikel', { jenis: 'aktiviti', tajuk: 'Daurah <Ramadan>', ringkasan: 'Program', isi: 'x', gambar: g('c'), status: 'terbit' });
  await A('POST', '/api/admin/artikel', { jenis: 'aktiviti', tajuk: 'Tanpa gambar', ringkasan: 'Program', isi: 'x', status: 'terbit' });
  let html = (await minta(repo)('GET', '/')).teks;
  assert.equal((html.match(/class="hk-slaid/g) || []).length, 3, '2 gambar Home + 1 aktiviti bergambar');
  assert.ok(html.includes('data-karusel') && html.includes('aria-label="Slaid 3"'));
  assert.ok(html.includes(`src="${g('c')}"`) && html.includes('href="/aktiviti/daurah-ramadan"') && html.includes('Daurah &lt;Ramadan&gt;'));
  assert.equal((html.match(/<h1/g) || []).length, 1, 'hanya slaid pertama ialah H1');
  await A('PUT', '/api/admin/tetapan', { hero_aktiviti: 'tidak' });
  html = (await minta(repo)('GET', '/')).teks;
  assert.equal((html.match(/class="hk-slaid/g) || []).length, 2);
  await A('PUT', '/api/admin/tetapan', { hero_gambar: '' });
  html = (await minta(repo)('GET', '/')).teks;
  assert.equal((html.match(/class="hk-slaid/g) || []).length, 1, 'tanpa gambar: satu slaid gelap');
  assert.ok(!html.includes('data-karusel') && html.includes('hk-kosong'));
  assert.equal((await A('PUT', '/api/admin/tetapan', { hero_gambar: Array(7).fill(g('a')).join('\n') })).j.ralat, 'terlalu-banyak-gambar');
});

test('warna hijau lama yang tersimpan tidak lagi digunakan: laman jatuh ke kuning', async () => {
  const repo = repoPalsu();
  await repo.simpanTetapan({ warna: 'hijau' }); // nilai lama dalam pangkalan data
  const html = (await minta(repo)('GET', '/')).teks;
  assert.ok(!html.includes('data-warna') && html.includes('name="theme-color" content="#F0C60E"'));
  const A = minta(repo, await login(repo, 'utama@gmail.com'));
  assert.equal((await A('PUT', '/api/admin/tetapan', { warna: 'hijau' })).status, 400, 'hijau bukan pilihan lagi');
});

test('versi aset (?v=) sama dengan VERSI service worker di semua halaman', async () => {
  const { readFileSync } = await import('node:fs');
  const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  const v = sw.match(/VERSI = 'kh-v(\d+)'/)[1];
  for (const f of ['../src/rangka.js', '../public/lms/index.html', '../public/panel/index.html', '../public/sw.js']) {
    const isi = readFileSync(new URL(f, import.meta.url), 'utf8');
    const semua = [...isi.matchAll(/\.(?:css|js)\?v=(\d+)/g)].map((m) => m[1]);
    assert.ok(semua.length > 0, f);
    for (const x of semua) assert.equal(x, v, `${f} guna ?v=${x}, sw kh-v${v}`);
  }
});

test('arkib ala blog: tahun > bulan (waktu Malaysia), dropdown menu, widget sisi dan tapisan ?tahun=&bulan=', async () => {
  const { arkib } = await import('../src/lib/artikel.js');
  const repo = repoPalsu();
  // 30/11/2026 17:00 UTC = 01/12/2026 01:00 waktu Malaysia
  for (const [tajuk, masa] of [['Dukhan', '2026-12-03T02:00:00Z'], ['Matahari dari Barat', '2026-11-30T17:00:00Z'], ['Konfusius', '2026-11-10T02:00:00Z'], ['Lama', '2025-06-01T02:00:00Z']]) {
    await repo.ciptaArtikel({ tajuk, slug: tajuk.toLowerCase().replace(/ /g, '-'), status: 'terbit' }, masa);
  }
  await repo.ciptaArtikel({ jenis: 'aktiviti', tajuk: 'Daurah', slug: 'daurah', status: 'terbit' }, '2026-11-15T02:00:00Z');
  const ark = arkib(await repo.senaraiArtikel());
  assert.deepEqual(ark.map((t) => [t.tahun, t.bil, t.bulan.map((b) => [b.nama, b.bil])]), [[2026, 3, [['Disember', 2], ['November', 1]]], [2025, 1, [['Jun', 1]]]]);
  const P = minta(repo);
  const senarai = (await P('GET', '/artikel')).teks;
  assert.ok(senarai.includes('href="/artikel?tahun=2026&amp;bulan=12">Disember<small>2 artikel</small>'), 'dropdown menu bulan');
  assert.ok(senarai.includes('href="/aktiviti?tahun=2026&amp;bulan=11">November<small>1 aktiviti</small>'), 'dropdown aktiviti');
  assert.ok(senarai.includes('class="arkib-s"') && senarai.includes('>2 artikel</span>') && senarai.includes('href="/artikel/dukhan">Dukhan</a></li>'));
  const dis = (await P('GET', '/artikel?tahun=2026&bulan=12')).teks;
  assert.ok(dis.includes('Artikel · Disember 2026') && dis.includes('Matahari dari Barat</h3>') && !dis.includes('Konfusius</h3>'));
  const t25 = (await P('GET', '/artikel?tahun=2025')).teks;
  assert.ok(t25.includes('Lama</h3>') && !t25.includes('Dukhan</h3>'));
  const salah = (await P('GET', '/artikel?tahun=1999')).teks; // tahun tiada: senarai penuh
  assert.ok(salah.includes('Dukhan</h3>') && salah.includes('Lama</h3>'));
});

test('banner Home: animasi futuristik lalai hidup, boleh dimatikan; video latar menggantikan gambar carousel', async () => {
  const repo = repoPalsu();
  const P = minta(repo);
  let h1 = (await P('GET', '/')).teks;
  assert.ok(h1.includes('class="hero-k ada-fx"') && h1.includes('<canvas class="hk-fx" data-hk-fx'));
  assert.ok(!h1.includes('<video'));
  await repo.simpanTetapan({ hero_fx: 'tidak', hero_video: '/media/0123456789abcdef0123.mp4', hero_gambar: '/media/aaaaaaaaaaaaaaaaaaaa.webp' });
  h1 = (await P('GET', '/')).teks;
  assert.ok(!h1.includes('data-hk-fx') && h1.includes('class="hero-k ada-video"'));
  assert.ok(h1.includes('<video class="hk-video" src="/media/0123456789abcdef0123.mp4" autoplay muted loop playsinline'));
  assert.ok(!h1.includes('class="hk-gambar" src="/media/aaaa'), 'gambar carousel utama diganti video');
});
