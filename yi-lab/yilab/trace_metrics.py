"""Diagnostic extraction of modeled trace values, not verified game mechanics."""
from .client_evidence import require

TRACE_METRICS={
    "B02.passive":{"primary_until_double":"count","secondary_hits":"count"},
    "B02.q_refund":{"q_refund_ms":"ms"},
    "B02.e_reset":{"e_reset_hit_interval_ms":"ms"},
    "B02.r_reset":{f"{slot.lower()}_takedown_refund_ms":"ms" for slot in "QWE"},
    "B04.proc_order":{"damage_sequence":"sequence"},
    "B04.timing":{"windup_ms":"ms","natural_recovery_ms":"ms"},
    "B03.w_heal":{"w_tick_hp":"hp"},
}

def extract(result,metric,index=0):
    require(type(index) is int and index>=0,"nonnegative event index required")
    trace=result["trace"]
    values=[]
    if metric=="primary_until_double":
        count=0
        for row in trace:
            if row["kind"]=="core_event" and row.get("event")=="p_expire":
                count=0
            if row["kind"]=="damage":
                if row.get("source_kind")=="primary_auto":
                    count+=1
                elif row.get("source_kind")=="secondary_auto":
                    values.append(count)
                    count=0
    elif metric=="secondary_hits":
        values=[sum(r.get("source_kind")=="secondary_auto" for r in trace if r["kind"]=="damage")]
    elif metric=="q_refund_ms":
        values=[r["payload"]["amount_ms"] for r in trace if r.get("event")=="q_refund"]
    elif metric=="e_reset_hit_interval_ms":
        previous=None; reset=False
        for row in trace:
            if row.get("event")=="scenario_attack_reset" and row["payload"].get("slot")=="E":
                reset=True
            elif row["kind"]=="damage" and row.get("source_kind")=="primary_auto":
                if reset and previous is not None:
                    values.append(row["time_ms"]-previous)
                previous=row["time_ms"]; reset=False
    elif metric in ("q_takedown_refund_ms","w_takedown_refund_ms","e_takedown_refund_ms"):
        slot=metric[0].upper()
        values=[r["payload"]["before_ms"][slot]-r["payload"]["after_ms"][slot]
                for r in trace if r.get("event")=="scenario_takedown_reduction"]
    elif metric=="damage_sequence":
        # E is part of the AA/P packet, not a proven separate ordered proc.
        values=[[("proc:"+r["source"] if r["source_kind"]=="synthetic_proc" else "ally:"+r["source"] if r["source_kind"]=="ally_proc" else "stack:"+r["source"] if r["source_kind"]=="stack_proc" else "periodic:"+r["source"] if r["source_kind"]=="periodic_scenario" else
                  r["source"]+("+E" if r["source_kind"] in ("primary_auto","secondary_auto") and r["true"]>0 else ""))
                 for r in trace if r["kind"]=="damage"]]
        require(bool(values[0]),"no damage events")
    elif metric in ("windup_ms","natural_recovery_ms"):
        started=None; hit=None
        for row in trace:
            if row["kind"]=="windup_start":
                started=row["time_ms"]; hit=None
            elif row["kind"]=="windup_cancel" or row.get("event")=="scenario_attack_reset":
                started=hit=None
            elif row["kind"]=="damage" and row.get("source_kind")=="primary_auto" and started is not None:
                hit=row["time_ms"]
                if metric=="windup_ms": values.append(hit-started)
            elif row["kind"]=="attack_cycle_ready" and hit is not None:
                if metric=="natural_recovery_ms": values.append(row["time_ms"]-hit)
                started=hit=None
    elif metric=="w_tick_hp":
        values=[r["actual"] for r in trace if r["kind"]=="heal" and r["source"] in ("W_minimum","W_scaled_scenario")]
    else:
        raise ValueError("unknown trace metric")
    require(index<len(values),"requested trace event absent")
    return values[index]
