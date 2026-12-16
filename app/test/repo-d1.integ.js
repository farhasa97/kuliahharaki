// Ujian integrasi SQL repoD1 terhadap D1 tempatan (SQLite workerd) melalui wrangler getPlatformProxy.
// Jalankan: npm run test:d1. Tiada rangkaian luar; pangkalan data sementara, tidak disimpan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getPlatformProxy } from 'wrangler';
import { repoD1 } from '../src/repo.js';

const proksi = await getPlatformProxy({ configPath: 'wrangler.toml', persist: false });
const db = proksi.env.DB;
const sql = ['migrations/0001_skema.sql', 'migrations/0002_video.sql', 'migrations/0003_kandungan.sql', 'migrations/0004_nota.sql', 'migrations/0005_tetapan.sql', 'migrations/0006_artikel.sql', 'migrations/0007_guru.sql', 'migrations/0008_artikel_gambar.sql', 'migrations/0009_soalan.sql', 'migrations/0010_golongan_pengguna_sijil.sql', 'migrations/0011_artikel_jenis.sql', 'migrations/0012_program.sql', 'migrations/0013_kod_course.sql'].map((f) => readFileSync(f, 'utf8')).join(';').replace(/--[^\n]*/g, '');
await db.batch(sql.split(';').map((s) => s.trim()).filter(Boolean).map((s) => db.prepare(s)));
const repo = repoD1(db);
test.after(() => proksi.dispose());

test('tuntut sekali sahaja, lepas boleh dituntut semula, tolak kekal', async () => {
  assert.equal(await repo.tuntutBayaran('R1', 'O1', 't'), true);
  assert.equal(await repo.tuntutBayaran('R1', 'O1', 't'), false);
  await repo.lepaskanBayaran('R1');
  assert.equal(await repo.tuntutBayaran('R1', 'O1', 't'), true);
  await repo.tolakBayaran('R1', 'belum-dibayar', { emel: 'x@y.my' });
  await repo.lepaskanBayaran('R1'); // tidak memadam yang sudah ditolak
  assert.equal(await repo.tuntutBayaran('R1', 'O1', 't'), false);
  const b = (await repo.senaraiBayaran()).find((r) => r.rujukan_bcl === 'R1');
  assert.equal(b.status, 'ditolak'); assert.equal(b.sebab, 'belum-dibayar'); assert.equal(b.emel, 'x@y.my');
});

test('selesaikanBayaran: upsert langganan dan kemas kini bayaran dalam satu batch', async () => {
  await repo.tuntutBayaran('R2', 'O2', 't');
  await repo.selesaikanBayaran('R2', { emel: 'a@gmail.com', bulan: 1, jumlah_sen: 1000, masa: 't1',
    langganan: { pelan: 'bulanan', tarikh_tamat: '2026-12-02', hari_labuh: 2 } });
  await repo.tuntutBayaran('R3', 'O3', 't');
  await repo.selesaikanBayaran('R3', { emel: 'a@gmail.com', bulan: 12, jumlah_sen: 10000, masa: 't2',
    langganan: { pelan: 'tahunan', tarikh_tamat: '2027-12-02', hari_labuh: 2 } });
  const l = await repo.langganan('a@gmail.com');
  assert.equal(l.tarikh_tamat, '2027-12-02'); assert.equal(l.pelan, 'tahunan'); assert.equal(l.dikemas_kini_pada, 't2');
  const b = (await repo.senaraiBayaran()).find((r) => r.rujukan_bcl === 'R3');
  assert.equal(b.status, 'diproses'); assert.equal(b.jumlah_sen, 10000); assert.equal(b.tarikh_tamat_baru, '2027-12-02');
});

test('simpanPengguna: cipta, kemas kini sub/nama, admin tidak diturunkan', async () => {
  const p1 = await repo.simpanPengguna({ emel: 'u@gmail.com', sub: 's1', nama: 'U', peranan: undefined }, 't');
  assert.equal(p1.peranan, 'pelajar');
  const p2 = await repo.simpanPengguna({ emel: 'u@gmail.com', sub: 's2', nama: null, peranan: 'admin' }, 't');
  assert.equal(p2.id, p1.id); assert.equal(p2.google_sub, 's2'); assert.equal(p2.nama, 'U'); assert.equal(p2.peranan, 'admin');
  const p3 = await repo.simpanPengguna({ emel: 'u@gmail.com', sub: 's2', nama: 'U2' }, 't');
  assert.equal(p3.peranan, 'admin'); assert.equal(p3.nama, 'U2');
});

test('sesi: aktif sebelum tamat, tiada selepas tamat atau dipadam', async () => {
  const p = await repo.simpanPengguna({ emel: 's@gmail.com', sub: 'x', nama: 'S' }, 't');
  await repo.ciptaSesi('h1', p.id, '2026-12-01T00:00:00.000Z');
  assert.equal((await repo.penggunaDariSesi('h1', '2026-11-30T00:00:00.000Z')).emel, 's@gmail.com');
  assert.equal(await repo.penggunaDariSesi('h1', '2026-12-02T00:00:00.000Z'), null);
  await repo.padamSesi('h1');
  assert.equal(await repo.penggunaDariSesi('h1', '2026-11-30T00:00:00.000Z'), null);
});

test('admin: tetapkan, senarai, padam langganan', async () => {
  await repo.tetapkanLangganan('m@gmail.com', { pelan: 'manual', tarikh_tamat: '2027-01-31', hari_labuh: 31 }, 't');
  assert.ok((await repo.senaraiLangganan()).some((l) => l.emel === 'm@gmail.com'));
  await repo.padamLangganan('m@gmail.com');
  assert.equal(await repo.langganan('m@gmail.com'), null);
});

// ---- pesanan video: SQL sebenar, termasuk tuntutan atomik dengan changes() = 1 ----
const aksesBaru = [{ subject_id: 1, tarikh_tamat: '2026-12-05', hari_labuh: 5 }, { subject_id: 2, tarikh_tamat: '2026-12-05', hari_labuh: 5 }];

test('simpanPesanan, pesanan, itemPesanan dan nombor bertembung ditolak', async () => {
  await repo.simpanPesanan({ order_number: 'KHA1', emel: 'v@gmail.com', jumlah_sen: 400, saluran: 'qr', dicipta_pada: 't' },
    [{ subject_id: 2, harga_sen: 200 }, { subject_id: 1, harga_sen: 200 }]);
  const p = await repo.pesanan('KHA1');
  assert.deepEqual([p.status, p.jumlah_sen, p.saluran, p.dibayar_pada], ['menunggu', 400, 'qr', null]);
  assert.deepEqual(await repo.itemPesanan('KHA1'), [{ subject_id: 1, harga_sen: 200 }, { subject_id: 2, harga_sen: 200 }]);
  await assert.rejects(repo.simpanPesanan({ order_number: 'KHA1', emel: 'x@y.my', jumlah_sen: 1, dicipta_pada: 't' }, []));
  assert.equal(await repo.pesanan('TIADA'), null);
});

test('bayarPesanan: permintaan pertama menuntut dan melanjut akses', async () => {
  assert.equal(await repo.bayarPesanan('KHA1', 'v@gmail.com', aksesBaru, 't1'), true);
  assert.equal((await repo.pesanan('KHA1')).status, 'dibayar');
  assert.equal((await repo.pesanan('KHA1')).dibayar_pada, 't1');
  const a = await repo.aksesVideoBanyak('v@gmail.com', [1, 2, 3]);
  assert.deepEqual(a.map((x) => [x.subject_id, x.tarikh_tamat, x.hari_labuh]), [[1, '2026-12-05', 5], [2, '2026-12-05', 5]]);
});

test('bayarPesanan: permintaan kedua tidak menuntut dan TIDAK mengubah akses (changes() = 0)', async () => {
  const lain = [{ subject_id: 1, tarikh_tamat: '2027-06-30', hari_labuh: 30 }, { subject_id: 2, tarikh_tamat: '2027-06-30', hari_labuh: 30 }];
  assert.equal(await repo.bayarPesanan('KHA1', 'v@gmail.com', lain, 't2'), false);
  const a = await repo.aksesVideoBanyak('v@gmail.com', [1, 2]);
  assert.deepEqual(a.map((x) => x.tarikh_tamat), ['2026-12-05', '2026-12-05']);
  assert.equal((await repo.pesanan('KHA1')).dibayar_pada, 't1');
});

test('bayarPesanan: pesanan tidak wujud tidak memasukkan akses', async () => {
  assert.equal(await repo.bayarPesanan('TIADA', 'z@gmail.com', aksesBaru, 't'), false);
  assert.deepEqual(await repo.aksesVideoBanyak('z@gmail.com', [1, 2]), []);
});

test('bayarPesanan: pesanan gagal tidak dituntut; tamat_masa dituntut', async () => {
  await repo.simpanPesanan({ order_number: 'KHG', emel: 'g@gmail.com', jumlah_sen: 200, dicipta_pada: 't' }, [{ subject_id: 1, harga_sen: 200 }]);
  await db.prepare(`UPDATE pesanan SET status = 'gagal' WHERE order_number = 'KHG'`).run();
  assert.equal(await repo.bayarPesanan('KHG', 'g@gmail.com', aksesBaru.slice(0, 1), 't'), false);
  assert.deepEqual(await repo.aksesVideoBanyak('g@gmail.com', [1]), []);
  await repo.simpanPesanan({ order_number: 'KHT', emel: 't@gmail.com', jumlah_sen: 200, dicipta_pada: 't' }, [{ subject_id: 1, harga_sen: 200 }]);
  await db.prepare(`UPDATE pesanan SET status = 'tamat_masa' WHERE order_number = 'KHT'`).run();
  assert.equal(await repo.bayarPesanan('KHT', 't@gmail.com', aksesBaru.slice(0, 1), 't'), true);
});

test('bayarPesanan: akses sedia ada dilanjutkan (upsert), akses lain pengguna tidak disentuh', async () => {
  await repo.simpanPesanan({ order_number: 'KHU', emel: 'u2@gmail.com', jumlah_sen: 200, dicipta_pada: 't' }, [{ subject_id: 1, harga_sen: 200 }]);
  await db.prepare(`INSERT INTO akses_video (emel, subject_id, tarikh_tamat, hari_labuh, dikemas_kini_pada) VALUES ('u2@gmail.com', 1, '2026-11-20', 20, 'x'), ('u2@gmail.com', 7, '2026-11-25', 25, 'x')`).run();
  assert.equal(await repo.bayarPesanan('KHU', 'u2@gmail.com', [{ subject_id: 1, tarikh_tamat: '2026-12-20', hari_labuh: 20 }], 't3'), true);
  const a = await repo.aksesVideoSaya('u2@gmail.com');
  assert.deepEqual(a.map((x) => [x.subject_id, x.tarikh_tamat]).sort(), [[1, '2026-12-20'], [7, '2026-11-25']]);
});

test('bayarPesanan: sehingga 20 item dalam satu batch', async () => {
  const ids = Array.from({ length: 20 }, (_, i) => i + 100);
  await repo.simpanPesanan({ order_number: 'KH20', emel: 'b@gmail.com', jumlah_sen: 4000, dicipta_pada: 't' }, ids.map((id) => ({ subject_id: id, harga_sen: 200 })));
  const akses = ids.map((id) => ({ subject_id: id, tarikh_tamat: '2026-12-05', hari_labuh: 5 }));
  assert.equal(await repo.bayarPesanan('KH20', 'b@gmail.com', akses, 't'), true);
  assert.equal((await repo.aksesVideoSaya('b@gmail.com')).length, 20);
  assert.equal((await repo.aksesVideoBanyak('b@gmail.com', ids)).length, 20);
});

// ---- kandungan: SQL sebenar ----
test('course: cipta, urutan automatik, slug unik, penapis draf', async () => {
  const a = await repo.ciptaCourse({ tajuk: 'Fiqh', slug: await repo.slugUnik('fiqh'), akses: 'ahli', status: 'terbit' }, 't');
  const b = await repo.ciptaCourse({ tajuk: 'Fiqh 2', slug: await repo.slugUnik('fiqh'), akses: 'percuma', status: 'draf', huraian: 'h' }, 't');
  assert.deepEqual([a.slug, b.slug, b.urutan - a.urutan], ['fiqh', 'fiqh-2', 1]);
  assert.equal((await repo.courseDariSlug('fiqh-2')).id, b.id);
  assert.deepEqual((await repo.senaraiCourse()).map((c) => c.slug), ['fiqh']);
  assert.deepEqual((await repo.senaraiCourse({ termasukDraf: true })).map((c) => c.slug), ['fiqh', 'fiqh-2']);
  await assert.rejects(repo.ciptaCourse({ tajuk: 'X', slug: 'fiqh', akses: 'ahli', status: 'draf' }, 't')); // slug UNIQUE
});

test('course: kemas kini hanya lajur dibenarkan (slug dan id tidak boleh ditukar)', async () => {
  const c = await repo.courseDariSlug('fiqh');
  const u = await repo.kemaskiniCourse(c.id, { tajuk: 'Fiqh Asas', slug: 'dirampas', id: 9999, status: 'draf' }, 't2');
  assert.deepEqual([u.tajuk, u.slug, u.id, u.status, u.dikemas_kini_pada], ['Fiqh Asas', 'fiqh', c.id, 'draf', 't2']);
  assert.equal((await repo.kemaskiniCourse(c.id, {}, 't3')).tajuk, 'Fiqh Asas');
  await repo.kemaskiniCourse(c.id, { status: 'terbit' }, 't');
});

test('subject: cipta, urutan automatik, kunci asing menolak course tiada, kiraan dalam senarai course', async () => {
  const c = await repo.courseDariSlug('fiqh');
  const s1 = await repo.ciptaSubject(c.id, { tajuk: 'Intro', video_id: 'dQw4w9WgXcQ', pratonton: 1, status: 'terbit' }, 't');
  const s2 = await repo.ciptaSubject(c.id, { tajuk: 'Bab 1' }, 't');
  assert.deepEqual([s1.urutan, s2.urutan, s1.pratonton, s2.status, s2.video_id, s1.video_sumber], [1, 2, 1, 'draf', null, 'youtube']);
  await assert.rejects(repo.ciptaSubject(987654, { tajuk: 'Yatim' }, 't'));
  assert.equal(await repo.bilanganSubject(c.id), 2);
  assert.deepEqual((await repo.senaraiSubject(c.id)).map((s) => s.tajuk), ['Intro']);
  assert.deepEqual((await repo.senaraiSubject(c.id, { termasukDraf: true })).map((s) => s.tajuk), ['Intro', 'Bab 1']);
  const dalamSenarai = (await repo.senaraiCourse()).find((x) => x.id === c.id);
  assert.deepEqual([dalamSenarai.bil_subject, dalamSenarai.bil_subject_terbit], [2, 1]);
});

test('subject: kemas kini lajur dibenarkan sahaja, course_id tidak boleh dipindah', async () => {
  const c = await repo.courseDariSlug('fiqh');
  const s = (await repo.senaraiSubject(c.id, { termasukDraf: true }))[1];
  const u = await repo.kemaskiniSubject(s.id, { tajuk: 'Bab 1 (baru)', video_id: 'abcdefghijk', status: 'terbit', course_id: 12345, urutan: 5 }, 't9');
  assert.deepEqual([u.tajuk, u.video_id, u.status, u.course_id, u.urutan], ['Bab 1 (baru)', 'abcdefghijk', 'terbit', c.id, 5]);
});

test('padamSubject memadam progress yang merujuknya dalam satu batch (kunci asing)', async () => {
  const c = await repo.courseDariSlug('fiqh');
  const s = await repo.ciptaSubject(c.id, { tajuk: 'Akan dipadam' }, 't');
  const p = await repo.simpanPengguna({ emel: 'prog@gmail.com', sub: 'sp', nama: 'P' }, 't');
  await db.prepare('INSERT INTO progress (pengguna_id, subject_id, selesai_pada) VALUES (?, ?, ?)').bind(p.id, s.id, 't').run();
  await assert.rejects(db.prepare('INSERT INTO progress (pengguna_id, subject_id, selesai_pada) VALUES (?, ?, ?)').bind(p.id, s.id, 't').run()); // PK pasangan
  await repo.padamSubject(s.id);
  assert.equal(await repo.subjectDariId(s.id), null);
  assert.equal((await db.prepare('SELECT COUNT(*) AS c FROM progress WHERE subject_id = ?').bind(s.id).first()).c, 0);
});

test('padamCourse dengan subject ditolak oleh kunci asing; course kosong boleh dipadam', async () => {
  const c = await repo.courseDariSlug('fiqh');
  await assert.rejects(repo.padamCourse(c.id));
  const kosong = await repo.ciptaCourse({ tajuk: 'Kosong', slug: 'kosong', akses: 'ahli', status: 'draf' }, 't');
  await repo.padamCourse(kosong.id);
  assert.equal(await repo.courseDariId(kosong.id), null);
});

// ---- progress: SQL sebenar ----
test('progress: tanda selesai idempoten, kiraan hanya subject terbit, dikumpul ikut course', async () => {
  const p = await repo.simpanPengguna({ emel: 'kemajuan@gmail.com', sub: 'km', nama: 'K' }, 't');
  const c1 = await repo.ciptaCourse({ tajuk: 'P1', slug: 'p1', akses: 'percuma', status: 'terbit' }, 't');
  const c2 = await repo.ciptaCourse({ tajuk: 'P2', slug: 'p2', akses: 'ahli', status: 'terbit' }, 't');
  const a = await repo.ciptaSubject(c1.id, { tajuk: 'a', video_id: 'aaaaaaaaaaa', status: 'terbit' }, 't');
  const b = await repo.ciptaSubject(c1.id, { tajuk: 'b', video_id: 'bbbbbbbbbbb', status: 'terbit' }, 't');
  const c = await repo.ciptaSubject(c2.id, { tajuk: 'c', video_id: 'ccccccccccc', status: 'terbit' }, 't');
  await repo.tandaSelesai(p.id, a.id, 't1');
  await repo.tandaSelesai(p.id, a.id, 't2'); // ulang: diabaikan
  await repo.tandaSelesai(p.id, b.id, 't1');
  await repo.tandaSelesai(p.id, c.id, 't1');
  assert.deepEqual((await repo.subjectSelesai(p.id)).sort((x, y) => x - y), [a.id, b.id, c.id]);
  assert.equal((await db.prepare('SELECT selesai_pada FROM progress WHERE pengguna_id = ? AND subject_id = ?').bind(p.id, a.id).first()).selesai_pada, 't1');
  const kira = async () => Object.fromEntries((await repo.kiraanSelesai(p.id)).map((r) => [r.course_id, r.bil]));
  assert.deepEqual(await kira(), { [c1.id]: 2, [c2.id]: 1 });
  await repo.kemaskiniSubject(b.id, { status: 'draf' }, 't'); // subject ditarik balik tidak dikira
  assert.deepEqual(await kira(), { [c1.id]: 1, [c2.id]: 1 });
  await assert.rejects(repo.tandaSelesai(p.id, 987654, 't')); // kunci asing subject
});

test('artikel: cipta, slug unik, senarai tanpa isi, penapis draf, kemas kini lajur dibenarkan, padam', async () => {
  const a = await repo.ciptaArtikel({ slug: 'uji', tajuk: 'Uji', ringkasan: 'r', isi: 'satu dua', bil_perkataan: 2, status: 'terbit' }, '2026-11-07T00:00:00.000Z');
  const d = await repo.ciptaArtikel({ slug: 'draf', tajuk: 'Draf' }, '2026-11-08T00:00:00.000Z');
  await assert.rejects(repo.ciptaArtikel({ slug: 'uji', tajuk: 'Salinan' }, 't')); // slug unik
  assert.equal(await repo.slugArtikelUnik('uji'), 'uji-2');
  assert.equal(a.diterbit_pada, '2026-11-07T00:00:00.000Z'); assert.equal(d.diterbit_pada, null);
  assert.deepEqual((await repo.senaraiArtikel()).map((x) => x.slug), ['uji']);
  const semua = await repo.senaraiArtikel({ termasukDraf: true });
  assert.deepEqual(semua.map((x) => x.slug), ['draf', 'uji']);
  assert.ok(!('isi' in semua[0]), 'senarai tidak memuatkan isi');
  const k = await repo.kemaskiniArtikel(d.id, { tajuk: 'Draf 2', id: 999, dicipta_pada: 'x' }, 't9');
  assert.deepEqual([k.id, k.tajuk, k.dicipta_pada, k.dikemas_kini_pada], [d.id, 'Draf 2', '2026-11-08T00:00:00.000Z', 't9']);
  assert.equal((await repo.artikelDariSlug('uji')).id, a.id);
  await repo.padamArtikel(d.id);
  assert.equal(await repo.artikelDariId(d.id), null);
});

test('tetapan: simpan, timpa, nilai kosong memadam baris', async () => {
  await repo.simpanTetapan({ nama: 'A', tagline: 'B' });
  await repo.simpanTetapan({ nama: 'A2', tagline: '' });
  assert.deepEqual((await repo.semuaTetapan()).sort((x, y) => x.kunci.localeCompare(y.kunci)), [{ kunci: 'nama', nilai: 'A2' }]);
  await repo.simpanTetapan({});
});

test('nota: cipta, senarai tanpa kunci, kunci unik, kunci asing, dipadam bersama subject', async () => {
  const c = await repo.ciptaCourse({ tajuk: 'N', slug: 'n-nota', akses: 'ahli', status: 'terbit' }, 't');
  const s1 = await repo.ciptaSubject(c.id, { tajuk: 'n1', video_id: 'nnnnnnnnnnn', status: 'terbit' }, 't');
  const n1 = await repo.ciptaNota(s1.id, { nama: 'a.pdf', kunci: 'nota/x/1.pdf', saiz: 10 }, 't1');
  await repo.ciptaNota(s1.id, { nama: 'b.pdf', kunci: 'nota/x/2.pdf', saiz: 20 }, 't2');
  assert.deepEqual(await repo.senaraiNota(s1.id), [{ id: n1.id, nama: 'a.pdf', saiz: 10, status: 'terbit' }, { id: n1.id + 1, nama: 'b.pdf', saiz: 20, status: 'terbit' }]);
  assert.deepEqual((await repo.kunciNota(s1.id)).sort(), ['nota/x/1.pdf', 'nota/x/2.pdf']);
  assert.equal((await repo.notaDariId(n1.id)).kunci, 'nota/x/1.pdf');
  assert.equal(await repo.notaDariId(null), null);
  await assert.rejects(repo.ciptaNota(s1.id, { nama: 'c.pdf', kunci: 'nota/x/1.pdf', saiz: 1 }, 't')); // kunci unik
  await assert.rejects(repo.ciptaNota(987654, { nama: 'c.pdf', kunci: 'nota/x/9.pdf', saiz: 1 }, 't')); // kunci asing
  await repo.padamNota(n1.id);
  assert.equal((await repo.senaraiNota(s1.id)).length, 1);
  await repo.padamSubject(s1.id); // nota dipadam dalam batch yang sama, tidak dihalang kunci asing
  assert.deepEqual(await repo.senaraiNota(s1.id), []);
});

test('guru dan kelulusan: guru, course milik guru, subject menunggu, semakan unik, khatam, nota menunggu, padam berantai', async () => {
  await repo.simpanGuru('g@x.my', 'Ustaz G', 't');
  await repo.simpanGuru('g@x.my', 'Ustaz G2', 't2'); // kemas kini nama
  const c = await repo.ciptaCourse({ tajuk: 'G', slug: 'g-guru', akses: 'percuma', status: 'menunggu', guru_emel: 'g@x.my' }, 't');
  assert.equal(c.guru_emel, 'g@x.my');
  assert.deepEqual((await repo.senaraiGuru()).map((g) => [g.emel, g.nama, g.bil_course]), [['g@x.my', 'Ustaz G2', 1]]);
  const s = await repo.ciptaSubject(c.id, { tajuk: 'S', video_id: 'ggggggggggg', status: 'menunggu' }, 't');
  assert.deepEqual((await repo.subjectMenunggu()).map((x) => [x.tajuk, x.course_tajuk, x.guru_emel]), [['S', 'G', 'g@x.my']]);
  await repo.kemaskiniSubject(s.id, { catatan_semakan: 'nota' }, 't');
  assert.equal((await repo.subjectDariId(s.id)).catatan_semakan, 'nota');
  await repo.simpanSemakan({ jenis: 'subject', sasaran_id: s.id, course_id: c.id, guru_emel: 'g@x.my', perubahan: '{"tajuk":"A"}' }, 't1');
  await repo.simpanSemakan({ jenis: 'subject', sasaran_id: s.id, course_id: c.id, guru_emel: 'g@x.my', perubahan: '{"tajuk":"B"}' }, 't2');
  const semua = await repo.senaraiSemakan();
  assert.equal(semua.length, 1); assert.equal(semua[0].perubahan, '{"tajuk":"B"}');
  assert.equal((await repo.semakanUntuk('subject', s.id)).id, semua[0].id);
  const n = await repo.ciptaNota(s.id, { nama: 'n.pdf', kunci: 'nota/g/1.pdf', saiz: 5, status: 'menunggu' }, 't');
  assert.deepEqual(await repo.senaraiNota(s.id), []);
  assert.equal((await repo.senaraiNota(s.id, { termasukMenunggu: true }))[0].status, 'menunggu');
  assert.deepEqual((await repo.notaMenunggu()).map((x) => [x.nama, x.subject_tajuk, x.guru_emel]), [['n.pdf', 'S', 'g@x.my']]);
  await repo.tetapkanStatusNota(n.id, 'terbit');
  assert.equal((await repo.senaraiNota(s.id)).length, 1);
  const p = await repo.simpanPengguna({ emel: 'khatam@x.my', sub: 'k', nama: 'K' }, 't');
  await repo.tandaSelesai(p.id, s.id, 't');
  assert.deepEqual(await repo.kiraKhatam(c.id), [{ subject_id: s.id, bil: 1 }]);
  await repo.padamSubject(s.id); // progress, nota, semakan ikut dipadam
  assert.deepEqual(await repo.senaraiSemakan(), []);
  await repo.simpanSemakan({ jenis: 'course', sasaran_id: c.id, course_id: c.id, guru_emel: 'g@x.my', perubahan: '{}' }, 't');
  await repo.padamCourse(c.id);
  assert.deepEqual(await repo.senaraiSemakan(), []);
  await repo.padamGuru('g@x.my');
  assert.equal(await repo.guruDariEmel('g@x.my'), null);
});

test('soal jawab: cipta, menunggu hanya milik penanya, awam selepas dijawab dan tidak disorok, panel ikut guru, had sehari, padam berantai', async () => {
  await repo.simpanGuru('gq@x.my', 'Ustaz Q', 't');
  const c1 = await repo.ciptaCourse({ tajuk: 'Q1', slug: 'q-satu', akses: 'percuma', status: 'terbit', guru_emel: 'gq@x.my' }, 't');
  const c2 = await repo.ciptaCourse({ tajuk: 'Q2', slug: 'q-dua', akses: 'percuma', status: 'terbit' }, 't');
  const s1 = await repo.ciptaSubject(c1.id, { tajuk: 'k1', video_id: 'qqqqqqqqqqq', status: 'terbit' }, 't');
  const s2 = await repo.ciptaSubject(c2.id, { tajuk: 'k2', video_id: 'rrrrrrrrrrr', status: 'terbit' }, 't');
  const p1 = await repo.simpanPengguna({ emel: 'q1@x.my', sub: 'q1', nama: 'Aminah Ali' }, 't');
  const p2 = await repo.simpanPengguna({ emel: 'q2@x.my', sub: 'q2', nama: 'Hafiz Rahman' }, 't');
  const a = await repo.ciptaSoalan(s1.id, p1.id, 'Soalan A', '2026-11-07T01:00:00.000Z');
  const b = await repo.ciptaSoalan(s1.id, p2.id, 'Soalan B', '2026-11-07T02:00:00.000Z');
  await repo.ciptaSoalan(s2.id, p1.id, 'Soalan C', '2026-11-07T03:00:00.000Z');
  assert.deepEqual((await repo.soalanMenunggu(s1.id, p1.id)).map((q) => q.teks), ['Soalan A']);
  assert.deepEqual(await repo.soalanAwam(s1.id), []);
  assert.equal(await repo.bilSoalanBelumJawab(), 3);
  assert.equal(await repo.bilSoalanBelumJawab('gq@x.my'), 2); // hanya course milik guru
  assert.deepEqual((await repo.soalanPanel({ guruEmel: 'gq@x.my' })).map((q) => q.teks), ['Soalan A', 'Soalan B']);
  assert.equal((await repo.soalanPanel({}))[0].emel_penanya, 'q1@x.my');
  await repo.jawabSoalan(a.id, 'Jawapan A', 'Ustaz Q', 'T1');
  await repo.jawabSoalan(a.id, 'Jawapan A disunting', 'Ustaz Q', 'T2'); // tarikh dijawab pertama kekal
  const awam = await repo.soalanAwam(s1.id);
  assert.deepEqual(awam.map((q) => [q.teks, q.jawapan, q.dijawab_pada, q.nama_penanya]), [['Soalan A', 'Jawapan A disunting', 'T1', 'Aminah Ali']]);
  assert.equal(await repo.bilSoalanAwam(s1.id), 1);
  await repo.sorokSoalan(a.id, true);
  assert.equal(await repo.bilSoalanAwam(s1.id), 0);
  assert.equal((await repo.soalanPanel({ status: 'dijawab' })).length, 1); // panel masih melihat yang disorok
  await repo.sorokSoalan(a.id, false);
  assert.equal(await repo.bilSoalanSejak(p1.id, '2026-11-07T00:00:00.000Z'), 2);
  assert.equal(await repo.bilSoalanSejak(p1.id, '2026-11-07T02:00:00.000Z'), 1);
  await assert.rejects(repo.ciptaSoalan(987654, p1.id, 'x', 't')); // kunci asing subject
  await repo.padamSoalan(b.id);
  assert.equal(await repo.soalanDariId(b.id), null);
  await repo.padamSubject(s1.id); // soalan dipadam dalam batch yang sama
  assert.equal(await repo.soalanDariId(a.id), null);
});

test('golongan dan kod: tebus atomik hormati had guna, tamat dan aktif; log guna; golongan pengguna; cubaan; course golongan', async () => {
  const p1 = await repo.simpanPengguna({ emel: 'k1@x.my', sub: 'k1', nama: 'K1' }, 't');
  const p2 = await repo.simpanPengguna({ emel: 'k2@x.my', sub: 'k2', nama: 'K2' }, 't');
  assert.equal(p1.golongan, null); // lajur wujud, belum memilih
  const k = await repo.ciptaKod({ kod: 'SATU2026', golongan: 'ahli', label: 'x', bulan_akses: 1, had_guna: 1 }, 't');
  assert.deepEqual([k.bil_guna, k.aktif], [0, 1]);
  await assert.rejects(repo.ciptaKod({ kod: 'SATU2026', golongan: 'ahli' }, 't')); // unik
  assert.equal(await repo.tebusKod(k.id, p1.id, 'ahli', '2026-12-08', 'T1', '2026-11-08'), true);
  assert.equal(await repo.tebusKod(k.id, p2.id, 'ahli', '2026-12-08', 'T2', '2026-11-08'), false); // penuh: tiada kesan
  const u1 = await db.prepare('SELECT golongan, golongan_tamat, kod_id FROM pengguna WHERE id = ?').bind(p1.id).first();
  const u2 = await db.prepare('SELECT golongan, kod_id FROM pengguna WHERE id = ?').bind(p2.id).first();
  assert.deepEqual(u1, { golongan: 'ahli', golongan_tamat: '2026-12-08', kod_id: k.id });
  assert.deepEqual(u2, { golongan: null, kod_id: null });
  assert.equal((await repo.kodDariId(k.id)).bil_guna, 1);
  assert.deepEqual((await repo.penggunaKod(k.id)).map((x) => x.emel), ['k1@x.my']);
  const tamat = await repo.ciptaKod({ kod: 'TAMAT2026', golongan: 'pelajar', tamat_pada: '2026-11-07' }, 't');
  assert.equal(await repo.tebusKod(tamat.id, p2.id, 'pelajar', null, 'T', '2026-11-08'), false);
  const kongsi = await repo.ciptaKod({ kod: 'KONGSI26', golongan: 'pelajar' }, 't');
  await repo.aktifkanKod(kongsi.id, false);
  assert.equal(await repo.tebusKod(kongsi.id, p2.id, 'pelajar', null, 'T', '2026-11-08'), false);
  await repo.aktifkanKod(kongsi.id, true);
  assert.equal(await repo.tebusKod(kongsi.id, p2.id, 'pelajar', null, 'T', '2026-11-08'), true);
  await repo.padamKod(kongsi.id); // sudah digunakan: tidak dipadam
  assert.ok(await repo.kodDariId(kongsi.id));
  await repo.tetapkanGolongan(p2.id, 'awam', null);
  assert.equal((await db.prepare('SELECT golongan FROM pengguna WHERE id = ?').bind(p2.id).first()).golongan, 'awam');
  await repo.catatCubaanKod(p2.id, '2026-11-08T01:00:00.000Z');
  await repo.catatCubaanKod(p2.id, '2026-11-08T03:00:00.000Z');
  assert.equal(await repo.bilCubaanKod(p2.id, '2026-11-08T02:00:00.000Z'), 1);
  const c = await repo.ciptaCourse({ tajuk: 'G', slug: 'g-golongan', akses: 'percuma', status: 'draf', golongan: 'pelajar' }, 't');
  const c2 = await repo.ciptaCourse({ tajuk: 'G2', slug: 'g-golongan-2', akses: 'percuma', status: 'draf' }, 't');
  assert.deepEqual([c.golongan, c2.golongan], ['pelajar', 'awam']);
  assert.equal((await repo.kemaskiniCourse(c2.id, { golongan: 'ahli' }, 't')).golongan, 'ahli');
});

test('pengguna: senarai dengan tapis dan langganan, kemas kini, sekat menyembunyikan sesi, padam semua sesi, admin tambahan', async () => {
  const a = await repo.simpanPengguna({ emel: 'senarai-a@x.my', sub: 'sa', nama: 'Siti Senarai' }, 't');
  const b = await repo.simpanPengguna({ emel: 'senarai-b@x.my', sub: 'sb', nama: 'Bakar' }, 't');
  await repo.tetapkanLangganan('senarai-a@x.my', { pelan: 'bulanan', tarikh_tamat: '2099-01-01', hari_labuh: 1 }, 't');
  let r = await repo.senaraiPengguna({ cari: 'senarai-' });
  assert.equal(r.jumlah, 2);
  assert.equal(r.senarai.find((x) => x.id === a.id).langganan_tamat, '2099-01-01');
  assert.equal((await repo.senaraiPengguna({ cari: 'Siti' })).jumlah, 1);
  assert.equal((await repo.senaraiPengguna({ cari: 'senarai-', status: 'langganan' })).jumlah, 1);
  const u = await repo.kemaskiniPengguna(b.id, { golongan: 'pelajar', golongan_tamat: '2026-12-01', hari_sesi: 7, disekat: 1 });
  assert.deepEqual([u.golongan, u.golongan_tamat, u.hari_sesi, u.disekat], ['pelajar', '2026-12-01', 7, 1]);
  assert.equal((await repo.senaraiPengguna({ cari: 'senarai-', status: 'disekat', golongan: 'pelajar' })).jumlah, 1);
  await repo.ciptaSesi('hash-sekat', b.id, '2099-01-01');
  assert.equal(await repo.penggunaDariSesi('hash-sekat', '2026-01-01'), null, 'akaun disekat tiada sesi sah');
  await repo.ciptaSesi('hash-a1', a.id, '2099-01-01'); await repo.ciptaSesi('hash-a2', a.id, '2099-01-01');
  assert.equal((await repo.penggunaDariSesi('hash-a1', '2026-01-01')).id, a.id);
  await repo.padamSemuaSesi(a.id);
  assert.equal(await repo.penggunaDariSesi('hash-a2', '2026-01-01'), null);
  await repo.catatLogMasuk(a.id, '2026-11-08T00:00:00Z');
  assert.equal((await repo.penggunaDariEmel('senarai-a@x.my')).log_masuk_terakhir, '2026-11-08T00:00:00Z');
  await repo.tambahAdmin('t@x.my', 'utama@x.my', 't'); await repo.tambahAdmin('t@x.my', 'utama@x.my', 't');
  assert.equal((await repo.senaraiAdminTambahan()).length, 1);
  assert.ok(await repo.adminTambahan('t@x.my'));
  await repo.buangAdmin('t@x.my');
  assert.equal(await repo.adminTambahan('t@x.my'), null);
});

test('sijil: satu bagi setiap pengguna dan course walaupun dipanggil dua kali; kod unik', async () => {
  const p = await repo.simpanPengguna({ emel: 'sijil@x.my', sub: 'sj', nama: 'Sijil' }, 't');
  const a = await repo.ciptaSijil({ kod: 'AAAAABBBBB', pengguna_id: p.id, course_id: 999, nama: 'Nur', tajuk_course: 'Siri', guru: null, dikeluarkan_pada: '2026-11-08T00:00:00Z' });
  const b = await repo.ciptaSijil({ kod: 'CCCCCDDDDD', pengguna_id: p.id, course_id: 999, nama: 'Lain', tajuk_course: 'Siri', guru: null, dikeluarkan_pada: 't' });
  assert.equal(b.kod, 'AAAAABBBBB'); assert.equal(b.nama, 'Nur'); assert.equal(a.id, b.id);
  assert.equal((await repo.sijilDariKod('AAAAABBBBB')).pengguna_id, p.id);
  assert.equal((await repo.sijilPengguna(p.id, 999)).kod, 'AAAAABBBBB');
  assert.equal((await repo.senaraiSijilPengguna(p.id)).length, 1);
  const p2 = await repo.simpanPengguna({ emel: 'sijil2@x.my', sub: 'sj2', nama: 'S2' }, 't');
  await assert.rejects(repo.ciptaSijil({ kod: 'AAAAABBBBB', pengguna_id: p2.id, course_id: 999, nama: 'X', tajuk_course: 'S', dikeluarkan_pada: 't' }));
});

test('sandaran: semua jadual (kecuali sesi) ke R2 sebagai JSON dengan skema; nama ikut tarikh Malaysia; hanya 30 disimpan', async () => {
  const { buatSandaran, senaraiSandaran, namaSandaranSah, SIMPAN } = await import('../src/sandaran.js');
  const r2 = proksi.env.NOTA;
  await repo.ciptaSesi('hash-sandaran', 1, '2099-01-01');
  const now = Date.parse('2026-11-08T18:17:00Z'); // 02:17 9 Nov waktu Malaysia
  const h = await buatSandaran(db, r2, now);
  assert.equal(h.nama, 'sandaran/2026-11-09.json');
  assert.ok(namaSandaranSah('2026-11-09.json') && namaSandaranSah('2026-11-09-manual-0217.json') && !namaSandaranSah('../x.json'));
  const isi = JSON.parse(await (await r2.get(h.nama)).text());
  assert.ok(isi.jadual.pengguna.length > 0 && isi.jadual.course && isi.jadual.sijil);
  assert.equal(isi.jadual.sesi, undefined, 'sesi tidak disandar');
  assert.ok(isi.skema.some((s) => s.name === 'pengguna' && /CREATE TABLE/.test(s.sql)));
  assert.ok(!isi.skema.some((s) => s.name === 'sesi'));
  const m = await buatSandaran(db, r2, now, { label: 'manual' });
  assert.equal(m.nama, 'sandaran/2026-11-09-manual-0217.json');
  for (let i = 0; i < SIMPAN + 3; i++) await r2.put(`sandaran/2020-01-${String(i + 1).padStart(2, '0')}.json`, '{}');
  await buatSandaran(db, r2, now + 864e5);
  const senarai = await senaraiSandaran(r2);
  assert.equal(senarai.length, SIMPAN);
  assert.equal(senarai[0].nama, '2026-11-10.json');
});

test('artikel berjenis: artikel, aktiviti dan halaman diasingkan; senarai pelajar bilangan; lajur jenis tidak boleh ditukar', async () => {
  const a = await repo.ciptaArtikel({ slug: 'j-artikel', tajuk: 'A', status: 'terbit', isi: 'x' }, 't1');
  const b = await repo.ciptaArtikel({ slug: 'j-aktiviti', tajuk: 'B', status: 'terbit', isi: 'x', jenis: 'aktiviti' }, 't2');
  const c = await repo.ciptaArtikel({ slug: 'tentang-kami', tajuk: 'C', status: 'draf', isi: 'x', jenis: 'halaman' }, 't3');
  assert.deepEqual([a.jenis, b.jenis, c.jenis], ['artikel', 'aktiviti', 'halaman']);
  assert.deepEqual((await repo.senaraiArtikel()).map((x) => x.slug).filter((x) => x.startsWith('j-')), ['j-artikel']);
  assert.deepEqual((await repo.senaraiArtikel({ jenis: 'aktiviti' })).map((x) => x.slug), ['j-aktiviti']);
  assert.equal((await repo.senaraiArtikel({ jenis: 'halaman' })).length, 0, 'halaman draf tidak disenaraikan');
  assert.equal((await repo.senaraiArtikel({ jenis: 'halaman', termasukDraf: true })).length, 1);
  await repo.kemaskiniArtikel(b.id, { jenis: 'artikel', tajuk: 'B2' }, 't4');
  assert.equal((await repo.artikelDariId(b.id)).jenis, 'aktiviti');
});

test('senaraiCourse membawa bil_pelajar: pengguna berbeza yang pernah menamatkan kuliah dalam course', async () => {
  const p1 = await repo.simpanPengguna({ emel: 'bp1@x.my', sub: 'bp1', nama: 'B1' }, 't');
  const p2 = await repo.simpanPengguna({ emel: 'bp2@x.my', sub: 'bp2', nama: 'B2' }, 't');
  const c = await repo.ciptaCourse({ tajuk: 'BP', slug: 'bp-course', akses: 'percuma', status: 'terbit' }, 't');
  const s1 = await repo.ciptaSubject(c.id, { tajuk: 'S1', video_id: 'aaaaaaaaaaa', status: 'terbit' }, 't');
  const s2 = await repo.ciptaSubject(c.id, { tajuk: 'S2', video_id: 'bbbbbbbbbbb', status: 'terbit' }, 't');
  await repo.tandaSelesai(p1.id, s1.id, 't'); await repo.tandaSelesai(p1.id, s2.id, 't'); await repo.tandaSelesai(p2.id, s1.id, 't');
  assert.equal((await repo.senaraiCourse()).find((x) => x.id === c.id).bil_pelajar, 2);
});

test('program: 4 program asal disemai; cipta, susun, namakan semula; course dimasukkan dan dikira; padam', async () => {
  const asal = await repo.senaraiProgram();
  assert.deepEqual(asal.map((p) => p.tajuk), ['LMS 1 - Nizam Tarbiyyah PAS', 'LMS 2 - Pengajian Berkitab', 'LMS 3 - Seminar & Bengkel', 'LMS 4 - Ucapan Dasar Presiden PAS']);
  assert.deepEqual(asal.map((p) => p.slug), ['nizam-tarbiyyah-pas', 'pengajian-berkitab', 'seminar-bengkel', 'ucapan-dasar-presiden-pas']);
  assert.equal(await repo.slugProgramUnik('pengajian-berkitab'), 'pengajian-berkitab-2');
  const baru = await repo.ciptaProgram({ tajuk: 'LMS 5 - Kuliah Maghrib', slug: 'kuliah-maghrib' }, 't');
  assert.equal(baru.urutan, 5);
  await repo.kemaskiniProgram(baru.id, { tajuk: 'LMS 0 - Kuliah Maghrib', urutan: 0, slug: 'cuba-ubah' }, 't2');
  const susun = await repo.senaraiProgram();
  assert.equal(susun[0].id, baru.id); assert.equal(susun[0].slug, 'kuliah-maghrib', 'slug tidak berubah');
  const c = await repo.ciptaCourse({ tajuk: 'Prog', slug: 'prog-course', akses: 'percuma', status: 'terbit', program_id: baru.id }, 't');
  assert.equal(c.program_id, baru.id);
  assert.equal((await repo.senaraiProgram()).find((p) => p.id === baru.id).bil_course, 1);
  assert.equal((await repo.senaraiCourse()).find((x) => x.id === c.id).program_id, baru.id);
  assert.equal((await repo.kemaskiniCourse(c.id, { program_id: null }, 't3')).program_id, null);
  const c2 = await repo.ciptaCourse({ tajuk: 'Tanpa', slug: 'tanpa-prog', akses: 'percuma', status: 'draf' }, 't');
  assert.equal(c2.program_id, null);
  await repo.padamProgram(baru.id);
  assert.equal(await repo.programDariId(baru.id), null);
});

test('kod course: tebus atomik membuka course kod sahaja; penuh tiada kesan; lanjut ambil tarikh lewat; kekal menang; padam kod tanpa guna', async () => {
  const p1 = await repo.simpanPengguna({ emel: 'kc1@x.my', sub: 'kc1', nama: 'KC1' }, 't');
  const p2 = await repo.simpanPengguna({ emel: 'kc2@x.my', sub: 'kc2', nama: 'KC2' }, 't');
  await repo.tetapkanGolongan(p2.id, 'pelajar', null);
  const a = await repo.ciptaCourse({ tajuk: 'Tanfiz 1', slug: 'tanfiz-1-kc', akses: 'ahli', status: 'terbit', golongan: 'kod' }, 't');
  const b = await repo.ciptaCourse({ tajuk: 'Tanfiz 2', slug: 'tanfiz-2-kc', akses: 'ahli', status: 'terbit', golongan: 'kod' }, 't');
  const k = await repo.ciptaKod({ kod: 'TANFIZAB', golongan: 'kursus', bulan_akses: 1, had_guna: 1, kursus: [a.id, b.id] }, 't');
  assert.deepEqual((await repo.kursusKod(k.id)).sort(), [a.id, b.id].sort());
  assert.equal(await repo.tebusKodKursus(k.id, p1.id, '2026-12-08', 'T1', '2026-11-08'), true);
  assert.equal(await repo.tebusKodKursus(k.id, p2.id, '2026-12-08', 'T2', '2026-11-08'), false); // penuh
  assert.deepEqual((await repo.aksesCourse(p1.id, '2026-11-08')).sort(), [a.id, b.id].sort());
  assert.deepEqual(await repo.aksesCourse(p2.id, '2026-11-08'), []);
  const u1 = await db.prepare('SELECT golongan, kod_id FROM pengguna WHERE id = ?').bind(p1.id).first();
  assert.deepEqual(u1, { golongan: 'awam', kod_id: k.id }); // belum memilih menjadi awam
  assert.equal((await db.prepare('SELECT golongan FROM pengguna WHERE id = ?').bind(p2.id).first()).golongan, 'pelajar');
  assert.deepEqual(await repo.aksesCourse(p1.id, '2026-12-09'), []); // tamat
  // kod kedua (kongsi, 3 bulan) untuk course a: tarikh lebih lewat menang; kod kekal menang atas semua
  const k2 = await repo.ciptaKod({ kod: 'TANFIZA3', golongan: 'kursus', bulan_akses: 3, kursus: [a.id] }, 't');
  assert.equal(await repo.tebusKodKursus(k2.id, p1.id, '2027-02-08', 'T3', '2026-11-08'), true);
  assert.equal(await repo.tebusKodKursus(k2.id, p2.id, '2027-02-08', 'T4', '2026-11-08'), true);
  const k3 = await repo.ciptaKod({ kod: 'TANFIZAK', golongan: 'kursus', bulan_akses: null, kursus: [a.id] }, 't');
  assert.equal(await repo.tebusKodKursus(k3.id, p2.id, null, 'T5', '2026-11-08'), true);
  assert.equal(await repo.tebusKodKursus(k2.id, p2.id, '2027-02-08', 'T6', '2026-11-08'), true);
  const s1 = await repo.senaraiAksesCourse(p1.id);
  assert.deepEqual(s1.map((x) => [x.tajuk, x.tamat]), [['Tanfiz 1', '2027-02-08'], ['Tanfiz 2', '2026-12-08']]);
  assert.deepEqual((await repo.senaraiAksesCourse(p2.id)).map((x) => [x.tajuk, x.tamat]), [['Tanfiz 1', null]]);
  assert.equal((await repo.kodDariId(k2.id)).bil_guna, 3);
  await repo.padamAksesCourse(p2.id, a.id);
  assert.deepEqual(await repo.aksesCourse(p2.id, '2026-11-08'), []);
  // padam kod tanpa guna juga memadam pemetaan course
  const k4 = await repo.ciptaKod({ kod: 'TANFIZXX', golongan: 'kursus', kursus: [b.id] }, 't');
  await repo.padamKod(k4.id);
  assert.equal(await repo.kodDariId(k4.id), null);
  assert.ok(!(await repo.petaKodCourse()).some((r) => r.kod_id === k4.id));
});
