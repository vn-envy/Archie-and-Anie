import {nodeIcon,type IconId} from '../architecture/icon-catalog.ts';
import type {Architecture} from '../architecture/model.ts';
import type {IconRep,IconStatus} from '../architecture/rep.ts';
import {isSoftwareIcon,SOFTWARE_WORDS} from '../architecture/software.ts';
import {normaliseDomain,type IconCandidate,type IconResolution} from './resolve-icon.ts';

/** The explain pass over a compiled diagram (docs/strategy/p2-explain-foundation-plan.md D3, section 3.7): what the
 *  editor keeps about each icon choice (node.rep) and whether the diagram is about something other than software
 *  (Architecture.subject). Pure functions; nothing here reads the EXPLAIN switch. subjectOf folds domain aliases with
 *  the resolver's own table, so importing this module brings lib/ir/resolve-icon.ts with it: client code should
 *  reach it lazily (lib/ir/domain.ts, loadDomainResolver). */

/** One icon decision as a generation or compileIr reports it. `domain` is there only where the explain profile ran
 *  (compileIr's resolver 'domain', lessons); document and image generations never carry it (plan section 6), so
 *  lib/architecture/generate-compact.ts can use this type unchanged. */
export type IconReport={id:string;label:string;icon:IconId;status:IconStatus;candidates:IconCandidate[];domain?:string|null};
/** compileIr's report under resolver 'domain': `domain` is the resolver's, or null. */
export type DomainIconReport=IconReport&{domain:string|null};

/** What a resolver decision leaves for the editor. Accepts an IconResolution or a report. */
type Decision={status:IconStatus;candidates:readonly {icon:IconId}[];domain?:string|null};
/** At most 4 candidate ids, in resolver order. */
export function repOf(r:Decision|Pick<IconResolution,'status'|'candidates'|'domain'>):IconRep{
 return {status:r.status,candidates:r.candidates.slice(0,4).map(c=>c.icon),domain:r.domain??null};
}

/** 'general' when nothing in the diagram is software: no node draws a software-family icon (service and external
 *  included), no label names software, at least one domain is known, and no known domain is software or ai. A null,
 *  undefined or empty domain is unknown and counts for nothing, so a diagram with no known domain stays undefined. */
export function subjectOf(a:Pick<Architecture,'nodes'>,domains:(string|null|undefined)[]):'general'|undefined{
 if(a.nodes.some(n=>isSoftwareIcon(nodeIcon(n))||SOFTWARE_WORDS.test(n.label)))return undefined;
 const known=domains.filter((d):d is string=>typeof d==='string'&&d.trim()!=='');
 if(!known.length)return undefined;
 const software=(d:string)=>{const n=normaliseDomain(d)??d.trim().toLowerCase();return n==='software'||n==='ai';};
 return known.some(software)?undefined:'general';
}

/** Writes node.rep from the reports (matched by node id; nodes without a report keep none) and sets
 *  Architecture.subject to subjectOf over the reports' domains, removing it when that is undefined. Returns a copy. */
export function finishExplain(a:Architecture,reports:({id:string}&Decision)[]):Architecture{
 const byId=new Map(reports.map(r=>[r.id,r]));
 const out:Architecture={...a,nodes:a.nodes.map(n=>{const r=byId.get(n.id);return r?{...n,rep:repOf(r)}:n;})};
 const subject=subjectOf(out,reports.map(r=>r.domain));
 if(subject)out.subject=subject;else delete out.subject;
 return out;
}
