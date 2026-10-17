import type {Architecture} from '../architecture/model.ts';
import {compileIr} from '../ir/compile.ts';
export {loadDomainResolver} from '../ir/compile.ts';
import type {IrDocument} from '../ir/model.ts';
import {parseIr} from '../ir/text.ts';
import {importActions} from './actions.ts';
import {importCompose} from './compose.ts';
import {importKubernetes} from './kubernetes.ts';
import {importMermaid} from './mermaid.ts';
import {importOpenApi} from './openapi.ts';
import type {Imported} from './source.ts';
import {importTerraform} from './terraform.ts';
import {importDify,importN8n} from './workflows.ts';

export {detectFormat,FORMATS,type Format} from './detect.ts';
import {detectFormat,type Format} from './detect.ts';

const IMPORTERS:Record<Format,(text:string)=>Imported<IrDocument>>={
 archie:text=>({ir:parseIr(text),warnings:[]}),mermaid:importMermaid,compose:importCompose,n8n:importN8n,dify:importDify,
 kubernetes:importKubernetes,terraform:importTerraform,openapi:importOpenApi,actions:importActions,
};
export type ImportResult={format:Format;architecture:Architecture;ir:IrDocument;warnings:string[]};
/** `resolver` is honoured for Archie IR only: the explain resolver ('domain', for explain viewers) picks icons for
 *  pasted IR, after `await loadDomainResolver()`. Every other format keeps the legacy path, whose named-product rules
 *  the importers rely on. */
export function importSource(text:string,filename='',opts:{resolver?:'legacy'|'domain'}={}):ImportResult{
 const format=detectFormat(text,filename);
 if(!format)throw new Error('Paste a Mermaid flowchart, docker-compose, Kubernetes, Terraform, OpenAPI, GitHub Actions, n8n or Dify source, or Archie IR.');
 const {ir,warnings}=IMPORTERS[format](text);
 const compiled=compileIr(ir,format==='archie'&&opts.resolver==='domain'?{resolver:'domain'}:{});
 return {format,architecture:compiled.architecture,ir,warnings:[...warnings,...compiled.warnings]};
}
