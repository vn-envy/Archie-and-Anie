import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {analyze} from '../../lib/sync/analyze';
import {accept,digest} from '../../lib/sync/engine';
import {preflight} from '../../lib/sync/evidence';
import {renderSvg} from '../../lib/architecture/render';
import {renderPresentation} from '../../lib/studio/presentation';
import {prepareFixture} from './fixtures';
const source=resolve(process.argv[2]||'../outputs/github-sync-fixtures');
const out=resolve(process.argv[3]||'../outputs/github-sync-pilot');mkdirSync(out,{recursive:true});
const live=process.argv.includes('--live');
if(process.env.SYNC_ENV_FILE)process.loadEnvFile(process.env.SYNC_ENV_FILE);
const manifest=JSON.parse(readFileSync(resolve(source,'manifest.json'),'utf8'));
const records:any[]=[];let spent=0;const started=performance.now();
for(const f of manifest.fixtures){
 const dir=resolve(out,f.id);mkdirSync(dir,{recursive:true});const {state,bundle}=prepareFixture(f,source);
 writeFileSync(resolve(dir,'state.json'),JSON.stringify(state,null,2));writeFileSync(resolve(dir,'bundle.json'),JSON.stringify(bundle,null,2));
 const selection=preflight(state,bundle);console.log(JSON.stringify({id:f.id,relevant:selection.relevant.map(x=>x.path),ignored:selection.ignored}));
 if(!live)continue;if(spent>.20)throw Error('Pilot budget reached');
 const result=await analyze(state,bundle,{deepseek:process.env.DEEPSEEK_API_KEY||'',typesafe:process.env.TYPESAFE_API_KEY||''});
 spent+=result.usage.reduce((s,u)=>s+u.costUsd,0);
 writeFileSync(resolve(dir,'proposal.json'),JSON.stringify(result,null,2));
 // Only simulate acceptance in this local evaluation output. Never update the production studio.
 const accepted=result.status==='review'?null:accept(state,bundle,result,{proposalId:result.id,revision:state.revision});
 if(accepted)writeFileSync(resolve(dir,'accepted-local-simulation.json'),JSON.stringify(accepted,null,2));
 const after=accepted?.project||state.project;
 writeFileSync(resolve(dir,'before.svg'),renderSvg(state.project.architecture,{dark:true,componentPalette:'mono-dark',positions:state.project.positions}));
 writeFileSync(resolve(dir,'after.svg'),renderSvg(after.architecture,{dark:true,componentPalette:'mono-dark',positions:after.positions}));
 writeFileSync(resolve(dir,'after-animated.html'),renderPresentation(after).replace('<script>','<script>const __name=(value)=>value;'));
 writeFileSync(resolve(dir,'after.archie.json'),JSON.stringify(after,null,2));
 const retained=state.project.architecture.nodes.filter(n=>after.architecture.nodes.some(m=>m.id===n.id));
 const preserved=retained.every(n=>{const m=after.architecture.nodes.find(m=>m.id===n.id)!;return n.label===m.label&&n.icon===m.icon&&digest(state.project.positions[n.id])===digest(after.positions[n.id]);});
 const classification=result.status==='review'?'review':result.answer.decision==='unchanged'?'architecture_noop':result.answer.operations.some(o=>o.op==='remove-node')?'architecture_removal':'integration_addition';
 const record={id:f.id,repository:f.repository,prUrl:f.pr_url,base:bundle.base,head:bundle.head,expected:f.expected,classification,classificationMatches:classification===f.expected.classification,status:result.status,reason:result.answer.reason,issues:result.issues,operations:result.answer.operations,usage:result.usage,costUsd:result.usage.reduce((s,u)=>s+u.costUsd,0),costComplete:result.usage.every(u=>u.costComplete),latencyMs:result.latencyMs,preservedExistingPresentation:preserved,changedFiles:bundle.files.length,relevantFiles:selection.relevant.length,initialNodes:state.project.architecture.nodes.length,finalNodes:after.architecture.nodes.length};records.push(record);console.log(JSON.stringify({id:f.id,status:result.status,classification,expected:f.expected.classification,costUsd:record.costUsd,latencyMs:record.latencyMs,reason:record.reason}));
 writeFileSync(resolve(out,'report.json'),JSON.stringify({at:new Date().toISOString(),mode:'local-only',records,totalApiCostUsd:spent,elapsedMs:performance.now()-started,limits:'Five hand-selected scoped fixtures, manually seeded source bindings, no held-out accuracy estimate. Cost is computed from API token usage, not an invoice; excludes hosting and initial baseline creation. Local acceptance is simulation only.'},null,2));
}
