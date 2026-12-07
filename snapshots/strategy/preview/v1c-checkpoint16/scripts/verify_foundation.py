"""Fixed foundation hash gate; not a semantic or native QA test."""
from pathlib import Path
import hashlib
ROOT=Path(__file__).resolve().parents[1]
EXPECTED={'v1c/src/core_data.js': 'c52fa2c3ca88bcd9ba10245c1284398e7bb1c35625ba3a9c363796032884e644', 'v1c/src/core_engine.js': '26e5f27f29a9eed2a0748ecd32eece2c4713fa4e4fcc5190122c2a8c5dc5f188', 'Rift_Strategist_v1b_DQ.html': '0b3039f20119642ee9a808fe3a1b1cfc30f0dbe1996535da49b93a1b3e9ccffd', 'baseline/Rift_Strat_Data_Pack_7_3g_v11_0_1.json': '0bad5f929c25a2d8f65723747e529e2b5488f9ab19d3c0525b5f2aceeacb7b6f', 'data/Rift_Strat_Data_Pack_7_3g_v11_0_6.json': '7f86e07d1a9d5a008c02889da6c44fce4b8598ba0d6ffd18373fad8787fd01ed', 'data/Rift_Strategic_Evidence_7_3g_v11_0_4.json': 'd6eef6735756b74f97b183a6e935c900e2ca6f57d9565c23aa078fed910f0195', 'data/Rift_Strategic_Knowledge_7_3g_v11_0_6.json': 'd48f1ed8fe0338236c95795636ae8bfb7c47c76f109392fa15982a35e510eb1e'}
for name,digest in EXPECTED.items():
    actual=hashlib.sha256((ROOT/name).read_bytes()).hexdigest()
    if actual!=digest: raise SystemExit(f"Protected file changed: {name}: {actual}")
print(f"Protected hashes verified: {len(EXPECTED)}")
