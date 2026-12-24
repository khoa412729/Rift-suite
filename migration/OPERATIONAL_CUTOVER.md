# Rift Suite operational cutover — migration and module CI PASS; decommissioning review required

## Verified
- [Migration run 47974071529](https://github.com/khoa412729/Rift-suite/actions/runs/47974071529) completed 2026-12-08 02:57 UTC, with final log `VERIFIED_GIT_AND_ARCHIVE` and no unavailable items. Original commit objects, 10 branches, 2 tags and 3 PR head refs preserved; final fresh fetch, git fsck, tree and SHA256 checks passed.
- All three active module trees match the migration report and original module tree SHAs. The earlier snapshot archive remains intact.
- [Full evidence archive](https://github.com/khoa412729/Rift-suite/tree/archive/migration-evidence-20261208T025044Z) at `6bb27ab33618c8b824a0c03b9dd3eac4d3fd48e9`: 518 manifest files / 330,774,716 bytes, 163 artifact ZIPs, 135 log ZIPs covering 134 source runs (including attempts), two release assets. Manifest inspected and 15 legacy refs independently matched against GitHub after migration. No unavailable items recorded.
- Post-migration QA at `e43f09d8a112e00beeff68d81325b0d01368269f`: [Core PASS](https://github.com/khoa412729/Rift-suite/actions/runs/47974900465), [Laboratory PASS](https://github.com/khoa412729/Rift-suite/actions/runs/47974900438) (release BLOCKED), [Strategy PASS](https://github.com/khoa412729/Rift-suite/actions/runs/47974900415) (candidate only). Yi Lab [reference cutover CI PASS](https://github.com/khoa412729/Yi-Lab/actions/runs/47972825434).
- Module trees are preserved; no game accuracy, source rights or release gate is promoted by repository migration.

## Dependency and settings review
The Suite root CI workflows resolve local modules and Suite archive fixtures. Yi Lab uses Suite Laboratory blobs at unchanged pins. Fundamentals and Sandbox entry-point/integration documents were inspected; no legacy Rift dependency was found there. GitHub code search returned no results even for known matches, so exhaustive source/branch/external-client dependency clearance is NOT established. The Core integration contracts retain historical provenance and unapproved knowledge-authority/consumer-runtime governance, verified by existing tests; use the root [routing policy](../AGENTS.md) for current repository navigation, not a global replacement of historical names.

> **Correction, 2026-12-24:** Rift Suite is public, by owner decision. GitHub records it as public since it was created on 2026-12-06. The sentence below is kept as the original review text.

All four repositories are private with main as default branch; issues/projects enabled, wiki/pages/discussions disabled and visible merge options match. Branch protection and rulesets could not be fully read (403); secrets, environments, collaborator/deploy key/webhook settings, external integrations and native GitHub identities remain owner review items.

## Decommissioning gate
Keep source repositories intact until dependency clearance and owner settings review are complete and explicit approval is recorded. Archival is preferable to irreversible deletion when native records remain valuable. Revoke the short-lived migration token and remove its Actions secret when no further authenticated migration is needed; do not expose credentials. No source repository was modified or deleted by this audit.

See [acceptance.json](acceptance.json) for the current machine-readable decision. [migration-result.json](migration-result.json) retains the original pre-push report plus verified final log evidence.

## Targeted legacy dependency cleanup
Laboratory README and checkpoint reports now link to exact archived artifacts and run directories. The original bootstrap instructions are marked historical; the migration workflow definition is retained under `migration/retired-workflows/` outside active Actions workflows. Use [legacy evidence index](LEGACY_EVIDENCE_INDEX.md) for old IDs. Historical module tree SHA values above remain migration evidence, not claims that post-cutover documentation is byte-identical. This cleanup changes Laboratory documentation only within modules; fresh Laboratory QA is required. No exhaustive dependency clearance or source deletion approval is implied.

## Fourth module and owner decommissioning update
Yi Lab migration and Suite QA passed; see [Yi Lab cutover](YI_LAB_CUTOVER.md). The owner reported deletion of the three original Rift repositories; connector returned 404 for all three, and preserved refs/archive trees remain accessible. Fresh CI after confirmed deletion has not been separately established for every legacy module. Yi-Lab source remains intact; no deletion authorized by this audit.

## Post-decommissioning verification — 2026-12-08
All four original repository URLs returned HTTP 404 and the linked account lists only Fundamentals, Sandbox and Rift-suite. All four accepted module tree hashes, 16 original refs, R2 pins and both evidence archive trees remain present. Latest module CI runs succeeded. Fresh CI after this observation is required; the record update triggers the four root workflows. Owner checklist indicates token cleanup; credential settings are not independently readable. External integration clearance remains targeted, not exhaustive. No product release approval is implied.

## Final Quality Gate — technical migration CLOSED (2026-12-08)
All four post-decommissioning workflows completed successfully on `a972aea6db90a1055892e88f8075bfb71d3b4147`. The current module trees match the recorded post-cutover SHAs.
- core: [PASS](https://github.com/khoa412729/Rift-suite/actions/runs/47980631939), tree `d6f3cd583b4322f85c5599fda2d5e0d314fafbf1`.
- laboratory: [PASS](https://github.com/khoa412729/Rift-suite/actions/runs/47980631903), tree `272501fb64813e0313ca63a36cb627c1c392f70a`.
- strategy: [PASS](https://github.com/khoa412729/Rift-suite/actions/runs/47980632004), tree `c2bff5ba699083dad955a3006148789c8c9b36b3`.
- yi-lab: [PASS](https://github.com/khoa412729/Rift-suite/actions/runs/47980631882), tree `242c171844c1b61b1cc2b394d439b28e104053dc`.
Technical migration is closed. Earlier pending/decommissioning-review statements above are historical. This closure does not grant retrospective source deletion authorization, establish exhaustive external dependency clearance, independently verify credential cleanup, or promote any release/client validation gate. Historical source and migration records remain intact.
