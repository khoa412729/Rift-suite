import unittest
from tools.check_research_batch import load
from tools.research_lookup import lookup,check_summary
from tools.field_types import validate_field

class ScopeTests(unittest.TestCase):
    def setUp(self):
        self.ledger=load("knowledge/research.json")
        self.records=self.ledger["records"]
    def test_old_patch_not_current(self):
        r=lookup(self.records,"spell:smite","burn.base_damage_range","7.3g","global","standard_balance")
        self.assertEqual(r["state"],"no_exact_scope")
        self.assertIn("7.3f-smite-burn",r["historical_or_other_scope_ids"])
        self.assertIsNone(r["canonical_value"])
    def test_current_exact_still_reference(self):
        r=lookup(self.records,"spell:smite","burn.base_damage_range","7.3f","global","standard_balance")
        self.assertEqual(r["state"],"reference_only")
        self.assertIsNone(r["canonical_value"])
    def test_unknown_not_ranked(self):
        r=lookup(self.records,"spell:flash","cooldown","7.3g","global","ranked")
        self.assertEqual(r["state"],"no_exact_scope")
    def test_aram_isolation(self):
        r=lookup(self.records,"champion:master-yi","balance.damage_taken_multiplier","7.3g","global","ranked")
        self.assertEqual(r["state"],"no_exact_scope")
    def test_ranked_ban_scope(self):
        r=lookup(self.records,"game_rule:ranked-platinum-diamond","draft.bans_per_team","7.3","global","ranked")
        self.assertEqual(r["state"],"reference_only")
    def test_thresholds(self):
        for bad in ([.5,.7],[1.2,0],[.5,.5]):
            with self.assertRaises(ValueError): validate_field(dict(domain="map",field="structure.plate_thresholds",unit="ratio",value=bad))
    def test_summary(self):
        s=load("knowledge/research_summary.json")
        args=(self.ledger,load("patches/reported_changes.json"),load("knowledge/fields.json"))
        self.assertEqual(check_summary(s,*args)["summary"],"PASS")
        s["records"]+=1
        with self.assertRaises(ValueError): check_summary(s,*args)
