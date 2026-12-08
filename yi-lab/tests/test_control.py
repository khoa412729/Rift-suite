import unittest
from yilab.scenario import SimulationSession,run_scenario
from yilab.trace_metrics import extract

def config():
    return {"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked","profile":"extended",
        "yi":{"total_ad":100,"bonus_ad":40},"targets":{"a":{"max_hp":1000}},"distances":{"a":0},
        "self_target":{"max_hp":1000,"hp":500}}
def a(at,op,**args): return {"at":at,"action":op,"args":args}
def run(actions):return run_scenario({**config(),"actions":actions})["result"]

class ControlTest(unittest.TestCase):
    def test_blind_prevents_hit_not_q(self):
        r=run([a(0,"control",kind="blind",duration=2000),a(0,"attack",target="a"),a(300,"cast",slot="Q",marks={"a":4}),a(1300,"advance")])
        self.assertEqual(r["summary"]["damage"],140)
        self.assertEqual([x["reason"] for x in r["trace"] if x["kind"]=="attack_prevented"],["blind"])
    def test_blind_expiry_at_hit(self):
        r=run([a(0,"control",kind="blind",duration=300),a(0,"attack",target="a"),a(300,"advance")])
        self.assertEqual(r["summary"]["damage"],100)
    def test_hard_control_cancels_attack_and_blocks_cast(self):
        s=SimulationSession(config());s.apply(a(0,"attack",target="a"))
        s.apply(a(100,"control",kind="hard",duration=500));before=s.snapshot()
        with self.assertRaises(ValueError):s.apply(a(200,"cast",slot="R"))
        self.assertEqual(s.snapshot(),before)
        self.assertEqual(before["attackable_targets"],[])
        s.apply(a(600,"attack",target="a"));s.apply(a(900,"advance"))
        self.assertEqual(s.snapshot()["summary"]["damage"],100)
    def test_hard_control_interrupts_w(self):
        r=run([a(0,"cast",slot="W"),a(100,"control",kind="hard",duration=500),a(1000,"advance")])
        self.assertEqual(r["summary"]["healing"],0)
        self.assertTrue(any(x.get("event")=="w_end" for x in r["trace"]))
    def test_slow_expiry_reschedules_windup(self):
        r=run([a(0,"control",kind="attack_speed_slow",duration=200,reduction=.5),a(0,"attack",target="a"),a(1000,"advance")])
        self.assertEqual(extract(r,"windup_ms"),400)
        self.assertEqual(r["attack_speed_multiplier"],1)
    def test_r_suppresses_not_deletes_slows(self):
        r=run([a(0,"control",kind="attack_speed_slow",duration=8000,reduction=.5),
               a(0,"control",kind="movement_slow",duration=8000,reduction=.4),
               a(0,"cast",slot="R"),a(7000,"advance")])
        self.assertEqual(r["attack_speed_multiplier"],.5)
        self.assertEqual(r["movement_speed_multiplier"],.6)
        active=run([a(0,"control",kind="attack_speed_slow",duration=8000,reduction=.5),a(0,"cast",slot="R")])
        self.assertEqual(active["attack_speed_multiplier"],1)
        self.assertIn("attack_speed_slow",active["controls"])
    def test_q_control_unsupported_atomic(self):
        s=SimulationSession(config());s.apply(a(0,"cast",slot="Q",marks={"a":4}));before=s.snapshot()
        with self.assertRaises(ValueError):s.apply(a(100,"control",kind="hard",duration=500))
        self.assertEqual(s.snapshot(),before)
    def test_partition_consistency(self):
        first=[a(0,"control",kind="attack_speed_slow",duration=200,reduction=.5),a(0,"attack",target="a")]
        self.assertEqual(run(first+[a(2000,"advance")]),run(first+[a(x,"advance") for x in (100,200,399,400,1000,2000)]))
    def test_invalid_control_atomic(self):
        s=SimulationSession(config());before=s.snapshot()
        with self.assertRaises(ValueError):s.apply(a(100,"control",kind="attack_speed_slow",duration=200,reduction=1))
        self.assertEqual(s.snapshot(),before)
