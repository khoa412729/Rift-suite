import copy
import hashlib
import tempfile
import unittest
from pathlib import Path
from tools.check_research_batch import load
from tools.check_knowledge import compare
from tools.quality_inventory import check as audit_check
from tools.check_reviews import check as review_check,row_digest,CHECKS

class InventoryTests(unittest.TestCase):
    def setUp(self):
        self.audit=load("knowledge/quality_audit.json")
        self.ledger=load("knowledge/research.json")
        self.fields=load("knowledge/fields.json")
    def test_inventory(self):
        self.assertEqual(audit_check(self.audit,self.ledger,self.fields)["quality_inventory"],"PASS")
    def test_wrong_host(self):
        self.ledger["records"][0]["source_locator"]="https://example.com/"
        with self.assertRaises(ValueError): audit_check(self.audit,self.ledger,self.fields)
    def test_patch_locator(self):
        r=next(r for r in self.ledger["records"] if r["id"]=="7.3g-irelia-ad")
        r["source_locator"]=r["source_locator"].replace("7-3g","7-3f")
        with self.assertRaises(ValueError): audit_check(self.audit,self.ledger,self.fields)
    def test_verified_70_slug_only_matches_7_0(self):
        from tools.quality_inventory import compute
        row=next(r for r in self.ledger["records"] if r["id"]=="wide3-7.0-ability-morgana-r-damage-initial-base-by-rank-20261209")
        compute(dict(self.ledger,records=[row]),self.fields,self.audit["source_hosts"])
        for patch in ("7.1","7.0a"):
            with self.assertRaises(ValueError):
                compute(dict(self.ledger,records=[dict(row,patch=patch)]),self.fields,self.audit["source_hosts"])
    def test_count_drift(self):
        self.audit["records"]+=1
        with self.assertRaises(ValueError): audit_check(self.audit,self.ledger,self.fields)
    def test_ranked_windows(self):
        a=next(r for r in self.ledger["records"] if r["domain"]=="ranked_stat")
        b=copy.deepcopy(a);b["id"]="synthetic-window";b["value"]["window"]="season_to_date_reported" if a["value"]["window"]=="unspecified" else "unspecified"
        self.assertEqual(len(compare([a,b])),2)

class ReviewTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name)
        data=b"synthetic only"
        (self.root/"test.txt").write_bytes(data)
        self.s=dict(id="s",patch="7.3g",region="test",mode="test",observed_on="2026-11-30",entity_id="ability:fixture",protocol="test",setup="test",trials=[1],unit="seconds",attachments=[dict(path="test.txt",sha256=hashlib.sha256(data).hexdigest(),bytes=len(data))],submitter="submitter",status="submitted_unreviewed")
        self.sub=dict(schema=1,as_of="2026-11-30",submissions=[self.s])
        self.r=dict(id="review",submission_id="s",submission_sha256=row_digest(self.s),reviewer="reviewer",reviewed_on="2026-11-30",decision="accepted_for_further_review",rationale="synthetic fixture",checks={k:"pass" for k in CHECKS})
        self.rev=dict(schema=1,as_of="2026-11-30",status="review_intake_only",reviews=[self.r])
    def test_review_receipt(self):
        self.assertEqual(review_check(self.sub,self.rev,self.root)["client_verification"],"NOT_PERFORMED")
    def test_self_review(self):
        self.r["reviewer"]=" Submitter "
        with self.assertRaises(ValueError): review_check(self.sub,self.rev,self.root)
    def test_tampered_submission(self):
        self.s["trials"]=[2]
        with self.assertRaises(ValueError): review_check(self.sub,self.rev,self.root)
    def test_unknown_check(self):
        self.r["checks"]["reuse_permission"]="unknown"
        with self.assertRaises(ValueError): review_check(self.sub,self.rev,self.root)
    def test_no_promotion(self):
        self.r["decision"]="client_verified"
        with self.assertRaises(ValueError): review_check(self.sub,self.rev,self.root)
