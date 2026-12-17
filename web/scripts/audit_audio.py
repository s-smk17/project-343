#!/usr/bin/env python3
"""Verify the web guide's audio inventory. Requires ffmpeg and ffprobe on PATH."""
import json
import re
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
data = (ROOT / "web/js/stops.js").read_text(encoding="utf-8")
block = re.search(r"const STOPS = (\[[\s\S]*?\n\]);", data)
if not block:
    raise SystemExit("Cannot locate STOPS")
stops = json.loads(block.group(1))
point_ids = [p["num"] for p in stops]
if len(point_ids) != len(set(point_ids)):
    raise SystemExit("Duplicate point ID")
entries = [(p["num"], p["tracks"]) for p in stops if p["tracks"]]
mapped = [num for num, _ in entries]
if len(mapped) != len(set(mapped)):
    raise SystemExit("Duplicate STOP_AUDIO point ID")
if not set(mapped).issubset(point_ids):
    raise SystemExit("STOP_AUDIO contains unknown point ID")
for executable in ("ffmpeg", "ffprobe"):
    if not shutil.which(executable):
        raise SystemExit(f"Install {executable} first")

errors = []
warnings = []
checked = 0
for num, entry in entries:
    paths = [track["path"] for track in entry]
    if not paths:
        errors.append(f"{num}: empty track list")
    for relative in paths:
        path = ROOT / relative
        if not path.is_file() or path.stat().st_size < 1000:
            errors.append(f"{num}: missing or implausibly small: {relative}")
            continue
        try:
            probe = subprocess.run(
                ["ffprobe", "-v", "error", "-select_streams", "a:0",
                 "-show_entries", "stream=codec_name:format=duration",
                 "-of", "json", str(path)], capture_output=True, text=True,
                timeout=60, check=True)
            data = json.loads(probe.stdout)
            if not data.get("streams"):
                raise ValueError("no audio stream")
            duration = float(data["format"]["duration"])
            if not 0 < duration < float("inf"):
                raise ValueError("invalid duration")
            decode = subprocess.run(
                ["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", str(path),
                 "-map", "0:a:0", "-f", "null", "-"],
                capture_output=True, text=True, timeout=180, check=True)
            if decode.stderr.strip():
                raise ValueError(decode.stderr.strip())
            print(f"OK {num}: {duration:.1f} s | {relative}")
            checked += 1
            if duration < 5:
                warnings.append(f"{num}: short track ({duration:.1f} s), check for placeholder")
        except (ValueError, KeyError, subprocess.SubprocessError) as exc:
            detail = getattr(exc, "stderr", None) or str(exc)
            errors.append(f"{num}: {relative}: {detail.strip()}")
print("Unmapped points:", ", ".join(num for num in point_ids if num not in mapped) or "none")
for warning in warnings:
    print("WARNING:", warning)
for error in errors:
    print("ERROR:", error)
print(f"Decoded {checked} tracks; {len(errors)} errors; {len(warnings)} warnings.")
print("Listening and semantic verification are separate manual checks.")
raise SystemExit(1 if errors else 0)
