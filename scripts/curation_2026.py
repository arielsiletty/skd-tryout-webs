#!/usr/bin/env python3
"""
curation_2026.py - penyelarasan bank soal Flipflop dengan kisi-kisi SKD terbaru
(KepmenPANRB Nomor 674 Tahun 2026 tentang Mekanisme Seleksi Pengadaan PNS dan
Nilai Ambang Batas Seleksi Kompetensi Dasar Tahun Anggaran 2026).

Prinsip:
- Kode tema lama (TWK-01..08, TIU-01..11, TKP-01..06) DIPERTAHANKAN agar kontrak
  data/DB tidak pecah; nama tema, aspek, dan sub-aspek dipetakan ke kisi-kisi 2026.
- Soal lama yang masih relevan dipertahankan; yang perlu dirapikan/diperbarui diberi patch.
- 38 soal orisinal baru (deterministik, ditulis khusus) mengisi celah kisi-kisi 2026:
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
    "TIU-03": ("Verbal: Penalaran Induktif (Analogi)", "TIU-ASP-01", "Verbal", "Penalaran Induktif", "Analogi kata dan kalimat serta penarikan pola umum dari fakta."),
    "TIU-04": ("Verbal: Analitis (Pola Kalimat)", "TIU-ASP-01", "Verbal", "Analitis", "Kesepadanan pola kalimat dan ketepatan struktur."),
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

# ── TIU-03 - Penalaran Induktif (Analogi) ──────────────────────────────────
_q("TIU-03", 901,
   "PETANI : PADI = NELAYAN : ...",
   ["PERAHU", "IKAN", "LAUT", "JALA", "PANTAI"],
   "B",
   "Jawaban yang tepat adalah B. Petani bekerja menghasilkan padi, sedangkan nelayan bekerja menangkap ikan. Perahu, laut, jala, dan pantai adalah alat atau tempat, bukan hasil pekerjaan.")

_q("TIU-03", 902,
   "JAM : WAKTU = TERMOMETER : ...",
   ["PANAS", "CUACA", "SUHU", "DERAJAT", "AIR"],
   "C",
   "Jawaban yang tepat adalah C. Jam adalah alat untuk mengukur waktu, sedangkan termometer adalah alat untuk mengukur suhu. Derajat adalah satuan, bukan besaran yang diukur.")

_q("TIU-03", 903,
   "Manakah kata yang tidak sekelompok dengan kata lainnya?",
   ["MAWAR", "MELATI", "ANGGREK", "BAMBU", "TULIP"],
   "D",
   "Jawaban yang tepat adalah D. Mawar, melati, anggrek, dan tulip adalah bunga hias, sedangkan bambu adalah jenis rumput berbatang keras yang termasuk kelompok tumbuhan berbeda.")

_q("TIU-03", 904,
   "Tiga pengiriman terakhir melalui ekspedisi A tiba tepat waktu. Simpulan induktif yang paling masuk akal adalah...",
   ["Semua pengiriman ekspedisi A pasti selalu tepat waktu.",
    "Ekspedisi A cenderung tepat waktu, tetapi belum tentu selalu demikian.",
    "Ekspedisi A tidak pernah terlambat sepanjang masa.",
    "Ekspedisi lain pasti lebih lambat daripada ekspedisi A.",
    "Pengiriman berikutnya dijamin tiba lebih cepat."],
   "B",
   "Jawaban yang tepat adalah B. Penalaran induktif menarik simpulan umum yang bersifat kemungkinan (probabilistik) berdasarkan sejumlah pengamatan, bukan kepastian mutlak. Opsi A, C, D, dan E melompati bukti atau terlalu pasti.")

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
   "Hasil dari 4,5 : 0,15 adalah...",
   ["0,3", "3", "30", "300", "675"],
   "C",
   "Jawaban yang tepat adalah C. 4,5 : 0,15 = 450 : 15 = 30 (kalikan pembilang dan penyebut dengan 100).")

_q("TIU-01", 905,
   "Urutan pecahan berikut dari yang terbesar ke terkecil adalah...",
   ["2/3 ; 70% ; 0,65 ; 5/8", "70% ; 2/3 ; 0,65 ; 5/8", "70% ; 0,65 ; 2/3 ; 5/8", "2/3 ; 0,65 ; 70% ; 5/8", "5/8 ; 0,65 ; 2/3 ; 70%"],
   "B",
   "Jawaban yang tepat adalah B. Ubah ke desimal: 70% = 0,70; 2/3 ≈ 0,667; 0,65 = 0,65; 5/8 = 0,625. Urutan terbesar ke terkecil: 70%; 2/3; 0,65; 5/8.")

_q("TIU-01", 906,
   "Hasil dari (1/2 + 1/3) : 5/6 adalah...",
   ["1/6", "5/6", "1", "6/5", "2"],
   "C",
   "Jawaban yang tepat adalah C. 1/2 + 1/3 = 5/6, sehingga (5/6) : (5/6) = 1.")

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

# Peta id -> soal kurasi untuk dipakai apply_curation
CURATED_QUESTIONS = {q["id"]: q for q in _CURATED}

CURATED_IDS = frozenset(CURATED_QUESTIONS)


def apply_curation(all_candidates: list[dict], taxonomy: dict) -> dict:
    """Terapkan penyelarasan 2026 ke daftar kandidat & taxonomy (in-place).

    Mengembalikan ringkasan perubahan untuk laporan build.
    """
    by_id = {q["id"]: q for q in all_candidates}
    summary = {"renamed_themes": 0, "patched_questions": 0, "tag_cleaned": 0, "curated_added": 0}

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
