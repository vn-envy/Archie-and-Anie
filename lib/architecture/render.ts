import type {Architecture,Kind} from './model';
import {routeEdges} from './routing.ts';
import {packetShape,packetRoles,packetLegend} from './shapes.ts';
import {families} from './icon-catalog.ts';
import {nodeArt,artMarkup,type NodeArt} from './node-art.ts';
import {surfaceCopy} from '../studio/copy.ts';
import {pathPoints,parsePath,arcLength,type Seg} from './path.ts';
import {scaffoldMarkup} from './scaffold.ts';
import {layoutView} from './layouts/index.ts';
import type {EngineExtras} from './layouts/types.ts';
import type {Geometry} from './geometry.ts';
export const escapeXml=(s:string)=>s.replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]!));
/** Mono exports repaint every colour as its luminance grey. */
const grey=(hex:string)=>{const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));const shade=Math.round(c[0]*.2126+c[1]*.7152+c[2]*.0722).toString(16).padStart(2,'0');return '#'+shade.repeat(3)};
/** The software family (the icon groups only software diagrams use, the label words that name software, and the
 *  predicate the subtitles and role tooltips below depend on) is defined once, in software.ts, so the renderer, the
 *  IR resolver and honest rendering agree on it. */
import {isSoftwareDiagram} from './software.ts';
import {diagramPalette,componentColorsOf,type ComponentPalette} from './palette.ts';
export type {ComponentPalette} from './palette.ts';
export type RenderOptions={componentPalette?:ComponentPalette;nodePalettes?:Record<string,ComponentPalette>;animated?:boolean;dark?:boolean;mono?:boolean;accent?:string;flowId?:string;speed?:number;transparent?:boolean;positions?:Record<string,{x:number;y:number}>;interactive?:boolean;
 /** Espresso downloads carry a small "Made with Archie & Anie" mark in the corner. */
 badge?:boolean;
 /** Edge paths already routed for this graph and these positions (see edgeRoutes): skips the route search. */
 routes?:Record<string,string>};
export type Layout={points:Map<string,{x:number;y:number}>;boxes:{id:string;label:string;depth:number;x:number;y:number;w:number;h:number}[];width:number;height:number;minX:number;minY:number};
export function systemLayout(a:Architecture,positions?:Record<string,{x:number;y:number}>,o:{cap?:number}={}):Layout{
 if(!a.nodes.length)return {points:new Map<string,{x:number;y:number}>(),boxes:[] as {id:string;label:string;depth:number;x:number;y:number;w:number;h:number}[],width:900,height:560,minX:-450,minY:-280};
 if(positions&&Object.keys(positions).length){
  const original=systemLayout(a),points=new Map(original.points);
  for(const n of a.nodes){const p=positions[n.id];if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y))points.set(n.id,p);}
  const boxes=original.boxes.map(b=>{
   const region=a.boundaries.find(r=>r.id===b.id)!;
   const own=new Set([...region.nodeIds,...a.boundaries.filter(r=>r.parent===b.id).flatMap(r=>r.nodeIds)]);
   const ids=[...own].filter(id=>points.has(id)),before=ids.map(id=>original.points.get(id)!),after=ids.map(id=>points.get(id)!);
   const lo=(ps:{x:number;y:number}[],axis:'x'|'y')=>Math.min(...ps.map(p=>p[axis]));
   const hi=(ps:{x:number;y:number}[],axis:'x'|'y')=>Math.max(...ps.map(p=>p[axis]));
   const box={...b,x:b.x+lo(after,'x')-lo(before,'x'),y:b.y+lo(after,'y')-lo(before,'y'),w:b.w+hi(after,'x')-lo(after,'x')-hi(before,'x')+lo(before,'x'),h:b.h+hi(after,'y')-lo(after,'y')-hi(before,'y')+lo(before,'y')};
   if(a.nodes.some(n=>{const p=points.get(n.id)!;return !own.has(n.id)&&p.x+104>box.x&&p.x-104<box.x+box.w&&p.y+156>box.y&&p.y-126<box.y+box.h;}))throw Error('That position would put an unrelated component inside a boundary. Leave more space between groups.');
   return box;
  });
  for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
   const b=boxes[i],c=boxes[j];if(a.boundaries.find(r=>r.id===b.id)?.parent===c.id||a.boundaries.find(r=>r.id===c.id)?.parent===b.id)continue;
   if(b.x<c.x+c.w&&b.x+b.w>c.x&&b.y<c.y+c.h&&b.y+b.h>c.y)throw Error('Group boundaries need more space. Move the component away from the other group.');
  }
  const ps=[...points.values()],minX=Math.min(...ps.map(p=>p.x-170),...boxes.map(b=>b.x-30)),minY=Math.min(...ps.map(p=>p.y-220),...boxes.map(b=>b.y-30));
  const maxX=Math.max(...ps.map(p=>p.x+170),...boxes.map(b=>b.x+b.w+30)),maxY=Math.max(...ps.map(p=>p.y+210),...boxes.map(b=>b.y+b.h+30));
  return {points,boxes,minX,minY,width:maxX-minX,height:maxY-minY};
 }

 // Condense cycles before ranking so feedback loops cannot cause unbounded layout.
 const adj=new Map(a.nodes.map(n=>[n.id,a.edges.filter(e=>e.source===n.id).map(e=>e.target)]));
 let index=0;const stack:string[]=[];const on=new Set<string>();const idx=new Map<string,number>();const low=new Map<string,number>();const groups:string[][]=[];
 function visit(id:string){idx.set(id,index);low.set(id,index++);stack.push(id);on.add(id);for(const next of adj.get(id)||[]){if(!idx.has(next)){visit(next);low.set(id,Math.min(low.get(id)!,low.get(next)!));}else if(on.has(next))low.set(id,Math.min(low.get(id)!,idx.get(next)!));}if(low.get(id)===idx.get(id)){const g:string[]=[];let v:string;do{v=stack.pop()!;on.delete(v);g.push(v);}while(v!==id);groups.push(g);}}
 a.nodes.forEach(n=>{if(!idx.has(n.id))visit(n.id);});
 const groupOf=new Map<string,number>();groups.forEach((g,i)=>g.forEach(id=>groupOf.set(id,i)));
 const ranks=new Map<number,number>();function rank(g:number):number{if(ranks.has(g))return ranks.get(g)!;const parents=a.edges.filter(e=>groupOf.get(e.target)===g&&groupOf.get(e.source)!==g).map(e=>groupOf.get(e.source)!);const r=parents.length?1+Math.max(...parents.map(rank)):0;ranks.set(g,r);return r;}
 groups.forEach((_,i)=>rank(i));const max=Math.max(...ranks.values());
 const cols=new Map<number,string[]>();a.nodes.forEach(n=>{const r=ranks.get(groupOf.get(n.id)!)!;const c=max>(o.cap??6)?Math.floor(r*(o.cap??6)/(max+1)):r;cols.set(c,[...(cols.get(c)||[]),n.id]);});
 // Rank order alone is arbitrary within a column. Sweep barycentres so neighbours line up and edges stop crossing.
 const ranked=[...cols.entries()].sort((x,y)=>x[0]-y[0]).map(([,ids])=>ids);
 const rankOf=new Map<string,number>();ranked.forEach((ids,i)=>ids.forEach(id=>rankOf.set(id,i)));
 const pos=new Map<string,number>();ranked.forEach(ids=>ids.forEach((id,i)=>pos.set(id,i)));
 const near=new Map<string,string[]>();a.nodes.forEach(n=>near.set(n.id,[]));
 a.edges.forEach(e=>{near.get(e.source)!.push(e.target);near.get(e.target)!.push(e.source);});
 for(let sweep=0;sweep<4;sweep++)for(let i=0;i<ranked.length;i++){
  const forward=sweep%2===0,k=forward?i:ranked.length-1-i,ref=forward?k-1:k+1;
  if(ref<0||ref>=ranked.length)continue;
  const bary=new Map<string,number>();
  for(const id of ranked[k]){const peers=near.get(id)!.filter(m=>rankOf.get(m)===ref);
   bary.set(id,peers.length?peers.reduce((sum,m)=>sum+pos.get(m)!,0)/peers.length:pos.get(id)!);}
  ranked[k]=[...ranked[k]].sort((x,y)=>bary.get(x)!-bary.get(y)!);
  ranked[k].forEach((id,j)=>pos.set(id,j));
 }
 // Placement. Columns are global so a rank still reads left to right, while rows are grouped
 // into bands: one per top-level region, its child regions occupying contiguous row blocks
 // inside it. That is what lets a region be drawn as one clean rectangle around its members.
 // The flat path keeps its original 350 pitch: every existing diagram is tuned against it, and
 // tightening it silently cost five edge labels. Banded diagrams sit closer because regions
 // already separate them.
 const COL=330,ROW=350,BAND_ROW=318,BLOCK_GAP=0.22,BAND_GAP=0.3,LANE_CAP=6;
 // Without regions, keep the original placement: splitting a wide rank into several columns
 // measurably reduces crossings, and every existing diagram is tuned against it. Region layout
 // cannot use it, because a rank split across columns would not sit inside one clean rectangle.
 if(!(a.boundaries||[]).length){
  const flat=new Map<string,{x:number;y:number}>();
  let column=0;ranked.forEach(ids=>{for(let start=0;start<ids.length;start+=3){const group=ids.slice(start,start+3);const col=column++;
   group.forEach((id,row)=>flat.set(id,{x:col*COL,y:(row-(group.length-1)/2)*ROW}));}});
  const fx=[...flat.values()].map(p=>p.x),fy=[...flat.values()].map(p=>p.y);
  const fMinX=Math.min(...fx)-170,fMinY=Math.min(...fy)-220;
  return {points:flat,boxes:[] as {id:string;label:string;depth:number;x:number;y:number;w:number;h:number}[],
   width:Math.max(...fx)-fMinX+170,height:Math.max(...fy)-fMinY+210,minX:fMinX,minY:fMinY};
 }

 const colOf=new Map<string,number>();ranked.forEach((ids,c)=>ids.forEach(id=>colOf.set(id,c)));
 const order=new Map<string,number>();ranked.forEach(ids=>ids.forEach((id,i)=>order.set(id,i)));
 const parentOf=new Map<string,string>();for(const b of a.boundaries||[])for(const id of b.nodeIds)parentOf.set(id,b.id);
 const byId=new Map((a.boundaries||[]).map(b=>[b.id,b]));
 const rootOf=(id:string)=>{const b=byId.get(parentOf.get(id)||'');return b?(b.parent||b.id):'';};
 const childOf=(id:string)=>{const b=byId.get(parentOf.get(id)||'');return b&&b.parent?b.id:'';};
 // Bands in first-appearance order, ungrouped components first.
 const bandIds:string[]=[''];for(const n of a.nodes){const r=rootOf(n.id);if(r&&!bandIds.includes(r))bandIds.push(r);}
 const rows=new Map<string,number>(),lane=new Map<string,number>();
 const span=new Map<string,{top:number;height:number}>();
 const blockKeyOf=(id:string)=>rootOf(id)+'\u0000'+childOf(id);
 const regions:{id:string;label:string;depth:number;c0:number;c1:number;r0:number;r1:number}[]=[];
 let cursor=0;
 for(const band of bandIds){
  const members=a.nodes.filter(n=>rootOf(n.id)===band).map(n=>n.id);
  if(!members.length)continue;
  // Bands stack vertically, so rows are the scarce dimension and lanes are nearly free. Stack a
  // rank's members only as far as it takes to keep the band within LANE_CAP lanes; otherwise a
  // two-component region becomes a tall thin box with the rest of the canvas empty beside it.
  const slots=new Map<string,number>();
  for(const id of members){const k=childOf(id)+'\u0000'+colOf.get(id);slots.set(k,(slots.get(k)||0)+1);}
  const lanesAt=(h:number)=>[...slots.values()].reduce((sum,v)=>sum+Math.ceil(v/h),0);
  let tall=1;while(tall<3&&lanesAt(tall)>LANE_CAP)tall++;
  const bandTop=cursor;let bandBottom=cursor,nextLane=0;
  const blocks:string[]=[''];for(const id of members){const c=childOf(id);if(c&&!blocks.includes(c))blocks.push(c);}
  for(const block of blocks){
   const inBlock=members.filter(id=>childOf(id)===block);
   if(!inBlock.length)continue;
   const blockTop=cursor;let tallest=0;const used:number[]=[];const inThis:string[]=[];
   for(const c of [...new Set(inBlock.map(id=>colOf.get(id)!))].sort((x,y)=>x-y)){
    const here=inBlock.filter(id=>colOf.get(id)===c).sort((x,y)=>order.get(x)!-order.get(y)!);
    for(let start=0;start<here.length;start+=tall){
     const chunk=here.slice(start,start+tall),at=nextLane++;
     chunk.forEach((id,i)=>{rows.set(id,blockTop+i);lane.set(id,at);inThis.push(id);});
     tallest=Math.max(tallest,chunk.length);used.push(at);
    }
   }
   span.set(blockKeyOf(inThis[0]),{top:blockTop,height:tallest});
   if(block) regions.push({id:block,label:byId.get(block)!.label,depth:1,c0:Math.min(...used),c1:Math.max(...used),r0:blockTop,r1:blockTop+tallest-1});
   bandBottom=blockTop+tallest-1;cursor=blockTop+tallest+(block?BLOCK_GAP:0);
  }
  if(band){const cs=members.map(id=>lane.get(id)!);
   regions.push({id:band,label:byId.get(band)!.label,depth:0,c0:Math.min(...cs),c1:Math.max(...cs),r0:bandTop,r1:bandBottom});}
  cursor+=BAND_GAP;
 }
 // The barycentre sweep above ran on the flat layout, before banding existed, so the ordering it
 // produced no longer matches where anything actually sits. Re-sweep against real rows: within one
 // lane of one block, put each component nearest the average row of what it connects to.
 const cells=new Map<string,string[]>();
 for(const n of a.nodes){const k=blockKeyOf(n.id)+'\u0000'+lane.get(n.id);cells.set(k,[...(cells.get(k)||[]),n.id]);}
 for(let sweep=0;sweep<6;sweep++)for(const [key,ids] of cells){
  const block=span.get(key.slice(0,key.lastIndexOf('\u0000')));
  if(!block)continue;
  const pull=new Map(ids.map(id=>{
   const peers=near.get(id)!.filter(m=>rows.has(m));
   return [id,peers.length?peers.reduce((sum,m)=>sum+rows.get(m)!,0)/peers.length:rows.get(id)!];
  }));
  // Every row the block owns is available, so a lone component can drop towards what it connects
  // to instead of being pinned to the top of its band.
  const free=new Set(Array.from({length:block.height},(_,i)=>block.top+i));
  for(const id of [...ids].sort((x,y)=>pull.get(x)!-pull.get(y)!)){
   let best=block.top,gap=Infinity;
   for(const row of free){const d=Math.abs(row-pull.get(id)!);if(d<gap){gap=d;best=row;}}
   free.delete(best);rows.set(id,best);
  }
 }
 // Lane order inside a band came from the flat barycentre sweep, which ran before banding existed —
 // the same staleness the row sweep above fixes, on the other axis. Sweep it hierarchically: lanes
 // move within their block and blocks move within their band, so a child region stays one
 // contiguous rectangle however far its lanes travel.
 for(let sweep=0;sweep<6;sweep++)for(const band of bandIds){
  const members=a.nodes.filter(n=>rootOf(n.id)===band&&lane.has(n.id)).map(n=>n.id);
  if(members.length<2)continue;
  const inLane=new Map<number,string[]>();
  for(const id of members)inLane.set(lane.get(id)!,[...(inLane.get(lane.get(id)!)||[]),id]);
  const bary=(ids:string[])=>{const peers=ids.flatMap(id=>near.get(id)!).filter(m=>lane.has(m));
   return peers.length?peers.reduce((sum,m)=>sum+lane.get(m)!,0)/peers.length:lane.get(ids[0])!;};
  const grouped=new Map<string,number[]>();
  for(const [at,ids] of inLane){const k=childOf(ids[0]);grouped.set(k,[...(grouped.get(k)||[]),at]);}
  const ordered=[...grouped.values()].map(lanes=>{
   const sorted=[...lanes].sort((x,y)=>bary(inLane.get(x)!)-bary(inLane.get(y)!));
   return {sorted,pull:sorted.reduce((sum,at)=>sum+bary(inLane.get(at)!),0)/sorted.length};
  }).sort((x,y)=>x.pull-y.pull);
  let at=0;for(const blk of ordered)for(const was of blk.sorted){for(const id of inLane.get(was)!)lane.set(id,at);at++;}
 }
 // Close up every column and row nothing stands in. The sweep above leaves gaps behind, and a
 // region stretched across empty positions is mostly air.
 const squash=(vals:number[])=>{const u=[...new Set(vals)].sort((x,y)=>x-y);return new Map(u.map((v,i)=>[v,i]));};
 const dense=squash([...lane.values()]);for(const [id,v] of lane)lane.set(id,dense.get(v)!);
 // Compact rows inside each band, then restack the bands with the gap intact. Squashing across
 // bands would flatten that gap and leave an outsider's caption lying on a region border.
 let floorAt=0;
 for(const band of bandIds){
  const ids=a.nodes.filter(n=>rootOf(n.id)===band).map(n=>n.id).filter(id=>rows.has(id));
  if(!ids.length)continue;
  // Compact inside each block, then restack the blocks with BLOCK_GAP intact — for the same reason
  // the bands keep theirs. Squashing straight across the band flattens the gap between two sibling
  // regions, and their plinths then overlap at the corner.
  const firstRow=(block:string)=>Math.min(...ids.filter(id=>childOf(id)===block).map(id=>rows.get(id)!));
  const blocks=[...new Set(ids.map(id=>childOf(id)))].sort((x,y)=>firstRow(x)-firstRow(y));
  let at=floorAt;
  for(const block of blocks){
   const mine=ids.filter(id=>childOf(id)===block);
   const inBlock=squash(mine.map(id=>rows.get(id)!));
   mine.forEach(id=>rows.set(id,at+inBlock.get(rows.get(id)!)!));
   at+=inBlock.size+(block?BLOCK_GAP:0);
  }
  floorAt=at+BAND_GAP;
 }
 // Bands are laid out independently, so a two-component region hugs the left edge while the widest
 // band fills the canvas — a staircase with half the frame empty. Centre each band on the widest one,
 // in whole lanes so the routing channels stay aligned. Long edges between bands then travel through
 // the middle of the diagram rather than around one side of it.
 const spanOf=(band:string)=>{const ids=a.nodes.filter(n=>rootOf(n.id)===band&&lane.has(n.id));
  return ids.length?Math.max(...ids.map(n=>lane.get(n.id)!))+1:0;};
 const widest=Math.max(...bandIds.map(spanOf));
 for(const band of bandIds){
  const ids=a.nodes.filter(n=>rootOf(n.id)===band&&lane.has(n.id)).map(n=>n.id);
  const shift=Math.round((widest-spanOf(band))/2);
  if(ids.length&&shift)ids.forEach(id=>lane.set(id,lane.get(id)!+shift));
 }
 // A region is sized from where its members actually ended up, not from the rows its block reserved.
 for(const r of regions){
  const own=new Set(byId.get(r.id)!.nodeIds);
  for(const kid of (a.boundaries||[]).filter(b=>b.parent===r.id))kid.nodeIds.forEach(id=>own.add(id));
  const mine=[...own].filter(id=>lane.has(id));
  if(!mine.length)continue;
  r.c0=Math.min(...mine.map(id=>lane.get(id)!));r.c1=Math.max(...mine.map(id=>lane.get(id)!));
  r.r0=Math.min(...mine.map(id=>rows.get(id)!));r.r1=Math.max(...mine.map(id=>rows.get(id)!));
 }
 const points=new Map<string,{x:number;y:number}>();
 a.nodes.forEach(n=>points.set(n.id,{x:(lane.get(n.id)??0)*COL,y:(rows.get(n.id)??0)*BAND_ROW}));
 // A region is only drawn when it truly encloses its own members and nothing else.
 const boxes=regions.map(r=>{
  const pad=r.depth?34:56,top=r.depth?70:84;
  const x=r.c0*COL-165-pad,y=r.r0*BAND_ROW-118-top,w=(r.c1-r.c0)*COL+330+pad*2,h=(r.r1-r.r0)*BAND_ROW+250+top+pad;
  return {id:r.id,label:r.label,depth:r.depth,x,y,w,h};
 }).sort((x,y)=>x.depth-y.depth).filter(box=>{
  const own=new Set((byId.get(box.id)!.nodeIds));
  const kids=(a.boundaries||[]).filter(b=>b.parent===box.id).flatMap(b=>b.nodeIds);
  kids.forEach(id=>own.add(id));
  // A component is more than its centre: its icon and caption must clear the region too, or an
  // outsider's label ends up sitting on the border.
  return !a.nodes.some(n=>{if(own.has(n.id))return false;const p=points.get(n.id)!;
   return p.x+104>box.x&&p.x-104<box.x+box.w&&p.y+156>box.y&&p.y-126<box.y+box.h;});
 });
 const xs=[...points.values()].map(p=>p.x),ys=[...points.values()].map(p=>p.y);
 let minX=Math.min(...xs)-170,minY=Math.min(...ys)-220;
 let maxX=Math.max(...xs)+170,maxY=Math.max(...ys)+210;
 for(const b of boxes){minX=Math.min(minX,b.x-30);minY=Math.min(minY,b.y-30);maxX=Math.max(maxX,b.x+b.w+30);maxY=Math.max(maxY,b.y+b.h+30);}
 return {points,boxes,width:maxX-minX,height:maxY-minY,minX,minY};
}
/** The layout every caller uses. A diagram with a kinded view (Architecture.view) goes to its engine
 *  (layouts/index.ts), which ignores hand-placed positions (D20); every other diagram gets systemLayout, today's code. */
export function layout(a:Architecture,positions?:Record<string,{x:number;y:number}>):Layout&EngineExtras{
 return a.view?layoutView(a,{system:systemLayout}):systemLayout(a,positions);
}
/** Shortens to `max` characters on a word boundary where possible, always with an ellipsis, never mid-cut. */
function clip(text:string,max:number){if(text.length<=max)return text;const cut=text.slice(0,max-1),space=cut.lastIndexOf(' ');return (space>max*.6?cut.slice(0,space):cut).replace(/[\s.,;:·-]+$/,'')+'…';}
function lines(text:string,max=21){const words=text.split(/\s+/),out:string[]=[''];for(const word of words){const last=out.length-1;if((out[last]+' '+word).trim().length>max&&out[last])out.push(word);else out[last]+=(out[last]?' ':'')+word;}if(out.length>3)out[2]=out[2].replace(/[.,;:]$/,'')+'…';return out.slice(0,3);}
export type Placed={cx:number;cy:number;w:number;h:number};
export const hits=(a:Placed,b:Placed)=>Math.abs(a.cx-b.cx)<(a.w+b.w)/2&&Math.abs(a.cy-b.cy)<(a.h+b.h)/2;
// Candidates along every run long enough to hold the plate, longest run first, so a blocked
// midpoint can slide along its own edge before the label is given up entirely.
// A route with a ring arc (D21) offers the arc's midpoint alone, with the arc's drawn length as its run; a route
// without one is read as before.
export function labelAnchors(d:string,text:string){
 if(!text)return [];const width=text.length*6+14,out:{x:number;y:number;width:number;len:number}[]=[];
 if(d.includes('A')){const s=parsePath(d).find((x):x is Extract<Seg,{kind:'arc'}>=>x.kind==='arc')!,m=s.samples[s.samples.length/2-1],len=arcLength(s);
  return len<width+18?out:[{x:m.x,y:m.y,width,len}];}
 const pts=pathPoints(d);
 for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],len=Math.abs(b.x-a.x)+Math.abs(b.y-a.y);
  if(len<width+18)continue;
  for(const at of [0.5,0.34,0.66])out.push({x:a.x+(b.x-a.x)*at,y:a.y+(b.y-a.y)*at,width,len});}
 return out.sort((p,q)=>q.len-p.len);}
// Theme, playback speed and export format do not change geometry. Cache per immutable
// graph so these controls do not repeat the visibility-grid search for every edge.
// A kinded view ignores positions (D20), so it drops them first and stays cached; its engine's extras (fixed paths, the
// scaffold, ranks) go to the router. geometry.ts exports this as geometry().
const geometryCache=new WeakMap<Architecture,Geometry>();
export function geometryFor(a:Architecture,positions?:RenderOptions['positions'],routes?:RenderOptions['routes']):Geometry{
 if(a.view)positions=undefined;
 const make=()=>{const geometry=layout(a,positions),routeStats={fallbacks:[] as string[],relaxed:[] as string[]};return {...geometry,routeStats,paths:routes?new Map(a.edges.map(e=>[e.id,routes[e.id]||''])):routeEdges(a,geometry.points,routeStats,undefined,geometry)};};
 if(routes||positions&&Object.keys(positions).length)return make();
 let value=geometryCache.get(a);if(!value)geometryCache.set(a,value=make());return value;}
/** The routed path of every edge, so a page rendered elsewhere (a published share) can skip routing. */
export const edgeRoutes=(a:Architecture,positions?:RenderOptions['positions'])=>Object.fromEntries(geometryFor(a,positions).paths);
export function animationDuration(a:Architecture,o:RenderOptions={}){const flow=a.flows.find(f=>f.id===o.flowId)||[...a.flows].sort((x,y)=>y.edgeIds.length-x.edgeIds.length)[0];return Math.max(6,(flow?.edgeIds.length||0)*2.6+1)/(o.speed||1);}
export function renderSvg(a:Architecture,o:RenderOptions={}){
 const geometry=geometryFor(a,o.positions,o.routes);
 const {points,boxes,paths,routeStats}=geometry;
 // Reserve labels before sizing the canvas: return paths can extend beyond the node layout.
 const taken:Placed[]=boxes.map(b=>({cx:b.x+20+b.label.length*3.4,cy:b.y+19,w:b.label.length*6.8+40,h:30}));
 taken.push(...a.nodes.flatMap(n=>{const p=points.get(n.id)!,rows=lines(n.label).length;
  return [{cx:p.x,cy:p.y-4,w:136,h:128},{cx:p.x,cy:p.y+96+(rows-1)*9,w:206,h:46+(rows-1)*18}];}));
 // A rail's tick labels (scaffold.ts) are text too, so an edge label keeps off them.
 for(const s of geometry.scaffold??[])if(s.kind==='rail')for(const t of s.ticks)if(t.label)taken.push({cx:t.x,cy:t.y+42,w:t.label.length*7+16,h:18});
 const labels=new Map<string,ReturnType<typeof labelAnchors>[number]>();
 // Where an engine drew a kinded view (it gives ranks), a label lies wholly inside a region or wholly clear of it, never
 // across its border (a journey's labels sit inside a lane: the integrator's 23 Oct call 3). Without a view, or where
 // the engine fell back to the system layout, placement is today's. An engine's regions are full-width bands
 // (layouts/shared.ts laned), so the test is against their edge lines: the label (18 tall) keeps 15 across and 10 down
 // from its nearer border line, which clears the region's side copy (6 across, 4 down).
 for(const e of a.edges){const at=labelAnchors(paths.get(e.id)||'',e.label).find(c=>!taken.some(t=>hits({cx:c.x,cy:c.y,w:c.width+10,h:22},t))&&!(geometry.ranks&&boxes.some(b=>Math.abs(Math.abs(c.x-b.x-b.w/2)-b.w/2)<c.width/2+15||Math.abs(Math.abs(c.y-b.y-b.h/2)-b.h/2)<19)));if(at){labels.set(e.id,at);taken.push({cx:at.x,cy:at.y,w:at.width+10,h:22});}}
 let minX=geometry.minX,minY=geometry.minY,maxX=minX+geometry.width,maxY=minY+geometry.height;
 // Editor framing fits actual artwork and route bounds, without export legend/callout gutters.
 if(o.interactive&&a.nodes.length){const ps=[...points.values()];minX=Math.min(...ps.map(p=>p.x-132),...boxes.map(b=>b.x-24));maxX=Math.max(...ps.map(p=>p.x+132),...boxes.map(b=>b.x+b.w+30));minY=Math.min(...ps.map(p=>p.y-104),...boxes.map(b=>b.y-24));maxY=Math.max(...ps.map(p=>p.y+172),...boxes.map(b=>b.y+b.h+28));}
 for(const d of paths.values())for(const p of pathPoints(d)){minX=Math.min(minX,p.x-24);maxX=Math.max(maxX,p.x+24);minY=Math.min(minY,p.y-24);maxY=Math.max(maxY,p.y+24);}
 for(const at of labels.values()){minX=Math.min(minX,at.x-at.width/2-24);maxX=Math.max(maxX,at.x+at.width/2+24);minY=Math.min(minY,at.y-35);maxY=Math.max(maxY,at.y+35);}
 const width=maxX-minX,baseHeight=maxY-minY;
 // Advertise only what the image contains. Packets exist solely in the animation, so a static
 // export that lists four packet shapes is describing something the viewer cannot see.
 // What each node is drawn with (node-art.ts): its library icon, or one of the diagram's kit shapes.
 const arts=new Map<string,NodeArt>(a.nodes.map(n=>[n.id,nodeArt(n,a)]));
 const shownFamilies=Object.entries(families).filter(([id])=>a.nodes.some(n=>arts.get(n.id)!.family===id));
 // A diagram with no software in it (a lesson, a life cycle, a kitchen) gets no software vocabulary: a node that
 // could only be called a generic service loses that subtitle. The role legend's words fit any subject, so it stays.
 const software=isSoftwareDiagram(a);
 // Honest rendering (D3): a diagram marked subject 'general' describes no software at all. No node carries a
 // catalogue subtitle or a role in its tooltip, there is no role legend, and the boundary and footer words are
 // neutral (lib/studio/copy.ts). The mark is data on the diagram; without it every byte above is today's.
 const general=a.subject==='general',words=surfaceCopy(a.subject);
 const shownPackets=packetLegend(a,!!o.animated);
 const legendCols=Math.max(1,Math.floor((width-48)/235));const packetCols=Math.min(4,legendCols);
 const familyRows=Math.ceil(shownFamilies.length/legendCols),packetRows=Math.ceil(shownPackets.length/packetCols);
 const height=baseHeight+(o.interactive?0:familyRows*24+(packetRows?packetRows*24+12:0)+33);
 const dark=!!o.dark,palette=o.componentPalette||`${o.mono?'mono-':''}${dark?'dark':'light'}` as ComponentPalette,tokens=diagramPalette(dark,palette);
 const bg=tokens.background,fg=tokens.ink,muted=tokens.muted,edge=tokens.accent,top=tokens.surface;
 const nodeColors=(id:string)=>componentColorsOf(arts.get(id)!.family,o.nodePalettes?.[id]||palette);
 const packetColors=(id:string)=>{const c=nodeColors(id);return {fill:c.primary,stroke:c.rim}};
 // Safari ignores stroke="context-stroke", so each edge colour gets its own arrowhead. The id names the colour as
 // it is finally painted (mono greys included), so diagrams sharing a page can never borrow a wrong-coloured one.
 const arrowId=(c:string)=>`arrow-${(o.mono?c.replace(/#[0-9a-f]{6}\b/gi,grey):c).replace(/[^a-z0-9]/gi,'')}`;
 const flow=a.flows.find(f=>f.id===o.flowId)||[...a.flows].sort((x,y)=>y.edgeIds.length-x.edgeIds.length)[0];const selected=flow?.edgeIds||[];const duration=animationDuration(a,o);const animated=!!o.animated;const frame=selected.length+.4;
 const parts=[`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${minX} ${minY} ${width} ${height}" width="${Math.ceil(width)}" height="${Math.ceil(height)}" role="${o.interactive?'group':'img'}" aria-labelledby="diagram-title diagram-desc" data-surface="${bg}" style="max-width:100%;height:auto;--diagram-accent:${tokens.accent}"><title id="diagram-title">${escapeXml(a.title)}</title><desc id="diagram-desc">${escapeXml(a.summary)} ${a.edges.map(e=>escapeXml(`${a.nodes.find(n=>n.id===e.source)?.label} → ${a.nodes.find(n=>n.id===e.target)?.label}: ${e.label}.`)).join(' ')}</desc>`,
 `<defs>${[...new Map(a.edges.map(e=>{const c=nodeColors(e.target).primary;return [arrowId(c),c];}))].map(([id,c])=>`<marker id="${id}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 8 4 0 8" fill="none" stroke="${c}" stroke-width="1.4"/></marker>`).join('')}<pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="${tokens.dots}"/></pattern></defs><style>text{font-family:'IBM Plex Sans',Inter,Arial,sans-serif}.aa-mono{font-family:'IBM Plex Mono','SF Mono',Menlo,Consolas,monospace}.aa-packet{opacity:0}@media(prefers-reduced-motion:reduce){.aa-packet,.aa-active{display:none}}</style>`];
 if(!o.transparent)parts.push(`<rect x="${minX}" y="${minY}" width="${width}" height="${height}" fill="${bg}"/><rect x="${minX}" y="${minY}" width="${width}" height="${height}" fill="url(#dots)"/>`);
 // The engine's scaffold (a cycle's track, a timeline's rail) lies on the dots and under the regions.
 if(geometry.scaffold?.length)parts.push(scaffoldMarkup(geometry.scaffold,tokens,{mono:!!o.mono,esc:escapeXml}));
 // Region surfaces preserve the layout's reserved header and nesting geometry.
 // Boundaries share the chosen component palette.
 for(const box of boxes){
  const face=tokens.boundary;
  const side=tokens.boundarySide,line=tokens.boundaryLine;
  const tag=tokens.accent;
  parts.push(`<g data-region="${escapeXml(box.id)}" data-depth="${box.depth}">`+
   `<title>${escapeXml(box.label)} · ${box.depth?words.nestedBoundary:words.boundary}</title>`+
   `<rect x="${box.x+6}" y="${box.y+4}" width="${box.w}" height="${box.h}" rx="18" fill="${side}"/>`+
   `<rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="18" fill="${face}" stroke="${line}" stroke-width="${box.depth?2:2.5}"${box.depth?' stroke-dasharray="8 4"':''}/>`+
   `<path d="M${box.x+1} ${box.y+34}h${box.w-2}" stroke="${line}" stroke-width="1" stroke-opacity=".65"/>`+
   `<text class="aa-mono" x="${box.x+20}" y="${box.y+23}" font-size="10.5" font-weight="600" letter-spacing="1.4" fill="${tag}">${escapeXml(box.label.toUpperCase())}</text></g>`);
 }
 a.edges.forEach(e=>{if(o.interactive)parts.push(`<path data-edge="${escapeXml(e.id)}" d="${paths.get(e.id)}" fill="none" stroke="transparent" stroke-width="22" pointer-events="stroke" tabindex="0" role="button" aria-label="Connection: ${escapeXml(e.label)}"/>`);parts.push(`<path data-edge="${escapeXml(e.id)}" id="edge-${escapeXml(e.id)}"${routeStats.fallbacks.includes(e.id)?' data-fallback="1"':''} d="${paths.get(e.id)}" fill="none" stroke="${nodeColors(e.target).primary}" style="--node-accent:${nodeColors(e.target).primary}" stroke-opacity=".6" stroke-width="1.6" ${e.inferred?'stroke-dasharray="5 5"':''} marker-end="url(#${arrowId(nodeColors(e.target).primary)})"><title>${escapeXml(e.label)}${e.inferred?' (inferred)':''}</title></path>`);});
 // Node captions are reserved first; an edge label that cannot find clear space keeps its tooltip.
 // Region name tags are reserved too, so an edge label cannot land on one.
 a.edges.forEach(e=>{
  const at=labels.get(e.id);if(!at)return;
  parts.push(`<g data-edge-label="${escapeXml(e.id)}" style="--node-accent:${nodeColors(e.target).primary}">${o.transparent?'':`<rect x="${at.x-at.width/2}" y="${at.y-9}" width="${at.width}" height="18" rx="4" fill="${bg}"/>`}<text class="aa-mono" x="${at.x}" y="${at.y+3.5}" text-anchor="middle" font-size="10" fill="${nodeColors(e.target).primary}">${escapeXml(e.label)}</text></g>`);});
 a.nodes.forEach(n=>{const p=points.get(n.id)!,art=arts.get(n.id)!,kind=art.key,palette=o.nodePalettes?.[n.id]||o.componentPalette||`${o.mono?'mono-':''}${dark?'dark':'light'}`,iconDark=palette.endsWith('dark'),iconMono=palette.startsWith('mono'),colors=componentColorsOf(art.family,palette),role={label:art.label,color:colors.primary},generic=general||!software&&kind==='service',slot=geometry.slots?.get(n.id);parts.push(`<g data-node="${escapeXml(n.id)}" data-kind="${n.kind}" data-icon="${kind}" style="--node-accent:${colors.primary}" transform="translate(${p.x} ${p.y})"${o.interactive?` tabindex="0" role="button" aria-label="Component: ${escapeXml(n.label)}"`:''}>${o.interactive?'<rect class="node-hit" x="-108" y="-78" width="216" height="234" rx="18" fill="transparent" stroke="transparent" stroke-width="2"/>':''}<title>${escapeXml(n.description)}${generic?'':` · ${escapeXml(role.label)}`}</title>${artMarkup(art,{dark:iconDark,active:false,animated,speed:o.speed,mono:iconMono})}<text x="0" y="87" text-anchor="middle" font-size="17" font-weight="600" fill="${colors.ink}">${lines(n.label).map((l,j)=>`<tspan x="0" dy="${j?18:0}">${escapeXml(l)}</tspan>`).join('')}</text>${slot!==undefined?`<text class="aa-mono" data-slot="1" x="0" y="${111+(lines(n.label).length-1)*18}" text-anchor="middle" font-size="9.5" font-weight="500" letter-spacing="1.2" fill="${role.color}">${escapeXml(slot)}</text>`:generic?'':`<text class="aa-mono" x="0" y="${111+(lines(n.label).length-1)*18}" text-anchor="middle" font-size="9.5" font-weight="500" letter-spacing="1.2" fill="${role.color}">${escapeXml((kind==='dataset'?'Dataset':role.label).toUpperCase())}</text>`}</g>`);});
 if(animated){selected.forEach((id,i)=>{
  const path=paths.get(id),e=a.edges.find(e=>e.id===id);if(!path||!e)return;
  const n=a.nodes.find(n=>n.id===e.target)!,p=points.get(n.id)!,art=arts.get(n.id)!,palette=o.nodePalettes?.[n.id]||o.componentPalette||`${o.mono?'mono-':''}${dark?'dark':'light'}`,iconDark=palette.endsWith('dark'),iconMono=palette.startsWith('mono'),colors=componentColorsOf(art.family,palette),accent=colors.primary;
  const start=(i+.015)/frame,arrival=(i+.48)/frame,lit=(i+.54)/frame,depart=(i+.91)/frame,end=(i+1)/frame;
  const times=`0;${start};${arrival};${depart};${end};1`;
  parts.push(`<g class="aa-packet" data-packet-kind="${e.kind}">${packetShape(e.kind,packetColors(e.target),e.carries)}<animate attributeName="opacity" values="0;1;1;1;0;0" keyTimes="${times}" dur="${duration}s" repeatCount="indefinite"/><animateMotion dur="${duration}s" repeatCount="indefinite" path="${path}" keyPoints="0;0;1;1;1;1" keyTimes="${times}" calcMode="${e.carries?'spline" keySplines="0 0 1 1;.42 0 .58 1;0 0 1 1;0 0 1 1;0 0 1 1':'linear'}"/></g>`);
  const pulse=`<animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;${arrival};${lit};${depart};${end};1" dur="${duration}s" repeatCount="indefinite"/>`;
  parts.push(`<g class="aa-active" data-active-node="${escapeXml(n.id)}" pointer-events="none" opacity="0" transform="translate(${p.x} ${p.y})">${pulse}${artMarkup(art,{dark:iconDark,active:true,animated:true,speed:o.speed,mono:iconMono})}</g>`);
  const copy=lines(n.description,34);
  parts.push(`<g class="aa-active aa-callout" data-callout="${escapeXml(n.id)}" opacity="0" transform="translate(${p.x} ${p.y-195})" pointer-events="none">${pulse}<rect x="-126" y="0" width="252" height="116" rx="12" fill="${top}" stroke="${accent}" stroke-opacity=".45"/><path d="M-7 116 0 124 7 116" fill="${top}" stroke="${accent}" stroke-opacity=".45"/><circle cx="-108" cy="21" r="3" fill="${accent}"/><text class="aa-mono" x="-96" y="25" font-size="10" font-weight="500" letter-spacing=".6" fill="${accent}">${String(i+1).padStart(2,'0')} · ${escapeXml(clip(e.label,28))}</text><text x="-108" y="48" font-size="13" font-weight="600" fill="${fg}">${escapeXml(clip(n.label,30))}</text><text x="-108" y="69" font-size="12" fill="${muted}">${copy.map((l,j)=>`<tspan x="-108" dy="${j?16:0}">${escapeXml(l)}</tspan>`).join('')}</text></g>`);
 });}
 const legendY=minY+baseHeight+8;
 // The legend's room stays reserved, so a general diagram keeps the frame (and the badge's corner) it would have had.
 if(!o.interactive&&!general){parts.push(`<g aria-label="Component and flow legend"><text class="aa-mono" x="${minX+24}" y="${legendY-12}" font-size="10" fill="${muted}" letter-spacing="1.4">COMPONENT ROLES</text>`);
 shownFamilies.forEach(([kind,role],i)=>{const x=minX+24+(i%legendCols)*235,y=legendY+Math.floor(i/legendCols)*24;parts.push(`<circle cx="${x+4}" cy="${y}" r="4" fill="${tokens.mono?tokens.ink:palette.endsWith('dark')?role.dark:role.color}"/><text x="${x+16}" y="${y+4}" font-size="12" fill="${fg}">${escapeXml(role.label)}</text>`);});
 const packetY=legendY+familyRows*24+12;
 shownPackets.forEach(([kind,role],i)=>{const x=minX+24+(i%packetCols)*(width-48)/packetCols,y=packetY+Math.floor(i/packetCols)*24;parts.push(`<g transform="translate(${x+6} ${y})">${packetShape(kind as keyof typeof packetRoles,{fill:tokens.mono?tokens.ink:role.color,stroke:tokens.packetRim})}</g><text x="${x+20}" y="${y+4}" font-size="10" fill="${muted}">${escapeXml(role.label)}</text>`);});parts.push('</g>');}
 if(o.badge){const bx=minX+width-20,by=minY+height-20,ink=o.dark?'#f3f5f8':'#282a35',chip=o.dark?'#1f2130':'#ffffff';parts.push(`<g data-badge="archie-anie" font-family="Inter,Arial,sans-serif"><rect x="${bx-232}" y="${by-34}" width="232" height="34" rx="17" fill="${chip}" fill-opacity=".92" stroke="#b49aef" stroke-opacity=".55"/><circle cx="${bx-213}" cy="${by-17}" r="5" fill="#8060c9"/><text x="${bx-200}" y="${by-12}" font-size="13" fill="${ink}">Made with <tspan font-weight="700">Archie &amp; Anie</tspan></text></g>`);}
 parts.push('</svg>');const svg=parts.join('');
 // Resolve colours in the exported vector itself so PNG, embeds and print share the same palette.
 return o.mono?svg.replace(/#[0-9a-f]{6}\b/gi,grey):svg;
}
export function renderHtml(a:Architecture,o:RenderOptions={}){
 const svg=renderSvg(a,{...o,animated:true,interactive:false}),colors=diagramPalette(!!o.dark,o.componentPalette||`${o.mono?'mono-':''}${o.dark?'dark':'light'}` as ComponentPalette);
 return `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeXml(a.title)}</title><style>html,body{margin:0;background:${colors.background};font-family:Arial,sans-serif;color:${colors.ink}}main{max-width:1400px;margin:auto}svg{display:block;width:100%;height:auto}footer{display:flex;align-items:center;justify-content:space-between;padding:14px 24px;gap:16px;font-size:14px}button{font:inherit;color:inherit;background:transparent;border:1px solid ${colors.muted};border-radius:7px;padding:8px 16px;cursor:pointer}@media(prefers-reduced-motion:reduce){.aa-packet{display:none}}</style></head><body><main>${svg}<footer><span>${escapeXml(a.title)} · ${escapeXml(a.flows.find(f=>f.id===o.flowId)?.label||[...a.flows].sort((x,y)=>y.edgeIds.length-x.edgeIds.length)[0]?.label||surfaceCopy(a.subject).footerFallback)}</span><button id="play" aria-pressed="false">Pause animation</button></footer></main><script>const svg=document.querySelector('svg'),b=document.getElementById('play');let visible=true;const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');let paused=motionPreference.matches;motionPreference.addEventListener('change',()=>{if(motionPreference.matches)paused=true;sync()});function sync(){const stop=paused||document.hidden||!visible;stop?svg.pauseAnimations():svg.unpauseAnimations();b.textContent=paused?'Play animation':'Pause animation';b.setAttribute('aria-pressed',String(paused))}b.onclick=()=>{paused=!paused;sync()};document.addEventListener('visibilitychange',sync);new IntersectionObserver(es=>{visible=es[0].isIntersecting;sync()}).observe(svg);sync();</script></body></html>`;
}
