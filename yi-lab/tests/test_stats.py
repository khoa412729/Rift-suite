import unittest
from yilab.stats import inherited_stat
from yilab.client_evidence import ROOT,read_json
class StatsTest(unittest.TestCase):
    def test_endpoints(self):
        self.assertEqual(inherited_stat("stat_hp",{"level":1,"unmodified":True}),630)
        self.assertAlmostEqual(inherited_stat("stat_hp",{"level":15,"unmodified":True}),2450)
        self.assertAlmostEqual(inherited_stat("stat_ad",{"level":15,"unmodified":True}),104.4)
        self.assertEqual(inherited_stat("stat_ms",{"level":15,"unmodified":True}),355)
    def test_source_pin(self):
        s=read_json(ROOT/"data/yi_stats.json")
        self.assertEqual(s["source"]["blob"],"daeb85e3e815c2e2d6a00bb7e3261c692064c8ee")
        self.assertEqual(s["status"],"inherited_baseline")
