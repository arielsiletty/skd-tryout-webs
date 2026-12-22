#!/usr/bin/env python3
"""
curation_2026.py - penyelarasan bank soal Flipflop dengan kisi-kisi SKD terbaru
(KepmenPANRB Nomor 674 Tahun 2026 tentang Mekanisme Seleksi Pengadaan PNS dan
Nilai Ambang Batas Seleksi Kompetensi Dasar Tahun Anggaran 2026).

Prinsip:
- Kode tema lama (TWK-01..08, TIU-01..11, TKP-01..06) DIPERTAHANKAN agar kontrak
  data/DB tidak pecah; nama tema, aspek, dan sub-aspek dipetakan ke kisi-kisi 2026.
- Soal lama yang masih relevan dipertahankan; yang perlu dirapikan/diperbarui diberi patch.
- 116 soal orisinal baru (deterministik, ditulis khusus) mengisi celah kisi-kisi 2026:
  Empat Konsensus Kebangsaan (termasuk Bhinneka Tunggal Ika), Penalaran Induktif,
  Berhitung, Deret Angka, Profesionalisme, Adaptasi TIK, Jejaring Kerja, Anti Radikalisme.

Hanya stdlib Python; dipanggil oleh scripts/build_bank.py.
"""
from __future__ import annotations

import re

FRAMEWORK_2026 = {
    "id": "skd-2026",
    "regulation": "KepmenPANRB Nomor 674 Tahun 2026",
    "title": "Mekanisme Seleksi Pengadaan Pegawai Negeri Sipil dan Nilai Ambang Batas Seleksi Kompetensi Dasar Tahun Anggaran 2026",
    "source_url": "https://data-jdih.menpan.go.id/dokumen/2026kepmenpanrb674.pdf",
    "total_questions": 110,
    "duration_minutes": 100,
    "max_score": 550,
    "scoring": {
        "TWK": {"correct": 5, "wrong": 0, "empty": 0},
        "TIU": {"correct": 5, "wrong": 0, "empty": 0},
        "TKP": {"best": 5, "empty": 0, "note": "Opsi 1–5 berbobot 1–5; opsi terbaik bernilai 5."},
    },
    "categories": {
        "TWK": {
            "questions": 30,
            "max_score": 150,
            "passing_grade": 65,
            "aspects": [
                {"code": "TWK-ASP-01", "name": "Nasionalisme", "sub_aspects": ["Nasionalisme"]},
                {"code": "TWK-ASP-02", "name": "Integritas", "sub_aspects": ["Integritas"]},
                {"code": "TWK-ASP-03", "name": "Bela Negara", "sub_aspects": ["Bela Negara"]},
                {
                    "code": "TWK-ASP-04",
                    "name": "Empat Konsensus Kebangsaan",
                    "sub_aspects": ["Pancasila", "UUD NRI 1945", "NKRI", "Bhinneka Tunggal Ika"],
                    "note": "Nomenklatur 2026 menggantikan 'Pilar Negara'.",
                },
                {"code": "TWK-ASP-05", "name": "Bahasa Indonesia", "sub_aspects": ["Gagasan Utama", "Kalimat Efektif"]},
            ],
        },
        "TIU": {
            "questions": 35,
            "max_score": 175,
            "passing_grade": 80,
            "aspects": [
                {
                    "code": "TIU-ASP-01",
                    "name": "Verbal",
                    "sub_aspects": ["Silogisme", "Penalaran Induktif", "Analitis"],
                },
                {
                    "code": "TIU-ASP-02",
                    "name": "Numerik",
                    "sub_aspects": ["Berhitung", "Deret Angka", "Perbandingan Kuantitatif", "Soal Cerita"],
                },
                {
                    "code": "TIU-ASP-03",
                    "name": "Figural",
                    "sub_aspects": ["Serial", "Analogi", "Penalaran Matriks"],
                    "note": "Nomenklatur 2026 menggantikan 'Ketidaksamaan' dengan 'Penalaran Matriks'.",
                },
            ],
        },
        "TKP": {
            "questions": 45,
            "max_score": 225,
            "passing_grade": 166,
            "aspects": [
                {"code": "TKP-ASP-01", "name": "Pelayanan Publik", "sub_aspects": ["Pelayanan Publik"]},
                {"code": "TKP-ASP-02", "name": "Jejaring Kerja", "sub_aspects": ["Jejaring Kerja"]},
                {"code": "TKP-ASP-03", "name": "Sosial Budaya", "sub_aspects": ["Sosial Budaya"]},
                {
                    "code": "TKP-ASP-04",
                    "name": "Adaptasi terhadap Perkembangan TIK",
                    "sub_aspects": ["Adaptasi terhadap Perkembangan TIK"],
                    "note": "Fokus pada pemanfaatan TIK yang bijak, aman, dan etis.",
                },
                {"code": "TKP-ASP-05", "name": "Profesionalisme", "sub_aspects": ["Profesionalisme"]},
                {"code": "TKP-ASP-06", "name": "Anti Radikalisme", "sub_aspects": ["Anti Radikalisme"]},
            ],
        },
    },
    "passing_grade": {
        "umum": {"TWK": 65, "TIU": 80, "TKP": 166},
        "kumulatif_311": {"min_total": 311, "TIU": 85, "untuk": "lulusan cum laude / diaspora"},
        "kumulatif_286": {"min_total": 286, "TIU": 60, "untuk": "penyandang disabilitas / putra-putri Papua"},
        "catatan": "Nilai SKD 2024 dapat dipakai bila memenuhi syarat: NIK sama, jenjang pendidikan sama, memenuhi ambang batas 2026, dan lulus administrasi.",
    },
}

# code -> (nama tema 2026, kode aspek, nama aspek, sub-aspek, catatan)
THEME_2026 = {
    "TWK-01": ("Empat Konsensus: Pancasila", "TWK-ASP-04", "Empat Konsensus Kebangsaan", "Pancasila", "Kedudukan, fungsi, nilai, dan pengamalan Pancasila."),
    "TWK-02": ("Empat Konsensus: UUD NRI 1945", "TWK-ASP-04", "Empat Konsensus Kebangsaan", "UUD NRI 1945", "Norma konstitusi, hak-kewajiban, dan lembaga negara."),
    "TWK-03": ("Nasionalisme", "TWK-ASP-01", "Nasionalisme", "Nasionalisme", "Semangat kebangsaan, persatuan, dan cinta tanah air."),
    "TWK-04": ("Empat Konsensus: NKRI & Bhinneka Tunggal Ika", "TWK-ASP-04", "Empat Konsensus Kebangsaan", "NKRI & Bhinneka Tunggal Ika", "Keutuhan NKRI, wawasan nusantara, dan kerukunan dalam keberagaman."),
    "TWK-05": ("Integritas", "TWK-ASP-02", "Integritas", "Integritas", "Kejujuran, konsistensi, dan tanggung jawab."),
    "TWK-06": ("Bela Negara", "TWK-ASP-03", "Bela Negara", "Bela Negara", "Sikap dan tindakan menjaga kedaulatan serta keamanan negara."),
    "TWK-07": ("Bahasa Indonesia: Gagasan Utama", "TWK-ASP-05", "Bahasa Indonesia", "Gagasan Utama", "Ide pokok, simpulan, dan pemahaman bacaan."),
    "TWK-08": ("Bahasa Indonesia: Kalimat Efektif", "TWK-ASP-05", "Bahasa Indonesia", "Kalimat Efektif", "Ejaan, kalimat efektif, dan penggunaan bahasa yang tepat."),
    "TIU-01": ("Numerik: Berhitung (Pecahan & Desimal)", "TIU-ASP-02", "Numerik", "Berhitung", "Operasi bilangan, pecahan, desimal, dan persen."),
    "TIU-02": ("Numerik: Perbandingan Kuantitatif (X & Y)", "TIU-ASP-02", "Numerik", "Perbandingan Kuantitatif", "Membandingkan dua kuantitas X dan Y."),
    "TIU-03": ("Verbal: Penalaran Induktif", "TIU-ASP-01", "Verbal", "Penalaran Induktif", "Menarik simpulan umum, pola hubungan, dan perkiraan paling berpeluang dari fakta terbatas."),
    "TIU-04": ("Verbal: Penalaran Induktif Lanjutan", "TIU-ASP-01", "Verbal", "Penalaran Induktif", "Pola sebab-akibat, korelasi, pengujian bukti, dan kelemahan generalisasi."),
    "TIU-05": ("Verbal: Silogisme", "TIU-ASP-01", "Verbal", "Silogisme", "Penarikan simpulan deduktif dari premis."),
    "TIU-06": ("Numerik: Deret Angka (Pola Bilangan)", "TIU-ASP-02", "Numerik", "Deret Angka", "Pola barisan bilangan dan deret."),
    "TIU-07": ("Numerik: Perbandingan Kuantitatif (Senilai & Tak Senilai)", "TIU-ASP-02", "Numerik", "Perbandingan Kuantitatif", "Perbandingan senilai, berbalik nilai, dan laju."),
    "TIU-08": ("Figural: Penalaran Matriks", "TIU-ASP-03", "Figural", "Penalaran Matriks", "Matriks gambar 3×3 (manual, berbasis gambar)."),
    "TIU-09": ("Figural: Serial & Analogi", "TIU-ASP-03", "Figural", "Serial dan Analogi", "Serial dan analogi gambar (manual, berbasis gambar)."),
    "TIU-10": ("Verbal: Analitis (Penalaran Analitis)", "TIU-ASP-01", "Verbal", "Analitis", "Penalaran analitis: urutan, posisi, dan jadwal."),
    "TIU-11": ("Numerik: Soal Cerita (Tabel & Data)", "TIU-ASP-02", "Numerik", "Soal Cerita", "Membaca tabel/data dan menyelesaikan soal cerita."),
    "TKP-01": ("Pelayanan Publik", "TKP-ASP-01", "Pelayanan Publik", "Pelayanan Publik", "Orientasi pada kebutuhan dan kepuasan masyarakat."),
    "TKP-02": ("Profesionalisme", "TKP-ASP-05", "Profesionalisme", "Profesionalisme", "Disiplin, tanggung jawab, dan kualitas kerja."),
    "TKP-03": ("Jejaring Kerja", "TKP-ASP-02", "Jejaring Kerja", "Jejaring Kerja", "Membangun kolaborasi dan relasi kerja yang produktif."),
    "TKP-04": ("Adaptasi terhadap Perkembangan TIK", "TKP-ASP-04", "Adaptasi terhadap Perkembangan TIK", "Adaptasi terhadap Perkembangan TIK", "Pemanfaatan teknologi informasi yang adaptif, aman, dan etis."),
    "TKP-05": ("Sosial Budaya", "TKP-ASP-03", "Sosial Budaya", "Sosial Budaya", "Menghargai keberagaman dan beradaptasi di lingkungan sosial."),
    "TKP-06": ("Anti Radikalisme", "TKP-ASP-06", "Anti Radikalisme", "Anti Radikalisme", "Menolak paham radikal dan menjaga moderasi."),
}
# ---------------------------------------------------------------------------
# Patch soal lama yang perlu diperbarui (tanpa mengubah id)
# ---------------------------------------------------------------------------
QUESTION_PATCHES: dict[str, dict] = {
    "TWK-06-Q010": {
        "stem": "Sebagai warga masyarakat, melaporkan adanya aktivitas teroris kepada pihak berwenang merupakan wujud sikap bela negara. Mengapa tindakan tersebut dianggap sebagai bentuk bela negara?",
        "options": {
            "A": "Karena membantu kepolisian memberantas terorisme.",
            "B": "Karena menunjukkan kesadaran masyarakat menjaga keamanan dan ketertiban negara.",
            "C": "Karena membantu pemerintah menjalankan tugas melindungi warga.",
            "D": "Karena mencerminkan dukungan terhadap penegakan hukum dan keamanan nasional.",
            "E": "Karena menunjukkan peran aktif masyarakat mendukung kebijakan negara melawan terorisme.",
        },
        "answer": "B",
        "explanation": "Jawaban yang tepat adalah B. Melaporkan aktivitas teroris menunjukkan kesadaran warga untuk ikut menjaga keamanan dan ketertiban negara - inti sikap bela negara secara nonfisik. Opsi A, C, D, dan E sama-sama positif, tetapi lebih menekankan dukungan terhadap institusi atau kebijakan sehingga kurang menonjolkan kesadaran individu sebagai wujud bela negara.",
    },
    "TWK-06-Q024": {
        "stem": "Dalam rangka menjaga persatuan dan kesatuan bangsa menjelang pesta demokrasi, tindakan bela negara dapat dilakukan oleh setiap warga negara. Salah satu bentuk tindakan bela negara dalam aspek politik adalah...",
        "options": {
            "A": "Mengikuti pelatihan militer untuk mendukung pertahanan negara.",
            "B": "Tidak menyebarkan berita palsu dan provokatif tentang calon pemimpin.",
            "C": "Mengajak masyarakat memilih calon pemimpin dari partai tertentu.",
            "D": "Menggunakan media sosial untuk menyuarakan kepentingan pribadi tanpa memeriksa fakta.",
            "E": "Mengkritik kebijakan pemerintah secara terbuka di media sosial tanpa dasar.",
        },
        "answer": "B",
        "explanation": "Jawaban yang tepat adalah B. Bela negara dalam aspek politik berarti mendukung proses demokrasi yang sehat: menolak hoaks dan ujaran provokatif tentang calon pemimpin agar suasana pemilihan tetap damai dan persatuan bangsa terjaga. Opsi A lebih tepat masuk aspek fisik/pertahanan; C berpotensi memecah belah; D dan E berisiko memicu konflik karena mengabaikan fakta.",
    },
}

# ---------------------------------------------------------------------------
# Soal lama yang dikeluarkan dari quiz-ready 2026 (tetap tersimpan di review)
# ---------------------------------------------------------------------------
# Tema TIU-03 lama (analogi kata) dan TIU-04 lama (pola kalimat) tidak lagi
# ada dalam kisi-kisi verbal TIU 2026 (KepmenPANRB 674/2026: Silogisme,
# Penalaran Induktif, Analitis). Soal yang teksnya rusak berat oleh OCR juga
# dikarantina ke review agar tidak tampil di arena.
RETIRED_OLD_THEMES_2026 = {"TIU-03", "TIU-04"}
RETIRED_IDS_2026: dict[str, str] = {
    **{f"TIU-02-Q{n:03d}": "ocr_text_unusable" for n in (1, 2, 15, 23, 24, 25)},
    **{f"TIU-05-Q{n:03d}": "ocr_text_unusable" for n in (7, 10, 11, 15, 17, 18, 21)},
    **{f"TIU-07-Q{n:03d}": "ocr_text_unusable" for n in (6, 8, 12, 16, 18, 20, 25, 27, 33)},
    **{f"TIU-10-Q{n:03d}": "ocr_text_unusable" for n in (13, 16, 21, 27)},
    **{f"TIU-11-Q{n:03d}": "ocr_text_unusable" for n in (6, 14, 17)},
    **{f"TKP-01-Q{n:03d}": "ocr_text_unusable" for n in (12, 13, 14, 15, 16)},
    **{f"TKP-02-Q{n:03d}": "ocr_text_unusable" for n in (2, 4)},
    **{f"TKP-03-Q{n:03d}": "ocr_text_unusable" for n in (5, 10, 17)},
    "TKP-04-Q009": "ocr_text_unusable",
    **{f"TKP-05-Q{n:03d}": "ocr_text_unusable" for n in (8, 10, 14)},
    **{f"TKP-06-Q{n:03d}": "ocr_text_unusable" for n in (10, 14, 15)},
    # Sisa soal TIU/TKP lama yang teksnya terpotong, pembahasan rusak, atau
    # kunci tidak selaras. Semua soal quiz-ready TIU/TKP kini berasal dari kurasi 2026.
    **{f"TIU-05-Q{n:03d}": "ocr_text_unusable" for n in (1, 6, 8, 9, 12, 14, 16, 20, 22)},
    **{f"TIU-07-Q{n:03d}": "ocr_text_unusable" for n in (3, 4, 13, 28)},
    **{f"TIU-10-Q{n:03d}": "ocr_text_unusable" for n in (1, 4, 5, 6, 14, 15, 18, 28)},
    **{f"TKP-01-Q{n:03d}": "ocr_text_unusable" for n in (1, 2, 5, 6, 10, 11)},
    "TKP-02-Q001": "ocr_text_unusable",
    **{f"TKP-03-Q{n:03d}": "ocr_text_unusable" for n in (1, 2, 7, 11)},
    **{f"TKP-04-Q{n:03d}": "ocr_text_unusable" for n in (1, 3, 11)},
    **{f"TKP-05-Q{n:03d}": "ocr_text_unusable" for n in (6, 7, 15)},
    **{f"TKP-06-Q{n:03d}": "ocr_text_unusable" for n in (5, 12)},
}

_TAG_RE = re.compile(r"\s*\((?:TWK|TIU|TKP)\s+(?:SKD|CPNS)\s+20\d{2}\)", re.I)

# ---------------------------------------------------------------------------
# Soal orisinal 2026 (id memakai rentang Q901+ agar tidak bentrok dengan OCR)
# ---------------------------------------------------------------------------
_CURATED: list[dict] = []


def _q(theme: str, seq: int, stem: str, options: list[str], answer: str, explanation: str) -> None:
    assert len(options) == 5, f"{theme} Q{seq}: opsi harus 5"
    assert answer in "ABCDE" and len(answer) == 1
    cat = theme.split("-")[0]
    _CURATED.append({
        "id": f"{theme}-Q{seq:03d}",
        "category": cat,
        "theme_code": theme,
        "type": "tkp" if cat == "TKP" else "multiple_choice",
        "stem": stem,
        "options": dict(zip("ABCDE", options)),
        "answer": answer,
        "explanation": explanation,
        "source": {"tag": "Flipflop 2026", "exam": "SKD", "year": 2026, "raw": "Flipflop 2026"},
        "confidence": 1.0,
    })


def _tkp(theme: str, seq: int, stem: str, options: list[str], answer: str, explanation: str) -> None:
    _q(theme, seq, stem, options, answer, explanation)


# ── TWK-04 - NKRI & Bhinneka Tunggal Ika ────────────────────────────────────
_q("TWK-04", 901,
   "Semboyan Bhinneka Tunggal Ika memiliki makna penting bagi bangsa Indonesia yang majemuk. Makna semboyan tersebut adalah...",
   ["Bersatu dalam satu golongan mayoritas",
    "Berbeda-beda tetapi tetap satu",
    "Bebas melakukan apa pun demi persatuan",
    "Menyeragamkan seluruh budaya daerah",
    "Mengutamakan kepentingan daerah masing-masing"],
   "B",
   "Jawaban yang tepat adalah B. Bhinneka Tunggal Ika berarti 'berbeda-beda tetapi tetap satu' - keberagaman suku, agama, ras, dan budaya tetap terikat dalam persatuan Indonesia. Opsi lain keliru karena menyeragamkan atau mengutamakan golongan/daerah.")

_q("TWK-04", 902,
   "Semboyan Bhinneka Tunggal Ika diambil dari kitab Sutasoma yang ditulis oleh...",
   ["Mpu Prapanca", "Mpu Tantular", "Mpu Sedah", "Mpu Panuluh", "Empu Kanwa"],
   "B",
   "Jawaban yang tepat adalah B. Kitab Sutasoma dikarang oleh Mpu Tantular pada masa Majapahit. Mpu Prapanca menulis Negarakertagama, sedangkan Mpu Sedah dan Mpu Panuluh menyusun Bharatayuddha.")

_q("TWK-04", 903,
   "Deklarasi Djuanda 13 Desember 1957 memiliki arti penting bagi keutuhan NKRI karena...",
   ["Menetapkan batas darat Indonesia dengan negara tetangga",
    "Menyatakan laut antarpulau sebagai bagian wilayah yang menyatukan bangsa",
    "Membentuk provinsi baru di wilayah perbatasan",
    "Mengakhiri konflik perbatasan di laut Natuna",
    "Menetapkan ibu kota negara di Jakarta"],
   "B",
   "Jawaban yang tepat adalah B. Deklarasi Djuanda menyatakan bahwa laut di antara pulau-pulau Indonesia merupakan bagian dari wilayah Indonesia, sehingga laut berfungsi sebagai pemersatu bangsa. Prinsip ini kemudian diakui dunia melalui UNCLOS 1982.")

_q("TWK-04", 904,
   "Wawasan Nusantara merupakan cara pandang bangsa Indonesia terhadap diri dan lingkungannya. Salah satu ciri utama Wawasan Nusantara adalah...",
   ["Mengutamakan kepentingan kelompok tertentu",
    "Menganggap wilayah darat dan laut sebagai satu kesatuan yang utuh",
    "Memisahkan pengelolaan pulau-pulau besar dan kecil",
    "Membatasi kerja sama antardaerah",
    "Berorientasi hanya pada pertahanan militer"],
   "B",
   "Jawaban yang tepat adalah B. Wawasan Nusantara memandang darat, laut, dan udara sebagai satu kesatuan wilayah (unity of territory) serta bangsa sebagai satu kesatuan sosial-budaya. Opsi lain bertentangan dengan semangat persatuan.")

_q("TWK-04", 905,
   "Di lingkungan tempat tinggal Anda terdapat warga dengan latar belakang agama dan suku yang beragam. Sikap yang paling mencerminkan Bhinneka Tunggal Ika adalah...",
   ["Bergaul hanya dengan warga yang berasal dari suku yang sama",
    "Menghormati perbedaan dan tidak memaksakan keyakinan kepada orang lain",
    "Menghindari kegiatan yang melibatkan warga berbeda latar belakang",
    "Mendukung kelompok yang memiliki pandangan paling dekat dengan Anda",
    "Membiarkan perbedaan berkembang menjadi perselisihan"],
   "B",
   "Jawaban yang tepat adalah B. Sikap menghormati perbedaan dan tidak memaksakan keyakinan mencerminkan semangat Bhinneka Tunggal Ika. Pilihan lain justru memicu primordialisme atau mempertajam perpecahan.")

_q("TWK-04", 906,
   "Paham yang menganggap suku bangsa sendiri paling unggul dan merendahkan suku bangsa lain disebut...",
   ["Etnosentrisme", "Nasionalisme", "Patriotisme", "Pluralisme", "Integrasi nasional"],
   "A",
   "Jawaban yang tepat adalah A. Etnosentrisme adalah sikap menilai budaya lain dengan ukuran budaya sendiri serta menganggap sukunya paling unggul. Sikap ini dapat menghambat persatuan NKRI. Nasionalisme dan patriotisme justru memperkuat persatuan.")

_q("TWK-04", 907,
   "Ancaman disintegrasi bangsa dapat muncul apabila masyarakat bersikap primordial. Sikap yang tepat untuk mencegah ancaman tersebut adalah...",
   ["Mendahulukan kepentingan daerah di atas kepentingan nasional",
    "Menjaga persatuan dengan mengedepankan dialog dan kepentingan bersama",
    "Menutup diri dari budaya luar sepenuhnya",
    "Mendukung setiap tuntutan pemisahan diri dari daerah tertentu",
    "Memaksakan budaya mayoritas kepada seluruh masyarakat"],
   "B",
   "Jawaban yang tepat adalah B. Mengedepankan dialog dan kepentingan bersama menjaga persatuan tanpa menindas keberagaman. Pilihan lain justru mempertajam primordialisme atau melanggar keutuhan NKRI.")

_q("TWK-04", 908,
   "Pancasila sebagai ideologi terbuka mengandung tiga tingkatan nilai, yaitu...",
   ["Nilai dasar, nilai instrumental, dan nilai praksis",
    "Nilai material, nilai formal, dan nilai spiritual",
    "Nilai agama, nilai hukum, dan nilai adat",
    "Nilai individu, nilai kelompok, dan nilai negara",
    "Nilai historis, nilai sosiologis, dan nilai politik"],
   "A",
   "Jawaban yang tepat adalah A. Pancasila sebagai ideologi terbuka memiliki nilai dasar (sila-sila Pancasila), nilai instrumental (kebijakan/konstitusi), dan nilai praksis (pengamalan nyata sehari-hari).")

# ── TIU-03 - Penalaran Induktif ─────────────────────────────────────────────
_q("TIU-03", 901,
   "Lima siswa yang aktif bertanya di kelas mendapat nilai tinggi pada ujian terakhir. Simpulan induktif yang paling tepat adalah...",
   ["Siswa yang aktif bertanya pasti selalu mendapat nilai tertinggi.",
    "Siswa yang aktif bertanya cenderung berpeluang mendapat nilai tinggi, tetapi belum tentu selalu demikian.",
    "Semua siswa yang mendapat nilai tinggi pasti aktif bertanya.",
    "Siswa yang tidak aktif bertanya pasti mendapat nilai rendah.",
    "Aktivitas bertanya tidak ada hubungannya dengan hasil ujian."],
   "B",
   "Jawaban yang tepat adalah B. Penalaran induktif menarik generalisasi probabilistik dari sejumlah pengamatan, bukan kepastian mutlak. Opsi lain melompati bukti atau menyimpulkan hubungan yang tidak diuji.")

_q("TIU-03", 902,
   "Dalam empat Jumat terakhir, harga cabai di pasar selalu naik menjelang akhir pekan. Perkiraan paling berpeluang untuk Jumat berikutnya adalah...",
   ["Harga cabai pasti naik dua kali lipat.",
    "Harga cabai pasti turun karena sudah terlalu tinggi.",
    "Harga cabai cenderung naik menjelang akhir pekan, meskipun tidak menjamin pasti terjadi.",
    "Harga cabai tidak akan berubah selamanya.",
    "Harga cabai hanya dapat diprediksi dari data satu hari."],
   "C",
   "Jawaban yang tepat adalah C. Pola berulang mendukung kecenderungan, tetapi induksi tidak memberikan kepastian mutlak. Opsi A, B, D, dan E melampaui bukti yang tersedia.")

_q("TIU-03", 903,
   "Data penjualan es krim di sebuah warung menunjukkan kenaikan setiap kali suhu udara tinggi. Generalisasi yang paling tepat berdasarkan data tersebut adalah...",
   ["Suhu tinggi pasti menyebabkan semua orang membeli es krim.",
    "Es krim selalu habis terjual pada setiap hari panas.",
    "Penjualan es krim meningkat hanya karena harga es krim turun.",
    "Suhu udara tinggi cenderung berkaitan dengan meningkatnya penjualan es krim.",
    "Suhu udara tidak memiliki hubungan apa pun dengan penjualan es krim."],
   "D",
   "Jawaban yang tepat adalah D. Pengamatan berulang menunjukkan kecenderungan hubungan positif, tanpa klaim sebab-akibat yang mutlak. Opsi A, B, C, dan E terlalu pasti atau bertentangan dengan data.")

_q("TIU-03", 904,
   "Tiga pengiriman terakhir melalui ekspedisi A tiba tepat waktu. Simpulan induktif yang paling masuk akal adalah...",
   ["Semua pengiriman ekspedisi A pasti selalu tepat waktu.",
    "Ekspedisi A cenderung tepat waktu, tetapi belum tentu selalu demikian.",
    "Ekspedisi A tidak pernah terlambat sepanjang masa.",
    "Ekspedisi lain pasti lebih lambat daripada ekspedisi A.",
    "Pengiriman berikutnya dijamin tiba lebih cepat."],
   "B",
   "Jawaban yang tepat adalah B. Penalaran induktif menarik simpulan umum yang bersifat kemungkinan (probabilistik) berdasarkan sejumlah pengamatan, bukan kepastian mutlak. Opsi A, C, D, dan E melompati bukti atau terlalu pasti.")

_q("TIU-03", 905,
   "Data kunjungan perpustakaan selama empat bulan berturut-turut menunjukkan kenaikan: 120, 132, 145, dan 160 pengunjung. Perkiraan paling berpeluang untuk bulan berikutnya adalah...",
   ["Jumlah pengunjung pasti lebih dari 200 orang.",
    "Jumlah pengunjung cenderung tetap naik, sekitar 170 sampai 180 orang.",
    "Jumlah pengunjung pasti turun di bawah 100 orang.",
    "Jumlah pengunjung akan sama persis dengan bulan keempat.",
    "Data tersebut tidak dapat digunakan untuk perkiraan apa pun."],
   "B",
   "Jawaban yang tepat adalah B. Tren naik yang konsisten mendukung perkiraan kenaikan lanjutan secara probabilistik, bukan angka pasti. Opsi lain terlalu ekstrem atau menolak pola yang jelas.")

_q("TIU-03", 906,
   "Sejumlah desa yang memiliki irigasi baik melaporkan hasil panen lebih tinggi dibandingkan desa tanpa irigasi. Simpulan induktif yang paling hati-hati adalah...",
   ["Irigasi baik cenderung berkaitan dengan hasil panen yang lebih tinggi.",
    "Irigasi baik pasti menjadi satu-satunya penyebab panen tinggi.",
    "Semua desa tanpa irigasi pasti gagal panen.",
    "Hasil panen sama sekali tidak dipengaruhi oleh air.",
    "Setiap desa wajib membangun irigasi agar panen naik dua kali lipat."],
   "A",
   "Jawaban yang tepat adalah A. Data mendukung kecenderungan hubungan, tetapi belum membuktikan sebab-akibat tunggal. Opsi B dan C terlalu pasti, sedangkan D dan E bertentangan dengan data.")

_q("TIU-03", 907,
   "Dari 100 transaksi terakhir di sebuah layanan pengiriman, 92 transaksi selesai tepat waktu. Berdasarkan pola tersebut, perkiraan paling berpeluang untuk transaksi berikutnya adalah...",
   ["Transaksi berikutnya pasti tepat waktu.",
    "Transaksi berikutnya lebih berpeluang tepat waktu daripada terlambat.",
    "Transaksi berikutnya pasti terlambat.",
    "Waktu pengiriman tidak dapat diperkirakan sama sekali.",
    "Data transaksi sebelumnya tidak relevan dengan perkiraan."],
   "B",
   "Jawaban yang tepat adalah B. Frekuensi 92 dari 100 menunjukkan kecenderungan kuat tepat waktu, tetapi tetap merupakan perkiraan probabilistik. Opsi A dan C terlalu pasti, sedangkan D dan E mengabaikan bukti.")

_q("TIU-03", 908,
   "Setiap kali hujan deras turun, jalan di depan sekolah tergenang. Hari ini hujan deras turun sejak pagi. Kesimpulan induktif yang paling wajar adalah...",
   ["Jalan di depan sekolah berpeluang besar tergenang.",
    "Semua jalan di kota pasti tergenang.",
    "Hujan deras pasti berhenti pada siang hari.",
    "Jalan di depan sekolah pasti kering.",
    "Tidak ada hubungan antara hujan dan genangan."],
   "A",
   "Jawaban yang tepat adalah A. Pola pengalaman sebelumnya menghasilkan perkiraan probabilistik yang wajar. Opsi B dan C terlalu pasti, D bertentangan dengan pola, dan E mengabaikan bukti.")

# ── TIU-04 - Penalaran Induktif Lanjutan (Sebab-Akibat & Bukti) ─────────────
_q("TIU-04", 901,
   "Sebuah artikel menyimpulkan bahwa minum kopi membuat orang lebih produktif karena karyawan yang minum kopi memiliki skor produktivitas lebih tinggi. Kelemahan penalaran tersebut adalah...",
   ["Menganggap korelasi sebagai sebab-akibat tanpa mengendalikan faktor lain.",
    "Menggunakan terlalu banyak data statistik.",
    "Menolak semua kesimpulan ilmiah.",
    "Melibatkan terlalu banyak responden.",
    "Tidak menyebutkan merek kopi yang diminum."],
   "A",
   "Jawaban yang tepat adalah A. Korelasi antara minum kopi dan produktivitas belum membuktikan sebab-akibat karena bisa dipengaruhi faktor lain. Opsi B sampai E bukan kelemahan penalaran yang relevan.")

_q("TIU-04", 902,
   "Untuk menguji generalisasi bahwa siswa yang membaca 30 menit sehari selalu unggul pada semua ujian, temuan yang paling melemahkan generalisasi tersebut adalah...",
   ["Semua siswa yang unggul rajin membaca.",
    "Guru menyetujui program membaca.",
    "Data berasal dari satu kelas.",
    "Ada siswa yang rutin membaca 30 menit sehari tetapi mendapat nilai rendah pada salah satu ujian.",
    "Banyak siswa yang tidak membaca tetap mendapat nilai cukup."],
   "D",
   "Jawaban yang tepat adalah D. Klaim semua selalu unggul langsung dipatahkan oleh satu contoh penyangkal yang relevan. Opsi A mendukung, B tidak relevan, C membatasi bukti, dan E tidak menguji klaim utama.")

_q("TIU-04", 903,
   "Data kecelakaan di sebuah persimpangan menurun setelah lampu lalu lintas dipasang. Namun, pada bulan yang sama jumlah kendaraan yang melintas juga turun drastis karena jalan alternatif dibuka. Simpulan paling hati-hati adalah...",
   ["Lampu lalu lintas pasti satu-satunya penyebab penurunan kecelakaan.",
    "Penurunan kecelakaan dapat dipengaruhi oleh lampu lalu lintas dan/atau berkurangnya kendaraan.",
    "Lampu lalu lintas tidak berpengaruh sama sekali.",
    "Jalan alternatif pasti menyebabkan kecelakaan baru.",
    "Data kecelakaan tidak dapat digunakan sama sekali."],
   "B",
   "Jawaban yang tepat adalah B. Ada dua perubahan yang terjadi bersamaan, sehingga kesimpulan harus mempertimbangkan kemungkinan keduanya. Opsi A, C, dan D terlalu pasti, sedangkan E menolak data secara berlebihan.")

_q("TIU-04", 904,
   "Seorang peneliti menyimpulkan tren penjualan produk naik setiap bulan berdasarkan data lima bulan pertama. Kesimpulan tersebut akan lebih kuat apabila...",
   ["Peneliti hanya memakai data satu bulan yang paling tinggi.",
    "Peneliti menghapus bulan yang tidak sesuai prediksi.",
    "Peneliti memeriksa data yang lebih panjang, mempertimbangkan musim, dan menguji faktanya.",
    "Peneliti mengabaikan faktor harga dan promosi.",
    "Peneliti menyimpulkan tanpa perlu menambah data."],
   "C",
   "Jawaban yang tepat adalah C. Generalisasi yang baik didukung data lebih banyak dan beragam serta mempertimbangkan faktor yang mungkin memengaruhi tren. Opsi lain justru melemahkan bukti.")

_q("TIU-04", 905,
   "Pernyataan 'Dari 10 produk yang diuji, 9 tahan air, jadi seluruh produk di pasaran tahan air' merupakan generalisasi yang terlalu luas karena...",
   ["Jumlah produk yang diuji terlalu banyak.",
    "Semua produk pasti rusak.",
    "Kesimpulannya terlalu hati-hati.",
    "Sampel uji kecil dan belum mewakili seluruh produk di pasaran.",
    "Data yang digunakan tidak memuat angka."],
   "D",
   "Jawaban yang tepat adalah D. Sepuluh produk belum tentu mewakili seluruh produk di pasaran sehingga generalisasinya terlalu luas. Opsi lain tidak menjelaskan kelemahan tersebut.")

_q("TIU-04", 906,
   "Dua kota memiliki jumlah taman yang berkorelasi positif dengan tingkat kebahagiaan penduduk. Penjelasan induktif yang paling masuk akal adalah...",
   ["Taman pasti langsung membuat semua orang bahagia tanpa faktor lain.",
    "Jumlah taman dapat berkaitan dengan kebahagiaan, tetapi perlu bukti tambahan untuk memastikan sebab-akibat.",
    "Tingkat kebahagiaan pasti menyebabkan pemerintah membangun taman.",
    "Kota tanpa taman pasti memiliki penduduk yang tidak bahagia.",
    "Korelasi membuktikan kedua kota identik."],
   "B",
   "Jawaban yang tepat adalah B. Korelasi menunjukkan kemungkinan hubungan, tetapi sebab-akibat masih memerlukan pengujian tambahan. Opsi lain terlalu pasti atau menyamakan korelasi dengan kesamaan.")

_q("TIU-04", 907,
   "Jika sebuah simpulan induktif dibuat dari satu pengamatan saja, cara paling tepat untuk memperkuatnya adalah...",
   ["Mengulang kesimpulan lebih keras.",
    "Memilih pengamatan yang hanya mendukung simpulan.",
    "Mengubah simpulan menjadi pernyataan mutlak.",
    "Menambah pengamatan yang beragam dan relevan serta memeriksa konsistensinya.",
    "Menghindari data yang berbeda dengan simpulan."],
   "D",
   "Jawaban yang tepat adalah D. Generalisasi induktif semakin kuat bila didukung banyak pengamatan yang beragam, relevan, dan konsisten. Opsi lain adalah bias konfirmasi atau klaim berlebihan.")

_q("TIU-04", 908,
   "Data panen empat desa selama tiga tahun menunjukkan desa dengan pupuk kompos melaporkan panen naik, sedangkan desa tanpa kompos cenderung tetap. Namun, desa dengan kompos juga mendapat irigasi tambahan. Kesimpulan paling wajar adalah...",
   ["Pupuk kompos terbukti satu-satunya penyebab kenaikan panen.",
    "Irigasi tidak mungkin berpengaruh terhadap panen.",
    "Kenaikan panen dapat berkaitan dengan kompos dan/atau irigasi sehingga perlu pengujian terpisah.",
    "Semua desa tanpa kompos pasti gagal panen.",
    "Hasil panen tidak berhubungan dengan pertanian."],
   "C",
   "Jawaban yang tepat adalah C. Dua faktor berubah bersamaan sehingga keduanya perlu diuji secara terpisah. Opsi A, B, dan D membuat klaim terlalu pasti tanpa bukti yang memadai.")

# ── TIU-02 - Perbandingan Kuantitatif (X & Y) ──────────────────────────────
_q("TIU-02", 901,
   "Diketahui P = 3/4 × 160 dan Q = 5/8 × 192. Manakah hubungan yang benar antara P dan Q?",
   ["P > Q", "P < Q", "P = Q", "2P < Q", "Hubungan P dan Q tidak dapat ditentukan"],
   "C",
   "Jawaban yang tepat adalah C. P = 3/4 × 160 = 120 dan Q = 5/8 × 192 = 120, sehingga P = Q.")

_q("TIU-02", 902,
   "Diketahui x = 3 dan y = 2. Jika P = 2x + y dan Q = x + 3y, manakah hubungan yang benar?",
   ["P > Q", "P < Q", "P = Q", "P = 2Q", "Hubungan P dan Q tidak dapat ditentukan"],
   "B",
   "Jawaban yang tepat adalah B. P = 2(3) + 2 = 8 dan Q = 3 + 3(2) = 9, sehingga P < Q.")

_q("TIU-02", 903,
   "Sebuah toko memberi diskon 20% lalu diskon tambahan 10% dari harga setelah diskon pertama. P adalah harga akhir barang berharga Rp100.000, sedangkan Q adalah Rp70.000. Manakah hubungan yang benar?",
   ["P > Q", "P < Q", "P = Q", "P = 2Q", "Hubungan P dan Q tidak dapat ditentukan"],
   "A",
   "Jawaban yang tepat adalah A. Diskon berurutan: P = 100.000 × (1 − 20%) × (1 − 10%) = 72.000, sehingga P > Q.")

_q("TIU-02", 904,
   "Diketahui P = (1/2 + 1/3) ÷ 5/6 dan Q = 3/4 × 2/3. Manakah hubungan yang benar antara P dan Q?",
   ["P > Q", "P < Q", "P = Q", "P = 2Q", "Hubungan P dan Q tidak dapat ditentukan"],
   "A",
   "Jawaban yang tepat adalah A. P = (5/6) ÷ (5/6) = 1, sedangkan Q = 3/4 × 2/3 = 1/2, sehingga P > Q.")

_q("TIU-02", 905,
   "Diketahui P = 2/3 × 180 dan Q = 2/3 × 90. Manakah hubungan yang benar antara P dan Q?",
   ["P > Q", "P < Q", "P = Q", "P = 2Q", "Hubungan P dan Q tidak dapat ditentukan"],
   "D",
   "Jawaban yang tepat adalah D. P = 120 dan Q = 60, sehingga P = 2Q.")

_q("TIU-02", 906,
   "Diketahui x > 0 dan y > 0. Jika P = (2/3)x dan Q = (3/4)y, manakah hubungan yang benar antara P dan Q?",
   ["P > Q", "P < Q", "P = Q", "P = 2Q", "Hubungan P dan Q tidak dapat ditentukan"],
   "E",
   "Jawaban yang tepat adalah E. Nilai x dan y tidak diketahui secara pasti, sehingga hubungan P dan Q bergantung pada nilai keduanya.")

# ── TIU-11 - Soal Cerita (Tabel & Data) ────────────────────────────────────
_q("TIU-11", 901,
   "Tabel penjualan tiket empat hari: Senin 45, Selasa 50, Rabu 38, Kamis 57. Rata-rata penjualan tiket per hari adalah...",
   ["45,5", "46,5", "47,5", "48,5", "50"],
   "C",
   "Jawaban yang tepat adalah C. Total = 45 + 50 + 38 + 57 = 190, sehingga rata-rata = 190 ÷ 4 = 47,5.")

_q("TIU-11", 902,
   "Tarif parkir mobil Rp5.000 untuk jam pertama dan Rp2.000 untuk setiap jam berikutnya. Seorang pengunjung memarkir mobil selama 3 jam. Total tarif yang harus dibayar adalah...",
   ["Rp7.000", "Rp8.000", "Rp10.000", "Rp9.000", "Rp11.000"],
   "D",
   "Jawaban yang tepat adalah D. Jam pertama Rp5.000 ditambah 2 jam berikutnya 2 × Rp2.000 = Rp4.000, sehingga totalnya Rp9.000.")

_q("TIU-11", 903,
   "Data banyak buku yang dibaca lima siswa: Andi 4, Bela 6, Citra 5, Dodi 8, Eka 7. Jika siswa dengan bacaan terbanyak dikeluarkan dari data, rata-rata buku yang dibaca siswa tersisa adalah...",
   ["5,25", "5,5", "5,75", "6,0", "6,25"],
   "B",
   "Jawaban yang tepat adalah B. Total awal = 4 + 6 + 5 + 8 + 7 = 30. Dodi (8) dikeluarkan sehingga tersisa 22 untuk 4 siswa: 22 ÷ 4 = 5,5.")

# ── TIU-01 - Berhitung ─────────────────────────────────────────────────────
_q("TIU-01", 901,
   "Hasil dari 3/4 + 2/5 adalah...",
   ["5/9", "1 3/20", "1 1/4", "23/10", "1 7/20"],
   "B",
   "Jawaban yang tepat adalah B. Samakan penyebut menjadi 20: 3/4 = 15/20 dan 2/5 = 8/20, sehingga jumlahnya 23/20 = 1 3/20.")

_q("TIU-01", 902,
   "Hasil dari 0,75 × 2/3 adalah...",
   ["0,25", "0,4", "0,5", "0,6", "0,75"],
   "C",
   "Jawaban yang tepat adalah C. 0,75 = 3/4, sehingga 3/4 × 2/3 = 6/12 = 1/2 = 0,5.")

_q("TIU-01", 903,
   "25% dari 480 adalah...",
   ["96", "110", "120", "125", "144"],
   "C",
   "Jawaban yang tepat adalah C. 25% = 1/4, sehingga 1/4 × 480 = 120.")

_q("TIU-01", 904,
   "Hasil dari 4,5 ÷ 0,15 adalah...",
   ["0,3", "3", "30", "300", "675"],
   "C",
   "Jawaban yang tepat adalah C. 4,5 ÷ 0,15 = 450 ÷ 15 = 30 (kalikan pembilang dan penyebut dengan 100).")

_q("TIU-01", 905,
   "Urutan pecahan berikut dari yang terbesar ke terkecil adalah...",
   ["2/3 ; 70% ; 0,65 ; 5/8", "70% ; 2/3 ; 0,65 ; 5/8", "70% ; 0,65 ; 2/3 ; 5/8", "2/3 ; 0,65 ; 70% ; 5/8", "5/8 ; 0,65 ; 2/3 ; 70%"],
   "B",
   "Jawaban yang tepat adalah B. Ubah ke desimal: 70% = 0,70; 2/3 ≈ 0,667; 0,65 = 0,65; 5/8 = 0,625. Urutan terbesar ke terkecil: 70%; 2/3; 0,65; 5/8.")

_q("TIU-01", 906,
   "Hasil dari (1/2 + 1/3) ÷ 5/6 adalah...",
   ["1/6", "5/6", "1", "6/5", "2"],
   "C",
   "Jawaban yang tepat adalah C. 1/2 + 1/3 = 5/6, sehingga (5/6) ÷ (5/6) = 1.")

# ── TIU-06 - Deret Angka ───────────────────────────────────────────────────
_q("TIU-06", 901,
   "Lanjutan deret 3, 6, 12, 24, ... adalah...",
   ["30", "36", "42", "48", "60"],
   "D",
   "Jawaban yang tepat adalah D. Setiap suku dikalikan 2 dari suku sebelumnya: 24 × 2 = 48.")

_q("TIU-06", 902,
   "Lanjutan deret 2, 5, 10, 17, 26, ... adalah...",
   ["35", "36", "37", "38", "40"],
   "C",
   "Jawaban yang tepat adalah C. Polanya n² + 1: 1²+1=2, 2²+1=5, 3²+1=10, 4²+1=17, 5²+1=26, maka 6²+1=37. Selisih antarsuku juga bertambah 2: +3, +5, +7, +9, +11.")

_q("TIU-06", 903,
   "Lanjutan deret 100, 92, 84, 76, ... adalah...",
   ["66", "68", "70", "72", "74"],
   "B",
   "Jawaban yang tepat adalah B. Setiap suku berkurang 8: 76 − 8 = 68.")

_q("TIU-06", 904,
   "Lanjutan deret 1, 1, 2, 3, 5, 8, ... adalah...",
   ["11", "12", "13", "14", "15"],
   "C",
   "Jawaban yang tepat adalah C. Deret Fibonacci: setiap suku adalah jumlah dua suku sebelumnya, sehingga 5 + 8 = 13.")

_q("TIU-06", 905,
   "Lanjutan deret 5, 7, 11, 17, 25, ... adalah...",
   ["31", "33", "35", "37", "39"],
   "C",
   "Jawaban yang tepat adalah C. Selisih antarsuku membentuk barisan 2, 4, 6, 8, lalu 10, sehingga 25 + 10 = 35.")

_q("TIU-06", 906,
   "Lanjutan deret 81, 27, 9, 3, ... adalah...",
   ["0", "1/3", "1", "2", "3"],
   "C",
   "Jawaban yang tepat adalah C. Setiap suku dibagi 3: 3 : 3 = 1.")

# ── TIU-05 - Silogisme ──────────────────────────────────────────────────────
_q("TIU-05", 901,
   "Semua ASN wajib menjaga netralitas politik. Sebagian peserta pelatihan adalah ASN. Simpulan yang tepat adalah...",
   ["Semua peserta pelatihan wajib menjaga netralitas politik.",
    "Sebagian peserta pelatihan wajib menjaga netralitas politik.",
    "Sebagian ASN bukan peserta pelatihan.",
    "Tidak ada peserta pelatihan yang wajib menjaga netralitas politik.",
    "Semua yang wajib menjaga netralitas politik adalah peserta pelatihan."],
   "B",
   "Jawaban yang tepat adalah B. Premis khusus (sebagian peserta adalah ASN) yang dipasangkan dengan premis umum menghasilkan simpulan khusus: sebagian peserta pelatihan wajib menjaga netralitas politik.")

_q("TIU-05", 902,
   "Jika hujan turun, upacara dipindahkan ke aula. Hari ini upacara tidak dipindahkan ke aula. Simpulan yang sah adalah...",
   ["Hujan turun.",
    "Upacara tetap di lapangan meskipun hujan.",
    "Hujan tidak turun.",
    "Aula tidak dapat digunakan.",
    "Tidak dapat disimpulkan."],
   "C",
   "Jawaban yang tepat adalah C. Ini modus tollens: jika P maka Q, dan Q tidak terjadi, maka P tidak terjadi. Jadi hujan tidak turun.")

_q("TIU-05", 903,
   "Semua pegawai yang bertugas di loket mengikuti pelatihan komunikasi. Rina tidak mengikuti pelatihan komunikasi. Simpulan yang tepat adalah...",
   ["Rina bertugas di loket.",
    "Rina mengikuti pelatihan komunikasi.",
    "Semua yang mengikuti pelatihan bertugas di loket.",
    "Rina tidak bertugas di loket.",
    "Tidak dapat disimpulkan."],
   "D",
   "Jawaban yang tepat adalah D. Modus tollens: jika bertugas di loket maka mengikuti pelatihan. Rina tidak mengikuti pelatihan, sehingga ia tidak bertugas di loket.")

_q("TIU-05", 904,
   "Sebagian mahasiswa mengikuti lomba karya tulis. Semua peserta lomba karya tulis mendapat pembimbing. Simpulan yang tepat adalah...",
   ["Semua mahasiswa mendapat pembimbing.",
    "Sebagian mahasiswa mendapat pembimbing.",
    "Tidak ada mahasiswa yang mendapat pembimbing.",
    "Semua pembimbing adalah mahasiswa.",
    "Sebagian peserta lomba bukan mahasiswa."],
   "B",
   "Jawaban yang tepat adalah B. Bagian mahasiswa yang mengikuti lomba termasuk peserta yang mendapat pembimbing. Karena hanya sebagian mahasiswa yang mengikuti lomba, simpulannya juga sebagian.")

_q("TIU-05", 905,
   "Tidak ada siswa kelas A yang terlambat hari ini. Budi terlambat hari ini. Simpulan yang tepat adalah...",
   ["Budi siswa kelas A yang terlambat.",
    "Semua siswa yang terlambat berasal dari kelas A.",
    "Budi bukan siswa kelas A.",
    "Tidak ada siswa kelas A yang hadir.",
    "Budi mungkin siswa kelas A."],
   "C",
   "Jawaban yang tepat adalah C. Karena tidak ada siswa kelas A yang terlambat, siapa pun yang terlambat hari ini pasti bukan siswa kelas A. Jadi Budi bukan siswa kelas A.")

_q("TIU-05", 906,
   "Semua relawan posko mengenakan rompi. Sebagian anggota Karang Taruna adalah relawan posko. Simpulan yang tepat adalah...",
   ["Semua anggota Karang Taruna mengenakan rompi.",
    "Sebagian anggota Karang Taruna mengenakan rompi.",
    "Tidak ada anggota Karang Taruna yang mengenakan rompi.",
    "Semua yang mengenakan rompi adalah anggota Karang Taruna.",
    "Anggota Karang Taruna tidak mungkin menjadi relawan."],
   "B",
   "Jawaban yang tepat adalah B. Anggota Karang Taruna yang menjadi relawan posko pasti mengenakan rompi. Karena hanya sebagian anggota yang menjadi relawan, simpulan yang sah juga bersifat sebagian.")

# ── TIU-07 - Perbandingan Kuantitatif Senilai & Tak Senilai ────────────────
_q("TIU-07", 901,
   "Empat pekerja dapat menyelesaikan pemasangan paving dalam 12 hari. Jika kemampuan setiap pekerja sama, waktu yang dibutuhkan 6 pekerja adalah...",
   ["6 hari", "8 hari", "10 hari", "12 hari", "18 hari"],
   "B",
   "Jawaban yang tepat adalah B. Pekerja dan waktu berbanding berbalik nilai: 4 × 12 = 6 × t, sehingga t = 48/6 = 8 hari.")

_q("TIU-07", 902,
   "Harga 3 kg mangga adalah Rp45.000. Jika harga per kilogram tetap, harga 5 kg mangga adalah...",
   ["Rp60.000", "Rp70.000", "Rp75.000", "Rp80.000", "Rp90.000"],
   "C",
   "Jawaban yang tepat adalah C. Harga 1 kg = Rp45.000 ÷ 3 = Rp15.000. Harga 5 kg = 5 × Rp15.000 = Rp75.000.")

_q("TIU-07", 903,
   "Sebuah kendaraan menempuh 180 km dalam 3 jam dengan kecepatan tetap. Jarak yang ditempuh dalam 6 jam adalah...",
   ["240 km", "300 km", "320 km", "360 km", "420 km"],
   "D",
   "Jawaban yang tepat adalah D. Kecepatan tetap berarti jarak dan waktu berbanding senilai. Dalam 6 jam (dua kali 3 jam), jaraknya 2 × 180 = 360 km.")

_q("TIU-07", 904,
   "Dua mesin fotokopi menyelesaikan 600 lembar dalam 5 menit. Dengan kecepatan yang sama, waktu yang dibutuhkan 3 mesin untuk 600 lembar adalah...",
   ["3 1/3 menit", "4 menit", "4 1/2 menit", "5 menit", "7 1/2 menit"],
   "A",
   "Jawaban yang tepat adalah A. Dua mesin berkecepatan total 600/5 = 120 lembar per menit, sehingga satu mesin 60 lembar per menit. Tiga mesin berkecepatan 180 lembar per menit dan membutuhkan 600/180 = 10/3 = 3 1/3 menit.")

_q("TIU-07", 905,
   "Resep untuk 4 porsi membutuhkan 2/3 kg beras. Jika resep diperbesar untuk 6 porsi, beras yang dibutuhkan adalah...",
   ["3/4 kg", "1 kg", "1 1/3 kg", "1 1/2 kg", "2 kg"],
   "B",
   "Jawaban yang tepat adalah B. Kebutuhan beras berbanding senilai dengan jumlah porsi: (6/4) × 2/3 = 3/2 × 2/3 = 1 kg.")

_q("TIU-07", 906,
   "Sebuah proyek direncanakan selesai dalam 20 hari oleh 15 pekerja. Setelah bekerja 5 hari, 5 pekerja berhenti. Jika kemampuan pekerja sama, proyek selesai dalam total...",
   ["25 hari", "27 1/2 hari", "30 hari", "32 1/2 hari", "35 hari"],
   "B",
   "Jawaban yang tepat adalah B. Beban kerja = 15 × 20 = 300 hari-orang. Lima hari pertama selesai 15 × 5 = 75 hari-orang, sisa 225 dikerjakan 10 pekerja selama 22,5 hari. Total 5 + 22,5 = 27 1/2 hari.")

# ── TIU-10 - Penalaran Analitis ─────────────────────────────────────────────
_q("TIU-10", 901,
   "Lima orang duduk berderet. A di ujung kiri, E di ujung kanan, C di tengah, dan B di antara A dan C. Posisi D dari kiri adalah...",
   ["Nomor 1", "Nomor 2", "Nomor 4", "Nomor 5", "Tidak dapat ditentukan"],
   "C",
   "Jawaban yang tepat adalah C. Urutan dari kiri adalah A-B-C-D-E. Jadi D berada di posisi nomor 4 dari kiri.")

_q("TIU-10", 902,
   "Lima siswa presentasi berurutan. D tampil sebelum A, A sebelum B, B sebelum C, dan E tampil tepat setelah B. Siswa yang tampil ketiga adalah...",
   ["A", "B", "D", "E", "C"],
   "B",
   "Jawaban yang tepat adalah B. Urutan yang memenuhi semua syarat adalah D-A-B-E-C. Siswa pada urutan ketiga adalah B.")

_q("TIU-10", 903,
   "Rani lebih tinggi dari Sari. Tono lebih pendek dari Sari. Wawan lebih tinggi dari Rani. Siswa yang paling pendek adalah...",
   ["Rani", "Sari", "Tono", "Wawan", "Tidak dapat ditentukan"],
   "C",
   "Jawaban yang tepat adalah C. Urutan tinggi dari tertinggi adalah Wawan, Rani, Sari, Tono. Jadi yang paling pendek adalah Tono.")

_q("TIU-10", 904,
   "Toko A buka Senin sampai Rabu. Toko B buka Rabu sampai Jumat. Toko C buka Selasa sampai Kamis. Pada hari apa hanya Toko A dan Toko C yang buka?",
   ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"],
   "B",
   "Jawaban yang tepat adalah B. Pada hari Selasa Toko A dan C buka, sedangkan Toko B tutup. Pada Rabu ketiganya buka; Senin hanya A; Kamis B dan C; Jumat hanya B.")

_q("TIU-10", 905,
   "Empat rumah berjajar dengan warna merah, biru, hijau, dan kuning. Rumah hijau paling kanan. Rumah merah tepat di sebelah kiri rumah biru. Rumah kuning tepat di sebelah kiri rumah merah. Rumah berwarna merah berada di urutan ke...",
   ["Pertama", "Kedua", "Ketiga", "Keempat", "Tidak dapat ditentukan"],
   "B",
   "Jawaban yang tepat adalah B. Susunan dari kiri ke kanan adalah kuning, merah, biru, hijau. Rumah merah berada di urutan kedua.")

_q("TIU-10", 906,
   "Lima buku disusun bertumpuk. Ensiklopedia paling atas. Novel di atas komik. Komik di atas biografi. Majalah di bawah biografi. Buku yang berada di urutan keempat dari atas adalah...",
   ["Ensiklopedia", "Novel", "Komik", "Biografi", "Majalah"],
   "D",
   "Jawaban yang tepat adalah D. Urutan dari atas ke bawah adalah ensiklopedia, novel, komik, biografi, majalah. Urutan keempat adalah biografi.")

# ── TIU-11 - Soal Cerita (Tabel & Data) ────────────────────────────────────
_q("TIU-11", 904,
   "Harga sebuah tas Rp200.000. Toko memberi diskon 25%, lalu diskon tambahan 10% dari harga setelah diskon pertama. Harga akhir tas tersebut adalah...",
   ["Rp130.000", "Rp135.000", "Rp140.000", "Rp145.000", "Rp150.000"],
   "B",
   "Jawaban yang tepat adalah B. Setelah diskon 25%: 200.000 × 75% = 150.000. Diskon tambahan 10%: 150.000 × 90% = 135.000.")

_q("TIU-11", 905,
   "Sebuah angkutan membawa 48 penumpang. Sebanyak 3/8 dari penumpang tersebut adalah lansia. Banyak penumpang yang bukan lansia adalah...",
   ["18 orang", "24 orang", "28 orang", "30 orang", "32 orang"],
   "D",
   "Jawaban yang tepat adalah D. Penumpang lansia = 3/8 × 48 = 18 orang. Penumpang bukan lansia = 48 − 18 = 30 orang.")

_q("TIU-11", 906,
   "Rata-rata nilai lima siswa adalah 78. Jika satu siswa dengan nilai 90 dikeluarkan dari data, rata-rata nilai empat siswa lainnya adalah...",
   ["72", "74", "75", "76", "78"],
   "C",
   "Jawaban yang tepat adalah C. Total nilai lima siswa = 5 × 78 = 390. Setelah siswa bernilai 90 dikeluarkan, tersisa 300 untuk 4 siswa, sehingga rata-ratanya 300/4 = 75.")

# ── TKP-02 - Profesionalisme ────────────────────────────────────────────────
_tkp("TKP-02", 901,
     "Atasan memberikan tugas mendadak yang harus selesai hari ini, padahal Anda sedang mengerjakan laporan lain yang juga penting. Sikap Anda...",
     ["Menyusun prioritas berdasarkan tenggat dan tingkat kepentingan, lalu mengomunikasikan rencana kerja kepada atasan.",
      "Mengerjakan tugas mendadak lebih dulu dan menunda laporan tanpa memberi tahu atasan.",
      "Menolak tugas mendadak karena laporan sebelumnya belum selesai.",
      "Mengerjakan keduanya sekaligus tanpa perencanaan agar cepat selesai.",
      "Meminta rekan kerja mengerjakan tugas mendadak sepenuhnya."],
     "A",
     "Pilihan A paling tepat (skor 5): menyusun prioritas dan berkomunikasi menunjukkan profesionalisme, tanggung jawab, dan pengelolaan kerja yang terencana. E kurang tepat karena melempar tanggung jawab; B dan C berisiko merugikan instansi; D terlihat rajin tetapi tanpa perencanaan berisiko menurunkan kualitas.")

_tkp("TKP-02", 902,
     "Anda menyadari laporan yang sudah dikirim kepada atasan ternyata memuat data yang keliru. Tindakan Anda...",
     ["Segera mengakui kekeliruan, memperbaiki data, dan menyampaikan versi perbaikan kepada atasan.",
      "Menunggu sampai atasan menyadari sendiri agar tidak terlihat ceroboh.",
      "Menyalahkan rekan yang membantu memasukkan data.",
      "Membiarkan laporan karena kesalahan kecil tidak akan berpengaruh.",
      "Meminta rekan lain memperbaiki tanpa sepengetahuan atasan."],
     "A",
     "Pilihan A paling tepat (skor 5): mengakui kesalahan dan segera memperbaikinya mencerminkan integritas sekaligus profesionalisme. Menunggu atau membiarkan (B, D, E) memperbesar risiko; menyalahkan orang lain (C) tidak bertanggung jawab.")

_tkp("TKP-02", 903,
     "Dalam rapat tim, rekan kerja mengkritik hasil kerja Anda dengan cukup tajam di depan anggota lain. Respons Anda...",
     ["Mendengarkan dengan tenang, mencatat masukan, lalu memperbaiki bagian yang memang perlu.",
      "Membalas kritik tersebut di depan tim agar tidak dianggap lemah.",
      "Diam saja, tetapi menolak semua masukan karena merasa tersinggung.",
      "Menghentikan rapat dan meminta atasan menengahi.",
      "Menerima kritik, tetapi tidak mengubah apa pun pada hasil kerja."],
     "A",
     "Pilihan A paling tepat (skor 5): menerima kritik secara objektif dan menindaklanjutinya adalah sikap profesional. Membalas (B) memperkeruh suasana; menolak atau mengabaikan masukan (C, E) menghambat perbaikan; menghentikan rapat (D) berlebihan.")

_tkp("TKP-02", 904,
     "Seorang warga menawarkan imbalan agar berkasnya diproses lebih cepat daripada antrean. Sikap Anda...",
     ["Menolak imbalan dengan sopan dan tetap memproses berkas sesuai urutan antrean.",
      "Menerima imbalan karena warga sendiri yang menawarkan.",
      "Menolak, tetapi memindahkan berkas warga tersebut ke urutan paling belakang.",
      "Menerima lalu membagikan imbalan kepada rekan satu tim.",
      "Meminta warga menunggu tanpa memberi penjelasan apa pun."],
     "A",
     "Pilihan A paling tepat (skor 5): menolak gratifikasi dan tetap melayani sesuai prosedur adalah wujud profesionalisme dan integritas. Menerima imbalan (B, D) melanggar aturan; membalas dengan memindahkan ke urutan belakang (C) tidak adil; diam tanpa penjelasan (E) kurang komunikatif.")

_tkp("TKP-02", 905,
     "Rekan kerja sering datang terlambat dan meminta Anda menutupi ketidakhadirannya dengan mengisi daftar hadir. Sikap Anda...",
     ["Menolak dengan sopan dan mengingatkannya tentang pentingnya disiplin serta konsekuensi aturan.",
      "Menuruti permintaannya agar hubungan kerja tetap baik.",
      "Menolak, lalu melaporkan langsung kepada atasan tanpa berbicara kepadanya.",
      "Menutupi sekali saja, asalkan tidak terjadi lagi.",
      "Mengisi daftar hadirnya, tetapi meminta imbalan."],
     "A",
     "Pilihan A paling tepat (skor 5): menolak dengan sopan sambil mengingatkan aturan menjaga profesionalisme tanpa merusak hubungan kerja. Menuruti (B, D) atau meminta imbalan (E) melanggar disiplin; langsung melapor tanpa komunikasi (C) kurang bijak, meski niatnya benar.")

# ── TKP-04 - Adaptasi terhadap Perkembangan TIK ────────────────────────────
_tkp("TKP-04", 901,
     "Anda diminta menyusun ringkasan laporan dengan cepat dan tersedia aplikasi kecerdasan artifisial (AI) generatif. Tindakan Anda...",
     ["Menggunakan AI untuk membantu menyusun draf awal, memeriksa ulang faktanya, dan memastikan data rahasia tidak dimasukkan.",
      "Menyalin seluruh keluaran AI tanpa memeriksa karena hasilnya cepat.",
      "Mengunggah seluruh dokumen rahasia instansi ke aplikasi AI publik agar ringkasannya lengkap.",
      "Tidak menggunakan AI sama sekali karena semua teknologi baru pasti berisiko.",
      "Menggunakan AI untuk membuat laporan, lalu mengklaim seluruhnya sebagai hasil karya sendiri."],
     "A",
     "Pilihan A paling tepat (skor 5): memanfaatkan AI secara bijak - membantu efisiensi, tetap memverifikasi, dan menjaga kerahasiaan data. B melewatkan verifikasi; C melanggar keamanan informasi; D menutup diri dari manfaat teknologi; E tidak jujur.")

_tkp("TKP-04", 902,
     "Di grup percakapan kantor tersebar informasi yang belum jelas sumbernya tentang kebijakan baru yang dinilai meresahkan. Sikap Anda...",
     ["Memeriksa kebenaran dan sumber informasi terlebih dahulu, lalu mengingatkan rekan dengan sopan.",
      "Langsung meneruskan informasi ke grup lain agar semua orang tahu.",
      "Membalas dengan informasi lain yang belum tentu benar agar seimbang.",
      "Keluar dari grup percakapan kantor.",
      "Diam saja karena bukan urusan Anda."],
     "A",
     "Pilihan A paling tepat (skor 5): memverifikasi informasi sebelum menyebarkan dan mengingatkan rekan secara santun adalah bentuk literasi digital dan adaptasi TIK yang bertanggung jawab. B dan C berpotensi menyebarkan hoaks; D dan E pasif terhadap masalah.")

_tkp("TKP-04", 903,
     "Sistem aplikasi pelayanan yang baru diterapkan tiba-tiba mengalami gangguan saat warga sedang mengantre. Tindakan Anda...",
     ["Mencatat kendala, melapor ke tim teknis, dan sementara itu tetap melayani warga secara manual agar pelayanan tidak berhenti.",
      "Menyuruh warga pulang dan kembali besok.",
      "Menunggu sistem pulih tanpa melakukan apa pun.",
      "Mencoba memperbaiki sistem sendiri dengan mengubah pengaturan yang tidak dipahami.",
      "Menyalahkan pembuat aplikasi di depan warga."],
     "A",
     "Pilihan A paling tepat (skor 5): respons adaptif dan solutif - melapor ke tim teknis sambil menjaga layanan tetap berjalan secara manual. B dan C menelantarkan warga; D berisiko memperparah kerusakan; E merusak kepercayaan publik.")

_tkp("TKP-04", 904,
     "Rekan kerja meminta kata sandi akun sistem informasi kantor milik Anda agar ia bisa menggunakan akun tersebut saat Anda cuti. Sikap Anda...",
     ["Menolak berbagi kata sandi dan menyarankan agar ia mengajukan hak akses resmi melalui prosedur.",
      "Memberikan kata sandi karena ia rekan yang dipercaya.",
      "Memberikan kata sandi, tetapi memintanya menjaga kerahasiaan.",
      "Menuliskan kata sandi di kertas dan menitipkannya kepada rekan tersebut.",
      "Menolak tanpa menjelaskan alasan yang jelas."],
     "A",
     "Pilihan A paling tepat (skor 5): menjaga keamanan akun dengan menolak berbagi kata sandi dan mengarahkan ke prosedur resmi. B, C, dan D melanggar keamanan informasi meskipun dilakukan kepada rekan tepercaya; E benar tetapi kurang komunikatif.")

_tkp("TKP-04", 905,
     "Seorang warga lanjut usia kesulitan menggunakan mesin antrean digital di kantor pelayanan. Sikap Anda...",
     ["Mendampingi dan menjelaskan langkah-langkahnya dengan sabar, lalu menawarkan bantuan sampai ia mendapat nomor antrean.",
      "Menyuruhnya belajar sendiri karena teknologi harus dikuasai semua orang.",
      "Mengambil alih semua proses tanpa menjelaskan apa pun.",
      "Memberikan nomor antrean secara manual tanpa memberi tahu bahwa ia sebenarnya bisa mencoba mesin.",
      "Memintanya meminta bantuan orang lain yang lebih muda."],
     "A",
     "Pilihan A paling tepat (skor 5): mendampingi dengan sabar menunjukkan pelayanan inklusif sekaligus mendorong adaptasi TIK. B dan E tidak empatik; C membuat warga tidak belajar; D memang membantu tetapi kurang mendorong kemandirian digital.")

# ── TKP-03 - Jejaring Kerja ─────────────────────────────────────────────────
_tkp("TKP-03", 901,
     "Kantor Anda ditunjuk menjadi koordinator program lintas instansi. Tindakan pertama Anda...",
     ["Menghubungi perwakilan instansi terkait untuk menyamakan tujuan, membagi peran, dan menyepakati jalur komunikasi.",
      "Bekerja sendiri dulu sampai program berjalan, baru melibatkan instansi lain.",
      "Mengirim surat resmi tanpa berdiskusi terlebih dahulu.",
      "Menunggu instansi lain menghubungi lebih dulu.",
      "Menunjuk rekan kerja untuk menghubungi semua instansi tanpa arahan yang jelas."],
     "A",
     "Pilihan A paling tepat (skor 5): membangun jejaring kerja dimulai dengan komunikasi aktif, penyelarasan tujuan, dan kesepakatan peran. B, C, D, dan E kurang proaktif atau tidak terarah dalam berkolaborasi.")

_tkp("TKP-03", 902,
     "Rekan kerja baru tampak kesulitan beradaptasi dan belum mengenal banyak pihak di instansi. Sikap Anda...",
     ["Mengajak berdiskusi, memperkenalkan rekan lain yang relevan, dan membagikan kontak yang mendukung pekerjaannya.",
      "Membiarkannya karena setiap orang harus bisa mandiri.",
      "Mengerjakan tugasnya agar masalahnya cepat selesai.",
      "Mengeluhkan sikapnya kepada atasan.",
      "Mengajaknya bergaul hanya dengan kelompok Anda sendiri."],
     "A",
     "Pilihan A paling tepat (skor 5): membantu rekan membangun jejaring menunjukkan kolaborasi dan kepedulian yang produktif. B kurang peduli; C tidak membangun kemandirian; D kontraproduktif; E menutup akses ke jaringan yang lebih luas.")

# ── TKP-06 - Anti Radikalisme ───────────────────────────────────────────────
_tkp("TKP-06", 901,
     "Seorang teman mulai sering menyebarkan konten yang intoleran dan mengajak bergabung dengan kelompok yang menolak dasar negara di grup percakapan. Sikap Anda...",
     ["Mengajaknya berdialog secara santun, mengingatkan bahaya paham tersebut, dan melaporkan kepada pihak berwenang bila ada ajakan kekerasan.",
      "Mengabaikan kontennya karena itu hak pribadi teman.",
      "Meneruskan kontennya ke grup lain sambil bercanda.",
      "Langsung memutus pertemanan tanpa berusaha mengingatkan.",
      "Ikut bergabung untuk mengetahui kegiatan kelompok tersebut lebih dalam."],
     "A",
     "Pilihan A paling tepat (skor 5): mencegah radikalisme dilakukan dengan dialog yang santun serta pelaporan bila mengarah pada ancaman atau kekerasan. Mengabaikan (B) membiarkan bahaya tumbuh; meneruskan (C) menyebarkan konten; memutus tanpa upaya (D) kurang konstruktif; bergabung (E) berisiko terpapar.")

_tkp("TKP-06", 902,
     "Anda mengetahui sejumlah remaja di lingkungan sekitar terpapar konten ekstrem di media sosial. Tindakan Anda...",
     ["Mengajak mereka berdiskusi kritis, membuka wawasan tentang keberagaman, dan mengarahkan ke sumber literasi yang kredibel.",
      "Menyebarkan identitas mereka di media sosial agar mendapat efek jera.",
      "Melarang mereka menggunakan internet sama sekali.",
      "Menyebarkan konten serupa agar mereka tahu rasanya.",
      "Menunggu pihak lain menanganinya karena bukan tanggung jawab Anda."],
     "A",
     "Pilihan A paling tepat (skor 5): pendekatan edukatif dan dialog kritis lebih efektif mencegah radikalisasi. B justru merugikan dan melanggar privasi; C tidak realistis; D menyebarkan konten ekstrem; E bersikap pasif.")

# ── TKP-01 - Pelayanan Publik (tambahan pengganti soal OCR rusak) ──────────
_tkp("TKP-01", 906,
     "Seorang warga datang membawa berkas yang kurang lengkap dan tampak bingung karena harus pulang mengambilnya. Sikap Anda...",
     ["Menolak berkas dan menyuruhnya pulang tanpa penjelasan.",
      "Menjelaskan kekurangan berkas dengan rinci, memberi daftar periksa, dan menawarkan cara melengkapinya tanpa harus antre ulang bila memungkinkan.",
      "Menerima berkas meskipun tidak lengkap tanpa memberi tahu atasan.",
      "Meminta warga menyalin berkas di tempat lain.",
      "Mengabaikan warga karena bukan tugas Anda."],
     "B",
     "Pilihan B paling tepat (skor 5): menjelaskan kekurangan secara rinci dan memberi solusi pelengkapan mencerminkan pelayanan yang informatif dan solutif. A dan E mengabaikan warga; C melanggar prosedur; D tidak membantu.")

_tkp("TKP-01", 907,
     "Di loket pelayanan, seorang ibu mengeluh menunggu terlalu lama dan mulai berbicara dengan nada tinggi. Sikap Anda...",
     ["Membalas dengan nada tinggi agar ia tenang.",
      "Mengabaikan keluhan karena warga harus sabar.",
      "Mendengarkan dengan tenang, meminta maaf atas ketidaknyamanan, menjelaskan urutan antrean, dan mengecek apakah ada yang bisa dipercepat sesuai prosedur.",
      "Menyuruhnya keluar dari ruang pelayanan.",
      "Mencatat namanya untuk dilaporkan kepada atasan."],
     "C",
     "Pilihan C paling tepat (skor 5): mendengarkan keluhan, meminta maaf, memberi penjelasan, dan menawarkan solusi sesuai prosedur adalah pelayanan prima. A dan D memperkeruh situasi; B dan E mengabaikan kebutuhan warga.")

_tkp("TKP-01", 908,
     "Anda petugas layanan dan melihat seorang warga disabilitas kesulitan mengakses loket yang berada di lantai dua tanpa lift. Tindakan Anda...",
     ["Menyuruhnya naik sendiri secara perlahan.",
      "Mengabaikannya karena fasilitas itu bukan urusan Anda.",
      "Memintanya pulang dan datang kembali saat ada petugas lain.",
      "Membantu mengoordinasikan layanan di lokasi yang lebih mudah diakses atau mendampingi sesuai prosedur, sambil melaporkan kebutuhan fasilitas aksesibilitas kepada pihak terkait.",
      "Menyalahkan pengelola gedung di depan warga."],
     "D",
     "Pilihan D paling tepat (skor 5): solusi langsung yang inklusif disertai pelaporan kebutuhan aksesibilitas. A sampai C tidak memberikan pelayanan yang setara; E tidak menyelesaikan masalah warga.")

_tkp("TKP-01", 909,
     "Warga mengirim kritik melalui media sosial tentang pelayanan yang lambat. Sikap Anda...",
     ["Merespons dengan sopan, meminta maaf, menanyakan detail, dan menindaklanjutinya ke unit terkait untuk perbaikan.",
      "Menghapus komentar dan memblokir akun warga.",
      "Membalas dengan membela diri tanpa memeriksa masalahnya.",
      "Mengabaikan kritik karena media sosial bukan saluran resmi.",
      "Meneruskan kritik ke grup internal tanpa tindak lanjut."],
     "A",
     "Pilihan A paling tepat (skor 5): merespons kritik dengan sopan dan menindaklanjutinya menunjukkan pelayanan yang responsif dan akuntabel. B sampai E menghindari masalah atau tidak memberi solusi.")

_tkp("TKP-01", 910,
     "Seorang warga meminta bantuan mengisi formulir karena kesulitan membaca. Sikap Anda...",
     ["Mengisi formulir dengan data karangan agar cepat selesai.",
      "Menyuruhnya meminta bantuan keluarganya.",
      "Menolak karena formulir harus diisi sendiri.",
      "Mengisi semua kolom tanpa menjelaskan kepada warga.",
      "Menjelaskan cara pengisian sesuai data yang disampaikan warga, membantunya memahami kolom yang sulit, dan menjaga kerahasiaan datanya."],
     "E",
     "Pilihan E paling tepat (skor 5): membantu dengan menjelaskan sesuai data warga dan menjaga kerahasiaan adalah pelayanan inklusif yang bertanggung jawab. A dan D berisiko salah isian tidak sah; B dan C kurang membantu.")

# ── TKP-02 - Profesionalisme (tambahan) ─────────────────────────────────────
_tkp("TKP-02", 906,
     "Atasan meminta Anda menyelesaikan laporan akhir pekan, padahal Anda sudah menjadwalkan kegiatan keluarga. Sikap Anda...",
     ["Menolak tanpa menjelaskan kondisi.",
      "Mengomunikasikan batas waktu dan menyusun rencana kerja agar laporan selesai tepat waktu, lalu menyesuaikan jadwal pribadi secara bijak.",
      "Tidak mengerjakan laporan karena sudah ada rencana pribadi.",
      "Mengalihkan tugas ke rekan tanpa koordinasi.",
      "Mengerjakan secepat mungkin tanpa memeriksa kualitas."],
     "B",
     "Pilihan B paling tepat (skor 5): mengomunikasikan tenggat, menyusun prioritas, dan menyeimbangkan tanggung jawab kerja serta pribadi secara profesional. A dan C menghindari tanggung jawab; D tidak kooperatif; E mengorbankan kualitas.")

_tkp("TKP-02", 907,
     "Anda menemukan rekan kerja menggunakan fasilitas kantor untuk kepentingan pribadi secara berulang. Sikap Anda...",
     ["Ikut menggunakan fasilitas kantor untuk kepentingan pribadi.",
      "Membiarkannya karena bukan urusan Anda.",
      "Menyebarkan masalah tersebut di grup percakapan kantor.",
      "Mengingatkannya secara pribadi dengan sopan tentang aturan penggunaan fasilitas, dan melaporkannya melalui mekanisme resmi bila tetap dilakukan.",
      "Menuduhnya di depan seluruh tim agar jera."],
     "D",
     "Pilihan D paling tepat (skor 5): menegur secara pribadi lalu mengikuti prosedur resmi bila berulang adalah sikap profesional yang menjaga integritas dan hubungan kerja. A, B, C, dan E melanggar aturan atau tidak bijak.")

# ── TKP-03 - Jejaring Kerja (tambahan) ──────────────────────────────────────
_tkp("TKP-03", 903,
     "Anda ditunjuk menjadi anggota tim baru lintas unit yang belum saling mengenal. Tindakan pertama untuk membangun jejaring kerja adalah...",
     ["Menunggu rekan lain memperkenalkan diri lebih dulu.",
      "Fokus pada tugas sendiri agar tidak ada kesalahan.",
      "Memperkenalkan diri dan kontak kerja, menyepakati peran serta jalur komunikasi, dan membuka peluang kolaborasi.",
      "Hanya berkomunikasi dengan rekan dari unit asal.",
      "Meminta atasan mempertemukan semua pihak tanpa inisiatif sendiri."],
     "C",
     "Pilihan C paling tepat (skor 5): inisiatif memperkenalkan diri, menyepakati peran, dan membuka komunikasi adalah dasar jejaring kerja yang efektif. Opsi lain pasif atau membatasi kolaborasi.")

_tkp("TKP-03", 904,
     "Unit Anda menghadapi masalah data, dan unit lain memiliki keahlian yang relevan. Sikap Anda...",
     ["Menghubungi unit terkait secara resmi, menjelaskan kebutuhan, dan mengajak berkolaborasi agar solusi lebih cepat dan akurat.",
      "Menyelesaikan sendiri meskipun tidak menguasai bidangnya.",
      "Menunggu unit lain menawarkan bantuan.",
      "Menyalin pekerjaan unit lain tanpa berkoordinasi.",
      "Melaporkan unit lain kepada atasan karena tidak membantu."],
     "A",
     "Pilihan A paling tepat (skor 5): koordinasi resmi dan kolaborasi memanfaatkan keahlian yang tepat serta membangun jejaring kerja. B dan C kurang efektif; D melanggar etika; E kontraproduktif.")

_tkp("TKP-03", 905,
     "Rekan dari instansi lain sulit dihubungi saat dibutuhkan untuk program bersama. Tindakan Anda...",
     ["Menghentikan kerja sama karena dianggap tidak serius.",
      "Melaporkannya kepada atasan tanpa mencoba menghubungi ulang.",
      "Mengirim pesan bernada menyalahkan agar cepat dibalas.",
      "Menyebarkan keluhan kepada rekan lain di instansi Anda.",
      "Menjadwalkan kontak rutin, menyiapkan agenda yang jelas, dan mencatat kesepakatan agar koordinasi berjalan konsisten."],
     "E",
     "Pilihan E paling tepat (skor 5): komunikasi terjadwal dan kesepakatan tertulis menjaga jejaring kerja tetap produktif. A sampai D memperburuk relasi tanpa menyelesaikan masalah.")

# ── TKP-04 - Adaptasi terhadap Perkembangan TIK (tambahan) ─────────────────
_tkp("TKP-04", 906,
     "Kantor mulai menggunakan tanda tangan elektronik, tetapi beberapa rekan lebih memilih tanda tangan basah karena terbiasa. Sikap Anda...",
     ["Memaksa rekan langsung beralih tanpa penjelasan.",
      "Menjelaskan manfaat dan prosedur tanda tangan elektronik secara sederhana, membantu rekan mencoba, serta tetap mengikuti aturan resmi yang berlaku.",
      "Membiarkan rekan memakai cara lama tanpa peduli kebijakan kantor.",
      "Menggunakan tanda tangan elektronik hanya untuk diri sendiri tanpa berbagi pemahaman.",
      "Melaporkan rekan yang belum beralih agar mendapat sanksi."],
     "B",
     "Pilihan B paling tepat (skor 5): mengedukasi dan mendampingi rekan sambil mematuhi kebijakan adalah adaptasi TIK yang kolaboratif. A dan E terlalu memaksa; C dan D tidak mendukung penerapan sistem.")

_tkp("TKP-04", 907,
     "Anda menerima surel berisi tautan hadiah yang meminta data pribadi dan kata sandi akun kantor. Tindakan Anda...",
     ["Mengklik tautan untuk melihat penawarannya.",
      "Mengisi data yang diminta karena terlihat resmi.",
      "Meneruskan surel ke rekan kerja agar mereka juga tahu.",
      "Tidak mengklik tautan atau memberikan data, memverifikasi kepada pengirim melalui saluran resmi, dan melaporkannya ke pengelola keamanan TI.",
      "Membalas surel untuk menanyakan keasliannya."],
     "D",
     "Pilihan D paling tepat (skor 5): menghindari phishing, memverifikasi melalui saluran resmi, dan melapor adalah perilaku aman dalam adaptasi TIK. A sampai C berisiko membocorkan data; E berisiko mengonfirmasi alamat aktif.")

# ── TKP-05 - Sosial Budaya (tambahan) ───────────────────────────────────────
_tkp("TKP-05", 906,
     "Tim Anda memiliki anggota dengan kebiasaan ibadah berbeda sehingga jadwal rapat sering bentrok dengan waktu ibadah mereka. Sikap Anda...",
     ["Menganggap urusan ibadah tidak perlu dipertimbangkan dalam pekerjaan.",
      "Meminta mereka menyesuaikan diri tanpa memberi ruang.",
      "Mengakomodasi kebutuhan ibadah dengan menyesuaikan waktu rapat atau menyediakan opsi partisipasi, tanpa mengorbankan tujuan bersama.",
      "Mengurangi peran mereka dalam tim agar jadwal tidak terganggu.",
      "Membatalkan semua rapat rutin."],
     "C",
     "Pilihan C paling tepat (skor 5): mengakomodasi perbedaan dengan tetap menjaga tujuan kerja menunjukkan sikap sosial budaya yang inklusif. Opsi lain mengabaikan keberagaman atau mengganggu pekerjaan.")

_tkp("TKP-05", 907,
     "Warga pendatang di lingkungan Anda ingin mengadakan kegiatan budaya yang belum dikenal warga setempat. Sikap Anda...",
     ["Membantu mengomunikasikan rencana kegiatan, mengajak warga berdialog, dan ikut terlibat agar saling mengenal.",
      "Menolak kegiatan karena bukan budaya setempat.",
      "Membiarkan warga lain berselisih tanpa penengahan.",
      "Menyebarkan prasangka tentang kegiatan tersebut.",
      "Meminta kegiatan dibatalkan demi menghindari keramaian."],
     "A",
     "Pilihan A paling tepat (skor 5): dialog dan keterlibatan aktif membangun saling pengertian antarbudaya. B, D, dan E menolak atau mempertajam prasangka; C membiarkan konflik.")

_tkp("TKP-05", 908,
     "Rekan kerja sering bercanda dengan logat daerahnya, dan ada rekan lain yang menertawakannya. Sikap Anda...",
     ["Ikut menertawakan agar suasana cair.",
      "Merekam dan membagikan candaan itu ke grup lain.",
      "Diam saja karena itu candaan pribadi.",
      "Menyarankan rekan tersebut berhenti memakai logatnya.",
      "Tidak ikut menertawakan, menghentikan candaan yang merendahkan, dan mendorong suasana kerja saling menghargai."],
     "E",
     "Pilihan E paling tepat (skor 5): menghentikan candaan yang merendahkan dan menjaga penghormatan terhadap keberagaman adalah sikap sosial budaya yang tepat. Opsi lain memperkuat perundungan atau meminta korban menyesuaikan diri.")

# ── TKP-06 - Anti Radikalisme (tambahan) ────────────────────────────────────
_tkp("TKP-06", 903,
     "Di lingkungan kampus muncul selebaran yang mengajak memusuhi kelompok lain dan menolak dasar negara. Sikap Anda...",
     ["Membiarkannya karena hanya kertas biasa.",
      "Mendokumentasikan bukti dengan aman, melapor kepada pengelola kampus atau pihak berwenang, dan mengajak diskusi yang mengedepankan toleransi.",
      "Menyebarkan selebaran serupa agar menjadi perdebatan terbuka.",
      "Merobek selebaran saat tidak ada orang lalu diam saja.",
      "Mengajak teman membalas dengan selebaran yang lebih keras."],
     "B",
     "Pilihan B paling tepat (skor 5): dokumentasi aman, pelaporan resmi, dan ajakan dialog toleran menangani konten intoleran secara tepat. A dan D pasif; C dan E justru menyebarkan kebencian.")

_tkp("TKP-06", 904,
     "Seorang kerabat mulai menonton ceramah yang menyebarkan kebencian terhadap kelompok lain. Sikap Anda...",
     ["Memutus hubungan tanpa penjelasan.",
      "Ikut menonton agar paham isinya.",
      "Membiarkan karena itu urusan pribadinya.",
      "Mengajaknya berdialog dengan santun, memberi sumber bacaan yang kredibel, dan menyarankan kegiatan positif tanpa memutus komunikasi.",
      "Memarahinya di depan keluarga besar."],
     "D",
     "Pilihan D paling tepat (skor 5): dialog santun, literasi kredibel, dan keterlibatan positif lebih efektif mencegah radikalisasi. A dan E memutus komunikasi secara ekstrem; B menormalisasi konten; C membiarkan bahaya.")

# ── TKP-01 - Pelayanan Publik (pengganti soal lama) ────────────────────────
_tkp("TKP-01", 911,
     "Seorang warga marah karena namanya salah ketik pada dokumen yang akan diterbitkan. Anda mengetahui kesalahan itu berasal dari input petugas. Sikap Anda...",
     ["Menyalahkan warga karena tidak memeriksa draf sebelumnya.",
      "Meminta maaf dengan tulus, menjelaskan kesalahan input, dan segera memperbaiki dokumen sesuai prosedur tanpa biaya tambahan.",
      "Membiarkan warga menunggu sampai petugas lain menggantinya.",
      "Mengatakan bahwa kesalahan kecil tidak perlu diperbaiki.",
      "Menyuruh warga mengurus sendiri ke kantor pusat."],
     "B",
     "Pilihan B paling tepat (skor 5): mengakui kesalahan, meminta maaf, dan segera memperbaikinya sesuai prosedur mencerminkan pelayanan yang akuntabel dan solutif. A dan E melempar tanggung jawab; C pasif; D mengabaikan ketepatan data.")

_tkp("TKP-01", 912,
     "Antrean pelayanan panjang dan seorang warga lansia tampak kelelahan. Rekan kerja lain sedang menangani berkas lain. Tindakan Anda...",
     ["Mengabaikan karena semua orang harus antre tanpa kecuali.",
      "Meminta warga lansia pulang dan kembali lagi besok.",
      "Menawarkan bantuan kursi prioritas dan mengecek layanan khusus lansia sesuai prosedur sambil tetap menjaga urutan antrean.",
      "Meminta warga lain menyerahkan tempat duduknya.",
      "Menyuruh warga lansia menunggu di luar ruangan."],
     "C",
     "Pilihan C paling tepat (skor 5): memberi perhatian kepada kelompok rentan tanpa melanggar prosedur mencerminkan pelayanan publik yang inklusif dan empatik. A dan E mengabaikan kebutuhan warga; B dan D tidak menyelesaikan masalah.")

_tkp("TKP-01", 913,
     "Seorang warga penyandang disabilitas penglihatan kesulitan mengisi formulir pendaftaran. Sikap Anda...",
     ["Mengisinya dengan data karangan agar proses cepat selesai.",
      "Menyuruhnya pulang dan meminta keluarganya datang.",
      "Membiarkannya karena formulir memang harus diisi sendiri.",
      "Menjelaskan kolom yang sulit sesuai data yang disampaikan warga, membantu menuliskannya, dan menjaga kerahasiaan datanya.",
      "Meminta warga lain mengisi formulir tanpa pengawasan."],
     "D",
     "Pilihan D paling tepat (skor 5): membantu sesuai data yang disampaikan warga sambil menjaga kerahasiaan adalah layanan inklusif yang bertanggung jawab. A dan E berisiko salah data; B dan C menghambat akses layanan.")

_tkp("TKP-01", 914,
     "Seorang warga memberikan amplop berisi uang setelah berkasnya selesai diproses sebagai tanda terima kasih. Sikap Anda...",
     ["Menerima karena diberikan secara sukarela sebagai tanda terima kasih.",
      "Menolak dengan sopan, menjelaskan bahwa layanan tidak dipungut biaya tambahan, dan mengembalikan amplop.",
      "Menerima lalu membagikannya kepada rekan kerja.",
      "Menolak sambil membentak warga di depan umum.",
      "Diam saja dan menyimpan amplop sampai warga pergi."],
     "B",
     "Pilihan B paling tepat (skor 5): menolak gratifikasi secara sopan sambil menjelaskan aturan mencerminkan integritas dan profesionalisme pelayanan. A dan C menerima gratifikasi; D merusak hubungan layanan; E membiarkan pelanggaran.")

# ── TKP-02 - Profesionalisme (pengganti soal lama) ──────────────────────────
_tkp("TKP-02", 908,
     "Anda menemukan kesalahan data pada laporan yang sudah dikirim kepada atasan. Sikap Anda...",
     ["Menyembunyikan kesalahan karena laporan sudah terlanjur dikirim.",
      "Menyalahkan rekan yang menyiapkan data.",
      "Segera memberi tahu atasan, mengakui kesalahan, menyiapkan perbaikan data, dan mengirim laporan revisi sesuai prosedur.",
      "Menunggu atasan menyadari kesalahan sendiri.",
      "Menghapus bukti laporan lama."],
     "C",
     "Pilihan C paling tepat (skor 5): cepat mengakui kesalahan dan memperbaikinya sesuai prosedur mencerminkan profesionalisme serta integritas. A, D, dan E membiarkan kesalahan; B melempar tanggung jawab.")

_tkp("TKP-02", 909,
     "Atasan memberi tugas baru di bidang yang belum Anda kuasai dengan tenggat dekat. Sikap Anda...",
     ["Menolak tugas karena bukan keahlian Anda.",
      "Menerima tugas, mempelajari kebutuhan, meminta arahan seperlunya, dan menyusun rencana kerja agar selesai tepat waktu.",
      "Mengalihkan tugas kepada rekan tanpa sepengetahuan atasan.",
      "Mengerjakan sekadar selesai tanpa memeriksa kualitas.",
      "Menunda tugas sampai atasan menanyakan perkembangannya."],
     "B",
     "Pilihan B paling tepat (skor 5): menerima tanggung jawab sambil belajar dan berkomunikasi menunjukkan profesionalisme serta kemauan berkembang. A, C, dan E menghindari tugas; D mengorbankan kualitas.")

_tkp("TKP-02", 910,
     "Rekan kerja meminta Anda memalsukan daftar hadir agar ia tidak terlihat terlambat. Sikap Anda...",
     ["Menolak dengan sopan, menjelaskan bahwa itu melanggar aturan, dan menyarankan ia mengikuti prosedur yang benar.",
      "Menuruti permintaan karena ia rekan dekat.",
      "Menolak lalu menyebarkan masalahnya kepada seluruh kantor.",
      "Memalsukan daftar hadir tetapi meminta imbalan.",
      "Diam dan membiarkan rekan mengisi daftar hadir sendiri."],
     "A",
     "Pilihan A paling tepat (skor 5): menolak pelanggaran secara sopan dan mengarahkan ke prosedur yang benar menjaga integritas tanpa merusak hubungan kerja. B dan D melanggar aturan; C tidak etis; E membiarkan kecurangan.")

# ── TKP-03 - Jejaring Kerja (pengganti soal lama) ───────────────────────────
_tkp("TKP-03", 906,
     "Instansi lain meminta data yang Anda miliki untuk program kolaborasi. Sikap Anda...",
     ["Menolak karena data hanya boleh digunakan unit sendiri.",
      "Memberikan seluruh data mentah tanpa memeriksa kewenangan.",
      "Menghubungi instansi tersebut melalui saluran resmi, memeriksa kewenangan dan kebutuhan data, lalu menyiapkan data yang relevan sesuai prosedur.",
      "Membiarkan permintaan tanpa jawaban.",
      "Meminta imbalan pribadi agar data cepat diberikan."],
     "C",
     "Pilihan C paling tepat (skor 5): koordinasi resmi dan berbagi data sesuai kewenangan membangun jejaring kerja yang produktif sekaligus menjaga tata kelola data. A dan D menghambat kolaborasi; B dan E melanggar aturan.")

_tkp("TKP-03", 907,
     "Rapat lintas unit mengalami kebuntuan karena setiap unit mempertahankan kepentingannya. Sikap Anda...",
     ["Memihak unit sendiri tanpa mendengar unit lain.",
      "Mengusulkan jeda lalu memfasilitasi diskusi yang fokus pada tujuan bersama, mencatat kesepakatan, dan menyepakati tindak lanjut.",
      "Mengakhiri rapat tanpa kesepakatan.",
      "Melaporkan semua pihak kepada atasan tanpa mencoba dialog.",
      "Menunggu unit lain mengalah lebih dulu."],
     "B",
     "Pilihan B paling tepat (skor 5): memfasilitasi dialog yang berorientasi tujuan bersama dan mencatat tindak lanjut adalah cara konstruktif membangun jejaring kerja. A dan E mempertajam ego sektoral; C, D menutup ruang kolaborasi.")

_tkp("TKP-03", 908,
     "Rekan dari instansi mitra jarang merespons pesan koordinasi sehingga program berisiko tertunda. Sikap Anda...",
     ["Menghentikan kemitraan karena dianggap tidak serius.",
      "Mengirim pesan bernada menyalahkan di grup publik.",
      "Melaporkannya kepada atasan tanpa menghubungi ulang.",
      "Menghubungi melalui saluran resmi, menjadwalkan pertemuan singkat dengan agenda jelas, dan mencatat kesepakatan tindak lanjut.",
      "Diam saja menunggu ia menghubungi lebih dulu."],
     "D",
     "Pilihan D paling tepat (skor 5): komunikasi resmi terjadwal dan kesepakatan tertulis menjaga jejaring kerja tetap berjalan. A, B, C, dan E memperburuk koordinasi atau membiarkan masalah.")

# ── TKP-04 - Adaptasi terhadap Perkembangan TIK (pengganti soal lama) ───────
_tkp("TKP-04", 908,
     "Aplikasi pelayanan baru tiba-tiba error saat warga sedang mengantre. Sikap Anda...",
     ["Menghentikan pelayanan dan menyuruh warga pulang.",
      "Melaporkan gangguan ke tim teknis, menjelaskan kondisi kepada warga, dan tetap melayani secara manual sesuai prosedur cadangan.",
      "Mengabaikan error karena bukan tugas Anda.",
      "Memakai akun rekan tanpa izin untuk mencoba sistem.",
      "Menyebarkan keluhan ke media sosial pribadi."],
     "B",
     "Pilihan B paling tepat (skor 5): respons cepat ke tim teknis, komunikasi transparan, dan layanan cadangan sesuai prosedur menunjukkan adaptasi TIK yang bertanggung jawab. A dan C mengabaikan warga; D melanggar keamanan akun; E tidak menyelesaikan masalah.")

_tkp("TKP-04", 909,
     "Di grup percakapan resmi kantor tersebar pesan berantai yang belum jelas sumbernya tentang perubahan jam layanan. Sikap Anda...",
     ["Langsung meneruskan pesan ke warga agar cepat tahu.",
      "Membalas dengan tuduhan kepada pengirim tanpa memeriksa.",
      "Memverifikasi informasi ke pimpinan atau kanal resmi, mengingatkan warga menunggu kepastian, dan melaporkan hoaks ke pengelola grup.",
      "Menghapus grup tanpa menjelaskan.",
      "Mengabaikan pesan lalu menyebarkan versi lain."],
     "C",
     "Pilihan C paling tepat (skor 5): verifikasi, komunikasi klarifikasi, dan pelaporan hoaks adalah pemanfaatan TIK yang bijak dan aman. A menyebarkan informasi belum pasti; B dan E memperkeruh; D menghindari masalah.")

# ── TKP-05 - Sosial Budaya (pengganti soal lama) ────────────────────────────
_tkp("TKP-05", 909,
     "Rekan kerja baru berasal dari daerah dengan adat dan agama yang berbeda. Ia tampak canggung bergaul. Sikap Anda...",
     ["Menjauhinya agar tidak salah bicara.",
      "Mengajaknya makan siang bersama, memperkenalkan kepada tim, dan menghargai kebiasaannya.",
      "Menertawakan logat daerahnya agar suasana cair.",
      "Memintanya menyesuaikan diri tanpa bantuan.",
      "Hanya bergaul dengan rekan yang satu daerah."],
     "B",
     "Pilihan B paling tepat (skor 5): inisiatif merangkul dan menghargai perbedaan membangun lingkungan kerja inklusif. A dan E mengucilkan; C merendahkan; D tidak membantu adaptasi.")

_tkp("TKP-05", 910,
     "Warga mengundang Anda menghadiri acara adat setempat, tetapi hidangan yang disajikan tidak sesuai keyakinan Anda. Sikap Anda...",
     ["Menolak undangan dengan kasar.",
      "Menghadiri acara, menghormati adat setempat, dan memilih makanan yang sesuai keyakinan tanpa menyinggung tuan rumah.",
      "Meminta acara mengganti seluruh hidangan.",
      "Hadir lalu mengkritik adat tersebut di depan warga.",
      "Tidak hadir dan menyebarkan penilaian negatif."],
     "B",
     "Pilihan B paling tepat (skor 5): tetap hadir dan menghormati adat sambil menjaga keyakinan sendiri menunjukkan sikap sosial budaya yang toleran dan santun. A, D, dan E merendahkan budaya setempat; C memaksakan kehendak.")

_tkp("TKP-05", 911,
     "Seorang rekan kerja sering mengolok-olok stereotip suku tertentu dan menganggapnya candaan. Sikap Anda...",
     ["Ikut menertawakan agar tidak dianggap kaku.",
      "Merekam candaan dan menyebarkannya ke grup lain.",
      "Diam saja karena itu candaan pribadi.",
      "Menegurnya dengan sopan bahwa candaan tersebut merendahkan, mengajak menghargai keberagaman, dan tidak ikut menertawakan.",
      "Menghindari rekan tersebut tanpa komunikasi."],
     "D",
     "Pilihan D paling tepat (skor 5): menegur dengan sopan dan menolak ikut merendahkan kelompok lain menjaga penghormatan terhadap keberagaman. A dan B memperkuat perundungan; C membiarkan; E tidak menghentikan perilaku.")

# ── TKP-06 - Anti Radikalisme (pengganti soal lama) ─────────────────────────
_tkp("TKP-06", 905,
     "Seorang mahasiswa mengajak Anda bergabung dalam kelompok belajar yang menolak dasar negara dan menganggap kelompok lain layak dimusuhi. Sikap Anda...",
     ["Ikut bergabung agar tidak dianggap sok benar.",
      "Menolak dengan tegas, menjelaskan bahaya paham tersebut, dan melaporkannya kepada pihak kampus bila ada ajakan kekerasan.",
      "Menyebarkan ajakan itu kepada teman lain.",
      "Diam saja dan menjauh tanpa tindakan.",
      "Membalas dengan mengancam secara fisik."],
     "B",
     "Pilihan B paling tepat (skor 5): menolak paham anti-Pancasila dan melaporkan ajakan kekerasan adalah sikap anti radikalisme yang bertanggung jawab. A dan C justru menyebarkan; D pasif; E main hakim sendiri.")

_tkp("TKP-06", 906,
     "Anda menerima video yang mengajak warga menyerang kelompok tertentu karena berbeda keyakinan. Sikap Anda...",
     ["Meneruskan video ke grup keluarga agar mereka waspada.",
      "Membalas dengan video yang lebih keras.",
      "Tidak membagikannya, melaporkan konten ke platform, dan memberi tahu pengirim bahwa ajakan kekerasan tidak dapat dibenarkan.",
      "Menyimpan video tanpa melakukan apa pun.",
      "Menyebarkan identitas pembuat video di media sosial."],
     "C",
     "Pilihan C paling tepat (skor 5): menahan penyebaran, melapor ke platform, dan menolak ajakan kekerasan mencegah eskalasi radikalisme. A, B, dan E menyebarkan kebencian; D pasif.")

_tkp("TKP-06", 907,
     "Seorang tokoh masyarakat menyampaikan ceramah yang menghina kelompok lain dan mengajak menolak Pancasila. Sikap Anda...",
     ["Ikut menyebarkan potongan ceramah tanpa konteks.",
      "Mendukung karena ia tokoh berpengaruh.",
      "Menyerang tokoh tersebut secara fisik.",
      "Mengumpulkan bukti dengan aman, melaporkan kepada aparat berwenang, dan mengajak warga berdialog secara santun.",
      "Membiarkan karena bukan urusan pribadi."],
     "D",
     "Pilihan D paling tepat (skor 5): dokumentasi aman, pelaporan resmi, dan ajakan dialog santun mencegah penyebaran paham radikal tanpa main hakim sendiri. A, B, dan C membahayakan; E membiarkan ancaman.")

_tkp("TKP-06", 908,
     "Seorang teman mulai menjauh dan sering membagikan konten radikal di media sosialnya. Sikap Anda...",
     ["Menghapus pertemanan tanpa penjelasan.",
      "Mengajaknya berdialog dengan empati, mendengarkan penyebabnya, menyarankan sumber kredibel dan kegiatan positif, serta melibatkan pihak berwenang bila ada ancaman keselamatan.",
      "Ikut membagikan kontennya agar viral.",
      "Mempermalukannya di depan teman lain.",
      "Mengabaikannya karena itu urusan pribadinya."],
     "B",
     "Pilihan B paling tepat (skor 5): pendekatan empatik disertai literasi kredibel dan tindakan tegas bila ada ancaman lebih efektif mencegah radikalisasi. A, D, dan E memutus atau mengabaikan; C menormalisasi konten.")

# Peta id -> soal kurasi untuk dipakai apply_curation
CURATED_QUESTIONS = {q["id"]: q for q in _CURATED}

CURATED_IDS = frozenset(CURATED_QUESTIONS)


def apply_curation(all_candidates: list[dict], taxonomy: dict) -> dict:
    """Terapkan penyelarasan 2026 ke daftar kandidat & taxonomy (in-place).

    Mengembalikan ringkasan perubahan untuk laporan build.
    """
    by_id = {q["id"]: q for q in all_candidates}
    summary = {"renamed_themes": 0, "patched_questions": 0, "tag_cleaned": 0, "curated_added": 0, "retired": 0}

    # 1) Nama tema + metadata aspek pada semua kandidat lama
    for q in all_candidates:
        meta = THEME_2026.get(q["theme_code"])
        if not meta:
            continue
        name, aspect_code, aspect_name, sub_aspect, _desc = meta
        if q.get("theme_name") != name:
            q["theme_name"] = name
        q["aspect_code"] = aspect_code
        q["aspect_name"] = aspect_name
        q["sub_aspect"] = sub_aspect

    # 2) Patch soal lama yang kedaluwarsa / perlu dirapikan
    for qid, patch in QUESTION_PATCHES.items():
        q = by_id.get(qid)
        if not q:
            continue
        q.update(patch)
        q["issues"] = [i for i in q.get("issues", []) if i in ("option_order_nonstandard",)]
        q["patched_2026"] = True
        summary["patched_questions"] += 1

    # 2b) Karantina soal lama yang tidak sesuai kisi-kisi 2026 / teks OCR rusak
    #     ke review (tidak dihapus agar raw_text tetap bisa diaudit).
    for q in all_candidates:
        if q["id"] in CURATED_IDS:
            continue
        reason = None
        if q["id"] in RETIRED_IDS_2026:
            reason = RETIRED_IDS_2026[q["id"]]
        elif q["theme_code"] in RETIRED_OLD_THEMES_2026:
            reason = "kurikulum_2026_tidak_ada"
        if not reason:
            continue
        was_ready = q.get("status") == "ready"
        q["status"] = "review"
        if reason not in q["issues"]:
            q["issues"].append(reason)
        q["retired_2026"] = True
        if was_ready:
            summary["retired"] += 1

    # 3) Bersihkan tag sumber di dalam stem/opsi/pembahasan (bukan raw_text)
    for q in all_candidates:
        if q["id"] in CURATED_IDS:
            continue
        for field in ("stem", "explanation"):
            text = q.get(field) or ""
            cleaned = _TAG_RE.sub("", text)
            cleaned = re.sub(r"[ \t]{2,}", " ", cleaned).strip()
            if cleaned != text:
                q[field] = cleaned
                summary["tag_cleaned"] += 1
        for key, opt in list(q["options"].items()):
            cleaned = _TAG_RE.sub("", opt).strip()
            if cleaned != opt:
                q["options"][key] = cleaned
                summary["tag_cleaned"] += 1

    # 4) Tambahkan soal kurasi orisinal yang belum ada
    for qid, cq in CURATED_QUESTIONS.items():
        if qid in by_id:
            continue
        meta = THEME_2026[cq["theme_code"]]
        name, aspect_code, aspect_name, sub_aspect, _desc = meta
        candidate = {
            "id": qid,
            "category": cq["category"],
            "theme_code": cq["theme_code"],
            "theme_name": name,
            "aspect_code": aspect_code,
            "aspect_name": aspect_name,
            "sub_aspect": sub_aspect,
            "type": cq["type"],
            "original_number": None,
            "stem": cq["stem"],
            "options": dict(cq["options"]),
            "answer": cq["answer"],
            "explanation": cq["explanation"],
            "source": dict(cq["source"]),
            "images": [],
            "image_details": [],
            "pages": [],
            "answer_match": {"status": "curated", "similarity": 1.0, "explanation_index": None},
            "issues": [],
            "confidence": cq["confidence"],
            "status": "ready",
            "raw_text": "",
            "curated_2026": True,
        }
        all_candidates.append(candidate)
        by_id[qid] = candidate
        summary["curated_added"] += 1

    # 5) Taxonomy: nama tema, aspek, framework, dan hitung ulang statistik tema
    taxonomy["framework"] = FRAMEWORK_2026
    for t in taxonomy.get("themes", []):
        meta = THEME_2026.get(t["code"])
        if meta:
            name, aspect_code, aspect_name, sub_aspect, desc = meta
            if t.get("name") != name:
                summary["renamed_themes"] += 1
            t["name"] = name
            t["aspect_code"] = aspect_code
            t["aspect_name"] = aspect_name
            t["sub_aspect"] = sub_aspect
            t["description"] = desc
        if t.get("mode") == "figural":
            continue
        rows = [q for q in all_candidates if q["theme_code"] == t["code"]]
        t["questions_total"] = len(rows)
        t["quiz_ready"] = sum(1 for q in rows if q["status"] == "ready")
        t["review"] = sum(1 for q in rows if q["status"] != "ready")
    return summary
