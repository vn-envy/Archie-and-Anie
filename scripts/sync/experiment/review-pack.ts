import {readFileSync,writeFileSync,readdirSync,mkdirSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]||'../outputs/sync-semantic-2026-09-27'),phase=process.argv[3]||'main',dir=resolve(root,'runs',phase),out=resolve(root,'blind',phase);mkdirSync(out,{recursive:true});
const hash=(x:unknown)=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const manifest=JSON.parse(readFileSync(resolve(dir,'manifest.json'),'utf8'));
const records=readdirSync(dir).filter(f=>/--(?:luna|deepseek)--\d+\.json$/.test(f)).map(f=>JSON.parse(readFileSync(resolve(dir,f),'utf8')));
const byCase=new Map<string,any[]>();for(const r of records){const xs=byCase.get(r.caseId)||[];xs.push(r);byCase.set(r.caseId,xs);}
const mapping:any[]=[];
for(const c of manifest.cases){const sourcePath=manifest.frozenCaseDirectory?resolve(manifest.frozenCaseDirectory,c.id+'.json'):c.path,fixture=JSON.parse(readFileSync(sourcePath,'utf8')),groups=new Map<string,any>();for(const r of byCase.get(c.id)||[]){const content={answer:r.answer||null,candidate:r.candidate||null};const h=hash(content);if(!groups.has(h))groups.set(h,{sample:hash([phase,c.id,h]).slice(0,12),...content,instances:[]});groups.get(h).instances.push(r.id);}
 const samples=[...groups.values()].map(g=>{mapping.push({sample:g.sample,caseId:c.id,ids:g.instances});return {sample:g.sample,answer:g.answer,candidate:g.candidate,reviewable:!!g.answer&&g.answer.decision!=='review'};});
 writeFileSync(resolve(out,c.id+'.json'),JSON.stringify({caseId:c.id,sourceFile:sourcePath,expected:fixture.expected,scope:fixture.state.scope,baseline:fixture.state.project.architecture,samples},null,2));
}
writeFileSync(resolve(root,`blind-map-${phase}.json`),JSON.stringify(mapping,null,2));console.log(JSON.stringify({phase,cases:byCase.size,records:records.length,distinctCandidates:mapping.length}));
