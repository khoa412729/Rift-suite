import unittest
from yilab.scenario import SimulationSession,run_scenario

def cfg():
    return {"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked","profile":"extended",
       "yi":{"total_ad":100,"bonus_ad":40},"targets":{"a":{"max_hp":5000}},"distances":{"a":0},
       "self_target":{"max_hp":1000,"hp":500}}
def a(at,op,**args):return {"at":at,"action":op,"args":args}
def run(actions,config=None):return run_scenario({**(config or cfg()),"actions":actions})["result"]
def buff(name,kind,amount,duration):return a(0,"ally_buff",name=name,kind=kind,amount=amount,duration=duration)
def hit(charges,trigger="on_hit"):return a(0,"ally_hit",name="ally",packet={"magic":40},duration=6000,charges=charges,trigger=trigger)
class AdvancedSynergyTest(unittest.TestCase):
    def test_three_charges(self):
        r=run([hit(3)]+[a(i*1000,"attack",target="a") for i in range(4)]+[a(3300,"advance")])
        self.assertEqual([x["remaining"] for x in r["trace"] if x["kind"]=="ally_charge_used"],[2,1,0])
        self.assertEqual(r["summary"]["damage"],570)
        self.assertEqual(r["ally_hits"],{})
    def test_secondary_consumes_last_charge(self):
        r=run([hit(5)]+[a(i*1000,"attack",target="a") for i in range(4)]+[a(3300,"advance")])
        self.assertEqual([x["remaining"] for x in r["trace"] if x["kind"]=="ally_charge_used"],[4,3,2,1,0])
        self.assertEqual(r["summary"]["damage"],650)
    def test_on_attack_not_secondary(self):
        r=run([hit(5,"on_attack")]+[a(i*1000,"attack",target="a") for i in range(4)]+[a(3300,"advance")])
        self.assertEqual(r["ally_hits"]["ally"]["charges"],1)
    def test_guard_does_not_consume(self):
        r=run([hit(1),a(0,"attack_guard",target="a",kind="block",duration=500),a(0,"attack",target="a"),a(300,"advance")])
        self.assertEqual(r["ally_hits"]["ally"]["charges"],1)
    def test_range_expires_at_impact(self):
        c=cfg();c["distances"]["a"]=200
        r=run([buff("reach","attack_range",50,300),a(0,"attack",target="a"),a(300,"advance")],c)
        self.assertEqual(r["summary"]["damage"],0)
        self.assertEqual(r["effective_reach"],175)
    def test_range_active_at_impact(self):
        c=cfg();c["distances"]["a"]=200
        r=run([buff("reach","attack_range",50,301),a(0,"attack",target="a"),a(300,"advance")],c)
        self.assertEqual(r["summary"]["damage"],100)
    def test_tenacity_multiplicative_and_snapshot(self):
        r=run([buff("a","tenacity",.2,100),buff("b","tenacity",.5,1000),a(0,"control",kind="stun",duration=1000),a(100,"advance")])
        self.assertEqual(r["controls"]["stun"]["expires"],400)
        self.assertAlmostEqual(r["tenacity"],.5)
    def test_airborne_not_shortened(self):
        r=run([buff("a","tenacity",.5,2000),a(0,"control",kind="airborne",duration=1000)])
        self.assertEqual(r["controls"]["airborne"]["expires"],1000)
    def test_invalid_charges_rollback(self):
        s=SimulationSession(cfg());before=s.snapshot()
        with self.assertRaises(ValueError):s.apply(a(100,"ally_hit",name="bad",packet={"magic":1},duration=500,charges=True))
        self.assertEqual(s.snapshot(),before)
    def test_invalid_tenacity(self):
        with self.assertRaises(ValueError):run([buff("bad","tenacity",1.1,1000)])
