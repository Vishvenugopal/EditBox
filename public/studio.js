import {loadPreview} from './preview.js';
import {adjustments,ranges,ratios} from './adjustments.js';
import {detents,prepareTicks,stopTicks} from './detents.js';
import {directLink} from './direct.js';
import {tones,gradeKeys,gradePoint,gradeLookup,gradingPanel} from './grading.js';
import {controls,groups as originalGroups,presets} from './controls.js';
const app=document.querySelector('#app');
const paths={aperture:'M12 2 20.66 7v10L12 22l-8.66-5V7Zm-8 6 9 0m6-2-5 8m6 3-5-8m-3 12-4-8m-5 3 9 0m-3-3 4-7',book:'M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1Zm9 1v14',monitor:'M2 4h20v13H2zM8 21h8m-4-4v4',pad:'M2 6h20v12H2zM6 9v6m4-5h1m-1 4h1m3-4h5',layers:'m3 8 9-5 9 5-9 5Zm0 4 9 5 9-5m-18 4 9 5 9-5',close:'m6 6 12 12m0-12L6 18',sun:'M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2m12-12 2-2M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0',link:'m9 15 6-6m-5-2 3-3a5 5 0 0 1 7 7l-3 3m-3 3-3 3a5 5 0 0 1-7-7l3-3',reset:'M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5',frame:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',image:'M3 4h18v16H3zM4 17l5-6 4 4 3-3 5 6',back:'m14 5-7 7 7 7',check:'m4 12 5 5L20 6',undo:'M8 4 3 9l5 5M3 9h11a6 6 0 0 1 0 12',redo:'m16 4 5 5-5 5m5-5H10a6 6 0 0 0 0 12'};
function icon(n,size=20){return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[n]+'"/></svg>'}
const $=s=>app.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>String(n).padStart(2,'0');
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent);
let catalog=[],page='',gen=0,timer,room=null,after=0,connected=false,isCombined=false,isKeyboard=false,modal='',idx=0,panel=0,item=0,original=false,history=[],future=[],edits={},source=null,raf=0,photoVersion=0,queue=[],packet=null,busy=false,pulse,seq=0,modalReturn=null,toastTimer=0,lockAbort=null;
let wheelSwipeMode=localStorage.getItem('panelNavMode')==='swipe';
let alwaysShowIndicators=localStorage.getItem('alwaysShowIndicators')==='on';
const keyboardKeyLabels={'▲':'Q','▼':'E','‹':'A','›':'D','●':'C','■':'V','A':'I','B':'K','C':'Space','D':'J','E':'L','W':'W','S':'S'};
const keyboardBindings={'BACKQUOTE':['stars',0],'`':['stars',0],'~':['stars',0],'0':['stars',0],'1':['stars',1],'2':['stars',2],'3':['stars',3],'4':['stars',4],'5':['stars',5],'Q':['context',-1],'W':['wheel',-1],'E':['context',1],'A':['navigate',-1],'S':['wheel',1],'D':['navigate',1],'C':['copy',1],'V':['paste',1],'I':['photo',-1],'J':['undo',1],'K':['photo',1],'L':['redo',1],' ':['before',1],'SPACE':['before',1]};
function hasController(){return isCombined||isKeyboard||connected||direct}
function controlsActive(){return alwaysShowIndicators||hasController()}

function topbar(label=''){return '<header><a class="brand" href="#home"><b>EditBox</b></a>'+(label?'<i></i><span class="crumb">'+label+'</span>':'')+'<button class="secondary guide" data-guide>'+icon('book',15)+'<span>Control guide</span></button></header>'}
function starCap(id){
 return '<kbd class="cap starCap" aria-label="'+id+' stars"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2l2.9 6.1 6.7.9-4.9 4.7 1.2 6.6L12 17.3 6.1 20.5l1.2-6.6-4.9-4.7 6.7-.9z"/></svg><span>'+id+'</span></kbd>';
}
function cap(id){
 if(/^[0-5]$/.test(id))return starCap(id);
 const color=controls.find(c=>c[0]===id)?.[4]||'gray';
 const label=isKeyboard?(keyboardKeyLabels[id]||id):id;
 return '<kbd class="cap '+color+(label.length>1?' wideCap':'')+'">'+esc(label)+'</kbd>';
}
function hardware(live=false){
 const tag=live?'button':'i';
 const keys=controls.map(([id,label,act,,color],i)=>{
  const type=i<6?'starKey':i<16?'face':'rocker';
  const element=type==='rocker'?(wheelSwipeMode?'span':tag):tag;
  const position='--row:'+(i<6?i:(i-6)%5)+';--col:'+(i>=11?1:0)+';--side:'+(i===17?1:0);
  if(type==='face'&&!act){
   return '<'+element+' class="key face face-gray unassigned" style="'+position+'" aria-label="Unassigned" title="Unassigned">'+id+'</'+element+'>';
  }
  return '<'+element+' class="key '+type+' face-'+(color||'gray')+'" style="'+position+'" data-key="'+id+'" aria-label="'+label+'" title="'+label+'">'+id+'</'+element+'>';
 }).join('');
 return '<div class="device '+(live?'live':'replica')+(wheelSwipeMode?' swipe-mode':'')+'"><div class="wheel" aria-label="Selection wheel"></div>'+keys+'<div class="pad" aria-label="Adjustment surface"></div></div>';
}

function monitor(){return '<div class="monitor"><div class="mscreen"><div class="mphoto"></div><div class="mtools">'+Array(7).fill('<i></i>').join('')+'</div><div class="mfilm">'+catalog.slice(0,7).map(p=>'<img src="'+p.thumb+'" alt="">').join('')+'</div></div><div class="stand"></div></div>'}
function ipadCombined(){
 return '<div class="ipad"><div class="ipadScreen"><div class="ipadBar"><span>EditBox</span><i></i><i></i></div><div class="ipadPanes"><div class="ipadPhoto"></div><div class="ipadEdit">'+Array(6).fill('<i></i>').join('')+'</div><div class="ipadPresets">'+Array(5).fill('<i></i>').join('')+'</div><div class="ipadFilm">'+catalog.slice(0,5).map(p=>'<img src="'+p.thumb+'" alt="">').join('')+'</div></div><div class="ipadDock">'+hardware()+'</div></div></div>';
}
function laptopKeyboard(){
 const stars=['`','1','2','3','4','5'].map(k=>'<span class="lkKey lkStar">'+k+'</span>').join('');
 const left=[['Q','W','E'],['A','S','D'],['C','V']].map(r=>'<div class="lkRow">'+r.map(k=>'<span class="lkKey">'+k+'</span>').join('')+'</div>').join('');
 const right='<div class="lkRow"><span class="lkKey lkBlue">I</span><span class="lkKey lkGreen">K</span><span class="lkKey lkRed">L</span></div><div class="lkRow"><span class="lkKey lkOrange">J</span><span class="lkKey lkYellow lkSpace">Space</span></div>';
 return '<div class="laptopDeck"><div class="lkStars">'+stars+'</div><div class="lkMain"><div class="lkCluster">'+left+'</div><div class="lkCluster lkRight">'+right+'</div></div><div class="lkTrackpad"></div></div>';
}
function home(){const cards=[['editor','Photo editor','Edit your photos on a laptop or desktop.','Open editor',monitor(),'monitor'],['controller','Touch controller','Pair a tablet or phone with your editor.','Pair controller',hardware(),'link'],['combined','Combined','Edit on an iPad in portrait with the controller below your photo.','Open combined',ipadCombined(),'link'],['keyboard','Laptop Keyboard Controller (experimental)','Use your laptop keyboard and trackpad as a virtual controller.','Open keyboard mode',laptopKeyboard(),'pad']];
 app.innerHTML=topbar()+'<div class="home"><div class="modes">'+cards.map(([route,title,desc,cta,art,ic],i)=>'<section class="mode"><div class="art art'+i+'" aria-hidden="true">'+art+'</div><div class="modeBody"><div class="modetitle"><h2>'+title+'</h2>'+((touch?(Math.min(screen.width,screen.height)>=700?2:1):0)===i?'<span class="rec">Suggested for your device</span>':'')+'</div><p>'+desc+'</p><a class="button '+((touch?(Math.min(screen.width,screen.height)>=700?2:1):0)===i?'primary':'secondary')+'" href="#'+route+'">'+icon(ic,16)+cta+'</a></div></section>').join('')+'</div></div>';
 bindHeader()}
function bindHeader(){if($('[data-guide]'))$('[data-guide]').onclick=guide}
function dialog(title,body){if(document.pointerLockElement)document.exitPointerLock?.();modalReturn=document.activeElement;modal=title;const d=document.createElement('dialog');d.innerHTML='<div class="dialoghead"><h2>'+title+'</h2><button class="icon" aria-label="Close">'+icon('close')+'</button></div>'+body;app.append(d);d.querySelector('button').onclick=()=>d.close();d.onclose=()=>{modal='';d.remove();if(!isKeyboard)modalReturn?.focus();else modalReturn?.blur?.()};d.showModal();return d}
function guideBody(){
 const row=(id,label)=>'<div>'+cap(id)+'<span>'+label+'</span></div>';
 if(isKeyboard){
  return '<div class="guideSections">'+
   '<section class="guideSection"><h3>Navigation</h3><div class="keymap">'+row('‹','Left tab')+row('›','Right tab')+'<div>'+cap('W')+cap('S')+'<span>Browse up / down</span></div>'+row('A','Previous photo')+row('B','Next photo')+'</div></section>'+
   '<section class="guideSection"><h3>Context &amp; Presets</h3><div class="keymap">'+row('▲','Category up / Apply preset')+row('▼','Category down / Page down')+'</div></section>'+
   '<section class="guideSection"><h3>Editing &amp; History</h3><div class="keymap">'+row('●','Copy settings')+row('■','Paste settings')+row('C','Compare original')+row('D','Undo')+row('E','Redo')+'</div></section>'+
   '<section class="guideSection"><h3>Ratings</h3><div class="starRow"><span class="starEntry">'+starCap('`')+starCap('0')+'<small>Clear</small></span>'+Array.from({length:5},(_,i)=>'<span class="starEntry">'+cap(String(i+1))+'<small>'+(i+1)+'★</small></span>').join('')+'</div></section>'+
   '</div><p class="guideTip">Click anywhere in the workspace to lock your trackpad (press Esc to unlock). Slide across the trackpad to adjust the selected control, or double-click to reset. Normal mouse clicks are disabled in this mode.</p>'+
   '<div class="guideFooter"><a class="credits" href="/photos/credits.html" target="_blank" rel="noopener">Photo credits</a></div>';
 }
 const navRows=wheelSwipeMode
  ?'<div><span class="wheelIcon guideWheel" aria-hidden="true">‹<i></i>›</span><span>Left / Right tab (wheel swipe)</span></div>'
  :row('‹','Left tab')+row('›','Right tab');
 const tip=wheelSwipeMode
  ?'Swipe the wheel sideways (or ← →) to switch tabs; roll to browse. Hold the pad to preview, drag to adjust, or double-click a control to reset.'
  :'Use ‹ › below the wheel (or ← →) to switch tabs; roll to browse. Hold the pad to preview, drag to adjust, or double-click a control to reset.';
 return '<div class="guideSections">'+
  '<section class="guideSection"><h3>Navigation</h3><div class="keymap">'+navRows+row('A','Previous photo')+row('B','Next photo')+'</div></section>'+
  '<section class="guideSection"><h3>Context &amp; Presets</h3><div class="keymap">'+row('▲','Category up / Apply preset')+row('▼','Category down / Page down')+'</div></section>'+
  '<section class="guideSection"><h3>Editing &amp; History</h3><div class="keymap">'+row('●','Copy settings')+row('■','Paste settings')+row('C','Compare original')+row('D','Undo')+row('E','Redo')+'</div></section>'+
  '<section class="guideSection"><h3>Ratings</h3><div class="starRow">'+Array.from({length:6},(_,i)=>'<span class="starEntry">'+cap(String(i))+'<small>'+(i?i+'★':'Clear')+'</small></span>').join('')+'</div></section>'+
  '</div><p class="guideTip">'+tip+'</p>'+
  '<div class="guideToggles">'+
  '<label class="guideToggle"><input type="checkbox" id="swipeModeToggle"'+(wheelSwipeMode?' checked':'')+'><span>Use wheel swipe instead of ‹ › tab buttons</span></label>'+
  '<label class="guideToggle"><input type="checkbox" id="alwaysShowToggle"'+(alwaysShowIndicators?' checked':'')+'><span>Always show bottom button indicators even when unpaired</span></label>'+
  '</div><div class="guideFooter"><a class="credits" href="/photos/credits.html" target="_blank" rel="noopener">Photo credits</a></div>';
}
function applyPanelNavMode(){
 localStorage.setItem('panelNavMode',wheelSwipeMode?'swipe':'buttons');
 if(page==='controller'&&$('.console')){$('.console').innerHTML=hardware(true);bindDevice()}
 if(page==='controller'&&$('.pairArt'))$('.pairArt').innerHTML=hardware();
 if(page==='home'){
  const arts=app.querySelectorAll('.art');
  if(arts[1])arts[1].innerHTML=hardware();
  if(arts[2])arts[2].innerHTML=ipadCombined();
 }
 if(page==='editor'){
  if($('.dock')){$('.dock').innerHTML=hardware(true);bindDevice()}
  ui();
 }
}
function guide(){
 const d=dialog('Control guide','<div id="guideContent">'+guideBody()+'</div>');
 const wire=()=>{
  const toggle=d.querySelector('#swipeModeToggle');
  if(toggle)toggle.onchange=()=>{
   wheelSwipeMode=toggle.checked;
   applyPanelNavMode();
   d.querySelector('#guideContent').innerHTML=guideBody();
   wire();
   d.querySelector('#swipeModeToggle')?.focus();
  };
  const showToggle=d.querySelector('#alwaysShowToggle');
  if(showToggle)showToggle.onchange=()=>{
   alwaysShowIndicators=showToggle.checked;
   localStorage.setItem('alwaysShowIndicators',alwaysShowIndicators?'on':'off');
   ui();
  };
 };
 wire();
}

async function api(op,body={}){const r=await fetch('/pair/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(!r.ok){let m;try{m=(await r.json()).error}catch{}const e=new Error(m||'Connection unavailable. Try again.');e.status=r.status;throw e}return r.json()}
const groups=adjustments(originalGroups);
const sliders=groups.flatMap(g=>g[1]);
const gradingStart=sliders.indexOf('Shadows grading');
const ratings={};
let preset=0;
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
function action(id,label){
 const c=controls.find(c=>c[0]===id);
 const text=label||c[1];
 const keyHint=isKeyboard?(keyboardKeyLabels[id]||id):id;
 return '<button class="mapped" data-act="'+id+'" aria-label="'+text+' ('+keyHint+')" title="'+text+' · '+keyHint+'">'+cap(id)+'<span>'+text+'</span></button>';
}
function tabNavGlyph(){
 return !isKeyboard&&wheelSwipeMode
  ?'<span class="wheelIcon" aria-hidden="true">‹<i></i>›</span>'
  :'<span class="tabArrowIcons" aria-hidden="true">'+cap('‹')+cap('›')+'</span>';
}
function head(id,title){
 return '<button class="railTitle" data-focus="'+id+'"><strong>'+title+'</strong><span class="tabNavSlot">'+tabNavGlyph()+'</span></button>';
}
function trackColors(name){
 const hues={Red:0,Orange:30,Yellow:60,Green:120,Aqua:180,Blue:240,Purple:275,Magenta:315};
 const [color,kind]=name.split(' '),h=hues[color];
 if(h!==undefined){
  if(kind==='hue')return [h-30,h,h+30].map(v=>'hsl('+v+' 78% 52%)').join(',');
  if(kind==='saturation')return '#888,hsl('+h+' 85% 52%)';
  return 'hsl('+h+' 60% 16%),hsl('+h+' 70% 52%),hsl('+h+' 65% 86%)';
 }
 if(name==='Warmth')return '#526bd3,#86847c,#e9b651';
 if(name==='Tint')return '#66ac63,#858385,#c16cb6';
 if(['Saturation','Vibrance'].includes(name))return '#777,#a8996c,#75ab85,#629bb5,#a66cb4,#cf6964';
 return '#393a3b,#999b9d';
}
function sliderGroups(){
 return groups.map(([name,fields],index)=>{
  if(name==='Color grading')return gradingPanel();
  const controls=fields.map(k=>{
   const [min,max]=ranges[k]||[-100,100];
   return '<label class="adjust"><span>'+k+'<output></output></span><input type="range" style="--track:'+trackColors(k)+'" aria-label="'+k+'" data-i="'+sliders.indexOf(k)+'" min="'+min+'" max="'+max+'" value="0"></label>';
  }).join('');
  return '<details class="sliderGroup" '+'open'+'><summary class="groupTitle">'+name+'</summary>'+controls+'</details>';
 }).join('');
}

function setPairButton(text){
 const el=$('#pair');
 if(!el)return;
 el.innerHTML=icon('link',15)+'<span>'+text+'</span>';
 el.classList.toggle('is-paired',Boolean(connected||direct));
 if($('.darkroom')?.classList.contains('controlsOn')!==controlsActive())ui();else sync();
}
function resetWebsite(){
 idx=0;panel=0;item=0;original=false;history=[];future=[];edits={};preset=0;clipboard=null;
 for(const k of Object.keys(ratings))delete ratings[k];
 clearGhost();
 app.querySelectorAll('[data-photo]').forEach((b,i)=>{
  b.querySelector('.thumbStars').textContent='';
  b.setAttribute('aria-label',catalog[i]?.title||'');
 });
 app.querySelectorAll('.sliderGroup').forEach(d=>d.open=true);
 app.querySelectorAll('.railBody,.film').forEach(el=>el.scrollTop=0);
 selectPhoto(0);
 say('Reset website');
 toast('Workspace reset to start');
}
function editor({combined=false,keyboard=false}={}){
 isCombined=combined;
 isKeyboard=keyboard;
 app.innerHTML='<div class="darkroom'+(keyboard?' keyboardMode':'')+'"><div class="workspaceBar"><a class="brand" href="#home"><b>EditBox</b></a>'+(keyboard?'<i></i><span class="crumb">Laptop Keyboard Controller (experimental)</span>':'')+'<button class="secondary guide" data-guide>'+icon('book',15)+'<span>Control guide</span></button><button class="secondary" id="resetSite">'+icon('reset',15)+'<span>Reset website</span></button>'+(keyboard?'':'<button class="secondary" id="pair">'+icon('link',15)+'<span>Pair controller</span></button>')+'</div><div class="workspaceStage"><div class="panes">'+
 '<section class="imagePane" data-pane="0"><div class="imageTitle">'+head('A','Image')+'<span id="photoName"></span><span id="viewTag"></span><div class="rating"><span>Rating</span>'+Array.from({length:5},(_,i)=>'<button data-star="'+(i+1)+'" aria-label="Rate '+(i+1)+' stars">☆</button>').join('')+'</div></div><div class="photoStage"><canvas aria-label="Edited photograph"></canvas><div id="toast" class="toast" aria-live="polite"></div></div></section>'+
 '<section class="rail editingPane" data-pane="1">'+head('B','Editing')+'<div class="railBody" id="controls">'+sliderGroups()+'</div></section>'+
 '<section class="rail presetsPane" data-pane="2">'+head('C','Presets')+'<div class="railBody"><div class="presetGroup"><div class="groupTitle">Built-in presets</div><div class="looks">'+presets.map(([name,,filter],i)=>'<button data-look="'+i+'"><span class="lookThumb"><img alt="" style="filter:'+filter+'"></span><span>'+name+'</span></button>').join('')+'</div></div></div></section>'+
 '<section class="rail filmPane" data-pane="3">'+head('film','Filmstrip')+'<div class="film">'+catalog.map((p,i)=>'<button data-photo="'+i+'" aria-label="'+esc(p.title)+'"><img loading="lazy" src="'+p.thumb+'" alt=""><small>'+num(i+1)+'</small><span class="thumbStars"></span></button>').join('')+'<a class="credits filmCredits" href="/photos/credits.html" target="_blank" rel="noopener">Photo credits</a></div></section></div>'+
 '<div class="developTools"><div class="toolGroup contextGroup" id="contextKeys" aria-label="Tab actions"></div><span id="feedback" role="status"></span><i class="groupSep" aria-hidden="true"></i><div id="navHint" class="toolGroup navGroup" aria-label="Tab navigation"></div><i class="groupSep" aria-hidden="true"></i><div id="clipboardKeys" class="toolGroup clipGroup" aria-label="Clipboard actions">'+action('●','Copy settings')+action('■','Paste settings')+'</div><i class="groupSep" aria-hidden="true"></i><div class="toolGroup staticKeys" aria-label="Global actions">'+action('A')+action('B')+'<i class="itemSep" aria-hidden="true"></i>'+action('C')+'<i class="itemSep" aria-hidden="true"></i>'+action('D')+action('E')+'</div></div>'+(keyboard?'<div class="trackpadSurface" aria-label="Trackpad adjustment surface"><div class="trackpadPrompt">Click anywhere in the workspace to lock trackpad · Press Esc to unlock</div></div>':'')+'</div>'+(combined?'<div class="dock">'+hardware(true)+'</div>':'')+'</div>';
 if(combined)bindDevice();
 if(keyboard){
  bindTrackpad($('.trackpadSurface'));
  app.querySelectorAll('.workspaceStage button,.workspaceStage a,.workspaceStage input,.workspaceStage summary,[data-grade]').forEach(el=>el.tabIndex=-1);
 }
 app.querySelectorAll('[data-focus]').forEach(b=>b.onclick=()=>{if(controlsActive()&&!isKeyboard)command('panel',+b.closest('[data-pane]').dataset.pane)});
 bindHeader();if($('#pair'))$('#pair').onclick=pairDialog;$('#resetSite').onclick=()=>{resetWebsite();if(isKeyboard)$('#resetSite').blur()};
 if(!keyboard){
  $('.darkroom').addEventListener('click',e=>{
   const applyBtn=e.target.closest('[data-apply]');
   if(applyBtn){command('apply',1);return}
   const actBtn=e.target.closest('[data-act]');
   if(actBtn&&!actBtn.disabled)press(actBtn.dataset.act);
  });
  app.querySelectorAll('[data-photo]').forEach(b=>b.onclick=()=>{panel=3;selectPhoto(+b.dataset.photo)});
  app.querySelectorAll('[data-star]').forEach(b=>b.onclick=()=>{const n=+b.dataset.star;rate((ratings[idx]||0)===n?0:n)});
  app.querySelectorAll('[data-look]').forEach(b=>b.onclick=()=>{panel=2;preset=+b.dataset.look;command('apply',1)});
  app.querySelectorAll('input[type=range]').forEach(el=>{
   bindMouseReset(el,+el.dataset.i);el.onfocus=()=>{panel=1;item=+el.dataset.i;ui()};
   el.oninput=()=>change(sliders[+el.dataset.i],+el.value,false);
  });app.querySelectorAll('[data-grade]').forEach(el=>{bindMouseReset(el,gradingStart+Number(el.dataset.grade));bindGrade(el)});
 }
 selectPhoto(idx);
}
function press(id){const c=controls.find(c=>c[0]===id);if(c?.[2])command(c[2],c[3])}

let peer=null,direct=false;
const streams=new Map();
function deliverInput({packet,commands}){
 const match=/^([0-9a-f]{16})-(\d+)$/.exec(packet||'');
 if(!match||!Array.isArray(commands))return;
 let stream=streams.get(match[1]);if(!stream){stream={next:1,items:new Map()};streams.set(match[1],stream)}
 const n=Number(match[2]);if(n<stream.next)return;
 stream.items.set(n,commands);
 while(stream.items.has(stream.next)){
  const list=stream.items.get(stream.next);stream.items.delete(stream.next++);
  for(const [k,v] of list)command(k,v);
 }
}
let lastHeartbeat=0;
function makePeer(role){
 return directLink(api,room,role,deliverInput,on=>{
  direct=on;
  if(page==='editor')setPairButton(on?'Direct connection':connected?'Controller paired':'Pair controller');
 });
}

async function pairDialog(){if(modal)return;const v=gen,d=dialog('Pair a controller','<p>Open EditBox on your tablet, choose <b>Touch controller</b>, and enter this code.</p><div class="paircode">··· ···</div><p class="pairStatus" role="status">Opening session…</p>');try{if(!room){const r=await api('open');if(v!==gen){api('close',r).catch(()=>{});return}room=r;after=0;streams.clear();peer=makePeer("editor");poll(v)}d.querySelector('.paircode').textContent=room.code.slice(0,3)+' '+room.code.slice(3);d.querySelector('.pairStatus').textContent=connected?'Controller paired':'Waiting for controller…'}catch(e){d.querySelector('.paircode').hidden=true;d.querySelector('.pairStatus').textContent=e.message}}
async function poll(v){if(v!==gen||!room)return;try{const r=await api('read',{...room,after});if(v!==gen)return;connected=r.connected;setPairButton(direct?'Direct connection':connected?'Controller paired':'Pair controller');if(connected&&modal==='Pair a controller')$('dialog').close();for(const ev of r.events){if(ev.packet?.startsWith('@offer:'))peer?.answer(ev.packet.slice(7),JSON.parse(ev.commands));else if(!ev.packet?.startsWith('@'))deliverInput({packet:ev.packet,commands:JSON.parse(ev.commands)});after=ev.id}}catch(e){if(v!==gen)return;if(e.status===404||e.status===403){room=null;connected=false;setPairButton('Pair controller');return}setPairButton('Reconnecting…')}timer=setTimeout(()=>poll(v),direct?450:60)}
function values(){return edits[idx]||{}}
function value(k){return values()[k]||0}
function format(k,n){if(k==='Aspect ratio')return ratios[n];if(k==='Straighten')return n+'°';return (n>0?'+':'')+(k==='Exposure'?(n/10).toFixed(1)+' EV':n)}
function syncPresetApply(){
 const existing=$('.presetApply');
 const chosen=$('[data-look="'+preset+'"]');
 if(!controlsActive()||panel!==2||!chosen){existing?.remove();return}
 const btn=existing||document.createElement('button');
 if(!existing){
  const keyHint=isKeyboard?keyboardKeyLabels['▲']:'▲';
  btn.className='presetApply';
  btn.dataset.apply='1';
  btn.setAttribute('aria-label','Apply selected preset ('+keyHint+')');
  btn.title='Apply preset · '+keyHint;
  btn.innerHTML=cap('▲')+'<span>Apply preset</span>';
  if(isKeyboard)btn.tabIndex=-1;
 }
 if(chosen.nextElementSibling!==btn)chosen.insertAdjacentElement('afterend',btn);
}
function ui(){
 const active=controlsActive();
 app.querySelectorAll('[data-pane]').forEach(p=>p.classList.toggle('focused',active&&+p.dataset.pane===panel));
 app.querySelectorAll('.adjust,.gradeControl').forEach((l,i)=>l.classList.toggle('on',active&&panel===1&&i===item));
 app.querySelectorAll('[data-look]').forEach((b,i)=>{const on=active&&panel===2&&i===preset;b.classList.toggle('chosen',on);b.setAttribute('aria-pressed',on)});
 app.querySelectorAll('.railTitle .tabNavSlot').forEach(el=>el.innerHTML=active?tabNavGlyph():'');
 $('#navHint').innerHTML=isKeyboard
  ?action('‹','Left tab')+action('›','Right tab')+'<i class="itemSep" aria-hidden="true"></i><span class="hintItem">'+cap('W')+cap('S')+'<span>Browse</span></span>'
  :wheelSwipeMode
   ?'<span class="hintItem"><span class="wheelIcon" aria-hidden="true">‹<i></i>›</span><span>Tabs</span></span><i class="itemSep" aria-hidden="true"></i><span class="hintItem"><span class="wheelIcon" aria-hidden="true"><i></i></span><span>Browse</span></span>'
   :action('‹','Left tab')+action('›','Right tab')+'<i class="itemSep" aria-hidden="true"></i><span class="hintItem"><span class="wheelIcon" aria-hidden="true"><i></i></span><span>Browse</span></span>';
 const ctx=$('#contextKeys');
 if(panel===1){
  ctx.innerHTML=action('▲','Category up')+action('▼','Category down');
 }else if(panel===2){
  ctx.innerHTML=action('▲','Apply preset');
 }else{
  ctx.innerHTML=action('▲','Page up')+action('▼','Page down');
 }
 if(isKeyboard)app.querySelectorAll('.developTools button').forEach(b=>b.tabIndex=-1);
 sync();
}
function sync(){
 if(page!=='editor')return;
 const active=controlsActive();
 $('.darkroom')?.classList.toggle('controlsOn',active);
 app.querySelectorAll('[data-focus]').forEach(b=>b.tabIndex=active&&!isKeyboard?0:-1);
 const tools=$('.developTools');
 if(tools)tools.hidden=!active;
 const edited=[...sliders,...gradeKeys].some(k=>value(k));
 const viewTag=$('#viewTag');
 viewTag.hidden=!edited&&!original;
 viewTag.textContent=original?'Original':'Edited';
 $('#photoName').textContent=catalog[idx].title;
 const rating=ratings[idx]||0;
 syncPresetApply();
 for(const [key,disabled] of [['A',idx===0],['B',idx===catalog.length-1],['D',!history.length],['E',!future.length],['■',!clipboard]]){
  const btn=$('[data-act="'+key+'"]');
  if(btn)btn.disabled=disabled;
 }
 $('[data-act="C"]').setAttribute('aria-pressed',original);
 app.querySelectorAll('[data-star]').forEach((b,i)=>{b.textContent=i<rating?'★':'☆';b.setAttribute('aria-pressed',i<rating)});
 app.querySelectorAll('[data-grade]').forEach((el,i)=>{
  const tone=tones[i],x=value(tone+' X'),y=value(tone+' Y');
  el.style.setProperty('--x',(50+x/2)+'%');el.style.setProperty('--y',(50+y/2)+'%');
  const sat=Math.min(100,Math.round(Math.hypot(x,y))),angle=(Math.round(Math.atan2(y,x)*180/Math.PI)+360)%360;
  el.nextElementSibling.textContent=sat?angle+'° · '+sat+'%':'Neutral';
 });
 const thumb=$('[data-photo="'+idx+'"]');thumb.querySelector('.thumbStars').textContent='★'.repeat(rating);thumb.setAttribute('aria-label',catalog[idx].title+', '+rating+' stars');
 app.querySelectorAll('input[type=range]').forEach((el,i)=>{const k=sliders[+el.dataset.i],n=value(k),output=el.previousElementSibling.querySelector('output'),label=format(k,n);if(+el.value!==n)el.value=n;if(output.textContent!==label)output.textContent=label});
}
function activeTone(){return tones[item-gradingStart]}
function grade(tone,x,y){
 const [nx,ny]=gradePoint(x,y);
 commit({...values(),[tone+' X']:nx,[tone+' Y']:ny},tone+' color grading');
}
function resetSelected(){
 if(panel!==1)return;
 const tone=activeTone();
 if(tone)grade(tone,0,0);else change(sliders[item],0,false);
 const msg='Reset '+(tone?tone+' color grading':sliders[item]);
 say(msg);toast(msg);
}
function bindGrade(el){
 const tone=tones[+el.dataset.grade];
 const select=()=>{panel=1;item=gradingStart+Number(el.dataset.grade);ui()};
 const move=e=>{
  const box=el.getBoundingClientRect();
  grade(tone,200*(e.clientX-box.left)/box.width-100,200*(e.clientY-box.top)/box.height-100);
 };
 el.onfocus=select;
 el.onpointerdown=e=>{if(e.button!==0)return;select();el.setPointerCapture(e.pointerId);move(e)};
 el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))move(e)};
 el.onkeydown=e=>{
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(!delta)return;e.preventDefault();e.stopPropagation();select();
  grade(tone,value(tone+' X')+delta[0],value(tone+' Y')+delta[1]);
 };
}
function bindMouseReset(el,index){
 // Native ranges change on the first click of a double-click. Undo should
 // recover the value from before that click, including on a grading wheel.
 let first=null,down=null;
 el.addEventListener('pointerdown',()=>{down={idx,old:{...values()},length:history.length}},true);
 el.addEventListener('mousedown',e=>{
  if(e.button===0&&e.detail===1)first=down;
 },true);
 el.ondblclick=e=>{
  e.preventDefault();panel=1;item=index;
  if(first&&first.idx===idx){
   const tone=activeTone(),keys=tone?[tone+' X',tone+' Y']:[sliders[item]];
   const label=tone?tone+' color grading':sliders[item];
   if(history.slice(first.length).every(v=>v.idx===idx&&v.label===label)){
    history.length=first.length;
    const restored={...values()};keys.forEach(k=>restored[k]=first.old[k]||0);edits[idx]=restored;
   }
  }
  first=null;resetSelected();ui();paint();
 };
}

function toast(msg){
 const el=$('#toast');
 if(!el)return;
 el.textContent=msg;
 el.classList.add('show');
 clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>el.classList.remove('show'),1800);
}
function rate(n){
 ratings[idx]=clamp(n,0,5);
 sync();
 const msg=ratings[idx]?'Rating: '+'★'.repeat(ratings[idx])+'☆'.repeat(5-ratings[idx]):'Rating cleared (0 stars)';
 say(ratings[idx]+' / 5 stars');
 toast(msg);
}
function say(s){$('#feedback').textContent=s}
function commit(next,label){
 const old={...values()};if([...sliders,...gradeKeys].every(k=>(old[k]||0)===(next[k]||0)))return;
 history.push({idx,old,next,label});future=[];edits[idx]=next;original=false;paint();sync();
}
function change(k,n,notify=true){
 const [min,max]=ranges[k]||[-100,100];n=clamp(n,min,max);commit({...values(),[k]:n},k);if(notify)say(k+' '+format(k,n));
}
let clipboard=null,ghost=null,pendingGradeX=500,pendingGradeY=500;
function clearGhost(){ghost?.remove();ghost=null}
function command(k,n){
 if(page!=='editor')return;
 if(!['absolute','gradeX','gradeY'].includes(k))clearGhost();
 if(k==='gradeX'){pendingGradeX=n;return}
 if(k==='gradeY'){pendingGradeY=n;return}
 if((k==='panel'||k==='navigate')&&!controlsActive())return;
 if(k==='navigate')return command('panel',panel+n);
 if(k==='stars'){rate(n>0&&(ratings[idx]||0)===n?0:n);return}
 if(k==='preview'||k==='absolute'){
  if(panel!==1||n<0)return;
  const tone=activeTone();
  if(tone){
   const gx=clamp(Math.round((pendingGradeX-500)/5),-100,100),gy=clamp(Math.round((pendingGradeY-500)/5),-100,100);
   const [px,py]=gradePoint(gx,gy);
   if(k==='absolute'){if(ghost){clearGhost();grade(tone,px,py)}return}
   const disc=$('[data-grade="'+(item-gradingStart)+'"]');
   if(!disc)return;
   ghost=document.createElement('i');ghost.className='ghost';ghost.style.left=(50+px/2)+'%';ghost.style.top=(50+py/2)+'%';
   const sat=Math.min(100,Math.round(Math.hypot(px,py))),angle=(Math.round(Math.atan2(py,px)*180/Math.PI)+360)%360;
   ghost.dataset.value=sat?angle+'° · '+sat+'%':'Neutral';disc.append(ghost);return;
  }
  const input=$('[data-i="'+item+'"]'),min=+input.min,max=+input.max;
  const target=Math.round(min+(max-min)*n/1000);
  if(k==='absolute'){if(ghost){clearGhost();change(sliders[item],target)}return}
  ghost=document.createElement('i');ghost.className='ghost';ghost.style.left=(input.offsetLeft+input.clientWidth*(target-min)/(max-min))+'px';
  ghost.style.top=(input.offsetTop+input.clientHeight/2)+'px';
  ghost.dataset.value=format(sliders[item],target);input.parentElement.append(ghost);return;
 }
 if(k==='copy'){clipboard={...values()};sync();say('Settings copied');toast('Copied settings');return}
 if(k==='paste'){if(!clipboard){say('Nothing copied to paste');toast('Nothing copied to paste');return}commit({...clipboard},'Paste settings');say('Pasted settings');toast('Pasted settings');return}
 if(k==='context'){
  if(panel===2){if(n<0)command('apply',1);return}
  if(panel===1){
   const starts=groups.map(([,fields])=>sliders.indexOf(fields[0]));
   const group=starts.findLastIndex(i=>item>=i);
   command('wheel',starts[clamp(group+n,0,starts.length-1)]-item);return;
  }
  const strip=$('.film'),buttons=[...strip.querySelectorAll('[data-photo]')];
  const visible=buttons.filter(b=>b.offsetTop>=strip.scrollTop&&b.offsetTop+b.offsetHeight<=strip.scrollTop+strip.clientHeight);
  const edge=Number((n<0?visible[0]:visible.at(-1))?.dataset.photo??idx);
  selectPhoto(clamp(edge===idx?idx+n*Math.max(1,visible.length):edge,0,catalog.length-1));return;
 }
 if(k==='panel'){panel=clamp(n,0,3);ui();return}
 if(k==='photo'||k==='wheel'&&(panel===0||panel===3)){const target=clamp(idx+n,0,catalog.length-1);if(target!==idx)selectPhoto(target);return}
 if(k==='slide'&&(panel===0||panel===3))return;
 if(k==='rate'){rate((ratings[idx]||0)+n);return}
 if(k==='vertical'){const t=activeTone();if(panel===1&&t)grade(t,value(t+' X'),value(t+' Y')+n);return}
 if(k==='wheel'||k==='slide'){
  if(panel===2){
   preset=clamp(preset+n,0,presets.length-1);ui();
   if(preset===0)$('.presetsPane .railBody').scrollTop=0;
   else{$('[data-look="'+preset+'"]').scrollIntoView({block:'nearest'});$('.presetApply')?.scrollIntoView({block:'nearest'})}
   return;
  }
  if(k==='wheel'){item=clamp(item+n,0,sliders.length-1);ui();const selected=app.querySelector('.adjust.on,.gradeControl.on');const group=selected.closest('details');if(group)group.open=true;if(item===0)$('#controls').scrollTop=0;else{if(selected===group?.querySelector('.adjust,.gradeControl'))group.querySelector('summary')?.scrollIntoView({block:'nearest'});selected.scrollIntoView({block:'nearest'})}}
  else if(activeTone()){const t=activeTone();grade(t,value(t+' X')+n,value(t+' Y'))}else change(sliders[item],value(sliders[item])+n);
  return;
 }
 if(k==='apply'){const [name,settings]=presets[preset];commit({...settings},name);ui();say('Applied '+name);toast('Applied '+name);return}
 if(k==='before'){original=!original;sync();paint();say(original?'Viewing original':'Viewing edits');return}
 if(k==='reset'){resetSelected();return}
 if(k!=='undo'&&k!=='redo')return;
 const stack=k==='undo'?history:future;if(!stack.length)return;
 const a=stack.pop();(k==='undo'?future:history).push(a);edits[a.idx]=k==='undo'?a.old:a.next;original=false;
 if(a.idx!==idx)selectPhoto(a.idx);else{sync();paint()}
 const msg=(k==='undo'?'Undid ':'Redid ')+a.label;
 say(msg);toast(msg);
}

let developer=null,renderBusy=false,paintWanted=false,inputFrame=null,photoAbort=null;
function drawFrame(frame){
 const canvas=$('canvas');
 if(canvas.width!==frame.width||canvas.height!==frame.height){canvas.width=frame.width;canvas.height=frame.height}
 canvas.getContext('2d').putImageData(new ImageData(frame.pixels,frame.width,frame.height),0,0);
 canvas.dataset.rendered=String(performance.timeOrigin+performance.now());
}
function paint(){
 paintWanted=true;
 if(!source||renderBusy||page!=='editor')return;
 if(!developer){
  developer=new Worker('/develop-worker.js',{type:'module'});
  developer.onmessage=({data})=>{
   renderBusy=false;
   if(page==='editor'&&data.version===photoVersion){if(data.error)say('Image rendering failed. Select the photo to retry.');else drawFrame(data)}
   if(paintWanted)paint();
  };
  developer.onerror=()=>{developer.terminate();developer=null;renderBusy=false;source=null;if(page==='editor')say('Image rendering failed. Select the photo to retry.')};
 }
 const data={settings:original?{}:{...values()},version:photoVersion};
 const transfer=[];
 if(inputFrame){Object.assign(data,inputFrame);transfer.push(inputFrame.rgb||inputFrame.png);inputFrame=null}
 renderBusy=true;paintWanted=false;developer.postMessage(data,transfer);
}
async function openPixels(photo,version,signal){
 const response=await fetch(photo.linear,{signal});
 if(!response.ok)throw Error('RAW working image unavailable');
 const png=await response.arrayBuffer();
 if(page!=='editor'||version!==photoVersion)return;
 inputFrame={width:photo.width,height:photo.height,png};source='linear';paint();
}
function selectPhoto(i){
 idx=i;original=false;const version=++photoVersion;source=null;inputFrame=null;
 photoAbort?.abort();photoAbort=new AbortController();
 const photo=catalog[i],canvas=$('canvas');canvas.width=1;canvas.height=1;
 app.querySelectorAll('[data-look] img').forEach(img=>img.src=photo.thumb);
 $('#feedback').textContent='';app.querySelectorAll('[data-photo]').forEach((b,j)=>b.classList.toggle('on',j===i));
 const b=$('[data-photo="'+i+'"]'),strip=$('.film');
 if(b.offsetTop<strip.scrollTop)strip.scrollTop=b.offsetTop;else if(b.offsetTop+b.offsetHeight>strip.scrollTop+strip.clientHeight)strip.scrollTop=b.offsetTop+b.offsetHeight-strip.clientHeight;
 ui();
 const signal=photoAbort.signal;
 const thumb=b.querySelector('img');
 if(thumb.complete&&thumb.naturalWidth){canvas.width=thumb.naturalWidth;canvas.height=thumb.naturalHeight;canvas.getContext('2d').drawImage(thumb,0,0)}
 loadPreview(photo,signal).then(frame=>{
  if(!signal.aborted&&photoVersion===version&&source!=='linear'){inputFrame=frame;source='preview';paint()}
 }).catch(()=>{});
 const upgrade=setTimeout(()=>openPixels(photo,version,signal).catch(()=>{
  if(!signal.aborted)say('High-quality image unavailable. Select the photo again to retry.')
 }),200);
 signal.addEventListener('abort',()=>clearTimeout(upgrade),{once:true});
}

function pairing(message=''){app.innerHTML=topbar('Touch controller')+'<div class="pairPage"><section><div class="pairArt" aria-hidden="true">'+hardware()+'</div><small class="eyebrow">TOUCH CONTROLLER</small><h1>Pair with your editor.</h1><p>On the laptop, open the photo editor and select <b>Pair controller</b>. Enter its six-digit code here.</p><form><label for="code">Editor code</label><input id="code" type="text" inputmode="numeric" autocomplete="off" pattern="[0-9]{6}" maxlength="6" placeholder="000000" required><label class="tickOption"><input id="tickSound" type="checkbox"> Audible wheel ticks</label><label class="tickOption"><input id="pairSwipeToggle" type="checkbox"> Use wheel swipe instead of ‹ › tab buttons</label><button class="button primary">'+icon('link',16)+'Pair controller</button></form><p class="error" role="status">'+esc(message)+'</p><a href="#home">Back to workspace</a></section></div>';bindHeader();$('#tickSound').checked=localStorage.getItem('wheelSound')===null?!navigator.vibrate:localStorage.getItem('wheelSound')==='on';$('#pairSwipeToggle').checked=wheelSwipeMode;$('#pairSwipeToggle').onchange=e=>{wheelSwipeMode=e.target.checked;applyPanelNavMode()};const form=$('form');form.onsubmit=async e=>{e.preventDefault();const sound=$('#tickSound').checked;localStorage.setItem('wheelSound',sound?'on':'off');prepareTicks(sound);const code=$('#code').value,v=gen;form.querySelector('button').disabled=true;$('.error').textContent='Connecting…';document.documentElement.requestFullscreen?.().catch(()=>{});try{const r=await api('join',{code});if(v!==gen)return;room={code,...r};seq=0;consoleView();peer=makePeer("controller");peer.start();pump(v)}catch(e){if(v!==gen)return;$('.error').textContent=e.message;form.querySelector('button').disabled=false;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}}}
function vibrate(ms=8){navigator.vibrate?.(ms)}
function consoleView(){app.innerHTML='<div class="console">'+hardware(true)+'</div>';document.body.classList.add('paired');queue=[];packet=null;busy=false;bindDevice()}
function bindDevice(){app.querySelectorAll('button[data-key]').forEach(b=>b.onclick=()=>{const k=b.dataset.key;vibrate();const c=controls.find(c=>c[0]===k);if(c?.[2])send(c[2],c[3])});
 bindSurface($('.wheel'),'wheel');bindSurface($('.pad'),'slide');
}
function bindSurface(el,kind){
 let position=0,gradeX=500,gradeY=500,axis=null,previousTap=null,tapTimer=0;
 let finger=null,start,last,moved=false,roll=0,rx=0,ry=0;
 function point(e){
  const rotated=page==='controller'&&matchMedia('(orientation:portrait)').matches;
  return {x:rotated?e.clientY:e.clientX,y:rotated?-e.clientX:e.clientY,t:e.timeStamp};
 }
 el.onpointerdown=e=>{
  if(finger!==null||e.button!==0)return;
  clearTimeout(tapTimer);
  finger=e.pointerId;el.setPointerCapture(finger);start=last=point(e);
  axis=null;moved=false;rx=ry=0;el.classList.add('pressed');if(kind==='slide'){
   const r=el.getBoundingClientRect(),rotated=page==='controller'&&matchMedia('(orientation:portrait)').matches;
   const padW=rotated?r.height:r.width,padH=rotated?r.width:r.height;
   const cx=rotated?(r.top+r.height/2):(r.left+r.width/2);
   const cy=rotated?(r.left+r.width/2):(r.top+r.height/2);
   const dx=rotated?(e.clientY-cx):(e.clientX-cx);
   const dy=rotated?(cy-e.clientX):(e.clientY-cy);
   const radius=Math.max(1,Math.min(padW,padH)*0.46);
   const [gx,gy]=gradePoint(dx/radius*100,dy/radius*100);
   gradeX=500+gx*5;gradeY=500+gy*5;
   position=Math.round(1000*clamp(rotated?(e.clientY-r.top)/r.height:(e.clientX-r.left)/r.width,0,1));
   if(!previousTap||start.t-previousTap.t>=320||Math.hypot(start.x-previousTap.x,start.y-previousTap.y)>=28){
    send('gradeX',gradeX);send('gradeY',gradeY);send('preview',position);
   }
   vibrate(4);
  }
 };
 el.onpointermove=e=>{
  if(e.pointerId!==finger)return;
  const p=point(e);
  if(!moved&&Math.hypot(p.x-start.x,p.y-start.y)<6)return;
  if(!moved&&kind==='slide')send('preview',-1);moved=true;previousTap=null;
  const dx=p.x-last.x,dy=p.y-last.y,dt=Math.max(1,p.t-last.t);last=p;
  if(kind==='wheel'){
   if(wheelSwipeMode){
    axis??=Math.abs(p.x-start.x)>Math.abs(p.y-start.y)?'horizontal':'vertical';
    if(axis==='horizontal')return;
   }
   roll+=dy;el.style.setProperty('--roll',(roll%18)+'px');ry+=dy/25;
  }else{
   const gain=e.pressure>0&&e.pressure!==.5?.06+.36*e.pressure:.07+.16*Math.min(1,Math.hypot(dx,dy)/dt);
   rx+=dx*gain*2.5;ry+=dy*gain*2.5;
  }
  const nx=Math.trunc(rx),ny=Math.trunc(ry);rx-=nx;ry-=ny;
  if(nx)send('slide',nx);
  if(ny)send(kind==='wheel'?'wheel':'vertical',ny);
  if(kind==='wheel')detents(ny,el);else if(nx||ny)vibrate(4);
 };
 el.onpointerup=e=>{
  if(e.pointerId!==finger)return;
  finger=null;el.classList.remove('pressed');
  const p=point(e);
  if(kind==='wheel'&&wheelSwipeMode&&axis==='horizontal'){const dx=p.x-start.x;if(Math.abs(dx)>=18)send('navigate',Math.sign(dx))}
  if(kind==='slide'&&!moved){
   if(p.t-start.t>=300){
    previousTap=null;send('gradeX',gradeX);send('gradeY',gradeY);send('absolute',position);
   }else if(previousTap&&p.t-previousTap.t<350&&Math.hypot(p.x-previousTap.x,p.y-previousTap.y)<28){
    clearTimeout(tapTimer);previousTap=null;
    send('preview',-1);send('reset',1);vibrate();
   }else{
    previousTap=p;
    const target=position,tx=gradeX,ty=gradeY;
    tapTimer=setTimeout(()=>{previousTap=null;if(el.isConnected){send('gradeX',tx);send('gradeY',ty);send('absolute',target)}},240);
   }
  }else previousTap=null;
 };
 el.onpointercancel=()=>{finger=null;el.classList.remove('pressed');clearTimeout(tapTimer);previousTap=null;if(kind==='slide')send('preview',-1)};
 el.onlostpointercapture=()=>{finger=null;el.classList.remove('pressed')};
 el.onwheel=e=>{e.preventDefault();if(kind==='wheel'){const n=Math.sign(e.deltaY);send('wheel',n);detents(n,el)}else{send('slide',Math.sign(e.deltaX));send('vertical',Math.sign(e.deltaY))}};
}

function bindTrackpad(el){
 lockAbort?.abort();
 lockAbort=new AbortController();
 let finger=null,start=null,last=null,moved=false,rx=0,ry=0,previousTap=null,lockPress=null,lastMove=performance.now(),skipSpike=false,lockSupported=Boolean(el.requestPointerLock);
 const point=e=>({x:e.clientX,y:e.clientY,t:e.timeStamp});
 const tryLock=()=>{
  if(document.pointerLockElement===el||!lockSupported||!el.requestPointerLock)return false;
  try{
   const res=el.requestPointerLock();
   if(res&&typeof res.catch==='function')res.catch(err=>{if(err?.name==='NotSupportedError')lockSupported=false});
   return true;
  }catch{lockSupported=false;return false}
 };
 const syncLock=()=>{
  if(!el.isConnected)return;
  const locked=document.pointerLockElement===el;
  el.classList.toggle('locked',locked);
  rx=ry=0;lastMove=performance.now();skipSpike=locked;lockPress=null;
  if(locked){previousTap=null;finger=null;el.classList.remove('pressed')}
 };
 document.addEventListener('pointerlockchange',syncLock,{signal:lockAbort.signal});
 syncLock();
 tryLock();
 el.onmousedown=e=>{
  if(e.button!==0)return;
  if(document.pointerLockElement===el){
   lockPress={t:e.timeStamp,dist:0};
   return;
  }
  tryLock();
 };
 el.onmousemove=e=>{
  if(document.pointerLockElement!==el)return;
  const dx=e.movementX||0,dy=e.movementY||0;
  if(skipSpike){skipSpike=false;if(Math.hypot(dx,dy)>120){lastMove=e.timeStamp;return}}
  if(!dx&&!dy)return;
  const dt=Math.max(1,e.timeStamp-lastMove);lastMove=e.timeStamp;
  if(lockPress)lockPress.dist+=Math.hypot(dx,dy);
  if(Math.hypot(dx,dy)>=6)previousTap=null;
  const gain=.07+.16*Math.min(1,Math.hypot(dx,dy)/dt);
  rx+=dx*gain*2.5;ry+=dy*gain*2.5;
  const nx=Math.trunc(rx),ny=Math.trunc(ry);rx-=nx;ry-=ny;
  if(nx)command('slide',nx);
  if(ny)command('vertical',ny);
 };
 el.onmouseup=e=>{
  if(document.pointerLockElement!==el||e.button!==0||!lockPress)return;
  const press=lockPress;lockPress=null;
  if(press.dist<6){
   if(previousTap&&e.timeStamp-previousTap.t<350){
    previousTap=null;command('reset',1);
   }else{
    previousTap={t:e.timeStamp};
   }
  }else previousTap=null;
 };
 el.onpointerdown=e=>{
  if(document.pointerLockElement===el||lockSupported)return;
  if(finger!==null||e.button!==0)return;
  finger=e.pointerId;el.setPointerCapture(finger);start=last=point(e);
  moved=false;rx=ry=0;el.classList.add('pressed');
 };
 el.onpointermove=e=>{
  if(document.pointerLockElement===el||e.pointerId!==finger)return;
  const p=point(e);
  if(!moved&&Math.hypot(p.x-start.x,p.y-start.y)<6)return;
  moved=true;previousTap=null;
  const dx=p.x-last.x,dy=p.y-last.y,dt=Math.max(1,p.t-last.t);last=p;
  const gain=e.pressure>0&&e.pressure!==.5?.06+.36*e.pressure:.07+.16*Math.min(1,Math.hypot(dx,dy)/dt);
  rx+=dx*gain*2.5;ry+=dy*gain*2.5;
  const nx=Math.trunc(rx),ny=Math.trunc(ry);rx-=nx;ry-=ny;
  if(nx)command('slide',nx);
  if(ny)command('vertical',ny);
 };
 el.onpointerup=e=>{
  if(document.pointerLockElement===el||e.pointerId!==finger)return;
  finger=null;el.classList.remove('pressed');
  const p=point(e);
  if(!moved){
   if(previousTap&&p.t-previousTap.t<350&&Math.hypot(p.x-previousTap.x,p.y-previousTap.y)<28){
    previousTap=null;command('reset',1);
   }else{
    previousTap=p;
   }
  }else previousTap=null;
 };
 el.onpointercancel=()=>{finger=null;el.classList.remove('pressed');previousTap=null};
 el.onlostpointercapture=()=>{finger=null;el.classList.remove('pressed')};
 el.onwheel=e=>e.preventDefault();
 el.ondblclick=e=>e.preventDefault();
}

function send(k,n){if(page==='editor'){command(k,n);return}if(!n&&!['panel','absolute','preview','stars','gradeX','gradeY'].includes(k))return;const tail=queue.at(-1);if(tail&&['wheel','slide','vertical'].includes(k)&&tail[0]===k&&Math.sign(tail[1])===Math.sign(n)&&Math.abs(tail[1]+n)<1000)tail[1]+=n;else queue.push([k,n]);if(!busy){clearTimeout(timer);pump(gen)}}
async function pump(v){if(v!==gen||!room||busy)return;busy=true;if(!packet)packet=queue.length?{commands:queue.splice(0,80),packet:room.key.slice(0,16)+"-"+String(++seq)}:{commands:[],packet:"heartbeat"};let delay=3000;try{const fast=packet.commands.length&&await peer?.deliver(packet);if(!fast){await api('send',{...room,...packet});lastHeartbeat=Date.now()}else if(Date.now()-lastHeartbeat>3000){lastHeartbeat=Date.now();api('send',{...room,commands:[],packet:'heartbeat'}).catch(()=>{})}if(v!==gen)return;packet=null;delay=queue.length?0:3000}catch(e){if(v!==gen)return;if([403,404].includes(e.status)){room=null;document.body.classList.remove('paired');pairing(e.message);return}delay=480}finally{if(v===gen)busy=false}timer=setTimeout(()=>pump(v),delay)}
async function route(){lockAbort?.abort();lockAbort=null;if(document.pointerLockElement)document.exitPointerLock?.();photoAbort?.abort();photoVersion++;source=null;inputFrame=null;developer?.terminate();developer=null;renderBusy=false;stopTicks();peer?.close();peer=null;direct=false;isCombined=false;isKeyboard=false;const next=location.hash.slice(1)||'home';if(page==='editor'&&room)api('close',room).catch(()=>{});if(page==='controller'&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});clearTimeout(timer);room=null;connected=false;busy=false;modal='';gen++;page=next==='combined'||next==='keyboard'?'editor':next;document.body.classList.remove('paired');window.scrollTo(0,0);if(next==='controller')pairing();else if(page==='editor')editor({combined:next==='combined',keyboard:next==='keyboard'});else home()}
document.addEventListener('keydown',e=>{
 if(page!=='editor'||modal||e.altKey)return;
 const k=e.key.toUpperCase();
 if(e.ctrlKey||e.metaKey){
  if(k==='Z'){e.preventDefault();command(e.shiftKey?'redo':'undo',1);return}
  if(k==='Y'){e.preventDefault();command('redo',1);return}
  if(k==='C'&&!window.getSelection()?.toString()){e.preventDefault();command('copy',1);return}
  if(k==='V'){e.preventDefault();command('paste',1);return}
  return;
 }
 if(!controlsActive())return;
 if(isKeyboard){
  const code=e.code?.toUpperCase();
  const binding=keyboardBindings[k]||(code==='BACKQUOTE'||code==='SPACE'?keyboardBindings[code]:null);
  if(binding){
   e.preventDefault();
   if(e.repeat&&['before','copy','paste','stars'].includes(binding[0]))return;
   command(binding[0],binding[1]);
   return;
  }
  const arrows={ARROWUP:['wheel',-1],ARROWDOWN:['wheel',1],ARROWLEFT:['navigate',-1],ARROWRIGHT:['navigate',1]};
  if(arrows[k]){e.preventDefault();command(...arrows[k])}
  return;
 }
 if(controls.some(c=>c[0]===k&&c[2])){e.preventDefault();press(k);return}
 const arrows={ARROWUP:['wheel',-1],ARROWDOWN:['wheel',1],ARROWLEFT:['navigate',-1],ARROWRIGHT:['navigate',1]};
 if(arrows[k]){e.preventDefault();command(...arrows[k])}
});
document.addEventListener('keyup',e=>{
 if(page==='editor'&&isKeyboard&&!modal&&(e.key===' '||e.code==='Space'))e.preventDefault();
});
document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});
document.addEventListener('gesturechange',e=>e.preventDefault(),{passive:false});
document.addEventListener('gestureend',e=>e.preventDefault(),{passive:false});
document.addEventListener('touchstart',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
document.addEventListener('dblclick',e=>{if(e.target.closest('.device,.console,.trackpadSurface'))e.preventDefault()},{passive:false});
try{catalog=await (await fetch('/photos/raw-catalog.json',{cache:'no-cache'})).json();await route();addEventListener('hashchange',route)}catch{app.textContent='The sample collection could not load. Reload the page to try again.'}


