"""Compute how far the Core documentary phases are, from the existing receipts. Read only."""
import json
from tools.champion_documentary import OUT,load

SKILL="knowledge/item_spell_rune_resolution.json"
OWNER="evidence/owner_client_tooltip_intake_2026-12-10.json"

def inputs():
    return {"active":load("management/backlog.json")["active_development"],"champions":load(OUT),"owner":load(OWNER),
            "nonchampion":load(SKILL)["bounded_nonchampion_acceptance"],"calendar":load("patches/publications.json"),"lineage":load("patches/lineage.json")}

def phase(state,checks,open_items):
    ok=all(checks.values())
    return {"state":state if ok else "incomplete","checks":checks,"open":open_items}

def evaluate(data):
    a=data["active"]; m=a["map_elements_phase"]; owner_map=data["owner"]["map_folder_review"]
    files=next(f["files"] for f in data["owner"]["folders"] if f["name"]=="Map Elements")
    routed=sorted(i for r in m["owner_rows"] for i in r["source_indices"])
    pairs=m["map_actor_formula_followup"]["metrics"]; triage=m["residual_identity_review"]["metrics"]
    gap=data["nonchampion"]["single_item_gap_snapshot"]; review=data["champions"]; yi=a["master_yi_total_documentary_acceptance"]
    phases={
      "items_runes_spells":phase("accepted",{"item_queue_closed":gap["documentary_queue_closed"] is True and gap["active_named_document_issues"]==0},
        {"item_questions_without_a_source":gap["dimension_counts"]["source_limited"]}),
      "map_elements":phase("accepted_for_element_facts",{
          "every_capture_routed_once":routed==list(range(len(files))) and len(files)==owner_map["total"]==owner_map["reviewed"],
          "every_captured_field_counted":sum(r["field_occurrences"] for r in m["owner_rows"])==sum(len(f["sample"]["facts"]) for f in files),
          "no_untriaged_identity":triage["untriaged"]==0 and triage["union_identity_review"]=={"items":177,"runes":52,"spells":9},
          "pair_counts_add_up":sum(pairs["partition"].values())==pairs["nominal"]==len(m["owner_rows"])*(len(m["owner_rows"])-1)//2},
        {"element_pairs_not_reviewed":pairs["remaining_without_context"],"capture_conflicts_kept":len(owner_map["conflicts"]),
         "numbers_outside_reviewed_calculations":m["runtime_numeric_followup"]["metrics"]["remaining"]}),
      "champions_individual":phase("accepted_for_captured_values",{"review_accepted":review["acceptance"]["state"]=="bounded_individual_documentary_review_accepted","roster_144":review["metrics"]["champions"]==144},
        review["metrics"]["residuals"]),
      "master_yi_with_items_runes_spells":phase("accepted",{"accepted_receipt":yi["state"].startswith("bounded_documentary_scope_accepted")},{}),
      "patch_history":phase("current_to_"+data["lineage"]["versions"][-1]["id"],{"calendar_matches_lineage":data["calendar"]["versions"][-1]["id"]==data["lineage"]["versions"][-1]["id"]},{}),
      "other_champions_with_items_runes_spells":{"state":"not_started","checks":{},"open":{"champions":review["metrics"]["champions"]-1}},
      "champion_with_champion":{"state":"deferred_by_owner","checks":{},"open":{}}}
    done=all(p["state"] not in ("incomplete","not_started") for p in phases.values())
    return {"whole_core":"documentary_complete" if done else "partial","phases":phases,"gameplay_verified":False,"release":"BLOCKED"}

def main():
    print(json.dumps(evaluate(inputs()),indent=2))
if __name__=="__main__":
    main()
