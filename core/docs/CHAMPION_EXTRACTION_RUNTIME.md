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
