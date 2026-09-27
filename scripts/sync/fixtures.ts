import {readFileSync,mkdirSync,writeFileSync,copyFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {project} from '../../lib/studio/project';
import {layout} from '../../lib/architecture/render';
import type {Architecture} from '../../lib/architecture/model';
import type {SyncState,ChangeBundle} from '../../lib/sync/model';
export function fixtureState(f:any):SyncState{
 const n=(id:string,label:string,kind:Architecture['nodes'][number]['kind'],description:string)=>({id,label,kind,description,evidence:'Manually seeded from the pinned base code for this scoped pilot.'});
 const e=(id:string,source:string,target:string,label:string)=>({id,source,target,label,kind:'request' as const,evidence:'Base-version relationship reviewed for this fixture.',inferred:false});
 let nodes,edges,bindings,scope;
 if(f.repository==='prometheus/prometheus'){
  nodes=[n('discovery','Service discovery','service','Runs configured discovery providers and sends target group updates.'),n('scraper','Scrape manager','service','Consumes discovered targets and scrapes their metrics.')];edges=[e('target_updates','discovery','scraper','Target group updates')];bindings=[{nodeId:'discovery',paths:['discovery/manager.go']},{nodeId:'scraper',paths:['scrape/manager.go']}];scope='High-level running Prometheus service discovery and scraping. Internal library helpers and public helper APIs are outside this view.';
 }else if(f.id==='tauri-process-ipc-removal'){
  nodes=[n('javascript_api','JavaScript API','client','Exports the built-in API modules to the web frontend.'),n('ipc_dispatch','Core IPC dispatch','service','Dispatches incoming commands to built-in endpoint modules.'),n('process_commands','Core process commands','service','Handles process exit and relaunch commands inside Tauri core.')];edges=[e('invoke','javascript_api','ipc_dispatch','Invoke core command'),e('process_dispatch','ipc_dispatch','process_commands','Dispatch process command')];bindings=[{nodeId:'javascript_api',paths:['tooling/api/src/index.ts']},{nodeId:'ipc_dispatch',paths:['core/tauri/src/endpoints.rs']},{nodeId:'process_commands',paths:['core/tauri/src/endpoints/process.rs','tooling/api/src/process.ts']}];scope='Tauri built-in JavaScript API to core IPC and process-command path. Components represent API and runtime responsibilities, not individual Rust functions. External plugin repositories are outside this view.';
 }else if(f.repository==='tauri-apps/tauri'){
  nodes=[n('webview','Webview','client','Sends invoke messages over the IPC protocol.'),n('manager','App manager','service','Dispatches application invoke requests.'),n('plugin_store','Plugin store','service','Finds registered plugins and routes invoke messages.'),n('plugin','Plugin','service','Handles plugin-specific commands.')];edges=[e('invoke','webview','manager','Invoke'),e('dispatch','manager','plugin_store','Find plugin'),e('handler','plugin_store','plugin','Handle command')];bindings=[{nodeId:'webview',paths:['crates/tauri/src/ipc/protocol.rs','crates/tauri/src/webview/mod.rs']},{nodeId:'manager',paths:['crates/tauri/src/manager/mod.rs']},{nodeId:'plugin_store',paths:['crates/tauri/src/plugin.rs']},{nodeId:'plugin',paths:['crates/tauri/src/plugin.rs']}];scope='High-level runtime invoke flow between Webview, application manager, plugin store and plugins. Internal method names are not diagram components.';
 }else{
  nodes=[n('credential_registry','Credential registry','security','Registers packaged credential definitions for integrations.'),n('http_request','HTTP Request node','service','Uses compatible integration credentials when sending requests.')];edges=[e('credential_lookup','http_request','credential_registry','Load credential definition')];bindings=[{nodeId:'credential_registry',paths:['packages/nodes-base/package.json']},{nodeId:'http_request',paths:['packages/nodes-base/nodes/HttpRequest/HttpRequest.node.ts']}];scope='n8n nodes-base integration credential registration and authentication capabilities. Show each newly registered credential capability, but do not mistake one for a new always-running service. Do not invent an execution node that is not added by source code.';
 }
 const architecture:Architecture={title:f.repository+' · tracked flow',summary:scope,nodes,edges,flows:[{id:'main_flow',label:'Current flow',description:scope,edgeIds:edges.map(e=>e.id)}],boundaries:[],notes:['Pilot uses a manually seeded, source-bound base diagram. It does not claim automatic full-repository discovery.']};
 const p=project(architecture,'dark');p.positions=Object.fromEntries(layout(architecture).points);p.presentation.loop=false;
 return {version:1,repository:f.repository,branch:f.repository==='tauri-apps/tauri'?'dev':'main',checkpoint:f.base_sha,revision:0,project:p,bindings,scope,lockedNodeIds:[],lockedEdgeIds:[]};
}
export function prepareFixture(f:any,source:string):{state:SyncState;bundle:ChangeBundle}{
 const content=(side:string,path:string)=>readFileSync(resolve(source,f.id,side,path),'utf8');
 return {state:fixtureState(f),bundle:{repository:f.repository,base:f.base_sha,head:f.head_sha,ancestor:true,complete:true,files:f.files.map((v:any)=>({path:v.path,...(v.previous_path?{previousPath:v.previous_path}:{}),status:v.status,patch:v.patch,before:v.status==='added'?'':content('before',v.previous_path||v.path),after:v.status==='removed'?'':content('after',v.path)}))}};
}
