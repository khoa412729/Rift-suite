# Milestones

Active scope: Core-backed Yi-only research and conditional modeling; inter-champion research and external empirical work are deferred under the Suite routing contract. M9 HTML is retired pending owner direction. The milestones below are historical sequencing, not a competing active queue.

M0: versioned catalog, deterministic candidate generator, provenance, tests and CI.
M1: Yi own abilities, event timing, attack/on-hit/on-attack semantics, state transitions and evidence.
M2: all champion abilities, ally/enemy effects, variants, summons and edge cases.
M3: items, runes, spells, loadout legality, damage modifiers, stacking and order of operations.
M4: deterministic event combat simulator with trace and uncertainty.
M5: build optimization under budget, legality and matchup constraints.
M6: jungle, monsters, objectives, terrain, economy and decisions.
M7: compositional scenarios, teamfight and multi-effect interactions, bounded combinatorial tests.
M8: source reconciliation, client evidence, patch diffs, independent regression and coverage audit.
M9: searchable interface, release and patch maintenance.

M0 acceptance: deterministic unique IDs, complete cross-product over imported slots/items/runes, explicit unknown state and tests. Imported catalog may be incomplete or stale. M1+ incomplete. No live client validation. Summoner spells, terrain, modes and monster data not yet imported. Candidate pairings do not establish relevance or legality.

M1.9c checkpoint: registered software debt accepted within supported scenario-interface scope; M1 full evidence acceptance still blocked by B01–B04. Do not count software acceptance as game accuracy, release approval or interaction coverage. Remaining work: source-history reconciliation, unlearned R / passive retarget / Q proc / W true damage model cases, real recordings, independent review and calibration. M2 research may be planned, but no verified expansion is implied.

M2.1 research inventory started in parallel with M1 evidence remediation; no release gate relaxation. See M2_RESEARCH.md.

M5 v0.1 internal pilot: bounded static item subset comparisons by budget and synthetic target, using the supported scenario API; see M5_BUILD_OPTIMIZER.md. Named effects, crit, rune/spell integration, full purchase-path optimization and actual accuracy remain open. No M2 expansion or release approval.

M3/M5 documentary input bridge: full accepted Yi-specific Core receipts and shared reference navigation, owner field priority and conditional formulas available separately from the 7.3g model. See CORE_REFERENCE.md; no runtime admission, model accuracy or release claim.

Migration cleanup: remove duplicated R2 projections, read inherited inputs only when required by historical models; current knowledge lives in Core. Retire Yi Lab HTML until later. See MIGRATION_CLEANUP.md.

M5 v0.2: Core owner static-field overlays and conditional BORK/three historical flat magic on-hit models, two explicit timing/multiplicity policies; legacy default unchanged. Stack effects, other passives, crit, rune/spell, current legality still open. See M5_CONDITIONAL_CORE.md.

M5 v0.3 opt-in stack sensitivity: Guinsoo AS ramp and independent Terminus fixed stack states, historical publisher parameters read from Core; see M5_STACKED_CORE.md. No full runtime admission.
