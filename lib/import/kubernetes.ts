import {parseAllDocuments} from 'yaml';
import type {IconId} from '../architecture/icon-catalog.ts';
import type {Kind} from '../architecture/model.ts';
import {hintFor} from '../ir/icons.ts';
import {emptyIr,slug,type IrConcept,type IrDocument,type Relation} from '../ir/model.ts';
import {SourceLines,escapeRe,titleCase,type Imported} from './source.ts';

/** Kubernetes manifests → IR. Only references written in the manifests become connections:
 *  - a Service routes to the workloads its selector matches;
 *  - an Ingress routes to the Services named in its backends;
 *  - a workload reads the ConfigMaps and Secrets and mounts the claims named in envFrom, env and volumes;
 *  - an autoscaler scales its scaleTargetRef;
 *  - an env or ConfigMap value naming a Service's DNS name (`svc:port`, `http://svc`, `svc.ns.svc.cluster.local`)
 *    is a configured call to it.
 *  LoadBalancer and NodePort Services and Ingresses receive outside traffic. Namespaces become groups.
 *  RBAC, service accounts and policies describe permissions, not architecture, and are counted in a note. */
type Meta={name?:string;namespace?:string;labels?:Record<string,string>};
type Obj={apiVersion?:string;kind?:string;metadata?:Meta;spec?:Record<string,unknown>;data?:Record<string,unknown>;stringData?:Record<string,unknown>;items?:Obj[]};
type Container={name?:string;image?:string;env?:{name?:string;value?:unknown;valueFrom?:{configMapKeyRef?:{name?:string};secretKeyRef?:{name?:string}}}[];envFrom?:{configMapRef?:{name?:string};secretRef?:{name?:string}}[]};
type PodSpec={containers?:Container[];initContainers?:Container[];volumes?:{name?:string;configMap?:{name?:string};secret?:{secretName?:string};persistentVolumeClaim?:{claimName?:string};projected?:{sources?:{configMap?:{name?:string};secret?:{name?:string}}[]}}[]};
type Template={metadata?:Meta;spec?:PodSpec};

const WORKLOADS=['Deployment','StatefulSet','DaemonSet','Job','CronJob','ReplicaSet','Pod','ReplicationController'];
const DRAWN=new Set([...WORKLOADS,'Service','Ingress','ConfigMap','Secret','PersistentVolumeClaim','HorizontalPodAutoscaler']);
// Permission, policy and cluster plumbing: real, but not part of the request path.
const QUIET=new Set(['Namespace','ServiceAccount','Role','RoleBinding','ClusterRole','ClusterRoleBinding','NetworkPolicy','PodDisruptionBudget','LimitRange','ResourceQuota','PriorityClass','StorageClass','PersistentVolume','CustomResourceDefinition','MutatingWebhookConfiguration','ValidatingWebhookConfiguration','Endpoints','EndpointSlice']);
/** A readable diagram holds about fifteen components; past that, a Service that fronts exactly one
 *  workload is drawn as that workload (microservices-demo pairs every Deployment with one). */
const FOLD_OVER=15;

type Res={obj:Obj;kind:string;name:string;ns:string;line:number;evidence:string};
const templateOf=(r:Res):Template|undefined=>r.kind==='Pod'?{metadata:r.obj.metadata,spec:r.obj.spec as PodSpec}:r.kind==='CronJob'?((r.obj.spec?.jobTemplate as {spec?:{template?:Template}})?.spec?.template):r.obj.spec?.template as Template|undefined;
const role=(icon:IconId,kind:Kind)=>({icon,kind});

export function importKubernetes(text:string):Imported<IrDocument>{
 const src=new SourceLines(text),warnings:string[]=[];
 const docs=parseAllDocuments(text,{prettyErrors:true});
 if(!Array.isArray(docs))throw new Error('These manifests are empty. Paste Kubernetes YAML with "apiVersion" and "kind".');
 // Line of each document's start, so evidence is searched inside the right document.
 const lineAt=(offset:number)=>{let n=0;for(let i=0;i<offset&&i<text.length;i++)if(text.charCodeAt(i)===10)n++;return n;};
 const resources:Res[]=[],skipped=new Map<string,number>();
 for(const d of docs){
  if(d.errors.length)throw new Error(`Line ${lineAt(d.errors[0].pos[0])+1}: ${d.errors[0].message.split('\n')[0]}`);
  const value=d.toJS({maxAliasCount:50}) as Obj|null;if(!value||typeof value!=='object')continue;
  const start=lineAt(d.range[0]);
  for(const obj of value.kind==='List'&&Array.isArray(value.items)?value.items:[value]){
   if(typeof obj?.kind!=='string'||typeof obj.apiVersion!=='string')throw new Error(`Line ${start+1}: a manifest needs "apiVersion" and "kind".`);
   const name=obj.metadata?.name;
   if(!DRAWN.has(obj.kind)){skipped.set(obj.kind,(skipped.get(obj.kind)??0)+1);continue;}
   if(typeof name!=='string'||!name)throw new Error(`Line ${start+1}: this ${obj.kind} has no metadata.name.`);
   const at=src.find(new RegExp(`^\\s+name:\\s*["']?${escapeRe(name)}["']?\\s*(#.*)?$`),start)??src.find(new RegExp(`^kind:\\s*${obj.kind}\\b`),start);
   resources.push({obj,kind:obj.kind,name,ns:obj.metadata?.namespace??'default',line:at?.line??start+1,evidence:at?.text??`${obj.kind} ${name}`});
  }
 }
 const other=[...skipped].filter(([k])=>!QUIET.has(k));
 if(other.length)warnings.push(`Not drawn: ${other.map(([k,n])=>`${n} ${k}`).join(', ')}.`);
 if(!resources.length)throw new Error('No workloads, Services or Ingresses found. Paste Kubernetes manifests (Deployment, Service, Ingress…).');
 const quiet=[...skipped].filter(([k])=>QUIET.has(k));
 const ir=emptyIr('Kubernetes workloads'),taken=new Set<string>();
 if(quiet.length)ir.notes.push(`Permissions and cluster settings are not drawn: ${quiet.map(([k,n])=>`${n} ${k}`).join(', ')}.`);
 const key=(kind:string,ns:string,name:string)=>`${kind}/${ns}/${name}`;
 const byKey=new Map(resources.map(r=>[key(r.kind,r.ns,r.name),r]));
 const workloads=resources.filter(r=>WORKLOADS.includes(r.kind));
 const services=resources.filter(r=>r.kind==='Service');
 const spec=(r:Res)=>(r.obj.spec??{}) as {type?:string;selector?:Record<string,string>;externalName?:string;ports?:{port?:number}[]};
 const selects=(svc:Res,w:Res)=>{const sel=spec(svc).selector,labels=templateOf(w)?.metadata?.labels??{};
  return svc.ns===w.ns&&!!sel&&Object.keys(sel).length>0&&Object.entries(sel).every(([k,v])=>labels[k]===v);};
 const targets=new Map(services.map(s=>[s,workloads.filter(w=>selects(s,w))]));
 const exposed=(s:Res)=>['LoadBalancer','NodePort'].includes(spec(s).type??'');
 // Fold Services into their only workload when the drawing would be crowded.
 const foldable=services.filter(s=>!exposed(s)&&targets.get(s)!.length===1);
 const fold=resources.length>FOLD_OVER&&resources.length-foldable.length>=2?new Set(foldable):new Set<Res>();
 if(fold.size)ir.notes.push(`Services that front a single workload are drawn as that workload: ${[...fold].map(s=>s.name).join(', ')}.`.slice(0,500));
 const ids=new Map<Res,string>();
 const push=(r:Res,c:Omit<IrConcept,'id'|'evidence'>)=>{const id=slug(r.kind==='Service'&&workloads.some(w=>w.name===r.name)?`${r.name}_svc`:r.name,taken);ids.set(r,id);ir.concepts.push({id,...c,evidence:r.evidence});};
 const idOf=(r:Res)=>fold.has(r)?ids.get(targets.get(r)![0]):ids.get(r);
 const unique=(xs:string[])=>[...new Set(xs)];
 for(const r of resources){
  if(fold.has(r))continue;
  const multi=new Set(resources.filter(x=>x.name===r.name).map(x=>x.kind)).size>1;
  const label=(suffix:string)=>`${titleCase(r.name)}${multi||suffix==='autoscaler'?` ${suffix}`:''}`.slice(0,45);
  if(WORKLOADS.includes(r.kind)){
   const images=unique([...templateOf(r)?.spec?.containers??[]].map(c=>String(c.image??'')).filter(Boolean));
   const image=images[0]?.split('@')[0]??'';
   const hint=hintFor(r.name)??hintFor(image.split('/').pop()?.split(':')[0]??'',true);
   const fallback=r.kind==='CronJob'?role('scheduler','service'):r.kind==='Job'?role('worker','service'):null;
   const replicas=(r.obj.spec as {replicas?:unknown})?.replicas;
   push(r,{label:titleCase(r.name).slice(0,45),...(hint??fallback??{kind:'service' as const}),
    description:`${r.kind}${typeof replicas==='number'?` × ${replicas}`:''}${images.length?`, runs ${images.join(', ')}`:''}`.slice(0,350)});
  }else if(r.kind==='Service'){
   const s=spec(r),ports=(s.ports??[]).map(p=>p.port).filter(Boolean);
   const external=s.type==='ExternalName';
   push(r,{label:label('service'),...(external?role('external','external'):exposed(r)?role('load_balancer','service'):role('discovery','service')),
    description:`${s.type??'ClusterIP'} Service${external&&s.externalName?` for ${s.externalName}`:''}${ports.length?` on port ${ports.join(', ')}`:''}`.slice(0,350)});
  }else if(r.kind==='Ingress')push(r,{label:label('ingress'),...role('gateway','service'),description:'Ingress'});
  else if(r.kind==='ConfigMap')push(r,{label:label('config'),...role('registry','storage'),description:`ConfigMap with ${Object.keys(r.obj.data??{}).length} keys`});
  else if(r.kind==='Secret')push(r,{label:label('secret'),...role('encryption','security'),description:'Secret'});
  else if(r.kind==='PersistentVolumeClaim')push(r,{label:label('volume'),...role('storage','storage'),description:'PersistentVolumeClaim'});
  else if(r.kind==='HorizontalPodAutoscaler')push(r,{label:label('autoscaler'),...role('cluster','service'),description:'HorizontalPodAutoscaler'});
 }
 const add=(from:string|undefined,to:string|undefined,type:Relation,label:string,evidence:string)=>{
  if(!from||!to||from===to||ir.relations.some(r=>r.from===from&&r.to===to&&r.type===type))return;
  ir.relations.push({from,to,type,label:label.slice(0,55),evidence});
 };
 // Evidence for a reference: the first line naming it inside that resource's document.
 const within=(r:Res,pattern:RegExp)=>src.quote(pattern,r.line-1)||r.evidence;
 const word=(s:string)=>new RegExp(`(^|[\\s:"'/=@])${escapeRe(s)}([\\s"':./,]|$)`);
 // Outside traffic: one external concept for exposed Services and Ingresses.
 const entries=resources.filter(r=>r.kind==='Ingress'||(r.kind==='Service'&&exposed(r)));
 if(entries.length){
  const outside=slug('outside_traffic',taken);
  ir.concepts.unshift({id:outside,label:'Outside traffic',kind:'external',icon:'customer',description:'Requests from outside the cluster',evidence:entries[0].evidence});
  for(const r of entries){const ports=(spec(r).ports??[]).map(p=>p.port).filter(Boolean);
   add(outside,idOf(r),'request',r.kind==='Ingress'?'https':ports.length?`port ${ports.slice(0,3).join(', ')}`:'exposed',within(r,r.kind==='Ingress'?/^\s*(rules|defaultBackend|backend):/:/^\s*type:\s*(LoadBalancer|NodePort)/));}
 }
 for(const [s,ws] of targets){if(fold.has(s))continue;
  for(const w of ws)add(idOf(s),ids.get(w),'request','routes to',within(s,/^\s*selector:/));
  if(!ws.length&&spec(s).type!=='ExternalName'&&spec(s).selector)warnings.push(`Service ${s.name} selects no workload in these manifests.`);}
 const lookup=(kind:string,ns:string,name:string|undefined)=>name?byKey.get(key(kind,ns,name)):undefined;
 const missing=new Set<string>();
 const need=(from:Res,kind:string,name:string|undefined,type:Relation,label:string)=>{
  if(!name)return;const target=lookup(kind,from.ns,name);
  if(!target){const m=`${from.name} refers to ${kind} ${name}, which is not in these manifests.`;if(!missing.has(m)){missing.add(m);warnings.push(m);}return;}
  add(ids.get(from),idOf(target),type,label,within(from,word(name)));
 };
 for(const r of resources.filter(x=>x.kind==='Ingress')){
  const sp=(r.obj.spec??{}) as {defaultBackend?:{service?:{name?:string}};backend?:{serviceName?:string};rules?:{host?:string;http?:{paths?:{path?:string;backend?:{service?:{name?:string};serviceName?:string}}[]}}[]};
  const backends:[string|undefined,string][]=[[sp.defaultBackend?.service?.name??sp.backend?.serviceName,'default']];
  for(const rule of sp.rules??[])for(const p of rule.http?.paths??[])backends.push([p.backend?.service?.name??p.backend?.serviceName,`${rule.host??''}${p.path??'/'}`]);
  for(const [name,label] of backends)need(r,'Service',name,'request',label);
 }
 for(const r of resources.filter(x=>x.kind==='HorizontalPodAutoscaler')){
  const ref=(r.obj.spec as {scaleTargetRef?:{kind?:string;name?:string}})?.scaleTargetRef;
  need(r,ref?.kind??'Deployment',ref?.name,'configure','scales');
 }
 // A value that names a Service's DNS name, with the target's own Service excluded.
 const serviceIn=(value:string,self:Res)=>services.filter(s=>!targets.get(s)!.includes(self)&&
  new RegExp(`(^|[/@=,\\s])${escapeRe(s.name)}(\\.${escapeRe(s.ns)}(\\.svc(\\.cluster\\.local)?)?)?(:\\d+|/|$|,)`).test(value));
 for(const w of workloads){
  const t=templateOf(w)?.spec;if(!t)continue;
  const containers=[...t.containers??[],...t.initContainers??[]];
  for(const c of containers){
   for(const f of c.envFrom??[]){need(w,'ConfigMap',f.configMapRef?.name,'configure','reads config');need(w,'Secret',f.secretRef?.name,'configure','reads secret');}
   for(const e of c.env??[]){
    need(w,'ConfigMap',e.valueFrom?.configMapKeyRef?.name,'configure','reads config');need(w,'Secret',e.valueFrom?.secretKeyRef?.name,'configure','reads secret');
    if(typeof e.value==='string'||typeof e.value==='number')for(const s of serviceIn(String(e.value),w)){
     const label=String(e.name??'').replace(/_(URL|URI|HOST|ENDPOINT|ADDR|ADDRESS|SERVICE_ADDR|DSN)$/i,'').replace(/_/g,' ').toLowerCase();
     add(ids.get(w),idOf(s),'request',label||'calls',within(w,new RegExp(`["']?${escapeRe(String(e.value))}["']?\\s*$`)));
    }
   }
  }
  // Values in a ConfigMap the workload loads count as its own configuration.
  for(const cm of containers.flatMap(c=>(c.envFrom??[]).map(f=>f.configMapRef?.name)).map(n=>lookup('ConfigMap',w.ns,n)).filter((x):x is Res=>!!x))
   for(const [k,v] of Object.entries(cm.obj.data??{}))if(typeof v==='string')for(const s of serviceIn(v,w))
    add(ids.get(w),idOf(s),'request',k.replace(/_(URL|URI|HOST|ADDR|ADDRESS|DSN)$/i,'').replace(/_/g,' ').toLowerCase()||'calls',within(cm,new RegExp(`^\\s*${escapeRe(k)}:`)));
  for(const v of t.volumes??[]){
   need(w,'ConfigMap',v.configMap?.name,'configure','mounts config');need(w,'Secret',v.secret?.secretName,'configure','mounts secret');
   need(w,'PersistentVolumeClaim',v.persistentVolumeClaim?.claimName,'write','stores data');
   for(const p of v.projected?.sources??[]){need(w,'ConfigMap',p.configMap?.name,'configure','mounts config');need(w,'Secret',p.secret?.name,'configure','mounts secret');}
  }
  // StatefulSets declare their claims inline; each becomes storage the set writes to.
  for(const claim of ((w.obj.spec as {volumeClaimTemplates?:{metadata?:Meta}[]})?.volumeClaimTemplates??[])){
   const name=claim.metadata?.name;if(!name)continue;
   const id=slug(`${w.name}_${name}`,taken),ev=within(w,/^\s*volumeClaimTemplates:/);
   ir.concepts.push({id,label:`${titleCase(name)} volume`.slice(0,45),kind:'storage',icon:'storage',description:`Volume claim template of ${w.name}`,evidence:ev});
   add(ids.get(w),id,'write','stores data',ev);
  }
 }
 // Namespaces: a group each, once any manifest names one.
 const namespaces=[...new Set(resources.map(r=>r.ns))];
 if(resources.some(r=>r.obj.metadata?.namespace)||skipped.has('Namespace')){
  for(const ns of namespaces){
   const members=unique(resources.filter(r=>r.ns===ns).map(r=>idOf(r)).filter((x):x is string=>!!x));
   const extra=ir.concepts.filter(c=>c.description?.startsWith('Volume claim template of ')&&resources.some(r=>r.ns===ns&&c.description===`Volume claim template of ${r.name}`)).map(c=>c.id);
   if(members.length)ir.groups.push({id:slug(`ns_${ns}`,taken),label:`${ns} namespace`,members:[...members,...extra],evidence:src.quote(new RegExp(`^\\s*(namespace|name):\\s*["']?${escapeRe(ns)}["']?\\s*$`))||ns});
  }
  ir.title=namespaces.length===1&&namespaces[0]!=='default'?`${titleCase(namespaces[0])} on Kubernetes`:ir.title;
 }
 const linked=new Set(ir.relations.flatMap(r=>[r.from,r.to]));
 const alone=ir.concepts.filter(c=>!linked.has(c.id)).map(c=>c.label);
 if(alone.length)ir.notes.push(`No reference is declared for: ${alone.join(', ')}.`.slice(0,500));
 ir.notes.push('Drawn from the manifests only: calls made without a configured Service name are not shown.');
 return {ir,warnings};
}
