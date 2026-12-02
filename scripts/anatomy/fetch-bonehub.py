import concurrent.futures
import hashlib
import json
from pathlib import Path
import time
import urllib.request

root = Path(__file__).resolve().parents[2]
config = json.loads((root / "scripts/anatomy/bonehub-source.json").read_text())
destination = root / "assets/anatomy-raw/bonehub-female"
destination.mkdir(parents=True, exist_ok=True)
base = f"https://huggingface.co/datasets/{config['repository']}/resolve/{config['revision']}/"


def download(item):
    target = destination / Path(item["path"]).name
    for attempt in range(4):
        try:
            if target.exists() and hashlib.sha256(target.read_bytes()).hexdigest() == item["sha256"]:
                return
            with urllib.request.urlopen(base + item["path"], timeout=90) as response:
                data = response.read()
            if len(data) != item["bytes"] or hashlib.sha256(data).hexdigest() != item["sha256"]:
                raise ValueError(f"Source checksum mismatch: {item['path']}")
            target.write_bytes(data)
            return
        except Exception:
            if attempt == 3:
                raise
            time.sleep(2)


with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    list(pool.map(download, config["files"]))
for remote, local in [
    ("README.md", "README.md"),
    ("visible_human_3d_models/CT/Mesh/README.md", "mesh-export.md"),
    ("visible_human_3d_models/CT/metadata.json", "metadata.json"),
]:
    with urllib.request.urlopen(base + remote, timeout=90) as response:
        (destination / local).write_bytes(response.read())
print(f"Verified {len(config['files'])} female bone meshes at {config['revision']}")
