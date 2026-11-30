import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from yilab.client_evidence import ROOT,read_json
from yilab.client_review import digest
from yilab.calibration import compare
from yilab.scenario import run_scenario

class CalibrationTest(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory(); self.addCleanup(tmp.cleanup)
        self.root=Path(tmp.name)
        self.protocol=read_json(ROOT/"quality/client_protocol.json")
        scope={"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked"}
        self.bundle={**scope,"observations":[]}
        self.reviews={**scope,"reviews":[]}
        self.plans={**scope,"comparisons":[]}
        self.scenario=read_json(ROOT/"examples/core_combo.json")
    def prepare(self,values,measurement="B03.w_heal",unit="hp",metric="healing",conditions=None,tolerance=1):
        conditions={"rank":1} if conditions is None else conditions
        for i,value in enumerate(values,1):
            data=f"synthetic calibration fixture {i}".encode()
            name=f"fixture{i}.txt"; (self.root/name).write_bytes(data)
            row={"id":str(i),"measurement":measurement,"unit":unit,"origin":"client_recording",
                 "setup":"synthetic fixture","client_build":"test-only","recorded_at":"2026-11-30",
                 "collector":"fixture-a","conditions":conditions,"value":value,"repetition":i,
                 "attachment":name,"sha256":hashlib.sha256(data).hexdigest()}
            self.bundle["observations"].append(row)
            self.reviews["reviews"].append({"observation_id":str(i),"observation_digest":digest(row),
                 "reviewer":"fixture-b","decision":"accepted","notes":"test fixture","reviewed_at":"2026-11-30",
                 "recording_examined":True,"conditions_confirmed":True,"measurement_reproduced":True})
        output=run_scenario(self.scenario)
        self.plans["comparisons"]=[{"id":"example","observations":[str(i) for i in range(1,len(values)+1)],
            "measurement":measurement,"conditions":conditions,"client_build":"test-only",
            "engine_commit":"a"*40,"metric":metric,"absolute_tolerance":tolerance,"tolerance_reason":"fixture only",
            "scenario":self.scenario,"input_sha256":output["input_sha256"],"result_sha256":output["result_sha256"]}]
    def report(self):
        return compare(self.bundle,self.protocol,self.reviews,self.root,self.plans)
    def test_empty(self):
        self.assertEqual(self.report()["comparisons"],[])
    def test_matching_is_not_certified(self):
        self.prepare([30,30.5,29])
        r=self.report()
        self.assertEqual(r["comparisons"][0]["status"],"within_tolerance")
        self.assertEqual(r["client_verified"],0)
        self.assertFalse(r["release_certified"])
    def test_mismatch(self):
        self.prepare([30,30,32])
        self.assertEqual(self.report()["comparisons"][0]["status"],"mismatch")
    def test_requires_complete_review(self):
        self.prepare([30,30,30]); self.reviews["reviews"].pop()
        with self.assertRaises(ValueError): self.report()
    def test_hash_binding(self):
        self.prepare([30,30,30]); self.plans["comparisons"][0]["result_sha256"]="x"
        with self.assertRaises(ValueError): self.report()
    def test_wrong_unit(self):
        self.prepare([30,30,30]); self.plans["comparisons"][0]["metric"]="time_ms"
        with self.assertRaises(ValueError): self.report()
    def test_wrong_conditions(self):
        self.prepare([30,30,30]); self.plans["comparisons"][0]["conditions"]={"rank":2}
        with self.assertRaises(ValueError): self.report()
    def test_no_tolerance_without_rationale(self):
        self.prepare([30,30,30]); self.plans["comparisons"][0]["tolerance_reason"]=""
        with self.assertRaises(ValueError): self.report()
    def test_same_unit_wrong_metric(self):
        self.prepare([30,30,30]); self.plans["comparisons"][0]["metric"]="damage"
        with self.assertRaises(ValueError): self.report()
    def test_trace_windup(self):
        self.prepare([300,300,301],"B04.timing","ms","windup_ms")
        r=self.report()["comparisons"][0]
        self.assertEqual(r["predicted"],300)
        self.assertEqual(r["prediction_origin"],"modeled_trace")
        self.assertEqual(r["status"],"within_tolerance")
    def test_sequence_exact(self):
        self.prepare([["AA","AA+E","Q"]]*3,"B04.proc_order","sequence","damage_sequence",tolerance=0)
        r=self.report()["comparisons"][0]
        self.assertEqual(r["status"],"within_tolerance")
        self.assertIsNone(r["samples"][0]["absolute_error"])
    def test_sequence_mismatch(self):
        self.prepare([["AA"]]*3,"B04.proc_order","sequence","damage_sequence",tolerance=0)
        self.assertEqual(self.report()["comparisons"][0]["status"],"mismatch")
    def test_sequence_nonzero_tolerance(self):
        self.prepare([["AA"]]*3,"B04.proc_order","sequence","damage_sequence")
        with self.assertRaises(ValueError): self.report()
    def test_stat_source_not_scenario_input(self):
        self.prepare([2450,2450,2450],"B01.stats","stat","stat_hp",{"level":15,"unmodified":True})
        r=self.report()["comparisons"][0]
        self.assertAlmostEqual(r["predicted"],2450)
        self.assertEqual(r["prediction_origin"],"inherited_baseline")
    def test_stat_requires_unmodified(self):
        self.prepare([630]*3,"B01.stats","stat","stat_hp",{"level":1})
        with self.assertRaises(ValueError): self.report()
    def test_absent_trace_event(self):
        self.prepare([1]*3,"B02.passive","count","primary_until_double")
        with self.assertRaises(ValueError): self.report()
    def test_metric_groups_cover_protocol(self):
        from yilab.calibration import METRIC_UNITS
        self.assertEqual(set(METRIC_UNITS),{x["id"] for x in self.protocol["measurements"]})
