/** The coffee menu (docs/strategy/pricing-2026-10-15.md). Three tiers, four rules:
 *  one credit is one AI diagram; a failed diagram gives the credit back; credits refresh monthly
 *  and paid credits carry over one month; cancel any time. Instant imports never use credits.
 *  One price in US dollars everywhere, no regional prices. Annual is three months free (25% off),
 *  billed once a year. What a customer is charged is set on the Dodo product, and a payment is
 *  matched by product, never amount. `year` is the yearly total. */
/** `kind` is who the cup is for. `credits` is AI diagrams a month (Espresso's need a verified sign-in).
 *  `rollover` is how many months unused credits carry over, so a balance tops out at `creditCap`.
 *  `parallel` is how many diagrams a plan can have open as studio tabs, and so drawing at once.
 *  `founding` marks a price that stays locked while the subscription stays active. */
export const tiers={
 espresso:{name:'Espresso',kind:'Free',line:'A quick shot, on us',credits:3,rollover:0,edit:false,badge:true,parallel:1,founding:false,usd:{month:0,year:0}},
 latte:{name:'Latte',kind:'Creator',line:'Smooth, every day',credits:40,rollover:1,edit:true,badge:false,parallel:3,founding:false,usd:{month:12,year:108}},
 affogato:{name:'Affogato',kind:'Studio',line:'The good stuff, by the series',credits:150,rollover:1,edit:true,badge:false,parallel:5,founding:true,usd:{month:24,year:216}},
} as const;
export type TierId=keyof typeof tiers;
export type PaidTier=Exclude<TierId,'espresso'>;
export type Interval='month'|'year';
export const paidTiers:PaidTier[]=['latte','affogato'];
/** What a plan costs per month on each billing, and per AI diagram. Cents are rounded, never floored. */
export const perMonth=(t:TierId,i:Interval)=>Math.round((i==='year'?tiers[t].usd.year/12:tiers[t].usd.month)*100)/100;
export const perDiagram=(t:PaidTier,i:Interval)=>Math.round(perMonth(t,i)/tiers[t].credits*100)/100;
/** Annual's saving against paying monthly for a year, as a whole percentage, and as months free. */
export const annualSaving=(t:PaidTier)=>Math.round((1-tiers[t].usd.year/(tiers[t].usd.month*12))*100);
export const monthsFree=(t:PaidTier)=>Math.round(12-tiers[t].usd.year/tiers[t].usd.month);
/** The most plan credits a balance can hold: this month's plus what carried over. Founding credits
 *  (`launch`) sit on top and are never clamped by it, so an Espresso account can hold 3 + 10. */
export const creditCap=(t:TierId)=>tiers[t].credits*(1+tiers[t].rollover);
export const usd=(v:number)=>`$${Number.isInteger(v)?v:v.toFixed(2)}`;
export const intervals:Interval[]=['month','year'];
/** A paid tier outranks the one below it: an account with two live subscriptions gets the better one. */
export const rank=(t:TierId)=>t==='affogato'?2:t==='latte'?1:0;
/** Dodo product setting for a tier and billing interval, e.g. DODO_PRODUCT_LATTE_MONTHLY. */
export const productSetting=(t:PaidTier,i:Interval)=>`DODO_PRODUCT_${t.toUpperCase()}_${i==='month'?'MONTHLY':'ANNUAL'}`;
export const offer={currency:'USD',provider:'Dodo Payments',contact:'foundingteam@kritxlabs.com'} as const;
export const DAY_MS=86400000;
/** Launch: the first 2,000 accounts get 10 founding credits, to use within 90 days, on top of the
 *  monthly free ones. Counted from accounts themselves, and granted inside the same insert that
 *  checks the count, so the pool cannot be raced past. */
export const launch={
 accounts:2000,
 credits:10,
 days:90,
 handle:'UnCorped',
 url:'https://x.com/UnCorped',
} as const;
/** What AI may cost us, per plan, in US dollars. Claude Haiku 5.5 answers first and GPT-6 Luna is
 *  the fallback; on paid plans a diagram that fails validation gets one Claude Sonnet 5.5 rescue,
 *  within the account's monthly rescue cap. People never pick a model, so plan copy never names one.
 *  - `perCreditUsd`: the most one drawing may spend across every attempt. A drawing that fails gives its credit
 *    back, so one credit can pay for another try, up to the wallet's daily failure limit.
 *  - `rescueUsdMonth`: the most an account's rescues may spend in a month.
 *  - `fairUseDay`: AI diagrams one account may start in a UTC day, drawing or drawn (failures give theirs back).
 *  - `freePoolUsdMonth`: once free monthly credits have spent this in a UTC month, they pause until the
 *    next one. Instant imports never pause, and paid credits never wait on free ones.
 *  - `foundingPoolUsdMonth`: the same for founding credits on Espresso accounts, a budget of their own; on a
 *    paid plan founding credits never pause. */
export const ai={
 perCreditUsd:{espresso:.05,latte:.08,affogato:.08},
 rescueUsdMonth:{espresso:0,latte:.5,affogato:1.5},
 fairUseDay:{espresso:10,latte:100,affogato:300},
 freePoolUsdMonth:60,
 foundingPoolUsdMonth:100,
} as const satisfies {perCreditUsd:Record<TierId,number>;rescueUsdMonth:Record<TierId,number>;fairUseDay:Record<TierId,number>;freePoolUsdMonth:number;foundingPoolUsdMonth:number};
export const cents=(v:number)=>v<100?`${v}¢`:`$${(v/100).toFixed(2)}`;
export const dollars=(cents:number)=>`$${(cents/100).toFixed(2)}`;
/** The mention is an X handle, so it only belongs in an X post; elsewhere it would be dead text. */
export const shareText=(title:string,network:'x'|'linkedin'|'other'='x')=>
 `Made this animated isometric diagram in about a minute, ready to post anywhere.\n\n"${title}"${network==='x'?`\n\n@${launch.handle}`:''}`;
