import type {Kind,Node,Edge} from './model';
export const roles:Record<Kind,{color:string;label:string}>={
 client:{color:'#357ac9',label:'Frontend'},service:{color:'#8060c9',label:'Compute'},database:{color:'#208c8c',label:'Database'},queue:{color:'#d28a30',label:'Messaging'},storage:{color:'#208c8c',label:'Storage'},external:{color:'#6d819b',label:'External'},pipeline:{color:'#c45b93',label:'Build / CI/CD'},security:{color:'#32865b',label:'Security'}
};
export function roleColor(kind:Kind,dark:boolean){return dark?({client:'#80b7f3',service:'#b49aef',database:'#6bc7c7',queue:'#e6b86f',storage:'#6bc7c7',external:'#a5b6d0',pipeline:'#e79ac4',security:'#83caa2'}[kind]):roles[kind].color;}
// Old saved graphs get conservative role upgrades; fresh graphs use schema kinds.
export function visualKind(n:Node):Kind{
 if(/\b(ci\/cd|deployment pipeline|build pipeline|github actions|continuous integration)\b/i.test(n.label))return 'pipeline';
 if(/\b(auth(entication|orization)?|permissions?|security|firewall|identity)\b/i.test(n.label))return 'security';
 return n.kind;
}
export function shape(kind:Kind,color:string,dark:boolean,active=false){
 const light=dark?'#31394d':'#f6f8fc',ink=active?'#ffffff':color;
 const face=active?color:light;
 const poly=(d:string,fill:string,opacity=1)=>`<path d="${d}" fill="${fill}" opacity="${opacity}" stroke="${color}" stroke-width="1.2" stroke-linejoin="round"/>`;
 const line=(d:string)=>`<path d="${d}" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
 const cube=(x:number,y:number,w:number,h:number)=>`<g transform="translate(${x} ${y})">${poly(`M${-w} 0 0 ${w/2} 0 ${w/2+h} ${-w} ${h}Z`,color,.58)}${poly(`M0 ${w/2} ${w} 0 ${w} ${h} 0 ${w/2+h}Z`,color,.82)}${poly(`M0 ${-w/2} ${w} 0 0 ${w/2} ${-w} 0Z`,face)}</g>`;
 switch(kind){
 case 'client':return poly('M-49-53 43-28 55-34-37-59Z',color,.7)+poly('M43-28 55-34 55 31 43 37Z',color,.8)+poly('M-49-53 43-28 43 37-49 12Z',face)+line('M-40-38 33-18M-37-45h1M-29-43h1M-22-41h1M-29-18-36-12-29-3M15-6 22 5 15 11M-5-21-12 7')+poly('M-6 25 9 29 9 51-6 47Z',color,.7)+poly('M-30 49-7 40 29 50 5 60Z',face);
 case 'database':return `<path d="M-49-28v65c0 27 98 27 98 0v-65" fill="${face}" stroke="${color}" stroke-width="1.4"/><path d="M0-9v65c28 0 49-8 49-19v-65Z" fill="${color}" opacity=".2"/><ellipse cy="-28" rx="49" ry="19" fill="${face}" stroke="${color}" stroke-width="1.6"/>`+line('M-49-7c0 25 98 25 98 0M-49 14c0 25 98 25 98 0M-49 35c0 25 98 25 98 0');
 case 'service':return [-40,-8,24].map(y=>cube(0,y,44,22)+`<g transform="translate(0 ${y})">${line('M-33 12-16 20M12 26 34 15')}<circle cx="-8" cy="24" r="2" fill="${ink}"/></g>`).join('');
 case 'queue':return [-40,0,40].map((x,i)=>cube(x,-24+i*12,22,40)+line(`M${x-14} ${-13+i*12}l14 14 14-8M${x-14} ${-13+i*12}v15l14 7 14-7v-15`)).join('');
 case 'storage':return cube(0,5,62,26)+poly('M-54-24-10-45 6-34 48-13 5 9-54-20Z',face)+poly('M-54-20 5 9 5 39-54 10Z',color,.45)+poly('M5 9 48-13 48 17 5 39Z',color,.7)+line('M14 18 38 6');
 case 'pipeline':return line('M-48 30H-8V7H34V-20H62')+cube(-45,18,22,20)+cube(0,-9,22,20)+cube(45,-36,22,20)+line('M-51 20-46 25-38 17M-6-7-1-2 7-10M39-34 44-29 52-37');
 case 'security':return poly('M-3-59 50-34 49 9C47 32 20 55 8 61L-3 53Z',color,.65)+poly('M-14-65 39-40 38 3C36 26 9 49-3 55C-19 38-48 18-49-8L-49-46Z',face)+poly('M-14-48 25-30 24-1C22 16 5 33-3 38C-16 24-35 11-35-8V-35Z',color,.2)+line('M-25-7-12 9 12-13');
 case 'external':return `<path d="M-49 29C-73 7-53-20-32-16C-22-53 29-57 42-19C76-19 76 29 45 36L-16 55Z" fill="${color}" opacity=".7"/><path d="M-49 17C-73-5-53-32-32-28C-22-65 29-69 42-31C76-31 76 17 45 24L-16 43Z" fill="${face}" stroke="${color}" stroke-width="1.5"/>`+line('M-18-7H16M-1-24V10');
 }
}
export const packetRoles={request:{color:'#357ac9',label:'Request · sphere'},event:{color:'#d28a30',label:'Event · diamond'},storage:{color:'#208c8c',label:'Data · document'},dependency:{color:'#8060c9',label:'Dependency · ring'}};
export function packetShape(kind:Edge['kind']){
 const c=packetRoles[kind].color;
 if(kind==='event')return `<path d="M0-8 8 0 0 8-8 0Z" fill="${c}" stroke="white" stroke-width="1.5"/>`;
 if(kind==='storage')return `<path d="M-6-8H2L7-3V8H-6Z" fill="${c}" stroke="white" stroke-width="1.4"/><path d="M2-8v5h5M-3 1h6M-3 4h6" fill="none" stroke="white"/>`;
 if(kind==='dependency')return `<circle r="6" fill="white" stroke="${c}" stroke-width="3"/><circle r="1.5" fill="${c}"/>`;
 return `<circle r="6" fill="${c}" stroke="white" stroke-width="1.5"/><circle cx="-2" cy="-2" r="1.6" fill="white" opacity=".75"/>`;
}
