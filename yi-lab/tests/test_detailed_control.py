import unittest
from yilab.scenario import SimulationSession,run_scenario

def cfg():
    return {"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked","profile":"extended",
        "yi":{"total_ad":100,"bonus_ad":40},"targets":{"a":{"max_hp":1000}},"distances":{"a":0},
        "self_target":{"max_hp":1000,"hp":500}}
def a(at,op,**args):return {"at":at,"action":op,"args":args}
def run(actions):return run_scenario({**cfg(),"actions":actions})["result"]
class DetailedControlTest(unittest.TestCase):
    def test_root_allows_attack_but_rejects_q(self):
        s=SimulationSession(cfg());s.apply(a(0,"control",kind="root",duration=1000))
        self.assertTrue(s.snapshot()["movement_locked"])
        with self.assertRaises(ValueError):s.apply(a(0,"cast",slot="Q",marks={"a":4}))
        s.apply(a(0,"attack",target="a"));s.apply(a(300,"advance"))
        self.assertEqual(s.snapshot()["summary"]["damage"],100)
    def test_root_keeps_w(self):
        r=run([a(0,"cast",slot="W"),a(100,"control",kind="root",duration=1000),a(500,"advance")])
        self.assertEqual(r["summary"]["healing"],30)
    def test_silence_keeps_attack(self):
        s=SimulationSession(cfg());s.apply(a(0,"attack",target="a"));s.apply(a(100,"control",kind="silence",duration=500))
        with self.assertRaises(ValueError):s.apply(a(200,"cast",slot="R"))
        s.apply(a(300,"advance"));self.assertEqual(s.snapshot()["summary"]["damage"],100)
    def test_silence_interrupts_w(self):
        r=run([a(0,"cast",slot="W"),a(100,"control",kind="silence",duration=500),a(500,"advance")])
        self.assertEqual(r["summary"]["healing"],0)
    def test_disarm_cancels_attack_allows_r(self):
        s=SimulationSession(cfg());s.apply(a(0,"attack",target="a"));s.apply(a(100,"control",kind="disarm",duration=500))
        s.apply(a(100,"cast",slot="R"))
        with self.assertRaises(ValueError):s.apply(a(200,"attack",target="a"))
        s.apply(a(600,"advance"));self.assertEqual(s.snapshot()["summary"]["damage"],0)
    def test_r_does_not_prevent_airborne(self):
        r=run([a(0,"cast",slot="R"),a(0,"attack",target="a"),a(100,"control",kind="airborne",duration=500),a(300,"advance")])
        self.assertEqual(r["summary"]["damage"],0)
        self.assertEqual(r["attackable_targets"],[])
    def test_polymorph_disables_both(self):
        s=SimulationSession(cfg());s.apply(a(0,"control",kind="polymorph",duration=500))
        for op,args in (("attack",{"target":"a"}),("cast",{"slot":"R"})):
            with self.assertRaises(ValueError):s.apply(a(0,op,**args))
    def test_magic_shield_prevents_control_until_broken(self):
        r=run([a(0,"shield",target=None,name="black",amount=100,duration=2000,kind="magic",blocks_control=True),
            a(0,"control",kind="stun",duration=500),a(100,"incoming",packet={"physical":50}),
            a(100,"control",kind="silence",duration=500),a(200,"incoming",packet={"magic":100}),
            a(200,"control",kind="stun",duration=500)])
        self.assertEqual([x["control"] for x in r["trace"] if x["kind"]=="control_prevented"],["stun","silence"])
        self.assertIn("stun",r["controls"]);self.assertFalse(r["control_protected"])
    def test_magic_shield_expires_before_control(self):
        r=run([a(0,"shield",target=None,name="black",amount=100,duration=500,kind="magic",blocks_control=True),
               a(500,"control",kind="stun",duration=500)])
        self.assertIn("stun",r["controls"])
    def test_shield_does_not_cleanse_existing_control(self):
        r=run([a(0,"control",kind="stun",duration=500),a(100,"shield",target=None,name="black",amount=100,duration=1000,kind="magic",blocks_control=True)])
        self.assertTrue(r["control_protected"]);self.assertIn("stun",r["controls"])
    def test_invalid_control_shield_kind(self):
        s=SimulationSession(cfg());before=s.snapshot()
        with self.assertRaises(ValueError):s.apply(a(100,"shield",target=None,name="wrong",amount=100,duration=500,kind="all",blocks_control=True))
        self.assertEqual(s.snapshot(),before)
