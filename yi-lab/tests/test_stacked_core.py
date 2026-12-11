import unittest
from yilab.conditional_core import optimize_core, context, fixed_states
from yilab.scenario import SimulationSession
from test_conditional_core import spec

class StackedCoreTests(unittest.TestCase):
    def test_stack_parameters_and_fixed_states(self):
        s=spec(["Guinsoo's Rageblade","Terminus"])
        _,_,coefficients,_=context(s,stacked=True)
        g=coefficients["Guinsoo's Rageblade"]["stack_parameters"]["values"]
        self.assertEqual(g,{"as":.08,"cap":4,"extra_period":3})
        states=fixed_states(coefficients)
        self.assertAlmostEqual(states["dark_cap"]["Terminus"]["penetration"],.3)
        self.assertEqual(states["light_cap_low"]["Terminus"]["resistance"],15)
        self.assertEqual(states["light_cap_high"]["Terminus"]["resistance"],24)

    def test_fixed_terminus_effect_and_legacy(self):
        s=spec(["Terminus"])
        s["targets"]["dummy"].update(armor=100,mr=100)
        old=optimize_core(s)
        report=optimize_core(s,stacked=True)
        self.assertEqual(len(report["branches"]),8)
        self.assertEqual(old,optimize_core(s))
        def row(state):
            return next(r for r in report["branches"]["primary_pre_base__"+state]["rows"] if r["id"]=="Terminus")
        self.assertGreater(row("dark_cap")["targets"]["dummy"]["hp_damage"],row("unstacked")["targets"]["dummy"]["hp_damage"])
        self.assertGreater(row("light_cap_high")["defense"]["remaining_hp"],row("light_cap_low")["defense"]["remaining_hp"])
        self.assertGreater(row("light_cap_low")["defense"]["remaining_hp"],row("unstacked")["defense"]["remaining_hp"])

    def test_generic_ramp_and_rollback(self):
        cfg={"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked","profile":"extended",
             "yi":{"total_ad":100,"bonus_ad":40},"targets":{"a":{"max_hp":10000}},
             "distances":{"a":0},"policy":{"attack_speed":1,"attack_speed_ratio":1},
             "procs":[{"name":"ramp","trigger":"on_hit","damage":{"magic":30},"attack_speed_per_stack":.08,"stack_cap":4}]}
        session=SimulationSession(cfg)
        session.apply({"at":0,"action":"attack","args":{"target":"a"}})
        before=session.snapshot()
        with self.assertRaises(ValueError):
            session.apply({"at":1000,"action":"unknown"})
        self.assertEqual(session.snapshot(),before)
        session.apply({"at":1000,"action":"advance"})
        self.assertAlmostEqual(session.snapshot()["effective_attack_speed"],1.08)
        for at in (1000,2000,3000,4000):
            session.apply({"at":at,"action":"attack","args":{"target":"a"}})
            session.apply({"at":at+1000,"action":"advance"})
        snap=session.snapshot()
        self.assertAlmostEqual(snap["effective_attack_speed"],1.32)
        self.assertEqual([x["stacks"] for x in snap["trace"] if x["kind"]=="proc_as_stack"],[1,2,3,4])


class HistoricalStackIdentityTests(unittest.TestCase):
    def test_reviewed_guinsoo_alias_and_scope_rejection(self):
        from copy import deepcopy
        from yilab.core_reference import query
        from yilab.conditional_core import historical_claim
        e = query("build", items=["Guinsoo's Rageblade"])["result"]["items"][0]
        self.assertEqual(e["entity_id"], "item:guinsoo-s-rageblade")
        cid = "7.3-rageblade-stack-as"
        row = historical_claim(e, cid, "effect.attack_speed_per_stack", "ratio")
        self.assertEqual(row["entity_id"], "item:guinsoos-rageblade")
        self.assertEqual(row["value"], .08)
        with self.assertRaisesRegex(ValueError, "catalog identity mismatch"):
            historical_claim({**e, "entity_id":"item:terminus"}, cid, "effect.attack_speed_per_stack", "ratio")
        for field, value in (("entity_id","item:terminus"), ("patch","7.3h"), ("mode","aaa_aram"), ("unit","damage"), ("source_id","wrpocket")):
            bad = deepcopy(e)
            changed = next(x for x in bad["historical_or_other_scope"]+bad["exact_records"] if x["id"] == cid)
            changed[field] = value
            with self.assertRaisesRegex(ValueError, "scope mismatch"):
                historical_claim(bad, cid, "effect.attack_speed_per_stack", "ratio")
