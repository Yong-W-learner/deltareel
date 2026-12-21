"""Build the standalone review page around the existing player."""
from pathlib import Path

root = Path(__file__).resolve().parent
base = (root.parent / "prototype/index.html").read_text(encoding="utf-8")
panel = (root / "panel.html").read_text(encoding="utf-8")
logic = (root / "review.js").read_text(encoding="utf-8")
assert "</script" not in logic.lower()

def replace(old, new):
    global base
    assert base.count(old) == 1, old
    base = base.replace(old, new, 1)

replace("<title>DeltaReel · CLI 变更对照</title>", "<title>DeltaReel · 评测版</title>")
replace("<small>离线交互原型</small>", "<small>离线评测版</small>")
replace('<a href="#inputs">替换为我的输出</a>', '<a href="#inputs">使用自己的输出</a>')
replace('<p id="status" role="status"></p>', panel)
replace('<button id="save">导出所选变化 JSON</button>', '<button id="save">下载差异 JSON</button>')
replace('<div id="editors" class="grid"></div>',
        '<label for="work-title">演示标题（可选）</label>\n'
        '<input id="work-title" type="text" maxlength="100" placeholder="例如：帮助命令的退出码修复">\n'
        '<div id="editors" class="grid"></div>')
replace("  $('title').textContent=step===0", "  $('title').textContent=(step===0 && pair.title) ? pair.title : step===0")
replace("</script></body></html>", "</script>\n<script>\n" + logic + "\n</script></body></html>")
replace('function loadExample(key) {\n  for', 'function loadExample(key) {\n  if ($("work-title")) $("work-title").value = "";\n  for')
replace('    const data={origin,key,meta};',
        '    const title=$("work-title").value.trim();\n'
        '    const data={origin,key,meta,title};')
replace('</body>', '<style>\n' + (root/'review.css').read_text(encoding='utf-8') + '\n</style></body>')
(root / 'index.html').write_text(base, encoding='utf-8')

