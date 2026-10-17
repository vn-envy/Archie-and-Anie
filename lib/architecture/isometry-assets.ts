import '../art/default.ts';import {artFor} from '../art/source.ts';import type {ArtState} from '../shapes/types.ts';
import type {IconId} from './icon-catalog';
/** Inline SMIL shares the diagram clock; clean drawings provide deterministic exports and reduced motion.
 *  The artwork is keyed by icon, then state, so an icon's six near-identical variants sit side by side and gzip (what
 *  the Worker's size limit measures) finds the repeats; keyed by state first they were 2 MB apart and 2.4x larger. */
export function isometryShape(id:IconId,dark:boolean,active=false,animated=false,speed=1,mono=false):string{
 const state=`${mono?'mono-':''}${dark?'dark':'light'}${active&&!mono?'-active':''}` as ArtState;
 const asset=artFor(id)[state];
 if(!animated)return asset.clean;
 const rate=Number.isFinite(speed)&&speed>0?speed:1;
 const motion=rate===1?asset.animated:asset.animated.replace(/\b(dur|begin)="([\d.]+)s"/g,(_match,attr,value)=>`${attr}="${Number(value)/rate}s"`);
 return `<style>.aa-icon-still{display:none}@media(prefers-reduced-motion:reduce){.aa-icon-loop{display:none}.aa-icon-still{display:inline}}</style><g class="aa-icon-loop">${motion}</g><g class="aa-icon-still">${asset.clean}</g>`;
}
