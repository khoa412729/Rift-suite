import unittest
from tools.consumer_demand import current,project,current_models
from tools.research_lookup import lookup

class ConsumerDemandTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.k,cls.c,cls.m,cls.l,cls.rec=current()
    def test_full_roster_projection(self):
        actual=project(self.k,self.c,self.m,self.l,self.rec["identity_aliases"])
        expected=self.rec["inventory"]
        for field in ("roster","nominal_slots","role_counts","strategy_capability_rows","exact_name","explicit_name_alias","unresolved_rows","distinct_resolved_slots"):
            self.assertEqual(actual[field],expected[field],field)
        self.assertEqual(actual["coverage"],expected["after"])
        self.assertEqual(actual["unresolved_capability_rows"],self.rec["unresolved_capability_rows"])
        self.assertEqual(actual["ready_mechanism_rule_queue"],self.rec["ready_mechanism_rule_queue"])
    def test_before_after(self):
        new=set(self.rec["new_claim_ids"])
        before=[r for r in self.l if r["id"] not in new]
        self.assertEqual(len(self.l)-len(before),len(new))
        self.assertEqual(project(self.k,self.c,self.m,before,self.rec["identity_aliases"])["coverage"],self.rec["inventory"]["before"])
    def test_no_unversioned_promotion(self):
        rows=[r for r in self.l if r["id"] in self.rec["new_claim_ids"]]
        self.assertEqual(len(rows),13)
        for r in rows:
            self.assertEqual((r["patch"],r["region"],r["mode"]),("unknown","unspecified","unspecified"))
            q=lookup(self.l,r["entity_id"],"effect.rule","7.3g","global","ranked")
            self.assertEqual(q["state"],"no_exact_scope")
            self.assertIsNone(q["canonical_value"])
            self.assertIn(r["id"],q["historical_or_other_scope_ids"])
    def test_alias_and_composite_boundary(self):
        p=project(self.k,self.c,self.m,self.l,{})
        self.assertEqual(p["exact_name"],self.rec["inventory"]["exact_name"])
        self.assertEqual(p["unresolved_rows"],self.rec["inventory"]["unresolved_rows"]+self.rec["inventory"]["explicit_name_alias"])
        self.assertTrue(any(r["ability"]=="Fling / Mega Adhesive" for r in p["unresolved_capability_rows"]))
        self.assertTrue(all(s.startswith("ability:hwei-") and len(s.split("-")[-1])==2 for s in p["coverage"]["distinct_subability_ids"]))
    def test_model_dependencies(self):
        result=current_models()
        for consumer in ("lab","yi"):
            self.assertEqual(result[consumer],self.rec["model_demand"][consumer])
        self.assertEqual(len(result["yi"]["outside_pinned_slots"]),5)
        self.assertTrue(all(x.startswith("ability:rek-sai-") for x in result["yi"]["outside_pinned_slots"]))
        self.assertEqual(result["lab"]["assets"]["items"]["catalog"],175)
        self.assertEqual(result["lab"]["assets"]["runes"]["catalog"],52)
