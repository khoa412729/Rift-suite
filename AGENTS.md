# Rift Suite

Rift Suite is one product: a Wild Rift champion-select helper. It answers three questions in 30–60 seconds: whom to pick or ban, what to build, and how to play this match.

Codex and Claude Code are equal technical peers within the owner's task. The owner switches turns manually. Follow [shared guidance](https://github.com/khoa412729/Fundamentals/blob/main/AGENTS.md) and [handover](https://github.com/khoa412729/Fundamentals/blob/main/agent-harness/operational/PORTFOLIO.md#5-handover--resume-protocol) from current Fundamentals main. If the hub is unavailable, continue independent work with verified local evidence.

## Owner decisions (2026-12-24)

- Purpose (2026-12-25): a pre-match companion. Before each match the owner gets advice tailored to the team compositions, the draft, the matchup and the game plan, as if it were AI-powered, while staying one offline HTML file.
- Three layers inside the one app (2026-12-25): Core is raw knowledge gathered from sources (`app/data`), Lab is where those pieces of knowledge interact (`lab.js`), Strategist is the interface the owner uses before a match. They are layers, not products; the retired modules stay retired.
- The yardstick is tailoring: a line that reads the same in every match is not good enough. Three owner examples are pinned as tests in `app/tests/lab.test.mjs`: Rammus picked first into three magic damage dealers and an assassin, Jarvan IV when ahead and when behind, Master Yi in the Baron lane against Vayne.
- Only Strategist stays, and it is now the whole Rift Suite. Core, Laboratory and Yi Lab are retired. Their last state is the branch `archive/before-strategist-only`; read from it when an ability note or item description is useful, and do not bring the modules back.
- This replaces the earlier Core-first order, the Strategist freeze and every roadmap that depended on them.
- The product was redesigned from scratch and lives in `app/` (design approved 2026-12-25, in `docs/superpowers/specs/`). The previous app is on the archive branch.
- The single-screen version was judged worse than the previous app. The previous app's architecture is the base: four pages, turn-by-turn draft, full match plan. Keep its features by default and list any drop with a reason (2026-12-25).
- Its two big gaps must stay fixed: suggestions for every draft situation and team composition, and updating data from patch notes inside the app (2026-12-25).
- Keep the old app's procedure; its only fault was one long crammed page. Every page is split into steps (owner decision, 2026-12-25): set-up, ban, pick; then the pre-match summary, a page of its own; then build (order, runes and skills, swaps); then plan (phases, opponents, both teams, state of the game). Bans are recorded per team, up to five each, but the player bans exactly one champion (owner decision, 2026-12-25): the ban step recommends one champion for the player, plus two fallbacks in case it is already banned. Teammates' and enemy bans are only recorded, never recommended.
- Judge every screen as a real player in champion select (owner request, 2026-12-25): complete, clear and short. Real browsers leave far less room than the phone's nominal size, so check 393×727, 390×664 and 360×616 upright and 802×293 and 750×342 sideways: the button to the next step is always in view, results stay above the keyboard, and the pre-match summary shows its four parts without scrolling at 393×727.
- Navigation follows the match (2026-12-25): the page bar runs draft, pre-match, build, plan. Data upkeep happens between matches, so on narrow screens it opens from set-up instead of taking a place on the bar. Each draft step ends in the same always-visible next button. No step shares a page's name. Changing page always returns to the player's own champion; only an explicit "view build" carries another champion along, with a button back.
- Advice that reads the same in every match, or repeats a number already on screen, is left out. A rune or spell that differs from the default says which opponent caused it.
- All text in the app is written Vietnamese, not spoken (owner decision, 2026-12-25): short formal sentences and one term per idea (đội ta, đội địch, tướng đỡ đòn, chiêu cơ động, cấu rỉa, áp sát, trang bị). `app/tests/wording.test.mjs` rejects the spoken words found so far; extend it when a new one appears.
- Advice must hold for any ten champions, including absurd teams such as five juggernauts (owner request, 2026-12-25). `team.js` first checks for a lopsided team (`SHAPES`), then falls back to the eight usual styles. A line may only mention something that is really in the match, and two lines of one plan may not contradict each other; `app/tests/odd.test.mjs` checks both on 2,500 drafts. When a line gains a new claim, add the claim to that test.
- Advice must fit the lane being played: only the jungler is told to use Smite, and a champion that also plays a lane gets no jungle-only early tip.
- The product is one HTML file that runs offline. Do not host it on a website or add anything that needs the network (2026-12-25).
- A second build uses Claude (owner request, 2026-12-25): the same Strategist interface as a private claude.ai artifact, where Claude writes the picks, bans, summary, item order and plan for the match. It is an interface to tap, not a chat: champions are picked from a portrait grid or read from a champion-select screenshot, follow-up questions are ready-made buttons, and typing is optional but always available: the name field, the full champion grid and the screenshot button stand together, each labelled with what it opens. The offline file stays offline and must not change behaviour because of it.
- In the AI build the rule-based result is always on screen first and stays when Claude is unavailable. Claude is called only on a tap, once per tap, and never retried by code. Its text is checked before use (real champions still available, items from our data, one pair of boots, one item per group) and escaped, never treated as markup.
- Add information only when it changes a piece of advice. Damage tables, prices, formulas and combination catalogues are out of scope.
- In-game testing stays deferred (2026-12-10). Do not ask the owner for routine in-game checks.
- Public community sources may be used for research as minimal facts in our own words, within each site's terms (2026-12-10).
- The owner's in-game captures are the best source for the version they were taken on. A later official Riot change overrides them.

## Layout

- `app/data/abilities.json`: what each ability does, one line of facts per champion (`Q: "stun shot long"`), no numbers. The vocabulary is the `WORDS` set in `lab.test.mjs`. Lab reads only this file and the champion tags, and stays silent about a champion that has no entry.
- `app/data/*.json`: champions, builds, items, runes, spells, counters, synergies, lane tips (`duels`), Tencent ids (`heroes`), recent patches, win rates (`meta`). Edited by hand; these files are the source of truth.
- Pure functions in `app/src/`: `base.js` shared helpers, `patch.js` reads pasted patch notes and win rates and layers user updates over the data, `team.js` reads a team composition, `lab.js` lets two or more champions' abilities interact (who answers what, combos, lane matchups, off-lane play, when a pick runs into trouble), `pick.js` suggests picks and bans per turn, `draft.js` holds the draft state, `build.js`, `play.js`.
- Screen in `app/src/`: `view.js` returns HTML strings, `ui.js` owns state and events, `style.css`, `index.html`.
- AI build only: `ask.js` (pure) turns Core and Lab conclusions into the prompts and reads the answers back; `ai.js` calls Claude through `claude.use('sample')` and hooks into `ui.js` through the `mount` argument of `start`; `ai.css`. `node app/build.mjs --ai` writes `app/dist/rift-strat-ai.html`, which is not committed. Publish that file as the artifact's `index.html` with the capabilities `{sample: {images: true}, ui: {claims: "all"}}`. File backup is left out there because the claude.ai frame blocks downloads.
- `counters.json`: every champion has at least two counters, one of them met in the same lane (tested). The direction may be checked against published matchup win rates, but the reason must come from the abilities and stay around nine words. Leave out a matchup the numbers contradict.
- One ability is promised to one opponent per plan, whether it belongs to the player or to an ally. `makeBuild` takes a mode: `match`, `ahead`, `behind`, `base` or `alt`; the first item, boots, runes and spells stay the same between `match`, `ahead` and `behind`.
- Champion `tags` drive every suggestion, so check them against what the ability really does. The evidence is one note per ability on the archive branch: `git show origin/archive/before-strategist-only:core/knowledge/champion_mechanics.json` (version 7.3h, `updates` holds 7.3i). `cc` means a hard crowd control the champion can land alone, `leap` a dash that carries it into a fight, `ranged` a ranged basic attack, `stopsCC` an ability that blocks or removes crowd control.
- `app/build.mjs` accepts only single-line `import {…} from './x.js';` and `export const|function`, with modules in dependency order.
- `app/build.mjs` writes the single offline file `app/dist/rift-suite.html`. Rebuild and commit it with every change under `app/data`, `app/src` or `app/assets`; CI compares them.
- Checks: `node --test app/tests/*.test.mjs`, `node --test app/tests/ui.browser.mjs app/tests/ai.browser.mjs` (Playwright; Claude is a fake in `fake-claude.mjs`), `node app/build.mjs --check`.
- Run the browser tests with `BROWSER_CHANNEL=chromium` as well: the full browser has gestures, such as swiping back, that the headless shell lacks.
- Text limits, enforced by tests: every advice line 25 words; the four main play lines plus the build 140 words.
- `node app/tools/read-patch.mjs URL` adds a Riot patch page to `app/data/patches.json`. Store only names and direction, never the page text.

## Working rules

- This repository is public by owner decision. Keep raw client screenshots, full in-game text, credentials and personal data out of Git. Public visibility is not a rights grant for third-party content: write advice in our own words, never copy a guide site's tables, and name the source of statistics.
- No scheduled or bulk collection from third-party sites unless their terms allow it.
- Mark what is unknown. Never invent win rates, test results or in-game checks.
- Before editing, inspect HEAD, upstream, `git status -sb -uall`, open PRs and active jobs. Preserve existing changes.
- Work on `dev/prematch-decision-intelligence` and open a pull request to `main`. No force-push. Merging to `main` needs the owner's approval.
- Report to the owner in natural Vietnamese: what changed, what remains, what needs a decision.
