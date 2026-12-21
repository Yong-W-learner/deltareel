"""Time the local Git text baseline on the same three input pairs."""
import json
import statistics
import subprocess
import tempfile
import time
from pathlib import Path

root = Path(__file__).resolve().parents[1]
pairs = json.loads((root / "prototype/fixtures.json").read_text(encoding="utf-8"))
with tempfile.TemporaryDirectory() as folder:
    for name, pair in pairs.items():
        paths = [Path(folder) / (side + ".txt") for side in ("before", "after")]
        for path, run in zip(paths, pair.values()):
            path.write_text(
                "EXIT " + str(run["exit"]) + "\nSTDOUT\n" + run["stdout"]
                + "STDERR\n" + run["stderr"], encoding="utf-8")
        samples = []
        for _ in range(7):
            start = time.perf_counter()
            result = subprocess.run(["git", "--no-pager", "-c", "color.ui=never",
                                     "diff", "--no-index", "--", *paths], capture_output=True)
            samples.append((time.perf_counter()-start)*1000)
            assert result.returncode == 1, result.stderr
        print(name, f"median {statistics.median(samples):.1f} ms",
              f"({min(samples):.1f}–{max(samples):.1f} ms)")
        print("\n".join(line for line in result.stdout.decode().splitlines()
                        if line.startswith(("+","-")) and not line.startswith(("+++","---"))))

