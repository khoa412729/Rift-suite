"""DI pilot: matched research-only choices under supplied target windows.

The scenario API is the model, not a game oracle. This test never predicts an
enemy ability state or a champion rank. Compare candidate actions directly,
with no scalar utility, and retain counterexamples to unconditional switching.
"""
import json
import unittest

from yilab.scenario import run_scenario
from yilab.trace_metrics import extract


def action(at, op, **args):
    return {"at": at, "action": op, "args": args}


def scenario(case, choice):
    # All options share identical prior Q damage on a separate dummy.
    spec = {
        "schema": 1, "game": "Wild Rift", "patch": "7.3g",
        "mode": "ranked", "profile": "extended",
        "yi": {"total_ad": 100, "bonus_ad": 40},
        "targets": {k: {"max_hp": 5000} for k in ("a", "b", "q_dummy")},
        "distances": {"a": 100, "b": 176 if case == "alternate_out_of_range" else 100, "q_dummy": 0},
        "self_target": {"max_hp": 1000, "hp": 500, "mr": 100},
        "actions": [action(0, "cast", slot="Q", marks={"q_dummy": 4})],
    }
    a = spec["actions"]
    if case in ("guard_active", "guard_expiry", "both_guarded", "alternate_out_of_range"):
        a.append(action(1000, "attack_guard", target="a", kind="dodge",
                        duration=300 if case == "guard_expiry" else 500))
    if case == "both_guarded":
        a.append(action(1000, "attack_guard", target="b", kind="block", duration=500))
    if case == "retaliation":
        a.append(action(1000, "retaliation", target="a", packet={"magic": 100}, duration=500))
    if choice != "wait":
        a.append(action(1000, "attack", target=choice))
    a.append(action(1500, "advance"))
    return spec


class DecisionIntelligenceTargetChoiceTest(unittest.TestCase):
    def test_matched_choices(self):
        # Outcome tuple: incremental modeled HP damage, Q refund ms,
        # incoming modeled HP damage. No weights, no actual match prediction.
        hit = (100, 1000, 0)
        deny = (0, 0, 0)
        reflect = (100, 1000, 50)
        expected = {
            "guard_active": {"a": deny, "b": hit, "wait": deny},
            "guard_expiry": {"a": hit, "b": hit, "wait": deny},
            "no_guard": {"a": hit, "b": hit, "wait": deny},
            "retaliation": {"a": reflect, "b": hit, "wait": deny},
            "both_guarded": {"a": deny, "b": deny, "wait": deny},
            "alternate_out_of_range": {"a": deny, "b": None, "wait": deny},
        }
        rows = []
        for case, choices in expected.items():
            for choice, wanted in choices.items():
                with self.subTest(case=case, choice=choice):
                    spec = scenario(case, choice)
                    if wanted is None:
                        with self.assertRaisesRegex(ValueError, "out of range"):
                            run_scenario(spec)
                        rows.append({"case": case, "choice": choice, "status": "invalid_action"})
                        continue
                    report = run_scenario(spec)
                    self.assertEqual(report, run_scenario(spec))
                    self.assertFalse(report["client_verified"])
                    result = report["result"]
                    hits = [x for x in result["trace"] if x["kind"] == "damage"
                            and x.get("source_kind") == "primary_auto"]
                    refunds = [x for x in result["trace"] if x.get("event") == "q_refund"]
                    refund = extract(result, "q_refund_ms") if refunds else 0
                    incremental = result["summary"]["damage"] - 140
                    incoming = result["summary"]["incoming_hp_damage"]
                    self.assertEqual((incremental, refund, incoming), wanted)
                    self.assertEqual(len(hits), int(wanted[0] > 0))
                    self.assertEqual(result["cooldowns"]["Q"], 17000-refund)
                    if hits:
                        self.assertEqual(hits[0]["target"], choice)
                        self.assertEqual(hits[0]["time_ms"], 1300)
                    rows.append({"case": case, "choice": choice, "status": "scenario_model",
                                 "incremental_damage": incremental, "q_refund_ms": refund,
                                 "incoming_hp_damage": incoming,
                                 "q_ready_at_ms": result["cooldowns"]["Q"],
                                 "input_sha256": report["input_sha256"],
                                 "result_sha256": report["result_sha256"]})
        self.assertEqual(len(rows), 18)
        print("DI_YI_CHOICES " + json.dumps({"client_verified": False, "rows": rows}, sort_keys=True))
