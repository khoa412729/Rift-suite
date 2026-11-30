import copy
import unittest
from yilab.champion_research import load
from yilab.champion_mapping import load_rules,mapping,report

class ChampionMappingTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data=load(); cls.rules=load_rules()
    def test_full_denominator(self):
        r=report(*self.data,self.rules)
        self.assertEqual((r["champions"],r["slots"],r["pair_denominator"]),(144,720,7225))
        self.assertEqual(sum(r["slots_by_status"].values()),720)
        self.assertEqual(r["champion_implemented"],0)
        self.assertEqual(r["client_verified"],0)
    def test_missing_reksai(self):
        rr=[r for r in mapping(*self.data,self.rules) if r["champion"]=="Rek'Sai"]
        self.assertEqual(len(rr),5)
        self.assertTrue(all(r["status"]=="missing_metadata" and not r["mechanisms"] for r in rr))
    def test_jax_explicit_gap(self):
        r=next(r for r in mapping(*self.data,self.rules) if (r["champion"],r["slot"])==("Jax","E"))
        self.assertEqual({m["support"] for m in r["mechanisms"] if m["origin"]=="curated"},{"generic","gap"})
        self.assertFalse(r["champion_implemented"])
    def test_mismatch_no_inherited_mapping(self):
        c,m,r=self.data; m=copy.deepcopy(m)
        slot=next(x for x in m["slots"] if x["champion"]=="Aatrox" and x["slot"]=="Q")
        slot["name_match"]=False
        result=next(x for x in mapping(c,m,r,self.rules) if x["champion"]=="Aatrox" and x["slot"]=="Q")
        self.assertEqual(result["status"],"identity_review")
        self.assertEqual(result["mechanisms"],[])
    def test_unknown_tag_preserved(self):
        c,m,r=self.data; r=copy.deepcopy(r); r["seeds"][0]["tags"].append("future_unknown")
        result=next(x for x in mapping(c,m,r,self.rules) if x["champion"]=="Jax" and x["slot"]=="E")
        self.assertTrue(any(x["family"]=="unmapped" and x["support"]=="gap" for x in result["mechanisms"]))
    def test_no_guess_for_name(self):
        rr=mapping(*self.data,self.rules)
        self.assertTrue(all(not r["mechanisms"] for r in rr if r["status"]=="unknown"))
    def test_bad_scope(self):
        rule=dict(self.rules,patch="7.3f")
        with self.assertRaises(ValueError): mapping(*self.data,rule)
