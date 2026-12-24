# Wild Rift fork deep audit — 2026-12-23 ICT

Follow-up to [reference audit](WILD_RIFT_FORK_REFERENCE_AUDIT.md), research branch only. No source assets/code imported, no canonical data changed, no product resume. All source observations describe fork snapshots, not validated VN gameplay.

## Current Data Engine vs legacy

The root README explicitly archives the former engine. The live app's inputs reside in `app/public/data`; its override file declares **7.3h**, while individual records retain heterogeneous source labels. The legacy generated data belongs to the former pipeline.

| Metric | Active | Legacy |
|---|---:|---:|
| Champion rows | 144 | 144 |
| Distinct CN hero IDs | 143 | 143 |
| Modeled ability entries | 468 | 455 |
| Item rows | 125 | 186 |
| Rune rows | 53 | 53 |

The active item set is not the full legacy set: 62 IDs legacy-only, 1 active-only. Legacy contains 61 component-tier rows; active has no component-tier entries, although its planner can build component/recall plans. Do not assume this reflects in-game item removal. Active ability source tags: 365 CN tooltip, 44 Global 7.3 in-game, 22 Global 7.3g screenshot, 23 WR Meta 7.3g, 4 mixed Global capture + WR Meta, 10 unknown. Source labels do not verify region/patch parity. Its 7.3g matchup file declares 2,895 entries; direct counting yields 193 role profiles and 1,011 explicitly serialized hard-counter rows. Do not interpret the declaration as 2,895 independently measured fights.

Reviewed `app/src/engine/math.ts` (resistance, growth, combat), `planner.ts` (purchase plan, enemy threats, rune optimization), `calibration.test.ts` (9 test cases including owner Ambessa readings), and `audit_matrix.test.ts` (build legality, role and threat response, recalls). Source tests are design evidence, not run results by Suite. Earlier `legacy/docs/calculation-contract.md` describes estimated timing and missing model features; `legacy/docs/unmodeled-abilities.md` reports 70 damage slots skipped, including 29 periodic damage, 11 modified attacks/AS, 9 conditional, 3 form change, 2 range-related and 16 other. Historical, not a current app coverage claim. `legacy/pipeline/parse_cn_abilities.py` derives damage formulas, multi-part/conditional effects and CC through text heuristics. Valuable as a comparison corpus; never equate parser output or build legality assertions with measured gameplay.

## Cooldown precision check

Join Stats and Data Engine on CN hero ID; exclude duplicate forms, ambiguous slots and variant-only slots. Infer primary slot from exact terminal _q/_w/_e/_r; detect suffixed variants separately. Forge joins on exact roster slug only and uses explicit slots; its 7.2c date differs. Compare only nonempty finite numeric arrays; unequal sizes are separate from unequal same-size arrays. These are comparisons, not patch/region-corrected disagreements.

| Source | Matched champions | Slots examined | Reference missing | Candidate missing | Ambiguous slot | Variant only | No candidate numbers | Exact | Length differs | Values differ |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Data Engine active | 142 | 568 | 10 | 116 | 10 | 2 | 0 | 396 | 5 | 29 |
| Data Engine legacy | 142 | 568 | 10 | 128 | 9 | 3 | 0 | 397 | 4 | 17 |
| Forge 7.2c historical; different patch | 140 | 560 | 11 | 0 | 3 | 0 | 0 | 411 | 51 | 84 |

Stats has 2,000 finite cooldown scalars, zero fractional. Of 29 active same-length discrepancies, 21 exactly equal the per-rank floor of the active candidate (11 of 17 legacy discrepancies). This is a pattern, not proof of a truncation flaw. Stats `scripts/lib/tencent.ts` lines 395–417 and 450–464 reads variable pairs and rounds to two decimals; the parser itself does not deliberately truncate to integers. Raw contemporaneous Tencent responses and VN UI measurements would be needed to attribute cause.

Examples (Stats vs active): Wukong Q 8/7/7/6 vs 8/7.5/7/6.5; Jax Q 7/7/6/6 vs 7.5/7/6.5/6; Gwen Q 6/5/4/3 vs 6.5/5.5/4.5/3.5. The 84 different historical Forge arrays are not necessarily errors: cross-patch comparison only.

## Forge gameplay and patch architecture

Normalized set: 141 champions, 710 abilities including forms, 580 high / 126 medium / 4 low parser confidence, 511 parser-warning entries, 0 gap entries in this particular normalized array. All 141 source labels point to WildRiftFire; not native data. The separate bootstrap dataset reports 138 extracted / 3 partial, 31 patch deltas, 0 validator errors yet 5 warnings. These are different report scopes. The validator explicitly flags conflicting Cho'Gath ratio, possible stale Leona/Rumble growth and Kog'Maw range, and Amumu cost gap. Do not confuse a schema pass with accurate game values.

`packages/game-data/src/apply-patch.ts` handles seven mapped base-stat names and structured cooldown arrays; unmapped deltas remain in history. It may select a partial name match and sets cooldown source to the patch, but does not compare the previous value before assignment. Patch conversion should preserve unresolved mappings and detect ambiguity rather than silently claim parity. This is a research assessment; no fork modifications. The two upstream patch tests cover a mapped cooldown and skipped prose, not full source validation.

## Stats ranked history

79 dated snapshot files from 2026-10-04 through 2026-12-21 were counted in the current fork tree. Three actual JSON samples read and evaluated; no claim all 79 were validated.

| Date | Rank/lane rows | Unique hero IDs | Legendary rows |
|---|---:|---:|---:|
| 2026-10-04 | 717 | 142 | 0 |
| 2026-11-12 | 907 | 141 | 186 |
| 2026-12-21 | 913 | 143 | 185 |

README's claim that Legendary is empty is stale relative to the later samples. There is no verified global/VN parity; CN rank-history reference only. Updater and derive functions handle dated snapshots, sorted comparisons and history/movers; base/ability data may carry forward when individual fetches fail.

## Other forks

- PyRiotDL configuration explicitly includes an Android Wild Rift game entry and regions NA/EU/AP/BR/LATAM/KR; its source does not list a VN-specific entry. Its RMAN decoder validates RMAN magic; the repository's configured support does not establish compatibility with observed VFS/IFS container indexes. No endpoint request or runtime download attempted.
- WildRiftAssetRebuilder: historical C# experimental implementation only; no fixtures or test project in its small tree, known failing samples stated by author. No current client compatibility established.
- WildRift Merged Champion Data: `src/types/merged.ts` distinguishes Wild Rift hero ID and PC champion key and flags `is_wr`; output has names, roles, lanes and ratings, not a native numeric kit. Useful for identity lookup, not a substitute for gameplay source. The separate PC-only mapping path must not imply all entries playable in WR.

## Reproduce

`node core/tools/fork_ability_audit.mjs --repos <directory-containing-the-three-fork-checkouts>` reads local sibling forks with their repository names, samples first/middle/last ranked snapshot. Alternative: supply a JSON object containing input keys. No network and no modification of source datasets. The audit function was executed on the retrieved actual source JSON in JavaScript; local Node syntax check succeeded and all 3 synthetic tests (including the sibling-folder CLI) passed. Upstream project tests were inspected, not executed. No device session this round.

Input keys and immutable blob SHAs:
| Key | Repository/path | Blob |
|---|---|---|
| statsAbilities | wildrift-stats/data/abilities.json | `18c4590900f17d12c5f1b98fde56227d93aaba60` |
| statsRoster | wildrift-stats/data/champions.json | `0245795df0609c2987cac5d4c6cb36ff50aba80b` |
| forge | wild-rift-forge/data/normalized/champions.json | `5cec12d1b277ef0c73b6d3921d4607f709f7faf3` |
| forgePatch | wild-rift-forge/data/patches/7.2c.json | `94e6082fd0694c4a77104de05bd8a5625549bbe9` |
| forgeBaseline | wild-rift-forge/data/raw/champions/7.2c/champion-baseline.json | `2bea76610093626da1a459285cc164920873ffeb` |
| forgeValidation | wild-rift-forge/data/reports/champion-data-validation.json | `98e5036d7d200f17113a966554190dc459ffbad1` |
| active | wildrift-data-engine/app/public/data/champions.json | `9d473cb7b4e7b5f3eaaceb383e2b5d7d226b8850` |
| activeItems | wildrift-data-engine/app/public/data/items.json | `5b1400bae1866e0e0e5b9b74cad34d0208c458ce` |
| activeRunes | wildrift-data-engine/app/public/data/runes.json | `0bfc3abd89a9c0c853de488f6ac5d74817b1f8fc` |
| activeOverrides | wildrift-data-engine/app/public/data/overrides.json | `48e812e63be5a46bb874b86a367bd5966f0a7943` |
| legacy | wildrift-data-engine/legacy/pipeline/generated/champions_full.json | `9b4c7909a3e8b03cd99fe19a795fee261d4bcc29` |
| legacyItems | wildrift-data-engine/legacy/pipeline/generated/items_full.json | `0a5e626167f6e50d822c53cd494d92227e605f54` |
| legacyRunes | wildrift-data-engine/legacy/pipeline/generated/runes_full.json | `3b78182f1cb8296b3681fbd469401fb1ae4b84c4` |
| matchups | wildrift-data-engine/app/public/data/matchups_wr.json | `bad8c14531f120fa6b14415c5b94a7bf9660c86c` |
| snapshots | wildrift-stats/data/snapshots/2026-10-04.json | `4d7e6ba843c42382a4e648bd48ed887f78944941` |
| snapshots | wildrift-stats/data/snapshots/2026-11-12.json | `a866998d8658d07ba76557fe572a0e61eae3f131` |
| snapshots | wildrift-stats/data/snapshots/2026-12-21.json | `3cc7483d02f2b584d475e5325f1a34c0aba553d5` |

Tree read heads: Stats `f16afa9b03f37afa9420008b7b507eef3a4e4667`, Data Engine `f8d61c2d9e06ea46fd1fa4cac5212716d21638d4`, Forge `c42ff10d4b64bb402735e58ed5eaebd8d59c5327`. These identify the source trees as returned by the GitHub tree endpoint. The previous native-client research checkpoint remains unchanged. No copy of raw datasets or existing proprietary assets committed.

Next research: compare individual patch/region-labeled observations against the existing Suite research claims and actual VN client UI; preserve exact decimals and distinguish modeled effects from mere tooltip facts. This does not resolve the VFS/FBAU extraction question.

## Round 3

[Lineage and opportunity audit](WILD_RIFT_FORK_LINEAGE_AUDIT.md) traces the original pinned Wildrift Stats blobs, compares selected patch facts against R2, and counts candidate missing formula slots.
