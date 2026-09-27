import {depthByLine,fnv,langOf,normalize,stripComments,type Lang} from './scan.ts';

/** Deterministic facts read from one file. Each fact cites its file and exact line range, so a
 *  change can be shown, bound to a diagram component and cited without a model.
 *  - symbol: a declaration with a comment- and whitespace-insensitive body hash and signature
 *  - import, dependency: what a module or package relies on
 *  - route: an HTTP entry point
 *  - env: configuration read from the environment
 *  - host: an external service address written in code */
export type FactKind='symbol'|'import'|'route'|'env'|'host'|'dependency';
export type Fact={kind:FactKind;path:string;name:string;line:number;end:number;hash?:string;signature?:string;exported?:boolean;
 /** Normalised body with the declaration's own name replaced, so a pure rename hashes the same. */
 body?:string};
export type FileRole='code'|'test'|'docs'|'style'|'copy'|'generated'|'config'|'other';

export function roleOf(path:string):FileRole{
 const p=path.toLowerCase();
 if(/(^|\/)(__tests__|__mocks__|tests?|spec|specs|e2e|testdata|fixtures|mocks?)\//.test(p)||/\.(test|spec|stories)\.[a-z]+$/.test(p)||/_test\.go$/.test(p)||/(^|\/)test_[^/]*\.py$|_test\.py$/.test(p))return 'test';
 if(/(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|cargo\.lock|go\.sum|poetry\.lock|uv\.lock)$/.test(p)||/(^|\/)(generated|__generated__|dist|build)\//.test(p)||/\.(pb\.go|gen\.go|generated\.[a-z]+|min\.js|snap)$/.test(p))return 'generated';
 if(/\.(md|mdx|rst|txt|adoc)$/.test(p)||/(^|\/)(docs?|documentation)\//.test(p)||/(^|\/)(license|changelog|notice)[^/]*$/.test(p))return 'docs';
 if(/\.(css|scss|sass|less|styl)$/.test(p)||/\.module\.css$/.test(p))return 'style';
 if(/(^|\/)(i18n|locales?|translations?|lang|messages)\//.test(p)||/\.(po|pot|xliff)$/.test(p))return 'copy';
 if(/(^|\/)(package\.json|go\.mod|cargo\.toml|pyproject\.toml|requirements[^/]*\.txt|dockerfile|docker-compose[^/]*\.ya?ml|compose\.ya?ml)$/.test(p)||/\.(ya?ml|toml|json|ini|cfg)$/.test(p))return 'config';
 if(langOf(p)!=='other')return 'code';
 return 'other';
}

const KEYWORDS=new Set(['if','for','while','switch','catch','return','else','function','do','try','with','await','new','typeof','super','this','constructor']);
type Header={name:string;exported:boolean;container?:boolean};

function headerAt(line:string,lang:Lang,inside:string|null):Header|null{
 if(lang==='ts'){
  if(inside){
   const m=/^\s*(?:(?:public|private|protected|static|readonly|async|override|abstract|declare|get|set)\s+)*\*?(#?[A-Za-z_$][\w$]*)\s*(?:<[^>]*>)?\s*(\(|=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>)/.exec(line);
   if(m&&!KEYWORDS.has(m[1]))return {name:`${inside}.${m[1]}`,exported:!m[1].startsWith('#')&&!/\bprivate\b/.test(line)};
   return null;
  }
  let m=/^\s*(export\s+)?(?:default\s+)?(?:declare\s+)?(?:async\s+)?function\*?\s+([A-Za-z_$][\w$]*)/.exec(line);if(m)return {name:m[2],exported:!!m[1]};
  m=/^\s*(export\s+)?(?:default\s+)?(?:declare\s+)?(?:abstract\s+)?class\s+([A-Za-z_$][\w$]*)/.exec(line);if(m)return {name:m[2],exported:!!m[1],container:true};
  m=/^\s*(export\s+)?(?:declare\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)/.exec(line);if(m)return {name:m[2],exported:!!m[1]};
  m=/^\s*(export\s+)?(?:declare\s+)?(?:interface|type|enum|namespace)\s+([A-Za-z_$][\w$]*)/.exec(line);if(m)return {name:m[2],exported:!!m[1]};
  if(/^\s*export\s+default\b/.test(line))return {name:'default',exported:true};
  return null;
 }
 if(lang==='go'){
  // Entries of a const ( ... ) or var ( ... ) block are declarations in their own right.
  if(inside){const e=/^\s+(\w+)\b/.exec(line);return e&&/block$/.test(inside)&&!/^(_)$/.test(e[1])?{name:e[1],exported:/^[A-Z]/.test(e[1])}:null;}
  let m=/^func\s+(?:\(\s*\w*\s*\*?(\w+)(?:\[[^\]]*\])?\s*\)\s*)?(\w+)/.exec(line);if(m)return {name:m[1]?`${m[1]}.${m[2]}`:m[2],exported:/^[A-Z]/.test(m[2])};
  m=/^type\s+(\w+)/.exec(line);if(m)return {name:m[1],exported:/^[A-Z]/.test(m[1])};
  m=/^(?:var|const)\s+(\w+)/.exec(line);if(m)return {name:m[1],exported:/^[A-Z]/.test(m[1])};
  m=/^(var|const)\s*\(/.exec(line);if(m)return {name:`${m[1]} block`,exported:false,container:true};
  return null;
 }
 if(lang==='rust'){
  const pub=/^\s*pub\b/.test(line);
  let m=/^\s*(?:pub(?:\([^)]*\))?\s+)?(?:default\s+)?(?:const\s+)?(?:async\s+)?(?:unsafe\s+)?(?:extern\s+"[^"]*"\s+)?fn\s+(\w+)/.exec(line);if(m)return {name:inside?`${inside}::${m[1]}`:m[1],exported:pub};
  if(inside)return null;
  m=/^\s*impl(?:<[^{]*?>)?\s+(?:([\w:]+)(?:<[^{]*?>)?\s+for\s+)?([\w:]+)/.exec(line);if(m)return {name:m[1]?`${m[2]} as ${m[1]}`:m[2],exported:false,container:true};
  m=/^\s*(?:pub(?:\([^)]*\))?\s+)?(?:unsafe\s+)?trait\s+(\w+)/.exec(line);if(m)return {name:m[1],exported:pub,container:true};
  m=/^\s*(?:pub(?:\([^)]*\))?\s+)?(?:struct|enum|union|type|const|static|macro_rules!)\s+(\w+)/.exec(line);if(m)return {name:m[1],exported:pub};
  m=/^\s*(?:pub(?:\([^)]*\))?\s+)?mod\s+(\w+)\s*\{/.exec(line);if(m)return {name:`mod ${m[1]}`,exported:pub,container:true};
  return null;
 }
 return null;
}

/** Declarations in brace languages: headers at depth 0, plus members one level inside classes,
 *  impl blocks and traits. The extent runs until the depth returns to the header's own. */
function braceSymbols(path:string,code:string,lang:Lang):Fact[]{
 const lines=code.split('\n'),depths=depthByLine(code),out:Fact[]=[];
 const containers:{name:string;depth:number;end:number}[]=[];
 const parens=(l:string)=>(l.match(/[([]/g)?.length??0)-(l.match(/[)\]]/g)?.length??0);
 const extent=(i:number,d:number)=>{
  let deeper=false,open=parens(lines[i]);
  for(let j=i+1;j<lines.length;j++){
   if(depths[j]>d)deeper=true;
   else if(deeper)return j-1;
   else if(open<=0&&(!/^\s|^[)\]}.?:|&]/.test(lines[j])||!lines[j].trim())){
    // No body opened: a one-statement declaration, possibly continued on indented lines. A blank
    // line ends it only when what follows is not an indented continuation.
    const next=lines.slice(j).find(l=>l.trim());
    if(lines[j].trim()||!next||!/^\s|^[)\]}.?:|&]/.test(next))return j-1;
   }
   if(!deeper)open+=parens(lines[j]);
  }
  return lines.length-1;
 };
 for(let i=0;i<lines.length;i++){
  while(containers.length&&i>containers[containers.length-1].end)containers.pop();
  const inside=containers.length&&depths[i]===containers[containers.length-1].depth+1?containers[containers.length-1].name:null;
  if(depths[i]!==(inside?containers[containers.length-1].depth+1:0))continue;
  const h=headerAt(lines[i],lang,inside);if(!h)continue;
  const end=extent(i,depths[i]);
  const body=anonymous(lines.slice(i,end+1).join('\n'),h.name);
  out.push({kind:'symbol',path,name:h.name,line:i+1,end:end+1,hash:fnv(body),body,signature:normalize(lines[i].replace(/\{\s*$/,'')).slice(0,200),exported:h.exported});
  // Go blocks use parentheses, not braces: their extent is up to the closing parenthesis.
  const blockEnd=lang==='go'&&/block$/.test(h.name)?lines.findIndex((l,j)=>j>i&&/^\)/.test(l)):-1;
  if(blockEnd>0){const header=out.pop()!;void header;for(let j=i+1;j<blockEnd;j++){const e=headerAt(lines[j],lang,h.name);if(!e)continue;
   let k=j;while(k+1<blockEnd&&(/^\s{2,}\S/.test(lines[k+1])&&!/^\s+\w+\s*(=|\w+\s*=|$)/.test(lines[k+1])||/^\s+[)\]}]/.test(lines[k+1])))k++;
   const b=anonymous(lines.slice(j,k+1).join('\n'),e.name);out.push({kind:'symbol',path,name:e.name,line:j+1,end:k+1,hash:fnv(b),body:b,signature:normalize(lines[j]).slice(0,200),exported:e.exported});}
   i=blockEnd;continue;}
  if(h.container)containers.push({name:h.name.replace(/^mod /,''),depth:depths[i],end});
  else i=Math.max(i,end);
 }
 return out;
}

/** Python: indentation-scoped def/class, methods as Class.method, decorators included. */
function pythonSymbols(path:string,code:string):Fact[]{
 const lines=code.split('\n'),out:Fact[]=[];
 const indent=(s:string)=>/^\s*/.exec(s)![0].length;
 let cls:{name:string;indent:number;end:number}|null=null;
 for(let i=0;i<lines.length;i++){
  const line=lines[i];if(!line.trim())continue;
  if(cls&&i>cls.end)cls=null;
  const m=/^(\s*)(?:async\s+)?(def|class)\s+(\w+)/.exec(line);
  const constant=!m&&/^([A-Z_][A-Z0-9_]*)\s*[:=]/.exec(line);
  if(constant){let end=i;while(end+1<lines.length&&(/^\s+\S|^[)\]}]/.test(lines[end+1])))end++;
   const b=anonymous(lines.slice(i,end+1).join('\n'),constant[1]);out.push({kind:'symbol',path,name:constant[1],line:i+1,end:end+1,hash:fnv(b),body:b,signature:normalize(line).slice(0,200),exported:true});i=end;continue;}
  if(!m)continue;
  const own=m[1].length;
  if(own>0&&!(cls&&own>cls.indent))continue;
  let start=i;while(start>0&&/^\s*@/.test(lines[start-1]))start--;
  let end=i;for(let j=i+1;j<lines.length;j++){if(!lines[j].trim())continue;if(indent(lines[j])<=own)break;end=j;}
  const name=own>0&&cls?`${cls.name}.${m[3]}`:m[3];
  const b=anonymous(lines.slice(start,end+1).join('\n'),name);out.push({kind:'symbol',path,name,line:start+1,end:end+1,hash:fnv(b),body:b,signature:normalize(lines.slice(start,i+1).join(' ')).slice(0,200),exported:!m[3].startsWith('_')});
  if(m[2]==='class'&&own===0)cls={name:m[3],indent:own,end};
  else if(own===0)i=end;
 }
 return out;
}

/** The last segment of a declaration's name, as written in source. */
export const shortName=(name:string)=>name.replace(/#\d+$/,'').split(/\.|::| as /).filter(Boolean).pop()!.replace(/^mod /,'');
/** Normalised body with the declaration's own name blanked, so renaming alone keeps the hash. */
function anonymous(text:string,name:string){const n=shortName(name);return normalize(n.length>1?text.replace(new RegExp(`(?<![\\w$])${n.replace(/[$]/g,'\\$')}(?![\\w$])`,'g'),'§'):text);}
const lineAt=(text:string,index:number)=>text.slice(0,index).split('\n').length;
function each(code:string,re:RegExp,fn:(m:RegExpExecArray,line:number)=>void){re.lastIndex=0;let m;while((m=re.exec(code)))fn(m,lineAt(code,m.index));}

function imports(path:string,code:string,lang:Lang):Fact[]{
 const out:Fact[]=[],add=(name:string,line:number)=>out.push({kind:'import',path,name,line,end:line});
 if(lang==='ts'){
  each(code,/\bimport\s+(?:type\s+)?(?:[\w*{}\s,$]+?\s+from\s+)?['"]([^'"\n]+)['"]/g,(m,l)=>add(m[1],l));
  each(code,/\bexport\s+(?:type\s+)?[\w*{}\s,$]+?\s+from\s+['"]([^'"\n]+)['"]/g,(m,l)=>add(m[1],l));
  each(code,/\b(?:require|import)\(\s*['"]([^'"\n]+)['"]\s*\)/g,(m,l)=>add(m[1],l));
 }else if(lang==='go'){
  each(code,/^import\s+(?:\w+\s+)?"([^"]+)"/gm,(m,l)=>add(m[1],l));
  each(code,/^import\s*\(([^)]*)\)/gm,(m,l)=>{m[1].split('\n').forEach((row,k)=>{const q=/"([^"]+)"/.exec(row);if(q)add(q[1],l+k);});});
 }else if(lang==='rust'){
  each(code,/^\s*(?:pub(?:\([^)]*\))?\s+)?use\s+((?:::)?[\w]+(?:::[\w]+)?)/gm,(m,l)=>add(m[1],l));
  each(code,/^\s*(?:pub(?:\([^)]*\))?\s+)?mod\s+(\w+)\s*;/gm,(m,l)=>add(`mod ${m[1]}`,l));
 }else if(lang==='python'){
  each(code,/^\s*import\s+([\w.]+)/gm,(m,l)=>add(m[1],l));
  each(code,/^\s*from\s+([\w.]+)\s+import\b/gm,(m,l)=>add(m[1],l));
 }
 return out;
}

function routes(path:string,code:string,lang:Lang,symbols:Fact[]):Fact[]{
 const out:Fact[]=[],add=(name:string,line:number)=>out.push({kind:'route',path,name,line,end:line});
 if(lang==='ts'){
  each(code,/\b(?:app|router|server|api|fastify|route|routes|hono)\.(get|post|put|patch|delete|all)\(\s*['"`](\/[^'"`\n]*)['"`]/g,(m,l)=>add(`${m[1].toUpperCase()} ${m[2]}`,l));
  // Next.js / file-system routes: app/**/route.ts exporting HTTP method handlers.
  const fs=/(?:^|\/)app\/(.*)\/route\.[jt]s$/.exec(path);
  if(fs)for(const s of symbols)if(/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)$/.test(s.name))add(`${s.name} /${fs[1]}`,s.line);
 }else if(lang==='python'){
  each(code,/@\w+\.(get|post|put|patch|delete|route|api_route|websocket)\(\s*['"](\/[^'"\n]*)['"]/g,(m,l)=>add(`${m[1]==='route'||m[1]==='api_route'?'ANY':m[1].toUpperCase()} ${m[2]}`,l));
  each(code,/\bpath\(\s*['"]([^'"\n]*)['"]/g,(m,l)=>add(`ANY /${m[1]}`,l));
 }else if(lang==='go'){
  each(code,/\.(HandleFunc|Handle|GET|POST|PUT|PATCH|DELETE|Get|Post|Put|Patch|Delete)\(\s*"(\/[^"\n]*)"/g,(m,l)=>add(`${/^Handle/.test(m[1])?'ANY':m[1].toUpperCase()} ${m[2]}`,l));
 }else if(lang==='rust'){
  each(code,/\.route\(\s*"(\/[^"\n]*)"/g,(m,l)=>add(`ANY ${m[1]}`,l));
  each(code,/#\[(get|post|put|patch|delete)\(\s*"(\/[^"\n]*)"/g,(m,l)=>add(`${m[1].toUpperCase()} ${m[2]}`,l));
 }
 return out;
}

const ENV=/process\.env\.([A-Z][A-Z0-9_]+)|process\.env\[['"]([A-Z][A-Z0-9_]+)['"]\]|import\.meta\.env\.([A-Z][A-Z0-9_]+)|os\.(?:getenv|environ\.get)\(\s*['"]([A-Z][A-Z0-9_]+)|os\.environ\[['"]([A-Z][A-Z0-9_]+)|os\.(?:Getenv|LookupEnv)\("([A-Z][A-Z0-9_]+)"|env::var(?:_os)?\("([A-Z][A-Z0-9_]+)"|\bsetting\(\s*['"]([A-Z][A-Z0-9_]+)['"]\)|\benv\.([A-Z][A-Z0-9_]{2,})\b/g;
const IGNORED_HOSTS=/^(localhost|127\.0\.0\.1|0\.0\.0\.0|example\.(com|org|net)|www\.w3\.org|schemas\.|json-schema\.org|xmlns\.)/;
function environment(path:string,code:string):Fact[]{
 const out:Fact[]=[];
 each(code,ENV,(m,l)=>{const name=m.slice(1).find(Boolean)!;out.push({kind:'env',path,name,line:l,end:l});});
 each(code,/https?:\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)+)/gi,(m,l)=>{const host=m[1].toLowerCase();if(!IGNORED_HOSTS.test(host)&&!/\$\{|%s|\{\}/.test(host))out.push({kind:'host',path,name:host,line:l,end:l});});
 return out;
}

function dependencies(path:string,text:string):Fact[]{
 const out:Fact[]=[],add=(name:string,line:number)=>out.push({kind:'dependency',path,name,line,end:line});
 const lines=text.split('\n'),base=path.split('/').pop()!.toLowerCase();
 if(base==='package.json'){
  let section='';lines.forEach((l,i)=>{const s=/^\s*"(dependencies|devDependencies|peerDependencies|optionalDependencies)"\s*:/.exec(l);if(s){section=s[1];return;}if(section&&/^\s*}/.test(l)){section='';return;}const d=section&&/^\s*"([^"]+)"\s*:/.exec(l);if(d)add(`npm:${d[1]}`,i+1);});
 }else if(base==='go.mod'){
  let block=false;lines.forEach((l,i)=>{if(/^require\s*\(/.test(l)){block=true;return;}if(block&&/^\)/.test(l)){block=false;return;}const d=(block?/^\s*([\w./-]+)\s+v/:/^require\s+([\w./-]+)\s+v/).exec(l);if(d)add(`go:${d[1]}`,i+1);});
 }else if(base==='cargo.toml'){
  let section='';lines.forEach((l,i)=>{const s=/^\s*\[([^\]]+)\]/.exec(l);if(s){section=s[1];return;}if(/dependencies$/.test(section)){const d=/^\s*([\w-]+)\s*=/.exec(l);if(d)add(`crate:${d[1]}`,i+1);}});
 }else if(/^requirements[^/]*\.txt$/.test(base)){
  lines.forEach((l,i)=>{const d=/^\s*([A-Za-z0-9_.-]+)/.exec(l);if(d&&!l.trim().startsWith('#'))add(`pypi:${d[1].toLowerCase()}`,i+1);});
 }else if(base==='pyproject.toml'){
  let list=false;lines.forEach((l,i)=>{if(/^\s*dependencies\s*=\s*\[/.test(l)){list=true;}const d=list&&/^\s*["']([A-Za-z0-9_.-]+)/.exec(l);if(d)add(`pypi:${d[1].toLowerCase()}`,i+1);if(list&&/\]/.test(l))list=false;});
 }
 return out;
}

export type FileFacts={path:string;role:FileRole;lang:Lang;facts:Fact[]};
export function extractFacts(path:string,text:string):FileFacts{
 const lang=langOf(path),role=roleOf(path);
 if(text.length>1_000_000)return {path,role,lang,facts:[]};
 const code=stripComments(text,lang);
 const symbols=lang==='python'?pythonSymbols(path,code):lang==='other'?[]:braceSymbols(path,code,lang);
 // Duplicate names (overloads, repeated blocks) get a stable ordinal so they can be diffed.
 const seen=new Map<string,number>();for(const s of symbols){const n=(seen.get(s.name)??0)+1;seen.set(s.name,n);if(n>1)s.name=`${s.name}#${n}`;}
 const facts=lang==='other'?dependencies(path,text):[...symbols,...imports(path,code,lang),...routes(path,code,lang,symbols),...environment(path,code)];
 return {path,role,lang,facts};
}
