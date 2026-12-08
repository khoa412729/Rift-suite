import unittest
from yilab.combat import Combat,Target,Policy
from yilab.mechanics import YiState
from yilab.timing import TimedCombat

class TimingTest(unittest.TestCase):
    def make(self):
        return TimedCombat(Combat(YiState(100,40),{"a":Target(1000)}),distances={"a":100})
    def test_windup_and_recovery(self):
        t=self.make(); t.start("a"); t.advance(299)
        self.assertEqual(t.snapshot()["summary"]["damage"],0)
        t.advance(300)
        self.assertEqual(t.snapshot()["summary"]["damage"],100)
        with self.assertRaises(ValueError): t.start("a")
        t.advance(1000); t.start("a"); t.advance(1300)
        self.assertEqual(t.snapshot()["summary"]["damage"],200)
    def test_speed_change(self):
        t=self.make(); t.start("a"); t.advance(100); t.speed(2)
        t.advance(199)
        self.assertEqual(t.snapshot()["summary"]["damage"],0)
        t.advance(200)
        self.assertEqual(t.snapshot()["summary"]["damage"],100)
    def test_range(self):
        t=self.make(); t.start("a"); t.distance("a",176); t.advance(300)
        self.assertEqual(t.snapshot()["summary"]["damage"],0)
        self.assertTrue(t.snapshot()["ready"])
        with self.assertRaises(ValueError): t.start("a")
    def test_detached_state(self):
        c=Combat(YiState(100,40),{"a":Target(1000)})
        t=TimedCombat(c,distances={"a":0})
        c.targets["a"].hp=1
        s=t.snapshot(); s["summary"]["targets"]["a"]=2
        self.assertEqual(t.snapshot()["summary"]["targets"]["a"],1000)
    def test_cast_cancel(self):
        t=self.make(); t.start("a"); t.cast("W"); t.advance(300)
        self.assertEqual(t.snapshot()["summary"]["damage"],0)
        self.assertIsNone(t.snapshot()["pending"])
    def test_r_expiry_reschedules(self):
        c=Combat(YiState(100,40),{"a":Target(1000)},Policy(attack_speed=1,attack_speed_ratio=1))
        t=TimedCombat(c,distances={"a":0})
        t.cast("R"); t.advance(6900); t.start("a")
        t.advance(7169)
        self.assertEqual(t.snapshot()["summary"]["damage"],0)
        t.advance(7170)
        self.assertEqual(t.snapshot()["summary"]["damage"],100)
