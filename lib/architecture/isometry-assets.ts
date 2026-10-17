import '../art/default.ts';
import type {IconId} from './icon-catalog';
import {artMarkup,libraryArt} from './node-art.ts';
/** Inline SMIL shares the diagram clock; clean drawings provide deterministic exports and reduced motion.
 *  The artwork is keyed by icon, then state, so an icon's six near-identical variants sit side by side and gzip (what
 *  the Worker's size limit measures) finds the repeats; keyed by state first they were 2 MB apart and 2.4x larger.
 *  The drawing itself (state key, speed and reduced-motion wrapper) lives in node-art.ts, which kit shapes share. */
export function isometryShape(id:IconId,dark:boolean,active=false,animated=false,speed=1,mono=false):string{
 return artMarkup(libraryArt(id),{dark,active,animated,speed,mono});
}
