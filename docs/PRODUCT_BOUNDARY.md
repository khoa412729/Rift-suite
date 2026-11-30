# Product Boundary Contract

Rift Strategist is a decision support system. Approved runtime surfaces: Draft (including ban), Build and Game Plan. Knowledge and evidence are permitted to support a contextual decision; completeness is not an independent product objective. Runtime output must be actionable, conditional where appropriate and explain trade-offs. No combat/DPS simulation, numerical experimentation, research dashboard, interactive statistical exploration, or external runtime dependency. Development-only matrices, authoring tools, diagnostics and QA remain outside the offline HTML bundle.

A proposed feature is admissible only if it directly improves one of the three decisions, provides an actionable output, preserves independent offline operation and protected foundation, adds no research surface, and can be tested against a decision contract. Every release requires a boundary audit. The initial import documents this contract; automated semantic enforcement remains an open workstream.

## Executable checkpoint

The build now invokes `v1c/product_boundary.py` before packaging and checks generated HTML. `product_scope.json` declares the ordered runtime modules and approved navigation/routes. Data remains a support surface for existing import/export, pool and migration workflows, not a fourth strategic pillar. CI runs `qa_boundary.py` with positive and negative controls. Static pattern checks cannot prove semantic scope, detect every indirect JavaScript network API, or replace runtime QA. A manifest change requires explicit feature-admission review. No runtime feature was added.
