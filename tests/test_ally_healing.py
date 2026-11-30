import unittest
from yilab.scenario import SimulationSession,run_scenario

def cfg():
    return {"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked","profile":"extended",
      "yi":{"total_ad":100,"bonus_ad":40},"targets":{"a":{"max_hp":5000}},"distances":{"a":0},
      "self_target":{"max_hp":1000,"hp":500}}
def a(at,op,**args):return {"at":at,"action":op,"args":args}
def periodic(name="hot",amount=20,interval=500,ticks=3):return a(0,"periodic_heal",name=name,amount=amount,interval=interval,ticks=ticks)
def run(actions,config=None):return run_scenario({**(config or cfg()),"actions":actions})["result"]
class AllyHealingTest(unittest.TestCase):
    def test_periodic_exact_ticks(self):
        r=run([periodic(),a(1499,"advance")])
        self.assertEqual(r["summary"]["healing"],40)
        self.assertEqual(r["periodic_heals"]["hot"]["next"],1500)
        r=run([periodic(),a(1500,"advance")])
        self.assertEqual(r["summary"]["healing"],60)
        self.assertEqual(r["periodic_heals"],{})
    def test_w_tick_precedes_periodic(self):
        r=run([periodic(ticks=1),a(0,"cast",slot="W"),a(500,"advance")])
        self.assertEqual([x["source"] for x in r["trace"] if x["kind"]=="heal"],["W_scaled_scenario","ally_periodic:hot"])
        self.assertEqual(r["summary"]["yi_hp"],550)
    def test_overlapping_periodic_sorted(self):
        r=run([periodic("z",30,ticks=1),periodic("a",20,ticks=1),a(500,"advance")])
        self.assertEqual([x["source"] for x in r["trace"] if x["kind"]=="heal"],["ally_periodic:a","ally_periodic:z"])
    def test_defeat_cancels_periodic(self):
        r=run([periodic(),a(100,"incoming",packet={"true":1000}),a(1500,"advance")])
        self.assertEqual(r["summary"]["yi_hp"],0)
        self.assertEqual(r["summary"]["healing"],0)
        self.assertEqual(r["periodic_heals"],{})
    def test_overheal_cap_and_shield_absorption(self):
        r=run([a(0,"ally_heal",amount=800,overheal_ratio=.5,shield_name="excess",shield_duration=1000,shield_cap=100),
               a(500,"incoming",packet={"physical":150})])
        self.assertEqual(r["summary"]["healing"],500)
        self.assertEqual(r["summary"]["incoming_hp_damage"],50)
    def test_overheal_expiry(self):
        r=run([a(0,"ally_heal",amount=800,overheal_ratio=.5,shield_name="excess",shield_duration=500,shield_cap=100),a(500,"incoming",packet={"physical":150})])
        self.assertEqual(r["summary"]["incoming_hp_damage"],150)
    def test_overheal_after_heal_multiplier(self):
        c=cfg();c["self_target"]["heal_multiplier"]=.5
        r=run([a(0,"ally_heal",amount=1200,overheal_ratio=.5,shield_name="excess",shield_duration=500,shield_cap=100)],c)
        self.assertEqual(next(x["amount"] for x in r["trace"] if x["kind"]=="overheal_shield"),50)
    def test_duplicate_shield_rollback(self):
        s=SimulationSession(cfg());s.apply(a(0,"shield",target=None,name="excess",amount=1,duration=1000));before=s.snapshot()
        with self.assertRaises(ValueError):s.apply(a(100,"ally_heal",amount=800,overheal_ratio=.5,shield_name="excess",shield_duration=1000,shield_cap=100))
        self.assertEqual(s.snapshot(),before)
    def test_periodic_partition(self):
        first=[periodic(),a(0,"cast",slot="W")]
        self.assertEqual(run(first+[a(2000,"advance")]),run(first+[a(i,"advance") for i in (499,500,999,1000,1500,2000)]))
    def test_invalid_ticks_rollback(self):
        s=SimulationSession(cfg());before=s.snapshot()
        with self.assertRaises(ValueError):s.apply(a(100,"periodic_heal",name="bad",amount=20,interval=0,ticks=2))
        self.assertEqual(s.snapshot(),before)
