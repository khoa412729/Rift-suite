import copy
import re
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
        want={r["claim_id"] for r in self.inputs["changes"] if cd.recent(r["patch"]) and r["mode"]=="standard_balance"
              and r["entity_id"].split(":")[0] in ("champion","ability")}
        self.assertEqual(want-seen,set())
    def test_base_stat_history_matches_pinned_values(self):
        states=self.receipt["metrics"]["base_stat_checks"]
        self.assertEqual(states.get("differs",0),0); self.assertGreaterEqual(states["matches"],11)
    def test_header_only_cooldown_needs_a_second_source(self):
        unread=dict(self.inputs,mechanics=dict(self.inputs["mechanics"],reviewed_cooldowns={}))
        bad=cd.find(cd.build(unread),"ability:ziggs-e"); self.assertEqual(bad["fields"]["cooldown.by_rank"]["captured"],[159])
        self.assertIsNone(bad["fields"]["cooldown.by_rank"]["reference_value"]); self.assertIn("header_cooldown_needs_review",bad["residuals"])
        self.assertEqual(cd.find(self.full,"ability:ezreal-w")["fields"]["cooldown.by_rank"]["reference_value"],7)
    def test_reviewed_cooldown_replaces_a_misread_header(self):
        for eid,value in (("ability:ziggs-e",[15]),("ability:senna-w",[11]),("ability:morgana-w",[12])):
            slot=cd.find(self.full,eid); self.assertEqual(slot["fields"]["cooldown.by_rank"]["reference_value"],value,eid)
            self.assertFalse({"header_cooldown_needs_review","cooldown_unresolved"}&set(slot["residuals"]),eid)
        self.assertEqual(cd.find(self.full,"ability:jayce-e","cannon")["fields"]["cooldown.by_rank"]["reference_value"],[14])
        shown_without=cd.find(self.full,"ability:ashe-q")
        self.assertNotIn("cooldown.by_rank",shown_without["fields"]); self.assertEqual(shown_without["residuals"].count("cooldown_unresolved"),0)
    def test_community_pointers_hold_no_values_and_do_not_close_the_gap(self):
        doc=cd.load(cd.POINTERS); self.assertEqual(len(doc["commit"]),40)
        self.assertTrue(all(isinstance(v,str) and v.split("_")[-1][0]==k[-1] for k,v in doc["matched"].items()))
        self.assertTrue(set(doc["confirmed"])<=set(doc["matched"]))
        self.assertNotIn("ability:thresh-q",doc["confirmed"])  # misread percentage in the clause table: a pointer alone settles nothing
        self.assertEqual(cd.find(self.full,"ability:thresh-q")["scaling_sources"],["owner_capture_note"])
    def test_confirmed_ratio_agrees_with_the_reviewed_note(self):
        label={"damage.ap_ratio":r"AP\b","damage.bonus_ad_ratio":"AD cộng thêm","damage.attack_damage_ratio":r"AD\b(?! cộng thêm)"}
        for eid,entry in cd.load(cd.POINTERS)["confirmed"].items():
            text=self.inputs["mechanics"]["notes"][eid]["text"]
            for field,value in entry["terms"].items():
                shown=format(round(value*100,4),"g").replace(".",",")
                self.assertRegex(text,r"(?<![\d,])"+re.escape(shown)+"% "+label[field],eid)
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
        open_notes={cd.note_key(s) for c in self.full["champions"] for s in c["slots"] if "capture_leaves_a_question" in s["residuals"]}
        answered=set(self.inputs["mechanics"]["supplements"]["notes"])
        self.assertEqual(open_notes,{k for k,v in self.inputs["mechanics"]["notes"].items() if v.get("open")}-answered); self.assertIn("ability:zoe-q",open_notes)
        self.assertFalse(any("owner_capture_note" in cd.find(self.full,*(k.split("|")+[None])[:2])["scaling_sources"] for k in open_notes))
        self.assertTrue(all(s["residuals"]==sorted(set(s["residuals"])) for c in self.full["champions"] for s in c["slots"]))
    def test_alternate_forms_keep_their_own_limit(self):
        forms=[s for s in cd.champion(self.full,"Jayce")["slots"] if s["form"]]
        self.assertEqual({s["form"] for s in forms},{"cannon","hammer"})
        self.assertTrue(all(f["inherited_state"]=="form_not_separated" for s in forms for f in s["fields"].values() if f["inherited_state"]!="not_applicable"))
        only_captures=dict(self.inputs,mechanics=dict(self.inputs["mechanics"],supplements=dict(self.inputs["mechanics"]["supplements"],alternate_forms={})))
        full=cd.build(only_captures)
        for slot in "qwe": self.assertIn("alternate_form_incomplete",cd.find(full,"ability:reksai-"+slot)["residuals"])
    def test_acceptance_is_computed(self):
        ok=cd.acceptance(self.full); self.assertTrue(all(ok["checks"].values()),ok); self.assertEqual(ok["state"],"bounded_individual_documentary_review_accepted")
        broken=copy.deepcopy(self.full); broken["champions"].pop()
        self.assertEqual(cd.acceptance(broken)["state"],"incomplete")
        broken=copy.deepcopy(self.full); broken["champions"][0]["slots"][1]["unmapped_rows"].append("ROW-0001")
        self.assertEqual(cd.acceptance(broken)["state"],"incomplete")


class MechanicsTests(unittest.TestCase):
    """Reviewed notes hold for the captured patch only; a newer official change must be written over them."""
    @classmethod
    def setUpClass(cls):
        cls.inputs=cd.inputs(); cls.full=cd.build(cls.inputs); cls.doc=cls.inputs["mechanics"]
    def newer(self,entity,patch="8.0",mode="standard_balance"):
        row={"id":"x","claim_id":"x","entity_id":entity,"field":"damage.ap_ratio","patch":patch,"mode":mode,"before":1,"after":2}
        return dict(self.inputs,changes=self.inputs["changes"]+[row])
    def test_every_captured_slot_has_exactly_one_note(self):
        self.assertEqual(sorted(self.doc["notes"]),sorted(cd.note_key(s) for c in self.full["champions"] for s in c["slots"]))
        for key,note in self.doc["notes"].items():
            self.assertTrue(note["text"].endswith((".","!")) and note["tags"],key); self.assertTrue(set(note["tags"])<=set(self.doc["tags"]),key)
    def test_sub_abilities_belong_to_their_slot(self):
        self.assertTrue(all(cd.parent(k.split("|")[0])==k.split("|")[0] for k in self.doc["notes"]))
        self.assertEqual([cd.parent(e) for e in ("ability:reksai-q-burrowed","ability:hwei-qe","champion:ahri")],["ability:reksai-q","ability:hwei-q",None])
    def test_private_capture_material_stays_out(self):
        raw=(cd.ROOT/cd.MECHANICS).read_text(encoding="utf-8")
        self.assertNotRegex(raw,r"google\.com|{\?}"); self.assertEqual(set(re.findall(r"https?://[^/]+",raw)),{"https://wrpocket.app"})
        self.assertFalse([w for w in re.findall(r"[A-Za-z0-9_-]{25,}",raw) if re.search(r"\d",w) and re.search(r"[A-Z]",w)])
    def test_every_change_after_the_capture_is_written_over_the_note(self):
        self.assertEqual(cd.stale_notes(self.inputs),[])
        want={c["claim_id"] for c in self.inputs["changes"] if c["patch"]=="7.3i" and c["mode"]=="standard_balance" and c["entity_id"].startswith("ability:")}
        self.assertEqual({i for u in self.doc["updates"].values() for i in u["claim_ids"]},want); self.assertEqual(len(want),14)
    def test_current_note_uses_the_newer_patch(self):
        old,new=self.doc["notes"]["ability:ezreal-w"]["text"],cd.current_note(self.inputs,"ability:ezreal-w")
        self.assertIn("+60% AD cộng thêm, +75% AP",old); self.assertIn("+85% AD cộng thêm, +90% AP",new["text"]); self.assertEqual(new["patch"],"7.3i")
        self.assertEqual(cd.current_note(self.inputs,"ability:ahri-q"),dict(self.doc["notes"]["ability:ahri-q"],patch="7.3h"))
    def test_later_patch_makes_the_note_outdated_until_reviewed(self):
        for entity in ("ability:ahri-q","ability:ezreal-w"): self.assertEqual(cd.stale_notes(self.newer(entity)),[entity])
        self.assertEqual(cd.stale_notes(self.newer("ability:reksai-q-burrowed")),["ability:reksai-q"])
        self.assertEqual(cd.stale_notes(self.newer("ability:jayce-q")),["ability:jayce-q|cannon","ability:jayce-q|hammer"])
        self.assertEqual(cd.stale_notes(self.newer("ability:ahri-q",mode="aaa_aram")),[]); self.assertEqual(cd.stale_notes(self.newer("ability:ahri-q",patch="7.3h")),[])
        full=cd.build(self.newer("ability:ahri-q")); self.assertFalse(cd.acceptance(full)["checks"]["mechanics_cover_newest_patch"]); self.assertEqual(cd.acceptance(full)["state"],"incomplete")
    def test_recent_means_after_the_pinned_pack(self):
        self.assertEqual([p for p in ("7.3","7.3g","7.3h","7.3i","8.0","unknown") if cd.recent(p)],["7.3h","7.3i","8.0"])
    def test_current_base_stats_apply_published_changes(self):
        stat=lambda name:cd.champion(self.full,name)["base_stats"]["current"]
        self.assertEqual(stat("Fizz")["armor"],[34,5]); self.assertEqual(stat("Viego")["ad"][0],64); self.assertEqual(stat("Hwei")["hp"][0],600)
        self.assertEqual(stat("Ziggs")["armor"][1],5); self.assertEqual(stat("Alistar")["ms"],345); self.assertEqual(stat("Tristana")["attack_range"],575)
        self.assertEqual(stat("Ahri")["hp"],self.inputs["pack"]["stats"]["Ahri"]["hp"]); self.assertEqual(self.inputs["pack"]["stats"]["Fizz"]["armor"][0],30)
    def test_community_answer_closes_only_a_question_the_capture_left_open(self):
        extra=self.doc["supplements"]; self.assertTrue(all(self.doc["notes"][k].get("open") for k in extra["notes"]))
        note=cd.current_note(self.inputs,"ability:gwen-w"); self.assertEqual((note["patch"],note["source"]),("7.3i","wrpocket")); self.assertNotIn("open",note)
        slot=cd.find(self.full,"ability:gwen-w"); self.assertNotIn("capture_leaves_a_question",slot["residuals"]); self.assertEqual(slot["scaling_sources"][-1],"community_reference")
        for k,v in extra["notes"].items():
            numbers=lambda t:set(re.findall(r"\d+(?:,\d+)?",t))
            self.assertLessEqual(numbers(v)-numbers(self.doc["notes"][k]["text"]),{"100"} if k=="ability:gwen-q" else set(),k)
    def test_community_answer_goes_stale_like_a_capture(self):
        self.assertEqual(cd.stale_notes(self.newer("ability:gwen-w")),["ability:gwen-w"])
    def test_burrowed_reksai_is_separate_and_agrees_with_riot(self):
        for s in "qwe":
            slot=cd.find(self.full,"ability:reksai-"+s); self.assertTrue(slot["alternate_form"]["text"]); self.assertNotIn("alternate_form_incomplete",slot["residuals"])
        ref={r["field"]:r["after"] for r in self.inputs["changes"] if r["entity_id"]=="ability:reksai-q-burrowed" and r["patch"]=="7.3h"}
        q=cd.find(self.full,"ability:reksai-q"); self.assertEqual(q["alternate_form"]["by_rank"]["damage"],ref["damage.base_by_rank"]); self.assertIn("+30% AD cộng thêm",q["alternate_form"]["text"])
        self.assertEqual(q["fields"]["cooldown.by_rank"]["reference_value"],[3.5,3,2.5,2]); self.assertIsNone(cd.find(self.full,"ability:ahri-q")["alternate_form"])
    def test_attack_speed_is_known_for_every_champion(self):
        speed={c["champion"]:c["base_stats"]["current"]["attack_speed"] for c in self.full["champions"]}
        self.assertEqual({n for n,v in speed.items() if v["source"]=="wrpocket"},{"Hwei","Rek'Sai","Sylas"})
        for name,first,last in (("Xayah",.803,1.079),("Ambessa",.8,.905),("Kayn",.804,.973),("Tristana",.812,1.006),("Rek'Sai",.75,.925)):  # read on 7.3i from an independent site
            self.assertAlmostEqual(speed[name]["level_1"],first,delta=.0011,msg=name); self.assertAlmostEqual(speed[name]["level_15"],last,delta=.0011,msg=name)
    def test_attack_range_is_reported_only_where_documented(self):
        known=cd.receipt(self.full)["metrics"]["attack_range_known"]
        self.assertEqual(known,["champion:garen","champion:master-yi","champion:tristana","champion:vayne"]); self.assertNotIn("attack_range",cd.champion(self.full,"Ahri")["base_stats"]["current"])


if __name__=="__main__":
    unittest.main()
