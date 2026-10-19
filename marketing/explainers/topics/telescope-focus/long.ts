/* The long cut: 16:9 for YouTube, about 5 minutes (4:40-5:20), the SLOWER cut (pace profile 'long'). Six chapters:
 * the light bucket, the two mirrors, focus, the final nudge, how sharp, and a recap that reopens each part. The kit
 * times every beat from its words. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'A light bucket', beats: ['site'] },
    { title: 'Two mirrors', beats: ['primary', 'secondary', 'fold'] },
    { title: 'Focus', beats: ['focus', 'drives', 'stowed'] },
    { title: 'The final nudge', beats: ['nudge', 'scale'] },
    { title: 'How sharp', beats: ['cold', 'goal', 'result'] },
    { title: 'Recap', beats: ['r-mirrors', 'r-focus', 'r-sharp'] },
  ],
};
export default long;
