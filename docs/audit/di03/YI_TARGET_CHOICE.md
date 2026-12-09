# DI pilot 01 — Master Yi: delivered hits versus damage potential

**Scope:** reference-backed mechanism research, paired model experiment and observation of current Game Plan. Not DI-04 rank admission, strategic acceptance, or a product change. Baseline 1ae8c64234ab922f17311d55801d7ef0ef8b2ddf. No new engine, data admission, runtime activation, protected data changes or source-pin upgrades.

## Source and applicability

- Riot [3.1](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-3-1/) documented attack-related Q cooldown reduction. Riot [7.0c](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-0c/) changed base Q cooldown to 17/16/15/14 seconds. [7.3g-labelled secondary guide](https://www.wildriftfire.com/guide/master-yi) still lists one second per attack and those base cooldowns; not independent client verification and reference only.
- Riot [6.1b](https://wildrift.leagueoflegends.com/en-gb/news/game-updates/wild-rift-patch-notes-6-1b/) explicitly extended Jax's Counter Strike to abilities carrying on-hit effects; [7.1b](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-1b/) later changed E damage. The generic Yi Lab dodge fixture does NOT establish the specific Jax E versus Yi Q interaction; do not equate basic attack prevention with Q prevention.
- Existing specialist rule `1c-context-specialist-yi-hit-cycle` groups Jax/Shen/Nilah/Teemo/Rammus in a conditional note. Rammus retaliation is not equivalent to attack denial. Legacy `counter` returns max of static pair/direct weights; `threat107` uses those plus position and tags. `fight107` already recommends accessible targets after dangerous lockdown; no live target-selection baseline exists. `1c-context-specialist-yi-wither` already preserves uncertainty about AS slow under R; legacy Malphite pair asserts an AS-slow exception more strongly. Record this discrepancy without changing either protected source or model.
- Nimbus Cloak: Riot [7.1](https://wildrift.leagueoflegends.com/en-gb/news/game-updates/wild-rift-patch-notes-7-1/) explicitly placed it in Resolve row 3. Existing Lab provisional reference agrees. Exact 7.3g client and subsequent changes remain unverified; no pin or legality change.

## Predeclared comparison (before CI)

Use existing run_scenario / trace_metrics.extract and actual Strategist QA runner. Synthetic equal durable targets, same prior Q on third dummy, equal reach, one planned basic attack at 1000 ms, modeled impact 1300 ms, zero target armor, no R/E/procs or takedown, AD 100, bonus AD 40; self HP 500, MR 100. Only supplied guard/retaliation/alternative reach changes. No game-calibrated timings or champion-specific coefficients. Outputs: incremental outgoing HP damage, Q refund ms, self incoming HP damage, action legality; compare without arbitrary scalar weights. Q baseline 140 HP and ready at 17000 ms; excluded from incremental damage. Retaliation packet is generic 100 magic damage, not Rammus formula. Each valid option must deterministically replay. Actions are fixed; this is not a new automated policy.

| Context | Attack A | Attack B | Wait | Intended conditional advice |
|---|---|---|---|---|
| A guarded at impact | 0 / 0 / 0 | 100 / 1000 / 0 | 0 / 0 / 0 | Consider accessible B if safe; avoid assuming a hit on A. |
| A guard expires exactly at modeled hit | 100 / 1000 / 0 | 100 / 1000 / 0 | 0 / 0 / 0 | No forced target switch; exact expiry is model-only. |
| No guard | 100 / 1000 / 0 | 100 / 1000 / 0 | 0 / 0 / 0 | No preference from this mechanic. |
| A retaliation active | 100 / 1000 / 50 | 100 / 1000 / 0 | 0 / 0 / 0 | Both land; conditional survival tradeoff, not denied hit. |
| Both guarded | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | No landed-hit advantage; wait/reassess; model does not value lost time/other actions. |
| A guarded and B out of reach | 0 / 0 / 0 | invalid | 0 / 0 / 0 | Do not recommend inaccessible alternative. |

Units: modeled outgoing HP / refund ms / modeled incoming HP. 18 combinations including one invalid action. Unknown readiness in a real draft is NOT a no-guard observation, so provide conditional advice and abstain from guaranteed action. Even if B dominates on these local axes, no global strategic superiority: kill potential, travel, enemy CC, team follow-up, objective, actual animation, ability availability and game mechanics are not modeled here.

The existing QA depth harness reads actual Game Plan, threats, legacy pair rows and specialist disclosures for Jax, Rammus, Nasus, Malphite and unknown enemy on both sides. It neither edits source nor asserts a preferred rank. Existing 24/18/8 benchmark fixtures and historical expectations are retained. If existing advice already covers a condition, keep it; do not claim that comparing synthetic outcomes with an imaginary bad heuristic improves strategy.

## Exit and rollback

Proceed only through research and technical validation. DI-02/03 exit still requires client/independent validity; no production scoring, ranking, protected data or admission. Reuse existing CI and PR #5; no new workflow or permission. Record actual CI/logs and tested tree. Rollback ordinary revert of these additive changes; exact off-ref tree rehearsal.
