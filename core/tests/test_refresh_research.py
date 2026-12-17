import unittest
from tools.check_research_batch import load
from tools.refresh_research import current,FILES,derive

class RefreshResearchTests(unittest.TestCase):
    def test_current_reports(self):
        self.assertEqual(current(),tuple(load(p) for p in FILES))
        self.assertEqual(current(),current())
    def test_repair_drift_without_modifying_ledger(self):
        ledger=load("knowledge/research.json")
        registry={s["id"]:s for s in load("sources/registry.json")["sources"]}
        fields=load("knowledge/fields.json")
        report=load("patches/reported_changes.json")
        summary,audit,presence=[load(p) for p in FILES]
        summary["records"]=0
        audit["records"]=0
        presence["domains"]={}
        expected=current()
        actual=derive(ledger,fields,report,summary,audit,presence,registry)
        self.assertEqual(expected,actual)
        self.assertEqual(summary["records"],0)
        self.assertEqual(len(ledger["records"]),expected[0]["records"])



class IntegratedRefreshTests(unittest.TestCase):
    def test_normal_refresh_shared_inputs_and_unchanged_outputs(self):
        """Execute the normal refresh path on the native checkout, count actual reads."""
        from collections import Counter
        from unittest.mock import patch
        from tools import refresh_research as refresh_module
        from tools import consumer_demand as consumer
        from tools import component_demand as component
        import json

        calls=Counter()
        real_load=load
        def counted(path):
            calls[path]+=1
            return real_load(path)
        before={p:(refresh_module.ROOT/p).read_bytes() for p in
                (*FILES,"knowledge/consumer_demand.json","knowledge/research.json")}
        with patch.object(refresh_module,"load",side_effect=counted), patch.object(component,"load",side_effect=counted), patch.object(consumer,"load",side_effect=counted), patch.object(consumer,"read_originals",wraps=consumer.read_originals) as r2:
            result=refresh_module.run_refresh()
        self.assertEqual(result["changed"],[])
        self.assertFalse(result["component_projection"]["changed"])
        self.assertFalse(result["wrote"])
        self.assertEqual(r2.call_count,1)
        expected=("knowledge/research.json","knowledge/fields.json","patches/reported_changes.json",
                  "sources/registry.json","knowledge/consumer_demand.json","baseline/r2_manifest.json",*FILES)
        self.assertEqual(calls,Counter({p:1 for p in expected}))
        self.assertEqual(before,{p:(refresh_module.ROOT/p).read_bytes() for p in before})
        print("INTEGRATED_REFRESH_READS "+json.dumps({"json_loads":sum(calls.values()),"verified_r2_pairs":r2.call_count,"records":result["records"],"report_drift":False},sort_keys=True))

    def test_consumer_models_use_index_and_preserve_accepted_projection(self):
        from unittest.mock import patch
        from tools import consumer_demand as consumer
        record=load("knowledge/consumer_demand.json")
        rows=load("knowledge/research.json")["records"]
        with patch.object(consumer,"index_by_entity_field",wraps=consumer.index_by_entity_field) as index:
            actual=consumer.live_demand_updates(ledger=rows,record=record)
        self.assertEqual(index.call_count,1)
        for key,value in actual.items():
            self.assertEqual(value,record[key])
