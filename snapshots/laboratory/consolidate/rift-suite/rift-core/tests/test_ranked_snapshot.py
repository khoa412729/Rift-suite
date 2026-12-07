import unittest
from tools.check_research_batch import load
from tools.check_knowledge import validate,compare

class RankedSnapshotTests(unittest.TestCase):
    def setUp(self):
        self.registry={s["id"]:s for s in load("sources/registry.json")["sources"]}
        self.rows=[r for r in load("knowledge/research.json")["records"] if r["domain"]=="ranked_stat"]
        self.row=self.rows[0]
    def test_samples(self):
        self.assertEqual(len(self.rows),5)
        for r in self.rows:
            validate(r,self.registry)
            self.assertIsNone(r["value"]["sample_size"])
    def test_rank_isolation(self):
        yi=[r for r in self.rows if r["value"]["champion_id"]=="champion:master-yi"]
        self.assertEqual(len(compare(yi)),3)
    def test_identity(self):
        r=dict(self.row,value=dict(self.row["value"],rank="diamond_plus"))
        with self.assertRaises(ValueError): validate(r,self.registry)
    def test_global_rejected(self):
        with self.assertRaises(ValueError): validate(dict(self.row,region="global"),self.registry)
    def test_invalid_rates(self):
        for v in (50,-.1,True):
            with self.assertRaises(ValueError): validate(dict(self.row,value=dict(self.row["value"],win_rate=v)),self.registry)
    def test_invalid_sample(self):
        with self.assertRaises(ValueError): validate(dict(self.row,value=dict(self.row["value"],sample_size=0)),self.registry)
