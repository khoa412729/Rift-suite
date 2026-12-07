import unittest
from tools.check_research_batch import check, load
from tools.check_knowledge import compare, validate
from tools.field_types import validate_field

class ResearchBatchTests(unittest.TestCase):
    def setUp(self):
        self.report=load("patches/reported_changes.json")
        self.audit=load("knowledge/comparison_audit.json")
        self.ledger=load("knowledge/research.json")
        self.registry={s["id"]:s for s in load("sources/registry.json")["sources"]}
    def run_check(self):
        return check(self.report,self.audit,self.ledger,self.registry)
    def test_real_batch(self):
        self.assertGreater(self.run_check()["reported_changes"],0)
    def test_wrong_value(self):
        self.report["changes"][0]["after"]=999
        with self.assertRaises(ValueError): self.run_check()
    def test_wrong_scope(self):
        self.report["changes"][0]["mode"]="aaa_aram"
        with self.assertRaises(ValueError): self.run_check()
    def test_duplicate(self):
        self.report["changes"].append(self.report["changes"][0])
        with self.assertRaises(ValueError): self.run_check()
    def test_mirror(self):
        row=next(x for x in self.ledger["records"] if x["id"]=="mirror-irelia-ad")
        with self.assertRaises(ValueError): validate(dict(row,upstream_identity="wrstats"),self.registry)
    def test_numeric_equality(self):
        a=self.ledger["records"][1]
        self.assertEqual(compare([a,dict(a,id="float",value=float(a["value"]))])[0]["state"],"consistent_unverified")
    def test_rank_series(self):
        r=next(x for x in self.ledger["records"] if x["id"]=="7.3g-irelia-q-cd")
        with self.assertRaises(ValueError): validate_field(dict(r,value=[1,2]))
        with self.assertRaises(ValueError): validate_field(dict(r,value=[1,2,3,-1]))
    def test_scope_isolation(self):
        a=next(x for x in self.ledger["records"] if x["id"]=="7.3g-sylas-aaa-taken")
        b=next(x for x in self.ledger["records"] if x["id"]=="7.3g-sylas-aram-taken")
        self.assertEqual(len(compare([a,b])),2)
