import copy
import hashlib
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
BASE = "1f0072dcad62a8fb1f8d6892aaa13c12cd2cca20"
PILOT = ROOT / "docs/audit/lc06"
def load(path):
    return json.loads(path.read_text(encoding="utf-8"))
def require(ok, message):
    if not ok:
        raise ValueError(message)
def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)
claims = {c["id"]: c for c in load(ROOT / "strategy/v1c/research/claims.json")["claims"]}
caps = load(ROOT / "strategy/v1c/research/interaction_rules.json")["mechanismEngine"]["capabilities"]
champions = {"Galio", "Braum", "Kog'Maw", "Poppy", "Jax"}
expected = {(role, row["claim"], row["ability"]) for role, rows in caps.items() for row in rows if claims[row["claim"]]["champion"] in champions}
def validate(doc):
    require(doc["schema"] == 1 and doc["baseline"] == BASE and set(doc["champions"]) == champions, "scope")
    atoms = {}
    semantic = set()
    for a in doc["atoms"]:
        key = (a["champion"], a["ability"], a["effect"], a["condition"])
        require(a["id"] not in atoms and key not in semantic, "duplicate atom")
        require(a["champion"] in champions and all(a[k].strip() for k in ("ability","effect","condition","limitation")), "atom scope")
        require(bool(a["claims"]) and len(set(a["claims"])) == len(a["claims"]), "claim list")
        require(all(c in claims and claims[c]["champion"] == a["champion"] for c in a["claims"]), "claim provenance")
        atoms[a["id"]] = a
        semantic.add(key)
    seen = set()
    used = set()
    for m in doc["mappings"]:
        key = (m["role"], m["claim"], m["ability"])
        require(key in expected and key not in seen, "role identity")
        seen.add(key)
        ids = m["atoms"]
        require(len(set(ids)) == len(ids) and all(i in atoms for i in ids), "atom references")
        require(all(m["claim"] in atoms[i]["claims"] for i in ids), "role provenance")
        require(m["status"] in ("mapped","composite","unresolved") and bool(m["note"].strip()), "status")
        require((m["status"] == "mapped" and len(ids) == 1) or (m["status"] == "composite" and len(ids) > 1) or (m["status"] == "unresolved" and not ids), "status cardinality")
        used.update(ids)
    require(seen == expected and used == set(atoms), "coverage")
    return {"atoms":len(atoms),"roles":len(seen),"unresolved":sorted(m["role"] for m in doc["mappings"] if m["status"]=="unresolved"),"composite":sorted(m["role"] for m in doc["mappings"] if m["status"]=="composite"),"provenance":[{"atom":a["id"],"claims":[{"id":c,"level":claims[c]["level"],"patchScope":claims[c]["patchScope"],"source":claims[c]["source"]["url"]} for c in a["claims"]]} for a in doc["atoms"]]}
def main():
    doc = load(PILOT / "mapping.json")
    result = validate(doc)
    mutations = [
        lambda d:d["mappings"].pop(),
        lambda d:d["mappings"].append(copy.deepcopy(d["mappings"][0])),
        lambda d:d["atoms"][0]["claims"].append("inherited-provider-jax"),
        lambda d:d["mappings"][0]["atoms"].append("unknown"),
        lambda d:d["atoms"].append(copy.deepcopy(d["atoms"][0])),
        lambda d:d["mappings"][0].update(status="mapped"),
    ]
    for mutate in mutations:
        bad = copy.deepcopy(doc)
        mutate(bad)
        try:
            validate(bad)
        except ValueError:
            continue
        raise AssertionError("negative fixture accepted")
    changed = git("diff","--name-only",BASE,"HEAD").decode().splitlines()
    require(all(p.startswith("docs/audit/lc06/") or p == ".github/workflows/lc06-atomic.yml" for p in changed),"unexpected changed path")
    require(git("rev-parse",BASE+":strategy") == git("rev-parse","HEAD:strategy"),"strategy tree changed")
    result.update(baseline=BASE, testedCommit=git("rev-parse","HEAD").decode().strip(), negativeFixtures=len(mutations), strategyTreeUnchanged=True, changedPaths=changed, mappingSha256=hashlib.sha256((PILOT/"mapping.json").read_bytes()).hexdigest(), status="STRUCTURAL_PILOT_PASS_NOT_SEMANTIC_ACCEPTANCE")
    print(json.dumps(result,indent=2,sort_keys=True))
if __name__ == "__main__":
    main()
