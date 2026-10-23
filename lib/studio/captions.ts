import type {Project} from './project';
import {STORY_TIMING,scheduleInput,storySchedule} from './story-schedule';
import {timeline} from './video-layout';
/** The one SRT and VTT module (P3 plan 3.7, D12, D25; S20): cues from storySchedule and the video's own timeline,
 *  written and read back. A port of the semantics of the explainer kit's subtitles (marketing/explainers/tools/subs.mjs:
 *  `stamp`, `cuesOf`, `writeSubs`, `parseSubs`); the app never imports the kit. P4 reuses it. */
export type Cue={index:number;start:number;end:number;text:string};   // seconds of video time; index is the story step's
/** Burned-in captions type their first character within 1/(capRate × speed) s of the cue's start, and capRate is at least
 *  55 characters a second (story-player.ts compose()). At 30 fps that is inside one frame only from 0.6× up, so a
 *  captioned export refuses a slower speed (3.7). */
export const CAPTION_MIN_SPEED=.6;
/** A cue starts when the step's typing begins and ends when its words have faded (D12); the last ends with the story.
 *  `speed` is the project's (default), `title` the title card's length (video-layout timeline()'s default). Text is
 *  the step's own source string (say, else description, else label), whitespace collapsed, never the typed DOM text. */
export function captionCues(p:Pick<Project,'architecture'|'presentation'|'flowId'|'speed'>,o:{speed?:number;title?:number}={}):Cue[]{
 const speed=o.speed??(p.speed||1),{steps,total}=storySchedule(scheduleInput(p));
 const story=timeline(total/speed,{title:o.title}).segments.find(s=>s.kind==='story');
 if(!story)return [];
 const at=(t:number)=>story.start+t/speed;
 return steps.map((s,i)=>({index:s.index,start:at(s.start+STORY_TIMING.typing),end:i===steps.length-1?at(total):at(s.read+STORY_TIMING.fadeOut),text:s.text}));
}
/** Whether a project carries a P3 field (a view, carries=, say=, a stepDwell or a dwell above 7 s: projectNeedsV2 less
 *  P2's fields): its video export is narrated, as one that asks for captions is, and a 9:16 one keeps its words inside
 *  the text-safe box (D11). A version-1 project never is. */
export function narratedProject(p:Pick<Project,'architecture'|'presentation'>):boolean{
 const a=p.architecture;
 return a.view!==undefined||a.edges.some(e=>e.carries!==undefined||e.say!==undefined)||a.flows.some(f=>f.say!==undefined)||p.presentation.stepDwell!==undefined||Object.values(p.presentation.dwell).some(s=>s>7);
}
/** Why `p` cannot be exported with captions, or null: burned-in captions exist only with component pop-ups on (D12),
 *  and their first character lands within a frame only from CAPTION_MIN_SPEED up. */
export function captionProblem(p:Pick<Project,'presentation'|'speed'>):string|null{
 if(!p.presentation.popups)return 'Captions need component pop-ups on.';
 if((p.speed||1)<CAPTION_MIN_SPEED)return 'Captions need a story speed of 1× or faster.';
 return null;
}
const pad=(n:number,w=2)=>String(n).padStart(w,'0');
/** 83.4567 → 00:01:23,457 (SRT) or 00:01:23.457 (VTT): milliseconds, rounded. */
export function stamp(t:number,sep:','|'.'):string{const ms=Math.max(0,Math.round(t*1000)),h=Math.floor(ms/3600000),m=Math.floor(ms/60000)%60,s=Math.floor(ms/1000)%60;return `${pad(h)}:${pad(m)}:${pad(s)}${sep}${pad(ms%1000,3)}`;}
/** SubRip: numbered cues, `start --> end`, the text as written. */
export function toSrt(cues:Cue[]):string{return cues.map(c=>`${c.index+1}\n${stamp(c.start,',')} --> ${stamp(c.end,',')}\n${c.text}\n`).join('\n');}
/** WebVTT: 'WEBVTT', a blank line, then the cues; &, < and --> escaped in the text (a cue's text may hold none of them raw). */
export function toVtt(cues:Cue[]):string{
 const escape=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/-->/g,'--&gt;');
 return 'WEBVTT\n\n'+cues.map(c=>`${c.index+1}\n${stamp(c.start,'.')} --> ${stamp(c.end,'.')}\n${escape(c.text)}\n`).join('\n');
}
/** Reads an SRT or a VTT back. A cue's number (or VTT identifier, when it is a number) gives its index, else its place;
 *  a VTT's character references are decoded. */
export function parseSubs(text:string):Cue[]{
 const src=text.replace(/\r\n?/g,'\n'),vtt=/^﻿?WEBVTT/.test(src),out:Cue[]=[];
 const time='(?:(\\d{2,}):)?(\\d{2}):(\\d{2})[,.](\\d{3})',re=new RegExp(`(?:^|\\n)(?:([^\\n]*)\\n)?${time}[ \\t]+-->[ \\t]+${time}[^\\n]*\\n([\\s\\S]*?)(?=\\n[ \\t]*\\n|\\s*$)`,'g');
 const sec=(h:string|undefined,m:string,s:string,ms:string)=>+(h||0)*3600+ +m*60+ +s+ +ms/1000;
 const decode=(s:string)=>s.replace(/&(amp|lt|gt|nbsp|lrm|rlm);/g,(_,e:string)=>({amp:'&',lt:'<',gt:'>',nbsp:' ',lrm:'‎',rlm:'‏'} as Record<string,string>)[e]);
 for(const m of src.matchAll(re)){const id=m[1]?.trim()??'',body=m[10].trim();
  out.push({index:/^\d+$/.test(id)?+id-1:out.length,start:sec(m[2],m[3],m[4],m[5]),end:sec(m[6],m[7],m[8],m[9]),text:vtt?decode(body):body});}
 return out;
}
