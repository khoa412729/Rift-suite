# Rift Strategist v1b — Decision Quality Overhaul, completion candidate

**Disposition: QA-completed software candidate; unresolved evidence and native-device gates.** This is a continuation of v1b, not v1c and not a certified production release. Runtime version remains `1b`. Artifact `Rift_Strategist_v1b_DQ.html`: 467,032 bytes; SHA-256 `0b3039f20119642ee9a808fe3a1b1cfc30f0dbe1996535da49b93a1b3e9ccffd`. Input v1b RC: `018045499b0e77d79ed605994127bbd3700940174f1d9fe06c385bf45d0423f2`. Prior release manifest 89/89 entries verified, archive CRC and standalone equality verified. v1a context remains canonical. No Laboratory or research dashboard imported, no schema/storage/data pack changes, no new rank scoring weights. Ranked 7.3g, Rift Core R2 baseline, Draft/Build/Game Plan scope preserved.

## Implementation and intended deltas

1. **Team-aware archetype selection.** Split `choice105` into local choice and team arbitration. One shared `engageClass1b` classifies primary, conditional, defensive, space, secondary and follow-up roles for selection and mission. Shen/Braum defensive, Mundo/Singed space, reset carries not durable opener. A tank variant may be selected when >=3 allies and >=3 enemies known, no existing primary confirmed across role possibilities, and candidate tank profile qualifies. Existing explicit role locks are used; otherwise supported roles conservatively considered. Among eligible guaranteed contenders, minimize modeled DPS loss, then engage score, then name (deterministic tie-break). These are heuristic profile dimensions, not actual DPS; multiple ambiguous-role projections remain provisional. Manual/Base precedence unchanged. No iterative optimization or guarantee of optimal archetype.
2. **Item-aware capabilities.** `itemCapabilities1b` inspects actual final five-item build only, not alternative suggestions or enemy builds. Black Cleaver team armor shred, BotRK current-HP damage, Liandry burn, LDR armor pen/health target, percent armor/magic pen, Terminus conditional penetration. Distinguishes champion/archetype DNA from planned item capacity; no numerical anti-tank score inflation, no DPS simulator. Existing draft scoring continues to use intrinsic profile. In Draft disclosure, decision alerts and full brief. Item order shown as planned item slot, not a claim purchased. Sources below; other item classifications inherited baseline catalog.
3. **Conditional threat chain batch.** Three rules: Nautilus/Ahri potential follow-up; Nautilus/Rammus sequential lock and anti-auto conditional response; Jarvan vs Ahri/Nautilus commit conditions. Activation on known champion identities, not predicted role or cooldown. Advice is editorial synthesis from mechanics, not empirical pair relation. Deletion removes rules. Visible in Game Plan and export. No extra weighted counter/synergy rows.
4. **Macro IF/THEN.** Split-side pressure, poke window, primary engage window or counterattack; common low-prio/unknown enemy branch with jungle/non-jungle distinction. Uses selected team mission/style; assumes no live wave, cooldown, objective or map data. Not a match simulator.
5. **Maintenance.** Consolidated `profile5` wrapper (with explicit forced archetype for nonrecursive evaluation), `planProfiles107` dead earlier body/override, `roleKind107` trivial override. Textual static scan of reassignment-to-function where declaration exists: 23→20; not AST-complete dead-code proof. Retain active compatibility aliases, storage migrations, historical provenance. No further broad rewrite. Remaining `stratPlan` and `stratRoleMission` chains, global `c.fixed` in conservative matchup/strongside, and `resourceItems111` flex-sensitive Frozen Heart exception are still audit targets. Do not count them resolved.

## Case replay (synthetic, not exact original full draft)

Blue Shen / Jarvan IV / Orianna / Jinx / Lulu; Red Garen / Rammus / Ahri / Caitlyn / Nautilus. Before: Bruiser Jarvan, conditional engage and `engage` alert. After: Tank Jarvan, primary engage and no contradictory alert; Black Cleaver + Radiant Virtue core. Manual bruiser preserves warning; Base mode retains baseline; Tank Malphite alternative opener preserves bruiser Jarvan; reversed side symmetric. Partial positive case does not imply complete draft; removed enemy identities remove chain advice. Original Master Yi v1a flex fixture preserves reset and three conditional situational alternatives.

## Fresh QA on exact candidate hash

| Suite | Executed result |
|---|---|
| Targeted decision + UI screenshots | 43 checks PASS |
| Original flex fixture and ranking A/B contract | 251 checks PASS (includes 195 candidate-set comparisons and 18 changed-row invariant checks), plus 25,953 ranking assertions; 8,586 candidate rows |
| Modern stress | 49,457 checks, 5 seeds, 0 failures, 150 full drafts / 1,500 full + 150 partial perspectives, 150 ranking cases, 200 S-draft turns, 227/228 supported champion-role observed |
| Unified inline UX | 65 PASS after initial set_content timeout; failed attempt retained |
| Direct edit UX | 32 PASS |
| Foundation / migration contract | 15 PASS |
| Coverage and UI contract | 11 PASS: actual CSV import/export, duplicate rejection, storage forced-failure/recovery, clipboard rejection TXT fallback; first audit script had const assignment error and was corrected, retained |
| File origin | blocked by Chromium administrator policy; 0 native checks, not PASS |
| Historical 16 | 14 PASS in original adapted run, qa112/qa116 failed exact historical ranking assertions; both revised contract suites PASS after explicit A/B checks (not 16/16 unchanged historical parity) |

Historical follow-up `qa109` 66 checks, `qa115` 46,361, `stress111` exit 0 on migrated harness, `qa112_completion` 3,629, `qa116_completion` 9,685. `qa112` 40 contexts: 16 exact vs old v11.0.2; 40 exact vs immediate v1b RC, identical ban lists and candidate sets, nonutility/noncomposition invariants. `qa116` 195 contexts vs immediate v1b: two score-ledger changes (context 26 at 0% and 30%); candidate identities and nonutility parts unchanged. Original failed logs remain. The broader ranking A/B (`ranking_fixture.json`) includes group ledger at 100%, yielding 3/195 contexts with changed rows, all from same base context; no Top 1 changed. No new meta weights. All modern suite page errors/HTTP requests zero on completed runs. Counts overlap; no real-match accuracy evidence. No new native Safari/iOS/Android verification. File-origin blocked by environment; injected localStorage used for UI migration and failure tests. `qa109` benchmark compares historical browser context only, not device latency. Clipboard system write/read not certified.

Stress diagnostic flags: 17 front_no_engage_or_peel, 34 conditional_follow_opener, 55 conditional_win (prior RC 60), 1 guarded Frozen Heart manaless exception. These are diagnostic flags, not failed assertions or observed match outcomes. Do not infer better win rate from fewer flags.

## Coverage audit (computed from actual runtime)

- Roster 143/143 profiles; 10 patterns; 19 group rules, 25 exact evidence records unchanged. Raw weighted records: 18 direct, 20 tag counter rules, 36 explicit synergy, 28 MATCH rows.
- 462/20,306 directed weighted counter activations (~2.28%), including tag rule expansion; 119 champions with no positive outgoing weighted counter activation; 43 with no incoming. 36/10,153 unordered weighted synergy pairs (~0.35%), 105 champions with no explicit weighted synergy. 28/5,367 same-role role-specific weighted MATCH entries (~0.52%). These are different denominators, not comparable win-rate coverage.
- 584 unique enemy and 303 ally group relations (excludes overlap exact), 226 same-role enemy group pairs, 28 champions with no activated group relation. `coverage_contract.json` contains per-champion counts and audit logic. No fabricated weights. Existing qualitative advice and exact ledger separate from numerical scorer. No full mechanic re-verification of all 143 profiles or live-match calibration. Group membership activation != experimental verification. Three new conditional chain rules are not added to pair coverage counts.
- Decision: do not insert arbitrary numerical matchup/synergy weights or claim complete intelligence. Expand future coverage only from independently sourced mechanics with role/patch context, expected-direction rubrics, empirical evidence when available. Prioritize high-impact low-coverage champions; roster-wide profile label is not depth.

## Sources and evidence tiers

Black Cleaver mechanic: https://wildrifter.com/en/items/black-cleaver (7.3g catalog), https://wiki.leagueoflegends.com/en-us/WR:Black_Cleaver (mechanic/history), https://wildrifttools.com/items/black-cleaver/ (7.3f catalog). Check patch lock: https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3g/ . No numerical armor-shred value added by new rule. Champion mechanics: https://wildrift.leagueoflegends.com/en-us/champions/jarvan-iv/ , https://wildrift.leagueoflegends.com/en-us/champions/ahri/ , https://wildrift.leagueoflegends.com/en-us/champions/nautilus/ , https://wildrift.leagueoflegends.com/en-gb/champions/rammus/ . Riot champion pages support ability identity; tactical sequences are inference, not guaranteed CC chains or patch-specific cooldown confirmation. Other item capability descriptions use inherited pack and remain reference. `FOUNDATION`, `KN115` and `EVIDENCE113` object parity tested. Empirical validation absent; do not equate executable QA with actual ranked outcomes.

## Acceptance disposition

- P0: all 16 historical workflows executed; 14 initial pass + 2 modernized contract passes; actual CSV and failure fallback tested. Native file-origin and physical devices remain blocked/unavailable. Historical exact parity is not promised after deliberate behavior changes.
- P1: original flex fixture and targeted controls pass; team arbitration/item-aware advice/conditional chains delivered. Broad unrelated-flex lane/resource audit not fully closed.
- P1-04: coverage audit and mechanic grounding for new rules; independent full-ledger review and empirical validation open.
- P2-02: A/B delta isolated to composition/utility in tested contexts, no new score weight tuning; generalist/specialist outcome calibration open.
- P2-03: current mobile Chromium screenshots and responsive tests; active override cleanup partial, native-device and full accessibility audit open.

## Reproduction

From release bundle root: `python dev/complete_v1b.py Rift_Strategist_v1b.html rebuilt.html`; verify SHA-256 against manifest and compare to `Rift_Strategist_v1b_DQ.html`. Use Playwright and `/usr/bin/chromium`; current scripts `qa_completion.py`, `qa_ranking_completion.py`, `qa_coverage_contract.py`, `qa_native_file.py`, `qa1162.py`, `qa1163.py`, `stress1163.py`, `qa_contract_v1b.py`. See README for invocation and historical workspace setup. Previous RC artifacts are kept and their results are not counted as new QA.
