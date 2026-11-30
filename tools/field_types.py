"""Strict draft field vocabulary. No execution of user-supplied expressions."""
import json
import math
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FIELDS = json.loads((ROOT / "knowledge/fields.json").read_text(encoding="utf-8"))["domains"]

def require(ok, message):
    if not ok:
        raise ValueError(message)

def finite(v):
    return type(v) in (int, float) and math.isfinite(v)

def nonnegative(v):
    return finite(v) and v >= 0

def identifier(v):
    return isinstance(v, str) and re.fullmatch(r"[a-z_]+:[a-z0-9_-]+", v) is not None

def validate_field(record):
    spec = FIELDS.get(record["domain"], {}).get(record["field"])
    require(spec is not None, "unregistered field")
    kind, unit, *options = spec
    require(record["unit"] == unit, "incorrect field unit")
    value = record["value"]
    if value is None:
        return
    if kind == "date":
        try:
            ok = isinstance(value, str) and date.fromisoformat(value).isoformat() == value
        except ValueError:
            ok = False
        require(ok, "invalid date")
    elif kind == "nonnegative":
        require(nonnegative(value), "invalid nonnegative number")
    elif kind == "range_pair":
        require(isinstance(value,list) and len(value)==2 and all(nonnegative(x) for x in value) and value[0]<=value[1], "invalid range")
    elif kind == "hit_series":
        require(isinstance(value,list) and len(value)==4 and all(nonnegative(x) for x in value), "invalid hit sequence")
    elif kind == "ranked_snapshot":
        required={"champion_id","rank","role","snapshot_date","win_rate","pick_rate","ban_rate","sample_size","window"}
        require(isinstance(value,dict) and set(value)==required,"invalid snapshot shape")
        require(identifier(value["champion_id"]) and value["champion_id"].startswith("champion:"),"invalid champion identity")
        require(value["rank"] in {"diamond_plus","master_plus","challenger_plus","legendary_queue","all_ranks"},"invalid rank")
        require(value["role"] in {"baron","jungle","mid","dragon","support","unspecified"},"invalid role")
        require(isinstance(value["snapshot_date"],str) and date.fromisoformat(value["snapshot_date"]).isoformat()==value["snapshot_date"],"invalid snapshot date")
        require(value["window"] in {"season_to_date_reported","unspecified"},"invalid window")
        for key in ("win_rate","pick_rate","ban_rate"):
            require(value[key] is None or nonnegative(value[key]) and value[key]<=1,"invalid rate")
        require(value["win_rate"] is not None,"missing win rate")
        require(value["sample_size"] is None or type(value["sample_size"]) is int and value["sample_size"]>0,"invalid match count")
    elif kind == "descending_ratios":
        require(isinstance(value,list) and len(value)>0 and all(nonnegative(x) and x<=1 for x in value) and all(a>b for a,b in zip(value,value[1:])), "invalid descending ratio thresholds")
    elif kind == "rank_series":
        require(isinstance(value, list) and len(value) in (3,4) and all(nonnegative(x) for x in value), "invalid rank series")
    elif kind == "integer":
        require(type(value) is int and value >= 0, "invalid integer")
    elif kind == "probability":
        require(nonnegative(value) and value <= 1, "ratio outside 0..1")
    elif kind == "enum":
        require(value in options[0], "unknown enum")
    elif kind == "ids":
        require(isinstance(value, list) and all(identifier(x) for x in value), "invalid entity reference")
        require(len(set(value)) == len(value), "duplicate entity reference")
    elif kind == "formula":
        require(isinstance(value, dict) and set(value) == {"base", "terms"}, "invalid formula shape")
        require(nonnegative(value["base"]) and isinstance(value["terms"], list), "invalid formula")
        variables = []
        for term in value["terms"]:
            require(isinstance(term, dict) and set(term) == {"variable", "coefficient"}, "invalid term")
            require(isinstance(term["variable"], str) and re.fullmatch(r"[a-z][a-z0-9_]*", term["variable"]), "invalid variable")
            require(finite(term["coefficient"]), "invalid coefficient")
            variables.append(term["variable"])
        require(len(variables) == len(set(variables)), "duplicate variable")
    elif kind == "rule":
        require(isinstance(value, dict) and set(value) == {"trigger", "conditions", "effect"}, "invalid rule")
        require(isinstance(value["trigger"], str) and bool(value["trigger"].strip()), "missing trigger")
        require(isinstance(value["conditions"], list) and all(isinstance(c, str) and c.strip() for c in value["conditions"]), "invalid conditions")
        require(isinstance(value["effect"], str) and bool(value["effect"].strip()), "missing effect")
    else:
        raise ValueError("unsupported field type")
