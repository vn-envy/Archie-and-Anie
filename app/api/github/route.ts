import {sameOrigin,bodyJson,boundedText,failure,HttpError} from '@/lib/security/http';
import {setting,ipLimit,humanCheck} from '@/lib/commerce/runtime';
import {architectureFromReadme} from '@/lib/architecture/readme';
import {detectFormat,type Format} from '@/lib/import/detect';
import {planRepoImport,joinSources,MAX_FILES,type Tier0Pick} from '@/lib/import/repo';
import {MAX_SOURCE} from '@/lib/import/source';
import {githubUrl,githubRefusal} from '@/lib/import/github-url';
const headers={'User-Agent':'Archie-Anie','Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};
const TIER0_FILE=/\.(archie|mmd|mermaid|ya?ml|json|tf)$/i;
/** A fetch to GitHub that fails before it answers says so, rather than "the service is unavailable". */
const reach=(url:string,init:RequestInit)=>fetch(url,{...init,signal:AbortSignal.timeout(20000)}).catch(e=>{throw new HttpError(e?.name==='TimeoutError'?504:502,e?.name==='TimeoutError'?'GitHub took too long to answer. Try again, or upload the document instead.':'GitHub could not be reached. Try again, or upload the document instead.');});
/** api.github.com, with the GITHUB_TOKEN secret when it is set: 5,000 calls an hour for the token instead of
 *  60 for a Cloudflare address every other Worker shares. A token GitHub rejects is logged and skipped, so a
 *  revoked one cannot take imports down. A renamed repository answers with its new address once. */
async function api(path:string){
 const token=setting('GITHUB_TOKEN'),call=(url:string,auth:boolean)=>reach(url,{headers:auth?{...headers,Authorization:`Bearer ${token}`}:headers,redirect:'manual'});
 let auth=!!token,response=await call(`https://api.github.com${path}`,auth);
 if(response.status===401&&auth){console.error({event:'github_token_rejected',status:401});auth=false;response=await call(`https://api.github.com${path}`,false);}
 const moved=response.headers.get('location')||'';
 if([301,302,307,308].includes(response.status)&&moved.startsWith('https://api.github.com/'))response=await call(moved,auth);
 return response;
}
/** Every file read goes through here: raw host only, no redirects, bounded time and size. */
async function raw(owner:string,repo:string,ref:string,path:string,max:number){
 const response=await reach(`https://raw.githubusercontent.com/${owner}/${repo}/${encodeURIComponent(ref)}/${path.split('/').map(encodeURIComponent).join('/')}`,{redirect:'manual'});
 if(response.status===404)throw new HttpError(404,'That file was not found on GitHub. Check the link, or upload the document instead.');
 if(response.status===429)throw new HttpError(429,'GitHub is limiting file downloads right now. Try again in a few minutes, or upload the document instead.','github_rate_limited');
 if(!response.ok)throw new HttpError(400,'Could not read that file. Upload the document instead.');
 if(Number(response.headers.get('content-length')||0)>max)throw new HttpError(400,'This file is too large. Upload a shorter source.');
 const text=await boundedText(response,max);if(text.length>max)throw new HttpError(400,'This file is too large. Upload a shorter source.');
 return text;
}
const tier0=(document:string,format:Format,name:string,source:string,files:string[])=>Response.json({document,format,name,source,files,selection:'diagram source'},{headers:{'Cache-Control':'no-store'}});
export async function POST(request:Request){
 try{sameOrigin(request,setting('SITE_ORIGIN'));await ipLimit(request,'github',10);const body=await bodyJson(request);if(typeof body.url!=='string')throw new HttpError(400,'Enter a GitHub URL.');const {owner,repo,parts}=githubUrl(body.url);let ref='HEAD',path='',offers:{label:string;format:Format}[]=[];
 if(parts[2]==='blob'&&parts.length>=5){ref=parts[3];path=parts.slice(4).join('/');if(path.split('/').some(p=>p==='..'||p==='.'||!p))throw new HttpError(400,'Enter a valid file link.');
  // A direct link to a diagram source is drawn in the browser when its content is recognised.
  if(TIER0_FILE.test(path)){const text=await raw(owner,repo,ref,path,MAX_SOURCE);const format=detectFormat(text,path);
   if(!format)throw new HttpError(400,'This file is not a recognised diagram source. Link a Mermaid, compose, Kubernetes, Terraform, OpenAPI or Actions file, or a Markdown document.');
   return tier0(text,format,path.split('/').pop()!,`https://github.com/${owner}/${repo}/blob/${ref}/${path}`,[path]);}
  if(!/\.(md|mdx|txt)$/i.test(path))throw new HttpError(400,'Choose a Markdown, text or diagram source file.');}
 else if(parts.length>2)throw new HttpError(400,'Use a repository root or a direct file link.');
 // Only a repository root spends the shared GitHub API allowance, so only it asks for the Turnstile check.
 else{await humanCheck(request,'github');const response=await api(`/repos/${owner}/${repo}/git/trees/HEAD?recursive=1`);if(!response.ok)throw githubRefusal(response,!!setting('GITHUB_TOKEN'));const tree=JSON.parse(await boundedText(response,4000000)) as {sha:string;tree:{path:string;type:string;size?:number}[]};ref=tree.sha;
  const {picks,explicit,alternatives}=planRepoImport(tree.tree),base=ref;
  // Draws the first pick that fetches and is recognised as the format it was picked for.
  const draw=async(list:Tier0Pick[])=>{let fetched=0;
   for(const pick of list.slice(0,4)){
    if(fetched+pick.paths.length>MAX_FILES+4)break;fetched+=pick.paths.length;
    const files:{path:string;text:string}[]=[];
    try{for(const p of pick.paths)files.push({path:p,text:await raw(owner,repo,base,p,MAX_SOURCE)});}catch{continue;}
    const text=joinSources(pick.format,files);if(text.length>MAX_SOURCE)continue;
    const format=detectFormat(text,pick.paths[0]);if(format!==pick.format)continue;
    const single=pick.paths.length===1;
    return tier0(text,format,single?pick.paths[0].split('/').pop()!:pick.label,`https://github.com/${owner}/${repo}/${single?'blob':'tree'}/${base}/${single?pick.paths[0]:pick.label.replace(/\/$/,'').replace(/^repository root$/,'')}`,pick.paths);
   }
   return null;
  };
  // The person chose one of the instant alternatives offered with the document.
  if(body.pick!==undefined){const chosen=picks.find(p=>p.label===body.pick);if(!chosen)throw new HttpError(400,'That source is no longer in the repository. Import the repository again.');
   const drawn=await draw([chosen]);if(!drawn)throw new HttpError(400,'That file could not be read as a diagram source.');return drawn;}
  // A source written as the architecture is drawn instantly; anything else does not replace the read.
  const drawn=await draw(explicit);if(drawn)return drawn;
  const candidates=tree.tree.filter(x=>x.type==='blob'&&/(^|\/)(?:internal_)?architecture\.md$/i.test(x.path)&&!x.path.includes('node_modules/')).sort((a,b)=>a.path.split('/').length-b.path.split('/').length);const readmes=tree.tree.filter(x=>x.type==='blob'&&/(^|\/)readme\.md$/i.test(x.path)&&!/(node_modules|vendor|examples)\//.test(x.path)).sort((a,b)=>a.path.split('/').length-b.path.split('/').length);const chosen=candidates[0]||readmes[0];
  if(!chosen){const fallback=await draw([...alternatives.filter(p=>p.format!=='actions'),...alternatives.filter(p=>p.format==='actions')]);if(fallback)return fallback;throw new HttpError(400,'No diagram source, architecture.md or README.md found. Paste a direct file link or upload your document.');}
  path=chosen.path;offers=alternatives.map(p=>({label:p.label,format:p.format}));}
 const raw320=await raw(owner,repo,ref,path,320000);const selection=/(^|\/)readme\.md$/i.test(path)?architectureFromReadme(raw320):{document:raw320,focused:false};const document=selection.document;if(document.length>80000)throw new HttpError(400,`This document is ${document.length.toLocaleString('en-GB')} characters, and AI drawing reads up to 80,000. Upload a shorter overview.`);return Response.json({document,selection:selection.focused?'architecture sections':'full document',name:path.split('/').pop(),source:`https://github.com/${owner}/${repo}/blob/${ref}/${path}`,alternatives:offers},{headers:{'Cache-Control':'no-store'}});
 }catch(e){return failure(e);}
}
