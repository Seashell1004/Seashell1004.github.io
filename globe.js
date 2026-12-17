const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),panel=document.querySelector('.person'),link=document.querySelector('#connector'),status=document.querySelector('#status');
let W,H,R,cx,cy,paintOffset=0,points=[],lon=30,lat=5,start=performance.now(),active=false,drag=null,moved=false,zoom=1,selected={lon:113.2644,lat:23.1291,name:'广州'},ready=false;const rad=Math.PI/180,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const atlas = document.querySelector('.atlas');
const siteScroll=document.getElementById('site-scroll');
const track=document.querySelector('.scene-track');
const scene=track.querySelector('.scene');
const projection=scene.querySelector('.projection');
const opening=scene.querySelector('.opening');
const defaults={
  anchorX:.29, anchorY:.54, density:12.45, height:.04,
  titleShade:false, outline:false, graticule:false,
  startScale:1.88, scale:1.88, travel:1, curve:'smooth', snap:true, globeLag:100,
  shape:'cone', sharpness:9.5, twinkle:true, twinkleMode:'independent',
  twinklePeriod:4, twinkleStrength:.72, width:2, x:.4, y:.75
};
let settings={...defaults};
const phoneGlobe = matchMedia('(max-width: 700px), (max-width: 950px) and (pointer: coarse)');
const stackedGlobe = matchMedia('(max-width: 760px)');
const mix=(a,b,t)=>a+(b-a)*t;
let compact, progress=0, visibleHeight, pinX, pinY, travel=0, lastScroll=-1;
let pageProgress=0, cameraVelocity=0;
function scrollCurve(t) {
  if (settings.curve==='linear') return t;
  if (settings.curve==='out') return 1-(1-t)**2;
  if (settings.curve==='in') return t*t;
  // Leave room for the native scroll easing.
  return mix(t,ease(t),.35);
}

// A sticky, compact scene supplies the end frame. Its canvas extends to the
// full viewport and is clipped at the rising work section, never resampled.
function layout() {
  const phone=stackedGlobe.matches;
  const space=H-compact.height;
  const distance=reduced ? space : Math.round(space*settings.travel);
  if (distance!==travel) {
    travel=distance;
    siteScroll.style.setProperty('--travel',travel+'px');
  }
  const position=reduced ? 0 : clamp(siteScroll.scrollTop,0,travel);
  const firstLayout=lastScroll<0;
  lastScroll=position;
  pageProgress=travel ? scrollCurve(position/travel) : 1;
  const p=pageProgress;
  const extra=Math.min(space,travel-position);
  visibleHeight=compact.height+extra;
  if (firstLayout || !ready || reduced || !settings.globeLag) {
    progress=p;
    cameraVelocity=0;
  }
  positionGlobe(progress);
  const css=scene.style;
  css.setProperty('--extra',extra+'px');
  css.setProperty('--trim',H-visibleHeight+'px');
  css.setProperty('--scene-visible',visibleHeight+'px');
  css.setProperty('--title-size',1+(phone ? .08:.12)*(1-p));
  const titleShift=Math.min(extra*.38,space*(phone ? .09 : .2)*(1-p));
  css.setProperty('--title-shift',titleShift+'px');
  compact.titleTop=compact.textTop+titleShift;
  compact.titleBottom=compact.textBottom+titleShift;
  css.setProperty('--portrait-shift',Math.min(extra*.9,space*(phone ? .62:.52)*(1-p))+'px');

}

function positionGlobe(p) {
  const previous=active ? arrivalRotation() : null;
  const phone=stackedGlobe.matches;
  const space=H-compact.height;
  progress=p;
  const rest=compact.mapHeight;
  const width=compact.mapWidth;
  const radius=Math.min(rest*.685,width*(phone ? .435:.35));
  const startRadius=phone ? Math.min(W*.99,H*.65) : Math.max(W*.53,H*.74)*defaults.startScale;
  const startX=W*(phone ? .24:.15);
  const startY=startRadius+(phone ? compact.top+space*.1+8 : H*.06);
  const finishX=compact.left+width*(phone ? .485:.40);
  const finishY=compact.top+Math.max(rest*.54,radius+rest*.065);
  const targetX=width<450 ? .57 : width<600 ? .72 : .86;
  const ax=W*((phone ? .17 : .42)+settings.anchorX-defaults.anchorX);
  const ay=H*((phone ? .71 : .64)+settings.anchorY-defaults.anchorY);
  const bx=compact.left+width*settings.anchorX*targetX;
  const by=compact.top+rest*settings.anchorY;
  pinX=mix(ax,bx,p);
  // Keep the default marker above the rising gallery even on a fast swipe.
  // Custom anchor positions remain unconstrained once the camera settles.
  pinY=Math.min(mix(ay,by,p),Math.max(visibleHeight-22,mix(ay,by,pageProgress)));
  // Zoom about the marker so that changing the opening scale cannot
  // push the entire horizon below the bottom of the viewport.
  const startZoom=settings.startScale/defaults.startScale;
  const endZoom=settings.scale/defaults.scale;
  R=mix(startRadius*startZoom,radius*endZoom,p);
  cx=mix(mix(ax,startX,startZoom),mix(bx,finishX,endZoom),p)+mix(W,width,p)*(settings.x-defaults.x);
  cy=mix(mix(ay,startY,startZoom),mix(by,finishY,endZoom),p)+mix(H,rest,p)*(settings.y-defaults.y);
  if (previous) {
    // Preserve any manual rotation as an offset from the camera's path.
    const next=arrivalRotation();
    lon+=next.lon-previous.lon;
    lat+=next.lat-previous.lat;
    targetLon+=next.lon-previous.lon;
    targetLat+=next.lat-previous.lat;
  }
}

// A critically damped camera follows the live page target. The analytic
// step uses seconds, so a reversal keeps its velocity at any refresh rate.
function followPage(dt) {
  if (progress===pageProgress && !cameraVelocity) return;
  if (!dt || reduced || !settings.globeLag) {
    cameraVelocity=0;
    positionGlobe(pageProgress);
    return;
  }
  const omega=2000/settings.globeLag;
  const offset=progress-pageProgress;
  const slope=cameraVelocity+omega*offset;
  const decay=Math.exp(-omega*dt);
  const remaining=(offset+slope*dt)*decay;
  cameraVelocity=(cameraVelocity-omega*slope*dt)*decay;
  if (Math.abs(remaining)<.0001 && Math.abs(cameraVelocity)<.003) {
    cameraVelocity=0;
    positionGlobe(pageProgress);
  } else {
    positionGlobe(pageProgress+remaining);
  }
}

function resize(){
  const sceneRect=scene.getBoundingClientRect(), box=atlas.getBoundingClientRect();
  const headerHeight=document.querySelector('header').getBoundingClientRect().height;
  compact={height:sceneRect.height, mapWidth:box.width, mapHeight:box.height,
    left:box.left-siteScroll.getBoundingClientRect().left, top:box.top-sceneRect.top};
  W=siteScroll.clientWidth;
  compact.textTop=opening.offsetTop+16;
  compact.textBottom=opening.offsetTop+opening.offsetHeight-26;
  compact.textRight=Math.min(W*.41,opening.offsetLeft+opening.offsetWidth);
  H=Math.max(compact.height+90,siteScroll.clientHeight-headerHeight);
  paintOffset=stackedGlobe.matches ? 0 : headerHeight;
  projection.style.setProperty('--full-height',H+'px');
  const d=Math.min(devicePixelRatio,2);
  const w=Math.round(W*d),h=Math.round((H+paintOffset)*d);
  if(canvas.width!==w || canvas.height!==h){
    canvas.width=w;
    canvas.height=h;
    ctx.setTransform(d,0,0,d,0,paintOffset*d);
  }
  layout();
}
// The page tracks native scroll immediately. Only the globe eases behind it.
siteScroll.addEventListener('scroll',()=>{
  if (!reduced && clamp(siteScroll.scrollTop,0,travel)!==lastScroll) layout();
},{passive:true});
// A mouse notch can otherwise jump across most of the camera move in
// one frame. At either endpoint, let the browser smoothly scroll the
// whole step. Continuous, fine or diagonal input stays native.
let lastWheelTime=-Infinity, notchTarget=null;
siteScroll.addEventListener('scrollend',()=>{notchTarget=null;});
siteScroll.addEventListener('wheel',event=>{
  const gap=event.timeStamp-lastWheelTime;
  lastWheelTime=event.timeStamp;
  if (!settings.snap || reduced || !event.cancelable || event.defaultPrevented ||
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.deltaX ||
      event.target.closest('.home-settings, .work-settings, .controls, select, input, dialog')) return;
  const dy=event.deltaY;
  const amount=Math.abs(dy);
  const y=siteScroll.scrollTop;
  if (!amount || y>travel+1 || y<0 || canvas.classList.contains('exploring')) return;
  // WheelEvent doesn't expose the device. Only infer a notch from a
  // large, whole-pixel step after a quiet interval, or line/page units.
  if (event.deltaMode===0 && (!Number.isInteger(amount*devicePixelRatio) ||
      amount<48 || amount>180)) {
    notchTarget=null;
    return;
  }
  const target=dy>0 ? travel : 0;
  const inFlight=notchTarget!==null && gap<400 && Math.abs(y-notchTarget)>1;
  if (!inFlight && (gap<160 || Math.abs(y-(travel-target))>1)) return;
  event.preventDefault();
  if (inFlight && target===notchTarget) return;
  notchTarget=target;
  siteScroll.scrollTo({top:target,behavior:'smooth'});
},{passive:false});
addEventListener('resize',resize);
resize();
function mountain(distance){const d=distance/settings.width;if(settings.shape==='gaussian')return Math.exp(-d*d*settings.sharpness);if(settings.shape==='cone')return Math.pow(Math.max(0,1-d),settings.sharpness);return Math.exp(-d*settings.sharpness)}

// Solve for a single geographical point at the interpolated screen position.
function arrivalRotation(){
 const x=(pinX-cx)/R,y=(cy-pinY)/R-settings.height;
 const z=Math.sqrt(Math.max(.001,1-x*x-y*y));
 const tilt=Math.asin(clamp(Math.sin(selected.lat*rad)/Math.hypot(y,z),-1,1))-Math.atan2(y,z);
 const delta=Math.atan2(x,z*Math.cos(tilt)-y*Math.sin(tilt));
 return {lon:selected.lon-delta/rad,lat:tilt/rad};
}
function project(lo,la){const a=(lo-lon)*rad,b=la*rad,t=lat*rad,x=Math.cos(b)*Math.sin(a),y=Math.sin(b)*Math.cos(t)-Math.cos(b)*Math.cos(a)*Math.sin(t),z=Math.sin(b)*Math.sin(t)+Math.cos(b)*Math.cos(a)*Math.cos(t);return {x:cx+x*R,y:cy-y*R,z}}
let warmup = false;
let prepared = new Float32Array();
let preparedKey = '';
const loadNotice = document.querySelector('#map-loading');
async function load() {
  const retry = document.querySelector('#retry');
  if (atlas.classList.contains('map-error')) {
    panel.inert=true;
    panel.classList.remove('unrolled');
  }
  atlas.classList.remove('map-error');
  retry.hidden = true;
  loadNotice.hidden = false;
  loadNotice.textContent = '正在准备地图…';
  let worker;
  try {
    const response = await fetch('world.json');
    if (!response.ok) throw Error('地图加载失败');
    const world = await response.json();
    worker = new Worker('globe-sampler.js');
    preparedKey = '';
    points = await new Promise((resolve, reject) => {
      worker.onmessage = event => resolve(event.data);
      worker.onerror = reject;
      worker.postMessage(world);
    });
    await document.fonts.ready;
    resize();
    ready = true;
    warmup = true;
    status.textContent = '拖动探索地图';
    scheduleGlobeFrame();
  } catch (error) {
    loadNotice.textContent = '地图加载失败';
    retry.hidden = false;
    atlas.classList.add('map-error');
    panel.inert = false;
    panel.setAttribute('aria-hidden','false');
    panel.classList.add('unrolled');
    status.textContent = '请重新加载';
  } finally {
    worker?.terminate();
  }
}

// Project meridians and parallels onto the visible hemisphere.
// The path is reusable while only the population dots are twinkling.
let gridPath, gridKey, rim, rimKey;
function drawSphere() {
  const strength=ease((progress-.8)/.2);
  if (!strength || (!settings.outline && !settings.graticule)) return;
  const geometry = [cx,cy,R].join('/');
  ctx.save();
  ctx.strokeStyle = themeLine;
  if (settings.outline) {
    const key = geometry + '/' + themeInk;
    if (key !== rimKey) {
      rimKey = key;
      rim = ctx.createRadialGradient(cx,cy,0,cx,cy,R);
      for (const [stop,alpha] of [[0,0],[.7,.018],[.92,.04],[.99,.08],[1,.21]]) {
        rim.addColorStop(stop,'rgba('+themeInk+','+alpha+')');
      }
    }
    ctx.beginPath();
    ctx.arc(cx,cy,R,0,Math.PI*2);
    ctx.globalAlpha = strength;
    ctx.fillStyle = rim;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.globalAlpha = .5*strength;
    ctx.stroke();
  }
  if (settings.graticule) {
    const key = geometry + '/' + lon + '/' + lat;
    if (key !== gridKey) {
      gridKey = key;
      gridPath = new Path2D();
      function line(meridian, fixed, limit) {
        let visible = false;
        for (let angle=-limit; angle<=limit; angle+=2) {
          const pt = meridian ? project(fixed,angle) : project(angle,fixed);
          if (pt.z >= 0) {
            if (visible) gridPath.lineTo(pt.x,pt.y);
            else gridPath.moveTo(pt.x,pt.y);
          }
          visible = pt.z >= 0;
        }
      }
      for (let l=-165; l<=180; l+=15) line(true,l,90);
      for (let l=-75; l<=75; l+=15) line(false,l,180);
    }
    ctx.globalAlpha = .1*strength;
    ctx.lineWidth = .8;
    ctx.stroke(gridPath);
  }
  ctx.restore();
}

// Sort the stable random weights once. Zoom changes only the length of the
// visible prefix, so every point retains its position and twinkle phase.
const buckets=1024, stride=10;
const bucketEnds=new Uint32Array(buckets);
function preparePoints() {
  const key=[selected.lon,selected.lat,settings.shape,settings.width,settings.sharpness].join('/');
  if (key===preparedKey) return;
  preparedKey=key;
  bucketEnds.fill(0);
  for(let i=2;i<points.length;i+=3) bucketEnds[Math.min(buckets-1,points[i]*buckets|0)]++;
  for(let i=1;i<buckets;i++) bucketEnds[i]+=bucketEnds[i-1];
  const cursor=bucketEnds.slice();
  const data=new Float32Array(points.length/3*stride);
  const homeCos=Math.cos(selected.lat*rad);
  for (let i=0; i<points.length; i+=3) {
    const lo=points[i], la=points[i+1], weight=points[i+2];
    let n=--cursor[Math.min(buckets-1,weight*buckets|0)]*stride;
    const dl=(lo-selected.lon+540)%360-180;
    const cosLat=Math.cos(la*rad);
    data[n++]=Math.sin(lo*rad)*cosLat;
    data[n++]=Math.cos(lo*rad)*cosLat;
    data[n++]=Math.sin(la*rad);
    data[n++]=mountain(Math.hypot(dl*homeCos,la-selected.lat));
    data[n++]=lo;
    data[n++]=la;
    data[n++]=weight;
    const id=weight*100000+lo*97+la*131;
    data[n++]=id;
    data[n++]=hash(id+3);
    data[n++]=.65+hash(id+7)*.9;
  }
  prepared=data;
}

function drawPoints(now, lift, densityFactor) {
  preparePoints();
  const limit=settings.density*densityFactor/23.25;
  const end=bucketEnds[Math.min(buckets-1,limit*buckets|0)]*stride;
  const softEdge=limit*.91;
  const a = Math.cos(lon*rad), b = Math.sin(lon*rad);
  const c = Math.cos(lat*rad), d = Math.sin(lat*rad);
  const veil=settings.titleShade ? .83*(1-ease((progress-.87)/.13)) : 0;
  const right=compact.textRight, bottom=compact.titleBottom, top=compact.titleTop;
  ctx.fillStyle = 'rgb('+themeInk+')';
  for (let i=0; i<end; i+=stride) {
    if(prepared[i+6]>limit)continue;
    const x = cx + R*(prepared[i]*a-prepared[i+1]*b);
    if (x<0 || x>W) continue;
    const depth = prepared[i+1]*a+prepared[i]*b;
    const z = prepared[i+2]*d+depth*c;
    if (z<0) continue;
    const y = cy-R*(prepared[i+2]*c-depth*d+prepared[i+3]*settings.height*lift);
    if (y < -paintOffset || y>visibleHeight) continue;
    const fade=prepared[i+6]>softEdge ? ease((limit-prepared[i+6])/(limit-softEdge)) : 1;
    // Dim only land behind the copy. Keep the marker and its leader crisp.
    let contrast=1;
    if(veil && x<right+110 && y<bottom+82){
      const dx=Math.max(0,x-right+36)/146;
      const dy=Math.max(0,top+15-y,y-bottom+15)/97;
      contrast-=veil*(1-ease(Math.min(1,dx+dy)));
    }
    ctx.globalAlpha=(.29+.61*z)*twinkleOpacity(prepared,i+4,now)*fade*contrast;
    const size=.65+z*.55;
    if(size<1.04){
      const half=size*.89;
      ctx.fillRect(x-half,y-half,half*2,half*2);
    }else{
      ctx.beginPath();
      ctx.arc(x,y,size,0,Math.PI*2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
function hash(value){const n=Math.sin(value*127.1+311.7)*43758.5453;return n-Math.floor(n)}
function twinkleOpacity(point,i,now){
 if(!settings.twinkle||reduced)return 1;
 const id=point[i+3],phase=point[i+4],speed=point[i+5];
 const clock=now/1000/settings.twinklePeriod*speed+phase*13;
 const tick=Math.floor(clock),fraction=clock-tick;
 let dim;
 switch(settings.twinkleMode){
 case 'wave':dim=.5+.5*Math.sin(now/1000*2*Math.PI/settings.twinklePeriod+point[i+2]*Math.PI*2+point[i]*.17+point[i+1]*.11);break;
 case 'step':dim=hash(id+tick*19);break;
 case 'random':{const a=hash(id+tick*19),b=hash(id+(tick+1)*19);dim=a+(b-a)*ease(fraction);break}
 case 'sparse':{const flash=hash(id+tick*19)>.82?Math.pow(Math.sin(Math.PI*fraction),4):0;dim=.85*(1-flash);break}
 default:dim=.5+.5*Math.sin(clock*2*Math.PI);
 }
 return 1-settings.twinkleStrength*dim;
}
let introductionOpen=true, restoreAfterExplore=false;
const coordinateButton=document.querySelector('.coordinate-toggle');
panel.inert=true;
function toggleIntroduction(open=!introductionOpen){
  introductionOpen=open;
  restoreAfterExplore=false;
  coordinateButton.setAttribute('aria-expanded',String(open));
}
document.querySelector('.window-close').onclick=()=>{toggleIntroduction(false);coordinateButton.focus()};coordinateButton.onclick=()=>toggleIntroduction();
document.querySelector('header nav').addEventListener('click', () => closeSettings());
let targetLon=lon,targetLat=lat,velocityLon=0,velocityLat=0,lastFrame=0,lastPointerTime=0;
let globeVisible = true;
let globeFrame = 0;

function scheduleGlobeFrame() {
  if (ready && globeVisible && !document.hidden && !globeFrame && !document.querySelector('#project-detail[open]')) {
    globeFrame = requestAnimationFrame(draw);
  }
}

function syncGlobePlayback() {
  if (globeVisible && !document.hidden) {
    scheduleGlobeFrame();
  } else {
    cancelAnimationFrame(globeFrame);
    globeFrame = 0;
    lastFrame = 0;
  }
}

new IntersectionObserver(([entry]) => {
  globeVisible = entry.isIntersecting;
  syncGlobePlayback();
}).observe(canvas);
document.addEventListener('visibilitychange', syncGlobePlayback);

function draw(now){globeFrame=0;const dt=Math.min((now-(lastFrame||now))/1000,.05);lastFrame=now;followPage(dt);if(active){if(!drag){targetLon+=velocityLon*dt;targetLat=clamp(targetLat+velocityLat*dt,-80,80);const decay=Math.exp(-6*dt);velocityLon*=decay;velocityLat*=decay;if(Math.abs(targetLat)>=80)velocityLat=0}const follow=reduced?1:1-Math.exp(-18*dt);lon+=(targetLon-lon)*follow;lat+=(targetLat-lat)*follow}ctx.clearRect(0,-paintOffset,W,H+paintOffset);if (warmup) start = now - (reduced ? 5000 : 0);
let t=(now-start)/1000;if(!active){const u=ease(t/1.65);const arrival=arrivalRotation();lon=30+(arrival.lon-30)*u;lat=5+(arrival.lat-5)*u}const lift=reduced?1:ease((t-1.56)/.78),reveal=reduced?1:ease((t-2.34)/.54);
drawSphere();
const target=project(selected.lon,selected.lat);const densityFactor = clamp((R / 1170) ** 1.72, .035, 1);
drawPoints(now,lift,densityFactor);
if (warmup) {
  warmup = false;
  loadNotice.hidden = true;
  start = performance.now() - (reduced ? 5000 : 0);
}
const py=target.y-R*settings.height*lift;const visible=target.z>0&&target.x>0&&target.x<W&&py>0&&py<visibleHeight;
if (visible) {
  // Clear a small gap so the marker remains legible even over dense land.
  ctx.save();
  ctx.globalCompositeOperation='destination-out';
  ctx.beginPath();
  ctx.arc(target.x,py,11,0,Math.PI*2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle=themeLine;
  ctx.lineWidth=1;
  ctx.beginPath();
  ctx.moveTo(target.x,target.y);
  ctx.lineTo(target.x,py);
  ctx.stroke();
  ctx.fillStyle=themeLine;
  ctx.beginPath();
  ctx.arc(target.x,py,4.6,0,Math.PI*2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(target.x,py,9,0,Math.PI*2);
  ctx.stroke();
}
coordinateButton.hidden=!visible||reveal<.95;coordinateButton.style.left=target.x+'px';coordinateButton.style.top=py+'px';const showIntro=visible&&introductionOpen;panel.setAttribute('aria-hidden',String(!showIntro));const unrolled=panel.classList.toggle('unrolled',showIntro && reveal>.55);
// Restore the longer reveal only when the print has folded away.
if (!unrolled && poseButton.classList.contains('switching')) poseButton.classList.remove('switching');
panel.style.pointerEvents=showIntro&&reveal>.95?'auto':'none';panel.inert=!showIntro||reveal<.95;const box=panel.getBoundingClientRect(),bounds=projection.getBoundingClientRect(),ex=box.left-bounds.left,ey=box.top-bounds.top+box.height*.55;link.setAttribute('viewBox',`0 0 ${W} ${H}`);const lineEnd = target.x > ex+box.width
  ? `L ${ex+box.width+20} ${ey} H ${ex+box.width}`
  : `L ${ex-20} ${ey} H ${ex}`;
const pathMarkup=showIntro?`<path d="M ${target.x} ${py} ${lineEnd}" pathLength="1" style="stroke-dasharray:1;stroke-dashoffset:${1-reveal}"/>`:'';
if (link.dataset.path !== pathMarkup) {
  link.innerHTML = pathMarkup;
  link.dataset.path = pathMarkup;
}
scheduleGlobeFrame()}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
const exploreButton = document.querySelector('#explore');
let exploring = false;
let touchStart, lastTap;
function setExploration(enabled) {
  // Keep the phone canvas clear. An explicit tap on the pin takes priority.
  if (enabled && !exploring && introductionOpen) {
    toggleIntroduction(false);
    restoreAfterExplore=true;
  } else if (!enabled && restoreAfterExplore) {
    toggleIntroduction(true);
  }
  exploring = enabled;
  drag = touchStart = lastTap = null;
  velocityLon = velocityLat = 0;
  canvas.classList.toggle('exploring', enabled);
  exploreButton.textContent = enabled ? '退出探索' : '探索地球';
  exploreButton.setAttribute('aria-pressed', String(enabled));
}
exploreButton.onclick = () => setExploration(!exploring);
phoneGlobe.addEventListener('change', () => setExploration(false));
document.querySelector('header').addEventListener('click', () => setExploration(false));
canvas.addEventListener('pointerup', event => {
  if (!touchStart || event.pointerId !== touchStart.pointerId) return;
  const start = touchStart;
  touchStart = null;
  if (event.timeStamp - start.timeStamp > 300 || Math.hypot(event.clientX-start.clientX,event.clientY-start.clientY)>12) return;
  if (lastTap && event.timeStamp-lastTap.timeStamp<360 && Math.hypot(event.clientX-lastTap.clientX,event.clientY-lastTap.clientY)<38) {
    setExploration(!exploring);
  } else lastTap = event;
});
canvas.addEventListener('pointercancel', () => { touchStart = lastTap = null; });
canvas.addEventListener('pointerdown',e=>{
 if (phoneGlobe.matches && e.pointerType === "touch") {
   if (e.isPrimary) touchStart = e;
   else touchStart = lastTap = null;
   if (!exploring || !e.isPrimary) return;
 }
 if(e.button!==0&&e.button!==2)return;e.preventDefault();atlas.classList.add('moved');active=true;targetLon=lon;targetLat=lat;velocityLon=velocityLat=0;lastPointerTime=performance.now();drag={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,lon,lat};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if (touchStart && Math.hypot(e.clientX-touchStart.clientX,e.clientY-touchStart.clientY)>12) touchStart = lastTap = null;
if(!drag)return;const now=performance.now(),dt=Math.max(.008,(now-lastPointerTime)/1000);const dx=e.clientX-drag.x,dy=e.clientY-drag.y;targetLon=drag.lon-dx*.14;targetLat=clamp(drag.lat+dy*.12,-80,80);velocityLon=clamp(velocityLon*.4-(e.clientX-drag.lastX)*.14/dt*.6,-180,180);velocityLat=clamp(velocityLat*.4+(e.clientY-drag.lastY)*.12/dt*.6,-120,120);drag.lastX=e.clientX;drag.lastY=e.clientY;lastPointerTime=now});
canvas.addEventListener('pointerup',()=>{if(performance.now()-lastPointerTime>100||reduced)velocityLon=velocityLat=0;drag=null});
canvas.addEventListener('pointercancel',()=>{drag=null;velocityLon=velocityLat=0});
canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();if(!active){targetLon=lon;targetLat=lat}atlas.classList.add('moved');active=true;velocityLon=velocityLat=0;targetLon+=e.key==='ArrowLeft'?-5:e.key==='ArrowRight'?5:0;targetLat=clamp(targetLat+(e.key==='ArrowUp'?5:e.key==='ArrowDown'?-5:0),-80,80)});
function replay(){atlas.classList.remove('moved');toggleIntroduction(true);drag=null;velocityLon=velocityLat=0;active=false;start=performance.now();if(reduced)start-=5000}document.querySelector('#replay').onclick=replay;document.querySelector('#retry').onclick=load;document.querySelector('#location').onchange=e=>{const [lo,la]=e.target.value.split(',').map(Number);selected={lon:lo,lat:la,name:e.target.selectedOptions[0].textContent};document.querySelector('#city').textContent=selected.name;document.querySelector('#coordinates').textContent=`${la.toFixed(4)}° N / ${lo.toFixed(4)}° E`;replay()};document.querySelector('#custom').onsubmit=e=>{e.preventDefault();const data=new FormData(e.target);selected={lon:Number(data.get('longitude')),lat:Number(data.get('latitude')),name:'所选位置'};document.querySelector('#city').textContent=selected.name;document.querySelector('#coordinates').textContent=`${selected.lat.toFixed(4)}° / ${selected.lon.toFixed(4)}°`;replay()};load();

const visual=document.querySelector('#visual');
function syncControls(){
  siteScroll.classList.toggle('scene-snap',settings.snap && !reduced);
  opening.classList.toggle('shaded',settings.titleShade);
  for(const input of visual.querySelectorAll('[data-param]')){
    const key=input.dataset.param;
    if(input.type==='checkbox')input.checked=settings[key];
    else input.value=settings[key];
    const output=input.parentElement.querySelector('output');
    if(output)output.value=Number(settings[key]).toFixed(key==='globeLag' ? 0 : 2);
  }
}
visual.addEventListener('input',e=>{const key=e.target.dataset.param;if(!key)return;settings[key]=e.target.type==='checkbox'?e.target.checked:e.target.tagName==='SELECT'?e.target.value:Number(e.target.value);layout();if(key==='anchorX'||key==='anchorY'){active=false;start=performance.now()-5000}syncControls()});
document.querySelector('#reset-visual').onclick=()=>{settings={...defaults};layout();syncControls();replay()};syncControls();

const marginInput=document.querySelector('#gallery-margin');
function setGalleryMargin(value){document.querySelector('#gallery').style.setProperty('--gallery-margin',value+'vw');marginInput.value=value;document.querySelector('#gallery-margin-value').value=value+'%'}
marginInput.addEventListener('input',()=>setGalleryMargin(marginInput.value));
function resetGalleryMargin(){document.querySelector('#gallery').style.removeProperty('--gallery-margin');const value=matchMedia('(max-width:700px)').matches?6:7;marginInput.value=value;document.querySelector('#gallery-margin-value').value=value+'%'}
document.querySelector('#reset-gallery').onclick=resetGalleryMargin;
resetGalleryMargin();

const editableText=[
 ['brand','品牌名称','.brand-name'],['headline','首页主标题','h1'],['person-name','介绍名称','.person h2'],['profile-roles','职业身份','#profile-roles'],['city-label','地点名称','#city'],['coordinates-label','坐标文字','#coordinates'],['work-link','进入作品链接','.view'],['work-title','作品页标题','.work-head h2'],['category-animation','分类：动画和视觉设计','[data-category="animation"]'],['category-heritage','分类：交互设计与游戏','[data-category="heritage"]'],['category-prototype','分类：Prototypes','[data-category="prototype"]'],['project-title','项目名称','#animation-work .work-info h3'],['project-type','项目类型','#animation-work .work-info p'],['project-link','观看作品链接','#animation-work .work-info a'],['footer','页脚文字','footer>span'],['nav-work','导航：作品','header nav a[href="#work"]'],['nav-about','导航：关于','header nav a[href="#about"]']
].map(([id,label,selector])=>{const element=document.querySelector(selector);return {id,label,element,initialHTML:element.innerHTML,initialStyle:element.getAttribute("style")}});
let textOverrides={};try{textOverrides=JSON.parse(localStorage.getItem('honda-text-settings')||'{}')}catch{}
const previousDefaults = {
  headline: '我是标题lalala',
  'person-name': 'HONDA TEC',
  footer: '点连接成线，线延展成面。'
};
for (const [key, value] of Object.entries(previousDefaults)) {
  if (textOverrides[key]?.content === value) delete textOverrides[key].content;
}
const fonts={'inherit':'跟随页面','"Bauhaus 93", "PingFang SC", sans-serif':'Bauhaus 93','Arial, "PingFang SC", sans-serif':'无衬线 / 黑体','"Helvetica Neue", "PingFang SC", sans-serif':'Helvetica Neue','Georgia, "Songti SC", serif':'衬线 / 宋体','"Courier New", monospace':'等宽字体','"Kaiti SC", "STKaiti", serif':'楷体'};
function applyText(item,setting){if(item.id==='brand')item.element.toggleAttribute('data-own-size',!!setting.ownSize);if(setting.content!==undefined){item.element.textContent=setting.content;item.element.style.whiteSpace='pre-line'}if(setting.size)item.element.style.fontSize=setting.size+'px';if(setting.font)item.element.style.fontFamily=setting.font}
for(const item of editableText)if(textOverrides[item.id])applyText(item,textOverrides[item.id]);
function saveText(){try{localStorage.setItem('honda-text-settings',JSON.stringify(textOverrides))}catch{}}
for(const body of document.querySelectorAll('.text-body')){
 body.innerHTML='<label>选择文字<select class="text-target"></select></label><label>文字内容<textarea class="text-content"></textarea></label><label>字号（px）<input class="text-size" type="number" min="8" max="200" step="1"></label><label>字体<select class="text-font"></select></label><button class="text-reset" type="button">恢复这处文字</button><small>修改实时生效，并保存在当前浏览器。</small>';
 const target=body.querySelector('.text-target'),content=body.querySelector('.text-content'),size=body.querySelector('.text-size'),font=body.querySelector('.text-font');
 for(const item of editableText){const option=document.createElement('option');option.value=item.id;option.textContent=item.label;target.append(option)}
 for(const [value,label]of Object.entries(fonts)){const option=document.createElement('option');option.value=value;option.textContent=label;font.append(option)}
 function current(){return editableText.find(item=>item.id===target.value)}
 function sync(){const item=current();content.value=item.element.innerText;size.value=Math.round(parseFloat(getComputedStyle(item.element).fontSize));font.value=textOverrides[item.id]?.font||'inherit'}
 target.onchange=sync;
 content.oninput=()=>{const item=current();const setting=textOverrides[item.id]??={};setting.content=content.value;applyText(item,setting);saveText()};
 size.oninput=()=>{const value=Number(size.value);if(value<8||value>200)return;const item=current();const setting=textOverrides[item.id]??={};setting.size=value;if(item.id==='brand')setting.ownSize=true;applyText(item,setting);saveText()};
 font.onchange=()=>{const item=current();const setting=textOverrides[item.id]??={};setting.font=font.value;applyText(item,setting);saveText()};
 body.querySelector('.text-reset').onclick=()=>{const item=current();item.element.innerHTML=item.initialHTML;item.element.removeAttribute('data-own-size');if(item.initialStyle===null)item.element.removeAttribute('style');else item.element.setAttribute('style',item.initialStyle);delete textOverrides[item.id];saveText();sync()};sync();
}

const logoDefaults={size:50,fit:'contain',src:'thumbs/logo-custom-default-360.webp'};
let logoSettings={...logoDefaults};
try{logoSettings={...logoSettings,...JSON.parse(localStorage.getItem('honda-logo-settings')||'{}')}}catch{}
function applyLogo(){if(logoSettings.src==="logo-custom-default.png")logoSettings.src=logoDefaults.src;const region=document.querySelector('.logo-region'),image=document.querySelector('#brand-logo');region.toggleAttribute('data-own-size',!!logoSettings.ownSize);region.style.setProperty('--logo-size',logoSettings.size+'px');region.style.setProperty('--logo-fit',logoSettings.fit);image.src=logoSettings.src;image.alt=logoSettings.src==='logo-default.svg'?'点线面 Logo':'HONDA TEC Logo';document.querySelectorAll('.logo-size').forEach(e=>e.value=logoSettings.size);document.querySelectorAll('.logo-size-value').forEach(e=>e.value=logoSettings.size+' px');document.querySelectorAll('.logo-fit').forEach(e=>e.value=logoSettings.fit)}
function persistLogo(){try{localStorage.setItem('honda-logo-settings',JSON.stringify(logoSettings));document.querySelectorAll('.logo-status').forEach(e=>e.textContent='已保存')}catch{document.querySelectorAll('.logo-status').forEach(e=>e.textContent='图片过大，未能保存；请上传更小的图片。')}}
for(const body of document.querySelectorAll('.image-body')){
 body.querySelector('.logo-size').oninput=e=>{logoSettings.size=Number(e.target.value);logoSettings.ownSize=true;applyLogo();persistLogo()};
 body.querySelector('.logo-fit').onchange=e=>{logoSettings.fit=e.target.value;applyLogo();persistLogo()};
 body.querySelector('.logo-upload').onchange=e=>{const file=e.target.files[0];if(!file)return;if(!file.type.startsWith('image/')){body.querySelector('.logo-status').textContent='请选择图片文件。';return}if(file.size>4*1024*1024){body.querySelector('.logo-status').textContent='请使用小于 4 MB 的图片。';return}const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{logoSettings.src=reader.result;applyLogo();persistLogo()};img.onerror=()=>body.querySelector('.logo-status').textContent='无法读取图片，请换一个文件。';img.src=reader.result};reader.readAsDataURL(file)};
 body.querySelector('.logo-reset').onclick=()=>{logoSettings={...logoDefaults};applyLogo();persistLogo();document.querySelectorAll('.logo-upload').forEach(e=>e.value='')};
}applyLogo();

const settingsPanels=[...document.querySelectorAll('.frame-panel,.image-panel,.text-panel,#visual,#work-visual,.controls details,.nav-tools details')];
function closeSettings(except){settingsPanels.forEach(p=>{if(p!==except)p.open=false})}
settingsPanels.forEach(p=>p.addEventListener('toggle',()=>{if(p.open)closeSettings(p)}));
document.addEventListener('pointerdown',e=>{if(!settingsPanels.some(p=>p.contains(e.target)))closeSettings()});
document.querySelectorAll('a[href="#"],a[href="#work"]').forEach(a=>a.addEventListener('click',()=>closeSettings()));

document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(document.querySelector('dialog[open]'))return;if(settingsPanels.some(p=>p.open))closeSettings();else toggleIntroduction(false)}});

const frameDefaults={introX:76,introY:51,headerHeight:80,headerMargin:5,headerPadding:0,headerGap:12,glass:false,glassBlur:24,glassOpacity:35};
let frameSettings={...frameDefaults};try{frameSettings={...frameSettings,...JSON.parse(localStorage.getItem('honda-frame-settings')||'{}')}}catch{}
try{const previous=JSON.parse(localStorage.getItem('honda-frame-settings')||'{}');if(!('glass' in previous)){frameSettings.glass=!!(previous.introGlass||previous.sidebarGlass||previous.headerGlass);frameSettings.glassBlur=previous.introBlur??24;frameSettings.glassOpacity=previous.introOpacity??35}}catch{}
function applyFrame(){const root=document.documentElement;document.querySelector('header').toggleAttribute('data-own-frame',!!frameSettings.ownFrame);root.style.setProperty('--glass-blur',frameSettings.glassBlur+'px');root.style.setProperty('--glass-opacity',frameSettings.glassOpacity/100);root.classList.toggle('unified-glass',!!frameSettings.glass);for(const [key,css,unit]of [['introX','--intro-x','%'],['introY','--intro-y','%'],['headerHeight','--header-height','px'],['headerMargin','--header-margin','vw'],['headerPadding','--header-padding','px'],['headerGap','--header-gap','px']])root.style.setProperty(css,frameSettings[key]+unit);document.querySelectorAll('[data-frame]').forEach(input=>{if(input.type==='checkbox')input.checked=!!frameSettings[input.dataset.frame];else{input.value=frameSettings[input.dataset.frame];input.parentElement.querySelector('output').value=input.value}});resize()}
function saveFrame(){try{localStorage.setItem('honda-frame-settings',JSON.stringify(frameSettings))}catch{}}
document.querySelectorAll('[data-frame]').forEach(input=>input.addEventListener('input',()=>{frameSettings[input.dataset.frame]=input.type==='checkbox'?input.checked:Number(input.value);if(input.dataset.frame.startsWith('header'))frameSettings.ownFrame=true;if(input.dataset.frame==='glassBlur'||input.dataset.frame==='glassOpacity')frameSettings.glass=true;applyFrame();saveFrame()}));
document.querySelectorAll('.frame-reset').forEach(button=>button.onclick=()=>{frameSettings={...frameDefaults};applyFrame();saveFrame();cursorSettings={...cursorDefaults};applyCursor();lensSettings={...lensDefaults};applyLens()});
new ResizeObserver(entries=>{document.documentElement.style.setProperty('--measured-header-height',entries[0].target.getBoundingClientRect().height+'px');resize()}).observe(document.querySelector('header'));
applyFrame();

for(const settingsPanel of settingsPanels){const body=settingsPanel.querySelector('.frame-body,.image-body,.text-body,.visual-body,.work-visual-body');if(!body)continue;const close=document.createElement('button');close.type='button';close.className='settings-close';close.textContent='×';close.setAttribute('aria-label','关闭'+settingsPanel.querySelector('summary').textContent);close.onclick=()=>{settingsPanel.open=false;settingsPanel.querySelector('summary').focus()};body.prepend(close)}

const proposal=document.querySelector('#prototype-dialog');let proposalSlides=[],proposalIndex=0;
function renderProposal(){const area=document.querySelector('#proposal-slide');area.replaceChildren();for(const [index,text]of proposalSlides[proposalIndex].entries()){const el=document.createElement(index===1?'h2':'p');el.textContent=text;area.append(el)}document.querySelector('#proposal-count').textContent=(proposalIndex+1)+' / '+proposalSlides.length;document.querySelector('#proposal-prev').disabled=proposalIndex===0;document.querySelector('#proposal-next').disabled=proposalIndex===proposalSlides.length-1}
async function openProposal(event){try{if(!proposalSlides.length){const r=await fetch('projects/what-if/slides.json');if(!r.ok)throw Error();proposalSlides=await r.json()}proposalIndex=0;renderProposal();closeSettings();proposal.showModal()}catch{event.currentTarget?.setAttribute('aria-label','加载失败，请重试');document.querySelector('.detail-actions button').textContent='重试加载提案'}};
document.querySelector('#close-prototype').onclick=()=>proposal.close();proposal.addEventListener('click',e=>{if(e.target===proposal){const r=proposal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)proposal.close()}});
document.querySelector('#proposal-prev').onclick=()=>{if(proposalIndex>0){proposalIndex--;renderProposal()}};document.querySelector('#proposal-next').onclick=()=>{if(proposalIndex<proposalSlides.length-1){proposalIndex++;renderProposal()}};


const coverFilterDefaults={brightness:100,contrast:100,saturation:100,grayscale:0,blur:0,themeStrength:100};
let coverFilters={...coverFilterDefaults};try{const saved=JSON.parse(localStorage.getItem('honda-cover-filters')||'{}');for(const key of Object.keys(coverFilterDefaults))if(Number.isFinite(saved[key]))coverFilters[key]=saved[key]}catch{}
function applyCoverFilters(){for(const key of Object.keys(coverFilterDefaults)){const unit=key==='blur'?'px':'%';document.documentElement.style.setProperty('--cover-'+key,coverFilters[key]+unit);document.querySelectorAll('[data-cover-filter="'+key+'"]').forEach(e=>e.value=coverFilters[key]);document.querySelectorAll('.cover-filter-'+key+'-value').forEach(e=>e.value=coverFilters[key]+unit)}try{localStorage.setItem('honda-cover-filters',JSON.stringify(coverFilters))}catch{}}
document.querySelectorAll('[data-cover-filter]').forEach(input=>input.oninput=()=>{coverFilters[input.dataset.coverFilter]=Number(input.value);applyCoverFilters()});document.querySelectorAll('.cover-filter-reset').forEach(button=>button.onclick=()=>{coverFilters={...coverFilterDefaults};applyCoverFilters()});applyCoverFilters();

let coverThemeEnabled=true;try{coverThemeEnabled=localStorage.getItem('honda-cover-theme-enabled')!=='false'}catch{}
function applyCoverTheme(){document.documentElement.classList.toggle('cover-theme-on',coverThemeEnabled);document.documentElement.style.setProperty('--cover-theme-strength',(coverFilters.themeStrength??100)/100);document.querySelectorAll('.cover-theme-enabled').forEach(e=>e.checked=coverThemeEnabled);document.querySelectorAll('.cover-theme-strength').forEach(e=>e.value=coverFilters.themeStrength??100);document.querySelectorAll('.cover-theme-strength-value').forEach(e=>e.value=(coverFilters.themeStrength??100)+'%');try{localStorage.setItem('honda-cover-theme-enabled',String(coverThemeEnabled))}catch{}}
document.querySelectorAll('.cover-theme-enabled').forEach(e=>e.onchange=()=>{coverThemeEnabled=e.checked;applyCoverTheme()});document.querySelectorAll('.cover-theme-strength').forEach(e=>e.oninput=()=>{coverFilters.themeStrength=Number(e.value);applyCoverFilters();applyCoverTheme()});

const cards = new Map([...document.querySelectorAll('#gallery article[data-project]')]
  .map(card=>[card.dataset.project,card.querySelector('.project-art')]));
const highlights = {bronze:'SIGGRAPH Asia 2026 XR',roof:'佛山祖庙 · 交互叙事',gliders:'动画短片 · 导演',emoji:'动画 MV'};
for(const [slug,role] of Object.entries(highlights)){
  const cover=cards.get(slug);
  const pick=document.createElement('a');
  pick.href='#project/'+slug;
  pick.setAttribute('aria-haspopup','dialog');
  const art=document.createElement('div');
  art.className='project-art';
  const img=cover.querySelector('img').cloneNode();
  if(img.srcset)img.sizes='(max-width:760px) 44vw, 22vw';
  img.alt='';
  art.append(img);
  const label=document.createElement('b');
  label.textContent=cover.closest('article').querySelector('h3').textContent;
  const meta=document.createElement('small');
  meta.textContent=role;
  pick.append(art,label,meta);
  document.querySelector('.picks').append(pick);
}
for(const image of document.querySelectorAll('.project-art img')){const themeImage=image.cloneNode();themeImage.className='cover-theme-image';themeImage.alt='';themeImage.setAttribute('aria-hidden','true');image.after(themeImage)}
document.querySelectorAll('.cover-filter-reset').forEach(e=>e.addEventListener('click',()=>{coverThemeEnabled=true;applyCoverTheme()}));applyCoverTheme();


const logoImage=document.querySelector('#brand-logo');logoImage.addEventListener('error',()=>{if(logoSettings.src!==logoDefaults.src){logoSettings={...logoDefaults};applyLogo();persistLogo()}});

// Keep the same controls and saved values when moving between screen sizes.
const sceneObserver=new ResizeObserver(resize);
sceneObserver.observe(atlas);
sceneObserver.observe(scene);
sceneObserver.observe(siteScroll);
const compactLayout = matchMedia('(max-width: 950px)');
const settingsSheet = document.createElement('dialog');
settingsSheet.id = 'mobile-settings';
settingsSheet.innerHTML = '<form method="dialog"><strong>页面设置</strong><button aria-label="关闭页面设置">关闭 ×</button></form>';
document.body.append(settingsSheet);
let settingsOrigin;
for (const group of document.querySelectorAll('.home-settings, .work-settings')) {
  const trigger = document.createElement('button');
  trigger.className = 'settings-trigger';
  trigger.textContent = '设置';
  trigger.setAttribute('aria-haspopup', 'dialog');
  group.before(trigger);
  trigger.onclick = () => {
    closeSettings();
    settingsOrigin = trigger;
    settingsSheet.append(group);
    settingsSheet.showModal();
  };
}
settingsSheet.addEventListener('close', () => {
  closeSettings();
  settingsOrigin.after(settingsSheet.lastElementChild);
  settingsOrigin.focus({preventScroll:true});
});
settingsSheet.onclick = event => {
  if (event.target === settingsSheet) {
    const box = settingsSheet.getBoundingClientRect();
    if (event.clientY < box.top || event.clientY > box.bottom || event.clientX < box.left || event.clientX > box.right) settingsSheet.close();
  }
};
compactLayout.addEventListener('change', () => settingsSheet.close());


const selectedWorks=document.querySelector('#selected');
const gallerySection=document.querySelector('#work');
const galleryHashes=['#work','#works-heritage','#works-animation','#prototypes'];
function setGallery(full) {
  gallerySection.hidden=!full;
  selectedWorks.hidden=full;
}
function galleryForRoute(){
  if(location.hash.startsWith('#project/'))return history.state?.source!=='pick';
  return galleryHashes.includes(location.hash);
}
setGallery(galleryForRoute());
// Make the destination available before the browser resolves an anchor click.
for(const anchor of document.querySelectorAll('a[href^="#"]')){
  if(anchor.hash.startsWith('#project/'))continue;
  anchor.addEventListener('click',event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    setGallery(galleryHashes.includes(anchor.hash));
    if(!anchor.hash)siteScroll.scrollTo({top:0,behavior:reduced?'instant':'smooth'});
  });
}
const detail = document.querySelector('#project-detail');
const detailScroll = detail.querySelector('.detail-scroll');
const detailArt = detail.querySelector('.detail-art');
const detailDescription = detail.querySelector('.detail-description');
const detailActions = detail.querySelector('.detail-actions');
let detailSource, detailTrigger;
const logSlugs=new Set(['bronze','roof','gliders','morph','emoji','what-if','qiu-jin','piggies']);
const projectLog=detail.querySelector('.project-log');
const copyButton=detail.querySelector('.copy-project');
let copyTimer;
copyButton.onclick=async()=>{
  const url=location.href;
  try{
    await navigator.clipboard.writeText(url);
    copyButton.textContent='已复制';
    clearTimeout(copyTimer);
    copyTimer=setTimeout(()=>copyButton.textContent='复制链接',1800);
  }catch{
    window.prompt(document.documentElement.lang==='en'?'Copy project link':'复制作品链接',url);
  }
};
let detailMotion, coverMotion, closingDetail=false, directVisit=false;
let closeRequested=false;
function coverNode(trigger) {
  return trigger.querySelector('.project-art')||trigger;
}
function animateDetail(closing) {
  if(reduced || !detail.animate)return Promise.resolve();
  // A rapid close reverses the in-flight expansion instead of snapping to 100%.
  if(closing && detailMotion?.playState==='running'){
    if(coverMotion?.playState==='running')coverMotion.reverse();
    detailMotion.reverse();
    return detailMotion.finished.catch(()=>{});
  }
  detailMotion?.cancel();
  coverMotion?.cancel();
  coverMotion=null;
  const source=coverNode(detailTrigger);
  const from=source.getBoundingClientRect();
  const to=detail.getBoundingClientRect();
  const media=detailArt.getBoundingClientRect();
  const visible=from.width>0 && from.bottom>document.querySelector('header').offsetHeight && from.top<innerHeight;
  const useCover=!directVisit && visible && detailScroll.scrollTop<1 && media.width>0;
  detailTrigger.classList.toggle('detail-source',useCover);
  const end={transform:'translate(0px,0px) scale(1)',clipPath:'inset(0px)',opacity:1};
  let start={transform:'translate(0,10px)',clipPath:'inset(0px)',opacity:0};
  if(useCover){
    const scale=from.width/media.width;
    const dx=from.left-to.left-(media.left-to.left)*scale;
    const dy=from.top-to.top-(media.top-to.top)*scale;
    const cut=Math.max(0,to.bottom-media.top-from.height/scale);
    start={transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')',clipPath:'inset(0px 0px '+cut+'px 0px)',opacity:1};
    // Match the actual cover including theme tint and multi-image collages.
    const face=document.createElement('div');
    face.className='project-art motion-face';
    face.setAttribute('aria-hidden','true');
    for(const node of source.querySelectorAll(':scope > img, :scope > .collage-tile')){
      const part=node.cloneNode(true);
      for(const img of part.matches('img')?[part]:part.querySelectorAll('img'))img.loading='eager';
      face.append(part);
    }
    if(face.children.length){
      detailArt.append(face);
      coverMotion=face.animate([{opacity:1},{opacity:1,offset:.32},{opacity:0}],{
        duration:closing?300:440,direction:closing?'reverse':'normal',fill:'both'});
      coverMotion.finished.then(()=>{if(!closing)face.remove()}).catch(()=>{});
    }
  }
  const duration=useCover?(closing?300:440):190;
  detailMotion=detail.animate(closing?[end,start]:[start,end],{
    duration, easing:closing?'cubic-bezier(.36,0,.3,1)':'cubic-bezier(.2,.78,.18,1)',fill:'both'
  });
  return detailMotion.finished.catch(()=>{});
}

function detailAction(label, handler) {
  const button = document.createElement('button');
  button.textContent = label;
  button.onclick = handler;
  detailActions.append(button);
  return button;
}

function displayCover() {
  const original=coverNode(detailTrigger).querySelector('img');
  const image=original.cloneNode();
  image.removeAttribute('srcset');
  image.removeAttribute('sizes');
  image.loading='eager';
  image.src=original.currentSrc||original.src;
  detailArt.replaceChildren(image);
  if(image.dataset.full && detail.dataset.project!=='otherworks'){
    const full=new Image();
    full.src=image.dataset.full;
    full.decode().then(()=>{if(image.parentNode===detailArt)image.src=full.src}).catch(()=>{});
  }
}

function showCollection(card, original) {
  const works = [...card.querySelectorAll('[data-original]')];
  const selector = document.createElement('div');
  selector.className = 'collection-picker';
  selector.setAttribute('role', 'group');
  selector.setAttribute('aria-label', '切换作品');
  const caption = document.createElement('p');
  caption.setAttribute('aria-live', 'polite');
  detailDescription.replaceChildren(selector, caption);
  function selectWork(work) {
    const image = detailArt.querySelector('img');
    image.src = original.href = work.dataset.original;
    image.alt = work.dataset.name;
    caption.textContent = work.textContent;
    for (const [index, button] of [...selector.children].entries()) {
      button.setAttribute('aria-pressed', String(works[index] === work));
    }
  }
  for (const work of works) {
    const button = document.createElement('button');
    button.textContent = work.dataset.name.split(' / ').pop();
    button.onclick = () => selectWork(work);
    selector.append(button);
  }
  selectWork(works[0]);
}

function showDetail(cover, trigger=cover) {
  closeRequested=false;
  detailTrigger=trigger;
  detailSource = cover;
  const card = cover.closest('article');
  const slug=card.dataset.project;
  detail.dataset.project=slug;
  projectLog.hidden=!logSlugs.has(slug);
  projectLog.href='studio.html#'+slug;
  copyButton.textContent='复制链接';
  clearTimeout(copyTimer);
  detail.querySelector('h2').textContent = card.querySelector('.work-info h3').textContent;
  detailDescription.replaceChildren(...Array.from(card.querySelectorAll('.work-info p,.lumen-description'), p => p.cloneNode(true)));
  detailActions.replaceChildren();
  displayCover();
  const videoPath = slug==='morph'?'projects/morphogenesis/media/origin.mp4':cover.dataset.media;
  if (videoPath?.endsWith('.mp4')) {
    const playback = detailAction('播放影片', () => playFilm());
    function playFilm(startAt) {
      if (startAt===undefined && detailArt.querySelector('video')) {
        displayCover();
        playback.textContent = '播放影片';
        return;
      }
      const player = document.createElement('video');
      player.setAttribute('aria-labelledby','detail-name');
      player.controls = true;
      player.playsInline = true;
      player.autoplay = true;
      // The local preview server ignores Range requests. A Blob URL lets
      // Emoji APT seek and lets The Gliders start at its selected timestamp.
      const localPreview = ['127.0.0.1','localhost'].includes(location.hostname);
      if (localPreview && (slug === 'emoji' || startAt)) {
        player.poster = cover.querySelector('img')?.src || '';
        const controller=new AbortController();
        const release=new MutationObserver(()=>{
          if (detailArt.contains(player))return;
          controller.abort();
          if(player.src.startsWith('blob:'))URL.revokeObjectURL(player.src);
          release.disconnect();
        });
        release.observe(detailArt,{childList:true});
        fetch(videoPath,{signal:controller.signal}).then(res=>{
          if(!res.ok)throw Error('Video unavailable');
          return res.blob();
        }).then(blob=>{
          if(player.isConnected)player.src=URL.createObjectURL(blob);
        }).catch(()=>{if(player.isConnected)player.src=videoPath});
      } else {
        player.src = startAt ? videoPath+'#t='+startAt : videoPath;
      }
      if(startAt)player.addEventListener('loadedmetadata',()=>{player.currentTime=startAt},{once:true});
      detailArt.replaceChildren(player);
      playback.textContent = '返回封面';
      detailScroll.scrollTop = 0;
    }
    if(slug==='gliders')detailAction('从第 19 秒看起',()=>playFilm(19));
    if(slug==='morph'){
      let frame=0;
      const compare=detailAction('对比第八帧',()=>{
        frame=frame===1?2:1;
        const image=new Image();
        image.src='projects/morphogenesis/media/KF008_v0'+frame+'.jpg';
        image.alt='MORPHOGENESIS / 08 — V'+frame;
        detailArt.replaceChildren(image);
        playback.textContent='播放影片';
        compare.textContent=frame===1?'第一版 · 切到第二版':'第二版 · 切到第一版';
        detailScroll.scrollTop=0;
      });
      playback.addEventListener('click',()=>{frame=0;compare.textContent='对比第八帧'});
    }
  } else if (card.id === 'prototype-work') {
    detailAction('阅读提案', openProposal);
  } else if (videoPath) {
    const original = document.createElement('a');
    original.href = videoPath;
    original.target = '_blank';
    original.rel = 'noopener';
    original.textContent = '查看原图 ↗';
    detailActions.append(original);
    if (card.id === 'otherworks') showCollection(card, original);
  }
  for(const action of card.querySelectorAll('.work-info a'))detailActions.append(action.cloneNode(true));
  if(!detail.open) detail.showModal();
  detailScroll.scrollTop = 0;
  animateDetail(false);
}

async function dismissDetail() {
  if(closingDetail||!detail.open)return;
  closingDetail=true;
  detail.classList.add('leaving');
  detailArt.querySelector('video')?.pause();
  await animateDetail(true);
  detailTrigger.classList.remove('detail-source');
  detail.close();
  detailMotion?.cancel();
  coverMotion?.cancel();
  coverMotion=null;
  detailMotion=null;
  detailArt.replaceChildren();
  detail.classList.remove('leaving');
  detailTrigger.focus({preventScroll:true});
  closingDetail=false;
  closeRequested=false;
  scheduleGlobeFrame();
  if(routedProject())syncProject();
}
function routedProject(){
  return location.hash.startsWith('#project/') && cards.get(location.hash.slice(9));
}
function openProject(slug,trigger){
  if(detail.open||closingDetail)return;
  directVisit=false;
  const source=trigger.closest('.picks')?'pick':'gallery';
  const scroll=siteScroll.scrollTop;
  // Stop an unfinished anchor scroll before measuring the chosen cover.
  siteScroll.scrollTo({top:scroll,behavior:'instant'});
  history.pushState({openedHere:true,source,scroll},'', '#project/'+slug);
  showDetail(cards.get(slug),trigger);
}

for(const [slug,cover] of cards){
  cover.setAttribute('aria-haspopup','dialog');
  cover.setAttribute('aria-label','查看详情 · '+cover.closest('article').querySelector('h3').textContent);
  cover.addEventListener('click', event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey)return;
    event.preventDefault();
    openProject(slug,cover);
  });
}
for(const trigger of document.querySelectorAll('a[href^="#project/"]')){
  trigger.onclick=event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    openProject(trigger.hash.slice(9),trigger);
  };
}
function syncProject(event){
  const cover=routedProject();
  if(proposal.open)proposal.close();
  if(!cover){
    if(detail.open){
      // The prior history entry owns the background. Never scroll it to Home
      // merely because the project fragment disappeared.
      dismissDetail();
      return;
    }
    setGallery(galleryForRoute());
    if(event && galleryHashes.includes(location.hash)){
      document.getElementById(location.hash.slice(1))?.scrollIntoView({block:'start'});
    }else if(!location.hash)siteScroll.scrollTo({top:0,behavior:reduced?'instant':'smooth'});
    return;
  }
  if(detail.open&&detailSource===cover&&!closingDetail)return;
  if(closingDetail){detailMotion?.cancel();return}
  if(detail.open)detailTrigger.classList.remove('detail-source');
  setGallery(galleryForRoute());
  const state=history.state;
  directVisit=!state?.openedHere;
  const trigger=state?.source==='pick'
    ? selectedWorks.querySelector('a[href="'+location.hash+'"]') : cover;
  if(directVisit)cover.scrollIntoView({behavior:'instant',block:'center'});
  else if(Number.isFinite(state.scroll))siteScroll.scrollTo({top:state.scroll,behavior:'instant'});
  showDetail(cover,trigger||cover);
}
function requestClose(){
  if(closingDetail||closeRequested)return;
  closeRequested=true;
  if(history.state?.openedHere){history.back();return}
  history.replaceState(null,'','#'+detailSource.closest('.work-group').id);
  dismissDetail();
}

detail.querySelector('.detail-close').onclick=requestClose;
detail.addEventListener('cancel', event=>{event.preventDefault();requestClose()});
detail.addEventListener('click', event=>{if(event.target===detail)requestClose()});
window.addEventListener('hashchange',syncProject);
if(routedProject())requestAnimationFrame(()=>syncProject());

const poseButton = panel.querySelector('.portrait-slot');
const poseStatus = panel.querySelector('#pose-status');
const welcomePose = poseButton.querySelector('[data-pose="welcome"]');
const portraitKey = 'honda-intro-portrait';
let requestedPose = welcomePose;

// Wait for the next print to decode without blanking the previous one.
// Rapid taps advance from the pending pose, even on a slow connection.
async function selectPose(next, switching=false) {
  requestedPose=next;
  try {
    await next.decode();
  } catch {
    if (requestedPose===next) requestedPose=poseButton.querySelector('img:not([hidden])') || welcomePose;
    return;
  }
  if (next!==requestedPose) return;
  poseButton.classList.toggle('switching',switching && !reduced);
  for (const image of poseButton.children) image.hidden=image!==next;
  poseStatus.textContent=next.dataset.label;
}
poseButton.addEventListener('click',()=>{
  selectPose(requestedPose.nextElementSibling || welcomePose,true);
});


// A local upload joins the cycle without replacing the built-in prints.
function showPortrait(url) {
  let custom=poseButton.querySelector('[data-pose="custom"]');
  if (!url) {
    custom?.remove();
    selectPose(welcomePose);
    return;
  }
  if (!custom) {
    custom=new Image();
    custom.hidden=true;
    custom.alt='';
    custom.draggable=false;
    custom.dataset.pose='custom';
    custom.dataset.label='自定义照片';
    poseButton.append(custom);
  }
  custom.src=url;
  selectPose(custom);
}
try {
  const savedPortrait=localStorage.getItem(portraitKey);
  if (savedPortrait) showPortrait(savedPortrait);
} catch {}
function portraitMessage(message) {
  document.querySelectorAll('.portrait-status').forEach(node => node.textContent = message);
}
for (const input of document.querySelectorAll('.portrait-upload')) {
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      const photo = new Image();
      photo.src = url;
      await photo.decode();
      const size = Math.min(photo.naturalWidth,photo.naturalHeight);
      const square = document.createElement('canvas');
      square.width = square.height = Math.min(640,size);
      square.getContext('2d').drawImage(photo,(photo.naturalWidth-size)/2,(photo.naturalHeight-size)/2,size,size,0,0,square.width,square.height);
      const data = square.toDataURL('image/jpeg',.92);
      localStorage.setItem(portraitKey,data);
      showPortrait(data);
      portraitMessage('已保存在当前浏览器');
    } catch {
      portraitMessage('无法保存，请尝试其他图片或检查浏览器存储空间。');
    } finally {
      URL.revokeObjectURL(url);
      input.value = '';
    }
  };
}
document.querySelectorAll('.portrait-clear').forEach(button => button.onclick = () => {
  localStorage.removeItem(portraitKey);
  showPortrait(null);
  portraitMessage('');
});

const editMode = document.querySelector('#edit-mode');
editMode.onclick = () => {
  closeSettings();
  if (settingsSheet.open) settingsSheet.close();
  const editing = document.body.classList.toggle('editing');
  editMode.setAttribute('aria-pressed', String(editing));
};
if (location.hash === '#studio') location.replace('studio.html');
