import unittest
import json
from pathlib import Path
from yilab.combat import Combat,Target,Damage,Modifiers,Policy,Proc
from yilab.mechanics import YiState
from yilab.quality import evaluate

class RemediationTest(unittest.TestCase):
    def test_rollback_after_primary_and_proc_failure(self):
        c=Combat(YiState(100,40),{"a":Target(500)},procs=(Proc("overflow","on_hit",Damage(1e308)),),outgoing=Modifiers(physical_multiplier=2))
        t=c.targets["a"]
        with self.assertRaises(ValueError): c.auto("a")
        self.assertEqual((t.hp,c.yi.passive_stacks,c.next_attack,c.trace,c.yi.events),(500,0,0,[],[]))
        self.assertEqual(c._proc_ready,{})
        self.assertIs(c.targets["a"],t)
    def test_rollback_scheduled_q_failure(self):
        c=Combat(YiState(1e308,40),{"a":Target(500)},outgoing=Modifiers(physical_multiplier=2))
        c.cast("Q",marks={"a":4})
        before=list(c.trace)
        with self.assertRaises(ValueError): c.advance(1000)
        self.assertEqual(c.yi.now,0)
        self.assertEqual(c.yi.q_marks,{"a":4})
        self.assertEqual(c.trace,before)
    def test_documented_e_reset(self):
        c=Combat(YiState(100,40),{"a":Target(1000)},Policy(documented_yi=True))
        c.auto("a"); c.cast("E"); c.auto("a")
        self.assertEqual(c.summary()["damage"],240)
    def test_documented_takedown_split(self):
        c=Combat(YiState(100,40),{"a":Target(1000)},Policy(documented_yi=True))
        c.cast("E"); c.cast("W"); c.interrupt_w(); c.cast("Q",marks={"a":4})
        c.advance(1000); c.takedown()
        self.assertEqual([c.yi.ready_at[x] for x in "QWE"],[5800,3400,5800])
    def test_documented_w_guard_and_late(self):
        c=Combat(YiState(100,40),{"a":Target(1000)},Policy(documented_yi=True),self_target=Target(1000))
        c.cast("W"); c.interrupt_w()
        self.assertAlmostEqual(c.incoming(Damage(100))["actual"],10)
        c.advance(500); self.assertEqual(c.incoming(Damage(100))["actual"],100)
        d=Combat(YiState(100,40,w_rank=4),{"a":Target(1000)},Policy(documented_yi=True),self_target=Target(1000))
        d.cast("W"); d.advance(500)
        self.assertAlmostEqual(d.incoming(Damage(100))["actual"],30)
    def test_gate_refuses_fake_closure(self):
        root=Path(__file__).resolve().parents[1]/"quality"
        d,e=(json.loads((root/x).read_text()) for x in ("debt.json","evidence.json"))
        self.assertEqual(evaluate(d,e)["decision"],"BLOCKED")
        e["client_verified"]=1
        with self.assertRaises(ValueError): evaluate(d,e)
        e["client_verified"]=0
        d["entries"][-1]["status"]="resolved"
        with self.assertRaises(ValueError): evaluate(d,e)
