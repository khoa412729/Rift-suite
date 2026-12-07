# Rift Laboratory v1.1 — Architecture Consolidation / QA

Status: **WORKING PREVIEW — consolidation implemented, milestone acceptance PARTIAL**. This is the continuation of v1.1, not a new minor version or v1.2. Canonical Core R2 and Ranked 7.3g unchanged. No edits to Rift Strategist; no new game mechanic coverage claimed.

## Five workstreams
1. Legacy isolation and integrity: production route only exposes Laboratory. Historical economy direct route uses existing purchase model for selected champion and first supported role (not user's A/B inventory). Remove historic draft startup and import wiring; KDB constant/deep freeze. Identity includes SHA-256 of canonical core, engine source and research model source/audit. Session signature and exports use identity. Retired UI tests run on separate generated compatibility harness. Core immutability is an in-app integrity measure, not a cryptographic security boundary against arbitrary devtools code.
2. Dead code: 10 original dead UI declarations removed, obsolete handlers/aliases, 14 CSS selectors/rules recorded, 152 production prune records (mixed declarations, statements and renderer replacements, not 152 functions). Conservative AST lexical reachability; not a proof of exhaustive dynamic dead code. Historical helpers needed by economy/knowledge and audit kept. Source engine parts retain compatibility code for reproduction; primary runtime excludes old routing and wiring.
3. Architecture: explicit shell + engine parts + research API + workspace/product/CSS; no per-build string patch to the old engine HTML. Shared inventory/purchase resolver with explicit adjustment entries; combat consumes same inventory snapshot. Canonical session schema 3; independent A/B and legacy rune mapping. Ledger schema 2 preserves separate stream grains, raw events, stable stream-local IDs and category mapping. Completed-order snapshot6, old renderer wrappers, some scoped legacy listeners and full proc/CC/extra-hit taxonomy still require consolidation. No scheduler rewrite. UI edits mark preset custom with origin; direct API mutation of preset metadata remains a caller concern. Core identity build-time hash, not a runtime hash of every overlay registry.
4. Source/distribution: distinct standalone, editable development archive and immutable historical archive. Original Foundation HTML and R21 fixture kept in development for real comparison; old Foundation builder and duplicate historical evidence archived. Current QA copies dedup by SHA with references. Build-time compatibility HTML generated, not shipped as main HTML. Comments on assumptions, timing, provenance retained; historical headers still present in compatibility engine source. No blanket comment stripping. Build uses Python, Node and TypeScript (global or local), no network at runtime.
5. QA: focused + debt-focused + inherited scripts, browser screenshots, deterministic build and manifest verification. Browser network and file URL navigation blocked by environment policy; tests use Chromium set_content, no real-origin persistence test, Safari, native device or game-client validation. Desktop visual inspection found duplicated legacy Back button partly hidden under header; legacy economy numeric formatting has long float display. These cosmetic findings remain open. Main route overflow check passed across 32 viewport-route combinations; economy width 390 at 390px in extra probe. No claim of exhaustive visual QA.

## Evidence
- Runtime 1,001,648 -> 882,678 bytes (-118,970, 11.88%).
- Focused 73/73, consolidation 11/11, 240/240 full-object Foundation parity, 160 defense-off parity; 360 stress cases, 15,240 assertions, 720 partial runs, zero errors/unavailable in stress population. 143 champions contextual UI, 858 roster/preset cases = 586 partial, 272 capability blocked. No new full rotations.
- Historical 13/13 scripts and 5/5 standalone inherited scripts (18 total; not additive to 73). Five historical scripts split current engine numeric tests and retired UI tests on compatibility harness. R4 path fixed; original numeric assertions preserved. All current results in qa/. `qa/v11/consolidation.json` includes DOM change-dispatch test of preset customization (not a full pointer interaction).
- Build repeated, exact HTML SHA-256 `3a1186736dc607e0a032fa0155cd3c21989195ab70af9740be70e9c82ba04d2f`. Core file SHA-256 `cea3e1b537d14535190218814b261b34857765a838e19bb55714fa0befbbdcf1` and runtime deep equality passed; audit equal to existing JSON.

## Debt register disposition
| ID | Disposition | Details |
|---|---|---|
| TD-01 | fixed in primary runtime | direct economy route, strategy routes unavailable; compatibility retained |
| TD-02 | fixed in primary runtime | immutable KDB; no import/reset boot |
| TD-03 | fixed | identity-bound signature |
| TD-04 | removed | all 10 dead UI candidates |
| TD-05 | removed | old rune/item handlers, obsolete route aliases |
| TD-06 | refactored | explicit Results composition, diagnostic export retained |
| TD-07 | removed | stale aliases/constants |
| TD-08 | retained | QA audit/ability contracts |
| TD-09 | partial | 14 CSS prune records; dynamic legacy styles retained |
| TD-10 | partial | explicit assembly, still global engine modules and compatibility parts; no source maps |
| TD-11 | partial | old production wiring stripped; legacy listeners/renderLab wrappers remain |
| TD-12 | fixed in production | no historical restore on boot; no user storage deletion |
| TD-13 | fixed for build validation | symmetric per-build errors; range/type checks |
| TD-14 | partial | shared inventory resolver; completed-order pipeline remains |
| TD-15 | partial | normalized stream ledger; full mechanic taxonomy pending |
| TD-16 | fixed in UI | preset origin/custom; direct API edits not normalized automatically |
| TD-17 | refactored | session schema 3, legacy rune compatibility mapping |
| TD-18 | partial | indexed audit, stable details keys; full render remains |
| TD-19 | partial | scoped main listeners; consolidated input flow still has rerender |
| TD-20 | refactored | roadmap/repeated JSON removed from primary UI, warnings preserved |
| TD-21 | archive/dedup | distinct history and current QA package, references for exact duplicate QA blobs |
| TD-22 | refactored | no renamed candidate aliases; test paths explicit |
| TD-23 | archive | Foundation builder and UI QA in original archived checkpoint; current README |
| TD-24 | partial | obsolete UI removed; historical comments remain in compatibility source; rationale comments retained |
| TD-25 | retained/open | real acceptance gates remain |

## Outstanding milestone gates
Portrait/item/rune assets, full rune path legality, manual AA scheduling, complete unified stat/event contract, native mobile/Safari and accessibility QA, client calibration, full defense/sustain/resource metrics. Economy has inherited search/valuation limitations. No new mechanic coverage. Production remains Working Preview; keep all limitations and capability blocks. The five workstreams were executed, but their completion/acceptance is not universal. Continue on this consolidated source before v1.2.

## Reproduction
From development root: `python dev/build.py` (Node + TypeScript, `npm install -g typescript` if absent), `python dev/qa_v11.py`, `python dev/qa_consolidation.py`, `python dev/run_inherited_v11.py`. Browser tests need Python Playwright and Chromium at `/usr/bin/chromium` (adapt executable path on other systems). `build.py` generates the QA-only compatibility harness and the production HTML. Historical archive contains unmodified previous checkpoint bundles and original audit. SHA manifest is for distribution files, not regenerated evidence. The original runtime filename inside the development archive is retained intentionally for existing test paths.
