"""Final bounded item-rune residual partition and material overlay QA."""
import unittest
from collections import Counter, defaultdict
from tools.check_research_batch import load

class ItemRuneDocumentaryClosureTests(unittest.TestCase):
    def test_residual_and_closure(self):
        q=load("knowledge/item_rune_resolution.json")
        x=q["residual_routing_review"]; y=q["role_predicate_documentary_review"]; z=q["documentary_closure"]
        p=load("knowledge/item_pair_resolution.json"); d=load("knowledge/consumer_demand.json")
        b=load("management/backlog.json")["active_development"]["item_rune_preparation"]
        pools={k:set(v["members"]) for block in ("root_rule_expansion","scaling_context_expansion","temporal_event_expansion") for k,v in p[block]["pools"].items()}
        for v in p["qa_review"]["owner_documentary_precedence"]:
            if "pool" in v: pools[v["pool"]].add(v["entity_id"])
        for v in p["qa_review"]["pool_membership_repairs"]:
            if v["operation"]=="add_reference_membership": pools[v["pool"]].add(v["entity_id"])
            else: pools[v["pool"]].discard(v["entity_id"])
        items=set(d["item_rift_scope"]["catalog_ids"]); runes=set(d["rune_pair_resolution"]["catalog"])
        all_pairs={(i,r) for i in items for r in runes}
        target={(v["item"],v["rune"]) for v in q["findings"]+x["targeted_documentary_boundaries"]}
        stats={(i,r) for v in x["stat_coefficient_groups"] for i in pools[v["pool"]] for r in v["runes"]}
        fixes={v["id"]:v for v in x["corrections"]}; role=set()
        for f in q["role_expansion"]["families"]+x["additional_families"]:
            fix=fixes.get(f["id"],{})
            ins=(set(f["explicit_items"])-set(fix.get("remove_explicit",[]))).union(*(pools[k] for k in fix.get("replace_pool_ids",f["pool_ids"])))
            role.update((i,r) for i in ins for r in f["runes"])
        prior=target|stats|role
        broad=defaultdict(set)
        for f in b["routes"]:
            ins=set().union(*(pools[k] for k in f["item_pool_ids"]))
            rs={r for r in runes if set(d["rune_pair_resolution"]["components"][r]) & set(f["rune_component_tags"])}
            for i in ins:
                for r in rs:
                    if (i,r) not in prior: broad[i,r].add(f["id"])
        self.assertEqual(set(z["broad_family_checks"]),{f["id"] for f in b["routes"]})
        for v in z["broad_family_checks"].values():
            self.assertTrue(v["condition"] and v["limit"]); self.assertFalse(v["current_admission"])
        plant_all={(i,r) for i,r in all_pairs if r in ("rune:botanist","rune:ixtali-seedjar")}
        plant=plant_all-prior-set(broad); routed=plant_all-plant
        unlinked=all_pairs-prior-set(broad)-plant
        self.assertEqual((len(all_pairs),len(target),len(stats-target),len(role-target-stats),len(broad),len(plant),len(unlinked)),(9100,49,979,2231,1524,332,3985))
        self.assertEqual({(v["item"],v["rune"]) for v in z["plant_prior_routed_review"]},routed)
        self.assertEqual(len(routed),18)
        self.assertEqual({v["rune"] for v in z["plant_rules"]},{r for i,r in plant})
        sources=set(z["source_index"]); overlays={}
        for v in z["broad_exception_overlays"]:
            self.assertTrue(set(v["sources"])<=sources and v["sources"])
            self.assertTrue(v["section"] and v["condition"] and v["limit"])
            self.assertFalse(v["current_admission"]); self.assertIsNone(v["actual_result"])
            for r in v["runes"]:
                k=(v["item"],r); self.assertIn(k,broad); self.assertNotIn(k,overlays); overlays[k]=v["disposition"]
        for v in z["plant_prior_routed_review"]:
            self.assertTrue(set(v["sources"])<=sources and v["sources"]); self.assertFalse(v["current_admission"]); self.assertIsNone(v["actual_result"])
        sig=Counter("+".join(sorted(v)) for v in broad.values())
        osig=Counter("+".join(sorted(broad[k])) for k in overlays)
        self.assertEqual(dict(sig),{k:v["count"] for k,v in z["broad_signatures"].items()})
        self.assertEqual({k:osig[k] for k in sig},{k:v["overlay_count"] for k,v in z["broad_signatures"].items()})
        disp=Counter(overlays.get(k,"generic_no_specific_link_in_reviewed_sources") for k in broad)
        m=z["metrics"]; self.assertEqual(dict(disp),m["broad_dispositions"])
        self.assertEqual(m["broad_reviewed"],len(broad)); self.assertEqual(m["broad_signatures"],len(sig))
        self.assertEqual(m["material_overlay_pairs"],len(overlays)); self.assertEqual(m["material_overlay_groups"],len(z["broad_exception_overlays"]))
        self.assertEqual(m["plant_residual_reviewed"],len(plant)); self.assertEqual(m["plant_prior_routed_rechecked"],len(routed))
        self.assertEqual(m["plant_by_rune"],dict(Counter(r for i,r in plant)))
        self.assertEqual(m["previous_role_reviewed"],y["metrics"]["reviewed_pairs"])
        self.assertEqual(m["previous_unlinked"],len(unlinked))
        self.assertEqual(m["active_unreviewed_bounded_queue"],0); self.assertEqual(m["unclassified_historical_pairs"],0)
        self.assertEqual(m["new_special_pair_links"],0); self.assertEqual(m["new_verified_pair_results"],0); self.assertEqual(m["exact_current_admissions"],0)
        self.assertFalse(z["runtime_activation_allowed"]); self.assertFalse(z["release_admitted"])
        self.assertEqual(b["documentary_closure"]["metrics"],m)
