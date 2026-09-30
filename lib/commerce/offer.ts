/** The coffee menu (docs/strategy/pricing-2026-09-30.md). Three tiers, four rules:
 *  one credit is one AI diagram; a failed diagram gives the credit back; credits refresh monthly
 *  and do not roll over; cancel any time. Instant imports never use credits.
 *  One price in US dollars everywhere, no regional prices. Annual is half the monthly price,
 *  billed once a year. What a customer is charged is set on the Dodo product, and a payment is
 *  matched by product, never amount. `year` is the yearly total. */
/** `parallel` is how many diagrams a plan can have open as studio tabs, and so drawing at once. */
export const tiers={
 espresso:{name:'Espresso',line:'A quick shot, on us',credits:0,edit:false,badge:true,repos:0,parallel:1,usd:{month:0,year:0}},
 latte:{name:'Latte',line:'Smooth, every day',credits:25,edit:true,badge:false,repos:0,parallel:3,usd:{month:9.99,year:59.88}},
 affogato:{name:'Affogato',line:'The good stuff, with code on top',credits:100,edit:true,badge:false,repos:3,parallel:5,usd:{month:19.99,year:119.88}},
} as const;
export type TierId=keyof typeof tiers;
export type PaidTier=Exclude<TierId,'espresso'>;
export type Interval='month'|'year';
export const paidTiers:PaidTier[]=['latte','affogato'];
/** What a plan costs per month on each billing, and per AI diagram. Cents are rounded, never floored. */
export const perMonth=(t:TierId,i:Interval)=>Math.round((i==='year'?tiers[t].usd.year/12:tiers[t].usd.month)*100)/100;
export const perDiagram=(t:PaidTier,i:Interval)=>Math.round(perMonth(t,i)/tiers[t].credits*100)/100;
/** Annual's saving against paying monthly for a year, as a whole percentage. */
export const annualSaving=(t:PaidTier)=>Math.round((1-tiers[t].usd.year/(tiers[t].usd.month*12))*100);
export const usd=(v:number)=>`$${Number.isInteger(v)?v:v.toFixed(2)}`;
export const intervals:Interval[]=['month','year'];
/** A paid tier outranks the one below it: an account with two live subscriptions gets the better one. */
export const rank=(t:TierId)=>t==='affogato'?2:t==='latte'?1:0;
/** Dodo product setting for a tier and billing interval, e.g. DODO_PRODUCT_LATTE_MONTHLY. */
export const productSetting=(t:PaidTier,i:Interval)=>`DODO_PRODUCT_${t.toUpperCase()}_${i==='month'?'MONTHLY':'ANNUAL'}`;
export const offer={currency:'USD',provider:'Dodo Payments',contact:'foundingteam@kritxlabs.com'} as const;
export const DAY_MS=86400000;
/** Launch: the first 2,000 accounts get two AI diagrams. Counted from accounts themselves, and
 *  granted inside the same insert that checks the count, so the pool cannot be raced past. */
export const launch={
 accounts:2000,
 credits:2,
 handle:'UnCorped',
 url:'https://x.com/UnCorped',
} as const;
export const cents=(v:number)=>v<100?`${v}¢`:`$${(v/100).toFixed(2)}`;
export const dollars=(cents:number)=>`$${(cents/100).toFixed(2)}`;
/** The mention is an X handle, so it only belongs in an X post; elsewhere it would be dead text. */
export const shareText=(title:string,network:'x'|'linkedin'|'other'='x')=>
 `Turned my architecture into an isometric diagram in about a minute, with an animation I can drop anywhere.\n\n"${title}"${network==='x'?`\n\n@${launch.handle}`:''}`;
