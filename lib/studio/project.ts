import {z} from 'zod';
import {KINDS,EDGE_KINDS,CARRIES,VIEW_KINDS,type Architecture} from '../architecture/model';
import {viewProblem} from '../architecture/layouts/validate';
import {iconIds} from '../architecture/icon-catalog';
import {layout,type ComponentPalette} from '../architecture/render';
import {pruneShapes} from '../shapes/prune';
import {KIT_SHAPES,assertShapes} from '../shapes/registry';
import {CS_ID,type CsId} from '../shapes/types';
export type Positions=Record<string,{x:number;y:number}>;
export type Lens='shallow'|'deep'|'follow';
/** `stepDwell[flowId][edgeId|'^start']` is a story step's own dwell in seconds (D17), a version-2 field. */
export type Presentation={mode:'story'|'flow';afterStory:boolean;focus:boolean;lens?:Lens;aperture?:number;push?:boolean;popups:boolean;loop:boolean;dwell:Record<string,number>;stepDwell?:Record<string,Record<string,number>>};
/** A saved project (D4). Version 1 is the schema every project had before P2, byte for byte. Version 2 is version 1
 *  plus the explain fields: `architecture.subject`, `.shapes` and `.view`, `node.shape` and `node.rep`, `edge.carries`
 *  and `edge.say`, `flow.say`, `presentation.stepDwell`, and a dwell above 7 (up to 20). project() writes version 1
 *  unless the project needs a version-2 field, and nothing ever downgrades a version-2 project. Opening and drawing
 *  either version needs no switch; who may publish version 2 is shares.ts's rule (D16). */
export type ProjectV1={componentPalette:ComponentPalette;nodePalettes:Record<string,ComponentPalette>;presentation:Presentation;version:1;architecture:Architecture;positions:Positions;dark:boolean;mono:boolean;flowId:string;speed:number};
export type ProjectV2=Omit<ProjectV1,'version'>&{version:2};
export type Project=ProjectV1|ProjectV2;
const id=z.string().regex(/^[a-z][a-z0-9_-]{0,40}$/).refine(v=>!['__proto__','prototype','constructor'].includes(v));
const point=z.object({x:z.number().finite().min(-15000).max(15000),y:z.number().finite().min(-15000).max(15000)}).strict();
const node=z.object({id,label:z.string().trim().min(1).max(45),kind:z.enum(KINDS),icon:z.enum(iconIds).optional(),description:z.string().max(350),evidence:z.string().max(1200)}).strict();
const edge=z.object({id,source:id,target:id,label:z.string().max(55),kind:z.enum(EDGE_KINDS),evidence:z.string().max(1200),inferred:z.boolean()}).strict();
const flow=z.object({id,label:z.string().max(70),description:z.string().max(400),edgeIds:z.array(id).min(1).max(300)}).strict();
const graph=z.object({
 title:z.string().trim().min(1).max(100),summary:z.string().max(700),
 nodes:z.array(node).max(100),
 edges:z.array(edge).max(300),
 boundaries:z.array(z.object({id,label:z.string().trim().min(1).max(60),parent:z.union([z.literal(''),id]),nodeIds:z.array(id).max(100),evidence:z.string().max(1200)}).strict()).max(100),
 flows:z.array(flow).max(300),notes:z.array(z.string().max(500)).max(30)
}).strict();
const palette=z.enum(['light','dark','mono-light','mono-dark']);
const presentationFields=z.object({mode:z.enum(['story','flow']).default('story'),afterStory:z.boolean().default(true),focus:z.boolean().default(true),lens:z.enum(['shallow','deep','follow']).optional(),aperture:z.number().finite().min(.5).max(2).optional(),push:z.boolean().optional(),popups:z.boolean().default(true),loop:z.boolean().default(true),dwell:z.record(id,z.number().finite().min(2).max(7)).default({})}).strict();
const NEW_PRESENTATION={mode:'story',afterStory:true,focus:true,popups:true,loop:true,dwell:{}} as const;
const presentation=presentationFields.default(NEW_PRESENTATION);
const v1=z.object({componentPalette:palette.optional(),nodePalettes:z.record(id,palette).default({}),presentation,version:z.literal(1),architecture:graph,positions:z.record(id,point),dark:z.boolean(),mono:z.boolean().default(false),flowId:z.string().max(41),speed:z.union([z.literal(.5),z.literal(1),z.literal(1.5),z.literal(2)])}).strict();
// Version 2 adds fields and changes nothing else: every key keeps its place, so the output order is version 1's with
// the new keys after. `shapes` values are checked against the registry once parsed (assertShapes, D17); the view and
// stepDwell against the graph (parseProject). The dwell maximum is 20 in version 2 only (D17).
const dwell=z.number().finite().min(2).max(20);
const rep=z.object({status:z.enum(['exact','needs-review','generic']),candidates:z.array(z.enum(iconIds)).max(4),domain:z.string().max(20).nullable(),shapeCandidates:z.array(z.string().regex(CS_ID)).max(4).optional()}).strict();
const nodeV2=node.extend({shape:z.string().regex(CS_ID).optional(),rep:rep.optional()}).strict();
const edgeV2=edge.extend({carries:z.enum(CARRIES).optional(),say:z.string().max(240).optional()}).strict();
const flowV2=flow.extend({say:z.string().max(240).optional()}).strict();
const view=z.object({kind:z.enum(VIEW_KINDS),engine:z.literal(1).optional(),feedback:z.array(id).max(300).optional(),
 loop:z.array(id).min(3).max(16).optional(),slots:z.record(id,z.string().max(16)).optional(),
 order:z.record(id,z.number().int().min(0).max(999)).optional(),wrap:z.number().int().min(2).max(8).optional()}).strict();
const graphV2=graph.extend({nodes:z.array(nodeV2).max(100),edges:z.array(edgeV2).max(300),flows:z.array(flowV2).max(300),subject:z.literal('general').optional(),shapes:z.record(z.string().regex(CS_ID),z.unknown()).optional(),view:view.optional()}).strict();
const presentationV2=presentationFields.extend({dwell:z.record(id,dwell).default({}),stepDwell:z.record(id,z.record(z.string().regex(/^(?:\^start|[a-z][a-z0-9_-]{0,40})$/),dwell)).optional()}).strict().default(NEW_PRESENTATION);
const v2=v1.extend({version:z.literal(2),architecture:graphV2,presentation:presentationV2}).strict();
const schema=z.discriminatedUnion('version',[v1,v2]);
/** Whether a diagram uses a field only version 2 can hold. A key present with no value counts for nothing. */
export function needsV2(a:Architecture):boolean{
 return !!a.subject||!!a.shapes&&Object.keys(a.shapes).length>0||a.view!==undefined||a.nodes.some(n=>!!n.shape||!!n.rep)||a.edges.some(e=>e.carries!==undefined||e.say!==undefined)||a.flows.some(f=>f.say!==undefined);
}
/** Whether a project uses a field only version 2 can hold: the diagram's (needsV2), a dwell above 7 or a stepDwell. The
 *  version of every new and every public project (project(), publicProject). */
export function projectNeedsV2(p:Pick<Project,'architecture'|'presentation'>):boolean{
 return needsV2(p.architecture)||Object.values(p.presentation.dwell).some(s=>s>7)||p.presentation.stepDwell!==undefined;
}
/** The same project as version 2, for the studio when it adds a version-2 field. */
export function withV2(p:Project):ProjectV2{return p.version===2?p:{...p,version:2};}
/** A new project. `presentation` is a new project's unless given; the version counts it (projectNeedsV2). */
export function project(a:Architecture,pageTheme?:'light'|'dark',presentation:Presentation={mode:'story',afterStory:true,focus:true,popups:true,loop:true,dwell:{}}):Project{const architecture=cleanGraph(a);return {version:projectNeedsV2({architecture,presentation})?2:1,componentPalette:pageTheme?(pageTheme==='dark'?'mono-dark':'mono-light'):'light',nodePalettes:{},presentation,architecture,positions:{},dark:pageTheme==='dark',mono:false,flowId:architecture.flows[0]?.id||'',speed:1};}
export function parseProject(text:string):Project{
 if(text.length>500000)throw Error('Use an Archie & Anie project under 500 KB.');
 const result=schema.safeParse(JSON.parse(text));if(!result.success)throw Error('This is not a supported Archie & Anie project. Choose a .archie.json file saved from the studio.');
 // The schema's ids and shape keys are plain strings; the checks below and assertShapes narrow them.
 const parsed=result.data,p={...parsed,componentPalette:parsed.componentPalette||`${parsed.mono?'mono-':''}${parsed.dark?'dark':'light'}`,mono:false} as Project,a=p.architecture;
 const unique=(xs:string[])=>new Set(xs).size===xs.length;
 if(![a.nodes,a.edges,a.boundaries,a.flows].every(xs=>unique(xs.map(x=>x.id))))throw Error('The project contains duplicate IDs.');
 const nodes=new Set(a.nodes.map(n=>n.id)),edges=new Map(a.edges.map(e=>[e.id,e]));
 if(a.edges.some(e=>!nodes.has(e.source)||!nodes.has(e.target)||e.source===e.target)||Object.keys(p.positions).some(id=>!nodes.has(id)))throw Error('The project refers to missing components.');
 if([...Object.keys(p.nodePalettes),...Object.keys(p.presentation.dwell)].some(id=>!nodes.has(id)))throw Error('A component style refers to a missing component.');
 if(p.flowId&&!a.flows.some(f=>f.id===p.flowId))throw Error('The selected flow is missing.');
 if(a.flows.some(f=>!unique(f.edgeIds)||f.edgeIds.some((id,i)=>!edges.has(id)||(i>0&&edges.get(f.edgeIds[i-1])?.target!==edges.get(id)?.source))))throw Error('A flow contains missing or disconnected steps.');
 const housed=a.boundaries.flatMap(b=>b.nodeIds);
 if(!unique(housed)||housed.some(id=>!nodes.has(id)))throw Error('A component has invalid group membership.');
 if(a.boundaries.some(b=>{const parent=a.boundaries.find(r=>r.id===b.parent);return b.parent&&(b.parent===b.id||!parent||parent.parent);}))throw Error('Invalid group nesting.');
 if(a.boundaries.some(b=>!b.nodeIds.length&&!a.boundaries.some(c=>c.parent===b.id)))throw Error('A group is empty.');
 // Version 2's view and step dwells name what the graph holds, and the view fits it (D29), before anything is laid out.
 if(p.version===2){
  const v=a.view;
  if(v&&!unique(v.feedback??[]))throw Error('The project contains duplicate IDs.');
  if(v&&((v.feedback??[]).some(id=>!edges.has(id))||[...v.loop??[],...Object.keys(v.slots??{}),...Object.keys(v.order??{})].some(id=>!nodes.has(id))))throw Error('The layout refers to missing components.');
  const problem=viewProblem(a);if(problem)throw Error(problem);
  if(Object.entries(p.presentation.stepDwell??{}).some(([flowId,steps])=>{const f=a.flows.find(x=>x.id===flowId);return !f||Object.keys(steps).some(k=>k!=='^start'&&!f.edgeIds.includes(k));}))throw Error('A step timing refers to a missing step.');
 }
 const placed=layout(a,p.positions);for(const n of a.nodes)for(const m of a.nodes){if(n.id>=m.id)continue;const x=placed.points.get(n.id)!,y=placed.points.get(m.id)!;if(Math.abs(x.x-y.x)<220&&Math.abs(x.y-y.y)<270)throw Error('Two components overlap. Move them apart before reopening this project.');}
 if(p.version===1)return p;
 // Version 2: a kit shape no component uses is dropped, not refused (D18); what is left must be registry specs, and
 // every component's shape must be one of them (D17). This compares canonical text only: nothing is hashed or drawn.
 const shaped={...p,architecture:pruneShapes(a)};assertShapes(shaped.architecture);
 return shaped;
}
/** Repair sequences after deletion/reversal without implying a jump between unrelated nodes. */
export function cleanGraph(a:Architecture):Architecture{
 const nodes=new Set(a.nodes.map(n=>n.id)),edges=a.edges.filter(e=>nodes.has(e.source)&&nodes.has(e.target)&&e.source!==e.target),byEdge=new Map(edges.map(e=>[e.id,e]));
 const reserved=new Set(a.flows.map(f=>f.id));
 const flows=a.flows.flatMap(f=>{
  const paths:string[][]=[];for(const id of [...new Set(f.edgeIds)]){const edge=byEdge.get(id);if(!edge)continue;const last=paths.at(-1);if(last&&byEdge.get(last.at(-1)!)?.target===edge.source)last.push(id);else paths.push([id]);}
  return paths.map((edgeIds,i)=>{let id=f.id;if(paths.length>1){const base=f.id.slice(0,25)+'-part-'+(i+1);id=base;let suffix=2;while(reserved.has(id))id=base+'-'+suffix++;reserved.add(id);}return {...f,id,label:paths.length>1?`${f.label.slice(0,57)} · ${i+1}`:f.label,edgeIds};});
 });
 let boundaries=(a.boundaries||[]).map(b=>({...b,nodeIds:b.nodeIds.filter(id=>nodes.has(id))}));
 for(let i=0;i<2;i++)boundaries=boundaries.filter(b=>b.nodeIds.length||boundaries.some(c=>c.parent===b.id));
 const notes=flows.length>a.flows.length&&!a.notes.includes('Disconnected animation tours were split into connected paths for editing.')?[...a.notes,'Disconnected animation tours were split into connected paths for editing.']:a.notes;
 // A kit shape whose last component went goes with it (D18), so a deletion never leaves a spec nothing draws.
 return pruneShapes({...a,edges,flows,boundaries,notes});
}
/** The studio's kit-shape pick: component `nodeId` is drawn with registry shape `id`. The diagram holds the registry's
 *  own spec (D17) and drops any spec nothing draws any more (D18). The node keeps parseProject's key order (shape,
 *  then rep), so saving, opening and saving again gives the same bytes. */
export function pickKitShape(a:Architecture,nodeId:string,id:CsId):Architecture{
 const shaped=(n:Architecture['nodes'][number])=>{const {rep,...rest}=n;return {...rest,shape:id,...(rep?{rep}:{})};};
 return pruneShapes({...a,shapes:{...a.shapes,[id]:a.shapes?.[id]??structuredClone(KIT_SHAPES[id])},nodes:a.nodes.map(n=>n.id===nodeId?shaped(n):n)});
}
export function removeItem(p:Project,type:'node'|'edge',id:string):Project{
 const a=cleanGraph({...p.architecture,nodes:type==='node'?p.architecture.nodes.filter(n=>n.id!==id):p.architecture.nodes,edges:type==='edge'?p.architecture.edges.filter(e=>e.id!==id):p.architecture.edges});
 const positions=Object.fromEntries(Object.entries(p.positions).filter(([id])=>a.nodes.some(n=>n.id===id)));
 return {...p,architecture:a,positions,nodePalettes:Object.fromEntries(Object.entries(p.nodePalettes).filter(([id])=>a.nodes.some(n=>n.id===id))),presentation:{...p.presentation,dwell:Object.fromEntries(Object.entries(p.presentation.dwell).filter(([id])=>a.nodes.some(n=>n.id===id)))},flowId:a.flows.some(f=>f.id===p.flowId)?p.flowId:a.flows[0]?.id||''};
}
export function placeNode(p:Project,id:string,at:{x:number;y:number}):Project{
 const positions=Object.fromEntries(layout(p.architecture,p.positions).points);const point={x:Math.round(at.x/30)*30,y:Math.round(at.y/30)*30};
 if(Math.abs(point.x)>15000||Math.abs(point.y)>15000)throw Error('Keep components within the canvas range.');
 if(Object.entries(positions).some(([other,v])=>other!==id&&Math.abs(v.x-point.x)<220&&Math.abs(v.y-point.y)<270))throw Error('Leave a little more space between components.');
 positions[id]=point;layout(p.architecture,positions);return {...p,positions};
}

export function pngSize(width:number,height:number){if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw Error('Invalid image size.');const scale=Math.min(2400/width,10000/height,Math.sqrt(24000000/(width*height)));return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};}
/** Split a connection and every tour that uses it, preserving direction and grouping. */
export function insertComponent(p:Project,edgeId:string,node:Architecture['nodes'][number],nextEdgeId:string):Project{
 const a=p.architecture,edge=a.edges.find(e=>e.id===edgeId);if(!edge)throw Error('Select a connection to insert into.');if(a.nodes.length>=100||a.edges.length>=300)throw Error('This project has reached its canvas capacity.');
 const second={...edge,id:nextEdgeId,source:node.id,evidence:'Inserted in studio.',inferred:true};
 const architecture={...a,nodes:[...a.nodes,node],edges:[...a.edges.map(e=>e.id===edgeId?{...e,target:node.id,inferred:true}:e),second],flows:a.flows.map(f=>({...f,edgeIds:f.edgeIds.flatMap(id=>id===edgeId?[id,nextEdgeId]:[id])})),boundaries:a.boundaries.map(b=>b.nodeIds.includes(edge.source)&&b.nodeIds.includes(edge.target)?{...b,nodeIds:[...b.nodeIds,node.id]}:b)};
 layout(architecture);return {...p,architecture,positions:{}};
}
