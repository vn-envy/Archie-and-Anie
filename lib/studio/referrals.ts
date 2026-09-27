import {REFS,type Ref} from './presentation';
/** Funnel events counted per day and source. A closed vocabulary: the counter can never hold
 *  free text, content or anything that identifies a visitor. */
/** Post-kit use, per network and action. Composed from two closed lists, so the vocabulary stays
 *  closed and fits the existing text column: no schema change. */
export const KIT_NETWORKS=['x','linkedin','other','readme'] as const;
export const KIT_ACTIONS=['open','caption','link','image','composer','pdf','svg','markdown','native'] as const;
export type KitEvent=`kit-${(typeof KIT_ACTIONS)[number]}-${(typeof KIT_NETWORKS)[number]}`;
export const KIT_EVENTS=KIT_ACTIONS.flatMap(a=>KIT_NETWORKS.map(n=>`kit-${a}-${n}` as KitEvent));
export const EVENTS=['visit','remix','import','generate','share',...KIT_EVENTS] as const;
export type FunnelEvent=(typeof EVENTS)[number];
export const isRef=(v:unknown):v is Ref=>(REFS as readonly unknown[]).includes(v);
export const isEvent=(v:unknown):v is FunnelEvent=>(EVENTS as readonly unknown[]).includes(v);
export async function count(db:D1Database,ref:Ref|'direct',event:FunnelEvent,now=Date.now()){
 await db.prepare('INSERT INTO referral_counts(day,ref,event,count) VALUES(?,?,?,1) ON CONFLICT(day,ref,event) DO UPDATE SET count=count+1').bind(Math.floor(now/86400000),ref,event).run();
}
