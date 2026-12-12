import unittest
from tools.check_research_batch import load
from tools.item_rift_scope import select
from tools.field_types import validate_field

class ItemRiftScopeTests(unittest.TestCase):
    def setUp(self):
        self.receipt = load("knowledge/consumer_demand.json")["item_rift_scope"]
        self.rows = load("knowledge/research.json")["records"][:self.receipt["ledger_after"]]

    def test_review_inventory(self):
        b = self.receipt
        self.assertEqual([r["id"] for r in self.rows[b["ledger_before"]:]], b["added_claim_ids"])
        by_id = {r["id"]: r for r in self.rows}
        self.assertEqual(len(b["catalog_ids"]), 175)
        for cid, review in b["reviewed_claims"].items():
            r = by_id[cid]
            self.assertEqual((r["domain"], r["mode"], r["source_id"]), ("item", "standard_balance", "riot_global"))
            self.assertEqual(review["map"], "summoners_rift")
            for k in ("entity_id", "patch", "field", "source_locator"):
                self.assertEqual(review[k], r[k])
            self.assertIn(b["aliases"].get(r["entity_id"], r["entity_id"]), b["catalog_ids"])
            validate_field(r)
        self.assertEqual(len(b["reviewed_claims"]), b["stats"]["reviewed_standard_rift_claims"])
        self.assertEqual(b["stats"]["exact_ranked_admissions"], 0)
        for r in self.rows[b["ledger_before"]:]:
            self.assertIn(r["id"], b["reviewed_claims"])

    def test_redemption_patch_and_mode_isolation(self):
        def get(p, f=None):
            return select(self.rows, self.receipt, "item:redemption", p, f)
        old = get("7.0", "effect.salvation_periodic_heal")
        self.assertEqual(len(old["records"]), 1)
        self.assertEqual(old["records"][0]["review"]["variant"], "periodic_rift")
        active = get("7.2", "effect.delay")
        self.assertEqual(active["records"][0]["record"]["value"], 2.5)
        self.assertEqual(active["records"][0]["review"]["variant"], "active_rift")
        self.assertFalse(get("7.2", "effect.salvation_periodic_heal")["records"])
        self.assertFalse(get("7.3g")["records"])
        self.assertIsNone(active["canonical_value"])
        for mode in ("aram", "aaa_aram", "arena", "turbocharged_rift", "ranked", "unspecified"):
            with self.assertRaises(ValueError):
                select(self.rows, self.receipt, "item:redemption", "7.2", mode=mode)
        with self.assertRaises(ValueError):
            select(self.rows, self.receipt, "item:redemption", "7.2", map_id="howling_abyss")

    def test_same_name_adventure_and_unreviewed_rows_never_leak(self):
        r = next(r for r in self.rows if r["id"] == "assetdepth-7.2-item-redemption-effect-delay-20261209")
        for bad in (dict(r, mode="aaa_aram"), dict(r, id="synthetic-unreviewed"), dict(r, patch="7.3g"), dict(r, source_locator="https://example.org")):
            res = select([bad], self.receipt, "item:redemption", bad["patch"])
            self.assertFalse(res["records"])
        for item in ("item:diadem-of-songs", "item:whispering-circlet", "item:warmog-s-armor"):
            self.assertFalse(select(self.rows, self.receipt, item, "7.3g")["records"])

    def test_identity_alias_without_duplicate_values(self):
        out = select(self.rows, self.receipt, "item:guinsoo-s-rageblade", "7.3", "effect.on_hit_magic_damage")
        self.assertEqual([r["record"]["value"] for r in out["records"]], [30])
        self.assertFalse(out["runtime_activation_allowed"])

    def test_followup_partition_and_exact_patch(self):
        from collections import Counter
        from tools.item_rift_scope import current_receipt
        demand = load("knowledge/consumer_demand.json")
        follow = demand["item_rift_scope_followup"]
        pending = {r["id"] for r in self.rows if r["domain"] == "item" and r["mode"] == "standard_balance" and r["id"] not in self.receipt["reviewed_claims"]}
        self.assertEqual(len(pending), 769)
        self.assertEqual(pending, set(follow["dispositions"]))
        self.assertEqual(dict(Counter(follow["dispositions"].values())), follow["counts"])
        self.assertEqual({cid for cid, state in follow["dispositions"].items() if state == "reviewed_standard_section"}, set(follow["reviewed_claims"]) & pending)
        all_rows = load("knowledge/research.json")["records"]
        receipt = current_receipt(demand)
        by_id = {r["id"]: r for r in all_rows}
        for cid, review in follow["reviewed_claims"].items():
            row = by_id[cid]
            self.assertEqual((row["domain"],row["mode"],row["region"],row["source_id"]),("item","standard_balance","global","riot_global"))
            for k in ("entity_id","patch","field","source_locator"):
                self.assertEqual(review[k],row[k])
            validate_field(row)
        self.assertEqual(len(follow["catalog_candidates"]),177)
        self.assertTrue(all(c["current_shop_legal"] is None for c in follow["catalog_candidates"]))
        out = select(all_rows, receipt, "item:blade-of-the-ruined-king", "7.3h", "effect.target_current_health_ratio_melee")
        self.assertEqual([r["record"]["value"] for r in out["records"]],[0.09])
        self.assertIsNone(out["canonical_value"])
        self.assertFalse(out["runtime_activation_allowed"])

    def test_historical_numeric_receipt(self):
        demand = load("knowledge/consumer_demand.json")
        follow = demand["item_rift_scope_followup"]
        batch = follow["historical_review_batch"]
        by_id = {r["id"]: r for r in load("knowledge/research.json")["records"]}
        self.assertEqual(len(batch["numeric_checks"]), 31)
        self.assertEqual(len(set(batch["added_claim_ids"])), len(batch["added_claim_ids"]))
        for check in batch["numeric_checks"]:
            row = by_id[check["claim_id"]]
            for key in ("patch", "entity_id", "field", "value", "source_locator"):
                self.assertEqual(row[key], check[key])
            self.assertIn(row["id"], batch["added_claim_ids"])
            self.assertEqual(follow["dispositions"][row["id"]], "reviewed_standard_section")
        self.assertFalse(batch["current_patch_carry_forward"])
        self.assertFalse(batch["runtime_activation_allowed"])

    def test_second_historical_batch_references(self):
        follow = load("knowledge/consumer_demand.json")["item_rift_scope_followup"]
        batch = follow["historical_review_batch_2"]
        by_id = {r["id"]: r for r in load("knowledge/research.json")["records"]}
        self.assertEqual(len(batch["formula_and_interaction_references"]), 8)
        self.assertFalse(set(batch["added_claim_ids"]) & set(follow["historical_review_batch"]["added_claim_ids"]))
        for formula in batch["formula_and_interaction_references"]:
            self.assertTrue(formula["claim_ids"])
            for cid in formula["claim_ids"]:
                self.assertIn(cid, batch["added_claim_ids"])
                self.assertEqual(follow["dispositions"][cid], "reviewed_standard_section")
                for key in ("entity_id", "patch", "source_locator"):
                    self.assertEqual(by_id[cid][key], formula[key])
        self.assertFalse(batch["current_patch_carry_forward"])
        self.assertFalse(batch["runtime_activation_allowed"])

    def test_third_historical_scope_disposition_and_formula_catalog(self):
        from collections import Counter
        demand = load('knowledge/consumer_demand.json')
        f = demand['item_rift_scope_followup']
        batch = f['historical_review_batch_3']
        self.assertEqual(batch['input_pending'], 219)
        self.assertEqual(len(batch['added_claim_ids']), 211)
        self.assertEqual(len(batch['exclusions']), 8)
        self.assertEqual(batch['remaining_pending'], 0)
        self.assertFalse(any(s.startswith('pending') for s in f['dispositions'].values()))
        self.assertEqual(Counter(f['dispositions'].values()), f['counts'])
        reviews = {**demand['item_rift_scope']['reviewed_claims'], **f['reviewed_claims']}
        rows = {r['id']: r for r in load('knowledge/research.json')['records']}
        for cid in batch['added_claim_ids']:
            self.assertIn(cid, reviews)
        for cid in batch['exclusions']:
            self.assertNotIn(cid, reviews)
        cat = f['formula_catalog_7_3h']
        self.assertEqual(len(cat['rows']), 177)
        self.assertEqual(len({r['entity_id'] for r in cat['rows']}), 177)
        self.assertEqual(Counter(r['formula_status'] for r in cat['rows']), cat['counts'])
        self.assertEqual(sum(len(r['exact_patch_claim_ids']) for r in cat['rows']), 3)
        for r in cat['rows']:
            self.assertIsNone(r['current_shop_legal'])
            self.assertIsNone(r['current_complete_formula'])
            for cid in r['exact_patch_claim_ids']:
                self.assertEqual(rows[cid]['patch'], '7.3h')
            for cid in r['historical_claim_ids']:
                self.assertNotEqual(rows[cid]['patch'], '7.3h')
        for formula in cat['normalized_formula_references']:
            self.assertFalse(formula['complete'])
            for cid in formula['claim_ids']:
                self.assertIn(cid, reviews)
                self.assertEqual(rows[cid]['patch'], formula['patch'])
                self.assertEqual(rows[cid]['entity_id'], formula['entity_id'])
        interaction = f['interaction_resolution_7_3h']
        self.assertEqual(len(interaction['historical_purchase_family_reference']), 8)
        self.assertTrue(all(not r['current_confirmed'] for r in interaction['historical_purchase_family_reference']))
        self.assertEqual(interaction['current_interaction_rules_admitted'], 0)
        self.assertFalse(cat['runtime_activation_allowed'])
        self.assertFalse(interaction['runtime_activation_allowed'])

    def test_completion_reference_arithmetic(self):
        from tools.item_rift_scope import evaluate_reference as ev
        def val(key, name, **kwargs):
            r = ev(key, **kwargs)
            self.assertFalse(r["runtime_activation_allowed"])
            self.assertFalse(r["current_gameplay_verified"])
            return r["result"][name]
        self.assertAlmostEqual(val("bork_melee","raw_physical",target_current_health=1000,monster=False),90)
        self.assertEqual(val("bork_melee","raw_physical",target_current_health=10,monster=False),15)
        self.assertEqual(val("bork_melee","raw_physical",target_current_health=5000,monster=True),100)
        self.assertAlmostEqual(val("luden","primary_magic",ap=100,secondary_count=0),208.5)
        self.assertAlmostEqual(val("luden","primary_magic",ap=100,secondary_count=5),89)
        self.assertAlmostEqual(val("dusk_and_dawn","raw_magic",base_ad=100,ap=200,bonus_health=500),95)
        self.assertAlmostEqual(val("dusk_and_dawn","raw_heal",base_ad=100,ap=200,bonus_health=500),35)
        self.assertAlmostEqual(val("fimbulwinter","raw_shield",max_mana=1000,multiple=True,ranged=True),148.5)
        self.assertAlmostEqual(val("sunfire","raw_magic_per_tick",bonus_health=1000,monster=True),45.5)
        self.assertAlmostEqual(val("guinsoo","item_attack_speed_ratio",stacks=4),.57)
        self.assertAlmostEqual(val("bloodletter","target_mr_reduction_ratio",stacks=4),.30)
        self.assertAlmostEqual(val("unending_despair","raw_heal",max_health=3000,damage_dealt=50),125)
        for key, args in (("luden",dict(ap=10,secondary_count=6)),("guinsoo",dict(stacks=5)),("bork_melee",dict(target_current_health=-1,monster=False)),("bork_melee",dict(target_current_health=100,monster=1))):
            with self.assertRaises(ValueError):
                ev(key, **args)

    def test_completion_projection_and_historical_purchase_boundary(self):
        from tools.item_rift_scope import current_receipt, latest_field_candidates, historical_purchase_conflicts
        from collections import Counter
        d = load("knowledge/consumer_demand.json")
        c = d["item_rift_scope_followup"]["completion_7_3h"]
        self.assertEqual(len(c["catalog"]["rows"]),177)
        self.assertTrue(all(r["current_shop_legal"] is None for r in c["catalog"]["rows"]))
        self.assertEqual(len(c["additional_publisher_references"]),5)
        self.assertEqual(len(c["formula_references"]),12)
        rows = latest_field_candidates(load("knowledge/research.json")["records"],current_receipt(d))
        counts = Counter(r["status"] for r in rows)
        self.assertEqual(len(rows),c["field_projection"]["groups"])
        self.assertEqual(counts["conflict"],c["field_projection"]["conflicts"])
        self.assertEqual(counts["exact_patch_reference"],c["field_projection"]["exact"])
        self.assertTrue(all(r["canonical_value"] is None for r in rows))
        ids = ["item:trinity-force","item:lich-bane"]
        self.assertEqual(historical_purchase_conflicts(d,ids,"7.0")["conflicts"][0]["family"],"spellblade")
        self.assertIsNone(historical_purchase_conflicts(d,ids,"7.3h")["conflicts"])
        self.assertEqual(historical_purchase_conflicts(d,["item:manamune","item:muramana"],"7.0")["conflicts"],[])
        self.assertEqual(c["current_complete_formulas_admitted"],0)
        self.assertFalse(c["runtime_activation_allowed"])

    def test_completion_delta_chain_and_semantic_aliases(self):
        from tools.item_rift_scope import _comparison_value, evaluate_reference as ev
        d = load("knowledge/consumer_demand.json")["item_rift_scope_followup"]["completion_7_3h"]
        rows = d["patch_delta_receipt"]["records"]
        self.assertEqual(len(rows),52)
        self.assertTrue(all(r["map"] == "summoners_rift" and not r["current_admission"] for r in rows))
        self.assertEqual(set(r["patch"] for r in rows),{"7.3a","7.3b","7.3d","7.3f","7.3g","7.3h"})
        self.assertEqual(_comparison_value({"variable":"ap"}),{"variable":"ability_power"})
        self.assertNotEqual(_comparison_value({"variable":"bonus_ap"}),{"variable":"ability_power"})
        self.assertFalse(ev("collector",previous_executions=0,target_remaining_ratio=.05)["result"]["below_threshold"])
        self.assertTrue(ev("collector",previous_executions=10,target_remaining_ratio=.055)["result"]["below_threshold"])
        self.assertAlmostEqual(ev("kraken",level_base=150,target_missing_health_ratio=.5,ranged=False)["result"]["raw_physical"],206.25)
        self.assertEqual(ev("mejai",stacks=30)["result"]["stack_ap"],150)
        self.assertEqual(ev("experimental_hexplate",ranged=True)["result"]["overdrive_as"],.2)
        self.assertTrue(d["interaction_policy"]["event_reference"]["no_simulated_proc_counts_admitted"])

    def test_items2_interaction_impact_routes_and_boundaries(self):
        from tools.item_rift_scope import owner_items2_documentary, current_receipt
        intake = load("evidence/owner_client_tooltip_intake_2026-12-11_items2.json")
        qa = intake["interaction_impact_qa"]
        obs = {x["identity_candidate"]["entity_id"]: x for x in intake["observations"]}
        self.assertEqual(set(qa["identity_routes"]), set(obs))
        expected = {(eid, c["observation_pointer"]): c for eid, item in obs.items()
                    for c in item["ledger_field_comparison"]
                    if c["reference_claim_ids_differ"] or not c["reference_claim_ids_agree"]}
        routes = {(x["entity_id"], x["pointer"]): x for x in qa["field_routes"]}
        self.assertEqual(len(routes), len(qa["field_routes"]))
        self.assertEqual(set(routes), set(expected))
        self.assertEqual(len(routes), 100)
        for key, row in routes.items():
            eid, pointer = key
            val = obs[eid]
            for part in pointer.split("."):
                val = val[part]
            self.assertEqual(row["owner_value"], val)
            self.assertEqual(row["historical_claim_ids"], expected[key]["reference_claim_ids_differ"])
        self.assertEqual(len(qa["conditional_rules"]), 43)
        for row in qa["conditional_rules"]:
            i = int(row["source_pointer"].split("/")[-1])
            self.assertEqual(intake["observations"][i]["identity_candidate"]["entity_id"], row["entity_id"])
            self.assertFalse(row["current_admission"])
            self.assertIsNone(row["actual_result"])
        self.assertEqual(qa["tear_rule"]["stacks_required"], 700)
        self.assertEqual(qa["tear_rule"]["transformation"], "automatic")
        self.assertFalse(qa["runtime_activation_allowed"])
        self.assertFalse(qa["release_admitted"])
        records = load("knowledge/research.json")["records"]
        receipt = current_receipt(load("knowledge/consumer_demand.json"))
        row = owner_items2_documentary(intake, records, receipt, "item:seeker-s-armguard")["rows"][0]
        self.assertEqual(row["effect"]["cooldown_seconds"], 150)
        self.assertTrue(row["interaction_impact"]["conditional_rules"])
        self.assertFalse(row["interaction_impact"]["current_admission"])
        row = owner_items2_documentary(intake, records, receipt, "item:zhonya-s-hourglass", "effect.cooldown")["rows"][0]
        self.assertEqual(row["interaction_impact"]["field_routes"][0]["owner_value"], 90)
        self.assertEqual(row["interaction_impact"]["conditional_rules"], [])

    def test_items2_full_effect_field_partition_and_direct_interactions(self):
        from collections import Counter
        intake = load("evidence/owner_client_tooltip_intake_2026-12-11_items2.json")
        qa = intake["interaction_impact_qa"]
        audit = qa["final_scope_qa"]
        obs = {x["identity_candidate"]["entity_id"]: x for x in intake["observations"]}
        def leaves(value, prefix):
            if isinstance(value, dict):
                return {p for k, v in value.items() for p in leaves(v, prefix + "." + k)}
            return {prefix}
        self.assertEqual({x["entity_id"] for x in audit["effect_field_routes"]}, set(obs))
        total = linked = 0
        for row in audit["effect_field_routes"]:
            eid = row["entity_id"]
            fields = row["effect_fields"]
            expected = leaves(obs[eid]["effect"], "effect") if obs[eid].get("effect") else set()
            self.assertEqual({f["pointer"] for f in fields}, expected)
            self.assertEqual(len(fields), len(expected))
            self.assertFalse(row["effect_absence_inferred"])
            if expected:
                self.assertEqual(qa["conditional_rules"][row["conditional_rule_index"]]["entity_id"], eid)
            for field in fields:
                total += 1
                refs = field["consumer_trace_indices"]
                linked += bool(refs)
                for i in refs:
                    trace = audit["source_traces"][i]
                    self.assertEqual(trace["entity_id"], eid)
                    self.assertTrue(any(field["pointer"] == p or field["pointer"].startswith(p + ".") for p in trace["fields"]))
        self.assertEqual(total, audit["metrics"]["effect_field_pointers"])
        self.assertEqual(linked, audit["metrics"]["with_named_consumer_trace"])
        self.assertEqual(total-linked, audit["metrics"]["documentary_only_effect_fields"])
        for domain, key in (("item_item", "relations"), ("item_rune", "findings"),
                            ("item_spell", "targeted_overlays"), ("multi_component", "mechanism_review")):
            doc = load(audit["direct_interaction_sources"][domain])
            expected = {}
            for i, row in enumerate(doc[key]):
                endpoints = sorted({row.get(k) for k in ("producer", "consumer", "item")} & set(obs))
                if endpoints:
                    expected["/" + key + "/" + str(i)] = endpoints
            actual = {row["pointer"]: row["entity_ids"] for row in audit["direct_interactions"][domain]}
            self.assertEqual(actual, expected)
            self.assertEqual(len(actual), len(audit["direct_interactions"][domain]))
            self.assertEqual(len(actual), audit["metrics"]["explicit_interaction_rows"][domain])
        self.assertFalse(audit["runtime_activation_allowed"] or audit["release_admitted"])
        # Source-driven arithmetic checks: no new coefficient table.
        e = lambda name: obs["item:" + name]["effect"]
        self.assertAlmostEqual(180 * (1-e("ionian-boots-of-lucidity")["summoner_spell_cooldown_reduction_fraction"]), 153)
        self.assertAlmostEqual(180 * (1-e("crimson-lucidity")["summoner_spell_cooldown_reduction_fraction"]), 144)
        self.assertAlmostEqual(100*e("goredrinker")["damage_base_ad_ratio"], 175)
        self.assertAlmostEqual(300*(1-e("locket-of-the-iron-solari")["repeated_other_locket_shield_reduction_fraction"]), 150)
        self.assertAlmostEqual(100*(1+e("immortal-treads")["below_half_health_healing_effectiveness_fraction"]), 112)
        self.assertEqual(Counter(x["state"] for x in qa["downstream_audit"]["stat_checks"]), qa["downstream_audit"]["metrics"]["states"])

    def test_items2_family_overlay_has_no_unlinked_members_or_promotion(self):
        from collections import Counter
        intake = load("evidence/owner_client_tooltip_intake_2026-12-11_items2.json")
        qa = intake["interaction_impact_qa"]["final_scope_qa"]["family_overlay"]
        pair = load("knowledge/item_pair_resolution.json")
        obs = {x["identity_candidate"]["entity_id"]: x for x in intake["observations"]}
        pools = {}
        for key in ("root_rule_expansion", "scaling_context_expansion", "temporal_event_expansion"):
            for name, data in pair[key]["pools"].items():
                self.assertNotIn(name, pools)
                pools[name] = set(data["members"])
        for row in pair["qa_review"]["owner_documentary_precedence"]:
            if "pool" not in row:
                self.assertIn("field", row)
                self.assertFalse(row["current_admission"])
                continue
            if row["pool"] in pools:
                pools[row["pool"]].add(row["entity_id"])
        for row in pair["qa_review"]["pool_membership_repairs"]:
            members = pools[row["pool"]]
            if row["operation"] == "add_reference_membership":
                members.add(row["entity_id"])
            elif row["operation"] == "exclude_from_target_reference_membership":
                members.discard(row["entity_id"])
        keys = set()
        for row in qa["pool_routes"]:
            eid, pool = row["entity_id"], row["pool"]
            self.assertNotIn((eid, pool), keys)
            keys.add((eid, pool))
            self.assertEqual(row["prior_effective_member"], eid in pools[pool])
            self.assertTrue(row["source_pointers"])
            for pointer in row["source_pointers"]:
                value = obs[eid]
                for part in pointer.split("."):
                    value = value[part]
            self.assertFalse(row["current_admission"])
            if not obs[eid]["identity_candidate"]["strict_receipt_catalog"]:
                self.assertEqual(row["disposition"], "outside_historical_catalog_candidate_only")
        self.assertEqual(len(keys), qa["metrics"]["owner_pool_routes"])
        self.assertEqual(Counter(r["disposition"] for r in qa["pool_routes"]), qa["metrics"]["by_disposition"])
        self.assertIn(("item:executioner-s-calling","wounds"), keys)
        self.assertIn(("item:haunting-guise","personal_combat_amp"), keys)
        self.assertNotIn(("item:immortal-treads","heal_shield_power"), keys)
        self.assertNotIn(("item:redemption","periodic_ally_heal"), keys)
        self.assertNotIn(("item:goredrinker","total_ad_damage_coeff"), keys)
        self.assertNotIn(("item:seeker-s-armguard","spell_denial"), keys)
        docs = {"item_item": pair, "item_rune": load("knowledge/item_rune_resolution.json"),
                "item_spell": load("knowledge/item_spell_resolution.json")}
        for domain, rows in qa["family_routes"].items():
            self.assertEqual(len(rows), qa["metrics"]["family_route_counts"][domain])
            self.assertEqual(len({r["pointer"] for r in rows}), len(rows))
            for row in rows:
                target = docs[domain]
                for part in row["pointer"].split("/")[1:]:
                    target = target[int(part)] if isinstance(target, list) else target[part]
                self.assertEqual(row["family_id"], target["id"])
                self.assertTrue(set(row["pools"]) <= set(pools))
        self.assertFalse(qa["runtime_activation_allowed"] or qa["release_admitted"])
