import copy
import unittest
from yilab.champion_research import load,index,rows,summary

class ChampionResearchTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls): cls.data=load()
    def test_denominators(self):
        s=summary(*self.data)
        self.assertEqual((s["champions"],s["slots"],s["champion_candidates"]),(144,720,7225))
        self.assertEqual(s["metadata_by_status"],{"inherited_partial":715,"missing":5})
    def test_missing_not_guessed(self):
        r,_=index(*self.data)
        self.assertEqual({k[0] for k,v in r.items() if v["metadata_status"]=="missing"},{"Rek'Sai"})
    def test_candidates_keep_original_ids(self):
        from yilab.__main__ import candidates
        self.assertEqual({r["id"] for r in rows(*self.data)},{r["id"] for r in candidates(self.data[0]) if r["kind"]=="champion_ability"})
    def test_no_outcomes(self):
        rr=list(rows(*self.data))
        self.assertTrue(all(r["outcome"] is None and not r["client_verified"] and r["status"]=="unreviewed" and r["applicability"]=="unknown" for r in rr))
    def test_role_specific_questions(self):
        rr=[r for r in rows(*self.data) if r["target"]=="Shen" and r["target_slot"]=="W"]
        self.assertEqual(sum(r["research_question"] is not None for r in rr),4)
        self.assertTrue(next(r for r in rr if r["role"]=="ally" and r["yi_slot"]=="W")["research_question"])
        self.assertIsNone(next(r for r in rr if r["role"]=="ally" and r["yi_slot"]=="P")["research_question"])
    def test_duplicate_metadata_refused(self):
        c,m,r=self.data; m=copy.deepcopy(m); m["slots"].append(m["slots"][0])
        with self.assertRaises(ValueError): index(c,m,r)
    def test_unknown_source_refused(self):
        c,m,r=self.data; r=copy.deepcopy(r); r["seeds"][0]["sources"]=["bad"]
        with self.assertRaises(ValueError): index(c,m,r)
