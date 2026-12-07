import unittest
from tools.check_research_batch import load
from tools.research_lookup import lookup

class HistoricalResearchTests(unittest.TestCase):
    def setUp(self):
        self.rows=load("knowledge/research.json")["records"]
        self.ids={r["id"]:r for r in self.rows}
    def test_hwei_variants(self):
        self.assertNotEqual(self.ids["7.3a-hwei-qq-base"]["entity_id"],self.ids["7.3b-hwei-ee-base"]["entity_id"])
    def test_samira_history(self):
        self.assertEqual(self.ids["7.3a-samira-q-ad"]["value"],1.25)
        self.assertEqual(self.ids["7.3d-samira-q-ad"]["value"],1.15)
        self.assertEqual(lookup(self.rows,"ability:samira-q","damage.attack_damage_ratio","7.3g","global","standard_balance")["state"],"no_exact_scope")
    def test_senna_distinct_fields(self):
        self.assertEqual(self.ids["7.3a-senna-base-bonus-as"]["value"],1.1)
        self.assertEqual(self.ids["7.3a-senna-as-ratio"]["value"],.3)
    def test_shyvana_damage_components(self):
        self.assertEqual(self.ids["7.3d-shyvana-e-ap"]["value"],.8)
        self.assertEqual(self.ids["7.3d-shyvana-e-detonation-ap"]["value"],1)
