import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {renderSvg} from '../lib/architecture/render.ts';
import {importSource} from '../lib/import/index.ts';
import {sample} from '../lib/architecture/sample.ts';
import type {Architecture} from '../lib/architecture/model.ts';

/** Arrowheads Safari can paint (SAF-1) and no software vocabulary on non-software diagrams (PQ-8).
 *  WebKit ignores stroke="context-stroke", so every arrowhead must name its colour, and every edge must point at
 *  the marker of its own colour. Run: node --import tsx scripts/check-render-markers.ts */
let checks=0;const ok=()=>checks++;
const markers=(svg:string)=>new Map([...svg.matchAll(/<marker id="([^"]+)"[^>]*><path [^>]*stroke="([^"]+)"/g)].map(m=>[m[1],m[2]]));
function arrows(svg:string,what:string,edges:number){
 assert(!svg.includes('context-stroke'),`${what}: no context-stroke`);
 const defined=markers(svg),drawn=[...svg.matchAll(/<path data-edge="[^"]*" id="[^"]*"[^>]* stroke="([^"]+)"[^>]*marker-end="url\(#([^)]+)\)"/g)];
 assert.equal(drawn.length,edges,`${what}: every edge has an arrowhead`);
 for(const m of drawn)assert.equal(defined.get(m[2]),m[1],`${what}: edge stroke ${m[1]} uses its own arrowhead`);
 assert.equal(new Set(defined.keys()).size,[...svg.matchAll(/<marker id=/g)].length,`${what}: one marker per colour`);
}
const graphs:[string,Architecture][]=[['sample',sample],...readdirSync('public/examples').filter(n=>n.endsWith('.json')).slice(0,6).map(f=>[f,JSON.parse(readFileSync('public/examples/'+f,'utf8')).architecture] as [string,Architecture]).filter(([,a])=>a)];
// The last look repaints coloured palettes in mono: two hues of the same luminance must still share one marker.
for(const [name,a] of graphs)for(const o of [{},{dark:true},{animated:true},{interactive:true},{mono:true},{dark:true,mono:true},{mono:true,componentPalette:'light' as const,nodePalettes:Object.fromEntries(a.nodes.map((n,i)=>[n.id,i%2?'dark' as const:'light' as const]))}]){
 const svg=renderSvg(a,o);arrows(svg,`${name} ${JSON.stringify(o)}`,a.edges.length);
 // Mono repaints colours after rendering, so the marker stroke is grey and its id names that grey.
 if(o.mono)for(const [id,stroke] of markers(svg))assert.equal(id,`arrow-${stroke.slice(1)}`);
}
ok();
const graph=(src:string)=>(importSource(src) as {architecture:Architecture}).architecture;
const science=graph('flowchart LR\n  L[Learner] --> T[Teacher]\n  T --> Q[Quiz]\n  S[Sunlight] --> F[Leaf]\n  F --> O[Oxygen]');
const software=graph('flowchart LR\n  C[Customer] --> W[Web app]\n  W --> A[API]\n  A --> D[(Postgres)]');
// Every node here falls back to the generic icon; the labels alone say it is software.
const services=graph('flowchart LR\n  A[Orders service] --> B[Payments service]\n  B --> C[Shipping service]');
for(const o of [{},{animated:true}]){
 const s=renderSvg(science,o),w=renderSvg(software,o),v=renderSvg(services,o);arrows(s,'science',science.edges.length);arrows(w,'software',software.edges.length);
 assert(!/>SERVICE</.test(s)&&!s.includes('· Service</title>'),'a lesson gets no SERVICE subtitles or tooltips');
 assert(s.includes('COMPONENT ROLES')&&s.includes('Systems &amp; transformation'),'its colour key stays: the role names fit any subject');
 assert(w.includes('COMPONENT ROLES')&&/>SERVICE</.test(w)&&/>DATABASE</.test(w),'a software diagram keeps both');
 assert.equal(v.match(/>SERVICE</g)?.length,3,'services named as such keep their subtitle');
}
ok();
// Honest rendering (D3): a diagram marked subject 'general' keeps every icon and arrowhead but no software
// vocabulary at all, whatever its nodes are: no subtitle inside any component, no role in its tooltip, no legend.
/** Each component group's markup, nested groups (the icon's own) included. */
const nodeGroups=(svg:string)=>[...svg.matchAll(/<g data-node="/g)].map(m=>{let depth=0;const re=/<g[\s>]|<\/g>/g;re.lastIndex=m.index!;for(let t=re.exec(svg);t;t=re.exec(svg)){if(t[0]==='</g>'){if(--depth===0)return svg.slice(m.index,re.lastIndex);}else depth++;}throw new Error('unclosed component');});
for(const o of [{},{animated:true},{interactive:true},{mono:true,badge:true}])for(const [name,a] of [['science',science],['software',software],['services',services]] as const){
 const g=renderSvg({...a,subject:'general'},o),groups=nodeGroups(g);arrows(g,`${name} general`,a.edges.length);
 assert.equal(groups.length,a.nodes.length,`${name}: every component is drawn`);
 assert(!g.includes('COMPONENT ROLES')&&!g.includes('Component and flow legend'),`${name} ${JSON.stringify(o)}: no legend`);
 for(const [i,group] of groups.entries()){
  assert(!group.includes('class="aa-mono"'),`${name} ${JSON.stringify(o)}: no subtitle on ${a.nodes[i].label}`);
  assert(group.includes(`<title>${a.nodes[i].description}</title>`),`${name}: ${a.nodes[i].label}'s tooltip has no role`);
 }
 assert.equal([...renderSvg(a,o).matchAll(/data-icon="([^"]+)"/g)].map(m=>m[1]).join(),[...g.matchAll(/data-icon="([^"]+)"/g)].map(m=>m[1]).join(),`${name}: the same icons`);
}
ok();
// A kit shape (cs-civic.v2: its court is drawn with the registry gavel) is a component like any other: its arrowheads
// name their colours, its group carries its cs_ id and the gavel's art, and the general subject still holds.
{
 const civic=(JSON.parse(readFileSync('scripts/fixtures/projects/cs-civic.v2.archie.json','utf8')) as {architecture:Architecture}).architecture,gavel=civic.shapes?.['cs_da0bcad3d85d'];
 assert(gavel&&civic.subject==='general','the fixture holds the gavel and is marked general');
 for(const o of [{},{animated:true},{interactive:true},{mono:true,badge:true},{dark:true,componentPalette:'dark' as const}]){
  const g=renderSvg(civic,o),groups=nodeGroups(g),court=groups.find(x=>x.includes('data-node="court"'))!;arrows(g,'cs-civic',civic.edges.length);
  assert(court.includes('data-icon="cs_da0bcad3d85d"')&&!court.includes('class="aa-mono"'),`cs-civic ${JSON.stringify(o)}: the court is the gavel, with no subtitle`);
  assert(!g.includes('COMPONENT ROLES'),`cs-civic ${JSON.stringify(o)}: no legend`);
 }
}
ok();
console.log(`PASS: ${checks} render checks (${graphs.length} diagrams in 7 looks: explicit arrowhead colours, one marker per painted colour, mono ids; no SERVICE subtitles on a lesson, which keeps its colour key; a general subject has no subtitles, roles or legend; a kit shape draws like any component).`);
