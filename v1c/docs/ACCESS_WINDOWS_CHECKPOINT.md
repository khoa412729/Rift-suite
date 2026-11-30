# Checkpoint 08 — Target access and disengage

Source review 2026-11-30, patch 7.3g-labelled WildRiftFire champion ability guides (Poppy, Rakan, Ezreal, Kassadin, Nocturne, Janna). Poppy W independently corroborated by Riot champion description https://wildrift.leagueoflegends.com/en-us/champions/poppy/. All six records cite their own patch-labelled source in claims.json; no exact pair collision or native gameplay test claimed.

| Ability | Typed mechanism | Source |
|---|---|---|
| Poppy W Steadfast Presence | conditional dash stop | https://www.wildriftfire.com/guide/poppy |
| Rakan W Grand Entrance | dash entry | https://www.wildriftfire.com/guide/rakan |
| Ezreal E Arcane Shift | blink | https://www.wildriftfire.com/guide/ezreal |
| Kassadin R Riftwalk | blink | https://www.wildriftfire.com/guide/kassadin |
| Nocturne R Paranoia recast | unstoppable during launch | https://www.wildriftfire.com/guide/nocturne |
| Janna R Monsoon | nearby knockback | https://www.wildriftfire.com/guide/janna |

Six E3 source-reviewed ability records; all inferred advice E2, two source records per relation, named abilities only, no effect on numerical rankings or item selection. No blanket immunity or guaranteed counter; preserve blink and unstoppable exceptions, scope grounding and post-arrival CC uncertainty, retain unrelated unknowns. Exception-first display up to three reviewed windows. Draft explanation, Build timing note, Game Plan threat conditions and export use same evaluator. Existing control-window system is unchanged. Fixed named independent expectations are specified in qa_access_windows.py; no assertion of empirical efficacy. Full CI pending. Existing exact parity tests are retained, no relaxed checks. No release.
