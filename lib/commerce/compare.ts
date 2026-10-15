import {tiers,perMonth,perDiagram,usd,type PaidTier} from './offer.ts';

/** Our two closest alternatives, as their own pricing pages list them. Only what those pages say is
 *  shown; anything they do not list reads "Not listed", never "No". Re-check before changing a
 *  figure, and update `checked`. Both price per member; Miro sells AI credits, not diagrams. */
export const checked='15 October 2026';
type Offer={plan:string;monthly:number|null;annual:number;allowance:number;unit:'AI diagrams'|'AI credits';perMember?:boolean;motion:boolean|null};
export const competitors:{name:string;url:string;tiers:Record<PaidTier,Offer>}[]=[
 {name:'Eraser',url:'https://www.eraser.io/pricing',tiers:{
  latte:{plan:'Starter',monthly:20,annual:15,allowance:40,unit:'AI diagrams',perMember:true,motion:null},
  affogato:{plan:'Business',monthly:60,annual:45,allowance:250,unit:'AI diagrams',perMember:true,motion:null},
 }},
 {name:'Miro',url:'https://miro.com/pricing/',tiers:{
  latte:{plan:'Starter',monthly:null,annual:8,allowance:25,unit:'AI credits',perMember:true,motion:null},
  affogato:{plan:'Business',monthly:null,annual:20,allowance:50,unit:'AI credits',perMember:true,motion:null},
 }},
];
const each=(annual:number,allowance:number)=>Math.round(annual/allowance*100)/100;
/** One comparison, ours first: the rows a buyer weighs, in the order they weigh them. */
export function comparison(tier:PaidTier){
 const ours={name:'Archie & Anie',plan:tiers[tier].name,monthly:perMonth(tier,'month'),annual:perMonth(tier,'year'),allowance:tiers[tier].credits,unit:'AI diagrams' as const,perMember:false,motion:true,each:perDiagram(tier,'year')};
 const others=competitors.map(c=>{const o=c.tiers[tier];return {name:c.name,url:c.url,...o,each:each(o.annual,o.allowance)};});
 return {ours,others,cheapest:[ours,...others].every(x=>x===ours||ours.each<x.each),label:(v:number|null)=>v===null?'Not listed on a monthly basis':usd(v)};
}
