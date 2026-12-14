const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),panel=document.querySelector('.person'),link=document.querySelector('#connector'),status=document.querySelector('#status');
let W,H,R,cx,cy,paintOffset=0,points=[],lon=30,lat=5,start=performance.now(),active=false,drag=null,moved=false,zoom=1,selected={lon:113.2644,lat:23.1291,name:'广州'},ready=false;const rad=Math.PI/180,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const defaults={"anchorX":0.42,"anchorY":0.58,"density":12.45,"height":0.04,"outline":false,"scale":1.88,"shape":"cone","sharpness":9.5,"twinkle":true,"twinkleMode":"independent","twinklePeriod":4,"twinkleStrength":1,"width":2,"x":0.15,"y":1.56};
let settings={...defaults};
const phoneGlobe = matchMedia('(max-width: 700px), (max-width: 950px) and (pointer: coarse)');
function layout() {
  const mobile = phoneGlobe.matches;
  R = mobile ? Math.min(W * .86, H * .62) * settings.scale / defaults.scale : Math.max(W*.57,H*.74)*settings.scale;
  cx = W * (settings.x + (mobile ? .17 : 0));
  cy = H * (settings.y - (mobile ? .69 : 0));
}
function mountain(distance){const d=distance/settings.width;if(settings.shape==='gaussian')return Math.exp(-d*d*settings.sharpness);if(settings.shape==='cone')return Math.pow(Math.max(0,1-d),settings.sharpness);return Math.exp(-d*settings.sharpness)}
function resize(){W=canvas.clientWidth;H=document.querySelector('.scene').clientHeight;paintOffset=document.querySelector('header').getBoundingClientRect().height;const d=Math.min(devicePixelRatio,2);canvas.width=W*d;canvas.height=(H+paintOffset)*d;ctx.setTransform(d,0,0,d,0,paintOffset*d);layout()}addEventListener('resize',resize);resize();
// Aim the raised point at the lower-left intersection of the thirds grid.
function arrivalRotation(){
 const x=(W*settings.anchorX-cx)/R,y=(cy-H*(settings.anchorY + (phoneGlobe.matches ? .09 : 0))-R*settings.height)/R;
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
  retry.hidden = true;
  loadNotice.hidden = false;
  loadNotice.textContent = '正在准备地图…';
  let worker;
  try {
    const response = await fetch('world.json');
    if (!response.ok) throw Error('地图加载失败');
    const world = await response.json();
    worker = new Worker('globe-sampler.js');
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
    status.textContent = '请重新加载';
  } finally {
    worker?.terminate();
  }
}

function drawPoints(now, lift, densityFactor) {
  const limit = settings.density * densityFactor / 23.25;
  const key = [limit,selected.lon,selected.lat,settings.shape,settings.width,settings.sharpness].join('/');
  if (key !== preparedKey) {
    preparedKey = key;
    const data = new Float32Array(points.length / 3 * 7);
    let n = 0;
    for (let i=0; i<points.length; i+=3) {
      const lo = points[i], la = points[i+1], weight = points[i+2];
      if (weight > limit) continue;
      const dl = (lo-selected.lon+540)%360-180;
      const distance = Math.hypot(dl*Math.cos(selected.lat*rad), la-selected.lat);
      const cosLat = Math.cos(la*rad);
      data[n++] = Math.sin(lo*rad)*cosLat;
      data[n++] = Math.cos(lo*rad)*cosLat;
      data[n++] = Math.sin(la*rad);
      data[n++] = mountain(distance);
      data[n++] = lo;
      data[n++] = la;
      data[n++] = weight;
    }
    prepared = data.subarray(0,n);
  }
  const a = Math.cos(lon*rad), b = Math.sin(lon*rad);
  const c = Math.cos(lat*rad), d = Math.sin(lat*rad);
  ctx.fillStyle = `rgb(${themeInk})`;
  for (let i=0; i<prepared.length; i+=7) {
    const x = cx + R*(prepared[i]*a-prepared[i+1]*b);
    if (x<0 || x>W) continue;
    const depth = prepared[i+1]*a+prepared[i]*b;
    const z = prepared[i+2]*d+depth*c;
    if (z<0) continue;
    const y = cy-R*(prepared[i+2]*c-depth*d+prepared[i+3]*settings.height*lift);
    if (y < -paintOffset || y>H) continue;
    ctx.globalAlpha = (.22+.65*z)*twinkleOpacity(prepared,i+4,now);
    ctx.beginPath();
    ctx.arc(x,y,.65+z*.55,0,7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function hash(value){const n=Math.sin(value*127.1+311.7)*43758.5453;return n-Math.floor(n)}
function twinkleOpacity(point,i,now){
 if(!settings.twinkle||reduced)return 1;
 const id=point[i+2]*100000+point[i]*97+point[i+1]*131;
 const phase=hash(id+3),speed=.65+hash(id+7)*.9;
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
let introductionOpen=true;
const coordinateButton=document.querySelector('.coordinate-toggle');
function toggleIntroduction(open=!introductionOpen){introductionOpen=open;coordinateButton.setAttribute('aria-expanded',String(open))}
document.querySelector('.window-close').onclick=()=>{toggleIntroduction(false);coordinateButton.focus()};coordinateButton.onclick=()=>toggleIntroduction();
document.querySelector('header nav').addEventListener('click', () => closeSettings());
let targetLon=lon,targetLat=lat,velocityLon=0,velocityLat=0,lastFrame=0,lastPointerTime=0;
let globeVisible = true;
let globeFrame = 0;

function scheduleGlobeFrame() {
  if (ready && globeVisible && !document.hidden && !globeFrame) {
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

function draw(now){globeFrame=0;const dt=Math.min((now-(lastFrame||now))/1000,.05);lastFrame=now;if(active){if(!drag){targetLon+=velocityLon*dt;targetLat=clamp(targetLat+velocityLat*dt,-80,80);const decay=Math.exp(-6*dt);velocityLon*=decay;velocityLat*=decay;if(Math.abs(targetLat)>=80)velocityLat=0}const follow=reduced?1:1-Math.exp(-18*dt);lon+=(targetLon-lon)*follow;lat+=(targetLat-lat)*follow}ctx.clearRect(0,-paintOffset,W,H+paintOffset);if (warmup) start = now - (reduced ? 5000 : 0);
let t=(now-start)/1000;if(!active){const u=ease(t/2.4);const arrival=arrivalRotation();lon=30+(arrival.lon-30)*u;lat=5+(arrival.lat-5)*u}const lift=reduced?1:ease((t-2.3)/1.2),reveal=reduced?1:ease((t-3.5)/.8);if(settings.outline){ctx.strokeStyle=themeOutline;ctx.lineWidth=.7;ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.stroke()}const target=project(selected.lon,selected.lat);const densityFactor = phoneGlobe.matches ? clamp(R / 1000, .22, 1) ** 1.5 : 1;
drawPoints(now,lift,densityFactor);
if (warmup) {
  warmup = false;
  loadNotice.hidden = true;
  start = performance.now() - (reduced ? 5000 : 0);
}
const py=target.y-R*settings.height*lift;const visible=target.z>0&&target.x>0&&target.x<W&&py>0&&py<H;if(visible){ctx.strokeStyle=themeLine;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(target.x,target.y);ctx.lineTo(target.x,py);ctx.stroke();ctx.fillStyle=themeLine;ctx.beginPath();ctx.arc(target.x,py,4.2,0,7);ctx.fill();ctx.beginPath();ctx.arc(target.x,py,9,0,7);ctx.stroke()}coordinateButton.hidden=!visible||reveal<.95;coordinateButton.style.left=target.x+'px';coordinateButton.style.top=py+'px';const showIntro=visible&&introductionOpen;panel.setAttribute('aria-hidden',String(!showIntro));panel.classList.toggle('unrolled',showIntro && reveal>.55);panel.style.pointerEvents=showIntro&&reveal>.95?'auto':'none';panel.inert=!showIntro||reveal<.95;const box=panel.getBoundingClientRect(),bounds=document.querySelector('.scene').getBoundingClientRect(),ex=box.left-bounds.left,ey=box.top-bounds.top+box.height*.55;link.setAttribute('viewBox',`0 0 ${W} ${H}`);const mobileLeader = compactLayout.matches && py > box.bottom - bounds.top;
const lineEnd = mobileLeader
  ? `L ${ex + box.width * .55} ${py - 22} V ${box.bottom - bounds.top}`
  : `L ${target.x+35} ${py-28} L ${ex-24} ${ey} L ${ex} ${ey}`;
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
  exploring = enabled;
  drag = touchStart = lastTap = null;
  velocityLon = velocityLat = 0;
  canvas.classList.toggle('exploring', enabled);
  exploreButton.textContent = enabled ? '退出探索' : '双击地球探索';
  exploreButton.setAttribute('aria-pressed', String(enabled));
}
exploreButton.onclick = event => {
  if (exploring || event.detail === 0 || (lastTap && event.timeStamp - lastTap.timeStamp < 360)) {
    setExploration(!exploring);
  } else lastTap = event;
};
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
 if(e.button!==0&&e.button!==2)return;e.preventDefault();active=true;targetLon=lon;targetLat=lat;velocityLon=velocityLat=0;lastPointerTime=performance.now();drag={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,lon,lat};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if (touchStart && Math.hypot(e.clientX-touchStart.clientX,e.clientY-touchStart.clientY)>12) touchStart = lastTap = null;
if(!drag)return;const now=performance.now(),dt=Math.max(.008,(now-lastPointerTime)/1000);const dx=e.clientX-drag.x,dy=e.clientY-drag.y;targetLon=drag.lon-dx*.14;targetLat=clamp(drag.lat+dy*.12,-80,80);velocityLon=clamp(velocityLon*.4-(e.clientX-drag.lastX)*.14/dt*.6,-180,180);velocityLat=clamp(velocityLat*.4+(e.clientY-drag.lastY)*.12/dt*.6,-120,120);drag.lastX=e.clientX;drag.lastY=e.clientY;lastPointerTime=now});
canvas.addEventListener('pointerup',()=>{if(performance.now()-lastPointerTime>100||reduced)velocityLon=velocityLat=0;drag=null});
canvas.addEventListener('pointercancel',()=>{drag=null;velocityLon=velocityLat=0});
canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();if(!active){targetLon=lon;targetLat=lat}active=true;velocityLon=velocityLat=0;targetLon+=e.key==='ArrowLeft'?-5:e.key==='ArrowRight'?5:0;targetLat=clamp(targetLat+(e.key==='ArrowUp'?5:e.key==='ArrowDown'?-5:0),-80,80)});
function replay(){toggleIntroduction(true);drag=null;velocityLon=velocityLat=0;active=false;start=performance.now();if(reduced)start-=5000}document.querySelector('#replay').onclick=replay;document.querySelector('#retry').onclick=load;document.querySelector('#location').onchange=e=>{const [lo,la]=e.target.value.split(',').map(Number);selected={lon:lo,lat:la,name:e.target.selectedOptions[0].textContent};document.querySelector('#city').textContent=selected.name;document.querySelector('#coordinates').textContent=`${la.toFixed(4)}° N / ${lo.toFixed(4)}° E`;replay()};document.querySelector('#custom').onsubmit=e=>{e.preventDefault();const data=new FormData(e.target);selected={lon:Number(data.get('longitude')),lat:Number(data.get('latitude')),name:'所选位置'};document.querySelector('#city').textContent=selected.name;document.querySelector('#coordinates').textContent=`${selected.lat.toFixed(4)}° / ${selected.lon.toFixed(4)}°`;replay()};load();

const visual=document.querySelector('#visual');
function syncControls(){for(const input of visual.querySelectorAll('[data-param]')){const key=input.dataset.param;if(input.type==='checkbox')input.checked=settings[key];else input.value=settings[key];const output=input.parentElement.querySelector('output');if(output)output.value=Number(settings[key]).toFixed(2)}}
visual.addEventListener('input',e=>{const key=e.target.dataset.param;if(!key)return;settings[key]=e.target.type==='checkbox'?e.target.checked:e.target.tagName==='SELECT'?e.target.value:Number(e.target.value);layout();if(key==='anchorX'||key==='anchorY'){active=false;start=performance.now()-5000}syncControls()});
document.querySelector('#reset-visual').onclick=()=>{settings={...defaults};layout();syncControls();replay()};syncControls();

const marginInput=document.querySelector('#gallery-margin');
function setGalleryMargin(value){document.querySelector('#gallery').style.setProperty('--gallery-margin',value+'vw');marginInput.value=value;document.querySelector('#gallery-margin-value').value=value+'%'}
marginInput.addEventListener('input',()=>setGalleryMargin(marginInput.value));
function resetGalleryMargin(){document.querySelector('#gallery').style.removeProperty('--gallery-margin');const value=matchMedia('(max-width:700px)').matches?6:7;marginInput.value=value;document.querySelector('#gallery-margin-value').value=value+'%'}
document.querySelector('#reset-gallery').onclick=resetGalleryMargin;
resetGalleryMargin();

const editableText=[
 ['brand','品牌名称','.brand-name'],['headline','首页主标题','h1'],['person-name','介绍名称','.person h2'],['bio','个人介绍','.person p'],['city-label','地点名称','#city'],['coordinates-label','坐标文字','#coordinates'],['work-link','进入作品链接','.view'],['work-title','作品页标题','.work-head h2'],['category-animation','分类：动画和视觉设计','[data-category="animation"]'],['category-heritage','分类：交互设计与游戏','[data-category="heritage"]'],['category-prototype','分类：Prototypes','[data-category="prototype"]'],['project-title','项目名称','#animation-work .work-info h3'],['project-type','项目类型','#animation-work .work-info p'],['project-link','观看作品链接','#animation-work .work-info a'],['footer','页脚文字','footer>span'],['nav-work','导航：作品','header nav a[href="#work"]'],['nav-about','导航：关于','header nav a[href="#about"]']
].map(([id,label,selector])=>{const element=document.querySelector(selector);return {id,label,element,initialHTML:element.innerHTML,initialStyle:element.getAttribute("style")}});
let textOverrides={};try{textOverrides=JSON.parse(localStorage.getItem('honda-text-settings')||'{}')}catch{}
const previousDefaults = {
  headline: '我是标题lalala',
  'person-name': 'HONDA TEC',
  bio: '我是一名动画、平面与叙事设计师。\n在图像、运动和故事之间创作。',
  footer: '点连接成线，线延展成面。'
};
for (const [key, value] of Object.entries(previousDefaults)) {
  if (textOverrides[key]?.content === value) delete textOverrides[key].content;
}
const fonts={'inherit':'跟随页面','"Bauhaus 93", "PingFang SC", sans-serif':'Bauhaus 93','Arial, "PingFang SC", sans-serif':'无衬线 / 黑体','"Helvetica Neue", "PingFang SC", sans-serif':'Helvetica Neue','Georgia, "Songti SC", serif':'衬线 / 宋体','"Courier New", monospace':'等宽字体','"Kaiti SC", "STKaiti", serif':'楷体'};
function applyText(item,setting){if(setting.content!==undefined){item.element.textContent=setting.content;item.element.style.whiteSpace='pre-line'}if(setting.size)item.element.style.fontSize=setting.size+'px';if(setting.font)item.element.style.fontFamily=setting.font}
for(const item of editableText)if(textOverrides[item.id])applyText(item,textOverrides[item.id]);
function saveText(){try{localStorage.setItem('honda-text-settings',JSON.stringify(textOverrides))}catch{}}
for(const body of document.querySelectorAll('.text-body')){
 body.innerHTML='<label>选择文字<select class="text-target"></select></label><label>文字内容<textarea class="text-content"></textarea></label><label>字号（px）<input class="text-size" type="number" min="8" max="200" step="1"></label><label>字体<select class="text-font"></select></label><button class="text-reset" type="button">恢复这处文字</button><small>修改实时生效，并保存在当前浏览器。视频内文字由 Bilibili 提供。</small>';
 const target=body.querySelector('.text-target'),content=body.querySelector('.text-content'),size=body.querySelector('.text-size'),font=body.querySelector('.text-font');
 for(const item of editableText){const option=document.createElement('option');option.value=item.id;option.textContent=item.label;target.append(option)}
 for(const [value,label]of Object.entries(fonts)){const option=document.createElement('option');option.value=value;option.textContent=label;font.append(option)}
 function current(){return editableText.find(item=>item.id===target.value)}
 function sync(){const item=current();content.value=item.element.innerText;size.value=Math.round(parseFloat(getComputedStyle(item.element).fontSize));font.value=textOverrides[item.id]?.font||'inherit'}
 target.onchange=sync;
 content.oninput=()=>{const item=current();const setting=textOverrides[item.id]??={};setting.content=content.value;applyText(item,setting);saveText()};
 size.oninput=()=>{const value=Number(size.value);if(value<8||value>200)return;const item=current();const setting=textOverrides[item.id]??={};setting.size=value;applyText(item,setting);saveText()};
 font.onchange=()=>{const item=current();const setting=textOverrides[item.id]??={};setting.font=font.value;applyText(item,setting);saveText()};
 body.querySelector('.text-reset').onclick=()=>{const item=current();item.element.innerHTML=item.initialHTML;if(item.initialStyle===null)item.element.removeAttribute('style');else item.element.setAttribute('style',item.initialStyle);delete textOverrides[item.id];saveText();sync()};sync();
}

const logoDefaults={size:89,fit:'contain',src:'logo-custom-default.png'};
let logoSettings={...logoDefaults};
try{logoSettings={...logoSettings,...JSON.parse(localStorage.getItem('honda-logo-settings')||'{}')}}catch{}
function applyLogo(){const region=document.querySelector('.logo-region'),image=document.querySelector('#brand-logo');region.style.setProperty('--logo-size',logoSettings.size+'px');region.style.setProperty('--logo-fit',logoSettings.fit);image.src=logoSettings.src;image.alt=logoSettings.src==='logo-default.svg'?'点线面 Logo':'HONDA TEC Logo';document.querySelectorAll('.logo-size').forEach(e=>e.value=logoSettings.size);document.querySelectorAll('.logo-size-value').forEach(e=>e.value=logoSettings.size+' px');document.querySelectorAll('.logo-fit').forEach(e=>e.value=logoSettings.fit)}
function persistLogo(){try{localStorage.setItem('honda-logo-settings',JSON.stringify(logoSettings));document.querySelectorAll('.logo-status').forEach(e=>e.textContent='已保存')}catch{document.querySelectorAll('.logo-status').forEach(e=>e.textContent='图片过大，未能保存；请上传更小的图片。')}}
for(const body of document.querySelectorAll('.image-body')){
 body.querySelector('.logo-size').oninput=e=>{logoSettings.size=Number(e.target.value);applyLogo();persistLogo()};
 body.querySelector('.logo-fit').onchange=e=>{logoSettings.fit=e.target.value;applyLogo();persistLogo()};
 body.querySelector('.logo-upload').onchange=e=>{const file=e.target.files[0];if(!file)return;if(!file.type.startsWith('image/')){body.querySelector('.logo-status').textContent='请选择图片文件。';return}if(file.size>4*1024*1024){body.querySelector('.logo-status').textContent='请使用小于 4 MB 的图片。';return}const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{logoSettings.src=reader.result;applyLogo();persistLogo()};img.onerror=()=>body.querySelector('.logo-status').textContent='无法读取图片，请换一个文件。';img.src=reader.result};reader.readAsDataURL(file)};
 body.querySelector('.logo-reset').onclick=()=>{logoSettings={...logoDefaults};applyLogo();persistLogo();document.querySelectorAll('.logo-upload').forEach(e=>e.value='')};
}applyLogo();

const settingsPanels=[...document.querySelectorAll('.frame-panel,.image-panel,.text-panel,#visual,#work-visual,.controls details,#theme-menu')];
function closeSettings(except){settingsPanels.forEach(p=>{if(p!==except)p.open=false})}
settingsPanels.forEach(p=>p.addEventListener('toggle',()=>{if(p.open)closeSettings(p)}));
document.addEventListener('pointerdown',e=>{if(!settingsPanels.some(p=>p.contains(e.target)))closeSettings()});
document.querySelectorAll('a[href="#"],a[href="#work"]').forEach(a=>a.addEventListener('click',()=>closeSettings()));

document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(document.querySelector('dialog[open]'))return;if(settingsPanels.some(p=>p.open))closeSettings();else toggleIntroduction(false)}});

const frameDefaults={introX:73,introY:40,headerHeight:110,headerMargin:2.5,headerPadding:0,headerGap:20,glass:false,glassBlur:24,glassOpacity:35};
let frameSettings={...frameDefaults};try{frameSettings={...frameSettings,...JSON.parse(localStorage.getItem('honda-frame-settings')||'{}')}}catch{}
try{const previous=JSON.parse(localStorage.getItem('honda-frame-settings')||'{}');if(!('glass' in previous)){frameSettings.glass=!!(previous.introGlass||previous.sidebarGlass||previous.headerGlass);frameSettings.glassBlur=previous.introBlur??24;frameSettings.glassOpacity=previous.introOpacity??35}}catch{}
function applyFrame(){const root=document.documentElement;root.style.setProperty('--glass-blur',frameSettings.glassBlur+'px');root.style.setProperty('--glass-opacity',frameSettings.glassOpacity/100);root.classList.toggle('unified-glass',!!frameSettings.glass);for(const [key,css,unit]of [['introX','--intro-x','%'],['introY','--intro-y','%'],['headerHeight','--header-height','px'],['headerMargin','--header-margin','vw'],['headerPadding','--header-padding','px'],['headerGap','--header-gap','px']])root.style.setProperty(css,frameSettings[key]+unit);document.querySelectorAll('[data-frame]').forEach(input=>{if(input.type==='checkbox')input.checked=!!frameSettings[input.dataset.frame];else{input.value=frameSettings[input.dataset.frame];input.parentElement.querySelector('output').value=input.value}});resize()}
function saveFrame(){try{localStorage.setItem('honda-frame-settings',JSON.stringify(frameSettings))}catch{}}
document.querySelectorAll('[data-frame]').forEach(input=>input.addEventListener('input',()=>{frameSettings[input.dataset.frame]=input.type==='checkbox'?input.checked:Number(input.value);if(input.dataset.frame==='glassBlur'||input.dataset.frame==='glassOpacity')frameSettings.glass=true;applyFrame();saveFrame()}));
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
for(const image of document.querySelectorAll('.project-art img')){const themeImage=image.cloneNode();themeImage.className='cover-theme-image';themeImage.alt='';themeImage.setAttribute('aria-hidden','true');image.after(themeImage)}
document.querySelectorAll('.cover-filter-reset').forEach(e=>e.addEventListener('click',()=>{coverThemeEnabled=true;applyCoverTheme()}));applyCoverTheme();


const logoImage=document.querySelector('#brand-logo');logoImage.addEventListener('error',()=>{if(logoSettings.src!==logoDefaults.src){logoSettings={...logoDefaults};applyLogo();persistLogo()}});

// Keep the same controls and saved values when moving between screen sizes.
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

const siteScroll = document.getElementById('site-scroll');
function scrollToHome() {
  if (!location.hash) siteScroll.scrollTo({top:0, behavior:reduced ? 'instant' : 'smooth'});
}
window.addEventListener('hashchange', scrollToHome);
for (const homeLink of document.querySelectorAll('a[href="#"]')) {
  homeLink.addEventListener('click', () => requestAnimationFrame(scrollToHome));
}

const detail = document.querySelector('#project-detail');
const detailScroll = detail.querySelector('.detail-scroll');
const detailArt = detail.querySelector('.detail-art');
const detailDescription = detail.querySelector('.detail-description');
const detailActions = detail.querySelector('.detail-actions');
let detailSource;
let detailMotion;
let closingDetail = false;

function animateDetail(closing) {
  if (reduced || !detail.animate) return Promise.resolve();
  detailMotion?.cancel();
  const from = detailSource.getBoundingClientRect();
  const to = detail.getBoundingClientRect();
  const scale = from.width / to.width;
  const cut = Math.max(0, to.height - from.height / scale);
  const thumbnail = {
    transform: `translate(${from.left-to.left}px,${from.top-to.top}px) scale(${scale})`,
    clipPath: `inset(0 0 ${cut}px 0)`
  };
  const expanded = {transform:'translate(0,0) scale(1)',clipPath:'inset(0 0 0 0)'};
  detailMotion = detail.animate(closing ? [expanded,thumbnail] : [thumbnail,expanded], {
    duration: closing ? 300 : 480,
    easing: closing ? 'cubic-bezier(.38,0,.24,1)' : 'cubic-bezier(.2,.84,.24,1)'
  });
  return detailMotion.finished.catch(() => {});
}

function detailAction(label, handler) {
  const button = document.createElement('button');
  button.textContent = label;
  button.onclick = handler;
  detailActions.append(button);
  return button;
}

function displayCover() {
  const image = detailSource.querySelector('img').cloneNode();
  image.loading = 'eager';
  detailArt.replaceChildren(image);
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

function showDetail(cover) {
  detailSource = cover;
  const card = cover.closest('article');
  detail.querySelector('h2').textContent = card.querySelector('.work-info h3').textContent;
  detailDescription.replaceChildren(...Array.from(card.querySelectorAll('.work-info p,.lumen-description'), p => p.cloneNode(true)));
  detailActions.replaceChildren();
  displayCover();
  const videoPath = cover.dataset.media;
  const bilibili = card.querySelector('iframe');
  if (bilibili || videoPath?.endsWith('.mp4')) {
    const playback = detailAction('播放影片', () => {
      if (detailArt.querySelector('video,iframe')) {
        displayCover();
        playback.textContent = '播放影片';
        return;
      }
      const player = bilibili ? bilibili.cloneNode() : document.createElement('video');
      if (bilibili) {
        player.allow = 'autoplay; fullscreen';
        player.src = bilibili.dataset.src;
      } else {
        player.controls = true;
        player.playsInline = true;
        player.autoplay = true;
        player.src = videoPath;
      }
      detailArt.replaceChildren(player);
      playback.textContent = '返回封面';
      detailScroll.scrollTop = 0;
    });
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
  const link = card.querySelector('.work-info a');
  if (link) detailActions.append(link.cloneNode(true));
  detail.showModal();
  detailScroll.scrollTop = 0;
  cover.classList.add('detail-source');
  animateDetail(false);
}

async function dismissDetail() {
  if (closingDetail || !detail.open) return;
  closingDetail = true;
  detail.classList.add('leaving');
  detailScroll.scrollTop = 0;
  if (detailArt.querySelector('video,iframe')) displayCover();
  await animateDetail(true);
  detailSource.classList.remove('detail-source');
  detail.close();
  detailArt.replaceChildren();
  detail.classList.remove('leaving');
  detailSource.focus({preventScroll:true});
  closingDetail = false;
}
for (const cover of document.querySelectorAll('#gallery .project-art')) {
  cover.setAttribute('aria-haspopup','dialog');
  cover.setAttribute('aria-label','查看详情 · '+cover.closest('article').querySelector('h3').textContent);
  cover.addEventListener('click', event => {
    event.preventDefault();
    showDetail(cover);
  });
}
detail.querySelector('.detail-close').onclick = dismissDetail;
detail.addEventListener('cancel', event => {
  event.preventDefault();
  dismissDetail();
});
detail.addEventListener('click', event => {
  if (event.target === detail) dismissDetail();
});

const portrait = document.querySelector('.portrait-slot img');
const portraitKey = 'honda-intro-portrait';
function showPortrait(url) {
  portrait.hidden = !url;
  if (url) portrait.src = url;
  else portrait.removeAttribute('src');
}
try { showPortrait(localStorage.getItem(portraitKey)); } catch {}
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
