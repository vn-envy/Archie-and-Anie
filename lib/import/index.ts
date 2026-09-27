import type {Architecture} from '../architecture/model.ts';
import {compileIr} from '../ir/compile.ts';
import type {IrDocument} from '../ir/model.ts';
import {parseIr} from '../ir/text.ts';
import {importCompose} from './compose.ts';
import {importMermaid} from './mermaid.ts';
import {importDify,importN8n} from './workflows.ts';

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

export type ImportResult={format:Format;architecture:Architecture;ir:IrDocument;warnings:string[]};
export function importSource(text:string,filename=''):ImportResult{
 const format=detectFormat(text,filename);
 if(!format)throw new Error('Paste a Mermaid flowchart, docker-compose file, n8n or Dify workflow export, or Archie IR.');
 const {ir,warnings}=format==='mermaid'?importMermaid(text):format==='compose'?importCompose(text):format==='n8n'?importN8n(text):format==='dify'?importDify(text):{ir:parseIr(text),warnings:[] as string[]};
 const compiled=compileIr(ir);
 return {format,architecture:compiled.architecture,ir,warnings:[...warnings,...compiled.warnings]};
}
