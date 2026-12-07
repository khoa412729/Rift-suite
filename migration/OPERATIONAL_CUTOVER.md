# Operational cutover — partial verification

- Original active module trees remain byte-identical.
- All ten source branch-tip trees are archived under snapshots/ on archive/source-snapshot-objects; original commits and tags are NOT imported. Archive commit 12f8217e87e37374bfadc84428ea434ae5e6f169 includes 24 exact historical Strategy regression files from 20 source commits.
- Suite Core and Laboratory QA ran successfully on commit 464fcee99d61360ecc5ec4bbc160f8cb0195691f. Strategy initial run failed because original commits were absent. Suite Strategy now reads SHA-verified fixtures from the pinned archive commit, with original comparison when available. Fresh QA must pass before operational acceptance.
- Original module workflows and release gates are retained. Suite QA does not promote releases.
- Full history, source CI artifacts/logs, release assets and repository settings still require authenticated migration. The synthetic legacy/core/main is retained; original refs use legacy/original/<module>/.
- Required: configure RIFT_MIGRATION_TOKEN through GitHub Settings and run the migration workflow. Review VERIFIED_GIT_AND_ARCHIVE, unavailable evidence, and Suite QA. Do not delete source repositories yet.
