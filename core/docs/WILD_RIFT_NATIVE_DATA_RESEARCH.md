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
