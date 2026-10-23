import {isometryShape} from './isometry-assets.ts';
import {artMarkup,libraryArt} from './node-art.ts';
import {diagramPalette} from './palette.ts';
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
/** carries= tokens (D18, 3.9): what an edge carries, drawn in place of its kind's packet, in SMIL, in the player and in
 *  the legend. Each has its own colour (coin is the kit's money gold, G3) and its own outline, so mono (every packet in
 *  ink) and reduced motion still tell them apart. */
export const carryRoles:Record<Carry,{color:string;label:string}>={water:{color:'#357ac9',label:'Water · droplet'},coin:{color:'#dcae3c',label:'Money · coin'},person:{color:'#8060c9',label:'Person · token'},document:{color:'#208c8c',label:'Document · sheet'},spark:{color:'#bd7d24',label:'Energy · spark'}};
// The mono palettes' ink: a token asked to draw in it stays in it; any other fill gives way to the token's own colour.
const inks=[diagramPalette(false,'mono-light').ink,diagramPalette(true,'mono-dark').ink];
function carryShape(token:Carry,c:string,rim:string){
 const line=`fill="none" stroke="${rim}"`;
 if(token==='water')return `<path d="M0-8C2.6-4.4 6-1.6 6 2.4A6 6 0 0 1-6 2.4C-6-1.6-2.6-4.4 0-8Z" fill="${c}" stroke="${rim}" stroke-width="1.4"/><path d="M-3.2 2.8A3.2 3.2 0 0 0-.4 5.6" ${line} stroke-width="1.1" stroke-linecap="round"/>`;
 if(token==='coin')return `<circle r="6.6" fill="${c}" stroke="${rim}" stroke-width="1.4"/><circle r="4" ${line}/><path d="M0-2.2V2.2" ${line} stroke-width="1.3" stroke-linecap="round"/>`;
 if(token==='person')return `<circle cy="-3.8" r="3.2" fill="${c}" stroke="${rim}" stroke-width="1.3"/><path d="M-6 7.5C-6 2.6-3.2.4 0 .4S6 2.6 6 7.5Z" fill="${c}" stroke="${rim}" stroke-width="1.3"/>`;
 if(token==='document')return `<path d="M-3.5-8H7V4.5" fill="none" stroke="${c}" stroke-width="1.6"/><rect x="-6.5" y="-5.5" width="10.5" height="13.5" rx="1" fill="${c}" stroke="${rim}" stroke-width="1.3"/><path d="M-4-1.5h5.5M-4 1.5h5.5M-4 4.5h3.5" ${line}/>`;
 return `<path d="M1.5-8.5-5.5 1H-.5L-1.5 8.5 5.5-1H.5Z" fill="${c}" stroke="${rim}" stroke-width="1.2" stroke-linejoin="round"/>`;
}
/** An edge's packet glyph: its kind's, or with `carries` (an edge's carries= token) that token's. The legend passes a
 *  token as `kind`. Without a token the glyph is today's, byte for byte. */
export function packetShape(kind:Edge['kind']|Carry,colors?:{fill:string;stroke:string},carries?:Carry){
 const token=carries??(kind in packetRoles?undefined:kind as Carry);
 if(token)return carryShape(token,colors&&inks.includes(colors.fill)?colors.fill:carryRoles[token].color,colors?.stroke||'white');
 const k=kind as Edge['kind'],c=colors?.fill||packetRoles[k].color,rim=colors?.stroke||'white';
 if(k==='transfer')return `<path d="M0-8 7-4V4L0 8-7 4V-4Z" fill="${c}" stroke="${rim}" stroke-width="1.3"/><path d="M-7-4 0 0 7-4M0 0V8" fill="none" stroke="${rim}" stroke-width="1.1"/>`;
 if(k==='event')return `<path d="M0-8 8 0 0 8-8 0Z" fill="${c}" stroke="${rim}" stroke-width="1.5"/>`;
 if(k==='storage')return `<path d="M-6-8H2L7-3V8H-6Z" fill="${c}" stroke="${rim}" stroke-width="1.4"/><path d="M2-8v5h5M-3 1h6M-3 4h6" fill="none" stroke="${rim}"/>`;
 if(k==='dependency')return `<circle r="6" fill="${rim}" stroke="${c}" stroke-width="3"/><circle r="1.5" fill="${c}"/>`;
 return `<circle r="6" fill="${c}" stroke="${rim}" stroke-width="1.5"/><circle cx="-2" cy="-2" r="1.6" fill="${rim}" opacity=".75"/>`;
}
/** The packets a legend explains: each edge kind an edge without a token animates, in packetRoles order, then each
 *  carries= token, in carryRoles order (a token replaces its edge's kind, D18). A static drawing has no packets, so it
 *  lists none. With no edge carrying a token, the list is today's. */
export function packetLegend(a:Pick<Architecture,'edges'>,animated:boolean):[string,{color:string;label:string}][]{
 return animated?[...Object.entries(packetRoles).filter(([id])=>a.edges.some(e=>e.kind===id&&!e.carries)),...Object.entries(carryRoles).filter(([id])=>a.edges.some(e=>e.carries===id))]:[];
}
