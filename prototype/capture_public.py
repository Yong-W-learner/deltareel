"""Capture published Windows binaries against small, local inputs."""
import argparse
import hashlib
import json
import os
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CASES = {
    "bat": {
        "label": "bat · 帮助命令退出码",
        "versions": ["v0.26.1", "v0.27.0"],
        "repo": "sharkdp/bat",
        "source": "https://github.com/sharkdp/bat/pull/3837",
        "argv": ["bat", "cache", "--help"],
        "title": "同一个帮助命令，退出码从 2 变为 0",
    },
    "ripgrep": {
        "label": "ripgrep · 匹配与上下文",
        "versions": ["15.2.0", "16.0.0"],
        "repo": "BurntSushi/ripgrep",
        "source": "https://github.com/BurntSushi/ripgrep/issues/3593",
        "argv": ["rg", "--no-config", "--color", "never", "-n", "-v", "-m", "2", "-A", "1", r"\Afoo", "h.log"],
        "title": "只请求两条匹配，旧版却打印了六行",
    },
    "uv": {
        "label": "uv · 帮助不再显示无效选项",
        "versions": ["0.13.16", "0.13.17"],
        "repo": "astral-sh/uv",
        "source": "https://github.com/astral-sh/uv/pull/23951",
        "argv": ["uv", "--no-config", "pip", "install", "--help"],
        "title": "帮助里少了哪个选项？",
    },
}

def run_case(case, binaries, cwd):
    argv = case["argv"]
    tool = argv[0]
    env = {key: value for key, value in os.environ.items()
           if not key.startswith(("BAT_", "RIPGREP_", "UV_", "CLICOLOR"))}
    env.update({"NO_COLOR": "1", "PAGER": "", "BAT_PAGER": "never",
                "BAT_CONFIG_DIR": str(cwd / "bat-config")})
    records = {"meta": {**case, "evidence": "official-binary-reproduction",
                        "platform": "Windows x86_64", "release": "https://github.com/"
                        + case["repo"] + "/releases/tag/" + case["versions"][1]}}
    for side, version in zip(("before", "after"), case["versions"]):
        executable = binaries / f"{tool}-{version}" / f"{tool}.exe"
        command = [str(executable), *argv[1:]]
        version_output = subprocess.check_output([command[0], "--version"], cwd=cwd, env=env,
                                                 timeout=10).decode("utf-8").splitlines()[0]
        assert version.lstrip("v") in version_output, version_output
        result = subprocess.run(command, capture_output=True, cwd=cwd, env=env, timeout=15)
        records[side] = {
            "argv": argv, "version": version, "version_output": version_output,
            "sha256": hashlib.sha256(executable.read_bytes()).hexdigest(),
            "stdout": result.stdout.decode("utf-8").replace("\r\n", "\n"),
            "stderr": result.stderr.decode("utf-8").replace("\r\n", "\n"),
            "exit": result.returncode,
        }
    return records

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("binaries", type=Path, help="Directories named rg-16.0.0, bat-v0.27.0, etc.")
    args = parser.parse_args()
    records = {}
    with tempfile.TemporaryDirectory() as directory:
        cwd = Path(directory)
        (cwd / "h.log").write_bytes(b"a\nb\nfoo\nc\nfoo\nd\n")
        for key, case in CASES.items():
            records[key] = run_case(case, args.binaries.resolve(), cwd)
    assert [records["bat"][s]["exit"] for s in ("before","after")] == [2,0]
    assert "unexpected argument" in records["bat"]["before"]["stderr"]
    assert "Print help" in records["bat"]["after"]["stdout"]
    assert records["ripgrep"]["before"]["stdout"] == "1:a\n2:b\n3:foo\n4:c\n5:foo\n6:d\n"
    assert records["ripgrep"]["after"]["stdout"] == "1:a\n2:b\n3-foo\n"
    assert "--upgrade-group" in records["uv"]["before"]["stdout"]
    assert "--upgrade-group" not in records["uv"]["after"]["stdout"]
    assert all(records["uv"][side]["exit"] == 0 for side in ("before","after"))
    (ROOT / "public-fixtures.json").write_text(json.dumps(records, ensure_ascii=False, indent=2)+"\n",
                                               encoding="utf-8")
    for key, case in records.items():
        for side in ("before","after"):
            run = case[side]
            print(key,side,run["version_output"],"exit",run["exit"],
                  "stdout characters",len(run["stdout"]),"stderr characters",len(run["stderr"]))

if __name__ == "__main__":
    main()

