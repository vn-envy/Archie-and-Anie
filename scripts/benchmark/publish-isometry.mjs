import {readFile,writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {continuousFlows} from '../../lib/architecture/flows.ts';
import {validateArchitecture} from '../../lib/architecture/model.ts';
import {renderSvg,renderHtml,layout} from '../../lib/architecture/render.ts';
import {routeEdges} from '../../lib/architecture/routing.ts';
const sharp=(await import('/Users/kshitijvatsa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp/dist/index.cjs')).default;
const base='../outputs/isometry-live',dest='public/showcase';await mkdir(dest,{recursive:true});await mkdir(`${base}/reviewed`,{recursive:true});
const specs=[['deno','Deno','Runtime layers'],['tauri','Tauri','Desktop dependencies'],['rust-analyzer','rust-analyzer','Language tooling'],['lettuce','Lettuce','Async client'],['prometheus','Prometheus','Metrics pipeline · 2.3.1 docs'],['dify-deployment','Dify · deployment','Services & storage'],['dify-ux-flow','Dify · UX','Keyboard & preview'],['dify-execution-flow','Dify · execution','PTY & stream capture'],['dify-ai','Dify · AI','Models & agent tools']];
const manifest=[];
for(const [id,label,flavour] of specs){let r;try{r=JSON.parse(await readFile(`${base}/${id}.json`,'utf8'))}catch{continue;}const raw=r.architecture,a=continuousFlows(raw);const edits=[];
 if(id==='tauri'){a.flows[0].label='Webview and host dependency tour';a.flows[0].description='An illustrative dependency tour across the JavaScript API, host, runtime adapter and OS webview; not a traced runtime request.';edits.push('Renamed mixed-dependency flow to avoid claiming a traced runtime round trip.');}
 if(id==='rust-analyzer'){a.flows[0].label='Editor and analysis dependency tour';a.flows[0].description='Follow the editor interface and analysis-layer dependencies; this overview does not specify a runtime call sequence.';edits.push('Distinguished crate dependencies from a proven runtime call sequence.');}
 const doc=await readFile(`${base}/${id}.md`,'utf8');validateArchitecture(a,doc);assert.deepEqual(a.edges,raw.edges);assert.deepEqual(continuousFlows(a),a);
 for(const f of a.flows)for(let i=1;i<f.edgeIds.length;i++)assert.equal(a.edges.find(e=>e.id===f.edgeIds[i-1]).target,a.edges.find(e=>e.id===f.edgeIds[i]).source);
 const geo=layout(a),stats={fallbacks:[]},routes=routeEdges(a,geo.points,stats);assert.equal(stats.fallbacks.length,0,`${id}: routing fallback`);
 for(const d of routes.values())assert(!/[LCQSA]/.test(d),`${id}: non-orthogonal edge`);
 const payload={architecture:a,source:r.source,generatedAt:JSON.parse(await readFile(`${base}/report.json`,'utf8')).at,review:{connectedPaths:true,sourceGraphPreserved:true,edits}};
 await writeFile(`public/examples/${id}.json`,JSON.stringify(payload,null,2));if(['tauri','prometheus'].includes(id))await writeFile(`public/examples/${id}-detailed.json`,JSON.stringify(payload,null,2));
 for(const dark of [false,true]){const theme=dark?'dark':'light',svg=renderSvg(a,{dark}),html=renderHtml(a,{dark});assert(!svg.includes('<animate'));assert(html.includes('aa-icon-loop'));await writeFile(`${dest}/${id}-${theme}.svg`,svg);await writeFile(`${dest}/${id}-${theme}.html`,html);await sharp(Buffer.from(svg)).resize({width:2400}).png().toFile(`${dest}/${id}-${theme}.png`);}
 const entry={id,label,flavour,title:a.title,source:r.source,nodes:a.nodes.length,edges:a.edges.length,flows:a.flows.length,icons:[...new Set(a.nodes.map(n=>n.icon))],boundaries:a.boundaries.length,splitTours:JSON.stringify(a.flows)!==JSON.stringify(raw.flows),geometry:{routingFallbacks:stats.fallbacks.length,orthogonal:true},edits};manifest.push(entry);await writeFile(`${base}/reviewed/${id}.json`,JSON.stringify({...payload,checks:entry},null,2));
}
await writeFile(`${dest}/manifest.json`,JSON.stringify(manifest,null,2));await writeFile(`${base}/reviewed/manifest.json`,JSON.stringify(manifest,null,2));console.log(JSON.stringify(manifest));
