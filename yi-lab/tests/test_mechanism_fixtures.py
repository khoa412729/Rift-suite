import copy
import unittest
from yilab.champion_research import load
from yilab.champion_mapping import mapping,load_rules
from yilab.client_evidence import ROOT,read_json
from yilab.mechanism_fixtures import run_pack,report

class MechanismFixtureTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pack=read_json(ROOT/"data/mechanism_fixtures.json")
        cls.data=load()
        cls.slots=mapping(*cls.data,load_rules())
    def test_pack(self):
        r=report(self.pack,self.slots)
        self.assertEqual(r["fixtures_passed"],len(self.pack["cases"]))
        self.assertEqual(r["champion_scenarios_executed"],0)
        self.assertEqual(r["pair_outcomes_known"],0)
        self.assertGreater(r["slots_with_generic_fixture_reference"],0)
    def test_mismatch_rejected(self):
        p=copy.deepcopy(self.pack)
        p["cases"][0]["expected"]["incoming_hp_damage"]=999
        with self.assertRaises(ValueError):run_pack(p)
    def test_deterministic(self):
        self.assertEqual(run_pack(self.pack),run_pack(self.pack))
    def test_no_gap_promoted(self):
        r=report(self.pack,self.slots)
        self.assertIn("spell_shield",r["families_exercised"])
        self.assertFalse(any("spell_shield" in s["generic_families"] for s in r["associations"]))
        self.assertFalse(any("directional_defense" in s["generic_families"] for s in r["associations"]))
    def test_vi_denting_blows_identity(self):
        seed=next(s for s in self.data[2]["seeds"] if s["champion"]=="Vi")
        self.assertEqual(seed["slot"],"P")
        catalog=self.data[0]
        self.assertEqual(next(a["name"] for a in catalog["champions"]["Vi"] if a["slot"]=="P").lower(),"denting blows")
