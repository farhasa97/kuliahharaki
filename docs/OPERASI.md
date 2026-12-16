# Operasi Kuliah Haraki (panduan pemilik)

Untuk pemilik dan admin. Ikut corak sistem lesen Annur Time Table. **Jangan tampal rahsia (token admin, token API BCL, kunci webhook) dalam chat, screenshot atau git.** Simpan dalam password manager.

Langkah dashboard di bawah ditulis 02/11/2026. Kalau skrin berbeza, ikut yang kau nampak.

## A. Pemasangan sekali

### A1. Pangkalan data D1
1. Cloudflare, Storage & databases, D1 SQL database, Create, nama `kuliahharaki`.
2. Salin **Database ID** (bukan rahsia) dan hantar kepada pembangun, atau ganti `GANTI-DENGAN-ID-DARI-DASHBOARD-D1` dalam `app/wrangler.toml` dan commit.
3. Tab Console, tampal SQL ini satu baris demi satu baris (Execute selepas setiap baris), kemudian taip `/tables` dan pastikan ada `pengguna`, `sesi`, `langganan`, `bayaran`:

```sql
CREATE TABLE pengguna ( id INTEGER PRIMARY KEY AUTOINCREMENT, emel TEXT NOT NULL UNIQUE, google_sub TEXT UNIQUE, nama TEXT, peranan TEXT NOT NULL DEFAULT 'pelajar', dicipta_pada TEXT NOT NULL );
CREATE TABLE sesi ( token_hash TEXT PRIMARY KEY, pengguna_id INTEGER NOT NULL REFERENCES pengguna(id), tamat_pada TEXT NOT NULL );
CREATE INDEX sesi_pengguna ON sesi(pengguna_id);
CREATE TABLE langganan ( emel TEXT PRIMARY KEY, pelan TEXT NOT NULL, tarikh_tamat TEXT NOT NULL, hari_labuh INTEGER NOT NULL, dikemas_kini_pada TEXT NOT NULL );
CREATE TABLE bayaran ( id INTEGER PRIMARY KEY AUTOINCREMENT, rujukan_bcl TEXT NOT NULL UNIQUE, order_number TEXT, emel TEXT, bulan INTEGER, jumlah_sen INTEGER, status TEXT NOT NULL, sebab TEXT, tarikh_tamat_baru TEXT, dicipta_pada TEXT NOT NULL );
CREATE INDEX bayaran_emel ON bayaran(emel);
```

**DITANGGUH 06/11/2026 (beli satu video): JANGAN jalankan SQL di bawah ini buat masa ini.** Beli video RM2 ditangguh dan jadualnya tidak diperlukan. Ia dikekalkan di sini untuk rujukan sahaja. (Asal: Jalankan SQL ini dalam Console yang sama, selepas SQL di atas.) Ia hanya menambah tiga jadual baru dan tidak mengubah yang sedia ada. Selepas itu `/tables` patut tunjuk 7 jadual: `pengguna`, `sesi`, `langganan`, `bayaran`, `pesanan`, `pesanan_item`, `akses_video`.

```sql
CREATE TABLE pesanan ( order_number TEXT PRIMARY KEY, emel TEXT NOT NULL, jumlah_sen INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'menunggu', saluran TEXT, dicipta_pada TEXT NOT NULL, dibayar_pada TEXT );
CREATE INDEX pesanan_emel ON pesanan(emel);
CREATE TABLE pesanan_item ( order_number TEXT NOT NULL REFERENCES pesanan(order_number), subject_id INTEGER NOT NULL, harga_sen INTEGER NOT NULL, PRIMARY KEY (order_number, subject_id) );
CREATE TABLE akses_video ( emel TEXT NOT NULL, subject_id INTEGER NOT NULL, tarikh_tamat TEXT NOT NULL, hari_labuh INTEGER NOT NULL, dikemas_kini_pada TEXT NOT NULL, PRIMARY KEY (emel, subject_id) );
```

### A1b. Jadual kandungan (Fasa 1, tambahan 06/11/2026)
Jalankan dalam Console D1 `kuliahharaki`, **selepas** SQL asas di A1 (dan abaikan SQL video yang ditangguh di atas). Ia menambah tiga jadual baru dan tidak mengubah yang sedia ada. Selepas itu `/tables` patut tunjuk `course`, `subject` dan `progress` bersama empat jadual asal.

```sql
CREATE TABLE course ( id INTEGER PRIMARY KEY AUTOINCREMENT, tajuk TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, huraian TEXT, akses TEXT NOT NULL DEFAULT 'ahli', status TEXT NOT NULL DEFAULT 'draf', urutan INTEGER NOT NULL DEFAULT 0, dicipta_pada TEXT NOT NULL, dikemas_kini_pada TEXT NOT NULL );
CREATE TABLE subject ( id INTEGER PRIMARY KEY AUTOINCREMENT, course_id INTEGER NOT NULL REFERENCES course(id), tajuk TEXT NOT NULL, huraian TEXT, urutan INTEGER NOT NULL DEFAULT 0, pratonton INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'draf', video_sumber TEXT NOT NULL DEFAULT 'youtube', video_id TEXT, tempoh_saat INTEGER, dicipta_pada TEXT NOT NULL, dikemas_kini_pada TEXT NOT NULL );
CREATE INDEX subject_course ON subject(course_id, urutan);
CREATE TABLE progress ( pengguna_id INTEGER NOT NULL REFERENCES pengguna(id), subject_id INTEGER NOT NULL REFERENCES subject(id), selesai_pada TEXT NOT NULL, PRIMARY KEY (pengguna_id, subject_id) );
CREATE INDEX progress_subject ON progress(subject_id);
```

### A1c. Nota PDF (R2), tambahan 07/11/2026
1. Dashboard Cloudflare akaun farha, **R2 Object Storage**: langganan R2 diaktifkan dan bucket bernama `kuliahharaki-fail` dicipta, **tanpa** akses awam. Nama bucket mesti sama dengan `bucket_name` dalam `app/wrangler.toml`, kalau tidak deploy Worker gagal.
2. Console D1 `kuliahharaki`, jalankan SQL ini sekali (jadual baru sahaja, tidak menyentuh yang sedia ada):

```sql
CREATE TABLE nota ( id INTEGER PRIMARY KEY AUTOINCREMENT, subject_id INTEGER NOT NULL REFERENCES subject(id), nama TEXT NOT NULL, kunci TEXT NOT NULL UNIQUE, saiz INTEGER NOT NULL, dicipta_pada TEXT NOT NULL );
CREATE INDEX nota_subject ON nota(subject_id);
```

3. Panel admin, sunting subject, bahagian **Nota PDF** di bawah borang: pilih fail PDF (maksimum 20 MB, sehingga 10 nota setiap subject). Pelajar nampak tab **Nota PDF** pada halaman kuliah. Peraturan: mesti log masuk DAN layak menonton kuliah itu (percuma, pratonton, atau langganan aktif/tangguh). Padam subject memadam nota dan failnya sekali.

### A1d. Tetapan laman dan logo (07/11/2026)
Jalankan sekali dalam Console D1 `kuliahharaki`. Selagi belum dijalankan, laman guna teks lalai dan tetapan tidak boleh disimpan:

```sql
CREATE TABLE tetapan ( kunci TEXT PRIMARY KEY, nilai TEXT NOT NULL );
```

Panel admin, butang **Tetapan laman**: nama laman, tagline, tajuk dan teks hero, teks footer, emel hubungan, dan logo (PNG, JPG atau WEBP, maksimum 500 KB, disimpan dalam R2). Medan dikosongkan = kembali ke teks lalai. Ikon PWA pada skrin utama telefon ialah fail statik dan tidak ikut logo ini.

### A1e. Artikel untuk SEO (07/11/2026)
Jalankan sekali dalam Console D1 `kuliahharaki`, satu pernyataan setiap kali. Selagi belum dijalankan, `/artikel` kosong dan panel artikel tidak boleh menyimpan:

```sql
CREATE TABLE artikel ( id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, tajuk TEXT NOT NULL, ringkasan TEXT NOT NULL DEFAULT '', isi TEXT NOT NULL DEFAULT '', bil_perkataan INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'draf', dicipta_pada TEXT NOT NULL, dikemas_kini_pada TEXT NOT NULL, diterbit_pada TEXT );
```
```sql
CREATE INDEX artikel_status ON artikel(status, diterbit_pada);
```

Panel admin, butang **Artikel**: tulis tajuk, ringkasan (keterangan di Google, elok 140 hingga 160 aksara) dan isi dalam Markdown ringkas (panduan ada dalam borang). Pembilang perkataan menunjuk sasaran 2000; menerbitkan artikel kurang daripada itu menunjuk amaran, tetapi boleh diteruskan. **Pratonton draf** hanya boleh dibuka admin yang log masuk.

Peraturan SEO yang dijaga oleh sistem:
- Halaman `/artikel/<slug>` ialah HTML penuh dari pelayan (bukan JavaScript), dengan title, meta description, canonical, Open Graph dan data berstruktur Article. `/sitemap.xml` dan `/robots.txt` dihasilkan automatik.
- Slug dikunci selepas artikel pernah diterbitkan supaya URL tidak berubah.
- Halaman hanya boleh diindeks di hos `SITE_URL` (`kuliahharaki.com`). Di `workers.dev` semua halaman `noindex` dan `robots.txt` melarang semua.
- Selepas artikel pertama terbit, hantar `https://kuliahharaki.com/sitemap.xml` di Google Search Console (Sitemaps).

### A1f. Peranan guru dan kelulusan (07/11/2026)
Jalankan dalam Console D1 `kuliahharaki` **sejurus selepas deploy**. Sebelum ini dijalankan, panel tidak boleh mencipta course dan nota PDF tersembunyi daripada pelajar (log masuk dan tontonan video tidak terjejas). Jika console menolak beberapa pernyataan sekali gus, jalankan satu baris setiap kali:

```sql
CREATE TABLE guru ( emel TEXT PRIMARY KEY, nama TEXT NOT NULL, dicipta_pada TEXT NOT NULL );
ALTER TABLE course ADD COLUMN guru_emel TEXT;
ALTER TABLE course ADD COLUMN catatan_semakan TEXT;
ALTER TABLE subject ADD COLUMN catatan_semakan TEXT;
ALTER TABLE nota ADD COLUMN status TEXT NOT NULL DEFAULT 'terbit';
CREATE TABLE semakan ( id INTEGER PRIMARY KEY AUTOINCREMENT, jenis TEXT NOT NULL, sasaran_id INTEGER NOT NULL, course_id INTEGER NOT NULL, guru_emel TEXT NOT NULL, perubahan TEXT NOT NULL, dicipta_pada TEXT NOT NULL, UNIQUE (jenis, sasaran_id) );
CREATE INDEX course_guru ON course(guru_emel);
```

Cara kerja:
- **Tambah guru**: panel, **Guru**: emel Google guru dan nama paparan (dilihat pelajar sebagai "Bersama ..."). Guru log masuk di `/panel/` dengan emel itu.
- **Guru** nampak course miliknya sahaja. Kandungan baru: Draf, kemudian "Hantar untuk kelulusan admin". Guru tidak boleh menerbitkan, menyahterbit atau memadam kandungan terbit, dan tidak nampak artikel, tetapan, langganan atau guru lain.
- **Sunting kandungan terbit oleh guru**: pelajar terus melihat versi lama; perubahan masuk barisan kelulusan. Susunan kuliah (anak panah) berubah serta-merta.
- **Nota PDF guru** dipaparkan selepas diluluskan. Admin boleh membuka PDF dalam barisan kelulusan sebelum memutuskan.
- **Kelulusan**: panel, **Kelulusan**: Lulus atau Tolak (dengan catatan yang dilihat guru). Senarai course menunjuk bilangan item menunggu.
- **Pemilik course**: admin boleh menetapkan guru pada mana-mana course (borang course, medan Guru). Buang guru: course kekal, guru tidak lagi boleh masuk panel.
- Guru nampak bilangan pelajar yang khatam setiap kuliah, tanpa nama atau emel pelajar.

### A1g. Meta description dan gambar artikel (07/11/2026)
Jalankan dalam Console D1 `kuliahharaki` **sejurus selepas deploy** (sebelum ini, senarai artikel di laman kosong sementara):

```sql
ALTER TABLE artikel ADD COLUMN meta_description TEXT NOT NULL DEFAULT '';
ALTER TABLE artikel ADD COLUMN gambar TEXT;
ALTER TABLE artikel ADD COLUMN gambar_alt TEXT NOT NULL DEFAULT '';
```

- **Meta description**: teks di bawah tajuk dalam hasil carian Google (sasaran 120 hingga 160 aksara; pembilang memberi amaran). Kosong = ringkasan digunakan. **Ringkasan** kini hanya untuk kad artikel di laman.
- **Gambar utama**: dipaparkan di atas artikel, pada kad artikel, dan sebagai gambar pratonton bila dikongsi (WhatsApp, Facebook). Isi **teks alt** (penerangan gambar) untuk SEO.
- **Gambar dalam isi**: butang **Masukkan gambar** di atas kotak isi; gambar dimuat naik dan disisip di kedudukan kursor.
- Semua gambar dikecilkan dalam pelayar sebelum dimuat naik (lebar maksimum 1600px, WEBP atau JPEG, had 2 MB), disimpan dalam R2 di `media/` dan dihidang di `/media/<nama>`. Hanya PNG, JPEG, WEBP diterima (bukan SVG).

### A1h. Soal jawab (07/11/2026)
Jalankan dalam Console D1 `kuliahharaki`, satu pernyataan setiap kali. Selagi belum dijalankan, tab Soal jawab kosong dan soalan tidak boleh dihantar (halaman kuliah tetap berfungsi):

```sql
CREATE TABLE soalan ( id INTEGER PRIMARY KEY AUTOINCREMENT, subject_id INTEGER NOT NULL REFERENCES subject(id), pengguna_id INTEGER NOT NULL REFERENCES pengguna(id), teks TEXT NOT NULL, dicipta_pada TEXT NOT NULL, jawapan TEXT, penjawab_nama TEXT, dijawab_pada TEXT, tersembunyi INTEGER NOT NULL DEFAULT 0 );
```
```sql
CREATE INDEX soalan_subject ON soalan(subject_id, dijawab_pada);
```
```sql
CREATE INDEX soalan_pengguna ON soalan(pengguna_id, dicipta_pada);
```

Cara kerja:
- **Pelajar** (log masuk, layak menonton kuliah itu) menghantar soalan di tab **Soal jawab**. Maksimum 5 soalan sehari (waktu Malaysia), 5 hingga 1000 aksara. Penanya boleh menarik balik soalan yang belum dijawab.
- **Soalan hanya kelihatan kepada pelajar lain selepas dijawab.** Penanya nampak soalannya sendiri dengan status "Menunggu jawapan". Pelajar lain hanya nampak nama pertama penanya, tidak pernah emel. Pelawat boleh membaca soal jawab pada kuliah percuma tetapi tidak boleh bertanya.
- **Guru** menjawab di panel, **Soal jawab** (lencana merah menunjukkan bilangan belum dijawab): hanya soalan pada course miliknya. Jawapan **terus dipaparkan** tanpa kelulusan admin dan boleh disunting kemudian.
- **Admin** melihat semua soalan (termasuk emel penanya untuk moderasi), boleh menjawab, **menyorok** jawapan daripada pelajar, atau memadam. Guru tidak boleh menyorok atau memadam.
- **Tiada notifikasi emel.** Guru perlu membuka panel untuk melihat soalan baharu, dan pelajar perlu membuka kuliah untuk melihat jawapan. Emel boleh ditambah kemudian (contoh Resend).

### A1i. Golongan, kod, pengguna, admin tambahan, sijil (08/11/2026)
Jalankan dalam Console D1 `kuliahharaki`, **satu pernyataan setiap kali, ikut turutan**. Pernyataan terakhir (UPDATE) menjadikan semua pengguna sedia ada sebagai orang awam, supaya mereka tidak ditanya "Anda siapa?". Hanya pengguna baharu selepas ini akan ditanya. Selagi belum dijalankan, laman berfungsi seperti biasa tetapi menu Kod golongan dan pilihan golongan course belum boleh disimpan.

```sql
ALTER TABLE pengguna ADD COLUMN golongan TEXT;
```
```sql
ALTER TABLE pengguna ADD COLUMN golongan_tamat TEXT;
```
```sql
ALTER TABLE pengguna ADD COLUMN kod_id INTEGER;
```
```sql
ALTER TABLE pengguna ADD COLUMN disekat INTEGER NOT NULL DEFAULT 0;
```
```sql
ALTER TABLE pengguna ADD COLUMN hari_sesi INTEGER;
```
```sql
ALTER TABLE pengguna ADD COLUMN log_masuk_terakhir TEXT;
```
```sql
ALTER TABLE course ADD COLUMN golongan TEXT NOT NULL DEFAULT 'awam';
```
```sql
CREATE TABLE kod_daftar ( id INTEGER PRIMARY KEY AUTOINCREMENT, kod TEXT NOT NULL UNIQUE, golongan TEXT NOT NULL, label TEXT NOT NULL DEFAULT '', bulan_akses INTEGER, had_guna INTEGER, bil_guna INTEGER NOT NULL DEFAULT 0, tamat_pada TEXT, aktif INTEGER NOT NULL DEFAULT 1, dicipta_pada TEXT NOT NULL );
```
```sql
CREATE TABLE kod_guna ( id INTEGER PRIMARY KEY AUTOINCREMENT, kod_id INTEGER NOT NULL REFERENCES kod_daftar(id), pengguna_id INTEGER NOT NULL REFERENCES pengguna(id), golongan_tamat TEXT, digunakan_pada TEXT NOT NULL );
```
```sql
CREATE INDEX kod_guna_kod ON kod_guna(kod_id);
```
```sql
CREATE TABLE kod_cubaan (pengguna_id INTEGER NOT NULL, masa TEXT NOT NULL);
```
```sql
CREATE INDEX kod_cubaan_pengguna ON kod_cubaan(pengguna_id, masa);
```
```sql
CREATE TABLE admin_tambahan ( emel TEXT PRIMARY KEY, ditambah_oleh TEXT NOT NULL, dicipta_pada TEXT NOT NULL );
```
```sql
CREATE TABLE sijil ( id INTEGER PRIMARY KEY AUTOINCREMENT, kod TEXT NOT NULL UNIQUE, pengguna_id INTEGER NOT NULL REFERENCES pengguna(id), course_id INTEGER NOT NULL, nama TEXT NOT NULL, tajuk_course TEXT NOT NULL, guru TEXT, dikeluarkan_pada TEXT NOT NULL, UNIQUE (pengguna_id, course_id) );
```
```sql
UPDATE pengguna SET golongan = 'awam' WHERE golongan IS NULL;
```

Cara kerja golongan:
- Tiga golongan: **Orang awam**, **Pelajar**, **Ahli organisasi**. Golongan menentukan course yang **dilihat**. Langganan Advance kekal sebagai paywall untuk course berbayar, jadi pelajar dan ahli organisasi tetap perlu melanggan untuk kandungan berbayar.
- Setiap course ada tetapan **Siapa boleh lihat**: Semua (orang awam) / Pelajar dan ahli organisasi / Ahli organisasi sahaja. Orang awam nampak course pelajar dan ahli organisasi dalam keadaan berkunci (ajakan masukkan kod). Pelajar tidak nampak course ahli organisasi langsung. Admin dan guru nampak semua.
- Pengguna baharu ditanya **"Anda siapa?"** selepas log masuk kali pertama. Pelajar dan ahli organisasi mesti memasukkan kod. Pengguna boleh naik taraf atau menyambung dengan kod di halaman **Akaun**. Hanya admin boleh menurunkan golongan.
- Kod dicipta di panel, menu **Kod golongan**. Tempoh akses lalai 1 bulan dari tarikh kod dimasukkan. Bila tamat, pengguna kembali sebagai orang awam dan diminta memasukkan kod baharu. Memasukkan kod golongan yang sama sebelum tamat akan menyambung dari tarikh tamat sedia ada.
- **Had guna** ialah satu-satunya "jenis" kod: kosong = kod kongsi untuk satu kelas (semua orang guna kod sama); 1 = kod peribadi sekali guna; nombor lain = had bilangan orang. Kod yang sudah digunakan tidak boleh dipadam, hanya dimatikan.
- Had cubaan: 5 kod salah sejam bagi setiap pengguna.

### A1j. Pengguna, sekat akaun, tempoh sesi dan admin tambahan (08/11/2026)
Tiada SQL baharu (jadual sudah dicipta dalam A1i).
- **Panel, Pengguna** (admin sahaja): cari nama atau emel, tapis golongan dan status, **Eksport CSV** (dibuka dalam Excel atau Google Sheets). Tekan **Urus** pada seorang pengguna untuk menukar golongan dan tarikh tamatnya, menetapkan tempoh log masuk khas, **Log keluar semua peranti**, atau **Sekat akaun**. Akaun disekat dilog keluar serta-merta dan tidak boleh log masuk sehingga dinyahsekat. Akaun sendiri dan admin utama tidak boleh disekat.
- **Tempoh log masuk**: lalai 30 hari, boleh ditukar di **Tetapan laman** (1 hingga 365 hari). Tetapan khas setiap pengguna mengatasi tetapan laman. Perubahan berkuat kuasa pada log masuk seterusnya.
- **Pelajar** boleh menekan **Log keluar semua peranti** di halaman Akaun (contoh: telefon hilang, atau akaun dikongsi).
- **Panel, Pasukan** (dahulu Guru): senarai admin dan guru. **Admin utama** ialah emel dalam `ADMIN_EMELS` di Cloudflare dan hanya mereka boleh menambah atau membuang **admin tambahan** di sini. Admin tambahan mempunyai kuasa penuh panel kecuali mengurus admin. Untuk menukar admin utama, sunting `ADMIN_EMELS` di Cloudflare (Workers, kuliahharaki, Settings, Variables and Secrets).

### A1k. Sijil (08/11/2026)
Tiada SQL baharu (jadual `sijil` sudah dicipta dalam A1i).
- Bila pelajar khatam **semua kuliah terbit** dalam satu siri, kad **Tahniah** muncul di halaman siri. Pelajar menulis nama penuh dan menekan **Dapatkan sijil**. Nama tidak boleh ditukar selepas itu (jika salah eja, admin padam baris dalam jadual `sijil` di D1 Console dan pelajar minta semula).
- Sijil dibuka di `/sijil/<kod>`: halaman awam untuk pengesahan (sesiapa yang ada pautan boleh menyemak) dan butang **Cetak atau simpan PDF** (A4 melintang). Tidak diindeks Google.
- **Tetapan laman**: Tajuk sijil (lalai Sijil Penyertaan), Nama penandatangan (kosong = nama guru siri), Jawatan.
- Senarai sijil pelajar ada di halaman **Akaun**, bahagian **Sijil saya**.
- Sijil kekal walaupun course dipadam atau tajuknya ditukar kemudian (nama dan tajuk disimpan semasa sijil dikeluarkan).

### A1l. Warna tema dan sandaran data (08/11/2026)
Tiada SQL baharu.
- **Warna tema**: Panel, Tetapan laman, **Warna tema**: Hijau zamrud (asal), Biru laut, Ungu, Marun, Arang. Berkuat kuasa serta-merta pada laman pelajar, panel, artikel dan sijil. Pelawat yang pernah buka laman mungkin nampak warna lama sesaat pada muatan pertama selepas tukar.
- **Sandaran automatik**: Worker menyandarkan seluruh D1 setiap hari jam 2:17 pagi (waktu Malaysia) ke bucket R2 `kuliahharaki-fail`, folder `sandaran/`, satu fail JSON setiap hari. 30 fail terbaharu disimpan, yang lebih lama dipadam automatik. Jadual `sesi` tidak disandar.
- Cron diisytiharkan dalam `app/wrangler.toml` (`[triggers]`), jadi ia aktif sendiri selepas deploy. Untuk semak: Cloudflare, Workers & Pages, kuliahharaki, **Settings**, **Trigger Events** (sepatutnya tertulis `17 18 * * *`).
- **Panel, Tetapan laman, Sandaran data** (admin utama sahaja, kerana fail mengandungi semua emel dan rekod bayaran): senarai sandaran, **Muat turun**, dan **Sandarkan sekarang** (contoh sebelum perubahan besar).
- **Memulihkan data**: cara pertama ialah **D1 Time Travel** di Cloudflare (Storage & Databases, D1, kuliahharaki, Time Travel), yang boleh memulihkan pangkalan data ke mana-mana minit dalam tempoh tertentu (ikut ingatan saya 7 hari untuk pelan Free dan 30 hari untuk Paid; semak di dashboard). Fail JSON sandaran ialah lapisan kedua untuk tempoh lebih lama atau jika akaun bermasalah; memulihkan daripadanya perlu skrip pembangun, jangan cuba manual dalam Console.

### A1m. Laman web baharu: Home, Tentang Kami, Aktiviti dan LMS di /lms/ (branch, belum di main)
**SQL (satu baris, boleh dijalankan sekarang kerana tidak mengganggu laman semasa):**

```sql
ALTER TABLE artikel ADD COLUMN jenis TEXT NOT NULL DEFAULT 'artikel';
```

Susunan baharu:
- `kuliahharaki.com/` ialah **Home** laman web (hero, statistik, kuliah terbaharu, aktiviti, artikel). Menu: Home, Kuliah Haraki LMS, Tentang Kami, Artikel, Aktiviti. **Dashboard** dan **Log keluar** muncul bila sudah log masuk, **Log masuk** bila belum.
- Sistem LMS kini di `kuliahharaki.com/lms/` (senarai kuliah dengan penapis Guru dan Harga Free/Advance, carian, susunan, paparan grid; Dashboard; Akaun). Pautan lama `/#/course/...` tidak lagi berfungsi; guna `/lms/#/course/...`.
- Log masuk Google **tidak berubah**: Google menyemak domain, bukan laluan. Tiada asal baharu perlu ditambah.
- Panel: menu baharu **Aktiviti** (galeri bergambar, sama seperti Artikel) dan **Tentang Kami** (satu halaman, isi dalam Markdown).
- **Tetapan laman**: nombor WhatsApp (lalai 0134874206, boleh ditukar bila-bila masa; ia jadi butang hijau di semua halaman dan nombor di footer), alamat, pautan Facebook, TikTok, Telegram, YouTube, gambar utama Home, tajuk Home (kata dalam *bintang* diserlahkan kuning). Warna tema lalai kini **Kuning**.
- Peringatan PWA: app yang sudah dipasang di telefon akan membuka `/lms/` selepas dikemas kini.

Cara memasang (bila awak setuju): jalankan SQL di atas, kemudian gabungkan branch `claude/vibrant-goodall-ia2d19` ke `main`. Cloudflare deploy sendiri.

### A1n. Carousel hero, thumbnail kuliah, tema kuning-hitam-putih dan gerakan (28/11/2026)
Tiada SQL baharu.
- **Carousel Home**: Panel, Tetapan laman, **Gambar carousel Home**: muat naik sehingga 6 gambar (boleh pilih beberapa fail sekali gus). Gambar mendatar 16:9 paling sesuai. Setiap gambar membawa tajuk dan teks Home. **Aktiviti dalam carousel Home** (lalai Papar): aktiviti terbaharu yang ada gambar menjadi slaid tambahan dengan butang ke aktiviti itu. Slaid bertukar setiap 6.5 saat, berhenti bila tetikus di atasnya, boleh dileret di telefon.
- **Thumbnail kad kuliah**: diambil daripada gambar YouTube kuliah yang boleh ditonton umum (siri percuma, atau kuliah pratonton dalam siri Advance). Siri Advance tanpa kuliah pratonton kekal kad gelap bertajuk, supaya video berbayar tidak terdedah.
- **Warna**: laman, LMS dan panel kini kuning, hitam dan putih sahaja (tiada hijau). Label Free kuning, Advance hitam.
- **Gerakan**: garis menegak halus dengan titisan kuning di latar putih, tulisan besar bergaris yang bergerak mendatar semasa skrol, kad masuk dari kiri dan kanan, sapuan kuning bila hover. Dimatikan sendiri jika peranti memilih "kurangkan gerakan".

### A2. Worker dari GitHub
Workers & Pages, Create, import repository `farhasa97/kuliahharaki`:
- Project name: `kuliahharaki` (mesti sama dengan `name` dalam `app/wrangler.toml`)
- Production branch: `main`
- Path (Advanced settings): `app`
- Deploy command: `npx wrangler deploy`
- Enable Preview builds: matikan

Catat URL `https://kuliahharaki.<subdomain>.workers.dev`.

### A3. Google sign-in (Client ID)
1. Google Cloud Console, buat projek `Kuliah Haraki`.
2. APIs & Services, OAuth consent screen: jenis External, nama aplikasi, emel sokongan. Skop: hanya `openid` dan `email` (tidak sensitif). Mula dalam mod **Testing** dan tambah emel ujian.
3. Credentials, Create credentials, OAuth client ID, jenis **Web application**. Authorized JavaScript origins: URL `workers.dev` di atas (kemudian tambah domain sebenar).
4. Salin **Client ID** (bukan rahsia). Letak dalam `GOOGLE_CLIENT_ID` dalam `app/wrangler.toml` dan commit.
5. Sebelum menjual: tukar consent screen ke **Production**. Untuk pengesahan jenama, perlukan halaman utama dan halaman privasi di domain sendiri, dan domain disahkan dalam Google Search Console.

### A4. Borang BCL
1. Satu borang, dua item: `ADVANCE BULANAN` (RM10) dan `ADVANCE TAHUNAN` (RM100). Nama item mesti mengandungi "BULANAN" atau "TAHUNAN", kerana Worker mengira bulan daripadanya. Benarkan kuantiti.
2. Medan wajib: `E-mel Google akaun Kuliah Haraki`, dengan teks bantuan "Guna emel Google yang sama untuk log masuk Kuliah Haraki".
3. Saluran: DuitNow QR dan FPX.
4. Success URL: URL laman Kuliah Haraki.
5. Catat ID borang (nombor). Letak dalam `BCL_FORM_ID` dalam `app/wrangler.toml`, dan URL borang dalam `BUY_URL`. Commit.

### A5. Rahsia (Worker `kuliahharaki`, Settings, Variables and Secrets, jenis Secret)
| Nama | Nilai |
|---|---|
| `BCL_WEBHOOK_KEY` | Rentetan rawak panjang. Chrome F12, Console, taip `crypto.randomUUID()+crypto.randomUUID()` |
| `BCL_API_TOKEN` | Token API BCL dengan kebenaran **API Read sahaja**. Tamat lebih kurang setahun: letak peringatan kalendar sebulan sebelum |
| `ADMIN_TOKEN` | Rentetan rawak panjang (cara yang sama), untuk konsol admin |

Kemudian di BCL, webhook borang: acara **Payment Success**, URL `https://kuliahharaki.<subdomain>.workers.dev/bcl/<BCL_WEBHOOK_KEY>`.

Letak emel admin dalam `ADMIN_EMELS` (dipisah koma) dalam `app/wrangler.toml`.

Harga yang dipaparkan kepada pelajar datang dari `app/wrangler.toml`: `HARGA_TEKS` (ayat ringkas), `HARGA_BULANAN` dan `HARGA_TAHUNAN` (nombor RM untuk kad Yuran di laman utama). Bila harga dalam borang BCL berubah, ubah ketiga-tiganya juga.

### A6. Ujian RM1 sebelum pelancaran
1. Tambah item sementara `ADVANCE BULANAN UJIAN` RM1.00 (kekalkan perkataan BULANAN).
2. Bayar dengan DuitNow QR, isikan emel Google ujian dalam medan akaun.
3. Dalam seminit, log masuk dengan emel itu: status mesti **Aktif** hingga sebulan dari hari ini.
4. Konsol admin (B): `A('/admin/bayaran')` mesti tunjuk `status: diproses`.
5. Buang item RM1.

### A7. Domain kuliahharaki.com (07/11/2026)
1. Dashboard Cloudflare, Workers & Pages, `kuliahharaki`, **Settings**, **Domains & Routes**, **Add**, **Custom domain**: masukkan `kuliahharaki.com`, kemudian ulang untuk `www.kuliahharaki.com`. Cloudflare cipta rekod DNS dan sijil HTTPS sendiri (tunggu beberapa minit).
2. Google Cloud Console, Credentials, OAuth client, **Authorized JavaScript origins**: tambah `https://kuliahharaki.com` dan `https://www.kuliahharaki.com`. Kekalkan alamat `workers.dev` yang lama.
3. BCL, borang `langgan-advance`, webhook `payment-success`: tukar hos kepada `https://kuliahharaki.com/bcl/<kunci>` (kunci sama). Alamat lama masih berfungsi, jadi tukar bila-bila selepas domain hidup.
4. Pengguna dengan sesi lama di alamat `workers.dev` perlu log masuk semula di domain baru (kuki terikat pada hos).
5. `SITE_URL` dalam `app/wrangler.toml` dipakai untuk canonical dan sitemap artikel.
6. Alamat `workers.dev` akan menghantar pelawat ke `kuliahharaki.com` secara automatik, tetapi hanya selepas domain itu terbukti menghidangkan aplikasi ini (skrip dalam `app/public/index.html` membaca manifest domain dan menyemak namanya). Jika domain belum hidup, tiada apa berlaku. Webhook BCL dan API di `workers.dev` tidak diubah. Domain `https://kuliahharaki.com` ditulis terus dalam `index.html`; ubah di situ jika domain bertukar.

### A1o. Program: sub tab di bawah Kuliah Haraki LMS (10/12/2026)

Jalankan sekali di Cloudflare D1 (Console), selepas atau sebelum deploy: kandungan `app/migrations/0012_program.sql`. Ia mencipta jadual `program`, menambah lajur `course.program_id`, dan menyemai empat program asal (LMS 1 - Nizam Tarbiyyah PAS, LMS 2 - Pengajian Berkitab, LMS 3 - Seminar & Bengkel, LMS 4 - Ucapan Dasar Presiden PAS). Sebelum SQL dijalankan laman tetap berfungsi, cuma tiada sub tab.

- Panel, menu **Program LMS** (admin sahaja): tambah, tukar nama, huraian dan urutan, padam. Program yang masih ada course tidak boleh dipadam.
- Masukkan course ke program: buka course, **Sunting**, pilih **Program**. Satu course satu program; course tanpa program hanya di tab Semua.
- Alamat program (slug) dicipta daripada tajuk tanpa awalan "LMS n -" dan tidak berubah bila tajuk ditukar, supaya pautan yang dikongsi kekal.
- Laman: dropdown di bawah "Kuliah Haraki LMS" pada menu atas (senarai berinden di telefon), dan sub tab Semua / LMS 1 / ... di halaman LMS. Penapis Guru dan Harga berfungsi dalam setiap tab.
- Guru tidak memilih program; admin yang menyusun course ke dalam program.

### A1p. Arkib Artikel dan Aktiviti ala blog (10/12/2026)

Tiada SQL. Tahun dan bulan diambil daripada tarikh terbit (waktu Malaysia).

- Menu atas: hover **Artikel** atau **Aktiviti** untuk senarai tahun (dengan bilangan); hover tahun untuk senarai bulan ("2 artikel"). Telefon: tahun sahaja.
- Halaman `/artikel` dan `/aktiviti`: widget **Arkib** di sisi (bawah senarai di telefon), tahun > bulan > tajuk, boleh buka tutup.
- Tapisan: `/artikel?tahun=2026` atau `/artikel?tahun=2026&bulan=12`. Tahun yang tiada data diabaikan (senarai penuh).
- Tarikh arkib ikut tarikh terbit. Untuk susun artikel lama ke tahun asal, tarikh terbit perlu dibetulkan di D1 (lajur `diterbit_pada`).

### A1q. Banner futuristik dan video latar (16/12/2026)

Tiada SQL. Panel, menu **Tetapan**.

- **Animasi banner** (`hero_fx`): lalai Papar. Rangkaian titik bercahaya, denyut data dan imbasan cahaya di atas banner Home. Pilih Sembunyi untuk matikan. Berhenti bila banner di luar skrin, dan jadi gambar statik bagi pengguna yang matikan animasi di peranti.
- **Video latar** (`hero_video`): muat naik MP4 atau WebM, maksimum 12 MB, atau tampal pautan https berakhir .mp4 / .webm. Bila ada video, gambar carousel utama diganti video; slaid aktiviti kekal. Video senyap, berulang, tanpa kawalan.
- Saranan: 10 hingga 20 saat, 1280x720, tanpa audio, H.264 (MP4) untuk keserasian terbaik.
- Kosongkan kotak video untuk kembali ke gambar.

### A1r. Kod untuk course tertentu (16/12/2026)

SQL: jalankan sekali di Cloudflare D1 (Console) kandungan `app/migrations/0013_kod_course.sql` (dua jadual baru: `kod_course`, `akses_course`). Sebelum SQL dijalankan, laman tetap berfungsi tetapi kod course tidak boleh dicipta.

- Course: **Sunting**, "Siapa boleh lihat" = **Pemegang kod course ini sahaja**. Course ini tidak muncul kepada sesiapa kecuali pemegang kod, admin dan guru.
- Panel, menu **Kod golongan**: Golongan = **Course tertentu sahaja**, tanda course yang dibuka (boleh lebih daripada satu), pilih tempoh, had guna, kod sendiri.
- Pengguna masukkan kod di **Akaun** (atau skrin "Anda siapa?"). Golongan mereka tidak berubah. Course khas disenaraikan di Akaun dengan tarikh tamat.
- Pemegang kod nampak silibus. Course berbayar masih perlu langganan Advance untuk menonton.
- Kod kedua untuk course yang sama melanjutkan tarikh (tarikh lebih lewat diambil; kekal menang).
- Tarik balik: Panel, **Pengguna**, **Urus**, senarai "Course khas", butang **Tarik balik**.
- Perubahan sekali: orang awam kini tidak nampak course golongan Pelajar / Ahli langsung (dulu kad berkunci "perlu kod").
- Program: sub tab dan menu Program masih dipapar kepada semua. Jika satu program hanya berisi course kod, orang awam nampak tab kosong.

## B. Konsol admin

Buka URL Worker dalam Chrome, tekan F12, tab Console, tampal baris pertama dengan `ADMIN_TOKEN` kau (dalam pelayar kau sendiri, bukan chat):

```js
const T = 'ISI_ADMIN_TOKEN';
const A = (p, o = {}) => fetch(p, Object.assign({ headers: { authorization: 'Bearer ' + T, 'content-type': 'application/json' } }, o)).then((r) => r.json()).then((x) => (console.table ? console.table(x) : console.log(x), x));
```

| Tujuan | Arahan |
|---|---|
| Senarai langganan dan status | `A('/admin/langganan')` |
| Bayaran terkini (termasuk yang ditolak dan sebabnya) | `A('/admin/bayaran')` |
| Tambah bulan (contoh: hadiah, bayar tunai) | `A('/admin/langganan', { method: 'POST', body: JSON.stringify({ emel: 'x@gmail.com', tambahBulan: 1 }) })` |
| Tetapkan tarikh tamat | `A('/admin/langganan', { method: 'POST', body: JSON.stringify({ emel: 'x@gmail.com', tarikh_tamat: '2027-12-31' }) })` |
| Padam langganan | `A('/admin/langganan?emel=' + encodeURIComponent('x@gmail.com'), { method: 'DELETE' })` |

**Pindah langganan ke emel betul** (pelajar tersalah taip): baca `tarikh_tamat` emel lama, tetapkan tarikh yang sama untuk emel baru, padam emel lama.

## C. Rutin

**Mingguan:** bandingkan transaksi berjaya di BCL dengan `A('/admin/bayaran')`. BCL **tidak** mencuba semula webhook yang gagal. Kalau ada transaksi tiada dalam senarai, BCL, Tools, Webhook Logs, Resend. Hantar semula selamat (tidak berganda). Bayaran `ditolak` dengan sebab `item-tidak-dikenali` atau `tiada-emel` perlu tindakan manual.

**Kes "dah bayar tapi belum aktif":** semak transaksi di BCL, kemudian Webhook Logs (hantar semula), kemudian `A('/admin/bayaran')` untuk sebab. Kalau emel tersalah taip, guna pindah langganan di atas.

**Tahunan:** perbaharui token API BCL sebelum tamat, tukar `ADMIN_TOKEN`, perbaharui domain.

## D. Memasukkan kandungan

Guna **panel admin** di `https://kuliahharaki.farhan-sazali15.workers.dev/panel/` dan log masuk dengan emel dalam `ADMIN_EMELS`.

1. **Tambah course**: tajuk, huraian, Berbayar atau Percuma, Draf atau Terbit.
2. Buka course, **Tambah subject**: tajuk, tampal pautan YouTube (dari butang Share, video sebaiknya Unlisted), tandakan **Pratonton** untuk video intro percuma, pilih Terbit.
3. Buka **Sunting** pada subject untuk memuat naik nota PDF (lihat A1c). Susun subject dengan butang anak panah. Course dan subject hanya kelihatan kepada pelajar bila kedua-duanya **Terbit**.
4. Panel memberi amaran bila course masih draf, tiada subject terbit, atau course berbayar tiada pratonton.

Cara alternatif (tanpa panel), melalui konsol pelayar selepas log masuk sebagai admin. Buka laman Kuliah Haraki, F12, tab Console:

```js
const A = (m, p, b) => fetch('/api/admin/' + p, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }).then((r) => r.json()).then((x) => (console.log(x), x));
A('POST', 'course', { tajuk: 'Fiqh Asas', akses: 'ahli', status: 'terbit' });                 // cipta course (akses: percuma | ahli)
A('POST', 'course/1/subject', { tajuk: 'Pengenalan', video: 'https://youtu.be/XXXXXXXXXXX', pratonton: true, status: 'terbit' });
A('GET', 'course');                                                                          // senarai semua course
A('GET', 'course/1');                                                                        // course dan semua subject
A('PUT', 'subject/1', { status: 'terbit' });                                                 // kemas kini separa
```

Peraturan: `video` boleh pautan YouTube biasa atau ID; subject `terbit` mesti ada video; course yang ada subject tak boleh dipadam (padam subject dahulu); `pratonton: true` menjadikan subject terbuka kepada semua walaupun course berbayar. Admin ditentukan oleh `ADMIN_EMELS` sahaja: dibuang dari senarai itu, kuasanya hilang serta-merta.
