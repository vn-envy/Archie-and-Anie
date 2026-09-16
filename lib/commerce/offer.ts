export const plans = {
 single:{name:'Single',cents:199,regularCents:299,credits:1,description:'One story, beautifully told.'},
 builder:{name:'Builder',cents:999,regularCents:999,credits:20,description:'For your projects and your next ideas.'},
 pro:{name:'Pro',cents:1999,regularCents:1999,credits:100,description:'For people who keep building.'},
} as const;
export type PlanId=keyof typeof plans;
export const offer={currency:'USD',introductoryCents:199,regularCents:299,provider:'Dodo Payments',name:'Architecture asset set'} as const;
export const dollars=(cents:number)=>`$${(cents/100).toFixed(2)}`;
