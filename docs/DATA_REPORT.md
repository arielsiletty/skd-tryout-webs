# Laporan Pembersihan Bank Soal

Digenerate: `2026-12-19T16:01:41`  
Sumber: `bank-data/extracted/bank_soal_clean.json` (514 halaman OCR)  
Script: `scripts/build_bank.py` (deterministik, stdlib saja)

## Ringkasan angka

| Kategori | Kandidat soal | Quiz-ready | Review |
|---|---:|---:|---:|
| TWK - Tes Wawasan Kebangsaan | 199 | 94 | 105 |
| TIU - Tes Intelegensia Umum | 268 | 116 | 152 |
| TKP - Tes Karakteristik Pribadi | 112 | 50 | 62 |
| **Total** | **579** | **260** | **319** |

- Pembahasan tidak cocok dengan blok soal mana pun: **71** (lihat `data/review-queue.json` → `unmatched_explanations`).
- Penyelarasan kisi-kisi SKD 2026 (KepmenPANRB Nomor 674 Tahun 2026): **38** soal orisinal baru, **2** soal lama diperbarui, **17** tema diganti nama/metadata, **118** tag sumber dirapikan dari teks soal/pembahasan.
- Set gambar figural manual: **12** set halaman (lihat `figural_manual_sets`).

## Rincian per tema

| Kode | Kategori | Tema | Halaman soal | Halaman pembahasan | Mode | Blok terdeteksi | Siap | Review | Pembahasan terdeteksi |
|---|---|---|---|---|---|---:|---:|---:|---:|
| TWK-01 | TWK | Empat Konsensus: Pancasila | 19–26 | 27–35 | auto | 23 | 15 | 8 | 26 |
| TWK-02 | TWK | Empat Konsensus: UUD NRI 1945 | 39–48 | 49–58 | auto | 29 | 10 | 19 | 30 |
| TWK-03 | TWK | Nasionalisme | 65–73 | 74–81 | auto | 24 | 10 | 14 | 24 |
| TWK-04 | TWK | Empat Konsensus: NKRI & Bhinneka Tunggal Ika | 89–97 | 98–105 | auto | 33 | 20 | 13 | 25 |
| TWK-05 | TWK | Integritas | 111–119 | 120–126 | auto | 24 | 10 | 14 | 22 |
| TWK-06 | TWK | Bela Negara | 130–138 | 139–148 | auto | 30 | 20 | 10 | 30 |
| TWK-07 | TWK | Bahasa Indonesia: Gagasan Utama | 154–160 | 161–164 | auto | 19 | 5 | 14 | 21 |
| TWK-08 | TWK | Bahasa Indonesia: Kalimat Efektif | 173–178 | 179–182 | auto | 17 | 4 | 13 | 21 |
| TIU-01 | TIU | Numerik: Berhitung (Pecahan & Desimal) | 190–194 | 195–201 | review | 21 | 6 | 15 | 27 |
| TIU-02 | TIU | Numerik: Perbandingan Kuantitatif (X & Y) | 204–210 | 211–220 | auto | 27 | 6 | 21 | 29 |
| TIU-03 | TIU | Verbal: Penalaran Induktif (Analogi) | 224–233 | 234–243 | auto | 62 | 42 | 20 | 60 |
| TIU-04 | TIU | Verbal: Analitis (Pola Kalimat) | 247–251 | 252–256 | auto | 18 | 12 | 6 | 19 |
| TIU-05 | TIU | Verbal: Silogisme | 263–270 | 271–282 | auto | 24 | 16 | 8 | 33 |
| TIU-06 | TIU | Numerik: Deret Angka (Pola Bilangan) | 285–290 | 291–297 | review | 32 | 6 | 26 | 34 |
| TIU-07 | TIU | Numerik: Perbandingan Kuantitatif (Senilai & Tak Senilai) | 300–306 | 307–321 | auto | 37 | 13 | 24 | 38 |
| TIU-08 | TIU | Figural: Penalaran Matriks | 326–332 | 333–345 | figural | 0 | 0 | 0 | 19 |
| TIU-09 | TIU | Figural: Serial & Analogi | 350–354 | 355–366 | figural | 0 | 0 | 0 | 19 |
| TIU-10 | TIU | Verbal: Analitis (Penalaran Analitis) | 370–378 | 379–391 | auto | 29 | 12 | 17 | 31 |
| TIU-11 | TIU | Numerik: Soal Cerita (Tabel & Data) | 393–400 | 401–407 | auto | 18 | 3 | 15 | 18 |
| TKP-01 | TKP | Pelayanan Publik | 412–418 | 419–428 | auto | 17 | 11 | 6 | 18 |
| TKP-02 | TKP | Profesionalisme | 431–437 | 438–447 | auto | 21 | 8 | 13 | 18 |
| TKP-03 | TKP | Jejaring Kerja | 448–453 | 454–462 | auto | 19 | 9 | 10 | 16 |
| TKP-04 | TKP | Adaptasi terhadap Perkembangan TIK | 464–469 | 470–478 | auto | 23 | 9 | 14 | 12 |
| TKP-05 | TKP | Sosial Budaya | 480–486 | 487–496 | auto | 15 | 6 | 9 | 15 |
| TKP-06 | TKP | Anti Radikalisme | 498–503 | 504–513 | auto | 17 | 7 | 10 | 14 |

## Temuan kualitas OCR & penanganannya

Penghitung isu pada kandidat soal (satu soal bisa punya >1 isu):

| Isu | Jumlah | Arti |
|---|---:|---|
| `no_source_tag` | 237 | Tag sumber (mis. TIU SKD 2025) tidak ditemukan |
| `explanation_has_bad_symbols` | 155 | Pembahasan mengandung simbol aneh |
| `missing_options` | 140 | Tidak semua opsi A–E terbaca |
| `answer_missing` | 64 | Tidak ada pembahasan yang cocok secara mirip-token |
| `answer_low_confidence` | 61 | Pembahasan cocok tetapi kemiripan rendah - cek ulang |
| `many_short_garbled_tokens` | 52 | Banyak token pendek tak lazim (gejala OCR/kolom) |
| `option_order_nonstandard` | 51 | Urutan opsi tidak A-B-C-D-E |
| `option_contains_exam_tag` | 50 | Opsi memuat tag sumber soal lain - opsi/soal bercampur |
| `option_too_long` | 44 | Opsi > 380 karakter - kemungkinan bercampur teks lain |
| `short_stem` | 30 | Batang soal terlalu pendek (TIU < 6, kategori lain < 20 karakter) |
| `option_has_question_mark` | 28 | Opsi mengandung '?' - kemungkinan stem soal lain ikut masuk |
| `stem_source_not_at_end` | 15 | Tag sumber diikuti teks lagi - dua soal menyatu |
| `option_contains_option_marker` | 14 | Opsi memuat penanda opsi lain (A./B./...) |
| `short_option` | 13 | Ada opsi < 2 karakter |
| `stem_has_embedded_source` | 11 | Tag sumber lain tersisa di tengah batang soal - dua soal menyatu |
| `header_residue` | 11 | Sisa header/tema hari di dalam teks |
| `bad_symbols` | 10 | Ada karakter aneh (|, �, @, dll.) |
| `stem_starts_garbled` | 10 | Batang soal diawali potongan huruf/angka rusak |
| `stem_leftover_fragments` | 9 | Potongan opsi soal sebelumnya menumpuk di batang soal |
| `stem_contains_second_question_start` | 7 | Ada awal soal bernomor lain di dalam batang soal |
| `stem_contains_option_markers` | 6 | Penanda opsi (A./B./...) muncul di batang soal |
| `stem_starts_with_source_fragment` | 4 | Batang soal diawali potongan tag sumber |
| `multiple_question_marks` | 2 | Batang soal punya >1 tanda tanya - kemungkinan dua soal tergabung |
| `scattered_letters` | 1 | Huruf lepas berderet (gejala kolom/OCR) |

### Batasan yang diketahui

- **Figural 9 Kotak (TIU-08) & Figural (TIU-09)** sepenuhnya berbasis gambar; OCR teks hanya berupa potongan huruf acak. Tidak dimasukkan ke bank teks; gambar per halaman dikumpulkan di `review-queue.json` → `figural_manual_sets` (biasanya 6 gambar per soal: 5 opsi + 1 gambar soal) untuk dikelompokkan manual.
- **Pecahan & Desimal (TIU-01)** dan **Pola Bilangan (TIU-06)** memiliki rumus/pecahan yang hancur oleh OCR. Semua kandidatnya masuk review; sebagian soal cerita masih terbaca utuh dan bisa diselamatkan manual.
- **TKP**: explanation memuat alasan & skor tiap opsi dalam teks, tetapi belum dipecah menjadi skor per opsi. `answer` = opsi dengan "Pilihan terbaik adalah X". Sebagian pembahasan TKP-04 (soal 13–19) hilang/tidak terbaca.
- **Tabel (TIU-11)** dan **Hubungan X dan Y (TIU-02)**: gambar tabel/diagram dilampirkan ke soal berdasarkan halaman; gambar kecil (<40 px sisi terpanjang, umumnya badge/guntingan OCR) dibuang saat pelampiran.
- **TKP-03** batas halaman pembahasan diperpanjang ke 454–463 karena halaman 463 masih memuat pembahasan soal terakhir.
- Kualitas teks OCR bervariasi; `quiz-ready` berarti lolos pemeriksaan heuristik (lengkap 5 opsi, ada jawaban cocok, tidak ada gejala noise berat), **bukan** jaminan bebas typo. Disarankan spot-check 10–20 soal per tema sebelum rilis.
- **Sanitasi merek**: seluruh nama bimbel/merek/domain non-SKD pada batang soal, opsi, dan pembahasan (mis. "Privat Al Faiz", "Trik Alfaiz", "www.detik.com", "Kompas.com", "youtube") diganti menjadi **"Flipflop"** (40 penggantian pada run ini). `raw_text` tetap menyimpan teks OCR asli hanya untuk audit internal dan tidak boleh ditampilkan di UI. Gambar soal yang dilampirkan ke bank adalah potongan tabel/diagram (bukan halaman penuh ber-header buku); set gambar figural manual adalah halaman penuh dan perlu di-crop saat kurasi.

## Aset gambar

- Total file PNG disalin ke `data/assets/images/`: **1267**
- Direferensikan JSON mentah: **1267** (hilang: 0, yatim: 0)
- unassigned: **1011**
- attached_to_question: **23**
- figural_manual: **233**

Gambar yang tidak terpakai adalah gambar di halaman materi, header/dekorasi, badge nomor, atau pembahasan. Semua tetap disalin dan dicatat di `data/parse-report.json`.

## Struktur data keluaran

```
data/
├── quiz-ready.json      # subset siap pakai untuk battle 1v1 (schema bersih)
├── questions.json       # semua kandidat + status, isu, halaman, raw_text
├── review-queue.json    # kandidat review, pembahasan tak cocok, set figural manual
├── taxonomy.json        # kategori & tema + jumlah + rentang halaman
├── parse-report.json    # statistik + status penggunaan 1267 gambar
└── assets/images/       # seluruh PNG (nama asli dipertahankan)
```

### Schema satu soal di `quiz-ready.json`

```json
{
  "id": "TWK-01-Q001",
  "category": "TWK",
  "theme_code": "TWK-01",
  "theme_name": "Empat Konsensus: Pancasila",
  "aspect_code": "TWK-ASP-04",
  "aspect_name": "Empat Konsensus Kebangsaan",
  "sub_aspect": "Pancasila",
  "type": "multiple_choice",
  "stem": "Pancasila berfungsi sebagai dasar negara dan landasan dalam penyelenggaraan kehidupan berbangsa. Salah satu peran utamanya adalah memperkuat persatuan bangsa yang multikultural. Dalam konteks ini, bagaimana Pancasila sebagai r negara mewujudkan persatuan dalam keberagaman?",
  "options": {
    "A": "Membangun kesadaran tentang pentingnya toleransi melalui nilai-nilai luhur kebangsaan",
    "B": "Memberikan pedoman perbedaan",
    "C": "Menjadi acuan dalam pembentukan kebijakan yang mengatur kehidupan bernegara berdasarkan nilai keadilan dan persa,",
    "D": "Menanamkan nilai moral dalam perilaku warga negara untuk menciptakan harmoni sosial",
    "E": "Mengarahkan pembangun keadilan sosial perilaku masyarakat untuk menghormati hn nasional agar menjunjung tinggi prinsip"
  },
  "answer": "C",
  "explanation": "Jawaban yang tepat adalah menjadi acuan dalam pembentukan kebijakan yang mengatur kehidupan bernegara berdasarkan nilai keadilan dan persatuan. Sebagai dasar negara, Pancasila berfungsi memastikan bahwa setiap kebijakan dan peraturan yang dibuat mencerminkan nilai-nilai persatuan dan keadilan. Hal ini penting untuk menjaga keharmonisan dalam masyarakat yang multikultural. Dengan landasan ini, pemerintah dapat menyusun kebijakan yang menghormati keberagaman sekaligus memperkuat persatuan bangsa. Opsi A, membangun kesadaran tentang pentingnya toleransi, lebih relevan dengan penerapan nila nilai moral dalam masyarakat. Ops B, memberikan pedoman bagi perilaku masyarakat, mencerminkan fungsi Pancasila sebagai pandangan hidup, bukan dasar negara. Opsi D, menana mkan nilai moral, terkait dengan pendidikan karakter, sedangkan opsi E, mengarahkan pembangunan nasional, lebih berfokus pada fungsi Pancasila sebagai pedoman pembangunan, bukan sebagai dasar negara.",
  "source": null,
  "images": [],
  "confidence": 0.9
}
```
