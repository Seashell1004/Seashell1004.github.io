const rad = Math.PI / 180;
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
function inside(x,y,r){let hit=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit}
let seed=771;function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}

self.onmessage = ({data:world}) => {
  const points = [];
for(const f of world.features){if(f.properties.NAME==='Antarctica')continue;const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;let area=0;for(const p of polys){const ring=p[0];for(let i=0;i<ring.length-1;i++){let dl=(ring[i+1][0]-ring[i][0])*rad;if(Math.abs(dl)>Math.PI)dl-=Math.sign(dl)*2*Math.PI;area+=dl*(2+Math.sin(ring[i][1]*rad)+Math.sin(ring[i+1][1]*rad))}}area=Math.abs(area)*6371*6371/2;const density=(f.properties.POP_EST||0)/Math.max(area,1);const chance=clamp(.12+Math.log1p(density)/7,.12,1);for(const p of polys){const ring=p[0],xs=ring.map(v=>v[0]),ys=ring.map(v=>v[1]);for(let y=Math.min(...ys);y<Math.max(...ys);y+=.135){const step=.135/Math.max(.22,Math.cos(y*rad));for(let x=Math.min(...xs);x<Math.max(...xs);x+=step){if(random()>chance)continue;const lo=x+random()*step,la=y+random()*.135;if(inside(lo,la,ring)&&!p.slice(1).some(h=>inside(lo,la,h)))points.push(lo,la,random())}}}}
  const buffer = new Float32Array(points);
  self.postMessage(buffer, [buffer.buffer]);
};
