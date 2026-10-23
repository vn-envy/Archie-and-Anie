import type {PartPlan} from './compile.ts';
import type {Solid,V3} from './kit/primitives.ts';
import type {Face} from './spec.ts';
/** Which face of a solid a point lies on (docs/strategy/p3-explain-anything-plan.md, 3.10 and D32): compiler
 *  geometry, shared by P13 (a tube end on a u, v or w face gets that plane's iso ellipse) and by G10's seating test
 *  (lib/shapes/seat.ts). Only the faces the eye can see are named: a block's top (+w), left (+v) and right (+u); a
 *  cylinder's near cap; a plate's or an extrusion's cap. A point is on a face when it is within FACE_TOL of the face's
 *  plane and of its extent. It imports types only, so primitives.ts can import it without a cycle. */

/** G10 (a)'s seating distance. */
export const FACE_TOL=0.5;
const AXIS_FACE:Face[]=['right','left','top'];

export function onFace(p:V3,host:PartPlan):Face|null{
 const s=host.solid,t=FACE_TOL,within=(x:number,a:number,b:number)=>x>=Math.min(a,b)-t&&x<=Math.max(a,b)+t;
 if(!s)return null;
 if(s.k==='box'){
  for(const k of [2,1,0])if(Math.abs(p[k]-s.hi[k])<=t&&[0,1,2].every(i=>i===k||within(p[i],s.lo[i],s.hi[i])))return AXIS_FACE[k];
  return null;
 }
 if(s.k==='cyl'){
  const k=[0,1,2].find(i=>s.from[i]!==s.to[i]);if(k===undefined)return null;
  const [i,j]=[0,1,2].filter(x=>x!==k);
  return Math.abs(p[k]-Math.max(s.from[k],s.to[k]))<=t&&Math.hypot(p[i]-s.from[i],p[j]-s.from[j])<=s.r+t?AXIS_FACE[k]:null;
 }
 if(s.k==='prism'){
  const k=s.n.indexOf(1),d=[0,1,2].map(i=>p[i]-s.o[i]),along=(e:V3)=>d[0]*e[0]+d[1]*e[1]+d[2]*e[2];
  if(k<0||Math.abs(along(s.n)-s.depth)>t)return null;
  /* the cap's extent: the profile's box in the plane's own axes */
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(const g of s.loop){const q=g.k==='L'?[g.a,g.b]:g.k==='C'?g.p:[[g.c[0]-g.r,g.c[1]-g.r],[g.c[0]+g.r,g.c[1]+g.r]];for(const [x,y] of q){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}}
  return within(along(s.e1),x0,x1)&&within(along(s.e2),y0,y1)?AXIS_FACE[k]:null;
 }
 return null;
}

/** Whether a point lies on or inside a part's solid, within FACE_TOL: P13 draws a tube end there flat, the end disc
 *  square to its leg, when the end is on no face onFace names. That is a tube seated on a round host (a cylinder's
 *  side, a ball, a lathe, another tube, a figure's capsules), whose rim lands on the surface at sqrt(R² − a²) with its
 *  disc inside (the integrator's call 5 of 21 Oct), or on a face the eye does not see. G10 (d) gates where the end
 *  sits, and a prism's side walls are left to it (the end stays round there). */
export function onOrIn(p:V3,host:PartPlan):boolean{return !!host.solid&&inSolid(p,host.solid);}
function inSolid(p:V3,s:Solid):boolean{
 const t=FACE_TOL;
 switch(s.k){
  case 'box':return [0,1,2].every(i=>p[i]>=s.lo[i]-t&&p[i]<=s.hi[i]+t);
  case 'cyl':{
   const k=[0,1,2].find(i=>s.from[i]!==s.to[i]);if(k===undefined)return false;
   const [i,j]=[0,1,2].filter(x=>x!==k);
   return p[k]>=Math.min(s.from[k],s.to[k])-t&&p[k]<=Math.max(s.from[k],s.to[k])+t&&Math.hypot(p[i]-s.from[i],p[j]-s.from[j])<=s.r+t;
  }
  case 'ell':{
   /* the first-order distance to the surface, exact on it (as seat.ts reads it) */
   const u=p[0]-s.at[0],v=p[1]-s.at[1],w=p[2]-s.at[2],[a,b,c]=s.radii,k0=Math.hypot(u/a,v/b,w/c),k1=Math.hypot(u/(a*a),v/(b*b),w/(c*c));
   return k0<=1||k0*(k0-1)/k1<=t;
  }
  case 'lathe':{
   const R=s.rings,z=p[2]-s.at[2],rho=Math.hypot(p[0]-s.at[0],p[1]-s.at[1]);
   if(z<R[0][1]-t||z>R[R.length-1][1]+t)return false;
   /* the profile's radius at that height (one frustum between each two samples), held at the ends */
   let r=z<=R[0][1]?R[0][0]:R[R.length-1][0];
   for(let k=1;k<R.length;k++)if(z>=R[k-1][1]&&z<=R[k][1]){const d=R[k][1]-R[k-1][1];r=d>0?R[k-1][0]+(R[k][0]-R[k-1][0])*(z-R[k-1][1])/d:Math.max(R[k-1][0],R[k][0]);break;}
   return rho<=r+t;
  }
  case 'caps':return s.caps.some(c=>segDist(p,c.a,c.b)<=c.r+t);
  case 'rod':return segDist(p,s.a,s.b)<=s.r+t;
  case 'group':return s.of.some(m=>inSolid(p,m));
  default:return false;
 }
}
function segDist(p:V3,a:V3,b:V3){
 const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[p[0]-a[0],p[1]-a[1],p[2]-a[2]],L=e[0]*e[0]+e[1]*e[1]+e[2]*e[2];
 const q=L?Math.max(0,Math.min(1,(w[0]*e[0]+w[1]*e[1]+w[2]*e[2])/L)):0;
 return Math.hypot(w[0]-e[0]*q,w[1]-e[1]*q,w[2]-e[2]*q);
}
