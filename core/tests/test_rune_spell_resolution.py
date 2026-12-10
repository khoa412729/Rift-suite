"""Static rune × spell research; no current gameplay admission."""
import unittest
from itertools import product
from tools.check_research_batch import load

class RuneSpellResolutionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.d = load("knowledge/consumer_demand.json")
        cls.r = load("knowledge/rune_spell_resolution.json")
        cls.pairs = {(p["rune"], p["spell"]): p for p in cls.r["pairs"]}
        cls.rules = {x["id"]: x for x in cls.r["rules"]}

    def test_catalog_and_complete_matrix(self):
        r = self.r
        runes = self.d["rune_pair_resolution"]["catalog"]
        spells = self.d["spell_pair_resolution"]["catalog"]
        self.assertEqual(r["catalog"], {"runes": runes, "spells": spells})
        self.assertEqual(len(r["pairs"]), 468)
        self.assertEqual(set(self.pairs), set(product(runes, spells)))
        self.assertEqual(len(self.pairs), 468)
        self.assertEqual(set(r["component_reference_index"]), set(runes + spells))

    def test_rule_membership_and_unknowns(self):
        r = self.r
        params = {x["id"] for x in self.d["spell_pair_resolution"]["parameter_references"]}
        count = 0
        for (a,b),p in self.pairs.items():
            expected = {k for k,x in self.rules.items() if a in x["runes"] and b in x["spells"]}
            self.assertEqual(set(p["rules"]), expected)
            self.assertEqual(len(p["rules"]), len(expected))
            self.assertIsNone(p["current_result"])
            self.assertFalse(p["current_admission"])
            self.assertEqual(p["empirical_state"], "deferred_RC-018")
            self.assertEqual(p["state"], "conditional_static_review" if expected else "no_material_dependency_identified")
            count += bool(expected)
        for x in self.rules.values():
            self.assertTrue(x["contexts"])
            self.assertTrue(set(x["contexts"]) <= {"same_owner", "ally", "enemy"})
            self.assertTrue(set(x["parameter_reference_ids"]) <= params)
            self.assertFalse(x["current_admission"])
        self.assertEqual(count, r["stats"]["candidate_pairs"])
        self.assertEqual(468-count, r["stats"]["no_dependency_identified"])
        self.assertEqual(sum(len(p["rules"]) for p in self.pairs.values()), r["stats"]["rule_pair_links"])
        self.assertEqual(len(self.rules), r["stats"]["rule_families"])
        self.assertEqual(r["stats"]["current_admitted"], 0)

    def test_reference_identity(self):
        refs = {x["id"]: x for x in load("knowledge/research.json")["records"]}
        for entity,x in self.r["component_reference_index"].items():
            for k in x["publisher_claim_ids"]:
                c = refs[k]
                self.assertEqual(c["entity_id"], entity)
                self.assertEqual(c["source_id"], "riot_global")
                self.assertEqual(c["mode"], "standard_balance")
                self.assertEqual(c["region"], "global")
                self.assertIsNotNone(c["value"])
            if x["owner_ui_receipt"]:
                key = "rune_nimbus_owner_ui_receipt" if entity == "rune:nimbus-cloak" else "rune_manaflow_owner_ui_receipt"
                self.assertEqual(x["owner_ui_receipt"], self.d[key]["id"])
                self.assertFalse(self.d[key]["admitted"])

    def test_high_value_boundaries(self):
        def has(a,b,k):
            self.assertIn(k, self.pairs["rune:"+a,"spell:"+b]["rules"])
        for b in self.r["catalog"]["spells"]:
            has("nimbus-cloak", b[6:], "nimbus_cast")
        for a,b,k in (("hextech-flashtraption","flash","hexflash_replacement"),("sudden-impact","flash","relocation_damage"),("sudden-impact","teleport","relocation_damage"),("revitalize","barrier","shield_amp"),("revitalize","heal","heal_amp"),("conqueror","ignite","wounds"),("cheap-shot","exhaust","slow_proc"),("legend-haste","flash","spell_haste_boundary"),("overgrowth","smite","smite_health_burn"),("eyeball-collector","smite","smite_adaptive_burn"),("unshakeable","smite","smite_resist_burn"),("zombie-ward","teleport","teleport_ward_target"),("manaflow-band","ignite","spell_trigger_specific")):
            has(a,b,k)
        self.assertNotIn("relocation_damage", self.pairs["rune:sudden-impact","spell:ghost"]["rules"])
        self.assertNotIn("wounds", self.pairs["rune:guardian","spell:ignite"]["rules"])
        self.assertNotIn("smite_health_burn", self.pairs["rune:overgrowth","spell:ignite"]["rules"])

    def test_depth_and_residual_dispositions(self):
        r = self.r
        self.assertEqual(r["depth_review"]["initial_residual_pairs_reviewed"], 209)
        self.assertEqual(r["stats"]["static_dispositions"], len(self.pairs))
        z = r["depth_review"]
        self.assertEqual(r["stats"]["candidate_pairs"], z["initial_stats"]["candidate_pairs"] + z["new_candidate_pairs"] - z["removed_candidate_pairs"])
        for (a,b),p in self.pairs.items():
            self.assertTrue(p["static_disposition"])
            self.assertEqual(set(p["rules"]), {x["id"] for x in p.get("rule_dispositions",[])})
            for x in p.get("rule_dispositions",[]):
                self.assertEqual(x["rune_reference_ids"], r["component_reference_index"][a]["publisher_claim_ids"])
                self.assertEqual(x["spell_reference_ids"], r["component_reference_index"][b]["publisher_claim_ids"])
                self.assertIsNone(x["actual_result"])
        self.assertNotIn("damage_modifier", self.pairs["rune:axiom-arcanist","spell:ignite"]["rules"])
        self.assertIn("axiom_spell_scope", self.pairs["rune:axiom-arcanist","spell:ignite"]["rules"])
        self.assertEqual(set(r["nimbus_review"]["per_spell"]), set(r["catalog"]["spells"]))
        self.assertTrue(all(x["per_spell_ratio"] is None and x["current_result"] is None for x in r["nimbus_review"]["per_spell"].values()))

    def test_conditional_formula_provenance(self):
        refs = {x["id"]: x for x in load("knowledge/research.json")["records"]}
        params = {x["id"]: x for x in self.d["spell_pair_resolution"]["parameter_references"]}
        fs = {x["id"]: x for x in self.r["conditional_formulas"]}
        self.assertEqual(len(fs), self.r["stats"]["conditional_formulas"])
        for f in fs.values():
            self.assertFalse(f["current_admission"])
            self.assertTrue(set(f["rule_ids"]) <= set(self.rules))
            for x in f["claims"]:
                c = refs[x["id"]]
                self.assertEqual((x["value"],x["patch"],x["field"]),(c["value"],c["patch"],c["field"]))
            for x in f["spell_parameters"]:
                p = params[x["id"]]
                self.assertEqual((x["value"],x["patch"]),(p["value"],p["source_patch"]))
        for id_ in ("smite_bonus_ad","smite_ap","smite_armor","smite_mr","smite_hp"):
            f = fs[id_]
            self.assertAlmostEqual(f["illustrative_inputs"]["delta"] * f["claims"][0]["value"], f["illustrative_result"])
        self.assertAlmostEqual(fs["revitalize_low_add"]["illustrative_result"],200*(1+.05+.1))
        self.assertAlmostEqual(fs["revitalize_low_mult"]["illustrative_result"],200*1.05*1.1)
