import argparse
import hashlib
import json
from collections import Counter
from pathlib import Path

from .historical_r2 import load_catalog

def candidates(catalog, *, champion_only=False):
    yi = catalog["champions"]["Master Yi"]
    def record(slot, kind, name, role, target_slot=None):
        key = [catalog["game"], catalog["patch"], slot, kind, name, role, target_slot]
        return {"id": hashlib.sha256(json.dumps(key, ensure_ascii=False, separators=(",", ":")).encode()).hexdigest(),
                "patch": catalog["patch"], "yi_slot": slot, "kind": kind, "target": name,
                "role": role, "target_slot": target_slot, "status": "unreviewed",
                "applicability": "unknown", "evidence": [], "outcome": None}
    for s in yi:
        slot = s["slot"]
        for name, abilities in sorted(catalog["champions"].items()):
            roles = ("self", "ally", "enemy") if name == "Master Yi" else ("ally", "enemy")
            for ability in abilities:
                for role in roles:
                    yield record(slot, "champion_ability", name, role, ability["slot"])
        if champion_only:
            continue
        for kind, names in (("item", catalog["items"]), ("rune", catalog["runes"])):
            for name in sorted(names):
                for role in ("self", "ally", "enemy"):
                    yield record(slot, kind, name, role)

def summary(catalog):
    kinds = Counter()
    statuses = Counter()
    for row in candidates(catalog):
        kinds[row["kind"]] += 1
        statuses[row["status"]] += 1
    return {"game": catalog["game"], "patch": catalog["patch"], "catalog_champions": len(catalog["champions"]),
            "catalog_ability_slots": sum(map(len, catalog["champions"].values())),
            "catalog_items": len(catalog["items"]), "catalog_runes": len(catalog["runes"]),
            "candidate_count": sum(kinds.values()), "by_kind": dict(kinds),
            "by_status": dict(statuses), "client_verified": 0}

def main():
    parser = argparse.ArgumentParser(description="Historical 7.3g research inventory (not current Core knowledge)")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("summary")
    export = sub.add_parser("export")
    export.add_argument("--out", required=True, type=Path)
    args = parser.parse_args()
    catalog = load_catalog()
    if args.command == "summary":
        print(json.dumps(summary(catalog), indent=2, ensure_ascii=False))
    else:
        with args.out.open("w", encoding="utf-8") as f:
            for row in candidates(catalog):
                f.write(json.dumps(row, ensure_ascii=False) + "\n")

if __name__ == "__main__":
    main()
