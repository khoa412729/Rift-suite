"""Reconstruct the two large, losslessly sharded historical artifacts and verify the original manifest."""
from pathlib import Path
import gzip, hashlib, json
ROOT = Path(__file__).resolve().parents[1]
for entry in json.loads((ROOT/'archives/index.json').read_text()):
    payload = b''.join((ROOT/p).read_bytes() for p in entry['parts'])
    if entry['encoding'] == 'gzip':
        payload = gzip.decompress(payload)
    if len(payload) != entry['bytes'] or hashlib.sha256(payload).hexdigest() != entry['sha256']:
        raise SystemExit(f"Archive integrity failure: {entry['target']}")
    target = ROOT/entry['target']
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.exists() and target.read_bytes() != payload:
        raise SystemExit(f"Refusing to overwrite differing archive: {target}")
    target.write_bytes(payload)
    print(f"Restored {entry['target']}")
manifest = json.loads((ROOT/'manifest.json').read_text())['files']
for name, info in manifest.items():
    payload = (ROOT/name).read_bytes()
    if len(payload) != info['bytes'] or hashlib.sha256(payload).hexdigest() != info['sha256']:
        raise SystemExit(f"Original snapshot mismatch: {name}")
print(f"Original checkpoint manifest verified: {len(manifest)}/{len(manifest)}")
