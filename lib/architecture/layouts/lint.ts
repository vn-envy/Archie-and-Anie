import type {Architecture} from '../model.ts';
import type {Geometry} from '../geometry.ts';
import {nodeRect} from '../routing.ts';
import {parsePath} from '../path.ts';
import {RING_X,RING_Y,SIDE,RAIL_WIDTH,TURN} from '../scaffold.ts';
import type {Scaffold} from './types.ts';
import type {Extent} from './shared.ts';
import {forward} from './shared.ts';

/** A scaffold's band as parts the overlap test measures exactly: a screen rectangle, or an annulus r0..r1 in plan units
 *  about (cx, cy) with axis scales sx, sy (the ring's ellipse, or a rail U-turn's circle), clipped to `clip`, each with
 *  its side copy (+6, +4). The runtime frame uses scaffold.ts's coarser boxes; this is the test's own geometry. */
export type BandPart={kind:'rect';x0:number;y0:number;x1:number;y1:number}|{kind:'ring';cx:number;cy:number;sx:number;sy:number;r0:number;r1:number;clip?:Extent};
export function bandParts(s:Scaffold):BandPart[]{
 const parts:BandPart[]=[],h=RAIL_WIDTH/2;
 if(s.kind==='ring')parts.push({kind:'ring',cx:s.cx,cy:s.cy,sx:RING_X,sy:RING_Y,r0:s.r-s.width/2,r1:s.r+s.width/2});
 else{
  for(let i=0;i+1<s.points.length;i+=2){const a=s.points[i],b=s.points[i+1];parts.push({kind:'rect',x0:Math.min(a.x,b.x),y0:a.y-h,x1:Math.max(a.x,b.x),y1:a.y+h});}
  // Each U-turn (scaffold.ts rail()): a quarter turn of radius TURN, a straight drop, and a quarter turn back.
  for(let i=1;i+1<s.points.length;i+=2){
   const at=s.points[i],to=s.points[i+1],out=at.x>=s.points[i-1].x?1:-1,x=at.x+out*TURN,lo=Math.min(at.x,x+out*h),hi=Math.max(at.x,x+out*h);
   parts.push({kind:'ring',cx:at.x,cy:at.y+TURN,sx:1,sy:1,r0:TURN-h,r1:TURN+h,clip:{x0:lo,y0:at.y-h,x1:hi,y1:at.y+TURN}},
    {kind:'rect',x0:x-h,y0:at.y+TURN,x1:x+h,y1:to.y-TURN},
    {kind:'ring',cx:to.x,cy:to.y-TURN,sx:1,sy:1,r0:TURN-h,r1:TURN+h,clip:{x0:lo,y0:to.y-TURN,x1:hi,y1:to.y+h}});
  }
 }
 const shift=(e:Extent)=>({x0:e.x0+SIDE.x,y0:e.y0+SIDE.y,x1:e.x1+SIDE.x,y1:e.y1+SIDE.y});
 return [...parts,...parts.map(p=>p.kind==='rect'?{...p,...shift(p)}:{...p,cx:p.cx+SIDE.x,cy:p.cy+SIDE.y,...(p.clip?{clip:shift(p.clip)}:{})})];
}
/** Whether a screen rectangle meets a band part: for an annulus, whether the rectangle's range of plan radius (its
 *  nearest and farthest points, after clipping) meets r0..r1. */
export function partMeets(p:BandPart,b:Extent):boolean{
 if(p.kind==='rect')return b.x0<p.x1&&b.x1>p.x0&&b.y0<p.y1&&b.y1>p.y0;
 const c=p.clip?{x0:Math.max(b.x0,p.clip.x0),y0:Math.max(b.y0,p.clip.y0),x1:Math.min(b.x1,p.clip.x1),y1:Math.min(b.y1,p.clip.y1)}:b;
 if(c.x0>=c.x1||c.y0>=c.y1)return false;
 const u0=(c.x0-p.cx)/p.sx,u1=(c.x1-p.cx)/p.sx,v0=(c.y0-p.cy)/p.sy,v1=(c.y1-p.cy)/p.sy;
 const near=Math.hypot(u0>0?u0:u1<0?u1:0,v0>0?v0:v1<0?v1:0),far=Math.hypot(Math.max(-u0,u1),Math.max(-v0,v1));
 return near<p.r1&&far>p.r0;
}
/** Exit 3's per-kind checks (plan 3.4), for scripts/check-layouts.ts only: nothing at run time imports this module.
 *  - clockwise (cycle): loop[0]'s screen angle atan2(y − cy, x − cx) is within 1° of −90°; the screen angle strictly
 *    increases round the loop (unwrapped) with a total sweep under 360°; and each member's plan angle
 *    atan2((y − cy)/0.7071, (x − cx)/1.2247) is within 0.5° of −90° + 360°·i/n. The screen angle does not step evenly
 *    on the projected ellipse, so the equal-step test is on the plan angle.
 *  - chronology (process, journey, timeline): every forward edge whose target's rank is not above its source's.
 *  - lanes (journey): every component whose point is not inside its own lane's region, or is inside another's.
 *  - overlaps: two components' rectangles that meet, and an off-ring component on a scaffold band (ring members sit on
 *    the track by design).
 *  - docks: a routed connection that ends within 8 (an arrowhead's height) of a ring arc's end, on the same side of one
 *    component. D34's measure skips two edges that share a component, so a route ending on its own member's arc dock
 *    is this lint's (the 25 Oct verify's C1j: 0.7 apart at af8c926).
 *  - fallback: the engine's, if it gave the system layout instead.
 *  - warnings (the integrator's 23 Oct call 3): groups a kinded view does not draw as their own region, so none is
 *    dropped silently. A process or a journey draws a nested group as part of its top-level group ("crew in
 *    pre_hospital"); a cycle or a timeline draws no group ("crew not drawn"). They are reported, not failed. */
export type KindLint={clockwise?:boolean;chronology:string[];lanes:string[];overlaps:string[];docks:string[];warnings:string[];fallback?:string};
export function kindLint(a:Architecture,g:Geometry):KindLint{
 const view=a.view,out:KindLint={chronology:[],lanes:[],overlaps:[],docks:[],warnings:[],...(g.fallback?{fallback:g.fallback}:{})};
 if(!view)return out;
 const flat=view.kind==='process'||view.kind==='journey';
 // A fallback draws the system layout, which draws every group.
 for(const b of a.boundaries)if(!g.fallback&&(b.parent||!flat))out.warnings.push(flat?`${b.id} in ${b.parent}`:`${b.id} not drawn`);
 const deg=180/Math.PI,ring=g.scaffold?.find(s=>s.kind==='ring');
 if(view.kind==='cycle'){
  const loop=view.loop??[],n=loop.length;
  if(!ring||ring.kind!=='ring'||!loop.length||loop.some(id=>!g.points.has(id)))out.clockwise=false;
  else{
   const screen=loop.map(id=>{const p=g.points.get(id)!;return Math.atan2(p.y-ring.cy,p.x-ring.cx)*deg;});
   const plan=loop.map(id=>{const p=g.points.get(id)!;return Math.atan2((p.y-ring.cy)/RING_Y,(p.x-ring.cx)/RING_X)*deg;});
   const unwrapped=[screen[0]];for(let i=1;i<n;i++){let s=screen[i];while(s<=unwrapped[i-1])s+=360;unwrapped.push(s);}
   const steps=unwrapped.slice(1).every((s,i)=>s>unwrapped[i]&&s-unwrapped[i]<360);
   const near=(x:number,want:number,tol:number)=>Math.abs(((x-want)%360+540)%360-180)<=tol;
   out.clockwise=near(screen[0],-90,1)&&steps&&unwrapped[n-1]-unwrapped[0]<360&&plan.every((p,i)=>near(p,-90+360*i/n,.5));
  }
 }else if(g.ranks)for(const e of forward(a)){
  const s=g.ranks.get(e.source),t=g.ranks.get(e.target);
  if(s===undefined||t===undefined||t<=s)out.chronology.push(`${e.source}→${e.target}`);
 }else out.chronology.push('no ranks');
 if(view.kind==='journey'){
  const top=a.boundaries.filter(b=>!b.parent),box=new Map(g.boxes.map(b=>[b.id,b]));
  const inside=(id:string,laneId:string)=>{const p=g.points.get(id),b=box.get(laneId);return !!p&&!!b&&p.x>b.x&&p.x<b.x+b.w&&p.y>b.y&&p.y<b.y+b.h;};
  for(const lane of top){
   const own=new Set([lane,...a.boundaries.filter(k=>k.parent===lane.id)].flatMap(b=>b.nodeIds));
   if(!box.has(lane.id)){out.lanes.push(`no region for ${lane.id}`);continue;}
   for(const n of a.nodes)if(own.has(n.id)!==inside(n.id,lane.id))out.lanes.push(`${n.id} ${own.has(n.id)?'outside its lane':'inside'} ${lane.id}`);
  }
 }
 const rect=new Map(a.nodes.flatMap(n=>{const p=g.points.get(n.id);return p?[[n.id,nodeRect(p)] as const]:[];}));
 const ids=[...rect.keys()];
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const r=rect.get(ids[i])!,q=rect.get(ids[j])!;if(r.x0<q.x1&&r.x1>q.x0&&r.y0<q.y1&&r.y1>q.y0)out.overlaps.push(`${ids[i]}/${ids[j]}`);}
 for(const n of a.nodes){
  const p=g.points.get(n.id);if(!p)continue;
  // A geometry without routes (an engine's layout alone) has no ends to measure.
  const ends=a.edges.flatMap(e=>{const d=g.paths.get(e.id),s=d?parsePath(d):[],arc=!!g.fixed?.has(e.id);if(!s.length)return [];
   return [...e.source===n.id?[{id:e.id,arc,at:s[0].from}]:[],...e.target===n.id?[{id:e.id,arc,at:s[s.length-1].to}]:[]];});
  for(const r of ends)for(const f of ends)if(!r.arc&&f.arc&&Math.sign(r.at.x-p.x)===Math.sign(f.at.x-p.x)&&Math.abs(r.at.y-f.at.y)<8)out.docks.push(`${r.id} by ${f.id} at ${n.id}`);
 }
 const members=new Set(view.kind==='cycle'?view.loop:[]);
 for(const s of g.scaffold??[]){const parts=bandParts(s);
  for(const [id,r] of rect)if(!members.has(id)&&parts.some(b=>partMeets(b,r)))out.overlaps.push(`${id} on the ${s.kind}`);}
 return out;
}
