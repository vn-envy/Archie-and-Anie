/** Offline checks; imports local product validation, never upstream repository code. */
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {parseProject} from '../../../lib/studio/project';
import {citationSchema,LIMITS,safePath} from '../../../lib/sync/model';
const root=resolve(import.meta.dirname,'../../../..');
const out=resolve(root,'outputs/sync-semantic-2026-09-27/corpus/dify-n8n');
const read=(path:string)=>readFileSync(path,'utf8');
const json=(path:string)=>JSON.parse(read(path));
const hash=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex');
const manifest=json(resolve(out,'manifest.json'));
assert.equal(manifest.caseCount,25);
assert.equal(manifest.cases.filter((x:any)=>x.split==='development').length,10);
assert.equal(manifest.cases.filter((x:any)=>x.split==='heldout').length,15);
assert.equal(new Set(manifest.cases.map((x:any)=>x.repository+':'+x.head)).size,25);
const results=[];
let citationCount=0;
for(const entry of manifest.cases){
 const file=resolve(out,entry.file),c=json(file);
 assert.equal(hash(file),entry.sha256);
 const meta=json(resolve(out,entry.commitMetadata.file));
 assert.equal(hash(resolve(out,entry.commitMetadata.file)),entry.commitMetadata.sha256);
 assert.equal(meta.sha,c.bundle.head);assert.equal(meta.parents[0].sha,c.bundle.base);
 assert.equal(c.state.checkpoint,c.bundle.base);assert.equal(c.state.repository,c.bundle.repository);
 assert.equal(c.reviewStatus,'assistant-source-reviewed');
 assert.equal(c.bundle.complete,true);assert.equal(c.bundle.ancestor,true);
 assert.ok(c.bundle.files.length<=LIMITS.files);
 assert.equal(c.bundle.files.length,meta.files.length);
 assert.deepEqual(c.bundle.files.map((x:any)=>x.path).sort(),meta.files.map((x:any)=>x.filename).sort());
 const project=parseProject(JSON.stringify(c.state.project));
 const nodes=new Set(project.architecture.nodes.map(n=>n.id));
 assert.ok(c.state.bindings.every((b:any)=>nodes.has(b.nodeId)&&b.paths.every(safePath)));
 let bytes=0;
 for(const f of c.bundle.files){
  assert.ok(safePath(f.path));const upstream=meta.files.find((m:any)=>m.filename===f.path);
  assert.equal(f.status,upstream.status);assert.equal(f.previousPath,upstream.previous_filename);
  for(const side of ['before','after'] as const){
   bytes+=Buffer.byteLength(f[side]);
   const source=entry.sourceFiles.find((s:any)=>s.path===f.path)[side];
   if(source===null){assert.equal(f[side],'');continue;}
   assert.equal(read(resolve(out,source.file)),f[side]);
   assert.equal(hash(resolve(out,source.file)),source.sha256);
   assert.equal(Buffer.byteLength(f[side]),source.bytes);
  }
 }
 for(const context of c.context||[]){
  assert.ok(safePath(context.path));
  for(const side of ['before','after'] as const){
   const s=entry.contextFiles.find((x:any)=>x.path===context.path)[side];
   assert.equal(read(resolve(out,s.file)),context[side]);assert.equal(hash(resolve(out,s.file)),s.sha256);
  }
 }
 assert.equal(bytes,entry.snapshotBytes);assert.ok(bytes<=LIMITS.bytes);
 assert.ok(c.expected.required.length>0);
 const sourceText=(path:string,side:string)=>{
  const f=c.bundle.files.find((x:any)=>x.path===path||(side==='before'&&x.previousPath===path))||c.context?.find((x:any)=>x.path===path);
  assert.ok(f,`${c.id}: citation source missing ${path}`);return f[side];
 };
 for(const requirement of c.expected.required){
  assert.ok(requirement.evidence.length>0);
  for(const evidence of requirement.evidence){
   citationSchema.parse(evidence);const line=sourceText(evidence.path,evidence.side).split(/\r?\n/)[evidence.line-1];
   assert.ok(line?.includes(evidence.quote),`${c.id}: inaccurate ${evidence.path}:${evidence.line}`);citationCount++;
  }
 }
 results.push({id:c.id,projectValid:true,completeCommitFiles:meta.files.length,sourceHashesValid:true,citationsValid:true,flowCount:project.architecture.flows.length,snapshotBytes:bytes});
}
const report={caseCount:results.length,development:10,heldout:15,distinctHeads:25,citationCount,decisions:manifest.cases.reduce((a:any,x:any)=>(a[x.decision]=(a[x.decision]||0)+1,a),{}),checks:['Project parser, IDs, positions, flow continuity','First-parent adjacency, complete changed-file listing and per-source SHA-256','Exact expected-evidence quotes at pinned line numbers','Source snapshot equality and file/byte budgets'],results};
writeFileSync(resolve(out,'validation.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({caseCount:report.caseCount,decisions:report.decisions,citationCount,checks:report.checks},null,2));
