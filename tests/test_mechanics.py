import unittest
from yilab.mechanics import (YiState, UnsupportedMechanic, q_raw, p_raw, e_raw,
                             w_minimum_tick, r_attack_speed_bonus)

class MechanicsTest(unittest.TestCase):
    def test_formula_q(self):
        self.assertAlmostEqual(q_raw(1,100),80)
        self.assertAlmostEqual(q_raw(4,100,4),350)
        self.assertAlmostEqual(q_raw(2,100,2),150)
    def test_formula_p_e_w_r(self):
        self.assertEqual(p_raw(100),50)
        self.assertEqual(e_raw(4,40),55)
        self.assertEqual(w_minimum_tick(4,80),60)
        self.assertEqual(r_attack_speed_bonus(3),.90)
    def test_bad_input(self):
        for marks in (0,5,1.5,True):
            with self.assertRaises(ValueError): q_raw(1,100,marks)
        for ad in (-1,float("nan"),float("inf")):
            with self.assertRaises(ValueError): q_raw(1,ad)
        with self.assertRaises(ValueError): YiState(10,20)
        with self.assertRaises(ValueError): YiState(100,20,q_rank=0)
    def test_q_timeline(self):
        s=YiState(100,30)
        s.cast_q({"b":1,"a":3})
        self.assertTrue(s.untargetable)
        s.advance(999)
        self.assertTrue(s.untargetable)
        s.advance(1000)
        self.assertFalse(s.untargetable)
        hits=[e for e in s.events if e.kind=="q_raw_damage"]
        self.assertEqual([(e.payload["target"],e.payload["physical"]) for e in hits],[("a",120),("b",80)])
        self.assertEqual(s.mana,945)
    def test_q_invalid_allocation_atomic(self):
        s=YiState(100,30)
        for marks in ({"a":3},{"a":5},{"a":True},{}):
            with self.assertRaises(ValueError): s.cast_q(marks)
        self.assertEqual(s.mana,1000)
        self.assertEqual(s.events,[])
    def test_cooldown_and_mana(self):
        s=YiState(100,30,mana=55)
        s.cast_q({"a":4})
        s.advance(1000)
        with self.assertRaises(ValueError): s.cast_q({"a":4})
        s.advance(17000)
        with self.assertRaises(ValueError): s.cast_q({"a":4})
    def test_passive_double_and_e(self):
        s=YiState(100,40,e_rank=4)
        s.cast_e()
        for t in (0,500,1000,1500):
            s.advance(t); s.landed_auto("a")
        hits=[e.payload for e in s.events if e.kind=="auto_hit"]
        self.assertEqual(len(hits),5)
        self.assertEqual(hits[-1]["physical"],50)
        self.assertEqual(hits[-1]["true"],55)
        self.assertEqual(s.passive_stacks,1)
        s.advance(5000); s.landed_auto("a")
        self.assertEqual(s.events[-1].payload["true"],0)
    def test_passive_expiration(self):
        s=YiState(100,30)
        s.landed_auto("a")
        s.advance(3999); self.assertEqual(s.passive_stacks,1)
        s.advance(4000); self.assertEqual(s.passive_stacks,0)
    def test_q_refunds(self):
        s=YiState(100,30)
        s.cast_q({"a":4}); s.advance(1000)
        for _ in range(4): s.landed_auto("a")
        self.assertEqual(s.ready_at["Q"],12000)
        for _ in range(20): s.landed_auto("a")
        self.assertEqual(s.ready_at["Q"],1000)
    def test_w_full_channel(self):
        s=YiState(100,30,ap=80,w_rank=4)
        s.cast_w(); s.advance(4000)
        ticks=[e for e in s.events if e.kind=="w_minimum_heal_tick"]
        self.assertEqual([e.time_ms for e in ticks],list(range(500,4001,500)))
        self.assertTrue(all(e.payload["amount"]==60 for e in ticks))
        self.assertFalse(s.channeling)
    def test_w_interruption(self):
        s=YiState(100,30)
        s.cast_w(); s.advance(700)
        self.assertTrue(s.interrupt_w())
        self.assertFalse(s.interrupt_w())
        s.advance(5000)
        self.assertEqual(sum(e.kind=="w_minimum_heal_tick" for e in s.events),1)
    def test_w_reduction_boundaries(self):
        s=YiState(100,30); s.cast_w()
        self.assertEqual(s.w_reduction(damage_kind="physical",origin="champion"),.90)
        with self.assertRaises(UnsupportedMechanic): s.w_reduction(damage_kind="true",origin="champion")
        with self.assertRaises(UnsupportedMechanic): s.w_reduction(damage_kind="physical",origin="turret")
        s.advance(500)
        with self.assertRaises(UnsupportedMechanic): s.w_reduction(damage_kind="physical",origin="champion")
    def test_r_extend_and_cc(self):
        s=YiState(100,30); s.cast_r()
        s.crowd_control("slow"); self.assertEqual(s.events[-1].payload["outcome"],"immune")
        s.crowd_control("hard"); self.assertEqual(s.events[-1].payload["outcome"],"not_immune")
        s.advance(6000); s.takedown(); self.assertEqual(s.r_until,14000)
        s.advance(14000); self.assertFalse(s.r_active)
        s.takedown(); self.assertEqual(s.r_until,0)
    def test_lockout_and_time(self):
        s=YiState(100,30); s.cast_q({"a":4})
        with self.assertRaises(UnsupportedMechanic): s.landed_auto("a")
        with self.assertRaises(UnsupportedMechanic): s.cast_w()
        with self.assertRaises(UnsupportedMechanic): s.crowd_control("hard")
        s.advance(1)
        with self.assertRaises(ValueError): s.advance(0)
    def test_deterministic_order_and_large_step(self):
        def run(times):
            s=YiState(100,30); s.cast_r(); s.cast_e(); s.cast_w()
            for t in times: s.advance(t)
            return s.events
        self.assertEqual(run([9000]),run([500,1500,4000,5000,7000,9000]))
