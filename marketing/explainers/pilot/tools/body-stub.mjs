// A plumbing stub for the body family (pilot/family/body.organ.md), for the lint cases and the mock arms only.
// It is NOT a body scene and names no organ: it is the lava spec relabelled body.organ, with one of each of the family's
// declared additions (a membrane, a valve, cells, the figure) and two phenomena on them, so the compose arm's family
// preview can be exercised before the family's first pack draws anything. The held-out topic is never used or guessed.

/** add the family's declared parts to a copy of a spec (lava's parts: ground, reservoir, feeder, conduit) */
export function bodyStub(s) {
  s.family = 'body.organ';
  s.parts.push({ id: 'wall', kind: 'membrane', between: ['reservoir', 'conduit'], form: 'wall' }, { id: 'gate', kind: 'valve', between: ['feeder', 'reservoir'], open: 'FD' },
    { id: 'cells', kind: 'cell', in: 'reservoir', form: 'round', count: 6, size: 8 }, { id: 'body', kind: 'prop', on: 'ground', form: 'figure', size: [400, 200, 1800] });
  s.phen.push({ kind: 'particles', part: 'wall', ch: 'G' }, { kind: 'rings', part: 'cells', ch: 'S' });
  const b = s.beats.find(x => x.id === 'inside'); b.labels = [...(b.labels || []), { id: 'cl', part: 'cells', text: 'CELLS' }, { id: 'vl', part: 'gate', text: 'VALVE' }];
  s.beats.find(x => x.id === 'r-gas').reveal.magnify = 'wall';
  return s;
}
/** the held-out topic as compose receives it on day 6 (a stub: no world), here with a neutral id and lava's facts */
export const stubTopic = lava => ({ id: 'body-stub', title: 'How a body *stub* works', family: 'body.organ', facts: lava.facts, sources: lava.sources });
/** the mock's compose answer for the stub topic: its lesson's magnifier is on the membrane, so lava's bubbles (drawn only
 *  in a magnifier on their pipe) go */
export const stubAnswer = lava => { const s = bodyStub(JSON.parse(JSON.stringify(lava))); s.phen = s.phen.filter(f => f.kind !== 'bubbles'); return { ...s, id: 'body-stub', title: 'How a body *stub* works' }; };
