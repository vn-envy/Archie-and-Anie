import type {Kit,PathSeg,Pt,Shape} from './isogen.ts';
/** Primitives P1–P9 for kit shapes (docs/strategy/p2-explain-foundation-plan.md, WS-C step 1), composed from the kit's
 *  own functions (createKit() in ./isogen.ts) and never patched into it. They turn isometric world geometry (u, v, w;
 *  w up; the eye looks along -(1,1,1)) into kit shapes whose numbers layout() then fits, centres and rounds.
 *
 *  The output rules: a circle on a world plane projects to an iso ellipse (rx 1.2247 r, ry 0.7071 r, turned 0 or ±60
 *  degrees), and is written as an <ellipse> or as SVG `A` arcs; Bézier profile edges project exactly to Béziers; the
 *  outlines of lathes, unions and ellipsoids are fitted with cubic Béziers to within a tolerance of their dense
 *  polyline (0.35 units after layout; the compiler passes the matching pre-layout figure); straight runs stay lines.
 *  So no 36- to 180-point polyline is ever written. Strokes are the house's: every body face is outlined at 1.7, and a
 *  union is one silhouette drawn once at 1.7 (no doubled 3.4 stroke).
 *
 *  - P1 tone(n, base)                      the 3-tone quantiser: up is face (or the part's base tone), +v mid, +u shade
 *  - P2 cylAxis(p0, p1, r)                 a cylinder along u, v or w
 *  - P3 extrude(profile, frame, depth)     a profile pushed along its plane's normal; visible walls whose normals
 *                                          turn less than 40 degrees merge into one band
 *  - P4 lathe(at, profile)                 a body of revolution about the vertical
 *  - P5 union(members)                     one outlined silhouette over 2 to 4 convex bodies
 *  - P6 tube(path, gauge)                  an outlined rod of fixed screen width
 *  - P7 plate3(profile, frame, t)          a thin plate in any axis plane (P3 with depth t)
 *  - P8 convex(at, radii)                  an ellipsoid: its outline is the projected ellipse
 *  - P9 visibleArc(c, axis, r)             the half of a ring that faces the eye (bands on cylinders)
 *  - helpers onPlane, lineOn, leafP, stadiumP, archP and crossP (plus rectP and polyP).
 *  Everything here is deterministic: no Date, no Math.random, and a fixed order of operations. */

export type V3=[number,number,number];
export type V2=[number,number];
/** (1,1,1) projects to a point: it is the direction toward the eye. */
export const VIEW:V3=[1,1,1];
export const add=(a:V3,b:V3):V3=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const sub=(a:V3,b:V3):V3=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mul=(a:V3,k:number):V3=>[a[0]*k,a[1]*k,a[2]*k];
export const dot3=(a:V3,b:V3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross3=(a:V3,b:V3):V3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const unit=(a:V3):V3=>{const m=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/m,a[1]/m,a[2]/m];};
const add2=(a:V2,b:V2):V2=>[a[0]+b[0],a[1]+b[1]];
const sub2=(a:V2,b:V2):V2=>[a[0]-b[0],a[1]-b[1]];
const mul2=(a:V2,k:number):V2=>[a[0]*k,a[1]*k];
const dot2=(a:V2,b:V2)=>a[0]*b[0]+a[1]*b[1];
const cross2=(a:V2,b:V2)=>a[0]*b[1]-a[1]*b[0];
const len2=(a:V2)=>Math.hypot(a[0],a[1]);
const unit2=(a:V2):V2=>{const m=len2(a)||1;return [a[0]/m,a[1]/m];};

/** The iso ellipse of a circle of radius r on a world plane, with the house's constants (isogen.js ring and cyl). */
export const ISO_RX=1.2247,ISO_RY=0.7071;
/** The in-plane axes of the plane perpendicular to each world axis. */
export const AXIS_FRAME:Record<'u'|'v'|'w',[V3,V3]>={w:[[1,0,0],[0,1,0]],v:[[1,0,0],[0,0,1]],u:[[0,1,0],[0,0,1]]};
export const AXIS_VEC:Record<'u'|'v'|'w',V3>={u:[1,0,0],v:[0,1,0],w:[0,0,1]};

/* ---------- P1 ---------- */
export type ToneName='face'|'mid'|'shade'|'mark'|'card'|'ink'|'white'|'hot'|'go'|'gold';
/** Tones that are colours of a thing rather than light on a surface: a part in one of them is one colour all over
 *  (the house's solid('mark')). The others set the lit face and leave the sides to the quantiser (box {top:'card'}). */
export const STRONG=new Set<ToneName>(['mark','ink','white','hot','go','gold']);
/** P1. Any visible normal lands on the house ramp by its dominant axis: up (+w) is the lit face, +v the mid side, +u
 *  the shaded side. Ties go up, then to +v, which reproduces box() and cyl()'s mid side. */
export function tone(n:V3,base?:ToneName):ToneName{
 if(base&&STRONG.has(base))return base;
 const [u,v,w]=n;
 if(w>=u-1e-6&&w>=v-1e-6)return base??'face';
 return v>=u-1e-6?'mid':'shade';
}

/* ---------- exact 2-D profiles ---------- */
/** One edge of a profile in its plane's (x, y): a line, a circular arc from angle a0 to a1 (radians; a1 < a0 runs
 *  clockwise), or a cubic Bézier. A profile is a closed loop of them, each starting where the last ended. */
export type Seg={k:'L';a:V2;b:V2}|{k:'A';c:V2;r:number;a0:number;a1:number}|{k:'C';p:[V2,V2,V2,V2]};
export type Loop=Seg[];
export function segPoint(s:Seg,t:number):V2{
 if(s.k==='L')return add2(s.a,mul2(sub2(s.b,s.a),t));
 if(s.k==='A'){const a=s.a0+(s.a1-s.a0)*t;return [s.c[0]+s.r*Math.cos(a),s.c[1]+s.r*Math.sin(a)];}
 const [p0,p1,p2,p3]=s.p,m=1-t;
 return [m*m*m*p0[0]+3*m*m*t*p1[0]+3*m*t*t*p2[0]+t*t*t*p3[0],m*m*m*p0[1]+3*m*m*t*p1[1]+3*m*t*t*p2[1]+t*t*t*p3[1]];
}
/** The direction of travel at t (not normalised). */
export function segTangent(s:Seg,t:number):V2{
 if(s.k==='L')return sub2(s.b,s.a);
 if(s.k==='A'){const a=s.a0+(s.a1-s.a0)*t,k=(s.a1-s.a0)*s.r;return [-Math.sin(a)*k,Math.cos(a)*k];}
 const [p0,p1,p2,p3]=s.p,m=1-t;
 const d:V2=[3*m*m*(p1[0]-p0[0])+6*m*t*(p2[0]-p1[0])+3*t*t*(p3[0]-p2[0]),3*m*m*(p1[1]-p0[1])+6*m*t*(p2[1]-p1[1])+3*t*t*(p3[1]-p2[1])];
 /* a cusp-free Bézier whose control point sits on its end: fall back to the chord to the next control point */
 if(len2(d)<1e-12)return t<0.5?sub2(p2,p0):sub2(p3,p1);
 return d;
}
export const segStart=(s:Seg)=>segPoint(s,0),segEnd=(s:Seg)=>segPoint(s,1);
export function segSplit(s:Seg,t:number):[Seg,Seg]{
 if(s.k==='L'){const m=segPoint(s,t);return [{k:'L',a:s.a,b:m},{k:'L',a:m,b:s.b}];}
 if(s.k==='A'){const a=s.a0+(s.a1-s.a0)*t;return [{...s,a1:a},{...s,a0:a}];}
 const [p0,p1,p2,p3]=s.p,l=(a:V2,b:V2)=>add2(a,mul2(sub2(b,a),t));
 const a=l(p0,p1),b=l(p1,p2),c=l(p2,p3),d=l(a,b),e=l(b,c),f=l(d,e);
 return [{k:'C',p:[p0,a,d,f]},{k:'C',p:[f,e,c,p3]}];
}
export function segReverse(s:Seg):Seg{
 if(s.k==='L')return {k:'L',a:s.b,b:s.a};
 if(s.k==='A')return {...s,a0:s.a1,a1:s.a0};
 return {k:'C',p:[s.p[3],s.p[2],s.p[1],s.p[0]]};
}
const reverseLoop=(l:Loop):Loop=>l.slice().reverse().map(segReverse);
/** Dense points along a loop, for areas, extents and tests. */
export function sampleLoop(l:Loop,n=24):V2[]{const out:V2[]=[];for(const s of l){const k=s.k==='L'?1:n;for(let i=0;i<k;i++)out.push(segPoint(s,i/k));}return out;}
export function loopArea(l:Loop){const p=sampleLoop(l,32);let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1];}return a/2;}
/** The extent of a profile, [x0, y0, x1, y1], measured on its dense samples. */
export function loopBox(l:Loop):[number,number,number,number]{
 const b:[number,number,number,number]=[Infinity,Infinity,-Infinity,-Infinity];
 for(const p of sampleLoop(l,48)){b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1]);}
 return b;
}
const polyLoop=(pts:V2[]):Loop=>pts.map((a,i)=>({k:'L' as const,a,b:pts[(i+1)%pts.length]}));
export function rectP(w:number,h:number):Loop{return polyLoop([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]]);}
export function polyP(pts:V2[]):Loop{return polyLoop(pts.map(p=>[p[0],p[1]] as V2));}
/** A slot or pill: semicircular ends of radius h/2, centred. */
export function stadiumP(w:number,h:number):Loop{
 const r=h/2,x=w/2-r,H=Math.PI/2;
 if(x<=0)return [{k:'A',c:[0,0],r,a0:-H,a1:H},{k:'A',c:[0,0],r,a0:H,a1:3*H}];
 return [{k:'L',a:[-x,-r],b:[x,-r]},{k:'A',c:[x,0],r,a0:-H,a1:H},{k:'L',a:[x,r],b:[-x,r]},{k:'A',c:[-x,0],r,a0:H,a1:3*H}];
}
/** A board that stands on its base, centred, with its top corners rounded at w/4 (head- and footboards, signs). */
export function archP(w:number,h:number):Loop{
 const r=Math.min(w/4,h),x=w/2,H=Math.PI/2;
 return [{k:'L',a:[-x,0],b:[x,0]},{k:'L',a:[x,0],b:[x,h-r]},{k:'A',c:[x-r,h-r],r,a0:0,a1:H},{k:'L',a:[x-r,h],b:[-x+r,h]},
  {k:'A',c:[-x+r,h-r],r,a0:H,a1:2*H},{k:'L',a:[-x,h-r],b:[-x,0]}].filter(s=>s.k!=='L'||len2(sub2(s.b as V2,s.a as V2))>1e-9) as Loop;
}
/** A plus-shaped cross: arms w long overall and t thick, centred. */
export function crossP(w:number,t:number):Loop{
 const a=w/2,b=t/2;
 return polyLoop([[-b,-a],[b,-a],[b,-b],[a,-b],[a,b],[b,b],[b,a],[-b,a],[-b,b],[-a,b],[-a,-b],[-b,-b]]);
}
/** A leaf from its base at the origin to its tip at (0, h), widest (w) a little below the middle: two cubic Béziers. */
export function leafP(w:number,h:number):Loop{
 /* the unit leaf's right edge; its widest point, found once, scales to w/2 */
 const c1:V2=[0.62,0.18],c2:V2=[0.5,0.74];
 let widest=0;for(let i=1;i<64;i++){const t=i/64,m=1-t,x=3*m*m*t*c1[0]+3*m*t*t*c2[0];if(x>widest)widest=x;}
 const k=w/2/widest,R=(p:V2):V2=>[p[0]*k,p[1]*h],L=(p:V2):V2=>[-p[0]*k,p[1]*h];
 return [{k:'C',p:[[0,0],R(c1),R(c2),[0,h]]},{k:'C',p:[[0,h],L(c2),L(c1),[0,0]]}];
}

/** A profile turned about its origin by `deg` (counter-clockwise in its own x and y): lines and Béziers turn their
 *  points, arcs their centre and angles, so the result is as exact as the profile. */
export function turnLoop(l:Loop,deg:number):Loop{
 const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a),R=(p:V2):V2=>[p[0]*c-p[1]*s,p[0]*s+p[1]*c];
 return l.map((g):Seg=>g.k==='L'?{k:'L',a:R(g.a),b:R(g.b)}:g.k==='A'?{k:'A',c:R(g.c),r:g.r,a0:g.a0+a,a1:g.a1+a}:{k:'C',p:[R(g.p[0]),R(g.p[1]),R(g.p[2]),R(g.p[3])]});
}

/* ---------- planes and the projection ---------- */
/** A world plane: a point and two in-plane unit axes. */
export type Frame={o:V3;e1:V3;e2:V3};
/** The affine map from a plane's (x, y) to the screen: screen = t + x·s1 + y·s2. */
type Map2={t:Pt;s1:Pt;s2:Pt};
export function primitives(kit:Kit){
 const P=(q:V3):Pt=>kit.P(q[0],q[1],q[2]);
 /** The screen direction of a world direction (the projection is linear). */
 const dir=(d:V3):Pt=>{const a=P(d),z=P([0,0,0]);return [a[0]-z[0],a[1]-z[1]];};
 const mapOf=(f:Frame,offset:V3=[0,0,0]):Map2=>({t:P(add(f.o,offset)),s1:dir(f.e1),s2:dir(f.e2)});
 const at=(m:Map2,p:V2):Pt=>[m.t[0]+p[0]*m.s1[0]+p[1]*m.s2[0],m.t[1]+p[0]*m.s1[1]+p[1]*m.s2[1]];
 /** The ellipse a circle of radius r on the plane of m becomes: radii, rotation in degrees (snapped to a whole degree
  *  when it is one, as every axis plane's is), and its semi-axis vectors. Iso planes use the house's constants. */
 function ellipseOf(m:Map2,r:number):{rx:number;ry:number;rot:number;major:Pt;minor:Pt}{
  const A=m.s1[0]*m.s1[0]+m.s2[0]*m.s2[0],B=m.s1[0]*m.s1[1]+m.s2[0]*m.s2[1],D=m.s1[1]*m.s1[1]+m.s2[1]*m.s2[1];
  const tr=(A+D)/2,dd=Math.sqrt(Math.max(0,((A-D)/2)**2+B*B)),l1=tr+dd,l2=Math.max(0,tr-dd);
  let deg=0.5*Math.atan2(2*B,A-D)*180/Math.PI;
  const whole=Math.round(deg);if(Math.abs(deg-whole)<1e-6)deg=whole;
  let rx=Math.sqrt(l1)*r,ry=Math.sqrt(l2)*r;
  /* an axis plane: the house's iso constants, so every circle reads exactly as ring() and cyl() draw it */
  if(Math.abs(Math.sqrt(l1)-Math.sqrt(1.5))<1e-9&&Math.abs(Math.sqrt(l2)-Math.sqrt(0.5))<1e-9){rx=ISO_RX*r;ry=ISO_RY*r;}
  const a=deg*Math.PI/180;
  return {rx,ry,rot:deg,major:[Math.cos(a)*rx,Math.sin(a)*rx],minor:[-Math.sin(a)*ry,Math.cos(a)*ry]};
 }
 const det=(m:Map2)=>m.s1[0]*m.s2[1]-m.s2[0]*m.s1[1];
 /** Path segments for profile edges mapped to the screen (the first point is not included). */
 function segsOn(segs:Seg[],m:Map2):PathSeg[]{
  return segs.map((s):PathSeg=>{
   if(s.k==='L')return ['L',at(m,s.b)];
   if(s.k==='C')return ['C',at(m,s.p[1]),at(m,s.p[2]),at(m,s.p[3])];
   const e=ellipseOf(m,s.r),sweep=((s.a1>s.a0)===(det(m)>0))?1:0,large=Math.abs(s.a1-s.a0)>Math.PI+1e-9?1:0;
   return ['A',e.rx,e.ry,e.rot,large as 0|1,sweep as 0|1,at(m,segEnd(s))];
  });
 }
 /** A closed loop on a plane as path segments: M, its edges, Z. */
 function loopOn(l:Loop,m:Map2):PathSeg[]{return [['M',at(m,segStart(l[0]))],...segsOn(l,m),['Z']];}
 /** onPlane: a flat profile on any plane, filled and unstroked (a mark), as the house's onU/onV/onW draw marks. */
 function onPlane(l:Loop,f:Frame,fill:string,stroke:string|null=null,w?:number):Shape{return kit.path(loopOn(l,mapOf(f)),fill,stroke,w);}
 /** lineOn: points on a plane, as screen points for a line. */
 function lineOn(pts:V2[],f:Frame):Pt[]{const m=mapOf(f);return pts.map(p=>at(m,p));}

 /* ---------- P3 and P7 ---------- */
 /** P3. The profile, on frame f, pushed by `depth` (a world vector off the plane, toward the eye). Each run of visible
  *  walls (outward normal facing the eye) that turns less than 40 degrees at every joint is one band, toned by its
  *  mean normal; bands are drawn far to near, then the near cap. */
 function extrude(profile:Loop,f:Frame,depth:V3,tones:{cap:ToneName;side:(n:V3)=>ToneName}):Shape[]{
  const loop=loopArea(profile)<0?reverseLoop(profile):profile;
  const normal=(s:Seg,t:number):V3=>{const d=unit2(segTangent(s,t));return unit(add(mul(f.e1,d[1]),mul(f.e2,-d[0])));};
  const vis=(s:Seg,t:number)=>dot3(normal(s,t),VIEW);
  /* split every edge where its visibility changes */
  const pieces:{s:Seg;vis:boolean}[]=[];
  for(const s of loop){
   const cuts:number[]=[];
   if(s.k!=='L'){const N=48;let prev=vis(s,0);for(let i=1;i<=N;i++){const t=i/N,cur=vis(s,t);
    if((prev>1e-9)!==(cur>1e-9)){let lo=(i-1)/N,hi=t;for(let k=0;k<48;k++){const mid=(lo+hi)/2;if((vis(s,mid)>1e-9)===(prev>1e-9))lo=mid;else hi=mid;}cuts.push((lo+hi)/2);}prev=cur;}}
   let rest=s,done=0;
   for(const c of cuts){const tt=(c-done)/(1-done);if(tt<=1e-9||tt>=1-1e-9)continue;const [a,b]=segSplit(rest,tt);pieces.push({s:a,vis:vis(a,0.5)>1e-9});rest=b;done=c;}
   pieces.push({s:rest,vis:vis(rest,0.5)>1e-9});
  }
  const n=pieces.length,COS40=Math.cos(40*Math.PI/180);
  const sharp=(k:number)=>{const a=pieces[(k-1+n)%n].s,b=pieces[k].s;return dot3(normal(a,1),normal(b,0))<COS40;};
  let start=0;for(let k=0;k<n;k++)if(!pieces[k].vis||sharp(k)){start=k;break;}
  const runs:Seg[][]=[];let cur:Seg[]=[];
  for(let i=0;i<n;i++){
   const k=(start+i)%n,p=pieces[k];
   if(!p.vis){if(cur.length)runs.push(cur);cur=[];continue;}
   if(cur.length&&sharp(k)){runs.push(cur);cur=[];}
   cur.push(p.s);
  }
  if(cur.length)runs.push(cur);
  const back=mapOf(f),front=mapOf(f,depth),W=(p:V2,off:V3):V3=>add(add(add(f.o,mul(f.e1,p[0])),mul(f.e2,p[1])),off);
  const bands=runs.map(r=>{
   let nm:V3=[0,0,0],depthKey=0,cnt=0;
   for(const s of r)for(let i=0;i<=8;i++){const t=i/8,w=s.k==='L'?len2(sub2(s.b,s.a)):1;nm=add(nm,mul(normal(s,t),w));
    depthKey+=dot3(W(segPoint(s,t),mul(depth,0.5)),VIEW);cnt++;}
   const pathSegs:PathSeg[]=[['M',at(back,segStart(r[0]))],...segsOn(r,back),['L',at(front,segEnd(r[r.length-1]))],...segsOn(r.slice().reverse().map(segReverse),front),['Z']];
   return {shape:kit.path(pathSegs,tones.side(unit(nm)),'stroke',1.7),key:depthKey/cnt};
  }).sort((a,b)=>a.key-b.key);
  const capFront=dot3(depth,VIEW)>=0;
  return [...bands.map(b=>b.shape),kit.path(loopOn(loop,capFront?front:back),tones.cap,'stroke',1.7)];
 }
 /** P7. A thin plate: P3 with depth t along the plane normal that faces the eye. */
 function plate3(profile:Loop,f:Frame,t:number,tones:{cap:ToneName;side:(n:V3)=>ToneName}):Shape[]{
  let nrm=unit(cross3(f.e1,f.e2));if(dot3(nrm,VIEW)<0)nrm=mul(nrm,-1);
  return extrude(profile,f,mul(nrm,t),tones);
 }

 /* ---------- P2 and P9 ---------- */
 /** The iso ellipse of a circle about a world axis, centred on world point c. */
 function axisEllipse(c:V3,axis:'u'|'v'|'w',r:number){const [e1,e2]=AXIS_FRAME[axis];return {c:P(c),...ellipseOf(mapOf({o:c,e1,e2}),r)};}
 /** P2. A cylinder between two centres on one world axis. The vertical one is the house's cyl(); the others are its
  *  twin on their own plane: the outline is both ends' outer halves joined at the ends of the major axis (which, in
  *  this projection, is always perpendicular to the cylinder's screen direction), and the near end on top. */
 function cylAxis(p0:V3,p1:V3,r:number,sideTone:ToneName,capTone:ToneName):Shape[]{
  const i=[0,1,2].find(k=>p0[k]!==p1[k]);
  if(i===undefined||[0,1,2].some(k=>k!==i&&p0[k]!==p1[k]))throw new Error('cylAxis: the ends differ in exactly one coordinate');
  const axis=(['u','v','w'] as const)[i],[far,near]=p0[i]<p1[i]?[p0,p1]:[p1,p0];
  if(axis==='w')return [kit.cyl(far[0],far[1],far[2],r,near[2]-far[2],{side:sideTone,face:capTone})];
  const F=axisEllipse(far,axis,r),N=axisEllipse(near,axis,r),d:Pt=[N.c[0]-F.c[0],N.c[1]-F.c[1]];
  const m=F.major,mn:Pt=dot2(F.minor,d)>=0?F.minor:[-F.minor[0],-F.minor[1]];
  const neg=(p:Pt):Pt=>[-p[0],-p[1]],plus=(c:Pt,v:Pt):Pt=>[c[0]+v[0],c[1]+v[1]];
  const sweepF=cross2(m,neg(mn))>0?1:0,sweepN=cross2(neg(m),mn)>0?1:0;
  const side=kit.path([['M',plus(F.c,m)],['A',F.rx,F.ry,F.rot,0,sweepF,plus(F.c,neg(m))],['L',plus(N.c,neg(m))],['A',N.rx,N.ry,N.rot,0,sweepN,plus(N.c,m)],['Z']],sideTone,'stroke',1.7);
  return [side,kit.path(fullEllipse(N),capTone,'stroke',1.7)];
 }
 function fullEllipse(e:{c:Pt;rx:number;ry:number;rot:number;major:Pt}):PathSeg[]{
  const a:Pt=[e.c[0]+e.major[0],e.c[1]+e.major[1]],b:Pt=[e.c[0]-e.major[0],e.c[1]-e.major[1]];
  return [['M',a],['A',e.rx,e.ry,e.rot,0,1,b],['A',e.rx,e.ry,e.rot,0,1,a],['Z']];
 }
 /** A ring about a world axis: the vertical one is the house's ring(); the others are two arcs. */
 function ringAxis(c:V3,axis:'u'|'v'|'w',r:number,stroke:string,w:number):Shape{
  if(axis==='w')return kit.ring(P(c),r,stroke,w);
  return kit.path(fullEllipse(axisEllipse(c,axis,r)),'none',stroke,w);
 }
 /** A filled iso disc (a dot on a face). */
 function discAxis(c:V3,axis:'u'|'v'|'w',r:number,fill:string):Shape{return kit.path(fullEllipse(axisEllipse(c,axis,r)),fill,null);}
 /** P9. The half of a ring about `axis` whose surface faces the eye: from one end of the major axis to the other,
  *  through the side away from the axis's screen direction. */
 function visibleArc(c:V3,axis:'u'|'v'|'w',r:number,stroke:string,w:number):Shape{
  const e=axisEllipse(c,axis,r),d=dir(AXIS_VEC[axis]),mn:Pt=dot2(e.minor,d)>=0?e.minor:[-e.minor[0],-e.minor[1]];
  const a:Pt=[e.c[0]+e.major[0],e.c[1]+e.major[1]],b:Pt=[e.c[0]-e.major[0],e.c[1]-e.major[1]];
  return kit.path([['M',a],['A',e.rx,e.ry,e.rot,0,cross2(e.major,[-mn[0],-mn[1]])>0?1:0,b]],'none',stroke,w);
 }

 /* ---------- outlines: P4, P5 and P8 ---------- */
 /** The screen outline of an ellipsoid with semi-axes along u, v and w: the image of the unit sphere under the
  *  projection times diag(radii), an ellipse whose shape matrix is L·Lᵀ. */
 function ellipsoidOutline(c:V3,radii:V3){
  const Cc=kit.C,[a,b,h]=radii,A=Cc*Cc*(a*a+b*b),B=Cc*0.5*(a*a-b*b),D=0.25*(a*a+b*b)+h*h;
  const tr=(A+D)/2,dd=Math.sqrt(((A-D)/2)**2+B*B),rx=Math.sqrt(tr+dd),ry=Math.sqrt(Math.max(0,tr-dd)),phi=0.5*Math.atan2(2*B,A-D);
  return {c:P(c),rx,ry,major:[Math.cos(phi)*rx,Math.sin(phi)*rx] as Pt,minor:[-Math.sin(phi)*ry,Math.cos(phi)*ry] as Pt};
 }
 const KAPPA=0.5522847498307936;
 /** P8. An ellipsoid: a circle when it is a sphere, otherwise its projected ellipse as four cubic Béziers (not an
  *  arc: it is not an iso ellipse). */
 function convex(c:V3,radii:V3,fill:string):Shape{
  if(radii[0]===radii[1]&&radii[1]===radii[2])return kit.circ(P(c),ISO_RX*radii[0],fill,'stroke',1.7);
  const e=ellipsoidOutline(c,radii),pt=(x:number,y:number):Pt=>[e.c[0]+e.major[0]*x+e.minor[0]*y,e.c[1]+e.major[1]*x+e.minor[1]*y];
  const q:[number,number][]=[[1,0],[0,1],[-1,0],[0,-1]],segs:PathSeg[]=[['M',pt(1,0)]];
  for(let i=0;i<4;i++){const [x0,y0]=q[i],[x1,y1]=q[(i+1)%4];segs.push(['C',pt(x0+KAPPA*x1,y0+KAPPA*y1),pt(x1+KAPPA*x0,y1+KAPPA*y0),pt(x1,y1)]);}
  segs.push(['Z']);
  return kit.path(segs,fill,'stroke',1.7);
 }
 /** A convex body's outline as a dense counter-clockwise (screen) polygon, for P5. Curved outlines take 48 points,
  *  within 0.03 units of the true curve at these sizes. */
 function memberPolygon(m:{p:'box';at:V3;size:V3}|{p:'cyl';from:V3;to:V3;r:number}|{p:'convex';at:V3;radii:V3}):Pt[]{
  const ellipse=(e:{c:Pt;major:Pt;minor:Pt},out:Pt[])=>{for(let k=0;k<48;k++){const a=k/48*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);out.push([e.c[0]+e.major[0]*ca+e.minor[0]*sa,e.c[1]+e.major[1]*ca+e.minor[1]*sa]);}};
  if(m.p==='box'){const [u,v,w]=m.at,[du,dv,dw]=m.size,c:Pt[]=[];for(const a of [0,du])for(const b of [0,dv])for(const d of [0,dw])c.push(P([u+a,v+b,w+d]));return hull(c);}
  const out:Pt[]=[];
  if(m.p==='cyl'){const i=[0,1,2].find(k=>m.from[k]!==m.to[k])??2,axis=(['u','v','w'] as const)[i];for(const end of [m.from,m.to])ellipse(axisEllipse(end,axis,m.r),out);}
  else ellipse(ellipsoidOutline(m.at,m.radii),out);
  return hull(out);
 }
 /** P5's dense outline: the outer boundary of the members' union (the compiler fits it once per tolerance). */
 function unionDense(members:Parameters<typeof memberPolygon>[0][]):Pt[]{return unionOutline(members.map(memberPolygon));}
 /** P5. One silhouette over convex bodies: the outer boundary of their union, fitted, filled and outlined once at 1.7. */
 function union(members:Parameters<typeof memberPolygon>[0][],fill:string,tol:number,dense=unionDense(members)):Shape{
  return kit.path(fitPath(dense,true,tol),fill,'stroke',1.7);
 }
 /** A lathe profile, smooth: a Catmull–Rom curve through its [radius, height] points (the ends held), with radii
  *  kept at or above 0. Two points make a straight frustum. */
 function latheProfile(profile:[number,number][]):[number,number][]{
  const n=profile.length,at=(i:number)=>profile[Math.max(0,Math.min(n-1,i))],out:[number,number][]=[];
  for(let i=0;i<n-1;i++){
   /* circles 0.2 apart are smooth enough where the radius is large; near a tip they must crowd, or the envelope
      of the tiny circles comes out ragged */
   const p0=at(i-1),p1=at(i),p2=at(i+1),p3=at(i+2),step=Math.max(0.05,Math.min(0.2,0.35*ISO_RY*Math.min(p1[0],p2[0]))),k=Math.max(2,Math.ceil(Math.abs(p2[1]-p1[1])/step));
   for(let j=0;j<k;j++){
    const t=j/k,t2=t*t,t3=t2*t,c=(a:number,b:number,d:number,e:number)=>0.5*(2*b+(-a+d)*t+(2*a-5*b+4*d-e)*t2+(-a+3*b-3*d+e)*t3);
    out.push([Math.max(0,c(p0[0],p1[0],p2[0],p3[0])),c(p0[1],p1[1],p2[1],p3[1])]);
   }
  }
  out.push([profile[n-1][0],profile[n-1][1]]);
  return out;
 }
 /** P4's dense outline: the envelope of the projected circles of the smooth profile, symmetric about the axis,
  *  sampled on scanlines that crowd toward the top and bottom. */
 function latheDense(c:V3,profile:[number,number][]):Pt[]{
  const base=P(c),rings=latheProfile(profile).map(([r,h])=>({cy:base[1]-h,rx:ISO_RX*r,ry:ISO_RY*r})).filter(e=>e.ry>0);
  let y0=Infinity,y1=-Infinity,maxRy=0;for(const e of rings){y0=Math.min(y0,e.cy-e.ry);y1=Math.max(y1,e.cy+e.ry);maxRy=Math.max(maxRy,e.ry);}
  for(const [r,h] of [profile[0],profile[profile.length-1]])if(r===0){y0=Math.min(y0,base[1]-h);y1=Math.max(y1,base[1]-h);}
  /* rings in screen order, so each scanline reads only the window of rings that can reach it */
  rings.sort((a,b)=>a.cy-b.cy);
  const N=120,right:Pt[]=[];let lo=0;
  for(let i=0;i<=N;i++){
   const y=y0+(y1-y0)*(1-Math.cos(Math.PI*i/N))/2;let hw=0;
   while(lo<rings.length&&rings[lo].cy<y-maxRy)lo++;
   for(let k=lo;k<rings.length&&rings[k].cy<=y+maxRy;k++){const e=rings[k],d=(y-e.cy)/e.ry;if(d>=-1&&d<=1){const x=e.rx*Math.sqrt(1-d*d);if(x>hw)hw=x;}}
   right.push([base[0]+hw,y]);
  }
  const left=right.slice().reverse().map(([x,y]):Pt=>[2*base[0]-x,y]);
  const ring=[...right,...left].filter((p,i,a)=>i===0||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>1e-9);
  if(Math.hypot(ring[0][0]-ring[ring.length-1][0],ring[0][1]-ring[ring.length-1][1])<1e-9)ring.pop();
  return ring;
 }
 /** P4. A body of revolution about the vertical through `at`, from [radius, height] points (heights rising), drawn as
  *  its fitted outline in one tone; the top, when it has a radius, gets a cap. */
 function lathe(c:V3,profile:[number,number][],body:string,cap:string,tol:number,dense=latheDense(c,profile)):Shape[]{
  const out=[kit.path(fitPath(dense,true,tol),body,'stroke',1.7)],[rl,hl]=profile[profile.length-1];
  if(rl>0){const e=axisEllipse([c[0],c[1],c[2]+hl],'w',rl);out.push(kit.path(fullEllipse(e),cap,'stroke',1.7));}
  return out;
 }

 /* ---------- P6 ---------- */
 /** P6. An outlined rod along world points, of fixed screen width: an outline line `gauge` wide, and the body line
  *  gauge - 2 wide over it (a 1-unit outline each side). */
 function tube(path:V3[],gauge:number,fill:string):Shape[]{
  const s=path.map(P);
  return [kit.line(s,'stroke',gauge),kit.line(s.map(p=>[p[0],p[1]] as Pt),fill,gauge-2)];
 }

 return {P,dir,mapOf,at,ellipseOf,segsOn,loopOn,onPlane,lineOn,extrude,plate3,cylAxis,ringAxis,discAxis,visibleArc,axisEllipse,
  ellipsoidOutline,convex,union,unionDense,lathe,latheDense,tube,fullEllipse};
}
export type Primitives=ReturnType<typeof primitives>;

/* ---------- 2-D geometry: hulls, unions, curve fitting ---------- */
/** Convex hull, counter-clockwise in screen coordinates (y down). */
export function hull(pts:Pt[]):Pt[]{
 const p=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const cr=(o:Pt,a:Pt,b:Pt)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
 const lo:Pt[]=[],up:Pt[]=[];
 for(const q of p){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],q)<=0)lo.pop();lo.push(q);}
 for(let i=p.length-1;i>=0;i--){const q=p[i];while(up.length>=2&&cr(up[up.length-2],up[up.length-1],q)<=0)up.pop();up.push(q);}
 return lo.slice(0,-1).concat(up.slice(0,-1));
}
/** The outer boundary of a union of convex polygons (each as hull() returns it): every edge is cut where it enters or
 *  leaves another polygon, the parts inside any other polygon are dropped, and the rest are chained into loops; the
 *  largest loop is the outline. */
export function unionOutline(polys:Pt[][]):Pt[]{
 const pieces:[Pt,Pt][]=[];
 const boxes=polys.map(q=>{const b=[Infinity,Infinity,-Infinity,-Infinity];for(const p of q){b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1]);}return b;});
 polys.forEach((poly,i)=>{
  for(let k=0;k<poly.length;k++){
   const a=poly[k],b=poly[(k+1)%poly.length],d:Pt=[b[0]-a[0],b[1]-a[1]];
   const inside:[number,number][]=[];
   polys.forEach((q,j)=>{
    /* an edge that cannot reach q's bounds is wholly outside it */
    const qb=boxes[j];
    if(j===i||Math.max(a[0],b[0])<qb[0]||Math.min(a[0],b[0])>qb[2]||Math.max(a[1],b[1])<qb[1]||Math.min(a[1],b[1])>qb[3])return;
    /* Cyrus–Beck: the part of the line a + t·d inside the convex polygon q */
    let t0=-Infinity,t1=Infinity;
    for(let m=0;m<q.length;m++){
     const p0=q[m],p1=q[(m+1)%q.length],e:Pt=[p1[0]-p0[0],p1[1]-p0[1]];
     const num=e[0]*(a[1]-p0[1])-e[1]*(a[0]-p0[0]),den=-(e[0]*d[1]-e[1]*d[0]);
     /* inside q (counter-clockwise, y down) means cross(e, x - p0) >= 0 */
     if(Math.abs(den)<1e-15){if(num<0){t0=Infinity;break;}continue;}
     /* inside while num - t·den >= 0 */
     const t=num/den;
     if(den>0)t1=Math.min(t1,t);else t0=Math.max(t0,t);
    }
    const lo=Math.max(0,t0),hi=Math.min(1,t1);
    if(hi-lo>1e-12)inside.push([lo,hi]);
   });
   inside.sort((x,y)=>x[0]-y[0]);
   let t=0;const keep:[number,number][]=[];
   for(const [lo,hi] of inside){if(lo>t)keep.push([t,lo]);t=Math.max(t,hi);}
   if(t<1)keep.push([t,1]);
   for(const [s,e] of keep)if(e-s>1e-12)pieces.push([[a[0]+d[0]*s,a[1]+d[1]*s],[a[0]+d[0]*e,a[1]+d[1]*e]]);
  }
 });
 /* chain: each piece's end is the next piece's start */
 const used=new Array(pieces.length).fill(false),loops:Pt[][]=[];
 const near=(p:Pt,q:Pt)=>Math.hypot(p[0]-q[0],p[1]-q[1])<1e-7;
 for(let s=0;s<pieces.length;s++){
  if(used[s])continue;
  const loop:Pt[]=[pieces[s][0]];let cur=s;used[s]=true;
  for(;;){
   const end=pieces[cur][1];let next=-1;
   for(let k=0;k<pieces.length;k++)if(!used[k]&&near(pieces[k][0],end)){next=k;break;}
   if(next<0)break;
   loop.push(pieces[next][0]);used[next]=true;cur=next;
  }
  loops.push(loop);
 }
 const area=(l:Pt[])=>{let a=0;for(let i=0;i<l.length;i++){const q=l[(i+1)%l.length];a+=l[i][0]*q[1]-q[0]*l[i][1];}return a/2;};
 return loops.reduce((best,l)=>Math.abs(area(l))>Math.abs(area(best))?l:best,loops[0]);
}

/** Cubic Béziers (and lines, where a run is straight) through a dense point sequence, to within `tol`: corners
 *  (a turn of more than 25 degrees at one point) are kept sharp, and each run between them is fitted with
 *  Schneider's method (Graphics Gems, 1990): least squares for the control points, Newton reparameterisation, and a
 *  split at the worst point when it is still off. Returns M, the segments and, when closed, Z. A tolerance of 0 gives
 *  the polyline itself, thinned, which measures the same extent (the compiler's layout probe). */
export function fitPath(input:Pt[],closed:boolean,tol:number,cornerDeg=25):PathSeg[]{
 if(!(tol>0)){
  /* the probe's polyline, thinned to points half a unit apart: its extent is within 0.01 of the curve's */
  const kept:Pt[]=[input[0]];for(const p of input)if(Math.hypot(p[0]-kept[kept.length-1][0],p[1]-kept[kept.length-1][1])>=0.5)kept.push(p);
  return [['M',kept[0]],...kept.slice(1).map(p=>['L',p] as PathSeg),...(closed?[['Z'] as PathSeg]:[])];
 }
 /* points closer than tol/8 to the last one kept say nothing the fit can use, and their noise would read as corners */
 const pts:Pt[]=[],gap=tol/8;
 for(const p of input)if(!pts.length||Math.hypot(p[0]-pts[pts.length-1][0],p[1]-pts[pts.length-1][1])>gap)pts.push(p);
 while(closed&&pts.length>2&&Math.hypot(pts[0][0]-pts[pts.length-1][0],pts[0][1]-pts[pts.length-1][1])<=gap)pts.pop();
 const n=pts.length,cosT=Math.cos(cornerDeg*Math.PI/180);
 const turn=(i:number)=>{const a=pts[(i-1+n)%n],b=pts[i],c=pts[(i+1)%n],u=unit2(sub2(b,a)),v=unit2(sub2(c,b));return dot2(u,v);};
 let corners:number[]=[];
 if(closed){for(let i=0;i<n;i++)if(turn(i)<cosT)corners.push(i);}
 else{corners=[0];for(let i=1;i<n-1;i++)if(turn(i)<cosT)corners.push(i);corners.push(n-1);}
 /* a closed loop needs at least two split points: with fewer corners, add the point farthest from the first, where
    the curve runs through smoothly */
 const smooth=new Set<number>();
 if(closed&&corners.length<2){
  const o=corners.length?corners[0]:0;if(!corners.length){corners=[0];smooth.add(0);}
  let far=0,best=-1;for(let i=0;i<n;i++){const d=Math.hypot(pts[i][0]-pts[o][0],pts[i][1]-pts[o][1]);if(d>best){best=d;far=i;}}
  corners=[...corners,far].sort((x,y)=>x-y);smooth.add(far);
 }
 const out:PathSeg[]=[['M',pts[corners[0]]]];
 const runs:Pt[][]=[];
 if(closed)for(let k=0;k<corners.length;k++){const a=corners[k],b=corners[(k+1)%corners.length],run:Pt[]=[];for(let i=a;;i=(i+1)%n){run.push(pts[i]);if(i===b&&run.length>1)break;}runs.push(run);}
 else for(let k=0;k<corners.length-1;k++)runs.push(pts.slice(corners[k],corners[k+1]+1));
 const tangentAt=(i:number):V2=>unit2(sub2(pts[(i+1)%n],pts[(i-1+n)%n]));
 runs.forEach((run,k)=>{
  const a=corners[k],b=closed?corners[(k+1)%corners.length]:corners[k+1];
  const chord=sub2(run[run.length-1],run[0]),cl=len2(chord);
  const straight=cl>tol&&run.every(p=>Math.abs(cross2(chord,sub2(p,run[0])))/cl<=tol/4);
  if(straight){out.push(['L',run[run.length-1]]);return;}
  const t1=smooth.has(a)?tangentAt(a):unit2(sub2(run[Math.min(2,run.length-1)],run[0]));
  const t2=smooth.has(b)?mul2(tangentAt(b),-1):unit2(sub2(run[Math.max(run.length-3,0)],run[run.length-1]));
  const curves:[V2,V2,V2,V2][]=[];fitCubic(run as V2[],0,run.length-1,t1,t2,tol,curves);
  for(const c of curves)out.push(['C',c[1] as Pt,c[2] as Pt,c[3] as Pt]);
 });
 if(closed)out.push(['Z']);
 return out;
}
type Bez=[V2,V2,V2,V2];
/* The fitter's inner loops work on scalars: they run for every outline point on every pass. */
function fitCubic(d:V2[],first:number,last:number,tHat1:V2,tHat2:V2,error:number,out:Bez[],depth=0):void{
 const n=last-first+1;
 if(n===2){const dist=len2(sub2(d[last],d[first]))/3;out.push([d[first],add2(d[first],mul2(tHat1,dist)),add2(d[last],mul2(tHat2,dist)),d[last]]);return;}
 const u=chordLength(d,first,last);let b=generate(d,first,last,u,tHat1,tHat2),[maxE,split]=maxError(d,first,last,b,u);
 if(maxE<=error){out.push(b);return;}
 if(maxE<=error*4){
  for(let i=0;i<4;i++){
   for(let k=0;k<n;k++)u[k]=newton(b,d[first+k],u[k]);
   b=generate(d,first,last,u,tHat1,tHat2);[maxE,split]=maxError(d,first,last,b,u);
   if(maxE<=error){out.push(b);return;}
  }
 }
 if(depth>24){out.push(b);return;}
 const center=unit2(sub2(d[split-1],d[split+1]));
 fitCubic(d,first,split,tHat1,center,error,out,depth+1);
 fitCubic(d,split,last,mul2(center,-1),tHat2,error,out,depth+1);
}
function chordLength(d:V2[],first:number,last:number):number[]{
 const u=new Array<number>(last-first+1);u[0]=0;
 for(let i=first+1;i<=last;i++)u[i-first]=u[i-first-1]+Math.hypot(d[i][0]-d[i-1][0],d[i][1]-d[i-1][1]);
 const L=u[u.length-1]||1;for(let i=0;i<u.length;i++)u[i]/=L;return u;
}
function generate(d:V2[],first:number,last:number,u:number[],t1:V2,t2:V2):Bez{
 const p0=d[first],p3=d[last];
 let c00=0,c01=0,c11=0,x0=0,x1=0;
 const t1t1=t1[0]*t1[0]+t1[1]*t1[1],t1t2=t1[0]*t2[0]+t1[1]*t2[1],t2t2=t2[0]*t2[0]+t2[1]*t2[1];
 for(let i=0;i<u.length;i++){
  const t=u[i],m=1-t,b0=m*m*m,b1=3*m*m*t,b2=3*m*t*t,b3=t*t*t;
  c00+=b1*b1*t1t1;c01+=b1*b2*t1t2;c11+=b2*b2*t2t2;
  const q=d[first+i],rx=q[0]-(p0[0]*(b0+b1)+p3[0]*(b2+b3)),ry=q[1]-(p0[1]*(b0+b1)+p3[1]*(b2+b3));
  x0+=b1*(t1[0]*rx+t1[1]*ry);x1+=b2*(t2[0]*rx+t2[1]*ry);
 }
 const det=c00*c11-c01*c01,seg=Math.hypot(p3[0]-p0[0],p3[1]-p0[1]),eps=1e-6*seg;
 let al=det===0?0:(x0*c11-x1*c01)/det,ar=det===0?0:(c00*x1-c01*x0)/det;
 if(!(al>=eps)||!(ar>=eps)){al=ar=seg/3;}
 return [p0,[p0[0]+t1[0]*al,p0[1]+t1[1]*al],[p3[0]+t2[0]*ar,p3[1]+t2[1]*ar],p3];
}
function maxError(d:V2[],first:number,last:number,b:Bez,u:number[]):[number,number]{
 let max=0,split=Math.floor((last-first+1)/2)+first;
 const [p0,p1,p2,p3]=b;
 for(let i=first+1;i<last;i++){
  const t=u[i-first],m=1-t,b0=m*m*m,b1=3*m*m*t,b2=3*m*t*t,b3=t*t*t;
  const ex=b0*p0[0]+b1*p1[0]+b2*p2[0]+b3*p3[0]-d[i][0],ey=b0*p0[1]+b1*p1[1]+b2*p2[1]+b3*p3[1]-d[i][1],e=Math.sqrt(ex*ex+ey*ey);
  if(e>max){max=e;split=i;}
 }
 return [max,Math.min(Math.max(split,first+1),last-1)];
}
function newton(b:Bez,p:V2,t:number):number{
 const [p0,p1,p2,p3]=b,m=1-t;
 const qx=m*m*m*p0[0]+3*m*m*t*p1[0]+3*m*t*t*p2[0]+t*t*t*p3[0]-p[0],qy=m*m*m*p0[1]+3*m*m*t*p1[1]+3*m*t*t*p2[1]+t*t*t*p3[1]-p[1];
 const d1x=3*m*m*(p1[0]-p0[0])+6*m*t*(p2[0]-p1[0])+3*t*t*(p3[0]-p2[0]),d1y=3*m*m*(p1[1]-p0[1])+6*m*t*(p2[1]-p1[1])+3*t*t*(p3[1]-p2[1]);
 const d2x=6*m*(p2[0]-2*p1[0]+p0[0])+6*t*(p3[0]-2*p2[0]+p1[0]),d2y=6*m*(p2[1]-2*p1[1]+p0[1])+6*t*(p3[1]-2*p2[1]+p1[1]);
 const num=qx*d1x+qy*d1y,den=d1x*d1x+d1y*d1y+qx*d2x+qy*d2y;
 if(den===0)return t;
 const r=t-num/den;return r<0?0:r>1?1:r;
}
