import '../art/default.ts';
import {artFor} from '../art/source.ts';
import {kitArt} from './kit-art.ts';
import type {ArtState,CsId,Family as ShapeFamily,IconArt} from '../shapes/types.ts';
import {catalog,iconGroups,nodeIcon,type Family,type IconId} from './icon-catalog.ts';
import type {Architecture,Kind,Node} from './model.ts';
import {componentColorsOf,type ComponentPalette} from './palette.ts';
export {componentColorsOf};
/** What a node is drawn with, decided once (docs/strategy/p2-explain-foundation-plan.md, D6 and section 3.5): one of
 *  the diagram's own kit shapes when the node names one the diagram holds (node.shape, which D17 restricts to registry
 *  ids), else its library icon (node.icon, then node.kind). Every surface asks here, so render, story, studio, card,
 *  share and video cannot disagree about a node. For a library id the markup is exactly what isometry-assets.ts drew
 *  before it delegated here.
 *
 *  `label`, `family`, `group` and `kind` describe the drawing, not the node: the catalogue's entry for a library icon,
 *  the spec's own label and colour family for a kit shape (a kit shape has no catalogue group, and keeps the node's
 *  kind). A spec label is author text: callers escape it like any other. */
export type CatalogFamily=Family;
export type NodeArt={
 key:IconId|CsId;source:'library'|'shape';label:string;
 family:CatalogFamily;group:string|null;kind:Kind;
 /** The six states: library art through the art seam (lib/art/source.ts), a kit shape's from the registry's art,
  *  drawn at build time (kit-art.ts). */
 art():IconArt;
};
/** A kit shape's colour family, named the way icon-catalog.ts names an imported icon's. */
const FAMILIES:Record<ShapeFamily,CatalogFamily>={blue:'interface',violet:'compute',teal:'data',amber:'operations'};
const groupOf=new Map<string,string>(Object.entries(iconGroups as Record<string,readonly string[]>).flatMap(([g,ids])=>ids.map(id=>[id,g] as [string,string])));
const library=new Map<IconId,NodeArt>();
/** The drawing of one library icon. Kept per id: the entry is the same for every node that uses it. */
export function libraryArt(id:IconId):NodeArt{
 let art=library.get(id);
 if(!art){
  const entry=catalog[id];
  art={key:id,source:'library',label:entry.label,family:entry.family,group:groupOf.get(id)??null,kind:entry.kind,art:()=>artFor(id)};
  library.set(id,art);
 }
 return art;
}
export function nodeArt(n:Node,a:Pick<Architecture,'shapes'>):NodeArt{
 const shapes=a.shapes,id=n.shape;
 if(id&&shapes&&Object.hasOwn(shapes,id)){
  const spec=shapes[id];
  return {key:id,source:'shape',label:spec.label,family:FAMILIES[spec.family],group:null,kind:n.kind,art:()=>kitArt(id)};
 }
 return libraryArt(nodeIcon(n));
}
/** The markup for one state: the state key and the animated wrapper are exactly isometry-assets.ts's (a speed other
 *  than 1 rescales every SMIL dur and begin; reduced motion shows the still drawing). */
export function artMarkup(art:NodeArt,o:{dark:boolean;active?:boolean;animated?:boolean;speed?:number;mono?:boolean}):string{
 const {dark,active=false,animated=false,speed=1,mono=false}=o;
 const state=`${mono?'mono-':''}${dark?'dark':'light'}${active&&!mono?'-active':''}` as ArtState;
 const asset=art.art()[state];
 if(!animated)return asset.clean;
 const rate=Number.isFinite(speed)&&speed>0?speed:1;
 const motion=rate===1?asset.animated:asset.animated.replace(/\b(dur|begin)="([\d.]+)s"/g,(_match,attr,value)=>`${attr}="${Number(value)/rate}s"`);
 return `<style>.aa-icon-still{display:none}@media(prefers-reduced-motion:reduce){.aa-icon-loop{display:none}.aa-icon-still{display:inline}}</style><g class="aa-icon-loop">${motion}</g><g class="aa-icon-still">${asset.clean}</g>`;
}
/** A stand-alone picture of the art in one palette, for an <img>: the inspector and library thumbnails of a kit
 *  shape, which has no file under /icon-library. The palette names its state (light, dark, mono-light, mono-dark). */
export function artDataUri(art:NodeArt,palette:ComponentPalette):string{
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-65 -65 130 130">${art.art()[palette].clean}</svg>`);
}
