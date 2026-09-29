import {sameOrigin,bodyJson,boundedText,failure,HttpError} from '@/lib/security/http';
import {setting,ipLimit} from '@/lib/commerce/runtime';
import {architectureFromReadme} from '@/lib/architecture/readme';
import {detectFormat,type Format} from '@/lib/import/detect';
import {planRepoImport,joinSources,MAX_FILES,type Tier0Pick} from '@/lib/import/repo';
import {MAX_SOURCE} from '@/lib/import/source';
const headers={'User-Agent':'Archie-Anie','Accept':'application/vnd.github+json'};
const TIER0_FILE=/\.(archie|mmd|mermaid|ya?ml|json|tf)$/i;
/** Every file read goes through here: raw host only, no redirects, bounded time and size. */
async function raw(owner:string,repo:string,ref:string,path:string,max:number){
 const response=await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/${encodeURIComponent(ref)}/${path.split('/').map(encodeURIComponent).join('/')}`,{signal:AbortSignal.timeout(20000),redirect:'manual'});
 if(!response.ok)throw new HttpError(400,'Could not read that file. Upload the document instead.');
 if(Number(response.headers.get('content-length')||0)>max)throw new HttpError(400,'This file is too large. Upload a shorter source.');
 const text=await boundedText(response,max);if(text.length>max)throw new HttpError(400,'This file is too large. Upload a shorter source.');
 return text;
}
const tier0=(document:string,format:Format,name:string,source:string,files:string[])=>Response.json({document,format,name,source,files,selection:'diagram source'},{headers:{'Cache-Control':'no-store'}});
export async function POST(request:Request){
 try{sameOrigin(request,setting('SITE_ORIGIN'));await ipLimit(request,'github',10);const body=await bodyJson(request);if(typeof body.url!=='string')throw new HttpError(400,'Enter a GitHub URL.');const url=new URL(body.url);if(url.protocol!=='https:'||url.hostname!=='github.com'||url.port||url.username||url.password)throw new HttpError(400,'Use a github.com repository or file URL.');const parts=url.pathname.split('/').filter(Boolean);if(parts.length<2||!parts.slice(0,2).every(p=>/^[\w.-]+$/.test(p)))throw new HttpError(400,'Enter a valid GitHub repository URL.');const [owner,repo]=parts;let ref='HEAD',path='',offers:{label:string;format:Format}[]=[];
 if(parts[2]==='blob'&&parts.length>=5){ref=parts[3];path=parts.slice(4).join('/');if(path.split('/').some(p=>p==='..'||p==='.'||!p))throw new HttpError(400,'Enter a valid file link.');
  // A direct link to a diagram source is drawn in the browser when its content is recognised.
  if(TIER0_FILE.test(path)){const text=await raw(owner,repo,ref,path,MAX_SOURCE);const format=detectFormat(text,path);
   if(!format)throw new HttpError(400,'This file is not a recognised diagram source. Link a Mermaid, compose, Kubernetes, Terraform, OpenAPI or Actions file, or a Markdown document.');
   return tier0(text,format,path.split('/').pop()!,`https://github.com/${owner}/${repo}/blob/${ref}/${path}`,[path]);}
  if(!/\.(md|mdx|txt)$/i.test(path))throw new HttpError(400,'Choose a Markdown, text or diagram source file.');}
 else if(parts.length>2)throw new HttpError(400,'Use a repository root or a direct file link.');
 else{const response=await fetch(`https://api.github.com/repos/${owner}/${repo}/git/trees/HEAD?recursive=1`,{headers,signal:AbortSignal.timeout(20000),redirect:'manual'});if(!response.ok)throw new HttpError(400,response.status===403?'GitHub rate limit reached. Upload the document instead.':'Repository not found. For a private repository, upload its architecture document.');const tree=JSON.parse(await boundedText(response,4000000)) as {sha:string;tree:{path:string;type:string;size?:number}[]};ref=tree.sha;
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
 const raw320=await raw(owner,repo,ref,path,320000);const selection=/(^|\/)readme\.md$/i.test(path)?architectureFromReadme(raw320):{document:raw320,focused:false};const document=selection.document;if(document.length>80000)throw new HttpError(400,'This document exceeds 80,000 characters. Upload a shorter overview.');return Response.json({document,selection:selection.focused?'architecture sections':'full document',name:path.split('/').pop(),source:`https://github.com/${owner}/${repo}/blob/${ref}/${path}`,alternatives:offers},{headers:{'Cache-Control':'no-store'}});
 }catch(e){return failure(e);}
}
