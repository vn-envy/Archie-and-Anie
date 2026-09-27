import {mkdirSync,readFileSync,readdirSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {diffFiles,type Checklist} from '../../lib/facts/diff.ts';

/** E6: replay the frozen 27 September change corpus through the deterministic fact diff.
 *  No model, no network. Scores against the gold labels the reviewers wrote from source before
 *  any model output existed:
 *  - decision: does the engine separate real changes (propose/review) from no-ops (unchanged)?
 *  - evidence recall: do the checklist's declarations contain the exact source lines the
 *    reviewers cited for each required change?
 *  - context: lines a reader needs (whole changed declarations) vs the old ±8-line hunk window.
 *  Usage: unzip docs/evaluations/github-sync-semantic-2026-09-27/experiment-evidence.zip -d DIR
 *         node --import tsx scripts/sync/fact-replay.ts DIR/sync-semantic-2026-09-27 [OUT_DIR] */
type Cite={path:string;side:'before'|'after';line:number};
type Case={id:string;category:string;split:string;repository:string;
 state:{bindings:{nodeId:string;paths:string[]}[];project:{architecture:{nodes:{id:string;label:string;description:string;evidence:string}[]}}};
 bundle:{files:Parameters<typeof diffFiles>[0]};expected:{decision:'propose'|'unchanged'|'review';required:{id:string;evidence:Cite[]}[]}};

const root=process.argv[2],out=process.argv[3]??'docs/evaluations/fact-diff-2026-09-27';
if(!root||!existsSync(join(root,'corpus')))throw new Error('Pass the unzipped sync-semantic-2026-09-27 directory.');
const cases:Case[]=[];
for(const group of readdirSync(join(root,'corpus')))for(const file of readdirSync(join(root,'corpus',group)).filter(f=>f.endsWith('.json')))
 {const c=JSON.parse(readFileSync(join(root,'corpus',group,file),'utf8'));if(c.expected&&c.bundle&&c.state)cases.push(c);}
cases.sort((a,b)=>a.id.localeCompare(b.id));

// LLM-only baseline from the same experiment: share of provider trials a reviewer judged correct.
const baseline=new Map<string,{trials:number;correct:number;cleared:number;cost:number;seconds:number}>();
const csvPath=join(root,'results.csv');
if(existsSync(csvPath)){const [head,...rows]=readFileSync(csvPath,'utf8').trim().split('\n');const cols=head.split(',');
 for(const row of rows){const v=row.split(',');const r=Object.fromEntries(cols.map((c,i)=>[c,v[i]]));const b=baseline.get(r.case)??{trials:0,correct:0,cleared:0,cost:0,seconds:0};
  b.trials++;if(r.reference_outcome==='correct')b.correct++;if(r.gate_status==='cleared'||r.gate_status==='unchanged'&&r.reference_outcome==='correct')b.cleared++;b.cost+=+r.standalone_cost_usd||0;b.seconds+=+r.pipeline_seconds||0;baseline.set(r.case,b);}}

const covers=(c:Checklist,cite:Cite,withSupport=false)=>[...c.items,...(withSupport?c.supporting:[])].some(it=>it.path===cite.path&&(()=>{const s=cite.side==='after'?it.after:it.before;return !!s&&cite.line>=s.line&&cite.line<=s.end;})());
let ms=0;
const rows=cases.map(c=>{
 const started=performance.now();
 const check=diffFiles(c.bundle.files,{bindings:c.state.bindings,nodes:c.state.project.architecture.nodes});
 const elapsed=performance.now()-started;ms+=elapsed;
 const gold=c.expected.decision,changed=gold!=='unchanged';
 // Required clauses are scored on real changes only; a no-op's clause says what did not change.
 const clauses=changed?c.expected.required.filter(r=>r.evidence?.length):[];
 const covered=clauses.filter(r=>r.evidence.some(e=>covers(check,e))).length,coveredWithTests=clauses.filter(r=>r.evidence.some(e=>covers(check,e,true))).length;
 const cites=clauses.flatMap(r=>r.evidence),hit=cites.filter(e=>covers(check,e)).length;
 const boundDecision=check.items.some(it=>it.nodeIds.length)?'propose':'unchanged';
 const b=baseline.get(c.id);
 return {id:c.id,repository:c.repository,split:c.split,category:c.category,gold,
  engine:check.decision,engineBound:boundDecision,decisionCorrect:(check.decision==='propose')===changed,boundCorrect:(boundDecision==='propose')===changed,
  items:check.items.length,structural:check.items.filter(i=>i.severity==='structural').length,behavioural:check.items.filter(i=>i.severity==='behavioural').length,
  noise:check.noise,cosmetic:check.cosmetic.length,runtimeContext:check.runtimeContext,
  clauses:clauses.length,clausesCovered:covered,clausesCoveredWithTests:coveredWithTests,renames:check.renames.length,citations:cites.length,citationsCovered:hit,
  contextLines:check.stats.contextLines,hunkContextLines:check.stats.hunkContextLines,ms:+elapsed.toFixed(2),
  llmCorrectShare:b?+(b.correct/b.trials).toFixed(2):null,llmCleared:b?.cleared??null,llmTrials:b?.trials??null,
  checklist:check.items.map(i=>`${i.severity[0].toUpperCase()} ${i.change} ${i.kind} ${i.path}:${i.name}${i.after?`@${i.after.line}-${i.after.end}`:i.before?`@-${i.before.line}-${i.before.end}`:''}${i.nodeIds.length?` [${i.nodeIds.join(',')}]`:''}${i.detail?` (${i.detail})`:''}`)};
});
const sum=(f:(r:typeof rows[number])=>number)=>rows.reduce((t,r)=>t+f(r),0);
const by=(pred:(r:typeof rows[number])=>boolean)=>rows.filter(pred);
const noops=by(r=>r.gold==='unchanged'),changes=by(r=>r.gold!=='unchanged');
const summary={cases:rows.length,gold:{propose:by(r=>r.gold==='propose').length,review:by(r=>r.gold==='review').length,unchanged:noops.length},
 anyChange:{changesFlagged:changes.filter(r=>r.engine==='propose').length,noopsCleared:noops.filter(r=>r.engine==='unchanged').length},
 boundOnly:{changesFlagged:changes.filter(r=>r.engineBound==='propose').length,noopsCleared:noops.filter(r=>r.engineBound==='unchanged').length},
 evidence:{clauses:sum(r=>r.clauses),clausesCovered:sum(r=>r.clausesCovered),clausesCoveredWithTests:sum(r=>r.clausesCoveredWithTests),citations:sum(r=>r.citations),citationsCovered:sum(r=>r.citationsCovered)},
 context:{factLines:sum(r=>r.contextLines),hunkLines:sum(r=>r.hunkContextLines)},
 checklist:{items:sum(r=>r.items),structural:sum(r=>r.structural),behavioural:sum(r=>r.behavioural),noiseDropped:sum(r=>r.noise),cosmeticFiles:sum(r=>r.cosmetic)},
 splits:Object.fromEntries(['development','heldout'].map(split=>{const rs=by(r=>r.split===split),ch=rs.filter(r=>r.gold!=='unchanged'),no=rs.filter(r=>r.gold==='unchanged');
  return [split,{cases:rs.length,changesFlagged:`${ch.filter(r=>r.engine==='propose').length}/${ch.length}`,noopsCleared:`${no.filter(r=>r.engine==='unchanged').length}/${no.length}`,
   clausesCovered:`${rs.reduce((t,r)=>t+r.clausesCovered,0)}/${rs.reduce((t,r)=>t+r.clauses,0)}`,withTests:`${rs.reduce((t,r)=>t+r.clausesCoveredWithTests,0)}/${rs.reduce((t,r)=>t+r.clauses,0)}`}];})),
 runtime:{totalMs:+ms.toFixed(1),maxMs:Math.max(...rows.map(r=>r.ms)),modelCalls:0,costUsd:0},
 noopsMissed:noops.filter(r=>r.engine!=='unchanged').map(r=>`${r.id} (${r.category})`),
 changesMissed:changes.filter(r=>r.engine!=='propose').map(r=>`${r.id} (${r.category})`)};
mkdirSync(out,{recursive:true});
writeFileSync(join(out,'results.json'),JSON.stringify({summary,rows},null,1)+'\n');
writeFileSync(join(out,'cases.csv'),['id,split,category,gold,engine,engine_bound,items,structural,behavioural,clauses,clauses_covered,citations,citations_covered,context_lines,hunk_lines,ms,llm_correct_share',
 ...rows.map(r=>[r.id,r.split,r.category,r.gold,r.engine,r.engineBound,r.items,r.structural,r.behavioural,r.clauses,r.clausesCovered,r.citations,r.citationsCovered,r.contextLines,r.hunkContextLines,r.ms,r.llmCorrectShare??''].join(','))].join('\n')+'\n');
console.log(JSON.stringify(summary,null,1));
