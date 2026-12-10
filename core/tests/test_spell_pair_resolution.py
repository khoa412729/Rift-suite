"""Research disposition coverage and conditional arithmetic, not live game tests."""
import unittest
from itertools import combinations_with_replacement
from copy import deepcopy
from tools.check_research_batch import load
from tools.item_rift_scope import spell_pair_reference, spell_pair_scenario

class SpellPairResolutionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.d=load("knowledge/consumer_demand.json")
        cls.rows=load("knowledge/research.json")["records"]

    def test_full_matrix(self):
        r=self.d["spell_pair_resolution"]
        ids=sorted(x["entity_id"] for x in self.d["spell_first_batch"]["inventory"])
        self.assertEqual(r["catalog"],ids)
        expected=set(combinations_with_replacement(ids,2))
        self.assertEqual(len(r["pairs"]),45)
        self.assertEqual({tuple(p["entities"]) for p in r["pairs"]},expected)
        for a,b in expected:
            p=spell_pair_reference(self.d,self.rows,a,b)
            self.assertEqual(p,spell_pair_reference(self.d,self.rows,b,a))
            self.assertIsNone(p["same_player_loadout_legal"])
            self.assertFalse(p["current_admission"])
            self.assertFalse(p["fixture_executed"])
            self.assertIsNone(p["actual_result"])
            self.assertEqual(set(p["contexts"]),{"same_caster","ally","enemy"})

    def test_scope_and_missing_source(self):
        for kw in ({"mode":"aaa_aram"},{"region":"cn"},{"patch":"7.3g"},{"map_name":"howling_abyss"}):
            with self.assertRaises(ValueError):
                spell_pair_reference(self.d,self.rows,"spell:heal","spell:ignite",**kw)
        bad=deepcopy(self.d)
        bad["spell_pair_resolution"]["references"][0]["claim_ids"]=["missing"]
        with self.assertRaises(ValueError):
            spell_pair_reference(bad,self.rows,"spell:heal","spell:heal")

    def test_repeat_heal_comparison(self):
        x=dict(raw_heal=200,missing_health=500,recently_healed=True,repeat_multiplier=.5,wounds_ratio=.6)
        r=spell_pair_scenario("repeat_heal",**x)
        self.assertAlmostEqual(r["result"]["conditional_health_restored"],40)
        self.assertFalse(r["current_interaction_admitted"])
        x["recently_healed"]=False
        self.assertAlmostEqual(spell_pair_scenario("repeat_heal",**x)["result"]["conditional_health_restored"],80)

    def test_shield_tick_conservation(self):
        for d,s in ((100,70),(20,70),(0,10)):
            r=spell_pair_scenario("shield_tick",eligible_damage=d,active_eligible_shield=s)["result"]
            self.assertEqual(r["absorbed"]+r["health_damage"],d)
            self.assertEqual(r["absorbed"]+r["remaining_shield"],s)
            self.assertIsNone(r["actual_tick_eligibility"])

    def test_cleanse_independent_components(self):
        r=spell_pair_scenario("cleanse_components",active_dot=True,active_wounds=True,active_slow=True,
                              active_damage_reduction=True,removes_dot=True,removes_wounds=False,
                              removes_slow=True,removes_damage_reduction=False)["result"]
        self.assertFalse(r["dot"])
        self.assertTrue(r["wounds"])
        self.assertFalse(r["slow"])
        self.assertTrue(r["damage_reduction"])
        self.assertIsNone(r["actual_removal_policy"])

    def test_smite_race_no_server_order(self):
        r=spell_pair_scenario("objective_race",health=1400,first_eligible_damage=1000,
                              second_eligible_damage=1400)["result"]
        self.assertEqual(r["first_then_second_lethal_position"],2)
        self.assertEqual(r["second_then_first_lethal_position"],1)
        self.assertIsNone(r["actual_server_order"])

    def test_invalid_inputs(self):
        for value in (-1,float("nan"),float("inf"),True):
            with self.assertRaises(ValueError):
                spell_pair_scenario("shield_tick",eligible_damage=value,active_eligible_shield=50)
