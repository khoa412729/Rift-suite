# Repository migration

The original 97-file internal checkpoint retains its paths and `manifest.json` (96 recorded inputs). The manifest is an immutable snapshot, not a list of every future repository file. Additive migration governance and CI do not change the original runtime. `main` is a bootstrap branch, not an official release; `develop/v1c` is the active development line. Keep generated root HTML and the frozen baseline for reproducibility. No public release or tag is implied. See `docs/PRODUCT_BOUNDARY.md` and `AGENTS.md`.

CI smoke checks are not complete release QA; review historical failures, decision efficacy and native device compatibility separately. `scripts/verify_foundation.py` enforces fixed core and baseline file hashes, not all semantic invariants.

Transport limitation: the two largest files are preserved losslessly in `archives/` as binary shards (ranking JSON is gzip-compressed first). Run `python scripts/restore_archives.py` from the pristine import commit to reconstruct both original files and verify all 96 original manifest entries. On later development commits, restore from the import commit for historical manifest verification; modified source is expected to differ. The source shards are tracked, reconstructed outputs ignored. No QA results are substituted.
