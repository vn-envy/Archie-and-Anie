import type {CompileReport,PartPlan} from './compile.ts';
import {BANDS,depthOrder,moveSolid,prismPolygon,solidBox,type Poly} from './depth.ts';
import {segPoint,type Solid,type V3} from './kit/primitives.ts';
import {movingParts,type KitShapeSpec} from './spec.ts';
import type {CsId,ShapeIssue,ShapeSpec} from './types.ts';
/** G10, seated (docs/strategy/p3-explain-anything-plan.md, D31 and 3.16): items (a)-(d) and (f)-(i). Build and test time
 *  only, in Node: validate.ts calls it on every kit-2 spec, check-shapes reports it on the six P2 shapes, and no request
 *  path imports it (check-shapes guards that). (e), crowding, and G12 read the compiled SVG, so they are in
 *  scripts/lib/screen-gates.ts.
 *
 *  Every threshold is in layout units (G10 below), as G9's are, and is turned into world units by the layout scale
 *  (a gap of g world units along an axis is g × scale on the screen). The geometry is each part's solid (PartPlan.solid,
 *  the one G9 reads) with a signed distance: exact for a block, an axis cylinder, a sphere, a prism (its profile within
 *  0.02, as G9 meets it), a body of revolution, a capsule and a rod; an ellipsoid's is the usual first-order one, exact
 *  on its surface. Surfaces are sampled every G10.step world units (rims every half step); a measure between two parts
 *  reads only the samples of each that lie within the tolerance of the other's world box.
 *
 *  - (a) A part with `on` sits on its host: it comes within the seat tolerance of the host (no float), no edge of it
 *    (a rim: a block's edges, a cylinder's or a rod's flat ends, a prism's cap outlines, a lathe's end circles) goes
 *    deeper than the sink tolerance into the host (a rim may land on a round host at sqrt(R² − a²), as a pipe's end
 *    does, with its middle inside), and no point of its contact rim stands off the host by more than the seat tolerance
 *    (each point is followed toward the host, unless the part itself fills the way, so an overhang is not a float). A
 *    part with no rim (a ball, capsules, a figure) is measured by how deep it goes. A ring is a line on its host: its
 *    whole circle lies within the tolerance of the host's surface. A tube's ends are (d)'s. A glyph is drawn on its
 *    face by construction.
 *  - (b) Every non-mark part reaches the lowest solid through contacts (two parts within the seat tolerance). A sitting
 *    figure is supported only through its seat (its thighs and pelvis), so one with no solid under it fails. Each
 *    detail touches a solid itself (D32).
 *  - (c) No two solids interpenetrate by more than the pierce tolerance, unless one is the other's host. Tubes are (f)'s;
 *    a ring is a line, unless it is a collar (P12), which is a body.
 *  - (d) Both ends of a tube sit on a solid: the end's rim (the circle square to the tube at its end) lies within the
 *    seat tolerance of that solid's surface all round (the integrator's call 5 of 21 Oct: flush, a rim on a round host
 *    at sqrt(R² − a²), never sunk). A loose end, a sunk end and a tilted one fail. P13 draws an end seated on a round
 *    host flat (face.ts's onOrIn), its disc inside the host, so G9, which stays strict, meets the seam and not a round
 *    cap painted over the host.
 *  - (f) Pass-through: a tube's run stays the clear tolerance away from every solid it is not mounted on (its `on` host
 *    and the parts that ride on it, along the whole run; the solid an end sits on, within 2 (r + clear) of that end
 *    along the run, so a run that goes on through its seat or turns back into it fails).
 *  - (g) Folds and pinches, on the screen: no screen turn over 140 degrees within 4 radii where the turn in the world is
 *    under 110; and the band never comes within half its gauge of its own run elsewhere (a close U-bend). And every
 *    bend of a kit-2 tube keeps P13's fillet of 2 gauges (D32: at least 2): P13 shrinks one only where a leg is too
 *    short for it, which is the tight bend that folds and pinches, so a shrunk fillet is refused, with its bend named.
 *  - (h) Self-overlap: no screen turning radius under the band's half-width.
 *  - (i) The motion's extreme (drop_in, lift, press and travel): the motion group is posed at its most displaced point
 *    seen at opacity 0.5 or more (lift +amount along w, press −amount, drop_in +h/2, travel 0.8 of its vector), and
 *    there (c) holds between the moved group and every solid but the motion part's host, (b) holds for the parts left
 *    behind, and G9's order holds between the moved group and the rest. The moved group's own (a) and (b) are exempt.
 *
 *  Intended floats are listed in assets/shapes/floats.json, keyed by cs_ id and part, each with the pose it holds in
 *  (rest or extreme) and a reason: the part is exempt from (a), (b) and (d) in that pose only, and counts as supported. */

export type Float={part:string;pose:'rest'|'extreme';reason:string};
export type Floats=Record<CsId,Float[]>;
/** Where the intended floats live (build and test time only; build-shapes, shape-draft and check-shapes read it). */
export const FLOATS_FILE='assets/shapes/floats.json';
/** The floats file's schema: an object keyed by cs_ id, each a non-empty list of {part, pose, reason} with nothing
 *  else, the pose 'rest' or 'extreme', the reason written out (12 characters or more), and no part and pose twice.
 *  [] means it reads; each issue names the entry. */
export function floatsIssues(v:unknown):string[]{
 const out:string[]=[];
 if(!v||typeof v!=='object'||Array.isArray(v))return ['the floats file is an object keyed by cs_ id'];
 for(const [id,list] of Object.entries(v)){
  if(!/^cs_[0-9a-f]{12}$/.test(id))out.push(`${id}: not a cs_ id`);
  if(!Array.isArray(list)||!list.length){out.push(`${id}: a non-empty list of floats`);continue;}
  const seen=new Set<string>();
  list.forEach((f:unknown,k)=>{
   const at=`${id}[${k}]`,x=f as Record<string,unknown>;
   if(!f||typeof f!=='object'||Array.isArray(f)){out.push(`${at}: {part, pose, reason}`);return;}
   const extra=Object.keys(x).filter(key=>!['part','pose','reason'].includes(key));
   if(extra.length)out.push(`${at}: unknown field ${extra.join(', ')}`);
   if(typeof x.part!=='string'||!x.part)out.push(`${at}: part names a part (its id, or #index)`);
   if(x.pose!=='rest'&&x.pose!=='extreme')out.push(`${at}: pose is rest or extreme`);
   if(typeof x.reason!=='string'||x.reason.trim().length<12)out.push(`${at}: a reason, written out`);
   const key=`${String(x.part)}|${String(x.pose)}`;if(seen.has(key))out.push(`${at}: ${String(x.part)} at ${String(x.pose)} twice`);seen.add(key);
  });
 }
 return out;
}
/** Tolerances (layout units), the fold rule's angles (degrees) and window (radii), and the sample step (world units).
 *  Tuned on the planted controls and the P2 six; the integrator records them with the D6 calibration. */
export const G10={seat:0.5,sink:0.5,pierce:0.5,clear:0.5,foldScreen:140,foldWorld:110,foldRadii:4,pinch:0.5,step:1} as const;
/** The verbs that move a part, and how far their extreme pose is (world units along w; the amounts' defaults are
 *  compile.ts's). */
const EXTREME:Record<string,(a?:number,travel?:number)=>number>={lift:a=>a??4,press:a=>-(a??3),drop_in:a=>(a??12)/2,travel:(a,k=TRAVEL_EXTREME)=>-k*(a??12)};
/** How far along its vector a travel is posed at its extreme (D31: 0.8, the last point seen at opacity 0.5 or more,
 *  kept until day 8 by the integrator's call 1 of 23 Oct, morning); check-shapes reports 0.99 beside it. */
export const TRAVEL_EXTREME=0.8;

type Box3=[V3,V3];
const C30=Math.cos(Math.PI/6);

/* ---------- signed distances (world units; negative inside) ---------- */
const box2=(x:number,y:number)=>x>0||y>0?Math.hypot(Math.max(x,0),Math.max(y,0)):Math.max(x,y);
const segD2=(px:number,py:number,ax:number,ay:number,bx:number,by:number)=>{const ex=bx-ax,ey=by-ay,L=ex*ex+ey*ey,t=L?Math.max(0,Math.min(1,((px-ax)*ex+(py-ay)*ey)/L)):0,dx=px-ax-ex*t,dy=py-ay-ey*t;return dx*dx+dy*dy;};
function segD3(px:number,py:number,pz:number,a:V3,b:V3){
 const e0=b[0]-a[0],e1=b[1]-a[1],e2=b[2]-a[2],L=e0*e0+e1*e1+e2*e2,w0=px-a[0],w1=py-a[1],w2=pz-a[2];
 const t=L?Math.max(0,Math.min(1,(w0*e0+w1*e1+w2*e2)/L)):0;return Math.hypot(w0-e0*t,w1-e1*t,w2-e2*t);
}
const lathes=new WeakMap<object,{h:Float64Array;r:Float64Array}>();
function latheSd(s:Extract<Solid,{k:'lathe'}>,px:number,py:number,pz:number){
 let L=lathes.get(s.rings);if(!L){L={h:Float64Array.from(s.rings,q=>q[1]),r:Float64Array.from(s.rings,q=>q[0])};lathes.set(s.rings,L);}
 const H=L.h,R=L.r,n=H.length,rho=Math.hypot(px-s.at[0],py-s.at[1]),z=pz-s.at[2];
 let best=Infinity;
 if(R[0]>0)best=Math.min(best,segD2(rho,z,0,H[0],R[0],H[0]));
 if(R[n-1]>0)best=Math.min(best,segD2(rho,z,R[n-1],H[n-1],0,H[n-1]));
 let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(H[m]<=z)lo=m;else hi=m;}
 /* the profile's segments nearest in height first, outward until none can be nearer */
 for(let k=Math.min(lo,n-2);k>=0;k--){best=Math.min(best,segD2(rho,z,R[k],H[k],R[k+1],H[k+1]));if(z>H[k+1]&&(z-H[k+1])**2>best)break;}
 for(let k=lo+1;k<n-1;k++){if(H[k]>z&&(H[k]-z)**2>best)break;best=Math.min(best,segD2(rho,z,R[k],H[k],R[k+1],H[k+1]));}
 const inside=z>=H[0]&&z<=H[n-1]&&rho<=R[lo]+(lo<n-1?(R[lo+1]-R[lo])*(z-H[lo])/((H[lo+1]-H[lo])||1):0);
 return (inside?-1:1)*Math.sqrt(best);
}
/** The signed distance to a prism's profile polygon (negative inside). Its edges are listed by bands of y (depth.ts),
 *  so the inside test reads one band, and the nearest edge is sought band by band outward from the point's own until
 *  no band left can hold a nearer one. */
function polySd(P:Readonly<Poly>,x:number,y:number){
 const X=P.x,Y=P.y,m=X.length;
 if(m<=24){let d=Infinity,inside=false;for(let i=0,j=m-1;i<m;j=i++){d=Math.min(d,segD2(x,y,X[j],Y[j],X[i],Y[i]));if((Y[i]>y)!==(Y[j]>y)&&x<(X[i]-X[j])*(y-Y[j])/(Y[i]-Y[j])+X[j])inside=!inside;}return (inside?-1:1)*Math.sqrt(d);}
 const k0=Math.max(0,Math.min(BANDS-1,Math.floor((y-P.y0)/P.dy)));
 let inside=false;
 if(y>=P.box[1]&&y<=P.box[3])for(const i of P.bands[k0]){const j=(i+m-1)%m;if((Y[i]>y)!==(Y[j]>y)&&x<(X[i]-X[j])*(y-Y[j])/(Y[i]-Y[j])+X[j])inside=!inside;}
 let d=Infinity;
 for(let step=0;step<BANDS;step++){
  let any=false;
  for(let side=step?-1:1;side<=1;side+=2){
   const k=k0+side*step;if(k<0||k>=BANDS)continue;any=true;
   /* the band's nearest y to the point: edges in it are at least that far */
   const lo=P.y0+k*P.dy,hi=lo+P.dy,gap=y<lo?lo-y:y>hi?y-hi:0;
   if(k!==k0&&gap*gap>d)continue;
   for(const i of P.bands[k]){const j=(i+m-1)%m;d=Math.min(d,segD2(x,y,X[j],Y[j],X[i],Y[i]));}
  }
  if(!any)break;
  const next=step+1,reach=Math.min(Math.abs(y-(P.y0+(k0-next+1)*P.dy)),Math.abs(P.y0+(k0+next)*P.dy-y));
  if(reach*reach>d&&step>0)break;
 }
 return (inside?-1:1)*Math.sqrt(d);
}
function rodSd(s:{a:V3;b:V3;r:number},px:number,py:number,pz:number){
 const b0=s.b[0]-s.a[0],b1=s.b[1]-s.a[1],b2=s.b[2]-s.a[2],p0=px-s.a[0],p1=py-s.a[1],p2=pz-s.a[2];
 const baba=b0*b0+b1*b1+b2*b2,paba=p0*b0+p1*b1+p2*b2;
 if(baba<1e-12)return Math.hypot(p0,p1,p2)-s.r;
 const x=Math.hypot(p0*baba-b0*paba,p1*baba-b1*paba,p2*baba-b2*paba)-s.r*baba,y=Math.abs(paba-baba*0.5)-baba*0.5;
 const x2=x*x,y2=y*y*baba,d=Math.max(x,y)<0?-Math.min(x2,y2):(x>0?x2:0)+(y>0?y2:0);
 return Math.sign(d)*Math.sqrt(Math.abs(d))/baba;
}
/** The signed distance from p to the solid's surface (world units, negative inside). */
export const solidSd=(s:Solid,p:V3):number=>sd(s,p[0],p[1],p[2]);
function sd(s:Solid,x:number,y:number,z:number):number{
 switch(s.k){
  case 'box':{let out=0,inside=-Infinity;for(let i=0;i<3;i++){const q=Math.abs((i===0?x:i===1?y:z)-(s.lo[i]+s.hi[i])/2)-(s.hi[i]-s.lo[i])/2;if(q>0)out+=q*q;if(q>inside)inside=q;}return out>0?Math.sqrt(out):inside;}
  case 'cyl':{
   const k=s.from[0]!==s.to[0]?0:s.from[1]!==s.to[1]?1:2,i=k===0?1:0,j=k===2?1:2,pi=i===0?x:y,pj=j===1?y:z,pk=k===0?x:k===1?y:z;
   return box2(Math.hypot(pi-s.from[i],pj-s.from[j])-s.r,Math.abs(pk-(s.from[k]+s.to[k])/2)-Math.abs(s.to[k]-s.from[k])/2);
  }
  case 'ell':{
   const u=x-s.at[0],v=y-s.at[1],w=z-s.at[2],[a,b,c]=s.radii;
   if(a===b&&b===c)return Math.hypot(u,v,w)-a;
   const k0=Math.hypot(u/a,v/b,w/c),k1=Math.hypot(u/(a*a),v/(b*b),w/(c*c));
   return k1===0?-Math.min(a,b,c):k0*(k0-1)/k1;
  }
  case 'prism':{
   const r0=x-s.o[0],r1=y-s.o[1],r2=z-s.o[2],{e1,e2,n}=s,h=r0*n[0]+r1*n[1]+r2*n[2];
   return box2(polySd(prismPolygon(s),r0*e1[0]+r1*e1[1]+r2*e1[2],r0*e2[0]+r1*e2[1]+r2*e2[2]),Math.abs(h-s.depth/2)-s.depth/2);
  }
  case 'lathe':return latheSd(s,x,y,z);
  case 'caps':{
   /* a run of capsules (a ring, a figure's limb): each capsule's distance is exact, so one whose box the point lies
      outside of, already farther than the best so far, cannot be nearer, and is skipped */
   const B=boxesOf(s,s.caps,capBox);let best=Infinity;
   for(let m=0,q=0;m<s.caps.length;m++,q+=6){const g=boxGap(B,q,x,y,z);if(g>0&&g>=best)continue;const c=s.caps[m];best=Math.min(best,segD3(x,y,z,c.a,c.b)-c.r);}
   return best;
  }
  case 'rod':{let d=rodSd(s,x,y,z);if(s.round[0])d=Math.min(d,Math.hypot(x-s.a[0],y-s.a[1],z-s.a[2])-s.r);if(s.round[1])d=Math.min(d,Math.hypot(x-s.b[0],y-s.b[1],z-s.b[2])-s.r);return d;}
  case 'group':{
   /* the nearest member; a member whose distance is exact (a rod, capsules, a block, a cylinder: a kit-2 tube is
      dozens of rods), with the point outside its box and that box already farther than the best so far, is skipped:
      outside a box, its distance bounds the member's. The others are always read, so the least is the same number. */
   const B=boxesOf(s,s.of,memberBox);let best=Infinity;
   for(let m=0,q=0;m<s.of.length;m++,q+=6){const M=s.of[m];if(EXACT.has(M.k)){const g=boxGap(B,q,x,y,z);if(g>0&&g>=best)continue;}best=Math.min(best,sd(M,x,y,z));}
   return best;
  }
 }
}
/** Whether the solid's signed distance (sd) is the true distance everywhere outside it: every kind but an ellipsoid
 *  that is not a ball, whose distance is an estimate. */
const exactSd=(s:Solid):boolean=>s.k==='group'?s.of.every(exactSd):s.k!=='ell'||(s.radii[0]===s.radii[1]&&s.radii[1]===s.radii[2]);
/** Solids whose signed distance is the true distance outside them, so for a point outside one's box, the distance to
 *  that box is a lower bound. */
const EXACT=new Set<Solid['k']>(['rod','caps','box','cyl']);
/** Each member's world box (six numbers: lo then hi), kept once per solid. */
const memberBoxes=new WeakMap<object,Float64Array>();
const memberBox=(m:Solid):Box3=>solidBox(m),capBox=(c:{a:V3;b:V3;r:number}):Box3=>solidBox({k:'caps',caps:[c]});
function boxesOf<T>(owner:object,list:readonly T[],box:(m:T)=>Box3):Float64Array{
 let B=memberBoxes.get(owner);if(B)return B;
 B=new Float64Array(6*list.length);
 list.forEach((m,k)=>{const [lo,hi]=box(m);B!.set(lo,6*k);B!.set(hi,6*k+3);});
 memberBoxes.set(owner,B);return B;
}
/** The distance from (x, y, z) to the box at B[q..q+5] (0 inside it). */
function boxGap(B:Float64Array,q:number,x:number,y:number,z:number){
 const dx=x<B[q]?B[q]-x:x>B[q+3]?x-B[q+3]:0,dy=y<B[q+1]?B[q+1]-y:y>B[q+4]?y-B[q+4]:0,dz=z<B[q+2]?B[q+2]-z:z>B[q+5]?z-B[q+5]:0;
 return Math.sqrt(dx*dx+dy*dy+dz*dz);
}
const gradOf=(s:Solid,p:V3):V3=>{
 const e=1e-3,g:V3=[0,0,0];
 for(let i=0;i<3;i++){const a=[...p] as V3,b=[...p] as V3;a[i]+=e;b[i]-=e;g[i]=(solidSd(s,a)-solidSd(s,b))/(2*e);}
 const m=Math.hypot(...g)||1;return [g[0]/m,g[1]/m,g[2]/m];
};

/* ---------- surface samples and rims (world units, flat xyz) ---------- */
const basis=(d:V3):[V3,V3]=>{
 const m=Math.hypot(...d)||1,a:V3=[d[0]/m,d[1]/m,d[2]/m],t:V3=Math.abs(a[0])<0.9?[1,0,0]:[0,1,0];
 const u0:V3=[a[1]*t[2]-a[2]*t[1],a[2]*t[0]-a[0]*t[2],a[0]*t[1]-a[1]*t[0]],um=Math.hypot(...u0),u:V3=[u0[0]/um,u0[1]/um,u0[2]/um];
 return [u,[a[1]*u[2]-a[2]*u[1],a[2]*u[0]-a[0]*u[2],a[0]*u[1]-a[1]*u[0]]];
};
type Pts=number[];
/* the unit circle's n points, cos then sin, made once per n */
const UNIT=new Map<number,Float64Array>();
const unit=(n:number)=>{let u=UNIT.get(n);if(!u){u=new Float64Array(2*n);for(let k=0;k<n;k++){const a=2*Math.PI*k/n;u[2*k]=Math.cos(a);u[2*k+1]=Math.sin(a);}UNIT.set(n,u);}return u;};
const circle=(out:Pts,c:V3,e1:V3,e2:V3,r:number,h:number)=>{const n=r<=1e-9?1:Math.max(6,Math.ceil(2*Math.PI*r/h)),u=unit(n);for(let k=0;k<n;k++){const x=r*u[2*k],y=r*u[2*k+1];out.push(c[0]+e1[0]*x+e2[0]*y,c[1]+e1[1]*x+e2[1]*y,c[2]+e1[2]*x+e2[2]*y);}};
const disc=(out:Pts,c:V3,e1:V3,e2:V3,r:number,h:number)=>{const n=Math.max(1,Math.ceil(r/h));out.push(c[0],c[1],c[2]);for(let q=1;q<=n;q++)circle(out,c,e1,e2,r*q/n,h);};
const line=(out:Pts,a:V3,b:V3,h:number)=>{const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/h));for(let k=0;k<=n;k++){const t=k/n;out.push(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t);}};
const AX:V3[]=[[1,0,0],[0,1,0],[0,0,1]];
/** Points on the solid's surface, about h apart. */
function surface(s:Solid,h:number,out:Pts=[]):Pts{
 switch(s.k){
  case 'box':
   for(let k=0;k<3;k++){const [i,j]=[0,1,2].filter(x=>x!==k),ni=Math.max(1,Math.ceil((s.hi[i]-s.lo[i])/h)),nj=Math.max(1,Math.ceil((s.hi[j]-s.lo[j])/h));
    const q:V3=[0,0,0];
    for(const side of [s.lo[k],s.hi[k]])for(let a=0;a<=ni;a++)for(let b=0;b<=nj;b++){q[k]=side;q[i]=s.lo[i]+(s.hi[i]-s.lo[i])*a/ni;q[j]=s.lo[j]+(s.hi[j]-s.lo[j])*b/nj;out.push(q[0],q[1],q[2]);}}
   return out;
  case 'cyl':{
   const k=[0,1,2].find(i=>s.from[i]!==s.to[i])??2,[i,j]=[0,1,2].filter(x=>x!==k),n=Math.max(1,Math.ceil(Math.abs(s.to[k]-s.from[k])/h));
   for(let a=0;a<=n;a++){const c=[...s.from] as V3;c[k]=s.from[k]+(s.to[k]-s.from[k])*a/n;circle(out,c,AX[i],AX[j],s.r,h);}
   disc(out,s.from,AX[i],AX[j],s.r,h);disc(out,s.to,AX[i],AX[j],s.r,h);return out;
  }
  case 'ell':{
   /* each ring's cosines and sines from unit(m), the very numbers Math.cos(2πb/m) and Math.sin(2πb/m) give */
   const R=Math.max(...s.radii),nf=Math.max(2,Math.ceil(Math.PI*R/h));
   for(let a=0;a<=nf;a++){const f=-Math.PI/2+Math.PI*a/nf,cf=Math.cos(f),m=Math.max(1,Math.ceil(2*Math.PI*R*cf/h)),u=unit(m),z=s.at[2]+s.radii[2]*Math.sin(f);
    for(let b=0;b<m;b++)out.push(s.at[0]+s.radii[0]*cf*u[2*b],s.at[1]+s.radii[1]*cf*u[2*b+1],z);}
   return out;
  }
  case 'prism':{
   const P=prismPolygon(s),X=P.x,Y=P.y,m=X.length,nz=Math.max(1,Math.ceil(s.depth/h)),{o,e1,e2,n:nn}=s;
   const at=(x:number,y:number,z:number)=>out.push(o[0]+e1[0]*x+e2[0]*y+nn[0]*z,o[1]+e1[1]*x+e2[1]*y+nn[1]*z,o[2]+e1[2]*x+e2[2]*y+nn[2]*z);
   for(let i=0;i<m;i++){const j=(i+1)%m,n=Math.max(1,Math.ceil(Math.hypot(X[j]-X[i],Y[j]-Y[i])/h));for(let a=0;a<n;a++){const x=X[i]+(X[j]-X[i])*a/n,y=Y[i]+(Y[j]-Y[i])*a/n;for(let b=0;b<=nz;b++)at(x,y,s.depth*b/nz);}}
   /* the caps: a grid of points h apart inside the profile, row by row from the profile's crossings (even-odd) */
   const [x0,y0,x1,y1]=P.box,xs:number[]=[];
   for(let y=y0+h/2;y<y1;y+=h){
    xs.length=0;
    for(let i=0,j=m-1;i<m;j=i++)if((Y[i]>y)!==(Y[j]>y))xs.push(X[j]+(y-Y[j])*(X[i]-X[j])/(Y[i]-Y[j]));
    xs.sort((a,b)=>a-b);
    for(let k=0;k+1<xs.length;k+=2)for(let x=x0+h/2+Math.max(0,Math.ceil((xs[k]-x0-h/2)/h))*h;x<xs[k+1]&&x<x1;x+=h)if(x>xs[k]){at(x,y,0);at(x,y,s.depth);}
   }
   return out;
  }
  case 'lathe':{
   const rings=s.rings;let lh=0,lr=0;
   rings.forEach(([r,z],k)=>{if(k===0||k===rings.length-1||Math.hypot(r-lr,z-lh)>=h/2){circle(out,[s.at[0],s.at[1],s.at[2]+z],AX[0],AX[1],r,h);lr=r;lh=z;}});
   const [r0,z0]=rings[0],[rn,zn]=rings[rings.length-1];
   if(r0>0)disc(out,[s.at[0],s.at[1],s.at[2]+z0],AX[0],AX[1],r0,h);
   if(rn>0)disc(out,[s.at[0],s.at[1],s.at[2]+zn],AX[0],AX[1],rn,h);
   return out;
  }
  case 'caps':for(const c of s.caps)tubeSurface(out,c.a,c.b,c.r,[true,true],h);return out;
  case 'rod':tubeSurface(out,s.a,s.b,s.r,s.round,h);return out;
  case 'group':for(const m of s.of)surface(m,h,out);return out;
 }
}
function tubeSurface(out:Pts,a:V3,b:V3,r:number,round:[boolean,boolean],h:number){
 const d:V3=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d),[e1,e2]=basis(L>1e-9?d:[0,0,1]),n=Math.max(1,Math.ceil(L/h));
 for(let k=0;k<=n;k++)circle(out,[a[0]+d[0]*k/n,a[1]+d[1]*k/n,a[2]+d[2]*k/n],e1,e2,r,h);
 const ax:V3=L>1e-9?[d[0]/L,d[1]/L,d[2]/L]:[0,0,1];
 for(const [end,c,sgn] of [[0,a,-1],[1,b,1]] as const){
  if(!round[end]){disc(out,c,e1,e2,r,h);continue;}
  const nl=Math.max(1,Math.ceil(Math.PI/2*r/h));
  for(let q=1;q<=nl;q++){const f=Math.PI/2*q/nl;circle(out,[c[0]+ax[0]*sgn*r*Math.sin(f),c[1]+ax[1]*sgn*r*Math.sin(f),c[2]+ax[2]*sgn*r*Math.sin(f)],e1,e2,r*Math.cos(f),h);}
 }
}
/** The solid's edges, each a curve of points about h apart: a block's 12 edges, a cylinder's and a rod's flat ends, a
 *  prism's cap outlines (one curve per profile edge, at each cap), a lathe's end circles. Rounded bodies have none. */
function rims(s:Solid,h:number,out:Pts[]=[]):Pts[]{
 switch(s.k){
  case 'box':
   for(let k=0;k<3;k++){const [i,j]=[0,1,2].filter(x=>x!==k);for(const a of [s.lo[i],s.hi[i]])for(const b of [s.lo[j],s.hi[j]]){const p:V3=[0,0,0],q:V3=[0,0,0];p[i]=q[i]=a;p[j]=q[j]=b;p[k]=s.lo[k];q[k]=s.hi[k];const c:Pts=[];line(c,p,q,h);out.push(c);}}
   return out;
  case 'cyl':{const k=[0,1,2].find(i=>s.from[i]!==s.to[i])??2,[i,j]=[0,1,2].filter(x=>x!==k);for(const c of [s.from,s.to]){const o:Pts=[];circle(o,c,AX[i],AX[j],s.r,h);out.push(o);}return out;}
  case 'prism':
   for(const g of s.loop)for(const z of [0,s.depth]){
    const n=g.k==='L'?Math.max(1,Math.ceil(Math.hypot(g.b[0]-g.a[0],g.b[1]-g.a[1])/h)):Math.max(4,Math.ceil(24*0.5/h)),o:Pts=[];
    for(let a=0;a<=n;a++){const [x,y]=segPoint(g,a/n);o.push(...[0,1,2].map(i=>s.o[i]+s.e1[i]*x+s.e2[i]*y+s.n[i]*z));}
    out.push(o);
   }
   return out;
  case 'lathe':{const [r0,z0]=s.rings[0],[rn,zn]=s.rings[s.rings.length-1];for(const [r,z] of [[r0,z0],[rn,zn]])if(r>0){const o:Pts=[];circle(o,[s.at[0],s.at[1],s.at[2]+z],AX[0],AX[1],r,h);out.push(o);}return out;}
  case 'rod':{const d:V3=[s.b[0]-s.a[0],s.b[1]-s.a[1],s.b[2]-s.a[2]],[e1,e2]=basis(d);[s.a,s.b].forEach((c,k)=>{if(!s.round[k]){const o:Pts=[];circle(o,c,e1,e2,s.r,h);out.push(o);}});return out;}
  case 'group':for(const m of s.of)rims(m,h,out);
   /* only what lies on the group's own surface is an edge of it */
   return out.map(c=>{const o:Pts=[];for(let k=0;k<c.length;k+=3)if(!deeper(s,c[k],c[k+1],c[k+2],h/4))o.push(c[k],c[k+1],c[k+2]);return o;}).filter(c=>c.length);
  default:return out;
 }
}

/** Whether the point lies more than `depth` inside the solid (its signed distance below -depth, as solidSd reads it).
 *  A point inside a solid is inside its world box, so a group's members whose boxes do not hold the point are not read,
 *  and the first member deep enough answers. */
function deeper(s:Solid,x:number,y:number,z:number,depth:number):boolean{
 if(s.k!=='group')return sd(s,x,y,z)<-depth;
 const B=boxesOf(s,s.of,memberBox);
 for(let m=0,q=0;m<s.of.length;m++,q+=6)if(x>=B[q]&&x<=B[q+3]&&y>=B[q+1]&&y<=B[q+4]&&z>=B[q+2]&&z<=B[q+5]&&deeper(s.of[m],x,y,z,depth))return true;
 return false;
}

/* ---------- bodies and the measures between them ---------- */
/** A body's surface samples, in chunks: one per leaf of its solid (a group's members and a run's capsules, all the way
 *  down, in surface()'s order), each with its leaf's world box. A chunk's samples are made the first time a measure
 *  reads them, and a measure that reads only the samples within some box skips a chunk whose box does not meet it. So
 *  each measure reads the same samples, in the same order, as it would over the whole surface, and gives the same
 *  number: only samples it would never read are not made (a dendritic cell's three spikes are 30,000 samples, and no
 *  measure near its nucleus reads one). Each sample is checked to lie in its chunk's box as it is made (fail closed). */
type Chunk={box:Box3;pts:()=>Pts};
type Body={i:number;name:string;solid:Solid;box:Box3;chunks:Chunk[]};
/** How far a chunk's box is padded past its leaf's world box (world units), for rounding in the samples. */
const PAD=1e-6;
/** Surface samples h apart, made once per leaf: `chunks(solid)` lists a solid's chunks, and `made()` counts the
 *  samples made so far. */
function sampler(h:number){
 const leaves=new Map<object,Chunk>(),lists=new Map<Solid,Chunk[]>();let made=0;
 const chunk=(key:object,box:Box3,make:(out:Pts)=>void,kind:string):Chunk=>{
  let c=leaves.get(key);if(c)return c;
  const b=grow(box,PAD);let pts:Pts|null=null;
  c={box:b,pts:()=>{
   if(pts)return pts;
   const out:Pts=[];make(out);
   for(let k=0;k<out.length;k+=3)if(!inBox(b,out[k],out[k+1],out[k+2]))throw new Error(`G10: a surface sample of a ${kind} lies outside its world box`);
   made+=out.length/3;return pts=out;
  }};
  leaves.set(key,c);return c;
 };
 const walk=(s:Solid,out:Chunk[])=>{
  if(s.k==='group')for(const m of s.of)walk(m,out);
  else if(s.k==='caps')for(const c of s.caps)out.push(chunk(c,capBox(c),o=>tubeSurface(o,c.a,c.b,c.r,[true,true],h),'capsule'));
  else out.push(chunk(s,solidBox(s),o=>surface(s,h,o),s.k));
 };
 return {chunks:(s:Solid):Chunk[]=>{let l=lists.get(s);if(!l){l=[];walk(s,l);lists.set(s,l);}return l;},made:()=>made};
}
/** The chunks of a body moved by `shift` along w (a motion's extreme): the same samples, each moved, made when read. */
const shifted=(chunks:Chunk[],shift:number):Chunk[]=>chunks.map(c=>{let pts:Pts|null=null;
 return {box:[[c.box[0][0],c.box[0][1],c.box[0][2]+shift],[c.box[1][0],c.box[1][1],c.box[1][2]+shift]],pts:()=>pts??=c.pts().map((v,k)=>k%3===2?v+shift:v)};});
const grow=(b:Box3,m:number):Box3=>[[b[0][0]-m,b[0][1]-m,b[0][2]-m],[b[1][0]+m,b[1][1]+m,b[1][2]+m]];
const meetsBox=(a:Box3,b:Box3)=>[0,1,2].every(k=>a[0][k]<=b[1][k]&&b[0][k]<=a[1][k]);
const inBox=(b:Box3,x:number,y:number,z:number)=>x>=b[0][0]&&x<=b[1][0]&&y>=b[0][1]&&y<=b[1][1]&&z>=b[0][2]&&z<=b[1][2];
/** The least signed distance to `to` over the samples of `from` that lie within m of `to`'s box (Infinity if none):
 *  below 0, how deep `from` goes into `to`; above, how far it stays off. */
function least(from:Body,to:Body,m:number,all=false):number{
 const b=grow(to.box,m),S=to.solid;let best=Infinity;
 for(const c of from.chunks){
  if(!all&&!meetsBox(c.box,b))continue;
  const P=c.pts();for(let k=0;k<P.length;k+=3)if(all||inBox(b,P[k],P[k+1],P[k+2])){const d=sd(S,P[k],P[k+1],P[k+2]);if(d<best)best=d;}
 }
 return best;
}
/** The separation of two bodies: below 0 they interpenetrate by that much, above they stay that far apart (Infinity
 *  when neither comes within m of the other's box). */
const sep=(a:Body,b:Body,m:number)=>meetsBox(grow(a.box,m),b.box)?Math.min(least(a,b,m),least(b,a,m)):Infinity;
/** Whether some sample of `from` within m of `to`'s box lies within `limit` of `to` (limit ≤ m): least(from, to, m) ≤
 *  limit, stopping at the first such sample. */
function reaches(from:Body,to:Body,m:number,limit:number):boolean{
 const b=grow(to.box,m),S=to.solid;
 for(const c of from.chunks){
  if(!meetsBox(c.box,b))continue;
  const P=c.pts();for(let k=0;k<P.length;k+=3)if(inBox(b,P[k],P[k+1],P[k+2])&&sd(S,P[k],P[k+1],P[k+2])<=limit)return true;
 }
 return false;
}

/** The pairs of parts in contact in the world, as "i,j" (part indices, i < j): every two parts with solids within the
 *  seat tolerance of each other, and each mark with its host. G10 (e) reads it: an outline that a part touches in the
 *  world is not crowded by that part's features on the screen (D31: "an outline it is not in contact with"). */
export function contactPairs(r:CompileReport):ReadonlySet<string>{
 const hit=contacts.get(r);if(hit)return hit;
 const seatT=G10.seat/r.scale,out=new Set<string>(),key=(i:number,j:number)=>i<j?`${i},${j}`:`${j},${i}`;
 /* samples are made only for the leaves whose boxes come within the tolerance of another part's */
 const S=sampler(G10.step),parts:Body[]=r.plans.filter(p=>p.solid).map(p=>({i:p.index,name:p.name,solid:p.solid!,box:solidBox(p.solid!),chunks:S.chunks(p.solid!)}));
 for(const p of r.plans)if(p.host)out.add(key(p.index,p.host.index));
 for(let a=0;a<parts.length;a++)for(let b=a+1;b<parts.length;b++){
  if(out.has(key(parts[a].i,parts[b].i))||!meetsBox(grow(parts[a].box,seatT),parts[b].box))continue;
  /* sep(a, b, seatT) <= seatT, read as "some sample either way comes within seatT", stopping at the first */
  const A=parts[a],B=parts[b];
  if(reaches(A,B,seatT,seatT)||reaches(B,A,seatT,seatT))out.add(key(parts[a].i,parts[b].i));
 }
 contacts.set(r,out);return out;
}
const contacts=new WeakMap<CompileReport,ReadonlySet<string>>();

/** `floats`: the floats that exempt something, each one whose removal alone brings an issue back (a float on a part
 *  that is seated anyway, or on the lowest solid, exempts nothing, and check-shapes calls it stale). `samples`: the
 *  surface samples made (a leaf no measure reaches makes none). */
export type SeatReport={issues:ShapeIssue[];floats:Float[];bodies:number;pairs:number;samples:number};
/** G10 (a)-(d) and (f)-(i) over a compiled spec, with the intended floats of this shape (floats.json's entries for its
 *  id). */
export function seated(spec:ShapeSpec,r:CompileReport,floats:readonly Float[]=[]):ShapeIssue[]{return seatCore(spec,r,floats).issues;}
/** `travel`: the fraction of a travel's vector its extreme is posed at (TRAVEL_EXTREME unless a reading asks another). */
export function seatReport(spec:ShapeSpec,r:CompileReport,floats:readonly Float[]=[],o:{travel?:number}={}):SeatReport{
 const out=seatCore(spec,r,floats,o.travel),key=(x:ShapeIssue[])=>x.map(i=>`${i.part}|${i.message}`).join('\n'),now=key(out.issues);
 return {...out,floats:out.floats.filter(f=>key(seatCore(spec,r,floats.filter(x=>x!==f),o.travel).issues)!==now)};
}
function seatCore(spec:ShapeSpec,r:CompileReport,floats:readonly Float[],travel=TRAVEL_EXTREME):SeatReport{
 const s=spec as unknown as KitShapeSpec,sc=r.scale,tol=(x:number)=>x/sc,h=G10.step;
 const seatT=tol(G10.seat),sinkT=tol(G10.sink),pierceT=tol(G10.pierce),clearT=tol(G10.clear),near=4*seatT;
 const issues:ShapeIssue[]=[],used:Float[]=[];let pairs=0;
 const issue=(part:string|undefined,message:string)=>issues.push({gate:'G10',...(part?{part}:{}),message});
 const ids=new Map<string,number>();s.parts.forEach((p,i)=>{if(p.id!==undefined)ids.set(p.id,i);});
 const field=(i:number,k:string)=>(s.parts[i] as Record<string,unknown>)[k];
 const plans=r.plans,hostOf=(i:number)=>{const on=s.parts[i].on;return on===undefined?undefined:ids.get(on);};
 const floating=(i:number,pose:'rest'|'extreme')=>{const f=floats.find(x=>x.part===plans[i].name&&x.pose===pose);if(f&&!used.includes(f))used.push(f);return !!f;};
 const isBody=(p:PartPlan)=>p.role!=='mark'&&!!p.solid&&p.kind!=='glyph';
 /* each solid's surface samples, made once in this run when a measure first reads them: a group's are its members'
    in order (as surface() makes them), so a figure, its prop and its pieces share theirs */
 const sampled=sampler(h);
 const bodies=new Map<number,Body>();
 const bodyOf=(i:number,solid=plans[i].solid!):Body=>{
  const hit=solid===plans[i].solid?bodies.get(i):undefined;if(hit)return hit;
  const b={i,name:plans[i].name,solid,box:solidBox(solid),chunks:sampled.chunks(solid)};if(solid===plans[i].solid)bodies.set(i,b);return b;
 };
 /* a figure's prop and its pieces, which are not parts */
 const extra=new Map<string,Body>();
 const bodyAt=(key:string,solid:Solid):Body=>{let b=extra.get(key);if(!b){b={i:-1,name:key,solid,box:solidBox(solid),chunks:sampled.chunks(solid)};extra.set(key,b);}return b;};
 /* (a) for one body on its host: it comes within the seat tolerance (no float), no rim sinks past the sink tolerance,
    and no point of its contact rim stands off (each followed toward the host, unless the body itself fills the way) */
 const seatOn=(X:Body,H:Body,part:string,name:string,host:string)=>{
  let gap=least(X,H,near);if(!Number.isFinite(gap))gap=least(X,H,0,true);
  if(gap>seatT){issue(part,`${name} floats ${f(gap)} off its host ${host}; at most ${G10.seat}`);return;}
  const edges=rims(X.solid,h/2);
  let sink=-gap;
  if(edges.length){
   /* only a point inside the host can sink into it, and a point inside it is inside its box (the sink is read only
      when it is above 0) */
   sink=-Infinity;for(const c of edges)for(let q=0;q<c.length;q+=3)if(inBox(H.box,c[q],c[q+1],c[q+2]))sink=Math.max(sink,-solidSd(H.solid,[c[q],c[q+1],c[q+2]]));
   /* the contact rim: each point near the host is followed toward it, unless the part itself fills the way */
   let at:V3=[0,0,0],best=Infinity;const nb=grow(H.box,near);
   for(const c of X.chunks){if(!meetsBox(c.box,nb))continue;const P=c.pts();for(let q=0;q<P.length;q+=3)if(inBox(nb,P[q],P[q+1],P[q+2])){const d=sd(H.solid,P[q],P[q+1],P[q+2]);if(d<best){best=d;at=[P[q],P[q+1],P[q+2]];}}}
   const g=gradOf(H.solid,at),n:V3=[-g[0],-g[1],-g[2]],exact=exactSd(H.solid);let lift=0,where=null as V3|null;
   for(const c of edges){
    /* a rim with a point farther than `near` from the host is not on it: off the host's box grown by near, a point
       is farther than that from a host whose distance is exact */
    if(exact&&!c.every((v,q)=>q%3||inBox(nb,v,c[q+1],c[q+2])))continue;
    const ds:number[]=[];for(let q=0;q<c.length;q+=3)ds.push(solidSd(H.solid,[c[q],c[q+1],c[q+2]]));
    if(Math.max(...ds)>near)continue;
    ds.forEach((d0,k)=>{
     if(d0<=seatT)return;
     const p:V3=[c[3*k],c[3*k+1],c[3*k+2]];let t=0,d=d0;
     for(let it=0;it<40&&t<=near&&d>1e-3;it++){t+=Math.max(d,1e-3);d=solidSd(H.solid,[p[0]+n[0]*t,p[1]+n[1]*t,p[2]+n[2]*t]);}
     if(d>1e-3||t>near)return;
     if(solidSd(X.solid,[p[0]+n[0]*t/2,p[1]+n[1]*t/2,p[2]+n[2]*t/2])<=seatT/4)return;
     if(t>lift){lift=t;where=p;}
    });
   }
   if(lift>seatT&&where)issue(part,`${name}'s edge stands ${f(lift)} off ${host} at (${(where as V3).map(x=>x.toFixed(1)).join(', ')}); at most ${G10.seat} (a rim lands on a round host at sqrt(R² − a²))`);
  }
  if(sink>sinkT)issue(part,`${name} sinks ${f(sink)} into its host ${host}; at most ${G10.sink}`);
 };
 const live=plans.filter(isBody).map(p=>p.index);
 /* a ring is a line, unless it is a collar; a tube is (f)'s */
 const lineLike=(i:number)=>(plans[i].kind==='ring'&&field(i,'band')!=='collar')||plans[i].kind==='tube';
 const solids=live.filter(i=>!lineLike(i));
 const f=(x:number)=>(x*sc).toFixed(2);

 /* (a) */
 /* every part with a host and a solid, marks among them (a glyph is drawn on its face by construction) */
 for(const p of plans){
  const i=p.index,hi=hostOf(i);if(hi===undefined||!p.solid||p.kind==='glyph'||!plans[hi].solid||p.kind==='tube'||floating(i,'rest'))continue;
  const X=bodyOf(i),H=bodyOf(hi),name=plans[i].name,host=plans[hi].name;
  if(plans[i].kind==='ring'&&field(i,'band')!=='collar'){
   /* a ring is a line on its host: its whole circle on the host's surface */
   const p=s.parts[i] as {at:V3;axis:'u'|'v'|'w';r:number},k='uvw'.indexOf(p.axis),[a,b]=[0,1,2].filter(x=>x!==k),c:Pts=[];
   circle(c,p.at,AX[a],AX[b],p.r,h/2);
   let lo=Infinity,up=-Infinity;for(let q=0;q<c.length;q+=3){const d=solidSd(H.solid,[c[q],c[q+1],c[q+2]]);lo=Math.min(lo,d);up=Math.max(up,d);}
   if(up>seatT||lo<-sinkT)issue(name,`${name} is a ring on ${host}, but its circle runs ${f(lo)} to ${f(up)} from ${host}'s surface; at most ${G10.seat}`);
   continue;
  }
  seatOn(X,H,name,name,host);
 }
 /* (a) and (c) for a figure's prop (D5): it sits on its frame's piece (a mark drawn on that piece's surface lies on it
    all over), and it pierces no other piece, except those it covers (a gown's legs); against the other parts it is
    read with its figure, whose solid holds it */
 for(const p of plans){
  const pp=p.prop;if(!pp||!p.pieces)continue;
  const name=p.name,prop=String(field(p.index,'prop')),what=`${name}'s ${prop}`,piece=(n:string)=>p.pieces!.find(x=>x.name===n)!;
  const X=bodyAt(`${p.index}.prop`,pp.solid),H=bodyAt(`${p.index}.${pp.on}`,piece(pp.on).solid),host=`${name}.${pp.on}`;
  if(pp.decal){
   let lo=Infinity,up=-Infinity;for(const q of pp.decal){const d=solidSd(H.solid,q);lo=Math.min(lo,d);up=Math.max(up,d);}
   if(up>seatT||lo<-sinkT)issue(name,`${what} is drawn on ${host}, but it runs ${f(lo)} to ${f(up)} from its surface; at most ${G10.seat}`);
  }else seatOn(X,H,name,what,host);
  for(const q of p.pieces){
   if(q.name===pp.on||pp.covers.includes(q.name))continue;
   pairs++;const d=-sep(X,bodyAt(`${p.index}.${q.name}`,q.solid),pierceT);
   if(d>pierceT)issue(name,`${what} and ${name}.${q.name} interpenetrate by ${f(d)}; at most ${G10.pierce} (a prop pierces only the piece it rests on and the pieces it covers)`);
  }
 }

 /* contacts, for (b), (c) and the details */
 const sitting=(i:number)=>plans[i].kind==='figure'&&field(i,'pose')==='sit';
 const seatOf=(i:number):Solid=>{const pc=plans[i].pieces!,leg=(n:string)=>pc.find(x=>x.name===n)!.solid as Extract<Solid,{k:'caps'}>;
  return {k:'group',of:[pc.find(x=>x.name==='torso')!.solid,{k:'caps',caps:[leg('far_leg').caps[0]]},{k:'caps',caps:[leg('near_leg').caps[0]]}]};};
 const seats=new Map<number,Body>();
 const supportOf=(i:number)=>{if(!sitting(i))return bodyOf(i);let b=seats.get(i);if(!b){b=bodyOf(i,seatOf(i));seats.set(i,b);}return b;};
 const seps=new Map<string,number>();
 const sepOf=(i:number,j:number)=>{const k=i<j?`${i},${j}`:`${j},${i}`;let v=seps.get(k);if(v===undefined){pairs++;v=sep(bodyOf(i),bodyOf(j),Math.max(seatT,pierceT));seps.set(k,v);}return v;};
 const touching=(i:number,j:number)=>{if(!sitting(i)&&!sitting(j))return sepOf(i,j)<=seatT;
  /* a sitting figure is held up only by its seat */
  const a=supportOf(i),b=supportOf(j);pairs++;return sep(a,b,seatT)<=seatT;};
 const connected=(nodes:number[],roots:number[],ok:(i:number,j:number)=>boolean)=>{
  const seen=new Set(roots.filter(x=>nodes.includes(x))),todo=[...seen];
  while(todo.length){const a=todo.pop()!;for(const b of nodes)if(!seen.has(b)&&ok(a,b)){seen.add(b);todo.push(b);}}
  return seen;
 };
 const lowest=(nodes:number[])=>{const pool=nodes.filter(i=>plans[i].role==='solid'&&!lineLike(i));let best=-1;for(const i of pool)if(best<0||solidBox(plans[i].solid!)[0][2]<solidBox(plans[best].solid!)[0][2])best=i;return best;};
 const support=(nodes:number[],pose:'rest'|'extreme',lead:string)=>{
  const low=lowest(nodes);if(low<0)return;
  const roots=[low,...nodes.filter(i=>floating(i,pose))],reached=connected(nodes,roots,touching);
  const left=nodes.filter(i=>!reached.has(i));
  /* one issue per cluster that does not reach the ground */
  const done=new Set<number>();
  for(const i of left){
   if(done.has(i))continue;
   const group=[...connected(left,[i],touching)];group.forEach(x=>done.add(x));
   let gap=Infinity;for(const a of group)for(const b of reached)gap=Math.min(gap,sepOf(a,b));
   const names=group.map(x=>plans[x].name),what=group.some(sitting)&&group.length===1?`${names[0]} sits on nothing: a sitting figure needs a solid under its seat`:`${names.join(', ')} ${group.length>1?'do':'does'} not reach ${plans[low].name} (the lowest solid) through contacts${Number.isFinite(gap)?`; the nearest gap is ${f(gap)}`:''}`;
   issue(names[0],`${lead}${what}`);
  }
 };
 /* (b) */
 support(live,'rest','');
 for(const i of live)if(plans[i].role==='detail'&&!lineLike(i)&&!solids.some(j=>j!==i&&plans[j].role==='solid'&&sepOf(i,j)<=seatT))
  issue(plans[i].name,`the detail ${plans[i].name} touches no solid (D32)`);
 /* (c) */
 const hosted=(i:number,j:number)=>hostOf(i)===j||hostOf(j)===i;
 const pierce=(set:number[],lead:string,depth:(i:number,j:number)=>number,skip:(i:number,j:number)=>boolean)=>{
  for(let x=0;x<set.length;x++)for(let y=x+1;y<set.length;y++){const i=set[x],j=set[y];if(skip(i,j))continue;const d=-depth(i,j);
   if(d>pierceT)issue(plans[i].name,`${lead}${plans[i].name} and ${plans[j].name} interpenetrate by ${f(d)}; at most ${G10.pierce}, unless one is the other's host`);}
 };
 pierce(solids,'',sepOf,hosted);

 /* (d) and (f)-(h): tubes */
 for(const i of live){
  const t=plans[i].tube;if(!t)continue;
  /* mounts: its `on` host and the parts that ride on it, exempt along the whole run; seats: the solid each end sits
     on, exempt only near that end */
  const name=plans[i].name,others=solids.filter(j=>j!==i),mounts=new Set<number>(),seats=new Map<number,(0|1)[]>();
  const hi=hostOf(i);if(hi!==undefined)mounts.add(hi);
  for(const j of live)if(hostOf(j)===i)mounts.add(j);
  const exempt=floating(i,'rest');
  for(const end of [0,1] as const){
   /* the end's direction from the nearest point of the run that is not the end itself */
   const L=t.line,p=L[end?L.length-1:0];let k=end?L.length-2:1;
   while(k>0&&k<L.length-1&&Math.hypot(L[k][0]-p[0],L[k][1]-p[1],L[k][2]-p[2])<1e-9)k+=end?-1:1;
   const q=L[k],d:V3=[p[0]-q[0],p[1]-q[1],p[2]-q[2]],[e1,e2]=basis(d),rim:Pts=[];
   circle(rim,p,e1,e2,t.r,h/2);
   /* fail closed: a rim that cannot be placed is never read as seated */
   if(!rim.every(Number.isFinite)){if(!floating(i,'rest'))issue(name,`the ${end?'end':'start'} of the tube ${name} cannot be measured: its run has no length there`);continue;}
   let best:{j:number;lo:number;up:number}|undefined;
   for(const j of others){
    if(!meetsBox(grow(bodyOf(j).box,near),[[p[0]-t.r,p[1]-t.r,p[2]-t.r],[p[0]+t.r,p[1]+t.r,p[2]+t.r]]))continue;
    let lo=Infinity,up=-Infinity;for(let k=0;k<rim.length;k+=3){const v=solidSd(bodyOf(j).solid,[rim[k],rim[k+1],rim[k+2]]);lo=Math.min(lo,v);up=Math.max(up,v);}
    if(lo>seatT)continue;
    if(!best||Math.max(up,-lo)<Math.max(best.up,-best.lo))best={j,lo,up};
   }
   if(best)seats.set(best.j,[...(seats.get(best.j)??[]),end]);
   if(exempt)continue;
   const which=end?'end':'start';
   if(!best)issue(name,`the ${which} of the tube ${name} is loose: no solid within ${G10.seat} of its rim`);
   else if(best.lo<-sinkT&&best.up<=seatT)issue(name,`the ${which} of the tube ${name} sinks ${f(-best.lo)} into ${plans[best.j].name}; it ends seated on the surface, never sunk (at most ${G10.sink})`);
   else if(best.up>seatT||best.lo<-sinkT)issue(name,`the ${which} of the tube ${name} does not sit flush on ${plans[best.j].name}: its rim runs ${f(best.lo)} to ${f(best.up)} from the surface; at most ${G10.seat} either way`);
  }
  /* (f) a seat is exempt only within 2 (r + clear) of the end on it, along the run: a flush end on a face or a round
     host (its disc up to a²/2R inside) has stood clear by then, so a run that turns back into the solid it sits on,
     or goes on through it, is caught */
  const run=densify(t.line,h/2),along=[0];for(let k=1;k<run.length;k++)along.push(along[k-1]+Math.hypot(run[k][0]-run[k-1][0],run[k][1]-run[k-1][1],run[k][2]-run[k-1][2]));
  const zone=2*(t.r+clearT),total=along[along.length-1];
  for(const j of solids){
   if(mounts.has(j))continue;
   const S=bodyOf(j),b=grow(S.box,t.r+clearT),at=seats.get(j)??[];let clear=Infinity;
   run.forEach((p,k)=>{if(at.includes(0)&&along[k]<=zone||at.includes(1)&&total-along[k]<=zone)return;if(inBox(b,p[0],p[1],p[2]))clear=Math.min(clear,solidSd(S.solid,p)-t.r);});
   if(clear<clearT)issue(name,clear<0?`the tube ${name} passes through ${plans[j].name} (${f(-clear)} deep)`:`the tube ${name} runs ${f(clear)} from ${plans[j].name}, which it is not mounted on; at least ${G10.clear} clear`);
  }
  screenRun(name,run,t.gauge,sc,issue);
  /* (g) a kit-2 tube's bends: P13 rounds each with a fillet of 2 gauges (D32: at least 2), and shrinks it only where a
     leg is too short; a shrunk fillet is the tight bend that folds and pinches, so it is refused, with the bend named */
  for(const b of t.bends??[])if(b.r<b.want*(1-1e-9))
   issue(name,`(g) the tube ${name}'s bend at (${b.at.join(', ')}) is rounded at ${(b.r/(2*t.r)).toFixed(2)} gauges, under the ${(b.want/(2*t.r)).toFixed(0)} P13 draws (D32): its legs are too short for it, so lengthen them`);
 }

 /* (i) */
 const m=s.motion,shift=m&&EXTREME[m.verb]?EXTREME[m.verb](m.amount,travel):0;
 if(m&&shift){
  const group=movingParts(s),by:V3=[0,0,shift],root=ids.get(m.part)!,host=hostOf(root);
  const lead=`at the ${m.verb}'s extreme (${shift>0?'+':''}${shift} along w), `;
  const movedBody=new Map<number,Body>();
  const at=(i:number):Body=>{if(!group.has(i))return bodyOf(i);let b=movedBody.get(i);if(!b){const o=bodyOf(i);b={...o,box:[[o.box[0][0],o.box[0][1],o.box[0][2]+shift],[o.box[1][0],o.box[1][1],o.box[1][2]+shift]],chunks:shifted(o.chunks,shift),solid:moveSolid(o.solid,by)};movedBody.set(i,b);}return b;};
  pierce(solids,lead,(i,j)=>{pairs++;return sep(at(i),at(j),pierceT);},(i,j)=>group.has(i)===group.has(j)||i===host||j===host);
  /* the parts left behind, without the moved group to hold them */
  support(live.filter(i=>!group.has(i)),'extreme',lead);
  const order=depthOrder(spec,r,{moved:{parts:group,by,host}});
  for(const x of order.issues)issue(x.part,`${lead}${x.message}`);
 }
 return {issues,floats:used,bodies:bodies.size,pairs,samples:sampled.made()};
}
/** How far a run must turn (degrees, on the screen) before it can come back on itself: a U-bend turns 180, a sharp V
 *  less (its legs part at once, and (g)'s fold rule and (h) are its gates). */
const PINCH_TURN=160;
/** The line with points added so no two in a row are more than h apart. */
function densify(line:V3[],h:number):V3[]{
 const out:V3[]=[line[0]];
 for(let k=1;k<line.length;k++){const a=line[k-1],b=line[k],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/h));for(let q=1;q<=n;q++)out.push([a[0]+(b[0]-a[0])*q/n,a[1]+(b[1]-a[1])*q/n,a[2]+(b[2]-a[2])*q/n]);}
 return out;
}
/** (g) and (h) on the tube's screen centreline, in layout units. */
function screenRun(name:string,run:V3[],gauge:number,sc:number,issue:(part:string,message:string)=>void){
 const P=run.map(q=>[(q[0]-q[1])*C30*sc,((q[0]+q[1])/2-q[2])*sc] as [number,number]),n=P.length;
 if(n<3)return;
 const hw=gauge/2,arc=[0];for(let k=1;k<n;k++)arc.push(arc[k-1]+Math.hypot(P[k][0]-P[k-1][0],P[k][1]-P[k-1][1]));
 const deg=(a:number[],b:number[])=>{const m=Math.hypot(...a)*Math.hypot(...b);return m<1e-12?0:Math.acos(Math.max(-1,Math.min(1,(a[0]*b[0]+a[1]*b[1]+(a[2]??0)*(b[2]??0))/m)))*180/Math.PI;};
 const tan2=(k:number)=>{const a=Math.max(0,Math.min(n-2,k));return [P[a+1][0]-P[a][0],P[a+1][1]-P[a][1]];};
 const tan3=(k:number)=>{const a=Math.max(0,Math.min(n-2,k));return [run[a+1][0]-run[a][0],run[a+1][1]-run[a][1],run[a+1][2]-run[a][2]];};
 /* (g) folds: the screen turn and the world turn across each window of 4 radii */
 const W=G10.foldRadii*hw;let fold:{screen:number;world:number}|undefined;
 for(let i=0,j=0;i<n-1;i++){
  while(j<n-1&&arc[j]-arc[i]<W)j++;
  if(Math.hypot(...tan2(i))<1e-9)continue;
  let jj=j-1;while(jj>i&&Math.hypot(...tan2(jj))<1e-9)jj--;
  const a=deg(tan2(i),tan2(jj)),b=deg(tan3(i),tan3(jj));
  if(a>G10.foldScreen&&b<G10.foldWorld&&(!fold||a>fold.screen))fold={screen:a,world:b};
 }
 if(fold)issue(name,`the tube ${name} folds on the screen: it turns ${fold.screen.toFixed(0)} degrees within ${G10.foldRadii} radii where it turns ${fold.world.toFixed(0)} in the world (fold: over ${G10.foldScreen} on the screen, under ${G10.foldWorld} in the world)`);
 /* (g) pinches: the band comes back within half its gauge of its own run (a close U-bend): two points far apart along
    the run, with the run turning by PINCH_TURN or more between them, closer than the gauge and a half */
 const apart=Math.PI/2*(gauge+gauge*G10.pinch),turn=[0];let pinch=Infinity;
 for(let k=1;k<n-1;k++)turn.push(turn[k-1]+deg(tan2(k-1),tan2(k)));turn.push(turn[n-2]);
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(arc[j]-arc[i]>apart&&turn[j-1]-turn[i]>=PINCH_TURN){const d=Math.hypot(P[j][0]-P[i][0],P[j][1]-P[i][1]);if(d<gauge*(1+G10.pinch))pinch=Math.min(pinch,d-gauge);}
 if(Number.isFinite(pinch))issue(name,`the tube ${name} pinches: its band comes ${Math.max(0,pinch).toFixed(2)} from its own run elsewhere; at least half its gauge (${(gauge*G10.pinch).toFixed(1)})`);
 /* (h) self-overlap: the screen turning radius against the half-width, from points half a half-width either side */
 let tight=Infinity;
 for(let i=1,a=0,b=1;i<n-1;i++){
  while(a<i&&arc[i]-arc[a+1]>=hw/2)a++;
  while(b<n-1&&arc[b]-arc[i]<hw/2)b++;
  if(arc[i]-arc[a]<hw/2-1e-9||arc[b]-arc[i]<hw/2-1e-9)continue;
  const A=P[a],B=P[i],Cp=P[b],ab=Math.hypot(B[0]-A[0],B[1]-A[1]),bc=Math.hypot(Cp[0]-B[0],Cp[1]-B[1]),ca=Math.hypot(A[0]-Cp[0],A[1]-Cp[1]);
  const area2=Math.abs((B[0]-A[0])*(Cp[1]-A[1])-(B[1]-A[1])*(Cp[0]-A[0]));
  if(area2>1e-9)tight=Math.min(tight,ab*bc*ca/(2*area2));
 }
 if(tight<hw)issue(name,`the tube ${name} turns on a screen radius of ${tight.toFixed(2)}, under its half-width ${hw}; its band folds over itself`);
}
