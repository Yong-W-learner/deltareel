# DeltaReel

**Turn two CLI outputs into a 20-second release demo.**

See what changed, inspect the original output, and export a comparison people can understand.

[![DeltaReel compares bat cache --help on Windows. Version 0.26.1 exits with 2, and version 0.27.0 displays help and exits with 0.](docs/assets/homepage.png)](review/sample-deltareel.mp4)

[**Try the offline build**](review/index.html) · [Watch the 16-second demo](review/sample-deltareel.mp4) · [Browse examples](prototype/cases.html) · [简体中文](#简体中文) · [MIT License](LICENSE)

Download `review/index.html`, then open it in Chrome or Edge. It works offline without an account, telemetry, or a watermark. The current build runs in the browser. CLI commands are planned in [PLAN.md](PLAN.md).

## How it works

| Bring two runs | Inspect one change | Share the result |
|---|---|---|
| Paste old and new stdout, stderr, or exit codes. You can also import [a JSON pair](review/sample-pair.json). | Pick a difference and jump back to its original lines. | Export a standalone HTML page or a short video. Save an editable project to reuse later. |

<details>
<summary>See the actual editor and video output</summary>

![DeltaReel editor showing the old and new CLI output](review/preview.png)

![Frame from the exported video showing both exit statuses](review/video-preview.png)

</details>

## 简体中文

**同一条命令，两版结果哪里变了？** DeltaReel 把运行记录变成能回查原文的对照。首图来自官方 Windows 版本实跑。旧版 `bat cache --help` 报参数错误，新版正常显示帮助。

1. 下载 [review/index.html](review/index.html)，用 Chrome 或 Edge 打开。
2. 先看 [bat、ripgrep、uv 三个案例](prototype/cases.html)，或载入[测试 JSON](review/sample-pair.json)。
3. 点「查看对应原文」核对变化，再保存工程，或导出分享页和视频。

[评测指南](review/验收指南.md) · [原创样片](demo/zero.mp4) · [实施计划](PLAN.md) · [制作提示词](PROMPTS.md)

### 本地开发

```sh
python prototype/build.py
python review/build.py
```

[review/](review/) 是现有评测版，[prototype/](prototype/) 保存初版原型和公开版本实跑数据，[research/](research/) 保存产品调研。欢迎提交 Issue 或 PR，尤其是可以用两份脱敏运行记录重现的变化。每份记录附上版本、命令、输出和退出码，便于复核。
