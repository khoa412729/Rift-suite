"""Cross-domain reference arithmetic; synthetic inputs, not gameplay validation."""
import unittest
from copy import deepcopy
from tools.check_research_batch import load
from tools.item_rift_scope import combat_resolution_references, combat_resolution_lookup, combat_resolution_scenario as scenario


class CombatResolutionTests(unittest.TestCase):
    def test_reference_scope_and_provenance(self):
        d=load("knowledge/consumer_demand.json")
        rows=load("knowledge/research.json")["records"]
        r=combat_resolution_references(d,rows)
        self.assertEqual(len(r["rules"]),37)
        self.assertEqual(len(r["hypotheses"]),10)
        self.assertEqual({x["family"] for x in r["rules"]+r["hypotheses"]},
                         {"attack","resistance","damage","stacking","sustain"})
        self.assertFalse(r["runtime_activation_allowed"])
        for k,v in (("map","howling_abyss"),("current_rules_admitted",1),("target_patch","7.4")):
            bad=deepcopy(d)
            bad["combat_resolution"][k]=v
            with self.assertRaises(ValueError):
                combat_resolution_references(bad,rows)
        bad=deepcopy(d)
        bad["combat_resolution"]["rules"][0]["claim_ids"]=["missing"]
        with self.assertRaises(ValueError):
            combat_resolution_references(bad,rows)

    def val(self,key,**x):
        r=scenario(key,**x)
        self.assertFalse(r["current_interaction_admitted"])
        self.assertFalse(r["runtime_activation_allowed"])
        return r["result"]

    def test_resistance_order_candidates(self):
        x=self.val("resistance_candidate",base_resistance=100,flat_reduction=20,
                   percent_reduction=.25,percent_penetration=.30,flat_penetration=10)
        self.assertAlmostEqual(x["flat_reduction_first_shared"],60)
        self.assertAlmostEqual(x["flat_reduction_first_effective"],32)
        self.assertAlmostEqual(x["percent_reduction_first_effective"],28.5)
        self.assertIsNone(x["actual_order"])
        neg=self.val("resistance_candidate",base_resistance=10,flat_reduction=30,
                     percent_reduction=.25,percent_penetration=.30,flat_penetration=10)
        self.assertEqual(neg["flat_reduction_first_effective"],-20)
        self.assertIsNone(neg["negative_resistance_game_rule"])

    def test_crit_eligibility(self):
        for eligible,crit,expected in ((True,True,200),(True,False,100),(False,True,100)):
            self.assertEqual(self.val("crit_component",raw=100,multiplier=2,
                                      eligible=eligible,critical=crit)["conditional_raw"],expected)

    def test_attack_frequency_not_event_count(self):
        r=self.val("attack_frequency",base=.7,ratio=.65,bonus=4,cap=3)
        self.assertAlmostEqual(r["uncapped"],3.3)
        self.assertEqual(r["conditional_capped"],3)
        self.assertIsNone(r["actual_attack_count"])

    def test_on_hit_counter_and_limit(self):
        args=dict(basic_hits=3,extra_on_hits=2,period=3,starting_counter=2,ready_limit=1)
        a=self.val("eligible_proc_count",eligible_counter_events=3,**args)
        b=self.val("eligible_proc_count",eligible_counter_events=5,**args)
        self.assertEqual(a["basic_attack_events"],3)
        self.assertEqual(a["on_hit_events"],5)
        self.assertEqual(a["due_if_eligible"],1)
        self.assertEqual(b["due_if_eligible"],2)
        self.assertEqual(b["conditional_proc_limit"],1)
        self.assertIsNone(b["actual_recursive_procs"])
        with self.assertRaises(ValueError):
            scenario("eligible_proc_count",eligible_counter_events=6,**args)

    def test_reduction_policy_comparison(self):
        r=self.val("modifier_comparison",raw=100,first=.4,second=.3)
        self.assertAlmostEqual(r["strongest_reduction"],60)
        self.assertAlmostEqual(r["additive_reduction"],30)
        self.assertAlmostEqual(r["multiplicative_reduction"],42)
        self.assertAlmostEqual(r["multiplicative_amplification"],182)
        self.assertIsNone(r["actual_stack_policy"])

    def test_defer_shield_conservation(self):
        for d,s,r in ((100,40,.3),(100,120,.3),(0,40,.3),(100,40,0)):
            out=self.val("shield_defer_comparison",eligible_damage=d,eligible_shield=s,defer_ratio=r)
            for k in ("shield_first","defer_first"):
                self.assertAlmostEqual(sum(out[k].values()),d)
                self.assertTrue(all(v>=0 for v in out[k].values()))
            self.assertIsNone(out["actual_order"])
        self.assertAlmostEqual(self.val("shield_defer_comparison",eligible_damage=100,
                               eligible_shield=40,defer_ratio=.3)["shield_first"]["deferred"],18)

    def test_heal_and_lifesteal(self):
        r=self.val("healing_component",raw_heal=100,amp_multiplier=1.2,reduction=.5,missing_health=40)
        self.assertEqual(r["conditional_health_restored"],40)
        self.assertEqual(r["conditional_overheal"],20)
        self.assertEqual(self.val("lifesteal_component",eligible_damage_basis=100,ratio=.1,
                                  eligible=False)["conditional_raw_heal"],0)

    def test_invalid_values_fail_closed(self):
        for x in (-1,float("nan"),float("inf"),True):
            with self.assertRaises(ValueError):
                scenario("crit_component",raw=x,multiplier=2,eligible=True,critical=True)
        with self.assertRaises(ValueError):
            scenario("modifier_comparison",raw=100,first=1.1,second=.3)
        with self.assertRaises(ValueError):
            scenario("unreviewed")

    def test_resistance_damage_curve_hypotheses(self):
        for negative,true_damage,expected in ((False,False,50),(True,False,150),(False,True,100)):
            out=self.val("resistance_damage_candidate",raw=100,resistance_magnitude=100,
                         negative_resistance=negative,true_damage=true_damage)
            self.assertAlmostEqual(out["conditional_resolved_damage"],expected)
            self.assertIsNone(out["actual_damage"])

    def test_bounded_shared_shred_reference(self):
        out=self.val("bounded_stack_candidate",existing_stacks=2,eligible_new_stacks=4,
                     cap=4,amount_per_stack=.075)
        self.assertEqual(out["conditional_stacks"],4)
        self.assertAlmostEqual(out["conditional_modifier"],.3)
        self.assertIsNone(out["actual_same_hit_modifier"])
        with self.assertRaises(ValueError):
            scenario("bounded_stack_candidate",existing_stacks=5,eligible_new_stacks=0,
                     cap=4,amount_per_stack=.075)

    def test_exact_source_lookup_and_cross_scope(self):
        d=load("knowledge/consumer_demand.json")
        records=load("knowledge/research.json")["records"]
        def get(p, **kw):
            return combat_resolution_lookup(d,records,p,**kw)
        self.assertEqual([r["id"] for r in get("7.3h")["references"]], ["bork_delta"])
        for kwargs in ({"mode":"ranked"},{"map_name":"howling_abyss"},{"region":"cn"},{"mode":"aaa_aram"}):
            self.assertEqual(get("7.3",**kwargs)["references"], [])
            self.assertEqual(get("7.3",**kwargs)["hypotheses"], [])
        self.assertIsNone(get("7.3")["global_order"])
        self.assertEqual(get("7.3h",entity="ability:yasuo-r")["state"], "no_exact_scope")
        row=get("7.2",entity="ability:yasuo-r")["references"][0]
        self.assertEqual(row["parameters"]["basis"],"bonus_armor")

    def test_bonus_armor_penetration_basis(self):
        r=self.val("bonus_armor_pen_candidate",reduced_base_armor=80,reduced_bonus_armor=120,
                   bonus_pen=.55,total_pen=.3,flat_pen=10)
        self.assertAlmostEqual(r["conditional_effective_armor"],83.8)
        self.assertAlmostEqual(r["incorrect_total_basis_comparison"],53)
        self.assertIsNone(r["actual_order"])
        zero=self.val("bonus_armor_pen_candidate",reduced_base_armor=80,reduced_bonus_armor=0,
                      bonus_pen=.55,total_pen=0,flat_pen=0)
        self.assertEqual(zero["conditional_effective_armor"],80)

    def test_redirect_defer_partition(self):
        r=self.val("redirect_defer_comparison",eligible_damage=1000,redirect_ratio=.12,defer_ratio=.3)
        self.assertAlmostEqual(r["redirect_first"]["redirected"],120)
        self.assertAlmostEqual(r["redirect_first"]["deferred"],264)
        self.assertAlmostEqual(r["defer_first"]["redirected"],84)
        self.assertAlmostEqual(r["defer_first"]["deferred"],300)
        for k in ("redirect_first","defer_first"):
            self.assertAlmostEqual(sum(r[k].values()),1000)
        self.assertIsNone(r["actual_recipient_damage"])

    def test_new_reference_boundaries(self):
        d=load("knowledge/consumer_demand.json")["combat_resolution"]
        by={x["id"]:x for x in d["rules"]}
        self.assertTrue(by["force_of_nature"]["parameters"]["old_percent_reduction_removed"])
        self.assertEqual(by["helia_ardent"]["parameters"]["basis"],"pre_mitigation")
        self.assertTrue(by["kraken_yunara"]["parameters"]["yunara_q_spread_eligible"])
        self.assertTrue(by["serpent_first_application"]["parameters"]["existing_shield_on_first_application"])
        self.assertTrue(all(not x["current_admission"] for x in d["rules"]))
