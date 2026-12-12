"""Item x rune research receipt: identity, routing, conditional boundaries."""
import unittest
from tools.check_research_batch import load

class ItemRuneResolutionTests(unittest.TestCase):
    def test_identity_and_routing(self):
        d=load("knowledge/consumer_demand.json")
        p=load("knowledge/item_pair_resolution.json")
        q=load("knowledge/item_rune_resolution.json")
        b=load("management/backlog.json")["active_development"]["item_rune_preparation"]
        items=set(d["item_rift_scope"]["catalog_ids"])
        runes=set(d["rune_pair_resolution"]["catalog"])
        self.assertEqual(len(items)*len(runes),9100)
        pools={k:set(v["members"]) for block in ("root_rule_expansion","scaling_context_expansion","temporal_event_expansion") for k,v in p[block]["pools"].items()}
        for x in p["qa_review"]["owner_documentary_precedence"]:
            if "pool" in x: pools[x["pool"]].add(x["entity_id"])
        for x in p["qa_review"]["pool_membership_repairs"]:
            if x["operation"]=="add_reference_membership": pools[x["pool"]].add(x["entity_id"])
            else: pools[x["pool"]].discard(x["entity_id"])
        pairs=set()
        for f in b["routes"]:
            ins=set().union(*(pools[k] for k in f["item_pool_ids"]))
            rs={r for r in runes if set(d["rune_pair_resolution"]["components"][r]) & set(f["rune_component_tags"])}
            self.assertEqual(len(ins)*len(rs),f["candidate_incidence"])
            pairs.update((i,r) for i in ins for r in rs)
        self.assertEqual(len(pairs),q["metrics"]["initial_routed_pairs"])
        self.assertEqual(len(pairs)+q["metrics"]["unrouted_pairs"],9100)
        self.assertEqual({x["entity_id"] for x in q["identity_projection"]["items"]},items)
        self.assertEqual({x["entity_id"] for x in q["identity_projection"]["runes"]},runes)
        self.assertTrue(all(x["current_shop_legal"] is None for x in q["identity_projection"]["items"]))
        self.assertTrue(all(not x["current_admission"] for x in q["identity_projection"]["runes"]))
        found=set()
        for x in q["findings"]:
            self.assertIn(x["item"],items); self.assertIn(x["rune"],runes)
            self.assertTrue(set(x["refs"])<=set(q["source_index"]))
            self.assertEqual(x["initial_route"],(x["item"],x["rune"]) in pairs)
            self.assertTrue(x["boundary"] and x["remaining"])
            self.assertFalse(x["current_admission"]); self.assertIsNone(x["actual_result"])
            found.add((x["item"],x["rune"]))
        self.assertEqual(len(found),q["metrics"]["distinct_targeted_pairs"])
        self.assertEqual(len(q["findings"]),q["metrics"]["targeted_context_findings"])
        self.assertEqual(q["metrics"]["exact_current_admissions"],0)
        self.assertFalse(q["runtime_activation_allowed"] or q["release_admitted"])

    def test_conditional_examples(self):
        q=load("knowledge/item_rune_resolution.json")
        vals={x["id"]:x["value"] for x in q["conditional_examples"]}
        expected={"tempo_melee_32as":30*.32,"tempo_ranged_32as":24*.32*.67,"bork_melee_2000hp":2000*.09,"bork_melee_delta":2000*(.09-.08),"alacrity_rageblade":.18+4*.08,"rift_cut_add":200*(1+.08+.0657),"rift_cut_mult":200*1.08*1.0657,"seraph_mana_ap":300*.02,"seraph_mana_shield":300*.2,"diadem_mana_tick":300*.008,"demolish_melee_hp":500*.28,"demolish_ranged_hp":500*.2,"guardian_hp":500*.06,"guardian_ap":100*.15,"font_hp":500*.015,"font_ap":100*.05,"brutal_ad":12*.06,"brutal_ap":20*.03,"rift_hp":100*.02,"ice_resist":20*.75}
        self.assertEqual(set(vals),set(expected))
        for k,v in expected.items(): self.assertAlmostEqual(vals[k],v)
        for x in q["conditional_examples"]:
            self.assertFalse(x["current_admission"]); self.assertIsNone(x["actual_result"])
            self.assertIn(x["finding"],{f["id"] for f in q["findings"]})
