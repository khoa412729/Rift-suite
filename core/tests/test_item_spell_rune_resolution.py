"""Three-domain documentary routing; no inferred gameplay."""
import unittest
from collections import Counter, defaultdict
from tools.check_research_batch import load

class ItemSpellRuneResolutionTests(unittest.TestCase):
    def test_projection(self):
        q=load("knowledge/item_spell_rune_resolution.json")
        p=load("knowledge/item_pair_resolution.json")
        ir=load("knowledge/item_rune_resolution.json")
        sp=load("knowledge/item_spell_resolution.json")
        rs=load("knowledge/rune_spell_resolution.json")
        d=load("knowledge/consumer_demand.json")
        I=set(d["item_rift_scope"]["catalog_ids"])
        R=set(d["rune_pair_resolution"]["catalog"])
        S=set(d["spell_pair_resolution"]["catalog"])
        pools={k:set(v["members"]) for block in ("root_rule_expansion","scaling_context_expansion","temporal_event_expansion") for k,v in p[block]["pools"].items()}
        for v in p["qa_review"]["owner_documentary_precedence"]:
            if "pool" in v: pools[v["pool"]].add(v["entity_id"])
        for v in p["qa_review"]["pool_membership_repairs"]:
            if v["operation"]=="add_reference_membership": pools[v["pool"]].add(v["entity_id"])
            else: pools[v["pool"]].discard(v["entity_id"])
        a,b,c=(defaultdict(set) for _ in range(3))
        x=ir["residual_routing_review"]
        fixes={v["id"]:v for v in x["corrections"]}
        for f in ir["role_expansion"]["families"]+x["additional_families"]:
            fix=fixes.get(f["id"],{})
            ins=(set(f["explicit_items"])-set(fix.get("remove_explicit",[]))).union(*(pools[k] for k in fix.get("replace_pool_ids",f["pool_ids"])))
            for i in ins:
                for r in f["runes"]: a[i,r].add("role:"+f["id"])
        for v in ir["findings"]+x["targeted_documentary_boundaries"]:
            a[v["item"],v["rune"]].add("target:"+v["id"])
        for v in x["stat_coefficient_groups"]:
            for i in pools[v["pool"]]:
                for r in v["runes"]: a[i,r].add("stat:"+v["pool"]+":"+v["field"])
        for v in ir["role_predicate_documentary_review"]["exception_overlays"]+ir["documentary_closure"]["broad_exception_overlays"]:
            for r in v["runes"]: a[v["item"],r].add("overlay:"+v["id"])
        for f in sp["families"]:
            for i in set(f["explicit_items"]).union(*(pools[k] for k in f["pool_ids"])):
                for s in f["spells"]: b[i,s].add("role:"+f["id"])
        for v in sp["targeted_overlays"]+sp["final_documentary_review"]["additional_overlays"]:
            for s in v["spells"]: b[v["item"],s].add("target:"+v["id"])
        for v in sp["coefficient_groups"]:
            for i in pools[v["pool"]]: b[i,"spell:smite"].add("stat:"+v["pool"]+":"+v["field"])
        for v in rs["pairs"]:
            for rule in v["rules"]: c[v["rune"],v["spell"]].add("rule:"+rule)
        m=q["metrics"]
        self.assertEqual((len(I),len(R),len(S)),(175,52,9))
        self.assertTrue(set(a)<={(i,r) for i in I for r in R})
        self.assertTrue(set(b)<={(i,s) for i in I for s in S})
        self.assertTrue(set(c)<={(r,s) for r in R for s in S})
        self.assertEqual(m["pair_route_counts"],{"item_rune":len(a),"item_spell":len(b),"rune_spell":len(c)})
        names=("no_positive_route","one_edge_only","two_edge_candidate","three_edge_candidate")
        total=Counter()
        for s in S:
            count=Counter(names[sum(((i,r) in a,(i,s) in b,(r,s) in c))] for i in I for r in R)
            self.assertEqual(dict(count),m["by_spell"][s])
            total.update(count)
        self.assertEqual(dict(total),m["partition"])
        self.assertEqual(sum(total.values()),m["historical_triples"])
        self.assertEqual(m["historical_triples"],81900)
        seen=set()
        for v in q["mechanism_review"]:
            i,r,s=v["item"],v["rune"],v["spell"]
            self.assertIn(i,I); self.assertIn(r,R); self.assertIn(s,S)
            self.assertNotIn((i,r,s),seen); seen.add((i,r,s))
            self.assertEqual(v["refs"],{"item_rune":sorted(a.get((i,r),[])),"item_spell":sorted(b.get((i,s),[])),"rune_spell":sorted(c.get((r,s),[]))})
            self.assertGreaterEqual(sum(bool(x) for x in v["refs"].values()),2)
            self.assertTrue(v["context"] and v["boundary"] and v["remaining"])
            self.assertIsNone(v["actual_result"]); self.assertFalse(v["current_admission"])
        self.assertEqual(len(seen),m["targeted_contexts"])
        self.assertEqual(m["exact_current_admissions"],0)
        self.assertEqual(m["new_verified_triple_results"],0)
        self.assertFalse(q["runtime_activation_allowed"]); self.assertFalse(q["release_admitted"])
        self.assertEqual(load("management/backlog.json")["active_development"]["item_spell_rune_resolution"]["metrics"],m)
