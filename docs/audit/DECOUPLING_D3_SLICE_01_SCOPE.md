# D3 Slice 01 — native stat/event characterization

Start from accepted D2 rehearsal evidence cc7f1adbc086125d62d0f51bc25274db0597932c. Main baseline 6f613fe2d074fe2b5a9391d58fd5acefa55d5038. This slice is audit/test-only. D1 semantic extraction remains not accepted. D3 does not require canonical transfer; retain independent Lab and Yi engines.

## Native boundaries (source-reviewed, not an exhaustive call graph)

| Owner / source | Responsibility |
|---|---|
| combat_inventory.js:3,7 | Item contributions and base stat snapshot |
| combat_stats.js:3,49–50,54,60–61 | Explicit signed vs legacy-clamp resistance policies, legacy static valuation and shared numerical helpers |
| combat_stats.js:9,11–12,16,45–46,56 | Opening modifiers, tenacity, healing/shield multiplier, dynamic pre-hit stat state, target resistance and generic AS cap |
| combat_damage.js:3 | Outgoing packet resolution |
| combat_defense.js:20,50–54 | Shield expiry, incoming scenario events, deferred damage, enemy autos and regen |
| combat_scheduler.js:2–4 | Tick ordering, cast dispatch and auto admission |
| combat_events.js:2,35 | Run-local event IDs, actual dispatch links and defense observation |
| combat_execution.js:3,59,62,66 | Run-local orchestration; real-auto packets; defense before effects/casts/autos |
| research_api.js | Consumer ledger and audit, not an alternate simulation authority |

Preserve distinctions: static valuation clamps negative target resistances; live combat accepts signed resistances. Legacy crit, native champion-specific crit, and Yi profile policies need not agree. Generic AS is capped before special conversions; never assume a shared champion-specific cap. Existing native stat/event separation is reused, not reimplemented.

## New predeclared fixtures

T02-LAB-NATIVE-DISPATCH exercises actual mechanism1044, actual scheduler, defense, native real-auto and packet trace. Four conditions: incoming one tick before, same tick, one tick after a shield expiry/auto at 1s, and lethal same-tick incoming. Compare trace on/off, repeatability, ledger audit, HP loss and shield absorption. Separate controls cover signed/clamped resistance, generic AS cap and static crit policy. Run on both primary and compatibility outputs with exact pinned identities.

Historical T02 remains UNSUPPORTED for cross-engine same-time impact equivalence. Actual Lab auto dispatch is not an independent delayed AA impact; prior T03/T04 preserve their specific diagnostic/expected-difference dispositions. No invented trace or changed historical vectors. Existing 43 vectors rerun. Full six native suites and rollback are required before a changed D3 runtime can be accepted; fresh D2 evidence alone does not meet that requirement for later changes.

No changes to Lab product code, R2, source rights, release gates, native empirical status or canonical authority. No activation. Native test results must be read from actual CI logs; this design note is not evidence.
