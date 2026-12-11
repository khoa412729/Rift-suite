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

    def test_expanded_families_scope_and_pair_conservation(self):
        r = self.r
        catalog = set(self.d["item_rift_scope"]["catalog_ids"])
        exp = r["family_expansion"]
        keys = set()
        all_pairs = {tuple(sorted((x["producer"], x["consumer"]))) for x in r["relations"]}
        exclusions = {tuple(sorted((a,b))) for g in r["purchase_groups"]
                      for a,b in combinations(g["members"], 2)}
        for f in exp["families"]:
            self.assertIn(f["context"], {"same_owner", "opposing", "allied_attackers"})
            self.assertFalse(f["current_admission"])
            self.assertIsNone(f["actual_result"])
            self.assertTrue(f["remaining"].strip())
            for group in ("producers", "consumers"):
                self.assertEqual(len(f[group]), len({x["entity_id"] for x in f[group]}))
                for x in f[group]:
                    self.assertIn(x["entity_id"], catalog)
                    claim = self.claims[x["claim_id"]]
                    self.assertEqual((claim["entity_id"], claim["patch"], claim["field"]),
                                     (x["entity_id"], x["source_patch"], "effect.rule"))
            count = 0
            for a in f["producers"]:
                for b in f["consumers"]:
                    a_id,b_id = a["entity_id"],b["entity_id"]
                    if a_id == b_id:
                        continue
                    k = (f["id"], f["context"], a_id, b_id)
                    self.assertNotIn(k, keys)
                    keys.add(k)
                    all_pairs.add(tuple(sorted((a_id,b_id))))
                    count += 1
            self.assertEqual(count, exp["metrics"]["by_family"][f["id"]])
        m = exp["metrics"]
        self.assertEqual(len(exp["families"]), m["family_count"])
        self.assertEqual(len(keys), m["generated_directional_questions"])
        self.assertEqual(len(all_pairs), m["unique_component_pairs_including_first_batch"])
        self.assertEqual(len(all_pairs | exclusions), m["unique_pairs_with_any_purchase_or_component_reference"])
        self.assertEqual(len(all_pairs | exclusions) + m["not_mapped_in_pinned_universe"],
                         r["stats"]["distinct_pair_universe"])
        self.assertNotIn("item:fimbulwinter", catalog)
        self.assertTrue(any("Fimbulwinter" in s for g in r["purchase_groups"] for s in g["unmapped_source_names"]))
        self.assertEqual(r["stats"]["historical_exclusion_pairs"], 49)
        self.assertEqual(m["new_current_verified_fields"], 0)

    def test_documentary_depth_and_conditional_coefficient_links(self):
        from math import prod
        r = self.r["documentary_depth"]
        catalog = set(self.d["item_rift_scope"]["catalog_ids"])
        keys = set()
        for x in r["boundaries"] + r["conditional_coefficients"]:
            self.assertNotIn(x["id"], keys)
            keys.add(x["id"])
            self.assertFalse(x["current_admission"])
            self.assertIsNone(x["actual_pair_result"])
            self.assertTrue(all(k in self.claims for k in x["claim_ids"]))
        for x in r["boundaries"]:
            self.assertTrue(set(x["entities"]) <= catalog)
            self.assertTrue(x["remaining"].strip())
            self.assertTrue(x["source_locator"].startswith(
                "https://wildrift.leagueoflegends.com/en-us/news/game-updates/"))
        for x in r["conditional_coefficients"]:
            self.assertEqual(x["operation"], "multiply")
            self.assertTrue(x["conditions"].strip())
            values = [self.claims[k]["value"] for k in x["claim_ids"]]
            self.assertTrue(all(type(v) in (int, float) for v in values))
            self.assertAlmostEqual(x["coefficient"], prod(values))
            self.assertEqual(len({self.claims[k]["entity_id"] for k in x["claim_ids"]}), 2)
        self.assertEqual(r["metrics"]["new_documentary_boundaries"], len(r["boundaries"]))
        self.assertEqual(r["metrics"]["conditional_coefficient_links"], len(r["conditional_coefficients"]))
        self.assertEqual(r["metrics"]["new_exact_current_admissions"], 0)

