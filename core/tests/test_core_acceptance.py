import copy
import unittest
from tools.core_acceptance import evaluate,inputs


class CoreAcceptanceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data=inputs(); cls.result=evaluate(cls.data)
    def states(self,data=None):
        return {k:v["state"] for k,v in evaluate(data or self.data)["phases"].items()}
    def test_recorded_state_is_the_computed_state(self):
        self.assertEqual(self.data["active"]["core_documentary_status"]["phases"],self.states())
        self.assertEqual(self.data["active"]["core_documentary_status"]["whole_core"],self.result["whole_core"])
    def test_core_is_not_called_complete_while_a_phase_is_open(self):
        self.assertEqual(self.states()["other_champions_with_items_runes_spells"],"not_started")
        self.assertEqual(self.result["whole_core"],"partial")
        self.assertFalse(self.result["gameplay_verified"]); self.assertEqual(self.result["release"],"BLOCKED")
    def test_map_acceptance_fails_when_evidence_is_missing(self):
        for change in (lambda m:m["owner_rows"][0]["source_indices"].pop(),
                       lambda m:m["owner_rows"][0].update(field_occurrences=0),
                       lambda m:m["residual_identity_review"]["metrics"].update(untriaged=1),
                       lambda m:m["map_actor_formula_followup"]["metrics"].update(nominal=819)):
            data=copy.deepcopy(self.data); change(data["active"]["map_elements_phase"])
            self.assertEqual(self.states(data)["map_elements"],"incomplete")
    def test_missing_patch_or_champion_review_is_visible(self):
        data=copy.deepcopy(self.data); data["calendar"]["versions"].pop(); self.assertEqual(self.states(data)["patch_history"],"incomplete")
        data=copy.deepcopy(self.data); data["champions"]["acceptance"]["state"]="incomplete"; self.assertEqual(self.states(data)["champions_individual"],"incomplete")
    def test_open_items_stay_listed(self):
        p=self.result["phases"]
        self.assertGreater(p["map_elements"]["open"]["element_pairs_not_reviewed"],0)
        self.assertGreater(p["champions_individual"]["open"]["capture_leaves_a_question"],0)


if __name__=="__main__":
    unittest.main()
