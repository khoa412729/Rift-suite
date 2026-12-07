import hashlib
import unittest
from tools.build_reference import build
from tools.reference_reader import open_reference,query

class ConsumerTests(unittest.TestCase):
    def setUp(self):
        self.raw=build()
        self.sha=hashlib.sha256(self.raw).hexdigest()
        self.ledger,self.contract=open_reference(self.raw,self.sha)
    def test_pins(self):
        self.assertEqual(self.contract["baseline"]["patch"],"7.3g")
        self.assertEqual(len(self.contract["baseline"]["files"]),2)
        self.assertEqual(len(self.contract["consumers"]),3)
        self.assertTrue(all(c["runtime_test"]=="NOT_RUN" for c in self.contract["consumers"]))
    def test_exact_reference(self):
        r=query(self.ledger,"ability:viktor-q","damage.initial_ap_ratio","7.3f","global","standard_balance")
        self.assertEqual(r["records"][0]["value"],.4)
        self.assertFalse(r["runtime_activation_allowed"])
        self.assertIsNone(r["canonical_value"])
    def test_wrong_patch(self):
        r=query(self.ledger,"ability:viktor-q","damage.initial_ap_ratio","7.3g","global","standard_balance")
        self.assertEqual(r["status"],"no_exact_scope")
        self.assertTrue(r["other_scope_ids"])
    def test_aram_no_ranked(self):
        r=query(self.ledger,"champion:master-yi","balance.damage_taken_multiplier","7.3g","global","ranked")
        self.assertEqual(r["records"],[])
    def test_external_pin(self):
        with self.assertRaises(ValueError): open_reference(self.raw,"0"*64)
    def test_tampered_bytes(self):
        with self.assertRaises(ValueError): open_reference(self.raw+b"changed",self.sha)
    def test_formula_representation(self):
        r=query(self.ledger,"item:ludens-echo","effect.first_projectile_damage","7.3f","global","standard_balance")
        self.assertEqual(r["records"][0]["value"]["terms"][0]["coefficient"],.09)
