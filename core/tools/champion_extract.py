"""Batch client-tooltip OCR. Candidate evidence only; no canonical promotion."""
import argparse
import concurrent.futures
import csv
import hashlib
import io
import json
import os
from pathlib import Path
import re
import statistics
import subprocess
import tempfile
import zipfile

SCHEMA = 1
PATTERN = re.compile(r"^(?:\d+_)?(?:(Human|Cougar|Hammer|Cannon)_)?([PQWER])_(description|stats)(?:_\d+)?$", re.I)
SUFFIXES = {".jpg", ".jpeg", ".png", ".webp"}
EXPECTED = {(s, "description") for s in "PQWER"} | {(s, "stats") for s in "QWER"}
NUMERIC = re.compile(r"^[+\-]?\d+(?:[,.]\d+)?%?$")
MAX_IMAGE_BYTES = 32 * 1024 * 1024
PROFILES = {"panel": (0.56, 0.055, 0.955, 0.97), "wide": (0.53, 0.035, 0.98, 0.98)}

def atomic_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as f:
        tmp = Path(f.name)
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")
    os.replace(tmp, path)

def capture_identity(path):
    p = Path(path)
    m = PATTERN.fullmatch(p.stem)
    if not m:
        return {"champion": p.parent.name, "form": None, "slot": None, "panel": None}
    form, slot, panel = m.groups()
    return {"champion": p.parent.name, "form": form.lower() if form else None,
            "slot": slot.upper(), "panel": panel.lower()}

def sources(path):
    if path.is_dir():
        for p in sorted(path.rglob("*")):
            if p.is_file() and not p.is_symlink() and p.suffix.lower() in SUFFIXES:
                if p.stat().st_size > MAX_IMAGE_BYTES:
                    raise ValueError("oversized image: " + str(p.relative_to(path)))
                yield p.relative_to(path).as_posix(), p.read_bytes()
    elif zipfile.is_zipfile(path):
        with zipfile.ZipFile(path) as z:
            entries = sorted(z.infolist(), key=lambda i: i.filename)
            names = [i.filename for i in entries if not i.is_dir() and Path(i.filename).suffix.lower() in SUFFIXES and "__MACOSX" not in Path(i.filename).parts]
            if len(names) != len(set(names)):
                raise ValueError("duplicate zip member names")
            for i in entries:
                if i.filename not in names:
                    continue
                if i.file_size > MAX_IMAGE_BYTES:
                    raise ValueError("oversized image: " + i.filename)
                if Path(i.filename).is_absolute() or ".." in Path(i.filename).parts:
                    raise ValueError("unsafe zip member")
                yield i.filename, z.read(i)
    else:
        raise ValueError("input must be an existing Champions directory or ZIP")

def parse_tsv(text):
    groups = {}
    reader = csv.DictReader(io.StringIO(text.lstrip("\ufeff")), delimiter="\t", quoting=csv.QUOTE_NONE)
    if not {"level", "conf", "text", "left", "top", "width", "height"}.issubset(reader.fieldnames or []):
        raise ValueError("Tesseract returned no valid TSV header")
    for row in reader:
        if row.get("level") != "5" or not (row.get("text") or "").strip():
            continue
        try:
            conf = float(row["conf"])
            box = [int(row[k]) for k in ("left","top","width","height")]
        except (TypeError, ValueError, KeyError):
            continue
        key = tuple(row.get(k) for k in ("page_num","block_num","par_num","line_num"))
        token = row["text"].strip()
        groups.setdefault(key, []).append({"text": token, "confidence": round(conf, 2), "bbox": box})
    lines = []
    for words in groups.values():
        words.sort(key=lambda w: w["bbox"][0])
        lines.append({"text": " ".join(w["text"] for w in words),
                      "numeric_tokens": [w for w in words if NUMERIC.fullmatch(w["text"])],
                      "words": words})
    lines.sort(key=lambda line: (min(w["bbox"][1] for w in line["words"]), min(w["bbox"][0] for w in line["words"])))
    confidences = [w["confidence"] for line in lines for w in line["words"] if w["confidence"] >= 0]
    return {"lines": lines, "text": "\n".join(l["text"] for l in lines),
            "median_confidence": round(statistics.median(confidences), 2) if confidences else 0,
            "word_count": len(confidences)}

def detect_panel_start(image):
    # Long vertical separator survives the champion-dependent artwork.
    w0,h0=image.size
    im=image.convert("L").resize((1000,max(100,round(h0*1000/w0))))
    w,h=im.size; p=im.load()
    scores=[(statistics.median(abs(p[x+2,y]-p[x-2,y]) for y in range(int(.15*h),int(.85*h),3)),x/w)
            for x in range(int(.47*w),int(.59*w))]
    score,start=max(scores)
    return (start,score) if score>=20 else (.56,score)

def ocr(data, panel, language, executable, timeout):
    from PIL import Image, ImageOps, ImageEnhance
    with Image.open(io.BytesIO(data)) as src:
        image = ImageOps.exif_transpose(src).convert("RGB")
    width, height = image.size
    attempts = []
    panel_start, divider_score = detect_panel_start(image)
    # Keep the raw text and coordinates from each profile; never invent numeric values.
    profiles = list(PROFILES.items()) + [("short_top", (.56,.055,.955,.36))]
    for profile, rect in profiles:
        if profile == "short_top" and (panel == "stats" or any(a["median_confidence"] >= 75 and a["word_count"] >= 8 for a in attempts)):
            continue
        rect = (panel_start + .006 if profile != "wide" else max(.47,panel_start-.006), rect[1], rect[2], rect[3])
        crop = tuple(round(x * (width if i % 2 == 0 else height)) for i, x in enumerate(rect))
        frame = ImageOps.grayscale(image.crop(crop))
        frame = ImageOps.autocontrast(frame, cutoff=1)
        if profile == "wide":
            frame = ImageEnhance.Contrast(frame).enhance(1.6)
        minimum_width = 1600 if profile == "short_top" else 1200
        if frame.width < minimum_width:
            scale = minimum_width / frame.width
            frame = frame.resize((minimum_width, round(frame.height * scale)))
        # Text is predominantly light on dark. Invert to suit standard OCR layout.
        frame = ImageOps.invert(frame)
        with tempfile.TemporaryDirectory() as td:
            path = Path(td) / "panel.png"
            frame.save(path)
            env = dict(os.environ, OMP_THREAD_LIMIT="1")
            proc = subprocess.run([executable, str(path), "stdout", "-l", language, "--psm",
                                   "6" if panel == "stats" or profile == "short_top" else "11", "-c", "tessedit_create_tsv=1"],
                                  capture_output=True, text=True, encoding="utf-8",
                                  errors="replace", env=env, timeout=timeout)
            if proc.returncode:
                raise RuntimeError("tesseract failed: " + proc.stderr[-400:])
        result = parse_tsv(proc.stdout)
        result.update({"profile": profile, "crop_original": crop, "ocr_image_size": list(frame.size)})
        attempts.append(result)
    if not any(a["word_count"] for a in attempts):
        raise ValueError("both OCR profiles returned no words")
    chosen = max(attempts, key=lambda x: x["median_confidence"] * min(1, x["word_count"] / 18))
    flags = []
    if chosen["profile"] == "short_top":
        flags.append("partial_crop_candidate")
    if chosen["median_confidence"] < 75 or chosen["word_count"] < 8:
        flags.append("low_confidence_or_sparse")
    if panel == "stats" and not any(l["numeric_tokens"] for l in chosen["lines"]):
        flags.append("no_numeric_tokens")
    numeric_sets = [tuple(w["text"] for l in a["lines"] for w in l["numeric_tokens"]) for a in attempts]
    if len(set(numeric_sets)) > 1:
        flags.append("ocr_numeric_disagreement")
    return {"selected": chosen["profile"], "attempts": attempts, "flags": flags,
            "source_image_size": [width, height], "panel_start": panel_start, "divider_score": divider_score}

def inventory(records):
    by = {}
    for r in records:
        by.setdefault(r["champion"], []).append(r)
    result = {}
    for champion, rows in sorted(by.items()):
        forms = sorted({r["form"] for r in rows if r["form"]})
        present = {(r["slot"], r["panel"]) for r in rows if r["slot"]}
        # Form-specific omissions are observations, not proof of missing game mechanics.
        per_form = {}
        for form in forms:
            pp = {(r["slot"],r["panel"]) for r in rows if r["form"] == form}
            per_form[form] = [list(p) for p in sorted(EXPECTED - pp)]
        result[champion] = {"files": len(rows), "forms": forms, "missing_nominal_panels":
                            [list(p) for p in sorted(EXPECTED - present)],
                            "absent_form_panels": per_form,
                            "unclassified_files": [r["path"] for r in rows if not r["slot"]],
                            "needs_semantic_review": True}
    return result

def run(source, out, workers=4, language="vie+eng", executable="tesseract", timeout=90):
    out.mkdir(parents=True, exist_ok=True)
    # Outputs stay in the caller's private workspace. Cache invalidates on source/profile/engine changes.
    version = subprocess.check_output([executable, "--version"], text=True, errors="replace").splitlines()[0]
    settings = json.dumps([SCHEMA, PROFILES, language, version, hashlib.sha256(Path(__file__).read_bytes()).hexdigest()], sort_keys=True)
    records = []
    unique = {}
    for path, data in sources(source):
        identity = capture_identity(path)
        if not identity["champion"]:
            raise ValueError("expected champion subdirectories")
        sha = hashlib.sha256(data).hexdigest()
        key = hashlib.sha256((sha + settings + str(identity["panel"])).encode()).hexdigest()
        records.append({"path": path, "bytes": len(data), "sha256": sha, "cache_key": key, **identity})
        unique.setdefault(key, (data, identity["panel"]))
    if not records:
        raise ValueError("no source images")
    def work(item):
        key, (data, panel) = item
        file = out / "cache" / (key + ".json")
        if file.exists():
            try:
                old = json.loads(file.read_text(encoding="utf-8"))
                if old.get("cache_key") == key and old.get("status") == "ocr_candidate":
                    return key, old, True
            except (OSError, ValueError):
                pass
        try:
            val = {"cache_key": key, "status": "ocr_candidate", **ocr(data, panel, language, executable, timeout)}
        except Exception as e:
            val = {"cache_key": key, "status": "error", "error": str(e), "flags": ["ocr_error"]}
        atomic_json(file, val)
        return key, val, False
    results, hits = {}, 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as pool:
        futures = [pool.submit(work, item) for item in unique.items()]
        for i, future in enumerate(concurrent.futures.as_completed(futures), 1):
            key, val, cached = future.result()
            results[key] = val
            hits += int(cached)
            if i % 25 == 0 or i == len(futures):
                print(f"OCR {i}/{len(futures)} unique jobs; cache_hits={hits}", flush=True)
    groups = {}
    for r in records:
        v = results[r["cache_key"]]
        r["status"] = v["status"]
        r["flags"] = list(v["flags"])
        groups.setdefault(r["sha256"], []).append(r["path"])
    dup = [g for g in groups.values() if len(g) > 1]
    report = {"schema": SCHEMA, "kind": "owner_client_ocr_candidate", "language": language,
              "engine": version, "patch": None, "region": None, "mode": None,
              "metrics": {"files": len(records), "unique_images": len(groups), "cache_hits": hits,
                          "errors": sum(r["status"] == "error" for r in records),
                          "flagged": sum(bool(r["flags"]) for r in records), "duplicate_groups": len(dup)},
              "champions": inventory(records), "duplicate_sha256_groups": dup, "files": records,
              "canonical_admissions": 0, "gameplay_tests": 0}
    atomic_json(out / "manifest.json", report)
    # Candidate JSON refers to original OCR attempts, preserving provenance instead of guessing formulas.
    for champion, rows in report["champions"].items():
        name = hashlib.sha256(champion.encode()).hexdigest()[:16]
        atomic_json(out / "champions" / (name + ".json"),
                    {"champion": champion, "inventory": rows,
                     "captures": [r for r in records if r["champion"] == champion],
                     "status": "requires_semantic_review"})
    return report

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("source", type=Path)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--workers", type=int, default=4)
    p.add_argument("--language", default="vie+eng")
    p.add_argument("--tesseract", default="tesseract")
    p.add_argument("--timeout", type=int, default=90)
    a = p.parse_args()
    if not 1 <= a.workers <= 32:
        p.error("workers must be 1..32")
    report = run(a.source, a.out, a.workers, a.language, a.tesseract, a.timeout)
    print(json.dumps(report["metrics"], ensure_ascii=False))
    if report["metrics"]["errors"]:
        raise SystemExit(2)

if __name__ == "__main__":
    main()
