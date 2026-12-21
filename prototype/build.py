"""Refresh the three real execution fixtures embedded in the offline prototype."""
import json
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FIXTURES = {
    "zero": {
        side: (ROOT.parent / "demo" / (side + ".cjs")).read_text(encoding="utf-8")
        for side in ("before", "after")
    },
    "diagnostic": {
        "before": "console.error('Invalid config'); process.exitCode = 1;",
        "after": """const lines = require('node:fs').readFileSync('demo.conf','utf8').split('\\n');
const line = lines.findIndex(value => value && !value.includes('='));
if (line >= 0) {
  console.error('demo.conf:' + (line + 1) + ':1: expected key=value');
  process.exitCode = 1;
}""",
    },
    "exit": {
        "before": "console.log('validation failed');",
        "after": "console.log('validation failed'); process.exitCode = 1;",
    },
}
ARGS = {"zero": ["0"], "diagnostic": [], "exit": []}
records = {}
with tempfile.TemporaryDirectory() as directory:
    folder = Path(directory)
    (folder / "demo.conf").write_text("port=80\ninvalid\n", encoding="utf-8")
    for key, sources in FIXTURES.items():
        records[key] = {}
        for side, source in sources.items():
            script = key + ".cjs"
            (folder / script).write_text(source, encoding="utf-8")
            argv = ["node", script, *ARGS[key]]
            run = subprocess.run(argv, cwd=folder, capture_output=True, text=True,
                                 encoding="utf-8", check=False, timeout=5)
            records[key][side] = {"argv": argv, "stdout": run.stdout, "stderr": run.stderr,
                                  "exit": run.returncode}
assert records["zero"]["before"]["stdout"] == "limit = 10\n"
assert records["zero"]["after"]["stdout"] == "limit = 0\n"
assert [records["diagnostic"][side]["exit"] for side in ("before","after")] == [1,1]
assert records["diagnostic"]["after"]["stderr"] == "demo.conf:2:1: expected key=value\n"
assert [records["exit"][side]["exit"] for side in ("before","after")] == [0,1]
assert records["exit"]["before"]["stdout"] == records["exit"]["after"]["stdout"]

public_path = ROOT / "public-fixtures.json"
embedded = {**records}
if public_path.exists():
    embedded.update(json.loads(public_path.read_text(encoding="utf-8")))
encoded = json.dumps(embedded, ensure_ascii=True, separators=(",", ":")).replace("<", "\\u003c")
page = ROOT / "index.html"
html = page.read_text(encoding="utf-8")
start = '<script id="fixtures" type="application/json">'
head, rest = html.split(start, 1)
_, tail = rest.split("</script>", 1)
page.write_text(head + start + encoded + "</script>" + tail, encoding="utf-8")
(ROOT / "fixtures.json").write_text(json.dumps(records, indent=2) + "\n", encoding="utf-8")

