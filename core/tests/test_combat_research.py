import unittest
from tools.check_research_batch import load
from tools.research_lookup import lookup

class CombatResearchTests(unittest.TestCase):
    def setUp(self):
        self.rows=load("knowledge/research.json")["records"]
        self.by_id={r["id"]:r for r in self.rows}
    def test_melee_ranged_separate(self):
        self.assertNotEqual(self.by_id["7.3-bork-melee"]["value"],self.by_id["7.3-bork-ranged"]["value"])
    def test_no_current_carry_forward(self):
        r=lookup(self.rows,"item:guinsoos-rageblade","effect.extra_on_hit_period","7.3g","global","standard_balance")
        self.assertEqual(r["state"],"no_exact_scope")
    def test_aaa_isolation(self):
        r=lookup(self.rows,"champion:akali","balance.ability_cooldown_multiplier","7.3g","global","ranked")
        self.assertEqual(r["state"],"no_exact_scope")
    def test_old_tooltip_scope(self):
        self.assertEqual(self.by_id["pocket-yi-q-cost"]["patch"],"unknown")
    def test_rank_values(self):
        self.assertEqual(len(self.by_id["7.3g-garen-e-ad"]["value"]),4)
    def test_historical_revision(self):
        self.assertEqual(self.by_id["7.3-base-crit"]["value"],2)
