import random
import unittest
from yilab.combat import Combat,Target,Policy,Modifiers,Damage,Proc,TimedShield
from yilab.mechanics import YiState
from yilab.timing import TimedCombat

class HardeningTest(unittest.TestCase):
    def test_proc_name_does_not_grant_lifesteal(self):
        c=Combat(YiState(100,40),{"a":Target(1000)},Policy(lifesteal=.1),
                 (Proc("AA","on_hit",Damage(100)),),self_target=Target(1000,hp=500))
        c.auto("a")
        self.assertEqual(c.self_target.hp,510)
    def test_invalid_legacy_hp_rejected(self):
        c=Combat(YiState(100,40),{"a":Target(1000)})
        c.targets["a"].hp=-1
        with self.assertRaises(ValueError): c.advance(100)
        self.assertEqual(c.yi.now,0)
        self.assertEqual(c.trace,[])
    def test_invalid_legacy_cooldown_rejected(self):
        c=Combat(YiState(100,40),{"a":Target(1000)})
        c.yi.ready_at["Q"]=-5
        with self.assertRaises(ValueError): c.cast("E")
        self.assertEqual(c.yi.mana,1000)
    def test_direct_core_action_is_detected(self):
        c=Combat(YiState(100,40),{"a":Target(1000)})
        c.yi.cast_e()
        with self.assertRaises(ValueError): c.auto("a")
        self.assertEqual(c.targets["a"].hp,1000)
    def test_ready_distinguishes_cadence_from_legal_target(self):
        c=Combat(YiState(100,40),{"a":Target(1000),"b":Target(1000)})
        t=TimedCombat(c,distances={"a":0,"b":176})
        self.assertEqual(t.attackable_targets(),["a"])
        t.cast("W")
        self.assertTrue(t.snapshot()["ready"])
        self.assertEqual(t.attackable_targets(),[])
        t.interrupt_w()
        self.assertEqual(t.attackable_targets(),["a"])
    def test_shield_total_overflow_atomic(self):
        target=Target(100)
        target.timed_shields.append(TimedShield("x",1e308,1000))
        with self.assertRaises(ValueError): target.grant_shield(1e308)
        self.assertEqual(target.shield,0)
    def test_damage_conservation_grid(self):
        rng=random.Random(620)
        for _ in range(300):
            t=Target(rng.uniform(10,1000),armor=rng.uniform(-100,300),mr=rng.uniform(-100,300),
                     shield=rng.uniform(0,200))
            t.timed_shields.append(TimedShield("magic",rng.uniform(0,100),1000,"magic"))
            hp=t.hp; shield=t.shield+t.timed_shields[0].amount
            r=t.receive(Damage(*(rng.uniform(0,500) for _ in range(3))),now=100)
            self.assertAlmostEqual(r["mitigated"],r["absorbed"]+r["actual"]+r["overkill"])
            self.assertAlmostEqual(r["actual"],hp-t.hp)
            self.assertAlmostEqual(r["absorbed"],shield-r["remaining_shield"])
            self.assertAlmostEqual(r["actual"],sum(r["actual_by_type"].values()))
            self.assertGreaterEqual(t.hp,0)
    def test_timing_step_partition(self):
        def run(parts):
            c=Combat(YiState(100,40),{"a":Target(1000)},Policy(attack_speed=1.13))
            t=TimedCombat(c,distances={"a":0}); t.cast("R"); t.advance(6900); t.start("a")
            for p in parts: t.advance(p)
            return t.snapshot()
        self.assertEqual(run([8000]),run([6911,6960,7000,7020,7100,8000]))
