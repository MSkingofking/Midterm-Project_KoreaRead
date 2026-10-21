const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {parseHTML}=require('../tools/node_modules/linkedom');
const srcRoot=path.join(__dirname,'../reference-stitch-light/stitch_korean_signboard_tinder_app');
const assetDir=path.join(__dirname,'assets');
fs.mkdirSync(assetDir,{recursive:true});
const names=['onboarding_real_korean_street_signs_light','tutorial_one_simple_rule_light','home_learn_decks_light','sign_swipe_korean_street_sign_card_light','answer_breakdown_subway_sign_light','my_signs_saved_vocabulary_light','settings_android_material_3_light'];
const manifest={};
for(const name of names){
 const doc=parseHTML(fs.readFileSync(path.join(srcRoot,name,'code.html'),'utf8')).document;
 for(const image of doc.querySelectorAll('img')){
  const url=image.getAttribute('src');if(!url||!url.startsWith('https://lh3.googleusercontent.com/aida-public/'))continue;
  const hash=crypto.createHash('sha256').update(url).digest('hex').slice(0,12);
  manifest[url]=`source-${hash}.jpg`;
 }
}
const urls=Object.keys(manifest);let at=0;
async function worker(){
 while(at<urls.length){
  const url=urls[at++],file=path.join(assetDir,manifest[url]);
  if(fs.existsSync(file)&&fs.statSync(file).size>1000)continue;
  try{
   const response=await fetch(url,{signal:AbortSignal.timeout(30000)});
   if(!response.ok)throw new Error(String(response.status));
   const bytes=Buffer.from(await response.arrayBuffer());
   if(bytes.length<1000)throw new Error('Image too short');
   fs.writeFileSync(file,bytes);console.log(`Downloaded ${manifest[url]} (${bytes.length} B)`);
  }catch(error){console.warn(`Missing ${manifest[url]}: ${error.message}`);}
 }
}
Promise.all(Array.from({length:4},worker)).then(()=>{
 fs.writeFileSync(path.join(__dirname,'asset-manifest.json'),JSON.stringify(manifest,null,2));
 console.log(`${urls.length} reference photos checked.`);
});
