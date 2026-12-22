# Wild Rift fork reference audit — 2026-12-23 ICT

Independent follow-up to [native client research](WILD_RIFT_NATIVE_DATA_RESEARCH.md). Research branch only; no changes to Suite main, product status, canonical data, R2 pins or upstream forks.

## Code-level findings from six owner forks

| Reference | Observed implementation | Relevance / limitation |
|---|---|---|
| [wild-rift-forge](https://github.com/khoa412729/wild-rift-forge) | `research/android/scripts/inventory-apk.ts`, `lib/scan-apk.ts`, `parse-manifest.ts`; archived 7.2.0.2460 inventory and indexes | Independently reproducible PAD/LC coverage; no validated numeric client extraction. Existing Suite inventory already verifies ZIP CRC. |
| [wildriftassetrebuilder](https://github.com/khoa412729/wildriftassetrebuilder) | `WildRiftAssetRebuilder/Program.cs`, `Lz4.cs`; historical experimental Unity asset handling with explicitly reported failures | No verified compatibility with 7.3 FBAU/VFS; no live sample test performed. |
| [pyriotdl](https://github.com/khoa412729/pyriotdl) | `PyRiotDL/decoder.py` checks RMAN magic; GPL-3 license text present | Not a demonstrated VFS/IFS reader for Android. |
| [wildrift-stats](https://github.com/khoa412729/wildrift-stats) | `scripts/lib/tencent.ts`, `baseStats.ts`, `abilities.ts`; fixed-point conversion, structured cooldown/cost parsing, version/carry-forward behavior | CN reference data, supplemented by official global site for names/descriptions; not native VN or necessarily one patch per row. README explicitly says no license yet. |
| [wildrift-data-engine](https://github.com/khoa412729/wildrift-data-engine) | `legacy/pipeline/fetch_cn.py`, `apply_global_verified.py`, generated data and `global_verified_kits.json`; mixed CN, heuristic and Global tooltip evidence | Reported Global in-game screenshot overrides (original screenshots not committed). Not independently measured by Suite. |
| [wildrift-merged-champion-data](https://github.com/khoa412729/wildrift-merged-champion-data) | `src/main.ts`, `config.json`: multilingual PC Data Dragon and CN champion join; includes PC-only branch | Identity reference only; no assumption PC values are Wild Rift values. README claims MIT, but no root license file was found in fork tree. |

No root license file found in Forge, AssetRebuilder, Data Engine or Wildrift Stats tree. This is a scope observation, not a legal determination. No third-party code, raw game data, descriptions or assets copied into Suite. Audit implementation is original; source files were read from GitHub to compute aggregate counts and selected numeric discrepancies.

## Reproduction

Run `node core/tools/fork_reference_audit.mjs` with the ten local input files in the following order. Inputs are identified by Git blob SHA from connector reads, not a claim that the default branches will remain fixed.

| Input | Git blob SHA |
|---|---|
| `wildrift-stats/data/base-stats.json` | `7eb688e7e3f285729353673d024ead4a1da3d14c` |
| `wildrift-stats/data/champions.json` | `0245795df0609c2987cac5d4c6cb36ff50aba80b` |
| `wildrift-stats/data/abilities.json` | `18c4590900f17d12c5f1b98fde56227d93aaba60` |
| `wildrift-data-engine/legacy/pipeline/generated/champions_full.json` | `9b4c7909a3e8b03cd99fe19a795fee261d4bcc29` |
| `wildrift-data-engine/legacy/pipeline/generated/items_full.json` | `0a5e626167f6e50d822c53cd494d92227e605f54` |
| `wildrift-data-engine/legacy/pipeline/generated/runes_full.json` | `3b78182f1cb8296b3681fbd469401fb1ae4b84c4` |
| `wildrift-data-engine/legacy/pipeline/global_verified_kits.json` | `0efeca7e66fd6aea2fd36bdbb05f27722c44e744` |
| `wild-rift-forge/research/android/reports/indexes/LCData.txt` | `1cf05a716fd958ac92ca26cd5a85c723aad1ad86` |
| `wild-rift-forge/research/android/reports/indexes/PADSet.json` | `1758030f390ccb338b9f9b42962c8baa68ff6d0b` |
| `wild-rift-forge/research/android/reports/pad1-file-list.json` | `7cb5424e6507346ad364e38e349271d96d524de2` |

`node --check fork_reference_audit.mjs` and `node --test fork_reference_audit.test.mjs`: executed in local Node, 2/2 tests passed (synthetic fixtures with duplicate variant group, missing values, inventory). The same audit function was also executed in JavaScript on the ten retrieved real input files; below is the aggregate output. No direct device test this round.

## Results

- Forge 7.2.0.2460: LCData 1,207 distinct references, 1 matching packaged VFS; PAD group 1 1,104/1,104; group 2 0/2. Recomputed from archived manifests and inventory rather than accepting README counts. Suite's VN 7.3.0.2813 device observations remain LCData 1,190, PAD group 1 1,476/1,476, group 2 0/2; same missing-coverage pattern, not evidence of full installed data.
- Stats snapshot labels base version 7.3; 144 base, 144 roster, 144 ability champion IDs; 720 ability records, 565 with populated numeric cooldown arrays, 487 with non-null cost. No missing roster/ability ID among base records.
- Data Engine: 144 champion rows, 143 unique CN hero IDs, 186 item rows, 53 rune rows. Generated active ability labels: 382 CN tooltip, 58 Global in-game, 15 unknown. Separate Global override input: 16 champions, 50 abilities; source says owner screenshot observations dated 2026-12-05, original PDF not committed. These are source labels, not Suite validation.
- 143 ID intersection; 142 one-to-one pairs; ID 10005 is ambiguous (Kayn Rhaast and Shadow form share ID). Stats-only 10145 (Rek'Sai). Do not force a match or treat two forms as two independent champions.
- Compare base and per-level values for HP, AD, armor, MR, mana: 1,420 attempted scalar pairs; 1,365 equal to numeric tolerance 1e-8, 9 unequal, 46 unavailable (null versus values, not assumed zero). One very small HP discrepancy (630 vs 629.9999) may be representation; 8 others are larger. Shared CN ancestry means agreement is not independent corroboration. Differences do not establish which is correct for VN.

| Field | Base equal / different / unavailable | Growth equal / different / unavailable |
|---|---:|---:|
| hp | 141 / 1 / 0 | 142 / 0 / 0 |
| ad | 142 / 0 / 0 | 142 / 0 / 0 |
| armor | 140 / 2 / 0 | 139 / 3 / 0 |
| mr | 139 / 3 / 0 | 142 / 0 / 0 |
| mana | 119 / 0 / 23 | 119 / 0 / 23 |

Examples: Ambessa base armor 43 vs 45, growth 4.5 vs 4.61, base MR 36 vs 38; Yasuo armor growth 5.2 vs 4.3; Graves base armor 40 vs 35. Order: Stats then Data Engine. These are comparative fork observations, not validated live gameplay facts.

## Next evidence

The existing locally authorized APK inventory remains the native-client baseline. Reuse the fork reference audit to compare future snapshots and distinguish identifier, schema, patch, region, and evidence type. The unresolved native-client question remains locating additional accessible VFS/IFS samples and obtaining a verified numeric record from a readable data source. None of these six source reviews proves complete VFS decoding, and no device was connected or changed during this audit.

## Round 2

See [deep fork audit](WILD_RIFT_FORK_DEEP_AUDIT.md) for the active-vs-legacy distinction, cooldown precision pattern, patch-mapping limits and ranked history.
