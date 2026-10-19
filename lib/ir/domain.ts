import type {IconId} from '../architecture/icon-catalog.ts';
import type {Kind} from '../architecture/model.ts';
import {finishExplain,type DomainIconReport} from './explain.ts';
import type {IrConcept} from './model.ts';
import {resolveIcon} from './resolve-icon.ts';

/** compileIr's resolver 'domain' (docs/strategy/p2-explain-foundation-plan.md, WS-A step 5). It lives apart from
 *  compile.ts so that the resolver and its guidance table (about 21 KiB gzip) are loaded only where this path runs:
 *  compile.ts reaches it through loadDomainResolver(), and the default 'legacy' path never loads it. */
export const domainResolver={
 /** A concept with no icon=: profile 2 over the concept's own words, with the document's title and summary as the
  *  context that may suggest a domain. An explicit kind= is kept. */
 resolve(c:IrConcept,id:string,context:string):{kind:Kind;icon:IconId;report:DomainIconReport}{
  const r=resolveIcon({label:c.label,description:c.description,domain:c.domain,role:c.role,kind:c.kind,evidence:c.evidence,context},{profile:2});
  return {kind:c.kind??r.kind,icon:r.icon,report:{id,label:c.label,icon:r.icon,status:r.status,candidates:r.candidates,domain:r.domain}};
 },
 /** node.rep from the reports, and Architecture.subject (lib/ir/explain.ts). */
 finish:finishExplain,
};
export type DomainResolver=typeof domainResolver;
