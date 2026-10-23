import type {Engine,FixedPath,Point,Scaffold} from './types.ts';
import {forward,frame,spaced,viewSlots} from './shared.ts';
import {RING_X,RING_Y,scaffoldExtents} from '../scaffold.ts';
import {MAX_ARC_RX,parsePath,r2} from '../path.ts';
import {nodeRect} from '../routing.ts';

/** The cycle engine (plan 3.4): the loop round a ring, clockwise from 12 o'clock, on the house projection's ellipse.
 *  - Ring: n = loop.length, plan radius R = max(420, ⌈330·n/2π⌉), grown by 30 (at most 40 times, and never past
 *    D21's largest arc) until every pair of ring members clears the spacing rule and every ring arc's chord, between
 *    its docks, is long enough for its label. Member i sits at plan angle −90° + 360°·i/n (y down, so clockwise).
 *  - Off-ring components sit outward from the mean angle of their ring neighbours, 330 plan units out per step away
 *    from the ring, on a 30-unit grid, then are nudged outward by 30 (at most 200 nudges in all) until they clear the
 *    spacing rule.
 *    They never meet the track: in the ring's plan units (x/1.2247, y/0.7071), a component's rectangle (routing.ts
 *    nodeRect) reaches at most 231 from its centre, with the track's side copy, and its centre is at least R + 330
 *    out, so its nearest point is 71 clear of the track's outer edge R + 28. kindLint tests the band exactly.
 *  - Ring edges get fixed arcs; every other edge is routed orthogonally round them (routing.ts `fixed`). An arc docks
 *    at least DOCK units of arc from each member's centre, and beyond the first point where the ring leaves the
 *    member's rectangle (routing.ts nodeRect) grown by DOCK_GAP, so it never ends on a caption: at 3 and 9 o'clock
 *    the ring runs down through the caption, and the lower dock moves below it. Grown by 16, the rectangle (192
 *    wide, to 148 below the centre) holds the caption band renderSvg reserves (206 wide, to 155 below at three
 *    lines) and an arrowhead's 8 units round it. If two docks still meet on the largest ring, the cycle keeps the
 *    system layout.
 *  `ranks` is the ring index; a member's default slot caption is STAGE i+1. */
export const DOCK=96,DOCK_GAP=16,TRACK=56,BASE_R=420,R_STEP=30,R_TRIES=40,OUT=330,NUDGE=30,NUDGES=200,SNAP=30;
/** Where plan angle ψ lands on the ring of plan radius r about (cx, cy). */
export const onRing=(s:{cx:number;cy:number},r:number,psi:number):Point=>({x:s.cx+RING_X*r*Math.cos(psi),y:s.cy+RING_Y*r*Math.sin(psi)});
/** The plan angle of a screen point about the ring's centre: atan2((y−cy)/0.7071, (x−cx)/1.2247). */
export const planAngle=(s:{cx:number;cy:number},p:Point)=>Math.atan2((p.y-s.cy)/RING_Y,(p.x-s.cx)/RING_X);
/** The screen speed of the ring point at plan angle ψ, per radian. */
const speed=(r:number,psi:number)=>r*Math.hypot(RING_X*Math.sin(psi),RING_Y*Math.cos(psi));
/** The drawn length of the ring from plan angle ψ0 to ψ1 (ψ1 > ψ0), by the midpoint rule in steps of 0.002 rad. The
 *  lint measures docks with it; the engine does not need it. */
export function ringLength(r:number,psi0:number,psi1:number):number{
 const steps=Math.max(1,Math.ceil((psi1-psi0)/0.002)),h=(psi1-psi0)/steps;let sum=0;
 for(let i=0;i<steps;i++)sum+=speed(r,psi0+h*(i+.5))*h;
 return sum;
}
/** A ring arc from ψ0 to ψ1 (clockwise, under half a turn), as SVG's A command, with the samples path.ts reads it
 *  with (at most 64, about 24 units apart), so the router occupies the very points the lint measures. */
function ringArc(s:{cx:number;cy:number},r:number,psi0:number,psi1:number):FixedPath{
 const at=(psi:number)=>{const p=onRing(s,r,psi);return `${r2(p.x)} ${r2(p.y)}`;};
 const d=`M${at(psi0)} A${r2(RING_X*r)} ${r2(RING_Y*r)} 0 0 1 ${at(psi1)}`,arc=parsePath(d)[0];
 return {d,samples:[arc.from,...arc.kind==='arc'?arc.samples:[]]};
}
export const cycleEngine:Engine=(a,c)=>{
 const view=a.view!,loop=view.loop!,n=loop.length,ring=new Set(loop),centre={cx:0,cy:0};
 // Ring edges: the first forward edge from each member to the next, the closing edge included.
 // viewProblem checks the ring against every edge; one whose ends are not both components (data no parse has checked)
 // leaves a gap here, and the diagram keeps the system layout rather than throwing.
 const edges=forward(a),arcEdges=loop.map((id,i)=>edges.find(x=>x.source===id&&x.target===loop[(i+1)%n]));
 if(arcEdges.some(e=>!e))return {...c.system(a),fallback:'precondition'};
 const angle=(i:number)=>(-90+360*i/n)*Math.PI/180;
 const place=(r:number)=>new Map(loop.map((id,i)=>{const p=onRing(centre,r,angle(i));return [id,{x:Math.round(p.x),y:Math.round(p.y)}];}));
 let R=Math.max(BASE_R,Math.ceil(OUT*n/(2*Math.PI))),points=place(R);
 // A dock: walk the ring from the member's angle, dir 1 clockwise, summing the chords, to the first point at least
 // DOCK units on that is clear of the member's rectangle grown by DOCK_GAP. Steps of at most 8 units first; then back
 // to the last point that was not, and on in steps of at most 1, so the dock is within 1 unit of that first point
 // (the lint's tolerance).
 const at=(q:number)=>onRing(centre,R,q),chord=(p:Point,o:Point)=>Math.hypot(p.x-o.x,p.y-o.y);
 const dock=(id:string,start:number,dir:1|-1)=>{
  const r=nodeRect(points.get(id)!);let q=start,length=0;
  for(const s of [8,1]){
   let p=at(q),k=q,l=length;
   while(length<DOCK||p.x>r.x0-DOCK_GAP&&p.x<r.x1+DOCK_GAP&&p.y>r.y0-DOCK_GAP&&p.y<r.y1+DOCK_GAP){k=q;l=length;const o=p;p=at(q+=dir*s/(RING_X*R));length+=chord(p,o);}
   if(s>1){q=k;length=l;}
  }
  return q;
 };
 // Each member's plan angle, read back from its placed (whole-unit) centre, as the lint reads it.
 const psi=(id:string)=>planAngle(centre,points.get(id)!);
 // Each ring arc's two ends, as plan angles; q1 ≤ q0 when the docks meet.
 const arcs=()=>loop.map((id,i)=>{const to=loop[(i+1)%n];let p1=psi(to);while(p1<=psi(id))p1+=2*Math.PI;return [dock(id,psi(id),1),dock(to,p1,-1)];});
 // The ring grows until its members are spaced and each arc's chord (never longer than the arc) holds its label:
 // renderSvg's labelAnchors draws a label only on a run at least 6 units a character + 32 long. `ends` keeps the arcs
 // of the ring the loop ends on, since the loop tests that ring first.
 let ends:number[][]=[];
 const fits=()=>spaced(points)&&(ends=arcs()).every(([q0,q1],i)=>q1>q0&&chord(at(q1),at(q0))>=arcEdges[i]!.label.length*6+32);
 for(let i=0;!fits()&&i<R_TRIES&&RING_X*(R+R_STEP)<=MAX_ARC_RX;i++)points=place(R+=R_STEP);
 // An unspaced ring, or docks that still meet, keep the system layout. RING_X > RING_Y, so an rx within D21's 1500
 // keeps ry within its 900 (0.7071 · 1500 / 1.2247 = 866).
 if(!spaced(points)||ends.some(([q0,q1])=>q1<=q0)||RING_X*R>MAX_ARC_RX)return {...c.system(a),fallback:'spacing'};
 const scaffold:Scaffold[]=[{kind:'ring',cx:0,cy:0,r:R,width:TRACK}];
 // Off-ring components, nearest the ring first: those with a ring neighbour, then outward through their neighbours.
 const near=new Map(a.nodes.map(x=>[x.id,new Set<string>()]));
 for(const e of a.edges)if(near.has(e.source)&&near.has(e.target)&&e.source!==e.target){near.get(e.source)!.add(e.target);near.get(e.target)!.add(e.source);}
 const depth=new Map(loop.map(id=>[id,0])),theta=new Map(loop.map(id=>[id,psi(id)])),todo=a.nodes.filter(x=>!ring.has(x.id)).map(x=>x.id);
 let nudges=0;
 while(todo.length){
  // The next to place: the first in concept order with a placed neighbour, else the first left.
  const k=Math.max(0,todo.findIndex(id=>[...near.get(id)!].some(m=>depth.has(m)))),id=todo.splice(k,1)[0];
  const placed=[...near.get(id)!].filter(m=>depth.has(m)),from=placed.some(m=>ring.has(m))?placed.filter(m=>ring.has(m)):placed;
  const sx=from.reduce((s,m)=>s+Math.cos(theta.get(m)!),0),sy=from.reduce((s,m)=>s+Math.sin(theta.get(m)!),0);
  const t=!from.length?Math.PI/2:Math.hypot(sx,sy)<1e-9?theta.get(from[0])!:Math.atan2(sy,sx);
  const steps=from.length?1+Math.min(...from.map(m=>depth.get(m)!)):1;
  let r=R+OUT*steps,p:Point;
  // On a 30-unit grid, so two off-ring components never sit a unit or two apart, which would give the router two
  // channels that close (two routes drawn as one line, D34's clearance).
  for(;;){const q=onRing(centre,r,t);p={x:Math.round(q.x/SNAP)*SNAP,y:Math.round(q.y/SNAP)*SNAP};if(spaced(new Map([...points,[id,p]])))break;if(++nudges>NUDGES)return {...c.system(a),fallback:'spacing'};r+=NUDGE;}
  points.set(id,p);depth.set(id,steps);theta.set(id,t);
 }
 const fixed=new Map(ends.map(([q0,q1],i)=>[arcEdges[i]!.id,ringArc(centre,R,q0,q1)]));
 const slots=new Map([...loop.map((id,i)=>[id,`STAGE ${i+1}`] as [string,string]),...viewSlots(a)]);
 return {...frame(points,[],scaffoldExtents(scaffold)),scaffold,fixed,slots,ranks:new Map(loop.map((id,i)=>[id,i]))};
};
