"""Read-only, version-explicit Core documentary bridge for Yi Lab.

Never feeds documentary values to SimulationSession or changes the R2 pins.
Core's existing readers run in an isolated Python subprocess to avoid importing
its top-level tools namespace into Yi Lab. No network, persistent cache or data copy.
"""
import argparse
import hashlib
import json
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CORE = ROOT / "core"
REVIEWED_HEAD = "4ed2e04464ffa217575b9e881fd58aa7ecf8f653"
EQUIPMENT_REVIEWED_HEAD = "de7eee71743b62a790117b6342583d2443c25e9a"
REFERENCE_TARGET = "7.3h"
R2_MODEL_PATCH = "7.3g"
INPUTS = {
    "ledger": "knowledge/research.json",
    "demand": "knowledge/consumer_demand.json",
    "backlog": "management/backlog.json",
    "owner": "evidence/owner_client_tooltip_intake_2026-12-10.json",
    "owner_items2": "evidence/owner_client_tooltip_intake_2026-12-11_items2.json",
    "owner_items3": "evidence/owner_client_tooltip_intake_2026-12-11_items3.json",
    "sources": "sources/registry.json",
    "rights": "sources/rights_review.json",
    "reported_changes": "patches/reported_changes.json",
    "item_single": "knowledge/item_single_review.json",
    "item_single_closure": "knowledge/item_single_static_closure.json",
    "item_item": "knowledge/item_pair_resolution.json",
    "item_rune": "knowledge/item_rune_resolution.json",
    "item_spell": "knowledge/item_spell_resolution.json",
    "item_rune_spell": "knowledge/item_spell_rune_resolution.json",
    "rune_rune_context": "knowledge/rune_pair_context_review.json",
    "rune_spell": "knowledge/rune_spell_resolution.json",
}
BASELINE_BLOBS = {
    "ledger": "3d2ae32e698a1431c9f5f6b963e484cfb6155422",
    "demand": "33ead33fecc7bde6161098264744b24b3f8881aa",
    "backlog": "d208fc099c4ccfe09965b4176626ecc48d68b3c8",
    "owner": "61e888b4d5e491811d35009a5f1bbf9631f757ab",
    "owner_items2": "d64ebcf7d8cf3e5d487784192171e9645d7e0908",
    "owner_items3": "6c81a6b886e733fdcd914111ae2db0bebe2fd0a3",
    "sources": "b23fca4a71fdb966f6af138c2d1c4dd220707097",
    "rights": "1cb43d93eda1883a21a60d46108ad2c404ee36a7",
    "reported_changes": "e621bbcac53268710147fc0e12beefd046b8a8b0",
    "item_single": "5b85b0e9970867f5f07d0edc8ba168005f5010ec",
    "item_single_closure": "d58ebec4f01404059ed7f37b895f8c4afdacad71",
    "item_item": "217e60c04c832bd4b9a171ec4148393a1379b5ac",
    "item_rune": "323d18877aa285e6f86796ea864270ff16db2ced",
    "item_spell": "e6eeda60fb116faf5592446de393e93081ef3bcc",
    "item_rune_spell": "7c2a59cdb8e9e674a5b44e8669e5cdf83ce8a45a",
    "rune_rune_context": "093783c661209034cba824e48b1374fd642fe840",
    "rune_spell": "cf7493228f89ce7d4274e2729bc858eccb1ae7bc",
}
HELPERS = {
    "tools/owner_documentary.py": "d94eede32d642a1e63360c3606ac4a473f4c9e9d",
    "tools/owner_items3.py": "2f5b023e7fbcfd4ae906032b8f791afe4b538f8a",
    "tools/owner_utilization.py": "a11672de62761579e02b1875513b76bfba0dddad",
    "tools/item_rift_scope.py": "65414152719eb411aa2512bd31dd9e2689227fc2",
    "tools/research_lookup.py": "6f4b6ad230bcf8af4943b56cbe7f682b7547c64f",
    "tools/check_research_batch.py": "f21cda27291009be2f7932af941274ff07f8c1fe",
    "tools/check_knowledge.py": "eb2156ef6096a4b82dfdbaf70bf256387373bf73",
    "tools/field_types.py": "6ec3b1adeb2f56174e44613906cf62dfb49c8b54",
}
SHARED_BACKLOG = ("combat_resolution", "spell_pair_resolution", "rune_pair_resolution",
                  "rune_spell_resolution", "item_single_review", "item_pair_resolution",
                  "item_rune_preparation", "item_spell_preparation", "item_spell_rune_resolution",
                  "interim_core_acceptance", "map_elements_phase")
SHARED_DOMAINS = {"mechanic", "game_rule", "map", "objective", "economy", "patch", "ranked_stat"}
YI_ENTITIES = {"champion:master-yi"} | {"ability:master-yi-" + s for s in "pqwer"}

def blob(raw):
    return hashlib.sha1(b"blob " + str(len(raw)).encode() + bytes([0]) + raw).hexdigest()

def read_source(key):
    raw = (CORE / INPUTS[key]).read_bytes()
    return json.loads(raw), blob(raw)

def query(operation="summary", **kwargs):
    """Public detached reference API; not used by combat or scenario execution."""
    req = {"operation": operation, **kwargs}
    proc = subprocess.run([sys.executable, "-I", str(Path(__file__).resolve()), "--worker"],
                          input=json.dumps(req, ensure_ascii=False, allow_nan=False),
                          capture_output=True, text=True, encoding="utf-8", cwd=CORE, timeout=60)
    if proc.returncode:
        raise ValueError(proc.stderr.strip() or "Core reference query failed")
    return json.loads(proc.stdout)

def verify_helpers():
    """Fail closed before importing any unreviewed Core helper code."""
    current = {p: blob((CORE / p).read_bytes()) for p in HELPERS}
    drift = [p for p in HELPERS if current[p] != HELPERS[p]]
    if drift:
        raise ValueError("Core reference helper revision changed; review adapter: " + ", ".join(drift))
    return current

def _worker(req):
    # Only in isolated worker; never mutate the parent process namespace.
    helper_blobs = verify_helpers()
    sys.path.insert(0, str(CORE))
    from tools.owner_documentary import project
    from tools.owner_utilization import build, calculate
    from tools.item_rift_scope import current_receipt, select, owner_items2_documentary
    from tools.owner_items3 import owner_items3_documentary, item_row
    from tools.research_lookup import lookup
    operation = req.get("operation")
    if operation not in ("summary", "entity", "section", "formula", "build"):
        raise ValueError("unsupported reference operation")
    allowed = {"summary": set(), "entity": {"entity_id", "field", "patch"},
               "section": {"name", "path"}, "formula": {"formula_id", "inputs", "monster"},
               "build": {"items", "patch"}}[operation]
    if set(req) - {"operation"} - allowed:
        raise ValueError("unexpected reference arguments")
    docs = {}
    blobs = {}
    # Read in place, once per invocation. Hash the current checkout, never
    # claim a changed file still belongs to REVIEWED_HEAD.
    for key in INPUTS:
        docs[key], blobs[key] = read_source(key)
    drift = [k for k in INPUTS if blobs[k] != BASELINE_BLOBS[k]]
    ledger = docs["ledger"]["records"]
    active = docs["backlog"]["active_development"]
    if len({r["id"] for r in ledger}) != len(ledger):
        raise ValueError("duplicate Core claim ID")
    acceptance = active["master_yi_total_documentary_acceptance"]
    if (acceptance["state"] != "bounded_documentary_scope_accepted_at_verified_baseline"
            or acceptance["runtime_activation_allowed"] or acceptance["release_admitted"]
            or active["champion_phase_scope"]["inter_champion"]["status"] != "deferred"):
        raise ValueError("Core scope/admission contract changed")
    yi_sections = sorted(k for k in active if k.startswith("master_yi_"))
    receipt = current_receipt(docs["demand"])
    item_ids = set(receipt["catalog_ids"])
    extra_items = {r["item_id"] for r in active["master_yi_item_role_depth"]["noncatalog_candidates"]}
    rune_ids = {r["rune_id"] for r in active["master_yi_rune_documentary_review"]["rows"]}
    spell_ids = {r["spell_id"] for r in active["master_yi_spell_documentary_review"]["rows"]}
    owner = project(docs["owner"], ledger)
    owner_rows = owner["rows"]
    # Validate the new receipts separately. Their observed scope is unknown;
    # never substitute for historical exact selection or the existing owner projection.
    owner2 = owner_items2_documentary(docs["owner_items2"], ledger, receipt)
    owner3 = owner_items3_documentary(docs["owner_items3"], ledger, receipt)
    owner2_by_id = {r["entity_id"]: r for r in owner2["rows"]}
    owner3_ids = {r["entity_id"] for r in owner3["rows"]}
    utilization = build(owner, docs["owner"], docs["rune_spell"])
    domain_by_entity = {r["entity_id"]: r["domain"] for r in ledger}
    # Owner-only shared map/mechanic identities may not exist in the ledger.
    allowed_ids = (YI_ENTITIES | item_ids | extra_items | rune_ids | spell_ids |
                   {e for e,d in domain_by_entity.items() if d in SHARED_DOMAINS} |
                   {r["entity_id"] for r in owner_rows
                    if r["entity_id"].split(":", 1)[0] in SHARED_DOMAINS})
    source_by_id = {r["id"]: r for r in docs["sources"]["sources"]}
    def entity(e, field=None, patch=REFERENCE_TARGET):
        if not isinstance(e, str) or e not in allowed_ids:
            raise ValueError("entity outside Yi/shared documentary scope")
        if not isinstance(patch, str) or not re.fullmatch(r"\d+\.\d+[a-z]?", patch):
            raise ValueError("explicit numbered patch required")
        if field is not None and (not isinstance(field, str) or not field):
            raise ValueError("invalid field")
        aliases = receipt["aliases"] if e in item_ids else {}
        hist = [r for r in ledger if aliases.get(r["entity_id"], r["entity_id"]) == e
                and (field is None or r["field"] == field)]
        fields = sorted({r["field"] for r in hist} | ({field} if field else set()))
        # The generic exact lookup never substitutes for strict item map review.
        if e in item_ids:
            strict = select(ledger, receipt, e, patch, field)
            exact = strict["records"]
            exact_ids = {r["record"]["id"] for r in exact}
            state = "strict_standard_item_reference" if exact else "no_strict_exact_item_reference"
        elif e in extra_items:
            exact = []
            exact_ids = set()
            state = "noncatalog_candidate_only"
        else:
            exact = {k: lookup(hist, e, k, patch, "global", "standard_balance") for k in fields}
            exact_ids = {r["id"] for r in hist if r["patch"] == patch and r["region"] == "global" and r["mode"] == "standard_balance"}
            state = "exact_scope_reference_navigation"
        # Never interpret Arena captures as Standard or claim an older owner
        # capture applies to a later requested patch. Keep observations visible.
        owner_e = [r for r in owner_rows if r["entity_id"] == e and (field is None or r["field"] == field)]
        owner_visible = [r for r in owner_e if r["state"] != "mode_excluded"] if patch == REFERENCE_TARGET else []
        other_owner = [r for r in owner_e if r not in owner_visible]
        equipment = {}
        if patch == REFERENCE_TARGET and e in item_ids | extra_items:
            if e in owner2_by_id:
                row = owner2_by_id[e]
                if field is not None:
                    row = {"entity_id": e, "name_vi": row["name_vi"],
                           "source_file_ids": row["source_file_ids"],
                           "fields": {k: v for k, v in row["fields"].items() if k == field},
                           "canonical_value": None, "current_shop_legal": None,
                           "historical_strict_catalog_member": row["historical_strict_catalog_member"],
                           "interaction_impact": {
                               **row["interaction_impact"],
                               "field_routes": [x for x in row["interaction_impact"]["field_routes"]
                                                if x["field"] == field],
                               "conditional_rules": [],
                           }}
                equipment["items2"] = row
            if e in owner3_ids:
                equipment["items3"] = item_row(owner3, e, field)
        yi = {}
        if e in YI_ENTITIES:
            if e.startswith("ability:"):
                slot = e[-1].upper()
                yi["slot"] = [r for r in active["master_yi_first_batch"]["slots"] if r["slot"] == slot]
                yi["questions"] = [r for r in active["master_yi_individual_depth"]["questions"] if r["slot"] == slot]
                yi["internal_pairs"] = [r for r in active["master_yi_documentary_pairs_item_start"]["pairs"] if slot in r["pair"].split("+")]
            else:
                yi["stats"] = active["master_yi_individual_depth"]["stat_endpoints"]
                yi["stat_reference_coverage"] = active["master_yi_individual_depth"]["stat_reference_coverage"]
        elif e in item_ids | extra_items:
            for key, section, rows_key in (
                ("role", "master_yi_item_role_depth", "identity_routes"),
                ("noncatalog", "master_yi_item_role_depth", "noncatalog_candidates"),
                ("targeted", "master_yi_item_role_depth", "targeted_depth"),
                ("owner_depth", "master_yi_item_role_depth", "owner_depth"),
                ("exception", "master_yi_item_exception_depth", "case_review"),
                ("residual", "master_yi_item_residual_review", "rows"),
                ("qa", "master_yi_item_documentary_qa", "findings")):
                yi[key] = [r for r in active[section][rows_key] if r["item_id"] == e]
        elif e in rune_ids:
            yi["rune"] = [r for r in active["master_yi_rune_documentary_review"]["rows"] if r["rune_id"] == e]
        elif e in spell_ids:
            yi["spell"] = [r for r in active["master_yi_spell_documentary_review"]["rows"] if r["spell_id"] == e]
            if e == "spell:teleport":
                yi["standard_overlay"] = active["master_yi_multi_component_exception_review"]["teleport_overlay"]
        return {"entity_id": e, "requested_patch": patch, "state": state,
                "exact_standard_reference": exact,
                "exact_records": [r for r in hist if r["id"] in exact_ids],
                "historical_or_other_scope": [r for r in hist if r["id"] not in exact_ids],
                "owner_documentary": owner_visible, "owner_excluded_or_other_patch": other_owner,
                "owner_equipment_documentary": equipment,
                "owner_equipment_scope_compatibility_required": True,
                "owner_priority": docs["owner"]["owner_source_priority"],
                "yi_receipts": yi,
                "formula_ids": [f["id"] for f in utilization["formula_recipes"] if f["entity_id"] == e],
                "sources": [source_by_id[k] for k in sorted({r["source_id"] for r in hist}) if k in source_by_id],
                "canonical_value": None, "current_legal": None,
                "runtime_activation_allowed": False}
    if operation == "summary":
        result = {"ledger_records": len(ledger), "ledger_domains": dict(Counter(r["domain"] for r in ledger)),
                  "yi_individual_records": sum(r["entity_id"] in YI_ENTITIES for r in ledger),
                  "historical_items": len(item_ids), "noncatalog_items": sorted(extra_items),
                  "runes": len(rune_ids), "spells": len(spell_ids),
                  "shared_ledger_records": sum(r["domain"] in SHARED_DOMAINS for r in ledger),
                  "yi_sections": yi_sections, "shared_backlog_sections": list(SHARED_BACKLOG),
                  "shared_document_sections": sorted(set(INPUTS) - {"ledger", "demand", "backlog", "owner", "owner_items2", "owner_items3"}),
                  "owner": owner["summary"], "owner_formula_count": len(utilization["formula_recipes"]),
                  "owner_equipment": {"items2": len(owner2["rows"]), "items3": len(owner3["rows"]),
                                      "combined_identity_candidates": owner3["inventory"]["combined_distinct_identity_candidates"],
                                      "observed_patch": None, "observed_mode": None,
                                      "canonical_admission": False},
                  "owner_component_count": len(utilization["component_references"]),
                  "owner_pair_count": len(utilization["pair_references"]),
                  "yi_acceptance": acceptance, "reported_changes": len(docs["reported_changes"]["changes"])}
    elif operation == "entity":
        result = entity(req["entity_id"], req.get("field"), req.get("patch", REFERENCE_TARGET))
    elif operation == "build":
        names = req["items"]
        if not isinstance(names, list) or not 1 <= len(names) <= 16 or any(not isinstance(n, str) for n in names) or len(set(names)) != len(names):
            raise ValueError("explicit unique build item names required")
        ids = ["item:" + re.sub(r"[^a-z0-9]+", "-", n.lower()).strip("-") for n in names]
        if len(set(ids)) != len(ids) or not set(ids) <= item_ids:
            raise ValueError("unreviewed build item identity")
        result = {"items": [{"name": n, **entity(e, patch=req.get("patch", REFERENCE_TARGET))}
                            for n,e in zip(names, ids)], "applied_to_model": False}
    elif operation == "formula":
        formula = next((f for f in utilization["formula_recipes"] if f["id"] == req["formula_id"]), None)
        if formula is None:
            raise ValueError("unknown owner formula")
        inputs = req.get("inputs")
        monster = req.get("monster", False)
        if type(monster) is not bool or not isinstance(inputs, list):
            raise ValueError("explicit formula inputs")
        if monster and formula["operation"] != "bounded_hit":
            raise ValueError("monster branch unavailable")
        result = {"formula": formula, "inputs": inputs, "monster": monster,
                  "value": calculate(formula, inputs, monster=monster), "actual_result": None,
                  "applied_to_model": False}
    else:
        name = req["name"]
        # Explicit receipt and document navigation; never allow arbitrary paths
        # or wholesale raw ledger export. Choose a subpath for shared documents.
        if name in yi_sections or name in SHARED_BACKLOG or name == "champion_phase_scope":
            obj = active[name]
        elif name in INPUTS and name not in ("ledger", "demand", "backlog", "owner", "owner_items2", "owner_items3"):
            obj = docs[name]
            if not req.get("path"):
                raise ValueError("choose a shared document field")
        elif name == "owner_policy":
            obj = {"priority": docs["owner"]["owner_source_priority"],
                   "policy": docs["owner"]["reconciliation"]["policy"],
                   "remaining": docs["owner"]["reconciliation"]["utilization_policy"]}
        else:
            raise ValueError("unknown reference section")
        path = req.get("path", [])
        if not isinstance(path, list) or any(not isinstance(k, str) or not k for k in path):
            raise ValueError("invalid section path")
        for k in path:
            if not isinstance(obj, dict) or k not in obj:
                raise ValueError("unknown section field")
            obj = obj[k]
        result = {"section": name, "path": path, "reference": obj}
    return {"schema": 1, "kind": "core_documentary_reference", "game": "Wild Rift",
            "documentary_target": REFERENCE_TARGET, "model_patch_unchanged": R2_MODEL_PATCH,
            "reviewed_head": REVIEWED_HEAD, "equipment_reviewed_head": EQUIPMENT_REVIEWED_HEAD,
            "source_blobs": blobs, "helper_blobs": helper_blobs,
            "source_state": "reviewed_snapshot" if not drift else "changed_checkout_reference_only",
            "changed_source_keys": drift, "canonical_admission": False,
            "runtime_activation_allowed": False, "client_verified": False,
            "release_admitted": False, "result": result}

def main():
    if sys.argv[1:] == ["--worker"]:
        try:
            print(json.dumps(_worker(json.load(sys.stdin)), ensure_ascii=False, allow_nan=False, sort_keys=True))
            return 0
        except (ValueError, TypeError, KeyError, OSError, OverflowError) as exc:
            print(str(exc), file=sys.stderr)
            return 1
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="operation", required=True)
    sub.add_parser("summary")
    e = sub.add_parser("entity")
    e.add_argument("entity_id")
    e.add_argument("--field")
    e.add_argument("--patch", default=REFERENCE_TARGET)
    s = sub.add_parser("section")
    s.add_argument("name")
    s.add_argument("path", nargs="*")
    c = sub.add_parser("formula")
    c.add_argument("formula_id")
    c.add_argument("inputs", nargs="*", type=float)
    c.add_argument("--monster", action="store_true")
    b = sub.add_parser("build")
    b.add_argument("items", nargs="+")
    b.add_argument("--patch", default=REFERENCE_TARGET)
    args = vars(p.parse_args())
    op = args.pop("operation")
    try:
        print(json.dumps(query(op, **args), ensure_ascii=False, indent=2, allow_nan=False, sort_keys=True))
        return 0
    except (ValueError, OSError, subprocess.SubprocessError) as exc:
        print(json.dumps({"status": "invalid", "error": str(exc)}, ensure_ascii=False))
        return 1

if __name__ == "__main__":
    raise SystemExit(main())
