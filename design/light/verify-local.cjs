const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const os=require('node:os');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../tools/node_modules/playwright');

(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 const page=await browser.newPage({viewport:{width:900,height:1000}});
 await page.addInitScript(()=>{
  window.__spoken=[];
  window.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
  Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{cancel(){},getVoices(){return [{lang:'ko-KR',name:'Test Korean voice'}];},speak(utterance){window.__spoken.push({text:utterance.text,lang:utterance.lang});}}});
 });
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 try{
  await page.goto(pathToFileURL(path.join(__dirname,'../CP-002-간판한국어-인터렉션.html')).href);
  await page.locator('#launch-splash').waitFor({state:'detached',timeout:5000});
  assert.equal(await page.evaluate(()=>SignSwipePreview.getScreen()),'home');
  const cards=await page.evaluate(()=>SignSwipePreview.localSigns);
  assert.equal(cards.length,25);
  const counts={myeongdong:7,hongdae:6,insadong:7,seongsu:5};
  assert.equal(await page.locator('[data-local-region]').count(),4);
  for(const [region,count] of Object.entries(counts)){
   await page.locator(`[data-local-region="${region}"]`).click();
   if(region==='myeongdong'){const output=path.join(os.tmpdir(),'signswipe-local-qa');fs.mkdirSync(output,{recursive:true});await page.screenshot({path:path.join(output,'local-quiz.png')});}
   assert.equal(await page.evaluate(()=>SignSwipePreview.getScreen()),'localQuiz');
   assert.equal((await page.evaluate(()=>SignSwipePreview.getState())).localSession.ids.length,count);
   assert.equal(await page.locator('.local-photo-arrow.prev').count(),0);
   assert.equal(await page.locator('.local-photo-arrow.next').isDisabled(),true);
   if(region==='myeongdong'){
    await page.locator('[data-local-action="zoom"]').click();
    assert.equal(await page.locator('.local-zoom img').count(),1);
    await page.locator('.local-zoom button').click();
   }
   for(let index=0;index<count;index++){
    const photo=page.locator('.local-photo-main');
    await photo.evaluate(img=>img.decode());
    assert.ok(await photo.evaluate(img=>img.naturalWidth>100&&img.naturalHeight>100));
    assert.equal(await page.locator('[data-local-choice]').count(),3);
    await page.locator('[data-local-choice]').nth(index===0?1:0).click();
    if(region==='myeongdong'&&index===0)await page.screenshot({path:path.join(os.tmpdir(),'signswipe-local-qa/local-info.png')});
    assert.equal(await page.evaluate(()=>SignSwipePreview.getScreen()),'localInfo');
    assert.equal(await page.getByRole('button',{name:'Listen to sign pronunciation'}).count(),1);
    if(region==='myeongdong'&&index===0){
     const typecastReady=await page.evaluate(()=>Boolean(LOCAL_SIGNS[0].audio?.male));
     const before=await page.evaluate(()=>window.__spoken.length);
     await page.getByRole('button',{name:'Listen to sign pronunciation'}).click();
     const spoken=await page.evaluate(()=>window.__spoken);
     if(typecastReady){
      assert.equal(spoken.length,before);
      assert.ok(await page.evaluate(()=>LOCAL_SIGNS[0].audio.male.startsWith('data:audio/mpeg;base64,')));
     }else{
      assert.equal(spoken.length,before+1);
      assert.deepEqual(spoken.at(-1),{text:'명동교자',lang:'ko-KR'});
     }
    }
    const info=page.locator('.local-info-page');
    assert.ok((await info.innerText()).includes('Pronunciation'));
    assert.ok((await info.innerText()).includes('ABOUT THIS SHOP'));
    assert.ok((await info.innerText()).includes('VISITOR REVIEWS'));
    assert.ok((await info.innerText()).includes('Google Maps'));
    for(const anchor of await info.locator('a').all())
     assert.ok((await anchor.getAttribute('href')).startsWith('https://www.google.com/maps/search/?api=1&query='));
    if(index===0){
     const state=await page.evaluate(()=>SignSwipePreview.getState());
     assert.ok(state.localSession.answers[state.localSession.ids[index]]);
     await page.locator('[data-local-action="back"]').click();
     assert.equal(await page.evaluate(()=>SignSwipePreview.getScreen()),'localQuiz');
     await page.locator('[data-local-action="info"]').click();
    }
    await page.locator('.local-info-next').click();
   }
   assert.equal(await page.evaluate(()=>SignSwipePreview.getScreen()),'localSummary');
   if(region==='myeongdong'){
    await page.locator('[data-local-action="replay"]').click();
    assert.equal(await page.evaluate(()=>SignSwipePreview.getScreen()),'localQuiz');
    assert.equal(Object.keys((await page.evaluate(()=>SignSwipePreview.getState())).localSession.answers).length,0);
    await page.locator('[data-local-choice="0"]').click();
    assert.match(await page.locator('.local-feedback').innerText(),/You got it/);
    await page.locator('[data-local-action="back"]').click();
    assert.equal(await page.locator('.local-photo-arrow.next').isEnabled(),true);
    await page.locator('.local-photo-arrow.next').click();
    assert.equal(await page.evaluate(()=>SignSwipePreview.getScreen()),'localQuiz');
    assert.equal(await page.locator('.local-photo-arrow.prev').count(),1);
    await page.locator('.local-photo-arrow.prev').click();
    assert.equal((await page.evaluate(()=>SignSwipePreview.getState())).localSession.index,0);
   }
   await page.locator('[data-local-action="home"]').click();
   assert.equal(await page.evaluate(()=>SignSwipePreview.getScreen()),'home');
   if(region==='hongdae'){
    await page.locator('[data-local-region="hongdae"]').click();
    const restarted=await page.evaluate(()=>SignSwipePreview.getState());
    assert.equal(restarted.localSession.index,0);
    assert.equal(Object.keys(restarted.localSession.answers).length,0);
    await page.locator('[data-local-action="home"]').click();
   }
   console.log(`PASS ${region}: ${count} photos, choices, information and result`);
  }
  await page.locator('article[data-deck="transport"]').click();
  assert.equal(await page.evaluate(()=>SignSwipePreview.getScreen()),'swipe');
  await page.locator('#reveal-btn').click();
  assert.equal(await page.evaluate(()=>SignSwipePreview.getScreen()),'answer');
  assert.deepEqual(errors,[]);
  console.log('PASS original Themes quiz and no page errors');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
