#!/usr/bin/env python3
"""Validasi konsistensi keluaran build_bank.py (stdlib saja).

Menjalankan:  python3 scripts/validate_bank.py
Exit code 0 = semua pemeriksaan lolos.
"""
from __future__ import annotations

import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"

errors: list[str] = []
warnings: list[str] = []


def load(name):
    p = DATA / name
    if not p.exists():
        errors.append(f"file hilang: {p}")
        return None
    return json.loads(p.read_text(encoding="utf-8"))


ready = load("quiz-ready.json")
questions = load("questions.json")
review = load("review-queue.json")
taxonomy = load("taxonomy.json")
report = load("parse-report.json")

if all(x is not None for x in (ready, questions, review, taxonomy, report)):
    qr = ready["questions"]
    allq = questions["questions"]

    # 1. meta count
    if ready["meta"]["count"] != len(qr):
        errors.append("meta.count tidak sama dengan jumlah soal quiz-ready")
    if questions["meta"]["count"] != len(allq):
        errors.append("meta.count questions.json tidak sama dengan jumlah soal")
    if len(qr) + len(review["items"]) != len(allq):
        errors.append("ready + review tidak sama dengan total kandidat")

    # 2. schema & isi tiap soal quiz-ready
    ids = Counter()
    theme_meta = {t["code"]: t for t in taxonomy["themes"]}
    for i, q in enumerate(qr):
        where = f"quiz-ready[{i}] {q.get('id')}"
        ids[q.get("id")] += 1
        for key in ("id", "category", "theme_code", "theme_name", "type", "stem",
                    "options", "answer", "explanation", "images", "confidence"):
            if key not in q:
                errors.append(f"{where}: field '{key}' hilang")
        if q.get("status") is not None:
            errors.append(f"{where}: quiz-ready tidak boleh membawa status")
        opts = q.get("options", {})
        if sorted(opts.keys()) != list("ABCDE"):
            errors.append(f"{where}: opsi bukan A-E lengkap ({sorted(opts.keys())})")
        for l in "ABCDE":
            if not str(opts.get(l, "")).strip():
                errors.append(f"{where}: opsi {l} kosong")
        if q.get("answer") not in list("ABCDE"):
            errors.append(f"{where}: answer tidak valid ({q.get('answer')!r})")
        if not q.get("explanation") or len(q["explanation"]) < 15:
            errors.append(f"{where}: explanation kosong/terlalu pendek")
        if not q.get("stem"):
            errors.append(f"{where}: stem kosong")
        t = theme_meta.get(q.get("theme_code"))
        if not t:
            errors.append(f"{where}: theme_code tidak ada di taxonomy")
        else:
            curated = q.get("source") == "Flipflop 2026"
            if t["mode"] != "auto" and not curated:
                errors.append(f"{where}: berasal dari tema mode '{t['mode']}' yang tidak boleh quiz-ready")
            if t["mode"] == "review" and curated and t.get("quiz_ready", 0) < 1:
                errors.append(f"{where}: tema review tidak boleh punya quiz_ready tanpa soal kurasi")
            if t["category"] != q.get("category") or t["name"] != q.get("theme_name"):
                errors.append(f"{where}: kategori/nama tema tidak konsisten dengan taxonomy")
            # Metadata kisi-kisi 2026 wajib ada & konsisten dengan tema.
            for key in ("aspect_code", "aspect_name", "sub_aspect"):
                if not q.get(key):
                    errors.append(f"{where}: field '{key}' kisi-kisi 2026 hilang")
                elif t.get(key) and q.get(key) != t.get(key):
                    errors.append(f"{where}: '{key}' tidak konsisten dengan taxonomy")
        for img in q.get("images", []):
            if not (DATA / img).exists():
                errors.append(f"{where}: gambar tidak ditemukan: {img}")
        # jawaban tidak boleh menunjuk opsi kosong
        if q.get("answer") in opts and not opts[q["answer"]].strip():
            errors.append(f"{where}: answer menunjuk opsi kosong")
        # sanity: batang soal tidak boleh berisi tag sumber soal lain
        if re.search(r"\((?:TWK|TIU|TKP)\s+(?:SKD|CPNS)\s+20\d{2}\)", q.get("stem", "")):
            warnings.append(f"{where}: stem masih memuat tag sumber di dalam teks")
    dup = [k for k, v in ids.items() if v > 1]
    if dup:
        errors.append(f"id duplikat di quiz-ready: {dup[:5]}")

    # 3. review queue: tiap item punya alasan
    for i, it in enumerate(review["items"]):
        if not it.get("issues"):
            errors.append(f"review-queue[{i}] {it.get('id')}: tidak punya issues")
        if it.get("id") in ids:
            errors.append(f"review-queue {it.get('id')}: id juga ada di quiz-ready")
    rq_ids = Counter(it.get("id") for it in review["items"])
    dup_rq = [k for k, v in rq_ids.items() if v > 1]
    if dup_rq:
        errors.append(f"id duplikat di review-queue: {dup_rq[:5]}")

    # 3b. kerangka kisi-kisi SKD 2026 (KepmenPANRB 674/2026)
    fw = taxonomy.get("framework")
    if not isinstance(fw, dict) or fw.get("id") != "skd-2026":
        errors.append("taxonomy.framework (kisi-kisi SKD 2026) hilang")
    else:
        if fw.get("regulation") != "KepmenPANRB Nomor 674 Tahun 2026":
            errors.append("framework.regulation tidak sesuai")
        for cat, expect in (("TWK", (30, 150, 65)), ("TIU", (35, 175, 80)), ("TKP", (45, 225, 166))):
            c = fw.get("categories", {}).get(cat, {})
            if (c.get("questions"), c.get("max_score"), c.get("passing_grade")) != expect:
                errors.append(f"framework.categories.{cat} tidak sesuai kisi-kisi 2026")
        aspect_names = {cat: {a["name"] for a in fw["categories"][cat]["aspects"]} for cat in ("TWK", "TIU", "TKP")}
        for t in taxonomy["themes"]:
            if t.get("aspect_name") not in aspect_names.get(t["category"], set()):
                errors.append(f"taxonomy tema {t['code']}: aspect_name '{t.get('aspect_name')}' tidak dikenal di {t['category']}")
        if "Empat Konsensus Kebangsaan" not in aspect_names["TWK"]:
            errors.append("framework TWK tidak memuat aspek Empat Konsensus Kebangsaan")
        for name in ("Penalaran Induktif", "Penalaran Matriks", "Adaptasi terhadap Perkembangan TIK"):
            if not any(name in subs for cat in aspect_names for subs in [fw["categories"][cat]["aspects"][i]["sub_aspects"] for i in range(len(fw["categories"][cat]["aspects"]))]):
                errors.append(f"framework tidak memuat sub-aspek 2026 '{name}'")

    # 4. taxonomy vs data
    for t in taxonomy["themes"]:
        if t["mode"] == "figural":
            continue
        ready_n = sum(1 for q in qr if q["theme_code"] == t["code"])
        review_n = sum(1 for q in review["items"] if q["theme_code"] == t["code"])
        total_n = sum(1 for q in allq if q["theme_code"] == t["code"])
        if (ready_n, review_n) != (t["quiz_ready"], t["review"]):
            errors.append(f"taxonomy {t['code']}: counts tidak cocok dengan data")
        if total_n != t["questions_total"]:
            errors.append(f"taxonomy {t['code']}: questions_total tidak cocok dengan data")
        if ready_n + review_n != total_n:
            errors.append(f"taxonomy {t['code']}: ready+review != total")
    for cat in ("TWK", "TIU", "TKP"):
        n = sum(1 for q in qr if q["category"] == cat)
        if taxonomy["categories"][cat]["quiz_ready"] != n:
            errors.append(f"taxonomy kategori {cat}: quiz_ready tidak cocok")

    # 5. gambar
    img_dir = DATA / "assets" / "images"
    files = sorted(p.name for p in img_dir.glob("*.png"))
    if len(files) != report["images"]["total_files"]:
        errors.append("jumlah file gambar tidak sama dengan parse-report")
    usage = report["images"]["usage"]
    if sum(usage.values()) != report["images"]["total_files"]:
        errors.append("usage gambar tidak menjumlah ke total file")
    # semua gambar yang dilampirkan ke quiz-ready harus ada di usage attached
    for q in qr:
        for img in q.get("images", []):
            if not (img_dir / Path(img).name).exists():
                errors.append(f"{q['id']}: gambar hilang {img}")
    # set figural: jumlah gambar = image_count
    for s in review.get("figural_manual_sets", []):
        if s["image_count"] != len(s["images"]):
            errors.append(f"{s['id']}: image_count tidak sama dengan jumlah images")
        for img in s["images"]:
            if not (DATA / img).exists():
                errors.append(f"{s['id']}: gambar figural hilang {img}")

    # 6. ringkasan
    print("=== VALIDASI BANK SOAL ===")
    print(f"Kandidat total   : {len(allq)}")
    print(f"Quiz-ready       : {len(qr)}")
    print(f"Review           : {len(review['items'])}")
    print(f"  - pembahasan tak cocok : {len(review.get('unmatched_explanations', []))}")
    print(f"  - set figural manual   : {len(review.get('figural_manual_sets', []))}")
    print("Per kategori (quiz-ready):")
    for cat in ("TWK", "TIU", "TKP"):
        print(f"  {cat}: {sum(1 for q in qr if q['category'] == cat)}")
    print(f"Gambar tersalin  : {len(files)}")
    print(f"Peringatan       : {len(warnings)}")
    for w in warnings[:10]:
        print("  ⚠", w)
    if errors:
        print(f"GALAT ({len(errors)}):")
        for e in errors[:30]:
            print("  ✗", e)
        sys.exit(1)
    print("Semua pemeriksaan lolos ✓")
else:
    for e in errors:
        print("✗", e)
    sys.exit(1)
