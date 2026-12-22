"""Check VFS prefixes and sizes on one already connected Android device."""

import collections
import json
import subprocess


PACKAGE = "com.riotgames.league.wildriftvn"
ROOT = f"/sdcard/Android/data/{PACKAGE}/files"
DIRECTORIES = ("Res/LData", "DynamicDownload/Res/LData", "DynamicDownload/Res/LVisi")


def check_directory(relative):
    commands = (
        f"set -e; cd {ROOT}/{relative}; "
        "for path in ./*.vfs; do "
        'test -f "$path" || continue; '
        'stat -c %s "$path"; od -An -v -N 16 -tx1 "$path"; '
        "done"
    )
    lines = subprocess.check_output(
        ["adb", "exec-out", commands], timeout=60, text=True
    ).splitlines()
    if len(lines) % 2:
        raise RuntimeError("Incomplete header stream")
    counts = collections.Counter()
    first_words = collections.Counter()
    for size, prefix in zip(lines[::2], lines[1::2]):
        header = bytes.fromhex(prefix)
        if len(header) != 16:
            counts["short_header"] += 1
            continue
        word, span, offset, length = (
            int.from_bytes(header[i:i + 4], "little") for i in range(0, 16, 4)
        )
        first_words[hex(word & 0xFFFF)] += 1
        counts["checked"] += 1
        counts["span_mod_16_is_4"] += span % 16 == 4
        counts["offset_and_size_match"] += span + 16 == offset <= int(size) == length
    return {"root": relative, "results": counts, "firstWordLow16": first_words}


def main():
    states = subprocess.check_output(["adb", "devices"], text=True, timeout=20).splitlines()
    if sum(line.endswith("\tdevice") for line in states) != 1:
        raise SystemExit("Expected one already connected ADB device")
    package_details = subprocess.check_output(
        ["adb", "shell", "dumpsys", "package", PACKAGE], text=True, timeout=20
    )
    version = next(line.strip().split("=", 1)[1] for line in package_details.splitlines()
                   if line.strip().startswith("versionName="))
    print(json.dumps({"adbConnected": True, "versionName": version}), flush=True)
    for directory in DIRECTORIES:
        print(json.dumps(check_directory(directory)), flush=True)


if __name__ == "__main__":
    main()
