import type {Architecture} from '../architecture/model.ts';
import {compileIr} from '../ir/compile.ts';
import type {IrDocument} from '../ir/model.ts';
import {parseIr} from '../ir/text.ts';
import {importCompose} from './compose.ts';
import {importMermaid} from './mermaid.ts';
import {importDify,importN8n} from './workflows.ts';

export {detectFormat,FORMATS,type Format} from './detect.ts';
import {detectFormat,type Format} from './detect.ts';

export type ImportResult={format:Format;architecture:Architecture;ir:IrDocument;warnings:string[]};
export function importSource(text:string,filename=''):ImportResult{
 const format=detectFormat(text,filename);
 if(!format)throw new Error('Paste a Mermaid flowchart, docker-compose file, n8n or Dify workflow export, or Archie IR.');
 const {ir,warnings}=format==='mermaid'?importMermaid(text):format==='compose'?importCompose(text):format==='n8n'?importN8n(text):format==='dify'?importDify(text):{ir:parseIr(text),warnings:[] as string[]};
 const compiled=compileIr(ir);
 return {format,architecture:compiled.architecture,ir,warnings:[...warnings,...compiled.warnings]};
}
