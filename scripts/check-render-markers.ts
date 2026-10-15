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
for(const [name,a] of graphs)for(const o of [{},{dark:true},{animated:true},{interactive:true},{mono:true},{dark:true,mono:true}]){
 const svg=renderSvg(a,o);arrows(svg,`${name} ${JSON.stringify(o)}`,a.edges.length);
 // Mono repaints colours after rendering, so the marker stroke is grey and its id names that grey.
 if(o.mono)for(const [id,stroke] of markers(svg))assert.equal(id,`arrow-${stroke.slice(1)}`);
}
ok();
const science=(importSource('flowchart LR\n  L[Learner] --> T[Teacher]\n  T --> Q[Quiz]\n  S[Sunlight] --> F[Leaf]\n  F --> O[Oxygen]') as {architecture:Architecture}).architecture;
const software=(importSource('flowchart LR\n  C[Customer] --> W[Web app]\n  W --> A[API]\n  A --> D[(Postgres)]') as {architecture:Architecture}).architecture;
for(const o of [{},{animated:true}]){
 const s=renderSvg(science,o),w=renderSvg(software,o);arrows(s,'science',science.edges.length);arrows(w,'software',software.edges.length);
 assert(!s.includes('COMPONENT ROLES')&&!/>SERVICE</.test(s),'a lesson gets no software legend or SERVICE subtitles');
 assert(w.includes('COMPONENT ROLES')&&/>SERVICE</.test(w)&&/>DATABASE</.test(w),'a software diagram keeps both');
}
ok();
console.log(`PASS: ${checks} render checks (${graphs.length} diagrams in 6 looks: explicit arrowhead colours, one marker per colour, mono ids; no software vocabulary on a lesson).`);
