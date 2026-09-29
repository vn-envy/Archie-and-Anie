import type {Format} from './detect.ts';
import {MAX_SOURCE} from './source.ts';

/** Which tier 0 source in a repository tree to draw, before falling back to architecture.md and
 *  README. Pure, so it is tested without GitHub. Priority follows how directly a file describes the
 *  architecture: Archie IR, Mermaid, docker-compose, Kubernetes manifests, Terraform, OpenAPI, and
 *  CI workflows last, since CI is rarely the architecture. Manifests and Terraform may span several
 *  files in one directory; those are joined, within bounds. */
export type TreeEntry={path:string;type:string;size?:number};
export type Tier0Pick={format:Format;paths:string[];label:string};
export const MAX_FILES=20;

// Vendored, generated, test and sample trees describe someone else's system.
const IGNORED=/(^|\/)(node_modules|vendor|third_party|\.terraform|dist|build|out|coverage|tests?|testdata|__tests__|fixtures|examples?|samples?|docs?)\//i;
// Helm templates are not YAML until rendered; kustomize overlays are patches.
const TEMPLATED=/(^|\/)(charts?|helm[\w-]*|templates|overlays)\//i;
const K8S_DIR=/^(k8s|kube|kubernetes)([-_][\w-]*)?$|^([\w-]*[-_])?(manifests|k8s)$|^deploy(ment)?s?$/i;
const TF_DIR=/^(infra|infrastructure|terraform|tf|iac|deploy|deployment|ops|platform)$/i;
const depth=(p:string)=>p.split('/').length;
const dir=(p:string)=>p.includes('/')?p.slice(0,p.lastIndexOf('/')):'';
const base=(p:string)=>p.slice(p.lastIndexOf('/')+1);
const byDepth=(a:string,b:string)=>depth(a)-depth(b)||(a<b?-1:a>b?1:0);

export function pickTier0Sources(tree:TreeEntry[]):Tier0Pick[]{
 const files=tree.filter(x=>x.type==='blob'&&typeof x.path==='string'&&(x.size??0)<=MAX_SOURCE&&!IGNORED.test(x.path)).map(x=>x.path);
 const out:Tier0Pick[]=[];
 const first=(format:Format,match:(p:string)=>boolean,prefer?:(p:string)=>number)=>{
  const hit=files.filter(match).sort((a,b)=>(prefer?prefer(a)-prefer(b):0)||byDepth(a,b))[0];
  if(hit)out.push({format,paths:[hit],label:hit});
 };
 // Several files in one directory, within the count and size bounds.
 const directory=(format:Format,paths:string[])=>{
  const dirs=[...new Set(paths.map(dir))].sort((a,b)=>(a?depth(a):0)-(b?depth(b):0)||(a<b?-1:a>b?1:0));
  for(const d of dirs){let total=0;const chosen:string[]=[];
   for(const p of paths.filter(x=>dir(x)===d).sort()){const size=tree.find(x=>x.path===p)?.size??0;if(chosen.length>=MAX_FILES||total+size>MAX_SOURCE)break;total+=size;chosen.push(p);}
   if(chosen.length){out.push({format,paths:chosen,label:d?`${d}/`:'repository root'});return;}
  }
 };
 first('archie',p=>/\.archie$/i.test(p),p=>/(^|\/)architecture\.archie$/i.test(p)?0:1);
 first('mermaid',p=>/\.(mmd|mermaid)$/i.test(p),p=>/architecture/i.test(base(p))?0:1);
 first('compose',p=>/(^|\/)(docker-)?compose(\.[\w-]+)?\.ya?ml$/i.test(p)&&!p.startsWith('.github/'),p=>/^(docker-)?compose\.ya?ml$/i.test(base(p))?0:1);
 const yaml=files.filter(p=>/\.ya?ml$/i.test(p)&&!p.startsWith('.')&&!TEMPLATED.test(p)&&!/(^|\/)(kustomization|skaffold|values|chart|docker-compose|compose)[\w.-]*\.ya?ml$/i.test(p));
 const inDir=yaml.filter(p=>dir(p).split('/').some(s=>K8S_DIR.test(s)));
 const named=yaml.filter(p=>!inDir.includes(p)&&/(^|[-_.])(k8s|kubernetes|manifests?)([-_.]|$)/i.test(base(p).replace(/\.ya?ml$/i,'')));
 // A bundled manifest (release/kubernetes-manifests.yaml) and a manifests directory compete by depth.
 const k8s:Tier0Pick[]=[];const before=out.length;directory('kubernetes',inDir);if(out.length>before)k8s.push(out.pop()!);
 const bundle=named.sort(byDepth)[0];if(bundle)k8s.push({format:'kubernetes',paths:[bundle],label:bundle});
 out.push(...k8s.sort((a,b)=>byDepth(a.paths[0],b.paths[0])));
 directory('terraform',files.filter(p=>/\.tf$/i.test(p)&&(depth(p)===1||(TF_DIR.test(p.split('/')[0])&&depth(p)<=4))));
 first('openapi',p=>/(^|[-_.])(openapi|swagger)(\.v?\d+)?\.(ya?ml|json)$/i.test(base(p)),p=>/^(openapi|swagger)\./i.test(base(p))?0:1);
 first('actions',p=>/^\.github\/workflows\/[^/]+\.ya?ml$/i.test(p),p=>/deploy|release|publish|cd\b/i.test(base(p))?0:/\b(ci|build|test)/i.test(base(p))?1:2);
 return out;
}

/** At a repository root, only a source written as the architecture (an Archie IR file, or Mermaid
 *  named architecture) outranks the repository's own architecture.md or README. A compose file,
 *  manifests, Terraform or an OpenAPI spec describe one slice of the system and CI describes the
 *  build, so those are offered as instant alternatives instead of silently replacing the read. */
export const isArchitectureSource=(pick:Tier0Pick)=>pick.format==='archie'||(pick.format==='mermaid'&&/architecture/i.test(base(pick.paths[0])));
export function planRepoImport(tree:TreeEntry[]){
 const picks=pickTier0Sources(tree),explicit=picks.filter(isArchitectureSource);
 return {picks,explicit,alternatives:picks.filter(p=>!explicit.includes(p))};
}

/** Joined text for a multi-file pick, marking where each file begins with a comment the format allows. */
export function joinSources(format:Format,files:{path:string;text:string}[]){
 if(files.length===1)return files[0].text;
 if(format==='kubernetes')return files.map(f=>`# Source: ${f.path}\n${f.text.replace(/^---\s*\n/,'').trimEnd()}`).join('\n---\n')+'\n';
 if(format==='terraform')return files.map(f=>`# File: ${f.path}\n${f.text.trimEnd()}`).join('\n\n')+'\n';
 return files.map(f=>f.text).join('\n');
}
