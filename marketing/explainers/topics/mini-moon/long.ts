/* The long cut: 16:9 for YouTube, 4:40-5:20 (about 5 minutes), the SLOWER cut (pace profile 'long'). Chapters: a second
 * moon (the hook, the rock close up), Earth's zone (the sphere of pull, the Moon inside it), caught (a path like
 * Earth's, slow is the key, across the edge), loops (the Sun's tug, then out again), not so rare; then a recap. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'A second moon', beats: ['hook', 'tiny'] },
    { title: 'Earth’s zone', beats: ['hill', 'moon'] },
    { title: 'Caught', beats: ['twin', 'slow', 'capture'] },
    { title: 'Loops, then gone', beats: ['loops', 'far', 'leave'] },
    { title: 'Not so rare', beats: ['common'] },
    { title: 'Recap', beats: ['r-zone', 'r-slow', 'r-leave'] },
  ],
};
export default long;
