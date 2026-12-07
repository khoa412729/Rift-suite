# Operational cutover — pending execution

Original active module trees remain byte-identical. The existing legacy/core/main is a synthetic snapshot and is retained; the migration imports original Git objects under legacy/original/<module>/ to avoid non-fast-forward conflicts. No force push, source writes or deletion.

Root workflows: suite-core.yml (metadata, tests and local R2 audit), suite-strategy.yml (all legacy QA including 20 exact original commit prerequisites), suite-laboratory.yml (full candidate gate, no release delivery). Artifacts are uploaded from module-prefixed paths. A BLOCKED candidate is not a certified release. Historical links/contracts remain preserved unchanged until the independent cutover is verified.

Required: configure RIFT_MIGRATION_TOKEN through GitHub Settings, run migration workflow, inspect VERIFIED_GIT_AND_ARCHIVE plus unavailable evidence, then run all Suite QA workflows and perform a fresh clone without source access. Do not delete old repositories yet. No claim of executed tests is made here.
