-- Artikel kini ada jenis: 'artikel' (lalai), 'aktiviti' (galeri bergambar) dan 'halaman' (contoh Tentang Kami, slug tentang-kami).
-- Semua baris sedia ada kekal 'artikel'. Selamat dijalankan sebelum atau selepas deploy.
ALTER TABLE artikel ADD COLUMN jenis TEXT NOT NULL DEFAULT 'artikel';
