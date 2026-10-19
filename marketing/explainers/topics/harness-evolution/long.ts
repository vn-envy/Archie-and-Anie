/* The long cut: 16:9 for YouTube, about 5 minutes (4:40-5:20), the SLOWER cut (pace profile 'long'). Six chapters:
 * the sealed engine, the loop, the harness, Harness², lessons, and a recap that reopens each part. The kit times
 * every beat from its words. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'A sealed engine', beats: ['site'] },
    { title: 'The loop', beats: ['loop', 'tools'] },
    { title: 'The harness', beats: ['harness', 'matters', 'parts8'] },
    { title: 'Harness²', beats: ['propose', 'probe', 'compose'] },
    { title: 'Lessons', beats: ['library', 'limits'] },
    { title: 'Recap', beats: ['r-harness', 'r-ppc', 'r-library'] },
  ],
};
export default long;
