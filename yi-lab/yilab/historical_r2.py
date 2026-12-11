"""Single read-in-place adapter for the historical, pinned R2 model.

Current documentary knowledge belongs to Core (core_reference).
This module only reconstructs legacy 7.3g model inputs and inventory
from the exact original Suite blobs, without a persisted duplicate.
"""
import hashlib
import json
from pathlib import Path
from copy import deepcopy

ROOT = Path(__file__).resolve().parents[2]
PATCH = "7.3g"
PACK = "laboratory/core/Rift_Data_Pack_7_3g_v10_4_5_R2.json"
KNOWLEDGE = "laboratory/core/Rift_Champion_Knowledge_v10_4_5_R2.json"
PIN = "daeb85e3e815c2e2d6a00bb7e3261c692064c8ee"
KNOWLEDGE_PIN = "d598bc6e42be09d8cea9180dc71e65e4395b72d9"

def source_refs():
    return [{"repository": "khoa412729/Rift-suite", "path": path, "blob": pin}
            for path, pin in ((PACK, PIN), (KNOWLEDGE, KNOWLEDGE_PIN))]

def read_pinned(path, pin, patch_key):
    raw = (ROOT / path).read_bytes()
    actual = hashlib.sha1(b"blob " + str(len(raw)).encode() + bytes([0]) + raw).hexdigest()
    if actual != pin:
        raise ValueError("R2 pin mismatch: " + path)
    data = json.loads(raw)
    if data[patch_key] != PATCH:
        raise ValueError("R2 patch mismatch: " + path)
    return data

def verify_sources():
    # Always read from disk here; no persistent cache or silent fallback.
    return (read_pinned(PACK, PIN, "targetPatch"),
            read_pinned(KNOWLEDGE, KNOWLEDGE_PIN, "patch"))

def _yi(knowledge):
    matches = [c for c in knowledge["champions"] if c["name"] == "Master Yi"]
    if len(matches) != 1:
        raise ValueError("missing or ambiguous inherited Yi identity")
    return matches[0]

def project_catalog(pack, knowledge):
    return {"schema": 1, "game": "Wild Rift", "patch": PATCH,
            "scope": "inherited ranked baseline; not verified live roster or effects",
            "sources": source_refs(),
            "champions": {name: [{"slot": a["slot"], "name": a["name"]} for a in abilities]
                          for name, abilities in pack["abilities"].items()},
            "items": {name: {"category": row["category"], "status": row["status"]}
                      for name, row in pack["items"].items()},
            "runes": sorted(pack["runes"]), "yi": deepcopy(_yi(knowledge))}

def project_metadata(catalog, knowledge):
    by_name = {c["name"]: c for c in knowledge["champions"]}
    if len(by_name) != len(knowledge["champions"]):
        raise ValueError("duplicate inherited champion")
    slots = []
    for name, abilities in sorted(catalog["champions"].items()):
        metadata = {a["slot"]: a for a in by_name.get(name, {}).get("abilities", [])}
        for slot in abilities:
            a = metadata.get(slot["slot"])
            fields = ({k: deepcopy(a[k]) for k in ("cooldown", "cost", "range", "cc", "duration")
                       if a[k]["value"] is not None and a[k]["status"] != "unknown"} if a else {})
            components = ([{k: v[k] for k in ("kind", "key", "source", "patch", "status")}
                           for v in a["scaling"]["components"]] if a else [])
            slots.append({"champion": name, "slot": slot["slot"], "name": slot["name"],
                          "metadata_status": "inherited_partial" if a else "missing",
                          "name_match": a["name"] == slot["name"] if a else None,
                          "fields": fields, "components": components, "note": a["note"] if a else None})
    return {"schema": 1, "game": "Wild Rift", "patch": PATCH, "mode": "ranked",
            "source": source_refs()[1], "slots": slots}

def project_stats(pack):
    return {"schema": 1, "game": "Wild Rift", "patch": PATCH, "mode": "ranked",
            "status": "inherited_baseline", "source": source_refs()[0],
            "growth": deepcopy(pack["growth"]), "stats": deepcopy(pack["stats"]["Master Yi"])}

def load_catalog():
    return project_catalog(*verify_sources())

def load_metadata():
    pack, knowledge = verify_sources()
    return project_metadata(project_catalog(pack, knowledge), knowledge)

def load_inventory():
    pack, knowledge = verify_sources()
    catalog = project_catalog(pack, knowledge)
    return catalog, project_metadata(catalog, knowledge)

def load_stats():
    return project_stats(read_pinned(PACK, PIN, "targetPatch"))

def load_items():
    return read_pinned(PACK, PIN, "targetPatch")["items"]

def model_inputs():
    pack, knowledge = verify_sources()
    return {"stats": project_stats(pack), "attack_speed": deepcopy(_yi(knowledge)["attackSpeed"]),
            "items": pack["items"]}

def stat_value(data, metric, conditions):
    if not isinstance(conditions, dict) or type(conditions.get("level")) is not int or not 1 <= conditions["level"] <= 15:
        raise ValueError("explicit level 1–15 required")
    if conditions.get("unmodified") is not True:
        raise ValueError("unmodified stat condition required")
    stat = metric.removeprefix("stat_")
    if stat not in data["stats"]:
        raise ValueError("unknown baseline stat")
    value = data["stats"][stat]
    return value[0] + value[1] * sum(data["growth"][:conditions["level"]]) if isinstance(value, list) else value
