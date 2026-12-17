import sys
import tempfile
import unittest
import zipfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"tools"))
import champion_drive_bridge as b
import champion_semantic as s
class ChampionPipelineTests(unittest.TestCase):
    def test_stage_resume(self):
        with tempfile.TemporaryDirectory() as t:
            root=Path(t);z=root/"a.zip";d=root/"stage"
            with zipfile.ZipFile(z,"w") as a:a.writestr("Champions/Hwei/Q_stats.jpg",b"x")
            rows=b.stage_zip([z],d)
            self.assertEqual(b.validate_snapshot(rows,d,1),{"files":1,"champions":1})
            self.assertEqual(b.stage_zip([z],d),rows)
            with self.assertRaises(ValueError):b.validate_snapshot(rows,d,2)
    def test_traversal(self):
        with tempfile.TemporaryDirectory() as t:
            root=Path(t);z=root/"a.zip"
            with zipfile.ZipFile(z,"w") as a:a.writestr("../Hwei/Q_stats.jpg",b"x")
            with self.assertRaises(ValueError):b.stage_zip([z],root/"stage")
    def test_semantic(self):
        row={"path":"Hwei/Q_stats.jpg","form":None,"slot":"Q","panel":"stats","sha256":"a","cache_key":"b","flags":[]}
        l={"text":"Hồi chiêu 9,5 8,5 7,5 6,5"}
        a={"profile":"panel","lines":[l]};v={"profile":"wide","lines":[l]}
        c=s.semantic_capture(row,{"selected":"panel","attempts":[a,v]})
        self.assertEqual(c["fields"][0]["raw_tokens"],["9,5","8,5","7,5","6,5"])
        self.assertTrue(c["fields"][0]["cross_profile_match"])
        self.assertFalse(c["canonical_admission"])
        v["lines"]=[{"text":"Hồi chiêu 9,5 8,5 7,5 6,9"}]
        self.assertIn("field_cross_profile_disagreement",s.semantic_capture(row,{"selected":"panel","attempts":[a,v]})["flags"])
