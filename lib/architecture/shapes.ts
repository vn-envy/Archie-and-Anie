import {isometryShape} from './isometry-assets.ts';
import {artMarkup,libraryArt} from './node-art.ts';
import type {Architecture,Carry,Kind,Node,Edge} from './model';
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
/** User-authored geometry is already fitted to the shared 130-unit viewport.
 * Colour parameters remain in the API for callers; the supplied four palettes are authoritative. */
export function rawIconShape(id:import('./icon-catalog').IconId,_color:string,_secondary:string,dark:boolean,active=false):string{
 return isometryShape(id,dark,active);
}
export function iconShape(id:import('./icon-catalog').IconId,_color:string,_secondary:string,dark:boolean,active=false,animated=false,speed=1,mono=false):string{
 return artMarkup(libraryArt(id),{dark,active,animated,speed,mono});
}
export function shape(kind:Kind,color:string,dark:boolean,active=false,secondary=color){return iconShape(kind,color,secondary,dark,active);}
export const packetRoles={request:{color:'#357ac9',label:'Request · sphere'},event:{color:'#bd7d24',label:'Event · diamond'},storage:{color:'#208c8c',label:'Data · document'},dependency:{color:'#8060c9',label:'Dependency · ring'},transfer:{color:'#bd7d24',label:'Material / energy · cube'}};
/** An edge's packet glyph. `carries` (an edge's carries= token, D18) is accepted at every call site and drawn by WS-D;
 *  until then, and whenever it is absent, the glyph is today's, byte for byte. */
export function packetShape(kind:Edge['kind'],colors?:{fill:string;stroke:string},carries?:Carry){
 void carries;
 const c=colors?.fill||packetRoles[kind].color,rim=colors?.stroke||'white';
 if(kind==='transfer')return `<path d="M0-8 7-4V4L0 8-7 4V-4Z" fill="${c}" stroke="${rim}" stroke-width="1.3"/><path d="M-7-4 0 0 7-4M0 0V8" fill="none" stroke="${rim}" stroke-width="1.1"/>`;
 if(kind==='event')return `<path d="M0-8 8 0 0 8-8 0Z" fill="${c}" stroke="${rim}" stroke-width="1.5"/>`;
 if(kind==='storage')return `<path d="M-6-8H2L7-3V8H-6Z" fill="${c}" stroke="${rim}" stroke-width="1.4"/><path d="M2-8v5h5M-3 1h6M-3 4h6" fill="none" stroke="${rim}"/>`;
 if(kind==='dependency')return `<circle r="6" fill="${rim}" stroke="${c}" stroke-width="3"/><circle r="1.5" fill="${c}"/>`;
 return `<circle r="6" fill="${c}" stroke="${rim}" stroke-width="1.5"/><circle cx="-2" cy="-2" r="1.6" fill="${rim}" opacity=".75"/>`;
}
/** The packets a legend explains: each edge kind the diagram animates, in packetRoles order. A static drawing has no
 *  packets, so it lists none. WS-D adds the carries= tokens; with no edge carrying one, the list is today's. */
export function packetLegend(a:Pick<Architecture,'edges'>,animated:boolean):[string,{color:string;label:string}][]{
 return animated?Object.entries(packetRoles).filter(([id])=>a.edges.some(e=>e.kind===id)):[];
}
