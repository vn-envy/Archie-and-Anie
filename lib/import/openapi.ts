import {parse} from 'yaml';
import {emptyIr,slug,type IrDocument,type Relation} from '../ir/model.ts';
import {SourceLines,escapeRe,titleCase,type Imported} from './source.ts';

/** OpenAPI 3.x and Swagger 2.0 (JSON or YAML) → IR. The API is one service with its callers in
 *  front; operations are grouped by tag (or by first path segment when untagged); security schemes
 *  and the schemas operations accept or return are components; callbacks and webhooks are events
 *  to receivers outside the API. At most fifteen components: small tag groups fold into "Other
 *  endpoints" and the least used schemas are named in a note. External `$ref` files are not fetched. */
const METHODS=['get','put','post','delete','options','head','patch','trace'] as const;
const LIMIT=15,MAX_TAGS=8;
type Op={method:string;path:string;tags?:string[];security?:Record<string,unknown>[];callbacks?:Record<string,unknown>;
 requestBody?:unknown;parameters?:unknown[];responses?:Record<string,unknown>;operationId?:string;summary?:string};
type Spec={openapi?:unknown;swagger?:unknown;info?:{title?:string;description?:string;version?:string};servers?:{url?:string}[];host?:string;basePath?:string;schemes?:string[];
 tags?:{name?:string;description?:string}[];paths?:Record<string,Record<string,unknown>>;webhooks?:Record<string,Record<string,unknown>>;security?:Record<string,unknown>[];
 components?:{securitySchemes?:Record<string,{type?:string;scheme?:string;name?:string}>;schemas?:Record<string,unknown>};securityDefinitions?:Record<string,{type?:string;scheme?:string;name?:string}>;definitions?:Record<string,unknown>};

/** Schema names a value refers to, directly or through arrays and combinators, without following refs. */
function refs(value:unknown,out=new Set<string>(),depth=0):Set<string>{
 if(depth>12||!value||typeof value!=='object')return out;
 if(Array.isArray(value)){for(const v of value)refs(v,out,depth+1);return out;}
 for(const [k,v] of Object.entries(value)){
  if(k==='$ref'&&typeof v==='string'){const m=/^#\/(?:components\/schemas|definitions)\/(.+)$/.exec(v);if(m)out.add(decodeURIComponent(m[1].replace(/~1/g,'/').replace(/~0/g,'~')));}
  else if(k!=='callbacks'&&k!=='example'&&k!=='examples')refs(v,out,depth+1);
 }
 return out;
}

export function importOpenApi(text:string):Imported<IrDocument>{
 const src=new SourceLines(text),warnings:string[]=[];
 let spec:Spec;
 try{spec=parse(text,{maxAliasCount:50,prettyErrors:true}) as Spec;}catch(e){throw new Error(`This OpenAPI document could not be read: ${e instanceof Error?e.message.split('\n')[0]:'invalid YAML or JSON'}.`);}
 if(!spec||typeof spec!=='object')throw new Error('This is not an OpenAPI document.');
 const v3=typeof spec.openapi==='string'&&/^3\./.test(spec.openapi),v2=String(spec.swagger)==='2.0'||String(spec.swagger)==='2';
 if(!v3&&!v2)throw new Error('Only OpenAPI 3.x and Swagger 2.0 documents are supported (with "openapi: 3…" or "swagger: \'2.0\'").');
 if(!spec.paths&&!spec.webhooks)throw new Error('This OpenAPI document has no paths or webhooks to draw.');
 const title=spec.info?.title?.trim()||'API';
 const ir=emptyIr(title.slice(0,100)),taken=new Set<string>();
 if(spec.info?.description)ir.summary=spec.info.description.replace(/\s+/g,' ').slice(0,700);
 // Evidence: the line that writes a key, searched from a starting line (YAML or JSON).
 const keyLine=(key:string,from=0)=>src.find(new RegExp(`^\\s*(- )?["']?${escapeRe(key)}["']?\\s*:`),from);
 const pathsAt=keyLine('paths')?.line??0;
 const ops:Op[]=[];
 for(const [path,item] of Object.entries(spec.paths??{})){
  if(!item||typeof item!=='object')continue;
  if(typeof (item as {$ref?:unknown}).$ref==='string')warnings.push(`${path}: a path $ref is not followed.`);
  const shared=Array.isArray((item as {parameters?:unknown[]}).parameters)?(item as {parameters:unknown[]}).parameters:[];
  for(const m of METHODS){const o=item[m] as Omit<Op,'method'|'path'>|undefined;if(o&&typeof o==='object')ops.push({...o,parameters:[...shared,...(o.parameters??[])],method:m.toUpperCase(),path});}
 }
 // Tag of each operation: its first tag, else its first path segment.
 const declared=(spec.tags??[]).map(t=>t?.name).filter((n):n is string=>typeof n==='string');
 const groupOf=(o:Op)=>o.tags?.[0]??`/${o.path.split('/').filter(Boolean)[0]??''}`;
 const order=[...new Set([...declared,...ops.map(groupOf)])].filter(g=>ops.some(o=>groupOf(o)===g));
 const counts=new Map(order.map(g=>[g,ops.filter(o=>groupOf(o)===g).length]));
 // Keep the largest groups; the rest share one component.
 const kept=order.length>MAX_TAGS?new Set([...order].sort((a,b)=>counts.get(b)!-counts.get(a)!||order.indexOf(a)-order.indexOf(b)).slice(0,MAX_TAGS-1)):new Set(order);
 const other=order.filter(g=>!kept.has(g));
 const groups=[...order.filter(g=>kept.has(g)),...(other.length?['__other']:[])];
 if(other.length)ir.notes.push(`Smaller endpoint groups share "Other endpoints": ${other.join(', ')}.`.slice(0,500));
 const bucket=(o:Op)=>kept.has(groupOf(o))?groupOf(o):'__other';
 // Callers and the API itself.
 const servers=v3?(spec.servers??[]).map(s=>s?.url).filter((u):u is string=>typeof u==='string'):spec.host?[`${spec.schemes?.[0]??'https'}://${spec.host}${spec.basePath??''}`]:[];
 const hostOf=(u:string)=>{try{return new URL(u,'https://relative.invalid').host.replace('relative.invalid','')||u;}catch{return u;}};
 const api=slug(`${title}_api`,taken),clients=slug('api_clients',taken);
 ir.concepts.push({id:clients,label:'API clients',kind:'external',icon:'customer',description:servers.length?`Call ${servers.join(', ')}`.slice(0,350):'Callers of this API',evidence:(v3?keyLine('servers'):keyLine('host'))?.text??keyLine('paths')?.text??title});
 ir.concepts.push({id:api,label:(/\bapi\b/i.test(title)?title:`${title} API`).slice(0,45),kind:'service',icon:'gateway',description:`${v3?`OpenAPI ${spec.openapi}`:'Swagger 2.0'}${spec.info?.version?`, version ${spec.info.version}`:''}; ${ops.length} operation${ops.length===1?'':'s'}`.slice(0,350),evidence:keyLine('title')?.text??title});
 ir.relations.push({from:clients,to:api,type:'request',label:servers.length===1?hostOf(servers[0]).slice(0,55):servers.length?`${servers.length} servers`:'calls',evidence:(v3?src.find(/^\s*(- )?["']?url["']?\s*:/,keyLine('servers')?.line??Infinity):keyLine('host'))?.text??keyLine('paths')?.text??title});
 const groupId=new Map<string,string>();
 for(const g of groups){
  const mine=ops.filter(o=>bucket(o)===g),name=g==='__other'?'Other endpoints':g.startsWith('/')?`${g} endpoints`:titleCase(g);
  const id=slug(g==='__other'?'other_endpoints':`${g.replace(/^\//,'')}_endpoints`,taken);groupId.set(g,id);
  const tag=(spec.tags??[]).find(t=>t?.name===g);
  const at=g==='__other'?keyLine(mine[0].path,pathsAt):g.startsWith('/')?keyLine(mine[0].path,pathsAt):src.find(new RegExp(`^\\s*(- )?["']?name["']?\\s*:\\s*["']?${escapeRe(g)}["']?,?\\s*$`))??src.find(new RegExp(`["']${escapeRe(g)}["']`),pathsAt);
  ir.concepts.push({id,label:name.slice(0,45),kind:'service',icon:'service',
   description:`${tag?.description?`${tag.description}. `:''}${mine.length} operation${mine.length>1?'s':''}: ${mine.map(o=>`${o.method} ${o.path}`).join(', ')}`.slice(0,350),evidence:at?.text??name});
  ir.relations.push({from:api,to:id,type:'request',label:`${mine.length} operation${mine.length>1?'s':''}`,evidence:keyLine(mine[0].path,pathsAt)?.text??mine[0].path});
 }
 // Security schemes: each group depends on the schemes its operations require.
 const schemes=v3?spec.components?.securitySchemes??{}:spec.securityDefinitions??{};
 const schemeId=new Map<string,string>();
 const schemesAt=keyLine(v3?'securitySchemes':'securityDefinitions')?.line??0;
 for(const [name,s] of Object.entries(schemes)){
  const id=slug(`${name}_auth`,taken);schemeId.set(name,id);
  const kind=s?.type==='http'?s.scheme??'http':s?.type??'scheme';
  ir.concepts.push({id,label:titleCase(name).slice(0,45),kind:'security',icon:'security',description:`${kind}${s?.name?` (${s.name})`:''} security scheme`.slice(0,350),evidence:keyLine(name,schemesAt)?.text??name});
 }
 const add=(from:string,to:string,type:Relation,label:string,evidence:string)=>{
  const same=ir.relations.find(r=>r.from===from&&r.to===to&&r.type===type);
  if(same){if(label&&!same.label?.split(', ').includes(label)&&(same.label??'').length+label.length<50)same.label=same.label?`${same.label}, ${label}`:label;return;}
  if(from!==to)ir.relations.push({from,to,type,label:label.slice(0,55),evidence});
 };
 for(const o of ops){
  const req=o.security??spec.security??[];
  for(const s of req)for(const name of Object.keys(s??{})){
   const to=schemeId.get(name);if(!to){warnings.push(`${o.method} ${o.path} requires unknown scheme ${name}.`);continue;}
   add(groupId.get(bucket(o))!,to,'dependency',schemes[name]?.type==='oauth2'?'oauth2':'requires',src.quote(new RegExp(`["']?${escapeRe(name)}["']?\\s*:`),keyLine(o.path,pathsAt)?.line??0)||name);
  }
 }
 // Schemas: sent in request bodies (write) or returned (read), by use count within the budget.
 const used=new Map<string,{groups:Map<string,{sends:boolean;returns:boolean}>;count:number}>();
 for(const o of ops){
  const g=bucket(o),bodyParams=(o.parameters??[]).filter(p=>(p as {in?:string})?.in==='body');
  const mark=(names:Set<string>,sends:boolean)=>{for(const n of names){const u=used.get(n)??{groups:new Map(),count:0};u.count++;const e=u.groups.get(g)??{sends:false,returns:false};if(sends)e.sends=true;else e.returns=true;u.groups.set(g,e);used.set(n,u);}};
  mark(refs([o.requestBody,bodyParams]),true);mark(refs(o.responses),false);
 }
 const defined=new Set(Object.keys((v3?spec.components?.schemas:spec.definitions)??{}));
 const room=Math.max(0,LIMIT-ir.concepts.length-(spec.webhooks?1:0)-(ops.some(o=>o.callbacks)?1:0));
 const schemaNames=[...used.keys()].filter(n=>defined.has(n)).sort((a,b)=>used.get(b)!.count-used.get(a)!.count||a.localeCompare(b));
 const shown=schemaNames.slice(0,room),hidden=schemaNames.slice(room);
 if(hidden.length)ir.notes.push(`Also exchanged, not drawn: ${hidden.join(', ')}.`.slice(0,500));
 const schemasAt=keyLine(v3?'schemas':'definitions',keyLine(v3?'components':'definitions')?.line??0)?.line??0;
 const schemaId=new Map<string,string>();
 const schema=(n:string,description:string)=>{let id=schemaId.get(n);if(id)return id;id=slug(`${n}_schema`,taken);schemaId.set(n,id);
  ir.concepts.push({id,label:n.slice(0,45),kind:'database',icon:'schema',description,evidence:keyLine(n,schemasAt)?.text??n});return id;};
 for(const n of shown){
  const id=schema(n,`Schema used by ${used.get(n)!.count} operation${used.get(n)!.count>1?'s':''}`);
  for(const [g,e] of used.get(n)!.groups){
   const ev=src.quote(new RegExp(`\\$ref["']?\\s*:\\s*["']#/(components/schemas|definitions)/${escapeRe(n)}["']`))||n;
   // One connection per group and schema; both directions read as an exchange.
   add(groupId.get(g)!,id,e.sends&&e.returns?'transfer':e.sends?'write':'read',e.sends&&e.returns?'accepts and returns':e.sends?'accepts':'returns',ev);
  }
 }
 if(defined.size>used.size)ir.notes.push(`${[...defined].filter(n=>!used.has(n)).length} schemas are only referenced by other schemas and are not drawn.`);
 // Callbacks: the API later calls the subscriber's URL.
 const withCallbacks=ops.filter(o=>o.callbacks&&typeof o.callbacks==='object');
 if(withCallbacks.length){
  const id=slug('callback_receivers',taken);
  ir.concepts.push({id,label:'Callback receivers',kind:'external',icon:'external',description:`Subscriber URLs called back: ${withCallbacks.flatMap(o=>Object.keys(o.callbacks!)).join(', ')}`.slice(0,350),evidence:keyLine('callbacks')?.text??'callbacks'});
  for(const o of withCallbacks)for(const name of Object.keys(o.callbacks!))add(groupId.get(bucket(o))!,id,'event',name,keyLine(name,keyLine('callbacks')?.line??0)?.text??name);
 }
 if(spec.webhooks&&typeof spec.webhooks==='object'&&Object.keys(spec.webhooks).length){
  const id=slug('webhook_receivers',taken),at=keyLine('webhooks');
  ir.concepts.push({id,label:'Webhook receivers',kind:'external',icon:'external',description:`Webhooks sent: ${Object.keys(spec.webhooks).join(', ')}`.slice(0,350),evidence:at?.text??'webhooks'});
  for(const [name,item] of Object.entries(spec.webhooks)){
   add(api,id,'event',name,keyLine(name,at?.line??0)?.text??name);
   // Payload schemas of a webhook, when there is room.
   for(const n of refs(item))if(defined.has(n)&&(schemaId.has(n)||ir.concepts.length<LIMIT))
    add(id,schema(n,'Webhook payload schema'),'read','receives',src.quote(new RegExp(`#/components/schemas/${escapeRe(n)}`))||n);
  }
 }
 if(ir.concepts.length<3&&!ops.length&&!spec.webhooks)throw new Error('This OpenAPI document has no operations to draw.');
 ir.notes.push('Drawn from the API description only: the services behind the API are not described here.');
 return {ir,warnings};
}
