/* The app landing page never takes bookings. Set these to the official product pages at launch. */
const storeLinks = {ios:"", android:""};
const one=s=>document.querySelector(s), many=s=>Array.from(document.querySelectorAll(s));
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b));
function smooth(a,b,t){const k=clamp((t-a)/(b-a)); return k*k*(3-2*k)}
const start=.136, bodyStart=.635, finish=.963;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const stage=one('.stage'),track=one('.track'),header=one('#head'),intro=one('.intro'),ink=one('.heroInk'),ctrl=one('.controls');
const progress=one('#progress'),road=one('#road'),driven=one('.driven'),rider=one('.rider');
const scrub=one('.scrub'),previews=one('.previews'),scrollHint=one('.explore');
const title=one('#phase'),art=one('.assemblyArt'),canvas=one('#parts'),ctx=canvas.getContext('2d',{alpha:true});
const bodyShell=one('.bodyShell'),panelBox=one('.panels'),beams=many('.beam');let completed=one('.complete');
const story=one('.rideStory'),detail=one('#detail'),rideSteps=[["It starts with a tap.","Choose a destination and see your fixed fare."],["Your ride for",""],["Your ride has arrived.","Your Supercar Taxi has arrived",["Getting there should be as ","exciting"," as being there."]]];
const nav=many('#navigation a'),occasions=one('#occasions'),ride=one('#ride'),app=one('#app'),shots=many('.shots picture'),buttons=many('.selectShots button');
const meta=one('meta[name="theme-color"]');
let span,rideTop,occasionsTop,appTop,mode='',queued=false;
const rideStage=one('.rideStage');
let viewHeight,headHeight,gallerySpan;
function dimensions(){
 const h=stage.clientHeight;
 viewHeight=h;headHeight=header.offsetHeight;
 span=track.offsetHeight-h;rideTop=ride.offsetTop;occasionsTop=occasions.offsetTop;appTop=app.offsetTop;
 gallerySpan=Math.max(1,ride.offsetHeight-rideStage.offsetHeight);

 one('#journey').style.top=(start*span)+'px';
 lastY=lastScene=lastGallery=-1;schedule()
}
// Pre-rendered panel materials share the same coordinates as the rolling chassis.
const layers=[{"a":0.617,"b":0.799,"x":-0.03,"y":-0.405,"tilt":-3,"yaw":8},{"a":0.659,"b":0.835,"x":0.205,"y":-0.16,"tilt":6,"yaw":-17},{"a":0.688,"b":0.854,"x":0.22,"y":0.13,"tilt":-6,"yaw":20},{"a":0.667,"b":0.875,"x":0.167,"y":0.2,"tilt":7,"yaw":25},{"a":0.714,"b":0.888,"x":-0.115,"y":-0.183,"tilt":-7,"yaw":-16},{"a":0.736,"b":0.906,"x":-0.202,"y":0.073,"tilt":-4,"yaw":16},{"a":0.737,"b":0.914,"x":-0.117,"y":-0.267,"tilt":-9,"yaw":15}];
const panels=many('.part').map((el,i)=>({...layers[i],el}));
const atlas=one('.atlas'),way=one('#bayRoute'),mapCtx=one('#driverPath').getContext('2d');
const drive=one('.drive'),sky=one('.skyline'),reflection=one('.wetLight');
// Cache the route at rest. No SVG geometry or element sizes are queried in scroll handlers.
function sample(path,count){
 const length=path.getTotalLength();
 const points=Array.from({length:count+1},(_,i)=>path.getPointAtLength(length*i/count));
 return {length,points}
}
const trackPoints=sample(road,1000).points,bay=sample(way,600);
const routePath=new Path2D(way.getAttribute('d'));
const arrowPath=new Path2D('M0 -10L8 8 0 5 -8 8Z');
const c=mapCtx;
c.setTransform(2,0,0,2,-200,-120);
c.lineCap=c.lineJoin='round';
function marker(x,y,r,colour,stroke,width){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=colour;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
// The map is a still layer. Only the small region around the route changes.
function paintRoute(f){
 const index=f*600,i=Math.floor(index),frac=index-i;
 const p=bay.points[i],q=bay.points[Math.min(600,i+1)];
 const a=bay.points[Math.max(0,i-14)],b=bay.points[Math.min(600,i+14)];
 c.clearRect(100,60,230,240);
 if(f>0){
  c.setLineDash([bay.length*f,bay.length+1]);
  c.lineWidth=4;c.strokeStyle='#ec2b24';c.stroke(routePath);c.setLineDash([]);
 }
 marker(126,98,6,'#141414','#ec2b24',3);
 marker(298,282,20,'#ec2b2433');marker(298,282,7,'#ec2b24','#fff',3);
 c.save();
 c.translate(p.x+(q.x-p.x)*frac,p.y+(q.y-p.y)*frac);
 marker(0,0,14,'#101010','#fff',1.8);
 c.rotate(Math.atan2(b.y-a.y,b.x-a.x)+Math.PI/2);
 c.fillStyle='#ec2b24';c.fill(arrowPath);c.restore()
}
let lastRoute=-1,lastScene=-1,previousTravel=-1,previousFade=-1;
function paintApproach(t){
 const still=reduced.matches,z=still?+(t>.3):smooth(.267,.35,t);
 if(z!==previousFade){
  atlas.style.opacity=1-z;atlas.style.visibility=z===1?'hidden':'visible';
  drive.style.visibility=z===0?'hidden':'visible';
  drive.style.opacity=z>0?1:0;
  previousFade=z
 }
 if(z<1){
  const f=still?1:clamp((t-.131)/.161);
  // Gently ease the two ends without a burst of speed in the middle.
  const step=.64*f+.36*smooth(0,1,f);
  if(step!==lastRoute){paintRoute(step);lastRoute=step}
 }
 if(z>0){
  const travel=still?.5:smooth(.36,.96,t);
  if(travel!==previousTravel){
   sky.style.transform='scale('+(1.03+.09*travel)+')';
   previousTravel=travel
  }
 }
 art.style.opacity=smooth(.327,.37,t);
 reflection.style.opacity=smooth(.904,.944,t)
}
// Nine sheets, prioritised by the current scroll position. Keep the decoded
// working set bounded when scrubbing back and forth through the sequence.
const last=72,compact=matchMedia('(max-width:820px)').matches;
const sheets=Array.from({length:9},(_,i)=>'sequence/'+(compact?'small':'large')+'-'+i+'.webp');
const decoded=new Map(),busy=new Set(),bad=new Set();
let wanted=0,painted=-1,started=false,dir=1,drawScheduled=false;
const frameWidth=compact?640:1080,frameHeight=frameWidth*.6;
canvas.width=frameWidth;canvas.height=frameHeight;
function paint(){
 drawScheduled=false;
 let best=-1,dist=Infinity;
 for(const k of decoded.keys()){
  const v=clamp(wanted,k*9,Math.min(k*9+8,last)),delta=Math.abs(v-wanted);
  if(delta<dist){dist=delta;best=v}
 }
 if(best<0||painted===best)return;
 const tile=decoded.get(Math.floor(best/9)),i=best%9,w=frameWidth,h=frameHeight;
 ctx.clearRect(0,0,w,h);
 ctx.drawImage(tile,i%3*w,Math.floor(i/3)*h,w,h,0,0,w,h);
 painted=best;
}
// Fetch compressed resources ahead of the driver. Only unpack the nearest
// frames for rendering. Reverse scrolling reuses the same encoded WebPs.
const downloads=new Map();
function bufferSheet(k){
 if(!downloads.has(k)){
  const url=sheets[k];
  const resource=url.startsWith('data:')?Promise.resolve(url):
   fetch(url,{priority:k===0||k===8?'auto':'low'}).then(r=>{
    if(!r.ok)throw new Error('Animation sheet failed');
    return r.blob()
   }).catch(()=>url);
  downloads.set(k,resource)
 }
 return downloads.get(k)
}
function loadSheet(k){
 busy.add(k);
 bufferSheet(k).then(async resource=>{
  if(typeof resource!=='string'&&typeof createImageBitmap==='function'){
   try{return await createImageBitmap(resource)}catch{}
  }
  const image=new Image(),blob=typeof resource!=='string';
  const src=blob?URL.createObjectURL(resource):resource;
  image.decoding='async';
  try{
   if(image.decode){image.src=src;await image.decode()}
   else await new Promise((ok,no)=>{image.onload=ok;image.onerror=no;image.src=src});
   return image
  }finally{if(blob)URL.revokeObjectURL(src)}
 }).then(image=>{
  decoded.set(k,image);
  const home=Math.floor(wanted/9);
  if(!drawScheduled){drawScheduled=true;requestAnimationFrame(paint)}
  // Keep the nearby sheets, three of them ahead of the scroll, and the last pose.
  if(decoded.size>6){
   let drop=-1,worst=-1;
   for(const n of decoded.keys()){
    if(n===home||n===8)continue;
    const d=Math.abs(n-home);
    if(d>worst){worst=d;drop=n}
   }
   if(drop>=0){decoded.get(drop)?.close?.();decoded.delete(drop)}
  }
 }).catch(()=>bad.add(k)).finally(()=>{busy.delete(k);pump()})
}
function pump(){
 const k=Math.floor(wanted/9);
 for(const n of [k,k+dir,k+2*dir,k+3*dir,8,k-dir]){
  if(busy.size>=2)break;
  if(n<0||n>8||busy.has(n)||decoded.has(n)||bad.has(n))continue;
  loadSheet(n)
 }
}
// Start decoding the body panels while the map is on screen.
function unpack(){
 many('.assembly [data-src]').forEach(img=>{
  img.src=compact && img===completed?'media/amber-small.webp':img.dataset.src;
  img.decode?.().catch(()=>{});
 })
}
function activate(){
 if(started)return;
 started=true;
 unpack();
 pump();
 for(const k of [8,2,3,4,5,6,7])bufferSheet(k)
}
// Wait for journey intent before fetching the animation sheets.
if(!navigator.connection?.saveData && !reduced.matches){
 for(const link of many('#tour,a[href="#journey"]')){
  link.addEventListener('pointerenter',activate,{once:true});
 }
}
// Giant service words roll past behind the car while it is built. One strip, moved
// only by transform, so the browser never repaints the lettering.
const reel=one('#reel'),reelCount=reel.children.length,reelFrom=.352,reelTo=.904;let lastReel=null;
function roll(scene){
 const u=(scene-reelFrom)/(reelTo-reelFrom)*reelCount;
 let k=-1+smooth(reelFrom-.012,reelFrom+.026,scene)+smooth(reelTo-.02,reelTo+.012,scene);
 for(let i=1;i<reelCount;i++)k+=smooth(i-.2,i+.2,u);
 if(reduced.matches)k=Math.round(k);
 if(k===lastReel)return;lastReel=k;
 reel.style.transform='translate3d(0,'+(-100*k/reelCount)+'%,0)'
}
function animation(t){
 const scene=reduced.matches?(t>.93?1:Math.round(t*15)/15):t;
 paintApproach(scene);
 const next=Math.round(last*clamp((scene-.32)/(bodyStart-.32)));
 if(next!==wanted){dir=next>wanted?1:-1;wanted=next;paint();pump()}

 const step=scene<.355?0:scene<.917?1:2;
 const [heading,description,strong]=rideSteps[step];
 if(title.textContent!==heading){
   title.textContent=heading;
   title.style.color=step===2?'#ec2b24':'';
   detail.textContent=description;
   if(strong){
    const small=document.createElement('span'),line=document.createElement('strong'),word=document.createElement('i');
    small.textContent=description;
    word.textContent=strong[1];
    line.append(strong[0],word,strong[2]);
    detail.replaceChildren(small,' ',line);
   }
  story.classList.toggle('arrived',step===2);
   if(!reduced.matches&&story.animate)story.animate([{opacity:.45},{opacity:1}],{duration:210,easing:'ease-out'});
 }
 story.classList.toggle('lead',step===1);
 roll(scene);
 art.classList.toggle('building',scene>.586&&scene<.91);
 if(scene<.29){bodyShell.style.visibility='hidden';return}
 const full=smooth(.864,.905,scene);
 const spread=smooth(.535,.72,scene)*(1-smooth(.765,.93,scene));
 bodyShell.style.visibility=scene>.61?'visible':'hidden';
 canvas.style.opacity=1-smooth(.848,.929,scene);
 const pull=smooth(.658,.953,scene);
 const shift=(1-pull)*(1.4+3.6*(1-smooth(.32,.55,scene)));
 art.style.transform='translate('+(-50+shift)+'%,'+(-50+6*spread+3*pull)+'%) scale('+(.87+.048*smooth(.317,.6,scene)+.087*pull-.159*spread)+')';
 completed.style.opacity=full;
 panelBox.style.visibility=(scene>.61&&full<1)?'visible':'hidden';
 if(scene>.61&&full<1)for(const part of panels){
   const d=1-smooth(part.a,part.b,scene);
   part.el.style.transform='translate3d('+d*part.x*100+'%,'+d*part.y*100+'%,0) rotate('+d*part.tilt+'deg) rotateY('+d*part.yaw+'deg)';
   part.el.style.opacity=smooth(part.a,part.a+.064,scene)
 }
 const light=smooth(.909,.947,scene)-.42*smooth(.947,.985,scene);
 bodyShell.style.setProperty("--glint",light);
 for(const beam of beams)beam.style.opacity=light;
}
function setTheme(next){
 if(mode===next)return;mode=next;
 header.className=mode==='journey'||mode==='ride'?'night':mode==='app'||mode==='occasions'?'solid':'';
 nav.forEach(n=>n.classList.toggle('active',n.hash==='#'+(next==='intro'?'top':next)));
 meta.content=next==='app'?'#111112':'#0a0a0a';
}
const assembly=one('.assembly'),shotWrap=one('.shots');
let prevDark=null,prevHidden=null,prevVal=-1,prevOut=-1,lastY=-1,lastGallery=-1;
// Smooth only the pinned artwork. The page itself always uses native scroll.
let displayY=0,galleryY=0,lastTick=0,instant=true;
function update(now=performance.now()){
 queued=false;
 const y=window.scrollY;
 const target=clamp(y,0,span);
 const dt=clamp(now-lastTick,1,34);
 const old=displayY;
 if(instant||lastY===-1||reduced.matches||y>span+viewHeight*.15||document.hidden){
  displayY=target
 }else{
  const delta=target-displayY;
  const time=target>span*.96||target===0?48:140;
  displayY+=delta*(1-Math.exp(-dt/time));
  if(Math.abs(displayY-target)<.65)displayY=target;
 }
 const oldGallery=galleryY,inGallery=y>rideTop-viewHeight*.5&&y<appTop;
 if(instant||lastY===-1||reduced.matches||!inGallery||document.hidden)galleryY=y;
 else{
  galleryY+=(y-galleryY)*(1-Math.exp(-dt/120));
  if(Math.abs(galleryY-y)<.65)galleryY=y;
 }
 instant=false;
 lastTick=now;
 if(displayY!==target||galleryY!==y)schedule();
 if(y===lastY&&old===displayY&&oldGallery===galleryY)return;
 lastY=y;
 const t=displayY/span,out=smooth(.004,.131,t),dark=out>.59;
 if(y>2 && y<rideTop && !started)activate();
 if(out!==prevOut || y<rideTop){
  if(out!==prevOut){
   intro.style.visibility=out>=1?'hidden':'visible';
   intro.style.opacity=1-smooth(.05,.85,out);
   assembly.style.opacity=smooth(.32,.98,out);
   story.style.opacity=smooth(.76,1,out);
   ctrl.style.opacity=1-smooth(.34,.59,out)+smooth(.59,.89,out);
   if(out<1&&!reduced.matches)ink.style.transform='translate3d(0,'+(-4*out)+'%,0) scale('+(1+.047*out)+')';
   prevOut=out
  }
  if(prevDark!==dark){
   intro.inert=dark;
   ctrl.classList.toggle('dark',dark);
   scrollHint.hidden=previews.hidden=dark;scrub.hidden=!dark;prevDark=dark
  }
  if(prevHidden!==(out<.5)){
   prevHidden=out<.5;assembly.setAttribute('aria-hidden',String(prevHidden))
  }
  const val=Math.round(clamp((t-start)/(finish-start))*1000);
  if(val!==prevVal){
   progress.value=val;
   const p=trackPoints[val];
   rider.style.transform='translate3d(calc('+p.x/3.6+'cqw - 50%),calc('+p.y+'px - 50%),0)';
   driven.style.strokeDashoffset=1-val/1000;
   progress.setAttribute('aria-valuetext',val<200?'Leaving Cardiff Central':val<955?'On the way':'At your pick-up');
   prevVal=val
  }
  if(y<rideTop && t!==lastScene){animation(t);lastScene=t}
 }
 if(y>=rideTop-viewHeight*1.1&&y<=appTop+viewHeight)cinema(galleryY);
 setTheme(y>=appTop-headHeight*.53?'app':y>=occasionsTop-headHeight-2?'occasions':y>=rideTop-viewHeight*.28?'ride':out>=.91?'journey':'intro');
}
function schedule(){if(queued)return;queued=true;requestAnimationFrame(update)}
function go(position,soft=false){
 instant=!soft;
 window.scrollTo({top:Math.max(0,position),behavior:soft&&!reduced.matches?'smooth':'instant'});schedule()
}
progress.addEventListener('input',()=>{go((start+(finish-start)*Number(progress.value)/1000)*span)});
many('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
 if(e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
 e.preventDefault();
 const node=one(a.hash==='#download'?'#app':a.hash);
 const y=a.hash==='#journey'?span*start:node.getBoundingClientRect().top+scrollY-(node===occasions?headHeight:0);
 go(y,Math.abs(y-scrollY)<innerHeight*1.8);
 if(a.classList.contains('skip')){node.tabIndex=-1;node.focus({preventScroll:true})}
}));
const captions=[
 ['Cardiff Bay','Beyond','<em>ordinary.</em>','We vet every car and driver before they join Supercar Taxi.'],
 ['Inside the Urus','Step','<em>inside.</em>','Close the door on the city. Settle into quilted leather, finished with yellow stitching.'],
 ['Cardiff Castle','Make an','<em>entrance.</em>','Some nights deserve a better arrival.']
];
let showing=-1;
function selectShot(i){
 if(showing===i)return;
 showing=i;
 buttons.forEach((button,k)=>{
  button.setAttribute('aria-pressed',String(k===i));
  shots[k].classList.toggle('active',k===i);
  shots[k].setAttribute('aria-hidden',String(k!==i))
 });
 const [locationName,a,b,desc]=captions[i];
 one('#district').textContent=locationName;
 one('.ridecopy h2').innerHTML=a+'<br>'+b;
 one('.ridecopy p:last-child').textContent=desc;
 if(!reduced.matches)one('.ridecopy').animate([{opacity:.2,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:320,easing:'ease-out'})
}
function cinema(y){
 const t=clamp((y-rideTop)/gallerySpan)
 if(t===lastGallery&&!reduced.matches)return;lastGallery=t;
 const still=reduced.matches;
 const enter=still?+(showing>0):smooth(.158,.365,t),leave=still?+(showing===2):smooth(.6,.796,t);
 selectShot(still?Math.max(0,showing):t<.261?0:t<.698?1:2);
 const scales=still?[1,1,1]:[1+.40*smooth(.01,.37,t),1+.26*smooth(.24,.755,t),1.09-.09*smooth(.61,.978,t)];
 const opacity=[1-smooth(.65,1,enter),enter*(1-smooth(.68,1,leave)),leave];
 shots.forEach((pic,k)=>{
  pic.style.opacity=opacity[k];
  pic.firstElementChild.style.transform='scale('+scales[k]+')';
 });
 shotWrap.style.opacity=still?1:1-.36*smooth(.96,1,t)
}
function seekShot(i,soft=true){
 if(reduced.matches){go(rideTop);selectShot(i);cinema(rideTop);return}
 go(rideTop+gallerySpan*[.035,.48,.878][i],soft)
}
buttons.forEach((btn,i)=>btn.addEventListener('click',()=>seekShot(i)));
many('.previews button').forEach((button,i)=>button.addEventListener('click',()=>{
 seekShot(i,false);
 cinema(scrollY);
 buttons[i].focus({preventScroll:true});
}));

// The optional guided tour uses the same timeline as scrolling and the slider.
const tour=one('#tour'),stopTour=one('#stopTour');
let playback=0;
function stopPlayback(event){
 if(event?.type==='keydown' && !['Escape','Tab','ArrowUp','ArrowDown','PageUp','PageDown','Home','End'].includes(event.key))return;
 if(!playback)return;
 cancelAnimationFrame(playback);
 playback=0;
 if(document.activeElement===stopTour)progress.focus({preventScroll:true});
 stopTour.hidden=true;
}
tour.addEventListener('click',()=>{
 activate();
 const begin=performance.now();
 stopTour.hidden=false;
 stopTour.focus({preventScroll:true});
 function advance(now){
  const elapsed=clamp((now-begin)/12000);
  go(span*(start+(1-start)*elapsed));
  if(elapsed===1)stopPlayback();
  else playback=requestAnimationFrame(advance);
 }
 advance(begin);
});
stopTour.addEventListener('click',stopPlayback);
for(const event of ['wheel','pointerdown','keydown','touchstart']){
 window.addEventListener(event,stopPlayback,{passive:true});
}
document.addEventListener('visibilitychange',stopPlayback);
reduced.addEventListener('change',stopPlayback);
let initial;
ride.addEventListener('touchstart',e=>{initial=e.touches[0]},{passive:true});
ride.addEventListener('touchend',e=>{
 if(!initial)return;
 const dx=e.changedTouches[0].clientX-initial.clientX,dy=e.changedTouches[0].clientY-initial.clientY;
 if(Math.abs(dx)>56&&Math.abs(dx)>Math.abs(dy)*2)seekShot((showing+(dx<0?1:2))%3);initial=null
},{passive:true});
selectShot(0);
// A local, illustrative app journey that plays by itself, like a video, while it is on screen.
// No account, dispatch or payment requests. A tap skips to the next step. With reduced motion it waits for taps.
const device=one('.device'),destination=one('#destination'),tryRide=one('#tryRide'),mapLine=one('#tripPath'),dot=one('#cabDot'),demoState=one('#demoState'),fareRow=one('.fare'),fareLabel=one('#fareLabel'),fareAmount=one('#fareAmount'),pauseDemo=one('#pauseDemo');
const routes=[
 {trip:'M150 188L110 102 172 71 161 44',end:'161 44',fare:'£37.41',mins:5},
 {trip:'M150 188L110 102 75 119',end:'75 119',fare:'£30.04',mins:3}
];
const approach='M276 126L225 149 150 188';
const steps=[
 {name:'Where to?',verb:'See your price',ms:2100},
 {name:'Your full price',verb:'Book this ride',ms:2700},
 {name:'Driver on the way',verb:'Tracking live',ms:4600},
 {name:'Your ride is here',verb:'Start the ride',ms:2000},
 {name:'On the way',verb:'Trip in progress',ms:5000},
 {name:'You’ve arrived',verb:'Done',ms:2800}
];
let demoStep=0,trackFrame,demoTimer,began=0,played=0,seen=false,paused=false,choosing=false,lineLength=0;
const driving=()=>demoStep===2||demoStep===4;
function draw(t){
 const p=mapLine.getPointAtLength(lineLength*t),next=mapLine.getPointAtLength(lineLength*t+2);
 const angle=t===1?0:90+Math.atan2(next.y-p.y,next.x-p.x)*180/Math.PI;
 dot.setAttribute('transform','translate('+p.x+' '+p.y+') rotate('+angle+')')
}
function setText(el,text){if(el.textContent!==text)el.textContent=text}
function minutesLeft(frac){
 const mins=Math.ceil((demoStep===2?4:routes[destination.selectedIndex].mins)*(1-frac));
 setText(fareAmount,mins>0?mins+' min':'Now')
}
function hold(){
 clearTimeout(demoTimer);cancelAnimationFrame(trackFrame);tryRide.classList.remove('tap');
 if(began)played+=performance.now()-began;
 began=0
}
function nextStep(){
 if(demoStep===5)destination.selectedIndex=1-destination.selectedIndex;
 demo((demoStep+1)%6)
}
function play(){
 hold();
 if(!seen||document.hidden||paused||choosing||(reduced.matches&&!driving()))return;
 const length=steps[demoStep].ms;
 began=performance.now();
 if(driving()){
  const start=began-played;
  const move=now=>{
   const frac=clamp((now-start)/length);
   if(!reduced.matches)draw(smooth(0,1,frac));
   minutesLeft(frac);
   if(frac<1)trackFrame=requestAnimationFrame(move);else nextStep()
  };
  trackFrame=requestAnimationFrame(move)
 }else demoTimer=setTimeout(()=>{
  tryRide.classList.add('tap');
  demoTimer=setTimeout(nextStep,380)
 },Math.max(0,length-380-played))
}
function demo(n){
 hold();demoStep=n;played=0;
 const route=routes[destination.selectedIndex],step=steps[n],pickup=n===2;
 device.classList.toggle('engaged',n>0||!reduced.matches);
 setText(demoState,step.name);
 setText(fareLabel,['Sample journey','No surge pricing','Arrives in','Full price','Arriving in','Total'][n]);
 setText(tryRide,step.verb);
 destination.disabled=n>1;
 mapLine.setAttribute('d',pickup?approach:route.trip);
 lineLength=mapLine.getTotalLength();
 one('#destDot').setAttribute('transform','translate('+(pickup?'150 188':route.end)+')');
 if(driving())minutesLeft(0);else setText(fareAmount,n?route.fare:'Urus');
 draw(n===5?1:0);
 if(!reduced.matches&&seen&&demoState.animate){
  [demoState,fareRow].forEach(el=>el.animate([{opacity:0,transform:'translateY(.35em)'},{opacity:1,transform:'none'}],{duration:380,easing:'cubic-bezier(.23,1,.32,1)'}));
  if(n===1||n===2)mapLine.animate([{strokeDasharray:lineLength,strokeDashoffset:lineLength},{strokeDasharray:lineLength,strokeDashoffset:0}],{duration:900,easing:'ease-out'})
 }
 play()
}
function setPaused(on){
 paused=on;pauseDemo.textContent=on?'Play demo':'Pause demo';
 // Read steps out only when somebody is stepping through, never on every loop.
 demoState.setAttribute('aria-live',on||reduced.matches?'polite':'off')
}
destination.addEventListener('focus',()=>{choosing=true;play()});
destination.addEventListener('blur',()=>{choosing=false;play()});
destination.addEventListener('change',()=>{choosing=false;demo(1)});
tryRide.addEventListener('click',()=>{setPaused(false);nextStep()});
pauseDemo.addEventListener('click',()=>{setPaused(!paused);play()});
document.addEventListener('visibilitychange',play);
function motionChoice(){pauseDemo.hidden=reduced.matches;setPaused(false);demo(demoStep)}
reduced.addEventListener('change',motionChoice);
motionChoice();
if('IntersectionObserver' in window)new IntersectionObserver(entries=>{seen=entries[entries.length-1].isIntersecting;play()},{threshold:.4}).observe(device);
else{seen=true;play()}
let ready=[];
many('[data-platform]').forEach(tag=>{
 const id=tag.dataset.platform,url=storeLinks[id]; if(!url)return;
 const u=new URL(url);
 if(u.protocol!=='https:'||u.hostname!==(id==='ios'?'apps.apple.com':'play.google.com'))return;
 const a=document.createElement('a');a.href=u.href;a.rel='noopener';a.innerHTML=tag.innerHTML;tag.replaceWith(a);ready.push(id)
});
if(ready.length){ one('#availability').textContent=ready.length===2?'Download Supercar Taxi':(ready[0]==='ios'?'Available on iOS. Android coming soon.':'Available on Android. iOS coming soon.');many('[data-platform]').forEach(el=>el.hidden=true)}
if('IntersectionObserver' in window)new IntersectionObserver(entries=>{app.classList.toggle('on',entries[0].isIntersecting)}).observe(app);
reduced.addEventListener('change',dimensions);
// Ignore iOS toolbar changes that leave the small viewport unchanged.
if('ResizeObserver' in window){
 const sizes=new ResizeObserver(dimensions);
 [header,stage,track,ride].forEach(el=>sizes.observe(el))
}else window.addEventListener('resize',dimensions);
window.addEventListener('scroll',schedule,{passive:true});
window.addEventListener('pageshow',dimensions);
dimensions();
