"""Residual item-rune routing conservation and provenance."""
import unittest
from tools.check_research_batch import load

class ItemRuneResidualRoutingTests(unittest.TestCase):
    def test_partition_and_references(self):
        q=load("knowledge/item_rune_resolution.json"); x=q["residual_routing_review"]
        d=load("knowledge/consumer_demand.json"); p=load("knowledge/item_pair_resolution.json")
        b=load("management/backlog.json")["active_development"]["item_rune_preparation"]
        items=set(d["item_rift_scope"]["catalog_ids"]); runes=set(d["rune_pair_resolution"]["catalog"])
        claims={c["id"]:c for c in load("knowledge/research.json")["records"]}
        pools={k:set(v["members"]) for block in ("root_rule_expansion","scaling_context_expansion","temporal_event_expansion") for k,v in p[block]["pools"].items()}
        for v in p["qa_review"]["owner_documentary_precedence"]:
            if "pool" in v: pools[v["pool"]].add(v["entity_id"])
        for v in p["qa_review"]["pool_membership_repairs"]:
            if v["operation"]=="add_reference_membership": pools[v["pool"]].add(v["entity_id"])
            else: pools[v["pool"]].discard(v["entity_id"])
        initial=set()
        for f in b["routes"]:
            ins=set().union(*(pools[k] for k in f["item_pool_ids"]))
            rs={r for r in runes if set(d["rune_pair_resolution"]["components"][r]) & set(f["rune_component_tags"])}
            initial.update((i,r) for i in ins for r in rs)
        old=set(); role=set(); contexts=set(); corrections={v["id"]:v for v in x["corrections"]}
        for f in q["role_expansion"]["families"]:
            old.update((i,r) for i in set(f["explicit_items"]).union(*(pools[k] for k in f["pool_ids"])) for r in f["runes"])
            fix=corrections.get(f["id"],{}); ins=(set(f["explicit_items"])-set(fix.get("remove_explicit",[]))).union(*(pools[k] for k in fix.get("replace_pool_ids",f["pool_ids"])))
            role.update((i,r) for i in ins for r in f["runes"]); contexts.update((i,r,f["context"]) for i in ins for r in f["runes"])
        for f in x["additional_families"]:
            ins=set(f["explicit_items"]).union(*(pools[k] for k in f["pool_ids"])); self.assertTrue(ins<=items and set(f["runes"])<=runes)
            self.assertFalse(f["current_admission"])
            role.update((i,r) for i in ins for r in f["runes"]); contexts.update((i,r,f["context"]) for i in ins for r in f["runes"])
        stats=set()
        for v in x["stat_coefficient_groups"]:
            self.assertEqual({claims[k]["entity_id"] for k in v["claim_ids"]},set(v["runes"]))
            for k in v["claim_ids"]: self.assertEqual(claims[k]["field"],v["field"])
            stats.update((i,r) for i in pools[v["pool"]] for r in v["runes"])
        target={(v["item"],v["rune"]) for v in q["findings"]+x["targeted_documentary_boundaries"]}
        self.assertTrue(all(i in items and r in runes for i,r in target))
        counts=dict.fromkeys(("targeted","conditional_stat_inputs","role_predicate_candidates","broad_only_no_specific_link","special_plant_context","no_specific_link_in_reviewed_sources"),0)
        for i in items:
            for r in runes:
                k=(i,r); counts["targeted" if k in target else "conditional_stat_inputs" if k in stats else "role_predicate_candidates" if k in role else "broad_only_no_specific_link" if k in initial else "special_plant_context" if r in ("rune:botanist","rune:ixtali-seedjar") else "no_specific_link_in_reviewed_sources"]+=1
        m=x["metrics"]; self.assertEqual(counts,m["partition"]); self.assertEqual(sum(counts.values()),9100)
        self.assertEqual(len(role),m["effective_role_candidate_pairs"]); self.assertEqual(len(contexts),m["effective_directed_context_keys"])
        self.assertEqual(len(old-role),m["prior_role_pairs_removed"]); self.assertEqual(len(role-old),m["role_pairs_added"])
        self.assertEqual(len(stats),m["positive_stat_candidate_pairs"]); self.assertEqual(len(x["prior_root_reviews"]),36)
        for e in x["conditional_examples"]:
            c=claims[e["claim_id"]]; self.assertIn(c["entity_id"],(e["item"],e["rune"])); self.assertEqual(c["value"],e["coefficient"]); self.assertEqual(c["patch"],e["source_patch"]); self.assertAlmostEqual(e["input"]*e["coefficient"],e["result"]); self.assertFalse(e["current_admission"]); self.assertIsNone(e["actual_result"])
        for v in x["targeted_documentary_boundaries"]: self.assertFalse(v["current_admission"]); self.assertIsNone(v["actual_result"])
        self.assertEqual(m["exact_current_admissions"],0); self.assertFalse(x["runtime_activation_allowed"])
