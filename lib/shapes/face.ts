import type {PartPlan} from './compile.ts';
import type {V3} from './kit/primitives.ts';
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
