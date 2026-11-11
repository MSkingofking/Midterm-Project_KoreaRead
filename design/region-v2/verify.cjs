const {chromium}=require('../tools/node_modules/playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(path.join(__dirname,'../CP-010-간판한국어-지역별-인터렉션.html')).href;

async function main(){
 const browser=await chromium.launch({channel:'msedge',headless:true});
 const context=await browser.newContext({viewport:{width:1000,height:1000},timezoneId:'Asia/Seoul'});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const state=()=>page.evaluate(()=>ReadKoreaRegionPreview.getState());
 try{
  await page.goto(url);await page.locator('#launch-splash').waitFor({state:'detached',timeout:6000});
  assert.equal(await page.evaluate(()=>ReadKoreaRegionPreview.getScreen()),'home');
  assert.equal(await page.evaluate(()=>ReadKoreaRegionPreview.getStages().length),8);
  assert.equal(await page.evaluate(()=>ReadKoreaRegionPreview.getCards().length),23);
  assert.equal(await page.evaluate(()=>new Set(Object.values(PHOTO_DATA)).size),23);
  assert.equal(await page.evaluate(()=>PHOTO_META.filter(p=>p.source?.startsWith('https://commons.wikimedia.org/')&&p.license).length),16);
  assert.equal(await page.evaluate(()=>PHOTO_META.filter(p=>p.sourceType==='user'&&!p.source).length),7);
  assert.deepEqual(await page.evaluate(()=>ReadKoreaRegionPreview.getCards().filter(c=>c.mapsQuery).map(c=>c.mapsQuery)),[
   '명동교자 명동 서울','하동관 명동 서울','충무김밥 명동 서울','명동돈가스 서울',
   '미성옥 명동 서울','명동함흥면옥 서울','영양센터 명동 서울'
  ]);
  assert.equal(await page.locator('.stage-card').count(),8);
  assert.match(await page.locator('.hero').innerText(),/11 real sign photos/);
  assert.doesNotMatch(await page.locator('.hero').innerText(),/20 planned/);
  assert.equal(await page.locator('.bottom-nav button').count(),3);
  assert.ok(await page.locator('.bottom-nav').isVisible());
  const homeScroll=await page.locator('.scroll').evaluate(el=>({client:el.clientHeight,total:el.scrollHeight}));
  assert.ok(homeScroll.total>homeScroll.client,'home content must scroll inside the phone frame');
  const homeNavBottom=await page.locator('.bottom-nav').evaluate(el=>el.getBoundingClientRect().bottom);
  const homeFrameBottom=await page.locator('.frame').evaluate(el=>el.getBoundingClientRect().bottom);
  assert.ok(homeNavBottom<homeFrameBottom,'bottom navigation must stay inside phone frame');
  await page.screenshot({path:path.join(__dirname,'qa-home.png')});
  const dragArea=await page.locator('.hero').evaluate(el=>{const r=el.getBoundingClientRect();return {x:r.x+r.width*.3,y:r.y+r.height*.65}});
  await page.mouse.move(dragArea.x,dragArea.y);await page.mouse.down();await page.mouse.move(dragArea.x,dragArea.y-220,{steps:8});await page.mouse.up();
  assert.ok(await page.locator('.scroll').evaluate(el=>el.scrollTop)>100,'mouse drag must scroll home');
  assert.ok(await page.locator('.bottom-nav').isVisible(),'bottom navigation must remain visible while scrolling');
  await page.screenshot({path:path.join(__dirname,'qa-home-scrolled.png')});
  await page.locator('.scroll').evaluate(el=>el.scrollTop=0);
  await page.locator('[data-action="stage"][data-id="myeongdong"]').first().click();
  assert.equal(await page.evaluate(()=>ReadKoreaRegionPreview.getScreen()),'quiz');
  assert.equal(await page.locator('.choice').count(),3);
  await page.screenshot({path:path.join(__dirname,'qa-quiz.png')});
  const photo=await page.locator('.photo-panel').evaluate(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}});
  await page.mouse.move(photo.x+photo.width*.7,photo.y+photo.height*.5);
  await page.mouse.down();await page.mouse.move(photo.x+photo.width*.25,photo.y+photo.height*.5,{steps:6});await page.mouse.up();
  assert.equal((await state()).session.index,0);
  await page.locator('.choice').filter({hasText:'Savory mung-bean pancake'}).click();
  assert.equal(await page.locator('.info-sheet').count(),1,errors.join('\n'));
  assert.equal(await page.locator('#toast.show').count(),0);
  assert.match(await page.locator('.info-sheet').innerText(),/빈대떡/);
  assert.match(await page.locator('.info-sheet').innerText(),/Review rating/);
  assert.equal(await page.locator('.info-sheet a[href*="google.com/maps"]').count(),2);
  await page.screenshot({path:path.join(__dirname,'qa-info.png')});
  await page.locator('.info-sheet [data-action="save"]').click();
  assert.equal((await state()).saved.length,1);
  await page.locator('.info-sheet [data-action="next"]').click();
  for(let i=1;i<11;i++){
   assert.equal(await page.locator('.choice').count(),3);
   if(i===4){
    assert.ok(await page.locator('.photo-panel img').evaluate(img=>img.complete&&img.naturalWidth>0));
    assert.match(await page.locator('.photo-panel').innerText(),/명동/);
    await page.screenshot({path:path.join(__dirname,'qa-user-photo-quiz.png')});
   }
   await page.locator('.choice').first().click();
   if(i===4){
    assert.match(await page.locator('.info-source').innerText(),/Photo supplied for this preview/);
    assert.deepEqual(await page.locator('.info-sheet a[href*="google.com/maps"]').evaluateAll(links=>links.map(a=>new URL(a.href).searchParams.get('query'))),['명동교자 명동 서울','명동교자 명동 서울']);
    await page.screenshot({path:path.join(__dirname,'qa-user-photo-info.png')});
   }
   await page.locator('.info-sheet [data-action="next"]').click();
  }
  assert.equal(await page.evaluate(()=>ReadKoreaRegionPreview.getScreen()),'summary');
  assert.equal((await state()).visited.length,11);
  await page.screenshot({path:path.join(__dirname,'qa-summary.png')});
  await page.locator('[data-action="nav"][data-page="map"]').click();
  assert.equal(await page.evaluate(()=>ReadKoreaRegionPreview.getScreen()),'map');
  await page.locator('.leaflet-marker-icon').first().waitFor({timeout:7000});
  assert.ok(await page.locator('.leaflet-marker-icon').count()>=10);
  assert.equal(await page.locator('.map-list-item').count(),11);
  await page.waitForTimeout(1200);
  await page.screenshot({path:path.join(__dirname,'qa-map.png')});
  await page.locator('[data-action="mapFilter"][data-value="saved"]').click();
  assert.equal(await page.locator('.map-list-item').count(),1);
  await page.locator('.bottom-nav [data-action="nav"][data-page="settings"]').click();
  await page.locator('[data-action="locale"][data-value="ja"]').click();
  assert.match(await page.locator('.settings h1').innerText(),/設定/);
  await page.locator('[data-action="nav"][data-page="home"]').click();
  await page.locator('[data-action="stage"][data-id="myeongdong"]').first().click();
  assert.match(await page.locator('.question-panel .prompt').innerText(),/韓国語/);
  await page.locator('.quiz-top [data-action="nav"]').click();
  await page.locator('.bottom-nav [data-action="nav"][data-page="settings"]').click();
  await page.screenshot({path:path.join(__dirname,'qa-settings-ja.png')});
  await page.locator('[data-action="locale"][data-value="en"]').click();
  await page.locator('[data-action="nav"][data-page="home"]').click();
  await page.locator('[data-action="stage"][data-id="hongdae"]').click();
  assert.equal(await page.locator('.dialog').count(),1);
  await page.locator('[data-action="dialogConfirm"]').click();
  assert.equal(await page.evaluate(()=>ReadKoreaRegionPreview.getScreen()),'quiz');
  assert.equal((await state()).credits,10);
  await page.locator('.quiz-top [data-action="nav"]').click();
  await page.locator('[data-action="nav"][data-page="map"]').click();
  await page.locator('[data-action="mapFilter"][data-value="all"]').click();
  assert.equal(await page.locator('.map-list-item').count(),15);
  await page.locator('[data-action="nav"][data-page="home"]').click();
  assert.equal(await page.locator('[data-action="stage"][data-id="haeundae"]').getAttribute('aria-disabled'),'true');
  assert.equal(await page.evaluate(()=>ReadKoreaRegionPreview.getScreen()),'home');
  await page.setViewportSize({width:360,height:740});
  const frame=await page.locator('.frame').evaluate(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom}});
  assert.ok(frame.left>=0&&frame.right<=360&&frame.top>=0&&frame.bottom<=740,'mobile frame must fit narrow viewport');
  await page.locator('[data-action="stage"][data-id="myeongdong"]').first().click();
  assert.equal(await page.locator('.choice').count(),3);
  const lastChoice=await page.locator('.choice').last().evaluate(el=>el.getBoundingClientRect().bottom);
  assert.ok(lastChoice<=frame.bottom-8,'quiz answers must stay inside narrow mobile frame');
  await page.screenshot({path:path.join(__dirname,'qa-narrow.png')});
  assert.equal(errors.length,0,errors.join('\n'));
  console.log('PASS 8 stages / 23 real-photo cards; user photos, quiz → information → summary; map filters; Japanese UI; demo unlock; future stage; narrow frame');
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
