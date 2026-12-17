# Champion extraction runtime v0.1

One input: the original Champions directory or Drive ZIP. One output: manifest, per-champion candidate index and cached OCR evidence. Python + Pillow + Tesseract vie/eng; no paid AI API. Two panel profiles, bounded parallelism, SHA-256 deduplication, resumable atomic checkpoints, filename/form routing, positional numeric candidates, confidence and disagreement flags. No silent deletion or canonical update.

## Running actual data
Download the private Drive folder once as ZIP using the existing signed-in account, or use an already authorized local mirror. Run in a private workspace:
```
python -m pip install Pillow==11.3.0
python core/tools/champion_extract.py /path/to/Champions.zip --out /private/champion-ocr --workers 4
```
Install Tesseract and Vietnamese/English trained data first. Re-run with the same output directory to reuse successful cache entries and retry errors. Raw OCR is a candidate, not a semantic interpretation. Review variant forms, exact damage formulas, rank tables and unresolved text against images before admitting facts. All OCR results can remain local; commit only reviewed facts using existing Core evidence schema.

## CI and private source boundary
The Suite repository is public. Its GitHub Actions job tests the runtime on a synthetic fixture; it neither downloads private Drive nor uploads private artifacts. A real unattended GitHub-hosted batch needs an authorized source bridge and a private execution repository or other confidential artifact store. No Drive OAuth or secret has been provisioned by this change. Do not make private Drive images public or commit raw OCR to public history. A private workflow can invoke the same pinned engine after staging the input ZIP, then retain output as a private artifact. This avoids a second authoring source. No Lab/Strategist changes; no runtime activation in the game.


## v0.3 private batch execution
The current owner snapshot was downloaded through the authenticated Drive UI and verified on Zenny: 1,304 images, 144 champion directories, 280,499,373 uncompressed image bytes, ZIP CRC check passed. No Drive permissions changed. The ZIP bridge stages private inputs with SHA-256 and exact-count verification. For future direct Drive reads, the optional ADC bridge needs owner-provisioned Drive read-only credentials; none have been installed. Use a private staging directory outside the repository.

```sh
python core/tools/champion_drive_bridge.py --zip /private/Champions.zip --stage /private/source --manifest /private/source.json --expect 1304
python core/tools/champion_extract.py /private/source --out /private/ocr --workers 8
python core/tools/champion_semantic.py /private/ocr --out /private/semantic
```
The engine detects the actual vertical panel separator, uses Tesseract's explicit TSV setting (works with bare traineddata), rejects empty OCR, and marks partial short-tooltip retries. The parser emits source-linked field hints, rank-array candidates and a QA queue, not verified mechanics. Existing ACC can call this finite sequence; registration and automatic dispatch have not been performed. GitHub Actions checks synthetic fixtures; the private batch is executed on Zenny, not on a public hosted runner. No automatic evidence admission or Lab/Strategy changes.
