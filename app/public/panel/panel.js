// Panel admin Kuliah Haraki. Satu fail, tiada build step. Laluan hash:
//   #/                                 senarai course
//   #/course/baru                      cipta course
//   #/course/<id>                      butiran course dan senarai subject
//   #/course/<id>/sunting              sunting course
//   #/course/<id>/subject/baru         tambah subject
//   #/course/<id>/subject/<sid>        sunting subject
//   #/kelulusan, #/guru, #/artikel, #/tetapan   admin sahaja
// Peranan: admin (semua) atau guru (course sendiri; penerbitan dan perubahan melalui kelulusan admin).
// Klik ditangani melalui data-act, borang melalui data-borang (satu pendengar setiap jenis).

const app = document.getElementById('app');
const menuPanel = document.getElementById('menuPanel');

// Ikon menu (gaya sama dengan menu pelajar)
const IKON = {
  program: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2" y="2.5" width="12" height="3.2" rx="1" stroke="currentColor" stroke-width="1.4"/><path d="M4 9h9M4 12.5h9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="2.6" cy="9" r=".8" fill="currentColor"/><circle cx="2.6" cy="12.5" r=".8" fill="currentColor"/></svg>',
  aktiviti: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2" y="3" width="12" height="10" rx="1.6" stroke="currentColor" stroke-width="1.5"/><circle cx="6" cy="7" r="1.3" stroke="currentColor" stroke-width="1.3"/><path d="m3 12 3.2-3 2.3 2 2-1.6L13 12" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  tentang: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.5"/><path d="M8 7.2v3.6M8 5.2v.1" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  pengguna: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="2" stroke="currentColor" stroke-width="1.5"/><circle cx="6.2" cy="7" r="1.6" stroke="currentColor" stroke-width="1.4"/><path d="M3.9 11.2c.4-1.2 1.2-1.8 2.3-1.8s1.9.6 2.3 1.8M10 6.5h2.2M10 9h2.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
  kod: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="5.5" cy="10.5" r="3" stroke="currentColor" stroke-width="1.5"/><path d="m7.7 8.3 5.8-5.8M11.5 4.5 13 6M10 6l1.2 1.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  course: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2" y="2" width="5" height="5" rx="1.3" stroke="currentColor" stroke-width="1.5"/><rect x="9" y="2" width="5" height="5" rx="1.3" stroke="currentColor" stroke-width="1.5"/><rect x="2" y="9" width="5" height="5" rx="1.3" stroke="currentColor" stroke-width="1.5"/><rect x="9" y="9" width="5" height="5" rx="1.3" stroke="currentColor" stroke-width="1.5"/></svg>',
  kelulusan: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.5"/><path d="m5.3 8.2 1.8 1.8 3.6-3.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  guru: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="6" cy="5.5" r="2.4" stroke="currentColor" stroke-width="1.5"/><path d="M1.8 13c.5-2 2.2-3.1 4.2-3.1s3.7 1.1 4.2 3.1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M10.6 3.4a2.3 2.3 0 0 1 0 4.3M12 9.9c1.2.4 2 1.4 2.3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  artikel: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M9.5 2H4.2A1.2 1.2 0 0 0 3 3.2v9.6A1.2 1.2 0 0 0 4.2 14h7.6a1.2 1.2 0 0 0 1.2-1.2V5.5z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M9.5 2v3.5H13M5.8 8.5h4.4M5.8 11h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  tetapan: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="2.2" stroke="currentColor" stroke-width="1.5"/><path d="M8 1.8v1.6M8 12.6v1.6M14.2 8h-1.6M3.4 8H1.8M12.4 3.6l-1.1 1.1M4.7 11.3l-1.1 1.1M12.4 12.4l-1.1-1.1M4.7 4.7 3.6 3.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  soalan: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2.5 3.5A1.5 1.5 0 0 1 4 2h8a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 12 11H7l-3 2.5V11A1.5 1.5 0 0 1 2.5 9.5z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M5.5 5.5h5M5.5 7.8h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  luar: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M9 3h4v4M13 3 7.5 8.5M11.5 9.5v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  keluar: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 2.5H3.5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1H6M10.5 11l3-3-3-3M13.5 8H6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  orang: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="5.5" r="2.6" stroke="currentColor" stroke-width="1.5"/><path d="M3 13.2c.6-2.2 2.6-3.4 5-3.4s4.4 1.2 5 3.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
};

// Menu pil di header. Item aktif ditanda ikut bahagian pertama hash.
function binaMenu() {
  const item = PERANAN === 'admin'
    ? [['course', '#/', 'Course'], ['program', '#/program', 'Program LMS'], ['kelulusan', '#/kelulusan', 'Kelulusan'], ['soalan', '#/soalan', 'Soal jawab'], ['pengguna', '#/pengguna', 'Pengguna'], ['guru', '#/guru', 'Pasukan'], ['kod', '#/kod', 'Kod golongan'], ['artikel', '#/artikel', 'Artikel'], ['aktiviti', '#/aktiviti', 'Aktiviti'], ['tentang', '#/tentang', 'Tentang Kami'], ['tetapan', '#/tetapan', 'Tetapan laman']]
    : [['course', '#/', 'Course saya'], ['soalan', '#/soalan', 'Soal jawab']];
  menuPanel.innerHTML = item.map(([k, href, label]) => `<a href="${href}" data-menu="${k}">${IKON[k]}<span>${label}</span>${k === 'kelulusan' ? '<span class="bil-pil" id="bilKelulusan" hidden></span>' : ''}${k === 'soalan' ? '<span class="bil-pil" id="bilSoalan" hidden></span>' : ''}</a>`).join('')
    + `<a href="/" data-menu="luar">${IKON.luar}<span>Laman pelajar</span></a>`;
  menuPanel.hidden = false;
}
function tandaMenu() {
  const bahagian = (location.hash || '#/').slice(2).split('/')[0];
  const aktif = ['program', 'kelulusan', 'soalan', 'pengguna', 'guru', 'kod', 'artikel', 'aktiviti', 'tentang', 'tetapan'].includes(bahagian) ? bahagian : 'course';
  menuPanel.querySelectorAll('a[data-menu]').forEach((a) => { if (a.dataset.menu === aktif) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}
async function kemaskiniBilSoalan() {
  const lencana = document.getElementById('bilSoalan');
  if (!lencana) return;
  try { const n = (await api('GET', 'soalan')).bil_menunggu; lencana.textContent = n; lencana.hidden = !n; } catch { lencana.hidden = true; }
}
async function kemaskiniBilKelulusan() {
  const lencana = document.getElementById('bilKelulusan');
  if (!lencana || PERANAN !== 'admin') return;
  try {
    const q = await api('GET', 'kelulusan');
    const n = q.course.length + q.subject.length + q.perubahan.length + q.nota.length;
    lencana.textContent = n; lencana.hidden = !n;
  } catch { lencana.hidden = true; }
}
const kotakPengguna = document.getElementById('pengguna');

const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const RALAT = {
  'tajuk-tidak-sah': 'Tajuk wajib diisi, maksimum 120 aksara.',
  'huraian-tidak-sah': 'Huraian maksimum 2000 aksara.',
  'urutan-tidak-sah': 'Urutan mesti nombor bulat 0 hingga 9999.',
  'tajuk-program-tidak-sah': 'Tajuk program wajib diisi, maksimum 80 aksara.',
  'huraian-program-tidak-sah': 'Huraian program maksimum 500 aksara.',
  'program-tidak-sah': 'Program tidak dijumpai. Muat semula halaman dan pilih semula.',
  'ada-course': 'Program ini masih ada course. Pindahkan course itu ke program lain dahulu (medan Program dalam borang course).',
  'video-tidak-sah': 'Pautan video tidak dikenali. Tampal pautan YouTube (https://youtu.be/...) atau pautan fail Google Drive (https://drive.google.com/file/d/.../view). Folder Drive tidak boleh.',
  'video-diperlukan': 'Subject yang diterbitkan mesti ada video (YouTube atau Google Drive). Tampal pautan, atau simpan sebagai draf.',
  'ada-subject': 'Course ini masih ada subject. Padam semua subject dahulu.',
  'tidak-dibenarkan': 'Akaun ini bukan admin.',
  'belum-log-masuk': 'Sesi tamat. Sila log masuk semula.',
  'tidak-dijumpai': 'Tidak dijumpai. Mungkin sudah dipadam.',
  'asal-tidak-dibenarkan': 'Permintaan ditolak (asal laman tidak sah).',
  'bukan-pdf': 'Fail ini bukan PDF yang sah.',
  'slug-tidak-sah': 'Slug hanya huruf kecil, nombor dan sempang (contoh hukum-solat-jamak), maksimum 80 aksara.',
  'slug-sudah-ada': 'Slug ini sudah digunakan artikel lain.',
  'slug-dikunci': 'Slug tidak boleh ditukar selepas artikel pernah diterbitkan (URL akan rosak).',
  'ringkasan-diperlukan': 'Ringkasan wajib diisi sebelum diterbitkan (ia menjadi keterangan di Google).',
  'ringkasan-tidak-sah': 'Ringkasan maksimum 200 aksara.',
  'isi-diperlukan': 'Isi artikel wajib diisi sebelum diterbitkan.',
  'isi-tidak-sah': 'Isi terlalu panjang.',
  'badan-terlalu-besar': 'Kandungan terlalu besar.',
  'jawapan-kosong': 'Jawapan tidak boleh kosong.',
  'jawapan-terlalu-panjang': 'Jawapan terlalu panjang. Maksimum 4000 aksara.',
  'gambar-terlalu-besar': 'Gambar terlalu besar walaupun selepas dikecilkan (maksimum 2 MB).',
  'meta-tidak-sah': 'Meta description maksimum 200 aksara.',
  'gambar-tidak-sah': 'Gambar tidak sah. Muat naik semula.',
  'video-banner-tidak-sah': 'Video tidak sah. Guna fail MP4 atau WebM yang dimuat naik di sini, atau pautan https yang berakhir .mp4 atau .webm.',
  'video-terlalu-besar': 'Video terlalu besar (maksimum 12 MB). Pendekkan atau mampatkan video dahulu.',
  'bukan-video': 'Fail mesti video MP4 atau WebM.',
  'alt-tidak-sah': 'Teks alt maksimum 150 aksara.',
  'bukan-gambar': 'Logo mesti gambar PNG, JPG atau WEBP.',
  'logo-terlalu-besar': 'Logo terlalu besar. Maksimum 500 KB.',
  'terlalu-panjang': 'Teks terlalu panjang.',
  'emel-tidak-sah': 'Format emel tidak sah.',
  'medan-tidak-sah': 'Nilai tidak sah.',
  'fail-terlalu-besar': 'Fail terlalu besar. Maksimum 20 MB.',
  'fail-kosong': 'Fail kosong.',
  'had-nota': 'Setiap subject maksimum 10 nota. Padam nota lama dahulu.',
  'r2-belum-sedia': 'Storan fail (R2) belum disambungkan pada Worker.',
  'golongan-tidak-sah': 'Pilih golongan.',
  'nombor-tidak-sah': 'Nombor telefon tidak sah. Guna 9 hingga 15 digit, contoh 0134874206.',
  'pautan-tidak-sah': 'Pautan mesti bermula dengan https://',
  'terlalu-banyak-gambar': 'Maksimum 6 gambar carousel.',
  'jenis-tidak-sah': 'Jenis kandungan tidak sah.',
  'hari-sesi-tidak-sah': 'Tempoh log masuk mesti 1 hingga 365 hari.',
  'tidak-boleh-sekat': 'Tidak boleh menyekat akaun sendiri atau admin utama.',
  'admin-utama-sahaja': 'Hanya admin utama boleh menambah atau membuang admin.',
  'sudah-admin-utama': 'Emel ini sudah admin utama.',
  'label-tidak-sah': 'Label maksimum 60 aksara.',
  'bulan-tidak-sah': 'Tempoh akses mesti 1 hingga 36 bulan.',
  'had-tidak-sah': 'Had guna mesti nombor 1 hingga 100000, atau kosong untuk tanpa had.',
  'tarikh-tidak-sah': 'Tarikh tamat kod tidak sah.',
  'bilangan-tidak-sah': 'Bilangan kod mesti 1 hingga 200.',
  'kod-tidak-sah': 'Kod sendiri mesti 4 hingga 20 huruf atau nombor.',
  'kod-satu-sahaja': 'Kod sendiri hanya untuk satu kod. Kosongkan medan kod untuk menjana berbilang kod rawak.',
  'kod-sudah-ada': 'Kod ini sudah wujud. Pilih kod lain.',
  'kursus-tidak-sah': 'Pilih sekurang-kurangnya satu course untuk kod ini.',
  'migrasi-0013-belum': 'Jalankan migrations/0013_kod_course.sql di D1 Console dahulu.',
  'kod-sudah-digunakan': 'Kod ini sudah digunakan, jadi tidak boleh dipadam. Matikan sahaja.',
};

class RalatApi extends Error {
  constructor(d, status) { super(RALAT[d.ralat] || `Ralat (${d.ralat || status}). Cuba lagi.`); this.kod = d.ralat; this.medan = d.medan; this.status = status; }
}

async function api(kaedah, laluan, badan) {
  const r = await fetch('/api/admin/' + laluan, {
    method: kaedah,
    headers: badan ? { 'content-type': 'application/json' } : {},
    body: badan ? JSON.stringify(badan) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new RalatApi(d, r.status);
  return d;
}

const pergi = (hash) => { if (location.hash === hash) laluan(); else location.hash = hash; };
const lencanaAkses = (a) => (a === 'percuma' ? '<span class="lencana">Percuma</span>' : '<span class="lencana ahli">Berbayar</span>');
const LABEL_GOLONGAN = { awam: 'Semua (orang awam)', pelajar: 'Pelajar dan ahli organisasi', ahli: 'Ahli organisasi sahaja', kod: 'Pemegang kod course ini sahaja' };
const lencanaGolongan = (g) => (g && g !== 'awam' ? `<span class="lencana pratonton">${g === 'ahli' ? 'Ahli organisasi' : g === 'kod' ? 'Kod khas' : 'Pelajar'}</span>` : '');
const lencanaStatus = (s) => (s === 'terbit' ? '<span class="lencana">Terbit</span>' : s === 'menunggu' ? '<span class="lencana pratonton">Menunggu kelulusan</span>' : '<span class="lencana draf">Draf</span>');
const pautanVideo = (id) => (!id ? '' : String(id).startsWith('gd:') ? `https://drive.google.com/file/d/${id.slice(3)}/view` : `https://youtu.be/${id}`);
const gambarVideo = (id) => (String(id || '').startsWith('gd:') ? '<div class="tiada-video">Google Drive</div>' : id
  ? `<img src="https://i.ytimg.com/vi/${h(id)}/mqdefault.jpg" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'tiada-video',textContent:'Video'}))">`
  : '<div class="tiada-video">Tiada video</div>');

function paparRalat(e) {
  if (e instanceof RalatApi && e.status === 401) return mula();
  app.innerHTML = `<div class="ralat">${h(e.message)}</div><p><a href="#/">Kembali ke senarai course</a></p>`;
}

// ---------- paparan ----------

// Peranan pengguna panel: 'admin' atau 'guru' (ditetapkan dalam mula()).
let PERANAN = 'admin';
const ADMIN = () => PERANAN === 'admin';

// Pilihan status ikut peranan. Guru tidak boleh menerbitkan; kandungan terbit milik guru tiada pilihan status.
function pilihanStatus(status, jenis) {
  if (ADMIN()) {
    return `<label>Status</label><div class="pilihan">
      <label><input type="radio" name="status" value="draf" ${status === 'draf' ? 'checked' : ''}> Draf${jenis === 'course' ? ' (pelajar tak nampak)' : ''}</label>
      ${status === 'menunggu' ? '<label><input type="radio" name="status" value="menunggu" checked> Menunggu kelulusan</label>' : ''}
      <label><input type="radio" name="status" value="terbit" ${status === 'terbit' ? 'checked' : ''}> Terbit</label></div>`;
  }
  if (status === 'terbit') return '<div class="info">Sudah diterbitkan. Perubahan yang anda simpan dihantar kepada admin untuk kelulusan; pelajar terus melihat versi semasa sehingga diluluskan.</div>';
  return `<label>Status</label><div class="pilihan">
    <label><input type="radio" name="status" value="draf" ${status !== 'menunggu' ? 'checked' : ''}> Draf (simpan dahulu)</label>
    <label><input type="radio" name="status" value="menunggu" ${status === 'menunggu' ? 'checked' : ''}> Hantar untuk kelulusan admin</label></div>`;
}
const kotakCatatan = (x) => (x.catatan_semakan ? `<div class="catatan">Catatan admin: ${h(x.catatan_semakan)}</div>` : '');
const kotakSemakan = (x) => (x.semakan ? '<div class="info">Ada perubahan menunggu kelulusan admin. Borang di bawah menunjukkan versi yang anda cadangkan.</div>' : '');

async function senaraiCourse() {
  const [senarai, q, prog] = await Promise.all([api('GET', 'course'), ADMIN() ? api('GET', 'kelulusan').catch(() => null) : null, ADMIN() ? api('GET', 'program').catch(() => []) : []]);
  const namaProg = new Map(prog.map((p) => [p.id, p.tajuk]));
  const bil = q ? q.course.length + q.subject.length + q.perubahan.length + q.nota.length : 0;
  app.innerHTML = `
    ${bil ? `<a class="info" style="display:block" href="#/kelulusan"><b>${bil}</b> item menunggu kelulusan. Semak sekarang &rarr;</a>` : ''}
    <div class="baris antara"><h1>${ADMIN() ? 'Course' : 'Course saya'}</h1><a class="butang" href="#/course/baru">Tambah course</a></div>
    ${senarai.length ? senarai.map((c) => `
      <a class="kad" href="#/course/${c.id}">
        <div class="baris"><b>${h(c.tajuk)}</b> ${lencanaAkses(c.akses)} ${lencanaGolongan(c.golongan)} ${lencanaStatus(c.status)} ${c.ada_semakan ? '<span class="lencana pratonton">Perubahan menunggu</span>' : ''}</div>
        <div class="kecil">${c.bil_subject_terbit} daripada ${c.bil_subject} subject diterbitkan${ADMIN() && c.guru_nama ? ` · Guru: ${h(c.guru_nama)}` : ''}${namaProg.get(c.program_id) ? ` · ${h(namaProg.get(c.program_id))}` : ''}</div>
      </a>`).join('') : '<div class="kad kosong">Belum ada course. Mula dengan <b>Tambah course</b>.</div>'}`;
}

async function borangCourse(id) {
  const c = id ? await api('GET', `course/${id}`) : { tajuk: '', huraian: '', akses: 'ahli', golongan: 'awam', status: 'draf', urutan: '', guru_emel: null, semakan: null };
  const v = { ...c, ...(c.semakan || {}) }; // guru menyunting versi cadangan jika ada
  const [guru, prog] = ADMIN() ? await Promise.all([api('GET', 'guru').catch(() => []), api('GET', 'program').catch(() => [])]) : [[], []];
  app.innerHTML = `
    <p><a href="${id ? `#/course/${id}` : '#/'}">&larr; Kembali</a></p>
    <h1>${id ? 'Sunting course' : 'Course baru'}</h1>
    <form class="kad" data-borang="course" data-id="${id || ''}" novalidate>
      <div class="ralat" hidden></div>
      ${kotakCatatan(c)}${kotakSemakan(c)}
      <label for="tajuk">Tajuk</label>
      <input type="text" id="tajuk" name="tajuk" maxlength="120" value="${h(v.tajuk)}" required>
      <label for="huraian">Huraian</label>
      <textarea id="huraian" name="huraian" maxlength="2000">${h(v.huraian)}</textarea>
      <label>Akses</label>
      <div class="pilihan">
        <label><input type="radio" name="akses" value="ahli" ${v.akses === 'ahli' ? 'checked' : ''}> Berbayar (pelanggan Advance)</label>
        <label><input type="radio" name="akses" value="percuma" ${v.akses === 'percuma' ? 'checked' : ''}> Percuma (semua pelajar)</label>
      </div>
      <label for="golongan">Siapa boleh lihat</label>
      <select id="golongan" name="golongan">${Object.entries(LABEL_GOLONGAN).map(([k, t]) => `<option value="${k}" ${(v.golongan || 'awam') === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <div class="bantuan">Selain "Semua", course tidak muncul langsung kepada orang awam. Pelajar tidak nampak course ahli organisasi. <b>Pemegang kod</b>: hanya pengguna yang memasukkan kod untuk course ini nampak silibusnya (menonton course berbayar masih perlu langganan). Kod dicipta di menu <b>Kod golongan</b>.</div>
      ${pilihanStatus(c.status, 'course')}
      ${ADMIN() ? `
      <label for="guru_emel">Guru</label>
      <select id="guru_emel" name="guru_emel"><option value="">Tiada (diurus admin)</option>${guru.map((g) => `<option value="${h(g.emel)}" ${g.emel === c.guru_emel ? 'selected' : ''}>${h(g.nama)} (${h(g.emel)})</option>`).join('')}</select>
      <div class="bantuan">Guru boleh menyunting course ini dan kuliahnya. Setiap penerbitan dan perubahan perlu kelulusan admin.</div>
      <label for="program_id">Program (sub tab LMS)</label>
      <select id="program_id" name="program_id"><option value="">Tiada (hanya di tab Semua)</option>${prog.map((p) => `<option value="${p.id}" ${p.id === c.program_id ? 'selected' : ''}>${h(p.tajuk)}</option>`).join('')}</select>
      <div class="bantuan">Course dipaparkan di bawah sub tab program ini dan di tab Semua. Urus senarai program di menu <b>Program LMS</b>.</div>
      <label for="urutan">Urutan</label>
      <input type="number" id="urutan" name="urutan" min="0" max="9999" value="${h(c.urutan)}">
      <div class="bantuan">Nombor kecil dipaparkan dahulu. Biarkan kosong untuk letak di hujung.</div>` : ''}
      <div class="tindakan">
        <button type="submit">Simpan</button>
        ${id && (ADMIN() || c.status !== 'terbit') ? `<button type="button" class="bahaya" data-act="padam-course" data-id="${id}">Padam course</button>` : ''}
      </div>
    </form>`;
}

async function butiranCourse(id) {
  const c = await api('GET', `course/${id}`);
  const terbit = c.subject.filter((s) => s.status === 'terbit');
  const amaran = [];
  if (c.status === 'draf') amaran.push(ADMIN() ? 'Course ini masih <b>draf</b>: pelajar belum nampak. Sunting course dan pilih Terbit bila sedia.'
    : 'Course ini masih <b>draf</b>. Bila sedia, sunting course dan pilih <b>Hantar untuk kelulusan admin</b>.');
  else if (c.status === 'menunggu') amaran.push('Course ini sedang <b>menunggu kelulusan</b> admin.');
  else if (!terbit.length) amaran.push('Course ini diterbitkan tetapi belum ada subject yang diterbitkan.');
  if (c.akses === 'ahli' && terbit.length && !terbit.some((s) => s.pratonton)) amaran.push('Tiada subject pratonton: pelajar tanpa langganan tak dapat menonton apa-apa dalam course ini. Tandakan video intro sebagai pratonton jika mahu.');
  app.innerHTML = `
    <p><a href="#/">&larr; Semua course</a></p>
    <div class="baris antara">
      <div><h1>${h(c.tajuk)}</h1><div class="baris" style="margin-top:6px">${lencanaAkses(c.akses)} ${lencanaGolongan(c.golongan)} ${lencanaStatus(c.status)} ${c.semakan ? '<span class="lencana pratonton">Perubahan menunggu</span>' : ''}${ADMIN() && c.guru_nama ? `<span class="kecil">Guru: ${h(c.guru_nama)}</span>` : ''}</div></div>
      <div class="baris"><a class="butang kedua" href="#/course/${id}/sunting">Sunting course</a><a class="butang" href="#/course/${id}/subject/baru">Tambah subject</a></div>
    </div>
    ${c.huraian ? `<p>${h(c.huraian)}</p>` : ''}
    ${kotakCatatan(c)}
    ${amaran.map((a) => `<div class="info">${a}</div>`).join('')}
    <h2>Subject (${c.subject.length})</h2>
    ${c.subject.length ? c.subject.map((s, i) => `
      <div class="kad subject">
        ${gambarVideo(s.video_id)}
        <div class="isi">
          <b>${i + 1}. ${h(s.tajuk)}</b>
          <div class="baris">${lencanaStatus(s.status)} ${s.pratonton && c.akses === 'ahli' ? '<span class="lencana pratonton">Pratonton percuma</span>' : ''}
            ${s.semakan ? '<span class="lencana pratonton">Perubahan menunggu</span>' : ''}${s.catatan_semakan ? '<span class="lencana draf">Ada catatan admin</span>' : ''}
            ${s.status === 'terbit' ? `<span class="kecil">${s.bil_khatam} pelajar khatam</span>` : ''}</div>
        </div>
        <div class="baris alat">
          <button class="kedua ikon" title="Naik" aria-label="Naikkan ${h(s.tajuk)}" data-act="alih" data-course="${id}" data-id="${s.id}" data-arah="-1" ${i === 0 ? 'disabled' : ''}>&uarr;</button>
          <button class="kedua ikon" title="Turun" aria-label="Turunkan ${h(s.tajuk)}" data-act="alih" data-course="${id}" data-id="${s.id}" data-arah="1" ${i === c.subject.length - 1 ? 'disabled' : ''}>&darr;</button>
          <a class="butang kedua" href="#/course/${id}/subject/${s.id}">Sunting</a>
        </div>
      </div>`).join('') : '<div class="kad kosong">Belum ada subject. Tekan <b>Tambah subject</b>.</div>'}`;
}

async function borangSubject(cid, sid) {
  const c = await api('GET', `course/${cid}`);
  const s0 = sid ? c.subject.find((x) => String(x.id) === String(sid)) : { tajuk: '', huraian: '', video_id: null, pratonton: false, status: 'draf', semakan: null };
  if (!s0) throw new RalatApi({ ralat: 'tidak-dijumpai' }, 404);
  const s = { ...s0, ...(s0.semakan || {}) }; // versi cadangan guru jika ada
  app.innerHTML = `
    <p><a href="#/course/${cid}">&larr; ${h(c.tajuk)}</a></p>
    <h1>${sid ? 'Sunting subject' : 'Subject baru'}</h1>
    <form class="kad" data-borang="subject" data-course="${cid}" data-id="${sid || ''}" novalidate>
      <div class="ralat" hidden></div>
      ${kotakCatatan(s0)}${kotakSemakan(s0)}
      <label for="tajuk">Tajuk</label>
      <input type="text" id="tajuk" name="tajuk" maxlength="120" value="${h(s.tajuk)}" required>
      <label for="video">Pautan video atau audio (YouTube atau Google Drive)</label>
      <input type="url" id="video" name="video" inputmode="url" placeholder="https://youtu.be/... atau https://drive.google.com/file/d/.../view" value="${h(pautanVideo(s.video_id))}">
      <div class="bantuan">YouTube: tampal pautan dari butang Share, sebaiknya <b>Unlisted</b>. Google Drive: klik kanan fail, <b>Kongsi</b>, tukar Akses am kepada <b>Sesiapa yang mempunyai pautan</b> (Pelihat), kemudian tampal pautan. Boleh video atau audio (MP3). Drive tidak menanda kuliah selesai secara automatik; pelajar tekan <b>Tandakan selesai</b>.</div>
      ${s.video_id ? `<div class="subject" style="margin-top:8px">${gambarVideo(s.video_id)}<span class="kecil">Video ${s0.semakan && 'video_id' in s0.semakan ? 'dicadangkan' : 'semasa'}</span></div>` : ''}
      <label for="huraian">Huraian</label>
      <textarea id="huraian" name="huraian" maxlength="2000">${h(s.huraian)}</textarea>
      <label>Pratonton</label>
      <div class="pilihan"><label><input type="checkbox" name="pratonton" ${s.pratonton ? 'checked' : ''}> Percuma untuk semua (contoh: video intro)</label></div>
      ${c.akses === 'percuma' ? '<div class="bantuan">Course ini percuma, jadi semua subject sudah terbuka.</div>' : ''}
      ${pilihanStatus(s0.status, 'subject')}
      <div class="tindakan">
        <button type="submit">Simpan</button>
        ${sid && (ADMIN() || s0.status !== 'terbit') ? `<button type="button" class="bahaya" data-act="padam-subject" data-course="${cid}" data-id="${sid}">Padam subject</button>` : ''}
      </div>
    </form>
    <div class="kad" id="kad-nota" data-subject="${sid || ''}">${sid ? 'Memuatkan nota…' : '<h2>Nota PDF</h2><p class="bantuan">Simpan subject ini dahulu, kemudian buka semula untuk memuat naik nota.</p>'}</div>`;
  if (sid) segarNota(sid);
}

// ---------- kelulusan (admin) ----------

const NAMA_MEDAN = { tajuk: 'Tajuk', huraian: 'Huraian', akses: 'Akses', video_id: 'Video', pratonton: 'Pratonton', tempoh_saat: 'Tempoh' };
function nilaiMedan(k, v) {
  if (k === 'video_id') return v ? `<a href="${h(pautanVideo(v))}" target="_blank" rel="noopener">${h(pautanVideo(v).replace(/^https:\/\//, ''))}</a>` : '(tiada)';
  if (k === 'pratonton') return v ? 'Ya' : 'Tidak';
  if (k === 'akses') return v === 'percuma' ? 'Percuma' : 'Berbayar';
  const t = String(v ?? '');
  return t ? h(t.length > 400 ? t.slice(0, 400) + '…' : t) : '<i>(kosong)</i>';
}
const butangKelulusan = (jenis, id) => `<div class="baris" style="margin-top:12px">
  <button data-act="lulus" data-jenis="${jenis}" data-id="${id}">Lulus</button>
  <button class="bahaya" data-act="tolak" data-jenis="${jenis}" data-id="${id}">Tolak</button></div>`;

async function halamanKelulusan() {
  const q = await api('GET', 'kelulusan');
  const bahagian = (tajuk, senarai, papar) => `<h2>${tajuk} (${senarai.length})</h2>${senarai.length ? senarai.map(papar).join('') : '<p class="kecil">Tiada.</p>'}`;
  app.innerHTML = `
    <p><a href="#/">&larr; Senarai course</a></p>
    <h1>Kelulusan</h1>
    <p class="kecil">Kandungan daripada guru hanya dipaparkan kepada pelajar selepas diluluskan. Tolak akan meminta catatan yang dilihat guru.</p>
    ${bahagian('Course baru', q.course, (c) => `<div class="kad"><b>${h(c.tajuk)}</b> ${lencanaAkses(c.akses)}
      <div class="kecil">Guru: ${h(c.guru_nama || '-')} · <a href="#/course/${c.id}">Lihat course</a></div>${c.huraian ? `<p>${h(c.huraian)}</p>` : ''}${butangKelulusan('course', c.id)}</div>`)}
    ${bahagian('Kuliah baru', q.subject, (s) => `<div class="kad subject">${gambarVideo(s.video_id)}<div class="isi"><b>${h(s.tajuk)}</b>
      <div class="kecil">${h(s.course_tajuk)} · Guru: ${h(s.guru_nama || '-')} · <a href="#/course/${s.course_id}/subject/${s.id}">Lihat</a>${s.video_id ? ` · <a href="${h(pautanVideo(s.video_id))}" target="_blank" rel="noopener">Tonton</a>` : ''}</div>
      ${butangKelulusan('subject', s.id)}</div></div>`)}
    ${bahagian('Perubahan pada kandungan terbit', q.perubahan, (k) => `<div class="kad"><b>${k.jenis === 'course' ? 'Course' : 'Kuliah'}: ${h(k.tajuk)}</b>
      <div class="kecil">Guru: ${h(k.guru_nama || '-')}</div>
      <table class="beza"><thead><tr><th>Medan</th><th>Sekarang</th><th>Dicadangkan</th></tr></thead><tbody>
      ${Object.keys(k.perubahan).map((m) => `<tr><td>${NAMA_MEDAN[m] || h(m)}</td><td>${nilaiMedan(m, k.semasa[m])}</td><td>${nilaiMedan(m, k.perubahan[m])}</td></tr>`).join('')}
      </tbody></table>${butangKelulusan('perubahan', k.id)}</div>`)}
    ${bahagian('Nota PDF', q.nota, (n) => `<div class="kad"><b>${h(n.nama)}</b> <span class="kecil">${saizTeks(n.saiz)}</span>
      <div class="kecil">${h(n.course_tajuk)} · ${h(n.subject_tajuk)} · Guru: ${h(n.guru_nama || '-')} · <a href="/api/admin/nota/${n.id}" target="_blank" rel="noopener">Buka PDF</a></div>${butangKelulusan('nota', n.id)}</div>`)}`;
}

// ---------- soal jawab (admin dan guru) ----------

async function halamanSoalan(status) {
  const d = await api('GET', `soalan?status=${status}`);
  const kad = (q) => `<div class="kad soalan-kad" data-soalan="${q.id}">
    <div class="baris antara" style="margin:0"><div class="kecil"><b>${h(q.course_tajuk)}</b> · <a href="/#/subject/${q.subject_id}" target="_blank" rel="noopener">${h(q.subject_tajuk)}</a></div>
      ${q.tersembunyi ? '<span class="lencana draf">Disorok</span>' : ''}</div>
    <div class="kecil" style="margin-top:6px">${h(q.nama_penanya || 'Pelajar')}${ADMIN() && q.emel_penanya ? ` (${h(q.emel_penanya)})` : ''} · ${tarikhMy(q.dicipta_pada)}</div>
    <p class="soalan-teks">${h(q.teks)}</p>
    <label for="j-${q.id}">${q.jawapan ? 'Jawapan' + (q.penjawab_nama ? ` (${h(q.penjawab_nama)}, ${tarikhMy(q.dijawab_pada)})` : '') : 'Jawapan anda'}</label>
    <textarea id="j-${q.id}" maxlength="4000" style="min-height:96px" placeholder="Tulis jawapan. Selepas dihantar, ia terus dipaparkan kepada pelajar.">${h(q.jawapan || '')}</textarea>
    <div class="ralat" hidden></div>
    <div class="tindakan" style="margin-top:12px">
      <button type="button" data-act="jawab" data-id="${q.id}">${q.jawapan ? 'Kemas kini jawapan' : 'Hantar jawapan'}</button>
      ${ADMIN() && q.jawapan ? `<button type="button" class="kedua" data-act="sorok-soalan" data-id="${q.id}" data-sorok="${q.tersembunyi ? '0' : '1'}">${q.tersembunyi ? 'Tunjuk semula' : 'Sorok daripada pelajar'}</button>` : ''}
      ${ADMIN() ? `<button type="button" class="bahaya" data-act="padam-soalan" data-id="${q.id}">Padam</button>` : ''}
    </div></div>`;
  app.innerHTML = `
    <p><a href="#/">&larr; Senarai course</a></p>
    <div class="baris antara"><h1>Soal jawab</h1>
      <div class="segmen" role="tablist" aria-label="Penapis soalan">
        <a href="#/soalan" role="tab" aria-selected="${status === 'menunggu'}">Menunggu${d.bil_menunggu ? ` (${d.bil_menunggu})` : ''}</a>
        <a href="#/soalan/dijawab" role="tab" aria-selected="${status === 'dijawab'}">Dijawab</a>
      </div></div>
    <p class="kecil">Soalan pelajar pada kuliah ${ADMIN() ? 'semua course' : 'course anda'}. Jawapan terus dipaparkan kepada pelajar; soalan yang belum dijawab tidak kelihatan kepada pelajar lain.</p>
    ${d.soalan.length ? d.soalan.map(kad).join('') : `<div class="kad kosong">${status === 'menunggu' ? 'Tiada soalan menunggu jawapan.' : 'Belum ada soalan yang dijawab.'}</div>`}`;
}

// ---------- guru (admin) ----------

async function halamanGuru() {
  const [senarai, adm] = await Promise.all([api('GET', 'guru'), api('GET', 'admin')]);
  app.innerHTML = `
    <p><a href="#/">&larr; Senarai course</a></p>
    <h1>Pasukan</h1>
    <h2 style="margin-top:8px">Admin</h2>
    <div class="kad">
      ${adm.utama.map((e) => `<div class="baris antara" style="margin:0 0 8px"><div><b>${h(e)}</b><div class="kecil">Admin utama (ditetapkan dalam Cloudflare, ADMIN_EMELS)</div></div></div>`).join('')}
      ${adm.tambahan.map((a) => `<div class="baris antara" style="margin:0 0 8px"><div><b>${h(a.emel)}</b><div class="kecil">Admin tambahan · ditambah oleh ${h(a.ditambah_oleh)} pada ${h(tarikhMy(a.dicipta_pada))}</div></div>
        ${adm.bolehUrus ? `<button class="bahaya" data-act="buang-admin" data-emel="${h(a.emel)}">Buang</button>` : ''}</div>`).join('')}
      ${adm.bolehUrus ? `<form data-borang="admin" novalidate style="margin-top:12px"><div class="ralat" hidden></div>
        <label for="emelAdmin">Tambah admin (emel Google)</label>
        <input type="text" id="emelAdmin" name="emel" inputmode="email" maxlength="120" placeholder="nama@gmail.com">
        <div class="bantuan">Admin tambahan mempunyai kuasa penuh panel kecuali menambah atau membuang admin. Bila dibuang, sesi mereka ditamatkan serta-merta.</div>
        <div class="tindakan"><button type="submit">Tambah admin</button></div></form>`
        : '<div class="bantuan">Hanya admin utama boleh menambah atau membuang admin.</div>'}
    </div>
    <h2>Guru</h2>
    <form class="kad" data-borang="guru" novalidate>
      <div class="ralat" hidden></div>
      <label for="emel">Emel Google guru</label>
      <input type="text" id="emel" name="emel" inputmode="email" maxlength="120" placeholder="nama@gmail.com">
      <label for="nama">Nama paparan</label>
      <input type="text" id="nama" name="nama" maxlength="80" placeholder="contoh: Ustaz Ali">
      <div class="bantuan">Guru log masuk di <b>/panel/</b> dengan akaun Google emel ini. Nama paparan dilihat pelajar pada course guru. Untuk menukar nama, tambah semula emel yang sama.</div>
      <div class="tindakan"><button type="submit">Simpan guru</button></div>
    </form>
    ${senarai.length ? senarai.map((g) => `<div class="kad"><div class="baris antara" style="margin:0"><div><b>${h(g.nama)}</b><div class="kecil">${h(g.emel)} · ${g.bil_course} course</div></div>
      <button class="bahaya" data-act="buang-guru" data-emel="${h(g.emel)}">Buang</button></div></div>`).join('') : '<div class="kad kosong">Belum ada guru.</div>'}`;
}

// ---------- pengguna (admin) ----------
const tapisPengguna = { cari: '', golongan: '', status: '' };
const LABEL_GOL_P = { awam: 'Orang awam', pelajar: 'Pelajar', ahli: 'Ahli organisasi' };
async function halamanPengguna(halaman = 0) {
  const kotakCari = document.getElementById('cariPengguna');
  if (kotakCari) { tapisPengguna.cari = kotakCari.value.trim(); tapisPengguna.golongan = document.getElementById('tapisGolongan').value; tapisPengguna.status = document.getElementById('tapisStatus').value; }
  const d = await api('GET', 'pengguna?' + new URLSearchParams({ ...tapisPengguna, halaman }));
  const hari = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  const pilih = (id, nilai, pilihan) => `<select id="${id}">${pilihan.map(([v, t]) => `<option value="${v}" ${nilai === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  const golTeks = (p) => (p.golongan === null || p.golongan === undefined ? 'Belum memilih' : LABEL_GOL_P[p.golongan] + (p.golongan_tamat ? ` hingga ${tarikhMy(p.golongan_tamat + 'T00:00:00+08:00')}${p.golongan_tamat < hari ? ' (tamat)' : ''}` : ''));
  const langTeks = (p) => (p.langganan_tamat ? (p.langganan_tamat >= hari ? `Langganan aktif hingga ${tarikhMy(p.langganan_tamat + 'T00:00:00+08:00')}` : `Langganan tamat ${tarikhMy(p.langganan_tamat + 'T00:00:00+08:00')}`) : 'Tiada langganan');
  const akhir = Math.max(0, Math.ceil(d.jumlah / d.saiz) - 1);
  app.innerHTML = `
    <p><a href="#/">&larr; Senarai course</a></p>
    <div class="baris antara"><h1>Pengguna</h1><button class="kedua" data-act="eksport-pengguna">Eksport CSV</button></div>
    <form class="kad tapis-pengguna" data-borang="tapis-pengguna" novalidate><div class="ralat" hidden></div>
      <label for="cariPengguna">Cari nama atau emel</label>
      <input type="text" id="cariPengguna" maxlength="80" value="${h(tapisPengguna.cari)}" placeholder="contoh: aminah">
      <div class="dua-lajur">
        <div><label for="tapisGolongan">Golongan</label>${pilih('tapisGolongan', tapisPengguna.golongan, [['', 'Semua'], ['awam', 'Orang awam'], ['pelajar', 'Pelajar'], ['ahli', 'Ahli organisasi'], ['belum', 'Belum memilih']])}</div>
        <div><label for="tapisStatus">Status</label>${pilih('tapisStatus', tapisPengguna.status, [['', 'Semua'], ['langganan', 'Langganan aktif'], ['disekat', 'Disekat']])}</div>
      </div>
      <div class="tindakan"><button type="submit">Tapis</button></div>
    </form>
    <p class="kecil">${d.jumlah} pengguna${d.jumlah > d.saiz ? ` · halaman ${d.halaman + 1} daripada ${akhir + 1}` : ''}</p>
    ${d.senarai.length ? d.senarai.map((p) => `<div class="kad" id="pg-${p.id}">
      <div class="baris antara" style="margin:0;align-items:flex-start"><div style="min-width:0">
        <div class="baris" style="margin:0"><b>${h(p.nama || '(tiada nama)')}</b>${p.disekat ? '<span class="lencana bahaya-l">Disekat</span>' : ''}</div>
        <div class="kecil" style="overflow-wrap:anywhere">${h(p.emel)}</div>
        <div class="kecil" style="margin-top:4px">${h(golTeks(p))} · ${h(langTeks(p))}</div>
        <div class="kecil">Daftar ${h(tarikhMy(p.dicipta_pada))}${p.log_masuk_terakhir ? ` · log masuk terakhir ${h(tarikhMy(p.log_masuk_terakhir))}` : ''}${p.hari_sesi ? ` · sesi ${p.hari_sesi} hari` : ''}</div></div>
        <button class="kedua" data-act="buka-pengguna" data-id="${p.id}">Urus</button></div>
      <form id="pf-${p.id}" data-borang="urus-pengguna" data-id="${p.id}" hidden novalidate style="margin-top:12px;border-top:1px solid var(--line);padding-top:12px">
        <div class="ralat" hidden></div>
        <div class="dua-lajur">
          <div><label for="g-${p.id}">Golongan</label><select id="g-${p.id}" name="golongan">${['awam', 'pelajar', 'ahli'].map((g) => `<option value="${g}" ${(p.golongan || 'awam') === g ? 'selected' : ''}>${LABEL_GOL_P[g]}</option>`).join('')}</select></div>
          <div><label for="gt-${p.id}">Golongan tamat</label><input type="date" id="gt-${p.id}" name="golongan_tamat" value="${h(p.golongan_tamat || '')}"></div>
        </div>
        <div class="bantuan">Kosongkan tarikh untuk akses kekal. Orang awam tiada tarikh tamat.</div>
        <div class="kursus-pengguna" id="kpg-${p.id}"></div>
        <label for="hs-${p.id}">Tempoh log masuk khas (hari)</label>
        <input type="number" id="hs-${p.id}" name="hari_sesi" min="1" max="365" value="${p.hari_sesi ?? ''}" placeholder="kosong = ikut tetapan laman">
        <div class="tindakan" style="flex-wrap:wrap">
          <button type="submit">Simpan</button>
          <button type="button" class="kedua" data-act="keluar-pengguna" data-id="${p.id}">Log keluar semua peranti</button>
          <button type="button" class="${p.disekat ? 'kedua' : 'bahaya'}" data-act="sekat-pengguna" data-id="${p.id}" data-sekat="${p.disekat ? 0 : 1}">${p.disekat ? 'Nyahsekat' : 'Sekat akaun'}</button>
        </div>
      </form></div>`).join('') : '<div class="kad kosong">Tiada pengguna sepadan.</div>'}
    ${d.jumlah > d.saiz ? `<div class="baris antara">
      ${d.halaman > 0 ? `<button class="kedua" data-act="halaman-pengguna" data-halaman="${d.halaman - 1}">&larr; Sebelum</button>` : '<span></span>'}
      ${d.halaman < akhir ? `<button class="kedua" data-act="halaman-pengguna" data-halaman="${d.halaman + 1}">Seterusnya &rarr;</button>` : ''}</div>` : ''}`;
}

async function muatKursusPengguna(id) {
  const kotak = document.getElementById('kpg-' + id); if (!kotak) return;
  const senarai = await api('GET', `pengguna/${id}/kursus`);
  const hari = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  kotak.innerHTML = senarai.length ? `<label>Course khas (daripada kod course)</label><ul class="kecil" style="margin:4px 0 0;padding-left:18px">${senarai.map((c) => `<li>${h(c.tajuk)}${c.tamat ? ` · hingga ${h(tarikhMy(c.tamat + 'T00:00:00+08:00'))}${c.tamat < hari ? ' (tamat)' : ''}` : ' · kekal'}
    <button type="button" class="kedua" style="padding:2px 8px;margin-left:6px" data-act="tarik-kursus" data-id="${id}" data-course="${c.course_id}">Tarik balik</button></li>`).join('')}</ul>` : '';
}

// ---------- kod golongan (admin) ----------
// Satu mekanisme sahaja: "had guna". Kosong = kod kongsi untuk satu kelas/kumpulan; 1 = kod peribadi sekali guna.
// Program: sub tab di bawah Kuliah Haraki LMS (contoh LMS 1 - Nizam Tarbiyyah PAS). Course dimasukkan melalui borang course.
async function halamanProgram() {
  const senarai = await api('GET', 'program');
  app.innerHTML = `
    <p><a href="#/">&larr; Senarai course</a></p>
    <h1>Program LMS</h1>
    <div class="bantuan" style="margin-bottom:12px">Setiap program menjadi sub tab di bawah <b>Kuliah Haraki LMS</b> (menu atas dan halaman LMS). Untuk memasukkan course ke dalam program, buka course itu dan pilih <b>Program</b>. Nombor urutan kecil dipaparkan dahulu.</div>
    <form class="kad" data-borang="program" novalidate>
      <div class="ralat" hidden></div>
      <label for="pt-baru">Tajuk program baru</label>
      <input type="text" id="pt-baru" name="tajuk" maxlength="80" placeholder="contoh: LMS 5 - Kuliah Maghrib" required>
      <label for="ph-baru">Huraian (pilihan, dipaparkan di atas senarai siri)</label>
      <textarea id="ph-baru" name="huraian" maxlength="500" style="min-height:70px"></textarea>
      <div class="tindakan"><button type="submit">Tambah program</button></div>
    </form>
    ${senarai.length ? senarai.map((p) => `
    <form class="kad" id="prog-${p.id}" data-borang="program" data-id="${p.id}" novalidate>
      <div class="ralat" hidden></div>
      <div class="baris antara" style="margin:0"><b>${h(p.tajuk)}</b><span class="kecil">${p.bil_course} course</span></div>
      <div class="kecil">Alamat: <a href="/lms/#/program/${encodeURIComponent(p.slug)}" target="_blank" rel="noopener">/lms/#/program/${h(p.slug)}</a></div>
      <label for="pt-${p.id}">Tajuk</label>
      <input type="text" id="pt-${p.id}" name="tajuk" maxlength="80" value="${h(p.tajuk)}" required>
      <label for="ph-${p.id}">Huraian</label>
      <textarea id="ph-${p.id}" name="huraian" maxlength="500" style="min-height:70px">${h(p.huraian)}</textarea>
      <label for="pu-${p.id}">Urutan</label>
      <input type="number" id="pu-${p.id}" name="urutan" min="0" max="9999" value="${h(p.urutan)}">
      <div class="tindakan"><button type="submit">Simpan</button>
        <button type="button" class="bahaya" data-act="padam-program" data-id="${p.id}" ${p.bil_course ? 'disabled title="Pindahkan course ke program lain dahulu"' : ''}>Padam</button></div>
    </form>`).join('') : '<div class="kad kosong">Belum ada program. Tambah yang pertama di atas.</div>'}`;
}

async function halamanKod() {
  const [senarai, kursusSemua] = await Promise.all([api('GET', 'kod'), api('GET', 'course')]);
  const tajukC = new Map(kursusSemua.map((c) => [c.id, c.tajuk]));
  const labelKod = (k) => (k.golongan === 'ahli' ? 'Ahli organisasi' : k.golongan === 'kursus' ? 'Course tertentu' : 'Pelajar');
  const statusKod = (k) => (!k.aktif ? '<span class="lencana draf">Dimatikan</span>'
    : k.tamat_pada && k.tamat_pada < new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10) ? '<span class="lencana draf">Tamat</span>'
    : k.had_guna != null && k.bil_guna >= k.had_guna ? '<span class="lencana draf">Penuh</span>' : '<span class="lencana">Aktif</span>');
  app.innerHTML = `
    <p><a href="#/">&larr; Senarai course</a></p>
    <h1>Kod golongan</h1>
    <div class="bantuan" style="margin-bottom:12px">Pengguna memasukkan kod semasa mendaftar (atau di halaman Akaun). Kod pelajar / ahli organisasi membuka course golongan itu. Kod <b>course tertentu</b> membuka course yang dipilih sahaja (tetapkan "Siapa boleh lihat" course itu kepada Pemegang kod). Langganan masih diperlukan untuk kandungan berbayar.</div>
    <form class="kad" data-borang="kod" novalidate>
      <div class="ralat" hidden></div>
      <label for="kgolongan">Golongan</label>
      <select id="kgolongan" name="golongan" data-kgolongan><option value="pelajar">Pelajar</option><option value="ahli">Ahli organisasi</option><option value="kursus">Course tertentu sahaja</option></select>
      <fieldset class="pilih-kursus" data-pilih-kursus hidden><legend>Course yang dibuka oleh kod ini</legend>
        ${kursusSemua.length ? kursusSemua.map((c) => `<label class="semak"><input type="checkbox" name="kursus" value="${c.id}"> ${h(c.tajuk)} ${lencanaGolongan(c.golongan)}${c.status !== 'terbit' ? ' <span class="kecil">(belum terbit)</span>' : ''}</label>`).join('') : '<div class="kecil">Belum ada course.</div>'}
        <div class="bantuan">Tetapkan "Siapa boleh lihat" course ini kepada <b>Pemegang kod course ini sahaja</b> supaya orang awam tidak nampak.</div></fieldset>
      <label for="klabel">Label (untuk rujukan anda)</label>
      <input type="text" id="klabel" name="label" maxlength="60" placeholder="contoh: Kelas Tafsir UIA 2026">
      <label for="kbulan">Tempoh akses selepas kod dimasukkan</label>
      <select id="kbulan" name="bulan_akses">${[1, 2, 3, 6, 12].map((n) => `<option value="${n}" ${n === 1 ? 'selected' : ''}>${n} bulan</option>`).join('')}<option value="0">Kekal (tiada tamat)</option></select>
      <div class="bantuan">Pengguna yang memasukkan kod sama sekali lagi sebelum tamat akan disambung dari tarikh tamat sedia ada.</div>
      <label for="khad">Had guna</label>
      <input type="number" id="khad" name="had_guna" min="1" max="100000" placeholder="kosong = tanpa had">
      <div class="bantuan"><b>Kosong</b>: satu kod dikongsi seluruh kelas. <b>1</b>: kod peribadi, hanya seorang boleh guna. Nombor lain: had bilangan orang.</div>
      <label for="ktamat">Kod boleh dimasukkan sehingga (pilihan)</label>
      <input type="date" id="ktamat" name="tamat_pada">
      <label for="kbilangan">Bilangan kod</label>
      <input type="number" id="kbilangan" name="bilangan" min="1" max="200" value="1">
      <label for="kkod">Kod sendiri (pilihan, hanya jika bilangan 1)</label>
      <input type="text" id="kkod" name="kod" maxlength="24" placeholder="kosong = dijana rawak, contoh TAFSIR2026">
      <div class="tindakan"><button type="submit">Cipta kod</button></div>
    </form>
    <div id="kodBaru"></div>
    ${senarai.length ? senarai.map((k) => `<div class="kad"><div class="baris antara" style="margin:0;align-items:flex-start"><div>
        <div class="baris" style="margin:0"><b class="kod-teks">${h(k.kod_papar)}</b> <span class="lencana ${k.golongan === 'ahli' ? 'ahli' : ''}">${labelKod(k)}</span> ${statusKod(k)}</div>
        ${k.golongan === 'kursus' ? `<div class="kecil" style="margin-top:4px">Membuka: ${(k.kursus || []).map((id) => h(tajukC.get(id) || '(course dipadam)')).join(', ') || '-'}</div>` : ''}
        <div class="kecil" style="margin-top:4px">${k.label ? h(k.label) + ' · ' : ''}${k.bulan_akses ? `${k.bulan_akses} bulan akses` : 'akses kekal'} · digunakan ${k.bil_guna}${k.had_guna != null ? '/' + k.had_guna : ''} kali${k.tamat_pada ? ' · boleh dimasukkan hingga ' + h(tarikhMy(k.tamat_pada + 'T00:00:00+08:00')) : ''}</div>
        <div class="kod-pengguna" id="kp-${k.id}"></div></div>
      <div class="baris" style="margin:0;flex-wrap:wrap;justify-content:flex-end">
        <button class="kedua" data-act="salin-kod" data-kod="${h(k.kod_papar)}">Salin</button>
        ${k.bil_guna ? `<button class="kedua" data-act="pengguna-kod" data-id="${k.id}">Pengguna</button>` : ''}
        <button class="kedua" data-act="aktif-kod" data-id="${k.id}" data-aktif="${k.aktif ? 0 : 1}">${k.aktif ? 'Matikan' : 'Hidupkan'}</button>
        ${k.bil_guna ? '' : `<button class="bahaya" data-act="padam-kod" data-id="${k.id}">Padam</button>`}</div></div></div>`).join('')
      : '<div class="kad kosong">Belum ada kod.</div>'}`;
}

// ---------- artikel ----------

const SASARAN = 2000;
const kiraPerkataan = (isi) => String(isi || '').replace(/!\[([^\]]*)\]\([^)]*\)/g, ' $1 ').replace(/\[([^\]]+)\]\([^)]*\)/g, ' $1 ').replace(/[#>*_`]/g, ' ')
  .split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).length;
const tarikhMy = (iso) => { if (!iso) return ''; const d = new Date(Date.parse(iso) + 8 * 3600e3).toISOString().slice(0, 10); return `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`; };

// Artikel, Aktiviti (galeri bergambar) dan Tentang Kami berkongsi satu borang dan satu jadual; jenis menentukan laluan di laman.
const JENIS_P = {
  artikel: { route: 'artikel', awalan: '/artikel', nama: 'artikel', Nama: 'Artikel' },
  aktiviti: { route: 'aktiviti', awalan: '/aktiviti', nama: 'aktiviti', Nama: 'Aktiviti' },
  halaman: { route: 'tentang', awalan: '/tentang-kami', nama: 'halaman', Nama: 'Tentang Kami' },
};

async function senaraiArtikel(jenis = 'artikel') {
  const J = JENIS_P[jenis];
  const senarai = await api('GET', `artikel?jenis=${jenis}`);
  app.innerHTML = `
    <div class="baris antara"><h1>${J.Nama}</h1><a class="butang" href="#/${J.route}/baru">Tambah ${J.nama}</a></div>
    ${senarai.length ? senarai.map((a) => `<a class="kad" href="#/${J.route}/${a.id}">
      <div class="baris antara" style="margin:0"><b>${h(a.tajuk)}</b>${lencanaStatus(a.status)}</div>
      <div class="kecil" style="margin-top:6px">${a.bil_perkataan} perkataan${a.bil_perkataan < SASARAN ? ` (sasaran ${SASARAN})` : ''} · ${J.awalan}/${h(a.slug)}${a.diterbit_pada ? ' · terbit ' + tarikhMy(a.diterbit_pada) : ''}</div></a>`).join('')
      : `<div class="kad kosong">Belum ada ${J.nama}. Tekan <b>Tambah ${J.nama}</b>.</div>`}`;
}

async function borangArtikel(id, jenisBaru = 'artikel') {
  const a = id ? await api('GET', `artikel/${id}`) : { jenis: jenisBaru, tajuk: '', slug: '', ringkasan: '', meta_description: '', gambar: null, gambar_alt: '', isi: '', status: 'draf', diterbit_pada: null, bil_perkataan: 0 };
  const dikunci = !!a.diterbit_pada;
  const jenis = a.jenis || 'artikel', J = JENIS_P[jenis], halaman = jenis === 'halaman';
  app.innerHTML = `
    <p><a href="${halaman ? '#/' : `#/${J.route}`}">&larr; ${halaman ? 'Senarai course' : `Senarai ${J.nama}`}</a></p>
    <h1>${halaman ? 'Tentang Kami' : id ? `Sunting ${J.nama}` : `${J.Nama} baru`}</h1>
    ${halaman ? '<div class="bantuan" style="margin-bottom:10px">Kandungan halaman <b>/tentang-kami</b>. Terbitkan supaya pelawat dapat melihatnya.</div>' : ''}
    <form class="kad" data-borang="artikel" data-id="${id || ''}" data-jenis="${jenis}" novalidate>
      <div class="ralat" hidden></div>
      <div class="info" id="artikel-ok" hidden>Disimpan.</div>
      <label for="tajuk">Tajuk (jadi tajuk H1 dan tajuk di Google)</label>
      <input type="text" id="tajuk" name="tajuk" maxlength="120" value="${h(a.tajuk)}" required>
      ${halaman ? '<input type="hidden" id="slug" name="slug" value="tentang-kami" readonly>' : `<label for="slug">Slug (alamat ${J.nama})</label>
      <input type="text" id="slug" name="slug" maxlength="80" value="${h(a.slug)}" placeholder="dijana daripada tajuk jika dikosongkan" ${dikunci ? 'readonly' : ''}>
      <div class="bantuan">${dikunci ? `Dikunci kerana ${J.nama} pernah diterbitkan.` : 'Hanya huruf kecil, nombor dan sempang. Tidak boleh ditukar selepas diterbitkan.'}${a.slug ? ` Alamat: <b>${J.awalan}/${h(a.slug)}</b>` : ''}</div>`}
      <label for="ringkasan">Ringkasan (dipaparkan pada kad artikel di laman)</label>
      <textarea id="ringkasan" name="ringkasan" maxlength="200" style="min-height:70px">${h(a.ringkasan)}</textarea>
      <div class="bantuan" id="kira-ringkasan"></div>
      <label for="meta_description">Meta description (teks di bawah tajuk dalam hasil carian Google)</label>
      <textarea id="meta_description" name="meta_description" maxlength="200" style="min-height:70px" placeholder="Kosongkan untuk guna ringkasan">${h(a.meta_description)}</textarea>
      <div class="bantuan" id="kira-meta"></div>
      <label>Gambar utama</label>
      <input type="hidden" name="gambar" id="gambar" value="${h(a.gambar || '')}">
      <div id="pratonton-gambar"></div>
      <div class="baris" style="margin-top:8px">
        <input type="file" id="failGambar" accept="image/png,image/jpeg,image/webp" data-gambar-utama>
        <button type="button" class="kedua" data-act="buang-gambar" id="butangBuangGambar" hidden>Buang gambar</button>
      </div>
      <div class="bantuan">Dikecilkan automatik (lebar maksimum 1600px). Nisbah 16:9 paling sesuai. Gambar ini juga dipaparkan bila artikel dikongsi di WhatsApp dan Facebook.</div>
      <label for="gambar_alt">Teks alt gambar utama (penerangan gambar untuk Google)</label>
      <input type="text" id="gambar_alt" name="gambar_alt" maxlength="150" value="${h(a.gambar_alt)}" placeholder="contoh: Pelajar menadah kitab di masjid">
      <div class="baris antara" style="margin-top:16px"><label for="isi" style="margin:0">Isi ${halaman ? 'halaman' : J.nama}</label>
        <span class="baris" style="gap:8px"><button type="button" class="butang kedua" data-tebal title="Tebal (Ctrl+B): pilih teks dahulu" aria-label="Tebal" style="margin:0;font-weight:900;min-width:44px">B</button>
        <button type="button" class="butang kedua" data-condong title="Condong (Ctrl+I): pilih teks dahulu" aria-label="Condong" style="margin:0;font-style:italic;font-family:Georgia,serif;font-weight:700;min-width:44px">I</button>
        <label class="butang kedua" style="margin:0;font-weight:600">Masukkan gambar<input type="file" accept="image/png,image/jpeg,image/webp" data-gambar-isi hidden></label></span></div>
      <textarea id="isi" name="isi" style="min-height:420px;font-family:inherit;line-height:1.6">${h(a.isi)}</textarea>
      <div class="bantuan" id="kira-isi"></div>
      <details style="margin-top:10px"><summary class="kecil" style="cursor:pointer">Panduan format</summary>
        <div class="bantuan" style="line-height:1.7">
          <code>## Tajuk bahagian</code> · <code>### Tajuk kecil</code><br>
          <code>**tebal**</code> · <code>*condong*</code><br>
          <code>- senarai</code> · <code>1. senarai bernombor</code> · <code>&gt; petikan</code> · <code>---</code> garis<br>
          <code>[teks pautan](https://contoh.com)</code> atau <code>[kuliah](/#/course/slug)</code><br>
          Gambar: tekan <b>Masukkan gambar</b> di atas kotak isi (dimuat naik dan disisip di kedudukan kursor). Tukar teks dalam <code>![...]</code> kepada penerangan gambar.<br>
          Tekan Enter sekali untuk baris baharu (susunan baris dikekalkan), dua kali untuk perenggan baharu. Jangan taip tajuk artikel sekali lagi dalam isi; tajuk di atas sudah menjadi H1.
        </div></details>
      <label>Status</label>
      <div class="pilihan">
        <label><input type="radio" name="status" value="draf" ${a.status === 'draf' ? 'checked' : ''}> Draf</label>
        <label><input type="radio" name="status" value="terbit" ${a.status === 'terbit' ? 'checked' : ''}> Terbit</label>
      </div>
      <div class="tindakan">
        <button type="submit">Simpan</button>
        ${id ? `<a class="butang kedua" href="${halaman ? J.awalan : `${J.awalan}/${h(a.slug)}`}" target="_blank" rel="noopener">${a.status === 'terbit' ? 'Lihat di laman' : 'Pratonton draf'}</a>
          ${halaman ? '' : `<button type="button" class="bahaya" data-act="padam-artikel" data-id="${id}" data-jenis="${jenis}">Padam</button>`}` : ''}
      </div>
    </form>`;
  kemaskiniKiraArtikel();
  paparGambarUtama(a.gambar);
}

function kemaskiniKiraArtikel() {
  const isi = document.getElementById('isi'), rg = document.getElementById('ringkasan');
  if (!isi || !rg) return;
  const n = kiraPerkataan(isi.value);
  const k = document.getElementById('kira-isi');
  k.textContent = `${n} perkataan${n >= SASARAN ? ' (sasaran 2000 dicapai)' : `, kurang ${SASARAN - n} untuk sasaran ${SASARAN}`}`;
  k.style.color = n >= SASARAN ? 'var(--ok)' : '';
  const l = rg.value.trim().length;
  document.getElementById('kira-ringkasan').textContent = `${l} aksara`;
  const m = document.getElementById('meta_description').value.trim().length;
  const km = document.getElementById('kira-meta');
  km.textContent = !m ? 'Kosong: ringkasan akan digunakan sebagai meta description.'
    : `${m} aksara${m > 160 ? ' (terlalu panjang: Google biasanya memotong selepas kira-kira 155 hingga 160)' : m < 70 ? ' (agak pendek: sasaran 120 hingga 160)' : ' (baik)'}`;
  km.style.color = m > 160 ? 'var(--warn)' : '';
}

// ---------- gambar artikel: dikecilkan di pelayar, kemudian dimuat naik ke /api/admin/media ----------

async function kecilkanGambar(fail) {
  try {
    const bmp = await createImageBitmap(fail);
    const skala = Math.min(1, 1600 / bmp.width);
    const kanvas = document.createElement('canvas');
    kanvas.width = Math.round(bmp.width * skala); kanvas.height = Math.round(bmp.height * skala);
    kanvas.getContext('2d').drawImage(bmp, 0, 0, kanvas.width, kanvas.height);
    for (const [jenis, mutu] of [['image/webp', 0.82], ['image/jpeg', 0.85]]) {
      const blob = await new Promise((r) => kanvas.toBlob(r, jenis, mutu));
      if (blob && blob.type === jenis) return blob; // Safari lama tidak menyokong webp: cuba jpeg
    }
  } catch { /* pelayar tidak menyokong: hantar fail asal, pelayan menyemak jenis dan saiz */ }
  return fail;
}

async function muatGambar(fail) {
  const b = await kecilkanGambar(fail);
  const r = await fetch('/api/admin/media', { method: 'POST', headers: { 'content-type': b.type || 'application/octet-stream' }, body: b });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new RalatApi(d, r.status);
  return d.url;
}

function paparGambarUtama(url) {
  const kotak = document.getElementById('pratonton-gambar');
  if (!kotak) return;
  kotak.innerHTML = url ? `<img class="gambar-utama" src="${h(url)}" alt="Gambar utama">` : '<p class="kecil">Tiada gambar utama.</p>';
  document.getElementById('butangBuangGambar').hidden = !url;
}

document.addEventListener('change', async (e) => {
  const utama = e.target.closest('[data-gambar-utama]'), dalam = e.target.closest('[data-gambar-isi]');
  if ((!utama && !dalam) || !e.target.files.length) return;
  const f = e.target.files[0], b = e.target.closest('form');
  e.target.disabled = true;
  try {
    const url = await muatGambar(f);
    if (utama) { b.querySelector('#gambar').value = url; paparGambarUtama(url); }
    else {
      const t = b.querySelector('#isi'), alt = f.name.replace(/\.[^.]+$/, '').replace(/[[\]()]/g, ' ').trim() || 'gambar';
      const sisip = `\n\n![${alt}](${url})\n\n`, i = t.selectionStart ?? t.value.length;
      t.value = t.value.slice(0, i) + sisip + t.value.slice(t.selectionEnd ?? i);
      t.focus(); t.selectionStart = t.selectionEnd = i + sisip.length;
      kemaskiniKiraArtikel();
    }
  } catch (err) { if (err.status === 401) return mula(); tunjukRalatBorang(b, err); }
  finally { e.target.disabled = false; e.target.value = ''; }
});

// Butang B (tebal, **teks**) dan I (condong, *teks*): bungkus teks yang dipilih, setiap baris sendiri (penanda tidak melangkaui baris). Tekan lagi untuk buang.
function bungkusPilihan(t, tanda) {
  const m = t.selectionStart, n = t.selectionEnd, v = t.value, k = tanda.length;
  if (m === n) { // tiada pilihan: letak penanda berpasangan dan kursor di tengah
    t.value = v.slice(0, m) + tanda + tanda + v.slice(n); t.selectionStart = t.selectionEnd = m + k; return;
  }
  const lari = tanda.replace(/\*/g, '\\*');
  const sudah = new RegExp(`^\\s*${lari}[^*].*[^*]${lari}\\s*$|^\\s*${lari}[^*]${lari}\\s*$`);
  const bahagian = v.slice(m, n).split('\n');
  const semua = bahagian.every((x) => !x.trim() || sudah.test(x));
  const baru = bahagian.map((x) => {
    if (!x.trim()) return x;
    const [, kiri, teks, kanan] = x.match(/^(\s*)(.*?)(\s*)$/);
    return semua ? kiri + teks.slice(k, -k) + kanan : `${kiri}${tanda}${teks}${tanda}${kanan}`;
  }).join('\n');
  t.value = v.slice(0, m) + baru + v.slice(n);
  t.selectionStart = m; t.selectionEnd = m + baru.length;
}
document.addEventListener('click', (e) => {
  const bt = e.target.closest('[data-tebal],[data-condong]'); if (!bt) return;
  const t = bt.closest('form')?.querySelector('#isi'); if (!t) return;
  t.focus(); bungkusPilihan(t, bt.hasAttribute('data-tebal') ? '**' : '*'); t.dispatchEvent(new Event('input', { bubbles: true }));
});
document.addEventListener('keydown', (e) => {
  const kunci = e.key.toLowerCase();
  if (e.target.id !== 'isi' || !(e.ctrlKey || e.metaKey) || (kunci !== 'b' && kunci !== 'i')) return;
  e.preventDefault(); bungkusPilihan(e.target, kunci === 'b' ? '**' : '*'); e.target.dispatchEvent(new Event('input', { bubbles: true }));
});

document.addEventListener('input', (e) => { if (['isi', 'ringkasan', 'meta_description'].includes(e.target.id)) kemaskiniKiraArtikel(); });

// ---------- tetapan laman ----------

const MAKS_P = { hero_video: 200, hero_tajuk: 120, emel_hubungan: 120, alamat: 200, facebook_url: 200, tiktok_url: 200, telegram_url: 200, youtube_url: 200, wa_nombor: 20, sijil_penandatangan: 80, sijil_jawatan: 80 };
const MEDAN_TETAPAN = [
  ['nama', 'Nama laman', 'input', 'Dipaparkan di header, footer dan tab pelayar.'],
  ['tagline', 'Tagline di bawah nama', 'input', 'Kosongkan untuk guna teks lalai.'],
  ['hero_tajuk', 'Tajuk utama (laman Home)', 'input', 'Letak kata yang mahu diserlahkan dalam tanda bintang, contoh: Menuntut ilmu *tanpa terikat* masa dan tempat.'],
  ['hero_teks', 'Teks pengenalan (laman Home)', 'textarea', ''],
  ['hero_gambar', 'Gambar carousel Home', 'gambar-banyak', 'Gambar penuh lebar di atas Home, bertukar sendiri setiap beberapa saat (maksimum 6). Muat naik di sini; gambar mendatar (16:9) paling sesuai. Satu alamat gambar setiap baris; padam baris untuk membuang.'],
  ['hero_fx', 'Animasi futuristik pada banner', 'pilih', 'Papar: zarah bercahaya, denyut data dan imbasan cahaya yang bergerak di atas banner Home. Ringan dan berhenti sendiri bila banner tidak kelihatan. Orang yang memilih "kurangkan gerakan" pada peranti mereka hanya nampak bingkai statik.'],
  ['hero_video', 'Video latar banner (pilihan)', 'video', 'Video pendek (10 hingga 20 saat) yang bermain sendiri tanpa bunyi dan berulang di belakang teks banner. Muat naik MP4 atau WebM, maksimum 12 MB; letak video mendatar (16:9) dan mampatkan dahulu (contoh 1280x720). Jika diisi, gambar carousel di atas tidak dipaparkan; slaid aktiviti bergambar kekal. Kosongkan untuk guna gambar.'],
  ['hero_aktiviti', 'Aktiviti dalam carousel Home', 'pilih', 'Papar: aktiviti terbaharu yang ada gambar turut menjadi slaid carousel, dengan pautan ke aktiviti itu.'],
  ['footer_teks', 'Teks footer', 'textarea', ''],
  ['alamat', 'Alamat', 'input', 'Dipaparkan di footer jika diisi.'],
  ['emel_hubungan', 'Emel hubungan', 'input', 'Dipaparkan di footer jika diisi.'],
  ['wa_nombor', 'Nombor WhatsApp', 'input', 'Untuk butang WhatsApp hijau di semua halaman dan nombor di footer. Contoh: 0134874206. Boleh ditukar bila-bila masa.'],
  ['facebook_url', 'Pautan Facebook', 'input', 'Bermula https://. Kosongkan jika tiada.'],
  ['tiktok_url', 'Pautan TikTok', 'input', ''],
  ['telegram_url', 'Pautan Telegram', 'input', ''],
  ['youtube_url', 'Pautan YouTube', 'input', ''],
  ['sijil_tajuk', 'Tajuk sijil', 'input', 'Contoh: Sijil Penyertaan atau Sijil Tamat Kursus. Sijil dikeluarkan bila pelajar khatam semua kuliah dalam satu siri.'],
  ['sijil_penandatangan', 'Nama penandatangan sijil', 'input', 'Kosongkan untuk guna nama guru siri (atau nama laman jika tiada guru).'],
  ['sijil_jawatan', 'Jawatan penandatangan', 'input', 'Contoh: Pengerusi, Pengetua. Pilihan.'],
  ['warna', 'Warna tema', 'warna', 'Warna utama laman pelajar, panel, artikel dan sijil.'],
  ['hari_sesi', 'Tempoh log masuk (hari)', 'nombor', 'Berapa hari pengguna kekal log masuk sebelum perlu log masuk semula. Lalai 30. Boleh ditetapkan khas untuk pengguna tertentu di halaman Pengguna. Berkuat kuasa pada log masuk seterusnya.'],
  ['papar_peserta', 'Bilangan peserta di laman utama', 'pilih', 'Papar "N peserta berdaftar" di hero. Admin dan guru tidak dikira. Pilih Sembunyi jika bilangan masih kecil.'],
];

async function borangTetapan() {
  const t = await api('GET', 'tetapan');
  app.innerHTML = `
    <p><a href="#/">&larr; Senarai course</a></p>
    <h1>Tetapan laman</h1>
    <form class="kad" data-borang="tetapan" novalidate>
      <div class="ralat" hidden></div>
      <div class="info" id="tetapan-ok" hidden>Disimpan. Muat semula laman pelajar untuk lihat perubahan.</div>
      ${MEDAN_TETAPAN.map(([k, label, jenis, bantuan]) => `
        <label for="${k}">${label}</label>
        ${jenis === 'pilih'
          ? `<select id="${k}" name="${k}"><option value="ya" ${t.nilai[k] !== 'tidak' ? 'selected' : ''}>Papar</option><option value="tidak" ${t.nilai[k] === 'tidak' ? 'selected' : ''}>Sembunyi</option></select>`
          : jenis === 'gambar-banyak'
          ? `<textarea id="${k}" name="${k}" rows="4" maxlength="1300" placeholder="Belum ada gambar">${h(t.nilai[k] === t.lalai[k] ? '' : t.nilai[k])}</textarea>
             <div class="pratonton-hero" id="pratonton-${k}">${(t.nilai[k] || '').split('\n').filter(Boolean).map((u) => `<img src="${h(u)}" alt="">`).join('')}</div>
             <div class="baris" style="margin-top:8px"><input type="file" accept="image/png,image/jpeg,image/webp" multiple data-gambar-hero="${k}"></div>`
          : jenis === 'video'
          ? `<input type="text" id="${k}" name="${k}" maxlength="200" value="${h(t.nilai[k] === t.lalai[k] ? '' : t.nilai[k])}" placeholder="kosong = guna gambar carousel">
             <div class="baris" style="margin-top:8px"><input type="file" accept="video/mp4,video/webm" data-video-hero="${k}"></div>
             <div id="pratonton-${k}">${t.nilai[k] ? `<video src="${h(t.nilai[k])}" muted loop playsinline controls preload="metadata" style="max-width:320px;margin-top:8px;border-radius:8px"></video>` : ''}</div>`
          : jenis === 'gambar'
          ? `<input type="text" id="${k}" name="${k}" maxlength="200" value="${h(t.nilai[k] === t.lalai[k] ? '' : t.nilai[k])}" placeholder="kosong = tiada gambar">
             <div class="baris" style="margin-top:8px"><input type="file" accept="image/png,image/jpeg,image/webp" data-gambar-hero="${k}"></div>`
          : jenis === 'warna'
          ? `<div class="pilih-warna" role="radiogroup" aria-label="Warna tema">${Object.entries(BRAND_WARNA).map(([w, kod]) => `<label><input type="radio" name="warna" value="${w}" ${(t.nilai.warna || 'kuning') === w ? 'checked' : ''}><i style="background:${kod}"></i>${{ kuning: 'Kuning (lalai)', biru: 'Biru laut', ungu: 'Ungu', marun: 'Marun', arang: 'Arang', zaitun: 'Hijau zaitun' }[w]}</label>`).join('')}</div>`
          : jenis === 'nombor'
          ? `<input type="number" id="${k}" name="${k}" min="1" max="365" placeholder="${h(t.lalai[k])}" value="${t.nilai[k] === t.lalai[k] ? '' : h(t.nilai[k])}">`
          : jenis === 'textarea'
          ? `<textarea id="${k}" name="${k}" maxlength="300" placeholder="${h(t.lalai[k])}">${t.nilai[k] === t.lalai[k] ? '' : h(t.nilai[k])}</textarea>`
          : `<input type="text" id="${k}" name="${k}" maxlength="${MAKS_P[k] || 60}" placeholder="${h(t.lalai[k])}" value="${t.nilai[k] === t.lalai[k] ? '' : h(t.nilai[k])}">`}
        ${bantuan ? `<div class="bantuan">${bantuan}</div>` : ''}`).join('')}
      <div class="tindakan"><button type="submit">Simpan</button></div>
    </form>
    <div class="kad" id="kad-logo"></div>
    <div class="kad" id="kad-sandaran" hidden></div>`;
  paparLogo(t.logo);
  paparSandaran();
}

// Sandaran D1 (admin utama sahaja; admin tambahan tidak nampak bahagian ini).
async function paparSandaran(mesej) {
  const kotak = document.getElementById('kad-sandaran');
  if (!kotak) return;
  let senarai;
  try { senarai = await api('GET', 'sandaran'); } catch (e) { if (e.kod === 'r2-belum-sedia') { kotak.hidden = false; kotak.innerHTML = '<h2>Sandaran data</h2><p class="kecil">Storan R2 belum disambungkan.</p>'; } return; }
  const saiz = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
  kotak.hidden = false;
  kotak.innerHTML = `<h2>Sandaran data</h2>
    <p class="kecil">Semua data (pengguna, langganan, bayaran, course, kemajuan, sijil, artikel dan lain-lain) disandarkan setiap hari jam 2:17 pagi ke storan R2. 30 sandaran terbaharu disimpan. Fail video YouTube dan nota PDF tidak termasuk (nota sudah tersimpan dalam R2).</p>
    ${mesej ? `<div class="info">${mesej}</div>` : ''}
    <div class="tindakan" style="margin:12px 0"><button type="button" class="kedua" data-act="buat-sandaran">Sandarkan sekarang</button></div>
    ${senarai.length ? `<ul class="senarai-sandaran">${senarai.map((f) => `<li><span><b>${h(f.nama)}</b> <span class="kecil">${saiz(f.saiz)}</span></span>
      <a class="butang kedua" href="/api/admin/sandaran/${encodeURIComponent(f.nama)}" download>Muat turun</a></li>`).join('')}</ul>` : '<p class="kecil">Belum ada sandaran. Sandaran pertama dibuat malam ini, atau tekan Sandarkan sekarang.</p>'}`;
}

function paparLogo(logo, ralat) {
  document.getElementById('kad-logo').innerHTML = `<h2>Logo</h2>
    <div class="ralat" ${ralat ? '' : 'hidden'}>${h(ralat || '')}</div>
    ${logo ? `<div class="baris" style="margin-bottom:12px"><img src="${h(logo)}" alt="Logo semasa" style="width:64px;height:64px;object-fit:contain;border:1px solid var(--line);border-radius:12px;padding:6px;background:#fff">
      <button type="button" class="bahaya" data-act="buang-logo">Buang logo</button></div>` : '<p class="kecil">Belum ada logo. Ikon lalai digunakan.</p>'}
    <label for="failLogo">Muat naik logo (PNG, JPG atau WEBP, maksimum 500 KB)</label>
    <input type="file" id="failLogo" accept="image/png,image/jpeg,image/webp" data-logo-fail>
    <div class="bantuan">Gambar segi empat sama (contoh 512x512) paling sesuai. Ikon pada skrin utama telefon (PWA) tidak berubah dengan logo ini; hubungi pembangun untuk menukarnya.</div>`;
}

document.addEventListener('change', async (e) => {
  const input = e.target.closest('[data-logo-fail]');
  if (!input || !input.files.length) return;
  const f = input.files[0];
  input.disabled = true;
  try {
    const r = await fetch('/api/admin/tetapan/logo', { method: 'POST', headers: { 'content-type': f.type || 'application/octet-stream' }, body: f });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new RalatApi(d, r.status);
    paparLogo(d.logo);
  } catch (err) {
    if (err.status === 401) return mula();
    paparLogo(null, err.message); document.getElementById('kad-logo').scrollIntoView({ block: 'center' });
  }
});

// ---------- nota PDF ----------

const saizTeks = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');

async function segarNota(sid, ralat) {
  const kad = document.getElementById('kad-nota');
  if (!kad) return;
  let senarai = [];
  try { senarai = await api('GET', `subject/${sid}/nota`); } catch (e) { ralat = ralat || e.message; }
  kad.innerHTML = `<h2>Nota PDF</h2>
    <div class="ralat" ${ralat ? '' : 'hidden'}>${h(ralat || '')}</div>
    ${senarai.length ? senarai.map((n) => `<div class="baris antara" style="margin:0 0 8px"><span><b>${h(n.nama)}</b> <span class="kecil">${saizTeks(n.saiz)}</span> ${n.status === 'menunggu' ? lencanaStatus('menunggu') : ''}</span>
      ${ADMIN() || n.status === 'menunggu' ? `<button type="button" class="bahaya" data-act="padam-nota" data-subject="${sid}" data-id="${n.id}">${ADMIN() ? 'Padam' : 'Tarik balik'}</button>` : ''}</div>`).join('') : '<p class="kecil">Belum ada nota.</p>'}
    <label for="failNota">Muat naik nota (PDF, maksimum 20 MB, sehingga 10 nota)</label>
    <input type="file" id="failNota" accept="application/pdf,.pdf" multiple data-nota-fail data-subject="${sid}">
    <div class="bantuan" id="statusNota">${ADMIN() ? '' : 'Nota yang dimuat naik dipaparkan kepada pelajar selepas admin meluluskan. '}Pelajar hanya boleh muat turun jika layak menonton kuliah ini dan sudah log masuk.</div>`;
}

document.addEventListener('change', async (e) => {
  const input = e.target.closest('[data-nota-fail]');
  if (!input || !input.files.length) return;
  const sid = input.dataset.subject, status = document.getElementById('statusNota');
  let ralat = '';
  input.disabled = true;
  for (const f of input.files) {
    status.textContent = `Memuat naik ${f.name}…`;
    try {
      const r = await fetch(`/api/admin/subject/${sid}/nota?nama=${encodeURIComponent(f.name)}`, { method: 'POST', headers: { 'content-type': 'application/pdf' }, body: f });
      if (!r.ok) throw new RalatApi(await r.json().catch(() => ({})), r.status);
    } catch (err) {
      if (err.status === 401) return mula();
      ralat = `${f.name}: ${err.message}`; break;
    }
  }
  segarNota(sid, ralat);
});

// ---------- borang dan tindakan ----------

function tunjukRalatBorang(borang, e) {
  const kotak = borang.querySelector('.ralat');
  kotak.textContent = e.message;
  kotak.hidden = false;
  borang.querySelectorAll('.salah').forEach((x) => x.classList.remove('salah'));
  const medan = e.medan && borang.querySelector(`[name="${e.medan}"]`);
  if (medan) { medan.classList.add('salah'); medan.focus(); }
  else kotak.scrollIntoView({ block: 'center' });
}

const BORANG = {
  async course(b) {
    const d = new FormData(b);
    const urutan = String(d.get('urutan') ?? '').trim();
    const badan = { tajuk: d.get('tajuk'), huraian: d.get('huraian'), akses: d.get('akses'), golongan: d.get('golongan') || 'awam' };
    if (d.get('status')) badan.status = d.get('status'); // guru: tiada pilihan status bila course sudah terbit
    if (ADMIN()) { badan.urutan = urutan === '' ? null : Number(urutan); badan.guru_emel = d.get('guru_emel') || ''; badan.program_id = d.get('program_id') ? Number(d.get('program_id')) : null; }
    const id = b.dataset.id;
    const c = id ? await api('PUT', `course/${id}`, badan) : await api('POST', 'course', badan);
    pergi(`#/course/${c.id}`);
  },
  async program(b) {
    const d = new FormData(b), id = b.dataset.id;
    const urutan = String(d.get('urutan') ?? '').trim();
    const badan = { tajuk: d.get('tajuk'), huraian: d.get('huraian') };
    if (id) badan.urutan = urutan === '' ? null : Number(urutan);
    if (id) await api('PUT', `program/${id}`, badan); else await api('POST', 'program', badan);
    await halamanProgram();
    const kad = id && document.getElementById('prog-' + id);
    if (kad) { kad.insertAdjacentHTML('afterbegin', '<div class="info">Disimpan.</div>'); kad.scrollIntoView({ block: 'center' }); }
  },
  async kod(b) {
    const d = new FormData(b);
    const nom = (x) => { const t = String(d.get(x) ?? '').trim(); return t === '' ? null : Number(t); };
    const badan = { golongan: d.get('golongan'), label: d.get('label'), bulan_akses: Number(d.get('bulan_akses')), had_guna: nom('had_guna'),
      tamat_pada: d.get('tamat_pada') || null, bilangan: nom('bilangan') ?? 1, kod: String(d.get('kod') || '').trim() || undefined };
    if (badan.golongan === 'kursus') badan.kursus = d.getAll('kursus').map(Number);
    const baru = await api('POST', 'kod', badan);
    await halamanKod();
    const kotak = document.getElementById('kodBaru');
    kotak.innerHTML = `<div class="info"><b>${baru.length} kod dicipta.</b> Salin dan edarkan:<textarea readonly style="margin-top:8px;height:${Math.min(240, 40 + baru.length * 22)}px">${h(baru.map((k) => k.kod_papar).join('\n'))}</textarea></div>`;
    kotak.scrollIntoView({ block: 'center' });
  },
  async artikel(b) {
    const d = new FormData(b);
    const badan = { tajuk: d.get('tajuk'), ringkasan: d.get('ringkasan'), meta_description: d.get('meta_description'), gambar: d.get('gambar') || '', gambar_alt: d.get('gambar_alt'), isi: d.get('isi'), status: d.get('status') };
    const slug = String(d.get('slug') || '').trim();
    if (slug && !b.querySelector('#slug').readOnly) badan.slug = slug;
    const jenis = b.dataset.jenis || 'artikel';
    if (!b.dataset.id) badan.jenis = jenis;
    const n = kiraPerkataan(badan.isi);
    if (jenis === 'artikel' && badan.status === 'terbit' && n < SASARAN && !confirm(`Artikel ini baru ${n} perkataan (sasaran ${SASARAN}). Terbitkan juga?`)) return;
    const id = b.dataset.id;
    const a = id ? await api('PUT', `artikel/${id}`, badan) : await api('POST', 'artikel', badan);
    if (!id) return pergi(jenis === 'halaman' ? '#/tentang' : `#/${JENIS_P[jenis].route}/${a.id}`);
    await borangArtikel(id); // muat semula borang daripada data tersimpan (slug dikunci, pautan pratonton dikemas kini)
    const ok = document.getElementById('artikel-ok'); ok.hidden = false; ok.scrollIntoView({ block: 'center' });
  },
  async admin(b) {
    const d = new FormData(b);
    await api('POST', 'admin', { emel: d.get('emel') });
    halamanGuru();
  },
  async 'tapis-pengguna'() { await halamanPengguna(0); },
  async 'urus-pengguna'(b) {
    const d = new FormData(b), id = b.dataset.id;
    await api('PUT', `pengguna/${id}`, { golongan: d.get('golongan'), golongan_tamat: d.get('golongan_tamat') || null, hari_sesi: String(d.get('hari_sesi') || '').trim() || null });
    await halamanPengguna();
    const kad = document.getElementById('pg-' + id); if (kad) { kad.insertAdjacentHTML('afterbegin', '<div class="info">Disimpan.</div>'); kad.scrollIntoView({ block: 'center' }); }
  },
  async guru(b) {
    const d = new FormData(b);
    await api('POST', 'guru', { emel: d.get('emel'), nama: d.get('nama') });
    halamanGuru();
  },
  async tetapan(b) {
    const d = new FormData(b);
    const badan = Object.fromEntries(MEDAN_TETAPAN.map(([k]) => [k, d.get(k) ?? '']));
    await api('PUT', 'tetapan', badan);
    pasangWarna(badan.warna);
    b.querySelector('.ralat').hidden = true;
    b.querySelectorAll('.salah').forEach((x) => x.classList.remove('salah'));
    const ok = document.getElementById('tetapan-ok'); ok.hidden = false; ok.scrollIntoView({ block: 'center' });
  },
  async subject(b) {
    const d = new FormData(b);
    const badan = { tajuk: d.get('tajuk'), huraian: d.get('huraian'), video: d.get('video'), pratonton: d.get('pratonton') === 'on' };
    if (d.get('status')) badan.status = d.get('status');
    const { course, id } = b.dataset;
    if (id) await api('PUT', `subject/${id}`, badan); else await api('POST', `course/${course}/subject`, badan);
    pergi(`#/course/${course}`);
  },
};

const TINDAKAN = {
  async 'padam-course'(el) {
    if (!confirm('Padam course ini? Tindakan ini tidak boleh dibatalkan.')) return;
    await api('DELETE', `course/${el.dataset.id}`);
    pergi('#/');
  },
  'buang-gambar'() {
    document.getElementById('gambar').value = '';
    paparGambarUtama(null);
  },
  async 'padam-artikel'(el) {
    if (!confirm('Padam artikel ini? Tindakan ini tidak boleh dibatalkan.')) return;
    await api('DELETE', `artikel/${el.dataset.id}`);
    pergi(`#/${JENIS_P[el.dataset.jenis || 'artikel'].route}`);
  },
  async jawab(el) {
    const kad = el.closest('[data-soalan]'), ralat = kad.querySelector('.ralat');
    ralat.hidden = true;
    try { await api('PUT', `soalan/${el.dataset.id}`, { jawapan: kad.querySelector('textarea').value }); }
    catch (e) { if (e.status === 401) return mula(); ralat.textContent = e.message; ralat.hidden = false; return; }
    await laluan();
  },
  async 'aktif-kod'(el) { await api('PUT', `kod/${el.dataset.id}`, { aktif: el.dataset.aktif === '1' }); await laluan(); },
  async 'padam-program'(el) { if (!confirm('Padam program ini? Sub tab akan hilang dari laman.')) return; await api('DELETE', `program/${el.dataset.id}`); await laluan(); },
  async 'padam-kod'(el) { if (!confirm('Padam kod ini?')) return; await api('DELETE', `kod/${el.dataset.id}`); await laluan(); },
  async 'salin-kod'(el) { try { await navigator.clipboard.writeText(el.dataset.kod); el.textContent = 'Disalin'; } catch { prompt('Salin kod ini:', el.dataset.kod); } },
  async 'pengguna-kod'(el) {
    const kotak = document.getElementById('kp-' + el.dataset.id);
    if (kotak.innerHTML) { kotak.innerHTML = ''; return; }
    const p = await api('GET', `kod/${el.dataset.id}/pengguna`);
    kotak.innerHTML = `<ul class="kecil" style="margin:8px 0 0;padding-left:18px">${p.map((x) => `<li>${h(x.nama)} (${h(x.emel)}) · ${h(tarikhMy(x.digunakan_pada))}${x.golongan_tamat ? ' · tamat ' + h(tarikhMy(x.golongan_tamat + 'T00:00:00+08:00')) : ''}</li>`).join('')}</ul>`;
  },
  async 'sorok-soalan'(el) { await api('POST', `soalan/${el.dataset.id}/sorok`, { tersembunyi: el.dataset.sorok === '1' }); await laluan(); },
  async 'padam-soalan'(el) {
    if (!confirm('Padam soalan ini? Tindakan ini tidak boleh dibatalkan.')) return;
    await api('DELETE', `soalan/${el.dataset.id}`);
    await laluan();
  },
  async lulus(el) {
    await api('POST', `kelulusan/${el.dataset.jenis}/${el.dataset.id}/lulus`);
    halamanKelulusan();
  },
  async tolak(el) {
    const catatan = prompt('Sebab ditolak (dilihat guru):');
    if (catatan === null) return;
    await api('POST', `kelulusan/${el.dataset.jenis}/${el.dataset.id}/tolak`, { catatan });
    halamanKelulusan();
  },
  async 'buat-sandaran'() {
    const r = await api('POST', 'sandaran');
    await paparSandaran(`Sandaran ${h(r.nama.replace('sandaran/', ''))} dibuat (${Object.values(r.jadual).reduce((a, b) => a + b, 0)} baris).`);
  },
  async 'buang-admin'(el) {
    if (!confirm(`Buang ${el.dataset.emel} sebagai admin? Sesi mereka akan ditamatkan.`)) return;
    await api('DELETE', `admin/${encodeURIComponent(el.dataset.emel)}`);
    halamanGuru();
  },
  async 'buka-pengguna'(el) {
    const f = document.getElementById('pf-' + el.dataset.id); f.hidden = !f.hidden; el.textContent = f.hidden ? 'Urus' : 'Tutup';
    if (!f.hidden) await muatKursusPengguna(el.dataset.id);
  },
  async 'tarik-kursus'(el) {
    if (!confirm('Tarik balik akses course ini daripada pengguna?')) return;
    await api('DELETE', `pengguna/${el.dataset.id}/kursus/${el.dataset.course}`);
    await muatKursusPengguna(el.dataset.id);
  },
  async 'sekat-pengguna'(el) {
    const sekat = el.dataset.sekat === '1';
    if (sekat && !confirm('Sekat akaun ini? Pengguna dilog keluar dari semua peranti dan tidak boleh log masuk sehingga dinyahsekat.')) return;
    await api('PUT', `pengguna/${el.dataset.id}`, { disekat: sekat });
    await halamanPengguna();
  },
  async 'keluar-pengguna'(el) {
    if (!confirm('Log keluar pengguna ini dari semua peranti?')) return;
    await api('POST', `pengguna/${el.dataset.id}/keluar-semua`);
    el.textContent = 'Sudah dilog keluar';
  },
  'halaman-pengguna'(el) { halamanPengguna(Number(el.dataset.halaman)); },
  async 'eksport-pengguna'(el) {
    const r = await fetch('/api/admin/pengguna/eksport?' + new URLSearchParams(tapisPengguna));
    if (!r.ok) { alert('Eksport gagal.'); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(await r.blob());
    a.download = (r.headers.get('content-disposition') || '').match(/filename="([^"]+)"/)?.[1] || 'pengguna.csv';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  async 'buang-guru'(el) {
    if (!confirm(`Buang ${el.dataset.emel} sebagai guru? Course mereka kekal; guru tidak lagi boleh masuk panel.`)) return;
    await api('DELETE', `guru/${encodeURIComponent(el.dataset.emel)}`);
    halamanGuru();
  },
  async 'buang-logo'() {
    if (!confirm('Buang logo? Ikon lalai akan digunakan semula.')) return;
    const d = await api('DELETE', 'tetapan/logo');
    paparLogo(d.logo);
  },
  async 'padam-nota'(el) {
    if (!confirm('Padam nota ini?')) return;
    try { await api('DELETE', `nota/${el.dataset.id}`); } catch (e) { if (e.status === 401) return mula(); return segarNota(el.dataset.subject, e.message); }
    segarNota(el.dataset.subject);
  },
  async 'padam-subject'(el) {
    if (!confirm('Padam subject ini? Progress pelajar dan nota PDF subject ini turut dipadam.')) return;
    await api('DELETE', `subject/${el.dataset.id}`);
    pergi(`#/course/${el.dataset.course}`);
  },
  // Tukar kedudukan dengan jiran, kemudian tulis semula urutan 1..n untuk yang berubah sahaja.
  async alih(el) {
    const { course, id } = el.dataset;
    const senarai = (await api('GET', `course/${course}`)).subject;
    const i = senarai.findIndex((s) => String(s.id) === id), j = i + Number(el.dataset.arah);
    if (i < 0 || j < 0 || j >= senarai.length) return;
    [senarai[i], senarai[j]] = [senarai[j], senarai[i]];
    for (const [n, s] of senarai.entries()) if (s.urutan !== n + 1) await api('PUT', `subject/${s.id}`, { urutan: n + 1 });
    butiranCourse(course);
  },
  async keluar() {
    await fetch('/auth/keluar', { method: 'POST' });
    location.reload();
  },
};

app.addEventListener('submit', async (e) => {
  const b = e.target.closest('[data-borang]');
  if (!b) return;
  e.preventDefault();
  const butang = b.querySelector('button[type=submit]');
  butang.disabled = true;
  try { await BORANG[b.dataset.borang](b); } catch (err) { if (err.status === 401) mula(); else tunjukRalatBorang(b, err); } finally { butang.disabled = false; }
});

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || !TINDAKAN[el.dataset.act]) return;
  e.preventDefault();
  el.disabled = true;
  try { await TINDAKAN[el.dataset.act](el); } catch (err) {
    const b = el.closest('[data-borang]');
    if (b && err.status !== 401) tunjukRalatBorang(b, err); else paparRalat(err);
  } finally { el.disabled = false; }
});

// ---------- laluan dan log masuk ----------

async function laluan() {
  const m = (location.hash || '#/').slice(1).split('/').filter(Boolean);
  try {
    if (!m.length) await senaraiCourse();
    else if (m[0] === 'tetapan') await borangTetapan();
    else if (m[0] === 'kelulusan') await halamanKelulusan();
    else if (m[0] === 'soalan') await halamanSoalan(m[1] === 'dijawab' ? 'dijawab' : 'menunggu');
    else if (m[0] === 'guru') await halamanGuru();
    else if (m[0] === 'pengguna') await halamanPengguna(0);
    else if (m[0] === 'kod') await halamanKod();
    else if (m[0] === 'program') await halamanProgram();
    else if (m[0] === 'artikel' && !m[1]) await senaraiArtikel('artikel');
    else if (m[0] === 'artikel' && m[1] === 'baru') await borangArtikel(null, 'artikel');
    else if (m[0] === 'artikel') await borangArtikel(m[1]);
    else if (m[0] === 'aktiviti' && !m[1]) await senaraiArtikel('aktiviti');
    else if (m[0] === 'aktiviti' && m[1] === 'baru') await borangArtikel(null, 'aktiviti');
    else if (m[0] === 'aktiviti') await borangArtikel(m[1]);
    else if (m[0] === 'tentang') { const l = await api('GET', 'artikel?jenis=halaman'); await borangArtikel(l[0]?.id || null, 'halaman'); }
    else if (m[0] === 'course' && m[1] === 'baru') await borangCourse(null);
    else if (m[0] === 'course' && m.length === 2) await butiranCourse(m[1]);
    else if (m[0] === 'course' && m[2] === 'sunting') await borangCourse(m[1]);
    else if (m[0] === 'course' && m[2] === 'subject' && m[3] === 'baru') await borangSubject(m[1], null);
    else if (m[0] === 'course' && m[2] === 'subject' && m[3]) await borangSubject(m[1], m[3]);
    else pergi('#/');
    window.scrollTo(0, 0);
  } catch (e) { paparRalat(e); }
  tandaMenu();
  kemaskiniBilKelulusan();
  kemaskiniBilSoalan();
  // gerakan luncur setiap pertukaran skrin (gaya.css .halaman)
  app.classList.remove('halaman'); void app.offsetWidth; app.classList.add('halaman');
}

async function logMasukGoogle(res) {
  const r = await fetch('/auth/google', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ credential: res.credential }) });
  if (r.ok) { mula(); return; }
  const j = await r.json().catch(() => ({}));
  app.innerHTML = `<div class="ralat">${j.ralat === 'akaun-disekat' ? 'Akaun ini telah disekat. Hubungi admin.' : 'Log masuk gagal. Cuba lagi.'}</div>`;
}

let dengarLaluan = false;

const BRAND_WARNA = { kuning: '#F0C60E', biru: '#1D4ED8', ungu: '#6D28D9', marun: '#8B1E3F', arang: '#1F2937', zaitun: '#556B2F' };
function pasangWarna(w) {
  const warna = BRAND_WARNA[w] ? w : 'kuning';
  if (warna === 'kuning') document.documentElement.removeAttribute('data-warna'); else document.documentElement.setAttribute('data-warna', warna);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', BRAND_WARNA[warna]);
  try { localStorage.setItem('kh-warna', warna); } catch { /* storan disekat */ }
}

async function mula() {
  fetch('/api/konfig').then((r) => r.json()).then((k) => pasangWarna(k.laman?.warna)).catch(() => {});
  const saya = await fetch('/api/saya');
  if (saya.ok) {
    const d = await saya.json();
    PERANAN = d.pengguna.peranan;
    kotakPengguna.innerHTML = `<span class="role-chip" title="${h(d.pengguna.emel)}">${IKON.orang}<span class="rc-text"><small>${PERANAN === 'admin' ? 'Admin' : PERANAN === 'guru' ? 'Guru' : 'Pelajar'}</small><b>${h(d.pengguna.nama || d.pengguna.emel)}</b></span></span>
      <button class="kedua pil ikon-keluar" data-act="keluar" aria-label="Log keluar" title="Log keluar">${IKON.keluar}</button>`;
    if (PERANAN === 'admin' || PERANAN === 'guru') binaMenu();
    if (PERANAN !== 'admin' && PERANAN !== 'guru') {
      app.innerHTML = `<div class="kad"><h1>Tiada akses</h1><p>Akaun <b>${h(d.pengguna.emel)}</b> bukan admin atau guru. Hubungi pemilik jika ini satu kesilapan.</p><p><a href="/">Ke laman utama</a></p></div>`;
      return;
    }
    if (!dengarLaluan) { window.addEventListener('hashchange', laluan); dengarLaluan = true; }
    return laluan();
  }
  kotakPengguna.innerHTML = '';
  menuPanel.hidden = true;
  const k = await (await fetch('/api/konfig')).json();
  app.innerHTML = '<div class="kad"><h1>Panel admin</h1><p>Log masuk dengan akaun Google admin.</p><div id="google"></div></div>';
  if (!k.googleClientId) { app.querySelector('p').textContent = 'GOOGLE_CLIENT_ID belum ditetapkan.'; return; }
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client';
  s.onload = () => {
    google.accounts.id.initialize({ client_id: k.googleClientId, callback: logMasukGoogle });
    google.accounts.id.renderButton(document.getElementById('google'), { theme: 'outline', size: 'large', text: 'signin_with' });
  };
  document.head.appendChild(s);
}

mula();

// Muat naik gambar utama Home daripada halaman Tetapan: alamat /media/... diisi ke medan teks.
document.addEventListener('change', async (e) => {
  const fail = e.target.closest && e.target.closest('[data-gambar-hero]');
  if (!fail || !e.target.files.length) return;
  const b = e.target.closest('form'), ralat = b.querySelector('.ralat');
  ralat.hidden = true;
  const medan = b.querySelector(`#${fail.dataset.gambarHero}`);
  try {
    for (const f of [...e.target.files]) {
      const url = await muatGambar(f);
      medan.value = medan.tagName === 'TEXTAREA' ? [...medan.value.split('\n').map((x) => x.trim()).filter(Boolean), url].slice(-6).join('\n') : url;
    }
    paparPratontonHero(medan);
  } catch (err) { ralat.textContent = err.message; ralat.hidden = false; }
  e.target.value = '';
});

document.addEventListener('change', async (e) => {
  const fail = e.target.closest && e.target.closest('[data-video-hero]');
  if (!fail || !e.target.files.length) return;
  const b = e.target.closest('form'), ralat = b.querySelector('.ralat'), f = e.target.files[0];
  ralat.hidden = true;
  if (f.size > 12 * 1048576) { ralat.textContent = 'Video terlalu besar (maksimum 12 MB). Pendekkan atau mampatkan video dahulu.'; ralat.hidden = false; e.target.value = ''; return; }
  e.target.disabled = true;
  try {
    const r = await fetch('/api/admin/media-video', { method: 'POST', headers: { 'content-type': f.type || 'application/octet-stream' }, body: f });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new RalatApi(d, r.status);
    const medan = b.querySelector(`#${fail.dataset.videoHero}`);
    medan.value = d.url;
    document.getElementById('pratonton-' + medan.id).innerHTML = `<video src="${h(d.url)}" muted loop playsinline controls preload="metadata" style="max-width:320px;margin-top:8px;border-radius:8px"></video>`;
  } catch (err) { ralat.textContent = err.message; ralat.hidden = false; }
  e.target.disabled = false; e.target.value = '';
});

function paparPratontonHero(medan) {
  const kotak = document.getElementById('pratonton-' + medan.id);
  if (kotak) kotak.innerHTML = medan.value.split('\n').map((x) => x.trim()).filter(Boolean).map((u) => `<img src="${h(u)}" alt="">`).join('');
}
document.addEventListener('input', (e) => { if (e.target.id === 'hero_gambar') paparPratontonHero(e.target); });

// Borang kod: senarai course hanya untuk kod "Course tertentu sahaja".
document.addEventListener('change', (e) => {
  const s = e.target.closest?.('[data-kgolongan]'); if (!s) return;
  const f = s.form.querySelector('[data-pilih-kursus]'); if (f) f.hidden = s.value !== 'kursus';
});
