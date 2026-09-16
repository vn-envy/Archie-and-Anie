import type {Kind,Node,Edge} from './model';
export const roles:Record<Kind,{color:string;label:string}>={
 client:{color:'#357ac9',label:'Frontend'},service:{color:'#8060c9',label:'Compute'},database:{color:'#208c8c',label:'Database'},queue:{color:'#bd7d24',label:'Messaging'},storage:{color:'#208c8c',label:'Storage'},external:{color:'#357ac9',label:'External'},pipeline:{color:'#8060c9',label:'Build / CI/CD'},security:{color:'#357ac9',label:'Security'}
};
export function roleColor(kind:Kind,dark:boolean){return dark?({client:'#80b7f3',service:'#b49aef',database:'#6bc7c7',queue:'#e6b86f',storage:'#6bc7c7',external:'#80b7f3',pipeline:'#b49aef',security:'#80b7f3'}[kind]):roles[kind].color;}
// Old saved graphs get conservative role upgrades; fresh graphs use schema kinds.
export function visualKind(n:Node):Kind{
 if(/\b(ci\/cd|deployment pipeline|build pipeline|github actions|continuous integration)\b/i.test(n.label))return 'pipeline';
 if(/\b(auth(entication|orization)?|permissions?|security|firewall|identity)\b/i.test(n.label))return 'security';
 return n.kind;
}
export function shape(kind:Kind,color:string,dark:boolean,active=false,secondary=color){
 const light=dark?'#31394d':'#f6f8fc',ink=active?'#ffffff':color;
 const face=active?color:light;
 const poly=(d:string,fill:string,opacity=1)=>`<path d="${d}" fill="${fill}" opacity="${opacity}" stroke="${color}" stroke-width="1.2" stroke-linejoin="round"/>`;
 const line=(d:string)=>`<path d="${d}" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
 const cube=(x:number,y:number,w:number,h:number)=>`<g transform="translate(${x} ${y})">${poly(`M${-w} 0 0 ${w/2} 0 ${w/2+h} ${-w} ${h}Z`,color,.58)}${poly(`M0 ${w/2} ${w} 0 ${w} ${h} 0 ${w/2+h}Z`,secondary,.82)}${poly(`M0 ${-w/2} ${w} 0 0 ${w/2} ${-w} 0Z`,face)}</g>`;
 switch(kind){
 case 'client':return poly('M-49-53 43-28 55-34-37-59Z',color,.7)+poly('M43-28 55-34 55 31 43 37Z',color,.8)+poly('M-49-53 43-28 43 37-49 12Z',face)+line('M-40-38 33-18M-37-45h1M-29-43h1M-22-41h1M-29-18-36-12-29-3M15-6 22 5 15 11M-5-21-12 7')+poly('M-6 25 9 29 9 51-6 47Z',color,.7)+poly('M-30 49-7 40 29 50 5 60Z',face);
 case 'database':return `<path d="M-49-28v65c0 27 98 27 98 0v-65" fill="${face}" stroke="${color}" stroke-width="1.4"/><path d="M0-9v65c28 0 49-8 49-19v-65Z" fill="${color}" opacity=".2"/><ellipse cy="-28" rx="49" ry="19" fill="${face}" stroke="${color}" stroke-width="1.6"/>`+line('M-49-7c0 25 98 25 98 0M-49 14c0 25 98 25 98 0M-49 35c0 25 98 25 98 0');
 case 'service':return [-40,-8,24].map(y=>cube(0,y,44,22)+`<g transform="translate(0 ${y})">${line('M-33 12-16 20M12 26 34 15')}<circle cx="-8" cy="24" r="2" fill="${ink}"/></g>`).join('');
 case 'queue':return [-40,0,40].map((x,i)=>cube(x,-24+i*12,22,40)+line(`M${x-14} ${-13+i*12}l14 14 14-8M${x-14} ${-13+i*12}v15l14 7 14-7v-15`)).join('');
 case 'storage':return cube(0,5,62,26)+poly('M-54-24-10-45 6-34 48-13 5 9-54-20Z',face)+poly('M-54-20 5 9 5 39-54 10Z',color,.45)+poly('M5 9 48-13 48 17 5 39Z',color,.7)+line('M14 18 38 6');
 case 'pipeline':return line('M-48 30H-8V7H34V-20H62')+cube(-45,18,22,20)+cube(0,-9,22,20)+cube(45,-36,22,20)+line('M-51 20-46 25-38 17M-6-7-1-2 7-10M39-34 44-29 52-37');
 case 'security':return poly('M-3-59 50-34 49 9C47 32 20 55 8 61L-3 53Z',color,.65)+poly('M-14-65 39-40 38 3C36 26 9 49-3 55C-19 38-48 18-49-8L-49-46Z',face)+poly('M-14-48 25-30 24-1C22 16 5 33-3 38C-16 24-35 11-35-8V-35Z',secondary,.35)+line('M-25-7-12 9 12-13');
 case 'external':return `<path d="M-49 29C-73 7-53-20-32-16C-22-53 29-57 42-19C76-19 76 29 45 36L-16 55Z" fill="${color}" opacity=".7"/><path d="M-49 17C-73-5-53-32-32-28C-22-65 29-69 42-31C76-31 76 17 45 24L-16 43Z" fill="${face}" stroke="${color}" stroke-width="1.5"/>`+line('M-18-7H16M-1-24V10');
 }
}
export const packetRoles={request:{color:'#357ac9',label:'Request · sphere'},event:{color:'#bd7d24',label:'Event · diamond'},storage:{color:'#208c8c',label:'Data · document'},dependency:{color:'#8060c9',label:'Dependency · ring'}};
export function packetShape(kind:Edge['kind']){
 const c=packetRoles[kind].color;
 if(kind==='event')return `<path d="M0-8 8 0 0 8-8 0Z" fill="${c}" stroke="white" stroke-width="1.5"/>`;
 if(kind==='storage')return `<path d="M-6-8H2L7-3V8H-6Z" fill="${c}" stroke="white" stroke-width="1.4"/><path d="M2-8v5h5M-3 1h6M-3 4h6" fill="none" stroke="white"/>`;
 if(kind==='dependency')return `<circle r="6" fill="white" stroke="${c}" stroke-width="3"/><circle r="1.5" fill="${c}"/>`;
 return `<circle r="6" fill="${c}" stroke="white" stroke-width="1.5"/><circle cx="-2" cy="-2" r="1.6" fill="white" opacity=".75"/>`;
}

// Small, self-contained vector sculptures. Shared geometry keeps shading and
// proportions consistent; no image-generation call is needed to reuse a shape.
export function iconShape(id:import('./icon-catalog').IconId,color:string,secondary:string,dark:boolean,active=false):string{
 if(['client','service','database','queue','storage','external','pipeline','security'].includes(id))return shape(id as Kind,color,dark,active,secondary);
 const face=active?color:dark?'#31394d':'#f6f8fc',ink=active?'#fff':color;
 const p=(d:string,fill=face,stroke=color)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/>`;
 const l=(d:string,c=ink,w=2)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
 const prism=(d:string,dx=9,dy=7)=>`<g transform="translate(${dx} ${dy})">${p(d,secondary)}</g>${p(d)}`;
 const block=(x:number,y:number,w=22,h=24)=>`<g transform="translate(${x} ${y})">${p(`M${-w} 0 0 ${w/2} 0 ${w/2+h} ${-w} ${h}Z`,color)}${p(`M0 ${w/2} ${w} 0 ${w} ${h} 0 ${w/2+h}Z`,secondary)}${p(`M0 ${-w/2} ${w} 0 0 ${w/2} ${-w} 0Z`)}</g>`;
 const disk=(x:number,y:number,r:number)=>`<ellipse cx="${x+7}" cy="${y+7}" rx="${r}" ry="${r*.78}" fill="${secondary}"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*.78}" fill="${face}" stroke="${color}" stroke-width="2"/>`;
 switch(id){
 case 'gateway':return prism('M-57 40V-40L0-63 49-39V40H27V-24L0-37-35-24V40Z')+l('M-67 6H-14M-23-3-14 6-23 15M10 6H65M56-3 65 6 56 15',secondary,3);
 case 'load_balancer':return block(-44,-5,19,26)+l('M-20 10H8V-42H31M8 10H31M8 10V50H31',secondary,3)+[-47,-2,43].map(y=>block(45,y,16,18)).join('');
 case 'cache':return prism('M-48-33H38V37H-48Z')+p('M-4-52-30 3H-9L-17 49 27-13H5L18-52Z',secondary)+[-24,0,24].map(x=>l(`M${x}-43v-10M${x}47v10`)).join('');
 case 'worker':return prism('M-48-31-28-46H25L45-29V30L26 44H-29L-48 27Z')+p('M-17-31H18V-20H-17Z',secondary)+l('M-29-1H-18M16-1H27M-24 22H23',ink,5)+block(50,30,14,17);
 case 'scheduler':return disk(-5,-3,54)+l('M-5-36V-3L20 12',secondary,5)+[-34,25].map(x=>l(`M${x}-26v6M${x}18v6`)).join('')+p('M-24-59V-67H13V-59Z',secondary);
 case 'container':return p('M-59-25 13-54 61-26-12 6Z')+p('M-59-25-12 6V57L-59 25Z',color)+p('M-12 6 61-26V25L-12 57Z',secondary)+[-45,-29].map(x=>l(`M${x}-10v35`,face)).join('')+l('M4 6V43M23-3V34M43-12V24',face);
 case 'cluster':return l('M-40 30V-10H38V30M0-10V-45',secondary,3)+block(0,-45,24,23)+block(-40,15,24,23)+block(40,15,24,23);
 case 'function':return prism('M-3-61 48-35V26L-3 55-54 27V-34Z')+l('M-13-28H9M-4-28-16 25M-27-2H12M17 8 29 26M29 8 17 26',active?'#fff':secondary,4);
 case 'cli':return prism('M-58-43 49-24V45L-58 25Z')+l('M-58-27 49-8')+l('M-40-13-26 1-40 11M-15 16 12 21',secondary,4)+l('M-47-35h2M-37-33h2M-27-31h2');
 case 'library':return [-36,-4,28].map((x,i)=>prism(`M${x} -48 ${x+21} -40V45L${x} 37Z`,7,4)+l(`M${x+5} -32l11 4M${x+5} 21l11 4`,i===1?secondary:ink)).join('');
 case 'compiler':return prism('M-57-36 0-61 54-34 15 12V43L-10 55V12Z')+l('M-57-36 0-9 54-34M0-9V17',secondary,3)+l('M-32-33-23-23M-16-40-7-30M8-41 17-31',secondary,3)+p('M-10 55 15 43 28 50 3 64Z',secondary);
 case 'plugin':return prism('M-45-36H-18C-26-62 20-62 12-36H40V-9C65-17 65 27 40 19V45H12C20 20-26 20-18 45H-45V19C-20 27-20-17-45-9Z');
 case 'runtime':return [-46,-24,0,24,46].map(x=>l(`M${x}-39v-18M${x}39v18`,secondary,3)).join('')+prism('M-47-39H39V39H-47Z')+p('M-27-22H19V22H-27Z',secondary)+p('M-12-12 9 0-12 12Z',active?color:face,face);
 case 'bridge':return prism('M-62 43V-17Q-4-76 54-17V43H32V-7Q-4-44-40-7V43Z')+l('M-67 0H-35M25 0H65',secondary,4)+p('M-59 43-38 33-23 42-44 52Z',secondary)+p('M32 43 54 33 69 42 47 52Z',secondary);
 case 'collector':return [-45,0,45].map(x=>disk(x,-45,12)).join('')+l('M-45-31V-17H0M45-31V-17H0M0-31V-6',secondary,3)+prism('M-45-12H36L8 20V47L-15 57V20Z');
 case 'scraper':return [-44,0,44].map(x=>block(x,30,17,17)).join('')+prism('M-56-42H47V-21H27V8H12V-21H-17V8H-32V-21H-56Z')+l('M-44 5V22M0 5V22M44 5V22',secondary,3);
 case 'timeseries':return `<path d="M-48-24v64c0 23 96 23 96 0v-64" fill="${face}" stroke="${color}" stroke-width="1.6"/><ellipse cy="-24" rx="48" ry="19" fill="${face}" stroke="${color}" stroke-width="1.6"/>`+l('M-38 16-25 16-19-3-9 36 0 10 11 10 18-8 25 26 38 21',secondary,3)+l('M-48 39c0 23 96 23 96 0');
 case 'query':return p('M16 14 31 5 66 42 53 55Z',secondary)+disk(-13,-17,41)+l('M-35-22H8M-35-10H-9M-35 2H0',secondary,3);
 case 'alert':return prism('M-52 28-36 5V-21C-36-57 29-57 29-21V5L45 28Z')+disk(-4,40,13)+l('M-4-54v-10M-62-26-69-34M55-26 62-34',secondary,3);
 case 'dashboard':return prism('M-58-44 50-24V41L-58 22Z')+p('M-47-26-21-21V4L-47-1Z',secondary)+l('M-9-19 34-11M-9-7 20-2',secondary,3)+l('M-45 12-27 4-13 15 8 6 33 19',ink,3);
 case 'registry':return [-40,-8,24].map(y=>prism(`M-47 ${y} 42 ${y+12}V${y+35}L-47 ${y+23}Z`,7,3)+p(`M-15 ${y+9} 12 ${y+13}V${y+23}L-15 ${y+19}Z`,secondary)).join('');
 case 'discovery':return disk(-4,-5,51)+`<ellipse cx="-4" cy="-5" rx="31" ry="24" fill="none" stroke="${color}"/><ellipse cx="-4" cy="-5" rx="14" ry="11" fill="none" stroke="${color}"/>`+p('M-4-5 8-44 43-14Z',secondary)+[-31,24].map((x,i)=>`<circle cx="${x}" cy="${i?19:-13}" r="5" fill="${ink}"/>`).join('');
 default:return shape('service',color,dark,active);
 }
}
