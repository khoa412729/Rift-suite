import unittest
from tools.field_types import validate_field
from tools.check_research_batch import load

class MechanicsResearchTests(unittest.TestCase):
    def test_range(self):
        for value in ([10,1],[1],[-1,1]):
            with self.assertRaises(ValueError):
                validate_field(dict(domain="objective",field="stats.health_range",unit="health",value=value))
    def test_hit_sequence(self):
        with self.assertRaises(ValueError):
            validate_field(dict(domain="mechanic",field="turret.consecutive_hit_multiplier",unit="ratio",value=[1,2,3]))
    def test_attack_speed_base_ratio_independent(self):
        r={x["id"]:x["value"] for x in load("knowledge/research.json")["records"]}
        self.assertNotEqual(r["7.3-seraphine-as-1"],r["7.3-seraphine-as-2"])
        self.assertAlmostEqual(r["7.3-caitlyn-as-1"]+r["7.3-caitlyn-as-2"]*r["7.3-caitlyn-as-3"],0.8)
        self.assertAlmostEqual(sum(r["7.3-as-growth-base"]+r["7.3-as-growth-step"]*level for level in range(1,15)),14)
    def test_patches_not_silently_rebased(self):
        r={x["id"]:x for x in load("knowledge/research.json")["records"]}
        self.assertEqual(r["7.3-smite-initial"]["patch"],"7.3")
        self.assertEqual(r["7.3d-turret-sequence"]["patch"],"7.3d")
