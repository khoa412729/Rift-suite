import json
import subprocess
import sys
import unittest
from pathlib import Path
from tools.check_research_batch import load
from tools.r2_local_reader import read_originals

class MasterYiFirstBatchTests(unittest.TestCase):
    def test_reuse_and_documentary_boundaries(self):
        x = load("management/backlog.json")["active_development"]["master_yi_first_batch"]
        root = Path(__file__).resolve().parents[2]
        k, p = read_originals(root / "laboratory", load("baseline/r2_manifest.json"))
        yi = next(c for c in k["champions"] if c["name"] == "Master Yi")
        # Exercise the real consumer projection, without importing its module
        # namespace or requiring a duplicated file in the Core checkout.
        projected = json.loads(subprocess.check_output(
            [sys.executable, "-c",
             "import json; from yilab.historical_r2 import load_catalog, load_stats; "
             "print(json.dumps({'yi': load_catalog()['yi'], 'stats': load_stats()}))"],
            cwd=root / "yi-lab", text=True))
        cat, stats = projected["yi"], projected["stats"]
        self.assertEqual(cat, yi)
        self.assertEqual(stats["stats"], p["stats"]["Master Yi"])
        self.assertEqual(stats["growth"], p["growth"])
        self.assertEqual({s["slot"] for s in x["slots"]}, set("PQWER"))
        rows = {r["id"]: r for r in load("knowledge/research.json")["records"]}
        candidates = {r["id"]: r for r in x["source_review"]}
        self.assertEqual(len(candidates), 20)
        for s in x["slots"]:
            a = next(a for a in yi["abilities"] if a["slot"] == s["slot"])
            self.assertEqual(s["name"], a["name"])
            self.assertEqual(s["inherited_component_keys"], [c["key"] for c in a["scaling"]["components"]])
            self.assertTrue(all(rows[i]["entity_id"] == s["entity_id"] for i in s["core_existing_claim_ids"]))
            self.assertTrue(s["review_candidate_ids"])
            self.assertTrue(all(candidates[i]["entity_id"] == s["entity_id"] for i in s["review_candidate_ids"]))
            self.assertFalse(s["exact_current_admitted"])
        self.assertTrue(all(r["mode"] != "aaa_aram" and r["patch"] != "7.3h" for r in candidates.values()))
        self.assertTrue(all(r["state"] == "reference_candidate_not_ledger_admitted" for r in candidates.values()))
        self.assertFalse(x["runtime_activation_allowed"])
        self.assertFalse(x["release_admitted"])
        self.assertEqual(x["metrics"]["ledger_added"], 0)

    def test_existing_strategy_and_acceptance_pointers(self):
        x = load("management/backlog.json")["active_development"]["master_yi_first_batch"]
        root = Path(__file__).resolve().parents[2]
        claims = json.loads((root / "strategy/v1c/research/claims.json").read_text())["claims"]
        self.assertEqual(set(x["strategy_claim_ids"]), {r["id"] for r in claims if r["champion"] == "Master Yi"})
        cases = json.loads((root / "yi-lab/quality/acceptance_matrix.json").read_text())["cases"]
        self.assertEqual(set(x["acceptance_case_ids"]), {r["id"] for r in cases})
        self.assertTrue(x["external_empirical_deferred"])

    def test_integrated_publisher_references(self):
        from tools.research_lookup import lookup
        b = load("management/backlog.json")["active_development"]
        integration = b["master_yi_ledger_integration"]
        rows = load("knowledge/research.json")["records"]
        added = rows[integration["ledger_before"]:integration["ledger_after"]]
        self.assertEqual([r["id"] for r in added], integration["added_claim_ids"])
        self.assertEqual(len(added), 21)
        self.assertEqual({r["entity_id"] for r in added if r["field"] == "effect.rule"}, {"ability:master-yi-"+s for s in "pqwer"})
        for r in added:
            self.assertEqual(r["source_id"], "riot_global")
            self.assertNotEqual(r["patch"], "7.3h")
            self.assertIsNone(lookup(rows, r["entity_id"], r["field"], "7.3h", "global", "ranked")["canonical_value"])
        self.assertEqual(b["champion_phase_scope"]["inter_champion"]["status"], "deferred")
        self.assertFalse(b["champion_phase_scope"]["inter_champion"]["expand_existing"])
        self.assertFalse(integration["release_admitted"])

    def test_individual_depth_receipt(self):
        from tools.research_lookup import lookup
        from itertools import combinations
        b = load("management/backlog.json")["active_development"]
        x = b["master_yi_individual_depth"]
        rows = load("knowledge/research.json")["records"]
        added = rows[x["ledger_before"]:x["ledger_after"]]
        self.assertEqual([r["id"] for r in added], x["added_claim_ids"])
        self.assertEqual(len(added), 29)
        self.assertEqual(sum(r["source_id"] == "riot_global" for r in added), 15)
        self.assertEqual(sum(r["source_id"] == "wrpocket" for r in added), 14)
        by_id = {r["id"]: r for r in rows}
        self.assertEqual({(q["slot"], q["question_index"]) for q in x["questions"]}, {(s,i) for s in "PQWER" for i in range(3)})
        for q in x["questions"]:
            self.assertTrue(q["residual"])
            self.assertTrue(set(q["claim_ids"]) <= by_id.keys())
            self.assertFalse(q["exact_current_admitted"])
        self.assertEqual({q["pair"] for q in x["initial_intra_champion_routes"]}, {"+".join(p) for p in combinations("PQWER",2)})
        for r in added:
            self.assertIsNone(lookup(rows,r["entity_id"],r["field"],"7.3h","global","ranked")["canonical_value"])
        self.assertEqual(b["champion_phase_scope"]["inter_champion"]["status"], "deferred")
        self.assertFalse(x["release_admitted"])
        self.assertFalse(x["runtime_activation_allowed"])

    def test_documentary_pairs_and_item_start(self):
        from itertools import combinations
        b = load("management/backlog.json")["active_development"]
        x = b["master_yi_documentary_pairs_item_start"]
        self.assertEqual(x["individual"]["state"], "bounded_documentary_review_closed")
        self.assertEqual(x["individual"]["residuals_retained"], len(b["master_yi_individual_depth"]["questions"]))
        self.assertEqual({p["pair"] for p in x["pairs"]}, {"+".join(p) for p in combinations("PQWER", 2)})
        self.assertEqual(len(x["pairs"]), 10)
        rows = {r["id"] for r in load("knowledge/research.json")["records"]}
        for p in x["pairs"]:
            self.assertTrue(p["event"] and p["analysis"] and p["residual"])
            self.assertTrue(set(p["prior_refs"]) <= rows)
            self.assertIsNone(p["actual_result"])
            self.assertFalse(p["exact_current_admitted"])
        s = x["item_start"]
        cat = set(load("knowledge/consumer_demand.json")["item_rift_scope"]["catalog_ids"])
        rel = {r["id"] for r in load("knowledge/item_pair_resolution.json")["relations"]}
        self.assertEqual(len(cat), s["historical_catalog_count"])
        ids = {r["item_id"] for r in s["selected_items"]}
        self.assertEqual(len(ids), len(s["selected_items"]))
        self.assertTrue(ids <= cat)
        self.assertEqual(len(ids) + s["remaining_identity_count"], len(cat))
        for r in s["selected_items"]:
            self.assertTrue(set(r["slots"]) <= set("PQWER"))
            self.assertTrue(set(r["prior_relation_ids"]) <= rel)
            self.assertTrue(set(r["claim_ids"]) <= rows)
            self.assertIsNone(r["actual_result"])
            self.assertFalse(r["exact_current_admitted"])
        self.assertFalse(x["runtime_activation_allowed"] or x["release_admitted"])
        self.assertTrue(x["external_empirical_deferred"])
        self.assertEqual(b["champion_phase_scope"]["inter_champion"]["status"], "deferred")

    def test_yi_item_role_depth(self):
        b = load("management/backlog.json")["active_development"]
        x = b["master_yi_item_role_depth"]
        cat = set(load("knowledge/consumer_demand.json")["item_rift_scope"]["catalog_ids"])
        item = load("knowledge/item_pair_resolution.json")
        pools = {k:v["members"] for e in ("root_rule_expansion","scaling_context_expansion","temporal_event_expansion") for k,v in item[e]["pools"].items()}
        groups = {g["id"]:g for g in x["groups"]}
        gp = [k for g in groups.values() for k in g["pools"]]
        self.assertEqual(set(gp), set(pools))
        self.assertEqual(len(gp), len(set(gp)))
        rows = x["identity_routes"]
        self.assertEqual(len(rows), len(cat))
        self.assertEqual({r["item_id"] for r in rows}, cat)
        ids = {r["id"]:r["entity_id"] for r in load("knowledge/research.json")["records"]}
        prior = {r["item_id"] for r in b["master_yi_documentary_pairs_item_start"]["item_start"]["selected_items"]}
        self.assertEqual({r["item_id"] for r in rows if r["prior_targeted"]}, prior)
        for r in rows:
            expected = {k for k,v in pools.items() if r["item_id"] in v}
            self.assertEqual(set(r["pools"]), expected)
            self.assertTrue(r["groups"] and set(r["groups"]) <= groups.keys())
            self.assertTrue({g["id"] for g in groups.values() if expected.intersection(g["pools"])} <= set(r["groups"]))
            if not expected:
                self.assertTrue(r["supplement"] and (r["supplement_claim_ids"] or r["owner_capture_refs"]))
            self.assertTrue(all(ids[i] == r["item_id"] for i in r.get("supplement_claim_ids", [])))
            self.assertFalse(r["current_admission"])
            self.assertIsNone(r["actual_result"])
        extra = {r["item_id"] for r in x["noncatalog_candidates"]}
        candidates = {r["entity_id"] for r in load("knowledge/item_single_review.json")["depth_review"]["integrated_field_pass"]["rows"]}
        self.assertEqual(extra, candidates-cat)
        self.assertEqual(x["metrics"]["role_routed"], len(cat))
        self.assertEqual(x["metrics"]["unrouted"], 0)
        self.assertEqual(x["metrics"]["role_links"], sum(len(r["groups"]) for r in rows))
        for c in x["targeted_depth"]:
            self.assertTrue(c["residual"] and c["finding"])
            self.assertTrue(all(ids[i] == c["item_id"] for i in c["claim_ids"]))
            self.assertFalse(c["current_admission"])
            self.assertIsNone(c["actual_result"])
        for c in x["owner_depth"]:
            self.assertTrue(c["owner_capture_refs"] and c["item_id"] in cat)
            self.assertFalse(c["current_admission"])
        self.assertFalse(x["runtime_activation_allowed"] or x["release_admitted"])
        self.assertEqual(b["champion_phase_scope"]["inter_champion"]["status"], "deferred")

    def test_yi_item_exception_depth(self):
        b = load("management/backlog.json")["active_development"]
        x = b["master_yi_item_exception_depth"]
        prev = b["master_yi_item_role_depth"]
        old = b["master_yi_documentary_pairs_item_start"]["item_start"]["selected_items"]
        rows = {r["id"]:r for r in load("knowledge/research.json")["records"]}
        cat = set(load("knowledge/consumer_demand.json")["item_rift_scope"]["catalog_ids"])
        cases = x["case_review"]
        self.assertEqual(len(cases), x["metrics"]["new_targeted_cases"])
        self.assertEqual(len({r["item_id"] for r in cases}), len(cases))
        for c in cases:
            self.assertIn(c["item_id"], cat)
            self.assertTrue(c["finding"] and c["residual"] and c["claim_ids"])
            self.assertTrue(set(c["slots"]) <= set("PQWER"))
            self.assertTrue(all(rows[i]["entity_id"] == c["item_id"] and rows[i]["patch"] == c["source_patch"] for i in c["claim_ids"]))
            self.assertFalse(c["current_admission"])
            self.assertIsNone(c["actual_result"])
        deep = {r["item_id"] for r in prev["targeted_depth"] + prev["owner_depth"] + cases}
        self.assertEqual(len(deep), x["metrics"]["unique_items_with_targeted_depth"])
        self.assertTrue({r["item_id"] for r in old} <= deep)
        correction = next(r for r in x["corrections"] if r["id"] == "kraken_item_damage_type")
        self.assertIn("physical", rows[correction["claim_ids"][0]]["value"]["effect"].lower())
        self.assertIn("physical", correction["corrected"])
        g = next(r for r in x["corrections"] if r["id"] == "magic_item_group_precision")
        self.assertEqual(set(g["magic_only_pools"] + g["generic_pools"]), set(next(z for z in prev["groups"] if z["id"] == "magic_item_damage")["pools"]))
        self.assertFalse(x["runtime_activation_allowed"] or x["release_admitted"])
        self.assertTrue(x["external_empirical_deferred"])

    def test_yi_item_residual_catalog_partition(self):
        b = load("management/backlog.json")["active_development"]
        x = b["master_yi_item_residual_review"]
        prev = b["master_yi_item_role_depth"]
        exception = b["master_yi_item_exception_depth"]
        cat = set(load("knowledge/consumer_demand.json")["item_rift_scope"]["catalog_ids"])
        targeted = {r["item_id"] for r in prev["targeted_depth"] + prev["owner_depth"] + exception["case_review"]}
        residual = x["rows"]
        residual_ids = {r["item_id"] for r in residual}
        self.assertEqual(len(residual_ids), len(residual))
        self.assertFalse(targeted & residual_ids)
        self.assertEqual(targeted | residual_ids, cat)
        ledger = load("knowledge/research.json")["records"]
        roles = {r["item_id"]: set(r["groups"]) for r in prev["identity_routes"]}
        for r in residual:
            expected = {z["id"] for z in ledger if z["entity_id"] == r["item_id"] and z["field"] == "effect.rule"}
            self.assertEqual(set(r["rule_claim_ids"]), expected)
            self.assertEqual(set(r["groups"]), roles[r["item_id"]])
            self.assertTrue(r["finding"] and r["residual"])
            if expected:
                self.assertEqual(r["disposition"], "effect_rule_reviewed")
            self.assertFalse(r["current_admission"])
            self.assertIsNone(r["actual_result"])
        from collections import Counter
        self.assertEqual(dict(Counter(r["disposition"] for r in residual)), x["metrics"]["partition_counts"])
        self.assertEqual(x["metrics"]["unreviewed_in_catalog"], 0)
        self.assertFalse(x["acceptance"]["all_current_mechanics_verified"])
        self.assertFalse(x["runtime_activation_allowed"] or x["release_admitted"])

    def test_yi_item_documentary_qa_scope(self):
        b = load("management/backlog.json")["active_development"]
        x = b["master_yi_item_documentary_qa"]
        d = b["master_yi_item_role_depth"]
        e = b["master_yi_item_exception_depth"]
        z = b["master_yi_item_residual_review"]
        cat = set(load("knowledge/consumer_demand.json")["item_rift_scope"]["catalog_ids"])
        deep = {r["item_id"] for r in d["targeted_depth"] + d["owner_depth"] + e["case_review"]}
        residual = {r["item_id"] for r in z["rows"]}
        self.assertFalse(deep & residual)
        self.assertEqual(deep | residual, cat)
        extra = {r["item_id"] for r in d["noncatalog_candidates"]}
        findings = x["findings"]
        self.assertEqual(len(findings), len({r["item_id"] for r in findings}))
        self.assertEqual({r["item_id"] for r in findings if not r["catalog_member"]}, extra)
        for r in findings:
            self.assertEqual(r["catalog_member"], r["item_id"] in cat)
            self.assertTrue(r["finding"] and r["residual"])
            self.assertTrue(set(r["sources"]) <= x["source_index"].keys())
            self.assertIsNone(r["actual_result"])
            self.assertFalse(r["current_admission"])
        self.assertEqual({r["slot"] for r in x["yi_addendum"]["findings"]}, set("PQWER"))
        self.assertEqual(x["source_index"]["yi"]["patch"], "unknown")
        self.assertEqual(x["source_index"]["wikiYi"]["kind"], "search_excerpt_discovery_only")
        self.assertEqual(x["metrics"]["unreviewed_catalog"], 0)
        self.assertFalse(x["runtime_activation_allowed"] or x["release_admitted"])
        self.assertEqual(b["champion_phase_scope"]["inter_champion"]["status"], "deferred")

    def test_yi_rune_documentary_review(self):
        b = load("management/backlog.json")["active_development"]
        x = b["master_yi_rune_documentary_review"]
        d = load("knowledge/consumer_demand.json")["rune_pair_resolution"]
        o = load("evidence/owner_client_tooltip_intake_2026-12-10.json")
        owner = {}
        for f in next(z for z in o["folders"] if z["name"] == "Runes")["files"]:
            for e in f.get("sample", {}).get("entities", []):
                i = o["reconciliation"]["identity_aliases"].get(e["entity_candidate"], {}).get("entity_id")
                if i:
                    owner.setdefault(i, set()).add((f["id"], e["entity_candidate"]))
        l = load("knowledge/research.json")["records"]
        self.assertEqual(len(x["rows"]), 52)
        self.assertEqual({r["rune_id"] for r in x["rows"]}, set(d["catalog"]))
        for r in x["rows"]:
            i = r["rune_id"]
            self.assertEqual(r["components"], d["components"][i])
            self.assertEqual({(p["file_id"], p["label"]) for p in r["owner_refs"]}, owner[i])
            self.assertEqual(set(r["historical_rule_ids"]), {z["id"] for z in l if z["entity_id"] == i and z["field"] == "effect.rule"})
            self.assertTrue(r["slots"] and set(r["slots"]) <= set("PQWER"))
            self.assertTrue(r["finding"] and r["residual"])
            self.assertFalse(r["current_admission"])
            self.assertIsNone(r["actual_result"])
        self.assertEqual(x["metrics"]["slot_links"], sum(len(r["slots"]) for r in x["rows"]))
        self.assertEqual(x["metrics"]["owner_matched"], 52)
        self.assertEqual(x["metrics"]["unreviewed"], 0)
        self.assertFalse(x["runtime_activation_allowed"] or x["release_admitted"])
        self.assertEqual(b["champion_phase_scope"]["inter_champion"]["status"], "deferred")
        self.assertTrue(x["external_empirical_deferred"])
        self.assertEqual(b["master_yi_item_documentary_qa"]["acceptance"]["verified_commit"], x["baseline"])

    def test_yi_spell_and_multi_component_documentary_review(self):
        b = load("management/backlog.json")["active_development"]
        x = b["master_yi_spell_documentary_review"]
        d = load("knowledge/consumer_demand.json")["spell_pair_resolution"]
        o = load("evidence/owner_client_tooltip_intake_2026-12-10.json")
        l = load("knowledge/research.json")["records"]
        owner = {}
        for f in next(z for z in o["folders"] if "spell" in z["name"].lower())["files"]:
            e = f["sample"]
            i = o["reconciliation"]["identity_aliases"][e["entity_candidate"]]["entity_id"]
            owner.setdefault(i, set()).add((f["id"], e["entity_candidate"]))
        self.assertEqual(len(x["rows"]), 9)
        self.assertEqual({z["spell_id"] for z in x["rows"]}, set(d["catalog"]))
        for z in x["rows"]:
            i = z["spell_id"]
            self.assertEqual({(p["file_id"], p["label"]) for p in z["owner_refs"]}, owner[i])
            self.assertEqual(set(z["historical_rule_ids"]), {p["id"] for p in l if p["entity_id"] == i and p["field"] == "effect.rule"})
            self.assertTrue(z["finding"] and z["residual"])
            self.assertTrue(set(z["slots"]) <= set("PQWER"))
            self.assertFalse(z["current_admission"])
            self.assertIsNone(z["actual_result"])
        self.assertEqual([z["spell_id"] for z in x["rows"] if z["disposition"] == "arena_capture_excluded_standard_unresolved"], ["spell:teleport"])
        self.assertFalse(x["runtime_activation_allowed"] or x["release_admitted"])
        self.assertEqual(b["master_yi_rune_documentary_review"]["acceptance"]["verified_commit"], x["baseline"])
        m = b["master_yi_multi_component_start"]
        items = {z["item_id"] for z in b["master_yi_item_role_depth"]["identity_routes"]}
        runes = {z["rune_id"] for z in b["master_yi_rune_documentary_review"]["rows"]}
        spells = set(d["catalog"]) - {"spell:teleport"}
        self.assertEqual(len({z["id"] for z in m["scenarios"]}), m["metrics"]["scenarios"])
        for z in m["scenarios"]:
            self.assertTrue(z["items"] and set(z["items"]) <= items)
            self.assertTrue(z["runes"] and set(z["runes"]) <= runes)
            self.assertTrue(z["spells"] and set(z["spells"]) <= spells)
            self.assertTrue(z["finding"] and z["residual"] and set(z["slots"]) <= set("PQWER"))
            self.assertFalse(z["current_admission"])
            self.assertIsNone(z["actual_result"])
        self.assertFalse(m["runtime_activation_allowed"] or m["release_admitted"])
        self.assertEqual(b["champion_phase_scope"]["inter_champion"]["status"], "deferred")

    def test_yi_multi_component_family_routing(self):
        from collections import Counter
        b = load("management/backlog.json")["active_development"]
        x = b["master_yi_multi_component_family_review"]
        item_rows = b["master_yi_item_role_depth"]["identity_routes"]
        rune_rows = b["master_yi_rune_documentary_review"]["rows"]
        spell_rows = [z for z in b["master_yi_spell_documentary_review"]["rows"] if z["spell_id"] != "spell:teleport"]
        items = {z["item_id"]: set() for z in item_rows}
        runes = {z["rune_id"]: set() for z in rune_rows}
        spells = {z["spell_id"]: set() for z in spell_rows}
        groups = {z["id"] for z in b["master_yi_item_role_depth"]["groups"]}
        self.assertEqual(len({f["id"] for f in x["families"]}), x["metrics"]["family_count"])
        for f in x["families"]:
            self.assertTrue(set(f["item_groups"]) <= groups)
            self.assertEqual(set(f["item_ids"]), {z["item_id"] for z in item_rows if set(z["groups"]) & set(f["item_groups"])})
            self.assertTrue(set(f["rune_ids"]) <= runes.keys())
            self.assertTrue(set(f["spell_ids"]) <= spells.keys())
            self.assertTrue(f["rule"] and f["conditional_precedence"] and f["owner_context"])
            self.assertTrue(set(f["slots"]) <= set("PQWER"))
            self.assertFalse(f["current_admission"])
            self.assertIsNone(f["actual_result"])
            for i in f["item_ids"]:
                items[i].add(f["id"])
            for i in f["rune_ids"]:
                runes[i].add(f["id"])
            for i in f["spell_ids"]:
                spells[i].add(f["id"])
        self.assertEqual(x["metrics"]["nominal_triples"], len(items)*len(runes)*len(spells))
        self.assertEqual(x["metrics"]["pair_route_counts"], {
            "item_rune": sum(bool(a & b) for a in items.values() for b in runes.values()),
            "item_spell": sum(bool(a & b) for a in items.values() for b in spells.values()),
            "rune_spell": sum(bool(a & b) for a in runes.values() for b in spells.values())})
        total = Counter()
        for sid, fs in spells.items():
            c = Counter(dict.fromkeys(x["metrics"]["partition"], 0))
            for fi in items.values():
                for fr in runes.values():
                    n = sum([bool(fi & fr), bool(fi & fs), bool(fr & fs)])
                    k = "shared_family_candidate" if fi & fr & fs else "bridge_question" if n >= 2 else "one_edge_only" if n == 1 else "no_mapped_edge"
                    c[k] += 1
            self.assertEqual(dict(c), x["metrics"]["by_spell"][sid])
            total.update(c)
        self.assertEqual(dict(total), x["metrics"]["partition"])
        for key, mapping in (("items", items), ("runes", runes), ("spells", spells)):
            self.assertEqual(set(x["metrics"]["unrouted"][key]), {i for i, f in mapping.items() if not f})
        old = load("knowledge/item_spell_rune_resolution.json")
        self.assertEqual(set(x["prior_interface_ids"]), {z["id"] for z in old["multi_component_interface_review"]["interfaces"]})
        self.assertEqual(set(x["prior_chain_ids"]), {z["id"] for z in old["multi_component_temporal_review"]["chains"]})
        self.assertFalse(x["runtime_activation_allowed"] or x["release_admitted"])
        self.assertEqual(b["champion_phase_scope"]["inter_champion"]["status"], "deferred")

    def test_yi_multi_component_exception_review(self):
        from collections import Counter
        b = load("management/backlog.json")["active_development"]
        x = b["master_yi_multi_component_exception_review"]
        prev = b["master_yi_multi_component_family_review"]
        d = load("knowledge/consumer_demand.json")
        purchase = load("knowledge/item_pair_resolution.json")["purchase_groups"]
        ledger = {z["id"]: z for z in load("knowledge/research.json")["records"]}
        o = x["teleport_overlay"]
        self.assertTrue(all(ledger[i]["entity_id"] == "spell:teleport" for i in o["ledger_refs"]))
        self.assertEqual(ledger["7.3h-teleport-cooldown"]["value"], 180)
        self.assertEqual(ledger["7.3h-teleport-cooldown"]["mode"], "standard_balance")
        self.assertEqual(o["owner_capture_disposition"], "arena_capture_excluded")
        self.assertFalse(o["current_admission"])
        self.assertEqual({z["scenario_id"] for z in x["scenario_depth"]}, {z["id"] for z in b["master_yi_multi_component_start"]["scenarios"]})
        self.assertEqual(len(x["scenario_depth"]), x["metrics"]["scenarios"])
        for z in x["scenario_depth"]:
            self.assertTrue(set(z["family_ids"]) <= {f["id"] for f in prev["families"]})
            self.assertTrue(z["boundary"] and z["conditional_example"] and z["residual"] and z["actor_roles"])
            self.assertTrue(all(len(e)==2 and e[0]!=e[1] for e in z["precedence"]))
            self.assertIsNone(z["selected_global_order"])
            self.assertIsNone(z["actual_result"])
            self.assertFalse(z["current_admission"])
        self.assertEqual(sum(len(z["precedence"]) for z in x["scenario_depth"]), x["metrics"]["conditional_precedence_edges"])
        items = {z["item_id"]: set() for z in b["master_yi_item_role_depth"]["identity_routes"]}
        runes = {z["rune_id"]: set() for z in b["master_yi_rune_documentary_review"]["rows"]}
        spells = {z["spell_id"]: set() for z in b["master_yi_spell_documentary_review"]["rows"]}
        for f in prev["families"]:
            for k, mapping in (("item_ids", items), ("rune_ids", runes), ("spell_ids", spells)):
                for j in f[k]:
                    mapping[j].add(f["id"])
            if f["id"] in o["family_ids"]:
                spells["spell:teleport"].add(f["id"])
        overlay = x["routing_overlay"]
        total = Counter()
        for sid, fs in spells.items():
            c = Counter(dict.fromkeys(overlay["partition"], 0))
            for fi in items.values():
                for fr in runes.values():
                    n = sum([bool(fi & fr), bool(fi & fs), bool(fr & fs)])
                    k = "shared_family_candidate" if fi & fr & fs else "bridge_question" if n >= 2 else "one_edge_only" if n == 1 else "no_mapped_edge"
                    c[k] += 1
            self.assertEqual(dict(c), overlay["by_spell"][sid])
            if sid != "spell:teleport":
                self.assertEqual(dict(c), prev["metrics"]["by_spell"][sid])
            total.update(c)
        self.assertEqual(dict(total), overlay["partition"])
        self.assertEqual(sum(total.values()), overlay["nominal"])
        self.assertEqual(overlay["nominal"], len(items)*len(runes)*len(spells))
        layout = {z["entity_id"]: z for z in d["rune_consumer_layout_reconciliation"]["inventory"]}
        for z in x["loadouts"]:
            self.assertEqual((len(z["items"]),len(z["runes"]),len(z["spells"])), (6,5,2))
            self.assertTrue(set(z["items"]) <= items.keys() and set(z["runes"]) <= runes.keys() and set(z["spells"]) <= spells.keys())
            g = z["guards"]
            self.assertEqual(g["historical_purchase_conflicts"], [p["id"] for p in purchase if sum(i in p["members"] for i in z["items"]) > 1])
            k = [layout[i] for i in z["runes"] if layout[i]["declared_path"]=="keystone"]
            minor = [layout[i] for i in z["runes"] if layout[i]["declared_path"]!="keystone"]
            valid = len(k)==1 and len(minor)==4 and any(len([q for q in minor if q["declared_path"]==p])==3 and len({q["declared_row"] for q in minor if q["declared_path"]==p})==3 for p in ("precision","domination","resolve","sorcery"))
            self.assertEqual(g["declared_rune_structure_valid"], valid)
            self.assertEqual(g["duplicate_spell_identity"], len(set(z["spells"]))!=2)
            self.assertIsNone(g["current_legal"])
            self.assertIsNone(z["actual_result"])
            self.assertFalse(z["current_admission"])
        self.assertEqual(x["metrics"]["structural_negative"], sum(not z["guards"]["declared_rune_structure_valid"] or z["guards"]["duplicate_spell_identity"] or bool(z["guards"]["historical_purchase_conflicts"]) for z in x["loadouts"]))
        self.assertFalse(x["runtime_activation_allowed"] or x["release_admitted"])
        self.assertEqual(b["champion_phase_scope"]["inter_champion"]["status"], "deferred")

    def test_master_yi_total_documentary_acceptance(self):
        from itertools import combinations
        b = load("management/backlog.json")["active_development"]
        x = b["master_yi_total_documentary_acceptance"]
        m = x["metrics"]
        ledger = {r["id"] for r in load("knowledge/research.json")["records"]}
        ids = b["master_yi_ledger_integration"]["added_claim_ids"] + b["master_yi_individual_depth"]["added_claim_ids"]
        self.assertEqual(len(ids), m["ledger_additions"])
        self.assertEqual(len(set(ids)), len(ids))
        self.assertTrue(set(ids) <= ledger)
        questions = b["master_yi_individual_depth"]["questions"]
        self.assertEqual(len(questions), m["individual_questions"])
        self.assertEqual(sum(q["state"] == "reference_addressed" for q in questions), m["individual_reference_addressed"])
        self.assertEqual(sum(q["state"] == "source_limited" for q in questions), m["individual_source_limited"])
        self.assertTrue(all(q["residual"] and not q["exact_current_admitted"] for q in questions))
        pairs = b["master_yi_documentary_pairs_item_start"]["pairs"]
        self.assertEqual(len(pairs), m["internal_pairs"])
        self.assertEqual({p["pair"] for p in pairs}, {"+".join(z) for z in combinations("PQWER", 2)})
        self.assertEqual(sum(p["state"] == "conditional_reference" for p in pairs), m["conditional_pairs"])
        self.assertEqual(sum(p["state"] == "source_limited" for p in pairs), m["source_limited_pairs"])
        self.assertTrue(all(p["residual"] and p["actual_result"] is None and not p["exact_current_admitted"] for p in pairs))
        d = b["master_yi_multi_component_exception_review"]
        self.assertEqual(len(d["scenario_depth"]), m["scenarios"])
        self.assertEqual(sum(len(z["precedence"]) for z in d["scenario_depth"]), m["precedence_edges"])
        for z in d["scenario_depth"]:
            edges = [tuple(e) for e in z["precedence"]]
            self.assertEqual(len(edges), len(set(edges)))
            nodes = {n for edge in edges for n in edge}
            done = set()
            while nodes - done:
                ready = {n for n in nodes - done if all(v != n or u in done for u, v in edges)}
                self.assertTrue(ready, "cyclic conditional precedence: " + z["scenario_id"])
                done.update(ready)
        self.assertEqual(m["acyclic_scenarios"], len(d["scenario_depth"]))
        self.assertEqual(len(d["loadouts"]), m["loadouts"])
        for z in d["loadouts"]:
            self.assertEqual(len(z["items"]), len(set(z["items"])))
            self.assertEqual(len(z["runes"]), len(set(z["runes"])))
            self.assertFalse(z["guards"]["duplicate_item_identity"])
            self.assertEqual(z["owner"], "Yi")
            self.assertIsNone(z["guards"]["current_legal"])
        self.assertEqual(x["partition"], d["routing_overlay"]["partition"])
        self.assertEqual(sum(x["partition"].values()), m["nominal_triples"])
        self.assertEqual(m["item_catalog"], len(b["master_yi_item_role_depth"]["identity_routes"]))
        self.assertEqual(m["item_targeted"] + m["item_residual"], m["item_catalog"])
        self.assertEqual(m["runes"], len(b["master_yi_rune_documentary_review"]["rows"]))
        self.assertEqual(m["spell_identities"], len(b["master_yi_spell_documentary_review"]["rows"]))
        self.assertEqual(m["families"], len(b["master_yi_multi_component_family_review"]["families"]))
        self.assertEqual(m["slots"], len(b["master_yi_first_batch"]["slots"]))
        self.assertEqual(m["stat_families"], len(b["master_yi_individual_depth"]["stat_endpoints"]))
        self.assertEqual({c["name"] for c in x["verified_ci"]}, {"Suite core QA", "Suite strategy QA", "Suite laboratory QA", "Suite Yi Lab QA"})
        self.assertEqual(len(x["verified_ci"]), 4)
        self.assertTrue(all(c["head_sha"] == x["baseline"] and c["conclusion"] == "success" for c in x["verified_ci"]))
        self.assertEqual(b["champion_phase_scope"]["inter_champion"]["status"], "deferred")
        self.assertTrue(x["external_empirical_deferred"] and x["source_limited_retained"])
        for key in ("all_possible_sources_exhausted", "all_current_mechanics_verified", "inter_champion_expanded", "runtime_activation_allowed", "release_admitted"):
            self.assertFalse(x[key])
        self.assertEqual(m["exact_current_admissions"], 0)
        self.assertEqual(m["verified_gameplay"], 0)


class MasterYiOwnerReconciliationTests(unittest.TestCase):
    def test_owner_field_routes(self):
        from collections import Counter
        x = load("evidence/owner_client_tooltip_intake_2026-12-12_champions.json")
        q = x["reconciliation"]
        vals = {(o["slot"], k): v for o in x["observations"] for k, v in o["fields"].items()}
        rows = {(r["slot"], r["owner_field"]): r for r in q["fields"]}
        self.assertEqual(set(vals), set(rows))
        self.assertEqual(len(rows), len(q["fields"]))
        self.assertEqual(q["metrics"]["visible_field_count"], len(vals))
        self.assertEqual(q["metrics"]["by_kind"], dict(Counter(r["kind"] for r in rows.values())))
        claims = {c["id"]: c for c in load("knowledge/research.json")["records"]}
        for k, r in rows.items():
            self.assertFalse(r["canonical_admission"])
            for cid in r["prior_claim_ids"]:
                c = claims[cid]
                self.assertEqual(c["entity_id"], "ability:master-yi-" + k[0].lower())
                if r["kind"] == "numeric":
                    self.assertEqual(c["value"], vals[k])
        self.assertFalse(x["runtime_activation_allowed"] or x["release_admitted"])

    def test_residuals_and_pair_inputs(self):
        x = load("evidence/owner_client_tooltip_intake_2026-12-12_champions.json")["reconciliation"]
        b = load("management/backlog.json")["active_development"]
        self.assertEqual({(q["slot"], q["question_index"]): q["residual"] for q in b["master_yi_individual_depth"]["questions"]}, {(q["slot"], q["question_index"]): q["residual"] for q in x["questions"]})
        self.assertEqual({p["pair"]: p["residual"] for p in b["master_yi_documentary_pairs_item_start"]["pairs"]}, {p["pair"]: p["residual"] for p in x["pairs"]})
        keys = {r["slot"] + "." + r["owner_field"] for r in x["fields"]}
        for p in x["pairs"]:
            self.assertTrue(set(p["owner_inputs"]) <= keys)
            self.assertIsNone(p["actual_result"])
        self.assertEqual(x["metrics"], b["master_yi_owner_client_intake_2026_12_12"]["reconciliation_metrics"])


class MasterYiStatDepthTests(unittest.TestCase):
    def test_conditional_checkpoints_and_source_boundaries(self):
        x = load("evidence/owner_client_tooltip_intake_2026-12-12_champions.json")["stat_depth_followup"]
        root = Path(__file__).resolve().parents[2]
        _, pack = read_originals(root / "laboratory", load("baseline/r2_manifest.json"))
        stats = pack["stats"]["Master Yi"]
        claims = {r["id"]: r for r in load("knowledge/research.json")["records"]}
        a, ratio, bonus, growth = [claims[i]["value"] for i in x["conditional_model"]["as_claim_ids"]]
        for row in x["conditional_model"]["checkpoints"]:
            level = row["level"]
            g = sum(pack["growth"][:level])
            self.assertAlmostEqual(g, sum(0.7 + 0.04*k for k in range(1,level)))
            self.assertAlmostEqual(g, row["growth_weight"])
            self.assertAlmostEqual(stats["hp"][0]+stats["hp"][1]*g, row["health"])
            self.assertAlmostEqual(a+ratio*(bonus+growth*g), row["attack_speed"], places=6)
        self.assertEqual(x["metrics"]["exact_current_admissions"], 0)
        self.assertEqual(x["metrics"]["new_ledger_claims"], 0)
        self.assertEqual(len(x["r2_read_in_place"]["differences"]), 2)
        self.assertTrue(all(r["admission"] == "receipt_only" for r in x["historical_new_reference_candidates"]))
        self.assertEqual(x["metrics"], load("management/backlog.json")["active_development"]["master_yi_owner_client_intake_2026_12_12"]["stat_depth_metrics"])


class MasterYiMechanicDiscoveryTests(unittest.TestCase):
    def test_source_candidates_do_not_promote(self):
        x = load("evidence/owner_client_tooltip_intake_2026-12-12_champions.json")
        q = x["mechanic_source_followup"]
        ids = {r["id"] for r in q["candidates"]}
        pairs = {p["pair"] for p in x["reconciliation"]["pairs"]}
        self.assertEqual(len(ids), q["metrics"]["candidate_groups"])
        self.assertEqual(len({p for r in q["candidates"] for p in r["pairs"]}), q["metrics"]["internal_pairs_linked"])
        for r in q["candidates"]:
            self.assertTrue(set(r["pairs"]) <= pairs)
            self.assertEqual(r["admission"], "discovery_candidate_only")
            self.assertIsNone(r["actual_result"])
            self.assertFalse(r["canonical_admission"])
        for s in q["conditional_examples"]:
            self.assertTrue(set(s["candidate_ids"]) <= ids)
            self.assertIsNone(s["actual_result"])
            self.assertFalse(s["applied_to_model"])
        self.assertEqual(q["metrics"]["exact_current_admissions"], 0)
        self.assertEqual(q["metrics"]["ledger_added"], 0)

    def test_conditional_example_arithmetic(self):
        q = load("evidence/owner_client_tooltip_intake_2026-12-12_champions.json")["mechanic_source_followup"]
        s = {r["id"]: r for r in q["conditional_examples"]}
        v = s["q_pve_repeat"]["inputs"]
        self.assertAlmostEqual(s["q_pve_repeat"]["result"], (v["base"]+v["pve"])*(1+(v["marks"]-1)*v["repeat"]))
        v = s["w_dynamic_heal"]["inputs"]
        self.assertAlmostEqual(s["w_dynamic_heal"]["result"], v["base_per_second"]*v["tick_seconds"]*(1+v["missing_health_fraction"]))
        v = s["w_turret_open"]["inputs"]
        self.assertAlmostEqual(s["w_turret_open"]["result"], v["incoming"]*(1-v["opening_reduction"]*v["turret_factor"]))
        self.assertEqual(s["r_remaining"]["result"], {"w":2,"q":3})


class MasterYiMapElementsTests(unittest.TestCase):
    def test_map_source_coverage_and_scope(self):
        original = load("evidence/owner_client_tooltip_intake_2026-12-10.json")
        files = next(f["files"] for f in original["folders"] if f["name"] == "Map Elements")
        q = load("evidence/owner_client_tooltip_intake_2026-12-12_champions.json")["map_elements_review"]
        seen = [i for e in q["elements"] for i in e["source_indices"]]
        self.assertEqual(sorted(seen), list(range(len(files))))
        self.assertEqual(len(files), q["metrics"]["receipt_files_routed"])
        claims = {r["id"] for r in load("knowledge/research.json")["records"]}
        self.assertTrue(set(q["yi_claim_ids"]) <= claims)
        for e in q["elements"]:
            self.assertIn(e["family"], q["families"])
            self.assertEqual(e["field_occurrences"], sum(len(files[i]["sample"]["facts"]) for i in e["source_indices"]))
            self.assertEqual(set(e["source_labels"]), {files[i]["sample"]["entity_candidate"] for i in e["source_indices"]})
            self.assertIsNone(e["actual_result"])
            self.assertFalse(e["current_admission"])
        self.assertEqual(sum(e["field_occurrences"] for e in q["elements"]), q["metrics"]["visible_field_occurrences"])
        for f in q["families"].values():
            self.assertEqual(set(f["slots"]), set("PQWER"))
            self.assertTrue(set(f["claim_ids"]) <= claims)
            self.assertTrue(set(f.get("inherit", [])) <= set(q["families"]))
        self.assertFalse(q["runtime_activation_allowed"] or q["release_admitted"])
        self.assertEqual(q["metrics"]["current_admissions"], 0)
        self.assertEqual(q["metrics"]["verified_gameplay"], 0)

    def test_probes_and_source_conflicts(self):
        q = load("evidence/owner_client_tooltip_intake_2026-12-12_champions.json")["map_elements_review"]
        ids = {e["id"] for e in q["elements"]}
        for s in q["conditional_probes"]:
            self.assertIn(s["element"], ids)
            self.assertIsNone(s["actual_result"])
            self.assertFalse(s["applied_to_model"])
        p = {s["id"]: s["expected"] for s in q["conditional_probes"]}
        self.assertEqual(p["q_pve_rank1"], 20 + .6*100 + 105)
        self.assertEqual(p["e_attack_rank4"], 45 + .25*100)
        self.assertAlmostEqual(p["outer_no_minions"], 100*1.2*(1-.75))
        self.assertAlmostEqual(p["herald_eye"], 10000*.05)
        self.assertAlmostEqual(p["blue_haste"], 17/1.15)
        self.assertEqual(p["ocean_conflict"], [20,28])
        self.assertEqual(p["elder_threshold"], 300)
        self.assertAlmostEqual(p["turret_guard"], 55)
        self.assertEqual(p["baron_minion"], [45,25])
        self.assertIs(p["nonchampion_kill"], False)
        self.assertEqual(q["source_conflicts"][0]["state"], "source_misattribution_detected_do_not_use_mr_clause")
