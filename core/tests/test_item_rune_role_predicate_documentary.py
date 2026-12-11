"""Conservation and source boundaries for bounded item-rune documentary review."""
import unittest
from collections import Counter, defaultdict
from tools.check_research_batch import load

class ItemRuneRolePredicateDocumentaryTests(unittest.TestCase):
    def test_review_conservation_and_no_admission(self):
        q=load("knowledge/item_rune_resolution.json")
        x=q["residual_routing_review"]; y=q["role_predicate_documentary_review"]
        p=load("knowledge/item_pair_resolution.json"); d=load("knowledge/consumer_demand.json")
        pools={k:set(v["members"]) for block in ("root_rule_expansion","scaling_context_expansion","temporal_event_expansion") for k,v in p[block]["pools"].items()}
        for v in p["qa_review"]["owner_documentary_precedence"]:
            if "pool" in v: pools[v["pool"]].add(v["entity_id"])
        for v in p["qa_review"]["pool_membership_repairs"]:
            if v["operation"]=="add_reference_membership": pools[v["pool"]].add(v["entity_id"])
            else: pools[v["pool"]].discard(v["entity_id"])
        target={(v["item"],v["rune"]) for v in q["findings"]+x["targeted_documentary_boundaries"]}
        stats={(i,r) for v in x["stat_coefficient_groups"] for i in pools[v["pool"]] for r in v["runes"]}
        fixes={v["id"]:v for v in x["corrections"]}
        families=q["role_expansion"]["families"]+x["additional_families"]
        pairs=defaultdict(set); reviews=y["family_reviews"]
        self.assertEqual(set(reviews),{f["id"] for f in families})
        rules={v["id"] for v in d["combat_resolution"]["rules"]}
        for f in families:
            fix=fixes.get(f["id"],{})
            ins=(set(f["explicit_items"])-set(fix.get("remove_explicit",[]))).union(*(pools[k] for k in fix.get("replace_pool_ids",f["pool_ids"])))
            r=reviews[f["id"]]; self.assertEqual(r["context"],f["context"])
            self.assertTrue(r["condition"] and r["limit"]); self.assertFalse(r["current_admission"])
            self.assertTrue(set(r["combat_rule_ids"])<=rules)
            self.assertIn(r["type"],("event","input","role_boundary"))
            for i in ins:
                for rune in f["runes"]:
                    if (i,rune) not in target and (i,rune) not in stats: pairs[i,rune].add(f["id"])
        self.assertEqual(len(pairs),2231)
        counts=Counter("+".join(sorted(v)) for v in pairs.values())
        self.assertEqual(dict(counts),{k:v["count"] for k,v in y["signature_partition"].items()})
        disp=Counter()
        for sig,count in counts.items():
            types={reviews[k]["type"] for k in sig.split("+")}
            expected="event_predicate_source_limited" if "event" in types else "role_boundary_only" if "role_boundary" in types else "conditional_input_only"
            self.assertEqual(y["signature_partition"][sig]["disposition"],expected)
            disp[expected]+=count
        for id,r in reviews.items():
            self.assertEqual(r["candidate_pairs"],sum(id in v for v in pairs.values()))
        m=y["metrics"]; self.assertEqual(dict(disp),m["dispositions"])
        self.assertEqual(m["reviewed_pairs"],len(pairs)); self.assertEqual(m["distinct_signatures"],len(counts))
        self.assertEqual(m["families_reviewed"],len(families)); self.assertEqual(m["active_unreviewed_in_bounded_queue"],0)
        seen=set()
        for e in y["exception_overlays"]:
            self.assertIn(e["source"],y["source_index"]); self.assertTrue(e["section"] and e["condition"] and e["limit"])
            self.assertFalse(e["current_admission"]); self.assertIsNone(e["actual_result"])
            for rune in e["runes"]:
                self.assertIn((e["item"],rune),pairs); seen.add((e["item"],rune))
        self.assertEqual(len(seen),m["distinct_exception_pairs"])
        self.assertEqual(len(y["exception_overlays"]),m["exception_groups"])
        self.assertEqual(m["new_verified_pair_results"],0); self.assertEqual(m["exact_current_admissions"],0)
        self.assertFalse(y["runtime_activation_allowed"]); self.assertFalse(y["release_admitted"])
        self.assertEqual(load("management/backlog.json")["active_development"]["item_rune_preparation"]["role_predicate_documentary_review"]["metrics"],m)
