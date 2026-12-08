import unittest
from yilab.scenario import SimulationSession,run_scenario
from yilab.trace_metrics import extract

def config():
    return {"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked","profile":"extended",
       "yi":{"total_ad":100,"bonus_ad":40},"targets":{"a":{"max_hp":350},"b":{"max_hp":1000}},
       "distances":{"a":0,"b":100},"self_target":{"max_hp":1000},
       "procs":[{"name":"synthetic","trigger":"on_hit","damage":{"true":1}}]}
def a(at,op,**args):return {"at":at,"action":op,"args":args}
def run(actions,cfg=None):
    return run_scenario({**(config() if cfg is None else cfg),"actions":actions})["result"]

class InteractionTest(unittest.TestCase):
    def test_guard_during_windup(self):
        r=run([a(0,"cast",slot="E"),a(0,"attack",target="a"),a(100,"attack_guard",target="a",kind="dodge",duration=300),a(300,"advance")])
        self.assertEqual(r["summary"]["damage"],0)
        self.assertEqual([x["reason"] for x in r["trace"] if x["kind"]=="attack_prevented"],["dodge"])
        self.assertFalse(r["ready"])
        self.assertFalse(any(x.get("event")=="auto_hit" for x in r["trace"]))
    def test_guard_exact_expiry(self):
        r=run([a(0,"attack_guard",target="a",kind="block",duration=300),a(0,"attack",target="a"),a(300,"advance")])
        self.assertEqual(r["summary"]["damage"],101)
    def test_guard_does_not_assume_q_is_auto(self):
        r=run([a(0,"attack_guard",target="a",kind="dodge",duration=2000),a(0,"cast",slot="Q",marks={"a":4}),a(1000,"advance")])
        self.assertEqual(r["summary"]["damage"],140)
    def test_blocked_auto_no_q_refund(self):
        r=run([a(0,"cast",slot="Q",marks={"b":4}),a(1000,"attack_guard",target="a",kind="block",duration=1000),a(1000,"attack",target="a"),a(1300,"advance")])
        self.assertEqual(r["cooldowns"]["Q"],17000)
        self.assertEqual(r["summary"]["damage"],140)
    def test_ally_guard_incoming_classification(self):
        r=run([a(0,"attack_guard",target=None,kind="block",duration=500),a(0,"cast",slot="W"),
               a(100,"incoming",packet={"physical":100,"true":100},hit_kind="basic_attack"),
               a(200,"incoming",packet={"physical":100},hit_kind="ability")])
        self.assertAlmostEqual(r["summary"]["incoming_hp_damage"],10)
    def test_unknown_incoming_classification_atomic(self):
        s=SimulationSession(config());s.apply(a(0,"attack_guard",target=None,kind="block",duration=500));before=s.snapshot()
        with self.assertRaises(ValueError): s.apply(a(100,"incoming",packet={"physical":100}))
        self.assertEqual(s.snapshot(),before)
    def double_actions(self):
        return [a(i*1000,"attack",target="a") for i in range(3)]+[a(3000,"attack",target="a",retarget="b"),a(3300,"advance")]
    def test_lethal_primary_explicit_retarget(self):
        r=run(self.double_actions())
        self.assertEqual(r["summary"]["targets"],{"a":0,"b":949})
        self.assertEqual(extract(r,"secondary_hits"),1)
        self.assertEqual([x["payload"]["target"] for x in r["trace"] if x.get("event")=="p_retarget"],["b"])
    def test_out_of_range_retarget_cancelled(self):
        cfg=config();cfg["distances"]["b"]=176
        r=run(self.double_actions(),cfg)
        self.assertEqual(r["summary"]["targets"]["b"],1000)
        self.assertEqual(extract(r,"secondary_hits"),0)
    def test_guarded_retarget_cancelled(self):
        actions=self.double_actions()
        actions.insert(3,a(3000,"attack_guard",target="b",kind="dodge",duration=1000))
        r=run(actions)
        self.assertEqual(r["summary"]["targets"]["b"],1000)
    def test_retarget_does_not_override_live_primary(self):
        cfg=config();cfg["targets"]["a"]["max_hp"]=1000
        r=run(self.double_actions(),cfg)
        self.assertEqual(r["summary"]["targets"]["b"],1000)
        self.assertEqual(extract(r,"secondary_hits"),1)
    def test_invalid_retarget_atomic(self):
        s=SimulationSession(config());before=s.snapshot()
        with self.assertRaises(ValueError): s.apply(a(100,"attack",target="a",retarget="a"))
        self.assertEqual(s.snapshot(),before)
