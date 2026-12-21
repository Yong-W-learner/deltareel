const assert = require('node:assert/strict');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const { chromium } = require(process.env.DELTAREEL_PLAYWRIGHT || 'playwright-core');

async function verify() {
  const browser = await chromium.launch({
    executablePath: process.env.DELTAREEL_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true
  });
  try {
    const page = await browser.newPage({viewport:{width:1280,height:900},offline:true});
    const errors = [], requests = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
    const text = selector => page.locator(selector).textContent();
    await page.goto(pathToFileURL(path.join(__dirname,'index.html')).href);
    await page.screenshot({path:path.join(__dirname,'preview.png')});
    assert.match(await text('#cards'),/limit = 10.*limit = 0/s);
    await page.locator('#play').click();
    await page.waitForFunction(() => Number(document.querySelector('#seek').value)>=200);
    await page.locator('#play').click();
    await page.getByRole('button',{name:'结论',exact:true}).click();
    assert.match(await text('#caption'),/退出码都是 0/);
    await page.locator('#evidence').click();
    assert.equal(await page.locator('#sources').getAttribute('open'),'');
    assert.deepEqual(await page.locator('#sources .active').allTextContents(),['1  limit = 10','1  limit = 0']);
    const [download] = await Promise.all([page.waitForEvent('download'),page.locator('#save').click()]);
    const data = JSON.parse(fs.readFileSync(await download.path(),'utf8'));
    assert.equal(data.change.after[0].text,'limit = 0');
    await page.locator('#example').selectOption('diagnostic');
    assert.match(await text('#cards'),/demo\.conf:2:1/);
    await page.locator('#example').selectOption('exit');
    assert.match(await text('#caption'),/从 0 变为 1/);

    await page.locator('#before-command').fill('old');
    await page.locator('#after-command').fill('new');
    await page.locator('#after-exit').fill('');
    await page.locator('#before-stdout').fill('line 1\nold\nline 3\nolder\n');
    await page.locator('#after-stdout').fill('line 1\n<b>new</b>\nline 3\nnewer\n');
    await page.getByRole('button',{name:'对比输出',exact:true}).click();
    assert.match(await text('#status'),/2 处.*命令不同.*资料不全/);
    assert.match(await text('#cards'),/<b>new<\/b>/);
    assert.equal(await page.locator('#cards b').count(),0);
    await page.locator('#changes').selectOption('1');
    assert.match(await text('#cards'),/older.*newer/s);
    await page.setViewportSize({width:360,height:780});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
    await page.locator('#after-stdout').fill('line 1\nold\nline 3\nolder\n');
    await page.getByRole('button',{name:'对比输出',exact:true}).click();
    assert.equal(await page.locator('#result').isHidden(),true);
    assert.match(await text('#status'),/未发现差异/);
    await page.locator('#after-stdout').fill('x'.repeat(16001));
    await page.getByRole('button',{name:'对比输出',exact:true}).click();
    assert.match(await text('#status'),/16000/);
    await page.setViewportSize({width:1280,height:900});
    for (const [key, values, active] of [
      ['bat',/EXIT 2.*EXIT 0/s,['1  2','1  0']],
      ['ripgrep',/3:foo.*6:d.*3-foo/s,['3  3:foo','4  4:c','5  5:foo','6  6:d','3  3-foo']],
      ['uv',/--upgrade-group.*无对应行/s,null],
    ]) {
      const demo = pathToFileURL(path.join(__dirname,'index.html'));
      demo.searchParams.set('case',key);
      await page.goto(demo.href);
      assert.equal(await page.locator('#example').inputValue(),key);
      assert.match(await text('#cards'),values);
      assert.equal(await page.locator('#provenance').isVisible(),true);
      await page.locator('#stage').screenshot({path:path.join(__dirname,key+'-preview.png')});
      await page.locator('#evidence').click();
      const lines = await page.locator('#sources .active').allTextContents();
      if(active) assert.deepEqual(lines,active);
      else assert.match(lines[0],/137.*--upgrade-group/);
      await page.setViewportSize({width:360,height:780});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
      await page.setViewportSize({width:1280,height:900});
      demo.searchParams.set('lang','en');
      await page.goto(demo.href);
      assert.equal(await page.locator('html').getAttribute('lang'),'en');
      assert.match(await text('#origin'),/Official releases reproduced/);
      assert.match(await text('#title'),/help|six lines/i);
      await page.locator('#stage').screenshot({path:path.join(__dirname,key+'-preview.png')});
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(requests,[]);
    console.log('Offline file, six fixtures, English links, playback, evidence, download, validation and 360px layout passed.');
  } finally { await browser.close(); }
}
verify().catch(error=>{console.error(error);process.exitCode=1;});

