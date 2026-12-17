import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from tools import rift_runtime as runtime

class RiftRuntimeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data,cls.hashes=runtime.snapshot()

    def test_real_backlog_partition_and_candidate_arithmetic(self):
        p=runtime.phase(self.data)
        m=runtime.map_inventory(self.data)
        self.assertEqual(m["nominal"],m["named_contexts"]+m["remaining"])
        self.assertEqual(m["remaining"],sum(m["remaining_by_family"].values()))
        self.assertEqual(m["named_contexts"],p["map_actor_formula_followup"]["metrics"]["total_contexts"])
        n=runtime.numeric_probes(self.data)
        self.assertEqual(n["numeric_universe"],n["prior_read"]+n["additional_read"]+n["remaining"])
        self.assertEqual(len(n["queue"]),n["remaining"])
        self.assertTrue(all(not r["current_admission"] for r in n["probes"]))
        by_id={r["entity"]:r for r in n["probes"]}
        if "item:eclipse" in by_id:
            self.assertEqual(by_id["item:eclipse"]["output"],[140.0,70.0])
        if "item:bramble-vest" in by_id:
            self.assertAlmostEqual(by_id["item:bramble-vest"]["output"],60)
        if "item:hollow-radiance" in by_id:
            self.assertEqual(by_id["item:hollow-radiance"]["output"],[30,40])
        self.assertEqual(n["additional_read"],sum(len(r["pointers"]) for r in n["probes"]))
        s=runtime.source_queue(self.data)
        self.assertEqual(s["total"],sum(s["by_state"].values()))
        self.assertEqual(s["incomplete"],len(s["queue"]))

    def test_real_receipt_and_replay(self):
        with TemporaryDirectory() as td:
            path=Path(td)/"receipt.json"
            first=runtime.execute(self.data,self.hashes,"test",path)
            self.assertEqual(first["state"],"PASS")
            before=path.read_bytes()
            self.assertEqual(first,runtime.execute(self.data,self.hashes,"test",path))
            self.assertEqual(before,path.read_bytes())

    def test_independent_error_retry_and_input_change(self):
        calls=[]
        def good(data):
            calls.append("good")
            return {"value":1}
        def broken(data):
            calls.append("broken")
            raise ValueError("test failure")
        with TemporaryDirectory() as td:
            path=Path(td)/"receipt.json"
            jobs={"a":broken,"b":good}
            result=runtime.execute({},{"input":"a"},"head",path,jobs)
            self.assertEqual(result["state"],"ERROR")
            self.assertEqual(calls,["broken","good"])
            result=runtime.execute({},{"input":"a"},"head",path,{"a":good,"b":good})
            self.assertEqual(result["state"],"PASS")
            self.assertEqual(calls,["broken","good","good"])
            runtime.execute({},{"input":"b"},"head",path,{"a":good,"b":good})
            self.assertEqual(calls,["broken","good","good","good","good"])

    def test_corrupt_checkpoint_is_recomputed(self):
        with TemporaryDirectory() as td:
            path=Path(td)/"receipt.json"
            calls=[]
            def fn(data):
                calls.append(1)
                return {"value":1}
            runtime.execute({},{},"head",path,{"a":fn})
            receipt=json.loads(path.read_text())
            receipt["jobs"]["a"]["result"]["value"]=99
            path.write_text(json.dumps(receipt))
            result=runtime.execute({},{},"head",path,{"a":fn})
            self.assertEqual(result["jobs"]["a"]["result"]["value"],1)
            self.assertEqual(len(calls),2)
