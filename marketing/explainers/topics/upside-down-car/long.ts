/* The long cut: 16:9 for YouTube, about 6:30. The founder set this topic's length on 16 Oct 2026 (6:00-7:00 for this
 * topic only, recorded in topic.json `windows`; QA reads it from there, the house window stays 4:40-5:20). Under the
 * paced kit (the long cut reads at 10 characters a second, labels 1.5 s apart, slow camera moves) the brief's full cut
 * runs 7:25, so it drops only the three lightest beats in the brief's drop order: `plan`, `loop` and `small` (they stay
 * in world.ts; `small` is in the short cut). It keeps the skirt seal, the roll upright, the burn time and every recap
 * line. Seven chapters (each a chapter card and a YouTube chapter), 14 story beats, a 5-line recap that reopens each
 * part, the notice, the hold and the end card. This file only chooses and orders beats: their words are in copy.ts,
 * their drawing in world.ts, and the kit times them from the words. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'What Tesla showed', beats: ['demo', 'hop'] },
    { title: "Why speed isn't enough", beats: ['wings'] },
    { title: 'The suction trick', beats: ['fans', 'pressure', 'skirts'] },
    { title: 'How much grip', beats: ['twog', 'ceiling'] },
    { title: 'The thrusters', beats: ['coldgas', 'thrust', 'roll'] },
    { title: 'Why only seconds', beats: ['burn', 'seconds', 'unknowns'] },
    { title: 'Recap', beats: ['r-fans', 'r-wings', 'r-gas', 'r-seconds', 'r-claims', 'notice'] },
  ],
};
export default long;
