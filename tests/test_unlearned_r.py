import unittest
from yilab.mechanics import YiState
from yilab.combat import Combat,Target,Policy
from yilab.scenario import run_scenario
from yilab.trace_metrics import extract

class UnlearnedRTest(unittest.TestCase):
    def test_rank_zero_allowed(self):
        self.assertEqual(YiState(100,40,r_rank=0).r_rank,0)
        for rank in (-1,4,True,1.5):
            with self.assertRaises(ValueError): YiState(100,40,r_rank=rank)
    def test_no_cast_and_atomic(self):
        c=Combat(YiState(100,40,r_rank=0),{"a":Target(1000)},Policy(documented_yi=True))
        with self.assertRaises(ValueError): c.cast("R")
        self.assertEqual(c.yi.mana,1000)
        self.assertEqual(c.trace,[])
    def test_unlearned_no_refund_or_bonus(self):
        c=Combat(YiState(100,40,r_rank=0),{"a":Target(1000)},Policy(documented_yi=True,extended_yi=True))
        c.cast("Q",marks={"a":4}); c.advance(1000)
        before=dict(c.yi.ready_at); c.takedown()
        self.assertEqual(c.yi.ready_at,before)
        self.assertEqual(c.effective_attack_speed(),1)
        self.assertIsNone(c.summary()["r_move_speed_bonus"])
        self.assertEqual(extract({"trace":c.trace},"q_takedown_refund_ms"),0)
    def test_learned_still_refunds(self):
        c=Combat(YiState(100,40,r_rank=1),{"a":Target(1000)},Policy(documented_yi=True))
        c.cast("Q",marks={"a":4}); c.advance(1000); c.takedown()
        self.assertEqual(c.yi.ready_at["Q"],5800)
    def test_replay_rank_zero(self):
        r=run_scenario({"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked","profile":"extended",
          "yi":{"total_ad":100,"bonus_ad":40,"r_rank":0},"targets":{"a":{"max_hp":1000}},"distances":{"a":0},
          "actions":[{"at":0,"action":"cast","args":{"slot":"Q","marks":{"a":4}}},{"at":1000,"action":"takedown"}]})
        self.assertEqual(extract(r["result"],"q_takedown_refund_ms"),0)
        self.assertFalse(r["client_verified"])
    def test_override_does_not_enable_unlearned(self):
        c=Combat(YiState(100,40,r_rank=0),{"a":Target(1000)},Policy(takedown_remaining_reduction=.5))
        c.cast("E"); before=dict(c.yi.ready_at); c.takedown()
        self.assertEqual(c.yi.ready_at,before)
    def test_learned_ready_slots_not_rewritten(self):
        c=Combat(YiState(100,40),{"a":Target(1000)},Policy(documented_yi=True))
        c.advance(1000); before=dict(c.yi.ready_at); c.takedown()
        self.assertEqual(c.yi.ready_at,before)
        self.assertEqual(extract({"trace":c.trace},"w_takedown_refund_ms"),0)
