const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const destination = path.join(__dirname, 'qa');
fs.mkdirSync(destination, { recursive: true });
async function verify() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Seoul' });
  const page = await context.newPage();
  const errors = [], requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
  const url = pathToFileURL(path.join(__dirname, 'korean-signs.html')).href;
  const click = async (action, extra='') => { const selector=`[data-action="${action}"]${extra}`;const overlay=page.locator('#overlay-root '+selector);await (await overlay.count()?overlay:page.locator(selector)).first().click(); };
  const snapshot = () => page.evaluate(() => KoreanSignsPreview.getState());
  const screen = name => page.waitForFunction(n => KoreanSignsPreview.getUI().screen === n && !KoreanSignsPreview.getUI().busy, name);
  const index = number => page.waitForFunction(n => KoreanSignsPreview.getState().session?.index === n && !KoreanSignsPreview.getUI().busy, number);
  const step = text => console.log('PASS ' + text);
  const tool = async action => page.evaluate(a=>{const b=document.createElement('button');b.dataset.action=a;document.body.append(b);b.click();b.remove();},action);
  try {
    await page.goto(url);
    await screen('intro'); await click('intro-next'); await click('intro-next'); await click('intro-next');
    await screen('home'); assert.equal((await snapshot()).onboardingSeen,true);
    assert.equal(await page.locator('[data-action="review"]').isDisabled(),true);
    await page.waitForTimeout(250);await page.screenshot({ path: path.join(destination,'home-mobile.png'), fullPage:true });
    step('3-step onboarding, fresh home and disabled empty review');

    await click('start'); await screen('learn');
    await page.setViewportSize({width:390,height:844});
    await page.waitForTimeout(250);await page.screenshot({ path:path.join(destination,'learning-mobile.png'), fullPage:true });
    assert.equal(await page.locator('.photo-box img').evaluate(i=>i.complete&&i.naturalWidth>0),true);
    assert.equal(await page.locator('.english-word').count(),0);
    await click('audio'); await page.waitForFunction(()=>KoreanSignsPreview.getUI().playing==='cafe');
    await click('audio'); await click('meaning');
    assert.equal(await page.locator('.english-word').textContent(),'Cafe');
    await page.waitForTimeout(250);await page.screenshot({path:path.join(destination,'meaning-mobile.png'),fullPage:true});
    await click('photo'); await click('zoom-in'); await click('zoom-in');
    assert.equal(await page.locator('.zoom-reset').textContent(),'2.0×');
    await click('close-overlay'); assert.equal(await page.locator('.meaning-sheet').count(),1);
    await click('close-overlay'); assert.equal(await page.locator('#current-word').textContent(),'카페');
    step('embedded photo/audio, hidden meaning, nested meaning/photo modal and zoom');

    await click('classify-left'); await index(1);
    let saved=await snapshot(); const day=await page.evaluate(()=>KoreanSignsPreview.today());
    const tomorrow=await page.evaluate(d=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+1);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;},day);
    assert.equal(saved.progress.cafe.nextReviewDate,tomorrow);
    await click('undo'); await index(0); assert.deepEqual((await snapshot()).progress,{});
    assert.equal(await page.locator('[data-action="undo"]').isDisabled(),true);
    await click('classify-right'); await index(1);
    saved=await snapshot(); assert.equal(saved.progress.cafe.status,'known');
    const inSeven=await page.evaluate(d=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+7);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;},day);
    assert.equal(saved.progress.cafe.nextReviewDate,inSeven);
    await page.reload(); await screen('learn'); assert.equal((await snapshot()).session.index,1); assert.ok((await snapshot()).undo);
    step('1-day/7-day dates, undo restores unseen, reload keeps card and undo');

    await click('home'); await screen('home'); assert.equal((await snapshot()).undo,null);
    await click('categories'); await click('choose-category','[data-id="transport"]');
    await click('resume'); await screen('learn'); assert.equal((await snapshot()).session.category,'all');
    await click('home'); await click('start'); await page.locator('.confirm-dialog').waitFor();
    await click('close-overlay'); assert.equal((await snapshot()).session.category,'all');
    await click('start'); await click('confirm-session'); await screen('learn');
    assert.equal((await snapshot()).session.category,'transport'); assert.equal((await snapshot()).session.queue.length,2);
    await click('classify-left'); await index(1); await click('classify-right'); await screen('summary');
    assert.equal((await snapshot()).session.choices.length,2);
    await page.waitForTimeout(250);await page.screenshot({path:path.join(destination,'summary-mobile.png'),fullPage:true});
    await page.reload(); await screen('summary'); assert.ok((await snapshot()).undo);
    await click('undo'); await screen('learn'); assert.equal((await snapshot()).session.index,1);
    await click('classify-right'); await screen('summary');
    step('category/resume separation, cancel/confirm replacement, short session and summary undo');

    const progress=JSON.stringify((await snapshot()).progress);
    await click('browse'); await screen('browse'); await click('browse-next'); await click('browse-prev');
    await click('meaning'); await click('close-overlay');
    assert.equal(JSON.stringify((await snapshot()).progress),progress);
    await click('home'); await click('categories'); await click('choose-category','[data-id="all"]');
    await tool('preview-next-day'); assert.equal(await page.locator('[data-action="review"]').isDisabled(),false);
    await click('review'); await screen('learn'); assert.deepEqual((await snapshot()).session.queue,['subway']);
    await click('classify-right'); await screen('summary'); await click('home');
    await tool('preview-today');
    step('browse leaves progress unchanged, simulated next day enables correct due-only review');

    await click('start'); await screen('learn'); const before=await snapshot();
    await tool('preview-save-error'); await click('classify-left'); await page.locator('.error-banner').waitFor();
    assert.deepEqual(await snapshot(),before);
    await click('retry'); await index(1);
    assert.equal((await snapshot()).progress[before.session.queue[0]].classificationCount,1);
    await tool('preview-photo-error'); assert.equal(await page.locator('.photo-error').count(),1);
    await tool('preview-photo-error');
    await tool('preview-audio-error'); await click('audio'); assert.equal(await page.locator('[data-action="audio"]').getAttribute('aria-label'),'Retry audio');
    await tool('preview-audio-error');
    step('failed save rolls back exactly, retry writes once, photo/audio fallbacks work');

    await page.setViewportSize({width:390,height:844});
    const box=await page.locator('#swipe-card').boundingBox(),initialIndex=(await snapshot()).session.index;
    await page.mouse.move(box.x+box.width*.5,box.y+90); await page.mouse.down();
    await page.mouse.move(box.x+box.width*.5+box.width*.4,box.y+92,{steps:8}); await page.mouse.up();
    await index(initialIndex+1); assert.equal((await snapshot()).session.choices.at(-1).direction,'known');
    await click('home'); await click('settings'); await click('credits'); await click('credit-toggle','[data-id="cafe"]');
    assert.match(await page.locator('.credit-description').textContent(),/Microsoft Heami/); await click('settings');
    await click('reset'); await click('close-overlay'); assert.ok(Object.keys((await snapshot()).progress).length>0);
    await click('reset'); await click('confirm-reset'); await screen('home');
    assert.deepEqual((await snapshot()).progress,{}); assert.equal((await snapshot()).session,null);
    step('pointer swipe classifies once, credits expand, reset cancel/confirm and stack reset');

    await page.setViewportSize({width:320,height:568}); await click('start'); await screen('learn');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await page.waitForTimeout(250);await page.screenshot({path:path.join(destination,'learning-320.png'),fullPage:true});
    await page.addStyleTag({content:':root { font-size:32px; }'});
    await page.screenshot({path:path.join(destination,'learning-200percent.png'),fullPage:true});
    await click('meaning'); assert.equal(await page.locator('.meaning-sheet').count(),1); await click('close-overlay');
    await click('classify-left'); await index(1);
    step('320px and 200% text remain operable');

    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await page.locator('#swipe-card').evaluate(el=>getComputedStyle(el).animationName),'none');
    await tool('preview-storage-error'); await screen('storageerror'); await click('retry-boot'); await screen('learn');
    await tool('preview-content-error'); await screen('contenterror'); await click('retry-boot'); await screen('learn');
    step('reduced motion, storage/content error screens and retry recovery');

    assert.deepEqual(errors,[]); assert.deepEqual(requests,[]);
    fs.writeFileSync(path.join(destination,'verification.json'),JSON.stringify({passed:true,date:new Date().toISOString(),engine:'Headless Microsoft Edge',networkRequests:requests,consoleErrors:errors,checks:12},null,2));
    step('no JavaScript errors and no external network requests');
  } finally { await context.close(); await browser.close(); }
}
verify().catch(error=>{console.error(error);process.exitCode=1;});
