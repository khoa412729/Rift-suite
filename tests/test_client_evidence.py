import hashlib
import tempfile
import unittest
from pathlib import Path
from yilab.client_evidence import validate,read_json,ROOT

class ClientEvidenceTest(unittest.TestCase):
    def setUp(self):
        self.p=read_json(ROOT/"quality/client_protocol.json")
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name)
        self.bundle={"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked","observations":[]}
    def add(self,i):
        # Synthetic fixture only; validator never certifies recording authenticity.
        data=f"synthetic-test-{i}".encode()
        path=self.root/f"test{i}.txt"; path.write_bytes(data)
        row={"id":str(i),"measurement":"B03.w_heal","unit":"hp","origin":"client_recording",
             "setup":"fixture","client_build":"test-only","recorded_at":"2026-11-30",
             "conditions":{"rank":1},"value":20,"repetition":i,
             "attachment":path.name,"sha256":hashlib.sha256(data).hexdigest()}
        self.bundle["observations"].append(row)
        return row
    def test_empty(self):
        report=validate(self.bundle,self.p,self.root)
        self.assertEqual(report["observations"],0)
        self.assertEqual(len(report["missing_measurements"]),11)
    def test_repeat_never_auto_verified(self):
        for i in range(1,4): self.add(i)
        r=validate(self.bundle,self.p,self.root)
        self.assertEqual(r["measurements_with_repeated_recordings"],["B03.w_heal"])
        self.assertEqual(r["client_verified"],0)
    def test_wrong_patch(self):
        self.bundle["patch"]="7.3f"
        with self.assertRaises(ValueError): validate(self.bundle,self.p,self.root)
    def test_tamper(self):
        row=self.add(1)
        (self.root/row["attachment"]).write_text("changed")
        with self.assertRaises(ValueError): validate(self.bundle,self.p,self.root)
    def test_duplicate(self):
        row=self.add(1)
        self.bundle["observations"].append(dict(row,id="other",repetition=2))
        with self.assertRaises(ValueError): validate(self.bundle,self.p,self.root)
    def test_wrong_unit_and_synthetic_origin(self):
        row=self.add(1); row["unit"]="ms"
        with self.assertRaises(ValueError): validate(self.bundle,self.p,self.root)
        row["unit"]="hp"; row["origin"]="simulation"
        with self.assertRaises(ValueError): validate(self.bundle,self.p,self.root)
    def test_nonfinite(self):
        row=self.add(1); row["value"]=float("nan")
        with self.assertRaises(ValueError): validate(self.bundle,self.p,self.root)
