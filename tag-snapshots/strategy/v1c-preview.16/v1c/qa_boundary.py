"""Positive/negative controls for packaging; never modify checked-in inputs."""
import json
import shutil
import tempfile
import unittest
from pathlib import Path
from product_boundary import ROOT, check, check_artifact, OfflineHTML

class BoundaryTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name)
        for n in ('layout.json','product_scope.json'):
            shutil.copy(ROOT/n,self.root/n)
        shutil.copytree(ROOT/'src',self.root/'src')
    def mutate(self,name,fn):
        p=self.root/name
        p.write_text(fn(p.read_text()))
    def test_positive(self):
        self.assertEqual(check(self.root),9)
        self.assertEqual(check_artifact((ROOT.parent/'Rift_Strategist_v1c_internal.html').read_text(),self.root),3)
    def test_unlisted_module(self):
        self.mutate('layout.json',lambda s:s.replace('"bootstrap.js"','"bootstrap.js","research.js"'))
        with self.assertRaises(ValueError):check(self.root)
    def test_traversal(self):
        for name in ('layout.json','product_scope.json'):
            self.mutate(name,lambda s:s.replace('bootstrap.js','../research.js'))
        with self.assertRaises(ValueError):check(self.root)
    def test_network_dependency(self):
        self.mutate('src/bootstrap.js',lambda s:s+'\nfetch("https://example.invalid")')
        with self.assertRaises(ValueError):check(self.root)
    def test_extra_nav(self):
        self.mutate('src/app_legacy.js',lambda s:s.replace("['data','04','Dữ liệu']","['data','04','Dữ liệu'],['lab','05','Lab']"))
        with self.assertRaises(ValueError):check(self.root)
    def test_route_drift(self):
        self.mutate('src/app_legacy.js',lambda s:s.replace('data:renderData1161','data:renderLab'))
        with self.assertRaises(ValueError):check(self.root)
    def test_external_script(self):
        with self.assertRaises(ValueError):OfflineHTML().feed('<script src="https://example.invalid/x.js"></script>')
    def test_active_embed(self):
        with self.assertRaises(ValueError):OfflineHTML().feed('<iframe src="https://example.invalid"></iframe>')
    def test_source_link_allowed(self):
        OfflineHTML().feed('<a href="https://example.invalid">Source</a>')

if __name__=='__main__':
    unittest.main(verbosity=2)
