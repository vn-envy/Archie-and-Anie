import {readFileSync} from 'node:fs';
import {Api} from './api';import {packet,upstream} from './semantic';
if(!process.argv.includes('--live'))throw Error('Paid diagnostic is disabled. Pass --live explicitly to send a TypeSafe request.');
const root='../outputs/sync-semantic-2026-09-27';const api=new Api(root+'/ledger');const c=JSON.parse(readFileSync(root+'/corpus/dify-n8n/dify-analytics-consent.json','utf8'));
try{const r=await upstream(api,packet(c),'diagnostic/analytics-context');console.log(JSON.stringify({ok:true,calls:r.calls.map(c=>({id:c.id,status:c.status,cost:c.costUsd}))}));}catch(e){console.log(JSON.stringify({error:(e as Error).message,calls:(e as any).calls?.map((c:any)=>({id:c.id,status:c.status,detail:c.errorDetail}))}));}
