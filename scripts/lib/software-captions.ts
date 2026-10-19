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
/** Every software caption D12 names that a surface shows: a node subtitle, a tooltip that is not just the component's
 *  description (a ` · role` suffix), COMPONENT ROLES, the word architecture, a role label or a software icon's catalogue
 *  label. */
export function softwareCaptions(surface:string,a:Pick<Architecture,'nodes'>):string[]{
 const found:string[]=[];
 for(const m of surface.matchAll(/<g data-node="([^"]*)"/g)){
  const inner=surface.slice(m.index,groupEnd(surface,m.index!)),n=a.nodes.find(x=>escapeXml(x.id)===m[1]);
  if(inner.includes('class="aa-mono"'))found.push(`${m[1]}: a subtitle`);
  // A playing story (lib/studio/story-player.ts) moves the tooltip into the group's aria-description.
  const title=inner.match(/<title>([^<]*)<\/title>/)?.[1]??inner.match(/^<g\b[^>]*\saria-description="([^"]*)"/)?.[1];
  if(n&&title!==escapeXml(n.description))found.push(`${m[1]}: tooltip ${JSON.stringify(title)}`);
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
