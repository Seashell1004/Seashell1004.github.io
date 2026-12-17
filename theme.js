let themeInk='20,20,20',themeLine='#111',themeOutline='#aaa';
function setTheme(theme){if(!['light','dark','crt'].includes(theme))theme='light';document.documentElement.dataset.theme=theme;themeInk=theme==='crt'?'130,255,139':theme==='dark'?'220,225,232':'20,20,20';themeLine=theme==='crt'?'#82ff8b':theme==='dark'?'#e1e5eb':'#111';themeOutline=theme==='crt'?'#376e3e':theme==='dark'?'#69717d':'#aaa';document.querySelector('#theme-select').value=theme;if(document.querySelector('#theme-menu')){document.querySelector('#theme-menu summary').textContent={light:'浅色',dark:'黑夜',crt:'复古 CRT'}[theme];document.querySelectorAll('[data-theme-choice]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.themeChoice===theme)))}try{localStorage.setItem('honda-theme',theme)}catch{}}
document.querySelector('#theme-select').onchange=e=>setTheme(e.target.value);
let savedTheme='light';try{savedTheme=localStorage.getItem('honda-theme')||'light'}catch{}setTheme(savedTheme);

// A smooth radial displacement field bends the scene like a convex CRT faceplate.
const lensMap=document.createElement('canvas');lensMap.width=lensMap.height=192;
const lensContext=lensMap.getContext('2d'),lensPixels=lensContext.createImageData(192,192);
for(let y=0;y<192;y++)for(let x=0;x<192;x++){const nx=x/191*2-1,ny=y/191*2-1,r=(nx*nx+ny*ny)/2,index=(y*192+x)*4;lensPixels.data[index]=128+nx*r*100;lensPixels.data[index+1]=128+ny*r*100;lensPixels.data[index+2]=128;lensPixels.data[index+3]=255}
lensContext.putImageData(lensPixels,0,0);const lensData= lensMap.toDataURL();document.querySelector('#crt-displacement-image').setAttribute('href',lensData);document.querySelector('#crt-displacement-image').setAttributeNS('http://www.w3.org/1999/xlink','xlink:href',lensData);
const lensDefaults={enabled:true,strength:60,vignette:90,rimInset:0,rimWidth:2,rimOpacity:100};
let lensSettings={...lensDefaults};try{lensSettings={...lensSettings,...JSON.parse(localStorage.getItem('honda-crt-lens')||'{}')}}catch{}
function applyLens(){for(const [key,name,unit]of [['rimInset','inset','px'],['rimWidth','width','px'],['rimOpacity','opacity','']]){document.documentElement.style.setProperty('--crt-rim-'+name,unit?lensSettings[key]+unit:lensSettings[key]/100);document.querySelectorAll('.crt-rim-'+name).forEach(e=>e.value=lensSettings[key]);document.querySelectorAll('.crt-rim-'+name+'-value').forEach(e=>e.value=lensSettings[key])}document.documentElement.classList.toggle('crt-lens-on',lensSettings.enabled);document.querySelector('#crt-displacement').setAttribute('scale',lensSettings.strength);document.documentElement.style.setProperty('--crt-vignette',lensSettings.vignette/100);document.querySelectorAll('.crt-lens-enabled').forEach(e=>e.checked=lensSettings.enabled);document.querySelectorAll('.crt-lens-strength').forEach(e=>e.value=lensSettings.strength);document.querySelectorAll('.crt-lens-value').forEach(e=>e.value=lensSettings.strength);document.querySelectorAll('.crt-vignette').forEach(e=>e.value=lensSettings.vignette);document.querySelectorAll('.crt-vignette-value').forEach(e=>e.value=lensSettings.vignette);try{localStorage.setItem('honda-crt-lens',JSON.stringify(lensSettings))}catch{}}
document.querySelectorAll('.crt-lens-enabled').forEach(e=>e.onchange=()=>{lensSettings.enabled=e.checked;applyLens()});document.querySelectorAll('.crt-lens-strength').forEach(e=>e.oninput=()=>{lensSettings.strength=Number(e.value);applyLens()});document.querySelectorAll('.crt-vignette').forEach(e=>e.oninput=()=>{lensSettings.vignette=Number(e.value);applyLens()});applyLens();

// The filter belongs to a fixed viewport; scrolling never changes its geometry.
function syncLensViewport(){const width=window.innerWidth,height=window.innerHeight;const filter=document.querySelector('#crt-lens-filter'),map=document.querySelector('#crt-displacement-image');filter.setAttribute('filterUnits','userSpaceOnUse');filter.setAttribute('primitiveUnits','userSpaceOnUse');for(const [key,value]of Object.entries({x:-80,y:-80,width:width+160,height:height+160}))filter.setAttribute(key,value);for(const [key,value]of Object.entries({x:0,y:0,width,height}))map.setAttribute(key,value)}
window.addEventListener('resize',syncLensViewport);syncLensViewport();

for(const [key,name]of [['rimInset','inset'],['rimWidth','width'],['rimOpacity','opacity']])document.querySelectorAll('.crt-rim-'+name).forEach(input=>input.oninput=()=>{lensSettings[key]=Number(input.value);applyLens()});

// Clip final composited layers to the displaced rim, not the original viewport.
function syncScreenAperture(){
 const viewport=document.querySelector('#crt-viewport');
 if(document.documentElement.dataset.theme!=='crt'||!lensSettings.enabled){viewport.style.clipPath='';viewport.style.webkitClipPath='';return}
 const w=innerWidth,h=innerHeight,inset=lensSettings.rimInset;
 const rx=Math.min(Math.max(20,Math.min(w*.03,48)),Math.max(0,(w-2*inset)/2));
 const ry=Math.min(Math.max(24,Math.min(h*.04,50)),Math.max(0,(h-2*inset)/2));
 const corners=[[w-inset-rx,inset+ry,-Math.PI/2],[w-inset-rx,h-inset-ry,0],[inset+rx,h-inset-ry,Math.PI/2],[inset+rx,inset+ry,Math.PI]];
 const points=[];
 // Include straight segments: radial displacement curves even a straight source edge.
 const source=[];
 for(const [cx,cy,a]of corners){for(let j=0;j<=20;j++){const angle=a+j/20*Math.PI/2;source.push([cx+rx*Math.cos(angle),cy+ry*Math.sin(angle)])}}
 for(let i=0;i<source.length;i++){const a=source[i],b=source[(i+1)%source.length],steps=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/20));for(let j=0;j<steps;j++){const sx=a[0]+(b[0]-a[0])*j/steps,sy=a[1]+(b[1]-a[1])*j/steps;let x=sx,y=sy;for(let k=0;k<8;k++){const nx=Math.max(-1,Math.min(1,x/w*2-1)),ny=Math.max(-1,Math.min(1,y/h*2-1)),r=(nx*nx+ny*ny)/2;x=sx-lensSettings.strength*(.5/255+nx*r*100/255);y=sy-lensSettings.strength*(.5/255+ny*r*100/255)}points.push(x.toFixed(2)+'px '+y.toFixed(2)+'px')}}
 const polygon='polygon('+points.join(',')+')';viewport.style.clipPath=polygon;viewport.style.webkitClipPath=polygon;
}
const originalApplyLens=applyLens;applyLens=function(){originalApplyLens();syncScreenAperture()};
const originalSetTheme=setTheme;setTheme=function(theme){originalSetTheme(theme);syncScreenAperture()};
window.addEventListener('resize',syncScreenAperture);syncScreenAperture();

const cursorDefaults={size:50,width:2,opacity:70,glow:15,hLength:8.5,vLength:3,hWidth:2,vWidth:2,gap:5};
let cursorSettings={...cursorDefaults};try{cursorSettings={...cursorSettings,...JSON.parse(localStorage.getItem('honda-crt-cursor')||'{}')}}catch{}
function applyCursor(){
 for(const key of ['size','width','opacity','glow','hLength','vLength','hWidth','vWidth','gap']){const control=key.replace(/[A-Z]/g,c=>'-'+c.toLowerCase());document.querySelectorAll('.crt-cursor-'+control).forEach(e=>e.value=cursorSettings[key]);document.querySelectorAll('.crt-cursor-'+control+'-value').forEach(e=>e.value=cursorSettings[key])}
 const extent=2*(Math.max(cursorSettings.hLength,cursorSettings.vLength)+cursorSettings.gap+2);const size=Math.min(128,Math.max(24,extent*cursorSettings.size/32+cursorSettings.glow*2+12)),center=size/2,k=Math.min(cursorSettings.size/32,(size-12)/extent);
 const gap=cursorSettings.gap,hl=cursorSettings.hLength,vl=cursorSettings.vLength;
 const horizontal=`M${16-gap-hl} 16H${16-gap} M${16+gap} 16H${16+gap+hl}`;
 const vertical=`M16 ${16-gap-vl}V${16-gap} M16 ${16+gap}V${16+gap+vl}`;
 const shapes=`<path d="${horizontal}" stroke-width="${cursorSettings.hWidth/k}"/><path d="${vertical}" stroke-width="${cursorSettings.vWidth/k}"/><circle cx="16" cy="16" r="5" stroke-width="${cursorSettings.width/k}"/>`;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><defs><filter id="cursor-glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="${cursorSettings.glow/3}"/></filter></defs><g opacity="${cursorSettings.opacity/100}"><g transform="translate(${center-16*k} ${center-16*k}) scale(${k})" fill="none" stroke="#82ff8b"><g filter="url(#cursor-glow)" opacity=".65">${shapes}</g>${shapes}<circle cx="16" cy="16" r="1" fill="#82ff8b" stroke="none"/></g></g></svg>`;
 document.documentElement.style.setProperty('--crt-native-cursor',`url("data:image/svg+xml,${encodeURIComponent(svg)}") ${Math.round(center)} ${Math.round(center)}`);
 try{localStorage.setItem('honda-crt-cursor',JSON.stringify(cursorSettings))}catch{}
}
for(const key of ['size','width','opacity','glow','hLength','vLength','hWidth','vWidth','gap']){const control=key.replace(/[A-Z]/g,c=>'-'+c.toLowerCase());document.querySelectorAll('.crt-cursor-'+control).forEach(e=>e.oninput=()=>{cursorSettings[key]=Number(e.value);applyCursor()})}applyCursor();

document.querySelectorAll('[data-theme-choice]').forEach(button=>button.onclick=()=>{setTheme(button.dataset.themeChoice);document.querySelector('#theme-menu').open=false;document.querySelector('#theme-menu summary').focus()});


const navScroll = document.querySelector('#site-scroll');
const workSection = document.getElementById('work');
if (workSection) {
  const navLinks = document.querySelectorAll('header nav a');
  const aboutSection = document.getElementById('about');
  const siteHeader = document.querySelector('header');
  let currentSection;
  function updateNav() {
    const threshold = siteHeader.offsetHeight + 48;
    const atEnd = navScroll.scrollHeight - navScroll.scrollTop <= navScroll.clientHeight + 3;
    const next = atEnd || aboutSection.getBoundingClientRect().top <= threshold ? '#about'
      : !workSection.hidden && workSection.getBoundingClientRect().top <= threshold ? '#work' : '#';
    if (next === currentSection) return;
    currentSection = next;
    for (const link of navLinks) {
      if (link.getAttribute('href') === next) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
  }
  navScroll.addEventListener('scroll', updateNav, {passive:true});
  window.addEventListener('resize', updateNav);
  window.addEventListener('pageshow', updateNav);
  updateNav();
}
