'use client';
import type {Project} from '@/lib/studio/project';
/** Each story step's say= and reading time, in the Story outline tab (P3 plan 3.7, D17), for explain viewers, behind
 *  the plan gate. WS-D builds it; until then it renders nothing. DiagramStudio mounts it lazily behind the SSR guard. */
export type NarrationPanelProps={value:Project;onChange:(p:Project)=>void;gate:()=>boolean};
export const NarrationPanel:(props:NarrationPanelProps)=>null=()=>null;
