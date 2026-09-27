import type {IconId} from '../architecture/icon-catalog.ts';
import type {Kind} from '../architecture/model.ts';
import {emptyIr,slug,type IrDocument,type Relation} from '../ir/model.ts';
import {SourceLines,titleCase as title,type Imported} from './source.ts';

// Cloud product names read as acronyms: "VPC", not "Vpc".
const titleCase=(s:string)=>title(s).replace(/\b(Vpc|Kms|Db|S3|Sqs|Sns|Api|Iam|Ecs|Eks|Rds|Alb|Nlb|Elb|Nat|Dns|Acm|Waf|Ecr|Efs|Gke|Aks|Cdn|Sql|Http|Tls|Ssl)\b/g,w=>w.toUpperCase());

/** Terraform (HCL) → IR with a small block reader, not a full HCL parser. Top level may hold
 *  `resource`, `data`, `module`, `locals`, `variable`, `output`, `provider`, `terraform` and a few
 *  bookkeeping blocks; anything else is rejected with its line. Connections are the references
 *  written in a block (`type.name.attr`, `module.x.out`, `data.t.n`, and through simple locals) and
 *  `depends_on`. Variables, outputs and locals are not components. Nothing is planned or fetched. */
type Block={type:string;labels:string[];line:number;start:number;end:number;header:string};

// [pattern on the resource type or module source, icon, kind, domain]
const ROLES:[RegExp,IconId,Kind,string][]=[
 [/elasticache|memorystore|redis|memcache/,'cache','database','data'],
 [/_db_|^aws_rds|rds|aurora|dynamodb|sql_database|sql_server|sql_database_instance|cosmosdb|spanner|bigtable|firestore|d1_database|docdb|documentdb|neptune|redshift|postgres|mysql|mariadb|_db$|^db$|^db_|database/,'database','database','data'],
 [/sqs|sns|pubsub|kinesis|eventbridge|cloudwatch_event_bus|eventhub|event_hub|servicebus|queue|kafka|msk|mq_broker/,'queue','queue','messaging'],
 [/ecr|artifact_registry|container_registry/,'registry','storage','storage'],
 [/s3|storage_bucket|storage_account|storage_blob|storage_container|r2_bucket|efs|ebs_volume|filestore|kv_namespace|bucket/,'storage','storage','storage'],
 [/lambda|cloudfunctions|cloud_function|function_app|workers_script|worker_script|cloud_run|cloudrun|app_runner/,'function','service','compute'],
 [/eks|ecs_cluster|container_cluster|kubernetes_cluster|gke|aks/,'cluster','service','compute'],
 [/api_gateway|apigateway|api_management|endpoints_service/,'gateway','service','network'],
 [/_lb$|_lb_|alb|elb|load_balancer|forwarding_rule|backend_service|url_map/,'load_balancer','service','network'],
 [/cloudfront|cdn|front_door/,'gateway','service','network'],
 [/route53|dns|record/,'discovery','service','network'],
 [/sfn_|step_function|workflows_workflow|logic_app/,'orchestrator','service','compute'],
 [/scheduler|cloudwatch_event_rule|cloud_scheduler/,'scheduler','service','compute'],
 [/kms|secret|key_vault|acm|certificate|ssl/,'encryption','security','security'],
 [/cognito|iam|identity|security_group|firewall|waf|policy|role|zero_trust|access/,'security','security','security'],
 [/cloudwatch_metric_alarm|alert|alarm/,'alert','service','observability'],
 [/cloudwatch|monitoring|log|trace|otel/,'collector','service','observability'],
 [/vpc|subnet|network|nat|internet_gateway|vnet|route/,'container','service','network'],
 [/instance|ec2|compute|virtual_machine|autoscaling|ecs_service|ecs_task|app_service|batch|container/,'service','service','compute'],
];
/** Plumbing that produces values rather than infrastructure. */
const HELPER=/^(random_|null_resource$|terraform_data$|local_file$|local_sensitive_file$|tls_|time_|archive_file$|external$|http$|template_file$)|_iam_policy_document$|_caller_identity$|_availability_zones$|_region$|_partition$|_ami$|_ami_ids$|_client_config$|_project$|_zones$/;
const BLOCKS=new Set(['resource','data','module','locals','variable','output','provider','terraform','moved','import','removed','check']);

/** Blank out comments and literal string text, keeping newlines and `${…}` interpolations, so
 *  references and braces can be read from what remains. */
function mask(text:string){
 const out=text.split('');let i=0;const n=text.length;
 const blank=(a:number,b:number)=>{for(let k=a;k<b;k++)if(out[k]!=='\n')out[k]=' ';};
 const string=(from:number):number=>{ // from is just after the opening quote; returns index after the closing quote
  let k=from;
  while(k<n){const c=text[k];
   if(c==='\\'){blank(k,k+2);k+=2;continue;}
   if(c==='"'){return k+1;}
   if((c==='$'||c==='%')&&text[k+1]==='{'){k=interp(k+2);continue;}
   if(c==='\n')throw new Error(`Line ${text.slice(0,k).split('\n').length}: a string is not closed.`);
   blank(k,k+1);k++;
  }
  throw new Error('A string is not closed.');
 };
 const interp=(from:number):number=>{let depth=1,k=from;
  while(k<n&&depth){const c=text[k];
   if(c==='"'){k=string(k+1);continue;}
   if(c==='{')depth++;else if(c==='}')depth--;k++;}
  return k;
 };
 while(i<n){const c=text[i];
  if(c==='#'||(c==='/'&&text[i+1]==='/')){const e=text.indexOf('\n',i);const end=e<0?n:e;blank(i,end);i=end;continue;}
  if(c==='/'&&text[i+1]==='*'){const e=text.indexOf('*/',i+2);const end=e<0?n:e+2;blank(i,end);i=end;continue;}
  if(c==='"'){const end=string(i+1);i=end;continue;}
  const heredoc=c==='<'&&text[i+1]==='<'?/^<<-?([A-Za-z_]\w*)[ \t]*\r?\n/.exec(text.slice(i,i+80)):null;
  if(heredoc){const close=new RegExp(`^[ \\t]*${heredoc[1]}[ \\t]*$`,'m'),rest=text.slice(i+heredoc[0].length),m=close.exec(rest);
   const end=m?i+heredoc[0].length+m.index+m[0].length:n;
   // Keep interpolations inside heredocs; blank the literal text.
   const body=text.slice(i,end);blank(i,end);for(const x of body.matchAll(/\$\{[^}]*\}/g))for(let k=0;k<x[0].length;k++)out[i+x.index!+k]=x[0][k];
   i=end;continue;}
  i++;
 }
 return out.join('');
}

function blocks(masked:string,src:SourceLines){
 const found:Block[]=[];const n=masked.length;let i=0,line=1;
 while(i<n){const c=masked[i];
  if(c==='\n'){line++;i++;continue;}
  if(/\s/.test(c)){i++;continue;}
  const m=/^([A-Za-z_][\w-]*)((?:[ \t]+(?:"[^"\n]*"|[A-Za-z_][\w-]*))*)[ \t]*\{/.exec(masked.slice(i,i+300));
  if(!m||!BLOCKS.has(m[1]))throw new Error(`Line ${line}: expected a resource, data, module, variable, output, locals or provider block${m?`, found "${m[1]}"`:''}.`);
  // Labels were blanked by the mask; read them from the original line.
  const header=src.lines[line-1]??'';
  const labels=[...header.slice(header.indexOf(m[1])+m[1].length,header.indexOf('{')).matchAll(/"([^"]*)"|([A-Za-z_][\w-]*)/g)].map(x=>x[1]??x[2]);
  let depth=0,k=i+m[0].length-1;const startLine=line;
  for(;k<n;k++){const d=masked[k];if(d==='\n')line++;else if(d==='{')depth++;else if(d==='}'&&!--depth)break;}
  if(depth)throw new Error(`Line ${startLine}: the ${m[1]} block is not closed.`);
  found.push({type:m[1],labels,line:startLine,start:i+m[0].length,end:k,header:header.trim()});
  i=k+1;
 }
 return found;
}

/** Top-level `name = value` attributes of a block body, by depth of brackets. */
function attributes(body:string){
 const out:{name:string;value:string;offset:number;from:number}[]=[];let depth=0,cur:{name:string;from:number;offset:number}|null=null;
 const close=(at:number)=>{if(cur){out.push({name:cur.name,value:body.slice(cur.from,at),offset:cur.offset,from:cur.from});cur=null;}};
 for(let i=0;i<body.length;i++){const c=body[i];
  if(depth===0&&(i===0||body[i-1]==='\n')){const m=/^[ \t]*([A-Za-z_][\w-]*)[ \t]*=(?!=)/.exec(body.slice(i,i+200));if(m){close(i);cur={name:m[1],from:i+m[0].length,offset:i};i+=m[0].length-1;continue;}
   const b=/^[ \t]*([A-Za-z_][\w-]*)[^\n=]*\{/.exec(body.slice(i,i+200));if(b)close(i);}
  if('{[('.includes(c))depth++;else if('}])'.includes(c))depth--;
 }
 close(body.length);return out;
}

const REF=/(?<![\w.])(module\.([A-Za-z_][\w-]*)|data\.([A-Za-z_][\w-]*)\.([A-Za-z_][\w-]*)|local\.([A-Za-z_][\w-]*)|([a-z][a-z0-9]*_[a-z0-9_]+)\.([A-Za-z_][\w-]*))(\.([A-Za-z_][\w-]*))?/g;

export function importTerraform(text:string):Imported<IrDocument>{
 const src=new SourceLines(text),warnings:string[]=[];
 const masked=mask(text),all=blocks(masked,src);
 const ir=emptyIr('Terraform infrastructure'),taken=new Set<string>(),ids=new Map<string,string>();
 const address=(b:Block)=>b.type==='module'?`module.${b.labels[0]}`:b.type==='data'?`data.${b.labels[0]}.${b.labels[1]}`:`${b.labels[0]}.${b.labels[1]}`;
 const drawable=all.filter(b=>(b.type==='resource'||b.type==='data')&&b.labels.length===2||b.type==='module'&&b.labels.length===1);
 const breaks:number[]=[];for(let i=0;i<masked.length;i++)if(masked.charCodeAt(i)===10)breaks.push(i);
 const lineOf=(offset:number)=>{let lo=0,hi=breaks.length;while(lo<hi){const mid=(lo+hi)>>1;if(breaks[mid]<offset)lo=mid+1;else hi=mid;}return lo+1;};
 const sourceOf=(b:Block)=>{const s=/^\s*source\s*=\s*"([^"]*)"/m.exec(text.slice(b.start,b.end));return s?.[1]??'';};
 const roleOf=(b:Block)=>{
  if(b.type==='module'){const s=sourceOf(b);
   // Registry sources name the product (terraform-aws-modules/rds/aws); local ones only a path.
   const product=/^[\w-]+\/([\w-]+)\/[\w-]+(\/\/.*)?$/.exec(s)?.[1]??s.split('/').filter(p=>p&&!/^\.+$/.test(p)).pop()??'';
   const words=`${product} ${b.labels[0]}`.toLowerCase().replace(/-/g,'_');
   return ROLES.find(([re])=>words.split(' ').some(w=>re.test(w)))??null;}
  return ROLES.find(([re])=>re.test(b.labels[0]))??null;
 };
 const helpers:string[]=[],skippedData:string[]=[];
 const drawn=drawable.filter(b=>{
  if(HELPER.test(b.labels[0])&&b.type!=='module'){(b.type==='data'?skippedData:helpers).push(address(b));return false;}
  // A data source only reads existing infrastructure; draw it when it names a known kind.
  if(b.type==='data'&&!roleOf(b)){skippedData.push(address(b));return false;}
  return true;
 });
 if(!all.some(b=>['resource','data','module'].includes(b.type)))throw new Error('No resource, data or module blocks found. Paste Terraform configuration (.tf).');
 if(!drawn.length)throw new Error('This configuration has only helper resources (random, null, tls, local files); there is no infrastructure to draw.');
 if(helpers.length)ir.notes.push(`Helper resources are not drawn: ${helpers.join(', ')}.`.slice(0,500));
 if(skippedData.length)warnings.push(`Lookups not drawn: ${skippedData.join(', ')}.`.slice(0,500));
 const byAddress=new Map<string,Block>();for(const b of drawn)byAddress.set(address(b),b);
 for(const b of drawn){
  const r=roleOf(b),name=b.type==='module'?b.labels[0]:b.labels[1];
  const product=b.labels[0].replace(/^(aws|google|azurerm|azuread|cloudflare|kubernetes|helm)_/,'').replace(/_/g,' ');
  const label=b.type==='module'?titleCase(name):name==='this'||name==='main'||name==='default'?titleCase(product):`${titleCase(name)} ${titleCase(product).split(' ').pop()}`;
  const id=slug(b.type==='module'?name:`${name}_${product}`,taken);ids.set(address(b),id);
  const s=b.type==='module'?sourceOf(b):'';
  ir.concepts.push({id,label:label.slice(0,45),...(r?{icon:r[1],kind:r[2],domain:r[3]}:{kind:'service' as const}),
   description:(b.type==='module'?`Module${s?` from ${s}`:''}`:`${b.type==='data'?'Existing ':''}${b.labels[0]}`).slice(0,350),evidence:b.header});
 }
 // Locals: follow simple references one or two steps so `local.x = module.vpc.vpc_id` still links.
 const locals=new Map<string,string>();
 for(const b of all.filter(x=>x.type==='locals'))for(const a of attributes(masked.slice(b.start,b.end)))locals.set(a.name,a.value);
 const add=(from:string,to:string,type:Relation,label:string,evidence:string)=>{
  if(from===to||ir.relations.some(r=>r.from===from&&r.to===to))return;
  ir.relations.push({from,to,type,label:label.slice(0,55),evidence});
 };
 const unresolved=new Set<string>();
 /** Addresses a value refers to, each with the offset of the reference written in the value. */
 const targetsIn=(value:string,depth=0,at?:number):{addr:string;at:number}[]=>{
  const out:{addr:string;at:number}[]=[];
  for(const m of value.matchAll(REF)){
   const here=at??m.index!;
   if(m[5]){if(depth<3&&locals.has(m[5]))out.push(...targetsIn(locals.get(m[5])!,depth+1,here));continue;}
   const addr=m[2]?`module.${m[2]}`:m[3]?`data.${m[3]}.${m[4]}`:`${m[6]}.${m[7]}`;
   if(ids.has(addr))out.push({addr,at:here});
   else if(m[2]&&!all.some(b=>b.type==='module'&&b.labels[0]===m[2]))unresolved.add(addr);
   else if(m[6]&&/^(aws|google|azurerm|azuread|cloudflare|kubernetes|helm)_/.test(m[6])&&!all.some(b=>b.labels[0]===m[6]&&b.labels[1]===m[7]))unresolved.add(addr);
  }
  return out;
 };
 const network=new Map<string,Set<string>>();
 for(const b of drawn){
  const from=ids.get(address(b))!,body=masked.slice(b.start,b.end),attrs=attributes(body);
  for(const {addr,at} of targetsIn(body)){
   const to=ids.get(addr)!,line=lineOf(b.start+at),evidence=src.lines[line-1]?.trim()||b.header;
   const attr=attrs.find(a=>at>=a.from&&at<a.from+a.value.length);
   if(attr?.name==='depends_on'){add(from,to,'dependency','depends on',evidence);continue;}
   // A reference names the value it wires in: `vpc_id = module.vpc.vpc_id` reads "vpc id".
   const key=/^\s*"?([A-Za-z_][\w-]*)"?\s*=(?!=)/.exec(src.lines[line-1]??'')?.[1]??attr?.name??addr.split('.').pop()!;
   add(from,to,'dependency',key.replace(/_/g,' '),evidence);
   const target=byAddress.get(addr)!;
   if(/vpc|subnet|network/.test(`${target.labels[0]} ${sourceOf(target)}`)&&roleOf(target)?.[3]==='network')network.set(addr,(network.get(addr)??new Set()).add(from));
  }
 }
 if(unresolved.size)warnings.push(`References to blocks not in this source: ${[...unresolved].join(', ')}.`.slice(0,500));
 // Group what sits in a network: a VPC or subnet that other components reference, once each.
 const housed=new Set<string>();
 for(const [addr,members] of [...network].sort((x,y)=>y[1].size-x[1].size)){
  const own=ids.get(addr)!,list=[own,...members].filter(m=>!housed.has(m));
  if(list.length<3)continue;list.forEach(m=>housed.add(m));
  ir.groups.push({id:slug(`g_${own}`,taken),label:`${ir.concepts.find(c=>c.id===own)!.label} network`,members:list,evidence:byAddress.get(addr)!.header});
 }
 const vars=all.filter(b=>b.type==='variable').length,outs=all.filter(b=>b.type==='output').length;
 if(vars||outs)ir.notes.push(`${vars} variables and ${outs} outputs are inputs and results, not components.`);
 if(drawn.some(b=>b.type==='module'))ir.notes.push('Modules are drawn as single components; their internals are not expanded.');
 const linked=new Set(ir.relations.flatMap(r=>[r.from,r.to]));
 const alone=ir.concepts.filter(c=>!linked.has(c.id)).map(c=>c.label);
 if(alone.length)ir.notes.push(`No reference is declared for: ${alone.join(', ')}.`.slice(0,500));
 ir.notes.push('Drawn from references in the configuration: they show what is wired to what, not runtime traffic.');
 return {ir,warnings};
}
