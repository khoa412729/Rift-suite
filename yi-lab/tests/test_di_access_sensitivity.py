"""DI-03 research-only sensitivity of modeled Q cycling to target access.
Uses the existing isolated scenario API; not a client observation or rank model.
Predeclared: move out of range before impact denies both hit and hit refund;
scheduled impact precedes a same-timestamp explicit distance command.
"""
import json
import unittest

from yilab.scenario import run_scenario
from yilab.trace_metrics import extract


def scenario(move_at):
    actions = [
        {"at": 0, "action": "cast", "args": {"slot": "Q", "marks": {"a": 4}}},
        {"at": 1000, "action": "attack", "args": {"target": "a"}},
    ]
    if move_at is not None:
        actions.append({"at": move_at, "action": "distance", "args": {"target": "a", "value": 176}})
    actions.append({"at": 1500, "action": "advance"})
    return {
        "schema": 1, "game": "Wild Rift", "patch": "7.3g",
        "mode": "ranked", "profile": "extended",
        "yi": {"total_ad": 100, "bonus_ad": 40},
        "targets": {"a": {"max_hp": 5000}}, "distances": {"a": 0},
        "actions": actions,
    }


class DecisionIntelligenceAccessSensitivityTest(unittest.TestCase):
    def test_matched_access_windows(self):
        rows = []
        for move_at in (None, 1299, 1300, 1301):
            spec = scenario(move_at)
            report = run_scenario(spec)
            self.assertEqual(report, run_scenario(spec))
            self.assertFalse(report["client_verified"])
            result = report["result"]
            hits = [x for x in result["trace"] if x.get("source_kind") == "primary_auto" and x["kind"] == "damage"]
            refunds = [x for x in result["trace"] if x.get("event") == "q_refund"]
            landed = move_at != 1299
            self.assertEqual(len(hits), int(landed))
            self.assertEqual(len(refunds), int(landed))
            refund = extract(result, "q_refund_ms") if landed else 0
            if landed:
                self.assertEqual(refund, 1000)
                self.assertEqual(hits[0]["time_ms"], 1300)
            else:
                self.assertTrue(any(x["kind"] == "windup_cancel" and x.get("reason") == "target_unavailable" for x in result["trace"]))
            rows.append({
                "move_out_ms": move_at, "landed_primary_hits": len(hits),
                "q_refund_ms": refund, "q_ready_at_ms": result["cooldowns"]["Q"],
                "modeled_damage": result["summary"]["damage"],
                "input_sha256": report["input_sha256"], "result_sha256": report["result_sha256"],
            })
        baseline, early, exact, late = rows
        self.assertEqual(early["q_ready_at_ms"] - baseline["q_ready_at_ms"], 1000)
        self.assertGreater(baseline["modeled_damage"], early["modeled_damage"])
        for row in (exact, late):
            for key in ("landed_primary_hits", "q_refund_ms", "q_ready_at_ms", "modeled_damage"):
                self.assertEqual(row[key], baseline[key])
        print("DI03_ACCESS_SENSITIVITY " + json.dumps({
            "status": "scenario_model", "client_verified": False,
            "units": {"damage": "modeled HP", "time": "ms"}, "rows": rows,
        }, sort_keys=True))
