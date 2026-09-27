import {type ChangeFile,type ChangeBundle,type SyncState,type Citation,LIMITS,safePath,safeRepo,shaPattern,sensitivePath} from './model';
export const lines=(s:string)=>{const a=s.replace(/\r\n/g,'\n').split('\n');if(a.at(-1)==='')a.pop();return a;};
/** Reconstruct head from every hunk. Missing/truncated patches fail closed. */
export function verifyPatch(f:ChangeFile){
 const before=lines(f.before),after=lines(f.after),removed=new Set<number>(),added=new Set<number>();
 if(f.before===f.after)return {removed,added};
 if(!f.patch)throw Error(`Missing patch for ${f.path}`);
 const out:string[]=[];let old=0,at=0,found=false,oldCount=0,newCount=0,wantOld=0,wantNew=0;
 const finish=()=>{if(found&&(oldCount!==wantOld||newCount!==wantNew))throw Error(`Incomplete hunk in ${f.path}`);};
 for(const row of f.patch.split('\n')){
  const h=/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(row);
  if(h){finish();const begin=Number(h[1])-(Number(h[2]??1)===0?0:1);if(begin<old||begin>before.length)throw Error('Out-of-order diff hunk');out.push(...before.slice(old,begin));old=begin;at=Number(h[3])-(Number(h[4]??1)===0?0:1);if(at!==out.length)throw Error('Hunk head offset mismatch');oldCount=0;newCount=0;wantOld=Number(h[2]??1);wantNew=Number(h[4]??1);found=true;continue;}
  if(row.startsWith('\\ No newline'))continue;
  if(!found)continue;
  const mark=row[0],text=row.slice(1);
  if(mark===' '||mark==='-'){if(before[old]!==text)throw Error(`Patch context differs in ${f.path}:${old+1}`);if(mark==='-')removed.add(old+1);old++;oldCount++;}
  if(mark===' '||mark==='+'){out.push(text);if(mark==='+')added.add(at+1);at++;newCount++;}
  if(![' ','-','+'].includes(mark))throw Error('Malformed patch');
 }
 finish();out.push(...before.slice(old));
 if(!found||JSON.stringify(out)!==JSON.stringify(after))throw Error(`Patch does not reconstruct ${f.path}`);
 return {removed,added};
}
export function preflight(state:SyncState,b:ChangeBundle){
 if(!safeRepo(b.repository)||b.repository!==state.repository||!shaPattern.test(b.base)||!shaPattern.test(b.head)||b.base!==state.checkpoint)throw Error('Repository or checkpoint mismatch');
 if(!b.complete||!b.ancestor)throw Error('Complete ancestral comparison required; resnapshot for large or rewritten history');
 if(b.files.length>LIMITS.files||new Set(b.files.map(f=>f.path)).size!==b.files.length)throw Error('Change set exceeds limit or contains duplicate paths');
 if(b.base===b.head&&b.files.length)throw Error('Identical commits cannot have changed files');
 const relevant:ChangeFile[]=[],ignored:string[]=[],proofs=new Map<string,ReturnType<typeof verifyPatch>>();let bytes=0;
 for(const f of b.files){
  if(!safePath(f.path)||(f.previousPath&&!safePath(f.previousPath)))throw Error('Unsafe source path');
  if(!['added','removed','modified','renamed'].includes(f.status)||(f.status==='added'&&f.before)||(f.status==='removed'&&f.after))throw Error('Inconsistent file status');
  const bound=state.bindings.some(b=>b.paths.some(p=>p===f.path||p===f.previousPath));
  if(sensitivePath(f.path)||(f.previousPath&&sensitivePath(f.previousPath)))throw Error('Potential credential file requires local review');
  bytes+=Buffer.byteLength(f.before)+Buffer.byteLength(f.after);if(bytes>LIMITS.bytes)throw Error('Source byte budget exceeded');
  if(f.before.includes('\0')||f.after.includes('\0'))throw Error('Binary source requires separate review');
  const generated=/(?:^|\/)(?:bundle(?:\.[\w-]+)*\.js|js-api\.json)$|\.(?:svg|png|jpg|map)$/.test(f.path);
  const lowImpact=/(^|\/)(?:tests?|__tests__|testdata|fixtures|\.changes|\.changeset)\/|(?:_test|\.test|\.spec)\.[a-z]+$|(?:^|\/)(?:CHANGELOG|RELEASE|CONTRIBUTING|CODE_OF_CONDUCT|LICENSE)(?:\.|$)|(?:^|\/)(?:package-lock\.json|pnpm-lock\.yaml|yarn\.lock|Cargo\.lock)$/.test(f.path);
  if((lowImpact||generated)&&!bound)ignored.push(f.path);else {proofs.set(f.path,verifyPatch(f));relevant.push(f);}
 }
 return {relevant,ignored,proofs,bytes};
}
export function verifyCitation(c:Citation,b:ChangeBundle,changed:boolean){
 const f=b.files.find(f=>f.path===c.path);if(!f)throw Error('Citation is outside changed files');
 const source=lines(f[c.side]);if(source[c.line-1]?.trim()!==c.quote.trim())throw Error(`Citation does not match ${c.path}:${c.line}`);
 const proof=verifyPatch(f);if(changed&&!(c.side==='after'?proof.added:proof.removed).has(c.line))throw Error('Citation must include a changed line');
 return f;
}
/** A before citation on a renamed file must resolve to its old path at the base commit. */
export function citationUrl(c:Citation,b:ChangeBundle){
 const file=verifyCitation(c,b,false),path=c.side==='before'?(file.previousPath||file.path):file.path;
 return `https://github.com/${b.repository}/blob/${c.side==='after'?b.head:b.base}/${path.split('/').map(encodeURIComponent).join('/')}#L${c.line}`;
}
/** Match both names of a rename while evidence keeps the bundle's canonical current path. */
export function boundPaths(state:SyncState,b:ChangeBundle,nodeIds:Iterable<string>){
 const ids=new Set(nodeIds),paths=new Set(state.bindings.filter(binding=>ids.has(binding.nodeId)).flatMap(binding=>binding.paths));
 for(const file of b.files)if(file.previousPath&&paths.has(file.previousPath))paths.add(file.path);
 return paths;
}
/** Changed hunks with surrounding context, never a full-repository prompt. */
export function evidencePacket(files:ChangeFile[]){return files.map(f=>{const p=verifyPatch(f);return {path:f.path,previousPath:f.previousPath,status:f.status,...Object.fromEntries((['before','after'] as const).map(side=>{const src=lines(f[side]),changed=side==='before'?p.removed:p.added;const keep=new Set<number>();for(const at of changed)for(let i=Math.max(1,at-8);i<=Math.min(src.length,at+8);i++)keep.add(i);return[side,[...keep].sort((a,b)=>a-b).map(line=>({line,changed:changed.has(line),text:src[line-1]}))];}))};});}
