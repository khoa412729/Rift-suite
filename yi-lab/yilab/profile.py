"""Source-linked formula helpers; explicit scenario policies, not client evidence."""
from .mechanics import Q_REPEAT_WEIGHT, rank_value, nonnegative, q_raw, w_minimum_tick

def q_documented(rank,total_ad,marks=1,*,target_kind="champion",critical_marks=()):
    if target_kind not in ("champion","monster","minion"):
        raise ValueError("target kind")
    q_raw(rank,total_ad,marks)  # validates rank and marks
    if not isinstance(critical_marks,tuple) or any(type(i) is not int or not 0<=i<marks for i in critical_marks) or len(set(critical_marks))!=len(critical_marks):
        raise ValueError("critical mark indices")
    base=q_raw(rank,total_ad)
    bonus=rank_value((105,135,165,195),rank) if target_kind!="champion" else 0
    # Scenario policy: crit applies to champion/base component, not PvE bonus.
    return sum((1 if i==0 else Q_REPEAT_WEIGHT)*(base*(1.6 if i in critical_marks else 1)+bonus) for i in range(marks))

def w_scaled_tick(rank,ap,*,hp,max_hp):
    nonnegative(hp,"hp"); nonnegative(max_hp,"max_hp")
    if max_hp<=0 or hp>max_hp:
        raise ValueError("health")
    # Linear missing-health curve is a hypothesis; endpoints are documented.
    return w_minimum_tick(rank,ap)*(2-hp/max_hp)

def e_passive_ad(ad_without_passive,*,eligible):
    nonnegative(ad_without_passive,"ad")
    if type(eligible) is not bool:
        raise ValueError("eligible")
    return ad_without_passive*.08 if eligible else 0

def r_move_speed_bonus(rank):
    return rank_value((.35,.45,.55),rank)
