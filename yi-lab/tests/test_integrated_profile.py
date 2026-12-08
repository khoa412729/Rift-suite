import unittest
from yilab.combat import Combat,Target,Policy
from yilab.mechanics import YiState
from yilab.timing import TimedCombat

class IntegratedProfileTest(unittest.TestCase):
    def make(self,kind="champion",hp=None):
        return Combat(YiState(100,40),{"a":Target(1000,kind=kind)},Policy(extended_yi=True),self_target=Target(1000,hp=hp))
    def test_q_monster_and_crit(self):
        c=self.make("monster"); c.cast("Q",marks={"a":4},critical_marks={"a":(0,)})
        c.advance(1000)
        self.assertAlmostEqual(c.summary()["damage"],371.75)
        self.assertEqual(c.yi.q_profile_damage,{})
    def test_q_multiple_targets(self):
        c=Combat(YiState(100,40),{"a":Target(1000),"b":Target(1000,kind="minion")},Policy(extended_yi=True))
        c.cast("Q",marks={"a":1,"b":3})
        c.advance(1000)
        self.assertAlmostEqual(c.targets["a"].hp,920)
        self.assertAlmostEqual(c.targets["b"].hp,722.5)
    def test_q_invalid_atomic(self):
        c=self.make()
        with self.assertRaises(ValueError): c.cast("Q",marks={"a":4},critical_marks={"a":(4,)})
        self.assertEqual((c.yi.mana,c.trace,c.yi.q_marks),(1000,[],{}))
    def test_w_recomputes_missing_health(self):
        c=self.make(hp=500); c.cast("W"); c.advance(1000)
        self.assertAlmostEqual(c.self_target.hp,559.4)
        self.assertEqual([r["source"] for r in c.trace if r["kind"]=="heal"],["W_scaled_scenario"]*2)
    def test_r_bonus(self):
        c=self.make(); self.assertIsNone(c.summary()["r_move_speed_bonus"])
        c.cast("R"); self.assertEqual(c.summary()["r_move_speed_bonus"],.35)
        c.advance(7000); self.assertIsNone(c.summary()["r_move_speed_bonus"])
    def test_timed_q(self):
        t=TimedCombat(self.make("monster"),distances={"a":100})
        t.cast("Q",marks={"a":4}); t.advance(1000)
        self.assertAlmostEqual(t.snapshot()["summary"]["damage"],323.75)
    def test_legacy_profile_does_not_accept_q_crit(self):
        c=Combat(YiState(100,40),{"a":Target(1000)})
        with self.assertRaises(ValueError): c.cast("Q",marks={"a":4},critical_marks={"a":(0,)})
        self.assertEqual(c.trace,[])
