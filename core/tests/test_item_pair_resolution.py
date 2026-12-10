"""Bounded item x item reference receipt; no gameplay admission."""
import unittest
from itertools import combinations
from tools.check_research_batch import load

class ItemPairResolutionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.r = load("knowledge/item_pair_resolution.json")
        cls.d = load("knowledge/consumer_demand.json")
        cls.claims = {x["id"]: x for x in load("knowledge/research.json")["records"]}

    def test_scope_and_historical_purchase_pairs(self):
        r = self.r
        self.assertEqual(r["scope"], {"game": "wild_rift", "map": "summoners_rift",
                         "mode": "standard_balance", "region": "global", "target_patch": "7.3h"})
        catalog = set(self.d["item_rift_scope"]["catalog_ids"])
        rules = {x["id"]: x for x in self.d["combat_resolution"]["rules"]}
        pairs = set()
        for g in r["purchase_groups"]:
            self.assertEqual(g["source_patch"], rules[g["rule_ref"]]["source_patch"])
            self.assertEqual(r["purchase_source"]["source_locator"], rules[g["rule_ref"]]["source_locator"])
            self.assertTrue(set(g["members"]) <= catalog)
            self.assertEqual(len(g["members"]), len(set(g["members"])))
            self.assertIsNone(g["current_shop_legal"])
            for a, b in combinations(sorted(g["members"]), 2):
                self.assertNotIn((a,b), pairs)
                pairs.add((a,b))
        self.assertEqual(len(r["purchase_groups"]), 8)
        self.assertEqual(len(pairs), r["stats"]["historical_exclusion_pairs"])
        self.assertIn(tuple(sorted(("item:black-cleaver", "item:terminus"))), pairs)
        self.assertEqual(r["stats"]["distinct_pair_universe"], len(catalog)*(len(catalog)-1)//2)

    def test_pair_component_provenance_and_non_admission(self):
        r = self.r
        catalog = set(self.d["item_rift_scope"]["catalog_ids"])
        ids = set()
        pairs = set()
        for x in r["relations"]:
            self.assertNotIn(x["id"], ids)
            ids.add(x["id"])
            a,b = x["producer"],x["consumer"]
            self.assertNotEqual(a,b)
            self.assertTrue({a,b} <= catalog)
            self.assertEqual([self.claims[k]["entity_id"] for k in x["claim_ids"]], [a,b])
            self.assertTrue(all(self.claims[k]["field"] == "effect.rule" for k in x["claim_ids"]))
            self.assertTrue(x["remaining"].strip())
            self.assertFalse(x["current_admission"])
            self.assertIsNone(x["actual_result"])
            pairs.add(tuple(sorted((a,b))))
        self.assertEqual(len(ids), r["stats"]["directional_component_relations"])
        self.assertEqual(len(pairs), r["stats"]["distinct_component_pairs"])
        self.assertEqual(r["stats"]["current_pair_admissions"], 0)
        self.assertFalse(r["runtime_activation_allowed"])
        self.assertFalse(r["release_admitted"])
        self.assertTrue(r["empirical_deferred"])
        self.assertTrue(all("not established" in x["remaining"] or "Do not credit" in x["remaining"]
                            for x in r["relations"] if x["family"] == "attack_counter"))
