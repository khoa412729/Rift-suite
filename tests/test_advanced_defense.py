import unittest
from yilab.scenario import SimulationSession,run_scenario

def cfg():
    return {"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked","profile":"extended",
      "yi":{"total_ad":100,"bonus_ad":40},"targets":{"a":{"max_hp":100},"b":{"max_hp":500}},
      "distances":{"a":0,"b":100},"self_target":{"max_hp":1000,"hp":500},"policy":{"lifesteal":.1}}
def a(at,op,**args):return {"at":at,"action":op,"args":args}
def run(actions):return run_scenario({**cfg(),"actions":actions})["result"]
class DefenseAdvancedTest(unittest.TestCase):
    def test_untargetable_start_rejected(self):
        s=SimulationSession(cfg());s.apply(a(0,"defense",target="a",kind="untargetable",duration=500))
        before=s.snapshot()
        with self.assertRaises(ValueError):s.apply(a(100,"attack",target="a"))
        self.assertEqual(s.snapshot(),before)
    def test_untargetable_mid_windup(self):
        r=run([a(0,"attack",target="a"),a(100,"defense",target="a",kind="untargetable",duration=500),a(300,"advance")])
        self.assertEqual(r["summary"]["damage"],0)
        self.assertTrue(any(x["kind"]=="windup_cancel" for x in r["trace"]))
    def test_q_impact_skip(self):
        r=run([a(0,"cast",slot="Q",marks={"a":2,"b":2}),a(500,"defense",target="a",kind="untargetable",duration=1000),a(1000,"advance")])
        self.assertEqual(r["summary"]["targets"],{"a":100,"b":400})
    def test_exact_expiry(self):
        r=run([a(0,"attack",target="a"),a(100,"defense",target="a",kind="untargetable",duration=200),a(300,"advance")])
        self.assertEqual(r["summary"]["damage"],100)
    def test_damage_immunity_not_guard(self):
        r=run([a(0,"shield",target="a",name="shield",amount=50,duration=2000),a(0,"defense",target="a",kind="damage_immunity",duration=500),
          a(0,"cast",slot="E"),a(0,"attack",target="a"),a(300,"advance")])
        hit=next(x for x in r["trace"] if x["kind"]=="damage")
        self.assertEqual((hit["actual"],hit["absorbed"],hit["prevented"],hit["remaining_shield"]),(0,0,140,50))
        self.assertEqual(r["summary"]["healing"],0)
    def test_death_floor_and_expiry(self):
        r=run([a(0,"defense",target="a",kind="death_floor",floor=10,duration=1000),a(0,"attack",target="a"),a(1000,"attack",target="a"),a(1300,"advance")])
        hits=[x for x in r["trace"] if x["kind"]=="damage"]
        self.assertEqual([x["actual"] for x in hits],[90,10])
        self.assertEqual(hits[0]["prevented"],10)
        self.assertEqual(r["summary"]["targets"]["a"],0)
    def test_floor_does_not_heal(self):
        r=run([a(0,"attack",target="b"),a(300,"advance"),a(300,"defense",target="b",kind="death_floor",floor=450,duration=2000),a(1000,"attack",target="b"),a(1300,"advance")])
        self.assertEqual(r["summary"]["targets"]["b"],400)
    def test_ally_immunity_while_w_true_packet(self):
        r=run([a(0,"defense",target=None,kind="damage_immunity",duration=500),a(0,"cast",slot="W"),a(100,"incoming",packet={"true":100})])
        self.assertEqual(r["summary"]["incoming_hp_damage"],0)
    def test_floor_does_not_trigger_death(self):
        r=run([a(0,"defense",target=None,kind="death_floor",floor=1,duration=500),a(0,"incoming",packet={"true":1000})])
        self.assertEqual(r["summary"]["yi_hp"],1)
        self.assertFalse(any(x.get("event")=="yi_defeated" for x in r["trace"]))
    def test_invalid_floor_rolls_back(self):
        s=SimulationSession(cfg());before=s.snapshot()
        with self.assertRaises(ValueError):s.apply(a(100,"defense",target="a",kind="death_floor",duration=500,floor=101))
        self.assertEqual(s.snapshot(),before)
