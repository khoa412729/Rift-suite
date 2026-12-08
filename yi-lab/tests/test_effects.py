import unittest
from yilab.combat import Combat, Target, Damage, Modifiers, Policy, stack_modifiers
from yilab.mechanics import YiState

class EffectsTest(unittest.TestCase):
    def make(self,**kwargs):
        return Combat(YiState(100,40),{"a":Target(1000)},**kwargs)
    def test_typed_shield_expiry(self):
        c=self.make()
        c.grant_timed_shield("a","physical",40,1000,"physical")
        c.grant_timed_shield("a","all",10,500)
        c.auto("a")
        self.assertEqual(c.summary()["shield_damage"],50)
        c.grant_timed_shield("a","magic",50,500,"magic")
        c.advance(1000); c.auto("a")
        self.assertEqual(c.summary()["damage"],150)
        self.assertEqual(c.targets["a"].timed_shields,[])
    def test_type_priority(self):
        c=self.make(self_target=Target(500))
        c.grant_timed_shield(None,"physical",100,1000,"physical")
        c.grant_timed_shield(None,"all",20,1000)
        r=c.incoming(Damage(physical=30,magic=30,true=10))
        self.assertEqual((r["absorbed"],r["actual"]),(50,20))
        self.assertEqual(c.self_target.timed_shields[0].amount,70)
    def test_q_expiry_boundary(self):
        c=self.make()
        c.grant_timed_shield("a","all",100,1000)
        c.cast("Q",marks={"a":4}); c.advance(1000)
        self.assertEqual(c.summary()["damage"],140)
    def test_stacking(self):
        m=stack_modifiers(Modifiers(armor_pen_pct=.5,armor_pen_flat=10),Modifiers(armor_pen_pct=.2,armor_pen_flat=5))
        self.assertAlmostEqual(m.armor_pen_pct,.6)
        self.assertEqual(m.armor_pen_flat,15)
    def test_mixed_vamp(self):
        c=self.make(self_target=Target(1000,hp=500),policy=Policy(lifesteal=.1,omnivamp=.2))
        c.cast("E"); c.auto("a")
        self.assertAlmostEqual(c.self_target.hp,538)
        c.cast("Q",marks={"a":4}); c.advance(1000)
        self.assertAlmostEqual(c.self_target.hp,566)
    def test_vamp_no_shield_heal(self):
        c=self.make(self_target=Target(1000,hp=500),policy=Policy(lifesteal=.1))
        c.grant_timed_shield("a","all",100,1000)
        c.auto("a")
        self.assertEqual(c.self_target.hp,500)
