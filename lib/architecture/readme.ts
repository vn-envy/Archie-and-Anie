/** Prefer a focused architecture section; preserve the complete README when
 * architecture is explained without a dedicated heading. No model call here. */
export function architectureFromReadme(markdown:string){
 const lines=markdown.split(/\r?\n/);const sections:string[]=[];let fenced=false;
 for(let i=0;i<lines.length;i++){
  if(/^\s*(```|~~~)/.test(lines[i])){fenced=!fenced;continue;}if(fenced)continue;
  const heading=/^(#{1,6})\s+(.+)$/.exec(lines[i]);
  if(!heading||!/architecture|system design|how it works|components|design overview/i.test(heading[2]))continue;
  let end=i+1,inside=false;for(;end<lines.length;end++){if(/^\s*(```|~~~)/.test(lines[end]))inside=!inside;if(!inside){const next=/^(#{1,6})\s+/.exec(lines[end]);if(next&&next[1].length<=heading[1].length)break;}}
  const section=lines.slice(i,end).join('\n');if(section.length>=160)sections.push(section);i=end-1;
 }
 const extracted=sections.join('\n\n');return {document:extracted.length>=300?extracted:markdown,focused:extracted.length>=300};
}
