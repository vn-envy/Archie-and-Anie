'use client';
import type {Project} from '@/lib/studio/project';
/** "Show as" (P3 plan 3.6, D20): System, Process, Cycle, Journey or Timeline, for explain viewers, behind the plan
 *  gate. WS-C builds it; until then it renders nothing. DiagramStudio mounts it lazily behind the SSR guard. */
export type ViewControlProps={value:Project;onChange:(p:Project)=>void;gate:()=>boolean};
export const ViewControl:(props:ViewControlProps)=>null=()=>null;
