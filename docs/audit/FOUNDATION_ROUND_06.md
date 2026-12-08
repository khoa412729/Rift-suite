# Foundation Audit Round 06 — Snapshot Pilot Recovery & Projection Parity (RS-FA-006)

Date 2026-12-08. Baseline b9508bc26aca9b59e023c905ce95f4c3368d5f29. Isolated branch audit/foundation-round-06-snapshot. Tested commit 4138eb1a6f52d052bd598dadf9d57e337623ba4d. [GitHub Actions run 47997401398](https://github.com/khoa412729/Rift-suite/actions/runs/47997401398): both jobs SUCCESS. Owner-authorized recovery only; no canonical transfer, source rights changes, pin upgrades, production activation or release approval.

## Historical reconstruction
Job 147244009652 checked out preserved pilot 145d6fd2bbdbd1886d45054ab9a6f68c50735e2d and used original source from 395ca6787c14eb0f26b04c23a02ff5c56fdd3a5b. Original projector 10 assertions PASS; historical policy 7 assertions PASS. Primary and compatibility output bytes equal original build and recorded historical SHA-256: 5aee0a80e6d5cbaf0baaa67113a36e35133ee2fd8abf4a0ad9e66cc712275d32 and d3445956c6b6fc5340a52e5b09176bd0426df60fb66607e19d3ab516dda432d5. Exact historical engine blob bfde303ed8bc73870126b500be36f018fb543b6d. No network fallback to decommissioned repositories. Full historical candidate QA was not repeated; the historical parity and policy checks were reproduced.

## Modern projection
Job 147244009129 built exact main baseline twice in disposable worktree, then regenerated structural delta from local pinned R2 and current initial FOUNDATION literal. Historical projector reused with original lexical formatting fix only after exact literal check. Reconstruction exactly matches current engine_part2 Git blob 79c21100d444c2a2a3d5e26e5dec128f65abfd33. 10 projection assertions PASS, including hash/marker/engine reconstruction negative controls. Initial literal is 189773 UTF-16 units; original engine_part2 225154 bytes, marker template 32595 bytes, new projection envelope 30258 bytes (delta 29735 bytes). Template + envelope 62853 bytes, excluding projector scripts and existing R2; this is local source representation reduction, not artifact or repository storage reduction. Independent connector check found newly generated structural delta equals historical delta; current surrounding engine code is different and current engine blob is independently verified. The delta is a compatibility adapter, not a second canonical knowledge authority.

Build integration is performed by recover.py only in disposable worktree: replace engine assembly read for engine_part2 with projector result; architecture checker uses reconstructed source mirror so original 16-module ownership and assembly offsets are accurate. No manual changes to generated HTML. Two projected builds match each other and the two unmodified current builds byte-for-byte. Core/engine/model identities unchanged, Nimbus Cloak remains provisional Sorcery row 3, six immutable input pins verified.

| Output | SHA-256 (baseline, projection, rollback) |
|---|---|
| Primary | 2c347d7a22e2440bebba6f6349834ee1d0abed37b4a5881b941472d9195a5b36 |
| Compatibility | 8fe4b0ff420420880f2c697de47f11a019b381ebc4fdba5333e6f987611197b9 |

## Candidate regression and rollback
Unmodified native Laboratory quality_gate.py --allow-blocked executed while the projection-enabled build path was installed. Build, packaging, consolidation, completion, manual_stress, focused, finalization, inherited all PASS; policy test PASS. Runtime SHA-256 matches baseline; release BLOCKED with TD-10/14/15/25 and EXT-ASSETS/RUNES/NATIVE/CLIENT. Package generated locally (200 manifest entries, three pilot files added) but not uploaded or distributed; only summary evidence uploaded. Other modules unchanged; fresh all-module regression and 43-vector rerun not requested/claimed for this isolated build path. Prior Round 05 evidence remains separate.

Rollback restored original engine_part2/build.py bytes, removed three pilot-generated files, rebuilt twice and matched both baseline outputs, all identities and six pins. Git diff protected paths clean within temporary worktree; disposable worktrees removed. This validates isolated build-path rollback, not live consumer cutover or production rollback.

## Governance
Technical recovery and byte parity PASS; candidate regression PASS; isolated rollback PASS. Core snapshot/consumer contracts unchanged, including historical PENDING/NOT_RUN fields: these refer to governed cutover, not automatically promoted by this audit. Source rights BLOCKED; canonical source transfer NOT_COMPLETED; consumer runtime approval PENDING; official release BLOCKED. No new raw R2 copies or delta committed to Core; only reproducible recovery scripts and summary evidence retained on audit branch. Main remains b9508bc26aca9b59e023c905ce95f4c3368d5f29. No merge: isolation is intentional. No client measurements or proof of full gameplay equivalence. Historical source/delta and exact current reconstruction prove build compatibility only.

## Next
Separate governance review can reconcile evidence and design consumer-owned snapshot interfaces, without changing gates. Actual cutover requires source rights and explicit authority/activation acceptance. Do not interpret a successful technical pilot as canonical migration.
