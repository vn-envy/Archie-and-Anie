/** Credits are sold in packs and each pack carries its own life. `days` is frozen onto the order
 *  at checkout, so changing a pack here never moves the expiry of credits already sold. */
export const plans = {
 starter:{name:'Starter',cents:399,credits:5,days:60,description:'Five diagrams, two months to use them.'},
 builder:{name:'Builder',cents:999,credits:25,days:120,description:'A diagram a week for a whole quarter.'},
 pro:{name:'Pro',cents:1999,credits:125,days:180,description:'Every service you own, drawn twice over.'},
} as const;
export type PlanId=keyof typeof plans;
export const planIds=Object.keys(plans) as PlanId[];
export const offer={currency:'USD',provider:'Dodo Payments',name:'Architecture asset set'} as const;
export const dollars=(cents:number)=>`$${(cents/100).toFixed(2)}`;
/** What one generation works out at, which is the number the packs are actually compared on. */
export const perCredit=(id:PlanId)=>{const each=plans[id].cents/plans[id].credits;return each<100?`${Math.round(each)}¢`:dollars(Math.round(each));};
export const DAY_MS=86400000;
/** Launch offer. Checkout stays closed; the first run is on us, one to a wallet, until the pool
 *  is gone. The pool is counted from the jobs themselves — a generation drawn from no pack is a
 *  free one — so there is no separate tally to drift out of step with reality. */
export const launch={
 total:2000,
 perWallet:1,
 handle:'UnCorped',
 url:'https://x.com/UnCorped',
 /** What a diagram will cost once packs open. Shown so the free run reads as a real price
  *  waived, not as a thing with no value. Never show what a generation costs us. */
 priceAfter:16,
} as const;
export const cents=(v:number)=>v<100?`${v}¢`:`$${(v/100).toFixed(2)}`;
/** The mention is an X handle, so it only belongs in an X post; elsewhere it would be dead text. */
export const shareText=(title:string,network:'x'|'linkedin'|'other'='x')=>
 `Turned my architecture into an isometric diagram in about a minute, with an animation I can drop anywhere.\n\n"${title}"${network==='x'?`\n\n@${launch.handle}`:''}`;
