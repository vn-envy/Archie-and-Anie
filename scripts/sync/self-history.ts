import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {repoBaseline} from '../../lib/facts/repo.ts';
import {compileIr} from '../../lib/ir/compile.ts';
import {project} from '../../lib/studio/project.ts';
import {renderSvg} from '../../lib/architecture/render.ts';
import {renderPresentation} from '../../lib/studio/presentation.ts';
import {accept,propose} from '../../lib/sync/engine.ts';
import {factSync} from '../../lib/sync/fact-sync.ts';
import type {ChangeBundle,ChangeFile,SyncState} from '../../lib/sync/model.ts';
import {lint} from '../benchmark/diagram-lint.ts';

/** Pro dry run on this repository's own history: draw the architecture from code at one commit,
 *  then keep it current through each later commit with the fact-first engine. No model calls.
 *  Usage: node --import tsx scripts/sync/self-history.ts BASE_REF [HEAD_REF] [OUT_DIR] */
const [baseRef='0a508ea',headRef='HEAD',out='docs/evaluations/fact-sync-self-2026-09-27']=process.argv.slice(2);
const git=(...args:string[])=>execFileSync('git',args,{encoding:'utf8',maxBuffer:64*1024*1024});
const sha=(ref:string)=>git('rev-parse',ref).trim();
const CODE=/\.(ts|tsx|js|jsx|mjs|cjs|py|go|rs)$|(^|\/)(package\.json|go\.mod|Cargo\.toml|pyproject\.toml|wrangler\.(toml|jsonc?))$/;
const show=(ref:string,path:string)=>{try{return git('show',`${ref}:${path}`);}catch{return '';}};

function snapshot(ref:string){
 return git('ls-tree','-r','--name-only',ref).trim().split('\n').filter(p=>CODE.test(p)).map(path=>({path,text:show(ref,path)})).filter(f=>f.text.length<600000);
}
function bundle(base:string,head:string):ChangeBundle{
 const files:ChangeFile[]=[];
 for(const row of git('diff','--name-status','-M',base,head).trim().split('\n').filter(Boolean)){
  const [code,a,b]=row.split('\t'),status=code.startsWith('A')?'added':code.startsWith('D')?'removed':code.startsWith('R')?'renamed':'modified';
  const path=status==='renamed'?b:a,previousPath=status==='renamed'?a:undefined;
  const before=status==='added'?'':show(base,previousPath??path),after=status==='removed'?'':show(head,path);
  if(before.includes('\0')||after.includes('\0')||before.length+after.length>400000)continue;
  const raw=git('diff','--no-color','-U3',base,head,'--',...(previousPath?[previousPath,path]:[path]));
  const patch=raw.slice(raw.indexOf('@@')).replace(/\n$/,'');
  files.push({path,...(previousPath?{previousPath}:{}),status,patch:raw.includes('@@')?patch:'',before,after});
 }
 return {repository:'vn-envy/Archie-and-Anie',base,head,complete:true,ancestor:true,files};
}

const baseSha=sha(baseRef),commits=git('rev-list','--reverse','--first-parent',`${baseRef}..${headRef}`).trim().split('\n').filter(Boolean);
const started=performance.now();
const baseline=repoBaseline(snapshot(baseSha),'Archie & Anie');
const first=project(compileIr(baseline.ir).architecture,'dark');
let state:SyncState={version:1,repository:'vn-envy/Archie-and-Anie',branch:'develop',checkpoint:baseSha,revision:0,project:first,bindings:baseline.bindings,lockedNodeIds:[],lockedEdgeIds:[],scope:'System architecture drawn from code facts'};
const baselineMs=performance.now()-started;
mkdirSync(out,{recursive:true});
writeFileSync(join(out,'before.svg'),renderSvg(first.architecture,{dark:true}));
const steps=[],comments:string[]=[];
for(const commit of commits){
 const t=performance.now(),b=bundle(state.checkpoint,commit),title=git('log','-1','--format=%s',commit).trim();
 const run=factSync(state,b);const proposal=propose(run.state,b,run.answer);
 let outcome:string;
 if(proposal.status==='review'){outcome=`held: ${proposal.issues.join('; ')||run.answer.reason}`;}
 else{state=accept(run.state,b,proposal,{proposalId:proposal.id,revision:run.state.revision});outcome=proposal.status==='proposed'?'applied':'no diagram change';}
 const ms=performance.now()-t,c=run.checklist;
 steps.push({commit:commit.slice(0,7),title,files:b.files.length,items:c.items.length,structural:c.items.filter(i=>i.severity==='structural').length,behavioural:c.items.filter(i=>i.severity==='behavioural').length,
  noise:c.noise,cosmetic:c.cosmetic.length,autoApplied:outcome==='applied'?run.autoApplied:[],notes:run.notes,outside:run.outside,operations:run.answer.operations.length,review:run.review.length,outcome,checkpoint:state.checkpoint.slice(0,7),ms:+ms.toFixed(1),modelCalls:0,costUsd:0});
 // What a pull-request comment would say. Review items are grouped by component.
 const byNode=new Map<string,string[]>();for(const r of run.review){const k=r.item.nodeIds[0]??'unbound';byNode.set(k,[...(byNode.get(k)??[]),`\`${r.item.path}\` ${r.item.change} ${r.item.kind} **${r.item.name}**${r.item.after?` (L${r.item.after.line}–${r.item.after.end})`:''}: ${r.why}`]);}
 const label=(id:string)=>state.project.architecture.nodes.find(n=>n.id===id)?.label??id;
 comments.push([`### ${commit.slice(0,7)} · ${title}`,'',
  `**Architecture:** ${outcome==='applied'?`updated automatically from code facts (${run.answer.operations.length} change${run.answer.operations.length>1?'s':''})`:outcome==='no diagram change'?'no structural change':outcome}. ${b.files.length} files; ${c.items.length-run.outside} facts in the system, ${run.outside} in tooling or docs, ${c.noise} noise, ${c.cosmetic.length} cosmetic-only files. $0, ${ms.toFixed(0)} ms.`,
  ...(outcome==='applied'&&run.autoApplied.length?['',...run.autoApplied.map(s=>`- ✅ ${s}`)]:[]),
  ...(run.notes.length?['',...run.notes.map(s=>`- ℹ️ ${s}`)]:[]),
  ...(byNode.size?['','**For review** (not applied):',...[...byNode].flatMap(([k,v])=>[`- ${label(k)}`,...v.slice(0,6).map(s=>`  - ${s}`),...(v.length>6?[`  - …and ${v.length-6} more`]:[])])]:[]),''].join('\n'));
}
const final=state.project;
writeFileSync(join(out,'after.svg'),renderSvg(final.architecture,{dark:true,positions:final.positions}));
writeFileSync(join(out,'after-animated.html'),renderPresentation(final));
const summary={base:baseSha.slice(0,7),head:state.checkpoint.slice(0,7),commits:commits.length,baselineMs:+baselineMs.toFixed(0),
 baseline:{components:first.architecture.nodes.length,connections:first.architecture.edges.length,lint:lint(first.architecture)},
 final:{components:final.architecture.nodes.length,connections:final.architecture.edges.length,lint:lint(final.architecture,final.positions)},
 applied:steps.filter(s=>s.outcome==='applied').length,unchanged:steps.filter(s=>s.outcome==='no diagram change').length,held:steps.filter(s=>s.outcome.startsWith('held')).length,
 operations:steps.reduce((t,s)=>t+s.operations,0),reviewItems:steps.reduce((t,s)=>t+s.review,0),modelCalls:0,costUsd:0,totalMs:+(performance.now()-started).toFixed(0)};
writeFileSync(join(out,'steps.json'),JSON.stringify({summary,steps},null,1)+'\n');
writeFileSync(join(out,'pr-comments.md'),`# Architecture updates for ${summary.commits} commits (${summary.base} → ${summary.head})\n\nGenerated by the fact-first sync engine with no model calls. Structural additions proven by code are applied; removals and behaviour changes are listed for review.\n\n${comments.join('\n')}`);
console.log(JSON.stringify(summary,null,1));console.log(steps.map(s=>`${s.commit} ${s.outcome} ops=${s.operations} review=${s.review} items=${s.items} ${s.ms}ms :: ${s.title}`).join('\n'));
