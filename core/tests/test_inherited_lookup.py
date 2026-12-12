import unittest
from pathlib import Path
from tools.check_research_batch import load
from tools.r2_local_reader import read_originals,inherited_index,inherited_query,inherited_summary

class InheritedLookupTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.manifest=load("baseline/r2_manifest.json")
        cls.k,cls.p=read_originals(Path(__file__).resolve().parents[2]/"laboratory",cls.manifest)
    def query(self,e,f):
        return inherited_query(self.k,self.p,self.manifest,e,f)
    def test_full_index(self):
        result=inherited_summary(self.k,self.p,self.manifest)
        self.assertEqual(result["entities_by_domain"],{"champion":143,"ability":715,"item":175,"rune":52,"r2_section":4})
        self.assertEqual(result["canonical_values"],0)
        self.assertFalse(result["raw_copy"])
        self.assertEqual(len(inherited_index(self.k,self.p)),1089)
    def test_numeric_and_locator(self):
        q=self.query("ability:aatrox-q","cooldown")
        self.assertEqual(q["numeric_value"],[12,10,8,6])
        self.assertEqual(q["source_blob"],self.manifest["files"][0]["blob"])
        self.assertEqual(q["locator"][-2:],["cooldown","value"])
        self.assertEqual(q["state"],"inherited_reference")
        self.assertIsNone(q["canonical_value"])
        self.assertFalse(q["runtime_activation_allowed"])
        q=self.query("champion:garen","stats.hp")
        self.assertEqual(q["numeric_value"],[690,128])
        self.assertEqual(q["source_blob"],self.manifest["files"][1]["blob"])
    def test_unknown_no_fallback(self):
        self.assertEqual(self.query("ability:aatrox-p","cooldown")["state"],"unknown_value")
        self.assertEqual(self.query("ability:rek-sai-q","cooldown")["state"],"unknown_identity")
        self.assertEqual(self.query("ability:hwei-qq","cooldown")["state"],"unknown_identity")
        self.assertEqual(self.query("ability:aatrox-q","damage.formula")["state"],"unknown_field")
        self.assertEqual(self.query("champion:garen","stats.mana")["state"],"unknown_value")
    def test_raw_text_not_exported(self):
        for e,f in [("item:amaranth-s-twinguard","effect"),("rune:aery","reference"),("ability:aatrox-q","scaling")]:
            q=self.query(e,f)
            self.assertEqual(q["state"],"inherited_reference")
            self.assertIsNone(q["numeric_value"])
            self.assertNotIn("value",q)
        self.assertEqual(self.query("r2_section:economy1043","startGold")["state"],"inherited_reference")
    def test_collision_rejected(self):
        with self.assertRaises(ValueError):
            inherited_index({"champions":[]},{"items":{"A B":{},"A-B":{}},"runes":{}})

    def test_component_values_do_not_collapse(self):
        normal=self.query("ability:aatrox-q","scaling.components.0.base")
        sweetspot=self.query("ability:aatrox-q","scaling.components.1.base")
        self.assertEqual(normal["numeric_value"],[15,45,75,105])
        self.assertEqual(sweetspot["numeric_value"],[24,72,120,168])
        self.assertEqual(normal["component_patch"],"legacy")
        self.assertIsNone(normal["canonical_value"])
        self.assertEqual(self.query("ability:aatrox-q","scaling.components.0.terms.ad")["numeric_value"],[.75,.8,.85,.9])
        self.assertEqual(self.query("ability:aatrox-q","scaling.components.1.condition")["numeric_value"],None)
        self.assertEqual(self.query("ability:aatrox-q","scaling.components.99.base")["state"],"unknown_field")
        self.assertEqual(self.query("item:amaranth-s-twinguard","stats.hp")["numeric_value"],300)
        self.assertEqual(self.query("item:amaranth-s-twinguard","stats.hp")["locator"][-2:],["stats","hp"])
