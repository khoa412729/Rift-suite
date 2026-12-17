import unittest
from tools.consumer_demand import current,project,current_models,slug
from tools.research_lookup import lookup

class ConsumerDemandTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.k,cls.c,cls.m,cls.l,cls.rec=current()
        # The recorded batches predate component-level research. New claims append;
        # validate their historical projections against that immutable prefix.
        cls.history=cls.l[:cls.rec["family_batch"]["ledger_after"]]
        cls.history_queue=[x["entity_id"] for x in cls.rec["family_batch"]["formula_reference_projection"]["rows"]]
    def test_full_roster_projection(self):
        actual=project(self.k,self.c,self.m,self.l,self.rec["identity_aliases"])
        expected=self.rec["inventory"]
        for field in ("roster","nominal_slots","role_counts","strategy_capability_rows","exact_name","explicit_name_alias","unresolved_rows","distinct_resolved_slots"):
            self.assertEqual(actual[field],expected[field],field)
        self.assertEqual(actual["coverage"],expected["after"])
        self.assertEqual(actual["unresolved_capability_rows"],self.rec["unresolved_capability_rows"])
        self.assertEqual(actual["ready_mechanism_rule_queue"],self.rec["ready_mechanism_rule_queue"])
    def test_before_after(self):
        new=set(self.rec["new_claim_ids"] + self.rec["continuation"]["new_claim_ids"] + self.rec["numerical_reference_batch"]["new_claim_ids"] + self.rec["accelerated_batch"]["new_claim_ids"] + self.rec["targeted_batch"]["new_claim_ids"] + self.rec["family_batch"]["new_claim_ids"])
        before=[r for r in self.history if r["id"] not in new]
        self.assertEqual(len(self.history)-len(before),len(new))
        self.assertEqual(project(self.k,self.c,self.m,before,self.rec["identity_aliases"])["coverage"],self.rec["inventory"]["before"])
    def test_no_unversioned_promotion(self):
        rows=[r for r in self.history if r["id"] in self.rec["new_claim_ids"]]
        self.assertEqual(len(rows),21)
        for r in rows:
            self.assertIn((r["patch"],r["region"],r["mode"]),(("unknown","unspecified","unspecified"),("7.3","global","standard_balance")))
            q=lookup(self.history,r["entity_id"],"effect.rule","7.3g","global","ranked")
            self.assertEqual(q["state"],"no_exact_scope")
            self.assertIsNone(q["canonical_value"])
            self.assertIn(r["id"],q["historical_or_other_scope_ids"])
    def test_alias_and_composite_boundary(self):
        p=project(self.k,self.c,self.m,self.l,{})
        self.assertEqual(p["exact_name"],self.rec["inventory"]["exact_name"])
        self.assertEqual(p["unresolved_rows"],self.rec["inventory"]["unresolved_rows"]+self.rec["inventory"]["explicit_name_alias"])
        self.assertTrue(any(r["ability"]=="Fling / Mega Adhesive" for r in p["unresolved_capability_rows"]))
        self.assertTrue(all(s.startswith("ability:hwei-") and len(s.split("-")[-1])==2 for s in p["coverage"]["distinct_subability_ids"]))
    def test_model_dependencies(self):
        result=current_models()
        for consumer in ("lab","yi"):
            self.assertEqual(result[consumer],self.rec["model_demand"][consumer])
        self.assertEqual(len(result["yi"]["outside_pinned_slots"]),5)
        self.assertTrue(all(x.startswith("ability:rek-sai-") for x in result["yi"]["outside_pinned_slots"]))
        self.assertEqual(result["lab"]["assets"]["items"]["catalog"],175)
        self.assertEqual(result["lab"]["assets"]["runes"]["catalog"],52)
    def test_composite_associations_not_exact_mapping(self):
        labels={(x["champion"],x["label"]):x for x in self.rec["identity_review"]["labels"]}
        actual={(x["champion"],x["ability"]) for x in self.rec["unresolved_capability_rows"]}
        self.assertEqual(set(labels),actual)
        known={"ability:"+slug(c["name"])+"-"+a["slot"].lower() for c in self.k["champions"] for a in c["abilities"]}
        for x in labels.values():
            self.assertTrue(all(i in known or i in self.rec["inventory"]["after"]["distinct_subability_ids"] for i in x["candidate_parents"]))
        self.assertEqual(labels[("Hwei","Pool of Reflection")]["candidate_parents"],["ability:hwei-ww"])
        self.assertEqual(len(labels[("Singed","Fling / Mega Adhesive")]["candidate_parents"]),2)
    def test_twitch_historical_scope_isolated(self):
        q=lookup(self.history,"ability:twitch-p","effect.rule","7.3","global","standard_balance")
        self.assertEqual(q["state"],"reference_only")
        self.assertIsNone(q["canonical_value"])
        self.assertIn("publisher-undated-twitch-p-rule-20261209",q["historical_or_other_scope_ids"])
        self.assertEqual(lookup(self.history,"ability:twitch-p","effect.rule","7.3g","global","ranked")["state"],"no_exact_scope")

    def test_c2_c3_continuation_scope(self):
        batch=self.rec["continuation"]
        rows=[r for r in self.history if r["id"] in batch["new_claim_ids"]]
        self.assertEqual(len(rows),14)
        self.assertEqual(sum(r["domain"]=="ability" for r in rows),4)
        for r in rows:
            q=lookup(self.history,r["entity_id"],r["field"],"7.3g","global","ranked")
            self.assertIsNone(q["canonical_value"])
            self.assertIn(r["id"],q["historical_or_other_scope_ids"])
            self.assertIn(r["patch"],("unknown","7.3","7.3g"))
        self.assertEqual(batch["shared_before"]-batch["shared_after"],4)
        self.assertEqual(batch["after"],self.rec["numerical_reference_batch"]["before"])
        prior=[r for r in self.history if r["id"] not in batch["new_claim_ids"] + self.rec["numerical_reference_batch"]["new_claim_ids"] + self.rec["accelerated_batch"]["new_claim_ids"] + self.rec["targeted_batch"]["new_claim_ids"] + self.rec["family_batch"]["new_claim_ids"]]
        self.assertEqual(project(self.k,self.c,self.m,prior,self.rec["identity_aliases"])["coverage"],batch["before"])

    def test_c4_rank_parameters(self):
        batch=self.rec["numerical_reference_batch"]
        rows=[r for r in self.history if r["id"] in batch["new_claim_ids"]]
        self.assertEqual(len(rows),12)
        by={(r["entity_id"],r["field"]):r["value"] for r in rows}
        self.assertEqual(by[("ability:tristana-w","damage.base_by_rank")],[80,120,160,200])
        self.assertEqual(by[("ability:tristana-r","damage.bonus_ad_ratio")],0.7)
        self.assertEqual(by[("ability:lucian-q","damage.base_by_rank")],[75,125,175,225])
        self.assertEqual(by[("ability:senna-r","damage.ap_ratio")],0.7)
        self.assertEqual({f for e,f in by if e=="ability:senna-q"},{"damage.base_by_rank"})
        for r in rows:
            self.assertEqual((r["patch"],r["region"],r["mode"]),("7.3","global","standard_balance"))
            self.assertIn(r["entity_id"],self.history_queue)
            self.assertIsNone(lookup(self.history,r["entity_id"],r["field"],"7.3g","global","ranked")["canonical_value"])
        self.assertEqual(batch["formula_queue_before"],batch["formula_queue_after"])
        self.assertEqual(batch["after"],self.rec["accelerated_batch"]["before"])
        prior=[r for r in self.history if r["id"] not in batch["new_claim_ids"] + self.rec["accelerated_batch"]["new_claim_ids"] + self.rec["targeted_batch"]["new_claim_ids"] + self.rec["family_batch"]["new_claim_ids"]]
        self.assertEqual(project(self.k,self.c,self.m,prior,self.rec["identity_aliases"])["coverage"],batch["before"])

    def test_accelerated_batch(self):
        batch=self.rec["accelerated_batch"]
        rows=[r for r in self.history if r["id"] in batch["new_claim_ids"]]
        self.assertEqual(len(rows),batch["ledger_after"]-batch["ledger_before"])
        self.assertEqual(batch["ledger_after"],self.rec["targeted_batch"]["ledger_before"])
        self.assertTrue(all(r["mode"]=="standard_balance" and r["region"]=="global" for r in rows))
        self.assertEqual(batch["after"],self.rec["targeted_batch"]["before"])
        prior=[r for r in self.history if r["id"] not in batch["new_claim_ids"] + self.rec["targeted_batch"]["new_claim_ids"] + self.rec["family_batch"]["new_claim_ids"]]
        self.assertEqual(project(self.k,self.c,self.m,prior,self.rec["identity_aliases"])["coverage"],batch["before"])
        self.assertEqual(batch["shared_before"],batch["shared_after"])
        self.assertEqual(batch["formula_queue_unchanged"],len(self.history_queue))
        for r in rows:
            self.assertIsNone(lookup(self.history,r["entity_id"],r["field"],"7.3g","global","ranked")["canonical_value"])

    def test_targeted_batch_scope_and_dependencies(self):
        from tools.consumer_demand import scoped_reference_projection
        batch=self.rec["targeted_batch"]
        rows=[r for r in self.history if r["id"] in batch["new_claim_ids"]]
        self.assertEqual(len(rows),batch["ledger_after"]-batch["ledger_before"])
        self.assertEqual(batch["ledger_after"],self.rec["family_batch"]["ledger_before"])
        self.assertEqual(batch["after"],self.rec["family_batch"]["before"])
        self.assertTrue(all(r["region"]=="global" and r["mode"]=="standard_balance" for r in rows))
        self.assertEqual(set(batch["shared_before"])-set(batch["shared_after"]),{"ability:corki-e","ability:malphite-e"})
        self.assertEqual({x["entity_id"] for x in batch["shared_review"]},set(batch["shared_before"]))
        for x in batch["shared_review"]:
            self.assertFalse(x["community_content_ingested"])
        snapshot=[r for r in self.history if r["id"] not in self.rec["family_batch"]["new_claim_ids"]]
        prior=[r for r in snapshot if r["id"] not in batch["new_claim_ids"]]
        self.assertEqual(project(self.k,self.c,self.m,prior,self.rec["identity_aliases"])["coverage"],batch["before"])
        queue=self.history_queue
        self.assertEqual(len(queue),66)
        projection=batch["formula_reference_projection"]
        actual=scoped_reference_projection(queue,snapshot)
        self.assertEqual(actual,projection["rows"])
        self.assertEqual(sum(bool(x["groups"]) for x in actual),projection["after_nonempty"])
        self.assertEqual(sum(bool(x["groups"]) for x in scoped_reference_projection(queue,prior)),projection["before_nonempty"])
        for r in rows:
            self.assertIsNone(lookup(self.history,r["entity_id"],r["field"],"7.3g","global","ranked")["canonical_value"])

    def test_family_batch_provenance_and_scope(self):
        from tools.consumer_demand import scoped_reference_projection
        batch=self.rec["family_batch"]
        rows=[r for r in self.history if r["id"] in batch["new_claim_ids"]]
        self.assertEqual(len(rows),batch["ledger_after"]-batch["ledger_before"])
        self.assertEqual(len(self.history),batch["ledger_after"])
        self.assertEqual(batch["after"],project(self.k,self.c,self.m,self.history,self.rec["identity_aliases"])["coverage"])
        self.assertEqual(set(batch["shared_before"])-set(batch["shared_after"]),{"ability:jax-e","ability:morgana-e","ability:tryndamere-r"})
        prior=[r for r in self.history if r["id"] not in batch["new_claim_ids"]]
        self.assertEqual(project(self.k,self.c,self.m,prior,self.rec["identity_aliases"])["coverage"],batch["before"])
        queue=self.history_queue
        actual=scoped_reference_projection(queue,self.history)
        self.assertEqual(actual,batch["formula_reference_projection"]["rows"])
        self.assertEqual(len(queue),66)
        self.assertTrue(all(not x["source_import"] and x["disposition"]=="exact_7.3g_mechanism_open" for x in batch["shared_trace"]))
        self.assertEqual({x["entity_id"] for x in batch["shared_trace"]},set(batch["shared_before"]))
        self.assertIn(batch["consumer_conflict_candidate"]["core_reference_id"],batch["new_claim_ids"])
        self.assertIn(batch["consumer_conflict_candidate"]["strategy_claim_id"],{c["id"] for c in self.c})
        for r in rows:
            self.assertIsNone(lookup(self.history,r["entity_id"],r["field"],"7.3g","global","ranked")["canonical_value"])
            self.assertEqual((r["region"],r["mode"]),("global","standard_balance"))

    def test_historical_prefix_preserved(self):
        # Existing receipts require append-only additions; deletion/reordering
        # inside the historical prefix is an explicit migration, not refresh.
        history_ids=[r["id"] for r in self.history]
        self.assertEqual(history_ids,self.rec["component_demand"]["historical_ledger"]["ordered_claim_ids"])
        self.assertEqual(len(history_ids),len(set(history_ids)))
        self.assertEqual(len(history_ids),self.rec["family_batch"]["ledger_after"])

    def test_rune_resolution_catalog_and_source_boundaries(self):
        from tools.r2_local_reader import read_originals
        from tools.check_research_batch import load
        from tools.consumer_demand import ROOT
        batch = self.rec["rune_resolution"]
        _, pack = read_originals(ROOT.parent / "laboratory", load("baseline/r2_manifest.json"))
        catalog = {"rune:" + slug(name): name for name in pack["runes"]}
        inventory = batch["inventory"]
        self.assertEqual(len(inventory), 52)
        self.assertEqual({r["entity_id"] for r in inventory}, set(catalog))
        self.assertEqual(batch["stats"]["catalog"], len(catalog))
        snapshot = self.l[:batch["ledger_prefix"]]
        claims = {r["id"]: r for r in snapshot}
        self.assertTrue(set(batch["added_claim_ids"]) <= set(claims))
        for row in inventory:
            entity = row["entity_id"]
            ptr = row["inherited_pointer"]
            self.assertEqual(ptr["locator"], ["runes", catalog[entity]])
            self.assertEqual(ptr["blob"], "daeb85e3e815c2e2d6a00bb7e3261c692064c8ee")
            self.assertEqual(ptr["state"], "inherited_reference")
            self.assertNotIn("value", ptr)
            self.assertEqual(row["exact_current_scope"], "unverified")
            self.assertEqual(row["consumer_admission"], "blocked")
            self.assertEqual(len(row["open_questions"]), 2)
            publisher = [r for r in snapshot if r["entity_id"] == entity and r["source_id"] == "riot_global" and r["value"] is not None]
            self.assertEqual(row["publisher_claim_ids"], sorted(r["id"] for r in publisher))
            self.assertEqual(row["publisher_effect_rule_ids"], sorted(r["id"] for r in publisher if r["field"] == "effect.rule"))
            self.assertEqual(row["availability_ids"], sorted(r["id"] for r in publisher if r["field"] == "availability.status"))
            for claim_id in row["publisher_numeric_ids"]:
                claim = claims[claim_id]
                self.assertEqual(claim["entity_id"], entity)
                self.assertTrue(type(claim["value"]) in (int, float, list))
            if row["layout"]:
                layout = row["layout"]
                claim = claims[layout["claim_id"]]
                self.assertEqual(claim["entity_id"], "game_rule:rune-path-layout")
                self.assertEqual(claim["patch"], layout["patch"])
        self.assertEqual(batch["stats"]["publisher_effect"], sum(bool(r["publisher_effect_rule_ids"]) for r in inventory))
        self.assertEqual(batch["stats"]["typed_numeric"], sum(bool(r["publisher_numeric_ids"]) for r in inventory))
        self.assertEqual(batch["stats"]["availability_history"], sum(bool(r["availability_ids"]) for r in inventory))
        self.assertEqual(batch["stats"]["known_layout_rows"], sum(bool(r["layout"]) for r in inventory))
        self.assertEqual(batch["stats"]["explicit_questions"], sum(len(r["open_questions"]) for r in inventory))
        self.assertEqual(batch["stats"]["admitted"], 0)
        indexed = {r["entity_id"]: r for r in inventory}
        self.assertEqual(indexed["rune:manaflow-band"]["layout"]["path"], "sorcery")
        self.assertEqual(indexed["rune:manaflow-band"]["publisher_effect_rule_ids"], [])
        self.assertEqual(indexed["rune:nimbus-cloak"]["layout"]["path"], "resolve")
        self.assertEqual(indexed["rune:nimbus-cloak"]["layout"]["row"], 3)


    def test_rune_numeric_batch_same_source_and_scope(self):
        from tools.field_types import validate_field
        batch = self.rec["rune_numeric_batch"]
        snapshot = self.l[:batch["ledger_prefix"]]
        claims = {r["id"]: r for r in snapshot}
        prior = {r["id"] for r in snapshot[:batch["ledger_before"]]}
        added = batch["added_claim_ids"]
        self.assertEqual(len(added), batch["ledger_prefix"] - batch["ledger_before"])
        self.assertEqual(set(added), set(claims) - prior)
        self.assertEqual(set(added), set(batch["source_parent_claim_ids"]))
        for claim_id in added:
            row = claims[claim_id]
            parent = claims[batch["source_parent_claim_ids"][claim_id]]
            self.assertIn(parent["id"], prior)
            self.assertEqual(parent["field"], "effect.rule")
            for key in ("entity_id", "patch", "region", "mode", "source_id", "source_locator", "upstream_identity"):
                self.assertEqual(row[key], parent[key])
            self.assertTrue(type(row["value"]) in (int, float, list))
            validate_field(row)
            self.assertIsNone(lookup(snapshot, row["entity_id"], row["field"], "7.3g", "global", "ranked")["canonical_value"])
        self.assertEqual({r["entity_id"] for r in batch["inventory"]}, {r["entity_id"] for r in self.rec["rune_resolution"]["inventory"]})
        for row in batch["inventory"]:
            expected = sorted(r["id"] for r in snapshot if r["entity_id"] == row["entity_id"] and r["source_id"] == "riot_global" and (type(r["value"]) in (int, float) or isinstance(r["value"], list) and all(type(v) in (int, float) for v in r["value"])))
            self.assertEqual(row["numeric_claim_ids"], expected)
            self.assertEqual(row["consumer_admission"], "blocked")
        self.assertEqual(batch["stats"]["typed_numeric_after"], sum(bool(r["numeric_claim_ids"]) for r in batch["inventory"]))
        self.assertEqual(batch["stats"]["missing_numeric"], ["rune:manaflow-band"])
        self.assertEqual(batch["stats"]["admitted"], 0)


    def test_rune_mechanism_layout_batch(self):
        from tools.field_types import validate_field
        batch = self.rec["rune_mechanism_layout_batch"]
        snapshot = self.l[:batch["ledger_prefix"]]
        claims = {r["id"]: r for r in snapshot}
        rows = snapshot[batch["ledger_before"]:]
        self.assertEqual([r["id"] for r in rows], batch["added_claim_ids"])
        self.assertEqual(len(claims), len(snapshot))
        previous = {(r["entity_id"], r["field"], r["patch"], r["region"], r["mode"], r["source_id"]) for r in snapshot[:batch["ledger_before"]]}
        for row in rows:
            key = tuple(row[k] for k in ("entity_id", "field", "patch", "region", "mode", "source_id"))
            self.assertNotIn(key, previous)
            previous.add(key)
            validate_field(row)
            self.assertEqual((row["region"], row["mode"], row["source_id"]), ("global", "standard_balance", "riot_global"))
            self.assertIsNone(lookup(snapshot, row["entity_id"], row["field"], "7.3g", "global", "ranked")["canonical_value"])
        catalog = {r["entity_id"] for r in self.rec["rune_resolution"]["inventory"]}
        inventory = batch["inventory"]
        self.assertEqual(len(inventory), 52)
        self.assertEqual({r["entity_id"] for r in inventory}, catalog)
        for row in inventory:
            expected = sorted(r["id"] for r in snapshot if r["entity_id"] == row["entity_id"] and r["source_id"] == "riot_global" and r["field"] in ("selection.path", "selection.row"))
            self.assertEqual(row["position_claim_ids"], expected)
            self.assertEqual(row["exact_ranked_legality"], "unverified")
            self.assertFalse(row["admitted"])
            for fact in row["path_scopes"]:
                claim = claims[fact["claim_id"]]
                self.assertEqual((claim["entity_id"], claim["field"], claim["patch"], claim["value"]), (row["entity_id"], "selection.path", fact["patch"], fact["path"]))
            for fact in row["row_scopes"]:
                claim = claims[fact["claim_id"]]
                self.assertEqual((claim["entity_id"], claim["field"], claim["patch"], claim["value"]), (row["entity_id"], "selection.row", fact["patch"], fact["row"]))
                self.assertIn(fact["row"], (1, 2, 3))
        self.assertEqual(batch["stats"]["path_referenced"], sum(bool(x["path_scopes"]) for x in inventory))
        self.assertEqual(batch["stats"]["row_referenced"], sum(bool(x["row_scopes"]) for x in inventory))
        self.assertEqual(batch["stats"]["exact_ranked_legal"], 0)
        self.assertEqual(batch["stats"]["typed_mechanism_additions"], sum(r["domain"] == "rune" and not r["field"].startswith("selection.") for r in rows))
        mana = next(x for x in inventory if x["entity_id"] == "rune:manaflow-band")
        self.assertEqual([(x["patch"], x["row"]) for x in mana["row_scopes"]], [("7.1", 1)])
        self.assertFalse(any(r["entity_id"] == "rune:manaflow-band" and r["field"] == "effect.rule" and r["value"] is not None for r in snapshot))
        self.assertEqual(set(batch["noncatalog_references"]), {r["id"] for r in rows if r["domain"] == "rune" and r["entity_id"] not in catalog})


    def test_rune_consumer_layout_reconciliation(self):
        import hashlib
        import itertools
        import json
        import re
        from tools.consumer_demand import ROOT
        from tools.r2_local_reader import read_originals
        from tools.check_research_batch import load
        rec = self.rec["rune_consumer_layout_reconciliation"]
        raw = (ROOT.parent / rec["source"]["path"]).read_bytes()
        self.assertEqual(hashlib.sha1(b"blob " + str(len(raw)).encode() + b"\0" + raw).hexdigest(), rec["source"]["blob"])
        source = raw.decode("utf-8")
        literal = re.search(r"^const RUNE_TREES=(.*);$", source, re.M).group(1)
        trees = json.loads(re.sub(r"([A-Za-z]+):(?=\[)", r'"\1":', literal))
        keys = json.loads(re.search(r"^const KEYSTONES=new Set\((.*)\);$", source, re.M).group(1))
        foundation = json.loads(re.search(r"^const FOUNDATION = (.*);$", source, re.M).group(1))
        _, pack = read_originals(ROOT.parent / "laboratory", load("baseline/r2_manifest.json"))
        catalog = {"rune:" + slug(n): n for n in pack["runes"]}
        slots = {"rune:" + slug(n): ("keystone", None) for n in keys}
        for tree, rows in trees.items():
            for i, row in enumerate(rows, 1):
                for n in row:
                    eid = "rune:" + slug(n)
                    self.assertNotIn(eid, slots)
                    slots[eid] = (tree.lower(), i)
        self.assertEqual(set(slots), set(catalog))
        self.assertEqual(len(slots), 52)
        self.assertEqual(len(keys), 13)
        inv = rec["inventory"]
        self.assertEqual({x["entity_id"] for x in inv}, set(slots))
        self.assertEqual(len(inv), len(slots))
        for row in inv:
            self.assertEqual((row["declared_path"], row["declared_row"]), slots[row["entity_id"]])
            self.assertFalse(row["admitted"])
            for p in row["publisher_path_comparison"]:
                self.assertEqual(p["agrees"], p["path"] == row["declared_path"])
            for p in row["publisher_row_comparison"]:
                self.assertEqual(p["agrees"], p["row"] == row["declared_row"])
        mismatch = rec["historical_conflicts"]["path"]
        self.assertEqual([x["entity_id"] for x in mismatch], ["rune:nimbus-cloak"])
        self.assertEqual((mismatch[0]["consumer_path"], mismatch[0]["publisher_path"], mismatch[0]["patch"]), ("sorcery", "resolve", "7.1"))
        def pages(layout):
            out = set()
            for tree, rows in layout.items():
                other = [n for t, rr in layout.items() if t != tree for rr2 in rr for n in rr2]
                out.update(itertools.product(*rows, other))
            return out
        original = pages(trees)
        self.assertEqual(rec["structural_selection"]["minor_pages"], len(original))
        self.assertEqual(rec["structural_selection"]["pages_with_keystones"], len(original) * len(keys))
        self.assertEqual(len(original), 4008)
        trees["Sorcery"][2].remove("Nimbus Cloak")
        trees["Resolve"][2].append("Nimbus Cloak")
        alternative = pages(trees)
        delta = rec["hypothetical_nimbus_relocation"]
        self.assertEqual(delta["minor_pages"], len(alternative))
        self.assertEqual(delta["minor_pages_removed"], len(original - alternative))
        self.assertEqual(delta["minor_pages_added"], len(alternative - original))
        self.assertTrue(delta["not_adopted"])
        for row in rec["inherited_text_audit"]["inventory"]:
            name = catalog[row["entity_id"]]
            self.assertEqual(row["same_text"], pack["runes"][name] == foundation["runes"][name])
            self.assertEqual(row["r2_has_numeric_token"], bool(re.search(r"\d", pack["runes"][name])))
            self.assertEqual(row["strategy_has_numeric_token"], bool(re.search(r"\d", foundation["runes"][name])))
        self.assertEqual(rec["stats"]["exact_ranked_admitted"], 0)


    def test_nimbus_owner_ui_reference_boundaries(self):
        from tools.check_research_batch import load
        import re
        rec = self.rec["rune_nimbus_owner_ui_receipt"]
        self.assertEqual(rec["entity_id"], "rune:nimbus-cloak")
        self.assertEqual(rec["status"], "interface_reference_only_unreviewed")
        self.assertTrue(re.fullmatch(r"[0-9a-f]{64}", rec["attachment"]["sha256"]))
        self.assertEqual(rec["attachment"]["bytes"], 55710)
        self.assertEqual((rec["attachment"]["width"], rec["attachment"]["height"]), (2048, 942))
        scope = rec["scope"]
        self.assertTrue(all(scope[k] is None for k in ("capture_date", "patch", "region", "mode")))
        self.assertFalse(scope["gameplay_test"])
        self.assertFalse(rec["admitted"])
        ui = rec["observed_interface"]
        self.assertEqual((ui["path"], ui["row"]), ("sorcery", 3))
        self.assertEqual(ui["stats"]["bonus_movement_speed_ratio_range"], [0.1, 0.4])
        self.assertEqual(ui["stats"]["duration_seconds"], 3)
        self.assertIsNone(ui["exact_cooldown_mapping"])
        prior = self.rec["rune_consumer_layout_reconciliation"]
        nimbus = next(x for x in prior["inventory"] if x["entity_id"] == rec["entity_id"])
        self.assertEqual((ui["path"], ui["row"]), (nimbus["declared_path"], nimbus["declared_row"]))
        ledger = {r["id"]: r for r in self.l}
        old = ledger[rec["comparison"]["historical_7_1_claim_id"]]
        self.assertEqual((old["patch"], old["value"]), ("7.1", "resolve"))
        self.assertEqual(ledger[rec["comparison"]["historical_3_2_rule_id"]]["patch"], "3.2")
        self.assertNotIn(rec["id"], ledger)
        self.assertFalse(any(x["id"] == rec["id"] for x in load("evidence/submissions.json")["submissions"]))
