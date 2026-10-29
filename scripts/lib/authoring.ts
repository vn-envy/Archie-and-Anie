import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {z} from 'zod';
import {nodeSha256} from './shape-hash.ts';
import {canonicalJson} from '../../lib/shapes/id.ts';
import {parseShapeMeta} from '../../lib/shapes/meta.ts';
import {MAX_PARTS,VERBS,parseShapeSpec,type SpecPart} from '../../lib/shapes/spec.ts';
import type {IconArt,ShapeSpec} from '../../lib/shapes/types.ts';
/** The shape-authoring records (docs/strategy/p3-explain-anything-plan.md, D33 and 3.17), read by shape-draft and
 *  check-shapes. Build and test time only; none of it is hashed into a spec or reaches the shape index.
 *  - assets/shapes/briefs/<name>.json: the brief, written before any geometry.
 *  - assets/shapes/reviews/<name>.json: the review record. Cycle 1 runs up to 4 rounds before the first sheet; each
 *    later cycle (opened by a redraw verdict, a directed redraw of a stuck spec, or a blind-naming floor failure) up to
 *    2. A redraw keeps its name and its record (templates use @<name>, D19).
 *  - assets/shapes/approvals.json: the owner's verdicts, append-only (3.10).
 *  recordProblems is the check: a P3 id with no record, a current cycle over its cap, a cycle with nothing of its own to
 *  open it, a pre-screen of a round it does not hold or a ruling on one that does not hold (adjudicationProblems), a
 *  staged outcome without a 64 px name-it hit on its last round (nameItHit), a critiqued last round from READING_FROM
 *  without a sound reading of its views (readingProblems), a last round whose spec or art is not the approved one, or a
 *  stuck spec approved without being marked stuck. */
export const BRIEFS_DIR='assets/shapes/briefs',REVIEWS_DIR='assets/shapes/reviews',DRAFTS_DIR='assets/shapes/drafts';
export const APPROVALS_FILE='assets/shapes/approvals.json',AUTHORING_FILE='assets/shapes/AUTHORING.md';
export const DRAFTS_OUT='outputs/p3-drafts',NAMEIT_OUT='outputs/p3-nameit',ITEMS_FILE='docs/evaluations/blind-naming-2026-11/items.json';
export const TECHNIQUES=['lathe','tube','recess','figure','union','extrude','plate','band'] as const;
export type Technique=(typeof TECHNIQUES)[number];
/** Rounds per review cycle: the first cycle, and each later one. */
export const ROUND_CAP={first:4,later:2} as const;
export const capOf=(cycle:number)=>cycle===1?ROUND_CAP.first:ROUND_CAP.later;
export const specSha256=(s:ShapeSpec)=>nodeSha256(canonicalJson(s));
/** The sha256 of the compiled 6-state art, clean and animated: what an approval freezes beside the spec (D32). */
export const artSha256=(a:IconArt)=>nodeSha256(canonicalJson(a));
export const jsonSha256=(v:unknown)=>nodeSha256(canonicalJson(v));
/** A round's tag in file names: r<N> in cycle 1, c<C>-r<N> after it. */
export const roundTag=(cycle:number,n:number)=>cycle===1?`r${n}`:`c${cycle}-r${n}`;
/** The name-it render of a round (outputs/p3-nameit/<hex>.png): its file name means nothing to the pre-screen. Each
 *  round records it (`nameItRender`), so the author can find it without the formula. */
export const nameItRender=(name:string,tag:string,spec:string)=>join(NAMEIT_OUT,`${nodeSha256(`${name}\u0000${tag}\u0000${spec}`).slice(0,12)}.png`);

const name=z.string().regex(/^[a-z][a-z0-9_]{0,39}$/,'a lower-case shape name');
const partId=z.string().regex(/^[a-z][a-z0-9_]{0,23}$/,'a part id');
const text=(max:number)=>z.string().min(1).max(max).regex(/^[^\u0000-\u001f\u007f]*\S[^\u0000-\u001f\u007f]*$/,'printable text');
const sha=z.string().regex(/^[0-9a-f]{64}$/,'a sha256');
const day=z.string().regex(/^20\d\d-[01]\d-[0-3]\d$/,'a date, YYYY-MM-DD');
const count=z.number().int().min(0);
const batch=z.union([z.number().int().min(1),z.literal('R')]);
const unique=<T>(key:(x:T)=>string)=>(a:T[])=>new Set(a.map(key)).size===a.length;

export const briefSchema=z.object({
 name,
 /** the literal object a 14-year-old would name */
 object:text(80),
 /** the one feature that sets it apart from its 3 nearest library icons */
 distinguish:text(240),
 motion:z.object({verb:z.enum(VERBS),meaning:text(160)}).strict(),
 parts:z.array(z.object({id:partId,job:text(120)}).strict()).min(1).max(MAX_PARTS).refine(unique(p=>p.id),'each part once'),
 accents:z.array(z.object({accent:z.enum(['hot','go','gold']),reason:text(160)}).strict()).refine(unique(a=>a.accent),'each accent once'),
 techniques:z.array(z.enum(TECHNIQUES)).refine(unique(t=>t),'each technique once'),
}).strict();
export type ShapeBrief=z.infer<typeof briefSchema>;

/** What is wrong with a draft and its two records (D33 step 1), [] when nothing is. A file that is not there is
 *  `undefined`. The spec parses; the sidecar passes the sidecar schema (lib/shapes/meta.ts) and names the draft; the
 *  brief is there first, passes its schema, names the draft and has the sidecar's object word for word; the
 *  sidecar's `mark` names a part; and in a shape with a figure the mark is the figure, because G6 (d) then measures
 *  the figure's prop (D6), where any larger part would pass in its place. shape-draft refuses a draft with a problem,
 *  and check-shapes runs it over every draft on disk. */
export function draftProblems(name:string,files:{spec?:unknown;meta?:unknown;brief?:unknown}):string[]{
 const out:string[]=[];
 let parts:SpecPart[]|undefined;
 if(files.spec===undefined)out.push('no draft spec');
 else try{parts=parseShapeSpec(files.spec).parts as SpecPart[];}catch(e){out.push(`the spec does not parse: ${(e as Error).message}`);}
 const side=files.meta===undefined?undefined:parseShapeMeta(files.meta),meta=side?.meta;
 if(!side)out.push('no sidecar');
 else if(!meta)out.push(...side.issues.map(i=>`the sidecar fails its schema: ${i}`));
 else if(meta.name!==name)out.push(`the sidecar is ${meta.name}'s, not ${name}'s`);
 const parsed=files.brief===undefined?undefined:briefSchema.safeParse(files.brief),brief=parsed?.success?parsed.data:undefined;
 if(!parsed)out.push('no brief (the brief comes first)');
 else if(!parsed.success)out.push(...parsed.error.issues.map(i=>`the brief fails its schema: ${i.path.join('.')||'brief'}: ${i.message}`));
 else if(parsed.data.name!==name)out.push(`the brief is ${parsed.data.name}'s, not ${name}'s`);
 if(meta&&brief&&meta.object!==brief.object)out.push(`the sidecar's object (${JSON.stringify(meta.object)}) is not the brief's (${JSON.stringify(brief.object)})`);
 if(parts&&meta?.mark!==undefined){
  const at=parts.find(p=>p.id===meta.mark),figure=parts.find(p=>p.p==='figure');
  if(!at)out.push(`the sidecar's mark ${JSON.stringify(meta.mark)} names no part`);
  else if(figure&&at.p!=='figure')out.push(`the sidecar's mark ${JSON.stringify(meta.mark)} is not the figure (${figure.id??'unnamed'}): a figure's distinguishing part is its prop, which G6 (d) measures only when the mark names the figure`);
 }
 return out;
}

/** row: a "You see | Fix" row of AUTHORING.md, or `new` for a case the table does not hold yet */
const finding=z.object({row:z.string().regex(/^(C\d{2,}|new)$/),where:text(80),note:text(240)}).strict();
const note=text(240);
/** The critic's reading of a round's views (D33 items 2 and 4), written view by view:
 *  - exemplars: each of the record's 2 exemplars, read in its spec JSON and its sheet PNG
 *    (outputs/p3-drafts/_exemplars/<name>.png);
 *  - junctions: each crop of r<N>-crops.png (every G10 contact pair and G12 open line end, at 4x and 8x, light and
 *    dark), numbered, kinded and named as the round's report numbers them: what it shows of seating or the line end;
 *  - tones: each of the 6 states in r<N>-256.png: faces apart, the mark on its host.
 *  readingProblems holds it to the record's exemplars and to the round's own junctions. */
const reading=z.object({
 exemplars:z.array(z.object({name,note}).strict()),
 junctions:z.array(z.object({k:z.number().int().min(1),kind:z.enum(['contact','end']),parts:z.array(z.string().min(1)).min(1).max(2),note}).strict()),
 tones:z.object({light:note,dark:note,'light-active':note,'dark-active':note,'mono-light':note,'mono-dark':note}).strict(),
}).strict();
export type RoundReading=z.infer<typeof reading>;
const round=z.object({cycle:z.number().int().min(1),n:z.number().int().min(1),at:day,specSha256:sha,artSha256:sha,
 /** the brief this round was drawn against (the record's briefSha256 is the latest round's); absent on rounds drawn
     before 23 Oct's fix pass, whose brief was not kept */
 briefSha256:sha.optional(),
 gates:z.record(z.string().regex(/^(G\d{1,2}|Mr?)$/),z.object({pass:z.boolean(),issues:count}).strict()),
 sheet:text(200),crops:text(200),
 /** the round's name-it render, outputs/p3-nameit/<hex>.png (nameItRender) */
 nameItRender:text(200).optional(),
 findings:z.array(finding),
 improved:z.array(text(160)),regressed:z.array(text(160)),
 /** the tokens and minutes the round took, when measured; null when not (a guess is not a measurement). A round run
     beside other shapes' rounds shares its time with them, so its minutes are null too, and batch-plan.md gives the
     wall-clock window */
 tokens:count.nullable(),minutes:z.number().min(0).nullable(),
 /** the critic's reading of the round's views; a critiqued round from READING_FROM holds one (readingProblems) */
 reading:reading.optional(),
 /** each critique of this round that a later one replaced, kept with the day and why (shape-draft --critique with
     `correction`) */
 corrections:z.array(z.object({at:day,why:text(800),
  was:z.object({findings:z.array(finding),improved:z.array(text(160)),regressed:z.array(text(160)),reading:reading.optional()}).strict()}).strict()).optional()}).strict();
export type ReviewRound=z.infer<typeof round>;
/** From this day on, a critiqued round holds its reading (the process review of 29 Oct: batch 4's round 1.2 records
 *  said "read in the skill's order" of crops, 256 px columns and exemplars the critic had not opened). */
export const READING_FROM='2026-10-29';
export const critiqued=(x:Pick<ReviewRound,'findings'|'improved'|'regressed'>)=>x.findings.length+x.improved.length+x.regressed.length>0;
export const needsReading=(x:ReviewRound)=>x.at>=READING_FROM&&critiqued(x);
/** A junction as the round's report numbers it (shape-draft's `junctions`): what a reading's crop note is held to. */
export type JunctionRef={k:number;kind:'contact'|'end';parts:readonly string[]};
/** What is wrong with round `x`'s reading, [] when nothing is: it is there; it notes each of the record's exemplars
 *  once and no other; it notes no crop twice; and, when the round's junctions are known (the draft on disk is the
 *  round's drawing), it notes each crop once, under the round's own number, kind and parts, and no crop the round does
 *  not have. The 6 states' notes are the schema's. */
export function readingProblems(x:ReviewRound,o:{exemplars:readonly string[];junctions?:readonly JunctionRef[]}):string[]{
 const tag=`round ${x.cycle}.${x.n}`,r=x.reading,out:string[]=[];
 if(!r)return [`${tag} is critiqued but holds no reading of its views (D33 items 2 and 4): a note on each exemplar's spec and sheet, on each crop of ${x.crops} and on each of the 6 states at 256 px`];
 const seen=new Set<string>();
 for(const e of r.exemplars){
  if(seen.has(e.name))out.push(`${tag}'s reading notes the exemplar ${e.name} twice`);
  else if(!o.exemplars.includes(e.name))out.push(`${tag}'s reading notes ${e.name}, which is not one of the record's exemplars (${o.exemplars.join(', ')||'none'})`);
  seen.add(e.name);
 }
 for(const e of o.exemplars)if(!seen.has(e))out.push(`${tag}'s reading has no note on the exemplar ${e} (its spec JSON and sheet PNG, D33 item 2)`);
 const ks=new Set<number>(),what=(j:{k:number;kind:string;parts:readonly string[]})=>`#${j.k} ${j.kind} ${j.parts.join(' on ')}`;
 for(const j of r.junctions){if(ks.has(j.k))out.push(`${tag}'s reading notes crop #${j.k} twice`);ks.add(j.k);}
 if(o.junctions){
  for(const j of o.junctions){
   const got=r.junctions.find(y=>y.k===j.k);
   if(!got)out.push(`${tag}'s reading has no note on crop ${what(j)} (D33 item 4)`);
   else if(got.kind!==j.kind||got.parts.join('\u0000')!==j.parts.join('\u0000'))out.push(`${tag}'s reading calls crop #${j.k} ${got.kind} ${got.parts.join(' on ')}, but the round's crop is ${what(j)}`);
  }
  for(const y of r.junctions)if(!o.junctions.some(j=>j.k===y.k))out.push(`${tag}'s reading notes crop #${y.k}, which the round does not have (it has ${o.junctions.length})`);
 }
 return out;
}
const cycle=z.object({cycle:z.number().int().min(1),opened:z.enum(['first','redraw','floor','stuck']),batch:batch.optional(),note:text(240).optional()}).strict();
export type ReviewCycle=z.infer<typeof cycle>;
const guesses=z.array(text(40)).max(3);
/** A ruling on a pre-screen's guesses (D7 leaves ambiguous answers to a person; for the pre-screen the integrator rules,
 *  integrator log, 23 Oct 2026, evening, call 3). Where there is one, it decides the pre-screen over the exact score.
 *  - by, at, source: who ruled, when, and where the ruling is written down;
 *  - px and guesses: the size, and the guesses the ruling cites, each word for word as the pre-screen gave it at that size;
 *  - verdict: hit or miss. A hit rules on one guess, and names its head noun (`head`): the words in the guess that name
 *    the item's object, a synonym on the item's draft list. A class word alone ("molecule", "person") never hits;
 *  - rule: the rule applied; note: anything particular to this item.
 *  Only a sound hit at 64 px stages a spec (adjudicationProblems, nameItHit). */
const adjudication=z.object({by:text(80),at:day,source:text(200),px:z.union([z.literal(24),z.literal(32),z.literal(64)]),verdict:z.enum(['hit','miss']),
 guesses:z.array(text(40)).min(1).max(3),head:text(40).optional(),rule:text(240),note:text(400).optional()}).strict();
export type Adjudication=z.infer<typeof adjudication>;
/** One pre-screen, and the round (cycle, n and art) whose render it saw. */
const nameItRun=z.object({at:day,cycle:z.number().int().min(1),n:z.number().int().min(1),artSha256:sha,px24:guesses,px32:guesses,px64:guesses,
 /** the exact score (D7): a whole guess at 64 px equals a synonym after folding */
 hit64:z.boolean(),collisions:z.array(z.string()),adjudication:adjudication.optional()}).strict();
export type NameItRun=z.infer<typeof nameItRun>;
export const reviewSchema=z.object({name,briefSha256:sha,exemplars:z.array(name).max(2),cycles:z.array(cycle).min(1),rounds:z.array(round),
 /** the latest pre-screen */
 nameIt:nameItRun.optional(),
 /** the pre-screens before it, oldest first: a new pre-screen moves the one before it here, ruling and all */
 earlierNameIt:z.array(nameItRun).optional(),
 /** absent while the cycle's rounds run; staged when it may go in a batch, stuck when its cycle reached the cap */
 outcome:z.enum(['staged','stuck']).optional()}).strict();
export type ShapeReview=z.infer<typeof reviewSchema>;

const decision=z.object({verdict:z.enum(['approve','redraw','reject']),specSha256:sha.optional(),artSha256:sha.optional(),
 floats:z.array(z.object({part:z.string(),pose:z.enum(['rest','extreme']),reason:text(240)}).strict()).optional(),
 /** the sheet marked it stuck (its cycle reached the cap) */
 stuck:z.boolean().optional(),note:text(400).optional()}).strict()
 .refine(d=>d.verdict!=='approve'||d.specSha256!==undefined&&d.artSha256!==undefined,'an approval records the spec and art sha256')
 .refine(d=>d.verdict!=='redraw'||d.note!==undefined,'a redraw carries a note');
export const approvalsSchema=z.object({batches:z.array(z.object({batch,sheet:text(200),sheetSha256:sha,reviewedBy:text(80),at:day,
 decisions:z.record(name,decision)}).strict())}).strict();
export type Approvals=z.infer<typeof approvalsSchema>;
export type Decision=z.infer<typeof decision>;

export const readJson=(f:string):unknown=>JSON.parse(readFileSync(f,'utf8'));
export const readApprovals=(root='.'):Approvals=>{const f=join(root,APPROVALS_FILE);return existsSync(f)?approvalsSchema.parse(readJson(f)):{batches:[]};};
/** Every decision about `name`, in file order. */
export const decisionsOf=(a:Approvals,n:string)=>a.batches.flatMap(b=>Object.hasOwn(b.decisions,n)?[{batch:b.batch,decision:b.decisions[n]}]:[]);
/** The latest approval of `name`, if any. */
export const approvalOf=(a:Approvals,n:string)=>decisionsOf(a,n).filter(d=>d.decision.verdict==='approve').pop()?.decision;
/** The row ids of AUTHORING.md's "You see | Fix" table. */
export function craftRows(root='.'):Set<string>{
 const f=join(root,AUTHORING_FILE);
 return new Set(existsSync(f)?[...readFileSync(f,'utf8').matchAll(/^\| (C\d{2,}) \|/gm)].map(m=>m[1]):[]);
}
export const recordFiles=(root='.')=>{const d=join(root,REVIEWS_DIR);return existsSync(d)?readdirSync(d).filter(f=>f.endsWith('.json')).sort():[];};

export type RecordContext={approvals:Approvals;
 /** the id is in the registry: it needs an outcome and an approval of its last round's spec */
 registered?:boolean;
 /** names with a blind-naming floor failure on record (round 1), which opens a cycle */
 floors?:ReadonlySet<string>;
 /** AUTHORING.md's row ids, which findings cite */
 rows?:ReadonlySet<string>;
 /** the draft synonym lists (items.json), which an adjudicated hit is held to */
 lists?:DraftLists;
 /** the dates of the integrator log's headings (readLogDates), which a ruling's source is held to */
 logDates?:ReadonlySet<string>;
 /** the junctions of the last round's drawing, when the draft on disk is that drawing (shape-draft's
     lastRoundJunctions), which its reading is held to */
 junctions?:readonly JunctionRef[]};
export function recordProblems(n:string,raw:unknown,ctx:RecordContext):string[]{
 if(raw===undefined)return [`${n}: no review record (${REVIEWS_DIR}/${n}.json)`];
 const parsed=reviewSchema.safeParse(raw);
 if(!parsed.success)return parsed.error.issues.map(i=>`${n}: ${i.path.join('.')||'record'}: ${i.message}`);
 const r=parsed.data,out:string[]=[],say=(m:string)=>out.push(`${n}: ${m}`);
 if(r.name!==n)say(`the record is named ${r.name}`);
 r.cycles.forEach((c,i)=>{
  if(c.cycle!==i+1)say(`cycle ${i+1} is numbered ${c.cycle}`);
  if((i===0)!==(c.opened==='first'))say(i===0?`cycle 1 is opened by ${c.opened}, not first`:`cycle ${c.cycle} is opened as first`);
 });
 let at={cycle:1,n:0};
 for(const x of r.rounds){
  if(x.cycle<at.cycle||x.cycle>r.cycles.length){say(`round ${x.cycle}.${x.n} is out of order or in no cycle`);continue;}
  const want=x.cycle===at.cycle?at.n+1:1;
  if(x.n!==want)say(`round ${x.cycle}.${x.n} should be ${x.cycle}.${want}`);
  at={cycle:x.cycle,n:x.n};
 }
 const per=(c:number)=>r.rounds.filter(x=>x.cycle===c).length;
 for(const c of r.cycles.slice(0,-1))if(!per(c.cycle))say(`cycle ${c.cycle} has no rounds, but a later cycle was opened`);
 /* the current cycle only: within its cap */
 const cur=r.cycles[r.cycles.length-1],used=per(cur.cycle),cap=capOf(cur.cycle);
 if(used>cap)say(`cycle ${cur.cycle} has ${used} rounds; at most ${cap}`);
 if(r.outcome==='stuck'&&used<cap)say(`stuck after ${used} of cycle ${cur.cycle}'s ${cap} rounds`);
 /* each later cycle has an opening of its own: one floor failure at most, and each cited batch later than the one before
    (a batch holds one verdict per name, so no verdict opens two cycles) */
 const rank=(b:number|'R')=>b==='R'?Infinity:b,cited=new Map<number|'R',number>();
 let floors=0,before:{batch:number|'R';cycle:number}|undefined;
 for(const c of r.cycles.slice(1)){
  if(c.batch!==undefined){
   if(cited.has(c.batch))say(`cycle ${c.cycle} (${c.opened}) cites batch ${c.batch}, whose verdict already opened cycle ${cited.get(c.batch)}`);
   else if(before&&rank(c.batch)<rank(before.batch))say(`cycle ${c.cycle} (${c.opened}) cites batch ${c.batch}, earlier than cycle ${before.cycle}'s batch ${before.batch}`);
   cited.set(c.batch,c.cycle);before={batch:c.batch,cycle:c.cycle};
  }
  if(c.opened==='floor'){
   if(++floors>1)say(`cycle ${c.cycle} is a second floor-failure cycle; a floor failure is redrawn once (D7)`);
   if(!ctx.floors?.has(n))say(`cycle ${c.cycle} was opened by a floor failure that no blind-naming result records`);
   continue;
  }
  if(c.batch===undefined){say(`cycle ${c.cycle} (${c.opened}) names no batch whose verdict opened it`);continue;}
  const opened=decisionsOf(ctx.approvals,n).some(d=>d.batch===c.batch&&d.decision.verdict==='redraw'&&(c.opened!=='stuck'||d.decision.stuck===true));
  if(!opened)say(`cycle ${c.cycle} (${c.opened}) has no ${c.opened==='stuck'?'directed redraw of a stuck spec':'redraw verdict'} in batch ${c.batch} of ${APPROVALS_FILE}`);
 }
 if(ctx.rows)for(const x of r.rounds)for(const f of x.findings)if(f.row!=='new'&&!ctx.rows.has(f.row))say(`round ${x.cycle}.${x.n} cites ${f.row}, which AUTHORING.md does not hold`);
 /* a round's recorded name-it render is its own: the file of its name, tag and spec */
 for(const x of r.rounds){
  const want=nameItRender(n,roundTag(x.cycle,x.n),x.specSha256);
  if(x.nameItRender!==undefined&&x.nameItRender!==want)say(`round ${x.cycle}.${x.n} records the name-it render ${x.nameItRender}, not its own (${want})`);
 }
 /* each pre-screen is of one round's drawing, oldest first, and each ruling on it is sound; staged needs a hit on the
    last round */
 const last=r.rounds[r.rounds.length-1],ni=r.nameIt,runs=[...(r.earlierNameIt??[]),...(ni?[ni]:[])];
 if(r.earlierNameIt?.length&&!ni)say('earlier pre-screens are recorded, but no latest one');
 runs.forEach((x,k)=>{
  const on=r.rounds.findIndex(y=>y.cycle===x.cycle&&y.n===x.n);
  if(on<0)say(`the name-it pre-screen ran on round ${x.cycle}.${x.n}, which the record does not hold`);
  else if(r.rounds[on].artSha256!==x.artSha256)say(`the name-it pre-screen saw art ${x.artSha256.slice(0,12)}, not round ${x.cycle}.${x.n}'s (${r.rounds[on].artSha256.slice(0,12)})`);
  const before=k?r.rounds.findIndex(y=>y.cycle===runs[k-1].cycle&&y.n===runs[k-1].n):-1;
  if(on>=0&&before>on)say(`the pre-screen of round ${x.cycle}.${x.n} is recorded after the one of a later round, ${runs[k-1].cycle}.${runs[k-1].n}`);
  for(const m of adjudicationProblems(n,x,ctx.lists,ctx.logDates))say(`the ruling on round ${x.cycle}.${x.n}'s pre-screen: ${m}`);
 });
 /* the exact score is the tool's, never typed by hand: the latest pre-screen's hit64 is what its 64 px guesses score
    against the item's draft list now (an earlier pre-screen was scored against the list of its day) */
 if(ni&&ctx.lists){
  const syn=Object.hasOwn(ctx.lists.items,n)?ctx.lists.items[n].synonyms:undefined;
  if(!syn){if(ni.hit64)say(`the latest pre-screen's hit64 is true, but there is no draft synonym list for ${n} to score it`);}
  else if(hits(ni.px64,syn)!==ni.hit64)say(`the latest pre-screen's hit64 is ${ni.hit64}, but its 64 px guesses score ${!ni.hit64} against ${n}'s draft synonym list`);
 }
 /* the critic's reading of the last round's views (D33 items 2 and 4), once it is critiqued */
 if(last&&needsReading(last))for(const m of readingProblems(last,{exemplars:r.exemplars,junctions:ctx.junctions}))say(m);
 if(r.outcome==='staged'){
  const h=ni?nameItHit(n,ni,ctx.lists,ctx.logDates):undefined;
  if(!ni||!h!.hit)say(`staged with no 64 px name-it hit (D33 item 7)${h?`: ${h.why}`:''}`);
  else if(last&&(ni.cycle!==last.cycle||ni.n!==last.n))say(`staged on the name-it hit of round ${ni.cycle}.${ni.n}, not of its last round ${last.cycle}.${last.n}`);
 }
 if(ctx.registered){
  const ok=approvalOf(ctx.approvals,n);
  if(!r.outcome)say('registered with no outcome (staged or stuck)');
  if(!last)say('registered with no round');
  else if(!ok)say(`registered with no approve verdict in ${APPROVALS_FILE}`);
  else{
   if(ok.specSha256!==last.specSha256)say(`the last round's spec (${last.specSha256.slice(0,12)}) is not the approved one (${ok.specSha256!.slice(0,12)})`);
   if(ok.artSha256!==last.artSha256)say(`the last round's art (${last.artSha256.slice(0,12)}) is not the approved one (${ok.artSha256!.slice(0,12)})`);
   if(r.outcome==='stuck'&&ok.stuck!==true)say('stuck, but its approval does not say it was approved as stuck');
  }
 }
 return out;
}

/** Where a draft may sit (call 2 of 22 Oct): in the folder of its batch in spec-list.json (`batches`, the integrator's
 *  mirror of Appendix A, read only), or in R, the redraw round. The preview's two figures are batch 2's, so P is no
 *  folder. undefined when the draft is where it belongs; check-shapes runs it over every draft on disk. */
export function draftFolderProblem(folder:string,name:string,batches:Readonly<Record<string,readonly string[]>>):string|undefined{
 if(folder==='R'||/^[1-7]$/.test(folder)&&(batches[folder]??[]).includes(name))return undefined;
 const at=Object.entries(batches).filter(([b,l])=>b!=='P'&&l.includes(name)).map(([b])=>b);
 return `${name} is in ${at.length?`batch ${at.join(', ')}`:'no batch'} of spec-list.json, not in folder ${folder}`;
}

// ---- The name-it pre-screen (D33 item 7), scored against the draft synonym lists (D7).
/** Case folded, articles and punctuation dropped, plurals stripped: -ies to -y, else a final s (not after s or u:
 *  glass, bus, virus); then a final e after s, x, z, ch or sh is dropped, so that horse and horses, bus and buses, and
 *  glass and glasses each fold alike. */
export function fold(s:string):string{
 const one=(w:string)=>w.length>4&&/ies$/.test(w)?w.slice(0,-3)+'y':w.length>3&&/[^su]s$/.test(w)?w.slice(0,-1):w;
 return s.toLowerCase().replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).filter(w=>w&&!['a','an','the'].includes(w))
  .map(w=>{const x=one(w);return x.length>2&&/(s|x|z|ch|sh)e$/.test(x)?x.slice(0,-1):x;}).join(' ');
}
export const hits=(guesses:readonly string[],synonyms:readonly string[])=>{const s=new Set(synonyms.map(fold));return guesses.some(g=>s.has(fold(g)));};
/** The draft synonym list of `name`, if the blind-naming items file holds one. */
export function synonymsOf(n:string,root='.'):string[]|undefined{
 const f=join(root,ITEMS_FILE);if(!existsSync(f))return undefined;
 const items=(readJson(f) as {items?:Record<string,{synonyms?:string[]}>}).items??{};
 return Object.hasOwn(items,n)?items[n].synonyms:undefined;
}
/** The draft synonym lists and the shared class words (items.json). */
export type DraftLists={sharedClass:readonly string[];items:Readonly<Record<string,{synonyms?:readonly string[]}>>};
export function readLists(root='.'):DraftLists|undefined{
 const f=join(root,ITEMS_FILE);if(!existsSync(f))return undefined;
 const d=readJson(f) as Partial<DraftLists>;return {sharedClass:d.sharedClass??[],items:d.items??{}};
}
const words=(s:string)=>` ${fold(s)} `;
/** Who may rule on a pre-screen: the integrator (call 3 of the 23 Oct evening entry asked that its ruling be recorded)
 *  or the owner. A builder never rules on its own drawing. */
export const RULERS=['the integrator','the owner'] as const;
/** Where a ruling is written down: an entry of the integrator log, by its date (the log also carries the owner's
 *  notes), or, for the owner, a batch of the owner's verdicts in approvals.json. */
export const LOG_FILE='docs/strategy/p3-integrator-log.md';
const MONTHS='Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec';
const LOG_ENTRY=new RegExp(`^docs/strategy/p3-integrator-log\\.md, (\\d{1,2}) (${MONTHS}) (20\\d\\d)\\b`);
const OWNER_BATCH=/^assets\/shapes\/approvals\.json, batch (\d+|R)\b/;
/** "d Mon yyyy" with no leading zero, or undefined when it is no day of the calendar (30 Feb). */
function logDay(d:string,mon:string,y:string):string|undefined{
 const m=MONTHS.split('|').indexOf(mon),t=new Date(Date.UTC(Number(y),m,Number(d)));
 return t.getUTCDate()===Number(d)&&t.getUTCMonth()===m?`${Number(d)} ${mon} ${y}`:undefined;
}
/** The dates in the integrator log's headings ("## 23 Oct 2026, evening: …", "### Calls made on 21 Oct 2026"): a
 *  ruling's source must cite one of them. undefined when the log is not there. */
export function readLogDates(root='.'):Set<string>|undefined{
 const f=join(root,LOG_FILE);if(!existsSync(f))return undefined;
 return logDatesOf(readFileSync(f,'utf8'));
}
export function logDatesOf(log:string):Set<string>{
 const out=new Set<string>();
 for(const line of log.split('\n'))if(line.startsWith('#'))
  for(const m of line.matchAll(new RegExp(`\\b(\\d{1,2}) (${MONTHS}) (20\\d\\d)\\b`,'g'))){const d=logDay(m[1],m[2],m[3]);if(d)out.add(d);}
 return out;
}
/** What is wrong with the ruling on a pre-screen of `name`, [] when there is none or nothing is wrong. It is the
 *  integrator's or the owner's (RULERS), and its source cites an integrator-log entry by date, or the owner's batch in
 *  approvals.json; a cited date is a day of the calendar and, when `logDates` is given, the date of a heading of the
 *  log. Each guess it cites is one the pre-screen gave at that size, word for word. A hit rules on one guess and names
 *  its head noun: a run of whole words in the guess (after folding), which is a synonym on the item's draft list and
 *  not a shared class word. A miss names no head noun. */
export function adjudicationProblems(name:string,run:NameItRun,lists?:DraftLists,logDates?:ReadonlySet<string>):string[]{
 const a=run.adjudication;if(!a)return [];
 const out:string[]=[],given=run[`px${a.px}` as const],entry=LOG_ENTRY.exec(a.source);
 if(!(RULERS as readonly string[]).includes(a.by))out.push(`it is ruled by ${JSON.stringify(a.by)}; only ${RULERS.join(' or ')} rules on a pre-screen`);
 else if(!entry&&!(a.by==='the owner'&&OWNER_BATCH.test(a.source)))
  out.push(`its source ${JSON.stringify(a.source)} cites no integrator-log entry ("${LOG_FILE}, <d Mon yyyy>…")${a.by==='the owner'?' and no batch of approvals.json ("assets/shapes/approvals.json, batch <B>")':''}`);
 else if(entry){
  const d=logDay(entry[1],entry[2],entry[3]);
  if(!d)out.push(`its source cites ${entry[1]} ${entry[2]} ${entry[3]}, which is no day of the calendar`);
  else if(logDates&&!logDates.has(d))out.push(`its source cites the log's entry of ${d}, but no heading of ${LOG_FILE} is dated ${d}`);
 }
 for(const g of a.guesses)if(!given.includes(g))out.push(`it cites ${JSON.stringify(g)}, which is not a ${a.px} px guess word for word (${JSON.stringify(given)})`);
 if(a.verdict==='miss'){if(a.head!==undefined)out.push('a miss names no head noun');return out;}
 if(a.guesses.length!==1)out.push(`a hit rules on one guess, not ${a.guesses.length}`);
 if(a.head===undefined){out.push('a hit names the head noun that names the object');return out;}
 const h=fold(a.head);
 if(!h)out.push('the head noun is empty once folded');
 else if(!a.guesses.every(g=>words(g).includes(` ${h} `)))out.push(`the head noun ${JSON.stringify(a.head)} is not words of the guess`);
 if(!lists){out.push('there are no draft lists to hold the head noun to');return out;}
 if(lists.sharedClass.some(w=>fold(w)===h))out.push(`the head noun ${JSON.stringify(a.head)} is a shared class word, which never hits (D7)`);
 const syn=Object.hasOwn(lists.items,name)?lists.items[name].synonyms:undefined;
 if(!syn)out.push(`there is no draft synonym list for ${name}`);
 else if(!syn.some(s=>fold(s)===h))out.push(`the head noun ${JSON.stringify(a.head)} is not on ${name}'s draft synonym list`);
 return out;
}
/** Whether a pre-screen stages its round: the ruling decides when there is one, and only a sound hit at 64 px counts;
 *  without one, the exact score (hit64) does. `why` says what decided it. */
export function nameItHit(name:string,run:NameItRun,lists?:DraftLists,logDates?:ReadonlySet<string>):{hit:boolean;why:string}{
 const a=run.adjudication;
 if(!a)return {hit:run.hit64,why:run.hit64?'a 64 px guess equals a synonym':'no 64 px guess equals a synonym, and no ruling makes one a hit'};
 const bad=adjudicationProblems(name,run,lists,logDates);
 if(bad.length)return {hit:false,why:`the ruling does not hold: ${bad.join('; ')}`};
 if(a.verdict==='miss')return {hit:false,why:`${a.by} ruled it a miss`};
 if(a.px!==64)return {hit:false,why:`${a.by} ruled a ${a.px} px guess a hit; staging needs a hit at 64 px`};
 return {hit:true,why:`${a.by} ruled ${JSON.stringify(a.guesses[0])} a hit on its head noun ${JSON.stringify(a.head)}`};
}
/** What is wrong with the blind-naming items file (D7), [] when nothing is: every item is a name on spec-list.json
 *  (`names`), and every synonym, folded, sits in one list only and is not a shared class word. */
export function itemsProblems(raw:unknown,names:ReadonlySet<string>):string[]{
 const out:string[]=[];
 const doc=raw as {sharedClass?:unknown;items?:unknown};
 if(!doc||typeof doc!=='object'||!Array.isArray(doc.sharedClass)||!doc.items||typeof doc.items!=='object')return ['the items file is {sharedClass: [...], items: {name: {synonyms}}}'];
 const shared=new Set((doc.sharedClass as unknown[]).map(w=>fold(String(w)))),owner=new Map<string,string>();
 for(const [n,v] of Object.entries(doc.items as Record<string,{synonyms?:unknown}>)){
  if(!names.has(n))out.push(`${n}: not a name on spec-list.json`);
  const list=v?.synonyms;
  if(!Array.isArray(list)||!list.length||list.some(x=>typeof x!=='string'||!x.trim())){out.push(`${n}: synonyms is a non-empty list of words`);continue;}
  for(const w of list as string[]){
   const k=fold(w);
   if(shared.has(k))out.push(`${n}: ${JSON.stringify(w)} is a shared class word`);
   const o=owner.get(k);
   if(o!==undefined&&o!==n)out.push(`${n}: ${JSON.stringify(w)} is also in ${o}'s list`);
   else if(o===n)out.push(`${n}: ${JSON.stringify(w)} is in its list twice`);
   owner.set(k,n);
  }
 }
 return out;
}
