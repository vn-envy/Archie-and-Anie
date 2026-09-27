import {REFS,type Ref} from './presentation';
/** Funnel events counted per day and source. A closed vocabulary: the counter can never hold
 *  free text, content or anything that identifies a visitor. */
export const EVENTS=['visit','remix','import','generate','share'] as const;
export type FunnelEvent=(typeof EVENTS)[number];
export const isRef=(v:unknown):v is Ref=>(REFS as readonly unknown[]).includes(v);
export const isEvent=(v:unknown):v is FunnelEvent=>(EVENTS as readonly unknown[]).includes(v);
export async function count(db:D1Database,ref:Ref|'direct',event:FunnelEvent,now=Date.now()){
 await db.prepare('INSERT INTO referral_counts(day,ref,event,count) VALUES(?,?,?,1) ON CONFLICT(day,ref,event) DO UPDATE SET count=count+1').bind(Math.floor(now/86400000),ref,event).run();
}
