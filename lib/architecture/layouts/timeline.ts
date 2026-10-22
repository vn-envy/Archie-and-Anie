import type {Engine,Point,Scaffold} from './types.ts';
import {forward,frame,layers,spaced,viewSlots} from './shared.ts';
import {scaffoldExtents} from '../scaffold.ts';

/** The timeline engine (plan 3.4): the events in order along a rail.
 *  - Order: `view.order`, then the forward layer, then concept order. An event without order= takes the largest key
 *    of the events that lead to it (0 when none), so it never sorts before its own cause.
 *  - Rows of `wrap` events (one row when absent). Odd rows run right to left, a serpentine, and rows sit 900 apart.
 *  - Events step 330 along the rail and alternate 200 above and 200 below it.
 *  - The rail scaffold runs through the rows, joined by U-turns, with a tick under each event labelled with its slot.
 *  `ranks` is the position along the rail. Linear in the graph's size, after one sort. */
export const STEP=330,ROW=900,OFFSET=200,RAIL_END=165;
export const timelineEngine:Engine=(a,c)=>{
 const view=a.view!,edges=forward(a),layer=layers(a,edges),index=new Map(a.nodes.map((n,i)=>[n.id,i]));
 const own=view.order??{},key=new Map<string,number>(),into=new Map<string,string[]>(a.nodes.map(n=>[n.id,[]]));
 for(const e of edges)into.get(e.target)!.push(e.source);
 // Layer order is a topological order of the forward graph, so every cause has its key before its effects.
 const byLayer=[...a.nodes].sort((x,y)=>layer.get(x.id)!-layer.get(y.id)!||index.get(x.id)!-index.get(y.id)!);
 for(const n of byLayer)key.set(n.id,Object.hasOwn(own,n.id)?own[n.id]:Math.max(0,...into.get(n.id)!.map(s=>key.get(s)!)));
 const events=[...a.nodes].sort((x,y)=>key.get(x.id)!-key.get(y.id)!||layer.get(x.id)!-layer.get(y.id)!||index.get(x.id)!-index.get(y.id)!);
 const m=events.length,wrap=Math.min(view.wrap??m,m),rows=Math.ceil(m/wrap);
 const points=new Map<string,Point>(),ranks=new Map<string,number>(),slots=viewSlots(a),ticks:{x:number;y:number;label:string}[]=[];
 events.forEach((n,i)=>{
  const row=Math.floor(i/wrap),col=i%wrap,x=(row%2?wrap-1-col:col)*STEP,y=row*ROW;
  points.set(n.id,{x,y:y+(i%2?OFFSET:-OFFSET)});ranks.set(n.id,i);ticks.push({x,y,label:slots.get(n.id)??''});
 });
 // Each row's start and end. A row ends where the next one starts, so the U-turn between them closes.
 const right=(wrap-1)*STEP+RAIL_END,rail:Point[]=[];
 for(let row=0;row<rows;row++){
  const k=Math.min(wrap,m-row*wrap),full=k===wrap,y=row*ROW;
  if(row%2===0)rail.push({x:-RAIL_END,y},{x:full?right:(k-1)*STEP+RAIL_END,y});
  else rail.push({x:right,y},{x:full?-RAIL_END:(wrap-k)*STEP-RAIL_END,y});
 }
 const scaffold:Scaffold[]=[{kind:'rail',points:rail,ticks}];
 if(!m||!spaced(points))return {...c.system(a),fallback:'spacing'};
 return {...frame(points,[],scaffoldExtents(scaffold)),scaffold,ranks,slots};
};
