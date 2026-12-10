-- Program: sub tab di bawah Kuliah Haraki LMS (contoh LMS 1 - Nizam Tarbiyyah PAS). Setiap course dalam satu program atau tiada.
-- Selamat dijalankan sebelum atau selepas deploy. Tanpa jadual ini laman tetap berfungsi, cuma tiada sub tab.
CREATE TABLE IF NOT EXISTS program (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tajuk TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  huraian TEXT,
  urutan INTEGER NOT NULL DEFAULT 0,
  dicipta_pada TEXT NOT NULL,
  dikemas_kini_pada TEXT NOT NULL
);
ALTER TABLE course ADD COLUMN program_id INTEGER REFERENCES program(id);
CREATE INDEX IF NOT EXISTS idx_course_program ON course(program_id);
INSERT OR IGNORE INTO program (tajuk, slug, urutan, dicipta_pada, dikemas_kini_pada) VALUES
  ('LMS 1 - Nizam Tarbiyyah PAS', 'nizam-tarbiyyah-pas', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('LMS 2 - Pengajian Berkitab', 'pengajian-berkitab', 2, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('LMS 3 - Seminar & Bengkel', 'seminar-bengkel', 3, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('LMS 4 - Ucapan Dasar Presiden PAS', 'ucapan-dasar-presiden-pas', 4, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));
