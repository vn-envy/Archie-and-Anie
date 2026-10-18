/* The long cut: 16:9 for YouTube, about 5 minutes (4:40-5:20), the SLOWER cut (pace profile 'long'). Six chapters:
 * the shooting star, the comet's dust, the grain meeting the air, the glow, the radiant, and a recap that reopens each
 * part. The kit times every beat from its words. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'A shooting star', beats: ['site'] },
    { title: 'Comet dust', beats: ['comet', 'cross'] },
    { title: 'Into the air', beats: ['entry', 'ram'] },
    { title: 'The glow', beats: ['glow', 'mostly', 'train', 'height'] },
    { title: 'The radiant', beats: ['radiant', 'orion', 'rate'] },
    { title: 'Recap', beats: ['r-dust', 'r-glow', 'r-radiant'] },
  ],
};
export default long;
