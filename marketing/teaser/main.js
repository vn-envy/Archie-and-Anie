// Archie & Anie — launch teaser. Deterministic: every frame is a pure function of t (seconds).
// 120 BPM: one beat = 0.5 s, one bar = 2 s. window.renderAt(t) draws a frame; ?play previews in real time.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {LineSegments2} from 'three/addons/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/addons/lines/LineSegmentsGeometry.js';
import {LineMaterial} from 'three/addons/lines/LineMaterial.js';
import {FontLoader} from 'three/addons/loaders/FontLoader.js';
import {TextGeometry} from 'three/addons/geometries/TextGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const W=1920,H=1080,DURATION=74.5;
// ---------- math ----------
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const seg=(t,a,b)=>clamp((t-a)/(b-a));
const lerp=(a,b,x)=>a+(b-a)*x;
const E={
 outExpo:x=>x>=1?1:1-Math.pow(2,-10*x), inExpo:x=>x<=0?0:Math.pow(2,10*x-10),
 inOutExpo:x=>x<=0?0:x>=1?1:x<.5?Math.pow(2,20*x-10)/2:(2-Math.pow(2,-20*x+10))/2,
 outCubic:x=>1-Math.pow(1-x,3), inCubic:x=>x*x*x, inOutCubic:x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,
 outQuart:x=>1-Math.pow(1-x,4), inOutSine:x=>-(Math.cos(Math.PI*x)-1)/2,
 outBack:(x,s=1.7)=>x<=0?0:1+(s+1)*Math.pow(x-1,3)+s*Math.pow(x-1,2),
 outElastic:x=>x<=0?0:x>=1?1:Math.pow(2,-10*x)*Math.sin((x*10-.75)*(2*Math.PI)/3)+1,
};
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const nz=(t,s)=>Math.sin(t*13.1+s)*.5+Math.sin(t*27.7+s*2.3)*.3+Math.sin(t*5.3+s*3.7)*.2;
const beat=t=>t*2;
const beatPulse=(t,k=7)=>{const b=beat(t);return Math.exp(-(b-Math.floor(b))*k);};
const V=(x,y,z)=>new THREE.Vector3(x,y,z);

// ---------- hits: shake, chromatic aberration, glitch, flashes ----------
const HITS=[[2,{shake:.05}],[4,{ca:2.2,glitch:1,shake:.45}],[6,{ca:.8,shake:.25,glitch:.3}],[6.5,{ca:.8,shake:.25}],[7,{ca:.8,shake:.25,glitch:.3}],[7.5,{ca:1.2,shake:.3,glitch:.6}],
 [8,{ca:2.5,shake:.6}],[10,{ca:.4}],[16,{ca:.6,shake:.15}],[24,{ca:1.6,shake:.35,glitch:.4}],[28,{ca:1.2}],[32,{ca:2.5,shake:.6}],[34,{ca:1}],[40,{ca:2.5,shake:.7,glitch:.5}],
 [46,{ca:.6,shake:.12}],[48,{ca:.6,shake:.12}],[50,{ca:.4}],[52,{ca:.6,shake:.12}],[56,{ca:2,shake:.5}],[58,{ca:.9,shake:.2}],[60,{ca:.9,shake:.2}],[62,{ca:.9,shake:.2}],[64,{ca:2.4,shake:.6}],[72,{ca:.8}]];
const FLASH=[[8,.85],[24,.35],[32,.8],[40,.75],[56,.35],[64,.9]];
const envl=(t,key,k=5)=>{let s=0;for(const [ti,h] of HITS)if(t>=ti&&h[key])s+=h[key]*Math.exp(-(t-ti)*k);return s;};

// ---------- sound cues (read by the renderer to build the mix) ----------
const CUES=[];const cue=(t,s,g=0)=>CUES.push({t:+t.toFixed(3),s,g});
{const name='architecture_final_v7_REAL.png';for(let i=0;i<name.length;i+=2)cue(.35+i*.045,'tick',-14);}
cue(2,'click',-9);cue(2.5,'click',-11);cue(3,'click',-9);cue(4,'glitch',-6);cue(4,'boom',-7);
cue(6,'click',-5);cue(6.5,'click',-5);cue(7,'click',-5);cue(7.5,'glitch',-9);cue(6,'riser',-8);
cue(8,'impact',-3);cue(8.1,'sparkle',-8);cue(8.9,'whoosh',-10);
for(let i=0;i<12;i++)cue(10+i*.18,'tick',-15);cue(10,'popwin1',-9);cue(12,'whoosh',-8);cue(14,'click',-8);cue(14.5,'click',-9);cue(15,'click',-8);cue(15,'swell',-10);
cue(16,'swipe',-8);for(let i=0;i<7;i++){cue(16.5+i,'whoosh',-14);cue(16.75+i,'click',-8);}cue(23.3,'swipe',-8);
cue(24,'boom',-5);cue(24,'whoosh',-8);cue(25,'click',-6);cue(26,'click',-6);cue(27,'click',-6);cue(27.8,'whoosh',-7);cue(28.1,'sparkle',-11);
for(let j=0;j<6;j++)cue(28.6+j*.55,'tick',-11);cue(30,'click',-8);cue(30.5,'click',-8);cue(31,'click',-8);cue(31.5,'click',-8);cue(31,'swell',-9);
cue(32,'impact',-3);cue(32,'popwin2',-7);for(let i=0;i<4;i++)cue(32+i*.25,'click',-9);cue(33.6,'whoosh',-6);cue(34,'whoosh',-9);cue(34.5,'click',-9);cue(37.3,'click',-9);cue(38,'riser',-8);
cue(40,'impact',-2);cue(40,'boom',-6);cue(40.15,'sparkle',-8);cue(41.8,'whoosh',-9);
cue(42,'tick',-8);cue(42.5,'click',-10);cue(44,'tick',-8);cue(44.5,'click',-10);
cue(46,'swipe',-12);cue(46.5,'success1',-7);cue(48,'swipe',-12);cue(48.5,'success2',-7);cue(50,'swipe',-12);cue(50.5,'popwin1',-9);cue(52,'swipe',-12);cue(52.5,'success3',-6);cue(52.6,'sparkle',-10);
cue(54,'whoosh',-8);cue(55,'swell',-8);cue(56,'boom',-4);for(let i=0;i<14;i++)cue(56.05+i*.06,'tick',-14);cue(58,'click',-6);cue(58,'whoosh',-11);cue(60,'click',-6);cue(60,'whoosh',-11);
for(let i=0;i<4;i++)cue(62.2+i*.2,'click',-8);cue(62,'riser',-8);
cue(64,'impact',-2);cue(64.1,'sparkle',-6);cue(65.2,'whoosh',-12);cue(66.5,'click',-9);cue(68.5,'click',-10);cue(72,'success1',-6);cue(72,'boom',-9);
window.CUES=CUES;window.DURATION=DURATION;

// ---------- renderer ----------
const canvas=document.getElementById('gl');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
renderer.setPixelRatio(1);renderer.setSize(W,H,false);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const scene=new THREE.Scene();scene.background=new THREE.Color('#060609');
const fog=new THREE.FogExp2('#060609',0.02);scene.fog=fog;
const camera=new THREE.PerspectiveCamera(40,W/H,.05,400);
const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(new RoomEnvironment(),.04).texture;
scene.add(new THREE.AmbientLight('#8a86a8',.6));
const key=new THREE.DirectionalLight('#ffffff',2.2);key.position.set(5,10,7);scene.add(key);
const rim=new THREE.DirectionalLight('#b49aef',2.5);rim.position.set(-8,3,-6);scene.add(rim);

const composer=new EffectComposer(renderer);
composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(W,H),.85,.55,.8);composer.addPass(bloom);
composer.addPass(new OutputPass());
const finalPass=new ShaderPass({
 uniforms:{tDiffuse:{value:null},uTime:{value:0},uCA:{value:0},uGlitch:{value:0},uVig:{value:.55},uGrain:{value:.035}},
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D tDiffuse;uniform float uTime,uCA,uGlitch,uVig,uGrain;varying vec2 vUv;
 float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){vec2 uv=vUv;
  if(uGlitch>0.01){float row=floor(uv.y*36.);float r=h(vec2(row,floor(uTime*30.)));if(r<uGlitch*.45)uv.x+=(h(vec2(row,uTime))-.5)*.09*uGlitch;}
  vec2 d=uv-.5;float ca=(.0015+uCA*.006)*length(d)*2.;
  vec3 c=vec3(texture2D(tDiffuse,uv+d*ca).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-d*ca).b);
  float v=smoothstep(1.05,.25,length(d*vec2(1.,.85)));c*=mix(1.,v,uVig);
  c+=(h(uv*vec2(1920.,1080.)+fract(uTime*7.))-.5)*uGrain;
  gl_FragColor=vec4(c,1.);}`});
composer.addPass(finalPass);

// ---------- loading ----------
const loadImg=src=>new Promise((ok,bad)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>bad(Error('image '+src.slice(0,80)));i.src=src;});
const tex=c=>{const x=new THREE.CanvasTexture(c);x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=8;return x;};
function fitCanvas(img,maxSide=1024){const s=Math.min(1,maxSide/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c;}
function cover(img,w,h,{fx=.5,fy=.5}={}){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');const s=Math.max(w/img.width,h/img.height);const dw=img.width*s,dh=img.height*s;x.drawImage(img,(w-dw)*fx,(h-dh)*fy,dw,dh);return c;}
function roundRect(x,X,Y,w,h,r){x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath();}
function glowTexture(inner='#ffffff',outer='rgba(180,154,239,0)'){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,inner);g.addColorStop(.18,inner);g.addColorStop(.45,'rgba(180,154,239,.35)');g.addColorStop(1,outer);x.fillStyle=g;x.fillRect(0,0,128,128);return tex(c);}
function ringTexture(col='#8fe3c0'){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.strokeStyle=col;x.lineWidth=10;x.shadowColor=col;x.shadowBlur=24;x.beginPath();x.arc(128,128,100,0,Math.PI*2);x.stroke();return tex(c);}

// Parse the product's own rendered SVG: every component's isometric art, label and kind caption.
async function nodeArts(svg){
 const doc=new DOMParser().parseFromString(svg,'image/svg+xml');const out=new Map();
 await Promise.all([...doc.querySelectorAll('g[data-node]')].map(async g=>{
  const id=g.getAttribute('data-node');const accent=(g.getAttribute('style')||'').match(/--node-accent:\s*([^;]+)/)?.[1]?.trim()||'#b49aef';
  const texts=[...g.children].filter(n=>n.tagName==='text');
  const label=texts[0]?([...texts[0].querySelectorAll('tspan')].map(s=>s.textContent).join(' ')||texts[0].textContent):'';
  const caption=texts[1]?.textContent||'';
  const c=g.cloneNode(true);c.removeAttribute('transform');c.querySelectorAll('text,title').forEach(n=>n.remove());
  const xml=new XMLSerializer().serializeToString(c);
  const src=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-110 -90 220 180" width="440" height="360"><style>.aa-packet,.aa-active{opacity:0}</style>${xml}</svg>`;
  out.set(id,{img:await loadImg('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(src)),label,caption,accent});
 }));
 const edgeColor=new Map([...doc.querySelectorAll('path[data-edge]')].map(p=>[p.getAttribute('data-edge'),p.getAttribute('stroke')||'#b49aef']));
 return {arts:out,edgeColor};
}
function nodeTexture(art,light=false){
 const c=document.createElement('canvas');c.width=480;c.height=460;const x=c.getContext('2d');
 x.drawImage(art.img,20,0,440,360);x.textAlign='center';
 x.fillStyle=light?'#23242f':'#f3f5f8';x.font='600 34px "IBM Plex Sans"';x.fillText(art.label,240,354,460);
 x.fillStyle=art.accent;x.font='500 19px "IBM Plex Mono"';x.letterSpacing='3px';x.fillText(art.caption.toUpperCase(),240,400,460);
 return tex(c);
}

// ---------- fat lines with in-place updates and draw-on progress ----------
class FatLine{
 constructor(n,{color='#b49aef',width=2,opacity=1}={}){
  this.n=n;this.geo=new LineSegmentsGeometry();this.geo.setPositions(new Float32Array((n-1)*6));
  this.mat=new LineMaterial({color:new THREE.Color(color),linewidth:width,transparent:true,opacity,depthWrite:false});this.mat.resolution.set(W,H);
  this.obj=new LineSegments2(this.geo,this.mat);this.obj.frustumCulled=false;this.arr=this.geo.attributes.instanceStart.data.array;
 }
 set(p){const a=this.arr;for(let i=0;i<this.n-1;i++){const j=i*3,k=i*6;a[k]=p[j];a[k+1]=p[j+1];a[k+2]=p[j+2];a[k+3]=p[j+3];a[k+4]=p[j+4];a[k+5]=p[j+5];}this.geo.attributes.instanceStart.data.needsUpdate=true;}
 progress(p){this.geo.instanceCount=Math.max(0,Math.round(clamp(p)*(this.n-1)));}
}
function parsePath(d){const pts=[];let x=0,y=0,m;const re=/([MLHVC])([^MLHVCZz]*)/g;
 while((m=re.exec(d||''))){const v=m[2].trim().split(/[\s,]+/).filter(Boolean).map(Number);
  if(m[1]==='M'||m[1]==='L')for(let i=0;i+1<v.length;i+=2){x=v[i];y=v[i+1];pts.push([x,y]);}
  else if(m[1]==='H')for(const q of v){x=q;pts.push([x,y]);}
  else if(m[1]==='V')for(const q of v){y=q;pts.push([x,y]);}
  else if(m[1]==='C')for(let i=0;i+5<v.length;i+=6){x=v[i+4];y=v[i+5];pts.push([x,y]);}}
 return pts;}
// Resample a polyline to n points, keeping every corner exactly (orthogonal routes stay crisp).
function resample(pts,n){
 if(pts.length<2)pts=[pts[0]||[0,0,0],pts[0]||[0,0,0]];
 const lens=[];for(let i=1;i<pts.length;i++)lens.push(Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1],(pts[i][2]||0)-(pts[i-1][2]||0)));
 const tot=lens.reduce((a,b)=>a+b,0)||1;let counts=lens.map(l=>Math.max(1,Math.round(l/tot*(n-1))));
 let diff=(n-1)-counts.reduce((a,b)=>a+b,0);while(diff!==0){const i=counts.indexOf(Math.max(...counts));if(diff>0){counts[i]++;diff--;}else if(counts[i]>1){counts[i]--;diff++;}else break;}
 const out=[];for(let s=0;s<lens.length;s++){const a=pts[s],b=pts[s+1];for(let k=0;k<counts[s];k++){const f=k/counts[s];out.push(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,(a[2]||0)+((b[2]||0)-(a[2]||0))*f);}}
 const L=pts.at(-1);out.push(L[0],L[1],L[2]||0);while(out.length<n*3)out.push(L[0],L[1],L[2]||0);
 return {flat:new Float32Array(out.slice(0,n*3)),len:tot};}
function along(flat,u){const n=flat.length/3;const f=clamp(u)*(n-1);const i=Math.min(n-2,Math.floor(f)),r=f-i;return V(lerp(flat[i*3],flat[i*3+3],r),lerp(flat[i*3+1],flat[i*3+4],r),lerp(flat[i*3+2],flat[i*3+5],r));}

// ---------- the dotted canvas surface every board sits on ----------
function surface(w,h,color='#12131b',dot='#2c2f3d'){
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uC:{value:new THREE.Color(color)},uD:{value:new THREE.Color(dot)},uO:{value:1},uS:{value:new THREE.Vector2(w,h)}},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 vUv;uniform vec3 uC,uD;uniform float uO;uniform vec2 uS;void main(){vec2 p=vUv*uS/.24;vec2 g=fract(p)-.5;float d=smoothstep(.13,.06,length(g));vec2 e=min(vUv,1.-vUv)*uS;float edge=smoothstep(0.,1.6,min(e.x,e.y));gl_FragColor=vec4(mix(uC,uD,d),uO*edge*.92);}`});
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);mesh.renderOrder=-1;return mesh;}

// ---------- a live board from real engine output ----------
const GLOW=glowTexture();
function packetSprite(color='#ffffff',s=.32){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));sp.scale.set(s,s,1);return sp;}
async function buildBoard(geo,svg,{k=.01,width=2.2,center=null,light=false,N=64}={}){
 const {arts,edgeColor}=await nodeArts(svg);
 const cx=center?.[0]??geo.minX+geo.width/2,cy=center?.[1]??geo.minY+geo.height/2;
 const toW=(x,y,z=0)=>[(x-cx)*k,-(y-cy)*k,z];
 const g=new THREE.Group();const surf=surface(geo.width*k+1.5,geo.height*k+1.5);surf.position.set((geo.minX+geo.width/2-cx)*k,-(geo.minY+geo.height/2-cy)*k,-.02);g.add(surf);
 const nodes=new Map();
 for(const n of geo.nodes){const art=arts.get(n.id);if(!art)continue;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:nodeTexture(art,light),transparent:true,depthWrite:false}));
  sp.center.set(.5,1-180/460);sp.scale.set(240*k,230*k,1);sp.position.set(...toW(n.x,n.y,.3));sp.renderOrder=3;g.add(sp);
  nodes.set(n.id,{sp,art,base:sp.position.clone(),data:n});}
 const edges=new Map();
 for(const e of geo.edges){const pts=parsePath(e.d).map(p=>toW(p[0],p[1],.03));if(pts.length<2)continue;const rs=resample(pts,N);
  const fl=new FatLine(N,{color:edgeColor.get(e.id)||'#b49aef',width});fl.set(rs.flat);fl.obj.renderOrder=2;g.add(fl.obj);edges.set(e.id,{fl,flat:rs.flat,len:rs.len,data:e});}
 return {g,surf,nodes,edges,toW,k,arts,geo};
}

// ---------- scene A: stale diagrams ----------
function staleCard(seed){
 const r=rng(seed),c=document.createElement('canvas');c.width=800;c.height=560;const x=c.getContext('2d');
 const light=r()<.45;x.fillStyle=light?'#cfccc4':'#1a1a1f';x.fillRect(0,0,800,560);
 for(let i=0;i<2500;i++){x.fillStyle=`rgba(${light?'80,70,60':'255,255,255'},${r()*.05})`;x.fillRect(r()*800,r()*560,2,2);}
 const ink=light?'#6f6a64':'#5c5c68',txt=light?'#5a554f':'#8a8a96';
 x.fillStyle=light?'#bdb9b0':'#232329';x.fillRect(0,0,800,46);x.fillStyle=txt;x.font='500 20px "IBM Plex Mono"';
 const files=['architecture_final_v7_REAL.png','system-diagram (3).vsdx','infra_2023_DO_NOT_EDIT.drawio','arch-overview-OLD.pptx','whiteboard_IMG_4821.jpg','payments-flow-v2-final-final.png','services_map_copy(2).png','k8s-setup-notsure.drawio'];
 x.fillText(files[seed%files.length],18,30);
 const labels=['Service A','Legacy API','DB?','Auth (old)','Queue','Cron job','???','Payments v1','Monolith','Cache','Worker 2','Gateway'];
 const boxes=[];for(let i=0;i<6;i++){const b={x:40+r()*600,y:80+r()*380,w:120+r()*40,h:60};boxes.push(b);}
 x.lineWidth=2.5;x.strokeStyle=ink;
 for(let i=0;i<9;i++){const a=boxes[Math.floor(r()*6)],b=boxes[Math.floor(r()*6)];if(a===b)continue;x.setLineDash(r()<.4?[8,8]:[]);x.beginPath();x.moveTo(a.x+a.w/2,a.y+a.h/2);x.bezierCurveTo(r()*800,r()*560,r()*800,r()*560,b.x+b.w/2,b.y+b.h/2);x.stroke();}
 x.setLineDash([]);
 for(const b of boxes){x.fillStyle=light?'#d8d5ce':'#1d1d23';x.fillRect(b.x,b.y,b.w,b.h);x.strokeRect(b.x+(r()-.5)*4,b.y+(r()-.5)*4,b.w,b.h);x.fillStyle=txt;x.font='italic 24px "Instrument Serif"';x.fillText(labels[Math.floor(r()*labels.length)],b.x+12,b.y+38);}
 const bx=boxes[1];x.strokeStyle='#a1463f';x.lineWidth=4;x.beginPath();x.moveTo(bx.x,bx.y);x.lineTo(bx.x+bx.w,bx.y+bx.h);x.moveTo(bx.x+bx.w,bx.y);x.lineTo(bx.x,bx.y+bx.h);x.stroke();
 const notes=['who owns this?','outdated!!','TODO: update after migration','is this still used?','ask Dave','v2? v3?'];
 x.save();x.translate(480+r()*200,330+r()*120);x.rotate((r()-.5)*.3);x.fillStyle='rgba(190,172,96,.85)';x.fillRect(0,0,230,120);x.fillStyle='#3d372a';x.font='italic 30px "Instrument Serif"';
 const note=notes[Math.floor(r()*notes.length)];x.fillText(note.slice(0,16),16,50);x.fillText(note.slice(16),16,88);x.restore();
 if(r()<.7){x.save();x.translate(120+r()*300,180+r()*200);x.rotate(-.18);x.strokeStyle='rgba(176,70,62,.8)';x.lineWidth=4;x.strokeRect(0,0,420,64);x.fillStyle='rgba(176,70,62,.85)';x.font='600 22px "IBM Plex Mono"';x.fillText(['LAST UPDATED 14 MONTHS AGO','DEPRECATED — DO NOT TRUST','STATUS: UNKNOWN'][seed%3],18,40);x.restore();}
 return tex(c);
}

// ---------- the brand mark, in 3D: hexagonal frame, violet ring, packet ----------
function buildLogo(){
 const g=new THREE.Group();
 const hex=r=>{const pts=[];for(let i=0;i<6;i++){const a=Math.PI/6+i*Math.PI/3;pts.push(new THREE.Vector2(Math.cos(a)*r,Math.sin(a)*r));}return pts;};
 const shape=new THREE.Shape(hex(1.7));shape.holes.push(new THREE.Path(hex(1.22)));
 const hg=new THREE.ExtrudeGeometry(shape,{depth:.55,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:3});hg.rotateX(-Math.PI/2);
 const hm=new THREE.Mesh(hg,new THREE.MeshStandardMaterial({color:'#4c688c',emissive:'#1f3d6b',emissiveIntensity:.7,metalness:.35,roughness:.3}));
 const he=new THREE.LineSegments(new THREE.EdgesGeometry(hg,25),new THREE.LineBasicMaterial({color:'#9cc8f5',transparent:true,opacity:.9}));
 const ring=new THREE.LatheGeometry([new THREE.Vector2(1.08,0),new THREE.Vector2(1.34,0),new THREE.Vector2(1.34,.38),new THREE.Vector2(1.08,.38),new THREE.Vector2(1.08,0)],96);
 const rm=new THREE.Mesh(ring,new THREE.MeshStandardMaterial({color:'#5a4f86',emissive:'#5b3fc0',emissiveIntensity:.8,metalness:.35,roughness:.3,side:THREE.DoubleSide}));
 const re=new THREE.LineSegments(new THREE.EdgesGeometry(ring,30),new THREE.LineBasicMaterial({color:'#c9b8f5'}));
 const rg=new THREE.Group();rg.add(rm,re);rg.position.y=2.25;
 const cube=new THREE.Mesh(new THREE.BoxGeometry(.5,.5,.5),new THREE.MeshStandardMaterial({color:'#80b7f3',emissive:'#4d8fe0',emissiveIntensity:1.1,metalness:.2,roughness:.3}));
 const ball=new THREE.Mesh(new THREE.SphereGeometry(.24,32,16),new THREE.MeshStandardMaterial({color:'#d7c8ff',emissive:'#9b7cf0',emissiveIntensity:.9,roughness:.2}));
 const trail=packetSprite('#b49aef',.7);
 g.add(hm,he,rg,cube,ball,trail);
 return {g,hm,rg,cube,ball,trail};
}
function poseLogo(L,t,t0){
 const u=seg(t,t0+.25,t0+1.25),e=E.inOutCubic(u);
 L.cube.position.set(0,lerp(.28,2.44,e),0);L.cube.rotation.set(e*Math.PI,e*Math.PI*1.5,0);
 const m=seg(t,t0+1.15,t0+1.45);L.cube.scale.setScalar(Math.max(.001,1-m));L.ball.scale.setScalar(Math.max(.001,E.outBack(m)));
 const orbit=seg(t,t0+1.4,t0+3.2),a=E.inOutCubic(orbit)*Math.PI*2+Math.PI/2+(t>t0+3.2?(t-t0-3.2)*.6:0);
 const r=orbit>0?1.21:0;L.ball.position.set(Math.cos(a)*r,2.44,Math.sin(a)*r);
 L.trail.position.copy(m>0?L.ball.position:L.cube.position);L.trail.material.opacity=.9;
 L.rg.rotation.y=t*.3;
}

// ---------- DOM typography ----------
const ov=document.getElementById('ov'),veil=document.getElementById('veil'),black=document.getElementById('black');
function T(html,cls='',style={}){const d=document.createElement('div');d.className='t '+cls;if(/chip/.test(cls))d._disp='flex';d.innerHTML=html;Object.assign(d.style,style);ov.appendChild(d);return d;}
function split(d){const walk=n=>{for(const c of [...n.childNodes]){if(c.nodeType===3){const parts=c.textContent.split(/(\s+)/);const frag=document.createDocumentFragment();for(const p of parts){if(!p)continue;if(/^\s+$/.test(p)){frag.appendChild(document.createTextNode(p));continue;}const m=document.createElement('span');m.className='m';const w=document.createElement('span');w.className='w';w.textContent=p;m.appendChild(w);frag.appendChild(m);}c.replaceWith(frag);}else if(c.nodeType===1&&!c.classList.contains('m'))walk(c);}};walk(d);d._w=[...d.querySelectorAll('.w')];return d;}
function show(d,t,a,b){const on=t>=a&&t<=b;d.style.display=on?(d._disp||'block'):'none';return on;}
// Words rise out of a mask; on exit they continue up and out.
function words(d,t,t0,t1,{st=.06,dur=.6,outSt=.03,outDur=.4}={}){
 if(!show(d,t,t0,t1+outDur+d._w.length*outSt))return;
 d._w.forEach((w,i)=>{const a=E.outExpo(seg(t,t0+i*st,t0+i*st+dur)),b=E.inCubic(seg(t,t1+i*outSt,t1+i*outSt+outDur));w.style.transform=`translate3d(0,${(1-a)*115-b*115}%,0) rotate(${(1-a)*4}deg)`;});}
function slam(d,t,t0,t1,{from=1.45,blur=14,base='translate(-50%,-50%)'}={}){
 if(!show(d,t,t0,t1+.25))return;const a=seg(t,t0,t0+.4),e=E.outExpo(a),b=E.inCubic(seg(t,t1,t1+.22));
 d.style.opacity=Math.min(1,a*5)*(1-b);d.style.transform=`${base} scale(${lerp(from,1,e)*(1+b*.15)})`;d.style.filter=`blur(${(1-e)*blur+b*10}px)`;}
function fade(d,t,t0,t1,{dur=.4,y=24,base=''}={}){if(!show(d,t,t0,t1+dur))return;const a=E.outCubic(seg(t,t0,t0+dur)),b=E.inCubic(seg(t,t1,t1+dur));d.style.opacity=a*(1-b);d.style.transform=`${base} translateY(${(1-a)*y-b*y}px)`;}

// ---------- globals built in init ----------
let D,A={},B={},C={},Dn={},Es={},F={},G={},dust,logo,TXT={};

async function init(){
 await Promise.all(['400 40px "Instrument Serif"','italic 400 40px "Instrument Serif"','400 20px "IBM Plex Sans"','500 20px "IBM Plex Sans"','600 20px "IBM Plex Sans"','700 20px "IBM Plex Sans"','400 20px "IBM Plex Mono"','500 20px "IBM Plex Mono"'].map(f=>document.fonts.load(f)));
 D=await (await fetch('data.json')).json();
 const r=rng(42);

 // dust: slow violet particles everywhere
 {const n=1800,p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=(r()-.5)*70;p[i*3+1]=(r()-.5)*40;p[i*3+2]=(r()-.5)*120-20;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
  dust=new THREE.Points(g,new THREE.PointsMaterial({color:'#9d8ce0',size:.07,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false,map:GLOW}));scene.add(dust);}

 // A: stale field + tangle
 A.g=new THREE.Group();scene.add(A.g);A.cards=[];
 for(let i=0;i<34;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(3.2,2.24),new THREE.MeshBasicMaterial({map:staleCard(i*7+3),transparent:true,opacity:.9,side:THREE.DoubleSide}));
  const ang=r()*Math.PI*2,rad=3.5+r()*9;m.position.set(Math.cos(ang)*rad*1.3,Math.sin(ang)*rad*.62,-32+r()*42);m.rotation.set((r()-.5)*.5,(r()-.5)*.9,(r()-.5)*.5);
  m.userData={p:m.position.clone(),rot:m.rotation.clone(),s:r()*10};A.g.add(m);A.cards.push(m);}
 A.tangle=[];
 for(let i=0;i<30;i++){const ctrl=[];for(let j=0;j<7;j++)ctrl.push(V((r()-.5)*11,(r()-.5)*6,(r()-.5)*6));const pts=new THREE.CatmullRomCurve3(ctrl).getSpacedPoints(95).map(p=>[p.x,p.y,p.z]);
  const fl=new FatLine(96,{color:'#77778a',width:1.8,opacity:.6});A.tangle.push({fl,chaos:resample(pts,96).flat,seed:r()*10});scene.add(fl.obj);}

 // B/F: our own repository, drawn from code facts, and its six later commits
 const hist=D.history,last=hist.at(-1).geo;const center=[last.minX+last.width/2,last.minY+last.height/2];
 B.board=await buildBoard(hist[0].geo,last.svg,{center,k:.01});
 B.board.edges.forEach(e=>e.fl.obj.visible=false);
 B.pose=new THREE.Group();B.pose.rotation.x=-1.0;B.pose.position.set(0,-1.5,0);B.pose.add(B.board.g);scene.add(B.pose);B.pose.updateMatrixWorld(true);
 // tangle targets: the real routes, in world space
 const edgeList=[...B.board.edges.values()];
 A.tangle.forEach((T,i)=>{const e=edgeList[i%edgeList.length];const pts=[];for(let j=0;j<e.flat.length;j+=3){const v=V(e.flat[j],e.flat[j+1],e.flat[j+2]).applyMatrix4(B.board.g.matrixWorld);pts.push([v.x,v.y,v.z]);}
  T.route=resample(pts,96).flat;T.color=new THREE.Color(e.fl.mat.color);});
 B.packets=A.tangle.map(()=>{const s=packetSprite('#ffffff',.35);scene.add(s);return s;});
 B.nodeOrder=[...B.board.nodes.values()].sort((a,b)=>a.data.x-b.data.x||a.data.y-b.data.y);
 logo=buildLogo();scene.add(logo.g);

 // F: history states over the same sprites
 F.states=[];
 for(const [i,h] of hist.entries()){const lines=new Map();
  const toW=B.board.toW;for(const e of h.geo.edges){const pts=parsePath(e.d).map(p=>toW(p[0],p[1],.03));if(pts.length<2)continue;const rs=resample(pts,64);
   const fl=new FatLine(64,{color:'#b49aef',width:2.2});fl.set(rs.flat);fl.obj.visible=false;B.board.g.add(fl.obj);lines.set(e.id,{fl,flat:rs.flat});}
  const pos=new Map(h.geo.nodes.map(n=>[n.id,V(...toW(n.x,n.y,.3))]));F.states.push({h,lines,pos});}
 // sprites for components added later
 const {arts:finalArts}=await nodeArts(last.svg);
 for(const n of last.nodes)if(!B.board.nodes.has(n.id)){const art=finalArts.get(n.id);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:nodeTexture(art),transparent:true,depthWrite:false}));sp.center.set(.5,1-180/460);sp.scale.set(2.4,2.3,1);sp.renderOrder=3;B.board.g.add(sp);B.board.nodes.set(n.id,{sp,art,base:V(...B.board.toW(n.x,n.y,.3)),data:n,late:true});}
 F.ringTex=ringTexture('#8fe3c0');F.rings=[0,1,2].map(()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:F.ringTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));B.board.g.add(s);return s;});
 F.sparks=[];for(let i=0;i<36;i++){const s=packetSprite('#8fe3c0',.22);B.board.g.add(s);F.sparks.push({s,a:r()*Math.PI*2,v:1.2+r()*2.2,z:r()*1.5});}
 F.beam=new THREE.Mesh(new THREE.PlaneGeometry(.18,last.height*.01+1.5),new THREE.MeshBasicMaterial({color:'#b49aef',transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));B.board.g.add(F.beam);
 F.beamGlow=new THREE.Mesh(new THREE.PlaneGeometry(2.2,last.height*.01+1.5),new THREE.MeshBasicMaterial({map:(()=>{const c=document.createElement('canvas');c.width=256;c.height=4;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,256,0);g.addColorStop(0,'rgba(180,154,239,0)');g.addColorStop(.5,'rgba(180,154,239,.55)');g.addColorStop(1,'rgba(180,154,239,0)');x.fillStyle=g;x.fillRect(0,0,256,4);return tex(c);})(),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));B.board.g.add(F.beamGlow);
 // PRO in chrome
 const font=await new Promise((ok,bad)=>new FontLoader().load('node_modules/three/examples/fonts/helvetiker_bold.typeface.json',ok,undefined,bad));
 const pg=new TextGeometry('PRO',{font,size:2.6,depth:.7,curveSegments:10,bevelEnabled:true,bevelThickness:.07,bevelSize:.05,bevelSegments:4});pg.center();
 F.pro=new THREE.Mesh(pg,new THREE.MeshPhysicalMaterial({color:'#b3a2ea',metalness:1,roughness:.26,clearcoat:1,clearcoatRoughness:.1,envMapIntensity:.8,emissive:'#3a2a78',emissiveIntensity:.12}));
 F.proEdge=new THREE.LineSegments(new THREE.EdgesGeometry(pg,35),new THREE.LineBasicMaterial({color:'#c8b6ff',transparent:true,opacity:.35}));F.proG=new THREE.Group();F.proG.add(F.pro,F.proEdge);scene.add(F.proG);

 // C: importer cards, real fixtures → real diagrams
 C.g=new THREE.Group();C.g.position.set(0,0,-6);scene.add(C.g);C.cards=[];
 const names={mermaid:'MERMAID',compose:'DOCKER-COMPOSE',kubernetes:'KUBERNETES',terraform:'TERRAFORM',openapi:'OPENAPI',actions:'GITHUB ACTIONS',n8n:'N8N WORKFLOW'};
 for(const [i,im] of D.imports.entries()){
  const f=document.createElement('canvas');f.width=1350;f.height=900;const x=f.getContext('2d');
  x.fillStyle='#0f1016';x.fillRect(0,0,1350,900);x.fillStyle='#181a24';x.fillRect(0,0,1350,84);
  ['#ff6b6b','#f7c948','#5fd38d'].forEach((c,j)=>{x.fillStyle=c;x.beginPath();x.arc(40+j*30,42,9,0,7);x.fill();});
  x.fillStyle='#d6d3e2';x.font='500 30px "IBM Plex Mono"';x.fillText(im.file,150,53);
  x.font='500 22px "IBM Plex Mono"';x.letterSpacing='3px';const bw=x.measureText(names[im.format]).width+36;x.fillStyle='#b49aef22';roundRect(x,1350-bw-30,22,bw,42,8);x.fill();x.fillStyle='#c9b8f5';x.fillText(names[im.format],1350-bw-12,51);x.letterSpacing='0px';
  x.font='400 29px "IBM Plex Mono"';im.source.slice(0,17).forEach((l,j)=>{const y=140+j*44;x.fillStyle='#4a4d5e';x.fillText(String(j+1).padStart(2,' '),30,y);
   const s=l.replace(/\t/g,'  ').slice(0,64);const m=s.match(/^(\s*-?\s*)([\w.\-"/$@]+)(\s*[:=]|\s*-->|\s*\{)?(.*)$/);
   if(m){x.fillStyle='#e6e3f0';x.fillText(m[1],100,y);let X=100+x.measureText(m[1]).width;x.fillStyle=m[3]?'#b49aef':'#e6e3f0';x.fillText(m[2],X,y);X+=x.measureText(m[2]).width;x.fillStyle='#8a879b';x.fillText(m[3]||'',X,y);X+=x.measureText(m[3]||'').width;x.fillStyle='#80b7f3';x.fillText(m[4],X,y);}else{x.fillStyle='#e6e3f0';x.fillText(s,100,y);}});
  const img=await loadImg('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(im.geo.svg));
  const b=document.createElement('canvas');b.width=1350;b.height=900;const y=b.getContext('2d');y.fillStyle='#171923';y.fillRect(0,0,1350,900);
  const s=Math.min(1250/img.width,760/img.height);y.drawImage(img,(1350-img.width*s)/2,(860-img.height*s)/2+10,img.width*s,img.height*s);
  y.fillStyle='#b49aef';y.font='500 24px "IBM Plex Mono"';y.letterSpacing='3px';y.fillText(`${im.geo.nodes.length} COMPONENTS · ${im.geo.edges.length} LINKS · ${Math.ceil(im.ms)} MS · 0 AI CALLS`,40,868);
  const card=new THREE.Group(),front=new THREE.Mesh(new THREE.PlaneGeometry(5.4,3.6),new THREE.MeshBasicMaterial({map:tex(f),transparent:true})),back=new THREE.Mesh(new THREE.PlaneGeometry(5.4,3.6),new THREE.MeshBasicMaterial({map:tex(b),transparent:true}));
  back.rotation.y=Math.PI;front.position.z=.01;back.position.z=-.01;
  const edge=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(5.42,3.62,.02)),new THREE.LineBasicMaterial({color:'#b49aef',transparent:true,opacity:.6}));
  card.add(front,back,edge);C.g.add(card);C.cards.push({card,front,back,edge});}

 // D: the real studio, then the studio's own sample diagram in four palettes
 const studioImg=await loadImg('assets/studio.png');
 {const c=document.createElement('canvas');c.width=2400;c.height=1500;const x=c.getContext('2d');roundRect(x,0,0,2400,1500,36);x.clip();x.drawImage(studioImg,0,0);
  Dn.studio=new THREE.Mesh(new THREE.PlaneGeometry(16,10),new THREE.MeshBasicMaterial({map:tex(c),transparent:true,color:'#d6d6de'}));scene.add(Dn.studio);
  const gl=document.createElement('canvas');gl.width=gl.height=256;const y=gl.getContext('2d');const gr=y.createRadialGradient(128,128,20,128,128,128);gr.addColorStop(0,'rgba(143,120,230,.55)');gr.addColorStop(1,'rgba(143,120,230,0)');y.fillStyle=gr;y.fillRect(0,0,256,256);
  Dn.halo=new THREE.Mesh(new THREE.PlaneGeometry(26,18),new THREE.MeshBasicMaterial({map:tex(gl),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));Dn.halo.position.z=-.3;scene.add(Dn.halo);}
 const S=D.sample;const xs=S.nodes.map(n=>n.x),ys=S.nodes.map(n=>n.y);Dn.board=await buildBoard(S,S.palettes['mono-dark'],{k:5.1/(Math.max(...xs)-Math.min(...xs)),center:[(Math.max(...xs)+Math.min(...xs))/2,(Math.max(...ys)+Math.min(...ys))/2],width:2.6});
 Dn.pal={};for(const p of ['mono-dark','dark','light','mono-light']){const {arts}=await nodeArts(S.palettes[p]);Dn.pal[p]=new Map([...arts].map(([id,a])=>[id,nodeTexture(a,p.endsWith('light'))]));}
 Dn.pose=new THREE.Group();Dn.pose.add(Dn.board.g);scene.add(Dn.pose);
 Dn.flow=S.flows[0].edgeIds.map(id=>Dn.board.edges.get(id)).filter(Boolean);
 Dn.steps=[Dn.flow[0].data.s,...Dn.flow.map(e=>e.data.t)];
 Dn.packet=packetSprite('#ffffff',.5);Dn.board.g.add(Dn.packet);

 // E: share cards and a tunnel of real showcase renders
 const showNames=['prometheus-dark','tauri-dark','dify-ai-dark','deno-dark','rust-analyzer-dark','lettuce-dark','dify-deployment-dark','dify-execution-flow-dark','dify-ux-flow-dark','prometheus-light','tauri-light','dify-ai-light','rust-analyzer-light','lettuce-light','dify-ux-flow-light','deno-light','dify-deployment-light','dify-execution-flow-light'];
 const shows=await Promise.all(showNames.map(n=>loadImg(`assets/show/${n}.png`).then(i=>fitCanvas(i,1200))));
 const playImg=await loadImg('assets/play.png');
 const shareSpec=[[playImg,3.6,2.025,'X · 16:9',{fx:.5,fy:.55}],[shows[0],2.3,2.3,'LINKEDIN · 1:1'],[shows[3],1.45,2.58,'REELS · SHORTS · 9:16',{fy:.12}],[shows[1],2.0,2.5,'INSTAGRAM · 4:5']];
 Es.cards=shareSpec.map(([img,w,h,label,f])=>{const pw=Math.round(w*300),ph=Math.round(h*300),c=document.createElement('canvas');c.width=pw+24;c.height=ph+24+70;const x=c.getContext('2d');
  x.fillStyle='#8f86b8';roundRect(x,0,0,pw+24,ph+24,20);x.fill();x.save();roundRect(x,12,12,pw,ph,12);x.clip();x.drawImage(cover(img,pw,ph,f),12,12);x.restore();
  x.fillStyle='#e8e4f6';x.font='500 30px "IBM Plex Mono"';x.letterSpacing='4px';x.textAlign='center';x.fillText(label,(pw+24)/2,ph+24+50);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w*(pw+24)/pw,h*(ph+24+70)/ph),new THREE.MeshBasicMaterial({map:tex(c),transparent:true,side:THREE.DoubleSide,color:'#dcdae6'}));scene.add(m);return m;});
 Es.tunnel=new THREE.Group();scene.add(Es.tunnel);Es.panels=[];
 const showTex=shows.slice(0,9).map(c=>tex(cover(c,900,600)));
 for(let ring=0;ring<24;ring++)for(let s=0;s<8;s++){const a=s/8*Math.PI*2+ring*.2,z=-ring*4;const m=new THREE.Mesh(new THREE.PlaneGeometry(3.6,2.4),new THREE.MeshBasicMaterial({map:showTex[(ring*8+s*5)%showTex.length],side:THREE.DoubleSide,color:'#b8b6c8'}));
  m.position.set(Math.cos(a)*4.6,Math.sin(a)*4.6,z);m.lookAt(0,0,z);m.rotateZ(Math.PI/2);Es.tunnel.add(m);Es.panels.push(m);}

 buildText();
}

function buildText(){
 const X=TXT;
 X.fname=T('<span style="color:#6f6c80">&gt;</span> <span class="typed"></span><span class="caret">▍</span>','mono',{left:'120px',bottom:'110px',fontSize:'30px',letterSpacing:'.02em',textTransform:'none',color:'#b9b6c8'});
 X.fmeta=T('last edited 14 months ago · 3 owners · 0 of them still here','mono',{left:'120px',bottom:'66px',fontSize:'17px',color:'#6f6c80'});
 X.l1=split(T('Your architecture diagram','serif center',{fontSize:'150px'}));
 X.l2=split(T('<i>is already wrong.</i>','serif center',{fontSize:'190px'}));
 X.slams=['Stale.','Static.','<i>Tangled.</i>','Untrusted.'].map(s=>T(s,'serif center',{fontSize:'260px'}));
 X.word=T('Archie <i>&amp;</i> Anie','serif center',{fontSize:'170px',top:'70%'});
 X.wsub=T('STRUCTURE BECOMES MOTION','mono center',{fontSize:'20px',top:'80%',color:'#a9a4c4'});
 X.b1=split(T('Diagrams that <i>draw themselves.</i>','serif',{left:'110px',top:'90px',fontSize:'104px'}));
 X.b2=split(T('Same input. Same diagram. <i>Every time.</i>','serif',{left:'110px',top:'90px',fontSize:'104px'}));
 X.bchip=T('<span class="dot"></span>OUR OWN REPO · 23 COMPONENTS · 30 ROUTES · 0 COLLISIONS · NO AI','mono chip',{left:'110px',bottom:'90px',fontSize:'18px'});
 X.c1=split(T('Paste <i>anything.</i>','serif',{left:'110px',top:'80px',fontSize:'120px'}));
 X.cfmt=T(['Mermaid','Compose','Kubernetes','Terraform','OpenAPI','Actions','n8n'].map(s=>`<span>${s}</span>`).join('<span style="opacity:.3"> / </span>'),'mono',{left:'110px',bottom:'80px',fontSize:'20px',color:'#6d6a7e'});
 X.cstat=T('<span class="dot" style="background:#8fe3c0;box-shadow:0 0 12px #8fe3c0"></span>0 AI CALLS · $0 · UNDER 80 MS','mono chip',{right:'110px',top:'100px',fontSize:'19px'});
 X.d1=split(T('Press <i>play.</i>','serif center',{top:'13%',fontSize:'110px'}));
 X.dmodes=T(['Play','Customize','Share'].map(s=>`<span class="md">${s}</span>`).join(''),'serif center',{top:'89%',fontSize:'64px'});
 X.dmodes.querySelectorAll('.md').forEach(s=>Object.assign(s.style,{margin:'0 40px',display:'inline-block'}));
 X.step=T('','',{left:'110px',bottom:'80px'});
 X.d2=split(T('Make it <i>yours.</i>','serif',{left:'110px',top:'80px',fontSize:'110px'}));
 X.dpal=T('','mono chip',{right:'110px',top:'104px',fontSize:'19px'});
 X.e1=split(T('Show what <i>you built.</i>','serif center',{top:'16%',fontSize:'120px'}));
 X.e2=split(T('One link. <i>It plays anywhere.</i>','serif center',{fontSize:'150px'}));
 X.e3=split(T('Every share is a <i>remix.</i>','serif center',{fontSize:'150px'}));
 X.echip=T('X · LINKEDIN · README · MP4 · GIF · SVG · PNG','mono chip',{left:'50%',top:'72%',fontSize:'19px'});
 X.f1=split(T('Your code changes. <i>Your diagram keeps up.</i>','serif center',{top:'78%',fontSize:'84px'}));
 X.fhead=T('<span class="dot" style="background:#8fe3c0;box-shadow:0 0 12px #8fe3c0"></span>PRO · WATCHING vn-envy/Archie-and-Anie · develop','mono',{left:'100px',top:'86px',fontSize:'18px',display:'none',color:'#bdb9cf'});
 X.rail=T(D.history.slice(1).map(h=>`<div class="row"><span class="hash">${h.commit}</span><span class="ttl">${h.title}</span><span class="badge"></span></div>`).join(''),'rail',{left:'84px',top:'150px',width:'760px'});
 X.shade=T('','',{left:'0',top:'0',width:'1100px',height:'1080px',background:'linear-gradient(90deg,#060609f2 0%,#060609d9 55%,#06060900 100%)'});ov.prepend(X.shade);
 X.pr=T('','pr',{left:'100px',top:'610px'});
 X.f2=split(T('6 commits. <i>0 model calls.</i> $0.','serif center',{top:'14%',fontSize:'110px'}));
 X.s=[['38/38','real code changes caught','replayed against 50 historical changes'],['66/69','required clauses located','by facts, before any model reads a line'],['$0','to keep the diagram current','6 commits analysed in about a second']].map(([n,c,s])=>T(`<div class="num">${n}</div><div class="cap">${c}</div><div class="sub">${s}</div>`,'stat center'));
 X.f3=split(T('Architecture that <i>keeps up.</i>','serif center',{top:'38%',fontSize:'140px'}));
 X.featRow=T(['PR architecture comments','Drift alerts','Architecture rules','Time-lapse changelog'].map(s=>`<span class="chip"><span class="dot"></span>${s}</span>`).join(''),'sans',{left:'50%',top:'64%',fontSize:'26px',gap:'18px',transform:'translateX(-50%)'});X.featRow._disp='flex';X.feats=[...X.featRow.children];
 X.g1=T('Archie <i>&amp;</i> Anie','serif center',{top:'69%',fontSize:'180px'});
 X.g2=split(T('Show how it <i>works.</i>','serif center',{top:'84%',fontSize:'70px'}));
 X.g3=T('<span class="chip">Free studio</span>&nbsp;&nbsp;<span class="chip">Pro for teams</span>&nbsp;&nbsp;<span class="chip"><span class="dot"></span>Launching soon</span>','sans center',{top:'93%',fontSize:'22px'});
}

// ---------- the timeline ----------
function look(p,tg,fov=40,roll=0){camera.position.copy(p);camera.up.set(Math.sin(roll),Math.cos(roll),0);camera.lookAt(tg);if(Math.abs(camera.fov-fov)>1e-4){camera.fov=fov;camera.updateProjectionMatrix();}}
function catmull(pts,u){const c=new THREE.CatmullRomCurve3(pts,false,'centripetal');return c.getPointAt(clamp(u));}

function sceneA(t){
 const on=t<9.4;A.g.visible=t<8.2;
 // cards drift; implode into the centre on the riser
 const imp=E.inExpo(seg(t,7.2,8));
 A.cards.forEach((m,i)=>{const u=m.userData;m.position.set(u.p.x*(1-imp),u.p.y*(1-imp)+Math.sin(t*.5+u.s)*.25,lerp(u.p.z,0,imp));m.rotation.set(u.rot.x+t*.05,u.rot.y+Math.sin(t*.4+u.s)*.12+imp*4,u.rot.z);m.scale.setScalar(1-imp*.9);
  m.material.opacity=.9*seg(t,.1+i*.02,.9+i*.02)*(1-seg(t,7.8,8));});
 // tangle → routes
 A.tangle.forEach((T,i)=>{T.fl.obj.visible=on||t<16.2;if(!T.fl.obj.visible)return;
  const m=E.inOutExpo(seg(t,8+i*.012,9.1+i*.012)),out=T.fl.arr?null:null;const p=new Float32Array(96*3),w=1-m;
  for(let j=0;j<96;j++){const k=j*3,wob=.35*w*(1+env4(t));p[k]=lerp(T.chaos[k]+Math.sin(t*1.3+j*.19+T.seed)*wob,T.route[k],m);p[k+1]=lerp(T.chaos[k+1]+Math.cos(t*1.1+j*.23+T.seed)*wob,T.route[k+1],m);p[k+2]=lerp(T.chaos[k+2]+Math.sin(t*.9+j*.13)*wob,T.route[k+2],m);}
  if(t<8){const rot=t*.12;for(let j=0;j<96;j++){const k=j*3,x=p[k],z=p[k+2];p[k]=x*Math.cos(rot)-z*Math.sin(rot);p[k+2]=x*Math.sin(rot)+z*Math.cos(rot);}}
  T.fl.set(p);
  const grey=new THREE.Color('#6d6d80'),red=new THREE.Color('#b0463e');const c=grey.clone().lerp(red,t>3.9&&t<8?.35*beatPulse(t,4):0).lerp(T.color,m);T.fl.mat.color.copy(c);
  T.fl.mat.opacity=(t<8?.55*seg(t,.2,2):lerp(.55,1,m))*(1-seg(t,15.6,16.1));T.fl.mat.linewidth=lerp(1.8,2.4,m);T.fl.progress(t<8?seg(t,.2,3.2):1);});
 function env4(t){return envl(t,'shake',3)*2;}
 if(t<8){const z=lerp(17,5.5,E.inOutSine(seg(t,0,8)))+imp*-2,sh=envl(t,'shake',6);
  look(V(nz(t,1)*sh+Math.sin(t*.4)*.6,nz(t,2)*sh+Math.cos(t*.3)*.3,z),V(0,0,-12),lerp(42,48,imp),Math.sin(t*.25)*.05+nz(t,5)*sh*.05);}
 // typography
 const X=TXT;const typed=Math.floor(seg(t,.35,1.7)*30);if(show(X.fname,t,.2,3.8)){X.fname.querySelector('.typed').textContent='architecture_final_v7_REAL.png'.slice(0,typed);X.fname.querySelector('.caret').style.opacity=Math.floor(t*4)%2?1:0;X.fname.style.opacity=1-seg(t,3.4,3.8);}
 fade(X.fmeta,t,1.9,3.4);
 words(X.l1,t,2,3.75,{st:.5,dur:.55});
 if(show(X.l2,t,4,5.95)){words(X.l2,t,4,5.6,{st:.05,dur:.45});const g=Math.max(0,1-(t-4)/.5);X.l2.style.textShadow=g>0?`${(nz(t*3,1))*14*g}px 0 #ff3d6e, ${-nz(t*3,2)*14*g}px 0 #3de0ff`:'none';}
 X.slams.forEach((d,i)=>slam(d,t,6+i*.5,6.45+i*.5,{from:1.3}));
}

function sceneB(t){
 const on=t>=7.9&&t<16.2;B.pose.visible=on;logo.g.visible=(t>=8&&t<10.9)||(t>=63.9);
 B.packets.forEach(s=>s.visible=false);
 if(!on)return;
 B.board.nodes.forEach(n=>{if(n.late)n.sp.visible=false;});F.rings.forEach(r=>r.visible=false);F.sparks.forEach(k=>k.s.visible=false);F.beam.visible=F.beamGlow.visible=false;
 B.board.surf.material.uniforms.uO.value=E.outCubic(seg(t,8.4,9.6))*(1-seg(t,15.6,16.1));
 B.nodeOrder.forEach((n,i)=>{const a=seg(t,10+i*.085,10.45+i*.085);n.sp.visible=a>0&&t<16.1;n.sp.scale.set(2.4*E.outBack(a),2.3*E.outBack(a),1);n.sp.position.copy(n.base);n.sp.material.opacity=1-seg(t,15.6,16.1);});
 // packets ride the routes once drawn
 A.tangle.forEach((T,i)=>{const s=B.packets[i];const u=((t-11.2)*.55+i*.37)%1;s.visible=t>11.2&&t<16;if(s.visible){s.position.copy(along(T.route,u));s.material.opacity=Math.min(1,(t-11.2)*2)*(1-seg(t,15.5,16));}});
 // camera
 let p,tg;if(t<10){p=V(0,4+ (t-8)*.8,21-(t-8)*.5);tg=V(0,.8,0);}else if(t<12){const u=E.inOutSine(seg(t,10,12));p=V(lerp(0,-3,u),lerp(5.6,9,u),lerp(20,17,u));tg=V(0,-1.5,-2);}
 else{const u=E.inOutCubic(seg(t,12,16));p=catmull([V(-3,9,17),V(-14,3.5,7),V(-2,2.2,4),V(12,3.2,6),V(16,6,12)],u);tg=catmull([V(0,-1.5,-2),V(-8,-1,-4),V(0,-1.8,-6),V(8,-1.5,-4),V(4,-1.5,-2)],u);}
 const sh=envl(t,'shake',6);p.x+=nz(t,1)*sh;p.y+=nz(t,2)*sh;
 if(t>=8)look(p,tg,t<12?44:48,t>12?Math.sin((t-12)/4*Math.PI)*.12:0);
 // logo rising from the board
 if(logo.g.visible&&t<11){const a=E.outExpo(seg(t,8.05,9.2)),o=E.inExpo(seg(t,10.1,10.8));logo.g.position.set(0,lerp(-4,2.6,a)+o*9,lerp(0,7.5,a)-o*4);logo.g.scale.setScalar(Math.max(.001,lerp(.2,1.25,a)*(1-o*.6)));logo.g.rotation.set(.18,lerp(-2.2,.55,a)+(t-8)*.25,0);poseLogo(logo,t,8.1);}
 const X=TXT;slam(X.word,t,8.75,10.1,{from:1.12,blur:18});fade(X.wsub,t,9.1,10.05,{base:'translate(-50%,-50%)'});
 words(X.b1,t,10.4,13.6,{st:.08});words(X.b2,t,14,15.5,{st:.28,dur:.5});
 fade(X.bchip,t,14.3,15.6);
}

function sceneC(t){
 const on=t>=15.9&&t<24.1;C.g.visible=on;if(!on)return;
 const R=7.2,n=C.cards.length;const u=clamp((t-16.45),0,n-1+.999),i0=Math.floor(u),fr=u-i0;
 const c=i0+E.inOutCubic(clamp(fr/.3))*(i0<n-1?1:0)*(t<16.45+n-1?1:0);
 const act=Math.round(c),col=E.inExpo(seg(t,23.3,23.9));
 C.cards.forEach((k,i)=>{const th=(i-c)*(Math.PI*2/n);const intro=E.outExpo(seg(t,15.95+i*.06,16.7+i*.06));
  const hold=i===act?Math.sin(clamp((u-i+.02)/.98)*Math.PI):0;const pull=E.outCubic(clamp(hold*1.6));
  const flip=i===act?E.inOutCubic(seg(u-i,.22,.5)):(i<act?1:0);
  k.card.position.set(Math.sin(th)*R*(1-col),Math.sin(t*.8+i)*.08,Math.cos(th)*R*(1-col)-lerp(40,0,intro)+pull*3.2);
  k.card.rotation.set(0,th+flip*Math.PI+col*3,0);k.card.scale.setScalar(Math.max(.001,(1-col)*(1+pull*.12)));
  k.edge.material.opacity=.25+pull*.75;
  k.front.material.opacity=k.back.material.opacity=(i===act?1:.55)*intro;});
 C.g.rotation.x=.05;
 const p=V(Math.sin(t*.35)*.8,.8+Math.sin(t*.5)*.2,9.2);look(p,V(0,0,-2),40);
 const X=TXT;words(X.c1,t,16.15,23.3);fade(X.cstat,t,17,23.3);
 if(show(X.cfmt,t,16.3,23.7)){X.cfmt.style.opacity=seg(t,16.3,16.8)*(1-seg(t,23.3,23.7));[...X.cfmt.children].filter(s=>!s.style.opacity).forEach((s,i)=>{s.style.color=i===act?'#f4f2fb':'';s.style.textShadow=i===act?'0 0 18px #b49aef':'none';});}
}

function sceneD(t){
 const on=t>=23.9&&t<32.4;Dn.studio.visible=Dn.halo.visible=on&&t<28.6;Dn.pose.visible=on&&t>=27.9;if(!on)return;
 const intro=E.outExpo(seg(t,24,25.2)),dive=E.inExpo(seg(t,27.8,28.35));
 Dn.studio.position.set(0,0,lerp(-6,0,intro));Dn.studio.rotation.set(lerp(.3,0,intro),lerp(-.9,-.12,intro)+E.inOutSine(seg(t,25,27.8))*.12,0);
 Dn.studio.material.opacity=1-seg(t,28.05,28.5);Dn.halo.material.opacity=.45*intro*(1-dive);
 // the sample board takes over the studio canvas and lifts into 3D
 const lift=E.inOutCubic(seg(t,28.2,29.3));
 Dn.pose.position.set(lerp(.26,0,lift),lerp(-.38,-.5,lift),.15);Dn.pose.rotation.set(lerp(0,-.72,lift),0,0);Dn.pose.scale.setScalar(lerp(1,1.25,lift));
 Dn.board.surf.material.uniforms.uO.value=seg(t,28.1,28.5);
 // palette swaps on the beat
 const pals=['mono-dark','dark','light','mono-light','dark'],pi=t<30?0:Math.min(4,1+Math.floor((t-30)*2));const pal=pals[pi],light=pal.endsWith('light');
 Dn.board.nodes.forEach((n,id)=>{n.sp.material.map=Dn.pal[pal].get(id);n.sp.material.opacity=seg(t,28.05,28.4);const pop=beatPulse(t,9)*(t>=30&&t<32?1:0);n.sp.scale.set(240*Dn.board.k*(1+pop*.08),230*Dn.board.k*(1+pop*.08),1);});
 const U=Dn.board.surf.material.uniforms;U.uC.value.set(light?'#9a9bab':'#14151d');U.uD.value.set(light?'#80818f':'#2c2f3d');if(t>=30.5&&t<31.5)bloom.strength=.22;
 Dn.board.edges.forEach(e=>{e.fl.mat.color.set(light?'#5b4bb0':'#c9bdf2');e.fl.mat.opacity=seg(t,28.1,28.5)*(Dn.flow.includes(e)?1:.55);});
 // the tour
 const st=clamp(Math.floor((t-28.6)/.55),0,5),inStep=(t-28.6)/.55-st;
 if(t>=28.6){const e=Dn.flow[Math.min(st,Dn.flow.length-1)];Dn.packet.visible=st<5&&t<32.2;Dn.packet.position.copy(along(e.flat,E.inOutCubic(clamp(inStep))));
  Dn.board.nodes.forEach((n,id)=>{if(id===Dn.steps[st]){const k=1+.18*Math.exp(-inStep*4);n.sp.scale.multiplyScalar(k);}});}else Dn.packet.visible=false;
 // camera
 let p,tg;if(t<28.35){const u=E.inOutSine(seg(t,24,27.8));p=V(lerp(-8,0,u),lerp(-2.2,0,u),lerp(14,12.8,u));tg=V(0,0,0);p.lerp(V(.26,-.45,3.6),dive);tg.lerp(V(.26,-.5,0),dive);}
 else{const u=E.outCubic(seg(t,28.35,29.4));p=V(lerp(.26,-.6,u)+Math.sin(t*.4)*.5*u,lerp(-.45,4.2,u),lerp(3.6,8.4,u));tg=V(lerp(.26,0,u),lerp(-.5,-.8,u),0);if(t>=32){const d=E.inExpo(seg(t,32,32.3));p.z+=d*4;}}
 look(p,tg,42);
 const X=TXT;words(X.d1,t,24.3,27.5);
 if(show(X.dmodes,t,24.8,28)){X.dmodes.style.opacity=seg(t,24.8,25.1)*(1-seg(t,27.7,28));X.dmodes.querySelectorAll('.md').forEach((s,i)=>{const a=t>=25+i;s.style.color=a?'#f4f2fb':'#55526a';s.style.fontStyle=a&&i===Math.min(2,Math.floor(t-25))?'italic':'normal';s.style.transform=`scale(${a?1+.12*Math.exp(-(t-25-i)*6):1})`;s.style.textShadow=a?'0 0 30px #b49aef88':'none';});}
 if(show(X.step,t,28.6,32)){const id=Dn.steps[st],nd=D.sample.nodesFull.find(n=>n.id===id)||{label:id,description:''};
  X.step.innerHTML=`<div class="stepcard"><div class="n">0${st+1}</div><div><div class="k">${st===0?'Start of this flow':'Step '+(st+1)+' of 6'} · ${D.sample.flows[0].label}</div><div class="l">${nd.label}</div><div class="d">${nd.description}</div></div></div>`;
  const a=E.outExpo(seg(t,28.6,29));X.step.style.opacity=a*(1-seg(t,31.8,32));X.step.style.transform=`translateY(${(1-a)*30}px) scale(${1+.02*Math.exp(-inStep*6)})`;}
 words(X.d2,t,30,31.8,{st:.1});
 if(show(X.dpal,t,30,31.95)){X.dpal.innerHTML=`<span class="dot"></span>${{'mono-dark':'INK ON DARK',dark:'COLOUR ON DARK',light:'COLOUR ON LIGHT','mono-light':'INK ON PAPER'}[pal]}`;X.dpal.style.opacity=1-seg(t,31.8,31.95);}
}

function sceneE(t){
 const on=t>=31.9&&t<40.3;Es.cards.forEach(m=>m.visible=on&&t<34.4);Es.tunnel.visible=on&&t>=33.3;if(!on)return;
 const slots=[[-3.9,.2,.4,.16],[-.55,-.1,.8,.05],[1.75,.1,.6,-.05],[4.05,-.05,.3,-.14]];
 Es.cards.forEach((m,i)=>{const a=E.outBack(seg(t,32+i*.25,32.55+i*.25),1.4),fly=E.inExpo(seg(t,33.55+i*.1,34.2+i*.1));const s=slots[i];
  m.position.set(lerp(0,s[0],a)*(1-fly*.3),lerp(-1,s[1],a)+Math.sin(t*1.7+i)*.06,lerp(-3,s[2],a)+fly*14);m.rotation.set(0,lerp(1.2,s[3],a)+fly*.4,(1-a)*.4);m.scale.setScalar(Math.max(.001,a));});
 // tunnel with a surge on every beat
 const tt=Math.max(0,t-33.6),b=tt*2,surge=Math.floor(b)+E.outExpo(b-Math.floor(b));
 const z=6-tt*9.5-surge*1.6;Es.tunnel.rotation.z=tt*.18;
 Es.panels.forEach((m,i)=>{m.material.opacity=1;});
 if(t<33.6)look(V(0,0,12),V(0,0,0),40);else look(V(Math.sin(t)*.3,Math.cos(t*.8)*.3,z),V(0,0,z-10),lerp(40,70,E.inOutSine(seg(t,33.6,34.4)))-beatPulse(t,6)*4,tt*.1);
 fog.density=t>=33.6?.035:.02;finalPass.uniforms.uVig.value=t>=33.6?.85:.55;
 const X=TXT;words(X.e1,t,32.05,33.5,{st:.07});words(X.e2,t,34.5,37,{st:.07});words(X.e3,t,37.3,39.6,{st:.08});
 if(show(X.echip,t,35,39.6)){X.echip.style.opacity=seg(t,35,35.4)*(1-seg(t,39.2,39.6));X.echip.style.transform='translateX(-50%)';}
}

function sceneF(t){
 const proOn=t>=39.9&&t<42.4;F.proG.visible=proOn;
 if(proOn){bloom.strength=.42;const a=E.outExpo(seg(t,40,40.9)),o=E.inExpo(seg(t,41.75,42.3));F.proG.position.set(0,lerp(0,.4,a)+o*8,lerp(-26,0,a));F.proG.rotation.set(lerp(-.6,0,a)+Math.sin(t*1.3)*.04,lerp(-1.6,0,a)+(t-40)*.08,0);F.proG.scale.setScalar(1-o*.3);
  look(V(Math.sin(t*.7)*.6,.4,11),V(0,.2,0),40);scene.environment&&(F.pro.material.envMapIntensity=.75+beatPulse(t,5)*.35);}
 const X=TXT;words(X.f1,t,40.7,41.7,{st:.05});
 const on=t>=41.8&&t<64.1;
 if(on){B.pose.visible=true;B.board.surf.material.uniforms.uO.value=seg(t,41.8,42.4)*(t>56?.35:1);}
 const S=F.states;
 // which state is showing: commit i (1..6) lands at 42+(i-1)*2+0.5
 let si=0;for(let i=1;i<S.length;i++)if(t>=42+(i-1)*2+.45)si=i;const tc=42+(si-1)*2,mix=si?E.inOutCubic(seg(t,tc+.45,tc+.95)):1;
 const prev=S[Math.max(0,si-1)],cur=S[si];
 if(!on){S.forEach(s=>s.lines.forEach(l=>l.fl.obj.visible=false));F.rings.forEach(r=>r.visible=false);F.sparks.forEach(k=>k.s.visible=false);F.beam.visible=F.beamGlow.visible=false;}
 else{
  S.forEach((s,i)=>s.lines.forEach((l,id)=>{const vis=i===si||(i===si-1&&mix<1);l.fl.obj.visible=vis;if(!vis)return;
   const isNew=i===si&&!prev.lines.has(id)&&si>0;l.fl.mat.color.set(isNew?'#8fe3c0':'#b49aef');l.fl.mat.linewidth=isNew?3.2:2.2;
   l.fl.mat.opacity=(i===si?(isNew?1:mix):1-mix)*seg(t,42,42.6)*(t>56?.45:1);l.fl.progress(isNew?seg(t,tc+.55,tc+1.2):1);}));
  B.board.nodes.forEach((n,id)=>{const a=prev.pos.get(id),b=cur.pos.get(id);const had=!!a;
   if(!b&&!a){n.sp.visible=false;return;}n.sp.visible=true;const p=had&&b?a.clone().lerp(b,mix):(b||a);n.sp.position.copy(p);
   let s=E.outCubic(seg(t,42,42.5));if(!had&&b){s=E.outBack(seg(t,tc+.5,tc+.95),2.2);}
   n.sp.scale.set(2.4*s,2.3*s,1);n.sp.material.opacity=t>56?.45:1;});
  // scan beam per commit
  const bt=(t-42)%2,bw=last=>last;const ci=Math.floor((t-42)/2);F.beam.visible=F.beamGlow.visible=t>=42&&t<54;
  if(F.beam.visible){const u=E.inOutCubic(clamp(bt/.5));const x=lerp(-18,18,u);F.beam.position.set(x,0,.08);F.beamGlow.position.set(x,0,.07);const o=Math.sin(clamp(bt/.5)*Math.PI);F.beam.material.opacity=o;F.beamGlow.material.opacity=o;}
  // rings and sparks on new components
  const newIds=si>0?[...cur.pos.keys()].filter(id=>!prev.pos.has(id)):[];
  F.rings.forEach((r,i)=>{const id=newIds[i];r.visible=!!id&&t<tc+2;if(!r.visible)return;const a=seg(t,tc+.5,tc+1.4);r.position.copy(cur.pos.get(id));r.scale.setScalar(.5+E.outExpo(a)*4.5);r.material.opacity=(1-a)*.9;});
  F.sparks.forEach(k=>{const id=newIds[0];k.s.visible=!!id&&t<tc+1.6&&t>=tc+.5;if(!k.s.visible)return;const a=E.outExpo(seg(t,tc+.5,tc+1.5)),p=cur.pos.get(id);k.s.position.set(p.x+Math.cos(k.a)*k.v*a,p.y+Math.sin(k.a)*k.v*a,p.z+k.z*a);k.s.material.opacity=1-seg(t,tc+.9,tc+1.6);});
  // camera: orbit, with a push-in on each new component
  if(t>=42.3){const focusId=newIds[0];let tg=V(-4.2,-2.2,-1),d=25,h=11;const a=-.2+(t-42)*.022;
   if(t<54){const w=focusId?Math.sin(clamp((t-tc-.35)/1.6)*Math.PI):0;const fp=focusId?cur.pos.get(focusId).clone().applyMatrix4(B.board.g.matrixWorld):tg;tg.lerp(fp.clone().add(V(-3.2,0,0)),E.inOutSine(w)*.85);d=lerp(25,13,E.inOutSine(w));h=lerp(11,6,E.inOutSine(w));}
   else if(t<56){const u=E.inOutCubic(seg(t,54,56));d=lerp(25,34,u);h=lerp(11,20,u);tg=V(0,-2,-1);}
   else{d=34+(t-56)*.8;h=20;tg=V(0,-2,-1);}
   const sh=envl(t,'shake',6);look(V(tg.x+Math.sin(a)*d+nz(t,1)*sh,tg.y+h+nz(t,2)*sh,tg.z+Math.cos(a)*d),tg,t<56?38:36);}
  if(t>=41.8&&t<42.3)look(V(0,.4,11),V(0,.2,0),40);
 }
 // rail + PR card
 if(show(X.shade,t,42.1,54.3))X.shade.style.opacity=seg(t,42.1,42.5)*(1-seg(t,54,54.3));
 if(show(X.fhead,t,42.1,54.3))X.fhead.style.opacity=seg(t,42.1,42.5)*(1-seg(t,54,54.3));
 if(show(X.rail,t,42.1,54.3)){X.rail.style.opacity=seg(t,42.1,42.5)*(1-seg(t,54,54.3));
  [...X.rail.children].forEach((row,i)=>{const h=D.history[i+1],a=42+i*2,st=t<a?0:t<a+.45?1:2;row.style.opacity=st===0?.32:1;row.style.background=st===1||(st===2&&t<a+2)?'#b49aef1c':'transparent';row.style.borderColor=st===1||(st===2&&t<a+2)?'#b49aef55':'transparent';
   const bd=row.querySelector('.badge');if(st===2){const ok=h.outcome==='applied';bd.textContent=ok?`+ ${h.applied.length} applied`:'no change';bd.style.color=ok?'#0b1a13':'#b9b5c9';bd.style.background=ok?'#8fe3c0':'#ffffff14';const pop=Math.exp(-(t-a-.45)*6);bd.style.transform=`scale(${1+pop*.25})`;}else{bd.textContent=st===1?'scanning…':'';bd.style.background='transparent';bd.style.color='#b49aef';}});}
 if(show(X.pr,t,42.5,54.3)){const i=clamp(Math.floor((t-42)/2),0,5),h=D.history[i+1],a=42+i*2;
  const body=h.outcome==='applied'?`<div class="h">Architecture updated from code facts</div>${h.applied.slice(0,3).map(s=>`<div class="ok">✓ ${s.replace(/_/g,' ')}</div>`).join('')}`:`<div class="h">No structural change</div><div>${h.review} item${h.review===1?'':'s'} listed for review · nothing deleted</div>`;
  if(X.pr._i!==i){X.pr._i=i;X.pr.innerHTML=`<h4><span class="dot"></span>Archie · PR comment · ${h.commit}</h4>${body}<div style="margin-top:12px;color:#8e8aa2;font:15px 'IBM Plex Mono'">${h.files} files · $0 · ${h.ms} ms · 0 model calls</div>`;}
  const e=E.outExpo(seg(t,a+.45,a+.8));X.pr.style.opacity=seg(t,42.5,42.8)*(1-seg(t,54,54.3))*(t<a+.45&&i>0?.6:1);X.pr.style.transform=`translateY(${(1-e)*14}px)`;}
 words(X.f2,t,54.2,55.8,{st:.07});
 // stats
 X.s.forEach((d,i)=>{const a=56+i*2;if(!show(d,t,a,a+1.95))return;const e=E.outExpo(seg(t,a,a+.5)),o=E.inCubic(seg(t,a+1.7,a+1.95));d.style.opacity=Math.min(1,e*1.4)*(1-o);d.style.transform=`translate(-50%,-50%) scale(${lerp(1.2,1,e)-o*.05})`;d.style.filter=`blur(${(1-e)*14+o*8}px)`;
  if(i===0){const n=Math.round(38*E.outCubic(seg(t,56,56.9)));d.querySelector('.num').innerHTML=`${n}<span style="color:#6f6c80">/</span><i>38</i>`;}
  if(i===1){const n=Math.round(66*E.outCubic(seg(t,58,58.8)));d.querySelector('.num').innerHTML=`${n}<span style="color:#6f6c80">/</span><i>69</i>`;}});
 words(X.f3,t,62,63.75,{st:.08});
 show(X.featRow,t,62.2,63.95);X.feats.forEach((d,i)=>{const e=E.outBack(seg(t,62.2+i*.2,62.6+i*.2),2);d.style.opacity=seg(t,62.2+i*.2,62.35+i*.2)*(1-seg(t,63.7,63.95));d.style.transform=`translateY(${(1-e)*40}px) scale(${.8+e*.2})`;});
}

function sceneG(t){
 if(t<63.9)return;B.pose.visible=t<64.3;
 logo.g.position.set(0,0,0);logo.g.scale.setScalar(E.outExpo(seg(t,64,64.9))*1.0+.001);logo.g.rotation.set(0,(t-64)*.12+E.outExpo(seg(t,64,65))*-1.2+1.2,0);poseLogo(logo,t,64.2);
 const a=.75+(t-64)*.035,d=lerp(16,10.5,E.outCubic(seg(t,64,66)));look(V(Math.sin(a)*d,lerp(9,6.2,E.outCubic(seg(t,64,66))),Math.cos(a)*d),V(0,-.25,0),38);
 const X=TXT;slam(X.g1,t,65.2,74.6,{from:1.08,blur:20});words(X.g2,t,66.5,74.6,{st:.09});
 if(show(X.g3,t,68.5,74.6)){const e=E.outExpo(seg(t,68.5,69.1));X.g3.style.opacity=e;X.g3.style.transform=`translate(-50%,-50%) translateY(${(1-e)*20}px)`;}
}

function renderAt(t){
 for(const d of ov.children)d.style.display='none';
 finalPass.uniforms.uTime.value=t;finalPass.uniforms.uVig.value=.55;
 finalPass.uniforms.uCA.value=envl(t,'ca',5);finalPass.uniforms.uGlitch.value=envl(t,'glitch',7);
 fog.density=.02;bloom.strength=.8+beatPulse(t,6)*.18*(t>8?1:.2);
 dust.rotation.y=t*.01;dust.position.z=(t*1.2)%20;dust.material.opacity=.45+beatPulse(t,5)*.2;
 sceneA(t);sceneB(t);sceneC(t);sceneD(t);sceneE(t);sceneF(t);sceneG(t);
 let f=0;for(const [ti,a] of FLASH)if(t>=ti)f+=a*Math.exp(-(t-ti)*7);veil.style.opacity=Math.min(1,f);
 black.style.opacity=Math.max(1-seg(t,0,.6),E.inOutSine(seg(t,72.6,74.3)),t>=23.86&&t<24?seg(t,23.86,23.98):0);
 composer.render();
}
window.renderAt=renderAt;
window.ready=init().then(()=>{renderAt(0);return true;});
if(new URLSearchParams(location.search).has('play')){window.ready.then(()=>{const a=new Audio('teaser-audio.m4a');let t0=null;document.body.addEventListener('click',()=>{a.play();t0=performance.now();},{once:true});
 const loop=()=>{renderAt(t0===null?0:((performance.now()-t0)/1000)%DURATION);requestAnimationFrame(loop);};loop();
 const fit=()=>{const s=Math.min(innerWidth/W,innerHeight/H);document.getElementById('stage').style.transform=`scale(${s})`;};addEventListener('resize',fit);fit();});}
