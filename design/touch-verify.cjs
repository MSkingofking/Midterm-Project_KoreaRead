const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
async function run() {
  const browser = await chromium.launch({ channel:'msedge',headless:true });
  const context = await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,timezoneId:'Asia/Seoul'});
  const page=await context.newPage();
  try {
    await page.goto('http://127.0.0.1:4173/');
    await page.locator('[data-action="intro-skip"]').tap();
    await page.locator('[data-action="start"]').tap();
    await page.waitForTimeout(300);
    const cdp=await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:155,y:235}]});
    for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:155+i*20,y:235}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await page.waitForTimeout(350);
    await page.waitForFunction(()=>KoreanSignsPreview.getState().session.index===1&&!KoreanSignsPreview.getUI().busy);
    assert.equal(await page.evaluate(()=>KoreanSignsPreview.getState().progress.cafe.status),'known');
    await page.locator('[data-action="undo"]').tap();
    await page.waitForTimeout(300);
    await page.waitForFunction(()=>KoreanSignsPreview.getState().session.index===0&&!KoreanSignsPreview.getUI().busy);
    await page.locator('[data-action="meaning"]').tap();
    await page.locator('#dialog-title').waitFor();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(()=>document.activeElement.closest('#overlay-root')!==null),true);
    await page.locator('#overlay-root [data-action="photo"]').tap();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:130,y:350},{id:2,x:260,y:350}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:60,y:350},{id:2,x:320,y:350}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.ok(await page.evaluate(()=>KoreanSignsPreview.getUI().zoom>1.8));
    await page.screenshot({path:path.join(__dirname,'qa/photo-touch-zoom.png')});
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.meaning-sheet').count(),1);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.meaning-sheet').count(),0);
    const report=path.join(__dirname,'qa/verification.json');
    const result=JSON.parse(fs.readFileSync(report,'utf8'));result.touchSwipe=true;result.touchPinch=true;result.modalFocusAndEscape=true;
    fs.writeFileSync(report,JSON.stringify(result,null,2));
    console.log('PASS mobile touch swipe, touch undo, two-finger pinch, modal focus and nested Escape');
  } finally {await context.close();await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
