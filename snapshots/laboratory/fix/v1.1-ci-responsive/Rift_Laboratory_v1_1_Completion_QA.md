# Rift Laboratory v1.1 — Completion Pass / QA

**Status: Working Preview — acceptance PARTIAL.** Continue v1.1 from this checkpoint. Do not advance to v1.2. The user requested closure of outstanding partial work, not a new minor release. Foundation 10.4.7.1 and canonical Rift Core R2 remain the parity reference. Ranked 7.3g unchanged. Strategist untouched. No new verified game-mechanism coverage claimed.

## Changes and decisions

- Completed-order `snapshot6`, inventory and component purchase snapshots now share `resolveInventoryStats`. This avoids duplicated adaptive-item, mana conversion and Pyke logic. Purchase accounting, historical valuation policy and budget-specific assumptions remain distinct. Final combat state uses its existing conditional stat closure. No scheduler rewrite. Historical source still contains global/compatibility wrappers and independent legacy valuation helpers.
- `mechanism1044` supports optional manual AA requests (1–300 unique times, 0.05s grid, within duration). Manual mode uses existing AS credit, CC, cast lockout and ammo, never schedules additional automatic attacks or retries. Executed/blocked/not-reached are explicit. Direct engine callers use the same validation and availability guard; unavailable runs are not executed. The timing is an assumed landed-action scheduler, not verified animation or input buffering from the client. Existing automatic result object is preserved when trace/manual options are omitted.
- Native engine trace is opt-in for low-level calls and enabled for Research API simulations. It records actual auto dispatch, packet index, available action IDs/origins, explicit extra/phantom hits and termination. `ResearchAPI.ledger` schema 3 links outgoing records to native packets and preserves separate schedule, resource, incoming and manual request streams with raw records. Defense/resource streams are normalized adapters, not all native dispatch events; no global event count or perfect cross-stream causality claimed. Some legacy proc sources still lack complete taxonomy/parent ID.
- Results add real attack counts, potential vs effective healing/shielding, observed incoming damage, resources, EHP and manual attempt metrics when the relevant source reports them. Null means unavailable/not applicable, not zero. Data quality warnings retained. `metrics()` does not invent absent fields.
- Ranked rune-page topology is optional and separate from controlled proc subset selection. Independent A/B modes, preserve via copy/swap. Full reference-legal page requires one keystone, three minors in different rows of one tree and one from another tree. The layout file `source/rune_layout_7_3g.json` maps all 52 canonical runes, with 1 explicit unresolved source conflict (Nimbus Cloak); this is reference metadata, not verified client legality. Riot 7.1 states Resolve row 3; WRstats header says Sorcery row 3 while its own change history says Resolve row 3. Do not alter canonical Core or import noncanonical/removed runes. Unsupported rune mechanisms block execution even if topology matches. Source URLs recorded in layout file. No complete page/client coverage claim.
- Session preset fingerprint normalizes direct API edits to Custom (retaining origin). Manual UI and rune picker use actual Research API. Duplicate visible Back in legacy economy/research fixed; Settings restored on return. Legacy numerical table formats finite values to max 2 decimal digits, retains underlying precise values. Retired R3 UI test targets the new actual Back control; numerical assertions not weakened.
- Original conservative AST pruning and historical compatibility source retained; no blind comment stripping or claims that all dynamic branches are dead. Catalog render still rebuilds parts of DOM. Source architecture still uses global engine parts. Runtime size grew 12,705 bytes over consolidated preview due to real features/metadata; still 106,265 bytes below initial preview. Existing historical archive remains separate.

## Verified evidence (all current build)

| Suite | Result | Evidence |
|---|---|---|
| Focused | 73/73 | qa/v11/focused.json |
| Consolidation | 11/11 | qa/v11/consolidation.json |
| Completion | 35/35 | qa/v11/completion.json |
| Manual stress | 1,697 assertions, 286 scenarios: 242 partial, 44 capability blocked, zero unexpected errors | qa/v11/manual_stress.json |
| Historical | 13/13 regression + 5/5 other inherited scripts | qa/regression/status.json; qa/v11/inherited/status.json |
| Engine parity | 240/240 complete result objects vs Foundation | focused.json |
| Defense-off parity | 160/160 | qa/defense_off_parity.json |
| Stress | 360 deterministic A/B scenarios, 15,240 assertions, 720 partial results, no unexpected errors | focused.json |
| Roster UI | 143/143; 32 viewport-route combinations | focused.json |
| Preset coverage | 858 cases: 586 partial, 272 capability blocked; no errors | focused.json |
| Core and audit equality | PASS, immutable Core and canonical data SHA | focused.json, consolidation.json |
| Repeated build | PASS, byte-identical HTML | build command |

Manual test example: Lux, times 0 / 0.05 / 2 / 4 seconds -> 3 executed, 1 attack-cooldown. Additional cases assert incoming stun blocks attacks, Ahri Q lockout blocks attacks, Graves ammo blocks attacks. All eligible manual stress runs assert one actual attack per executed request, one packet trace per outgoing row, deterministic complete objects, finite nonnegative damage. Source-level assumptions unchanged; not client evidence. Screenshots include rune_page_desktop, manual_aa_desktop, manual_aa_390, updated economy and other routes. Chromium offline context uses `set_content`, direct file:// test attempted and blocked by administrator.

HTML SHA-256: `a03aa7d8737ade9196010ee2d7f4114c677d17b386c8c20efd1b42096546fc7d`. Bytes: 895,383. Canonical Core file SHA-256: `cea3e1b537d14535190218814b261b34857765a838e19bb55714fa0befbbdcf1`.

## Acceptance against official Context Transfer, section 6

| Gate | Disposition |
|---|---|
| Product UX | PASS (existing focused workflows and new manual/rune picker tested; not formal user study) |
| Shared session | PASS (independent builds, export/stale gate, API preset identity) |
| Live stats | PARTIAL: shared static resolver and starting-state inspection verified; some model-specific conditional/missing stat rules remain incomplete |
| Pickers | PARTIAL: reference topology added; one source conflict, no game-client validation; actual visual assets not acquired, monogram fallback |
| Combat presets | PARTIAL: manual AA supported and tested, capability gate retained; all supported preset cases executable, no fake rotations; full champion mechanism coverage not added |
| Results | PARTIAL: native trace and real metrics added; complete proc taxonomy/cross-stream attribution and every legacy resource field not available |
| Contextual settings | PASS (143 roster views and legacy-disabled test) |
| Architecture | PARTIAL: stat/event consolidation improved; globals, legacy adapters and some duplicate valuation branches remain |
| QA | PARTIAL: available suites pass, direct file origin blocked; Safari/native mobile, full accessibility and client calibration not run |
| Packaging | PASS subject to manifest/CRC verification (performed by packager) |

## Debt register delta

TD-14 completed-order resolver integrated, conditional/legacy valuation consolidation remains. TD-15 ledger schema 3 and actual dispatch trace, complete cross-stream causality remains. TD-16 direct API preset fingerprint fixed in addition to UI. TD-18/19 scoped change handler for category selection, full DOM rendering efficiency remains. TD-09/10/11/24 not fully resolved: historic CSS, source wrappers/listeners/comments retained where dependency has not been disproved. TD-25 remains open. Do not mark these closed based only on passing regression. Remaining work requiring no external access includes fuller explicit proc-source taxonomy, architecture cleanup and accessibility/UX polish. Remaining external validation: verified portrait/item/rune assets and license/packaging provenance, exact client rune layout, native Safari/iOS/Android behavior, client calibration. Direct DNS attempt to wrstats.app failed (could not resolve host), file URL Chromium attempt returned ERR_BLOCKED_BY_ADMINISTRATOR. No fabricated assets or client verification.

## Reproduce

Run from development root: `python dev/build.py` (Node + TypeScript required), `python dev/qa_v11.py`, `python dev/qa_consolidation.py`, `python dev/qa_completion.py`, `python dev/qa_manual_stress.py`, `python dev/run_inherited_v11.py`. Python Playwright and Chromium `/usr/bin/chromium` required. The QA compatibility HTML is generated locally and excluded from distribution. Old QA docs are historical, not current results; use this report and current JSON. `qa/dedup_references.json` aliases exact duplicate evidence only, not required for tests. Build artifact inside bundle intentionally uses old `Rift_Laboratory_v1_1_preview.html` filename for regression fixtures. Manifest hashes exclude itself and generated temporary files.
