# Parallel remediation — round 03

> Historical evidence is preserved in Rift Suite. Original run IDs and source commits retain their provenance. See the [legacy evidence index](https://github.com/khoa412729/Rift-suite/blob/main/migration/LEGACY_EVIDENCE_INDEX.md) for artifact lookup and [Suite Actions](https://github.com/khoa412729/Rift-suite/actions) for current CI.
Baseline `c95f5adc2c81b6e8b498d9f7d9e0381217037a39`, [CI 46431864216](https://github.com/khoa412729/Rift-suite/tree/archive/migration-evidence-20261208T025044Z/laboratory/workflow-runs/46431864216) SUCCESS; downloaded candidate 15385845340. No pin, coverage, acceptance cap or blocker disposition change.

| Workstream | Outcome | Remaining |
|---|---|---|
| TD-14 | Explicit-settings legacy valuation helpers in combat_stats.js; preserve legacy signed/clamp policy and compatibility wrappers. | Conditional/legacy semantics still not fully unified or client verified. |
| TD-15 | Complete traced partial runs now fail audit on missing outgoing/incoming/resource row links, missing schedule outcomes, duplicate or mismatched manual outcomes. Preserve unexecuted future actions. Five deletion types rejected, early-termination fixture accepted; apply auditor to 232 successful builds of the existing 120-case matrix. | Other unrecorded/unsupported ancestry and taxonomy remain. |
| TD-10 | Move labRunR3 to combat_execution.js; own 14 entry points, up from 11. | Global/transitive dependency separation. |
| TD-25 | Validate exact external blocker-to-requirement mapping and retain the four required release-debt flags. 15 policy checks PASS. | Strict gate still BLOCKED. |
| EXT-ASSETS | Optional content-addressed evidence attachment SHA-256 check; rejects absent/mismatched/symlink attachments. | Actual asset bytes and valid redistribution rights. |
| EXT-RUNES | Same attachment verification for editor/saved-page captures. | Actual patch-specific client evidence; conflicting sources unchanged. |
| EXT-NATIVE | Negative observed device checks now explicitly NEGATIVE_OBSERVATION; Chromium delivery 12/12 PASS. Attempt to install Firefox/WebKit failed at Firefox download DNS EAI_AGAIN (bounded attempt). | Other engines not installed; physical Safari/iOS/Android still untested. |
| EXT-CLIENT | Verify referenced measurement and config attachment bytes when supplied; three model-only fixtures regenerated. | Measurements and matched experimental config, reviewed tolerance and interpretation. |

Local final runtime SHA-256 `5ebcd4f29d91745bb503be3b73db36f15040e912bd8faf4a1241efbfb6865839`. Build PASS; 240/240 full-result parity against round 02 (all partial), completion 65/65, finalization 101/101 (file-origin blocked by local policy), policy 15/15, intake 10/10 synthetic checks. Initial local completion failed because pruning removed the previously retained valuationContext6 compatibility function after extraction; fixed wrapper call and reran completion/finalization and differential tests. No changes to pruning rules, formula values or public combat result shapes. Source hashes match the tested blobs. CI pending; tracked standalone remains earlier accepted candidate.

## Evidence review
Use `python dev/qa_external_intake.py --input intake.json --evidence-dir evidence`. Name attachment files by their lowercase SHA-256 digests with no extension; the tool checks actual bytes, rejects symlinks, and counts verified references. Without this flag attachment_mode is NOT_CHECKED. Structural readiness and byte integrity cannot prove permission, authenticity, client correctness or physical device acceptance. An observed failed device check is NEGATIVE_OBSERVATION, not ready for human acceptance. No actual external measurements, assets or rune captures supplied. Source review from round 01 still applies.

No debt closed, no merge, tag, release or v1.2 transition. Further work should focus concrete remaining architecture and event producer gaps; do not repeat external readiness checks until real new evidence or browser availability.
