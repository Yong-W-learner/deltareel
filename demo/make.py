"""Render the concept film with Node, Pillow and imageio-ffmpeg."""
import functools
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import warnings
from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg as ff
root=Path(__file__).resolve().parent
runs={}
with tempfile.TemporaryDirectory() as folder:
    for tag,op in [('before','||'),('after','??')]:
        src=f'const limit = Number(process.argv[2]) {op} 10;\nconsole.log("limit =", limit);\n'
        (root/(tag+'.cjs')).write_text(src)
        (Path(folder)/'limit.cjs').write_text(src)
        argv=['node','limit.cjs','0']
        r=subprocess.run(argv,cwd=folder,capture_output=True,text=True)
        runs[tag]=dict(argv=argv,stdout=r.stdout,stderr=r.stderr,exit=r.returncode,source=tag+'.cjs')
(root/'runs.json').write_text(json.dumps(runs,indent=2))
a,b=runs.values()
assert (a['stdout'],b['stdout'],a['exit'],b['exit'])==('limit = 10\n','limit = 0\n',0,0)
@functools.lru_cache(None)
def font(size, monospace=False):
    windows = Path(os.environ.get('WINDIR', 'C:/Windows')) / 'Fonts'
    if sys.platform == 'win32':
        candidates = [windows / 'consolab.ttf', windows / 'courbd.ttf'] if monospace else [
            windows / 'msyhbd.ttc', windows / 'msyh.ttc', windows / 'simhei.ttf']
    elif sys.platform == 'darwin':
        candidates = [
            '/System/Library/Fonts/Menlo.ttc',
            '/System/Library/Fonts/Monaco.ttf',
        ] if monospace else [
            '/System/Library/Fonts/PingFang.ttc',
            '/System/Library/Fonts/STHeiti Medium.ttc',
            '/Library/Fonts/Arial Unicode.ttf',
        ]
    else:
        candidates = [
            '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf',
            '/usr/share/fonts/dejavu-sans-mono-fonts/DejaVuSansMono-Bold.ttf',
            'DejaVuSansMono-Bold.ttf',
        ] if monospace else [
            '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',
            '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',
            '/usr/share/fonts/noto-cjk/NotoSansCJK-Regular.ttc',
            '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
            'DejaVuSans-Bold.ttf',
        ]
    for candidate in candidates:
        try:
            return ImageFont.truetype(str(candidate), size)
        except OSError:
            continue
    role = 'monospace' if monospace else 'caption'
    warnings.warn(f'No {role} font found. Using Pillow\'s default font. '
                  'Install Noto Sans CJK for readable Chinese text.', RuntimeWarning)
    try:
        return ImageFont.load_default(size=size)
    except TypeError:
        return ImageFont.load_default()
ink='#171914'
green='#bffc60'
def label(x,y,s,n,color=ink,monospace=False):
    face = font(n, monospace)
    try:
        d.text((x,y),s,font=face,fill=color,anchor='lt')
    except UnicodeEncodeError:
        # Older Pillow bitmap defaults accept only Latin-1.
        d.text((x,y),s.encode('latin-1','replace').decode('latin-1'),font=face,fill=color)
def mono(x,y,s,n,color=ink):
    label(x,y,s,n,color,monospace=True)
def ease(x):
    return 1-(1-max(0,min(1,x)))**3
w=ff.write_frames(str(root/'zero.mp4'),(1280,720),fps=24,codec='libx264',quality=8,macro_block_size=1)
w.send(None)
for i in range(384):
    t=i/24
    im=Image.new('RGB',(1280,720),'#f6f5ed')
    d=ImageDraw.Draw(im)
    mono(72,52,'DELTA  /  REEL',26)
    label(959,50,'原创示例    /    实跑记录',22)
    d.line((72,100,1208,100),ink,2)
    k=int(t>=4)+int(t>=9)+int(t>=13)
    y=round(25*(1-ease((t-[0,4,9,13][k])*3)))
    label(70,143+y,['传入 0，为什么得到 10？','同一条命令，两次运行','默认值是怎么选出来的？','两次都成功退出，结果却不同'][k],64)
    mono(76,263,'$ node limit.cjs 0',36)
    for j,r in enumerate([a,b]):
        if j and k==0:continue
        x=72+580*j
        width=1136 if k==0 else 556
        d.rectangle((x,342,x+width,552),green if j else ink)
        c=ink if j else 'white'
        mono(x+30,376,('AFTER' if j else 'BEFORE')+'   /   EXIT '+str(r['exit']),24,c)
        s=['0 || 10','0 ?? 10'][j] if k==2 else r['stdout'].strip()
        mono(x+28,438+y,s,68,c)
    label(74,607,['旧版把 0 当成了需要替换的值。','新版保留了输入的 0。','|| 会替换 0，?? 只在左侧为 null 或 undefined 时使用默认值。','查看 runs.json，对照两版源码和标准输出。'][k],31)
    d.rectangle((0,710,1280*(i+1)/384,720),ink)
    w.send(im.tobytes())
    if i==252: im.save(root/'check.png')
w.close()
