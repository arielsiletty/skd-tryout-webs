#!/usr/bin/env python3
"""
build_bank.py - mengubah hasil OCR mentah (bank_soal_clean.json) menjadi bank soal
yang rapi dan siap dipakai aplikasi.

Prinsip:
- Deterministik, hanya stdlib Python.
- Teks mentah tidak dibuang: setiap kandidat menyimpan `raw_text` dan nomor halaman.
- Tidak mengarang jawaban: jawaban hanya diisi bila berhasil dicocokkan dengan
  bagian Pembahasan (alignment mirip-token + urutan halaman).
- Semua keraguan diberi flag -> masuk review-queue, bukan quiz-ready.

Output utama ada di folder `data/` dan laporan di `docs/DATA_REPORT.md`.
"""

from __future__ import annotations

import json
import math
import re
import shutil
import struct
import sys
import unicodedata
import hashlib
import datetime as dt
from collections import Counter, OrderedDict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from curation_2026 import CURATED_IDS, FRAMEWORK_2026, apply_curation  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SRC_JSON = ROOT / "bank-data" / "extracted" / "bank_soal_clean.json"
SRC_IMG_DIR = ROOT / "bank-data" / "extracted" / "images"
OUT = ROOT / "data"
OUT_IMG_DIR = OUT / "assets" / "images"
DOCS = ROOT / "docs"

# ---------------------------------------------------------------------------
# Taksonomi & rentang halaman
# (kode, kategori, nama tema, halaman_soal_awal, halaman_soal_akhir,
#  halaman_pembahasan_awal, halaman_pembahasan_akhir, mode)
# mode: "auto"   -> boleh masuk quiz-ready bila lolos pemeriksaan
#       "review" -> selalu review (rumus/pecahan banyak rusak karena OCR)
#       "figural"-> soal berbasis gambar, dikeluarkan dari bank teks
# ---------------------------------------------------------------------------
THEMES = [
    ("TWK-01", "TWK", "Implementasi Pancasila", 19, 26, 27, 35, "auto"),
    ("TWK-02", "TWK", "Implementasi UUD 1945", 39, 48, 49, 58, "auto"),
    ("TWK-03", "TWK", "Nasionalisme", 65, 73, 74, 81, "auto"),
    ("TWK-04", "TWK", "Pilar NKRI", 89, 97, 98, 105, "auto"),
    ("TWK-05", "TWK", "Integritas", 111, 119, 120, 126, "auto"),
    ("TWK-06", "TWK", "Bela Negara", 130, 138, 139, 148, "auto"),
    ("TWK-07", "TWK", "Gagasan Utama", 154, 160, 161, 164, "auto"),
    ("TWK-08", "TWK", "Kalimat Efektif", 173, 178, 179, 182, "auto"),
    ("TIU-01", "TIU", "Pecahan dan Desimal", 190, 194, 195, 201, "review"),
    ("TIU-02", "TIU", "Hubungan X dan Y", 204, 210, 211, 220, "auto"),
    ("TIU-03", "TIU", "Analogi Kata dan Kalimat", 224, 233, 234, 243, "auto"),
    ("TIU-04", "TIU", "Pola Kalimat", 247, 251, 252, 256, "auto"),
    ("TIU-05", "TIU", "Silogisme", 263, 270, 271, 282, "auto"),
    ("TIU-06", "TIU", "Pola Bilangan", 285, 290, 291, 297, "review"),
    ("TIU-07", "TIU", "Perbandingan Senilai dan Tak Senilai", 300, 306, 307, 321, "auto"),
    ("TIU-08", "TIU", "Figural 9 Kotak", 326, 332, 333, 345, "figural"),
    ("TIU-09", "TIU", "Figural", 350, 354, 355, 366, "figural"),
    ("TIU-10", "TIU", "Penalaran Analitis", 370, 378, 379, 391, "auto"),
    ("TIU-11", "TIU", "Tabel", 393, 400, 401, 407, "auto"),
    ("TKP-01", "TKP", "Pelayanan Publik", 412, 418, 419, 428, "auto"),
    ("TKP-02", "TKP", "Profesionalisme", 431, 437, 438, 447, "auto"),
    ("TKP-03", "TKP", "Jejaring Kerja", 448, 453, 454, 462, "auto"),
    ("TKP-04", "TKP", "Teknologi Informasi dan Komunikasi", 464, 469, 470, 478, "auto"),
    ("TKP-05", "TKP", "Sosial Budaya", 480, 486, 487, 496, "auto"),
    ("TKP-06", "TKP", "Anti Radikalisme", 498, 503, 504, 513, "auto"),
]

CATEGORY_NAMES = {
    "TWK": "Tes Wawasan Kebangsaan",
    "TIU": "Tes Intelegensia Umum",
    "TKP": "Tes Karakteristik Pribadi",
}

# Tema yang gambarnya benar-benar bagian dari soal (bukan guntingan badge/header OCR)
IMAGE_THEMES = {"TIU-02", "TIU-04", "TIU-10", "TIU-11"}
# Ambang ukuran gambar minimum (px) agar potongan kecil (badge angka, coretan) diabaikan
MIN_IMG_SIDE = 40

# ---------------------------------------------------------------------------
# Teks & token
# ---------------------------------------------------------------------------

STOPWORDS = set(
    """yang dan dengan untuk pada dalam dari adalah atau ini itu tidak akan dapat oleh
    sebagai juga karena agar saat jika maka serta telah sudah lebih para setiap sebuah
    seorang anda saya kami kita mereka dia ia nya pun ke di se bahwa adanya secara
    terhadap antara bagi tanpa harus bisa hanya masih belum pernah sangat paling lain
    lainnya tersebut hal seperti tentang luar atas bawah melalui dilakukan melakukan
    merupakan yaitu yakni supaya sehingga sedangkan namun tetapi melainkan bahkan oleh
    sebab kita kamu kalian nya lah kah dong sih deh kok""" .split()
)


def normalize_unicode(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)
    repl = {
        "\u2018": "'", "\u2019": "'", "\u201c": '"', "\u201d": '"',
        "\u2013": "-", "\u2014": "-", "\u2026": "...", "\u00a0": " ",
        "\ufeff": "", "\u200b": "", "\u00ad": "",
    }
    for k, v in repl.items():
        text = text.replace(k, v)
    return text


def squash(s: str) -> str:
    return re.sub(r"[ \t]+", " ", s).strip()


# ---------------------------------------------------------------------------
# Sanitasi merek / nama non-SKD -> "Flipflop"
# ---------------------------------------------------------------------------
# Buku sumber memuat branding bimbel & tautan/sosial media di beberapa soal,
# opsi, dan pembahasan (mis. "Privat Al Faiz", "Trik Alfaiz", "www.detik.com").
# Semua nama merek/domain yang tidak menyangkut materi SKD diganti "Flipflop"
# agar bank soal bersih untuk situs Flipflop. `raw_text` tetap menyimpan versi asli
# untuk audit.
BRAND_REPLACEMENTS = {
    "brand_replacements": 0,
}

_BRAND_RULES: list[tuple[re.Pattern, str]] = [
    # handle sosial media lebih dulu (frasa utuh)
    (re.compile(r"akun\s+(?:instagram|tiktok|youtube|facebook|twitter)\s+@[A-Za-z0-9_.]+", re.I), "akun Flipflop"),
    # varian nama bimbel (termasuk hasil OCR rusak)
    (re.compile(r"(?:https?://)?(?:casn\.)?privat\s*alfaiz(?:\.id)?(?:/\S*)?", re.I), "Flipflop"),
    (re.compile(r"(?:casn\.)?privat\s*al\s*faiz(?:\.id)?(?:/\S*)?", re.I), "Flipflop"),
    (re.compile(r"privat\s*al\s*faiz", re.I), "Flipflop"),
    (re.compile(r"\b(?:privatalfaiz|privataltaiz|privaratfatzid|privataltai[z2])\b", re.I), "Flipflop"),
    (re.compile(r"\bal\s*faiz\b", re.I), "Flipflop"),
    (re.compile(r"\balfaiz\b", re.I), "Flipflop"),
    (re.compile(r"\byfal\s+faiz\b", re.I), "Flipflop"),
    (re.compile(r"\bfaiz\.education\b", re.I), "Flipflop"),
    (re.compile(r"\baf\.edukasi\b", re.I), "Flipflop"),
    # domain / URL umum
    (re.compile(r"https?://\S+", re.I), "Flipflop"),
    (re.compile(r"www\.[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+(?:/\S*)?", re.I), "Flipflop"),
    (re.compile(r"\b[a-z0-9-]+\.(?:com|id|net|org|co|co\.id|ac\.id|go\.id|sch\.id)\b(?:/\S*)?", re.I), "Flipflop"),
    # platform / situs lain yang disebut sebagai merek
    (re.compile(r"\b(?:youtube|instagram|tiktok|facebook|twitter|telegram|whatsapp|shopee|tokopedia|lazada|kompas(?:\.com)?|detik(?:\.com)?)\b", re.I), "Flipflop"),
]


def sanitize_brand(text: str) -> str:
    """Ganti merek/domain non-SKD dengan 'Flipflop'. Mengembalikan teks bersih."""
    if not text:
        return text
    out = text
    for rx, repl in _BRAND_RULES:
        out, n = rx.subn(repl, out)
        if n:
            BRAND_REPLACEMENTS["brand_replacements"] += n
    if out != text:
        # rapikan spasi ganda / spasi sebelum tanda baca yang muncul akibat penggantian
        out = re.sub(r"[ \t]{2,}", " ", out)
        out = re.sub(r"\s+([,.;:!?])", r"\1", out)
        out = re.sub(r"\(\s*Flipflop\s*\)", "(Flipflop)", out)
        out = re.sub(r"(?:Flipflop\s*){2,}", "Flipflop", out)
        out = out.strip()
    return out


def token_set(s: str) -> set[str]:
    words = re.findall(r"[a-z]{4,}", s.lower())
    return {w for w in words if w not in STOPWORDS}


def content_tokens(s: str) -> list[str]:
    return [w for w in re.findall(r"[a-zA-Z]{4,}", s) if w.lower() not in STOPWORDS]


# ---------------------------------------------------------------------------
# Pembersihan halaman & baris header/footer
# ---------------------------------------------------------------------------

PAGE_MARK_RE = re.compile(r"^<<<PAGE (\d+)>>>$")


OPTION_PREFIX_RE = re.compile(r"^[A-E]\s*[\.\,\:\;\)]")


def is_noise_line(s: str) -> bool:
    """Baris header/footer/nomor halaman yang bukan bagian soal.

    Sengaja konservatif: hanya membuang pola header yang khas, supaya kalimat soal
    yang kebetulan diawali kata "Pancasila", "Tabel", dsb. tidak ikut terhapus.
    """
    up = s.upper().strip()
    if not up:
        return True
    if OPTION_PREFIX_RE.match(up):
        return False  # baris opsi tidak pernah dianggap header
    if re.search(r"\bTEMA\b", up) and len(s) < 85:
        return True
    if re.search(r"\b(SOAL|PEMBAHASAN)\b", up) and len(s) < 65:
        # "SOAL ..." sebagai judul bagian (bukan kalimat soal yang panjang)
        if re.match(r"^(?:\W*\d+\W*)?\|?\s*(?:SOAL|PEMBAHASAN|PEMBAHASA)\b", up):
            return True
    if re.match(r"^\W*\d{1,3}\W*$", s) and len(s) <= 6:
        return True
    if len(s) <= 2:
        return True
    if re.fullmatch(r"[|\s/\\\-\.,:;'`_~=*]+", s):
        return True
    # Running header dengan nomor halaman menempel, mis. "12|Implementas",
    # "asi UUD 1945 |35", "MA 3 Nasionalisme/|57", "Desimal|183"
    if len(s) <= 45:
        if re.match(r"^\W*\d{1,3}\s*[|/]\s*[A-Za-z][A-Za-z ]{2,}$", s):
            return True
        if re.search(r"[|/]\s*\d{1,3}\W*$", s) and len(s) <= 36 and re.search(r"[A-Za-z]{3,}", s):
            if not re.search(r"(?i)\b(rp|tahun|orang|jam|hari|km|kg|liter|persen)\b", s):
                return True
    # Judul bagian HURUF KAPITAL pendek tanpa tanda baca akhir
    if len(s) <= 45 and up == s and re.fullmatch(r"[A-Z0-9 &/\-\.\|]+", up):
        if sum(c.isalpha() for c in up) >= 4 and not s.endswith((".", "?", "!")):
            return True
    if re.fullmatch(r"(?i)(TWK|TIU|TKP|SKD|CPNS|TEMA)[\s\-/|]*", s):
        return True
    return False


def get_theme_pages(data, theme):
    code, cat, name, sa, sb, pa, pb, mode = theme
    out_pages = []
    for p in range(sa, sb + 1):
        raw = normalize_unicode(data[p - 1]["isi_soal_ocr"])
        lines = []
        for ln in raw.split("\n"):
            s = ln.replace("\t", " ").strip()
            if not s:
                continue
            if is_noise_line(s):
                continue
            lines.append((p, s))
        out_pages.extend(lines)
    return out_pages


# ---------------------------------------------------------------------------
# Parser blok soal
# ---------------------------------------------------------------------------

INLINE_MARK_RE = re.compile(r"(?:(?<=^)|(?<=\s))([A-E])\s*[\.\,\:\;\)]\s*")
START_MARK_RE = re.compile(r"^\s*\|?\s*([A-E])\s*[\.\,\:\;\)]\s*(.*)$")
GLYPH_START_RE = re.compile(r"^\s*\|?\s*(CC|DD|FE|CE|CD|CF|FF|€|€E|€C)\s*[\.\,\:\;]\s*(.*)$")
GLYPH_MAP = {"CC": "C", "DD": "D", "FE": "E", "CE": "C", "CD": "C", "CF": "C",
             "FF": "E", "€": "C", "€E": "E", "€C": "C"}
# "A13" -> A. 13 (OCR menghilangkan titik)
NODOT_START_RE = re.compile(r"^\s*\|?\s*([A-E])(\d.*)$")
NUM_STEM_RE = re.compile(r"^\s*\|?\s*(\d{1,2})\s*[\.\),]\s+")
NUM_STEM_LOOSE_RE = re.compile(r"^\s*\|?\s*(\d{1,2})\s*[\.\),](?:\s+|$)")


def parse_option_line(s: str):
    """Kembalikan list (huruf, isi) bila baris diawali penanda opsi; jika tidak, None."""
    m = START_MARK_RE.match(s)
    if m:
        ms = list(INLINE_MARK_RE.finditer(s))
        # Hanya pecah inline jika ada >=2 penanda dan penanda pertama di awal baris
        if len(ms) >= 2 and ms[0].start() <= 2:
            segs = []
            for i, mm in enumerate(ms):
                st = mm.end()
                en = ms[i + 1].start() if i + 1 < len(ms) else len(s)
                segs.append((mm.group(1), s[st:en].strip()))
            return segs
        return [(m.group(1), m.group(2).strip())]
    m = GLYPH_START_RE.match(s)
    if m:
        letter = GLYPH_MAP.get(m.group(1))
        if letter:
            return [(letter, m.group(2).strip())]
    m = NODOT_START_RE.match(s)
    if m:
        return [(m.group(1), m.group(2).strip())]
    # "B akan mengklarifikasi ..." (huruf opsi tanpa titik, diikuti kata huruf kecil)
    m = re.match(r"^\s*\|?\s*([A-E])\s+(?=[a-z])(.*)$", s)
    if m:
        return [(m.group(1), m.group(2).strip())]
    # huruf opsi berdiri sendiri di satu baris ("E")
    m = re.match(r"^\s*\|?\s*([A-E])\s*$", s)
    if m:
        return [(m.group(1), "")]
    return None


def looks_like_stem_start(s: str) -> bool:
    # buang pipa/penanda daftar/ tanda baca di awal baris (mis. "|. Anda adalah ...", "» Ia ...")
    t = re.sub(r"^[\W_]+", "", s).strip()
    if not t:
        return False
    if NUM_STEM_RE.match(s) or NUM_STEM_LOOSE_RE.match(s):
        # "1. xxx" atau "2." -> awal soal baru
        return True
    if re.match(r"^(Rp|USD|Km|Kg|Cm|Mm|Th|Tgl)\b", t):
        return False
    # Kalimat baru umumnya diawali kata kapital, termasuk kata 2 huruf seperti "Di", "Ke", "Ia".
    if re.match(r"^[A-Z][a-zA-Z]{1,}\b", t):
        return True
    return False


def split_tail(tail):
    """Pisahkan ekor setelah opsi E menjadi (lanjutan_E, token_stem_berikutnya).
    tail = list of (page, line)."""
    if not tail:
        return [], []
    # 1) nomor soal eksplisit
    for i, (p, s) in enumerate(tail):
        if NUM_STEM_RE.match(s) or NUM_STEM_LOOSE_RE.match(s):
            return tail[:i], tail[i:]
    # 2) baris pertama yang tampak seperti awal kalimat baru
    for i, (p, s) in enumerate(tail):
        if looks_like_stem_start(s):
            return tail[:i], tail[i:]
    return tail, []


def segment_theme(theme, data):
    """Segmentasi halaman soal menjadi kandidat blok soal (belum punya jawaban)."""
    code, cat, name, sa, sb, pa, pb, mode = theme
    tokens = get_theme_pages(data, theme)  # list (page, line)

    def is_a_start(s: str) -> bool:
        m = START_MARK_RE.match(s)
        if m and m.group(1) == "A":
            return True
        m = NODOT_START_RE.match(s)
        if m and m.group(1) == "A":
            return True
        return False

    a_idx = [i for i, (p, s) in enumerate(tokens) if is_a_start(s)]
    if not a_idx:
        return []
    pre_tokens = tokens[: a_idx[0]]

    blocks = []
    for bi, start in enumerate(a_idx):
        end = a_idx[bi + 1] if bi + 1 < len(a_idx) else len(tokens)
        blocks.append(tokens[start:end])

    out = []
    pending_stem = list(pre_tokens)

    for seg in blocks:
        stem_tokens = list(pending_stem)
        options = OrderedDict()
        opt_pages = {}
        current = None
        e_seen = False
        tail = []

        in_tail = False
        # precompute: apakah masih ada penanda opsi setelah indeks tertentu
        marker_after = [False] * (len(seg) + 1)
        has_marker = False
        for k in range(len(seg) - 1, -1, -1):
            marker_after[k] = has_marker
            if parse_option_line(seg[k][1]) is not None:
                has_marker = True

        for idx, (page, s) in enumerate(seg):
            parsed = None if in_tail else parse_option_line(s)
            if parsed:
                for letter, content in parsed:
                    content = content.strip()
                    if letter in options:
                        if content:
                            options[letter] = (options[letter] + " " + content).strip()
                        opt_pages[letter].add(page)
                    else:
                        options[letter] = content
                        opt_pages[letter] = {page}
                    current = letter
                    if letter == "E":
                        e_seen = True
                continue
            # baris tanpa penanda opsi
            if current is None:
                # teks sebelum opsi pertama di dalam blok -> bagian stem
                stem_tokens.append((page, s))
            elif in_tail:
                tail.append((page, s))
            else:
                opt_text = options.get(current, "").strip()
                # Baris ini dianggap awal soal berikutnya (bukan lanjutan opsi) bila:
                # - opsi sekarang sudah berisi (kalau kosong, pasti lanjutannya), dan
                # - tidak ada penanda opsi tersisa di blok ini (kalau ada, baris ini
                #   hanyalah pembuka opsi yang hurufnya hilang), dan
                # - bentuknya seperti awal kalimat/nomor soal.
                if opt_text and not marker_after[idx] and looks_like_stem_start(s):
                    in_tail = True
                    tail.append((page, s))
                else:
                    options[current] = (options[current] + " " + s).strip()
                    opt_pages[current].add(page)

        next_stem = tail

        # ---- stem & nomor soal ----
        stem_lines = [s for _, s in stem_tokens]
        # buang token header yang lolos (mis. judul "SOAL FIGURAL")
        stem_pages = sorted({p for p, _ in stem_tokens})
        raw_stem = " ".join(stem_lines)
        raw_stem = squash(raw_stem)
        raw_stem = re.sub(r"^\|\s*", "", raw_stem)
        number = None
        m = NUM_STEM_RE.match(raw_stem) or NUM_STEM_LOOSE_RE.match(raw_stem)
        if m:
            number = int(m.group(1))
            raw_stem = raw_stem[m.end():].strip()
        else:
            # sisa penomoran rusak seperti "|. " atau ". "
            raw_stem = re.sub(r"^[\|\.\s]+", "", raw_stem).strip()

        # ---- source tag, mis. "(TIU SKD 2025)", "(TTU SKD 2025)", "(FLV SKD 2024)" ----
        source = None
        source_trailing = ""
        src_ms = list(re.finditer(
            r"\(\s*([A-Z]{2,4})\s+([A-Z]{2,5})\s*(?:20)?(\d{2})\s*\)", raw_stem
        ))
        if not src_ms:
            src_ms = list(re.finditer(
                r"\(\s*([A-Z]{2,4})\s*([A-Z]{2,5})\s+(20\d{2}|19\d{2})\s*\)", raw_stem
            ))
        if src_ms:
            sm = src_ms[-1]
            exam = sm.group(2)
            year = sm.group(3)
            if len(year) == 2:
                year = "20" + year
            raw_src = sm.group(0)
            source = {
                "tag": f"{cat} {exam} {year}",
                "exam": exam,
                "year": int(year) if str(year).isdigit() else None,
                "raw": raw_src,
            }
            # simpan teks setelah tag sumber untuk mendeteksi dua soal yang menyatu
            source_trailing = squash(raw_stem[sm.end():]).strip(" .,;:-()")
            # buang tag sumber dari batang soal (hanya kemunculan terakhir di ujung / tengah)
            raw_stem = (raw_stem[: sm.start()] + " " + raw_stem[sm.end():]).strip()

        raw_stem = squash(raw_stem)
        # pipa "|" dari garis kolom/tabel OCR bukan bagian kalimat soal
        raw_stem = raw_stem.replace("|", " ")
        # buang sisa tanda hubung / titik dua menggantung
        raw_stem = re.sub(r"\s+([,.;:])", r"\1", raw_stem)
        raw_stem = squash(raw_stem).strip(" -–-")
        # nomor soal longgar yang baru terlihat setelah pembersihan (mis. "3, Anda ...")
        m = re.match(r"^(\d{1,2})\s*[\.\),]\s+", raw_stem)
        if m and number is None:
            number = int(m.group(1))
            raw_stem = raw_stem[m.end():].strip()

        cleaned_options = OrderedDict()
        opt_pages_all = set()
        for letter in sorted(options.keys()):
            txt = squash(options[letter]).replace("|", " ").strip()
            txt = re.sub(r"\s+([,.;:])", r"\1", txt)
            txt = squash(txt)
            cleaned_options[letter] = txt
            opt_pages_all |= opt_pages.get(letter, set())

        all_pages = sorted(set(stem_pages) | opt_pages_all)
        if not all_pages:
            all_pages = [sa]

        out.append({
            "order": list(options.keys()),
            "stem": raw_stem,
            "options": dict(cleaned_options),
            "number": number,
            "pages": all_pages,
            "stem_pages": stem_pages,
            "option_pages": sorted(opt_pages_all),
            "source": source,
            "source_trailing": source_trailing,
            "raw_text": "\n".join([s for _, s in stem_tokens] +
                                  [f"{k}. {v}" for k, v in cleaned_options.items()]),
        })
        pending_stem = next_stem

    return out


# ---------------------------------------------------------------------------
# Parser pembahasan & alignment
# ---------------------------------------------------------------------------

def parse_explanations(theme, data):
    code, cat, name, sa, sb, pa, pb, mode = theme
    page_lines = []
    for p in range(pa, pb + 1):
        raw = normalize_unicode(data[p - 1]["isi_soal_ocr"])
        for ln in raw.split("\n"):
            s = ln.replace("\t", " ").strip()
            if not s:
                continue
            if is_noise_line(s):
                continue
            page_lines.append((p, s))
    ptxt = "\n".join(s for _, s in page_lines)

    entries = []
    if cat == "TKP":
        pat = re.compile(r"Pilihan\s+ter\w*\s+(?:ad\w*\s+)?(?:adalah\s+)?([A-E])\b", re.I)
        ms = list(pat.finditer(ptxt))
        for k, m in enumerate(ms):
            end = ms[k + 1].start() if k + 1 < len(ms) else len(ptxt)
            text = squash(ptxt[m.start():end].replace("\n", " "))
            letter = m.group(1).upper()
            entries.append({"answer": letter, "text": text, "kind": "tkp"})
        return entries, ptxt

    pat = re.compile(r"Jawaban\s*[:;.]?\s*([A-E])\b", re.I)
    ms = list(pat.finditer(ptxt))
    prev = 0
    for m in ms:
        text = ptxt[prev:m.start()].strip()
        prev = m.end()
        if not text:
            continue  # "Jawaban" tanpa pembahasan sebelumnya -> bukan entri valid
        # buang penanda "Pembahasan" di awal teks
        cleaned = re.sub(r"^[\W_]*(?:Pembahasan|Pembahasa|Pembahas\w*)\s*[:\-]?\s*", "", text, flags=re.I).strip()
        entries.append({
            "answer": m.group(1).upper(),
            "text": squash(cleaned.replace("\n", " ")),
            "kind": "mc",
        })
    return entries, ptxt


def similarity(tokens_a: set, tokens_b: set) -> float:
    if not tokens_a or not tokens_b:
        return 0.0
    inter = len(tokens_a & tokens_b)
    if inter == 0:
        return 0.0
    return inter / math.sqrt(len(tokens_a) * len(tokens_b))


def align(qblocks, entries):
    """DP monotonik: setiap blok maksimal dapat 1 pembahasan; urutan dipertahankan."""
    M, N = len(qblocks), len(entries)
    if M == 0 or N == 0:
        return [None] * M
    qt = [token_set(b["stem"] + " " + " ".join(b["options"].values())) for b in qblocks]
    et = [token_set(e["text"]) for e in entries]
    S = [[similarity(qt[i], et[j]) for j in range(N)] for i in range(M)]

    dp = [[0.0] * (N + 1) for _ in range(M + 1)]
    back = [[0] * (N + 1) for _ in range(M + 1)]
    GAP = 0.012
    for j in range(1, N + 1):
        dp[0][j] = dp[0][j - 1] - GAP
        back[0][j] = 3
    for i in range(1, M + 1):
        dp[i][0] = dp[i - 1][0] - GAP
        back[i][0] = 2
    for i in range(1, M + 1):
        for j in range(1, N + 1):
            best = dp[i - 1][j - 1] + S[i - 1][j - 1]
            b = 1
            v = dp[i - 1][j] - GAP
            if v > best:
                best, b = v, 2
            v = dp[i][j - 1] - GAP
            if v > best:
                best, b = v, 3
            dp[i][j] = best
            back[i][j] = b
    # telusuri balik
    assign = [None] * M
    i, j = M, N
    while i > 0 and j > 0:
        b = back[i][j]
        if b == 1:
            assign[i - 1] = {"entry": j - 1, "sim": round(S[i - 1][j - 1], 3)}
            i -= 1
            j -= 1
        elif b == 2:
            i -= 1
        else:
            j -= 1
    return assign


# ---------------------------------------------------------------------------
# Pemeriksaan kualitas
# ---------------------------------------------------------------------------

NO_VOWEL_WHITELIST = {
    "SKD", "CPNS", "TWK", "TIU", "TKP", "NKRI", "UUD", "Pancasila", "Bhinneka",
    "RAW", "HTML", "HTTP", "SMM", "PT", "CV", "SMA", "SMP", "BEM", "RT", "RW",
}
SUSPICIOUS_CHARS_RE = re.compile(r"[|�@#^~`<>{}\\]")

# --- deteksi kontaminasi antar-soal (sisa opsi/stem soal lain ikut terbaca) ---
# singkatan / kata pendek yang lazim, tidak dianggap garbel
ALLOWED_SHORT = set("""
RI UU MA MK KY PT CV RT RW AS SD SMP SMA SMK DPR MPR DPD BPK KPK TNI POLRI PNS ASN HAM BEM
OSIS PPKI BPUPKI NKRI UUD TWK TIU TKP SKD CPNS BPS BKN LAN STAN IPDN UGM ITB UI UNPAD
PBB PSSI FIFA WHO COVID ASEAN APEC OKI ILO IMF WTO NATO EU G20 G7 G8
UU PB BI OJK LPS KPP Kemenkeu Kemenkes Kemendikbud Kemenag Kemenpan RB Bappenas BPS
DLL DSB TSB YG DGN UTK SBB NO TGL HAL HLM JL KAB KEC KEL PROV THN BLN ORG KM KG CM MM
RP WA SMS APBN APBD BUMD BUMN RAPBN RUU Perppu Perpres Perda Pergub Perwali
I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX
BUPATI GUBERNUR WALIKOTA CAMAT LURAH KADES RW RT KETUA SEKRETARIS BENDAHARA ANGGOTA
PAK BU NAK HAK JAM ISU IDE UJI AIR KRI IKN OTONOM APARATUR BIROKRASI
""".split())

# kata pendek huruf kecil yang lazim dalam kalimat Indonesia
COMMON_LOWER_SHORT = set("""
di ke se ya ia ini itu dan apa ada aku dia tak pun per tim dua tiga satu dua
the and for you are but not can all one two who why how has was its our out
laki tua muda baru lama kecil besar atas bawah luar dalam sini situ sana
bila agar saat jika maka demi bagi oleh usai saat usai guna nilai
hak jam isu pak bu nak ide uji air dua tiga satu dua kota desa anak ibu bapak
""".split())

# nama singkatan yang lazim di soal (untuk cek rangkaian caps garbel)
ALLOWED_CAPS = set("""
RI UU MA MK KY PT CV RT RW AS SD SMP SMA SMK DPR MPR DPD BPK KPK TNI POLRI PNS ASN HAM BEM
OSIS PPKI BPUPKI NKRI UUD TWK TIU TKP SKD CPNS BPS BKN LAN STAN IPDN UGM ITB UI UNPAD
PBB PSSI FIFA WHO COVID ASEAN APEC OKI ILO IMF WTO NATO G20 G7 G8
UU PB BI OJK LPS KPP APBN APBD BUMD BUMN RAPBN RUU PPN PPh BPHTB PNBP DAU DAK DBH
PILKADA PEMILU PEMILU KPU BAWASLU DKPP KPPS PPS PPK BIN TPN GP ANSOR NU Muhammadiyah
HM Soekarno Hatta Bung Karno Indonesia Pancasila Garuda Merah Putih Bhinneka Tunggal Ika
SMA SMK SLTA SLTP MI MTs MA SDLB SMPLB PKBM SKB BPVP BLK LPK
""".split())


def contamination_issues(stem: str, options: dict, block: dict, cat: str):
    issues = []
    # 1) teks setelah tag sumber: tanda dua soal menyatu
    trail = block.get("source_trailing") or ""
    trail_words = re.findall(r"[A-Za-z]{2,}", trail)
    if len(trail_words) >= 2 or len(trail) >= 12:
        issues.append("stem_source_not_at_end")
    # 1b) masih ada tag sumber lain di dalam batang soal (dua soal menyatu)
    if re.search(r"\((?:TWK|TIU|TKP|TTU|TIL|FLV|FWK|TIK)\s*[A-Z]{0,5}\s*20\d{2}\)", stem) or \
       re.search(r"(?:\b(?:TWK|TIU|TKP|TTU|TIL|FLV|FWK)\s+SKD\s+20\d{2}\)?)", stem):
        issues.append("stem_has_embedded_source")
    # 2) penanda opsi muncul di dalam batang soal
    if re.search(r"(?:^|\s)[A-E]\s*[\.\,]\s+[A-Z0-9\"'(]", stem):
        issues.append("stem_contains_option_markers")
    # 3) dua tanda tanya atau lebih -> kemungkinan dua soal tergabung
    if stem.count("?") > 1:
        issues.append("multiple_question_marks")
    # 4) potongan opsi sebelumnya yang berakhir ".." menumpuk di batang soal
    if cat != "TIU" and stem.count("..") >= 2:
        issues.append("stem_leftover_fragments")
    if cat == "TIU" and stem.count("....") >= 1 and not re.search(r"\.\.\.\s*$", stem):
        issues.append("stem_leftover_fragments")
    # 4b) awal soal lain bernomor ikut menempel di batang soal (khas TKP/TWK)
    if re.search(r"(?:^|\s)\d{1,2}\.\s*(?:Anda|Saya|Sebagai|Ketika|Saat|Seorang|Di kantor|Di sebuah|Di suatu|Pada suatu)\b", stem):
        issues.append("stem_contains_second_question_start")
    # 4c) batang soal diawali potongan tag sumber / nomor soal rusak
    if re.match(r"^\s*\(?[A-Z]{2,4}\s+[A-Z]{2,5}\s+20\d{2}\)", stem):
        issues.append("stem_starts_with_source_fragment")
    if cat != "TIU":
        mfirst = re.match(r"^\s*([A-Za-z]{2,5})\b", stem)
        if mfirst:
            w0 = mfirst.group(1)
            if w0.isupper() and w0 not in ALLOWED_SHORT:
                issues.append("stem_starts_garbled")
            elif w0.isupper() and w0 in ALLOWED_SHORT and len(w0) <= 2 and w0 not in {"RI", "UUD", "UU", "MA", "MK", "KY", "PT", "CV"}:
                # mis. "ES, n ..." -> dibaca sebagai token kapital
                issues.append("stem_starts_garbled")
    # 5) rangkaian token pendek bergaya garbel: "BED NA AA NA", "ATT Ta NN am"
    toks = re.findall(r"[A-Za-z]+", stem)
    suspicious = []
    for w in toks:
        if len(w) > 3 or len(w) == 1:
            continue
        if w.upper() in ALLOWED_SHORT:
            continue
        if w.islower() and w in COMMON_LOWER_SHORT:
            continue
        if w.istitle() and w.lower() in COMMON_LOWER_SHORT:
            continue
        suspicious.append(w)
    if len(suspicious) >= 4:
        issues.append("many_short_garbled_tokens")
    # 6) kontaminasi pada opsi
    for l, v in options.items():
        if not v:
            continue
        if re.search(r"\((?:TWK|TIU|TKP|TTU|TIL|FLV|FWK|TIK)\s*[A-Z]{0,5}\s*20\d{2}\)?", v) or \
           re.search(r"\b(?:TWK|TIU|TKP|TTU|TIL|FLV|FWK)\s+SKD\s+20\d{2}\b", v):
            issues.append("option_contains_exam_tag")
        if re.search(r"(?:^|\s)[A-E]\s*[\.\,]\s+[A-Z0-9]", v):
            issues.append("option_contains_option_marker")
        if "?" in v:
            issues.append("option_has_question_mark")
        if len(v) > 380:
            issues.append("option_too_long")
    return issues


def word_noise_issues(text: str):
    issues = []
    if SUSPICIOUS_CHARS_RE.search(text):
        issues.append("bad_symbols")
    words = re.findall(r"[A-Za-z]+", text)
    short_single = re.findall(r"(?<![A-Za-z])[A-Za-z](?:\s+[A-Za-z]){3,}", text)
    if short_single:
        issues.append("scattered_letters")
    novowel = [w for w in words if len(w) >= 4 and not re.search(r"[aeiouAEIOU]", w)
               and w.upper() not in NO_VOWEL_WHITELIST]
    # kata tanpa vokal yang berulang / banyak -> gejala OCR
    if len(novowel) >= 3:
        issues.append("garbled_words")
    # potongan kata aneh: 2 huruf kapital di tengah kalimat ("an MUS", "BELA NEGARA" ok)
    if re.search(r"\b(?:[A-Z]{2,}\s){2,}[a-z]", text):
        issues.append("header_residue")
    return issues, len(novowel), len(short_single)


def attach_images(q, theme, data):
    code, cat, name, sa, sb, pa, pb, mode = theme
    if code not in IMAGE_THEMES:
        return [], []
    page_imgs = {}
    for p in q["pages"]:
        if 1 <= p <= len(data):
            page_imgs[p] = list(data[p - 1].get("diagram_soal") or [])
    used = []
    dims_missing = []
    for p, imgs in page_imgs.items():
        for f in imgs:
            path = SRC_IMG_DIR / f
            w = h = 0
            try:
                head = path.read_bytes()[:24]
                w, h = struct.unpack(">II", head[16:24])
            except Exception:
                pass
            if max(w, h) < MIN_IMG_SIDE:
                dims_missing.append(f)
                continue
            used.append({"file": f, "page": p, "w": w, "h": h})
    return used, dims_missing


def decide_status(q, theme_mode):
    issues = list(q["issues"])
    if theme_mode == "review":
        issues.append("theme_needs_manual_check")
    critical = {
        "missing_options", "answer_missing", "answer_low_confidence", "short_stem",
        "short_option", "bad_symbols", "scattered_letters", "garbled_words",
        "header_residue", "short_explanation", "theme_needs_manual_check",
        "stem_source_not_at_end", "stem_contains_option_markers", "multiple_question_marks",
        "stem_leftover_fragments", "many_short_garbled_tokens", "option_contains_exam_tag",
        "option_contains_option_marker", "option_has_question_mark", "option_too_long",
        "stem_contains_second_question_start", "stem_starts_with_source_fragment",
        "stem_starts_garbled", "stem_has_embedded_source",
    }
    if any(i in critical for i in issues) or any(i.startswith("missing_option:") for i in issues):
        return "review"
    if theme_mode == "auto":
        return "ready"
    return "review"


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main():
    data = json.loads(SRC_JSON.read_text(encoding="utf-8"))
    assert isinstance(data, list) and len(data) == 514, "Format JSON mentah tidak sesuai dugaan"

    OUT.mkdir(exist_ok=True)
    (OUT / "assets").mkdir(exist_ok=True)
    DOCS.mkdir(exist_ok=True)
    if OUT_IMG_DIR.exists():
        shutil.rmtree(OUT_IMG_DIR)
    OUT_IMG_DIR.mkdir(parents=True)

    # salin semua gambar (nama dipertahankan) + catat hash
    src_images = sorted(p.name for p in SRC_IMG_DIR.glob("*.png"))
    copied = []
    for name in src_images:
        shutil.copy2(SRC_IMG_DIR / name, OUT_IMG_DIR / name)
        copied.append(name)
    print(f"[assets] disalin {len(copied)} gambar -> {OUT_IMG_DIR}")

    # verifikasi referensi gambar di JSON mentah vs file
    referenced_raw = set()
    for pg in data:
        for f in (pg.get("diagram_soal") or []):
            referenced_raw.add(f)
    missing_files = sorted(referenced_raw - set(copied))
    orphan_files = sorted(set(copied) - referenced_raw)

    all_candidates = []
    review_queue = []
    unmatched_explanations = []
    figural_sets = []
    image_usage = {}  # filename -> list of question ids (atau penanda lain)

    taxonomy = {"categories": {}, "themes": []}
    for cat in ("TWK", "TIU", "TKP"):
        pass

    for theme in THEMES:
        code, cat, name, sa, sb, pa, pb, mode = theme
        print(f"[parse] {code} {name}")
        if mode == "figural":
            # Figural: kumpulkan gambar per halaman (soal) sebagai set manual
            page_counts = {}
            for p in range(sa, sb + 1):
                imgs = list(data[p - 1].get("diagram_soal") or [])
                if not imgs:
                    continue
                page_counts[p] = len(imgs)
                figural_sets.append({
                    "id": f"{code}-SET-P{p}",
                    "theme_code": code,
                    "theme_name": name,
                    "category": cat,
                    "page": p,
                    "image_count": len(imgs),
                    "images": [f"assets/images/{f}" for f in imgs],
                    "status": "manual_required",
                    "note": "Soal figural berbasis gambar; OCR teks tidak bisa dipakai. "
                            "Kelompokkan gambar (biasanya 6 gambar per soal: 5 opsi + 1 gambar soal) "
                            "secara manual sebelum dipakai di battle.",
                })
                for f in imgs:
                    image_usage.setdefault(f, []).append(f"{code}:figural-manual")
            ans_entries, _ = parse_explanations(theme, data)
            taxonomy["themes"].append({
                "code": code, "category": cat, "name": name,
                "mode": mode, "question_pages": [sa, sb], "explanation_pages": [pa, pb],
                "questions_total": 0, "quiz_ready": 0, "review": 0,
                "explanations_detected": len(ans_entries),
                "note": "Dikerjakan manual (figural).",
            })
            continue

        qblocks = segment_theme(theme, data)
        entries, _ = parse_explanations(theme, data)
        assigns = align(qblocks, entries)

        used_entries = set()
        seq = 0
        theme_ready = theme_review = 0
        seen_numbers = []

        for bi, (block, asg) in enumerate(zip(qblocks, assigns)):
            seq += 1
            qid = f"{code}-Q{seq:03d}"
            issues = []
            stem = sanitize_brand(block["stem"])
            options = {k: sanitize_brand(v) for k, v in block["options"].items()}
            order = block["order"]

            # opsi wajib A-E
            missing = [l for l in "ABCDE" if l not in options or not options[l].strip()]
            if missing:
                issues.append("missing_options")
                for l in missing:
                    issues.append(f"missing_option:{l}")
            elif order != list("ABCDE"):
                # urutan OCR aneh, mis. A C B E D
                issues.append("option_order_nonstandard")

            for l in "ABCDE":
                if l in options and 0 < len(options[l].strip()) < 2:
                    issues.append("short_option")
                    break

            # TIU punya batang soal pendek yang sah (mis. "DINGIN : BEKU - OMBAK : ...")
            min_stem_len = 6 if cat == "TIU" else 20
            if len(stem) < min_stem_len:
                issues.append("short_stem")

            noise_issues, n_novowel, n_scatter = word_noise_issues(stem + " " + " ".join(options.values()))
            issues.extend(noise_issues)
            issues.extend(contamination_issues(stem, options, block, cat))
            # dedup sambil jaga urutan
            issues = list(dict.fromkeys(issues))

            if block["number"] is not None:
                seen_numbers.append(block["number"])
            if not block["source"]:
                issues.append("no_source_tag")

            # jawaban & pembahasan hasil alignment
            answer = None
            explanation = ""
            sim = None
            match_status = "unmatched"
            if asg is not None:
                ent = entries[asg["entry"]]
                sim = asg["sim"]
                used_entries.add(asg["entry"])
                thresh_assign = 0.10
                thresh_good = 0.24 if cat != "TKP" else 0.20
                if sim >= thresh_assign:
                    answer = ent["answer"]
                    explanation = sanitize_brand(ent["text"])
                    match_status = "aligned" if sim >= thresh_good else "aligned_low"
                    if match_status == "aligned_low":
                        issues.append("answer_low_confidence")
                # sim < thresh_assign -> tidak dianggap cocok
            if not answer:
                issues.append("answer_missing")
            elif len(explanation) < 20:
                issues.append("short_explanation")
            if explanation:
                expl_noise, _, _ = word_noise_issues(explanation)
                # pembahasan sering memuat potongan rumus; hanya catat, tidak otomatis menggagalkan
                if "bad_symbols" in expl_noise:
                    issues.append("explanation_has_bad_symbols")

            # gambar
            img_used, img_skipped = attach_images(block, theme, data)
            for im in img_used:
                image_usage.setdefault(im["file"], []).append(qid)

            source = block["source"] or ({"tag": f"{cat}", "exam": "SKD", "year": None, "raw": ""})
            if block["source"] is None:
                source = {"tag": None, "exam": None, "year": None, "raw": None}

            # skor kepercayaan
            conf = 0.0
            conf += 0.35 if not missing else 0.0
            conf += (0.25 * min(1.0, (sim or 0) / 0.45)) if answer else 0.0
            conf += 0.15 if len(stem) >= 40 else (0.07 if len(stem) >= 25 else 0.0)
            conf += 0.10 if block["source"] else 0.0
            conf += 0.15 if not noise_issues else 0.0
            conf = round(max(0.0, min(1.0, conf)), 2)

            q = {
                "id": qid,
                "category": cat,
                "theme_code": code,
                "theme_name": name,
                "type": "tkp" if cat == "TKP" else "multiple_choice",
                "original_number": block["number"],
                "stem": stem,
                "options": options,
                "answer": answer,
                "explanation": explanation,
                "source": source,
                "images": [f"assets/images/{im['file']}" for im in img_used],
                "image_details": img_used,
                "pages": block["pages"],
                "answer_match": {
                    "status": match_status,
                    "similarity": sim,
                    "explanation_index": asg["entry"] if asg else None,
                },
                "issues": issues,
                "confidence": conf,
                "status": None,
                "raw_text": block["raw_text"],
            }
            q["status"] = decide_status(q, mode)

            if q["status"] == "ready":
                theme_ready += 1
            else:
                theme_review += 1
                review_queue.append({
                    "type": "question_candidate",
                    "id": qid,
                    "category": cat,
                    "theme_code": code,
                    "theme_name": name,
                    "status": "needs_review",
                    "issues": issues,
                    "confidence": conf,
                    "stem": stem,
                    "options": options,
                    "answer": answer,
                    "explanation": explanation,
                    "pages": block["pages"],
                    "original_number": block["number"],
                    "raw_text": block["raw_text"],
                })
            all_candidates.append(q)

        # pembahasan yang tidak terpakai
        for j, ent in enumerate(entries):
            if j not in used_entries:
                unmatched_explanations.append({
                    "type": "unmatched_explanation",
                    "theme_code": code,
                    "theme_name": name,
                    "answer": ent["answer"],
                    "text": ent["text"],
                })

        taxonomy["themes"].append({
            "code": code, "category": cat, "name": name, "mode": mode,
            "question_pages": [sa, sb], "explanation_pages": [pa, pb],
            "questions_total": len(qblocks),
            "quiz_ready": theme_ready,
            "review": theme_review,
            "explanations_detected": len(entries),
            "answers_aligned": sum(1 for b in qblocks if False) or None,
        })

    # ---------- penyelarasan kisi-kisi SKD 2026 (KepmenPANRB 674/2026) ----------
    curation_summary = apply_curation(all_candidates, taxonomy)
    print(f"[kurasi 2026] {curation_summary}")

    # Susun ulang antrean review setelah kurasi (termasuk soal yang dikarantina
    # dari quiz-ready karena tidak sesuai kisi-kisi 2026 / OCR rusak).
    review_queue = []
    for q in all_candidates:
        if q["status"] != "review":
            continue
        review_queue.append({
            "type": "question_candidate",
            "id": q["id"],
            "category": q["category"],
            "theme_code": q["theme_code"],
            "theme_name": q["theme_name"],
            "status": "needs_review",
            "issues": q["issues"],
            "confidence": q["confidence"],
            "stem": q["stem"],
            "options": q["options"],
            "answer": q["answer"],
            "explanation": q["explanation"],
            "pages": q["pages"],
            "original_number": q["original_number"],
            "raw_text": q["raw_text"],
        })

    # ---------- ringkasan ----------
    by_cat = {}
    for cat in ("TWK", "TIU", "TKP"):
        qs = [q for q in all_candidates if q["category"] == cat]
        by_cat[cat] = {
            "name": CATEGORY_NAMES[cat],
            "total_candidates": len(qs),
            "quiz_ready": sum(1 for q in qs if q["status"] == "ready"),
            "review": sum(1 for q in qs if q["status"] == "review"),
        }
    taxonomy["categories"] = by_cat
    taxonomy["generated_at"] = dt.datetime.now().isoformat(timespec="seconds")
    taxonomy["source"] = "bank_soal_clean.json (OCR buku SKD CPNS & Kedinasan 2026, Tim Privat Al Faiz)"
    taxonomy["note"] = (
        "quiz_ready dipilih konservatif (precision-first): hanya soal lengkap 5 opsi, jawaban "
        "cocok dengan pembahasan, dan lolos pemeriksaan kontaminasi/noise. Item review wajib "
        "dicek manusia sebelum dipakai. Tema figural (TIU-08, TIU-09) tidak masuk bank teks dan "
        "disediakan sebagai set gambar manual. Taksonomi & sebagian soal diselaraskan dengan "
        "kisi-kisi SKD 2026 (KepmenPANRB Nomor 674 Tahun 2026); lihat blok `framework`."
    )

    # isi answers_aligned per tema
    for t in taxonomy["themes"]:
        t["answers_aligned"] = sum(
            1 for q in all_candidates
            if q["theme_code"] == t["code"] and q["answer_match"]["status"].startswith("aligned")
        )

    ready = [q for q in all_candidates if q["status"] == "ready"]
    review_items = [q for q in all_candidates if q["status"] == "review"]

    # ---------- tulis output ----------
    def dump(path: Path, obj):
        path.write_text(json.dumps(obj, ensure_ascii=False, indent=1), encoding="utf-8")

    # schema bersih untuk quiz-ready
    def public_q(q, for_quiz=False):
        out = {
            "id": q["id"],
            "category": q["category"],
            "theme_code": q["theme_code"],
            "theme_name": q["theme_name"],
            "aspect_code": q.get("aspect_code"),
            "aspect_name": q.get("aspect_name"),
            "sub_aspect": q.get("sub_aspect"),
            "type": q["type"],
            "stem": q["stem"],
            "options": q["options"],
            "answer": q["answer"],
            "explanation": q["explanation"],
            "source": q["source"]["tag"],
            "images": q["images"],
            "confidence": q["confidence"],
        }
        if not for_quiz:
            out.update({
                "status": q["status"], "issues": q["issues"],
                "original_number": q["original_number"], "pages": q["pages"],
                "answer_match": q["answer_match"], "raw_text": q["raw_text"],
            })
        return out

    quiz_ready = {
        "meta": {
            "version": 1,
            "generated_at": taxonomy["generated_at"],
            "count": len(ready),
            "counts_by_category": {c: by_cat[c]["quiz_ready"] for c in by_cat},
            "scoring": {
                "TWK": "jawaban benar = 1, salah/kosong = 0 (skema SKD: benar 5, salah 0)",
                "TIU": "jawaban benar = 1, salah/kosong = 0 (skema SKD: benar 5, salah 0)",
                "TKP": "answer berisi opsi terbaik (skor 5). Skema penuh butuh skor tiap opsi; "
                       "gunakan sebagai kunci 'pilihan terbaik' sampai skor opsi diverifikasi manual.",
            },
            "asset_base": "assets/images/",
            "framework": {
                "id": FRAMEWORK_2026["id"],
                "regulation": FRAMEWORK_2026["regulation"],
            },
            "curated_count": sum(1 for q in ready if q["id"] in CURATED_IDS),
            "notes": "Hanya soal berstatus ready. Soal figural tidak termasuk.",
        },
        "questions": [public_q(q, for_quiz=True) for q in ready],
    }
    dump(OUT / "quiz-ready.json", quiz_ready)
    dump(OUT / "questions.json", {
        "meta": {"count": len(all_candidates), "generated_at": taxonomy["generated_at"]},
        "questions": [public_q(q) for q in all_candidates],
    })
    dump(OUT / "review-queue.json", {
        "meta": {
            "generated_at": taxonomy["generated_at"],
            "question_candidates": len(review_items),
            "unmatched_explanations": len(unmatched_explanations),
            "figural_image_sets": len(figural_sets),
        },
        "items": review_queue,
        "unmatched_explanations": unmatched_explanations,
        "figural_manual_sets": figural_sets,
    })
    dump(OUT / "taxonomy.json", taxonomy)

    # ---------- laporan ----------
    issue_counter = Counter()
    for q in all_candidates:
        for i in q["issues"]:
            if not i.startswith("missing_option:"):
                issue_counter[i] += 1

    # penggunaan gambar
    img_status = Counter()
    unassigned_imgs = []
    for f in copied:
        users = image_usage.get(f, [])
        if not users:
            img_status["unassigned"] += 1
            unassigned_imgs.append(f)
        else:
            tags = {u.split(":")[0] for u in users}
            fig = any(u.endswith("figural-manual") for u in users)
            img_status["figural_manual" if fig and len(tags) == 1 else "attached_to_question"] += 1

    unmatched_imgs_by_page = Counter()
    for f in unassigned_imgs:
        m = re.match(r"page_(\d+)_diag_", f)
        if m:
            unmatched_imgs_by_page[int(m.group(1))] += 1

    report = {
        "generated_at": taxonomy["generated_at"],
        "source_json": str(SRC_JSON.relative_to(ROOT)),
        "total_candidates": len(all_candidates),
        "quiz_ready": len(ready),
        "review": len(review_items),
        "by_category": by_cat,
        "themes": taxonomy["themes"],
        "issue_counts": dict(issue_counter.most_common()),
        "brand_replacements": BRAND_REPLACEMENTS["brand_replacements"],
        "unmatched_explanations": len(unmatched_explanations),
        "curation_2026": curation_summary,
        "figural_image_sets": len(figural_sets),
        "figural_pages": sum(1 for _ in figural_sets),
        "images": {
            "total_files": len(copied),
            "raw_referenced": len(referenced_raw),
            "missing_files": missing_files,
            "orphan_files": orphan_files,
            "usage": dict(img_status),
            "unassigned_pages_top": unmatched_imgs_by_page.most_common(20),
        },
    }
    dump(OUT / "parse-report.json", report)

    # ---------- docs/DATA_REPORT.md ----------
    lines = []
    lines.append("# Laporan Pembersihan Bank Soal")
    lines.append("")
    lines.append(f"Digenerate: `{taxonomy['generated_at']}`  ")
    lines.append(f"Sumber: `bank-data/extracted/bank_soal_clean.json` (514 halaman OCR)  ")
    lines.append("Script: `scripts/build_bank.py` (deterministik, stdlib saja)")
    lines.append("")
    lines.append("## Ringkasan angka")
    lines.append("")
    lines.append("| Kategori | Kandidat soal | Quiz-ready | Review |")
    lines.append("|---|---:|---:|---:|")
    for cat in ("TWK", "TIU", "TKP"):
        c = by_cat[cat]
        lines.append(f"| {cat} - {c['name']} | {c['total_candidates']} | {c['quiz_ready']} | {c['review']} |")
    lines.append(f"| **Total** | **{len(all_candidates)}** | **{len(ready)}** | **{len(review_items)}** |")
    lines.append("")
    lines.append(f"- Pembahasan tidak cocok dengan blok soal mana pun: **{len(unmatched_explanations)}** (lihat `data/review-queue.json` → `unmatched_explanations`).")
    lines.append(f"- Penyelarasan kisi-kisi SKD 2026 ({FRAMEWORK_2026['regulation']}): **{curation_summary['curated_added']}** soal orisinal baru, **{curation_summary['patched_questions']}** soal lama diperbarui, **{curation_summary['renamed_themes']}** tema diganti nama/metadata, **{curation_summary['tag_cleanup'] if 'tag_cleanup' in curation_summary else curation_summary['tag_cleaned']}** tag sumber dirapikan dari teks soal/pembahasan.")
    lines.append(f"- Set gambar figural manual: **{len(figural_sets)}** set halaman (lihat `figural_manual_sets`).")
    lines.append("")
    lines.append("## Rincian per tema")
    lines.append("")
    lines.append("| Kode | Kategori | Tema | Halaman soal | Halaman pembahasan | Mode | Blok terdeteksi | Siap | Review | Pembahasan terdeteksi |")
    lines.append("|---|---|---|---|---|---|---:|---:|---:|---:|")
    for t in taxonomy["themes"]:
        lines.append(
            f"| {t['code']} | {t['category']} | {t['name']} | {t['question_pages'][0]}–{t['question_pages'][1]} | "
            f"{t['explanation_pages'][0]}–{t['explanation_pages'][1]} | {t['mode']} | {t['questions_total']} | "
            f"{t['quiz_ready']} | {t['review']} | {t['explanations_detected']} |"
        )
    lines.append("")
    lines.append("## Temuan kualitas OCR & penanganannya")
    lines.append("")
    lines.append(f"Penghitung isu pada kandidat soal (satu soal bisa punya >1 isu):")
    lines.append("")
    lines.append("| Isu | Jumlah | Arti |")
    lines.append("|---|---:|---|")
    meanings = {
        "theme_needs_manual_check": "Tema berisiko tinggi (rumus/pecahan banyak rusak) - selalu review",
        "answer_missing": "Tidak ada pembahasan yang cocok secara mirip-token",
        "answer_low_confidence": "Pembahasan cocok tetapi kemiripan rendah - cek ulang",
        "missing_options": "Tidak semua opsi A–E terbaca",
        "short_stem": "Batang soal terlalu pendek (TIU < 6, kategori lain < 20 karakter)",
        "short_option": "Ada opsi < 2 karakter",
        "no_source_tag": "Tag sumber (mis. TIU SKD 2025) tidak ditemukan",
        "garbled_words": "≥3 kata tanpa vokal (gejala OCR)",
        "bad_symbols": "Ada karakter aneh (|, �, @, dll.)",
        "scattered_letters": "Huruf lepas berderet (gejala kolom/OCR)",
        "header_residue": "Sisa header/tema hari di dalam teks",
        "short_explanation": "Pembahasan terlalu pendek",
        "option_order_nonstandard": "Urutan opsi tidak A-B-C-D-E",
        "explanation_has_bad_symbols": "Pembahasan mengandung simbol aneh",
        "stem_source_not_at_end": "Tag sumber diikuti teks lagi - dua soal menyatu",
        "stem_has_embedded_source": "Tag sumber lain tersisa di tengah batang soal - dua soal menyatu",
        "stem_contains_option_markers": "Penanda opsi (A./B./...) muncul di batang soal",
        "multiple_question_marks": "Batang soal punya >1 tanda tanya - kemungkinan dua soal tergabung",
        "stem_leftover_fragments": "Potongan opsi soal sebelumnya menumpuk di batang soal",
        "many_short_garbled_tokens": "Banyak token pendek tak lazim (gejala OCR/kolom)",
        "option_contains_exam_tag": "Opsi memuat tag sumber soal lain - opsi/soal bercampur",
        "option_contains_option_marker": "Opsi memuat penanda opsi lain (A./B./...)",
        "option_has_question_mark": "Opsi mengandung '?' - kemungkinan stem soal lain ikut masuk",
        "option_too_long": "Opsi > 380 karakter - kemungkinan bercampur teks lain",
        "stem_contains_second_question_start": "Ada awal soal bernomor lain di dalam batang soal",
        "stem_starts_with_source_fragment": "Batang soal diawali potongan tag sumber",
        "stem_starts_garbled": "Batang soal diawali potongan huruf/angka rusak",
    }
    for k, v in issue_counter.most_common():
        lines.append(f"| `{k}` | {v} | {meanings.get(k, '')} |")
    lines.append("")
    lines.append("### Batasan yang diketahui")
    lines.append("")
    lines.append("- **Figural 9 Kotak (TIU-08) & Figural (TIU-09)** sepenuhnya berbasis gambar; OCR teks hanya berupa potongan huruf acak. Tidak dimasukkan ke bank teks; gambar per halaman dikumpulkan di `review-queue.json` → `figural_manual_sets` (biasanya 6 gambar per soal: 5 opsi + 1 gambar soal) untuk dikelompokkan manual.")
    lines.append("- **Pecahan & Desimal (TIU-01)** dan **Pola Bilangan (TIU-06)** memiliki rumus/pecahan yang hancur oleh OCR. Semua kandidatnya masuk review; sebagian soal cerita masih terbaca utuh dan bisa diselamatkan manual.")
    lines.append("- **TKP**: explanation memuat alasan & skor tiap opsi dalam teks, tetapi belum dipecah menjadi skor per opsi. `answer` = opsi dengan \"Pilihan terbaik adalah X\". Sebagian pembahasan TKP-04 (soal 13–19) hilang/tidak terbaca.")
    lines.append("- **Tabel (TIU-11)** dan **Hubungan X dan Y (TIU-02)**: gambar tabel/diagram dilampirkan ke soal berdasarkan halaman; gambar kecil (<40 px sisi terpanjang, umumnya badge/guntingan OCR) dibuang saat pelampiran.")
    lines.append("- **TKP-03** batas halaman pembahasan diperpanjang ke 454–463 karena halaman 463 masih memuat pembahasan soal terakhir.")
    lines.append("- Kualitas teks OCR bervariasi; `quiz-ready` berarti lolos pemeriksaan heuristik (lengkap 5 opsi, ada jawaban cocok, tidak ada gejala noise berat), **bukan** jaminan bebas typo. Disarankan spot-check 10–20 soal per tema sebelum rilis.")
    lines.append(f"- **Sanitasi merek**: seluruh nama bimbel/merek/domain non-SKD pada batang soal, opsi, dan pembahasan (mis. \"Privat Al Faiz\", \"Trik Alfaiz\", \"www.detik.com\", \"Kompas.com\", \"youtube\") diganti menjadi **\"Flipflop\"** ({BRAND_REPLACEMENTS['brand_replacements']} penggantian pada run ini). `raw_text` tetap menyimpan teks OCR asli hanya untuk audit internal dan tidak boleh ditampilkan di UI. Gambar soal yang dilampirkan ke bank adalah potongan tabel/diagram (bukan halaman penuh ber-header buku); set gambar figural manual adalah halaman penuh dan perlu di-crop saat kurasi.")
    lines.append("")
    lines.append("## Aset gambar")
    lines.append("")
    lines.append(f"- Total file PNG disalin ke `data/assets/images/`: **{len(copied)}**")
    lines.append(f"- Direferensikan JSON mentah: **{len(referenced_raw)}** (hilang: {len(missing_files)}, yatim: {len(orphan_files)})")
    for k, v in img_status.items():
        lines.append(f"- {k}: **{v}**")
    lines.append("")
    lines.append("Gambar yang tidak terpakai adalah gambar di halaman materi, header/dekorasi, badge nomor, atau pembahasan. Semua tetap disalin dan dicatat di `data/parse-report.json`.")
    lines.append("")
    lines.append("## Struktur data keluaran")
    lines.append("")
    lines.append("```")
    lines.append("data/")
    lines.append("├── quiz-ready.json      # subset siap pakai untuk battle 1v1 (schema bersih)")
    lines.append("├── questions.json       # semua kandidat + status, isu, halaman, raw_text")
    lines.append("├── review-queue.json    # kandidat review, pembahasan tak cocok, set figural manual")
    lines.append("├── taxonomy.json        # kategori & tema + jumlah + rentang halaman")
    lines.append("├── parse-report.json    # statistik + status penggunaan 1267 gambar")
    lines.append("└── assets/images/       # seluruh PNG (nama asli dipertahankan)")
    lines.append("```")
    lines.append("")
    lines.append("### Schema satu soal di `quiz-ready.json`")
    lines.append("")
    lines.append("```json")
    lines.append(json.dumps(ready[0] and public_q(ready[0], for_quiz=True), ensure_ascii=False, indent=2) if ready else "{}")
    lines.append("```")
    lines.append("")
    (DOCS / "DATA_REPORT.md").write_text("\n".join(lines), encoding="utf-8")

    print("\n=== RINGKASAN ===")
    print(json.dumps({"by_category": by_cat, "total": len(all_candidates),
                      "ready": len(ready), "review": len(review_items),
                      "unmatched_explanations": len(unmatched_explanations),
                      "figural_sets": len(figural_sets), "images": report["images"]["usage"]},
                     ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
