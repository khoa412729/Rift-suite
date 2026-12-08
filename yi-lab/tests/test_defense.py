import unittest
from yilab.mechanics import YiState, UnsupportedMechanic
from yilab.combat import Combat, Damage, Target, Modifiers, Proc

class DefenseTest(unittest.TestCase):
    def make(self, hp=1000, **kwargs):
        return Combat(YiState(100,40),{"a":Target(1000)},self_target=Target(1000,100,50,hp),**kwargs)

    def test_penetration_order(self):
        t=Target(1000,100,100)
        r=t.receive(Damage(130,150,20),Modifiers(armor_pen_pct=.5,armor_pen_flat=20,magic_pen_pct=.5))
        self.assertAlmostEqual(r["actual"],220)
        self.assertEqual(r["effective_armor"],30)

    def test_penetration_floor_and_negative(self):
        t=Target(1000,20,-100)
        r=t.receive(Damage(100,100),Modifiers(armor_pen_flat=100,magic_pen_flat=100))
        self.assertEqual(r["actual"],250)

    def test_damage_modifiers(self):
        t=Target(1000)
        self.assertEqual(t.receive(Damage(100,100,100),Modifiers(physical_multiplier=2,magic_multiplier=.5))["actual"],350)

    def test_shield_overkill(self):
        t=Target(50,shield=30)
        r=t.receive(Damage(true=100))
        self.assertEqual((r["absorbed"],r["actual"],r["overkill"]),(30,50,20))
        self.assertEqual(t.shield,0)
        with self.assertRaises(ValueError): t.grant_shield(10)

    def test_heal_cap_and_modifier(self):
        t=Target(100,hp=80,heal_multiplier=.5)
        self.assertEqual(t.heal(20)["actual"],10)
        self.assertEqual(t.heal(100)["actual"],10)
        self.assertEqual(t.hp,100)
        self.assertEqual(Target(100,hp=0).heal(100)["actual"],0)

    def test_w_tick_healing(self):
        c=self.make(hp=500)
        c.cast("W"); c.advance(4000)
        self.assertEqual(c.self_target.hp,660)
        self.assertEqual(sum(t["kind"]=="heal" for t in c.trace),8)

    def test_w_first_window(self):
        c=self.make(); c.cast("W")
        self.assertAlmostEqual(c.incoming(Damage(physical=200))["actual"],10)
        self.assertAlmostEqual(c.self_target.hp,990)
        c.advance(499)
        self.assertAlmostEqual(c.self_target.hp,990)
        c.advance(500)
        self.assertEqual(c.self_target.hp,1000)
        self.assertAlmostEqual([e for e in c.trace if e["kind"]=="heal"][-1]["actual"],10)
        before=list(c.trace)
        with self.assertRaises(UnsupportedMechanic): c.incoming(Damage(physical=200))
        self.assertEqual(c.self_target.hp,1000)
        self.assertEqual(c.trace,before)

    def test_w_unknown_mixed_atomic(self):
        c=self.make(); c.cast("W")
        with self.assertRaises(UnsupportedMechanic): c.incoming(Damage(physical=100,true=10))
        self.assertEqual(c.self_target.hp,1000)

    def test_q_targeted_policy(self):
        c=self.make(); c.cast("Q",marks={"a":4})
        self.assertTrue(c.incoming(Damage(physical=100))["blocked"])
        with self.assertRaises(UnsupportedMechanic): c.incoming(Damage(true=10),targeting="persistent")
        c.advance(1000)
        self.assertEqual(c.incoming(Damage(physical=100))["actual"],50)

    def test_death_cancels_w(self):
        c=self.make(hp=5); c.cast("W")
        c.incoming(Damage(physical=200))
        self.assertFalse(c.yi.channeling)
        c.advance(5000)
        self.assertEqual(c.self_target.hp,0)
        with self.assertRaises(ValueError): c.cast("R")
        with self.assertRaises(ValueError): c.auto("a")

    def test_lethal_primary_no_secondary_refund(self):
        c=Combat(YiState(100,40),{"a":Target(490)})
        c.cast("Q",marks={"a":4}); c.advance(1000)
        for time in (1000,2000,3000,4000):
            c.advance(time); c.auto("a")
        self.assertEqual(c.yi.passive_stacks,0)
        self.assertEqual(c.yi.ready_at["Q"],13000)
        self.assertEqual(sum(e.kind=="auto_hit" for e in c.yi.events),4)
        self.assertEqual(c.targets["a"].hp,0)

    def test_proc_lethal_primary_no_secondary(self):
        c=Combat(YiState(100,40),{"a":Target(435)},procs=(Proc("test","on_hit",Damage(true=10)),))
        for time in (0,1000,2000,3000):
            c.advance(time); c.auto("a")
        self.assertEqual(c.targets["a"].hp,0)
        self.assertEqual([e["source"] for e in c.trace if e["kind"]=="damage"][-1],"test")
        self.assertEqual(c.yi.passive_stacks,0)
        self.assertEqual(sum(e.kind=="auto_hit" for e in c.yi.events),4)

    def test_invalid_modifiers(self):
        with self.assertRaises(ValueError): Modifiers(armor_pen_pct=1.1)
        with self.assertRaises(ValueError): Target(100,shield=-1)
