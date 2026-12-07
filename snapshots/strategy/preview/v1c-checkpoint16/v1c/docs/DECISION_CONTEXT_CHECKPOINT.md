# Decision context checkpoint 03 — targeted integration
     
Two inconsistencies identified in the existing contracts:
- Build and Game Plan headers previously required global role certainty to identify a local known opponent. They now consume the solver-confirmed local role (same context already used by Game Plan).
- The manaless Frozen Heart cleanup previously treated AP count as zero whenever either side had role ambiguity. The existing AP threshold can now be evaluated when at least three enemy AP families are invariant across feasible roles. This does not infer actual damage shares, and does not force the adaptive policy in base mode. The protected Core R2 call contract remains unchanged.

Fixed positive, negative and exception controls are in qa_decision_context.py; no fabricated weights and no new capability evidence levels. The earlier 33-case exact parity result remains historical evidence for checkpoint afd6150, not a requirement to preserve intentional decision deltas. CI now additionally runs current intelligence/all-role regression and five-seed stress. Results are not assumed to pass.

This is a bounded integration increment, not completion of the 143-champion source review, independent strategic benchmark, typed evidence ingestion, or release gates.
