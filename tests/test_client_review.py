import hashlib
import tempfile
import unittest
from pathlib import Path
from yilab.client_evidence import ROOT,read_json
from yilab.client_review import digest,review_report

class ClientReviewTest(unittest.TestCase):
    def setUp(self):
        self.p=read_json(ROOT/"quality/client_protocol.json")
        tmp=tempfile.TemporaryDirectory(); self.addCleanup(tmp.cleanup)
        self.root=Path(tmp.name)
        scope={"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked"}
        self.b={**scope,"observations":[]}
        self.r={**scope,"reviews":[]}
    def add(self,i):
        # Synthetic fixture only, not a client recording.
        path=self.root/f"fixture{i}.txt"; data=f"synthetic {i}".encode(); path.write_bytes(data)
        row={"id":str(i),"measurement":"B03.w_heal","unit":"hp","origin":"client_recording",
             "setup":"fixture","client_build":"test-only","recorded_at":"2026-11-30","collector":"fixture-a",
             "conditions":{"rank":1},"value":20,"repetition":i,"attachment":path.name,
             "sha256":hashlib.sha256(data).hexdigest()}
        self.b["observations"].append(row)
        entry={"observation_id":row["id"],"observation_digest":digest(row),"reviewer":"fixture-b",
               "decision":"accepted","notes":"synthetic test","reviewed_at":"2026-11-30",
               "recording_examined":True,"conditions_confirmed":True,"measurement_reproduced":True}
        self.r["reviews"].append(entry)
        return row,entry
    def report(self): return review_report(self.b,self.p,self.r,self.root)
    def test_empty(self):
        self.assertEqual(self.report()["reviewed"],0)
    def test_repeated_accepted_not_certification(self):
        for i in range(1,4): self.add(i)
        r=self.report()
        self.assertEqual(r["accepted"],3)
        self.assertEqual(len(r["reviewed_groups"]),1)
        self.assertEqual(r["client_verified"],0)
        self.assertFalse(r["release_certified"])
    def test_self_review_refused(self):
        _,entry=self.add(1); entry["reviewer"]=" FIXTURE-A "
        with self.assertRaises(ValueError): self.report()
    def test_review_digest_tamper(self):
        row,_=self.add(1); row["value"]=21
        with self.assertRaises(ValueError): self.report()
    def test_rejected_group_not_ready(self):
        for i in range(1,4): self.add(i)
        self.r["reviews"][0]["decision"]="rejected"
        self.assertEqual(self.report()["reviewed_groups"],[])
    def test_missing_attestation(self):
        _,entry=self.add(1); entry["measurement_reproduced"]=False
        with self.assertRaises(ValueError): self.report()
    def test_missing_collector(self):
        row,entry=self.add(1); del row["collector"]; entry["observation_digest"]=digest(row)
        with self.assertRaises(ValueError): self.report()
    def test_duplicate_review(self):
        _,entry=self.add(1); self.r["reviews"].append(dict(entry))
        with self.assertRaises(ValueError): self.report()
    def test_review_predates_capture(self):
        _,entry=self.add(1); entry["reviewed_at"]="2026-11-29"
        with self.assertRaises(ValueError): self.report()
