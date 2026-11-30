"""Validate patch lineage and explicitly declared field transitions."""
import json
import re
from pathlib import Path
from tools.field_types import validate_field, identifier

ROOT = Path(__file__).resolve().parents[1]

def require(ok, msg):
    if not ok:
        raise ValueError(msg)

def validate_patch(data, claims):
    require(data["schema"] == 1, "schema")
    versions = data["versions"]
    by_id = {v["id"]: v for v in versions}
    require(len(by_id) == len(versions) and data["baseline"] in by_id, "invalid versions")
    require(by_id[data["baseline"]]["parent"] is None, "baseline parent")
    for v in versions:
        require(re.fullmatch(r"[0-9]+[.][0-9]+[a-z]?", v["id"]), "invalid patch id")
        require(v["status"] in {"inherited_baseline","announced","released_documented"}, "patch status")
        seen = set()
        current = v["id"]
        while current is not None:
            require(current in by_id and current not in seen, "missing parent or cycle")
            seen.add(current)
            current = by_id[current]["parent"]
        require(data["baseline"] in seen, "disconnected patch")
    seen = set()
    for c in data["changes"]:
        require(set(c) == {"from_patch","to_patch","entity_id","domain","field","unit","region","mode","before","after","claim_id"}, "change shape")
        require(c["to_patch"] in by_id and by_id[c["to_patch"]]["parent"] == c["from_patch"], "non-adjacent transition")
        require(c["claim_id"] in claims, "missing change claim")
        claim = claims[c["claim_id"]]
        require(identifier(c["entity_id"]) and c["entity_id"].split(":")[0] == c["domain"], "invalid change entity")
        require(all(isinstance(c[k], str) and c[k].strip() and c[k] not in {"unknown","unspecified"} for k in ("region","mode")), "explicit change scope required")
        require(all(claim.get(k) == c[k] for k in ("entity_id","domain","field","unit","region","mode")), "change evidence scope mismatch")
        require(claim.get("patch") == c["to_patch"] and claim.get("value") == c["after"], "change evidence value or patch mismatch")
        require(claim.get("verification_status") in {"documented","observed","reproduced"}, "change evidence status insufficient")
        key = tuple(c[k] for k in ("to_patch","entity_id","domain","field","region","mode"))
        require(key not in seen, "duplicate change")
        seen.add(key)
        for k in ("before","after"):
            validate_field({"domain":c["domain"],"field":c["field"],"unit":c["unit"],"value":c[k]})
        require(c["before"] != c["after"], "no-op change")
    return {"patches":len(versions),"changes":len(data["changes"]),"release":"BLOCKED"}

def main():
    data = json.loads((ROOT / "patches/lineage.json").read_text(encoding="utf-8"))
    claims = json.loads((ROOT / "knowledge/research.json").read_text(encoding="utf-8"))["records"]
    print(json.dumps(validate_patch(data, {r["id"]:r for r in claims}), sort_keys=True))

if __name__ == "__main__":
    main()
