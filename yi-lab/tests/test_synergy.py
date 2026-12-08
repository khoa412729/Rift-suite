import unittest
from yilab.scenario import SimulationSession,run_scenario
from yilab.combat import Target,Damage,Modifiers

def cfg():
    return {"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked","profile":"extended",
       "yi":{"total_ad":100,"bonus_ad":40},"targets":{"a":{"max_hp":5000,"armor":100,"mr":100}},
       "distances":{"a":0},"self_target":{"max_hp":1000,"hp":500}}
def a(at,op,**args): return {"at":at,"action":op,"args":args}
def run(actions,config=None): return run_scenario({**(config or cfg()),"actions":actions})["result"]
def shred(at,name,kind,duration,flat=0,percent=0):return a(at,"resistance_debuff",target="a",name=name,kind=kind,duration=duration,flat=flat,percent=percent)
def hit(at,name,duration,trigger="on_hit"):return a(at,"ally_hit",name=name,packet={"magic":40},duration=duration,trigger=trigger)

class SynergyTest(unittest.TestCase):
    def test_flat_and_percent_reduction_before_pen(self):
        config=cfg();config["outgoing"]={"armor_pen_pct":.5,"armor_pen_flat":10}
        r=run([shred(0,"a","armor",1000,20,.5),a(0,"attack",target="a"),a(300,"advance")],config)
        event=next(x for x in r["trace"] if x["kind"]=="damage")
        self.assertEqual(event["effective_armor"],10)
        self.assertAlmostEqual(event["actual"],100/1.1)
    def test_shred_stack_percent_multiplicative(self):
        r=run([shred(0,"a","armor",1000,0,.5),shred(0,"b","armor",1000,0,.5)])
        self.assertEqual(r["target_resistances"]["a"]["armor"],25)
    def test_negative_flat(self):
        r=run([shred(0,"a","armor",1000,150,.5),a(0,"attack",target="a"),a(300,"advance")])
        self.assertAlmostEqual(r["summary"]["damage"],100*(2-100/150))
    def test_expiry_at_hit(self):
        r=run([shred(0,"a","armor",300,100),a(0,"attack",target="a"),a(300,"advance")])
        self.assertEqual(r["summary"]["damage"],50)
    def test_magic_shred_and_ally_hit(self):
        r=run([shred(0,"a","mr",1000,100),hit(0,"ally",1000),a(0,"attack",target="a"),a(300,"advance")])
        self.assertEqual(r["summary"]["damage"],90)
        self.assertEqual([x["source_kind"] for x in r["trace"] if x["kind"]=="damage"],["primary_auto","ally_proc"])
    def test_double_strike_trigger_distinction(self):
        r=run([hit(0,"on_hit",5000),hit(0,"on_attack",5000,"on_attack")]+[a(i*1000,"attack",target="a") for i in range(4)]+[a(3300,"advance")])
        self.assertEqual(sum(x.get("source")=="on_hit" for x in r["trace"]),5)
        self.assertEqual(sum(x.get("source")=="on_attack" for x in r["trace"]),4)
    def test_guard_prevents_ally_hit(self):
        r=run([hit(0,"ally",1000),a(0,"attack_guard",target="a",kind="block",duration=500),a(0,"attack",target="a"),a(300,"advance")])
        self.assertEqual(r["summary"]["damage"],0)
    def test_q_not_ally_hit(self):
        r=run([hit(0,"ally",2000),a(0,"cast",slot="Q",marks={"a":4}),a(1000,"advance")])
        self.assertEqual(r["summary"]["damage"],70)
    def test_ally_hit_expiry(self):
        r=run([hit(0,"ally",300),a(0,"attack",target="a"),a(300,"advance")])
        self.assertEqual(r["summary"]["damage"],50)
    def test_rollback_on_bad_debuff(self):
        s=SimulationSession(cfg());before=s.snapshot()
        with self.assertRaises(ValueError):s.apply(shred(100,"bad","armor",500,0,1.1))
        self.assertEqual(s.snapshot(),before)
    def test_rollback_on_ally_packet_overflow(self):
        s=SimulationSession(cfg());s.apply(a(0,"ally_hit",name="bad",packet={"physical":1e308,"magic":1e308,"true":1e308},duration=1000))
        s.apply(a(0,"attack",target="a"));before=s.snapshot()
        with self.assertRaises(ValueError):s.apply(a(300,"advance"))
        self.assertEqual(s.snapshot(),before)
