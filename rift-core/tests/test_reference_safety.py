import hashlib
import unittest
from tools.check_research_batch import load
from tools.reference_reader import query,open_reference
from tools.build_reference import build
from tools.research_lookup import lookup
from tools.field_presence import check

class ReferenceSafetyTests(unittest.TestCase):
    def setUp(self):
        self.raw=build()
        self.ledger,_=open_reference(self.raw,hashlib.sha256(self.raw).hexdigest())
    def test_explicit_item_dispute(self):
        args=("item:blade-of-the-ruined-king","effect.target_current_health_ratio_melee","7.3g","unspecified","unspecified")
        r=query(self.ledger,*args)
        self.assertEqual(r["status"],"disputed_reference")
        self.assertEqual({x["value"] for x in r["records"]},{.08,.085})
        self.assertIsNone(r["canonical_value"])
        self.assertFalse(r["runtime_activation_allowed"])
        self.assertEqual(lookup(self.ledger["records"],*args)["state"],"disputed_reference")
    def test_same_source_dispute(self):
        r=query(self.ledger,"rune:lethal-tempo","effect.attack_speed_per_stack_ranged","7.3g","unspecified","unspecified")
        self.assertEqual(r["status"],"disputed_reference")
        self.assertEqual(r["groups"][0]["known_upstream_families"],1)
    def test_unknown_upstream_not_counted(self):
        r=query(self.ledger,"ability:master-yi-q","cost.by_rank","unknown","unspecified","unspecified")
        self.assertEqual(r["groups"][0]["known_upstream_families"],0)
    def test_no_fallback(self):
        r=query(self.ledger,"ability:samira-q","damage.attack_damage_ratio","7.3g","global","standard_balance")
        self.assertEqual(r["status"],"no_exact_scope")
        self.assertEqual(r["groups"],[])
        self.assertTrue(r["other_scope_ids"])
    def test_field_presence(self):
        report=load("knowledge/field_presence.json")
        fields=load("knowledge/fields.json")
        result=check(report,self.ledger,fields)
        self.assertLess(result["represented_target_patch"],result["defined"])
        self.assertLessEqual(result["represented_target_patch"],result["represented_any_patch"])
        report["domains"]["item"]["represented_target_patch"]+=1
        with self.assertRaises(ValueError): check(report,self.ledger,fields)
