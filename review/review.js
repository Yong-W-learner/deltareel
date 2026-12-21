const workSchema = 'deltareel.project.v1';
let textTarget = null;
let working = false;
let recording = null;
let revision = 0;
const statusWork = message => { $('work-message').textContent = message; };
const statusExport = message => { $('export-message').textContent = message; };
const exportButtons = ['project-export','html-export','video-export'];
function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = node('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 8000);
}
function hasComparison() {
  return !$('result').hidden && Boolean(selected);
}
function refreshExports() {
  for (const id of exportButtons) $(id).disabled = working || !hasComparison();
  $('video-cancel').hidden = !working;
}
function clearComparison(message) {
  stop();
  $('result').hidden = true;
  $('status').textContent = message;
  statusExport('');
  refreshExports();
}
function readEditor(side) {
  const value = $(side+'-exit').value;
  return {
    command: $(side+'-command').value.trim(),
    stdout: $(side+'-stdout').value,
    stderr: $(side+'-stderr').value,
    exit: value === '' ? null : Number(value)
  };
}
function checkInputRun(run, allowPublicLength) {
  if (!run || typeof run !== 'object' || Array.isArray(run)) throw Error('JSON 缺少两侧运行记录。');
  if (run.argv != null && (!Array.isArray(run.argv) || run.argv.some(x => typeof x !== 'string'))) {
    throw Error('argv 必须是字符串数组。');
  }
  const string = (value,label) => {
    if (value == null) return '';
    if (typeof value !== 'string') throw Error(label+' 必须是文本。');
    return value;
  };
  const result = {
    command: string(run.command ?? run.argv?.join(' '),'命令'),
    stdout: string(run.stdout,'stdout'),
    stderr: string(run.stderr,'stderr'),
    exit: run.exit ?? null
  };
  if (result.command.length > 500 || (result.exit !== null && !Number.isSafeInteger(result.exit))) {
    throw Error('命令最多 500 个字符，退出码须为整数或 null。');
  }
  for (const channel of ['stdout','stderr']) readLines(result[channel],true,allowPublicLength);
  return result;
}
function fillEditor(side,data) {
  for (const field of ['command','stdout','stderr','exit']) $(side+'-'+field).value = data[field] ?? '';
}
function exportProject() {
  const state = { schema:workSchema, title:pair.title||'', selected:Number($('changes').value),
    fixture:pair.meta ? pair.key : null, ignoreAnsi:$('ignore-ansi').checked };
  for (const side of sides) state[side] = readEditor(side);
  download(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),'deltareel-project.json');
  statusExport('工程已导出，包含两侧输入。可用「打开 JSON」重新载入。');
}
function isOriginalFixture(fixture, raw) {
  if (!fixture?.meta) return false;
  return sides.every(side => {
    const run = fixture[side], saved = raw[side];
    return saved?.command === run.argv.map(arg=>arg.includes('\\') ? "'"+arg+"'" : arg).join(' ')
      && saved.stdout === run.stdout && saved.stderr === run.stderr && saved.exit === run.exit;
  });
}
function importProject(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) ||
      (raw.schema && ![workSchema,'pair.v1'].includes(raw.schema))) {
    throw Error('请选择 DeltaReel 工程或 pair.v1 运行记录。');
  }
  const fixture = raw.schema===workSchema && Object.hasOwn(fixtures,raw.fixture)
    && isOriginalFixture(fixtures[raw.fixture],raw) ? raw.fixture : null;
  const checked = Object.fromEntries(sides.map(side => [side,checkInputRun(raw[side],Boolean(fixture))]));
  if (raw.title != null && (typeof raw.title !== 'string' || raw.title.length > 100)) {
    throw Error('标题最多 100 个字符。');
  }
  const ignore = raw.ignoreAnsi !== false;
  for (const side of sides) for (const channel of ['stdout','stderr']) {
    readLines(checked[side][channel],ignore,Boolean(fixture));
  }
  for (const side of sides) fillEditor(side,checked[side]);
  $('work-title').value = raw.title ?? '';
  $('example').value = fixture ?? '';
  $('ignore-ansi').checked = ignore;
  submit(fixture ? '官方版本本地复现 · Windows' : '从文件导入的记录',fixture);
  if (hasComparison() && Number.isInteger(raw.selected) && changes[raw.selected]) {
    $('changes').value = String(raw.selected);
    $('changes').onchange({target:$('changes')});
  }
}
$('open-work').onclick = () => $('work-file').click();
$('work-file').onchange = async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const ticket = ++revision;
  try {
    if (file.size > 1048576) throw Error('JSON 文件最多 1 MiB。');
    const text = await file.text();
    if (ticket!==revision) return;
    importProject(JSON.parse(text));
    statusWork('文件已载入。');
    statusExport('');
    refreshExports();
  } catch (error) { if(ticket===revision) statusWork('未导入。'+error.message); }
};
for (const side of sides) {
  $('open-'+side).onclick = () => { textTarget=side; $('text-file').click(); };
}
$('text-file').onchange = async event => {
  const file = event.target.files[0], side = textTarget;
  event.target.value = '';
  if (!file || !side) return;
  const ticket = ++revision;
  try {
    if (file.size > 64000) throw Error('文本文件最多 64 KB。');
    const contents = new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
    if (ticket!==revision) return;
    readLines(contents,$('ignore-ansi').checked,false);
    $(side+'-stdout').value = contents;
    $('example').value = '';
    clearComparison('文本已载入标准输出。请在确认两侧记录后点击「对比输出」。');
    statusWork(names[side]+'文本已载入。');
  } catch (error) { if(ticket===revision) statusWork('未载入。'+error.message); }
};
$('new-work').onclick = () => {
  revision++;
  for (const side of sides) fillEditor(side,{});
  $('work-title').value = '';
  $('example').value = '';
  clearComparison('粘贴两侧输出或载入文本文件开始对照。');
  statusWork('');
  $('before-stdout').focus();
};
$('inputs').addEventListener('input', () => {
  revision++;
  $('example').value='';
  clearComparison('输入已变更，请重新对比。');
});
$('inputs').addEventListener('submit', () => {
  statusWork('');
  refreshExports();
});
$('example').addEventListener('change', () => {
  revision++;
  statusWork('');
  statusExport('');
  refreshExports();
});
$('project-export').onclick = exportProject;

const escapeText = value => String(value).replace(/[&<>"']/g,
  character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
function snapshot() {
  const data = {
    title:pair.title || (pair.meta ? pair.meta.title : ''),
    channel:channelName[selected.channel], channelKey:selected.channel, observation:statement(),
    source:pair.meta?.release || null
  };
  for (const side of sides) {
    data[side] = {name:names[side], command:pair[side].command,
      version:pair.meta ? fixtures[pair.key][side].version : '',
      exit:pair[side].exit, rows:selected[side].map(row=>({...row}))};
  }
  if (!data.title) {
    data.title = selected.channel === 'exit'
      ? '两次运行的退出码对照' : channelName[selected.channel]+'有什么变化？';
  }
  return data;
}
function sideLabel(side) {
  return [side.name,side.version,'EXIT '+(side.exit ?? '未知')].filter(Boolean).join(' / ');
}
function createSharePage(view) {
  const cells = sides.map(key=>{
    const side=view[key];
    const excerpt=view.channelKey==='exit' ? '退出码 '+side.exit
      : side.rows.map(row=>String(row.line).padStart(3,' ')+'  '+row.text).join('\n');
    return '<section><h2>'+escapeText(sideLabel(side))+'</h2><p><code>'+escapeText(side.command)
      +'</code></p><pre>'+escapeText(excerpt||'⟨无对应行⟩')+'</pre></section>';
  }).join('');
  const src = view.source ? '<a href="'+escapeText(view.source)+'">查看公开发布记录</a>' : '';
  const title=escapeText(view.title);
  return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    +'<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'">'
    +'<title>'+title+'</title><style>'
    +'body{background:#f7f6ef;color:#171914;max-width:900px;margin:auto;padding:24px;font:16px/1.6 system-ui}h1{line-height:1.2;overflow-wrap:anywhere}h2{font-size:17px}'
    +'a{color:inherit}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}section{background:white;border:1px solid #999;padding:12px}pre{white-space:pre-wrap;overflow-wrap:anywhere}code{overflow-wrap:anywhere}'
    +'[data-scene="1"] section:first-child,[data-scene="2"] section:last-child{background:#e9efdc}button{padding:8px 12px;margin:8px 0}input{width:100%}@media(max-width:560px){.grid{grid-template-columns:1fr}}</style>'
    +'<main><small>DeltaReel · '+escapeText(view.channel)+' · 所选原文</small><h1>'+title+'</h1><p>'+escapeText(view.observation)+'</p>'
    +'<div class="grid" id="comparison">'+cells+'</div><button id="play">播放</button><p id="label">概览</p>'
    +'<input id="seek" type="range" min="0" max="160" value="0" aria-label="播放进度">'+src+'</main>'
    +'<scr'+'ipt>const play=document.getElementById("play"),seek=document.getElementById("seek");'
    +'let frame,start; function show(){const s=Math.min(3,Math.floor(Number(seek.value)/40));document.getElementById("comparison").dataset.scene=s;document.getElementById("label").textContent=["概览","旧版","新版","结论"][s];}'
    +'function stop(){cancelAnimationFrame(frame);frame=null;play.textContent="播放";}seek.oninput=()=>{stop();show();};'
    +'play.onclick=()=>{if(frame){stop();return;}if(Number(seek.value)===160)seek.value=0;start=performance.now()-Number(seek.value)*100;play.textContent="暂停";'
    +'const tick=now=>{seek.value=Math.min(160,Math.floor((now-start)/100));show();if(Number(seek.value)===160)stop();else frame=requestAnimationFrame(tick);};frame=requestAnimationFrame(tick);};show();'
    +'</scr'+'ipt></html>';
}
$('html-export').onclick = () => {
  download(new Blob([createSharePage(snapshot())],{type:'text/html;charset=utf-8'}),'deltareel-share.html');
  statusExport('分享页已导出，可双击离线打开。');
};

function fitLines(ctx,text,width) {
  const result=[];
  for (const line of text.split('\n')) {
    let current='';
    for (const character of line) {
      if (current && ctx.measureText(current+character).width>width) {
        result.push(current); current='';
      }
      current+=character;
    }
    result.push(current);
  }
  return result;
}
function wrapCaption(ctx,text,maxWidth) {
  const lines=fitLines(ctx,text,maxWidth);
  if (lines.length<=2) return lines;
  const last=Array.from(lines[1].trimEnd());
  while (last.length && ctx.measureText(last.join('')+'…').width>maxWidth) last.pop();
  return [lines[0],last.join('')+'…'];
}
function videoLayout(view,canvas) {
  const ctx = canvas.getContext('2d',{alpha:false});
  const width=522;
  const margin=58;
  const maxWidth=canvas.width-2*margin;
  const headlineFont='bold 30px system-ui';
  const captionFont='22px system-ui';
  ctx.font=headlineFont;
  const title=wrapCaption(ctx,view.title,maxWidth);
  const conclusion=wrapCaption(ctx,view.observation,maxWidth);
  ctx.font=captionFont;
  const caption=wrapCaption(ctx,view.observation,maxWidth);
  ctx.font='21px Consolas, monospace';
  const boxes=sides.map(key=>{
    const side=view[key];
    const command=fitLines(ctx,side.command ? '$ '+side.command : '',width);
    const lines=fitLines(ctx,side.rows.length ? side.rows.map(row=>row.line+'  '+row.text).join('\n')
      : '⟨无对应行⟩',width);
    if (command.length>3 || lines.length>8) {
      throw Error(side.name+'内容超出视频版面。命令最多 3 行，输出最多 8 行（按折行后计）。请选择较短的差异，或导出分享页。');
    }
    return {label:sideLabel(side),command,lines,exit:side.exit};
  });
  return (elapsed)=>{
    const scene=Math.min(3,Math.floor(elapsed/4000));
    const phase=Math.min(1,(elapsed-scene*4000)/300);
    const lift=Math.round(10*(1-phase)**2);
    const isExit=view.channelKey==='exit';
    ctx.fillStyle='#f7f6ef';ctx.fillRect(0,0,1280,720);
    ctx.textBaseline='top';
    const linesAt=(lines,x,y,leading)=>lines.forEach((line,i)=>ctx.fillText(line,x,y+i*leading));
    ctx.fillStyle='#171914';ctx.font='bold 23px system-ui';
    ctx.fillText('DeltaReel   /   '+view.channel,58,35);
    ctx.fillRect(58,76,1164,2);
    ctx.font=headlineFont;
    const titleForScene = [title,['旧版运行记录'],['新版运行记录'],conclusion][scene];
    linesAt(titleForScene,58,103+lift,33);
    boxes.forEach((box,i)=>{
      const x=58+i*590;
      ctx.fillStyle=(scene===i+1) ? '#e2ebd3':'#fff';
      ctx.fillRect(x,215,574,400);
      ctx.strokeStyle='#b0b0a4';ctx.strokeRect(x,215,574,400);
      ctx.fillStyle='#171914';ctx.font='bold 21px system-ui';
      ctx.fillText(box.label,x+22,235);
      ctx.font='21px Consolas, monospace';
      linesAt(box.command,x+22,275,25);
      if (isExit) {
        ctx.font='bold 120px Consolas, monospace';
        ctx.fillText(String(box.exit),x+25,345);
        ctx.font='21px system-ui';
        ctx.fillText('退出码',x+28,506);
      } else {
        linesAt(box.lines,x+22,360,27);
      }
    });
    ctx.font=captionFont;
    const footer=scene===3 ? ['已对照所选运行记录'] : caption;
    footer.forEach((line,i)=>ctx.fillText(line,margin,650+i*26,maxWidth));
    ctx.fillRect(0,710,1280*Math.min(1,elapsed/16000),10);
  };
}
$('video-export').onclick = () => {
  if (working || !hasComparison()) return;
  let stream;
  try {
    const mime = ['video/mp4;codecs=avc1.42001f','video/webm;codecs=vp9','video/webm;codecs=vp8']
      .find(type => window.MediaRecorder?.isTypeSupported(type));
    if (!mime) throw Error('当前浏览器不支持本地视频编码，请使用新版 Chrome 或 Edge。');
    const canvas = node('canvas');canvas.width=1280;canvas.height=720;
    const paint = videoLayout(snapshot(),canvas);
    paint(0);
    stream=canvas.captureStream(24);
    const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:2500000});
    const chunks=[];
    let cancelled=false, frame, started;
    recorder.ondataavailable = event => { if(event.data.size) chunks.push(event.data); };
    recorder.onerror = () => { cancelled=true; statusExport('视频编码失败，请重试。'); };
    recorder.onstop = () => {
      cancelAnimationFrame(frame);
      stream.getTracks().forEach(track=>track.stop());
      working=false;
      recording=null;
      refreshExports();
      if (cancelled) return;
      if (!chunks.length) { statusExport('浏览器未返回视频，请重试。'); return; }
      const extension=mime.startsWith('video/mp4')?'mp4':'webm';
      download(new Blob(chunks,{type:mime}),'deltareel.'+extension);
      statusExport('已导出 '+extension.toUpperCase()+' 视频。');
    };
    recording=()=>{
      cancelled=true;
      cancelAnimationFrame(frame);
      if(recorder.state!=='inactive') recorder.stop();
      statusExport('视频导出已取消。');
    };
    recorder.start(1000);
    working=true;
    refreshExports();
    const tick=now=>{
      if (started==null) started=now;
      const elapsed=now-started;
      paint(elapsed);
      statusExport('正在渲染 '+Math.min(16,Math.floor(elapsed/1000))+' / 16 秒。请保持页面可见。');
      if (elapsed<16000 && !cancelled) frame=requestAnimationFrame(tick);
      else if(recorder.state!=='inactive') recorder.stop();
    };
    frame=requestAnimationFrame(tick);
    statusExport('正在准备视频。');
  } catch(error) {
    stream?.getTracks().forEach(track=>track.stop());
    working=false; recording=null; refreshExports();
    statusExport(error.message);
  }
};
$('video-cancel').onclick=()=>recording?.();
refreshExports();
