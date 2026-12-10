"""Count finite documentary review cells and deduplicated named issues.
Read existing strict item projection, closure and owner extracts; no new data catalog.
"""
from collections import Counter, defaultdict
import re
import math

DIMENSIONS = ("identity_and_availability", "price", "complete_stat_set",
              "recipe_or_upgrade", "all_effect_components", "activation_and_targets",
              "timing_and_limits", "exceptions_and_variants", "patch_continuity")
ACTIVE = "document_review_required"
ADDRESSED = "reference_addressed"
HISTORICAL = {"historical_publisher_scope_resolved", "historical_lineage_resolved",
              "alternate_mode_excluded", "scoped_positive_health_reference_omission_not_removal",
              "single_displayed_stat_no_double_count"}


def _slug(s):
    return "item:" + re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def _field(s):
    if s in {"price", "gold", "price_gold", "displayed_price_gold"}:
        return "price"
    if s.startswith(("stats.", "effect.")):
        return s
    stats = {"max_health": "health", "health": "health", "max_mana": "mana",
             "attack_damage": "attack_damage", "ability_power": "ability_power",
             "attack_speed_bonus": "attack_speed_bonus", "critical_strike_chance": "critical_chance",
             "armor": "armor", "magic_resistance": "magic_resistance", "ability_haste": "ability_haste",
             "movement_speed": "movement_speed_flat", "adaptive_ad": "adaptive_attack_damage",
             "adaptive_ap": "adaptive_ability_power"}
    return "stats." + stats[s] if s in stats else "effect." + s


def _tokens(obj):
    if isinstance(obj, dict):
        out = {v for k, v in obj.items() if k in
               {"claim_id", "source_locator", "source_blob", "sha256", "capture_id"}
               and isinstance(v, str)}
        for v in obj.values():
            out.update(_tokens(v))
        return out
    if isinstance(obj, list):
        out = set()
        for v in obj:
            out.update(_tokens(v))
        return out
    return set()


def _decisions(rows, entries, evidence):
    seen = set()
    for d in rows:
        key = d["id"]
        if (key not in entries or key in seen or d["status"] not in
                {ACTIVE, ADDRESSED, "source_limited"} or
                not d.get("reason", "").strip() or not d.get("reviewed_at") or
                not d.get("evidence") or not set(d["evidence"]) <= evidence[key]):
            raise ValueError("invalid gap decision: " + key)
        entries[key]["status"] = d["status"]
        entries[key]["decision"] = d
        seen.add(key)


def _owner_index(intake, ids, policy):
    pr = intake["owner_source_priority"]
    if (pr["project_target_patch"] != "7.3h" or not pr["owner_confirmed_latest_as_of"]
            or pr["canonical_admission"] is not False):
        raise ValueError("owner evidence scope mismatch")
    mapped = defaultdict(lambda: defaultdict(list))
    direct, unmapped, mapped_images = {}, [], []
    aliases = policy["owner_name_aliases"]
    for folder in intake["folders"]:
        if folder["name"] != "Items":
            continue
        for img in folder["files"]:
            sample = img.get("sample")
            if not sample:
                continue
            name = sample["entity_candidate"]
            parts = [s.strip() for s in name.split("/")]
            candidates = {aliases[p] for p in parts if p in aliases}
            candidates.update(_slug(p) for p in parts if _slug(p) in ids)
            if len(candidates) != 1:
                unmapped.append({"capture_id": img["id"], "entity_candidate": name})
                continue
            entity = candidates.pop()
            if entity not in ids:
                raise ValueError("invalid owner alias")
            mapped_images.append(img["id"])
            for field in sample["facts"]:
                mapped[entity][_field(field)].append({"capture_id": img["id"],
                    "sha256": sample["sha256"], "field": field})
    for row in intake.get("direct_owner_attachments", []):
        entity = row["entity_id"]
        if entity not in ids:
            unmapped.append({"capture_id": row["sha256"], "entity_candidate": entity})
            continue
        if (entity in direct or row["project_target_patch"] != "7.3h"
                or row["canonical_admission"] is not False or row["gameplay_verified"] is not False):
            raise ValueError("direct owner evidence requires compatible scope and reconciliation")
        direct[entity] = row
        for field in row["facts"]:
            mapped[entity][_field(field)].append({"capture_id": row["sha256"],
                "sha256": row["sha256"], "field": field})
    return mapped, direct, unmapped, mapped_images


def single_item_gap_counter(projection, closure, intake):
    if ((projection["target_patch"], projection["map"], projection["mode"]) !=
            ("7.3h", "summoners_rift", "standard_balance") or
            projection.get("inherited_values_exported") is not False):
        raise ValueError("verified standard Rift inherited projection required")
    policy = closure["gap_counter_policy"]
    if policy["schema"] != 1:
        raise ValueError("invalid gap policy")
    rows = projection["rows"]
    ids = {r["entity_id"] for r in rows}
    if len(ids) != len(rows):
        raise ValueError("duplicate item")
    owner, direct, unmapped, mapped_images = _owner_index(intake, ids, policy)
    issues, issue_evidence, conflicts, cells, cell_evidence = {}, {}, {}, {}, {}
    aliases = {(e, q): f for e, q, f in policy["question_conflict_aliases"]}
    if len(aliases) != len(policy["question_conflict_aliases"]):
        raise ValueError("duplicate question alias")
    used_aliases = set()
    explicit_questions = owner_unknowns = 0

    def issue(row, kind, field, status, suffix=""):
        e = row["entity_id"]
        key = e + "|" + kind + "|" + field + suffix
        if key in issues:
            raise ValueError("duplicate issue")
        issues[key] = {"id": key, "entity_id": e, "kind": kind, "field": field,
                       "status": status, "aliases": []}
        issue_evidence[key] = (_tokens(row["source_field_evidence"]) |
                               _tokens(row.get("depth_conflicts", [])) |
                               _tokens(row.get("final_community_reference") or {}) |
                               _tokens(list(owner.get(e, {}).values())))
        return key

    def route(q, lookup):
        state = lookup.get(q, ACTIVE)
        if state not in {ACTIVE, "empirical_detail_deferred", "cross_item_deferred"}:
            raise ValueError("invalid issue route")
        return state

    for row in rows:
        e = row["entity_id"]
        for c in row["static_conflict_dispositions"]:
            field = c["field"]
            state = "historical_resolved" if c["disposition"] in HISTORICAL else ACTIVE
            if (e == "item:blade-of-the-ruined-king" and field == "effect.target_current_health_ratio_melee"
                    and e in direct and field in direct[e]["facts"]
                    and direct[e].get("field_selection") == "preferred_current_documentary_reference"):
                state = "owner_visible_field_preferred"
            key = issue(row, "conflict", field, state)
            issues[key]["source_disposition"] = c["disposition"]
            conflicts[(e, field)] = key
        for ref in row.get("same_patch_stat_disagreements", []):
            if (e, ref["field"]) in conflicts:
                issues[conflicts[(e, ref["field"])]]["aliases"].append("same_patch:" + ref["source_patch"])
            else:
                issue(row, "same_patch_stat", ref["field"], ACTIVE, "|" + ref["source_patch"])
    for row in rows:
        e = row["entity_id"]
        for q in (row.get("final_community_reference") or {}).get("remaining_source_questions", []):
            explicit_questions += 1
            if (e, q) in aliases:
                key = conflicts.get((e, aliases[(e, q)]))
                if not key or (e, q) in used_aliases:
                    raise ValueError("invalid question conflict alias")
                issues[key]["aliases"].append(q)
                used_aliases.add((e, q))
            else:
                issue(row, "question", q, route(q, policy["question_routes"]))
        if e in direct:
            for q in direct[e].get("unknowns", []):
                owner_unknowns += 1
                issue(row, "owner_unknown", q, route(q, policy["owner_unknown_routes"]))
    # Bounded, source-specific unresolved questions from publisher review.
    row_index = {r["entity_id"]: r for r in rows}
    for q in policy.get("publisher_questions", []):
        row = row_index.get(q["entity_id"])
        if (row is None or not q["field"].startswith("publisher_detail_")
                or not q["reason"].strip() or q["status"] != ACTIVE
                or q["current_admission"] is not False
                or not any(p["source_patch"] == q["source_patch"]
                           and p["source_locator"] == q["source_locator"]
                           for p in row["publisher_depth"])):
            raise ValueError("invalid publisher question")
        key = issue(row, "question", q["field"], ACTIVE)
        issues[key]["reason"] = q["reason"]
        issues[key]["source_patch"] = q["source_patch"]
        issues[key]["source_locator"] = q["source_locator"]
        explicit_questions += 1
    if used_aliases != set(aliases):
        raise ValueError("stale question conflict alias")
    # A scoped follow-up must identify the original named publisher question and
    # an exact same-item reference. Partial answers retain the source limitation.
    for d in policy["issue_decisions"]:
        if "named_card_review" not in d:
            continue
        review = d["named_card_review"]
        key = d["id"]
        entry = issues.get(key)
        e = (entry or {}).get("entity_id", "")
        locator = "https://wrstats.app/en/items/" + e.removeprefix("item:").replace("-s-", "s-")
        if (not entry or entry["kind"] != "question"
                or not entry["field"].startswith("publisher_detail_")
                or entry["status"] != ACTIVE
                or review["source_id"] != "wrstats"
                or review["source_locator"] != locator
                or review["source_patch"] not in {"7.3g", "7.3h", "unknown"}
                or not review["patch_basis"].strip()
                or (review["map"], review["mode"]) != ("summoners_rift", "standard_balance")
                or review["current_admission"] is not False
                or review["gameplay_verified"] is not False
                or not review["facts"].strip()
                or d["evidence"] != [entry["source_locator"], locator]
                or d["status"] not in {ADDRESSED, "source_limited"}
                or (d["status"] == "source_limited") != bool(review["remaining"].strip())):
            raise ValueError("invalid named card review")
        issue_evidence[key].update(d["evidence"])
        entry["reviewed_named_card"] = review
    # Wave 11: explicit question-level review of already recorded evidence.
    # Resolve the reference in place rather than copying source values or
    # inferring current mechanics from a card/patch note.
    wiki_locators = {
        "item:sheen": "https://wiki.leagueoflegends.com/en-us/WR%3ASheen",
        "item:trinity-force": "https://wiki.leagueoflegends.com/en-us/WR%3ATrinity_Force",
        "item:divine-sunderer": "https://wiki.leagueoflegends.com/en-us/WR%3ADivine_Sunderer",
    }
    for d in policy["issue_decisions"]:
        if "named_existing_review" not in d:
            continue
        review = d["named_existing_review"]
        key = d["id"]
        entry = issues.get(key)
        e = (entry or {}).get("entity_id")
        row = row_index.get(e)
        if (not entry or not row or entry["status"] != ACTIVE
                or entry["kind"] not in {"question", "owner_unknown"}
                or "named_card_review" in d
                or review["current_admission"] is not False
                or review["gameplay_verified"] is not False
                or not review["remaining"].strip()
                or review["map"] != "summoners_rift" or review["mode"] != "standard_balance"
                or d["status"] != "source_limited"):
            raise ValueError("invalid named existing review")
        kind = review["reference_kind"]
        fields = review["fields"]
        if not isinstance(fields, list) or len(fields) != len(set(fields)):
            raise ValueError("invalid named reference fields")
        if kind == "publisher_depth":
            matches = [p for p in row["publisher_depth"]
                       if p["source_patch"] == review["source_patch"]
                       and p["source_locator"] == review["source_locator"]
                       and p["source_id"] == "riot_global"
                       and p["map"] == "summoners_rift"
                       and p["mode"] == "standard_balance"
                       and p["current_admission"] is False]
            if (len(matches) != 1 or entry.get("source_locator") != review["source_locator"]
                    or entry.get("source_patch") != review["source_patch"]
                    or not fields or not set(fields) <= set(matches[0]["parameters"])):
                raise ValueError("invalid named publisher review")
            facts = {k: matches[0]["parameters"][k] for k in fields}
        elif kind == "final_community_reference":
            ref = row.get("final_community_reference") or {}
            if (entry["kind"] != "question"
                    or entry["field"] not in ref.get("remaining_source_questions", [])
                    or ref.get("source_locator") != review["source_locator"]
                    or ref.get("source_patch") != review["source_patch"]
                    or ref.get("current_admission") is not False
                    or not set(fields) <= set(ref.get("effect", {}))
                    or (not fields and ref.get("effect") != {})):
                raise ValueError("invalid named community review")
            facts = {k: ref["effect"][k] for k in fields}
        elif kind == "owner_direct":
            ref = direct.get(e) or {}
            if (entry["kind"] != "owner_unknown"
                    or entry["field"] not in ref.get("unknowns", [])
                    or review["source_locator"] != ref.get("sha256")
                    or review["source_patch"] != ref.get("project_target_patch")
                    or not fields or not set(fields) <= set(ref.get("facts", {}))):
                raise ValueError("invalid named owner review")
            facts = {k: ref["facts"][k] for k in fields}
        else:
            raise ValueError("unknown named reference kind")
        expected_evidence = [review["source_locator"]]
        extra = review.get("supplemental_reference")
        if extra:
            if (extra["current_admission"] is not False
                    or extra["source_patch"] != "unknown"
                    or extra["source_locator"] != wiki_locators.get(e)
                    or extra["source_id"] != "leagueoflegends_wiki"
                    or entry["field"] not in {"structure_damage_multiplier",
                                             "divine_sunderer_structure_multiplier"}
                    or extra["structure_damage_multiplier"] != .5
                    or not extra["retrieved_at"]):
                raise ValueError("invalid supplemental structure reference")
            expected_evidence.append(extra["source_locator"])
        if d["evidence"] != expected_evidence:
            raise ValueError("named review evidence mismatch")
        issue_evidence[key].update(expected_evidence)
        entry["reviewed_existing_reference"] = {**review, "facts": facts}
    _decisions(policy["issue_decisions"], issues, issue_evidence)
    by_issue = defaultdict(list)
    for i in issues.values():
        by_issue[i["entity_id"]].append(i)
    for row in rows:
        e = row["entity_id"]
        evidence = row["source_field_evidence"]
        if set(evidence) != set(DIMENSIONS):
            raise ValueError("invalid dimension set")
        ow = owner.get(e, {})
        final = row.get("final_community_reference") or {}
        stat_only = row["static_review_disposition"] == "stat_only_candidate_not_absence_proof"
        # Addressed means a bounded reference, not exact-current facts.
        # Inherited recipe pointers alone may omit full component costs.
        acq = any(row.get(k) for k in ("historical_recipe", "community_recipe",
                                     "residual_recipe_reference")) or bool(final.get("components")) or (row.get("inherited_recipe_arithmetic") or {}).get("arithmetic_valid") is True
        has_conflict = any(i["status"] == ACTIVE and i["kind"] in {"conflict", "same_patch_stat"}
                           for i in by_issue[e])
        defaults = {
            "identity_and_availability": ADDRESSED if row["strict_identity"] else ACTIVE,
            "price": ADDRESSED if evidence["price"]["references"] or "price" in ow else ACTIVE,
            "complete_stat_set": ADDRESSED if row["historical_stat_snapshots"] or final.get("stats") else ACTIVE,
            "recipe_or_upgrade": ADDRESSED if acq else ACTIVE,
            "all_effect_components": ACTIVE,
            "activation_and_targets": "applicability_pending" if stat_only else ACTIVE,
            "timing_and_limits": "applicability_pending" if stat_only else ACTIVE,
            "exceptions_and_variants": "applicability_pending" if stat_only else ACTIVE,
            "patch_continuity": ACTIVE if has_conflict else "exact_current_deferred",
        }
        for dim in DIMENSIONS:
            key = e + "|" + dim
            cells[key] = {"id": key, "entity_id": e, "dimension": dim,
                          "status": defaults[dim], "evidence_state": evidence[dim]["state"],
                          "reference_count": len(evidence[dim]["references"]), "current_admission": False}
            cell_evidence[key] = _tokens(evidence[dim]["references"]) | _tokens(list(ow.values()))
    # A manually reviewed publisher clause can identify a dimension even when
    # the parameter-name classifier cannot (for example, prose-only triggers).
    # Bind it to the exact existing scoped publisher row; no generic URL grant.
    for d in policy["dimension_decisions"]:
        if "publisher_patch" not in d:
            continue
        key = d["id"]
        if key not in cells or cells[key]["dimension"] not in {
                "all_effect_components", "activation_and_targets",
                "timing_and_limits", "exceptions_and_variants"}:
            raise ValueError("invalid publisher dimension review")
        row = row_index[cells[key]["entity_id"]]
        matches = [p for p in row["publisher_depth"]
                   if p["source_patch"] == d["publisher_patch"]
                   and p["source_id"] == "riot_global"
                   and p["map"] == "summoners_rift"
                   and p["mode"] == "standard_balance"
                   and p["current_admission"] is False
                   and d["evidence"] == [p["source_locator"]]]
        if len(matches) != 1 or d["status"] != ADDRESSED:
            raise ValueError("invalid publisher dimension evidence")
        cell_evidence[key].add(matches[0]["source_locator"])
        cells[key]["reviewed_publisher_reference"] = {
            "source_patch": matches[0]["source_patch"],
            "source_locator": matches[0]["source_locator"],
            "current_admission": False}
    # Explicitly reviewed scoped ledger rules and item cards. No automatic
    # dimension disposition from a source's mere presence.
    for d in policy["dimension_decisions"]:
        if "reviewed_rule_claim" not in d and "community_fields" not in d:
            continue
        key = d["id"]
        if (key not in cells or cells[key]["dimension"] not in DIMENSIONS[4:8]
                or d["status"] != ADDRESSED
                or sum(k in d for k in ("reviewed_rule_claim", "community_fields",
                                         "publisher_patch")) != 1):
            raise ValueError("invalid explicit effect review")
        row = row_index[cells[key]["entity_id"]]
        if "reviewed_rule_claim" in d:
            cid = d["reviewed_rule_claim"]
            if (d["evidence"] != [cid]
                    or cid not in row["integrated_field_review"]["claim_ids"]
                    or {"claim_id": cid, "field": "effect.rule"} not in
                       row["source_field_evidence"]["all_effect_components"]["references"]):
                raise ValueError("invalid scoped effect rule review")
            cell_evidence[key].add(cid)
            cells[key]["reviewed_effect_reference"] = {"claim_id": cid,
                                                        "current_admission": False}
        else:
            ref = row.get("final_community_reference") or {}
            fields = d["community_fields"]
            if (not fields or len(fields) != len(set(fields))
                    or not set(fields) <= set(ref.get("effect", {}))
                    or d["evidence"] != [ref.get("source_locator")]
                    or ref.get("current_admission") is not False):
                raise ValueError("invalid scoped card effect review")
            cell_evidence[key].add(ref["source_locator"])
            cells[key]["reviewed_effect_reference"] = {
                "source_locator": ref["source_locator"],
                "source_patch": ref["source_patch"], "fields": fields,
                "current_admission": False}
    # A reviewed card omission is only source-limited; never passive absence.
    for d in policy["dimension_decisions"]:
        if "community_omission" not in d:
            continue
        key = d["id"]
        if (key not in cells or cells[key]["dimension"] not in DIMENSIONS[4:8]
                or d["community_omission"] is not True
                or d["status"] != "source_limited"
                or any(k in d for k in ("reviewed_rule_claim", "community_fields", "publisher_patch"))):
            raise ValueError("invalid card omission disposition")
        ref = row_index[cells[key]["entity_id"]].get("final_community_reference") or {}
        if (ref.get("card_effect_omitted") is not True or ref.get("effect") != {}
                or not ref.get("stats") or ref.get("current_admission") is not False
                or d["evidence"] != [ref.get("source_locator")]):
            raise ValueError("invalid card omission evidence")
        cell_evidence[key].add(ref["source_locator"])
        cells[key]["reviewed_card_omission"] = {
            "source_locator": ref["source_locator"], "source_patch": ref["source_patch"],
            "passive_absence_confirmed": False, "current_admission": False}
    # Bounded follow-up for remaining named item dimensions: store actual
    # scoped facts and limitations, not a new catalog or current admission.
    followups = {}
    for review in policy.get("targeted_mechanism_reviews", []):
        e = review["entity_id"]
        slug = e.removeprefix("item:").replace("-s-", "s-")
        expected = "https://wrstats.app/en/items/" + slug
        sources = review["sources"]
        if (e not in row_index or e in followups
                or review["map"] != "summoners_rift" or review["mode"] != "standard_balance"
                or review["current_admission"] is not False
                or review["gameplay_verified"] is not False
                or not review["retrieved_at"] or not review["facts"]
                or not review["dimensions"] or not sources
                or sources[0]["source_id"] != "wrstats"
                or sources[0]["source_locator"] != expected
                or sources[0]["source_patch"] not in {"7.3g", "7.3h"}):
            raise ValueError("invalid targeted item review")
        for source in sources[1:]:
            sid, patch, locator = (source["source_id"], source["source_patch"], source["source_locator"])
            if not ((sid == "riot_global" and re.fullmatch(r"[0-9]+\.[0-9]+[a-z]?", patch)
                     and locator == "https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-" + patch.replace(".", "-") + "/")
                    or (sid == "wrpocket" and patch == "unknown"
                        and locator == "https://wrpocket.app/en/items/" + slug)):
                raise ValueError("invalid follow-up source")
        for dim, disposition in review["dimensions"].items():
            if (dim not in DIMENSIONS[4:8] or disposition["status"] not in {ADDRESSED, "source_limited"}
                    or not disposition["reason"].strip()):
                raise ValueError("invalid targeted dimension")
        followups[e] = review
    used_followups = set()
    for d in policy["dimension_decisions"]:
        if "targeted_mechanism_review" not in d:
            continue
        key = d["id"]
        cell = cells.get(key)
        if (not cell or d["targeted_mechanism_review"] is not True
                or any(k in d for k in ("publisher_patch", "reviewed_rule_claim",
                                        "community_fields", "community_omission"))):
            raise ValueError("invalid targeted mechanism decision")
        review = followups.get(cell["entity_id"])
        disposition = (review or {}).get("dimensions", {}).get(cell["dimension"])
        if (not disposition or d["status"] != disposition["status"]
                or d["evidence"] != [s["source_locator"] for s in review["sources"]]
                or not d["reason"].startswith(disposition["reason"])):
            raise ValueError("targeted mechanism evidence mismatch")
        used_followups.add((cell["entity_id"], cell["dimension"]))
        cell_evidence[key].update(d["evidence"])
        cell["reviewed_targeted_mechanism"] = {
            "sources": review["sources"], "facts": review["facts"],
            "current_admission": False, "gameplay_verified": False}
    if used_followups != {(e, dim) for e, review in followups.items()
                          for dim in review["dimensions"]}:
        raise ValueError("unrouted targeted mechanism review")
    # Exact item-card stat-list receipts are documentary only. Validate the
    # complete displayed field list separately from effect-derived bonuses.
    stat_reviews = {}
    from tools.item_rift_scope import ITEM_INHERITED_STAT_FIELDS
    allowed_stat_fields = {v[0] for v in ITEM_INHERITED_STAT_FIELDS.values()}
    allowed_stat_fields.add("stats.health_regen_ratio")
    for ref in policy.get("stat_card_reviews", []):
        e = ref["entity_id"]
        row = row_index.get(e)
        slug = e.removeprefix("item:").replace("-s-", "s-")
        stats = ref["stats"]
        if (not row or e in stat_reviews or ref["source_id"] != "wrstats"
                or ref["source_locator"] != "https://wrstats.app/en/items/" + slug
                or ref["source_patch"] not in {"7.3g", "7.3h", "unknown"}
                or not ref["patch_basis"].strip() or not ref["retrieved_at"]
                or (ref["map"], ref["mode"]) != ("summoners_rift", "standard_balance")
                or ref["current_admission"] is not False or ref["gameplay_verified"] is not False
                or ref["current_shop_legal"] is not None or not stats
                or not set(stats) <= allowed_stat_fields
                or any(type(v) not in (int, float) or not math.isfinite(v) or v < 0 for v in stats.values())
                or type(ref["displayed_total_gold"]) is not int or ref["displayed_total_gold"] <= 0):
            raise ValueError("invalid scoped stat card")
        cmp = ref["inherited_field_comparison"]
        inherited = {x["field"] for x in row["normalized_inherited_stat_pointers"]}
        shared = set(cmp["matching_fields"]) | set(cmp["different_fields"])
        if (set(cmp) != {"matching_fields", "different_fields", "card_only_fields", "inherited_only_fields"}
                or set(cmp["matching_fields"]) & set(cmp["different_fields"])
                or shared != set(stats) & inherited
                or set(cmp["card_only_fields"]) != set(stats) - inherited
                or set(cmp["inherited_only_fields"]) != inherited - set(stats)):
            raise ValueError("invalid stat card key comparison")
        parent = ref["upgraded_from"]
        upgrades = {"item:fimbulwinter": "item:winter-s-approach", "item:muramana": "item:manamune",
                    "item:diadem-of-songs": "item:whispering-circlet", "item:seraph-s-embrace": "item:archangel-s-staff"}
        if parent != upgrades.get(e) or (parent and parent not in row_index):
            raise ValueError("invalid stat card upgrade identity")
        stat_reviews[e] = ref
    for d in policy["dimension_decisions"]:
        if "stat_card_review" not in d:
            continue
        cell = cells.get(d["id"])
        ref = stat_reviews.get((cell or {}).get("entity_id"))
        dim = (cell or {}).get("dimension")
        if (not ref or d["stat_card_review"] is not True
                or dim not in {"complete_stat_set", "price", "identity_and_availability"}
                or d["status"] != ("source_limited" if dim == "identity_and_availability" else ADDRESSED)
                or (dim == "identity_and_availability" and row_index[cell["entity_id"]]["strict_identity"])
                or d["evidence"] != [ref["source_locator"]]
                or any(k in d for k in ("publisher_patch", "reviewed_rule_claim", "community_fields",
                                        "community_omission", "targeted_mechanism_review"))):
            raise ValueError("invalid stat card decision")
        cell_evidence[d["id"]].add(ref["source_locator"])
        cell["reviewed_stat_card"] = ref
    _decisions(policy["dimension_decisions"], cells, cell_evidence)
    counts = Counter(c["status"] for c in cells.values())
    ic = Counter(i["status"] for i in issues.values())
    active_items = {c["entity_id"] for c in cells.values() if c["status"] == ACTIVE}
    active_items.update(i["entity_id"] for i in issues.values() if i["status"] == ACTIVE)
    per_item = defaultdict(Counter)
    for c in cells.values():
        per_item[c["entity_id"]][c["status"]] += 1
    summary = {"catalog_candidates": len(ids), "dimension_cells": len(cells),
               "dimension_counts": dict(counts), "active_document_cells": counts[ACTIVE],
               "by_dimension": {d: dict(Counter(c["status"] for c in cells.values() if c["dimension"] == d))
                                for d in DIMENSIONS},
               "applicability_pending_cells": counts["applicability_pending"],
               "items_with_active_document_work": len(active_items),
               "named_issues": len(issues), "named_issue_counts": dict(ic),
               "active_named_document_issues": ic[ACTIVE],
               "explicit_source_questions": explicit_questions, "owner_unknowns": owner_unknowns,
               "recorded_conflicts": len(conflicts), "deduplicated_question_conflict_aliases": len(used_aliases),
               "owner_mapped_items": len(owner), "owner_mapped_item_images": len(mapped_images),
               "owner_direct_item_attachments": len(direct),
               "owner_unique_visible_fields": sum(len(v) for v in owner.values()),
               "owner_unmapped_item_images": len(unmapped),
               "documentary_queue_closed": not active_items and not counts["applicability_pending"] and not unmapped,
               "current_admission": False, "runtime_activation_allowed": False}
    return {"summary": summary, "cells": sorted(cells.values(), key=lambda x: x["id"]),
            "named_issues": sorted(issues.values(), key=lambda x: x["id"]),
            "item_counts": [{"entity_id": e, "counts": dict(c),
                             "active_named_issues": sum(i["status"] == ACTIVE for i in by_issue[e])}
                            for e, c in sorted(per_item.items())],
            "owner_visible_field_index": {k: dict(v) for k, v in sorted(owner.items())},
            "owner_unmapped": unmapped,
            "limitations": ["Cells and named issues overlap; never sum them.",
                            "Addressed = scoped documentary reference, not complete current mechanics.",
                            "Partial and absent evidence require review; deferred routes can reopen on new documents.",
                            "Owner visible fields do not establish complete shop, mode legality or passive absence."]}


def compare_review_snapshots(before, after):
    """Compare stable documentary identities without claiming knowledge closure.

    Cells and named issues are separate populations. Additions/removals are
    inventory changes, not resolution; reference routing is not admission.
    """
    def indexed(snapshot, key):
        rows = snapshot[key]
        result = {row["id"]: row for row in rows}
        if len(result) != len(rows):
            raise ValueError("duplicate review identity: " + key)
        return result

    output = {}
    for key in ("cells", "named_issues"):
        left, right = indexed(before, key), indexed(after, key)
        common = left.keys() & right.keys()
        transitions = Counter((left[i]["status"], right[i]["status"])
                              for i in common)
        output[key] = {
            "before": len(left), "after": len(right),
            "matched": len(common),
            "added": len(right.keys() - left.keys()),
            "removed": len(left.keys() - right.keys()),
            "unchanged": sum(n for (a, b), n in transitions.items() if a == b),
            "reference_addressed_from_active": transitions[(ACTIVE, ADDRESSED)],
            "source_limited_from_active": transitions[(ACTIVE, "source_limited")],
            "other_departures_from_active": sum(
                n for (a, b), n in transitions.items()
                if a == ACTIVE and b not in {ACTIVE, ADDRESSED, "source_limited"}),
            "reopened_to_active": sum(n for (a, b), n in transitions.items()
                                      if a != ACTIVE and b == ACTIVE),
            "transitions": [{"from": a, "to": b, "count": n}
                            for (a, b), n in sorted(transitions.items())],
        }
    return {"populations": output, "knowledge_gain": None,
            "exact_current_admission_gain": None,
            "limitations": ["Compare only like-scope snapshots with stable IDs.",
                            "Reference-addressed does not establish complete or current knowledge.",
                            "Populations overlap; never sum them."]}
