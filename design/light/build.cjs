const fs=require('node:fs');
const path=require('node:path');
const {parseHTML}=require('../tools/node_modules/linkedom');
const srcRoot=path.join(__dirname,'../reference-stitch-light/stitch_korean_signboard_tinder_app');
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'asset-manifest.json'),'utf8'));
const sourceNames={intro:'onboarding_real_korean_street_signs_light',tutorial:'tutorial_one_simple_rule_light',home:'home_learn_decks_light',swipe:'sign_swipe_korean_street_sign_card_light',answer:'answer_breakdown_subway_sign_light',signs:'my_signs_saved_vocabulary_light',settings:'settings_android_material_3_light'};
const cache=new Map();
function dataFile(file,mime){return 'data:'+mime+';base64,'+fs.readFileSync(file).toString('base64');}
function refImage(url){
 if(!url)return null;
 if(cache.has(url))return cache.get(url);
 const name=manifest[url],file=name&&path.join(__dirname,'assets',name);
 if(!file||!fs.existsSync(file))return null;
 const value=dataFile(file,'image/jpeg');cache.set(url,value);return value;
}
function byText(root,tag,text){return Array.from(root.querySelectorAll(tag)).find(e=>e.textContent.trim()===text);}
const referenceDocs={};
for(const [key,name] of Object.entries(sourceNames))referenceDocs[key]=parseHTML(fs.readFileSync(path.join(srcRoot,name,'code.html'),'utf8')).document;
const homeHero=refImage(referenceDocs.home.querySelector('main img')?.getAttribute('src'));
const brandMark=dataFile(path.join(__dirname,'assets','brand-sign.png'),'image/png');
const launchMark=dataFile(path.join(__dirname,'assets','read-korea-launch.png'),'image/png');
const seoulLocalPhoto=dataFile(path.join(__dirname,'assets','seoul-local.jpg'),'image/jpeg');
const originalPhoto=key=>dataFile(path.join(__dirname,'../assets',key+'.jpg'),'image/jpeg');
const decks=JSON.parse(fs.readFileSync(path.join(__dirname,'decks.json'),'utf8'));
const signs=JSON.parse(fs.readFileSync(path.join(__dirname,'signs.json'),'utf8')).map(sign=>{
 const maleFile=path.join(__dirname,'audio','typecast',sign.id+'.mp3');
 const femaleFile=path.join(__dirname,'audio','typecast','female',sign.id+'.mp3');
 return {...sign,audio:{male:fs.existsSync(maleFile)?dataFile(maleFile,'audio/mpeg'):null,female:fs.existsSync(femaleFile)?dataFile(femaleFile,'audio/mpeg'):null}};
});
const localRoot=path.resolve(__dirname,'../local-quiz/source/korean_signs_codex');
const localSource=JSON.parse(fs.readFileSync(path.join(localRoot,'signs.json'),'utf8'));
const localCopy=JSON.parse(fs.readFileSync(path.join(__dirname,'local-content.json'),'utf8'));
const localSigns=localSource.map(item=>{
 const copy=localCopy[item.id];
 const file=path.resolve(localRoot,item.image_path);
 const localAudio=Object.fromEntries(['male','female'].map(gender=>{
  const audioFile=path.join(__dirname,'audio','typecast','local',gender,item.id+'.mp3');
  return [gender,fs.existsSync(audioFile)?dataFile(audioFile,'audio/mpeg'):null];
 }));
 if(!file.startsWith(localRoot+path.sep)||!fs.existsSync(file))throw Error(`Missing Local photo: ${item.id}`);
 if(!copy?.roman||!copy.answer||copy.wrong?.length!==2||!copy.summary)throw Error(`Missing Local quiz copy: ${item.id}`);
 if(!item.map_search_url?.startsWith('https://www.google.com/maps/search/?api=1&query='))throw Error(`Invalid Local review link: ${item.id}`);
 return {...item,...copy,image:'local-quiz/source/korean_signs_codex/'+item.image_path.replace(/\\/g,'/'),audio:localAudio};
});
if(localSigns.length!==25||new Set(localSigns.map(item=>item.id)).size!==25||Object.keys(localCopy).length!==25)throw Error('Expected 25 distinct Local quiz cards');
const deckPhotos=Object.fromEntries(decks.map(deck=>{
 const file=path.join(__dirname,'generated',deck.photo);
 const optimized=file.replace(/\.png$/i,'.jpg');
 return [deck.id,fs.existsSync(optimized)?dataFile(optimized,'image/jpeg'):fs.existsSync(file)?dataFile(file,'image/png'):(homeHero||originalPhoto('station'))];
}));
const signPhotos=Object.fromEntries(signs.map(sign=>{
 const file=path.join(__dirname,'generated','signs',sign.id+'.jpg');
 return [sign.id,fs.existsSync(file)?dataFile(file,'image/jpeg'):deckPhotos[sign.deck]];
}));
const screens={};
for(const [key,doc] of Object.entries(referenceDocs)){
 const root=doc.body.firstElementChild;
 for(const indicator of root.querySelectorAll('.w-32.h-1'))indicator.remove();
 if(key==='intro'){
  const photo=doc.createElement('img');photo.className='intro-photo';photo.alt='Korean street sign';photo.src=homeHero||originalPhoto('station');
  const wash=doc.createElement('div');wash.className='intro-wash';wash.setAttribute('aria-hidden','true');root.prepend(wash);root.prepend(photo);
  const secondary=root.querySelectorAll('button')[1];if(secondary)secondary.innerHTML='Already familiar with Hangul? <span class="text-primary-container font-semibold">Skip intro</span>';
 }
 if(key==='tutorial'){
  const counter=byText(root,'span','7/23');if(counter)counter.textContent='2/2';
 }
 if(key==='home'){
  const heading=root.querySelector('header h1');
  if(heading){heading.className='home-brand-heading';heading.innerHTML=`<span class="home-brand-crop"><img src="${brandMark}" alt="SignSwipe Korea"/></span>`;}
  const themes=byText(root,'h2','Decks');if(themes)themes.textContent='Themes';
 }
 if(key==='swipe'){
  root.querySelector('#bottom-sheet')?.remove();root.querySelector('#backdrop')?.remove();
  root.querySelector('aside')?.remove();
  root.querySelector('#flashcard .relative.z-10 > .inline-flex')?.remove();
  const arrows=Array.from(root.querySelectorAll('[data-icon="chevron_left"],[data-icon="chevron_right"]'));
  for(const icon of arrows){icon.parentElement.classList.remove('pointer-events-none');icon.parentElement.classList.add('gesture-arrow');icon.parentElement.setAttribute('role','button');icon.parentElement.setAttribute('tabindex','0');icon.parentElement.setAttribute('aria-label',icon.getAttribute('data-icon')==='chevron_left'?'Previous card':'I know this');}
 }
 if(key==='answer'){
  const sheet=root.querySelector('section[aria-label="Vocabulary Breakdown"]');
  root.querySelector('.w-48.h-56')?.parentElement?.remove();
  sheet?.querySelector('.bg-surface-container-low')?.parentElement?.remove();
  sheet?.querySelector('.text-content-muted.font-medium')?.parentElement?.remove();
  sheet?.setAttribute('aria-label','Sign Answer');
  const handle=sheet?.firstElementChild;if(handle){handle.classList.add('answer-drag-handle');handle.setAttribute('role','button');handle.setAttribute('tabindex','0');handle.setAttribute('aria-label','Swipe down to close answer');}
 }
 if(key==='settings'){
  const replacements={
   'PURCHASE & PRO':'CONTENT','Unlock all 48 signs':'Explore all 60 signs','POPULAR':'DEMO','Permanent access to all Seoul street decks.':'Unlock five themes with demo credits.','$0.99':'View','Restore purchase':'Demo credits',
   'Share anonymous usage data':'Keep progress on this device','Helps us improve the app. Never includes personal info.':'Your choices stay here; no data is sent.','Clear all mastered and bookmark sign records':'Clear your learning history and review schedule',
   'Send feedback':'About this prototype','v1.2.0 (Build 24)':'Demo'
  };
  for(const [before,after] of Object.entries(replacements)){const node=Array.from(root.querySelectorAll('*')).find(e=>e.children.length===0&&e.textContent.trim()===before);if(node)node.textContent=after;}
  const learningCard=root.querySelector('main > section .bg-white');
  if(learningCard){
   const voiceRow=doc.createElement('div');voiceRow.className='voice-setting';
   voiceRow.innerHTML='<div class="voice-setting-title"><span class="material-symbols-outlined" aria-hidden="true">record_voice_over</span><div><p>Pronunciation voice</p><small>Typecast AI · tap a voice to preview</small></div></div><div class="voice-options" role="group" aria-label="Pronunciation voice"><button type="button" data-voice="male" aria-pressed="true">Male</button><button type="button" data-voice="female" aria-pressed="false">Female</button></div>';
   learningCard.insertBefore(voiceRow,learningCard.children[1]||null);
  }
 }
 for(const image of root.querySelectorAll('img')){
  const data=refImage(image.getAttribute('src'));if(data)image.setAttribute('src',data);
 }
 for(const script of root.querySelectorAll('script'))script.remove();
 screens[key]=root.outerHTML;
}
let fonts='';
for(const weight of [400,500,600,700,800])fonts+=`@font-face{font-family:Inter;src:url(${dataFile(path.join(__dirname,'assets',`inter-${weight}.ttf`),'font/truetype')});font-weight:${weight};font-style:normal}`;
fonts+=`@font-face{font-family:'Material Symbols Outlined';src:url(${dataFile(path.join(__dirname,'assets','material-symbols-400.ttf'),'font/truetype')});font-weight:400}`;
fonts+=`.material-symbols-outlined{font-family:'Material Symbols Outlined'!important;font-weight:400!important;font-style:normal;font-size:24px;line-height:1;letter-spacing:normal;text-transform:none;display:inline-block;white-space:nowrap;direction:ltr;-webkit-font-feature-settings:'liga';font-feature-settings:'liga';-webkit-font-smoothing:antialiased}`;
const styles=fs.readFileSync(path.join(__dirname,'tailwind.css'),'utf8')+fonts+fs.readFileSync(path.join(__dirname,'frame.css'),'utf8');
const escapeScript=data=>JSON.stringify(data).replace(/</g,'\\u003c').replace(/\u2028|\u2029/g,'');
const app=fs.readFileSync(path.join(__dirname,'app.js'),'utf8');
const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#f8fafc"><title>SignSwipe Korea · Light Mobile Demo</title><style>${styles}</style></head><body><div class="stage"><div class="frame-wrap"><div class="frame"><main id="app" aria-label="SignSwipe Korea"></main><div id="launch-splash" class="launch-splash" role="status" aria-label="Read Korea is opening"><img src="${launchMark}" alt="Read Korea"></div><div id="toast" class="toast" role="status" aria-live="polite"></div></div></div></div><script>const SCREENS=${escapeScript(screens)};const DECKS=${escapeScript(decks)};const DECK_PHOTOS=${escapeScript(deckPhotos)};const SIGN_PHOTOS=${escapeScript(signPhotos)};const SIGNS=${escapeScript(signs)};const SEOUL_LOCAL_PHOTO=${escapeScript(seoulLocalPhoto)};const LOCAL_SIGNS=${escapeScript(localSigns)};${app}</script></body></html>`;
const output=path.join(__dirname,'../korean-signs.html');fs.writeFileSync(output,html);
console.log(`Built ${output}, ${signs.length} signs, ${Object.keys(screens).length} screens, ${(Buffer.byteLength(html)/1048576).toFixed(2)} MB`);
