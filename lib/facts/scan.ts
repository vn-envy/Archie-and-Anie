/** Comment removal that keeps every line where it was, so facts can cite exact source lines.
 *  Strings are kept (a changed URL or SQL string is a real change); comments and, for Python,
 *  standalone docstrings are blanked. This is a scanner, not a parser: it never runs code and it
 *  prefers to keep text over guessing that something is a comment. */
export type Lang='ts'|'go'|'rust'|'python'|'other';

export function langOf(path:string):Lang{
 if(/\.(m|c)?[jt]sx?$|\.vue$|\.svelte$/.test(path))return 'ts';
 if(/\.go$/.test(path))return 'go';
 if(/\.rs$/.test(path))return 'rust';
 if(/\.py$/.test(path))return 'python';
 return 'other';
}

export function stripComments(text:string,lang:Lang):string{
 if(lang==='other')return text;
 const out:string[]=[];let i=0;const n=text.length;
 const blank=(s:string)=>s.replace(/[^\n]/g,' ');
 while(i<n){
  const c=text[i],d=text[i+1];
  if(lang==='python'){
   if(c==='#'){let j=i;while(j<n&&text[j]!=='\n')j++;out.push(blank(text.slice(i,j)));i=j;continue;}
   if((c==='"'||c==="'")&&text.startsWith(c.repeat(3),i)){
    const q=c.repeat(3);let j=text.indexOf(q,i+3);j=j<0?n:j+3;
    // A triple-quoted string alone on its lines is a docstring: documentation, not behaviour.
    const lineStart=text.lastIndexOf('\n',i-1)+1,before=text.slice(lineStart,i);
    let lineEnd=text.indexOf('\n',j);if(lineEnd<0)lineEnd=n;const after=text.slice(j,lineEnd);
    const doc=/^\s*$/.test(before)&&/^\s*$/.test(after);
    out.push(doc?blank(text.slice(i,j)):text.slice(i,j));i=j;continue;
   }
  }else{
   if(c==='/'&&d==='/'){let j=i;while(j<n&&text[j]!=='\n')j++;out.push(blank(text.slice(i,j)));i=j;continue;}
   if(c==='/'&&d==='*'){let j=text.indexOf('*/',i+2);j=j<0?n:j+2;out.push(blank(text.slice(i,j)));i=j;continue;}
   if(lang==='rust'&&c==='r'&&/^r#*"/.test(text.slice(i,i+8))&&!/\w/.test(text[i-1]??'')){
    const hashes=/^r(#*)"/.exec(text.slice(i,i+8))![1],end=`"${hashes}`;let j=text.indexOf(end,i+2+hashes.length);j=j<0?n:j+end.length;out.push(text.slice(i,j));i=j;continue;
   }
   if(lang==='rust'&&c==="'"){
    // Rust lifetimes ('a) and char literals ('x', '\n') are both short; never scan far.
    const m=/^'(\\.|[^'\\\n])'/.exec(text.slice(i,i+4))??/^'\\u\{[0-9a-fA-F]+\}'/.exec(text.slice(i,i+12));
    if(m){out.push(m[0]);i+=m[0].length;continue;}
    out.push(c);i++;continue;
   }
  }
  if(c==='"'||c==="'"||c==='`'){
   let j=i+1;
   while(j<n){const e=text[j];if(e==='\\'){j+=2;continue;}if(e===c)break;if(e==='\n'&&c!=='`')break;j++;}
   j=Math.min(n,j+1);out.push(text.slice(i,j));i=j;continue;
  }
  out.push(c);i++;
 }
 return out.join('');
}

/** Brace depth at the start of each line, ignoring braces inside strings (comments are gone). */
export function depthByLine(code:string){
 const depths:number[]=[];let depth=0,quote='';
 const lines=code.split('\n');
 for(const line of lines){
  depths.push(depth);
  for(let k=0;k<line.length;k++){
   const c=line[k];
   if(quote){if(c==='\\'){k++;continue;}if(c===quote)quote='';continue;}
   if(c==='"'||c==="'"||c==='`'){
    // A lone apostrophe in Rust is a lifetime, not a string.
    if(c==="'"&&/[\w&<]/.test(line[k-1]??'')&&!/'/.test(line.slice(k+1,k+3)))continue;
    quote=c;continue;
   }
   if(c==='{')depth++;else if(c==='}')depth=Math.max(0,depth-1);
  }
  if(quote!=='`')quote='';
 }
 return depths;
}
export const normalize=(s:string)=>s.replace(/\s+/g,' ').trim();
/** Small, fast, stable string hash (FNV-1a, 32-bit) for comparing symbol bodies. */
export function fnv(s:string){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193);}return (h>>>0).toString(16).padStart(8,'0');}
