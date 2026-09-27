/** Shared helpers for tier 0 importers: bounded input, and evidence that quotes the exact source
 *  line a component or connection came from, as the generated path does. */
export const MAX_SOURCE=200000;
export type Imported<T>={ir:T;warnings:string[]};

export class SourceLines{
 readonly lines:string[];
 constructor(text:string){
  if(text.length>MAX_SOURCE)throw new Error('Use a source under 200,000 characters.');
  this.lines=text.split(/\r?\n/);
 }
 /** First line matching `test`, searching from `from`; its trimmed text is the evidence. */
 find(test:RegExp|((line:string)=>boolean),from=0){
  for(let i=Math.max(0,from);i<this.lines.length;i++){const l=this.lines[i];if(typeof test==='function'?test(l):test.test(l))return {line:i+1,text:l.trim().slice(0,1200)};}
  return null;
 }
 quote(test:RegExp|((line:string)=>boolean),from=0){return this.find(test,from)?.text??'';}
}
export const escapeRe=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
export const titleCase=(s:string)=>s.replace(/[-_]+/g,' ').replace(/\s+/g,' ').trim().replace(/\b\w/g,c=>c.toUpperCase());
