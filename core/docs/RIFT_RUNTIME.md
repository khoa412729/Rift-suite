# Rift workload runtime — v0.1 candidate

The existing ACC is the only scheduler/dispatcher. This is a finite, portable Python workload, not a second worker daemon or gameplay runtime. Run from an exact Rift Suite checkout:

```sh
cd core
python -m tools.rift_runtime --out out/rift-runtime.json
```

The command needs only Python 3.10+ and git; no AI API, token, Drive access or network. It reads the current Core backlog and original owner evidence once, builds the Map queue, executes explicitly reviewed conditional arithmetic on previously unused numeric pointers, and preserves incomplete source questions. Every successful job is checkpointed atomically in the requested receipt; the same input hashes, checkout HEAD and code hash permit replay, changed input invalidates it. A failed job leaves its error and does not prevent independent jobs. A nonzero exit means a job failed; PASS means execution, not research completion, gameplay acceptance, all-module CI or release. Receipt file is local trusted worker state; no external signature or remote identity claims.

GitHub: existing Suite core QA runs the workload and retains its receipt as an artifact, without changing normal tests. The checkout SHA is the actual tested checkout (may be a PR merge commit); use workflow head SHA separately for candidate CI attribution. No scheduled workflow, auto-merge or token write grant. ACC/POCO can call the same CLI in an authorized checkout and persist the receipt; registration, dispatch, live device recovery and cross-device transfer are not accepted yet. ACC production registry/scheduler untouched. POCO RDC offline at inventory; NOVA separate online identity; do not infer physical-device outage. Existing POCO mobile adapter contract is narrower than this workload.

No canonical evidence admission, new source discovery, arbitrary AI reasoning, raw screenshot export, main merge, Lab/Strategist sync or runtime scoring changes. Candidate results can be reviewed and integrated separately; do not mark the underlying source limits closed. Next: CI receipt readback, exact source-bound result acceptance, authorized ACC dispatch and POCO locked-screen execution; then extend operations based on evidence.
