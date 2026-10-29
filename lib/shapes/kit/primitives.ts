import type {Kit,PathSeg,Pt,Shape} from './isogen.ts';
/** Primitives P1–P9 for kit shapes (docs/strategy/p2-explain-foundation-plan.md, WS-C step 1), composed from the kit's
 *  own functions (createKit() in ./isogen.ts) and never patched into it. They turn isometric world geometry (u, v, w;
 *  w up; the eye looks along -(1,1,1)) into kit shapes whose numbers layout() then fits, centres and rounds.
 *
 *  The output rules: a circle on a world plane projects to an iso ellipse (rx 1.2247 r, ry 0.7071 r, turned 0 or ±60
 *  degrees), and is written as an <ellipse> or as SVG `A` arcs; Bézier profile edges project exactly to Béziers; an
 *  ellipsoid's outline is its projected ellipse as four Béziers; a union's outline is exact (its members' lines, and
 *  their elliptic arcs as Béziers of at most a quarter turn); a lathe's outline is fitted with cubic Béziers to within
 *  a tolerance of its dense polyline (0.35 units after layout; the compiler passes the matching pre-layout figure),
 *  straight runs staying lines. So no 36- to 180-point polyline is ever written. Strokes are the house's: every body
 *  face is outlined at 1.7, a union is one silhouette drawn once at 1.7 (no doubled 3.4 stroke), and a tube is a
 *  filled band outlined at 1.7 (no stroke as wide as its gauge).
 *
 *  - P1 tone(n, base)                      the 3-tone quantiser: up is face (or the part's base tone), +v mid, +u shade
 *  - P2 cylAxis(p0, p1, r)                 a cylinder along u, v or w
 *  - P3 extrude(profile, frame, depth)     a profile pushed along its plane's normal; visible walls whose normals
 *                                          turn less than 40 degrees merge into one band
 *  - P4 lathe(at, profile)                 a body of revolution about the vertical
 *  - P5 union(members)                     one outlined silhouette over 2 to 4 convex bodies, exact
 *  - P6 tube(path, width)                  a rod: a band of fixed screen width, rounded at its ends
 *  - P7 plate3(profile, frame, t)          a thin plate in any axis plane (P3 with depth t)
 *  - P8 convex(at, radii)                  an ellipsoid: its outline is the projected ellipse
 *  - P9 visibleArc(c, axis, r)             the half of a ring that faces the eye (bands on cylinders)
 *  Kit 2 (docs/strategy/p3-explain-anything-plan.md, D5 and D32), additive: the P1-P9 drawers above are kit 1's and
 *  are not changed.
 *  - P10 figure(pose, u, v, face, prop?)   a person from one of two static pose tables, with its prop
 *  - P11 lathe2(at, profile, corners)      a body of revolution whose profile is smooth between hard knots
 *  - P12 bandArc(c, axis, r, w)            a flush band: the ring's visible half, trimmed so its caps stay inside the
 *                                          host's silhouette (a collar is drawn by the compiler from P2 cylinders)
 *  - P13 tube2Line(path, rho), tube2Segs,  a tube whose bends are 3D fillets, outlined by fitted offsets, its ends flat
 *        tube2Sides                        (the end disc's ellipse: iso on a u, v or w leg), round or cut (a cut is
 *                                          never stroked)
 *  - P14 recess(open, frame, n, depth)   a cut into a face: the floor through the opening, and the walls the eye
 *                                          sees, each clipped to the opening exactly (recessWalls), with no clip path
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
/** The signed area of a loop (positive counter-clockwise in its own x and y); 8 samples per curved edge settle the
 *  sign for any profile the grammar allows. */
export function loopArea(l:Loop){const p=sampleLoop(l,8);let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1];}return a/2;}
/** The exact extent of a profile, [x0, y0, x1, y1]: every edge's ends, an arc's axis crossings within its sweep, and
 *  the points where a Bézier turns in x or y. */
export function loopBox(l:Loop):[number,number,number,number]{
 const b:[number,number,number,number]=[Infinity,Infinity,-Infinity,-Infinity];
 const take=(p:V2)=>{if(p[0]<b[0])b[0]=p[0];if(p[1]<b[1])b[1]=p[1];if(p[0]>b[2])b[2]=p[0];if(p[1]>b[3])b[3]=p[1];};
 const H=Math.PI/2,CS=[1,0,-1,0];
 for(const s of l){
  take(segPoint(s,0));take(segPoint(s,1));
  if(s.k==='A'){
   const lo=Math.min(s.a0,s.a1),hi=Math.max(s.a0,s.a1);
   for(let k=Math.ceil(lo/H-1e-12);k*H<=hi+1e-12;k++){const q=((k%4)+4)%4;take([s.c[0]+s.r*CS[q],s.c[1]+s.r*CS[(q+3)%4]]);}
  }else if(s.k==='C')for(let d=0;d<2;d++){
   const A=s.p[1][d]-s.p[0][d],B=s.p[2][d]-s.p[1][d],C=s.p[3][d]-s.p[2][d],qa=A-2*B+C,qb=2*(B-A),ts:number[]=[];
   if(Math.abs(qa)<1e-12){if(Math.abs(qb)>1e-12)ts.push(-A/qb);}
   else{const disc=qb*qb-4*qa*A;if(disc>=0){const r=Math.sqrt(disc);ts.push((-qb+r)/(2*qa),(-qb-r)/(2*qa));}}
   for(const t of ts)if(t>0&&t<1)take(segPoint(s,t));
  }
 }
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
const LEAF_C1:V2=[0.62,0.18],LEAF_C2:V2=[0.5,0.74];
let leafWidest=0;
export function leafP(w:number,h:number):Loop{
 /* the unit leaf's right edge; its widest point, found once per isolate, scales to w/2 */
 const c1=LEAF_C1,c2=LEAF_C2;
 if(!leafWidest)for(let i=1;i<64;i++){const t=i/64,m=1-t,x=3*m*m*t*c1[0]+3*m*t*t*c2[0];if(x>leafWidest)leafWidest=x;}
 const k=w/2/leafWidest,R=(p:V2):V2=>[p[0]*k,p[1]*h],L=(p:V2):V2=>[-p[0]*k,p[1]*h];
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
  const loop=loopArea(profile)<0?reverseLoop(profile):profile,e1=f.e1,e2=f.e2;
  /* the outward wall normal at t: the profile's tangent turned a quarter in its plane (e1 and e2 are orthonormal) */
  const normal=(s:Seg,t:number):V3=>{const d=segTangent(s,t),m=Math.hypot(d[0],d[1])||1,x=d[1]/m,y=-d[0]/m;return [e1[0]*x+e2[0]*y,e1[1]*x+e2[1]*y,e1[2]*x+e2[2]*y];};
  const vis=(s:Seg,t:number)=>{const n=normal(s,t);return n[0]+n[1]+n[2];};
  /* split every edge where its visibility changes */
  type Piece={s:Seg;vis:boolean;n0:V3;n1:V3};
  const pieces:Piece[]=[],piece=(g:Seg)=>pieces.push({s:g,vis:vis(g,0.5)>1e-9,n0:normal(g,0),n1:normal(g,1)});
  for(const s of loop){
   const cuts:number[]=[];
   /* a profile edge turns through at most a half turn (arcs) or bends gently (Béziers), so 16 samples find every
      change of visibility, and 40 halvings place it to 1e-12 of the edge; a line's visibility never changes */
   if(s.k!=='L'){const N=16;let prev=vis(s,0);for(let i=1;i<=N;i++){const t=i/N,cur=vis(s,t);
    if((prev>1e-9)!==(cur>1e-9)){let lo=(i-1)/N,hi=t;for(let k=0;k<40;k++){const mid=(lo+hi)/2;if((vis(s,mid)>1e-9)===(prev>1e-9))lo=mid;else hi=mid;}cuts.push((lo+hi)/2);}prev=cur;}}
   let rest=s,done=0;
   for(const c of cuts){const tt=(c-done)/(1-done);if(tt<=1e-9||tt>=1-1e-9)continue;const [a,b]=segSplit(rest,tt);piece(a);rest=b;done=c;}
   piece(rest);
  }
  const n=pieces.length,COS40=Math.cos(40*Math.PI/180);
  const sharp=(k:number)=>dot3(pieces[(k-1+n)%n].n1,pieces[k].n0)<COS40;
  let start=0;for(let k=0;k<n;k++)if(!pieces[k].vis||sharp(k)){start=k;break;}
  const runs:Seg[][]=[];let cur:Seg[]=[];
  for(let i=0;i<n;i++){
   const k=(start+i)%n,p=pieces[k];
   if(!p.vis){if(cur.length)runs.push(cur);cur=[];continue;}
   if(cur.length&&sharp(k)){runs.push(cur);cur=[];}
   cur.push(p.s);
  }
  if(cur.length)runs.push(cur);
  const back=mapOf(f),front=mapOf(f,depth),half=mul(depth,0.5);
  const depthAt=(p:V2)=>dot3(add(add(add(f.o,mul(e1,p[0])),mul(e2,p[1])),half),VIEW);
  const bands=runs.map(r=>{
   /* a band's tone is its mean normal's, and its paint order its mean depth, over 9 samples per edge (a line's are
      all alike, so its middle stands for them, weighted by its length) */
   let nm:V3=[0,0,0],depthKey=0,cnt=0;
   for(const s of r){
    if(s.k==='L'){nm=add(nm,mul(normal(s,0.5),9*len2(sub2(s.b,s.a))));depthKey+=9*depthAt(segPoint(s,0.5));cnt+=9;continue;}
    for(let i=0;i<=8;i++){const t=i/8;nm=add(nm,normal(s,t));depthKey+=depthAt(segPoint(s,t));cnt++;}
   }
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
 /** A union member's screen region, for P5: its exact outline as pieces (lines and elliptic arcs) in hull()'s
  *  turning order, and an exact inside test. A box is the hull of its corners; an ellipsoid its projected ellipse; a
  *  cylinder its two end ellipses and the band between them (the major axis of an axis-plane ellipse is square to the
  *  cylinder's screen direction, so the band's sides end there). */
 function memberRegion(m:UnionMemberGeom):Region{
  if(m.p==='box'){
   const [u,v,w]=m.at,[du,dv,dw]=m.size,c:Pt[]=[];for(const a of [0,du])for(const b of [0,dv])for(const d of [0,dw])c.push(P([u+a,v+b,w+d]));
   const h=hull(c);return {pieces:h.map((a,i)=>({k:'L' as const,a,b:h[(i+1)%h.length]})),inside:polygonInside(h)};
  }
  if(m.p==='convex'){const e=ellipsoidOutline(m.at,m.radii),N=cross2(e.major,e.minor)>0?e.minor:[-e.minor[0],-e.minor[1]] as Pt;
   return {pieces:[{k:'E',c:e.c,M:e.major,N,t0:0,t1:2*Math.PI}],inside:ellipseInside(e)};}
  const i=[0,1,2].find(k=>m.from[k]!==m.to[k])??2,axis=(['u','v','w'] as const)[i],E0=axisEllipse(m.from,axis,m.r),E1=axisEllipse(m.to,axis,m.r);
  const in0=ellipseInside(E0),in1=ellipseInside(E1),d:Pt=[E1.c[0]-E0.c[0],E1.c[1]-E0.c[1]],dd=dot2(d,d),M=E0.major,mm=dot2(M,M);
  /* E(t) = c + M cos t + N sin t with N the minor axis turned away from the far end: the near end's half from +M to
     -M (t 0 to π) passes through +N, away from the far end; the far end's half from -M to +M (t π to 2π) passes
     through -N, away from the near end; the band's sides join them. Turned round when not in hull()'s order. */
  const N:Pt=dot2(E0.minor,d)>0?[-E0.minor[0],-E0.minor[1]]:E0.minor,plus=(c:Pt,v:Pt,k:number):Pt=>[c[0]+v[0]*k,c[1]+v[1]*k];
  let pieces:Piece[]=[{k:'E',c:E0.c,M,N,t0:0,t1:Math.PI},{k:'L',a:plus(E0.c,M,-1),b:plus(E1.c,M,-1)},
   {k:'E',c:E1.c,M,N,t0:Math.PI,t1:2*Math.PI},{k:'L',a:plus(E1.c,M,1),b:plus(E0.c,M,1)}];
  if(pieceArea(pieces)<0)pieces=pieces.slice().reverse().map(reversePiece);
  return {pieces,inside:p=>{
   if(in0(p)||in1(p))return true;
   const q:Pt=[p[0]-E0.c[0],p[1]-E0.c[1]],t=dot2(q,d)/dd,s=dot2(q,M)/mm;
   return t>0&&t<1&&Math.abs(s)<1-1e-12;
  }};
 }
 /** P5's outline: the exact outer boundary of the members' union (lines and Bézier arcs), and points on it. */
 function unionDense(members:UnionMemberGeom[]):{segs:PathSeg[];dense:Pt[]}{return unionOutline(members.map(memberRegion));}
 /** P5. One silhouette over convex bodies: the outer boundary of their union, filled and outlined once at 1.7. */
 function union(members:UnionMemberGeom[],fill:string,outline=unionDense(members)):Shape{
  return kit.path(outline.segs,fill,'stroke',1.7);
 }
 /** A lathe profile, smooth: a Catmull–Rom curve through its [radius, height] points (the ends held), with radii
  *  kept at or above 0. Two points make a straight frustum. */
 function latheProfile(profile:[number,number][]):[number,number][]{
  const n=profile.length,at=(i:number)=>profile[Math.max(0,Math.min(n-1,i))],out:[number,number][]=[];
  for(let i=0;i<n-1;i++){
   /* circles 0.4 apart are smooth enough where the radius is large; near a tip they crowd to 0.1, or the envelope
      of the tiny circles comes out ragged (the envelope then stays within 0.02 of the true outline) */
   const p0=at(i-1),p1=at(i),p2=at(i+1),p3=at(i+2),step=Math.max(0.1,Math.min(0.4,0.7*ISO_RY*Math.min(p1[0],p2[0]))),k=Math.max(2,Math.ceil(Math.abs(p2[1]-p1[1])/step));
   for(let j=0;j<k;j++){
    const t=j/k,t2=t*t,t3=t2*t,c=(a:number,b:number,d:number,e:number)=>0.5*(2*b+(-a+d)*t+(2*a-5*b+4*d-e)*t2+(-a+3*b-3*d+e)*t3);
    out.push([Math.max(0,c(p0[0],p1[0],p2[0],p3[0])),c(p0[1],p1[1],p2[1],p3[1])]);
   }
  }
  out.push([profile[n-1][0],profile[n-1][1]]);
  return out;
 }
 /** P4's dense outline: the envelope of the projected circles of the smooth profile, symmetric about the axis,
  *  sampled on 33 scanlines (N + 1) that crowd toward the top and bottom: the closed loop, its right half (top to foot)
  *  and the axis. */
 function latheDense(c:V3,profile:[number,number][],smooth?:[number,number][],N=32):{loop:Pt[];right:Pt[];ax:number}{
  const base=P(c),rings=(smooth??latheProfile(profile)).map(([r,h])=>({cy:base[1]-h,rx:ISO_RX*r,ry:ISO_RY*r})).filter(e=>e.ry>0);
  let y0=Infinity,y1=-Infinity,maxRy=0;for(const e of rings){y0=Math.min(y0,e.cy-e.ry);y1=Math.max(y1,e.cy+e.ry);maxRy=Math.max(maxRy,e.ry);}
  for(const [r,h] of [profile[0],profile[profile.length-1]])if(r===0){y0=Math.min(y0,base[1]-h);y1=Math.max(y1,base[1]-h);}
  /* rings in screen order, so each scanline reads only the window of rings that can reach it */
  rings.sort((a,b)=>a.cy-b.cy);
  const right:Pt[]=[];let lo=0;
  for(let i=0;i<=N;i++){
   const y=y0+(y1-y0)*(1-Math.cos(Math.PI*i/N))/2;let hw=0;
   while(lo<rings.length&&rings[lo].cy<y-maxRy)lo++;
   for(let k=lo;k<rings.length&&rings[k].cy<=y+maxRy;k++){const e=rings[k],d=(y-e.cy)/e.ry;if(d>=-1&&d<=1){const x=e.rx*Math.sqrt(1-d*d);if(x>hw)hw=x;}}
   right.push([base[0]+hw,y]);
  }
  const left=right.slice().reverse().map(([x,y]):Pt=>[2*base[0]-x,y]);
  const ring=[...right,...left].filter((p,i,a)=>i===0||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>1e-9);
  if(Math.hypot(ring[0][0]-ring[ring.length-1][0],ring[0][1]-ring[ring.length-1][1])<1e-9)ring.pop();
  return {loop:ring,right,ax:base[0]};
 }
 /** P4's outline at a tolerance: the right half fitted from the top of the axis to its foot (where the outline
  *  crosses the axis smoothly, its tangent there is level) and mirrored across the axis for the left half. */
 function latheSegs(d:{right:Pt[];ax:number},tol:number):PathSeg[]{
  const r=d.right,n=r.length,level=(a:Pt,b:Pt)=>Math.abs(b[1]-a[1])<=Math.tan(12.5*Math.PI/180)*Math.abs(b[0]-a[0]);
  const half=fitPath(r,false,tol,25,[level(r[0],r[1])?[1,0]:undefined,level(r[n-1],r[n-2])?[1,0]:undefined]);
  const m=(p:Pt):Pt=>[2*d.ax-p[0],p[1]],back:PathSeg[]=[];
  /* walk the right half backwards, mirrored: each segment ends where the one before it started */
  for(let k=half.length-1;k>=1;k--){
   const g=half[k],start=(k===1?half[0][1]:segEndPt(half[k-1])) as Pt;
   if(g[0]==='L')back.push(['L',m(start)]);
   else if(g[0]==='C')back.push(['C',m(g[2]),m(g[1]),m(start)]);
  }
  return [...half,...back,['Z']];
 }
 /** P4. A body of revolution about the vertical through `at`, from [radius, height] points (heights rising), drawn as
  *  its fitted outline in one tone; the top, when it has a radius, gets a cap. */
 function lathe(c:V3,profile:[number,number][],body:string,cap:string,tol:number,dense=latheDense(c,profile)):Shape[]{
  const out=[kit.path(tol>0?latheSegs(dense,tol):fitPath(dense.loop,true,0),body,'stroke',1.7)],[rl,hl]=profile[profile.length-1];
  if(rl>0){const e=axisEllipse([c[0],c[1],c[2]+hl],'w',rl);out.push(kit.path(fullEllipse(e),cap,'stroke',1.7));}
  return out;
 }

 /* ---------- P6 ---------- */
 /** P6's outline: a band `width` across (in this drawing's units) along the projected path, mitred at its bends
  *  (bevelled past 120 degrees) and rounded at both ends with Bézier half-circles. A width of 0 gives the centreline
  *  alone, which measures the band's extent for the compiler's layout probe. */
 function tubeSegs(path:V3[],width:number):PathSeg[]{
  const s:Pt[]=[];for(const q of path){const p=P(q);if(!s.length||Math.hypot(p[0]-s[s.length-1][0],p[1]-s[s.length-1][1])>1e-9)s.push(p);}
  const h=width/2;
  if(!(h>0))return [['M',s[0]],...s.slice(1).map(p=>['L',p] as PathSeg)];
  if(s.length===1){const c=s[0],pt=(x:number,y:number):Pt=>[c[0]+h*x,c[1]+h*y],q:[number,number][]=[[1,0],[0,1],[-1,0],[0,-1]],segs:PathSeg[]=[['M',pt(1,0)]];
   for(let i=0;i<4;i++){const [x0,y0]=q[i],[x1,y1]=q[(i+1)%4];segs.push(['C',pt(x0+KAPPA*x1,y0+KAPPA*y1),pt(x1+KAPPA*x0,y1+KAPPA*y0),pt(x1,y1)]);}
   return [...segs,['Z']];}
  const n=s.length,d:V2[]=[];for(let i=0;i<n-1;i++)d.push(unit2(sub2(s[i+1] as V2,s[i] as V2)));
  const perp=(v:V2):V2=>[-v[1],v[0]],left:Pt[]=[],right:Pt[]=[],off=(p:Pt,v:V2,k:number):Pt=>[p[0]+v[0]*k,p[1]+v[1]*k];
  for(let i=0;i<n;i++){
   if(i===0||i===n-1){const nv=perp(d[i===0?0:n-2]);left.push(off(s[i],nv,h));right.push(off(s[i],nv,-h));continue;}
   const a=perp(d[i-1]),b=perp(d[i]),m=unit2(add2(a,b)),k=dot2(m,b);
   if(k<0.5){left.push(off(s[i],a,h),off(s[i],b,h));right.push(off(s[i],a,-h),off(s[i],b,-h));}
   else{left.push(off(s[i],m,h/k));right.push(off(s[i],m,-h/k));}
  }
  /* a half circle from p, around c, to q, bulging along v */
  const cap=(c:Pt,v:V2,p:Pt,q:Pt):PathSeg[]=>{const tip=off(c,v,h),u:V2=unit2(sub2(p as V2,c as V2));
   return [['C',off(p,v,KAPPA*h),off(tip,u,KAPPA*h),tip],['C',off(tip,u,-KAPPA*h),off(q,v,KAPPA*h),q]];};
  const end=d[n-2],start=mul2(d[0],-1);
  return [['M',left[0]],...left.slice(1).map(p=>['L',p] as PathSeg),...cap(s[n-1],end,left[left.length-1],right[right.length-1]),
   ...right.slice(0,-1).reverse().map(p=>['L',p] as PathSeg),...cap(s[0],start,right[0],left[0]),['Z']];
 }
 /** P6. An outlined rod along world points, of fixed screen width: tubeSegs' band, filled and outlined at 1.7 like
  *  every face. */
 function tube(path:V3[],width:number,fill:string):Shape{return kit.path(tubeSegs(path,width),fill,'stroke',1.7);}

 /* ---------- P11 (kit 2) ---------- */
 /** P11. A body of revolution about the vertical through `at`, from [radius, height] points with hard knots at
  *  `corners`: each smooth run between knots is its own band (pchipRuns), bottom to top, toned by P1 from its meridian
  *  normal (the run's chord, turned outward, on the meridian that faces the eye) and outlined at 1.7 like every face;
  *  then the top's cap, when it has a radius. A band's dense outline takes 2 scanline intervals per unit of its height
  *  on screen, 16 to 64 (P4's takes 32), so the fitted curve stays within the curve tolerance of the dense polyline
  *  both ways. A crease ring (P9's visible half) sits at each knot: it is the upper band's own lower edge, where that
  *  band does not overhang it, so it is drawn with the band and never twice. Each band is drawn as its dense outline
  *  until the compiler knows the layout scale and fits it (as P4's). */
 function lathe2(c:V3,profile:[number,number][],corners:readonly number[],tones:{side:(n:V3)=>string;cap:string}):{bands:{shape:Shape;dense:{loop:Pt[];right:Pt[];ax:number}}[];cap?:Shape;rings:[number,number][]}{
  const runs=pchipRuns(profile,corners),bands=runs.map(run=>{
   const [r0,h0]=run.points[0],[r1,h1]=run.points[run.points.length-1],m=Math.hypot(h1-h0,r1-r0)||1,nr=(h1-h0)/m,nh=-(r1-r0)/m;
   const tall=h1-h0+2*ISO_RY*Math.max(...run.points.map(q=>q[0])),dense=latheDense(c,run.points,run.samples,Math.min(64,Math.max(16,2*Math.ceil(tall))));
   return {shape:kit.path(fitPath(dense.loop,true,0),tones.side([nr*Math.SQRT1_2,nr*Math.SQRT1_2,nh]),'stroke',1.7),dense};
  });
  const [rl,hl]=profile[profile.length-1],rings=runs.flatMap((r,i)=>i?r.samples.slice(1):r.samples);
  return {bands,...(rl>0?{cap:kit.path(fullEllipse(axisEllipse([c[0],c[1],c[2]+hl],'w',rl)),tones.cap,'stroke',1.7)}:{}),rings};
 }

 /* ---------- P10 (kit 2) ---------- */
 /** A capsule's screen region for P5's union outline: the hull of its two end circles (radius 1.2247 r: every axis is
  *  u, v or w, so its band is as wide as its spheres), in hull()'s turning order, with an exact inside test. */
 function capsuleRegion(a:V3,b:V3,r:number):Region{
  const c0=P(a),c1=P(b),R=ISO_RX*r,d=unit2(sub2(c1 as V2,c0 as V2)),n:Pt=[-d[1]*R,d[0]*R],dR:Pt=[d[0]*R,d[1]*R],neg=(q:Pt):Pt=>[-q[0],-q[1]],plus=(c:Pt,q:Pt):Pt=>[c[0]+q[0],c[1]+q[1]];
  let pieces:Piece[]=[{k:'L',a:plus(c0,n),b:plus(c1,n)},{k:'E',c:c1,M:n,N:dR,t0:0,t1:Math.PI},{k:'L',a:plus(c1,neg(n)),b:plus(c0,neg(n))},{k:'E',c:c0,M:neg(n),N:neg(dR),t0:0,t1:Math.PI}];
  if(pieceArea(pieces)<0)pieces=pieces.slice().reverse().map(reversePiece);
  const L=dot2(sub2(c1 as V2,c0 as V2),sub2(c1 as V2,c0 as V2));
  return {pieces,inside:p=>{const q=sub2(p as V2,c0 as V2),t=L?Math.max(0,Math.min(1,dot2(q,sub2(c1 as V2,c0 as V2))/L)):0,e=sub2(q,mul2(sub2(c1 as V2,c0 as V2),t));return dot2(e,e)<R*R-1e-12;}};
 }
 /** P10. A person, drawn from its pose's literal table (POSES_P10) and never rigged (D5). A piece is a capsule, drawn as
  *  a band its diameter wide with round ends; or a chain of capsules bent at 90 degrees, drawn as one silhouette (P5's
  *  exact union outline), so a joint never paints one limb over the other; or the torso, a P11 lathe. Pieces paint in
  *  the table's order. The figure stands at (u, v) on w = FIGURE_FLOOR, facing right (+u) or left (+v): facing left
  *  swaps u and v, which mirrors the screen and keeps every depth, so one order serves both. The prop, if any, is drawn
  *  last, at its frame (`frame`: the one PROP_FRAME names; check-shapes plants a prop on another frame), from PROPS_P10:
  *  its shapes, then any piece it is drawn over (a gown, which a garment's place in the order would put before the head
  *  and the near arm, draws those two again over itself). */
 function figure(o:{pose:'stand'|'sit';u:number;v:number;face:'left'|'right';prop?:string;frame?:'hand'|'head'|'torso';side:(n:V3)=>string}):FigureDrawing{
  const T=POSES_P10[o.pose],W=(q:readonly number[]):V3=>o.face==='left'?[o.u+q[1],o.v+q[0],q[2]]:[o.u+q[0],o.v+q[1],q[2]];
  const dirOf=(a:readonly number[])=>{const p=W(a),z=W([0,0,0]);return [p[0]-z[0],p[1]-z[1],p[2]-z[2]] as V3;};
  const shapes:Shape[]=[],pieces:{name:string;solid:Solid;tone:string}[]=[],fits:{shape:Shape;dense:{loop:Pt[];right:Pt[];ax:number}}[]=[];
  const lo:V3=[Infinity,Infinity,Infinity],hi:V3=[-Infinity,-Infinity,-Infinity],take=(p:V3,r:number[])=>{for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]-r[i]);hi[i]=Math.max(hi[i],p[i]+r[i]);}};
  /* each capsule piece's outline, so a prop drawn over it can draw it again */
  const outlines=new Map<string,{segs:PathSeg[];tone:string}>();
  for(const q of T.pieces){
   if('torso' in q){
    const at=W(q.torso),t=lathe2(at,TORSO_P10,[],{side:o.side,cap:'face'}),r=Math.max(...TORSO_P10.map(x=>x[0]));
    shapes.push(...t.bands.map(b=>b.shape));fits.push(...t.bands);
    pieces.push({name:q.name,solid:{k:'lathe',at,rings:t.rings},tone:t.bands[0].shape.fill as string});
    take(at,[r,r,0]);take(add(at,[0,0,TORSO_P10[TORSO_P10.length-1][1]]),[r,r,0]);continue;
   }
   const caps=q.caps.map(([a,b,r])=>({a:W(a),b:W(b),r}));
   const segs=caps.length===1?tubeSegs([caps[0].a,caps[0].b],2*ISO_RX*caps[0].r):unionOutline(caps.map(c=>capsuleRegion(c.a,c.b,c.r))).segs;
   shapes.push(kit.path(segs,q.tone,'stroke',1.7));outlines.set(q.name,{segs,tone:q.tone});
   pieces.push({name:q.name,solid:{k:'caps',caps},tone:q.tone});
   for(const c of caps){take(c.a,[c.r,c.r,c.r]);take(c.b,[c.r,c.r,c.r]);}
  }
  const frames=Object.fromEntries(Object.entries(T.frames).map(([k,f])=>[k,{at:W(f.at),axis:dirOf(LOCAL[f.axis]),on:f.on}])) as FigureDrawing['frames'];
  if(o.prop===undefined)return {shapes,pieces,fits,frames,box:[lo,hi],propShapes:[]};
  const draw=PROPS_P10[o.prop];
  if(!draw)throw new Error(`P10 draws no prop ${o.prop}`);
  const fr=T.frames[o.frame??'hand'],torso=T.pieces.find(x=>'torso' in x) as {torso:L3},head=T.pieces.find(x=>x.name==='head') as {caps:(readonly [L3,L3,number])[]};
  const made=draw({pose:o.pose,frame:fr.at,axis:LOCAL[fr.axis],torso:torso.torso,head:head.caps[0][0],headR:head.caps[0][2],
   draw:propTools(W,dirOf,take,fits)});
  const own=[...made.shapes],again=(made.over??[]).map(n=>{const x=outlines.get(n)!;return kit.path(x.segs,x.tone,'stroke',1.7);});
  shapes.push(...own,...again);
  return {shapes,pieces,fits,frames,box:[lo,hi],propShapes:[...own,...again],
   prop:{tone:made.tones[0],tones:made.tones,on:fr.on,solid:made.items.length===1?made.items[0].solid:{k:'group',of:made.items.map(x=>x.solid)},
    items:made.items,over:made.over??[],covers:made.covers??[],...(made.decal?{decal:made.decal}:{})}};
 }
 /** What a prop draws with: world points and directions from the figure's own (f, l, w), and blocks, cylinders, rods,
  *  balls, plates, lathes and marks on a surface, each in one tone and outlined at 1.7 (a mark, unstroked), each with the
  *  solid the geometry gates read. Every one takes the figure's coordinates, so it is drawn mirrored when the figure
  *  faces left. */
 function propTools(W:(q:readonly number[])=>V3,D:(d:readonly number[])=>V3,take:(p:V3,r:number[])=>void,fits:{shape:Shape;dense:{loop:Pt[];right:Pt[];ax:number}}[]){
  const grow=(p:V3,r=0)=>take(p,[r,r,r]);
  /** a block from local corner lo to hi */
  const block=(l0:L3,l1:L3,t:string)=>{const a=W(l0),b=W(l1),lo:V3=[0,1,2].map(i=>Math.min(a[i],b[i])) as V3,hi:V3=[0,1,2].map(i=>Math.max(a[i],b[i])) as V3;grow(lo);grow(hi);
   return {shapes:kit.box(lo[0],lo[1],lo[2],hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2],{top:t,left:t,right:t}),solid:{k:'box',lo,hi} as Solid};};
  /** a cylinder between two local centres on one axis, its wall in one tone and its near end in another */
  const cylinder=(l0:L3,l1:L3,r:number,wall:string,end=wall)=>{const a=W(l0),b=W(l1);grow(a,r);grow(b,r);
   return {shapes:cylAxis(a,b,r,wall as ToneName,end as ToneName),solid:{k:'cyl',from:a,to:b,r} as Solid};};
  /** a rod along local points (P6's band, its world radius r), round at both ends */
  const rod=(pts:L3[],r:number,t:string)=>{const q=pts.map(W);for(const p of q)grow(p,r);
   return {shapes:[kit.path(tubeSegs(q,2*ISO_RX*r),t,'stroke',1.7)],solid:{k:'caps',caps:q.slice(1).map((b,k)=>({a:q[k],b,r}))} as Solid};};
  const ball=(c:L3,r:number,t:string)=>{const p=W(c);grow(p,r);return {shapes:[kit.circ(P(p),ISO_RX*r,t,'stroke',1.7)],solid:{k:'ell',at:p,radii:[r,r,r]} as Solid};};
  /** a thin plate standing square to the eye's azimuth (f + l): its profile upright on the screen, its back face
   *  through local point c, `t` thick toward the eye; and marks on its front face (unstroked). The eye's azimuth is
   *  the same world direction whichever way the figure faces, and the plate's x runs to the screen's right either way,
   *  so its marks never read mirrored. */
  const sign=(c:L3,profile:Loop,t:number,tn:string,marks:{loop:Loop;tone:string}[]=[])=>{
   const o=W(c),e1:V3=[Math.SQRT1_2,-Math.SQRT1_2,0],e2:V3=[0,0,1],n:V3=[Math.SQRT1_2,Math.SQRT1_2,0],b=loopBox(profile);
   for(const x of [b[0],b[2]])for(const y of [b[1],b[3]])for(const z of [0,t])grow(add(add(add(o,mul(e1,x)),mul(e2,y)),mul(n,z)));
   const front:Frame={o:add(o,mul(n,t)),e1,e2};
   return {shapes:[...plate3(profile,{o,e1,e2},t,{cap:tn as ToneName,side:()=>tn as ToneName}),...marks.map(m=>onPlane(m.loop,front,m.tone))],
    solid:{k:'prism',o,e1,e2,n,depth:t,loop:profile} as Solid};};
  /** a P11 lathe about the vertical through local point c, in one tone, fitted once the layout scale is known; `cap`
   *  false leaves its top open (a garment's neck) */
  const turned=(c:L3,profile:[number,number][],corners:number[],tn:string,cap=true)=>{
   const at=W(c),t=lathe2(at,profile,corners,{side:()=>tn,cap:tn}),r=Math.max(...profile.map(x=>x[0]));
   fits.push(...t.bands);take(add(at,[0,0,profile[0][1]]),[r,r,0]);take(add(at,[0,0,profile[profile.length-1][1]]),[r,r,0]);
   return {shapes:[...t.bands.map(b=>b.shape),...(cap&&t.cap?[t.cap]:[])],solid:{k:'lathe',at,rings:t.rings} as Solid};};
  return {W,D,block,cylinder,rod,ball,sign,turned,P,mark:(pts:V3[],tn:string)=>{for(const p of pts)grow(p);return kit.path([['M',P(pts[0])],...pts.slice(1).map(p=>['L',P(p)] as PathSeg),['Z']],tn,null);}};
 }

 /* ---------- P12 (kit 2) ---------- */
 /** P12, a flush band: P9's visible half of the ring at the host's radius, trimmed at each limb until its round cap
  *  (half the stroke `w`, in this drawing's units) just reaches the host's silhouette, so it never notches the
  *  outline (kit 1's band passes it: the gavel's nubs). The silhouette line runs through the major axis's end, square
  *  to it, so a point at angle t from that end is rx(1 − cos t) inside it. */
 function bandArc(c:V3,axis:'u'|'v'|'w',r:number,w:number):PathSeg[]{
  const e=axisEllipse(c,axis,r),d=dir(AXIS_VEC[axis]),mn:Pt=dot2(e.minor,d)>=0?[-e.minor[0],-e.minor[1]]:e.minor;
  const t0=Math.acos(Math.max(-1,Math.min(1,1-w/2/e.rx))),E=(t:number):Pt=>[e.c[0]+e.major[0]*Math.cos(t)+mn[0]*Math.sin(t),e.c[1]+e.major[1]*Math.cos(t)+mn[1]*Math.sin(t)];
  return [['M',E(t0)],['A',e.rx,e.ry,e.rot,0,cross2(e.major,mn)>0?1:0,E(Math.PI-t0)]];
 }

 /* ---------- P13 (kit 2) ---------- */
 /** P13's fillet at the inner point i of a path, for radius `rho` (world units), or null where the path runs straight
  *  on: the turn th, the legs' directions a and b, how far back the fillet starts (T) and its radius r. It is shrunk only
  *  where a leg is too short for it: a fillet takes at most half a leg it shares with another bend, and all of a leg
  *  to an end of the path or to a point where the path runs straight on (which needs none). */
 function bend2(path:readonly V3[],i:number,rho:number){
  const n=path.length,len=(a:V3)=>Math.hypot(a[0],a[1],a[2]),dir=(k:number)=>{const d=sub(path[k+1],path[k]);return mul(d,1/len(d));};
  const turn=(k:number)=>k<=0||k>=n-1?0:Math.acos(Math.max(-1,Math.min(1,dot3(dir(k-1),dir(k)))));
  const pa=sub(path[i],path[i-1]),pb=sub(path[i+1],path[i]),la=len(pa),lb=len(pb),a=mul(pa,1/la),b=mul(pb,1/lb);
  const th=Math.acos(Math.max(-1,Math.min(1,dot3(a,b))));
  if(th<1e-6)return null;
  const room=Math.min(la*(i===1||turn(i-1)<1e-6?1:0.5),lb*(i===n-2||turn(i+1)<1e-6?1:0.5)),tn=Math.tan(th/2),T=Math.min(rho*tn,room);
  return {th,a,b,T,r:T/tn};
 }
 /** P13's run: the path with every bend rounded by a 3D fillet of radius `rho` (world units), shrunk only where a leg
  *  is too short for it (bend2), as dense points (bends every 10 degrees or less). */
 function tube2Line(path:V3[],rho:number):V3[]{
  const n=path.length,out:V3[]=[[...path[0]] as V3],len=(a:V3)=>Math.hypot(a[0],a[1],a[2]);
  for(let i=1;i<n-1;i++){
   const f0=bend2(path,i,rho);
   if(!f0){out.push([...path[i]] as V3);continue;}
   const {th,a,b,T,r}=f0;
   const s=sub(path[i],mul(a,T)),perp=sub(b,mul(a,dot3(a,b))),nn=mul(perp,1/(len(perp)||1)),cc=add(s,mul(nn,r));
   const steps=Math.max(2,Math.ceil(th/(Math.PI/18)));
   for(let k=0;k<=steps;k++){const f=th*k/steps;out.push(add(cc,add(mul(nn,-r*Math.cos(f)),mul(a,r*Math.sin(f)))));}
  }
  out.push([...path[n-1]] as V3);
  return out.filter((p,k)=>k===0||len(sub(p,out[k-1]))>1e-9);
 }
 /** The radius each bend of a path is rounded at by tube2Line (world units), with its point; straight points left out. */
 function tube2Fillets(path:V3[],rho:number):{at:V3;r:number}[]{
  const out:{at:V3;r:number}[]=[];
  for(let i=1;i<path.length-1;i++){const f=bend2(path,i,rho);if(f)out.push({at:[...path[i]] as V3,r:f.r});}
  return out;
 }
 /** P13's outline over the run's points from k0 to k1: a band `w` wide on the screen (this drawing's units), its two
  *  sides offset from the projected run and fitted (Schneider, to `tol`), and each end closed by its kind: `flat`, the
  *  end disc's ellipse (endEllipse: iso when its leg runs along u, v or w), the half away from the band; `round`, P6's half circle; or `cut`,
  *  where a chunk meets the next (P13's `behind`). A cut is never stroked, so the band runs on across it with no seam:
  *  with one cut, the outline starts at one of its corners and stops at the other (an open path is filled as if it
  *  were closed, and its stroke leaves the closing line out); with two, this is the band to fill alone, and
  *  tube2Sides strokes its sides. */
 function tube2Segs(line:V3[],k0:number,k1:number,w:number,ends:[TubeEnd,TubeEnd],tol:number):PathSeg[]{
  const q=tube2Band(line,k0,k1,w,ends,tol),cut0=ends[0].kind==='cut',cut1=ends[1].kind==='cut';
  if(cut1&&!cut0)return [['M',q.R1],...q.bwd,...q.c0,...q.fwd];
  if(cut0&&!cut1)return [['M',q.L0],...q.fwd,...q.c1,...q.bwd];
  return [['M',q.L0],...q.fwd,...q.c1,...q.bwd,...q.c0,['Z']];
 }
 /** The two sides of a band cut at both ends (a middle chunk), as one stroke-only path of two runs. */
 function tube2Sides(line:V3[],k0:number,k1:number,w:number,tol:number):PathSeg[]{
  const q=tube2Band(line,k0,k1,w,[{kind:'cut'},{kind:'cut'}],tol);
  return [['M',q.L0],...q.fwd,['M',q.R1],...q.bwd];
 }
 /** tube2Segs' pieces: the band's corners (L0 and R1 start its two sides), its sides (fwd from L0, bwd from R1) and
  *  its end closures (c1 from the far end of fwd to R1; c0 from the far end of bwd to L0). */
 function tube2Band(line:V3[],k0:number,k1:number,w:number,ends:[TubeEnd,TubeEnd],tol:number){
  const s=line.slice(k0,k1+1).map(P),n=s.length,h=w/2;
  /* screen tangents: central differences, borrowed from a neighbour where the run points at the eye */
  const tg:V2[]=s.map((_,k)=>{const a=s[Math.max(0,k-1)],b=s[Math.min(n-1,k+1)];return [b[0]-a[0],b[1]-a[1]];});
  for(let pass=0;pass<2;pass++)for(let k=0;k<n;k++)if(len2(tg[k])<1e-9){const o=tg[k-1]??tg[k+1];if(o)tg[k]=o;}
  const nrm=tg.map(t=>{const u=unit2(t);return [-u[1],u[0]] as V2;}),L:Pt[]=s.map((p,k)=>[p[0]+nrm[k][0]*h,p[1]+nrm[k][1]*h]),R:Pt[]=s.map((p,k)=>[p[0]-nrm[k][0]*h,p[1]-nrm[k][1]*h]);
  /* a flat end's sides meet its ellipse at the ends of the major axis (square to the leg on the screen) */
  const ell=(k:number,e:TubeEnd)=>{
   if(e.kind!=='flat')return undefined;
   const E=endEllipse(line[k0+k],e.axis,e.r),m=dot2(E.major,nrm[k])>=0?E.major:[-E.major[0],-E.major[1]] as Pt;
   L[k]=[E.c[0]+m[0],E.c[1]+m[1]];R[k]=[E.c[0]-m[0],E.c[1]-m[1]];return E;
  };
  const e0=ell(0,ends[0]),e1=ell(n-1,ends[1]);
  const side=(pts:Pt[],into0:V2,into1:V2)=>pts.length<2?[]:fitPath(pts,false,tol,25,[unit2(into0),unit2(into1)]).slice(1);
  const t0=unit2(tg[0]),t1=unit2(tg[n-1]);
  const close=(e:TubeEnd,E:ReturnType<typeof axisEllipse>|undefined,from:Pt,to:Pt,out:V2,c:Pt):PathSeg[]=>{
   if(e.kind==='cut'||!E&&e.kind==='flat')return [['L',to]];
   /* the end disc's outer half, as Béziers (rounded arc radii would leave a small disc off the iso ratio, G2) */
   if(E){const u:Pt=[from[0]-E.c[0],from[1]-E.c[1]],mo:Pt=dot2(E.minor,out)>=0?E.minor:[-E.minor[0],-E.minor[1]];return pieceSegs({k:'E',c:E.c,M:u,N:mo,t0:0,t1:Math.PI},0,1);}
   const tip=[c[0]+out[0]*h,c[1]+out[1]*h] as Pt,u=unit2(sub2(from as V2,c as V2));
   return [['C',[from[0]+out[0]*KAPPA*h,from[1]+out[1]*KAPPA*h],[tip[0]+u[0]*KAPPA*h,tip[1]+u[1]*KAPPA*h],tip],['C',[tip[0]-u[0]*KAPPA*h,tip[1]-u[1]*KAPPA*h],[to[0]+out[0]*KAPPA*h,to[1]+out[1]*KAPPA*h],to]];
  };
  return {L0:L[0],R1:R[n-1],fwd:side(L,t0,mul2(t1,-1)),bwd:side(R.slice().reverse(),mul2(t1,-1),t0),
   c1:close(ends[1],e1,L[n-1],R[n-1],t1,s[n-1]),c0:close(ends[0],e0,R[0],L[0],mul2(t0,-1),s[0])};
 }

 /** A flat end's disc as an ellipse on the screen: that plane's iso ellipse for a leg along u, v or w; for any other
  *  leg (an end seated on a round host), the circle square to it, through ellipseOf (G2 reads only emitted ellipses and
  *  arcs; this one is drawn as Béziers). */
 function endEllipse(c:V3,axis:'u'|'v'|'w'|V3,r:number){
  if(typeof axis==='string')return axisEllipse(c,axis,r);
  const e1=unit(cross3(axis,Math.abs(axis[0])<0.9?[1,0,0]:[0,1,0])),e2=cross3(axis,e1);
  return {c:P(c),...ellipseOf(mapOf({o:c,e1,e2}),r)};
 }
 /** A flat end's whole disc, drawn on top where it faces the eye: four Béziers (see tube2Segs). */
 function tube2Cap(c:V3,axis:'u'|'v'|'w'|V3,r:number):PathSeg[]{const E=endEllipse(c,axis,r);return [['M',[E.c[0]+E.major[0],E.c[1]+E.major[1]]],...pieceSegs({k:'E',c:E.c,M:E.major,N:E.minor,t0:0,t1:2*Math.PI},0,1),['Z']];}

 /* ---------- P14 ---------- */
 /** P14. A recess cut `depth` into a face: `open` is the opening in the face's own (x, y) on frame f (the face's
  *  centre and its unit axes), n the face's outward normal. The eye sees the floor through the opening shifted by the
  *  depth carried along the view onto the face (t). The floor is the opening filled in the face's tone and outlined:
  *  where no wall covers it, that outline is the rim. The walls the eye sees (recessWalls) are painted over it, each
  *  toned by the way it faces into the hole (P1) and outlined at 1.7. There is no clip path: each wall is clipped to
  *  the opening exactly here, so its pieces are the opening's lines and iso arcs, their copies shifted by t, and lines
  *  along t. */
 function recess(open:Loop,f:Frame,n:V3,depth:number,tones:{floor:string;side:(m:V3)=>string}):{shapes:Shape[];walls:string[]}{
  const k=dot3(n,VIEW);if(!(k>0))throw new Error('P14: a recess is cut into a face the eye sees');
  const off=add(mul(n,-depth),mul(VIEW,depth/k)),t:V2=[dot3(off,f.e1),dot3(off,f.e2)],m=mapOf(f);
  const shapes:Shape[]=[kit.path(loopOn(open,m),tones.floor,'stroke',1.7)],walls:string[]=[];
  for(const w of recessWalls(open,t)){
   const into=unit(mul(add(mul(f.e1,w.normal[0]),mul(f.e2,w.normal[1])),-1)),tn=tones.side(into);
   walls.push(tn);shapes.push(kit.path(loopOn(w.loop,m),tn,'stroke',1.7));
  }
  return {shapes,walls};
 }

 return {P,dir,mapOf,at,ellipseOf,segsOn,loopOn,onPlane,lineOn,extrude,plate3,cylAxis,ringAxis,discAxis,visibleArc,axisEllipse,
  ellipsoidOutline,convex,union,unionDense,lathe,latheDense,latheSegs,latheProfile,tube,tubeSegs,fullEllipse,lathe2,figure,bandArc,tube2Line,tube2Fillets,tube2Segs,tube2Sides,tube2Cap,recess};
}
export type Primitives=ReturnType<typeof primitives>;
/** How P13 closes a run's end: `flat`, the end disc square to its leg, of radius r (world units), the leg along
 *  `axis` (u, v or w, or a unit world direction for a leg off them, which only an end seated on a round host has);
 *  `round`, P6's half circle; `cut`, a straight line across, where a chunk meets the next. */
export type TubeEnd={kind:'flat';axis:'u'|'v'|'w'|V3;r:number}|{kind:'round'}|{kind:'cut'};
/** P11's smooth runs: the profile split at its hard knots, each run a PCHIP curve r(h), the shape-preserving piecewise
 *  cubic Hermite interpolant (Fritsch and Butland, 1984: slopes by the weighted harmonic mean of the neighbouring
 *  secants, zero where they change sign, and the three-point ends of Moler's pchip), so a run never overshoots its
 *  points. Heights rise (G0), so r is a function of h. Each run is sampled as P4 samples its curve: steps of 0.1 to 0.4
 *  in height, by the radius. A run of two points is a frustum. */
export function pchipRuns(profile:[number,number][],corners:readonly number[]):{points:[number,number][];samples:[number,number][]}[]{
 const cuts=[0,...corners,profile.length-1];
 return cuts.slice(1).map((b,i)=>{const points=profile.slice(cuts[i],b+1);return {points,samples:pchipSamples(points)};});
}
function pchipSamples(pts:[number,number][]):[number,number][]{
 const n=pts.length,H:number[]=[],S:number[]=[],d=new Array<number>(n).fill(0),out:[number,number][]=[];
 for(let i=0;i<n-1;i++){H.push(pts[i+1][1]-pts[i][1]);S.push((pts[i+1][0]-pts[i][0])/H[i]);}
 const end=(h0:number,h1:number,s0:number,s1:number)=>{
  const e=((2*h0+h1)*s0-h0*s1)/(h0+h1);
  return Math.sign(e)!==Math.sign(s0)?0:Math.sign(s0)!==Math.sign(s1)&&Math.abs(e)>Math.abs(3*s0)?3*s0:e;
 };
 if(n===2)d[0]=d[1]=S[0];
 else{
  for(let k=1;k<n-1;k++)if(S[k-1]*S[k]>0){const w1=2*H[k]+H[k-1],w2=H[k]+2*H[k-1];d[k]=(w1+w2)/(w1/S[k-1]+w2/S[k]);}
  d[0]=end(H[0],H[1],S[0],S[1]);d[n-1]=end(H[n-2],H[n-3],S[n-2],S[n-3]);
 }
 for(let k=0;k<n-1;k++){
  const [ra,ha]=pts[k],[rb]=pts[k+1],step=Math.max(0.1,Math.min(0.4,0.7*ISO_RY*Math.min(ra,rb))),m=Math.max(2,Math.ceil(H[k]/step));
  for(let j=0;j<m;j++){
   const t=j/m,t2=t*t,t3=t2*t;
   out.push([Math.max(0,(2*t3-3*t2+1)*ra+(t3-2*t2+t)*H[k]*d[k]+(-2*t3+3*t2)*rb+(t3-t2)*H[k]*d[k+1]),ha+t*H[k]]);
  }
 }
 out.push([pts[n-1][0],pts[n-1][1]]);
 return out;
}
/** P10's drawing: the shapes in paint order, each piece's solid and tone (G9 checks their order), the outlines the
 *  compiler fits once it knows the scale, the three frames in world space, the world box, the shapes the prop draws
 *  (the compiler fits the layout without them, so people share one scale), and the prop: its main tone and every tone
 *  it is drawn in, the piece it rests on, its solid and its own items in paint order (G9 reads them after the pieces,
 *  and after them the pieces it is drawn over), the pieces it covers (G10 (c) exempts them) and, for a mark drawn on
 *  its piece's surface, points on that surface (G10 (a)). */
export type FigureDrawing={shapes:Shape[];pieces:{name:string;solid:Solid;tone:string}[];fits:{shape:Shape;dense:{loop:Pt[];right:Pt[];ax:number}}[];
 frames:Record<'hand'|'head'|'torso',{at:V3;axis:V3;on:string}>;box:[V3,V3];propShapes:Shape[];
 prop?:{tone:string;tones:string[];on:string;solid:Solid;items:{name:string;solid:Solid}[];over:string[];covers:string[];decal?:V3[]}};
/** The figure's own frame: f forward (+u facing right, +v facing left), l across toward the eye, w up; e is the eye's
 *  azimuth, (f + l)/√2, the way a vertical surface faces when the eye sees it square on (its profile stays upright on
 *  the screen, unsheared: the plane's horizontal projects to the screen's horizontal). */
type L3=readonly [number,number,number];
const S2=Math.SQRT1_2;
const LOCAL:Record<'f'|'l'|'w'|'e',L3>={f:[1,0,0],l:[0,1,0],w:[0,0,1],e:[S2,S2,0]};
type PosePiece={name:string;caps:(readonly [L3,L3,number])[];tone:ToneName}|{name:string;torso:L3};
/** The feet stand on this plane; a sitting figure's thighs rest on a seat whose top is SEAT_P10. */
export const FIGURE_FLOOR=-24,SEAT_P10=-14.5;
/** The torso, a P11 lathe from the hips (radius 5, wider than both legs together, so it is the pelvis too) to a point
 *  under the head. */
export const TORSO_P10:[number,number][]=[[5,0],[5.5,4],[6,9],[5,13],[0,15]];
/** The toque: a band (a knot at its top), then the puff; low enough that a standing figure at the default size, with
 *  its lift, stays inside the frame (G5) when it is fitted without its prop. */
const TOQUE_P10:[number,number][]=[[3.5,0],[3.5,2],[4.6,3.4],[4.8,4.7],[3.4,6],[0,6.5]];
/** The two poses, each its pieces in paint order (far side first), every axis on u, v or w (joints at 0 or 90
 *  degrees). The order is G9-clean by construction: each piece lies wholly past the ones before it in l, or above them
 *  in w (a falling ray meets the higher first), except the standing legs, whose tops end inside the torso. A bent limb
 *  is one chain, so its joint never interlocks. Limbs are mid, the bent arm and legs one silhouette each; the head is
 *  mid, so a white hat reads on it (G7). Each pose has three frames, each a point on its piece's surface, the way out of
 *  it there, and the piece: the hand (the near forearm's round end), the head (its top) and the torso (the chest, 9 up
 *  the torso where it is widest, on the meridian that faces the eye). */
export const POSES_P10:Record<'stand'|'sit',{pieces:PosePiece[];frames:Record<'hand'|'head'|'torso',{at:L3;axis:'f'|'l'|'w'|'e';on:string}>}>={
 stand:{pieces:[
  {name:'far_arm',caps:[[[0,-8,4],[0,-8,-5],2]],tone:'mid'},
  {name:'far_leg',caps:[[[0,-2.5,-8],[0,-2.5,-21.75],2.25]],tone:'mid'},
  {name:'near_leg',caps:[[[0,2.5,-8],[0,2.5,-21.75],2.25]],tone:'mid'},
  {name:'torso',torso:[0,0,-8]},
  {name:'head',caps:[[[0,0,11.5],[0,0,11.5],4.5]],tone:'mid'},
  {name:'near_arm',caps:[[[0,8,4],[0,8,-2],2],[[0,8,-2],[6,8,-2],2]],tone:'mid'},
 ],frames:{hand:{at:[8,8,-2],axis:'f',on:'near_arm'},head:{at:[0,0,16],axis:'w',on:'head'},torso:{at:[6*S2,6*S2,1],axis:'e',on:'torso'}}},
 sit:{pieces:[
  {name:'far_arm',caps:[[[0,-8,2],[0,-8,-6],2]],tone:'mid'},
  {name:'far_leg',caps:[[[0,-2.5,-12.25],[10,-2.5,-12.25],2.25],[[10,-2.5,-12.25],[10,-2.5,-21.75],2.25]],tone:'mid'},
  {name:'near_leg',caps:[[[0,2.5,-12.25],[10,2.5,-12.25],2.25],[[10,2.5,-12.25],[10,2.5,-21.75],2.25]],tone:'mid'},
  {name:'torso',torso:[0,0,-10]},
  {name:'head',caps:[[[0,0,9.5],[0,0,9.5],4.5]],tone:'mid'},
  {name:'near_arm',caps:[[[0,8,2],[0,8,-4],2],[[0,8,-4],[6,8,-4],2]],tone:'mid'},
 ],frames:{hand:{at:[8,8,-4],axis:'f',on:'near_arm'},head:{at:[0,0,14],axis:'w',on:'head'},torso:{at:[6*S2,6*S2,-1],axis:'e',on:'torso'}}},
};
/** The near forearm's radius: a hand prop is placed from the fist's centre, its radius back from the hand frame. */
const FIST_R=2;
type Drawn={shapes:Shape[];solid:Solid};
/** What figure() hands a prop's drawer (propTools): world points and directions from the figure's (f, l, w), and
 *  drawers that each give the shapes and the solid. */
type PropTools={W:(q:readonly number[])=>V3;D:(d:readonly number[])=>V3;P:(q:V3)=>Pt;
 block:(l0:L3,l1:L3,t:string)=>Drawn;cylinder:(l0:L3,l1:L3,r:number,wall:string,end?:string)=>Drawn;rod:(pts:L3[],r:number,t:string)=>Drawn;
 ball:(c:L3,r:number,t:string)=>Drawn;sign:(c:L3,profile:Loop,t:number,tone:string,marks?:{loop:Loop;tone:string}[])=>Drawn;
 turned:(c:L3,profile:[number,number][],corners:number[],tone:string,cap?:boolean)=>Drawn;mark:(pts:V3[],tone:string)=>Shape};
/** A prop's drawer is given its pose, its frame (the point and the way out of the piece, in the figure's coordinates),
 *  the torso's base, the head's centre and radius, and the drawers. It gives its shapes in paint order, its tones (the
 *  first is its main one), its items (each part of it with a solid, in paint order), the pieces drawn again over it,
 *  the pieces it covers, and a surface mark's points. */
type PropIn={pose:'stand'|'sit';frame:L3;axis:L3;torso:L3;head:L3;headR:number;draw:PropTools};
type PropOut={shapes:Shape[];tones:string[];items:{name:string;solid:Solid}[];over?:string[];covers?:string[];decal?:V3[]};
const plus=(a:L3,b:L3):L3=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const scaled=(a:L3,k:number):L3=>[a[0]*k,a[1]*k,a[2]*k];
/** The point of a prop drawn from its frame: a hand prop from the fist's centre, a head prop from the head's centre
 *  (its frame point less the piece's radius along the frame's axis), so a prop planted on another frame is drawn there. */
const fistOf=(x:PropIn)=>plus(x.frame,scaled(x.axis,-FIST_R)),headOf=(x:PropIn)=>plus(x.frame,scaled(x.axis,-x.headR));
const one=(name:string,d:Drawn)=>({name,solid:d.solid});
/** A lathe's rim lands on a ball of radius R where the ball's section is the rim's radius a: sqrt(R² − a²) above its
 *  centre (call 5 of 21 Oct). */
const rimOn=(R:number,a:number)=>Math.sqrt(R*R-a*a);
/** The twelve props of D5, each at its frame (spec.ts PROP_FRAME). Every one touches its frame's piece where the eye
 *  sees the contact (a hand prop on the fist's front or top, a head prop on the head, the torso's on the chest), so
 *  painted last it is in front of every piece it overlaps (G9 reads it after the pieces), and every one is at least 12
 *  units across its shorter side at the default size (G6 (d); check-shapes measures it). Tones are those every family
 *  reads against the figure's mid in all six states (G7): white, mark, hot and gold. */
const PROPS_P10:Record<string,(x:PropIn)=>PropOut>={
 /* a red cross painted on the chest where it faces the eye, so it stands upright and square on the screen: its
    horizontal arm follows the torso round (an arc), its vertical arm the profile (a vertical line on the screen) */
 medic_cross:x=>{
  const A=3,B=3.5,t=1.4,rings=pchipRuns(TORSO_P10,[])[0].samples,base=x.torso,hc=x.frame[2]-base[2]+0.5;
  const az=Math.atan2(x.frame[1]-base[1],x.frame[0]-base[0]);
  const rAt=(h:number)=>{for(let k=1;k<rings.length;k++)if(h<=rings[k][1]){const [r0,h0]=rings[k-1],[r1,h1]=rings[k];return r0+(r1-r0)*(h-h0)/(h1-h0);}return rings[rings.length-1][0];};
  /* (s, z): arc length round the torso from the eye's meridian, and height from the frame plus 0.5, so the cross's
     foot clears the near forearm in front of it */
  /* off the profile (a frame planted above the torso) the radius is held above 0, so the gate, not the drawer, refuses */
  const on=(s:number,z:number,out=0):V3=>{const r0=Math.max(rAt(hc+z),1e-3),r=r0+out,a=az+s/r0;return x.draw.W([base[0]+r*Math.cos(a),base[1]+r*Math.sin(a),base[2]+hc+z]);};
  const corners:[number,number][]=[[-t,-B],[t,-B],[t,-t],[A,-t],[A,t],[t,t],[t,B],[-t,B],[-t,t],[-A,t],[-A,-t],[-t,-t]],outline:V3[]=[];
  corners.forEach((p,k)=>{const q=corners[(k+1)%corners.length],n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/0.75));for(let i=0;i<n;i++)outline.push(on(p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n));});
  const inside=(s:number,z:number)=>(Math.abs(s)<=t&&Math.abs(z)<=B)||(Math.abs(s)<=A&&Math.abs(z)<=t),decal:V3[]=[...outline],caps:Capsule[]=[];
  for(let s=-A;s<=A+1e-9;s+=0.5)for(let z=-B;z<=B+1e-9;z+=0.5)if(inside(s,z)){decal.push(on(s,z));const p=on(s,z,0.15);caps.push({a:p,b:p,r:0.3});}
  return {shapes:[x.draw.mark(outline,'hot')],tones:['hot'],items:[{name:'medic_cross',solid:{k:'caps',caps}}],decal};
 },
 toque:x=>{const h=headOf(x),d=x.draw.turned(plus(h,[0,0,rimOn(x.headR,TOQUE_P10[0][0])]),TOQUE_P10,[1],'white');return {shapes:d.shapes,tones:['white'],items:[one('toque',d)]};},
 /* a hard hat: a brim, then its dome over the head's top */
 hard_hat:x=>{const h=headOf(x),d=x.draw.turned(plus(h,[0,0,1]),[[6.2,0],[6.2,0.7],[4.8,1],[4.7,2.4],[3.8,4],[2.2,5],[0,5.4]],[1,2],'mark');return {shapes:d.shapes,tones:['mark'],items:[one('hard_hat',d)]};},
 /* a mortarboard: a cap on the head, a square board on it (a diamond on the screen), and a tassel over its near edge */
 mortarboard:x=>{
  const h=headOf(x),a=3.9,y0=rimOn(x.headR,a),top=4.9,cap=x.draw.turned(plus(h,[0,0,y0]),[[a,0],[a,top-y0]],[],'mark',false);
  const board=x.draw.block(plus(h,[-5,-5,top]),plus(h,[5,5,top+0.8]),'mark');
  const cord=x.draw.rod([plus(h,[0,0,top+1.05]),plus(h,[0,4.4,top+1.05]),plus(h,[0,5.3,top+0.4]),plus(h,[0,5.3,top-2.4])],0.3,'white');
  const knot=x.draw.ball(plus(h,[0,5.3,top-2.9]),0.7,'white');
  return {shapes:[...cap.shapes,...board.shapes,...cord.shapes,...knot.shapes],tones:['mark','white'],items:[one('cap',cap),one('board',board),one('tassel',cord),one('knot',knot)]};
 },
 /* a headset: the band over the head from the near ear cup, the cup, and the microphone's boom to the mouth */
 headset:x=>{
  /* the band leaves the cup's top (it is the cup's radius above the ear) and ends where the head is about to hide it */
  const h=headOf(x),R=x.headR,arc:L3[]=[],a0=Math.asin(2/(R+0.6))*180/Math.PI;for(let k=0;k<=12;k++){const a=(a0+(150-a0)*k/12)*Math.PI/180;arc.push(plus(h,[0,(R+0.6)*Math.cos(a),(R+0.6)*Math.sin(a)]));}
  const band=x.draw.rod(arc,0.55,'mark'),cup=x.draw.cylinder(plus(h,[0,R-0.4,0]),plus(h,[0,R+0.9,0]),2,'mark');
  const boom=x.draw.rod([plus(h,[2.4,R+0.4,-0.6]),plus(h,[3.6,3.6,-2.6])],0.4,'mark'),tip=x.draw.ball(plus(h,[3.6,3.6,-2.6]),0.75,'mark');
  return {shapes:[...cup.shapes,...band.shapes,...boom.shapes,...tip.shapes],tones:['mark'],items:[one('cup',cup),one('band',band),one('boom',boom),one('mic',tip)]};
 },
 /* a coin held up against the fist's front, its face square to the forearm */
 coin:x=>{const c=fistOf(x),d=x.draw.cylinder(plus(c,[FIST_R,0,2.5]),plus(c,[FIST_R+1,0,2.5]),4,'gold');return {shapes:d.shapes,tones:['gold'],items:[one('coin',d)]};},
 /* a sheet held up in front of the fist, square to the eye, with three lines of text */
 sheet:x=>{
  const c=fistOf(x),at=plus(c,scaled(LOCAL.e,FIST_R)),bar=(y:number,w:number)=>({loop:polyP([[-w/2,y],[w/2,y],[w/2,y+0.9],[-w/2,y+0.9]]),tone:'mark'});
  const d=x.draw.sign(at,polyP([[-3.5,-2],[3.5,-2],[3.5,7],[-3.5,7]]),0.6,'white',[bar(4.6,5),bar(2.6,5),bar(0.6,3.4)]);
  return {shapes:d.shapes,tones:['white','mark'],items:[one('sheet',d)]};
 },
 /* a ballot: a card held up in front of the fist, square to the eye, with a tick */
 ballot:x=>{
  const c=fistOf(x),at=plus(c,scaled(LOCAL.e,FIST_R));
  const tick={loop:polyP([[-2.2,2.6],[-0.9,1.3],[1.9,4.4],[2.7,3.6],[-0.9,-0.3],[-3,1.8]]),tone:'mark'};
  const d=x.draw.sign(at,polyP([[-3.4,-1.6],[3.4,-1.6],[3.4,5.8],[-3.4,5.8]]),0.6,'white',[tick]);
  return {shapes:d.shapes,tones:['white','mark'],items:[one('ballot',d)]};
 },
 /* a gavel held up: its handle from the fist's top, its head across the top, its near face white */
 gavel:x=>{
  const c=fistOf(x),rh=0.75,handle=x.draw.rod([plus(c,[0,0,FIST_R+rh]),plus(c,[0,0,7])],rh,'mark');
  const head=x.draw.cylinder(plus(c,[0,-3.5,7.75]),plus(c,[0,3.5,7.75]),1.75,'mark','white');
  return {shapes:[...handle.shapes,...head.shapes],tones:['mark','white'],items:[one('handle',handle),one('head',head)]};
 },
 /* a camera held out in front of the fist: its back against the fist's front, its lens forward */
 camera:x=>{
  const c=fistOf(x),body=x.draw.block(plus(c,[FIST_R,-2.5,-2.5]),plus(c,[FIST_R+4,2.5,3]),'mark'),lens=x.draw.cylinder(plus(c,[FIST_R+4,0,0.25]),plus(c,[FIST_R+6,0,0.25]),1.75,'mark','white');
  return {shapes:[...body.shapes,...lens.shapes],tones:['mark','white'],items:[one('body',body),one('lens',lens)]};
 },
 /* a briefcase hung from the fist, its long side along the forearm: the case low enough that the forearm hides none of
    it at any size (its top 4 under the fist's centre: at 3.5 the forearm's underside hid about a unit² of the case's
    top, so a seated figure larger than the default failed G9), and its handle a loop from the case's top up to the
    fist's front, square to the forearm, where the eye sees the contact (nearer the fist's underside the fist hides the
    handle round it) */
 briefcase:x=>{
  const c=fistOf(x),top=-4,cs=x.draw.block(plus(c,[-2,-1.3,top-6]),plus(c,[6,1.3,top]),'mark'),rr=0.45,k=FIST_R+rr;
  const grip=x.draw.rod([plus(c,[1,0,top]),plus(c,[1.9,0,-1.9]),plus(c,[k,0,0]),plus(c,[3.7,0,-1.4]),plus(c,[4.1,0,top])],rr,'mark');
  return {shapes:[...cs.shapes,...grip.shapes],tones:['mark'],items:[one('case',cs),one('handle',grip)]};
 },
 /* a gown: a garment over the torso and the upper legs, drawn in the torso's place in the order, so the head and the
    near arm are drawn again over it; sitting, its lap covers the thighs */
 gown:x=>{
  const b=x.torso,over=['head','near_arm'],covers=['far_leg','near_leg'];
  if(x.pose==='stand'){const d=x.draw.turned(b,[[6.3,-7],[5.5,-1.5],[5.75,4],[6.2,9],[5.25,13],[0,15]],[1],'white',false);return {shapes:d.shapes,tones:['white'],items:[one('gown',d)],over,covers};}
  const lap=x.draw.block(plus(b,[-2.5,-5,-4.5]),plus(b,[12.5,5,0]),'white'),d=x.draw.turned(b,[[5.6,0],[5.75,4],[6.2,9],[5.25,13],[0,15]],[],'white',false);
  return {shapes:[...lap.shapes,...d.shapes],tones:['white'],items:[one('lap',lap),one('gown',d)],over,covers};
 },
};
/** G13's measure: how often a run's radius turns from growing to shrinking or back (level stretches skipped). */
export function slopeTurns(samples:readonly (readonly number[])[]):number{
 let turns=0,last=0;
 for(let i=1;i<samples.length;i++){const d=samples[i][0]-samples[i-1][0],s=Math.abs(d)<1e-9?0:Math.sign(d);if(s&&last&&s!==last)turns++;if(s)last=s;}
 return turns;
}
/** A union member's geometry, as spec.ts writes it. */
export type UnionMemberGeom={p:'box';at:V3;size:V3}|{p:'cyl';from:V3;to:V3;r:number}|{p:'convex';at:V3;radii:V3};
/** A capsule: every point within r of the segment from a to b (a sphere when a is b). */
export type Capsule={a:V3;b:V3;r:number};
/** The solid a drawn part stands for, in world units, for the geometry gates (lib/shapes/depth.ts): a block from lo to
 *  hi; a cylinder on a world axis; an ellipsoid; a prism (a profile loop on a plane through o, pushed `depth` along
 *  n); a body of revolution about the vertical through `at`, as its smooth profile's [radius, height] samples (one
 *  frustum between each two); capsules (a tube's run, a ring's circle, a figure's limbs); a rod (a cylinder from a to b
 *  on any axis, each end flat or, where `round` says so, a half sphere: a kit-2 tube's run, P13); or several of these. */
export type Solid={k:'box';lo:V3;hi:V3}|{k:'cyl';from:V3;to:V3;r:number}|{k:'ell';at:V3;radii:V3}|
 {k:'prism';o:V3;e1:V3;e2:V3;n:V3;depth:number;loop:Loop}|{k:'lathe';at:V3;rings:[number,number][]}|{k:'caps';caps:Capsule[]}|
 {k:'rod';a:V3;b:V3;r:number;round:[boolean,boolean]}|{k:'group';of:Solid[]};
/** One piece of an outline: a line, or the arc of E(t) = c + M cos t + N sin t from t0 to t1. */
export type PieceE={k:'E';c:Pt;M:Pt;N:Pt;t0:number;t1:number};
export type Piece={k:'L';a:Pt;b:Pt}|PieceE;
/** A convex region on the screen: its outline as pieces, in hull()'s turning order, and an exact test for points
 *  strictly inside it. */
export type Region={pieces:Piece[];inside:(p:Pt)=>boolean};
export function piecePoint(g:Piece,u:number):Pt{
 if(g.k==='L')return [g.a[0]+(g.b[0]-g.a[0])*u,g.a[1]+(g.b[1]-g.a[1])*u];
 const t=g.t0+(g.t1-g.t0)*u,c=Math.cos(t),s=Math.sin(t);return [g.c[0]+g.M[0]*c+g.N[0]*s,g.c[1]+g.M[1]*c+g.N[1]*s];
}
const reversePiece=(g:Piece):Piece=>g.k==='L'?{k:'L',a:g.b,b:g.a}:{...g,t0:g.t1,t1:g.t0};
function pieceArea(pieces:Piece[]){const p:Pt[]=[];for(const g of pieces)for(let i=0;i<8;i++)p.push(piecePoint(g,i/8));let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1];}return a/2;}
const segEndPt=(g:PathSeg):Pt|undefined=>g[0]==='Z'?undefined:g[0]==='A'?g[6]:g[g.length-1] as Pt;
/** The path segments that draw a piece from u0 to u1 (u0 > u1 runs backwards): a line, or cubic Béziers of at most a
 *  quarter turn each, k = 4/3 tan(δ/4) (within 3e-4 of the radius). */
function pieceSegs(g:Piece,u0:number,u1:number):PathSeg[]{
 if(g.k==='L')return [['L',piecePoint(g,u1)]];
 const a=g.t0+(g.t1-g.t0)*u0,b=g.t0+(g.t1-g.t0)*u1,n=Math.max(1,Math.ceil(Math.abs(b-a)/(Math.PI/2)-1e-9)),out:PathSeg[]=[];
 const E=(t:number):Pt=>[g.c[0]+g.M[0]*Math.cos(t)+g.N[0]*Math.sin(t),g.c[1]+g.M[1]*Math.cos(t)+g.N[1]*Math.sin(t)];
 const D=(t:number):Pt=>[-g.M[0]*Math.sin(t)+g.N[0]*Math.cos(t),-g.M[1]*Math.sin(t)+g.N[1]*Math.cos(t)];
 for(let i=0;i<n;i++){
  const t0=a+(b-a)*i/n,t1=a+(b-a)*(i+1)/n,k=4/3*Math.tan((t1-t0)/4),p0=E(t0),p3=E(t1),d0=D(t0),d1=D(t1);
  out.push(['C',[p0[0]+d0[0]*k,p0[1]+d0[1]*k],[p3[0]-d1[0]*k,p3[1]-d1[1]*k],p3]);
 }
 return out;
}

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
/** Strictly inside a convex polygon in hull()'s turning order. */
export function polygonInside(poly:Pt[]):(p:Pt)=>boolean{
 return p=>{for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])<=1e-12)return false;}return true;};
}
/** Strictly inside an ellipse given by its centre and semi-axis vectors. */
export function ellipseInside(e:{c:Pt;major:Pt;minor:Pt}):(p:Pt)=>boolean{
 const m2=e.major[0]*e.major[0]+e.major[1]*e.major[1],n2=e.minor[0]*e.minor[0]+e.minor[1]*e.minor[1];
 return p=>{const x=p[0]-e.c[0],y=p[1]-e.c[1],a=(x*e.major[0]+y*e.major[1])/m2,b=(x*e.minor[0]+y*e.minor[1])/n2;return a*a+b*b<1-1e-12;};
}
/** The outer boundary of a union of convex regions, exactly: each member's outline is kept where no other member
 *  covers it. Every piece is sampled (lines every unit or so, arcs every 15 degrees), and where the cover changes
 *  between two samples the crossing is found by halving the parameter step 16 times (to 1e-4 of a unit at these sizes). The kept runs are chained, each to the run
 *  that starts nearest its end (both crossings of one intersection agree to 1e-4), and the largest loop is drawn:
 *  its lines as lines and its arcs as Béziers. `dense`, made when read, is points on the outline itself. */
export function unionOutline(regions:Region[]):{segs:PathSeg[];dense:Pt[]}{
 type Run={i:number;from:number;to:number;pts:Pt[];closed:boolean};
 const runs:Run[]=[];
 regions.forEach((r,i)=>{
  const others=regions.filter((_,j)=>j!==i),covered=(p:Pt)=>{for(const o of others)if(o.inside(p))return true;return false;};
  /* samples as parameters s = piece index + fraction, in order round the loop */
  const P=r.pieces,S:number[]=[];
  P.forEach((g,k)=>{const n=g.k==='L'?Math.max(1,Math.ceil(Math.hypot(g.b[0]-g.a[0],g.b[1]-g.a[1]))):Math.max(2,Math.ceil(Math.abs(g.t1-g.t0)/(Math.PI/12)));for(let j=0;j<n;j++)S.push(k+j/n);});
  const at=(s:number):Pt=>{const k=Math.floor(s);return piecePoint(P[((k%P.length)+P.length)%P.length],s-k);};
  const n=S.length,pts=S.map(at),out=pts.map(p=>!covered(p));
  if(out.every(Boolean)){runs.push({i,from:0,to:P.length,pts,closed:true});return;}
  if(!out.some(Boolean))return;
  /* the crossing between a kept sample (parameter a) and a covered one (b), on the outline itself */
  const cross=(a:number,b:number):number=>{let lo=a,hi=b;for(let k=0;k<16;k++){const m=(lo+hi)/2;if(covered(at(m)))hi=m;else lo=m;}return (lo+hi)/2;};
  const next=(k:number)=>k+1<n?S[k+1]:P.length,prev=(k:number)=>k>0?S[k-1]:S[n-1]-P.length;
  let k0=0;while(out[k0]||!out[(k0+1)%n])k0++;
  let cur:Run|null=null;
  for(let q=1;q<=n;q++){
   const k=(k0+q)%n,kp=(k-1+n)%n,kn=(k+1)%n;
   if(!out[k])continue;
   if(!out[kp]){const from=cross(S[k],prev(k));cur={i,from,to:from,pts:[at(from)],closed:false};}
   cur!.pts.push(pts[k]);
   if(!out[kn]){const to=cross(S[k],next(k));cur!.to=to;cur!.pts.push(at(to));runs.push(cur!);cur=null;}
  }
 });
 const used=runs.map(()=>false),loops:Run[][]=[],dist=(p:Pt,q:Pt)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
 runs.forEach((r,s)=>{
  if(used[s])return;used[s]=true;
  const loop=[r];
  if(!r.closed)for(;;){
   const end=loop[loop.length-1].pts[loop[loop.length-1].pts.length-1];let best=-1,bd=dist(loop[0].pts[0],end);
   runs.forEach((q,k)=>{if(!used[k]&&!q.closed){const d=dist(q.pts[0],end);if(d<bd){bd=d;best=k;}}});
   if(best<0)break;
   used[best]=true;loop.push(runs[best]);
  }
  loops.push(loop);
 });
 const area=(l:Run[])=>{const p=l.flatMap(r=>r.pts);let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1];}return a/2;};
 const best=loops.reduce((b,l)=>Math.abs(area(l))>Math.abs(area(b))?l:b,loops[0]);
 /* draw each run from its start to its end parameter, piece by piece */
 const segs:PathSeg[]=[['M',best[0].pts[0]]];
 for(const r of best){
  const P=regions[r.i].pieces,from=r.from,to=r.to<=r.from&&!r.closed?r.to+P.length:r.to;
  for(let s=from;s<to-1e-12;){
   const k=Math.floor(s+1e-12),e=Math.min(to,k+1),g=P[((k%P.length)+P.length)%P.length];
   segs.push(...pieceSegs(g,s-k,e-k));s=e;
  }
 }
 segs.push(['Z']);
 /* points on the outline itself, every half unit along a line and every 2 degrees along an arc: made only when read
    (check-shapes measures the drawn outline against them) */
 const fine=():Pt[]=>best.flatMap(r=>{
  const P=regions[r.i].pieces,to=r.to<=r.from&&!r.closed?r.to+P.length:r.to,out:Pt[]=[];
  for(let s=r.from;s<to-1e-12;){
   const k=Math.floor(s+1e-12),e=Math.min(to,k+1),g=P[((k%P.length)+P.length)%P.length];
   const n=Math.max(1,Math.ceil(g.k==='L'?Math.hypot(g.b[0]-g.a[0],g.b[1]-g.a[1])*(e-s)*2:Math.abs(g.t1-g.t0)*(e-s)/(Math.PI/90)));
   for(let j=0;j<n;j++)out.push(piecePoint(g,s-k+(e-s)*j/n));
   s=e;
  }
  return out;
 });
 return {segs,get dense(){return fine();}};
}

/** Cubic Béziers (and lines, where a run is straight) through a dense point sequence, to within `tol`: corners
 *  (a turn of more than 25 degrees at one point) are kept sharp, and each run between them is fitted with
 *  Schneider's method (Graphics Gems, 1990): least squares for the control points, Newton reparameterisation, and a
 *  split at the worst point when it is still off. Returns M, the segments and, when closed, Z. A tolerance of 0 gives
 *  the polyline itself, thinned, which measures the same extent (the compiler's layout probe). */
export function fitPath(input:Pt[],closed:boolean,tol:number,cornerDeg=25,ends:[V2|undefined,V2|undefined]=[undefined,undefined]):PathSeg[]{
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
  /* an open path's ends may come with their tangents (pointing into the path) */
  const t1=!closed&&k===0&&ends[0]?ends[0]:smooth.has(a)?tangentAt(a):unit2(sub2(run[Math.min(2,run.length-1)],run[0]));
  const t2=!closed&&k===runs.length-1&&ends[1]?ends[1]:smooth.has(b)?mul2(tangentAt(b),-1):unit2(sub2(run[Math.max(run.length-3,0)],run[run.length-1]));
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

/* ---------- P14's geometry (kit 2, additive) ---------- */
/** A loop moved by v in its own plane: as exact as the loop. */
export function shiftLoop(l:Loop,v:V2):Loop{return l.map(s=>shiftSeg(s,v));}
function shiftSeg(s:Seg,v:V2):Seg{
 if(s.k==='L')return {k:'L',a:add2(s.a,v),b:add2(s.b,v)};
 if(s.k==='A')return {...s,c:add2(s.c,v)};
 return {k:'C',p:[add2(s.p[0],v),add2(s.p[1],v),add2(s.p[2],v),add2(s.p[3],v)]};
}
/** The piece of a line or arc between parameters u0 and u1 (an opening is lines and arcs). */
function subSeg(s:Seg,u0:number,u1:number):Seg{
 if(s.k==='L')return {k:'L',a:segPoint(s,u0),b:segPoint(s,u1)};
 if(s.k==='A')return {k:'A',c:s.c,r:s.r,a0:s.a0+(s.a1-s.a0)*u0,a1:s.a0+(s.a1-s.a0)*u1};
 throw new Error('P14: an opening is lines and arcs');
}
const segLength=(s:Seg)=>s.k==='L'?len2(sub2(s.b,s.a)):s.k==='A'?Math.abs(s.a1-s.a0)*s.r:len2(sub2(s.p[3],s.p[0]));
/** Where angle th falls on an arc, as its parameter (0 at a0, 1 at a1), or null when it is off the arc. */
function arcParam(s:Extract<Seg,{k:'A'}>,th:number,eps=1e-9):number|null{
 const lo=Math.min(s.a0,s.a1),hi=Math.max(s.a0,s.a1),k=Math.ceil((lo-eps-th)/(2*Math.PI)),a=th+2*Math.PI*k;
 if(a>hi+eps)return null;
 const u=(a-s.a0)/(s.a1-s.a0);return Math.min(1,Math.max(0,u));
}
/** Where a line from p along d (p + λd) meets a line or arc: each λ and the parameter on the other. */
function lineHits(p:V2,d:V2,s:Seg):{lam:number;u:number}[]{
 const out:{lam:number;u:number}[]=[];
 if(s.k==='L'){
  const e=sub2(s.b,s.a),den=cross2(d,e);if(Math.abs(den)<1e-12)return out;
  const w=sub2(s.a,p),lam=cross2(w,e)/den,u=cross2(w,d)/den;
  if(u>=-1e-9&&u<=1+1e-9)out.push({lam,u:Math.min(1,Math.max(0,u))});
  return out;
 }
 if(s.k!=='A')throw new Error('P14: an opening is lines and arcs');
 const f=sub2(p,s.c),A=dot2(d,d),B=2*dot2(f,d),C=dot2(f,f)-s.r*s.r,disc=B*B-4*A*C;
 if(disc<0||A<1e-24)return out;
 const q=Math.sqrt(disc);
 for(const lam of disc===0?[-B/(2*A)]:[(-B-q)/(2*A),(-B+q)/(2*A)]){const x=add2(f,mul2(d,lam)),u=arcParam(s,Math.atan2(x[1],x[0]));if(u!==null)out.push({lam,u});}
 return out;
}
/** The parameters along a where a and b (lines or arcs) cross. */
function crossingsOn(a:Seg,b:Seg):number[]{
 if(a.k==='L'){const d=sub2(a.b,a.a);return lineHits(a.a,d,b).filter(h=>h.lam>=-1e-9&&h.lam<=1+1e-9).map(h=>Math.min(1,Math.max(0,h.lam)));}
 if(a.k!=='A')throw new Error('P14: an opening is lines and arcs');
 if(b.k==='L')return lineHits(b.a,sub2(b.b,b.a),a).filter(h=>h.lam>=-1e-9&&h.lam<=1+1e-9).map(h=>h.u);
 if(b.k!=='A')throw new Error('P14: an opening is lines and arcs');
 /* two circles: the points on the line between their centres' radical axis */
 const D=sub2(b.c,a.c),dd=len2(D);
 if(dd<1e-12||dd>a.r+b.r+1e-12||dd<Math.abs(a.r-b.r)-1e-12)return [];
 const x=(dd*dd+a.r*a.r-b.r*b.r)/(2*dd),h=Math.sqrt(Math.max(0,a.r*a.r-x*x)),m=add2(a.c,mul2(D,x/dd)),n:V2=[-D[1]/dd,D[0]/dd],out:number[]=[];
 for(const pt of h<1e-12?[m]:[add2(m,mul2(n,h)),add2(m,mul2(n,-h))]){
  const ua=arcParam(a,Math.atan2(pt[1]-a.c[1],pt[0]-a.c[0])),ub=arcParam(b,Math.atan2(pt[1]-b.c[1],pt[0]-b.c[0]));
  if(ua!==null&&ub!==null)out.push(ua);
 }
 return out;
}
/** Inside a closed loop of lines and arcs (even-odd, exact: a ray along +x against each line and circle). */
function insideLoop(l:Loop,p:V2):boolean{
 let inside=false;
 for(const s of l){
  if(s.k==='L'){const a=s.a,b=s.b;if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;continue;}
  if(s.k!=='A')throw new Error('P14: an opening is lines and arcs');
  const dy=p[1]-s.c[1];if(Math.abs(dy)>=s.r)continue;
  const dx=Math.sqrt(s.r*s.r-dy*dy);
  for(const x of [s.c[0]-dx,s.c[0]+dx]){
   if(x<=p[0])continue;
   const u=arcParam(s,Math.atan2(dy,x-s.c[0]),0);
   /* the half-open rule at an arc's ends, as for a line's (an end on the ray is below it): an end counts when the arc
      rises from it */
   if(u===null)continue;
   if(u<=1e-12||u>=1-1e-12){const end=segPoint(s,u<0.5?0:1),other=segPoint(s,u<0.5?1e-6:1-1e-6);if(!(other[1]>end[1]))continue;}
   inside=!inside;
  }
 }
 return inside;
}
/** P14's walls, in the face's own (x, y). `open` is the opening (convex, counter-clockwise, lines and arcs) and `t` the
 *  floor's offset as the eye sees it (the depth carried along the view onto the face). The floor shows through the
 *  opening shifted by t; the walls the eye sees stand on the opening's trailing side (where its outward normal points
 *  against t), split where the edge turns by 40 degrees or more. Each wall is the strip its edge sweeps along t,
 *  clipped to the opening exactly: its far side is the edge's copy shifted by t where that copy lies in the opening,
 *  and the opening's own edge where it does not (found by casting along t). So every piece is one of the opening's
 *  lines or arcs, a copy of one shifted by t, or a line along t, and nothing is flattened. `normal` is each wall's mean
 *  outward normal of the opening (the wall faces the other way, into the hole). */
export function recessWalls(open:Loop,t:V2):{loop:Loop;normal:V2}[]{
 const loop=loopArea(open)<0?reverseLoop(open):open,T=len2(t);
 if(T<1e-9)return [];
 const phi=Math.atan2(t[1],t[0]);
 /* the outward normal at u: the tangent turned a quarter clockwise (the loop runs counter-clockwise) */
 const normal=(s:Seg,u:number):V2=>unit2((([x,y])=>[y,-x] as V2)(segTangent(s,u)));
 type Piece={s:Seg;vis:boolean;n0:V2;n1:V2};
 const pieces:Piece[]=[];
 for(const s of loop){
  const cuts:number[]=[];
  if(s.k==='A')for(const th of [phi+Math.PI/2,phi-Math.PI/2]){const u=arcParam(s,th,0);if(u!==null&&u>1e-9&&u<1-1e-9)cuts.push(u);}
  cuts.sort((a,b)=>a-b);
  let from=0;
  for(const u of [...cuts,1]){const g=subSeg(s,from,u);if(segLength(g)>1e-9)pieces.push({s:g,vis:dot2(normal(g,0.5),t)<-1e-9,n0:normal(g,0),n1:normal(g,1)});from=u;}
 }
 const n=pieces.length,COS40=Math.cos(40*Math.PI/180),sharp=(k:number)=>dot2(pieces[(k-1+n)%n].n1,pieces[k].n0)<COS40;
 let start=0;for(let k=0;k<n;k++)if(!pieces[k].vis||sharp(k)){start=k;break;}
 const bands:Seg[][]=[];let cur:Seg[]=[];
 for(let i=0;i<n;i++){const k=(start+i)%n,p=pieces[k];if(!p.vis){if(cur.length)bands.push(cur);cur=[];continue;}if(cur.length&&sharp(k)){bands.push(cur);cur=[];}cur.push(p.s);}
 if(cur.length)bands.push(cur);
 /* the farthest point along t that a ray from q still meets the opening's edge (0 when it leaves at once) */
 const exit=(q:V2)=>{let best=0;for(const s of loop)for(const h of lineHits(q,t,s))if(h.lam>1e-9&&h.lam>best)best=h.lam;return best;};
 const far=(q:V2)=>add2(q,mul2(t,Math.min(1,exit(q))));
 /* where a point lies on the opening's edge: the segment and its parameter (an end of a segment counts as the start
    of the next when `start`, as the end of the one before otherwise) */
 const locate=(x:V2,startSide:boolean):[number,number]=>{
  let best:[number,number]=[0,0],bd=Infinity;
  loop.forEach((s,i)=>{
   let u:number;
   if(s.k==='L'){const e=sub2(s.b,s.a);u=Math.min(1,Math.max(0,dot2(sub2(x,s.a),e)/dot2(e,e)));}
   else if(s.k==='A'){const a=arcParam(s,Math.atan2(x[1]-s.c[1],x[0]-s.c[0]),1e-6);if(a===null)return;u=a;}
   else return;
   const d=len2(sub2(segPoint(s,u),x));
   if(d<bd-1e-9||(Math.abs(d-bd)<=1e-9&&(startSide?u<0.5:u>0.5))){bd=d;best=[i,u];}
  });
  if(startSide&&best[1]>1-1e-9)return [(best[0]+1)%loop.length,0];
  if(!startSide&&best[1]<1e-9)return [(best[0]-1+loop.length)%loop.length,1];
  return best;
 };
 /* the opening's edge from a to b, counter-clockwise */
 const along=(a:V2,b:V2):Seg[]=>{
  if(len2(sub2(a,b))<1e-9)return [];
  const [i,ua]=locate(a,true),[j,ub]=locate(b,false),out:Seg[]=[];
  if(i===j&&ua<=ub)return [subSeg(loop[i],ua,ub)];
  out.push(subSeg(loop[i],ua,1));
  for(let k=(i+1)%loop.length;k!==j;k=(k+1)%loop.length)out.push(loop[k]);
  out.push(subSeg(loop[j],0,ub));
  return out;
 };
 const rev=(segs:Seg[])=>segs.slice().reverse().map(segReverse);
 const line=(a:V2,b:V2):Seg[]=>len2(sub2(b,a))>1e-9?[{k:'L',a,b}]:[];
 return bands.map(band=>{
  const farSide:Seg[]=[];
  for(const e of band){
   const moved=shiftSeg(e,t),us=[0,1];
   for(const s of loop)for(const u of crossingsOn(moved,s))if(u>1e-9&&u<1-1e-9)us.push(u);
   us.sort((a,b)=>a-b);
   for(let k=1;k<us.length;k++){
    const u0=us[k-1],u1=us[k];if(u1-u0<1e-9)continue;
    if(insideLoop(loop,segPoint(moved,(u0+u1)/2)))farSide.push(subSeg(moved,u0,u1));
    else farSide.push(...rev(along(far(segPoint(e,u1)),far(segPoint(e,u0)))));
   }
  }
  const qa=segStart(band[0]),qb=segEnd(band[band.length-1]);
  const wall=[...band,...line(qb,far(qb)),...rev(farSide),...line(far(qa),qa)].filter(s=>segLength(s)>1e-9);
  let nm:V2=[0,0];
  for(const s of band){if(s.k==='L'){nm=add2(nm,mul2(normal(s,0.5),9*segLength(s)));continue;}for(let i=0;i<=8;i++)nm=add2(nm,normal(s,i/8));}
  return {loop:wall,normal:unit2(nm)};
 });
}
