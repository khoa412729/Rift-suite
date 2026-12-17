# M5 v0.2 — Core conditional on-hit sensitivity

Baseline 0597e5cccfca681cbdfad983c5c4161824e309fd. Internal research only, not production runtime activation. Run from yi-lab:
```
python -m yilab.build_optimizer examples/build_optimizer.json --conditional-core
```
The legacy command remains identical. The explicit experiment reads the reviewed Core documentary bridge, loads the inherited 7.3g base and replaces 14 supported owner-captured static fields (five components and BORK, when selected); all other model input fields retain individually declared inherited provenance. No silent patch upgrade. BORK owner formula is loaded in place (melee 9%, min 15, monster cap 100); flat magic on-hit coefficients for Wit's End, Terminus and Guinsoo are historical 7.3 publisher references and are not asserted current. Exact identity, source, field, unit, patch and mode checked. Source drift fails closed. No new duplicate data catalog.

Existing SimulationSession supports a generic optional bounded target-current-HP proc, with explicit pre-base/post-base sampling. The base packet always applies first and no proc follows lethal base. No recursion; no additional vamp; no Q proc; no implied global combat order. Both primary-only/pre-base and every landed strike/post-base models are reported separately with per-target proc HP damage, no claim of correct branch or true bounds. Fixed magic proc values use the existing generic dispatch, not named champion behavior. Candidate sorting remains independent per objective and branch. Omitted effects continue to be reported. No full 7.3h model; other item values remain inherited, and historical effects not carried forward as factual current. Guinsoo stack/extra attack dispatch, Terminus penetration/resistance, Death's Dance deferred damage, Spellblade, crit, rune and spell remain open. No current legality or release. No HTML, scoring, pins, Core ledger or other modules changed.

QA covers source retrieval, owner field conversions, branch sensitivity, replay determinism, legacy output equality, cap and sampling, and invalid input. Rollback: revert candidate commit only.
