const assert = require('node:assert/strict');
const path = require('node:path');
const {existsSync} = require('node:fs');
const fs = require('node:fs/promises');
const os = require('node:os');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.DELTAREEL_PLAYWRIGHT||'playwright-core');

async function run() {
  const windowsChrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const fallback = process.platform==='win32' && !existsSync(chromium.executablePath())
    && existsSync(windowsChrome) ? windowsChrome : undefined;
  const browser=await chromium.launch({
    executablePath:process.env.DELTAREEL_CHROME || fallback,
    headless:true
  });
  const folder=await fs.mkdtemp(path.join(os.tmpdir(),'deltareel-review-'));
  try {
    const page=await browser.newPage({offline:true,viewport:{width:1280,height:940},acceptDownloads:true});
    const issues=[];
    const requests=[];
    page.on('pageerror',error=>issues.push(error.message));
    page.on('request',request=>{if(/^https?:/.test(request.url())) requests.push(request.url());});
    await page.goto(pathToFileURL(path.join(__dirname,'index.html')).href);
    await page.locator('#share-panel summary').click();
    if(process.env.DELTAREEL_REFRESH_PREVIEW==='1') {
      await page.screenshot({path:path.join(__dirname,'preview.png')});
    }
    assert.match(await page.locator('#cards').textContent(),/10.*0/s);
    const captions=await page.evaluate(()=>{
      const view=snapshot();
      const canvas=document.createElement('canvas');
      canvas.width=1280;canvas.height=720;
      const ctx=canvas.getContext('2d',{alpha:false});
      const fill=ctx.fillText.bind(ctx);
      let draws=[];
      ctx.fillText=(text,x,y,maxWidth)=>{
        if(y>=650) draws.push({text,x,y,maxWidth,width:ctx.measureText(text).width});
        if(maxWidth===undefined) fill(text,x,y);
        else fill(text,x,y,maxWidth);
      };
      return ['A long conclusion needs more than one readable line. ',
        '这是一段很长的结论，需要换行才能在画面内完整显示。'].map(sentence=>{
        draws=[];
        videoLayout({...view,observation:sentence.repeat(15)},canvas)(0);
        return draws;
      });
    });
    for(const lines of captions) {
      assert.equal(lines.length,2);
      assert.match(lines[1].text,/…$/);
      for(const line of lines) {
        assert.ok(line.width<=line.maxWidth,'Caption must fit before Canvas scales it');
        assert.ok(line.x+line.maxWidth<=1280-58,'Caption must stay inside the right margin');
        assert.ok(line.y+22<=710,'Caption must stay above the progress bar');
      }
    }
    for(const example of ['diagnostic','exit','bat','ripgrep','uv']) {
      await page.locator('#example').selectOption(example);
      assert.equal(await page.locator('#result').isVisible(),true);
    }
    await page.locator('#work-file').setInputFiles(path.join(__dirname,'sample-pair.json'));
    await page.getByText('文件已载入。',{exact:true}).waitFor();
    assert.match(await page.locator('#title').textContent(),/具体位置/);
    assert.match(await page.locator('#cards').textContent(),/demo.conf:2:1/);
    const capture=async selector=>{
      const event=page.waitForEvent('download',{timeout:35000});
      await page.locator(selector).click();
      return event;
    };
    const project=await capture('#project-export');
    const story = JSON.parse(await fs.readFile(await project.path(),'utf8'));
    assert.equal(story.schema,'deltareel.project.v1');
    assert.match(story.before.stdout,/Checking configuration/);
    await page.locator('#new-work').click();
    assert.equal(await page.locator('#project-export').isDisabled(),true);
    await page.locator('#work-file').setInputFiles({name:'project.json',mimeType:'application/json',
      buffer:Buffer.from(JSON.stringify(story))});
    await page.getByText('文件已载入。',{exact:true}).waitFor();
    assert.match(await page.locator('#cards').textContent(),/demo.conf:2:1/);
    await page.locator('#work-file').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"schema":"bad"}')});
    await page.getByText(/未导入/).waitFor();
    assert.match(await page.locator('#cards').textContent(),/demo.conf:2:1/);
    await page.locator('#before-stderr').fill('Error: invalid configuration\n<script>alert("X")</script>');
    assert.equal(await page.locator('#html-export').isDisabled(),true);
    await page.getByRole('button',{name:'对比输出',exact:true}).click();
    const share=await capture('#html-export');
    const html=await fs.readFile(await share.path(),'utf8');
    assert.ok(!html.includes('Checking configuration'));
    assert.ok(!html.includes('<script>alert'));
    assert.ok(html.includes('&lt;script&gt;alert'));
    const sharefile=path.join(folder,'share.html');
    await share.saveAs(sharefile);
    const shared=await browser.newPage({offline:true,viewport:{width:360,height:780}});
    await shared.goto(pathToFileURL(sharefile).href);
    assert.match(await shared.locator('pre').first().textContent(),/<script>alert/);
    assert.equal(await shared.evaluate(()=>document.documentElement.scrollWidth),360);
    await shared.getByRole('button',{name:'播放',exact:true}).click();
    await shared.waitForFunction(()=>Number(document.querySelector('#seek').value)>0);
    await shared.close();

    await page.locator('#open-before').click();
    await page.locator('#text-file').setInputFiles({name:'stdout.txt',mimeType:'text/plain',buffer:Buffer.from('supplied text\n')});
    await page.getByText('旧版文本已载入。',{exact:true}).waitFor();
    assert.equal(await page.locator('#before-stdout').inputValue(),'supplied text\n');

    await page.locator('#example').selectOption('bat');
    await page.setViewportSize({width:360,height:780});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
    await page.locator('#video-export').click();
    await page.locator('#video-cancel').click();
    await page.getByText('视频导出已取消。',{exact:true}).waitFor();
    if(process.env.DELTAREEL_FULL_VIDEO==='1') {
      await page.setViewportSize({width:1280,height:940});
      const video=await capture('#video-export');
      const filename=video.suggestedFilename();
      assert.match(filename,/deltareel\.(mp4|webm)$/);
      const dest=path.join(__dirname,'sample-'+filename);
      await video.saveAs(dest);
      assert.ok((await fs.stat(dest)).size>30000);
      console.log('Video downloaded:',dest);
    }
    assert.deepEqual(requests,[]);
    assert.deepEqual(issues,[]);
    console.log('Six cases, pair import, project round trip, stale preview, offline share, text import, 360px and video cancellation passed.');
  } finally {
    await browser.close();
    await fs.rm(folder,{recursive:true,force:true});
  }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
