# Research and engineering workflow — one v1c milestone

1. Preserve v1b DQ ZIP and manifest; never edit packaged baseline. Treat v1c/src as development source, not the generated HTML. Core blocks are locked.
2. Start a research batch by dimension (mechanics/resource/CC/mobility/damage/durability, then teamfight/counter/synergy/macro/economy/build). `research/review_queue.csv` is the worklist, not evidence. Review actual Wild Rift sources, record patch scope, exact statement, source URL, reviewer, date and limitations. Mark unresolved claims as unknown; E1 is inherited, E2 conditional inference, E3 patch-specific reviewed mechanic, E4 empirical with protocol/sample. A validator accepting a declaration does not establish its truth.
3. Enter claims in `research/claims.json`. These are contextual records attached to fields, not automatic modifications of signals or weights. For new positive capability knowledge, design a typed review/activation contract and check conflicts with legacy tags before integrating. Existing six generic inference rules use baseline-positive signals from registry. Edit `interaction_rules.json` for a new generic rule only after drafting applicability, counterexample, provider/target advice and precedence. No numeric weights in this file.
4. Run `python v1c/validate_research.py` and `python v1c/qa_schema.py`. Build with `python v1c/build.py Rift_Strategist_v1c_internal.html`. Run the current QA on the exact output hash and archive JSON/logs; prior hashes are not counted for new artifacts.
5. From bundle root, install Python 3 + Playwright with Chromium available at /usr/bin/chromium (adjust path in QA scripts if necessary). Run:
   - `python v1c/qa_intelligence.py Rift_Strategist_v1b_DQ.html Rift_Strategist_v1c_internal.html`
   - `python dev/qa1162.py Rift_Strategist_v1c_internal.html`
   - `python dev/qa1163.py Rift_Strategist_v1c_internal.html`
   - `python dev/qa_ranking_completion.py Rift_Strategist_v1b_DQ.html Rift_Strategist_v1c_internal.html`
   - `python dev/qa_contract_v1b.py Rift_Strategist_v1c_internal.html baseline/Rift_Strat_Data_Pack_7_3g_v11_0_1.json`
   - `python dev/stress1163.py Rift_Strategist_v1c_internal.html`
   - `python v1c/qa110_v1c.py Rift_Strategist_v1c_internal.html`
   - `python v1c/qa_coverage_contract.py`; `python v1c/qa_native_file.py`
   Some inherited scripts output historically named files; their SHA-256 is the authoritative candidate identity. Preserve run evidence before rerunning. Original historical suite preparation is documented in frozen v1b archive. Source migration script is not required for ordinary builds.
6. Separate correctness, coverage, and efficacy. Exhaustive pair activation tests are correctness checks only. Real match evidence and strategic review are separate gates. Native device QA cannot be replaced by emulation. Inspect diagnostics even when assertions pass.
7. All work continues within v1c. Ship only after the release gate ledger has verified evidence and mandatory checks, not after each batch. Store internal reproducible snapshots and raw evidence for rollback. No new feature/module outside Draft/Build/Game Plan.
