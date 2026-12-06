import copy
import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from tools.field_types import FIELDS, validate_field
from tools.check_evidence import validate_submission, validate_ledger
from tools.check_patches import validate_patch

class FieldTests(unittest.TestCase):
    def check(self, domain, field, unit, value):
        validate_field(dict(domain=domain,field=field,unit=unit,value=value))
    def test_all_domains(self):
        self.assertEqual(len(FIELDS),12)
        for domain, fields in FIELDS.items():
            for field, spec in fields.items():
                with self.subTest(domain=domain, field=field):
                    self.check(domain, field, spec[1], None)
    def test_numbers(self):
        self.check("item","price","gold",100)
        for x in (-1,True,1.5):
            with self.assertRaises(ValueError): self.check("item","price","gold",x)
    def test_unit(self):
        with self.assertRaises(ValueError): self.check("ability","cooldown","gold",3)
    def test_ratio(self):
        self.check("ranked_stat","win_rate","ratio",0.5)
        with self.assertRaises(ValueError): self.check("ranked_stat","win_rate","ratio",50)
    def test_unknown_field(self):
        with self.assertRaises(ValueError): self.check("ability","made_up","seconds",2)
    def test_formula(self):
        self.check("ability","damage.formula","formula",{"base":1,"terms":[{"variable":"attack_damage","coefficient":0.2}]})
        with self.assertRaises(ValueError): self.check("ability","damage.formula","formula","eval(1)")
    def test_rule(self):
        self.check("rune","effect.rule","rule",{"trigger":"example","conditions":[],"effect":"example"})
        with self.assertRaises(ValueError): self.check("rune","effect.rule","rule","example")
    def test_ids(self):
        self.check("item","recipe","entity_ids",["item:synthetic"])
        with self.assertRaises(ValueError): self.check("item","recipe","entity_ids",["item:synthetic"]*2)

class EvidenceTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        raw = b"synthetic fixture only"
        (self.root/"fixture.txt").write_bytes(raw)
        self.row = dict(id="fixture",patch="7.3g",region="test",mode="test",observed_on="2026-11-30",entity_id="ability:fixture",protocol="synthetic",setup="synthetic",trials=[1,2],unit="seconds",attachments=[dict(path="fixture.txt",sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw))],submitter="fixture",status="submitted_unreviewed")
    def test_submission(self):
        self.assertEqual(validate_submission(self.row,self.root,"2026-11-30"),"STRUCTURE_ONLY")
    def test_empty_real_ledger(self):
        r=validate_ledger(dict(schema=1,as_of="2026-11-30",submissions=[]),self.root)
        self.assertEqual(r["client_verification"],"NOT_PERFORMED")
    def test_review_promotion(self):
        self.row["status"]="verified"
        with self.assertRaises(ValueError): validate_submission(self.row,self.root,"2026-11-30")
    def test_missing_attachment(self):
        self.row["attachments"]=[]
        with self.assertRaises(ValueError): validate_submission(self.row,self.root,"2026-11-30")
    def test_tamper(self):
        (self.root/"fixture.txt").write_bytes(b"changed")
        with self.assertRaises(ValueError): validate_submission(self.row,self.root,"2026-11-30")
    def test_traversal(self):
        self.row["attachments"][0]["path"]="../outside"
        with self.assertRaises(ValueError): validate_submission(self.row,self.root,"2026-11-30")
    def test_future(self):
        self.row["observed_on"]="2026-12-01"
        with self.assertRaises(ValueError): validate_submission(self.row,self.root,"2026-11-30")

class PatchTests(unittest.TestCase):
    def setUp(self):
        self.data=dict(schema=1,baseline="7.3g",versions=[dict(id="7.3g",parent=None,status="inherited_baseline"),dict(id="7.4",parent="7.3g",status="announced")],changes=[])
    def test_lineage(self):
        self.assertEqual(validate_patch(self.data,set())["patches"],2)
    def test_cycle(self):
        self.data["versions"][1]["parent"]="7.4"
        with self.assertRaises(ValueError): validate_patch(self.data,set())
    def test_missing_parent(self):
        self.data["versions"][1]["parent"]="7.2"
        with self.assertRaises(ValueError): validate_patch(self.data,set())
    def test_change(self):
        self.data["changes"]=[dict(from_patch="7.3g",to_patch="7.4",entity_id="item:fixture",domain="item",field="price",unit="gold",region="test",mode="test",before=100,after=200,claim_id="fixture")]
        claim=dict(entity_id="item:fixture",domain="item",field="price",unit="gold",region="test",mode="test",patch="7.4",value=200,verification_status="documented")
        self.assertEqual(validate_patch(self.data,{"fixture":claim})["changes"],1)
        for bad in (dict(claim,value=201),dict(claim,patch="7.3g"),dict(claim,region="other"),dict(claim,verification_status="inferred")):
            with self.assertRaises(ValueError): validate_patch(self.data,{"fixture":bad})
        with self.assertRaises(ValueError): validate_patch(self.data,set())
