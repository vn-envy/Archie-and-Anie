import type {Project} from './project';
/** When each story step reveals, reads and hands on (P3 plan 3.7): the one schedule the player, the captions and the
 *  exporter share. Pure, so it runs in Node, the client and the Worker. The literals are mountStory's own (story-player.ts). */
export type StepPlan={node:string;edge:string|null;dwell:number;text?:string};
export const STORY_TIMING={reveal:.55,gap:1.3,eyebrow:.7,typing:.9,fadeOut:.15,boxGone:.5,defaultDwell:3.5,wordsPerSecond:2.5,minDwell:2,maxDwell:20} as const;
/** The reading time of a narrated step: the node's dwell, or the narration read at 2.5 words a second rounded up to
 *  half a second when that is longer, at most 20 s. */
export function narrationDwell(text:string,nodeDwell:number):number{const words=text.trim().split(/\s+/).filter(Boolean).length;return Math.min(STORY_TIMING.maxDwell,Math.max(nodeDwell,Math.ceil(words/STORY_TIMING.wordsPerSecond*2)/2));}
/** What the schedule reads of a player config: each node's dwell and words, the edges and the played tour, the plan. */
export type ScheduleInput={nodes:{id:string;label:string;description:string;dwell:number}[];edges:{id:string;source:string;target:string}[];edgeIds:string[];steps?:StepPlan[]};
/** The played tour as mountStory walks it: the first edge's source, then each edge's target; a lone component is one step. */
function tourOf(c:{nodes:{id:string}[];edges:ScheduleInput['edges'];edgeIds:string[]}):[string,string|null][]{
 const edges=new Map(c.edges.map(e=>[e.id,e])),tour=c.edgeIds.map(id=>edges.get(id)).filter(e=>!!e);
 return tour.length?[[tour[0].source,null],...tour.map(e=>[e.target,e.id] as [string,string])]:c.nodes.length===1?[[c.nodes[0].id,null]]:[];
}
/** Each step's dwell and text (D17), or null when the story narrates nothing: no step of the played flow has a say=
 *  (the flow's own for the first step, its edge's for the others) and the flow has no stepDwell. playerConfig then
 *  omits `steps`, so its JSON is today's. A step's dwell is its stepDwell, else the narration's reading time
 *  (narrationDwell), else the node's dwell; its text is its say, kept as written. */
export function stepPlan(p:Pick<Project,'architecture'|'presentation'|'flowId'>):StepPlan[]|null{
 const a=p.architecture,flow=a.flows.find(f=>f.id===p.flowId),edges=new Map(a.edges.map(e=>[e.id,e])),timed=flow?p.presentation.stepDwell?.[flow.id]:undefined;
 const order=tourOf({nodes:a.nodes,edges:a.edges,edgeIds:flow?.edgeIds||[]});
 let narrated=false;
 const plan=order.map(([node,edge])=>{
  const say=edge?edges.get(edge)?.say:flow?.say,text=say?.trim()?say:undefined,own=timed?.[edge??'^start'],nodeDwell=p.presentation.dwell[node]||STORY_TIMING.defaultDwell;
  if(text!==undefined||own!==undefined)narrated=true;
  return {node,edge,dwell:own??(text!==undefined?narrationDwell(text,nodeDwell):nodeDwell),...(text!==undefined?{text}:{})};
 });
 return narrated?plan:null;
}
/** The schedule's input for a project, without laying it out: what playerConfig gives the player, less the drawing. */
export function scheduleInput(p:Pick<Project,'architecture'|'presentation'|'flowId'>):ScheduleInput{
 const a=p.architecture,steps=stepPlan(p);
 return {nodes:a.nodes.map(n=>({id:n.id,label:n.label,description:n.description,dwell:p.presentation.dwell[n.id]||STORY_TIMING.defaultDwell})),edges:a.edges.map(e=>({id:e.id,source:e.source,target:e.target})),edgeIds:a.flows.find(f=>f.id===p.flowId)?.edgeIds||[],...(steps?{steps}:{})};
}
export type ScheduleStep={index:number;node:string;edge:string|null;start:number;reveal:number;read:number;end:number;text:string};
/** mountStory's timings: the tour from the first edge's source, each step `reveal` in, `dwell` to read and `gap` to hand
 *  on, the last ending when it is read; the total rounded to the millisecond. A step's dwell is its plan's when the
 *  config carries one, else the node's; its text is the plan's, else the description, else the label, with
 *  whitespace collapsed. */
export function storySchedule(c:ScheduleInput):{steps:ScheduleStep[];total:number}{
 const nodes=new Map(c.nodes.map(n=>[n.id,n])),order=tourOf(c);
 let total=0;
 const steps=order.map(([node,edge],index)=>{const n=nodes.get(node),plan=c.steps?.[index],start=total,reveal=start+STORY_TIMING.reveal,read=reveal+(plan?.dwell??(n?.dwell||STORY_TIMING.defaultDwell));
  total=read+(index<order.length-1?STORY_TIMING.gap:0);return {index,node,edge,start,reveal,read,end:total,text:(plan?.text??(n?.description||n?.label||'')).replace(/\s+/g,' ').trim()};});
 return {steps,total:Math.round(total*1000)/1000};
}
