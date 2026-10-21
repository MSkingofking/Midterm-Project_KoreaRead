'use strict';
const STORE_KEY = 'signswipe-mobile-design-v2';
const categories = [
  ['all','All signs','grid'], ['food_drink','Food & drink','cup'],
  ['shopping_daily','Shops & daily life','shop'], ['transport','Transport','train'],
  ['stays_facilities','Stays & facilities','bed'], ['health_services','Health & services','cross'],
  ['notices','Notices','sign']
];
const paths = {
  close:'<path d="m6 6 12 12M18 6 6 18"/>', back:'<path d="m14 5-7 7 7 7M7 12h14"/>',
  right:'<path d="m10 5 7 7-7 7M17 12H3"/>', chevron:'<path d="m9 5 7 7-7 7"/>', down:'<path d="m6 9 6 6 6-6"/>',
  settings:'<path d="m9 3-1 3-3 1-2 3 2 2v3l2 3 3-1 2 2 3-2h3l2-3-1-3 2-2-2-3-3-1-1-3Z"/><circle cx="12" cy="12" r="3"/>',
  sound:'<path d="M11 4 6 8H3v8h3l5 4ZM15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14"/>',
  stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>', undo:'<path d="M4 11a8 8 0 1 1 2 7M4 4v7h7"/>',
  expand:'<path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5"/>', grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  cup:'<path d="M4 8h12v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4ZM16 9h2a3 3 0 0 1 0 6h-2M7 3v2M12 3v2"/>',
  shop:'<path d="M3 10h18l-2-6H5ZM5 10v10h14V10M9 20v-7h6v7"/>',
  train:'<rect x="5" y="3" width="14" height="16" rx="4"/><path d="M5 11h14M9 3v8M15 3v8M7 21l2-2M17 21l-2-2"/><circle cx="9" cy="15" r="1"/><circle cx="15" cy="15" r="1"/>',
  bed:'<path d="M3 7v13M21 13v7M3 16h18M3 11h15a3 3 0 0 1 3 3v2M7 8h4v3H7Z"/>',
  cross:'<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z"/>',
  sign:'<path d="M12 3v18M4 5h14l3 4-3 4H4Z"/>', book:'<path d="M12 5C9 3 6 3 3 4v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1ZM12 5v15"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>',
  alert:'<path d="m12 3 10 18H2Z"/><path d="M12 9v5M12 17v.1"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m3 16 5-5 4 4 3-3 6 6"/><circle cx="16" cy="8" r="1"/>',
  card:'<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.1"/>'
};
const $ = (q, base=document) => base.querySelector(q);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.sign}</svg>`;
const cat = key => categories.find(c => c[0]===key) || categories[0];
const signById = id => CONTENT.find(s => s.id===id);
const copy = value => JSON.parse(JSON.stringify(value));
const ui = {screen:'home',modal:null,introStep:0,introOrigin:'first',busy:false,error:null,retry:null,
  playing:null,entering:false,browse:null,photoParent:null,zoom:1,panX:0,panY:0,failOnce:false,
  photoError:false,audioError:false,dayOffset:0,creditOpen:null,resetOrigin:null,focusReturn:null};
let state, audioPlayer=null, toastTimer, lastScreen=null;
const badPhotos = new Set();
function defaults(){return {version:1,onboardingSeen:false,category:'all',lastRoot:'home',progress:{},session:null,undo:null};}
function dateString(date){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;}
function today(){const d=new Date();d.setDate(d.getDate()+ui.dayOffset);return dateString(d);}
function addDays(day,days){const [y,m,d]=day.split('-').map(Number);const result=new Date(y,m-1,d,12);result.setDate(result.getDate()+days);return dateString(result);}
function scope(category=state.category){return CONTENT.filter(s=>category==='all'||s.category===category);}
function stats(category=state.category){const signs=scope(category);return {total:signs.length,seen:signs.filter(s=>state.progress[s.id]).length,new:signs.filter(s=>!state.progress[s.id]).length,due:signs.filter(s=>state.progress[s.id]?.nextReviewDate<=today()).length};}
function candidates(mode='learn',category=state.category){
  const signs=scope(category);
  const due=signs.filter(s=>state.progress[s.id]?.nextReviewDate<=today()).sort((a,b)=>state.progress[a.id].nextReviewDate.localeCompare(state.progress[b.id].nextReviewDate)||a.id.localeCompare(b.id));
  return [...due,...(mode==='learn'?signs.filter(s=>!state.progress[s.id]):[])].map(s=>s.id).slice(0,10);
}
function currentSign(){const id=ui.screen==='browse'?ui.browse?.queue[ui.browse.index]:state.session?.queue[state.session.index];return signById(id);}
function active(){return state.session?.status==='active';}
function commit(next){
  if(ui.failOnce){ui.failOnce=false;throw new Error('Simulated storage error');}
  localStorage.setItem(STORE_KEY,JSON.stringify(next));state=next;
}
function persist(next,success,kind='generic',retry){
  try{commit(next);ui.error=null;ui.retry=null;success();}
  catch{ui.error={kind};ui.retry=retry||(()=>persist(next,success,kind));render();}
}
function announce(text){const el=$('#toast');clearTimeout(toastTimer);el.textContent=text;el.classList.add('visible');toastTimer=setTimeout(()=>el.classList.remove('visible'),3000);}
function clearToast(){clearTimeout(toastTimer);$('#toast').classList.remove('visible');}
function header(title,{back='back',counter='',brand=false}={}){
  const start=brand?`<div class="appbar-title"><span class="brand-mini" lang="ko">한</span>SignSwipe<span class="brand-seoul">SEOUL</span></div>`:back?`<button class="icon-btn" data-action="${back}" aria-label="${back==='home'?'Close':'Back'}">${icon(back==='home'?'close':'back')}</button><h1 class="appbar-title">${esc(title)}</h1>`:`<span class="appbar-spacer"></span><h1 class="appbar-title">${esc(title)}</h1>`;
  return `<header class="appbar">${start}${brand?`<button class="icon-btn" data-action="settings" aria-label="Settings">${icon('settings')}</button>`:counter?`<span class="counter">${esc(counter)}</span>`:'<span class="appbar-spacer"></span>'}</header>`;
}
function errorBanner(where='main'){
  if(!ui.error || (ui.error.kind==='modal' && where!=='modal') || (ui.error.kind!=='modal' && where==='modal'))return '';
  const kind=ui.error.kind;
  const text=ui.error.message||(kind==='choice'?"Your choice wasn’t saved. Try again or cancel this choice.":kind==='undo'?"Your last choice couldn’t be undone.":kind==='reset'?"Progress couldn’t be reset. Try again.":"Couldn’t save this change. Try again.");
  return `<div class="error-banner" role="alert">${text}<div class="error-actions"><button data-action="retry">Try again</button><button data-action="cancel-error">${kind==='choice'?'Cancel choice':'Dismiss'}</button></div></div>`;
}
function audioControl(sign,wide=false){
  const failed=ui.audioError||ui.audioFailure===sign.id,playing=ui.playing===sign.id;
  const label=failed?'Retry audio':playing?'Stop audio':'Play pronunciation';
  return `<button data-action="audio" class="${wide?'meaning-audio':'audio-control'} ${playing?'playing':''} ${failed?'failed':''}" aria-label="${label}" title="${label}">${icon(playing?'stop':failed?'undo':'sound')}${wide?esc(label):''}</button>`;
}
function target(sign){const [x,y,w,h]=sign.region;return `<span class="target-box" style="left:${x*100}%;top:${y*100}%;width:${w*100}%;height:${h*100}%" aria-hidden="true"></span>`;}
function photo(sign,viewer=false){
  if(ui.photoError||badPhotos.has(sign.photo))return `<div class="photo-box photo-error">${icon('image')}<span>Photo unavailable.<br>You can still read the text and check its meaning.</span></div>`;
  return `<div class="${viewer?'photo-surface':'photo-box'}" ${viewer?'id="photo-surface"':''}><img src="${IMAGES[sign.photo]}" alt="Sign photo. Target text: ${esc(sign.text)}. A sign at a street-side facility." draggable="false" data-photo="${esc(sign.photo)}">${target(sign)}${viewer?'':`<button data-action="photo" class="expand-btn" aria-label="Expand photo">${icon('expand')}</button>`}</div>`;
}
function introHTML(){
  const step=ui.introStep;
  const dots='<div class="steps" aria-label="Step '+(step+1)+' of 3">'+[0,1,2].map(i=>'<i class="'+(i===step?'active':'')+'"></i>').join('')+'</div>';
  if(step===0)return `<section class="screen intro welcome"><img class="welcome-photo" src="${IMAGES.hero||IMAGES.restaurant}" alt="Korean storefront at night"><div class="welcome-shade"></div><span class="deck-badge"><i></i> SEOUL STREET DECK</span><div class="welcome-content"><div class="eyebrow-app">SIGNSWIPE KOREA</div><h1 class="title">Read real Korean<br>street signs</h1><p class="subtitle">A little Hangul. A whole new city.<br>Explore ${CONTENT.length} signs, one swipe at a time.</p>${dots}${errorBanner()}<button class="primary full" data-action="intro-next">Get started ${icon('right')}</button><button class="text-btn full" data-action="intro-skip">I know how it works · Skip intro</button></div></section>`;
  const rule=step===2;
  return `<section class="screen intro tutorial"><header class="appbar"><button class="icon-btn" data-action="intro-back" aria-label="Back">${icon('back')}</button><span class="step-pill">STEP ${step+1}/3</span><button class="icon-btn" data-action="intro-skip" aria-label="Skip introduction">${icon('close')}</button></header><div class="screen-body"><div class="tutorial-art">${rule?'<div class="rule-icons"><div><span class="rule-circle no">×</span><b>← Swipe left</b></div><span class="rule-dots">•••</span><div><span class="rule-circle yes">✓</span><b>Swipe right →</b></div></div>':`<div class="mini-sign"><img src="${IMAGES.station}" alt="Subway entrance sign"><span lang="ko">지하철</span><div class="mini-answer">${icon('sound')} Subway <small>ji-ha-cheol</small></div></div>`}</div><div class="tutorial-copy"><span class="feature-pill">${icon(rule?'card':'sound')}${rule?'Core mechanic':'A little discovery'}</span><h1 class="title">${rule?'One simple rule':'Look. Read. Reveal.'}</h1><p class="subtitle">${rule?'Swipe right if you can read the sign <strong>and</strong> know what it means.':'Try reading the sign yourself. Tap to reveal its meaning and hear the Korean pronunciation.'}</p><p class="tutorial-note">${rule?"Not sure? Swipe left to see the answer.<br>We’ll save it for practice tomorrow.":'Real-world words for your everyday adventures in Korea.'}</p></div><div class="intro-footer">${dots}${errorBanner()}<button class="primary full" data-action="intro-next">${rule?'Start learning':'Got it, next'} ${icon('right')}</button></div></div></section>`;
}
function homeHTML(){
  const st=stats(),c=candidates().length;
  const resume=active()?`<section class="resume-panel"><h3>Continue your session</h3><p>${state.session.mode==='review'?'Review':'Learning'} · ${esc(cat(state.session.category)[1])}<br>${state.session.index} of ${state.session.queue.length} classified</p><button class="secondary full" data-action="resume">Resume ${icon('right')}</button></section>`:'';
  return `<section class="screen home">${header('',{brand:true})}<div class="screen-body"><section class="home-hero"><div class="eyebrow-app">LITTLE SIGNS. EVERYDAY DISCOVERIES.</div><h1 class="title">Read the signs<br>around you.</h1><p class="subtitle">Learn a few signs at a time.</p><div class="home-photo-strip" aria-hidden="true"><img src="${IMAGES.cafe}" alt=""><img src="${IMAGES.station}" alt=""><img src="${IMAGES.shop}" alt=""><span class="home-photo-label">${icon('sign')}A little closer to Korea</span></div></section><div class="section-label">Category</div><button class="category-select" data-action="categories">${icon(cat(state.category)[2])}<span>${esc(cat(state.category)[1])}</span>${icon('down')}</button><div class="stats-panel"><div><span class="stat-number">${st.due}</span><p class="stat-label">to review today</p></div><div><span class="stat-number">${st.new}</span><p class="stat-label">new signs</p></div><div class="seen-line"><span>Seen ${st.seen} of ${st.total}</span><span class="seen-track" aria-hidden="true"><span style="width:${st.total?st.seen/st.total*100:0}%"></span></span></div></div>${errorBanner()}${resume}${!c?'<div class="empty-box"><h3>No signs due today</h3><p>Browse signs now or come back when a review is due.</p></div>':''}<div class="home-actions"><div><button class="primary full" data-action="start" ${!c?'disabled':''}>${active()?'Start new session':'Start learning'}${icon('right')}</button><p class="helper">${c?`Up to ${c} signs`:'No signs available for a new session'}</p></div><div><button class="secondary full" data-action="review" ${!st.due?'disabled':''}>${icon('undo')}Review today</button><p class="helper">${st.due?`Review up to ${Math.min(st.due,10)} signs`:'No reviews due today'}</p></div><button class="text-btn full" data-action="browse">Browse all signs ${icon('chevron')}</button></div><p class="footer-note">${icon('lock')}Progress is saved on this device.</p></div></section>`;
}
function cardHTML(){
  const browse=ui.screen==='browse',session=browse?ui.browse:state.session,sign=currentSign();
  if(!session||!sign)return errorScreenHTML('content');
  const q=session.queue.length,i=session.index+1;
  const no=browse?0:session.choices.filter(c=>c.direction==='practice').length,yes=browse?0:session.choices.length-no;
  const previous=state.undo?signById(state.undo.id):null;
  return `<section class="screen learn ${browse?'browse':''}"><header class="appbar lesson-header"><button class="icon-btn" data-action="home" aria-label="Close">${icon('close')}</button><div class="lesson-heading"><div class="lesson-progress" role="progressbar" aria-label="Signs classified" aria-valuemin="0" aria-valuemax="${q}" aria-valuenow="${session.index}"><span style="width:${session.index/q*100}%"></span></div><b>${browse?'Explore the signs':session.mode==='review'?'A little practice':'Read the city'}</b></div><span class="counter">${i}/${q}</span></header><div class="screen-body">${errorBanner()}<div class="card-stack"><div class="score-badges"><span class="score-no">× ${no}</span><span class="score-yes">${yes} ✓</span></div><article class="sign-card ${ui.entering?'entering':''}" id="swipe-card">${photo(sign)}<div class="card-shade"></div><div class="swipe-stamp" id="swipe-stamp" aria-hidden="true"></div>${browse?'':`<button class="card-arrow left" data-action="classify-left" aria-label="More practice. Review this sign again tomorrow.">${icon('back')}</button><button class="card-arrow right" data-action="classify-right" aria-label="I know this. Review this sign again in 7 days.">${icon('right')}</button>`}<div class="card-caption"><div class="category-tag">${icon(cat(sign.category)[2])}${esc(cat(sign.category)[1])} · KOREA</div><h2 class="word" id="current-word" tabindex="-1" lang="ko">${esc(sign.text)}</h2><p class="card-question">Do you recognize this sign?</p><button class="meaning-button" data-action="meaning">${icon('book')} Tap to reveal the answer</button></div></article></div><div class="lesson-actions">${browse?`<p class="helper">Explore freely. Your progress stays the same.</p><div class="browse-actions"><button class="secondary" data-action="browse-prev" ${session.index===0?'disabled':''}>${icon('back')}Previous</button><button class="primary" data-action="${i===q?'home':'browse-next'}">${i===q?'Back to home':'Next'}${icon('right')}</button></div>`:`<div class="swipe-legend"><span>← Don’t know yet</span><span>I know this →</span></div><button class="undo-button" data-action="undo" ${!state.undo||ui.busy?'disabled':''}><span class="last-sign">${previous?esc(previous.text)+' · '+esc(previous.meaning):'Every sign is a small discovery'}</span><span>${icon('undo')} Undo</span></button>`}</div></div></section>`;
}
function summaryHTML(){
  const s=state.session;if(!s)return homeHTML();
  const p=s.choices.filter(c=>c.direction==='practice').length,k=s.choices.length-p,c=candidates(s.mode,s.category).length;
  const sameDate=s.choices.every(a=>a.actionLocalDate===today());
  return `<section class="screen summary">${header('Session complete',{back:null})}<div class="screen-body"><div class="complete-art" aria-hidden="true"><span class="complete-circle">${icon('card')}</span><span class="complete-spark one">✦</span><span class="complete-spark two">✦</span></div><h1 class="title">A little more<br>Korea, understood.</h1><p class="subtitle">You went through ${s.queue.length} signs.<br>${s.mode==='review'?'Review':'Learning'} · ${esc(cat(s.category)[1])}</p><div class="result-grid"><div class="result-box orange"><strong>${p}</strong><small>More practice</small></div><div class="result-box green"><strong>${k}</strong><small>I know this</small></div></div><p class="schedule-note">${sameDate?'Signs marked More practice come back tomorrow.<br>Signs marked I know this come back in 7 days.':'Your choices set when these signs appear for review.'}</p>${errorBanner()}${state.undo?`<button class="undo-button" data-action="undo">${icon('undo')}Undo last choice</button>`:''}${!c?'<div class="empty-box"><h3>You’re done for now</h3><p>There are no more signs due in this category.</p></div>':''}<div class="summary-actions">${c?`<button class="primary full" data-action="next-session">Next ${c} signs${icon('right')}</button>`:'<button class="primary full" data-action="browse">Browse all signs</button>'}<button class="secondary full" data-action="home">Back to home</button></div></div></section>`;
}
function settingsHTML(){return `<section class="screen">${header('Settings',{back:'home'})}<div class="screen-body settings-body">${errorBanner()}<div class="settings-section"><span class="section-label">Getting started</span><button class="settings-row" data-action="help">${icon('book')}<span>How to use</span>${icon('chevron')}</button></div><section class="settings-section"><span class="section-label">Learning</span><div class="settings-info"><h3>${icon('sound')}Pronunciation audio</h3><p>Tap the speaker on a sign to listen. If you can’t hear it, check your device volume.</p></div></section><section class="settings-section"><span class="section-label">Your progress</span><div class="settings-info"><h3>${icon('lock')}Saved on this device</h3><p>Progress stays on this device. Removing the app or changing devices may remove your progress.</p></div></section><div class="settings-section"><span class="section-label">About</span><button class="settings-row" data-action="credits">${icon('image')}<span>Content credits</span>${icon('chevron')}</button></div><div class="settings-section"><button class="settings-row reset-row" data-action="reset">${icon('trash')}<span>Reset progress</span>${icon('chevron')}</button></div><p class="version-info">App version 1.1 · Design prototype<br>Content version 0.1 · 10 sample signs</p></div></section>`;}
function creditsHTML(){return `<section class="screen credits">${header('Content credits',{back:'settings'})}<div class="screen-body"><p class="subtitle">Photos and audio used in this app.</p><div class="credits-note">These images are AI-generated visual studies for this design prototype, not documentary photographs. Pronunciation clips are synthesized Korean audio; production content needs human review.</div>${CONTENT.map(s=>`<section class="credit-row"><button data-action="credit-toggle" data-id="${s.id}" aria-expanded="${ui.creditOpen===s.id}"><span><span class="credit-word" lang="ko">${esc(s.text)}</span><small>${esc(cat(s.category)[1])}</small></span>${icon(ui.creditOpen===s.id?'down':'chevron')}</button>${ui.creditOpen===s.id?'<div class="credit-description">Photo: OpenAI image generation, created for this prototype.<br>Audio: Microsoft Heami Korean synthesized sample.<br>No real business affiliation is implied.</div>':''}</section>`).join('')}</div></section>`;}
function errorScreenHTML(kind){return `<section class="screen error-screen">${header('',{back:null})}<div class="screen-body"><div class="error-mark">${icon('alert')}</div><h1 class="title">${kind==='storage'?'Your progress couldn’t be opened':'Signs couldn’t be loaded'}</h1><p class="subtitle">${kind==='storage'?'Try again. If the problem continues, you can reset your progress.':'The learning content is unavailable. Close and reopen the app, or try again.'}</p><button class="primary full" data-action="retry-boot">Try again</button>${kind==='storage'?'<button class="text-btn full" data-action="reset">Reset progress</button>':''}</div></section>`;}
function sheet(title,body,extra=''){return `<div class="overlay-backdrop" data-action="dismiss-overlay"><section class="sheet ${extra}" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><div class="sheet-handle" aria-hidden="true"></div><header class="sheet-head"><h2 id="dialog-title" tabindex="-1">${title}</h2><button class="icon-btn" data-action="close-overlay" aria-label="Close">${icon('close')}</button></header><div class="sheet-content">${body}</div></section></div>`;}
function overlayHTML(){
  if(ui.modal==='categories')return sheet('Choose a category',errorBanner('modal')+categories.map(([key,label,ic])=>`<button class="category-row ${state.category===key?'selected':''}" data-action="choose-category" data-id="${key}" role="radio" aria-checked="${state.category===key}"><span class="category-icon">${icon(ic)}</span><span class="row-text">${esc(label)}<small>${scope(key).length} signs</small></span><span class="radio" aria-hidden="true"></span></button>`).join(''));
  if(ui.modal==='meaning'){
    const s=currentSign(),d=wordDetails[s.id],pending=ui.pendingChoice==='practice';
    return sheet(pending?"NOT YET · HERE’S THE ANSWER":'A LITTLE MORE KOREA, UNDERSTOOD',`<div class="answer-heading"><button class="answer-photo" data-action="photo" aria-label="Expand photo"><img src="${IMAGES[s.photo]}" alt="${esc(s.text)} sign"></button><div><div class="answer-term"><h3 class="korean-word" lang="ko">${esc(s.text)}</h3>${audioControl(s)}</div><p class="romanization">${esc(d.roman)}</p></div></div><h3 class="english-word">${esc(s.meaning)}</h3><div class="word-parts">${d.parts.map(([ko,en])=>`<span><b lang="ko">${esc(ko)}</b> ${esc(en)}</span>`).join('')}</div><div class="travel-tip">${icon('info')}<p>${esc(d.tip)}</p></div>${ui.audioFailure===s.id?'<p class="helper" role="alert">Audio couldn’t play. Try again.</p>':''}${pending?'<p class="review-promise">↻ Tap Next to review this sign tomorrow.</p>':'<p class="review-promise">Listen, take your time, then make your choice.</p>'}<button class="primary full" data-action="${pending?'answer-next':'close-overlay'}">${pending?'Next':'Back to sign'} ${icon('right')}</button>`,'meaning-sheet '+(pending?'not-yet':''));
  }
  if(ui.modal==='photo'){const s=currentSign();return `<section class="photo-overlay" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><header class="appbar"><h2 class="appbar-title" id="dialog-title" tabindex="-1">Photo</h2><button class="icon-btn" data-action="close-overlay" aria-label="Close">${icon('close')}</button></header><div class="photo-viewport" id="photo-viewport">${photo(s,true)}</div><div class="zoom-controls"><button data-action="zoom-out" aria-label="Zoom out">${icon('minus')}</button><button class="zoom-reset" data-action="zoom-reset" aria-label="Reset zoom">${ui.zoom.toFixed(1)}×</button><button data-action="zoom-in" aria-label="Zoom in">${icon('plus')}</button></div><p class="photo-tip">Pinch to zoom.<br>The outline marks the text you’re learning.</p></section>`;}
  if(ui.modal==='replace'||ui.modal==='reset'){
    const reset=ui.modal==='reset',s=state.session;
    const title=reset?'Reset all progress?':'Start a new session?';
    const description=reset?(ui.resetOrigin==='storageerror'?'Your saved progress can’t be opened. Resetting will remove it and restore the default app settings.':'This removes your choices, review schedule, and current session from this device. This can’t be undone.'):'Your saved choices will stay. The unfinished session will be replaced.';
    const meta=!reset?`<p class="dialog-meta">Current: ${s.mode==='review'?'Review':'Learning'} · ${esc(cat(s.category)[1])} · ${s.index} of ${s.queue.length} classified<br>New: ${ui.startMode==='review'?'Review':'Learning'} · ${esc(cat(state.category)[1])} · Up to ${candidates(ui.startMode).length} signs</p>`:'';
    return `<div class="overlay-backdrop dialog-backdrop" data-action="dismiss-overlay"><section class="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><div class="dialog-icon ${reset?'danger-icon':''}">${icon(reset?'trash':'card')}</div><h2 id="dialog-title" tabindex="-1">${title}</h2><p>${description}</p>${meta}${errorBanner('modal')}<div class="dialog-actions"><button class="${reset?'danger':'primary'} full" data-action="${reset?'confirm-reset':'confirm-session'}">${ui.busy?'Please wait…':reset?'Reset progress':ui.startMode==='review'?'Start review':'Start learning'}</button><button class="secondary full" data-action="close-overlay">${reset?'Cancel':'Keep current session'}</button></div></section></div>`;
  }
  return '';
}
function render({modalFocus=false,wordFocus=false}={}){
  const app=$('#app'),scroll=app.scrollTop,cardScroll=$('#learning-content')?.scrollTop||0;
  const pages={intro:introHTML,home:homeHTML,learn:cardHTML,browse:cardHTML,summary:summaryHTML,settings:settingsHTML,credits:creditsHTML,storageerror:()=>errorScreenHTML('storage'),contenterror:()=>errorScreenHTML('content')};
  app.innerHTML=(pages[ui.screen]||homeHTML)();
  requestAnimationFrame(fitCardPhoto);
  const learningBody=$('.learn .screen-body');
  if(learningBody){
    const content=document.createElement('div');content.className='learning-content';content.id='learning-content';
    for(const child of Array.from(learningBody.children))if(!child.classList.contains('lesson-actions'))content.append(child);
    learningBody.prepend(content);if(lastScreen===ui.screen&&!ui.entering)content.scrollTop=cardScroll;
  }
  app.scrollTop=lastScreen===ui.screen?scroll:0;lastScreen=ui.screen;
  $('#overlay-root').innerHTML=overlayHTML();app.inert=!!ui.modal;
  if(ui.busy){document.querySelectorAll('#app button,#overlay-root button').forEach(b=>b.disabled=true);}
  updatePhotoTransform();
  if(modalFocus)requestAnimationFrame(()=>$('#dialog-title')?.focus({preventScroll:true}));
  else if(wordFocus)requestAnimationFrame(()=>$('#current-word')?.focus({preventScroll:true}));
}

function stopAudio(){if(audioPlayer){audioPlayer.pause();audioPlayer.onended=null;audioPlayer.onerror=null;audioPlayer=null;}ui.playing=null;refreshAudio();}
function refreshAudio(){
  document.querySelectorAll('[data-action="audio"]').forEach(button=>{
    const s=currentSign();if(!s)return;
    const playing=ui.playing===s.id,failed=ui.audioFailure===s.id;
    const label=failed?'Retry audio':playing?'Stop audio':'Play pronunciation';
    button.setAttribute('aria-label',label);button.title=label;
    button.classList.toggle('playing',playing);button.classList.toggle('failed',failed);
    button.innerHTML=icon(playing?'stop':failed?'undo':'sound')+(button.classList.contains('meaning-audio')?label:'');
  });
}
async function playAudio(){
  const s=currentSign();if(!s)return;
  if(ui.playing===s.id){stopAudio();return;}
  stopAudio();ui.audioFailure=null;
  if(ui.audioError){ui.audioFailure=s.id;render();return;}
  const player=new Audio(AUDIO[s.id]);audioPlayer=player;
  player.onended=()=>{if(audioPlayer===player){audioPlayer=null;ui.playing=null;refreshAudio();}};
  player.onerror=()=>{if(audioPlayer===player){stopAudio();ui.audioFailure=s.id;render();}};
  try{await player.play();if(audioPlayer===player){ui.playing=s.id;refreshAudio();}}
  catch{if(audioPlayer===player){stopAudio();ui.audioFailure=s.id;render();}}
}
function openModal(name){
  stopAudio();ui.error=null;ui.retry=null;ui.focusReturn=document.activeElement?.dataset?.action||null;
  ui.modal=name;render({modalFocus:true});
}
function closeModal(){
  if(ui.busy)return;
  stopAudio();const prior=ui.modal;if(prior==='meaning')ui.pendingChoice=null;ui.error=null;ui.retry=null;
  ui.modal=prior==='photo'?ui.photoParent:null;
  if(prior==='photo'){ui.zoom=1;ui.panX=ui.panY=0;photoPointers.clear();photoGesture=null;}
  render({modalFocus:!!ui.modal});
  const focusAction=prior==='meaning'?'meaning':prior==='categories'?'categories':ui.focusReturn||'meaning';
  if(!ui.modal)requestAnimationFrame(()=>$(`[data-action="${focusAction}"]`,$('#app'))?.focus({preventScroll:true}));
}
function goHome(){
  stopAudio();const next=copy(state);next.lastRoot='home';next.undo=null;
  if(next.session?.status==='completed')next.session.status='finalized';
  persist(next,()=>{ui.screen='home';ui.modal=null;ui.browse=null;render();},'generic',goHome);
}
function finishIntro(){
  if(ui.introOrigin==='settings'){ui.screen='settings';render();return;}
  const next=copy(state);next.onboardingSeen=true;next.lastRoot='home';
  persist(next,()=>{if(candidates().length)beginSession('learn');else{ui.screen='home';render();}},'generic',finishIntro);
}
function beginSession(mode,category=state.category){
  const queue=candidates(mode,category);if(!queue.length){ui.modal=null;render();announce('No signs are available for this session.');return;}
  const next=copy(state);next.onboardingSeen=true;next.lastRoot='session';next.undo=null;
  next.session={id:globalThis.crypto?.randomUUID?.()||String(Date.now()),mode,category,queue,index:0,choices:[],status:'active',startedAtUtc:new Date().toISOString(),endedAtUtc:null};
  persist(next,()=>{stopAudio();ui.modal=null;ui.screen='learn';ui.entering=true;render({wordFocus:true});ui.entering=false;},ui.modal?'modal':'generic',()=>beginSession(mode,category));
}
function requestSession(mode){
  if(!candidates(mode).length)return;
  if(active()){ui.startMode=mode;openModal('replace');}else beginSession(mode);
}
function resumeSession(){if(!active())return;const next=copy(state);next.lastRoot='session';persist(next,()=>{ui.screen='learn';render({wordFocus:true});},'generic',resumeSession);}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function classify(direction){
  if(ui.busy||ui.modal||ui.screen!=='learn'||!active())return;
  stopAudio();ui.error=null;ui.busy=true;render();
  const next=copy(state),s=next.session,id=s.queue[s.index],old=next.progress[id]||null;
  next.undo={sessionId:s.id,id,oldProgress:old,index:s.index,choiceCount:s.choices.length};
  next.progress[id]={status:direction,nextReviewDate:addDays(today(),direction==='practice'?1:7),lastActionAtUtc:new Date().toISOString(),classificationCount:(old?.classificationCount||0)+1};
  s.choices.push({id,direction,actedAtUtc:new Date().toISOString(),actionLocalDate:today()});s.index++;
  if(s.index===s.queue.length){s.status='completed';s.endedAtUtc=new Date().toISOString();next.lastRoot='summary';}else next.lastRoot='session';
  await wait(20);
  try{
    commit(next);
    const card=$('#swipe-card');
    if(card && !matchMedia('(prefers-reduced-motion: reduce)').matches){card.style.transform=`translateX(${direction==='practice'?-420:420}px) rotate(${direction==='practice'?-12:12}deg)`;card.style.opacity='0';await wait(180);}
    ui.busy=false;ui.entering=true;ui.screen=s.status==='completed'?'summary':'learn';ui.retry=null;render({wordFocus:ui.screen==='learn'});ui.entering=false;
  }catch{ui.busy=false;ui.error={kind:'choice'};ui.retry=()=>classify(direction);render();}
}
async function undo(){
  if(ui.busy||!state.undo||ui.modal)return;stopAudio();ui.error=null;ui.busy=true;render();
  const next=copy(state),u=next.undo;
  if(u.oldProgress)next.progress[u.id]=u.oldProgress;else delete next.progress[u.id];
  next.session.index=u.index;next.session.choices=next.session.choices.slice(0,u.choiceCount);next.session.status='active';next.session.endedAtUtc=null;next.undo=null;next.lastRoot='session';
  await wait(40);
  try{commit(next);ui.busy=false;ui.screen='learn';ui.entering=true;render({wordFocus:true});ui.entering=false;announce('Last choice undone.');}
  catch{ui.busy=false;ui.error={kind:'undo'};ui.retry=undo;render();}
}
function browseSigns(){
  stopAudio();const category=ui.screen==='summary'?state.session.category:state.category;
  const next=copy(state);next.lastRoot='home';if(next.session?.status==='completed'){next.session.status='finalized';next.undo=null;}
  persist(next,()=>{ui.screen='browse';ui.browse={category,queue:scope(category).map(s=>s.id),index:0};render({wordFocus:true});},'generic',browseSigns);
}
async function resetProgress(){
  ui.busy=true;ui.error=null;render();await wait(80);
  const next=ui.resetOrigin==='storageerror'?{...defaults(),onboardingSeen:true}:{...copy(state),progress:{},session:null,undo:null,lastRoot:'home'};
  try{commit(next);ui.busy=false;ui.modal=null;ui.screen='home';stopAudio();render();announce('Progress reset.');}
  catch{ui.busy=false;ui.error={kind:'modal',message:'Progress couldn’t be reset. Try again.'};ui.retry=resetProgress;render();}
}
function validateState(value){
  if(!value||value.version!==1||typeof value.progress!=='object'||value.progress===null||!categories.some(c=>c[0]===value.category))throw new Error('Invalid saved state');
  for(const p of Object.values(value.progress))if(!p||!['practice','known'].includes(p.status)||!/^\d{4}-\d{2}-\d{2}$/.test(p.nextReviewDate))throw new Error('Invalid progress');
  const s=value.session;
  if(s&&(!Array.isArray(s.queue)||!s.queue.length||s.queue.some(id=>!signById(id))||new Set(s.queue).size!==s.queue.length||!Array.isArray(s.choices)||!['active','completed','finalized'].includes(s.status)||s.index!==s.choices.length||s.index>s.queue.length))throw new Error('Invalid session');
  return value;
}
function boot(){
  ui.modal=null;ui.error=null;ui.retry=null;stopAudio();
  try{
    const raw=localStorage.getItem(STORE_KEY);
    state=raw?validateState(JSON.parse(raw)):defaults();
    if(!raw)commit(state);
    ui.screen=!state.onboardingSeen?'intro':state.lastRoot==='session'&&active()?'learn':state.lastRoot==='summary'&&state.session?.status==='completed'?'summary':'home';
    ui.introOrigin='first';ui.introStep=0;
  }catch{state=defaults();ui.screen='storageerror';}
  render();
}
function back(){if(ui.busy)return;if(ui.modal){closeModal();return;}if(ui.screen==='credits'){ui.screen='settings';render();}else if(ui.screen==='intro'){if(ui.introStep>0){ui.introStep--;render();}else if(ui.introOrigin==='settings'){ui.screen='settings';render();}}else if(!['home','storageerror','contenterror'].includes(ui.screen))goHome();}

document.addEventListener('click',event=>{
  const button=event.target.closest('[data-action]');if(!button||button.disabled||ui.busy)return;
  const action=button.dataset.action;
  if(action==='dismiss-overlay' && event.target!==button)return;
  if(ui.error && !['retry','cancel-error','close-overlay','dismiss-overlay'].includes(action))return;
  clearToast();
  switch(action){
    case 'intro-next':ui.introStep<2?(ui.introStep++,render()):finishIntro();break;
    case 'intro-skip':finishIntro();break;
    case 'intro-back':back();break;
    case 'home':goHome();break;
    case 'back':back();break;
    case 'settings':stopAudio();ui.screen='settings';render();break;
    case 'help':ui.introOrigin='settings';ui.introStep=0;ui.screen='intro';render();break;
    case 'credits':ui.screen='credits';render();break;
    case 'credit-toggle':ui.creditOpen=ui.creditOpen===button.dataset.id?null:button.dataset.id;render();break;
    case 'categories':openModal('categories');break;
    case 'choose-category':{
      const next=copy(state);next.category=button.dataset.id;
      persist(next,()=>{ui.modal=null;render();},'modal');break;
    }
    case 'start':requestSession('learn');break;
    case 'review':requestSession('review');break;
    case 'resume':resumeSession();break;
    case 'confirm-session':beginSession(ui.startMode);break;
    case 'next-session':beginSession(state.session.mode,state.session.category);break;
    case 'classify-left':chooseDirection('practice');break;
    case 'classify-right':chooseDirection('known');break;
    case 'undo':undo();break;
    case 'meaning':ui.pendingChoice=null;openModal('meaning');break;
    case 'answer-next':ui.pendingChoice=null;ui.modal=null;classify('practice');break;
    case 'photo':ui.photoParent=ui.modal==='meaning'?'meaning':null;ui.zoom=1;ui.panX=ui.panY=0;openModal('photo');break;
    case 'close-overlay':case 'dismiss-overlay':closeModal();break;
    case 'audio':playAudio();break;
    case 'browse':browseSigns();break;
    case 'browse-prev':stopAudio();ui.browse.index=Math.max(0,ui.browse.index-1);render({wordFocus:true});break;
    case 'browse-next':stopAudio();ui.browse.index=Math.min(ui.browse.queue.length-1,ui.browse.index+1);render({wordFocus:true});break;
    case 'browse-first':stopAudio();ui.browse.index=0;render({wordFocus:true});break;
    case 'zoom-in':setZoom(ui.zoom+.5);break;
    case 'zoom-out':setZoom(ui.zoom-.5);break;
    case 'zoom-reset':ui.panX=ui.panY=0;setZoom(1);break;
    case 'reset':ui.resetOrigin=ui.screen;openModal('reset');break;
    case 'confirm-reset':resetProgress();break;
    case 'retry':{const retry=ui.retry;ui.error=null;ui.retry=null;retry?.();break;}
    case 'cancel-error':ui.error=null;ui.retry=null;render();break;
    case 'retry-boot':boot();break;
    case 'preview-home':goHome();break;
    case 'preview-intro':ui.modal=null;stopAudio();ui.introOrigin='preview';ui.introStep=0;ui.screen='intro';render();break;
    case 'preview-next-day':ui.dayOffset++;ui.modal=null;render();announce('Preview date moved forward one day.');break;
    case 'preview-week':ui.dayOffset+=7;ui.modal=null;render();announce('Preview date moved forward seven days.');break;
    case 'preview-today':ui.dayOffset=0;render();break;
    case 'preview-save-error':ui.failOnce=true;render();announce('The next save will fail once.');break;
    case 'preview-photo-error':ui.photoError=!ui.photoError;render();break;
    case 'preview-audio-error':ui.audioError=!ui.audioError;ui.audioFailure=null;stopAudio();render();break;
    case 'preview-storage-error':ui.modal=null;ui.screen='storageerror';render();break;
    case 'preview-content-error':ui.modal=null;ui.screen='contenterror';render();break;
    case 'preview-review':{
      const next=copy(state);for(const s of CONTENT.slice(0,3))next.progress[s.id]={status:'practice',nextReviewDate:today(),classificationCount:1,lastActionAtUtc:new Date().toISOString()};next.lastRoot='home';next.undo=null;next.session=null;
      persist(next,()=>{ui.modal=null;ui.screen='home';render();announce('Three sample signs are ready to review.');});break;
    }
  }
});

document.addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.preventDefault();back();return;}
  if(ui.modal && event.key==='Tab'){
    const buttons=Array.from(document.querySelectorAll('#overlay-root button:not(:disabled),#overlay-root a[href]'));
    const first=buttons[0],last=buttons.at(-1);
    if(event.shiftKey && (document.activeElement===first||document.activeElement===$('#dialog-title'))){event.preventDefault();last?.focus();}
    else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first?.focus();}
  }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopAudio();resetDrag();}else if(ui.screen==='home')render();});
document.addEventListener('error',event=>{
  const image=event.target;if(image instanceof HTMLImageElement && image.dataset.photo){badPhotos.add(image.dataset.photo);render();}
},true);

let drag=null,buttonTouch=null,preventTouchClickUntil=0;
// Handle touch taps directly; compatibility mouse clicks can be missing after a captured swipe.
document.addEventListener('pointerdown',event=>{
  const button=event.target.closest('button[data-action]');
  if(event.pointerType!=='touch'||!button||button.disabled||ui.busy)return;
  buttonTouch={button,pointer:event.pointerId,x:event.clientX,y:event.clientY,started:performance.now()};
});
document.addEventListener('pointerup',event=>{
  if(!buttonTouch||buttonTouch.pointer!==event.pointerId)return;
  const tap=buttonTouch;buttonTouch=null;
  if(Math.hypot(event.clientX-tap.x,event.clientY-tap.y)>12||performance.now()-tap.started>1000||!tap.button.isConnected||tap.button.disabled)return;
  preventTouchClickUntil=performance.now()+800;
  tap.button.focus({preventScroll:true});tap.button.click();
});
document.addEventListener('pointercancel',()=>{buttonTouch=null;});
document.addEventListener('click',event=>{
  const compatibilityTouch=event.pointerType==='touch'||event.sourceCapabilities?.firesTouchEvents||(!event.pointerType&&!event.sourceCapabilities);
  if(event.isTrusted&&event.detail>0&&compatibilityTouch&&performance.now()<preventTouchClickUntil){event.preventDefault();event.stopImmediatePropagation();}
},true);
function resetDrag(){if(drag?.element?.isConnected){drag.element.style.transform='';drag.element.classList.remove('is-dragging');const stamp=$('#swipe-stamp');if(stamp)stamp.style.opacity='0';}drag=null;}
document.addEventListener('pointerdown',event=>{
  const element=event.target.closest('#swipe-card');
  if(!element||ui.screen!=='learn'||ui.modal||ui.busy||ui.error||event.target.closest('button')||!event.isPrimary||event.button!==0)return;
  drag={element,scale:element.getBoundingClientRect().width/element.offsetWidth,pointer:event.pointerId,startX:event.clientX,startY:event.clientY,startT:performance.now(),x:0,engaged:false,samples:[{x:event.clientX,t:performance.now()}]};
});
document.addEventListener('pointermove',event=>{
  if(!drag||drag.pointer!==event.pointerId)return;
  const dx=(event.clientX-drag.startX)/drag.scale,dy=(event.clientY-drag.startY)/drag.scale;
  if(!drag.engaged){if(Math.abs(dy)>15&&Math.abs(dy)>Math.abs(dx)){resetDrag();return;}if(Math.abs(dx)>=12&&Math.abs(dx)>=Math.abs(dy)*1.5){drag.engaged=true;drag.element.setPointerCapture(event.pointerId);drag.element.classList.add('is-dragging');}else return;}
  drag.x=dx;drag.samples.push({x:event.clientX,t:performance.now()});drag.samples=drag.samples.filter(s=>performance.now()-s.t<100);
  drag.element.style.transform=`translateX(${dx}px) rotate(${dx/30}deg)`;
  const stamp=$('#swipe-stamp');if(stamp){stamp.textContent=dx<0?'NOT YET':'I KNOW THIS';stamp.style.color=dx<0?'var(--orange)':'var(--green)';stamp.style.background=dx<0?'var(--orange-bg)':'var(--green-bg)';stamp.style.opacity=String(Math.min(1,Math.abs(dx)/95));}
});
document.addEventListener('pointerup',event=>{
  if(!drag||drag.pointer!==event.pointerId)return;
  const d=drag,dx=(event.clientX-d.startX)/d.scale,sample=d.samples[0];
  const speed=sample?(event.clientX-sample.x)/d.scale/Math.max(1,performance.now()-sample.t)*1000:0;
  const commitSwipe=d.engaged&&(Math.abs(dx)>=d.element.offsetWidth*.3||(Math.abs(dx)>=48&&Math.abs(speed)>=800&&Math.sign(speed)===Math.sign(dx)));
  resetDrag();if(commitSwipe){if(event.pointerType==='touch')preventTouchClickUntil=performance.now()+800;chooseDirection(dx<0?'practice':'known');}
});
document.addEventListener('pointercancel',resetDrag);

const photoPointers=new Map();let photoGesture=null;
function clamp(value,min,max){return Math.max(min,Math.min(max,value));}
function updatePhotoTransform(){
  const surface=$('#photo-surface');if(!surface)return;
  const maxX=surface.offsetWidth*(ui.zoom-1)/2,maxY=surface.offsetHeight*(ui.zoom-1)/2;
  ui.panX=clamp(ui.panX,-maxX,maxX);ui.panY=clamp(ui.panY,-maxY,maxY);
  surface.style.transform=`translate(${ui.panX}px,${ui.panY}px) scale(${ui.zoom})`;
  const label=$('[data-action="zoom-reset"]');if(label)label.textContent=`${ui.zoom.toFixed(1)}×`;
  const less=$('[data-action="zoom-out"]'),more=$('[data-action="zoom-in"]');if(less)less.disabled=ui.zoom<=1;if(more)more.disabled=ui.zoom>=4;
}
function setZoom(zoom){ui.zoom=clamp(zoom,1,4);updatePhotoTransform();}
function establishPhotoGesture(){const points=[...photoPointers.values()];photoGesture={zoom:ui.zoom,panX:ui.panX,panY:ui.panY,x:points[0]?.x,y:points[0]?.y,span:points.length>1?Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y):0};}
document.addEventListener('pointerdown',event=>{if(ui.modal!=='photo'||!event.target.closest('#photo-viewport'))return;photoPointers.set(event.pointerId,{x:event.clientX,y:event.clientY});event.target.closest('#photo-viewport').setPointerCapture(event.pointerId);establishPhotoGesture();});
document.addEventListener('pointermove',event=>{
  if(ui.modal!=='photo'||!photoPointers.has(event.pointerId)||!photoGesture)return;
  photoPointers.set(event.pointerId,{x:event.clientX,y:event.clientY});const points=[...photoPointers.values()];
  if(points.length>1&&photoGesture.span){setZoom(photoGesture.zoom*Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y)/photoGesture.span);}
  else if(ui.zoom>1){ui.panX=photoGesture.panX+points[0].x-photoGesture.x;ui.panY=photoGesture.panY+points[0].y-photoGesture.y;updatePhotoTransform();}
});
for(const eventName of ['pointerup','pointercancel'])document.addEventListener(eventName,event=>{if(photoPointers.delete(event.pointerId))establishPhotoGesture();});
document.addEventListener('wheel',event=>{if(ui.modal==='photo'&&event.target.closest('#photo-viewport')){event.preventDefault();setZoom(ui.zoom+(event.deltaY<0?.25:-.25));}},{passive:false});

function fitDevice(){
  const scale=Math.min(1,(innerHeight-32)/880,(innerWidth-32)/414);
  document.documentElement.style.setProperty('--device-scale',Math.max(.3,scale));
  fitCardPhoto();
}
function fitCardPhoto(){
  const img=$('.sign-card .photo-box img');
  if(!img)return;
  const sign=currentSign();if(!sign)return;
  if(!img.complete){img.addEventListener('load',fitCardPhoto,{once:true});return;}
  const box=img.parentElement,w=box.clientWidth,h=box.clientHeight;
  const ratio=Math.max(w/img.naturalWidth,h/img.naturalHeight),renderedWidth=img.naturalWidth*ratio;
  const center=sign.region[0]+sign.region[2]/2;
  const position=renderedWidth>w?clamp((center*renderedWidth-w/2)/(renderedWidth-w),0,1):.5;
  img.style.objectPosition=`${position*100}% 20%`;
}
function chooseDirection(direction){
  if(ui.busy||ui.modal||ui.screen!=='learn'||!active())return;
  clearToast();
  if(direction==='practice'){ui.pendingChoice='practice';openModal('meaning');}
  else classify(direction);
}
const wordDetails={
subway:{roman:'ji-ha-cheol',parts:[['지하','underground'],['철','rail']],tip:'Look for the line number and color on station signs to find your way.'},
cafe:{roman:'ka-pe',parts:[['카페','cafe']],tip:'Look for 카페 when you want a coffee break. You may also see 커피 on the menu.'},
restaurant:{roman:'sik-dang',parts:[['식','food'],['당','place']],tip:'식당 tells you a meal is waiting inside. Check the menu near the entrance.'},
shop:{roman:'pyeon-ui-jeom',parts:[['편의','convenience'],['점','shop']],tip:'A useful stop for snacks, drinks, and everyday essentials during your trip.'},
hotel:{roman:'ho-tel',parts:[['호텔','hotel']],tip:'A familiar word written in Hangul. Watch for it when looking for your accommodation.'},
pharmacy:{roman:'yak-guk',parts:[['약','medicine'],['국','establishment']],tip:'Look for 약국 when you need a pharmacy. Opening hours can vary.'},
entrance:{roman:'ip-gu',parts:[['입','enter'],['구','opening']],tip:'입구 marks the way in. Its useful partner is 출구, the way out.'},
exit:{roman:'chul-gu',parts:[['출','out'],['구','opening']],tip:'Subway exits are numbered. Match the exit number with your destination.'},
coffee:{roman:'keo-pi',parts:[['커피','coffee']],tip:'This is a loanword. Try saying it aloud, then compare it with the pronunciation.'},
noodles:{roman:'guk-su',parts:[['국수','noodles']],tip:'국수 means noodles. The words before it often tell you the style of the dish.'}
};

window.KoreanSignsPreview={getState:()=>copy(state),getUI:()=>({...ui,retry:undefined}),today,content:CONTENT.map(s=>({id:s.id,text:s.text,category:s.category})),storageKey:STORE_KEY};
fitDevice();window.addEventListener('resize',fitDevice);
boot();
