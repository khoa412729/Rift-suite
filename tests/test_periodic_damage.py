import unittest
from yilab.scenario import SimulationSession,run_scenario
def cfg():
    return {"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked","profile":"extended",
       "yi":{"total_ad":100,"bonus_ad":40},"targets":{"a":{"max_hp":500,"mr":100}},"distances":{"a":0},
       "self_target":{"max_hp":1000,"hp":500}}
def a(at,op,**args): return {"at":at,"action":op,"args":args}
def dot(name="burn",target="a",amount=100,interval=100,ticks=3):
    return a(0,"periodic_damage",name=name,target=target,packet={"magic":amount},interval=interval,ticks=ticks)
def run(actions):return run_scenario({**cfg(),"actions":actions})["result"]
class PeriodicDamageTest(unittest.TestCase):
    def test_ticks_and_resistance(self):
        r=run([dot(),a(299,"advance")])
        self.assertEqual(r["summary"]["damage"],100)
        self.assertEqual(r["periodic_damage"]["burn"]["remaining"],1)
        r=run([dot(),a(300,"advance")])
        self.assertEqual(r["summary"]["damage"],150)
        self.assertEqual(r["periodic_damage"],{})
    def test_outgoing_immunity_expiry(self):
        r=run([dot(),a(0,"defense",target="a",kind="damage_immunity",duration=200),a(300,"advance")])
        self.assertEqual(r["summary"]["damage"],100)
    def test_target_death_stops_schedule(self):
        r=run([dot(amount=1000,ticks=5),a(500,"advance")])
        self.assertEqual(r["summary"]["damage"],500)
        self.assertEqual(r["periodic_damage"],{})
    def test_incoming_before_heal(self):
        r=run([dot(target=None,amount=500,ticks=1),a(0,"periodic_heal",name="heal",amount=300,interval=100,ticks=1),a(100,"advance")])
        self.assertEqual(r["summary"]["yi_hp"],0)
        self.assertEqual(r["summary"]["healing"],0)
        self.assertEqual(r["periodic_heals"],{})
    def test_incoming_q_fails_closed(self):
        s=SimulationSession(cfg());s.apply(dot(target=None));s.apply(a(0,"cast",slot="Q",marks={"a":4}))
        before=s.snapshot()
        with self.assertRaises(ValueError):s.apply(a(100,"advance"))
        self.assertEqual(s.snapshot(),before)
    def test_deterministic_order(self):
        r=run([dot("z"),dot("a"),a(100,"advance")])
        self.assertEqual([x["source"] for x in r["trace"] if x["kind"]=="damage"],["a","z"])
    def test_partition(self):
        first=[dot(),a(0,"attack",target="a")]
        self.assertEqual(run(first+[a(1000,"advance")]),run(first+[a(i,"advance") for i in (99,100,199,200,300,1000)]))
    def test_invalid_schedule_atomic(self):
        s=SimulationSession(cfg());before=s.snapshot()
        with self.assertRaises(ValueError):s.apply(a(100,"periodic_damage",name="bad",target="a",packet={"magic":100},interval=0,ticks=3))
        self.assertEqual(s.snapshot(),before)
