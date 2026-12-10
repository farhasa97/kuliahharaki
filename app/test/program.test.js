// Program: sub tab di bawah Kuliah Haraki LMS (LMS 1, LMS 2, ...). Admin mengurus; course dimasukkan melalui borang course.
import test from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../src/worker.js';
import { repoPalsu } from './repo-palsu.js';
import { sahkanProgram, slugProgram } from '../src/lib/kandungan.js';

const NOW = Date.parse('2026-12-10T02:00:00Z');
const B = 'https://kuliahharaki.com';
const env = { GOOGLE_CLIENT_ID: 'klien.apps.googleusercontent.com', ADMIN_EMELS: 'utama@gmail.com', SITE_URL: B };
const googlePalsu = async (url) => {
  const t = decodeURIComponent(new URL(url).searchParams.get('id_token') || '');
  return Response.json({ aud: env.GOOGLE_CLIENT_ID, iss: 'https://accounts.google.com', email: t.slice(5), email_verified: 'true', exp: String(Math.floor(NOW / 1000) + 3600), sub: 's-' + t.slice(5), name: 'Nama' });
};
const login = async (repo, emel) => (await handle(new Request(B + '/auth/google', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ credential: 'baik:' + emel }) }),
  env, { repo, fetch: googlePalsu, now: NOW })).headers.get('set-cookie').split(';')[0];
const minta = (repo, kuki) => async (kaedah, laluan, badan) => {
  const r = await handle(new Request(B + laluan, { method: kaedah, headers: { cookie: kuki ?? '', ...(badan !== undefined ? { 'content-type': 'application/json' } : {}) },
    body: badan === undefined ? undefined : JSON.stringify(badan) }), env, { repo, now: NOW });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { /* HTML */ }
  return { status: r.status, teks: t, j };
};

test('slugProgram: awalan "LMS n -" dibuang; sahkanProgram menolak tajuk kosong atau terlalu panjang', () => {
  assert.equal(slugProgram('LMS 1 - Nizam Tarbiyyah PAS'), 'nizam-tarbiyyah-pas');
  assert.equal(slugProgram('LMS 3 - Seminar & Bengkel'), 'seminar-bengkel');
  assert.equal(slugProgram('Kuliah Maghrib'), 'kuliah-maghrib');
  assert.equal(slugProgram('LMS 9 - ???'), 'program');
  assert.equal(sahkanProgram({ tajuk: ' ' }).sebab, 'tajuk-program-tidak-sah');
  assert.equal(sahkanProgram({ tajuk: 'x'.repeat(81) }).sebab, 'tajuk-program-tidak-sah');
  assert.equal(sahkanProgram({ tajuk: 'A', huraian: 'x'.repeat(501) }).sebab, 'huraian-program-tidak-sah');
  assert.equal(sahkanProgram({ urutan: -1 }, { separa: true }).sebab, 'urutan-tidak-sah');
});

test('admin: cipta, susun, namakan semula dan padam program; course dimasukkan; program berisi tidak boleh dipadam', async () => {
  const repo = repoPalsu();
  const A = minta(repo, await login(repo, 'utama@gmail.com'));
  const p1 = (await A('POST', '/api/admin/program', { tajuk: 'LMS 1 - Nizam Tarbiyyah PAS' })).j;
  const p2 = (await A('POST', '/api/admin/program', { tajuk: 'LMS 2 - Pengajian Berkitab', huraian: 'Kitab turath' })).j;
  assert.equal(p1.slug, 'nizam-tarbiyyah-pas'); assert.equal(p1.urutan, 1); assert.equal(p2.urutan, 2);
  assert.equal((await A('POST', '/api/admin/program', { tajuk: '' })).status, 400);
  // namakan semula: slug kekal supaya pautan lama tidak rosak
  const ubah = await A('PUT', `/api/admin/program/${p1.id}`, { tajuk: 'LMS 1 - Nizam Tarbiyah', urutan: 5 });
  assert.equal(ubah.j.tajuk, 'LMS 1 - Nizam Tarbiyah'); assert.equal(ubah.j.slug, 'nizam-tarbiyyah-pas');
  assert.deepEqual((await A('GET', '/api/admin/program')).j.map((p) => p.id), [p2.id, p1.id]);
  // course: program tidak wujud ditolak; program sah disimpan; kosong membuang
  assert.equal((await A('POST', '/api/admin/course', { tajuk: 'Siri A', akses: 'percuma', program_id: 999 })).j.ralat, 'program-tidak-sah');
  const c = (await A('POST', '/api/admin/course', { tajuk: 'Siri A', akses: 'percuma', program_id: p2.id })).j;
  assert.equal(c.program_id, p2.id);
  assert.equal((await A('GET', '/api/admin/program')).j.find((p) => p.id === p2.id).bil_course, 1);
  assert.deepEqual((await A('DELETE', `/api/admin/program/${p2.id}`)).j, { ralat: 'ada-course' });
  assert.equal((await A('PUT', `/api/admin/course/${c.id}`, { program_id: null })).j.program_id, null);
  assert.equal((await A('DELETE', `/api/admin/program/${p2.id}`)).status, 200);
  assert.equal((await A('PUT', `/api/admin/program/${p2.id}`, { tajuk: 'x' })).status, 404);
});

test('guru tidak boleh mengurus program atau memilih program; pelajar tidak boleh langsung', async () => {
  const repo = repoPalsu();
  const A = minta(repo, await login(repo, 'utama@gmail.com'));
  const p = (await A('POST', '/api/admin/program', { tajuk: 'LMS 1 - Nizam Tarbiyyah PAS' })).j;
  await A('POST', '/api/admin/guru', { emel: 'guru@gmail.com', nama: 'Ustaz Guru' });
  const G = minta(repo, await login(repo, 'guru@gmail.com'));
  assert.equal((await G('GET', '/api/admin/program')).status, 403);
  assert.equal((await G('POST', '/api/admin/program', { tajuk: 'Curi' })).status, 403);
  const c = (await G('POST', '/api/admin/course', { tajuk: 'Siri Guru', akses: 'percuma', program_id: p.id })).j;
  assert.equal(c.program_id, null, 'program_id daripada guru diabaikan');
  const P = minta(repo, await login(repo, 'pelajar@gmail.com'));
  assert.equal((await P('GET', '/api/admin/program')).status, 403);
});

test('awam: /api/course membawa program_id; /api/rangka membawa senarai program dan dropdown menu; halaman pelayan juga', async () => {
  const repo = repoPalsu();
  const A = minta(repo, await login(repo, 'utama@gmail.com'));
  const p1 = (await A('POST', '/api/admin/program', { tajuk: 'LMS 1 - Nizam Tarbiyyah PAS', huraian: 'Silibus <tarbiyah>' })).j;
  await A('POST', '/api/admin/program', { tajuk: 'LMS 4 - Ucapan Dasar Presiden PAS' });
  const c = (await A('POST', '/api/admin/course', { tajuk: 'Usrah Asas', akses: 'percuma', status: 'terbit', program_id: p1.id })).j;
  await A('POST', `/api/admin/course/${c.id}/subject`, { tajuk: 'Bab 1', video: 'https://youtu.be/dQw4w9WgXcQ', status: 'terbit' });
  const awam = minta(repo);
  const senarai = (await awam('GET', '/api/course')).j;
  assert.equal(senarai.find((x) => x.id === c.id).program_id, p1.id);
  const r = (await awam('GET', '/api/rangka')).j;
  assert.deepEqual(r.program.map((p) => p.slug), ['nizam-tarbiyyah-pas', 'ucapan-dasar-presiden-pas']);
  assert.equal(r.program[0].huraian, 'Silibus <tarbiyah>');
  assert.ok(r.kepala.includes('<div class="nav-sub"><a href="/lms/"'));
  assert.ok(r.kepala.includes('<a href="/lms/#/program/nizam-tarbiyyah-pas">LMS 1 - Nizam Tarbiyyah PAS</a>'));
  const home = (await awam('GET', '/')).teks;
  assert.ok(home.includes('/lms/#/program/ucapan-dasar-presiden-pas'), 'dropdown juga di halaman pelayan');
});

test('tanpa program (atau sebelum migrasi 0012): menu LMS biasa, tiada dropdown', async () => {
  const repo = repoPalsu();
  repo.senaraiProgram = async () => { throw new Error('no such table: program'); };
  const r = (await minta(repo)('GET', '/api/rangka')).j;
  assert.deepEqual(r.program, []);
  assert.ok(!r.kepala.includes('nav-sub'));
  assert.ok(r.kepala.includes('<a href="/lms/">Kuliah Haraki LMS</a>'));
});
