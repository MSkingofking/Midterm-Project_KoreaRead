(()=>{
'use strict';
const KEY='signswipe-stitch-light-v1';
const $=(selector,root=document)=>root.querySelector(selector);
const $$=(selector,root=document)=>Array.from(root.querySelectorAll(selector));
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sign=id=>SIGNS.find(item=>item.id===id);
const clone=value=>JSON.parse(JSON.stringify(value));
const day=(value=new Date())=>`${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,'0')}-${String(value.getDate()).padStart(2,'0')}`;
function plus(dayString,amount){const [y,m,d]=dayString.split('-').map(Number),v=new Date(y,m-1,d,12);v.setDate(v.getDate()+amount);return day(v);}
function fresh(){return {version:2,introSeen:true,screen:'home',progress:{},session:null,localSession:null,undo:null,lastDeck:'transport',credits:20,unlocked:[],settings:{autoAudio:true,roman:true,haptics:true,keepProgress:true,voiceGender:'male'}};}
let state,filter='all',query='',answerMode='study',detailId=null,toastTimer=null,audio=null,uiAudioContext=null,drag=null,busy=false,cardTransitioning=false,localZoomOpen=false;
try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');state=saved&&[1,2].includes(saved.version)?{...fresh(),...saved,version:2,settings:{...fresh().settings,...saved.settings}}:fresh();}
catch{state=fresh();}
state.screen='home';state.introSeen=true;
if(!['male','female'].includes(state.settings.voiceGender))state.settings.voiceGender='male';
if(!DECKS.some(deck=>deck.id===state.lastDeck))state.lastDeck='transport';
state.unlocked=Array.isArray(state.unlocked)?state.unlocked.filter(id=>DECKS.some(deck=>deck.id===id&&deck.price>0)):[];
const deckById=id=>DECKS.find(deck=>deck.id===id);
const localRegions=[
 {id:'myeongdong',ko:'명동',title:'Myeongdong',description:'Shopping & food'},
 {id:'hongdae',ko:'홍대',title:'Hongdae',description:'Youth & culture'},
 {id:'insadong',ko:'인사동',title:'Insadong',description:'Arts & tradition'},
 {id:'seongsu',ko:'성수',title:'Seongsu',description:'Cafés & makers'}
];
const localRegion=id=>localRegions.find(region=>region.id===id);
const localCards=id=>LOCAL_SIGNS.filter(item=>item.region===localRegion(id)?.ko);
const isUnlocked=id=>!deckById(id)?.price||state.unlocked.includes(id);
const availableSigns=()=>SIGNS.filter(item=>isUnlocked(item.deck));
const photoFor=item=>SIGN_PHOTOS[item.id]||DECK_PHOTOS[item.deck];
function persist(){try{if(state.settings.keepProgress)localStorage.setItem(KEY,JSON.stringify(state));else localStorage.removeItem(KEY);}catch{toast('Progress could not be saved on this device.');}}
function toast(text){const t=$('#toast');clearTimeout(toastTimer);t.textContent=text;t.classList.add('show');toastTimer=setTimeout(()=>t.classList.remove('show'),2400);}
function stopAudio(){if(audio){audio.pause();audio.currentTime=0;audio=null;}if(window.speechSynthesis)window.speechSynthesis.cancel();}
function prepareResultSound(){
 const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return;
 try{
  const ctx=uiAudioContext||(uiAudioContext=new Context());if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 }catch{}
}
function playResultSound(){prepareResultSound();const ctx=uiAudioContext;if(!ctx)return;try{const start=ctx.currentTime;for(const [frequency,delay,duration] of [[523.25,0,.2],[659.25,.09,.25],[783.99,.18,.38]]){const oscillator=ctx.createOscillator(),gain=ctx.createGain(),at=start+delay;oscillator.type='sine';oscillator.frequency.setValueAtTime(frequency,at);gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.17,at+.008);gain.gain.exponentialRampToValueAtTime(.0001,at+duration);oscillator.connect(gain);gain.connect(ctx.destination);oscillator.start(at);oscillator.stop(at+duration+.01);}}catch{}}
function audioSource(item){return item?.audio?.[state.settings.voiceGender]||null;}
function playAudio(item=current()){if(!item)return;stopAudio();const source=audioSource(item);if(!source){toast('Typecast audio is not ready for this voice yet.');return;}audio=new Audio(source);audio.play().catch(()=>toast('Check your device volume to hear pronunciation.'));}
function playLocalAudio(item=localCurrent()){
 if(!item)return;
 const source=audioSource(item);
 if(source){playAudio(item);return;}
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){toast('Pronunciation audio is not available on this device.');return;}
 stopAudio();
 const utterance=new SpeechSynthesisUtterance(item.store_name);
 utterance.lang='ko-KR';utterance.rate=.86;
 const koreanVoice=window.speechSynthesis.getVoices().find(voice=>voice.lang?.toLowerCase().startsWith('ko'));
 if(koreanVoice)utterance.voice=koreanVoice;
 window.speechSynthesis.speak(utterance);
}
function buzz(){if(state.settings.haptics&&navigator.vibrate)navigator.vibrate(20);}
function current(){return state.screen==='answer'&&answerMode==='detail'?sign(detailId):sign(state.session?.ids[state.session.index]);}
function stats(items=availableSigns()){const records=items.map(item=>state.progress[item.id]).filter(Boolean),seen=records.length,known=records.filter(p=>p.status==='known').length,due=records.filter(p=>p.nextReviewDate<=day()).length;return {seen,known,due,learning:seen-known,new:items.length-seen};}
function setScreen(screen){stopAudio();state.screen=screen;persist();render();}
function nav(destination){if(destination==='home'||destination==='learn')setScreen('home');else if(destination==='signs'){filter='all';query='';setScreen('signs');}else if(destination==='settings')setScreen('settings');}
function queue(deck){
 const eligible=SIGNS.filter(s=>s.deck===deck);
 const due=eligible.filter(s=>state.progress[s.id]?.nextReviewDate<=day()).sort((a,b)=>state.progress[a.id].nextReviewDate.localeCompare(state.progress[b.id].nextReviewDate));
 return [...due,...eligible.filter(s=>!state.progress[s.id]),...eligible.filter(s=>state.progress[s.id]&&state.progress[s.id].nextReviewDate>day())].map(s=>s.id);
}
function start(deck='transport'){
 if(!isUnlocked(deck)){purchaseDialog(deck);return;}
 prepareResultSound();
 state.lastDeck=deck;
 if(state.session&&state.session.index<state.session.ids.length&&state.session.deck===deck){setScreen('swipe');return;}
 const ids=queue(deck);if(!ids.length)return;
 state.introSeen=true;state.session={deck,ids,index:0,choices:[],revealedIds:[]};state.undo=null;setScreen('swipe');
}
function classify(status){
 if(busy||!state.session||state.session.index>=state.session.ids.length)return;
 busy=true;stopAudio();buzz();
 const id=state.session.ids[state.session.index],old=state.progress[id]||null;
 const recordedStatus=state.session.revealedIds?.includes(id)?'practice':status;
 state.undo={id,index:state.session.index,old};
 state.progress[id]={status:recordedStatus,nextReviewDate:plus(day(),recordedStatus==='practice'?1:7),at:new Date().toISOString()};
 state.session.choices.push({id,status:recordedStatus,previous:old});state.session.index++;
 const completed=state.session.index===state.session.ids.length;
 state.screen=completed?'summary':'swipe';
 if(completed)playResultSound();persist();render();busy=false;
}
function slideCard(direction,action,previewItem){
 if(cardTransitioning||busy)return;
 prepareResultSound();
 const card=$('#flashcard');if(!card){action();return;}
 const root=card.closest('.screen-slot');
 if(previewItem)setSwipePreview(root,previewItem);
 const preview=$('.swipe-next-preview',root);
 if(preview){preview.classList.remove('revealing');preview.style.setProperty('--preview-offset',`${-direction*55}px`);void preview.offsetWidth;preview.classList.add('revealing');}
 cardTransitioning=true;card.classList.remove('dragging');
 card.style.transition='transform .3s cubic-bezier(.22,.68,0,1), opacity .3s ease, filter .3s ease';
 card.style.transform=`translateX(${direction*(card.offsetWidth+70)}px)`;card.style.opacity='.5';card.style.filter='blur(6px)';
 setTimeout(()=>{
  action();cardTransitioning=false;
 },300);
}
function previousCard(){
 const s=state.session;if(!s||s.index===0)return;
 stopAudio();const choice=s.choices.pop(),id=choice?.id||s.ids[s.index-1];
 const old=choice&&Object.prototype.hasOwnProperty.call(choice,'previous')?choice.previous:(state.undo?.id===id?state.undo.old:null);
 if(old)state.progress[id]=old;else delete state.progress[id];
 s.index--;state.undo=null;state.screen='swipe';persist();render();
}
function undo(){if(!state.session||state.session.index===0)return;previousCard();toast('Last choice undone.');}
function openAnswer(mode='study',id=null){
 answerMode=mode;detailId=id;
 if(mode==='study'&&state.session){
  const currentId=state.session.ids[state.session.index];
  state.session.revealedIds??=[];
  if(currentId&&!state.session.revealedIds.includes(currentId))state.session.revealedIds.push(currentId);
 }
 setScreen('answer');if(state.settings.autoAudio&&audioSource(current()))playAudio(current());
}
function nextAnswer(){if(answerMode==='detail')setScreen('signs');else classify('practice');}
function back(){if($('.demo-dialog')){$('.demo-dialog').remove();return;}if(localZoomOpen){closeLocalZoom();return;}if(state.screen==='localInfo'){setScreen('localQuiz');return;}if(state.screen==='localQuiz'||state.screen==='localSummary'){returnLocalHome();return;}if(state.screen==='answer'){setScreen(answerMode==='detail'?'signs':'swipe');return;}if(state.screen==='tutorial'){setScreen('intro');return;}if(state.screen==='swipe'||state.screen==='summary'){setScreen('home');return;}setScreen('home');}
function dialog(title,description,primary,action){
 const overlay=document.createElement('div');overlay.className='demo-dialog';overlay.setAttribute('role','presentation');overlay.innerHTML=`<div class="dialog-card" role="dialog" aria-modal="true" aria-labelledby="modal-heading"><h2 id="modal-heading">${esc(title)}</h2><p>${esc(description)}</p><div class="dialog-actions"><button class="secondary" data-modal="cancel">Cancel</button><button class="primary" data-modal="confirm">${esc(primary)}</button></div></div>`;
 $('.frame').append(overlay);
 const focus=document.activeElement;$('.dialog-card .secondary',overlay).onclick=()=>{overlay.remove();focus?.focus();};$('.dialog-card .primary',overlay).onclick=()=>{overlay.remove();action();};overlay.onclick=e=>{if(e.target===overlay){overlay.remove();focus?.focus();}};$('.dialog-card .secondary',overlay).focus();
}
function purchaseDialog(id){
 const deck=deckById(id);if(!deck)return;
 if(state.credits<deck.price){dialog('Not enough demo credits',`${deck.title} costs ${deck.price} credits. Balance: ${state.credits}. Add 50 demo credits to try unlocking themes; no real payment is made.`,'Add 50 demo credits',()=>{state.credits+=50;persist();render();purchaseDialog(id);});return;}
 dialog(`Unlock ${deck.title}?`,`${deck.ko} · 10 signs. Spend ${deck.price} demo credits? Balance after unlock: ${state.credits-deck.price}. This is a prototype; no real payment is made.`,`Unlock · ${deck.price} credits`,()=>{state.credits-=deck.price;state.unlocked.push(id);persist();render();toast(`${deck.title} unlocked.`);});
}
function walletDialog(){dialog('Demo credits',`Balance: ${state.credits} credits. Paid themes cost 10 credits each. This prototype uses demo credits and never charges you.`,'Add 50 demo credits',()=>{state.credits+=50;persist();render();toast('50 demo credits added.');});}
function reset(){dialog('Reset progress?','This removes your learning choices and review schedule. Unlocked themes and credits remain available.','Reset',()=>{state.progress={};state.session=null;state.undo=null;state.screen='home';persist();render();toast('Learning progress reset.');});}
function startLocal(regionId){
 const cards=localCards(regionId);if(!cards.length)return;
 const session=state.localSession;
 if(!session||session.region!==regionId||session.completed||session.index>=session.ids.length||session.ids.length!==cards.length||session.ids.some((id,index)=>id!==cards[index].id)){
  state.localSession={region:regionId,ids:cards.map(card=>card.id),index:0,answers:{},completed:false};
 }
 setScreen('localQuiz');
}
function localCurrent(){const s=state.localSession;return s?LOCAL_SIGNS.find(card=>card.id===s.ids[s.index]):null;}
function localOptions(card){const entries=[card.answer,...card.wrong];const offset=(Number(card.id.slice(-3))-1)%3;return entries.map((_,index)=>entries[(index+offset)%3]);}
function chooseLocal(index){
 const card=localCurrent(),s=state.localSession;if(!card||!s)return;
 const options=localOptions(card);
 if(!Number.isInteger(index)||index<0||index>=options.length)return;
 if(!s.answers[card.id])s.answers[card.id]={choice:options[index],correct:options[index]===card.answer};
 setScreen('localInfo');
}
function nextLocal(){const s=state.localSession;if(!s)return;if(s.index>=s.ids.length-1){s.completed=true;playResultSound();setScreen('localSummary');return;}s.index++;setScreen('localQuiz');}
function previousLocal(){const s=state.localSession;if(s?.index>0){s.index--;setScreen('localQuiz');}}
function returnLocalHome(){setScreen('home');const home=$('[data-screen="home"] > div');const local=$('.local-preview');if(home&&local)home.scrollTop=local.offsetTop-24;}
function closeLocalZoom(){localZoomOpen=false;$('.local-zoom')?.remove();}
function openLocalZoom(card){if(localZoomOpen)return;localZoomOpen=true;const zoom=document.createElement('div');zoom.className='local-zoom';zoom.innerHTML=`<button type="button" aria-label="Close photo">×</button><img src="${esc(card.image)}" alt="${esc(card.store_name)} sign photo">`;zoom.querySelector('button').onclick=closeLocalZoom;zoom.onclick=e=>{if(e.target===zoom)closeLocalZoom();};$('.frame').append(zoom);}
function localQuizHTML(){
 const card=localCurrent(),s=state.localSession;if(!card||!s)return '<section class="local-page"><p>Local quiz unavailable.</p></section>';
 const region=localRegion(s.region),answer=s.answers[card.id],options=localOptions(card),progress=(s.index+1)/s.ids.length*100;
 return `<section class="local-page local-quiz-page"><header class="local-header"><button class="local-close" type="button" data-local-action="home" aria-label="Close local quiz">×</button><div class="local-header-title"><span>SEOUL · ${esc(region.title.toUpperCase())}</span><strong>${esc(region.description)}</strong></div><b>${s.index+1} / ${s.ids.length}</b></header><div class="local-progress"><span style="width:${progress}%"></span></div><div class="local-quiz-scroll"><div class="local-photo-card"><img class="local-photo-blur" src="${esc(card.image)}" alt=""><img class="local-photo-main" src="${esc(card.image)}" alt="${esc(card.store_name)} Korean shop sign"><button class="local-expand" type="button" data-local-action="zoom" aria-label="Expand sign photo">↗</button>${s.index>0?'<button class="local-photo-arrow prev" type="button" data-local-action="previous" aria-label="Previous sign">‹</button>':''}<button class="local-photo-arrow next" type="button" data-local-action="next" aria-label="${answer?'Next sign':'Choose an answer first'}" ${answer?'':'disabled'}>›</button><span class="local-photo-label">REAL PHOTO · ${esc(region.ko)}</span></div><div class="local-question"><h1>What does this Korean sign mean?</h1><p>Read the sign in the photo, then choose one meaning.</p></div><div class="local-choices">${options.map((option,index)=>`<button type="button" data-local-choice="${index}"><span>${'ABC'[index]}</span><strong>${esc(option)}</strong></button>`).join('')}</div>${answer?'<button class="local-see-info" type="button" data-local-action="info">View this shop’s info again →</button>':''}</div></section>`;
}
function localInfoHTML(){
 const card=localCurrent(),s=state.localSession;if(!card||!s)return '<section class="local-page"><p>Local information unavailable.</p></section>';
 const result=s.answers[card.id];if(!result)return localQuizHTML();
 const region=localRegion(s.region),link=esc(card.map_search_url),correct=result.correct;
 return `<section class="local-page local-info-page"><div class="local-info-backdrop"><img src="${esc(card.image)}" alt=""></div><header class="local-info-header"><button type="button" data-local-action="back" aria-label="Back to question">‹</button><span>${esc(region.title)} · ${s.index+1}/${s.ids.length}</span></header><div class="local-info-sheet"><span class="local-info-handle" aria-hidden="true"></span><div class="local-feedback ${correct?'right':'wrong'}">${correct?'✓ You got it':'Not quite — here’s the sign'}</div><div class="local-info-name"><div><small>THE SIGN READS</small><h1 lang="ko">${esc(card.store_name)}</h1><p>Pronunciation <strong>${esc(card.roman)}</strong></p></div><div class="local-info-tools"><button type="button" data-local-action="audio" aria-label="Listen to sign pronunciation" title="Listen to pronunciation"><span class="material-symbols-outlined" aria-hidden="true">volume_up</span></button><button type="button" data-local-action="zoom" aria-label="Expand sign photo" title="Expand photo">↗</button></div></div><div class="local-info-section"><small>MEANING</small><h2>${esc(card.answer)}</h2></div><div class="local-info-section"><small>ABOUT THIS SHOP</small><p>${esc(card.summary)}</p></div><div class="local-info-section local-review-section"><small>VISITOR REVIEWS</small><p>See current visitor reviews on Google Maps. Review scores and comments can change.</p><a href="${link}" target="_blank" rel="noopener noreferrer">Find visitor reviews ↗</a></div><div class="local-info-section local-location-section"><small>LOCATION</small><p>Find this shop in ${esc(region.title)}. The exact branch address has not been verified for this photo.</p><a href="${link}" target="_blank" rel="noopener noreferrer">Search on Google Maps ↗</a></div><button class="local-info-next" type="button" data-local-action="next">${s.index===s.ids.length-1?'See results':'Next sign'} <span>→</span></button></div></section>`;
}
function localSummaryHTML(){const s=state.localSession,region=localRegion(s?.region),total=s?.ids.length||0,correct=Object.values(s?.answers||{}).filter(a=>a.correct).length;return `<section class="local-page local-summary-page"><div class="local-summary-mark">✓</div><span>SEOUL · ${esc(region?.title||'LOCAL')}</span><h1>You read ${total} real signs.</h1><p>Explore these places in the neighborhood, or try the signs again.</p><div class="local-summary-score"><strong>${correct} / ${total}</strong><span>meanings recognized</span></div><button type="button" data-local-action="replay">Try again</button><button type="button" data-local-action="home">Back to Local</button></section>`;}
function hydrateLocal(root){
 $$('[data-local-action]',root).forEach(button=>button.onclick=()=>{const action=button.dataset.localAction;if(action==='home')returnLocalHome();else if(action==='previous')previousLocal();else if(action==='next'&&!button.disabled)nextLocal();else if(action==='back')setScreen('localQuiz');else if(action==='info')setScreen('localInfo');else if(action==='zoom')openLocalZoom(localCurrent());else if(action==='audio')playLocalAudio();});
 if(state.screen==='localInfo'&&state.settings.autoAudio)playLocalAudio();
 $$('[data-local-choice]',root).forEach(button=>button.onclick=()=>chooseLocal(Number(button.dataset.localChoice)));
 if(state.screen==='localSummary'){const replay=$('[data-local-action="replay"]',root);if(replay)replay.onclick=()=>{const region=state.localSession?.region;state.localSession=null;startLocal(region);};}
}
function appendLocalPreview(main){
 const section=document.createElement('section');section.className='local-preview';section.setAttribute('aria-label','Local Seoul neighborhoods');
 const places=localRegions.map((region,index)=>`<button type="button" class="local-place" data-local-region="${region.id}" aria-label="${region.title}, ${localCards(region.id).length} sign quizzes"><span class="local-place-number">0${index+1} <span>${localCards(region.id).length} SIGNS</span></span><strong>${region.title}</strong><small>${region.ko} · ${region.description}</small></button>`).join('');
 section.innerHTML=`<div class="local-preview-heading"><h2>Local</h2><span>${LOCAL_SIGNS.length} REAL SIGNS</span></div><div class="local-city-card"><div class="local-city-banner"><img class="local-city-photo" src="${SEOUL_LOCAL_PHOTO}" alt="" aria-hidden="true"><span class="local-city-kicker">CHAPTER 01 · SEOUL</span><div class="local-city-title"><strong>Seoul</strong><span>서울</span></div><p>Read real shop signs across four neighborhoods.</p></div><div class="local-place-grid">${places}</div></div><p class="local-preview-note">Choose a neighborhood to start a photo quiz.</p>`;
 $$('[data-local-region]',section).forEach(button=>button.onclick=()=>startLocal(button.dataset.localRegion));
 main.append(section);
}
function fit(){const scale=Math.min(1,(innerWidth-28)/430,(innerHeight-28)/900);document.documentElement.style.setProperty('--scale',String(Math.max(.25,scale)));}
function showLaunchSplash(){const splash=$('#launch-splash');if(!splash)return;setTimeout(()=>{splash.classList.add('leaving');setTimeout(()=>splash.remove(),360);},1250);}
function setText(root,selector,text){const el=$(selector,root);if(el)el.textContent=text;return el;}
function setFirstExact(root,selector,oldText,newText){const el=$$(selector,root).find(item=>item.textContent.trim()===oldText);if(el)el.textContent=newText;return el;}
function hydrateIntro(root){
 root.querySelector('#get-started-btn')?.addEventListener('click',()=>setScreen('tutorial'));
 const buttons=$$('button',root);buttons.at(-1)?.addEventListener('click',()=>{state.introSeen=true;setScreen('home');});
 setFirstExact(root,'p','Swipe through 48 signs from the streets of Seoul. About 5 minutes a session.',`Swipe through ${SIGNS.length} signs from the streets of Korea. About 5 minutes a session.`);
}
function hydrateTutorial(root){
 const buttons=$$('button',root);buttons[0]?.addEventListener('click',()=>{state.introSeen=true;setScreen('home');});
 buttons.at(-1)?.addEventListener('click',()=>start('transport'));
}
function bindNav(root){
 const nav=$$('nav',root).find(el=>el.getAttribute('aria-label')==='Main Navigation'||$$('a,button',el).some(x=>x.textContent.includes('My Signs')));
 if(!nav)return;
 for(const el of $$('a,button',nav)){
  const text=el.textContent.replace(/style|bookmark|settings/g,'').trim();
  const destination=text.includes('My Signs')?'signs':text.includes('Settings')?'settings':'home';
  el.addEventListener('click',event=>{event.preventDefault();navTo(destination);});
 }
}
function navTo(screen){if(screen==='home')setScreen('home');else nav(screen);}
function hydrateHome(root){
 bindNav(root);const all=stats(),main=$('main',root),sections=$$('section',main),hero=sections[0],recent=deckById(state.lastDeck)||DECKS[0],recentItems=SIGNS.filter(item=>item.deck===recent.id),recentStats=stats(recentItems);
 const heroImage=$('img',hero);if(heroImage){heroImage.src=photoFor(recentItems[0]);heroImage.alt=`${recent.title} sign scene`;}
 setText(hero,'.absolute.top-3\\.5 span','LAST PLAYED');setText(hero,'h2',recent.title);
 const heroMeta=$('p',hero);if(heroMeta)heroMeta.innerHTML=`<span class="material-symbols-outlined text-[16px] text-slate-300" data-icon="style">style</span> ${recentItems.length} cards · ${recentStats.due} due today`;
 const startButton=$('button',hero);if(startButton){const t=$('span',startButton);if(t)t.textContent=state.session&&state.session.index<state.session.ids.length&&state.session.deck===recent.id?'Resume':'Start';startButton.onclick=()=>start(recent.id);}
 const statBlock=sections[1],numbers=$$('span.text-slate-900.font-bold',statBlock);[all.new,all.learning,all.known].forEach((value,index)=>{if(numbers[index])numbers[index].textContent=value;});
 const track=$('.h-full.bg-amber-500',statBlock);if(track){const total=Math.max(1,availableSigns().length);track.style.width=`${Math.round(all.learning/total*100)}%`;const mastered=document.createElement('div');mastered.className='home-mastered-progress';mastered.style.width=`${Math.round(all.known/total*100)}%`;track.after(mastered);}
 const streak=$('button[aria-label="Daily Streak"]',root);if(streak){setText(streak,'span:last-child',all.seen?1:0);streak.onclick=()=>toast(all.seen?'Keep noticing signs around you!':'Start a session to begin learning.');const wallet=document.createElement('button');wallet.className='credit-wallet';wallet.type='button';wallet.setAttribute('aria-label',`${state.credits} demo credits. Open wallet`);wallet.innerHTML=`<span class="material-symbols-outlined">toll</span><strong>${state.credits}</strong>`;wallet.onclick=walletDialog;streak.parentElement.prepend(wallet);}
 setText(sections[2],'.uppercase',`${DECKS.length} THEMES`);
 const original=$('article',sections[2]),list=original?.parentElement;if(!original||!list)return;
 list.replaceChildren();
 for(const deck of DECKS){
  const card=original.cloneNode(true),items=SIGNS.filter(item=>item.deck===deck.id),unlocked=isUnlocked(deck.id),seen=items.filter(item=>state.progress[item.id]).length,mastered=items.filter(item=>state.progress[item.id]?.status==='known').length;
  card.dataset.deck=deck.id;card.classList.toggle('theme-locked',!unlocked);card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label',`${deck.title}, ${items.length} signs, ${unlocked?deck.price?'unlocked':'free':`${deck.price} credits to unlock`}`);
  setText(card,'h3',deck.title);const badge=$('h3 + span',card);if(badge){badge.textContent=deck.price?unlocked?'UNLOCKED':`${deck.price} CREDITS`:'FREE';badge.className=`deck-badge ${unlocked?'unlocked':'locked'}`;}
  const description=$('p',card);if(description)description.textContent=unlocked?`${deck.ko} · ${seen}/${items.length} seen · ${mastered} mastered`:`${deck.ko} · ${items.length} signs`;
  const image=$('img',card);if(image){image.src=photoFor(items[0]);image.alt=`${deck.ko} sign scene`;image.classList.toggle('grayscale-[40%]',!unlocked);}
  const imageWrap=image?.parentElement;if(!unlocked&&imageWrap){const overlay=document.createElement('span');overlay.className='deck-lock-overlay material-symbols-outlined';overlay.textContent='lock';imageWrap.append(overlay);}
  const progress=$('.h-full.bg-blue-600',card);if(progress){progress.style.width=`${Math.round(seen/items.length*100)}%`;if(!unlocked)progress.parentElement.hidden=true;}
  const icon=card.lastElementChild;if(icon?.classList?.contains('material-symbols-outlined'))icon.textContent=unlocked?'chevron_right':'lock';
  card.onclick=()=>start(deck.id);card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();start(deck.id);}};list.append(card);
 }
 appendLocalPreview(main);
}
function swipePhotoFocus(root,item){const card=$('#flashcard',root),image=$('#flashcard>img',root);if(!image||!card)return;image.src=photoFor(item);image.alt=`Korean sign scene: ${item.text}`;image.draggable=false;image.style.objectPosition='50% 30%';card.dataset.deck=item.deck;}
function setSwipePreview(root,item){
 const card=$('#flashcard',root);if(!card||!item)return;
 let preview=$('.swipe-next-preview',root);
 if(!preview){preview=document.createElement('div');preview.className='swipe-next-preview';preview.setAttribute('aria-hidden','true');const image=document.createElement('img');image.alt='';image.draggable=false;const title=document.createElement('div');title.className='swipe-preview-title';preview.append(image,title);card.before(preview);}
 preview.dataset.deck=item.deck;preview.querySelector('img').src=photoFor(item);preview.querySelector('.swipe-preview-title').textContent=item.text;
}
function hydrateSwipe(root){
 const item=current();if(!item){setScreen('home');return;}
 const s=state.session,count=s.ids.length,practice=s.choices.filter(c=>c.status==='practice').length,known=s.choices.length-practice;
 $('button[aria-label="Close session"]',root)?.addEventListener('click',()=>setScreen('home'));
 setText(root,'header > div:last-child span',`${s.index+1}/${count}`);
 const bar=$('header .bg-primary-container',root);if(bar)bar.style.width=`${s.index/count*100}%`;
 const badges=$$('section.absolute span',root);if(badges[0])badges[0].textContent=`✕ ${practice}`;if(badges[1])badges[1].textContent=`${known} ✓`;
 swipePhotoFocus(root,item);setSwipePreview(root,sign(s.ids[s.index+1])||item);setText(root,'#flashcard h1',item.text);
 setText(root,'#flashcard p','Swipe left for next · right for previous');
 setText(root,'#badge-know span','BACK');
 $('#reveal-btn',root)?.addEventListener('click',()=>openAnswer('study'));
 const arrows=$$('.gesture-arrow',root);for(const arrow of arrows){const left=arrow.getAttribute('aria-label')==='Previous card';if(left&&s.index===0){arrow.remove();continue;}const fn=()=>slideCard(left?1:-1,left?previousCard:()=>classify('known'),left?sign(s.ids[s.index-1]):null);arrow.addEventListener('click',fn);arrow.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn();}});}
 const card=$('#flashcard',root);let pointer=null;
 card.tabIndex=0;card.setAttribute('role','group');card.setAttribute('aria-label',`Sign card: ${item.text}. Tap or swipe left for next; swipe right for previous card.`);
 card.onclick=e=>{if(cardTransitioning||e.target.closest('button,.gesture-arrow'))return;slideCard(-1,()=>classify('practice'));};
 card.onkeydown=e=>{if(e.target===card&&(e.key==='Enter'||e.key===' ')){e.preventDefault();slideCard(-1,()=>classify('practice'));}};
 root.onpointerdown=e=>{if(cardTransitioning||e.button!==0||!e.isPrimary||e.target.closest('button,a,[role="button"],input,textarea,select'))return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,engaged:false,tapCard:card.contains(e.target)};};
 root.onpointermove=e=>{if(!pointer||e.pointerId!==pointer.id)return;const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;if(!pointer.engaged){if(Math.abs(dy)>15&&Math.abs(dy)>Math.abs(dx)){pointer=null;return;}if(Math.abs(dx)<10||Math.abs(dx)<Math.abs(dy)*1.35)return;pointer.engaged=true;root.setPointerCapture(e.pointerId);card.classList.add('dragging');}if((dx<0?-1:1)!==pointer.previewDirection){pointer.previewDirection=dx<0?-1:1;setSwipePreview(root,dx<0?sign(s.ids[s.index+1])||item:sign(s.ids[s.index-1])||item);}pointer.dx=dx;if(dx>0&&s.index===0){card.style.transform='';card.style.filter='';return;}card.style.transform=`translateX(${dx}px)`;card.style.filter=`blur(${Math.min(4,Math.abs(dx)/35)}px)`;const know=$('#badge-know',root),study=$('#badge-dontknow',root);if(know)know.style.opacity=String(dx>0?Math.min(1,Math.abs(dx)/80):0);if(study)study.style.opacity=String(dx<0?Math.min(1,Math.abs(dx)/80):0);if(e.cancelable)e.preventDefault();};
 root.onpointerup=e=>{if(!pointer||e.pointerId!==pointer.id)return;const dx=pointer.dx,swiped=pointer.engaged&&Math.abs(dx)>=Math.max(75,card.offsetWidth*.19),tapped=!pointer.engaged&&pointer.tapCard&&Math.abs(e.clientX-pointer.x)<12&&Math.abs(e.clientY-pointer.y)<12;pointer=null;card.classList.remove('dragging');if(swiped){if(dx<0){slideCard(-1,()=>classify('practice'));return;}if(s.index>0){slideCard(1,previousCard,sign(s.ids[s.index-1]));return;}}if(tapped){slideCard(-1,()=>classify('practice'));return;}card.style.transform='';card.style.filter='';const know=$('#badge-know',root),study=$('#badge-dontknow',root);if(know)know.style.opacity='0';if(study)study.style.opacity='0';};
 root.onpointercancel=()=>{pointer=null;card.classList.remove('dragging');card.style.transform='';card.style.filter='';};
 root.ondragstart=e=>e.preventDefault();
}
function hydrateAnswer(root){
 const item=current();if(!item){setScreen('home');return;}
 const sheet=$('section[aria-label="Sign Answer"]',root),s=state.session;
 const handle=$('.answer-drag-handle',sheet);let pull=null,closing=false;
 if(handle){
  handle.onpointerdown=e=>{if(e.button!==0||!e.isPrimary||closing)return;pull={id:e.pointerId,y:e.clientY,dy:0};handle.setPointerCapture(e.pointerId);sheet.classList.add('pulling');e.preventDefault();};
  handle.onpointermove=e=>{if(!pull||e.pointerId!==pull.id)return;pull.dy=Math.max(0,e.clientY-pull.y);sheet.style.transform=`translateY(${pull.dy}px)`;e.preventDefault();};
  handle.onpointerup=e=>{if(!pull||e.pointerId!==pull.id)return;const dy=pull.dy;pull=null;sheet.classList.remove('pulling');if(dy>=55||dy<12){closing=true;sheet.style.transition='transform .18s ease-in';sheet.style.transform='translateY(100%)';setTimeout(back,180);}else sheet.style.transform='';};
  handle.onpointercancel=()=>{pull=null;sheet.classList.remove('pulling');sheet.style.transform='';};
  handle.onkeydown=e=>{if(e.key==='Enter'||e.key===' '||e.key==='ArrowDown'){e.preventDefault();back();}};
 }
 $$('header button',root)[0]?.addEventListener('click',back);
 const currentIndex=s?.index||0,total=s?.ids.length||1;
 setText(root,'header .text-content-muted',answerMode==='detail'?'':`${currentIndex+1}/${total}`);
 const bar=$('header .bg-primary-container',root);if(bar)bar.style.width=`${currentIndex/total*100}%`;
 const status=$$('section[aria-label="Session Counters"] .font-bold',root);if(status[0])status[0].textContent=s?.choices.filter(c=>c.status==='practice').length||0;if(status[1])status[1].textContent=s?.choices.filter(c=>c.status==='known').length||0;
 const backdrop=$('.absolute.inset-0.z-0 img',root);if(backdrop)backdrop.src=photoFor(item);
 const heading=$('h1',sheet);if(heading)heading.textContent=item.text;
 const thumbnail=$('img',sheet);if(thumbnail){thumbnail.src=photoFor(item);thumbnail.alt=`${item.text} sign`;}
 const roman=$('h1 + button',sheet)?.parentElement?.nextElementSibling;if(roman){roman.innerHTML=state.settings.roman?`[${esc(item.text)}] <span class="text-content-muted mx-1">·</span> ${esc(item.roman)}`:'';roman.hidden=!state.settings.roman;}
 setText(sheet,'h2',item.meaning);
 setText(sheet,'aside p',item.tip);
 const label=$('.tracking-wide.font-bold',sheet);if(label&&answerMode==='detail')label.textContent='SIGN DETAILS';
 $('button[aria-label="Listen to pronunciation"]',sheet)?.addEventListener('click',()=>playAudio(item));
 const next=$$('button',sheet).at(-1);if(next){if(answerMode==='detail')next.innerHTML='Back to My Signs <span class="material-symbols-outlined">arrow_forward</span>';next.addEventListener('click',nextAnswer);}
}
function statusBadge(record){return !record?['New','#f1f5f9','#475569','#94a3b8']:record.status==='known'?['Mastered','#eef4ff','#174eae','#1556c5']:['Learning','#fff0f3','#a92439','#cf2b40'];}
function filteredSigns(){return availableSigns().filter(item=>{const p=state.progress[item.id],matches=filter==='all'||filter==='learning'&&p?.status==='practice'||filter==='mastered'&&p?.status==='known';return matches&&`${item.text} ${item.meaning}`.toLocaleLowerCase().includes(query.toLocaleLowerCase());});}
function updateList(root){
 const container=root._signList,template=root._signTemplate;if(!container||!template)return;
 container.replaceChildren();
 const results=filteredSigns();if(!results.length){container.innerHTML='<div class="empty-message">No signs match this search or filter.</div>';return;}
 for(const item of results){
  const card=template.cloneNode(true),p=state.progress[item.id],badge=card.children[1]?.firstElementChild,[label,bg,color,dot]=statusBadge(p);
  card.dataset.id=item.id;card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label',`${item.text}, ${item.meaning}, ${label}`);
  setText(card,'h2',item.text);setText(card,'p',item.meaning);const image=$('img',card);if(image){image.src=photoFor(item);image.alt=`${item.text} sign`;}
  if(badge){badge.innerHTML=`<span class="w-1.5 h-1.5 rounded-full" style="background:${dot}"></span>${label}`;badge.style.background=bg;badge.style.color=color;badge.style.borderColor=dot;}
  card.onclick=()=>openAnswer('detail',item.id);card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();card.click();}};container.append(card);
 }
}
function hydrateSigns(root){
 bindNav(root);const card=$('article',root);root._signList=card?.parentElement;root._signTemplate=card?.cloneNode(true);const s=stats(),tabs=$$('nav[aria-label="Sign status filter"] button',root),counts=[`All ${availableSigns().length}`,`Learning ${s.learning}`,`Mastered ${s.known}`];
 tabs.forEach((tab,index)=>{const on=filter===['all','learning','mastered'][index];tab.textContent=counts[index];tab.setAttribute('aria-pressed',String(on));tab.classList.toggle('bg-white',on);tab.classList.toggle('shadow-sm',on);tab.style.background=on?'#fff':'transparent';tab.style.boxShadow=on?'0 1px 3px rgba(15,23,42,.1)':'none';tab.style.color=on?'#1556c5':'#475569';tab.style.fontWeight=on?'700':'500';tab.onclick=()=>{filter=['all','learning','mastered'][index];render();};});
 const input=$('input',root);if(input){input.value=query;input.addEventListener('input',e=>{query=e.target.value;updateList(root);});}
 const voice=$('button[aria-label="Voice search"]',root);if(voice)voice.onclick=()=>toast('Type a Korean or English word in the search box.');
 const more=$('button[aria-label="More options"]',root);if(more)more.onclick=()=>dialog('My Signs','Search, filter, and open each sign to see its meaning and hear it.','Got it',()=>{});
 updateList(root);
}
function toggleSwitch(button,key){state.settings[key]=!state.settings[key];persist();render();}
function hydrateSettings(root){
 bindNav(root);
 $('button[aria-label="Search settings"]',root)?.parentElement?.remove();
 const voiceButtons=$$('.voice-options button[data-voice]',root);
 for(const button of voiceButtons){
  const gender=button.dataset.voice;
  button.setAttribute('aria-pressed',String(state.settings.voiceGender===gender));
  button.onclick=()=>{state.settings.voiceGender=gender;persist();voiceButtons.forEach(option=>option.setAttribute('aria-pressed',String(option.dataset.voice===gender)));playAudio(sign('subway'));};
 }
 const switches=$$('button[role="switch"]',root),keys=['autoAudio','roman','haptics','keepProgress'];
 switches.forEach((button,index)=>{const key=keys[index],on=state.settings[key];button.setAttribute('aria-checked',String(on));button.setAttribute('aria-label',({autoAudio:'Auto-play audio',roman:'Show romanization',haptics:'Haptics',keepProgress:'Keep progress on this device'})[key]);button.style.background=on?'#1556c5':'#cbd5e1';const thumb=button.firstElementChild;if(thumb)thumb.style.transform=on?'translateX(24px)':'translateX(0)';button.onclick=()=>toggleSwitch(button,key);});
 const sections=$$('main>section',root);const content=sections[1],privacy=sections[2],about=sections[3];
 const view=$('button',content);if(view)view.onclick=()=>nav('home');
 const credits=content?.querySelector('.cursor-pointer');if(credits)activateRow(credits,walletDialog);
 const resetRow=$$('p',privacy).find(p=>p.textContent.trim()==='Reset progress')?.closest('.group');if(resetRow)activateRow(resetRow,reset);
 const aboutRow=about?.querySelector('.cursor-pointer');if(aboutRow)activateRow(aboutRow,()=>dialog('About this prototype',`SignSwipe Korea · interactive mobile design with ${SIGNS.length} sample signs in six themes. Credits and unlocks are simulated and stored only in this browser.`, 'Close',()=>{}));
}
function activateRow(row,fn){row.tabIndex=0;row.setAttribute('role','button');row.onclick=fn;row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn();}};}
function summaryHTML(){const choices=state.session?.choices||[],practice=choices.filter(c=>c.status==='practice').length,known=choices.length-practice;return `<section class="summary-page"><div class="summary-icon">✓</div><h1>A little more Korea,<br>understood.</h1><p>You studied ${choices.length} real-world signs.<br>Practice signs return tomorrow.</p><div class="summary-stats"><div><strong>${practice}</strong><span>Review again</span></div><div><strong>${known}</strong><span>I know this</span></div></div><div class="summary-buttons"><button data-action="undo" ${state.undo?'':'disabled'}>↶ Undo last choice</button><button data-action="home">Back to Learn</button></div></section>`;}
function render(){
 const app=$('#app'),localScreens={localQuiz:localQuizHTML,localInfo:localInfoHTML,localSummary:localSummaryHTML},screen=state.screen==='summary'?'summary':state.screen in localScreens?state.screen:state.screen in SCREENS?state.screen:'home';
 app.innerHTML=`<div class="screen-slot" data-screen="${screen}">${screen==='summary'?summaryHTML():screen in localScreens?localScreens[screen]():SCREENS[screen]}</div>`;
 const root=$('.screen-slot');
 if(['home','signs','settings'].includes(screen)){const mainNav=$$('nav',root).find(n=>n.textContent.includes('My Signs')&&n.textContent.includes('Settings'));const navWrap=mainNav?.closest('.fixed');if(navWrap){navWrap.classList.add('app-bottom-nav-wrap');mainNav.classList.add('app-bottom-nav');$$(':scope > a, :scope > button',mainNav).forEach(tab=>tab.classList.add('app-bottom-tab'));root.append(navWrap);}}
 if(screen==='intro')hydrateIntro(root);else if(screen==='tutorial')hydrateTutorial(root);else if(screen==='home')hydrateHome(root);else if(screen==='swipe')hydrateSwipe(root);else if(screen==='answer')hydrateAnswer(root);else if(screen==='signs')hydrateSigns(root);else if(screen==='settings')hydrateSettings(root);else if(screen in localScreens)hydrateLocal(root);
 root.querySelectorAll('[data-action="home"]').forEach(b=>b.onclick=()=>setScreen('home'));root.querySelectorAll('[data-action="undo"]').forEach(b=>b.onclick=undo);
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){back();return;}if(state.screen==='swipe'&&e.key==='ArrowLeft'){e.preventDefault();slideCard(-1,()=>classify('practice'));}else if(state.screen==='swipe'&&e.key==='ArrowRight'){e.preventDefault();if(state.session?.index>0)slideCard(1,previousCard,sign(state.session.ids[state.session.index-1]));}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAudio();});
window.addEventListener('resize',fit);
window.SignSwipePreview={getState:()=>clone(state),getScreen:()=>state.screen,signs:SIGNS.map(s=>({id:s.id,text:s.text,meaning:s.meaning,deck:s.deck})),localSigns:LOCAL_SIGNS.map(s=>({id:s.id,region:s.region,store_name:s.store_name,answer:s.answer})),storageKey:KEY};
fit();render();showLaunchSplash();
})();
