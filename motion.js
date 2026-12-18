/* The app landing page never takes bookings. Set these to the official product pages at launch. */
const storeLinks = {ios:"", android:""};
const one=s=>document.querySelector(s), many=s=>Array.from(document.querySelectorAll(s));
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b));
function smooth(a,b,t){const k=clamp((t-a)/(b-a)); return k*k*(3-2*k)}
const start=.136, bodyStart=.635, finish=.963;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const stage=one('.stage'),track=one('.track'),header=one('#head'),intro=one('.intro'),ink=one('.heroInk'),ctrl=one('.controls');
const progress=one('#progress'),road=one('#road'),driven=one('.driven'),rider=one('.rider');
const scrub=one('.scrub'),region=one('.region'),scrollHint=one('.scroll');
const title=one('#phase'),art=one('.assemblyArt'),canvas=one('#parts'),ctx=canvas.getContext('2d',{alpha:true});
const bodyShell=one('.bodyShell'),panelBox=one('.panels'),beams=many('.beam');let completed=one('.complete');
const story=one('.rideStory'),detail=one('#detail'),rideSteps=[["It starts with a tap.","Your destination. Your fixed fare."],["Anticipation builds.","Watch your ride approach in real time."],["Your ride has arrived.","Cardiff Bay · Your driver is outside."]];
const nav=many('nav a'),ride=one('#ride'),app=one('#app'),shots=many('.shots picture'),buttons=many('.selectShots button');
const sideSprings=many('.coil img'),meta=one('meta[name="theme-color"]');
let span,rideTop,appTop,mode='',queued=false;
const rideStage=one('.rideStage');
let viewHeight,headHeight,gallerySpan;
function dimensions(){
 const w=stage.clientWidth,h=stage.clientHeight;
 viewHeight=h;headHeight=header.offsetHeight;
 span=track.offsetHeight-h;rideTop=ride.offsetTop;appTop=app.offsetTop;
 gallerySpan=Math.max(1,ride.offsetHeight-rideStage.offsetHeight);
 fitStreet(w,h);
 one('#journey').style.top=(start*span)+'px';
 lastY=lastScene=lastGallery=-1;smoothY=targetY=scrollY;render(smoothY)
}
// Pre-rendered panel materials share the same coordinates as the rolling chassis.
const layers=[{"a":0.617,"b":0.799,"x":-0.03,"y":-0.405,"tilt":-3,"yaw":8},{"a":0.659,"b":0.835,"x":0.205,"y":-0.16,"tilt":6,"yaw":-17},{"a":0.688,"b":0.854,"x":0.22,"y":0.13,"tilt":-6,"yaw":20},{"a":0.667,"b":0.875,"x":0.167,"y":0.2,"tilt":7,"yaw":25},{"a":0.714,"b":0.888,"x":-0.115,"y":-0.183,"tilt":-7,"yaw":-16},{"a":0.736,"b":0.906,"x":-0.202,"y":0.073,"tilt":-4,"yaw":16},{"a":0.737,"b":0.914,"x":-0.117,"y":-0.267,"tilt":-9,"yaw":15}];
const panels=many('.part').map((el,i)=>({...layers[i],el}));
const atlas=one('.atlas'),chart=one('#chart'),way=one('#bayRoute'),driver=one('#driverMarker');
const drive=one('.drive'),street=one('#street'),surface=street.getContext('2d'),sky=one('.skyline');
const reflection=one('.wetLight');
// Cache the route at rest. No SVG geometry or element sizes are queried in scroll handlers.
function sample(path,count){
 const length=path.getTotalLength();
 const points=Array.from({length:count+1},(_,i)=>path.getPointAtLength(length*i/count));
 return {length,points}
}
const trackPoints=sample(road,500).points,bay=sample(way,220);
const trackMotion=bay.points.map((p,i)=>{
 const q=bay.points[Math.max(0,i-1)];
 return 'translate('+p.x+' '+p.y+') rotate('+(i===0?85:Math.atan2(p.y-q.y,p.x-q.x)*180/Math.PI+90)+')'
});
way.style.strokeDasharray=bay.length;
const sparks=new Map();
function glowTexture(colour){
 if(sparks.has(colour))return sparks.get(colour);
 const tile=document.createElement('canvas');tile.width=tile.height=64;
 const c=tile.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,colour);g.addColorStop(1,'rgba(255,114,26,0)');
 c.fillStyle=g;c.fillRect(0,0,64,64);sparks.set(colour,tile);return tile
}
let roadW=0,roadH=0,previousTravel=-1;
function fitStreet(w,h){
 if(w===roadW&&h===roadH)return;
 roadW=w;roadH=h;previousTravel=-1;
 const scale=Math.min(1,900/w,880/h);
 street.width=Math.round(w*scale);street.height=Math.round(h*.72*scale);
 surface.setTransform(scale,0,0,scale,0,-h*.28*scale)
}
// Project dashed lane edges and street-light highlights into the approaching camera.
function streetView(travel){
 const w=roadW,h=roadH,c=surface,vy=.452*h,vx=w*(.63+.048*travel);
 const spanX=Math.min(w,h*1.36),distance=travel*41;
 c.clearRect(0,0,w,h);
 function ground(x,z){
  return [vx+x*spanX/z,vy+h*1.40/z]
 }
 function stripe(x,z,length,thickness,paint){
  const back=z+length;
  if(back<2.44||z>48)return;
  z=Math.max(2.44,z);
  c.beginPath();c.moveTo(...ground(x,z));c.lineTo(...ground(x+thickness,z));c.lineTo(...ground(x+thickness,back));c.lineTo(...ground(x,back));c.closePath();c.fillStyle=paint;c.fill()
 }
 function glint(x,y,rx,ry,colour){
  c.drawImage(glowTexture(colour),x-rx,y-ry,2*rx,2*ry)
 }
 for(let j=0;j<19;j++){
  const z=j*5.8-distance;
  stripe(-1.56,z,2.35,.072,'rgba(252,233,208,.30)');
  stripe(.94,z,2.35,.056,'rgba(252,233,208,.19)');
 }
 stripe(1.98,2.4,38,.054,'#ffaf454a');
 stripe(2.09,2.4,38,.026,'#ffaf4533');
 for(let j=11;j>=0;j--){
  const z=j*8.2+2-distance;
  if(z<2.3||z>52)continue;
  for(const side of [-1,1]){
   const [x,y]=ground(side===-1?-4:3,z);
   if(x<-.15*w||x>w*1.14)continue;
   const amp=h/z;
   glint(x,y+amp*.49,amp*.27,amp*1.38,'rgba(255,123,34,.25)');
   glint(x,y+amp*.47,amp*.05,amp*.91,'rgba(255,198,88,.32)');
   glint(x,vy-amp*.72,amp*.38,amp*.36,'rgba(255,135,43,.27)');
   glint(x,vy-amp*.72,amp*.09,amp*.085,'rgba(255,237,183,.76)')
  }
 }
}
let mapIndex=-1,lastScene=-1;
function paintApproach(t){
 const ease=reduced.matches,z=ease?+(t>.29):smooth(.24,.333,t);
 atlas.style.opacity=1-z;atlas.style.visibility=z===1?'hidden':'visible';
 drive.style.opacity=z;drive.style.visibility=z===0?'hidden':'visible';
 if(z<1){
  const step=ease?1:smooth(.107,.28,t);
  const i=Math.round(step*220);
  if(mapIndex!==i){
   driver.setAttribute('transform',trackMotion[i]);
   way.style.strokeDashoffset=(1-i/220)*bay.length;mapIndex=i
  }
  chart.style.transform='translate3d('+(-50-14.78*z)+'%,'+(-50-17.14*z)+'%,0) scale('+(1+1.13*z*z)+')';
 }
 if(z>0){
  const driveTime=clamp((t-.276)/.681);
  const travel=ease?.55:1-Math.pow(1-driveTime,1.56);
  if(travel!==previousTravel){
   sky.style.transform='translate3d('+(-2.7+travel*5.9)+'%,0,0) scale('+(1.12+.2*travel)+')';
   streetView(travel);previousTravel=travel
  }
 }
 art.style.opacity=smooth(.284,.352,t);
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
  // Keep only the three nearby sheets and the single last pose.
  if(decoded.size>4){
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
 for(const n of [k,k+dir,8,k-dir]){
  if(busy.size>=2)break;
  if(n<0||n>8||busy.has(n)||decoded.has(n)||bad.has(n))continue;
  loadSheet(n)
 }
}
function activate(){
 if(started)return;
 started=true;
 pump();
 for(const k of [8,2,3,4,5,6,7])bufferSheet(k)
}
if(!navigator.connection?.saveData&&!reduced.matches){
 if(document.readyState==='complete')activate();else window.addEventListener('load',activate,{once:true})
}
function animation(t){
 const scene=reduced.matches?(t>.93?1:Math.round(t*15)/15):t;
 paintApproach(scene);
 const next=Math.round(last*clamp((scene-.32)/(bodyStart-.32)));
 if(next!==wanted){dir=next>wanted?1:-1;wanted=next;paint();pump()}

 const step=scene<.375?0:scene<.917?1:2;
 const [heading,description]=rideSteps[step];
 if(title.textContent!==heading){
   title.textContent=heading;
   detail.textContent=description;
   title.style.color=step===2?'#ff773d':'';
   if(!reduced.matches&&story.animate)story.animate([{opacity:.45},{opacity:1}],{duration:210,easing:'ease-out'});
 }
 if(scene<.275){bodyShell.style.visibility='hidden';return}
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
 header.className=mode==='journey'||mode==='ride'?'night':mode==='app'?'solid':'';
 nav.forEach(n=>n.classList.toggle('active',n.hash==='#'+next));
 meta.content=next==='app'?'#111112':'#0a0a0a';
}
const assembly=one('.assembly'),shotWrap=one('.shots');
let prevDark=null,prevHidden=null,prevVal=-1,prevOut=-1,lastY=-1,lastGallery=-1;
function render(y){
 if(y===lastY)return;
 lastY=y;
 const t=clamp(y/span),out=smooth(0,.13,t),dark=out>.102;
 if(y>2&&!started)activate();
 if(y<rideTop){
  if(out!==prevOut){
   intro.style.visibility=out>=1?'hidden':'visible';
   if(out<1){
    intro.style.transform='translate3d(0,'+(-100*out)+'%,0)';
    ink.style.transform='translate3d(0,'+(12*out)+'%,0)';
    sideSprings.forEach((e,k)=>{e.style.transform='translateX('+((k?1:-1)*18*out)+'%) rotate('+((k?-1:1)*18*out)+'deg)'})
   }
   prevOut=out
  }
  if(prevDark!==dark){
   ctrl.classList.toggle('dark',dark);
   scrollHint.hidden=region.hidden=dark;scrub.hidden=!dark;prevDark=dark
  }
  if(prevHidden!==(out<.5)){
   prevHidden=out<.5;assembly.setAttribute('aria-hidden',String(prevHidden))
  }
  const val=Math.round(clamp((t-start)/(finish-start))*1000);
  if(val!==prevVal){
   progress.value=val;
   const p=trackPoints[Math.round(val/2)];
   rider.style.left=p.x/3.6+'%';rider.style.top=p.y+'px';
   driven.style.strokeDashoffset=1-val/1000;
   progress.setAttribute('aria-valuetext',val<200?'Leaving Cardiff Central':val<955?'On the way':'At your pick-up');
   prevVal=val
  }
  if(t!==lastScene){animation(t);lastScene=t}
 }
 if(y>=rideTop-viewHeight*1.1&&y<=appTop+viewHeight)cinema(y);
 setTheme(y>=appTop-headHeight*.53?'app':y>=rideTop-viewHeight*.28?'ride':out>=.91?'journey':'intro');
}
// Inertial scroll smoothing: ease the rendered position toward the real scroll
// position every frame so wheel/trackpad steps flow smoothly instead of jumping.
let targetY=scrollY,smoothY=targetY,ticking=false;
const EASE=0.16;
function frame(){
 const diff=targetY-smoothY;
 if(reduced.matches||Math.abs(diff)<0.5){smoothY=targetY;ticking=false;render(smoothY);return}
 smoothY+=diff*EASE;
 render(smoothY);
 requestAnimationFrame(frame)
}
function schedule(){targetY=scrollY;if(!ticking){ticking=true;requestAnimationFrame(frame)}}
function go(position,soft=false){
 window.scrollTo({top:Math.max(0,position),behavior:soft&&!reduced.matches?'smooth':'instant'})
}
progress.addEventListener('input',()=>{go((start+(finish-start)*Number(progress.value)/1000)*span)});
many('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
 if(e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
 e.preventDefault();
 const node=one(a.hash==='#download'?'#app':a.hash);
 const y=a.hash==='#journey'?span*start:node.getBoundingClientRect().top+scrollY;
 go(y,Math.abs(y-scrollY)<innerHeight*1.8);
 if(a.classList.contains('skip')){node.tabIndex=-1;node.focus({preventScroll:true})}
}));
const captions=[
 ['Cardiff Bay','Beyond','<em>ordinary.</em>','We vet every car and driver before they join Lambo Taxi.'],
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
function seekShot(i){
 if(reduced.matches){selectShot(i);cinema(scrollY);return}
 const length=gallerySpan;
 go(rideTop+length*[.035,.48,.878][i],true)
}
buttons.forEach((btn,i)=>btn.addEventListener('click',()=>seekShot(i)));
let initial;
ride.addEventListener('touchstart',e=>{initial=e.touches[0]},{passive:true});
ride.addEventListener('touchend',e=>{
 if(!initial)return;
 const dx=e.changedTouches[0].clientX-initial.clientX,dy=e.changedTouches[0].clientY-initial.clientY;
 if(Math.abs(dx)>56&&Math.abs(dx)>Math.abs(dy)*2)seekShot((showing+(dx<0?1:2))%3);initial=null
},{passive:true});
selectShot(0);
// A local, illustrative app journey. No account, dispatch or payment requests.
const device=one('.device'),destination=one('#destination'),tryRide=one('#tryRide'),mapLine=one('#tripPath'),dot=one('#cabDot');
const routes=[
 {trip:'M150 188L110 102 172 71 161 44',end:'161 44',fare:'£24.00'},
 {trip:'M150 188L110 102 75 119',end:'75 119',fare:'£18.00'}
];
const approach='M276 126L225 149 150 188';
let demoStep=0,trackFrame;
function demo(n){
 demoStep=n;
 cancelAnimationFrame(trackFrame);
 const route=routes[destination.selectedIndex],pickup=n===2;
 const names=['Where to?','Your fixed fare','Driver on the way','Your ride is here','On the way','You’ve arrived'];
 const verbs=['See fixed fare','Preview booking','Skip to pick-up','Start demo ride','Skip to arrival','Try another journey'];
 const fees=['Sample journey','No surge pricing','Fixed fare','Fixed fare','Fixed fare','Demo payment'];
 device.classList.toggle('engaged',n>0);
 one('#demoState').textContent=names[n];
 one('#fareLabel').textContent=fees[n];
 one('#fareAmount').textContent=n?route.fare:'Urus';
 tryRide.textContent=verbs[n];
 destination.disabled=n>1;
 mapLine.setAttribute('d',pickup?approach:route.trip);
 one('#destDot').setAttribute('transform','translate('+(pickup?'150 188':route.end)+')');
 const length=mapLine.getTotalLength();
 function draw(t){
  const p=mapLine.getPointAtLength(length*t),next=mapLine.getPointAtLength(length*t+2);
  const angle=t===1?0:90+Math.atan2(next.y-p.y,next.x-p.x)*180/Math.PI;
  dot.setAttribute('transform','translate('+p.x+' '+p.y+') rotate('+angle+')')
 }
 draw(n===5?1:0);
 if(n===2||n===4){
  const start=performance.now(),duration=reduced.matches?2300:5000;
  function move(now){
   const frac=clamp((now-start)/duration);
   if(!reduced.matches)draw(smooth(0,1,frac));
   if(frac<1)trackFrame=requestAnimationFrame(move);else demo(n+1)
  }
  trackFrame=requestAnimationFrame(move)
 }
}
destination.addEventListener('change',()=>demo(demoStep));
tryRide.addEventListener('click',()=>demo((demoStep+1)%6));
demo(0);
let ready=[];
many('[data-platform]').forEach(tag=>{
 const id=tag.dataset.platform,url=storeLinks[id]; if(!url)return;
 const u=new URL(url);
 if(u.protocol!=='https:'||u.hostname!==(id==='ios'?'apps.apple.com':'play.google.com'))return;
 const a=document.createElement('a');a.href=u.href;a.rel='noopener';a.innerHTML=tag.innerHTML;tag.replaceWith(a);ready.push(id)
});
if(ready.length){ one('#availability').textContent=ready.length===2?'Download Lambo Taxi':(ready[0]==='ios'?'Available on iOS. Android coming soon.':'Available on Android. iOS coming soon.');many('[data-platform]').forEach(el=>el.hidden=true)}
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
