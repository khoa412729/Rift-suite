import unittest
from yilab.combat import Combat,Target,Policy,Damage
from yilab.mechanics import YiState,UnsupportedMechanic
from yilab.timing import TimedCombat

class MeditateExtendedTest(unittest.TestCase):
    def make(self,extended=True):
        return Combat(YiState(100,40),{"a":Target(1000)},Policy(extended_yi=extended),self_target=Target(1000))
    def test_pause_full_channel(self):
        c=self.make(); c.cast("E"); c.cast("R"); c.advance(1000); c.cast("W")
        c.advance(5000)
        self.assertEqual((c.yi.e_until,c.yi.r_until),(9000,11000))
        c.advance(9000); self.assertFalse(c.yi.e_active); self.assertTrue(c.yi.r_active)
        c.advance(11000); self.assertFalse(c.yi.r_active)
    def test_pause_interrupt(self):
        c=self.make(); c.cast("E"); c.cast("R"); c.advance(1000); c.cast("W")
        c.advance(1700); c.interrupt_w()
        self.assertEqual((c.yi.e_until,c.yi.r_until),(5700,7700))
        c.advance(5700); self.assertFalse(c.yi.e_active)
    def test_no_legacy_pause(self):
        c=self.make(False); c.cast("E"); c.cast("R"); c.advance(1000); c.cast("W"); c.advance(5000)
        self.assertFalse(c.yi.e_active); self.assertEqual(c.yi.r_until,7000)
    def test_turret_mitigation(self):
        c=self.make(); c.cast("W")
        self.assertAlmostEqual(c.incoming(Damage(100),origin="turret")["actual"],55)
        c.advance(500)
        self.assertAlmostEqual(c.incoming(Damage(100),origin="turret")["actual"],72.5)
        before=c.self_target.hp
        with self.assertRaises(UnsupportedMechanic): c.incoming(Damage(true=100))
        self.assertEqual(c.self_target.hp,before)
    def test_turret_guard_after_interrupt(self):
        c=self.make(); c.cast("W"); c.interrupt_w()
        self.assertAlmostEqual(c.incoming(Damage(100),origin="turret")["actual"],55)
        c.advance(500); self.assertAlmostEqual(c.incoming(Damage(100),origin="turret")["actual"],100)
    def test_w_reset_in_timing(self):
        t=TimedCombat(self.make(),distances={"a":0})
        t.start("a"); t.advance(300); t.cast("W"); t.interrupt_w(); t.start("a"); t.advance(600)
        self.assertEqual(t.snapshot()["summary"]["damage"],200)
    def test_step_equivalence(self):
        def run(parts):
            c=self.make(); c.cast("E"); c.cast("R"); c.advance(1000); c.cast("W")
            for x in parts:c.advance(x)
            return c.yi.e_until,c.yi.r_until,c.trace
        self.assertEqual(run([8000]),run([1200,1500,3000,5000,8000]))
