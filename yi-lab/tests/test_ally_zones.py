import unittest
from yilab.scenario import SimulationSession,run_scenario
from yilab.trace_metrics import extract

def cfg():
    return {"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked","profile":"extended",
       "yi":{"total_ad":100,"bonus_ad":40},"targets":{"a":{"max_hp":5000,"armor":100}},"distances":{"a":0},
       "self_target":{"max_hp":1000,"hp":500},"policy":{"attack_speed_ratio":1}}
def a(at,op,**args):return {"at":at,"action":op,"args":args}
def run(actions):return run_scenario({**cfg(),"actions":actions})["result"]
def zone(name="flag",distance=100,duration=1000,kind="attack_speed",amount=1):
    return a(0,"ally_zone",name=name,kind=kind,amount=amount,duration=duration,radius=100,distance=distance)
class ZoneTest(unittest.TestCase):
    def test_boundary_inclusive(self):
        r=run([zone()]);self.assertTrue(r["zones"]["flag"]["inside"]);self.assertEqual(r["effective_attack_speed"],2)
    def test_leave_mid_windup(self):
        r=run([zone(),a(0,"attack",target="a"),a(100,"zone_distance",name="flag",distance=101),a(300,"advance")])
        self.assertEqual(extract(r,"windup_ms"),200)
        self.assertFalse(r["zones"]["flag"]["inside"])
    def test_reenter_does_not_extend_original_expiry(self):
        r=run([zone(distance=200),a(200,"zone_distance",name="flag",distance=50),a(300,"zone_distance",name="flag",distance=101),
               a(400,"zone_distance",name="flag",distance=99),a(1000,"advance")])
        self.assertEqual(r["zones"],{});self.assertEqual(r["ally_buffs"],{})
        self.assertEqual(r["effective_attack_speed"],1)
    def test_expire_while_outside(self):
        r=run([zone(distance=200),a(1000,"advance")])
        self.assertEqual(r["zones"],{});self.assertEqual(r["ally_buffs"],{})
    def test_reserved_name(self):
        s=SimulationSession(cfg());before=s.snapshot()
        with self.assertRaises(ValueError):s.apply(a(100,"ally_buff",name="zone:flag",kind="ad",amount=10,duration=100))
        self.assertEqual(s.snapshot(),before)
    def test_zone_unknown_after_expiry_rolls_back(self):
        s=SimulationSession(cfg());s.apply(zone());before=s.snapshot()
        with self.assertRaises(ValueError):s.apply(a(1000,"zone_distance",name="flag",distance=50))
        self.assertEqual(s.snapshot(),before)
    def test_multi_ally_combo(self):
        r=run([zone(),zone("range",kind="attack_range",amount=50),
               a(0,"ally_hit",name="empowered",packet={"magic":40},duration=1000,charges=1),
               a(0,"resistance_debuff",target="a",name="shred",kind="armor",duration=1000,percent=.5),
               a(0,"periodic_heal",name="campfire",amount=20,interval=100,ticks=2),
               a(0,"attack",target="a"),a(500,"attack",target="a"),a(650,"advance")])
        self.assertAlmostEqual(r["summary"]["damage"],2*100/1.5+40)
        self.assertEqual(r["summary"]["healing"],40)
        self.assertEqual(r["effective_reach"],225)
        self.assertEqual(r["ally_hits"],{})
    def test_partition(self):
        start=[zone(),a(0,"attack",target="a"),a(100,"zone_distance",name="flag",distance=101)]
        self.assertEqual(run(start+[a(2000,"advance")]),run(start+[a(i,"advance") for i in (199,200,500,1000,2000)]))
