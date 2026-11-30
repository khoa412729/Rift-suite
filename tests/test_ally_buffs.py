import unittest
from yilab.scenario import SimulationSession,run_scenario
from yilab.trace_metrics import extract

def cfg():
    return {"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked","profile":"extended",
      "yi":{"total_ad":100,"bonus_ad":40},"targets":{"a":{"max_hp":5000}},"distances":{"a":0},
      "self_target":{"max_hp":1000,"hp":500},"policy":{"attack_speed_ratio":1}}
def a(at,op,**args):return {"at":at,"action":op,"args":args}
def buff(at,name,kind,amount,duration):return a(at,"ally_buff",name=name,kind=kind,amount=amount,duration=duration)
def run(actions):return run_scenario({**cfg(),"actions":actions})["result"]

class AllyBuffTest(unittest.TestCase):
    def test_ad_e_and_expiry(self):
        r=run([buff(0,"ad","ad",40,500),a(0,"cast",slot="E"),a(0,"attack",target="a"),a(1000,"attack",target="a"),a(1300,"advance")])
        hits=[x for x in r["trace"] if x["kind"]=="damage"]
        self.assertEqual([(x["physical"],x["true"]) for x in hits],[(140,50),(100,40)])
    def test_q_snapshots_ad_at_cast(self):
        r=run([buff(0,"ad","ad",40,500),a(0,"cast",slot="Q",marks={"a":4}),a(1000,"advance")])
        self.assertAlmostEqual(r["summary"]["damage"],182)
    def test_w_ap_expiry_at_tick(self):
        r=run([buff(0,"ap","ap",80,1000),a(0,"cast",slot="W"),a(1000,"advance")])
        self.assertAlmostEqual(r["summary"]["healing"],45+29.1)
    def test_attack_speed_expiry_mid_windup(self):
        r=run([buff(0,"as","attack_speed",1,100),a(0,"attack",target="a"),a(1000,"advance")])
        self.assertEqual(extract(r,"windup_ms"),200)
    def test_buff_stack_and_cap(self):
        r=run([buff(0,"as1","attack_speed",1,500),buff(0,"as2","attack_speed",1,1000)])
        self.assertEqual(r["effective_attack_speed"],2.5)
        self.assertEqual(len(r["ally_buffs"]),2)
    def test_amplification_at_impact(self):
        r=run([buff(0,"amp","damage_amp",.2,1500),buff(0,"amp2","damage_amp",.3,1500),a(0,"cast",slot="Q",marks={"a":4}),a(1000,"advance")])
        self.assertAlmostEqual(r["summary"]["damage"],210)
    def test_ally_heal_caps(self):
        r=run([a(0,"ally_heal",amount=800)])
        self.assertEqual((r["summary"]["healing"],r["summary"]["yi_hp"]),(500,1000))
    def test_cleanse_not_restore_attack(self):
        r=run([a(0,"attack",target="a"),a(100,"control",kind="stun",duration=500),a(200,"cleanse",kinds=["stun"]),a(200,"attack",target="a"),a(500,"advance")])
        self.assertEqual(r["summary"]["damage"],100)
        self.assertEqual(r["controls"],{})
    def test_airborne_cleanse_unsupported(self):
        s=SimulationSession(cfg());s.apply(a(0,"control",kind="airborne",duration=500));before=s.snapshot()
        with self.assertRaises(ValueError):s.apply(a(100,"cleanse",kinds=["airborne"]))
        self.assertEqual(s.snapshot(),before)
    def test_duplicate_buff_rolls_back_time(self):
        s=SimulationSession(cfg());s.apply(buff(0,"as","attack_speed",1,500));before=s.snapshot()
        with self.assertRaises(ValueError):s.apply(buff(100,"as","attack_speed",1,500))
        self.assertEqual(s.snapshot(),before)
    def test_buff_partition(self):
        first=[buff(0,"as","attack_speed",1,100),buff(0,"ad","ad",20,200),a(0,"attack",target="a")]
        self.assertEqual(run(first+[a(2000,"advance")]),run(first+[a(i,"advance") for i in (99,100,199,200,1000,2000)]))
