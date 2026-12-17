"""Stable JSON identities; keep the historical Unicode and review ASCII contracts separate."""
import hashlib
import json


def canonical(value, *, ensure_ascii=False):
    return json.dumps(value, sort_keys=True, separators=(",", ":"),
                      allow_nan=False, ensure_ascii=ensure_ascii)


def digest(value, *, ensure_ascii=False):
    return hashlib.sha256(canonical(value, ensure_ascii=ensure_ascii).encode()).hexdigest()
