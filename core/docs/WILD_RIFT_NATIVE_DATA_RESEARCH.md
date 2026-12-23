# Wild Rift native client data research — 2026-12-22 (ICT)

Status: READ-ONLY RESEARCH; observed package contents, not canonical gameplay evidence. Research branch based on Suite main 44d3284859f1ae93213c066e2fa377e14e2dda87. Existing product freeze, QA branches, R2 pins, source registry and release status unchanged.

## Objective

Evaluate whether Wild Rift gameplay values can be obtained from the installed Android client for future Rift Suite research. Separate readable archive bytes, recognized formats, data-schema identifiers, localization templates and validated gameplay values.

## Tested tool

`core/tools/native_client_inventory.mjs` was executed directly with the three locally installed APKs on POCO (Android 16). It only reads supplied APKs, checks ZIP entry length and CRC32, counts format signatures and inventories manifest references. It does not export raw proprietary assets, modify the game, access network endpoints, decrypt protected assets or load game code.

Run from the repository root with Node.js:

```sh
node core/tools/native_client_inventory.mjs /path/to/base.apk /path/to/split_config.arm64_v8a.apk /path/to/split_pad1.apk
```

Exact client observed: Wild Rift VN, 7.3.0.2813. On-device invocation completed exit 0, observed runtime 3.92s (process-side only).

| Archive | Entries | CRC passed | Uncompressed bytes |
|---|---:|---:|---:|
| base.apk | 1554 | 1554 | 107462856 |
| split_config.arm64_v8a.apk | 56 | 56 | 251576377 |
| split_pad1.apk | 1482 | 1482 | 534068890 |
| Total | 3092 | 3092 | 893108123 |

All 3,092 packaged entries were readable and verified; archive completeness is not installed-data completeness. 1,431 FBAU signatures and 22 Lua bytecode signatures were observed across the full three-archive scope. Prior subset scan of 1,468 relevant files observed 1,429 FBAU signatures; different scan scope explains the difference.

## Manifest reconciliation

- PADSet: 1,478 entries in two groups; group 1 present 1,476/1,476; group 2 present 0/2, both missing references are audio-class files.
- filelist: 1,475 unique references; 1,470 matched exact archive paths; 5 not matched (3 resource references and the 2 audio references).
- LVDATA: 1,455 unique VFS references; LCData: 1,190; overlap: 588; union: 2,057.
- Only one VFS reference matches a packaged VFS file. The remaining 2,056 are **unlocated**; this neither proves they are present on the physical device nor that all have been downloaded.
- Lua reference count: 22.

## Structural evidence

The packaged VFS sample has 1,000,412 bytes. Interpreted as unsigned 32-bit little-endian fields, offsets 4, 8 and 12 equal 148, 164 and 1,000,412 respectively. Offset 12 equals real file length on this one sample. Mean byte entropy observed 7.9998 bits/byte, including the candidate payload starting at 164. This suggests little redundancy; compression and encryption cannot be distinguished by entropy alone. Do not assume semantics at 4 or 8, or generalize the candidate size field without additional samples.

The IFS-named sample was 614,843 bytes with entropy 7.7861. Not a verified parser or decoded payload.

Readable localization fragments in a 2.4 MB FBAU bundle include gameplay terminology and numbered substitution placeholders. This supports (not proves) a text-template/parameter model. Hero, item, spell and skill data identifiers were seen in client metadata. No validated numerical gameplay record has been recovered. Identifiers may belong to UI, schema or implementation rather than a standalone data table.

Public research context (discussion, not a validated decoder):
- https://github.com/Razmoth/CNStudio/issues/11
- https://reshax.com/topic/694-unity-wild-rift-bytes-fbau-header/
- https://reshax.com/topic/7017-league-of-legends-wild-rift/

## Storage discovery and live limits

Target-specific shared-storage locations and a bounded VFS/IFS filename scan did not reveal other readable VFS/IFS files. The public OBB directory was empty. Android app-private storage was not readable through the current app identity. Existing Debian guest responded to its normal probe, but its authorized ADB server reported no paired device connected; the existing connection service reported inactive. No new pairing, OS settings change, access-control bypass, root, app modification or game process interaction was attempted.

## Handoff

1. Continue read-only investigation through existing authorized storage access; if the owner enables/reconnects the existing ADB route, check the external game directories without changing permissions.
2. Re-run the inventory with additional accessible package/archives and compare reference coverage.
3. If readable candidate tables are available, determine their schema and independently verify a small typed gameplay record (entity identity, patch, region, mode, value/unit, provenance). Do not treat text placeholder substitution as a recovered numeric value.
4. Public sources may help verify fields, but do not substitute League PC data or call regional differences client-native facts.

This checkpoint does not change canonical data, runtime activation, simulation, scoring, release eligibility or the existing Core backlog. Repository contains aggregate measurements and original research code only; no raw game files or account/host identifiers.

## 2026-12-23 follow-up

Six reference forks reviewed and their available structured data/indexes compared. See [fork reference audit](WILD_RIFT_FORK_REFERENCE_AUDIT.md) and `core/tools/fork_reference_audit.mjs`. This supplements native-client investigation without replacing the verified device baseline or authorizing product work.

## 2026-12-23 live continuation — plaintext census and cross-branch reconciliation

POCO was online, native Node available, and installed package versionCode 7281364 matched the prior research device baseline. The same three installed APKs were read directly with the updated inventory tool. Both runs finished with 3,092/3,092 CRC passes, identical aggregate byte and manifest counts and zero archive errors. Ordinary runtime shell did not expose ADB in PATH; OBB was empty and the app-specific shared media/data paths were not visible through that runtime. This is a scoped live observation, not a conclusion that the resources are absent from the phone. No security settings were changed.

New observations (archive entries only; signatures are based on the first bytes, not full parsers):

| Metric | base | arm64 split | PAD split | total |
|---|---:|---:|---:|---:|
| FBAU | 0 | 0 | 1,431 | 1,431 |
| PNG | 355 | 0 | 0 | 355 |
| ELF | 0 | 46 | 0 | 46 |
| Lua signature | 0 | 0 | 22 | 22 |
| Other/unclassified | 1,199 | 10 | 29 | 1,238 |
| Parsed JSON | 7 | 0 | 2 | 9 |
| JSON parse attempts failed | 4 | 0 | 0 | 4 |
| Failed attempts with .json suffix | 2 | 0 | 0 | 2 |
| JSON objects traversed | 77 | 0 | 3 | 80 |
| Numeric gameplay-field + identity candidates | 0 | 0 | 0 | 0 |

No UnityFS, UnityRaw, UnityWeb, ZIP, gzip or SQLite leading signatures in this census. All 22 Lua-signature entries have header version/format pair 0x53/0x01; the [upstream Lua 5.3 format field](https://www.lua.org/source/5.3/lundump.h.html) is 0, so this does not establish standard-loader compatibility. The candidate scan finds named numeric fields (including nonempty numeric arrays) co-located with an identity field in plain JSON objects only; it cannot rule out other schemas or non-JSON formats. Four failed parse attempts are not necessarily JSON; two had a .json suffix. No contents or numeric values from game assets exported.

Tool: `core/tools/native_client_inventory.mjs`; code commit `bc8fd4a9a34198bda0fe3fc6a070a48adfe70f87`. Local syntax check succeeded. One synthetic ZIP fixture containing a JSON object with numeric HP and fractional cooldown, nested nonnumeric/empty/mixed arrays, a malformed JSON entry, a synthetic Lua 0x53/0x01 header and an opaque FBAU header passed 11 assertions (CRC, error count, parsed/failed counts, traversed objects, candidate fields and header recognition). No game assets or raw binary data stored. Two real on-device runs succeeded; the last included the Lua format byte and JSON extension-failure counts.

### Reconcile separate native research branch

Do not treat the prior unlocated-VFS count as current project-wide status. Independently discovered [draft PR #6](https://github.com/khoa412729/Rift-suite/pull/6), head `5b09a0570b14e04afde5c93a593b2230f6564854`, with [device evidence](https://github.com/khoa412729/Rift-suite/blob/5b09a0570b14e04afde5c93a593b2230f6564854/core/research/native-data/README.md). The PR records successful authorized device observations: all 2,057/2,057 APK VFS references reconciled, 2,058/2,058 external index references, 2,646 VFS files across three storage groups, 21,741 supplemental .bytes bundles, resource version 7.3.103.224, and VFS header relationships across all 2,646 files. The PR's exact-head Suite core QA workflow concluded SUCCESS (GitHub readback on this turn). These are existing PR observations, not a claim that this turn independently repeated private storage reads. It records zero validated gameplay records. No merge, runtime activation, raw proprietary file export or canonical data changes in this turn.

Current unresolved question: a readable, authorized source of validated numerical gameplay values, with patch/region provenance and independent public or in-game verification. Do not infer numerical data from file names or code symbols. The APK-only plaintext census and the PR's supplemental storage/header census answer different scope questions; use both records when resuming.


### 2026-12-23 current-session correction — Embedded Shell confirmed

The previous live probe used the native app shell (UID 10333) rather than the existing Embedded Shell entrypoint. The latter is available via the already installed POCO runtime and reported UID 2000. No permission or debugging settings changed. Direct live directory census: Res/LData 1 VFS, DynamicDownload/Res/LData 1,189 VFS, DynamicDownload/Res/LVisi 1,456 VFS, DynamicDownload/Res/AB 21,741 .bytes. This independently establishes access through the existing Embedded Shell to the same Android external-storage resource directories.

Re-executed the PR #6 inspect.cjs implementation (only the output was narrowed to aggregate observations; no file modification) via POCO Node v24.23.0. Exit 0, process runtime 5.60s. Package 7.3.0.2813 / 7281364, APK resource 7.3.0.0 and external resource 7.3.103.224. APK VFS index 2,057/2,057 matched; downloaded index 2,058/2,058 matched; one added LV ID, none removed. All 25/25 sampled VFS headers matched prior size/offset relationships. This directly reproduces the earlier PR's coverage and sampled header result; its all-file header census was not rerun. No Debian ADB reconnection was needed, and its current state was not assessed. Gameplay records remain empty/unverified. No change to original game files, raw asset export, main, or deployment.


## 2026-12-23 — resource identifier census on POCO

Live package version `7.3.0.2813` / versionCode 7281364; downloaded resource version `7.3.103.224`. Existing Embedded Shell was available. All observations below come from installed, readable files on POCO; the reference roster (144 entries, Stats abilities.json blob `18c4590900f17d12c5f1b98fde56227d93aaba60`) was used solely for matching names. These are resource-name candidates, not validated gameplay records or a guarantee that all champions are playable in the current game mode.

| Live scan scope | Files completed | Bytes read or selected | Observations |
|---|---:|---:|---|
| PAD1 packaged entries, archive CRC and FBAU strings | 1,482/1,482 | see initial CRC baseline | 1,431 FBAU; 43 reference champions, 63 distinct matched _skill tokens in 9 files; exact Senna sample reproduced |
| Supplemental AB, files <= 262,144 bytes, full strings scan | 10,348/10,348 | 595,242,070 | 136 actor labels, 128 _skill labels, 141 union; 24.77s |
| Remaining supplemental AB, first 65,536 bytes | 11,393/11,393 | 746,651,648 | 128 actor labels, 141 _skill labels; combined earlier scope 143 reference champions; 24.64s |
| **All supplemental AB, first min(file size, 65,536) bytes, both _skill and _spell** | **21,741/21,741** | **1,075,261,721** | **144/144 reference champions with skill/spell token candidates**, 140 with exact actor label, 1,927 distinct per-champion matched tokens, 2,025 champion/file pairs; 42.66s |
| Three external VFS stores, complete strings scan (minimum printable length 8) | 2,646/2,646 | 316,108,628 | No matched actor or skill names or selected gameplay keywords; 7.807s. No encryption inference. |
| Other external Res/DynamicDownload/Res files, excluding AB, LData, LVisi, Audio, fixed literal search | 164/164 | 261,811,269 total file bytes, grep may stop at first hit | Three files with schema-like keywords, seven with parameter-like keywords, zero search errors |

The full-medium AB exploratory pass was stopped after 1,252 completed files because grep prefilter throughput was low; its partial counts are excluded from the complete header census. The broad full-strings scan of the 164 other external resource files timed out for its first batch of 152 and completed the remaining 12; a subsequent fixed-literal search completed across all 164, covering the named searches only. The 21,741 supplemental bundles total 21,116,805,702 file bytes. This is NOT a complete byte-level scan of that 19.67 GiB corpus.

Recognition improved by matching `actors/h_<name>`, `<name>_skill...`, and `<name>_spell...`; aliases observed as `jarvan` (Jarvan IV), `mundo` (Dr. Mundo), among others. Examples of the additional spell convention from the live all-header census:

- Sylas: 6 matching files, 9 candidate tokens; `sylas_spella03_chain01_ps`.
- Rell: 9 matching files, 17 candidate tokens; `rell_spell01_fire01_003`.
- Yunara: 6 matching files, 8 candidate tokens; `yunara_spella04_fire01_df005`.

These strings describe resource identifiers and may contain truncated/spurious suffixes in binary strings; they do not establish ability identifiers, number of distinct gameplay abilities or numeric field values. Matches must not become canonical Core facts automatically.

### Schema/parameter triage

Three fixed-literal hits outside AB/VFS:

- `Res/059caf18c820a78f87205e66126904e9.bytes`, 9,380,397 bytes, FBAU header; matched `HeroAttrCounter`.
- `Res/39059887ca8ab4ff39690c22cc19eca8.bytes`, 1,522,833 bytes, other leading signature; matched numerous UI/service-like identifiers such as `UIRankHeroDataPanel` and `HeroSkinSelectorItemData`.
- `Res/c18ff7b44dea760b48262195f479caa8.bytes`, 2,439,967 bytes, FBAU header; matched `HeroData`-like string.

Two AB cooldown-hit samples had readable identifiers `coolDown_011` and `CoolDown`. The external filelist.json parsed as an object with filelist and predownload keys. No typed gameplay record or value recovered. These are candidate locations only, and the UI/service names illustrate why raw string matches need semantic verification.

### Reproduction

`core/tools/native_resource_string_census.cjs` is the read-only 64 KiB prefix census, saved at commit `193479ecf89cc23cf2e1a1ca795c7c0efe0e4d62`. Pass a JSON array of reference champion slugs via environment variable RIFT_ROSTER_JSON; optional positional arguments select maximum and minimum file sizes in bytes. For example, with RIFT_ROSTER_JSON set using a locally available reference roster, run `node core/tools/native_resource_string_census.cjs` in the enrolled POCO Node runtime. The saved parameterized variant was smoke-tested live on 6,112 files <=32 KiB, 73,074,005 selected bytes, zero failed files, 7.305s. No raw asset export, file modification, access-control change, product integration, or main branch merge.

## Local autonomous resource census — 2026-12-23

Deployed `core/tools/native_resource_local_scan.cjs` as `scan.cjs` and `core/tools/roster.json` to the enrolled POCO native Node home under `rift-local-scan/`. The reference roster is the factual page-name list of 144 entries from the existing wildrift-stats fork's abilities.json (blob 18c4590900f17d12c5f1b98fde56227d93aaba60). No game assets exported. Uses the existing Embedded Shell (UID 2000); no new app, service, data-access changes, or game file writes.

- Local smoke: 600 smallest AB files, 479,971 total file bytes, 10 fixed-literal matches, all 10 extracted, zero errors, 1 matched champion (Twitch; `twitch_skilla01_fire_df002`), process exit 0.
- Detached launch: PID 2071, `--scope all` targets DynamicDownload/Res, 38,738 files / 24,514,195,696 total bytes. Independently checked from a separate terminal after the launching terminal exited: still running, at 5,040 searched files / 101 candidates / zero errors, 2026-12-23 13:42:05 ICT. This is a live checkpoint, not a completed census.
- Phase 1 uses fixed literal prefilter (selected case variants, not exhaustive case-insensitive or decoded search); phase 2 extracts candidate identifier strings and keyword occurrence presence. The full selected file sizes are counted, not actual bytes read by grep.
- State persists in results/records.ndjson, results/status.json (atomic snapshot), and results/summary.json (candidate summary upon extraction). Entries keyed by path, size and mtime; rerunning skips completed records and retries errors. No continuous ChatGPT connection required for the observed detached process; Android may still stop the runtime. Resume with the same scope/output.
- Commands from the POCO Node home: `cd rift-local-scan`; `node scan.cjs status`; `node scan.cjs run --scope all` (foreground resume); detached launch by spawning the same Node executable with arguments `scan.cjs run --scope all`, detached=true, stdio redirected to scan.log, then unref. Only as a local research utility; do not treat identifiers as verified gameplay records or numbers.
- The `--scope all` path is the observed supplemental resource tree, not a claim to scan private application storage, packaged archives elsewhere, memory, or remote content.



## 2026-12-23 — completed supplemental census and structured Apollo index

Read the existing POCO local summary and journal after the completed detached scan. At 13:49 ICT, 38,738/38,738 supplemental resource files (24,514,195,696 selected file bytes), 7,107/7,107 prefilter candidates extracted, zero reported scan errors, 144/144 reference champions with 5,697 distinct per-champion skill/spell identifier candidates. The phase is complete. Exactly 39 distinct files had the selected gameplay-like keywords; all were in AB. Full-file sizes are not the actual byte count read by grep. Identifiers are not abilities or canonical gameplay facts.

Read-only semantic triage: the five high-priority AB files were FBAU and contain CAB-like markers but none had a recognized standard UnityFS header. `HeroData`, `UIHeroAttrItem`, and `ShareItemData : ListView` occurrences are associated with apparent UI components; another item-data literal appears in a loop, and the SkillData/ManaCost file shows identifiers, not a numeric record. All 39 candidate-file term contexts were inspected. No typed numeric gameplay record recovered. A separate inventory of 125 top-level Res files (246,085,742 total file bytes) found 32 literal-keyword candidates; some localization-like bundles have fragmented recognizable titles and substitution templates, not reliable numeric fields. StreamCfg (38,601,488 bytes) had none of the tested gameplay terms or UnityFS/FBAU/SQLite signatures. None of the 22 accessible FETest .res files matched the selected gameplay terms in printable strings. One target outside the regular app identity was denied; no attempt to read it through alternative identity or modify access controls.

Standard-signature and numerical probes on eight FBAU candidates (five AB and three Res localization-like files) found no UnityFS, LZ4 frame, Zstandard frame, ZIP or SQLite signatures. A gzip-like magic in one file failed standard raw-DEFLATE validation (Z_DATA_ERROR). Binary float32 probes (both endian orders; three known values required within 256 bytes) for Master Yi and Yone's public 7.3 AS fields found zero clusters; this is a narrow negative control, not proof those fields are absent. See [Riot patch 7.3](https://wildrift.leagueoflegends.com/en-sg/news/game-updates/wild-rift-patch-notes-7-3/) and [Unity archive reference](https://docs.unity.cn/6000.6/Documentation/Manual/assetbundles-file-format.html). No protected format bypass, game modification or raw asset export.

**New verified structured extraction: `Res/apollo_reslist.flist`.** File length 442,512 bytes = 12-byte header + 1,475 x 300-byte records. Little-endian u32 at offset 0 gives 1,475. Each record contains a null-terminated path at offset 0 (256-byte region), an ASCII 32-hex digest at offset 256 (36-byte region), a u32 at offset 292 (observed 4) and a u32 at offset 296 (observed 0). Semantics of the latter fields are unknown. All 1,475 paths unique and all 1,475 digest shapes valid. Extensions: 1,444 .bytes; 26 .res; 2 extensionless; one each .bnk, .vfs, .mp4. All 144 index-listed files directly present under the observed Res root matched their MD5; 1,331 are not individually present in that root, not missing from the installation as a whole. Zero hash mismatches or verification errors. Index SHA-256: 6bb3f49f7d9078ae2f75b8dfc20cad9413b51a5292f65fd8014413588d39fb8d.

Reusable code: `core/tools/native_apollo_index.cjs`. Synthetic fixture: 7 assertions PASS on local Node and POCO. Exact script installed solely as research utility in the existing local scanner workspace; its live parse + MD5 audit completed exit 0, 3.58s. Run with a local index file, or `node native_apollo_index.cjs <index-path> --poco --verify-root <Res-root>` on enrolled POCO. Optional `--entries` emits resource index metadata, not assets; default output is aggregate. The code and record preserve the original data and do not change product state, main, canonical snapshots, or device permissions.

Next evidence question: a readable typed numeric gameplay source still has not been identified. Distinguish resource integrity/index parsing from numeric stat decoding and compare any future candidate against patch/region/mode-specific official data or directly observed client tooltip.
