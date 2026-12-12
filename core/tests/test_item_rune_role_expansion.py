"""Root-role expansion: deterministic reference routing, not gameplay admission."""
import unittest
from tools.check_research_batch import load

class ItemRuneRoleExpansionTests(unittest.TestCase):
    def test_role_projection(self):
        q=load("knowledge/item_rune_resolution.json"); x=q["role_expansion"]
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
        self.assertEqual({v["entity_id"] for v in x["identity_routes"]},set(q["identity_projection"]["unrouted_items"]+q["identity_projection"]["unrouted_runes"]))
        for v in x["identity_routes"]:
            self.assertFalse(v["current_admission"])
            for k in v["claim_ids"]: self.assertEqual(claims[k]["entity_id"],v["entity_id"])
            self.assertTrue(set(v["source_refs"])<=set(x["source_index"]))
        fp=set(); incidence=0
        for f in x["families"]:
            ins=set(f["explicit_items"]).union(*(pools[k] for k in f["pool_ids"]))
            rs=set(f["runes"]); self.assertTrue(ins<=items and rs<=runes)
            self.assertIn(f["context"],("same_owner","ally","opponent"))
            self.assertFalse(f["current_admission"]); self.assertTrue(f["boundary"] and f["remaining"])
            self.assertEqual(len(ins)*len(rs),f["candidate_incidence"]); incidence+=f["candidate_incidence"]
            fp.update((i,r) for i in ins for r in rs)
        targeted={(v["item"],v["rune"]) for v in q["findings"]}
        counts=dict.fromkeys(("targeted_prior","role_specific_candidate","broad_initial_only","unlinked_review_required"),0)
        for i in items:
            for r in runes:
                k=(i,r); counts["targeted_prior" if k in targeted else "role_specific_candidate" if k in fp else "broad_initial_only" if k in initial else "unlinked_review_required"]+=1
        m=x["metrics"]
        self.assertEqual(counts,m["partition"]); self.assertEqual(sum(counts.values()),9100)
        self.assertEqual(len(fp),m["distinct_role_candidate_pairs"]); self.assertEqual(len(fp-initial),m["role_candidates_outside_initial"])
        self.assertEqual(incidence,m["role_context_incidence"]); self.assertEqual(len(x["families"]),m["role_families"])
        for e in x["conditional_examples"]:
            c=claims[e["claim_id"]]; self.assertIn(c["entity_id"],(e["item"],e["rune"])); self.assertEqual(c["patch"],e["source_patch"])
            if isinstance(c["value"],(int,float)): self.assertEqual(c["value"],e["coefficient"])
            else: self.assertIn(e["coefficient"],[v["coefficient"] for v in c["value"]["terms"]])
            self.assertAlmostEqual(e["input"]*e["coefficient"],e["result"]); self.assertFalse(e["current_admission"]); self.assertIsNone(e["actual_result"])
        self.assertEqual(m["exact_current_admissions"],0); self.assertFalse(x["runtime_activation_allowed"])
