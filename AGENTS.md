# Rift Suite

Rift Suite is one product: a Wild Rift champion-select helper. It answers three questions in 30–60 seconds: whom to pick or ban, what to build, and how to play this match.

Codex and Claude Code are equal technical peers within the owner's task. The owner switches turns manually. Follow [shared guidance](https://github.com/khoa412729/Fundamentals/blob/main/AGENTS.md) and [handover](https://github.com/khoa412729/Fundamentals/blob/main/agent-harness/operational/PORTFOLIO.md#5-handover--resume-protocol) from current Fundamentals main. If the hub is unavailable, continue independent work with verified local evidence.

## Owner decisions (2026-12-24)

- Only Strategist stays, and it is now the whole Rift Suite. Core, Laboratory and Yi Lab are retired. Their last state is the branch `archive/before-strategist-only`; read from it when an ability note or item description is useful, and do not bring the modules back.
- This replaces the earlier Core-first order, the Strategist freeze and every roadmap that depended on them.
- The product was redesigned from scratch and lives in `app/` (design approved 2026-12-25, in `docs/superpowers/specs/`). The previous app is on the archive branch.
- The product is one HTML file that runs offline. Do not host it on a website or add anything that needs the network (2026-12-25).
- Add information only when it changes a piece of advice. Damage tables, prices, formulas and combination catalogues are out of scope.
- In-game testing stays deferred (2026-12-10). Do not ask the owner for routine in-game checks.
- Public community sources may be used for research as minimal facts in our own words, within each site's terms (2026-12-10).
- The owner's in-game captures are the best source for the version they were taken on. A later official Riot change overrides them.

## Layout

- `app/data/*.json`: champions, builds, items, runes, spells, counters, synergies, win rates. Edited by hand; these files are the source of truth.
- `app/src/pick.js`, `build.js`, `play.js`, `match.js`: pure functions. `ui.js`, `style.css`, `index.html`: the one screen.
- `app/build.mjs` writes the single offline file `app/dist/rift-suite.html`. Rebuild and commit it with every change under `app/data`, `app/src` or `app/assets`; CI compares them.
- Checks: `node --test app/tests/*.test.mjs`, `node --test app/tests/ui.browser.mjs` (Playwright), `node app/build.mjs --check`.
- Text limits, enforced by tests: pick screen 70 words, build and play 140 words, each play line 25 words.

## Working rules

- This repository is public by owner decision. Keep raw client screenshots, full in-game text, credentials and personal data out of Git. Public visibility is not a rights grant for third-party content: write advice in our own words, never copy a guide site's tables, and name the source of statistics.
- No scheduled or bulk collection from third-party sites unless their terms allow it.
- Mark what is unknown. Never invent win rates, test results or in-game checks.
- Before editing, inspect HEAD, upstream, `git status -sb -uall`, open PRs and active jobs. Preserve existing changes.
- Work on `dev/prematch-decision-intelligence` (draft [PR #5](https://github.com/khoa412729/Rift-suite/pull/5)). No force-push. Merging to `main` needs the owner's approval.
- Report to the owner in natural Vietnamese: what changed, what remains, what needs a decision.
