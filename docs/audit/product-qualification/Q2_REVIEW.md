# Q2 — bounded product review (same-host, not independent)

Pinned baseline a4f65627eea3a15aaf256de515060dc0f9e9b970; native results in Q1_NATIVE.json; analytical view observations in Q1_ANALYTICAL.json. Reuse LC08 PRACTICAL_ACCEPTANCE and ROOT_CAUSE_REVIEW criteria and original 24/18/8 hypotheses. No new external source or ranking validation. Rubric: legal/context-matched own pick, actionable mission and threat, explicit uncertainty and condition, loadout availability, reading economy. Rubric is a restatement of existing criteria, not a new blinded test.

| Context | Evidence and disposition |
|---|---|
| Partial Quick | Corrected Malphite, Rammus, Galio; own Yi and available rune/spell/build, partial uncertainty and threats (analytical output); native actions pass. Mission appears twice consecutively in top briefing: confirmed source path planBase1c is superseded by planContext1c's returned win: when ally team is not ready it is 'Chưa đủ pick đồng minh để xác định win condition toàn đội. '+mission; shortPlay7 renders win then mission. The earlier base prefix is not the effective output; source trace corrected before implementation. Remove only exact duplicate in top Game Plan when that prefix matches. Keep uncertainty and mission as gold paragraph; complete win and distinct missions remain. |
| Full guided | 10 slots pass; Yi and Jax/Rammus/Galio/Ashe threat windows present in analytical observation. No guarantee of combat outcome. Complete win/mission must remain distinct. |
| S-draft | ban/unban and undo/repick pass; unknown flex stays unknown. No change to solver. |
| Pool/save | v91, mastery, onlyPool, import and native reload/resume pass. No storage changes. |
| Reading burden | partial/full Game Plan 3736/3811 px and 945/951 words on 390x844 in analytical run; Build ~2900 px. No human timing. Avoid large redesign before paired device trials. |

Inspected actual 12 specialist templates in research/interaction_rules.json: Galio magic vs mixed/true damage, Braum peel vs interruptibility, Kog'Maw frontline vs attack denial (both may coexist), Yi Wither vs attack-speed component and hit-cycle vs denial, Renekton shield vs empowered-hit/Fury, Graves armor vs true damage, Varus Blight vs rejected attacks, Xayah untargetable vs endpoint, Thresh lantern vs movement denial, Vayne wall vs unstoppable/terrain. Each already limits its condition; no duplicate rule or new semantic admission justified. Historical H02/H04/H05 and eight diagnostic failures remain open. Independent patch/client review not performed.

Q3 intent: exactly one reversible presentation-only repair in strategy/v1c/src/app_decision.js; no score/data/export changes. Build derived candidate via existing build.py and keep historical accepted artifact/manifest evidence. Matched UI, copy briefing, exact outputs, protected pins and native full regression needed before acceptance. Revert source change if qualification fails; preserve failures and baseline. No main merge.
