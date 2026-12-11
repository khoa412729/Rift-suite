# M1 — partial Yi core event model

Status: implemented partial model, not client-verified. Source: read-in-place historical_r2.py (former data/catalog.json removed; see MIGRATION_CLEANUP.md), inherited Rift-suite/laboratory champion knowledge blob d598bc6e42be09d8cea9180dc71e65e4395b72d9. Formula patches include legacy, 7.0 and 7.0c; not independently reconciled to 7.3g.

| Mechanic | Implemented | Unresolved |
|---|---|---|
| P | 50% AD secondary; four-second expiry; configurable trigger | exact stack threshold and secondary stack/on-hit ordering |
| Q | 1–4 marks on target; 25% repeat; one-second window; per-hit refund hypothesis | target selection, actual timing, crit, on-hit eligibility, cast-end cooldown, delayed effects |
| W | four-second channel, 0.5s lower-bound heal ticks, interrupt, initial 90% ordinary champion reduction | missing-health heal scaling, later mitigation, true damage/turrets, cooldown rules and attack reset |
| E | raw true on-hit, five-second duration | passive AD accounting, actual cost and cooldown start, other damage modifiers |
| R | seven-second duration, AS bonus, slow/hard-CC distinction, additive extension hypothesis | movement speed, exact extension policy, basic cooldown reduction, CC subclass interactions |
| Common | deterministic integer-ms timestamps, mana and cast gating, raw event trace | attack cadence, target life/range, armor/MR, crit, haste, health, regen, items, runes |

Assumptions: ranks and AD are supplied; AD already includes any applicable passive bonus; no automatic AD recalculation. E cost unknown assumed zero. Cooldowns provisionally start on cast; no haste. Same-time scheduled events precede caller events. Q marks explicitly allocated by caller; no claim of game target-selection validity. R extension and P threshold/Q refund are hypotheses. No on-hit effects other than modeled E; candidate marker does not prove proc eligibility. At core layer W minimum heal is not applied to HP; M1.3 Combat adapter applies it when Yi health is configured. R hard CC not immune does not mean every hard CC can target Q. Non-modeled combinations raise UnsupportedMechanic where relevant. Caller controls action timing; zero-gap autos are possible in this low-level model and not proof of realistic DPS.

M1 remains open pending evidence reconciliation, missing mechanics, and live-client tests. Inventory candidate statuses remain unchanged. CI tests only verify software behavior against model contract.

Parallel remediation: R rank 0 is supported; model assumes passive cooldown reduction is unavailable before learning R. This is a declared hypothesis pending direct observation. Official 5.1 notes describe the learned Highlander passive split, not rank-zero behavior. Liquipedia describes nearby-enemy Double Strike retarget after primary target death; automatic target selection and exact proc order remain unsupported, not silently inferred.
