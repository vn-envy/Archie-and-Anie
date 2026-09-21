import {validateArchitecture,type Architecture,type Kind} from '../architecture/model';
/** Deliberately strict subset: reject unsupported semantics instead of quietly changing a diagram. */
export function importEraser(source:string):{architecture:Architecture;warnings:string[]} {
 if(source.length>80000)throw new Error('Use an Eraser source under 80,000 characters.');
 const a:Architecture={title:'Imported architecture',summary:'Imported from Eraser source. Review component roles before publishing.',nodes:[],edges:[],boundaries:[],flows:[],notes:[]};
 const names=new Map<string,string>(),groups=new Map<string,string>(),stack:string[]=[],warnings=new Set<string>();
 const pending:{from:string;to:string;label:string;line:string}[]=[];
 const name=(s:string)=>{const v=s.trim();if(/^"[^"\n]+"$/.test(v))return v.slice(1,-1);if(!/^[\w][\w .-]*$/.test(v))throw new Error(`Unsupported name: ${v}`);return v;};
 const fail=(i:number,s:string):never=>{throw new Error(`Line ${i+1}: ${s}`)};
 for(const [i,raw] of source.split(/\r?\n/).entries()){
 const line=raw.trim();if(!line||line.startsWith('//'))continue;
 if(/^(direction|colorMode|styleMode|typeface)\s/.test(line)){warnings.add('Source layout and styling are replaced by our visual style.');continue;}
 if(line==='}'){if(!stack.length)fail(i,'Unmatched closing group.');stack.pop();continue;}
 if(line.includes('>')||line.includes('<')){
 const match=line.match(/^("[^"]+"|[\w][\w .-]*?)\s*([<>])\s*("[^"]+"|[\w][\w .-]*?)(?:\s*:\s*([^\[\]]+))?$/);
 if(!match)fail(i,'Use a single > or < connection per line. Chains, bidirectional arrows and styled connections are not supported.');
 const m=match!;pending.push({from:name(m[m[2]==='>'?1:3]),to:name(m[m[2]==='>'?3:1]),label:(m[4]||'').trim().replace(/^"(.*)"$/,'$1'),line});continue;}
 const match=line.match(/^("[^"]+"|[\w][\w .-]*?)(?:\s*\[([^\]]*)\])?\s*(\{)?$/);
 if(!match||line==='legend {'||/\s--?\s/.test(line))fail(i,'Unsupported syntax. Import nodes, groups and directed connections only.');
 const m=match!;const n=name(m[1]);const props:Record<string,string>={};if(m[2]){
 const chunks=m[2].match(/(?:[^,"']|"[^"]*")+/g)||[];
 for(const chunk of chunks){const p=chunk.trim().match(/^(icon|label|color|colorMode|styleMode|typeface|link)\s*:\s*("[^"]*"|[^,]+)$/);if(!p)fail(i,'Unsupported property.');props[p![1]]=p![2].replace(/^"(.*)"$/,'$1');}
 if(Object.keys(props).some(k=>k!=='label'))warnings.add('Labels and topology are preserved; source icons, styles and links are not imported.');}
 if(names.has(n)||groups.has(n))fail(i,`Duplicate name: ${n}`);
 if(m[3]){if(stack.length>=2)fail(i,'Select a subsystem: only two group levels are supported.');const id=`group-${groups.size}`;groups.set(n,id);a.boundaries.push({id,label:props.label||n,parent:stack.at(-1)||'',nodeIds:[],evidence:line});stack.push(id);}
 else {const id=`node-${names.size}`;names.set(n,id);a.nodes.push({id,label:props.label||n,kind:'service' as Kind,description:'Imported component. Choose its role in the diagram editor.',evidence:line});if(stack.length)a.boundaries.find(b=>b.id===stack.at(-1))!.nodeIds.push(id);}
 }
 if(stack.length)throw new Error('A group is missing its closing brace.');
 for(const p of pending){for(const n of [p.from,p.to]){if(groups.has(n))throw new Error('Group connections are not supported. Choose explicit component endpoints.');if(!names.has(n)){const id=`node-${names.size}`;names.set(n,id);a.nodes.push({id,label:n,kind:'service',description:'Implicit component from Eraser connection.',evidence:p.line});}}
 a.edges.push({id:`edge-${a.edges.length}`,source:names.get(p.from)!,target:names.get(p.to)!,label:p.label,kind:'request',evidence:p.line,inferred:false});}
 if(a.nodes.length>15||a.edges.length>26)throw new Error('Select a subsystem with up to 15 components and 26 connections. Nothing was imported or omitted.');
 a.notes=[...warnings];return {architecture:validateArchitecture(a),warnings:[...warnings]};
}
