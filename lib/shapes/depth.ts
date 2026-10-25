import type {CompileReport,PartPlan} from './compile.ts';
import {loopBox,segPoint,type Capsule,type Solid,type V2,type V3} from './kit/primitives.ts';
import type {ShapeIssue,ShapeSpec} from './types.ts';
/** G9, depth order (docs/strategy/p3-explain-anything-plan.md, D31 and 3.16). Build and test time only, in Node:
 *  validate.ts and scripts call it, and no request path imports it (check-shapes guards that).
 *
 *  Parts paint in written order, each over the ones before (spec.ts), and the compiler never reorders, because the
 *  order is part of the hashed spec. G9 checks that order against the geometry. For each pair of parts whose screen
 *  boxes overlap, every cell of a 0.5-unit raster (layout units) over the overlap casts the house view ray, −(1,1,1),
 *  and takes each part's nearest surface by analytic ray-solid intersection (nearestHit; no marching): a block, a
 *  cylinder on a world axis, an ellipsoid, a prism, a union's nearest member, capsules (a tube's run, a ring, a
 *  figure's limbs), and a body of revolution as frustums between its smooth profile's samples. Where both are hit and
 *  the part painted first is nearer by more than G9.depth, the drawing is wrong there. Cells next to a wrong cell are
 *  sampled again at 0.125; the wrong region is eroded by one fine cell, and a core of at least 1 unit² fails. The other
 *  way round (the later part nearer, as it should be) is measured on the coarse raster, eroded by one cell. A pair
 *  whose later part lies wholly past the earlier one in u, v or w cannot fail, and nor can one whose earlier part's
 *  leaves are each held in a leaf of the later part or have the later part's leaves wholly past them (openLeaves), so
 *  such a pair is sampled only when the order has to be solved; when only some leaves are open, only the cells over
 *  them are sampled first, and the rest when the order has to be solved.
 *
 *  Exempt: marks (glyphs among them), and a ring against its own `on` host. A pair that is each in front of the other
 *  somewhere interlocks: no order draws it, and it is reported as a cycle; so is a longer cycle (each in front of the
 *  next somewhere), naming the items it runs through. The order the cores ask for (a stable topological sort, written
 *  order among equals and inside a cycle) is printed for the author as `wanted`. A part drawn from pieces in a fixed
 *  order (a figure) has that order checked the same way. */

/** The house projection's view ray, into the drawing. */
export const VIEW:V3=[-1/Math.sqrt(3),-1/Math.sqrt(3),-1/Math.sqrt(3)];
/** Raster cell and refined cell (layout units), the failing core (layout units²), and the depth margin along the ray
 *  (world units) inside which two surfaces count as level. Tuned on the planted controls and the P2 six. */
export const G9={cell:0.5,fine:0.125,core:1,depth:0.25};
const D=VIEW[0],C=Math.cos(Math.PI/6);
/** Ray origins sit on the plane u + v + w = K, in front of anything the ±60 grid allows. */
const K=400;
type Box3=[V3,V3];

/** The distance along VIEW from o to the solid's nearest surface, or null when the ray misses it. */
export function nearestHit(part:PartPlan,o:V3):number|null{return part.solid?hit(part.solid,o):null;}
function hit(s:Solid,o:V3):number|null{
 switch(s.k){
  case 'box':{const r=slab(s.lo,s.hi,o);return r?r[0]:null;}
  case 'cyl':return cylHit(s,o);
  case 'ell':return ellHit(s.at,s.radii,o);
  case 'prism':return prismHit(s,o);
  case 'lathe':return latheHit(s,o);
  case 'caps':{const x=(o[0]-o[1])*C,y=(o[0]+o[1])/2-o[2],B=boxesOf(s,s.caps,capSolid);let best:number|null=null;
   for(let m=0,q=0;m<s.caps.length;m++,q+=4){if(x<B[q]||x>B[q+2]||y<B[q+1]||y>B[q+3])continue;const t=capsuleHit(s.caps[m],o);if(t!==null&&(best===null||t<best))best=t;}return best;}
  case 'rod':return rodHit(s,o);
  case 'group':{const x=(o[0]-o[1])*C,y=(o[0]+o[1])/2-o[2],B=boxesOf(s,s.of,same);let best:number|null=null;
   for(let m=0,q=0;m<s.of.length;m++,q+=4){if(x<B[q]||x>B[q+2]||y<B[q+1]||y>B[q+3])continue;const t=hit(s.of[m],o);if(t!==null&&(best===null||t<best))best=t;}return best;}
 }
}
/** A ray whose screen point (x, y) lies outside a member's screen box misses it, so a group's members and a run's
 *  capsules (a kit-2 tube is dozens of rods, a ring 32 capsules) are tried only where their boxes are. The boxes are
 *  the projected corners of each one's world box (G9's tight box, which holds the solid), so they hold everything it
 *  covers on the screen; each is widened by 1e-9 and kept, four numbers a member, once per solid. */
const memberBoxes=new WeakMap<object,Float64Array>();
const same=(m:Solid)=>m,capSolid=(c:Capsule):Solid=>({k:'caps',caps:[c]});
function boxesOf<T>(owner:object,list:readonly T[],solid:(m:T)=>Solid):Float64Array{
 let B=memberBoxes.get(owner);if(B)return B;
 B=new Float64Array(4*list.length);
 list.forEach((m,k)=>{const b=screenBox(solid(m));B![4*k]=b[0]-1e-9;B![4*k+1]=b[1]-1e-9;B![4*k+2]=b[2]+1e-9;B![4*k+3]=b[3]+1e-9;});
 memberBoxes.set(owner,B);return B;
}
function slab(lo:V3,hi:V3,o:V3):[number,number]|null{
 let t0=-Infinity,t1=Infinity;
 for(let i=0;i<3;i++){const a=(lo[i]-o[i])/D,b=(hi[i]-o[i])/D;t0=Math.max(t0,Math.min(a,b));t1=Math.min(t1,Math.max(a,b));}
 return t0<=t1?[t0,t1]:null;
}
/** The smaller root of A t² + 2B t + C = 0, and the larger, or null with no real root. */
function roots(A:number,B:number,Cc:number):[number,number]|null{
 if(Math.abs(A)<1e-12){if(Math.abs(B)<1e-12)return null;const t=-Cc/(2*B);return [t,t];}
 const disc=B*B-A*Cc;if(disc<0)return null;
 const q=Math.sqrt(disc),a=(-B-q)/A,b=(-B+q)/A;return a<b?[a,b]:[b,a];
}
function cylHit(s:Extract<Solid,{k:'cyl'}>,o:V3):number|null{
 const i=s.from[0]!==s.to[0]?0:s.from[1]!==s.to[1]?1:2,j=i===0?1:0,k=i===2?1:2;
 const lo=Math.min(s.from[i],s.to[i]),hi=Math.max(s.from[i],s.to[i]),a=(lo-o[i])/D,b=(hi-o[i])/D;
 const x=o[j]-s.from[j],y=o[k]-s.from[k],r=roots(2*D*D,D*(x+y),x*x+y*y-s.r*s.r);
 if(!r)return null;
 const t0=Math.max(Math.min(a,b),r[0]),t1=Math.min(Math.max(a,b),r[1]);
 return t0<=t1?t0:null;
}
function ellHit(c:V3,radii:V3,o:V3):number|null{
 let A=0,B=0,Cc=-1;for(let i=0;i<3;i++){const x=(o[i]-c[i])/radii[i],d=D/radii[i];A+=d*d;B+=x*d;Cc+=x*x;}
 const r=roots(A,B,Cc);return r?r[0]:null;
}
function sphereHit(c:V3,r:number,o:V3):number|null{
 const x=o[0]-c[0],y=o[1]-c[1],z=o[2]-c[2],q=roots(3*D*D,D*(x+y+z),x*x+y*y+z*z-r*r);return q?q[0]:null;
}
function capsuleHit(c:Capsule,o:V3):number|null{
 const ba:V3=[c.b[0]-c.a[0],c.b[1]-c.a[1],c.b[2]-c.a[2]],L2=ba[0]*ba[0]+ba[1]*ba[1]+ba[2]*ba[2];
 let best=sphereHit(c.a,c.r,o);
 if(L2<1e-12)return best;
 const tb=sphereHit(c.b,c.r,o);if(tb!==null&&(best===null||tb<best))best=tb;
 /* the body: points r from the axis line whose foot lies on the segment */
 const oa:V3=[o[0]-c.a[0],o[1]-c.a[1],o[2]-c.a[2]],bd=D*(ba[0]+ba[1]+ba[2]),bo=ba[0]*oa[0]+ba[1]*oa[1]+ba[2]*oa[2];
 const od=D*(oa[0]+oa[1]+oa[2]),oo=oa[0]*oa[0]+oa[1]*oa[1]+oa[2]*oa[2];
 const r=roots(L2-bd*bd,L2*od-bo*bd,L2*oo-bo*bo-c.r*c.r*L2);
 if(r){const y=bo+r[0]*bd;if(y>=0&&y<=L2&&(best===null||r[0]<best))best=r[0];}
 return best;
}
/** A rod: its side (the capsule's body, where the foot of the hit lies on the segment), its flat ends (the plane square
 *  to the axis through each end, within r of it) and its round ends (spheres). It is convex, so the nearest hit is the
 *  entry. */
function rodHit(s:Extract<Solid,{k:'rod'}>,o:V3):number|null{
 /* written without closures or arrays made per call: G9 casts a ray through each rod of a run, thousands a shape */
 const b0=s.b[0]-s.a[0],b1=s.b[1]-s.a[1],b2=s.b[2]-s.a[2],L2=b0*b0+b1*b1+b2*b2;
 let best:number|null=null,t:number|null;
 if(s.round[0]){t=sphereHit(s.a,s.r,o);if(t!==null&&(best===null||t<best))best=t;}
 if(s.round[1]){t=sphereHit(s.b,s.r,o);if(t!==null&&(best===null||t<best))best=t;}
 if(L2<1e-12)return best;
 const o0=o[0]-s.a[0],o1=o[1]-s.a[1],o2=o[2]-s.a[2],bd=D*(b0+b1+b2),bo=b0*o0+b1*o1+b2*o2;
 const od=D*(o0+o1+o2),oo=o0*o0+o1*o1+o2*o2;
 const r=roots(L2-bd*bd,L2*od-bo*bd,L2*oo-bo*bo-s.r*s.r*L2);
 if(r){const y=bo+r[0]*bd;if(y>=0&&y<=L2&&(best===null||r[0]<best))best=r[0];}
 /* a flat end: where the ray meets the end's plane, within r of the end */
 if(Math.abs(bd)>1e-12)for(let end=0;end<2;end++){
  if(s.round[end])continue;
  const tt=((end?L2:0)-bo)/bd,q0=o0+tt*D-(end?b0:0),q1=o1+tt*D-(end?b1:0),q2=o2+tt*D-(end?b2:0);
  if(q0*q0+q1*q1+q2*q2<=s.r*s.r&&(best===null||tt<best))best=tt;
 }
 return best;
}
/** A prism's profile as a polygon in its plane, with its extent: lines as they are, arcs and Béziers in as few chords as
 *  keep within 0.02 of the curve (a cubic's chords sag at most max|B''| / 8n², and |B''| is at most 6 times its
 *  control polygon's largest second difference). */
export type Poly={x:Float64Array;y:Float64Array;box:[number,number,number,number];
 /** the edges (i - 1 to i) that reach each of BANDS equal bands of y, so a test reads only the edges near its y */
 bands:Int32Array[];y0:number;dy:number};
export const BANDS=16;
/** The band that holds y. */
const band0=(y:number,y0:number,dy:number)=>Math.max(0,Math.min(BANDS-1,Math.floor((y-y0)/dy)));
const polys=new WeakMap<object,Poly>();
/** A prism's profile as the polygon G9 meets (within 0.02 of its curves), for the seating gate (lib/shapes/seat.ts). */
export function prismPolygon(s:Extract<Solid,{k:'prism'}>):Readonly<Poly>{return polyOf(s);}
function polyOf(s:Extract<Solid,{k:'prism'}>):Poly{
 let p=polys.get(s.loop);if(p)return p;
 const pts:V2[]=[];
 for(const g of s.loop){
  const n=g.k==='L'?1:g.k==='C'?Math.max(2,Math.ceil(Math.sqrt(0.75*Math.max(...[0,1].map(k=>Math.hypot(...[0,1].map(d=>g.p[k][d]-2*g.p[k+1][d]+g.p[k+2][d]))))/0.02))):
   Math.max(2,Math.ceil(Math.abs(g.a1-g.a0)/(2*Math.acos(Math.max(-1,1-0.02/g.r)))));
  for(let i=0;i<n;i++)pts.push(segPoint(g,i/n));
 }
 const x=Float64Array.from(pts,q=>q[0]),y=Float64Array.from(pts,q=>q[1]),box=loopBox(s.loop),y0=box[1],dy=(box[3]-box[1])/BANDS||1,m=pts.length;
 const lists:number[][]=Array.from({length:BANDS},()=>[]);
 /* both ends clamped: an edge along the box's far side (y = box[3]) belongs to the last band, not to none */
 for(let i=0;i<m;i++){const j=(i+m-1)%m,a=Math.min(y[i],y[j]),b=Math.max(y[i],y[j]);for(let k=band0(a,y0,dy);k<=band0(b,y0,dy);k++)lists[k].push(i);}
 p={x,y,box,bands:lists.map(l=>Int32Array.from(l)),y0,dy};
 polys.set(s.loop,p);return p;
}
const band=(P:Poly,y:number)=>band0(y,P.y0,P.dy);
function prismHit(s:Extract<Solid,{k:'prism'}>,o:V3):number|null{
 const rx=o[0]-s.o[0],ry=o[1]-s.o[1],rz=o[2]-s.o[2],{e1,e2,n}=s;
 const z0=rx*n[0]+ry*n[1]+rz*n[2],dz=D*(n[0]+n[1]+n[2]),ta0=-z0/dz,tb0=(s.depth-z0)/dz,ta=Math.min(ta0,tb0),tb=Math.max(ta0,tb0);
 const x0=rx*e1[0]+ry*e1[1]+rz*e1[2],y0=rx*e2[0]+ry*e2[1]+rz*e2[2],dx=D*(e1[0]+e1[1]+e1[2]),dy=D*(e2[0]+e2[1]+e2[2]);
 const ax=x0+ta*dx,ay=y0+ta*dy,bx=x0+tb*dx,by=y0+tb*dy,P=polyOf(s),X=P.x,Y=P.y,m=X.length,b=P.box;
 if(Math.max(ax,bx)<b[0]||Math.min(ax,bx)>b[2]||Math.max(ay,by)<b[1]||Math.min(ay,by)>b[3])return null;
 /* the cap the ray meets first, if the segment starts inside the profile (even-odd, over the edges that reach ay) */
 let inside=false;
 if(ay>=b[1]&&ay<=b[3])for(const i of P.bands[band(P,ay)]){const j=(i+m-1)%m;if((Y[i]>ay)!==(Y[j]>ay)&&ax<(X[j]-X[i])*(ay-Y[i])/(Y[j]-Y[i])+X[i])inside=!inside;}
 if(inside)return ta;
 /* else a wall: the first crossing of the segment with the profile's edges */
 let best=Infinity;const ex=bx-ax,ey=by-ay;
 for(let k=band(P,Math.min(ay,by)),last=band(P,Math.max(ay,by));k<=last;k++)for(const i of P.bands[k]){
  const j=(i+m-1)%m,fx=X[i]-X[j],fy=Y[i]-Y[j],den=ex*fy-ey*fx;
  if(Math.abs(den)<1e-12)continue;
  const wx=X[j]-ax,wy=Y[j]-ay,u=(wx*fy-wy*fx)/den,v=(wx*ey-wy*ex)/den;
  if(u>=0&&u<=1&&v>=0&&v<=1&&u<best)best=u;
 }
 return best<=1?ta+best*(tb-ta):null;
}

/** A lathe's rings as arrays, and its widest radius, made once per solid. */
const lathes=new WeakMap<object,{h:Float64Array;r:Float64Array;rmax:number}>();
function latheHit(s:Extract<Solid,{k:'lathe'}>,o:V3):number|null{
 let L=lathes.get(s.rings);
 if(!L){L={h:Float64Array.from(s.rings,q=>q[1]),r:Float64Array.from(s.rings,q=>q[0]),rmax:Math.max(...s.rings.map(q=>q[0]))};lathes.set(s.rings,L);}
 const x0=o[0]-s.at[0],y0=o[1]-s.at[1],z0=o[2]-s.at[2],H=L.h,R=L.r;
 /* the ray's level track runs along (1, 1): (x0 - y0)/√2 off the axis, and s(t) along it, so it is within rmax of the
    axis only while s² ≤ rmax² - p², which bounds the heights where it can meet the body */
 const p2=(x0-y0)*(x0-y0)/2,room=L.rmax*L.rmax-p2;
 if(room<0)return null;
 const s0=(x0+y0)/Math.SQRT2,ds=D*Math.SQRT2,q=Math.sqrt(room),ta=Math.min((-q-s0)/ds,(q-s0)/ds),tb=Math.max((-q-s0)/ds,(q-s0)/ds);
 const zhi=z0+ta*D,zlo=z0+tb*D;
 /* top down from the highest frustum the window reaches (found by halving): the ray falls as it goes, so the first it
    meets is nearest */
 let i=H.length-1;
 if(i>0&&H[i-1]>zhi){let a=1,b=i;while(a<b){const c=(a+b)>>1;if(H[c-1]>zhi)b=c;else a=c+1;}i=a-1;}
 for(;i>0&&H[i]>=zlo;i--){
  const ra=R[i-1],ha=H[i-1],rb=R[i],hb=H[i],m=Math.max(ra,rb);
  /* the ray's distance from the axis at height z is √(p² + s²), s = s0 + √2 (z - z0) along its track, so over the
     frustum's heights it is at least that at the s nearest 0; past the frustum's widest radius, it cannot meet it */
  const sa=s0+Math.SQRT2*(ha-z0),sb=s0+Math.SQRT2*(hb-z0),s2=sa>0?sa*sa:sb<0?sb*sb:0;
  if(p2+s2>m*m*(1+1e-9)+1e-12)continue;
  const lo=(hb-z0)/D,hi=(ha-z0)/D,k=(rb-ra)/(hb-ha),c0=ra+k*(z0-ha),c1=k*D,x=x0+lo*D,y=y0+lo*D,r=c0+c1*lo;
  if(x*x+y*y-r*r<=0)return lo;
  /* a frustum is convex, so the ray meets it in one interval: its entry is the first root inside the slab */
  const qq=roots(2*D*D-c1*c1,D*(x0+y0)-c0*c1,x0*x0+y0*y0-c0*c0);
  if(qq)for(const t of qq)if(t>=lo&&t<=hi&&c0+c1*t>=0)return t;
 }
 return null;
}

/** The world box a solid fills, and its box on the screen (the house projection, before layout). solidBox pads a rod by
 *  its radius every way (the seating gate reads that box); G9's own box is a rod's exact one, whose flat end reaches
 *  r·√(1 − d_i²) past its centre along axis i (d the rod's direction), so a run standing flat on a face is not counted
 *  as reaching into it, and the pair can take the shortcut below. Both hold the solid. */
export function solidBox(s:Solid):Box3{return worldBox(s,false);}
function worldBox(s:Solid,tight=true):Box3{
 const lo:V3=[Infinity,Infinity,Infinity],hi:V3=[-Infinity,-Infinity,-Infinity];
 const take=(p:readonly number[],r:readonly number[]=[0,0,0])=>{for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]-r[i]);hi[i]=Math.max(hi[i],p[i]+r[i]);}};
 const walk=(x:Solid)=>{
  switch(x.k){
   case 'box':take(x.lo);take(x.hi);break;
   case 'cyl':{const r=[0,1,2].map(i=>x.from[i]===x.to[i]?x.r:0);take(x.from,r);take(x.to,r);break;}
   case 'ell':take(x.at,x.radii);break;
   case 'prism':{const b=loopBox(x.loop);for(const a of [b[0],b[2]])for(const c of [b[1],b[3]])for(const z of [0,x.depth])take([0,1,2].map(i=>x.o[i]+x.e1[i]*a+x.e2[i]*c+x.n[i]*z));break;}
   case 'lathe':{const r=Math.max(...x.rings.map(q=>q[0]));for(const [,h] of [x.rings[0],x.rings[x.rings.length-1]])take([x.at[0],x.at[1],x.at[2]+h],[r,r,0]);break;}
   case 'caps':for(const c of x.caps){take(c.a,[c.r,c.r,c.r]);take(c.b,[c.r,c.r,c.r]);}break;
   case 'rod':{
    const R:V3=[x.r,x.r,x.r];
    if(!tight||(x.round[0]&&x.round[1])){take(x.a,R);take(x.b,R);break;}
    const d0=x.b[0]-x.a[0],d1=x.b[1]-x.a[1],d2=x.b[2]-x.a[2],L=Math.hypot(d0,d1,d2);
    if(L<1e-12){take(x.a,R);take(x.b,R);break;}
    const flat=[d0/L,d1/L,d2/L].map(d=>x.r*Math.sqrt(Math.max(0,1-d*d)));
    take(x.a,x.round[0]?R:flat);take(x.b,x.round[1]?R:flat);break;
   }
   case 'group':x.of.forEach(walk);break;
  }
 };
 walk(s);return [lo,hi];
}
function screenBox(s:Solid):[number,number,number,number]{
 const [lo,hi]=worldBox(s),b:[number,number,number,number]=[Infinity,Infinity,-Infinity,-Infinity];
 for(const u of [lo[0],hi[0]])for(const v of [lo[1],hi[1]])for(const w of [lo[2],hi[2]]){const x=(u-v)*C,y=(u+v)/2-w;b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);}
 return b;
}
/** The same solid moved by `by` (world units): a motion's extreme pose (G10 (i)). */
export function moveSolid(s:Solid,by:V3):Solid{
 const m=(p:V3):V3=>[p[0]+by[0],p[1]+by[1],p[2]+by[2]];
 switch(s.k){
  case 'box':return {k:'box',lo:m(s.lo),hi:m(s.hi)};
  case 'cyl':return {...s,from:m(s.from),to:m(s.to)};
  case 'ell':return {...s,at:m(s.at)};
  case 'prism':return {...s,o:m(s.o)};
  case 'lathe':return {...s,at:m(s.at)};
  case 'caps':return {k:'caps',caps:s.caps.map(c=>({a:m(c.a),b:m(c.b),r:c.r}))};
  case 'rod':return {...s,a:m(s.a),b:m(s.b)};
  case 'group':return {k:'group',of:s.of.map(x=>moveSolid(x,by))};
 }
}
/** A solid's leaves (a group's members and a run's capsules, all the way down), each with its world box (G9's tight
 *  one) and its screen box, made once per solid. */
type Leaf={s:Solid;w:Box3;b:[number,number,number,number]};
const leafCache=new WeakMap<object,Leaf[]>();
function leavesOf(s:Solid):Leaf[]{
 const L=leafCache.get(s);if(L)return L;
 const out:Leaf[]=[],walk=(x:Solid)=>{if(x.k==='group')x.of.forEach(walk);else if(x.k==='caps'&&x.caps.length>1)x.caps.forEach(c=>walk(capSolid(c)));else out.push({s:x,w:worldBox(x),b:screenBox(x)});};
 walk(s);leafCache.set(s,out);return out;
}
const screenMeet=(p:readonly number[],q:readonly number[])=>!(p[0]>q[2]||q[0]>p[2]||p[1]>q[3]||q[1]>p[3]);
/** b lies wholly past a in u, v or w: then wherever a ray meets both it meets b first (it falls in all three). */
const past=(a:Box3,b:Box3)=>b[0][0]>=a[1][0]||b[0][1]>=a[1][1]||b[0][2]>=a[1][2];
/** A lathe's profile as a function of height (from its axis foot), for the containment test: rings at one height are
 *  merged to their widest (`wide`, for the solid held) or their narrowest (for the one holding), so the straight run
 *  between two heights never reads it larger, or smaller, than it is. Null when the heights go down anywhere. */
function profileOf(rings:readonly (readonly [number,number])[],wide:boolean):{h:number[];r:number[]}|null{
 const h:number[]=[],r:number[]=[];
 for(const [x,y] of rings){
  if(h.length&&y<h[h.length-1])return null;
  if(h.length&&y===h[h.length-1])r[r.length-1]=wide?Math.max(r[r.length-1],x):Math.min(r[r.length-1],x);else{h.push(y);r.push(x);}
 }
 return h.length>1?{h,r}:null;
}
const radiusAt=(P:{h:number[];r:number[]},y:number)=>{
 let k=1;while(k<P.h.length-1&&P.h[k]<y)k++;
 const h0=P.h[k-1],h1=P.h[k];return P.r[k-1]+(P.r[k]-P.r[k-1])*(y-h0)/(h1-h0);
};
/** a is held in b (every point of a is in b), tested conservatively: then wherever a ray meets a it has met b first,
 *  as it starts outside both. b a block, an ellipsoid, or a lathe: a lathe on a parallel axis by its profile at every
 *  height either profile turns at (both run straight between those), a single capsule by its segment's widest offset
 *  from the axis plus its radius, anything else by its world box's corners. */
function holds(a:Leaf,b:Leaf):boolean{
 const e=1e-9,[lo,hi]=a.w,B=b.s;
 if(B.k==='box')return [0,1,2].every(i=>lo[i]>=B.lo[i]-e&&hi[i]<=B.hi[i]+e);
 if(B.k==='ell'){
  for(const u of [lo[0],hi[0]])for(const v of [lo[1],hi[1]])for(const w of [lo[2],hi[2]])
   if(((u-B.at[0])/B.radii[0])**2+((v-B.at[1])/B.radii[1])**2+((w-B.at[2])/B.radii[2])**2>1+e)return false;
  return true;
 }
 if(B.k!=='lathe')return false;
 const Pb=profileOf(B.rings,false);if(!Pb)return false;
 const b0=Pb.h[0],b1=Pb.h[Pb.h.length-1],off=(p:readonly number[])=>Math.hypot(p[0]-B.at[0],p[1]-B.at[1]);
 const least=(y0:number,y1:number)=>Math.min(radiusAt(Pb,y0),radiusAt(Pb,y1),...Pb.r.filter((_,k)=>Pb.h[k]>y0&&Pb.h[k]<y1));
 const A=a.s;
 if(A.k==='lathe'){
  const Pa=profileOf(A.rings,true);if(!Pa)return false;
  const d=off(A.at),dz=A.at[2]-B.at[2],a0=Pa.h[0]+dz,a1=Pa.h[Pa.h.length-1]+dz;
  if(a0<b0-e||a1>b1+e)return false;
  for(const y of [...Pa.h.map(x=>x+dz),...Pb.h.filter(x=>x>a0&&x<a1)])if(radiusAt(Pa,y-dz)+d>radiusAt(Pb,Math.min(b1,Math.max(b0,y)))+e)return false;
  return true;
 }
 if(A.k==='caps'&&A.caps.length===1){
  const c=A.caps[0],y0=Math.min(c.a[2],c.b[2])-c.r-B.at[2],y1=Math.max(c.a[2],c.b[2])+c.r-B.at[2];
  return y0>=b0-e&&y1<=b1+e&&Math.max(off(c.a),off(c.b))+c.r<=least(Math.max(b0,y0),Math.min(b1,y1))+e;
 }
 const y0=lo[2]-B.at[2],y1=hi[2]-B.at[2];
 return y0>=b0-e&&y1<=b1+e&&Math.max(off([lo[0],lo[1]]),off([lo[0],hi[1]]),off([hi[0],lo[1]]),off([hi[0],hi[1]]))<=least(Math.max(b0,y0),Math.min(b1,y1))+e;
}
/** Where the earlier item i can be in front of the later item j: the screen boxes of i's open leaves, those that reach
 *  j on the screen, are held in no leaf of j, and are reached on the screen by some leaf of j not wholly past them.
 *  Wherever a ray meets both items through another leaf of i first, it met j first too (that leaf is held in a leaf of
 *  j, which the ray entered before it, or every leaf of j the ray meets lies wholly past it), so only the cells over
 *  the open leaves can fail. Null when none is open, or j's world box lies wholly past i's: the pair cannot fail. */
function openLeaves(I:Solid,J:Solid,wi:Box3,wj:Box3,bj:readonly number[]):number[]|null{
 if(past(wi,wj))return null;
 const B=leavesOf(J),out:number[]=[];
 for(const a of leavesOf(I)){
  if(!screenMeet(a.b,bj)||B.some(b=>holds(a,b)))continue;
  if(B.some(b=>screenMeet(a.b,b.b)&&!past(a.w,b.w)))out.push(a.b[0],a.b[1],a.b[2],a.b[3]);
 }
 return out.length?out:null;
}
/** The ray origin over screen point (x, y). */
function origin(x:number,y:number):V3{const a=x/C,b=(y+K)/1.5;return [(b+a)/2,(b-a)/2,K-b];}

/** One item in paint order: a part, or a piece of a figure. */
export type DepthItem={name:string;solid:Solid};
type Grid={ix:number;iy:number;nx:number;ny:number;t:Float64Array};
export type OrderResult={issues:ShapeIssue[];wanted:string[];cycles:string[][];pairs:number;samples:number};
/** G9 over items in paint order, at the layout scale `scale` (layout units per projected world unit). `exempt`
 *  names pairs (earlier, later) that are never compared. A later item whose world box lies wholly on the near side of
 *  the earlier one's (past it in u, v or w) is in front wherever both are hit, since the ray falls in all three as it
 *  goes; so is one that passes that test leaf by leaf, or holds the earlier item's leaves (openLeaves). Such a pair is
 *  sampled only when some other pair fails and the order has to be solved, and a pair with some leaves open is sampled
 *  over them, the rest of it then (`shortcut: false` samples every pair, every cell). */
export function checkOrder(items:DepthItem[],scale:number,o:{exempt?:(a:number,b:number)=>boolean;shortcut?:boolean}={}):OrderResult{
 const h=G9.cell/scale,sub=Math.round(G9.cell/G9.fine),fh=h/sub,coreCells=G9.core/(G9.fine*G9.fine),coarseCore=G9.core/(G9.cell*G9.cell);
 const boxes=items.map(x=>screenBox(x.solid)),world=items.map(x=>worldBox(x.solid)),grids=new Map<number,Grid>();
 let samples=0,pairs=0;
 const at=(s:Solid,x:number,y:number)=>{samples++;return hit(s,origin(x,y))??Infinity;};
 /* each item's hits on the shared raster, computed when a pair first reads them (NaN: not yet) */
 const gridOf=(i:number):Grid=>{
  let g=grids.get(i);if(g)return g;
  const b=boxes[i],ix=Math.floor(b[0]/h),iy=Math.floor(b[1]/h),nx=Math.floor(b[2]/h)-ix+1,ny=Math.floor(b[3]/h)-iy+1;
  g={ix,iy,nx,ny,t:new Float64Array(nx*ny).fill(NaN)};grids.set(i,g);return g;
 };
 const read=(i:number,g:Grid,x:number,y:number)=>{const k=(y-g.iy)*g.nx+x-g.ix;let t=g.t[k];if(t!==t){t=at(items[i].solid,(x+0.5)*h,(y+0.5)*h);g.t[k]=t;}return t;};
 /* 1: the earlier item is nearer (wrong); 2: the later one is (right); 0: one is missed, or level */
 const cls=(ti:number,tj:number)=>ti===Infinity||tj===Infinity?0:ti<tj-G9.depth?1:tj<ti-G9.depth?2:0;
 const before:[number,number][]=[],wrong:{i:number;j:number;area:number}[]=[],later:[number,number][]=[];
 /* how many of each cell's 3 x 3 neighbourhood (itself included) hold class k: 9 is a cell inside the region */
 const around=(c:Uint8Array,nx:number,ny:number,k:number)=>{
  const n=new Uint8Array(nx*ny);
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)if(c[y*nx+x]===k)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<nx&&Y<ny)n[Y*nx+X]++;}
  return n;
 };
 /* the later item's core (the order the written one agrees with), counted only when some pair fails and the order has
    to be solved */
 const rights:{i:number;j:number;c:Uint8Array;nx:number;ny:number;part:boolean}[]=[];
 /* `open`: only the cells whose centres lie in these screen boxes can be wrong (openLeaves), so only they are cast;
    `into`: the same pair cast again over every cell, for its core alone, in its place among the others */
 const within=(B:number[],x:number,y:number)=>{for(let q=0;q<B.length;q+=4)if(x>=B[q]&&x<=B[q+2]&&y>=B[q+1]&&y<=B[q+3])return true;return false;};
 const measure=(i:number,j:number,open?:number[],into?:number)=>{
  const A=gridOf(i),B=gridOf(j),x0=Math.max(A.ix,B.ix),y0=Math.max(A.iy,B.iy),nx=Math.min(A.ix+A.nx,B.ix+B.nx)-x0,ny=Math.min(A.iy+A.ny,B.iy+B.ny)-y0;
  if(nx<=0||ny<=0)return;
  const c=new Uint8Array(nx*ny),small=A.nx*A.ny<=B.nx*B.ny;let any=false;
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
   if(open&&!within(open,(x0+x+0.5)*h,(y0+y+0.5)*h))continue;
   /* the item with the smaller box is cast first: a miss decides the cell, so the other is not cast */
   let k=0;
   if(small){const ti=read(i,A,x0+x,y0+y);if(ti!==Infinity)k=cls(ti,read(j,B,x0+x,y0+y));}
   else{const tj=read(j,B,x0+x,y0+y);if(tj!==Infinity)k=cls(read(i,A,x0+x,y0+y),tj);}
   c[y*nx+x]=k;if(k===1)any=true;
  }
  const entry={i,j,c,nx,ny,part:!!open};
  if(into!==undefined){rights[into]=entry;return;}
  rights.push(entry);
  if(!any)return;
  /* the wrong region at 0.125: cells inside it stay wrong, cells on its edge are sampled again */
  const n=around(c,nx,ny,1),fx=nx*sub,fy=ny*sub,f=new Uint8Array(fx*fy);
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
   const m=n[y*nx+x];if(!m)continue;
   for(let sy=0;sy<sub;sy++)for(let sx=0;sx<sub;sx++){
    let k=m===9?1:0;
    if(m<9){const X=(x0+x)*h+(sx+0.5)*fh,Y=(y0+y)*h+(sy+0.5)*fh,first=at(items[small?i:j].solid,X,Y);if(first!==Infinity){const other=at(items[small?j:i].solid,X,Y);k=cls(small?first:other,small?other:first);}}
    f[(y*sub+sy)*fx+x*sub+sx]=k===1?1:0;
   }
  }
  const core=around(f,fx,fy,1).reduce((a,v)=>a+(v===9?1:0),0);
  if(core>=coreCells){wrong.push({i,j,area:core*G9.fine*G9.fine});before.push([j,i]);}
 };
 for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
  const a=boxes[i],b=boxes[j];
  if(o.exempt?.(i,j)||a[0]>b[2]||b[0]>a[2]||a[1]>b[3]||b[1]>a[3])continue;
  pairs++;
  const open=o.shortcut===false?undefined:openLeaves(items[i].solid,items[j].solid,world[i],world[j],b);
  if(open===null)later.push([i,j]);else measure(i,j,open);
 }
 if(wrong.length){
  rights.forEach((r,k)=>{if(r.part)measure(r.i,r.j,undefined,k);});
  for(const [i,j] of later)measure(i,j);
  for(const r of rights)if(around(r.c,r.nx,r.ny,2).reduce((a,v)=>a+(v===9?1:0),0)>=coarseCore)before.push([r.i,r.j]);
 }
 const {order,sccs}=solve(items.length,before);
 /* a pair on a cycle interlocks when the later item is in front somewhere too; else the cycle runs through others */
 const issues:ShapeIssue[]=wrong.map(({i,j,area})=>{
  const a=items[i].name,b=items[j].name,g=sccs.find(g=>g.includes(i)&&g.includes(j)),wrongly=`${a} is in front of ${b} over ${area.toFixed(2)} units² but is painted before it`;
  return {gate:'G9' as const,part:a,message:!g?wrongly:before.some(([x,y])=>x===i&&y===j)?
   `${a} and ${b} interlock: each is in front of the other somewhere (a cycle), so no paint order draws both right`:
   `${wrongly}, on a cycle through ${g.filter(k=>k!==i&&k!==j).map(k=>items[k].name).join(', ')}, so no paint order draws them all right`};
 });
 return {issues,wanted:order.map(k=>items[k].name),cycles:sccs.map(s=>s.map(k=>items[k].name)),pairs,samples};
}
/** The order the cores ask for: strongly connected groups (Tarjan) in a stable topological order, each group and each
 *  tie in written order; the groups of more than one item are the cycles. */
function solve(n:number,edges:[number,number][]):{order:number[];sccs:number[][]}{
 const out=Array.from({length:n},()=>[] as number[]);for(const [a,b] of edges)out[a].push(b);
 const idx=new Array<number>(n).fill(-1),low=new Array<number>(n).fill(0),on=new Array<boolean>(n).fill(false),st:number[]=[],comp=new Array<number>(n).fill(-1),groups:number[][]=[];
 let next=0;
 const visit=(v:number)=>{
  idx[v]=low[v]=next++;st.push(v);on[v]=true;
  for(const w of out[v]){if(idx[w]<0){visit(w);low[v]=Math.min(low[v],low[w]);}else if(on[w])low[v]=Math.min(low[v],idx[w]);}
  if(low[v]===idx[v]){const g:number[]=[];let w:number;do{w=st.pop()!;on[w]=false;comp[w]=groups.length;g.push(w);}while(w!==v);groups.push(g.sort((x,y)=>x-y));}
 };
 for(let v=0;v<n;v++)if(idx[v]<0)visit(v);
 const indeg=new Array<number>(groups.length).fill(0),gout=groups.map(()=>new Set<number>());
 for(const [a,b] of edges)if(comp[a]!==comp[b]&&!gout[comp[a]].has(comp[b])){gout[comp[a]].add(comp[b]);indeg[comp[b]]++;}
 const order:number[]=[],done=new Array<boolean>(groups.length).fill(false);
 for(let k=0;k<groups.length;k++){
  let pick=-1;for(let g=0;g<groups.length;g++)if(!done[g]&&indeg[g]===0&&(pick<0||groups[g][0]<groups[pick][0]))pick=g;
  done[pick]=true;order.push(...groups[pick]);for(const g of gout[pick])indeg[g]--;
 }
 return {order,sccs:groups.filter(g=>g.length>1).sort((a,b)=>a[0]-b[0])};
}

/** G9 for a compiled spec: its parts (marks exempt, and a ring against its own `on` host), then each figure's pieces in
 *  its pose's order table, with its prop after them (a prop is the figure's one mark, but it is drawn over the figure,
 *  so it must be in front wherever it overlaps a piece). A collar (P12) is where its host is painted, since the host draws it. A tube drawn in chunks
 *  (P13's `behind`) is its chunks, each where it is painted: a back chunk just before the part it goes behind, the rest
 *  at the tube's own place. `moved` poses the motion group at its extreme (G10 (i)): those parts are moved by `by`, and
 *  only the pairs of a moved item and a still one other than the motion part's host are compared. */
export function depthOrder(s:ShapeSpec,r:CompileReport,o:boolean|{shortcut?:boolean;moved?:{parts:ReadonlySet<number>;by:V3;host?:number}}=true):OrderResult{
 const {shortcut=true,moved}=typeof o==='boolean'?{shortcut:o}:o;
 const parts=s.parts as {p:string;on?:string;id?:string}[],ids=new Map<string,number>();
 parts.forEach((p,i)=>{if(p.id!==undefined)ids.set(p.id,i);});
 const solidOf=(p:PartPlan,x:Solid)=>moved?.parts.has(p.index)?moveSolid(x,moved.by):x;
 const items:(DepthItem&{plan:PartPlan})[]=[],plans=r.plans.filter((p:PartPlan)=>p.role!=='mark'&&p.solid);
 const collar=(p:PartPlan)=>p.kind==='ring'&&(parts[p.index] as {band?:string}).band==='collar';
 for(const p of plans){
  /* P12: a collar is drawn by its host, in the host's place (below) */
  if(collar(p))continue;
  for(const t of plans)if(t!==p)for(const c of t.chunks??[])if(c.before===p.index)items.push({name:`${t.name}.back`,solid:solidOf(t,c.solid),plan:t});
  /* a part drawn in chunks is its chunks; those painted in its own place are here */
  if(p.chunks)for(const c of p.chunks){if(c.before===p.index)items.push({name:p.name,solid:solidOf(p,c.solid),plan:p});}
  else items.push({name:p.name,solid:solidOf(p,p.solid!),plan:p});
  for(const t of plans)if(collar(t)&&parts[t.index].on!==undefined&&ids.get(parts[t.index].on!)===p.index)items.push({name:t.name,solid:solidOf(t,t.solid!),plan:t});
 }
 const exempt=(a:number,b:number)=>{
  const pa=items[a].plan,pb=items[b].plan,ring=(x:PartPlan,y:PartPlan)=>x.kind==='ring'&&parts[x.index].on!==undefined&&ids.get(parts[x.index].on!)===y.index;
  /* at the extreme: moved against still, except the host a press goes into */
  if(moved&&(moved.parts.has(pa.index)===moved.parts.has(pb.index)||pa.index===moved.host||pb.index===moved.host))return true;
  return pa===pb||ring(pa,pb)||ring(pb,pa);
 };
 const all=checkOrder(items,r.scale,{exempt,shortcut});
 /* a figure's pieces in their table's order, then its prop (P10 paints it last, at its frame) as one item, then the
    pieces the prop draws again over itself (a gown's head and near arm), which is where they then show; and the prop's
    own items in their order, among themselves (a later item may cover what an earlier one does against a piece: a
    gown's lap goes under the torso, and its body covers both) */
 if(!moved)for(const p of r.plans)if(p.pieces){
  const over=new Set(p.prop?.over??[]),prop=p.prop?[{name:`prop`,solid:p.prop.solid}]:[];
  const order=[...p.pieces.filter(x=>!over.has(x.name)),...prop,...p.pieces.filter(x=>over.has(x.name))];
  for(const list of [order,...(p.prop&&p.prop.items.length>1?[p.prop.items.map(x=>({name:`prop.${x.name}`,solid:x.solid}))]:[])]){
   const own=checkOrder(list.map(x=>({name:`${p.name}.${x.name}`,solid:x.solid})),r.scale,{shortcut});
   all.issues.push(...own.issues);all.cycles.push(...own.cycles);all.pairs+=own.pairs;all.samples+=own.samples;
  }
 }
 return all;
}
