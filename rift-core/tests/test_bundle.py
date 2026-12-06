import io
import json
import unittest
import zipfile
from tools.build_reference import build,verify,MANIFEST

class BundleTests(unittest.TestCase):
    def mutate(self, raw, change):
        output=io.BytesIO()
        with zipfile.ZipFile(io.BytesIO(raw)) as original, zipfile.ZipFile(output,"w") as changed:
            entries={n:original.read(n) for n in original.namelist()}
            change(entries)
            for name,data in entries.items():
                changed.writestr(name,data)
        return output.getvalue()
    def test_deterministic(self):
        self.assertEqual(build(),build())
        self.assertEqual(verify(build())["release"],"BLOCKED")
    def test_extra_raw_data(self):
        raw=self.mutate(build(),lambda entries: entries.update({"core/raw.json":b"{}"}))
        with self.assertRaises(ValueError): verify(raw)
    def test_tampered_data(self):
        raw=self.mutate(build(),lambda entries: entries.update({"knowledge/fields.json":b"{}"}))
        with self.assertRaises(ValueError): verify(raw)
    def test_forged_release(self):
        def change(entries):
            obj=json.loads(entries[MANIFEST])
            obj["release"]="PASS"
            entries[MANIFEST]=json.dumps(obj).encode()
        with self.assertRaises(ValueError): verify(self.mutate(build(),change))
