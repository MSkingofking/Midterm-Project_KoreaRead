const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('../tools/node_modules/playwright');

const regions = {
  myeongdong: 'Myeongdong',
  hongdae: 'Hongdae',
  insadong: 'Insadong',
  seongsu: 'Seongsu-dong',
};
const skip = /concert|힙합|팬싸|skyline|bridge|bus|train|university|cathedral|church|interior|tea set|food-|portrait|museum|festival|parade|performance|artwork|people|graffiti|apartment|tower/i;
const headers = { 'User-Agent': 'ReadKoreaPrototype/0.1 (Wikimedia Commons photo research)' };
async function api(params) {
  const url = new URL('https://commons.wikimedia.org/w/api.php');
  Object.entries({format: 'json', ...params}).forEach(([key, value]) => url.searchParams.set(key, value));
  for (let attempt = 0; attempt < 6; attempt++) {
    const response = await fetch(url, { headers });
    if (response.ok) { await new Promise(resolve => setTimeout(resolve, 800)); return response.json(); }
    if (response.status !== 429 || attempt === 5) throw new Error(`Commons API ${response.status}`);
    await new Promise(resolve => setTimeout(resolve, 2500 * (attempt + 1)));
  }
}
async function candidates(category) {
  const list = [], seen = new Set();
  let cmcontinue;
  do {
    const result = await api({action:'query',list:'categorymembers',cmtitle:`Category:${category}`,cmnamespace:6,cmlimit:100,...(cmcontinue?{cmcontinue}:{})});
    for (const entry of result.query?.categorymembers || []) {
      if (!seen.has(entry.title) && !skip.test(entry.title)) { list.push(entry.title); seen.add(entry.title); }
    }
    cmcontinue = result.continue?.cmcontinue;
  } while(cmcontinue);
  const files = [];
  for(let start=0;start<list.length;start+=50){
    const result=await api({action:'query',titles:list.slice(start,start+50).join('|'),prop:'imageinfo',iiprop:'url|extmetadata|size',iiurlwidth:420});
    files.push(...Object.values(result.query?.pages||{}).map(p=>({title:p.title,info:p.imageinfo?.[0]})).filter(p=>p.info?.thumburl));
  }
  return files;
}
async function main(){
  const all={};
  for(const [region,category] of Object.entries(regions)) {
    all[region]=await candidates(category);
    console.log(region,all[region].length);
  }
  fs.writeFileSync(path.join(__dirname,'candidates.json'),JSON.stringify(all,null,2));
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    for(const [region,files] of Object.entries(all)){
      for(let offset=0;offset<files.length;offset+=20){
        const page=await browser.newPage({viewport:{width:1200,height:1250},deviceScaleFactor:1});
        const cards=files.slice(offset,offset+20).map((file,i)=>`<article><img src="${file.info.thumburl.replace(/&/g,'&amp;')}"><span>${offset+i}: ${file.title.replace(/^File:/,'').replace(/&/g,'&amp;').replace(/</g,'&lt;')}</span></article>`).join('');
        await page.setContent(`<style>body{margin:0;background:#eef2f7;font:12px Arial}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:8px}article{height:235px;background:#fff;overflow:hidden;border-radius:8px}img{width:100%;height:190px;object-fit:contain}span{display:block;height:42px;padding:3px;overflow:hidden}</style><div class="grid">${cards}</div>`);
        await page.waitForTimeout(3000);
        await page.screenshot({path:path.join(__dirname,`candidates-${region}-${offset}.png`)});
        await page.close();
      }
    }
  } finally {await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
