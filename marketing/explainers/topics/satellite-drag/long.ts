/* The long cut: 16:9 for YouTube, 4:40-5:20 (about 5 minutes), the SLOWER cut (pace profile 'long'). Chapters: a
 * telescope comes down (the hook, what an orbit is), thin air (the trace of air up there, the drag on the satellite, why
 * it speeds up as it sinks), the Sun turns it up (the air swells, denser air at the satellite's height), the last weeks
 * (the runaway, the burn-up, the engines that fight it); then a recap. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'A telescope comes down', beats: ['hook', 'orbit'] },
    { title: 'Thin air', beats: ['air', 'drag', 'faster'] },
    { title: 'The Sun turns it up', beats: ['sun', 'denser'] },
    { title: 'The last weeks', beats: ['runaway', 'reentry', 'boost'] },
    { title: 'Recap', beats: ['r-fall', 'r-drag', 'r-sun'] },
  ],
};
export default long;
