// Semua akses D1 di satu tempat. Ujian memakai repo dalam memori dengan antara muka yang sama (test/repo-palsu.js).

const KOLUM_COURSE = ['tajuk', 'huraian', 'akses', 'status', 'urutan', 'guru_emel', 'catatan_semakan', 'golongan', 'program_id'];
const KOLUM_ARTIKEL = ['slug', 'tajuk', 'ringkasan', 'meta_description', 'gambar', 'gambar_alt', 'isi', 'bil_perkataan', 'status', 'diterbit_pada'];
const KOLUM_SUBJECT = ['tajuk', 'huraian', 'urutan', 'pratonton', 'status', 'video_id', 'tempoh_saat', 'catatan_semakan'];

export function repoD1(db) {
  const satu = (sql, ...p) => db.prepare(sql).bind(...p).first();
  const jalan = (sql, ...p) => db.prepare(sql).bind(...p).run();
  return {
    // INSERT OR IGNORE pada rujukan unik: hanya satu webhook untuk rujukan yang sama boleh menuntut
    async tuntutBayaran(rid, order, masa) {
      const r = await jalan(`INSERT OR IGNORE INTO bayaran (rujukan_bcl, order_number, status, dicipta_pada) VALUES (?, ?, 'memproses', ?)`, rid, order, masa);
      return r.meta.changes === 1;
    },
    lepaskanBayaran: (rid) => jalan(`DELETE FROM bayaran WHERE rujukan_bcl = ? AND status = 'memproses'`, rid),
    tolakBayaran: (rid, sebab, x = {}) =>
      jalan(`UPDATE bayaran SET status = 'ditolak', sebab = ?, emel = COALESCE(?, emel) WHERE rujukan_bcl = ?`, sebab, x.emel ?? null, rid),
    langganan: (emel) => satu('SELECT * FROM langganan WHERE emel = ?', emel),
    async selesaikanBayaran(rid, b) {
      const l = b.langganan;
      await db.batch([
        db.prepare(`INSERT INTO langganan (emel, pelan, tarikh_tamat, hari_labuh, dikemas_kini_pada) VALUES (?, ?, ?, ?, ?)
                    ON CONFLICT(emel) DO UPDATE SET pelan = excluded.pelan, tarikh_tamat = excluded.tarikh_tamat,
                    hari_labuh = excluded.hari_labuh, dikemas_kini_pada = excluded.dikemas_kini_pada`)
          .bind(b.emel, l.pelan, l.tarikh_tamat, l.hari_labuh, b.masa),
        db.prepare(`UPDATE bayaran SET status = 'diproses', emel = ?, bulan = ?, jumlah_sen = ?, tarikh_tamat_baru = ? WHERE rujukan_bcl = ?`)
          .bind(b.emel, b.bulan, b.jumlah_sen, l.tarikh_tamat, rid),
      ]);
    },
    async simpanPengguna(p, masa) {
      await jalan(`INSERT INTO pengguna (emel, google_sub, nama, peranan, dicipta_pada) VALUES (?, ?, ?, ?, ?)
                   ON CONFLICT(emel) DO UPDATE SET google_sub = excluded.google_sub, nama = COALESCE(excluded.nama, nama),
                   peranan = CASE WHEN ? = 'admin' THEN 'admin' ELSE peranan END`,
        p.emel, p.sub, p.nama, p.peranan || 'pelajar', masa, p.peranan || '');
      return satu('SELECT * FROM pengguna WHERE emel = ?', p.emel);
    },
    ciptaSesi: (hash, id, tamat) => jalan('INSERT INTO sesi (token_hash, pengguna_id, tamat_pada) VALUES (?, ?, ?)', hash, id, tamat),
    // Akaun disekat tidak mempunyai sesi sah (disemak dalam JS supaya berfungsi sebelum migrasi 0010).
    async penggunaDariSesi(hash, masa) {
      const p = await satu(`SELECT p.* FROM sesi s JOIN pengguna p ON p.id = s.pengguna_id WHERE s.token_hash = ? AND s.tamat_pada > ?`, hash, masa);
      return p && p.disekat ? null : p;
    },
    padamSemuaSesi: (penggunaId) => jalan('DELETE FROM sesi WHERE pengguna_id = ?', penggunaId),
    async catatLogMasuk(id, masa) { try { await jalan('UPDATE pengguna SET log_masuk_terakhir = ? WHERE id = ?', masa, id); } catch { /* lajur belum wujud */ } },
    penggunaDariId: (id) => satu('SELECT * FROM pengguna WHERE id = ?', id),
    penggunaDariEmel: (emel) => satu('SELECT * FROM pengguna WHERE emel = ?', emel),
    // Senarai pengguna untuk admin. Tapis: cari (emel/nama), golongan, status (disekat | langganan).
    async senaraiPengguna({ cari = '', golongan = '', status = '', had = 50, ofset = 0 } = {}) {
      const syarat = [], p = [];
      if (cari) { syarat.push('(p.emel LIKE ? OR p.nama LIKE ?)'); p.push(`%${cari}%`, `%${cari}%`); }
      if (golongan === 'belum') syarat.push('p.golongan IS NULL');
      else if (golongan) { syarat.push('p.golongan = ?'); p.push(golongan); }
      if (status === 'disekat') syarat.push('p.disekat = 1');
      if (status === 'langganan') { syarat.push('l.tarikh_tamat >= ?'); p.push(new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10)); }
      const di = syarat.length ? 'WHERE ' + syarat.join(' AND ') : '';
      const dari = `FROM pengguna p LEFT JOIN langganan l ON l.emel = p.emel ${di}`;
      const jumlah = (await db.prepare(`SELECT COUNT(*) AS c ${dari}`).bind(...p).first()).c;
      const senarai = (await db.prepare(`SELECT p.id, p.emel, p.nama, p.dicipta_pada, p.golongan, p.golongan_tamat, p.disekat, p.hari_sesi, p.log_masuk_terakhir,
        l.pelan AS langganan_pelan, l.tarikh_tamat AS langganan_tamat ${dari} ORDER BY p.id DESC LIMIT ? OFFSET ?`).bind(...p, had, ofset).all()).results;
      return { senarai, jumlah };
    },
    async kemaskiniPengguna(id, nilai) {
      const k = Object.keys(nilai).filter((x) => ['golongan', 'golongan_tamat', 'disekat', 'hari_sesi'].includes(x));
      if (k.length) await jalan(`UPDATE pengguna SET ${k.map((x) => x + ' = ?').join(', ')} WHERE id = ?`, ...k.map((x) => nilai[x]), id);
      return satu('SELECT * FROM pengguna WHERE id = ?', id);
    },
    // ---- sijil ----
    sijilDariKod: (kod) => satu('SELECT * FROM sijil WHERE kod = ?', kod),
    sijilPengguna: (penggunaId, courseId) => satu('SELECT * FROM sijil WHERE pengguna_id = ? AND course_id = ?', penggunaId, courseId),
    async senaraiSijilPengguna(penggunaId) { return (await db.prepare('SELECT * FROM sijil WHERE pengguna_id = ? ORDER BY dikeluarkan_pada DESC').bind(penggunaId).all()).results; },
    // Satu sijil bagi setiap pengguna dan course: permintaan serentak tidak mencipta dua.
    async ciptaSijil(s) {
      await jalan(`INSERT INTO sijil (kod, pengguna_id, course_id, nama, tajuk_course, guru, dikeluarkan_pada) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(pengguna_id, course_id) DO NOTHING`, s.kod, s.pengguna_id, s.course_id, s.nama, s.tajuk_course, s.guru ?? null, s.dikeluarkan_pada);
      return satu('SELECT * FROM sijil WHERE pengguna_id = ? AND course_id = ?', s.pengguna_id, s.course_id);
    },
    // ---- admin tambahan (admin utama kekal dalam ADMIN_EMELS) ----
    adminTambahan: (emel) => satu('SELECT * FROM admin_tambahan WHERE emel = ?', emel),
    async senaraiAdminTambahan() { return (await db.prepare('SELECT * FROM admin_tambahan ORDER BY dicipta_pada').all()).results; },
    tambahAdmin: (emel, oleh, masa) => jalan('INSERT INTO admin_tambahan (emel, ditambah_oleh, dicipta_pada) VALUES (?, ?, ?) ON CONFLICT(emel) DO NOTHING', emel, oleh, masa),
    buangAdmin: (emel) => jalan('DELETE FROM admin_tambahan WHERE emel = ?', emel),
    padamSesi: (hash) => jalan('DELETE FROM sesi WHERE token_hash = ?', hash),
    async senaraiLangganan() {
      return (await db.prepare('SELECT * FROM langganan ORDER BY tarikh_tamat DESC').all()).results;
    },
    async senaraiBayaran(had = 100) {
      return (await db.prepare('SELECT * FROM bayaran ORDER BY id DESC LIMIT ?').bind(had).all()).results;
    },
    tetapkanLangganan: (emel, l, masa) =>
      jalan(`INSERT INTO langganan (emel, pelan, tarikh_tamat, hari_labuh, dikemas_kini_pada) VALUES (?, ?, ?, ?, ?)
             ON CONFLICT(emel) DO UPDATE SET pelan = excluded.pelan, tarikh_tamat = excluded.tarikh_tamat,
             hari_labuh = excluded.hari_labuh, dikemas_kini_pada = excluded.dikemas_kini_pada`,
        emel, l.pelan, l.tarikh_tamat, l.hari_labuh, masa),
    padamLangganan: (emel) => jalan('DELETE FROM langganan WHERE emel = ?', emel),

    // ---- progress ----
    async subjectSelesai(penggunaId) {
      return (await db.prepare('SELECT subject_id FROM progress WHERE pengguna_id = ?').bind(penggunaId).all()).results.map((r) => r.subject_id);
    },
    // Bilangan subject terbit yang selesai bagi setiap course.
    async kiraanSelesai(penggunaId) {
      return (await db.prepare(`SELECT s.course_id, COUNT(*) AS bil FROM progress p JOIN subject s ON s.id = p.subject_id
        WHERE p.pengguna_id = ? AND s.status = 'terbit' GROUP BY s.course_id`).bind(penggunaId).all()).results;
    },
    tandaSelesai: (penggunaId, subjectId, masa) =>
      jalan('INSERT OR IGNORE INTO progress (pengguna_id, subject_id, selesai_pada) VALUES (?, ?, ?)', penggunaId, subjectId, masa),
    // ---- kandungan (course, subject) ----
    async senaraiCourse({ termasukDraf = false } = {}) {
      const sql = `SELECT c.*,
          (SELECT COUNT(*) FROM subject s WHERE s.course_id = c.id) AS bil_subject,
          (SELECT COUNT(*) FROM subject s WHERE s.course_id = c.id AND s.status = 'terbit') AS bil_subject_terbit,
          (SELECT COUNT(DISTINCT p.pengguna_id) FROM progress p JOIN subject s ON s.id = p.subject_id WHERE s.course_id = c.id) AS bil_pelajar
        FROM course c ${termasukDraf ? '' : `WHERE c.status = 'terbit'`} ORDER BY c.urutan, c.id`;
      return (await db.prepare(sql).all()).results;
    },
    courseDariId: (id) => satu('SELECT * FROM course WHERE id = ?', id),
    courseDariSlug: (slug) => satu('SELECT * FROM course WHERE slug = ?', slug),
    async slugUnik(asas) {
      for (let n = 1; n <= 50; n++) {
        const calon = n === 1 ? asas : `${asas}-${n}`;
        if (!(await satu('SELECT 1 AS x FROM course WHERE slug = ?', calon))) return calon;
      }
      return `${asas}-${Date.now().toString(36)}`;
    },
    async ciptaCourse(c, masa) {
      const r = await jalan(
        // Lajur golongan hanya ditulis bila bukan lalai, supaya mencipta course tetap berfungsi sebelum migrasi 0010 dijalankan.
        // Begitu juga program_id (migrasi 0012): hanya ditulis bila course dimasukkan ke dalam program.
        `INSERT INTO course (tajuk, slug, huraian, akses, status, urutan, guru_emel, ${c.golongan && c.golongan !== 'awam' ? 'golongan, ' : ''}${c.program_id ? 'program_id, ' : ''}dicipta_pada, dikemas_kini_pada)
         VALUES (?, ?, ?, ?, ?, COALESCE(?, (SELECT COALESCE(MAX(urutan), 0) + 1 FROM course)), ?, ${c.golongan && c.golongan !== 'awam' ? '?, ' : ''}${c.program_id ? '?, ' : ''}?, ?)`,
        ...[c.tajuk, c.slug, c.huraian ?? null, c.akses, c.status, c.urutan ?? null, c.guru_emel ?? null, ...(c.golongan && c.golongan !== 'awam' ? [c.golongan] : []), ...(c.program_id ? [c.program_id] : []), masa, masa]);
      return satu('SELECT * FROM course WHERE id = ?', r.meta.last_row_id);
    },
    async kemaskiniCourse(id, nilai, masa) {
      let k = Object.keys(nilai).filter((x) => KOLUM_COURSE.includes(x));
      // Sebelum migrasi 0010 lajur golongan belum wujud: abaikan nilai lalai 'awam' supaya menyunting course tetap berfungsi.
      // Begitu juga program_id sebelum migrasi 0012 (nilai null diabaikan; memilih program sebelum migrasi akan gagal seperti dijangka).
      if ((nilai.golongan === 'awam' && k.includes('golongan')) || (nilai.program_id == null && k.includes('program_id'))) {
        const lama = await satu('SELECT * FROM course WHERE id = ?', id);
        if (lama && !('golongan' in lama)) k = k.filter((x) => x !== 'golongan');
        if (lama && !('program_id' in lama)) k = k.filter((x) => x !== 'program_id');
      }
      if (k.length) await jalan(`UPDATE course SET ${k.map((x) => x + ' = ?').join(', ')}, dikemas_kini_pada = ? WHERE id = ?`, ...k.map((x) => nilai[x]), masa, id);
      return satu('SELECT * FROM course WHERE id = ?', id);
    },
    // ---- program (sub tab LMS). Sebelum migrasi 0012 jadual tiada: senarai kosong, tiada sub tab. ----
    async senaraiProgram() {
      try {
        return (await db.prepare(`SELECT p.*, (SELECT COUNT(*) FROM course c WHERE c.program_id = p.id) AS bil_course FROM program p ORDER BY p.urutan, p.id`).all()).results;
      } catch { return []; }
    },
    programDariId: (id) => satu('SELECT * FROM program WHERE id = ?', id),
    async slugProgramUnik(asas) {
      for (let n = 1; n <= 50; n++) {
        const calon = n === 1 ? asas : `${asas}-${n}`;
        if (!(await satu('SELECT 1 AS x FROM program WHERE slug = ?', calon))) return calon;
      }
      return `${asas}-${Date.now().toString(36)}`;
    },
    async ciptaProgram(p, masa) {
      const r = await jalan(`INSERT INTO program (tajuk, slug, huraian, urutan, dicipta_pada, dikemas_kini_pada)
        VALUES (?, ?, ?, COALESCE(?, (SELECT COALESCE(MAX(urutan), 0) + 1 FROM program)), ?, ?)`, p.tajuk, p.slug, p.huraian ?? null, p.urutan ?? null, masa, masa);
      return satu('SELECT * FROM program WHERE id = ?', r.meta.last_row_id);
    },
    async kemaskiniProgram(id, nilai, masa) {
      const k = Object.keys(nilai).filter((x) => ['tajuk', 'huraian', 'urutan'].includes(x));
      if (k.length) await jalan(`UPDATE program SET ${k.map((x) => x + ' = ?').join(', ')}, dikemas_kini_pada = ? WHERE id = ?`, ...k.map((x) => nilai[x]), masa, id);
      return satu('SELECT * FROM program WHERE id = ?', id);
    },
    padamProgram: (id) => jalan('DELETE FROM program WHERE id = ?', id),
    padamCourse: (id) => db.batch([
      db.prepare(`DELETE FROM semakan WHERE jenis = 'course' AND sasaran_id = ?`).bind(id),
      db.prepare('DELETE FROM course WHERE id = ?').bind(id),
    ]),
    async bilanganSubject(courseId) { return (await satu('SELECT COUNT(*) AS c FROM subject WHERE course_id = ?', courseId)).c; },
    async senaraiSubject(courseId, { termasukDraf = false } = {}) {
      return (await db.prepare(`SELECT * FROM subject WHERE course_id = ? ${termasukDraf ? '' : `AND status = 'terbit'`} ORDER BY urutan, id`).bind(courseId).all()).results;
    },
    subjectDariId: (id) => satu('SELECT * FROM subject WHERE id = ?', id),
    async ciptaSubject(courseId, v, masa) {
      const r = await jalan(
        `INSERT INTO subject (course_id, tajuk, huraian, urutan, pratonton, status, video_sumber, video_id, tempoh_saat, dicipta_pada, dikemas_kini_pada)
         VALUES (?, ?, ?, COALESCE(?, (SELECT COALESCE(MAX(urutan), 0) + 1 FROM subject WHERE course_id = ?)), ?, ?, 'youtube', ?, ?, ?, ?)`,
        courseId, v.tajuk, v.huraian ?? null, v.urutan ?? null, courseId, v.pratonton ?? 0, v.status ?? 'draf', v.video_id ?? null, v.tempoh_saat ?? null, masa, masa);
      return satu('SELECT * FROM subject WHERE id = ?', r.meta.last_row_id);
    },
    async kemaskiniSubject(id, nilai, masa) {
      const k = Object.keys(nilai).filter((x) => KOLUM_SUBJECT.includes(x));
      if (k.length) await jalan(`UPDATE subject SET ${k.map((x) => x + ' = ?').join(', ')}, dikemas_kini_pada = ? WHERE id = ?`, ...k.map((x) => nilai[x]), masa, id);
      return satu('SELECT * FROM subject WHERE id = ?', id);
    },
    // Padam subject dan progress yang merujuknya dalam satu batch (kunci asing).
    padamSubject: (id) => db.batch([
      db.prepare('DELETE FROM progress WHERE subject_id = ?').bind(id),
      db.prepare('DELETE FROM nota WHERE subject_id = ?').bind(id),
      db.prepare(`DELETE FROM semakan WHERE jenis = 'subject' AND sasaran_id = ?`).bind(id),
      db.prepare('DELETE FROM soalan WHERE subject_id = ?').bind(id),
      db.prepare('DELETE FROM subject WHERE id = ?').bind(id),
    ]),

    // ---- guru dan kelulusan ----
    async senaraiGuru() {
      return (await db.prepare(`SELECT g.emel, g.nama, g.dicipta_pada, (SELECT COUNT(*) FROM course c WHERE c.guru_emel = g.emel) AS bil_course
        FROM guru g ORDER BY g.nama`).all()).results;
    },
    guruDariEmel: (emel) => satu('SELECT * FROM guru WHERE emel = ?', emel),
    simpanGuru: (emel, nama, masa) => jalan('INSERT INTO guru (emel, nama, dicipta_pada) VALUES (?, ?, ?) ON CONFLICT(emel) DO UPDATE SET nama = excluded.nama', emel, nama, masa),
    padamGuru: (emel) => jalan('DELETE FROM guru WHERE emel = ?', emel),
    async subjectMenunggu() {
      return (await db.prepare(`SELECT s.id, s.tajuk, s.video_id, s.course_id, c.tajuk AS course_tajuk, c.guru_emel FROM subject s JOIN course c ON c.id = s.course_id
        WHERE s.status = 'menunggu' ORDER BY s.id`).all()).results;
    },
    async kiraKhatam(courseId) {
      return (await db.prepare(`SELECT p.subject_id, COUNT(*) AS bil FROM progress p JOIN subject s ON s.id = p.subject_id WHERE s.course_id = ? GROUP BY p.subject_id`).bind(courseId).all()).results;
    },
    async senaraiSemakan() { return (await db.prepare('SELECT * FROM semakan ORDER BY id').all()).results; },
    semakanDariId: (id) => satu('SELECT * FROM semakan WHERE id = ?', id),
    semakanUntuk: (jenis, id) => satu('SELECT * FROM semakan WHERE jenis = ? AND sasaran_id = ?', jenis, id),
    simpanSemakan: (s, masa) => jalan(`INSERT INTO semakan (jenis, sasaran_id, course_id, guru_emel, perubahan, dicipta_pada) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(jenis, sasaran_id) DO UPDATE SET perubahan = excluded.perubahan, guru_emel = excluded.guru_emel, dicipta_pada = excluded.dicipta_pada`,
      s.jenis, s.sasaran_id, s.course_id, s.guru_emel, s.perubahan, masa),
    padamSemakan: (id) => jalan('DELETE FROM semakan WHERE id = ?', id),

    // ---- artikel ----
    // jenis: 'artikel' | 'aktiviti' | 'halaman'. Sebelum migrasi 0011 lajur jenis belum wujud: semua baris dianggap artikel.
    async senaraiArtikel({ termasukDraf = false, jenis = 'artikel' } = {}) {
      const lajur = 'id, slug, tajuk, ringkasan, gambar, gambar_alt, bil_perkataan, status, dicipta_pada, dikemas_kini_pada, diterbit_pada';
      const susun = 'ORDER BY COALESCE(diterbit_pada, dicipta_pada) DESC, id DESC';
      try {
        return (await db.prepare(`SELECT ${lajur}, jenis FROM artikel WHERE jenis = ?${termasukDraf ? '' : ` AND status = 'terbit'`} ${susun}`).bind(jenis).all()).results;
      } catch {
        if (jenis !== 'artikel') return [];
        return (await db.prepare(`SELECT ${lajur} FROM artikel ${termasukDraf ? '' : `WHERE status = 'terbit'`} ${susun}`).all()).results;
      }
    },
    artikelDariId: (id) => satu('SELECT * FROM artikel WHERE id = ?', id),
    artikelDariSlug: (slug) => satu('SELECT * FROM artikel WHERE slug = ?', slug),
    async slugArtikelUnik(asas) {
      for (let n = 1; n <= 50; n++) {
        const calon = n === 1 ? asas : `${asas}-${n}`;
        if (!(await satu('SELECT 1 AS x FROM artikel WHERE slug = ?', calon))) return calon;
      }
      return `${asas}-${Date.now().toString(36)}`;
    },
    async ciptaArtikel(a, masa) {
      const khas = a.jenis && a.jenis !== 'artikel'; // lajur jenis hanya ditulis bila bukan lalai, supaya artikel biasa berfungsi sebelum migrasi 0011
      const r = await jalan(`INSERT INTO artikel (slug, tajuk, ringkasan, meta_description, gambar, gambar_alt, isi, bil_perkataan, status, dicipta_pada, dikemas_kini_pada, diterbit_pada${khas ? ', jenis' : ''})
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?${khas ? ', ?' : ''})`, a.slug, a.tajuk, a.ringkasan ?? '', a.meta_description ?? '', a.gambar ?? null, a.gambar_alt ?? '',
        a.isi ?? '', a.bil_perkataan ?? 0, a.status ?? 'draf', masa, masa, a.status === 'terbit' ? masa : null, ...(khas ? [a.jenis] : []));
      return satu('SELECT * FROM artikel WHERE id = ?', r.meta.last_row_id);
    },
    async kemaskiniArtikel(id, nilai, masa) {
      const k = Object.keys(nilai).filter((x) => KOLUM_ARTIKEL.includes(x));
      if (k.length) await jalan(`UPDATE artikel SET ${k.map((x) => x + ' = ?').join(', ')}, dikemas_kini_pada = ? WHERE id = ?`, ...k.map((x) => nilai[x]), masa, id);
      return satu('SELECT * FROM artikel WHERE id = ?', id);
    },
    padamArtikel: (id) => jalan('DELETE FROM artikel WHERE id = ?', id),

    // ---- golongan dan kod pendaftaran ----
    tetapkanGolongan: (id, golongan, tamat) => jalan('UPDATE pengguna SET golongan = ?, golongan_tamat = ? WHERE id = ?', golongan, tamat ?? null, id),
    kodDariTeks: (kod) => satu('SELECT * FROM kod_daftar WHERE kod = ?', kod),
    kodDariId: (id) => satu('SELECT * FROM kod_daftar WHERE id = ?', id),
    async senaraiKod() { return (await db.prepare('SELECT * FROM kod_daftar ORDER BY id DESC LIMIT 1000').all()).results; },
    async ciptaKod(k, masa) {
      const r = await jalan(`INSERT INTO kod_daftar (kod, golongan, label, bulan_akses, had_guna, tamat_pada, dicipta_pada) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        k.kod, k.golongan, k.label ?? '', k.bulan_akses ?? null, k.had_guna ?? null, k.tamat_pada ?? null, masa);
      const id = r.meta.last_row_id;
      if (k.kursus?.length) await db.batch(k.kursus.map((c) => db.prepare('INSERT OR IGNORE INTO kod_course (kod_id, course_id) VALUES (?, ?)').bind(id, c)));
      return satu('SELECT * FROM kod_daftar WHERE id = ?', id);
    },
    aktifkanKod: (id, aktif) => jalan('UPDATE kod_daftar SET aktif = ? WHERE id = ?', aktif ? 1 : 0, id),
    async padamKod(id) {
      const r = await jalan('DELETE FROM kod_daftar WHERE id = ? AND bil_guna = 0', id);
      if (r.meta.changes) { try { await jalan('DELETE FROM kod_course WHERE kod_id = ?', id); } catch { /* jadual belum wujud */ } }
    },
    // ---- kod course (migrasi 0013) ----
    async petaKodCourse() { return (await db.prepare('SELECT kod_id, course_id FROM kod_course').all()).results; },
    async kursusKod(kodId) { return (await db.prepare('SELECT course_id FROM kod_course WHERE kod_id = ?').bind(kodId).all()).results.map((r) => r.course_id); },
    // id course yang masih aktif bagi pengguna (tamat NULL = kekal)
    async aksesCourse(penggunaId, hari) {
      return (await db.prepare('SELECT course_id FROM akses_course WHERE pengguna_id = ? AND (tamat IS NULL OR tamat >= ?)').bind(penggunaId, hari).all()).results.map((r) => r.course_id);
    },
    async senaraiAksesCourse(penggunaId) {
      return (await db.prepare(`SELECT a.course_id, a.tamat, c.tajuk, c.slug, c.status FROM akses_course a JOIN course c ON c.id = a.course_id
        WHERE a.pengguna_id = ? ORDER BY c.urutan, c.id`).bind(penggunaId).all()).results;
    },
    padamAksesCourse: (penggunaId, courseId) => jalan('DELETE FROM akses_course WHERE pengguna_id = ? AND course_id = ?', penggunaId, courseId),
    // Tebus kod course secara atomik (sama seperti tebusKod). Golongan pengguna tidak berubah, kecuali NULL (belum memilih) menjadi awam.
    // Akses sedia ada dilanjutkan: kekal (NULL) menang, jika tidak tarikh yang lebih lewat.
    async tebusKodKursus(kodId, penggunaId, tamat, masa, hari) {
      const r = await db.batch([
        db.prepare(`UPDATE kod_daftar SET bil_guna = bil_guna + 1 WHERE id = ? AND aktif = 1 AND (had_guna IS NULL OR bil_guna < had_guna) AND (tamat_pada IS NULL OR tamat_pada >= ?)`).bind(kodId, hari),
        db.prepare('INSERT INTO kod_guna (kod_id, pengguna_id, golongan_tamat, digunakan_pada) SELECT ?, ?, ?, ? WHERE changes() = 1').bind(kodId, penggunaId, tamat ?? null, masa),
        db.prepare(`UPDATE pengguna SET golongan = COALESCE(golongan, 'awam'), kod_id = ? WHERE id = ? AND changes() = 1`).bind(kodId, penggunaId),
        db.prepare(`INSERT INTO akses_course (pengguna_id, course_id, tamat, kod_id, diberi_pada)
          SELECT ?, course_id, ?, ?, ? FROM kod_course WHERE kod_id = ? AND (SELECT changes()) = 1
          ON CONFLICT (pengguna_id, course_id) DO UPDATE SET kod_id = excluded.kod_id, diberi_pada = excluded.diberi_pada,
            tamat = CASE WHEN akses_course.tamat IS NULL OR excluded.tamat IS NULL THEN NULL WHEN excluded.tamat > akses_course.tamat THEN excluded.tamat ELSE akses_course.tamat END`)
          .bind(penggunaId, tamat ?? null, kodId, masa, kodId),
      ]);
      return r[0].meta.changes === 1;
    },
    async penggunaKod(id) {
      return (await db.prepare(`SELECT g.digunakan_pada, g.golongan_tamat, p.nama, p.emel FROM kod_guna g JOIN pengguna p ON p.id = g.pengguna_id
        WHERE g.kod_id = ? ORDER BY g.id DESC LIMIT 500`).bind(id).all()).results;
    },
    // Tebus kod secara atomik: kiraan guna dinaikkan hanya jika kod masih aktif, belum tamat dan belum penuh; log guna
    // dan golongan pengguna hanya ditulis jika kenyataan sebelumnya berjaya (changes() = 1). Pulangkan true jika berjaya.
    async tebusKod(kodId, penggunaId, golongan, tamat, masa, hari) {
      const r = await db.batch([
        db.prepare(`UPDATE kod_daftar SET bil_guna = bil_guna + 1 WHERE id = ? AND aktif = 1 AND (had_guna IS NULL OR bil_guna < had_guna) AND (tamat_pada IS NULL OR tamat_pada >= ?)`).bind(kodId, hari),
        db.prepare('INSERT INTO kod_guna (kod_id, pengguna_id, golongan_tamat, digunakan_pada) SELECT ?, ?, ?, ? WHERE changes() = 1').bind(kodId, penggunaId, tamat ?? null, masa),
        db.prepare('UPDATE pengguna SET golongan = ?, golongan_tamat = ?, kod_id = ? WHERE id = ? AND changes() = 1').bind(golongan, tamat ?? null, kodId, penggunaId),
      ]);
      return r[0].meta.changes === 1;
    },
    async bilCubaanKod(penggunaId, sejak) { return (await satu('SELECT COUNT(*) AS c FROM kod_cubaan WHERE pengguna_id = ? AND masa >= ?', penggunaId, sejak)).c; },
    catatCubaanKod: (penggunaId, masa) => jalan('INSERT INTO kod_cubaan (pengguna_id, masa) VALUES (?, ?)', penggunaId, masa),

    // ---- soal jawab ----
    async soalanAwam(subjectId) {
      return (await db.prepare(`SELECT q.id, q.teks, q.dicipta_pada, q.jawapan, q.penjawab_nama, q.dijawab_pada, p.nama AS nama_penanya
        FROM soalan q JOIN pengguna p ON p.id = q.pengguna_id
        WHERE q.subject_id = ? AND q.jawapan IS NOT NULL AND q.tersembunyi = 0 ORDER BY q.dijawab_pada DESC, q.id DESC LIMIT 100`).bind(subjectId).all()).results;
    },
    async soalanMenunggu(subjectId, penggunaId) {
      return (await db.prepare('SELECT id, teks, dicipta_pada FROM soalan WHERE subject_id = ? AND pengguna_id = ? AND jawapan IS NULL ORDER BY id DESC').bind(subjectId, penggunaId).all()).results;
    },
    async bilSoalanAwam(subjectId) {
      return (await satu('SELECT COUNT(*) AS c FROM soalan WHERE subject_id = ? AND jawapan IS NOT NULL AND tersembunyi = 0', subjectId)).c;
    },
    async ciptaSoalan(subjectId, penggunaId, teks, masa) {
      const r = await jalan('INSERT INTO soalan (subject_id, pengguna_id, teks, dicipta_pada) VALUES (?, ?, ?, ?)', subjectId, penggunaId, teks, masa);
      return satu('SELECT * FROM soalan WHERE id = ?', r.meta.last_row_id);
    },
    async bilSoalanSejak(penggunaId, mulaIso) {
      return (await satu('SELECT COUNT(*) AS c FROM soalan WHERE pengguna_id = ? AND dicipta_pada >= ?', penggunaId, mulaIso)).c;
    },
    soalanDariId: (id) => satu('SELECT * FROM soalan WHERE id = ?', id),
    padamSoalan: (id) => jalan('DELETE FROM soalan WHERE id = ?', id),
    jawabSoalan: (id, jawapan, penjawab, masa) => jalan('UPDATE soalan SET jawapan = ?, penjawab_nama = ?, dijawab_pada = COALESCE(dijawab_pada, ?) WHERE id = ?', jawapan, penjawab, masa, id),
    sorokSoalan: (id, sorok) => jalan('UPDATE soalan SET tersembunyi = ? WHERE id = ?', sorok ? 1 : 0, id),
    // Untuk panel: guruEmel = hanya course milik guru itu; null = semua (admin). status: 'menunggu' | 'dijawab' | 'semua'.
    async soalanPanel({ guruEmel = null, status = 'menunggu' } = {}) {
      const where = [guruEmel ? 'c.guru_emel = ?' : '1 = 1', status === 'menunggu' ? 'q.jawapan IS NULL' : status === 'dijawab' ? 'q.jawapan IS NOT NULL' : '1 = 1'].join(' AND ');
      const sql = `SELECT q.id, q.teks, q.dicipta_pada, q.jawapan, q.penjawab_nama, q.dijawab_pada, q.tersembunyi, q.subject_id, s.tajuk AS subject_tajuk, s.course_id,
          c.tajuk AS course_tajuk, p.nama AS nama_penanya, p.emel AS emel_penanya
        FROM soalan q JOIN subject s ON s.id = q.subject_id JOIN course c ON c.id = s.course_id JOIN pengguna p ON p.id = q.pengguna_id
        WHERE ${where} ORDER BY ${status === 'dijawab' ? 'q.dijawab_pada DESC' : 'q.id ASC'} LIMIT 200`;
      const st = db.prepare(sql);
      return (await (guruEmel ? st.bind(guruEmel) : st).all()).results;
    },
    async bilSoalanBelumJawab(guruEmel = null) {
      const sql = `SELECT COUNT(*) AS c FROM soalan q JOIN subject s ON s.id = q.subject_id JOIN course c ON c.id = s.course_id WHERE q.jawapan IS NULL${guruEmel ? ' AND c.guru_emel = ?' : ''}`;
      const st = db.prepare(sql);
      return (await (guruEmel ? st.bind(guruEmel) : st).first()).c;
    },

    // ---- statistik awam ----
    // Peserta berdaftar = semua pengguna kecuali admin (ADMIN_EMELS) dan guru. Hanya nombor, tiada data peribadi.
    async bilPeserta(kecuali = []) {
      const k = kecuali.map((e) => String(e).toLowerCase()).concat(['']);
      const asas = `SELECT COUNT(*) AS c FROM pengguna WHERE LOWER(emel) NOT IN (${k.map(() => '?').join(',')})`;
      try { return (await db.prepare(asas + ' AND LOWER(emel) NOT IN (SELECT emel FROM guru)').bind(...k).first()).c; }
      catch { return (await db.prepare(asas).bind(...k).first()).c; } // jadual guru belum wujud
    },

    // ---- tetapan laman ----
    async semuaTetapan() { return (await db.prepare('SELECT kunci, nilai FROM tetapan').all()).results; },
    // Nilai kosong memadam baris (kembali ke lalai). Satu batch supaya borang disimpan sepenuhnya atau tidak langsung.
    async simpanTetapan(nilai) {
      const kenyataan = Object.entries(nilai).map(([k, v]) => (v === ''
        ? db.prepare('DELETE FROM tetapan WHERE kunci = ?').bind(k)
        : db.prepare('INSERT INTO tetapan (kunci, nilai) VALUES (?, ?) ON CONFLICT(kunci) DO UPDATE SET nilai = excluded.nilai').bind(k, v)));
      if (kenyataan.length) await db.batch(kenyataan);
    },

    // ---- nota PDF (metadata; fail dalam R2) ----
    // Lalai: nota terbit sahaja (untuk pelajar). Panel memakai termasukMenunggu.
    async senaraiNota(subjectId, { termasukMenunggu = false } = {}) {
      return (await db.prepare(`SELECT id, nama, saiz, status FROM nota WHERE subject_id = ? ${termasukMenunggu ? '' : `AND status = 'terbit'`} ORDER BY id`).bind(subjectId).all()).results;
    },
    tetapkanStatusNota: (id, status) => jalan('UPDATE nota SET status = ? WHERE id = ?', status, id),
    async notaMenunggu() {
      return (await db.prepare(`SELECT n.id, n.nama, n.saiz, n.subject_id, s.tajuk AS subject_tajuk, s.course_id, c.tajuk AS course_tajuk, c.guru_emel
        FROM nota n JOIN subject s ON s.id = n.subject_id JOIN course c ON c.id = s.course_id WHERE n.status = 'menunggu' ORDER BY n.id`).all()).results;
    },
    async kunciNota(subjectId) {
      return (await db.prepare('SELECT kunci FROM nota WHERE subject_id = ?').bind(subjectId).all()).results.map((r) => r.kunci);
    },
    notaDariId: (id) => satu('SELECT * FROM nota WHERE id = ?', id),
    async ciptaNota(subjectId, n, masa) {
      const r = await jalan('INSERT INTO nota (subject_id, nama, kunci, saiz, status, dicipta_pada) VALUES (?, ?, ?, ?, ?, ?)', subjectId, n.nama, n.kunci, n.saiz, n.status ?? 'terbit', masa);
      return satu('SELECT * FROM nota WHERE id = ?', r.meta.last_row_id);
    },
    padamNota: (id) => jalan('DELETE FROM nota WHERE id = ?', id),

    // ---- pesanan video ----
    async simpanPesanan(p, items) {
      await db.batch([
        db.prepare('INSERT INTO pesanan (order_number, emel, jumlah_sen, status, saluran, dicipta_pada) VALUES (?, ?, ?, ?, ?, ?)')
          .bind(p.order_number, p.emel, p.jumlah_sen, 'menunggu', p.saluran ?? null, p.dicipta_pada),
        ...items.map((i) => db.prepare('INSERT INTO pesanan_item (order_number, subject_id, harga_sen) VALUES (?, ?, ?)')
          .bind(p.order_number, i.subject_id, i.harga_sen)),
      ]);
    },
    pesanan: (order) => satu('SELECT * FROM pesanan WHERE order_number = ?', order),
    async itemPesanan(order) {
      return (await db.prepare('SELECT subject_id, harga_sen FROM pesanan_item WHERE order_number = ? ORDER BY subject_id').bind(order).all()).results;
    },
    async aksesVideoBanyak(emel, ids) {
      if (!ids.length) return [];
      const tanda = ids.map(() => '?').join(',');
      return (await db.prepare(`SELECT * FROM akses_video WHERE emel = ? AND subject_id IN (${tanda})`).bind(emel, ...ids).all()).results;
    },
    async aksesVideoSaya(emel) {
      return (await db.prepare('SELECT * FROM akses_video WHERE emel = ? ORDER BY tarikh_tamat DESC').bind(emel).all()).results;
    },
    // Tuntut pesanan dan lanjut akses dalam satu batch (transaksi). `changes() = 1` memastikan akses hanya
    // dilanjutkan jika kenyataan UPDATE pertama benar-benar menukar status: permintaan kedua menukar 0 baris,
    // jadi tiada akses digandakan. Pulangkan true hanya untuk permintaan yang menuntut.
    async bayarPesanan(order, emel, akses, masa) {
      const hasil = await db.batch([
        db.prepare(`UPDATE pesanan SET status = 'dibayar', dibayar_pada = ? WHERE order_number = ? AND status IN ('menunggu', 'tamat_masa')`).bind(masa, order),
        ...akses.map((a) => db.prepare(
          `INSERT INTO akses_video (emel, subject_id, tarikh_tamat, hari_labuh, dikemas_kini_pada)
           SELECT ?, ?, ?, ?, ? WHERE changes() = 1
           ON CONFLICT(emel, subject_id) DO UPDATE SET tarikh_tamat = excluded.tarikh_tamat,
             hari_labuh = excluded.hari_labuh, dikemas_kini_pada = excluded.dikemas_kini_pada`)
          .bind(emel, a.subject_id, a.tarikh_tamat, a.hari_labuh, masa)),
      ]);
      return hasil[0].meta.changes === 1;
    },
  };
}
