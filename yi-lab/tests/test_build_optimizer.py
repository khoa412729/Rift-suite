import json
import unittest
from copy import deepcopy
from pathlib import Path
from yilab.build_optimizer import optimize, load_items, aggregate, PIN

def sample():
    return {"schema":1, "patch":"7.3g", "lane":"components",
            "pool":["Long Sword","Dagger","Ruby Crystal","Cloth Armor"],
            "budgets":[0,400,500,1000], "max_items":2, "level":13,
            "e_rank":4, "r_rank":3, "targets":{"dummy":{"max_hp":10000,"armor":100,"mr":50}},
            "burst_ms":2000, "duration_ms":6000,
            "incoming":{"physical":1000,"magic":0,"true":0}}

class BuildOptimizerTests(unittest.TestCase):
    def test_static_components_and_budget(self):
        spec = sample()
        before = deepcopy(spec)
        report = optimize(spec)
        self.assertEqual(spec, before)
        self.assertEqual(report, optimize(spec))
        self.assertEqual(report["pin"], PIN)
        self.assertFalse(report["client_verified"] or report["release_admitted"])
        self.assertEqual(report["candidate_count"], 10)
        self.assertEqual(report["budgets"]["0"]["eligible"], 1)
        self.assertEqual(report["budgets"]["400"]["eligible"], 2)
        self.assertEqual(report["budgets"]["500"]["eligible"], 5)
        self.assertEqual(report["budgets"]["1000"]["eligible"], 11)
        rows = {r["id"]:r for r in report["rows"]}
        base, sword, ruby, cloth = (rows[i] for i in ("no_items","Long Sword","Ruby Crystal","Cloth Armor"))
        self.assertGreater(sword["targets"]["dummy"]["hp_damage"],base["targets"]["dummy"]["hp_damage"])
        self.assertEqual(ruby["targets"]["dummy"]["hp_damage"],base["targets"]["dummy"]["hp_damage"])
        self.assertGreater(ruby["defense"]["remaining_hp"],base["defense"]["remaining_hp"])
        self.assertLess(cloth["defense"]["incoming_hp_damage"],base["defense"]["incoming_hp_damage"])
        self.assertIsNone(base["targets"]["dummy"]["incremental_damage_per_gold"])
        self.assertTrue(all(r["current_legal"] is None for r in rows.values()))
        for r in rows.values():
            v = r["targets"]["dummy"]
            self.assertLessEqual(v["burst_hp_damage"],v["hp_damage"])
            self.assertAlmostEqual(v["dps"], v["hp_damage"]/6)
            self.assertEqual(len(v["result_sha256"]),64)

    def test_finished_projection_and_conflict(self):
        s = sample()
        s.update(lane="finished_static",pool=["Black Cleaver","Terminus","Blade of the Ruined King"],budgets=[6500])
        r = optimize(s)
        self.assertEqual(r["excluded"]["historical_conflict"],1)
        self.assertEqual(r["candidate_count"],5)
        for row in r["rows"]:
            self.assertTrue(all("item_effect" in row["omitted"][i] for i in row["items"]))
        self.assertEqual(aggregate(["Blade of the Ruined King"],load_items())[1]["as"],30)
        self.assertNotIn("Black Cleaver + Terminus", [z["id"] for z in r["rows"]])

    def test_reject_unsupported_inputs(self):
        for change in ({"patch":"7.3h"},{"pool":["Infinity Edge"]},{"pool":["Dagger","Dagger"]},
                       {"level":True},{"r_rank":4},{"duration_ms":7001},{"budgets":[-1]}):
            with self.subTest(change=change), self.assertRaises(ValueError):
                optimize({**sample(),**change})

    def test_lethal_and_burst_boundary(self):
        s = sample()
        s.update(pool=["Long Sword"],budgets=[500],targets={"dummy":{"max_hp":1,"armor":0,"mr":0}},burst_ms=100)
        r = optimize(s)
        for row in r["rows"]:
            t = row["targets"]["dummy"]
            self.assertTrue(t["target_defeated"])
            self.assertEqual(t["burst_hp_damage"],0)
            self.assertEqual(t["hp_damage"],1)

    def test_example(self):
        path = Path(__file__).resolve().parents[1]/"examples/build_optimizer.json"
        r = optimize(json.loads(path.read_text()))
        self.assertGreater(r["candidate_count"], 10)
        print("YI_BUILD_OPTIMIZER_V01 " + json.dumps({
            "status":r["status"],"candidate_count":r["candidate_count"],"excluded":r["excluded"],
            "top":{b:{t:{metric:ids[:3] for metric,ids in ranks.items()}
                      for t,ranks in z["rankings"].items()} for b,z in r["budgets"].items()},
            "client_verified":False},sort_keys=True))
