# DeltaReel 离线原型

直接打开[案例入口](cases.html)或 [index.html](index.html)。页面自带三组原创示例和三组公开项目的版本复现，无需安装、服务器或网络。案例入口提供中文、英文直达链接。

1. 选择「零值被替换」「错误定位」或「仅退出码变化」。
2. 点击播放，或直接跳到四个镜头。点击「查看对应原文」可展开高亮行。
3. 点击「替换为我的输出」，粘贴旧版、新版的 stdout 或 stderr。命令和退出码可选。点击「对比输出」，再选择要展示的变化。
4. 「导出所选变化 JSON」保存当前观察、两侧对应行及退出状态。导出文件可在文本编辑器查看。

### 当前能力范围

自定义输出框最多 16,000 字符、300 行。支持 CRLF 和可选 ANSI 颜色过滤，行引用指向规范化后的可见文本。其他终端控制字符会提示转为纯文本。命令会作为文本显示，命令相同也只代表提供的命令文本相同。空退出码为未知。播放器展示观察值，作者对原理的说明保存在 [首例事实核对](../research/zero-facts.json)。工程重新导入、通用 MP4 导出和快照适配属于后续工作。

### 验证

Windows Chrome 实测通过直接打开离线文件、三组夹具、自动播放与暂停、镜头跳转、证据行点击、下载内容解析、两处差异切换、空结果、超限提示、HTML 字符按文本显示及 360 px 窄屏。页面在测试中没有 HTTP 请求和 JavaScript 页面错误。[自动化检查](check.cjs)

更新夹具需要 Python 与 Node。运行 `python prototype/build.py`。验收脚本需要 playwright-core 及 Chromium 系浏览器。安装至独立目录后，`DELTAREEL_PLAYWRIGHT` 可以指向该模块，`DELTAREEL_CHROME` 可以指向浏览器路径。运行 `node prototype/check.cjs`。

公开案例的数据来自六个官方 Windows x86-64 发布资产，程序版本、运行参数、二进制 SHA-256 及两份标准流均记录在 [public-fixtures.json](public-fixtures.json)。在隔离目录准备对应版本文件，按 [capture_public.py](capture_public.py) 的版本列表和程序命名运行采集，然后执行构建。可以单独分享 [bat 静态图](bat-preview.png)、[ripgrep 静态图](ripgrep-preview.png) 或 [uv 静态图](uv-preview.png)。

