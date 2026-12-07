import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from tools.r2_local_reader import read_originals,structural,check_audit,PATHS
from tools.check_baseline import load

class R2LocalTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name)
        self.k={"patch":"7.3g","version":"10.4.5","revision":2,"champions":[]}
        self.p={"targetPatch":"7.3g","stats":{},"abilities":{},"items":{},"runes":{}}
        for f in ("growth","patch","combat","purchaseAudit1041","economy1043","mechanisms1044","champion1045","sources"):
            self.p[f]=[]
        self.m={"baseline":"R2","patch":"7.3g","commit":"fixture","files":[]}
        for name,obj in zip(PATHS,(self.k,self.p)):
            raw=json.dumps(obj).encode()
            path=self.root/name
            path.parent.mkdir(parents=True,exist_ok=True)
            path.write_bytes(raw)
            self.m["files"].append({"path":name,"bytes":len(raw),"sha256":hashlib.sha256(raw).hexdigest(),"blob":hashlib.sha1(("blob "+str(len(raw))+"\0").encode()+raw).hexdigest()})
    def test_valid_in_place(self):
        k,p=read_originals(self.root,self.m)
        self.assertEqual(k,self.k)
        self.assertEqual(p,self.p)
    def test_tamper(self):
        path=self.root/PATHS[0]
        raw=path.read_bytes()
        path.write_bytes(raw.replace(b"7.3g",b"7.3f"))
        with self.assertRaises(ValueError): read_originals(self.root,self.m)
    def test_bad_blob(self):
        self.m["files"][0]["blob"]="0"*40
        with self.assertRaises(ValueError): read_originals(self.root,self.m)
    def test_wrong_path(self):
        self.m["files"][0]["path"]="../file"
        with self.assertRaises(ValueError): read_originals(self.root,self.m)
    def test_missing(self):
        (self.root/PATHS[1]).unlink()
        with self.assertRaises(ValueError): read_originals(self.root,self.m)
    def test_audit(self):
        report=dict(structural(self.k,self.p),source_commit=self.m["commit"],source_blobs=[f["blob"] for f in self.m["files"]])
        self.assertEqual(check_audit(self.k,self.p,report,self.m)["evidence"],"inherited")
        report["knowledge"]["champions"]=1
        with self.assertRaises(ValueError): check_audit(self.k,self.p,report,self.m)
    def test_owner_scope(self):
        auth=load("baseline/owner_authorization.json")
        self.assertEqual(auth["canonical_release"],"BLOCKED")
        self.assertEqual(auth["repository_visibility"],{"source":"private","target":"private"})
        self.assertEqual(auth["source_commit"],load("baseline/r2_manifest.json")["commit"])
