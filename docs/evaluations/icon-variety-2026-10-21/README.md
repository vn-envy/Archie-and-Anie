# Icon variety, 21 Oct 2026: evidence

The measured results behind `docs/strategy/p3-icon-variety.md`, at $0, on dev data only. Nothing here reads a
held-out set.

- `results.md`, `results.json`: the prototype's run on the 41 dev lessons of 20 Oct (417 components, replayed
  through `generateCompact` at profile 2) and the census's software architectures. Every number in the design comes
  from these files.
- `hand-judgement.json`, `hand-arch.json`: one reviewer's hand judgement of every repeated group. For each group it
  records stand-in, stretched or same thing, and for each pair whether it is the same thing.
- `judge.json`: the verdicts (better, same, worse) on every pick that a measured swap floor or the demotion option
  would change.
- `examples-repeats.json`: repeats in the 19 shipped examples, as stored.
- `marks-sheet.png`: the plain stand-in card and marks 1-10 in dark, light and mono, at 9:16 and 16:9 (Q-V1).

The prototype's TypeScript source stays in the integrator's scratch folder, because TypeScript under `docs/` would be
type-checked. The draft of the shipped pass, which WS-A step 4.13 starts from, is below. It matches the prototype on
all 126 cards.

```ts
// What P3 would ship as lib/ir/icon-variety.ts (design V2, V6): the same-thing key and the stand-in marks. Pure; no
// resolver, no catalogue, no I/O. It never changes an icon, a kind, a status or a rep, only adds node.mark to stand-in
// cards. The icon report's "Also drawn for" line (V9) is inline in components/studio/icon-report.tsx, not here.
type Status='exact'|'needs-review'|'generic';
const ARTICLES=new Set(['a','an','the']);
const singular=(w:string)=>w.length<=3?w:w.replace(/ies$/,'y').replace(/(ch|sh|ss|x)es$/,'$1').replace(/([^s])s$/,'$1');
/** V2: the label in lower case, punctuation to spaces, without a/an/the, plurals folded. Nothing else is dropped: not
 *  which-one words (left, upper, first), not numbers or letters (Phase 1, Group A), not prepositions (to, from).
 *  Equal, non-empty keys name the same thing. */
export const thingKey=(label:string)=>label.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim().split(' ')
 .filter(w=>w&&!ARTICLES.has(w)).map(singular).join(' ');
export const MAX_MARK=10;
/** V6: node id -> mark for each stand-in card: a node drawn with `card`, with no kit shape, whose report is generic.
 *  0 is the plain card, 1-10 a mark. Every card gets a number, 0 included, so a stored `mark` (V7) says "stand-in" even
 *  where `rep` is gone (shares). The cards are taken in key order (then id); each new thing gets the next number, the
 *  same thing its number; a diagram with one thing keeps 0, and things past MAX_MARK stay 0. */
export function standInMarks(nodes:readonly {id:string;label:string;icon?:string;shape?:string}[],status:(id:string)=>Status|undefined,card='concept_card'){
 const cards=nodes.filter(n=>n.icon===card&&!n.shape&&status(n.id)==='generic').map(n=>({id:n.id,k:thingKey(n.label)||`#${n.id}`}))
  .sort((a,b)=>a.k<b.k?-1:a.k>b.k?1:a.id<b.id?-1:1);
 const things=new Map<string,number>(),out=new Map<string,number>();
 for(const n of cards){if(!things.has(n.k))things.set(n.k,things.size);out.set(n.id,things.get(n.k)!);}
 for(const [id,i] of out)out.set(id,things.size>1&&i<=MAX_MARK?i:0);
 return out;
}
```
