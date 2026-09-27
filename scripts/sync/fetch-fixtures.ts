import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fetchGithubDiff} from '../../lib/sync/github';
const out=resolve(process.argv[2]||'../outputs/github-sync-fixtures');mkdirSync(out,{recursive:true});
const source=JSON.parse(readFileSync('docs/github-sync/fixtures.json','utf8')),fixtures=[];
for(const f of source.fixtures){const bundle=await fetchGithubDiff(f.repository,f.base_sha,f.head_sha,process.env.GITHUB_TOKEN);const files=bundle.files.map(file=>{for(const side of ['before','after'] as const){if(side==='before'&&file.status==='added'||side==='after'&&file.status==='removed')continue;const dest=resolve(out,f.id,side,side==='before'?file.previousPath||file.path:file.path);mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,file[side]);}return {path:file.path,previous_path:file.previousPath||null,status:file.status,patch:file.patch};});fixtures.push({...f,files});console.log(`${f.id}: ${files.length} pinned source changes`);}
writeFileSync(resolve(out,'manifest.json'),JSON.stringify({...source,fixtures},null,2));
