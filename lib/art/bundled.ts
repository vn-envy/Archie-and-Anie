import artwork from '../architecture/isometry-data.json';
import type {IconId} from '../architecture/icon-catalog.ts';
import type {IconArt} from '../shapes/types.ts';
import {addArtSource} from './source.ts';
/** The whole library, bundled (about 14 MB raw). It joins the chain last, behind any per-id source. Import
 *  lib/art/default.ts, never this file: the default is the one module the Worker's RSC build swaps out (D7). */
const art=artwork as unknown as Record<string,IconArt>;
addArtSource({get:(id:IconId)=>Object.hasOwn(art,id)?art[id]:undefined},'last');
