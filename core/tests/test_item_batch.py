"""Matched, deterministic operation counts; no provider usage claims."""
import json
import unittest
from unittest.mock import patch
from io import StringIO
from tools.check_research_batch import load
from tools.item_rift_scope import select, select_many, catalog_batch, current_receipt, main


class ItemBatchTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.records = load("knowledge/research.json")["records"]
        cls.receipt = current_receipt(load("knowledge/consumer_demand.json"))

    def test_catalog_matched_workload(self):
        queries = [{"entity": e, "patch": "7.3h"}
                   for e in sorted(self.receipt["catalog_ids"])]
        baseline = [select(self.records, self.receipt, **q) for q in queries]
        batch = select_many(self.records, self.receipt, queries)
        self.assertEqual(batch["results"], baseline)
        m = batch["metrics"]
        self.assertEqual(m["queries"], len(queries))
        self.assertEqual(m["ledger_rows_indexed"], len(self.records))
        self.assertEqual(m["repeated_scan_record_visits"], len(self.records)*len(queries))
        self.assertLess(m["batch_record_visits"], m["repeated_scan_record_visits"])
        print("ITEM_BATCH_MATCHED " + json.dumps(m, sort_keys=True))

    def test_historical_alias_variants_and_duplicate_queries(self):
        queries = [
            {"entity": "item:redemption", "patch": "7.0"},
            {"entity": "item:redemption", "patch": "7.2", "field": "effect.delay"},
            {"entity": "item:guinsoo-s-rageblade", "patch": "7.3", "field": "effect.on_hit_magic_damage"},
            {"entity": "item:redemption", "patch": "7.3g"},
        ]
        queries += [queries[1]]
        self.assertEqual(select_many(self.records, self.receipt, queries)["results"],
                         [select(self.records, self.receipt, **q) for q in queries])

    def test_rejected_scopes(self):
        for q in [
            {"entity": "item:redemption", "patch": "7.2", "mode": "aaa_aram"},
            {"entity": "item:redemption", "patch": "7.2", "map_id": "howling_abyss"},
            {"entity": "item:redemption", "patch": "unknown"},
            {"entity": "item:not-in-catalog", "patch": "7.3h"},
        ]:
            with self.subTest(q=q):
                with self.assertRaises(ValueError):
                    select_many(self.records, self.receipt, [q])

    def test_compact_output_matches_claim_pointers(self):
        batch = catalog_batch(self.records, self.receipt, "7.2", "effect.delay")
        self.assertEqual(len(batch["rows"]), len(self.receipt["catalog_ids"]))
        for row in batch["rows"]:
            exact = select(self.records, self.receipt, row["entity_id"], "7.2", "effect.delay")
            self.assertEqual(row["claim_ids"], [x["record"]["id"] for x in exact["records"]])
            self.assertIsNone(row["canonical_value"])
            self.assertIsNone(row["current_shop_legal"])
        self.assertFalse(batch["runtime_activation_allowed"])

    def test_cli_loads_each_source_once(self):
        with patch("sys.argv", ["item_rift_scope", "--all-catalog", "--patch", "7.3h"]), \
             patch("tools.item_rift_scope.load", wraps=load) as reader, \
             patch("sys.stdout", new_callable=StringIO) as stdout:
            main()
            result = json.loads(stdout.getvalue())
            self.assertEqual(reader.call_count, 2)
            self.assertEqual(result["metrics"]["queries"], len(self.receipt["catalog_ids"]))
