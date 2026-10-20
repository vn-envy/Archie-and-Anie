import type {PlayerConfig} from './story-player';
import type {Project} from './project';
/** When each story step reveals, reads and hands on (P3 plan 3.7): the one schedule the player, the captions and the
 *  exporter share. Pure, so it runs in Node, the client and the Worker. The literals are mountStory's own (story-player.ts). */
export type StepPlan={node:string;edge:string|null;dwell:number;text?:string};
export const STORY_TIMING={reveal:.55,gap:1.3,eyebrow:.7,typing:.9,fadeOut:.15,boxGone:.5,defaultDwell:3.5,wordsPerSecond:2.5,minDwell:2,maxDwell:20} as const;
/** The reading time of a narrated step: the node's dwell, or the narration read at 2.5 words a second rounded up to
 *  half a second when that is longer, at most 20 s. */
export function narrationDwell(text:string,nodeDwell:number):number{const words=text.trim().split(/\s+/).filter(Boolean).length;return Math.min(STORY_TIMING.maxDwell,Math.max(nodeDwell,Math.ceil(words/STORY_TIMING.wordsPerSecond*2)/2));}
/** Each step's dwell and text, or null when the project narrates nothing (playerConfig then omits `steps`). WS-D reads
 *  say= and stepDwell here; until then every project plays today's schedule. */
export const stepPlan:(p:Project)=>StepPlan[]|null=()=>null;
export type ScheduleStep={index:number;node:string;edge:string|null;start:number;reveal:number;read:number;end:number;text:string};
/** Today's rule (mountStory's timings): the tour from the first edge's source, each step `reveal` in, `dwell` to read
 *  and `gap` to hand on, the last ending when it is read; the total rounded to the millisecond. */
export function storySchedule(c:Pick<PlayerConfig,'nodes'|'edges'|'edgeIds'|'steps'>):{steps:ScheduleStep[];total:number}{
 const nodes=new Map(c.nodes.map(n=>[n.id,n])),edges=new Map(c.edges.map(e=>[e.id,e])),tour=c.edgeIds.map(id=>edges.get(id)).filter(e=>!!e);
 const order:[string,string|null][]=tour.length?[[tour[0].source,null],...tour.map(e=>[e.target,e.id] as [string,string])]:c.nodes.length===1?[[c.nodes[0].id,null]]:[];
 let total=0;
 const steps=order.map(([node,edge],index)=>{const n=nodes.get(node),plan=c.steps?.[index],start=total,reveal=start+STORY_TIMING.reveal,read=reveal+(plan?.dwell??(n?.dwell||STORY_TIMING.defaultDwell));
  total=read+(index<order.length-1?STORY_TIMING.gap:0);return {index,node,edge,start,reveal,read,end:total,text:(plan?.text??(n?.description||n?.label||'')).replace(/\s+/g,' ').trim()};});
 return {steps,total:Math.round(total*1000)/1000};
}
