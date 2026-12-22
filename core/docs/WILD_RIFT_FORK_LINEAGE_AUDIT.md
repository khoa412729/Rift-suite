# Fork lineage and opportunity audit — 2026-12-23 ICT

Continuation of [deep fork audit](WILD_RIFT_FORK_DEEP_AUDIT.md). Owner-authorized internal R2 comparison of existing pinned files; aggregate counts and public-source examples only, no raw R2 or third-party datasets copied to this output. No changes to Suite main, product status or inherited pins.

## Evidence identity: same upstream, different blobs

R2 Data Pack names Wildrift Stats (Tim Lindeijer / Tencent CN mirror) as its base and ability source. GitHub blob retrieval from the owner's fork succeeded for both historical IDs cited by R2:
- Base: b35a1a6b0fabb8a854d8abf53a816a0c8d4812d5
- Abilities: 431df63f591811d4f74b9bd947146a1c8ea5d3e0

The current fork snapshot observed in Round 2 has 7eb688e7e3f285729353673d024ead4a1da3d14c and 18c4590900f17d12c5f1b98fde56227d93aaba60 respectively. Both old and current contain 144 base and ability hero IDs. This is lineage, not independent confirmation.

Old mirror versus current mirror, exact serialized comparisons (each base field counts once, including a growth pair; null/null separated):

| Field | Equal populated | Different | Both null | Missing |
|---|---:|---:|---:|---:|
| hp | 144 | 0 | 0 | 0 |
| ad | 144 | 0 | 0 | 0 |
| armor | 142 | 2 | 0 | 0 |
| mr | 142 | 2 | 0 | 0 |
| mana | 120 | 0 | 24 | 0 |
| hpRegen | 144 | 0 | 0 | 0 |
| manaRegen | 120 | 0 | 24 | 0 |
| ms | 144 | 0 | 0 | 0 |

Only four base rows/fields changed: Yasuo armor growth; Graves base/growth armor; Akshan and Kassadin base MR. One cooldown array changed (Shen R), zero cost records changed; 564 cooldowns match, 155 null/null; 487 costs match, 233 null/null. Null is not zero.

R2 pack comparisons: all four changed base fields already match the new mirror, not the claimed historical source blob. One cooldown array matches new only; 5 cooldown and 5 cost records match neither mirror, and one AD field matches neither. This does not establish when or how the values entered the pack; retain existing provenance until reconciled. R2 is not replaced by the fork.

## Explicit patch claim test

Selected publisher-reported target patch 7.3g changes from Core patch claims; exact value matches against four comparable standard-balance changes (mode-specific AAA ARAM excluded). After means matching the published after-value, not a verified client measurement.

| Core claim | R2 | Historical mirror | Current mirror | Data Engine active |
|---|---|---|---|---|
| 7.3g-irelia-ad | after | before | before | before |
| 7.3g-irelia-q-cd | after | before | before | after |
| 7.3g-smolder-w-cd | after | before | before | after |
| 7.3g-smolder-e-cd | after | before | before | after |

Even Data Engine's 7.3h override label does not imply all individual facts are current.

## Formula candidate opportunity, not completed modeling

Data Pack has 144 ability/stat champion names. Knowledge has 143; Rek'Sai appears in Data Pack but not Champion Knowledge. This is a coverage gap in existing artifacts, not a claim about currently playable champions.

Knowledge has 572 active Q/W/E/R slots across 143 champions, 59 with scaling components (published count 62 includes passive slots). 513 lack scaling components. Join normalized exact champion name to CN roster ID, then require one engine row and unique primary terminal slot ID. Do not merge multiple forms, suffix variants or infer missing slots. Candidate requires a finite nonempty numeric base array and declared damage type.

- 437 unique numeric candidates in active Data Engine, 51 within existing R2 active formula slots, 386 absent from existing R2 formula components.
- 375 of the 386 have a scaling or scalingByRank key; 16 have all-zero base arrays (possibly purely scaling or placeholders).
- Source labels for 386 candidates: global-7.3g-capture+wr-meta: 2; wr-meta-7.3g: 17; cn-7.3-tooltip: 309; global-7.3-ingame: 39; global-7.3g-screenshot: 17; unknown: 2. Source labels are not independently validated measurements.
- 59/572 = 10.3% currently have active components. If all 386 candidates were eventually verified and modeled, potential coverage of at least one component is 445/572 = 77.8%. This is conditional opportunity, not a performance, completeness, or accuracy claim. Multi-hit, periodic, conditional, transformed, shield, attack-replacement and rank-specific behavior need semantic validation. R2 can represent alternative branches separately while Engine aggregates a cast. No conversion made.

## Item comparison

R2 Data Pack 175 item rows, active Data Engine 125. Exact normalized unique item name join: 111 pairs, 64 pack-only, 14 engine-only. 104 prices equal, 7 differ. These do not demonstrate in-game removal/addition. Compare direct same-unit flat stat fields, plus haste vs abilityHaste; missing fields are not zero.

| Field | Equal | Different | Missing |
|---|---:|---:|---:|
| hp | 50 | 3 | 58 |
| mana | 10 | 1 | 100 |
| ad | 39 | 0 | 72 |
| ap | 32 | 2 | 77 |
| armor | 19 | 0 | 92 |
| mr | 15 | 2 | 94 |
| haste | 52 | 4 | 55 |
| flatArmorPen | 6 | 0 | 105 |
| flatMagicPen | 2 | 0 | 109 |

## Reproduction and scope

Run node core/tools/fork_lineage_audit.mjs --repos <parent-folder> with local clones named Rift-suite, wildrift-stats and wildrift-data-engine. It reads local R2 and fork files, resolves historical source blobs in the Stats Git object history by the SHA recorded by R2. No fetch, modification, or raw dataset output. Pre-assembled input JSON also supported. Actual retrieved GitHub inputs were evaluated by the audit function in JavaScript. Local Node syntax check and 3/3 synthetic tests passed, including local Git blob resolution. No device or upstream runtime tests were performed.

Audited blobs:
- R2 pack: daeb85e3e815c2e2d6a00bb7e3261c692064c8ee
- R2 knowledge: d598bc6e42be09d8cea9180dc71e65e4395b72d9
- Core reported changes: 77409c6ccd39512677693ae8b787a9060010c242
- Stats roster: 0245795df0609c2987cac5d4c6cb36ff50aba80b
- Engine champions: 9d473cb7b4e7b5f3eaaceb383e2b5d7d226b8850
- Engine items: 5b1400bae1866e0e0e5b9b74cad34d0208c458ce
- Plus the historical/current Stats blobs above. Current fork inputs are the exact snapshots already fetched and identified in Round 2, not claims of live server data.

Native client question remains separate: no new VFS/IFS sample or validated native numerical record this round. The 386 reference opportunities are not permission to reproduce proprietary data or replace canonical facts.

## Concurrent native research checkpoint

While this audit ran, branch head advanced to 21665bb13184ac30e9b2af21e68231bfccb7cc5d, documenting separately executed POCO census and reconciliation with draft PR #6. The native audit now records existing PR observations of 2,057/2,057 APK VFS references matched, 2,646 VFS files, 21,741 supplemental .bytes bundles, and zero validated gameplay records. Those are peer-authored device observations, not independently repeated in this fork audit. Both native changes are preserved; see [native research](WILD_RIFT_NATIVE_DATA_RESEARCH.md) for the scope distinction.
