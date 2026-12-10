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

    def test_parameter_receipts_and_scope(self):
        r=self.d["spell_pair_resolution"]
        self.assertEqual(len(r["parameter_references"]),34)
        self.assertEqual(len({x["id"] for x in r["parameter_references"]}),34)
        self.assertEqual(r["stats"]["exact_target_parameter_references"],1)
        for p in r["pairs"]:
            a,b=p["entities"]
            x=spell_pair_reference(self.d,self.rows,a,b)
            self.assertTrue(x["effect_components"]["first"])
            self.assertTrue(x["effect_components"]["second"])
            self.assertTrue(x["component_questions"])
            self.assertEqual(set(x["parameter_reference_ids"]),{z["id"] for z in x["parameter_references"]})
            self.assertTrue(all(not z["current_interaction_admitted"] for z in x["parameter_references"]))
        h=spell_pair_reference(self.d,self.rows,"spell:heal","spell:heal")
        self.assertEqual(next(z["value"] for z in h["parameter_references"] if z["id"]=="heal_repeat_factor"),.5)
        t=spell_pair_reference(self.d,self.rows,"spell:flash","spell:teleport")
        self.assertEqual(next(z["value"] for z in t["parameter_references"] if z["id"]=="teleport_cooldown_current"),180)
        bad=deepcopy(self.d)
        next(z for z in bad["spell_pair_resolution"]["parameter_references"] if z["id"]=="teleport_cooldown_current")["source_patch"]="7.3g"
        with self.assertRaises(ValueError):
            spell_pair_reference(bad,self.rows,"spell:flash","spell:teleport")

    def test_heal_overlap_policy_unknown(self):
        x=spell_pair_scenario("heal_overlap_comparison",raw_heal=200,missing_health=500,
                              repeat_multiplier=.5,wounds_ratio=.6)["result"]
        self.assertAlmostEqual(x["multiplicative"],40)
        self.assertAlmostEqual(x["strongest_only"],80)
        self.assertEqual(x["additive_reductions"],0)
        self.assertIsNone(x["actual_combination_policy"])

    def test_teleport_boundary_conditional(self):
        a=dict(early_limit=360,allied_structure=False,allied_champion=True,
               allied_ward=False,enemy_inhibitor_area=False)
        for sec,expected in ((359.99,False),(360,True),(361,True)):
            x=spell_pair_scenario("teleport_destination_candidate",elapsed=sec,**a)["result"]
            self.assertEqual(x["conditional_destination_eligible"],expected)
            self.assertIsNone(x["actual_channel_completion"])
        a["enemy_inhibitor_area"]=True
        self.assertFalse(spell_pair_scenario("teleport_destination_candidate",elapsed=400,**a)["result"]["conditional_destination_eligible"])

    def test_smite_upgrade_not_charges(self):
        for n,expected in ((0,600),(7,600),(8,1000),(19,1000),(20,1400),(40,1400)):
            x=spell_pair_scenario("smite_tier_candidate",consumed_stacks=n,first_threshold=8,
                second_threshold=20,base_damage=600,first_damage=1000,second_damage=1400)["result"]
            self.assertEqual(x["conditional_monster_damage"],expected)
            self.assertIsNone(x["actual_cast_charges"])
            self.assertIsNone(x["actual_champion_damage"])
        with self.assertRaises(ValueError):
            spell_pair_scenario("smite_tier_candidate",consumed_stacks=7.5,first_threshold=8,
                second_threshold=20,base_damage=600,first_damage=1000,second_damage=1400)

    def test_new_parameter_lineage(self):
        q=spell_pair_reference(self.d,self.rows,"spell:exhaust","spell:smite")
        params={x["id"]:x for x in q["parameter_references"]}
        self.assertEqual(params["smite_champion_damage_7_1g"]["value"],40)
        self.assertEqual(params["smite_burn_7_3f"]["value"],[18,158])
        self.assertFalse(q["current_admission"])
        q=spell_pair_reference(self.d,self.rows,"spell:barrier","spell:teleport")
        self.assertIn("barrier_duration",q["parameter_reference_ids"])
        self.assertIn("teleport_cooldown_current",q["parameter_reference_ids"])

    def test_exhaust_distinct_damage_channels(self):
        r=spell_pair_scenario("exhaust_component_comparison",champion_cast_damage=40,
            monster_cast_damage=1400,jungle_burn_damage=100,reduction=.4,
            champion_cast_eligible=True,monster_cast_eligible=False,jungle_burn_eligible=True)
        for k,v in (("champion_cast",24),("monster_cast",1400),("jungle_burn",60)):
            self.assertAlmostEqual(r["result"][k],v)
        self.assertIsNone(r["result"]["actual_eligibility"])
        self.assertFalse(r["current_interaction_admitted"])

    def test_shield_expiry_order_candidates(self):
        for t,expected in ((2.49,(30,30)),(2.5,(30,100)),(2.51,(100,100))):
            r=spell_pair_scenario("shield_expiry_comparison",eligible_damage=100,
                shield=70,tick_time=t,expiry_time=2.5)["result"]
            self.assertEqual((r["tick_first_health_damage"],r["expiry_first_health_damage"]),expected)
            self.assertIsNone(r["actual_equal_timestamp_priority"])

    def test_repeat_debuff_policy_candidates(self):
        r=spell_pair_scenario("repeat_debuff_comparison",first_ratio=.4,second_ratio=.4,
            first_remaining=1,second_duration=2.5)["result"]
        self.assertAlmostEqual(r["strongest_only"],.4)
        self.assertAlmostEqual(r["multiplicative"],.64)
        self.assertAlmostEqual(r["additive_capped"],.8)
        self.assertIsNone(r["actual_overlap_policy"])
