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
