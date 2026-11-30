import unittest
from yilab.scenario import SimulationSession,run_scenario
from yilab.trace_metrics import extract
def cfg():
    return {"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked","profile":"extended",
       "yi":{"total_ad":100,"bonus_ad":40},"targets":{"a":{"max_hp":5000},"b":{"max_hp":5000}},"distances":{"a":0,"b":100},
       "self_target":{"max_hp":1000}}
def a(at,op,**args):return {"at":at,"action":op,"args":args}
def run(actions,config=None):return run_scenario({**(config or cfg()),"actions":actions})["result"]
def mark(target="a",threshold=4,initial=1,duration=5000,trigger="on_hit"):
    return a(0,"stack_mark",target=target,name="ally",threshold=threshold,initial=initial,duration=duration,packet={"magic":40},trigger=trigger)
class StacksTest(unittest.TestCase):
    def test_double_strike_progress(self):
        r=run([mark(threshold=5)]+[a(i*1000,"attack",target="a") for i in range(4)]+[a(3300,"advance")])
        self.assertEqual(r["summary"]["damage"],490)
        self.assertEqual(r["stack_marks"]["a"]["ally"]["count"],1)
        self.assertEqual(extract(r,"damage_sequence"),["AA","AA","AA","AA","stack:ally","P"])
    def test_on_attack_primary_only(self):
        r=run([mark(threshold=6,trigger="on_attack")]+[a(i*1000,"attack",target="a") for i in range(4)]+[a(3300,"advance")])
        self.assertEqual(r["stack_marks"]["a"]["ally"]["count"],5)
    def test_per_target_isolation(self):
        r=run([mark(),mark("b"),a(0,"attack",target="a"),a(300,"advance")])
        self.assertEqual(r["stack_marks"]["a"]["ally"]["count"],2)
        self.assertEqual(r["stack_marks"]["b"]["ally"]["count"],1)
    def test_block_does_not_progress(self):
        r=run([mark(),a(0,"attack_guard",target="a",kind="block",duration=500),a(0,"attack",target="a"),a(300,"advance")])
        self.assertEqual(r["stack_marks"]["a"]["ally"]["count"],1)
    def test_expiry_at_hit(self):
        r=run([mark(duration=300),a(0,"attack",target="a"),a(300,"advance")])
        self.assertEqual(r["stack_marks"]["a"],{})
    def test_q_not_stack_proc(self):
        r=run([mark(),a(0,"cast",slot="Q",marks={"a":4}),a(1000,"advance")])
        self.assertEqual(r["stack_marks"]["a"]["ally"]["count"],1)
    def test_resistance_buff_and_reduction(self):
        r=run([a(0,"resistance_buff",target="a",name="armor",kind="armor",amount=100,duration=500),a(0,"resistance_debuff",target="a",name="shred",kind="armor",duration=500,percent=.5),a(0,"attack",target="a"),a(300,"advance")])
        self.assertAlmostEqual(r["summary"]["damage"],100/1.5)
        self.assertEqual(r["target_resistances"]["a"]["armor"],50)
    def test_ally_mr_buff_and_expiry(self):
        r=run([a(0,"resistance_buff",target=None,name="mr",kind="mr",amount=100,duration=500),a(100,"incoming",packet={"magic":100}),a(500,"incoming",packet={"magic":100})])
        self.assertEqual(r["summary"]["incoming_hp_damage"],150)
        self.assertEqual(r["yi_resistances"]["mr"],0)
    def test_bad_initial_atomic(self):
        s=SimulationSession(cfg());before=s.snapshot()
        with self.assertRaises(ValueError):s.apply(a(100,"stack_mark",target="a",name="bad",threshold=2,initial=2,packet={"true":1},duration=1000))
        self.assertEqual(s.snapshot(),before)
    def test_dot_cancel_at_lethal_auto_partition(self):
        c=cfg();c["targets"]["a"]["max_hp"]=100
        first=[a(0,"periodic_damage",name="burn",target="a",packet={"magic":1},interval=1000,ticks=2),a(0,"attack",target="a")]
        r=run(first+[a(2000,"advance")],c)
        self.assertEqual(r,run(first+[a(300,"advance"),a(700,"advance"),a(2000,"advance")],c))
        self.assertEqual(next(x["time_ms"] for x in r["trace"] if x["kind"]=="periodic_damage_cancel"),300)
    def test_dot_cancel_at_q_impact_partition(self):
        c=cfg();c["targets"]["a"]["max_hp"]=100
        first=[a(0,"periodic_damage",name="burn",target="a",packet={"magic":1},interval=2000,ticks=2),a(0,"cast",slot="Q",marks={"a":4})]
        r=run(first+[a(3000,"advance")],c)
        self.assertEqual(r,run(first+[a(1000,"advance"),a(3000,"advance")],c))
        self.assertEqual(next(x["time_ms"] for x in r["trace"] if x["kind"]=="periodic_damage_cancel"),1000)
