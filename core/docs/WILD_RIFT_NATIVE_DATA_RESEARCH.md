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
