/* The long cut: 16:9 for YouTube, target 4:45-5:10 (brief section 5; QA window 4:40-5:20). Seven chapters (each a
 * chapter card and a YouTube chapter), 17 story beats, a 5-line recap, the notice, the hold and the end card.
 * This file only chooses and orders beats: their words are in copy.ts, their drawing in world.ts, and the kit times
 * them from the words. If the cut runs past 5:10 drop 'plan', then 'loop' (then 'small'); if it is under 4:45 add the
 * spare beats in order 'history', 'land', 'refill' (all defined in world.ts). */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9', target: [285, 310],
  chapters: [
    { title: 'What Tesla showed', beats: ['demo', 'hop', 'plan'] },
    { title: "Why speed isn't enough", beats: ['loop', 'wings'] },
    { title: 'The suction trick', beats: ['fans', 'pressure', 'small', 'skirts'] },
    { title: 'How much grip', beats: ['twog', 'ceiling'] },
    { title: 'The thrusters', beats: ['coldgas', 'thrust', 'roll'] },
    { title: 'Why only seconds', beats: ['burn', 'seconds', 'unknowns'] },
    { title: 'Recap', beats: ['r-fans', 'r-wings', 'r-gas', 'r-seconds', 'r-claims', 'notice'] },
  ],
};
export default long;
