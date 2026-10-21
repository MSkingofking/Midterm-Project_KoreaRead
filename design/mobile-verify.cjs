const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const url = pathToFileURL(path.join(__dirname, 'korean-signs.html')).href;
const output = path.join(__dirname, 'qa');
async function run(){
  const browser=await chromium.launch({channel:'msedge',headless:true});
  const context=await browser.newContext({viewport:{width:1200,height:1000},timezoneId:'Asia/Seoul'});
  const page=await context.newPage(),errors=[],requests=[],checks=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  const click=async action=>{
    const overlay=page.locator(`#overlay-root [data-action="${action}"]`);
    await (await overlay.count()?overlay:page.locator(`[data-action="${action}"]`)).first().click();
  };
  const state=()=>page.evaluate(()=>KoreanSignsPreview.getState());
  const ui=()=>page.evaluate(()=>KoreanSignsPreview.getUI());
  const ready=()=>page.waitForFunction(()=>!KoreanSignsPreview.getUI().busy);
  const shot=async name=>{await page.waitForTimeout(300);await page.screenshot({path:path.join(output,name+'.png')});};
  const pass=name=>{checks.push(name);console.log('PASS '+name);};
  try{
    await page.goto(url);
    assert.equal((await ui()).screen,'intro');
    await shot('stitch-frame');
    const rect=await page.locator('.phone').boundingBox();
    assert.equal(Math.round(rect.width),414);assert.equal(Math.round(rect.height),880);
    await click('intro-next');await click('intro-next');await shot('stitch-tutorial');
    await click('intro-next');await ready();
    assert.equal((await ui()).screen,'learn');
    await shot('stitch-learning');
    pass('Desktop phone frame and three-step onboarding into learning');

    await click('meaning');await shot('stitch-answer');
    assert.equal((await state()).session.index,0);
    await click('audio');
    await page.waitForFunction(()=>KoreanSignsPreview.getUI().playing || KoreanSignsPreview.getUI().audioFailure);
    assert.equal((await ui()).audioFailure,null);
    await click('photo');await click('zoom-in');
    assert.equal((await ui()).zoom,1.5);
    await page.keyboard.press('Escape');assert.equal((await ui()).modal,'meaning');
    await page.keyboard.press('Escape');assert.equal((await ui()).modal,null);
    pass('Reveal, embedded pronunciation, nested photo zoom, Escape');

    await click('classify-left');assert.equal((await ui()).pendingChoice,'practice');
    assert.equal((await state()).session.index,0);
    await click('close-overlay');assert.equal((await state()).session.index,0);
    await click('classify-left');await click('answer-next');await ready();
    assert.equal((await state()).progress.cafe.status,'practice');
    await click('undo');await ready();assert.equal((await state()).progress.cafe,undefined);
    await click('classify-right');await ready();assert.equal((await state()).progress.cafe.status,'known');
    await page.reload();assert.equal((await state()).session.index,1);
    await click('undo');await ready();assert.equal((await state()).session.index,0);
    pass('Left answer before commit, cancel, right classification, undo and reload');

    // Mouse swipe in a scaled phone uses device-local distances.
    await page.setViewportSize({width:1000,height:700});
    const card=await page.locator('#swipe-card').boundingBox();
    await page.mouse.move(card.x+card.width*.4,card.y+card.height*.28);
    await page.mouse.down();
    await page.mouse.move(card.x+card.width*.85,card.y+card.height*.28,{steps:8});
    await page.mouse.up();await ready();
    assert.equal((await state()).session.index,1);
    pass('Mouse drag in scaled desktop frame');
    await page.setViewportSize({width:390,height:844});
    await click('classify-left');await click('answer-next');await ready();
    await click('classify-right');await ready();
    await shot('stitch-mobile-learning');
    await click('classify-left');await shot('stitch-mobile-answer');
    await click('answer-next');await ready();
    const today=await page.evaluate(()=>KoreanSignsPreview.today());
    const tomorrow=new Date(today+'T12:00:00');tomorrow.setDate(tomorrow.getDate()+1);
    const seven=new Date(today+'T12:00:00');seven.setDate(seven.getDate()+7);
    const day=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    assert.equal((await state()).progress.cafe.nextReviewDate,day(seven));
    assert.equal((await state()).progress.restaurant.nextReviewDate,day(tomorrow));
    while((await ui()).screen==='learn'){await click('classify-right');await ready();}
    assert.equal((await ui()).screen,'summary');
    await shot('stitch-summary');
    await page.reload();assert.equal((await ui()).screen,'summary');
    await click('home');
    const progress=(await state()).progress;
    await click('browse');await click('browse-next');await click('meaning');await click('close-overlay');await click('home');
    assert.deepEqual((await state()).progress,progress);
    await click('categories');await page.locator('[data-action="choose-category"][data-id="transport"]').click();
    assert.equal((await state()).category,'transport');
    pass('Dates, ten-card completion, saved summary, browse and categories');
    await click('settings');await click('reset');await click('close-overlay');
    assert.deepEqual((await state()).progress,progress);
    await click('reset');await click('confirm-reset');await ready();
    assert.equal(Object.keys((await state()).progress).length,0);
    await click('start');await ready();
    for(const size of [{width:320,height:568},{width:390,height:844},{width:430,height:932}]){
      await page.setViewportSize(size);await page.waitForTimeout(80);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      const frame=await page.locator('.phone').evaluate(el=>({width:el.getBoundingClientRect().width,border:getComputedStyle(el).borderTopWidth,status:getComputedStyle(document.querySelector('.device-status')).display}));
      assert.ok(frame.width<size.width && frame.border!=='0px' && frame.status!=='none');
      const reveal=await page.locator('[data-action="meaning"]').boundingBox();
      assert.ok(reveal.x>=0&&reveal.x+reveal.width<=size.width+1);
      await click('meaning');
      await page.locator('.sheet-content').evaluate(el=>el.scrollTop=el.scrollHeight);
      const back=await page.locator('.sheet-content [data-action="close-overlay"]').boundingBox();
      assert.ok(back.y>=0&&back.y+back.height<=size.height);
      await click('close-overlay');
      if(size.width===320)await shot('stitch-mobile-320');
    }
    pass('Reset confirmation and 320/390/430 px mobile layouts');

    const touchContext=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const tp=await touchContext.newPage();
    tp.on('pageerror',e=>errors.push(e.message));
    await tp.goto(url);await tp.locator('[data-action="intro-skip"]').tap();
    await tp.waitForTimeout(250);
    const cdp=await touchContext.newCDPSession(tp);
    const swipe=async(left)=>{
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:195,y:250}]});
      for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:195+(left?-1:1)*i*18,y:250}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await tp.waitForTimeout(300);
    };
    await swipe(false);
    assert.equal(await tp.evaluate(()=>KoreanSignsPreview.getState().session.index),1);
    await tp.locator('[data-action="undo"]').tap();await tp.waitForTimeout(300);
    assert.equal(await tp.evaluate(()=>KoreanSignsPreview.getState().session.index),0);
    await swipe(true);
    assert.equal(await tp.evaluate(()=>KoreanSignsPreview.getUI().pendingChoice),'practice');
    await tp.locator('[data-action="answer-next"]').tap();await tp.waitForTimeout(300);
    assert.equal(await tp.evaluate(()=>KoreanSignsPreview.getState().session.index),1);
    await tp.locator('[data-action="meaning"]').tap();
    await tp.locator('#overlay-root [data-action="photo"]').tap();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:130,y:350},{id:2,x:260,y:350}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:60,y:350},{id:2,x:320,y:350}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.ok(await tp.evaluate(()=>KoreanSignsPreview.getUI().zoom>1.8));
    await touchContext.close();
    pass('Touch swipe both directions, undo, answer Next and pinch zoom');
    assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
    fs.writeFileSync(path.join(output,'mobile-verification.json'),JSON.stringify({passed:true,date:new Date().toISOString(),engine:'Headless Microsoft Edge',checks,consoleErrors:errors,externalRequests:requests},null,2));
  }finally{await context.close();await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
