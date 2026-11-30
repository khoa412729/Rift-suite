import unittest
from yilab.scenario import SimulationSession,run_scenario

def cfg():
    return {"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked","profile":"extended",
       "yi":{"total_ad":100,"bonus_ad":40},"targets":{"a":{"max_hp":1000}},"distances":{"a":0},
       "self_target":{"max_hp":1000,"hp":500,"mr":100}}
def a(at,op,**args):return {"at":at,"action":op,"args":args}
def run(actions):return run_scenario({**cfg(),"actions":actions})["result"]
def reflect(duration=5000,amount=100):return a(0,"retaliation",target="a",packet={"magic":amount},duration=duration)

class RetaliationTest(unittest.TestCase):
    def test_magic_retaliation_resistance(self):
        r=run([reflect(),a(0,"attack",target="a"),a(300,"advance")])
        self.assertEqual((r["summary"]["damage"],r["summary"]["incoming_hp_damage"]),(100,50))
    def test_double_strike_reflects_twice(self):
        r=run([reflect()]+[a(i*1000,"attack",target="a") for i in range(4)]+[a(3300,"advance")])
        self.assertEqual(r["summary"]["incoming_hp_damage"],250)
        self.assertEqual(sum(x["kind"]=="retaliation" for x in r["trace"]),5)
    def test_no_reflection_on_dodge(self):
        r=run([reflect(),a(0,"attack_guard",target="a",kind="dodge",duration=500),a(0,"attack",target="a"),a(300,"advance")])
        self.assertEqual(r["summary"]["incoming_hp_damage"],0)
    def test_no_reflection_on_q(self):
        r=run([reflect(),a(0,"cast",slot="Q",marks={"a":4}),a(1000,"advance")])
        self.assertEqual(r["summary"]["incoming_hp_damage"],0)
    def test_exact_expiry(self):
        r=run([reflect(300),a(0,"attack",target="a"),a(300,"advance")])
        self.assertEqual(r["summary"]["incoming_hp_damage"],0)
    def test_reflection_lethal_cancels_buffs(self):
        r=run([reflect(amount=1000),a(0,"cast",slot="R"),a(0,"attack",target="a"),a(300,"advance")])
        self.assertEqual(r["summary"]["yi_hp"],0)
        self.assertIsNone(r["summary"]["r_move_speed_bonus"])
        self.assertEqual(r["attackable_targets"],[])
    def test_reflection_overflow_rolls_back_attack(self):
        s=SimulationSession(cfg());s.apply(a(0,"retaliation",target="a",packet={"physical":1e308,"true":1e308},duration=500));s.apply(a(0,"attack",target="a"))
        before=s.snapshot()
        with self.assertRaises(ValueError):s.apply(a(300,"advance"))
        self.assertEqual(s.snapshot(),before)
