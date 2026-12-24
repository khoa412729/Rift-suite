# Champion tooltip OCR — public research checkpoint

Status: **candidate evidence only; not canonical Core data**. Source: 1,304 user-supplied screenshots from 144 champion folders dated 2026-12-17; OCR completed 2026-12-23. The source set's exact patch, region and mode are not independently established in this export. The dataset reflects OCR of tooltips, not combat tests or verified gameplay.

## Contents
- `summary.json`: aggregate processing and quality counts.
- `champion_coverage.csv`: 144 coverage records.
- `source_index.csv`: 1,304 opaque references, champion/slot/kind and OCR profile status; references use the ordinal of the original private manifest, which is not published.
- `rank_stat_candidates.csv`: 1,823 numeric rows across 577 stat images; 1,647 have preferred values, 176 remain unconfirmed. All numeric alternatives are retained; values separated by `|` are candidates in displayed order, not necessarily valid level/rank vectors. Preferred means OCR-pass agreement or manual review, not canonical verification. 310 rows omit a noisy or non-stat primary label. Short retained labels may contain OCR errors.
- `description_numeric_candidates.csv`: 3482 numeric-only candidate rows from description panels; surrounding prose is deliberately omitted. These tokens lack semantic context and MUST NOT be used as a formula or validated field.

## Privacy and source rights
Owner authorized this redacted research export. It contains no screenshots, original Drive IDs/URLs, source filenames, raw OCR description text, raw OCR word dumps, or private source mapping. No protected media or full tooltip prose is distributed. Public data consists of minimal factual numeric candidates, short functional labels and original coverage/quality metrics. The full original archive remains private. This is an unofficial, noncommercial fan research checkpoint; Riot Games does not endorse or sponsor Rift Suite. Refer to [Riot Games' fan-project policy](https://www.riotgames.com/en/legal) and the existing Core source registry. This export is not a claim of unrestricted redistribution rights or approval to integrate assets into an app.

## Verification and follow-up
- 144/144 champion coverage, 1,304/1,304 source records, 1,823/1,823 stat rows retained; all source references resolve.
- Preserve the 176 unresolved rows and unknown patch/region/mode until source review and QA.
- Do not alter R2 pins, feed this candidate export to products, merge other research branches or change release state. 

## Follow-up — 2026-12-24
[QA of all 176 unconfirmed candidates](qa-176/README.md): none represents a distinct new stat row. The QA overlay rejects all 176 duplicate/fragment/noise candidates, leaving 1,647 retained research candidates, and corrects one Ryze Q preferred vector. Historical export files and row IDs remain immutable; apply the QA overlay before reuse. This is not canonical gameplay validation.

## Full QA — 2026-12-24
[Full evidence QA and effective research dataset](qa-full/README.md): 1,643 effective physical rank rows, 727 indexed descriptions, 52 version-separated official changes, structural validation 21/21 PASS. Use this overlay instead of the historical candidate files. No canonical Core or runtime promotion.
