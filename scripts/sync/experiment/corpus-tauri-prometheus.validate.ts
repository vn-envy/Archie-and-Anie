/** Offline corpus integrity audit. Does not import or execute upstream code. */
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {parseProject} from '../../../lib/studio/project';
import {citationSchema,LIMITS,safePath} from '../../../lib/sync/model';
const out=resolve(import.meta.dirname,'../../../../outputs/sync-semantic-2026-09-27/corpus/tauri-prometheus');
const bytes=(p:string)=>readFileSync(resolve(out,p));
const json=(p:string)=>JSON.parse(bytes(p).toString('utf8'));
const digest=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
const manifest=json('manifest.json');
assert.equal(manifest.caseCount,25);
assert.equal(manifest.cases.filter((c:any)=>c.split==='development').length,10);
assert.equal(manifest.cases.filter((c:any)=>c.split==='heldout').length,15);
assert.equal(new Set(manifest.cases.map((c:any)=>c.repository+':'+c.head)).size,25);
const results=[];
let goldCitations=0,baselineCitations=0;
for(const entry of manifest.cases){
 const c=json(entry.file),meta=json(entry.commitMetadata.file);
 assert.equal(digest(bytes(entry.file)),entry.sha256);
 assert.equal(digest(bytes(entry.commitMetadata.file)),entry.commitMetadata.sha256);
 assert.equal(meta.sha,c.bundle.head);assert.equal(meta.parents[0].sha,c.bundle.base);
 assert.equal(c.state.checkpoint,c.bundle.base);assert.equal(c.state.repository,c.bundle.repository);
 assert.equal(c.reviewStatus,'assistant-source-reviewed');
 assert.equal(c.bundle.complete,true);assert.equal(c.bundle.ancestor,true);
 assert.deepEqual(c.bundle.files.map((f:any)=>f.path).sort(),meta.files.map((f:any)=>f.filename).sort());
 const project=parseProject(JSON.stringify(c.state.project));
 const nodeIds=new Set(project.architecture.nodes.map(n=>n.id));
 const allSources=[...c.bundle.files,...c.context];
 assert.ok(c.state.bindings.every((b:any)=>nodeIds.has(b.nodeId)&&b.paths.every((p:string)=>safePath(p)&&allSources.some((f:any)=>f.path===p))));
 let totalBytes=0;
 for(const [files,records,changed] of [[c.bundle.files,entry.sourceFiles,true],[c.context,entry.contextFiles,false]] as const){
  for(const f of files){
   assert.ok(safePath(f.path));
   const record=records.find((r:any)=>r.path===f.path);
   const upstream=changed?meta.files.find((m:any)=>m.filename===f.path):undefined;
   if(changed){assert.equal(f.status,upstream.status);assert.equal(f.previousPath,upstream.previous_filename);}
   else assert.equal(f.before,f.after,`${c.id}: supplied unchanged context differs`);
   for(const side of ['before','after'] as const){
    const source=record[side];totalBytes+=Buffer.byteLength(f[side]);
    if(source===null){assert.equal(f[side],'');continue;}
    const raw=bytes(source.file);assert.equal(raw.toString('utf8'),f[side]);
    assert.equal(digest(raw),source.sha256);assert.equal(raw.length,source.bytes);
    const revision=side==='before'?c.bundle.base:c.bundle.head;
    assert.ok(source.url.startsWith(`https://raw.githubusercontent.com/${c.repository}/${revision}/`));
    if(changed&&side==='after'){
     const blob=createHash('sha1').update(Buffer.from(`blob ${raw.length}\0`)).update(raw).digest('hex');
     assert.equal(blob,upstream.sha,`${c.id}: fetched source differs from commit blob`);
    }
   }
  }
 }
 assert.equal(totalBytes,entry.sourceBytes);assert.ok(totalBytes<=LIMITS.bytes);
 assert.ok(allSources.length<=LIMITS.files);
 const checkCitation=(e:any)=>{
  citationSchema.parse(e);const f=allSources.find((f:any)=>f.path===e.path||(e.side==='before'&&f.previousPath===e.path));
  assert.ok(f,`${c.id}: missing source ${e.path}`);
  assert.ok(f[e.side].split(/\r?\n/)[e.line-1]?.includes(e.quote),`${c.id}: inaccurate citation ${e.path}:${e.line}`);
 };
 for(const clause of c.expected.required){assert.ok(clause.evidence.length>0);clause.evidence.forEach(checkCitation);goldCitations+=clause.evidence.length;}
 for(const clause of c.baselineAssertions){assert.ok(clause.evidence.length>0);clause.evidence.forEach(checkCitation);baselineCitations+=clause.evidence.length;assert.ok(clause.evidence.every((e:any)=>e.side==='before'));}
 results.push({id:c.id,projectValid:true,firstParentVerified:true,fullChangedFiles:meta.files.length,sourceHashesValid:true,gitBlobHashesValid:true,sourceBytes:totalBytes,flowCount:project.architecture.flows.length});
}
const report={caseCount:25,development:10,heldout:15,distinctHeads:25,goldCitations,baselineCitations,decisions:manifest.cases.reduce((a:any,c:any)=>(a[c.decision]=(a[c.decision]||0)+1,a),{}),checks:['Portable project schema, IDs, references, flow continuity and positions','Immutable metadata first-parent relation and complete changed-file listing','Archived source equality, SHA-256 and after-side Git blob SHA-1','All baseline and gold quotes exist at pinned source lines','Combined source/context 2MB and 40-file bounds'],results};
writeFileSync(resolve(out,'validation.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({caseCount:25,goldCitations,baselineCitations,decisions:report.decisions,checks:report.checks},null,2));
