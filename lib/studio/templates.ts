import type {ViewKind} from '../architecture/model';
import type {Presentation,Project} from './project';
/** The tier-0 templates (P3 plan 3.14, D19): IR sources in templates/, built by scripts/build-templates.ts to
 *  public/templates/<id>.archie.json and the gallery index public/templates/index.json, both static files.
 *
 *  This module stays light, because the gallery and the lesson tab's chip (split plan S4) read it: it imports types
 *  only, and loadTemplate reaches the project parser and the kit loader through import() in the browser. */
export const TEMPLATE_SUBJECTS=['science','earth','civics','food','health','media','business','industry'] as const;
export type TemplateSubject=(typeof TEMPLATE_SUBJECTS)[number];
/** The kinds a template is drawn in: a view kind, or 'system' for a template without one. */
export const TEMPLATE_KINDS=['process','cycle','journey','timeline','system'] as const satisfies readonly (ViewKind|'system')[];
export type TemplateKind=(typeof TEMPLATE_KINDS)[number];
// Every view kind is a template kind: this line stops compiling if model.ts gains one that TEMPLATE_KINDS lacks.
const everyKind:Exclude<ViewKind,TemplateKind> extends never?true:never=true;void everyKind;
/** One picture drawn for different concepts, allowed because it is true of all of them (the owner, Q-V4: "Postgres
 *  and MySQL as databases"). check-templates fails every share of a picture between different things that no entry
 *  lists. `ids` are concept ids; `why` says what makes the picture true of each. */
export type TemplateShare={ids:string[];why:string};
/** One source template (templates/index.json). `topics` are the phrases that offer it beside a lesson topic (S4);
 *  `facts.textSha256` pins the reviewed text (3.14), and `facts.factsSha256` the reviewed facts file (its claims and
 *  sources), so neither can change after the owner's sign-off without sending the template back. */
export type TemplateEntry={id:string;title:string;subject:TemplateSubject;kind:TemplateKind;ir:string;flowId?:string;
 presentation?:Partial<Pick<Presentation,'lens'|'popups'|'focus'>>;topics?:string[];shares?:TemplateShare[];
 facts:{status:'draft'|'reviewed';reviewedBy?:string;at?:string;notes?:string;textSha256?:string;factsSha256?:string}};
/** One gallery card (public/templates/index.json): what the gallery and the chip show before a template is opened.
 *  `seconds916` is the 9:16 video's length at speed 1; `steps` the story's steps. */
export type TemplateCard={id:string;title:string;subject:TemplateSubject;kind:TemplateKind;seconds916:number;steps:number;topics?:string[]};
export const TEMPLATE_ID=/^[a-z][a-z0-9-]{0,40}$/;
export const TEMPLATE_INDEX='/templates/index.json';
export const templatePath=(id:string)=>`/templates/${id}.archie.json`;
/** Whether `/?template=<id>` opens a template yet. It stays false until WS-F's route lands in app/page.tsx (wave 3,
 *  days 18-20, after the P1 sync), so nothing links to a route that does not exist. */
export const TEMPLATE_ROUTE=false;
/** The template route's address (D19), counted under ref `template`. */
export const templateHref=(id:string)=>`/?template=${encodeURIComponent(id)}&ref=template#studio`;

const MAX_INDEX_BYTES=4096,MAX_CARDS=20;
const isText=(v:unknown,max:number):v is string=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
/** The gallery index, card by card. Anything that is not a well-formed card list throws: the index is our own static
 *  file, so a bad one is a build fault, and the gallery then shows nothing. */
export function parseTemplateCards(text:string):TemplateCard[]{
 if(text.length>MAX_INDEX_BYTES)throw new Error('The template index is too large.');
 const data:unknown=JSON.parse(text);
 if(!Array.isArray(data)||data.length>MAX_CARDS)throw new Error('The template index is not a card list.');
 const seen=new Set<string>();
 return data.map(raw=>{
  const c=raw as Record<string,unknown>;
  const ok=c!==null&&typeof c==='object'&&typeof c.id==='string'&&TEMPLATE_ID.test(c.id)&&!seen.has(c.id)&&isText(c.title,100)
   &&(TEMPLATE_SUBJECTS as readonly unknown[]).includes(c.subject)&&(TEMPLATE_KINDS as readonly unknown[]).includes(c.kind)
   &&typeof c.seconds916==='number'&&Number.isFinite(c.seconds916)&&c.seconds916>0&&Number.isInteger(c.steps)&&(c.steps as number)>0
   &&(c.topics===undefined||Array.isArray(c.topics)&&c.topics.length<=12&&c.topics.every(t=>isText(t,40)));
  if(!ok)throw new Error('The template index holds a malformed card.');
  seen.add(c.id as string);
  const card:TemplateCard={id:c.id as string,title:c.title as string,subject:c.subject as TemplateSubject,kind:c.kind as TemplateKind,seconds916:c.seconds916 as number,steps:c.steps as number};
  return c.topics===undefined?card:{...card,topics:[...c.topics as string[]]};
 });
}
async function fetchCards(get:typeof fetch):Promise<TemplateCard[]>{
 const res=await get(TEMPLATE_INDEX);if(!res.ok)throw new Error('The templates could not be loaded.');
 return parseTemplateCards(await res.text());
}
let cached:Promise<TemplateCard[]>|undefined;
/** The gallery index, fetched. With the default fetch it is fetched once per page and shared (the chip asks on every
 *  topic change); a failed fetch is not kept, so the next call tries again. A caller that passes `get` always fetches. */
export function templateCards(get?:typeof fetch):Promise<TemplateCard[]>{
 if(get)return fetchCards(get);
 cached??=fetchCards(fetch).catch(e=>{cached=undefined;throw e;});
 return cached;
}

/** Lower case, accents dropped, and every run of other characters made one space, padded: phrases then match as whole
 *  words only, never as a prefix ("vaccines" is not "vaccine", and a hyphen is a space). */
const plain=(s:string)=>` ${s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim()} `;
/** The first card, in index order, that has a topic phrase the text names as whole words. Only cards with `topics`
 *  can match; in P3 those are the three physical templates (S4). */
export function templateFor(text:string,cards:readonly TemplateCard[]):TemplateCard|undefined{
 const t=plain(text);
 return cards.find(c=>c.topics?.some(p=>{const w=plain(p);return w.trim()!==''&&t.includes(w);}));
}
/** What the chip links to beside a mechanism topic (S4): the matching card's id, title and address, or null when no
 *  card matches or the template route is not built yet. `title` is the gallery title as written ("The water cycle"),
 *  so the chip shows it as it is and adds no article. */
export function templateLink(text:string,cards:readonly TemplateCard[],routed:boolean=TEMPLATE_ROUTE):{id:string;title:string;href:string}|null{
 const c=routed?templateFor(text,cards):undefined;
 return c?{id:c.id,title:c.title,href:templateHref(c.id)}:null;
}

/** How a fetched template becomes a project: the version-2 parser, then the kit shapes it draws, loaded. */
export type TemplateOpener={parse:(text:string)=>Project;prepare:(p:Project,get:typeof fetch)=>Promise<Project>};
/** Templates open in the browser: parseProject and prepareProject arrive through import(), behind the SSR guard. */
async function browserOpener():Promise<TemplateOpener>{
 if(import.meta.env.SSR)throw new Error('Templates open in the browser.');
 const [{parseProject},{prepareProject}]=await Promise.all([import('./project'),import('./prepare')]);
 return {parse:parseProject,prepare:prepareProject};
}
/** A template as a project, once its id is checked against the gallery index (D19): an id the index does not list is
 *  never fetched. `open` replaces the browser's parser and loader. A Node caller (a script under tsx) must pass it,
 *  since import.meta.env, which the browser opener's SSR guard reads, is a Vite value and is undefined there. */
export async function loadTemplate(id:string,get:typeof fetch=fetch,open?:TemplateOpener):Promise<Project>{
 if(!TEMPLATE_ID.test(id)||!(await templateCards(get)).some(c=>c.id===id))throw new Error('This template is not in the gallery.');
 const res=await get(templatePath(id));if(!res.ok)throw new Error('This template could not be loaded.');
 const text=await res.text(),{parse,prepare}=open??await browserOpener();
 return prepare(parse(text),get);
}
