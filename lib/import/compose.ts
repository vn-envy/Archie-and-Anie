import {parse} from 'yaml';
import {hintFor} from '../ir/icons.ts';
import {emptyIr,slug,type IrDocument} from '../ir/model.ts';
import {SourceLines,escapeRe,titleCase,type Imported} from './source.ts';

/** docker-compose → IR. Only facts written in the file become connections:
 *  - depends_on / links: the service depends on the other (dependency);
 *  - an environment value naming another service as a host: the service calls it (request);
 *  - published ports: traffic from outside reaches the service;
 *  - named volumes: the service keeps data there.
 *  Services on exactly one custom network are grouped by it. Nothing is executed or fetched. */
type Service={image?:string;build?:unknown;depends_on?:string[]|Record<string,unknown>;links?:string[];environment?:string[]|Record<string,unknown>;ports?:unknown[];volumes?:unknown[];networks?:string[]|Record<string,unknown>;container_name?:string;command?:unknown;profiles?:string[];extends?:unknown};

export function importCompose(text:string):Imported<IrDocument>{
 const src=new SourceLines(text),warnings:string[]=[];
 const doc=parse(text,{maxAliasCount:50,prettyErrors:true}) as {name?:string;services?:Record<string,Service>;volumes?:Record<string,unknown>;networks?:Record<string,unknown>;include?:unknown};
 if(!doc||typeof doc!=='object'||!doc.services||typeof doc.services!=='object')throw new Error('No services found. Paste a docker-compose file with a top-level "services:" section.');
 if(doc.include)warnings.push('Included compose files are not fetched; only this file is drawn.');
 const ir=emptyIr(doc.name?`${titleCase(doc.name)} services`:'Compose services'),taken=new Set<string>(),ids=new Map<string,string>();
 const all=Object.keys(doc.services);
 // Large stacks gate optional alternatives behind profiles (Dify ships a dozen vector stores).
 // Past a readable size, draw the always-on services and name the optional ones in a note.
 const optional=all.filter(n=>(doc.services![n]?.profiles??[]).length);
 const needed=(n:string)=>{const d=doc.services![n]?.depends_on;return Array.isArray(d)?d:d?Object.keys(d):[];};
 const core=all.filter(n=>!optional.includes(n));
 // An optional service a core service depends on is the chosen alternative (Dify's database).
 const names=all.length>15&&core.length>=2?all.filter(n=>!optional.includes(n)||core.some(c=>needed(c).includes(n))):all;
 if(names.length<all.length)ir.notes.push(`Optional services behind compose profiles are not drawn: ${optional.filter(n=>!names.includes(n)).join(', ')}.`.slice(0,500));
 const servicesAt=src.find(/^services:\s*$/)?.line??0;
 const lineOf=(name:string)=>src.find(new RegExp(`^\\s{1,8}["']?${escapeRe(name)}["']?:\\s*(#.*)?$`),servicesAt);
 for(const name of names){
  const s=doc.services[name]??{},id=slug(name,taken);ids.set(name,id);
  if(s.extends)warnings.push(`${name}: "extends" is not resolved.`);
  const image=typeof s.image==='string'?s.image:'';
  const hint=hintFor(name)??hintFor(image.split('/').pop()?.split(':')[0]??'',true);
  ir.concepts.push({id,label:titleCase(name).slice(0,45),...(hint?{kind:hint.kind,icon:hint.icon}:{kind:'service' as const}),
   description:(image?`Runs ${image}`:s.build?'Built from this repository':'Compose service').slice(0,350)+(s.profiles?.length?` (profile: ${s.profiles.join(', ')})`:''),
   evidence:lineOf(name)?.text??name});
 }
 const add=(from:string,to:string,type:'dependency'|'request'|'write',label:string,evidence:string)=>{
  if(from===to||ir.relations.some(r=>r.from===from&&r.to===to&&r.type===type))return;
  ir.relations.push({from,to,type,label:label.slice(0,55),evidence});
 };
 const within=(name:string,pattern:RegExp)=>{const start=lineOf(name)?.line??0;return src.quote(l=>pattern.test(l),start);};
 for(const name of names){
  const s=doc.services[name]??{},id=ids.get(name)!;
  const deps=Array.isArray(s.depends_on)?s.depends_on:s.depends_on?Object.keys(s.depends_on):[];
  for(const d of [...deps,...(s.links??[]).map(l=>String(l).split(':')[0])]){
   const target=ids.get(d);if(!target){if(!all.includes(d))warnings.push(`${name} depends on unknown service ${d}.`);continue;}
   add(id,target,'dependency','depends on',within(name,new RegExp(`\\b${escapeRe(d)}\\b`)));
  }
  // An environment value that names another service as a host is a configured call to it.
  const env=Array.isArray(s.environment)?s.environment.map(String):Object.entries(s.environment??{}).map(([k,v])=>`${k}=${v??''}`);
  for(const entry of env){const [key,...rest]=entry.split('=');const value=rest.join('=');
   for(const other of names){if(other===name)continue;
    if(new RegExp(`(^|[/@:=,\\s])${escapeRe(other)}(:\\d+|/|$|,)`).test(value)){
     const target=ids.get(other)!,label=key.replace(/_(URL|URI|HOST|ENDPOINT|ADDR|ADDRESS|DSN)$/i,'').replace(/_/g,' ').toLowerCase();
     add(id,target,'request',label||'calls',within(name,new RegExp(`${escapeRe(key)}\\b`)));
    }}
  }
 }
 // Outside traffic: one external concept for every published port.
 const published=names.filter(n=>(doc.services![n]?.ports??[]).length);
 if(published.length){
  const outside=slug('outside_traffic',taken);
  ir.concepts.unshift({id:outside,label:'Outside traffic',kind:'external',icon:'customer',description:'Requests reaching published ports',evidence:src.quote(/^\s+ports:/,servicesAt)||'ports'});
  // Label with the container port. Either side may be ${VAR:-default}; use the default.
  const port=(p:unknown)=>typeof p==='object'&&p?String((p as {target?:unknown}).target??''):String(p).replace(/\$\{[^}:]*:?-([^}]*)\}/g,'$1').replace(/\$\{[^}]*\}/g,'').split(':').pop()!.replace(/\/(tcp|udp)$/,'');
  for(const n of published){const ports=[...new Set((doc.services![n].ports??[]).map(port).filter(v=>/^\d+(-\d+)?$/.test(v)))];
   add(outside,ids.get(n)!,'request',ports.length?`port ${ports.slice(0,3).join(', ')}`:'published port',within(n,/^\s+ports:/));}
 }
 // Named volumes hold data; bind mounts of repository paths do not describe architecture.
 for(const vol of Object.keys(doc.volumes??{})){
  const users=names.filter(n=>(doc.services![n]?.volumes??[]).some(v=>typeof v==='string'?v.split(':')[0]===vol:typeof v==='object'&&v!==null&&(v as {source?:unknown}).source===vol));
  if(!users.length)continue;
  const id=slug(`vol_${vol}`,taken);
  ir.concepts.push({id,label:`${titleCase(vol)} volume`.slice(0,45),kind:'storage',icon:'storage',description:'Named volume',evidence:src.quote(new RegExp(`^\\s{1,8}${escapeRe(vol)}:`),src.find(/^volumes:\s*$/)?.line??0)||vol});
  for(const u of users)add(ids.get(u)!,id,'write','stores data',within(u,new RegExp(`\\b${escapeRe(vol)}:`)));
 }
 // Group by network only when every networked service belongs to exactly one custom network.
 const netOf=new Map<string,string[]>();
 for(const n of names){const nets=doc.services![n]?.networks;netOf.set(n,Array.isArray(nets)?nets:nets?Object.keys(nets):[]);}
 const custom=Object.keys(doc.networks??{});
 if(custom.length>=2&&names.every(n=>netOf.get(n)!.length<=1)){
  for(const net of custom){const members=names.filter(n=>netOf.get(n)![0]===net).map(n=>ids.get(n)!);
   if(members.length)ir.groups.push({id:slug(`net_${net}`,taken),label:`${titleCase(net)} network`,members,evidence:src.quote(new RegExp(`^\\s{1,8}${escapeRe(net)}:`),src.find(/^networks:\s*$/)?.line??0)});}
 }else if(custom.length>=2)warnings.push('Services join several networks, so networks are not drawn as groups.');
 const linked=new Set(ir.relations.flatMap(r=>[r.from,r.to]));
 const alone=ir.concepts.filter(c=>!linked.has(c.id)).map(c=>c.label);
 if(alone.length)ir.notes.push(`No connection is declared for: ${alone.join(', ')}.`.slice(0,500));
 ir.notes.push('Drawn from the compose file only: runtime calls not configured here are not shown.');
 return {ir,warnings};
}
