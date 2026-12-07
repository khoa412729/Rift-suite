# Rift Laboratory — development contract

- Scope: Laboratory only. Do not modify Rift Strategist or Rift Strategy.
- Current checkpoint: v1.1 Finalization Candidate, release BLOCKED. Read the Context Transfer Document and `quality/requirements.json`, `quality/debt.json`, `quality/sources.json`, `quality/pins.json` and `qa/quality/release_gate.json` before implementing changes.
- Preserve Core R2 and Ranked 7.3g, and the Foundation baseline. Do not change pinned inputs without explicit authorization. Preserve engine behavior except for an explicitly scoped, tested change.
- Work in milestone-sized changes; do not invent coverage, verification or functionality. Distinguish partial model, baseline, assumptions, conflicts and client-confirmed behavior.
- Do not remove historical fixtures needed by regression. Keep legacy compatibility harness outside primary product runtime.
- Build with `python dev/build.py`; run `python dev/quality_gate.py --allow-blocked --out ../candidate.zip` for CI. `--allow-blocked` is for candidate evidence only; never treat a blocked gate as release eligibility. Strict mode returns 0 PASS, 2 BLOCKED, 1 FAIL.
- Preserve fresh evidence, immutable hashes, parity, reproducible builds and all required suites. Do not lower acceptance caps, edit pins, or suppress blockers to obtain a green check.
- No release or production deployment until the strict gate reports PASS. Candidate tags are checkpoints, not certified releases.
- Keep the current directory layout: tests and build tools resolve paths relative to the repository. Changes to structure require tested migration.

- Core snapshot pilot branch only: regenerate the prior embedded FOUNDATION exactly from the existing pinned R2 and a Lab-only compatibility delta. Do not change canonical data, pins or release eligibility.
