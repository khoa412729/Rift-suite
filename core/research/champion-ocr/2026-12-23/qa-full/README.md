# Champion OCR — full evidence QA (2026-12-24)

**Research-only.** Effective overlay on the immutable 2026-12-23 OCR snapshot and its `qa-176/` rejection overlay. Use the files here for evidence lookup, not as a canonical runtime model.

## Acceptance results

- 144 champions; all 1,304 supplied images matched their stored source checksums (727 descriptions + 577 ranked-stat panels).
- 1,823 original numeric rows – 176 rejected in QA-176 – 4 additional duplicate physical rows = **1,643 effective rows**. All 577 source grids reconcile to physical-row counts. 1,501 rows have two or more matching independent row-crop OCR passes; the 142 others were visually checked (138 confirmed, four corrected). Ryze's prior correction also carries forward.
- All 1,643 rows have a nonblank short field label; 174 initially blank primary labels and 76 initially blank both-pass labels recovered. All 185 label disagreements were visually checked; additional suspicious labels sampled. Consensus labels are not individually human-certified.
- 727 distinct screenshot skill records, including explicit Jayce and Nidalee forms. All have a readable description and mechanism tags. 577 have ranked-stat panels; 150 do not (144 passive panels, six non-passive form/transform panels). Absence of a table is not absence of effects.
- 727 adaptive-crop two-pass description reads, 119 additional third passes; 25 questionable final lines and seven short/bottom-of-panel checks visually resolved. The 29 remaining low-agreement reads were visually checked for body coverage and supplemented with explicit factual effect observations; their OCR flags are preserved. Rek'Sai Q/W/E alternative form completeness remains unverified.
- 2,389 clause-level heuristic records, 2,316 tagged; 5,418 numeric tokens associated with local clause tags, **not** formulas. 42 manually reviewed skill observations comprise 76 structured effect records. All values remain snapshot observations.
- Every rank row links to its descriptive record: 546 single-tag candidates, 524 multiple-tag candidates, 376 header-only cooldown candidates and 197 with no lexical match. No tag match proves a mechanic or formula.
- Pinned R2 inherited data crosswalk: 144 base-stat records (eight keys each, 48 explicit nulls), 141 attack-speed records, 143 champion knowledge records, three attack-type records. Inherited values are not current verified values. No R2 pin changed.
- 52 announced champion changes across 18 champions in Riot's 7.3h and 7.3i notes. 15 unambiguous screenshot table/header comparisons: ten match publisher new values (7.3h); five match publisher old values (7.3i). This is consistent with a 7.3h-era snapshot captured on 2026-12-17, before 7.3i on 2026-12-23. Exact build/region/mode remain unverified. 37 announcements lack a direct rank/header match; retained independently, not silently applied.

## Consumer paths

- `rank-effective-*.csv`: use these rows in preference to the historical candidate data; pipe-separated values preserve client punctuation, percentage marks, and shown rank order. Never parse a Vietnamese thousands separator as a decimal. Use `numeric-corrections.csv` and `additional-duplicates.csv` for audit; `rank-qa.json` for counts.
- `skill-index-*.csv`: description and rank-panel references; quality flags. `mechanic-candidates-*.csv`: lexical tags and typed token candidates, without full prose. Tokens can be displayed dynamic results, rank-specific bases, durations, counters, or coefficients; unresolved basis does not imply AD/AP. `visual-mechanics.json`: additional hand-reviewed structured, factual observations.
- `rank-clause-crosswalk-*.csv`: candidate links, NOT executable formula mapping. `crosswalk-qa.json`: link disposition.
- `no-rank-panel.csv` and `description-review-flags.csv`: evidence boundary and audit queue.
- `inherited-crosswalk.json`: references to pinned inherited research assets, explicitly not current verified. `publisher-deltas.json` and `patch-reconciliation.json`: separated announced changes and screenshot comparisons.
- `validate.py`: offline structural, reference, count and privacy-format checks. `validation.json`: local acceptance result. Does not model combat.

## Evidence still required for a mechanically complete champion dataset

1. Current-patch client evidence for base stats, growth and scaling by level, attack range/type/speed, resource rules, and every balance change. R2 inherited keys are not a guarantee.
2. Separate alternate-form screenshots/authoritative evidence for Rek'Sai Q/W/E; verify multi-component skills and form-specific ranks. Do not assume the presence of one screenshot means all variants are documented.
3. Determine scaling icon basis, rank/level correspondence, damage types, target qualifications, cast range, projectile/cast timing, stacking, caps, exceptions, recasts and order per individual effect. Lexical candidates are a research index, not an engine contract.
4. Do not promote to canonical Core, Lab or Strat or assert gameplay/client tests passed. No product release, runtime changes or R2 pin updates in this research branch.

## Privacy and rights

No screenshots, original source filenames, Drive IDs/URLs, mapping, full OCR lines or tooltip prose included. Only short functional labels, numeric facts, source ordinals, independently authored structured effect observations and coverage metadata. Original captures and OCR transcriptions remain private. This fan research is unofficial and not endorsed by Riot Games. See project source policy and [Riot's fan-project policy](https://www.riotgames.com/en/legal).
