import unittest
from tools.check_research_batch import load

class MapElementsPhaseTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.active = load("management/backlog.json")["active_development"]
        cls.phase = cls.active["map_elements_phase"]
        cls.owner = load("evidence/owner_client_tooltip_intake_2026-12-10.json")
        cls.yi = load("evidence/owner_client_tooltip_intake_2026-12-12_champions.json")["map_elements_review"]

    def test_owner_map_routing(self):
        files = next(f["files"] for f in self.owner["folders"] if f["name"] == "Map Elements")
        rows = self.phase["owner_rows"]
        indices = [n for r in rows for n in r["source_indices"]]
        self.assertEqual(sorted(indices), list(range(len(files))))
        self.assertEqual({r["id"]:r["source_indices"] for r in rows}, {r["id"]:r["source_indices"] for r in self.yi["elements"]})
        for row in rows:
            facts = [files[n]["sample"]["facts"] for n in row["source_indices"]]
            self.assertEqual(row["field_occurrences"], sum(map(len, facts)))
            self.assertEqual(row["local_keys"], len({k for f in facts for k in f}))
            self.assertTrue(row["depth_question"])
            self.assertFalse(row["current_admission"])
        metrics = self.phase["metrics"]
        self.assertEqual((len(rows),len(indices),sum(r["field_occurrences"] for r in rows),sum(r["local_keys"] for r in rows)), (metrics["groups"],metrics["source_files"],metrics["field_occurrences"],metrics["group_local_keys"]))

    def test_historical_scope_and_refs(self):
        records = {r["id"] for r in load("knowledge/research.json")["records"]}
        candidates = self.phase["historical_monster_stat_candidates"] + self.phase["patch_reconciliation"]
        groups = {r["id"] for r in self.phase["owner_rows"]}
        for row in candidates:
            source = row["source"]
            self.assertEqual(source["mode"], "standard_balance")
            self.assertFalse(source["current_admission"])
            self.assertTrue(source["source_locator"].startswith("https://wildrift.leagueoflegends.com/"))
            self.assertTrue(set(row.get("existing_claim_ids", [])) <= records)
            if "group" in row:
                self.assertIn(row["group"], groups)
        self.assertEqual(len({r["identity"] for r in self.phase["historical_monster_stat_candidates"]}), self.phase["metrics"]["historical_monster_stat_classes"])
        self.assertEqual(len({r["source"]["source_locator"] for r in candidates}), self.phase["metrics"]["source_pages"])

    def test_cross_domain_cases(self):
        q = self.active["master_yi_total_documentary_acceptance"]["owner_equipment_consolidation"]
        items = {r["item_id"] for r in q["targeted_cases"] + q["residual_and_cross_review"]["residual_rows"]}
        runes = {r["rune_id"] for r in self.active["master_yi_rune_documentary_review"]["rows"]}
        spells = {r["spell_id"] for r in self.active["master_yi_spell_documentary_review"]["rows"]}
        groups = {r["id"] for r in self.phase["owner_rows"]}
        cases = self.phase["interaction_cases"]
        self.assertEqual(len({r["id"] for r in cases}), self.phase["metrics"]["scenario_count"])
        domains = set()
        for row in cases:
            self.assertTrue(row["map_groups"] and set(row["map_groups"]) <= groups)
            self.assertTrue(set(row["items"]) <= items and set(row["runes"]) <= runes and set(row["spells"]) <= spells)
            domains.add(tuple(bool(row[k]) for k in ("items","runes","spells")))
            self.assertTrue(row["negative_control"] and row["limit"])
            self.assertIsNone(row["actual_result"])
            self.assertFalse(row["current_admission"])
            self.assertEqual(len(set(row["events"])), len(row["events"]))
            self.assertEqual(len({tuple(e) for e in row["precedence"]}), len(row["precedence"]))
            for left,right in row["precedence"]:
                self.assertTrue(0 <= left < right < len(row["events"]))
        self.assertEqual(len(domains),8)
        self.assertEqual(sum(len(r["precedence"]) for r in cases), self.phase["metrics"]["precedence_edges"])
        self.assertFalse(self.phase["runtime_activation_allowed"] or self.phase["release_admitted"])

    def test_material_family_routing(self):
        review = self.phase["material_family_review"]
        q = self.active["master_yi_total_documentary_acceptance"]["owner_equipment_consolidation"]
        domains = {
            "items": {r["item_id"] for r in q["targeted_cases"] + q["residual_and_cross_review"]["residual_rows"]},
            "runes": {r["rune_id"] for r in self.active["master_yi_rune_documentary_review"]["rows"]},
            "spells": {r["spell_id"] for r in self.active["master_yi_spell_documentary_review"]["rows"]},
        }
        maps = {r["id"] for r in self.phase["owner_rows"]}
        families = review["families"]
        self.assertEqual(len({f["id"] for f in families}), review["metrics"]["families"])
        self.assertEqual(sum(len(f[k]) for f in families for k in domains), review["metrics"]["member_incidences"])
        for f in families:
            self.assertTrue(f["map_groups"] and set(f["map_groups"]) <= maps)
            self.assertTrue(f["rule"] and f["limit"])
            self.assertFalse(f["current_admission"])
            for k, universe in domains.items():
                self.assertEqual(len(set(f[k])), len(f[k]))
                self.assertTrue(set(f[k]) <= universe)
        for k, universe in domains.items():
            rows = review["identity_routes"][k]
            self.assertEqual(len(rows), len(universe))
            self.assertEqual({r["id"] for r in rows}, universe)
            for r in rows:
                self.assertEqual(set(r["families"]), {f["id"] for f in families if r["id"] in f[k]})
                self.assertFalse(r["current_admission"])
                self.assertEqual(r["source_receipt_row"], r["id"])
                if not r["families"]:
                    self.assertIn(r["disposition"], ("generic_visible_stat_route_pending_map_basis", "unassigned_specific_map_predicate_review"))
            counts = review["metrics"]["by_domain"][k]
            self.assertEqual(counts["assigned"], sum(bool(r["families"]) for r in rows))
            self.assertEqual(counts["unassigned"], sum(not r["families"] for r in rows))
        self.assertEqual(review["current_admissions"], 0)

    def test_map_historical_formula_probes(self):
        # Reference-only arithmetic, not runtime models; inputs supplied by caller.
        evaluators = {
            "monster_bonus_attack": lambda hp, ratio: hp * ratio,
            "smite_resist_component": lambda ar, mr: .2 * (ar + mr),
            "baron_resistance_stack": lambda n: .5 * min(100, n),
            "demolish_melee_raw": lambda hp: 85 + .28 * hp,
            "demolish_ranged_raw": lambda hp: 50 + .20 * hp,
            "crystal_growth_given_endpoints": lambda t, lo, hi: lo + (hi-lo) * min(1,max(0,(t-30)/160)),
            "positive_neutral_bounty_farm_ratio": lambda gold: gold/30,
            "positive_neutral_bounty_kill_ratio": lambda gold: gold/4,
            "legend_haste": lambda n: min(15,1.5*n),
            "baron_protection_packet": lambda raw, reduction: raw*(1-reduction),
        }
        review = self.phase["depth_followup"]
        probes = review["formula_probes"]
        self.assertEqual({r["id"] for r in probes}, set(evaluators))
        self.assertEqual(len(probes), len(evaluators))
        for r in probes:
            self.assertTrue(r["limits"])
            self.assertAlmostEqual(evaluators[r["id"]](*r["example"]["input"]), r["example"]["expected"])
        crystal = evaluators["crystal_growth_given_endpoints"]
        for t, expected in ((0,100),(30,100),(190,300),(500,300)):
            self.assertAlmostEqual(crystal(t,100,300),expected)
        for finding in review["findings"]:
            self.assertEqual(finding["mode"],"standard_balance")
            self.assertFalse(finding["current_admission"])
            self.assertTrue(finding["limits"] and finding["source_locator"].startswith("https://wildrift.leagueoflegends.com/"))

    def test_residual_identity_partition_and_source_routes(self):
        review = self.phase["residual_identity_review"]
        earlier = self.phase["material_family_review"]["identity_routes"]
        missing = {(k,r["id"]) for k in ("items","runes") for r in earlier[k] if not r["families"]}
        groups = {g["id"]:g for g in review["groups"]}
        self.assertEqual(len(groups), review["metrics"]["groups"])
        self.assertEqual(len(groups), len(review["groups"]))
        self.assertEqual(len(review["rows"]), len(missing))
        self.assertEqual({(r["domain"],r["id"]) for r in review["rows"]}, missing)
        self.assertEqual({(g["domain"],i) for g in groups.values() for i in g["identities"]}, missing)
        self.assertEqual(sum(len(g["identities"]) for g in groups.values()), len(missing))
        owner = {2:load("evidence/owner_client_tooltip_intake_2026-12-11_items2.json")["observations"],
                 3:load("evidence/owner_client_tooltip_intake_2026-12-11_items3.json")["observations"]}
        claims = {r["id"] for r in load("knowledge/research.json")["records"]}
        maps = {r["id"] for r in self.phase["owner_rows"]}
        for g in groups.values():
            self.assertTrue(g["map_groups"] and set(g["map_groups"]) <= maps)
            self.assertTrue(g["rule"] and g["limit"])
            self.assertFalse(g["current_admission"])
        for row in review["rows"]:
            group = groups[row["group"]]
            self.assertIn(row["id"],group["identities"])
            self.assertEqual(row["kind"],group["kind"])
            self.assertEqual(row["domain"],group["domain"])
            self.assertEqual(row["prior_reference_id"],row["id"])
            self.assertFalse(row["current_admission"])
            self.assertTrue(set(row["historical_claim_refs"]) <= claims)
            for loc in row["owner_observation_routes"]:
                obs = owner[loc["folder"]][loc["observation_index"]]
                self.assertEqual(obs["identity_candidate"]["entity_id"],row["id"])
                self.assertEqual(loc["stat_keys"],list(obs.get("stats",{})))
                self.assertEqual(loc["effect_keys"],list(obs.get("effect",{})))
        metrics = review["metrics"]
        self.assertEqual(metrics["reviewed_residuals"],len(missing))
        self.assertEqual(metrics["owner_observation_routes"],sum(len(r["owner_observation_routes"]) for r in review["rows"]))
        self.assertEqual(metrics["distinct_rune_claim_refs"],len({c for r in review["rows"] for c in r["historical_claim_refs"]}))
        self.assertEqual(metrics["union_identity_review"], {k:len(v) for k,v in earlier.items()})
        self.assertEqual(metrics["untriaged"],0)
        self.assertEqual(metrics["current_admissions"],0)
        self.assertEqual(metrics["actual_results"],0)

    def test_source_correction_guards(self):
        review = self.phase["residual_identity_review"]
        for row in review["source_corrections"]:
            self.assertFalse(row["current_admission"] or row["ledger_corrected"])
            self.assertEqual(row["mode"],"standard_balance")
        # Dated 7.3 expression, not selected current reduction.
        damage = lambda turret_advantage, level_advantage: (.05+.05*turret_advantage)*level_advantage
        self.assertAlmostEqual(damage(2,3),.45)
        self.assertAlmostEqual(damage(2,0),0)
        self.assertNotEqual(damage(2,3),damage(2,1))

    def test_map_field_route_conservation_and_navigation_dedup(self):
        review = self.phase["field_depth_qa"]
        files = next(f["files"] for f in self.owner["folders"] if f["name"]=="Map Elements")
        groups = {r["id"]:r["source_indices"] for r in self.phase["owner_rows"]}
        expected = {(g,n,k) for g,indices in groups.items() for n in indices for k in files[n]["sample"]["facts"]}
        actual = []
        keys = []
        variants = 0
        aliases = 0
        role_counts = {}
        for row in review["field_routes"]:
            g,k = row["group"],row["key"]
            keys.append((g,k))
            role_counts[row["role"]] = role_counts.get(row["role"],0)+1
            self.assertFalse(row["current_admission"])
            values = []
            for route in row["variant_routes"]:
                n = route["primary_index"]
                value = files[n]["sample"]["facts"][k]
                self.assertNotIn(value,values)
                values.append(value)
                variants += 1
                aliases += len(route["matching_indices"])
                for i in [n]+route["matching_indices"]:
                    self.assertIn(i,groups[g])
                    self.assertEqual(files[i]["sample"]["facts"][k],value)
                    actual.append((g,i,k))
            self.assertEqual(row["state"]=="different_wording_keep_both",len(values)>1)
        self.assertEqual(set(actual),expected)
        self.assertEqual(len(actual),len(expected))
        self.assertEqual(len(keys),len(set(keys)))
        metrics = review["metrics"]
        self.assertEqual((len(actual),len(keys),variants,aliases),(metrics["source_occurrences"],metrics["group_local_keys"],metrics["distinct_value_routes"],metrics["redundant_navigation_occurrences"]))
        self.assertEqual(role_counts,metrics["roles"])
        self.assertEqual({(r["group"],r["key"]) for r in review["field_routes"] if len(r["variant_routes"])>1},{("honeyfruit","destroy_trigger"),("ocean_dragon","soul_trigger")})

    def test_map_depth_clusters_and_gaze_correction(self):
        review = self.phase["field_depth_qa"]
        groups = [g for row in review["clusters"] for g in row["groups"]]
        self.assertEqual(len(groups),len(set(groups)))
        self.assertEqual(set(groups),{r["id"] for r in self.phase["owner_rows"]})
        self.assertEqual(len(review["clusters"]),review["metrics"]["clusters"])
        ledger = load("knowledge/research.json")["records"]
        index = {r["id"]:r for r in ledger}
        for row in review["clusters"]:
            self.assertTrue(row["open"] and row["finding"])
            self.assertTrue(set(row["refs"]) <= set(index))
            self.assertFalse(row["current_admission"])
        correction = self.phase["ledger_source_correction"]
        claim = index[correction["claim_id"]]
        self.assertGreaterEqual(len(ledger),correction["ledger_records"])  # count when corrected; the ledger only grows
        self.assertEqual(claim["patch"],"7.0")
        self.assertEqual(claim["source_locator"],correction["source_locator"])
        self.assertNotIn("9 MR",claim["value"]["effect"])
        self.assertIn("basic attacks do not apply Gaze"," ".join(claim["value"]["conditions"]))
        self.assertIn("remaining health percentage",claim["value"]["effect"])
        self.assertIn("9 MR",correction["prior_value"]["effect"])
        self.assertFalse(correction["current_admission"])


    def test_historical_parameter_followup(self):
        review = self.phase["source_parameter_followup"]
        rows = review["rows"]
        maps = {r["id"] for r in self.phase["owner_rows"]}
        self.assertEqual(len(rows), review["metrics"]["historical_rows"])
        self.assertEqual(len({r["source_locator"] for r in rows}), review["metrics"]["distinct_in_scope_pages"])
        for row in rows:
            self.assertEqual(row["mode"], "standard_balance")
            self.assertTrue(set(row["groups"]) <= maps and row["rule"] and row["limit"])
            self.assertFalse(row["current_admission"])
        self.assertEqual(len(review["excluded"]), review["metrics"]["excluded_sections"])
        self.assertTrue(all(not r["current_admission"] for r in review["excluded"]))
        self.assertEqual(review["metrics"]["actual_results"], 0)
        self.assertEqual(review["metrics"]["current_admissions"], 0)
        gates = next(r["rule"] for r in rows if r["section"] == "Wind Zone; Gates")
        self.assertEqual(gates["charge_cap"] // gates["charge_cost_per_teleport"], 2)
        self.assertLess(gates["mid_gate_start_s"], gates["mid_gate_end_s"])
        self.assertEqual(sum(r["id"].startswith("historical_") and r["id"] in {
            "historical_seedjar_plant_instance", "historical_control_ward_replacement",
            "historical_turret_shield_transition", "historical_minion_growth_scope"
        } for r in self.phase["interaction_cases"]), review["metrics"]["additional_cases"])

    def test_integrated_map_group_and_pair_routing(self):
        q = self.phase["integrated_qa_followup"]
        groups = {r["id"] for r in self.phase["owner_rows"]}
        cases = self.phase["interaction_cases"]
        self.assertEqual({r["group"] for r in q["group_routes"]}, groups)
        self.assertEqual(len(q["group_routes"]), len(groups))
        for row in q["group_routes"]:
            g = row["group"]
            self.assertEqual(row["prior_depth_question_ref"], g)
            self.assertEqual(set(row["added_source_refs"]), {r["id"] for r in q["historical_sources"] if g in r["groups"]})
            self.assertEqual(set(row["case_refs"]), {c["id"] for c in cases if g in c["map_groups"]})
            self.assertEqual(row["state"], "bounded_review_residual_open")
        families = self.phase["material_family_review"]["families"]
        residual = self.phase["residual_identity_review"]["groups"]
        routes = self.phase["material_family_review"]["identity_routes"]
        pair = q["pair_routing"]
        expected = {}
        for row in pair["per_group"]:
            g = row["group"]
            for domain, members in routes.items():
                counts = dict(named_case_context=0, family_or_residual_context=0, no_specific_route=0)
                for member in members:
                    i = member["id"]
                    case = any(g in c["map_groups"] and i in c[domain] for c in cases)
                    family = any(g in f["map_groups"] and i in f[domain] for f in families)
                    res = any(f["domain"] == domain and g in f["map_groups"] and i in f["identities"] for f in residual)
                    key = "named_case_context" if case else "family_or_residual_context" if family or res else "no_specific_route"
                    counts[key] += 1
                self.assertEqual(row["domains"][domain], counts)
                agg = expected.setdefault(domain, dict.fromkeys(counts, 0))
                for k, n in counts.items():
                    agg[k] += n
            self.assertEqual(row["map_peer_case_contexts"], sum(any(g in c["map_groups"] and peer in c["map_groups"] for c in cases) for peer in groups if peer != g))
        self.assertEqual({r["group"] for r in pair["per_group"]}, groups)
        self.assertEqual(len(pair["per_group"]), len(groups))
        self.assertEqual(expected, pair["metrics"])
        for domain, members in routes.items():
            self.assertEqual(sum(expected[domain].values()), len(groups)*len(members))
        m = pair["map_pairs"]
        self.assertEqual(m["nominal"], len(groups)*(len(groups)-1)//2)
        self.assertEqual(m["case_co_context"], sum(r["map_peer_case_contexts"] for r in pair["per_group"])//2)
        self.assertEqual(m["no_named_case_context"]+m["case_co_context"], m["nominal"])
        self.assertEqual(len(pair["multi_component_case_classes"]),8)
        self.assertFalse(q["current_admission"])

    def test_integrated_map_reference_arithmetic(self):
        q = self.phase["integrated_qa_followup"]
        sources = {r["id"]: r for r in q["historical_sources"]}
        group_keys = {r["group"]+"/"+r["key"] for r in self.phase["field_depth_qa"]["field_routes"]}
        self.assertEqual(len(sources),q["metrics"]["historical_source_rows"])
        self.assertEqual(len({r["source_locator"] for r in sources.values()}),q["metrics"]["distinct_pages"])
        for row in sources.values():
            self.assertEqual(row["mode"],"standard_balance")
            self.assertFalse(row["current_admission"])
        evals = {
            "infernal_soul_raw": lambda ad,ap: 180+.35*ad+.15*ap,
            "ocean_soul_raw_heal": lambda ad,ap,hp: 250+.48*ad+.25*ap+.1*hp,
            "ocean_slayer_disputed": lambda hp: [.028*hp,.02*hp],
            "herald_eye_raw": lambda hp: .05*hp,
            "elder_nominal_burn": lambda t: 150*min(3,t),
            "nexus_no_minion_incoming": lambda x: .2*x,
            "turret_no_minion_incoming": lambda x: .25*x,
            "outer_plate_reward_weakening": lambda n: 140-min(40,10*n),
            "outer_resistance_weakening": lambda n: min(60,15*n),
            "nexus_regen_ceiling": lambda t,hp,cap: min(25*t,max(0,cap-hp)),
            "herald_charge_historical": lambda hp: [.8*hp,.4*hp],
            "herald_nexus_historical": lambda hp: .25*hp,
        }
        self.assertEqual({r["id"] for r in q["formula_probes"]},set(evals))
        self.assertEqual(len(q["formula_probes"]),q["metrics"]["new_formula_probes"])
        for row in q["formula_probes"]:
            self.assertTrue(all(ref in group_keys or ref.removeprefix("source:") in sources for ref in row["refs"]))
            result = evals[row["id"]](*row["example"]["input"])
            expected = row["example"]["expected"]
            if isinstance(expected,list):
                self.assertEqual(len(result),len(expected))
                for x,y in zip(result,expected):
                    self.assertAlmostEqual(x,y)
            else:
                self.assertAlmostEqual(result,expected)
            self.assertFalse(row["current_admission"])
        self.assertEqual(evals["outer_plate_reward_weakening"](0),140)
        self.assertEqual(evals["outer_plate_reward_weakening"](99),100)
        self.assertEqual(evals["nexus_regen_ceiling"](10,1590,1600),10)
        self.assertTrue(sources["retired_turret_shield_73"]["rule"]["previous_next_turret_30s_shield_removed"])
        self.assertTrue(sources["retired_top_reduction_72c"]["rule"]["pre_360s_minion_vs_minion_damage_reduction_removed"])

    def test_map_component_gate_owner_readthrough(self):
        q = self.phase["final_source_gate_followup"]
        e = q["event_projection"]
        partitions = [e[k] for k in ("direct_nonchampion_object_groups", "mixed_context_groups", "terrain_groups", "guide_summary_groups")]
        flattened = [g for part in partitions for g in part]
        self.assertEqual(len(flattened), len(set(flattened)))
        self.assertEqual(set(flattened), {r["id"] for r in self.phase["owner_rows"]})
        owner = {i: load("evidence/owner_client_tooltip_intake_2026-12-11_items%d.json" % i)["observations"] for i in (2, 3)}
        spells = next(f["files"] for f in self.owner["folders"] if f["name"] == "Spells")
        routes = self.phase["material_family_review"]["identity_routes"]
        seen = set()
        for row in q["component_gates"]:
            loc = row["source"]
            self.assertIn(row["id"], {r["id"] for r in routes[row["domain"]]})
            key = (row["id"], row["component"])
            self.assertNotIn(key, seen)
            seen.add(key)
            if row["domain"] == "items":
                obs = owner[loc["folder"]][loc["observation_index"]]
                self.assertEqual(obs["identity_candidate"]["entity_id"], row["id"])
                actual = obs["effect"][loc["key"]]
            else:
                sample = spells[loc["observation_index"]]["sample"]
                self.assertEqual(sample["entity_candidate"], loc["entity_candidate"])
                actual = sample["facts"][loc["key"]]
            self.assertEqual(actual, row["source_value"])
            self.assertTrue(row["direct_nonchampion_only"] and row["limit"])
            self.assertIsNone(row["actual_result"])
            self.assertFalse(row["current_admission"])
        m = q["metrics"]
        self.assertEqual(m["component_gate_rows"], len(seen))
        self.assertEqual(m["component_event_projection_contexts"], len(seen)*len(partitions[0]))
        self.assertEqual(m["group_projection_count"], len(flattened))
        self.assertEqual(m["source_attempt_rows"], len(q["source_attempts"]))
        self.assertEqual(m["new_historical_rows"], len(q["historical_sources"]))
        sources = {r["id"]: r for r in q["historical_sources"]}
        self.assertEqual(sources["herald_single_charge_70"]["rule"]["successful_turret_charges_before_weakened"], 1)
        self.assertFalse(sources["herald_single_charge_70"]["rule"]["additional_charge_allowed_in_weakened_state"])
        self.assertFalse(any(r["current_admission"] for r in q["historical_sources"]+q["source_attempts"]))
        self.assertFalse(q["current_admission"])

    def test_map_formula_coefficients_read_original_facts(self):
        q = self.phase["integrated_qa_followup"]
        f = next(f["files"] for f in self.owner["folders"] if f["name"] == "Map Elements")
        routes = {r["group"]+"/"+r["key"]: r for r in self.phase["field_depth_qa"]["field_routes"]}
        sources = {r["id"]: r["rule"] for r in q["historical_sources"]}
        def params(row):
            result = []
            for ref in row["refs"]:
                if ref.startswith("source:"):
                    result.append(sources[ref.removeprefix("source:")])
                else:
                    route = routes[ref]
                    self.assertEqual(len(route["variant_routes"]), 1)
                    result.append(f[route["variant_routes"][0]["primary_index"]]["sample"]["facts"][route["key"]])
            return result
        formulas = {
            "infernal_soul_raw": lambda p,x: p[0]+p[1]*x[0]+p[2]*x[1],
            "ocean_soul_raw_heal": lambda p,x: p[0]+sum(a*b for a,b in zip(p[1:],x)),
            "ocean_slayer_disputed": lambda p,x: [a*x[0] for a in p],
            "herald_eye_raw": lambda p,x: p[0]*x[0],
            "elder_nominal_burn": lambda p,x: p[0]*min(p[1],x[0]),
            "nexus_no_minion_incoming": lambda p,x: (1-p[0])*x[0],
            "turret_no_minion_incoming": lambda p,x: (1-p[0])*x[0],
            "outer_plate_reward_weakening": lambda p,x: p[0]-min(p[2],p[1]*x[0]),
            "outer_resistance_weakening": lambda p,x: min(p[1],p[0]*x[0]),
            "nexus_regen_ceiling": lambda p,x: min(p[0]*x[0],max(0,x[2]-x[1])),
            "herald_charge_historical": lambda p,x: [p[0][k]*x[0] for k in ("first_hit_turret_max_hp_ratio","second_hit_turret_max_hp_ratio")],
            "herald_nexus_historical": lambda p,x: p[0]["nexus_max_hp_ratio"]*x[0],
        }
        ids = self.phase["final_source_gate_followup"]["formula_source_readthrough"]["probe_ids"]
        self.assertEqual(set(ids), set(formulas))
        for row in q["formula_probes"]:
            p = params(row)
            if row["id"] == "nexus_regen_ceiling":
                self.assertEqual(p[1], [.4,.7])  # Branch selection remains the caller's responsibility.
            val = formulas[row["id"]](p,row["example"]["input"])
            expected = row["example"]["expected"]
            if isinstance(expected,list):
                self.assertEqual(len(val),len(expected))
                for a,b in zip(val,expected):
                    self.assertAlmostEqual(a,b)
            else:
                self.assertAlmostEqual(val,expected)

    def test_map_rune_primary_component_routes(self):
        q = self.phase["rune_target_review"]
        files = next(f["files"] for f in self.owner["folders"] if f["name"] == "Runes")
        expected = {r["rune_id"]: r for r in self.active["master_yi_rune_documentary_review"]["rows"]}
        rows = q["primary_components"]
        self.assertEqual({r["id"] for r in rows}, set(expected))
        self.assertEqual(len(rows), len(expected))
        all_rows = rows + q["additional_components"]
        for row in all_rows:
            refs = {(r["file_id"], r["label"]) for r in expected[row["id"]]["owner_refs"]}
            values = []
            for ptr in row["source_routes"]:
                file = files[ptr["file_index"]]
                entity = file["sample"]["entities"][ptr["entity_index"]]
                self.assertIn((file["id"], entity["entity_candidate"]), refs)
                values.append(entity["facts"][ptr["key"]])
            self.assertTrue(values)
            self.assertTrue(all(v == values[0] for v in values))
            self.assertTrue(row["limit"])
            self.assertFalse(row["current_admission"])
        cats = q["group_classes"]
        flat = [g for group in cats.values() for g in group]
        self.assertEqual(len(flat), len(set(flat)))
        self.assertEqual(set(flat), {r["id"] for r in self.phase["owner_rows"]})
        direct = {"turret","nexus","camp","epic","river_monster","minion","plant"}
        def classify(kind, cat):
            default = "separate_context_or_unresolved"
            different = "different_named_target_class"
            named = "named_target_candidate"
            if kind in {"champion_hit","champion_source","nearby_champion"}:
                return "direct_nonchampion_gate_excluded" if cat in direct else default
            if kind == "turret":
                return named if cat == "turret" else "separate_structure_identity_unresolved" if cat == "nexus" else different if cat in direct else default
            if kind == "epic_credit":
                return named if cat == "epic" else different if cat in direct else default
            if kind == "minion_monster":
                return named if cat in {"camp","river_monster","minion"} else "subtype_or_actor_unresolved" if cat == "epic" else different if cat in direct else default
            if kind == "plant":
                return named if cat == "plant" else different if cat in direct else default
            if kind == "ward":
                return named if cat == "ward_context" else different if cat in direct else default
            return default
        from collections import Counter
        total = Counter()
        for row in rows:
            counts = Counter()
            for cat, groups in cats.items():
                counts[classify(row["component_kind"], cat)] += len(groups)
            self.assertEqual(dict(counts), q["pair_projection"]["by_rune"][row["id"]])
            total.update(counts)
        self.assertEqual(dict(total), q["pair_projection"]["counts"])
        self.assertEqual(sum(total.values()), len(rows)*len(flat))
        self.assertEqual(sum(total.values()), q["pair_projection"]["nominal"])
        self.assertEqual(q["metrics"]["source_routes"], sum(len(r["source_routes"]) for r in all_rows))
        self.assertFalse(q["current_admission"])
        self.assertEqual(q["metrics"]["actual_results"], 0)

    def test_map_item_spell_component_source_routes(self):
        q = self.phase["item_spell_target_review"]
        owner = {i:load("evidence/owner_client_tooltip_intake_2026-12-11_items%d.json" % i)["observations"] for i in (2,3)}
        first = next(f["files"] for f in self.owner["folders"] if f["name"]=="Items")
        spells = next(f["files"] for f in self.owner["folders"] if f["name"]=="Spells")
        routes = self.phase["material_family_review"]["identity_routes"]
        inventory = {r["id"]:r for r in q["item_inventory"]}
        self.assertEqual(set(inventory), {r["id"] for r in routes["items"]})
        self.assertEqual(len(inventory), len(q["item_inventory"]))
        for entity,row in inventory.items():
            self.assertTrue(row["source_routes"])
            for ref in row["source_routes"]:
                folder,i = ref["folder"],ref["index"]
                if folder == 1:
                    sample = first[i]["sample"]
                    self.assertEqual(sample["entity_candidate"],ref["entity_candidate"])
                    self.assertEqual(list(sample["facts"]),ref["fact_keys"])
                else:
                    obs = owner[folder][i]
                    self.assertEqual(obs["identity_candidate"]["entity_id"],entity)
                    self.assertEqual(list(obs.get("stats",{})),ref["stat_keys"])
                    self.assertEqual(list(obs.get("effect",{})),ref["effect_keys"])
            self.assertFalse(row["current_admission"])
        seen = set()
        for row in q["item_components"]:
            ref = row["source"]
            key = (row["id"],ref["folder"],ref["index"],ref["key"])
            self.assertNotIn(key,seen)
            seen.add(key)
            match = [r for r in inventory[row["id"]]["source_routes"] if r["folder"]==ref["folder"] and r["index"]==ref["index"]]
            self.assertTrue(match)
            self.assertIn(ref["key"],match[0].get("effect_keys",match[0].get("fact_keys",[])))
            self.assertTrue(row["limit"])
            self.assertFalse(row["current_admission"])
        for row in q["spell_components"]:
            sample = spells[row["index"]]["sample"]
            self.assertEqual(sample["entity_candidate"],row["entity_candidate"])
            self.assertTrue(set(row["keys"]) <= set(sample["facts"]))
            self.assertFalse(row["current_admission"])
        self.assertEqual({r["id"] for r in q["spell_components"]},{r["id"] for r in routes["spells"]})
        self.assertEqual(q["metrics"]["item_source_routes"],sum(len(r["source_routes"]) for r in inventory.values()))
        self.assertEqual(q["metrics"]["item_components"],len(seen))
        self.assertEqual(q["metrics"]["distinct_items_with_selected_components"],len({r["id"] for r in q["item_components"]}))
        self.assertEqual(q["metrics"]["spell_components"],len(q["spell_components"]))
        self.assertEqual(q["item_component_projection"]["nominal"],len(seen)*len(self.phase["owner_rows"]))
        self.assertEqual(sum(q["item_component_projection"]["counts"].values()),q["item_component_projection"]["nominal"])
        self.assertEqual(q["metrics"]["actual_results"],0)
        self.assertFalse(q["current_admission"])
        tele = next(r for r in q["spell_components"] if r["id"]=="spell:teleport")
        self.assertEqual(tele["kind"],"excluded_mode")
        self.assertEqual(spells[tele["index"]]["sample"]["facts"]["displayed_maps"],["Đấu Trường"])

    def test_deep_map_pair_partition_and_source_routes(self):
        from collections import Counter
        from itertools import combinations
        q = self.phase["deep_interaction_followup"]["map_pair_review"]
        groups = [r["id"] for r in self.phase["owner_rows"]]
        family = {g:k for k,gs in q["families"].items() for g in gs}
        self.assertEqual(sorted(g for gs in q["families"].values() for g in gs), sorted(groups))
        key = lambda a,b: tuple(sorted((a,b)))
        prior = {key(a,b) for r in self.phase["interaction_cases"] for a,b in combinations(r["map_groups"],2)}
        explicit = set()
        routes = {r["group"]+"/"+r["key"]: r for r in self.phase["field_depth_qa"]["field_routes"]}
        files = next(f["files"] for f in self.owner["folders"] if f["name"]=="Map Elements")
        for r in q["cases"]:
            for a,b in r["pairs"]:
                self.assertIn(a,groups)
                self.assertIn(b,groups)
                self.assertNotEqual(a,b)
                explicit.add(key(a,b))
            for ref in r["refs"]:
                route = routes[ref]
                self.assertEqual(len(route["variant_routes"]),1)
                self.assertIn(route["key"],files[route["variant_routes"][0]["primary_index"]]["sample"]["facts"])
            self.assertTrue(r["actors"] and r["limit"] and r["negative_control"])
            self.assertIsNone(r["actual_result"])
            self.assertFalse(r["current_admission"])
            self.assertTrue(all(0 <= a < b < len(r["events"]) for a,b in r["precedence"]))
        total = Counter()
        for i,g in enumerate(groups):
            counts = Counter()
            for h in groups[i+1:]:
                k = key(g,h)
                state = ("explicit_followup" if k in explicit else "prior_case_co_context" if k in prior else
                         "guide_context_only" if "guide" in (family[g],family[h]) else
                         "same_family_unadjudicated" if family[g]==family[h] else "cross_family_unadjudicated")
                counts[state] += 1
            self.assertEqual(dict(counts),q["by_group"][g])
            total.update(counts)
        self.assertEqual(dict(total),q["counts"])
        self.assertEqual(sum(total.values()),q["nominal"])

    def test_deep_item_residual_exact_partition_and_owner_cases(self):
        from collections import Counter
        q = self.phase["deep_interaction_followup"]
        prior = self.phase["item_spell_target_review"]
        selected = {(r["id"],r["source"]["folder"],r["source"]["index"],r["source"]["key"]) for r in prior["item_components"]}
        available = {(r["id"],s["folder"],s["index"],k) for r in prior["item_inventory"] for s in r["source_routes"] for k in s.get("effect_keys",s.get("fact_keys",[]))}
        residual = []
        counts = Counter()
        for r in q["item_component_review"]["rows"]:
            self.assertIn(r["category"],q["item_component_review"]["category_limits"])
            residual.extend((r["id"],r["folder"],r["index"],k) for k in r["keys"])
            counts[r["category"]] += len(r["keys"])
        self.assertEqual(len(residual),len(set(residual)))
        self.assertEqual(set(residual),available-selected)
        self.assertEqual(dict(counts),q["item_component_review"]["counts"])
        items = {r["id"] for r in prior["item_inventory"]}
        maps = {r["id"] for r in self.phase["owner_rows"]}
        for r in q["multi_owner_cases"]:
            self.assertTrue(set(r["items"]) <= items and set(r["map"]) <= maps)
            self.assertTrue(len(r["actors"]) >= 2 and r["limit"])
            self.assertTrue(all(0 <= a < b < len(r["events"]) for a,b in r["precedence"]))
            self.assertIsNone(r["actual_result"])
            self.assertFalse(r["current_admission"])

    def test_deep_map_nominal_formula_reads(self):
        q = self.phase["deep_interaction_followup"]["formula_readthrough"]
        routes = {r["group"]+"/"+r["key"]: r for r in self.phase["field_depth_qa"]["field_routes"]}
        files = next(f["files"] for f in self.owner["folders"] if f["name"]=="Map Elements")
        def value(ref):
            r = routes[ref]
            self.assertEqual(len(r["variant_routes"]),1)
            return files[r["variant_routes"][0]["primary_index"]]["sample"]["facts"][r["key"]]
        refs = {k for r in self.phase["integrated_qa_followup"]["formula_probes"] for k in r["refs"] if not k.startswith("source:")}
        for r in q["probes"]:
            p = [value(k) for k in r["refs"]]
            refs.update(r["refs"])
            x = r["input"]
            if r["id"] == "scuttler_initial_then_next":
                self.assertGreaterEqual(min(x),p[0])
                actual = max(x)+p[1]
            elif r["id"] == "elemental_next_spawn_nominal":
                actual = x[0]+p[0]
                self.assertLess(actual,p[1])
            elif r["id"] == "scuttler_initial_clock":
                actual = p[0]
            else:
                actual = x[0]+p[0]
            self.assertEqual(actual,r["expected"])
            self.assertTrue(r["limit"])
            self.assertFalse(r["current_admission"])
        self.assertEqual(len(refs),q["unique_owner_keys_referenced"])

    def test_deep_component_residual_readthrough(self):
        from collections import Counter
        q = self.phase["deep_component_readthrough"]["item_residual_readthrough"]
        prior = self.phase["deep_interaction_followup"]["item_component_review"]["rows"]
        expected = {(r["id"],r["folder"],r["index"],k) for r in prior if r["category"]=="source_limit" for k in r["keys"]}
        items = next(f["files"] for f in self.owner["folders"] if f["name"]=="Items")
        obs = {n:load("evidence/owner_client_tooltip_intake_2026-12-11_items%d.json"%n)["observations"] for n in (2,3)}
        seen = []
        counts = Counter()
        for r in q["rows"]:
            n,i = r["folder"],r["index"]
            facts = items[i]["sample"]["facts"] if n==1 else obs[n][i]["effect"]
            for cat,keys in r["categories"].items():
                self.assertIn(cat,q["limits"])
                for k in keys:
                    self.assertIn(k,facts)
                    seen.append((r["id"],n,i,k))
                    counts[cat]+=1
        self.assertEqual(len(seen),len(set(seen)))
        self.assertEqual(set(seen),expected)
        self.assertEqual(dict(counts),q["counts"])

    def test_deep_item_formula_original_field_reads(self):
        q = self.phase["deep_component_readthrough"]["item_formula_probes"]
        items = next(f["files"] for f in self.owner["folders"] if f["name"]=="Items")
        obs = {n:load("evidence/owner_client_tooltip_intake_2026-12-11_items%d.json"%n)["observations"] for n in (2,3)}
        formulas = {
            "catalyst_spend_heal": lambda p,x: min(p[0]*x[0],p[1]),
            "rod_spend_heal": lambda p,x: min(p[0]*x[0],p[1]),
            "rod_stack_vector": lambda p,x: [min(min(x[0],p[0])*p[i],p[i+3]) for i in (1,2,3)],
            "cleaver_reduction_cap": lambda p,x: min(min(x[0],p[1])*p[0],p[2]),
            "bloodletter_cap": lambda p,x: min(x[0]*p[0],p[1]),
            "phantom_dancer_stats": lambda p,x: [min(x[0],p[2])*p[0],min(x[0],p[2])*p[1]],
            "haunting_guise_cap": lambda p,x: min(x[0]*p[0],p[1]),
            "bramble_raw_retaliation": lambda p,x: p[0]['base']+p[0]['bonus_armor_ratio']*x[0],
            "thornmail_raw_retaliation": lambda p,x: p[0]+p[1]*x[0]+p[2]*x[1],
            "cryptbloom_raw_heal": lambda p,x: p[0]+p[1]*x[0],
            "diadem_raw_tick": lambda p,x: p[0]*x[0],
            "hollow_radiance_kill_packet": lambda p,x: p[0]+p[1]*x[0],
            "sunfire_raw_tick": lambda p,x: p[0]+p[1]*x[0],
            "lich_bane_raw": lambda p,x: p[0]*x[0]+p[1]*x[1],
            "iceborn_raw": lambda p,x: p[0]*x[0]+p[1]*x[1],
            "divine_branch_raw": lambda p,x: [v*x[0] for v in p],
            "death_dance_debt_split": lambda p,x: [x[0]*p[0],x[0]*(1-p[0]),x[0]*p[1],x[0]*(1-p[1])],
            "yun_tal_crit_cap": lambda p,x: [min(x[0]*p[i],p[2]) for i in (0,1)],
            "titanic_packets": lambda p,x: [p[0]+p[1]*x[0],p[2]+p[3]*x[0],(p[0]+p[1]*x[0])*p[4],(p[2]+p[3]*x[0])*p[4]],
            "heartsteel_raw": lambda p,x: p[0]+p[1]*x[0],
            "sundered_sky_heal": lambda p,x: p[0]*x[0]+p[1]*x[1],
            "eclipse_shield_branches": lambda p,x: [p[0]+p[1]*x[0],p[2]+p[3]*x[0]],
            "winter_mana_hp": lambda p,x: [p[0]*x[0],p[1]*x[1]],
            "relic_minion_gold": lambda p,x: [p[0]*x[0],(1-p[1])*x[1]],
        }
        refs = set()
        self.assertEqual(set(formulas),{r["id"] for r in q["rows"]})
        for r in q["rows"]:
            n,i = r["folder"],r["index"]
            facts = items[i]["sample"]["facts"] if n==1 else obs[n][i]["effect"]
            p = [facts[k] for k in r["keys"]]
            refs.update((n,i,k) for k in r["keys"])
            val = formulas[r["id"]](p,r["inputs"])
            if isinstance(val,list):
                self.assertEqual(len(val),len(r["expected"]))
                for a,b in zip(val,r["expected"]):
                    self.assertAlmostEqual(a,b)
            else:
                self.assertAlmostEqual(val,r["expected"])
            self.assertTrue(r["limit"])
            self.assertFalse(r["current_admission"])
        self.assertEqual(len(refs),q["unique_pointer_count"])

    def test_deep_map_and_multi_owner_additional_contexts(self):
        from itertools import combinations
        q = self.phase["deep_component_readthrough"]
        groups = {r["id"] for r in self.phase["owner_rows"]}
        keys = {r["group"]+"/"+r["key"] for r in self.phase["field_depth_qa"]["field_routes"]}
        pair = lambda a,b: tuple(sorted((a,b)))
        prior = {pair(a,b) for r in self.phase["interaction_cases"] for a,b in combinations(r["map_groups"],2)}
        prior.update(pair(a,b) for r in self.phase["deep_interaction_followup"]["map_pair_review"]["cases"] for a,b in r["pairs"])
        new = set()
        for r in q["map_cases"]:
            self.assertTrue(set(r["refs"]) <= keys)
            self.assertTrue(r["negative_control"])
            for a,b in r["pairs"]:
                self.assertTrue(a in groups and b in groups and a!=b)
                new.add(pair(a,b))
        m = q["map_pair_metrics"]
        self.assertEqual(m["prior_contexts"],len(prior))
        self.assertEqual(m["additional_contexts"],len(new-prior))
        self.assertEqual(m["total_contexts"],len(prior|new))
        self.assertEqual(m["remaining_without_context"],m["nominal"]-len(prior|new))
        items = {r["id"] for r in self.phase["item_spell_target_review"]["item_inventory"]}
        for r in q["multi_owner_cases"]:
            self.assertTrue(set(r["items"]) <= items and set(r["map"]) <= groups)
            self.assertGreaterEqual(len(r["actors"]),2)
        for r in q["map_cases"]+q["multi_owner_cases"]:
            self.assertTrue(all(0<=a<b<len(r["events"]) for a,b in r["precedence"]))
            self.assertTrue(r["limit"])
            self.assertIsNone(r["actual_result"])
            self.assertFalse(r["current_admission"])


    def test_map_actor_formula_followup_pair_and_configuration_routes(self):
        from itertools import combinations
        from collections import Counter
        q = self.phase["map_actor_formula_followup"]
        groups = [r["id"] for r in self.phase["owner_rows"]]
        pair = lambda a,b: tuple(sorted((a,b)))
        prior = {pair(a,b) for r in self.phase["interaction_cases"] for a,b in combinations(r["map_groups"],2)}
        prior.update(pair(a,b) for r in self.phase["deep_interaction_followup"]["map_pair_review"]["cases"] for a,b in r["pairs"])
        prior.update(pair(a,b) for r in self.phase["deep_component_readthrough"]["map_cases"] for a,b in r["pairs"])
        routes = {r["group"]+"/"+r["key"]:r for r in self.phase["field_depth_qa"]["field_routes"]}
        files = next(f["files"] for f in self.owner["folders"] if f["name"]=="Map Elements")
        def read(ref):
            r = routes[ref]
            self.assertEqual(len(r["variant_routes"]),1)
            return files[r["variant_routes"][0]["primary_index"]]["sample"]["facts"][r["key"]]
        new = set()
        ids = set()
        for r in q["map_cases"]:
            self.assertNotIn(r["id"],ids)
            ids.add(r["id"])
            for a,b in r["pairs"]:
                self.assertIn(a,groups)
                self.assertIn(b,groups)
                self.assertNotEqual(a,b)
                new.add(pair(a,b))
            for ref in r["refs"]:
                read(ref)
        m = q["metrics"]
        covered = prior | new
        fam = {g:k for k,gs in self.phase["deep_interaction_followup"]["map_pair_review"]["families"].items() for g in gs}
        counts = Counter()
        for a,b in combinations(groups,2):
            state = ("named_context" if pair(a,b) in covered else "guide_only_unreviewed" if "guide" in (fam[a],fam[b]) else "same_family_unreviewed" if fam[a]==fam[b] else "cross_family_unreviewed")
            counts[state] += 1
        self.assertEqual(dict(counts),m["partition"])
        self.assertEqual(sum(counts.values()),m["nominal"])
        self.assertEqual((len(prior),len(new-prior),len(covered),m["nominal"]-len(covered)),(m["prior_contexts"],m["additional_contexts"],m["total_contexts"],m["remaining_without_context"]))
        components = {"item":self.phase["item_spell_target_review"]["item_components"],"rune":self.phase["rune_target_review"]["primary_components"],"spell":self.phase["item_spell_target_review"]["spell_components"]}
        items = next(f["files"] for f in self.owner["folders"] if f["name"]=="Items")
        runes = next(f["files"] for f in self.owner["folders"] if f["name"]=="Runes")
        spells = next(f["files"] for f in self.owner["folders"] if f["name"]=="Spells")
        obs = {n:load("evidence/owner_client_tooltip_intake_2026-12-11_items%d.json"%n)["observations"] for n in (2,3)}
        for r in q["configuration_cases"]:
            self.assertNotIn(r["id"],ids)
            ids.add(r["id"])
            self.assertEqual({c["domain"] for c in r["components"]},set(components))
            for ref in r["map_refs"]:
                read(ref)
            for c in r["components"]:
                row = components[c["domain"]][c["index"]]
                self.assertEqual(row["id"],c["id"])
                self.assertFalse(row["current_admission"])
                if c["domain"]=="item":
                    ptr = row["source"]
                    self.assertEqual(ptr["key"],c["key"])
                    facts = items[ptr["index"]]["sample"]["facts"] if ptr["folder"]==1 else obs[ptr["folder"]][ptr["index"]]["effect"]
                    self.assertIn(c["key"],facts)
                elif c["domain"]=="rune":
                    for ptr in [p for p in row["source_routes"] if p["key"]==c["key"]]:
                        self.assertIn(c["key"],runes[ptr["file_index"]]["sample"]["entities"][ptr["entity_index"]]["facts"])
                    self.assertIn(c["key"],[p["key"] for p in row["source_routes"]])
                else:
                    self.assertIn(c["key"],row["keys"])
                    self.assertIn(c["key"],spells[row["index"]]["sample"]["facts"])
        for r in q["map_cases"]+q["configuration_cases"]:
            self.assertTrue(r["actors"] and r["negative_control"] and r["limit"])
            self.assertTrue(all(0<=a<b<len(r["events"]) for a,b in r["precedence"]))
            self.assertIsNone(r["actual_result"])
            self.assertFalse(r["current_admission"])
        self.assertEqual((len(q["map_cases"]),len(q["configuration_cases"])),(m["map_cases"],m["configuration_cases"]))
        self.assertEqual((m["actual_results"],m["current_admissions"]),(0,0))

    def test_map_actor_formula_followup_original_values(self):
        q = self.phase["map_actor_formula_followup"]
        routes = {r["group"]+"/"+r["key"]:r for r in self.phase["field_depth_qa"]["field_routes"]}
        files = next(f["files"] for f in self.owner["folders"] if f["name"]=="Map Elements")
        def read(ref):
            r = routes[ref]
            self.assertEqual(len(r["variant_routes"]),1)
            return files[r["variant_routes"][0]["primary_index"]]["sample"]["facts"][r["key"]]
        def respawn(p,x):
            tiers = p[0]
            self.assertLess(x[0],tiers[0]["destroyed_before_minute"])
            for i in (1,2):
                lo,hi = tiers[i]["destroyed_between_minutes"]
                self.assertTrue(lo<x[i]<hi)
            self.assertGreater(x[3],tiers[3]["destroyed_after_minute"])
            self.assertFalse(tiers[3]["respawn"])
            return [x[i]+tiers[i]["respawn_minutes"] for i in range(3)]+[None]
        stack = lambda p,x: min(x[0],p[1])*p[0]
        clocks = lambda p,x: [a+b for a,b in zip(p,x)]
        formulas = {"nexus_nominal_stack_bonus":stack,"inner_nominal_stack_bonus":stack,"inhibitor_nominal_stack_bonus":stack,
                    "elder_execute_strict_boundary":lambda p,x:[v/x[3]<p[0] for v in x[:3]],
                    "fountain_separate_expiry":clocks,"red_slow_and_holder_expiry":clocks,
                    "scryer_reveal_separate_expiry":lambda p,x:[x[0]+v for v in p],
                    "inhibitor_respawn_interior":respawn}
        rows = q["formula_probes"]
        self.assertEqual(set(formulas),{r["id"] for r in rows})
        self.assertEqual(len(rows),len(formulas))
        refs = set()
        for r in rows:
            refs.update(r["refs"])
            self.assertEqual(formulas[r["id"]]([read(k) for k in r["refs"]],r["inputs"]),r["expected"])
            self.assertTrue(r["limit"])
            self.assertFalse(r["current_admission"])
        self.assertEqual((len(rows),len(refs)),(q["metrics"]["formula_probes"],q["metrics"]["formula_unique_map_keys"]))


    def test_numeric_residual_formula_followup_exact_reads(self):
        q = self.phase["numeric_residual_formula_followup"]
        d = self.phase["deep_component_readthrough"]
        residual = {(r["folder"],r["index"],k):r["id"] for r in d["item_residual_readthrough"]["rows"] for k in r["categories"].get("numeric_parameter",[])}
        previous = {(r["folder"],r["index"],k) for r in d["item_formula_probes"]["rows"] for k in r["keys"]}
        items = next(f["files"] for f in self.owner["folders"] if f["name"]=="Items")
        obs = {n:load("evidence/owner_client_tooltip_intake_2026-12-11_items%d.json"%n)["observations"] for n in (2,3)}
        shield = lambda p,x:[v+x[0]*p[1] for v in p[0]]
        def winter(p,x):
            a = p[0]+p[1]*x[0]
            b = a*(1+p[2])
            return [a,b,a*p[3],b*p[3],p[4]*x[0],p[5]*x[1]]
        def hull(p,x):
            a,b = p[0]*x[0]+p[1]*x[1],p[0]*x[0]+p[2]*x[1]
            return [a,b,a*p[3],b*p[3]]
        formulas = {
            "abyssal_target_magic_candidate":lambda p,x:x[0]*(1+p[0]),
            "twinguard_full_bonus_buckets":lambda p,x:[x[0]*p[0],x[1]*p[1],p[2],p[3]],
            "ardent_separate_grants":lambda p,x:[x[0]*p[0],x[1]*p[1]],
            "armor_boot_shield_endpoints":shield,"magic_boot_shield_endpoints":shield,
            "cleaver_separate_speed_branches":lambda p,x:[p[0],p[1],p[0]*p[2],p[1]*p[2]],
            "botrk_raw_floor_branches":lambda p,x:[max(v*k,p[2]) for v in x for k in p[:2]],
            "blackfire_raw_tick_branches":lambda p,x:[p[0]+p[1]*x[0],p[2]*x[0]],
            "dusk_dawn_damage_heal_separate":lambda p,x:[p[0]*x[0]+p[1]*x[1],p[2]*x[2]+p[3]*x[1],p[4]],
            "fimbulwinter_given_target_count":winter,
            "force_nature_full_increment":lambda p,x:[p[0]*x[0],p[1]],
            "horizon_given_eligible_distance":lambda p,x:[x[3]*(1+(p[1] if v>=p[0] else 0)) for v in x[:3]],
            "hullbreaker_raw_target_branches":hull,
            "immortal_treads_nominal_omnivamp":lambda p,x:[p[0]+min(v*p[1],p[2]) for v in x],
            "liandry_raw_burn":lambda p,x:p[0]*x[0],
            "malignance_raw_and_flat_reduction":lambda p,x:[p[0]+p[1]*x[0],x[1]-p[2]],
            "muramana_mana_stat_and_refund":lambda p,x:[p[0]*x[0],p[1]*x[1]],
            "riftmaker_nominal_full_stack":lambda p,x:[x[0]*(1+p[0]),p[1],p[2],p[3]*x[1]],
            "stormsurge_separate_gate_and_raw":lambda p,x:[x[0]*p[0],p[1]+p[2]*x[1],x[2]+p[3]],
            "collector_nominal_threshold_growth":lambda p,x:(p[0]+p[1]*x[0])*x[1],
            "unending_despair_given_damage":lambda p,x:[p[0]*x[0],p[1]*x[1]],
            "trinity_separate_hit_grants":lambda p,x:[p[0],p[0]*p[1],p[2]*x[0]],
            "rocketbelt_raw_single_extra":lambda p,x:[p[0]+p[1]*x[0],(p[0]+p[1]*x[0])*p[2]],
        }
        seen = set()
        self.assertEqual(set(formulas),{r["id"] for r in q["rows"]})
        self.assertEqual(len(formulas),len(q["rows"]))
        for r in q["rows"]:
            n,i = r["folder"],r["index"]
            facts = items[i]["sample"]["facts"] if n==1 else obs[n][i]["effect"]
            for k in r["keys"]:
                ptr = (n,i,k)
                self.assertIn(ptr,residual)
                self.assertNotIn(ptr,previous|seen)
                seen.add(ptr)
            val = formulas[r["id"]]([facts[k] for k in r["keys"]],r["inputs"])
            if isinstance(val,list):
                self.assertEqual(len(val),len(r["expected"]))
                for a,b in zip(val,r["expected"]):
                    self.assertAlmostEqual(a,b)
            else:
                self.assertAlmostEqual(val,r["expected"])
            self.assertTrue(r["limit"])
            self.assertFalse(r["current_admission"])
        m = q["metrics"]
        self.assertEqual(len(q["rows"]),m["probes"])
        self.assertEqual(len(seen),m["additional_exact_numeric_pointers"])
        self.assertEqual(len(residual),m["numeric_residual_universe"])
        self.assertEqual(len(previous & set(residual)),m["previously_in_deep_formula_probes"])
        self.assertEqual(len(set(residual)-previous-seen),m["remaining_outside_these_two_probe_sets"])
        self.assertEqual((m["actual_results"],m["current_admissions"]),(0,0))
        self.assertTrue(all(not r["current_admission"] for r in q["source_rechecks"]))
