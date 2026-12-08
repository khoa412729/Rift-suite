# D1 Slice 04 — initialization and ordered override contract

Status: test-only characterization. No production extraction, no canonical transfer. Baseline main 6f613fe2d074fe2b5a9391d58fd5acefa55d5038. Prior evidence fd108fddbf863660e340e644a2cb7114b363ebcc.

## Contract

- Seven ordered mutation stages: purchase-1, purchase-2, purchase-audit, economy, mechanisms, champion, champion-b. Keep the two purchase calls distinct; intervening configuration is part of their preconditions.
- Detached data replay uses each observed before/after state, explicit presence, atomic arrays and object key order. The full prior-state guard is separate from the delta application. This is an oracle for ordered data materialization, not an implementation of installer behavior.
- Product runtime stays on original installers, original KDB/FOUNDATION alias, economy/mechanisms identity and freeze boundary.
- Any proposed future extraction must independently preserve intermediate reads, object identity, actual function dispatch, mutable wrapper side effects, custom detached validation, final identities and regression outputs. D2 remains a distinct R06 projection rehearsal.
- No raw snapshot, literal data or generated HTML is exported by this slice; reports are metadata only.

## Source review (engine_part3.js, baseline)

| Source range | Dependency / rule |
|---|---|
| 907–908, 931–933 | Existing items and component prices; recipe eligibility checks; source registration and conflict deduplication; second invocation follows supplemental configuration. |
| 953–976 | Price and component preconditions; old/new audit records; existing item fields; source metadata, recipe correction and conflict mutation; coverage derived from item pool. |
| 1028, 1071 | Object identity aliases to economy and mechanism constants, not independent copied values. |
| 1081–1089 | Base/growth partial override reads, slot lookup, existing effects concatenation, metadata assignments. |
| 1108–1109 | Existing effects, ability metadata and rotation/support structures extended. |

Review does not certify gameplay semantics or source rights. Unresolved field/variant/source mappings remain explicitly unapproved. Dynamic probes observe identifier receivers and block function entries within the initialization window, with graph indexing refreshed at stage boundaries; complex receivers, new intra-stage objects, expression-bodied functions and asynchronous work are not exhaustively covered. Observation parity is required; no inference that omitted reads or side effects are absent.

## Gate

Keep D1 open if the new CI is pending/failing or if semantic field/variant review or migration-relevant initialization dependencies remain open. Do not treat a green characterization job as release acceptance, canonical transfer or installer removal authorization.