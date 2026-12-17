# LC-08A–E: decision-quality attribution and review
Source: exact candidate LC05C run 48097184358, job 147586399964; original report runner qa_decision_quality.py --trace. All 44 observations (11 cases × 2 sides × 2 weights) extracted directly in trace.json. This is historical observed evidence, not a fresh run.
| Case | Single substitution or combined test | gain (weight 0) | group |
|---|---|---:|---|
| H02 | Garen/Lee Sin → Gwen/Evelynn | -4 | counter -4 |
| D02-0 | Garen → Gwen | -4 | counter -4 |
| D02-1 | Lee Sin → Evelynn | 0 | none |
| H04 | Nasus/Evelynn/Jhin → Camille/Nocturne/Ashe | 0 | none |
| D04-0 | Nasus → Camille | 0 | none |
| D04-1 | Evelynn → Nocturne | 0 | none |
| D04-3 | Jhin → Ashe | 0 | none |
| H05 | Teemo/Evelynn/Soraka → Ornn/Rammus/Nautilus | -11.12 | counter -7; composition -4.12 |
| D05-0 | Teemo → Ornn | 0 | none |
| D05-1 | Evelynn → Rammus | -7 | counter -7 |
| D05-4 | Soraka → Nautilus | 0 | none |
All B/R observations symmetric; at weight 30 gains scaled by .7. No observed meta, safety, comfort, missing, exposure, flex, identity, synergy or matchup contribution change. Zero net relative gain does not prove both candidates' individual contributions are unchanged.
## Source-level path
strategy/v1c/qa_decision_quality.py → validateState/reindex → draftCandidates106 → draftScore106 (app_decision.js). Counter uses counter(n,enemy)-counter(enemy,n); core_engine.js counter takes maximum of legacy PAIRS matched by has(tag) and DIRECT entry, not sum; has reads inherited T sets. Composition uses profile5/planFor/choice105 and dna5 (app_legacy.js); marginal team-profile change weighted by DRAFT106_WEIGHTS; anti dimension scaled 1.5 when enemy front tags >=2. Role solving and lane matchup are separate. Existing claim-relative LC06 mapping is not an input to scoring; no causal inference of double counting from role overlap. H05 combined-minus-single residual -4.12 at weight 0 (composition); threshold/adaptive profile path is a candidate explanation, not proven exclusive cause. Need individual reasons/profile deltas and independent review.
## Findings and disposition
H02: confirmed relative counter deficit localized to Garen→Gwen. Candidate cause legacy pair/tag representation vs specific magic-defense utility, or benefit to comparator. No evidence-backed correction yet. Review physical/magic/mixed windows, conditional shield availability, damage shares unknown; no universal anti-magic boost.
H04: confirmed no relative change in three substitutions. Candidate cause symmetric or absent legacy counter signals; cannot distinguish without individual traces. Control already contains access threats. Compare peel, engage, target access and timing; not guarantee of dive denial. No blanket bonus.
H05: confirmed counter deficit localized to Evelynn→Rammus; additional composition change only in combined context. Review attack denial, armor/magic mix, range/uptime and ally protection separately. Rammus can complicate sustained attack delivery; hypothesis may be confounded. No universal anti-frontline bonus. Do not infer target marking from W.
## Predeclared independent review controls (not executed or independently authored)
1. Galio: hold role/ally context fixed; compare matched physical vs magic threat profiles with mixed-damage exception; check shield/reduction timing and own vs ally target separately. No required top rank.
2. Braum: same carry and role; vary interruptible dash vs blink/unstoppable and attack vs spell threat; verify conditional peel, avoid guaranteed interception; keep comparator counterplay.
3. Kog'Maw: fixed ally protection; vary durable targets without denial vs attack denial vs unsafe access. Separate conditional sustained damage from uptime. No claim that health alone guarantees favorable pick.
4. Uncertainty controls: partial/flex context, legal candidates, unknown patch or resource state must not create guaranteed effects. Keep original 24/18/8 fixture bytes and outcomes.
Review with patch-scoped permitted evidence and independent editorial reviewer; record counterexamples before selecting any correction. Retain existing score unless separately admitted, test intended deltas and unrelated parity, no overfit to 18/18. Core/Lab/Yi work only if named gap demands it. Status: attribution complete for logged cases; causal/strategic validation and correction admission remain open.
