"""Matched full-ledger navigation; no current gameplay or usage claim."""
import json
import unittest
from io import StringIO
from unittest.mock import patch
from tools.check_research_batch import load
from tools.research_lookup import lookup, lookup_many, domain_batch, main


class ResearchLookupBatchTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows=load("knowledge/research.json")["records"]

    def test_matched_all_non_item_domains(self):
        domains=sorted({row["domain"] for row in self.rows}-{ "item" })
        out=domain_batch(self.rows,domains,"7.3h","global","standard_balance")
        pairs=sorted({(row["entity_id"],row["field"]) for row in self.rows
                      if row["domain"] in domains})
        self.assertEqual([(r["entity_id"],r["field"]) for r in out["rows"]],pairs)
        for row in out["rows"]:
            result=lookup(self.rows,row["entity_id"],row["field"],"7.3h","global","standard_balance")
            self.assertEqual({k:row[k] for k in result},result)
            self.assertIsNone(row["canonical_value"])
        self.assertFalse(out["coverage_complete"])
        self.assertFalse(out["runtime_activation_allowed"])
        self.assertEqual(sum(out["states"].values()),len(pairs))
        m=out["metrics"]
        self.assertEqual(m["repeated_scan_record_visits"],len(self.rows)*len(pairs))
        self.assertLess(m["batch_record_visits"],m["repeated_scan_record_visits"])
        print("RESEARCH_BATCH_MATCHED "+json.dumps({"domains":domains,**m},sort_keys=True))

    def test_mixed_actual_scopes_and_missing_queries(self):
        seen=set()
        queries=[]
        for r in self.rows:
            if r["domain"]=="item" or r["domain"] in seen:
                continue
            seen.add(r["domain"])
            queries.append(dict(entity=r["entity_id"],field=r["field"],patch=r["patch"],region=r["region"],mode=r["mode"]))
        queries.extend([queries[0],dict(entity="missing:test",field="none",patch="7.3h",region="global",mode="ranked")])
        self.assertEqual(lookup_many(self.rows,queries)["results"],[lookup(self.rows,**q) for q in queries])

    def test_conflict_and_mirror_semantics(self):
        a=dict(entity_id="ability:synthetic",domain="ability",field="effect.rule",unit="text",patch="7.3h",region="global",mode="standard_balance",id="a",value="one",upstream_identity="publisher")
        b=dict(a,id="b",value="two")
        c=dict(a,id="c",patch="7.3g")
        q=dict(entity=a["entity_id"],field=a["field"],patch=a["patch"],region=a["region"],mode=a["mode"])
        for rows,state in (([a,b,c],"disputed_reference"),([a,dict(a,id="mirror"),c],"reference_only")):
            actual=lookup_many(rows,[q])["results"][0]
            self.assertEqual(actual,lookup(rows,**q))
            self.assertEqual(actual["state"],state)
            self.assertEqual(actual["historical_or_other_scope_ids"],["c"])
            self.assertIsNone(actual["canonical_value"])

    def test_reject_item_or_unknown_domain_and_implicit_scope(self):
        for domains in ([],["item"],["rune","item"],["invented"]):
            with self.assertRaises(ValueError):
                domain_batch(self.rows,domains,"7.3h","global","standard_balance")
        for scope in (("", "global","ranked"),("7.3h","","ranked"),("7.3h","global","")):
            with self.assertRaises(ValueError):
                domain_batch(self.rows,["rune"],*scope)

    def test_batch_cli_loads_ledger_once(self):
        with patch("sys.argv",["research_lookup","--batch-domain","rune","spell","--patch","7.3h","--region","global","--mode","standard_balance"]), patch("tools.research_lookup.load",wraps=load) as reader, patch("sys.stdout",new_callable=StringIO) as out:
            main()
            result=json.loads(out.getvalue())
        self.assertEqual(reader.call_count,1)
        self.assertEqual(result["domains"],["rune","spell"])
        self.assertFalse(result["runtime_activation_allowed"])
