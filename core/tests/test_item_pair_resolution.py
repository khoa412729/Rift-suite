"""Bounded item x item reference receipt; no gameplay admission."""
import unittest
from itertools import combinations
from tools.check_research_batch import load

class ItemPairResolutionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.r = load("knowledge/item_pair_resolution.json")
        cls.d = load("knowledge/consumer_demand.json")
        cls.claims = {x["id"]: x for x in load("knowledge/research.json")["records"]}

    def test_scope_and_historical_purchase_pairs(self):
        r = self.r
        self.assertEqual(r["scope"], {"game": "wild_rift", "map": "summoners_rift",
                         "mode": "standard_balance", "region": "global", "target_patch": "7.3h"})
        catalog = set(self.d["item_rift_scope"]["catalog_ids"])
        rules = {x["id"]: x for x in self.d["combat_resolution"]["rules"]}
        pairs = set()
        for g in r["purchase_groups"]:
            self.assertEqual(g["source_patch"], rules[g["rule_ref"]]["source_patch"])
            self.assertEqual(r["purchase_source"]["source_locator"], rules[g["rule_ref"]]["source_locator"])
            self.assertTrue(set(g["members"]) <= catalog)
            self.assertEqual(len(g["members"]), len(set(g["members"])))
            self.assertIsNone(g["current_shop_legal"])
            for a, b in combinations(sorted(g["members"]), 2):
                self.assertNotIn((a,b), pairs)
                pairs.add((a,b))
        self.assertEqual(len(r["purchase_groups"]), 8)
        self.assertEqual(len(pairs), r["stats"]["historical_exclusion_pairs"])
        self.assertIn(tuple(sorted(("item:black-cleaver", "item:terminus"))), pairs)
        self.assertEqual(r["stats"]["distinct_pair_universe"], len(catalog)*(len(catalog)-1)//2)

    def test_pair_component_provenance_and_non_admission(self):
        r = self.r
        catalog = set(self.d["item_rift_scope"]["catalog_ids"])
        ids = set()
        pairs = set()
        for x in r["relations"]:
            self.assertNotIn(x["id"], ids)
            ids.add(x["id"])
            a,b = x["producer"],x["consumer"]
            self.assertNotEqual(a,b)
            self.assertTrue({a,b} <= catalog)
            self.assertEqual([self.claims[k]["entity_id"] for k in x["claim_ids"]], [a,b])
            self.assertTrue(all(self.claims[k]["field"] == "effect.rule" for k in x["claim_ids"]))
            self.assertTrue(x["remaining"].strip())
            self.assertFalse(x["current_admission"])
            self.assertIsNone(x["actual_result"])
            pairs.add(tuple(sorted((a,b))))
        self.assertEqual(len(ids), r["stats"]["directional_component_relations"])
        self.assertEqual(len(pairs), r["stats"]["distinct_component_pairs"])
        self.assertEqual(r["stats"]["current_pair_admissions"], 0)
        self.assertFalse(r["runtime_activation_allowed"])
        self.assertFalse(r["release_admitted"])
        self.assertTrue(r["empirical_deferred"])
        self.assertTrue(all("not established" in x["remaining"] or "Do not credit" in x["remaining"]
                            for x in r["relations"] if x["family"] == "attack_counter"))

    def test_expanded_families_scope_and_pair_conservation(self):
        r = self.r
        catalog = set(self.d["item_rift_scope"]["catalog_ids"])
        exp = r["family_expansion"]
        keys = set()
        all_pairs = {tuple(sorted((x["producer"], x["consumer"]))) for x in r["relations"]}
        exclusions = {tuple(sorted((a,b))) for g in r["purchase_groups"]
                      for a,b in combinations(g["members"], 2)}
        for f in exp["families"]:
            self.assertIn(f["context"], {"same_owner", "opposing", "allied_attackers"})
            self.assertFalse(f["current_admission"])
            self.assertIsNone(f["actual_result"])
            self.assertTrue(f["remaining"].strip())
            for group in ("producers", "consumers"):
                self.assertEqual(len(f[group]), len({x["entity_id"] for x in f[group]}))
                for x in f[group]:
                    self.assertIn(x["entity_id"], catalog)
                    claim = self.claims[x["claim_id"]]
                    self.assertEqual((claim["entity_id"], claim["patch"], claim["field"]),
                                     (x["entity_id"], x["source_patch"], "effect.rule"))
            count = 0
            for a in f["producers"]:
                for b in f["consumers"]:
                    a_id,b_id = a["entity_id"],b["entity_id"]
                    if a_id == b_id:
                        continue
                    k = (f["id"], f["context"], a_id, b_id)
                    self.assertNotIn(k, keys)
                    keys.add(k)
                    all_pairs.add(tuple(sorted((a_id,b_id))))
                    count += 1
            self.assertEqual(count, exp["metrics"]["by_family"][f["id"]])
        m = exp["metrics"]
        self.assertEqual(len(exp["families"]), m["family_count"])
        self.assertEqual(len(keys), m["generated_directional_questions"])
        self.assertEqual(len(all_pairs), m["unique_component_pairs_including_first_batch"])
        self.assertEqual(len(all_pairs | exclusions), m["unique_pairs_with_any_purchase_or_component_reference"])
        self.assertEqual(len(all_pairs | exclusions) + m["not_mapped_in_pinned_universe"],
                         r["stats"]["distinct_pair_universe"])
        self.assertNotIn("item:fimbulwinter", catalog)
        self.assertTrue(any("Fimbulwinter" in s for g in r["purchase_groups"] for s in g["unmapped_source_names"]))
        self.assertEqual(r["stats"]["historical_exclusion_pairs"], 49)
        self.assertEqual(m["new_current_verified_fields"], 0)

    def test_documentary_depth_and_conditional_coefficient_links(self):
        from math import prod
        r = self.r["documentary_depth"]
        catalog = set(self.d["item_rift_scope"]["catalog_ids"])
        keys = set()
        for x in r["boundaries"] + r["conditional_coefficients"]:
            self.assertNotIn(x["id"], keys)
            keys.add(x["id"])
            self.assertFalse(x["current_admission"])
            self.assertIsNone(x["actual_pair_result"])
            self.assertTrue(all(k in self.claims for k in x["claim_ids"]))
        for x in r["boundaries"]:
            self.assertTrue(set(x["entities"]) <= catalog)
            self.assertTrue(x["remaining"].strip())
            self.assertTrue(x["source_locator"].startswith(
                "https://wildrift.leagueoflegends.com/en-us/news/game-updates/"))
        for x in r["conditional_coefficients"]:
            self.assertEqual(x["operation"], "multiply")
            self.assertTrue(x["conditions"].strip())
            values = [self.claims[k]["value"] for k in x["claim_ids"]]
            self.assertTrue(all(type(v) in (int, float) for v in values))
            self.assertAlmostEqual(x["coefficient"], prod(values))
            self.assertEqual(len({self.claims[k]["entity_id"] for k in x["claim_ids"]}), 2)
        self.assertEqual(r["metrics"]["new_documentary_boundaries"], len(r["boundaries"]))
        self.assertEqual(r["metrics"]["conditional_coefficient_links"], len(r["conditional_coefficients"]))
        self.assertEqual(r["metrics"]["new_exact_current_admissions"], 0)

    def test_card_link_expansion_exact_references_and_counts(self):
        from math import isfinite
        r = self.r
        exp = r["card_link_expansion"]
        cards = {x["entity_id"]: x for x in
                 load("knowledge/item_single_static_closure.json")["additional_references"]}
        catalog = set(self.d["item_rift_scope"]["catalog_ids"])
        used = set()
        def resolve(p):
            self.assertIn(p["entity_id"], catalog)
            card = cards[p["entity_id"]]
            used.add(p["entity_id"])
            self.assertEqual((card["source_id"], card["source_locator"], card["source_patch"]),
                             (p["source_id"], p["source_locator"], p["source_patch"]))
            self.assertEqual((card["map"], card["mode"]), ("summoners_rift", "standard_balance"))
            self.assertFalse(card["current_admission"])
            return card[p["section"]][p["field"]]
        old = {tuple(sorted((x["producer"], x["consumer"]))) for x in r["relations"]}
        for f in r["family_expansion"]["families"]:
            old.update(tuple(sorted((a["entity_id"], b["entity_id"])))
                       for a in f["producers"] for b in f["consumers"]
                       if a["entity_id"] != b["entity_id"])
        pairs = set(old)
        directed = set()
        for f in exp["families"]:
            self.assertFalse(f["current_admission"])
            self.assertIsNone(f["actual_result"])
            self.assertTrue(f["remaining"])
            count = 0
            for a in f["producers"]:
                v = resolve(a)
                self.assertEqual(a["section"], "stats")
                self.assertTrue(type(v) in (int, float) and isfinite(v) and v > 0)
                for b in f["consumers"]:
                    resolve(b)
                    self.assertEqual(b["section"], "effect")
                    if a["entity_id"] == b["entity_id"]:
                        continue
                    k = (f["id"], f["context"], a["entity_id"], b["entity_id"], b["field"])
                    self.assertNotIn(k, directed)
                    directed.add(k)
                    pairs.add(tuple(sorted((a["entity_id"], b["entity_id"]))))
                    count += 1
            self.assertEqual(count, exp["metrics"]["by_family"][f["id"]])
        for s in exp["same_identity_contexts"]:
            resolve(s["reference"])
            self.assertIn(s["context"], {"allied_distinct_owners", "opposing_distinct_owners"})
            self.assertIsNone(s["actual_result"])
            self.assertFalse(s["current_admission"])
        for s in exp["boundaries"]:
            for p in s["references"]:
                resolve(p)
            self.assertTrue(s["remaining"])
            self.assertFalse(s["current_admission"])
            self.assertIsNone(s["actual_result"])
        for s in exp["coefficients"]:
            a,b = [resolve(p) for p in s["references"]]
            self.assertTrue(all(type(x) in (int, float) and isfinite(x) for x in (a,b)))
            self.assertEqual(s["operation"], "multiply")
            self.assertAlmostEqual(a*b, s["value"])
            self.assertTrue(s["assumptions"])
            self.assertFalse(s["current_admission"])
            self.assertIsNone(s["actual_result"])
        ex = {tuple(sorted((a,b))) for g in r["purchase_groups"]
              for a,b in combinations(g["members"], 2)}
        m = exp["metrics"]
        self.assertEqual(len(directed), m["field_direction_questions"])
        self.assertEqual(len(pairs)-len(old), m["new_distinct_component_pairs"])
        self.assertEqual(len(pairs), m["total_distinct_component_pairs"])
        self.assertEqual(len(pairs | ex), m["total_distinct_pairs_with_reference_or_exclusion"])
        self.assertEqual(len(pairs | ex)+m["unmapped_distinct_pairs"], r["stats"]["distinct_pair_universe"])
        self.assertEqual(len(used), m["unique_card_entities_used"])
        self.assertEqual(len(exp["same_identity_contexts"]), m["same_identity_context_questions"])
        self.assertEqual(len(exp["boundaries"]), m["distinct_card_boundaries"])
        self.assertEqual(len(exp["coefficients"]), m["conditional_arithmetic_examples"])
        self.assertEqual(m["exact_current_pair_admissions"], 0)


    def test_event_context_expansion_exact_links_and_unresolved_boundaries(self):
        from math import isfinite
        r = self.r
        exp = r["event_context_expansion"]
        cards = {x["entity_id"]: x for x in
                 load("knowledge/item_single_static_closure.json")["additional_references"]}
        catalog = set(self.d["item_rift_scope"]["catalog_ids"])
        def resolve(p):
            self.assertIn(p["entity_id"], catalog)
            c = cards[p["entity_id"]]
            self.assertEqual((c["map"], c["mode"]), ("summoners_rift", "standard_balance"))
            self.assertFalse(c["current_admission"])
            self.assertEqual(tuple(c[k] for k in ("source_id", "source_locator", "source_patch")),
                             tuple(p[k] for k in ("source_id", "source_locator", "source_patch")))
            return c[p["section"]][p["field"]]
        old = {tuple(sorted((x["producer"], x["consumer"]))) for x in r["relations"]}
        for block in ("family_expansion", "card_link_expansion"):
            for f in r[block]["families"]:
                old.update(tuple(sorted((a["entity_id"], b["entity_id"])))
                           for a in f["producers"] for b in f["consumers"]
                           if a["entity_id"] != b["entity_id"])
        pairs, directed, family_ids = set(old), set(), set()
        by_context = {}
        m = exp["metrics"]
        for f in exp["families"]:
            self.assertNotIn(f["id"], family_ids)
            family_ids.add(f["id"])
            self.assertIn(f["context"], {"same_owner", "allied_distinct_owners", "opposing"})
            for k in ("documented_component_boundary", "ordering_question", "stacking_question",
                      "limit_question", "exception_question"):
                self.assertTrue(f[k].strip())
            self.assertIsNone(f["actual_result"])
            self.assertFalse(f["current_admission"])
            n = 0
            for a in f["producers"]:
                resolve(a)
                for b in f["consumers"]:
                    resolve(b)
                    if a["entity_id"] == b["entity_id"]:
                        continue
                    key = (f["id"], f["context"], a["entity_id"], a["field"], b["entity_id"], b["field"])
                    self.assertNotIn(key, directed)
                    directed.add(key)
                    pairs.add(tuple(sorted((a["entity_id"], b["entity_id"]))))
                    n += 1
            self.assertEqual(n, m["by_family"][f["id"]])
            by_context[f["context"]] = by_context.get(f["context"], 0) + n
        self.assertEqual(by_context, m["by_context"])
        self.assertEqual(len(family_ids), m["families"])
        self.assertEqual(len(directed), m["directional_context_questions"])
        self.assertEqual(len(pairs)-len(old), m["new_distinct_component_pairs"])
        self.assertEqual(len(pairs), m["total_distinct_component_pairs"])
        exclusions = {tuple(sorted((a,b))) for g in r["purchase_groups"]
                      for a,b in combinations(g["members"], 2)}
        self.assertEqual(len(pairs | exclusions), m["total_distinct_pairs_with_reference_or_exclusion"])
        self.assertEqual(len(pairs | exclusions) + m["unmapped_distinct_pairs"],
                         r["stats"]["distinct_pair_universe"])
        keys = set()
        for e in exp["conditional_examples"]:
            self.assertNotIn(e["id"], keys)
            keys.add(e["id"])
            a,b = [resolve(p) for p in e["references"]]
            self.assertTrue(all(type(x) in (int,float) and isfinite(x) for x in (a,b)))
            expected = {"multiply": a*b, "complement_multiply": (1-a)*b, "sum": a+b}[e["operation"]]
            self.assertAlmostEqual(e["value"], expected)
            self.assertTrue(e["assumptions"])
            self.assertIsNone(e["actual_result"])
            self.assertFalse(e["current_admission"])
        self.assertEqual(len(keys), m["conditional_examples"])
        self.assertEqual(len(exp["source_reviews"]), m["source_sections_reviewed"])
        for e in exp["source_reviews"]:
            self.assertFalse(e["current_admission"])
            self.assertTrue(e["locator"].startswith("https://wildrift.leagueoflegends.com/"))
        self.assertTrue(any(e["patch"] == "7.3g" and e["classification"] == "excluded_mode"
                            for e in exp["source_reviews"]))
        self.assertEqual(m["exact_current_pair_admissions"], 0)

    def test_root_rule_expansion_shared_pointers_and_conservation(self):
        from math import isfinite
        r = self.r
        exp = r["root_rule_expansion"]
        catalog = set(self.d["item_rift_scope"]["catalog_ids"])
        rules = {x["id"]: x for x in self.d["combat_resolution"]["rules"]}
        cards = {x["entity_id"]: x for x in
                 load("knowledge/item_single_static_closure.json")["additional_references"]}
        roots = {x["id"]: x for x in exp["root_rules"]}
        self.assertEqual(len(roots), len(exp["root_rules"]))
        for x in roots.values():
            self.assertFalse(x["current_admission"])
            self.assertIsNone(x["actual_result"])
            self.assertTrue(x["documented_boundary"] and x["conditions"] and x["unresolved"])
            self.assertTrue(x["combat_rule_refs"])
            for q in x["combat_rule_refs"]:
                self.assertFalse(rules[q]["current_admission"])
        pools = exp["pools"]
        entities, pointers = set(), set()
        import json
        for pool in pools.values():
            self.assertTrue(pool["members"])
            for entity, refs in pool["members"].items():
                self.assertIn(entity, catalog)
                self.assertTrue(refs)
                entities.add(entity)
                for p in refs:
                    pointers.add((entity, json.dumps(p, sort_keys=True)))
                    if p["kind"] == "card":
                        c = cards[entity]
                        self.assertEqual((c["map"], c["mode"]), ("summoners_rift", "standard_balance"))
                        self.assertFalse(c["current_admission"])
                        self.assertEqual(tuple(c[k] for k in ("source_id","source_patch","source_locator")),
                                         tuple(p[k] for k in ("source_id","source_patch","source_locator")))
                        v = c[p["section"]][p["field"]]
                        self.assertTrue(v is True or (type(v) in (int,float) and isfinite(v) and v > 0))
                    elif p["kind"] == "ledger":
                        v = self.claims[p["claim_id"]]
                        self.assertEqual((v["entity_id"],v["region"],v["mode"]),
                                         (entity,"global","standard_balance"))
                        self.assertTrue(type(v["value"]) in (int,float) and isfinite(v["value"]) and v["value"] > 0)
                    else:
                        self.assertEqual(p["kind"], "combat_rule")
                        q = rules[p["rule_id"]]
                        self.assertIn(entity,q["entities"])
                        self.assertFalse(q["current_admission"])
        old = {tuple(sorted((x["producer"], x["consumer"]))) for x in r["relations"]}
        for block in ("family_expansion","card_link_expansion","event_context_expansion"):
            for f in r[block]["families"]:
                old.update(tuple(sorted((a["entity_id"],b["entity_id"])))
                           for a in f["producers"] for b in f["consumers"]
                           if a["entity_id"] != b["entity_id"])
        pairs, ids, directed, by_context = set(old), set(), set(), {}
        m = exp["metrics"]
        for f in exp["families"]:
            self.assertNotIn(f["id"], ids)
            ids.add(f["id"])
            self.assertIn(f["context"], {"same_owner","opposing","allied_distinct_owners"})
            self.assertIn(f["root_rule"], roots)
            self.assertFalse(f["current_admission"])
            self.assertIsNone(f["actual_result"])
            self.assertTrue(f["question"])
            n = 0
            for a in pools[f["producer_pool"]]["members"]:
                for b in pools[f["consumer_pool"]]["members"]:
                    if a == b:
                        continue
                    k = (f["id"],f["context"],a,b)
                    self.assertNotIn(k,directed)
                    directed.add(k)
                    pairs.add(tuple(sorted((a,b))))
                    n += 1
            self.assertEqual(n,m["by_family"][f["id"]])
            by_context[f["context"]] = by_context.get(f["context"],0)+n
        ex = {tuple(sorted((a,b))) for g in r["purchase_groups"]
              for a,b in combinations(g["members"],2)}
        self.assertEqual(len(roots),m["root_rules"])
        self.assertEqual(len(pools),m["pools"])
        self.assertEqual(len(ids),m["mechanism_families"])
        self.assertEqual(len(directed),m["field_context_questions"])
        self.assertEqual(by_context,m["by_context"])
        self.assertEqual(len(entities),m["unique_pool_entities"])
        self.assertEqual(len(pointers),m["unique_source_pointers"])
        self.assertEqual(len(pairs)-len(old),m["new_distinct_component_pairs"])
        self.assertEqual(len(pairs | ex)-len(old | ex),m["new_distinct_pairs_with_reference_or_exclusion"])
        self.assertEqual(len(pairs),m["total_distinct_component_pairs"])
        self.assertEqual(len(pairs | ex),m["total_distinct_pairs_with_reference_or_exclusion"])
        self.assertEqual(len(pairs | ex)+m["unmapped_distinct_pairs"],r["stats"]["distinct_pair_universe"])
        self.assertEqual(m["current_pair_admissions"],0)
        self.assertNotIn("item:guinsoos-rageblade", entities)
        self.assertNotIn("item:ardent-censer", pools["personal_attack_speed_effect"]["members"])
        self.assertNotIn("item:fimbulwinter", entities)
        self.assertIn("item:guinsoo-s-rageblade", pools["extra_on_hit"]["members"])
        self.assertIn("item:terminus", pools["percent_armor_pen"]["members"])
        self.assertIn("item:terminus", pools["percent_magic_pen"]["members"])

    def test_scaling_context_expansion_source_and_pair_conservation(self):
        from math import isfinite, prod
        r = self.r
        exp = r["scaling_context_expansion"]
        catalog = set(self.d["item_rift_scope"]["catalog_ids"])
        cards = {x["entity_id"]: x for x in load("knowledge/item_single_static_closure.json")["additional_references"]}
        def resolve(entity,p):
            self.assertIn(entity,catalog)
            if p["kind"] == "card":
                c = cards[entity]
                self.assertEqual((c["map"],c["mode"]),("summoners_rift","standard_balance"))
                self.assertFalse(c["current_admission"])
                self.assertEqual(tuple(c[k] for k in ("source_id","source_patch","source_locator")),
                                 tuple(p[k] for k in ("source_id","source_patch","source_locator")))
                return c[p["section"]][p["field"]]
            self.assertEqual(p["kind"],"ledger")
            c = self.claims[p["claim_id"]]
            self.assertEqual((c["entity_id"],c["region"],c["mode"]),(entity,"global","standard_balance"))
            return c["value"]
        roots = {x["id"]: x for x in exp["root_rules"]}
        for x in roots.values():
            self.assertTrue(x["documented_boundary"] and x["unresolved"] and x["claim_ids"])
            self.assertFalse(x["current_admission"])
            self.assertIsNone(x["actual_result"])
            for cid in x["claim_ids"]:
                self.assertEqual((self.claims[cid]["region"],self.claims[cid]["mode"]),("global","standard_balance"))
        prior = r["root_rule_expansion"]
        self.assertFalse(set(prior["pools"]) & set(exp["pools"]))
        pools = dict(prior["pools"],**exp["pools"])
        entities = set()
        for p in exp["pools"].values():
            self.assertTrue(p["members"])
            for entity,refs in p["members"].items():
                entities.add(entity)
                self.assertTrue(refs)
                for ref in refs:
                    v = resolve(entity,ref)
                    self.assertTrue(v is True or isinstance(v,dict) or (type(v) in (int,float) and isfinite(v) and v > 0))
        old = {tuple(sorted((x["producer"],x["consumer"]))) for x in r["relations"]}
        for block in ("family_expansion","card_link_expansion","event_context_expansion"):
            for f in r[block]["families"]:
                old.update(tuple(sorted((a["entity_id"],b["entity_id"]))) for a in f["producers"] for b in f["consumers"] if a["entity_id"] != b["entity_id"])
        for f in prior["families"]:
            old.update(tuple(sorted((a,b))) for a in pools[f["producer_pool"]]["members"] for b in pools[f["consumer_pool"]]["members"] if a != b)
        pairs, directed, ids, by_context = set(old),set(),set(),{}
        m = exp["metrics"]
        for f in exp["families"]:
            self.assertNotIn(f["id"],ids)
            ids.add(f["id"])
            self.assertIn(f["root_rule"],roots)
            self.assertIn(f["context"],{"same_owner","allied_distinct_owners","opposing"})
            self.assertFalse(f["current_admission"])
            self.assertIsNone(f["actual_result"])
            self.assertTrue(f["question"])
            n = 0
            for a in pools[f["producer_pool"]]["members"]:
                for b in pools[f["consumer_pool"]]["members"]:
                    if a == b: continue
                    k = (f["id"],f["context"],a,b)
                    self.assertNotIn(k,directed)
                    directed.add(k)
                    pairs.add(tuple(sorted((a,b))))
                    n += 1
            self.assertEqual(n,m["by_family"][f["id"]])
            by_context[f["context"]] = by_context.get(f["context"],0)+n
        ex = {tuple(sorted((a,b))) for g in r["purchase_groups"] for a,b in combinations(g["members"],2)}
        self.assertEqual(len(roots),m["root_rules"])
        self.assertEqual(len(exp["pools"]),m["new_pools"])
        self.assertEqual(len(entities),m["unique_new_pool_entities"])
        self.assertEqual(len(ids),m["mechanism_families"])
        self.assertEqual(len(directed),m["directional_context_links"])
        self.assertEqual(by_context,m["by_context"])
        self.assertEqual(len(pairs)-len(old),m["new_distinct_component_pairs"])
        self.assertEqual(len(pairs | ex)-len(old | ex),m["new_distinct_pairs_with_reference_or_exclusion"])
        self.assertEqual(len(pairs),m["total_distinct_component_pairs"])
        self.assertEqual(len(pairs | ex),m["total_distinct_pairs_with_reference_or_exclusion"])
        self.assertEqual(len(pairs | ex)+m["unmapped_distinct_pairs"],r["stats"]["distinct_pair_universe"])
        keys = set()
        for e in exp["conditional_examples"]:
            self.assertNotIn(e["id"],keys)
            keys.add(e["id"])
            vals = [resolve(p["entity_id"],p) for p in e["references"]]
            self.assertTrue(all(type(v) in (int,float) and isfinite(v) for v in vals))
            self.assertEqual(e["operation"],"multiply")
            self.assertAlmostEqual(prod(vals),e["value"])
            self.assertTrue(e["units"] and e["assumptions"])
            self.assertFalse(e["current_admission"])
            self.assertIsNone(e["actual_result"])
        self.assertEqual(len(keys),m["conditional_examples"])
        self.assertEqual(m["exact_current_pair_admissions"],0)
        self.assertNotIn("item:ardent-censer",pools["documented_magic_onhit"]["members"])
        self.assertIn("item:ardent-censer",pools["ally_as_onhit_buff"]["members"])
        self.assertNotIn("item:fimbulwinter",entities)
        self.assertTrue(any("Goredrinker" in x for x in exp["scope_limits"]))

    def test_temporal_event_expansion_source_and_pair_conservation(self):
        from math import isfinite,prod,ceil
        r=self.r
        exp=r["temporal_event_expansion"]
        catalog=set(self.d["item_rift_scope"]["catalog_ids"])
        cards={x["entity_id"]:x for x in load("knowledge/item_single_static_closure.json")["additional_references"]}
        def resolve(entity,p):
            self.assertIn(entity,catalog)
            if p["kind"]=="card":
                c=cards[entity]
                self.assertEqual((c["map"],c["mode"]),("summoners_rift","standard_balance"))
                self.assertFalse(c["current_admission"])
                self.assertEqual(tuple(c[k] for k in ("source_id","source_patch","source_locator")),tuple(p[k] for k in ("source_id","source_patch","source_locator")))
                return c[p["section"]][p["field"]]
            self.assertEqual(p["kind"],"ledger")
            c=self.claims[p["claim_id"]]
            self.assertEqual((c["entity_id"],c["region"],c["mode"]),(entity,"global","standard_balance"))
            return c["value"]
        roots={x["id"]:x for x in exp["root_rules"]}
        self.assertEqual(len(roots),len(exp["root_rules"]))
        for x in roots.values():
            self.assertTrue(x["documented_boundary"] and x["unresolved"] and x["claim_ids"])
            self.assertFalse(x["current_admission"])
            self.assertIsNone(x["actual_result"])
            for cid in x["claim_ids"]:
                self.assertEqual((self.claims[cid]["region"],self.claims[cid]["mode"]),("global","standard_balance"))
        pools={}
        for block in ("root_rule_expansion","scaling_context_expansion","temporal_event_expansion"):
            self.assertFalse(set(pools)&set(r[block]["pools"]))
            pools.update(r[block]["pools"])
        entities=set()
        for p in exp["pools"].values():
            self.assertTrue(p["members"])
            for entity,refs in p["members"].items():
                entities.add(entity)
                self.assertTrue(refs)
                for ref in refs:
                    v=resolve(entity,ref)
                    self.assertTrue(v is True or isinstance(v,dict) or (type(v) in (int,float) and isfinite(v) and v>0))
        old={tuple(sorted((x["producer"],x["consumer"]))) for x in r["relations"]}
        for block in ("family_expansion","card_link_expansion","event_context_expansion"):
            for f in r[block]["families"]:
                old.update(tuple(sorted((a["entity_id"],b["entity_id"]))) for a in f["producers"] for b in f["consumers"] if a["entity_id"]!=b["entity_id"])
        for block in ("root_rule_expansion","scaling_context_expansion"):
            for f in r[block]["families"]:
                old.update(tuple(sorted((a,b))) for a in pools[f["producer_pool"]]["members"] for b in pools[f["consumer_pool"]]["members"] if a!=b)
        pairs,directed,ids,by_context=set(old),set(),set(),{}
        m=exp["metrics"]
        for f in exp["families"]:
            self.assertNotIn(f["id"],ids)
            ids.add(f["id"])
            self.assertIn(f["root_rule"],roots)
            self.assertIn(f["context"],{"same_owner","allied_distinct_owners","opposing"})
            self.assertFalse(f["current_admission"])
            self.assertIsNone(f["actual_result"])
            self.assertTrue(f["question"])
            n=0
            for a in pools[f["producer_pool"]]["members"]:
                for b in pools[f["consumer_pool"]]["members"]:
                    if a==b: continue
                    k=(f["id"],f["context"],a,b)
                    self.assertNotIn(k,directed)
                    directed.add(k)
                    pairs.add(tuple(sorted((a,b))))
                    n+=1
            self.assertEqual(n,m["by_family"][f["id"]])
            by_context[f["context"]]=by_context.get(f["context"],0)+n
        ex={tuple(sorted((a,b))) for g in r["purchase_groups"] for a,b in combinations(g["members"],2)}
        self.assertEqual(len(roots),m["root_rules"])
        self.assertEqual(len(exp["pools"]),m["new_pools"])
        self.assertEqual(len(entities),m["unique_new_pool_entities"])
        self.assertEqual(len(ids),m["mechanism_families"])
        self.assertEqual(len(directed),m["directional_context_links"])
        self.assertEqual(by_context,m["by_context"])
        self.assertEqual(len(pairs)-len(old),m["new_distinct_component_pairs"])
        self.assertEqual(len(pairs|ex)-len(old|ex),m["new_distinct_pairs_with_reference_or_exclusion"])
        self.assertEqual(len(pairs),m["total_distinct_component_pairs"])
        self.assertEqual(len(pairs|ex),m["total_distinct_pairs_with_reference_or_exclusion"])
        self.assertEqual(len(pairs|ex)+m["unmapped_distinct_pairs"],r["stats"]["distinct_pair_universe"])
        keys=set()
        for e in exp["conditional_examples"]:
            self.assertNotIn(e["id"],keys)
            keys.add(e["id"])
            vals=[resolve(p["entity_id"],p) for p in e["references"]]
            self.assertTrue(all(type(v) in (int,float) and isfinite(v) and v>0 for v in vals))
            op=e["operation"]
            self.assertIn(op,{"multiply","ceil_ratio","min"})
            result=prod(vals) if op=="multiply" else ceil(vals[0]/vals[1]-1e-10) if op=="ceil_ratio" else min(vals)
            self.assertAlmostEqual(result,e["value"])
            self.assertTrue(e["units"] and e["assumptions"])
            self.assertFalse(e["current_admission"])
            self.assertIsNone(e["actual_result"])
        self.assertEqual(len(keys),m["conditional_examples"])
        self.assertEqual(m["exact_current_pair_admissions"],0)
        self.assertIn("item:yun-tal-wildarrows",pools["crit_growth"]["members"])
        self.assertIn("item:unending-despair",pools["periodic_enemy_damage"]["members"])
        self.assertNotIn("item:shurelya-s-battlesong",pools["personal_movement_effect"]["members"])
        self.assertTrue(any("Force of Nature" in x for x in exp["scope_limits"]))

    def test_residual_relevance_review_and_compact_context_index(self):
        r = self.r
        review = r["relevance_review"]
        catalog = sorted(self.d["item_rift_scope"]["catalog_ids"])
        tags = {x: set() for x in catalog}
        pairs, directed, pools = set(), {}, {}
        def add(a,b,context,tag,ref):
            if a == b:
                return
            tags[a].add(tag)
            tags[b].add(tag)
            pairs.add(tuple(sorted((a,b))))
            directed.setdefault((context,a,b),set()).add(ref)
        for x in r["relations"]:
            add(x["producer"],x["consumer"],x["context"],"relations:"+x["family"],"relations:"+x["id"])
        for block in ("family_expansion","card_link_expansion","event_context_expansion"):
            for f in r[block]["families"]:
                for a in f["producers"]:
                    for b in f["consumers"]:
                        add(a["entity_id"],b["entity_id"],f["context"],block+":"+f["id"],block+":"+f["id"])
        for block in ("root_rule_expansion","scaling_context_expansion","temporal_event_expansion"):
            pools.update(r[block]["pools"])
            for f in r[block]["families"]:
                for a in pools[f["producer_pool"]]["members"]:
                    for b in pools[f["consumer_pool"]]["members"]:
                        add(a,b,f["context"],block+":"+f["root_rule"],block+":"+f["id"])
        exclusion = {tuple(sorted((a,b))) for g in r["purchase_groups"] for a,b in combinations(g["members"],2)}
        covered = pairs | exclusion
        counts = dict.fromkeys(review["classification"],0)
        for a,b in combinations(catalog,2):
            if (a,b) in covered:
                continue
            x,y = tags[a],tags[b]
            category = ("both_sides_unmapped" if not x and not y else "one_side_unmapped" if not x or not y else "shared_rule_unlinked" if x & y else "distinct_rule_families")
            counts[category] += 1
        m = review["metrics"]
        self.assertEqual(counts,m["residual_by_class"])
        self.assertEqual(sum(counts.values()),m["residual_classified"])
        self.assertEqual(len(covered),m["existing_reference_or_exclusion"])
        self.assertEqual(len(covered)+sum(counts.values()),m["pair_universe"])
        self.assertEqual(len(directed),m["distinct_directed_context_keys"])
        self.assertEqual(sum(map(len,directed.values())),m["directed_reference_associations"])
        self.assertEqual(sum(len(v)-1 for v in directed.values()),m["repeated_context_associations"])
        self.assertEqual(m["new_special_pair_links"],0)
        self.assertEqual(m["exact_current_pair_admissions"],0)
        self.assertFalse(review["runtime_activation_allowed"])
        self.assertFalse(review["release_admitted"])
        for finding in review["documentary_reconciliation"]:
            self.assertFalse(finding["current_admission"])
            self.assertTrue(finding["source_locator"] and finding["source_patch"] and finding["remaining"])

    def test_material_family_review_routes_and_role_topology(self):
        r = self.r
        review = r["material_family_review"]
        cat = sorted(self.d["item_rift_scope"]["catalog_ids"])
        roles, pools, covered = {i:{} for i in cat}, {}, set()
        def add(a,b,tag):
            if a == b: return
            roles[a].setdefault(tag,set()).add("P")
            roles[b].setdefault(tag,set()).add("C")
            covered.add(tuple(sorted((a,b))))
        for x in r["relations"]:
            add(x["producer"],x["consumer"],"relations:"+x["family"])
        for block in ("family_expansion","card_link_expansion","event_context_expansion"):
            for f in r[block]["families"]:
                for a in f["producers"]:
                    for b in f["consumers"]:
                        add(a["entity_id"],b["entity_id"],block+":"+f["id"])
        for block in ("root_rule_expansion","scaling_context_expansion","temporal_event_expansion"):
            pools.update(r[block]["pools"])
            for f in r[block]["families"]:
                for a in pools[f["producer_pool"]]["members"]:
                    for b in pools[f["consumer_pool"]]["members"]:
                        add(a,b,block+":"+f["root_rule"])
        covered.update(tuple(sorted((a,b))) for g in r["purchase_groups"] for a,b in combinations(g["members"],2))
        counts = {"same_role_only":0,"complementary_role_candidate":0}
        incidence = {}
        for a,b in combinations(cat,2):
            if (a,b) in covered: continue
            u,v = roles[a],roles[b]
            shared = u.keys() & v.keys()
            if not shared: continue
            complementary = [k for k in shared if ("P" in u[k] and "C" in v[k]) or ("C" in u[k] and "P" in v[k])]
            counts["complementary_role_candidate" if complementary else "same_role_only"] += 1
            for k in complementary: incidence[k] = incidence.get(k,0)+1
        m = review["metrics"]
        self.assertEqual(counts,m["role_topology"])
        self.assertEqual(incidence,m["complementary_root_incidence"])
        self.assertEqual(len(incidence),m["root_count"])
        self.assertEqual(sum(counts.values()),r["relevance_review"]["metrics"]["residual_by_class"]["shared_rule_unlinked"])
        missing = {i for i in cat if not roles[i]}
        routes = review["identity_routes"]
        self.assertEqual(len(routes),len(missing))
        self.assertEqual({x["entity_id"] for x in routes},missing)
        self.assertEqual(m["identity_routes_added"],len(routes))
        self.assertEqual(m["unrouted_identities"],0)
        for x in routes:
            self.assertFalse(x["current_admission"])
            self.assertTrue(x["source_locator"] and x["source_patch"])
            if x["kind"] == "ordinary_stat_input":
                self.assertIn(x["existing_pool"],pools)
                self.assertGreater(x["value"],0)
            if "claim_id" in x:
                c=self.claims[x["claim_id"]]
                self.assertEqual((c["entity_id"],c["field"],c["value"],c["patch"]),(x["entity_id"],x["field"],x["value"],x["source_patch"]))
        self.assertEqual(len(review["documentary_questions"]),m["documentary_questions"])
        for x in review["documentary_questions"]:
            self.assertTrue(set(x["entities"]) <= set(cat))
            self.assertTrue(x["source_locator"] and x["remaining"])
            self.assertFalse(x["current_admission"])
            self.assertIsNone(x["actual_result"])
        self.assertEqual(m["new_special_pair_links"],0)
        self.assertEqual(m["exact_current_pair_admissions"],0)
        self.assertFalse(review["runtime_activation_allowed"] or review["release_admitted"])

    def test_predicate_resolution_all_complementary_roles(self):
        r = self.r
        review = r["predicate_resolution"]
        cat = sorted(self.d["item_rift_scope"]["catalog_ids"])
        roles, covered, pools = {i:{} for i in cat}, set(), {}
        def add(a,b,tag,pp,cp):
            if a == b: return
            covered.add(tuple(sorted((a,b))))
            for i,side,pool in ((a,"P",pp),(b,"C",cp)):
                roles[i].setdefault(tag,{"P":set(),"C":set()})[side].add(pool)
        for x in r["relations"]:
            add(x["producer"],x["consumer"],"relations:"+x["family"],"relation:"+x["producer"],"relation:"+x["consumer"])
        for block in ("family_expansion","card_link_expansion","event_context_expansion"):
            for f in r[block]["families"]:
                for a in f["producers"]:
                    for b in f["consumers"]:
                        add(a["entity_id"],b["entity_id"],block+":"+f["id"],"producer","consumer")
        for block in ("root_rule_expansion","scaling_context_expansion","temporal_event_expansion"):
            pools.update(r[block]["pools"])
            for f in r[block]["families"]:
                for a in pools[f["producer_pool"]]["members"]:
                    for b in pools[f["consumer_pool"]]["members"]:
                        add(a,b,block+":"+f["root_rule"],f["producer_pool"],f["consumer_pool"])
        covered.update(tuple(sorted((a,b))) for g in r["purchase_groups"] for a,b in combinations(g["members"],2))
        signatures, pair_signatures = {}, {}
        for a,b in combinations(cat,2):
            if (a,b) in covered: continue
            u,v = roles[a],roles[b]
            for k in u.keys() & v.keys():
                for p,c in ((u[k]["P"],v[k]["C"]),(v[k]["P"],u[k]["C"])):
                    for x in p:
                        for y in c:
                            s = "|".join((k,x,y))
                            signatures.setdefault(s,set()).add((a,b))
                            pair_signatures.setdefault((a,b),set()).add(s)
        m = review["metrics"]
        self.assertEqual(set(signatures),set(review["signatures"]))
        self.assertEqual(len(pair_signatures),m["candidate_pairs"])
        self.assertEqual(m["candidate_pairs"],r["material_family_review"]["metrics"]["role_topology"]["complementary_role_candidate"])
        self.assertEqual(len(signatures),m["distinct_role_signatures"])
        roots = {x["id"] for x in review["roots"]}
        self.assertEqual(len(roots),m["root_groups"])
        kinds = dict.fromkeys(review["route_definitions"],0)
        pair_kinds = dict(kinds)
        for s,pairs in signatures.items():
            x = review["signatures"][s]
            self.assertEqual(x["distinct_residual_pairs"],len(pairs))
            self.assertIn(x["root"],roots)
            self.assertFalse(x["current_admission"])
            self.assertTrue(x["reason"])
            kinds[x["route"]] += 1
        for ids in pair_signatures.values():
            rs = {review["signatures"][i]["route"] for i in ids}
            pair_kinds["source_limited" if "source_limited" in rs else "generic_or_indirect" if "generic_or_indirect" in rs else "separate_predicates"] += 1
        self.assertEqual(kinds,m["signature_routes"])
        self.assertEqual(pair_kinds,m["disjoint_pair_routes"])
        self.assertEqual(sum(pair_kinds.values()),m["candidate_pairs"])
        # Independently recompute the final residual partition from exact pair membership.
        final = r["static_residual_review"]
        final_kinds = {"direct_stat_boundary":0,"partial_documentary_source_limited":0}
        for ids in pair_signatures.values():
            pending = ids & final["signature_dispositions"].keys()
            if not pending:
                continue
            routes = {final["signature_dispositions"][i]["source_review_status"] for i in pending}
            kind = "partial_documentary_source_limited" if "partial_documentary_source_limited" in routes else "direct_stat_boundary"
            final_kinds[kind] += 1
        self.assertEqual(final_kinds, final["metrics"]["disjoint_pair_dispositions"])
        self.assertEqual(sum(final_kinds.values()), 117)
        fields = []
        for d in review["patch_deltas"]:
            self.assertFalse(d["current_admission"])
            self.assertTrue(d["source_locator"] and d["section"])
            for entity,field,value in d["fields"]:
                self.assertIn(entity,cat)
                self.assertIsInstance(value,(int,float))
                fields.append((entity,field,d["source_patch"]))
        self.assertEqual(len(fields),len(set(fields)))
        self.assertEqual(len(fields),m["patch_delta_fields"])
        e = {x["id"]:x for x in review["conditional_examples"]}
        self.assertAlmostEqual(e["ordinary_haste"]["result"],12/(1+50/100))
        self.assertEqual(e["haste_frequency_vs_item_timer"]["result"],4)
        self.assertEqual(e["rod_veteran_mana_delta"]["result"],5*40)
        self.assertAlmostEqual(e["luden_first_packet"]["result"],80+0.09*200)
        self.assertAlmostEqual(e["luden_later_packet"]["result"],22.5+0.014*200)
        self.assertEqual(len(e),m["conditional_examples"])
        self.assertEqual(m["remaining_unclassified_candidate_pairs"],0)
        self.assertEqual(m["new_special_pair_links"],0)
        self.assertEqual(m["exact_current_pair_admissions"],0)
        self.assertFalse(review["runtime_activation_allowed"] or review["release_admitted"])

    def test_static_residual_review_preserves_all_source_limited_signatures(self):
        r=self.r
        v=r["static_residual_review"]
        prev=r["predicate_resolution"]
        expected={k for k,x in prev["signatures"].items() if x["route"]=="source_limited"}
        self.assertEqual(set(v["signature_dispositions"]),expected)
        m=v["metrics"]
        self.assertEqual(len(expected),m["signatures_reviewed"])
        self.assertEqual(m["prior_source_limited_pairs"],prev["metrics"]["disjoint_pair_routes"]["source_limited"])
        counts={"direct_stat_boundary":0,"partial_documentary_source_limited":0}
        for k,x in v["signature_dispositions"].items():
            self.assertEqual(x["pair_incidence"],prev["signatures"][k]["distinct_residual_pairs"])
            self.assertIn(x["finding_ref"],v["findings"])
            self.assertTrue(x["precise_remaining_question"])
            self.assertFalse(x["current_admission"])
            self.assertIsNone(x["actual_result"])
            counts[x["source_review_status"]]+=1
        self.assertEqual(counts,m["disjoint_signature_dispositions"])
        self.assertEqual(sum(m["disjoint_pair_dispositions"].values()),m["prior_source_limited_pairs"])
        for f in v["findings"].values():
            self.assertTrue(f["boundary"] and f["remaining"] and f["refs"])
            self.assertTrue(set(f["refs"])<=set(v["source_index"]))
        self.assertEqual(len({x["source_locator"] for x in v["source_index"].values()}),m["source_pages_used"])
        self.assertEqual(len(v["findings"]),m["documentary_findings"])
        e={x["id"]:x for x in v["conditional_examples"]}
        for id in ("catalyst_cap","rod_cap"):
            x=e[id]; i=x["inputs"]
            self.assertAlmostEqual(x["value"],min(i["cap"],i["eligible_mana_spent"]*i["heal_ratio"]))
        self.assertEqual(e["rod_damage_restore"]["value"],300*.2)
        self.assertEqual(e["harmonic_heal"]["value"],300*.3)
        self.assertEqual(e["harmonic_shield"]["value"],400*.35)
        self.assertEqual(e["diadem_tick"]["value"],2000*.008)
        self.assertEqual(e["randuin_physical_crit"]["value"],200*(1-.3))
        self.assertEqual(len(e),m["conditional_examples"])
        for x in e.values():
            self.assertFalse(x["current_admission"])
            self.assertIsNone(x["actual_result"])
        self.assertTrue(v["bounded_documentary_queue_reviewed"])
        self.assertFalse(v["all_possible_sources_exhausted"] or v["all_current_pair_mechanics_verified"])
        self.assertEqual(m["unreviewed_in_bounded_queue"],0)
        self.assertEqual(m["new_special_pair_links"],0)
        self.assertEqual(m["exact_current_pair_admissions"],0)
        self.assertFalse(v["runtime_activation_allowed"] or v["release_admitted"])

    def test_qa_review_owner_pointer_and_corrected_reference_membership(self):
        r = self.r
        q = r["qa_review"]
        m = q["metrics"]
        catalog = set(self.d["item_rift_scope"]["catalog_ids"])
        self.assertEqual(len(catalog),m["historical_catalog_identities"])
        self.assertEqual(len(catalog)*(len(catalog)-1)//2,m["historical_unordered_distinct_pairs"])
        self.assertEqual(m["historical_covered_pairs"]+m["historical_residual_pairs"],m["historical_unordered_distinct_pairs"])
        self.assertEqual(m["prior_final_pair_partition"],r["static_residual_review"]["metrics"]["disjoint_pair_dispositions"])
        intake = load("evidence/owner_client_tooltip_intake_2026-12-10.json")
        files = {f["id"]: f for folder in intake["folders"] if folder["name"]=="Items" for f in folder["files"]}
        attachments = {f["sha256"]: f for f in intake["direct_owner_attachments"]}
        aliases = intake["reconciliation"]["identity_aliases"]
        pools = {k:set(v["members"]) for block in ("root_rule_expansion","scaling_context_expansion","temporal_event_expansion") for k,v in r[block]["pools"].items()}
        original = {k:set(v) for k,v in pools.items()}
        seen = set()
        touched = set()
        for x in q["owner_documentary_precedence"]:
            entity, field = x["entity_id"], x["field"]
            self.assertIn(entity,catalog)
            self.assertNotIn((entity,field),seen)
            seen.add((entity,field))
            if x["source_kind"]=="owner_tooltip":
                sample=files[x["file_id"]]["sample"]
                self.assertEqual(aliases[sample["entity_candidate"]]["entity_id"],entity)
                value=sample["facts"][field]
            else:
                sample=attachments[x["attachment_sha256"]]
                self.assertEqual(sample["entity_id"],entity)
                value=sample["facts"][field]
            self.assertEqual(value,x["preferred_value"])
            self.assertFalse(x["current_admission"])
            if "pool" in x:
                pools[x["pool"]].add(entity)
                touched.add(x["pool"])
        self.assertEqual(len(seen),m["owner_field_precedence_records"])
        self.assertEqual(sum("pool" in x for x in q["owner_documentary_precedence"]),7)
        self.assertEqual(next(x["preferred_value"] for x in q["owner_documentary_precedence"] if x["entity_id"]=="item:tear-of-the-goddess" and x["field"]=="mana_charge_gain"),5)
        ops = {"add_reference_membership":0,"exclude_from_target_reference_membership":0}
        for x in q["pool_membership_repairs"]:
            pool,entity=x["pool"],x["entity_id"]
            self.assertIn(entity,catalog)
            touched.add(pool)
            self.assertTrue(x["sources"] and x["boundary"])
            self.assertFalse(x["current_admission"])
            for src in x["sources"]:
                self.assertTrue(src["source_locator"] and src["source_patch"] and src["section"])
            ops[x["operation"]]+=1
            if x["operation"]=="add_reference_membership":
                self.assertNotIn(entity,original[pool])
                pools[pool].add(entity)
            else:
                self.assertIn(entity,original[pool])
                pools[pool].remove(entity)
        self.assertEqual(ops["add_reference_membership"],m["pool_additions"])
        self.assertEqual(ops["exclude_from_target_reference_membership"],m["pool_exclusions"])
        self.assertEqual(sum(ops.values()),m["pool_membership_repairs"])
        self.assertEqual({k:len(pools[k]) for k in touched},m["affected_pool_effective_sizes"])
        self.assertIn("item:gunmetal-greaves",pools["lifesteal"])
        self.assertIn("item:nashor-s-tooth",pools["on_hit"])
        self.assertNotIn("item:tear-of-the-goddess",pools["ability_haste_stat"])
        self.assertNotIn("item:redemption",pools["periodic_ally_heal"])
        self.assertNotIn("item:redemption",pools["health_stat"])
        self.assertNotIn("item:bloodthirster",pools["personal_attack_speed_effect"])
        self.assertIn("item:tear-of-the-goddess",original["ability_haste_stat"])
        self.assertIn("item:redemption",original["periodic_ally_heal"])
        roles=q["event_role_boundaries"]
        self.assertIsNone(roles["ardent_censer"]["generic_onhit_propagation"])
        self.assertFalse(roles["harmonic_echo"]["damage_payload"] or roles["staff_of_flowing_water"]["damage_payload"])
        self.assertFalse(roles["essence_reaver"]["mana_cost_refund"])
        self.assertIsNone(roles["tear"]["attack_trigger"])
        findings={x["id"]:x for x in q["semantic_findings"]}
        self.assertEqual(len(findings),m["findings"])
        self.assertEqual(sum(x["severity"]=="high" for x in findings.values()),m["high_severity_findings"])
        self.assertEqual(findings["luden_target_count_conflict"]["conditional_target_counts"],[4,5])
        self.assertTrue(all(not x["current_admission"] and x["remaining"] for x in findings.values()))
        self.assertFalse(q["acceptance"]["all_historical_references_semantically_verified"] or q["acceptance"]["all_current_pair_mechanics_verified"])
        self.assertEqual(m["new_special_pair_links"],0)
        self.assertEqual(m["exact_current_pair_admissions"],0)
        self.assertFalse(q["runtime_activation_allowed"] or q["release_admitted"])
