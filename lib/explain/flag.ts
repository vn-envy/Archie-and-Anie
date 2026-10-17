import {isAdmin} from '../admin/auth.ts';
import type {Account} from '../commerce/accounts.ts';
/** The EXPLAIN switch (docs/strategy/p2-explain-foundation-plan.md, D1 and D1a): the lesson input, status chips and
 *  kit shapes. It is a plain config var (config/<env>.json, written by deploy.mjs on the release train), never a
 *  secret or a dashboard edit. It is resolved on the server, per viewer; the client only ever sees the boolean that
 *  /api/me adds for a viewer who may use the features. No render module reads it (scripts/check-render-golden.ts). */
export type ExplainMode='off'|'staff'|'on';
const MODES:readonly ExplainMode[]=['off','staff','on'];
let warned=false;
/** Trimmed and lower-cased, then matched against off, staff and on. Anything else (beta, yes, empty) is off; an
 *  unknown non-empty value is logged once per isolate. */
export function explainMode(setting:(k:string)=>string):ExplainMode{
 const value=String(setting('EXPLAIN')??'').trim().toLowerCase();
 if((MODES as readonly string[]).includes(value))return value as ExplainMode;
 if(value&&!warned){warned=true;console.log(JSON.stringify({event:'explain_unknown_value',value:value.slice(0,40)}));}
 return 'off';
}
/** Whether this viewer may use the explain features. Every mode needs a signed-in account; `staff` means an admin
 *  (lib/admin/auth.ts). With no account, or with the switch off, nothing else is read. */
export function explainFor(account:Pick<Account,'email'|'github_id'>|null|undefined,setting:(k:string)=>string):boolean{
 if(!account)return false;
 const mode=explainMode(setting);
 return mode==='on'||mode==='staff'&&isAdmin(account,setting);
}
