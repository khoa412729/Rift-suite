"""Regression for documentary Items 3 projection, source links and historical isolation."""
import unittest
from copy import deepcopy
from tools.check_research_batch import load
from tools.item_rift_scope import current_receipt, select
from tools.owner_items3 import SOURCE, owner_items3_documentary, item_row

class OwnerItems3Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.intake = load(SOURCE)
        cls.records = load("knowledge/research.json")["records"]
        cls.receipt = current_receipt(load("knowledge/consumer_demand.json"))

    def test_inventory_and_fields(self):
        p = owner_items3_documentary(self.intake, self.records, self.receipt)
        self.assertEqual(len(p["rows"]), 95)
        self.assertEqual(sum(r["historical_strict_catalog_member"] for r in p["rows"]), 94)
        self.assertEqual(sum(len(r["fields"]) for r in p["rows"]), 986)
        self.assertEqual(sum(len(r["recipe"]["component_identity_candidates"]) for r in p["rows"] if r["recipe"]), 224)
        self.assertEqual(len(p["tear_lineage"]), 4)
        self.assertTrue(all(x["charge_cap"] == 700 for x in p["tear_lineage"]))
        self.assertFalse(p["canonical_admission"] or p["runtime_activation_allowed"])
        self.assertIsNone(p["observed_patch"])

    def test_history_unchanged_and_candidates(self):
        before = select(self.records, self.receipt, "item:blade-of-the-ruined-king", "7.3h")
        p = owner_items3_documentary(self.intake, self.records, self.receipt)
        r = item_row(p, "item:luden-s-echo", "effect.additional_nearby_targets_max")
        self.assertEqual(r["fields"][0]["value"], 4)
        self.assertIsNone(r["canonical_value"])
        self.assertFalse(item_row(p, "item:fimbulwinter")["historical_strict_catalog_member"])
        with self.assertRaises(ValueError):
            select(self.records, self.receipt, "item:fimbulwinter", "7.3h")
        self.assertEqual(before, select(self.records, self.receipt, "item:blade-of-the-ruined-king", "7.3h"))

    def test_fail_closed(self):
        for change in ("scope", "locator", "route"):
            data = deepcopy(self.intake)
            if change == "scope":
                data["patch"] = "7.3h"
            elif change == "locator":
                data["observations"][0]["source_file_ids"] = ["missing"]
            else:
                data["reconciliation"]["effect_semantic_review"]["routes"][0]["owner_value"] = "tampered"
            with self.assertRaises(ValueError):
                owner_items3_documentary(data, self.records, self.receipt)


    def test_each_visible_field_is_routed_once(self):
        projection = owner_items3_documentary(self.intake, self.records, self.receipt)
        rows = {r["entity_id"]: r for r in projection["rows"]}
        counts = {"price_gold": 0, "stats": 0, "effect": 0}
        unpriced = set()
        for observation in self.intake["observations"]:
            entity = observation["identity_candidate"]["entity_id"]
            expected = {}
            if observation["price_gold"] is not None:
                expected["price_gold"] = observation["price_gold"]
            else:
                unpriced.add(entity)
            for group in ("stats", "effect"):
                expected.update({group + "." + k: v for k, v in observation[group].items()})
            fields = rows[entity]["fields"]
            actual = {f["pointer"]: f["value"] for f in fields}
            self.assertEqual(len(actual), len(fields), entity)
            self.assertEqual(actual, expected, entity)
            for pointer in actual:
                counts[pointer.split(".")[0]] += 1
        self.assertEqual(counts, {"price_gold": 91, "stats": 279, "effect": 616})
        self.assertEqual(unpriced, {x["result"] for x in projection["tear_lineage"]})
        self.assertTrue(all(not x["separate_purchase"] for x in projection["tear_lineage"]))

    def test_changed_numeric_routes_resolve_without_duplicate_parameters(self):
        projection = owner_items3_documentary(self.intake, self.records, self.receipt)
        fields = {(r["entity_id"], f["pointer"]): f for r in projection["rows"] for f in r["fields"]}
        routes = self.intake["interaction_impact_qa"]["field_routes"]
        keys = [(r["entity_id"], r["pointer"]) for r in routes]
        self.assertEqual(len(keys), len(set(keys)))
        self.assertEqual(len(keys), 188)
        for route in routes:
            field = fields[route["entity_id"], route["pointer"]]
            self.assertEqual(route["owner_value"], field["value"])
            self.assertEqual(route["field"], field["field"])

    def test_direct_interaction_incidence_matches_existing_rule_identity(self):
        pairs = load("knowledge/item_pair_resolution.json")["relations"]
        runes = load("knowledge/item_rune_resolution.json")["findings"]
        spells = load("knowledge/item_spell_resolution.json")["targeted_overlays"]
        multi = load("knowledge/item_spell_rune_resolution.json")["mechanism_review"]
        indexes = {
            "item_item_explicit_relations": {x["id"]: {x["producer"], x["consumer"]} for x in pairs},
            "item_rune_explicit_findings": {x["id"]: {x["item"]} for x in runes},
            "item_spell_explicit_overlays": {x["id"]: {x["item"]} for x in spells},
            "multi_explicit_mechanism_review": {"|".join((x["item"], x["rune"], x["spell"])): {x["item"]} for x in multi},
        }
        routes = self.intake["interaction_impact_qa"]["identity_routes"]
        observed = {}
        for kind, index in indexes.items():
            incidence, unique = 0, set()
            for entity, row in routes.items():
                ids = row[kind]
                self.assertEqual(len(ids), len(set(ids)), (entity, kind))
                self.assertEqual(set(ids), {k for k, owners in index.items() if entity in owners}, (entity, kind))
                incidence += len(ids)
                unique.update(ids)
            observed[kind] = (incidence, len(unique))
        self.assertEqual(observed, {
            "item_item_explicit_relations": (89, 45),
            "item_rune_explicit_findings": (32, 32),
            "item_spell_explicit_overlays": (18, 18),
            "multi_explicit_mechanism_review": (8, 8),
        })

    def test_owner_numeric_examples_use_visible_fields_not_historical_constants(self):
        rows = {o["identity_candidate"]["entity_id"]: o["effect"] for o in self.intake["observations"]}
        b = rows["item:blade-of-the-ruined-king"]
        self.assertEqual(max(b["min_damage"], 1000*b["melee_fraction"]), 90)
        self.assertEqual(min(b["monster_cap"], max(b["min_damage"], 2000*b["melee_fraction"])), 100)
        g = rows["item:guinsoo-s-rageblade"]
        self.assertAlmostEqual(g["max_stacks"]*g["basic_attack_speed_per_stack_fraction"], g["max_stack_attack_speed_fraction"])
        self.assertEqual(g["full_stack_every_n_attacks_extra_on_hit"], 3)
        l = rows["item:luden-s-echo"]
        primary = l["magic_damage_flat"] + 100*l["magic_damage_ap_fraction"]
        missing = l["primary_extra_damage_per_missing_secondary_flat"] + 100*l["primary_extra_damage_per_missing_secondary_ap_fraction"]
        self.assertAlmostEqual(primary + l["additional_nearby_targets_max"]*missing, 184.6)
        self.assertAlmostEqual(primary, 89)
        d = rows["item:dusk-and-dawn"]
        self.assertAlmostEqual(100*d["bonus_magic_base_ad_fraction"] + 100*d["bonus_magic_ap_fraction"], 85)
        self.assertAlmostEqual(500*d["self_heal_bonus_hp_fraction"] + 100*d["self_heal_ap_fraction"], 25)
        n = rows["item:navori-quickblades"]
        self.assertAlmostEqual(10*(1-n["remaining_basic_ability_cooldown_reduction_fraction"]), 8.5)
        dd = rows["item:death-s-dance"]
        self.assertEqual(1000*dd["incoming_physical_magic_damage_deferred_melee_fraction"], 300)
        self.assertEqual(1000*dd["incoming_physical_magic_damage_deferred_ranged_fraction"], 120)
        w = rows["item:warmog-s-armor"]
        self.assertAlmostEqual(100*(1+w["self_heal_shield_increase_fraction"]), 130)
        # Arithmetic only; no selected dispatch, timing, actor, shield or gameplay result.
        self.assertTrue(all(x["actual_result"] is None and not x["current_admission"]
                            for x in self.intake["interaction_impact_qa"]["conditional_rules"]))


    def test_read_in_place_inherited_stat_comparison(self):
        # This is an explicit unit-aware historical comparison, not model admission.
        from pathlib import Path
        from tools.r2_local_reader import read_originals, inherited_index
        manifest = load("baseline/r2_manifest.json")
        knowledge, pack = read_originals(Path(__file__).resolve().parents[2] / "laboratory", manifest)
        index = inherited_index(knowledge, pack)
        mapping = {
            "max_health": "hp", "attack_damage": "ad", "ability_haste": "haste",
            "max_mana": "mana", "attack_speed_fraction": "as", "magic_resistance": "mr",
            "lifesteal_fraction": "lifesteal", "armor_penetration_fraction": "armorPenPct",
            "move_speed_fraction": "msPct", "armor": "armor", "tenacity_fraction": "tenacity",
            "armor_penetration_flat": "flatArmorPen", "critical_chance_fraction": "crit",
            "ability_power": "ap", "mana_regen_fraction": "manaRegen",
            "heal_shield_power_fraction": "healShield", "magic_penetration_flat": "flatMagicPen",
            "magic_penetration_fraction": "magicPenPct",
        }
        unmatched = set()
        price_count = matched = 0
        for item in self.intake["observations"]:
            entity = item["identity_candidate"]["entity_id"]
            loc = index.get(entity)
            historical = None if loc is None else pack["items"][loc[1][1]]
            if item["price_gold"] is not None:
                self.assertIsNotNone(historical, entity)
                self.assertEqual(item["price_gold"], historical["gold"], entity)
                price_count += 1
            for field, value in item["stats"].items():
                key = mapping.get(field)
                if historical is None or key not in historical["stats"]:
                    unmatched.add((entity, field))
                    continue
                self.assertAlmostEqual(value * (100 if field.endswith("_fraction") else 1),
                                       historical["stats"][key], msg=(entity, field))
                matched += 1
        self.assertEqual((price_count, matched), (91, 271))
        self.assertEqual(unmatched, {
            ("item:infinity-orb", "magic_penetration_flat"),
            ("item:knight-s-vow", "health_regen_fraction"),
            ("item:heartsteel", "health_regen_fraction"),
            ("item:kaenic-rookern", "health_regen_fraction"),
            ("item:warmog-s-armor", "health_regen_fraction"),
            ("item:fimbulwinter", "max_health"),
            ("item:fimbulwinter", "max_mana"),
            ("item:fimbulwinter", "ability_haste"),
        })


    def test_effect_consumer_audit_partition_and_source_anchors(self):
        from pathlib import Path
        from collections import Counter
        audit = self.intake["interaction_impact_qa"]["consumer_audit"]
        root = Path(__file__).resolve().parents[2]
        rows = owner_items3_documentary(self.intake, self.records, self.receipt)["rows"]
        fields = {(r["entity_id"], f["pointer"]): f for r in rows for f in r["fields"]
                  if f["pointer"].startswith("effect.")}
        self.assertEqual(len(fields), 616)
        traces = {t["id"]: t for t in audit["source_traces"]}
        self.assertEqual(len(traces), len(audit["source_traces"]))
        cache = {}
        for t in traces.values():
            self.assertFalse(t["current_admission"])
            path = root / t["path"]
            if path not in cache:
                cache[path] = path.read_text(encoding="utf-8")
            self.assertIn(t["anchor"], cache[path], t["id"])
            self.assertTrue(t["fields"])
            self.assertEqual(len(t["fields"]), len(set(t["fields"])))
            for p in t["fields"]:
                self.assertIn((t["entity_id"], p), fields)
        for (eid, pointer), field in fields.items():
            self.assertEqual(set(field["consumer_trace_ids"]), {
                t["id"] for t in traces.values() if t["entity_id"] == eid and pointer in t["fields"]})
        self.assertEqual(Counter(f["consumer_disposition"] for f in fields.values()), audit["metrics"]["partition"])
        self.assertFalse(audit["runtime_activation_allowed"] or audit["release_admitted"])
        b = item_row({"rows": rows}, "item:luden-s-echo", "effect.additional_nearby_targets_max")
        self.assertEqual(b["fields"][0]["value"], 4)
        self.assertEqual({t["state"] for t in b["consumer_traces"]}, {"partial_model", "historical_difference"})

    def test_items3_positive_family_overlay(self):
        from collections import Counter
        audit = self.intake["interaction_impact_qa"]["consumer_audit"]
        docs = {"item_item": load("knowledge/item_pair_resolution.json"),
                "item_rune": load("knowledge/item_rune_resolution.json"),
                "item_spell": load("knowledge/item_spell_resolution.json")}
        pair = docs["item_item"]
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
            if row["operation"] == "add_reference_membership":
                pools[row["pool"]].add(row["entity_id"])
            elif row["operation"] == "exclude_from_target_reference_membership":
                pools[row["pool"]].discard(row["entity_id"])
        obs = {o["identity_candidate"]["entity_id"]: o for o in self.intake["observations"]}
        seen = set()
        for row in audit["pool_routes"]:
            eid, pool = row["entity_id"], row["pool"]
            self.assertNotIn((eid, pool), seen)
            seen.add((eid, pool))
            self.assertEqual(row["prior_effective_member"], eid in pools[pool])
            self.assertFalse(row["current_admission"])
            for pointer in row["source_pointers"]:
                section, field = pointer.split(".")
                self.assertIn(field, obs[eid][section])
            if not obs[eid]["identity_candidate"]["strict_receipt_catalog"]:
                self.assertEqual(row["disposition"], "outside_historical_catalog_candidate_only")
        self.assertEqual(len(seen), audit["metrics"]["owner_pool_routes"])
        self.assertEqual(Counter(r["disposition"] for r in audit["pool_routes"]), audit["metrics"]["pool_dispositions"])
        for domain, rows in audit["family_routes"].items():
            self.assertEqual(len(rows), audit["metrics"]["family_route_counts"][domain])
            self.assertEqual(len(rows), len({r["pointer"] for r in rows}))
            for row in rows:
                obj = docs[domain]
                for part in row["pointer"].split("/")[1:]:
                    obj = obj[int(part)] if isinstance(obj, list) else obj[part]
                self.assertEqual(obj["id"], row["family_id"])
                self.assertTrue(set(row["pools"]) <= set(pools))
        self.assertNotIn(("item:dusk-and-dawn", "extra_on_hit"), seen)
        self.assertNotIn(("item:warmog-s-armor", "heal_shield_power"), seen)
        self.assertIn(("item:infinity-orb", "flat_magic_pen"), seen)
        self.assertIn(("item:fimbulwinter", "max_mana_to_shield"), seen)


    def test_owner_formula_inputs_and_scope_are_separate_from_legacy(self):
        from tools.owner_items3 import evaluate_owner_items3_reference
        from tools.item_rift_scope import evaluate_reference
        p = owner_items3_documentary(self.intake, self.records, self.receipt)
        def ev(entity, **inputs):
            r = evaluate_owner_items3_reference(p, "item:"+entity, **inputs)
            self.assertIsNone(r["actual_result"])
            self.assertFalse(r["current_admission"] or r["runtime_activation_allowed"])
            self.assertTrue(r["parameter_pointers"])
            self.assertTrue(r["source_file_ids"])
            return r["conditional_result"]
        self.assertEqual(ev("blade-of-the-ruined-king", target_current_health=1000,
                            ranged=False, monster=False)["raw_physical_per_eligible_on_hit"], 90)
        self.assertEqual(ev("blade-of-the-ruined-king", target_current_health=1000,
                            ranged=True, monster=False)["raw_physical_per_eligible_on_hit"], 60)
        self.assertEqual(ev("blade-of-the-ruined-king", target_current_health=2000,
                            ranged=False, monster=True)["raw_physical_per_eligible_on_hit"], 100)
        l = ev("luden-s-echo", ap=100, secondary_count=0)
        self.assertAlmostEqual(l["primary_raw_total_before_type_resolution"], 184.6)
        self.assertAlmostEqual(l["primary_extra_raw_type_unresolved"], 95.6)
        self.assertEqual(ev("luden-s-echo", ap=100, secondary_count=4)["primary_extra_raw_type_unresolved"], 0)
        self.assertAlmostEqual(evaluate_reference("luden", ap=100, secondary_count=0)["result"]["primary_magic"], 208.5)
        with self.assertRaises(ValueError):
            ev("luden-s-echo", ap=100, secondary_count=5)
        self.assertFalse(ev("the-collector", previous_executions=10,
                            target_remaining_ratio=.06)["strictly_below_if_no_other_cap"])
        self.assertTrue(ev("the-collector", previous_executions=10,
                           target_remaining_ratio=.055)["strictly_below_if_no_other_cap"])
        self.assertTrue(ev("the-collector", previous_executions=10,
                           target_remaining_ratio=.05999999999999999)["strictly_below_if_no_other_cap"])
        self.assertFalse(ev("the-collector", previous_executions=10,
                            target_remaining_ratio=.06000000000000001)["strictly_below_if_no_other_cap"])
        self.assertFalse(ev("the-collector", previous_executions=0,
                            target_remaining_ratio=.05)["strictly_below_if_no_other_cap"])
        with self.assertRaises(ValueError):
            ev("the-collector", previous_executions=951, target_remaining_ratio=.9)
        d = ev("dusk-and-dawn", base_ad=100, ap=100, bonus_health=500)
        self.assertEqual((d["raw_magic"], d["raw_heal"]), (85, 25))
        self.assertIsNone(d["extra_on_hit_dispatch_count"])
        self.assertEqual(ev("fimbulwinter", max_mana=2000, multiple=True, ranged=True)["raw_shield"], 189)
        self.assertEqual(ev("navori-quickblades", remaining_basic_cd=10)["remaining_basic_cd_after_one_eligible_attack"], 8.5)
        g = ev("guinsoo-s-rageblade", stacks=4)
        self.assertAlmostEqual(g["bonus_as_from_stacks"], .32)
        self.assertIsNone(g["actual_proc_count"])
        dd = ev("death-s-dance", eligible_damage_at_caller_selected_stage=1000, ranged=True, bonus_ad=100)
        self.assertEqual((dd["deferred_damage"], dd["raw_heal_if_qualified_death"]), (120, 90))
        self.assertIsNone(dd["actual_tick_order"])
        for inputs in ({"target_current_health": -1, "ranged": False, "monster": False},
                       {"target_current_health": 100, "ranged": 0, "monster": False},
                       {"target_current_health": 100, "ranged": False, "monster": False, "unknown": 1}):
            with self.assertRaises(ValueError):
                ev("blade-of-the-ruined-king", **inputs)


    def test_three_folder_identity_union_and_supplemental_bork_capture(self):
        from tools.item_rift_scope import owner_items2_documentary
        first = load("evidence/owner_client_tooltip_intake_2026-12-10.json")
        second = load("evidence/owner_client_tooltip_intake_2026-12-11_items2.json")
        f = next(x for x in first["folders"] if x["name"] == "Items")
        extra = first["supplemental_item_capture_qa"]
        ids = [{x["id"] for x in f["files"]} | {extra["file_id"]},
               {x["id"] for x in second["files"]},
               {x["id"] for x in self.intake["files"]}]
        self.assertEqual([len(x) for x in ids], [23, 136, 220])
        self.assertEqual(len(set.union(*ids)), 379)
        self.assertNotIn(extra["file_id"], {x["id"] for x in f["files"]})
        self.assertFalse(extra["current_admission"] or extra["gameplay_verified"])
        self.assertEqual(extra["facts_ref"], "/direct_owner_attachments/0/facts")
        direct = first["direct_owner_attachments"][0]
        self.assertEqual(extra["entity_id"], direct["entity_id"])
        self.assertEqual(set(extra["checked_field_keys"]), set(direct["facts"]))
        a = {first["reconciliation"]["identity_aliases"][x["sample"]["entity_candidate"]]["entity_id"]
             for x in f["files"]} | {x["entity_id"] for x in first["direct_owner_attachments"]}
        b = {x["entity_id"] for x in owner_items2_documentary(second, self.records, self.receipt)["rows"]}
        projection = owner_items3_documentary(self.intake, self.records, self.receipt)
        c = {x["entity_id"] for x in projection["rows"]}
        self.assertEqual(a & b, {"item:boots-of-speed"})
        self.assertEqual(a & c, {"item:blade-of-the-ruined-king"})
        self.assertFalse(b & c)
        union = a | b | c
        self.assertEqual(len(union), 177)
        self.assertEqual(union - set(self.receipt["catalog_ids"]),
                         {"item:mejai-s-soulstealer", "item:fimbulwinter"})
        self.assertFalse(set(self.receipt["catalog_ids"]) - union)
        row = item_row(projection, direct["entity_id"])
        comparable = {f["field"]: f["value"] for f in row["fields"] if f["field"] in direct["facts"]}
        self.assertEqual(len(comparable), 11)
        self.assertEqual(comparable, {k: direct["facts"][k] for k in comparable})
        self.assertEqual(direct["facts"]["effect.trigger_hits"], 3)
        self.assertEqual(row["effect"]["slow_trigger"], "three basic attack or ability hits on enemy champion")


    def test_cross_folder_recipe_graph_and_visible_price_consistency(self):
        # Use only observed selected-item prices and explicit recipe candidates.
        # Neither acyclicity nor a nonnegative balance proves shop legality.
        first = load("evidence/owner_client_tooltip_intake_2026-12-10.json")
        second = load("evidence/owner_client_tooltip_intake_2026-12-11_items2.json")
        prices, graph = {}, {}
        def price(eid, value):
            if value is None:
                return
            self.assertIs(type(value), int)
            self.assertGreater(value, 0)
            if eid in prices:
                self.assertEqual(prices[eid], value)
            prices[eid] = value
        for f in next(x for x in first["folders"] if x["name"] == "Items")["files"]:
            sample = f["sample"]
            eid = first["reconciliation"]["identity_aliases"][sample["entity_candidate"]]["entity_id"]
            facts = sample["facts"]
            price(eid, facts.get("price_gold", facts.get("displayed_price_gold", facts.get("gold"))))
        for a in first["direct_owner_attachments"]:
            price(a["entity_id"], a["facts"]["price"])
        for doc in (second, self.intake):
            for o in doc["observations"]:
                eid = o["identity_candidate"]["entity_id"]
                price(eid, o.get("price_gold"))
                if o.get("recipe"):
                    self.assertNotIn(eid, graph)
                    graph[eid] = [c["entity_id_candidate"] for c in o["recipe"]["component_identity_candidates"]]
        self.assertEqual(len(graph), 152)
        self.assertEqual(sum(map(len, graph.values())), 321)
        done, active = set(), set()
        def visit(eid):
            self.assertNotIn(eid, active, "recipe cycle")
            if eid in done:
                return
            active.add(eid)
            for component in graph.get(eid, ()):
                self.assertIn(component, prices)
                visit(component)
            active.remove(eid)
            done.add(eid)
        for eid, components in graph.items():
            visit(eid)
            if eid in prices and components:
                self.assertLessEqual(sum(prices[c] for c in components), prices[eid])
        boots1 = next(f["sample"]["facts"] for f in next(x for x in first["folders"] if x["name"] == "Items")["files"]
                      if f["sample"]["entity_candidate"] == "Giày Thường / Boots of Speed")
        boots2 = next(o for o in second["observations"] if o["identity_candidate"]["entity_id"] == "item:boots-of-speed")
        self.assertEqual(boots1["movement_speed"], boots2["stats"]["move_speed_flat"])


    def test_all_owner_conditional_rules_have_executable_isolated_probes(self):
        from tools.owner_items3 import evaluate_owner_items3_reference
        p = owner_items3_documentary(self.intake, self.records, self.receipt)
        cases = [
            ("blade-of-the-ruined-king", "raw_physical_per_eligible_on_hit", 15),
            ("luden-s-echo", "primary_raw_total_before_type_resolution", 89),
            ("the-collector", "uncapped_documentary_threshold", .06),
            ("dusk-and-dawn", "raw_heal", 25),
            ("fimbulwinter", "raw_shield", 189),
            ("navori-quickblades", "remaining_basic_cd_after_one_eligible_attack", 8.5),
            ("guinsoo-s-rageblade", "bonus_as_from_stacks", .32),
            ("death-s-dance", "deferred_damage", 300),
            ("statikk-shiv", "raw_lightning_magic_total", 390),
            ("serpent-s-fang", "shield_after_this_reduction_only", 400),
            ("oceanid-s-trident", "shield_after_this_reduction_only", 700),
            ("frozen-heart", "isolated_attack_speed_after_reduction", 1.5),
            ("warmog-s-armor", "raw_regen_per_second_if_eligible", 70),
            ("randuin-s-omen", "isolated_physical_crit_damage", 70),
            ("sundered-sky", "raw_heal", 155),
            ("black-cleaver", "isolated_armor_reduction_fraction", .30),
            ("bloodletter-s-curse", "isolated_mr_reduction_fraction", .30),
            ("muramana", "raw_physical_per_accepted_ability_target", 60),
            ("spear-of-shojin", "isolated_damage_bonus_fraction", .12),
            ("trinity-force", "raw_physical_nonstructure_spellblade", 200),
            ("divine-sunderer", "raw_heal_if_eligible_champion", 50),
            ("harmonic-echo", "raw_secondary_or_fallback_amount", 35),
            ("ardent-censer", "isolated_attack_speed_bonus", .25),
            ("infinity-edge", "ordinary_crit_raw_damage", 230),
            ("kraken-slayer", "raw_physical_endpoint_range", [210, 294]),
            ("titanic-hydra", "rear_raw_physical_per_eligible_target", 97.5),
            ("imperial-mandate", "isolated_amplified_damage", 107),
            ("echoes-of-helia", "stored_shards_if_eligible", 80),
            ("eclipse", "raw_physical", 140),
            ("experimental-hexplate", "bonus_attack_speed_fraction", 0.4),
            ("yun-tal-wildarrows", "permanent_crit_gain_fraction", 0.25),
            ("essence-reaver", "raw_physical_spellblade", 175),
            ("diadem-of-songs", "raw_heal_per_eligible_interval", 16),
            ("rod-of-ages", "raw_heal_from_mana_spend", 25),
            ("seraph-s-embrace", "raw_shield_if_eligible", 320),
            ("blackfire-torch", "raw_magic_per_second", 42),
            ("cryptbloom", "raw_heal_per_eligible_ally", 120),
            ("kaenic-rookern", "raw_magic_shield_endpoint_range", [330, 430]),
            ("staff-of-flowing-water", "bonus_ap", 40),
            ("sunfire-aegis", "raw_magic_per_second_endpoint_range", [45.5, 45.5]),
            ("unending-despair", "raw_heal_if_eligible", 250),
            ("heartsteel", "raw_physical", 210),
            ("manamune", "bonus_ad", 20),
            ("archangel-s-staff", "bonus_ap", 10),
            ("winter-s-approach", "bonus_health", 150),
            ("sterak-s-gage", "raw_shield_if_eligible", 750),
            ("guardian-angel", "raw_health_restored_if_eligible", 500),
            ("nashor-s-tooth", "raw_magic_per_eligible_on_hit", 35),
            ("wit-s-end", "raw_magic_per_eligible_on_hit", 40),
            ("phantom-dancer", "bonus_attack_speed_fraction", 0.3),
            ("rapid-firecannon", "isolated_range_bonus", 150),
            ("runaan-s-hurricane", "raw_bolt_total_before_type_resolution", 110),
            ("lich-bane", "raw_magic_nonstructure_spellblade", 125),
            ("liandry-s-torment", "raw_magic_per_second", 40),
            ("rabadon-s-deathcap", "isolated_ap_after_amplification", 130),
            ("thornmail", "raw_retaliation_magic", 31),
            ("iceborn-gauntlet", "raw_physical_nonstructure_spellblade", 125),
            ("stormsurge", "raw_delayed_magic_if_eligible", 135),
            ("knight-s-vow", "nominal_redirect_if_eligible", 120),
            ("riftmaker", "isolated_damage_bonus_fraction", 0.08),
            ("immortal-shieldbow", "raw_shield_endpoint_range", [380,700]),
            ("maw-of-malmortius", "raw_magic_shield_endpoint_range", [220,530]),
            ("bloodthirster", "raw_shield_cap_endpoint_range", [165,345]),
            ("abyssal-mask", "isolated_magic_damage", 112),
            ("hullbreaker", "raw_physical_if_eligible", 210),
            ("radiant-virtue", "raw_heal_per_second_if_eligible", 50),
            ("chempunk-chainsword", "heal_after_this_wound_only", 50),
            ("mortal-reminder", "heal_after_this_wound_only", 50),
            ("morellonomicon", "heal_after_this_wound_only", 50),
            ("serylda-s-grudge", "slow_if_below_threshold", 0.3),
            ("overlord-s-bloodmail", "bonus_ad_from_bonus_hp", 25),
            ("youmuu-s-ghostblade", "bonus_move_speed_flat_if_eligible", 30),
            ("duskblade-of-draktharr", "raw_physical_endpoint_range", [60,160]),
            ("edge-of-night", "cooldown_s", 35),
            ("banshee-s-veil", "cooldown_s", 30),
            ("fiendhunter-bolts", "guaranteed_crit_raw_at_caller_basis", 170),
            ("hexoptics-c44", "raw_attack_damage_endpoint_range", [100,110]),
            ("terminus", "raw_light_resistance_endpoint_range", [15,24]),
            ("stormrazor", "isolated_move_speed_before_caps", 135),
            ("lord-dominik-s-regard", "maximum_raw_damage_endpoint", 112),
            ("whispering-circlet", "nominal_charge_growth", 700),
            ("rylai-s-crystal-scepter", "isolated_move_speed_before_caps", 70),
            ("horizon-focus", "isolated_amplified_damage", 110),
            ("malignance", "displayed_magic_amount", 65),
            ("cosmic-drive", "move_speed_flat", 30),
            ("infinity-orb", "additional_critical_damage_fraction", 0.2),
            ("zeke-s-convergence", "displayed_total_magic", 150),
            ("yordle-trap", "attack_speed_fraction", 0.3),
            ("mantle-of-the-twelfth-hour", "raw_heal_endpoint_range", [590,790]),
            ("dawnshroud", "raw_magic", 65),
            ("hollow-radiance", "raw_burn_magic_endpoint_range", [30,40]),
            ("dead-man-s-plate", "bonus_magic_damage_cap", 100),
            ("force-of-nature", "full_stack_bonus_magic_resistance", 70),
            ("amaranth-s-twinguard", "isolated_bonus_armor_at_full_stack", 130),
        ]
        self.assertEqual(len(cases), 94)
        self.assertEqual({"item:"+c[0] for c in cases},
                         {r["entity_id"] for r in self.intake["interaction_impact_qa"]["conditional_rules"]})
        for entity, key, expected in cases:
            with self.subTest(entity=entity):
                inputs = item_row(p, "item:"+entity)["conditional_rules"][0]["qa_probe_inputs"]
                out = evaluate_owner_items3_reference(p, "item:"+entity, **inputs)
                actual = out["conditional_result"][key]
                if isinstance(expected, list):
                    self.assertEqual(len(actual), len(expected))
                    for got, want in zip(actual, expected):
                        self.assertAlmostEqual(got, want)
                else:
                    self.assertAlmostEqual(actual, expected)
                self.assertTrue(out["parameter_pointers"])
                row = item_row(p, "item:"+entity)
                self.assertTrue(set(out["parameter_pointers"]) <= {f["pointer"] for f in row["fields"]})
                self.assertIsNone(out["actual_result"])
                self.assertFalse(out["current_admission"] or out["runtime_activation_allowed"])
        for entity, inputs in [
            ("statikk-shiv", dict(champion_targets=8, minion_monster_targets=0)),
            ("kraken-slayer", dict(target_missing_health_fraction=1.01, ranged=False)),
            ("echoes-of-helia", dict(eligible_pre_mitigation_damage=1, existing_stored_shards=81, caller_selected_cap=80)),
            ("randuin-s-omen", dict(eligible_physical_crit_at_caller_selected_stage=100, stacks=5)),
        ]:
            with self.assertRaises(ValueError):
                evaluate_owner_items3_reference(p, "item:"+entity, **inputs)

    def test_isolated_owner_arithmetic_does_not_select_cross_effect_order(self):
        from tools.owner_items3 import evaluate_owner_items3_reference
        p = owner_items3_documentary(self.intake, self.records, self.receipt)
        def ev(entity, **kwargs):
            return evaluate_owner_items3_reference(p, "item:"+entity, **kwargs)["conditional_result"]
        s = ev("serpent-s-fang", bonus_ad=0, ranged=False, eligible_shield_at_caller_selected_stage=100)
        o = ev("oceanid-s-trident", ap=0, aoe=False, eligible_shield_at_caller_selected_stage=100)
        self.assertAlmostEqual(s["shield_after_this_reduction_only"], 60)
        self.assertAlmostEqual(o["shield_after_this_reduction_only"], 60)
        self.assertIsNone(s["combined_or_refresh_policy"])
        self.assertIsNone(o["combined_or_refresh_policy"])
        for n, elapsed in ((1249, 5), (1250, 4.99)):
            self.assertEqual(ev("warmog-s-armor", self_received_heal_or_shield=100, bonus_health=n,
                                max_health=2000, damage_free_seconds=elapsed)["raw_regen_per_second_if_eligible"], 0)
        self.assertIsNone(ev("muramana", max_mana=1000, ranged=False)["actual_activation_count"])
        self.assertIsNone(ev("harmonic-echo", eligible_amount_at_caller_selected_stage=100, shield=False)["recursive_trigger"])
        self.assertIsNone(ev("infinity-edge", ordinary_crit_base_damage_at_caller_selected_stage=100)["forced_crit_arbitration"])
        self.assertIsNone(ev("sundered-sky", base_ad=100, missing_health=500)["crit_modifier_arbitration"])
        # An unsupported expression is rejected, not executed or silently replaced.
        bad = deepcopy(p)
        f = next(f for f in item_row(bad, "item:serpent-s-fang")["fields"]
                 if f["pointer"] == "effect.melee_reduction_fraction_formula")
        f["value"] = "min(.60,.40+.001*other_AD)"
        with self.assertRaises(ValueError):
            evaluate_owner_items3_reference(bad, "item:serpent-s-fang", bonus_ad=100, ranged=False,
                                           eligible_shield_at_caller_selected_stage=100)


    def test_cross_receipt_family_union_uses_existing_rule_identity(self):
        second = load("evidence/owner_client_tooltip_intake_2026-12-11_items2.json")
        a = second["interaction_impact_qa"]["final_scope_qa"]["family_overlay"]
        b = self.intake["interaction_impact_qa"]["consumer_audit"]
        routes = a["pool_routes"] + b["pool_routes"]
        self.assertEqual(len(routes), 574)
        self.assertEqual(len({(r["entity_id"], r["pool"]) for r in routes}), len(routes))
        self.assertEqual(len({r["pool"] for r in routes}), 81)
        self.assertTrue(all(not r["current_admission"] for r in routes))
        registries = {"item_item": load("knowledge/item_pair_resolution.json"),
                      "item_rune": load("knowledge/item_rune_resolution.json"),
                      "item_spell": load("knowledge/item_spell_resolution.json")}
        pool_names = {name for group in ("root_rule_expansion", "scaling_context_expansion",
                      "temporal_event_expansion") for name in registries["item_item"][group]["pools"]}
        field_refs = 0
        for intake, overlay in ((second, a), (self.intake, b)):
            observations = {o["identity_candidate"]["entity_id"]: o for o in intake["observations"]}
            active_pools = {r["pool"] for r in overlay["pool_routes"]}
            self.assertTrue(active_pools <= pool_names)
            for route in overlay["pool_routes"]:
                obs = observations[route["entity_id"]]
                self.assertEqual(len(route["source_pointers"]), len(set(route["source_pointers"])))
                for field in route["source_pointers"]:
                    value = obs
                    for part in field.split("."):
                        value = value[part]
                    field_refs += 1
            for records in overlay["family_routes"].values():
                self.assertEqual(len(records), len({r["pointer"] for r in records}))
                for record in records:
                    self.assertEqual(len(record["pools"]), len(set(record["pools"])))
                    self.assertTrue(set(record["pools"]) <= active_pools)
        self.assertEqual(field_refs, 675)
        counts = {}
        for domain, doc in registries.items():
            left = {r["pointer"]: r for r in a["family_routes"][domain]}
            right = {r["pointer"]: r for r in b["family_routes"][domain]}
            for pointer in left.keys() | right.keys():
                refs = [m[pointer] for m in (left, right) if pointer in m]
                obj = doc
                for part in pointer.split("/")[1:]:
                    obj = obj[int(part)] if isinstance(obj, list) else obj[part]
                self.assertTrue(all(r["family_id"] == obj["id"] for r in refs))
                self.assertEqual(len({r["family_id"] for r in refs}), 1)
            counts[domain] = (len(left.keys() | right.keys()), len(left.keys() & right.keys()))
        self.assertEqual(counts, {"item_item": (144, 109), "item_rune": (50, 37), "item_spell": (31, 23)})
        # Count group identities, not the sum of receipt-local incidences.
        self.assertEqual(sum(n for n, _ in counts.values()), 225)
        self.assertEqual(sum(n for _, n in counts.values()), 169)

    def test_void_staff_owner_confirmed_stat_only(self):
        p=owner_items3_documentary(self.intake,self.records,self.receipt)
        row=item_row(p,"item:void-staff")
        self.assertFalse(row["documentary_passive_present"])
        self.assertFalse(row["owner_passive_confirmation"]["passive_present"])
        self.assertTrue(row["effect"]["absence_not_inferred"])  # original image alone
        self.assertEqual(row["conditional_rules"],[])
        self.assertIsNone(row["canonical_value"])
        bad=deepcopy(self.intake)
        o=next(x for x in bad["observations"] if x["identity_candidate"]["entity_id"]=="item:void-staff")
        o["owner_passive_confirmation"]["current_admission"]=True
        with self.assertRaises(ValueError):
            owner_items3_documentary(bad,self.records,self.receipt)
