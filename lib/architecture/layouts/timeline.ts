import type {Engine,Point,Scaffold} from './types.ts';
import {frame,spaced,timelineOrder,viewSlots} from './shared.ts';
import {scaffoldExtents} from '../scaffold.ts';
import {cleanest} from '../routing.ts';

/** The timeline engine (plan 3.4): the events in order along a rail.
 *  - Order: timelineOrder (shared.ts): `view.order`, then the forward layer, then concept order.
 *  - Rows of `wrap` events. Without a wrap, one row, unless that row's frame is wider than MAX_ASPECT:1; then the
 *    fewest rows whose frame is not, `wrap` = ⌈events / rows⌉ (the integrator's 23 Oct call 3), unless that routes
 *    worse than one more row, or than the single row (routing.ts cleanest). Odd rows run right to left, a serpentine,
 *    and rows sit 900 apart.
 *  - Events step 330 along the rail and alternate 200 above and 200 below it.
 *  - The rail scaffold runs through the rows, joined by U-turns, with a tick under each event labelled with its at=
 *    text. That text is drawn there only: a timeline returns no slot captions, so no event repeats it.
 *  `ranks` is the position along the rail. Linear in the graph's size per row count tried, after one sort, and a
 *  default wrap is routed (once, or up to three times where it routes badly). */
export const STEP=330,ROW=900,OFFSET=200,RAIL_END=165,MAX_ASPECT=3;
export const timelineEngine:Engine=(a,c)=>{
 const view=a.view!,events=timelineOrder(a),m=events.length,slots=viewSlots(a);
 if(!m)return c.system(a);
 const lay=(wrap:number)=>{
  const rows=Math.ceil(m/wrap),points=new Map<string,Point>(),ticks:{x:number;y:number;label:string}[]=[];
  events.forEach((n,i)=>{
   const row=Math.floor(i/wrap),col=i%wrap,x=(row%2?wrap-1-col:col)*STEP,y=row*ROW;
   points.set(n,{x,y:y+(i%2?OFFSET:-OFFSET)});ticks.push({x,y,label:slots.get(n)??''});
  });
  // Each row's start and end. A row ends where the next one starts, so the U-turn between them closes.
  const right=(wrap-1)*STEP+RAIL_END,rail:Point[]=[];
  for(let row=0;row<rows;row++){
   const k=Math.min(wrap,m-row*wrap),full=k===wrap,y=row*ROW;
   if(row%2===0)rail.push({x:-RAIL_END,y},{x:full?right:(k-1)*STEP+RAIL_END,y});
   else rail.push({x:right,y},{x:full?-RAIL_END:(wrap-k)*STEP-RAIL_END,y});
  }
  const scaffold:Scaffold[]=[{kind:'rail',points:rail,ticks}];
  return {...frame(points,[],scaffoldExtents(scaffold)),scaffold,ranks:new Map(events.map((n,i)=>[n,i]))};
 };
 let out=lay(Math.min(view.wrap??m,m)),rows=2;
 for(;!view.wrap&&out.width>MAX_ASPECT*out.height&&m/rows>=2;rows++)out=lay(Math.ceil(m/rows));
 // A default wrap that routes worse than one more row, or than the single row, gives way to it (routing.ts cleanest).
 if(rows>2)out=cleanest(a,[out,lay(Math.ceil(m/rows)),lay(m)]);
 return spaced(out.points)?out:{...c.system(a),fallback:'spacing'};
};
