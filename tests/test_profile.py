import unittest
from yilab.combat import Combat,Target,Policy,Modifiers,Damage,Proc
from yilab.mechanics import YiState
from yilab.timing import TimedCombat
from yilab.profile import q_documented,w_scaled_tick,e_passive_ad,r_move_speed_bonus

class ProfileTest(unittest.TestCase):
    def test_q_pve_and_crit(self):
        self.assertAlmostEqual(q_documented(1,100,4,target_kind="monster"),323.75)
        self.assertAlmostEqual(q_documented(1,100,4,critical_marks=(0,)),188)
        with self.assertRaises(ValueError): q_documented(1,100,2,critical_marks=(2,))
    def test_w_curve(self):
        self.assertEqual(w_scaled_tick(1,0,hp=100,max_hp=100),20)
        self.assertEqual(w_scaled_tick(1,0,hp=50,max_hp=100),30)
        self.assertEqual(w_scaled_tick(1,0,hp=0,max_hp=100),40)
    def test_ad_ms(self):
        self.assertEqual(e_passive_ad(100,eligible=True),8)
        self.assertEqual(e_passive_ad(100,eligible=False),0)
        self.assertEqual(r_move_speed_bonus(3),.55)
    def test_timing_rollback_after_prior_events(self):
        c=Combat(YiState(100,40),{"a":Target(1000)},procs=(Proc("bad","on_hit",Damage(1e308)),),outgoing=Modifiers(physical_multiplier=2))
        t=TimedCombat(c,distances={"a":0})
        t.cast("R"); t.advance(6900); t.start("a")
        old=t.snapshot()
        with self.assertRaises(ValueError): t.advance(8000)
        self.assertEqual(t.snapshot(),old)
    def test_timing_history_not_copied(self):
        t=TimedCombat(Combat(YiState(100,40),{"a":Target(1000)}),distances={"a":0})
        t.start("a"); t.advance(300)
        class NoCopy(dict):
            def __deepcopy__(self,memo):
                raise AssertionError("history copied")
        t._c.trace[0]=NoCopy(t._c.trace[0])
        t.advance(1000)
        self.assertEqual(t._c.yi.now,1000)
    def test_shield_in_timing(self):
        t=TimedCombat(Combat(YiState(100,40),{"a":Target(1000)}),distances={"a":0})
        t.grant_timed_shield("a","physical",30,500,"physical")
        t.start("a"); t.advance(300)
        self.assertEqual(t.snapshot()["summary"]["shield_damage"],30)
    def test_invalid_targets(self):
        with self.assertRaises(ValueError): Combat(YiState(100,40),None)
    def test_tiny_attack_speed_atomic(self):
        c=Combat(YiState(100,40),{"a":Target(1000)},Policy(attack_speed=5e-324))
        with self.assertRaises(ValueError): c.auto("a")
        self.assertEqual(c.trace,[])
