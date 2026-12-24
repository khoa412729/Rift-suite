# Core → Yi Lab documentary integration (2026-12-11)

Reviewed Suite HEAD `cb1747f41d6a65fc3419f9c8a5ff06532d491cba`, all four native workflows passed. Owner request: update Yi Lab information from latest Core, not HTML. This is a read-in-place reference bridge, not a patch upgrade, new simulator, source transfer or release. Existing R2 7.3g engine, stats, pins and scoring stay unchanged. Core target 7.3h and owner-confirmed December 10 observations remain documentary.

## Use from yi-lab
```sh
python -m yilab.core_reference summary
python -m yilab.core_reference entity ability:master-yi-q
python -m yilab.core_reference entity item:blade-of-the-ruined-king --field effect.target_current_health_ratio_melee
python -m yilab.core_reference entity spell:teleport
python -m yilab.core_reference section master_yi_total_documentary_acceptance
python -m yilab.core_reference section item_rune_spell bounded_nonchampion_acceptance
python -m yilab.core_reference formula bork_raw_on_hit_melee 2000
python -m yilab.build_optimizer examples/build_optimizer.json --core-reference
```

API: `from yilab.core_reference import query`; calls return detached JSON-compatible values. The optional optimizer flag attaches a separate reference result, never changes candidate generation, stats, engine input, rank or legality. No HTML changes.

All 14 Yi-specific receipts are available, including individual stats/PQWER, 10 pairs, 175 historical item identities and 2 separate candidates, 52 runes, 9 spell identities, 14 shared families, 18 event chains, 7 selection fixtures and 81,900 nominal routing triples. Shared combat, item, rune, spell, economy/map/objective and patch references are accessible by entity or explicit shared section. Other champion interactions are excluded, not certified. Ledger history, exact scope, owner fields and uncertainty remain separate; Core's existing strict item map selector, generic lookup, owner projection and conditional formula calculator are reused in an isolated worker. The owner projection preserves conflicting and excluded observations, does not choose Arena Teleport as standard, and never extends December 10 fields to other patch queries. The 56 conditional recipes are not executed game events.

No duplicate Core data files are created. Every query reads the local source files once and returns their current Git blob hashes; changes since the reviewed checkpoint are marked explicitly. Changes to the reused Core helper code fail closed until review. Missing local Core has no fallback. Do not export bulk protected data or interpret metadata coverage as gameplay. CI checks native integration, owner BORK correction, Teleport exclusion, candidate distinction, receipt coverage, scope restrictions and unchanged optimizer model. Revert this candidate only to roll back. Existing empirical/rights/runtime/release gates unchanged.

Post-integration cleanup: active reference queries remain separate from historical R2 projections, now generated in place by historical_r2.py rather than copied JSON files. See MIGRATION_CLEANUP.md.


## Reviewed compatibility repair — 2026-12-12

Reviewed input checkout `872be4baa69f976c60a03810f178a4d4cd29a3ac` against `cb1747f41d6a65fc3419f9c8a5ff06532d491cba`. Prior Yi Lab CI at 0f7601750b49adbb5d84780f854e70e4711ed4f8 (run 48849593748) failed closed on helper revision; stale 14-receipt assertion previously identified. All 14 previously reviewed Yi receipts remain equal. New owner champion intake, Items 2 interaction impact metadata and RC-007 appended evidence do not change the conditional adapter inputs. Fourteen of fifteen documentary inputs and six of seven helper blobs unchanged. Changed helper preserves prior lines in order; additions are opt-in Items 2 query, impact metadata and CLI branch. Imported current_receipt/select unchanged; new branch not called by Yi adapter. Explicitly reviewed the new backlog and item_rift_scope blobs; update only documentary compatibility checkpoint, not historical R2 pins, simulation constants or scoring. Verify helper hashes before imports; conditional data-drift refusal and all admission gates unchanged. Tests require actual receipt inventory and all 15 reviewed identities, tampered helper refusal before import and conditional drift refusal. Native candidate CI required; local checkout unavailable (DNS). Rollback: revert candidate only. Future source/helper changes require review; no automatic runtime application.


Follow-up: exact candidate `2b0f92ecb2c697c9c9c2d10ef0cc6b2eb5d3909b`, Yi Lab CI 48850866672 ran 376 tests with one remaining error in test_stack_parameters_and_fixed_states; previous hash, inventory, conditional source and fixed Terminus regression failures no longer reported. Root cause: Core's catalog ID item:guinsoo-s-rageblade resolves publisher ID item:guinsoos-rageblade via the explicit alias in consumer_demand.item_rift_scope.aliases; the stacked adapter incorrectly compared original publisher identity to catalog ID. The existing flat on-hit adapter already uses the original publisher identity. Check both identities explicitly for Guinsoo and Terminus while preserving exact claim ID, field, unit, patch, region, mode and source checks. New regression tests reject mismatched catalog, source identity, patch, mode, unit and source. No coefficients, R2/model pins, scoring, runtime activation or release changes. Candidate native CI pending; local full QA unavailable. Revert this follow-up only for rollback.

## Owner equipment receipts — 2026-12-12

Reviewed documentary receipts at `de7eee71743b62a790117b6342583d2443c25e9a`: Items 2 (69) and Items 3 (95) are read in place through existing Items 2 selector and the new Core Items 3 projection. Existing Items 1 projection remains unchanged. `entity` and opt-in build references expose `owner_equipment_documentary` separately for 7.3h navigation only; observed numeric patch/mode unknown, scope compatibility required. Old-patch queries never select these fields. Strict catalog, canonical values, model patch, runtime inputs, scoring and release gates unchanged. Explicit helper hash is checked before import; new input blobs recorded separately. Items 3 includes source-linked semantic review, candidate recipes and conditional interaction rules; no actual result or verified game behavior. CI pending; no local native full-suite QA.

Compatibility follow-up: exact CI 48853263460 at 9c55fb8 reported 378 tests, six errors (five fail-closed input-drift errors, one new test used an unavailable class fixture). Compared old reviewed backlog at 872be4b to 9c55fb8: only RC-007 evidence list changed; all active_development and other task content unchanged. All other baseline input blobs and existing helper hashes match; review and update only backlog hash, retain refusal on unreviewed changes. Fix test fixture to query summary directly. No runtime, conditional coefficients or R2 model changes. Candidate CI required.


## Accepted equipment consolidation compatibility review — 2026-12-12
At `e95a4a5616a828b5324b563e1c39553f347e15ca` Yi Lab CI 48938536172 ran 379 tests with five input-drift errors. Parent `dafc93f` backlog blob exactly matches previously reviewed hash; only nested Master Yi documentary equipment acceptance changed. All other 16 input blobs unchanged. New candidate extends that same receipt with read-in-place field navigation and conditional QA; the existing conditional adapter does not consume new case text or owner item coefficients. Update only reviewed backlog blob, preserving exact drift refusal, existing historical references, model patch, protected R2 pins and runtime/release restrictions. Native CI pending; rollback candidate only.


## Yi residual equipment and cross-domain review — 2026-12-12
Prior `2b13e81fbdf937f06ed0748c88d2c55899ab3bcf` all four native workflows passed. Reviewed the appended nested Yi documentary receipt only: 117 residual item dispositions, seven configuration reviews, eight cross-contexts, derived owner-field candidate topology. Existing 16 other adapter inputs and helper code unchanged. Update exact reviewed backlog blob only; no conditional coefficients, R2 pin, simulation/runtime or release changes. Native candidate QA pending.


## Bounded Master Yi owner-equipment acceptance — 2026-12-12
Verified `969dcc0118b8d14be8510585ad91ae5cabe079e5`: Core 398/398, Yi Lab 379/379, all four native workflows passed. Final receipt accepts documentary scope only at this verified baseline, with all source limits retained. Cleanup candidate normalizes explicit agreeing item field aliases and removes duplicated projection rows without copying/deleting evidence. Only nested backlog receipt changed among existing adapter inputs; update its exact reviewed blob. No historical coefficient, pin, UI, consumer simulation, release or gameplay admission changes. New cleanup native CI pending.

## Map Elements independent Core phase (2026-12-12)
Reviewed backlog-only documentary addition and active sequencing override; existing Master Yi acceptance, all historical formulas and protected pins retained. Update exact reviewed backlog blob to `44d0f4333ff6b80e8dcaadeb84058f15c29dd7e4` for compatibility only. No Yi simulator changes or new runtime admission. Native CI pending.

## Map material route compatibility (2026-12-12)
Reviewed map-only additions and historical references; exact backlog blob `b3802c6244d86e8a3718aecf2e1a32bad6a05c72`. No prior Yi coefficients, models, R2 pins or simulator changes. Native QA pending.

## Map residual review compatibility (2026-12-12)
Reviewed independent Map residual identity and target predicate receipts; exact backlog blob `db1e929922b5e6e59f561ca8311f51c841a28363`. No Yi coefficient, simulation, protected R2 pin or runtime change. Native QA pending.

## Map field QA and Baron historical source correction (2026-12-12)
Reviewed exact backlog blob `1a8137cc0ad10e8cadb4940cc4b8363273b3ad9d` and ledger blob `3d2ae32e698a1431c9f5f6b963e484cfb6155422`: stable 7.0 Baron Gaze claim corrected, no other claim identity/scope or Yi model coefficient changes. Historical reference only, no protected pin, runtime or release change. Native QA pending.

Reviewed independent map historical-parameter receipt at exact backlog blob `83c60b3a2f62c4cd89d2d760c8439579ebaeb87b`. Existing Yi receipts and ledger unchanged; update documentary compatibility only. No model coefficient, runtime, protected pin or release changes. Native candidate QA pending.

Reviewed Map integrated QA at exact backlog blob `271c39fe946941862f26b9661a6e8ae35902098c`; prior Yi and ledger unchanged. Compatibility hash only, no model/pin/runtime change. Native QA pending.

Map rune target scope review at backlog blob `af0f9b4aa901d55900890df207dfb2ffaa269381` extends shared documentary query only; existing Yi receipts and ledger unchanged. Exact compatibility hash updated; no model/pin changes. Native QA pending.

Reviewed shared map item/spell target receipt at exact backlog blob `d208fc099c4ccfe09965b4176626ecc48d68b3c8`; no Yi simulation changes, compatibility hash only. Native QA pending.

Reviewed independent deep map/component documentary receipt, exact backlog blob `cf026fb25fefeed50eb4bb79164a324c5b72cc3c`; no prior Yi evidence or model coefficients changed. Compatibility hash only; candidate native QA pending.

Reviewed deep residual readthrough and map/owner conditional QA, exact backlog blob `9eeac0bccb59e6feec9133d28b6ec552c7b0072a`; compatibility hash only, no model coefficient, protected pin or runtime change. Native QA pending.


Reviewed Map actor/formula follow-up at exact backlog blob `89e37dbb0fe7f78be5ef54d0e2191ab246b2c62a`; documentary compatibility hash only, no model coefficient, protected pin, runtime or release change. Candidate native QA pending.


Reviewed numeric residual formula follow-up at exact backlog blob `91cbfd85854980dbe7ecfac98ef1facb6c05517b`; documentary compatibility hash only, no model coefficient, protected pin or runtime change. Candidate native QA pending.


Reviewed 7.3h/7.3i publisher batch, champion individual review and merged research backlog: earlier ledger rows and reported changes are an unchanged prefix and no Master Yi row was added. Exact blobs: ledger `e34df41e11abd7966addc719b0854d890e108799`, demand `5537a5324e7e0f5dd32f6cd8920b2ce7198c4f57`, backlog `5b0bcd118da80b7f02dec6ba9cf1dc1cae77b82d`, reported_changes `275458e47c5af80d97072b0d9159a15246478d87`. Documentary compatibility hash only; no model coefficient, protected pin or runtime change.

Runtime documentary candidate backlog blob `476ecadcefd2094afa0c2b25cc1ae676e35a48fd`; compatibility hash only, no coefficient/pin/runtime change. Review exact candidate QA receipt separately.


Reviewed Core phase status and champion ratio follow-up: two backlog sections changed, map evidence and every value read by Yi Lab unchanged. Exact blobs: backlog `1372226fc76baf41487f910682fbc6dac85349de`. Documentary compatibility hash only; no model coefficient, protected pin or runtime change.


Champion mechanics review 2026-12-24: 727 reviewed ability notes for 144 champions, nine rewritten for 7.3i, two mislabelled ratios withdrawn and the owner direction that captures go out of date. Exact blobs: backlog `dc04d5db07c722f17fc2d707177808a9d302c541`. Documentary compatibility hash only; no model coefficient, protected pin or runtime change.


Champion supplements 2026-12-24: seven ability details, three attack speeds and Rek'Sai's burrowed form from a community source, kept apart from the captures. Exact blobs: backlog `c1b3ad70a059b0bbecc04a22d72c7e0e175c2cb3`, rights `14db77018d07a48ae241d92c255a95a5244fbfd0`. Documentary compatibility hash only; no model coefficient, protected pin or runtime change.
