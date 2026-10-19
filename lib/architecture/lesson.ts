import type {Account} from '../commerce/accounts.ts';
import {explainFor,explainMode} from '../explain/flag.ts';
import {HttpError} from '../security/http.ts';
import {estimateTokens,type SpendBudget} from './budget.ts';
import {claudeOutcome,claudePaused,draftLessonViaClaude,type ClaudeConfig} from './claude.ts';
import {LESSON_COPY,LESSON_DRAFT,LESSON_KINDS,LESSON_LIMITS,LESSON_MARKER,LESSON_SYSTEM,lessonDocument,lessonLines,lessonProblem,lessonRequest,scriptDocument,type LessonInput,type LessonKind} from './lesson-prompt.ts';
import {LUNA_MODEL,LUNA_RATE,lunaCost,lunaRequest,lunaText,lunaTokens,type LunaResponse} from './luna.ts';
import {ProviderUnavailable,type Usage} from './model.ts';
import {fellBack,type Keys} from './provider.ts';

/** Lessons, the third input on POST /api/generate (docs/strategy/p2-explain-foundation-plan.md, D13 and section 3.9):
 *  a topic or an outline is drafted into a short script of plain lines, which becomes the numbered evidence the compact
 *  extractor cites; a pasted script is its own evidence. Behind EXPLAIN: the route reads `lesson` only for a viewer
 *  explainFor admits. The text contract (prompt, limits, copy, normalisation) is lesson-prompt.ts. */
export {LESSON_COPY,LESSON_DRAFT,LESSON_KINDS,LESSON_LIMITS,LESSON_MARKER,LESSON_SYSTEM,lessonDocument,lessonLines,lessonProblem,lessonRequest,scriptDocument,type LessonInput,type LessonKind};

/** The `lesson` key of a request body, checked before anything is reserved: a topic of 3 words or more and at most 300
 *  characters; an outline or a script of at least 3 non-blank lines and 80 characters, outlines up to 8,000 characters
 *  and scripts up to 80,000. Anything else is a 400 with neutral copy. */
export function parseLessonBody(v:unknown):LessonInput{
 const o=v&&typeof v==='object'&&!Array.isArray(v)?v as {kind?:unknown;text?:unknown}:null;
 if(!o||typeof o.text!=='string'||!(LESSON_KINDS as readonly unknown[]).includes(o.kind))throw new HttpError(400,LESSON_COPY.short);
 const i:LessonInput={kind:o.kind as LessonKind,text:o.text},problem=lessonProblem(i);
 if(problem)throw new HttpError(400,LESSON_COPY[problem]);
 return i.kind==='topic'?{kind:'topic',text:i.text.trim().replace(/\s+/g,' ')}:i;
}

/** The lesson a request body asks for, or null when it carries none or the viewer may not draw one (D1b, D13). The switch
 *  is decided before the body is read: with EXPLAIN off `account` is never called, so the database is asked nothing
 *  more, and for a viewer the switch does not admit the `lesson` key is ignored unread, so even a malformed one gets
 *  today's answer. Only an admitted viewer's lesson is parsed, and refused with the lesson copy. */
export async function lessonFor(raw:unknown,setting:(k:string)=>string,account:()=>Promise<Pick<Account,'email'|'github_id'>|null|undefined>):Promise<LessonInput|null>{
 if(raw===undefined||explainMode(setting)==='off')return null;
 return explainFor(await account(),setting)?parseLessonBody(raw):null;
}

/** The draft on GPT-6 Luna: the same prompt as instructions, reasoning low, plain JSON, bounded at 45 s. Luna is the
 *  last provider, so its failures end the generation. */
export async function draftLessonViaLuna(i:LessonInput,keys:Keys,signal:AbortSignal,budget?:SpendBudget):Promise<{document:string;usage:Usage}>{
 if(!keys.openai)throw new Error('Lesson drafting is not configured. Please contact the site owner.');
 const started=Date.now(),user=lessonRequest(i);
 const usage:Usage={model:LUNA_MODEL,inputTokens:0,cachedTokens:0,outputTokens:0,costUsd:0,latencyMs:0,attempts:1,softenedEdges:0};
 const maxTokens=budget?budget.allow('lesson draft',LUNA_RATE,estimateTokens(LESSON_SYSTEM,user),LESSON_DRAFT.lunaMaxOutput,LESSON_DRAFT.lunaFloor):LESSON_DRAFT.lunaMaxOutput;
 const response=await lunaRequest(keys.openai,{instructions:LESSON_SYSTEM,input:[{role:'user',content:user}],reasoning:{effort:'low'},max_output_tokens:maxTokens},
  AbortSignal.any([signal,AbortSignal.timeout(LESSON_DRAFT.lunaMs)]),'Lesson drafting');
 const result=await response.json() as LunaResponse,t=lunaTokens(result.usage);
 usage.inputTokens=t.input;usage.cachedTokens=t.cached;usage.outputTokens=t.output;usage.costUsd=lunaCost(result.usage);usage.latencyMs=Date.now()-started;
 budget?.settle('lesson draft',usage.costUsd,usage.outputTokens,maxTokens);
 // A draft cut off at max_output_tokens ends in a broken line, which must never become cited evidence: it is dropped,
 // and what is left is judged like any draft (too thin, and the lesson is UnusableInput).
 const text=lunaText(result),whole=result.status==='incomplete'?text.slice(0,Math.max(0,text.lastIndexOf('\n'))):text;
 return {document:lessonDocument(whole,i,usage),usage};
}

/** The draft chain, as transcribeWithFallback reads a picture (provider.ts): Claude when it is configured and not
 *  paused, then Luna once if Claude cannot answer. A draft too thin to use (UnusableInput) is the lesson's own
 *  failure and is not tried again elsewhere. `primaryUsage` is what Claude billed before Luna drafted it, and `usage`
 *  counts both. */
export async function draftWithFallback(i:LessonInput,keys:Keys,signal:AbortSignal,budget:SpendBudget|undefined,claude:ClaudeConfig|null):Promise<{document:string;usage:Usage;primaryUsage?:Usage}>{
 if(!claude||claudePaused())return draftLessonViaLuna(i,keys,signal,budget);
 try{const draft=await draftLessonViaClaude(i,claude,signal,budget);claudeOutcome();return draft;}
 catch(error){
  signal.throwIfAborted();
  claudeOutcome(error);
  if(!(error instanceof ProviderUnavailable))throw error;
  fellBack(`${claude.model} lesson draft`,'luna-draft',error,error.usage);
  const draft=await draftLessonViaLuna(i,keys,signal,budget).catch(e=>{throw Object.assign(e as object,{primaryUsage:error.usage});});
  return {...draft,primaryUsage:error.usage,usage:{...draft.usage,costUsd:draft.usage.costUsd+(error.usage?.costUsd??0)}};
 }
}
