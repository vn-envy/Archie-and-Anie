import type {Engine} from './types.ts';
import {forward,laned,layers,spaced,viewSlots} from './shared.ts';

/** The journey engine (plan 3.4): one lane per top-level group, top to bottom in group order, and one column per
 *  layer of the forward graph, taken over every lane at once, so a step always sits right of what leads to it.
 *  - Within a lane, components that share a layer stack 350 apart, in concept order.
 *  - A lane is 390 + 350·(stack − 1) tall, and lanes are pitched at that height plus 30.
 *  - Each lane is drawn as one full-width region by the existing region renderer, so lane membership is exact.
 *  `ranks` is the layer. Linear in the graph's size. */
export const journeyEngine:Engine=(a,c)=>{
 const top=a.boundaries.filter(b=>!b.parent),laneOf=new Map<string,number>();
 top.forEach((b,i)=>{for(const g of [b,...a.boundaries.filter(k=>k.parent===b.id)])for(const id of g.nodeIds)laneOf.set(id,i);});
 const layer=layers(a,forward(a)),placed=laned(a,top,laneOf,layer);
 if(!a.nodes.length)return c.system(a);
 if(placed.points.size!==a.nodes.length||!spaced(placed.points))return {...c.system(a),fallback:'spacing'};
 return {...placed,ranks:layer,slots:viewSlots(a)};
};
