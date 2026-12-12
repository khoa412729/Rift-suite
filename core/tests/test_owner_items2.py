"""Owner documentary navigation stays separate from strict historical claims."""
import unittest
from copy import deepcopy
from tools.check_research_batch import load
from tools.item_rift_scope import current_receipt, owner_items2_documentary, select

class OwnerItems2Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.intake = load("evidence/owner_client_tooltip_intake_2026-12-11_items2.json")
        cls.records = load("knowledge/research.json")["records"]
        cls.receipt = current_receipt(load("knowledge/consumer_demand.json"))

    def test_all_items_and_fields(self):
        r = owner_items2_documentary(self.intake, self.records, self.receipt)
        self.assertEqual(len(r["rows"]), 69)
        self.assertEqual(sum(len(x["fields"]) for x in r["rows"]), 237)
        self.assertEqual(sum(x["historical_strict_catalog_member"] for x in r["rows"]), 68)
        self.assertIsNone(r["observed_patch"])
        self.assertIsNone(r["observed_mode"])
        self.assertFalse(r["canonical_admission"])
        self.assertFalse(r["gameplay_verified"])
        self.assertFalse(r["runtime_activation_allowed"])
        self.assertEqual(len(r["tear_lineage"]), 4)
        self.assertEqual({x["automatic_at_charge"] for x in r["tear_lineage"]}, {700})
        self.assertTrue(all(x["canonical_value"] is None and x["current_shop_legal"] is None for x in r["rows"]))

    def test_history_not_overwritten(self):
        old = select(self.records, self.receipt, "item:seeker-s-armguard", "7.2", "effect.cooldown")
        self.assertEqual(old["records"][0]["record"]["value"], 120)
        r = owner_items2_documentary(self.intake, self.records, self.receipt, "item:seeker-s-armguard", "effect.cooldown")
        v = r["rows"][0]["fields"]["effect.cooldown"]
        self.assertEqual(v["value"], 150)
        self.assertEqual(v["comparison"]["documentary_resolution"]["status"],
                         "historical_difference_preserved_owner_visible_preference_conditional")
        self.assertEqual(select(self.records, self.receipt, "item:seeker-s-armguard", "7.2", "effect.cooldown"), old)

    def test_new_identity_does_not_expand_catalog(self):
        r = owner_items2_documentary(self.intake, self.records, self.receipt, "item:mejai-s-soulstealer")
        self.assertEqual(len(r["rows"]), 1)
        self.assertFalse(r["rows"][0]["historical_strict_catalog_member"])
        with self.assertRaises(ValueError):
            select(self.records, self.receipt, "item:mejai-s-soulstealer", "7.3h")

    def test_ring_and_invalid_locator(self):
        r = owner_items2_documentary(self.intake, self.records, self.receipt)
        components = [x for row in r["rows"] for x in row.get("recipe", {}).get("component_identity_candidates", [])]
        self.assertEqual(len(components), 97)
        self.assertTrue(all(x["entity_id_candidate"] for x in components))
        self.assertEqual(sum(x["entity_id_candidate"] == "item:ring-of-revelation" for x in components), 6)
        bad = deepcopy(self.intake)
        bad["observations"][0]["source_file_ids"] = ["not-in-intake"]
        with self.assertRaises(ValueError):
            owner_items2_documentary(bad, self.records, self.receipt)

    def test_scope_promotion_rejected(self):
        bad = deepcopy(self.intake)
        bad["patch"] = "7.3h"
        with self.assertRaises(ValueError):
            owner_items2_documentary(bad, self.records, self.receipt)


    def test_each_existing_items2_conditional_rule_source_boundary(self):
        from tools.owner_item_field_qa import items2_boundary_checks
        result = items2_boundary_checks(self.intake)
        self.assertEqual(len(result["entities"]),43)
        self.assertEqual(result["entities"],{r["entity_id"] for r in self.intake["interaction_impact_qa"]["conditional_rules"]})
        self.assertGreater(result["checks"],100)
        self.assertIn(("item:bramble-vest","effect.retaliation_magic_damage.bonus_armor_ratio"),result["routes"])
        self.assertIn(("item:mercury-s-treads","stats.tenacity_fraction"),result["routes"])
        self.assertIn(("item:crimson-lucidity","effect.noxus_move_speed.melee_fraction"),result["routes"])
