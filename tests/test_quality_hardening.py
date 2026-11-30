import json
import unittest
from pathlib import Path
from yilab.quality import evaluate

class QualityHardeningTest(unittest.TestCase):
    def setUp(self):
        root=Path(__file__).resolve().parents[1]/"quality"
        self.d,self.e=(json.loads((root/x).read_text()) for x in ("debt.json","evidence.json"))
    def test_blocker_cannot_be_retyped(self):
        for row in self.d["entries"]:
            row.update(type="software",status="resolved",verified_commit="a"*40,verified_run=1)
        with self.assertRaises(ValueError): evaluate(self.d,self.e)
    def test_invalid_commit_reference(self):
        self.d["entries"][0]["verified_commit"]="not-a-sha"
        with self.assertRaises(ValueError): evaluate(self.d,self.e)
    def test_boolean_verified_count_refused(self):
        self.e["client_verified"]=False
        with self.assertRaises(ValueError): evaluate(self.d,self.e)
    def test_wrong_game_refused(self):
        self.e["game"]="League of Legends"
        with self.assertRaises(ValueError): evaluate(self.d,self.e)
    def test_patch_scope_still_blocked(self):
        report=evaluate(self.d,self.e)
        self.assertEqual(report["decision"],"BLOCKED")
        self.assertTrue(set(("B01","B02","B03","B04"))<=set(report["unresolved"]))
