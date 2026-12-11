import unittest
from pathlib import Path
from unittest.mock import patch
from yilab.historical_r2 import (ROOT, PATCH, PACK, KNOWLEDGE, PIN, KNOWLEDGE_PIN,
    load_catalog, load_inventory, load_stats, load_items, model_inputs, verify_sources, read_pinned)

class HistoricalR2MigrationTests(unittest.TestCase):
    def test_no_persisted_duplicate(self):
        for name in ("catalog.json", "champion_metadata.json", "yi_stats.json"):
            self.assertFalse((ROOT / "yi-lab/data" / name).exists(), name)
        self.assertFalse(list((ROOT / "yi-lab").rglob("*.html")))

    def test_projections_and_pins(self):
        pack, knowledge = verify_sources()
        catalog, metadata = load_inventory()
        self.assertEqual((len(catalog["champions"]), len(catalog["items"]), len(catalog["runes"])), (144,175,52))
        self.assertEqual(len(metadata["slots"]),720)
        self.assertEqual(sum(r["metadata_status"] == "missing" for r in metadata["slots"]),5)
        self.assertEqual(catalog["sources"][0]["blob"],PIN)
        self.assertEqual(metadata["source"]["blob"],KNOWLEDGE_PIN)
        self.assertEqual(catalog["yi"], next(c for c in knowledge["champions"] if c["name"] == "Master Yi"))
        self.assertEqual(load_stats()["stats"],pack["stats"]["Master Yi"])
        self.assertEqual(load_stats()["growth"],pack["growth"])
        self.assertEqual(load_items(),pack["items"])
        self.assertEqual(model_inputs()["attack_speed"],catalog["yi"]["attackSpeed"])
        self.assertEqual(PATCH,"7.3g")

    def test_detachment_and_fail_closed(self):
        first = load_catalog()
        first["yi"]["attackSpeed"]["base"] = 999
        self.assertNotEqual(load_catalog()["yi"]["attackSpeed"]["base"],999)
        with self.assertRaisesRegex(ValueError,"pin mismatch"):
            read_pinned(PACK, "0"*40, "targetPatch")
        with patch.object(Path, "read_bytes", side_effect=FileNotFoundError("missing R2")):
            with self.assertRaises(FileNotFoundError):
                load_stats()
