import type {Layout} from '../render.ts';
import type {Engine,Point} from './types.ts';
import {forward,frame,layers,spaced,viewSlots} from './shared.ts';

/** The journey engine (plan 3.4): one lane per top-level group, top to bottom in group order, and one column per
 *  layer of the forward graph, taken over every lane at once, so a step always sits right of what leads to it.
 *  - Within a lane, components that share a layer stack 350 apart, in concept order.
 *  - A lane is 390 + 350·(stack − 1) tall, and lanes are pitched at that height plus 30.
 *  - Each lane is drawn as one full-width region by the existing region renderer, so lane membership is exact.
 *  `ranks` is the layer. Linear in the graph's size. */
export const COLUMN=330,STACK=350,LANE=390,LANE_GAP=30;
export const journeyEngine:Engine=(a,c)=>{
 const top=a.boundaries.filter(b=>!b.parent),laneOf=new Map<string,number>();
 top.forEach((b,i)=>{for(const g of [b,...a.boundaries.filter(k=>k.parent===b.id)])for(const id of g.nodeIds)laneOf.set(id,i);});
 const layer=layers(a,forward(a)),last=Math.max(0,...layer.values());
 const points=new Map<string,Point>(),boxes:Layout['boxes']=[];
 let y=0;
 top.forEach((b,i)=>{
  const stack=new Map<number,number>();
  for(const n of a.nodes){
   if(laneOf.get(n.id)!==i)continue;
   const l=layer.get(n.id)!,k=stack.get(l)??0;stack.set(l,k+1);
   // The system layout's region margins: its first row sits 202 below the region's top edge (render.ts).
   points.set(n.id,{x:l*COLUMN,y:y+202+STACK*k});
  }
  const h=LANE+STACK*(Math.max(1,...stack.values())-1);
  boxes.push({id:b.id,label:b.label,depth:0,x:-221,y,w:last*COLUMN+442,h});
  y+=h+LANE_GAP;
 });
 if(!a.nodes.length)return c.system(a);
 if(points.size!==a.nodes.length||!spaced(points))return {...c.system(a),fallback:'spacing'};
 return {...frame(points,boxes),ranks:layer,slots:viewSlots(a)};
};
