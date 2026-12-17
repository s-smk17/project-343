#!/usr/bin/env python3
"""Non-destructive candidate optimization. Never overwrites or publishes original files."""
import csv
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
stops = json.loads(re.search(r"const STOPS = (\[[\s\S]*?\n\]);", (ROOT / "web/js/stops.js").read_text(encoding="utf-8")).group(1))
out = Path(tempfile.mkdtemp(prefix="343e-media-"))
rows = []
assets = sorted({t["path"] for p in stops for t in p["tracks"]} | {"pic/"+t["file"] for p in stops for t in p["photos"]})
for rel in assets:
    src = ROOT / rel
    dst = out / rel
    dst.parent.mkdir(parents=True, exist_ok=True)
    args = ["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(src), "-map_metadata", "-1"]
    if src.suffix.lower() == ".mp3":
        # No additional lossy audio encoding.
        args += ["-map", "0:a:0", "-c:a", "copy"]
    else:
        args += ["-frames:v", "1", "-vf", "scale=w='min(1600,iw)':h='min(1600,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2", "-q:v", "3"]
    result = subprocess.run(args + [str(dst)], capture_output=True, timeout=120)
    if result.returncode or not dst.exists() or dst.stat().st_size >= src.stat().st_size:
        shutil.copy2(src, dst)
    # Accept a remux only when the decoded audio is byte-identical.
    if src.suffix.lower() == ".mp3" and dst.stat().st_size < src.stat().st_size:
        def pcm_hash(path):
            return subprocess.run(["ffmpeg","-nostdin","-v","error","-i",str(path),"-map","0:a:0","-c:a","pcm_s16le","-f","hash","-hash","sha256","-"], capture_output=True, check=True, timeout=180).stdout
        if pcm_hash(src) != pcm_hash(dst):
            shutil.copy2(src, dst)
    rows.append((rel,src.stat().st_size,dst.stat().st_size))
with (out / "report.csv").open("w",encoding="utf-8",newline="") as file:
    writer=csv.writer(file)
    writer.writerow(["path","original_bytes","candidate_bytes"])
    writer.writerows(rows)
print("Local candidates:",out)
print("Original:",sum(r[1] for r in rows),"Candidate:",sum(r[2] for r in rows))
print("Review quality and permissions before manually applying candidates.")
if "--check-only" in __import__("sys").argv:
    shutil.rmtree(out)
