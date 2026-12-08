# Prematch Knowledge & Information Redundancy Audit (KIRA) — consolidation design

Date: 2026-12-08 (Asia/Ho_Chi_Minh).
Baseline main: `61f4dca16caa202c73925f9608a6fe8a0a3ca0e1`.
Status: **SCOPED_AUDIT_AND_DESIGN_ONLY**. PM-00 reconciliation evidence and PM-01 scoped static analysis; not a replacement roadmap, product certification, or complete semantic audit. No product/runtime change authorized by this record. Read [active plan](../ACTIVE_DEVELOPMENT_PLAN.md) first.

## Observed baseline and runtime reconciliation

- Complete non-truncated baseline Git tree: 623 tracked blobs, 592 unique blob identities, 7 exact duplicate groups, 31 additional identical paths, 2,601,486 logical duplicate bytes. Excludes archived branches/history; not physical Git storage savings. R2 pack and knowledge fixture groups account for 2,598,347 bytes; preserve all fixtures and pins.
- [Suite Strategist run 47981330415](https://github.com/khoa412729/Rift-suite/actions/runs/47981330415), tested commit `1e70b8b3987ff75a93f56480d4f406a31b94c6e5`, job 147191076586 SUCCESS. Compare complete trees: all 172 strategy files and .github/workflows/suite-strategy.yml (173 paths) identical to baseline, zero added/removed or differing blob identities. This comparison is scoped to these paths, not the whole repository or environment.
- Tracked HTML blob `d2e36eda9389a078c67cffdc30b1e25aa2065326`, 1,294,761 bytes. CI reproducible HTML cmp PASS. Candidate SHA-256 reported in current-candidate logs: `971519221a25b647468d95418c4ac007facd32097252c0636f9737725b1e49c6`. Artifact 16133310889, digest sha256:792479f91be5455576d5ea7b86163d3523a47583a448e27b49afa491b80ea291, available at lookup. Artifact ZIP was not downloaded; digest is service metadata. No new CI executed by this audit.
- Runtime logs report 279 claims (262 E3), 143 champions, 2,288 cells, 261 scoped-reviewed cells, 631 no baseline/scoped-review cells, 4,717 roster checks, 587 interaction records (122 explicit, 465 generated, 556 unique pair-sides, 31 multi-pair-sides), 17,191 pair checks, 459 superbatch checks, 12 specialist templates and 2,750 depth-specialist checks. Desktop Linux Chromium actual file-origin 11/11 controls, no blocked checks; not physical device QA. Original editorial 24/24, holdout 15/18, diagnostics 0/8; latter reports intentionally non-gating. No empirical inference.
- release_gates.json currentCandidate/workstreams still point to Batch F (209 E3, 684 gaps). Its top-level artifact hash and historical native_file.json also identify older checkpoints. Preserve those historical identities; add a separately scoped current verification reference rather than silently relabel history or change gate status. Some CI steps intentionally run historical/intermediate artifacts; do not attribute every success to the current HTML.
- Static baseline matrix has 1,502 E1 and 786 E0 cells, 17 attached claim IDs. Current ledger has 279 claims; joining scoped E3 IDs by champion/field finds 155 previously E0 cells with scoped review, leaving 631. Current runtime CI independently reported the same result. Coverage presence 1657/2288 = 72.42%, not comprehensive truth verification.

## Findings register (scope and disposition)

Priority here is proposed triage for prematch; no blanket requirement to close all findings. Confirmed observations do not automatically authorize removal.

| ID | Observation | Evidence / scope | Disposition |
|---|---|---|---|
| KIRA-001 | 7 exact blob groups | Complete baseline tree | KEEP snapshots/status/evidence; review migration/readme copies only |
| KIRA-002 | Three JSON datasets match runtime objects | FOUNDATION, KN115, EVIDENCE113 parsed comparison | VERIFY projection; keep protected copies |
| KIRA-003 | Roster CSV/JSON same 2,288 records | Champion/field and all five other values compared, zero mismatches | DERIVED reports, not independent authoring |
| KIRA-004 | Tracked roster matrix has 17 vs 279 current claims | Matrix vs ledger; runtime separately loads ledger | RECONCILE historical/report identity |
| KIRA-005 | 631 cells without baseline or E3 review | Static join and CI | Demand-driven review only |
| KIRA-006 | 271 of 279 claims reference WildRiftFire; 7 Riot, 1 RiftPatchNotes | URL host count, not independent upstream verification | REVIEW source independence, rights |
| KIRA-007 | Metadata is not actual decision influence | Claim flags and static call paths | Validate scoped reachability |
| KIRA-008 | Six matching Core factual-value groups | Same entity/domain/field/value/unit/patch/region/mode; Riot/wrstats | KEEP provenance; do not count mirrors as independent |
| KIRA-009 | Three Core same-scope value differences | BORK melee/ranged, Lethal Tempo ranged AS | REVIEW existing blockers; no resolution without evidence |
| KIRA-010 | 720 Yi metadata slots reference R2 champion knowledge blob | yi-lab/data/champion_metadata.json source descriptor | KEEP/DERIVE only with consumer parity |
| KIRA-011 | Separate ranking and qualitative intelligence paths | draftScore106, banDetails106, knowledge.js | Preserve boundary; review only named decision gap |
| KIRA-012 | Existing precedence/suppression | interactions115 and synthesize | KEEP existing controls |
| KIRA-013 | Overlapping mechanic layers | Static candidate list; not full semantic proof | Scoped review |
| KIRA-014 | Shared advice rendered on multiple surfaces | Draft/Build/Plan/export renderers | Presentation candidate; actual UX measure required |
| KIRA-015 | Duplicate role/side inputs, briefing above board | matchSetup1163, quick, renderDraft | Presentation candidate |
| KIRA-016 | 699 contextual advice strings, no exact normalized duplicates | 233 claims x own/ally/enemy | KEEP; no text-dedup deletion |
| KIRA-017 | 125 claim IDs referenced in interaction_rules.json | 23 activation-tagged, 102 advice-tagged; remaining IDs not proven unused | Validate, not delete |
| KIRA-018 | Existing shared selected context | stratDecision108 | REUSE, no replacement engine |
| KIRA-019 | Poppy W E1/E3 overlap | inherited-provider-poppy, review-73g-poppy-access | Link evidence; retain grounding and eligibility conditions |
| KIRA-020 | Braum W overlap across fields | review-73g-braum-field-crowdcontrol, review-73g-depth-braum-ally-leap | Atomic fact mapping candidate; retain R and scope |
| KIRA-021 | Galio R shield repeated | review-73g-galio-field-durability, review-73g-depth-galio-hero | Link fact; preserve targeting/delay |
| KIRA-022 | Rammus W inherited/reviewed overlap | inherited-provider-rammus, review-73g-rammus-field-durability | Link evidence; retain stance cancellation |
| KIRA-023 | 131 existing suppression entries, 4 open variants | 122 identity matches, 5 typed overrides, 4 conditional open | Keep Leona/Kog'Maw, Leona/Varus, Kog'Maw/Xin Zhao, Varus/Xin Zhao conditional differences |
| KIRA-024 | Batch F ledger stale relative to Batch G CI | Exact scoped tree comparison and CI logs above | Add current-evidence reconciliation |
| KIRA-025 | Exact compact projection feasible | Three literal/source reconstructions below | Audit-only proof; do not change protected files |
| KIRA-026 | Foundation and dataset hash locks constrain refactor | strategy/scripts/verify_foundation.py, product_boundary.py | Block build/source migration under current contract |
| KIRA-027 | Matrix and queue already have shared generator | qa_intelligence.py lines 61–70 | Reuse existing generator, no redundant pipeline |

The 11-champion semantic sample included Poppy, Braum, Master Yi, Nasus, Kog'Maw, Xayah, Thresh, Vayne, Galio, Rammus and Varus. No full 143-champion semantic adjudication. No current external source re-review or client observations.

## Projection rehearsal (in-memory, static)

Read exact baseline blobs through GitHub; locate balanced JSON object after each named const using string/escape-aware brace scanning, parse dataset JSON, compact serialize with JavaScript JSON.stringify, replace only literal span in memory, compare entire returned source text. All three comparisons exact. No repository runtime edit or new build performed.

| Object | Dataset (strategy/data/) | Runtime source (strategy/v1c/src/) | Literal characters | Exact source reconstructed |
|---|---|---|---:|---|
| FOUNDATION | Rift_Strat_Data_Pack_7_3g_v11_0_6.json | core_engine.js | 78210 | yes |
| KN115 | Rift_Strategic_Knowledge_7_3g_v11_0_6.json | app_knowledge_legacy.js | 18940 | yes |
| EVIDENCE113 | Rift_Strategic_Evidence_7_3g_v11_0_4.json | app_decision.js | 22148 | yes |

Total 119,298 characters of literal text, not a predicted file or storage reduction. Source blobs respectively 6ea483014b278bd3f3f883235082e6e1c6d9f3b7, 369b46263e252f7a37f26c183c48b05309c477e7, d358a7d055b0f8d68ea949ab0bc9ffe503d2d1bd. Dataset blobs respectively 1bf3d64b79cd1443a5fd462672e47767ea9aead1, 793c5f06b047c058ff9eec0d12993697f57dfc46, b00aef2c315a8daebf02d61299996c0236867cdf. This is representation equivalence at one pinned baseline; not source rights, canonical authority or game truth.

**Critical constraint:** verify_foundation.py protects core_data.js, core_engine.js, frozen v1b HTML, prior data pack, and all three JSON datasets by exact SHA-256 (7 files). qa_contract_v1b.py reads the three JSON files for comparison. product_boundary.py admits exactly ontology.json, interaction_rules.json, claims.json as research authoring inputs and the fixed script layout. A build-time replacement that edits protected core_engine.js or deletes protected datasets would violate current contracts even if generated HTML is identical. Do not change verifier expectations or product scope to make an audit pass. Keep protected representations; add an audit-only parity check outside the runtime if justified. No independent canonical data owner is designated by this experiment.

**Existing generation:** qa_intelligence.py already exports roster_matrix.json, roster_matrix.csv and review_queue.csv from one runtime-derived audit. The CSVs are views, not separate source authoring. Preserve archived files and manifest; use current roster-completion report with exact candidate hash, or reproduce current matrix in isolated QA output before considering a controlled refresh. Do not replace historical report without establishing identity and consumers.

## Lean implementation sequence (under existing PM workstreams)

1. PM-00 / S1 evidence reconciliation: document Batch G verification, retain Batch F and historical fixture IDs and explicit non-gating failures. Record run/job/artifact/HTML identity and protected hashes. No changes to release status, source rights, evidence levels or runtime. This report is a supplemental checkpoint, not a competing ledger.
2. PM-00 audit-only representation checker: deterministic read-only parsing of protected JSON/literals, strict schema/unique keys, reject ambiguous or missing declarations, compare parsed value, property order and exact reconstructed source. Test mutation, missing input, duplicate declaration/key, escaping, malformed JSON, and protected hash negative cases. Fail closed; no auto-sync. Run in isolated worktree and keep existing protected hash gate. Only later consider a generator if explicit contract/authority review admits it.
3. PM-00 report freshness: reuse existing generator in scratch output, compare current claims/field mapping and original frozen report; report historical/current separately. Accept 2,288 unique keys, 279 ledger claims, 262 E3, 261 scoped-reviewed cells, 631 uncovered, no dropped claims, no evidence promotion; full JSON/CSV projection parity, correct artifact hash and scope. Identify actual report consumers and manifest obligations before any tracked report refresh.
4. PM-02 presentation-only prototype: existing stratDecision108 shared decision object is sufficient. Baseline actual file-origin at 390px and desktop, Quick and S-draft, partial and full, collect action count, scroll, visible text, errors and timing. Remove duplicate input only if equivalent edit paths/locks/focus and save behavior remain. Compact Draft briefing and rune/spell-first Build; preserve complete evidence behind details and full export. No ranking or knowledge change.
5. PM-01 atomic fact mapping pilot: use only Poppy/Braum/Galio/Rammus examples; separate factual predicate, subject/ability, scope, conditions, source/claim IDs, limitations and derived tactical role. Mapping sidecar only, no new source ingestion, no rewrite of historical claim IDs, no canonical promotion. Do not start Suite-wide schema redesign. Continue only if concrete decision gap or measurable maintenance benefit.
6. PM-03 decision benchmark: preserve 24 original and 18 holdout hypotheses plus 8 diagnostics (H02/H04/H05 open). Predeclare independent cases and expected deltas before any scoring change. No arbitrary tuning; no empirical claim.

## Acceptance and rollback

- For audit-only changes, exact baseline tree except named audit metadata; protected files, all R2 pins, native workflows, save schema 91 and governance gates unchanged. No CI result inferred for the new audit commit.
- For future representation-only work, require unchanged protected hashes and exact HTML SHA-256 above, deterministic double build and cmp, no runtime networking, full official Strategist QA on exact candidate including roster, interaction, specialist, historical contracts, ranking and stress; keep report-only failures. If exact HTML differs, stop and review rather than claim equivalence.
- For future UI-only work, HTML may change only in declared presentation scope; compare selected decision object, rank arrays and raw score components, legal runes/items, role/flex and all existing export content, schema 91 import/export and storage/fallback. Require UI tests and actual measurements; desktop Chromium is not physical iOS/iPadOS/Android evidence.
- For fact mapping, preserve all source/evidence IDs and distinct scopes; keep negative/conditional variants and unknowns. No source approval, empirical claims, canonical R2 transfer or runtime activation.
- Use independent workstream branches based on reconciled live main. Revert only the specific new commit(s) if failure; no force-push, branch deletion or historical evidence rewrite. Do not merge D3/D4/D5. O1–O5 and all native gates remain binding.

## Handoff

Next bounded slice: implement and test audit-only parity checker or reconcile metadata as a separate evidence-only change, using this baseline and the active plan; no broad new architecture program. PM-00 full closure remains pending consumer/reachability and actual candidate QA reconciliation review. Physical device and empirical tests not run here. This audit was performed via GitHub source/metadata and existing CI logs; no fresh browser regression or external game verification. No product release authorization.
