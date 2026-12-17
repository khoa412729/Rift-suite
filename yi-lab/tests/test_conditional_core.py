import unittest
from copy import deepcopy
from yilab.build_optimizer import optimize
from yilab.conditional_core import optimize_core, BORK, context
from yilab.scenario import SimulationSession
from yilab.build_optimizer import config
from yilab.historical_r2 import model_inputs

def spec(pool, lane="finished_static"):
    return {"schema":1,"patch":"7.3g","lane":lane,"pool":pool,"budgets":[9500],
            "max_items":2,"level":13,"e_rank":4,"r_rank":3,
            "targets":{"dummy":{"max_hp":10000,"armor":0,"mr":0}},
            "burst_ms":2000,"duration_ms":6000,"incoming":{"physical":1000,"magic":500,"true":0}}

class ConditionalCoreTests(unittest.TestCase):
    def test_source_parameters_and_branches(self):
        s = spec([BORK,"Wit's End","Terminus","Guinsoo's Rageblade"])
        old = optimize(s)
        report = optimize_core(s)
        self.assertEqual(report, optimize_core(s))
        self.assertEqual(old, optimize(s))
        self.assertEqual(report["conditional_coefficients"][BORK]["values"],[.09,15,100])
        self.assertEqual(report["conditional_coefficients"]["Wit's End"]["value"],40)
        self.assertEqual(report["conditional_coefficients"]["Terminus"]["value"],30)
        self.assertEqual(report["conditional_coefficients"]["Guinsoo's Rageblade"]["value"],30)
        self.assertFalse(report["runtime_activation_allowed"] or report["client_verified"] or report["release_admitted"])
        self.assertEqual(report["static_field_provenance"][BORK]["as"]["value"],30)
        self.assertEqual(report["static_field_provenance"][BORK]["gold"]["kind"],"owner_documentary_7.3h")
        base = {r["id"]:r for r in old["rows"]}
        rows_by_policy = {}
        for policy, branch in report["branches"].items():
            rows = {r["id"]:r for r in branch["rows"]}
            rows_by_policy[policy] = rows
            for item in (BORK,"Wit's End","Terminus","Guinsoo's Rageblade"):
                t = rows[item]["targets"]["dummy"]
                self.assertGreater(t["hp_damage"],base[item]["targets"]["dummy"]["hp_damage"])
                self.assertGreater(t["conditional_proc_damage"]["core_reference:"+item],0)
                self.assertIn("remaining_item_effects",rows[item]["omitted"][item])
                self.assertIsNone(rows[item]["current_legal"])
            self.assertEqual(rows["no_items"],base["no_items"])
        for item in ("Wit's End","Terminus","Guinsoo's Rageblade"):
            self.assertGreater(rows_by_policy["each_hit_post_base"][item]["targets"]["dummy"]["hp_damage"],
                               rows_by_policy["primary_pre_base"][item]["targets"]["dummy"]["hp_damage"])
        print("YI_CONDITIONAL_CORE", {p: {i: round(rows[i]["targets"]["dummy"]["dps"],2)
                         for i in (BORK,"Wit's End","Terminus","Guinsoo's Rageblade")} for p, rows in rows_by_policy.items()})

    def test_owner_static_only(self):
        s = spec(["Long Sword","Dagger","Ruby Crystal","Cloth Armor","Null-Magic Mantle"],"components")
        model, fields, effects, ref = context(s)
        self.assertEqual(sum(v["kind"]=="owner_documentary_7.3h" for row in fields.values() for v in row.values()),10)
        self.assertFalse(effects)
        self.assertEqual(model["items"]["Dagger"]["stats"]["as"],12)
        self.assertEqual(model["items"]["Long Sword"]["stats"]["ad"],12)

    def test_hp_sampling_and_monster_cap(self):
        model = model_inputs()
        for kind, cap in (("champion",False),("monster",True)):
            target={"max_hp":2000,"armor":0,"mr":0,"kind":kind}
            s=spec([BORK])
            packets={}
            for sample in ("pre_base","post_base"):
                cfg=config(s,{"ad":0,"as":0,"hp":0,"armor":0,"mr":0,"ap":0,"mana":0,"haste":0,"lifesteal":0},target,model)
                cfg["procs"]=[{"name":"test","trigger":"on_attack","damage":{},"current_hp_ratio":.09,
                              "minimum":15,"monster_cap":100,"hp_sample":sample}]
                session=SimulationSession(cfg)
                session.apply({"at":0,"action":"attack","args":{"target":"dummy"}})
                session.apply({"at":1000,"action":"advance"})
                trace=session.snapshot()["trace"]
                packet=next(r for r in trace if r.get("source")=="test" and r["kind"]=="damage")
                packets[sample]=packet["physical"]
            self.assertAlmostEqual(packets["pre_base"],100 if cap else 180)
            if cap:
                self.assertEqual(packets["post_base"],100)
            else:
                self.assertLess(packets["post_base"],packets["pre_base"])

    def test_invalid_proc_and_no_implicit_patch(self):
        s=spec([BORK])
        with self.assertRaises(ValueError):
            optimize_core({**s,"patch":"7.3h"})
        cfg=config(s,{"ad":0,"as":0,"hp":0,"armor":0,"mr":0,"ap":0,"mana":0,"haste":0,"lifesteal":0},s["targets"]["dummy"])
        for extras in ({"current_hp_ratio":1.1},{"minimum":15},{"current_hp_ratio":.09,"hp_sample":"unknown"}):
            with self.assertRaises(ValueError):
                SimulationSession({**cfg,"procs":[{"name":"test","trigger":"on_hit","damage":{},**extras}]})
