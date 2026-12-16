// Ujian hujung ke hujung halaman pelajar dalam Chromium (saiz telefon) terhadap Worker tempatan.
// Tiga pengguna: pelawat, pelajar tanpa langganan, pelanggan Advance. YouTube IFrame API diganti tiruan yang
// merekod videoId dan boleh mencetuskan "video tamat"; semua permintaan luar lain disekat.
// Jalankan: npm run test:e2e. SKRIN_DIR=<folder> untuk tangkapan skrin.

import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { mulaWorker, sha256, tokenRawak } from './e2e-sedia.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');

const SKRIN = process.env.SKRIN_DIR;
const PNG1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const BELI = 'https://contoh.bcl.my/form/advance';
const ADMIN = 'admin@contoh.my', PELAJAR = 'pelajar@contoh.my', AHLI = 'ahli@contoh.my';
const V = { a1: 'aaaaaaaaaaa', a2: 'bbbbbbbbbbb', b1: 'ccccccccccc', b2: 'ddddddddddd', b3: 'eeeeeeeeeee', r1: 'fffffffffff' };
const token = { admin: tokenRawak(), pelajar: tokenRawak(), ahli: tokenRawak() };
const masa = new Date().toISOString(), sesiTamat = new Date(Date.now() + 864e5).toISOString();
const tamatAhli = new Date(Date.now() + 8 * 3600e3 + 40 * 864e5).toISOString().slice(0, 10); // tarikh Malaysia + 40 hari

const { B, henti } = await mulaWorker({
  port: 8792,
  vars: { ADMIN_EMELS: ADMIN, BUY_URL: BELI, HARGA_TEKS: 'RM10 sebulan atau RM100 setahun', HARGA_BULANAN: '10', HARGA_TAHUNAN: '100' },
  // Aminah belum memilih golongan (NULL) supaya aliran "Anda siapa?" diuji; yang lain sudah awam.
  semaiSql: `INSERT INTO pengguna (emel, nama, peranan, dicipta_pada, golongan) VALUES ('${ADMIN}', 'Admin', 'pelajar', '${masa}', 'awam'), ('${PELAJAR}', 'Aminah', 'pelajar', '${masa}', NULL), ('${AHLI}', 'Ahmad', 'pelajar', '${masa}', 'awam');
    INSERT INTO sesi (token_hash, pengguna_id, tamat_pada) VALUES ('${sha256(token.admin)}', 1, '${sesiTamat}'), ('${sha256(token.pelajar)}', 2, '${sesiTamat}'), ('${sha256(token.ahli)}', 3, '${sesiTamat}');
    INSERT INTO langganan (emel, pelan, tarikh_tamat, hari_labuh, dikemas_kini_pada) VALUES ('${AHLI}', 'bulanan', '${tamatAhli}', 1, '${masa}');`,
});

const YT_TIRUAN = `
  window.__pemain = [];
  window.YT = { PlayerState: { ENDED: 0, PLAYING: 1 }, Player: function (id, o) {
    const el = document.getElementById(id); el.setAttribute('data-video', o.videoId); el.textContent = 'VIDEO ' + o.videoId;
    window.__pemain.push(o); this.destroy = () => {}; } };
  window.__tamatkan = () => window.__pemain[window.__pemain.length - 1].events.onStateChange({ data: 0 });
  setTimeout(() => window.onYouTubeIframeAPIReady(), 0);`;

const pelayar = await chromium.launch();
const ralatHalaman = [], dialog = [];
let lulus = 0;
const langkah = async (nama, fn) => { await fn(); lulus++; console.log('ok', lulus, '-', nama); };

async function konteks(tokenSesi, saiz = { width: 390, height: 844 }) {
  // serviceWorkers: 'block' supaya tiruan laluan (YouTube) tidak dipintas oleh service worker PWA
  const ctx = await pelayar.newContext({ viewport: saiz, serviceWorkers: 'block' });
  if (tokenSesi) await ctx.addCookies([{ name: 'kh_sesi', value: tokenSesi, domain: 'localhost', path: '/', httpOnly: true, secure: false, sameSite: 'Lax' }]);
  await ctx.route('**/*', (r) => {
    const u = r.request().url();
    if (u.startsWith(B)) return r.continue();
    if (u === 'https://www.youtube.com/iframe_api') return r.fulfill({ contentType: 'text/javascript', body: YT_TIRUAN });
    return r.abort();
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(10_000);
  page.on('pageerror', (e) => ralatHalaman.push(e.message));
  page.on('dialog', (d) => { dialog.push(d.message()); d.dismiss(); });
  return { ctx, page };
}
const skrin = async (page, nama) => { if (SKRIN) { mkdirSync(SKRIN, { recursive: true }); await page.screenshot({ path: `${SKRIN}/${nama}.png`, fullPage: true }); } };
const tiadaBocor = (teks, ...ids) => ids.forEach((v) => assert.ok(!teks.includes(v), 'video_id bocor: ' + v));

try {
  // ---- kandungan melalui API admin (laluan sebenar panel) ----
  const { ctx: ctxAdmin } = await konteks(token.admin);
  const post = async (laluan, data) => { const r = await ctxAdmin.request.post(B + '/api/admin/' + laluan, { data }); assert.ok(r.ok(), laluan); return r.json(); };
  const asas = await post('course', { tajuk: 'Asas Percuma', huraian: 'Pengenalan untuk semua.', akses: 'percuma', status: 'terbit' });
  const a1 = await post(`course/${asas.id}/subject`, { tajuk: 'Selamat datang', video: V.a1, status: 'terbit' });
  const a2 = await post(`course/${asas.id}/subject`, { tajuk: 'Adab menuntut ilmu', video: V.a2, status: 'terbit' });
  const fiqh = await post('course', { tajuk: 'Fiqh Advance', akses: 'ahli', status: 'terbit' });
  const b1 = await post(`course/${fiqh.id}/subject`, { tajuk: 'Intro Fiqh', video: V.b1, status: 'terbit', pratonton: true });
  const b2 = await post(`course/${fiqh.id}/subject`, { tajuk: 'Bab 1: Taharah', video: V.b2, status: 'terbit' });
  const b3 = await post(`course/${fiqh.id}/subject`, { tajuk: 'Bab 2 (draf)', video: V.b3 });
  const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\n%%EOF');
  const muatNota = async (sid, nama) => { const r = await ctxAdmin.request.post(`${B}/api/admin/subject/${sid}/nota?nama=${encodeURIComponent(nama)}`, { data: PDF, headers: { 'content-type': 'application/pdf' } }); assert.equal(r.status(), 201); return r.json(); };
  const notaBerbayar = await muatNota(b2.id, 'Nota Taharah.pdf');
  await muatNota(a1.id, 'Nota Selamat Datang.pdf');
  await muatNota(b3.id, 'Nota Draf.pdf');
  const rahsia = await post('course', { tajuk: 'Course Rahsia', akses: 'percuma', status: 'draf' });
  await post(`course/${rahsia.id}/subject`, { tajuk: 'R1', video: V.r1, status: 'terbit' });
  await post('course', { tajuk: 'Course Kosong', akses: 'ahli', status: 'terbit' });
  const xss = await post('course', { tajuk: '<img src=x onerror=alert(1)>Tajuk', akses: 'percuma', status: 'terbit' });
  await post(`course/${xss.id}/subject`, { tajuk: '<script>alert(2)</script>', video: V.a1, status: 'terbit' });

  await post('guru', { emel: 'guru-e2e@contoh.my', nama: 'Ustaz Guru' });
  for (const id of [asas.id, xss.id]) assert.ok((await ctxAdmin.request.put(`${B}/api/admin/course/${id}`, { data: { guru_emel: 'guru-e2e@contoh.my' } })).ok());

  const pelawat = await konteks(null);
  const pelajar = await konteks(token.pelajar);
  const ahli = await konteks(token.ahli);

  await langkah('pelawat: Home laman web. Menu, hero daripada tetapan, statistik sebenar, kuliah terbaharu, WhatsApp dan footer', async () => {
    const p = pelawat.page;
    await p.goto(B + '/');
    await p.getByRole('heading', { name: /Menuntut ilmu tanpa terikat masa dan tempat/ }).waitFor();
    assert.deepEqual(await p.locator('.menu a:visible, .menu button:visible').allTextContents(), []); // telefon: menu tersembunyi di sebalik hamburger
    await p.locator('#menu-butang').click();
    assert.deepEqual(await p.locator('#menu-nav a:visible').allTextContents(), ['Home', 'Kuliah Haraki LMS', 'LMS 1 - Nizam Tarbiyyah PAS', 'LMS 2 - Pengajian Berkitab', 'LMS 3 - Seminar & Bengkel', 'LMS 4 - Ucapan Dasar Presiden PAS', 'Tentang Kami', 'Artikel', 'Aktiviti', 'Log masuk']);
    assert.equal(await p.locator('#menu-nav a.aktif').textContent(), 'Home');
    assert.deepEqual(await p.locator('.kad-stat-s b').allTextContents(), ['3', '5', '2']); // 3 siri, 5 kuliah terbit, 2 peserta (admin tidak dikira)
    const teks = await p.locator('body').innerText();
    assert.ok(teks.includes('Asas Percuma') && teks.includes('Fiqh Advance') && !teks.includes('Course Rahsia'));
    assert.equal(await p.locator('a.wa').getAttribute('href'), 'https://wa.me/60134874206');
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Home melimpah mendatar di telefon');
    await p.locator('#menu-butang').click();
    assert.equal(await p.locator('footer').getByText('+60 13-487 4206').count(), 1);
    await skrin(p, '10-pelawat-home');
  });

  await langkah('carousel Home: slaid bertukar sendiri, anak panah dan titik berfungsi, slaid tidak aktif tidak boleh difokus', async () => {
    const { ctx: ca } = await konteks(token.admin);
    const muat = async (nama) => (await (await ca.request.post(B + '/api/admin/media', { data: Buffer.from(PNG1), headers: { 'content-type': 'image/png' } })).json()).url;
    const [g1, g2] = [await muat(), await muat()];
    assert.ok((await ca.request.put(B + '/api/admin/tetapan', { data: { hero_gambar: `${g1}\n${g2}` } })).ok());
    await ca.close();
    const { ctx, page: p } = await konteks(null, { width: 1280, height: 800 });
    await p.goto(B + '/');
    const aktif = () => p.evaluate(() => [...document.querySelectorAll('.hk-slaid')].findIndex((s) => s.classList.contains('aktif')));
    assert.equal(await p.locator('.hk-slaid').count(), 2);
    assert.equal(await aktif(), 0);
    assert.equal(await p.locator('.hk-slaid').nth(1).getAttribute('inert'), '');
    await p.waitForFunction(() => document.querySelectorAll('.hk-slaid')[1].classList.contains('aktif'), null, { timeout: 9000 }); // automatik
    await p.locator('.hk-anak.kanan').click();
    assert.equal(await aktif(), 0);
    await p.locator('.hk-titik button').nth(1).click();
    assert.equal(await aktif(), 1);
    assert.equal(await p.locator('.hk-titik button').nth(1).getAttribute('aria-current'), 'true');
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await ctx.close();
  });

  await langkah('pelawat: Kuliah Haraki LMS. Senarai siri dengan penapis Guru dan Harga (Free/Advance), cari, susun dan paparan grid', async () => {
    const p = pelawat.page;
    await p.goto(B + '/lms/');
    await p.locator('.jalur h1', { hasText: 'Kuliah Haraki LMS' }).waitFor();
    const nama = async () => p.locator('#senaraiLms .baris-kuliah h3').allTextContents();
    assert.deepEqual((await nama()).sort(), ['<img src=x onerror=alert(1)>Tajuk', 'Asas Percuma', 'Fiqh Advance']);
    assert.equal(await p.locator('#bilLms').textContent(), 'Menunjukkan 3 siri');
    assert.equal(await p.locator('.baris-kuliah', { hasText: 'Fiqh Advance' }).locator('.advance').textContent(), 'Advance');
    assert.equal(await p.locator('.baris-kuliah', { hasText: 'Asas Percuma' }).locator('.free').textContent(), 'Free');
    // penapis Harga
    await p.locator('.penapis input[data-tapis=harga][value=ahli]').check();
    assert.equal((await nama()).length, 3, 'penapis hanya berkuat selepas Apply');
    await p.getByRole('button', { name: 'APPLY' }).click();
    assert.deepEqual(await nama(), ['Fiqh Advance']);
    assert.equal(await p.locator('#bilLms').textContent(), 'Menunjukkan 1 daripada 3 siri');
    await p.getByRole('button', { name: 'RESET' }).click();
    assert.equal((await nama()).length, 3);
    await p.locator('.penapis input[data-tapis=harga][value=percuma]').check();
    await p.getByRole('button', { name: 'APPLY' }).click();
    assert.equal((await nama()).length, 2);
    // penapis Guru
    await p.getByRole('button', { name: 'RESET' }).click();
    await p.locator('.penapis input[data-tapis=guru]').check();
    await p.getByRole('button', { name: 'APPLY' }).click();
    assert.equal((await nama()).length, 2, 'dua siri milik Ustaz Guru');
    await p.getByRole('button', { name: 'RESET' }).click();
    // cari, susun, grid
    await p.locator('#cariLms').fill('fiqh');
    assert.deepEqual(await nama(), ['Fiqh Advance']);
    await p.locator('#cariLms').fill('');
    await p.locator('#susunLms').selectOption('nama');
    assert.equal((await nama())[0], '<img src=x onerror=alert(1)>Tajuk');
    await p.locator('[data-act=paparan][data-nilai=grid]').click();
    assert.equal(await p.locator('#senaraiLms.grid').count(), 1);
    assert.deepEqual(dialog, []); // tajuk berisi HTML kekal teks
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'senarai LMS melimpah mendatar');
    await skrin(p, '11-lms-senarai');
  });

  await langkah('pelawat: video siri percuma dimainkan tanpa log masuk', async () => {
    const p = pelawat.page;
    await p.goto(`${B}/lms/#/course/${asas.slug}`);
    await p.getByRole('button', { name: /Selamat datang/ }).click();
    await p.locator(`[data-video="${V.a1}"]`).waitFor();
    await p.getByText('Log masuk untuk menyimpan kemajuan').waitFor();
    assert.equal(await p.locator('.halaman').count() > 0, true); // bekas animasi luncur
  });

  await langkah('pelawat: kuliah berbayar dikunci, ajak log masuk; video_id tiada di halaman atau API', async () => {
    const p = pelawat.page;
    await p.goto(`${B}/lms/#/course/${fiqh.slug}`);
    await p.locator('.lesson-row', { hasText: 'Intro Fiqh' }).getByText('Percuma').waitFor();
    await p.locator('.lesson-row', { hasText: 'Bab 1: Taharah' }).getByText('Advance', { exact: true }).waitFor();
    await p.getByRole('button', { name: /Bab 1: Taharah/ }).click();
    await p.getByText('Video ini untuk pelanggan Advance').waitFor();
    assert.equal(await p.locator('[data-video]').count(), 0);
    tiadaBocor(await p.content(), V.b2);
    tiadaBocor(await (await p.request.get(`${B}/api/subject/${b2.id}`)).text(), V.b2);
    tiadaBocor(await (await p.request.get(`${B}/api/course/${fiqh.slug}`)).text(), ...Object.values(V));
    assert.equal((await p.request.post(`${B}/api/subject/${a1.id}/selesai`)).status(), 401);
    await skrin(p, '11-pelawat-kunci');
  });

  await langkah('pelajar baharu: wajib memilih golongan dahulu; kod salah ditolak; orang awam diteruskan ke halaman asal', async () => {
    const p = pelajar.page;
    await p.goto(`${B}/lms/#/subject/${b1.id}`);
    await p.waitForURL(/#\/golongan$/);
    await p.getByRole('heading', { name: 'Anda siapa?' }).waitFor();
    await p.getByText('Pelajar', { exact: true }).click();
    await p.locator('#kodDaftar').fill('SALAH-123');
    await p.getByRole('button', { name: 'Teruskan' }).click();
    await p.getByText('Kod tidak sah').waitFor();
    await skrin(p, '12a-pilih-golongan');
    await p.getByText('Orang awam', { exact: true }).click();
    await p.getByRole('button', { name: 'Teruskan' }).click();
    await p.waitForURL(new RegExp(`#/subject/${b1.id}$`));
    await p.locator(`[data-video="${V.b1}"]`).waitFor();
  });

  await langkah('pelajar tanpa langganan: pratonton boleh, berbayar ajak langgan dengan emel sendiri', async () => {
    const p = pelajar.page;
    await p.goto(`${B}/lms/#/subject/${b1.id}`);
    await p.locator(`[data-video="${V.b1}"]`).waitFor();
    await p.goto(`${B}/lms/#/subject/${b2.id}`);
    const beli = p.getByRole('link', { name: 'Langgan Advance' });
    await beli.waitFor();
    assert.equal(await beli.getAttribute('href'), BELI);
    await p.getByText(PELAJAR).first().waitFor();
    await p.getByRole('button', { name: 'Saya dah bayar, semak semula' }).waitFor();
    tiadaBocor(await p.content(), V.b2);
    assert.equal((await p.request.post(`${B}/api/subject/${b2.id}/selesai`)).status(), 403);
    await skrin(p, '12-pelajar-langgan');
  });

  await langkah('pelajar (telefon): Dashboard dan Log keluar muncul dalam menu selepas log masuk; tiada limpahan mendatar', async () => {
    const p = pelajar.page;
    await p.goto(B + '/lms/#/dashboard');
    await p.locator('.profil-kepala').waitFor();
    for (const hash of ['#/', '#/dashboard', '#/akaun', `#/course/${asas.slug}`, `#/subject/${a1.id}`]) {
      await p.goto(`${B}/lms/?lebar=${encodeURIComponent(hash)}${hash}`);
      await p.locator('.lms-isi').waitFor(); await p.waitForTimeout(500);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${hash} melimpah mendatar`);
    }
    await p.goto(B + '/lms/#/dashboard');
    await p.locator('#menu-butang').click();
    assert.deepEqual(await p.locator('#menu-nav a:visible, #menu-nav button:visible').allTextContents(), ['Home', 'Kuliah Haraki LMS', 'LMS 1 - Nizam Tarbiyyah PAS', 'LMS 2 - Pengajian Berkitab', 'LMS 3 - Seminar & Bengkel', 'LMS 4 - Ucapan Dasar Presiden PAS', 'Tentang Kami', 'Artikel', 'Aktiviti', 'Dashboard', 'Log keluar']);
    assert.equal(await p.locator('#menu-nav a.aktif').textContent(), 'Dashboard');
    assert.equal(await p.locator('#menu-nav .vis-pelawat:visible').count(), 0);
    await p.locator('#menu-butang').click();
    await p.locator('.menu-dash').getByRole('link', { name: 'Akaun dan Kod Kelas' }).click();
    await p.getByText('Maklumat akaun').waitFor();
    assert.equal(await p.locator('[data-pasang]').isVisible(), false); // belum ada isyarat pasang
    await skrin(p, '12b-akaun-telefon');
  });

  await langkah('pelajar: video tamat menanda khatam secara automatik; kemajuan dikemas kini di semua skrin', async () => {
    const p = pelajar.page;
    await p.goto(`${B}/lms/#/subject/${a1.id}`);
    await p.locator(`[data-video="${V.a1}"]`).waitFor();
    await p.evaluate(() => window.__tamatkan());
    await p.locator('#kotak-selesai').getByText('Selesai').waitFor();
    await p.getByRole('link', { name: /Seterusnya/ }).click();
    await p.locator(`[data-video="${V.a2}"]`).waitFor();
    await p.locator('.lesson-row.selesai', { hasText: 'Selamat datang' }).waitFor();
    await p.goto(`${B}/lms/#/course/${asas.slug}`);
    await p.getByText('1 daripada 2 selesai').waitFor();
    await p.goto(B + '/lms/#/dashboard');
    const baris = p.locator('.baris-saya', { hasText: 'Asas Percuma' });
    await baris.getByText('1 daripada 2 kuliah').waitFor();
    assert.equal(await baris.locator('.pct-s').textContent(), '50%');
    await p.locator('.kad-stat div', { hasText: 'Sedang ditonton' }).getByText('1', { exact: true }).waitFor();
    await p.getByRole('tab', { name: 'Khatam' }).click();
    await p.getByText('Tiada siri dalam kategori ini.').waitFor();
    await p.getByRole('tab', { name: 'Sedang ditonton' }).click();
    assert.equal(await p.locator('.baris-saya:visible').count(), 1);
    await skrin(p, '13-pelajar-dashboard');
  });

  await langkah('pelanggan Advance: video berbayar dimainkan, tandakan khatam, tiada ajakan langgan', async () => {
    const p = ahli.page;
    await p.goto(`${B}/lms/#/subject/${b2.id}`);
    await p.locator(`[data-video="${V.b2}"]`).waitFor();
    await p.getByRole('button', { name: 'Tandakan selesai' }).click();
    await p.locator('#kotak-selesai').getByText('Selesai').waitFor();
    await p.getByRole('link', { name: /Sebelum/ }).click();
    await p.locator(`[data-video="${V.b1}"]`).waitFor();
    await p.goto(B + '/lms/#/dashboard');
    await p.locator('.profil-kepala', { hasText: 'Ahmad' }).getByText('Pelanggan Advance').waitFor();
    assert.equal(await p.getByRole('link', { name: 'Langgan Advance' }).count(), 0);
    await skrin(p, '14-ahli-dashboard');
  });

  await langkah('pelanggan: halaman akaun menunjukkan Aktif hingga tarikh tamat', async () => {
    const p = ahli.page;
    await p.goto(B + '/lms/#/akaun');
    await p.getByText(`Aktif hingga ${tamatAhli}`).waitFor();
  });

  await langkah('nota PDF: pelanggan boleh buka dan muat turun; bukan pelanggan dan pelawat tidak', async () => {
    const p = ahli.page;
    await p.goto(`${B}/lms/#/subject/${b2.id}`);
    await p.locator(`[data-video="${V.b2}"]`).waitFor();
    await p.getByRole('tab', { name: 'Nota PDF (1)' }).click();
    await p.locator('.nota-row', { hasText: 'Nota Taharah.pdf' }).waitFor();
    assert.equal(await p.locator('[data-pane=huraian]').isVisible(), false);
    const pautan = await p.locator('.nota-row').getAttribute('href');
    assert.equal(pautan, `/api/nota/${notaBerbayar.id}`);
    const r = await p.request.get(B + pautan);
    assert.equal(r.status(), 200);
    assert.equal(r.headers()['content-type'], 'application/pdf');
    assert.deepEqual(await r.body(), PDF);
    await skrin(p, '18-ahli-nota');
    // pelajar tanpa langganan: nampak bilangan sahaja, tiada nama atau pautan, muat turun 403
    const q = pelajar.page;
    await q.goto(`${B}/lms/#/subject/${b2.id}`);
    await q.getByRole('tab', { name: 'Nota PDF (1)' }).click();
    await q.getByText('Nota ini untuk pelanggan Advance').waitFor();
    assert.equal(await q.locator('.nota-row').count(), 0);
    assert.equal(await q.getByText('Nota Taharah').count(), 0);
    assert.equal((await q.request.get(B + pautan)).status(), 403);
    // pelawat: kuliah percuma ada nota tetapi mesti log masuk dahulu
    const v = pelawat.page;
    await v.goto(`${B}/lms/#/subject/${a1.id}`);
    await v.getByRole('tab', { name: 'Nota PDF (1)' }).click();
    await v.getByText('untuk muat turun').waitFor();
    assert.equal(await v.locator('.nota-row').count(), 0);
    assert.equal((await v.request.get(B + pautan)).status(), 401);
    // nota subject draf tidak wujud untuk sesiapa
    assert.equal((await p.request.get(`${B}/api/nota/${notaBerbayar.id + 2}`)).status(), 404);
  });

  await langkah('kuliah draf dan siri draf tidak dijumpai, walaupun untuk pelanggan', async () => {
    const p = ahli.page;
    await p.goto(`${B}/lms/#/subject/${b3.id}`);
    await p.getByText('tidak dijumpai atau belum diterbitkan').waitFor();
    await p.goto(`${B}/lms/#/course/${rahsia.slug}`);
    await p.getByText('tidak dijumpai atau belum diterbitkan').waitFor();
    tiadaBocor(await p.content(), V.b3, V.r1);
  });

  await langkah('tajuk berisi HTML dipaparkan sebagai teks (tiada XSS) di laman utama dan siri', async () => {
    const p = pelawat.page;
    await p.goto(B + '/lms/#/');
    await p.getByText('<img src=x onerror=alert(1)>Tajuk').first().waitFor();
    await p.goto(`${B}/lms/#/course/${xss.slug}`);
    await p.getByText('<script>alert(2)</script>').waitFor();
    assert.equal(await p.locator('#akar img').count(), 0);
    assert.deepEqual(dialog, []);
  });

  await langkah('desktop: laman awam dan halaman kuliah dengan senarai di sisi', async () => {
    const d = await konteks(token.pelajar, { width: 1280, height: 800 });
    await d.page.goto(`${B}/lms/#/subject/${a2.id}`);
    await d.page.locator(`[data-video="${V.a2}"]`).waitFor();
    await d.page.locator('.lesson-side .lesson-row.active', { hasText: 'Adab menuntut ilmu' }).waitFor();
    assert.equal(await d.page.locator('#menu-butang').isVisible(), false); // hamburger hanya di telefon
    assert.ok(await d.page.locator('#menu-nav').isVisible());
    await skrin(d.page, '15-desktop-kuliah');
    const v = await konteks(null, { width: 1280, height: 800 });
    await v.page.goto(B + '/');
    await v.page.getByRole('heading', { name: /Menuntut ilmu tanpa terikat/ }).waitFor();
    await skrin(v.page, '16-desktop-utama');
    await v.page.goto(B + '/lms/#/masuk');
    await v.page.locator('.kad-masuk h2', { hasText: 'Log masuk' }).waitFor();
    await skrin(v.page, '17-desktop-masuk');
    await d.ctx.close(); await v.ctx.close();
  });

  await langkah('PWA: manifest sah dengan ikon, service worker didaftar dan tidak mencache API', async () => {
    const ctx = await pelayar.newContext();
    await ctx.route('**/*', (r) => (r.request().url().startsWith(B) ? r.continue() : r.abort()));
    const p = await ctx.newPage();
    const m = await (await p.request.get(B + '/manifest.webmanifest')).json();
    assert.deepEqual([m.name, m.display, m.start_url], ['Kuliah Haraki', 'standalone', '/lms/']);
    assert.equal((await p.request.get(B + '/manifest.webmanifest')).headers()['access-control-allow-origin'], '*'); // semakan domain utama (index.html)
    assert.deepEqual([m.id, m.scope, m.categories], ['/', '/', ['education']]);
    assert.deepEqual(m.shortcuts.map((x) => x.url), ['/lms/#/dashboard', '/artikel', '/lms/#/akaun']);
    for (const f of ['/rangka.js', '/situs.css', '/app.js', '/lms/']) assert.equal((await p.request.get(B + f)).status(), 200, f);
    assert.match(await (await p.request.get(B + '/sw.js')).text(), /\/rangka\.js/); // disimpan awal
    for (const ikon of m.icons) {
      const r = await p.request.get(B + ikon.src);
      assert.equal(r.status(), 200, ikon.src);
      assert.equal(r.headers()['content-type'], 'image/png');
    }
    assert.ok(m.icons.some((i) => i.purpose === 'maskable' && i.sizes === '512x512'));
    const sw = await p.request.get(B + '/sw.js');
    assert.equal(sw.status(), 200);
    assert.match(await sw.text(), /TIDAK_DICACHE = \/\^\\\/\(api\|auth\|bcl\|admin\)\\\//);
    await p.goto(B + '/lms/');
    const skop = await p.evaluate(async () => (await navigator.serviceWorker.ready).scope);
    assert.equal(skop, B + '/');
    await ctx.close();
  });

  await langkah('golongan: awam tidak nampak course pelajar / ahli; kod pelajar membuka, ahli kekal tersembunyi', async () => {
    const cPelajar = await post('course', { tajuk: 'Tafsir Kelas Pelajar', akses: 'percuma', golongan: 'pelajar', status: 'terbit' });
    const sPelajar = await post(`course/${cPelajar.id}/subject`, { tajuk: 'Tafsir 1', video: 'ggggggggggg', status: 'terbit' });
    const cAhli = await post('course', { tajuk: 'Usrah Ahli Dalaman', akses: 'percuma', golongan: 'ahli', status: 'terbit' });
    const [kod] = await post('kod', { golongan: 'pelajar', label: 'Kelas E2E', had_guna: 1 });
    const p = pelajar.page;
    assert.equal((await p.request.get(`${B}/api/course/${cPelajar.slug}`)).status(), 404, 'awam tidak nampak course pelajar');
    assert.equal((await p.request.get(`${B}/api/course/${cAhli.slug}`)).status(), 404, 'awam tidak nampak course ahli');
    await p.goto(`${B}/lms/#/`);
    await p.locator('.course-card, .kad-course, [data-course]').first().waitFor().catch(() => {});
    tiadaBocor(await p.content(), 'Tafsir Kelas Pelajar');
    await p.goto(`${B}/lms/#/akaun`);
    await p.locator('#kodAkaun').fill(kod.kod_papar.toLowerCase());
    await p.getByRole('button', { name: 'Guna kod' }).click();
    await p.getByText(/Golongan: Pelajar hingga/).waitFor();
    await skrin(p, '19-akaun-golongan');
    await p.goto(`${B}/lms/#/subject/${sPelajar.id}`);
    await p.locator('[data-video="ggggggggggg"]').waitFor();
    assert.equal((await p.request.get(`${B}/api/course/${cAhli.slug}`)).status(), 404, 'pelajar tidak nampak course ahli');
    // kod sekali guna: orang lain ditolak
    const r = await ahli.page.request.post(`${B}/api/golongan`, { data: { kod: kod.kod } });
    assert.equal(r.status(), 400);
  });

  await langkah('kod course: admin cipta kod untuk Tanfiz sahaja di panel; pemegang kod nampak silibus tetapi perlu langganan; orang lain tidak nampak', async () => {
    const cT = await post('course', { tajuk: 'Tanfiz Satu E2E', akses: 'ahli', golongan: 'kod', status: 'terbit' });
    await post(`course/${cT.id}/subject`, { tajuk: 'Tanfiz Kuliah Pertama', video: 'tttttttttt1', status: 'terbit' });
    const { ctx: ca, page: a } = await konteks(token.admin, { width: 1280, height: 900 });
    await a.goto(`${B}/panel/#/kod`);
    await a.locator('#kgolongan').selectOption('kursus');
    const kotak = a.locator('[data-pilih-kursus]');
    await kotak.waitFor();
    await kotak.getByLabel(/Tanfiz Satu E2E/).check();
    await a.locator('#kkod').fill('TANFIZE2E');
    await a.getByRole('button', { name: 'Cipta kod' }).click();
    await a.getByText('1 kod dicipta.').waitFor();
    await a.getByText('Membuka: Tanfiz Satu E2E').waitFor();
    await skrin(a, '19b-panel-kod-course');
    await ca.close();
    const p = pelajar.page;
    assert.equal((await p.request.get(`${B}/api/course/${cT.slug}`)).status(), 404, 'sebelum kod: tidak nampak');
    await p.goto(`${B}/lms/#/akaun`);
    await p.locator('#kodAkaun').fill('tanfiz-e2e');
    await p.getByRole('button', { name: 'Guna kod' }).click();
    await p.locator('.row-item', { hasText: 'Tanfiz Satu E2E' }).waitFor();
    await p.goto(`${B}/lms/#/course/${cT.slug}`);
    await p.getByText('Tanfiz Kuliah Pertama').first().waitFor();
    tiadaBocor(await p.content(), 'tttttttttt1');
    const d = await (await p.request.get(`${B}/api/course/${cT.slug}`)).json();
    assert.equal(d.subject[0].boleh_tonton, false, 'perlu langganan untuk menonton');
    assert.equal((await ahli.page.request.get(`${B}/api/course/${cT.slug}`)).status(), 404, 'ahli tanpa kod tidak nampak');
  });

  await langkah('sijil: khatam semua kuliah siri, tulis nama, sijil dikeluarkan dan halaman pengesahan boleh dibuka tanpa log masuk', async () => {
    const p = pelajar.page;
    for (const s of [a1, a2]) assert.equal((await p.request.post(`${B}/api/subject/${s.id}/selesai`)).status(), 200);
    await p.goto(`${B}/lms/#/course/${asas.slug}`);
    const kad = p.locator('.kad-sijil');
    await kad.getByText('Tahniah, anda telah khatam siri ini').waitFor();
    await kad.locator('#namaSijil').fill('Nur Aminah binti Ali');
    await kad.getByRole('button', { name: 'Dapatkan sijil' }).click();
    const lihat = p.getByRole('link', { name: 'Lihat sijil' });
    await lihat.waitFor();
    const href = await lihat.getAttribute('href');
    await p.goto(`${B}/lms/#/akaun`);
    await p.getByRole('heading', { name: 'Sijil saya' }).waitFor();
    await p.getByText('Asas Percuma').first().waitFor();
    const { ctx: cv, page: v } = await konteks(null, { width: 1280, height: 900 });
    await v.goto(B + href);
    await v.getByText('Sijil ini sah.').waitFor();
    await v.locator('.nama', { hasText: 'Nur Aminah binti Ali' }).waitFor();
    await v.locator('.course', { hasText: 'Asas Percuma' }).waitFor();
    await skrin(v, '20-sijil');
    await cv.close();
  });

  await langkah('tiada ralat JavaScript dalam mana-mana sesi', async () => {
    assert.deepEqual(ralatHalaman, []);
  });

  console.log(`\n# lulus ${lulus}`);
} catch (e) {
  console.error('GAGAL selepas', lulus, 'langkah:', e.message);
  process.exitCode = 1;
} finally {
  await pelayar.close();
  henti();
}
