# Scenario timing

TimedCombat owns a detached copy and returns detached snapshots. Windup and recovery accumulate normalized progress across explicit speed updates and R expiry; range is checked at start and hit. Cancel restores readiness as a provisional policy. Explicit distance inputs are not a movement/pathing model. No actual animation timing claim. Action rollback uses bounded checkpoints; detached read snapshots still incur history-size overhead; legacy Combat is retained for compatibility. D09 and D10 remain partial.
