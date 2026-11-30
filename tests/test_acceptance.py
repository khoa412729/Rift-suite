import copy
import unittest
from yilab.client_evidence import ROOT,read_json
from yilab.acceptance import matrix_report

class AcceptanceMatrixTest(unittest.TestCase):
    def setUp(self):
        self.m=read_json(ROOT/"quality/acceptance_matrix.json")
        self.p=read_json(ROOT/"quality/client_protocol.json")
        self.plans={"comparisons":[]}
        self.diag={"comparisons":[]}
    def report(self): return matrix_report(self.m,self.p,self.plans,self.diag)
    def test_empty_is_not_verified(self):
        r=self.report()
        self.assertEqual(r["total"],len(self.m["cases"]))
        self.assertEqual(r["not_compared"],r["total"])
        self.assertFalse(r["release_certified"])
    def test_mismatch_dominates(self):
        case=self.m["cases"][0]
        for i,state in enumerate(("within_tolerance","mismatch")):
            self.plans["comparisons"].append({"id":str(i),"measurement":case["measurement"],"metric":case["metric"],"conditions":case["conditions"]})
            self.diag["comparisons"].append({"id":str(i),"status":state})
        self.assertEqual(self.report()["cases"][0]["status"],"mismatch")
    def test_missing_group_refused(self):
        self.m["cases"]=[x for x in self.m["cases"] if x["measurement"]!="B01.stats"]
        with self.assertRaises(ValueError): self.report()
    def test_match_not_certified(self):
        case=self.m["cases"][0]
        self.plans["comparisons"].append({"id":"x","measurement":case["measurement"],"metric":case["metric"],"conditions":case["conditions"]})
        self.diag["comparisons"].append({"id":"x","status":"within_tolerance"})
        r=self.report()
        self.assertEqual(r["diagnostic_match"],1)
        self.assertEqual(r["client_verified"],0)
