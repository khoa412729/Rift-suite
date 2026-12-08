# Targeted remediation 09 — Twitch event provenance and independent testing

> Historical evidence is preserved in Rift Suite. Original run IDs and source commits retain their provenance. See the [legacy evidence index](https://github.com/khoa412729/Rift-suite/blob/main/migration/LEGACY_EVIDENCE_INDEX.md) for artifact lookup and [Suite Actions](https://github.com/khoa412729/Rift-suite/actions) for current CI.
Baseline: Round 08 handoff `6ada55ed3de008a71ceac082ddb451326eaf4edf`, [CI 46449145562](https://github.com/khoa412729/Rift-suite/tree/archive/migration-evidence-20261208T025044Z/laboratory/workflow-runs/46449145562) SUCCESS.

## Resolved scoped gap
TD-15: Twitch W-pool now records the actual cast application, three pool tick dispatches, and poison applications linked to their originating pool tick or real auto. Deadly Venom ticks reference the current recorded application; expiry closes the effect and a later application starts a new lifecycle. Trace-only handles are not serialized in champion model state. Causality version 10. No change to modeled damage, durations or stack rules; this is not client calibration or exhaustive individual-stack provenance.

Local build PASS. Four targeted modeled scenarios (script, mixed auto, mixed manual, repeat cast after expiration), 30 applications, 15 pool ticks, 45 poison ticks; trace-on/off parity and exact full-result parity 4/4 against Round 08 with trace disabled. Completion 65/65 and finalization 108/108 local (file-origin blocked by local browser policy; offline fallback). Mandatory 288-build integration stress still PASS, 3312 assertions, 3117 result rows, 11701 recorded causal reference checks. Runtime SHA-256 `798d99ec15340d8427ea41fc7e62cb7612b5f33d1edb8e19f0e900e591c498a6`. Five code/test blobs match locally tested bytes. Fresh full CI pending. Tracked standalone remains the verified Round 08 candidate until new CI evidence.

## Testing ownership
Automate model math, inventory/stat conservation, event lineage, cross-build isolation, regression, UI, offline desktop browsers, package integrity and source review. No user code or manual hundreds-of-build testing required. TD-10, TD-14, TD-15 (remaining producers), TD-25 and nonblocking technical debts remain engineering responsibility. Do not ask user to validate technical checks that can be automated. Browser automation can narrow EXT-NATIVE but does not establish physical Safari/iOS/Android behavior.

External evidence requiring a real game or device (user or another actual tester):
1. Rune conflict: open Wild Rift rune editor, identify patch/region, show Nimbus Cloak tree and row, select and save a valid page. Capture editor and saved page; no account identifiers needed. If patch differs from 7.3g, label it and do not overwrite pinned topology.
2. Client measurements: practice mode with Master Yi, record patch/region, champion level, build, runes, target actual HP/armor/MR and individual basic-attack damage. Three repeat observations under the same conditions, screenshots/video, no guesswork. Match model to observable configuration; do not claim full calibration from one fixture.
3. Real device: download accepted standalone, open locally in Safari/iOS or Android browser where available, navigate Build/Combat/Knowledge/Diagnostics, run A/B, export and reopen/reload, report device OS/browser version and failures. No need to test every platform personally; independent testers can supply evidence.
4. Assets: engineering researches permission and license; actual compatible redistribution rights or written approval required. No user manual testing needed; do not assume asset availability implies permission.

No status cap, Core, pin, coverage or blocker disposition change. Strict release remains BLOCKED. No merge, release or v1.2 transition.
