import unittest
from tools.check_research_batch import load
from tools.refresh_research import current,FILES,derive

class RefreshResearchTests(unittest.TestCase):
    def test_current_reports(self):
        self.assertEqual(current(),tuple(load(p) for p in FILES))
        self.assertEqual(current(),current())
    def test_repair_drift_without_modifying_ledger(self):
        ledger=load("knowledge/research.json")
        registry={s["id"]:s for s in load("sources/registry.json")["sources"]}
        fields=load("knowledge/fields.json")
        report=load("patches/reported_changes.json")
        summary,audit,presence=[load(p) for p in FILES]
        summary["records"]=0
        audit["records"]=0
        presence["domains"]={}
        expected=current()
        actual=derive(ledger,fields,report,summary,audit,presence,registry)
        self.assertEqual(expected,actual)
        self.assertEqual(summary["records"],0)
        self.assertEqual(len(ledger["records"]),expected[0]["records"])
