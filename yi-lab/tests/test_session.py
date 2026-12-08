import copy
import unittest
from yilab.scenario import SimulationSession,run_scenario
from yilab.combat import Combat,Target
from yilab.mechanics import YiState

def config():
    return {"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked","profile":"extended",
            "yi":{"total_ad":100,"bonus_ad":40},"targets":{"a":{"max_hp":1000}},"distances":{"a":0}}

def action(at,op,**args):
    return {"at":at,"action":op,"args":args}

class SessionTest(unittest.TestCase):
    def test_isolation(self):
        cfg=config(); s=SimulationSession(cfg); cfg["targets"]["a"]["max_hp"]=1
        s.apply(action(0,"attack",target="a"))
        result=s.snapshot(); result["summary"]["targets"]["a"]=2
        s.apply(action(300,"advance"))
        self.assertEqual(s.snapshot()["summary"]["targets"]["a"],900)
    def test_invalid_action_rolls_back_scheduled_hit(self):
        s=SimulationSession(config()); s.apply(action(0,"attack",target="a"))
        before=s.snapshot()
        with self.assertRaises(ValueError): s.apply(action(300,"attack",target="unknown"))
        self.assertEqual(s.snapshot(),before)
        s.apply(action(300,"advance"))
        self.assertEqual(s.snapshot()["summary"]["damage"],100)
    def test_unknown_action_rolls_back_time(self):
        s=SimulationSession(config()); before=s.snapshot()
        with self.assertRaises(ValueError): s.apply(action(100,"unknown"))
        self.assertEqual(s.snapshot(),before)
    def test_bad_clock_is_atomic(self):
        s=SimulationSession(config()); s.apply(action(100,"advance"))
        before=s.snapshot()
        with self.assertRaises(ValueError): s.apply(action(99,"advance"))
        self.assertEqual(s.snapshot(),before)
    def test_action_input_detached(self):
        s=SimulationSession(config()); q=action(0,"cast",slot="Q",marks={"a":4})
        s.apply(q); q["args"]["marks"]["a"]=1
        s.apply(action(1000,"advance"))
        self.assertEqual(s.snapshot()["summary"]["damage"],140)
    def test_replay_equals_interactive(self):
        cfg=config(); actions=[action(0,"attack",target="a"),action(300,"advance")]
        s=SimulationSession(cfg)
        for a in actions: s.apply(a)
        self.assertEqual(run_scenario({**cfg,"actions":actions})["result"],s.snapshot())
    def test_postcondition_rolls_back(self):
        class FaultyCombat(Combat):
            def _drain(self,*args,**kwargs):
                super()._drain(*args,**kwargs)
                self.yi.mana=-1
        c=FaultyCombat(YiState(100,40),{"a":Target(1000)})
        with self.assertRaises(ValueError): c.cast("E")
        self.assertEqual(c.yi.mana,1000)
        self.assertEqual(c.trace,[])
    def test_no_public_engine_reference(self):
        s=SimulationSession(config())
        self.assertFalse(hasattr(s,"yi"))
        self.assertFalse(hasattr(s,"targets"))
        with self.assertRaises(AttributeError): s.targets={}
