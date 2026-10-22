import type {ViewKind} from '../architecture/model';
import type {Presentation,Project} from './project';
/** The tier-0 templates (P3 plan 3.14, D19): IR sources in templates/, built to public/templates/<id>.archie.json and
 *  the gallery index public/templates/index.json. WS-F builds them; these are the shapes they take. */
export type TemplateSubject='science'|'earth'|'civics'|'food'|'health'|'media'|'business'|'industry';
export type TemplateEntry={id:string;title:string;subject:TemplateSubject;kind:ViewKind|'system';ir:string;flowId?:string;
 presentation?:Partial<Pick<Presentation,'lens'|'popups'|'focus'>>;
 facts:{status:'draft'|'reviewed';reviewedBy?:string;at?:string;notes?:string;textSha256?:string}};
export type TemplateCard={id:string;title:string;subject:TemplateSubject;kind:ViewKind|'system';seconds916:number;steps:number};
export const templatePath=(id:string)=>`/templates/${id}.archie.json`;
/** A template as a project, once its id is checked against the gallery index (WS-F). */
export const loadTemplate:(id:string,get?:typeof fetch)=>Promise<Project>=async()=>{throw new Error('Templates are not built yet.');};
