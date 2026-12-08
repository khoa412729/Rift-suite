import copy
import json
import unittest
from pathlib import Path
from yilab.scenario import run_scenario

class ScenarioTest(unittest.TestCase):
    def setUp(self):
        self.s=json.loads((Path(__file__).resolve().parents[1]/"examples"/"core_combo.json").read_text())
    def test_replay_and_no_mutation(self):
        before=copy.deepcopy(self.s)
        a=run_scenario(self.s)
        self.assertEqual(a,run_scenario(self.s))
        self.assertEqual(self.s,before)
        self.assertFalse(a["client_verified"])
        self.assertEqual(a["profile"],"extended")
        self.assertAlmostEqual(a["result"]["summary"]["damage"],234)
        self.assertAlmostEqual(a["result"]["summary"]["yi_hp"],530)
    def test_profile_cannot_be_overridden(self):
        self.s["policy"]={"extended_yi":False}
        with self.assertRaises(ValueError): run_scenario(self.s)
    def test_wrong_scope(self):
        for key,value in (("patch","7.3f"),("mode","aram"),("game","League of Legends")):
            s=dict(self.s,**{key:value})
            with self.assertRaises(ValueError): run_scenario(s)
    def test_unknown_action(self):
        self.s["actions"].append({"at":2100,"action":"unknown"})
        with self.assertRaisesRegex(ValueError,"action 7"): run_scenario(self.s)
    def test_out_of_order_time(self):
        self.s["actions"].append({"at":0,"action":"advance"})
        with self.assertRaises(ValueError): run_scenario(self.s)
    def test_legacy_profile(self):
        self.s["profile"]="legacy"; self.s["actions"]=[{"at":0,"action":"attack","args":{"target":"dummy"}},{"at":300,"action":"advance"}]
        self.assertEqual(run_scenario(self.s)["result"]["summary"]["damage"],50)
    def test_hash_tracks_input(self):
        a=run_scenario(self.s)
        self.s["actions"][-1]["at"]=2200
        b=run_scenario(self.s)
        self.assertNotEqual(a["input_sha256"],b["input_sha256"])
        self.assertNotEqual(a["result_sha256"],b["result_sha256"])
