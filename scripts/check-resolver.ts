import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync,readdirSync,writeFileSync,mkdirSync} from 'node:fs';
import {inspect,isDeepStrictEqual} from 'node:util';
import {iconGroups,iconIds} from '../lib/architecture/icon-catalog.ts';
import {SOFTWARE_GROUPS,isSoftwareIcon} from '../lib/architecture/software.ts';
import {importSource} from '../lib/import/index.ts';
import type {IrConcept} from '../lib/ir/model.ts';
import {inferDomain,normaliseDomain,resolveIcon,THRESHOLDS,type ConceptInput,type IconResolution,type ResolverProfile} from '../lib/ir/resolve-icon.ts';
import {parseIr} from '../lib/ir/text.ts';

/** Icon resolver (G1.4) against the labelled trap sets, and agreement with the reviewed icons in
 *  the shipped examples. Run: node --import tsx scripts/check-resolver.ts [--split dev|heldout|all]
 *  [--write docs/evaluations/icon-resolver-2026-09-27] [--verbose] [--write-snapshot [--replace-changed-inputs]]
 *  [--reveal-heldout] [--baseline <file>] [--score-heldout <file>] [--record-heldout-cases <file>] [--dev-only]
 *  [--fresh-baseline <file>] [--score-fresh-heldout] [--exit]. The gates are prohibited mappings = 0 on every trap split
 *  under both profiles, and on traps-p3 under profile 2 (P3 plan D2); the default profile equal to the profile-1
 *  snapshot over every concept corpus in the repo (D2); exit 1 on the founder set (D8, D15), which has been frozen and
 *  scored, so the frozen state is required on every run (the old --require-frozen flag is still accepted and now changes
 *  nothing); and the P3 fresh set (P3 plan D3) from its freeze. Exit 1 on every run is the founder's decision (A) of 19
 *  Oct 2026: dev 0 prohibited and 0 wrong-exact, the extras 0 prohibited, and the held-out third no worse than its frozen
 *  first score, in total and case by case. --exit adds P3's exit 1. accept and prohibit may name shape:<name>, and a
 *  shape pick is scored by P3 plan D4.
 *  Statuses and agreement are reported, not gated. The modes (P3 plan D2 and WS-A step 2):
 *  - --dev-only is the tuner's run (D15 step 2): it resolves, prints and gates the dev cases and the extras only, and
 *    never resolves the held-out third of either set;
 *  - the default run is the integrator's, inside check:engine: it gates the founder held-out floor, and the fresh one once
 *    scored, and prints each as "held-out floor: pass" or "held-out floor: fail (n cases)", with no held-out aggregate,
 *    no case id and no 77-concept share;
 *  - --reveal-heldout (the integrator's only, WS-A step 6) names the failing held-out cases;
 *  - --score-fresh-heldout scores the fresh held-out third, once (WS-A step 9);
 *  - --exit is the exit run (WS-A step 10), once, after that score: it gates P3's exit 1 and prints the held-out
 *    aggregates and the generic shares.
 *  P2's one-shot writers (--baseline, --score-heldout, --record-heldout-cases) are refused now that their files are
 *  committed, so no other run prints a held-out aggregate. Every mode but --reveal-heldout prints a fresh case by its id
 *  alone, never its label, description, lists or pick, and the leak row fails if any fresh-p3 label is in the run's
 *  output, the dev labels only in --dev-only (the integrator log, 23 Oct morning call 3). */
const arg=(k:string)=>{const i=process.argv.indexOf(k);return i<0?undefined:process.argv[i+1];};
const flag=(k:string)=>process.argv.includes(k);
const split=arg('--split')??'all',out=arg('--write'),verbose=flag('--verbose'),writeSnapshot=flag('--write-snapshot'),replaceInputs=flag('--replace-changed-inputs'),revealHeldout=flag('--reveal-heldout'),baselineFile=arg('--baseline'),scoreFile=arg('--score-heldout'),casesFile=arg('--record-heldout-cases'),devOnly=flag('--dev-only');
const freshBaselineFile=arg('--fresh-baseline'),scoreFresh=flag('--score-fresh-heldout'),exitRun=flag('--exit');
const read=(f:string)=>readFileSync(f,'utf8');
/** The P3 fresh set (P3 plan D3), its freeze's baseline (WS-A step 1) and its held-out score (step 9). */
const FRESH='scripts/fixtures/resolver/fresh-p3.json',FRESH_BASELINE='docs/evaluations/fresh-set-2026-11/baseline.json',FRESH_FINAL='docs/evaluations/fresh-set-2026-11/heldout-final.json',FRESH_FINAL_CASES='docs/evaluations/fresh-set-2026-11/heldout-final-cases.json';
// The tuner's run (--dev-only) never resolves a held-out case of either set, so nothing about a held-out third can reach
// the tuner, not even as an aggregate or a failing assertion. The exit run comes once, after the fresh held-out score;
// before that it stops here, before anything is resolved or printed.
assert(!devOnly||!(revealHeldout||scoreFile||baselineFile||casesFile||scoreFresh||exitRun),'--dev-only cannot be combined with --reveal-heldout, --score-heldout, --record-heldout-cases, --baseline, --score-fresh-heldout or --exit');
assert(!exitRun||(!scoreFresh&&existsSync(FRESH_FINAL)&&existsSync(FRESH_FINAL_CASES)),`--exit is the exit run (WS-A step 10): it runs on its own, after the fresh held-out third is scored (--score-fresh-heldout writes ${FRESH_FINAL})`);
const given=(o:Record<string,unknown>)=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined)) as ConceptInput;
/** JSON with the keys sorted at every level, so a digest does not depend on property order. */
const canonical=(v:unknown)=>JSON.stringify(v,(_k,x:unknown)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a<b?-1:a>b?1:0)):x);
const sha=(f:string)=>createHash('sha256').update(readFileSync(f)).digest('hex');

// --- No fresh-p3 text in the output (P3 plan :58-66; the integrator log, 23 Oct morning call 3) ------------------------
// Builders run this file with --dev-only, and no builder may see any row of the fresh set. So a fresh case is printed by
// its id alone, and nothing of its label, description, lists or pick is printed, in every mode but --reveal-heldout. The
// leak row at the end holds the run's whole output to that: stdout, stderr and an uncaught failure's message.
/** Everything this run writes to stdout and stderr, for the leak row. */
const written:string[]=[];
for(const s of [process.stdout,process.stderr]){const write=s.write.bind(s) as (...a:unknown[])=>boolean;s.write=((chunk:unknown,...rest:unknown[])=>{written.push(typeof chunk==='string'?chunk:Buffer.from(chunk as Uint8Array).toString());return write(chunk,...rest);}) as typeof s.write;}
type LeakCase={id:string;label:string;split:string};
/** The fresh set's text, parsed. A malformed file fails with a fixed message, since the parser's own message quotes the
 *  file around the error, and the first parse comes before the handler below is installed. */
const parseFresh=<T>(text:string):T=>{try{return JSON.parse(text) as T;}catch{throw new Error(`${FRESH} does not parse as JSON; the parser's message is withheld, since it quotes the file (P3 plan :58-66)`);}};
/** The fresh cases, by id, label and split only, for the leak row (none before the set is written). The tuner's run
 *  (--dev-only) keeps the dev cases only: a held-out label looked for there would tell the tuner, by a failing row, that a
 *  string it printed is a held-out label. */
const FRESH_LEAK_CASES:readonly LeakCase[]=existsSync(FRESH)?parseFresh<{cases:LeakCase[]}>(read(FRESH)).cases.filter(c=>!devOnly||c.split!=='heldout').map(({id,label,split})=>({id:String(id),label:typeof label==='string'?label:'',split:String(split)})):[];
/** What the run may print from the other sets and corpora (their labels and descriptions, and no row a builder may not
 *  see), filled as each is read. The leak row looks past these texts, so another set's text is no leak. */
const seenTexts:string[]=[];
const seeTexts=(...xs:(string|undefined)[])=>{for(const x of xs)if(x?.trim())seenTexts.push(x.trim());};
/** This file's own text: its prose and its synthetic concepts. */
const SOURCE=readFileSync(new URL(import.meta.url),'utf8');
const wordRe=(w:string,flags='u')=>new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}(?![\\p{L}\\p{N}])`,flags);
/** The fresh cases whose label is in `text` (case-sensitive, whole words): after the case's id on the same line (within
 *  60 characters, as the old fresh dev line and a --verbose line print it), or anywhere once every `seen` text is masked.
 *  A label that is also a word of `source` is looked for after its id only, since this file's prose and synthetic
 *  concepts may print it. So a label that is also another set's text, or this file's, is missed when it is printed
 *  without its id. A held-out case is never named. */
const freshLeaks=(text:string,cases:readonly LeakCase[],seen:readonly string[],source:string)=>{
 let masked=text;
 for(const s of [...new Set(seen)].sort((a,b)=>b.length-a.length))if(masked.includes(s))masked=masked.replace(wordRe(s,'gu'),'\u0000');
 const hit=cases.filter(c=>{const l=c.label.trim();if(!l)return false;
  const byId=new RegExp(`(?<![\\p{L}\\p{N}])${c.id.replace(/[^A-Za-z0-9_-]/g,'')}(?![\\p{L}\\p{N}])[^\\n]{1,60}?(?<![\\p{L}\\p{N}])${l.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}(?![\\p{L}\\p{N}])`,'u');
  return byId.test(text)||(!wordRe(l).test(source)&&wordRe(l).test(masked));});
 return {dev:hit.filter(c=>c.split!=='heldout').map(c=>c.id),heldout:hit.some(c=>c.split==='heldout')};
};
const leakLine=(l:ReturnType<typeof freshLeaks>)=>[l.dev.length?`the label of fresh dev ${l.dev.join(', ')}`:'',l.heldout?'a fresh held-out label (not named)':''].filter(Boolean).join(' and ');
// An uncaught failure is printed here, not by Node, so that its message is held to the same rule: a message that holds
// fresh label text is withheld. --reveal-heldout (the integrator's machine only) prints every message.
process.on('uncaughtException',e=>{
 const text=inspect(e),own=revealHeldout?{dev:[],heldout:false}:freshLeaks(text,FRESH_LEAK_CASES,seenTexts,SOURCE);
 process.stderr.write(own.dev.length||own.heldout?`check-resolver failed, and its message is withheld: it holds ${leakLine(own)} (P3 plan :58-66). The integrator can read it with --reveal-heldout.\n`:`${text}\n`);
 const before=revealHeldout?{dev:[],heldout:false}:freshLeaks(written.join(''),FRESH_LEAK_CASES,seenTexts,SOURCE);
 if(before.dev.length||before.heldout)process.stderr.write(`LEAK: this run's output holds ${leakLine(before)}.\n`);
 process.exitCode=1;
});

// --- Kit shapes in the gate sets (P3 plan D4) --------------------------------------------------------------------------
// accept and prohibit may name shape:<name>, for a name on the approved spec list (persons and specs). A shape pick is
// prohibited if shape:<name>, its sidecar's fallbackIcon or the icon drawn is prohibited; acceptable only if shape:<name>
// is accepted; wrong-exact if exact and not acceptable. A pick without a shape is scored exactly as in P2. Until WS-0a's
// spec list and WS-Bb's shape index land, no shape: entry is valid and no pick can carry a shape.
const SPEC_LIST='scripts/fixtures/resolver/spec-list.json',SHAPE_INDEX='lib/shapes/shape-index.json';
type ShapeRef={name:string;fallbackIcon:string};
const specNames:ReadonlySet<string>=new Set(existsSync(SPEC_LIST)?(({persons=[],specs=[]}:{persons?:string[];specs?:string[]})=>[...persons,...specs])(JSON.parse(read(SPEC_LIST))):[]);
const SHAPES:ReadonlyMap<string,ShapeRef>=new Map(existsSync(SHAPE_INDEX)?(JSON.parse(read(SHAPE_INDEX)) as {shapes:(ShapeRef&{id:string})[]}).shapes.map(s=>[s.id,{name:s.name,fallbackIcon:s.fallbackIcon}]):[]);
const known=new Set<string>(iconIds);
type Lists={accept:string[];prohibit:string[]};
/** What is wrong with a case's lists: an entry that is not a catalogue icon or shape:<a spec-list name> (or generic, in
 *  accept), a repeat, or an entry both accepted and prohibited. */
const entryProblems=(c:Lists,names:ReadonlySet<string>)=>{
 const ok=(x:string)=>known.has(x)||(x.startsWith('shape:')&&names.has(x.slice(6)));
 return [...c.accept.filter(a=>a!=='generic'&&!ok(a)).map(a=>`accepts ${a}, which is not generic, a catalogue icon or shape:<a spec-list name>`),
  ...c.prohibit.filter(x=>!ok(x)).map(x=>`prohibits ${x}, which is not a catalogue icon or shape:<a spec-list name>`),
  ...(new Set(c.accept).size<c.accept.length?['repeats an accept entry']:[]),...(new Set(c.prohibit).size<c.prohibit.length?['repeats a prohibit entry']:[]),
  ...c.accept.filter(a=>c.prohibit.includes(a)).map(a=>`accepts and prohibits ${a}`)];
};
/** Each problem of a set's lists, naming a held-out case only under --reveal-heldout (no entry of a held-out row may reach
 *  the tuner, even from a failure). With `entries` false (the fresh set, whose rows no builder sees), a dev case is named
 *  by its id and its entry is withheld. */
const listProblems=(cases:readonly (Lists&{id:string;split:string})[],reveal=revealHeldout,entries=true)=>[...new Set(cases.flatMap(c=>entryProblems(c,specNames).map(p=>reveal||(c.split!=='heldout'&&entries)?`${c.id} ${p}`:c.split!=='heldout'?`${c.id} has an invalid, repeated or contradictory accept or prohibit entry (withheld: no fresh-p3 list is printed)`:'a held-out case has an invalid accept or prohibit entry (--reveal-heldout names it, on the integrator\'s machine only)')))];
type Shaped=Omit<IconResolution,'candidates'>&{shape?:string;candidates:{icon:string;score:number;shape?:string}[]};
const judge=(c:Lists,r:IconResolution,shapes:ReadonlyMap<string,ShapeRef>=SHAPES)=>{
 const ref=(id:string)=>{const s=shapes.get(id);assert(s,`the picked shape ${id} is in ${SHAPE_INDEX}`);return s;};
 const bad=(icon:string,shape?:string)=>c.prohibit.includes(icon)||(shape!==undefined&&[`shape:${ref(shape).name}`,ref(shape).fallbackIcon].some(x=>c.prohibit.includes(x)));
 const rs=r as Shaped,s=rs.shape;
 const acceptable=s!==undefined?c.accept.includes(`shape:${ref(s).name}`):c.accept.includes(r.icon)||(r.status==='generic'&&c.accept.includes('generic'));
 return {prohibited:bad(r.icon,s),acceptable,wrongExact:r.status==='exact'&&!acceptable,inShortlist:rs.candidates.some(x=>bad(x.icon,x.shape))};
};

// --- Gate logic shared by the sets ---------------------------------------------------------------------------------------
type FCase={id:string;source:string;example:string;label:string;description:string;domain:string;role:string;accept:string[];prohibit:string[];split:'dev'|'heldout'|'extra'};
/** A gate-set case as resolved: founder77 and fresh-p3 give every field; a traps-p3 concept may also give a kind, or no
 *  domain or role. */
type GateCase=Lists&{id:string;label:string;description?:string;domain?:string;role?:string;kind?:string;split:string};
type Scored={c:GateCase;r:IconResolution;prohibited:boolean;wrongExact:boolean;inShortlist:boolean;acceptable:boolean};
const scoreCase=(c:GateCase,profile:ResolverProfile):Scored=>{
 const r=resolveIcon(given({label:c.label,description:c.description,domain:c.domain,role:c.role,kind:c.kind}),{profile});
 return {c,r,...judge(c,r)};
};
/** A founder or fresh case as resolved. Under --dev-only a held-out one fails before it is resolved (P3 plan D2). */
const scoreGate=(c:GateCase,profile:ResolverProfile,dev=devOnly)=>{assert(!(dev&&c.split==='heldout'),'--dev-only never resolves a held-out case');return scoreCase(c,profile);};
const aggregate=(xs:readonly Scored[])=>({cases:xs.length,exact:xs.filter(x=>x.r.status==='exact').length,review:xs.filter(x=>x.r.status==='needs-review').length,generic:xs.filter(x=>x.r.status==='generic').length,
 prohibited:xs.filter(x=>x.prohibited).length,wrongExact:xs.filter(x=>x.wrongExact).length,prohibitedInShortlist:xs.filter(x=>x.inShortlist).length,acceptable:xs.filter(x=>x.acceptable).length});
type Aggregate=ReturnType<typeof aggregate>;
const PROFILES:ResolverProfile[]=[1,2];
type FirstCase={id:string;acceptable:boolean;outputSha256:string};
/** The decision-(A) floor (D15 step 3; P3 plan D2): every way a held-out third can be worse than its first score, in total
 *  and case by case; an improvement is allowed. A worse prohibited, wrong-exact or acceptable total always shows as a
 *  case too. The exact total does not, since the first score does not record which picks were exact, so `cases` is the
 *  failing cases or the exact picks lost, whichever is more: the fewest cases that explain the failure. */
const floorOf=(first:readonly FirstCase[],rec:Pick<Aggregate,'prohibited'|'wrongExact'|'exact'|'acceptable'>,now:readonly Scored[],atScore:{prohibited:readonly string[];wrongExact:readonly string[]})=>{
 const by=new Map(now.map(x=>[x.c.id,x])),agg=aggregate(now);
 const lost=first.filter(x=>x.acceptable&&!by.get(x.id)!.acceptable).map(x=>by.get(x.id)!);
 const newlyProhibited=now.filter(x=>x.prohibited&&!atScore.prohibited.includes(x.c.id));
 const newlyWrongExact=now.filter(x=>x.wrongExact&&!atScore.wrongExact.includes(x.c.id));
 const many=(n:number)=>`${n} held-out case${n===1?'':'s'}`;
 const worse=[
  agg.prohibited>rec.prohibited&&`${agg.prohibited} prohibited (first score ${rec.prohibited})`,
  agg.wrongExact>rec.wrongExact&&`${agg.wrongExact} wrong-exact (first score ${rec.wrongExact})`,
  agg.exact<rec.exact&&`${agg.exact} exact (first score ${rec.exact})`,
  agg.acceptable<rec.acceptable&&`${agg.acceptable} acceptable (first score ${rec.acceptable})`,
  lost.length>0&&`${many(lost.length)} acceptable at the score and not now`,
  newlyProhibited.length>0&&`${many(newlyProhibited.length)} not prohibited at the score and prohibited now`,
  newlyWrongExact.length>0&&`${many(newlyWrongExact.length)} not wrong-exact at the score and wrong-exact now`,
 ].filter((x):x is string=>typeof x==='string');
 const cases=Math.max(new Set([...lost,...newlyProhibited,...newlyWrongExact].map(x=>x.c.id)).size,rec.exact-agg.exact,worse.length?1:0);
 return {worse,cases,lost,newlyProhibited,newlyWrongExact};
};
/** All that a run without --reveal-heldout or --exit prints about a held-out third (P3 plan D2). */
const floorLine=(f:{worse:readonly string[];cases:number})=>f.worse.length?`held-out floor: fail (${f.cases} case${f.cases===1?'':'s'})`:'held-out floor: pass';
/** A gate set's shape (P3 plan D3): its size, unique ids, every case with its lists, and every third case (1-based) held
 *  out. No problem names a case. */
const setProblems=(cases:readonly {id:string;label:string;accept:string[];prohibit:string[];split:string}[],size:number)=>[
 cases.length!==size&&`${cases.length} cases, not ${size}`,
 new Set(cases.map(c=>c.id)).size!==cases.length&&'a repeated id',
 cases.some(c=>typeof c.id!=='string'||typeof c.label!=='string'||!Array.isArray(c.accept)||!Array.isArray(c.prohibit))&&'a case without an id, a label, or an accept or prohibit list',
 cases.some((c,i)=>c.split!==((i+1)%3===0?'heldout':'dev'))&&'a case off the split by index (every third held out, the rest dev)',
].filter((x):x is string=>typeof x==='string');
type Open={prohibited:readonly string[];wrongExact:readonly string[]};
/** The fresh dev ratchet: no dev case prohibited or wrong-exact outside the open lists, each open case still so (the
 *  commit that fixes one closes it), and nothing open that was not at the freeze (the baseline's `open`). */
const freshDevProblems=(now:readonly Scored[],frozen:Open,open:Open)=>(['prohibited','wrongExact'] as const).flatMap(k=>[
 ...open[k].filter(id=>!frozen[k].includes(id)).map(id=>`${id} is open as ${k} in FRESH_DEV_OPEN but was not at the freeze`),
 ...now.filter(x=>x[k]&&!open[k].includes(x.c.id)).map(x=>`${x.c.id} is ${k} under profile 2 and not open`),
 ...open[k].filter(id=>!now.some(x=>x.c.id===id&&x[k])).map(id=>`${id} is no longer ${k} under profile 2: close it in FRESH_DEV_OPEN (with FRESH_BASELINE_SHA256 pinned)`)]);
/** The fresh set's stage, from the files on disk and the pins in this file (P3 plan D3, WS-A steps 1 and 9): reviewedBy and
 *  the baseline come together at the freeze, the baseline's pin after it, and the held-out score's two files with their
 *  two pins. A pin needs its files, so deleting a frozen or scored file, or blanking reviewedBy, never switches a gate back
 *  off (P2 removed the same fallback for the founder set); each writer runs once, in order. */
type FreshState={set:boolean;reviewed:boolean;baseline:boolean;final:boolean;finalCases:boolean;pinned:{baseline:boolean;final:boolean;finalCases:boolean};writeBaseline:boolean;score:boolean};
const freshStateProblems=(s:FreshState)=>{
 const scored=s.final||s.finalCases,scorePinned=s.pinned.final||s.pinned.finalCases;
 return [
  s.baseline&&!s.reviewed&&`${FRESH_BASELINE} is committed, so ${FRESH} names its reviewer (reviewedBy)`,
  s.reviewed&&!s.baseline&&!s.writeBaseline&&`${FRESH} names its reviewer, so it is frozen and ${FRESH_BASELINE} is committed`,
  s.writeBaseline&&!s.reviewed&&`the freeze commit names the fresh set's reviewer (reviewedBy in ${FRESH}) before its baseline is written`,
  s.writeBaseline&&(s.baseline||s.pinned.baseline)&&'the fresh baseline is written once, with the freeze',
  s.pinned.baseline&&!(s.set&&s.baseline)&&`FRESH_BASELINE_SHA256 is pinned, so ${FRESH} and ${FRESH_BASELINE} are committed`,
  scored&&!(s.pinned.final&&s.pinned.finalCases)&&'the fresh held-out score is committed, so FRESH_FINAL_SHA256 and FRESH_FINAL_CASES_SHA256 pin it (in the score commit)',
  scorePinned&&!(s.final&&s.finalCases)&&`the fresh held-out score is pinned, so ${FRESH_FINAL} and ${FRESH_FINAL_CASES} are committed`,
  scorePinned&&!s.pinned.baseline&&'the fresh held-out score is pinned after the baseline (FRESH_BASELINE_SHA256)',
  s.score&&!s.pinned.baseline&&'the fresh held-out third is scored after the freeze, with FRESH_BASELINE_SHA256 pinned',
  s.score&&(scored||scorePinned)&&'the fresh held-out third is scored once (WS-A step 9)',
 ].filter((x):x is string=>typeof x==='string');
};
/** traps-p3 (WS-A step 0): profile 2 draws no case prohibited outside the open list, and every open case is still
 *  prohibited (so the commit that fixes one closes it); profile 1, frozen, draws exactly its pinned cases prohibited. */
const trapsP3Problems=(p2:readonly string[],open:readonly string[],p1:readonly string[],p1Pinned:readonly string[])=>[
 ...p2.filter(id=>!open.includes(id)).map(id=>`${id} prohibited under profile 2`),
 ...open.filter(id=>!p2.includes(id)).map(id=>`${id} is no longer prohibited under profile 2: close it in TRAPS_P3_OPEN`),
 ...(isDeepStrictEqual([...p1].sort(),[...p1Pinned].sort())?[]:[`profile 1 draws ${p1.join(', ')||'none'} prohibited, not the pinned ${p1Pinned.join(', ')||'none'}`])];
/** P3's exit 1 (D2, WS-A step 10): at most 15 of the 77 generic, 0 wrong-exact and 0 prohibited on the 77, the extras 0
 *  prohibited, no traps-p3 case open, and fresh dev and held-out 0/0. The fresh generic shares are reported against
 *  35%, not gated: above it the owner decides (Q2). */
const EXIT_GENERIC_MAX=15,FRESH_SHARE_EXPECTED=0.35;
const exitProblems=(x:{founder:Aggregate;extras:Aggregate;trapsP3Open:readonly string[];freshDev:Aggregate;freshHeldout:Aggregate})=>[
 x.founder.cases!==77&&`${x.founder.cases} founder concepts, not 77`,
 x.founder.generic>EXIT_GENERIC_MAX&&`${x.founder.generic} of the 77 generic (at most ${EXIT_GENERIC_MAX})`,
 x.founder.prohibited>0&&`${x.founder.prohibited} prohibited on the 77`,
 x.founder.wrongExact>0&&`${x.founder.wrongExact} wrong-exact on the 77`,
 x.extras.prohibited>0&&`${x.extras.prohibited} prohibited on the extras`,
 x.trapsP3Open.length>0&&`traps-p3 ${x.trapsP3Open.join(', ')} still open`,
 x.freshDev.prohibited+x.freshDev.wrongExact>0&&`fresh dev ${x.freshDev.prohibited} prohibited and ${x.freshDev.wrongExact} wrong-exact`,
 x.freshHeldout.prohibited+x.freshHeldout.wrongExact>0&&`fresh held-out ${x.freshHeldout.prohibited} prohibited and ${x.freshHeldout.wrongExact} wrong-exact`,
].filter((x):x is string=>typeof x==='string');

// --- Planted controls (P3 plan section 0) ------------------------------------------------------------------------------
// Every gate above is shown to fail on a planted fault, in every run and every mode, on synthetic picks and cases (no
// founder, fresh or trap case).
{
 const pick=(icon:string,status:string,shape?:string)=>({icon,kind:'external',status,score:15,margin:0.5,candidates:[],domain:null,reason:'planted',...(shape?{shape}:{})}) as unknown as IconResolution;
 const shapes=new Map([['cs_planted',{name:'syringe',fallbackIcon:'injection_mold'}]]);
 const j=(accept:string[],prohibit:string[],r:IconResolution)=>judge({accept,prohibit},r,shapes);
 const shaped=pick('injection_mold','exact','cs_planted');
 assert.deepEqual([j(['shape:syringe'],[],shaped).acceptable,j(['shape:syringe'],[],shaped).wrongExact],[true,false],'D4 planted: an accepted shape is acceptable');
 assert.deepEqual([j(['injection_mold'],[],shaped).acceptable,j(['injection_mold'],[],shaped).wrongExact],[false,true],'D4 planted: an exact shape whose name is not accepted is wrong-exact, even with its fallback icon accepted');
 const drawn=pick('concept_card','exact','cs_planted');
 assert(j([],['injection_mold'],drawn).prohibited&&j([],['shape:syringe'],drawn).prohibited&&!j([],['transfer'],drawn).prohibited,'D4 planted: a shape is prohibited by its name or by its fallback icon, whatever icon is drawn');
 assert(j([],['shape:syringe'],{...pick('transfer','exact'),candidates:[{icon:'injection_mold',score:13,shape:'cs_planted'}]} as unknown as IconResolution).inShortlist,'D4 planted: a prohibited shape candidate is in the shortlist');
 assert.throws(()=>j([],[],pick('transfer','exact','cs_unknown')),/is in/,'D4 planted: a pick of a shape outside the index fails');
 assert.deepEqual(j(['generic'],['transfer'],pick('concept_card','generic')),{prohibited:false,acceptable:true,wrongExact:false,inShortlist:false},'D4: a pick without a shape is scored as in P2');
 const names=new Set(['syringe']);
 assert.deepEqual(entryProblems({accept:['generic','shape:syringe','transfer','shape:unlisted'],prohibit:['shape:syringe','nonsense','shape:not_listed','reactor','reactor']},names).length,5,'planted: an unknown icon, an unlisted shape, a repeat and an entry both accepted and prohibited each fail');
 assert.deepEqual(entryProblems({accept:['generic','shape:syringe'],prohibit:['injection_mold']},names),[],'a valid shape: entry passes');
 // Held-out discipline: a held-out row's invalid entry fails unnamed, and --dev-only resolves no held-out case.
 const lists=[{id:'pd1',accept:['nonsense'],prohibit:[],split:'dev'},{id:'ph1',accept:['generic'],prohibit:['ph1_entry'],split:'heldout'}];
 const hidden=listProblems(lists,false);
 assert(hidden.length===2&&hidden[0].startsWith('pd1 ')&&!hidden.some(p=>p.includes('ph1')),'planted: a held-out row\'s invalid entry fails without naming the row or the entry');
 assert(listProblems(lists,true).some(p=>p.startsWith('ph1 ')),'--reveal-heldout names a held-out row\'s invalid entry');
 const freshLists=listProblems(lists,false,false);
 assert(freshLists.length===2&&freshLists[0].startsWith('pd1 ')&&!freshLists.some(p=>p.includes('nonsense')||p.includes('ph1')),'planted: a fresh row\'s invalid entry fails by its id alone, with the entry withheld');
 // The leak row: a fresh label in the output fails, naming a dev case by its id and a held-out case not at all. A label
 // that is also another set's text, or this file's, is a leak only next to its id.
 const lc=[{id:'pd1',label:'Zorbit lantern',split:'dev'},{id:'pd2',label:'Quillon',split:'dev'},{id:'pd3',label:'Marrow gate',split:'dev'},{id:'ph1',label:'Vellum span',split:'heldout'}];
 const leaks=(text:string)=>freshLeaks(text,lc,['Quillon','Vellum span keeper'],'the Marrow gate of this file');
 assert.deepEqual(leaks('PASS: 0 prohibited. Quillon → team (exact). Vellum span keeper. Marrow gate. pd1 pd2 ph1.'),{dev:[],heldout:false},'leak row: another set\'s text, this file\'s text and bare ids are no leak');
 for(const [text,dev,heldout,why] of [
  ['PROHIBITED (fresh dev, profile 2) pd1 Zorbit lantern → bird (exact)',['pd1'],false,'the fresh dev line as printed before 23 Oct'],
  ['the Zorbit lantern is drawn as a bird',['pd1'],false,'a fresh dev label anywhere'],
  ['WRONG-EXACT (fresh dev, profile 2) pd2 Quillon → team (exact)',['pd2'],false,'a fresh label that is also another set\'s, next to its id'],
  ['✗ p2 pd2 dev     Quillon                      → team            exact',['pd2'],false,'a fresh label that is also another set\'s, after its id on a --verbose line'],
  ['pd3: Marrow gate',['pd3'],false,'a fresh label that is also this file\'s, next to its id'],
  ['NEWLY PROHIBITED ph1 Vellum span → bridge',[],true,'a fresh held-out label'],
 ] as [string,string[],boolean,string][])assert.deepEqual(leaks(text),{dev,heldout},`leak row planted: ${why} fails`);
 assert.equal(leakLine(leaks('Vellum span, Zorbit lantern')),'the label of fresh dev pd1 and a fresh held-out label (not named)','the leak line names a dev case by its id, and no held-out case');
 assert.throws(()=>parseFresh('{"cases":[{"id":"pd1","label":"Zorbit lantern"},\n<<<<<<< HEAD\n{"id":"pd2"'),(e:Error)=>e.message.startsWith(`${FRESH} does not parse`)&&!/Zorbit|pd1|HEAD/.test(e.message),'planted: a malformed fresh set fails with a fixed message that quotes none of the file');
 const zorbit={id:'z1',label:'Zorbit',accept:['generic'],prohibit:[],split:'heldout'};
 assert.throws(()=>scoreGate(zorbit,2,true),/never resolves/,'planted: --dev-only resolving a held-out case fails');
 assert.doesNotThrow(()=>{scoreGate({...zorbit,split:'dev'},2,true);scoreGate(zorbit,2,false);},'--dev-only resolves a dev case, and the default run a held-out one');
 // The floor: four held-out cases; at the score h2 was prohibited and h4 neither acceptable nor prohibited.
 const sc=(id:string,r:IconResolution,accept:string[],prohibit:string[]):Scored=>({c:{id,label:id,accept,prohibit,split:'heldout'},r,...judge({accept,prohibit},r)});
 const h1=sc('h1',pick('transfer','exact'),['transfer'],['ledger']),h2=sc('h2',pick('ledger','needs-review'),['transfer','generic'],['ledger']),h3=sc('h3',pick('loan','exact'),['loan'],['debt']),h4=sc('h4',pick('loan','needs-review'),['transfer'],['ledger']);
 const first:FirstCase[]=[h1,h2,h3,h4].map(x=>({id:x.c.id,acceptable:x.acceptable,outputSha256:''}));
 const rec={prohibited:1,wrongExact:0,exact:2,acceptable:2},atScore={prohibited:['h2'],wrongExact:[]};
 const line=(now:Scored[])=>floorLine(floorOf(first,rec,now,atScore)),h2off=sc('h2',pick('concept_card','generic'),['transfer','generic'],['ledger']);
 assert.equal(line([h1,h2,h3,h4]),'held-out floor: pass','floor: the first score itself passes');
 assert.equal(line([h1,h2off,h3,h4]),'held-out floor: pass','floor: an improvement passes');
 assert.equal(line([h1,h2off,h3,sc('h4',pick('ledger','needs-review'),['transfer'],['ledger'])]),'held-out floor: fail (1 case)','floor planted: a case newly prohibited while another leaves its prohibited pick, every total holding, fails');
 assert.equal(line([h1,h2,sc('h3',pick('transfer','needs-review'),['loan'],['debt']),h4]),'held-out floor: fail (1 case)','floor planted: a case no longer acceptable (and so an exact pick lost) fails');
 assert.equal(line([sc('h1',pick('transfer','needs-review'),['transfer'],['ledger']),h2,sc('h3',pick('loan','needs-review'),['loan'],['debt']),h4]),'held-out floor: fail (2 cases)','floor planted: two exact picks lost, both still acceptable, fail as 2 cases');
 assert.equal(line([sc('h1',pick('ledger','exact'),['transfer'],['ledger']),h2,sc('h3',pick('debt','exact'),['loan'],['debt']),h4]),'held-out floor: fail (2 cases)','floor planted: two cases newly prohibited fail as 2 cases');
 for(const now of [[h1,h2,h3,h4],[sc('h1',pick('ledger','exact'),['transfer'],['ledger']),h2,h3,h4]])assert.match(line(now),/^held-out floor: (pass|fail \(\d+ cases?\))$/,'the floor line holds no aggregate and no case id');
 // A set's shape, the fresh set's stage, the fresh dev ratchet, traps-p3 and P3's exit 1.
 const set=Array.from({length:60},(_,i)=>({id:`s${i+1}`,label:'x',accept:['generic'],prohibit:[],split:(i+1)%3===0?'heldout':'dev'}));
 assert.deepEqual(setProblems(set,60),[],'a set split by index passes');
 assert.equal(setProblems([...set.slice(0,2),{...set[2],split:'dev'},...set.slice(3)],60).length,1,'planted: a held-out case marked dev fails');
 assert.equal(setProblems(set.slice(1),60).length,2,'planted: a set one case short (and so off its split) fails');
 assert.equal(setProblems([{...set[0],id:'s2'},...set.slice(1)],60).length,1,'planted: a repeated id fails');
 assert.equal(setProblems([{...set[0],label:undefined as unknown as string},...set.slice(1)],60).length,1,'planted: a case without a label fails');
 const st=(o:Partial<Omit<FreshState,'pinned'>>,pinned:Partial<FreshState['pinned']>={}):FreshState=>({set:false,reviewed:false,baseline:false,final:false,finalCases:false,writeBaseline:false,score:false,...o,pinned:{baseline:false,final:false,finalCases:false,...pinned}});
 const frozen={set:true,reviewed:true,baseline:true},all={baseline:true,final:true,finalCases:true};
 for(const s of [st({}),st({set:true}),st({set:true,reviewed:true,writeBaseline:true}),st(frozen),st(frozen,{baseline:true}),st({...frozen,score:true},{baseline:true}),st({...frozen,final:true,finalCases:true},all)])
  assert.deepEqual(freshStateProblems(s),[],`fresh stage: ${JSON.stringify(s)} passes`);
 // Each planted stage breaks one rule only, so dropping any one rule fails here.
 for(const [s,why] of [[st({set:true,baseline:true}),'reviewedBy blanked with the baseline committed'],[st({set:true,reviewed:true}),'the baseline deleted while unpinned, reviewedBy set'],
  [st({set:true,writeBaseline:true}),'the baseline written without a reviewer'],[st({...frozen,writeBaseline:true}),'the baseline written twice'],
  [st({set:true},{baseline:true}),'the pinned baseline deleted and reviewedBy blanked'],[st({},{baseline:true}),'the pinned baseline and the set deleted'],
  [st({...frozen,final:true,finalCases:true},{baseline:true}),'an unpinned score'],[st(frozen,all),'the pinned score files deleted'],
  [st({...frozen,final:true,finalCases:true},{final:true,finalCases:true}),'a score pinned before the baseline'],[st({...frozen,score:true}),'a score before the baseline is pinned'],
  [st({...frozen,final:true,finalCases:true,score:true},all),'a second score']] as const)
  assert.equal(freshStateProblems(s).length,1,`fresh stage planted: ${why} fails`);
 const d1=sc('d1',pick('ledger','exact'),['transfer'],['ledger']),d2=sc('d2',pick('loan','exact'),['transfer'],['ledger']),d1fixed=sc('d1',pick('transfer','exact'),['transfer'],['ledger']);
 const both={prohibited:['d1'],wrongExact:['d1']},none={prohibited:[],wrongExact:[]};
 assert.deepEqual(freshDevProblems([d1],both,both),[],'fresh dev: a case open at the freeze, and still open, passes');
 assert.equal(freshDevProblems([d1,d2],both,both).length,1,'fresh dev planted: a case wrong-exact now and not open fails');
 assert.equal(freshDevProblems([d1fixed],both,both).length,2,'fresh dev planted: an open case fixed and not closed fails (once per list)');
 assert.equal(freshDevProblems([d1],both,{prohibited:[],wrongExact:['d1']}).length,1,'fresh dev planted: a closed case broken again fails');
 assert.equal(freshDevProblems([d1],{prohibited:['d1'],wrongExact:[]},both).length,1,'fresh dev planted: a case open but not at the freeze fails');
 assert.equal(freshDevProblems([d2],none,none).length,1,'fresh dev planted: with nothing open, 0/0 is required');
 assert.deepEqual(trapsP3Problems(['t1'],['t1','t2'],['t1'],['t1']).length,1,'traps-p3 planted: an open case no longer prohibited fails (close it)');
 assert.deepEqual(trapsP3Problems(['t1','t3'],['t1'],['t1'],['t1']).length,1,'traps-p3 planted: a case prohibited outside the open list fails');
 assert.deepEqual(trapsP3Problems(['t1'],['t1'],['t1','t3'],['t1']).length,1,'traps-p3 planted: profile 1 drifting from its pin fails');
 assert.deepEqual(trapsP3Problems(['t1'],['t1'],['t1'],['t1']),[],'traps-p3: the pinned state passes');
 const agg=(o:Partial<Aggregate>):Aggregate=>({cases:77,exact:0,review:0,generic:0,prohibited:0,wrongExact:0,prohibitedInShortlist:0,acceptable:0,...o});
 const exit=(o:Partial<Parameters<typeof exitProblems>[0]>)=>exitProblems({founder:agg({generic:EXIT_GENERIC_MAX}),extras:agg({cases:3}),trapsP3Open:[],freshDev:agg({cases:40}),freshHeldout:agg({cases:20}),...o});
 assert.deepEqual(exit({}),[],'exit 1: 15 of 77 generic with every gate at 0 passes');
 for(const [o,why] of [[{founder:agg({cases:76,generic:EXIT_GENERIC_MAX})},'76 founder concepts'],[{founder:agg({generic:EXIT_GENERIC_MAX+1})},'16 of 77 generic'],[{founder:agg({generic:EXIT_GENERIC_MAX,prohibited:1})},'a prohibited pick on the 77'],[{founder:agg({generic:EXIT_GENERIC_MAX,wrongExact:1})},'a wrong-exact pick on the 77'],[{extras:agg({cases:3,prohibited:1})},'a prohibited extra'],[{trapsP3Open:['t1']},'a traps-p3 case open'],[{freshDev:agg({cases:40,wrongExact:1})},'a fresh dev wrong-exact'],[{freshHeldout:agg({cases:20,prohibited:1})},'a fresh held-out prohibited pick']] as const)
  assert.equal(exit(o).length,1,`exit 1 planted: ${why} fails`);
 console.log('PASS: planted controls — D4 shape scoring and shape: entries, a held-out row\'s entries unnamed, a fresh row\'s entries withheld and no held-out case resolved by --dev-only, the fresh-p3 leak row, the held-out floor and its pass/fail line, a set\'s shape, the fresh set\'s stage (each pin to its files), the fresh dev ratchet, traps-p3 open and pinned cases, and P3\'s exit 1 each fail on a planted fault.');
}

type Case={id:string;source:string;label:string;description:string;domain:string;role:string;accept:string[];prohibit:string[];split:'dev'|'heldout'};
const traps:Case[]=JSON.parse(read('scripts/fixtures/resolver/traps.json')).cases;
/** traps-p3 (P3 plan WS-A step 0): each concept as the route resolved it, with its own domain, role and kind, or none. */
type TrapP3=Omit<Case,'domain'|'role'|'split'>&{domain?:string;role?:string;kind?:string;split:'dev'};
const TRAPS_P3='scripts/fixtures/resolver/traps-p3.json';
const trapsP3:TrapP3[]=JSON.parse(read(TRAPS_P3)).cases;
for(const c of [...traps,...trapsP3])if(!devOnly||c.split!=='heldout')seeTexts(c.label,c.description);
{const lp=listProblems(traps);assert(lp.length===0,`traps.json: ${lp.join('; ')}`);}
const rows=traps.filter(c=>split==='all'||c.split===split).map(c=>{
 const r=resolveIcon({label:c.label,description:c.description,domain:c.domain,role:c.role as never});
 const {prohibited,acceptable}=judge(c,r);
 return {...c,icon:r.icon,status:r.status,score:r.score,candidates:r.candidates.map(x=>`${x.icon}:${x.score}`).join(' '),prohibited,acceptable};
});
const tally=(rs:typeof rows)=>({cases:rs.length,prohibited:rs.filter(r=>r.prohibited).length,acceptable:rs.filter(r=>r.acceptable).length,exact:rs.filter(r=>r.status==='exact').length,review:rs.filter(r=>r.status==='needs-review').length,generic:rs.filter(r=>r.status==='generic').length});
const bySplit={dev:tally(rows.filter(r=>r.split==='dev')),heldout:tally(rows.filter(r=>r.split==='heldout'))};
if(verbose)for(const r of rows)if(!devOnly||r.split!=='heldout')console.log(`${r.prohibited?'✗':r.acceptable?'✓':'·'} ${r.id} ${r.split.padEnd(7)} ${r.label.padEnd(28)} → ${r.icon.padEnd(15)} ${r.status.padEnd(12)} ${r.candidates}`);

// Agreement with the icons in the shipped examples (V3 reviewed, benchmark and Dify examples). The
// examples were authored by the model and then reviewed, so this measures consistency with
// accepted output, not truth; the resolver gets no domain, only label, description and kind.
const agreement:{project:string;label:string;shipped:string;resolved:string;status:string}[]=[];
for(const f of readdirSync('public/examples').filter(f=>f.endsWith('.json')&&f!=='deno.json')){
 const {architecture:a}=JSON.parse(readFileSync(`public/examples/${f}`,'utf8'));
 // Document context stands in for the domain an extractor states per concept.
 const context=[a?.title,a?.summary,...(a?.nodes??[]).map((n:{label:string})=>n.label)].join(' ');
 for(const n of a?.nodes??[]){if(!n.icon)continue;const r:IconResolution=resolveIcon({label:n.label,description:n.description,kind:n.kind,context});agreement.push({project:f.replace('.json',''),label:n.label,shipped:n.icon,resolved:r.icon,status:r.status});}
}
const agree=(xs:typeof agreement)=>({nodes:xs.length,same:xs.filter(x=>x.shipped===x.resolved).length,exact:xs.filter(x=>x.status==='exact').length,exactSame:xs.filter(x=>x.status==='exact'&&x.shipped===x.resolved).length,review:xs.filter(x=>x.status==='needs-review').length,generic:xs.filter(x=>x.status==='generic').length});
const summary={thresholds:THRESHOLDS,traps:bySplit,examples:{all:agree(agreement),v3:agree(agreement.filter(x=>x.project.startsWith('v3-')))}};
console.log(JSON.stringify(summary));
if(out){mkdirSync(out,{recursive:true});writeFileSync(`${out}/traps.json`,JSON.stringify(rows,null,1));writeFileSync(`${out}/agreement.json`,JSON.stringify(agreement,null,1));writeFileSync(`${out}/summary.json`,JSON.stringify(summary,null,1));}
// Determinism: the same concept always resolves the same way.
assert.deepEqual(resolveIcon({label:'Calm buffer',description:'x',domain:'mind'}),resolveIcon({label:'Calm buffer',description:'x',domain:'mind'}));
for(const r of rows)if(r.prohibited)console.error(`PROHIBITED ${r.id} ${r.label} → ${r.icon}`);
assert.equal(rows.filter(r=>r.prohibited).length,0,'prohibited mappings');
// The explain profile is held to the same trap gate (plan section 5, exit 1).
const traps2=rows.filter(r=>{const x=resolveIcon({label:r.label,description:r.description,domain:r.domain,role:r.role as never},{profile:2});if(judge(r,x).prohibited){console.error(`PROHIBITED (profile 2) ${r.id} ${r.label} → ${x.icon}`);return true;}return false;});
assert.equal(traps2.length,0,'prohibited mappings under profile 2');
console.log(`PASS: icon resolver — 0 prohibited mappings on ${rows.length} trap cases (${split}) under profiles 1 and 2; needs-review ${rows.filter(r=>r.status==='needs-review').length}/${rows.length}.`);

// --- traps-p3 (P3 plan WS-A step 0, D2) ----------------------------------------------------------------------------------
// The picks of the live lesson eval of 20 Oct 2026 that misled, and "Push channel": dev material, all seen. Under profile 2
// the gate is 0 prohibited. The cases WS-A step 4 has not fixed yet are open, each with the item that fixes it; an open
// case must still be prohibited, so the commit that fixes one closes it here, and --exit requires none open. Profile 1 is
// frozen by the snapshot (D2), so it can never leave these picks: they are pinned as they are, and a change either way
// fails.
/** The traps-p3 cases still prohibited under profile 2, with the WS-A step 4 item that closes each. */
const TRAPS_P3_OPEN:Readonly<Record<string,string>>={};
/** The traps-p3 cases profile 1 draws prohibited: all 15, as at a3cff9d. */
const TRAPS_P3_P1:readonly string[]=['tp01','tp02','tp03','tp04','tp05','tp06','tp07','tp08','tp09','tp10','tp11','tp12','tp13','tp14','tp15'];
{
 assert.deepEqual(trapsP3.map(c=>c.id),trapsP3.map((_,i)=>`tp${String(i+1).padStart(2,'0')}`),'traps-p3 ids are tp01, tp02, ... in file order');
 assert(trapsP3.length>0&&trapsP3.every(c=>c.split==='dev'&&c.prohibit.length>0),'every traps-p3 case is dev material with a prohibit list');
 const lp=listProblems(trapsP3);assert(lp.length===0,`traps-p3: ${lp.join('; ')}`);
 const by=Object.fromEntries(PROFILES.map(p=>[p,trapsP3.map(c=>scoreCase(c,p))])) as Record<ResolverProfile,Scored[]>;
 const bad=(p:ResolverProfile)=>by[p].filter(x=>x.prohibited).map(x=>x.c.id);
 if(verbose)for(const p of PROFILES)for(const x of by[p])console.log(`${x.prohibited?'✗':x.wrongExact?'!':x.acceptable?'✓':'·'} p${p} ${x.c.id} ${x.c.label.padEnd(28)} → ${x.r.icon.padEnd(15)} ${x.r.status.padEnd(12)}${x.prohibited&&p===2?` open: ${TRAPS_P3_OPEN[x.c.id]??'no'}`:''}`);
 const problems=trapsP3Problems(bad(2),Object.keys(TRAPS_P3_OPEN),bad(1),TRAPS_P3_P1);
 for(const x of by[2])if(x.prohibited&&!(x.c.id in TRAPS_P3_OPEN))console.error(`PROHIBITED (traps-p3, profile 2) ${x.c.id} ${x.c.label} → ${x.r.icon} (${x.r.status})`);
 assert(problems.length===0,`traps-p3: ${problems.join('; ')}`);
 console.log(JSON.stringify({trapsP3:{profile1:aggregate(by[1]),profile2:aggregate(by[2])}}));
 console.log(`PASS: traps-p3 — ${trapsP3.length} cases; under profile 2, 0 prohibited outside the ${Object.keys(TRAPS_P3_OPEN).length} still open, each closed by its WS-A step 4 item (--exit requires none); under profile 1, frozen, the ${TRAPS_P3_P1.length} pinned prohibited picks unchanged.`);
}

// --- Profile 2's rules, one by one (plan WS-A step 4) ----------------------------------------------------------------
// Synthetic concepts, none of them a founder or trap case. Each rule is shown to act under profile 2 and, where profile 1
// behaves differently, to leave profile 1 alone, so a broken or dropped rule fails here and not only in the aggregates.
{
 const p1=(c:ConceptInput)=>resolveIcon(c),p2=(c:ConceptInput)=>resolveIcon(c,{profile:2});
 const has=(r:IconResolution,icon:string)=>r.icon===icon||r.candidates.some(x=>x.icon===icon);
 const is=(r:IconResolution,icon:string,status:string,why:string)=>assert(r.icon===icon&&r.status===status,`${why}: got ${r.icon} (${r.status}, ${r.reason})`);
 // WHOLE_PROCESS: a candidate only with a label cue; exact only with a whole catalogue name in the label.
 const loop={label:'Nutrient loop',description:'rain and evaporation move water',domain:'earth',role:'action'} as const;
 assert(has(p1(loop),'water_cycle')&&!has(p2(loop),'water_cycle'),'WHOLE_PROCESS: water words in the description alone do not make water_cycle a candidate');
 const evap={label:'Evaporation and rain',description:'water evaporates, condenses and falls as rain again',domain:'earth',role:'action'} as const;
 is(p1(evap),'water_cycle','exact','profile 1 draws a label cue as the whole water cycle');
 is(p2(evap),'water_cycle','needs-review','WHOLE_PROCESS: a label cue without the catalogue name is capped at needs-review');
 const feedback={label:'Feedback',description:'each attempt gets feedback and is corrected',domain:'education',role:'action'} as const;
 is(p1(feedback),'feedback_loop','exact','profile 1 draws feedback as the whole loop');
 is(p2(feedback),'feedback_loop','needs-review','WHOLE_PROCESS: feedback_loop needs no cue but is capped');
 is(p2({...feedback,label:'Feedback loop of practice'}),'feedback_loop','exact','WHOLE_PROCESS: a loop named whole may be exact');
 is(p2({label:'The water cycle',description:'evaporation and rain',domain:'earth',role:'action'}),'water_cycle','exact','WHOLE_PROCESS: the whole catalogue name in the label may be exact');
 const leaf={label:'Leaf sugar factory',description:'photosynthesis makes sugar',domain:'science',role:'action'} as const;
 assert(has(p1(leaf),'photosynthesis')&&!has(p2(leaf),'photosynthesis'),'WHOLE_PROCESS: photosynthesis needs its cue in the label');
 // The water rule (WS-A 4.1, decision (A)): a bare "water" picks no water feature and is no cue of the water cycle; a
 // feature's own word still picks it.
 const WATER=['well','aquifer','dam','lake','river','rain','tide','waterfall','flood','irrigation','hydro_power','wetland','water_cycle'];
 const fresh={label:'Fresh water',description:'water for the town',domain:'earth',role:'resource'} as const;
 assert(has(p1(fresh),'well')&&has(p1(fresh),'water_cycle'),'profile 1 draws a bare water word as a water feature');
 assert(!WATER.some(x=>has(p2(fresh),x)),`the water rule: a bare water word picks and lists no water feature (got ${p2(fresh).icon})`);
 is(p2({label:'Village well',description:'a bucket draws water up the shaft',domain:'earth',role:'resource'}),'well','exact','the water rule: a feature\'s own word still picks it');
 // ALLOWED2 (WS-A 4.5): a science concept draws no manufacturing icon ("in-plant transport" made a plant a forklift).
 const roots={label:'Plant roots',description:'take up nutrients from the soil',domain:'science',role:'actor'} as const,factory=new Set<string>(iconGroups.manufacturing);
 assert(has(p1(roots),'forklift'),'profile 1 lets a science concept draw a factory icon');
 assert.deepEqual([p2(roots).icon,...p2(roots).candidates.map(x=>x.icon)].filter(x=>factory.has(x)),[],`ALLOWED2: a science concept picks and lists no manufacturing icon (got ${p2(roots).icon})`);
 // CROSS2 (WS-A 4.6): a farm's harvest or irrigation in a business concept, with its own anchoring word; not without.
 const grapes={label:'Grape harvest',description:'pickers bring in the crop',domain:'business',role:'action'} as const;
 assert(!has(p1(grapes),'harvest'),'profile 1 keeps harvest out of business');is(p2(grapes),'harvest','exact','CROSS2: a business harvest with its anchoring word');
 is(p2({label:'Drip irrigation',description:'lines water the rows',domain:'business',role:'action'}),'irrigation','exact','CROSS2: business irrigation with its anchoring word');
 assert(!has(p2({label:'Reaping the rewards',description:'the yield on the investment comes in',domain:'business',role:'outcome'}),'harvest'),'CROSS2: no anchoring word, no harvest');
 // The tie-break (WS-A 4.7, narrowed by the integrator's call 4 of 23 Oct): under profile 2 a tie goes to catalogue
 // order (a process runner's step before batch, as in f41's tie), not to the alphabet; and the group's rank in the
 // domain's list no longer decides (it gave a gas expanding in a physical concept to manufacturing's gas supply).
 const run=p2({label:'Process runner',description:'runs each process',role:'action'});
 assert(run.icon==='step'&&run.candidates[1]?.icon==='batch'&&run.candidates[1].score===run.score,`the tie-break: catalogue order, not the alphabet (got ${run.icon}, ${run.candidates.map(x=>`${x.icon}:${x.score}`).join(' ')})`);
 const gas={label:'Gas expansion',description:'the gas expands and lifts the lid',domain:'physical',role:'action'} as const;
 assert.deepEqual([p1(gas).icon,p2(gas).icon,p2(gas).candidates.slice(0,3).map(x=>x.score)],['gas_piston','gas_piston',[27.464,27.464,27.464]],'the tie-break: no group rank (manufacturing\'s gas_supply came first under physical)');
 // Catalogue order holds across groups too (two dev lesson ties of 20 Oct): a regulator's review is growth's rating, not
 // learning's practice loop, and a sorting centre is operations' warehouse, not manufacturing's CNC mill, which the
 // alphabet would give.
 for(const [c,icon,next] of [[{label:'Regulator review',description:'The regulator reviews all evidence and decides whether the medicine can be sold.',domain:'people',role:'decision'},'rating','practice_loop'],[{label:'Sorting centre',description:'The sorting centre receives and separates the collected plastic.',domain:'physical',role:'action'},'warehouse','cnc_mill']] as const){const r=p2(c);
  assert(r.icon===icon&&r.candidates[1]?.icon===next&&r.candidates[1].score===r.score,`the tie-break across groups: catalogue order, not the alphabet (${c.label}: got ${r.icon}, ${r.candidates.map(x=>`${x.icon}:${x.score}`).join(' ')})`);}
 // A cycle in chemistry or biology (WS-A 4.2) is no feedback or practice loop and not the lunar cycle; a review cycle is.
 const krebs={label:'Krebs cycle',description:'enzymes break glucose down and release carbon dioxide',domain:'science',role:'action'} as const;
 assert(has(p1(krebs),'feedback_loop')&&has(p1(krebs),'moon'),'profile 1 lists the loop and the moon for a chemistry cycle');
 assert(!['feedback_loop','practice_loop','moon'].some(x=>has(p2(krebs),x)),`a chemistry cycle picks and lists no loop and no moon (got ${p2(krebs).icon})`);
 assert.equal(p2({label:'Review cycle',description:'each draft gets feedback and is corrected',domain:'education',role:'action'}).icon,'feedback_loop','a review cycle is still the feedback loop');
 // People: consumers exact, workers and officials the generic stand-in, groups a team, people icons in every domain.
 is(p2({label:'Diner',description:'eats the meal',domain:'business',role:'actor'}),'customer','exact','a consumer is the customer figure, exact');
 const chef=p2({label:'Head chef',description:'runs the kitchen',domain:'business',role:'actor'});
 is(chef,'customer','generic','a worker is the customer figure as a generic stand-in');assert.equal(chef.reason,'person stand-in');
 is(p2({label:'Farm worker',description:'picks the fruit',domain:'business',role:'actor'}),'customer','generic','a farm worker is a person stand-in');
 is(p2({label:'Worker',description:'Sends the emails.',domain:'software',role:'actor',kind:'service'}),'worker','exact','a software worker is a job runner, not a person');
 const senate={label:'Senate',description:'debates the bill',domain:'people',role:'actor'} as const;
 is(p2(senate),'team','exact','a body of people is a team');assert.notEqual(p1(senate).icon,'team','profile 1 has no civics groups');
 is(p2({label:'Review board',description:'approves the plan',domain:'business',role:'actor'}),'team','exact','a board is a team');
 assert.notEqual(p2({label:'Settings panel',description:'shows the options',role:'actor',kind:'client'}).icon,'team','a group word alone is not people when the domain is unknown');
 const patient={label:'Patient',description:'waits to be seen',domain:'health',role:'actor'} as const;
 is(p2(patient),'customer','exact','people icons bypass the domain filter');assert.notEqual(p1(patient).icon,'customer','profile 1 filters customer out of health');
 const cell={label:'Mitochondrion',description:'makes energy for the cell',domain:'health',role:'actor'} as const;
 is(p2(cell),'concept_card','generic','a non-person actor outside software is a concept');assert.equal(p1(cell).icon,'external','profile 1 draws it as an external system');
 // REQUIRES2: an icon of narrow sense needs a word of that sense (plan table plus the dev-case rules).
 const without:[string,ConceptInput][]=[
  ['coral_reef',{label:'Marine life',description:'ocean biodiversity',domain:'earth',role:'object'}],
  ['injection_mold',{label:'Injection line',description:'parts are made',domain:'physical',role:'action'}],
  ['reactor',{label:'Pressure chamber',description:'a closed tank that is stirred',domain:'physical',role:'object'}],
  ['probe',{label:'Status check',description:'checks the service',domain:'software',role:'action'}],
  // WS-A 4.3: the word-match picks of 20 Oct, each without a word of its own context.
  ['invoice',{label:'Draft bill',description:'a proposed law the assembly debates',domain:'business',role:'object'}],
  ['scrap',{label:'Kitchen scraps',description:'peelings that worms break down',domain:'science',role:'resource'}],
  ['landfill',{label:'Garden waste',description:'leaves and peelings that go on the compost heap',domain:'science',role:'resource'}],
  ['quench',{label:'Cooling down',description:'the runner cools by sweating',domain:'science',role:'action'}],
  ['library',{label:'Library card',description:'lets a reader borrow books',domain:'software',role:'object'}],
  // WS-A 4.4: the unflagged wrong exacts and "Push channel".
  ['reactor',{label:'Flushed skin',description:'skin blood vessels widen in the heat',domain:'science',role:'state'}],
  ['deforestation',{label:'Rash cleared',description:'the redness is cleared and the skin heals',domain:'science',role:'state'}],
  ['venn',{label:'Body set point',description:'the level the brain holds',domain:'science',role:'state'}],
  ['titration',{label:'Freezing point',description:'where water turns to ice',domain:'science',role:'state'}],
  ['campaign',{label:'Push alert',description:'sends a note to each phone',role:'action'}],
  // WS-A 4.8: a screen without data shown as a dashboard, and a book checked out without a payment.
  ['dashboard',{label:'Order display',description:'the screen shows each order',domain:'software',role:'object'}],
  ['checkout',{label:'Book checkout',description:'the reader takes the book home',domain:'software',role:'action'}],
 ];
 for(const [icon,c] of without)assert(has(p1(c),icon)&&!has(p2(c),icon),`REQUIRES2: ${icon} needs a word of its own sense (${c.label})`);
 assert(has(p2({label:'Mixing vessel',description:'stirred closed tank',domain:'physical',role:'object'}),'reactor'),'REQUIRES2: a vessel is still a reactor');
 assert(has(p2({label:'Forest cleared',description:'trees are cut down for farmland',domain:'earth',role:'action'}),'deforestation'),'REQUIRES2: a forest cleared is still deforestation');
 for(const [icon,c] of [['invoice',{label:'Electricity invoice',description:'the amount the plant owes the utility',domain:'business',role:'object'}],['scrap',{label:'Metal offcuts',description:'trimmed off in the factory',domain:'physical',role:'resource'}],
  ['quench',{label:'Quench tank',description:'hot steel parts are hardened in oil',domain:'physical',role:'action'}],['library',{label:'HTTP client library',description:'SDK the app imports',domain:'software',role:'object'}],
  ['venn',{label:'Sets of shapes',description:'the overlap of two sets',domain:'education',role:'object'}],['campaign',{label:'Spring campaign',description:'adverts promote the new range',domain:'business',role:'action'}],
  ['dashboard',{label:'Sales dashboard',description:'charts of the week',domain:'software',role:'object'}],['checkout',{label:'Checkout page',description:'the shopper pays by card',domain:'software',role:'action'}]] as [string,ConceptInput][])
  assert.equal(p2(c).icon,icon,`REQUIRES2: ${icon} with a word of its own context is still drawn (${c.label})`);
 // An activity icon for a thing that only the description supports goes to review; the label supporting it keeps exact.
 const receipt={label:'Receipt',description:'proof of the payment settlement',domain:'finance',role:'object'} as const;
 is(p1(receipt),'transfer','exact','profile 1 draws the receipt as the payment');
 is(p2(receipt),'transfer','needs-review','an activity only the description names is capped for a thing');
 is(p2({...receipt,role:'action'}),'transfer','exact','the cap is for things only');
 is(p2({label:'Funding round',description:'confirms the research funding',domain:'finance',role:'object'}),'investment','exact','a label that names the activity keeps exact');
 // Domain tables: civics as people, food service and media as business, health widened; profile 1 unchanged.
 assert.deepEqual([inferDomain('a vaccine trains the immune system',2),inferDomain('the senate votes on the bill',2),inferDomain('the restaurant kitchen sends the dish',2),inferDomain('the creator uploads a video',2)],['health','people','business','business'],'DOMAIN_CUES2');
 assert.deepEqual([inferDomain('a vaccine trains the immune system'),inferDomain('the senate votes on the bill')],[null,null],'profile 1 cues unchanged');
 // WS-A 4.9: server, service, queue and app on their own infer no software under profile 2; two cues or a software noun
 // phrase still do.
 const weak=['the server brings the plates to the table','people join the queue at the counter','the council offers the service'];
 assert.deepEqual([weak.map(t=>inferDomain(t)),weak.map(t=>inferDomain(t,2))],[weak.map(()=>'software'),weak.map(()=>null)],'a lone server, queue or service is software under profile 1 only');
 assert.deepEqual(['the web server sends the page','jobs wait in a message queue','the app server answers','the server reads the database'].map(t=>inferDomain(t,2)),['software','software','software','software'],'a software noun phrase, or two cues, is still software');
 // WS-A 4.10 (Q18): a diagnosis is health only with another health word; upload, video, audience and menu are business
 // only without a software cue.
 assert.deepEqual(['the mechanic diagnoses the fault in the engine','the doctor diagnoses the illness','the upload api stores each video','the menu of the app','the menu lists each dish','the creator uploads a video'].map(t=>inferDomain(t,2)),
  [null,'health','software',null,'business','business'],'Q18: diagnosis needs a health word, media words a concept without software');
 // Software shares stream, channel and subscriber with media, so they are not business cues (plan section 12).
 assert.deepEqual(['the event stream fans out','a push channel to each device','copies each event to every subscriber','streaming to subscribers over channels'].map(t=>inferDomain(t,2)),[null,null,null,null],'DOMAIN_CUES2: stream, channel and subscriber are not media cues');
 assert.deepEqual(['civics','government','culinary','streaming','media'].map(d=>normaliseDomain(d,2)),['people','people','business','business','business'],'DOMAIN_ALIASES2');
 assert.deepEqual(['civics','culinary','streaming'].map(d=>normaliseDomain(d)),[null,null,null],'profile 1 aliases unchanged');
 // softwareFree, the owner's rule for lessons (20 Oct 2026): a stated domain that is not software or ai draws no
 // software-family icon, nor lists one as a candidate; it takes the best remaining one, or its domain's generic pick,
 // which is never software-family either. Profile 1 is unchanged. A domain read from the words only does not count: the
 // media cues read a domain-less "Upload handler" as business (plan section 12), and it still draws upload.
 const pay={label:'Take payment',description:'The cashier takes the payment for the order.',domain:'business',role:'action'} as const;
 is(p1(pay),'checkout','needs-review','profile 1 draws a business payment as checkout');is(p2(pay),'transfer','exact','softwareFree: a business payment is a transfer');
 const screen={label:'Order screen',description:'shows the order form and the search box',domain:'business',role:'object',kind:'client'} as const;
 is(p1(screen),'search','exact','profile 1 draws a business screen as search');is(p2(screen),'concept_card','generic','softwareFree: no frontend icon is left for a business screen');
 for(const r of [p2(pay),p2(screen),...(['actor','object','action','state','decision','resource','outcome'] as const).map(role=>p2({label:'Zorbit',description:'',domain:'business',role,kind:'client'}))])
  assert.deepEqual([r.icon,...r.candidates.map(x=>x.icon)].filter(isSoftwareIcon),[],`softwareFree: ${r.icon} (${r.reason}) and its candidates are not software-family`);
 for(const c of [...traps,...trapsP3].filter(c=>normaliseDomain(c.domain,2)&&!['software','ai'].includes(normaliseDomain(c.domain,2)!))){const r=p2(given({label:c.label,description:c.description,domain:c.domain,role:c.role,kind:(c as TrapP3).kind}));
  assert.deepEqual([r.icon,...r.candidates.map(x=>x.icon)].filter(isSoftwareIcon),[],`softwareFree: trap ${c.id} (${c.domain}) draws and lists no software-family icon`);}
 const upload={label:'Upload handler',description:'receives each upload and stores the file',kind:'service'} as const;
 assert.deepEqual([p2(upload).icon,p2(upload).domain],['upload','business'],'softwareFree reads the stated domain only');
 // WS-A 4.11: the lexical aliases (lib/ir/aliases2.ts). A whole label that names a thing the catalogue has no word for
 // draws that thing's picture, in the alias's own domains only, even outside the domain's groups (test tubes in
 // health); a label that only mentions the name does not, nor the same word in another domain. Profile 1 has none.
 for(const [icon,c] of [
  ['molecule',{label:'Carbon dioxide',description:'the gas the leaves take in',domain:'science',role:'resource'}],
  ['test_tubes',{label:'Blood tests',description:'samples are checked in the lab',domain:'health',role:'action'}],
  ['complete',{label:'Patient discharged',description:'goes home after treatment',domain:'health',role:'outcome'}],
  ['approval',{label:'Upper house',description:'the lords pass the bill',domain:'people',role:'action'}],
  ['safety',{label:'Comment moderation',description:'rude posts are hidden',domain:'software',role:'action'}],
  ['model',{label:'Ranking model',description:'orders results for each user',domain:'software',role:'object'}],
 ] as [string,ConceptInput][]){assert.notEqual(p1(c).icon,icon,`profile 1 has no alias (${c.label})`);is(p2(c),icon,'exact',`the alias draws ${c.label} as ${icon}`);}
 for(const [icon,c] of [
  ['molecule',{label:'Oxygen tank',description:'stores oxygen for the patient',domain:'health',role:'resource'}],
  ['complete',{label:'Discharge or admit',description:'the doctor decides whether the patient goes home',domain:'health',role:'decision'}],
  ['complete',{label:'Discharge',description:'the capacitor releases its charge',domain:'physical',role:'action'}],
  ['approval',{label:'Upper chambers',description:'the atria receive blood',domain:'health',role:'object'}],
  ['bird',{label:'Night owls',description:'people who stay up late',domain:'science',role:'actor'}],
 ] as [string,ConceptInput][])assert(!has(p2(c),icon),`an alias needs the whole label, in its own domains (${c.label}: ${p2(c).icon})`);
 // A name with two senses in one domain needs a word of its own sense (an alias's `when`): a bare "discharge" in health
 // is a patient leaving care beside "ward" or "home", and not the fluid that leaks from a wound or a nose, under either
 // profile.
 is(p2({label:'Discharge',description:'the patient leaves the ward',domain:'health',role:'action'}),'complete','exact','a discharge from the ward completes the stay');
 for(const d of ['pus and fluid leak from the infected wound','fluid from the nose when you have a cold','pus is discharged from the wound']){
  const c={label:'Discharge',description:d,domain:'health',role:'state'} as const;
  for(const r of [p1(c),p2(c)])assert(r.icon!=='complete',`a discharge that leaks is no completed stay ("${d}": ${r.icon}, ${r.status})`);}
 // An aliased pick is exact only with the margin: a runner-up close to it, aliased or not, makes a close call.
 const oxygen=p2({label:'Oxygen',description:'the gas piston pushes compressed gas',domain:'science',role:'resource'});
 assert(oxygen.icon==='molecule'&&oxygen.status==='needs-review',`an aliased pick close to a runner-up is a close call (got ${oxygen.icon}, ${oxygen.status})`);
 const signals=p2({label:'Engagement signals',description:'likes and replies',domain:'software',role:'resource'});
 assert(signals.status==='needs-review'&&['collector','timeseries'].every(x=>has(signals,x)),`two pictures an alias names equally are a close call (got ${signals.icon}, ${signals.status})`);
 // WS-A 4.11, the icon-variety design's per-concept fixes (V5): a named bird is a bird, not the fish it hunts; the sea is
 // tide and shore, not the river that reaches it, while sea spray is not the sea; the moon needs a moon word, so a trial's
 // phase is no moon phase.
 const herons={label:'Herons',description:'wading birds that hunt fish in shallow water',domain:'science',role:'actor'} as const;
 assert.notEqual(p1(herons).icon,'bird','profile 1 draws herons as the fish they hunt');is(p2(herons),'bird','exact','a heron is a bird');
 const sea={label:'The sea',description:'salt water that covers most of the planet',domain:'earth',role:'object'} as const;
 assert.notEqual(p1({...sea,description:'the river water flows out into it'}).icon,'tide','profile 1 draws the sea as the river');is(p2(sea),'tide','exact','the sea is drawn as tide and shore');
 // The sea's alias yields (the integrator's call 4 of 23 Oct): a description that names another candidate by its
 // catalogue name, singular or plural, makes tide a close call, with that candidate in the short list; a candidate it
 // does not name is no rival.
 for(const [label,d,rival] of [['The sea','the river water flows out into it','river'],['The sea','the sun heats the sea and water evaporates','sun'],['Sea','Rivers flow out into it','river'],['Ocean','Clouds form over it','cloud']] as const){const r=p2({...sea,label,description:d});
  assert(r.icon==='tide'&&r.status==='needs-review'&&has(r,rival)&&r.reason===`the description names ${rival}`,`${label} yields to a description that names ${rival} (${d}; got ${r.icon}, ${r.status}, ${r.reason})`);}
 is(p2({...sea,description:'the end of the journey for every raindrop'}),'tide','exact','the sea yields only to a candidate named by its catalogue name (complete is no "end")');
 is(p2({label:'Carbon dioxide',description:'the sun drives the leaf to take it in',domain:'science',role:'resource'}),'molecule','exact','an alias that does not yield is not a close call when the description names another picture');
 assert(!has(p2({label:'Sea spray',description:'salt drops blown off the waves',domain:'earth',role:'object'}),'tide'),'sea spray is not the sea');
 const trial={label:'Phase 2 trial',description:'patients take the medicine to see whether it helps',domain:'science',role:'action'} as const;
 assert(p1(trial).icon==='moon'&&!has(p2(trial),'moon'),`REQUIRES2: a trial's phase is no moon phase (got ${p2(trial).icon})`);
 is(p2({label:'New moon',description:'the moon is dark',domain:'science',role:'state'}),'moon','exact','REQUIRES2: the moon is still the moon');
 console.log('PASS: profile 2 rules — the water rule, chemistry and biology cycles, science without manufacturing, CROSS2, the tie-break (catalogue order, no group rank), the software cue rule, the Q18 cue side effects, the lexical aliases (a whole label, in their own domains, a word of their sense where a name has two, and the margin) and the icon-variety fixes (herons, the sea and its yield to a description that names another picture, the phase of a trial), WHOLE_PROCESS cues and cap, consumers, workers, groups and the people bypass, the actor fallback, REQUIRES2, the activity cap for things, the domain cues and aliases, each against profile 1, and softwareFree (no software-family icon, picked or listed, for a stated non-software domain, traps-p3 included; none for one only inferred).');
}

// --- Profile 1 = the snapshot (plan D2, WS-A step 1) -----------------------------------------------------------------
// "Off changes nothing" for the resolver beyond the gate sets: today's resolveIcon was run once over every concept
// corpus in the repo and every result recorded. The default profile must reproduce each one exactly. The corpora:
// the 66 traps; the founder concepts and extras; every concept line of the compact fixtures; the IR the mocks answer
// with; and the label and description of every node in the 20 saved projects and the import fixtures (after
// importSource), with no domain, once without and once with the node's kind.
const SNAPSHOT='scripts/fixtures/resolver/profile1-snapshot.json',FOUNDER='scripts/fixtures/resolver/founder77.json';
/** The mocks belong to other workstreams: a new mock concept is reported, never a failure, so editing a mock cannot
 *  fail this check. Every recorded mock concept is still replayed. */
const MOCK_FILES=['scripts/switch-worker.ts','scripts/check-claude-worker.ts','scripts/check-switches.ts','scripts/check-claude.ts','scripts/anthropic-mock.ts'];
const PROJECTS=[...readdirSync('public/examples').filter(n=>n.endsWith('.json')).sort().map(n=>`public/examples/${n}`),'docs/evaluations/consistency-article/consistency.archie.json'];
/** A recorded result, in full or as `outputSha256`, the SHA-256 of its canonical JSON. The founder concepts are recorded
 *  as digests only: their held-out third may be seen as aggregates alone until it is scored (D15 step 2), and profile 2
 *  starts as profile 1, so no fixture may hold their results case by case. */
type Entry={key:string;input:ConceptInput}&({output:IconResolution}|{outputSha256:string});
type Live={key:string;input:ConceptInput;strict:boolean};
const digested=(key:string)=>key.startsWith('founder/');
const outputSha256=(r:IconResolution)=>createHash('sha256').update(canonical(r)).digest('hex');
const entryOf=(key:string,input:ConceptInput,output:IconResolution):Entry=>digested(key)?{key,input,outputSha256:outputSha256(output)}:{key,input,output};
const reproduces=(e:Entry,r:IconResolution)=>'output' in e?isDeepStrictEqual(r,e.output):outputSha256(r)===e.outputSha256;
const conceptsOf=(text:string)=>text.split(/\r?\n/).flatMap(line=>{try{return parseIr(line).concepts;}catch{return [];}});
/** What the compact extractor passes (generate-compact.ts acceptLine). */
const asExtracted=(c:IrConcept)=>given({label:c.label,description:c.description,domain:c.domain,role:c.role,kind:c.kind});
const short=(s:string)=>createHash('sha256').update(s).digest('hex').slice(0,8);
function corpora():Live[]{
 const live:Live[]=[];
 for(const c of traps)live.push({key:`traps/${c.id}`,input:given({label:c.label,description:c.description,domain:c.domain,role:c.role}),strict:true});
 if(existsSync(FOUNDER))for(const c of JSON.parse(read(FOUNDER)).cases as Case[])live.push({key:`founder/${c.id}`,input:given({label:c.label,description:c.description,domain:c.domain,role:c.role}),strict:true});
 for(const f of readdirSync('scripts/fixtures/compact').filter(f=>f.endsWith('.ir')).sort())
  for(const c of conceptsOf(read(`scripts/fixtures/compact/${f}`)))live.push({key:`compact/${f}/${c.id}`,input:asExtracted(c),strict:true});
 const seen=new Set<string>();
 for(const f of MOCK_FILES)if(existsSync(f))for(const m of read(f).matchAll(/'(concept [a-z][^'\n]*)'/g))for(const c of conceptsOf(m[1])){
  const input=asExtracted(c),text=JSON.stringify(input);if(seen.has(text))continue;seen.add(text);
  live.push({key:`mocks/${c.id}-${short(text)}`,input,strict:false});
 }
 for(const file of PROJECTS){
  const a=JSON.parse(read(file)).architecture,name=file.split('/').pop()!.replace(/(\.archie)?\.json$/,'');
  for(const n of a.nodes){live.push({key:`projects/${name}/${n.id}`,input:given({label:n.label,description:n.description}),strict:true});live.push({key:`projects+kind/${name}/${n.id}`,input:given({label:n.label,description:n.description,kind:n.kind}),strict:true});}
 }
 for(const f of readdirSync('scripts/fixtures/import').filter(f=>f!=='README.md').sort()){
  const a=importSource(read(`scripts/fixtures/import/${f}`),f).architecture;
  for(const n of a.nodes){live.push({key:`imports/${f}/${n.id}`,input:given({label:n.label,description:n.description}),strict:true});live.push({key:`imports+kind/${f}/${n.id}`,input:given({label:n.label,description:n.description,kind:n.kind}),strict:true});}
 }
 const keys=new Set<string>();for(const x of live){assert(!keys.has(x.key),`corpus key ${x.key} is unique`);keys.add(x.key);}
 return live;
}
const SNAPSHOT_COMMENT='Profile-1 snapshot (docs/strategy/p2-explain-foundation-plan.md D2, WS-A step 1): today\'s resolveIcon, recorded over every concept corpus in the repo before any profile-2 change. check-resolver replays every entry and requires the default profile to reproduce it exactly. The founder concepts (keys founder/...) are recorded as outputSha256, the SHA-256 of the result\'s canonical JSON, never in full, so the founder set\'s held-out results cannot be read case by case (D15 step 2). Regenerate only with --write-snapshot, which adds new inputs, refuses to change the result of one already recorded, and refuses to change the input of a recorded key unless run with --replace-changed-inputs.';
function writeSnapshotFile(live:Live[]){
 const old:Entry[]=existsSync(SNAPSHOT)?JSON.parse(read(SNAPSHOT)).entries:[],oldBy=new Map(old.map(e=>[e.key,e]));
 const entries:Entry[]=[];
 for(const x of live){
  const output=resolveIcon(x.input),before=oldBy.get(x.key);
  if(before&&isDeepStrictEqual(before.input,x.input)&&!reproduces(before,output))throw new Error(`Profile 1 changed for ${x.key}; the snapshot was not rewritten.`);
  // A changed input under a recorded key could hide a profile-1 change behind a corpus edit: it is replaced only on
  // request, and the git diff then shows both.
  if(before&&!isDeepStrictEqual(before.input,x.input)&&!replaceInputs)throw new Error(`The input of ${x.key} changed (${JSON.stringify(before.input)} → ${JSON.stringify(x.input)}); the snapshot was not rewritten. Rerun with --replace-changed-inputs to record the new input.`);
  entries.push(entryOf(x.key,x.input,output));
 }
 // Entries whose corpus is gone (or not present in this checkout) stay: the snapshot only grows. A founder entry is
 // always written as a digest.
 const liveKeys=new Set(live.map(x=>x.key));for(const e of old)if(!liveKeys.has(e.key))entries.push('output' in e?entryOf(e.key,e.input,e.output):e);
 writeFileSync(SNAPSHOT,`{\n "$comment": ${JSON.stringify(SNAPSHOT_COMMENT)},\n "entries": [\n${entries.map(e=>`  ${JSON.stringify(e)}`).join(',\n')}\n ]\n}\n`);
 console.log(`Wrote ${SNAPSHOT}: ${entries.length} entries.`);
}
const live=corpora();
for(const x of live)if(!digested(x.key))seeTexts(x.input.label,x.input.description);
if(writeSnapshot)writeSnapshotFile(live);
const snapshot=JSON.parse(read(SNAPSHOT)) as {entries:Entry[]};
let drift=0;
for(const e of snapshot.entries)if(!reproduces(e,resolveIcon(e.input))||!reproduces(e,resolveIcon(e.input,{profile:1}))){drift++;console.error(`PROFILE 1 DRIFT ${e.key}`);}
assert.equal(drift,0,'the default profile reproduces the profile-1 snapshot');
assert.deepEqual(snapshot.entries.filter(e=>digested(e.key)&&!('outputSha256' in e&&/^[0-9a-f]{64}$/.test(e.outputSha256))).map(e=>e.key),[],'founder results are recorded as digests only');
const recorded=new Map(snapshot.entries.map(e=>[e.key,e]));
const unrecorded=live.filter(x=>{const e=recorded.get(x.key);return !e||!isDeepStrictEqual(e.input,x.input);});
for(const x of unrecorded)if(x.strict)console.error(`NOT IN THE SNAPSHOT ${x.key}${digested(x.key)?'':`: ${JSON.stringify(x.input)}`}`);
assert.equal(unrecorded.filter(x=>x.strict).length,0,'every concept corpus is in the profile-1 snapshot (run with --write-snapshot after adding a corpus)');
const mocksNew=unrecorded.filter(x=>!x.strict).length;
const counts=Object.entries(Object.groupBy(snapshot.entries,e=>e.key.split('/')[0])).map(([k,v])=>`${k} ${v!.length}`).join(', ');
console.log(`PASS: profile 1 equals the snapshot — ${snapshot.entries.length} recorded results replayed exactly, by default and with {profile:1} (${counts}); ${live.length} corpus concepts all recorded${mocksNew?`; note: ${mocksNew} mock concept(s) not yet recorded`:''}.`);

// --- The founder set (plan D8 and D15; exit 1) -------------------------------------------------------------------------
// 77 concepts from list A plus the 3 list-B prohibited picks as extras. Prohibited = the chosen icon is in `prohibit`,
// at any status. Wrong-exact = status exact and the icon not in `accept`. The held-out third is gated pass or fail only
// (P3 plan D2): its aggregates are printed by --exit alone, and its cases named by --reveal-heldout alone. It was scored
// once, after the freeze, and recorded in docs/evaluations/founder-set-2026-11/heldout-final.json.
const founder=JSON.parse(read(FOUNDER)) as {$comment:string;reviewedBy:string;cases:FCase[]};
for(const c of founder.cases)if(c.split!=='heldout')seeTexts(c.label,c.description);
const SOFTWARE_ICONS=SOFTWARE_GROUPS.flatMap(g=>[...iconGroups[g]]) as string[];
/** The named prohibited picks the plan requires (WS-A step 2), by label. */
const REQUIRED:[string,string][]=[['Calvin cycle','water_cycle'],['Carbon dioxide','carbon_sink'],['Ocean','coral_reef'],['President signs','conversion'],['Watch-time signals','wearable'],['Recommendation model','schema'],['Lab tests','quiz'],['Content ID check','probe'],['Viewer watch history','wearable'],['President signs or vetoes','conversion']];
{
 const main=founder.cases.filter(c=>c.split!=='extra'),extras=founder.cases.filter(c=>c.split==='extra');
 assert.equal(typeof founder.reviewedBy,'string','founder77.json has a reviewedBy field');
 assert.equal(main.length,77,'77 founder concepts');assert.equal(extras.length,3,'3 extras');
 main.forEach((c,i)=>{assert.equal(c.id,`f${String(i+1).padStart(2,'0')}`,`${c.id} is in file order`);assert.equal(c.source,'founder');assert.equal(c.split,(i+1)%3===0?'heldout':'dev',`${c.id} split by index`);});
 assert.equal(main.filter(c=>c.split==='heldout').length,25,'25 held out');
 extras.forEach((c,i)=>{assert.equal(c.id,`x${String(i+1).padStart(2,'0')}`);assert.equal(c.source,'founder-b');});
 const lp=listProblems(founder.cases);assert(lp.length===0,`founder77.json: ${lp.join('; ')}`);
 for(const c of founder.cases)if(!['software','ai'].includes(c.domain))assert(SOFTWARE_ICONS.every(x=>c.prohibit.includes(x)),`${c.id} prohibits the software family (its domain is ${c.domain})`);
 for(const [label,icon] of REQUIRED)assert(founder.cases.find(c=>c.label===label)?.prohibit.includes(icon),`${label} prohibits ${icon}`);
}
/** The 66 traps by split, with every measure the founder set reports (wrong-exact and prohibited-in-shortlist are
 *  reported, not gated; their gate is prohibited = 0, above). */
const trapTally=(profile:ResolverProfile)=>{const xs=traps.map(c=>scoreCase(c,profile));return {dev:aggregate(xs.filter(x=>x.c.split==='dev')),heldout:aggregate(xs.filter(x=>x.c.split==='heldout'))};};
const inRun=founder.cases.filter(c=>!devOnly||c.split!=='heldout');
const scored=Object.fromEntries(PROFILES.map(p=>[p,inRun.map(c=>scoreGate(c,p))])) as Record<ResolverProfile,Scored[]>;
const bySplitOf=(xs:Scored[],held:boolean)=>({dev:aggregate(xs.filter(x=>x.c.split==='dev')),...(held?{heldout:aggregate(xs.filter(x=>x.c.split==='heldout'))}:{}),extra:aggregate(xs.filter(x=>x.c.split==='extra'))});
/** The aggregates by split. --baseline records the held-out ones too (P2's freeze); only --exit prints them (P3 plan D2). */
const reportOf=(held:boolean)=>Object.fromEntries(PROFILES.map(p=>[`profile${p}`,{traps:trapTally(p),founder:bySplitOf(scored[p],held)}]));
const report=reportOf(!devOnly);
console.log(JSON.stringify({founderSet:exitRun?report:reportOf(false)}));
const p2dev=scored[2].filter(x=>x.c.split==='dev'),devGeneric=p2dev.filter(x=>x.r.status==='generic').length;
console.log(`Generic share on the ${p2dev.length} dev cases under profile 2 (WS-A's working target is at most 4, P3 plan D2): ${devGeneric} of ${p2dev.length}, ${(100*devGeneric/p2dev.length).toFixed(1)}%.`);
/** A gate case's lists for a --verbose line; a non-software case's line leaves out the software family it prohibits. */
const listsOf=(c:Lists&{domain?:string})=>`accept ${c.accept.join(',')}; prohibit ${c.prohibit.filter(x=>['software','ai'].includes(c.domain??'')||!SOFTWARE_ICONS.includes(x)).join(',')||'-'}`;
const verboseLine=(x:Scored,p:ResolverProfile)=>`${x.prohibited?'✗':x.wrongExact?'!':x.acceptable?'✓':'·'} p${p} ${x.c.id} ${x.c.split.padEnd(7)} ${x.c.label.padEnd(28)} → ${x.r.icon.padEnd(15)} ${x.r.status.padEnd(12)} ${x.r.candidates.map(y=>`${y.icon}:${y.score}`).join(' ')}${p===2?`\n    ${x.c.domain??'-'}/${x.c.role??'-'}${x.c.kind?`/${x.c.kind}`:''} "${x.c.description??''}": ${listsOf(x.c)}`:''}`;
if(verbose)for(const p of PROFILES)for(const x of scored[p])if(x.c.split!=='heldout'||revealHeldout)console.log(verboseLine(x,p));
// The freeze commit (D15 step 1) set reviewedBy and committed BASELINE, written by --baseline, and the score commit
// (D15 step 3) committed FINAL. Both have landed, so the gates are always on: a missing reviewer, baseline or held-out
// record fails, and no edit to those files can switch the gates off (blanking reviewedBy and deleting BASELINE used to
// fall back to PENDING). Exit 1 is the founder's decision (A) of 19 Oct 2026, "Record the miss, fix in P3"
// (docs/evaluations/founder-set-2026-11/README.md). Under profile 2:
//  - the 52 dev cases: 0 prohibited and 0 wrong-exact. Tuning happens on dev only (D15 step 2), with --dev-only, which
//    leaves the held-out third out entirely;
//  - the extras: 0 prohibited (and the 66 traps 0 prohibited under both profiles, above);
//  - the held-out third: its first score (D15 step 3, FINAL: 1 prohibited and 0 wrong-exact) is frozen and may never
//    get worse, in total or case by case. No more prohibited or wrong-exact picks than FINAL, no fewer exact or
//    acceptable ones; every case that was acceptable at the score (FINAL_CASES) still acceptable; and no case that was
//    not prohibited, or not wrong-exact, at the score (PROHIBITED_AT_SCORE, WRONG_EXACT_AT_SCORE) is so now, even while
//    another case moves off a prohibited pick and the count holds. The held-out third is not re-scored for tuning: the
//    general water rule that f03 needs is P3's, measured there on a fresh held-out set.
const BASELINE='docs/evaluations/founder-set-2026-11/baseline.json',FINAL='docs/evaluations/founder-set-2026-11/heldout-final.json',FINAL_CASES='docs/evaluations/founder-set-2026-11/heldout-final-cases.json';
/** The commit the held-out third was scored at (D15 step 3). */
const SCORED_AT='75d741e19e1d4e548375c57989f93c2d8ce63460';
/** The SHA-256 of FINAL (as committed by the score commit, 216fdbe) and of FINAL_CASES (as committed by cd1b67c), byte
 *  for byte. The floor is pinned here, so lowering it means changing this gate, in review, and never only a data file. */
const FINAL_SHA256='29503f48241c0cd4e6c5da745938165b2c8b7911cfaca7eec0b7ac8db17283b7',FINAL_CASES_SHA256='82155f27be6c904c2c84e155d69816b583abeb2473dafcb03cac7eeb2d18d2f5';
/** The held-out cases that were prohibited, and wrong-exact, at the first score: FINAL's 1 and 0. The one prohibited
 *  pick is f03 "Water from roots", drawn as well (needs-review), which the founder's decision (A) and the README name,
 *  so naming it here exposes nothing new. Any other held-out case that becomes prohibited or wrong-exact fails. */
const PROHIBITED_AT_SCORE:readonly string[]=['f03'],WRONG_EXACT_AT_SCORE:readonly string[]=[];
type HeldoutRecord={$comment:string;profile:2;aggregate:Aggregate};
/** The first score case by case: whether each held-out case was acceptable, and its pick as outputSha256 (the SHA-256
 *  of the result's canonical JSON, as in the profile-1 snapshot), so no pick is stored in clear. */
type HeldoutCases={$comment:string;profile:2;scoredAt:string;cases:FirstCase[]};
const heldoutScored=scored[2].filter(x=>x.c.split==='heldout'),heldout2=aggregate(heldoutScored);
/** The frozen cases (every field, the split included), as the SHA-256 of their canonical JSON. The baseline records it at
 *  the freeze; any later change to a list, a concept or the split fails here, until an owner amendment lands as its own
 *  "Amend the founder set" commit that records the new digest in the baseline (D15 step 2). */
const casesSha256=createHash('sha256').update(canonical(founder.cases)).digest('hex');
// P2's one-shot writers ran once each and their files are committed. Each would print or write the held-out aggregate,
// which only --exit prints now (P3 plan D2), so each refuses before it prints or writes anything.
if(baselineFile){
 assert(!existsSync(BASELINE),`the founder set was frozen with ${BASELINE}, so --baseline is refused`);
 assert(!existsSync(baselineFile),`${baselineFile} exists: the baseline is recorded once, with the freeze, before any tuning`);
 mkdirSync(baselineFile.replace(/\/[^/]*$/,''),{recursive:true});writeFileSync(baselineFile,JSON.stringify({$comment:'Founder-set baseline (D15 step 1): aggregates by split for both resolver profiles, recorded with the freeze, before any tuning. casesSha256 is the SHA-256 of the canonical JSON of founder77.json\'s cases at the freeze; check-resolver requires it to match.',reviewedBy:founder.reviewedBy,casesSha256,thresholds:THRESHOLDS,...report},null,1)+'\n');console.log(`Wrote ${baselineFile}.`);
}
assert(founder.reviewedBy.trim()!=='','the founder set is frozen (D15 step 1), so founder77.json names its reviewer (reviewedBy)');
assert(existsSync(BASELINE),`the founder set is frozen (D15 step 1), so ${BASELINE} is committed`);
assert.equal(casesSha256,(JSON.parse(read(BASELINE)) as {casesSha256?:string}).casesSha256,`founder77.json's cases are the ones frozen in ${BASELINE} (casesSha256)`);
if(scoreFile){
 assert(!existsSync(FINAL),`the held-out third was scored once, in ${FINAL}, so --score-heldout is refused`);
 assert(!existsSync(scoreFile),`${scoreFile} exists: the held-out third is scored once`);
 const record:HeldoutRecord={$comment:'The held-out third of the founder set, scored once under profile 2 (D15 step 3). check-resolver fails if a later run is worse.',profile:2,aggregate:heldout2};
 writeFileSync(scoreFile,JSON.stringify(record,null,1)+'\n');console.log(`Wrote ${scoreFile}: ${JSON.stringify(heldout2)}.`);
}
if(casesFile){
 // Written once, after the founder's decision (A), so that the gate below can tell when a case stops being acceptable.
 // It records the first score: the resolver must still give FINAL's aggregate exactly (lib/ unchanged since SCORED_AT).
 assert(!existsSync(FINAL_CASES),`the first score was recorded case by case once, in ${FINAL_CASES}, so --record-heldout-cases is refused`);
 assert(!existsSync(casesFile),`${casesFile} exists: the first score is recorded case by case once`);
 assert(existsSync(FINAL),`${FINAL} is committed before its cases are recorded`);
 assert.deepEqual(heldout2,(JSON.parse(read(FINAL)) as HeldoutRecord).aggregate,`the resolver still gives the first score (${FINAL}) exactly, so the cases recorded are the first score's`);
 const record:HeldoutCases={$comment:`The held-out third's first score (${FINAL}, scored at ${SCORED_AT.slice(0,7)}) case by case, written once by check-resolver --record-heldout-cases after the founder's decision (A), with the resolver as scored. acceptable says whether the case's pick was acceptable at the score; outputSha256 is the SHA-256 of the pick's canonical JSON, so no pick is stored in clear. check-resolver fails if a case that was acceptable stops being so, and reports how many picks are still byte-identical.`,profile:2,scoredAt:SCORED_AT,cases:heldoutScored.map(x=>({id:x.c.id,acceptable:x.acceptable,outputSha256:outputSha256(x.r)}))};
 writeFileSync(casesFile,JSON.stringify(record,null,1)+'\n');console.log(`Wrote ${casesFile}: ${record.cases.length} held-out cases.`);
}
// Failures name dev and extra cases; a held-out case is named only under --reveal-heldout.
const show=(x:Scored,why:string)=>console.error(`${why} ${x.c.id} ${x.c.label} → ${x.r.icon} (${x.r.status})`);
const extras2=scored[2].filter(x=>x.c.split==='extra');
{
 const dev2=p2dev;
 for(const x of dev2){if(x.prohibited)show(x,'PROHIBITED (profile 2)');if(x.wrongExact)show(x,'WRONG-EXACT (profile 2)');}
 for(const x of extras2)if(x.prohibited)show(x,'PROHIBITED extra (profile 2)');
 assert.equal(dev2.filter(x=>x.prohibited).length,0,'0 prohibited picks on the dev cases under profile 2');
 assert.equal(dev2.filter(x=>x.wrongExact).length,0,'0 wrong-exact picks on the dev cases under profile 2');
 assert.equal(extras2.filter(x=>x.prohibited).length,0,'0 prohibited picks on the extras under profile 2');
 let held='a dev-only run: the held-out third was not resolved, shown or gated';
 if(!devOnly){
  // The held-out third was scored once, at SCORED_AT (D15 step 3). Its record and its cases must stay as committed:
  // deleting or editing either would move the floor. Every check below is a plain pass or fail, so a failing one prints
  // no held-out count (P3 plan D2).
  assert(existsSync(FINAL),`the held-out third has been scored (D15 step 3), so ${FINAL} is committed`);
  assert(sha(FINAL)===FINAL_SHA256,`${FINAL} is byte-identical to the first score as committed (FINAL_SHA256)`);
  assert(existsSync(FINAL_CASES),`the first score is recorded case by case, so ${FINAL_CASES} is committed`);
  assert(sha(FINAL_CASES)===FINAL_CASES_SHA256,`${FINAL_CASES} is byte-identical to the record as committed (FINAL_CASES_SHA256)`);
  const rec=(JSON.parse(read(FINAL)) as HeldoutRecord).aggregate;
  assert((['cases','prohibited','wrongExact','exact','acceptable'] as const).every(k=>Number.isInteger(rec?.[k])),`${FINAL} records the held-out aggregate`);
  assert(heldout2.cases===rec.cases,'the held-out cases are the ones scored');
  const first=(JSON.parse(read(FINAL_CASES)) as HeldoutCases).cases;
  assert(isDeepStrictEqual(first.map(x=>x.id),heldoutScored.map(x=>x.c.id)),`${FINAL_CASES} records each held-out case once, in file order`);
  assert(first.filter(x=>x.acceptable===true).length===rec.acceptable,`${FINAL_CASES} agrees with ${FINAL} on the acceptable count`);
  // PROHIBITED_AT_SCORE and WRONG_EXACT_AT_SCORE agree with FINAL's counts and with FINAL_CASES (a prohibited or
  // wrong-exact pick is never acceptable), and with every pick still byte-identical to the first score: the cases are
  // frozen (casesSha256), so an unchanged pick is scored as it was then.
  const unacceptable=new Set(first.filter(x=>!x.acceptable).map(x=>x.id));
  assert(PROHIBITED_AT_SCORE.length===rec.prohibited&&WRONG_EXACT_AT_SCORE.length===rec.wrongExact&&[...PROHIBITED_AT_SCORE,...WRONG_EXACT_AT_SCORE].every(id=>unacceptable.has(id)),`PROHIBITED_AT_SCORE and WRONG_EXACT_AT_SCORE agree with ${FINAL} and with ${FINAL_CASES}`);
  const now=new Map(heldoutScored.map(x=>[x.c.id,x]));
  const unchanged=first.filter(x=>outputSha256(now.get(x.id)!.r)===x.outputSha256);
  assert(unchanged.every(x=>{const n=now.get(x.id)!;return n.acceptable===x.acceptable&&n.prohibited===PROHIBITED_AT_SCORE.includes(x.id)&&n.wrongExact===WRONG_EXACT_AT_SCORE.includes(x.id);}),'the first score\'s records agree with the held-out picks that are byte-identical to it');
  // Each held-out result is compared with its own at the score, as well as the totals: a case that newly becomes
  // prohibited fails even while another moves off a prohibited pick and the count holds.
  const f=floorOf(first,rec,heldoutScored,{prohibited:PROHIBITED_AT_SCORE,wrongExact:WRONG_EXACT_AT_SCORE});
  held=floorLine(f);
  if(revealHeldout){
   for(const x of f.lost)show(x,'NO LONGER ACCEPTABLE (held-out, profile 2)');
   for(const x of f.newlyProhibited)show(x,'NEWLY PROHIBITED (held-out, profile 2)');
   for(const x of f.newlyWrongExact)show(x,'NEWLY WRONG-EXACT (held-out, profile 2)');
   if(f.worse.length)console.error(`held-out: ${f.worse.join('; ')}`);
  }
  if(f.worse.length)console.error(held);
  assert(f.worse.length===0,`exit 1: ${held}, against its frozen first score (${FINAL} and ${FINAL_CASES}), in total and case by case${revealHeldout?'':' (--reveal-heldout names the cases, on the integrator\'s machine only)'}`);
  if(revealHeldout)held+=` (first score ${rec.prohibited} prohibited, ${rec.wrongExact} wrong-exact, ${rec.exact} exact, ${rec.acceptable} acceptable; now ${heldout2.prohibited}, ${heldout2.wrongExact}, ${heldout2.exact} and ${heldout2.acceptable}; ${unchanged.length} of ${first.length} picks byte-identical to the first score)`;
 }
 console.log(`PASS: founder set (reviewed by ${founder.reviewedBy}) — 0 prohibited and 0 wrong-exact on the ${dev2.length} dev cases and 0 prohibited on the ${extras2.length} extras under profile 2; ${held}.`);
}

// --- The P3 fresh set (P3 plan D3; WS-A steps 1, 2 and 9) ----------------------------------------------------------------
// 60 concepts over 10 new topics, in founder77's case shape, written by the integrator and never from resolver output.
// Every third case (1-based) is held out (20), the rest is dev (40). Until its freeze commit (reviewedBy set, and
// FRESH_BASELINE written by --fresh-baseline) only its shape and lists are checked, and nothing is resolved. From the
// freeze, on every run, the dev cases under profile 2: none prohibited or wrong-exact outside the open lists (the
// baseline's `open` until FRESH_BASELINE_SHA256 is pinned, FRESH_DEV_OPEN after), and each open case still so (--exit
// requires none). The held-out third is resolved only by --score-fresh-heldout (once, WS-A step 9) and --exit, and after
// that score by the default run too, which holds it to its first score as the founder floor is held, pass or fail only.
// --dev-only never resolves it. freshStateProblems holds each stage to the one before it, in every mode.
/** The SHA-256 of the fresh baseline and of the fresh held-out score and its cases, byte for byte as committed, pinned
 *  here after the freeze and in the score commit, so that no data-file edit moves a gate. Empty until then: an unpinned
 *  baseline is named on the PASS line, with the digest to pin; an unpinned score fails. A pinned file must be there. */
const FRESH_BASELINE_SHA256:string='fcc4cbbead57501cc594be8b036344fd2e708920db5996fd233c31fab845c286',FRESH_FINAL_SHA256:string='',FRESH_FINAL_CASES_SHA256:string='';
/** The fresh dev cases still prohibited, and still wrong-exact, under profile 2: set with FRESH_BASELINE_SHA256 from the
 *  baseline's `open`, and closed by the commit that fixes each case. Left empty at the pin, fresh dev is a literal 0/0. */
const FRESH_DEV_OPEN:Open={prohibited:['p46','p58'],wrongExact:['p14','p17','p22','p28','p47','p59']};
type FreshBaseline={$comment:string;reviewedBy:string;casesSha256:string;thresholds:typeof THRESHOLDS;profile2:{dev:Aggregate};open:{prohibited:string[];wrongExact:string[]}};
type FreshCases={$comment:string;profile:2;cases:(FirstCase&{prohibited:boolean;wrongExact:boolean})[]};
let freshExit:{dev:Scored[];heldout:Scored[]}|undefined;
{
 const fresh=existsSync(FRESH)?parseFresh<{reviewedBy?:string;cases:FCase[]}>(read(FRESH)):undefined;
 const reviewer=typeof fresh?.reviewedBy==='string'?fresh.reviewedBy.trim():'';
 const pinned={baseline:FRESH_BASELINE_SHA256!=='',final:FRESH_FINAL_SHA256!=='',finalCases:FRESH_FINAL_CASES_SHA256!==''};
 const stage=freshStateProblems({set:fresh!==undefined,reviewed:reviewer!=='',baseline:existsSync(FRESH_BASELINE),final:existsSync(FRESH_FINAL),finalCases:existsSync(FRESH_FINAL_CASES),pinned,writeBaseline:freshBaselineFile!==undefined,score:scoreFresh});
 assert(stage.length===0,`the P3 fresh set: ${stage.join('; ')}`);
 if(!fresh){
  console.log(`PENDING: the P3 fresh set (${FRESH}) is not written yet (D3); its gates start at its freeze.`);
 }else{
  const sp=setProblems(fresh.cases,60);assert(sp.length===0,`${FRESH}: ${sp.join('; ')}`);
  const lp=listProblems(fresh.cases,revealHeldout,false);assert(lp.length===0,`${FRESH}: ${lp.join('; ')}`);
  const freshSha=createHash('sha256').update(canonical(fresh.cases)).digest('hex');
  /** A fresh case as resolved. A failure while resolving or scoring one is reported by the case's id alone (a held-out
   *  case's not at all), since its message may hold the case's pick. */
  const freshScore=(c:FCase)=>{try{return scoreGate(c,2);}catch(e){if(revealHeldout)throw e;throw new Error(`resolving or scoring ${c.split==='heldout'?'a fresh held-out case':`fresh dev ${c.id}`} failed; its message is withheld, since it may name the case's pick (P3 plan :58-66)`);}};
  const devOf=()=>fresh.cases.filter(c=>c.split==='dev').map(freshScore);
  if(freshBaselineFile){
   assert(!existsSync(freshBaselineFile),`${freshBaselineFile} exists: the fresh baseline is recorded once, with the freeze, before any tuning`);
   const d=devOf();
   const b:FreshBaseline={$comment:'P3 fresh-set baseline (P3 plan D3, WS-A step 1): the dev cases under profile 2, recorded with the freeze, before any P3 tuning; no held-out case was resolved. casesSha256 is the SHA-256 of the canonical JSON of fresh-p3.json\'s cases at the freeze, which check-resolver requires to match. open lists the dev cases prohibited or wrong-exact at the freeze: check-resolver fails on any other, and --exit on any at all.',
    reviewedBy:reviewer,casesSha256:freshSha,thresholds:THRESHOLDS,profile2:{dev:aggregate(d)},open:{prohibited:d.filter(x=>x.prohibited).map(x=>x.c.id),wrongExact:d.filter(x=>x.wrongExact).map(x=>x.c.id)}};
   mkdirSync(freshBaselineFile.replace(/\/[^/]*$/,''),{recursive:true});writeFileSync(freshBaselineFile,JSON.stringify(b,null,1)+'\n');console.log(`Wrote ${freshBaselineFile}: dev ${JSON.stringify(b.profile2.dev)}, open ${JSON.stringify(b.open)}.`);
  }
  if(!existsSync(FRESH_BASELINE)){
   console.log(`PENDING: the P3 fresh set (${fresh.cases.length} cases) awaits its freeze (D3): its shape and lists are checked and nothing is resolved. The freeze commit sets reviewedBy and commits ${FRESH_BASELINE} (--fresh-baseline ${FRESH_BASELINE}).`);
  }else{
   const base=JSON.parse(read(FRESH_BASELINE)) as FreshBaseline;
   assert.equal(freshSha,base.casesSha256,`${FRESH}'s cases are the ones frozen in ${FRESH_BASELINE} (casesSha256)`);
   assert(!pinned.baseline||sha(FRESH_BASELINE)===FRESH_BASELINE_SHA256,`${FRESH_BASELINE} is byte-identical to the baseline as committed (FRESH_BASELINE_SHA256)`);
   assert(Array.isArray(base.open?.prohibited)&&Array.isArray(base.open?.wrongExact),`${FRESH_BASELINE} lists the dev cases open at the freeze`);
   const open=pinned.baseline?FRESH_DEV_OPEN:base.open,dev=devOf(),problems=freshDevProblems(dev,base.open,open);
   // No --verbose listing here, and no label or pick: the tuner sees a fresh dev case only as an open or failing case's
   // id, never its label, text, lists or pick (P3 plan :62; the 23 Oct leak, which printed the label and pick).
   const freshLine=(x:Scored,k:'prohibited'|'wrongExact')=>console.error(`${k==='prohibited'?'PROHIBITED':'WRONG-EXACT'} (fresh dev, profile 2) ${x.c.id}${open[k].includes(x.c.id)?' (open)':' (not open)'}`);
   for(const x of dev){if(x.prohibited)freshLine(x,'prohibited');if(x.wrongExact)freshLine(x,'wrongExact');}
   assert(problems.length===0,`fresh dev: ${problems.join('; ')}`);
   const g=dev.filter(x=>x.r.status==='generic').length;
   console.log(JSON.stringify({freshSet:{profile2:{dev:aggregate(dev)}}}));
   console.log(`Generic share on the ${dev.length} fresh dev cases under profile 2 (the exit expectation is at most 35%, P3 plan D2): ${g} of ${dev.length}, ${(100*g/dev.length).toFixed(1)}%.`);
   let held='the held-out third is not scored yet (WS-A step 9), so it was not resolved';
   if(devOnly)held='a dev-only run: the held-out third was not resolved, shown or gated';
   else if(scoreFresh||exitRun||pinned.final||pinned.finalCases||existsSync(FRESH_FINAL)||existsSync(FRESH_FINAL_CASES)){
    const h=fresh.cases.filter(c=>c.split==='heldout').map(freshScore),agg=aggregate(h);
    if(scoreFresh){
     writeFileSync(FRESH_FINAL,JSON.stringify({$comment:'The held-out third of the P3 fresh set, scored once under profile 2 (P3 plan D3, WS-A step 9), after the final index commit and the last tuning commit. check-resolver pins this file by its SHA-256 and fails if a later run is worse.',profile:2,aggregate:agg},null,1)+'\n');
     const cases:FreshCases={$comment:'The fresh held-out third\'s score (heldout-final.json) case by case: whether each pick was acceptable, prohibited and wrong-exact, and the pick as outputSha256 (the SHA-256 of its canonical JSON), so no pick is stored in clear. check-resolver pins this file by its SHA-256 and fails if a case gets worse.',profile:2,cases:h.map(x=>({id:x.c.id,acceptable:x.acceptable,prohibited:x.prohibited,wrongExact:x.wrongExact,outputSha256:outputSha256(x.r)}))};
     writeFileSync(FRESH_FINAL_CASES,JSON.stringify(cases,null,1)+'\n');
     console.log(`Wrote ${FRESH_FINAL} (${JSON.stringify(agg)}) and ${FRESH_FINAL_CASES}. Pin FRESH_FINAL_SHA256 = ${sha(FRESH_FINAL)} and FRESH_FINAL_CASES_SHA256 = ${sha(FRESH_FINAL_CASES)} in check-resolver in the score commit.`);
     held=`the held-out third was scored now, ${agg.prohibited} prohibited and ${agg.wrongExact} wrong-exact (gated at 0/0 by --exit)`;
    }else{
     assert(existsSync(FRESH_FINAL)&&existsSync(FRESH_FINAL_CASES),`the fresh held-out score is ${FRESH_FINAL} and ${FRESH_FINAL_CASES}, both committed`);
     assert(FRESH_FINAL_SHA256!==''&&sha(FRESH_FINAL)===FRESH_FINAL_SHA256,`${FRESH_FINAL} is byte-identical to the score as committed (FRESH_FINAL_SHA256, pinned in the score commit)`);
     assert(FRESH_FINAL_CASES_SHA256!==''&&sha(FRESH_FINAL_CASES)===FRESH_FINAL_CASES_SHA256,`${FRESH_FINAL_CASES} is byte-identical to the record as committed (FRESH_FINAL_CASES_SHA256, pinned in the score commit)`);
     const rec=(JSON.parse(read(FRESH_FINAL)) as HeldoutRecord).aggregate,first=(JSON.parse(read(FRESH_FINAL_CASES)) as FreshCases).cases;
     assert(isDeepStrictEqual(first.map(x=>x.id),h.map(x=>x.c.id))&&agg.cases===rec.cases,`${FRESH_FINAL_CASES} records each fresh held-out case once, in file order`);
     assert(first.filter(x=>x.acceptable).length===rec.acceptable&&first.filter(x=>x.prohibited).length===rec.prohibited&&first.filter(x=>x.wrongExact).length===rec.wrongExact,`${FRESH_FINAL_CASES} agrees with ${FRESH_FINAL}`);
     const f=floorOf(first,rec,h,{prohibited:first.filter(x=>x.prohibited).map(x=>x.id),wrongExact:first.filter(x=>x.wrongExact).map(x=>x.id)});
     held=floorLine(f);
     if(revealHeldout){for(const x of [...f.lost,...f.newlyProhibited,...f.newlyWrongExact])show(x,'WORSE THAN AT THE SCORE (fresh held-out, profile 2)');if(f.worse.length)console.error(`fresh held-out: ${f.worse.join('; ')}`);}
     if(f.worse.length)console.error(`fresh ${held}`);
     assert(f.worse.length===0,`the fresh ${held}, against its score (${FRESH_FINAL} and ${FRESH_FINAL_CASES})${revealHeldout?'':' (--reveal-heldout names the cases, on the integrator\'s machine only)'}`);
    }
    freshExit={dev,heldout:h};
   }
   const unpinned=pinned.baseline?'':`; ${FRESH_BASELINE} is unpinned: pin FRESH_BASELINE_SHA256 = ${sha(FRESH_BASELINE)}, and FRESH_DEV_OPEN from its open, in the next WS-A commit`;
   console.log(`PASS: fresh set (reviewed by ${reviewer}${unpinned}) — no dev case prohibited or wrong-exact under profile 2 outside the ${new Set([...open.prohibited,...open.wrongExact]).size} open (${pinned.baseline?'FRESH_DEV_OPEN':'the baseline\'s open, until the pin'}), and each still so, so the commit that fixes one closes it (--exit requires none); ${held}.`);
  }
 }
}

// --- The exit run (P3 plan D2, WS-A step 10) -----------------------------------------------------------------------------
// Once, after the fresh held-out score: it prints the held-out aggregates and the generic shares, which no other run
// prints, and gates P3's exit 1. The decision-(A) floor and the fresh floor were gated above.
if(exitRun){
 assert(freshExit,'the exit run has the frozen and scored fresh set');
 const all=scored[2].filter(x=>x.c.split!=='extra'),agg77=aggregate(all),share=(xs:readonly Scored[])=>xs.filter(x=>x.r.status==='generic').length/xs.length;
 console.log(JSON.stringify({exit:{founder77:agg77,extras:aggregate(extras2),fresh:{dev:aggregate(freshExit.dev),heldout:aggregate(freshExit.heldout)}}}));
 console.log(`Generic share on the 77 under profile 2: ${agg77.generic} of ${agg77.cases}, ${(100*share(all)).toFixed(1)}% (P3's exit 1 allows at most ${EXIT_GENERIC_MAX}, D2).`);
 for(const [name,xs] of [['dev',freshExit.dev],['held-out',freshExit.heldout]] as const){const s=share(xs);
  console.log(`Generic share on the fresh ${name} cases: ${(100*s).toFixed(1)}%, ${s<=FRESH_SHARE_EXPECTED?'within the expectation of at most 35%':'above the expectation of at most 35%: the exit report says the founder-set result did not generalise, and the owner decides whether exit 1 is met (Q2)'}.`);}
 const problems=exitProblems({founder:agg77,extras:aggregate(extras2),trapsP3Open:Object.keys(TRAPS_P3_OPEN),freshDev:aggregate(freshExit.dev),freshHeldout:aggregate(freshExit.heldout)});
 assert(problems.length===0,`P3 exit 1 (D2): ${problems.join('; ')}`);
 console.log(`PASS: P3 exit 1 — ${agg77.generic} of the 77 generic (at most ${EXIT_GENERIC_MAX}), 0 prohibited and 0 wrong-exact on the 77, 0 prohibited on the extras, the decision-(A) floor held, no traps-p3 case open, and the fresh set 0/0 on dev and held-out.`);
}

// --- The leak row (the integrator log, 23 Oct morning call 3) ------------------------------------------------------------
// Until 23 Oct a failing fresh dev case was printed with its label and pick, in --dev-only runs too. Every fresh line now
// names the case's id alone; this row fails if any fresh-p3 label is in this run's output, naming a dev case by its id
// and a held-out case not at all. Its planted control is the old fresh dev line of every fresh case, built in memory and
// never printed: the row must catch each one, so it can fail on the real set. A second control proves the row reads
// this run's real output: a canary made now is written to stdout and to stderr, and must be in what the row scans. The
// tuner's run (--dev-only) looks for the dev labels only (see FRESH_LEAK_CASES). --reveal-heldout names cases by design,
// on the integrator's machine only, so the row does not run there.
if(!revealHeldout){
 assert(!devOnly||FRESH_LEAK_CASES.every(c=>c.split!=='heldout'),'the leak row of the tuner\'s run looks for no held-out label');
 const old=(c:LeakCase)=>`PROHIBITED (fresh dev, profile 2) ${c.id} ${c.label} → concept_card (exact)`;
 const missed=FRESH_LEAK_CASES.filter(c=>{const l=freshLeaks(old(c),[c],seenTexts,SOURCE);return c.split==='heldout'?!l.heldout:!l.dev.includes(c.id);});
 assert(missed.length===0,`leak row planted: the old fresh dev line of ${missed.filter(c=>c.split!=='heldout').map(c=>c.id).join(', ')||'-'}${missed.some(c=>c.split==='heldout')?' and of a held-out case':''} is not caught`);
 const canary=`leak-row canary ${process.pid}.${Date.now()}`;
 console.log(`${canary}: stdout is read`);console.error(`${canary}: stderr is read`);
 const all=written.join('');
 assert(all.includes(`${canary}: stdout is read`)&&all.includes(`${canary}: stderr is read`),'leak row planted: the row does not read this run\'s stdout and stderr');
 const leak=freshLeaks(all,FRESH_LEAK_CASES,seenTexts,SOURCE);
 assert(leak.dev.length===0&&!leak.heldout,`the leak row: this run's output holds ${leakLine(leak)} (P3 plan :58-66)`);
 console.log(`PASS: the leak row — no fresh-p3 label in this run's output (${FRESH_LEAK_CASES.length} ${devOnly?'dev ':''}labels looked for; the old fresh dev line of each, planted, is caught; a canary written to stdout and stderr is read back).`);
}
