/* NOT BUNDLED (tools/build.mjs imports long.ts only). A long-cut selection for the PACED kit (wip/explainer-kit at
 * 9bd22e0 and later: the long cut reads at 10 chars/s, labels 1.5 s apart, 2-2.5 s camera moves). Under that kit the
 * brief's full long cut (long.ts: 17 story beats, a 5-line recap) times at 7:25, far over the 4:40-5:20 window, and
 * the brief's drop order (plan, loop, small) only brings it to about 6:30. Measured in a trial worktree at 9bd22e0:
 *   this selection (11 story beats, 7 chapters, a 3-line recap + the notice) ........ 5:10.0 (310.0 s)
 *   the same with recap line 'r-wings' kept and chapters 5-6 merged ..................... 5:13.5 (313.5 s)
 *   the same with 'r-wings' kept and 7 chapters ......................................... 5:18.9 (318.9 s)
 * Dropped beyond the brief's order: skirts, roll, burn (extra depth), recap lines r-wings and r-gas. The caption
 * texts, chips and sources are unchanged (copy.ts), so no new claims. An editorial choice for the builder and the
 * editor: swap it in with `cp long-paced.ts long.ts` (and fix the default export name) after merging the paced kit. */
import type { CutSpec } from '../../kit/src';
const longPaced: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'What Tesla showed', beats: ['demo', 'hop'] },
    { title: "Why speed isn't enough", beats: ['wings'] },
    { title: 'The suction trick', beats: ['fans', 'pressure'] },
    { title: 'How much grip', beats: ['twog', 'ceiling'] },
    { title: 'The thrusters', beats: ['coldgas', 'thrust'] },
    { title: 'Why only seconds', beats: ['seconds', 'unknowns'] },
    { title: 'Recap', beats: ['r-fans', 'r-seconds', 'r-claims', 'notice'] },
  ],
};
export default longPaced;
