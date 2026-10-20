import {CARRIES,VIEW_KINDS,type Carry,type ViewKind} from '../architecture/model.ts';
import {MAX_RING} from '../architecture/layouts/validate.ts';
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
 *  Version 2 adds `subject general|software` and the concept option `shape=cs_<12 hex>`, and P3's views and narration:
 *
 *    kind cycle                      (or process, journey, timeline wrap=<2-8>; at most once)
 *    loop evap cloud rain river ocean   (kind cycle only: 3-16 distinct concepts, clockwise from 12 o'clock)
 *    concept rain "Rain" at="Day 3" slot="STAGE 3" order=4
 *    rel rain -> river transfer "runs off" carries=water say="The rain runs off into the rivers."
 *    story main "Round the cycle" say="Start at the ocean." : r1 r2
 *
 *  A version-2 document says `version 2` before it uses any of them, and uses at least one; every other document is
 *  written exactly as version 1 always was. Anywhere else they raise exactly version 1's errors ("Unknown statement
 *  subject.", "Unknown statement kind.", "Unknown option shape.", "Unknown option say."), and a `version 2` statement
 *  in a text that uses none is refused as version 1 refused it. So a reader that parses one line at a time, as the
 *  compact extractor does with model output, sees what it saw before version 2 existed (plan D2: document generations
 *  are unchanged). Whether a loop's ring is joined by relations is the compiler's to check (viewProblem).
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
/** `allowed` words may be written bare (flags) or as key=value; `keyed` ones, version 2's, only as key=value. */
function options(words:Token[],at:number,allowed:string[],keyed:string[]=[]){
 const opts:Record<string,string>={},flags=new Set<string>();
 for(const {v:w,quoted} of words){if(quoted)throw new IrSyntaxError(at,`Unexpected text "${w}".`);const eq=w.indexOf('=');
  if(eq>0){const k=w.slice(0,eq);if(!allowed.includes(k)&&!keyed.includes(k))throw new IrSyntaxError(at,`Unknown option ${k}.`);opts[k]=w.slice(eq+1);}
  else{if(!allowed.includes(w))throw new IrSyntaxError(at,`Unknown word ${w}.`);flags.add(w);}
 }
 return {opts,flags};
}
const CONCEPT_OPTIONS=['kind','role','icon','domain','ev','desc','inferred','claimed'],CONCEPT_OPTIONS_V2=[...CONCEPT_OPTIONS,'shape'];
const idOk=(id:string)=>/^[a-z][a-z0-9_-]{0,40}$/.test(id)&&!['constructor','prototype','__proto__'].includes(id);
/** Version 2's bounded text options: slot captions and narration. */
function bounded(opts:Record<string,string>,key:string,max:number,at:number){
 const v=opts[key];if(v!==undefined&&v.length>max)throw new IrSyntaxError(at,`Keep ${key}= to ${max} characters.`);return v;
}

export function parseIr(text:string):IrDocument{
 if(text.length>200000)throw new Error('Use a diagram source under 200,000 characters.');
 const ir=emptyIr();let titled=false;
 // The first version statement fixes the document's version; a later one must repeat it.
 let version:IrVersion|undefined,versionAt=0,loopAt=0;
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
  if(word==='kind'&&v2){
   if(ir.kind)throw new IrSyntaxError(at,'Write one kind statement.');
   const k=w[0]?.quoted?'':v[0]??'';if(!(VIEW_KINDS as readonly string[]).includes(k))throw new IrSyntaxError(at,'Write the kind as: kind process, kind cycle, kind journey or kind timeline.');
   const {opts}=options(w.slice(1),at,[],['wrap']);
   if(opts.wrap!==undefined){if(k!=='timeline')throw new IrSyntaxError(at,'Only kind timeline takes wrap=.');if(!/^[2-8]$/.test(opts.wrap))throw new IrSyntaxError(at,'Write wrap= as a whole number from 2 to 8.');ir.wrap=Number(opts.wrap);}
   ir.kind=k as ViewKind;return;
  }
  if(word==='loop'&&v2){
   if(ir.loop)throw new IrSyntaxError(at,'Write one loop statement.');
   if(w.length<3||w.length>MAX_RING||w.some(t=>t.quoted||!idOk(t.v)))throw new IrSyntaxError(at,`Write a loop as: loop followed by 3 to ${MAX_RING} concept ids.`);
   if(new Set(v).size!==v.length)throw new IrSyntaxError(at,'A loop names each concept once.');
   ir.loop=v;loopAt=at;return;
  }
  if(word==='concept'){
   const [id,label]=v,more=w.slice(2);if(!id||!idOk(id))throw new IrSyntaxError(at,'A concept needs a lowercase id.');if(!label)throw new IrSyntaxError(at,'A concept needs a label.');
   const {opts,flags}=options(more,at,v2?CONCEPT_OPTIONS_V2:CONCEPT_OPTIONS,v2?['at','slot','order']:[]);
   if(opts.kind&&!isKind(opts.kind))throw new IrSyntaxError(at,`Unknown kind ${opts.kind}.`);
   if(opts.role&&!isRole(opts.role))throw new IrSyntaxError(at,`Unknown role ${opts.role}.`);
   if(opts.icon&&!isIcon(opts.icon))throw new IrSyntaxError(at,`Unknown component ${opts.icon}.`);
   if(opts.shape!==undefined&&!CS_ID.test(opts.shape))throw new IrSyntaxError(at,'Write a shape as cs_ followed by 12 lowercase hex digits.');
   const atText=bounded(opts,'at',16,at),slot=bounded(opts,'slot',16,at);
   if(opts.order!==undefined&&!/^(?:0|[1-9]\d{0,2})$/.test(opts.order))throw new IrSyntaxError(at,'Write order= as a whole number from 0 to 999.');
   const status:ClaimStatus|undefined=flags.has('claimed')?'claimed':flags.has('inferred')?'inferred':undefined;
   ir.concepts.push({id,label,...(opts.kind?{kind:opts.kind}:{}),...(opts.role?{role:opts.role}:{}),...(opts.icon?{icon:opts.icon}:{}),...(opts.shape?{shape:opts.shape}:{}),...(opts.domain?{domain:opts.domain}:{}),...(opts.desc!==undefined?{description:opts.desc}:{}),...(opts.ev!==undefined?{evidence:opts.ev}:{}),...(status?{status}:{}),...(atText!==undefined?{at:atText}:{}),...(slot!==undefined?{slot}:{}),...(opts.order!==undefined?{order:Number(opts.order)}:{})} as IrDocument['concepts'][number]);
   return;
  }
  if(word==='rel'){
   const [from,arrow,to,type]=v,more=w.slice(4);
   if(!from||arrow!=='->'||!to)throw new IrSyntaxError(at,'Write a relation as: rel from -> to type.');
   if(!isRelation(type))throw new IrSyntaxError(at,`Unknown relation ${type??''}.`);
   const label=more[0]?.quoted?more.shift()!.v:undefined;
   const {opts,flags}=options(more,at,['id','ev','if','inferred'],v2?['carries','say']:[]);
   if(opts.id&&!idOk(opts.id))throw new IrSyntaxError(at,'A relation id must be lowercase.');
   if(opts.carries!==undefined&&!(CARRIES as readonly string[]).includes(opts.carries))throw new IrSyntaxError(at,`Write carries= as ${CARRIES.slice(0,-1).join(', ')} or ${CARRIES.at(-1)}.`);
   const say=bounded(opts,'say',240,at);
   ir.relations.push({...(opts.id?{id:opts.id}:{}),from,to,type,...(label!==undefined?{label}:{}),...(opts.ev!==undefined?{evidence:opts.ev}:{}),...(flags.has('inferred')?{inferred:true}:{}),...(opts.if?{condition:opts.if}:{}),...(opts.carries?{carries:opts.carries as Carry}:{}),...(say!==undefined?{say}:{})});
   return;
  }
  if(word==='group'||word==='story'){
   const colon=w.findIndex(t=>!t.quoted&&t.v===':');if(colon<0)throw new IrSyntaxError(at,`Write a ${word} as: ${word} id "label" : members.`);
   const [id,label]=v,more=w.slice(2,colon),members=v.slice(colon+1);
   if(!id||!idOk(id)||!label)throw new IrSyntaxError(at,`A ${word} needs a lowercase id and a label.`);
   if(word==='group'){const {opts}=options(more,at,['parent','ev']);ir.groups.push({id,label,...(opts.parent?{parent:opts.parent}:{}),members,...(opts.ev!==undefined?{evidence:opts.ev}:{})});}
   else{const {opts}=options(more,at,['desc'],v2?['say']:[]),say=bounded(opts,'say',240,at);ir.stories.push({id,label,...(opts.desc!==undefined?{description:opts.desc}:{}),path:members,...(say!==undefined?{say}:{})});}
   return;
  }
  throw new IrSyntaxError(at,`Unknown statement ${word}.`);
 });
 if(!titled)ir.title='Untitled diagram';
 if(ir.loop&&ir.kind!=='cycle')throw new IrSyntaxError(loopAt,'A loop needs kind cycle.');
 if(version===2){if(!usesV2(ir))throw new IrSyntaxError(versionAt,'Unsupported IR version 2.');ir.version=2;}
 return ir;
}

/** Whether a document uses a version-2 feature. A loop or wrap is written only with its kind, so the kind stands for
 *  both. */
const usesV2=(ir:IrDocument)=>ir.subject!==undefined||ir.kind!==undefined||ir.concepts.some(c=>c.shape!==undefined||c.at!==undefined||c.slot!==undefined||c.order!==undefined)||ir.relations.some(r=>r.carries!==undefined||r.say!==undefined)||ir.stories.some(s=>s.say!==undefined);

export function serializeIr(ir:IrDocument){
 const out=[`version ${usesV2(ir)?2:IR_VERSION}`,`title ${ir.title.replace(/\s+/g,' ')}`];
 if(ir.summary)out.push(`summary ${ir.summary.replace(/\s+/g,' ')}`);
 if(ir.subject)out.push(`subject ${ir.subject}`);
 if(ir.kind){out.push(`kind ${ir.kind}${ir.kind==='timeline'&&ir.wrap!==undefined?` wrap=${ir.wrap}`:''}`);if(ir.kind==='cycle'&&ir.loop)out.push(`loop ${ir.loop.join(' ')}`);}
 for(const c of ir.concepts)out.push(['concept',c.id,quote(c.label),c.kind&&`kind=${c.kind}`,c.role&&`role=${c.role}`,c.icon&&`icon=${c.icon}`,c.shape&&`shape=${c.shape}`,c.at!==undefined&&`at=${quote(c.at)}`,c.slot!==undefined&&`slot=${quote(c.slot)}`,c.order!==undefined&&`order=${c.order}`,c.domain&&`domain=${quote(c.domain)}`,c.description!==undefined&&`desc=${quote(c.description)}`,c.evidence!==undefined&&`ev=${quote(c.evidence)}`,c.status==='claimed'?'claimed':c.status==='inferred'?'inferred':''].filter(Boolean).join(' '));
 for(const r of ir.relations)out.push(['rel',r.from,'->',r.to,r.type,r.label!==undefined&&quote(r.label),r.id&&`id=${r.id}`,r.evidence!==undefined&&`ev=${quote(r.evidence)}`,r.condition&&`if=${quote(r.condition)}`,r.carries&&`carries=${r.carries}`,r.say!==undefined&&`say=${quote(r.say)}`,r.inferred&&'inferred'].filter(Boolean).join(' '));
 for(const g of ir.groups)out.push(['group',g.id,quote(g.label),g.parent&&`parent=${g.parent}`,g.evidence!==undefined&&`ev=${quote(g.evidence)}`,':',...g.members].filter(Boolean).join(' '));
 for(const s of ir.stories)out.push(['story',s.id,quote(s.label),s.description!==undefined&&`desc=${quote(s.description)}`,s.say!==undefined&&`say=${quote(s.say)}`,':',...s.path].filter(Boolean).join(' '));
 for(const n of ir.notes)out.push(`note ${n.replace(/\s+/g,' ')}`);
 return out.join('\n')+'\n';
}
