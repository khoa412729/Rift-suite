import unittest
from tools.check_research_batch import load
from tools.patch_history import check, timeline, check_calendar

class PatchHistoryTests(unittest.TestCase):
    def setUp(self):
        self.calendar=load("patches/publications.json")
        self.history=load("patches/history_audit.json")
        self.ledger=load("knowledge/research.json")
        self.report=load("patches/reported_changes.json")
    def test_full_calendar(self):
        self.assertEqual(check(self.calendar,self.history,self.ledger,self.report)["versions"],10)
    def test_bad_link(self):
        self.calendar["versions"][1]["previous_publication"]="7.3g"
        with self.assertRaises(ValueError): check_calendar(self.calendar,self.ledger)
    def test_deployment_not_assumed(self):
        self.calendar["versions"][1]["deployment_status"]="verified"
        with self.assertRaises(ValueError): check_calendar(self.calendar,self.ledger)
    def test_wrong_date(self):
        self.calendar["versions"][1]["publication_date"]="2026-09-30"
        with self.assertRaises(ValueError): check_calendar(self.calendar,self.ledger)
    def test_samira_history(self):
        result=timeline(self.calendar,self.ledger,self.report,"ability:samira-q","damage.attack_damage_ratio","ratio","standard_balance","global")
        self.assertEqual([r["patch"] for r in result["changes"]],["7.3a","7.3d"])
        self.assertEqual([r["after"] for r in result["changes"]],[1.25,1.15])
        self.assertIsNone(result["current_value"])
    def test_no_scope_leakage(self):
        result=timeline(self.calendar,self.ledger,self.report,"ability:samira-q","damage.attack_damage_ratio","ratio","ranked","global")
        self.assertEqual(result["changes"],[])
    def test_history_drift(self):
        self.history["transition_count"]+=1
        with self.assertRaises(ValueError): check(self.calendar,self.history,self.ledger,self.report)
