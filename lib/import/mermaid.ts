import {emptyIr,slug,type IrDocument,type IrRelation,type Relation} from '../ir/model.ts';
import {SourceLines,type Imported} from './source.ts';
import {hintFor} from '../ir/icons.ts';

/** Mermaid flowchart subset: node shapes, labelled and chained links, `&` fan-in/out and two
 *  levels of subgraphs. Styling statements are skipped with a note; anything else is rejected with
 *  its line number instead of being silently dropped. */
const SHAPES:[RegExp,string][]=[
 [/^\[\(([\s\S]*)\)\]$/,'database'],[/^\(\(([\s\S]*)\)\)$/,'circle'],[/^\{\{([\s\S]*)\}\}$/,'hexagon'],[/^\[\[([\s\S]*)\]\]$/,'subroutine'],
 [/^\(\[([\s\S]*)\]\)$/,'stadium'],[/^\[\/([\s\S]*)\/\]$/,'io'],[/^\[\\([\s\S]*)\\\]$/,'io'],[/^\{([\s\S]*)\}$/,'decision'],
 [/^>([\s\S]*)\]$/,'flag'],[/^\(([\s\S]*)\)$/,'rounded'],[/^\[([\s\S]*)\]$/,'box'],
];
// Longest operators first so `-.->` is not read as `-` + `.->`.
const LINK=/^(<?-\.+->?|<?-{2,}>|<?={2,}>|-{3,}|={3,}|<?-{2,}[xo]|--(?=\s))/;
const STYLE=/^(classDef|class|style|linkStyle|click|accTitle|accDescr|direction)\b/;

type Token={ids:string[];shapes:Map<string,{label:string;shape:string}>};
function unquote(label:string){const t=label.trim();return (/^"([\s\S]*)"$/.exec(t)?.[1]??t).replace(/<br\s*\/?>/gi,' ').replace(/\s+/g,' ').trim();}

export function importMermaid(text:string):Imported<IrDocument>{
 const src=new SourceLines(text),ir=emptyIr('Imported flowchart'),warnings:string[]=[];
 const concepts=new Map<string,IrDocument['concepts'][number]>(),taken=new Set<string>(),idFor=new Map<string,string>();
 const stack:{id:string;members:string[]}[]=[];let header=false;
 const nodeId=(raw:string)=>{let id=idFor.get(raw);if(!id){id=slug(raw,taken);idFor.set(raw,id);}return id;};
 const touch=(raw:string,at:string,label?:string,shape?:string)=>{
  const id=nodeId(raw);let c=concepts.get(id);
  if(!c){c={id,label:label??raw,evidence:at};concepts.set(id,c);if(stack.length)stack[stack.length-1].members.push(id);}
  if(label!==undefined&&c.label===raw)c.label=label;
  if(shape==='database')c.kind='database';else if(shape==='decision'||shape==='hexagon')c.icon='decision';else if(shape==='circle'&&!c.icon&&!hintFor(c.label))c.icon='start';
  return id;
 };
 // One side of a link: `A`, `A[Label]`, or `A & B[Label]`.
 const side=(chunk:string,at:number):Token=>{
  const shapes=new Map<string,{label:string;shape:string}>(),ids:string[]=[];
  for(const part of chunk.split(/\s+&\s+/)){
   const m=/^([A-Za-z0-9_][\w.-]*)([\s\S]*)$/.exec(part.trim());if(!m)throw new Error(`Line ${at}: cannot read "${part.trim()}".`);
   const [,id,rest]=m;ids.push(id);
   const tail=rest.replace(/:::\w+$/,'').trim();
   if(tail){const shape=SHAPES.find(([re])=>re.test(tail));if(!shape)throw new Error(`Line ${at}: unsupported node shape "${tail}".`);shapes.set(id,{label:unquote(shape[0].exec(tail)![1]),shape:shape[1]});}
  }
  return {ids,shapes};
 };
 src.lines.forEach((raw,i)=>{
  const at=i+1,line=raw.replace(/%%.*$/,'').trim().replace(/;$/,'');if(!line)return;
  if(!header){
   if(/^(---|title:|config:)/.test(line))return;
   const h=/^(flowchart|graph)(\s+(TB|TD|BT|RL|LR))?$/i.exec(line);
   if(!h)throw new Error(`Line ${at}: only Mermaid flowcharts are supported (start with "flowchart LR" or "graph TD").`);
   header=true;return;
  }
  if(STYLE.test(line)){warnings.push(`Line ${at}: styling is not imported.`);return;}
  const sub=/^subgraph\s+([A-Za-z0-9_][\w.-]*)?\s*(?:\[(.*)\])?\s*(.*)$/.exec(line);
  if(sub){
   if(stack.length>=2)throw new Error(`Line ${at}: subgraphs can nest two levels deep.`);
   const name=sub[2]??(sub[3]||sub[1]||`Group ${ir.groups.length+1}`),id=slug(`g_${sub[1]||name}`,taken);
   ir.groups.push({id,label:unquote(name),...(stack.length?{parent:stack[stack.length-1].id}:{}),members:[],evidence:src.lines[i].trim()});
   stack.push({id,members:ir.groups[ir.groups.length-1].members});return;
  }
  if(line==='end'){if(!stack.length)throw new Error(`Line ${at}: "end" without a subgraph.`);stack.pop();return;}
  // Split a statement into sides and links, keeping labels: A -->|x| B, A -- x --> B, A --> B --> C.
  const parts:{op:string;label?:string}[]=[],chunks:string[]=[];let rest=line,current='';
  while(rest.length){
   const bracket=/^[[({>]/.test(rest)&&current.length&&!/\s$/.test(current)?closeShape(rest):0;
   if(bracket){current+=rest.slice(0,bracket);rest=rest.slice(bracket);continue;}
   const inline=/^--\s+(.+?)\s+(-->|---|-\.->|==>)/.exec(rest)||/^-\.\s+(.+?)\s+(\.->)/.exec(rest)||/^==\s+(.+?)\s+(==>)/.exec(rest);
   if(inline&&current.trim()){chunks.push(current);current='';parts.push({op:inline[2]==='.->'?'-.->':inline[2],label:inline[1]});rest=rest.slice(inline[0].length).trimStart();continue;}
   const link=LINK.exec(rest);
   if(link&&current.trim()&&/\s$|[\])}>]$|[\w]$/.test(current)){
    chunks.push(current);current='';rest=rest.slice(link[0].length);
    const pipe=/^\s*\|([^|]*)\|/.exec(rest);let label:string|undefined;if(pipe){label=pipe[1];rest=rest.slice(pipe[0].length);}
    parts.push({op:link[0],label});rest=rest.trimStart();continue;
   }
   current+=rest[0];rest=rest.slice(1);
  }
  chunks.push(current);
  const sides=chunks.map(c=>side(c,at));
  const quote=src.lines[i].trim();
  sides.forEach(s=>s.ids.forEach(id=>{const shape=s.shapes.get(id);touch(id,quote,shape?.label,shape?.shape);}));
  parts.forEach((p,k)=>{
   const dotted=p.op.includes('.'),arrow=/>|x$|o$/.test(p.op),back=p.op.startsWith('<');
   for(const a of sides[k].ids)for(const b of sides[k+1].ids){
    const from=nodeId(a),to=nodeId(b);
    const type:Relation=concepts.get(to)?.kind==='database'?'write':concepts.get(from)?.kind==='database'?'read':dotted||!arrow?'dependency':'sequence';
    if(!arrow&&!dotted)warnings.push(`Line ${at}: an undirected link is drawn as a dependency from ${a} to ${b}.`);
    const rel:IrRelation={from,to,type,evidence:quote};if(p.label)rel.label=unquote(p.label);
    ir.relations.push(rel);
    if(back&&arrow)ir.relations.push({...rel,from:to,to:from});
   }
  });
 });
 if(!header)throw new Error('This is empty. Paste a Mermaid flowchart, starting with "flowchart LR".');
 if(stack.length)throw new Error('A subgraph is missing its "end".');
 ir.concepts=[...concepts.values()];
 if(ir.concepts.length<2)throw new Error('Add at least two connected nodes.');
 return {ir,warnings};
}
/** Length of a bracketed shape at the start of `s`, honouring quotes and nesting. */
function closeShape(s:string){
 const pairs:Record<string,string>={'[':']','(':')','{':'}','>':']'};let depth=0,quoted=false;const open=s[0],close=pairs[open];
 for(let i=0;i<s.length;i++){const c=s[i];if(c==='"')quoted=!quoted;if(quoted)continue;
  if(c===open&&open!=='>')depth++;else if(open==='>'&&i===0)depth++;else if(c===close){depth--;if(!depth){
   // Shapes like [( )] or (( )) close with a run of the same characters.
   let j=i+1;while(j<s.length&&/[\])}]/.test(s[j])&&!/\s/.test(s[j]))j++;return j;}}}
 return 0;
}
