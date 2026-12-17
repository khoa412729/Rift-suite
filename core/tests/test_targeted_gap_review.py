"""Validate exact links to existing E3 evidence without admission."""
import unittest
from collections import Counter
from tools.consumer_demand import current,slug

class TargetedGapReviewTests(unittest.TestCase):
    def test_exact_reference_linkage(self):
        k,claims,me,ledger,rec=current()
        t=rec["targeted_gap_resolution"]
        champ={c["name"]:c for c in k["champions"]}
        by_claim={c["id"]:c for c in claims}
        refs={r["id"]:r for r in ledger}
        links=t["mechanism_links"]
        self.assertEqual(len(links),50)
        self.assertEqual(len({x["entity_id"] for x in links}),50)
        for x in links:
            self.assertFalse(x["admitted"])
            covered=set()
            for l in x["links"]:
                c=by_claim[l["claim_id"]]
                self.assertEqual(c["level"],"E3")
                hits=[a for a in champ[c["champion"]]["abilities"] if slug(a["name"])==slug(l["ability_name"])]
                how="exact_name"
                if not hits:
                    alias=rec["identity_aliases"].get(c["champion"]+"|"+l["ability_name"])
                    hits=[a for a in champ[c["champion"]]["abilities"] if a["slot"]==alias]
                    how="explicit_name_alias"
                self.assertEqual(len(hits),1)
                self.assertEqual(("ability:"+slug(c["champion"])+"-"+hits[0]["slot"].lower(),how),(x["entity_id"],l["identity"]))
                self.assertTrue(any(z["claim"]==c["id"] and z["ability"]==l["ability_name"] for z in me["capabilities"][l["role"]]))
                self.assertIn(l["role"],x["roles"])
                covered.add(l["role"])
            self.assertEqual(sorted(set(x["roles"])-covered),x["uncovered_roles"])
        self.assertEqual(t["summary"]["linked_strategy_slots"],sum(not x["uncovered_roles"] for x in links))
        self.assertEqual(t["summary"]["linked_strategy_slots"]+t["summary"]["unlinked_strategy_slots"],50)
        by_entity={x["entity_id"]:x for x in links}
        self.assertEqual(len(t["shared_review"]),6)
        for x in t["shared_review"]:
            self.assertFalse(x["admitted"] or x["exact_ranked_verified"])
            self.assertEqual(x["existing_claim_ids"],sorted({l["claim_id"] for l in by_entity[x["entity_id"]]["links"]}))
            self.assertTrue(x["validation_cases"])
            self.assertTrue(all(c["status"]=="not_run" for c in x["validation_cases"]))
        ps=t["param_review"]
        self.assertEqual(len(ps),56)
        def pk(x):return (x["entity_id"],x["locator"]["round"],x["locator"]["index"],x["parameter"])
        self.assertEqual(len({pk(x) for x in ps}),56)
        live={pk(dict(p,entity_id=c["entity_id"],locator=c["locator"])):p for c in rec["component_demand"]["components"] for p in c["parameters"]}
        for p in ps:
            self.assertFalse(p["admitted"])
            self.assertEqual(p["candidate_fields"],live[pk(p)]["candidate_fields"])
            for i in p["non_equivalent_claim_ids"]:
                self.assertEqual(refs[i]["entity_id"],p["entity_id"])
                self.assertNotIn(refs[i]["field"],p["candidate_fields"])
        self.assertEqual(t["summary"]["parameter_dispositions"],dict(Counter(x["disposition"] for x in ps)))
        self.assertEqual(t["summary"]["parameter_exact_ranked_admitted"],0)
        self.assertEqual(t["summary"]["shared_exact_ranked_verified"],0)
