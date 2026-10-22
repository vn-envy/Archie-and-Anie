import {escapeXml} from '../../lib/architecture/render.ts';
import {catalog,iconIds} from '../../lib/architecture/icon-catalog.ts';
import {isSoftwareIcon} from '../../lib/architecture/software.ts';
import type {Architecture} from '../../lib/architecture/model.ts';

/** Exit 6's terms (docs/strategy/p2-explain-foundation-plan.md, D12), as one checker for every surface a test reads:
 *  scripts/check-explain-render.ts (every surface Node draws) and scripts/check-shapes-browser.mjs (the studio canvas,
 *  story, PNG source, MP4 frame snapshots and the Worker's /s and /e). WS-D's. */
/** The 8 kind role labels the legend and subtitles use. */
export const ROLE_LABELS=['FRONTEND','COMPUTE','DATABASE','MESSAGING','STORAGE','EXTERNAL','BUILD / CI/CD','SECURITY'];
/** The uppercase catalogue label of every software-family icon. */
export const SOFTWARE_LABELS=new Set(iconIds.filter(isSoftwareIcon).map(id=>catalog[id].label.toUpperCase()));
export const ARCHITECTURE=/architecture/i;
/** The end of the element that starts at `at` (a <g …>), counting nested groups. */
export function groupEnd(s:string,at:number){
 let depth=0;const re=/<g[\s>]|<\/g>/g;re.lastIndex=at;
 for(let m=re.exec(s);m;m=re.exec(s)){if(m[0]==='</g>'){if(--depth===0)return re.lastIndex;}else depth++;}
 throw new Error('unclosed group');
}
/** Markup text as written: the five XML entities and numeric references decoded, so a surface serialised another way
 *  (a browser writes ' where escapeXml wrote &apos;) compares equal (P2 review follow-up 3). */
export const decodeXml=(s:string)=>s.replace(/&(?:(lt|gt|amp|quot|apos)|#(\d+)|#x([0-9a-f]+));/gi,(all,name:string|undefined,dec:string|undefined,hex:string|undefined)=>
 name?({lt:'<',gt:'>',amp:'&',quot:'"',apos:"'"} as Record<string,string>)[name.toLowerCase()]??all:String.fromCodePoint(dec?+dec:parseInt(hex!,16)));
/** A kinded view's slot caption for a component (P3 plan 3.6): its own slot= or at= text, else a cycle member's
 *  STAGE n. Undefined when it has none. */
export function slotOf(a:Pick<Architecture,'view'>,id:string):string|undefined{
 const v=a.view;if(!v)return undefined;
 if(v.slots&&Object.hasOwn(v.slots,id))return v.slots[id];
 const i=v.kind==='cycle'?(v.loop??[]).indexOf(id):-1;return i<0?undefined:`STAGE ${i+1}`;
}
/** Every software caption D12 names that a surface shows: a node subtitle, a tooltip that is not just the component's
 *  description (a ` · role` suffix), COMPONENT ROLES, the word architecture, a role label or a software icon's catalogue
 *  label. A slot caption (data-slot, P3 plan 3.6) is not a subtitle, but it must be the view's own slot, at or default
 *  text for that component, so it can never carry catalogue text. */
export function softwareCaptions(surface:string,a:Pick<Architecture,'nodes'>&Partial<Pick<Architecture,'view'>>):string[]{
 const found:string[]=[];
 for(const m of surface.matchAll(/<g data-node="([^"]*)"/g)){
  let inner=surface.slice(m.index,groupEnd(surface,m.index!));const n=a.nodes.find(x=>escapeXml(x.id)===m[1]);
  inner=inner.replace(/<text class="aa-mono" data-slot="1"[^>]*>([^<]*)<\/text>/g,(_,text:string)=>{
   const want=n&&slotOf(a,n.id);if(want===undefined||decodeXml(text)!==want)found.push(`${m[1]}: slot ${JSON.stringify(decodeXml(text))} is not the view's`);return '';});
  if(inner.includes('class="aa-mono"'))found.push(`${m[1]}: a subtitle`);
  // A playing story (lib/studio/story-player.ts) moves the tooltip into the group's aria-description.
  const title=inner.match(/<title>([^<]*)<\/title>/)?.[1]??inner.match(/^<g\b[^>]*\saria-description="([^"]*)"/)?.[1];
  if(n&&(title===undefined||decodeXml(title)!==n.description))found.push(`${m[1]}: tooltip ${JSON.stringify(title)}`);
 }
 if(surface.includes('COMPONENT ROLES'))found.push('COMPONENT ROLES');
 for(const m of surface.matchAll(/.{0,30}architecture.{0,30}/gi))found.push(`the word: ${m[0]}`);
 const text=surface.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g,'').match(/>[^<]+</g)?.map(t=>t.slice(1,-1).trim())??[];
 for(const t of text){
  for(const r of ROLE_LABELS)if(new RegExp(`(^|[^A-Z])${r.replace(/[/]/g,'\\/')}([^A-Z]|$)`).test(t))found.push(`role label ${r} in ${JSON.stringify(t)}`);
  if(SOFTWARE_LABELS.has(t))found.push(`software label ${t}`);
 }
 return found;
}
/** The software-family icons a surface draws, by data-icon. */
export const softwareIcons=(surface:string)=>[...surface.matchAll(/data-icon="([^"]+)"/g)].map(m=>m[1]).filter(isSoftwareIcon);
