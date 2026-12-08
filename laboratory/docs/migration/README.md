# Git migration and release workflow (historical)

> Superseded by the verified Rift Suite consolidation. Do not run the original bootstrap or push commands below. Current development uses [Rift Suite](https://github.com/khoa412729/Rift-suite), module `laboratory/`, and root Suite CI. Original commands are retained solely as historical evidence. See [current cutover](../../../migration/OPERATIONAL_CUTOVER.md).

The initial commit is the byte-for-byte Finalization Candidate bundle. The next commit adds migration metadata and CI, without moving files or changing source/test behavior. Every original manifest-listed file is unchanged. Original MANIFEST.json remains checkpoint evidence; a successful candidate pipeline regenerates its package manifest including new files. The archived QA evidence is not a substitute for a fresh CI run.

CI runs on main, pull requests and v-prefixed tags. It installs matching Python Playwright and TypeScript versions and maps the Playwright Chromium executable to the existing test path. It builds twice, verifies pins, runs all mandatory suites and uploads the current release-gate evidence plus the QA directory snapshot (which also contains historical fixtures). Only evidence identified and hashed in the current gate report counts as fresh. A verified BLOCKED candidate may be packaged but cannot pass release eligibility. A FAIL cannot be packaged as a successful CI candidate. A tag is a checkpoint only. A non-RC tag with PASS may create a draft release for human review, not publish it. No public hosting or deployment is configured.

The workflow has not been run on GitHub until the repository is pushed. Repository rulesets/branch protection are not configured by this file; enable required quality checks after the first remote run if desired. Chromium here is Playwright-managed, not necessarily the original local system Chromium build; parity must be established in CI.

To push the supplied Git bundle to the verified empty private remote, using GitHub CLI authenticated on your computer:

```sh
git clone -b main Rift_Laboratory_v1_1_rc1.git.bundle Rift-Laboratory
cd Rift-Laboratory
git remote set-url origin https://github.com/khoa412729/Rift-Laboratory.git
gh auth login
gh auth setup-git
git push -u origin main
git push origin refs/tags/v1.1-rc.1
git ls-remote --heads --tags origin
```

Do not force-push. If the remote is no longer empty, inspect its history and reconcile before pushing. The RC tag intentionally cannot publish an official release.
