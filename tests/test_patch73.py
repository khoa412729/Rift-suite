import unittest
from yilab.scenario import run_scenario
from yilab.trace_metrics import extract

def run(profile,policy=None,actions=None):
    spec={"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked","profile":profile,
        "yi":{"total_ad":100,"bonus_ad":40},"targets":{"a":{"max_hp":1000}},"distances":{"a":0},
        "policy":policy or {},"actions":actions if actions is not None else [{"at":0,"action":"attack","args":{"target":"a","crit":True}},{"at":300,"action":"advance"}]}
    return run_scenario(spec)["result"]

class Patch73Test(unittest.TestCase):
    def test_current_crit_default(self):
        for profile in ("documented","extended"):
            self.assertEqual(run(profile)["summary"]["damage"],200)
    def test_legacy_crit_default(self):
        self.assertEqual(run("legacy")["summary"]["damage"],175)
    def test_override(self):
        self.assertEqual(run("extended",{"crit_multiplier":1.75})["summary"]["damage"],175)
    def test_current_attack_cap(self):
        self.assertEqual(run("extended",{"attack_speed":4},[])["effective_attack_speed"],3)
        self.assertEqual(run("legacy",{"attack_speed":4},[])["effective_attack_speed"],2.5)
    def test_ally_trace_label(self):
        r=run("extended",actions=[{"at":0,"action":"ally_hit","args":{"name":"AA","packet":{"magic":10},"duration":1000}},{"at":0,"action":"attack","args":{"target":"a"}},{"at":300,"action":"advance"}])
        self.assertEqual(extract(r,"damage_sequence"),["AA","ally:AA"])
