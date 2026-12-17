"""Historical stat diagnostic; no current-patch promotion."""
from .historical_r2 import load_stats, stat_value

def inherited_stat(metric, conditions):
    return stat_value(load_stats(), metric, conditions)
