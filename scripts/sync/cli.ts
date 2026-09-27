import {readFileSync,writeFileSync,mkdirSync,openSync,closeSync,unlinkSync,renameSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {analyze} from '../../lib/sync/analyze';
import {fetchGithubDiff,resolveTrackedHead} from '../../lib/sync/github';
import {accept} from '../../lib/sync/engine';
import {parseProject} from '../../lib/studio/project';
import type {SyncState} from '../../lib/sync/model';
const [command,statePath,arg,extra]=process.argv.slice(2);
if(!['check','accept'].includes(command)||!statePath)throw Error('Usage: node --import tsx scripts/sync/cli.ts check STATE.json [OUTPUT_DIR] [HEAD_SHA] | accept STATE.json PROPOSAL_DIR PROPOSAL_ID');
if(process.env.SYNC_ENV_FILE)process.loadEnvFile(process.env.SYNC_ENV_FILE);
const source=resolve(statePath),readState=()=>{const s=JSON.parse(readFileSync(source,'utf8')) as SyncState;s.project=parseProject(JSON.stringify(s.project));return s;};
if(command==='check'){
 const state=readState(),head=extra||await resolveTrackedHead(state.repository,state.branch,process.env.GITHUB_TOKEN);
 if(head===state.checkpoint){console.log('Already at the tracked commit. No API analysis or diagram update needed.');process.exit(0);}
 const out=resolve(arg||'../outputs/github-sync-check');mkdirSync(out,{recursive:true});
 const bundle=await fetchGithubDiff(state.repository,state.checkpoint,head,process.env.GITHUB_TOKEN);
 const result=await analyze(state,bundle,{deepseek:process.env.DEEPSEEK_API_KEY||'',typesafe:process.env.TYPESAFE_API_KEY||''});
 writeFileSync(resolve(out,'bundle.json'),JSON.stringify(bundle,null,2));writeFileSync(resolve(out,'proposal.json'),JSON.stringify(result,null,2));
 if(result.candidate)writeFileSync(resolve(out,'candidate.archie.json'),JSON.stringify(result.candidate,null,2));
 console.log(JSON.stringify({status:result.status,proposalId:result.id,reason:result.answer.reason,issues:result.issues,apiCostUsd:result.usage.reduce((s,u)=>s+u.costUsd,0),output:out,stateUnchanged:true},null,2));
}else{
 if(!arg||!extra)throw Error('Explicit proposal directory and ID are required for acceptance');
 const lock=source+'.sync-lock';const fd=openSync(lock,'wx');let temp='';
 try{
  const state=readState(),dir=resolve(arg),proposal=JSON.parse(readFileSync(resolve(dir,'proposal.json'),'utf8')),bundle=JSON.parse(readFileSync(resolve(dir,'bundle.json'),'utf8'));
  const next=accept(state,bundle,proposal,{proposalId:extra,revision:state.revision});temp=source+'.next-'+process.pid;writeFileSync(temp,JSON.stringify(next,null,2),{flag:'wx'});renameSync(temp,source);temp='';console.log(JSON.stringify({checkpoint:next.checkpoint,revision:next.revision,accepted:true}));
 }finally{if(temp)try{unlinkSync(temp);}catch{}closeSync(fd);unlinkSync(lock);}
}
