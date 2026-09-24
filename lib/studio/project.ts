import {z} from 'zod';
import {KINDS,EDGE_KINDS,type Architecture} from '../architecture/model';
import {iconIds} from '../architecture/icon-catalog';
import {layout} from '../architecture/render';
export type Positions=Record<string,{x:number;y:number}>;
export type Project={version:1;architecture:Architecture;positions:Positions;dark:boolean;mono:boolean;flowId:string;speed:number};
const id=z.string().regex(/^[a-z][a-z0-9_-]{0,40}$/).refine(v=>!['__proto__','prototype','constructor'].includes(v));
const point=z.object({x:z.number().finite().min(-15000).max(15000),y:z.number().finite().min(-15000).max(15000)}).strict();
const graph=z.object({
 title:z.string().trim().min(1).max(100),summary:z.string().max(700),
 nodes:z.array(z.object({id,label:z.string().trim().min(1).max(45),kind:z.enum(KINDS),icon:z.enum(iconIds).optional(),description:z.string().max(350),evidence:z.string().max(1200)}).strict()).max(15),
 edges:z.array(z.object({id,source:id,target:id,label:z.string().max(55),kind:z.enum(EDGE_KINDS),evidence:z.string().max(1200),inferred:z.boolean()}).strict()).max(26),
 boundaries:z.array(z.object({id,label:z.string().trim().min(1).max(60),parent:z.union([z.literal(''),id]),nodeIds:z.array(id).max(15),evidence:z.string().max(1200)}).strict()).max(6),
 flows:z.array(z.object({id,label:z.string().max(70),description:z.string().max(400),edgeIds:z.array(id).min(1).max(26)}).strict()).max(676),notes:z.array(z.string().max(500)).max(30)
}).strict();
const schema=z.object({version:z.literal(1),architecture:graph,positions:z.record(id,point),dark:z.boolean(),mono:z.boolean().default(false),flowId:z.string().max(41),speed:z.union([z.literal(.5),z.literal(1),z.literal(1.5),z.literal(2)])}).strict();
export function project(a:Architecture):Project{const architecture=cleanGraph(a);return {version:1,architecture,positions:{},dark:false,mono:false,flowId:architecture.flows[0]?.id||'',speed:1};}
export function parseProject(text:string):Project{
 if(text.length>250000)throw Error('Use an Archie & Anie project under 250 KB.');
 const result=schema.safeParse(JSON.parse(text));if(!result.success)throw Error('This is not a supported Archie & Anie project. Choose a .archie.json file saved from the studio.');
 const p=result.data,a=p.architecture;
 const unique=(xs:string[])=>new Set(xs).size===xs.length;
 if(![a.nodes,a.edges,a.boundaries,a.flows].every(xs=>unique(xs.map(x=>x.id))))throw Error('The project contains duplicate IDs.');
 const nodes=new Set(a.nodes.map(n=>n.id)),edges=new Map(a.edges.map(e=>[e.id,e]));
 if(a.edges.some(e=>!nodes.has(e.source)||!nodes.has(e.target)||e.source===e.target)||Object.keys(p.positions).some(id=>!nodes.has(id)))throw Error('The project refers to missing components.');
 if(p.flowId&&!a.flows.some(f=>f.id===p.flowId))throw Error('The selected flow is missing.');
 if(a.flows.some(f=>!unique(f.edgeIds)||f.edgeIds.some((id,i)=>!edges.has(id)||(i>0&&edges.get(f.edgeIds[i-1])?.target!==edges.get(id)?.source))))throw Error('A flow contains missing or disconnected steps.');
 const housed=a.boundaries.flatMap(b=>b.nodeIds);
 if(!unique(housed)||housed.some(id=>!nodes.has(id)))throw Error('A component has invalid group membership.');
 if(a.boundaries.some(b=>{const parent=a.boundaries.find(r=>r.id===b.parent);return b.parent&&(b.parent===b.id||!parent||parent.parent);}))throw Error('Invalid group nesting.');
 if(a.boundaries.some(b=>!b.nodeIds.length&&!a.boundaries.some(c=>c.parent===b.id)))throw Error('A group is empty.');
 const placed=layout(a,p.positions);for(const n of a.nodes)for(const m of a.nodes){if(n.id>=m.id)continue;const x=placed.points.get(n.id)!,y=placed.points.get(m.id)!;if(Math.abs(x.x-y.x)<220&&Math.abs(x.y-y.y)<270)throw Error('Two components overlap. Move them apart before reopening this project.');}
 return p;
}
/** Repair sequences after deletion/reversal without implying a jump between unrelated nodes. */
export function cleanGraph(a:Architecture):Architecture{
 const nodes=new Set(a.nodes.map(n=>n.id)),edges=a.edges.filter(e=>nodes.has(e.source)&&nodes.has(e.target)),byEdge=new Map(edges.map(e=>[e.id,e]));
 const reserved=new Set(a.flows.map(f=>f.id));
 const flows=a.flows.flatMap(f=>{
  const paths:string[][]=[];for(const id of f.edgeIds){const edge=byEdge.get(id);if(!edge)continue;const last=paths.at(-1);if(last&&byEdge.get(last.at(-1)!)?.target===edge.source)last.push(id);else paths.push([id]);}
  return paths.map((edgeIds,i)=>{let id=f.id;if(paths.length>1){const base=f.id.slice(0,25)+'-part-'+(i+1);id=base;let suffix=2;while(reserved.has(id))id=base+'-'+suffix++;reserved.add(id);}return {...f,id,label:paths.length>1?`${f.label.slice(0,57)} · ${i+1}`:f.label,edgeIds};});
 });
 let boundaries=(a.boundaries||[]).map(b=>({...b,nodeIds:b.nodeIds.filter(id=>nodes.has(id))}));
 for(let i=0;i<2;i++)boundaries=boundaries.filter(b=>b.nodeIds.length||boundaries.some(c=>c.parent===b.id));
 const notes=flows.length>a.flows.length&&!a.notes.includes('Disconnected animation tours were split into connected paths for editing.')?[...a.notes,'Disconnected animation tours were split into connected paths for editing.']:a.notes;
 return {...a,edges,flows,boundaries,notes};
}
export function removeItem(p:Project,type:'node'|'edge',id:string):Project{
 const a=cleanGraph({...p.architecture,nodes:type==='node'?p.architecture.nodes.filter(n=>n.id!==id):p.architecture.nodes,edges:type==='edge'?p.architecture.edges.filter(e=>e.id!==id):p.architecture.edges});
 const positions=Object.fromEntries(Object.entries(p.positions).filter(([id])=>a.nodes.some(n=>n.id===id)));
 return {...p,architecture:a,positions,flowId:a.flows.some(f=>f.id===p.flowId)?p.flowId:a.flows[0]?.id||''};
}
export function placeNode(p:Project,id:string,at:{x:number;y:number}):Project{
 const positions=Object.fromEntries(layout(p.architecture,p.positions).points);const point={x:Math.round(at.x/30)*30,y:Math.round(at.y/30)*30};
 if(Math.abs(point.x)>15000||Math.abs(point.y)>15000)throw Error('Keep components within the canvas range.');
 if(Object.entries(positions).some(([other,v])=>other!==id&&Math.abs(v.x-point.x)<220&&Math.abs(v.y-point.y)<270))throw Error('Leave a little more space between components.');
 positions[id]=point;layout(p.architecture,positions);return {...p,positions};
}

export function pngSize(width:number,height:number){if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw Error('Invalid image size.');const scale=Math.min(2400/width,10000/height,Math.sqrt(24000000/(width*height)));return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};}
