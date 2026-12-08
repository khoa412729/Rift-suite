# Yi Lab migration — prepared, not yet executed

Source: `khoa412729/Yi-Lab`, main `7ed4cdd405311a71cb6c6f75abd2e6b7e69b43ed`, tree `242c171844c1b61b1cc2b394d439b28e104053dc` (96 tracked files). Current visible inventory: one branch, 50 Actions runs, no Actions artifacts, issues, PRs or releases. Workflow discovers actual refs and paginated inventories at execution.

1. Use a short-lived fine-grained PAT for only Yi-Lab and Rift-suite: Contents read/write, Actions read, Issues read, Pull requests read, Workflows read/write, Metadata read (automatic). Store as Suite Actions secret `YI_MIGRATION_TOKEN`. Never put credentials in chat.
2. Run [Import Yi Lab](https://github.com/khoa412729/Rift-suite/actions/workflows/import-yi-lab.yml) on main with confirmation `IMPORT-YI`.
3. Review final log `VERIFIED_YI_LAB_GIT_AND_ARCHIVE` and unavailable evidence. Verify exact original tree, original refs, archive and new Suite Yi Lab QA. Source repository remains untouched.
4. Do not delete Yi-Lab before acceptance. Revoke token and remove secret after verification.

The existing three-module migration records, archives, source trees, and approval constraints remain untouched. No release promotion. The source tree is mounted exactly under yi-lab/, including historical nested workflow; only root workflows are active. The root Yi Lab QA is installed by the migration commit, using the original test commands and a local pinned-source verification step.
