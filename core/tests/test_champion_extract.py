import io
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from tools import champion_extract as ce

class ChampionExtractTests(unittest.TestCase):
    def test_standard_and_variant_filename(self):
        self.assertEqual(ce.capture_identity("Champions/Master Yi/09_R_stats.jpg")["slot"], "R")
        self.assertEqual(ce.capture_identity("Jayce/Hammer_Q_description.jpg")["form"], "hammer")
        self.assertIsNone(ce.capture_identity("Nidalee/unknown.jpg")["slot"])
    def test_adaptive_panel_divider(self):
        from PIL import Image, ImageDraw
        for split in (0.502,0.559):
            image=Image.new("RGB",(1000,460),(80,80,80))
            d=ImageDraw.Draw(image)
            d.rectangle((round(split*1000),0,999,459),fill=(20,20,20))
            d.line((round(split*1000),0,round(split*1000),459),fill=(210,210,210),width=2)
            self.assertAlmostEqual(ce.detect_panel_start(image)[0],split,delta=.005)
    def test_reject_plain_text_output(self):
        with self.assertRaises(ValueError):
            ce.parse_tsv("Hồi chiêu 17 16 15 14")
    def test_numeric_tokens_preserved(self):
        header = "level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext\n"
        row = "5\t1\t1\t1\t1\t1\t10\t20\t30\t40\t93.2\t7,5\n"
        v = ce.parse_tsv(header + row)
        self.assertEqual(v["lines"][0]["numeric_tokens"][0]["text"], "7,5")
        self.assertEqual(v["median_confidence"], 93.2)
    def test_cache_duplicate_and_inventory(self):
        with tempfile.TemporaryDirectory() as t:
            root = Path(t); source = root / "source"; folder = source / "Test"
            folder.mkdir(parents=True)
            (folder / "Q_stats.jpg").write_bytes(b"same")
            (folder / "W_stats.jpg").write_bytes(b"same")
            with patch.object(ce.subprocess,"check_output",return_value="tesseract 5\n"), patch.object(ce,"ocr",return_value={"flags":[],"attempts":[]}) as o:
                a = ce.run(source,root/"output",2)
                b = ce.run(source,root/"output",2)
                self.assertEqual(o.call_count, 1)
                self.assertEqual(a["metrics"]["duplicate_groups"],1)
                self.assertEqual(b["metrics"]["cache_hits"],1)
                self.assertEqual(a["canonical_admissions"],0)
                self.assertEqual(a["champions"]["Test"]["files"],2)
    def test_error_retries_not_success_cache(self):
        with tempfile.TemporaryDirectory() as t:
            root=Path(t); source=root/"source"; (source/"Test").mkdir(parents=True)
            (source/"Test"/"P_description.jpg").write_bytes(b"image")
            with patch.object(ce.subprocess,"check_output",return_value="tesseract 5\n"), patch.object(ce,"ocr",side_effect=RuntimeError("test")) as o:
                self.assertEqual(ce.run(source,root/"out")["metrics"]["errors"],1)
                self.assertEqual(ce.run(source,root/"out")["metrics"]["errors"],1)
                self.assertEqual(o.call_count,2)
if __name__ == "__main__":
    unittest.main()
