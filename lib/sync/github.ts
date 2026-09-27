import {createHmac,timingSafeEqual} from 'node:crypto';
import {safeRepo,safePath,sensitivePath,shaPattern,LIMITS,type ChangeBundle,type ChangeFile} from './model';
/** Local read-only adapter. Exact snapshots, strict budgets, no repository code execution. */
export async function fetchGithubDiff(repository:string,base:string,head:string,token?:string):Promise<ChangeBundle>{
 if(!safeRepo(repository)||![base,head].every(x=>shaPattern.test(x)))throw Error('Use owner/repo and full immutable commit SHAs');
 const headers:Record<string,string>={'User-Agent':'Archie-Anie-Sync-Prototype','Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};if(token)headers.Authorization=`Bearer ${token}`;
 const get=async(url:string,max:number,api=false)=>{const r=await fetch(url,{headers:api?headers:{'User-Agent':headers['User-Agent']},redirect:'error',signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error(`GitHub returned ${r.status}; retry after its rate-limit window, never advance the checkpoint`);if(Number(r.headers.get('content-length')||0)>max)throw Error('Source too large');const reader=r.body!.getReader();let size=0;const chunks:Uint8Array[]=[];try{while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>max)throw Error('Source too large');chunks.push(value);}}finally{await reader.cancel();}return Buffer.concat(chunks).toString('utf8');};
 const data=JSON.parse(await get(`https://api.github.com/repos/${repository}/compare/${base}...${head}?per_page=1`,4_000_000,true));
 if(!Array.isArray(data.files)||data.files.length>=300||data.files.length>LIMITS.files)throw Error('Compare file limit reached: use a full local Git tree comparison');
 if(!['ahead','identical'].includes(data.status)||data.merge_base_commit?.sha!==base)throw Error('Rewritten or non-ancestor history: take a new baseline');
 const files:ChangeFile[]=[];let total=0;
 for(const f of data.files){if(!safePath(f.filename)||(f.previous_filename&&!safePath(f.previous_filename))||!['added','removed','modified','renamed'].includes(f.status))throw Error('Unsupported changed-file metadata');
  if(sensitivePath(f.filename)||(f.previous_filename&&sensitivePath(f.previous_filename)))throw Error('Potential credential source; refuse before fetching snapshots');
  const raw=(sha:string,path:string)=>`https://raw.githubusercontent.com/${repository}/${sha}/${path.split('/').map(encodeURIComponent).join('/')}`;
  const before=f.status==='added'?'':await get(raw(base,f.previous_filename||f.filename),500000);
  const after=f.status==='removed'?'':await get(raw(head,f.filename),500000);
  total+=Buffer.byteLength(before)+Buffer.byteLength(after);if(total>LIMITS.bytes)throw Error('Comparison source budget exceeded');
  files.push({path:f.filename,...(f.previous_filename?{previousPath:f.previous_filename}:{}),status:f.status,patch:f.patch,before,after});
 }
 return {repository,base,head,ancestor:true,complete:true,files};
}
/** A signal only. Caller must dedupe delivery ID and resolve current tracked head in a queued job. */
export function verifyPush(body:Uint8Array,headers:Record<string,string>,secret:string,track:{repositoryId:number;installationId:number;branch:string}){
 if(!secret||body.byteLength>1_000_000)throw Error('Invalid webhook configuration or size');
 const supplied=headers['x-hub-signature-256']||'';if(!/^sha256=[a-f0-9]{64}$/.test(supplied))throw Error('Missing signature');
 const digest=createHmac('sha256',secret).update(body).digest();if(!timingSafeEqual(digest,Buffer.from(supplied.slice(7),'hex')))throw Error('Invalid signature');
 const delivery=headers['x-github-delivery'];if(!delivery||!/^[a-zA-Z0-9-]{1,100}$/.test(delivery))throw Error('Missing delivery ID');
 if(headers['x-github-event']!=='push')return null;
 const p=JSON.parse(Buffer.from(body).toString('utf8'));
 if(p.repository?.id!==track.repositoryId||p.installation?.id!==track.installationId)throw Error('Repository or installation mismatch');
 if(p.ref!==`refs/heads/${track.branch}`||p.deleted)return null;
 if(!shaPattern.test(p.after))throw Error('Invalid head SHA');
 return {deliveryId:delivery,repositoryId:track.repositoryId,ref:p.ref,observedHead:p.after,forced:!!p.forced};
}

export async function resolveTrackedHead(repository:string,branch:string,token?:string){
 if(!safeRepo(repository)||!branch||branch.length>200||/[\u0000-\u001f]/.test(branch))throw Error('Invalid tracked repository/branch');
 const headers:Record<string,string>={'User-Agent':'Archie-Anie-Sync-Prototype','Accept':'application/vnd.github+json'};if(token)headers.Authorization=`Bearer ${token}`;
 const r=await fetch(`https://api.github.com/repos/${repository}/git/ref/heads/${encodeURIComponent(branch)}`,{headers,redirect:'error',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error(`Could not resolve branch (${r.status})`);
 const json:any=await r.json();if(json.object?.type!=='commit'||!shaPattern.test(json.object?.sha))throw Error('Invalid resolved head');return json.object.sha as string;
}
