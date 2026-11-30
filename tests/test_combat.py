import unittest
from yilab.mechanics import YiState, UnsupportedMechanic
from yilab.combat import Damage, Target, Policy, Proc, Combat, resistance_multiplier

class CombatTest(unittest.TestCase):
    def make(self, policy=None, procs=(), hp=1000, armor=0):
        return Combat(YiState(100,40),{"a":Target(hp,armor,0)},policy or Policy(),procs)
    def test_resistance(self):
        self.assertEqual(resistance_multiplier(0),1)
        self.assertEqual(resistance_multiplier(100),.5)
        self.assertEqual(resistance_multiplier(-100),1.5)
    def test_damage_types(self):
        t=Target(1000,100,50)
        r=t.receive(Damage(100,150,30))
        self.assertEqual(r["actual"],180)
        self.assertEqual(t.hp,820)
    def test_overkill(self):
        t=Target(50)
        self.assertEqual(t.receive(Damage(100))["overkill"],50)
        self.assertEqual(t.hp,0)
    def test_cadence(self):
        c=self.make()
        c.auto("a")
        c.advance(999)
        with self.assertRaises(ValueError): c.auto("a")
        c.advance(1000); c.auto("a")
        self.assertEqual(c.summary()["damage"],200)
    def test_r_speed(self):
        c=self.make(); c.cast("R")
        self.assertAlmostEqual(c.effective_attack_speed(),1+.679*.3)
        c.advance(7000)
        self.assertEqual(c.effective_attack_speed(),1)
    def test_speed_cap(self):
        c=self.make(Policy(attack_speed=3,attack_speed_cap=2))
        c.auto("a")
        self.assertEqual(c.next_attack,500)
    def test_crit_only_physical(self):
        c=self.make(Policy(crit_multiplier=2),armor=100)
        c.cast("E"); c.auto("a",crit_primary=True)
        self.assertEqual(c.summary()["damage"],140)
    def test_proc_order_and_double(self):
        c=self.make(procs=(Proc("attack","on_attack",Damage(true=10)),Proc("hit","on_hit",Damage(true=5))))
        for time in (0,1000,2000,3000):
            c.advance(time); c.auto("a")
        self.assertEqual(c.summary()["damage"],515)
        names=[e["source"] for e in c.trace if e["kind"]=="damage"]
        self.assertEqual(names[-5:],["AA","attack","hit","P","hit"])
    def test_proc_cooldown(self):
        c=self.make(procs=(Proc("hit","on_hit",Damage(true=10),2000),))
        for time in (0,1000,2000):
            c.advance(time); c.auto("a")
        self.assertEqual(c.summary()["damage"],320)
    def test_q_damage_at_completion(self):
        c=self.make(armor=100)
        c.cast("Q",marks={"a":4})
        c.advance(999); self.assertEqual(c.summary()["damage"],0)
        c.advance(1000); self.assertEqual(c.summary()["damage"],70)
    def test_haste(self):
        c=self.make(Policy(haste=100)); c.cast("Q",marks={"a":4})
        self.assertEqual(c.yi.ready_at["Q"],8500)
    def test_explicit_takedown_reduction(self):
        c=self.make(Policy(takedown_remaining_reduction=.5))
        c.cast("E"); c.advance(1000); c.takedown()
        self.assertEqual(c.yi.ready_at["E"],9000)
        d=self.make(); d.cast("E"); d.takedown()
        self.assertEqual(d.yi.ready_at["E"],17000)
    def test_w_reset_opt_in(self):
        c=self.make(Policy(w_attack_reset=True))
        c.auto("a"); c.cast("W")
        with self.assertRaises(UnsupportedMechanic): c.auto("a")
        c.interrupt_w(); c.auto("a")
        self.assertEqual(c.summary()["damage"],200)
    def test_no_dead_target_or_proc(self):
        c=self.make(hp=50,procs=(Proc("hit","on_hit",Damage(true=10)),))
        c.auto("a")
        self.assertEqual(c.summary()["damage"],50)
        self.assertFalse(any(e.get("source")=="hit" for e in c.trace))
        c.advance(1000)
        with self.assertRaises(ValueError): c.auto("a")
    def test_invalid_target_atomic(self):
        c=self.make()
        with self.assertRaises(ValueError): c.cast("Q",marks={"unknown":4})
        self.assertEqual(c.yi.mana,1000)
        self.assertEqual(c.trace,[])
    def test_bad_inputs(self):
        for kwargs in ({"attack_speed":0},{"haste":-1},{"crit_multiplier":.5},{"takedown_remaining_reduction":1.1}):
            with self.assertRaises(ValueError): Policy(**kwargs)
        with self.assertRaises(ValueError): Target(100,hp=101)
        with self.assertRaises(ValueError): Damage(true=-1)
        with self.assertRaises(ValueError): Proc("x","recursive",Damage())
    def test_deterministic_trace(self):
        def run():
            c=self.make()
            c.cast("E"); c.cast("R"); c.auto("a"); c.advance(1000); c.auto("a")
            c.cast("Q",marks={"a":4}); c.advance(2000)
            return c.trace,c.summary()
        self.assertEqual(run(),run())
