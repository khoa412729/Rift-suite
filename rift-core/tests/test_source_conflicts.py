import unittest
from tools.check_research_batch import load,check
from tools.check_knowledge import compare
from tools.research_lookup import lookup

class SourceConflictTests(unittest.TestCase):
    def setUp(self):
        self.ledger=load("knowledge/research.json")
        self.rows=self.ledger["records"]
        self.audit=load("knowledge/comparison_audit.json")
        self.report=load("patches/reported_changes.json")
        self.reg={r["id"]:r for r in load("sources/registry.json")["sources"]}
    def test_conflicts_preserved(self):
        ids={r["id"]:r for r in self.rows}
        for c in self.audit["observations"]:
            if c["kind"]=="same_scope_conflict":
                g=compare([ids[i] for i in c["claim_ids"]])
                self.assertEqual(g[0]["state"],"disputed")
                self.assertIsNone(g[0]["canonical_value"])
    def test_bad_conflict_label(self):
        c=next(c for c in self.audit["observations"] if c["kind"]=="same_scope_conflict")
        c["kind"]="mirror"
        with self.assertRaises(ValueError): check(self.report,self.audit,self.ledger,self.reg)
    def test_no_ranked_promotion(self):
        g=lookup(self.rows,"item:blade-of-the-ruined-king","effect.target_current_health_ratio_melee","7.3g","global","ranked")
        self.assertEqual(g["state"],"no_exact_scope")
        self.assertIsNone(g["canonical_value"])
    def test_review_queue(self):
        q=load("evidence/verification_queue.json")
        ids={x["id"] for x in self.audit["observations"]}
        self.assertEqual(q["status"],"unexecuted_protocols")
        self.assertTrue(all(set(c["comparisons"])<=ids for c in q["cases"]))
