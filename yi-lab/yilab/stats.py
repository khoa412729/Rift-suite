"""Read pinned inherited stats. Not an independent client or patch certification."""
from .client_evidence import ROOT,read_json,require

def inherited_stat(metric,conditions):
    data=read_json(ROOT/"data/yi_stats.json")
    require(isinstance(conditions,dict) and type(conditions.get("level")) is int and 1<=conditions["level"]<=15,"explicit level 1–15 required")
    require(conditions.get("unmodified") is True,"unmodified stat condition required")
    stat=metric.removeprefix("stat_")
    require(stat in data["stats"],"unknown baseline stat")
    value=data["stats"][stat]
    if isinstance(value,list):
        # The inherited growth vector contains the incremental level weights.
        return value[0]+value[1]*sum(data["growth"][:conditions["level"]])
    return value
