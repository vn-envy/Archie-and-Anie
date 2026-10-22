import type {Architecture} from '../model.ts';
import type {Geometry} from '../geometry.ts';
import {nodeRect} from '../routing.ts';
import {RING_X,RING_Y,bandParts,partMeets} from '../scaffold.ts';
import {forward} from './shared.ts';

/** Exit 3's per-kind checks (plan 3.4), for scripts/check-layouts.ts only: nothing at run time imports this module.
 *  - clockwise (cycle): loop[0]'s screen angle atan2(y − cy, x − cx) is within 1° of −90°; the screen angle strictly
 *    increases round the loop (unwrapped) with a total sweep under 360°; and each member's plan angle
 *    atan2((y − cy)/0.7071, (x − cx)/1.2247) is within 0.5° of −90° + 360°·i/n. The screen angle does not step evenly
 *    on the projected ellipse, so the equal-step test is on the plan angle.
 *  - chronology (process, journey, timeline): every forward edge whose target's rank is not above its source's.
 *  - lanes (journey): every component whose point is not inside its own lane's region, or is inside another's.
 *  - overlaps: two components' rectangles that meet, and an off-ring component on a scaffold band (ring members sit on
 *    the track by design).
 *  - fallback: the engine's, if it gave the system layout instead. */
export function kindLint(a:Architecture,g:Geometry):{clockwise?:boolean;chronology:string[];lanes:string[];overlaps:string[];fallback?:string}{
 const view=a.view,out:{clockwise?:boolean;chronology:string[];lanes:string[];overlaps:string[];fallback?:string}={chronology:[],lanes:[],overlaps:[],...(g.fallback?{fallback:g.fallback}:{})};
 if(!view)return out;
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
 const members=new Set(view.kind==='cycle'?view.loop:[]);
 for(const s of g.scaffold??[]){const parts=bandParts(s);
  for(const [id,r] of rect)if(!members.has(id)&&parts.some(b=>partMeets(b,r)))out.overlaps.push(`${id} on the ${s.kind}`);}
 return out;
}
