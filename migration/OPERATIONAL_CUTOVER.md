# Rift Suite operational cutover — module CI PASS; decommissioning BLOCKED

## Verified
- All 435 active module files match the original module trees byte-for-byte.
- All ten source branch-tip trees and both tag target trees match original Git tree SHA.
- 60 additional exact source blobs and 24 exact historical Strategy regression fixture files were archived. Source branch/tag tips, fixture manifests and full reachable commit metadata (141 source commit records across all branch and tag tips) are in [archive/source-snapshot-objects](https://github.com/khoa412729/Rift-suite/tree/archive/source-snapshot-objects), verified at `6b58bc84541a42f5532942eb2acfbcb4f032070b`.
- Source metadata: 134 Actions runs, 163 artifacts, one release. These are metadata inventories, not binary archive proof.
- Fresh Suite Actions: [Core PASS](https://github.com/khoa412729/Rift-suite/actions/runs/47819471438), [Strategy PASS](https://github.com/khoa412729/Rift-suite/actions/runs/47821511608), [Laboratory PASS](https://github.com/khoa412729/Rift-suite/actions/runs/47819471376). Strategy uses pinned, hash-verified archive fixtures without source repository access. Active module trees remained unchanged between the successful runs. Candidate QA is not release approval.

## Remaining required cutover
Original Git commit objects and refs, binary historical CI artifacts, logs, release assets, native GitHub metadata/settings and external consumer dependencies have not been fully migrated or independently verified. Do not delete source repositories. Configure the short-lived fine-grained `RIFT_MIGRATION_TOKEN` in Suite Actions secrets and run the prepared [migration workflow](https://github.com/khoa412729/Rift-suite/actions/workflows/migrate-rift.yml). It preserves original objects and archives evidence with post-fetch validation; review unavailable evidence and source settings before decommissioning. Do not send tokens in chat.

See [acceptance.json](acceptance.json) for machine-readable evidence. No source repository has been modified or deleted.
