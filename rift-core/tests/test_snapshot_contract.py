import unittest
from tools.check_research_batch import load
from tools.check_snapshot_contract import check
class SnapshotContractTests(unittest.TestCase):
    def setUp(self):
        self.c=load("integration/snapshot_contract.json")
        self.m=load("baseline/r2_manifest.json")
        self.consumer=load("integration/consumer_contract.json")
    def verify(self):
        return check(self.c,self.m,self.consumer)
    def test_valid(self):
        self.assertEqual(self.verify()["release"],"BLOCKED")
    def test_pin(self):
        self.c["baseline"]["files"][0]["sha256"]="0"*64
        with self.assertRaises(ValueError): self.verify()
    def test_transfer(self):
        self.c["authority"]["transfer"]="COMPLETED"
        with self.assertRaises(ValueError): self.verify()
    def test_auto_upgrade(self):
        self.c["rules"]["automatic_pin_upgrade"]=True
        with self.assertRaises(ValueError): self.verify()
    def test_runtime_activation(self):
        self.c["consumer_policies"][0]["runtime_activation"]=True
        with self.assertRaises(ValueError): self.verify()
    def test_parity_evidence(self):
        self.c["lab_pilot"]["outputs"][0]["sha256"]="0"*64
        with self.assertRaises(ValueError): self.verify()
    def test_release(self):
        self.c["cutover_gates"]["official_release"]="PASS"
        with self.assertRaises(ValueError): self.verify()
