import unittest
from tools.component_demand import current,classify,model_declarations,ROOT
from tools.check_research_batch import load
import json

class ComponentDemandTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rec=load("knowledge/consumer_demand.json")["component_demand"]
        cls.result=current()
        cls.by={x["entity_id"]:x for x in cls.result["slots"]}
    def test_reproducible_full_inventory(self):
        for key in ("summary","slots","components"):
            self.assertEqual(self.result[key],self.rec[key])
        self.assertEqual(len(self.by),66)
        self.assertEqual(self.result["summary"]["admitted_slots"],0)
        self.assertEqual(self.result["summary"]["admitted_components"],0)
    def test_no_damage_requirement_for_shield_only(self):
        self.assertEqual(self.by["ability:jarvan-iv-w"]["model_families"],["shield"])
        self.assertEqual(self.by["ability:morgana-e"]["model_families"],["shield"])
        self.assertEqual(self.by["ability:orianna-e"]["model_families"],["damage","shield"])
        self.assertEqual(self.by["ability:senna-q"]["model_families"],["damage","healing"])
        self.assertIn("attack_prevention",self.by["ability:jax-e"]["mechanism_questions"])
        self.assertIn("mobility",self.by["ability:zeri-e"]["mechanism_questions"])
        self.assertIn("damage",self.by["ability:zeri-e"]["model_families"])
    def test_distinct_components_and_no_source_value_export(self):
        rows=self.result["components"]
        self.assertEqual(sum(x["entity_id"]=="ability:twitch-e" for x in rows),3)
        self.assertEqual(sum(x["entity_id"]=="ability:darius-q" for x in rows),2)
        self.assertEqual(sum(x["entity_id"]=="ability:corki-r" for x in rows),1)
        for x in rows:
            self.assertFalse(x["admitted"])
            self.assertNotIn("base",x)
            self.assertNotIn("terms",x)
            for p in x["parameters"]:
                self.assertIn(p["state"],("unresolved_component_scope","schema_mapping_review"))
                self.assertNotIn("value",p)
    def test_malformed_declarations_fail_closed(self):
        with self.assertRaises(ValueError):
            list(model_declarations("const R4_CORKI_EFFECT={}"))
    def test_research_hints_not_admission(self):
        ids={r["id"] for r in load("knowledge/research.json")["records"]}
        for x in self.result["components"]:
            for p in x["parameters"]:
                self.assertTrue(set(p["candidate_claim_ids"])<=ids)
                self.assertNotEqual(p["state"],"admitted")
        self.assertGreater(self.result["summary"]["parameters_with_candidate"],0)
        self.assertGreater(self.result["summary"]["schema_mapping_review"],0)
