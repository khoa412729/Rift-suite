# Checkpoint 18 — Joint role feasibility and damage-family thresholds

Base 664d3531d03cae948601c6c5f1d7c70912056d7b. The previous per-champion certainty test undercounts team-level AP families when two AP tanks can exchange Baron and Support: each can be utility in one assignment, yet one must remain AP in every legal assignment. Compute exact min/max across jointly feasible enemy roles (at most five picks) using existing damage-family classifications and no probability weights. Use guaranteed AP count for the existing resource fallback and adaptive tank MR candidate; do not change core data, score weights, or the three-source threshold. Missing picks remain unknown, not predictions. A 2–3 range does not trigger the automatic AP threshold. Existing direct helper boolean interface remains intact.

Audit correction: inherited auto and AP families are disjoint, so three auto sources and three AP families cannot coexist in a legal five-pick roster under the existing taxonomy; no claim of a reachable conflicting Frozen Heart aura exception. The issue addressed is the MR replacement preference and adaptive MR candidate when three AP families are jointly guaranteed.

Extend existing decision-context QA with independently enumerated two-side role permutations (Malphite/Gragas versus Malphite/Nautilus), threshold controls, actual resource helper and resolution parity, and a roster-wide disjointness invariant. No claim about actual damage ratios or enemy purchases. Full CI pending; no gate closed, no release. Carry/peel/side assignment remains a separate open workstream.

## First CI attempt

Run 46389892938 failed the new fixture before assertions: five enemy picks and one ally pick skipped mandatory S-draft turns. Full regression, stress and all remaining executed suites passed, but the control-window step was skipped; not a full PASS. Candidate SHA-256 `73827ebbf65c9d2021fd6788d778fb409078f56f692419ac73053ddc85bcc419`. Repair fixture to a legal full draft, retain original failed run; no expected thresholds or runtime changed. Revalidation pending.
