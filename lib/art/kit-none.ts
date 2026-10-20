import type {CsId,IconArt} from '../shapes/types.ts';
/** What lib/art/kit-default.ts becomes in every bundle (build/art-env-plugin.ts, D8): no kit art beyond the bundled
 *  six. The Worker loads any other id from /kit/<id>.json (lib/art/worker.ts), the browser through prepare.ts. */
export const KIT_ART_ALL:Readonly<Record<CsId,IconArt>>|null=null;
