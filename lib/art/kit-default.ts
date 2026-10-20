import data from '../architecture/kit-art-all.json';
import type {CsId,IconArt} from '../shapes/types.ts';
/** The drawn art of every registry id, retired ones included, for Node (D8): kitArt answers from it after the bundled
 *  six and the loaded art, so scripts, tests and goldens draw any id with no fetch. Every bundle (rsc, ssr, client)
 *  resolves this module to lib/art/kit-none.ts instead (build/art-env-plugin.ts), so it never reaches a chunk;
 *  check-startup (j) proves it on the built files. Import it only from lib/architecture/kit-art.ts. */
export const KIT_ART_ALL:Readonly<Record<CsId,IconArt>>|null=(data as unknown as {art:Record<CsId,IconArt>}).art;
