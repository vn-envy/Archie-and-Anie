import {CS_ID} from '../shapes/types.ts';
import {IR_VERSION,IR_VERSIONS,emptyIr,isIcon,isKind,isRelation,isRole,type ClaimStatus,type IrDocument,type IrVersion} from './model.ts';

/** Line-oriented text form of the IR. Each line stands alone, so a stream can be parsed and drawn
 *  as it arrives, and a diff reads like a changelog.
 *
 *    title Prometheus monitoring
 *    concept tsdb "Time-series store" kind=database ev="L18"
 *    rel scrape -> tsdb write "stores samples" ev="L19"
 *    group server "Prometheus server" : scrape tsdb
 *    story main "Scrape to alert" : r1 r2
 *    note Retention settings are not described.
 *
 *  Version 2 adds `subject general|software` and the concept option `shape=cs_<12 hex>`. A version-2 document says
 *  `version 2` before it uses either, and uses at least one; every other document is written exactly as version 1
 *  always was. Anywhere else the two raise exactly version 1's errors ("Unknown statement subject.", "Unknown option
 *  shape."), and a `version 2` statement in a text that uses neither is refused as version 1 refused it. So a reader
 *  that parses one line at a time, as the compact extractor does with model output, sees what it saw before version 2
 *  existed (plan D2: document generations are unchanged).
 */
export class IrSyntaxError extends Error{readonly line:number;constructor(line:number,message:string){super(`Line ${line}: ${message}`);this.line=line;}}

const quote=(v:string)=>`"${v.replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/\n/g,'\\n')}"`;
type Token={v:string;quoted:boolean};
function tokens(line:string,at:number){
 const out:Token[]=[];let i=0;
 while(i<line.length){
  if(line[i]===' '||line[i]==='\t'){i++;continue;}
  let word='',quoted=false;
  // key="quoted value" and bare "quoted value" both allowed; escapes cover \" \\ and \n.
  while(i<line.length&&line[i]!==' '&&line[i]!=='\t'){
   if(line[i]==='"'){i++;let closed=false;quoted=quoted||word==='';
    while(i<line.length){const c=line[i++];if(c==='\\'){const n=line[i++];word+=n==='n'?'\n':n??'';}else if(c==='"'){closed=true;break;}else word+=c;}
    if(!closed)throw new IrSyntaxError(at,'Unclosed quote.');
   }else word+=line[i++];
  }
  out.push({v:word,quoted});
 }
 return out;
}
function options(words:Token[],at:number,allowed:string[]){
 const opts:Record<string,string>={},flags=new Set<string>();
 for(const {v:w,quoted} of words){if(quoted)throw new IrSyntaxError(at,`Unexpected text "${w}".`);const eq=w.indexOf('=');
  if(eq>0){const k=w.slice(0,eq);if(!allowed.includes(k))throw new IrSyntaxError(at,`Unknown option ${k}.`);opts[k]=w.slice(eq+1);}
  else{if(!allowed.includes(w))throw new IrSyntaxError(at,`Unknown word ${w}.`);flags.add(w);}
 }
 return {opts,flags};
}
const CONCEPT_OPTIONS=['kind','role','icon','domain','ev','desc','inferred','claimed'],CONCEPT_OPTIONS_V2=[...CONCEPT_OPTIONS,'shape'];
const idOk=(id:string)=>/^[a-z][a-z0-9_-]{0,40}$/.test(id)&&!['constructor','prototype','__proto__'].includes(id);

export function parseIr(text:string):IrDocument{
 if(text.length>200000)throw new Error('Use a diagram source under 200,000 characters.');
 const ir=emptyIr();let titled=false;
 // The first version statement fixes the document's version; a later one must repeat it.
 let version:IrVersion|undefined,versionAt=0;
 text.split(/\r?\n/).forEach((raw,i)=>{
  const at=i+1,line=raw.trim();if(!line||line.startsWith('#'))return;
  const space=line.indexOf(' '),word=space<0?line:line.slice(0,space),rest=space<0?'':line.slice(space+1).trim();
  if(word==='title'){ir.title=rest.slice(0,100);titled=true;return;}
  if(word==='summary'){ir.summary=rest.slice(0,700);return;}
  if(word==='note'){ir.notes.push(rest.slice(0,500));return;}
  if(word==='version'){
   const n=IR_VERSIONS.find(x=>String(x)===rest);
   if(n===undefined||(version!==undefined&&n!==version))throw new IrSyntaxError(at,`Unsupported IR version ${rest}.`);
   if(version===undefined){version=n;versionAt=at;}
   return;
  }
  const v2=version===2;
  if(word==='subject'&&v2){if(rest!=='general'&&rest!=='software')throw new IrSyntaxError(at,'Write the subject as: subject general, or subject software.');ir.subject=rest;return;}
  const w=tokens(rest,at),v=w.map(t=>t.v);
  if(word==='concept'){
   const [id,label]=v,more=w.slice(2);if(!id||!idOk(id))throw new IrSyntaxError(at,'A concept needs a lowercase id.');if(!label)throw new IrSyntaxError(at,'A concept needs a label.');
   const {opts,flags}=options(more,at,v2?CONCEPT_OPTIONS_V2:CONCEPT_OPTIONS);
   if(opts.kind&&!isKind(opts.kind))throw new IrSyntaxError(at,`Unknown kind ${opts.kind}.`);
   if(opts.role&&!isRole(opts.role))throw new IrSyntaxError(at,`Unknown role ${opts.role}.`);
   if(opts.icon&&!isIcon(opts.icon))throw new IrSyntaxError(at,`Unknown component ${opts.icon}.`);
   if(opts.shape!==undefined&&!CS_ID.test(opts.shape))throw new IrSyntaxError(at,'Write a shape as cs_ followed by 12 lowercase hex digits.');
   const status:ClaimStatus|undefined=flags.has('claimed')?'claimed':flags.has('inferred')?'inferred':undefined;
   ir.concepts.push({id,label,...(opts.kind?{kind:opts.kind}:{}),...(opts.role?{role:opts.role}:{}),...(opts.icon?{icon:opts.icon}:{}),...(opts.shape?{shape:opts.shape}:{}),...(opts.domain?{domain:opts.domain}:{}),...(opts.desc!==undefined?{description:opts.desc}:{}),...(opts.ev!==undefined?{evidence:opts.ev}:{}),...(status?{status}:{})} as IrDocument['concepts'][number]);
   return;
  }
  if(word==='rel'){
   const [from,arrow,to,type]=v,more=w.slice(4);
   if(!from||arrow!=='->'||!to)throw new IrSyntaxError(at,'Write a relation as: rel from -> to type.');
   if(!isRelation(type))throw new IrSyntaxError(at,`Unknown relation ${type??''}.`);
   const label=more[0]?.quoted?more.shift()!.v:undefined;
   const {opts,flags}=options(more,at,['id','ev','if','inferred']);
   if(opts.id&&!idOk(opts.id))throw new IrSyntaxError(at,'A relation id must be lowercase.');
   ir.relations.push({...(opts.id?{id:opts.id}:{}),from,to,type,...(label!==undefined?{label}:{}),...(opts.ev!==undefined?{evidence:opts.ev}:{}),...(flags.has('inferred')?{inferred:true}:{}),...(opts.if?{condition:opts.if}:{})});
   return;
  }
  if(word==='group'||word==='story'){
   const colon=w.findIndex(t=>!t.quoted&&t.v===':');if(colon<0)throw new IrSyntaxError(at,`Write a ${word} as: ${word} id "label" : members.`);
   const [id,label]=v,more=w.slice(2,colon),members=v.slice(colon+1);
   if(!id||!idOk(id)||!label)throw new IrSyntaxError(at,`A ${word} needs a lowercase id and a label.`);
   if(word==='group'){const {opts}=options(more,at,['parent','ev']);ir.groups.push({id,label,...(opts.parent?{parent:opts.parent}:{}),members,...(opts.ev!==undefined?{evidence:opts.ev}:{})});}
   else{const {opts}=options(more,at,['desc']);ir.stories.push({id,label,...(opts.desc!==undefined?{description:opts.desc}:{}),path:members});}
   return;
  }
  throw new IrSyntaxError(at,`Unknown statement ${word}.`);
 });
 if(!titled)ir.title='Untitled diagram';
 if(version===2){if(!usesV2(ir))throw new IrSyntaxError(versionAt,'Unsupported IR version 2.');ir.version=2;}
 return ir;
}

/** Whether a document uses a version-2 feature. */
const usesV2=(ir:IrDocument)=>ir.subject!==undefined||ir.concepts.some(c=>c.shape!==undefined);

export function serializeIr(ir:IrDocument){
 const out=[`version ${usesV2(ir)?2:IR_VERSION}`,`title ${ir.title.replace(/\s+/g,' ')}`];
 if(ir.summary)out.push(`summary ${ir.summary.replace(/\s+/g,' ')}`);
 if(ir.subject)out.push(`subject ${ir.subject}`);
 for(const c of ir.concepts)out.push(['concept',c.id,quote(c.label),c.kind&&`kind=${c.kind}`,c.role&&`role=${c.role}`,c.icon&&`icon=${c.icon}`,c.shape&&`shape=${c.shape}`,c.domain&&`domain=${quote(c.domain)}`,c.description!==undefined&&`desc=${quote(c.description)}`,c.evidence!==undefined&&`ev=${quote(c.evidence)}`,c.status==='claimed'?'claimed':c.status==='inferred'?'inferred':''].filter(Boolean).join(' '));
 for(const r of ir.relations)out.push(['rel',r.from,'->',r.to,r.type,r.label!==undefined&&quote(r.label),r.id&&`id=${r.id}`,r.evidence!==undefined&&`ev=${quote(r.evidence)}`,r.condition&&`if=${quote(r.condition)}`,r.inferred&&'inferred'].filter(Boolean).join(' '));
 for(const g of ir.groups)out.push(['group',g.id,quote(g.label),g.parent&&`parent=${g.parent}`,g.evidence!==undefined&&`ev=${quote(g.evidence)}`,':',...g.members].filter(Boolean).join(' '));
 for(const s of ir.stories)out.push(['story',s.id,quote(s.label),s.description!==undefined&&`desc=${quote(s.description)}`,':',...s.path].filter(Boolean).join(' '));
 for(const n of ir.notes)out.push(`note ${n.replace(/\s+/g,' ')}`);
 return out.join('\n')+'\n';
}
