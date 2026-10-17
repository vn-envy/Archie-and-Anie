/* The long cut: 16:9 for YouTube, about 5 minutes (4:40-5:20), the SLOWER cut (pace profile 'long'). Six chapters
 * with chapter cards and YouTube chapter markers: the idea, the moving start, the oval and its burn, the timing, the
 * trip, and a recap that reopens each part. The kit times every beat from its words. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'Aim ahead', beats: ['site'] },
    { title: 'Already moving', beats: ['orbit', 'planets'] },
    { title: 'The oval', beats: ['oval'] },
    { title: 'Timing', beats: ['lead', 'window'] },
    { title: 'The trip', beats: ['burn', 'coast', 'arrive', 'capture'] },
    { title: 'Recap', beats: ['r-oval', 'r-time', 'r-trip'] },
  ],
};
export default long;
