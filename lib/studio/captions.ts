import type {Project} from './project';
/** The one SRT and VTT module (P3 plan 3.7, D12, D25): cues from storySchedule and the video's own timeline. The
 *  signatures WS-D builds behind; P4 reuses them. Nothing calls them yet. */
export type Cue={index:number;start:number;end:number;text:string};   // seconds of video time
const notBuilt=():never=>{throw new Error('Captions are not built yet.');};
export const captionCues:(p:Project,o?:{speed?:number;title?:number})=>Cue[]=notBuilt;
/** Milliseconds rounded: HH:MM:SS,mmm (SRT) or HH:MM:SS.mmm (VTT). */
export const stamp:(t:number,sep:','|'.')=>string=notBuilt;
export const toSrt:(cues:Cue[])=>string=notBuilt;
/** 'WEBVTT', a blank line, then the cues, with &, < and --> escaped. */
export const toVtt:(cues:Cue[])=>string=notBuilt;
export const parseSubs:(text:string)=>Cue[]=notBuilt;
