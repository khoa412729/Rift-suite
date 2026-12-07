#!/usr/bin/env python3
"""Read frozen Strategy QA bytes from an immutable Suite archive commit.
Not a replacement for original Git history; never contact a source repository.
"""
import hashlib
import json
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
M = json.loads((ROOT / "migration/strategy-checkpoints.json").read_text(encoding="utf-8"))
ARCHIVE = M["archive_commit"]
EXPECTED = M["fixtures"]

def git(*args):
    return subprocess.run(["git", "-C", str(ROOT), *args], check=True,
                          stdout=subprocess.PIPE).stdout

def digest(data):
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()

def read(ref, path):
    key = ref + ":" + path
    expected = EXPECTED[key]
    data = git("show", ARCHIVE + ":checkpoints/strategy/" + ref + "/" + path)
    if digest(data) != expected:
        raise RuntimeError("Archived checkpoint blob mismatch: " + key)
    # Once original history is available, also confirm the original matches.
    exists = subprocess.run(["git", "-C", str(ROOT), "cat-file", "-e", ref + "^{commit}"],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if exists.returncode == 0 and git("show", key) != data:
        raise RuntimeError("Original checkpoint differs from archive: " + key)
    return data

if __name__ == "__main__":
    if sys.argv[1:] == ["--verify-all"]:
        for key in EXPECTED:
            ref, path = key.split(":", 1)
            read(ref, path)
        print(f"Verified {len(EXPECTED)} exact historical fixtures from Suite")
    elif len(sys.argv) == 3:
        sys.stdout.buffer.write(read(sys.argv[1], sys.argv[2]))
    else:
        raise SystemExit("usage: read_checkpoint.py --verify-all | COMMIT PATH")
