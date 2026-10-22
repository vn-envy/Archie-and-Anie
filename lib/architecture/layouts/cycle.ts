import type {Engine,FixedPath,Point,Scaffold} from './types.ts';
import {forward,frame,spaced,viewSlots} from './shared.ts';
import {RING_X,RING_Y,ringMeets,scaffoldExtents} from '../scaffold.ts';
import {MAX_ARC_RX,MAX_ARC_RY} from '../path.ts';
import {nodeRect} from '../routing.ts';

/** The cycle engine (plan 3.4): the loop round a ring, clockwise from 12 o'clock, on the house projection's ellipse.
 *  - Ring: n = loop.length, plan radius R = max(420, ⌈330·n/2π⌉), grown by 30 (at most 40 times) until every pair of
 *    ring members clears the spacing rule. Member i sits at plan angle −90° + 360°·i/n (y down, so clockwise).
 *  - Off-ring components sit outward from the mean angle of their ring neighbours, 330 plan units out per step away
 *    from the ring, then are nudged outward by 30 (at most 200 nudges in all) until they clear the spacing rule and the
 *    track.
 *  - Ring edges get fixed arcs that dock 96 units of arc clear of each member's centre; every other edge is routed
 *    orthogonally round them (routing.ts `fixed`).
 *  `ranks` is the ring index; a member's default slot caption is STAGE i+1. */
export const DOCK=96,TRACK=56,BASE_R=420,R_STEP=30,R_TRIES=40,OUT=330,NUDGE=30,NUDGES=200;
const r2=(v:number)=>Math.round(v*100)/100||0;
/** Where plan angle ψ lands on the ring of plan radius r about (cx, cy). */
export const onRing=(s:{cx:number;cy:number},r:number,psi:number):Point=>({x:s.cx+RING_X*r*Math.cos(psi),y:s.cy+RING_Y*r*Math.sin(psi)});
/** The plan angle of a screen point about the ring's centre: atan2((y−cy)/0.7071, (x−cx)/1.2247). */
export const planAngle=(s:{cx:number;cy:number},p:Point)=>Math.atan2((p.y-s.cy)/RING_Y,(p.x-s.cx)/RING_X);
/** The screen speed of the ring point at plan angle ψ, per radian. */
const speed=(r:number,psi:number)=>r*Math.hypot(RING_X*Math.sin(psi),RING_Y*Math.cos(psi));
const ARC_STEP=0.002;
/** The plan angle `units` of drawn arc from ψ, clockwise (dir 1) or anticlockwise (−1), by the midpoint rule in steps
 *  of 0.002 rad, interpolated in the last step. Bounded: at most two turns of steps. */
export function alongRing(r:number,psi:number,units:number,dir:1|-1):number{
 let at=psi,left=units;
 for(let i=0;i<4*Math.PI/ARC_STEP;i++){
  const ds=speed(r,at+dir*ARC_STEP/2)*ARC_STEP;
  if(ds>=left)return at+dir*ARC_STEP*left/ds;
  left-=ds;at+=dir*ARC_STEP;
 }
 return at;
}
/** The drawn length of the ring from plan angle ψ0 to ψ1 (ψ1 > ψ0), by the same rule. */
export function ringLength(r:number,psi0:number,psi1:number):number{
 const steps=Math.max(1,Math.ceil((psi1-psi0)/ARC_STEP)),h=(psi1-psi0)/steps;let sum=0;
 for(let i=0;i<steps;i++)sum+=speed(r,psi0+h*(i+.5))*h;
 return sum;
}
/** A ring arc from ψ0 to ψ1 (clockwise, under half a turn), as SVG's A command, with its samples every
 *  max(24, length/64) units, both ends included. */
function ringArc(s:{cx:number;cy:number},r:number,psi0:number,psi1:number):FixedPath{
 const from=onRing(s,r,psi0),to=onRing(s,r,psi1),len=ringLength(r,psi0,psi1),every=Math.max(24,len/64);
 const samples:Point[]=[{x:r2(from.x),y:r2(from.y)}];
 // One walk in steps of ARC_STEP: a sample each time another `every` units are drawn, none in the last half step.
 const steps=Math.max(1,Math.ceil((psi1-psi0)/ARC_STEP)),h=(psi1-psi0)/steps;
 for(let i=0,sum=0,next=every;i<steps;i++){
  sum+=speed(r,psi0+h*(i+.5))*h;
  if(sum>=next&&len-sum>=every/2){const p=onRing(s,r,psi0+h*(i+1));samples.push({x:r2(p.x),y:r2(p.y)});next+=every;}
 }
 samples.push({x:r2(to.x),y:r2(to.y)});
 return {d:`M${r2(from.x)} ${r2(from.y)} A${r2(RING_X*r)} ${r2(RING_Y*r)} 0 0 1 ${r2(to.x)} ${r2(to.y)}`,samples};
}
export const cycleEngine:Engine=(a,c)=>{
 const view=a.view!,loop=view.loop!,n=loop.length,ring=new Set(loop),centre={cx:0,cy:0};
 const angle=(i:number)=>(-90+360*i/n)*Math.PI/180;
 const place=(r:number)=>new Map(loop.map((id,i)=>{const p=onRing(centre,r,angle(i));return [id,{x:Math.round(p.x),y:Math.round(p.y)}];}));
 let R=Math.max(BASE_R,Math.ceil(OUT*n/(2*Math.PI))),points=place(R);
 for(let i=0;i<R_TRIES&&!spaced(points);i++)points=place(R+=R_STEP);
 if(!spaced(points)||RING_X*R>MAX_ARC_RX||RING_Y*R>MAX_ARC_RY)return {...c.system(a),fallback:'spacing'};
 const track={kind:'ring' as const,cx:0,cy:0,r:R,width:TRACK},scaffold:Scaffold[]=[track];
 // Each member's angle as the lint reads it back, from its placed (whole-unit) centre.
 const psi=new Map(loop.map(id=>[id,planAngle(centre,points.get(id)!)]));
 // Off-ring components, nearest the ring first: those with a ring neighbour, then outward through their neighbours.
 const near=new Map(a.nodes.map(x=>[x.id,new Set<string>()]));
 for(const e of a.edges)if(near.has(e.source)&&near.has(e.target)&&e.source!==e.target){near.get(e.source)!.add(e.target);near.get(e.target)!.add(e.source);}
 const depth=new Map(loop.map(id=>[id,0])),theta=new Map(psi),todo=a.nodes.filter(x=>!ring.has(x.id)).map(x=>x.id);
 let nudges=0;
 while(todo.length){
  // The next to place: the first in concept order with a placed neighbour, else the first left.
  const k=Math.max(0,todo.findIndex(id=>[...near.get(id)!].some(m=>depth.has(m)))),id=todo.splice(k,1)[0];
  const placed=[...near.get(id)!].filter(m=>depth.has(m)),from=placed.some(m=>ring.has(m))?placed.filter(m=>ring.has(m)):placed;
  const sx=from.reduce((s,m)=>s+Math.cos(theta.get(m)!),0),sy=from.reduce((s,m)=>s+Math.sin(theta.get(m)!),0);
  const t=!from.length?Math.PI/2:Math.hypot(sx,sy)<1e-9?theta.get(from[0])!:Math.atan2(sy,sx);
  const steps=from.length?1+Math.min(...from.map(m=>depth.get(m)!)):1;
  let r=R+OUT*steps,p:Point;
  const clear=(q:Point)=>spaced(new Map([...points,[id,q]]))&&!ringMeets(track,nodeRect(q));
  for(;;){const q=onRing(centre,r,t);p={x:Math.round(q.x),y:Math.round(q.y)};if(clear(p))break;if(++nudges>NUDGES)return {...c.system(a),fallback:'spacing'};r+=NUDGE;}
  points.set(id,p);depth.set(id,steps);theta.set(id,t);
 }
 // Ring edges: the first forward edge from each member to the next, the closing edge included.
 // viewProblem checks the ring against every edge; one whose ends are not both components (data no parse has checked)
 // leaves a gap here, and the diagram keeps the system layout rather than throwing.
 const fixed=new Map<string,FixedPath>(),edges=forward(a);
 for(let i=0;i<n;i++){
  const from=loop[i],to=loop[(i+1)%n],e=edges.find(x=>x.source===from&&x.target===to);
  if(!e)return {...c.system(a),fallback:'precondition'};
  const p0=psi.get(from)!;let p1=psi.get(to)!;while(p1<=p0)p1+=2*Math.PI;
  fixed.set(e.id,ringArc(centre,R,alongRing(R,p0,DOCK,1),alongRing(R,p1,DOCK,-1)));
 }
 const slots=new Map(loop.map((id,i)=>[id,`STAGE ${i+1}`]));for(const [id,s] of viewSlots(a))slots.set(id,s);
 return {...frame(points,[],scaffoldExtents(scaffold)),scaffold,fixed,slots,ranks:new Map(loop.map((id,i)=>[id,i]))};
};
