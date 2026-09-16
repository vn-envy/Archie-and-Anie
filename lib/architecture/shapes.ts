import {iconFrames} from './icon-frames.ts';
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
/** A single material system: light front, quiet side, six-unit extrusion.
 * Secondary role colors are confined to small indicators, never whole faces. */
export function rawIconShape(id:import('./icon-catalog').IconId,color:string,secondary:string,dark:boolean,active=false):string{
 return `<g transform="translate(-3 -2)">${sculpture(id,color,secondary,dark,active)}</g>`;
}
export function iconShape(id:import('./icon-catalog').IconId,color:string,secondary:string,dark:boolean,active=false):string{
 const f=iconFrames[id];return `<g transform="translate(${f.x} ${f.y}) scale(${f.scale})">${rawIconShape(id,color,secondary,dark,active)}</g>`;
}
function sculpture(id:import('./icon-catalog').IconId,color:string,secondary:string,dark:boolean,active:boolean):string{
 const mix=(a:string,b:string,t:number)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
 const face=active?mix(color,dark?'#242a38':'#ffffff',.12):mix(color,dark?'#222837':'#ffffff',dark?.84:.94);
 const side=mix(color,dark?'#222837':'#ffffff',dark?.55:.61),top=mix(color,dark?'#222837':'#ffffff',dark?.7:.83);
 const stroke=mix(color,dark?'#b8c7db':'#58677a',dark?.2:.2),ink=active?(dark?'#111722':'#ffffff'):color;
 const p=(d:string,fill=face)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="1.45" stroke-linejoin="round"/>`;
 const l=(d:string,width=2,c=ink)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
 const dot=(x:number,y:number,r=2.3)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${secondary}"/>`;
 const solid=(d:string)=>`<g transform="translate(6 4)">${p(d,side)}</g>${p(d)}`;
 const box=(x:number,y:number,w:number,h:number)=>solid(`M${x} ${y}h${w}v${h}h${-w}Z`);
 const disc=(x:number,y:number,r:number)=>`<ellipse cx="${x+6}" cy="${y+4}" rx="${r}" ry="${r}" fill="${side}" stroke="${stroke}" stroke-width="1.45"/><circle cx="${x}" cy="${y}" r="${r}" fill="${face}" stroke="${stroke}" stroke-width="1.45"/>`;
 const tile=(x:number,y:number,w:number,h:number)=>`<g transform="translate(${x} ${y})">${p(`M${-w} 0 0 ${w*.42} 0 ${w*.42+h} ${-w} ${h}Z`,side)}${p(`M0 ${w*.42} ${w} 0 ${w} ${h} 0 ${w*.42+h}Z`,side)}${p(`M0 ${-w*.42} ${w} 0 0 ${w*.42} ${-w} 0Z`,top)}</g>`;
 const screen=(content:string,stand=false)=>`${stand?p('M-9 22H9V40H27V47H-27V40H-9Z',side):''}${solid('M-49-38H49V27H-49Z')}${l('M-49-24H49',1.2)}${dot(-40,-31,1.5)}${dot(-33,-31,1.5)}${dot(-26,-31,1.5)}${content}`;
 const cylinder=(graph=false)=>`${p('M-43-28V30C-43 49 43 49 43 30V-28Z')}${p('M43-28V30C43 40 25 45 12 45V-13Z',side)}<ellipse cy="-28" rx="43" ry="16" fill="${top}" stroke="${stroke}" stroke-width="1.45"/>${graph?l('M-33 12H-23L-16-2-5 27 5 5H14L22-5 30 14H34'):l('M-43-7C-43 12 43 12 43-7M-43 13C-43 32 43 32 43 13',1.4)}${dot(28,31,2)}`;
 switch(id){
 case 'client':return screen(l('M-23-9-32 0-23 9M23-9 32 0 23 9M5-11-5 11'),true);
 case 'service':return [-30,-3,24].map(y=>tile(0,y,39,15)+l(`M-29 ${y+9}l15 6M14 ${y+16}l15-6`,1.5)+dot(-7,y+19,1.8)).join('');
 case 'database':return cylinder();
 case 'queue':return [-34,0,34].map(x=>box(x-12,-30,24,61)+l(`M${x-8} -17l8 8 8-8M${x-8} -17v19h16v-19`,1.5)+dot(x,21,1.7)).join('');
 case 'storage':return tile(0,6,46,23)+p('M-46 6V-22L-6-39 12-27 46-13V6L0 25Z',side)+p('M-46-22-6-39 12-27 46-13 0 6Z',top)+l('M13 16l21-9',2.5)+dot(-29,10,2);
 case 'external':return solid('M-31 30C-57 30-57-6-35-9C-34-34-11-47 9-33C27-42 45-26 41-9C66-3 61 30 38 30Z')+l('M-22 5H23M15-3 23 5 15 13')+dot(-28,5,2.5);
 case 'pipeline':return l('M-32 19H0V-5H32V-29',1.7)+[-32,0,32].map((x,i)=>tile(x,19-i*24,16,13)+l(`M${x-6} ${19-i*24}l4 4 8-7`,1.6)).join('');
 case 'security':return solid('M0-48 39-33V-3C39 20 17 40 0 48C-17 40-39 20-39-3V-33Z')+p('M0-35 27-25V-3C27 13 12 28 0 34C-12 28-27 13-27-3V-25Z',top)+l('M-15-2-4 9 17-14',2.6)+dot(0,-26,1.8);
 case 'gateway':return solid('M-42 39V-34L0-49 42-34V39H25V-22L0-31-25-22V39Z')+l('M-18 7H18M10-1 18 7 10 15',2.4)+dot(0,-41,2);
 case 'load_balancer':return l('M-18 0H5V-32H28M5 0H28M5 0V32H28',2)+box(-46,-14,25,28)+[-32,0,32].map(y=>box(28,y-10,20,20)+dot(38,y,1.7)).join('');
 case 'cache':return box(-39,-34,78,68)+[-24,-8,8,24].map(x=>l(`M${x} -34v-10M${x} 34v10`,1.7)).join('')+p('M3-23-16 5H-2L-5 23 17-8H3Z',top)+dot(27,23,2);
 case 'worker':return solid('M-30-37H30L42-25V26L30 38H-30L-42 26V-25Z')+p('M-21-19H21V17H-21Z',top)+l('M-12-5H12M-12 4H5',2)+l('M-27 28H17',1.5)+dot(28,28,2.3)+l('M-17-37v-9M17-37v-9',2);
 case 'scheduler':return disc(0,0,43)+l('M0-28V0L18 12',2.8)+l('M0-35v5M35 0h-5M0 35v-5M-35 0h5',1.5)+dot(0,0,2.7);
 case 'container':return p('M-46-23 0-42 46-23 0-4Z',top)+p('M-46-23 0-4V45L-46 26Z',side)+p('M0-4 46-23V26L0 45Z')+[-34,-21,-9].map(x=>l(`M${x} ${x*.42+4}v32`,1.5)).join('')+[10,23,36].map(x=>l(`M${x} ${-x*.42+6}v30`,1.5)).join('')+dot(35,27,1.8);
 case 'cluster':return l('M-29 22V-4H29V22M0-4V-31',1.8)+tile(0,-32,21,17)+tile(-29,20,21,17)+tile(29,20,21,17);
 case 'function':return solid('M0-47 40-24V24L0 47-40 24V-24Z')+l('M-9-22H9M0-22-10 20M-20-1H10M15 8 26 22M26 8 15 22',2.5)+dot(0,-35,1.8);
 case 'cli':return screen(l('M-28-10-16 0-28 10M-5 11H18',2.6));
 case 'library':return [-32,0,32].map(x=>box(x-11,-40,22,80)+p(`M${x-11}-40h5v80h-5Z`,top)+l(`M${x-1} -28h6M${x-1} 25h6M${x-1} 30h6`,1.5)+dot(x+2,-17,1.6)).join('');
 case 'compiler':return solid('M-45-31H45L12 12V34L-12 44V12Z')+l('M-31-20H-16M-7-20H7M16-20H31M0 14V28',2)+p('M-45-31 0-48 45-31 0-15Z',top)+l('M-15-33-20-29-15-25M15-33 20-29 15-25',1.7)+dot(0,-29,2);
 case 'plugin':return solid('M-36-29H-12C-20-52 20-52 12-29H36V-7C59-15 59 23 36 15V37H12C20 14-20 14-12 37H-36V15C-13 23-13-15-36-7Z')+l('M-17-13H6M-17-5H-4',1.5)+dot(17,-16,2);
 case 'runtime':return [-24,-8,8,24].map(x=>l(`M${x} -34v-11M${x} 34v11M-34 ${x}h-11M34 ${x}h11`,1.7)).join('')+box(-34,-34,68,68)+p('M-21-21H21V21H-21Z',top)+p('M-7-11 12 0-7 11Z',ink)+dot(27,27,1.7);
 case 'bridge':return solid('M-45 35V-8Q0-65 45-8V35H29V-4Q0-37-29-4V35Z')+l('M-48 37H-22M22 37H48',2)+l('M-15 5H15M8-2 15 5 8 12',2)+dot(0,-31,2);
 case 'collector':return [-31,0,31].map(x=>`<circle cx="${x}" cy="-34" r="8" fill="${top}" stroke="${stroke}" stroke-width="1.5"/>`+l(`M${x} -26v14H0`,1.5)).join('')+solid('M-35-9H35L10 17V37L-10 44V17Z')+l('M0 3V25',1.7)+dot(0,31,2);
 case 'scraper':return [-31,0,31].map(x=>tile(x,24,14,14)).join('')+solid('M-44-37H44V-21H27V5H17V-21H-17V5H-27V-21H-44Z')+[-31,0,31].map(x=>l(`M${x} 8v9`,1.7)).join('')+dot(0,-29,2);
 case 'timeseries':return cylinder(true);
 case 'query':return solid('M13 12 23 2 48 30 38 40Z')+disc(-10,-12,32)+l('M-27-21H8M-27-12H1M-27-3H8',1.8)+dot(9,-3,1.6);
 case 'alert':return solid('M-39 27-28 10V-11C-28-48 28-48 28-11V10L39 27Z')+p('M-10 33C-10 47 10 47 10 33Z',top)+l('M0-40v-7M-37-25-44-31M37-25 44-31',1.7)+l('M-16 17H16',1.5)+dot(0,-7,2.5);
 case 'dashboard':return screen(p('M-36-15H-12V6H-36Z',top)+l('M-3-13H31M-3-5H22M-36 17-20 10-7 16 10 6 31 16',1.8)+dot(31,-5,1.8));
 case 'registry':return [-31,-5,21].map(y=>box(-40,y,80,19)+p(`M-14 ${y+5}h28v8h-28Z`,top)+dot(30,y+10,1.6)).join('');
 case 'discovery':return disc(0,0,43)+`<circle r="28" fill="none" stroke="${stroke}" stroke-width="1"/><circle r="13" fill="none" stroke="${stroke}" stroke-width="1"/>`+p('M0 0 3-41 33-27Z',top)+l('M0 0 33-27',2)+dot(-25,-12,2.7)+dot(18,24,2.7);
 }
}
export function shape(kind:Kind,color:string,dark:boolean,active=false,secondary=color){return iconShape(kind,color,secondary,dark,active);}
export const packetRoles={request:{color:'#357ac9',label:'Request · sphere'},event:{color:'#bd7d24',label:'Event · diamond'},storage:{color:'#208c8c',label:'Data · document'},dependency:{color:'#8060c9',label:'Dependency · ring'}};
export function packetShape(kind:Edge['kind']){
 const c=packetRoles[kind].color;
 if(kind==='event')return `<path d="M0-8 8 0 0 8-8 0Z" fill="${c}" stroke="white" stroke-width="1.5"/>`;
 if(kind==='storage')return `<path d="M-6-8H2L7-3V8H-6Z" fill="${c}" stroke="white" stroke-width="1.4"/><path d="M2-8v5h5M-3 1h6M-3 4h6" fill="none" stroke="white"/>`;
 if(kind==='dependency')return `<circle r="6" fill="white" stroke="${c}" stroke-width="3"/><circle r="1.5" fill="${c}"/>`;
 return `<circle r="6" fill="${c}" stroke="white" stroke-width="1.5"/><circle cx="-2" cy="-2" r="1.6" fill="white" opacity=".75"/>`;
}

