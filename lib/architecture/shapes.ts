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
 case 'click':return solid('M-28-42V37L-9 19 7 44 22 35 6 11H32Z')+l('M-42-31-49-38M-14-44v-11M-39-12h-12',2);
 case 'keyboard':return box(-48,-27,96,54)+[-15,0].map(y=>[-34,-17,0,17,34].map(x=>p(`M${x-5} ${y-4}h10v8h-10Z`,top)).join('')).join('')+p('M-27 11H27V19H-27Z',top);
 case 'gesture':return solid('M-28-46H28V46H-28Z')+l('M-18-32H18M-7 36H7M-40 0H40M-30-10-40 0-30 10M30-10 40 0 30 10',2.5)+disc(0,0,9);
 case 'form':return screen(p('M-32-14H32V-3H-32ZM-32 4H7V15H-32Z',top)+l('M17 10H37M30 3 37 10 30 17',2));
 case 'navigation':return box(-45,-33,63,66)+box(-13,-15,58,54)+l('M-31-13H-5V12H26M17 3 26 12 17 21',2.5)+dot(-32,-24);
 case 'tooltip':return screen(l('M-33 3H5M-33 12H21',1.8))+solid('M-8-49H40V-15H15L4-4V-15H-8Z')+l('M16-33v10',2.5)+dot(16,-40,2);
 case 'state':return solid('M-24-25H24A25 25 0 0 1 24 25H-24A25 25 0 0 1-24-25Z')+disc(23,0,18)+l('M-29 0h17',2.5);
 case 'session':return screen(`<circle cx="-17" cy="-6" r="9" fill="${top}" stroke="${stroke}" stroke-width="1.5"/>`+p('M-33 19Q-33 2-17 2Q-1 2-1 19Z',top)+l('M12-7H33M12 2H27M12 11H21',2));
 case 'search':return screen(`<circle cx="-18" cy="-1" r="12" fill="${top}" stroke="${stroke}" stroke-width="2"/>`+l('M-9 8 1 18M7-7H34M7 1H25',2));
 case 'media':return screen(p('M-36 17-14-9 1 8 14-4 36 17Z',top)+dot(25,-12,5));
 case 'refresh':return disc(0,0,42)+l('M-24-5A25 25 0 0 1 22-12M22-27V-12H7M24 5A25 25 0 0 1-22 12M-22 27V12H-7',3);
 case 'component':return screen(p('M-34-14H-8V15H-34ZM3-14H34V-3H3ZM3 5H34V15H3Z',top))+dot(-21,1,3);
 case 'start':return disc(0,0,43)+p('M-12-22 23 0-12 22Z',top);
 case 'step':return box(-42,-32,84,64)+l('M-24-13H24M-24 0H24M-24 13H7',2)+dot(28,21);
 case 'decision':return solid('M0-46 46 0 0 46-46 0Z')+l('M-10-13Q-10-25 2-23Q19-20 6-7L0-1V7',2.5)+dot(0,18,2.5);
 case 'parallel':return l('M0-45V-21M-34-21V30M0-21V30M34-21V30M-42-21H42M-41 21-34 30-27 21M-7 21 0 30 7 21M27 21 34 30 41 21',3)+box(-44,-26,88,9);
 case 'merge':return l('M-34-41V-5H34V-41M0-41V34M-9 25 0 34 9 25',3)+box(-44,-10,88,10);
 case 'approval':return box(-43,-30,86,60)+p('M-34-23H-22V23H-34Z',top)+l('M-10 0 1 11 23-14',3)+dot(32,20);
 case 'wait':return solid('M-31-44H31V-29L8 0 31 29V44H-31V29L-8 0-31-29Z')+p('M-21 32 0 9 21 32Z',top)+l('M-19-29H19M0-1V8',2);
 case 'retry':return l('M-34-6V-30H33V28H-28M-18 18-28 28-18 38',3)+box(-21,-15,42,34)+l('M-9 1H9',2);
 case 'batch':return [-28,0,28].map(x=>tile(x,-8,13,22)).join('')+solid('M-45 25H45V40H-45Z')+[-31,-10,10,31].map(x=>dot(x,32,3)).join('');
 case 'transform':return box(-45,-31,28,26)+l('M-31 7V28H24M15 19 24 28 15 37',2.5)+solid('M23-21 44 0 23 21 2 0Z')+dot(-31,-18,3);
 case 'encryption':return tile(0,17,42,19)+solid('M-26-12H26V26H-26Z')+l('M-17-12V-28A17 17 0 0 1 17-28V-12',5)+l('M0 2V14',3);
 case 'complete':return disc(0,0,43)+l('M-23 0-6 17 26-19',4);
 case 'model':return solid('M0-46 40-23V23L0 46-40 23V-23Z')+l('M-21-15H21M-21 15H21M-21-15 0 15 21-15M-21 15 0-15 21 15',1.5)+[-21,0,21].map(x=>dot(x,-15,4)+dot(x,15,4)).join('');
 case 'retrieval':return [-24,-8,8].map(y=>tile(-8,y,33,9)).join('')+disc(20,21,17)+l('M32 34 46 48M13 21H27M20 14V28',2);
 case 'plan':return box(-34,-43,68,86)+[-23,0,23].map(y=>p(`M-23 ${y-5}h10v10h-10Z`,top)+l(`M-5 ${y}H21`,2)).join('');
 case 'decompose':return l('M0-20V2H-33V25M0 2V25M0 2H33V25',2)+box(-16,-43,32,24)+[-33,0,33].map(x=>box(x-11,25,22,22)).join('');
 case 'tool':return solid('M-34 35-22 47 16 9Q43 13 44-17L28-3 14-17 29-32Q-1-35 0-7Z')+dot(-22,34,3);
 case 'memory':return box(-35,-42,70,84)+p('M-23-42H17V-13H-23Z',top)+p('M-23 4H23V32H-23Z',top)+l('M-13 14H13M-13 23H6',2)+dot(10,-28,2);
 case 'observe':return solid('M-48 0Q0-57 48 0Q0 57-48 0Z')+disc(0,0,19)+dot(0,0,7);
 case 'safety':return solid('M0-48 39-33V-3C39 20 17 40 0 48C-17 40-39 20-39-3V-33Z')+l('M-14-16 14 12M14-16-14 12',3)+dot(0,29,2);
 case 'context':return box(-42,-35,84,70)+l('M-24-22H-31V22H-24M24-22H31V22H24M-16-14H16M-16-4H16M-16 6H16M-16 16H6',2);
 case 'evaluate':return l('M0-39V35M-34-20H34M-29-20-42 10H-16ZM29-20 16 10H42Z',2)+p('M-42 10Q-29 31-16 10Z',top)+p('M16 10Q29 31 42 10Z',top)+box(-25,35,50,9)+dot(0,-20,4);
 case 'clarify':return solid('M-43-35H43V22H3L-19 42V22H-43Z')+l('M-11-15Q-11-29 3-27Q23-23 6-10L0-5V0',2.5)+dot(0,10,2.5);
 case 'learn':return l('M-37 32V-29M-37 32H39M-27 18-9 4 6 12 33-22M18-22H33V-7',3)+[-27,-9,6,33].map((x,i)=>dot(x,[18,4,12,-22][i],4)).join('')+tile(9,40,29,7);
 // Seven roles the catalogue could not previously draw; see deliverables/jev-evaluation.
 case 'sink':return [-26,0,26].map(x=>l(`M${x} -46v18M${x-7} -34 ${x} -27 ${x+7} -34`,2.2)).join('')+solid('M-42-18H42L28 24H-28Z')+l('M-22 4H22',1.7)+dot(0,34,2.2);
 case 'fanout':return disc(-30,0,13)+l('M-15 0H-2M-2 0V-28H14M-2 0H14M-2 0V28H14',2.2)+[-37,-9,19].map(y=>box(16,y,26,18)).join('')+dot(-30,0,2.6);
 case 'probe':return disc(0,-12,30)+l('M-20-12H-11L-5-25 3 2 9-12H20',2.4)+l('M13 34 23 44 41 24',3.4)+dot(21,-33,2.2);
 case 'schema':return box(-38,-36,76,72)+[-22,0,22].map(y=>p(`M-26 ${y-7}h13v13h-13Z`,top)+l(`M4 ${y}H26`,2)).join('')+dot(30,-28,1.8);
 case 'builder':return [-34,34].map(x=>tile(x,-26,13,10)).join('')+l('M-26-6 -10 6M26-6 10 6',2.2)+solid('M-26 8H26V40H-26Z')+l('M-13 20H13',1.8)+dot(0,30,2.2);
 case 'ingest':return [-20,0,20].map(y=>l(`M-46 ${y}H-18M-25 ${y-7} -18 ${y} -25 ${y+7}`,2.1)).join('')+solid('M-12-34H40V34H-12Z')+l('M-12-14H40',1.5)+dot(28,22,2.1);
 case 'compositor':return solid('M-46-32H46V32H-46Z')+p('M-40-26H-6V26H-40Z',top)+p('M2-26H40V-4H2Z',side)+p('M2 4H40V26H2Z',side)+dot(-23,0,2.6);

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
