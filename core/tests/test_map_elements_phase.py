import unittest
from tools.check_research_batch import load

class MapElementsPhaseTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.active = load("management/backlog.json")["active_development"]
        cls.phase = cls.active["map_elements_phase"]
        cls.owner = load("evidence/owner_client_tooltip_intake_2026-12-10.json")
        cls.yi = load("evidence/owner_client_tooltip_intake_2026-12-12_champions.json")["map_elements_review"]

    def test_owner_map_routing(self):
        files = next(f["files"] for f in self.owner["folders"] if f["name"] == "Map Elements")
        rows = self.phase["owner_rows"]
        indices = [n for r in rows for n in r["source_indices"]]
        self.assertEqual(sorted(indices), list(range(len(files))))
        self.assertEqual({r["id"]:r["source_indices"] for r in rows}, {r["id"]:r["source_indices"] for r in self.yi["elements"]})
        for row in rows:
            facts = [files[n]["sample"]["facts"] for n in row["source_indices"]]
            self.assertEqual(row["field_occurrences"], sum(map(len, facts)))
            self.assertEqual(row["local_keys"], len({k for f in facts for k in f}))
            self.assertTrue(row["depth_question"])
            self.assertFalse(row["current_admission"])
        metrics = self.phase["metrics"]
        self.assertEqual((len(rows),len(indices),sum(r["field_occurrences"] for r in rows),sum(r["local_keys"] for r in rows)), (metrics["groups"],metrics["source_files"],metrics["field_occurrences"],metrics["group_local_keys"]))

    def test_historical_scope_and_refs(self):
        records = {r["id"] for r in load("knowledge/research.json")["records"]}
        candidates = self.phase["historical_monster_stat_candidates"] + self.phase["patch_reconciliation"]
        groups = {r["id"] for r in self.phase["owner_rows"]}
        for row in candidates:
            source = row["source"]
            self.assertEqual(source["mode"], "standard_balance")
            self.assertFalse(source["current_admission"])
            self.assertTrue(source["source_locator"].startswith("https://wildrift.leagueoflegends.com/"))
            self.assertTrue(set(row.get("existing_claim_ids", [])) <= records)
            if "group" in row:
                self.assertIn(row["group"], groups)
        self.assertEqual(len({r["identity"] for r in self.phase["historical_monster_stat_candidates"]}), self.phase["metrics"]["historical_monster_stat_classes"])
        self.assertEqual(len({r["source"]["source_locator"] for r in candidates}), self.phase["metrics"]["source_pages"])

    def test_cross_domain_cases(self):
        q = self.active["master_yi_total_documentary_acceptance"]["owner_equipment_consolidation"]
        items = {r["item_id"] for r in q["targeted_cases"] + q["residual_and_cross_review"]["residual_rows"]}
        runes = {r["rune_id"] for r in self.active["master_yi_rune_documentary_review"]["rows"]}
        spells = {r["spell_id"] for r in self.active["master_yi_spell_documentary_review"]["rows"]}
        groups = {r["id"] for r in self.phase["owner_rows"]}
        cases = self.phase["interaction_cases"]
        self.assertEqual(len({r["id"] for r in cases}), self.phase["metrics"]["scenario_count"])
        domains = set()
        for row in cases:
            self.assertTrue(row["map_groups"] and set(row["map_groups"]) <= groups)
            self.assertTrue(set(row["items"]) <= items and set(row["runes"]) <= runes and set(row["spells"]) <= spells)
            domains.add(tuple(bool(row[k]) for k in ("items","runes","spells")))
            self.assertTrue(row["negative_control"] and row["limit"])
            self.assertIsNone(row["actual_result"])
            self.assertFalse(row["current_admission"])
            self.assertEqual(len(set(row["events"])), len(row["events"]))
            self.assertEqual(len({tuple(e) for e in row["precedence"]}), len(row["precedence"]))
            for left,right in row["precedence"]:
                self.assertTrue(0 <= left < right < len(row["events"]))
        self.assertEqual(len(domains),8)
        self.assertEqual(sum(len(r["precedence"]) for r in cases), self.phase["metrics"]["precedence_edges"])
        self.assertFalse(self.phase["runtime_activation_allowed"] or self.phase["release_admitted"])
