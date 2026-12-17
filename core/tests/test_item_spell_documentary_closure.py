"""Final item-spell residual review conservation, exceptions and conditional arithmetic."""
import unittest
from collections import Counter, defaultdict
from tools.check_research_batch import load
class ItemSpellClosureTests(unittest.TestCase):
    def test_closure(self):
        q=load("knowledge/item_spell_resolution.json"); z=q["final_documentary_review"]; d=load("knowledge/consumer_demand.json")
        p=load("knowledge/item_pair_resolution.json"); b=load("management/backlog.json")["active_development"]["item_spell_preparation"]
        items=set(d["item_rift_scope"]["catalog_ids"]); spells=set(d["spell_pair_resolution"]["catalog"])
        all_pairs={(i,s) for i in items for s in spells}
        pools={k:set(v["members"]) for block in ("root_rule_expansion","scaling_context_expansion","temporal_event_expansion") for k,v in p[block]["pools"].items()}
        for v in p["qa_review"]["owner_documentary_precedence"]:
            if "pool" in v: pools[v["pool"]].add(v["entity_id"])
        for v in p["qa_review"]["pool_membership_repairs"]:
            if v["operation"]=="add_reference_membership": pools[v["pool"]].add(v["entity_id"])
            else: pools[v["pool"]].discard(v["entity_id"])
        def project(f,pk,ik):
            ins=set(f[ik]).union(*(pools[k] for k in f[pk]))
            return {(i,s) for i in ins for s in f["spells"]}
        initial=defaultdict(set); role=defaultdict(set)
        for f in b["routes"]:
            for k in project(f,"item_pool_ids","explicit_catalog_items"): initial[k].add(f["id"])
        for f in q["families"]:
            for k in project(f,"pool_ids","explicit_items"): role[k].add(f["id"])
        old={(v["item"],s) for v in q["targeted_overlays"] for s in v["spells"]}
        stats={(i,"spell:smite") for v in q["coefficient_groups"] for i in pools[v["pool"]]}
        broad=set(initial)-set(role)-old-stats; unlinked=all_pairs-set(initial)-set(role)-old-stats
        self.assertEqual((len(broad),len(unlinked)),(250,701))
        extra=set()
        for v in z["additional_overlays"]:
            self.assertIn(v["source"],z["source_index"]); self.assertTrue(v["condition"] and v["limit"])
            self.assertFalse(v["current_admission"]); self.assertIsNone(v["actual_result"])
            for s in v["spells"]:
                k=(v["item"],s); self.assertIn(k,all_pairs); extra.add(k)
        self.assertEqual(set(z["initial_family_checks"]),{f["id"] for f in b["routes"]})
        for v in z["semantic_corrections"]:
            self.assertTrue(set(v["source_ids"])<=set(z["source_index"]))
            self.assertTrue(v["condition"] and v["remaining"])
        target=old|extra; counts=Counter(); rs=Counter(); types={f["id"]:f["type"] for f in q["families"]}
        for k in all_pairs:
            label="targeted" if k in target else "conditional_stat_input" if k in stats else "role_predicate_reviewed" if k in role else "broad_only_no_specific_link" if k in initial else "no_specific_link_in_reviewed_sources"
            counts[label]+=1
            if label=="role_predicate_reviewed":
                tt={types[i] for i in role[k]}
                rs["event_source_limited" if "event" in tt else "conditional_input_only" if "input" in tt else "documentary_or_boundary_only"]+=1
        sig=Counter("+".join(sorted(initial[k])) for k in broad); esig=Counter("+".join(sorted(initial[k])) for k in broad&extra)
        self.assertEqual(dict(sig),{k:v["reviewed"] for k,v in z["broad_signature_review"].items()})
        self.assertEqual({k:esig[k] for k in sig},{k:v["targeted"] for k,v in z["broad_signature_review"].items()})
        m=z["metrics"]; self.assertEqual(dict(counts),m["partition"]); self.assertEqual(dict(rs),m["role_dispositions"])
        self.assertEqual(sum(counts.values()),1575); self.assertEqual(len(extra-old),m["new_targeted_pairs"])
        self.assertEqual(len(extra&broad),m["broad_to_targeted"]); self.assertEqual(len(extra&unlinked),m["unlinked_to_targeted"])
        for v in z["cooldown_sensitivities"]:
            self.assertIn(v["source"],z["source_index"]); self.assertIn(v["item"],items)
            expected=v["base"]*(1-v["parameter"]) if v["formula"]=="base*(1-r)" else v["base"]*100/(100+v["parameter"])
            self.assertAlmostEqual(expected,v["result"]); self.assertFalse(v["current_admission"]); self.assertIsNone(v["actual_result"])
        self.assertEqual(m["active_unreviewed_bounded_queue"],0); self.assertEqual(m["exact_current_admissions"],0)
        self.assertFalse(z["runtime_activation_allowed"]); self.assertFalse(z["release_admitted"])
        self.assertEqual(b["documentary_closure"]["metrics"],m)
