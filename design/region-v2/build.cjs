const fs=require('node:fs');
const path=require('node:path');
const root=__dirname;
const content=JSON.parse(fs.readFileSync(path.join(root,'content.json'),'utf8'));
const meta=JSON.parse(fs.readFileSync(path.join(root,'photo-manifest.json'),'utf8'));
const photoData={};
for(const item of meta){
 const file=path.join(root,item.photo);
 if(!fs.existsSync(file))throw Error(`Missing photo ${item.id}`);
 const type={'.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png'}[path.extname(file).toLowerCase()];
 if(!type)throw Error(`Unsupported photo format ${item.photo}`);
 photoData[item.id]=`data:${type};base64,`+fs.readFileSync(file).toString('base64');
}
if(meta.length!==content.cards.length||new Set(meta.map(item=>item.id)).size!==meta.length)throw Error('Every card needs one unique photo');
for(const stage of content.chapters.filter(c=>c.status==='now').flatMap(c=>c.stages)){
 const cards=content.cards.filter(c=>c.stage===stage.id);
 if(cards.length<1)throw Error(`${stage.id}: expected at least one photo`);
 for(const card of cards){
  if(!photoData[card.id]||!card.word||!card.roman||!card.meaning?.en||!card.meaning?.ja||card.wrong?.en?.length!==2||card.wrong?.ja?.length!==2)throw Error(`Invalid card ${card.id}`);
 }
}
const escaped=value=>JSON.stringify(value).replace(/</g,'\\u003c').replace(/\u2028|\u2029/g,'');
const data=file=>`data:image/png;base64,${fs.readFileSync(path.join(root,'../light/assets',file)).toString('base64')}`;
const font=file=>`data:font/truetype;base64,${fs.readFileSync(path.join(root,'../light/assets',file)).toString('base64')}`;
const fontCss=`@font-face{font-family:Inter;src:url(${font('inter-400.ttf')});font-weight:400}@font-face{font-family:Inter;src:url(${font('inter-700.ttf')});font-weight:700}`;
const css=fs.readFileSync(path.join(root,'leaflet.css'),'utf8')+fs.readFileSync(path.join(root,'app.css'),'utf8')+fontCss;
const leaflet=fs.readFileSync(path.join(root,'leaflet.js'),'utf8').replace(/<\/script/gi,'<\\/script');
const app=fs.readFileSync(path.join(root,'app.js'),'utf8').replace(/<\/script/gi,'<\\/script');
const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#f8fafc"><title>Read Korea · City Edition · Mobile Prototype 2</title><style>${css}</style></head><body><div class="stage"><div class="frame-wrap"><div class="frame"><main id="app" aria-label="Read Korea City Edition"></main><div id="launch-splash" class="launch-splash"><img src="${data('read-korea-launch.png')}" alt="Read Korea"></div><div id="toast" class="toast" role="status" aria-live="polite"></div></div></div></div><script>${leaflet}</script><script>const CONTENT=${escaped(content)};const PHOTO_META=${escaped(meta)};const PHOTO_DATA=${escaped(photoData)};const BRAND_ICON=${escaped(data('brand-sign.png'))};${app}</script></body></html>`;
const output=path.join(root,'../CP-010-간판한국어-지역별-인터렉션.html');
fs.writeFileSync(output,html);
console.log(`Built ${output}: ${content.cards.length} real-photo quizzes, 8 stages, ${(Buffer.byteLength(html)/1048576).toFixed(1)} MB`);
