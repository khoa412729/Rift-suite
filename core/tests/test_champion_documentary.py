import copy
import unittest
from tools import champion_documentary as cd


class ParseTests(unittest.TestCase):
    def test_vietnamese_number_forms(self):
        cases={"8|7|6|5":([8,7,6,5],False),"5,5%|6%|6,5%|7%":([.055,.06,.065,.07],True),
               "800|1.200|1.600":([800,1200,1600],False),"3|3.5|4|4.5":([3,3.5,4,4.5],False),
               "1|1,125|1,25|1,375":([1,1.125,1.25,1.375],False),"0,01%|0,015%":([.0001,.00015],True)}
        for raw,expected in cases.items():
            self.assertEqual(cd.parse_series(raw),expected,raw)
    def test_mixed_units_and_text_are_rejected(self):
        for raw in ("10%|20","10|abc","","1.2.3"):
            with self.assertRaises(ValueError): cd.parse_series(raw)
    def test_label_needs_matching_unit(self):
        self.assertEqual(cd.core_field("Hồi Chiêu",False),"cooldown.by_rank")
        self.assertEqual(cd.core_field("Sát Thương Cơ Bản",False),"damage.base_by_rank")
        self.assertIsNone(cd.core_field("Sát Thương Cơ Bản",True))
        self.assertIsNone(cd.core_field("Làm Chậm",False))
        self.assertIsNone(cd.core_field("SMCK Cộng Thêm",True))
        self.assertIsNone(cd.core_field("Lửa Tàn Phá|Sát Thương Cơ Bản",False))
    def test_identity(self):
        self.assertEqual(cd.entity("Rek'Sai","Q"),("ability:reksai-q",None))
        self.assertEqual(cd.entity("K'Santé","R"),("ability:k-sante-r",None))
        self.assertEqual(cd.entity("Jayce","Cannon_Q"),("ability:jayce-q","cannon"))


class CompareTests(unittest.TestCase):
    def row(self,patch,value,before=None): return {"id":"c","patch":patch,"value":value,"before":before}
    def test_newer_patch_replaces_capture_only_when_old_value_matches(self):
        self.assertEqual(cd.against_publisher([11,9,7,5],self.row("7.3i",[9,8,7,6],[11,9,7,5])),"superseded")
        self.assertEqual(cd.against_publisher([12,9,7,5],self.row("7.3i",[9,8,7,6],[11,9,7,5])),"conflict")
    def test_same_or_older_patch(self):
        self.assertEqual(cd.against_publisher([8,7,6,5],self.row("7.3h",[8,7,6,5])),"agrees")
        self.assertEqual(cd.against_publisher([8,7,6,5],self.row("7.3",[9,7,6,5])),"conflict")
        self.assertEqual(cd.against_publisher([8,7,6,5],self.row("3.3",[9,7,6,5])),"older_value_differs")
        self.assertEqual(cd.against_publisher([10,10,10,10],self.row("7.3g",10)),"agrees")
        self.assertEqual(cd.against_publisher([8,7,6,5],self.row("3.3",[8,7,6,5])),"older_value_agrees")
        self.assertEqual(cd.against_publisher([10,10],None),"no_reference")
    def test_inherited(self):
        self.assertEqual(cd.against_inherited([8,7,6,5],[8,7,6,5]),"equal")
        self.assertEqual(cd.against_inherited([10,9.5,9,8.5],[10,9,9,8]),"truncated_in_inherited")
        self.assertEqual(cd.against_inherited([3.8],[4]),"differs")
        self.assertEqual(cd.against_inherited([8,7,6,5],[12]),"differs")
        self.assertEqual(cd.against_inherited([8,7,6,5],None),"absent")
    def test_patch_order(self):
        self.assertLess(cd.patch_key("7.3"),cd.patch_key("7.3a"))
        self.assertLess(cd.patch_key("7.3i"),cd.patch_key("7.10"))
        self.assertIsNone(cd.patch_key("unknown"))


class RosterTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.inputs=cd.inputs(); cls.full=cd.build(cls.inputs); cls.receipt=cd.receipt(cls.full)
    def test_receipt_is_current(self):
        self.assertEqual(self.receipt,cd.load(cd.OUT))
    def test_every_champion_slot_and_row_is_routed(self):
        self.assertEqual(len(self.full["champions"]),144)
        rows=[]
        for c in self.full["champions"]:
            self.assertEqual({s["entity_id"].rsplit("-",1)[1] for s in c["slots"]},set("pqwer"),c["champion"])
            for s in c["slots"]:
                rows+=[f["row_id"] for f in s["fields"].values() if f["row_id"]]+s["unmapped_rows"]
        self.assertEqual(len(rows),1643); self.assertEqual(len(set(rows)),1643)
    def test_publisher_changes_after_capture_are_applied_and_visible(self):
        slot=cd.find(self.full,"ability:seraphine-q")
        f=slot["fields"]["cooldown.by_rank"]
        self.assertEqual((f["captured"],f["reference_value"],f["publisher_state"]),([11,9,7,5],[9,8,7,6],"superseded"))
        self.assertEqual(f["reference_patch"],"7.3i")
        self.assertEqual(cd.find(self.full,"ability:diana-w")["fields"]["shield.base_by_rank"]["reference_value"],[50,80,110,140])
    def test_later_announcement_without_captured_row_is_not_lost(self):
        self.assertIn("damage.bonus_ad_ratio",cd.find(self.full,"ability:ezreal-w")["publisher_only"])
        self.assertIn("damage.monster_multiplier",cd.find(self.full,"ability:fizz-p")["publisher_only"])
    def test_every_recent_champion_change_is_reachable(self):
        seen=set()
        for c in self.full["champions"]:
            seen|={x["claim_id"] for x in c["base_stats"]["publisher_changes"]}
            for s in c["slots"]:
                seen|={x["claim_id"] for x in s["publisher_only"].values()}|{f["claim_id"] for f in s["fields"].values() if f["claim_id"]}
        want={r["claim_id"] for r in self.inputs["changes"] if r["patch"] in cd.RECENT and r["mode"]=="standard_balance"
              and r["entity_id"].split(":")[0] in ("champion","ability")}
        self.assertEqual(want-seen,set())
    def test_base_stat_history_matches_pinned_values(self):
        states=self.receipt["metrics"]["base_stat_checks"]
        self.assertEqual(states.get("differs",0),0); self.assertGreaterEqual(states["matches"],11)
    def test_header_only_cooldown_needs_a_second_source(self):
        bad=cd.find(self.full,"ability:ziggs-e"); self.assertEqual(bad["fields"]["cooldown.by_rank"]["captured"],[159])
        self.assertIsNone(bad["fields"]["cooldown.by_rank"]["reference_value"]); self.assertIn("header_cooldown_needs_review",bad["residuals"])
        self.assertEqual(cd.find(self.full,"ability:ezreal-w")["fields"]["cooldown.by_rank"]["reference_value"],7)
    def test_community_pointers_hold_no_values_and_do_not_close_the_gap(self):
        doc=cd.load(cd.POINTERS); self.assertEqual(len(doc["commit"]),40)
        self.assertTrue(all(isinstance(v,str) and v.split("_")[-1][0]==k[-1] for k,v in doc["matched"].items()))
        self.assertTrue(set(doc["confirmed"])<=set(doc["matched"]))
        slot=cd.find(self.full,"ability:thresh-q")  # the captured percentage is a misread, so the ratio stays open
        self.assertEqual(slot["scaling_sources"],[]); self.assertIn("scaling_ratio_community_pointer_only",slot["residuals"])
    def test_pointer_needs_equal_base_damage(self):
        ability=lambda base:[{"name":"Akali","abilities":[{"id":"akali_q","base":base}]}]
        match=lambda x:cd.match_pointers(self.full,x,[],{})
        captured=cd.find(self.full,"ability:akali-q")["fields"]["damage.base_by_rank"]["captured"]
        self.assertEqual(match(ability(captured))["matched"],{"ability:akali-q":"akali_q"})
        self.assertEqual(match(ability([x+1 for x in captured]))["matched"],{})
    def test_ratio_is_confirmed_only_inside_one_clause(self):
        clause=lambda tokens:[{"numeric_tokens":tokens,"source_ref":"SRC-1","clause_index":"1"}]
        a={"id":"x_q","scaling":{"ap":.6,"totalAD":.65}}
        self.assertEqual(cd.confirm_terms(a,35,clause("5|77|35|65%|60%"))["terms"],{"damage.ap_ratio":.6,"damage.attack_damage_ratio":.65})
        for tokens in ("77|65%|60%","35|60%","35|65%|6%",""): self.assertIsNone(cd.confirm_terms(a,35,clause(tokens)),tokens)
        self.assertIsNone(cd.confirm_terms(a,35,clause("35|65%")+clause("35|60%")))
        self.assertIsNone(cd.confirm_terms({"id":"x_q","scaling":{"targetMaxHP":.6}},35,clause("35|60%")))
        self.assertIsNone(cd.confirm_terms(dict(a,scalingByRank={"ap":[.5,.6]}),35,clause("35|65%|60%")))
    def test_confirmed_ratio_follows_newer_note(self):
        f=cd.find(self.full,"ability:ezreal-q")["fields"]
        self.assertEqual((f["damage.ap_ratio"]["captured"],f["damage.ap_ratio"]["reference_value"],f["damage.attack_damage_ratio"]["reference_value"]),([.3],.4,1.25))
    def test_corki_disagreement_is_kept_open(self):
        self.assertEqual([x["entity_id"] for x in self.receipt["publisher_conflicts"]],["ability:corki-q"])
    def test_no_admission_and_unknowns_stay_open(self):
        self.assertEqual(self.receipt["metrics"]["canonical_admissions"],0)
        self.assertFalse(self.receipt["gameplay_verified"])
        open_slots=[s for c in self.full["champions"] for s in c["slots"] if {"scaling_ratio_unresolved","scaling_percent_captured_stat_unknown"}&set(s["residuals"])]
        self.assertTrue(open_slots)
        self.assertTrue(all(s["scaling_sources"]==[] and s["community_pointer"] is None for s in open_slots))
        self.assertTrue(all(s["residuals"]==sorted(set(s["residuals"])) for c in self.full["champions"] for s in c["slots"]))
    def test_alternate_forms_keep_their_own_limit(self):
        forms=[s for s in cd.champion(self.full,"Jayce")["slots"] if s["form"]]
        self.assertEqual({s["form"] for s in forms},{"cannon","hammer"})
        self.assertTrue(all(f["inherited_state"]=="form_not_separated" for s in forms for f in s["fields"].values() if f["inherited_state"]!="not_applicable"))
        for slot in "qwe":
            self.assertIn("alternate_form_incomplete",cd.find(self.full,"ability:reksai-"+slot)["residuals"])
    def test_acceptance_is_computed(self):
        ok=cd.acceptance(self.full); self.assertTrue(all(ok["checks"].values()),ok); self.assertEqual(ok["state"],"bounded_individual_documentary_review_accepted")
        broken=copy.deepcopy(self.full); broken["champions"].pop()
        self.assertEqual(cd.acceptance(broken)["state"],"incomplete")
        broken=copy.deepcopy(self.full); broken["champions"][0]["slots"][1]["unmapped_rows"].append("ROW-0001")
        self.assertEqual(cd.acceptance(broken)["state"],"incomplete")


if __name__=="__main__":
    unittest.main()
