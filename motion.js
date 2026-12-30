/* The app landing page never takes bookings. Set these to the official product pages at launch. */
const storeLinks = {ios:"", android:""};
const one=s=>document.querySelector(s), many=s=>Array.from(document.querySelectorAll(s));
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b));
function smooth(a,b,t){const k=clamp((t-a)/(b-a)); return k*k*(3-2*k)}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const app=one('#app'),home=one('#top'),journey=one('#journey'),events=one('#events');
const nav=many('#navigation a');
const path=one('#route'),taxi=one('#taxi'),travel=one('#travel');
const length=path.getTotalLength();

travel.style.strokeDasharray=length;
// Look along a short arc in both directions so the car steers into turns
// and keeps its bearing when it stops at the destination.
function followRoad(icon,road,distance,span,scale=1){
 const point=road.getPointAtLength(distance);
 const from=road.getPointAtLength(Math.max(0,distance-span));
 const to=road.getPointAtLength(distance+span);
 const heading=90+Math.atan2(to.y-from.y,to.x-from.x)*180/Math.PI;
 icon.setAttribute('transform','translate('+point.x+' '+point.y+') rotate('+heading+') scale('+scale+')');
}
function position(t){
 const dist=t*length;
 travel.style.strokeDashoffset=length-dist;
 followRoad(taxi,path,dist,12,1.25);
}
let routeFrame;
// Hide the words until their animation starts, so they never show, vanish and fade in again.
journey.classList.add('armed');
new IntersectionObserver(([entry])=>{
 if(entry.intersectionRatio<.28){
  if(!entry.isIntersecting){journey.classList.remove('playing');cancelAnimationFrame(routeFrame)}
  return;
 }
 if(journey.classList.contains('playing'))return;
 journey.classList.add('playing');
 const start=performance.now();
 function drive(now){
  const t=reduced.matches?1:smooth(0,5700,now-start);
  position(t);
  if(t<1)routeFrame=requestAnimationFrame(drive)
 }
 drive(start);
},{threshold:[0,.28]}).observe(journey);
position(reduced.matches?1:0);

const stage=one('.eventStage'),scenes=many('.gallery figure'),tabs=many('.eventList button'),progress=one('.eventNav output');
const sections=[home,journey,events,app];
let frame,selected=-1,section=-1;
const number=i=>String(i).padStart(2,'0');
function markScene(index){
 selected=index;
 one('.eventArrow:first-child').setAttribute('aria-label',index===0?'Back to One Tap':'Previous event');
 one('.eventArrow:last-child').setAttribute('aria-label',index===scenes.length-1?'Continue to The App':'Next event');
 progress.textContent=number(index+1)+' / '+number(scenes.length);
 tabs.forEach((button,i)=>{
  button.setAttribute('aria-current',String(i===index));
  scenes[i].setAttribute('aria-hidden',String(i!==index));
 });
}
function update(){
 frame=0;
 const current=sections.reduce((n,el,i)=>el.getBoundingClientRect().top<=innerHeight*.4?i:n,0);
 if(section!==current){
  section=current;
  nav.forEach((a,i)=>{a.classList.toggle('active',i===current);if(i===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
 }
 if(reduced.matches)return;
 const box=events.getBoundingClientRect();
 if(box.bottom<0||box.top>innerHeight)return;
 // A short dissolve around each boundary keeps both shots visible during a slow swipe.
 const at=clamp(-box.top/Math.max(1,box.height-stage.offsetHeight))*scenes.length;
 const index=Math.min(scenes.length-1,Math.floor(at));
 scenes.forEach((el,i)=>{
  const u=at-i;
  const incoming=i===0?1:smooth(-.18,.18,u);
  const alpha=u>=1.18&&i<scenes.length-1?0:incoming;
  el.style.opacity=alpha;
  if(alpha===0)return;
  el.firstElementChild.style.transform='scale('+(1+.036*clamp((u+.18)/1.36))+')';
  const title=el.lastElementChild;
  // Keep the title readable if a visitor stops exactly between two photographs.
  title.style.visibility=i===index?'visible':'hidden';
  title.style.transform='translateY('+(8-16*clamp(u))+'px)';
 });
 if(index!==selected)markScene(index);
}
function queue(){if(!frame)frame=requestAnimationFrame(update)}
// While the page is still gliding, count from where it is going, so quick taps on the arrows all register.
let heading=-1,settled;
function headFor(i){heading=i;clearTimeout(settled);settled=setTimeout(arrive,600)}
function arrive(){heading=-1}
window.addEventListener('scroll',()=>{if(heading<0)return;clearTimeout(settled);settled=setTimeout(arrive,160)},{passive:true});
for(const event of ['wheel','touchmove'])window.addEventListener(event,arrive,{passive:true});
function showScene(i){
 i=clamp(i,0,scenes.length-1);
 headFor(i);
 const span=events.offsetHeight-stage.offsetHeight;
 scrollTo({top:events.offsetTop+(i+.45)*span/scenes.length,behavior:'smooth'})
}
tabs.forEach((button,i)=>{
 button.addEventListener('click',()=>showScene(i));
 button.addEventListener('keydown',event=>{
  const jump={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:tabs.length-1}[event.key];
  if(jump===undefined)return;
  event.preventDefault();
  tabs[clamp(jump,0,tabs.length-1)].focus({preventScroll:true});
  showScene(jump);
 });
});
many('.eventArrow').forEach((button,i)=>button.addEventListener('click',()=>{
 const index=(heading<0?selected:heading)+(i===0?-1:1);
 headFor(clamp(index,0,scenes.length-1));
 if(index===scenes.length)app.scrollIntoView({behavior:'smooth'});
 else if(index<0)journey.scrollIntoView({behavior:'smooth'});
 else showScene(index);
}));
for(const event of ['scroll','resize','pageshow'])window.addEventListener(event,queue,{passive:true});
reduced.addEventListener('change',()=>{selected=-1;scenes.forEach(el=>{el.removeAttribute('aria-hidden');for(const node of [el,...el.children])node.removeAttribute('style')});queue()});
if(location.hash==='#occasions')location.replace('#events');
if(location.hash==='#ride')location.replace('#top');
update();
// A local, illustrative app journey that plays by itself, like a video, while it is on screen.
// No account, dispatch or payment requests. A tap skips to the next step. With reduced motion it waits for taps.
const device=one('.device'),destination=one('#destination'),tryRide=one('#tryRide'),mapLine=one('#tripPath'),dot=one('#cabDot'),demoState=one('#demoState'),fareRow=one('.fare'),fareLabel=one('#fareLabel'),fareAmount=one('#fareAmount'),pauseDemo=one('#pauseDemo');
const routes=[
 {trip:'M150 188L115 113Q110 102 121 96.5L161 76.5Q172 71 167.5 60L161 44',end:'161 44',fare:'£37.41',mins:5},
 {trip:'M150 188L115 113Q110 102 99 107.4L75 119',end:'75 119',fare:'£30.04',mins:3}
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
 followRoad(dot,mapLine,lineLength*t,9);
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
 dot.style.opacity=n<2?'0':'1';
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
