# DeltaReel

**Turn two CLI outputs into a 20-second release demo.**

Compare two runs, see what changed in stdout, stderr, or the exit status, and jump back to the source lines. Open the [offline review build](review/index.html) in Chrome or Edge to try a built-in example or load your own output. Export an offline share page or a 16-second video.

![DeltaReel review build showing the old and new outputs side by side](review/preview.png)

![A frame from a DeltaReel video showing the before and after exit statuses](review/video-preview.png)

This is an offline prototype and review build with no telemetry and no watermark. CLI commands are planned.

[Watch the original demo](demo/zero.mp4) · [Read the plan](PLAN.md) · [简体中文](#简体中文) · [MIT License](LICENSE)

## 简体中文

DeltaReel 将两版命令行运行记录做成可回查的变化对照。可以比较标准输出、标准错误和退出码，再导出离线网页或短视频。

## 体验评测版

下载仓库或克隆后，用 Chrome 或 Edge 打开 [review/index.html](review/index.html)。也可单独下载该 HTML 后离线打开。

1. 选择 bat、ripgrep 或 uv 的公开版本示例，点击「查看对应原文」。
2. 粘贴自己的两版输出，或打开 [JSON 测试数据](review/sample-pair.json)。
3. 保存可重新打开的工程，或导出所选差异的分享页和视频。

[评测指南](review/验收指南.md) · [已导出的 16 秒样片](review/sample-deltareel.mp4) · [公开版本案例](prototype/cases.html)

## 当前进度

评测版支持本地导入、差异选择、原文定位、工程重开和浏览器视频导出。已在 Windows Chrome 验证。用通俗语言解释变化、在证据变化时提示复核、接入测试快照和 CI，仍是后续开发目标。

| 目录或文件 | 内容 |
|---|---|
| [review/](review/) | 当前评测版、生成源码及浏览器验收脚本 |
| [prototype/](prototype/) | 初版交互原型、公开版本实跑数据及采集脚本 |
| [demo/](demo/) | 原创零值示例及可复现的视频脚本 |
| [research/](research/) | 调研、试用准备与记录 |
| [PLAN.md](PLAN.md)、[PROMPTS.md](PROMPTS.md) | 实施计划与制作提示词 |

## 本地构建

```sh
python review/build.py
```

构建生成单文件评测页，无运行时安装依赖。浏览器测试的运行环境和参数见[评测指南](review/验收指南.md)。
