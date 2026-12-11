"""Item-spell documentary routing and numerical reference conservation."""
import unittest
from collections import Counter, defaultdict
from tools.check_research_batch import load

class ItemSpellResolutionTests(unittest.TestCase):
    def test_projection(self):
        q=load("knowledge/item_spell_resolution.json"); d=load("knowledge/consumer_demand.json")
        p=load("knowledge/item_pair_resolution.json"); b=load("management/backlog.json")["active_development"]["item_spell_preparation"]
        claims={v["id"]:v for v in load("knowledge/research.json")["records"]}
        items=set(d["item_rift_scope"]["catalog_ids"]); spells=set(d["spell_pair_resolution"]["catalog"])
        pools={k:set(v["members"]) for block in ("root_rule_expansion","scaling_context_expansion","temporal_event_expansion") for k,v in p[block]["pools"].items()}
        for v in p["qa_review"]["owner_documentary_precedence"]:
            if "pool" in v: pools[v["pool"]].add(v["entity_id"])
        for v in p["qa_review"]["pool_membership_repairs"]:
            if v["operation"]=="add_reference_membership": pools[v["pool"]].add(v["entity_id"])
            else: pools[v["pool"]].discard(v["entity_id"])
        def project(f, pool_key, explicit_key):
            ins=set(f[explicit_key]).union(*(pools[k] for k in f[pool_key]))
            self.assertTrue(ins<=items and set(f["spells"])<=spells)
            return {(i,s) for i in ins for s in f["spells"]}
        initial=defaultdict(set); role=defaultdict(set)
        for f in b["routes"]:
            for k in project(f,"item_pool_ids","explicit_catalog_items"): initial[k].add(f["id"])
        for f in q["families"]:
            self.assertIn(f["context"],("same_owner","ally","opponent"))
            self.assertIn(f["source"],q["source_index"])
            self.assertTrue(f["condition"] and f["limit"]); self.assertFalse(f["current_admission"])
            for k in project(f,"pool_ids","explicit_items"): role[k].add(f["id"])
        self.assertEqual(set(q["initial_family_review"]),{f["id"] for f in b["routes"]})
        stats=set()
        for v in q["coefficient_groups"]:
            c=claims[v["claim_id"]]; self.assertEqual(c["entity_id"],"spell:smite")
            self.assertEqual((c["field"],c["value"],c["patch"]),(v["field"],v["coefficient"],v["source_patch"]))
            stats.update((i,"spell:smite") for i in pools[v["pool"]]); self.assertFalse(v["current_admission"])
        for e in q["conditional_examples"]:
            self.assertEqual(claims[e["claim_id"]]["value"],e["coefficient"])
            self.assertAlmostEqual(e["input"]*e["coefficient"],e["result"])
            self.assertFalse(e["current_admission"]); self.assertIsNone(e["actual_result"])
        target=set()
        for v in q["targeted_overlays"]:
            self.assertIn(v["source"],q["source_index"]); self.assertIn(v["item"],items)
            self.assertTrue(set(v["spells"])<=spells and v["condition"] and v["limit"])
            self.assertFalse(v["current_admission"]); self.assertIsNone(v["actual_result"])
            target.update((v["item"],s) for s in v["spells"])
        counts=Counter(); rs=Counter(); bs=Counter()
        for i in items:
            for s in spells:
                k=(i,s)
                label="targeted" if k in target else "conditional_stat_input" if k in stats else "role_predicate_reviewed" if k in role else "broad_only_no_specific_link" if k in initial else "no_specific_link_in_reviewed_sources"
                counts[label]+=1
                if label=="role_predicate_reviewed": rs["+".join(sorted(role[k]))]+=1
                if label=="broad_only_no_specific_link": bs["+".join(sorted(initial[k]))]+=1
        m=q["metrics"]; self.assertEqual(dict(counts),m["partition"])
        self.assertEqual(sum(counts.values()),1575); self.assertEqual(len(initial),826)
        self.assertEqual(dict(rs),q["role_signatures"]); self.assertEqual(dict(bs),q["broad_signatures"])
        self.assertEqual(len(role),m["directed_candidate_pairs"]); self.assertEqual(len(set(role)-set(initial)),m["additional_directed_pairs_outside_initial"])
        self.assertEqual(len(stats),m["stat_input_pairs"]); self.assertEqual(len(target),m["targeted_pairs"])
        self.assertEqual({v["entity_id"] for v in q["spell_identity_review"]},spells)
        for v in q["spell_identity_review"]:
            self.assertFalse(v["current_admission"])
            for id in v["claim_ids"]: self.assertEqual(claims[id]["entity_id"],v["entity_id"])
        self.assertEqual(m["unclassified_routing_pairs"],0)
        self.assertEqual(m["exact_current_admissions"],0); self.assertEqual(m["new_verified_pair_results"],0)
        self.assertFalse(q["runtime_activation_allowed"]); self.assertFalse(q["release_admitted"])
        self.assertEqual(b["execution"]["metrics"],m)
