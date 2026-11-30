import unittest
from yilab.mechanics import YiState
from yilab.combat import Combat, Target, Damage, Modifiers, Proc

class DebtRegressionTest(unittest.TestCase):
    def test_refund_trace_actual_amount(self):
        s=YiState(100,40)
        s.cast_q({"a":4}); s.advance(16500); s.landed_auto("a")
        event=[e for e in s.events if e.kind=="q_refund"][-1]
        self.assertEqual(event.payload["amount_ms"],500)
        self.assertEqual(event.payload["ready_at"],16500)

    def test_invalid_callback_atomic(self):
        s=YiState(100,40)
        with self.assertRaises(ValueError): s.landed_auto("a",resolve_hit=3)
        self.assertEqual((s.events,s.passive_stacks),([],0))

    def test_invalid_configuration(self):
        for kwargs in ({"outgoing":{}},{"policy":{}},{"procs":[object()]},{"procs":None}):
            with self.assertRaises(ValueError): Combat(YiState(100,40),{"a":Target(100)},**kwargs)

    def test_invalid_incoming_during_q(self):
        c=Combat(YiState(100,40),{"a":Target(500)},self_target=Target(100))
        c.cast("Q",marks={"a":4})
        before=list(c.trace)
        for kwargs in ({"modifiers":{}},{"origin":None}):
            with self.assertRaises(ValueError): c.incoming(Damage(100),**kwargs)
        self.assertEqual(c.trace,before)
        self.assertEqual(c.self_target.hp,100)

    def test_overflow_rejected_before_state_mutation(self):
        t=Target(100,shield=1e308,heal_multiplier=1e308)
        with self.assertRaises(ValueError): t.receive(Damage(1e308),Modifiers(physical_multiplier=2))
        with self.assertRaises(ValueError): t.heal(1e308)
        with self.assertRaises(ValueError): t.grant_shield(1e308)
        self.assertEqual((t.hp,t.shield),(100,1e308))

    def test_trace_nested_payload_isolation(self):
        c=Combat(YiState(100,40),{"a":Target(500)})
        c.cast("Q",marks={"a":4})
        event=next(e for e in c.yi.events if e.kind=="q_start")
        row=next(e for e in c.trace if e.get("event")=="q_start")
        event.payload["marks"]["a"]=2
        self.assertEqual(row["payload"]["marks"],{"a":4})

    def test_summary_distinguishes_hp_and_shields(self):
        c=Combat(YiState(100,40),{"a":Target(500,shield=30)},self_target=Target(1000))
        c.auto("a"); c.incoming(Damage(physical=100)); c.cast("W"); c.advance(500)
        s=c.summary()
        self.assertEqual((s["damage"],s["shield_damage"],s["incoming_hp_damage"],s["healing"]),(70,30,100,20))

    def test_direct_damage_validation(self):
        t=Target(100)
        for packet,mods in (({},None),(Damage(10),{})):
            with self.assertRaises(ValueError): t.receive(packet,mods)
        self.assertEqual(t.hp,100)
