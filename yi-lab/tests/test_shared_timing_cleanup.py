"""Shared combat/timing rules preserve model state, validation and trace contracts."""
import unittest

from yilab.combat import BUFF_KINDS, Combat, Damage, Policy, Target
from yilab.mechanics import YiState
from yilab.timing import TimedCombat, _consume_tick, _validate_schedule


class SharedTimingCleanupTests(unittest.TestCase):
    def test_schedule_bounds_and_payload(self):
        for interval,ticks in ((1,1),(1,1000)):
            _validate_schedule(interval,ticks,"schedule")
        for interval,ticks in ((True,1),(0,1),(1,False),(1,0),(1,1001),(1,1.0)):
            with self.assertRaisesRegex(ValueError,"^schedule$"):
                _validate_schedule(interval,ticks,"schedule")
        schedules={"dot":(100,100,2,"a",Damage(magic=10))}
        _consume_tick(schedules,"dot",*schedules["dot"])
        self.assertEqual(schedules["dot"],(200,100,1,"a",Damage(magic=10)))
        _consume_tick(schedules,"dot",*schedules["dot"])
        self.assertEqual(schedules,{})

    def test_recipient_and_zone_kinds(self):
        c=Combat(YiState(100,40),{"a":Target(1000)},
                 Policy(documented_yi=True,extended_yi=True),self_target=Target(1000))
        self.assertIs(c._recipient(None),c.self_target)
        self.assertIs(c._recipient("a"),c.targets["a"])
        t=TimedCombat(c,distances={"a":0})
        for kind in BUFF_KINDS:
            t.grant_zone(kind,kind,0.1,100,10,0)
        self.assertEqual(set(t.snapshot()["zones"]),set(BUFF_KINDS))

    def test_defeated_dot_cancellation_once(self):
        c=Combat(YiState(100,40),{"a":Target(1000)},
                 Policy(documented_yi=True,extended_yi=True),self_target=Target(100))
        t=TimedCombat(c,distances={"a":0})
        t.periodic_damage("self",None,Damage(true=100),100,2)
        t.periodic_damage("enemy","a",Damage(true=1),200,2)
        t.advance(100)
        result=t.snapshot()
        self.assertEqual(result["periodic_damage"],{})
        cancels=[x["name"] for x in result["trace"] if x["kind"]=="periodic_damage_cancel"]
        self.assertEqual(sorted(cancels),["enemy","self"])


if __name__ == "__main__":
    unittest.main()
