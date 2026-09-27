/** Tier 0: sources that already are graphs become diagrams with no model call, no credit and the
 *  same result every time. Detection is by content, with the file name as a tie-breaker. */
export const FORMATS={archie:'Archie IR',mermaid:'Mermaid flowchart',compose:'docker-compose',n8n:'n8n workflow',dify:'Dify workflow'} as const;
export type Format=keyof typeof FORMATS;

export function detectFormat(text:string,filename=''):Format|null{
 const t=text.trimStart(),name=filename.toLowerCase();
 if(/^(---[\s\S]*?---\s*)?(%%.*\n\s*)*(flowchart|graph)\s+(TB|TD|BT|RL|LR)?\b/i.test(t)||name.endsWith('.mmd'))return 'mermaid';
 if(/^(version\s+1\s*\n\s*)?(title\s.*\n\s*)?(concept|rel)\s/m.test(t)&&/^concept\s/m.test(t))return 'archie';
 if(t.startsWith('{')&&/"nodes"\s*:/.test(t)&&/"connections"\s*:/.test(t))return 'n8n';
 if(/^\s*workflow:\s*$/m.test(t)&&/^\s*graph:\s*$/m.test(t)&&(/^\s*app:\s*$/m.test(t)||/^kind:\s*app/m.test(t)))return 'dify';
 if(/^services:\s*$/m.test(t)||/(^|\/)(docker-)?compose\.ya?ml$/.test(name))return 'compose';
 return null;
}
