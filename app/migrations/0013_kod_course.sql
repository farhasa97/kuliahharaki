-- Kod untuk course tertentu: pemegang kod nampak silibus course itu walaupun belum melanggan; orang awam tidak nampak langsung.
-- Course yang hanya untuk pemegang kod ditanda golongan = 'kod' (lajur sedia ada, tiada perubahan skema course).

-- course yang dibuka oleh setiap kod (kod_daftar.golongan = 'kursus')
CREATE TABLE IF NOT EXISTS kod_course (
  kod_id INTEGER NOT NULL,
  course_id INTEGER NOT NULL,
  PRIMARY KEY (kod_id, course_id)
);

-- akses course pengguna hasil menebus kod. tamat NULL = kekal; YYYY-MM-DD = hari akhir akses.
CREATE TABLE IF NOT EXISTS akses_course (
  pengguna_id INTEGER NOT NULL,
  course_id INTEGER NOT NULL,
  tamat TEXT,
  kod_id INTEGER,
  diberi_pada TEXT NOT NULL,
  PRIMARY KEY (pengguna_id, course_id)
);
CREATE INDEX IF NOT EXISTS akses_course_course ON akses_course(course_id);
