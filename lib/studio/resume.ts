import type {Intent} from '../commerce/features.ts';

/** Signing in with GitHub leaves the page. Before it does, the canvas and what the person was
 *  about to unlock are kept in this tab's session storage, and restored when they come back, so
 *  the upgrade continues from the same diagram instead of an empty studio. */
const KEY='aa-resume';
type Resume={project:string;intent:Intent;at:number};
export function stash(project:unknown,intent:Intent){try{sessionStorage.setItem(KEY,JSON.stringify({project:JSON.stringify(project),intent,at:Date.now()} satisfies Resume));}catch{/* Private mode: sign-in still works, the canvas just is not restored. */}}
export function peek():Resume|null{try{const v=JSON.parse(sessionStorage.getItem(KEY)||'null') as Resume|null;return v&&Date.now()-v.at<1800000?v:null;}catch{return null;}}
export function take(){const v=peek();try{sessionStorage.removeItem(KEY);}catch{}return v;}
