import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {parseEnv} from 'node:util';
import {generateArchitectureViaDeepSeek} from '../../lib/architecture/generate-deepseek.ts';
import {renderSvg,renderHtml} from '../../lib/architecture/render.ts';
import {fromArchitecture,disconnectedSteps} from '../../lib/story/model.ts';
const document=await readFile('docs/chatgpt-codex-architecture.md','utf8');
const keys=parseEnv(await readFile('../work/launch-review/private-config/.env','utf8'));
const out='../outputs/ux-stories';await mkdir(out,{recursive:true});
const start=Date.now();
try{
 const result=await generateArchitectureViaDeepSeek(document,{deepseek:keys.DEEPSEEK_API_KEY,typesafe:keys.TYPESAFE_API_KEY});
 const report={scope:'Live DeepSeek extraction + conditional TypeSafe repair of a public, authored conceptual fixture. Not a production wallet/Turnstile test.',elapsedMs:Date.now()-start,nodes:result.architecture.nodes.length,edges:result.architecture.edges.length,boundaries:result.architecture.boundaries.length,usage:result.usage,verification:result.verification,flowChecks:result.architecture.flows.map(f=>({label:f.label,disconnectedSteps:disconnectedSteps(result.architecture,fromArchitecture(result.architecture,f.id).scenes)})),totalCostUsd:result.usage.costUsd};
 await writeFile(`${out}/chatgpt-live-result.json`,JSON.stringify(result,null,2));await writeFile(`${out}/chatgpt-live-report.json`,JSON.stringify(report,null,2));await writeFile(`${out}/chatgpt-live.svg`,renderSvg(result.architecture));await writeFile(`${out}/chatgpt-live.html`,renderHtml(result.architecture));console.log(JSON.stringify(report,null,2));
}catch(e){const report={ok:false,elapsedMs:Date.now()-start,error:e.message,usage:e.usage};await writeFile(`${out}/chatgpt-live-report.json`,JSON.stringify(report,null,2));console.error(JSON.stringify(report));process.exitCode=1;}
