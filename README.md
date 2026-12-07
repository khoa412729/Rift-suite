# Rift Suite — migration staging

**DO NOT DELETE the three source repositories yet.** The inventory is recorded, but the actual full-history transfer requires cross-repository Git authentication. The migration script and workflow do not delete any source.

## Run the migration

1. Create a GitHub fine-grained personal access token with access to Rift-Core, Rift-Strategy, Rift-Laboratory and Rift-suite. Grant Contents read/write, Workflows write, Actions read, Issues read and Pull requests read (Metadata read is implicit). Use a short expiry. A classic token with repo and workflow scopes also works, but is broader.
2. In Rift-suite Settings → Secrets and variables → Actions, create repository secret RIFT_MIGRATION_TOKEN. Never send the token in a chat.
3. Open Actions → Migrate Rift Suite (manual, non-destructive) → Run workflow. Enter MIGRATE.
4. Review the run's VERIFIED_GIT_AND_ARCHIVE result, archive inventory and unavailable items. Revoke token once verification is complete. No deletion is automatic.

Alternatively, run migration/migrate.py locally with Python 3, Git, and an authenticated GitHub CLI (gh auth login). Do not expose credentials.

The script imports all source branches/tags under legacy/original/<module>/, preserving commit identities, tags and reachable Git history; preserves PR head refs; archives release assets, GitHub discussion records, QA artifacts and available run logs to a dedicated archive branch. Active trees are mounted under core/, strategy/, and laboratory/ on main. The script verifies source and destination ref equality and module tree hashes using a fresh fetch. It refuses to force-push. Expired artifacts, unavailable logs or unfinished runs require review. Repository secrets, native GitHub issue/PR identity, settings and hosted release identity are not automatically reproduced; metadata is preserved as files. Root workflows now provide module QA with working directories and historical commit checks. Run all three Suite workflows after the full-history migration; no release eligibility is inferred.

Active snapshots: Core develop/m1, Strategy develop/v1c, Laboratory develop/v1.1. All other branches including Laboratory's core-snapshot pilot and prior consolidation branch must be preserved as original legacy refs by the migration. No pins changed or release promoted.
