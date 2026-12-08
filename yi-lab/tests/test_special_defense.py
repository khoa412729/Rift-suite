import unittest
from yilab.scenario import SimulationSession,run_scenario

def cfg():
    return {"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked","profile":"extended",
       "yi":{"total_ad":100,"bonus_ad":40},"targets":{"a":{"max_hp":5000},"b":{"max_hp":5000}},
       "distances":{"a":0,"b":100},"self_target":{"max_hp":1000}}
def a(at,op,**args):return {"at":at,"action":op,"args":args}
def run(actions):return run_scenario({**cfg(),"actions":actions})["result"]
class SpecialDefenseTest(unittest.TestCase):
    def test_q_aggregated_shield_per_target(self):
        r=run([a(0,"spell_shield",target="a",duration=1500),a(0,"cast",slot="Q",marks={"a":2,"b":2}),a(1000,"advance")])
        self.assertEqual(r["summary"]["targets"],{"a":5000,"b":4900})
        self.assertEqual(sum(x["kind"]=="spell_shield_consumed" for x in r["trace"]),1)
    def test_basic_e_not_spell_shield(self):
        r=run([a(0,"spell_shield",target="a",duration=2000),a(0,"cast",slot="E"),a(0,"attack",target="a"),a(300,"cast",slot="Q",marks={"a":4}),a(1300,"advance")])
        self.assertEqual(r["summary"]["damage"],140)
    def test_shield_exact_expiry(self):
        r=run([a(0,"spell_shield",target="a",duration=1000),a(0,"cast",slot="Q",marks={"a":4}),a(1000,"advance")])
        self.assertEqual(r["summary"]["damage"],140)
    def test_self_shield_one_ability_not_auto(self):
        r=run([a(0,"spell_shield",target=None,duration=1000),a(100,"incoming",packet={"physical":100},hit_kind="basic_attack"),a(200,"incoming",packet={"magic":100},hit_kind="ability"),a(300,"incoming",packet={"magic":100},hit_kind="ability")])
        self.assertEqual(r["summary"]["incoming_hp_damage"],200)
    def test_unknown_hit_kind_rollback(self):
        s=SimulationSession(cfg());s.apply(a(0,"spell_shield",target=None,duration=1000));before=s.snapshot()
        with self.assertRaises(ValueError):s.apply(a(100,"incoming",packet={"magic":100}))
        self.assertEqual(s.snapshot(),before)
    def test_direction_changes_at_impact(self):
        r=run([a(0,"directional",target="a",duration=1000,reduction=1,source_side="front"),a(0,"attack",target="a"),a(100,"directional_side",target="a",source_side="rear"),a(300,"advance")])
        self.assertEqual(r["summary"]["damage"],100)
    def test_directional_front_reduces_mixed_damage(self):
        r=run([a(0,"directional",target="a",duration=1000,reduction=.5,source_side="front"),a(0,"cast",slot="E"),a(0,"attack",target="a"),a(300,"advance")])
        self.assertEqual(r["summary"]["damage"],70)
    def test_directional_turret_exclusion(self):
        r=run([a(0,"directional",target=None,duration=1000,reduction=1),a(100,"incoming",packet={"true":100},source_side="front"),a(200,"incoming",packet={"physical":100},origin="turret")])
        self.assertEqual(r["summary"]["incoming_hp_damage"],100)
    def test_unknown_side_rollback(self):
        s=SimulationSession(cfg());s.apply(a(0,"directional",target=None,duration=1000,reduction=1));before=s.snapshot()
        with self.assertRaises(ValueError):s.apply(a(100,"incoming",packet={"physical":100}))
        self.assertEqual(s.snapshot(),before)
    def test_directional_expiry(self):
        r=run([a(0,"directional",target="a",duration=300,reduction=1,source_side="front"),a(0,"attack",target="a"),a(300,"advance")])
        self.assertEqual(r["summary"]["damage"],100)
