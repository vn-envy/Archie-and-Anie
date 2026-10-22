'use client';
import type {Project} from '@/lib/studio/project';
/** The template gallery (P3 plan 3.14, D19). WS-F builds it; until then it renders nothing. The studio tab mounts it
 *  lazily behind the SSR guard, for explain viewers. */
export type TemplateGalleryProps={onOpen:(p:Project)=>void};
export const TemplateGallery:(props:TemplateGalleryProps)=>null=()=>null;
