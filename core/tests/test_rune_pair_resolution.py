"""Static rune pair inventory; never evidence of current game behavior."""
import unittest
from itertools import combinations_with_replacement
from tools.check_research_batch import load

class RunePairResolutionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.d = load("knowledge/consumer_demand.json")
        cls.r = cls.d["rune_pair_resolution"]
        cls.layout = {x["entity_id"]: x for x in cls.d["rune_consumer_layout_reconciliation"]["inventory"]}
        cls.pairs = {tuple(x["entities"]): x for x in cls.r["pairs"]}

    def pair(self, a, b):
        return self.pairs[tuple(sorted(("rune:"+a, "rune:"+b)))]

    def test_complete_unique_matrix(self):
        ids = sorted(self.layout)
        self.assertEqual(self.r["catalog"], ids)
        self.assertEqual(len(self.r["pairs"]), 1378)
        self.assertEqual(set(self.pairs), set(combinations_with_replacement(ids, 2)))
        self.assertEqual(set(self.r["components"]), set(ids))
        self.assertTrue(all(self.r["components"].values()))

    def test_declared_pair_legality_not_current(self):
        for (a,b), p in self.pairs.items():
            x,y = self.layout[a],self.layout[b]
            expected = a != b and not (x["declared_path"] == y["declared_path"] and x["declared_row"] == y["declared_row"])
            self.assertEqual(p["same_owner_declared_possible"], expected)
            self.assertFalse(p["current_admission"])
        self.assertFalse(self.pair("conqueror","lethal-tempo")["same_owner_declared_possible"])
        self.assertFalse(self.pair("cut-down","last-stand")["same_owner_declared_possible"])
        self.assertTrue(self.pair("lethal-tempo","legend-alacrity")["same_owner_declared_possible"])
        self.assertTrue(self.pair("demolish","overgrowth")["same_owner_declared_possible"])

    def test_reference_and_mechanism_integrity(self):
        refs = {x["id"]: x for x in self.r["findings"]}
        mechanisms = {x["id"]: x for x in self.r["mechanisms"]}
        for p in self.r["pairs"]:
            for k in p["reference_ids"]:
                self.assertEqual(refs[k]["entities"], p["entities"])
                self.assertFalse(refs[k]["current_admission"])
            for k in p["mechanism_ids"]:
                self.assertIn(k, mechanisms)
                self.assertFalse(mechanisms[k]["current_admission"])
                if not p["same_owner_declared_possible"]:
                    self.assertNotEqual(mechanisms[k]["context"], "same_owner")
        self.assertIn("as_scaling", self.pair("lethal-tempo","legend-alacrity")["mechanism_ids"])
        self.assertIn("heal_amp", self.pair("font-of-life","revitalize")["mechanism_ids"])
        self.assertIn("health_turret", self.pair("demolish","overgrowth")["mechanism_ids"])

    def test_statistics_and_scope(self):
        s = self.r["stats"]
        self.assertEqual(s["same_owner_declared_possible"], sum(p["same_owner_declared_possible"] for p in self.r["pairs"]))
        self.assertEqual(s["same_owner_declared_excluded"] + s["same_owner_declared_possible"], s["pairs"])
        self.assertEqual(s["mechanism_or_reference_candidates"], sum(bool(p["mechanism_ids"] or p["reference_ids"]) for p in self.r["pairs"]))
        self.assertEqual(s["exact_current_admitted"], 0)
        self.assertEqual((self.r["game"], self.r["map"], self.r["region"], self.r["mode"]), ("wild_rift","summoners_rift","global","standard_balance"))

    def test_directional_disposition_complete(self):
        r = self.r
        refs = {x["id"]: x for x in load("knowledge/research.json")["records"]}
        index = r["component_reference_index"]
        rules = {x["id"]: x for x in r["mechanisms"]}
        self.assertEqual(set(index), set(r["catalog"]))
        count = 0
        evidence = {"both_components_referenced": 0, "one_component_referenced": 0, "no_matching_publisher_component": 0}
        for p in r["pairs"]:
            self.assertEqual(p["empirical_state"], "deferred_RC-018")
            self.assertEqual(set(p["mechanism_ids"]), {q["mechanism"] for q in p["directional_dispositions"]})
            for q in p["directional_dispositions"]:
                count += 1
                m = rules[q["mechanism"]]
                self.assertEqual(set((q["from"], q["to"])), set(p["entities"]))
                self.assertIn(m["from"], r["components"][q["from"]])
                self.assertIn(m["to"], r["components"][q["to"]])
                self.assertTrue(q["contexts"])
                if not p["same_owner_declared_possible"]:
                    self.assertNotIn("same_owner", q["contexts"])
                self.assertIsNone(q["current_result"])
                a = index[q["from"]]["reference_groups"][m["id"]+":from"]
                b = index[q["to"]]["reference_groups"][m["id"]+":to"]
                expected = "both_components_referenced" if a and b else "one_component_referenced" if a or b else "no_matching_publisher_component"
                self.assertEqual(q["evidence"], expected)
                evidence[expected] += 1
                for id_, claim_ids in ((q["from"], a), (q["to"], b)):
                    for k in claim_ids:
                        self.assertEqual(refs[k]["entity_id"], id_)
                        self.assertEqual(refs[k]["source_id"], "riot_global")
                        self.assertEqual(refs[k]["mode"], "standard_balance")
        self.assertEqual(count, r["stats"]["directional_questions"])
        self.assertEqual(r["static_review"]["initial_candidates_dispositioned"], 649)
        self.assertEqual(r["static_review"]["component_reference_coverage"], {"both": evidence["both_components_referenced"], "one": evidence["one_component_referenced"], "none": evidence["no_matching_publisher_component"]})
        self.assertEqual(r["stats"]["static_pair_dispositions"], 1378)

    def test_conditional_formula_provenance(self):
        refs = {x["id"]: x for x in load("knowledge/research.json")["records"]}
        formulas = {x["id"]: x for x in self.r["conditional_formulas"]}
        self.assertEqual(len(formulas), self.r["stats"]["conditional_formulas"])
        for p in self.r["pairs"]:
            for id_ in p.get("conditional_formula_ids", []):
                f = formulas[id_]
                self.assertEqual(f["entities"], p["entities"])
                self.assertFalse(f["current_admission"])
                for x in f["parameters"]:
                    record = refs[x["claim_id"]]
                    self.assertEqual(record["value"], x["value"])
                    self.assertEqual(record["patch"], x["patch"])
                    self.assertEqual(record["field"], x["field"])
        g = formulas["grasp_demolish_delta"]["parameters"]
        self.assertAlmostEqual(g[0]["value"] * g[1]["value"], 2.24)
        self.assertAlmostEqual(g[0]["value"] * g[2]["value"], 1.6)
        a,b = [x["value"] for x in formulas["empowerment_cut_down"]["parameters"]]
        self.assertAlmostEqual(1+a+b, 1.1457)
        self.assertAlmostEqual((1+a)*(1+b), 1.150956)

    def test_residual_review_receipts(self):
        r = self.r
        z = r["residual_review"]
        refs = {x["id"]: x for x in load("knowledge/research.json")["records"]}
        findings = {x["id"]: x for x in r["findings"]}
        self.assertEqual(z["reviewed_original_unmapped"], 681)
        self.assertEqual(z["new_pair_reference_count"] + z["remaining_unmapped"], 681)
        self.assertEqual(len(z["added"]), z["new_pair_reference_count"])
        self.assertEqual(z["remaining_unmapped"], sum(not p["mechanism_ids"] and not p["reference_ids"] for p in r["pairs"]))
        self.assertEqual(sum(z["remaining_dispositions"].values()), z["remaining_unmapped"])
        seen = set()
        for entry in z["added"]:
            pair = self.pairs[tuple(entry["pair"])]
            ref = findings[entry["id"]]
            self.assertNotIn(tuple(entry["pair"]), seen)
            seen.add(tuple(entry["pair"]))
            self.assertIn(entry["id"], pair["reference_ids"])
            self.assertFalse(ref["current_admission"])
            if ref["context"] == "same_owner":
                self.assertTrue(pair["same_owner_declared_possible"])
            for k in ref["claim_ids"]:
                self.assertIn(refs[k]["entity_id"], pair["entities"])
                self.assertEqual(refs[k]["source_id"], "riot_global")
                self.assertIsNotNone(refs[k]["value"])
        p = self.pair("hextech-flashtraption", "nimbus-cloak")
        c = [findings[k] for k in p["reference_ids"] if findings[k].get("kind") == "conflicting_discovery"]
        self.assertEqual(len(c), 1)
        self.assertEqual(len(c[0]["discovery_only"]), 2)
        self.assertTrue(self.pair("botanist", "cheap-shot")["reference_ids"])

    def test_final_context_review(self):
        z = load("knowledge/rune_pair_context_review.json")
        r = self.r
        refs = {x["id"]: x for x in load("knowledge/research.json")["records"]}
        s = z["stats"]
        self.assertEqual(s["base_pairs"], len(self.pairs))
        self.assertEqual(s["base_candidates"], r["stats"]["mechanism_or_reference_candidates"])
        self.assertEqual(len(z["entries"]), s["added_context_references"])
        self.assertEqual(len({e["id"] for e in z["entries"]}), len(z["entries"]))
        new_pairs = set()
        contexts = set()
        for e in z["entries"]:
            p = self.pairs[tuple(e["entities"])]
            new = not (p["mechanism_ids"] or p["reference_ids"])
            self.assertEqual(e["new_candidate"], new)
            if new:
                new_pairs.add(tuple(e["entities"]))
            self.assertFalse(e["current_admission"])
            self.assertTrue(e["unknown"])
            self.assertEqual({refs[k]["entity_id"] for k in e["claim_ids"]}, set(e["entities"]))
            for k in e["claim_ids"]:
                self.assertEqual(refs[k]["source_id"], "riot_global")
                self.assertEqual(refs[k]["mode"], "standard_balance")
                self.assertIsNotNone(refs[k]["value"])
            if e["context"] == "same_owner":
                self.assertTrue(p["same_owner_declared_possible"])
            key = (tuple(e["entities"]), e["kind"], e["context"])
            self.assertNotIn(key, contexts)
            contexts.add(key)
        self.assertEqual(len(new_pairs), s["new_candidate_pairs"])
        self.assertEqual(s["combined_candidates"], s["base_candidates"] + len(new_pairs))
        self.assertEqual(s["remaining_unmapped"], len(self.pairs) - s["combined_candidates"])
        self.assertEqual(s["current_admission"], 0)
        for a,b,kind,context in (("aery","guardian","shield_overlap","ally"), ("aery","aery","shield_overlap","ally"), ("font-of-life","guardian","ally_sustain_overlap","ally"), ("font-of-life","second-wind","heal_overlap","ally"), ("first-strike","legend-alacrity","attack_cadence","same_owner")):
            self.assertIn((tuple(sorted(("rune:"+a,"rune:"+b))), kind, context), contexts)
