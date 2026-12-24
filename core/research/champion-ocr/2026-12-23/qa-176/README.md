# QA: resolve 176 full-panel-only OCR candidates

Review date: 2026-12-24. This is an evidence overlay on the immutable 2026-12-23 research export, not a canonical Core release.

## Result
- All 176 previously unresolved full-panel OCR candidates are rejected as **not distinct stat rows**. 110 overlap or are fragments of existing rows (possible links recorded; not always reliable numeric transcriptions). 66 are unaligned OCR noise or fragments with no distinct physical row.
- Across the 126 affected original screenshots (84 champions), 297 physical stat-table rows exist and 297 retained candidates already represent them one-to-one. No new distinct rows found. Effective candidate inventory: 1,647; zero unresolved within this reviewed 176-row cohort.
- One retained numeric row was corrected incidentally: Ryze Q, TĐDC, rank 4: 42,59 → 42,5%. Three individually cropped OCR passes and visual screenshot reading agree; label restored. No additional corrected rows were asserted.

## Method and evidence
1. Rechecked original screenshot SHA-256 against the privately retained original OCR evidence (126/126). Original screenshot pixels and source metadata remain private.
2. Counted numeric grid rows geometrically, using thresholded brightness in the nominal value-cell bands of the 2756×1268 screenshots. Crop origin (1436, 98), candidate cell centers 414/552/690/828/966 relative to that crop; 56px vertical row spacing; bands y=260+56k through y=298+56k; at least 3 occupied cells per physical row. A reference min-RGB brightness threshold of 160 was used. Verified alternate thresholds 140,150,160,175,190,205; 755/756 grid counts matched the reference, with one strict-threshold miss in Mel R at 205 resolved against the visible fifth row. Visually checked table counts for all 126 screenshots; all mapped one-to-one to retained candidate rows and matching column counts.
3. Replayed the original full-panel OCR parsing, located each unresolved candidate's numeric word coordinates, and mapped possible overlaps to existing rows. Visually inspected Rakan Q, Sona R and Zyra E to override misleading coordinates. Unaligned text is not granted a new row.
4. Independently OCRed each of 297 physical numeric row strips at 150/180/205 greyscale thresholds and 2× scaling with Tesseract 5.5.0, PSM 7, numeric-only whitelist. 267 rows matched prior preferred values in at least two new passes; 29 in one; one matched in none. Inspected lower-agreement rows visually, including the three contradictory majority results (Malphite E, Swain E, Veigar R) and confirmed their prior values. Ryze Q correction is the one changed value.

## Use
- Read `review_176.csv` to exclude the 176 listed row IDs; all original records remain unchanged for provenance.
- Apply `corrections.csv` to the specified surviving candidate, both label and preferred numeric vector.
- `source_grid_checks.csv` contains the 126 per-source row-count checks; `retained_row_recheck.csv` contains all 297 numeric rechecks and possible OCR disagreements; `review_summary.json` summarizes the scope.
- Do not interpret this work as gameplay validation or a guarantee that the remaining 1,647 candidate labels and numbers are all correct. Source patch/region/mode remain unconfirmed. No canonical data, pins, consumer runtime, or release state changed.
- Public overlay includes anonymous source refs and minimal candidate facts; it does not publish private original identifiers, source links, screenshots or raw full-panel OCR text.
